using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Security;
using System.Speech.Synthesis;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// Voix de l'application. La voix est choisie dans les réglages, et une
    /// « hauteur » réglable (prosodie SSML) permet une voix plus aiguë, plus
    /// enfantine et moins robotique. SayPage lit un texte entier en signalant
    /// chaque mot prononcé (pour la lecture suivie).
    /// </summary>
    public static class Speech
    {
        private static SpeechSynthesizer _tts;
        private static bool _init;

        /// <summary>Nom de la voix installée à utiliser (null = voix par défaut).</summary>
        public static string VoiceName;

        /// <summary>Hauteur en % (-20 à +60). +25/+40 ≈ voix d'enfant.</summary>
        public static double Pitch;

        // Lecture de page avec suivi des mots.
        private static Action<int> _onWord;
        private static Action _onDone;
        private static bool _pageMode;
        private static Prompt _pagePrompt; // la page en cours (voix Windows) : la fin d'une phrase annulée n'est pas la fin de la page
        private static int _wordCount;

        // ------------------------------------------------------------------
        //  « La voix d'abord » : tant qu'une consigne est en train d'être dite,
        //  les jeux d'apprentissage IGNORENT les clics (GameControl s'en sert).
        //  Azure donne la durée exacte du WAV ; la voix Windows est estimée
        //  puis corrigée par son événement de fin.
        // ------------------------------------------------------------------
        private static DateTime _busyUntil = DateTime.MinValue;
        private static DateTime _busyStart = DateTime.MinValue;

        // ------------------------------------------------------------------
        //  UNE PHRASE FINIT SA PHRASE. Avant, chaque nouvelle phrase coupait la
        //  précédente : les derniers mots d'un « Bravo, c'est le ballon ! » ou
        //  d'une consigne disparaissaient quand l'écran suivant parlait. Désormais,
        //  une phrase d'au moins ProtectedLength caractères n'est jamais coupée :
        //  la suivante attend qu'elle finisse (seule la DERNIÈRE demandée est
        //  gardée). Un mot seul ou un petit retour reste coupable, pour que
        //  l'enfant puisse enchaîner les images du regard.
        // ------------------------------------------------------------------
        private const int ProtectedLength = 30;

        // ------------------------------------------------------------------
        //  SONS EXACTS : dans un texte, « {on|ɔ̃} » veut dire « écris on, dis le
        //  son ɔ̃ » (alphabet phonétique). Azure et la voix Windows reçoivent
        //  alors un <phoneme>, au lieu de deviner comment lire « on » tout seul.
        // ------------------------------------------------------------------
        private static readonly System.Text.RegularExpressions.Regex PhonTag =
            new System.Text.RegularExpressions.Regex(@"\{([^|{}]+)\|([^|{}]+)\}");

        private static bool HasPhon(string t) => t != null && PhonTag.IsMatch(t);
        private static string Plain(string t) => t == null ? "" : PhonTag.Replace(t, m => m.Groups[1].Value);

        /// <summary>Le texte en fragment SSML : phrases échappées + balises phoneme.</summary>
        private static string InnerSsml(string raw)
        {
            var sb = new System.Text.StringBuilder();
            int last = 0;
            foreach (System.Text.RegularExpressions.Match m in PhonTag.Matches(raw))
            {
                sb.Append(SecurityElement.Escape(Fix(raw.Substring(last, m.Index - last))));
                // Le son seul est dit PLUS FORT et PLUS LENTEMENT, entre deux petites pauses :
                // c'est lui que l'enfant doit entendre.
                sb.Append("<break time='250ms'/><prosody rate='-60%' volume='x-loud'>")
                  .Append("<phoneme alphabet='ipa' ph='").Append(SecurityElement.Escape(m.Groups[2].Value)).Append("'>")
                  .Append(SecurityElement.Escape(m.Groups[1].Value)).Append("</phoneme>")
                  .Append("</prosody><break time='300ms'/>");
                last = m.Index + m.Length;
            }
            sb.Append(SecurityElement.Escape(Fix(raw.Substring(last))));
            return sb.ToString();
        }

        private static void LocalSayPhon(string raw, int rate)
        {
            Ensure();
            if (_tts == null) return;
            try
            {
                _pageMode = false;
                _tts.SpeakAsyncCancelAll();
                ApplyVoice();
                _tts.Rate = rate;
                _busyStart = DateTime.Now;
                var pitch = Math.Max(-20, Math.Min(60, Pitch));
                var sign = pitch >= 0 ? "+" : "";
                var ssml = "<speak version=\"1.0\" xmlns=\"http://www.w3.org/2001/10/synthesis\" xml:lang=\"fr-FR\">" +
                           $"<prosody pitch=\"{sign}{pitch.ToString("0", CultureInfo.InvariantCulture)}%\">" + InnerSsml(raw) + "</prosody></speak>";
                try { _tts.SpeakSsmlAsync(ssml); }
                catch { _tts.SpeakAsync(Fix(Plain(raw))); }
            }
            catch { }
        }
        private static string _currentText = "";
        private static string _pendingText;
        private static bool _pendingSlow;
        private static DateTime _pendingSince;
        private static System.Windows.Threading.DispatcherTimer _pendingTimer;

        private static bool MustWait()
        {
            if (!IsBusy) return false;
            if ((_currentText ?? "").Length < ProtectedLength) return false;
            return (DateTime.Now - _busyStart).TotalSeconds < 15; // garde-fou
        }

        private static void Enqueue(string text, bool slow)
        {
            _pendingText = text;
            _pendingSlow = slow;
            _pendingSince = DateTime.Now;
            if (_pendingTimer == null)
            {
                _pendingTimer = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMilliseconds(100) };
                _pendingTimer.Tick += (s, e) =>
                {
                    if (_pendingText == null) { _pendingTimer.Stop(); return; }
                    if (IsBusy && (DateTime.Now - _pendingSince).TotalSeconds < 12) return;
                    var t = _pendingText; var sl = _pendingSlow;
                    _pendingText = null;
                    _pendingTimer.Stop();
                    if (sl) SaySlow(t); else Say(t);
                };
            }
            _pendingTimer.Start();
        }

        /// <summary>Une phrase longue est-elle en train d'être dite (et doit finir) ?</summary>
        public static bool IsProtected => MustWait();

        /// <summary>
        /// Dit des MORCEAUX à la suite : un texte (voix de synthèse) ou, s'il
        /// commence par « @ », un enregistrement de la famille (VoiceBank,
        /// ex. « @son-on »). Chaque morceau attend la fin du précédent.
        /// Un enregistrement absent est simplement sauté.
        /// </summary>
        public static void SayParts(params string[] parts)
        {
            Stop();           // invalide la séquence précédente
            SayPartsFrom(parts, 0);
        }

        // ------------------------------------------------------------------
        //  UNE PETITE HISTOIRE (le bonjour, l'ami du jour) : dite phrase par phrase. La première part tout de suite, au lieu d'attendre
        //  que tout le texte soit prêt, et l'on sait si elle est en cours : la redemander ne la coupe pas.
        // ------------------------------------------------------------------
        private static string _histoire = "";
        private static int _histoireTour = -1;
        private static Action _ensuite;

        /// <summary><paramref name="ensuite"/> : appelé quand tout a été dit (pas si l'on a été coupé).</summary>
        public static void Raconter(string cle, string[] phrases, Action ensuite = null)
        {
            Stop();
            _histoire = cle; _histoireTour = _partsToken; _ensuite = ensuite;
            SayPartsFrom(phrases, 0);
        }

        /// <summary>Cette histoire est en train d'être dite (elle n'a été ni finie, ni coupée).</summary>
        public static bool Raconte(string cle) => _histoire == cle && _histoireTour == _partsToken;

        /// <summary>Un texte coupé en phrases, à dire l'une après l'autre ; les toutes petites (« Cocorico ! ») restent avec la suivante.</summary>
        public static string[] EnPhrases(string texte)
        {
            var l = new List<string>(); var ici = "";
            foreach (var p in System.Text.RegularExpressions.Regex.Split((texte ?? "").Trim(), @"(?<=[.!?…])\s+(?![:;!?»])"))
            {
                if (string.IsNullOrWhiteSpace(p)) continue;
                ici = ici.Length == 0 ? p : ici + " " + p;
                if (ici.Length >= 40) { l.Add(ici); ici = ""; }
            }
            if (ici.Length > 0) { if (l.Count > 0 && ici.Length < 20) l[l.Count - 1] += " " + ici; else l.Add(ici); }
            return l.ToArray();
        }

        // Jeton de la séquence en cours : Stop() l'invalide, et les morceaux
        // restants d'une séquence coupée ne sont jamais joués.
        private static int _partsToken;

        private static void SayPartsFrom(string[] parts, int i)
        {
            int token = _partsToken;
            while (i < parts.Length && string.IsNullOrWhiteSpace(parts[i])) i++;
            if (i >= parts.Length) { if (token == _histoireTour) { _histoireTour = -1; var e = _ensuite; _ensuite = null; e?.Invoke(); } return; }
            var p = parts[i];
            if (p.StartsWith("@"))
            {
                if (!VoiceBank.Play(p.Substring(1))) { SayPartsFrom(parts, i + 1); return; }
            }
            else
            {
                _pendingText = null;
                _currentText = "";
                Say(p);
            }
            // le morceau suivant quand celui-ci est fini (0,3 s de respiration)
            var start = DateTime.Now;
            var t = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMilliseconds(100) };
            t.Tick += (s, e) =>
            {
                double sec = (DateTime.Now - start).TotalSeconds;
                if (token != _partsToken) { t.Stop(); return; } // séquence coupée par un clic
                if (sec < 0.4 || ((IsBusy || PiperTts.EnRoute) && sec < 15)) return;
                t.Stop();
                SayPartsFrom(parts, i + 1);
            };
            t.Start();
        }

        /// <summary>Un SON isolé (« on », « o »…) : l'enregistrement de la famille
        /// (Voix\son-on-*.wav) s'il existe, sinon le son exact en phonétique.</summary>
        public static string SoundPart(string written, string ipa) =>
            VoiceBank.Has("son-" + written) ? "@son-" + written : "{" + written + "|" + ipa + "}";

        /// <summary>Le son d'un mot connu, pour les jeux de sons : (écrit, phonétique).</summary>
        public static string SoundIpa(string written)
        {
            switch (written)
            {
                case "a": return "a";
                case "e": return "ə";
                case "é": return "e";
                case "i": return "i";
                case "o": return "o";
                case "u": return "y";
                case "ou": return "u";
                case "on": return "ɔ̃";
                case "an": return "ɑ̃";
                case "in": return "ɛ̃";
                case "ette": return "ɛt";
                case "m": return "m";
                case "s": return "s";
                case "f": return "f";
                case "l": return "l";
                case "r": return "ʁ";
                case "ch": return "ʃ";
                default: return written;
            }
        }

        /// <summary>
        /// La voix est-elle en train de parler ? Pour la voix WINDOWS, on
        /// interroge l'état RÉEL du synthétiseur (aucune estimation — c'était
        /// la cause des clics bloqués après la fin de la phrase) ; pour Azure,
        /// la durée exacte du WAV fait foi.
        /// </summary>
        public static bool IsBusy
        {
            get
            {
                if (DateTime.Now < _busyUntil) return true;
                try { return _tts != null && _tts.State == SynthesizerState.Speaking; }
                catch { return false; }
            }
        }

        /// <summary>Depuis combien de secondes la voix parle-t-elle ? (0 si libre)
        /// — permet de ne pas bloquer l'enfant sur les très longues phrases.</summary>
        public static double BusyElapsedSeconds =>
            IsBusy ? (DateTime.Now - _busyStart).TotalSeconds : 0;

        // ------------------------------------------------------------------
        //  Le verrou ne vaut que pour les CONSIGNES : les phrases dites
        //  lentement (SaySlow) et les phrases longues (explications). Les
        //  petits retours (« L ! Bravo ! ») ne bloquent JAMAIS le clic
        //  suivant — sinon, enchaîner les lettres du prénom ne marchait
        //  qu'une fois sur deux.
        // ------------------------------------------------------------------
        private static bool _gate;
        private static bool _forceGate; // la prochaine phrase est une CONSIGNE d'exercice : à écouter jusqu'au bout, même courte, même déjà entendue

        /// <summary>Une consigne d'exercice (« Où y a-t-il le plus de pommes ? ») : l'enfant ne peut répondre qu'une fois l'énoncé terminé.</summary>
        public static void SayConsigne(string text) { _forceGate = true; Say(text); }

        /// <summary>La voix parle ET c'est une consigne à écouter.</summary>
        public static bool IsGating => _gate && IsBusy;

        /// <summary>La voix dit une vraie phrase (pas un petit « M ! ») : dans Apprendre, le regard attend qu'elle soit finie.</summary>
        public static bool EnPhrase => (_currentText ?? "").Length >= 10 && (IsBusy || PiperTts.EnRoute);

        /// <summary>La phrase en cours ne doit pas bloquer (voix de papa/maman…).</summary>
        public static void ClearGate() => _gate = false;

        /// <summary>Déclare la voix occupée pendant « seconds » (0 = libre).</summary>
        /// <summary>Durée EXACTE connue (Azure) : remplace l'estimation en cours.</summary>
        public static void MarkBusyExact(double seconds)
        {
            _busyUntil = seconds <= 0 ? DateTime.MinValue : DateTime.Now.AddSeconds(seconds);
        }

        public static void MarkBusy(double seconds)
        {
            if (seconds <= 0) { _busyUntil = DateTime.MinValue; return; }
            if (!IsBusy) _busyStart = DateTime.Now;
            var until = DateTime.Now.AddSeconds(seconds);
            if (until > _busyUntil) _busyUntil = until;
        }

        private static void Ensure()
        {
            if (_init) return;
            _init = true;
            try
            {
                _tts = new SpeechSynthesizer();
                try { _tts.SelectVoiceByHints(VoiceGender.Female, VoiceAge.Adult, 0, new CultureInfo("fr-FR")); }
                catch { }
                try { _defaultVoice = _tts.Voice.Name; } catch { }
                _tts.Rate = 0;
                _tts.SpeakProgress += (s, e) =>
                {
                    if (_pageMode && ReferenceEquals(e.Prompt, _pagePrompt)) _onWord?.Invoke(_wordCount++);
                };
                _tts.SpeakCompleted += (s, e) =>
                {
                    // La voix Windows a VRAIMENT fini. (Une annulation — nouvelle
                    // phrase qui en coupe une autre — ne libère pas le verrou :
                    // Azure vient peut-être de le poser pour la suite.)
                    if (!e.Cancelled) { _busyUntil = DateTime.MinValue; _currentText = ""; }
                    if (_pageMode && ReferenceEquals(e.Prompt, _pagePrompt))
                    {
                        _pageMode = false;
                        _onDone?.Invoke();
                    }
                };
            }
            catch { _tts = null; }
        }

        /// <summary>Les voix installées sur ce PC (pour le réglage).</summary>
        public static List<string> Voices()
        {
            Ensure();
            try
            {
                return _tts?.GetInstalledVoices()
                    .Where(v => v.Enabled)
                    .Select(v => v.VoiceInfo.Name)
                    .ToList() ?? new List<string>();
            }
            catch { return new List<string>(); }
        }

        private static string _defaultVoice; // la voix française de départ (retour après l'anglais)

        private static void ApplyVoice()
        {
            if (_tts == null) return;
            var want = string.IsNullOrEmpty(VoiceName) ? _defaultVoice : VoiceName;
            if (string.IsNullOrEmpty(want)) return;
            try { if (_tts.Voice.Name != want) _tts.SelectVoice(want); } catch { }
        }

        // ------------------------------------------------------------------
        //  🇬🇧 L'ANGLAIS : voix Azure anglaise (enfant) si configurée, sinon une
        //  voix anglaise installée dans Windows, sinon la voix française qui
        //  lit une écriture « à la française » du mot (hello → « hèlo-ou »).
        // ------------------------------------------------------------------
        private static string _englishVoice; // nom de la voix anglaise locale (ou "" = aucune)

        /// <summary>Comment l'anglais sera dit (pour les réglages / le journal).</summary>
        public static string EnglishMode()
        {
            if (AzureTts.Enabled) return "voix naturelle Azure (anglais)";
            return string.IsNullOrEmpty(FindEnglishVoice()) ? "voix française (à défaut de voix anglaise installée)" : "voix Windows anglaise : " + _englishVoice;
        }

        private static string FindEnglishVoice()
        {
            if (_englishVoice != null) return _englishVoice;
            Ensure();
            _englishVoice = "";
            try
            {
                foreach (var v in _tts.GetInstalledVoices())
                    if (v.Enabled && v.VoiceInfo.Culture.TwoLetterISOLanguageName == "en")
                    {
                        _englishVoice = v.VoiceInfo.Name;
                        if (v.VoiceInfo.Gender == VoiceGender.Female) break; // on préfère une voix féminine
                    }
            }
            catch { }
            return _englishVoice;
        }

        private static bool _englishLogged;

        public static void SayEnglish(string text)
        {
            if (string.IsNullOrWhiteSpace(text) || Hold) return;
            _gate = false; // un mot anglais ne bloque jamais le clic
            CouperPage();
            if (!_englishLogged) { _englishLogged = true; Log.Write("voix", "Anglais : " + EnglishMode()); }
            // Un enregistrement du parent (Voix\en-<mot>, ex. en-hello, en-where-is-the-cat) passe avant tout.
            var slug = "en-" + System.Text.RegularExpressions.Regex.Replace(text.ToLowerInvariant(), @"[^a-z0-9]+", "-").Trim('-');
            if (VoiceBank.Has(slug)) { LocalStop(); AzureTts.StopPlayback(); VoiceBank.Play(slug); return; }
            if (AzureTts.Enabled)
            {
                LocalStop();
                MarkBusy(2.5); // occupée le temps que l'audio arrive (la durée exacte suivra)
                AzureTts.SpeakLang(text, "en-US", "en-US-AnaNeural", Pitch, () => LocalSayEnglish(text));
                return;
            }
            LocalSayEnglish(text);
        }

        private static void LocalSayEnglish(string text)
        {
            Ensure();
            if (_tts == null) return;
            try
            {
                _pageMode = false;
                _tts.SpeakAsyncCancelAll();
                _tts.Rate = -2; // un peu plus lent : l'enfant découvre les sons
                _busyStart = DateTime.Now;
                var en = FindEnglishVoice();
                if (!string.IsNullOrEmpty(en))
                {
                    try { _tts.SelectVoice(en); } catch { en = ""; }
                }
                if (!string.IsNullOrEmpty(en)) _tts.SpeakAsync(text);
                else { ApplyVoice(); _tts.SpeakAsync(FrenchSpelling(text)); }
            }
            catch { }
        }

        // Écriture « à la française » des mots anglais de l'application, pour
        // la voix française quand aucune voix anglaise n'est disponible.
        private static readonly Dictionary<string, string> EnglishAsFrench = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["hello"] = "hèlo-ou", ["bye-bye"] = "baille baille", ["goodbye"] = "goude baille", ["thank you"] = "sènn kiou",
            ["please"] = "plize", ["yes"] = "yèsse", ["no"] = "no-ou", ["good morning"] = "goude morningue",
            ["cat"] = "kate", ["dog"] = "dogue", ["fish"] = "fiche", ["bird"] = "beurde", ["rabbit"] = "rabite",
            ["cow"] = "kaou", ["pig"] = "pigue", ["duck"] = "deuk", ["frog"] = "frogue", ["lion"] = "laï-onne",
            ["horse"] = "horse", ["sheep"] = "chipe", ["mouse"] = "maouce", ["bear"] = "bère", ["elephant"] = "élifeunte",
            ["monkey"] = "meunki", ["butterfly"] = "beuteurflaï", ["turtle"] = "teurteul",
            ["apple"] = "apeul", ["banana"] = "beunana", ["strawberry"] = "strobéri", ["cake"] = "kéïke", ["milk"] = "milke",
            ["car"] = "kar", ["house"] = "haouce", ["sun"] = "seunne", ["moon"] = "moune", ["star"] = "star",
            ["flower"] = "flaoueur", ["book"] = "bouk", ["ball"] = "bol", ["train"] = "tréïne", ["boat"] = "bo-oute",
            ["red"] = "rède", ["blue"] = "blou", ["yellow"] = "yèlo-ou", ["green"] = "grine", ["pink"] = "pinke", ["orange"] = "orinje",
            ["one"] = "ouanne", ["two"] = "tou", ["three"] = "sri", ["four"] = "for", ["five"] = "faïve",
            ["where is the"] = "ouère ize ze", ["show me"] = "cho-ou mi", ["how many"] = "haou mèni", ["very good"] = "véri goude",
            ["the"] = "ze", ["is"] = "ize", ["it's"] = "itse", ["well done"] = "ouèl deune", ["let's count"] = "lètse kaounte",
            ["good night"] = "goude naïte", ["i love you"] = "aï love you", ["my name is"] = "maï néïme ize",
        };

        private static string FrenchSpelling(string text)
        {
            var t = text;
            foreach (var kv in EnglishAsFrench.OrderByDescending(k => k.Key.Length))
                t = System.Text.RegularExpressions.Regex.Replace(t, @"(?<![\p{L}])" + System.Text.RegularExpressions.Regex.Escape(kv.Key) + @"(?![\p{L}])",
                    kv.Value, System.Text.RegularExpressions.RegexOptions.IgnoreCase);
            return t;
        }

        private static string Ssml(string text)
        {
            var pitch = Math.Max(-20, Math.Min(60, Pitch));
            var sign = pitch >= 0 ? "+" : "";
            return "<speak version=\"1.0\" xmlns=\"http://www.w3.org/2001/10/synthesis\" xml:lang=\"fr-FR\">" +
                   $"<prosody pitch=\"{sign}{pitch.ToString("0", CultureInfo.InvariantCulture)}%\">" +
                   SecurityElement.Escape(text) +
                   "</prosody></speak>";
        }

        /// <summary>Grille de communication ouverte : les JEUX se taisent (seule
        /// la grille parle, via SayAlways).</summary>
        public static bool Hold;

        /// <summary>Parle même quand <see cref="Hold"/> est actif (la grille).</summary>
        public static void SayAlways(string text)
        {
            bool h = Hold;
            Hold = false;
            try { Say(text); } finally { Hold = h; }
        }

        // ------------------------------------------------------------------
        //  Les LETTRES lues comme des CHIFFRES ROMAINS : « iii » devenait
        //  « trois », « IIII » « quatre », « le I » « le un »… On réécrit ces
        //  mots pour que la voix dise bien le son ou le nom de la lettre.
        // ------------------------------------------------------------------
        private static readonly Dictionary<string, string> RomanLetters = new Dictionary<string, string>
        {
            ["I"] = "i", ["V"] = "vé", ["X"] = "ixe", ["L"] = "elle", ["C"] = "cé", ["D"] = "dé", ["M"] = "emme",
        };

        private static readonly System.Text.RegularExpressions.Regex IRun =
            new System.Text.RegularExpressions.Regex(@"(?<![\p{L}'’-])([iI]{2,})(\p{L}*)(?![\p{L}'’-])");

        private static readonly System.Text.RegularExpressions.Regex LoneCap =
            new System.Text.RegularExpressions.Regex(@"(?<![\p{L}'’-])([IVXLCDM])(?![\p{L}'’-])");

        // « comme dans avion » : le mot est CITÉ, il n'y a pas de liaison (pas de
        // « dan-z-avion »). Les moteurs appliquent la liaison dès que « dans » est
        // suivi d'une voyelle ; une ponctuation entre les deux la supprime. On ne
        // touche pas aux vrais compléments (« dans un jardin », « dans elle »…).
        private static readonly System.Text.RegularExpressions.Regex CitedAfterDans =
            new System.Text.RegularExpressions.Regex(
                @"\b(dans)\s+(?!(?:un|une|les|l'|l’|en|ici|aucun|aucune|autre|autres|elle|elles|eux|il|ils|on|y|et|est|aussi|encore|ensuite|environ|entre|après|avant|assez|autant|ailleurs|au|aux|également|enfin|une?)\b)(?=[aeiouyàâäéèêëîïôöùûüh])",
                System.Text.RegularExpressions.RegexOptions.IgnoreCase);

        /// <summary>Texte prêt pour la voix : pas de chiffres romains par erreur, pas de liaison sur un mot cité.</summary>
        public static string Fix(string text)
        {
            if (string.IsNullOrEmpty(text)) return text;
            text = CitedAfterDans.Replace(text, "$1 : ");
            // « iii », « IIII » (son étiré) → « hiii » (le h est muet) ;
            // « IIIIle » (île étirée) → « iiiile ».
            text = IRun.Replace(text, m => m.Groups[2].Length == 0
                ? "h" + m.Groups[1].Value.ToLowerInvariant()
                : m.Groups[1].Value.ToLowerInvariant() + m.Groups[2].Value);
            // Une lettre majuscule SEULE (« le I », « Trouve le L ») → son nom.
            text = LoneCap.Replace(text, m => RomanLetters[m.Groups[1].Value]);
            return text;
        }

        // ------------------------------------------------------------------
        //  DÉJÀ DIT : une phrase entendue une fois (il y a moins de 2 min) ne
        //  verrouille plus rien — l'enfant la connaît, il peut la couper.
        // ------------------------------------------------------------------
        private static readonly Dictionary<string, DateTime> Heard = new Dictionary<string, DateTime>();

        private static bool AlreadyHeard(string text)
        {
            var now = DateTime.Now;
            bool heard = Heard.TryGetValue(text, out var at) && (now - at).TotalSeconds < 120;
            Heard[text] = now;
            if (Heard.Count > 300)
                foreach (var k in Heard.Where(kv => (now - kv.Value).TotalSeconds > 120).Select(kv => kv.Key).ToList())
                    Heard.Remove(k);
            return heard;
        }

        /// <summary>Attend que la voix se taise (au plus <paramref name="maxSeconds"/>,
        /// et au moins <paramref name="minSeconds"/>), puis agit.</summary>
        public static void WhenQuiet(Action then, double minSeconds = 0, double maxSeconds = 8)
        {
            var start = DateTime.Now;
            var t = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMilliseconds(100) };
            t.Tick += (s, e) =>
            {
                double sec = (DateTime.Now - start).TotalSeconds;
                if (sec < minSeconds || (IsBusy && sec < maxSeconds)) return;
                t.Stop();
                then();
            };
            t.Start();
        }

        /// <summary>
        /// La voix du DOUDOU : pas celle de l'enfant, pour qu'on sache qui parle. Une autre voix de femme avec Azure, sinon la
        /// même, plus haute (ou plus basse si celle de l'enfant l'est déjà).
        /// </summary>
        public static void SayDoudou(string text)
        {
            if (string.IsNullOrWhiteSpace(text) || Hold) return;
            double avant = Pitch, h = Pitch >= 25 ? Pitch - 22 : Pitch + 24;
            if (UseAzure)
            {
                _gate = false; CouperPage(); _pendingText = null; LocalStop(); _currentText = text; _busyStart = DateTime.Now; MarkBusy(2.5);
                AzureTts.SpeakLang(Fix(text), "fr-FR", AzureTts.Voice == "fr-FR-CoralieNeural" ? "fr-FR-BrigitteNeural" : "fr-FR-CoralieNeural", 24, () => { double p = Pitch; Pitch = h; try { LocalSay(text); } finally { Pitch = p; } });
                return;
            }
            Pitch = h; _peluche = 1.17;
            try { Say(text); } finally { Pitch = avant; _peluche = 1; }
        }
        private static double _peluche = 1;      // la voix hors ligne (Piper) n'a pas de réglage de hauteur : on relit le son un peu plus vite

#if VITRINE
        internal static string Dite = ""; // la dernière phrase dite, pour le journal de la vitrine
#endif
        public static void Say(string text)
        {
            if (string.IsNullOrWhiteSpace(text) || Hold) return;
            var raw = text;               // peut contenir des sons exacts {on|ɔ̃}
            text = Fix(Plain(text));      // le texte « normal », pour tout le reste
#if VITRINE
            Dite = text;
#endif

            // Si la voix de papa/maman est en train de parler (VoiceBank), on
            // attend poliment la fin avant de parler à notre tour.
            double wait = VoiceBank.RemainingSeconds();
            if (wait > 0.1)
            {
                var t = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(wait + 0.1) };
                t.Tick += (s, e) => { t.Stop(); Say(raw); };
                t.Start();
                return;
            }
            // Une phrase longue en cours finit d'abord ; celle-ci attend son tour.
            if (MustWait()) { Enqueue(raw, false); return; }
            _pendingText = null;
            CouperPage();
#if VITRINE
            Vitrine.Phrase(text);
#endif

            // Seules les phrases LONGUES (consignes, explications) verrouillent
            // les clics ; les petits retours laissent l'enfant enchaîner.
            // Une phrase déjà entendue ne verrouille plus.
            _gate = _forceGate || (text.Length >= 60 && !AlreadyHeard(text));
            _forceGate = false;
            _currentText = text;
            _busyStart = DateTime.Now;

            bool phon = HasPhon(raw);
            // Voix naturelle Azure si configurée, sinon Piper (hors ligne) si livré, sinon voix Windows.
            if (UseAzure)
            {
                LocalStop();
                MarkBusy(2.0); // occupée le temps que l'audio arrive (la durée exacte suivra)
                if (phon) AzureTts.SpeakSsml(InnerSsml(raw), Pitch, () => LocalSayPhon(raw, 0));
                else AzureTts.Speak(text, Pitch, () => LocalSay(text));
                return;
            }
            if (UsePiper)
            {
                LocalStop();
                MarkBusy(2.0);
                PiperTts.Speak(text, () => { if (phon) LocalSayPhon(raw, 0); else LocalSay(text); }, _peluche);
                return;
            }
            if (phon) LocalSayPhon(raw, 0); else LocalSay(text);
        }

        // ------------------------------------------------------------------
        //  LE MOTEUR DE LA VOIX : « auto » = Azure si une clé est saisie, sinon
        //  la voix naturelle hors ligne (Piper) si elle est livrée, sinon la
        //  voix Windows. L'administration peut forcer l'un des trois.
        // ------------------------------------------------------------------
        public static string Engine = "auto";
        public static bool UseAzure => AzureTts.Enabled && (Engine == "auto" || Engine == "azure");
        public static bool UsePiper => PiperTts.Available && (Engine == "piper" || (Engine == "auto" && !AzureTts.Enabled));
        public static string EngineInUse => UseAzure ? "azure" : UsePiper ? "piper" : "windows";

        /// <summary>
        /// Parle LENTEMENT et distinctement — pour les sons des lettres, que
        /// l'enfant doit bien entendre (débit réduit d'environ un tiers).
        /// </summary>
        public static void SaySlow(string text)
        {
            if (string.IsNullOrWhiteSpace(text) || Hold) return;
            var raw = text;
            text = Fix(Plain(text));
            double wait = VoiceBank.RemainingSeconds();
            if (wait > 0.1)
            {
                var t = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(wait + 0.1) };
                t.Tick += (s, e) => { t.Stop(); SaySlow(raw); };
                t.Start();
                return;
            }
            if (MustWait()) { Enqueue(raw, true); return; }
            _pendingText = null;
            CouperPage();
            _gate = !AlreadyHeard(text); // dit lentement = à écouter jusqu'au bout (la 1re fois)
            _currentText = text;
            _busyStart = DateTime.Now;
            bool phon = HasPhon(raw);
            if (UseAzure)
            {
                LocalStop();
                MarkBusy(2.0);
                if (phon) AzureTts.SpeakSsml("<prosody rate='-35%'>" + InnerSsml(raw) + "</prosody>", Pitch, () => LocalSayPhon(raw, -4));
                else AzureTts.SpeakRate(text, Pitch, -35, () => LocalSaySlow(text));
                return;
            }
            if (UsePiper)
            {
                // Piper n'a qu'une vitesse (déjà posée) : la phrase est dite normalement, bien articulée.
                LocalStop();
                MarkBusy(2.0);
                PiperTts.Speak(text, () => { if (phon) LocalSayPhon(raw, -4); else LocalSaySlow(text); });
                return;
            }
            if (phon) LocalSayPhon(raw, -4); else LocalSaySlow(text);
        }

        private static void LocalSaySlow(string text)
        {
            Ensure();
            if (_tts == null) return;
            try
            {
                _pageMode = false;
                _tts.SpeakAsyncCancelAll();
                ApplyVoice();
                _tts.Rate = -4; // nettement plus lent (LocalSay remet 0)
                _busyStart = DateTime.Now; // l'état réel du synthétiseur fait foi
                if (Math.Abs(Pitch) < 1) _tts.SpeakAsync(text);
                else
                {
                    try { _tts.SpeakSsmlAsync(Ssml(text)); }
                    catch { _tts.SpeakAsync(text); }
                }
            }
            catch { }
        }

        private static void LocalStop()
        {
            try { _pageMode = false; _tts?.SpeakAsyncCancelAll(); } catch { }
        }

        private static void LocalSay(string text)
        {
            Ensure();
            if (_tts == null) return;
            try
            {
                _pageMode = false;
                _tts.SpeakAsyncCancelAll();
                ApplyVoice();
                _tts.Rate = 0; // débit normal (SaySlow l'a peut-être ralenti)
                _busyStart = DateTime.Now; // l'état réel du synthétiseur fait foi
                if (Math.Abs(Pitch) < 1)
                {
                    _tts.SpeakAsync(text);
                }
                else
                {
                    // Certaines voix n'acceptent pas la prosodie : on parle quand même.
                    try { _tts.SpeakSsmlAsync(Ssml(text)); }
                    catch { _tts.SpeakAsync(text); }
                }
            }
            catch { }
        }

        /// <summary>🌙 L'histoire du soir : la narration des pages est plus lente et plus douce.</summary>
        public static bool Douce;

        // Une page en train d'être racontée. Elle va au bout, ou une autre voix la coupe (le tableau Parler, un
        // changement d'écran…) : l'écran qui l'a demandée est prévenu dans les deux cas, une seule fois. Sans cela,
        // une histoire coupée laissait ses boutons bloqués, à attendre une fin qui ne venait jamais.
        private sealed class PageRacontee { public bool Finie; public Action Coupee; }
        private static PageRacontee _page;

        private static void CouperPage()
        {
            var p = _page;
            _page = null;
            if (p == null || p.Finie) return;
            p.Finie = true;
            AzureTts.Annuler(); PiperTts.Annuler(); // son audio, s'il arrive encore, ne parlera pas par-dessus la suite
            p.Coupee?.Invoke();
        }

        /// <summary>
        /// Lit un texte entier ; motDit est appelé à chaque mot prononcé (0, 1, 2…), fini à la fin, et coupee si une
        /// autre voix l'interrompt avant. Utilisé pour l'« histoire racontée » synchronisée.
        /// </summary>
        public static void SayPage(string text, Action<int> motDit, Action fini, Action coupee = null)
        {
            CouperPage();
            if (string.IsNullOrWhiteSpace(text)) { fini?.Invoke(); return; }
            var p = _page = new PageRacontee { Coupee = coupee };
            _gate = false;
            _currentText = "";
            _pendingText = null;
            Action<int> onWord = i => { if (!p.Finie) motDit?.Invoke(i); };
            Action onDone = () =>
            {
                if (p.Finie) return;
                p.Finie = true;
                if (ReferenceEquals(_page, p)) _page = null;
                fini?.Invoke();
            };
            Action secours = () => { if (!p.Finie) LocalSayPage(text, onWord, onDone); };

            if (UseAzure)
            {
                LocalStop();
                AzureTts.SpeakPage(text, Pitch, onWord, onDone, secours, Douce ? -22 : 0);
                return;
            }
            if (UsePiper)
            {
                LocalStop();
                PiperTts.SpeakPage(text, onWord, onDone, secours);
                return;
            }
            LocalSayPage(text, onWord, onDone);
        }

        private static void LocalSayPage(string text, Action<int> onWord, Action onDone)
        {
            Ensure();
            if (_tts == null) { onDone?.Invoke(); return; }
            try
            {
                _tts.SpeakAsyncCancelAll();
                ApplyVoice();
                if (Douce) _tts.Rate = Math.Max(-10, _tts.Rate - 3);
                _onWord = onWord;
                _onDone = onDone;
                _wordCount = 0;
                _pageMode = true;
                _pagePrompt = Math.Abs(Pitch) < 1 ? _tts.SpeakAsync(text) : _tts.SpeakSsmlAsync(Ssml(text));
            }
            catch { _pageMode = false; onDone?.Invoke(); }
        }

        /// <summary>
        /// LA VOIX APPARTIENT À L'ÉCRAN : quand l'écran actif change (tuile
        /// choisie, onglet, retour, jeu ouvert ou fermé, tableau Parler), tout
        /// ce que disait l'ancien écran s'arrête — la phrase en cours ET celles
        /// en attente. La voix du nouvel écran repart de zéro.
        /// </summary>
        public static void ScreenChanged() => Stop();

        /// <summary>Change à chaque fois que la voix est coupée : une suite de phrases commencée avant sait qu'elle doit s'arrêter.</summary>
        public static int Tour => _partsToken;

        public static void Stop()
        {
            _partsToken++;
            _pendingText = null;
            _currentText = "";
            AzureTts.Annuler();
            PiperTts.Annuler();
            LocalStop();
            VoiceBank.Stop();
            CouperPage();
            MarkBusy(0);
        }

        public static void Pop()
        {
            try { System.Media.SystemSounds.Asterisk.Play(); } catch { }
        }
    }
}

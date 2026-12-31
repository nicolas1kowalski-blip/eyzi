using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 📈 CE QUI EST UTILISÉ, ET COMBIEN : par jour et par activité (un jeu, un
    /// onglet), le nombre d'ouvertures, de réussites et de secondes passées.
    /// Compté sur la tablette (usage.ini), envoyé au serveur de l'application
    /// au démarrage, toutes les demi-heures, au réveil de la veille et à la
    /// fermeture, pour que l'éditeur voie, PAR
    /// FAMILLE, ce qui sert le plus et le moins. Il ne part que des compteurs :
    /// ni prénom, ni photos, ni voix, ni ce qui a été dit.
    /// </summary>
    public static class Usage
    {
        private sealed class Row { public string Day, Activity; public int Launches, Successes; public double Seconds; public bool Sent; }

        private static readonly Dictionary<string, Row> Rows = new Dictionary<string, Row>();
        private static bool _loaded, _dirty;
        private static string _screen = "", _current = "";
        private static DateTime _since = DateTime.MinValue;

        private static string FilePath => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MesPremiersJeux", "usage.ini");

        /// <summary>L'écran courant (onglet) : le temps lui est compté quand aucun jeu ne tourne.</summary>
        public static void Screen(string id)
        {
            if (string.IsNullOrEmpty(id)) return;
            _screen = "onglet:" + id;
            Switch(_screen, launch: true);
        }

        /// <summary>Un jeu démarre : le temps lui est compté jusqu'à GameStop.</summary>
        public static void GameStart(string game) => Switch(game, launch: true);

        /// <summary>Le jeu s'arrête : on retourne au temps de l'onglet.</summary>
        public static void GameStop() => Switch(_screen, launch: false);

        public static void Success(string activity) { lock (Rows) { Get(activity).Successes++; _dirty = true; } }

        /// <summary>Un événement compté (une question entendue, une réponse choisie…) : +1 ouverture pour cette activité aujourd'hui.</summary>
        public static void Count(string activity) { lock (Rows) { Get(activity).Launches++; _dirty = true; } Save(); }

        /// <summary>Un état constaté une fois par jour au plus (la clé Azure est réglée…) : l'ouverture du jour passe à 1.</summary>
        public static void Once(string activity) { lock (Rows) { var r = Get(activity); if (r.Launches > 0) return; r.Launches = 1; _dirty = true; } Save(); }

        private static void Switch(string next, bool launch)
        {
            lock (Rows)
            {
                Flush();
                _current = next ?? "";
                _since = DateTime.Now;
                if (launch && _current.Length > 0) { Get(_current).Launches++; _dirty = true; }
            }
            Save();
        }

        /// <summary>Crédite le temps écoulé à l'activité courante.</summary>
        private static void Flush()
        {
            if (_current.Length == 0 || _since == DateTime.MinValue) return;
            var sec = (DateTime.Now - _since).TotalSeconds;
            _since = DateTime.Now;
            if (sec > 0 && sec < 6 * 3600) { Get(_current).Seconds += sec; _dirty = true; }
        }

        /// <summary>La tablette se met en veille : on solde le temps et on arrête l'horloge (la veille n'est pas de l'usage).</summary>
        public static void Suspend() { lock (Rows) { Flush(); _since = DateTime.MinValue; } Save(); }

        /// <summary>La tablette se réveille : l'horloge repart pour l'activité en cours.</summary>
        public static void Wake() { lock (Rows) { if (_current.Length > 0) _since = DateTime.Now; } }

        private static Row Get(string activity)
        {
            Load();
            var day = DateTime.Today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var key = day + "|" + activity;
            if (!Rows.TryGetValue(key, out var r)) Rows[key] = r = new Row { Day = day, Activity = activity };
            r.Sent = false;
            return r;
        }

        private static void Load()
        {
            if (_loaded) return;
            _loaded = true;
            try
            {
                if (!File.Exists(FilePath)) return;
                foreach (var line in File.ReadAllLines(FilePath))
                {
                    var p = line.Split('|');
                    if (p.Length < 6) continue;
                    var r = new Row { Day = p[0], Activity = p[1], Sent = p[5] == "1" };
                    int.TryParse(p[2], out r.Launches); int.TryParse(p[3], out r.Successes);
                    double.TryParse(p[4], NumberStyles.Float, CultureInfo.InvariantCulture, out r.Seconds);
                    Rows[r.Day + "|" + r.Activity] = r;
                }
            }
            catch { }
        }

        private static void Save()
        {
            lock (Rows)
            {
                if (!_dirty) return;
                _dirty = false;
                try
                {
                    Directory.CreateDirectory(Path.GetDirectoryName(FilePath));
                    var cutoff = DateTime.Today.AddDays(-120).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                    File.WriteAllLines(FilePath, Rows.Values.Where(r => string.CompareOrdinal(r.Day, cutoff) >= 0)
                        .Select(r => r.Day + "|" + r.Activity + "|" + r.Launches + "|" + r.Successes + "|" + ((int)r.Seconds) + "|" + (r.Sent ? "1" : "0")));
                }
                catch { }
            }
        }

        /// <summary>Envoie au serveur ce qui n'a pas encore été envoyé. Renvoie null si OK (ou rien à faire), sinon l'erreur.</summary>
        /// <summary>Pendant l'essai de 10 jours (sans licence), les compteurs partent
        /// sous une pseudo-licence « Essais sans licence », avec un identifiant de
        /// tablette haché (pas de nom de machine) : l'éditeur voit ce que les
        /// essais utilisent, sans savoir qui.</summary>
        private static string TrialMachine()
        {
            try
            {
                using (var sha = System.Security.Cryptography.SHA1.Create())
                {
                    var h = sha.ComputeHash(Encoding.UTF8.GetBytes(Environment.MachineName + "|" + Environment.UserName));
                    return "essai-" + BitConverter.ToString(h).Replace("-", "").Substring(0, 10).ToLowerInvariant();
                }
            }
            catch { return "essai-inconnu"; }
        }

        public static async Task<string> SendAsync(Settings s)
        {
            if (s == null || !Cloud.Configured) return null;
            bool trial = (!s.LicenceOk || string.IsNullOrWhiteSpace(s.LicenceKey)) && Licence.TrialActive(s);
            if (!trial && (!s.LicenceOk || Licence.IsMaster(s.LicenceKey))) return null;
            List<Row> pending;
            lock (Rows) { Flush(); Load(); pending = Rows.Values.Where(r => !r.Sent && (r.Launches > 0 || r.Successes > 0 || r.Seconds >= 1)).ToList(); }
            if (pending.Count == 0) return null;
            var sb = new StringBuilder("[");
            foreach (var r in pending)
            {
                if (sb.Length > 1) sb.Append(',');
                sb.Append("{\"day\":\"").Append(r.Day).Append("\",\"activity\":\"").Append(Esc(r.Activity))
                  .Append("\",\"label\":\"").Append(Esc(ActivityNames.Of(r.Activity)))
                  .Append("\",\"launches\":").Append(r.Launches).Append(",\"successes\":").Append(r.Successes)
                  .Append(",\"seconds\":").Append((int)r.Seconds).Append('}');
            }
            sb.Append(']');
            try
            {
                var body = trial
                    ? "{\"p_machine\":\"" + TrialMachine() + "\",\"p_version\":\"" + Esc(Updater.Current.ToString()) + "\",\"p_rows\":" + sb + "}"
                    : "{\"p_key\":\"" + Esc(s.LicenceKey) + "\",\"p_machine\":\"" + Esc(Environment.MachineName) + "\",\"p_rows\":" + sb + "}";
                var json = await Cloud.RpcAsync(trial ? "report_trial_usage" : "report_usage", body);
                if (!string.Equals(Cloud.JsonGet(json, "ok"), "true", StringComparison.OrdinalIgnoreCase))
                    return Cloud.JsonGet(json, "message") ?? "refusé";
                var today = DateTime.Today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                lock (Rows) { foreach (var r in pending) if (r.Day != today) r.Sent = true; _dirty = true; }
                Save();
                s.UsageSent = today;
                s.Save();
                return null;
            }
            catch (Exception ex) { return ex.Message; }
        }

        /// <summary>Au démarrage : au plus un envoi par jour.</summary>
        public static Task<string> SendDailyAsync(Settings s)
        {
            if (s != null && s.UsageSent == DateTime.Today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)) return Task.FromResult<string>(null);
            return SendAsync(s);
        }

        /// <summary>À la fermeture : on solde le temps, on sauve, on envoie (quelques secondes au plus).</summary>
        public static void AtExit(Settings s, int maxSeconds = 8)
        {
            lock (Rows) { Flush(); _dirty = true; }
            Save();
            // Sur un autre fil : attendre ici, sur le fil de l'écran, la suite d'un envoi commencé sur ce même fil
            // faisait patienter jusqu'au bout du délai, sans jamais noter l'envoi comme fait.
            try { Task.Run(() => SendAsync(s)).Wait(TimeSpan.FromSeconds(maxSeconds)); } catch { }
        }

        private static string Esc(string v) => (v ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"");
    }

    /// <summary>Les noms français des activités (pour le bilan et le serveur).</summary>
    public static class ActivityNames
    {
        public static readonly Dictionary<string, string> Games = new Dictionary<string, string>
        {
            ["LessonControl"] = "Mes leçons", ["lecon:explication"] = "Leçons · explications animées",
            ["NameGame"] = "Mon prénom", ["LettersGame"] = "Les lettres", ["AlphabetBookGame"] = "L'abécédaire",
            ["SyllableGame"] = "Les syllabes", ["SoundHouseGame"] = "La maison des sons", ["HearLetterGame"] = "J'entends la lettre", ["EyeWriteGame"] = "J'écris !",
            ["NumberPartyGame"] = "Fête des nombres", ["NumbersGame"] = "Les nombres", ["CompleteGame"] = "Le panier",
            ["NumberFormsGame"] = "Le nombre dans tous ses états", ["ModelCopyGame"] = "Reproduis le modèle",
            ["ColorMagicGame"] = "Couleurs magiques", ["SizeGame"] = "Grand ou petit", ["PatternGame"] = "Les suites",
            ["NecklaceGame"] = "Le collier de perles", ["VocabGame"] = "L'imagier", ["BodyGame"] = "Le corps", ["InsideBodyGame"] = "Le corps humain", ["SpatialGame"] = "Sur, sous, devant, derrière", ["HabitatGame"] = "Où habite-t-il ?", ["SequenceGame"] = "Dans l'ordre",
            ["CapitalsGame"] = "Le tour du monde", ["SuitcaseGame"] = "La valise du voyageur", ["FoodGame"] = "Les bons plats",
            ["PlanetsGame"] = "Les planètes", ["DayNightGame"] = "Jour et nuit",
            ["MagicGame"] = "Bulles magiques", ["BalloonsGame"] = "Ballons 3D", ["ColorsGame"] = "Couleurs",
            ["ShapesGame"] = "Formes", ["CountGame"] = "Compter", ["ShadowGame"] = "Les ombres", ["SameGame"] = "Le même",
            ["SeekFindGame"] = "Cherche et trouve", ["StringsGame"] = "Les ficelles", ["CupsGame"] = "Les gobelets",
            ["PuzzleGame"] = "Puzzle", ["FamiliesGame"] = "Les familles", ["MemoryGame"] = "Les paires",
            ["GooseGame"] = "Jeu de l'oie", ["HorseGame"] = "Petits chevaux", ["TicTacToeGame"] = "Morpion",
            ["ConnectFourGame"] = "Puissance 4", ["BirdSongGame"] = "Oiseaux chanteurs",
            ["FireworksGame"] = "Feux d'artifice", ["MagicMirrorGame"] = "Miroir magique", ["ChambouleGame"] = "Chamboule-tout", ["AventGame"] = "Calendrier de l'Avent", ["LetterGame"] = "Lettre au Père Noël", ["FishingGame"] = "La pêche", ["PotatoGame"] = "Patatou", ["MagicWindowGame"] = "Fenêtre magique", ["PieFaceGame"] = "Tartes à la crème", ["WaterJetGame"] = "Le jet d'eau", ["RaceGame"] = "La course", ["CookingGame"] = "La cuisine", ["LotoGame"] = "Le loto",
            ["ReadingGame"] = "Lire (prénom, mots, rimes)", ["MathGame"] = "Les nombres (un de plus, partager)",
            ["MusicSchoolGame"] = "L'école de musique", ["EnglishGame"] = "L'anglais", ["EmotionsGame"] = "Les émotions",
            ["TidyHouseGame"] = "Range la maison",
            ["onglet:accueil"] = "Accueil", ["onglet:stories"] = "Histoires", ["onglet:games"] = "Jeux (menu)",
            ["onglet:edu"] = "Éducatif (menu)", ["onglet:coloring"] = "Coloriage", ["onglet:music"] = "Musique",
            ["onglet:parcours"] = "Parcours", ["onglet:humeurs"] = "Humeurs animées", ["parler"] = "Parler (messages dits)", ["onglet:creer"] = "Créer (menu)",
            ["creer:peinture"] = "Créer · peintures gardées", ["creer:collage"] = "Créer · collages gardés", ["creer:sculpture"] = "Créer · vases cuits", ["creer:statue"] = "Créer · statues sculptées", ["creer:totem"] = "Créer · totems finis", ["creer:gravure"] = "Créer · gravures gardées",
            ["creer:potier:ouvert"] = "Créer · tour de potier (ouvert)", ["creer:statue:ouvert"] = "Créer · statue (ouvert)", ["creer:totem:ouvert"] = "Créer · totem (ouvert)", ["creer:gravure:ouvert"] = "Créer · gravure (ouvert)", ["creer:musique"] = "Créer · musiques gardées",
            ["creer:peinture:ouvert"] = "Créer · peindre (ouvert)", ["creer:collage:ouvert"] = "Créer · collage (ouvert)", ["creer:sculpture:ouvert"] = "Créer · sculpture (ouvert)", ["creer:fabrique:ouvert"] = "Créer · fabrique de musique (ouvert)", ["creer:galerie:ouvert"] = "Créer · galerie (ouvert)",
            ["ecoute:azure"] = "Écoute · clé Azure réglée", ["ecoute:question"] = "Écoute · questions entendues", ["ecoute:reponse"] = "Écoute · réponses choisies",
            ["ecoute:ia"] = "Écoute · réponses de l'IA", ["ecoute:devine"] = "Écoute · réponses devinées",
            ["ecoute:rebond"] = "Écoute · rebonds choisis", ["ecoute:autre"] = "Écoute · « Autre chose »", ["ecoute:pasca"] = "Écoute · « Pas ça »", ["ecoute:theme"] = "Écoute · mots pris dans un thème",
        };

        public static string Of(string key) => key != null && Games.TryGetValue(key, out var fr) ? fr : key ?? "";
    }
}

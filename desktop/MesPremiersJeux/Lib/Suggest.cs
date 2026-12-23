using System;
using System.Collections.Generic;
using System.Linq;
using System.IO;
using System.Net.Http;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// LES RÉPONSES PROPOSÉES : la phrase entendue part (texte seulement, jamais
    /// l'audio) vers eyzi.fr/api/parler avec le vocabulaire de l'enfant et les
    /// derniers échanges ; Claude renvoie le TYPE de ce qui a été dit (fermée,
    /// choix, ouverte, consigne, autre), une reformulation simple et des réponses
    /// à la première personne, reliées quand c'est possible aux mots du tableau.
    /// Sans réseau ou sans réglage : le type est deviné ici et des réponses de
    /// secours sont proposées (oui, non, les deux côtés d'un « ou », encore…).
    /// </summary>
    public static class Suggest
    {
        public sealed class Reponse { public string Texte, Emoji, Cle, Picto, Mot; }  // Mot : le mot français complet de l'image (« yaourt nature »)
        public sealed class Resultat
        {
            public string Type = "autre";   // fermee | choix | ouverte | consigne | autre
            public string Simple;
            public List<Reponse> Reponses = new List<Reponse>();
            public bool EnLigne;
            public string Erreur;           // pourquoi le serveur n'a pas répondu (affiché dans le bandeau)
            public string Chrono;           // « IA 1,2 s · serveur 1,9 s · total 3,4 s » : pour savoir d'où vient la lenteur
            public int Reste = -1;          // questions restantes ce mois-ci pour la licence (-1 : inconnu)
            public int Quota = -1;          // le quota mensuel annoncé par le serveur (-1 : inconnu)
            public bool QuotaPlein;         // le quota du mois est atteint : la tablette garde sa grille devinée
        }
        public sealed class Echange
        {
            public string Question, Reponse, Type;
            public List<string> Propositions = new List<string>(); // les cases proposées pour cette question
            public DateTime At = DateTime.Now;
            public bool Suite;                                      // « ou du chocolat » : la phrase complète la question d'avant
            public string Qui = "adulte";                           // adulte : une phrase entendue · enfant : ce que l'enfant a voulu dire (rebond, « Je veux dire »)
            public string Ecart;                                    // « autre » ou « pasca » : l'enfant est sorti des cases proposées
        }

        /// <summary>« ou du chocolat », « et de la vanille ? », « sinon dehors » : un fragment qui prolonge la question précédente.</summary>
        public static bool EstSuite(string text) => Regex.IsMatch(text ?? "", @"^\s*(ou alors|ou bien|ou|et|sinon|plutôt|aussi)\b", RegexOptions.IgnoreCase);
        public static string SansAmorce(string text) => Nettoie(Regex.Replace(text ?? "", @"^\s*(ou alors|ou bien|ou|et|sinon|plutôt|aussi)\s+", "", RegexOptions.IgnoreCase));

        /// <summary>Les réponses devinées pour un fragment : la nouvelle option d'abord, puis celles de la question d'avant.</summary>
        public static Resultat DefaultsSuite(string text, Echange precedent)
        {
            var r = new Resultat { Simple = text, Type = precedent?.Type == "ouverte" ? "ouverte" : "choix" };
            void Add(string tx, string e) => r.Reponses.Add(new Reponse { Texte = tx, Emoji = e, Cle = "", Picto = PictoDe(tx) });
            var neuf = SansAmorce(text);
            if (neuf.Length > 0) Add(neuf, "👉");
            foreach (var p in (precedent?.Propositions ?? new List<string>()).Where(x => x != "Autre chose" && x != "Les deux" && x != "Oui" && x != "Non").Take(6))
                if (!string.Equals(p, neuf, StringComparison.OrdinalIgnoreCase)) Add(p, "👉");
            Add("Autre chose", "💭");
            return r;
        }
        public sealed class Mot { public string Cle, Label; }

        private static readonly HttpClient Http = new HttpClient { Timeout = TimeSpan.FromSeconds(25) };
        public static string Url = "https://eyzi.fr/api/parler";

        /// <summary>Réveille la fonction du site (démarrage à froid) pour que la première phrase ne traîne pas.</summary>
        public static void Reveiller(Settings s)
        {
            if (s == null || !s.ListenAnswers || string.IsNullOrWhiteSpace(s.LicenceKey)) return;
            _ = Task.Run(async () => { try { await Http.PostAsync(Url, new StringContent("{\"ping\":1}", Encoding.UTF8, "application/json")); } catch { } });
        }

        public sealed class Contexte { public string Lieu, Jour; public List<string> Activites = new List<string>(); public List<string> Preferees = new List<string>(); }

        /// <summary>Les options d'une demande : une photo (JPEG en base64) et ce qu'elle montre (« scene » ou « enfant »), ou « Je veux dire… ».</summary>
        public sealed class Options
        {
            public string PhotoB64, Vue; public bool Spontane;
            public bool Rebond;      // l'enfant vient de répondre : que pourrait-il dire ensuite (préciser, demander, rebondir) ?
            public string Reponse;   // ce qu'il vient de dire, pour le rebond
        }

        /// <summary>« Regarde », « Dis Eyzi, regarde Laura » : la phrase demande une photo. Caméra avant si elle parle de l'enfant.</summary>
        public static bool EstRegard(string text, string prenom, out bool avant)
        {
            avant = false;
            var t = Arasaac.Norm(text ?? "");
            if (!Regex.IsMatch(t, @"^(eyzi[ ,]*)?(regarde|regardes|regarde moi|regarde ca|regarde la|photo)\b")) return false;
            var p = Arasaac.Norm(prenom ?? "");
            avant = (p.Length > 0 && t.Contains(p)) || Regex.IsMatch(t, @"\b(l enfant|son visage|sa tete|comment (elle|il) va|comment (elle|il) se sent|humeur|moi)\b");
            return true;
        }

        /// <summary>La question à poser à l'IA quand l'adulte n'a dit que « regarde » : ce qu'il reste après le mot.</summary>
        public static string QuestionDuRegard(string text, bool avant)
        {
            var reste = Regex.Replace(text ?? "", @"^\s*(dis\s+)?(eyzi[ ,]*)?(regarde(s)?(\s+(moi|ça|ca|la|le|bien))?)[ ,:!.]*", "", RegexOptions.IgnoreCase).Trim();
            if (reste.Length >= 4) return reste;
            return avant ? "Comment tu te sens ?" : "Qu'est-ce que tu vois ? Qu'est-ce que tu veux ?";
        }

        /// <summary>Le contexte du moment : lieu choisi, jour, activités du jour sur la tablette, réponses préférées.</summary>
        public static Contexte ContexteActuel(Settings s)
        {
            var c = new Contexte();
            switch ((s?.ParlerLieu ?? "maison").ToLowerInvariant())
            {
                case "ecole": c.Lieu = "à l'école"; break;
                case "dehors": c.Lieu = "dehors (parc, promenade, courses)"; break;
                case "voiture": c.Lieu = "en voiture"; break;
                default: c.Lieu = "à la maison"; break;
            }
            var now = DateTime.Now;
            var jours = new[] { "dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi" };
            c.Jour = jours[(int)now.DayOfWeek] + (now.DayOfWeek == DayOfWeek.Saturday || now.DayOfWeek == DayOfWeek.Sunday ? " (week-end)" : " (jour d'école)");
            try
            {
                foreach (var g in Progress.Load().Where(r => r.Day.Date == now.Date).OrderByDescending(r => r.Count).Take(6))
                    c.Activites.Add(ActivityNames.Of(g.Game));
            }
            catch { }
            try { c.Preferees = ReponsesPref.Preferees().Select(x => x.Texte).ToList(); } catch { }
            return c;
        }

        /// <summary>Essaie la clé Claude de la famille sans poser de question (gratuit). Rend « » si elle est bonne, sinon pourquoi.</summary>
        public static async Task<string> EssayerCle(Settings s, string cle)
        {
            if (s == null || string.IsNullOrWhiteSpace(s.LicenceKey)) return "Il faut d'abord un numéro de licence activé (page Licence & nuage).";
            try
            {
                var corps = "{\"testCle\":true,\"key\":\"" + Esc(s.LicenceKey) + "\",\"machine\":\"" + Esc(Environment.MachineName) + "\",\"cleClaude\":\"" + Esc(cle) + "\"}";
                using (var rep = await Http.PostAsync(Url, new StringContent(corps, Encoding.UTF8, "application/json")))
                {
                    if (rep.IsSuccessStatusCode) return "";
                    var msg = Cloud.JsonGet(await rep.Content.ReadAsStringAsync(), "message");
                    return string.IsNullOrEmpty(msg) ? "eyzi.fr n'a pas pu essayer la clé (" + (int)rep.StatusCode + ")." : msg;
                }
            }
            catch (Exception) { return "eyzi.fr ne répond pas : la tablette a-t-elle Internet ?"; }
        }

        public static Task<Resultat> Pour(Settings s, string question, IList<Mot> vocabulaire = null, IList<Echange> historique = null)
            => PourFlux(s, question, vocabulaire, historique, null, null, null);

        /// <summary>
        /// Comme PourFlux, mais l'enfant n'attend pas : si rien n'arrive pendant quatre secondes (douze avec une photo), on
        /// s'arrête là et on prend ce qui est déjà venu, ou les réponses devinées. Avant, sur un mauvais réseau, la tablette
        /// restait sur « Je réfléchis… » jusqu'à vingt-cinq secondes.
        /// « forcer » (ou le réglage « Toujours l'IA ») fait l'inverse, pour montrer Eyzi : on attend l'IA, et si le réseau
        /// lâche on redemande, jusqu'à trois fois.
        /// </summary>
        public static async Task<Resultat> PourFluxPatient(Settings s, string question, IList<Mot> vocabulaire, IList<Echange> historique, Contexte ctx,
                                                           Action<Resultat> surTete, Action<Reponse> surReponse, bool suite = false, Options opt = null, bool forcer = false)
        {
            if (forcer || (s != null && s.IaToujours))
            {
                for (int essai = 1; ; essai++)
                {
                    int n = 0;
                    var r = await PourFlux(s, question, vocabulaire, historique, ctx, surTete, x => { n++; surReponse?.Invoke(x); }, suite, opt);
                    // une réponse, un quota atteint, un refus, ou des cases déjà à l'écran : on ne redemande pas
                    if (r.EnLigne || r.QuotaPlein || n > 0 || essai >= 3 || string.IsNullOrEmpty(r.Erreur) || r.Erreur.StartsWith("HTTP 4")) return r;
                    Log.Write("suggest", "Toujours l'IA : nouvel essai après « " + r.Erreur + " »");
                    await Task.Delay(700);
                }
            }
            double patience = opt != null && !string.IsNullOrEmpty(opt.PhotoB64) ? 12 : 4;
            var verrou = new object();
            var signe = DateTime.Now;
            var recues = new List<Reponse>();
            Resultat tete = null;
            bool arret = false;
            var ia = PourFlux(s, question, vocabulaire, historique, ctx,
                t => { lock (verrou) { if (arret) return; signe = DateTime.Now; tete = t; } surTete?.Invoke(t); },
                r => { lock (verrou) { if (arret) return; signe = DateTime.Now; recues.Add(r); } surReponse?.Invoke(r); }, suite, opt);
            while (!ia.IsCompleted)
            {
                TimeSpan reste;
                lock (verrou) reste = TimeSpan.FromSeconds(recues.Count > 0 ? Math.Min(patience, 2.5) : patience) - (DateTime.Now - signe);
                if (reste <= TimeSpan.Zero)
                {
                    lock (verrou) arret = true;
                    Log.Write("suggest", "Réseau trop lent : on n'attend plus (" + recues.Count + " réponses reçues)");
                    _ = ia.ContinueWith(x => { var _ = x.Exception; }, TaskContinuationOptions.OnlyOnFaulted);
                    if (recues.Count >= 2) return new Resultat { EnLigne = true, Type = tete?.Type ?? "autre", Simple = tete?.Simple, Reponses = recues, Chrono = "réseau lent" };
                    var d = Defaults(question);
                    d.Erreur = "le réseau est trop lent";
                    return d;
                }
                await Task.WhenAny(ia, Task.Delay(reste));
            }
            return await ia;
        }

        /// <summary>
        /// Une question à laquelle la tablette répond aussi bien que l'IA, tout de suite et sans réseau : oui ou non, ou
        /// « A ou B ». Au moindre doute (un « qui », un « où » au milieu), non : l'IA fera mieux. (Les mêmes règles que la
        /// version web, site/web/js/devine.js.)
        /// </summary>
        public static bool EstSimple(string q)
        {
            var t = QuestionNue(q); var nue = Regex.Replace(t, @"\s*\?$", ""); var type = TypeDe(q);
            if (type == "choix") { var o = OptionsDuChoix(q); return o.Count >= 2 && o.All(x => x.Split(' ').Length <= 5); }
            return type == "fermee" && !Regex.IsMatch(nue, Av + "(qui|où|quand|comment|pourquoi)" + Ap)
                && (t.EndsWith("?") || Regex.IsMatch(nue, "^(est[- ]ce (que|qu')|tu (veux|as|es|aimes) |t'(as|es) |ça va|" + Tu + ")"));
        }

        /// <summary>
        /// Demande les réponses EN FLUX : « surTete » reçoit le type et la phrase simple dès qu'ils sont
        /// connus, « surReponse » chaque réponse dès qu'elle est écrite. Renvoie le résultat complet.
        /// </summary>
        public static async Task<Resultat> PourFlux(Settings s, string question, IList<Mot> vocabulaire, IList<Echange> historique, Contexte ctx,
                                                    Action<Resultat> surTete, Action<Reponse> surReponse, bool suite = false, Options opt = null)
        {
            var res = Defaults(question);
            // L'accord de la famille se vérifie ICI, là où tout part : aucun écran ne peut l'oublier.
            if (s == null || !s.ListenAnswers || !s.IaConsent || string.IsNullOrWhiteSpace(s.LicenceKey)) return res;
            try
            {
                ctx = ctx ?? ContexteActuel(s);
                var habitudes = new List<Habitudes.Entree>();
                try { habitudes = opt != null && opt.Spontane ? Habitudes.Pour("je veux dire", 8) : Habitudes.Pour(question, 8); } catch { }
                var sb = new StringBuilder();
                sb.Append("{\"key\":\"").Append(Esc(s.LicenceKey)).Append("\",\"machine\":\"").Append(Esc(Environment.MachineName))
                  .Append("\",\"child\":\"").Append(Esc(s.ChildName ?? "")).Append("\",\"question\":\"").Append(Esc(question)).Append("\"")
                  .Append(",\"age\":").Append(s.ChildAge).Append(",\"profil\":\"").Append(Esc(s.ChildProfile ?? "")).Append("\"")
                  .Append(",\"heure\":").Append(DateTime.Now.Hour).Append(",\"moment\":\"").Append(Moment(DateTime.Now)).Append("\"")
                  .Append(",\"lieu\":\"").Append(Esc(ctx.Lieu)).Append("\",\"jour\":\"").Append(Esc(ctx.Jour)).Append("\"");
                if (ctx.Activites.Count > 0) sb.Append(",\"activites\":[").Append(string.Join(",", ctx.Activites.Select(a => "\"" + Esc(a) + "\""))).Append("]");
                if (ctx.Preferees.Count > 0) sb.Append(",\"preferees\":[").Append(string.Join(",", ctx.Preferees.Select(a => "\"" + Esc(a) + "\""))).Append("]");
                if (vocabulaire != null && vocabulaire.Count > 0)
                    sb.Append(",\"vocab\":[").Append(string.Join(",", vocabulaire.Take(120).Select(m => "{\"cle\":\"" + Esc(m.Cle) + "\",\"mot\":\"" + Esc(m.Label) + "\"}"))).Append("]");
                if (historique != null && historique.Count > 0)
                    sb.Append(",\"historique\":[").Append(string.Join(",", historique.Skip(Math.Max(0, historique.Count - Conversation.Garder)).Select(h =>
                        "{\"q\":\"" + Esc(h.Question) + "\",\"r\":\"" + Esc(h.Reponse ?? "") + "\",\"t\":\"" + Esc(h.Type ?? "") + "\",\"qui\":\"" + Esc(h.Qui ?? "adulte") + "\",\"il\":" + (int)Math.Max(0, (DateTime.Now - h.At).TotalMinutes)
                        + (string.IsNullOrEmpty(h.Ecart) ? "" : ",\"ecart\":\"" + Esc(h.Ecart) + "\"") + ",\"p\":[" + string.Join(",", h.Propositions.Take(8).Select(x => "\"" + Esc(x) + "\"")) + "]}"))).Append("]");
                if (suite) sb.Append(",\"suite\":true");
                if (!string.IsNullOrWhiteSpace(s.ClaudeKey)) sb.Append(",\"cleClaude\":\"").Append(Esc(s.ClaudeKey.Trim())).Append("\"");
                if (habitudes.Count > 0)
                    sb.Append(",\"habitudes\":[").Append(string.Join(",", habitudes.Select(h => "{\"q\":\"" + Esc(h.Question) + "\",\"r\":\"" + Esc(h.Reponse) + "\",\"n\":" + h.N + "}"))).Append("]");
                if (opt != null && opt.Spontane) sb.Append(",\"spontane\":true");
                if (opt != null && opt.Rebond) sb.Append(",\"rebond\":true,\"reponse\":\"").Append(Esc(opt.Reponse ?? "")).Append("\"");
                if (opt != null && !string.IsNullOrEmpty(opt.PhotoB64)) sb.Append(",\"vue\":\"").Append(Esc(opt.Vue ?? "scene")).Append("\",\"photo\":\"").Append(opt.PhotoB64).Append("\"");
                sb.Append("}");

                var chrono = System.Diagnostics.Stopwatch.StartNew();
                var req = new HttpRequestMessage(HttpMethod.Post, Url) { Content = new StringContent(sb.ToString(), Encoding.UTF8, "application/json") };
                var resp = await Http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead);
                if (!resp.IsSuccessStatusCode)
                {
                    var json = await resp.Content.ReadAsStringAsync();
                    Log.Write("ecoute", "Réponses : HTTP " + (int)resp.StatusCode + " " + json);
                    var msg = Cloud.JsonGet(json, "message");
                    bool quota = string.Equals(Cloud.JsonGet(json, "quota"), "true", StringComparison.OrdinalIgnoreCase);
                    if (string.IsNullOrEmpty(msg)) msg = Regex.Replace(json ?? "", "<[^>]+>", " ").Trim();
                    if (msg.Length > 160) msg = msg.Substring(0, 160) + "…";
                    res.QuotaPlein = quota;
                    res.Erreur = quota ? msg : "HTTP " + (int)resp.StatusCode + " " + msg;
                    return res;
                }
                var fin = new Resultat { Simple = question, Type = res.Type };
                double msIa = 0, msSrv = 0; bool tete = false; double premiere = 0;
                using (var stream = await resp.Content.ReadAsStreamAsync())
                using (var reader = new StreamReader(stream, Encoding.UTF8))
                {
                    string line;
                    while ((line = await reader.ReadLineAsync()) != null)
                    {
                        line = line.Trim();
                        if (line.Length == 0) continue;
                        if (line.Contains("\"erreur\"")) { fin.Erreur = Cloud.JsonGet(line, "erreur"); break; }
                        if (line.Contains("\"reponse\""))
                        {
                            var r = new Reponse { Texte = (Cloud.JsonGet(line, "texte") ?? "").Trim(), Emoji = Cloud.JsonGet(line, "emoji") ?? "", Cle = Cloud.JsonGet(line, "cle") ?? "", Picto = Cloud.JsonGet(line, "picto") ?? "", Mot = Cloud.JsonGet(line, "mot") ?? "" };
                            if (r.Texte.Length == 0) continue;
                            if (premiere == 0) premiere = chrono.ElapsedMilliseconds;
                            fin.Reponses.Add(r);
                            try { surReponse?.Invoke(r); } catch { }
                        }
                        else if (line.Contains("\"fin\""))
                        {
                            double.TryParse(Cloud.JsonGet(line, "ia") ?? "", System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out msIa);
                            double.TryParse(Cloud.JsonGet(line, "total") ?? "", System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out msSrv);
                            if (int.TryParse(Cloud.JsonGet(line, "reste") ?? "", out int reste)) fin.Reste = reste;
                            if (int.TryParse(Cloud.JsonGet(line, "quota") ?? "", out int quotaN)) fin.Quota = quotaN;
                        }
                        else if (line.Contains("\"type\""))
                        {
                            var type = (Cloud.JsonGet(line, "type") ?? "").Trim();
                            if (type.Length > 0) fin.Type = type;
                            var simple = Cloud.JsonGet(line, "simple");
                            if (!string.IsNullOrWhiteSpace(simple)) fin.Simple = simple;
                            if (!tete) { tete = true; try { surTete?.Invoke(fin); } catch { } }
                        }
                        else if (line.Contains("\"reponses\""))
                        {
                            // Réponse entière d'un coup (hébergeur sans flux) : même lecture qu'avant.
                            var type = (Cloud.JsonGet(line, "type") ?? "").Trim(); if (type.Length > 0) fin.Type = type;
                            var simple = Cloud.JsonGet(line, "simple"); if (!string.IsNullOrWhiteSpace(simple)) fin.Simple = simple;
                            if (!tete) { tete = true; try { surTete?.Invoke(fin); } catch { } }
                            int iRep = line.IndexOf("\"reponses\"", StringComparison.Ordinal);
                            foreach (Match m in Regex.Matches(line.Substring(iRep), @"\{[^{}]*\}"))
                            {
                                var r = new Reponse { Texte = (Cloud.JsonGet(m.Value, "texte") ?? "").Trim(), Emoji = Cloud.JsonGet(m.Value, "emoji") ?? "", Cle = Cloud.JsonGet(m.Value, "cle") ?? "", Picto = Cloud.JsonGet(m.Value, "picto") ?? "", Mot = Cloud.JsonGet(m.Value, "mot") ?? "" };
                                if (r.Texte.Length == 0) continue;
                                fin.Reponses.Add(r);
                                try { surReponse?.Invoke(r); } catch { }
                            }
                        }
                    }
                }
                chrono.Stop();
                if (fin.Reponses.Count == 0) { res.Erreur = fin.Erreur ?? "aucune réponse"; return res; }
                fin.EnLigne = true;
                fin.Chrono = string.Format(System.Globalization.CultureInfo.GetCultureInfo("fr-FR"), "première case {0:0.0} s · IA {1:0.0} s · total {2:0.0} s", premiere / 1000.0, msIa / 1000.0, chrono.ElapsedMilliseconds / 1000.0);
                Log.Write("ecoute", "Réponses : " + fin.Chrono);
                return fin;
            }
            catch (Exception ex) { Log.Write("ecoute", "Réponses : " + ex.Message); res.Erreur = ex.Message; return res; }
        }

        /// <summary>Le moment de la journée, pour que les réponses collent à l'heure (petit-déjeuner, goûter…).</summary>
        public static string Moment(DateTime t)
        {
            int h = t.Hour;
            if (h < 6) return "la nuit";
            if (h < 10) return "le petit-déjeuner, le matin";
            if (h < 12) return "la matinée";
            if (h < 14) return "le déjeuner";
            if (h < 16) return "le début d'après-midi";
            if (h < 18) return "le goûter";
            if (h < 20) return "le dîner";
            return "le soir, avant le coucher";
        }

        // ------------------------------------------------------------------
        //  COMPRENDRE UNE QUESTION SANS L'IA. Les mêmes règles que la version web (site/web/js/devine.js) : ce qui change
        //  ici doit changer là-bas.
        // ------------------------------------------------------------------
        private const string Tu = @"(veux|voudrais|as|es|vas|fais|peux|aimes|aimerais|préfères|sais|dois|viens|sens|penses|prends|choisis|manges|bois|joues|regardes|dis|vois|cherches|attends|écoutes)[- ]tu(?![\p{L}\p{N}_])";
        private const string Av = @"(?<![\p{L}\p{N}_])", Ap = @"(?![\p{L}\p{N}_])";
        private static readonly Regex RxDebut = new Regex(@"^(qu'|quoi|qui |où |ou est|quand |combien|comment|quel |quelle |quels |quelles |lequel|laquelle|pourquoi|(à|de|avec|chez|pour) (quoi|qui|quel|quelle|quels|quelles)|que " + Tu + "|que tu |est[- ]ce|tu |t'|on |ça |c'est|il y a|il faut|il est|" + Tu + "|viens|donne|regarde|allez|mets|prends|attends|arrête|raconte|dis[- ]moi)");
        private static readonly Regex RxDebutChoix = new Regex(@"^(le |la |les |l'|du |de |des |un |une |au |à |en |chez |dans |avec )");
        private static readonly Regex RxAppel = new Regex(@"[ ,]+(ma|mon) (chérie|chéri|puce|cœur|coeur|amour|belle|beau|grand|grande|fille|poussin|bébé|loulou|louloute|trésor)$|[ ,]+(s'il te plaît|s'il te plait|hein|dis)$");

        /// <summary>
        /// Une phrase telle qu'on la DIT, ramenée à la question : sans le prénom ni les petits mots devant (« Laura, que
        /// veux-tu… », « alors Laura… ») ou derrière (« … ma chérie »).
        /// </summary>
        public static string QuestionNue(string q)
        {
            var t = Regex.Replace((q ?? "").Trim().ToLowerInvariant().Replace('’', '\''), @"\s+", " ");
            bool demande = Regex.IsMatch(t, @"\?\s*$");
            t = Regex.Replace(t, @"[?!. ]+$", "");
            string prenom = "";
            try { prenom = (Settings.Load().ChildName ?? "").Trim().ToLowerInvariant(); } catch { }
            for (int n = 0; n < 2; n++)
            {
                t = RxAppel.Replace(t, "");
                if (prenom.Length > 0 && t.EndsWith(" " + prenom) && !Regex.IsMatch(t, Av + "(ou|et|de|à|pour|avec|chez) " + Regex.Escape(prenom) + "$"))
                    t = Regex.Replace(t.Substring(0, t.Length - prenom.Length), "[ ,]+$", "");
            }
            bool choix = Regex.IsMatch(t, @"\sou\s");
            bool Debute(string x) => RxDebut.IsMatch(x) || (choix && RxDebutChoix.IsMatch(x));
            if (!Debute(t) && !Regex.IsMatch(t, "^(je |j'|nous |il |elle |ils |elles )")) // « je t'aime » n'est pas une question
            {
                var mots = t.Split(' ');
                for (int k = 1; k <= 3 && k < mots.Length; k++)
                {
                    if (mots[k - 1] == "ou") break;     // « papa ou maman » : le premier mot est une réponse
                    var suite = string.Join(" ", mots.Skip(k));
                    if (Debute(suite)) { t = suite; break; }
                }
            }
            return t + (demande ? " ?" : "");
        }

        /// <summary>Le type de phrase deviné sans serveur.</summary>
        public static string TypeDe(string q)
        {
            var t = QuestionNue(q); var nue = Regex.Replace(t, @"\s*\?$", ""); bool demande = t.EndsWith("?");
            if (nue.Length == 0) return "autre";
            if (Regex.IsMatch(nue, @"\sou (pas|non)$")) return "fermee";
            if (Regex.IsMatch(nue, @"\sou\s") && (demande || Regex.IsMatch(nue, "^(tu |t'|on |est[- ]ce|qu|" + Tu + ")") || RxDebutChoix.IsMatch(nue))) return "choix";
            // un mot interrogatif au début (« que veux-tu », « à quoi »), n'importe où (« tu veux faire quoi ce soir »), ou à la fin (« tu as mal où »)
            if (Regex.IsMatch(nue, "^(que " + Tu + "|que tu |qu'est|qu'|quoi|qui" + Ap + "|où" + Ap + "|ou est|quand|combien|comment|quel|quelle|quels|quelles|lequel|laquelle|(à|de|avec|chez|pour) (quoi|qui|quel|quelle)|pourquoi|dis[- ]moi)")) return "ouverte";
            if (Regex.IsMatch(nue, @"^que(?=\s)")) return "ouverte";
            if (Regex.IsMatch(nue, Av + "(quoi|quel|quelle|quels|quelles|combien|lequel|laquelle|lesquels|lesquelles)" + Ap) && !Regex.IsMatch(nue, "n'importe (quoi|quel|quelle|lequel|laquelle)")) return "ouverte";
            if (Regex.IsMatch(nue, Av + "(qui|où|quand|comment|pourquoi)$|" + Av + "que " + Tu + "|qu'est[- ]ce|" + Av + "(vu|voir|invité|invite|avec|chez|pour) qui" + Ap + "|"
                + Av + "(vas|va|aller|allé|allée|mal|pars|partir|mettre|jouer|dormir|manger) où" + Ap + "|" + Av + "(vas|va|pars|part|vient|arrive|mange|joue|rentre) quand" + Ap)) return "ouverte";
            if (!demande && Regex.IsMatch(nue, @"^(on va|viens|donne|regarde|allez|c'est l'heure|il faut|on doit|attends|arrête|mets|prends)")) return "consigne";
            if (demande || Regex.IsMatch(nue, "^(est[- ]ce qu|tu |t'|on |il y a|c'est|ça |" + Tu + ")")) return "fermee";
            return "autre";
        }

        /// <summary>Sans serveur : des réponses selon le type deviné.</summary>
        private static readonly HashSet<string> Tetes = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "au", "aux", "à", "de", "du", "des", "d'", "le", "la", "les", "l'", "un", "une", "en", "avec", "chez", "dans", "sur" };

        /// <summary>
        /// Les options d'une question à choix, sans le début de la phrase :
        /// « Laura, veux-tu un yaourt au chocolat, à la vanille ou aux fruits ? » → au chocolat · à la vanille · aux fruits.
        /// </summary>
        public static List<string> OptionsDuChoix(string q)
        {
            var res = new List<string>();
            // la question sans son habillage, avec ses majuscules d'origine (« chez mamie Josette »)
            var nue = Regex.Replace(QuestionNue(q), @"\s*\?$", "");
            var entiere = Regex.Replace((q ?? "").Replace('’', '\''), @"\s+", " ").Trim();
            int ou = entiere.ToLowerInvariant().IndexOf(nue, StringComparison.Ordinal);
            var s = ou >= 0 ? entiere.Substring(ou, nue.Length) : nue;
            if (s.Length == 0) return res;
            s = Regex.Replace(s, @"^[A-ZÀ-Ý][\wà-ÿ-]+\s*,\s*", ""); // « Laura, … »
            var m = Regex.Match(s, @"^(.+?)\s+ou\s+(?:bien\s+)?(.+)$", RegexOptions.IgnoreCase);
            if (!m.Success) return res;
            var gauche = m.Groups[1].Value; var droite = m.Groups[2].Value;
            var morceaux = gauche.Split(',').Select(x => x.Trim()).Where(x => x.Length > 0).ToList();
            if (morceaux.Count == 0) return res;
            // Le premier morceau porte le début de la question : on garde ce qui suit le verbe…
            var premier = morceaux[0];
            var mv = Regex.Match(premier, @"(?:veux|préfères|prends|choisis|aimes|voudrais|plutôt|veux-tu|tu veux|préfères-tu|tu préfères|voulez-vous|est-ce que)\s+(?:tu\s+|vous\s+)?(?:veux\s+|préfères\s+)?(.+)$", RegexOptions.IgnoreCase);
            if (mv.Success) premier = mv.Groups[1].Value.Trim();
            // … et, si la liste a des virgules (« au chocolat, à la vanille ou aux fruits »), on coupe au dernier petit mot de tête : « un yaourt au chocolat » → « au chocolat ».
            if (morceaux.Count >= 2)
            {
                var mots = premier.Split(' ');
                int coupe = -1;
                for (int i = mots.Length - 2; i >= 1; i--) if (Tetes.Contains(mots[i]) || mots[i].EndsWith("'") && Tetes.Contains(mots[i])) { coupe = i; break; }
                if (coupe > 0) premier = string.Join(" ", mots.Skip(coupe));
            }
            res.Add(premier);
            res.AddRange(morceaux.Skip(1));
            res.Add(droite.Trim());
            return res.Select(Nettoie).Where(x => x.Length > 0).Distinct(StringComparer.OrdinalIgnoreCase).Take(6).ToList();
        }

        /// <summary>Sans IA, quand la caméra avant a regardé l'enfant : des ressentis à confirmer.</summary>
        public static Resultat DefaultsHumeur(string q)
        {
            var r = new Resultat { Simple = q, Type = "humeur" };
            void Add(string t, string mot, string e) => r.Reponses.Add(new Reponse { Texte = t, Mot = mot, Emoji = e, Cle = "", Picto = "" });
            Add("Ça va", "content", "🙂"); Add("Je suis fatiguée", "fatigue", "😴"); Add("Je suis contente", "joie", "🥳"); Add("J'ai mal", "douleur", "🤕");
            Add("Je suis triste", "triste", "😢"); Add("Je veux un câlin", "câlin", "🤗"); Add("Autre chose", "", "💭");
            return r;
        }

        /// <summary>Sans IA, après une réponse de l'enfant : ce qu'il pourrait dire ensuite (préciser, demander, rebondir).</summary>
        public static Resultat DefaultsRebond(string question, string reponse)
        {
            var r = new Resultat { Simple = reponse, Type = "rebond" };
            void Add(string t, string mot, string e) => r.Reponses.Add(new Reponse { Texte = t, Mot = mot, Emoji = e, Cle = "", Picto = "" });
            Add("Encore", "encore", "🔁"); Add("Et toi ?", "toi", "👉"); Add("Pourquoi ?", "pourquoi", "❓"); Add("Maintenant !", "maintenant", "⚡");
            Add("Avec toi", "ensemble", "🤝"); Add("Je t'aime", "amour", "❤️");
            return r;
        }

        /// <summary>😴 La veille fatigue : la question et ses réponses, sans IA.</summary>
        public static Resultat DefaultsFatigue()
        {
            var r = new Resultat { Simple = "Tu es fatiguée ? On arrête ?", Type = "humeur" };
            void Add(string t, string mot, string e) => r.Reponses.Add(new Reponse { Texte = t, Mot = mot, Emoji = e, Cle = "", Picto = "" });
            Add("Oui, je suis fatiguée", "fatigue", "😴"); Add("Non, je continue", "jouer", "💪"); Add("Je veux autre chose", "", "💭"); Add("Je veux un câlin", "câlin", "🤗");
            return r;
        }

        public static Resultat Defaults(string q)
        {
            var r = new Resultat { Simple = q, Type = TypeDe(q) };
            void Add(string t, string e) => r.Reponses.Add(new Reponse { Texte = t, Emoji = e, Cle = "", Picto = PictoDe(t) });
            switch (r.Type)
            {
                case "choix":
                {
                    var options = OptionsDuChoix(q);
                    if (options.Count >= 2) { foreach (var o in options) Add(o, "👉"); if (options.Count == 2) Add("Les deux", "🤲"); }
                    else { Add("Oui", "✅"); Add("Non", "❌"); }
                    Add("Autre chose", "💭");
                    break;
                }
                case "ouverte":
                {
                    var t = (q ?? "").ToLowerInvariant();
                    if (Regex.IsMatch(t, @"mang|goûter|gouter|repas|dîner|diner|déjeun|dejeun|petit[- ]déj"))
                    {
                        int h = DateTime.Now.Hour;
                        bool repas = Regex.IsMatch(t, @"dîner|diner|(?<!petit[- ])déj|soir|midi"); // « ce soir » dit à 17 h : le dîner, pas le goûter
                        bool matin = Regex.IsMatch(t, @"petit[- ]déj|matin") || (h < 10 && !repas && !Regex.IsMatch(t, @"goûter|gouter"));
                        bool gouter = Regex.IsMatch(t, @"goûter|gouter") || (h >= 15 && h < 18 && !repas && !matin);
                        if (matin) { Add("Une tartine", "🍞"); Add("Des céréales", "🥣"); Add("Un chocolat chaud", "☕"); Add("Une banane", "🍌"); Add("Un yaourt", "🥛"); Add("Autre chose", "💭"); }
                        else if (gouter) { Add("Une compote", "🍎"); Add("Un gâteau", "🍪"); Add("Un pain au chocolat", "🥐"); Add("Un yaourt", "🥣"); Add("Un fruit", "🍓"); Add("Autre chose", "💭"); }
                        else { Add("Des pâtes", "🍝"); Add("De la purée", "🥔"); Add("Du poulet", "🍗"); Add("Un yaourt", "🥣"); Add("Une compote", "🍎"); Add("Autre chose", "💭"); }
                    }
                    else if (Regex.IsMatch(t, @"boire|soif|bois")) { Add("De l'eau", "💧"); Add("Du jus", "🧃"); Add("Du lait", "🥛"); Add("Un chocolat", "☕"); Add("Autre chose", "💭"); }
                    else if (Regex.IsMatch(t, @"\bmal\b|bobo|douleur")) { Add("La tête", "🤕"); Add("Le ventre", "🤢"); Add("La jambe", "🦵"); Add("Le bras", "💪"); Add("Les dents", "🦷"); Add("Nulle part", "🙂"); }
                    else if (Regex.IsMatch(t, @"\bqui\b|avec qui")) { Add("Papa", "👨"); Add("Maman", "👩"); Add("Mamie", "👵"); Add("Papi", "👴"); Add("Personne", "🙅"); }
                    else if (Regex.IsMatch(t, @"\boù\b|aller")) { Add("Dehors", "🌳"); Add("Dans ma chambre", "🛏️"); Add("Au parc", "🛝"); Add("Chez mamie", "🏡"); Add("Nulle part", "🏠"); }
                    else if (Regex.IsMatch(t, @"comment ça va|comment tu vas|ça va")) { Add("Bien", "😊"); Add("Pas bien", "😢"); Add("Fatiguée", "😴"); Add("J'ai mal", "🤕"); Add("Contente", "🥳"); }
                    else { Add("Jouer", "🎮"); Add("Une histoire", "📖"); Add("De la musique", "🎵"); Add("Dehors", "🌳"); Add("Un câlin", "🤗"); Add("Autre chose", "💭"); }
                    break;
                }
                case "consigne": Add("D'accord", "👍"); Add("Non", "❌"); Add("Attends", "✋"); break;
                case "fermee": Add("Oui", "✅"); Add("Non", "❌"); Add("Je ne sais pas", "🤷"); break;
                default: Add("D'accord", "👍"); Add("Encore", "🔁"); Add("Je t'aime", "❤️"); break;
            }
            return r;
        }

        // Les mots anglais des réponses de secours, pour la banque de pictos.
        private static readonly Dictionary<string, string> PictoFr = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["Oui"] = "yes", ["Non"] = "no", ["Je ne sais pas"] = "don't know", ["Les deux"] = "both", ["Autre chose"] = "other", ["D'accord"] = "ok", ["Attends"] = "wait", ["Encore"] = "again", ["Je t'aime"] = "love",
            ["Du pain"] = "bread", ["Une compote"] = "apple", ["Un yaourt"] = "yogurt", ["Des pâtes"] = "pasta", ["Un gâteau"] = "cake", ["Une tartine"] = "toast", ["Des céréales"] = "cereal", ["Un chocolat chaud"] = "hot chocolate",
            ["Une banane"] = "banana", ["Un pain au chocolat"] = "croissant", ["Un fruit"] = "fruit", ["De la purée"] = "mashed potato", ["Du poulet"] = "chicken", ["De l'eau"] = "water", ["Du jus"] = "juice", ["Du lait"] = "milk", ["Un chocolat"] = "hot chocolate",
            ["La tête"] = "head", ["Le ventre"] = "tummy", ["La jambe"] = "leg", ["Le bras"] = "arm", ["Les dents"] = "teeth", ["Nulle part"] = "nowhere",
            ["Papa"] = "dad", ["Maman"] = "mum", ["Mamie"] = "grandma", ["Papi"] = "grandad", ["Personne"] = "nobody",
            ["Dehors"] = "outside", ["Dans ma chambre"] = "bedroom", ["Au parc"] = "park", ["Chez mamie"] = "house", ["Bien"] = "happy", ["Pas bien"] = "sad", ["Fatiguée"] = "tired", ["J'ai mal"] = "pain", ["Contente"] = "happy",
            ["Jouer"] = "play", ["Une histoire"] = "book", ["De la musique"] = "music", ["Un câlin"] = "hug", ["Dormir"] = "sleep", ["Manger"] = "eat", ["Boire"] = "drink",
        };
        private static string PictoDe(string t) => PictoFr.TryGetValue(t ?? "", out var p) ? p : "";

        private static string Nettoie(string s)
        {
            s = Regex.Replace(s.Trim().TrimEnd('?', '.', '!', ' '), @"^(plutôt|bien)\s+", "", RegexOptions.IgnoreCase);
            return s.Length > 0 ? char.ToUpper(s[0]) + s.Substring(1) : s;
        }

        private static string Esc(string v) => (v ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\n", " ").Replace("\r", " ");
    }
}

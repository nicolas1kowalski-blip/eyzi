using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Threading;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 📹 LES APPELS VIDÉO dans l'application. Le proche ouvre son lien (eyzi.fr/visio.html) sur son téléphone ; l'image et
    /// le son vont directement d'un appareil à l'autre. Ici : le carnet des proches (un petit fichier du contenu de la
    /// famille, donc partagé et chiffré entre les tablettes), et la page qui porte l'image (Appel/appel.html, avec le même
    /// moteur que la version web), à qui l'on parle par messages.
    /// </summary>
    public static class Appels
    {
        public sealed class Proche { public string Id, Nom, Secret; public bool Present; }

        public const string Hote = "appel.eyzi";
        private static readonly HttpClient Http = new HttpClient { Timeout = TimeSpan.FromSeconds(4) };
        private static readonly List<Proche> _proches = new List<Proche>();
        private static readonly HashSet<string> _retires = new HashSet<string>();   // retirés ici : on ne les reprend pas dans le nuage
        private static bool _lu, _pret, _enCours;
        private static WebView2 _vue;
        private static Settings _s;

        /// <summary>L'état d'un appel change : le proche, l'état (libre, appelle, sonne, connecte, en-ligne, coupe), la raison.</summary>
        public static event Action<Proche, string, string> Etat;
        /// <summary>Pourquoi le dernier appel n'a pas abouti (les sortes de chemins trouvés, sans aucune adresse) : pour l'accompagnant et l'éditeur.</summary>
        public static string Detail { get; private set; } = "";
        public static event Action<string> Question;
        /// <summary>Le proche envoie des étoiles, des bulles… : elles volent sur l'image, et la tablette le dit.</summary>
        public static event Action<string> Surprise;
        public static event Action Presence, Image, CarnetChange;
        public static event Action<string, bool> Bascule;
        /// <summary>Combien de téléphones du proche sonnent, page fermée (0 : aucun n'a accepté de sonner).</summary>
        public static event Action<Proche, int> Telephones;
        /// <summary>Un proche vient de mettre sa photo : elle attend sur eyzi.fr.</summary>
        public static event Action VisageArrive;

        /// <summary>Pourquoi les appels ne marchent pas ici (vide : tout va bien).</summary>
        public static string Panne { get; private set; } = "";
        public static bool EnLigne { get; private set; }

        // ------------------------------------------------------------------ le carnet
        private static string Fichier => Path.Combine(UserContent.RootDir, "proches.ini");

        public static List<Proche> Liste()
        {
            if (!_lu) Relire();
            return _proches.ToList();
        }

        /// <summary>Relit le carnet (une autre tablette a pu y ajouter quelqu'un).</summary>
        public static void Relire()
        {
            _lu = true;
            var avant = string.Join("|", _proches.Select(p => p.Id + p.Nom));
            var neufs = new List<Proche>();
            try
            {
                if (File.Exists(Fichier))
                    foreach (var l in File.ReadAllLines(Fichier, Encoding.UTF8))
                    {
                        var m = l.Split(new[] { '|' }, 3);
                        if (m.Length == 3 && m[0].Length > 0 && m[1].Length == 0) { _retires.Add(m[0]); continue; }   // « id|| » : retiré
                        if (m.Length == 3 && m[1].Length >= 20 && m[2].Trim().Length > 0 && neufs.All(p => p.Id != m[0]))
                            neufs.Add(new Proche { Id = m[0], Secret = m[1], Nom = m[2].Trim(), Present = _proches.Any(p => p.Id == m[0] && p.Present) });
                    }
            }
            catch (Exception ex) { Log.Write("appel", "Carnet : " + ex.Message); return; }
            _proches.Clear(); _proches.AddRange(neufs);
            if (avant != string.Join("|", _proches.Select(p => p.Id + p.Nom))) { EnvoyerCarnet(); Gens.Oublier(); CarnetChange?.Invoke(); }
        }

        private static void Ecrire()
        {
            try { Directory.CreateDirectory(UserContent.RootDir); File.WriteAllLines(Fichier, _proches.Select(p => p.Id + "|" + p.Secret + "|" + p.Nom).Concat(_retires.Skip(Math.Max(0, _retires.Count - 60)).Select(id => id + "||")), new UTF8Encoding(false)); }
            catch (Exception ex) { Log.Write("appel", "Carnet : " + ex.Message); }
            EnvoyerCarnet();
            Gens.Oublier(); CarnetChange?.Invoke();
        }

        private static string Alea(int octets)
        {
            var b = new byte[octets];
            using (var r = new RNGCryptoServiceProvider()) r.GetBytes(b);
            return Convert.ToBase64String(b).Replace('+', '-').Replace('/', '_').TrimEnd('=');
        }

        public static Proche Ajouter(string nom)
        {
            nom = (nom ?? "").Replace("|", " ").Replace("\r", " ").Replace("\n", " ").Trim();
            if (nom.Length == 0) return null;
            Liste();
            var p = new Proche { Id = Alea(6), Secret = Alea(16), Nom = nom.Length > 24 ? nom.Substring(0, 24) : nom };
            _proches.Add(p);
            Ecrire();
            return p;
        }

        public static void Retirer(string id, Settings s)
        {
            var parti = Liste().FirstOrDefault(p => p.Id == id);
            if (parti == null) return;
            _ = Visages.Oter(parti);
            _proches.RemoveAll(p => p.Id == id);
            _retires.Add(id);
            Ecrire();
            _ = Task.Run(async () => { try { if (FamilyCloud.Available(s)) await FamilyCloud.EffacerAsync(s, "appels/" + id + ".enc"); } catch { /* il n'y était pas, ou pas de réseau : la marque « retiré » suffit */ } });
        }

        /// <summary>Un parent s'est inscrit depuis son téléphone (eyzi.fr/famille → « Appeler ») : on l'ajoute au carnet. Rend combien sont nouveaux.</summary>
        public static async Task<int> ReleverAsync(Settings s)
        {
            Liste();
            int n = 0;
            foreach (var nom in (await FamilyCloud.ListeAsync(s, "appels")).Where(x => x.EndsWith(".enc", StringComparison.Ordinal)).Take(20))
            {
                var id = nom.Substring(0, nom.Length - 4);
                if (_retires.Contains(id) || _proches.Any(p => p.Id == id)) continue;
                try
                {
                    var json = Encoding.UTF8.GetString(await FamilyCloud.LireAsync(s, "appels/" + nom));
                    var qui = (Cloud.JsonGet(json, "nom") ?? "").Replace("|", " ").Replace("\r", " ").Replace("\n", " ").Trim();
                    var secret = Cloud.JsonGet(json, "secret") ?? "";
                    if (qui.Length == 0 || !System.Text.RegularExpressions.Regex.IsMatch(secret, "^[A-Za-z0-9_-]{20,30}$") || _proches.Any(p => p.Id == id)) continue;
                    _proches.Add(new Proche { Id = id, Secret = secret, Nom = qui.Length > 24 ? qui.Substring(0, 24) : qui });
                    n++;
                }
                catch (Exception ex) { Log.Write("appel", "Inscription illisible : " + ex.Message); }
            }
            if (n > 0) { Log.Write("appel", n + " parent(s) ajouté(s) depuis un téléphone"); Ecrire(); }
            return n;
        }

        /// <summary>Le lien à donner au proche. Le secret est après le « # » : il n'est jamais envoyé à un serveur.</summary>
        public static string Lien(Proche p, Settings s) => "https://eyzi.fr/visio.html#s=" + p.Secret + "&n=" + Uri.EscapeDataString((s?.ChildName ?? "").Trim()) + "&q=" + Uri.EscapeDataString(p.Nom);

        /// <summary>La page qui prépare le message (SMS, WhatsApp…) sur le téléphone du parent : la tablette la montre en QR code.</summary>
        public static string LienMessage(Proche p, Settings s) => Lien(p, s).Replace("/visio.html#", "/envoyer.html#");

        // ------------------------------------------------------------------ la page de l'image
        /// <summary>Prépare la page (une seule fois). « vue » doit déjà être posée dans la fenêtre.</summary>
        public static async Task Brancher(WebView2 vue, Settings s)
        {
            _s = s;
            if (_enCours || _vue != null) return;
            _enCours = true;
            try
            {
                var env = await Environnement();
                await vue.EnsureCoreWebView2Async(env);
                var c = vue.CoreWebView2;
                c.Settings.AreDefaultContextMenusEnabled = false;
                c.Settings.AreDevToolsEnabled = false;
                c.Settings.IsZoomControlEnabled = false;
                c.Settings.IsStatusBarEnabled = false;
                // Cette page, et elle seule : la caméra et le micro pour elle, rien pour les autres, et on n'en sort pas.
                c.PermissionRequested += (o, e) =>
                {
                    bool nous = Uri.TryCreate(e.Uri, UriKind.Absolute, out var u) && u.Host == Hote;
                    e.State = nous && (e.PermissionKind == CoreWebView2PermissionKind.Camera || e.PermissionKind == CoreWebView2PermissionKind.Microphone) ? CoreWebView2PermissionState.Allow : CoreWebView2PermissionState.Deny;
                };
                c.NavigationStarting += (o, e) => { if (!(Uri.TryCreate(e.Uri, UriKind.Absolute, out var u) && u.Host == Hote)) e.Cancel = true; };
                c.NewWindowRequested += (o, e) => e.Handled = true;
                c.WebMessageReceived += (o, e) => { if (Uri.TryCreate(e.Source, UriKind.Absolute, out var u) && u.Host == Hote) Recevoir(e.TryGetWebMessageAsString()); };
                c.ProcessFailed += (o, e) => { Log.Write("appel", "La page s'est arrêtée : " + e.ProcessFailedKind); _pret = false; EnLigne = false; vue.Dispatcher.BeginInvoke(new Action(() => { try { c.Reload(); } catch { } }), DispatcherPriority.Background); };
                c.SetVirtualHostNameToFolderMapping(Hote, Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Appel"), CoreWebView2HostResourceAccessKind.Allow);
                _vue = vue;
                Panne = "";
                c.Navigate("https://" + Hote + "/appel.html");
            }
            catch (WebView2RuntimeNotFoundException) { Panne = "Il manque « WebView2 Runtime » de Microsoft sur cette tablette."; Log.Write("appel", Panne); }
            catch (Exception ex) { Panne = "Les appels ne démarrent pas : " + ex.Message; Log.Write("appel", Panne); }
            finally { _enCours = false; }
        }

        private static CoreWebView2Environment _env;
        internal static async Task<CoreWebView2Environment> Environnement()
        {
            if (_env != null) return _env;
            // Un dossier à part : le lecteur Spotify a le sien, avec d'autres réglages. Sans ces options, une page cachée finit
            // par s'endormir, et la tablette ne sonnerait plus.
            var args = "--autoplay-policy=no-user-gesture-required --disable-background-timer-throttling --disable-renderer-backgrounding --disable-features=IntensiveWakeUpThrottling,CalculateNativeWinOcclusion";
#if VITRINE
            args += " --use-fake-device-for-media-stream --use-fake-ui-for-media-stream";
#endif
            var dossier = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MesPremiersJeux", "WebViewAppel");
            return _env = await CoreWebView2Environment.CreateAsync(null, dossier, new CoreWebView2EnvironmentOptions(args));
        }

        private static string Esc(string s) => (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", " ").Replace("\n", " ");

        private static void Envoyer(string json)
        {
            if (_vue?.CoreWebView2 == null || !_pret) return;
            try { _vue.CoreWebView2.PostWebMessageAsJson(json); } catch (Exception ex) { Log.Write("appel", "Message : " + ex.Message); }
        }

        private static void EnvoyerCarnet() => Envoyer("{\"t\":\"proches\",\"liste\":[" + string.Join(",", _proches.Select(p => "{\"id\":\"" + Esc(p.Id) + "\",\"secret\":\"" + Esc(p.Secret) + "\"}")) + "]}");

        public static void Appeler(Proche p) => Envoyer("{\"t\":\"appeler\",\"id\":\"" + Esc(p.Id) + "\"}");
        public static void Accepter() => Envoyer("{\"t\":\"accepter\"}");
        public static void Refuser() => Envoyer("{\"t\":\"refuser\"}");
        public static void Raccrocher() => Envoyer("{\"t\":\"raccrocher\"}");
        public static void Basculer(string genre) => Envoyer("{\"t\":\"basculer\",\"genre\":\"" + genre + "\"}");
        public static void MeCacher(bool oui) => Envoyer("{\"t\":\"cacher\",\"oui\":\"" + (oui ? "oui" : "non") + "\"}");
        /// <summary>Ce que l'enfant dit au proche ; « niveau » : la marche de « Comment je me sens » (1 à 4), qui colore la réponse chez lui.</summary>
        public static void Dire(string phrase, string question, int niveau = 0) => Envoyer("{\"t\":\"mot\",\"texte\":\"" + Esc(phrase) + "\",\"q\":\"" + Esc(question) + "\",\"n\":\"" + niveau + "\"}");
        /// <summary>Le réseau ou la tablette se réveille : on n'attend pas la prochaine tentative.</summary>
        public static void Reveiller() => Envoyer("{\"t\":\"reveil\"}");

        private static void Recevoir(string json)
        {
            try
            {
                string V(string k) => Cloud.JsonGet(json, k) ?? "";
                var p = _proches.FirstOrDefault(x => x.Id == V("id"));
                switch (V("t"))
                {
                    case "pret":
                        _pret = true;
                        if (V("possible") != "oui") Panne = "Les appels vidéo ne sont pas possibles sur cette tablette.";
                        Liste(); EnvoyerCarnet();
                        break;
                    case "ligne": EnLigne = V("oui") == "oui"; if (!EnLigne) foreach (var x in _proches) x.Present = false; Log.Write("appel", EnLigne ? "Ligne ouverte" : "Ligne coupée"); Presence?.Invoke(); break;
                    case "presence": if (p != null) { p.Present = V("oui") == "oui"; Presence?.Invoke(); } break;
                    case "etat": if (p != null) { Detail = V("detail"); Log.Write("appel", V("etat") + (V("raison").Length > 0 ? " (" + V("raison") + ") " + Detail : "")); Etat?.Invoke(p, V("etat"), V("raison")); } break;
                    case "telephones": if (p != null) { int.TryParse(V("n"), out var combien); Log.Write("appel", "Téléphones qui sonnent : " + combien); Telephones?.Invoke(p, combien); } break;
                    case "visage": VisageArrive?.Invoke(); break;
                    case "question": Question?.Invoke(V("q")); break;
                    case "surprise": Surprise?.Invoke(V("q")); break;
                    case "image": Log.Write("appel", "Image reçue, " + V("l") + " points de large"); Image?.Invoke(); break;
                    case "bascule": Bascule?.Invoke(V("genre"), V("oui") == "oui"); break;
                    case "serveurs": _ = DonnerServeurs(); break;
                }
            }
            catch (Exception ex) { Log.Write("appel", "Réception : " + ex); }
        }

        private static async Task DonnerServeurs()
        {
            string r = "{}";
            try
            {
                var corps = "{\"key\":\"" + Esc(_s?.LicenceKey) + "\",\"machine\":\"" + Esc(Environment.MachineName) + "\"}";
                using (var rep = await Http.PostAsync("https://eyzi.fr/api/visio", new StringContent(corps, Encoding.UTF8, "application/json")))
                    if (rep.IsSuccessStatusCode) r = await rep.Content.ReadAsStringAsync();
            }
            catch (Exception ex) { Log.Write("appel", "Serveurs : " + ex.GetBaseException().Message); }
            Envoyer("{\"t\":\"serveurs\",\"r\":" + (r.TrimStart().StartsWith("{") ? r : "{}") + "}");
        }

        /// <summary>Ce qu'on dit à l'accompagnant quand un appel s'arrête.</summary>
        public static string Raison(string raison, string nom)
        {
            switch (raison)
            {
                case "": return "";
                case "sans-reponse": return nom + " ne répond pas.";
                case "refuse": return nom + " ne peut pas répondre maintenant.";
                case "manque": return nom + " a appelé.";
                case "ailleurs": return "Un autre appareil a répondu.";
                case "fini": return "L'appel est terminé.";
                case "impossible": return "Un des deux réseaux bloque l'appel. Essayez avec les deux appareils en Wi-Fi, ou avec un autre réseau.";
                case "silence": return "La connexion est trop lente. Réessayez.";
                case "coupe": return "La connexion a été perdue.";
                default: return raison;
            }
        }
    }
}

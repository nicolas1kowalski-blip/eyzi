using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Media.Imaging;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 📖 LE LIVRE DE VIE : les souvenirs de l'enfant, en photos, racontés à la
    /// première personne. Un parent les envoie depuis son téléphone (eyzi.fr/vie.html,
    /// relié une fois par le QR code de l'administration) : l'IA regarde les photos
    /// et écrit une phrase par page, ce que l'enfant pourra « dire » sur chaque
    /// page, et des questions de fin. Le téléphone chiffre le tout avec le mot de
    /// passe famille et le dépose dans la boîte aux lettres de la famille ; la
    /// tablette relève la boîte (au démarrage, puis toutes les deux minutes) et
    /// range chaque souvenir dans Contenu\Vie\&lt;id&gt;\ (souvenir.json + p1.jpg…),
    /// qui voyage ensuite avec le reste du contenu dans le nuage famille.
    /// </summary>
    public static class LivreDeVie
    {
        public sealed class Dire { public string Texte = "", Mot = "", Emoji = ""; }
        public sealed class Page { public string Texte = "", Mot = "", Chemin; public List<Dire> JeDis = new List<Dire>(); }
        public sealed class Question { public bool Photo; public string Texte = "", Chemin; public List<Dire> Choix = new List<Dire>(); public int Bonne; }
        public sealed class Souvenir
        {
            public string Id, Dossier, Titre = "", Emoji = "📷", Resume = "";
            public DateTime Date;
            public bool Lu;
            public List<Page> Pages = new List<Page>();
            public List<Question> Questions = new List<Question>();
            public string Couverture => Pages.Count > 0 ? Pages[0].Chemin : null;
        }

        public static string Dir => Path.Combine(UserContent.RootDir, "Vie");
        public static string Statut { get; private set; } = "";

        // ------------------------------------------------------------------
        //  Le format (souvenir.json, écrit par le téléphone)
        // ------------------------------------------------------------------
        [DataContract] private sealed class JDire { [DataMember(Name = "texte")] public string Texte; [DataMember(Name = "mot")] public string Mot; [DataMember(Name = "emoji")] public string Emoji; }
        [DataContract] private sealed class JPage { [DataMember(Name = "image")] public string Image; [DataMember(Name = "texte")] public string Texte; [DataMember(Name = "mot")] public string Mot; [DataMember(Name = "je_dis")] public List<JDire> JeDis; }
        [DataContract] private sealed class JQuestion { [DataMember(Name = "type")] public string Type; [DataMember(Name = "question")] public string Question; [DataMember(Name = "image")] public string Image; [DataMember(Name = "choix")] public List<JDire> Choix; [DataMember(Name = "bonne")] public int Bonne; }
        [DataContract]
        private sealed class JSouvenir
        {
            [DataMember(Name = "id")] public string Id;
            [DataMember(Name = "date")] public string Date;
            [DataMember(Name = "cree")] public string Cree;
            [DataMember(Name = "titre")] public string Titre;
            [DataMember(Name = "emoji")] public string Emoji;
            [DataMember(Name = "resume")] public string Resume;
            [DataMember(Name = "pages")] public List<JPage> Pages;
            [DataMember(Name = "questions")] public List<JQuestion> Questions;
        }

        private static JSouvenir Lire(byte[] utf8)
        {
            using (var ms = new MemoryStream(utf8))
                return (JSouvenir)new DataContractJsonSerializer(typeof(JSouvenir)).ReadObject(ms);
        }

        private static readonly Regex NomImage = new Regex(@"^p\d{1,2}\.jpg$", RegexOptions.IgnoreCase);

        private static string Propre(string s, int max)
        {
            var t = (s ?? "").Replace("\r", " ").Replace("\n", " ").Trim();
            return t.Length > max ? t.Substring(0, max) : t;
        }

        private static List<Dire> Dires(List<JDire> l) => (l ?? new List<JDire>()).Where(d => !string.IsNullOrWhiteSpace(d?.Texte)).Take(3)
            .Select(d => new Dire { Texte = Propre(d.Texte, 60), Mot = Propre(d.Mot, 40), Emoji = Propre(d.Emoji, 8) }).ToList();

        private static DateTime Quand(string iso, DateTime secours) =>
            DateTime.TryParse(iso ?? "", CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var d) ? d.ToLocalTime() : secours;

        /// <summary>Un souvenir rangé sur la tablette (null s'il est abîmé).</summary>
        public static Souvenir Charger(string dossier)
        {
            try
            {
                var f = Path.Combine(dossier, "souvenir.json");
                if (!File.Exists(f)) return null;
                var j = Lire(File.ReadAllBytes(f));
                var s = new Souvenir
                {
                    Id = Path.GetFileName(dossier), Dossier = dossier,
                    Titre = Propre(j.Titre, 60), Emoji = string.IsNullOrWhiteSpace(j.Emoji) ? "📷" : Propre(j.Emoji, 8), Resume = Propre(j.Resume, 200),
                    Date = Quand(j.Date, Quand(j.Cree, Directory.GetCreationTime(dossier))),
                    Lu = File.Exists(Path.Combine(dossier, ".lu")),
                };
                if (s.Titre.Length == 0) s.Titre = "Mon souvenir";
                foreach (var p in j.Pages ?? new List<JPage>())
                {
                    if (p?.Image == null || !NomImage.IsMatch(p.Image)) continue;
                    var chemin = Path.Combine(dossier, p.Image);
                    if (!File.Exists(chemin)) continue;
                    s.Pages.Add(new Page { Texte = Propre(p.Texte, 220), Mot = Propre(p.Mot, 40), Chemin = chemin, JeDis = Dires(p.JeDis) });
                }
                if (s.Pages.Count == 0) return null;
                foreach (var q in j.Questions ?? new List<JQuestion>())
                {
                    if (string.IsNullOrWhiteSpace(q?.Question)) continue;
                    if (q.Type == "photo")
                    {
                        var chemin = q.Image != null && NomImage.IsMatch(q.Image) ? Path.Combine(dossier, q.Image) : null;
                        if (chemin == null || s.Pages.Count < 2 || !s.Pages.Any(p => string.Equals(p.Chemin, chemin, StringComparison.OrdinalIgnoreCase))) continue;
                        s.Questions.Add(new Question { Photo = true, Texte = Propre(q.Question, 120), Chemin = chemin });
                    }
                    else
                    {
                        var choix = Dires(q.Choix);
                        if (choix.Count < 2 || q.Bonne < 0 || q.Bonne >= choix.Count) continue;
                        s.Questions.Add(new Question { Texte = Propre(q.Question, 120), Choix = choix, Bonne = q.Bonne });
                    }
                }
                return s;
            }
            catch (Exception ex) { Log.Write("vie", "Souvenir illisible " + Path.GetFileName(dossier) + " : " + ex.Message); return null; }
        }

        /// <summary>Tous les souvenirs, le plus récent d'abord.</summary>
        public static List<Souvenir> Tous()
        {
            try
            {
                if (!Directory.Exists(Dir)) return new List<Souvenir>();
                return Directory.GetDirectories(Dir).Where(d => !d.EndsWith(".tmp")).Select(Charger).Where(s => s != null)
                    .OrderByDescending(s => s.Date).ThenByDescending(s => s.Id, StringComparer.Ordinal).ToList();
            }
            catch { return new List<Souvenir>(); }
        }

        public static void MarquerLu(Souvenir s)
        {
            if (s == null || s.Lu) return;
            s.Lu = true;
            try { File.WriteAllText(Path.Combine(s.Dossier, ".lu"), DateTime.Now.ToString("o")); } catch { }
        }

        public static bool Supprimer(Souvenir s)
        {
            try { if (s != null && Directory.Exists(s.Dossier)) Directory.Delete(s.Dossier, true); return true; }
            catch (Exception ex) { Log.Write("vie", "Suppression : " + ex.Message); return false; }
        }

        /// <summary>Une photo du livre, lue en mémoire (le fichier n'est pas verrouillé), réduite à « largeur » pixels.</summary>
        public static BitmapImage Image(string chemin, int largeur)
        {
            try
            {
                var bi = new BitmapImage();
                bi.BeginInit();
                bi.CacheOption = BitmapCacheOption.OnLoad;
                bi.StreamSource = new MemoryStream(File.ReadAllBytes(chemin));
                if (largeur > 0) bi.DecodePixelWidth = largeur;
                bi.EndInit();
                bi.Freeze();
                return bi;
            }
            catch { return null; }
        }

        // ------------------------------------------------------------------
        //  Le paquet du téléphone : « LDV1 », le JSON, puis les photos
        // ------------------------------------------------------------------
        /// <summary>Range un paquet déchiffré dans « dossier » (créé d'un coup : jamais de souvenir à moitié écrit).</summary>
        public static void Deballer(byte[] p, string dossier)
        {
            if (p == null || p.Length < 12 || Encoding.ASCII.GetString(p, 0, 4) != "LDV1") throw new Exception("paquet inattendu");
            int jl = BitConverter.ToInt32(p, 4);
            if (jl <= 0 || 8L + jl + 4 > p.Length) throw new Exception("paquet abîmé");
            var json = new byte[jl];
            Array.Copy(p, 8, json, 0, jl);
            var j = Lire(json); // vérifie que le JSON se lit
            if (j?.Pages == null || j.Pages.Count == 0) throw new Exception("souvenir vide");
            int o = 8 + jl;
            int n = BitConverter.ToInt32(p, o); o += 4;
            if (n < 1 || n > 20) throw new Exception("nombre de photos inattendu");
            var tmp = dossier + ".tmp";
            if (Directory.Exists(tmp)) Directory.Delete(tmp, true);
            Directory.CreateDirectory(tmp);
            for (int i = 0; i < n; i++)
            {
                if (o + 4 > p.Length) throw new Exception("paquet abîmé");
                int len = BitConverter.ToInt32(p, o); o += 4;
                if (len <= 0 || (long)o + len > p.Length) throw new Exception("paquet abîmé");
                using (var f = File.Create(Path.Combine(tmp, "p" + (i + 1) + ".jpg"))) f.Write(p, o, len);
                o += len;
            }
            File.WriteAllBytes(Path.Combine(tmp, "souvenir.json"), json);
            if (Directory.Exists(dossier)) Directory.Delete(dossier, true);
            Directory.Move(tmp, dossier);
        }

        // ------------------------------------------------------------------
        //  Relever la boîte aux lettres
        // ------------------------------------------------------------------
        private static bool _enCours;
        private static readonly HashSet<string> Rates = new HashSet<string>(StringComparer.Ordinal); // indéchiffrables : on ne réessaie pas à chaque fois
        public static DateTime DerniereReleve { get; private set; } = DateTime.MinValue;

        /// <summary>Range les souvenirs arrivés du téléphone ; renvoie combien sont nouveaux.</summary>
        public static async Task<int> ReleverAsync(Settings s)
        {
            if (_enCours || !FamilyCloud.Available(s)) return 0;
            _enCours = true;
            int nouveaux = 0;
            try
            {
                var noms = await FamilyCloud.BoiteListeAsync(s);
                DerniereReleve = DateTime.Now;
                foreach (var nom in noms)
                {
                    if (Rates.Contains(nom)) continue;
                    var id = Regex.Replace(Path.GetFileNameWithoutExtension(nom), "[^A-Za-z0-9-]", "");
                    if (id.Length == 0) continue;
                    var dossier = Path.Combine(Dir, id);
                    if (!File.Exists(Path.Combine(dossier, "souvenir.json")))
                    {
                        try
                        {
                            var clair = await FamilyCloud.BoiteLireAsync(s, nom);
                            Directory.CreateDirectory(Dir);
                            Deballer(clair, dossier);
                            nouveaux++;
                            Log.Write("vie", "Souvenir reçu : " + id);
                        }
                        catch (Exception ex)
                        {
                            Rates.Add(nom);
                            Log.Write("vie", "Souvenir " + id + " illisible : " + ex.Message);
                            continue; // on le laisse dans la boîte : une autre tablette (ou le bon mot de passe) saura peut-être le lire
                        }
                    }
                    try { await FamilyCloud.BoiteEffacerAsync(s, nom); } catch (Exception ex) { Log.Write("vie", "Boîte : " + ex.Message); }
                }
                Statut = nouveaux > 0 ? nouveaux + " souvenir" + (nouveaux > 1 ? "s" : "") + " reçu" + (nouveaux > 1 ? "s" : "") + " à " + DateTime.Now.ToString("HH:mm")
                    : "boîte relevée à " + DateTime.Now.ToString("HH:mm") + (Rates.Count > 0 ? " · " + Rates.Count + " paquet(s) illisible(s) : mot de passe famille changé ?" : "");
            }
            catch (Exception ex) { Statut = "boîte : " + ex.Message; Log.Write("vie", "Relève : " + ex.Message); }
            finally { _enCours = false; }
            return nouveaux;
        }

        // ------------------------------------------------------------------
        //  Le lien du QR code (tout est après le « # » : jamais envoyé au serveur)
        // ------------------------------------------------------------------
        public static bool PeutRelier(Settings s) => FamilyCloud.Available(s) && !string.IsNullOrWhiteSpace(s.LicenceKey);

        public static string LienTelephone(Settings s)
        {
            string E(string v) => Uri.EscapeDataString(v ?? "");
            return "https://eyzi.fr/vie.html#k=" + E(s.LicenceKey) + "&m=" + E(Environment.MachineName) + "&e=" + E(s.CloudEmail) + "&s=" + E(s.CloudSecret)
                + "&p=" + E(s.FamilyPassphrase) + "&f=" + E(Licence.FamilyId(s)) + "&n=" + E((s.ChildName ?? "").Trim()) + "&g=" + (s.ChildGarcon ? "m" : "f")
                + "&a=" + s.ChildAge.ToString(CultureInfo.InvariantCulture);
        }

        /// <summary>Le QR code du lien, en image (modules noirs sur blanc, avec la marge blanche réglementaire).</summary>
        public static BitmapSource QrImage(string texte, int pixelsParModule = 6)
        {
            var m = QrCode.Encode(texte, 'M');
            int n = m.GetLength(0), marge = 4, cote = (n + 2 * marge) * pixelsParModule;
            var px = new byte[cote * cote];
            for (int i = 0; i < px.Length; i++) px[i] = 255;
            for (int y = 0; y < n; y++)
                for (int x = 0; x < n; x++)
                {
                    if (!m[y, x]) continue;
                    for (int dy = 0; dy < pixelsParModule; dy++)
                    {
                        int ligne = ((y + marge) * pixelsParModule + dy) * cote + (x + marge) * pixelsParModule;
                        for (int dx = 0; dx < pixelsParModule; dx++) px[ligne + dx] = 0;
                    }
                }
            var bmp = BitmapSource.Create(cote, cote, 96, 96, System.Windows.Media.PixelFormats.Gray8, null, px, cote);
            bmp.Freeze();
            return bmp;
        }
    }
}

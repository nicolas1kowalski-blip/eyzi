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
    /// 📖 LE CAHIER DE VIE : les souvenirs de l'enfant, en photos, racontés à la
    /// première personne. Un parent les envoie depuis son téléphone (eyzi.fr/vie.html,
    /// relié une fois par le QR code de l'administration) : l'IA regarde les photos
    /// et écrit une phrase par page, ce que l'enfant pourra « dire » sur chaque
    /// page, et des questions de fin. Le téléphone chiffre le tout avec le mot de
    /// passe famille et le dépose dans la boîte aux lettres de la famille ; la
    /// tablette relève la boîte (au démarrage, puis toutes les deux minutes),
    /// range chaque souvenir dans Contenu\Vie\&lt;id&gt;\ (souvenir.json + p1.jpg…)
    /// et le pose sur l'étagère commune du nuage famille (toujours chiffré) : les
    /// autres tablettes de la famille y prennent ce qui leur manque, dans les deux
    /// minutes. Un souvenir supprimé sur une tablette l'est sur toutes.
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
                return Directory.GetDirectories(Dir).Where(d => !d.EndsWith(".tmp") && !Supprimes.Contains(Path.GetFileName(d))).Select(Charger).Where(s => s != null)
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

        /// <summary>Supprime un souvenir ici, et le note : la prochaine relève le retire aussi du nuage et des autres tablettes.</summary>
        public static bool Supprimer(Souvenir s)
        {
            if (s == null) return true;
            NoterSupprime(s.Id);
            try { if (Directory.Exists(s.Dossier)) Directory.Delete(s.Dossier, true); return true; }
            catch (Exception ex) { Log.Write("vie", "Suppression : " + ex.Message); return false; }
        }

        // Les souvenirs supprimés, notés HORS du dossier Contenu : une copie qui reviendrait avec le contenu d'une
        // autre tablette reste supprimée.
        private static string FichierSupprimes => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux", "vie-supprimes.txt");
        private static HashSet<string> _supprimes;
        private static HashSet<string> Supprimes
        {
            get
            {
                if (_supprimes != null) return _supprimes;
                var l = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                try { if (File.Exists(FichierSupprimes)) foreach (var x in File.ReadAllLines(FichierSupprimes)) if (x.Trim().Length > 0) l.Add(x.Trim()); }
                catch (Exception ex) { Log.Write("vie", "Souvenirs supprimés illisibles : " + ex.Message); }
                return _supprimes = l;
            }
        }

        private static void NoterSupprime(string id)
        {
            if (string.IsNullOrWhiteSpace(id) || !Supprimes.Add(id)) return;
            try { Directory.CreateDirectory(Path.GetDirectoryName(FichierSupprimes)); File.WriteAllLines(FichierSupprimes, Supprimes.OrderBy(x => x, StringComparer.Ordinal)); }
            catch (Exception ex) { Log.Write("vie", "Noter une suppression : " + ex.Message); }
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

        /// <summary>Refait le paquet d'un souvenir rangé sur la tablette (pour l'étagère commune).</summary>
        public static byte[] Emballer(string dossier)
        {
            var json = File.ReadAllBytes(Path.Combine(dossier, "souvenir.json"));
            var photos = new List<byte[]>();
            for (int i = 1; i <= 20; i++)
            {
                var f = Path.Combine(dossier, "p" + i + ".jpg");
                if (!File.Exists(f)) break;
                photos.Add(File.ReadAllBytes(f));
            }
            if (photos.Count == 0) throw new Exception("souvenir sans photo");
            using (var ms = new MemoryStream())
            using (var w = new BinaryWriter(ms))
            {
                w.Write(Encoding.ASCII.GetBytes("LDV1"));
                w.Write(json.Length); w.Write(json);
                w.Write(photos.Count);
                foreach (var p in photos) { w.Write(p.Length); w.Write(p); }
                w.Flush();
                return ms.ToArray();
            }
        }

        // ------------------------------------------------------------------
        //  Relever la boîte aux lettres, et l'étagère commune
        // ------------------------------------------------------------------
        private static bool _enCours;
        private static readonly HashSet<string> Rates = new HashSet<string>(StringComparer.Ordinal); // indéchiffrables : on ne réessaie pas à chaque fois
        public static DateTime DerniereReleve { get; private set; } = DateTime.MinValue;

        /// <summary>La dernière relève a-t-elle retiré un souvenir supprimé sur une autre tablette ?</summary>
        public static bool Retires { get; private set; }

        private static bool Ici(string id) => File.Exists(Path.Combine(Dir, id, "souvenir.json"));

        /// <summary>Range les souvenirs arrivés du téléphone ou d'une autre tablette ; renvoie combien sont nouveaux.</summary>
        public static async Task<int> ReleverAsync(Settings s)
        {
            if (_enCours || !FamilyCloud.Available(s)) return 0;
            _enCours = true;
            Retires = false;
            int nouveaux = 0;
            try
            {
                // 1) La boîte aux lettres : ce que le téléphone vient de déposer.
                foreach (var nom in (await FamilyCloud.ListeAsync(s, "boite")).Where(n => n.EndsWith(".enc")))
                {
                    var id = Regex.Replace(Path.GetFileNameWithoutExtension(nom), "[^A-Za-z0-9-]", "");
                    if (id.Length == 0) continue;
                    if (!Supprimes.Contains(id))
                    {
                        if (!Ici(id)) { if (await PrendreAsync(s, "boite/" + nom, id)) nouveaux++; else continue; }
                        // Sur l'étagère commune AVANT de vider la boîte : les autres tablettes doivent le trouver.
                        try { await PartagerAsync(s, id); }
                        catch (Exception ex) { Log.Write("vie", "Partage de " + id + " : " + ex.Message); continue; }
                    }
                    try { await FamilyCloud.EffacerAsync(s, "boite/" + nom); } catch (Exception ex) { Log.Write("vie", "Boîte : " + ex.Message); }
                }
                DerniereReleve = DateTime.Now;
                // 2) L'étagère commune : prendre ce qui manque ici, donner ce qui manque là-bas.
                nouveaux += await EchangerAsync(s);
                Statut = (nouveaux > 0 ? nouveaux + " souvenir" + (nouveaux > 1 ? "s" : "") + " reçu" + (nouveaux > 1 ? "s" : "") + " à " : "relevée à ") + DateTime.Now.ToString("HH:mm")
                    + (Rates.Count > 0 ? " · " + Rates.Count + " paquet(s) illisible(s) : cette tablette a-t-elle le même mot de passe famille que les autres ?" : "");
            }
            catch (Exception ex) { Statut = ex.Message; Log.Write("vie", "Relève : " + ex.Message); }
            finally { _enCours = false; }
            return nouveaux;
        }

        /// <summary>Télécharge et range un paquet ; faux s'il est illisible (on ne le redemande pas avant le prochain démarrage).</summary>
        private static async Task<bool> PrendreAsync(Settings s, string chemin, string id)
        {
            if (Rates.Contains(chemin)) return false;
            try
            {
                var clair = await FamilyCloud.LireAsync(s, chemin);
                await Task.Run(() => { Directory.CreateDirectory(Dir); Deballer(clair, Path.Combine(Dir, id)); });
                Log.Write("vie", "Souvenir reçu : " + id);
                return true;
            }
            catch (Exception ex)
            {
                Rates.Add(chemin); // il reste dans le nuage : une autre tablette (ou le bon mot de passe) saura le lire
                Log.Write("vie", "Souvenir " + chemin + " illisible : " + ex.Message);
                return false;
            }
        }

        private static async Task PartagerAsync(Settings s, string id)
        {
            var paquet = await Task.Run(() => Emballer(Path.Combine(Dir, id)));
            await FamilyCloud.DeposerAsync(s, "vie/" + id + ".enc", paquet);
            Log.Write("vie", "Souvenir partagé avec les tablettes de la famille : " + id);
        }

        private static async Task<int> EchangerAsync(Settings s)
        {
            int nouveaux = 0;
            var noms = await FamilyCloud.ListeAsync(s, "vie");
            HashSet<string> Ids(string ext) => new HashSet<string>(noms.Where(n => n.EndsWith(ext)).Select(Path.GetFileNameWithoutExtension), StringComparer.OrdinalIgnoreCase);
            var la = Ids(".enc");
            var supprimesLa = Ids(".sup");

            // Les suppressions d'abord, dans les deux sens.
            foreach (var id in supprimesLa) NoterSupprime(id);
            foreach (var id in Supprimes.ToList())
            {
                var dossier = Path.Combine(Dir, id);
                if (Directory.Exists(dossier))
                {
                    try { Directory.Delete(dossier, true); Retires = true; Log.Write("vie", "Souvenir retiré (supprimé par la famille) : " + id); }
                    catch (Exception ex) { Log.Write("vie", "Retrait de " + id + " : " + ex.Message); }
                }
                try
                {
                    if (!supprimesLa.Contains(id)) await FamilyCloud.DeposerAsync(s, "vie/" + id + ".sup", new byte[] { (byte)'1' }, chiffrer: false);
                    if (la.Contains(id)) await FamilyCloud.EffacerAsync(s, "vie/" + id + ".enc");
                }
                catch (Exception ex) { Log.Write("vie", "Suppression partagée de " + id + " : " + ex.Message); }
            }

            // Ce qui manque ici.
            foreach (var id in la)
                if (!Supprimes.Contains(id) && !Ici(id) && await PrendreAsync(s, "vie/" + id + ".enc", id)) nouveaux++;

            // Ce qui manque là-bas (les souvenirs reçus avant que l'étagère commune existe).
            if (Directory.Exists(Dir))
                foreach (var dossier in Directory.GetDirectories(Dir))
                {
                    var id = Path.GetFileName(dossier);
                    if (la.Contains(id) || Supprimes.Contains(id) || !Regex.IsMatch(id, "^[A-Za-z0-9-]+$") || !Ici(id)) continue;
                    try { await PartagerAsync(s, id); }
                    catch (Exception ex) { Log.Write("vie", "Partage de " + id + " : " + ex.Message); }
                }
            return nouveaux;
        }

        // ------------------------------------------------------------------
        //  Le lien du QR code (tout est après le « # » : jamais envoyé au serveur)
        // ------------------------------------------------------------------
        public static bool PeutRelier(Settings s) => FamilyCloud.Available(s) && !string.IsNullOrWhiteSpace(s.LicenceKey);

        /// <summary>📱 L'accès famille : un seul lien, pour les parents, qui ouvre tout (communiquer, appeler, cahier de vie).</summary>
        public static string LienFamille(Settings s) => Lien(s, "https://eyzi.fr/famille/");

        /// <summary>La page du cahier de vie, tout droit (pour l'ouvrir sur la tablette elle-même).</summary>
        public static string LienVie(Settings s) => Lien(s, "https://eyzi.fr/vie.html");
        public static string LienPasseport(Settings s) => Lien(s, "https://eyzi.fr/passeport.html");

        private static string Lien(Settings s, string page)
        {
            string E(string v) => Uri.EscapeDataString(v ?? "");
            return page + "#k=" + E(s.LicenceKey) + "&m=" + E(Environment.MachineName) + "&e=" + E(s.CloudEmail) + "&s=" + E(s.CloudSecret)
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

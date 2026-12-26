using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Media.Imaging;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 🧸 LE DOUDOU EN 3D : le fichier qui le décrit (fabriqué par desktop/doudou, lu par site/doudou/moteur3d.js). Tout le
    /// monde a l'ourson livré avec l'application. Une famille peut avoir le sien : il est chiffré sur eyzi.fr et s'ouvre
    /// avec le code qu'elle a reçu ; il se range alors dans son contenu, et suit sur ses autres tablettes.
    /// </summary>
    public static class Doudou3D
    {
        public static string Dossier => Path.Combine(UserContent.RootDir, "Doudou");
        private static string LeSien => Path.Combine(Dossier, "doudou.bin");
        private static string LeCode => Path.Combine(Dossier, "code.txt");      // pour aller chercher ses nouveautés ; à côté du doudou qu'il ouvre
        /// <summary>Installé avant que le code soit gardé : il faut l'entrer une fois de plus pour qu'il se mette à jour tout seul.</summary>
        public static bool SansCode { get { try { return ALeSien && !File.Exists(LeCode); } catch { return false; } } }
        /// <summary>Les doudous d'Eyzi, au choix, pour tout le monde.</summary>
        public static readonly (string Id, string Nom)[] Tous = { ("ourson", "L'ourson"), ("pompon", "Pompon, le lapin"), ("filou", "Filou, l'ours gris") };
        private static string Celui(string id) { var f = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Doudou3D", (Tous.Any(x => x.Id == id) ? id : "ourson") + ".bin"); return File.Exists(f) ? f : Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Doudou3D", "ourson.bin"); }
        private static string Livre => Celui(Settings.Load().DoudouChoix);
        public static BitmapSource VignetteDe(string id) => Images("vignette", Celui(id)).Values.FirstOrDefault();
        public static bool ALeSien { get { try { return File.Exists(LeSien); } catch { return false; } } }
        public static string Fichier => ALeSien ? LeSien : Livre;
        public static event Action Change;

        private static bool? _possible;
        /// <summary>Cette tablette sait-elle l'afficher ? Il lui faut WebView2 de Microsoft (déjà là sur Windows 11, et avec Edge).</summary>
        public static bool Possible
        {
            get
            {
                if (_possible == null)
                    try { _possible = !string.IsNullOrEmpty(Microsoft.Web.WebView2.Core.CoreWebView2Environment.GetAvailableBrowserVersionString()); }
                    catch (Exception ex) { _possible = false; Log.Write("doudou", "Pas de WebView2 : " + ex.Message); }
                return _possible.Value;
            }
        }
        /// <summary>Il n'a pas pu s'afficher : jusqu'au prochain démarrage, l'accueil ne propose plus l'ourson (une page vide n'est pas pour un enfant).</summary>
        public static event Action Panne;
        public static void EnPanne() { _possible = false; Panne?.Invoke(); }
        /// <summary>Un réglage a changé (son décor) : la page se rouvre.</summary>
        public static void Prevenir() => Change?.Invoke();

        private static readonly HttpClient Http = new HttpClient { Timeout = TimeSpan.FromSeconds(60) };
        private static string Normaliser(string c) => new string((c ?? "").ToUpperInvariant().Where(x => (x >= 'A' && x <= 'Z') || (x >= '0' && x <= '9')).ToArray());

        /// <summary>Va chercher le doudou d'un code. Rend son nom, ou lève une exception dont le message se lit tel quel.</summary>
        public static Task<string> Installer(string code) => Installer(code, null);

        private static bool _aJour;
        /// <summary>Une fois par lancement, sans rien dire : si son doudou a changé sur eyzi.fr, on prend le nouveau.</summary>
        public static async Task Actualiser()
        {
            if (_aJour || !ALeSien || SansCode) return;
            _aJour = true;
            try { var l = File.ReadAllLines(LeCode); await Installer(l[0], l.Length > 1 ? l[1] : ""); }
            catch (Exception ex) { Log.Write("doudou", "Nouveautés : " + ex.Message); }
        }

        private static async Task<string> Installer(string code, string marque)
        {
            code = Normaliser(code);
            if (code.Length < 12) throw new Exception("Le code est plus long que ça.");
            string nom;
            using (var h = SHA256.Create()) nom = BitConverter.ToString(h.ComputeHash(Encoding.UTF8.GetBytes("eyzi-doudou:" + code))).Replace("-", "").ToLowerInvariant().Substring(0, 20);
            byte[] tout = null; string autre = null;
            try
            {
                using (var q = new HttpRequestMessage(HttpMethod.Get, "https://eyzi.fr/doudous/" + nom + ".bin"))
                {
                    if (!string.IsNullOrEmpty(marque)) q.Headers.TryAddWithoutValidation("If-None-Match", marque);
                    using (var r = await Http.SendAsync(q))
                    {
                    if (r.StatusCode == System.Net.HttpStatusCode.NotModified) return "";
                    if (r.StatusCode == System.Net.HttpStatusCode.NotFound) { autre = code.Replace('0', 'O').Replace('1', 'I'); if (autre == code) throw new InvalidDataException("Ce code n'est pas connu. Vérifiez chaque lettre."); }      // un zéro tapé pour un O
                    else {
                    if (!r.IsSuccessStatusCode) throw new InvalidDataException("Le site ne répond pas (" + (int)r.StatusCode + "). Réessayez.");
                    tout = await r.Content.ReadAsByteArrayAsync();
                    marque = r.Headers.ETag?.ToString() ?? "";
                    }
                    }
                }
            }
            catch (InvalidDataException ex) { throw new Exception(ex.Message); }
            catch (Exception ex) { Log.Write("doudou", "Téléchargement : " + ex.GetBaseException().Message); throw new Exception("Pas de réponse d'eyzi.fr. La tablette a-t-elle Internet ?"); }
            if (autre != null) return await Installer(autre, null);
            var clair = await Task.Run(() => Ouvrir(tout, code));
            if (clair == null) throw new Exception("Ce code n'est pas le bon.");
            var titre = Nom(clair);
            Directory.CreateDirectory(Dossier);
            File.WriteAllBytes(LeSien, clair);
            File.WriteAllLines(LeCode, new[] { code, marque ?? "" });
            Log.Write("doudou", "Doudou installé : " + clair.Length / 1024 + " Ko");
            Change?.Invoke();
            return titre;
        }

        public static void Retirer() { try { File.Delete(LeSien); File.Delete(LeCode); } catch (Exception ex) { Log.Write("doudou", ex.Message); } Change?.Invoke(); }

        /// <summary>« EYZC1 », le sel (16), le vecteur (16), le sceau (32), puis le contenu (AES-256). null si le code n'est pas le bon. Même format que site/doudou/coffre.js.</summary>
        internal static byte[] Ouvrir(byte[] tout, string code)
        {
            if (tout == null || tout.Length < 85 || Encoding.ASCII.GetString(tout, 0, 5) != "EYZC1") return null;
            byte[] Part(int o, int n) { var b = new byte[n]; Buffer.BlockCopy(tout, o, b, 0, n); return b; }
            byte[] k;
            using (var kdf = new Rfc2898DeriveBytes(Encoding.UTF8.GetBytes(Normaliser(code)), Part(5, 16), 200000, HashAlgorithmName.SHA256)) k = kdf.GetBytes(64);
            using (var h = new HMACSHA256(k.Skip(32).ToArray()))
            {
                h.TransformBlock(tout, 5, 32, null, 0); h.TransformFinalBlock(tout, 69, tout.Length - 69);
                int ecart = 0; for (int i = 0; i < 32; i++) ecart |= h.Hash[i] ^ tout[37 + i];
                if (ecart != 0) return null;
            }
            using (var aes = Aes.Create()) { aes.Key = k.Take(32).ToArray(); aes.IV = Part(21, 16); using (var d = aes.CreateDecryptor()) return d.TransformFinalBlock(tout, 69, tout.Length - 69); }
        }

        private static string Sommaire(byte[] d, out int debut)
        {
            debut = 0;
            if (d.Length < 16 || Encoding.ASCII.GetString(d, 0, 5) != "EYZD1") throw new Exception("Ce n'est pas un fichier de doudou.");
            int n = BitConverter.ToInt32(d, 8);
            if (n <= 0 || 12 + n > d.Length) throw new Exception("Le fichier du doudou est abîmé.");
            debut = (12 + n + 3) & ~3;
            return Encoding.UTF8.GetString(d, 12, n);
        }
        private static string Nom(byte[] d) => Cloud.JsonGet(Sommaire(d, out _), "nom") ?? "Doudou";

        /// <summary>D'où il vient : « australie », « foret », ou rien pour un doudou d'avant.</summary>
        public static string Pays { get { try { return Cloud.JsonGet(Sommaire(File.ReadAllBytes(Fichier), out _), "pays") ?? ""; } catch { return ""; } } }

        /// <summary>Son portrait, sur fond transparent, pour la tuile de l'accueil.</summary>
        public static BitmapSource Vignette() => Images("vignette").Values.FirstOrDefault();

        /// <summary>Lui, en train de faire chaque chose : les images des cases (« bisou », « danse »…). Vide pour un doudou d'avant.</summary>
        public static Dictionary<string, BitmapSource> Portraits() => Images(null);

        private static Dictionary<string, BitmapSource> Images(string seule, string fichier = null)
        {
            var r = new Dictionary<string, BitmapSource>();
            try
            {
                var d = File.ReadAllBytes(fichier ?? Fichier);
                var texte = Sommaire(d, out int debut);
                if (seule == null) { var p = System.Text.RegularExpressions.Regex.Match(texte, "\"portraits\":\\{([^}]*)\\}"); if (!p.Success) return r; texte = p.Groups[1].Value; }
                foreach (System.Text.RegularExpressions.Match m in System.Text.RegularExpressions.Regex.Matches(texte, "\"(" + (seule ?? "[a-z]+") + ")\":\\[(\\d+),(\\d+)\\]"))
                    using (var s = new MemoryStream(d, debut + int.Parse(m.Groups[2].Value), int.Parse(m.Groups[3].Value)))
                    {
                        var b = new BitmapImage(); b.BeginInit(); b.CacheOption = BitmapCacheOption.OnLoad; b.StreamSource = s; b.EndInit(); b.Freeze();
                        r[m.Groups[1].Value] = b;
                    }
            }
            catch (Exception ex) { Log.Write("doudou", "Images : " + ex.Message); }
            return r;
        }

        // ------------------------------------------------------------------ comment le capteur est placé dans la peluche
        /// <summary>
        /// Le capteur est cousu n'importe comment : deux poses suffisent à savoir où sont sa tête et son ventre. Debout, ce
        /// qu'il sent donne le haut de la peluche ; couché sur le dos, ce qu'il sent donne son devant.
        /// </summary>
        public sealed class Calage
        {
            private readonly double[] _x, _y, _z;
            public bool Complet { get; }
            private Calage(double[] x, double[] y, double[] z, bool complet) { _x = x; _y = y; _z = z; Complet = complet; }
            private static double Dot(double[] a, double[] b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
            private static double[] Unite(double[] a) { var n = Math.Sqrt(Dot(a, a)); return n < 1e-6 ? null : new[] { a[0] / n, a[1] / n, a[2] / n }; }
            private static double[] Croix(double[] a, double[] b) => new[] { a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0] };
            private static double[] SansPart(double[] a, double[] y) { var d = Dot(a, y); return new[] { a[0] - d * y[0], a[1] - d * y[1], a[2] - d * y[2] }; }

            public static Calage De(double[] debout, double[] dos)
            {
                var y = debout == null ? null : Unite(debout);
                if (y == null) return null;
                var z = dos == null ? null : SansPart(Unite(dos) ?? new double[3], y);
                bool complet = z != null && Math.Sqrt(Dot(z, z)) > 0.5;      // les deux poses doivent vraiment être différentes
                if (!complet) z = SansPart(Math.Abs(y[2]) < 0.8 ? new double[] { 0, 0, 1 } : new double[] { 1, 0, 0 }, y);
                z = Unite(z);
                return new Calage(Croix(y, z), y, z, complet);
            }
            /// <summary>Ce que sent la peluche, dans son repère à elle : x vers sa gauche… du spectateur la droite, y vers sa tête, z devant.</summary>
            public (double X, double Y, double Z) Lire(double[] a) => (Dot(a, _x), Dot(a, _y), Dot(a, _z));
        }

        public static double[] LirePose(string s)
        {
            var m = (s ?? "").Split(';');
            if (m.Length != 3) return null;
            var r = new double[3];
            for (int i = 0; i < 3; i++) if (!double.TryParse(m[i], System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out r[i])) return null;
            return r;
        }
        public static string EcrirePose(double[] a) => string.Join(";", a.Select(v => v.ToString("0.####", System.Globalization.CultureInfo.InvariantCulture)));
    }
}

using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 📷 LE VISAGE DES PROCHES, à la place du bonhomme jaune : dans « Qui veux-tu appeler ? », quand quelqu'un appelle, et
    /// dans « Les gens ». Le proche met sa photo lui-même, depuis son lien (eyzi.fr/visio.html, « Ma photo ») ; un parent peut
    /// aussi la mettre, de son téléphone ou ici. Elle voyage chiffrée avec le secret du lien (site/web/js/visage.js fait
    /// pareil) : eyzi.fr la garde sans pouvoir la lire. La dernière posée est la bonne.
    /// </summary>
    public static class Visages
    {
        private static readonly HttpClient Http = new HttpClient { Timeout = TimeSpan.FromSeconds(20) };
        private const string Adresse = "https://eyzi.fr/api/visage";
        private const int Cote = 480;
        private const string APoser = "a-poser", AOter = "a-oter";       // fait ici sans réseau : on le redira à eyzi.fr

        /// <summary>Un visage a changé (reçu, mis ou retiré).</summary>
        public static event Action Change;
        static Visages() { Change += Gens.Oublier; }

        private static string Dossier => Path.Combine(UserContent.RootDir, "Proches");
        private static string FichierVersions => Path.Combine(Dossier, "versions.ini");
        private static string Fichier(string id) => Path.Combine(Dossier, Regex.Replace(id ?? "", "[^A-Za-z0-9_-]", "") + ".jpg");

        /// <summary>La photo de ce proche, ou null.</summary>
        public static string Chemin(Appels.Proche p)
        {
            try { var f = p == null ? null : Fichier(p.Id); return f != null && File.Exists(f) ? f : null; } catch { return null; }
        }

        /// <summary>La photo à montrer pour ce nom : celle du proche, sinon celle des photos de famille, sinon celle du passeport.</summary>
        public static string Pour(string nom)
        {
            var c = Chemin(Appels.Liste().FirstOrDefault(p => string.Equals(p.Nom, nom, StringComparison.CurrentCultureIgnoreCase)));
            if (c != null) return c;
            var f = UserContent.LoadFamily(false).FirstOrDefault(x => string.Equals(x.Name, nom, StringComparison.CurrentCultureIgnoreCase));
            return string.IsNullOrEmpty(f.Path) ? Gens.PhotoPour(nom) : f.Path;
        }

        // ------------------------------------------------------------------ les versions déjà prises
        private static Dictionary<string, string> LireVersions()
        {
            var d = new Dictionary<string, string>(StringComparer.Ordinal);
            try { if (File.Exists(FichierVersions)) foreach (var l in File.ReadAllLines(FichierVersions)) { var i = l.IndexOf('|'); if (i > 0) d[l.Substring(0, i)] = l.Substring(i + 1); } } catch { }
            return d;
        }
        private static void EcrireVersion(string id, string v)
        {
            var d = LireVersions();
            if (v == null) d.Remove(id); else d[id] = v;
            Directory.CreateDirectory(Dossier);
            File.WriteAllLines(FichierVersions, d.Select(x => x.Key + "|" + x.Value));
        }

        // ------------------------------------------------------------------ le coffre (le même que site/web/js/visage.js)
        private static byte[] H(string t) { using (var h = SHA256.Create()) return h.ComputeHash(Encoding.UTF8.GetBytes(t)); }
        internal static string Boite(string secret) => string.Concat(H("visage:" + secret).Take(16).Select(b => b.ToString("x2")));

        internal static string Fermer(byte[] clair, string secret)
        {
            using (var a = Aes.Create())
            {
                a.Key = H("visage-cle:" + secret); a.Mode = CipherMode.CBC; a.Padding = PaddingMode.PKCS7; a.GenerateIV();
                byte[] ct; using (var e = a.CreateEncryptor()) ct = e.TransformFinalBlock(clair, 0, clair.Length);
                var corps = a.IV.Concat(ct).ToArray();
                using (var m = new HMACSHA256(H("visage-sceau:" + secret))) return Convert.ToBase64String(corps.Concat(m.ComputeHash(corps)).ToArray());
            }
        }

        internal static byte[] Ouvrir(string paquet, string secret)
        {
            var tout = Convert.FromBase64String(paquet);
            if (tout.Length < 80) throw new Exception("paquet trop court");
            var corps = tout.Take(tout.Length - 32).ToArray();
            using (var m = new HMACSHA256(H("visage-sceau:" + secret))) if (!m.ComputeHash(corps).SequenceEqual(tout.Skip(tout.Length - 32))) throw new Exception("sceau faux");
            using (var a = Aes.Create())
            {
                a.Key = H("visage-cle:" + secret); a.Mode = CipherMode.CBC; a.Padding = PaddingMode.PKCS7; a.IV = corps.Take(16).ToArray();
                using (var d = a.CreateDecryptor()) return d.TransformFinalBlock(corps, 16, corps.Length - 16);
            }
        }

        private static async Task<string> Demander(string corps)
        {
            using (var r = await Http.PostAsync(Adresse, new StringContent(corps, Encoding.UTF8, "application/json")))
            {
                var t = await r.Content.ReadAsStringAsync();
                if (!r.IsSuccessStatusCode) throw new Exception("eyzi.fr répond " + (int)r.StatusCode);
                return t;
            }
        }
        /// <summary>Un champ de texte simple, sans expression régulière : une photo fait cent mille caractères.</summary>
        private static string Champ(string json, string nom)
        {
            int i = json.IndexOf("\"" + nom + "\":\"", StringComparison.Ordinal); if (i < 0) return "";
            i += nom.Length + 4; int j = json.IndexOf('"', i); return j < 0 ? "" : json.Substring(i, j - i);
        }

        // ------------------------------------------------------------------ recevoir
        private static bool _enCours, _encore;

        /// <summary>Prend les nouvelles photos des proches, et redit ce qui avait été fait ici sans réseau. Rend les noms dont le visage est nouveau.</summary>
        public static async Task<List<string>> ReleverAsync()
        {
            var neufs = new List<string>();
            if (_enCours) { _encore = true; return neufs; }
            var l = Appels.Liste().Take(20).ToList();
            if (l.Count == 0) return neufs;
            _enCours = true;
            try
            {
                var rep = await Demander("{\"faire\":\"voir\",\"boites\":[" + string.Join(",", l.Select(p => "\"" + Boite(p.Secret) + "\"")) + "]}");
                var la = Regex.Matches(rep, "([0-9a-f]{32}):(\\d{13})").Cast<Match>().GroupBy(m => m.Groups[1].Value).ToDictionary(g => g.Key, g => g.First().Groups[2].Value);
                var connues = LireVersions();
                foreach (var p in l)
                {
                    try
                    {
                        connues.TryGetValue(p.Id, out var connue);
                        la.TryGetValue(Boite(p.Secret), out var v);
                        if (connue == AOter) { if (v != null) await Demander("{\"faire\":\"oter\",\"boite\":\"" + Boite(p.Secret) + "\"}"); EcrireVersion(p.Id, null); }
                        else if (connue == APoser) { if (File.Exists(Fichier(p.Id))) await Envoyer(p, File.ReadAllBytes(Fichier(p.Id))); else EcrireVersion(p.Id, null); }
                        else if (v == null) { if (connue != null) { File.Delete(Fichier(p.Id)); EcrireVersion(p.Id, null); Change?.Invoke(); } }   // retirée par le proche
                        else if (v != connue)
                        {
                            var j = await Demander("{\"faire\":\"lire\",\"boite\":\"" + Boite(p.Secret) + "\"}");
                            var c = Champ(j, "c"); if (c.Length == 0) continue;
                            var jpeg = Carre(Ouvrir(c, p.Secret));                 // relue et réécrite : rien d'autre qu'une image n'entre ici
                            Directory.CreateDirectory(Dossier);
                            File.WriteAllBytes(Fichier(p.Id), jpeg);
                            EcrireVersion(p.Id, Champ(j, "v"));
                            neufs.Add(p.Nom);
                        }
                    }
                    catch (Exception ex) { Log.Write("visage", ex.GetBaseException().Message); }
                }
            }
            catch (Exception ex) { Log.Write("visage", "Relève : " + ex.GetBaseException().Message); }
            finally { _enCours = false; }
            if (neufs.Count > 0) { Log.Write("visage", neufs.Count + " photo(s) reçue(s)"); Change?.Invoke(); }
            if (_encore) { _encore = false; neufs.AddRange(await ReleverAsync()); }
            return neufs;
        }

        // ------------------------------------------------------------------ mettre ou retirer, sur la tablette
        private static async Task Envoyer(Appels.Proche p, byte[] jpeg)
        {
            var v = Champ(await Demander("{\"faire\":\"poser\",\"boite\":\"" + Boite(p.Secret) + "\",\"c\":\"" + Fermer(jpeg, p.Secret) + "\"}"), "v");
            if (v.Length > 0) EcrireVersion(p.Id, v);
        }

        public static async Task Poser(Appels.Proche p, byte[] image)
        {
            var jpeg = Carre(image);
            Directory.CreateDirectory(Dossier);
            File.WriteAllBytes(Fichier(p.Id), jpeg);
            EcrireVersion(p.Id, APoser);
            Change?.Invoke();
            try { await Envoyer(p, jpeg); } catch (Exception ex) { Log.Write("visage", "Envoi remis à plus tard : " + ex.GetBaseException().Message); }
        }

        public static async Task Oter(Appels.Proche p)
        {
            try { File.Delete(Fichier(p.Id)); } catch { }
            EcrireVersion(p.Id, AOter);
            Change?.Invoke();
            try { await Demander("{\"faire\":\"oter\",\"boite\":\"" + Boite(p.Secret) + "\"}"); EcrireVersion(p.Id, null); }
            catch (Exception ex) { Log.Write("visage", "Retrait remis à plus tard : " + ex.GetBaseException().Message); }
        }

        /// <summary>Un carré de 480 points, dans le bon sens (les téléphones notent la rotation à part), le haut de la photo plutôt que le bas.</summary>
        internal static byte[] Carre(byte[] image)
        {
            BitmapSource src; int sens = 1;
            using (var ms = new MemoryStream(image))
            {
                var f = BitmapDecoder.Create(ms, BitmapCreateOptions.IgnoreColorProfile, BitmapCacheOption.OnLoad).Frames[0];
                try { if (f.Metadata is BitmapMetadata m && m.GetQuery("/app1/ifd/{ushort=274}") is ushort o) sens = o; } catch { }
                src = f;
            }
            int w = src.PixelWidth, h = src.PixelHeight, c = Math.Min(w, h);
            if (c < 40) throw new Exception("image trop petite");
            double angle = sens == 3 ? 180 : sens == 6 ? 90 : sens == 8 ? 270 : 0;
            if (angle != 0) { src = new TransformedBitmap(src, new RotateTransform(angle)); w = src.PixelWidth; h = src.PixelHeight; }
            int y = h > w ? (int)Math.Max(0, Math.Min(h - c, h * 0.42 - c / 2.0)) : 0, x = (w - c) / 2;
            src = new CroppedBitmap(src, new Int32Rect(x, y, c, c));
            if (c != Cote) src = new TransformedBitmap(src, new ScaleTransform(Cote / (double)c, Cote / (double)c));
            var enc = new JpegBitmapEncoder { QualityLevel = 86 };
            enc.Frames.Add(BitmapFrame.Create(src));
            using (var s = new MemoryStream()) { enc.Save(s); return s.ToArray(); }
        }
    }
}

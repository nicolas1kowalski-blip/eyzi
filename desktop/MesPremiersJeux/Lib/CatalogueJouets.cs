using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Media.Imaging;
using Windows.Data.Pdf;
using Windows.Foundation;
using Windows.Storage;
using Windows.Storage.Streams;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 📖 Le catalogue de jouets, pour la lettre au Père Noël. Un catalogue de Noël est livré avec l'application (ses
    /// vraies pages, avec la place de chaque jouet) : il s'installe tout seul dans le dossier « Catalogue » du contenu
    /// de la famille. La famille peut aussi y déposer le sien : des images (photos ou captures des pages du catalogue
    /// reçu à la maison) ou un PDF, que l'application découpe en pages une fois pour toutes (dossier « nom-pages »).
    /// </summary>
    public static class CatalogueJouets
    {
        public static string Dir => Path.Combine(UserContent.RootDir, "Catalogue");
        private static readonly string[] Images = { ".jpg", ".jpeg", ".png", ".bmp" };
        private static bool EstImage(string f) => Images.Contains(Path.GetExtension(f).ToLowerInvariant());
        private static string DossierDesPages(string pdf) => Path.Combine(Path.GetDirectoryName(pdf), Path.GetFileNameWithoutExtension(pdf) + "-pages");

        /// <summary>Toutes les pages, dans l'ordre : les images du dossier, puis celles de chaque PDF déjà découpé.</summary>
        public static List<string> Pages()
        {
            var l = new List<string>();
            try
            {
                if (!Directory.Exists(Dir)) return l;
                l.AddRange(Directory.GetFiles(Dir).Where(EstImage).OrderBy(f => f, StringComparer.OrdinalIgnoreCase));
                foreach (var d in Directory.GetDirectories(Dir).Where(d => !string.Equals(Path.GetFileName(d), "Jouets", StringComparison.OrdinalIgnoreCase)).OrderBy(f => f, StringComparer.OrdinalIgnoreCase))
                    l.AddRange(Directory.GetFiles(d).Where(EstImage).OrderBy(f => f, StringComparer.OrdinalIgnoreCase));
            }
            catch (Exception ex) { Log.Write("catalogue", "Lecture : " + ex.Message); }
            // puis les catalogues livrés avec l'application
            try
            {
                if (Directory.Exists(DirLivres))
                    foreach (var d in Directory.GetDirectories(DirLivres).OrderBy(f => f, StringComparer.OrdinalIgnoreCase))
                        l.AddRange(Directory.GetFiles(d).Where(EstImage).OrderBy(f => f, StringComparer.OrdinalIgnoreCase));
            }
            catch (Exception ex) { Log.Write("catalogue", "Lecture des catalogues livrés : " + ex.Message); }
            return l;
        }

        /// <summary>Les jouets déjà détourés (dossier « Catalogue\Jouets » : une image par jouet). S'il y en a, la lettre
        /// les montre six par six, au lieu des pages entières du catalogue.</summary>
        public static List<string> Jouets()
        {
            try
            {
                var d = Path.Combine(Dir, "Jouets");
                return Directory.Exists(d) ? Directory.GetFiles(d).Where(EstImage).OrderBy(f => f, StringComparer.OrdinalIgnoreCase).ToList() : new List<string>();
            }
            catch { return new List<string>(); }
        }

        /// <summary>Si la famille n'a encore aucun jouet détouré, cherche un lot tout prêt (« Catalogue-jouets….zip ») dans les
        /// Téléchargements, sur le Bureau ou dans les Documents, et l'installe : il suffit d'avoir téléchargé le fichier sur la tablette.</summary>
        public static bool ImporteLotTelecharge()
        {
            try
            {
                if (Jouets().Count > 0) return false;
                string profil = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
                var dossiers = new[] { Path.Combine(profil, "Downloads"), Path.Combine(profil, "Téléchargements"), Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments) };
                foreach (var d in dossiers.Where(Directory.Exists).Distinct(StringComparer.OrdinalIgnoreCase))
                {
                    var zip = Directory.GetFiles(d, "Catalogue-jouets*.zip").OrderByDescending(File.GetLastWriteTimeUtc).FirstOrDefault();
                    if (zip == null) continue;
                    Log.Write("catalogue", "Lot trouvé : " + zip);
                    if (UserContent.ImportZip(zip) && Jouets().Count > 0) return true;
                }
            }
            catch (Exception ex) { Log.Write("catalogue", "Lot téléchargé : " + ex.Message); }
            return false;
        }

        // ── les catalogues livrés avec l'application : des lots (Lots\catalogue-<nom>.lot) qui s'installent à la première ouverture de la lettre ──
        private static List<string> Lots()
        {
            try { var d = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Lots"); return Directory.Exists(d) ? Directory.GetFiles(d, "catalogue-*.lot").OrderBy(f => f, StringComparer.OrdinalIgnoreCase).ToList() : new List<string>(); }
            catch { return new List<string>(); }
        }
        /// <summary>Là où s'installent les catalogues livrés avec l'application : sur la tablette, hors du contenu de la famille
        /// (ils sont les mêmes pour tous : inutile de les envoyer dans le nuage de chaque famille).</summary>
        public static string DirLivres => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux", "Catalogues");
        // ce lot-ci est-il déjà installé ? (son empreinte est notée à côté : lot-<nom>.txt)
        private static string Marque(string lot) => Path.Combine(DirLivres, "lot-" + Path.GetFileNameWithoutExtension(lot).Substring("catalogue-".Length) + ".txt");
        private static string Empreinte(string lot)
        {
            using (var f = File.OpenRead(lot)) { var b = new byte[21]; int n = f.Read(b, 0, 21); return n < 21 ? "" : BitConverter.ToString(b, 5, 16).Replace("-", ""); }
        }
        private static bool AOuvrir(string lot)
        {
            try { return !(File.Exists(Marque(lot)) && File.ReadAllText(Marque(lot)).Trim() == Empreinte(lot)); }
            catch { return false; }
        }
        /// <summary>Y a-t-il un lot à installer (pas encore fait sur cette tablette, ou plus récent que celui qui l'est) ?</summary>
        public static bool LotMaisonAOuvrir => Lots().Any(AOuvrir);
        // Les catalogues sont en libre service : leur clé est la même pour toutes les familles, et elle est ici. Un lot reste
        // un fichier fermé (les pages n'apparaissent pas telles quelles dans le dépôt), mais l'application l'ouvre toute seule.
        private const string CleDuLot = "896778327538281499606661";
        /// <summary>Installe les catalogues livrés avec l'application qui ne le sont pas déjà (ou qu'une mise à jour a renouvelés).</summary>
        public static bool OuvreLot()
        {
            bool fait = false;
            foreach (var lot in Lots()) { try { if (AOuvrir(lot) && OuvreLotMaison(lot, CleDuLot)) fait = true; } catch { } }
            return fait;
        }

        /// <summary>Ouvre le lot avec sa clé et installe ses pages dans le contenu de la famille. Faux si la clé n'est pas la bonne.</summary>
        private static bool OuvreLotMaison(string lot, string code)
        {
            string tmp = null;
            try
            {
                code = new string((code ?? "").Where(char.IsDigit).ToArray());
                var tout = File.ReadAllBytes(lot);
                if (code.Length == 0 || tout.Length < 5 + 16 + 16 + 32 + 16 || System.Text.Encoding.ASCII.GetString(tout, 0, 5) != "EYZC1") return false;
                var sel = new byte[16]; System.Buffer.BlockCopy(tout, 5, sel, 0, 16);
                var iv = new byte[16]; System.Buffer.BlockCopy(tout, 21, iv, 0, 16);
                byte[] cles;
                using (var kdf = new System.Security.Cryptography.Rfc2898DeriveBytes(code, sel, 200000, System.Security.Cryptography.HashAlgorithmName.SHA256)) cles = kdf.GetBytes(64);
                var cleAes = new byte[32]; System.Buffer.BlockCopy(cles, 0, cleAes, 0, 32);
                var cleMac = new byte[32]; System.Buffer.BlockCopy(cles, 32, cleMac, 0, 32);
                // le sceau d'abord : un mauvais code s'arrête ici
                using (var h = new System.Security.Cryptography.HMACSHA256(cleMac))
                {
                    h.TransformBlock(tout, 5, 32, null, 0); h.TransformFinalBlock(tout, 69, tout.Length - 69);
                    int ecart = 0; for (int i = 0; i < 32; i++) ecart |= h.Hash[i] ^ tout[37 + i];
                    if (ecart != 0) return false;
                }
                tmp = Path.Combine(Path.GetTempPath(), "eyzi-lot-" + Guid.NewGuid().ToString("N") + ".zip");
                using (var aes = System.Security.Cryptography.Aes.Create())
                {
                    aes.Key = cleAes; aes.IV = iv;
                    using (var dec = aes.CreateDecryptor()) File.WriteAllBytes(tmp, dec.TransformFinalBlock(tout, 69, tout.Length - 69));
                }
                // les pages du lot (« Catalogue/<dossier>/… ») vont dans le dossier des catalogues livrés
                int n = 0;
                using (var zip = System.IO.Compression.ZipFile.OpenRead(tmp))
                    foreach (var e in zip.Entries)
                    {
                        string nom = e.FullName.Replace('\\', '/');
                        if (nom.Contains("..") || string.IsNullOrEmpty(e.Name) || !nom.StartsWith("Catalogue/", StringComparison.OrdinalIgnoreCase)) continue;
                        var dest = Path.Combine(DirLivres, nom.Substring("Catalogue/".Length).Replace('/', Path.DirectorySeparatorChar));
                        Directory.CreateDirectory(Path.GetDirectoryName(dest));
                        using (var entree = e.Open()) using (var sortie = File.Create(dest)) entree.CopyTo(sortie);
                        n++;
                    }
                bool ok = n > 0;
                // une version d'essai avait installé le premier catalogue dans le contenu de la famille : on l'en retire
                try
                {
                    var ancienne = Path.Combine(Dir, "lot-maison.txt");
                    if (File.Exists(ancienne)) { var pages = Path.Combine(Dir, "Pages"); if (Directory.Exists(pages)) Directory.Delete(pages, true); File.Delete(ancienne); }
                }
                catch { }
                Log.Write("catalogue", Path.GetFileName(lot) + (ok ? " installé : " + Pages().Count + " pages en tout" : " : rien d'installé"));
                if (ok)
                {
                    _zones.Clear();
                    try { Directory.CreateDirectory(DirLivres); File.WriteAllText(Marque(lot), Empreinte(lot)); } catch { }
                }
                return ok;
            }
            catch (Exception ex) { Log.Write("catalogue", Path.GetFileName(lot) + " : " + ex.Message); return false; }
            finally { try { if (tmp != null && File.Exists(tmp)) File.Delete(tmp); } catch { } }
        }

        // ── les zones d'une page : là où sont les jouets (un fichier « zones.txt » à côté des pages : page;x;y;largeur;hauteur;rond, en parts de la page) ──
        /// <summary>La place d'un jouet sur une page (en parts de la page). PL > 0 : la photo du jouet, dans la zone (c'est elle qu'on découpe).</summary>
        public struct Zone { public double X, Y, L, H; public bool Rond; public double PX, PY, PL, PH; }
        private static readonly Dictionary<string, Dictionary<string, List<Zone>>> _zones = new Dictionary<string, Dictionary<string, List<Zone>>>(StringComparer.OrdinalIgnoreCase);
        private static Dictionary<string, List<Zone>> ZonesDuDossier(string dossier)
        {
            if (_zones.TryGetValue(dossier, out var d)) return d;
            d = new Dictionary<string, List<Zone>>(StringComparer.OrdinalIgnoreCase);
            try
            {
                var f = Path.Combine(dossier, "zones.txt");
                var inv = System.Globalization.CultureInfo.InvariantCulture;
                if (File.Exists(f))
                    foreach (var l in File.ReadAllLines(f))
                    {
                        var c = l.Split(';'); if (c.Length < 5) continue;
                        if (!d.TryGetValue(c[0], out var liste)) d[c[0]] = liste = new List<Zone>();
                        var z = new Zone { X = double.Parse(c[1], inv), Y = double.Parse(c[2], inv), L = double.Parse(c[3], inv), H = double.Parse(c[4], inv), Rond = c.Length > 5 && c[5] == "1" };
                        if (c.Length > 9) { z.PX = double.Parse(c[6], inv); z.PY = double.Parse(c[7], inv); z.PL = double.Parse(c[8], inv); z.PH = double.Parse(c[9], inv); }
                        liste.Add(z);
                    }
            }
            catch (Exception ex) { Log.Write("catalogue", "Zones : " + ex.Message); }
            _zones[dossier] = d;
            return d;
        }
        /// <summary>Les jouets repérés sur cette page (aucun si la page n'a pas de zones).</summary>
        public static List<Zone> Zones(string page)
        {
            try { return ZonesDuDossier(Path.GetDirectoryName(page)).TryGetValue(Path.GetFileName(page), out var l) ? l : new List<Zone>(); }
            catch { return new List<Zone>(); }
        }
        /// <summary>Ces pages viennent-elles avec leurs zones (un vrai catalogue à feuilleter, où l'on choisit sur la page) ?</summary>
        public static bool AvecZones(IEnumerable<string> pages)
        {
            try { return pages.Select(Path.GetDirectoryName).Distinct(StringComparer.OrdinalIgnoreCase).Any(d => ZonesDuDossier(d).Count > 0); }
            catch { return false; }
        }
        /// <summary>Sur cette page, peut-on aussi choisir en dehors des zones (un carré se découpe là où l'on regarde) ? C'est le cas
        /// des catalogues dont tous les jouets n'ont pas pu être repérés : un fichier « libre.txt » à côté des pages le dit.</summary>
        public static bool Libre(string page)
        {
            try { return File.Exists(Path.Combine(Path.GetDirectoryName(page), "libre.txt")); } catch { return false; }
        }

        /// <summary>Découpe un jouet : sa photo si la zone la connaît, sinon le long de son cadre (un peu à l'intérieur des pointillés), en rond ou à coins arrondis.</summary>
        public static BitmapSource Decoupe(BitmapSource page, Zone z)
        {
            try
            {
                int l = page.PixelWidth, h = page.PixelHeight;
                double marge = .035;
                if (z.PL > 0) { z.X = z.PX; z.Y = z.PY; z.L = z.PL; z.H = z.PH; z.Rond = false; marge = 0; }
                int x = Math.Max(0, (int)((z.X + z.L * marge) * l)), y = Math.Max(0, (int)((z.Y + z.H * marge) * h));
                int w = Math.Min(l - x, (int)(z.L * (1 - 2 * marge) * l)), hh = Math.Min(h - y, (int)(z.H * (1 - 2 * marge) * h));
                if (w < 8 || hh < 8) return null;
                var morceau = new CroppedBitmap(page, new System.Windows.Int32Rect(x, y, w, hh));
                var dessin = new System.Windows.Media.DrawingVisual();
                using (var dc = dessin.RenderOpen())
                {
                    var tout = new System.Windows.Rect(0, 0, w, hh);
                    double r = Math.Min(w, hh) * .09;
                    dc.PushClip(z.Rond ? (System.Windows.Media.Geometry)new System.Windows.Media.EllipseGeometry(tout) : new System.Windows.Media.RectangleGeometry(tout, r, r));
                    dc.DrawImage(morceau, tout);
                    dc.Pop();
                }
                var image = new RenderTargetBitmap(w, hh, 96, 96, System.Windows.Media.PixelFormats.Pbgra32);
                image.Render(dessin); image.Freeze();
                return image;
            }
            catch (Exception ex) { Log.Write("catalogue", "Découpage : " + ex.Message); return null; }
        }

        /// <summary>Les PDF du dossier qui n'ont pas encore été découpés en pages.</summary>
        public static List<string> PdfADecouper()
        {
            try
            {
                if (!Directory.Exists(Dir)) return new List<string>();
                return Directory.GetFiles(Dir, "*.pdf").Where(p => !Directory.Exists(DossierDesPages(p)) || Directory.GetFiles(DossierDesPages(p)).Length == 0).ToList();
            }
            catch { return new List<string>(); }
        }

        /// <summary>Ajoute des fichiers choisis par le parent (images ou PDF) : ils sont copiés dans le dossier du catalogue.</summary>
        public static void Ajoute(IEnumerable<string> fichiers)
        {
            try
            {
                Directory.CreateDirectory(Dir);
                foreach (var f in fichiers)
                {
                    string ext = Path.GetExtension(f).ToLowerInvariant();
                    if (ext == ".zip") { UserContent.ImportZip(f); continue; }      // un lot tout prêt (Catalogue\Jouets\…)
                    if (!EstImage(f) && ext != ".pdf") continue;
                    var dest = Path.Combine(Dir, Path.GetFileName(f));
                    if (!string.Equals(Path.GetFullPath(f), Path.GetFullPath(dest), StringComparison.OrdinalIgnoreCase)) File.Copy(f, dest, true);
                }
            }
            catch (Exception ex) { Log.Write("catalogue", "Ajout : " + ex.Message); }
        }

        /// <summary>Découpe en pages (sur un fil de fond) les PDF qui ne le sont pas encore. « avance » reçoit
        /// (page faite, nombre de pages) ; « fini » est appelé à la fin, avec le nombre de pages créées.</summary>
        public static Task Decoupe(Action<int, int> avance, Action<int> fini)
        {
            return Task.Run(() =>
            {
                int faites = 0;
                foreach (var pdf in PdfADecouper())
                {
                    try
                    {
                        var dossier = DossierDesPages(pdf);
                        Directory.CreateDirectory(dossier);
                        var fichier = Attends(StorageFile.GetFileFromPathAsync(pdf));
                        var doc = Attends(PdfDocument.LoadFromFileAsync(fichier));
                        int n = (int)doc.PageCount;
                        for (int i = 0; i < n; i++)
                        {
                            using (var page = doc.GetPage((uint)i))
                            using (var memoire = new InMemoryRandomAccessStream())
                            {
                                Attends(page.RenderToStreamAsync(memoire, new PdfPageRenderOptions { DestinationWidth = 1400 }));
                                var octets = new byte[(int)memoire.Size];
                                using (var lecteur = new DataReader(memoire.GetInputStreamAt(0)))
                                {
                                    Attends(lecteur.LoadAsync((uint)octets.Length));
                                    lecteur.ReadBytes(octets);
                                }
                                File.WriteAllBytes(Path.Combine(dossier, "page-" + (i + 1).ToString("000") + ".png"), octets);
                            }
                            faites++;
                            try { avance?.Invoke(i + 1, n); } catch { }
                        }
                    }
                    catch (Exception ex) { Log.Write("catalogue", "Découpage de " + Path.GetFileName(pdf) + " : " + ex.Message); }
                }
                try { fini?.Invoke(faites); } catch { }
            });
        }

        // Attendre la fin d'une opération de Windows, depuis un fil de fond.
        private static T Attends<T>(IAsyncOperation<T> o)
        {
            while (o.Status == AsyncStatus.Started) Thread.Sleep(8);
            if (o.Status != AsyncStatus.Completed) throw o.ErrorCode ?? new Exception("opération annulée");
            return o.GetResults();
        }
        private static void Attends(IAsyncAction o)
        {
            while (o.Status == AsyncStatus.Started) Thread.Sleep(8);
            if (o.Status != AsyncStatus.Completed) throw o.ErrorCode ?? new Exception("opération annulée");
        }

        /// <summary>Charge une page (réduite à 1400 points de large au plus), prête à être affichée et découpée.</summary>
        public static BitmapSource Charge(string chemin, int largeur = 1400)
        {
            try
            {
                var b = new BitmapImage();
                b.BeginInit();
                b.CacheOption = BitmapCacheOption.OnLoad;
                if (largeur > 0) b.DecodePixelWidth = largeur;
                b.UriSource = new Uri(chemin);
                b.EndInit();
                b.Freeze();
                return b;
            }
            catch (Exception ex) { Log.Write("catalogue", "Image " + Path.GetFileName(chemin) + " : " + ex.Message); return null; }
        }
    }
}

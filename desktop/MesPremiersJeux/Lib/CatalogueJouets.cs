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
    /// 📖 Le catalogue de jouets de la famille, pour la lettre au Père Noël : les pages que le parent a déposées
    /// dans le dossier « Catalogue » du contenu de la famille — des images (photos ou captures des pages du
    /// catalogue reçu à la maison) ou un PDF, que l'application découpe en pages une fois pour toutes, à côté
    /// de lui (dossier « nom-pages »). Rien n'est fourni avec l'application et rien ne sort de la tablette.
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

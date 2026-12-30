using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 🖼 LES PICTOGRAMMES ARASAAC : la banque que les orthophonistes et les
    /// écoles françaises connaissent (CC BY-NC-SA, Gouvernement d'Aragon).
    /// L'index complet en français est livré (Images\arasaac\index.csv) avec un
    /// noyau d'images ; les autres sont téléchargées à la demande depuis
    /// static.arasaac.org et gardées dans %LocalAppData%\MesPremiersJeux\arasaac.
    /// </summary>
    public static class Arasaac
    {
        public static string Dir => Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Images", "arasaac");
        public static string CacheDir => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MesPremiersJeux", "arasaac");
        public static bool Available => File.Exists(Path.Combine(Dir, "index.csv"));

        private static IndexPictos _index;      // la banque : mots → pictos (la recherche elle-même est dans RecherchePicto)
        private static readonly object _lock = new object();
        private static readonly HttpClient Http = new HttpClient { Timeout = TimeSpan.FromSeconds(12) };
        private static readonly Dictionary<int, BitmapSource> _images = new Dictionary<int, BitmapSource>();

        private static void Load()
        {
            lock (_lock)
            {
                if (_index != null) return;
                var ix = new IndexPictos();
                try { ix = IndexPictos.Charger(Path.Combine(Dir, "index.csv")); }
                catch (Exception ex) { Log.Write("pictos", "Index ARASAAC : " + ex.Message); }
                _index = ix;
                Log.Write("pictos", "ARASAAC : " + ix.ParMot.Count + " mots");
            }
        }

        /// <summary>Minuscules, sans accents, sans ponctuation.</summary>
        public static string Norm(string s) => RecherchePicto.Norm(s);

        /// <summary>L'id du picto pour un texte français (« du jus de pomme » → jus de pomme → jus), ou 0.</summary>
        public static int Find(string texte) => Find(texte, out _);

        /// <summary>Idem ; <paramref name="barre"/> : la phrase nie la chose dessinée (« je n'ai pas faim ») : le picto est à barrer.</summary>
        public static int Find(string texte, out bool barre) { Load(); return RecherchePicto.Find(_index, texte, out barre); }

        /// <summary>Le picto d'une réponse courte dans le contexte de la question (« Nature » après « quel yaourt ? » → yaourt nature).</summary>
        public static int FindEnContexte(string texte, string question) => FindEnContexte(texte, question, out _);
        public static int FindEnContexte(string texte, string question, out bool barre) { Load(); return RecherchePicto.FindEnContexte(_index, texte, question, out barre); }

        private static BitmapSource Charger(string path)
        {
            try
            {
                var bi = new BitmapImage();
                bi.BeginInit(); bi.CacheOption = BitmapCacheOption.OnLoad; bi.DecodePixelWidth = 300; bi.UriSource = new Uri(path); bi.EndInit(); bi.Freeze();
                return bi;
            }
            catch { return null; }
        }

        /// <summary>L'image d'un picto : locale, en cache, ou téléchargée (l'image se remplit quand elle arrive).</summary>
        private static BitmapSource Source(int id, Action<BitmapSource> quandArrive)
        {
            lock (_images) if (_images.TryGetValue(id, out var cached)) return cached;
            var local = Path.Combine(Dir, id + ".png");
            var cache = Path.Combine(CacheDir, id + ".png");
            var path = File.Exists(local) ? local : File.Exists(cache) ? cache : null;
            if (path != null)
            {
                var src = Charger(path);
                if (src != null) lock (_images) _images[id] = src;
                return src;
            }
            _ = Task.Run(async () =>
            {
                try
                {
                    var bytes = await Http.GetByteArrayAsync("https://static.arasaac.org/pictograms/" + id + "/" + id + "_300.png");
                    if (bytes == null || bytes.Length < 500) return;
                    Directory.CreateDirectory(CacheDir);
                    File.WriteAllBytes(cache, bytes);
                    var src = Charger(cache);
                    if (src == null) return;
                    lock (_images) _images[id] = src;
                    quandArrive?.Invoke(src);
                }
                catch (Exception ex) { Log.Write("pictos", "ARASAAC " + id + " : " + ex.Message); }
            });
            return null;
        }

        /// <summary>
        /// Le picto d'un texte français, dans une case de « size » : tout de suite s'il est sur la tablette,
        /// sinon « secours » s'affiche et le picto le remplace quand il est téléchargé. Null si le mot est inconnu.
        /// <paramref name="phrase"/> : la phrase que la case dit, quand « texte » n'en est que le mot à dessiner ; si
        /// elle nie ce mot (« Je n'ai pas faim » pour « faim »), le picto est barré de rouge.
        /// </summary>
        public static FrameworkElement Picture(string texte, double size, FrameworkElement secours = null, string question = null, string phrase = null)
        {
            if (!Available) return null;
            int id; bool barre;
            try { id = string.IsNullOrWhiteSpace(question) ? Find(texte, out barre) : FindEnContexte(texte, question, out barre); } catch { return null; }
            if (id == 0) return null;
            try
            {
                if (!barre && !string.IsNullOrWhiteSpace(phrase) && !_index.Negatifs.Contains(id) && RecherchePicto.EstNegatif(phrase) && RecherchePicto.MotDansPhrase(texte, phrase)) barre = true;
            }
            catch { }
            var img = new Image { Width = size, Height = size, Stretch = Stretch.Uniform };
            var host = new Grid { Width = size, Height = size };
            if (secours != null) host.Children.Add(secours);
            host.Children.Add(img);
            var src = Source(id, s => img.Dispatcher.BeginInvoke(new Action(() => { img.Source = s; if (secours != null) secours.Visibility = Visibility.Collapsed; })));
            if (src != null) { img.Source = src; if (secours != null) secours.Visibility = Visibility.Collapsed; }
            if (barre) host.Children.Add(Croix(size));
            return host;
        }

        /// <summary>L'image d'une réponse dans sa grille (voir RecherchePicto.FindCase) : ce qui fait la différence en grand, ce dont on parle dans le coin.</summary>
        public static FrameworkElement PictureCase(string texte, string mot, string emoji, string question, double size, FrameworkElement secours, Dictionary<string, KeyValuePair<string[], string>> pris, out bool dejaVu)
        {
            dejaVu = false;
            if (!Available) return null;
            int id, coin; bool barre;
            try { Load(); id = RecherchePicto.FindCase(_index, texte, mot, emoji, question, pris, out barre, out coin); } catch { return null; }
            if (id == 0) { dejaVu = pris != null && RecherchePicto.FindCase(_index, texte, mot, emoji, question, null, out _, out _) != 0; return null; }
            if (coin == 0) return string.IsNullOrWhiteSpace(mot) ? null : ParId(id, size, secours, barre);
            var host = new Grid { Width = size, Height = size };
            var grand = ParId(id, size * 0.82, secours, false);
            grand.HorizontalAlignment = HorizontalAlignment.Left; grand.VerticalAlignment = VerticalAlignment.Top;
            host.Children.Add(grand);
            host.Children.Add(new Border
            {
                Width = size * 0.44, Height = size * 0.44, CornerRadius = new CornerRadius(size * 0.1), Background = Brushes.White, Padding = new Thickness(size * 0.02),
                BorderBrush = new SolidColorBrush(Color.FromRgb(0xE3, 0xDD, 0xF3)), BorderThickness = new Thickness(2), HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Bottom,
                Child = new Viewbox { Child = ParId(coin, size * 0.4, null, false) },
            });
            return host;
        }

        /// <summary>Un picto choisi à l'œil, par son numéro.</summary>
        public static FrameworkElement ParId(int id, double size, FrameworkElement secours, bool barre)
        {
            var img = new Image { Width = size, Height = size, Stretch = Stretch.Uniform };
            var host = new Grid { Width = size, Height = size };
            if (secours != null) host.Children.Add(new Viewbox { Child = secours, Stretch = Stretch.Uniform });
            host.Children.Add(img);
            var src = Source(id, s => img.Dispatcher.BeginInvoke(new Action(() => { img.Source = s; if (secours != null) secours.Visibility = Visibility.Collapsed; })));
            if (src != null) { img.Source = src; if (secours != null) secours.Visibility = Visibility.Collapsed; }
            if (barre) host.Children.Add(Croix(size));
            return host;
        }

        /// <summary>La croix rouge de la négation, comme sur les pictogrammes barrés des classeurs de communication.</summary>
        private static FrameworkElement Croix(double size)
        {
            var rouge = new SolidColorBrush(Color.FromRgb(0xE0, 0x1B, 0x24)); rouge.Freeze();
            var c = new Canvas { Width = size, Height = size, IsHitTestVisible = false, Opacity = 0.88 };
            double m = size * 0.1, e = size * 0.075;
            foreach (var sens in new[] { false, true })
                c.Children.Add(new System.Windows.Shapes.Line
                {
                    X1 = m, Y1 = sens ? size - m : m, X2 = size - m, Y2 = sens ? m : size - m,
                    Stroke = rouge, StrokeThickness = e, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round,
                });
            return c;
        }
    }
}

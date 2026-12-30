using System;
using System.Collections.Generic;
using Path = System.Windows.Shapes.Path;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using MesPremiersJeux.Gaze;

namespace MesPremiersJeux.Ado
{
    public sealed class AdoTheme
    {
        public string Id, Nom; public Color Accent, Fond, Carte = Colors.White, Encre = Color.FromRgb(0x16, 0x1B, 0x3D); public bool Contraste;
        public static readonly AdoTheme[] Tous =
        {
            new AdoTheme { Id = "ocean", Nom = "Océan", Accent = Kit.Couleur("#0A5FB4"), Fond = Kit.Couleur("#0E5F8C") },
            new AdoTheme { Id = "montagne", Nom = "Montagne", Accent = Kit.Couleur("#6A35C9"), Fond = Kit.Couleur("#2F2D6B") },
            new AdoTheme { Id = "stade", Nom = "Stade", Accent = Kit.Couleur("#0B7A4B"), Fond = Kit.Couleur("#0B6E77") },
            new AdoTheme { Id = "route", Nom = "Route", Accent = Kit.Couleur("#C2214F"), Fond = Kit.Couleur("#3E2160") },
            new AdoTheme { Id = "concert", Nom = "Concert", Accent = Kit.Couleur("#7A1FD1"), Fond = Kit.Couleur("#4B1583") },
            new AdoTheme { Id = "contraste", Nom = "Contraste", Accent = Kit.Couleur("#FFE600"), Fond = Colors.Black, Carte = Colors.Black, Encre = Kit.Couleur("#FFE600"), Contraste = true },
        };
        public static AdoTheme Trouver(string id) => Tous.FirstOrDefault(t => t.Id == id) ?? Tous[0];
    }

    /// <summary>De quoi dessiner les pages du mode ado (cadre de 1600 × 900).</summary>
    public static class Kit
    {
        public static readonly FontFamily Police = new FontFamily(new Uri("pack://application:,,,/"), "./Ado/Fonts/#Kanit, ./Ado/Fonts/#Kanit SemiBold, Segoe UI, Segoe UI Emoji");
        public static Color Couleur(string h) => (Color)ColorConverter.ConvertFromString(h);
        public static SolidColorBrush Pinceau(Color c) { var b = new SolidColorBrush(c); b.Freeze(); return b; }
        public static SolidColorBrush Pinceau(string h) => Pinceau(Couleur(h));
        public static Color Fonce(Color c, double k) => Color.FromRgb((byte)(c.R * (1 - k)), (byte)(c.G * (1 - k)), (byte)(c.B * (1 - k)));

        private static readonly Dictionary<string, WeakReference<BitmapImage>> _images = new Dictionary<string, WeakReference<BitmapImage>>();
        /// <summary>Une image d'Ado/Donnees, lue à la bonne taille (rien si elle manque : la page reste utilisable).</summary>
        public static BitmapImage Image(string rel, int large = 0)
        {
            string cle = rel + "@" + large;
            if (_images.TryGetValue(cle, out var w) && w.TryGetTarget(out var deja)) return deja;
            try
            {
                var b = new BitmapImage();
                b.BeginInit(); b.CacheOption = BitmapCacheOption.OnLoad; b.UriSource = new Uri(System.IO.Path.Combine(AdoDonnees.Dossier, rel.Replace('/', '\\')));
                if (large > 0) b.DecodePixelWidth = large;
                b.EndInit(); b.Freeze();
                _images[cle] = new WeakReference<BitmapImage>(b);
                return b;
            }
            catch (Exception ex) { Lib.Log.Write("ado", "Image absente : " + rel + " (" + ex.Message + ")"); return null; }
        }

        public static TextBlock Texte(string t, double taille, Color c, double large = double.NaN, bool gras = true, TextAlignment cote = TextAlignment.Left) => new TextBlock
        {
            Text = t, FontFamily = Police, FontSize = taille, FontWeight = gras ? FontWeights.Bold : FontWeights.Medium, Foreground = Pinceau(c), TextWrapping = TextWrapping.Wrap, Width = large, TextAlignment = cote,
            LineStackingStrategy = LineStackingStrategy.BlockLineHeight, LineHeight = taille * 1.22, IsHitTestVisible = false,
        };

        public static T Poser<T>(this Canvas c, T e, double x, double y) where T : UIElement { Canvas.SetLeft(e, x); Canvas.SetTop(e, y); c.Children.Add(e); return e; }

        public static Path Trace(string d, Color? plein = null, Color? trait = null, double ep = 0)
        {
            var p = new Path { Data = Geometry.Parse(d), IsHitTestVisible = false, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round, StrokeLineJoin = PenLineJoin.Round };
            if (plein != null) p.Fill = Pinceau(plein.Value);
            if (trait != null) { p.Stroke = Pinceau(trait.Value); p.StrokeThickness = ep; }
            return p;
        }

        // Les signes, dans un carré de 24.
        public const string Fleche = "M15,4 L7,12 L15,20", Suite = "M9,4 L17,12 L9,20", Coche = "M4,13 L10,19 L21,5", Croix = "M5,5 L19,19 M19,5 L5,19",
            Son = "M4,9 H8 L13,4 V20 L8,15 H4 Z M17,8 Q20,12 17,16", Grand = "M4,9 V4 H9 M15,4 H20 V9 M20,15 V20 H15 M9,20 H4 V15";
        public static Viewbox Signe(string d, double t, Color c, double ep = 3) => new Viewbox { Width = t, Height = t, IsHitTestVisible = false, Child = new Canvas { Width = 24, Height = 24, Children = { Trace(d, null, c, ep) } } };
    }

    /// <summary>Une cible du mode ado : grande, arrondie, un cadre clair quand on la regarde. Rien d'autre ne bouge.</summary>
    public sealed class AdoBouton : Button
    {
        private readonly Border _cadre; private readonly ScaleTransform _ech = new ScaleTransform(1, 1); private bool _vu;
        public readonly Grid Dedans = new Grid();
        public readonly Border Corps;

        private static readonly ControlTemplate Nu = new ControlTemplate(typeof(Button)) { VisualTree = new FrameworkElementFactory(typeof(ContentPresenter)) };

        public AdoBouton(string nom, double w, double h, Brush fond, Action fait, AdoTheme t, double rayon = 38, bool jaune = false)
        {
            Template = Nu; Width = w; Height = h; Focusable = false; Cursor = System.Windows.Input.Cursors.Hand; Tag = "ado:" + nom;
            System.Windows.Automation.AutomationProperties.SetName(this, nom);
            RenderTransformOrigin = new Point(.5, .5); RenderTransform = _ech;
            Corps = new Border { CornerRadius = new CornerRadius(rayon), Background = fond, Child = Dedans };
            if (t.Contraste) { Corps.BorderBrush = Kit.Pinceau(t.Accent); Corps.BorderThickness = new Thickness(5); }
            _cadre = new Border { CornerRadius = new CornerRadius(rayon + 10), BorderThickness = new Thickness(9), BorderBrush = Kit.Pinceau(t.Contraste || jaune ? Colors.White : Kit.Couleur("#FFD23F")), Margin = new Thickness(-10), Opacity = 0, IsHitTestVisible = false };
            Content = new Grid { Children = { Corps, _cadre } };
            Click += (s, e) => { if (IsEnabled) fait?.Invoke(); };
            MouseEnter += (s, e) => Regarder(true); MouseLeave += (s, e) => Regarder(false);
        }

        /// <summary>Le regard (ou la souris) est dessus.</summary>
        public void Regarder(bool oui)
        {
            if (oui == _vu) return;
            _vu = oui;
            var d = TimeSpan.FromMilliseconds(130);
            _cadre.BeginAnimation(OpacityProperty, new DoubleAnimation(oui ? 1 : 0, d));
            var a = new DoubleAnimation(oui ? 1.03 : 1, d);
            _ech.BeginAnimation(ScaleTransform.ScaleXProperty, a); _ech.BeginAnimation(ScaleTransform.ScaleYProperty, a);
        }
    }

    /// <summary>Le son du mode ado (musique des leçons, ambiances, cœur), sur son propre lecteur.</summary>
    public sealed class AdoSon
    {
        private MediaPlayer _p; private bool _boucle;
        public void Jouer(string rel, double volume = .7, bool boucle = false)
        {
            Taire();
            try
            {
                _boucle = boucle; var p = _p = new MediaPlayer { Volume = volume };
                p.MediaEnded += (s, e) => { if (ReferenceEquals(p, _p) && _boucle) { p.Position = TimeSpan.Zero; p.Play(); } };
                p.MediaFailed += (s, e) => Lib.Log.Write("ado", "Son : " + e.ErrorException?.Message);
                p.Open(new Uri(System.IO.Path.Combine(AdoDonnees.Dossier, "sons", rel))); p.Play();
            }
            catch (Exception ex) { Lib.Log.Write("ado", "Son : " + ex.Message); }
        }
        public void Rejouer() { if (_p != null) { _p.Position = TimeSpan.Zero; _p.Play(); } }
        public void Taire() { var p = _p; _p = null; _boucle = false; if (p != null) try { p.Stop(); p.Close(); } catch { } }
    }
}

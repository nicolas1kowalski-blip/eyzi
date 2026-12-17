using System;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using System.Windows.Threading;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// UNE PORTE DE L'ACCUEIL : haute, arrondie en haut, d'une couleur franche, avec un rebord en bas et son nom sur une
    /// plaque blanche. Dedans, un rendez-vous du jour : le personnage d'Eyzi en pied (qui dit bonjour, qui tient la lettre…),
    /// ou ce que la page y pose (l'ami du jour).
    /// Quand on la regarde (au regard, à la souris ou au doigt), la porte se soulève, s'entoure de blanc, et Eyzi
    /// s'anime ; quand on ne la regarde plus, il finit son geste et s'arrête. Rien ne bouge tant qu'on ne regarde pas.
    /// </summary>
    public sealed class Arche
    {
        public const double Hauteur = 380;
        private const double Rebord = 12;      // le rebord du bas (la porte se soulève au-dessus)
        /// <summary>Le haut de la plaque : c'est le « sol » de la porte, là où se posent les pieds.</summary>
        public const double Sol = Hauteur - Rebord - 14 - 52;

        public Button Bouton { get; }
        /// <summary>L'intérieur de la porte : ce qu'on y pose passe au-dessus du fond et sous la plaque, et peut dépasser.</summary>
        public Grid Scene { get; } = new Grid();
        public bool Regardee { get; private set; }
        /// <summary>La porte vient d'être regardée (vrai) ou ne l'est plus (faux).</summary>
        public event Action<bool> Regard;

        private readonly Border _anneau;
        private readonly TranslateTransform _leve = new TranslateTransform();
        private readonly DispatcherTimer _film = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(Mondes.MillisecondesParImage) };
        private string _cle;                 // l'animation d'Eyzi (Images\accueil\<clé>-NN.png), s'il y en a une
        private Image _art;
        private BitmapSource _repos;
        private BitmapSource[] _images;      // chargées au premier regard, rendues quand on quitte l'accueil
        private bool _chargement, _finir;
        private int _i;
        private DateTime _vueA = DateTime.MinValue, _sourisA = DateTime.MinValue;
        private Point _souris;

        public Arche(double largeur, string nom, Color couleur, double taillePlaque = 24)
        {
            double rond = Math.Min(100, largeur / 2);
            var coins = new CornerRadius(rond, rond, 34, 34);

            // Le rebord : il reste en place ; la porte se soulève au-dessus de lui quand on la regarde.
            var levre = new Border { CornerRadius = coins, Background = new SolidColorBrush(Mondes.Fonce(couleur)), Margin = new Thickness(0, Rebord, 0, 0) };

            // La face : la couleur, plus claire derrière le personnage.
            double cx = largeur / 2, cy = 0.36 * (Hauteur - Rebord), r = Math.Sqrt(cx * cx + (Hauteur - Rebord - cy) * (Hauteur - Rebord - cy));
            var lumiere = new RadialGradientBrush { MappingMode = BrushMappingMode.Absolute, Center = new Point(cx, cy), GradientOrigin = new Point(cx, cy), RadiusX = r, RadiusY = r };
            lumiere.GradientStops.Add(new GradientStop(Mondes.Clair(couleur, 0.55), 0));
            lumiere.GradientStops.Add(new GradientStop(couleur, 0.68));
            lumiere.GradientStops.Add(new GradientStop(couleur, 1));
            var face = new Border { CornerRadius = coins, Background = lumiere, Margin = new Thickness(0, 0, 0, Rebord) };
            _anneau = new Border { CornerRadius = coins, BorderBrush = Brushes.White, BorderThickness = new Thickness(7), Margin = new Thickness(0, 0, 0, Rebord), Opacity = 0, IsHitTestVisible = false };

            Scene.Margin = new Thickness(0, 0, 0, Rebord);
            Scene.IsHitTestVisible = false;

            // La plaque blanche et le nom.
            var ombre = new Border { CornerRadius = new CornerRadius(20), Background = new SolidColorBrush(Color.FromArgb(0x29, 0x2A, 0x1C, 0x4E)), Height = 52, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(12, 0, 12, Rebord + 10), IsHitTestVisible = false };
            var plaque = new Border
            {
                CornerRadius = new CornerRadius(20), Background = Brushes.White, Height = 52, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(12, 0, 12, Rebord + 14), IsHitTestVisible = false,
                Child = new TextBlock { Text = nom, FontSize = taillePlaque, FontWeight = FontWeights.Normal, Foreground = new SolidColorBrush(Mondes.Sombre), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center },
            };

            var haut = new Grid { RenderTransform = _leve };
            haut.Children.Add(face);
            haut.Children.Add(_anneau);
            haut.Children.Add(Scene);
            haut.Children.Add(ombre);
            haut.Children.Add(plaque);

            var racine = new Grid { Width = largeur, Height = Hauteur, Background = Brushes.Transparent };
            racine.Children.Add(levre);
            racine.Children.Add(haut);

            Bouton = new Button { Content = racine, Width = largeur, Height = Hauteur, Margin = new Thickness(11, 0, 11, 0), Cursor = System.Windows.Input.Cursors.Hand };
            if (Application.Current.Resources["WorldDoor"] is Style style) Bouton.Style = style;
            // La souris (ou le pointeur que le regard déplace, ou le doigt) : seul un VRAI mouvement compte. Un pointeur resté
            // posé sur la porte sans bouger n'est personne, et WPF rejoue des « déplacements » dès que l'image change dessous.
            Bouton.MouseEnter += (s, e) => { _souris = e.GetPosition(Bouton); _sourisA = DateTime.Now; Regarder(true); };
            Bouton.MouseMove += (s, e) =>
            {
                var p = e.GetPosition(Bouton);
                if (Math.Abs(p.X - _souris.X) + Math.Abs(p.Y - _souris.Y) < 3) return;
                _souris = p; _sourisA = DateTime.Now;
                if (!Regardee) Regarder(true);
            };
            Bouton.MouseLeave += (s, e) => { _sourisA = DateTime.MinValue; if (!VueRecemment) Regarder(false); };
            _film.Tick += (s, e) => Tic();
        }

        /// <summary>Une ombre douce posée au sol (sous des pieds), centrée en x.</summary>
        public void Ombre(double x, double largeur)
        {
            var o = new RadialGradientBrush();
            o.GradientStops.Add(new GradientStop(Color.FromArgb(0x46, 0x2A, 0x1C, 0x4E), 0));
            o.GradientStops.Add(new GradientStop(Color.FromArgb(0x00, 0x2A, 0x1C, 0x4E), 1));
            Scene.Children.Add(new Ellipse { Width = largeur, Height = 22, Fill = o, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(x - largeur / 2, Sol - 13, -400, 0) });
        }

        /// <summary>
        /// Met Eyzi dans la porte : son image au repos (Images\accueil\&lt;clé&gt;-00.png), et son animation quand on regarde.
        /// « gauche » : le bord gauche de l'image (sinon elle est centrée) ; l'image peut dépasser de la porte.
        /// Ses pieds sont à 95 % de la hauteur de l'image : « haut » se règle pour qu'ils arrivent au sol.
        /// </summary>
        public void Film(string cle, double largeur = 236, double hauteur = 281, double gauche = double.NaN, double haut = double.NaN)
        {
            _cle = cle;
            _repos = Mondes.Film(cle, 0);
            if (_repos == null) return;
            double l = Bouton.Width;
            if (double.IsNaN(gauche)) gauche = (l - largeur) / 2;
            if (double.IsNaN(haut)) haut = Sol - hauteur * 0.954;
            Ombre(gauche + largeur / 2, largeur * 0.62);
            _art = new Image { Source = _repos, Width = largeur, Height = hauteur, Stretch = Stretch.Fill, HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(gauche, haut, -400, -200) };
            RenderOptions.SetBitmapScalingMode(_art, BitmapScalingMode.HighQuality);
            Scene.Children.Add(_art);
        }

        private bool VueRecemment => (DateTime.Now - _vueA).TotalMilliseconds < 400;
        private bool SourisRecente => Bouton.IsMouseOver && (DateTime.Now - _sourisA).TotalSeconds < 3;

        /// <summary>Le point de l'écran (en pixels physiques) est-il sur la porte ?</summary>
        public bool Contient(Point ecran)
        {
            try
            {
                if (!Bouton.IsVisible) return false;
                var p = Bouton.PointFromScreen(ecran);
                return p.X >= 0 && p.X <= Bouton.ActualWidth && p.Y >= 0 && p.Y <= Bouton.ActualHeight;
            }
            catch { return false; }
        }

        /// <summary>Le regard est sur la porte (à redire tant qu'il y reste : sans nouvelles pendant 0,4 s, elle se repose).</summary>
        public void Vue() { _vueA = DateTime.Now; Regarder(true); }

        private void Regarder(bool oui)
        {
            if (oui == Regardee) return;
            Regardee = oui;
            var duree = TimeSpan.FromMilliseconds(oui ? 120 : 180);
            _leve.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(oui ? -6 : 0, duree) { EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut } });
            _anneau.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(oui ? 1 : 0, duree));
            try { Regard?.Invoke(oui); } catch { }
            if (!oui) { _finir = true; return; }      // il finit son geste, puis s'arrête (voir Tic)
            _finir = false;
            if (_images == null && !_chargement && _repos != null) Charger();
            if (!_film.IsEnabled) { _i = 0; _film.Start(); }      // (même sans image à animer : c'est aussi l'horloge qui voit le regard partir)
        }

        /// <summary>Les images de l'animation, lues hors du fil de l'affichage (une trentaine de petits fichiers).</summary>
        private void Charger()
        {
            _chargement = true;
            var cle = _cle;
            Task.Run(() =>
            {
                var t = new BitmapSource[Mondes.Images];
                for (int i = 0; i < t.Length; i++) t[i] = Mondes.Film(cle, i);
                return t;
            }).ContinueWith(r => Bouton.Dispatcher.BeginInvoke(new Action(() =>
            {
                _chargement = false;
                if (r.Status == TaskStatus.RanToCompletion && _film.IsEnabled) _images = r.Result;
            })));
        }

        private void Tic()
        {
            // Plus personne : la page est cachée, le regard est parti, ou le pointeur est resté posé là sans bouger.
            if (!Bouton.IsVisible) { Reposer(); return; }
            if (Regardee && !VueRecemment && !SourisRecente) Regarder(false);
            if (_images == null) { if (_finir && !_chargement) Arreter(); return; }      // rien à animer (ou pas encore chargé) : la pose au repos
            if (++_i >= Mondes.Images)
            {
                _i = 0;
                if (_finir) { Arreter(); return; }
            }
            _art.Source = _images[_i] ?? _repos;
        }

        private void Arreter() { _film.Stop(); _i = 0; _finir = false; if (_art != null) _art.Source = _repos; }

        /// <summary>On quitte l'accueil : tout s'arrête net, et les images de l'animation sont rendues.</summary>
        public void Reposer()
        {
            Arreter();
            _images = null;
            if (!Regardee) return;
            Regardee = false;
            _leve.BeginAnimation(TranslateTransform.YProperty, null); _leve.Y = 0;
            _anneau.BeginAnimation(UIElement.OpacityProperty, null); _anneau.Opacity = 0;
            try { Regard?.Invoke(false); } catch { }
        }

        /// <summary>Une autre porte s'anime : celle-ci rend ses images si elle ne joue plus (une seule animation en mémoire à la fois).</summary>
        public void Oublier() { if (!_film.IsEnabled) _images = null; }
    }
}

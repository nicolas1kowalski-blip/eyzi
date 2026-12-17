using System;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// UNE PORTE DE L'ACCUEIL : la couleur du monde, le personnage d'Eyzi qui y joue, y lit, y peint ou y parle
    /// (il dépasse un peu au-dessus de la porte), et le nom du monde sur une plaque blanche.
    /// Quand on la regarde (au regard, à la souris ou au doigt), la porte se soulève, s'entoure de blanc, et Eyzi
    /// s'anime ; quand on ne la regarde plus, il finit son geste et s'arrête. Rien ne bouge tant qu'on ne regarde pas.
    /// </summary>
    public sealed class PorteMonde
    {
        public const double Largeur = 330, Hauteur = 240;
        private const double Rebord = 12, Depasse = 40;      // le rebord du bas ; ce dont le personnage dépasse en haut

        public Button Bouton { get; }
        public bool Regardee { get; private set; }

        private readonly string _monde;
        private readonly Image _art;
        private readonly Border _anneau;
        private readonly TranslateTransform _leve = new TranslateTransform();
        private readonly DispatcherTimer _film = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(Mondes.MillisecondesParImage) };
        private readonly BitmapSource _repos;
        private BitmapSource[] _images;      // l'animation, chargée au premier regard et rendue quand on quitte l'accueil
        private bool _chargement, _finir;
        private int _i;
        private DateTime _vueA = DateTime.MinValue;

        public PorteMonde(string monde, string secours, string nom, Color couleur, Action ouvrir)
        {
            _monde = monde;
            var sombre = new SolidColorBrush(Mondes.Sombre);

            // Le rebord : il reste en place ; la porte se soulève au-dessus de lui quand on la regarde.
            var levre = new Border { CornerRadius = new CornerRadius(40), Background = new SolidColorBrush(Mondes.Fonce(couleur)), Margin = new Thickness(0, Rebord, 0, 0) };

            // La face : la couleur du monde, plus claire derrière le personnage.
            var lumiere = new RadialGradientBrush { MappingMode = BrushMappingMode.Absolute, Center = new Point(165, 87), GradientOrigin = new Point(165, 87), RadiusX = 217, RadiusY = 217 };
            lumiere.GradientStops.Add(new GradientStop(Mondes.Clair(couleur, 0.60), 0));
            lumiere.GradientStops.Add(new GradientStop(couleur, 0.64));
            lumiere.GradientStops.Add(new GradientStop(couleur, 1));
            var face = new Border { CornerRadius = new CornerRadius(40), Background = lumiere, Margin = new Thickness(0, 0, 0, Rebord) };
            _anneau = new Border { CornerRadius = new CornerRadius(40), BorderBrush = Brushes.White, BorderThickness = new Thickness(7), Margin = new Thickness(0, 0, 0, Rebord), Opacity = 0, IsHitTestVisible = false };

            // Le personnage : son image dépasse de 40 au-dessus de la porte, et son bas passe derrière la plaque.
            _repos = Mondes.Porte(monde, 0);
            _art = new Image
            {
                Source = _repos, Width = Largeur, Height = 224, Stretch = Stretch.Fill, IsHitTestVisible = false,
                HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(0, -Depasse, 0, 0),
            };
            RenderOptions.SetBitmapScalingMode(_art, BitmapScalingMode.HighQuality);

            // La plaque blanche et le nom du monde.
            var ombre = new Border { CornerRadius = new CornerRadius(24), Background = new SolidColorBrush(Color.FromArgb(0x29, 0x2A, 0x1C, 0x4E)), Height = 58, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(14, 0, 14, Rebord + 10), IsHitTestVisible = false };
            var plaque = new Border
            {
                CornerRadius = new CornerRadius(24), Background = Brushes.White, Height = 58, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(14, 0, 14, Rebord + 14), IsHitTestVisible = false,
                Child = new TextBlock { Text = nom, FontSize = 38, FontWeight = FontWeights.Normal, Foreground = sombre, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center },
            };

            var haut = new Grid { RenderTransform = _leve };
            haut.Children.Add(face);
            haut.Children.Add(_anneau);
            haut.Children.Add(_art);
            if (_repos == null)
            {
                // Les images ne sont pas là (installation incomplète) : le dessin d'avant, pour que la porte reste reconnaissable.
                var s = Art.ForEmoji(secours, 120);
                s.HorizontalAlignment = HorizontalAlignment.Center; s.VerticalAlignment = VerticalAlignment.Top; s.Margin = new Thickness(0, 22, 0, 0); s.IsHitTestVisible = false;
                haut.Children.Add(s);
            }
            haut.Children.Add(ombre);
            haut.Children.Add(plaque);

            var racine = new Grid { Width = Largeur, Height = Hauteur, Background = Brushes.Transparent };
            racine.Children.Add(levre);
            racine.Children.Add(haut);

            Bouton = new Button { Content = racine, Width = Largeur, Height = Hauteur, Margin = new Thickness(8), Cursor = System.Windows.Input.Cursors.Hand };
            if (Application.Current.Resources["WorldDoor"] is Style style) Bouton.Style = style;
            Bouton.Click += (s, e) => ouvrir();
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

        private Point _souris;
        private DateTime _sourisA = DateTime.MinValue;
        private bool VueRecemment => (DateTime.Now - _vueA).TotalMilliseconds < 400;
        private bool SourisRecente => Bouton.IsMouseOver && (DateTime.Now - _sourisA).TotalSeconds < 3;

        /// <summary>Le point de l'écran (en pixels physiques) est-il sur la porte, personnage compris ?</summary>
        public bool Contient(Point ecran)
        {
            try
            {
                if (!Bouton.IsVisible) return false;
                var p = Bouton.PointFromScreen(ecran);
                return p.X >= 0 && p.X <= Bouton.ActualWidth && p.Y >= -Depasse * 0.6 && p.Y <= Bouton.ActualHeight;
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
            if (!oui) { _finir = true; return; }      // il finit son geste, puis s'arrête (voir Tic)
            _finir = false;
            if (_repos == null) return;
            if (_images == null && !_chargement) Charger();
            if (!_film.IsEnabled) { _i = 0; _film.Start(); }
        }

        /// <summary>Les images de l'animation, lues hors du fil de l'affichage (une trentaine de petits fichiers).</summary>
        private void Charger()
        {
            _chargement = true;
            var monde = _monde;
            Task.Run(() =>
            {
                var t = new BitmapSource[Mondes.Images];
                for (int i = 0; i < t.Length; i++) t[i] = Mondes.Porte(monde, i);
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
            if (_images == null) { if (_finir && !_chargement) Arreter(); return; }      // pas encore chargées : la pose au repos
            if (++_i >= Mondes.Images)
            {
                _i = 0;
                if (_finir) { Arreter(); return; }
            }
            _art.Source = _images[_i] ?? _repos;
        }

        private void Arreter() { _film.Stop(); _i = 0; _finir = false; _art.Source = _repos; }

        /// <summary>On quitte l'accueil (ou une autre porte prend le relais) : tout s'arrête net, et les images de l'animation sont rendues.</summary>
        public void Reposer()
        {
            Arreter();
            _images = null;
            if (!Regardee) return;
            Regardee = false;
            _leve.BeginAnimation(TranslateTransform.YProperty, null); _leve.Y = 0;
            _anneau.BeginAnimation(UIElement.OpacityProperty, null); _anneau.Opacity = 0;
        }

        /// <summary>Une autre porte s'anime : celle-ci rend ses images si elle ne joue plus (une seule animation en mémoire à la fois).</summary>
        public void Oublier() { if (!_film.IsEnabled) _images = null; }
    }
}

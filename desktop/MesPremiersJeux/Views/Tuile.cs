using System;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// UNE TUILE DE L'ACCUEIL (la mosaïque du jour) : un rectangle bien arrondi d'une couleur franche, plus clair vers
    /// le centre, posé sur un rebord plus foncé, avec son nom sur une plaque blanche en bas. Dedans, le rendez-vous du
    /// jour (l'ami, le jeu, l'histoire…), que la page pose dans <see cref="Scene"/>, en coordonnées de la face.
    /// Quand on la regarde (au regard, à la souris ou au doigt), elle se soulève et s'entoure de blanc, et la page anime
    /// ce qu'elle y a posé ; sans nouvelles du regard pendant 0,4 s, elle se repose. Rien ne bouge tant qu'on ne la
    /// regarde pas. C'est un vrai bouton : le regard qui s'y attarde la sélectionne, comme partout ailleurs.
    /// Sans couleur (le bonjour), la tuile est invisible au repos ; regardée, un voile clair se pose derrière.
    /// </summary>
    public sealed class Tuile
    {
        public Button Bouton { get; }
        /// <summary>Ce qui se dessine SUR la face sans en déborder (les grands ronds clairs, les rayons) : coupé au bord de la face.</summary>
        public Canvas Decor { get; } = new Canvas { IsHitTestVisible = false };
        /// <summary>Le contenu, en coordonnées de la face (0, 0 en haut à gauche) ; il peut déborder de la tuile.</summary>
        public Canvas Scene { get; } = new Canvas { IsHitTestVisible = false };
        public bool Regardee { get; private set; }
        /// <summary>La tuile vient d'être regardée (vrai) ou ne l'est plus (faux).</summary>
        public event Action<bool> Regard;

        private readonly TranslateTransform _leve = new TranslateTransform();
        private readonly UIElement _anneau;      // l'anneau blanc, ou le voile du bonjour
        private readonly Border _voile;
        private readonly double _hausse;
        private DateTime _vueA = DateTime.MinValue, _sourisA = DateTime.MinValue;
        private Point _souris;

        /// <summary>Une tuile de couleur. (cx, cy) : le centre de la lumière, en parts de la face ; « clair » : sa force au
        /// centre (Mondes.Clair) ; « fin » : là où elle rejoint la couleur franche.</summary>
        public Tuile(double largeur, double hauteur, string nom, Color couleur, double rayon = 38, double rebord = 10,
                     double cx = 0.5, double cy = 0.36, double clair = 0.5, double fin = 0.72)
        {
            _hausse = 6;
            double h = hauteur - rebord;      // la face (le rebord dépasse dessous)
            var coins = new CornerRadius(rayon);

            // Le rebord reste en place : la face se soulève au-dessus de lui quand on la regarde.
            var levre = new Border { CornerRadius = coins, Background = new SolidColorBrush(Mondes.Fonce(couleur)), Margin = new Thickness(0, rebord, 0, 0) };

            // La face : la couleur, plus claire vers le centre (la lumière va jusqu'au coin le plus loin).
            double px = cx * largeur, py = cy * h;
            double r = Math.Max(Math.Max(Distance(px, py, 0, 0), Distance(px, py, largeur, 0)), Math.Max(Distance(px, py, 0, h), Distance(px, py, largeur, h)));
            var lumiere = new RadialGradientBrush { MappingMode = BrushMappingMode.Absolute, Center = new Point(px, py), GradientOrigin = new Point(px, py), RadiusX = r, RadiusY = r };
            lumiere.GradientStops.Add(new GradientStop(Mondes.Clair(couleur, clair), 0));
            lumiere.GradientStops.Add(new GradientStop(couleur, fin));
            lumiere.GradientStops.Add(new GradientStop(couleur, 1));
            lumiere.Freeze();
            var face = new Border { CornerRadius = coins, Background = lumiere };

            // Un reflet fin le long du bord du haut.
            var cadre = new RectangleGeometry(new Rect(0, 0, largeur, h), rayon, rayon);
            cadre.Freeze();
            var reflet = new Path
            {
                Data = new CombinedGeometry(GeometryCombineMode.Exclude, cadre, new RectangleGeometry(new Rect(0, 3, largeur, h), rayon, rayon)),
                Fill = new SolidColorBrush(Color.FromArgb(0x4D, 0xFF, 0xFF, 0xFF)),
                IsHitTestVisible = false,
            };

            Decor.Width = Scene.Width = largeur;
            Decor.Height = Scene.Height = h;
            Decor.Clip = cadre;
            var anneau = new Border { CornerRadius = coins, BorderBrush = Brushes.White, BorderThickness = new Thickness(7), Opacity = 0, IsHitTestVisible = false };
            _anneau = anneau;

            var haut = new Grid { Height = h, VerticalAlignment = VerticalAlignment.Top, RenderTransform = _leve };
            haut.Children.Add(face);
            haut.Children.Add(Decor);
            haut.Children.Add(reflet);
            haut.Children.Add(anneau);
            haut.Children.Add(Scene);
            if (!string.IsNullOrEmpty(nom)) haut.Children.Add(Plaque(nom, out _nom));

            var racine = new Grid { Width = largeur, Height = hauteur, Background = Brushes.Transparent };
            racine.Children.Add(levre);
            racine.Children.Add(haut);
            Bouton = Fabriquer(racine, largeur, hauteur, nom);
        }

        /// <summary>Une tuile sans couleur (le bonjour) : seulement son contenu ; regardée, un voile clair se pose derrière.</summary>
        public Tuile(double largeur, double hauteur, string nomPourLAccessibilite)
        {
            _hausse = 4;
            _voile = new Border { Width = largeur + 28, Height = hauteur + 20, CornerRadius = new CornerRadius(30), Background = new SolidColorBrush(Color.FromArgb(0x8C, 0xFF, 0xFF, 0xFF)), Opacity = 0 };
            Canvas.SetLeft(_voile, -14);
            Canvas.SetTop(_voile, -10);
            Scene.Children.Add(_voile);
            _anneau = _voile;
            Scene.Width = largeur;
            Scene.Height = hauteur;
            var haut = new Grid { RenderTransform = _leve };
            haut.Children.Add(Scene);
            var racine = new Grid { Width = largeur, Height = hauteur, Background = Brushes.Transparent };
            racine.Children.Add(haut);
            Bouton = Fabriquer(racine, largeur, hauteur, nomPourLAccessibilite);
        }

        private readonly TextBlock _nom;
        /// <summary>La tuile change de nom (la même place sert à autre chose).</summary>
        public void Nommer(string nom) { if (_nom == null || _nom.Text == nom) return; _nom.Text = nom; System.Windows.Automation.AutomationProperties.SetName(Bouton, nom); }

        /// <summary>La couleur du voile du bonjour (plus discret la nuit, sur le fond sombre).</summary>
        public void TeinteDuVoile(Color c) { if (_voile != null) _voile.Background = new SolidColorBrush(c); }

        private static double Distance(double x1, double y1, double x2, double y2) => Math.Sqrt((x1 - x2) * (x1 - x2) + (y1 - y2) * (y1 - y2));

        /// <summary>La plaque blanche du nom, à 10 des bords et du bas de la face, avec son ombre à plat (4 plus bas).</summary>
        private static UIElement Plaque(string nom, out TextBlock texte)
        {
            texte = new TextBlock { Text = nom, FontSize = 25, Foreground = new SolidColorBrush(Mondes.Sombre) };
            var g = new Grid { Height = 50, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(10, 0, 10, 6), IsHitTestVisible = false };
            g.Children.Add(new Border { CornerRadius = new CornerRadius(18), Background = new SolidColorBrush(Color.FromArgb(0x29, 0x2A, 0x1C, 0x4E)), Margin = new Thickness(0, 4, 0, 0) });
            g.Children.Add(new Border
            {
                CornerRadius = new CornerRadius(18), Background = Brushes.White, Margin = new Thickness(0, 0, 0, 4), Padding = new Thickness(12, 0, 12, 0),
                Child = new Viewbox
                {
                    Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly,
                    Child = texte,
                },
            });
            return g;
        }

        private Button Fabriquer(Grid racine, double largeur, double hauteur, string nom)
        {
            var b = new Button { Content = racine, Width = largeur, Height = hauteur, Margin = new Thickness(0), Cursor = Cursors.Hand };
            if (Application.Current?.Resources["WorldDoor"] is Style style) b.Style = style; // (la largeur, la hauteur et la marge restent les nôtres)
            if (!string.IsNullOrEmpty(nom)) AutomationProperties.SetName(b, nom);
            // La souris (ou le pointeur que le regard déplace, ou le doigt) : seul un VRAI mouvement compte. Un pointeur resté
            // posé sans bouger n'est personne, et WPF rejoue des « déplacements » dès que l'image change dessous.
            b.MouseEnter += (s, e) => { _souris = e.GetPosition(b); _sourisA = DateTime.Now; Regarder(true); };
            b.MouseMove += (s, e) =>
            {
                var p = e.GetPosition(b);
                if (Math.Abs(p.X - _souris.X) + Math.Abs(p.Y - _souris.Y) < 3) return;
                _souris = p; _sourisA = DateTime.Now;
                if (!Regardee) Regarder(true);
            };
            b.MouseLeave += (s, e) => { _sourisA = DateTime.MinValue; if (!VueRecemment) Regarder(false); };
            return b;
        }

        private bool VueRecemment => (DateTime.Now - _vueA).TotalMilliseconds < 400;
        private bool SourisRecente => Bouton.IsMouseOver && (DateTime.Now - _sourisA).TotalSeconds < 3;

        /// <summary>Le point de l'écran (en pixels physiques) est-il sur la tuile ?</summary>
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

        /// <summary>Le regard est sur la tuile (à redire tant qu'il y reste).</summary>
        public void Vue() { _vueA = DateTime.Now; Regarder(true); }

        /// <summary>À appeler de temps en temps tant qu'elle est regardée : sans nouvelles du regard ni de la souris, elle se repose.</summary>
        public void Constater()
        {
            if (!Bouton.IsVisible) { Reposer(); return; }
            if (Regardee && !VueRecemment && !SourisRecente) Regarder(false);
        }

        /// <summary>Le regard est passé sur une autre tuile : celle-ci se repose (sauf si la souris vient d'y bouger).</summary>
        public void Lacher()
        {
            _vueA = DateTime.MinValue;
            if (Regardee && !SourisRecente) Regarder(false);
        }

        /// <summary>On quitte l'accueil : tout se repose, net.</summary>
        public void Reposer()
        {
            _vueA = DateTime.MinValue;
            if (!Regardee) return;
            Regardee = false;
            _leve.BeginAnimation(TranslateTransform.YProperty, null); _leve.Y = 0;
            _anneau.BeginAnimation(UIElement.OpacityProperty, null); _anneau.Opacity = 0;
            try { Regard?.Invoke(false); } catch { }
        }

        private void Regarder(bool oui)
        {
            if (oui == Regardee) return;
            Regardee = oui;
            var duree = TimeSpan.FromMilliseconds(oui ? 120 : 180);
            _leve.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(oui ? -_hausse : 0, duree) { EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut } });
            _anneau.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(oui ? 1 : 0, duree));
            try { Regard?.Invoke(oui); } catch { }
        }
    }
}

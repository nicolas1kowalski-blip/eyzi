using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// « La fenêtre magique » (inspiré de Look to Learn) : dans une chambre, une
    /// surprise se cache dehors, derrière une fenêtre couverte de buée givrée.
    /// Chaque endroit regardé s'efface dans un petit nuage (et entraîne ses
    /// voisins) — le regard « essuie » la vitre et révèle l'image petit à petit.
    /// Découverte pure, aucun échec.
    /// </summary>
    public sealed class MagicWindowGame : GameControl
    {
        private const double W = 1400, H = 720;
        private const int Cols = 6, Rows = 4;
        // La vitre (dans la scène de 1400 × 720) : entre les rideaux, au-dessus du rebord.
        private const double GX = 156, GY = 78, GW = 1088, GH = 540;

        private static readonly (string Emoji, string Name)[] Surprises =
        {
            ("🦁", "un lion"), ("🦄", "une licorne"), ("🚀", "une fusée"),
            ("🏰", "un château"), ("🐳", "une baleine"), ("🚜", "un tracteur"),
            ("🌈", "un arc-en-ciel"), ("🦖", "un dinosaure"), ("🎂", "un gâteau"),
            ("🐘", "un éléphant"), ("⛵", "un bateau"), ("👸", "une princesse"),
            ("🧚", "une fée"), ("🛡️", "un chevalier"), ("🐉", "un dragon"),
        };

        private readonly Random _rng = new Random();
        private Canvas _canvas;
        private Button[,] _panes;
        private int _remaining;
        private (string Emoji, string Name) _hidden;
        private FrameworkElement _picture;
        private GeometryGroup _buee;
        private RectangleGeometry[,] _cases;
        private Canvas[,] _givre;

        public MagicWindowGame(Action celebrate) : base(celebrate)
        {
            GateVoice = false; // essuyer la buée répond toujours tout de suite
        }

        protected override void NewRound()
        {
            Locked = false;
            int si = _rng.Next(Surprises.Length);
            _hidden = Surprises[si];
            Question.Text = "🧽 La fenêtre magique";
            SetConsigne(new TextBlock { Text = "👀🧽" },
                () => "Quelque chose se cache derrière la buée ! Essuie la fenêtre avec tes yeux !");

            _canvas = new Canvas { Width = W, Height = H };

            // La vue derrière la vitre : le ciel, le soleil, deux nuages, la colline.
            var vue = new Canvas { Width = GW, Height = GH, ClipToBounds = true, IsHitTestVisible = false };
            vue.Children.Add(new Rectangle { Width = GW, Height = GH, Fill = Grad("#8FD3FF", "#E4F7FF", true) });
            Place(vue, new Ellipse { Width = 150, Height = 150, Fill = Halo("#FFF3A0") }, GW - 190, 18);
            Place(vue, Forme("M0,0 m-38,0 a38,38 0 1 0 76,0 a38,38 0 1 0 -76,0", Grad("#FFF7B0", "#FFC93D", true), 4), GW - 115, 93);
            Nuage(vue, 210, 96, 1.0);
            Nuage(vue, 760, 70, 0.8);
            Place(vue, Forme("M-20,120 Q240,-10 560,70 Q820,0 1150,90 V200 H-20 Z", Grad("#9BE07A", "#57B548", true), 0), 0, GH - 120);
            foreach (var (fx, fy, fc) in new[] { (120.0, 470.0, "#FF7BAC"), (300, 500, "#FFD23D"), (860, 488, "#B987FF"), (1010, 470, "#FF7BAC") })
            {
                Place(vue, new Ellipse { Width = 22, Height = 22, Fill = Couleur(fc), Stroke = Couleur(Contour), StrokeThickness = 3 }, fx - 11, fy - 11);
                Place(vue, new Ellipse { Width = 8, Height = 8, Fill = Brushes.White }, fx - 4, fy - 4);
            }
            Place(_canvas, vue, GX, GY);

            // La surprise, par priorité : image du parent (surprise-N.png) →
            // dessin vectoriel intégré (SurpriseArt).
            var img = Art.Find("surprise-" + (si + 1));
            _picture = img != null
                ? new System.Windows.Controls.Image { Source = img, Width = 400, Height = 400, Stretch = Stretch.Uniform }
                : SurpriseArt.Make(si, 400);
            _picture.IsHitTestVisible = false;
            _picture.RenderTransformOrigin = new Point(0.5, 0.5);
            _picture.RenderTransform = new ScaleTransform(1, 1);
            Place(_canvas, _picture, W / 2 - 200, GY + GH / 2 - 205);

            // La buée : UNE seule forme faite des carreaux qui restent (pas de
            // joints entre les carreaux), et son givre par-dessus.
            _buee = new GeometryGroup { FillRule = FillRule.Nonzero };
            double cw = GW / Cols, ch = GH / Rows;
            _cases = new RectangleGeometry[Rows, Cols];
            _givre = new Canvas[Rows, Cols];
            for (int r = 0; r < Rows; r++)
                for (int c = 0; c < Cols; c++)
                {
                    // Les carreaux du bord débordent sous le cadre : le flou de la buée
                    // ne laisse pas de liseré clair contre le bois.
                    double x0 = c == 0 ? GX - 24 : GX + c * cw - 0.5, y0 = r == 0 ? GY - 24 : GY + r * ch - 0.5;
                    double x1 = c == Cols - 1 ? GX + GW + 24 : GX + (c + 1) * cw + 0.5, y1 = r == Rows - 1 ? GY + GH + 24 : GY + (r + 1) * ch + 0.5;
                    _cases[r, c] = new RectangleGeometry(new Rect(x0, y0, x1 - x0, y1 - y0));
                    _buee.Children.Add(_cases[r, c]);
                }
            var bueeBrosse = new LinearGradientBrush(Color.FromArgb(0xF4, 0xF6, 0xFA, 0xFD), Color.FromArgb(0xF7, 0xE2, 0xEC, 0xF5), new Point(0, GY), new Point(0, GY + GH))
            { MappingMode = BrushMappingMode.Absolute };
            // Bords flous : la buée s'efface comme sous un chiffon, pas en carrés.
            _canvas.Children.Add(new Path { Data = _buee, Fill = bueeBrosse, IsHitTestVisible = false, Effect = new System.Windows.Media.Effects.BlurEffect { Radius = 22 } });
            for (int r = 0; r < Rows; r++)
                for (int c = 0; c < Cols; c++)
                {
                    var g = new Canvas { Width = cw, Height = ch, IsHitTestVisible = false };
                    for (int k = 0; k < 4; k++)
                        Place(g, Etincelle(8 + _rng.Next(10), 0.45 + _rng.NextDouble() * 0.45), 14 + _rng.NextDouble() * (cw - 28), 14 + _rng.NextDouble() * (ch - 28));
                    for (int k = 0; k < 5; k++)
                    {
                        double d = 4 + _rng.Next(6);
                        Place(g, new Ellipse { Width = d, Height = d, Fill = Couleur("#C9DCEB"), Opacity = 0.5 + _rng.NextDouble() * 0.4 }, 8 + _rng.NextDouble() * (cw - 16), 8 + _rng.NextDouble() * (ch - 16));
                    }
                    _givre[r, c] = g;
                    Place(_canvas, g, GX + c * cw, GY + r * ch);
                }

            // Les reflets de la vitre (au-dessus de tout, comme sur du vrai verre).
            var reflets = new Canvas { Width = GW, Height = GH, ClipToBounds = true, IsHitTestVisible = false };
            Place(reflets, Forme("M120,0 L210,0 L40,540 L-50,540 Z", Brushes.White, 0, 0.22), 0, 0);
            Place(reflets, Forme("M250,0 L280,0 L110,540 L80,540 Z", Brushes.White, 0, 0.22), 0, 0);
            reflets.SetValue(Panel.ZIndexProperty, 45);
            Place(_canvas, reflets, GX, GY);

            // Le cadre en bois, sa poignée, le rebord et son pot de fleurs.
            var cadre = new Path
            {
                Data = new CombinedGeometry(GeometryCombineMode.Exclude,
                    new RectangleGeometry(new Rect(GX - 28, GY - 28, GW + 56, GH + 56), 18, 18),
                    new RectangleGeometry(new Rect(GX, GY, GW, GH), 6, 6)),
                Fill = Grad("#E0A46B", "#A8693A", true),
                Stroke = Couleur(Contour),
                StrokeThickness = 6,
                IsHitTestVisible = false,
            };
            cadre.SetValue(Panel.ZIndexProperty, 46);
            _canvas.Children.Add(cadre);
            var poignee = Forme("M0,0 h14 v58 h-14 Z", Grad("#FFE27A", "#E0A21C", false), 4);
            poignee.SetValue(Panel.ZIndexProperty, 47);
            Place(_canvas, poignee, GX + GW + 7, GY + GH / 2 - 29);
            var rebord = new Rectangle { Width = GW + 120, Height = 46, RadiusX = 8, RadiusY = 8, Fill = Grad("#F2C48E", "#C98B55", true), Stroke = Couleur(Contour), StrokeThickness = 5, IsHitTestVisible = false };
            rebord.SetValue(Panel.ZIndexProperty, 47);
            Place(_canvas, rebord, GX - 60, GY + GH + 12);
            Pot(GX + GW - 70, GY + GH + 40);

            // Les rideaux, retenus de chaque côté, et leur tringle.
            Rideau(false);
            Rideau(true);
            var tringle = new Rectangle { Width = W - 20, Height = 12, RadiusX = 6, RadiusY = 6, Fill = Grad("#B07A4A", "#7A4A24", true), Stroke = Couleur(Contour), StrokeThickness = 3, IsHitTestVisible = false };
            tringle.SetValue(Panel.ZIndexProperty, 49);
            Place(_canvas, tringle, 10, 18);
            foreach (var x in new[] { 4.0, W - 30 })
            {
                var bout = new Ellipse { Width = 26, Height = 26, Fill = Grad("#FFE27A", "#E0A21C", true), Stroke = Couleur(Contour), StrokeThickness = 3, IsHitTestVisible = false };
                bout.SetValue(Panel.ZIndexProperty, 49);
                Place(_canvas, bout, x, 11);
            }

            // Les carreaux regardables (invisibles) : un regard essuie la buée.
            _panes = new Button[Rows, Cols];
            _remaining = Rows * Cols;
            for (int r = 0; r < Rows; r++)
                for (int c = 0; c < Cols; c++)
                {
                    var pane = Zone(cw - 4, ch - 4);
                    int rr = r, cc = c;
                    pane.Click += (s, e) => Wipe(rr, cc);
                    pane.SetValue(Panel.ZIndexProperty, 40);
                    _panes[r, c] = pane;
                    Place(_canvas, pane, GX + c * cw + 2, GY + r * ch + 2);
                }

            SetBody(_canvas);
            Speak("Essuie la buée avec tes yeux !");
        }

        // Essuie le carreau regardé ET ses voisins : chaque regard dégage une
        // belle zone, la surprise apparaît en quelques regards.
        private void Wipe(int r, int c)
        {
            if (Locked) return;
            SoundFx.Puff();
            ClearPane(r, c, 0);
            ClearPane(r - 1, c, 90);
            ClearPane(r + 1, c, 90);
            ClearPane(r, c - 1, 90);
            ClearPane(r, c + 1, 90);
        }

        private void ClearPane(int r, int c, int delay)
        {
            if (r < 0 || r >= Rows || c < 0 || c >= Cols) return;
            var pane = _panes[r, c];
            if (pane == null) return;
            _panes[r, c] = null;
            _remaining--;
            pane.IsHitTestVisible = false;
            _canvas.Children.Remove(pane);

            // Le carreau quitte la buée ; à sa place, un petit nuage de buée (avec
            // son givre) gonfle et s'évapore, et quelques gouttes brillent.
            double cw = GW / Cols, ch = GH / Rows, x = GX + c * cw, y = GY + r * ch;
            var givre = _givre[r, c];
            _canvas.Children.Remove(givre);
            var bouffee = new Grid { Width = cw + 1, Height = ch + 1, IsHitTestVisible = false, RenderTransformOrigin = new Point(0.5, 0.5), Effect = new System.Windows.Media.Effects.BlurEffect { Radius = 14 } };
            bouffee.Children.Add(new Border { Background = new SolidColorBrush(Color.FromArgb(0xF4, 0xEE, 0xF4, 0xF9)), CornerRadius = new CornerRadius(30) });
            bouffee.Children.Add(givre);
            Place(_canvas, bouffee, x - 0.5, y - 0.5);
            Schedule(delay, () =>
            {
                _buee.Children.Remove(_cases[r, c]);
                var sc = new ScaleTransform(1, 1);
                bouffee.RenderTransform = sc;
                var grow = new DoubleAnimation(1, 1.25, TimeSpan.FromMilliseconds(460)) { EasingFunction = new SineEase { EasingMode = EasingMode.EaseOut } };
                var fade = new DoubleAnimation(1, 0, TimeSpan.FromMilliseconds(460));
                fade.Completed += (s, e) =>
                {
                    _canvas.Children.Remove(bouffee);
                    if (_remaining == 0) Reveal();
                };
                sc.BeginAnimation(ScaleTransform.ScaleXProperty, grow);
                sc.BeginAnimation(ScaleTransform.ScaleYProperty, grow);
                bouffee.BeginAnimation(OpacityProperty, fade);
                for (int k = 0; k < 3; k++) Goutte(x + cw * (0.25 + 0.25 * k), y + ch * (0.35 + 0.2 * _rng.NextDouble()));
            });
        }

        // Une goutte d'eau qui glisse un peu sur la vitre essuyée, puis disparaît.
        private void Goutte(double x, double y)
        {
            var g = Forme("M6,0 C8,6 12,9 12,13 A6,6 0 1 1 0,13 C0,9 4,6 6,0 Z", new SolidColorBrush(Color.FromArgb(0xCC, 0xFF, 0xFF, 0xFF)), 0);
            g.SetValue(Panel.ZIndexProperty, 44);
            var tt = new TranslateTransform(0, 0);
            g.RenderTransform = tt;
            Place(_canvas, g, x - 6, y);
            var glisse = new DoubleAnimation(0, 40 + _rng.Next(40), TimeSpan.FromMilliseconds(1100)) { EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseIn } };
            var fade = new DoubleAnimation(0.9, 0, TimeSpan.FromMilliseconds(1100));
            fade.Completed += (s, e) => _canvas.Children.Remove(g);
            tt.BeginAnimation(TranslateTransform.YProperty, glisse);
            g.BeginAnimation(OpacityProperty, fade);
        }

        private void Reveal()
        {
            if (Locked) return;
            Locked = true;

            // La surprise bondit de joie.
            var sc = (ScaleTransform)_picture.RenderTransform;
            var pop = new DoubleAnimation(1, 1.22, TimeSpan.FromMilliseconds(520))
            { AutoReverse = true, EasingFunction = new BackEase { EasingMode = EasingMode.EaseOut, Amplitude = 0.7 } };
            sc.BeginAnimation(ScaleTransform.ScaleXProperty, pop);
            sc.BeginAnimation(ScaleTransform.ScaleYProperty, pop);

            SoundFx.PopSound();
            Speak("C'était... " + _hidden.Name + " ! Bravo !");
            GameKit.Success();
            Celebrate();
            Schedule(3200, NewRound);
        }

        // ----- Petits outils de dessin -----
        private const string Contour = "#2A1C4E";

        private static Brush Couleur(string hex) => new SolidColorBrush((Color)ColorConverter.ConvertFromString(hex));

        private static Brush Grad(string a, string b, bool vertical) => vertical
            ? new LinearGradientBrush((Color)ColorConverter.ConvertFromString(a), (Color)ColorConverter.ConvertFromString(b), 90)
            : new LinearGradientBrush((Color)ColorConverter.ConvertFromString(a), (Color)ColorConverter.ConvertFromString(b), 0);

        private static Brush Halo(string hex)
        {
            var c = (Color)ColorConverter.ConvertFromString(hex);
            var b = new RadialGradientBrush();
            b.GradientStops.Add(new GradientStop(Color.FromArgb(0xB0, c.R, c.G, c.B), 0));
            b.GradientStops.Add(new GradientStop(Color.FromArgb(0, c.R, c.G, c.B), 1));
            return b;
        }

        private static Path Forme(string d, Brush fill, double trait, double opacite = 1) => new Path
        {
            Data = Geometry.Parse(d),
            Fill = fill,
            Stroke = trait > 0 ? Couleur(Contour) : null,
            StrokeThickness = trait,
            StrokeLineJoin = PenLineJoin.Round,
            Opacity = opacite,
            IsHitTestVisible = false,
        };

        private static void Place(Canvas parent, UIElement e, double x, double y)
        {
            Canvas.SetLeft(e, x);
            Canvas.SetTop(e, y);
            parent.Children.Add(e);
        }

        private static void Nuage(Canvas c, double x, double y, double e)
        {
            var n = Forme("M0,50 a34,34 0 0 1 40,-36 a46,46 0 0 1 84,-6 a36,36 0 0 1 56,42 Z", Brushes.White, 4);
            n.RenderTransform = new ScaleTransform(e, e);
            Place(c, n, x, y);
        }

        // Une étincelle de givre (une petite étoile à quatre branches).
        private static Path Etincelle(double r, double opacite)
        {
            double k = r * 0.28;
            var d = string.Format(System.Globalization.CultureInfo.InvariantCulture,
                "M0,{0} Q{1},{1} {0},0 Q{1},{2} 0,{3} Q{2},{2} {4},0 Q{2},{1} 0,{0} Z", -r, k, -k, r, -r);
            return Forme(d, Couleur("#FFFFFF"), 0, opacite);
        }

        // Le pot de fleurs posé sur le rebord.
        private void Pot(double x, double y)
        {
            var pot = new Canvas { Width = 90, Height = 120, IsHitTestVisible = false };
            foreach (var (tx, ty, c) in new[] { (22.0, -46.0, "#FF7BAC"), (45, -66, "#FFD23D"), (68, -46, "#B987FF") })
            {
                Place(pot, new Path { Data = Geometry.Parse(string.Format(System.Globalization.CultureInfo.InvariantCulture, "M45,4 Q{0},{1} {2},{3}", (45 + tx) / 2, ty + 34, tx, ty + 8)), Stroke = Couleur("#3E9B3A"), StrokeThickness = 6, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round }, 0, 0);
                foreach (var a in new[] { 0, 72, 144, 216, 288 })
                {
                    double rad = a * Math.PI / 180;
                    Place(pot, new Ellipse { Width = 20, Height = 20, Fill = Couleur(c), Stroke = Couleur(Contour), StrokeThickness = 3 }, tx - 10 + 11 * Math.Cos(rad), ty - 10 + 11 * Math.Sin(rad));
                }
                Place(pot, new Ellipse { Width = 14, Height = 14, Fill = Couleur("#FFF3A0"), Stroke = Couleur(Contour), StrokeThickness = 3 }, tx - 7, ty - 7);
            }
            Place(pot, Forme("M10,0 H80 L72,56 H18 Z", Grad("#F08A5D", "#C45A35", true), 5), 0, 0);
            Place(pot, Forme("M4,0 H86 V14 H4 Z", Grad("#F7A07A", "#D86A44", true), 5), 0, -4);
            pot.SetValue(Panel.ZIndexProperty, 48);
            Place(_canvas, pot, x - 45, y - 56);
        }

        // Un rideau drapé retenu par une embrasse dorée (à gauche, ou à droite en miroir).
        private void Rideau(bool droite)
        {
            var c = new Canvas { Width = 150, Height = H, IsHitTestVisible = false };
            Place(c, Forme("M0,22 L138,22 C126,180 92,300 76,392 C98,520 128,640 146,712 L0,712 Z", Grad("#FFA3BC", "#E0567E", false), 5), 0, 0);
            foreach (var v in new[] { 34.0, 68, 102 })
                Place(c, new Path { Data = Geometry.Parse(string.Format(System.Globalization.CultureInfo.InvariantCulture, "M{0},30 C{1},200 {2},320 {3},392 C{4},540 {5},640 {6},706", v, v * 0.9, v * 0.6, v * 0.55, v * 0.7, v * 0.85, v * 0.95)), Stroke = Couleur("#C23A66"), StrokeThickness = 7, Opacity = 0.35, IsHitTestVisible = false }, 0, 0);
            Place(c, new Ellipse { Width = 66, Height = 38, Fill = Grad("#FFE27A", "#E0A21C", true), Stroke = Couleur(Contour), StrokeThickness = 5 }, 42, 374);
            Place(c, new Ellipse { Width = 30, Height = 40, Fill = Grad("#FFE27A", "#E0A21C", true), Stroke = Couleur(Contour), StrokeThickness = 4 }, 58, 420);
            if (droite)
            {
                c.RenderTransformOrigin = new Point(0.5, 0.5);
                c.RenderTransform = new ScaleTransform(-1, 1);
            }
            c.SetValue(Panel.ZIndexProperty, 48);
            Place(_canvas, c, droite ? W - 150 : 0, 0);
        }

        private static Button Zone(double w, double h)
        {
            var tpl = new ControlTemplate(typeof(Button));
            var border = new FrameworkElementFactory(typeof(Border));
            border.SetValue(Border.BackgroundProperty, Brushes.Transparent);
            tpl.VisualTree = border;
            return new Button { Template = tpl, Width = w, Height = h, Focusable = false };
        }
    }
}

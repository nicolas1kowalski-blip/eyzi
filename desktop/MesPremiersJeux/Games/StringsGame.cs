using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// Les ficelles, sur la table de couture : la princesse est À GAUCHE ; chaque
    /// ficelle de laine part d'une PELOTE marquée d'une lettre (A, B, C, D), une
    /// par ligne. À DROITE, des cartes dont SON château. Les ficelles (toutes de
    /// la même couleur) traversent le drap et s'ENTREMÊLENT ; une SEULE arrive au
    /// château. L'enfant suit du regard une ficelle, puis REGARDE SA PELOTE
    /// (les pelotes sont les réponses : plus de barre de lettres à part).
    /// Une mauvaise pelote montre, un instant, où mène sa ficelle.
    /// « Aide la princesse : quelle ficelle mène à son château ? »
    /// </summary>
    public sealed class StringsGame : GameControl
    {
        // Pictos « leurres » possibles à droite (le château est toujours présent).
        private static readonly string[] Distractors =
            { "fleur", "poisson", "arcenciel", "nuage", "etoile", "coeur", "soleil", "papillon", "couronne" };

        private static readonly Color[] Palette =
        {
            Color.FromRgb(0xFF, 0x6B, 0xA6), Color.FromRgb(0x4F, 0x9F, 0xE8),
            Color.FromRgb(0x8E, 0x5C, 0xE6), Color.FromRgb(0x3F, 0xA8, 0x5A),
            Color.FromRgb(0xFF, 0x8F, 0x1F),
        };

        private static readonly string[] Letters = { "A", "B", "C", "D" };
        private static readonly Color Gold = Color.FromRgb(0xFF, 0xC1, 0x07);
        private static readonly Color Ink = Color.FromRgb(0x2A, 0x1C, 0x4E);

        private const double W = 1340, H = 700, PlayH = 700;
        private const double CardW = 176, CardH = 140;
        private const double PrincessX = 10, PrincessW = 176, PrincessH = 196;
        private const double DepX = 290;       // centre des pelotes (départ des ficelles)
        private const double Pelote = 112;     // diamètre d'une pelote (cible de regard)
        private const double EndX = 1130;      // arrivée des ficelles (bord des cartes)
        private const double RightX = 1140;    // bord gauche des cartes de droite

        private Path[] _strings, _shine;
        private Border[] _cards;
        private string[] _rightNames;
        private List<int> _perm;
        private Border _chateauCard;
        private int _correct;
        private SolidColorBrush _color;

        public StringsGame(Action celebrate) : base(celebrate) { }

        protected override void NewRound()
        {
            Locked = false;

            int n = 3 + GameKit.RandInt(2);            // 3 ou 4 ficelles (A/B/C ou A/B/C/D)
            var c = Palette[GameKit.RandInt(Palette.Length)];
            _color = new SolidColorBrush(c);

            // Ficelle de départ k (lettre k) → carte d'arrivée perm[k].
            _perm = RandomPermutation(n);
            int chateauDest = GameKit.RandInt(n);      // ligne d'arrivée du château (à droite)
            _correct = _perm.IndexOf(chateauDest);     // la ficelle (lettre) qui y mène

            // Cartes de droite : le château à sa place, des leurres ailleurs.
            var pool = GameKit.Shuffle(Distractors.ToList());
            _rightNames = new string[n];
            int di = 0;
            for (int j = 0; j < n; j++)
                _rightNames[j] = j == chateauDest ? "chateau" : pool[di++];

            Question.Text = "Quelle ficelle mène la princesse à son château ?";
            SetConsigne(null, () => "Suis les ficelles avec tes yeux ! Puis regarde la pelote de celle qui va au château.");

            var canvas = new Canvas { Width = W, Height = H };

            // La princesse, sur sa carte, à GAUCHE.
            var princess = CarteFixe(new Viewbox { Child = CartoonArt.Draw("princesse"), Margin = new Thickness(8) }, PrincessW, PrincessH, Gold, 6);
            Canvas.SetLeft(princess, PrincessX);
            Canvas.SetTop(princess, PlayH / 2 - PrincessH / 2);
            canvas.Children.Add(princess);

            // Ficelles de laine (toutes de la même couleur), départs séparés à gauche,
            // arrivées séparées à droite, entremêlées au milieu.
            _strings = new Path[n];
            _shine = new Path[n];
            var contour = new SolidColorBrush(Color.FromArgb(0xD0, Ink.R, Ink.G, Ink.B));
            contour.Freeze();
            for (int k = 0; k < n; k++)
            {
                double y1 = CenterY(k, n), y2 = CenterY(_perm[k], n);
                double c1y = CenterY((k + 1) % n, n) + GameKit.RandInt(80) - 40;
                double c2y = CenterY((_perm[k] + 1) % n, n) + GameKit.RandInt(80) - 40;
                var geo = Geometry.Parse(FormattableString.Invariant(
                    $"M {DepX},{y1} C 600,{c1y} 820,{c2y} {EndX},{y2}"));
                geo.Freeze();
                canvas.Children.Add(Brin(geo, contour, 17, null));
                _strings[k] = Brin(geo, _color, 11, null);
                canvas.Children.Add(_strings[k]);
                // Le petit fil torsadé de la laine.
                _shine[k] = Brin(geo, new SolidColorBrush(Color.FromArgb(0x80, 0xFF, 0xFF, 0xFF)), 3, new DoubleCollection { 1.2, 2.2 });
                canvas.Children.Add(_shine[k]);
            }

            // Cartes d'arrivée à droite (le château + les leurres), une par ligne.
            _cards = new Border[n];
            _chateauCard = null;
            for (int j = 0; j < n; j++)
            {
                var item = CartoonArt.Items.First(it => it.Name == _rightNames[j]);
                var card = CarteFixe(new Viewbox { Child = item.Build(), Margin = new Thickness(6) }, CardW, CardH, CarteKit.BordPapier, 5);
                Canvas.SetLeft(card, RightX);
                Canvas.SetTop(card, CenterY(j, n) - CardH / 2);
                canvas.Children.Add(card);
                _cards[j] = (Border)((Grid)card).Children[1];
                if (j == chateauDest) _chateauCard = _cards[j];
            }

            // Les PELOTES au départ de chaque ficelle : ce sont les réponses.
            Button bon = null;
            for (int k = 0; k < n; k++)
            {
                int idx = k;
                var btn = PeloteBouton(Letters[k], c);
                btn.Click += (s, e) => Answer(idx, btn);
                Canvas.SetLeft(btn, DepX - Pelote / 2 - 6);
                Canvas.SetTop(btn, CenterY(k, n) - Pelote / 2 - 6);
                canvas.Children.Add(btn);
                if (k == _correct) bon = btn;
            }

            SetBody(canvas);
            if (bon != null) ArmHint(bon, () => "Suis la ficelle qui part du château, jusqu'à sa pelote !");
            Schedule(350, () => Speak("Quelle ficelle mène au château ? Suis-la avec tes yeux !"));
        }

        private static Path Brin(Geometry geo, Brush b, double ep, DoubleCollection tirets) => new Path
        {
            Data = geo,
            Stroke = b,
            StrokeThickness = ep,
            StrokeDashArray = tirets,
            StrokeStartLineCap = PenLineCap.Round,
            StrokeEndLineCap = PenLineCap.Round,
            IsHitTestVisible = false,
        };

        /// <summary>Une carte posée (non cliquable) : crème, bord coloré, ombre plate.</summary>
        private static FrameworkElement CarteFixe(UIElement contenu, double w, double h, Color bord, double ep)
        {
            var face = new Border
            {
                CornerRadius = new CornerRadius(22),
                Background = CarteKit.Creme(),
                BorderBrush = new SolidColorBrush(bord),
                BorderThickness = new Thickness(ep),
                Padding = new Thickness(8),
                Child = contenu,
            };
            return new Grid
            {
                Width = w,
                Height = h,
                Children =
                {
                    new Border { CornerRadius = new CornerRadius(22), Background = new SolidColorBrush(Color.FromArgb(0x30, Ink.R, Ink.G, Ink.B)), RenderTransform = new TranslateTransform(0, 7) },
                    face,
                },
            };
        }

        /// <summary>Une pelote de laine (la couleur des ficelles) marquée d'une lettre.</summary>
        private static Button PeloteBouton(string lettre, Color c)
        {
            double d = Pelote;
            var g = new Grid { Width = d + 12, Height = d + 12 };
            var anneau = new Ellipse { Width = d + 12, Height = d + 12, Fill = Brushes.Transparent, Stroke = Brushes.Transparent, StrokeThickness = 6 };
            g.Children.Add(anneau);
            var boule = new RadialGradientBrush(Melange(c, Colors.White, 0.35), Melange(c, Ink, 0.18)) { GradientOrigin = new Point(0.35, 0.3) };
            boule.Freeze();
            g.Children.Add(new Ellipse { Width = d, Height = d, Fill = boule, Stroke = new SolidColorBrush(Ink), StrokeThickness = 5 });
            // Les brins enroulés.
            var brins = new SolidColorBrush(Color.FromArgb(0x66, 0xFF, 0xFF, 0xFF));
            foreach (var t in new[] { "M 0.2,0.32 Q 0.5,0.12 0.8,0.36", "M 0.12,0.55 Q 0.5,0.3 0.88,0.6", "M 0.22,0.8 Q 0.5,0.55 0.8,0.82" })
            {
                var pts = t.Replace("M ", "").Replace("Q ", "").Split(' ').Select(p => p.Split(',')).Select(a => new Point(double.Parse(a[0], System.Globalization.CultureInfo.InvariantCulture) * d + 6, double.Parse(a[1], System.Globalization.CultureInfo.InvariantCulture) * d + 6)).ToArray();
                var fig = new PathFigure { StartPoint = pts[0], Segments = { new QuadraticBezierSegment(pts[1], pts[2], true) } };
                g.Children.Add(new Path { Data = new PathGeometry(new[] { fig }), Stroke = brins, StrokeThickness = 4, StrokeEndLineCap = PenLineCap.Round, StrokeStartLineCap = PenLineCap.Round });
            }
            // La lettre, dans une pastille blanche.
            g.Children.Add(new Ellipse { Width = d * 0.5, Height = d * 0.5, Fill = Brushes.White, Stroke = new SolidColorBrush(Ink), StrokeThickness = 3 });
            g.Children.Add(new TextBlock
            {
                Text = lettre,
                FontSize = d * 0.34,
                FontWeight = FontWeights.Bold,
                Foreground = new SolidColorBrush(Ink),
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center,
            });
            var btn = new Button
            {
                Style = (Style)Application.Current.Resources["BalloonButton"],
                Width = d + 12,
                Height = d + 12,
                Content = g,
            };
            // Sous le regard, un anneau violet autour de la pelote.
            btn.MouseEnter += (s, e) => { if (btn.IsEnabled) anneau.Stroke = new SolidColorBrush(CarteKit.Regard); };
            btn.MouseLeave += (s, e) => anneau.Stroke = Brushes.Transparent;
            return btn;
        }

        private static Color Melange(Color a, Color b, double t)
            => Color.FromRgb((byte)(a.R + (b.R - a.R) * t), (byte)(a.G + (b.G - a.G) * t), (byte)(a.B + (b.B - a.B) * t));

        private static double CenterY(int lane, int n) => (lane + 0.5) * PlayH / n;

        private static List<int> RandomPermutation(int n)
        {
            var p = GameKit.Shuffle(Enumerable.Range(0, n).ToList());
            // Évite le « tout droit » (au moins un croisement pour que ça s'entremêle).
            bool identity = true;
            for (int i = 0; i < n; i++) if (p[i] != i) { identity = false; break; }
            if (identity) { var t = p[0]; p[0] = p[n - 1]; p[n - 1] = t; }
            return p;
        }

        private void Answer(int idx, Button btn)
        {
            if (Locked) return;
            if (idx == _correct)
            {
                Locked = true;
                DisarmHint();
                Illuminate(_strings[_correct], _shine[_correct], _chateauCard);
                GameKit.Success();
                Celebrate();
                Speak($"Bravo ! La ficelle {Letters[_correct]} mène la princesse à son château !");
                ScheduleNext(3000);
            }
            else
            {
                GameKit.Wrong();
                Shake(btn);
                // On montre un instant où mène cette ficelle-là.
                var str = _strings[idx];
                var card = _cards[_perm[idx]];
                var item = CartoonArt.Items.First(it => it.Name == _rightNames[_perm[idx]]);
                str.Stroke = new SolidColorBrush(Color.FromRgb(0xB8, 0xB0, 0xC8));
                card.BorderBrush = new SolidColorBrush(Color.FromRgb(0xB8, 0xB0, 0xC8));
                Schedule(1800, () =>
                {
                    if (Locked) return;
                    str.Stroke = _color;
                    card.BorderBrush = new SolidColorBrush(CarteKit.BordPapier);
                });
                Speak($"Non, la ficelle {Letters[idx]} va jusqu'à {item.Fr}. Cherche celle du château !");
            }
        }

        private static void Illuminate(Path str, Path shine, Border chateau)
        {
            var glow = new SolidColorBrush(Gold);
            if (str != null)
            {
                str.Stroke = glow;
                str.StrokeThickness = 15;
                if (shine != null) shine.Stroke = Brushes.White;
                var pulse = new DoubleAnimation(0.55, 1, TimeSpan.FromMilliseconds(360)) { AutoReverse = true, RepeatBehavior = new RepeatBehavior(3) };
                str.BeginAnimation(UIElement.OpacityProperty, pulse);
            }

            if (chateau != null)
            {
                chateau.BorderBrush = glow;
                chateau.BorderThickness = new Thickness(9);
                CarteKit.Pop(chateau);
            }
        }
    }
}

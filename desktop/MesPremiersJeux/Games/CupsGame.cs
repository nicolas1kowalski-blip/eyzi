using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// Les gobelets (bonneteau) : la balle est montrée sous un gobelet, les
    /// gobelets se mélangent sous les yeux de l'enfant, puis il doit retrouver
    /// la balle en fixant le bon gobelet.
    /// </summary>
    public sealed class CupsGame : GameControl
    {
        private const double W = 1300, H = 560;
        private static readonly double[] SlotX = { 110, 530, 950 }; // gauche des gobelets
        private const double CupW = 240, CupH = 260;
        private const double UpY = 40, DownY = 170;                 // gobelet levé / posé
        private const double BallY = 330;

        private static readonly Color[] CupColors =
        {
            Color.FromRgb(0xE2, 0x3B, 0x52), Color.FromRgb(0x3E, 0x6F, 0xE0), Color.FromRgb(0x8A, 0x4F, 0xE0),
        };

        private enum Phase { Show, Shuffle, Guess, Done }

        private Canvas _canvas;
        private Button[] _cups;      // par identité de gobelet
        private int[] _cupSlot;      // gobelet → case (0..2)
        private int _ballCup;        // gobelet qui cache la balle
        private Ellipse _ball;
        private Phase _phase;
        private int _swapsLeft;

        public CupsGame(Action celebrate) : base(celebrate) { }

        // Gobelet de magicien RETOURNÉ (ouverture vers le bas) qui recouvre la
        // balle : étroit en haut, large en bas, deux bandes dorées et une étoile.
        private static readonly Brush Ink = Gel(new SolidColorBrush(Color.FromRgb(0x2A, 0x1C, 0x4E)));
        private static readonly Brush GoldB = Gel(new LinearGradientBrush(Color.FromRgb(0xFF, 0xD8, 0x6A), Color.FromRgb(0xE0, 0x9A, 0x1E), 90));

        private static T Gel<T>(T b) where T : Freezable { b.Freeze(); return b; }

        private static UIElement CupVisual(Color c)
        {
            var g = new Grid { Width = CupW, Height = CupH };
            var corps = new LinearGradientBrush { StartPoint = new Point(0, 0), EndPoint = new Point(1, 0) };
            corps.GradientStops.Add(new GradientStop(Darken(c), 0));
            corps.GradientStops.Add(new GradientStop(Lighten(c), 0.3));
            corps.GradientStops.Add(new GradientStop(c, 0.62));
            corps.GradientStops.Add(new GradientStop(Darken(c), 1));
            corps.Freeze();

            g.Children.Add(new Path { Fill = corps, Stroke = Ink, StrokeThickness = 5, StrokeLineJoin = PenLineJoin.Round, Data = Geometry.Parse("M 62,16 L 178,16 L 216,240 L 24,240 Z") });
            // Bandes dorées (haut et bas) et une étoile au milieu.
            g.Children.Add(new Path { Fill = GoldB, Stroke = Ink, StrokeThickness = 3, Data = Geometry.Parse("M 59,36 L 181,36 L 185,60 L 55,60 Z") });
            g.Children.Add(new Path { Fill = GoldB, Stroke = Ink, StrokeThickness = 3, Data = Geometry.Parse("M 32,196 L 208,196 L 212,218 L 28,218 Z") });
            g.Children.Add(new Path { Fill = Brushes.White, Stroke = Ink, StrokeThickness = 3, StrokeLineJoin = PenLineJoin.Round, Data = Geometry.Parse("M 120,98 L 128,118 L 150,119 L 133,132 L 139,153 L 120,141 L 101,153 L 107,132 L 90,119 L 112,118 Z") });
            // Reflet.
            g.Children.Add(new Path { Fill = new SolidColorBrush(Color.FromArgb(0x55, 0xFF, 0xFF, 0xFF)), Data = Geometry.Parse("M 78,70 L 92,70 L 74,186 L 58,186 Z") });
            // Dessus arrondi (fond fermé du gobelet) et rebord d'ouverture en bas.
            g.Children.Add(Ell(120, 16, 58, 12, new SolidColorBrush(Lighten(c)), Ink, 4));
            g.Children.Add(Ell(120, 240, 98, 18, new SolidColorBrush(Darken(c)), Ink, 5));
            return g;
        }

        /// <summary>La table du magicien : un plateau de velours et sa jupe à franges dorées.</summary>
        private static Canvas Table()
        {
            var t = new Canvas { Width = W, Height = H, IsHitTestVisible = false };
            var dessus = new LinearGradientBrush(Color.FromRgb(0xE8, 0x5A, 0x6A), Color.FromRgb(0xC8, 0x34, 0x4A), 90);
            var jupe = new LinearGradientBrush(Color.FromRgb(0xB8, 0x2A, 0x40), Color.FromRgb(0x86, 0x16, 0x2C), 90);
            t.Children.Add(new Path { Fill = new SolidColorBrush(Color.FromArgb(0x40, 0x10, 0x08, 0x20)), Data = Geometry.Parse("M 30,420 L 1270,420 L 1300,560 L 0,560 Z") });
            t.Children.Add(new Path { Fill = dessus, Stroke = Ink, StrokeThickness = 5, StrokeLineJoin = PenLineJoin.Round, Data = Geometry.Parse("M 70,396 L 1230,396 L 1282,468 L 18,468 Z") });
            t.Children.Add(new Path { Fill = jupe, Stroke = Ink, StrokeThickness = 5, Data = Geometry.Parse("M 18,468 L 1282,468 L 1282,540 L 18,540 Z") });
            for (int i = 1; i < 12; i++)
            {
                double x = 18 + i * 1264.0 / 12;
                t.Children.Add(new Path { Stroke = new SolidColorBrush(Color.FromArgb(0x40, 0x50, 0x08, 0x18)), StrokeThickness = 6, Data = Geometry.Parse(FormattableString.Invariant($"M {x},474 L {x},536")) });
            }
            t.Children.Add(new Path { Stroke = GoldB, StrokeThickness = 8, Data = Geometry.Parse("M 18,470 L 1282,470") });
            // Franges : de petits festons dorés tout le long.
            var sb = new System.Text.StringBuilder("M 18,538 ");
            for (int i = 0; i < 32; i++)
            {
                double x0 = 18 + i * 1264.0 / 32, x1 = x0 + 1264.0 / 32;
                sb.Append(FormattableString.Invariant($"Q {(x0 + x1) / 2},{562} {x1},538 "));
            }
            sb.Append("Z");
            t.Children.Add(new Path { Fill = GoldB, Stroke = Ink, StrokeThickness = 3, StrokeLineJoin = PenLineJoin.Round, Data = Geometry.Parse(sb.ToString()) });
            return t;
        }

        private static Path Ell(double cx, double cy, double rx, double ry, Brush fill, Brush stroke, double sw)
            => new Path { Fill = fill, Stroke = stroke, StrokeThickness = sw, Data = new EllipseGeometry(new Point(cx, cy), rx, ry) };

        private static Color Lighten(Color c) => Color.FromRgb(
            (byte)(c.R + (255 - c.R) * 0.45), (byte)(c.G + (255 - c.G) * 0.45), (byte)(c.B + (255 - c.B) * 0.45));

        private static Color Darken(Color c) => Color.FromRgb((byte)(c.R * 0.68), (byte)(c.G * 0.68), (byte)(c.B * 0.68));

        protected override void NewRound()
        {
            Locked = false;
            _phase = Phase.Show;
            Question.Text = "Regarde bien la balle !";
            SetConsigne(null, () => _phase == Phase.Guess
                ? "Où est la balle ? Regarde le bon gobelet !"
                : "Regarde bien où est la balle !");

            _canvas = new Canvas { Width = W, Height = H };

            // La table, puis la balle (dessinée sous les gobelets).
            _canvas.Children.Add(Table());
            var boule = new RadialGradientBrush(Color.FromRgb(0xFF, 0xF3, 0x9A), Color.FromRgb(0xF2, 0xA0, 0x10))
            {
                GradientOrigin = new Point(0.34, 0.3),
                Center = new Point(0.42, 0.38),
                RadiusX = 0.7,
                RadiusY = 0.7,
            };
            boule.Freeze();
            _ball = new Ellipse
            {
                Width = 90,
                Height = 90,
                Fill = boule,
                Stroke = Ink,
                StrokeThickness = 5,
            };
            _ballCup = GameKit.RandInt(3);
            Canvas.SetTop(_ball, BallY);
            _canvas.Children.Add(_ball);

            // Les trois gobelets, TOUS IDENTIQUES (même couleur) : impossible de
            // suivre la couleur, il faut suivre le mouvement. Levés au départ.
            var cupColor = CupColors[GameKit.RandInt(CupColors.Length)];
            _cups = new Button[3];
            _cupSlot = new int[3];
            for (int i = 0; i < 3; i++)
            {
                _cupSlot[i] = i;
                var btn = new Button
                {
                    Style = (Style)Application.Current.Resources["BalloonButton"],
                    Width = CupW,
                    Height = CupH,
                    Content = CupVisual(cupColor),
                };
                int cup = i;
                btn.Click += (s, e) => Guess(cup);
                Canvas.SetLeft(btn, SlotX[i]);
                Canvas.SetTop(btn, UpY);
                _canvas.Children.Add(btn);
                _cups[i] = btn;
            }
            PlaceBall();

            SetBody(_canvas);
            Schedule(350, () => Speak("Regarde bien où est la balle !"));

            // 1) On laisse regarder, 2) les gobelets descendent EN RECOUVRANT la
            // balle (elle disparaît progressivement, cachée par le gobelet), 3) mélange.
            Schedule(2600, () =>
            {
                foreach (var c in _cups) AnimateTop(c, DownY);
                Schedule(800, () =>
                {
                    _ball.Visibility = Visibility.Hidden; // désormais totalement recouverte
                    _phase = Phase.Shuffle;
                    Question.Text = "Les gobelets se mélangent…";
                    _swapsLeft = 5;
                    DoNextSwap();
                });
            });
        }

        private void PlaceBall()
        {
            Canvas.SetLeft(_ball, SlotX[_cupSlot[_ballCup]] + (CupW - _ball.Width) / 2);
        }

        private void DoNextSwap()
        {
            if (_swapsLeft-- <= 0)
            {
                _phase = Phase.Guess;
                Question.Text = "Où est la balle ?";
                Speak("Où est la balle ?");
                return;
            }

            // Échange deux gobelets au hasard.
            int a = GameKit.RandInt(3);
            int b;
            do { b = GameKit.RandInt(3); } while (b == a);
            int sa = _cupSlot[a], sb = _cupSlot[b];
            _cupSlot[a] = sb;
            _cupSlot[b] = sa;
            AnimateLeft(_cups[a], SlotX[sb]);
            AnimateLeft(_cups[b], SlotX[sa]);

            Schedule(640, DoNextSwap);
        }

        private void Guess(int cup)
        {
            if (_phase != Phase.Guess || Locked) return;

            AnimateTop(_cups[cup], UpY);
            if (cup == _ballCup)
            {
                _phase = Phase.Done;
                Locked = true;
                PlaceBall();
                _ball.Visibility = Visibility.Visible;
                GameKit.Success();
                Celebrate();
                Speak("Bravo ! Tu as trouvé la balle !");
                ScheduleNext(2800);
            }
            else
            {
                GameKit.Wrong();
                Speak("Non, pas là ! Essaie encore !");
                Schedule(900, () => { if (_phase == Phase.Guess) AnimateTop(_cups[cup], DownY); });
            }
        }

        private static void AnimateLeft(UIElement el, double to)
        {
            var from = Canvas.GetLeft(el);
            el.BeginAnimation(Canvas.LeftProperty,
                new DoubleAnimation(from, to, TimeSpan.FromMilliseconds(520))
                { EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseInOut } });
        }

        private static void AnimateTop(UIElement el, double to)
        {
            var from = Canvas.GetTop(el);
            el.BeginAnimation(Canvas.TopProperty,
                new DoubleAnimation(from, to, TimeSpan.FromMilliseconds(420))
                { EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseInOut } });
        }
    }
}

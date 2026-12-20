using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>Puzzle : sur un plateau en bois, une image à laquelle il manque un
    /// morceau (un creux en pointillés) ; l'enfant choisit la bonne pièce parmi
    /// trois. Les images sont rendues deux fois plus fines que leur taille à
    /// l'écran : les pièces restent nettes une fois agrandies.</summary>
    public sealed class PuzzleGame : GameControl
    {
        private const int Size = 400, Half = 200, K = 2;   // taille (DIP) et finesse du rendu

        private static readonly Color[] Bgs =
        {
            Color.FromRgb(0xC9, 0xE7, 0xFF), Color.FromRgb(0xFF, 0xE6, 0xB3), Color.FromRgb(0xE2, 0xD6, 0xFF),
            Color.FromRgb(0xC9, 0xF5, 0xD8), Color.FromRgb(0xFF, 0xD3, 0xE2),
        };

        public PuzzleGame(Action celebrate) : base(celebrate) { }

        private static RenderTargetBitmap RenderItem(CartoonItem item, Color bg)
        {
            var root = new Grid { Width = Size, Height = Size };
            root.Children.Add(new Border { Background = new RadialGradientBrush(Melange(bg, Colors.White, 0.55), bg) });
            root.Children.Add(new Viewbox { Child = item.Build(), Margin = new Thickness(Size * 0.09) });
            root.Measure(new Size(Size, Size));
            root.Arrange(new Rect(0, 0, Size, Size));
            var rtb = new RenderTargetBitmap(Size * K, Size * K, 96 * K, 96 * K, PixelFormats.Pbgra32);
            rtb.Render(root);
            rtb.Freeze();
            return rtb;
        }

        private static Color Melange(Color a, Color b, double t)
            => Color.FromRgb((byte)(a.R + (b.R - a.R) * t), (byte)(a.G + (b.G - a.G) * t), (byte)(a.B + (b.B - a.B) * t));

        // Un quart de l'image, en pixels du bitmap.
        private static Int32Rect QuadRect(int idx) => new Int32Rect((idx % 2) * Half * K, (idx / 2) * Half * K, Half * K, Half * K);

        private static UIElement Piece(ImageSource src) => new Border
        {
            CornerRadius = new CornerRadius(10),
            ClipToBounds = true,
            Child = new Image { Source = src, Stretch = Stretch.Fill },
        };

        protected override void NewRound()
        {
            Locked = false;
            var target = GameKit.Rand(CartoonArt.Items);
            var bg = Bgs[GameKit.RandInt(Bgs.Length)];
            var img = RenderItem(target, bg);
            int missing = GameKit.RandInt(4);
            Question.Text = "Complète l'image !";
            SetConsigne(null, () => "Il manque un morceau. Quelle pièce va dans le trou ?");

            // Le plateau en bois : 4 cases, dont un creux (la pièce manquante).
            var board = new UniformGrid { Columns = 2, Width = Size, Height = Size };
            Border missingCell = null;
            ImageSource correctSrc = new CroppedBitmap(img, QuadRect(missing));
            for (int idx = 0; idx < 4; idx++)
            {
                var cell = new Border { Margin = new Thickness(3) };
                if (idx == missing)
                {
                    missingCell = cell;
                    cell.CornerRadius = new CornerRadius(12);
                    cell.Background = new SolidColorBrush(Color.FromRgb(0xE6, 0xCC, 0xA4));
                    cell.Child = new Rectangle
                    {
                        Margin = new Thickness(10),
                        RadiusX = 10,
                        RadiusY = 10,
                        Stroke = new SolidColorBrush(Color.FromRgb(0xB0, 0x80, 0x4C)),
                        StrokeThickness = 4,
                        StrokeDashArray = new DoubleCollection { 2.5, 2 },
                    };
                }
                else
                {
                    cell.Child = Piece(new CroppedBitmap(img, QuadRect(idx)));
                }
                board.Children.Add(cell);
            }
            var bois = new LinearGradientBrush(Color.FromRgb(0xD8, 0x9C, 0x62), Color.FromRgb(0xA8, 0x6A, 0x38), 90);
            bois.Freeze();
            var plateau = new Grid
            {
                Margin = new Thickness(0, 112, 0, 24),   // sous le bandeau (Menu, 🔊, étoiles)
                Children =
                {
                    new Border { CornerRadius = new CornerRadius(30), Background = new SolidColorBrush(Color.FromArgb(0x30, 0x2A, 0x1C, 0x4E)), RenderTransform = new TranslateTransform(0, 10) },
                    new Border
                    {
                        CornerRadius = new CornerRadius(30),
                        Background = bois,
                        Padding = new Thickness(16),
                        Child = new Border
                        {
                            CornerRadius = new CornerRadius(16),
                            Background = new SolidColorBrush(Color.FromRgb(0xF3, 0xE2, 0xC6)),
                            Padding = new Thickness(4),
                            Child = board,
                        },
                    },
                },
            };

            // Trois pièces candidates (même emplacement, images différentes).
            var others = GameKit.Shuffle(CartoonArt.Items.Where(i => i != target)).Take(2).ToList();
            var opts = new List<(ImageSource Src, bool Ok)> { (correctSrc, true) };
            foreach (var o in others)
                opts.Add((new CroppedBitmap(RenderItem(o, bg), QuadRect(missing)), false));
            opts = GameKit.Shuffle(opts);

            var row = Row();
            Button bon = null;
            foreach (var opt in opts)
            {
                var btn = CarteKit.Carte(Piece(opt.Src), 206, 206, null, 24, 12);
                bool ok = opt.Ok;
                btn.Click += (s, e) => Answer(ok, btn, missingCell, correctSrc);
                if (ok) bon = btn;
                row.Children.Add(btn);
            }

            SetBody(plateau, row);
            if (bon != null) ArmHint(bon, () => "Regarde le trou dans l'image. Quelle pièce va dedans ?");
            Schedule(350, () => Speak("Complète l'image !"));
        }

        private void Answer(bool ok, Button btn, Border missingCell, ImageSource correctSrc)
        {
            if (Locked) return;
            if (ok)
            {
                Locked = true;
                DisarmHint();
                CarteKit.Marquer(btn, CarteKit.Vert);
                missingCell.Background = null;
                var piece = (FrameworkElement)Piece(correctSrc);
                missingCell.Child = piece;
                CarteKit.Pop(piece);
                GameKit.Success();
                Celebrate();
                Speak($"Bravo ! {GameKit.Praise()}");
                ScheduleNext(2800);
            }
            else
            {
                GameKit.Wrong();
                Shake(btn);
                CarteKit.Eteindre(btn);
                Speak(GameKit.Encourage());
            }
        }
    }
}

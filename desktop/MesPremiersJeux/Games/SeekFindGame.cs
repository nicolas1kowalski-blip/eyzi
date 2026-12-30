using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Shapes;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// Cherche et trouve : dans le jardin, plusieurs personnages sont posés dans
    /// l'herbe, chacun sur sa petite ombre ; l'enfant doit trouver celui qui est
    /// demandé (« Où est le chat ? »). Ceux du fond sont un peu plus petits.
    /// </summary>
    public sealed class SeekFindGame : GameControl
    {
        private const double SceneW = 1300, SceneH = 640;

        public SeekFindGame(Action celebrate) : base(celebrate) { }

        private static Button Personnage(CartoonItem it, double taille)
        {
            var g = new Grid { Width = taille, Height = taille + 16 };
            // L'ombre au sol, sous les pieds.
            g.Children.Add(new Ellipse
            {
                Width = taille * 0.66,
                Height = taille * 0.13,
                VerticalAlignment = VerticalAlignment.Bottom,
                Fill = new SolidColorBrush(Color.FromArgb(0x3A, 0x2A, 0x4A, 0x20)),
                IsHitTestVisible = false,
            });
            g.Children.Add(new Viewbox
            {
                Child = it.Build(),
                Width = taille,
                Height = taille,
                VerticalAlignment = VerticalAlignment.Top,
            });
            return new Button
            {
                Style = (Style)Application.Current.Resources["BalloonButton"],
                Width = taille,
                Height = taille + 16,
                Content = g,
            };
        }

        protected override void NewRound()
        {
            Locked = false;
            var items = GameKit.Shuffle(CartoonArt.Items).Take(6).ToList();
            var target = GameKit.Rand(items);
            Question.Text = $"Où est {target.Fr} ?";
            // Consigne sans lecture : on MONTRE qui chercher, en grand + 🔊.
            SetConsigne(new Viewbox { Child = target.Build(), Width = 140, Height = 140 },
                () => $"Où est {target.Fr} ? Cherche le pareil !");

            var canvas = new Canvas { Width = SceneW, Height = SceneH };

            // Deux rangées de trois dans l'herbe : le fond (un peu plus petits),
            // puis le devant ; un peu de hasard, jamais de chevauchement.
            var cells = new List<(double X, double Y, double Taille)>();
            for (int c = 0; c < 3; c++) cells.Add((c * (SceneW / 3), 104 + GameKit.RandInt(40), 170));
            for (int c = 0; c < 3; c++) cells.Add((c * (SceneW / 3), 384 + GameKit.RandInt(30), 205));
            cells = GameKit.Shuffle(cells);

            for (int i = 0; i < items.Count; i++)
            {
                var it = items[i];
                var (cx, y, taille) = cells[i];
                double cw = SceneW / 3;
                int libre = (int)(cw - taille - 60);
                if (cx > SceneW / 2 && y > SceneH / 2) libre = Math.Min(libre, 92);      // devant, à droite : jamais sous le petit « Parler »
                double x = cx + 30 + GameKit.RandInt(libre);

                var btn = Personnage(it, taille);
                var chosen = it;
                btn.Click += (s, e) => Answer(chosen, target, btn);
                Canvas.SetLeft(btn, x);
                Canvas.SetTop(btn, y);
                canvas.Children.Add(btn);
            }

            SetBody(canvas);
            Schedule(350, () => Speak($"Où est {target.Fr} ? Cherche bien !"));
        }

        private void Answer(CartoonItem chosen, CartoonItem target, Button btn)
        {
            if (Locked) return;
            if (chosen.Name == target.Name)
            {
                Locked = true;
                Highlight(btn);
                GameKit.Success();
                Celebrate();
                Speak($"Bravo ! Tu as trouvé {target.Fr} !");
                ScheduleNext(2600);
            }
            else
            {
                GameKit.Wrong();
                Shake(btn);
                Speak($"Non, ça c'est {chosen.Fr}. Cherche {target.Fr} !");
            }
        }
    }
}

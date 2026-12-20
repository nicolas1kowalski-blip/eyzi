using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// Les familles : six cartes sur la table ; trouver toutes celles d'une même
    /// famille (les animaux, le ciel, les contes). Chaque carte trouvée prend un
    /// bord vert et une coche. Les cartes qui pourraient prêter à confusion
    /// (l'oiseau « dans le ciel », l'étoile « des contes »…) ne sont jamais
    /// proposées à côté de la famille qui les rendrait ambiguës.
    /// Cartes plates (plus de 3D) : bien plus légères pour la tablette.
    /// </summary>
    public sealed class FamiliesGame : GameControl
    {
        private sealed class Famille
        {
            public string Cat, Trouve, Bravo;
            public string[] Jamais;   // ni dans la famille, ni proposées à côté
        }

        private static readonly Famille[] Familles =
        {
            new Famille { Cat = "les animaux", Trouve = "Trouve tous les animaux !", Bravo = "Tu as trouvé tous les animaux !", Jamais = new string[0] },
            new Famille { Cat = "le ciel", Trouve = "Trouve tout ce qui est dans le ciel !", Bravo = "Tu as trouvé tout ce qui est dans le ciel !", Jamais = new[] { "oiseau", "papillon" } },
            new Famille { Cat = "les contes", Trouve = "Trouve tout ce qui vient des contes de fées !", Bravo = "Tu as trouvé tout ce qui vient des contes !", Jamais = new[] { "etoile", "arcenciel", "coeur" } },
        };

        private int _need;
        private readonly HashSet<Button> _found = new HashSet<Button>();

        public FamiliesGame(Action celebrate) : base(celebrate) { }

        protected override void NewRound()
        {
            Locked = false;
            _found.Clear();

            var fam = GameKit.Rand(Familles.Where(f => CartoonArt.Items.Count(i => i.Cat == f.Cat) >= 3).ToList());
            var targetPool = CartoonArt.Items.Where(i => i.Cat == fam.Cat).ToList();
            var others = CartoonArt.Items.Where(i => i.Cat != fam.Cat && !fam.Jamais.Contains(i.Name)).ToList();

            var targetItems = GameKit.Shuffle(targetPool).Take(3).ToList();
            var distractors = GameKit.Shuffle(others).Take(3).ToList();
            _need = targetItems.Count;

            var items = GameKit.Shuffle(
                targetItems.Select(it => (item: it, isTarget: true))
                    .Concat(distractors.Select(it => (item: it, isTarget: false))));

            Question.Text = fam.Trouve;
            SetConsigne(null, () => fam.Trouve + " Il y en a trois à trouver.");

            var grid = new UniformGrid { Columns = 3, Margin = new Thickness(0, 64, 0, 0) }; // 2 rangées de 3, sous le bandeau
            foreach (var entry in items)
            {
                var coche = CarteKit.Coche(70);
                coche.HorizontalAlignment = HorizontalAlignment.Right;
                coche.VerticalAlignment = VerticalAlignment.Top;
                coche.Margin = new Thickness(0, -30, -30, 0);
                coche.Visibility = Visibility.Collapsed;

                var dessin = new Viewbox { Child = entry.item.Build(), Width = 236, Height = 236 };
                var btn = CarteKit.Carte(new Grid { Children = { dessin, coche } }, 300, 300);
                bool isTarget = entry.isTarget;
                btn.Click += (s, e) => Pick(btn, isTarget, fam, coche);
                grid.Children.Add(btn);
            }

            SetBody(grid);
            Schedule(350, () => Speak(fam.Trouve));
        }

        private void Pick(Button btn, bool isTarget, Famille fam, FrameworkElement coche)
        {
            if (Locked || _found.Contains(btn)) return;
            if (isTarget)
            {
                GameKit.Success();
                _found.Add(btn);
                CarteKit.Marquer(btn, CarteKit.Vert);
                coche.Visibility = Visibility.Visible;
                CarteKit.Pop(coche);
                if (_found.Count >= _need)
                {
                    Locked = true;
                    Celebrate();
                    Speak("Bravo ! " + fam.Bravo);
                    ScheduleNext(3000);
                }
                else
                {
                    Speak(GameKit.Praise() + (_need - _found.Count == 1 ? " Encore une !" : " Encore deux !"));
                }
            }
            else
            {
                GameKit.Wrong();
                Shake(btn);
                Speak(GameKit.Encourage());
            }
        }
    }
}

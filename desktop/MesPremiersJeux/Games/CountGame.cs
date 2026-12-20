using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Data;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// Compter, dans le pré : des dessins sont posés dans l'herbe, chacun sur son
    /// ombre. QUAND L'ENFANT EN REGARDE UN, il fait un petit saut, une pastille
    /// porte son numéro et la voix compte (« un », « deux »…) : on compte avec les
    /// yeux, comme on compte avec le doigt. En bas, des cartes avec le chiffre ET
    /// autant de points (on peut aussi comparer les quantités).
    /// Rien ne bouge tout seul : seul le dessin regardé saute.
    /// </summary>
    public sealed class CountGame : GameControl
    {
        private static readonly Dictionary<int, Color> Teinte = new Dictionary<int, Color>
        {
            { 1, Color.FromRgb(0xF2, 0xA6, 0x3A) }, { 2, Color.FromRgb(0x3F, 0xB5, 0x9C) }, { 3, Color.FromRgb(0xF0, 0x6A, 0x8C) },
            { 4, Color.FromRgb(0x8E, 0x7C, 0xF0) }, { 5, Color.FromRgb(0xE8, 0xB4, 0x1C) }, { 6, Color.FromRgb(0x4F, 0x9F, 0xE8) },
            { 7, Color.FromRgb(0x6C, 0xC0, 0x4A) }, { 8, Color.FromRgb(0xE8, 0x7A, 0x3A) }, { 9, Color.FromRgb(0xB0, 0x6A, 0xE0) },
            { 10, Color.FromRgb(0xE0, 0x50, 0x60) },
        };
        private static readonly Color Ink = Color.FromRgb(0x2A, 0x1C, 0x4E);

        // Ce qu'on compte : des animaux et de jolies choses (pas de château ni de princesse).
        private static readonly string[] ACompter =
            { "chat", "cochon", "chien", "lapin", "oiseau", "poisson", "papillon", "etoile", "coeur", "fleur", "soleil", "nuage", "couronne" };

        private int _compte;
        private readonly List<FrameworkElement> _dessins = new List<FrameworkElement>();
        private readonly List<Action> _compter = new List<Action>();
        private int _regardIdx = -1;
        private static readonly string[] Words = { "zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix" };

        public CountGame(Action celebrate) : base(celebrate) { }

        protected override void NewRound()
        {
            Locked = false;
            _compte = 0;
            _dessins.Clear();
            _compter.Clear();
            _regardIdx = -1;
            int n = GameKit.NextNumber("compter", 1, Level.MaxNumber);
            // Trois choix voisins (dont la bonne réponse), dans l'ordre 1 → 5.
            var options = Level.Pick(Enumerable.Range(1, Level.MaxNumber).ToList(), n).OrderBy(v => v).ToList();
            string ask = "Combien ? " + string.Join("... ", options.Select(v => Words[v])) + " ?";
            Question.Text = "Combien ?";
            SetConsigne(null, () => "Regarde chaque dessin pour les compter. " + ask);

            string nom = GameKit.Rand(ACompter);   // tiré UNE fois (dans le filtre, il était retiré à chaque dessin : parfois aucun ne correspondait)
            var item = CartoonArt.Items.First(i => i.Name == nom);

            // Le pré : une rangée (jusqu'à 5), ou deux rangées de 5 au plus.
            int parRang = n <= 5 ? n : (n + 1) / 2;
            double taille = n <= 5 ? 190 : 150;
            var pre = new StackPanel { Margin = new Thickness(0, 64, 0, 10) };   // sous le bandeau
            StackPanel rang = null;
            for (int i = 0; i < n; i++)
            {
                if (i % parRang == 0)
                {
                    rang = Row();
                    rang.Margin = new Thickness(i == 0 ? 0 : 60, 0, 0, 4);   // le 2e rang un peu décalé
                    pre.Children.Add(rang);
                }
                rang.Children.Add(Dessin(item, taille));
            }

            var row = Row();
            Button bon = null;
            foreach (var num in options)
            {
                var btn = CarteKit.Carte(Chiffre(num), 196, 236, Teinte[num], 30, 10);
                int chosen = num;
                btn.Click += (s, e) => Answer(chosen, n, btn);
                if (num == n) bon = btn;
                row.Children.Add(btn);
            }

            SetBody(pre, row);
            // Le REGARD posé sur un dessin (sans clic) le compte, après un court instant.
            SetGazePads(_dessins, i =>
            {
                _regardIdx = i;
                if (i < 0) return;
                Schedule(320, () => { if (_regardIdx == i) _compter[i](); });
            });
            if (bon != null) ArmHint(bon, () => "Compte les dessins avec tes yeux, un par un !");
            Schedule(350, () => Speak(ask));
        }

        /// <summary>Un dessin à compter : son ombre, le dessin, et sa pastille-numéro
        /// (cachée tant qu'on ne l'a pas regardé).</summary>
        private FrameworkElement Dessin(CartoonItem item, double taille)
        {
            var g = new Grid { Width = taille + 24, Height = taille + 70, Background = Brushes.Transparent };
            g.Children.Add(new Ellipse
            {
                Width = taille * 0.62,
                Height = taille * 0.13,
                VerticalAlignment = VerticalAlignment.Bottom,
                Margin = new Thickness(0, 0, 0, 44),
                Fill = new SolidColorBrush(Color.FromArgb(0x38, 0x2A, 0x4A, 0x20)),
            });
            var saut = new TranslateTransform();
            var dessin = new Viewbox
            {
                Child = item.Build(),
                Width = taille,
                Height = taille,
                VerticalAlignment = VerticalAlignment.Top,
                Margin = new Thickness(0, 6, 0, 0),
                RenderTransform = saut,
            };
            g.Children.Add(dessin);
            var pastille = new Grid { Width = 50, Height = 50, VerticalAlignment = VerticalAlignment.Bottom, Visibility = Visibility.Hidden };
            pastille.Children.Add(new Ellipse { Fill = new SolidColorBrush(Color.FromRgb(0xFF, 0xC9, 0x3D)), Stroke = new SolidColorBrush(Ink), StrokeThickness = 4 });
            var num = new TextBlock { FontSize = 28, FontWeight = FontWeights.Bold, Foreground = new SolidColorBrush(Ink), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            pastille.Children.Add(num);
            g.Children.Add(pastille);

            // Regardé un court instant (pas seulement survolé) : il saute et on le compte.
            Action compter = () =>
            {
                if (Locked || pastille.Visibility == Visibility.Visible) return;
                _compte++;
                num.Text = _compte.ToString();
                pastille.Visibility = Visibility.Visible;
                CarteKit.Pop(pastille);
                var a = new DoubleAnimation(0, -26, TimeSpan.FromMilliseconds(170)) { AutoReverse = true, EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut } };
                saut.BeginAnimation(TranslateTransform.YProperty, a);
                if (_compte <= 10) Speak(Words[_compte]);
            };
            _dessins.Add(g);
            _compter.Add(compter);
            // La souris (ou le doigt) passe par le même chemin que le regard.
            g.MouseEnter += (s, e) => Schedule(320, () => { if (g.IsMouseOver) compter(); });
            return g;
        }

        /// <summary>La carte d'un nombre : le chiffre, et autant de points dessous.</summary>
        private static UIElement Chiffre(int num)
        {
            var pile = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            pile.Children.Add(new TextBlock
            {
                Text = num.ToString(),
                FontSize = 104,
                FontWeight = FontWeights.Bold,
                Foreground = new SolidColorBrush(Ink),
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, -14, 0, -6),
            });
            // Les points : par rangées de 5 au plus.
            var c = Teinte[num];
            for (int r = 0; r * 5 < num; r++)
            {
                var ligne = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 3, 0, 0) };
                for (int k = r * 5; k < Math.Min(num, r * 5 + 5); k++)
                    ligne.Children.Add(new Ellipse { Width = 24, Height = 24, Margin = new Thickness(3, 0, 3, 0), Fill = new SolidColorBrush(c), Stroke = new SolidColorBrush(Ink), StrokeThickness = 2.5 });
                pile.Children.Add(ligne);
            }
            return pile;
        }

        private void Answer(int num, int n, Button btn)
        {
            if (Locked) return;
            if (num == n)
            {
                Locked = true;
                DisarmHint();
                CarteKit.Marquer(btn, CarteKit.Vert);
                GameKit.Success();
                Celebrate();
                Speak($"{GameKit.Praise()} Il y en a {Words[n]} !");
                ScheduleNext(2400);
            }
            else
            {
                GameKit.Wrong();
                Shake(btn);
                Speak("Non, pas " + Words[num] + ". Compte-les avec tes yeux, un par un !");
            }
        }
    }
}

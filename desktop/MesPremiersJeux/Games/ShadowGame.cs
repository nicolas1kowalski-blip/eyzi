using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// LES OMBRES : au petit théâtre d'ombres, une ombre nette se pose sur l'écran
    /// lumineux ; quel dessin la fait ? Quand on a trouvé, le dessin en couleurs
    /// prend la place de l'ombre.
    /// </summary>
    public sealed class ShadowGame : GameControl
    {
        private const double Scene = 330;

        public ShadowGame(Action celebrate) : base(celebrate) { }

        private static UIElement Draw(CartoonItem item, double size)
            => new Viewbox { Child = item.Build(), Width = size, Height = size };

        // Silhouette : le dessin rendu dans un bitmap TROIS fois plus fin que sa
        // taille à l'écran (sinon l'ombre agrandie est floue), puis utilisé comme
        // masque d'opacité sur un aplat d'encre.
        private static UIElement Silhouette(CartoonItem item, double size)
        {
            const double k = 3;
            var host = new Viewbox { Child = item.Build(), Width = size, Height = size };
            host.Measure(new Size(size, size));
            host.Arrange(new Rect(0, 0, size, size));
            int px = Math.Max(1, (int)(size * k));
            var rtb = new RenderTargetBitmap(px, px, 96 * k, 96 * k, PixelFormats.Pbgra32);
            rtb.Render(host);
            rtb.Freeze();
            return new Rectangle
            {
                Width = size,
                Height = size,
                Fill = new SolidColorBrush(Color.FromRgb(0x2A, 0x22, 0x40)),
                OpacityMask = new ImageBrush(rtb) { Stretch = Stretch.Uniform },
            };
        }

        /// <summary>L'écran du théâtre : une toile éclairée dans un cadre de bois.</summary>
        private static FrameworkElement Ecran(UIElement contenu)
        {
            var toile = new RadialGradientBrush(Color.FromRgb(0xFF, 0xF8, 0xE2), Color.FromRgb(0xFF, 0xDF, 0xA6))
            {
                GradientOrigin = new Point(0.5, 0.42),
                Center = new Point(0.5, 0.45),
                RadiusX = 0.75,
                RadiusY = 0.75,
            };
            toile.Freeze();
            var bois = new LinearGradientBrush(Color.FromRgb(0xB8, 0x78, 0x44), Color.FromRgb(0x7E, 0x48, 0x24), 90);
            bois.Freeze();
            var cadre = new Border
            {
                Width = Scene + 120,
                Height = Scene + 70,
                CornerRadius = new CornerRadius(26),
                Background = toile,
                BorderBrush = bois,
                BorderThickness = new Thickness(16),
                Child = contenu,
            };
            // Les deux petits pieds de l'écran, et son ombre plate.
            var pieds = new Grid { Width = Scene + 60, Height = 30, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(0, 0, 0, -24) };
            pieds.Children.Add(new Border { Width = 26, Height = 30, HorizontalAlignment = HorizontalAlignment.Left, CornerRadius = new CornerRadius(0, 0, 8, 8), Background = bois });
            pieds.Children.Add(new Border { Width = 26, Height = 30, HorizontalAlignment = HorizontalAlignment.Right, CornerRadius = new CornerRadius(0, 0, 8, 8), Background = bois });
            var ombre = new Border
            {
                CornerRadius = new CornerRadius(26),
                Background = new SolidColorBrush(Color.FromArgb(0x55, 0x10, 0x0A, 0x20)),
                RenderTransform = new TranslateTransform(0, 10),
            };
            return new Grid { Margin = new Thickness(0, 112, 0, 40), Children = { ombre, pieds, cadre } };   // sous le bandeau
        }

        protected override void NewRound()
        {
            Locked = false;
            var target = GameKit.Rand(CartoonArt.Items);
            var options = Level.Pick(CartoonArt.Items, target);
            Question.Text = "Quel dessin fait cette ombre ?";
            // L'ombre est le modèle, déjà en grand : on ajoute le 🔊.
            SetConsigne(null, () => "Quel dessin fait cette ombre ? Regarde bien sa forme !");

            var silhouette = Silhouette(target, Scene);
            var colored = Draw(target, Scene);
            colored.Opacity = 0;
            var stage = Ecran(new Grid { Children = { silhouette, colored } });

            var row = Row();
            Button bon = null;
            foreach (var s in options)
            {
                var btn = CarteKit.Carte(Draw(s, 168), 212, 212);
                var chosen = s;
                btn.Click += (ev, e) => Answer(chosen, target, btn, silhouette, colored);
                if (s.Name == target.Name) bon = btn;
                row.Children.Add(btn);
            }

            SetBody(stage, row);
            if (bon != null) ArmHint(bon, () => "Regarde la forme de l'ombre. Quel dessin a la même forme ?");
            Schedule(350, () => Speak("Quel dessin fait cette ombre ?"));
        }

        private void Answer(CartoonItem s, CartoonItem target, Button btn, UIElement silhouette, UIElement colored)
        {
            if (Locked) return;
            if (s.Name == target.Name)
            {
                Locked = true;
                DisarmHint();
                CarteKit.Marquer(btn, CarteKit.Vert);
                // L'ombre s'efface, le dessin en couleurs apparaît à sa place.
                var d = TimeSpan.FromMilliseconds(450);
                silhouette.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(0, d));
                colored.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(1, d));
                GameKit.Success();
                Celebrate();
                Speak("Oui ! C'est l'ombre " + Du(target.Fr) + " !");
                ScheduleNext(2600);
            }
            else
            {
                GameKit.Wrong();
                Shake(btn);
                CarteKit.Eteindre(btn);
                Speak("Non, ce n'est pas sa forme. " + GameKit.Encourage());
            }
        }

        // « le chat » → « du chat », « la licorne » → « de la licorne », « l'étoile » → « de l'étoile ».
        private static string Du(string fr)
            => fr.StartsWith("le ") ? "du " + fr.Substring(3) : "de " + fr;
    }
}

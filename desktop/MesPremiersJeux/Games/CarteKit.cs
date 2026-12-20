using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// Les cartes « papier » des jeux J'observe et Mémoire : une carte crème à
    /// bord coloré, posée sur une ombre PLATE décalée (aucun flou : rien à
    /// recalculer, la tablette ne chauffe pas). Sous le regard, le bord devient
    /// violet et s'épaissit — le contenu ne bouge pas d'un pixel.
    /// </summary>
    public static class CarteKit
    {
        public static readonly Color Encre = Color.FromRgb(0x2A, 0x1C, 0x4E);
        public static readonly Color BordPapier = Color.FromRgb(0xD9, 0xBE, 0x94);
        public static readonly Color Regard = Color.FromRgb(0xB3, 0x88, 0xFF);
        public static readonly Color Or = Color.FromRgb(0xF2, 0xB1, 0x2E);
        public static readonly Color Vert = Color.FromRgb(0x3F, 0xB5, 0x5C);

        private const double Bord = 5, BordRegard = 8;

        /// <summary>Le fond crème des cartes.</summary>
        public static Brush Creme()
        {
            var b = new LinearGradientBrush(Color.FromRgb(0xFF, 0xFF, 0xFF), Color.FromRgb(0xFF, 0xF5, 0xE6), 90);
            b.Freeze();
            return b;
        }

        private static Border Ombre(double rayon, double decalage) => new Border
        {
            CornerRadius = new CornerRadius(rayon),
            Background = new SolidColorBrush(Color.FromArgb(0x30, Encre.R, Encre.G, Encre.B)),
            RenderTransform = new TranslateTransform(0, decalage),
            IsHitTestVisible = false,
        };

        /// <summary>Une carte-bouton (cible de regard) de <paramref name="w"/>×<paramref name="h"/>.
        /// <see cref="Face"/> donne la carte elle-même (pour changer son bord).</summary>
        public static Button Carte(UIElement contenu, double w, double h, Color? bord = null, double rayon = 28, double marge = 14)
        {
            var couleur = bord ?? BordPapier;
            var face = new Border
            {
                CornerRadius = new CornerRadius(rayon),
                Background = Creme(),
                BorderBrush = new SolidColorBrush(couleur),
                BorderThickness = new Thickness(Bord),
                Padding = new Thickness(marge),
                Child = contenu,
            };
            var pile = new Grid { Children = { Ombre(rayon, 8), face } };
            var btn = new Button
            {
                Style = (Style)Application.Current.Resources["BalloonButton"],
                Width = w,
                Height = h,
                Margin = new Thickness(12, 8, 12, 16),
                Content = pile,
                Tag = face,
            };
            btn.MouseEnter += (s, e) =>
            {
                if (!btn.IsEnabled || Fixe(face)) return;
                face.BorderBrush = new SolidColorBrush(Regard);
                face.BorderThickness = new Thickness(BordRegard);
                face.Padding = new Thickness(marge - (BordRegard - Bord));
            };
            btn.MouseLeave += (s, e) =>
            {
                if (Fixe(face)) return;
                face.BorderBrush = new SolidColorBrush(couleur);
                face.BorderThickness = new Thickness(Bord);
                face.Padding = new Thickness(marge);
            };
            return btn;
        }

        // Une carte « fixée » (trouvée, gagnée) garde son bord : le regard ne le change plus.
        private static bool Fixe(Border face) => face.Tag as string == "fixe";

        /// <summary>La carte (Border) d'un bouton fait par <see cref="Carte"/>.</summary>
        public static Border Face(Button carte) => carte?.Tag as Border;

        /// <summary>Fixe le bord de la carte (vert = trouvée, or = la bonne).</summary>
        public static void Marquer(Button carte, Color couleur)
        {
            var face = Face(carte);
            if (face == null) return;
            var marge = face.Padding.Left + face.BorderThickness.Left - BordRegard;
            face.Tag = "fixe";
            face.BorderBrush = new SolidColorBrush(couleur);
            face.BorderThickness = new Thickness(BordRegard);
            face.Padding = new Thickness(Math.Max(0, marge));
        }

        /// <summary>Une carte fausse s'efface doucement : il reste moins de choix.</summary>
        public static void Eteindre(Button carte)
        {
            carte.IsEnabled = false;
            carte.BeginAnimation(UIElement.OpacityProperty,
                new DoubleAnimation(0.28, TimeSpan.FromMilliseconds(350)));
        }

        /// <summary>Le grand cadre du MODÈLE : bord doré épais, ombre plate, non cliquable.</summary>
        public static FrameworkElement Cadre(UIElement contenu, double rayon = 34, double marge = 22)
        {
            var face = new Border
            {
                CornerRadius = new CornerRadius(rayon),
                Background = Creme(),
                BorderBrush = new LinearGradientBrush(Color.FromRgb(0xFF, 0xCB, 0x52), Color.FromRgb(0xE0, 0x96, 0x1C), 90),
                BorderThickness = new Thickness(10),
                Padding = new Thickness(marge),
                Child = contenu,
            };
            return new Grid { Children = { Ombre(rayon, 10), face } };
        }

        /// <summary>Une pastille ✓ verte (dessinée, pas de police) à poser en coin de carte.</summary>
        public static FrameworkElement Coche(double d = 64)
        {
            var g = new Grid { Width = d, Height = d, IsHitTestVisible = false };
            g.Children.Add(new Ellipse { Fill = new SolidColorBrush(Vert), Stroke = Brushes.White, StrokeThickness = d * 0.08 });
            g.Children.Add(new Path
            {
                Data = Geometry.Parse(FormattableString.Invariant($"M {0.27 * d},{0.52 * d} L {0.44 * d},{0.69 * d} L {0.74 * d},{0.34 * d}")),
                Stroke = Brushes.White,
                StrokeThickness = d * 0.11,
                StrokeStartLineCap = PenLineCap.Round,
                StrokeEndLineCap = PenLineCap.Round,
                StrokeLineJoin = PenLineJoin.Round,
            });
            return g;
        }

        /// <summary>Petit « pop » d'apparition (déclenché par un choix, jamais tout seul).</summary>
        public static void Pop(FrameworkElement el)
        {
            el.RenderTransformOrigin = new Point(0.5, 0.5);
            var st = new ScaleTransform(0.6, 0.6);
            el.RenderTransform = st;
            var a = new DoubleAnimation(0.6, 1, TimeSpan.FromMilliseconds(320)) { EasingFunction = new BackEase { Amplitude = 0.5, EasingMode = EasingMode.EaseOut } };
            st.BeginAnimation(ScaleTransform.ScaleXProperty, a);
            st.BeginAnimation(ScaleTransform.ScaleYProperty, a);
        }
    }
}

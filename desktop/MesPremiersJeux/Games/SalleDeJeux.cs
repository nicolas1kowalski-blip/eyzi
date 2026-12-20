using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Shapes;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// L'habillage commun des JEUX DE SOCIÉTÉ (morpion, puissance 4, jeu de
    /// l'oie, petits chevaux) : la grande table en bois (decor-salle-jeux.jpg,
    /// posée par GameControl.Decors), des cartes de choix illustrées et des
    /// plateaux encadrés de bois. Les règles des jeux ne changent pas.
    /// </summary>
    public static class SalleDeJeux
    {
        private static readonly Color Encre = Color.FromRgb(0x3B, 0x2A, 0x5A);
        private static readonly Color EncreDouce = Color.FromRgb(0x6B, 0x5A, 0x8A);
        public static readonly Color Contour = Color.FromRgb(0x2A, 0x1C, 0x4E);

        /// <summary>Une grande carte de choix : un médaillon de couleur qui porte
        /// le(s) dessin(s) (emojis séparés par des espaces, dessinés en images
        /// — jamais en texte, ils ne chevauchent plus le titre), le titre et une
        /// petite ligne d'explication.</summary>
        public static Button Carte(string icones, string titre, string sous, double w, double h, Color teinte, Action choisi)
        {
            var dessins = (icones ?? "").Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
            var faire = new Func<double, FrameworkElement>[dessins.Length];
            for (int i = 0; i < dessins.Length; i++)
            {
                string d = dessins[i];
                faire[i] = taille =>
                {
                    var img = Art.ForEmoji(d, taille);
                    img.Margin = new Thickness(3, 0, 3, 0);
                    return img;
                };
            }
            return Carte(faire, titre, sous, w, h, teinte, choisi);
        }

        /// <summary>La même carte, avec des dessins fournis (chaque fabrique reçoit la taille
        /// disponible pour un dessin) — par ex. les pions 3D des petits chevaux.</summary>
        public static Button Carte(IList<Func<double, FrameworkElement>> dessins, string titre, string sous, double w, double h, Color teinte, Action choisi)
        {
            double hm = Math.Round(h * 0.52);
            double taille = Math.Min(hm - 34, (w - 70) / Math.Max(1, dessins.Count) - 6);

            var rang = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            foreach (var faire in dessins)
            {
                var img = faire(taille);
                img.IsHitTestVisible = false;
                rang.Children.Add(img);
            }
            var medaillon = new Border
            {
                Height = hm,
                Margin = new Thickness(6, 6, 6, 0),
                CornerRadius = new CornerRadius(24),
                Background = new LinearGradientBrush(Melange(teinte, Colors.White, 0.72), Melange(teinte, Colors.White, 0.35), 90),
                BorderBrush = new SolidColorBrush(Melange(teinte, Contour, 0.25)),
                BorderThickness = new Thickness(3),
                Child = rang,
            };

            var pile = new StackPanel { Width = w - 40 };
            pile.Children.Add(medaillon);
            pile.Children.Add(new TextBlock
            {
                Text = titre,
                FontSize = h > 260 ? 34 : 29,
                FontWeight = FontWeights.Bold,
                Foreground = new SolidColorBrush(Encre),
                HorizontalAlignment = HorizontalAlignment.Center,
                TextAlignment = TextAlignment.Center,
                Margin = new Thickness(0, 12, 0, 0),
            });
            if (!string.IsNullOrEmpty(sous))
                pile.Children.Add(new TextBlock
                {
                    Text = sous,
                    FontSize = 19,
                    Foreground = new SolidColorBrush(EncreDouce),
                    HorizontalAlignment = HorizontalAlignment.Center,
                    TextAlignment = TextAlignment.Center,
                    TextWrapping = TextWrapping.Wrap,
                    Margin = new Thickness(6, 2, 6, 0),
                });

            var btn = new Button
            {
                Style = (Style)Application.Current.Resources["AnswerButton"],
                Width = w,
                Height = h,
                Content = pile,
            };
            btn.Click += (s, e) => choisi();
            return btn;
        }

        /// <summary>Pose la carte sur le canevas.</summary>
        public static Button Poser(Canvas c, Button carte, double x, double y)
        {
            Canvas.SetLeft(carte, x);
            Canvas.SetTop(carte, y);
            c.Children.Add(carte);
            return carte;
        }

        /// <summary>Un plateau de jeu posé sur la table : un cadre de bois arrondi,
        /// avec son ombre, rempli de <paramref name="fond"/>.</summary>
        public static Border Plateau(Canvas c, double x, double y, double w, double h, Brush fond, double bord = 14, double rayon = 30)
        {
            Ombre(c, x, y, w, h, rayon);
            var p = new Border
            {
                Width = w,
                Height = h,
                CornerRadius = new CornerRadius(rayon),
                Background = fond,
                BorderBrush = new LinearGradientBrush(Color.FromRgb(0xB0, 0x6E, 0x3A), Color.FromRgb(0x7A, 0x45, 0x1E), 90),
                BorderThickness = new Thickness(bord),
                IsHitTestVisible = false,
            };
            Canvas.SetLeft(p, x);
            Canvas.SetTop(p, y);
            c.Children.Add(p);
            return p;
        }

        /// <summary>L'ombre d'un objet posé sur la table : une forme sombre décalée
        /// (sans flou : rien à recalculer, la tablette reste fraîche).</summary>
        public static void Ombre(Canvas c, double x, double y, double w, double h, double rayon)
        {
            var o = new Border { Width = w, Height = h, CornerRadius = new CornerRadius(rayon), Background = new SolidColorBrush(Color.FromArgb(0x38, 0x5A, 0x2E, 0x10)), IsHitTestVisible = false };
            Canvas.SetLeft(o, x + 7);
            Canvas.SetTop(o, y + 10);
            c.Children.Add(o);
        }

        /// <summary>Une case de bois clair (pour le morpion).</summary>
        public static Brush BoisClair() =>
            new LinearGradientBrush(Color.FromRgb(0xFF, 0xF3, 0xDF), Color.FromRgb(0xF6, 0xDB, 0xB4), 90);

        /// <summary>Une croix dessinée (bâtons arrondis, liseré sombre).</summary>
        public static FrameworkElement Croix(double taille, Color c)
        {
            var g = new Grid { Width = taille, Height = taille, IsHitTestVisible = false };
            double m = taille * 0.18, f = taille - m;
            var geo = Geometry.Parse(string.Format(System.Globalization.CultureInfo.InvariantCulture, "M{0},{0} L{1},{1} M{1},{0} L{0},{1}", m, f));
            g.Children.Add(new Path { Data = geo, Stroke = new SolidColorBrush(Contour), StrokeThickness = taille * 0.2, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round });
            g.Children.Add(new Path { Data = geo, Stroke = new LinearGradientBrush(Melange(c, Colors.White, 0.35), c, 90), StrokeThickness = taille * 0.13, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round });
            return g;
        }

        /// <summary>Un rond dessiné (anneau épais, liseré sombre).</summary>
        public static FrameworkElement Rond(double taille, Color c)
        {
            var g = new Grid { Width = taille, Height = taille, IsHitTestVisible = false };
            double d = taille * 0.7;
            g.Children.Add(new Ellipse { Width = d, Height = d, Stroke = new SolidColorBrush(Contour), StrokeThickness = taille * 0.2 });
            g.Children.Add(new Ellipse { Width = d, Height = d, Stroke = new LinearGradientBrush(Melange(c, Colors.White, 0.35), c, 90), StrokeThickness = taille * 0.12 });
            return g;
        }

        public static Color Melange(Color a, Color b, double t) => Color.FromRgb(
            (byte)(a.R + (b.R - a.R) * t), (byte)(a.G + (b.G - a.G) * t), (byte)(a.B + (b.B - a.B) * t));
    }
}

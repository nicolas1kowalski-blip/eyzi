using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// Fabrique des tuiles de menu partagées (Jeux, Éducatif…) : des tuiles qui
    /// REMPLISSENT leur case de grille et dont le contenu se réduit (Viewbox)
    /// si la place manque — par construction, ni chevauchement ni libellé coupé.
    /// </summary>
    public static class MenuKit
    {
        private static readonly SolidColorBrush Dark = new SolidColorBrush(Color.FromRgb(0x3B, 0x2A, 0x5A));

        /// <summary>Grande tuile de THÈME : icône, nom, et la farandole des
        /// icônes des jeux qu'elle contient.</summary>
        public static Button ThemeTile(string icon, string name, Color tint, string miniIcons)
        {
            var content = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center };
            content.Children.Add(Art.ForEmoji(icon, 115)); // le dessin cartoon si on l'a
            content.Children.Add(new TextBlock
            {
                Text = name,
                FontSize = 36,
                FontWeight = FontWeights.Bold,
                Foreground = Dark,
                HorizontalAlignment = HorizontalAlignment.Center,
                TextAlignment = TextAlignment.Center,      // un nom sur deux lignes reste centré
                Margin = new Thickness(0, 8, 0, 0),
            });
            content.Children.Add(new TextBlock
            {
                Text = miniIcons,
                FontSize = 30,
                Opacity = 0.85,
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 10, 0, 0),
            });
            var tile = Wrap(content);
            tile.Background = new SolidColorBrush(tint);
            return tile;
        }

        /// <summary>Tuile LARGE et basse, pour un bandeau : l'icône à gauche, le nom et une ligne d'explication à droite.</summary>
        public static Button GuideTile(string icon, string name, string sub, Color tint)
        {
            var textes = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(18, 0, 0, 0) };
            textes.Children.Add(new TextBlock { Text = name, FontSize = 38, FontWeight = FontWeights.Bold, Foreground = Dark });
            textes.Children.Add(new TextBlock { Text = sub, FontSize = 24, Foreground = Dark, Opacity = 0.75, Margin = new Thickness(0, 2, 0, 0) });
            var content = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
            content.Children.Add(Art.ForEmoji(icon, 96));
            content.Children.Add(textes);
            var tile = Wrap(content);
            tile.Background = new SolidColorBrush(tint);
            return tile;
        }

        /// <summary>Tuile de JEU ou d'ACTIVITÉ : icône + libellé (+ sous-titre).</summary>
        public static Button GameTile(string icon, string label, string sub = null)
        {
            var content = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center };
            content.Children.Add(Art.ForEmoji(icon, 100)); // le dessin cartoon si on l'a
            content.Children.Add(new TextBlock
            {
                Text = label,
                FontSize = 27,
                FontWeight = FontWeights.Bold,
                Foreground = Dark,
                HorizontalAlignment = HorizontalAlignment.Center,
                Margin = new Thickness(0, 8, 0, 0),
            });
            if (sub != null)
            {
                content.Children.Add(new TextBlock
                {
                    Text = sub,
                    FontSize = 17,
                    Foreground = new SolidColorBrush(Color.FromRgb(0x5A, 0x7A, 0x9A)),
                    HorizontalAlignment = HorizontalAlignment.Center,
                    Margin = new Thickness(0, 3, 0, 0),
                });
            }
            return Wrap(content);
        }

        private static Button Wrap(UIElement content) => new Button
        {
            Style = (Style)Application.Current.Resources["MenuTile"],
            Content = new Viewbox
            {
                Stretch = Stretch.Uniform,
                StretchDirection = StretchDirection.DownOnly,
                Margin = new Thickness(14, 10, 14, 10),
                Child = content,
            },
            Width = double.NaN,
            Height = double.NaN,
        };
    }
}

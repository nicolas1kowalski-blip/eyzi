using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>📊 Réglages → Suivi : la semaine de « Comment je me sens », en couleurs, avec la raison quand ça n'allait pas. S'imprime pour le médecin, et s'efface.</summary>
    public sealed class RessentiCarte : UserControl
    {
        private static readonly CultureInfo Fr = CultureInfo.GetCultureInfo("fr-FR");
        private static readonly Brush Encre = Pinceau(0x0B, 0x1A, 0x33), Titre = Pinceau(0x13, 0x30, 0x6B), Gris = Pinceau(0x5B, 0x68, 0x82), Vide = Pinceau(0xEC, 0xEF, 0xF6);
        private static Brush Pinceau(byte r, byte g, byte b) { var x = new SolidColorBrush(Color.FromRgb(r, g, b)); x.Freeze(); return x; }

        private readonly StackPanel _corps = new StackPanel();
        private DateTime _lundi = Ressenti.Lundi(DateTime.Today);

        public RessentiCarte() { Content = _corps; Rafraichir(); }

        public void Rafraichir(bool cetteSemaine = false)
        {
            if (cetteSemaine) _lundi = Ressenti.Lundi(DateTime.Today);
            _corps.Children.Clear();
            string nom = Prenom();
            _corps.Children.Add(new TextBlock { Text = "Comment " + nom + " se sent", FontSize = 18, FontWeight = FontWeights.Bold, Foreground = Titre, Margin = new Thickness(0, 0, 0, 6) });
            if (Ressenti.Toutes().Count == 0)
            {
                _corps.Children.Add(Phrase("Dans Parler, la page « Comment je me sens » montre quatre marches, du vert au rouge. Chaque choix se notera ici, en couleurs."));
                return;
            }
            var barre = new DockPanel { Margin = new Thickness(0, 0, 0, 8) };
            var avant = Bouton("◀", () => { _lundi = _lundi.AddDays(-7); Rafraichir(); }); var apres = Bouton("▶", () => { _lundi = _lundi.AddDays(7); Rafraichir(); });
            avant.IsEnabled = Ressenti.Toutes().Any(n => n.Quand < _lundi); apres.IsEnabled = _lundi < Ressenti.Lundi(DateTime.Today);
            DockPanel.SetDock(avant, Dock.Left); DockPanel.SetDock(apres, Dock.Right);
            barre.Children.Add(avant); barre.Children.Add(apres);
            barre.Children.Add(new TextBlock { Text = Semaine(_lundi), FontSize = 16, FontWeight = FontWeights.SemiBold, Foreground = Encre, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center });
            _corps.Children.Add(barre);
            _corps.Children.Add(Grille(_lundi, 44, true));
            _corps.Children.Add(Legende());
            foreach (var l in Lignes(_lundi, _lundi.AddDays(7)).Take(12)) _corps.Children.Add(l);
            var bas = new WrapPanel { Margin = new Thickness(0, 10, 0, 0) };
            bas.Children.Add(Bouton("🖨  Imprimer quatre semaines (ou en PDF)", Imprimer));
            bas.Children.Add(Bouton("🗑  Tout effacer", () =>
            {
                if (MessageBox.Show("Effacer toutes les notes de « Comment je me sens » sur cette tablette ?", "Comment je me sens", MessageBoxButton.YesNo, MessageBoxImage.Question) != MessageBoxResult.Yes) return;
                Ressenti.Effacer(); Rafraichir();
            }));
            _corps.Children.Add(bas);
            _corps.Children.Add(Phrase("Une case prend la couleur du moins bon moment. Ces notes restent sur cette tablette : elles ne partent nulle part. Gardées un an."));
            Emoji.FixTree(this);
        }

        private static string Prenom() { var p = (Settings.Load().ChildName ?? "").Trim(); return p.Length > 0 ? p : "l'enfant"; }
        private static string Semaine(DateTime lundi) => lundi == Ressenti.Lundi(DateTime.Today) ? "Cette semaine" : "Semaine du " + lundi.ToString("d MMMM", Fr);
        private static TextBlock Phrase(string t) => new TextBlock { Text = t, FontSize = 14, Foreground = Gris, TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 8, 0, 0) };
        private static Button Bouton(string t, Action fait)
        {
            var b = new Button { Content = t, FontSize = 15, Padding = new Thickness(14, 9, 14, 9), Margin = new Thickness(0, 0, 8, 6), Foreground = Encre, Background = Pinceau(0xF3, 0xF6, 0xFC), BorderBrush = Pinceau(0xCB, 0xD5, 0xEA), Cursor = System.Windows.Input.Cursors.Hand };
            b.Click += (s, e) => fait(); return b;
        }

        /// <summary>Sept jours, quatre moments.</summary>
        private static Grid Grille(DateTime lundi, double h, bool detail)
        {
            var g = new Grid();
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            for (int i = 0; i < 7; i++) g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star), MinWidth = 38 });
            for (int i = 0; i < 5; i++) g.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            void Mettre(UIElement e, int l, int c) { Grid.SetRow(e, l); Grid.SetColumn(e, c); g.Children.Add(e); }
            for (int j = 0; j < 7; j++)
            {
                var d = lundi.AddDays(j); bool auj = d == DateTime.Today;
                Mettre(new TextBlock { Text = d.ToString("ddd d", Fr).Replace(".", ""), FontSize = 13.5, FontWeight = auj ? FontWeights.Bold : FontWeights.SemiBold, Foreground = auj ? Titre : Gris, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 0, 0, 4) }, 0, j + 1);
                for (int m = 0; m < 4; m++)
                {
                    var notes = Ressenti.De(d, m); int n = notes.Count == 0 ? 0 : notes.Max(x => x.Niveau);
                    var c = new Border { Height = h, Margin = new Thickness(3), CornerRadius = new CornerRadius(12), Background = n == 0 ? Vide : Ressenti.Couleur(n) };
                    // le chiffre, pour qui ne distingue pas bien le vert du rouge, et pour une feuille en noir et blanc
                    if (n > 0) c.Child = new TextBlock { Text = n.ToString(), FontSize = h * 0.42, FontWeight = FontWeights.Bold, Foreground = Encre, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
                    if (detail && n > 0) c.ToolTip = string.Join("\n", notes.Select(Ligne));
                    Mettre(c, m + 1, j + 1);
                }
            }
            for (int m = 0; m < 4; m++) Mettre(new TextBlock { Text = Ressenti.Moments[m], FontSize = 14, FontWeight = FontWeights.SemiBold, Foreground = Encre, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, 0, 10, 0) }, m + 1, 0);
            return g;
        }

        private static WrapPanel Legende()
        {
            var w = new WrapPanel { Margin = new Thickness(0, 8, 0, 0) };
            for (int n = 1; n <= 4; n++)
            {
                w.Children.Add(new Border { Width = 18, Height = 18, CornerRadius = new CornerRadius(6), Background = Ressenti.Couleur(n), VerticalAlignment = VerticalAlignment.Center });
                w.Children.Add(new TextBlock { Text = n + " : " + Ressenti.Titres[n], FontSize = 13.5, Foreground = Encre, Margin = new Thickness(6, 0, 16, 0), VerticalAlignment = VerticalAlignment.Center });
            }
            return w;
        }

        private static string Ligne(Ressenti.Note n) => n.Quand.ToString("HH'h'mm") + " : " + Ressenti.Titres[n.Niveau].ToLower(Fr) + (n.Raison.Length > 0 ? " (" + n.Raison + ")" : "");

        /// <summary>Les moments difficiles, du plus récent au plus ancien : le jour, l'heure, la raison.</summary>
        private static IEnumerable<UIElement> Lignes(DateTime de, DateTime a)
        {
            foreach (var n in Ressenti.Toutes().Where(x => x.Niveau >= 3 && x.Quand >= de && x.Quand < a).OrderByDescending(x => x.Quand))
            {
                var l = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(0, 6, 0, 0) };
                l.Children.Add(new Border { Width = 14, Height = 14, CornerRadius = new CornerRadius(7), Background = Ressenti.Couleur(n.Niveau), VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(2, 0, 8, 0) });
                l.Children.Add(new TextBlock { Text = n.Quand.ToString("ddd d MMM, HH'h'mm", Fr) + " · " + (n.Raison.Length > 0 ? n.Raison : Ressenti.Titres[n.Niveau]), FontSize = 14.5, Foreground = Encre });
                yield return l;
            }
        }

        // ------------------------------------------------------------------ la feuille
        /// <summary>Une page A4 : les quatre semaines qui finissent par celle qu'on regarde, puis les moments difficiles.</summary>
        internal FrameworkElement Feuille(double largeur, double hauteur)
        {
            var debut = _lundi.AddDays(-21);
            var p = new StackPanel { Width = largeur - 80, Margin = new Thickness(40, 36, 40, 20), Background = Brushes.White };
            p.Children.Add(new TextBlock { Text = "Comment " + Prenom() + " se sent", FontSize = 26, FontWeight = FontWeights.Bold, Foreground = Titre });
            p.Children.Add(new TextBlock { Text = "Du " + debut.ToString("d MMMM", Fr) + " au " + _lundi.AddDays(6).ToString("d MMMM yyyy", Fr) + ". Choisi par l'enfant sur Eyzi, d'un regard. Une case prend le moins bon moment.", FontSize = 13, Foreground = Gris, TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 2, 0, 4) });
            p.Children.Add(Legende());
            for (int s = 0; s < 4; s++)
            {
                p.Children.Add(new TextBlock { Text = Semaine(debut.AddDays(7 * s)), FontSize = 14, FontWeight = FontWeights.Bold, Foreground = Encre, Margin = new Thickness(0, 12, 0, 3) });
                p.Children.Add(Grille(debut.AddDays(7 * s), 23, false));
            }
            var durs = Lignes(debut, _lundi.AddDays(7)).ToList();
            if (durs.Count > 0)
            {
                p.Children.Add(new TextBlock { Text = "Les moments difficiles", FontSize = 15, FontWeight = FontWeights.Bold, Foreground = Encre, Margin = new Thickness(0, 14, 0, 0) });
                var deux = new System.Windows.Controls.Primitives.UniformGrid { Columns = 2 };
                foreach (var l in durs.Take(20)) deux.Children.Add(l);
                p.Children.Add(deux);
                if (durs.Count > 20) p.Children.Add(new TextBlock { Text = "… et " + (durs.Count - 20) + " autres, plus anciens.", FontSize = 13, Foreground = Gris, Margin = new Thickness(0, 6, 0, 0) });
            }
            var page = new Border { Background = Brushes.White, Width = largeur, Height = hauteur, Child = p };
            page.Measure(new Size(largeur, hauteur)); page.Arrange(new Rect(0, 0, largeur, hauteur)); page.UpdateLayout();
            return page;
        }

        private void Imprimer()
        {
            try
            {
                var pd = new PrintDialog();
                if (pd.ShowDialog() != true) return;
                var page = Feuille(794, 1123);      // A4 en points d'écran, puis ramenée à la feuille choisie
                double k = Math.Min(pd.PrintableAreaWidth / 794, pd.PrintableAreaHeight / 1123);
                page.LayoutTransform = new ScaleTransform(k, k); page.Measure(new Size(794 * k, 1123 * k)); page.Arrange(new Rect(0, 0, 794 * k, 1123 * k)); page.UpdateLayout();
                pd.PrintVisual(page, "Comment je me sens");
            }
            catch (Exception ex) { MessageBox.Show("Impression impossible : " + ex.Message, "Comment je me sens"); }
        }
    }
}

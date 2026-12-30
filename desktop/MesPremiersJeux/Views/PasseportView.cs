using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// 🪪 MON PASSEPORT : l'enfant se présente à quelqu'un qui ne le connaît pas. La couverture (sa photo, son prénom, ses rubriques),
    /// une rubrique (trois photos par écran), une fiche (la photo en grand, et la phrase dite à sa place). « Je me présente » fait
    /// défiler tout le passeport, à son rythme : rien ne tourne tant qu'il ne regarde pas la flèche.
    /// </summary>
    public sealed class PasseportView : UserControl
    {
        private const double W = 1280, H = 612;
        private static readonly Color Encre = Color.FromRgb(0x2A, 0x1C, 0x4E), Violet = Color.FromRgb(0x7E, 0x3F, 0xF2), Jaune = Color.FromRgb(0xFF, 0xC8, 0x3D), Gris = Color.FromRgb(0x6E, 0x65, 0x87);
        private readonly Grid _page = new Grid { Width = W, Height = H };
        private List<Passeport.Fiche> _suite = new List<Passeport.Fiche>();
        private Passeport.Rubrique _rub; private int _debut, _i; private bool _visite;

        /// <summary>L'enfant revient à « Ma vie ».</summary>
        public event Action Fini;
        public Func<string> Prenom = () => "";

        public PasseportView() { Content = new Viewbox { Stretch = Stretch.Uniform, Child = _page }; }

        // ------------------------------------------------------------------ les briques
        private static SolidColorBrush B(Color c) { var b = new SolidColorBrush(c); b.Freeze(); return b; }
        private static TextBlock Texte(string t, double taille, Color c, FontWeight poids, TextAlignment al = TextAlignment.Center) => new TextBlock { Text = t ?? "", FontSize = taille, Foreground = B(c), FontWeight = poids, TextWrapping = TextWrapping.Wrap, TextAlignment = al };
        private static Button Bouton(string nom, object contenu, Color fond, Action action)
        {
            var b = new Button { Style = (Style)Application.Current.Resources["AnswerButton"], Background = B(fond), Content = contenu };
            b.Click += (s, e) => { SoundFx.PopSound(); action(); };
            AutomationProperties.SetName(b, nom);
            return b;
        }
        private void Teinter(Color c) { Background = new LinearGradientBrush(Color.FromRgb((byte)((c.R + 510) / 3), (byte)((c.G + 510) / 3), (byte)((c.B + 510) / 3)), c, 90); }

        /// <summary>La photo remplit son cadre ; trop haute, on garde plutôt le haut (les visages y sont).</summary>
        private static Brush Cadree(string chemin, double w, double h, int pixels)
        {
            var im = chemin == null ? null : LivreDeVie.Image(chemin, pixels);
            if (im == null) return null;
            double r = w / h, ri = (double)im.PixelWidth / im.PixelHeight;
            var vue = ri > r ? new Rect((1 - r / ri) / 2, 0, r / ri, 1) : new Rect(0, (1 - ri / r) * 0.28, 1, ri / r);
            return new ImageBrush(im) { Viewbox = vue, Stretch = Stretch.Fill };
        }
        private static FrameworkElement Picto(string mot, string emoji, double taille)
        {
            FrameworkElement p = null;
            try { if (!string.IsNullOrWhiteSpace(mot)) p = Arasaac.Picture(mot, taille, null, null, null); } catch { }
            return p ?? Art.ForEmoji(emoji, taille * 0.86);
        }
        /// <summary>L'image d'une fiche dans un cadre arrondi : sa photo, sinon son pictogramme.</summary>
        private static Border Image(Passeport.Fiche f, Passeport.Rubrique r, double w, double h, double rayon, int pixels)
        {
            var b = new Border { Width = w, Height = h, CornerRadius = new CornerRadius(rayon), Background = Cadree(f?.Photo, w, h, pixels) ?? B(r.Teinte) };
            if (f?.Photo == null) { var p = Picto(string.IsNullOrEmpty(f?.Mot) ? r.Mot : f.Mot, r.Emoji, Math.Min(w, h) * 0.66); if (p != null) { p.HorizontalAlignment = HorizontalAlignment.Center; p.VerticalAlignment = VerticalAlignment.Center; b.Child = p; } }
            return b;
        }
        private DockPanel Entete(string retour, string emoji, Action action, string titre, string droite, UIElement coin = null)
        {
            var d = new DockPanel { Height = 76, Margin = new Thickness(18, 10, 18, 0) };
            var ligne = new StackPanel { Orientation = Orientation.Horizontal };
            var em = Art.ForEmoji(emoji, 34); if (em != null) { em.Margin = new Thickness(0, 0, 10, 0); ligne.Children.Add(em); }
            ligne.Children.Add(Texte(retour, 24, Encre, FontWeights.Bold));
            var b = Bouton(retour, ligne, Colors.White, () => { Speech.ScreenChanged(); action(); }); b.Width = 270; DockPanel.SetDock(b, Dock.Left); d.Children.Add(b);
            var fin = new Grid { Width = 270 }; DockPanel.SetDock(fin, Dock.Right); d.Children.Add(fin);
            if (coin != null) fin.Children.Add(coin); else { var t = Texte(droite, 26, Encre, FontWeights.Bold, TextAlignment.Right); t.VerticalAlignment = VerticalAlignment.Center; fin.Children.Add(t); }
            var m = Texte(titre, 40, Encre, FontWeights.Black); m.VerticalAlignment = VerticalAlignment.Center; m.TextWrapping = TextWrapping.NoWrap; m.TextTrimming = TextTrimming.CharacterEllipsis; d.Children.Add(m);
            return d;
        }
        private static Button Fleche(string glyphe, bool la, Action action)
        {
            var b = Bouton(glyphe == "◀" ? "Précédent" : "Suivant", Texte(glyphe, 54, Violet, FontWeights.Black), Colors.White, action);
            b.BorderBrush = B(Violet); b.BorderThickness = new Thickness(3); b.Width = 104; b.Visibility = la ? Visibility.Visible : Visibility.Hidden;
            return b;
        }
        private void Poser(UIElement e, double x, double y, double w, double h)
        {
            var f = (FrameworkElement)e; f.HorizontalAlignment = HorizontalAlignment.Left; f.VerticalAlignment = VerticalAlignment.Top; f.Margin = new Thickness(x, y, 0, 0); f.Width = w; f.Height = h; _page.Children.Add(e);
        }

        // ------------------------------------------------------------------ la couverture
        public void Ouvrir(bool dire = true)
        {
            _visite = false; _rub = null; _page.Children.Clear();
            var moi = Passeport.Rubriques[0]; Teinter(moi.Teinte);
            var nom = (Prenom() ?? "").Trim(); var portrait = Passeport.Portrait; var fiches = Passeport.De("moi");
            var plus = CoinParents.PetitPlus("Ajouter", "passeport"); plus.HorizontalAlignment = HorizontalAlignment.Right; plus.VerticalAlignment = VerticalAlignment.Center;
            var tete = Entete("Ma vie", "📖", () => Fini?.Invoke(), "Mon passeport", "", plus); tete.VerticalAlignment = VerticalAlignment.Top; _page.Children.Add(tete);

            // À gauche, moi : regarder la photo dit bonjour (et ouvre « Moi » s'il y a autre chose à dire).
            var pile = new StackPanel();
            pile.Children.Add(Image(portrait ?? new Passeport.Fiche(), moi, 350, 300, 26, 700));
            var t = Texte(nom.Length > 0 ? nom : "Moi", 44, Encre, FontWeights.Black); t.Margin = new Thickness(0, 6, 0, 0); t.TextWrapping = TextWrapping.NoWrap; t.TextTrimming = TextTrimming.CharacterEllipsis; pile.Children.Add(t);
            Poser(Bouton(nom.Length > 0 ? nom : "Moi", pile, Colors.White, () => { if (fiches.Count > 1) Rubrique(moi); else Speech.Say(Bonjour(nom, portrait)); }), 18, 100, 380, 384);
            Poser(Bouton("Je me présente", Texte("▶  Je me présente", 34, Encre, FontWeights.Black), Jaune, Visite), 18, 494, 380, 104);

            // À droite, les rubriques remplies (six au plus), sans aller sous la tuile « Parler ».
            var l = Passeport.Rubriques.Skip(1).Where(r => Passeport.De(r.Id).Count > 0).ToList();
            int col = l.Count <= 2 ? Math.Max(1, l.Count) : l.Count <= 4 ? 2 : 3, lig = l.Count <= 2 ? 1 : 2;
            double x0 = 418, larg = 728, haut = 498, w = (larg - (col - 1) * 14) / col, h = (haut - (lig - 1) * 14) / lig;
            for (int i = 0; i < l.Count; i++)
            {
                var r = l[i]; var premiere = Passeport.De(r.Id).FirstOrDefault(f => f.Photo != null) ?? Passeport.De(r.Id)[0];
                var c = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
                c.Children.Add(Image(premiere, r, w - 34, h - (lig == 1 ? 110 : 88), 22, 640));
                var ligne = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 8, 0, 0) };
                var em = Art.ForEmoji(r.Emoji, 34); if (em != null) { em.Margin = new Thickness(0, 0, 8, 0); ligne.Children.Add(em); }
                ligne.Children.Add(Texte(r.Nom, 27, Encre, FontWeights.Black));
                c.Children.Add(new Viewbox { Child = ligne, Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, MaxWidth = w - 34, MaxHeight = 50 });
                Poser(Bouton(r.Nom, c, r.Teinte, () => Rubrique(r)), x0 + (i % col) * (w + 14), 100 + (i / col) * (h + 14), w, h);
            }
            if (dire) Speech.Say(Bonjour(nom, portrait));
        }
        private static string Bonjour(string nom, Passeport.Fiche portrait) => portrait?.Role == "portrait" ? portrait.Texte : nom.Length > 0 ? "Bonjour ! Je m'appelle " + nom + "." : "Bonjour !";

        // ------------------------------------------------------------------ une rubrique : trois photos par écran
        private void Rubrique(Passeport.Rubrique r, bool dire = true)
        {
            if (_rub != r) _debut = 0;
            _rub = r; _visite = false; _page.Children.Clear(); Teinter(r.Teinte);
            var l = Passeport.De(r.Id); if (l.Count == 0) { Ouvrir(false); return; }
            if (_debut >= l.Count) _debut = 0;
            var tete = Entete("Mon passeport", "🪪", () => Ouvrir(false), r.Nom, l.Count > 3 ? (_debut / 3 + 1) + " / " + ((l.Count + 2) / 3) : ""); tete.VerticalAlignment = VerticalAlignment.Top; _page.Children.Add(tete);
            var ici = l.Skip(_debut).Take(3).ToList(); double w = 324, x = 640 - (ici.Count * (w + 18) - 18) / 2;
            for (int i = 0; i < ici.Count; i++)
            {
                var f = ici[i]; var c = new StackPanel(); c.Children.Add(Image(f, r, w - 34, 340, 24, 700));
                var t = Texte(f.Titre, f.Titre.Length > 16 ? 25 : 32, Encre, FontWeights.Black); t.MaxHeight = 78; t.MaxWidth = w - 34; t.TextTrimming = TextTrimming.CharacterEllipsis; t.Margin = new Thickness(0, 8, 0, 0); c.Children.Add(t);
                if (f.Sous.Length > 0) { var s = Texte(f.Sous, 23, Gris, FontWeights.SemiBold); s.MaxWidth = w - 34; c.Children.Add(s); }
                Poser(Bouton(f.Titre, c, Colors.White, () => { _suite = l; _i = l.IndexOf(f); Montrer(); }), x + i * (w + 18), 100, w, 494);
            }
            if (l.Count > 3)
            {
                Poser(Fleche("◀", _debut > 0, () => { _debut = Math.Max(0, _debut - 3); Rubrique(r, false); }), 14, 130, 104, 330);
                Poser(Fleche("▶", _debut + 3 < l.Count, () => { _debut += 3; Rubrique(r, false); }), 1162, 130, 104, 330);
            }
            if (dire) Speech.Say(r.Nom + ".");
        }

        // ------------------------------------------------------------------ une fiche, en grand
        private void Visite() { _suite = Passeport.Toutes().ToList(); _i = 0; _visite = true; Montrer(); }

        private void Montrer()
        {
            if (_i < 0 || _i >= _suite.Count) { Ouvrir(false); return; }
            var f = _suite[_i]; var r = Passeport.Rubriques.First(x => x.Id == f.Rub);
            Speech.ScreenChanged(); _page.Children.Clear(); Teinter(r.Teinte);
            var tete = _visite ? Entete("Mon passeport", "🪪", () => Ouvrir(false), r.Nom, (_i + 1) + " / " + _suite.Count) : Entete(r.Nom.Length > 13 ? "Retour" : r.Nom, r.Emoji, () => { var ru = r; _debut = Math.Max(0, _suite.IndexOf(f)) / 3 * 3; _rub = ru; Rubrique(ru, false); }, f.Titre, (_i + 1) + " / " + _suite.Count);
            tete.VerticalAlignment = VerticalAlignment.Top; _page.Children.Add(tete);
            Poser(Fleche("◀", _i > 0, () => { _i--; Montrer(); }), 14, 130, 104, 330);
            bool encore = _i < _suite.Count - 1;
            Poser(Fleche("▶", encore || _visite, () => { if (_i < _suite.Count - 1) { _i++; Montrer(); } else { Ouvrir(false); Speech.Say("Voilà, maintenant tu me connais !"); } }), 1162, 130, 104, 330);

            Poser(Bouton(f.Texte, Image(f, r, 566, 470, 28, 1200), Colors.White, () => Speech.Say(f.Texte)), 134, 100, 590, 494);       // regarder la photo : la phrase est redite
            var pile = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            if (f.Photo != null) { var p = Picto(f.Mot, r.Emoji, 104); if (p != null) { p.HorizontalAlignment = HorizontalAlignment.Center; p.Margin = new Thickness(0, 0, 0, 10); pile.Children.Add(p); } }
            pile.Children.Add(Texte(f.Texte, f.Texte.Length > 110 ? 26 : f.Texte.Length > 60 ? 30 : 38, Encre, FontWeights.Bold));
            Poser(new Border { Background = B(Color.FromArgb(0xF2, 0xFF, 0xFF, 0xFF)), CornerRadius = new CornerRadius(30), Padding = new Thickness(24), Child = pile }, 742, 130, 402, 330);
            Speech.Say(f.Texte);
        }
    }
}

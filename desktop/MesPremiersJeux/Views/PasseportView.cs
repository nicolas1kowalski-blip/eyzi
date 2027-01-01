using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using System.Windows.Threading;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// 🪪 MON PASSEPORT : l'enfant se présente à quelqu'un qui ne le connaît pas. La couverture (sa photo, son prénom, ses rubriques),
    /// une rubrique (trois photos par écran), une fiche (la photo en grand, et ce qu'on en dit, une case par détail : son surnom, ce
    /// qu'elle fait, ce que j'aime avec elle…). « Je me présente » fait défiler tout le passeport, à son rythme : rien ne tourne
    /// tant qu'il ne regarde pas la flèche.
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

        public PasseportView()
        {
            Content = new Viewbox { Stretch = Stretch.Uniform, Child = _page };
            IsVisibleChanged += (s, e) => { if (!(bool)e.NewValue) Taire(); };
        }

        // ------------------------------------------------------------------ la voix : une phrase commencée va jusqu'au bout
        // Regarder une photo la « sélectionne » encore et encore : avant, chaque sélection coupait la phrase, et l'on n'entendait rien.
        // Pendant que l'on parle, les cases de la fiche ne prennent plus le regard (le doigt, lui, peut toujours en choisir une autre).
        private sealed class Morceau { public string Texte; public Button Case; }
        private DispatcherTimer _suiteVoix;
        private Button[] _muettes = new Button[0];

        private void Taire()
        {
            _suiteVoix?.Stop(); _suiteVoix = null;
            foreach (var b in _muettes) { GazeTargets.SetParentOnly(b, false); Allumer(b, false); }
            _muettes = new Button[0];
        }
        private static void Allumer(Button b, bool oui) { b.BorderBrush = B(oui ? Jaune : Color.FromArgb(0, 0xFF, 0xFF, 0xFF)); b.BorderThickness = new Thickness(oui ? 6 : 0); }

        /// <summary>Dit ces phrases l'une après l'autre ; la case de chacune s'allume pendant qu'on la dit.</summary>
        private void Dire(IEnumerable<Morceau> morceaux, params Button[] muettes)
        {
            Taire(); Speech.ScreenChanged();
            var l = morceaux.Where(m => !string.IsNullOrWhiteSpace(m.Texte)).ToList(); if (l.Count == 0) return;
            _muettes = muettes; foreach (var b in muettes) GazeTargets.SetParentOnly(b, true);
            int i = 0, tour = Speech.Tour; double calme = 0, passe = 0;
            void Suivante() { foreach (var b in _muettes) Allumer(b, b == l[i].Case); Speech.Say(l[i].Texte); calme = passe = 0; }
            var t = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(120) }; _suiteVoix = t;
            t.Tick += (s, e) =>
            {
                if (_suiteVoix != t) { t.Stop(); return; }
                if (tour != Speech.Tour || CommBoard.IsOpen) { Taire(); return; }        // l'enfant est ailleurs : la suite se tait avec lui
                passe += 0.12; calme = Speech.IsBusy || PiperTts.EnRoute ? 0 : calme + 0.12;
                if (passe < 0.6 || calme < 0.4 && passe < 20) return;
                if (++i < l.Count) Suivante(); else Taire();
            };
            Suivante(); t.Start();
        }
        private bool EnTrainDeDire => _suiteVoix != null;

        /// <summary>« papa, maman et ma tante Julie » : ce que l'on voit à l'écran, dit à voix haute.</summary>
        private static string Annonce(Passeport.Rubrique r, List<Passeport.Fiche> ici, bool premiere)
        {
            string Nomme(Passeport.Fiche f)
            {
                var n = f.Titre.Trim(); if (n.Length == 0) return "";
                if (f.Role != "papa" && f.Role != "maman" && (f.Sous.StartsWith("ma ") || f.Sous.StartsWith("mon "))) return f.Sous + " " + n;
                n = char.ToLowerInvariant(n[0]) + n.Substring(1);
                return r.Id == "pas" && n.StartsWith("peur ") ? "avoir " + n : n;
            }
            var l = ici.Where(f => f.Role != "ecole").Select(Nomme).Where(n => n.Length > 0).ToList();
            var noms = l.Count == 0 ? "" : l.Count == 1 ? l[0] : string.Join(", ", l.Take(l.Count - 1)) + " et " + l[l.Count - 1];
            if (r.Id == "comprendre") return premiere ? "Voici comment me comprendre." : "";
            if (!premiere) return noms.Length > 0 ? "Et aussi : " + noms + "." : "";
            var debut = r.Id == "famille" ? "Voici ma famille" : r.Id == "aime" ? "Voici ce que j'aime" : r.Id == "pas" ? "Voici ce que je n'aime pas" : r.Id == "ecole" ? "Voici mon école" : r.Id == "aides" ? "Voici ceux qui m'aident" : r.Nom;
            return debut + (noms.Length > 0 ? " : " + noms : "") + ".";
        }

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
        /// <summary>« Appeler », sur la page de quelqu'un qui est aussi dans ses appels.</summary>
        public static event Action<Appels.Proche> AppelerDemande;
        public static Func<bool> PeutAppeler = () => false;

        /// <summary>L'image d'une fiche dans un cadre arrondi : sa photo (ou celle que la même personne a mise dans les appels), sinon son pictogramme.</summary>
        private static Border Image(Passeport.Fiche f, Passeport.Rubrique r, double w, double h, double rayon, int pixels)
        {
            var visage = Gens.PhotoDe(f);
            var b = new Border { Width = w, Height = h, CornerRadius = new CornerRadius(rayon), Background = Cadree(visage, w, h, pixels) ?? B(Passeport.TeinteDe(f, r)) };
            if (visage == null) { var p = Picto(string.IsNullOrEmpty(f?.Mot) ? r.Mot : f.Mot, r.Emoji, Math.Min(w, h) * 0.66); if (p != null) { p.HorizontalAlignment = HorizontalAlignment.Center; p.VerticalAlignment = VerticalAlignment.Center; b.Child = p; } }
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
            Taire(); _visite = false; _rub = null; _page.Children.Clear();
            var moi = Passeport.Rubriques[0]; Teinter(moi.Teinte);
            var nom = (Prenom() ?? "").Trim(); var portrait = Passeport.Portrait; var fiches = Passeport.De("moi");
            var plus = CoinParents.PetitPlus("Ajouter", "passeport"); plus.HorizontalAlignment = HorizontalAlignment.Right; plus.VerticalAlignment = VerticalAlignment.Center;
            var tete = Entete("Ma vie", "📖", () => Fini?.Invoke(), "Mon passeport", "", plus); tete.VerticalAlignment = VerticalAlignment.Top; _page.Children.Add(tete);

            // À gauche, moi : regarder la photo dit tout de moi, d'un coup (« Bonjour ! Je m'appelle Laura. J'ai 4 ans. »).
            var pile = new StackPanel();
            pile.Children.Add(Image(portrait ?? new Passeport.Fiche(), moi, 350, 300, 26, 700));
            var t = Texte(nom.Length > 0 ? nom : "Moi", 44, Encre, FontWeights.Black); t.Margin = new Thickness(0, 6, 0, 0); t.TextWrapping = TextWrapping.NoWrap; t.TextTrimming = TextTrimming.CharacterEllipsis; pile.Children.Add(t);
            Button face = null;
            face = Bouton(nom.Length > 0 ? nom : "Moi", pile, Colors.White, () => { if (!EnTrainDeDire) Dire(new[] { new Morceau { Texte = Bonjour(nom, portrait) } }.Concat(fiches.Where(f => f.Role != "portrait").Take(5).SelectMany(f => f.Phrases).Select(p => new Morceau { Texte = p.Texte })), face); });
            Poser(face, 18, 100, 380, 384);
            Poser(Bouton("Je me présente", Texte("▶  Je me présente", 34, Encre, FontWeights.Black), Jaune, Visite), 18, 494, 380, 104);

            // À droite, les rubriques remplies (six au plus), sans aller sous la tuile « Parler ».
            var l = Passeport.Rubriques.Skip(1).Where(r => Gens.De(r.Id).Count > 0).ToList();
            int col = l.Count <= 2 ? Math.Max(1, l.Count) : l.Count <= 4 ? 2 : 3, lig = l.Count <= 2 ? 1 : 2;
            double x0 = 418, larg = 728, haut = 498, w = (larg - (col - 1) * 14) / col, h = (haut - (lig - 1) * 14) / lig;
            for (int i = 0; i < l.Count; i++)
            {
                var r = l[i]; var dedans = Gens.De(r.Id); var premiere = dedans.FirstOrDefault(f => Gens.PhotoDe(f) != null) ?? dedans[0];
                var c = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
                c.Children.Add(Image(premiere, r, w - 34, h - (lig == 1 ? 110 : 88), 22, 640));
                var t2 = Texte(r.Nom, w > 300 ? 34 : r.Nom.Length > 14 ? 24 : 29, Encre, FontWeights.Black); t2.TextWrapping = TextWrapping.NoWrap;
                c.Children.Add(new Viewbox { Child = t2, StretchDirection = StretchDirection.DownOnly, MaxWidth = w - 30, MaxHeight = 50, Margin = new Thickness(0, 8, 0, 0) });
                Poser(Bouton(r.Nom, c, r.Teinte, () => Rubrique(r)), x0 + (i % col) * (w + 14), 100 + (i / col) * (h + 14), w, h);
            }
            if (dire) Dire(new[] { new Morceau { Texte = Bonjour(nom, portrait) } }, face);
        }
        private static string Bonjour(string nom, Passeport.Fiche portrait) => portrait?.Role == "portrait" ? portrait.Texte : nom.Length > 0 ? "Bonjour ! Je m'appelle " + nom + "." : "Bonjour !";

        // ------------------------------------------------------------------ une rubrique : trois photos par écran
        private void Rubrique(Passeport.Rubrique r, bool dire = true)
        {
            if (_rub != r) _debut = 0;
            Taire(); _rub = r; _visite = false; _page.Children.Clear(); Teinter(r.Teinte);
            var l = Gens.De(r.Id); if (l.Count == 0) { Ouvrir(false); return; }
            if (_debut >= l.Count) _debut = 0;
            var tete = Entete("Mon passeport", "🪪", () => Ouvrir(false), r.Nom, l.Count > 3 ? (_debut / 3 + 1) + " / " + ((l.Count + 2) / 3) : ""); tete.VerticalAlignment = VerticalAlignment.Top; _page.Children.Add(tete);
            var ici = l.Skip(_debut).Take(3).ToList(); double w = 324, x = 640 - (ici.Count * (w + 18) - 18) / 2;
            for (int i = 0; i < ici.Count; i++)
            {
                var f = ici[i]; var c = new StackPanel(); c.Children.Add(Image(f, r, w - 34, 340, 24, 700));
                var t = Texte(f.Titre, f.Titre.Length > 16 ? 25 : 32, Encre, FontWeights.Black); t.MaxHeight = 78; t.MaxWidth = w - 34; t.TextTrimming = TextTrimming.CharacterEllipsis; t.Margin = new Thickness(0, 8, 0, 0); c.Children.Add(t);
                if (f.Sous.Length > 0) { var s = Texte(f.Sous, 23, Gris, FontWeights.SemiBold); s.MaxWidth = w - 34; c.Children.Add(s); }
                Poser(Bouton(f.Titre, c, f.Role == "oui" || f.Role == "non" ? Passeport.TeinteDe(f, r) : Colors.White, () => { _suite = l; _i = l.IndexOf(f); Montrer(); }), x + i * (w + 18), 100, w, 494);
            }
            if (l.Count > 3)
            {
                Poser(Fleche("◀", _debut > 0, () => { _debut = Math.Max(0, _debut - 3); Rubrique(r); }), 14, 130, 104, 330);
                Poser(Fleche("▶", _debut + 3 < l.Count, () => { _debut += 3; Rubrique(r); }), 1162, 130, 104, 330);
            }
            if (dire) Dire(new[] { new Morceau { Texte = Annonce(r, ici, _debut == 0) } });
            if (Speech.UsePiper) PiperTts.Prewarm(ici.SelectMany(f => f.Phrases).Select(p => Speech.Fix(p.Texte)).ToList());      // prêtes avant qu'il choisisse
        }

        // ------------------------------------------------------------------ une fiche, en grand
        private void Visite() { _suite = Gens.Toutes(); _i = 0; _visite = true; Montrer(); }

        private void Montrer()
        {
            if (_i < 0 || _i >= _suite.Count) { Ouvrir(false); return; }
            var f = _suite[_i]; var r = Passeport.Rubriques.First(x => x.Id == f.Rub);
            Taire(); Speech.ScreenChanged(); _page.Children.Clear(); Teinter(Passeport.TeinteDe(f, r));
            var tete = _visite ? Entete("Mon passeport", "🪪", () => Ouvrir(false), r.Nom, (_i + 1) + " / " + _suite.Count) : Entete(r.Nom.Length > 13 ? "Retour" : r.Nom, r.Emoji, () => { var ru = r; _debut = Math.Max(0, _suite.IndexOf(f)) / 3 * 3; _rub = ru; Rubrique(ru, false); }, f.Titre, (_i + 1) + " / " + _suite.Count);
            tete.VerticalAlignment = VerticalAlignment.Top; _page.Children.Add(tete);
            Poser(Fleche("◀", _i > 0, () => { _i--; Montrer(); }), 14, 130, 104, 330);
            bool encore = _i < _suite.Count - 1;
            Poser(Fleche("▶", encore || _visite, () => { if (_i < _suite.Count - 1) { _i++; Montrer(); } else { Ouvrir(false); Speech.Say("Voilà, maintenant tu me connais !"); } }), 1162, 130, 104, 330);

            // La photo se regarde tranquillement : elle ne prend pas le regard. Pour réentendre, il y a « Encore » ; au doigt, la photo aussi redit tout.
            var n = f.Phrases.Count; bool details = n > 1; double pw = details ? 400 : 590;
            var morceaux = new List<Morceau>(); var cases = new List<Button>();
            void Tout() { if (!EnTrainDeDire) Dire(morceaux, cases.ToArray()); }
            var photo = Bouton(f.Titre, Image(f, r, pw - 24, details ? 362 : 470, 28, 1200), Colors.White, Tout); GazeTargets.SetParentOnly(photo, true);
            Poser(photo, 134, 100, pw, details ? 386 : 494);

            Button Encore() { var c = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center }; var em = Art.ForEmoji("🔊", 44); if (em != null) { em.Margin = new Thickness(0, 0, 14, 0); c.Children.Add(em); } c.Children.Add(Texte("Encore", 32, Encre, FontWeights.Black)); return Bouton("Encore", Serrer(c), Jaune, Tout); }
            // Quelqu'un de ses appels : on peut l'appeler d'ici. Pas pendant la visite guidée : on est en train de se présenter.
            var proche = !_visite && PeutAppeler() ? Gens.ProcheDe(f) : null;
            FrameworkElement Serrer(FrameworkElement e) => proche == null ? e : new Viewbox { Child = e, StretchDirection = StretchDirection.DownOnly, Margin = new Thickness(6, 0, 6, 0) };
            Button Appeler() { var c = new StackPanel { Orientation = Orientation.Horizontal }; var em = Art.ForEmoji("📹", 44); if (em != null) { em.Margin = new Thickness(0, 0, 14, 0); c.Children.Add(em); } c.Children.Add(Texte("Appeler", 32, Encre, FontWeights.Black)); return Bouton("Appeler " + f.Titre, Serrer(c), Color.FromRgb(0xBE, 0xEC, 0xB8), () => { Taire(); AppelerDemande?.Invoke(proche); }); }
            void PoserEncore(Button e, double x, double y, double w, double h)
            {
                if (proche == null) { Poser(e, x, y, w, h); return; }
                double m = (w - 12) / 2; Poser(e, x, y, m, h); Poser(Appeler(), x + m + 12, y, m, h);
            }
            var encoreB = Encore(); cases.Add(encoreB);
            if (!details)
            {
                var pile = new StackPanel { VerticalAlignment = VerticalAlignment.Center }; var texte = f.Phrases[0].Texte;
                if (Gens.PhotoDe(f) != null) { var p = Picto(f.Mot, r.Emoji, 104); if (p != null) { p.HorizontalAlignment = HorizontalAlignment.Center; p.Margin = new Thickness(0, 0, 0, 10); pile.Children.Add(p); } }
                pile.Children.Add(Texte(texte, texte.Length > 110 ? 26 : texte.Length > 60 ? 30 : 38, Encre, FontWeights.Bold));
                Poser(new Border { Background = B(Color.FromArgb(0xF2, 0xFF, 0xFF, 0xFF)), CornerRadius = new CornerRadius(30), Padding = new Thickness(24), Child = pile }, 742, 100, 402, 376);
                PoserEncore(encoreB, 742, 490, 402, 104);
                morceaux.Add(new Morceau { Texte = texte });
            }
            else
            {
                PoserEncore(encoreB, 134, 498, 400, 96);
                // La plus grande taille où la phrase tient dans sa case, mesurée avec la vraie police.
                int Tient(string phrase, double large, double haut, FontWeight poids)
                {
                    for (int taille = 34; taille > 15; taille--)
                    {
                        var essai = new TextBlock { Text = phrase, FontFamily = FontFamily, FontSize = taille, FontWeight = poids, TextWrapping = TextWrapping.WrapWithOverflow };
                        essai.Measure(new Size(large, double.PositiveInfinity));
                        if (essai.DesiredSize.Height <= haut && essai.DesiredSize.Width <= large + 0.5) return taille;
                    }
                    return 15;
                }
                Button Detail(Passeport.Phrase p, double w, double h, double dessin, int taille)
                {
                    var c = new DockPanel { Width = w - 34, Height = h - 30 };
                    if (dessin > 0) { var im = Picto(p.Mot, p.Cle == "surnom" ? "💛" : p.Cle == "fait" ? "👋" : p.Cle == "avec" ? "❤️" : p.Cle == "habite" ? "🏠" : "✨", dessin); if (im != null) { im.VerticalAlignment = VerticalAlignment.Center; im.Margin = new Thickness(0, 0, 12, 0); DockPanel.SetDock(im, Dock.Left); c.Children.Add(im); } }
                    var t = Texte(p.Texte, taille, Encre, dessin > 0 ? FontWeights.Bold : FontWeights.Black, dessin > 0 ? TextAlignment.Left : TextAlignment.Center); t.VerticalAlignment = VerticalAlignment.Center; c.Children.Add(t);
                    Button b = null; b = Bouton(p.Texte, c, Colors.White, () => Dire(new[] { new Morceau { Texte = p.Texte, Case = b } }, cases.ToArray()));
                    cases.Add(b); morceaux.Add(new Morceau { Texte = p.Texte, Case = b }); return b;
                }
                var qui = f.Phrases[0]; Poser(Detail(qui, 592, 116, 0, Tient(qui.Texte, 552, 84, FontWeights.Black)), 552, 100, 592, 116);
                int k = n - 1, colonnes = k <= 3 ? 1 : 2, rangs = (k + colonnes - 1) / colonnes; double dh = Math.Min(177, (366 - (rangs - 1) * 12.0) / rangs), dessine = colonnes == 1 ? 82 : 60;
                double Large(int q) => colonnes == 1 || k % 2 == 1 && q == k - 1 ? 592 : 290;      // la dernière, seule sur sa ligne, prend toute la place
                int meme = Enumerable.Range(0, k).Min(q => Tient(f.Phrases[q + 1].Texte, Large(q) - 34 - dessine - 16, dh - 32, FontWeights.Bold));      // toutes les phrases à la même taille
                for (int q = 0; q < k; q++) Poser(Detail(f.Phrases[q + 1], Large(q), dh, dessine, meme), 552 + q % colonnes * 302, 228 + q / colonnes * (dh + 12), Large(q), dh);
            }
            Tout();
        }
    }
}

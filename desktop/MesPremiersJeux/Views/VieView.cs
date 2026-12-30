using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using System.Windows.Shapes;
using System.Windows.Threading;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// 📖 MA VIE : le cahier de vie de l'enfant. D'abord l'étagère de ses souvenirs
    /// (la photo de couverture, le titre, le jour), puis, souvenir ouvert, une page
    /// par photo : la photo en grand sur son propre fond flouté, la phrase écrite à
    /// la première personne (lue à voix haute, comme si l'enfant racontait), et en
    /// bas « Je dis » : ce que l'enfant peut dire de cette page, d'un regard. À la
    /// fin, des questions pour se souvenir : montrer la bonne photo, ou choisir la
    /// bonne réponse. Rien ne bouge tant que l'enfant ne regarde pas : les pages
    /// tournent quand il regarde les flèches.
    /// </summary>
    public sealed class VieView : UserControl
    {
        private const double W = 1280, H = 612;
        private const int ParEcran = 3;
        private static readonly Color Encre = Color.FromRgb(0x2A, 0x1C, 0x4E), Violet = Color.FromRgb(0x7E, 0x3F, 0xF2),
            Lavande = Color.FromRgb(0xF1, 0xEC, 0xFF), Jaune = Color.FromRgb(0xFF, 0xC8, 0x3D), Gris = Color.FromRgb(0x6E, 0x65, 0x87),
            Vert = Color.FromRgb(0x2E, 0x9E, 0x4F), Nuit = Color.FromRgb(0x1B, 0x14, 0x30);
        private static readonly CultureInfo Fr = new CultureInfo("fr-FR");
        private readonly Brush _clair = new LinearGradientBrush(Color.FromRgb(0xF6, 0xF0, 0xFF), Color.FromRgb(0xFF, 0xF6, 0xEC), 90);

        private readonly Grid _fond = new Grid { IsHitTestVisible = false };
        private readonly Grid _page = new Grid { Width = W, Height = H };
        private readonly Canvas _fete = new Canvas { IsHitTestVisible = false };
        private readonly DispatcherTimer _suite = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2.6) };
        private readonly Random _rng = new Random();
        private List<LivreDeVie.Souvenir> _tous = new List<LivreDeVie.Souvenir>();
        private int _debut;
        private LivreDeVie.Souvenir _s;
        private int _ip, _iq;
        private readonly PasseportView _passeport = new PasseportView { Visibility = Visibility.Collapsed };      // 🪪 posé par-dessus, tant qu'il est ouvert
        private readonly Viewbox _vue;      // l'étagère et les souvenirs : retirés de l'écran quand le passeport est ouvert, sinon le regard viserait leurs cartes à travers
        private bool PasseportOuvert => _passeport.Visibility == Visibility.Visible;

        public VieView()
        {
            Background = _clair;
            var root = new Grid();
            root.Children.Add(_fond);
            _vue = new Viewbox { Stretch = Stretch.Uniform, Child = _page };
            root.Children.Add(_vue);
            root.Children.Add(_fete);
            root.Children.Add(_passeport);
            Content = root;
            _passeport.Prenom = () => Settings.Load().ChildName;
            _passeport.Fini += FermerPasseport;
            _suite.Tick += (s, e) => { _suite.Stop(); _iq++; Question(); };
            IsVisibleChanged += (s, e) => { if ((bool)e.NewValue) Etagere(); else { _suite.Stop(); _s = null; _passeport.Visibility = Visibility.Collapsed; _vue.Visibility = Visibility.Visible; } };
        }

        /// <summary>De nouveaux souvenirs sont arrivés : l'étagère se met à jour si elle est à l'écran.</summary>
        public void Recharger() { if (IsVisible && _s == null && !PasseportOuvert) Etagere(); }

        /// <summary>🪪 L'enfant se présente (depuis l'étagère, ou depuis « Me présenter » dans Parler).</summary>
        public void OuvrirPasseport() { if (Passeport.Vide) return; _suite.Stop(); _s = null; _vue.Visibility = Visibility.Collapsed; _passeport.Visibility = Visibility.Visible; _passeport.Ouvrir(); }
        private void FermerPasseport() { _passeport.Visibility = Visibility.Collapsed; _vue.Visibility = Visibility.Visible; Etagere(); }

        /// <summary>Sur l'étagère, le passeport est toujours la première carte : sa place ne change jamais.</summary>
        private Button CartePasseport()
        {
            const double l = 300;
            var portrait = Passeport.Portrait ?? Passeport.Toutes().FirstOrDefault(f => f.Photo != null);
            var photo = new Border { CornerRadius = new CornerRadius(24), Width = l, Height = 280, Background = B(Color.FromRgb(0xFF, 0xE3, 0x8A)) };
            var img = portrait == null ? null : LivreDeVie.Image(portrait.Photo, 600);
            if (img != null) photo.Background = new ImageBrush(img) { Stretch = Stretch.UniformToFill, AlignmentY = AlignmentY.Top };
            else { var em = Art.ForEmoji("🪪", 150); if (em != null) { em.HorizontalAlignment = HorizontalAlignment.Center; em.VerticalAlignment = VerticalAlignment.Center; photo.Child = em; } }
            var ligne = new DockPanel { Width = l, Margin = new Thickness(0, 12, 0, 0) };
            var e2 = Art.ForEmoji("🪪", 44); if (e2 != null) { e2.Margin = new Thickness(0, 0, 10, 0); DockPanel.SetDock(e2, Dock.Left); ligne.Children.Add(e2); }
            ligne.Children.Add(Texte("Mon passeport", 28, Encre, FontWeights.Bold));
            var sous = Texte("Je me présente", 20, Gris, FontWeights.SemiBold); sous.Width = l; sous.Margin = new Thickness(0, 4, 0, 4);
            var b = Bouton(new StackPanel { Children = { photo, ligne, sous } }, Color.FromRgb(0xFF, 0xF6, 0xDC));
            b.Margin = new Thickness(12, 0, 12, 0);
            b.Click += (o, e) => { SoundFx.PopSound(); OuvrirPasseport(); };
            AutomationProperties.SetName(b, "Mon passeport");
            return b;
        }

        // ------------------------------------------------------------------
        //  Les briques
        // ------------------------------------------------------------------
        private static SolidColorBrush B(Color c) => new SolidColorBrush(c);

        private static TextBlock Texte(string t, double taille, Color c, FontWeight poids, TextAlignment al = TextAlignment.Left) =>
            new TextBlock { Text = t ?? "", FontSize = taille, Foreground = B(c), FontWeight = poids, TextWrapping = TextWrapping.Wrap, TextAlignment = al };

        private static Button Bouton(object contenu, Color fond)
        {
            return new Button { Style = (Style)Application.Current.Resources["AnswerButton"], Background = B(fond), Content = contenu };
        }

        /// <summary>Le picto ARASAAC du mot (barré si la phrase le nie), sinon l'emoji dessiné ; null si rien.</summary>
        private static FrameworkElement Picto(string mot, string emoji, double taille, string phrase = null)
        {
            FrameworkElement p = null;
            try { if (!string.IsNullOrWhiteSpace(mot)) p = Arasaac.Picture(mot, taille, null, null, phrase); } catch { }
            if (p == null && !string.IsNullOrWhiteSpace(emoji)) p = Art.ForEmoji(emoji, taille * 0.86);
            return p;
        }

        private static string Cap(string s) => string.IsNullOrEmpty(s) ? s : char.ToUpper(s[0], Fr) + s.Substring(1);
        private static string Jour(DateTime d) => Cap(d.ToString(d.Year == DateTime.Now.Year ? "dddd d MMMM" : "dddd d MMMM yyyy", Fr));

        /// <summary>La photo entière (sans la rogner), aux coins arrondis, dans le cadre donné.</summary>
        private static FrameworkElement Photo(string chemin, double maxL, double maxH)
        {
            var im = new Image { Source = LivreDeVie.Image(chemin, 1280), Stretch = Stretch.Uniform, MaxWidth = maxL, MaxHeight = maxH };
            im.SizeChanged += (s, e) => im.Clip = new RectangleGeometry(new Rect(e.NewSize), 22, 22);
            return im;
        }

        /// <summary>Le fond d'un souvenir : sa photo, toute petite étirée (un flou qui ne coûte rien), assombrie.</summary>
        private void FondPhoto(string chemin)
        {
            _fond.Children.Clear();
            Background = B(Nuit);
            var src = LivreDeVie.Image(chemin, 40);
            if (src != null)
            {
                var im = new Image { Source = src, Stretch = Stretch.UniformToFill };
                RenderOptions.SetBitmapScalingMode(im, BitmapScalingMode.HighQuality);
                _fond.Children.Add(im);
            }
            _fond.Children.Add(new Rectangle { Fill = new SolidColorBrush(Color.FromArgb(0xA8, 0x16, 0x10, 0x2E)) });
        }

        private Button Fleche(string glyphe, bool actif, Action action, bool sombre)
        {
            var b = Bouton(Texte(glyphe, 54, sombre ? Colors.White : Violet, FontWeights.Black, TextAlignment.Center),
                           sombre ? Color.FromArgb(0x38, 0xFF, 0xFF, 0xFF) : Color.FromRgb(0xF6, 0xF2, 0xFF));
            b.BorderBrush = sombre ? Brushes.White : B(Violet);
            b.BorderThickness = new Thickness(3);
            b.Width = 104;
            b.Visibility = actif ? Visibility.Visible : Visibility.Hidden;
            b.Click += (s, e) => { SoundFx.PopSound(); action(); };
            AutomationProperties.SetName(b, glyphe == "◀" ? "Précédent" : "Suivant");
            return b;
        }

        /// <summary>L'en-tête d'un souvenir ouvert : « Mes souvenirs » (retour à l'étagère), le titre, où l'on en est.</summary>
        private DockPanel Entete(string droite)
        {
            var d = new DockPanel { LastChildFill = true };
            var retour = Bouton(Texte("📖  Mes souvenirs", 24, Encre, FontWeights.Bold), Color.FromArgb(0xEE, 0xFF, 0xFF, 0xFF));
            retour.Width = 300; retour.Margin = new Thickness(0, 0, 12, 4);
            retour.Click += (s, e) => { SoundFx.PopSound(); Speech.ScreenChanged(); Etagere(); };
            DockPanel.SetDock(retour, Dock.Left);
            d.Children.Add(retour);
            var compte = Texte(droite, 28, Colors.White, FontWeights.Bold);
            compte.VerticalAlignment = VerticalAlignment.Center; compte.Margin = new Thickness(12, 0, 8, 0);
            DockPanel.SetDock(compte, Dock.Right);
            d.Children.Add(compte);
            var titre = Texte(_s.Titre, 30, Colors.White, FontWeights.Black, TextAlignment.Center);
            titre.VerticalAlignment = VerticalAlignment.Center; titre.TextTrimming = TextTrimming.CharacterEllipsis; titre.TextWrapping = TextWrapping.NoWrap;
            d.Children.Add(titre);
            return d;
        }

        // ------------------------------------------------------------------
        //  L'étagère
        // ------------------------------------------------------------------
        private void Etagere()
        {
            _suite.Stop();
            _s = null;
            _fond.Children.Clear();
            Background = _clair;
            _tous = LivreDeVie.Tous();
            bool passeport = !Passeport.Vide; int nombre = _tous.Count + (passeport ? 1 : 0);
            if (_debut >= nombre) _debut = 0;
            _page.Children.Clear();
            var dock = new DockPanel { Margin = new Thickness(24, 14, 24, 18) };
            var tete = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(8, 0, 0, 12) };
            tete.Children.Add(Texte("📖 Ma vie", 48, Encre, FontWeights.Black));
            if (_tous.Count > 0)
            {
                var n = Texte(_tous.Count + (_tous.Count > 1 ? " souvenirs" : " souvenir"), 24, Gris, FontWeights.SemiBold);
                n.VerticalAlignment = VerticalAlignment.Bottom; n.Margin = new Thickness(18, 0, 0, 10);
                tete.Children.Add(n);
            }
            var haut = new DockPanel();
            var plus = CoinParents.PetitPlus("Ajouter", "souvenir"); plus.VerticalAlignment = VerticalAlignment.Center; plus.Margin = new Thickness(0, 0, 4, 10);
            DockPanel.SetDock(plus, Dock.Right); haut.Children.Add(plus); haut.Children.Add(tete);
            DockPanel.SetDock(haut, Dock.Top);
            dock.Children.Add(haut);
            _page.Children.Add(dock);

            if (nombre == 0)
            {
                var vide = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, -40, 0, 0) };
                var em = Art.ForEmoji("📷", 130);
                if (em != null) { em.HorizontalAlignment = HorizontalAlignment.Center; vide.Children.Add(em); }
                vide.Children.Add(Texte("Mon cahier de vie est encore vide.", 40, Encre, FontWeights.Black, TextAlignment.Center));
                var aide = Texte("Un adulte peut y mettre des photos, avec « Ajouter »,\nen haut à droite.", 24, Gris, FontWeights.SemiBold, TextAlignment.Center);
                aide.Margin = new Thickness(0, 14, 0, 0);
                vide.Children.Add(aide);
                dock.Children.Add(vide);
                return;
            }

            if (nombre > ParEcran)
            {
                var avant = Fleche("◀", _debut > 0, () => { _debut = Math.Max(0, _debut - ParEcran); Etagere(); }, false);
                var apres = Fleche("▶", _debut + ParEcran < nombre, () => { _debut += ParEcran; Etagere(); }, false);
                avant.Margin = new Thickness(0, 30, 12, 30); apres.Margin = new Thickness(12, 30, 0, 30);
                DockPanel.SetDock(avant, Dock.Left); DockPanel.SetDock(apres, Dock.Right);
                dock.Children.Add(avant); dock.Children.Add(apres);
            }
            var grille = new UniformGrid { Columns = ParEcran, Rows = 1 };
            if (passeport && _debut == 0) grille.Children.Add(CartePasseport());
            foreach (var s in _tous.Skip(Math.Max(0, _debut - (passeport ? 1 : 0))).Take(ParEcran - grille.Children.Count)) grille.Children.Add(Carte(s));
            while (grille.Children.Count < ParEcran) grille.Children.Add(new Border());
            dock.Children.Add(grille);
        }

        private Button Carte(LivreDeVie.Souvenir s)
        {
            const double l = 300;
            var photo = new Border { CornerRadius = new CornerRadius(24), Width = l, Height = 280, Background = B(Lavande) };
            var img = LivreDeVie.Image(s.Couverture, 600);
            if (img != null) photo.Background = new ImageBrush(img) { Stretch = Stretch.UniformToFill };
            var haut = new Grid();
            haut.Children.Add(photo);
            if (!s.Lu)
                haut.Children.Add(new Border
                {
                    Background = B(Jaune), CornerRadius = new CornerRadius(18), Padding = new Thickness(14, 3, 14, 5), Margin = new Thickness(12),
                    HorizontalAlignment = HorizontalAlignment.Left, VerticalAlignment = VerticalAlignment.Top,
                    Child = Texte("Nouveau !", 22, Encre, FontWeights.Black),
                });
            var ligne = new DockPanel { Width = l, Margin = new Thickness(0, 12, 0, 0) };
            var em = Art.ForEmoji(s.Emoji, 44);
            if (em != null) { em.Margin = new Thickness(0, 0, 10, 0); em.VerticalAlignment = VerticalAlignment.Top; DockPanel.SetDock(em, Dock.Left); ligne.Children.Add(em); }
            var titre = Texte(s.Titre, 28, Encre, FontWeights.Bold);
            titre.MaxHeight = 76; titre.TextTrimming = TextTrimming.CharacterEllipsis;
            ligne.Children.Add(titre);
            var date = Texte(Jour(s.Date), 20, Gris, FontWeights.SemiBold);
            date.Width = l; date.Margin = new Thickness(0, 4, 0, 4);
            var pile = new StackPanel();
            pile.Children.Add(haut);
            pile.Children.Add(ligne);
            pile.Children.Add(date);
            var b = Bouton(pile, Colors.White);
            b.Margin = new Thickness(12, 0, 12, 0);
            b.Click += (o, e) => { SoundFx.PopSound(); Ouvrir(s); };
            AutomationProperties.SetName(b, s.Titre);
            return b;
        }

        // ------------------------------------------------------------------
        //  Un souvenir ouvert : une page par photo
        // ------------------------------------------------------------------
        private void Ouvrir(LivreDeVie.Souvenir s)
        {
            _s = s;
            _ip = 0;
            LivreDeVie.MarquerLu(s);
            PageLivre();
        }

        private void PageLivre()
        {
            _suite.Stop();
            if (_s == null || _s.Pages.Count == 0) { Etagere(); return; }
            var p = _s.Pages[_ip];
            Speech.ScreenChanged(); // la phrase de la page quittée se tait : on entendait l'ancienne page sur la nouvelle
            _page.Children.Clear();
            FondPhoto(p.Chemin);

            var g = new Grid { Margin = new Thickness(14, 10, 14, 12) };
            g.RowDefinitions.Add(new RowDefinition { Height = new GridLength(72) });
            g.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            g.RowDefinitions.Add(new RowDefinition { Height = new GridLength(p.JeDis.Count > 0 ? 124 : 0) });
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(116) });
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(116) });

            var tete = Entete((_ip + 1) + " / " + _s.Pages.Count);
            Grid.SetColumnSpan(tete, 3);
            g.Children.Add(tete);

            var avant = Fleche("◀", _ip > 0, () => { _ip--; PageLivre(); }, true);
            var apres = Fleche("▶", true, () =>
            {
                if (_ip < _s.Pages.Count - 1) { _ip++; PageLivre(); }
                else if (_s.Questions.Count > 0) { _iq = 0; Question(); }
                else Fin();
            }, true);
            avant.Margin = new Thickness(0, 40, 12, 40); apres.Margin = new Thickness(12, 40, 0, 40);
            Grid.SetRow(avant, 1); Grid.SetRow(apres, 1); Grid.SetColumn(apres, 2);
            g.Children.Add(avant); g.Children.Add(apres);

            // Au centre : la photo, et la phrase sur sa carte blanche.
            var centre = new Grid();
            centre.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            centre.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(370) });
            var photo = Bouton(Photo(p.Chemin, 610, p.JeDis.Count > 0 ? 360 : 470), Colors.White);
            photo.HorizontalAlignment = HorizontalAlignment.Center; photo.VerticalAlignment = VerticalAlignment.Center;
            photo.Click += (s, e) => Speech.Say(p.Texte);       // regarder la photo : la phrase est relue
            AutomationProperties.SetName(photo, p.Texte);
            centre.Children.Add(photo);
            var carte = new Border { Background = B(Color.FromArgb(0xF4, 0xFF, 0xFF, 0xFF)), CornerRadius = new CornerRadius(30), Padding = new Thickness(22, 20, 22, 22), Margin = new Thickness(14, 0, 0, 0), VerticalAlignment = VerticalAlignment.Center };
            var pile = new StackPanel();
            var picto = Picto(p.Mot, null, 104, p.Texte);
            if (picto != null) { picto.HorizontalAlignment = HorizontalAlignment.Center; picto.Margin = new Thickness(0, 0, 0, 10); pile.Children.Add(picto); }
            pile.Children.Add(Texte(p.Texte, p.Texte.Length > 70 ? 28 : 34, Encre, FontWeights.SemiBold, TextAlignment.Center));
            carte.Child = pile;
            Grid.SetColumn(carte, 1);
            centre.Children.Add(carte);
            Grid.SetRow(centre, 1); Grid.SetColumn(centre, 1);
            g.Children.Add(centre);

            // En bas : « Je dis », ce que l'enfant peut dire de cette page.
            if (p.JeDis.Count > 0)
            {
                var bas = new DockPanel { Margin = new Thickness(0, 10, 124, 0) };      // à droite, la place de « Parler »
                var dis = Texte("💬\nJe dis", 22, Colors.White, FontWeights.Bold, TextAlignment.Center);
                dis.VerticalAlignment = VerticalAlignment.Center; dis.Margin = new Thickness(0, 0, 12, 0);
                DockPanel.SetDock(dis, Dock.Left);
                bas.Children.Add(dis);
                var rang = new UniformGrid { Columns = p.JeDis.Count, Rows = 1 };
                foreach (var d in p.JeDis)
                {
                    var contenu = new StackPanel { Orientation = Orientation.Horizontal };
                    var pd = Picto(d.Mot, d.Emoji, 70, d.Texte);
                    if (pd != null) { pd.Margin = new Thickness(0, 0, 12, 0); pd.VerticalAlignment = VerticalAlignment.Center; contenu.Children.Add(pd); }
                    var t = Texte(d.Texte, 26, Encre, FontWeights.Bold);
                    t.MaxWidth = pd != null ? 220 : 300; t.VerticalAlignment = VerticalAlignment.Center;
                    contenu.Children.Add(t);
                    var b = Bouton(new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, Margin = new Thickness(6, 2, 6, 2), Child = contenu }, Lavande);      // une phrase longue rapetisse, elle n'est pas coupée
                    b.Click += (s, e) => Speech.SayAlways(d.Texte);
                    AutomationProperties.SetName(b, d.Texte);
                    rang.Children.Add(b);
                }
                bas.Children.Add(rang);
                Grid.SetRow(bas, 2); Grid.SetColumn(bas, 1);
                g.Children.Add(bas);
            }
            _page.Children.Add(g);
            Speech.Say(p.Texte);
        }

        // ------------------------------------------------------------------
        //  Les questions de la fin
        // ------------------------------------------------------------------
        private void Question()
        {
            _suite.Stop();
            if (_s == null) return;
            if (_iq >= _s.Questions.Count) { Fin(); return; }
            var q = _s.Questions[_iq];
            Speech.ScreenChanged();
            _page.Children.Clear();
            FondPhoto(_s.Couverture);

            var g = new Grid { Margin = new Thickness(14, 10, 14, 16) };
            g.RowDefinitions.Add(new RowDefinition { Height = new GridLength(72) });
            g.RowDefinitions.Add(new RowDefinition { Height = new GridLength(108) });
            g.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            g.Children.Add(Entete("❓ " + (_iq + 1) + " / " + _s.Questions.Count));

            var ligne = new DockPanel { Margin = new Thickness(120, 6, 0, 6) };
            var reecoute = Bouton(Texte("🔊", 40, Encre, FontWeights.Bold, TextAlignment.Center), Color.FromArgb(0xEE, 0xFF, 0xFF, 0xFF));
            reecoute.Width = 110;
            reecoute.Click += (s, e) => Speech.Say(q.Texte);
            AutomationProperties.SetName(reecoute, "Réécouter la question");
            DockPanel.SetDock(reecoute, Dock.Right);
            ligne.Children.Add(reecoute);
            var texte = Texte(q.Texte, 42, Colors.White, FontWeights.Black, TextAlignment.Center);
            texte.VerticalAlignment = VerticalAlignment.Center;
            ligne.Children.Add(texte);
            Grid.SetRow(ligne, 1);
            g.Children.Add(ligne);

            var choix = new UniformGrid { Rows = 1, Margin = new Thickness(60, 8, 60, 0) };
            if (q.Photo)
            {
                var autres = _s.Pages.Select(p => p.Chemin).Where(c => !string.Equals(c, q.Chemin, StringComparison.OrdinalIgnoreCase)).OrderBy(_ => _rng.Next()).Take(2);
                var toutes = autres.Concat(new[] { q.Chemin }).OrderBy(_ => _rng.Next()).ToList();
                choix.Columns = toutes.Count;
                foreach (var c in toutes)
                {
                    bool juste = string.Equals(c, q.Chemin, StringComparison.OrdinalIgnoreCase);
                    var b = Bouton(Photo(c, toutes.Count > 2 ? 330 : 440, 330), Colors.White);
                    b.Margin = new Thickness(12, 0, 12, 0);
                    b.Click += (s, e) => Repondre(b, juste);
                    AutomationProperties.SetName(b, "Photo");
                    choix.Children.Add(b);
                }
            }
            else
            {
                choix.Columns = q.Choix.Count;
                for (int i = 0; i < q.Choix.Count; i++)
                {
                    var c = q.Choix[i];
                    bool juste = i == q.Bonne;
                    var pile = new StackPanel();
                    var pc = Picto(c.Mot, c.Emoji, 150, c.Texte);
                    if (pc != null) { pc.HorizontalAlignment = HorizontalAlignment.Center; pile.Children.Add(pc); }
                    var t = Texte(c.Texte, 34, Encre, FontWeights.Bold, TextAlignment.Center);
                    t.MaxWidth = 300; t.Margin = new Thickness(0, 10, 0, 0);
                    pile.Children.Add(t);
                    var b = Bouton(pile, Colors.White);
                    b.Margin = new Thickness(14, 0, 14, 0);
                    b.Click += (s, e) => { Speech.Say(c.Texte); Repondre(b, juste); };
                    AutomationProperties.SetName(b, c.Texte);
                    choix.Children.Add(b);
                }
            }
            Grid.SetRow(choix, 2);
            g.Children.Add(choix);
            _page.Children.Add(g);
            Speech.Say(q.Texte);
        }

        private void Repondre(Button b, bool juste)
        {
            if (_suite.IsEnabled) return;
            if (juste)
            {
                GameKit.Success();
                Speech.Say("Bravo !");
                b.BorderBrush = B(Vert);
                b.BorderThickness = new Thickness(8);
                CelebrationKit.Play(_fete);
                _suite.Start();
            }
            else
            {
                Speech.Say("Essaie encore !");
                b.IsEnabled = false;
                b.Opacity = 0.35;
            }
        }

        // ------------------------------------------------------------------
        //  La fin
        // ------------------------------------------------------------------
        private void Fin()
        {
            _suite.Stop();
            if (_s == null) { Etagere(); return; }
            Speech.ScreenChanged();
            _page.Children.Clear();
            FondPhoto(_s.Couverture);
            var pile = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            var em = Art.ForEmoji("🎉", 110);
            if (em != null) { em.HorizontalAlignment = HorizontalAlignment.Center; pile.Children.Add(em); }
            pile.Children.Add(Texte(_s.Titre, 46, Colors.White, FontWeights.Black, TextAlignment.Center));
            var sous = Texte("C'est la fin de mon souvenir.", 28, Color.FromRgb(0xE4, 0xDC, 0xFF), FontWeights.SemiBold, TextAlignment.Center);
            sous.Margin = new Thickness(0, 6, 0, 30);
            pile.Children.Add(sous);
            var rang = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
            var relire = Bouton(Texte("🔁  Relire", 34, Encre, FontWeights.Bold), Jaune);
            relire.Width = 320; relire.Height = 130; relire.Margin = new Thickness(0, 0, 24, 0);
            relire.Click += (s, e) => { SoundFx.PopSound(); _ip = 0; PageLivre(); };
            var autres = Bouton(Texte("📖  Mes souvenirs", 34, Encre, FontWeights.Bold), Colors.White);
            autres.Width = 380; autres.Height = 130;
            autres.Click += (s, e) => { SoundFx.PopSound(); Etagere(); };
            rang.Children.Add(relire);
            rang.Children.Add(autres);
            pile.Children.Add(rang);
            _page.Children.Add(pile);
            Speech.Say("C'est fini !");
        }
    }
}

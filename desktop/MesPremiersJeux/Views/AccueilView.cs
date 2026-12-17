using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using System.Windows.Threading;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// 🏠 L'ACCUEIL : la première page quand l'application s'ouvre. Une page calme : « Bonjour Laura ! », la date,
    /// et LES RENDEZ-VOUS DU JOUR, chacun derrière sa grande porte arrondie : dire bonjour, l'ami du jour (un ami
    /// différent chaque jour, présenté par Eyzi), et, selon la saison, le calendrier de l'Avent et la lettre au
    /// Père Noël, ou une surprise. Les quatre mondes (Jouer, Apprendre, Créer, Parler) sont dans la barre du haut.
    /// Le fond est une couleur douce qui change avec l'heure (matin, journée, soir, nuit) ; rien ne bouge tant
    /// qu'on ne regarde pas une porte.
    /// </summary>
    public sealed class AccueilView : UserControl
    {
        /// <summary>Aller ailleurs (« avent », « lettre », un onglet…).</summary>
        public event Action<string> Navigate;

        // La page est dessinée sur 1280 × 612 (la tablette en 1920 × 1080 à 150 %, sous la barre du haut), puis mise à la taille de la fenêtre.
        private const double Largeur = 1280, Hauteur = 612;
        private static readonly Color Bleu = Color.FromRgb(0x49, 0xB6, 0xF2), Jaune = Color.FromRgb(0xFF, 0xC5, 0x3D),
            Rouge = Color.FromRgb(0xEF, 0x53, 0x50), Kraft = Color.FromRgb(0xE0, 0xA5, 0x6A), Corail = Color.FromRgb(0xFF, 0x7A, 0x59),
            Rose = Color.FromRgb(0xF2, 0x6B, 0x8A);

        private readonly Grid _fond = new Grid { IsHitTestVisible = false };
        private readonly Canvas _fx = new Canvas { IsHitTestVisible = false };
        private readonly StackPanel _rang = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
        private readonly List<Arche> _arches = new List<Arche>();
        private Arche _aAmi, _aAvent, _aLettre, _aSurprise;

        private TextBlock _hello, _dateNum, _dateTexte, _amiNom, _aventNum;
        private FrameworkElement _aventPastille;
        private readonly Grid _amiHote = new Grid();
        private FrameworkElement _amiImage;
        private Amis.Ami _ami;
        private DateTime _jour = DateTime.MinValue;      // le jour affiché (la page se met à jour toute seule à minuit)
        private int _teinte = -1;                        // 0 matin · 1 journée · 2 soir · 3 nuit
        private bool _jouer = true;

        private readonly DispatcherTimer _clock = new DispatcherTimer { Interval = TimeSpan.FromSeconds(30) };
        private DateTime _lastHello = DateTime.MinValue;
        private readonly Random _rng = new Random();

        public AccueilView()
        {
            var root = new Grid();
            Content = root;
            root.Children.Add(_fond);

            ReadName();

            // « Bonjour Laura ! » à gauche, la date à droite.
            _hello = new TextBlock { FontSize = 54, FontWeight = FontWeights.Normal, VerticalAlignment = VerticalAlignment.Center };
            var entete = new Grid { Height = 66, Margin = new Thickness(11, 0, 11, 10) };
            entete.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            entete.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            entete.Children.Add(new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, HorizontalAlignment = HorizontalAlignment.Left, Margin = new Thickness(0, 0, 18, 0), Child = _hello });
            var date = PastilleDate();
            Grid.SetColumn(date, 1);
            entete.Children.Add(date);

            // Les rendez-vous du jour : une grande porte chacun.
            _rang.Children.Add(PorteBonjour());
            _rang.Children.Add(PorteAmi());
            _rang.Children.Add(PorteAvent());
            _rang.Children.Add(PorteLettre());
            _rang.Children.Add(PorteSurprise());
            // (l'en-tête prend la largeur du rang de portes : le bonjour s'aligne sur la première, la date sur la dernière)
            _rang.SizeChanged += (s, e) => entete.Width = Math.Max(520, _rang.ActualWidth - 22);

            var colonne = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(0, 14, 0, 0) };
            colonne.Children.Add(entete);
            colonne.Children.Add(_rang);
            var page = new Grid { Width = Largeur, Height = Hauteur };
            page.Children.Add(colonne);
            root.Children.Add(new Viewbox { Stretch = Stretch.Uniform, Child = page });
            root.Children.Add(_fx);

            MettreLeJour();
            MettreLaTeinte(false);

            // Le regard sur une porte : elle se soulève et Eyzi s'anime. (À la souris et au doigt, la porte le sait toute seule.)
            Gaze.GazeFeed.Sample += SurRegard;
            IsVisibleChanged += (s, e) => { if (!IsVisible) foreach (var a in _arches) a.Reposer(); };

            // L'heure tourne : la couleur du fond suit le moment de la journée, et à minuit la page passe au jour suivant.
            _clock.Tick += (s, e) => { MettreLeJour(); MettreLaTeinte(IsVisible); };
            _clock.Start();

            // Le bonjour à voix haute, à l'arrivée sur la page (pas plus d'une fois par heure).
            IsVisibleChanged += (s, e) =>
            {
                if (!(bool)e.NewValue) return;
                RefreshName(); // le prénom des réglages, même changé en cours de route
                MettreLeJour();
                MettreLaTeinte(false);
                if ((DateTime.Now - _lastHello).TotalMinutes < 60) return;
                _lastHello = DateTime.Now;
                var t = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(600) };
                t.Tick += (s2, e2) =>
                {
                    t.Stop();
                    if (!IsVisible) return; // déjà parti ailleurs : la narration de l'accueil ne se joue pas
                    var d = DateTime.Now;
                    Speech.Say(Hello(d) + " " + _name + " ! Aujourd'hui, c'est " + DateText(d) + ". " +
                               SeasonText(d) + " " + SpecialSay(d) + " L'ami du jour, c'est " + Amis.DuJour(d).Nom + " !");
                };
                t.Start();
            };
        }

        // ------------------------------------------------------------------
        //  Le jour et l'heure
        // ------------------------------------------------------------------

        /// <summary>Tout ce qui dépend du jour : le bonjour, la date, l'ami du jour, la case du calendrier.</summary>
        private void MettreLeJour()
        {
            var d = DateTime.Now;
            _hello.Text = Hello(d) + " " + _name + " !";
            if (d.Date == _jour) return;
            _jour = d.Date;
            _dateNum.Text = d.Day.ToString();
            _dateTexte.Text = Cap(DateText(d));

            _ami = Amis.DuJour(d);
            string nom = EnDeuxLignes(Cap(_ami.Nom));
            _amiNom.Text = nom;
            _amiNom.FontSize = nom.IndexOf('\n') < 0 ? 24 : 22;
            _amiImage = Art.Visual(_ami.Img, "🐾", 204);
            _amiHote.Children.Clear();
            _amiHote.Children.Add(_amiImage);

            int jour = Games.AventGame.Jour(d);
            _aventNum.Text = jour.ToString();
            _aventPastille.Visibility = jour >= 1 ? Visibility.Visible : Visibility.Collapsed;
            MontreAvent(_jouer);
        }

        private static int TeinteDeLHeure()
        {
            int h = DateTime.Now.Hour;
            return h < 6 || h >= 21 ? 3 : h < 11 ? 0 : h < 17 ? 1 : 2;
        }

        /// <summary>Le fond : une couleur douce et deux ou trois grandes taches de lumière, selon le moment de la journée.</summary>
        private void MettreLaTeinte(bool enDouceur)
        {
            int t = TeinteDeLHeure();
            if (t == _teinte) return;
            _teinte = t;
            _hello.Foreground = new SolidColorBrush(t == 3 ? Colors.White : Mondes.Sombre);
            var nouveau = Fond(t);
            var anciens = _fond.Children.Cast<UIElement>().ToList();
            _fond.Children.Add(nouveau);
            if (!enDouceur || anciens.Count == 0) { foreach (var a in anciens) _fond.Children.Remove(a); return; }
            var fondu = new DoubleAnimation(0, 1, TimeSpan.FromSeconds(2));
            fondu.Completed += (s, e) => { foreach (var a in anciens) _fond.Children.Remove(a); };
            nouveau.BeginAnimation(UIElement.OpacityProperty, fondu);
        }

        private static FrameworkElement Fond(int teinte)
        {
            // (au centre x, y ; rayons x, y, en parts de la page ; la couleur ; sa force)
            Color fond;
            (double X, double Y, double Rx, double Ry, Color C, double Force)[] taches;
            switch (teinte)
            {
                case 0:      // le matin : crème et abricot
                    fond = Color.FromRgb(0xFF, 0xF8, 0xEE);
                    taches = new[] { (0.12, 0.14, 0.38, 0.53, Color.FromRgb(0xFF, 0xBE, 0x78), 0.30), (0.92, 0.88, 0.39, 0.57, Rose, 0.14) };
                    break;
                case 2:      // le soir : rose et violet
                    fond = Color.FromRgb(0xF3, 0xEC, 0xFB);
                    taches = new[] { (0.14, 0.14, 0.38, 0.53, Rose, 0.22), (0.90, 0.90, 0.42, 0.59, Mondes.Parler, 0.22) };
                    break;
                case 3:      // la nuit : bleu nuit
                    fond = Color.FromRgb(0x24, 0x1B, 0x45);
                    taches = new[] { (0.16, 0.12, 0.38, 0.53, Mondes.Parler, 0.42), (0.88, 0.92, 0.42, 0.59, Color.FromRgb(0x2E, 0x78, 0xC8), 0.30) };
                    break;
                default:     // la journée : presque blanc, une touche de chaque monde
                    fond = Color.FromRgb(0xF9, 0xF6, 0xFE);
                    taches = new[] { (0.10, 0.16, 0.34, 0.48, Mondes.Jouer, 0.13), (0.94, 0.88, 0.39, 0.57, Mondes.Parler, 0.12), (0.82, 0.10, 0.28, 0.43, Mondes.Apprendre, 0.10) };
                    break;
            }
            var g = new Grid { IsHitTestVisible = false, Background = new SolidColorBrush(fond) };
            foreach (var t in taches)
            {
                var b = new RadialGradientBrush { Center = new Point(t.X, t.Y), GradientOrigin = new Point(t.X, t.Y), RadiusX = t.Rx, RadiusY = t.Ry };
                b.GradientStops.Add(new GradientStop(Color.FromArgb((byte)(255 * t.Force), t.C.R, t.C.G, t.C.B), 0));
                b.GradientStops.Add(new GradientStop(Color.FromArgb(0, t.C.R, t.C.G, t.C.B), 1));
                g.Children.Add(new Rectangle { Fill = b });
            }
            return g;
        }

        // ------------------------------------------------------------------
        //  Les morceaux
        // ------------------------------------------------------------------

        /// <summary>Une pastille blanche, avec son ombre à plat dessous.</summary>
        private static Grid Pastille(UIElement dedans, double hauteur, Thickness marges, double largeurMin = 0)
        {
            var g = new Grid { Height = hauteur + 4, MinWidth = largeurMin };
            g.Children.Add(new Border { CornerRadius = new CornerRadius(hauteur / 2), Background = new SolidColorBrush(Color.FromArgb(0x26, 0x3B, 0x2A, 0x5A)), Margin = new Thickness(0, 4, 0, 0) });
            g.Children.Add(new Border { CornerRadius = new CornerRadius(hauteur / 2), Background = Brushes.White, Margin = new Thickness(0, 0, 0, 4), Padding = marges, Child = dedans });
            return g;
        }

        private FrameworkElement PastilleDate()
        {
            _dateNum = new TextBlock { FontSize = 19, FontWeight = FontWeights.Normal, Foreground = Brushes.White, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            _dateTexte = new TextBlock { FontSize = 22, FontWeight = FontWeights.Normal, Foreground = new SolidColorBrush(Mondes.Sombre), VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(10, 0, 0, 0) };
            var ligne = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            ligne.Children.Add(new Border { Width = 34, Height = 34, CornerRadius = new CornerRadius(17), Background = new SolidColorBrush(Rose), Child = _dateNum });
            ligne.Children.Add(_dateTexte);
            var p = Pastille(ligne, 46, new Thickness(8, 0, 20, 0));
            p.VerticalAlignment = VerticalAlignment.Center;
            return p;
        }

        private Arche Porte(double largeur, string nom, Color couleur)
        {
            var a = new Arche(largeur, nom, couleur);
            _arches.Add(a);
            return a;
        }

        /// <summary>Pose un élément dans une porte, à (gauche, haut) ; il peut dépasser de la porte sans être coupé.</summary>
        private static void Poser(Arche a, FrameworkElement e, double gauche, double haut)
        {
            e.HorizontalAlignment = HorizontalAlignment.Left;
            e.VerticalAlignment = VerticalAlignment.Top;
            e.Margin = new Thickness(gauche, haut, -400, -200);
            a.Scene.Children.Add(e);
        }

        // 👋 DIRE BONJOUR : la porte parle POUR l'enfant. Avec les photos de la famille (Contenu\Famille), chaque
        // regard salue quelqu'un d'autre (« Bonjour Papa ! », sa photo dans un médaillon), puis tout le monde.
        private string _name = "Laura";

        private void ReadName()
        {
            string n = (Settings.Load().ChildName ?? "").Trim();
            _name = n.Length == 0 ? "Laura" : n;
        }

        /// <summary>Relit le prénom des réglages et met la page à jour.</summary>
        public void RefreshName()
        {
            ReadName();
            if (_hello != null) _hello.Text = Hello(DateTime.Now) + " " + _name + " !";
        }

        private Button PorteBonjour()
        {
            var a = Porte(200, "Bonjour !", Bleu);
            a.Film("bonjour");

            // Le médaillon : la photo de la personne à qui l'on dit bonjour, en haut à droite de la porte.
            var photo = new Ellipse { Width = 98, Height = 98 };
            var medaillon = new Grid { Width = 108, Height = 108, Visibility = Visibility.Collapsed, RenderTransformOrigin = new Point(0.5, 0.5) };
            medaillon.Children.Add(new Ellipse { Fill = new SolidColorBrush(Color.FromArgb(0x30, 0x2A, 0x1C, 0x4E)), Margin = new Thickness(0, 4, 0, -4) });
            medaillon.Children.Add(new Ellipse { Fill = Brushes.White });
            medaillon.Children.Add(photo);
            Poser(a, medaillon, 106, 22);
            var cache = new DispatcherTimer { Interval = TimeSpan.FromSeconds(7) };
            cache.Tick += (s, e) => { cache.Stop(); medaillon.Visibility = Visibility.Collapsed; };
            IsVisibleChanged += (s, e) => { if (!IsVisible) { cache.Stop(); medaillon.Visibility = Visibility.Collapsed; } };

            List<(string Name, string Path)> family;
            try { family = UserContent.LoadFamily().Take(8).ToList(); } catch { family = new List<(string, string)>(); }
            int turn = -1;
            a.Bouton.Click += (s, e) =>
            {
                SoundFx.PopSound();
                string hello = Hello(DateTime.Now);
                string text;
                ImageSource portrait = null;
                if (family.Count > 0)
                {
                    turn = (turn + 1) % (family.Count + 1);
                    if (turn < family.Count)
                    {
                        var f = family[turn];
                        text = hello + " " + Cap(f.Name) + " !";
                        try { portrait = UserContent.LoadBitmap(f.Path, 400); } catch { portrait = null; }
                    }
                    else text = hello + " tout le monde ! C'est " + _name + " !";
                }
                else
                {
                    string[] v = { hello + " !", "Coucou !", hello + " tout le monde !", hello + ", c'est " + _name + " !" };
                    turn = (turn + 1) % v.Length;
                    text = v[turn];
                }
                cache.Stop();
                if (portrait != null)
                {
                    photo.Fill = new ImageBrush(portrait) { Stretch = Stretch.UniformToFill };
                    medaillon.Visibility = Visibility.Visible;
                    Bounce(medaillon);
                    cache.Start();
                }
                else medaillon.Visibility = Visibility.Collapsed;
                Speech.Say(text);
                GazeStats.RecordComm("bonjour");
            };
            return a.Bouton;
        }

        // 🐾 L'AMI DU JOUR : la porte la plus large. Eyzi le présente de la main ; un regard, et on entend qui il est.
        private Button PorteAmi()
        {
            var a = _aAmi = Porte(440, "L'ami du jour", Jaune);
            a.Film("presente", 262, 287, -12, Arche.Sol - 262.6);      // (ses pieds sont à 91,5 % de cette image-là)
            a.Ombre(324, 150);
            _amiHote.Width = 204; _amiHote.Height = 204;
            Poser(a, _amiHote, 222, Arche.Sol - 198);

            // Son nom, sur une étiquette un peu penchée : sur une ligne, ou sur deux quand il est long (« Le bonhomme / de pain
            // d'épices »). L'étiquette suit la hauteur du texte, et elle rétrécit encore s'il le faut.
            _amiNom = new TextBlock { FontSize = 24, FontWeight = FontWeights.Normal, Foreground = new SolidColorBrush(Mondes.Sombre), TextAlignment = TextAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            var pastille = new Grid { MinHeight = 48 };
            pastille.Children.Add(new Border { CornerRadius = new CornerRadius(22), Background = new SolidColorBrush(Color.FromArgb(0x26, 0x3B, 0x2A, 0x5A)), Margin = new Thickness(0, 4, 0, 0) });
            pastille.Children.Add(new Border { CornerRadius = new CornerRadius(22), Background = Brushes.White, Margin = new Thickness(0, 0, 0, 4), Padding = new Thickness(18, 4, 18, 4), Child = _amiNom });
            var etiquette = new Viewbox
            {
                Width = 216, Height = 66, Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly,
                Child = pastille,
                RenderTransform = new RotateTransform(-3), RenderTransformOrigin = new Point(0.5, 0.5),
            };
            Poser(a, etiquette, 216, 33);

            a.Regard += oui => { if (oui) Sautiller(_amiImage); };
            a.Bouton.Click += (s, e) =>
            {
                Bounce(_amiImage);
                SoundFx.PopSound();
                Speech.Say("L'ami du jour, c'est " + _ami.Nom + " ! " + _ami.Phrase);
            };
            return a.Bouton;
        }

        // 🎄 LE CALENDRIER DE L'AVENT (en saison) : Eyzi secoue son cadeau ; la pastille dit la case du jour.
        private Button PorteAvent()
        {
            var a = _aAvent = Porte(200, "Le calendrier", Rouge);
            a.Film("avent");
            _aventNum = new TextBlock { FontSize = 28, FontWeight = FontWeights.Normal, Foreground = new SolidColorBrush(Mondes.Sombre), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            _aventPastille = Pastille(_aventNum, 54, new Thickness(10, 0, 10, 0), 54);
            Poser(a, _aventPastille, -12, 150);
            a.Bouton.Click += (s, e) => { SoundFx.PopSound(); Navigate?.Invoke("avent"); };
            return a.Bouton;
        }

        // ✉️ LA LETTRE AU PÈRE NOËL (même saison).
        private Button PorteLettre()
        {
            var a = _aLettre = Porte(200, "La lettre", Kraft);
            a.Film("lettre");
            a.Bouton.Click += (s, e) => { SoundFx.PopSound(); Navigate?.Invoke("lettre"); };
            return a.Bouton;
        }

        // 🎁 LA SURPRISE (le reste de l'année) : un regard, et le ciel se remplit (feu d'artifice, confettis…).
        private Button PorteSurprise()
        {
            var a = _aSurprise = Porte(200, "Surprise !", Corail);
            a.Film("surprise");
            a.Bouton.Click += (s, e) =>
            {
                SoundFx.PopSound();
                CelebrationKit.Play(_fx);
                string[] wow = { "Ooooh !", "Waouh !", "Regarde le ciel !", "Que c'est beau !", "Encore ?", "Tadaaa !" };
                Speech.Say(wow[_rng.Next(wow.Length)]);
            };
            return a.Bouton;
        }

        /// <summary>Pendant sa saison, si le monde Jouer est compris, le calendrier de l'Avent et la lettre au Père Noël
        /// prennent la place de la porte « Surprise ! ».</summary>
        private void MontreAvent(bool jouer)
        {
            if (_aAvent == null || _aLettre == null || _aSurprise == null) return;
            bool avent = jouer && Games.AventGame.EnSaison(DateTime.Now);
            _aAvent.Bouton.Visibility = _aLettre.Bouton.Visibility = avent ? Visibility.Visible : Visibility.Collapsed;
            _aSurprise.Bouton.Visibility = avent ? Visibility.Collapsed : Visibility.Visible;
        }

        /// <summary>Selon la licence : sans le monde Jouer, pas de calendrier ni de lettre (ce sont des jeux).</summary>
        public void SetWorlds(bool jouer, bool apprendre, bool parler)
        {
            _jouer = jouer;
            MontreAvent(jouer);
        }

        private DateTime _regardVu = DateTime.MinValue;
        private void SurRegard(Point ecran, bool valide)
        {
            if (!Dispatcher.CheckAccess()) { Dispatcher.BeginInvoke(new Action(() => SurRegard(ecran, valide))); return; }
            var maintenant = DateTime.Now;
            if ((maintenant - _regardVu).TotalMilliseconds < 100) return;      // dix fois par seconde suffisent
            _regardVu = maintenant;
            // pas quand une surcouche est posée par-dessus (Parler, l'écoute, le repos, une fenêtre de réglage)
            if (!valide || !IsVisible || Gaze.GazeTargets.ModalRoot != null || Gaze.GazeGate.IsPaused || Repos.EnRepos) return;
            foreach (var a in _arches)
            {
                if (!a.Contient(ecran)) continue;
                if (!a.Regardee) foreach (var autre in _arches) if (autre != a) autre.Oublier();
                a.Vue();
                break;
            }
        }

        private static void Bounce(FrameworkElement el)
        {
            if (el == null) return;
            var sc = new ScaleTransform(1, 1);
            el.RenderTransform = sc;
            el.RenderTransformOrigin = new Point(0.5, 0.5);
            var a = new DoubleAnimation(1, 1.25, TimeSpan.FromMilliseconds(180)) { AutoReverse = true, EasingFunction = new BounceEase { Bounces = 2, Bounciness = 3 } };
            sc.BeginAnimation(ScaleTransform.ScaleXProperty, a);
            sc.BeginAnimation(ScaleTransform.ScaleYProperty, a);
        }

        /// <summary>Un petit saut sur place (l'ami du jour, quand le regard arrive sur sa porte).</summary>
        private static void Sautiller(FrameworkElement el)
        {
            if (el == null) return;
            var t = new TranslateTransform();
            el.RenderTransform = t;
            t.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(0, -14, TimeSpan.FromMilliseconds(170)) { AutoReverse = true, EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut } });
        }

        // ------------------------------------------------------------------
        //  Les mots du jour
        // ------------------------------------------------------------------
        private static readonly CultureInfo Fr = new CultureInfo("fr-FR");

        private static string Hello(DateTime d) => d.Hour < 5 || d.Hour >= 18 ? "Bonsoir" : "Bonjour";

        private static string DateText(DateTime d) => d.ToString("dddd d MMMM", Fr).Replace(" 1 ", " 1er ");

        private static string Cap(string s) => s.Length == 0 ? s : char.ToUpper(s[0], Fr) + s.Substring(1);

        /// <summary>
        /// Un nom long (19 lettres et plus) passe sur deux lignes : il est coupé à l'espace qui équilibre le mieux les deux
        /// lignes, jamais après l'article du début ni après un petit mot (de, à, au, du…), qui reste avec la suite.
        /// « Le bonhomme de pain d'épices » → « Le bonhomme / de pain d'épices ».
        /// </summary>
        private static string EnDeuxLignes(string nom)
        {
            if (nom.Length < 19) return nom;
            int mieux = -1, score = int.MaxValue;
            for (int i = nom.IndexOf(' ') + 1; i > 0 && i < nom.Length; i++)
            {
                if (nom[i] != ' ') continue;
                if (i - nom.LastIndexOf(' ', i - 1) - 1 <= 2) continue;
                int s = Math.Max(i, nom.Length - i - 1);
                if (s < score) { score = s; mieux = i; }
            }
            return mieux < 0 ? nom : nom.Substring(0, mieux) + "\n" + nom.Substring(mieux + 1);
        }

        private static int Season(DateTime d)
        {
            int md = d.Month * 100 + d.Day;
            return md >= 1221 || md < 320 ? 0 : md < 621 ? 1 : md < 923 ? 2 : 3; // hiver, printemps, été, automne
        }

        private static string SeasonText(DateTime d) => new[]
        {
            "C'est l'hiver : il fait froid, on met un gros manteau !",
            "C'est le printemps : les fleurs poussent !",
            "C'est l'été : il fait chaud, youpi !",
            "C'est l'automne : les feuilles tombent des arbres !",
        }[Season(d)];

        private static string SpecialSay(DateTime d)
        {
            switch (d.Month * 100 + d.Day)
            {
                case 101: return "Bonne année !";
                case 1031: return "C'est Halloween ! Bouh !";
                case 1224: return "Demain, c'est Noël !";
                case 1225: return "Joyeux Noël !";
            }
            return d.DayOfWeek == DayOfWeek.Saturday || d.DayOfWeek == DayOfWeek.Sunday ? "C'est le week-end !" : "";
        }
    }
}

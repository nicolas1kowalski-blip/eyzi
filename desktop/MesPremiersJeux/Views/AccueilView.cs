using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Effects;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using System.Windows.Threading;
using MesPremiersJeux.Games;
using MesPremiersJeux.Lib;
using Path = System.Windows.Shapes.Path;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// 🏠 L'ACCUEIL, « LA MOSAÏQUE DU JOUR » : la première page quand l'application s'ouvre. En haut à gauche,
    /// « Bonjour Laura ! » et la date ; au milieu, en grand, L'AMI DU JOUR ; autour, sur des tuiles de couleur, les
    /// autres rendez-vous du jour : le jeu du jour, l'histoire du jour, mon humeur, et selon la saison le calendrier
    /// de l'Avent et la lettre au Père Noël (jusqu'au 25 décembre), ou une surprise et la chanson du jour.
    /// Chaque tuile est un bouton : un regard qui s'y attarde l'ouvre (le jeu, le livre, le piano…), et le bouton de
    /// retour de l'activité ramène ici. Le bonjour se regarde aussi : il dit bonjour POUR l'enfant, à chacun de la
    /// famille tour à tour (avec sa photo, si la famille en a mis), puis à tout le monde.
    /// Le fond est une couleur douce qui change avec l'heure ; rien ne bouge tant qu'on ne regarde pas une tuile.
    /// Les quatre mondes (Jouer, Apprendre, Créer, Parler) restent dans la barre du haut.
    /// </summary>
    public sealed class AccueilView : UserControl
    {
        /// <summary>Aller ailleurs : « avent », « lettre », « jeu:&lt;clé&gt; », « histoire:&lt;titre&gt; », « chanson:&lt;titre&gt; », « humeurs ».</summary>
        public event Action<string> Navigate;

        // La page est dessinée sur 1280 × 612 (la tablette en 1920 × 1080 à 150 %, sous la barre du haut), puis mise à la taille de la fenêtre.
        private const double Largeur = 1280, Hauteur = 612;
        private static readonly Color Bleu = Color.FromRgb(0x49, 0xB6, 0xF2), Jaune = Color.FromRgb(0xFF, 0xC5, 0x3D),
            Rouge = Color.FromRgb(0xEF, 0x53, 0x50), Kraft = Color.FromRgb(0xE0, 0xA5, 0x6A), Corail = Color.FromRgb(0xFF, 0x7A, 0x59),
            Rose = Color.FromRgb(0xF2, 0x6B, 0x8A), Encre = Color.FromRgb(0x2A, 0x1C, 0x4E);

        private readonly Grid _fond = new Grid { IsHitTestVisible = false };
        private readonly Canvas _fx = new Canvas { IsHitTestVisible = false };
        private readonly Canvas _page = new Canvas { Width = Largeur, Height = Hauteur };
        private readonly List<Tuile> _tuiles = new List<Tuile>();      // dans l'ordre d'empilement (l'ami en dernier, par-dessus)
        private Tuile _tBonjour, _tAmi, _tJeu, _tAvent, _tLettre, _tSurprise, _tChanson, _tHistoire, _tHumeur, _tVie;

        // Tant qu'une tuile est regardée, une petite horloge vérifie que le regard (ou la souris) est toujours là ; elle s'arrête ensuite.
        private readonly DispatcherTimer _veille = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(150) };
        private readonly DispatcherTimer _clock = new DispatcherTimer { Interval = TimeSpan.FromSeconds(30) };
        private DateTime _jour = DateTime.MinValue;      // le jour affiché (la page passe au jour suivant toute seule, à minuit)
        private int _teinte = -1;                        // 0 matin · 1 journée · 2 soir · 3 nuit
        private bool _jouer = true, _apprendre = true;
        private readonly bool _humeursLa;
        private DateTime _lastHello = DateTime.MinValue;
        private readonly Random _rng = new Random();

        public AccueilView()
        {
            var root = new Grid();
            Content = root;
            root.Children.Add(_fond);
            root.Children.Add(new Viewbox { Stretch = Stretch.Uniform, Child = _page });
            root.Children.Add(_fx);

            try { _humeursLa = File.Exists(System.IO.Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Humeurs", "humeurs.txt")); } catch { _humeursLa = false; }
            ReadName();

            // Les tuiles, dans l'ordre d'empilement : l'ami du jour en dernier (par-dessus tout).
            TuileBonjour();
            TuileJeu();
            TuileAvent();
            TuileSurprise();
            TuileLettre();
            TuileChanson();
            TuileHistoire();
            TuileVie();
            TuileHumeur();
            TuileAmi();

            MettreLeJour(true);
            MettreLaTeinte(false);

            // Le regard sur une tuile : elle se soulève et son contenu s'anime. (À la souris et au doigt, la tuile le sait toute seule.)
            Gaze.GazeFeed.Sample += SurRegard;
            _veille.Tick += (s, e) => Veiller();
            IsVisibleChanged += (s, e) => { if (!IsVisible) ToutReposer(); };

            // L'heure tourne : la couleur du fond suit le moment de la journée, et à minuit la page passe au jour suivant.
            _clock.Tick += (s, e) => { MettreLeJour(false); MettreLaTeinte(IsVisible); };
            _clock.Start();

            // Le bonjour à voix haute, à l'arrivée sur la page (pas plus d'une fois par heure).
            IsVisibleChanged += (s, e) =>
            {
                if (!(bool)e.NewValue) return;
                RefreshName(); // le prénom des réglages, même changé en cours de route
                MettreLeJour(false);
                MontrerVie();  // un souvenir arrivé du téléphone, ou lu depuis
                MettreLaTeinte(false);
                if ((DateTime.Now - _lastHello).TotalMinutes < 60) return;
                _lastHello = DateTime.Now;
                var t = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(600) };
                t.Tick += (s2, e2) =>
                {
                    t.Stop();
                    if (!IsVisible) return; // déjà parti ailleurs : la narration de l'accueil ne se joue pas
                    var d = DateTime.Now;
                    var bonjour = Speech.EnPhrases(Hello(d) + " " + _name + " ! Aujourd'hui, c'est " + DateText(d) + ". " +
                               SeasonText(d) + " " + SpecialSay(d));
                    // … puis l'ami du jour se présente, en entier : son nom tout seul laissait l'enfant sur sa faim. Choisir quoi que ce soit l'arrête.
                    Speech.Raconter("bonjour", bonjour, () => { if (IsVisible && !CommBoard.IsOpen && !Speech.Hold) Speech.Raconter("ami", PhrasesAmi()); });
                    // La suite, et ce que dira l'ami, se préparent pendant la première phrase : il répondra dès qu'on le choisit.
                    if (Speech.UsePiper) PiperTts.Prewarm(bonjour.Skip(1).Concat(PhrasesAmi()).Select(Speech.Fix).ToList());
                };
                t.Start();
            };
        }

        /// <summary>L'enfant a choisi : ce que disait la page s'arrête, et on lui répond tout de suite (au doigt comme au regard).</summary>
        private static void Choisi()
        {
            if (Speech.IsBusy || PiperTts.EnRoute) Speech.ScreenChanged();
            SoundFx.PopSound();
        }

        /// <summary>Ce que dit l'ami du jour : qui il est, sa petite phrase, puis où il habite et ce qu'il mange.</summary>
        private string[] PhrasesAmi() => string.IsNullOrEmpty(_ami.Nom) ? new string[0] : Speech.EnPhrases("L'ami du jour, c'est " + _ami.Nom + " ! " + _ami.Phrase + " " + AmisPresentation.De(_ami));

        // ------------------------------------------------------------------
        //  Le jour et l'heure
        // ------------------------------------------------------------------

        /// <summary>Tout ce qui dépend du jour : le bonjour, la date, et le rendez-vous de chaque tuile.</summary>
        private void MettreLeJour(bool forcer)
        {
            var d = DateTime.Now;
            _ligne1.Text = Hello(d);
            _ligne2.Text = _name + " !";
            if (!forcer && d.Date == _jour) return;
            _jour = d.Date;
            _dateTexte.Text = Cap(DateText(d));
            MontrerAmi(d);
            MontrerJeu(d);
            MontrerAvent(d);
            MontrerChanson(d);
            MontrerHistoire(d);
            MontrerHumeur(d);
            MontrerVie();
            Visibilites();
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
            var texte = new SolidColorBrush(t == 3 ? Colors.White : Mondes.Sombre);
            _ligne1.Foreground = texte;
            _ligne2.Foreground = texte;
            _tBonjour.TeinteDuVoile(t == 3 ? Color.FromArgb(0x24, 0xFF, 0xFF, 0xFF) : Color.FromArgb(0x8C, 0xFF, 0xFF, 0xFF));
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
        //  Les tuiles : leur place, et qui est montré
        // ------------------------------------------------------------------

        private Tuile Poser(Tuile t, double x, double y)
        {
            Canvas.SetLeft(t.Bouton, x);
            Canvas.SetTop(t.Bouton, y);
            _page.Children.Add(t.Bouton);
            _tuiles.Add(t);
            t.Regard += oui =>
            {
                if (!oui) return;
                foreach (var autre in _tuiles) if (autre != t) autre.Lacher(); // une seule tuile regardée à la fois
                _veille.Start();
            };
            return t;
        }

        /// <summary>Selon la saison et la licence : le calendrier et la lettre jusqu'au 25 décembre (ce sont des jeux : il faut
        /// le monde Jouer), sinon la surprise et la chanson du jour ; le jeu du jour avec Jouer, l'histoire avec Apprendre.</summary>
        private void Visibilites()
        {
            bool saison = _jouer && AventGame.EnSaison(DateTime.Now);
            Montrer(_tAvent, saison);
            Montrer(_tLettre, saison);
            Montrer(_tSurprise, !saison);
            Montrer(_tChanson, !saison && _jouer && _chanson.Titre != null);
            Montrer(_tJeu, _jouer);
            Montrer(_tHistoire, _apprendre && !_vieLa);
            Montrer(_tVie, _vieLa);
            Montrer(_tHumeur, _humeursLa);
        }

        private static void Montrer(Tuile t, bool oui)
        {
            if (t == null) return;
            t.Bouton.Visibility = oui ? Visibility.Visible : Visibility.Collapsed;
            if (!oui) t.Reposer();
        }

        /// <summary>Selon la licence : sans le monde Jouer, ni jeu du jour, ni calendrier, ni lettre, ni chanson ; sans Apprendre, pas d'histoire.</summary>
        public void SetWorlds(bool jouer, bool apprendre, bool parler)
        {
            _jouer = jouer;
            _apprendre = apprendre;
            Visibilites();
        }

        // ------------------------------------------------------------------
        //  👋 Le bonjour (en haut à gauche) : il parle POUR l'enfant
        // ------------------------------------------------------------------
        private string _name = "Laura";
        private TextBlock _ligne1, _ligne2, _dateTexte;
        private Grid _medaillon;
        private Ellipse _photo;
        private readonly DispatcherTimer _cacheMedaillon = new DispatcherTimer { Interval = TimeSpan.FromSeconds(7) };

        private void ReadName()
        {
            string n = (Settings.Load().ChildName ?? "").Trim();
            _name = n.Length == 0 ? "Laura" : n;
        }

        /// <summary>Relit le prénom des réglages et met la page à jour.</summary>
        public void RefreshName()
        {
            ReadName();
            if (_ligne2 != null) _ligne2.Text = _name + " !";
        }

        private void TuileBonjour()
        {
            var t = _tBonjour = Poser(new Tuile(290, 207, "Dire bonjour"), 40, 20);
            var s = t.Scene;

            // « Bonjour » sur une ligne, « Laura ! » sur la suivante, souligné d'un trait jaune à main levée.
            _ligne1 = new TextBlock { FontSize = 62, LineHeight = 64, LineStackingStrategy = LineStackingStrategy.BlockLineHeight };
            Placer(s, new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, MaxWidth = 290, Child = _ligne1 }, 0, -2);
            _ligne2 = new TextBlock { FontSize = 62, LineHeight = 64, LineStackingStrategy = LineStackingStrategy.BlockLineHeight, Margin = new Thickness(8, 0, 8, 2) };
            var ligne2 = new Grid();
            ligne2.Children.Add(new Path
            {
                Data = Geometry.Parse("M6,14 C50,4 96,18 140,9 S196,8 210,12"), Stroke = new SolidColorBrush(Jaune), StrokeThickness = 9,
                StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round, Stretch = Stretch.Fill, Height = 22, VerticalAlignment = VerticalAlignment.Bottom,
            });
            ligne2.Children.Add(_ligne2);
            Placer(s, new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, MaxWidth = 306, Child = ligne2 }, -8, 62);

            // La date, sur une pastille blanche.
            _dateTexte = new TextBlock { FontSize = 23, Foreground = new SolidColorBrush(Mondes.Sombre), VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(9, 0, 0, 0) };
            var ligne = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            ligne.Children.Add(DisqueCalendrier());
            ligne.Children.Add(_dateTexte);
            Placer(s, new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, MaxWidth = 290, Child = Pastille(ligne, 50, new Thickness(7, 0, 20, 0), 0x1F) }, 0, 149);

            // Le médaillon : la photo de la personne à qui l'on dit bonjour.
            _photo = new Ellipse { Width = 108, Height = 108 };
            _medaillon = new Grid { Width = 120, Height = 124, Visibility = Visibility.Collapsed, RenderTransformOrigin = new Point(0.5, 0.5) };
            _medaillon.Children.Add(new Ellipse { Width = 120, Height = 120, VerticalAlignment = VerticalAlignment.Bottom, Fill = new SolidColorBrush(Color.FromArgb(0x30, 0x2A, 0x1C, 0x4E)) });
            _medaillon.Children.Add(new Ellipse { Width = 120, Height = 120, VerticalAlignment = VerticalAlignment.Top, Fill = Brushes.White });
            _photo.VerticalAlignment = VerticalAlignment.Top;
            _photo.Margin = new Thickness(0, 6, 0, 0);
            _medaillon.Children.Add(_photo);
            Placer(s, _medaillon, 176, 0);
            _cacheMedaillon.Tick += (s2, e) => CacherMedaillon();

            List<(string Name, string Path)> famille;
            try { famille = UserContent.LoadFamily().Take(8).ToList(); } catch { famille = new List<(string, string)>(); }
            int tour = -1;
            t.Bouton.Click += (s2, e) =>
            {
                Choisi();
                string hello = Hello(DateTime.Now);
                string texte;
                ImageSource portrait = null;
                if (famille.Count > 0)
                {
                    tour = (tour + 1) % (famille.Count + 1);
                    if (tour < famille.Count)
                    {
                        var f = famille[tour];
                        texte = hello + " " + Cap(f.Name) + " !";
                        try { portrait = UserContent.LoadBitmap(f.Path, 400); } catch { portrait = null; }
                    }
                    else texte = hello + " tout le monde ! C'est " + _name + " !";
                }
                else
                {
                    string[] v = { hello + " !", "Coucou !", hello + " tout le monde !", hello + ", c'est " + _name + " !" };
                    tour = (tour + 1) % v.Length;
                    texte = v[tour];
                }
                _cacheMedaillon.Stop();
                if (portrait != null)
                {
                    _photo.Fill = new ImageBrush(portrait) { Stretch = Stretch.UniformToFill };
                    _medaillon.Visibility = Visibility.Visible;
                    Bounce(_medaillon);
                    _cacheMedaillon.Start();
                }
                else CacherMedaillon();
                Speech.Say(texte);
                GazeStats.RecordComm("bonjour");
            };
        }

        private void CacherMedaillon()
        {
            _cacheMedaillon.Stop();
            if (_medaillon != null) _medaillon.Visibility = Visibility.Collapsed;
        }

        /// <summary>Le petit calendrier blanc dans son disque rose.</summary>
        private static FrameworkElement DisqueCalendrier()
        {
            var rose = new SolidColorBrush(Rose);
            var c = new Canvas { Width = 24, Height = 24 };
            Placer(c, new Rectangle { Width = 18, Height = 16, RadiusX = 4, RadiusY = 4, Fill = Brushes.White }, 3, 5.2);
            c.Children.Add(new Path { Data = Geometry.Parse("M3,11.4 H21"), Stroke = rose, StrokeThickness = 2.2 });
            c.Children.Add(new Path { Data = Geometry.Parse("M8,2.6 V7 M16,2.6 V7"), Stroke = Brushes.White, StrokeThickness = 2.6, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round });
            Placer(c, new Ellipse { Width = 4.6, Height = 4.6, Fill = rose }, 12 - 2.3, 16.2 - 2.3);
            return new Border { Width = 36, Height = 36, CornerRadius = new CornerRadius(18), Background = rose, Child = new Viewbox { Width = 22, Height = 22, Child = c } };
        }

        // ------------------------------------------------------------------
        //  🐾 L'ami du jour (la grande tuile du milieu)
        // ------------------------------------------------------------------
        private Amis.Ami _ami;
        private readonly Grid _amiHote = new Grid { RenderTransformOrigin = new Point(0.5, 0.92) };
        private readonly ScaleTransform _amiEchelle = new ScaleTransform(1, 1);
        private readonly RotateTransform _amiPenche = new RotateTransform(0);
        private readonly TranslateTransform _amiSaut = new TranslateTransform();
        private readonly ScaleTransform _ombreEchelle = new ScaleTransform(1, 1);
        private Ellipse _amiOmbre;
        private Path _rayons;
        private Canvas _amiFete;
        private TextBlock _amiNom;

        private void TuileAmi()
        {
            var t = _tAmi = Poser(new Tuile(420, 576, null, Jaune, rayon: 46, rebord: 12, cy: 0.46, clair: 0.42, fin: 0.64), 352, 20);
            AutomationProperties.SetName(t.Bouton, "L'ami du jour");

            // Des rayons de soleil derrière lui (douze, qui s'effacent vers le bord), et un halo clair.
            var rayons = new PathGeometry();
            for (int i = 0; i < 12; i++)
            {
                double a0 = (i * 30 - 7.5) * Math.PI / 180, a1 = (i * 30 + 7.5) * Math.PI / 180;
                var f = new PathFigure { StartPoint = new Point(210, 268), IsClosed = true, IsFilled = true };
                f.Segments.Add(new LineSegment(new Point(210 + 330 * Math.Cos(a0), 268 + 330 * Math.Sin(a0)), false));
                f.Segments.Add(new LineSegment(new Point(210 + 330 * Math.Cos(a1), 268 + 330 * Math.Sin(a1)), false));
                rayons.Figures.Add(f);
            }
            rayons.Freeze();
            var lumiere = new RadialGradientBrush { MappingMode = BrushMappingMode.Absolute, Center = new Point(210, 268), GradientOrigin = new Point(210, 268), RadiusX = 317.3, RadiusY = 317.3 };
            lumiere.GradientStops.Add(new GradientStop(Color.FromArgb(0x47, 0xFF, 0xFF, 0xFF), 0));
            lumiere.GradientStops.Add(new GradientStop(Color.FromArgb(0x47, 0xFF, 0xFF, 0xFF), 0.5));
            lumiere.GradientStops.Add(new GradientStop(Color.FromArgb(0x00, 0xFF, 0xFF, 0xFF), 1));
            _rayons = new Path { Data = rayons, Fill = lumiere, Opacity = 0.6 };
            t.Decor.Children.Add(_rayons);
            var halo = new RadialGradientBrush();
            halo.GradientStops.Add(new GradientStop(Color.FromArgb(0x99, 0xFF, 0xFF, 0xFF), 0));
            halo.GradientStops.Add(new GradientStop(Color.FromArgb(0x57, 0xFF, 0xFF, 0xFF), 0.85));
            halo.GradientStops.Add(new GradientStop(Color.FromArgb(0x00, 0xFF, 0xFF, 0xFF), 1));
            Placer(t.Decor, new Ellipse { Width = 300, Height = 300, Fill = halo }, 60, 118);

            // Son ombre au sol, puis lui.
            var ombre = new RadialGradientBrush();
            ombre.GradientStops.Add(new GradientStop(Color.FromArgb(0x5C, 0x78, 0x46, 0x00), 0));
            ombre.GradientStops.Add(new GradientStop(Color.FromArgb(0x00, 0x78, 0x46, 0x00), 1));
            _amiOmbre = new Ellipse { Width = 224, Height = 28, Fill = ombre, RenderTransform = _ombreEchelle, RenderTransformOrigin = new Point(0.5, 0.5) };
            Placer(t.Scene, _amiOmbre, 98, 402);
            var tg = new TransformGroup();
            tg.Children.Add(_amiEchelle);
            tg.Children.Add(_amiPenche);
            tg.Children.Add(_amiSaut);
            _amiHote.RenderTransform = tg;
            _amiHote.Effect = new DropShadowEffect { Color = Encre, Opacity = 0.28, ShadowDepth = 5, BlurRadius = 8, Direction = 270 };
            t.Scene.Children.Add(_amiHote);

            // Quand on le regarde : des notes et des étincelles autour de lui (elles ne bougent pas, elles apparaissent).
            _amiFete = new Canvas { Opacity = 0 };
            Placer(_amiFete, Tourner(Note(Rouge, 46, 52), 12), 346, 90);
            Placer(_amiFete, Tourner(Note(Mondes.Parler, 36, 41), -14), 38, 194);
            Placer(_amiFete, Tourner(Note(Mondes.Apprendre, 30, 34), -6), 362, 204);
            Placer(_amiFete, Etincelle(32), 30, 296);
            Placer(_amiFete, Etincelle(28), 352, 332);
            Placer(_amiFete, Etincelle(24), 52, 100);
            t.Scene.Children.Add(_amiFete);

            // L'étiquette « L'ami du jour », en haut, au milieu.
            var titre = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
            titre.Children.Add(Coeur());
            titre.Children.Add(new TextBlock { Text = "L'ami du jour", FontSize = 27, Foreground = new SolidColorBrush(Mondes.Sombre), VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(10, 0, 0, 0) });
            var etiquette = Pastille(titre, 52, new Thickness(18, 0, 24, 0), 0x29);
            etiquette.HorizontalAlignment = HorizontalAlignment.Center;
            var bande = new Grid { Width = 420 };
            bande.Children.Add(etiquette);
            Placer(t.Scene, bande, 0, 22);

            // Son nom, en grand, sur une plaque blanche.
            _amiNom = new TextBlock { FontSize = 44, Foreground = new SolidColorBrush(Mondes.Sombre), TextAlignment = TextAlignment.Center, LineStackingStrategy = LineStackingStrategy.BlockLineHeight };
            var plaque = new Grid { Width = 376, Height = 82 };
            plaque.Children.Add(new Border { CornerRadius = new CornerRadius(30), Background = new SolidColorBrush(Color.FromArgb(0x2E, 0x2A, 0x1C, 0x4E)), Margin = new Thickness(0, 4, 0, 0) });
            plaque.Children.Add(new Border
            {
                CornerRadius = new CornerRadius(30), Background = Brushes.White, Margin = new Thickness(0, 0, 0, 4),
                Child = new Viewbox { Width = 344, Height = 66, Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, Child = _amiNom },
            });
            Placer(t.Scene, plaque, 22, 460);

            t.Regard += oui =>
            {
                Fondu(_rayons, oui ? 1 : 0.6);
                Fondu(_amiFete, oui ? 1 : 0);
                if (oui) SauterAmi();
            };
            t.Bouton.Click += (s, e) =>
            {
                var a = new DoubleAnimation(1, 1.12, TimeSpan.FromMilliseconds(160)) { AutoReverse = true, EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut } };
                _amiEchelle.BeginAnimation(ScaleTransform.ScaleXProperty, a);
                _amiEchelle.BeginAnimation(ScaleTransform.ScaleYProperty, a);
                if (Speech.Raconte("ami")) return; // il parle déjà : le toucher encore (ou le regarder) ne le coupe pas
                Choisi();
                Speech.Raconter("ami", PhrasesAmi());
            };
        }

        private void MontrerAmi(DateTime d)
        {
            _ami = Amis.DuJour(d);
            var v = Art.Visual(_ami.Img, "🐾", 356);
            // Les amis dessinés pour l'accueil remplissent leur cadre ; une image de la banque (plus petite) est posée au sol, au milieu.
            double cote = 356, x = 32, y = 86;
            if (v is Image im)
            {
                RenderOptions.SetBitmapScalingMode(im, BitmapScalingMode.HighQuality);
                if (!(_ami.Img ?? "").StartsWith("amis\\") && im.Source is BitmapSource b)
                {
                    cote = Math.Max(250, Math.Min(356, b.PixelWidth * 1.05));
                    x = 210 - cote / 2;
                    y = 442 - cote;
                    im.Width = im.Height = cote;
                }
            }
            _amiHote.Children.Clear();
            _amiHote.Width = _amiHote.Height = cote;
            _amiHote.Children.Add(v);
            Canvas.SetLeft(_amiHote, x);
            Canvas.SetTop(_amiHote, y);

            // Son nom : sur une ligne en grand ; un peu plus petit s'il est long ; sur deux lignes s'il est très long.
            string nom = Cap(_ami.Nom ?? "");
            if (nom.Length >= 19) { _amiNom.Text = EnDeuxLignes(nom); _amiNom.FontSize = 34; _amiNom.LineHeight = 34; }
            else { _amiNom.Text = nom; _amiNom.FontSize = nom.Length <= 15 ? 44 : 36; _amiNom.LineHeight = double.NaN; }
            AutomationProperties.SetName(_tAmi.Bouton, "L'ami du jour : " + _ami.Nom);
        }

        /// <summary>Le regard arrive sur lui : il fait un petit bond en penchant la tête (son ombre rétrécit pendant le saut).</summary>
        private void SauterAmi()
        {
            var duree = TimeSpan.FromMilliseconds(170);
            var leger = new QuadraticEase { EasingMode = EasingMode.EaseOut };
            _amiSaut.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(0, -22, duree) { AutoReverse = true, EasingFunction = leger });
            _amiPenche.BeginAnimation(RotateTransform.AngleProperty, new DoubleAnimation(0, -4, duree) { AutoReverse = true, EasingFunction = leger });
            _ombreEchelle.BeginAnimation(ScaleTransform.ScaleXProperty, new DoubleAnimation(1, 0.75, duree) { AutoReverse = true, EasingFunction = leger });
            _amiOmbre.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(1, 0.72, duree) { AutoReverse = true, EasingFunction = leger });
        }

        // ------------------------------------------------------------------
        //  🎮 Le jeu du jour
        // ------------------------------------------------------------------
        private DuJour.Jeu _jeu;
        private Canvas _jeuSaut;

        private void TuileJeu()
        {
            var t = _tJeu = Poser(new Tuile(290, 207, "Le jeu du jour", Mondes.Jouer), 40, 249);
            Rond(t, -34, -40, 150, 0.16);
            Rond(t, 196, 96, 130, 0.13);
            _jeuSaut = Saut(t);
            var manette = Mondes.Objet("jouer");
            Placer(t.Scene, PastilleRonde(manette == null ? null : new Image { Source = manette, Width = 50, Height = 50 }, 60), 212, 16);
            t.Bouton.Click += (s, e) =>
            {
                if (_jeu == null) return;
                SoundFx.PopSound();
                Navigate?.Invoke("jeu:" + _jeu.Cle);
            };
        }

        private void MontrerJeu(DateTime d)
        {
            _jeu = DuJour.JeuDu(d);
            _jeuSaut.Children.Clear();
            var im = ImageAccueil("jeu-" + _jeu.Cle, 160, 160);
            if (im != null) Placer(_jeuSaut, im, 60, -8);
            else Placer(_jeuSaut, Art.Visual(_jeu.Image, "🎮", 128), 76, 8);
            AutomationProperties.SetName(_tJeu.Bouton, "Le jeu du jour : " + _jeu.Nom);
        }

        // ------------------------------------------------------------------
        //  🎄 Le calendrier de l'Avent et ✉️ la lettre au Père Noël (jusqu'au 25 décembre)
        // ------------------------------------------------------------------
        private Canvas _aventCase, _aventCadeau;
        private TextBlock _aventNum;

        private void TuileAvent()
        {
            var t = _tAvent = Poser(new Tuile(212, 207, "Le calendrier", Rouge), 794, 20);
            Rond(t, 132, -44, 130, 0.14);
            var saut = Saut(t);

            // La case du jour : un carré blanc un peu penché, un liseré pointillé, le chiffre en rouge.
            _aventCase = new Canvas { Width = 104, Height = 104, RenderTransform = new RotateTransform(-5, 52, 52) };
            Placer(_aventCase, new Rectangle { Width = 104, Height = 104, RadiusX = 22, RadiusY = 22, Fill = new SolidColorBrush(Color.FromArgb(0x33, 0x2A, 0x1C, 0x4E)) }, 0, 5);
            Placer(_aventCase, new Rectangle { Width = 104, Height = 104, RadiusX = 22, RadiusY = 22, Fill = Brushes.White }, 0, 0);
            Placer(_aventCase, new Rectangle
            {
                Width = 90, Height = 90, RadiusX = 15, RadiusY = 15, Stroke = new SolidColorBrush(Color.FromRgb(0xF4, 0xA9, 0xA7)), StrokeThickness = 3,
                StrokeDashArray = new DoubleCollection { 2, 1.6 }, StrokeDashCap = PenLineCap.Round,
            }, 7, 7);
            _aventNum = new TextBlock { FontSize = 62, Foreground = new SolidColorBrush(Color.FromRgb(0xDE, 0x3B, 0x38)), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            var centre = new Grid { Width = 104, Height = 104 };
            centre.Children.Add(_aventNum);
            Placer(_aventCase, centre, 0, 0);
            Placer(saut, _aventCase, 22, 18);
            _aventCadeau = new Canvas();      // le cadeau passe par-dessus le coin de la case
            saut.Children.Add(_aventCadeau);

            t.Bouton.Click += (s, e) => { SoundFx.PopSound(); Navigate?.Invoke("avent"); };
        }

        private void MontrerAvent(DateTime d)
        {
            int jour = AventGame.Jour(d);
            _aventNum.Text = jour.ToString();
            _aventCase.Visibility = jour >= 1 ? Visibility.Visible : Visibility.Collapsed;
            _aventCadeau.Children.Clear();
            if (jour >= 1) Placer(_aventCadeau, ImageAccueil("tuile-cadeau", 100, 100, 7) ?? Tourner(Art.Visual("cadeau", "🎁", 100), 7), 104, 40);
            else Placer(_aventCadeau, ImageAccueil("tuile-cadeau", 128, 128) ?? Art.Visual("cadeau", "🎁", 128), 42, 6);      // fin novembre : pas encore de case à ouvrir
            AutomationProperties.SetName(_tAvent.Bouton, jour >= 1 ? "Le calendrier de l'Avent : la case " + jour : "Le calendrier de l'Avent");
        }

        private void TuileLettre()
        {
            var t = _tLettre = Poser(new Tuile(212, 207, "La lettre", Kraft), 1028, 20);
            Rond(t, -40, 86, 120, 0.15);
            Rond(t, 150, -30, 90, 0.14);
            var saut = Saut(t);
            Placer(saut, ImageAccueil("tuile-enveloppe", 176, 176, -5) ?? Tourner(Art.Visual("enveloppe", "✉️", 128), -5), 8, -20);
            Placer(t.Scene, PastilleRonde(Bonnet(), 58), 138, 14);
            AutomationProperties.SetName(t.Bouton, "La lettre au Père Noël");
            t.Bouton.Click += (s, e) => { SoundFx.PopSound(); Navigate?.Invoke("lettre"); };
        }

        // ------------------------------------------------------------------
        //  🎁 La surprise et 🎵 la chanson du jour (le reste de l'année)
        // ------------------------------------------------------------------
        private (string Titre, string Image, string Emoji) _chanson;
        private Canvas _chansonSaut;

        private void TuileSurprise()
        {
            var t = _tSurprise = Poser(new Tuile(212, 207, "Surprise !", Corail), 794, 20);
            Rond(t, -36, -36, 130, 0.15);
            Rond(t, 150, 96, 100, 0.13);
            var saut = Saut(t);
            Placer(saut, ImageAccueil("tuile-cadeau", 128, 128, -4) ?? Tourner(Art.Visual("cadeau", "🎁", 128), -4), 42, 6);
            t.Bouton.Click += (s, e) =>
            {
                Choisi();
                CelebrationKit.Play(_fx);
                string[] wow = { "Ooooh !", "Waouh !", "Regarde le ciel !", "Que c'est beau !", "Encore ?", "Tadaaa !" };
                Speech.Say(wow[_rng.Next(wow.Length)]);
            };
        }

        private void TuileChanson()
        {
            var t = _tChanson = Poser(new Tuile(212, 207, "La chanson", Rose), 1028, 20);
            Rond(t, -40, 80, 130, 0.15);
            _chansonSaut = Saut(t);
            Placer(t.Scene, PastilleRonde(Note(Encre, 30, 34), 58), 138, 14);
            t.Bouton.Click += (s, e) =>
            {
                if (_chanson.Titre == null) return;
                SoundFx.PopSound();
                Navigate?.Invoke("chanson:" + _chanson.Titre);
            };
        }

        private void MontrerChanson(DateTime d)
        {
            _chanson = DuJour.ChansonDu(d);
            _chansonSaut.Children.Clear();
            if (_chanson.Titre == null) return;
            var im = ImageAccueil("chanson-" + _chanson.Image, 160, 160, -6);
            if (im != null) Placer(_chansonSaut, im, 14, -8);
            else Placer(_chansonSaut, Tourner(Art.Visual(_chanson.Image, _chanson.Emoji, 128), -6), 30, 8);
            AutomationProperties.SetName(_tChanson.Bouton, "La chanson du jour : " + _chanson.Titre);
        }

        // ------------------------------------------------------------------
        //  📖 L'histoire du jour
        // ------------------------------------------------------------------
        private (string Titre, string Image) _histoire;
        private Canvas _histoireSaut;

        private void TuileHistoire()
        {
            var t = _tHistoire = Poser(new Tuile(212, 347, "L'histoire", Mondes.Apprendre, cy: 0.30, fin: 0.66), 794, 249);
            Rond(t, -50, 150, 170, 0.13);
            Rond(t, 140, -40, 120, 0.13);
            _histoireSaut = Saut(t);
            t.Bouton.Click += (s, e) =>
            {
                if (string.IsNullOrEmpty(_histoire.Titre)) return;
                SoundFx.PopSound();
                Navigate?.Invoke("histoire:" + _histoire.Titre);
            };
        }

        private void MontrerHistoire(DateTime d)
        {
            _histoire = DuJour.HistoireDu(d);
            _histoireSaut.Children.Clear();
            // Le livre, un peu penché, et le héros de l'histoire sur sa couverture.
            var livre = new Canvas { Width = 188, Height = 250, RenderTransformOrigin = new Point(0.5, 0.5) };
            var tg = new TransformGroup();
            tg.Children.Add(new ScaleTransform(1.03, 1.03));
            tg.Children.Add(new RotateTransform(-4));
            livre.RenderTransform = tg;
            var couverture = ImageAccueil("tuile-livre", 188, 250);
            if (couverture != null)
            {
                Placer(livre, couverture, 0, 0);
                Placer(livre, Art.Visual(_histoire.Image, "📖", 116), 40, 36);
            }
            else Placer(livre, Art.Visual(_histoire.Image, "📖", 150), 19, 40);
            Placer(_histoireSaut, livre, 13, 16);
            AutomationProperties.SetName(_tHistoire.Bouton, "L'histoire du jour : " + _histoire.Titre);
        }

        // ------------------------------------------------------------------
        //  📸 Ma vie (le cahier de vie) : dès que la famille a envoyé un premier
        //  souvenir depuis son téléphone, il prend la place de l'histoire du jour
        //  (toujours dans Apprendre) : la photo du dernier souvenir, en polaroïd.
        // ------------------------------------------------------------------
        private Canvas _vieSaut;
        private bool _vieLa;

        private void TuileVie()
        {
            var t = _tVie = Poser(new Tuile(212, 347, "Ma vie", Rose, cy: 0.30, fin: 0.66), 794, 249);
            Rond(t, -50, 150, 170, 0.13);
            Rond(t, 140, -40, 120, 0.13);
            _vieSaut = Saut(t);
            t.Bouton.Visibility = Visibility.Collapsed;
            t.Bouton.Click += (s, e) => { SoundFx.PopSound(); Navigate?.Invoke("vie"); };
        }

        /// <summary>Relit les souvenirs : la tuile montre le dernier (et « Nouveau ! » s'il n'a pas encore été ouvert).</summary>
        public void MontrerVie()
        {
            if (_vieSaut == null) return;
            List<LivreDeVie.Souvenir> tous;
            try { tous = LivreDeVie.Tous(); } catch { tous = new List<LivreDeVie.Souvenir>(); }
            bool avant = _vieLa;
            // Pas encore de souvenir, mais un passeport : la tuile montre l'enfant, et mène au même endroit.
            if (tous.Count == 0 && !Passeport.Vide)
                tous.Add(new LivreDeVie.Souvenir { Titre = "Mon passeport", Emoji = "🪪", Lu = true, Pages = { new LivreDeVie.Page { Chemin = (Passeport.Portrait ?? Passeport.Toutes().FirstOrDefault(f => f.Photo != null))?.Photo } } });
            _vieLa = tous.Count > 0;
            _vieSaut.Children.Clear();
            if (_vieLa)
            {
                var dernier = tous[0];
                var src = LivreDeVie.Image(dernier.Couverture, 360);
                var polaroid = new Border
                {
                    Width = 172, Height = 214, Background = Brushes.White, CornerRadius = new CornerRadius(10), Padding = new Thickness(10, 10, 10, 34),
                    Effect = new DropShadowEffect { BlurRadius = 14, ShadowDepth = 4, Opacity = 0.25 },
                    Child = new Border { CornerRadius = new CornerRadius(6), Background = src != null ? (Brush)new ImageBrush(src) { Stretch = Stretch.UniformToFill } : new SolidColorBrush(Color.FromRgb(0xF1, 0xEC, 0xFF)) },
                };
                Placer(_vieSaut, Tourner(polaroid, -4), 20, 22);
                var em = Art.ForEmoji(dernier.Emoji, 50);
                if (em != null) Placer(_vieSaut, Tourner(em, 8), 142, 196);
                if (tous.Any(x => !x.Lu))
                    Placer(_vieSaut, Tourner(new Border
                    {
                        Background = new SolidColorBrush(Color.FromRgb(0xFF, 0xC8, 0x3D)), CornerRadius = new CornerRadius(16), Padding = new Thickness(12, 2, 12, 4),
                        Child = new TextBlock { Text = "Nouveau !", FontSize = 22, FontWeight = FontWeights.Black, Foreground = new SolidColorBrush(Encre) },
                    }, -8), 6, 4);
                AutomationProperties.SetName(_tVie.Bouton, "Ma vie : " + dernier.Titre);
            }
            if (avant != _vieLa) Visibilites();
        }

        // ------------------------------------------------------------------
        //  🙂 Mon humeur (les humeurs animées)
        // ------------------------------------------------------------------
        private Canvas _humeurSaut;

        private void TuileHumeur()
        {
            var t = _tHumeur = Poser(new Tuile(212, 207, "Mon humeur", Bleu), 1028, 249);
            Rond(t, -44, 70, 130, 0.15);
            Rond(t, 150, -40, 110, 0.14);
            _humeurSaut = Saut(t);
            t.Bouton.Click += (s, e) => { SoundFx.PopSound(); Navigate?.Invoke(_doudouLa ? "doudou" : "humeurs"); };
        }

        // 🧸 Le doudou est ici, à la place de l'humeur (les humeurs restent sous le logo) : l'ourson d'Eyzi pour tout le monde, le sien pour qui a son code.
        // Sauf si l'adulte l'a retiré, ou si cette tablette ne sait pas l'afficher : alors, « Mon humeur ».
        private bool _doudouLa;
        /// <summary>Le doudou a changé (installé, retiré, capteur choisi) : la tuile suit.</summary>
        public void Doudou() { MontrerHumeur(DateTime.Today); }
        private bool MontrerDoudou()
        {
            var s = Settings.Load();
            _doudouLa = s.DoudouAccueil && (Doudou3D.ALeSien || !string.IsNullOrEmpty(s.DoudouAdresse) || Doudou3D.Possible);
            var nom = _doudouLa ? "Mon doudou" : "Mon humeur";
            _tHumeur.Nommer(nom);
            if (!_doudouLa) return false;
            var im = Doudou3D.Vignette();
            if (im != null) Placer(_humeurSaut, new Image { Source = im, Width = 158, Height = 158, Stretch = Stretch.Uniform }, 27, -6);
            return im != null;
        }

        /// <summary>Une humeur d'Eyzi différente chaque jour (Images\accueil\humeur-*.png) ; à défaut, une vignette des humeurs.</summary>
        private void MontrerHumeur(DateTime d)
        {
            _humeurSaut.Children.Clear();
            if (MontrerDoudou()) return;
            var noms = Fichiers(System.IO.Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Images", "accueil"), "humeur-*.png");
            if (noms.Length > 0)
            {
                var im = ImageAccueil(noms[DuJour.Rang(d, noms.Length)], 170, 144);      // (Eyzi en pied, juste au-dessus de la plaque)
                if (im != null) { Placer(_humeurSaut, im, 21, -4); return; }
            }
            var dossier = System.IO.Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Humeurs");
            var vignettes = Fichiers(dossier, "*.png");
            if (vignettes.Length == 0) return;
            var src = Mondes.Charger(System.IO.Path.Combine(dossier, vignettes[DuJour.Rang(d, vignettes.Length)] + ".png"));
            if (src == null) return;
            Placer(_humeurSaut, new Border { Width = 124, Height = 124, CornerRadius = new CornerRadius(24), Background = new ImageBrush(src) { Stretch = Stretch.UniformToFill } }, 44, 14);
        }

        private static string[] Fichiers(string dossier, string motif)
        {
            try
            {
                if (!Directory.Exists(dossier)) return new string[0];
                return Directory.GetFiles(dossier, motif).Select(System.IO.Path.GetFileNameWithoutExtension).OrderBy(n => n, StringComparer.Ordinal).ToArray();
            }
            catch { return new string[0]; }
        }

        // ------------------------------------------------------------------
        //  Le regard
        // ------------------------------------------------------------------
        private DateTime _regardVu = DateTime.MinValue;

        private void SurRegard(Point ecran, bool valide)
        {
            if (!Dispatcher.CheckAccess()) { Dispatcher.BeginInvoke(new Action(() => SurRegard(ecran, valide))); return; }
            var maintenant = DateTime.Now;
            if ((maintenant - _regardVu).TotalMilliseconds < 100) return;      // dix fois par seconde suffisent
            _regardVu = maintenant;
            // pas quand une surcouche est posée par-dessus (Parler, l'écoute, le repos, une fenêtre de réglage)
            if (!valide || !IsVisible || Gaze.GazeTargets.ModalRoot != null || Gaze.GazeGate.IsPaused || Repos.EnRepos) return;
            for (int i = _tuiles.Count - 1; i >= 0; i--)      // du dessus de la pile vers le dessous : l'ami d'abord
            {
                if (!_tuiles[i].Contient(ecran)) continue;
                _tuiles[i].Vue();
                break;
            }
        }

        private void Veiller()
        {
            if (!IsVisible) { ToutReposer(); return; }
            bool encore = false;
            foreach (var t in _tuiles) { t.Constater(); encore |= t.Regardee; }
            if (!encore) _veille.Stop();
        }

        private void ToutReposer()
        {
            _veille.Stop();
            foreach (var t in _tuiles) t.Reposer();
            CacherMedaillon();
        }

        // ------------------------------------------------------------------
        //  Les morceaux
        // ------------------------------------------------------------------

        /// <summary>Pose un élément dans un Canvas, à (x, y).</summary>
        private static void Placer(Panel p, UIElement e, double x, double y)
        {
            Canvas.SetLeft(e, x);
            Canvas.SetTop(e, y);
            p.Children.Add(e);
        }

        /// <summary>Un grand rond blanc translucide sur la face (coupé à son bord).</summary>
        private static void Rond(Tuile t, double x, double y, double diametre, double force) =>
            Placer(t.Decor, new Ellipse { Width = diametre, Height = diametre, Fill = new SolidColorBrush(Color.FromArgb((byte)Math.Round(255 * force), 0xFF, 0xFF, 0xFF)) }, x, y);

        /// <summary>Ce qui fait un petit bond quand le regard arrive sur la tuile (son image principale).</summary>
        private static Canvas Saut(Tuile t)
        {
            var c = new Canvas { RenderTransform = new TranslateTransform() };
            t.Scene.Children.Add(c);
            t.Regard += oui =>
            {
                if (!oui || !(c.RenderTransform is TranslateTransform tr)) return;
                tr.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(0, -10, TimeSpan.FromMilliseconds(150)) { AutoReverse = true, EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut } });
            };
            return c;
        }

        /// <summary>Une image de Images\accueil (l, h), éventuellement penchée ; null si elle manque.</summary>
        private static Image ImageAccueil(string nom, double l, double h, double angle = 0)
        {
            var src = Mondes.Image("accueil", nom);
            if (src == null) return null;
            var im = new Image { Source = src, Width = l, Height = h, Stretch = Stretch.Uniform };
            RenderOptions.SetBitmapScalingMode(im, BitmapScalingMode.HighQuality);
            if (angle != 0) Tourner(im, angle);
            return im;
        }

        private static FrameworkElement Tourner(FrameworkElement e, double angle)
        {
            e.RenderTransform = new RotateTransform(angle);
            e.RenderTransformOrigin = new Point(0.5, 0.5);
            return e;
        }

        private static void Fondu(UIElement e, double vers) =>
            e.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(vers, TimeSpan.FromMilliseconds(200)));

        /// <summary>Une pastille blanche, avec son ombre à plat dessous.</summary>
        private static Grid Pastille(UIElement dedans, double hauteur, Thickness marges, byte ombre)
        {
            var g = new Grid { Height = hauteur + 4 };
            g.Children.Add(new Border { CornerRadius = new CornerRadius(hauteur / 2), Background = new SolidColorBrush(Color.FromArgb(ombre, 0x2A, 0x1C, 0x4E)), Margin = new Thickness(0, 4, 0, 0) });
            g.Children.Add(new Border { CornerRadius = new CornerRadius(hauteur / 2), Background = Brushes.White, Margin = new Thickness(0, 0, 0, 4), Padding = marges, Child = dedans });
            return g;
        }

        /// <summary>Une pastille ronde blanche (diamètre d), avec son ombre, et ce qu'on y met au centre.</summary>
        private static Grid PastilleRonde(UIElement dedans, double d)
        {
            var g = new Grid { Width = d, Height = d + 3 };
            g.Children.Add(new Ellipse { Width = d, Height = d, VerticalAlignment = VerticalAlignment.Bottom, Fill = new SolidColorBrush(Color.FromArgb(0x29, 0x2A, 0x1C, 0x4E)) });
            g.Children.Add(new Ellipse { Width = d, Height = d, VerticalAlignment = VerticalAlignment.Top, Fill = Brushes.White });
            if (dedans != null)
            {
                var centre = new Grid { Width = d, Height = d, VerticalAlignment = VerticalAlignment.Top };
                centre.Children.Add(dedans);
                g.Children.Add(centre);
            }
            return g;
        }

        /// <summary>Une note de musique (dessinée sur 30 × 34), de cette couleur, dans une boîte l × h.</summary>
        private static FrameworkElement Note(Color couleur, double l, double h)
        {
            var b = new SolidColorBrush(couleur);
            var c = new Canvas { Width = 30, Height = 34 };
            c.Children.Add(new Path
            {
                Data = Geometry.Parse("M11,26 V6 L26,3 V22"), Stroke = b, StrokeThickness = 4.5,
                StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round, StrokeLineJoin = PenLineJoin.Round,
            });
            Placer(c, new Ellipse { Width = 12, Height = 10, Fill = b }, 1, 22);
            Placer(c, new Ellipse { Width = 12, Height = 10, Fill = b }, 16, 18);
            return new Viewbox { Width = l, Height = h, Child = c };
        }

        /// <summary>Une étincelle blanche cernée d'encre (dessinée sur 40 × 40).</summary>
        private static FrameworkElement Etincelle(double taille)
        {
            var c = new Canvas { Width = 40, Height = 40 };
            c.Children.Add(new Path
            {
                Data = Geometry.Parse("M20,2 C22,13 27,18 38,20 C27,22 22,27 20,38 C18,27 13,22 2,20 C13,18 18,13 20,2 Z"),
                Fill = Brushes.White, Stroke = new SolidColorBrush(Encre), StrokeThickness = 2.5, StrokeLineJoin = PenLineJoin.Round,
            });
            return new Viewbox { Width = taille, Height = taille, Child = c };
        }

        /// <summary>Le cœur rose de l'étiquette « L'ami du jour » (dessiné sur 26 × 24).</summary>
        private static FrameworkElement Coeur()
        {
            var c = new Canvas { Width = 26, Height = 24 };
            c.Children.Add(new Path { Data = Geometry.Parse("M13,22 C3,15 1,9 4,5 C7,1 11,2 13,6 C15,2 19,1 22,5 C25,9 23,15 13,22 Z"), Fill = new SolidColorBrush(Rose) });
            return new Viewbox { Width = 26, Height = 24, VerticalAlignment = VerticalAlignment.Center, Child = c };
        }

        /// <summary>Le bonnet rouge du Père Noël (dessiné sur 44 × 38).</summary>
        private static FrameworkElement Bonnet()
        {
            var encre = new SolidColorBrush(Encre);
            var c = new Canvas { Width = 44, Height = 38 };
            c.Children.Add(new Path
            {
                Data = Geometry.Parse("M7,27 C8,13 18,4 29,5 C36,6 40,12 40,21 L34,19 C33,15 31,13 28,13 C31,18 33,23 33,27 Z"),
                Fill = new SolidColorBrush(Rouge), Stroke = encre, StrokeThickness = 2.6, StrokeLineJoin = PenLineJoin.Round,
            });
            Placer(c, new Rectangle { Width = 34, Height = 10, RadiusX = 5, RadiusY = 5, Fill = Brushes.White, Stroke = encre, StrokeThickness = 2.6 }, 3, 25);
            Placer(c, new Ellipse { Width = 9.2, Height = 9.2, Fill = Brushes.White, Stroke = encre, StrokeThickness = 2.6 }, 38.5 - 4.6, 22.5 - 4.6);
            return new Viewbox { Width = 42, Height = 38, Child = c };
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

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// LE LOTO des images (Jeux de société). Chaque joueur a un carton de six images ; on tire les jetons d'un sac de
    /// velours. L'enfant tire au regard (elle regarde le sac), le jeton sort et la voix dit son nom ; si l'image est sur
    /// son carton, elle la regarde pour y poser un jeton de verre. Le premier carton plein crie « Loto ! ».
    ///
    /// - Contre Nounours : il a son carton et pose ses jetons tout seul.
    /// - À deux : un proche a son carton et touche l'écran (le regard se met en pause le temps qu'il pose son jeton).
    /// - Rien que moi : un seul carton ; quelques jetons ne sont sur aucun carton.
    /// Six lotos : la ferme, le zoo, la mer, les fruits, les véhicules, les jouets (les images de la banque).
    ///
    /// Le niveau (Adaptive « loto ») : au niveau 0 le jeu sait à qui est le jeton, l'enfant n'a qu'à trouver la case,
    /// et le sac penche en sa faveur ; à partir du niveau 1, elle dit aussi « je ne l'ai pas » quand l'image
    /// n'est pas sur son carton, et le sac penche moins. Rien ne bouge tant que personne n'agit.
    /// </summary>
    public sealed class LotoGame : GameControl
    {
        private const double W = 1440, H = 720;

        private enum Mode { Nounours, Duo, Solo }
        private enum Etat { Choix, Attente, Tirage, Question, Autre, Fin }

        private static readonly Color Rouge = Color.FromRgb(0xE8, 0x43, 0x3A);
        private static readonly Color RougeClair = Color.FromRgb(0xFF, 0xB3, 0xA8);
        private static readonly Color Bleu = Color.FromRgb(0x2E, 0x7F, 0xE8);
        private static readonly Color BleuClair = Color.FromRgb(0xA8, 0xD0, 0xFF);
        private static readonly Color Encre = Color.FromRgb(0x3B, 0x2A, 0x5A);

        private sealed class Theme
        {
            public string Titre, Dit, Icone;
            public Color Teinte;
            public string[] Vignettes;
            public (string Img, string Nom)[] Items;
        }

        private static readonly Theme[] Themes =
        {
            new Theme { Titre = "La ferme", Dit = "le loto de la ferme", Icone = "🐮", Teinte = Color.FromRgb(0xFF, 0xD9, 0x6B), Vignettes = new[] { "vache", "cochon", "poule" },
                Items = new[] { ("chat", "le chat"), ("chien", "le chien"), ("vache", "la vache"), ("cochon", "le cochon"), ("mouton", "le mouton"), ("poule", "la poule"),
                                ("canard", "le canard"), ("lapin", "le lapin"), ("ane", "l'âne"), ("chevre", "la chèvre"), ("poussin", "le poussin"), ("souris", "la souris") } },
            new Theme { Titre = "Le zoo", Dit = "le loto du zoo", Icone = "🦁", Teinte = Color.FromRgb(0x8F, 0xE0, 0x8A), Vignettes = new[] { "lion", "girafe", "elephant" },
                Items = new[] { ("lion", "le lion"), ("elephant", "l'éléphant"), ("girafe", "la girafe"), ("zebre", "le zèbre"), ("singe", "le singe"), ("tigre", "le tigre"),
                                ("hippopotame", "l'hippopotame"), ("crocodile", "le crocodile"), ("kangourou", "le kangourou"), ("koala", "le koala"), ("panda", "le panda"), ("chameau", "le chameau") } },
            new Theme { Titre = "La mer", Dit = "le loto de la mer", Icone = "🐬", Teinte = Color.FromRgb(0x7F, 0xC8, 0xF8), Vignettes = new[] { "dauphin", "crabe", "poisson" },
                Items = new[] { ("baleine", "la baleine"), ("dauphin", "le dauphin"), ("poisson", "le poisson"), ("crabe", "le crabe"), ("pieuvre", "la pieuvre"), ("meduse", "la méduse"),
                                ("etoile-de-mer", "l'étoile de mer"), ("tortue", "la tortue"), ("requin", "le requin"), ("phoque", "le phoque"), ("coquillage", "le coquillage"), ("pingouin", "le pingouin") } },
            new Theme { Titre = "Les fruits", Dit = "le loto des fruits", Icone = "🍎", Teinte = Color.FromRgb(0xFF, 0x9E, 0xB5), Vignettes = new[] { "fraise", "banane", "pomme" },
                Items = new[] { ("pomme", "la pomme"), ("banane", "la banane"), ("fraise", "la fraise"), ("cerises", "les cerises"), ("poire", "la poire"), ("orange", "l'orange"),
                                ("citron", "le citron"), ("ananas", "l'ananas"), ("raisin", "le raisin"), ("pasteque", "la pastèque"), ("kiwi", "le kiwi"), ("noix-de-coco", "la noix de coco") } },
            new Theme { Titre = "Les véhicules", Dit = "le loto des véhicules", Icone = "🚗", Teinte = Color.FromRgb(0xFF, 0xA0, 0x6B), Vignettes = new[] { "voiture", "avion", "train" },
                Items = new[] { ("voiture", "la voiture"), ("bus", "le bus"), ("camion", "le camion"), ("tracteur", "le tracteur"), ("avion", "l'avion"), ("bateau", "le bateau"),
                                ("train", "le train"), ("velo", "le vélo"), ("moto", "la moto"), ("helicoptere", "l'hélicoptère"), ("fusee", "la fusée"), ("camion-pompier", "le camion de pompiers") } },
            new Theme { Titre = "Les jouets", Dit = "le loto des jouets", Icone = "🧸", Teinte = Color.FromRgb(0xC9, 0xA8, 0xFF), Vignettes = new[] { "ballon", "toupie", "robot" },
                Items = new[] { ("ballon", "le ballon"), ("poupee", "la poupée"), ("cubes", "les cubes"), ("toupie", "la toupie"), ("yoyo", "le yoyo"), ("puzzle", "le puzzle"),
                                ("robot", "le robot"), ("cheval-a-bascule", "le cheval à bascule"), ("tambour", "le tambour"), ("trottinette", "la trottinette"), ("xylophone", "le xylophone"), ("cerf-volant", "le cerf-volant") } },
        };

        // ── la partie ──
        private Mode _mode = Mode.Nounours;
        private Etat _etat = Etat.Choix;
        private Theme _theme;
        private int _niveau;
        private int _parties;
        private readonly Random _rng = new Random();
        private int[] _mien, _sien;                 // les images (indices dans Items) des deux cartons
        private bool[] _mienCouvert, _sienCouvert;
        private int[] _proprio;                     // pour chaque image : 0 l'enfant · 1 l'autre carton · 2 personne
        private readonly List<int> _sac = new List<int>();
        private int _tire = -1;                     // l'image tirée
        private int _tirages, _erreursTirage, _erreursPartie;
        private bool _gazePaused;
        private bool _ciblesSeules;

        // ── l'écran ──
        private Canvas _canvas, _fx;
        private readonly List<Button> _cartes = new List<Button>();
        private Button[] _cases;                    // les cases de l'enfant
        private FrameworkElement[] _casesAutre;     // les cases de l'autre carton (boutons à deux, cadres contre Nounours)
        private Point[] _centres, _centresAutre;
        private double _case, _caseAutre;
        private readonly Dictionary<int, Canvas> _couvreMien = new Dictionary<int, Canvas>(), _couvreSien = new Dictionary<int, Canvas>();
        private Button _sacBtn, _nonBtn;
        private RotateTransform _sacTourne;
        private Canvas _jeton;                      // le jeton tiré, sur la table
        private Canvas _halo;
        private Canvas _nounours;
        private TranslateTransform _nounoursSaut;
        private Border _anneau;                     // l'anneau d'or qui aide, après deux erreurs
        private Ellipse _place;                     // l'emplacement du jeton tiré, sur la table
        private Point _sacBouche, _tirage;
        private double _jetonEchelle;

        public LotoGame(Action celebrate) : base(celebrate)
        {
            // le regard n'actionne que les boutons (jamais de clic « dans le vide » sur la table)
            Loaded += (s, e) => { if (!_ciblesSeules) { GazeGate.PushTargetsOnly(); _ciblesSeules = true; } };
            Unloaded += (s, e) =>
            {
                ReleaseGaze();
                if (_ciblesSeules) { GazeGate.PopTargetsOnly(); _ciblesSeules = false; }
            };
#if VITRINE
            // la vitrine (« joue-bien ») demande où est la bonne réponse, pour jouer comme un enfant qui a compris
            Lib.Vitrine.BonneCible = () =>
            {
                if (!IsVisible) return null;
                var el = CibleVitrine();
                if (el == null || !el.IsVisible) return null;
                return el.PointToScreen(new Point(el.ActualWidth / 2, el.ActualHeight / 2));
            };
#endif
        }

        private void PauseGaze() { if (!_gazePaused) { GazeGate.Push(); _gazePaused = true; } }

        private void ReleaseGaze() { if (_gazePaused) { GazeGate.Pop(); _gazePaused = false; } }

        protected override void NewRound()
        {
            ReleaseGaze();
            ShowModeSetup();
        }

        // ══════════════════════════════════════════════════════════════════
        //  Les écrans de choix.
        // ══════════════════════════════════════════════════════════════════
        private void ShowModeSetup()
        {
            _etat = Etat.Choix;
            Locked = false;
            DisarmHint();
            Question.Text = "🐮 Le loto — avec qui veux-tu jouer ?";
            _canvas = new Canvas { Width = W, Height = H };
            _cartes.Clear();

            var nounours = new Func<double, FrameworkElement>[] { t => Cadre("lot_ours", t, t / 215, t / 2, t * 0.97) };
            // Nounours au milieu : c'est le choix le plus courant, et la carte du loto choisi ensuite (la ferme, en haut
            // à gauche) n'est pas au même endroit — le regard doit bouger entre deux choix pour pouvoir re-cliquer.
            _cartes.Add(SalleDeJeux.Poser(_canvas, SalleDeJeux.Carte(nounours, "Contre Nounours", "Nounours a son carton, lui aussi", 380, 330,
                Color.FromRgb(0xFF, 0xC9, 0x8A), () => { _mode = Mode.Nounours; ShowThemeSetup(); }), 530, 170));
            _cartes.Add(SalleDeJeux.Poser(_canvas, SalleDeJeux.Carte("👥", "À deux", "un proche a son carton et touche l'écran", 380, 330,
                Color.FromRgb(0xFF, 0x9E, 0xB5), () => { _mode = Mode.Duo; ShowThemeSetup(); }), 60, 170));
            var carton = new Func<double, FrameworkElement>[] { t => MiniCarton(t) };
            _cartes.Add(SalleDeJeux.Poser(_canvas, SalleDeJeux.Carte(carton, "Rien que moi", "un seul carton à remplir", 380, 330,
                Color.FromRgb(0x7F, 0xC8, 0xF8), () => { _mode = Mode.Solo; ShowThemeSetup(); }), 1000, 170));

            SetBody(_canvas);
            Schedule(400, () => Speak("Le loto ! Tu joues contre Nounours, à deux, ou rien que toi ?"));
        }

        private void ShowThemeSetup()
        {
            ReleaseGaze();
            _etat = Etat.Choix;
            Locked = false;
            DisarmHint();
            Question.Text = "🐮 Quel loto ?";
            _canvas = new Canvas { Width = W, Height = H };
            _cartes.Clear();

            double w = 420, h = 280, gap = 40;
            double x0 = (W - 3 * w - 2 * gap) / 2;
            for (int k = 0; k < Themes.Length; k++)
            {
                var th = Themes[k];
                var dessins = th.Vignettes.Select(n => (Func<double, FrameworkElement>)(t => ImageBanque(n, t))).ToList();
                int choix = k;
                _cartes.Add(SalleDeJeux.Poser(_canvas, SalleDeJeux.Carte(dessins, th.Titre, null, w, h, th.Teinte, () => StartGame(Themes[choix])),
                    x0 + (k % 3) * (w + gap), 40 + (k / 3) * (h + 40)));
            }
            SetBody(_canvas);
            Schedule(350, () => Speak("Choisis ton loto : la ferme, le zoo, la mer, les fruits, les véhicules, ou les jouets !"));
        }

        // ══════════════════════════════════════════════════════════════════
        //  La table de jeu.
        // ══════════════════════════════════════════════════════════════════
        private void StartGame(Theme th)
        {
            _theme = th;
            _niveau = Adaptive.Level("loto");
            _parties++;
            _tirages = 0;
            _erreursPartie = 0;
            _tire = -1;
            Locked = true;
            DisarmHint();

            // les cartons : six images pour l'enfant, six pour l'autre (ou, seule, quelques images qui ne sont à personne)
            var ordre = GameKit.Shuffle(Enumerable.Range(0, th.Items.Length));
            _mien = ordre.Take(6).ToArray();
            _sien = ordre.Skip(6).Take(6).ToArray();
            _mienCouvert = new bool[6];
            _sienCouvert = new bool[6];
            _proprio = Enumerable.Repeat(2, th.Items.Length).ToArray();
            foreach (var i in _mien) _proprio[i] = 0;
            if (_mode != Mode.Solo) foreach (var i in _sien) _proprio[i] = 1;
            _sac.Clear();
            _sac.AddRange(_mien);
            if (_mode != Mode.Solo) _sac.AddRange(_sien);
            else _sac.AddRange(_sien.Take(_niveau == 0 ? 2 : 3));
            _couvreMien.Clear();
            _couvreSien.Clear();

            _canvas = new Canvas { Width = W, Height = H };
            Question.Text = th.Icone + " " + Majuscule(th.Dit);

            // ── le carton de l'enfant, à gauche ──
            _case = 196;
            _cases = new Button[6];
            _centres = Carton(24, 96, _case, 12, Rouge, "⭐ Mon carton", _mien, true, out var boutons, out _);
            for (int k = 0; k < 6; k++)
            {
                _cases[k] = (Button)boutons[k];
                int idx = k;
                _cases[k].Click += (s, e) => CaseClic(idx);
            }

            // ── le sac, le jeton tiré, l'autre carton ──
            double sacX, sacPied, sacE, tokX, tokY;
            if (_mode == Mode.Solo)
            {
                sacX = 940; sacPied = 380; sacE = 1.0;
                tokX = 1230; tokY = 300; _jetonEchelle = 1.0;
            }
            else
            {
                sacX = 850; sacPied = 300; sacE = 0.78;
                tokX = 850; tokY = 448; _jetonEchelle = 0.84;

                _caseAutre = 112;
                var titre = _mode == Mode.Nounours ? "Nounours" : "L'autre joueur ✋";
                _centresAutre = Carton(1030, 330, _caseAutre, 8, Bleu, titre, _sien, _mode == Mode.Duo, out _casesAutre, out _);
                if (_mode == Mode.Duo)
                    for (int k = 0; k < 6; k++)
                    {
                        int idx = k;
                        ((Button)_casesAutre[k]).Click += (s, e) => CaseAutreClic(idx);
                    }
                if (_mode == Mode.Nounours)
                {
                    _nounoursSaut = new TranslateTransform();
                    _nounours = Dessin("lot_ours", 0.95);
                    _nounours.RenderTransform = _nounoursSaut;
                    Pose(_canvas, _nounours, 1222, 316);
                }
                else
                {
                    var main = Art.ForEmoji("👥", 130);
                    main.IsHitTestVisible = false;
                    Pose(_canvas, main, 1157, 150);
                }
            }

            // l'emplacement du jeton tiré : un rond clair sur la table
            var place = new Ellipse
            {
                Width = 220 * _jetonEchelle + 26, Height = 220 * _jetonEchelle + 26,
                Fill = new SolidColorBrush(Color.FromArgb(0x55, 0xFF, 0xFF, 0xFF)),
                Stroke = new SolidColorBrush(Color.FromArgb(0xAA, 0xFF, 0xFF, 0xFF)), StrokeThickness = 4,
                StrokeDashArray = new DoubleCollection { 3, 2 }, IsHitTestVisible = false,
            };
            Pose(_canvas, place, tokX - place.Width / 2, tokY - place.Height / 2);
            _place = place;
            _tirage = new Point(tokX, tokY);

            // le sac : un bouton transparent, le dessin dedans (on le regarde pour tirer)
            double sw = 300 * sacE, sh = 300 * sacE;
            var dedans = new Canvas { Width = sw, Height = sh };
            var sac = Dessin("sac", sacE);
            Canvas.SetLeft(sac, sw / 2);
            Canvas.SetTop(sac, sh - 6 * sacE);
            dedans.Children.Add(sac);
            _sacTourne = new RotateTransform(0, sw / 2, sh - 6 * sacE);
            dedans.RenderTransform = _sacTourne;
            _sacBtn = new Button
            {
                Style = (Style)Application.Current.Resources["BalloonButton"],
                Width = sw, Height = sh, Content = dedans,
            };
            _sacBtn.Click += (s, e) => SacClic();
            Pose(_canvas, _sacBtn, sacX - sw / 2, sacPied - sh);
            _sacBouche = new Point(sacX, sacPied - 262 * sacE);

            // « Je ne l'ai pas » (à partir du niveau 1)
            if (_niveau >= 1)
            {
                var icone = new Canvas { Width = 128, Height = 100 };
                var d = Dessin("pas_moi", 0.56);
                Canvas.SetLeft(d, 62);
                Canvas.SetTop(d, 46);
                icone.Children.Add(d);
                var pile = new StackPanel();
                pile.Children.Add(icone);
                pile.Children.Add(new TextBlock { Text = "Je ne l'ai pas", FontSize = 23, FontWeight = FontWeights.Bold, Foreground = new SolidColorBrush(Encre), HorizontalAlignment = HorizontalAlignment.Center });
                _nonBtn = new Button { Style = (Style)Application.Current.Resources["AnswerButton"], Width = 236, Height = 166, Content = pile, Visibility = Visibility.Hidden };
                _nonBtn.Click += (s, e) => NonClic();
                Pose(_canvas, _nonBtn, tokX - 118, _mode == Mode.Solo ? 500 : 548);
            }
            else _nonBtn = null;

            // le calque des jetons qui volent et des jetons posés (au-dessus de tout, jamais cliquable)
            _fx = new Canvas { Width = W, Height = H, IsHitTestVisible = false };
            _canvas.Children.Add(_fx);

            SetBody(_canvas);
            _etat = Etat.Attente;
            Rafraichit();
            Schedule(500, () =>
            {
                Speak(Majuscule(th.Dit) + " ! Regarde le sac pour tirer une image.");
                Locked = false;
                Rafraichit();
                ArmHint(_sacBtn, () => "Regarde le sac pour tirer une image !");
            });
        }

        /// <summary>Un carton de loto : un cadre de couleur, un titre, trois colonnes et deux rangées d'images. Rend le
        /// centre de chaque case (dans le canevas) et les cases (des boutons, ou de simples cadres).</summary>
        private Point[] Carton(double x, double y, double c, double gap, Color couleur, string titre, int[] images, bool boutons,
                               out FrameworkElement[] cases, out Border cadre)
        {
            double pad = c > 150 ? 22 : 14, bande = c > 150 ? 62 : 46;
            double w = 3 * c + 2 * gap + 2 * pad, h = 2 * c + gap + 2 * pad + bande;
            SalleDeJeux.Ombre(_canvas, x, y, w, h, 30);
            cadre = new Border
            {
                Width = w, Height = h, CornerRadius = new CornerRadius(30),
                Background = new LinearGradientBrush(SalleDeJeux.Melange(couleur, Colors.White, 0.12), SalleDeJeux.Melange(couleur, SalleDeJeux.Contour, 0.18), 90),
                BorderBrush = new SolidColorBrush(SalleDeJeux.Contour), BorderThickness = new Thickness(5), IsHitTestVisible = false,
            };
            Pose(_canvas, cadre, x, y);
            var fond = new Border
            {
                Width = w - 2 * pad + 12, Height = h - bande - 2 * pad + 12, CornerRadius = new CornerRadius(20),
                Background = new SolidColorBrush(SalleDeJeux.Melange(couleur, Colors.White, 0.82)), IsHitTestVisible = false,
            };
            Pose(_canvas, fond, x + pad - 6, y + bande + pad - 6);
            var t = new TextBlock
            {
                Text = titre, FontSize = c > 150 ? 34 : 26, FontWeight = FontWeights.Bold, Foreground = Brushes.White,
                Width = w, TextAlignment = TextAlignment.Center, IsHitTestVisible = false,
            };
            Pose(_canvas, t, x, y + (bande - (c > 150 ? 44 : 34)) / 2 + 4);

            var centres = new Point[6];
            cases = new FrameworkElement[6];
            for (int k = 0; k < 6; k++)
            {
                double cx = x + pad + (k % 3) * (c + gap), cy = y + bande + pad + (k / 3) * (c + gap);
                var img = ImageBanque(_theme.Items[images[k]].Img, c - (c > 150 ? 40 : 22));
                FrameworkElement cas;
                if (boutons)
                {
                    cas = new Button
                    {
                        Style = (Style)Application.Current.Resources["AnswerButton"], Margin = new Thickness(0),
                        Width = c, Height = c, Background = SalleDeJeux.BoisClair(), Content = img,
                    };
                }
                else
                {
                    cas = new Border
                    {
                        Width = c, Height = c, CornerRadius = new CornerRadius(18), Background = SalleDeJeux.BoisClair(),
                        BorderBrush = new SolidColorBrush(SalleDeJeux.Melange(couleur, SalleDeJeux.Contour, 0.3)), BorderThickness = new Thickness(2),
                        Child = img, IsHitTestVisible = false,
                    };
                }
                Pose(_canvas, cas, cx, cy);
                cases[k] = cas;
                centres[k] = new Point(cx + c / 2, cy + c / 2);
            }
            return centres;
        }

        // ══════════════════════════════════════════════════════════════════
        //  Le tirage.
        // ══════════════════════════════════════════════════════════════════
        private void SacClic()
        {
            if (_etat != Etat.Attente || Locked) return;
            Tirer();
        }

        private void Tirer()
        {
            if (_sac.Count == 0) return;
            _etat = Etat.Tirage;
            Locked = true;
            Rafraichit();
            DisarmHint();
            _tirages++;
            _erreursTirage = 0;

            // le sac penche du côté de l'enfant (beaucoup au niveau 0, un peu ensuite : Nounours gagne parfois, pas trop souvent)
            var a = _sac.Where(i => _proprio[i] == 0).ToList();
            var b = _sac.Where(i => _proprio[i] != 0).ToList();
            double p = _mode == Mode.Solo ? (_niveau == 0 ? 0.75 : 0.65) : (_niveau == 0 ? 0.7 : _niveau == 1 ? 0.62 : 0.55);
            _tire = a.Count > 0 && (b.Count == 0 || _rng.NextDouble() < p) ? a[_rng.Next(a.Count)] : b[_rng.Next(b.Count)];
            _sac.Remove(_tire);

            // le sac se secoue (les jetons tintent dedans)…
            try { SoundFx.Dice(); } catch { }
            var secoue = new DoubleAnimationUsingKeyFrames { Duration = TimeSpan.FromMilliseconds(620) };
            foreach (var (t, v) in new[] { (0.0, 0.0), (0.15, -9.0), (0.35, 8.0), (0.55, -6.0), (0.75, 4.0), (1.0, 0.0) })
                secoue.KeyFrames.Add(new EasingDoubleKeyFrame(v, KeyTime.FromPercent(t), new SineEase()));
            _sacTourne.BeginAnimation(RotateTransform.AngleProperty, secoue);

            // … puis le jeton sort, monte et vient se poser sous les yeux de l'enfant, dans un halo doré
            Schedule(560, () =>
            {
                _halo = Dessin("halo_tirage", _jetonEchelle);
                _halo.Opacity = 0;
                Pose(_fx, _halo, _tirage.X, _tirage.Y);
                _halo.BeginAnimation(OpacityProperty, new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(500)) { BeginTime = TimeSpan.FromMilliseconds(400) });

                _jeton = Jeton(_tire);
                Pose(_fx, _jeton, _sacBouche.X, _sacBouche.Y);
                Vole(_jeton, _sacBouche, _tirage, 0.25, _jetonEchelle, 700, 120, () =>
                {
                    try { SoundFx.PopSound(); } catch { }
                    Annonce();
                });
            });
        }

        private string Nom(int item) => _theme.Items[item].Nom;

        private void Annonce()
        {
            string nom = Nom(_tire);
            int a = _proprio[_tire];
            if (_niveau >= 1)
            {
                // la vraie question : l'a-t-elle sur son carton ?
                _etat = Etat.Question;
                Montre(_nonBtn, true);
                Speak(Majuscule(nom) + " ! Tu as " + nom + " sur ton carton ?");
                Locked = false;
                Rafraichit();
                ArmHint(a == 0 ? (FrameworkElement)_cases[Array.IndexOf(_mien, _tire)] : _nonBtn,
                    () => a == 0 ? "Regarde bien ton carton : " + nom + " est là !" : "Si tu ne l'as pas, regarde le bouton : je ne l'ai pas.");
                return;
            }
            if (a == 0)
            {
                _etat = Etat.Question;
                string[] phrases = _tirages <= 1
                    ? new[] { Majuscule(nom) + " ! Cherche " + nom + " sur ton carton !" }
                    : new[] { Majuscule(nom) + " ! Où est " + nom + " ?", Majuscule(nom) + " ! Trouve " + nom + " sur ton carton !", Majuscule(nom) + " ! Regarde " + nom + " sur ton carton !" };
                Speak(phrases[_rng.Next(phrases.Length)]);
                Locked = false;
                Rafraichit();
                ArmHint(_cases[Array.IndexOf(_mien, _tire)], () => "Regarde bien ton carton : " + nom + " est là !");
            }
            else PasAMoi(false);
        }

        /// <summary>L'image n'est pas sur le carton de l'enfant : elle part chez Nounours, chez l'autre joueur, ou de côté.</summary>
        private void PasAMoi(bool elleLaDit)
        {
            _etat = Etat.Autre;
            Locked = true;
            Rafraichit();
            DisarmHint();
            Montre(_nonBtn, false);
            string nom = Nom(_tire);
            string debut = elleLaDit ? "Bien vu ! " : Majuscule(nom) + " ! ";
            if (_mode == Mode.Nounours)
            {
                Speak(debut + "C'est Nounours qui l'a !");
                Saute(_nounoursSaut, 2);
                int k = Array.IndexOf(_sien, _tire);
                Schedule(900, () => PoseJeton(false, k));
            }
            else if (_mode == Mode.Duo)
            {
                Speak(debut + "C'est sur l'autre carton ! On touche la bonne case pour poser le jeton.");
                PauseGaze();
                Locked = false;
                Rafraichit();
            }
            else
            {
                Speak(debut + (elleLaDit ? "Pas sur ton carton !" : "Pas sur ton carton. Au suivant !"));
                Schedule(1100, () => Range(() => Suite()));
            }
        }

        // ══════════════════════════════════════════════════════════════════
        //  Les réponses.
        // ══════════════════════════════════════════════════════════════════
        private void CaseClic(int k)
        {
            if (_etat != Etat.Question || Locked) return;
            string nom = Nom(_tire);
            if (_mien[k] == _tire && !_mienCouvert[k])
            {
                _etat = Etat.Autre;
                Locked = true;
                Rafraichit();
                DisarmHint();
                Montre(_nonBtn, false);
                Speak(new[] { "Oui ! ", "Bravo ! ", "Bien trouvé ! ", "C'est ça ! " }[_rng.Next(4)] + Majuscule(nom) + " !");
                PoseJeton(true, k);
                return;
            }
            Erreur(_cases[k]);
            if (_mienCouvert[k]) Speak("Celui-là a déjà son jeton. Cherche " + nom + " !");
            else if (_proprio[_tire] == 0) Speak("Ça, c'est " + Nom(_mien[k]) + ". Cherche " + nom + " !");
            else Speak("Ça, c'est " + Nom(_mien[k]) + ". " + Majuscule(nom) + ", tu l'as vraiment ?");
        }

        private void NonClic()
        {
            if (_etat != Etat.Question || Locked) return;
            if (_proprio[_tire] != 0) { PasAMoi(true); return; }
            Erreur(_nonBtn);
            Speak("Regarde bien… " + Nom(_tire) + " est sur ton carton !");
        }

        private void CaseAutreClic(int k)
        {
            if (_etat != Etat.Autre || _mode != Mode.Duo || Locked || _proprio[_tire] != 1) return;
            if (_sien[k] == _tire && !_sienCouvert[k])
            {
                Locked = true;
                Rafraichit();
                PoseJeton(false, k);
                return;
            }
            Shake(_casesAutre[k]);
            Speak("Pas celle-là ! Cherche " + Nom(_tire) + ".");
        }

        private void Erreur(FrameworkElement el)
        {
            Shake(el);
            _erreursTirage++;
            _erreursPartie++;
            if (_erreursTirage == 2)
            {
                // l'anneau d'or montre la bonne réponse (il ne bouge pas : il attend le regard)
                FrameworkElement bonne = _proprio[_tire] == 0 ? _cases[Array.IndexOf(_mien, _tire)] : _nonBtn;
                if (bonne != null) Entoure(bonne);
            }
        }

        private void Entoure(FrameworkElement el)
        {
            Desentoure();
            double x = Canvas.GetLeft(el), y = Canvas.GetTop(el);
            _anneau = new Border
            {
                Width = el.Width + 20, Height = el.Height + 20, CornerRadius = new CornerRadius(34),
                BorderBrush = new SolidColorBrush(Color.FromRgb(0xFF, 0xC1, 0x07)), BorderThickness = new Thickness(9), IsHitTestVisible = false,
            };
            Pose(_fx, _anneau, x - 10, y - 10);
        }

        /// <summary>Seul ce qui attend le regard est une cible : le sac quand on peut tirer, les cases quand une image
        /// est à trouver (et, à deux, les cases de l'autre quand c'est à lui). Le reste du temps, le regard posé ne
        /// remplit rien : pas de clic perdu — le regard doit s'éloigner du dernier clic avant d'en refaire un, et un
        /// clic avalé pendant que le jeton vole obligerait l'enfant à détourner les yeux du sac sans savoir pourquoi.</summary>
        private void Rafraichit()
        {
            if (_sacBtn == null || _cases == null) return;
            _sacBtn.IsEnabled = _etat == Etat.Attente && !Locked;
            bool question = _etat == Etat.Question && !Locked;
            foreach (var c in _cases) c.IsEnabled = question;
            if (_nonBtn != null) _nonBtn.IsEnabled = question;
            if (_mode == Mode.Duo && _casesAutre != null)
                foreach (var c in _casesAutre) c.IsEnabled = _etat == Etat.Autre && !Locked;
        }

        private void Desentoure()
        {
            if (_anneau != null) _fx.Children.Remove(_anneau);
            _anneau = null;
        }

        // ══════════════════════════════════════════════════════════════════
        //  Les jetons.
        // ══════════════════════════════════════════════════════════════════
        /// <summary>Le jeton tiré vole jusqu'à la case ; un jeton de verre de la couleur du joueur la couvre.</summary>
        private void PoseJeton(bool mien, int k)
        {
            Desentoure();
            var centre = mien ? _centres[k] : _centresAutre[k];
            double c = mien ? _case : _caseAutre;
            if (_halo != null) { var h = _halo; Fondu(h, 300, () => _fx.Children.Remove(h)); _halo = null; }
            var j = _jeton;
            _jeton = null;
            Vole(j, _tirage, centre, _jetonEchelle, c / 230, 620, 90, () =>
            {
                _fx.Children.Remove(j);
                var couvre = Dessin("jeton_couvre", c * 0.47 / 80, "c", Hex(mien ? Rouge : Bleu), "c2", Hex(mien ? RougeClair : BleuClair));
                var echelle = new ScaleTransform(1, 1);
                couvre.RenderTransform = echelle;
                Pose(_fx, couvre, centre.X, centre.Y);
                var pop = new DoubleAnimation(1.45, 1, TimeSpan.FromMilliseconds(380)) { EasingFunction = new BackEase { EasingMode = EasingMode.EaseOut, Amplitude = 0.6 } };
                echelle.BeginAnimation(ScaleTransform.ScaleXProperty, pop);
                echelle.BeginAnimation(ScaleTransform.ScaleYProperty, pop);
                try { SoundFx.PopSound(); } catch { }
                if (mien)
                {
                    _mienCouvert[k] = true;
                    _couvreMien[k] = couvre;
                    RewardStar();
                }
                else
                {
                    _sienCouvert[k] = true;
                    _couvreSien[k] = couvre;
                    ReleaseGaze();
                }
                Schedule(450, Suite);
            });
        }

        /// <summary>L'image n'est à personne : le jeton rapetisse et retourne au sac.</summary>
        private void Range(Action fini)
        {
            if (_halo != null) { var h = _halo; Fondu(h, 300, () => _fx.Children.Remove(h)); _halo = null; }
            var j = _jeton;
            _jeton = null;
            if (j == null) { fini(); return; }
            Vole(j, _tirage, _sacBouche, _jetonEchelle, 0.2, 600, 80, () => { _fx.Children.Remove(j); fini(); });
        }

        private void Suite()
        {
            if (_mienCouvert.All(v => v)) { Victoire(true); return; }
            if (_mode != Mode.Solo && _sienCouvert.All(v => v)) { Victoire(false); return; }
            if (_sac.Count == 0) { Victoire(true); return; } // (ne devrait pas arriver)
            _etat = Etat.Attente;
            _tire = -1;
            Locked = false;
            Rafraichit();
            ArmHint(_sacBtn, () => "Regarde le sac pour tirer une image !");
            if (_tirages == 1 || _rng.Next(4) == 0) Speak(new[] { "À toi de tirer !", "On tire la suivante ?", "Regarde le sac !" }[_rng.Next(3)]);
        }

        // ══════════════════════════════════════════════════════════════════
        //  Loto !
        // ══════════════════════════════════════════════════════════════════
        private void Victoire(bool enfant)
        {
            _etat = Etat.Fin;
            Locked = true;
            Rafraichit();
            DisarmHint();
            ReleaseGaze();
            Montre(_nonBtn, false);

            // les jetons du carton plein sautent en vague, et le grand « LOTO ! » apparaît dessus
            var jetons = enfant ? _couvreMien : _couvreSien;
            int n = 0;
            foreach (var kv in jetons.OrderBy(kv => kv.Key))
            {
                var t = new TranslateTransform();   // (le « pop » de pose est fini : l'échelle est revenue à 1)
                kv.Value.RenderTransform = t;
                var saut = new DoubleAnimation(0, -26, TimeSpan.FromMilliseconds(220)) { AutoReverse = true, BeginTime = TimeSpan.FromMilliseconds(120 * n++), RepeatBehavior = new RepeatBehavior(2), EasingFunction = new SineEase() };
                t.BeginAnimation(TranslateTransform.YProperty, saut);
            }
            var centre = enfant ? new Point(24 + 328, 96 + 285) : new Point(1030 + 192, 330 + 150);
            var mot = Mot("LOTO !", enfant ? 150 : 84);
            var e = new ScaleTransform(0.2, 0.2);
            var r = new RotateTransform(-6);
            var tg = new TransformGroup();
            tg.Children.Add(e);
            tg.Children.Add(r);
            mot.RenderTransform = tg;
            Pose(_fx, mot, centre.X, centre.Y);
            var pop = new DoubleAnimation(0.2, 1, TimeSpan.FromMilliseconds(520)) { EasingFunction = new BackEase { EasingMode = EasingMode.EaseOut, Amplitude = 0.8 } };
            e.BeginAnimation(ScaleTransform.ScaleXProperty, pop);
            e.BeginAnimation(ScaleTransform.ScaleYProperty, pop);

            if (enfant)
            {
                GameKit.Success();
                Celebrate();
                Speak("Carton plein ! Loto ! Bravo, tu as gagné !");
            }
            else if (_mode == Mode.Nounours)
            {
                Saute(_nounoursSaut, 3);
                Speak("Loto pour Nounours ! Son carton est plein. On rejoue ?");
            }
            else Speak("Loto pour l'autre joueur ! Son carton est plein. On rejoue ?");

            // le niveau : une partie sans (presque) aucune erreur monte, une partie difficile redescend
            if (_erreursPartie <= 2) Adaptive.Report("loto", true);
            else if (_erreursPartie >= 5) Adaptive.Report("loto", false);

            Schedule(5600, ShowThemeSetup);
        }

        // ══════════════════════════════════════════════════════════════════
        //  Les petits outils.
        // ══════════════════════════════════════════════════════════════════
        /// <summary>Un dessin du loto (LotoArt), l'origine du dessin au point où on le pose.</summary>
        private static Canvas Dessin(string nom, double echelle, params string[] couleurs)
        {
            var c = new Canvas { Width = 0, Height = 0, IsHitTestVisible = false };
            c.Children.Add(VecToile.Vignette(LotoArt.Dessins[nom], echelle, 0, false, false, couleurs));
            return c;
        }

        /// <summary>Un dessin du loto dans une boîte carrée (pour les cartes de choix).</summary>
        private static FrameworkElement Cadre(string nom, double taille, double echelle, double ox, double oy)
        {
            var c = new Canvas { Width = taille, Height = taille, IsHitTestVisible = false, ClipToBounds = false };
            var d = Dessin(nom, echelle);
            Canvas.SetLeft(d, ox);
            Canvas.SetTop(d, oy);
            c.Children.Add(d);
            return c;
        }

        /// <summary>Un petit carton de six images (la carte « Rien que moi »).</summary>
        private static FrameworkElement MiniCarton(double taille)
        {
            var g = new Border
            {
                Width = taille * 1.25, Height = taille * 0.92, CornerRadius = new CornerRadius(14), Padding = new Thickness(6),
                Background = new SolidColorBrush(Rouge), BorderBrush = new SolidColorBrush(SalleDeJeux.Contour), BorderThickness = new Thickness(3),
            };
            var u = new UniformGrid { Rows = 2, Columns = 3 };
            foreach (var n in new[] { "chat", "pomme", "voiture", "ballon", "dauphin", "lion" })
                u.Children.Add(new Border { Margin = new Thickness(2), CornerRadius = new CornerRadius(6), Background = SalleDeJeux.BoisClair(), Child = ImageBanque(n, taille * 0.3) });
            g.Child = u;
            return g;
        }

        private static Image ImageBanque(string nom, double taille)
        {
            var img = new Image { Source = Art.Find(nom), Width = taille, Height = taille, Stretch = Stretch.Uniform, IsHitTestVisible = false };
            RenderOptions.SetBitmapScalingMode(img, BitmapScalingMode.HighQuality);
            return img;
        }

        /// <summary>Le jeton de bois avec son image (l'origine au centre ; rayon 110 à l'échelle 1).</summary>
        private Canvas Jeton(int item)
        {
            var c = Dessin("jeton_bois", 1);
            var img = ImageBanque(_theme.Items[item].Img, 158);
            Canvas.SetLeft(img, -79);
            Canvas.SetTop(img, -79);
            c.Children.Add(img);
            return c;
        }

        /// <summary>Fait voler un élément posé (origine au centre) de a à b, en arc, en changeant d'échelle.</summary>
        private static void Vole(Canvas el, Point a, Point b, double e0, double e1, int ms, double arc, Action fini)
        {
            var d = TimeSpan.FromMilliseconds(ms);
            var doux = new SineEase { EasingMode = EasingMode.EaseInOut };
            var echelle = new ScaleTransform(e0, e0);
            var leve = new TranslateTransform();
            var g = new TransformGroup();
            g.Children.Add(echelle);
            g.Children.Add(leve);
            el.RenderTransform = g;
            var ax = new DoubleAnimation(a.X, b.X, d) { EasingFunction = doux };
            var ay = new DoubleAnimation(a.Y, b.Y, d) { EasingFunction = doux };
            if (fini != null) ax.Completed += (s, e) => fini();
            el.BeginAnimation(Canvas.LeftProperty, ax);
            el.BeginAnimation(Canvas.TopProperty, ay);
            var sc = new DoubleAnimation(e0, e1, d) { EasingFunction = doux };
            echelle.BeginAnimation(ScaleTransform.ScaleXProperty, sc);
            echelle.BeginAnimation(ScaleTransform.ScaleYProperty, sc);
            leve.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(0, -arc, TimeSpan.FromMilliseconds(ms / 2.0)) { AutoReverse = true, EasingFunction = new SineEase { EasingMode = EasingMode.EaseOut } });
        }

        private static void Saute(TranslateTransform t, int fois)
        {
            if (t == null) return;
            t.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(0, -34, TimeSpan.FromMilliseconds(200))
            { AutoReverse = true, RepeatBehavior = new RepeatBehavior(fois), EasingFunction = new SineEase { EasingMode = EasingMode.EaseOut } });
        }

        private static void Fondu(UIElement el, int ms, Action fini)
        {
            var a = new DoubleAnimation(el.Opacity, 0, TimeSpan.FromMilliseconds(ms));
            a.Completed += (s, e) => fini();
            el.BeginAnimation(OpacityProperty, a);
        }

        private static void Montre(Button b, bool oui)
        {
            if (b == null) return;
            if (!oui) { b.Visibility = Visibility.Hidden; return; }
            b.Visibility = Visibility.Visible;
            b.RenderTransformOrigin = new Point(0.5, 0.5);
            var e = new ScaleTransform(0.6, 0.6);
            b.RenderTransform = e;
            var pop = new DoubleAnimation(0.6, 1, TimeSpan.FromMilliseconds(300)) { EasingFunction = new BackEase { EasingMode = EasingMode.EaseOut, Amplitude = 0.6 } };
            e.BeginAnimation(ScaleTransform.ScaleXProperty, pop);
            e.BeginAnimation(ScaleTransform.ScaleYProperty, pop);
        }

        /// <summary>Un grand mot de fête : les lettres cernées de sombre, dorées, centrées sur l'origine.</summary>
        private static Canvas Mot(string texte, double taille)
        {
            var c = new Canvas { Width = 0, Height = 0, IsHitTestVisible = false };
            try
            {
                var ft = new FormattedText(texte, CultureInfo.GetCultureInfo("fr-FR"), FlowDirection.LeftToRight,
                    new Typeface(new FontFamily("Arial Black, Arial"), FontStyles.Normal, FontWeights.Black, FontStretches.Normal), taille, Brushes.Black, 1.0);
                var g = ft.BuildGeometry(new Point(-ft.Width / 2, -ft.Height / 2));
                if (g.CanFreeze) g.Freeze();
                c.Children.Add(new Path { Data = g, Stroke = new SolidColorBrush(SalleDeJeux.Contour), StrokeThickness = taille * 0.14, StrokeLineJoin = PenLineJoin.Round });
                c.Children.Add(new Path { Data = g, Fill = new LinearGradientBrush(Color.FromRgb(0xFF, 0xF2, 0x7A), Color.FromRgb(0xFF, 0x8A, 0x1E), 90) });
            }
            catch { }
            return c;
        }

        private static void Pose(Canvas parent, UIElement el, double x, double y)
        {
            Canvas.SetLeft(el, x);
            Canvas.SetTop(el, y);
            parent.Children.Add(el);
        }

        private static string Hex(Color c) => "#" + c.R.ToString("X2") + c.G.ToString("X2") + c.B.ToString("X2");

        private static string Majuscule(string s) => string.IsNullOrEmpty(s) ? s : char.ToUpper(s[0]) + s.Substring(1);

#if VITRINE
        /// <summary>Pour la vitrine : ce que regarderait un enfant qui a compris.</summary>
        private FrameworkElement CibleVitrine()
        {
            switch (_etat)
            {
                case Etat.Choix:
                    if (_cartes.Count == 3) return _cartes[0];
                    return _cartes.Count == 6 ? _cartes[(_parties) % 6] : null;
                case Etat.Attente:
                    return Locked ? null : _sacBtn;
                case Etat.Question:
                    if (Locked || _tire < 0) return null;
                    return _proprio[_tire] == 0 ? (FrameworkElement)_cases[Array.IndexOf(_mien, _tire)] : _nonBtn;
                case Etat.Tirage:
                case Etat.Autre:
                    return _place; // on suit le jeton des yeux, comme un enfant
                default:
                    return null;
            }
        }
#endif
    }
}

using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// Le vrai jeu des PETITS CHEVAUX (jeu de dada), règles classiques :
    /// - 2 à 4 joueurs, 4 chevaux chacun (ou 2 pour une partie rapide) ;
    /// - il faut un 6 pour sortir un cheval de l'écurie, et tout 6 fait rejouer ;
    /// - on fait le tour du plateau (56 cases) ; tomber sur un cheval adverse le
    ///   renvoie à son écurie ; on ne peut pas poser deux de ses chevaux sur la
    ///   même case ;
    /// - il faut tomber PILE sur sa dernière case (sinon on avance puis on recule
    ///   du surplus), puis monter l'escalier marche par marche avec le chiffre
    ///   EXACT : 1, puis 2, puis 3, 4, 5 et 6 — en haut, le cheval est arrivé ;
    /// - le premier joueur dont tous les chevaux sont arrivés gagne.
    /// Le joueur 1 (Rouge) est l'enfant, au regard ; chaque autre joueur peut
    /// être un humain au toucher OU un ordinateur (niveau réglable : très
    /// facile, facile, malin) — l'enfant peut donc jouer même toute seule.
    ///
    /// Le plateau, les chevaux et le dé sont en 3D : rendus une fois pour toutes
    /// (three.js, desktop/jeux-dessines/chevaux3d) en images ; la tablette ne
    /// fait que les poser et les déplacer — aucun calcul 3D, elle reste fraîche.
    /// Les positions des cases viennent de ChevauxPlateau (généré avec les images).
    /// </summary>
    public sealed class HorseGame : GameControl
    {
        private const double W = 1440, H = 760;
        private const int Track = 56;                  // cases de la piste

        // Le plateau 3D affiché à gauche ; le panneau (tour, dé, arrivés, règle) à droite.
        private const double BL = 6, BT = 60, BW = 1000;
        private static readonly double BD = BW / ChevauxPlateau.LargeurImage;
        private const double Zoom = 1.12;              // les chevaux, un peu plus gros que nature
        private const double PanX = 1030, PanW = 396;  // le panneau de droite

        // Départs : 7 = milieu du bord proche (Rouge), 21 gauche (Bleu), 35 fond (Vert), 49 droite (Jaune).
        private static readonly int[] StartIdx = { 7, 21, 35, 49 };
        private static readonly Color[] PColor =
        {
            Color.FromRgb(0xE8, 0x43, 0x3A), // Rouge — l'enfant
            Color.FromRgb(0x2E, 0x7F, 0xE8), // Bleu
            Color.FromRgb(0x2F, 0xA3, 0x4D), // Vert
            Color.FromRgb(0xE8, 0xB0, 0x0F), // Jaune
        };
        private static readonly string[] PName = { "Rouge", "Bleu", "Vert", "Jaune" };

        private int _nPlayers = 2;
        private int _nHorses = 4;
        private readonly bool[] _isBot = new bool[4]; // joueurs automatiques 🤖
        private int _botLevel;                        // 0 très facile · 1 facile · 2 malin
        private readonly int[,] _pos = new int[4, 4]; // -1 écurie · 0..55 piste · 100+k marche k · 106 arrivé
        private int _current;
        private int _roll;
        private bool _over;
        private bool _gazePaused;

        private Canvas _canvas;
        private Button _dieBtn;
        private ScaleTransform _dieScale;
        private Image _deImg;
        private TranslateTransform _deSaut;
        private ScaleTransform _deEch;
        private Border _banner;
        private TextBlock _bannerText;
        private readonly Pion[,] _tok = new Pion[4, 4];
        private readonly TextBlock[] _homeTexts = new TextBlock[4];
        private readonly List<Button> _choiceBtns = new List<Button>();

        /// <summary>Un endroit du plateau, à l'écran : le point posé au sol et
        /// l'échelle locale (DIP par unité 3D — plus grand devant, plus petit au fond).</summary>
        private struct Place
        {
            public Point P;
            public double S;
        }

        /// <summary>Un cheval 3D : son image, tournée tête à droite ou à gauche,
        /// mise à l'échelle autour de son point posé au sol.</summary>
        private sealed class Pion
        {
            public Image Img;
            public ScaleTransform Ech;
            public RotateTransform Tour;
            public TranslateTransform Saut, Pos;
            public int Joueur, Sens; // Sens : 0 tête à droite, 1 à gauche
            public Place Ici;
        }

        public HorseGame(Action celebrate) : base(celebrate)
        {
            Unloaded += (s, e) => ReleaseGaze();
        }

        private void SetGazeForPlayer(int p)
        {
            // Regard actif pour l'enfant ET pendant les tours des ordinateurs
            // (rien n'est cliquable, et l'enfant garde son point de regard).
            if (p == 0 || _isBot[p]) ReleaseGaze();
            else if (!_gazePaused) { GazeGate.Push(); _gazePaused = true; }
        }

        private void ReleaseGaze()
        {
            if (_gazePaused) { GazeGate.Pop(); _gazePaused = false; }
        }

        protected override void NewRound()
        {
            ReleaseGaze();
            _over = false;
            Locked = false;
            ShowPlayersSetup();
        }

        // ------------------------------------------------------------------
        // Les images 3D.
        // ------------------------------------------------------------------
        private static Image ImageNette(ImageSource src)
        {
            var img = new Image { Source = src, Stretch = Stretch.Fill, IsHitTestVisible = false };
            RenderOptions.SetBitmapScalingMode(img, BitmapScalingMode.HighQuality);
            return img;
        }

        /// <summary>Un cheval 3D pour les cartes et les étiquettes (portrait serré, sans l'ombre).</summary>
        private static FrameworkElement DessinPion(int p, double taille, int sens = 0)
        {
            var img = new Image
            {
                Source = Art.Find("chevaux-portrait-" + p + (sens == 0 ? "-d" : "-g")),
                Height = taille,
                Stretch = Stretch.Uniform,
                IsHitTestVisible = false,
                Margin = new Thickness(2, 0, 2, 0),
            };
            RenderOptions.SetBitmapScalingMode(img, BitmapScalingMode.HighQuality);
            return img;
        }

        private static Point Ecran(double x, double y) => new Point(BL + x * BD, BT + y * BD);

        private static Place Lire(double[,] t, int i) => new Place { P = Ecran(t[i, 0], t[i, 1]), S = t[i, 2] * BD };

        private static Place Lire(double[,,] t, int i, int j) => new Place { P = Ecran(t[i, j, 0], t[i, j, 1]), S = t[i, j, 2] * BD };

        // ------------------------------------------------------------------
        // Écrans de préparation : combien de joueurs, combien de chevaux.
        // ------------------------------------------------------------------
        private void ShowPlayersSetup()
        {
            Question.Text = "🐴 Les petits chevaux — combien de joueurs ?";
            _canvas = new Canvas { Width = W, Height = H };
            var teintes = new[] { Color.FromRgb(0xFF, 0x9E, 0xB5), Color.FromRgb(0xFF, 0xD9, 0x6B), Color.FromRgb(0x8F, 0xE0, 0x8A) };
            for (int n = 2; n <= 4; n++)
            {
                int count = n;
                var dessins = Enumerable.Range(0, n).Select(p => (Func<double, FrameworkElement>)(t => DessinPion(p, t, p % 2))).ToArray();
                SalleDeJeux.Poser(_canvas, SalleDeJeux.Carte(dessins, n + " joueurs", string.Join(" ", Enumerable.Range(0, n).Select(i => PName[i])), 360, 300, teintes[n - 2],
                    () => { _nPlayers = count; ShowHorsesSetup(); }), 110 + (n - 2) * 420, 190);
            }
            SetBody(_canvas);
            Schedule(400, () => Speak("Les petits chevaux ! Combien de joueurs ? Deux, trois ou quatre ?"));
        }

        private void ShowHorsesSetup()
        {
            Question.Text = "🐴 Combien de chevaux par joueur ?";
            _canvas = new Canvas { Width = W, Height = H };
            var opts = new[] { (2, "Partie rapide", "2 chevaux chacun"), (4, "Vraie partie", "4 chevaux chacun") };
            for (int i = 0; i < 2; i++)
            {
                var (count, title, sub) = opts[i];
                int hc = count;
                var dessins = new List<Func<double, FrameworkElement>>();
                if (count == 2) dessins.Add(t => Art.ForEmoji("⚡", t * 0.8));
                for (int k = 0; k < count; k++) { int sens = k % 2; dessins.Add(t => DessinPion(0, t, sens)); }
                if (count == 4) dessins.Add(t => Art.ForEmoji("🏆", t * 0.8));
                SalleDeJeux.Poser(_canvas, SalleDeJeux.Carte(dessins, title, sub, 440, 320, i == 0 ? Color.FromRgb(0xFF, 0xD9, 0x6B) : Color.FromRgb(0x7F, 0xC8, 0xF8),
                    () => { _nHorses = hc; ShowWhoPlays(); }), 220 + i * 560, 180);
            }
            SetBody(_canvas);
            Schedule(300, () => Speak("Partie rapide à deux chevaux, ou vraie partie à quatre chevaux ?"));
        }

        // Écran 3 : qui joue ? Chaque joueur (sauf l'enfant) peut être un humain
        // au toucher, ou un ORDINATEUR — avec un niveau commun à choisir.
        private static readonly string[] BotLevelNames = { "🐣 Très facile", "🙂 Facile", "🦊 Malin" };

        private void ShowWhoPlays()
        {
            Question.Text = "🐴 Qui joue ?";
            _canvas = new Canvas { Width = W, Height = H };

            // Le joueur 1, c'est l'enfant, toujours.
            for (int p = 1; p < _nPlayers; p++) _isBot[p] = true; // défaut : ordinateurs

            var texts = new TextBlock[4];
            for (int p = 0; p < _nPlayers; p++)
            {
                var text = new TextBlock
                {
                    FontSize = 28,
                    FontWeight = FontWeights.Bold,
                    Foreground = Brushes.White,
                    TextAlignment = TextAlignment.Center,
                    VerticalAlignment = VerticalAlignment.Center,
                    HorizontalAlignment = HorizontalAlignment.Center,
                };
                var dedans = new Grid();
                var pion = DessinPion(p, 62, 0);
                pion.HorizontalAlignment = HorizontalAlignment.Left;
                pion.VerticalAlignment = VerticalAlignment.Center;
                dedans.Children.Add(pion);
                dedans.Children.Add(new Border { Margin = new Thickness(70, 0, 0, 0), Child = text });
                var row = new Button
                {
                    Style = (Style)Application.Current.Resources["AnswerButton"],
                    Width = 620,
                    Height = 86,
                    Content = new Border
                    {
                        Width = 590,
                        Height = 66,
                        CornerRadius = new CornerRadius(16),
                        Background = new SolidColorBrush(PColor[p]),
                        Padding = new Thickness(10, 0, 10, 0),
                        Child = dedans,
                    },
                    IsEnabled = p > 0, // l'enfant ne se change pas
                };
                int player = p;
                row.Click += (s, e) =>
                {
                    _isBot[player] = !_isBot[player];
                    RefreshWhoRow(texts[player], player);
                };
                Canvas.SetLeft(row, 120);
                Canvas.SetTop(row, 90 + p * 100);
                _canvas.Children.Add(row);
                texts[p] = text;
                RefreshWhoRow(text, p);
            }

            // Niveau commun des ordinateurs.
            var lvlTitle = new TextBlock
            {
                Text = "Niveau des ordinateurs :",
                FontSize = 24,
                FontWeight = FontWeights.Bold,
                Foreground = new SolidColorBrush(Color.FromRgb(0x3B, 0x2A, 0x5A)),
            };
            Canvas.SetLeft(lvlTitle, 830);
            Canvas.SetTop(lvlTitle, 100);
            _canvas.Children.Add(lvlTitle);

            var lvlBtns = new Button[3];
            for (int l = 0; l < 3; l++)
            {
                var btn = new Button
                {
                    Style = (Style)Application.Current.Resources["AnswerButton"],
                    Width = 470,
                    Height = 78,
                    FontSize = 25,
                };
                int lvl = l;
                btn.Click += (s, e) =>
                {
                    _botLevel = lvl;
                    for (int j = 0; j < 3; j++) RefreshLevelBtn(lvlBtns[j], j);
                };
                Canvas.SetLeft(btn, 830);
                Canvas.SetTop(btn, 150 + l * 92);
                _canvas.Children.Add(btn);
                lvlBtns[l] = btn;
                RefreshLevelBtn(btn, l);
            }

            var go = new Button
            {
                Style = (Style)Application.Current.Resources["AnswerButton"],
                Width = 470,
                Height = 110,
                FontSize = 36,
                FontWeight = FontWeights.Bold,
                Content = "▶  C'est parti !",
            };
            go.Click += (s, e) => StartMatch();
            Canvas.SetLeft(go, 830);
            Canvas.SetTop(go, 470);
            _canvas.Children.Add(go);

            SetBody(_canvas);
            Schedule(300, () => Speak("Qui joue ? Choisis les joueurs !"));
        }

        private void RefreshWhoRow(TextBlock text, int p)
        {
            // deux lignes : qui joue, puis, en petit, comment changer (le texte entier ne tenait pas sur une ligne)
            text.Inlines.Clear();
            if (p == 0) { text.Inlines.Add(new Run(PName[0] + " — toi, au regard 👁")); return; }
            text.Inlines.Add(new Run(PName[p] + " — " + (_isBot[p] ? "🤖 Ordinateur" : "👤 Humain")));
            text.Inlines.Add(new LineBreak());
            text.Inlines.Add(new Run("touche pour changer") { FontSize = 17, FontWeight = FontWeights.SemiBold });
        }

        private void RefreshLevelBtn(Button btn, int l)
        {
            btn.Content = (l == _botLevel ? "✔  " : "") + BotLevelNames[l];
            btn.Opacity = l == _botLevel ? 1.0 : 0.55;
        }

        // ------------------------------------------------------------------
        // La partie : le plateau 3D, les chevaux, le panneau de droite.
        // ------------------------------------------------------------------
        private void StartMatch()
        {
            _over = false;
            Locked = false;
            _current = 0;
            for (int p = 0; p < 4; p++)
                for (int h = 0; h < 4; h++)
                    _pos[p, h] = -1;

            Question.Text = "🐴 Les petits chevaux — un 6 pour sortir !";
            _canvas = new Canvas { Width = W, Height = H };

            // Le plateau en bois, avec son ombre douce déjà dessinée sur la table.
            var plateau = ImageNette(Art.Find("chevaux-plateau"));
            plateau.Width = BW;
            plateau.Height = ChevauxPlateau.HauteurImage * BD;
            Canvas.SetLeft(plateau, BL);
            Canvas.SetTop(plateau, BT);
            _canvas.Children.Add(plateau);

            // Les chevaux, dans leurs enclos.
            for (int p = 0; p < _nPlayers; p++)
                for (int h = 0; h < _nHorses; h++)
                {
                    var t = NouveauPion(p, PionSensEcurie(p));
                    _tok[p, h] = t;
                    _canvas.Children.Add(t.Img);
                    Poser(t, SpotOf(p, h, -1));
                }

            // ── le panneau de droite ──
            _banner = new Border
            {
                Width = PanW,
                CornerRadius = new CornerRadius(24),
                Padding = new Thickness(16, 12, 16, 12),
                Background = new SolidColorBrush(PColor[0]),
                BorderBrush = new SolidColorBrush(Color.FromArgb(0xAA, 0xFF, 0xFF, 0xFF)),
                BorderThickness = new Thickness(3),
            };
            _bannerText = new TextBlock
            {
                FontSize = 27,
                FontWeight = FontWeights.Bold,
                Foreground = Brushes.White,
                TextAlignment = TextAlignment.Center,
                TextWrapping = TextWrapping.Wrap,
            };
            _banner.Child = _bannerText;
            Canvas.SetLeft(_banner, PanX);
            Canvas.SetTop(_banner, 66);
            _canvas.Children.Add(_banner);

            // Le dé 3D : il roule (8 images en l'air) puis se pose sur sa face.
            var scene = new Canvas { Width = 250, Height = 250, ClipToBounds = false };
            _deImg = ImageNette(null);
            _deSaut = new TranslateTransform();
            _deEch = new ScaleTransform(1, 1);
            var tg = new TransformGroup();
            tg.Children.Add(_deEch);
            tg.Children.Add(_deSaut);
            _deImg.RenderTransform = tg;
            scene.Children.Add(_deImg);
            MontrerDe(5); // le six, pour commencer
            _dieBtn = new Button
            {
                Style = (Style)Application.Current.Resources["BalloonButton"],
                Width = 250,
                Height = 250,
                Content = scene,
            };
            _dieBtn.Click += (s, e) => Roll();
            _dieBtn.RenderTransformOrigin = new Point(0.5, 0.5);
            _dieScale = new ScaleTransform(1, 1);
            _dieBtn.RenderTransform = _dieScale;
            Canvas.SetLeft(_dieBtn, PanX + PanW / 2 - 125);
            Canvas.SetTop(_dieBtn, 196);
            _canvas.Children.Add(_dieBtn);

            // Les chevaux arrivés, par joueur : un petit cheval et « 0/4 ».
            var arrives = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
            for (int p = 0; p < _nPlayers; p++)
            {
                var cel = new StackPanel { Orientation = Orientation.Horizontal, Margin = new Thickness(6, 0, 6, 0) };
                var pion = DessinPion(p, 44, 0);
                pion.VerticalAlignment = VerticalAlignment.Center;
                cel.Children.Add(pion);
                _homeTexts[p] = new TextBlock
                {
                    Text = "0/" + _nHorses,
                    FontSize = 22,
                    FontWeight = FontWeights.Bold,
                    Foreground = new SolidColorBrush(SalleDeJeux.Melange(PColor[p], Colors.Black, 0.25)),
                    VerticalAlignment = VerticalAlignment.Center,
                    Margin = new Thickness(2, 0, 0, 0),
                };
                cel.Children.Add(_homeTexts[p]);
                arrives.Children.Add(cel);
            }
            var cadreArrives = new Border
            {
                Width = PanW,
                Padding = new Thickness(8, 6, 8, 6),
                CornerRadius = new CornerRadius(18),
                Background = new SolidColorBrush(Color.FromArgb(0xEE, 0xFF, 0xFB, 0xF4)),
                BorderBrush = new SolidColorBrush(Color.FromRgb(0xE2, 0xC9, 0xA6)),
                BorderThickness = new Thickness(2),
                Child = new StackPanel
                {
                    Children =
                    {
                        new TextBlock { Text = "★ arrivés", FontSize = 17, FontWeight = FontWeights.Bold, Foreground = new SolidColorBrush(Color.FromRgb(0x9A, 0x74, 0x1E)), HorizontalAlignment = HorizontalAlignment.Center },
                        arrives,
                    },
                },
            };
            Canvas.SetLeft(cadreArrives, PanX);
            Canvas.SetTop(cadreArrives, 462);
            _canvas.Children.Add(cadreArrives);

            // la règle, sur trois lignes dans une petite étiquette crème
            var rules = new Border
            {
                Width = PanW,
                Padding = new Thickness(14, 8, 14, 10),
                CornerRadius = new CornerRadius(18),
                Background = new SolidColorBrush(Color.FromArgb(0xEE, 0xFF, 0xFB, 0xF4)),
                BorderBrush = new SolidColorBrush(Color.FromRgb(0xE2, 0xC9, 0xA6)),
                BorderThickness = new Thickness(2),
                Child = new TextBlock
                {
                    Text = "6 = un cheval sort (et on rejoue)\npile sur la dernière case\nescalier : 1, 2, 3, 4, 5, 6 exacts",
                    FontSize = 19,
                    LineHeight = 26,
                    Foreground = new SolidColorBrush(Color.FromRgb(0x6B, 0x5A, 0x8A)),
                    TextAlignment = TextAlignment.Center,
                    TextWrapping = TextWrapping.Wrap,
                },
            };
            Canvas.SetLeft(rules, PanX);
            Canvas.SetTop(rules, 590);
            _canvas.Children.Add(rules);

            SetBody(_canvas);
            Schedule(500, () =>
            {
                Speak("Les petits chevaux ! Il faut un six pour sortir un cheval de l'écurie. " + PName[0] + ", à toi !");
                BeginTurn();
            });
        }

        // Dans l'enclos, chaque cheval regarde vers le milieu du plateau :
        // enclos de droite (Rouge, Jaune) tête à gauche, enclos de gauche tête à droite.
        private static int PionSensEcurie(int p) => p == 0 || p == 3 ? 1 : 0;

        // Position d'un pion selon son état.
        private Place SpotOf(int p, int h, int pos)
        {
            if (pos < 0) return Lire(ChevauxPlateau.Ecurie, p, h);
            if (pos <= 55) return Lire(ChevauxPlateau.Piste, (StartIdx[p] + pos) % Track);
            if (pos >= 106)
            {
                var a = Lire(ChevauxPlateau.Arrivee, p, h);
                a.S *= 0.8; // une petite foule sur le podium
                return a;
            }
            var m = Lire(ChevauxPlateau.Marche, p, Math.Min(6, pos - 100) - 1);
            m.P.X += (h - 1.5) * 0.1 * m.S; // léger décalage si plusieurs
            return m;
        }

        private Pion NouveauPion(int p, int sens)
        {
            var t = new Pion
            {
                Img = ImageNette(null),
                Ech = new ScaleTransform(1, 1),
                Tour = new RotateTransform(0),
                Saut = new TranslateTransform(),
                Pos = new TranslateTransform(),
                Joueur = p,
            };
            var g = new TransformGroup();
            g.Children.Add(t.Ech);
            g.Children.Add(t.Tour);
            g.Children.Add(t.Saut);
            g.Children.Add(t.Pos);
            t.Img.RenderTransform = g;
            Orienter(t, sens);
            return t;
        }

        private static void Orienter(Pion t, int sens)
        {
            t.Sens = sens;
            var P = ChevauxPlateau.Pion;
            int p = t.Joueur;
            t.Img.Source = Art.Find("chevaux-pion-" + p + (sens == 0 ? "-d" : "-g"));
            t.Img.Width = P[p, sens, 3];
            t.Img.Height = P[p, sens, 4];
            t.Ech.CenterX = P[p, sens, 0];
            t.Ech.CenterY = P[p, sens, 1];
            t.Tour.CenterX = P[p, sens, 0];
            t.Tour.CenterY = P[p, sens, 1] - 0.5 * P[p, sens, 2]; // il tournoie autour de son ventre
        }

        private static double Facteur(Pion t, Place pl) => pl.S / ChevauxPlateau.Pion[t.Joueur, t.Sens, 2] * Zoom;

        private static void Fixer(ScaleTransform e, double f)
        {
            e.BeginAnimation(ScaleTransform.ScaleXProperty, null);
            e.BeginAnimation(ScaleTransform.ScaleYProperty, null);
            e.ScaleX = f;
            e.ScaleY = f;
        }

        private static void Poser(Pion t, Place pl)
        {
            t.Ici = pl;
            Fixer(t.Ech, Facteur(t, pl));
            t.Pos.BeginAnimation(TranslateTransform.XProperty, null);
            t.Pos.BeginAnimation(TranslateTransform.YProperty, null);
            t.Pos.X = pl.P.X - t.Ech.CenterX;
            t.Pos.Y = pl.P.Y - t.Ech.CenterY;
            Panel.SetZIndex(t.Img, 100 + (int)pl.P.Y); // devant ce qui est plus au fond
        }

        /// <summary>Un saut d'un endroit à un autre (le cheval se tourne dans le
        /// sens où il va ; en l'air, il passe devant tout).</summary>
        private void Sauter(Pion t, Place to, int ms, double hauteur, Action done, bool tournoie = false)
        {
            var from = t.Ici;
            if (to.P.X < from.P.X - 2 && t.Sens == 0) Orienter(t, 1);
            else if (to.P.X > from.P.X + 2 && t.Sens == 1) Orienter(t, 0);
            double ax = t.Ech.CenterX, ay = t.Ech.CenterY;
            double f0 = Facteur(t, from), f1 = Facteur(t, to);
            var d = TimeSpan.FromMilliseconds(ms);
            Panel.SetZIndex(t.Img, 950);

            t.Pos.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(from.P.Y - ay, to.P.Y - ay, d));
            var ech = new DoubleAnimation(f0, f1, d);
            t.Ech.BeginAnimation(ScaleTransform.ScaleXProperty, ech);
            t.Ech.BeginAnimation(ScaleTransform.ScaleYProperty, ech);
            t.Saut.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(0, -hauteur, TimeSpan.FromMilliseconds(ms / 2.0))
            { AutoReverse = true, EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut } });
            if (tournoie)
                t.Tour.BeginAnimation(RotateTransform.AngleProperty, new DoubleAnimation(0, 360, d) { FillBehavior = FillBehavior.Stop });

            var ax2 = new DoubleAnimation(from.P.X - ax, to.P.X - ax, d);
            ax2.Completed += (s, e) =>
            {
                Poser(t, to);
                if (!Closed) done?.Invoke();
            };
            t.Pos.BeginAnimation(TranslateTransform.XProperty, ax2);
        }

        /// <summary>Le galop : un petit saut par case, avec une note qui monte
        /// (do, ré, mi…) — on entend compter les cases.</summary>
        private void Galoper(Pion t, List<Place> etapes, Action done)
        {
            int i = 0;
            Action suivant = null;
            suivant = () =>
            {
                if (i >= etapes.Count) { done?.Invoke(); return; }
                var pl = etapes[i];
                SoundFx.PlayNote(Math.Min(7, i), "xylophone", 0.3);
                i++;
                Sauter(t, pl, etapes.Count == 1 ? 420 : 250, 16 + pl.S * 0.35, suivant);
            };
            suivant();
        }

        // ------------------------------------------------------------------
        // Le dé 3D.
        // ------------------------------------------------------------------
        private const double DeZoom = 0.8, DeAx = 125, DeAy = 152;

        /// <summary>Image n° i du dé : 0..5 posé sur la face 1..6, 6..13 en l'air.</summary>
        private void MontrerDe(int i)
        {
            var D = ChevauxPlateau.De;
            _deImg.Source = Art.Find(i < 6 ? "chevaux-de-" + (i + 1) : "chevaux-de-roule-" + (i - 5));
            _deImg.Width = D[i, 3] * DeZoom;
            _deImg.Height = D[i, 4] * DeZoom;
            Canvas.SetLeft(_deImg, DeAx - D[i, 0] * DeZoom);
            Canvas.SetTop(_deImg, DeAy - D[i, 1] * DeZoom);
            _deEch.CenterX = D[i, 0] * DeZoom;
            _deEch.CenterY = D[i, 1] * DeZoom;
        }

        private void LancerDe(int valeur, Action fini)
        {
            SoundFx.Dice();
            const int n = 11, pas = 68;
            int depart = GameKit.RandInt(8);
            for (int k = 0; k < n; k++)
            {
                int img = 6 + (depart + k * 3) % 8;
                Schedule(k * pas, () => MontrerDe(img));
            }
            // trois rebonds de plus en plus petits
            var saut = new DoubleAnimationUsingKeyFrames { Duration = TimeSpan.FromMilliseconds(n * pas) };
            double[] cles = { 0, -46, 0, -24, 0, -9, 0 };
            for (int k = 0; k < cles.Length; k++)
                saut.KeyFrames.Add(new EasingDoubleKeyFrame(cles[k], KeyTime.FromPercent(k / (double)(cles.Length - 1)),
                    new QuadraticEase { EasingMode = cles[k] < 0 ? EasingMode.EaseOut : EasingMode.EaseIn }));
            _deSaut.BeginAnimation(TranslateTransform.YProperty, saut);
            Schedule(n * pas, () =>
            {
                MontrerDe(valeur - 1);
                var pop = new DoubleAnimation(1.14, 1, TimeSpan.FromMilliseconds(260)) { EasingFunction = new BackEase { Amplitude = 0.5, EasingMode = EasingMode.EaseOut } };
                _deEch.BeginAnimation(ScaleTransform.ScaleXProperty, pop);
                _deEch.BeginAnimation(ScaleTransform.ScaleYProperty, pop);
                fini();
            });
        }

        // ------------------------------------------------------------------
        // Déroulé d'un tour.
        // ------------------------------------------------------------------
        private void BeginTurn()
        {
            if (_over) return;
            SetGazeForPlayer(_current);
            _banner.Background = new SolidColorBrush(PColor[_current]);

            if (_isBot[_current])
            {
                // Tour d'un ordinateur : il lance le dé tout seul.
                Locked = true;
                _dieBtn.IsEnabled = false;
                _bannerText.Text = "🤖 " + PName[_current] + " (ordinateur)\njoue…";
                Schedule(1100, () =>
                {
                    if (_over) return;
                    _roll = 1 + GameKit.RandInt(6);
                    LancerDe(_roll, () =>
                    {
                        Speak(_roll == 6 ? "Six !" : _roll.ToString() + " !");
                        Schedule(350, AfterRoll);
                    });
                });
                return;
            }

            Locked = false;
            _dieBtn.IsEnabled = true;
            string how = _current == 0 ? "Regarde le dé 🎲" : "Touche le dé ✋";
            _bannerText.Text = "Au tour du " + PName[_current] + (_current == 0 ? " (toi) !" : " !") + "\n" + how;
            var a = new DoubleAnimation(1, 1.07, TimeSpan.FromMilliseconds(620))
            { AutoReverse = true, RepeatBehavior = new RepeatBehavior(3), EasingFunction = new SineEase() };
            _dieScale.BeginAnimation(ScaleTransform.ScaleXProperty, a);
            _dieScale.BeginAnimation(ScaleTransform.ScaleYProperty, a);
        }

        private void Roll()
        {
            if (_over || Locked || !_dieBtn.IsEnabled) return;
            Locked = true;
            _dieBtn.IsEnabled = false;
            _roll = 1 + GameKit.RandInt(6);
#if VITRINE
            if (Vitrine.EnCours && _current == 0 && _tourVitrine++ % 2 == 0) _roll = 6; // photos et film : l'enfant fait un 6 un tour sur deux
#endif
            LancerDe(_roll, () =>
            {
                Speak(_roll == 6 ? "Six !" : _roll.ToString() + " !");
                Schedule(350, AfterRoll);
            });
        }

#if VITRINE
        private int _tourVitrine;
#endif

        private void AfterRoll()
        {
            // Chevaux jouables. Les chevaux à l'ÉCURIE sont interchangeables : on
            // n'en garde qu'un seul dans la liste (avant, les boutons de choix se
            // superposaient dans l'écurie et le choix ne servait à rien).
            var movable = new List<int>();
            bool stableTaken = false;
            for (int h = 0; h < _nHorses; h++)
            {
                if (!TryTarget(_current, h, _roll, out _, out _)) continue;
                if (_pos[_current, h] < 0)
                {
                    if (stableTaken) continue;
                    stableTaken = true;
                }
                movable.Add(h);
            }

            if (movable.Count == 0)
            {
                _bannerText.Text = PName[_current] + " ne peut pas jouer…";
                Speak(_roll == 6 ? "Personne ne peut bouger, même avec un six !" : "Pas de chance, aucun cheval ne peut bouger !");
                Schedule(1700, NextTurn);
                return;
            }

            // Ordinateur : il choisit son cheval selon son niveau.
            if (_isBot[_current])
            {
                int pick = BotChoose(movable);
                Schedule(650, () => DoMove(pick));
                return;
            }

            if (movable.Count == 1)
            {
                Schedule(450, () => DoMove(movable[0]));
                return;
            }

            // Plusieurs chevaux possibles : un anneau d'or autour de chacun, et une
            // flèche au-dessus (cibles au regard pour l'enfant, au toucher pour les autres).
            _bannerText.Text = "Choisis ton cheval !";
            Speak("Choisis le cheval que tu veux bouger !");
            Locked = false;
            var or = new SolidColorBrush(Color.FromRgb(0xFF, 0xC1, 0x07));
            foreach (var h in movable)
            {
                var pl = _tok[_current, h].Ici;
                double u = pl.S * Zoom;                  // DIP par unité, à cet endroit
                double bw = Math.Max(96, u * 1.5), bh = Math.Max(130, u * 2.0);
                var dedans = new Grid { Width = bw, Height = bh };
                dedans.Children.Add(new Ellipse
                {
                    Width = u * 1.2,
                    Height = u * 0.62,
                    Stroke = or,
                    StrokeThickness = 6,
                    VerticalAlignment = VerticalAlignment.Bottom,
                    HorizontalAlignment = HorizontalAlignment.Center,
                    Margin = new Thickness(0, 0, 0, bh * 0.06),
                });
                dedans.Children.Add(new Path
                {
                    Data = Geometry.Parse("M0,0 L28,0 L14,20 Z"),
                    Fill = or,
                    Stroke = new SolidColorBrush(Color.FromRgb(0x8A, 0x5A, 0x00)),
                    StrokeThickness = 2.5,
                    StrokeLineJoin = PenLineJoin.Round,
                    VerticalAlignment = VerticalAlignment.Top,
                    HorizontalAlignment = HorizontalAlignment.Center,
                });
                var btn = new Button
                {
                    Style = (Style)Application.Current.Resources["BalloonButton"],
                    Width = bw,
                    Height = bh,
                    Content = dedans,
                };
                btn.SetValue(Panel.ZIndexProperty, 2000);
                int horse = h;
                btn.Click += (s, e) => { ClearChoices(); Locked = true; DoMove(horse); };
                Canvas.SetLeft(btn, pl.P.X - bw / 2);
                Canvas.SetTop(btn, pl.P.Y + u * 0.3 - bh);
                _canvas.Children.Add(btn);
                _choiceBtns.Add(btn);
            }
        }

        private void ClearChoices()
        {
            foreach (var b in _choiceBtns) _canvas.Children.Remove(b);
            _choiceBtns.Clear();
        }

        // Cible d'un cheval pour un lancer : renvoie faux si le coup est interdit.
        private bool TryTarget(int p, int h, int roll, out int newPos, out int victimPlayer)
        {
            newPos = 0;
            victimPlayer = -1;
            int pos = _pos[p, h];

            if (pos == 106) return false;

            if (pos < 0) // à l'écurie : il faut un 6
            {
                if (roll != 6) return false;
                newPos = 0;
            }
            else if (pos == 55) // au pied de l'escalier : le chiffre exact
            {
                if (roll != 1) return false;
                newPos = 101;
            }
            else if (pos <= 54) // sur la piste : avancer, rebond sur la dernière case
            {
                int t2 = pos + roll;
                if (t2 > 55) t2 = 110 - t2;
                newPos = t2;
            }
            else // sur une marche k : il faut k+1 exactement
            {
                int k = pos - 100;
                if (roll != k + 1) return false;
                newPos = k + 1 >= 6 ? 106 : 100 + k + 1;
            }

            if (newPos <= 55) // occupation de la case visée
            {
                int abs = (StartIdx[p] + newPos) % Track;
                for (int q = 0; q < _nPlayers; q++)
                    for (int j = 0; j < _nHorses; j++)
                    {
                        if (q == p && j == h) continue;
                        int op = _pos[q, j];
                        if (op < 0 || op > 55) continue;
                        if ((StartIdx[q] + op) % Track != abs) continue;
                        if (q == p) return false; // deux chevaux à soi : interdit
                        victimPlayer = q;         // cheval adverse : il sera mangé
                    }
            }
            return true;
        }

        private void DoMove(int h)
        {
            int victim;
            if (!TryTarget(_current, h, _roll, out var newPos, out victim)) { NextTurn(); return; }
            int oldPos = _pos[_current, h];
            _pos[_current, h] = newPos;
            int me = _current;

            // Mange le cheval adverse présent sur la case.
            int vp = -1, vh = -1;
            if (victim >= 0 && newPos <= 55)
            {
                int abs = (StartIdx[_current] + newPos) % Track;
                for (int j = 0; j < _nHorses; j++)
                {
                    int op = _pos[victim, j];
                    if (op >= 0 && op <= 55 && (StartIdx[victim] + op) % Track == abs) { vp = victim; vh = j; break; }
                }
            }

            // Le chemin : case par case sur la piste (avec le rebond au bout),
            // un seul saut pour sortir de l'écurie, monter une marche ou arriver.
            var etapes = new List<Place>();
            if (oldPos >= 0 && oldPos <= 54)
                for (int i = 1; i <= _roll; i++)
                {
                    int v = oldPos + i;
                    if (v > 55) v = 110 - v;
                    etapes.Add(SpotOf(me, h, v));
                }
            else etapes.Add(SpotOf(me, h, newPos));

            Galoper(_tok[me, h], etapes, () =>
            {
                if (_over) return;
                if (oldPos < 0) Speak("Un cheval " + PName[me] + " sort de l'écurie !");
                else if (newPos == 106) Speak("En haut de l'escalier : un cheval " + PName[me] + " est arrivé !");
                else if (newPos > 100) Speak("Marche " + (newPos - 100) + " !");
                else if (newPos == 55) Speak("Pile au pied de l'escalier !");

                if (vp >= 0)
                {
                    _pos[vp, vh] = -1;
                    Speak("Oh ! Le cheval " + PName[vp] + " est mangé : retour à l'écurie !");
                    var victime = _tok[vp, vh];
                    Sauter(victime, SpotOf(vp, vh, -1), 900, 150, () => Orienter2(victime, PionSensEcurie(vp)), tournoie: true);
                }

                UpdateHomeCounts();
                if (Enumerable.Range(0, _nHorses).All(j => _pos[me, j] == 106)) { Win(me); return; }

                if (_roll == 6)
                {
                    Speak("Six : tu rejoues !");
                    Schedule(900, BeginTurn); // même joueur
                }
                else Schedule(700, NextTurn);
            });
        }

        // De retour à l'enclos, le cheval se tourne vers le milieu du plateau.
        private static void Orienter2(Pion t, int sens)
        {
            if (t.Sens == sens) return;
            Orienter(t, sens);
            Poser(t, t.Ici);
        }

        private void UpdateHomeCounts()
        {
            for (int p = 0; p < _nPlayers; p++)
            {
                int n = Enumerable.Range(0, _nHorses).Count(j => _pos[p, j] == 106);
                _homeTexts[p].Text = n + "/" + _nHorses;
            }
        }

        // ------------------------------------------------------------------
        // La « cervelle » des joueurs automatiques.
        //   0 Très facile : cheval au hasard.
        //   1 Facile : préfère arriver, monter, manger, sortir.
        //   2 Malin : en plus, vise la case pile, fuit le danger et évite de
        //     se poser sous les sabots d'un adversaire.
        // ------------------------------------------------------------------
        private int BotChoose(List<int> movable)
        {
            if (_botLevel == 0 || movable.Count == 1) return GameKit.Rand(movable);

            int best = movable[0], bestScore = int.MinValue;
            foreach (var h in movable)
            {
                if (!TryTarget(_current, h, _roll, out var np, out var victim)) continue;
                int sc = GameKit.RandInt(3); // petit hasard pour départager
                if (np == 106) sc += 100;                    // un cheval arrive !
                else if (np > 100) sc += 80;                 // monte une marche
                if (victim >= 0) sc += 70;                   // mange un adversaire
                if (np == 55) sc += 55;                      // pile au pied de l'escalier
                if (_pos[_current, h] < 0) sc += 45;         // sort de l'écurie

                if (_botLevel >= 2)
                {
                    int cur = _pos[_current, h];
                    if (cur >= 0 && cur <= 55 && InDanger(_current, cur)) sc += 25; // fuit
                    if (np <= 55 && InDanger(_current, np)) sc -= 30;               // ne s'expose pas
                    if (np <= 55) sc += np / 4;              // pousse le cheval le plus avancé
                }
                else if (np <= 55) sc += np / 8;

                if (sc > bestScore) { bestScore = sc; best = h; }
            }
            return best;
        }

        // La case t (relative au joueur p) est-elle à portée (1..6) d'un adversaire ?
        private bool InDanger(int p, int t)
        {
            int abs = (StartIdx[p] + t) % Track;
            for (int q = 0; q < _nPlayers; q++)
            {
                if (q == p) continue;
                for (int j = 0; j < _nHorses; j++)
                {
                    int op = _pos[q, j];
                    if (op >= 0 && op <= 55)
                    {
                        int b = (StartIdx[q] + op) % Track;
                        int d = (abs - b + Track) % Track;
                        if (d >= 1 && d <= 6) return true;
                    }
                    else if (op < 0 && abs == StartIdx[q]) return true; // sortie possible sur nous
                }
            }
            return false;
        }

        private void NextTurn()
        {
            if (_over) return;
            _current = (_current + 1) % _nPlayers;
            BeginTurn();
        }

        private void Win(int p)
        {
            if (_over) return;
            _over = true;
            Locked = true;
            ReleaseGaze();
            _dieBtn.IsEnabled = false;
            _banner.Background = new SolidColorBrush(PColor[p]);
            _bannerText.Text = "🏆 Le " + PName[p] + " a gagné !\nTous ses chevaux sont arrivés ! 🎉";
            Speak("Le " + PName[p] + " a gagné ! Tous ses chevaux sont arrivés en haut de l'escalier ! Bravo !");
            // Les chevaux du gagnant sautent de joie sur le podium.
            for (int h = 0; h < _nHorses; h++)
            {
                var t = _tok[p, h];
                t.Saut.BeginAnimation(TranslateTransform.YProperty,
                    new DoubleAnimation(0, -28, TimeSpan.FromMilliseconds(300))
                    { AutoReverse = true, RepeatBehavior = new RepeatBehavior(6), EasingFunction = new SineEase(), BeginTime = TimeSpan.FromMilliseconds(h * 90) });
            }
            Celebrate();
            ScheduleNext(6500);
        }
    }
}

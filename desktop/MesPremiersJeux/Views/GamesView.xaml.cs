using System;
using MesPremiersJeux.Lib;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Games;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// Onglet Jeux : un menu plein écran de grandes tuiles (sans défilement, tout
    /// mis à l'échelle par un Viewbox). On choisit un jeu, il occupe toute la page,
    /// et un bouton « Menu » ramène au choix. Confettis pour féliciter.
    /// </summary>
    public partial class GamesView : UserControl
    {
        private sealed class Theme
        {
            public string Icon, Name;
            public Color Tint;
            public (string Icon, string Label, Func<Action, UserControl> Make)[] Games;
        }

        // Les jeux sont rangés par THÈMES, et chaque thème dit ce que l'enfant y FAIT : son nom suffit (pas de
        // « Petits malins » où tout se mélange). Dans un thème, du plus simple au plus difficile. Une poignée de
        // tuiles par écran, jamais de défilement.
        private readonly Theme[] _themes =
        {
            new Theme
            {
                // sans échec possible : le regard agit, c'est tout
                Icon = "✨", Name = "Je regarde,\nça bouge", Tint = Color.FromRgb(0xF1, 0xE6, 0xFF),
                Games = new (string, string, Func<Action, UserControl>)[]
                {
                    ("✨", "Bulles magiques", c => new MagicGame(c)),
                    ("🎆", "Feux d'artifice", c => new FireworksGame(c)),
                    ("🧽", "Fenêtre magique", c => new MagicWindowGame(c)),
                    ("🐦", "Oiseaux chanteurs", c => new BirdSongGame(c)),
                    ("🏎️", "La course", c => new RaceGame(c)),
                    ("🥞", "La cuisine", c => new CookingGame(c)),
                },
            },
            new Theme
            {
                // les stands : on vise
                Icon = "🎪", Name = "La fête foraine", Tint = Color.FromRgb(0xFF, 0xE9, 0xD6),
                Games = new (string, string, Func<Action, UserControl>)[]
                {
                    ("💦", "Le jet d'eau", c => new WaterJetGame(c)),
                    ("🎈", "Ballons 3D", c => new BalloonsGame(c)),
                    ("🥧", "Tartes à la crème", c => new PieFaceGame(c)),
                    ("🎣", "La pêche", c => new FishingGame(c)),
                    ("🎯", "Chamboule-tout", c => new ChambouleGame(c)),
                },
            },
            new Theme
            {
                Icon = "🎭", Name = "Les déguisements", Tint = Color.FromRgb(0xFF, 0xE6, 0xEE),
                Games = new (string, string, Func<Action, UserControl>)[]
                {
                    ("🪞", "Miroir magique", c => new MagicMirrorGame(c)),
                    ("🥔", "Patatou", c => new PotatoGame(c)),
                },
            },
            new Theme
            {
                // comparer des images : la même, son ombre, le morceau qui manque, celle qu'on demande, sa famille
                Icon = "🔍", Name = "J'observe", Tint = Color.FromRgb(0xE3, 0xF2, 0xFF),
                Games = new (string, string, Func<Action, UserControl>)[]
                {
                    ("🎴", "Le même", c => new SameGame(c)),
                    ("🌑", "Les ombres", c => new ShadowGame(c)),
                    ("🧩", "Puzzle", c => new PuzzleGame(c)),
                    ("🔍", "Cherche et trouve", c => new SeekFindGame(c)),
                    ("🗂️", "Les familles", c => new FamiliesGame(c)),
                },
            },
            new Theme
            {
                // retenir où c'était, suivre des yeux
                Icon = "🧠", Name = "Mémoire\net attention", Tint = Color.FromRgb(0xE8, 0xF8, 0xE8),
                Games = new (string, string, Func<Action, UserControl>)[]
                {
                    ("🃏", "Les paires", c => new MemoryGame(c)),
                    ("👧👨", "Les paires à deux", c => new MemoryGame(c, duo: true)),
                    ("🥤", "Les gobelets", c => new CupsGame(c)),
                    ("🧶", "Les ficelles", c => new StringsGame(c)),
                },
            },
            new Theme
            {
                Icon = "🌈", Name = "Couleurs, formes,\nnombres", Tint = Color.FromRgb(0xFF, 0xF6, 0xD6),
                Games = new (string, string, Func<Action, UserControl>)[]
                {
                    ("🦎", "Couleurs", c => new ColorsGame(c)),
                    ("🔺", "Formes", c => new ShapesGame(c)),
                    ("🔢", "Compter", c => new CountGame(c)),
                },
            },
            new Theme
            {
                Icon = "🎲", Name = "Jeux de société", Tint = Color.FromRgb(0xFF, 0xF2, 0xDC),
                Games = new (string, string, Func<Action, UserControl>)[]
                {
                    ("❌", "Morpion", c => new TicTacToeGame(c)),
                    ("🔴", "Puissance 4", c => new ConnectFourGame(c)),
                    ("🪿", "Le jeu de l'oie", c => new GooseGame(c)),
                    ("🐴", "Petits chevaux", c => new HorseGame(c)),
                    ("🐮", "Le loto", c => new LotoGame(c)),
                },
            },
        };

        private readonly Random _rng = new Random();

        public GamesView()
        {
            InitializeComponent();
            foreach (var page in new FrameworkElement[] { MenuRoot, ListRoot }) Lib.Chrome.AuDessusDeLaBande(page);

            // Décor de fond avec profondeur (ciel, nuages, collines), derrière tout.
            if (Content is Grid rootGrid) rootGrid.Children.Insert(0, DecorBackground.ForGames());

            foreach (var t in _themes)
            {
                var theme = t;
                var tile = MenuKit.ThemeTile(t.Icon, t.Name, t.Tint,
                    string.Join("  ", Array.ConvertAll(t.Games, g => g.Icon)));
                tile.Click += (s, e) => OpenTheme(theme);
                Cats.Children.Add(tile);
            }
            // En haut, à part : ce qui n'est pas un thème de jeux (les surprises de la saison, la télé de la maison).
            // 🎄 Le calendrier de l'Avent, le temps de la saison (du 24 novembre au 25 décembre) : il s'ouvre directement.
            if (AventGame.EnSaison(DateTime.Now))
            {
                var avent = MenuKit.GuideTile("🎄", "Calendrier de l'Avent", "une surprise par jour", Color.FromRgb(0xE2, 0xF3, 0xE8));
                avent.Click += (s, e) => Play(c => new AventGame(c));
                Extras.Children.Add(avent);
                // ✉️ … et la lettre au Père Noël, avec le catalogue de jouets de la famille
                var lettre = MenuKit.GuideTile("✉️", "Lettre au Père Noël", "avec le catalogue de jouets", Color.FromRgb(0xFF, 0xE8, 0xE4));
                lettre.Click += (s, e) => Play(c => new LetterGame(c));
                Extras.Children.Add(lettre);
            }
            // Le coloriage et la musique ont déménagé dans le monde Créer (version 233).
            // 📺 La télé de la maison (si elle est réglée).
            _tvTile = MenuKit.GuideTile("📺", "La télé", "la télécommande au regard", Color.FromRgb(0xE6, 0xEE, 0xFF));
            _tvTile.Click += (s, e) => Navigate?.Invoke("tv");
            _tvTile.Visibility = string.IsNullOrWhiteSpace(Settings.Load().TvIp) ? Visibility.Collapsed : Visibility.Visible;
            Extras.Children.Add(_tvTile);
            RangerLeBandeau();
        }

        /// <summary>Le bandeau du haut n'existe que s'il a quelque chose à montrer ; sinon les thèmes prennent tout l'écran.</summary>
        private void RangerLeBandeau()
        {
            bool quelqueChose = false;
            foreach (UIElement e in Extras.Children) if (e.Visibility == Visibility.Visible) { quelqueChose = true; break; }
            Extras.Visibility = quelqueChose ? Visibility.Visible : Visibility.Collapsed;
            BandeauRow.Height = quelqueChose ? new GridLength(0.72, GridUnitType.Star) : new GridLength(0);
        }

        // Un jeu ouvert DEPUIS L'ACCUEIL (le jeu du jour, la chanson du jour, le calendrier, la lettre) : son bouton « Menu »
        // ramène à l'accueil, d'où l'enfant est venu, et non à une liste de jeux qu'il n'a jamais vue.
        private bool _depuisAccueil;

        /// <summary>Ouvre directement le calendrier de l'Avent (depuis la page d'accueil).</summary>
        public void OuvreAvent() { ShowRoot(); Play(c => new AventGame(c)); _depuisAccueil = true; }
        /// <summary>Ouvre directement la lettre au Père Noël (depuis la page d'accueil).</summary>
        public void OuvreLettre() { ShowRoot(); Play(c => new LetterGame(c)); _depuisAccueil = true; }

        /// <summary>Pour la vitrine : ouvre un jeu par son nom de tuile, comme depuis son thème. Faux si inconnu.</summary>
        public bool OuvreParNom(string nom)
        {
            foreach (var t in _themes)
                foreach (var g in t.Games)
                    if (g.Label == nom) { ShowRoot(); Play(g.Make); _depuisAccueil = true; return true; }
            return false;
        }

        /// <summary>Ouvre directement le jeu du jour (sa clé : le nom de sa classe, voir Games.DuJour). Faux si la clé est inconnue.</summary>
        public bool OuvreJeu(string cle)
        {
            var jeu = DuJour.JeuPar(cle);
            if (jeu == null) return false;
            ShowRoot();
            Play(jeu.Fabrique);
            _depuisAccueil = true;
            return true;
        }

        /// <summary>Ouvre directement la chanson du jour, au piano (l'enfant la joue touche après touche). Un titre inconnu
        /// ouvre le piano tout court.</summary>
        public void OuvreChanson(string titre)
        {
            ShowRoot();
            Play(c => new MusicSchoolGame(c, titre));
            _depuisAccueil = true;
        }

        /// <summary>Vers un autre écran du monde Jouer (coloriage, musique).</summary>
        public event Action<string> Navigate;

        private Button _tvTile;
        /// <summary>La tuile 📺 n'apparaît que si une télé est réglée.</summary>
        public void ShowTv(bool on) { if (_tvTile != null) { _tvTile.Visibility = on ? Visibility.Visible : Visibility.Collapsed; RangerLeBandeau(); } }

        /// <summary>Revient à la porte du monde : les thèmes.</summary>
        public void ShowRoot()
        {
            if (PlayRoot.Visibility == Visibility.Visible) Back_Click(this, null); // le jeu en cours se range proprement
            ListRoot.Visibility = Visibility.Collapsed;
            MenuRoot.Visibility = Visibility.Visible;
        }

        private void OpenTheme(Theme t)
        {
            var nom = t.Name.Replace("\n", " ");
            CatTitle.Text = t.Icon + "  " + nom;
            Menu.Columns = t.Games.Length <= 4 ? 2 : 3;
            Menu.Children.Clear();
            foreach (var g in t.Games)
            {
                var tile = MenuKit.GameTile(g.Icon, g.Label);
                var make = g.Make;
                tile.Click += (s, e) => Play(make);
                Menu.Children.Add(tile);
            }
            MenuRoot.Visibility = Visibility.Collapsed;
            ListRoot.Visibility = Visibility.Visible;
            MesPremiersJeux.Lib.Speech.ScreenChanged();
            MesPremiersJeux.Lib.Speech.Say(nom + " !");
        }

        private void Themes_Click(object sender, RoutedEventArgs e)
        {
            MesPremiersJeux.Lib.Speech.ScreenChanged();
            ListRoot.Visibility = Visibility.Collapsed;
            MenuRoot.Visibility = Visibility.Visible;
        }

        private void Play(Func<Action, UserControl> make)
        {
            _depuisAccueil = false; // (les Ouvre… le remettent juste après)
            try
            {
                GameHost.Children.Clear();
                var jeu = make(ShowConfetti);
                // Les jeux qui posent une question (« Où est le chat ? ») : le regard attend qu'elle soit finie.
                if (jeu is SeekFindGame || jeu is ShadowGame || jeu is StringsGame || jeu is CupsGame) ((GameControl)jeu).VoixEntiere = true;
                GameHost.Children.Add(jeu);
                MenuRoot.Visibility = Visibility.Collapsed;
                ListRoot.Visibility = Visibility.Collapsed;
                PlayRoot.Visibility = Visibility.Visible;
                MesPremiersJeux.Lib.Chrome.Immersive = true; // plein écran pour jouer
            }
            catch (Exception ex)
            {
                MessageBox.Show("Impossible d'ouvrir ce jeu :\n" + ex.Message, "Eyzi");
            }
        }

        private void Back_Click(object sender, RoutedEventArgs e)
        {
            GameHost.Children.Clear(); // arrête le jeu (Unloaded)
            PlayRoot.Visibility = Visibility.Collapsed;
            ListRoot.Visibility = Visibility.Visible; // retour aux jeux du thème
            MesPremiersJeux.Lib.Chrome.Immersive = false;
            // Le bouton « Menu » d'un jeu ouvert depuis l'accueil y ramène. (ShowRoot range aussi le jeu en passant par ici,
            // avec this pour expéditeur : ce n'est pas l'enfant qui a demandé à partir, on ne quitte donc pas le monde Jouer.)
            bool versAccueil = _depuisAccueil && !ReferenceEquals(sender, this);
            _depuisAccueil = false;
            if (!versAccueil) return;
            ListRoot.Visibility = Visibility.Collapsed;
            MenuRoot.Visibility = Visibility.Visible;
            Navigate?.Invoke("accueil");
        }

        // --- Célébration : une animation différente à chaque fois (CelebrationKit) ---
        private void ShowConfetti() => CelebrationKit.Play(Confetti);
    }
}

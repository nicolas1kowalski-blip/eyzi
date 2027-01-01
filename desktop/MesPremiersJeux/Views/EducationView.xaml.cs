using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Games;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// Le monde Apprendre (maternelle, PS à GS · CP) : en haut les trois parcours guidés (Mon parcours,
    /// Mes leçons, Histoires), en dessous quatorze thèmes qui ne disent chacun qu'une chose — les lettres,
    /// les sons, les mots, compter, calculer… — puis les activités du thème, jouables au regard.
    /// </summary>
    public partial class EducationView : UserControl
    {
        private sealed class Theme
        {
            public string Icon, Name;
            public Color Tint;
            public (string Icon, string Label, string Level, Func<Action, UserControl> Make)[] Activities;
        }

        // Les activités sont rangées par THÈMES, et chaque thème ne dit QU'UNE chose : son nom suffit à savoir ce
        // qu'on y apprend (pas de « Découvrir » où tout se mélange). Dans un thème, de la plus simple à la plus
        // difficile (PS, puis MS, puis GS · CP). Une poignée de tuiles par écran, jamais de défilement.
        private readonly Theme[] _themes =
        {
            // ── Lire et écrire ──
            new Theme
            {
                Icon = "🔤", Name = "Les lettres", Tint = Color.FromRgb(0xFF, 0xE9, 0xF2),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("💖", "Mon prénom", "PS · MS", c => new NameGame(c)),
                    ("🔤", "Les lettres", "PS · MS", c => new LettersGame(c)),
                    ("📖", "L'abécédaire", "PS · MS", c => new AlphabetBookGame(c)),
                    ("✍️", "J'écris !", "MS", c => new EyeWriteGame(c)),
                },
            },
            new Theme
            {
                Icon = "👂", Name = "Les sons", Tint = Color.FromRgb(0xFF, 0xEE, 0xDD),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🎧", "J'entends la lettre", "MS · GS", c => new HearLetterGame(c)),
                    ("🥁", "Les syllabes", "MS", c => new SyllableGame(c)),
                    ("🏠", "La maison des sons", "MS", c => new SoundHouseGame(c)),
                    ("👂", "Le son de la fin", "GS", c => new ReadingGame(c, 4)),
                },
            },
            new Theme
            {
                Icon = "📝", Name = "Les mots", Tint = Color.FromRgb(0xFF, 0xF6, 0xD6),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🖼️", "L'imagier", "PS · MS", c => new VocabGame(c)),
                    ("💖", "Mon prénom écrit", "GS", c => new ReadingGame(c, 1)),
                    ("🖼️", "Le mot et l'image", "GS · CP", c => new ReadingGame(c, 2)),
                    ("🔡", "Les lettres mobiles", "GS · CP", c => new ReadingGame(c, 3)),
                },
            },
            // ── Les maths ──
            new Theme
            {
                Icon = "🔢", Name = "Compter", Tint = Color.FromRgb(0xE8, 0xF0, 0xFF),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🎈", "Fête des nombres", "PS · MS", c => new NumberPartyGame(c)),
                    ("🔢", "Les nombres", "PS · MS", c => new NumbersGame(c)),
                    ("🎲", "Le nombre dans tous ses états", "MS", c => new NumberFormsGame(c)),
                    ("🚂", "La bande numérique", "GS · CP", c => new MathGame(c, 3)),
                },
            },
            new Theme
            {
                Icon = "➕", Name = "Calculer", Tint = Color.FromRgb(0xDD, 0xEE, 0xFF),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🧺", "Le panier", "MS", c => new CompleteGame(c)),
                    ("➕", "Un de plus, un de moins", "GS · CP", c => new MathGame(c, 1)),
                    ("🍰", "Partager en deux", "GS · CP", c => new MathGame(c, 2)),
                },
            },
            new Theme
            {
                Icon = "🎨", Name = "Couleurs\net tailles", Tint = Color.FromRgb(0xF3, 0xE8, 0xFF),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🎨", "Couleurs magiques", "PS · MS", c => new ColorMagicGame(c)),
                    ("📏", "Grand ou petit", "PS", c => new SizeGame(c)),
                },
            },
            new Theme
            {
                Icon = "📿", Name = "Suites\net modèles", Tint = Color.FromRgb(0xFF, 0xE6, 0xEE),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🟡", "Les suites", "MS", c => new PatternGame(c)),
                    ("📿", "Le collier de perles", "MS", c => new NecklaceGame(c)),
                    ("🧩", "Reproduis le modèle", "MS", c => new ModelCopyGame(c)),
                },
            },
            // ── Moi, et ce qui m'entoure ──
            new Theme
            {
                Icon = "🧒", Name = "Le corps\net les émotions", Tint = Color.FromRgb(0xFF, 0xE8, 0xE0),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🧒", "Le corps", "PS · MS", c => new BodyGame(c)),
                    ("😊", "Les émotions", "PS · MS", c => new EmotionsGame(c)),
                    ("🧠", "Le corps humain", "MS · GS", c => new InsideBodyGame(c)),
                },
            },
            new Theme
            {
                Icon = "🏠", Name = "La maison", Tint = Color.FromRgb(0xFF, 0xF3, 0xD6),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🏠", "Range la maison", "PS · MS", c => new TidyHouseGame(c)),
                    ("🛏️", "Sur, sous, devant, derrière", "PS · MS", c => new SpatialGame(c)),
                },
            },
            new Theme
            {
                Icon = "🌱", Name = "Les animaux\net les plantes", Tint = Color.FromRgb(0xEA, 0xF8, 0xEE),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🐮", "Où habite-t-il ?", "PS · MS", c => new HabitatGame(c)),
                    ("🌱", "Dans l'ordre", "MS", c => new SequenceGame(c)),
                },
            },
            // ── Le monde, la musique, l'anglais ──
            new Theme
            {
                Icon = "🌍", Name = "Les pays", Tint = Color.FromRgb(0xDD, 0xF3, 0xF5),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🍽️", "Les bons plats", "PS · MS", c => new FoodGame(c)),
                    ("🧳", "La valise du voyageur", "PS · MS", c => new SuitcaseGame(c)),
                    ("🌍", "Le tour du monde", "MS", c => new CapitalsGame(c)),
                },
            },
            new Theme
            {
                Icon = "🪐", Name = "Le ciel\net l'espace", Tint = Color.FromRgb(0xE6, 0xE6, 0xFA),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🌙", "Jour et nuit", "PS · MS", c => new DayNightGame(c)),
                    ("🪐", "Les planètes", "PS · MS", c => new PlanetsGame(c)),
                },
            },
            new Theme
            {
                Icon = "🎵", Name = "La musique", Tint = Color.FromRgb(0xFF, 0xF3, 0xD6),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("🐦", "Les oiseaux chanteurs", "PS", c => new BirdSongGame(c)),
                    ("🥁", "Le petit orchestre", "PS · MS", c => new MusicSchoolGame(c, 1)),
                    ("🎹", "Le xylophone et la chanson", "PS · MS", c => new MusicSchoolGame(c, 3)),
                    ("🎸", "Je joue d'un instrument", "PS · MS", c => new MusicSchoolGame(c, 5)),
                    ("🎸", "La guitare et ses chansons", "PS · MS", c => new MusicSchoolGame(c, 7)),
                    ("🎹", "Le piano et ses chansons", "PS · MS", c => new MusicSchoolGame(c, 10)),
                },
            },
            new Theme
            {
                Icon = "🇬🇧", Name = "L'anglais", Tint = Color.FromRgb(0xDD, 0xEE, 0xFF),
                Activities = new (string, string, string, Func<Action, UserControl>)[]
                {
                    ("👋", "Hello ! Les petits mots", "PS · MS", c => new EnglishGame(c, 1)),
                    ("🐾", "The animals", "PS · MS", c => new EnglishGame(c, 2)),
                    ("🎨", "Colours and numbers", "MS", c => new EnglishGame(c, 4)),
                },
            },
        };

        private readonly Random _rng = new Random();

        public EducationView()
        {
            InitializeComponent();
            foreach (var page in new FrameworkElement[] { MenuRoot, ListRoot }) Lib.Chrome.AuDessusDeLaBande(page);

            // Décor de fond avec profondeur (ciel, nuages, collines), derrière tout.
            if (Content is Grid rootGrid) rootGrid.Children.Insert(0, DecorBackground.ForEducation());

            foreach (var t in _themes)
            {
                var theme = t;
                var tile = MenuKit.ThemeTile(t.Icon, t.Name, t.Tint,
                    string.Join("  ", Array.ConvertAll(t.Activities, a => a.Icon)));
                tile.Click += (s, e) => OpenTheme(theme);
                Cats.Children.Add(tile);
            }
            // En haut, à part : ce qui GUIDE l'enfant (le programme du jour, le chemin des compétences, les livres).
            // Ce ne sont pas des thèmes : ils ne se mélangent plus avec eux.
            var pa = MenuKit.GuideTile("📅", "Mon parcours", "le programme du jour", Color.FromRgb(0xE8, 0xF0, 0xFF));
            pa.Click += (s, e) => Navigate?.Invoke("parcours");
            Guides.Children.Add(pa);
            var le = MenuKit.GuideTile("🧭", "Mes leçons", "le chemin de l'école", Color.FromRgb(0xE2, 0xF6, 0xEA));
            le.Click += (s, e) => { _fromRoot = true; Play(c => new LearningView(c)); };
            Guides.Children.Add(le);
            var st = MenuKit.GuideTile("📖", "Histoires", "les livres à regarder", Color.FromRgb(0xFF, 0xEF, 0xDC));
            st.Click += (s, e) => Navigate?.Invoke("stories");
            Guides.Children.Add(st);
        }

        /// <summary>Vers un autre écran du monde Apprendre (histoires, parcours).</summary>
        public event Action<string> Navigate;

        // L'activité a été ouverte depuis les thèmes (pas depuis un thème) : le retour y revient.
        private bool _fromRoot;

        /// <summary>Pour la vitrine : ouvre une activité par son nom de tuile. Faux si inconnue.</summary>
        public bool OuvreParNom(string nom)
        {
            foreach (var t in _themes)
                foreach (var a in t.Activities)
                    if (a.Label == nom) { Play(a.Make); _fromRoot = true; return true; }
            return false;
        }

        /// <summary>Ouvre « Mes leçons » tout droit (la démonstration lancée depuis l'administration).</summary>
        public void OuvreLecons()
        {
            _fromRoot = true;
            Play(c => new LearningView(c));
        }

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
            Menu.Columns = t.Activities.Length <= 4 ? 2 : 3;
            Menu.Children.Clear();
            foreach (var a in t.Activities)
            {
                var tile = MenuKit.GameTile(a.Icon, a.Label, a.Level);
                var make = a.Make;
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
            try
            {
                GameHost.Children.Clear();
                var jeu = make(ShowConfetti);
                if (jeu is GameControl g) g.VoixEntiere = true; // on apprend en écoutant : le regard ne coupe pas la phrase
                GameHost.Children.Add(jeu);
                MenuRoot.Visibility = Visibility.Collapsed;
                ListRoot.Visibility = Visibility.Collapsed;
                PlayRoot.Visibility = Visibility.Visible;
                MesPremiersJeux.Lib.Chrome.Immersive = true; // plein écran pour l'activité
            }
            catch (Exception ex)
            {
                MessageBox.Show("Impossible d'ouvrir cette activité :\n" + ex.Message, "Eyzi");
            }
        }

        private void Back_Click(object sender, RoutedEventArgs e)
        {
            GameHost.Children.Clear();
            PlayRoot.Visibility = Visibility.Collapsed;
            if (_fromRoot) { _fromRoot = false; MenuRoot.Visibility = Visibility.Visible; MesPremiersJeux.Lib.Chrome.Immersive = false; return; }
            ListRoot.Visibility = Visibility.Visible; // retour aux activités du thème
            MesPremiersJeux.Lib.Chrome.Immersive = false;
        }

        // --- Confettis (fontaine douce, comme dans les jeux) ---
        // --- Célébration : une animation différente à chaque fois (CelebrationKit) ---
        private void ShowConfetti() => CelebrationKit.Play(Confetti);
    }
}

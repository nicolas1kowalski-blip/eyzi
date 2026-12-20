using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows.Controls;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// LES RENDEZ-VOUS DU JOUR de l'accueil : le jeu du jour, l'histoire du jour, la chanson du jour (l'ami du jour,
    /// lui, a son calendrier dans Lib/Amis.cs). Chacun tourne d'un jour à l'autre dans un ordre fixe : le même toute
    /// la journée, un autre le lendemain. Rien de tiré au hasard : on retrouve le même rendez-vous en revenant sur
    /// l'accueil, et un parent peut dire « aujourd'hui, c'est la pêche ».
    /// </summary>
    public static class DuJour
    {
        private static readonly DateTime Origine = new DateTime(2026, 12, 18);

        /// <summary>Le rang de ce jour-là dans un tour de n : 0 le 18 décembre 2026, puis 1, 2… jusqu'à n − 1, et on recommence.</summary>
        public static int Rang(DateTime d, int n)
        {
            if (n <= 0) return 0;
            int jours = (int)Math.Floor((d.Date - Origine).TotalDays);
            return ((jours % n) + n) % n;
        }

        // ------------------------------------------------------------------
        //  Le jeu du jour
        // ------------------------------------------------------------------

        public sealed class Jeu
        {
            /// <summary>Sa clé : le nom de sa classe (« FishingGame ») ; c'est aussi le nom de son image (Images\accueil\jeu-&lt;clé&gt;.png).</summary>
            public string Cle { get; }
            /// <summary>Son nom, comme dans le monde Jouer (« La pêche »).</summary>
            public string Nom { get; }
            /// <summary>Son nom dans une phrase (« Aujourd'hui, le jeu du jour : la pêche ! »).</summary>
            public string Dit { get; }
            /// <summary>Son image de la banque (Images), si l'autocollant de l'accueil manque.</summary>
            public string Image { get; }
            /// <summary>Le jeu, prêt à jouer (on lui donne la fête à faire quand l'enfant réussit).</summary>
            public Func<Action, UserControl> Fabrique { get; }

            internal Jeu(string cle, string nom, string dit, string image, Func<Action, UserControl> fabrique)
            {
                Cle = cle; Nom = nom; Dit = dit; Image = image; Fabrique = fabrique;
            }
        }

        /// <summary>Les jeux qui passent tour à tour sur l'accueil : des jeux qu'on lance d'un regard, sans réglage.</summary>
        public static readonly IReadOnlyList<Jeu> Jeux = new List<Jeu>
        {
            new Jeu(nameof(BalloonsGame), "Ballons 3D", "les ballons", "ballon", c => new BalloonsGame(c)),
            new Jeu(nameof(SameGame), "Le même", "le jeu du même", "chat", c => new SameGame(c)),
            new Jeu(nameof(FishingGame), "La pêche", "la pêche", "poisson", c => new FishingGame(c)),
            new Jeu(nameof(MagicGame), "Bulles magiques", "les bulles magiques", "baguette-magique", c => new MagicGame(c)),
            new Jeu(nameof(PuzzleGame), "Puzzle", "le puzzle", "puzzle", c => new PuzzleGame(c)),
            new Jeu(nameof(WaterJetGame), "Le jet d'eau", "le jet d'eau", "pistolet-a-eau", c => new WaterJetGame(c)),
            new Jeu(nameof(ColorsGame), "Le caméléon", "le caméléon des couleurs", "palette", c => new ColorsGame(c)),
            new Jeu(nameof(BirdSongGame), "Oiseaux chanteurs", "les oiseaux chanteurs", "oiseau-bleu", c => new BirdSongGame(c)),
            new Jeu(nameof(ChambouleGame), "Chamboule-tout", "le chamboule-tout", "ballon-foot", c => new ChambouleGame(c)),
            new Jeu(nameof(ShadowGame), "Les ombres", "les ombres", "lapin", c => new ShadowGame(c)),
            new Jeu(nameof(FireworksGame), "Feux d'artifice", "le feu d'artifice", "etoile-filante", c => new FireworksGame(c)),
            new Jeu(nameof(CountGame), "Compter", "le jeu pour compter", "cubes", c => new CountGame(c)),
            new Jeu(nameof(PieFaceGame), "Tartes à la crème", "les tartes à la crème", "visage-1", c => new PieFaceGame(c)),
            new Jeu(nameof(SeekFindGame), "Cherche et trouve", "cherche et trouve", "loupe", c => new SeekFindGame(c)),
            new Jeu(nameof(MagicWindowGame), "Fenêtre magique", "la fenêtre magique", "eponge", c => new MagicWindowGame(c)),
            new Jeu(nameof(ShapesGame), "Les formes", "Gloup, le monstre des formes", "jeu-de-formes", c => new ShapesGame(c)),
            new Jeu(nameof(PotatoGame), "Patatou", "Patatou", "pomme-de-terre", c => new PotatoGame(c)),
            new Jeu(nameof(RaceGame), "La course", "la course de voitures", "voiture-de-course", c => new RaceGame(c)),
            new Jeu(nameof(CookingGame), "La cuisine", "la cuisine avec Nounours", "plat-crepe", c => new CookingGame(c)),
            new Jeu(nameof(LotoGame), "Le loto", "le loto des images", "vache", c => new LotoGame(c)),
        };

        public static Jeu JeuDu(DateTime d) => Jeux[Rang(d, Jeux.Count)];

        /// <summary>Le jeu de cette clé, ou null.</summary>
        public static Jeu JeuPar(string cle) => string.IsNullOrEmpty(cle) ? null : Jeux.FirstOrDefault(j => j.Cle == cle);

        // ------------------------------------------------------------------
        //  L'histoire du jour
        // ------------------------------------------------------------------

        /// <summary>Les livres de tous les jours (titre exact du livre, et l'image de son héros dans Images).</summary>
        private static readonly (string Titre, string Image)[] Livres =
        {
            ("Le petit chat et le soleil", "chat"),
            ("Étincelle la licorne", "licorne"),
            ("Bonne nuit, petit lapin", "lapin"),
            ("La princesse des couleurs", "princesse"),
            ("Une journée à l'école", "sac-a-dos"),
        };

        /// <summary>L'histoire de ce jour-là : un livre de tous les jours, chacun son tour ; à l'automne, la petite feuille
        /// dorée en plus ; et les jours de fête, leur livre (Halloween, la fête des morts).</summary>
        public static (string Titre, string Image) HistoireDu(DateTime d)
        {
            switch (d.Month * 100 + d.Day)
            {
                case 1030: return ("Le panier de bonbons perdu", "sorciere");
                case 1031: return ("La citrouille qui voulait un sourire", "citrouille");
                case 1101:
                case 1102: return ("Le mystère des lanternes dansantes", "lanterne");
            }
            var tour = Livres.ToList();
            int md = d.Month * 100 + d.Day;
            if (md >= 923 && md <= 1123) tour.Add(("Le voyage de la petite feuille dorée", "feuille"));
            return tour[Rang(d, tour.Count)];
        }

        // ------------------------------------------------------------------
        //  La chanson du jour (au piano de l'école de musique)
        // ------------------------------------------------------------------

        /// <summary>L'ordre des chansons : les plus connues d'abord. Celles de Noël n'y sont pas (la chanson du jour
        /// remplace la lettre au Père Noël après le 25 décembre).</summary>
        private static readonly string[] OrdreDesChansons =
        {
            "Frère Jacques", "Au clair de la lune", "Ah ! vous dirai-je, maman", "Dans la ferme de Mathurin",
            "L'Hymne à la joie", "Sur le pont d'Avignon", "La gamme : do, ré, mi…", "Mary Had a Little Lamb",
            "La berceuse de Brahms", "Sonnez les matines", "Row, Row, Row Your Boat", "Papa veut que je raisonne",
            "Oh When the Saints", "Prête-moi ta plume",
        };

        /// <summary>La chanson de ce jour-là (son titre, l'image de la banque, son émoji) ; un titre null s'il n'y en a aucune.</summary>
        public static (string Titre, string Image, string Emoji) ChansonDu(DateTime d)
        {
            var repertoire = MusicSchoolGame.Repertoire;
            var tour = new List<(string Titre, string Image, string Emoji, bool Noel)>();
            foreach (var t in OrdreDesChansons)
                foreach (var c in repertoire) if (c.Titre == t) { tour.Add(c); break; }
            foreach (var c in repertoire) if (!c.Noel && !tour.Any(x => x.Titre == c.Titre)) tour.Add(c); // une chanson ajoutée plus tard
            if (tour.Count == 0) return (null, null, null);
            var ch = tour[Rang(d, tour.Count)];
            return (ch.Titre, ch.Image, ch.Emoji);
        }
    }
}

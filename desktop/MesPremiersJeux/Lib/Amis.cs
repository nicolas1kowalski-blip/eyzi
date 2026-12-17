using System;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// L'AMI DU JOUR : chaque jour, l'accueil présente un ami différent (son image, son nom avec l'article, et sa petite
    /// phrase, dite à voix haute quand on le regarde).
    /// </summary>
    public static class Amis
    {
        public struct Ami
        {
            /// <summary>Le nom de son image (dans Images, sans extension).</summary>
            public string Img;
            /// <summary>Son nom avec l'article : « le hérisson », « l'abeille ».</summary>
            public string Nom;
            /// <summary>Sa petite phrase.</summary>
            public string Phrase;
            public Ami(string img, string nom, string phrase) { Img = img; Nom = nom; Phrase = phrase; }
        }

        private static readonly Ami[] Tous =
        {
            new Ami("herisson", "le hérisson", "Il se roule en boule, tout piquant !"),
            new Ami("grenouille", "la grenouille", "Elle saute de nénuphar en nénuphar ! Coâ, coâ !"),
            new Ami("papillon", "le papillon", "Il vole de fleur en fleur, tout léger !"),
            new Ami("coccinelle", "la coccinelle", "Elle a des petits points noirs sur le dos !"),
            new Ami("escargot", "l'escargot", "Il porte sa maison sur son dos, et il va tout doucement !"),
            new Ami("tortue", "la tortue", "Elle a une grosse carapace et elle vit très, très longtemps !"),
            new Ami("pingouin", "le pingouin", "Il glisse sur la glace, sur le ventre ! Wouuuh !"),
            new Ami("panda", "le panda", "Il mange du bambou toute la journée !"),
            new Ami("koala", "le koala", "Il dort dans les arbres, bien accroché !"),
            new Ami("girafe", "la girafe", "Elle a un cou très, très long pour manger les feuilles tout en haut !"),
            new Ami("elephant", "l'éléphant", "Il arrose tout le monde avec sa trompe ! Pschhh !"),
            new Ami("lion", "le lion", "C'est le roi ! Il fait rooaar !"),
            new Ami("singe", "le singe", "Il fait des galipettes dans les arbres !"),
            new Ami("dauphin", "le dauphin", "Il saute hors de l'eau et il sourit tout le temps !"),
            new Ami("baleine", "la baleine", "C'est le plus gros animal du monde ! Elle chante sous l'eau !"),
            new Ami("poisson", "le poisson", "Il fait des bulles ! Blup, blup !"),
            new Ami("poussin", "le poussin", "Il est tout jaune et tout doux ! Piou, piou !"),
            new Ami("canard", "le canard", "Il nage sur la mare ! Coin, coin !"),
            new Ami("mouton", "le mouton", "Il a une laine toute douce ! Bêêê !"),
            new Ami("cochon", "le cochon", "Il adore se rouler dans la boue ! Groin, groin !"),
            new Ami("vache", "la vache", "Elle donne du lait ! Meuuuh !"),
            new Ami("renard", "le renard", "Il est roux et très malin !"),
            new Ami("ecureuil", "l'écureuil", "Il cache des noisettes pour l'hiver !"),
            new Ami("hibou", "le hibou", "Il ouvre ses grands yeux la nuit ! Hou, hou !"),
            new Ami("ours", "l'ours", "Il adore le miel et il dort tout l'hiver !"),
            new Ami("licorne", "la licorne", "Elle a une corne magique et une crinière arc-en-ciel !"),
            new Ami("dragon", "le dragon", "Il crache du feu, mais il est très gentil !"),
            new Ami("kangourou", "le kangourou", "Il saute très haut, avec son bébé dans sa poche !"),
            new Ami("crocodile", "le crocodile", "Il a plein de dents et il sourit dans l'eau !"),
            new Ami("zebre", "le zèbre", "Il a des rayures noires et blanches, comme un pyjama !"),
            new Ami("tigre", "le tigre", "Il est rayé et il court très vite !"),
            new Ami("perroquet", "le perroquet", "Il répète tout ce qu'on dit ! Coco !"),
            new Ami("souris", "la souris", "Elle est toute petite et elle adore le fromage !"),
            new Ami("abeille", "l'abeille", "Elle fabrique du miel ! Bzzz !"),
            new Ami("otarie", "l'otarie", "Elle fait tourner un ballon sur son nez !"),
            new Ami("pieuvre", "la pieuvre", "Elle a huit bras pour faire plein de câlins !"),
            new Ami("chat", "le chat", "Il ronronne quand on le caresse ! Miaou !"),
            new Ami("chien", "le chien", "Il remue la queue quand il est content ! Ouaf !"),
            new Ami("lapin", "le lapin", "Il a de grandes oreilles et il adore les carottes !"),
        };

        /// <summary>L'ami de ce jour-là (le même toute la journée, un autre le lendemain).</summary>
        public static Ami DuJour(DateTime d) => Tous[(d.DayOfYear + d.Year) % Tous.Length];
    }
}

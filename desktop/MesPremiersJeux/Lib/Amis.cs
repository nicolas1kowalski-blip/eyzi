// FICHIER FABRIQUÉ par desktop/amis/fabrique-calendrier.js à partir de desktop/amis/catalogue.js.
// Ne pas le modifier à la main : changer le catalogue, puis relancer la fabrique.
using System;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// L'AMI DU JOUR : chaque jour de l'année, l'accueil présente un ami différent (son image, son nom avec l'article, et sa
    /// petite phrase, dite à voix haute quand on le regarde). 366 amis, un par jour, plus ceux de Pâques : des animaux,
    /// des métiers, des héros d'histoires, des amis de fête et de saison. Ils suivent l'année : la galette le 6 janvier,
    /// le muguet le 1er mai, le feu d'artifice le 14 juillet, la citrouille à Halloween, le Père Noël le 25 décembre…
    /// </summary>
    public static class Amis
    {
        public struct Ami
        {
            /// <summary>Le nom de son image (dans Images, sans extension ; « amis\… » pour les dessins des amis du jour).</summary>
            public string Img;
            /// <summary>Son nom avec l'article : « le hérisson », « l'abeille ».</summary>
            public string Nom;
            /// <summary>Sa petite phrase.</summary>
            public string Phrase;
            public Ami(string img, string nom, string phrase) { Img = img; Nom = nom; Phrase = phrase; }
        }

        /// <summary>Un ami par jour, du 1er janvier au 31 décembre d'une année de 366 jours (le 29 février compris).</summary>
        private static readonly Ami[] Tous =
        {
            new Ami("amis\\chapeau-de-fete", "le chapeau de fête", "C'est la fête ! Bonne année !"), // 1er janvier
            new Ami("amis\\bonhomme-de-neige", "le bonhomme de neige", "Il a une carotte à la place du nez, et il adore le froid !"), // 2 janvier
            new Ami("pingouin", "le pingouin", "Il glisse sur la glace, sur le ventre ! Wouuuh !"), // 3 janvier
            new Ami("cristal", "le cristal", "Il brille comme de la glace !"), // 4 janvier
            new Ami("couronne", "la couronne", "Elle brille sur la tête des rois et des reines ! Demain, on mange la galette !"), // 5 janvier
            new Ami("amis\\galette-des-rois", "la galette des rois", "Qui aura la fève ? Celui qui la trouve porte la couronne !"), // 6 janvier
            new Ami("amis\\roi", "le roi", "Il porte une couronne en or ! Vive le roi !"), // 7 janvier
            new Ami("amis\\reine", "la reine", "Elle porte une belle couronne, et elle vit dans un château !"), // 8 janvier
            new Ami("amis\\ours-polaire", "l'ours polaire", "Il vit sur la banquise, et il n'a jamais froid !"), // 9 janvier
            new Ami("amis\\igloo", "l'igloo", "C'est une maison toute ronde, faite avec de la neige !"), // 10 janvier
            new Ami("amis\\skieur", "le skieur", "Il glisse sur la neige ! Tout schuss !"), // 11 janvier
            new Ami("bonnet", "le bonnet", "Il garde la tête bien au chaud !"), // 12 janvier
            new Ami("phoque", "le phoque", "Il nage très vite, et il se repose sur les rochers !"), // 13 janvier
            new Ami("moufles", "le gant", "Il garde la main bien au chaud !"), // 14 janvier
            new Ami("amis\\patineuse", "la patineuse", "Elle glisse et elle tourne sur la glace !"), // 15 janvier
            new Ami("amis\\yeti", "le yéti", "Il vit tout en haut de la montagne, dans la neige ! Il est tout poilu !"), // 16 janvier
            new Ami("echarpe", "l'écharpe", "Elle tient chaud au cou quand il fait froid !"), // 17 janvier
            new Ami("amis\\morse", "le morse", "Il a deux longues dents et de grosses moustaches !"), // 18 janvier
            new Ami("amis\\chocolat-chaud", "le chocolat chaud", "Il réchauffe quand il fait froid ! Miam !"), // 19 janvier
            new Ami("renard", "le renard", "Il est roux et très malin !"), // 20 janvier
            new Ami("montagne", "la montagne", "Elle est très haute, avec de la neige tout en haut !"), // 21 janvier
            new Ami("amis\\mammouth", "le mammouth", "Il vivait il y a très, très longtemps, avec ses longs poils !"), // 22 janvier
            new Ami("theiere", "la théière", "Elle garde le thé bien chaud !"), // 23 janvier
            new Ami("hibou", "le hibou", "Il ouvre ses grands yeux la nuit ! Hou, hou !"), // 24 janvier
            new Ami("otarie", "l'otarie", "Elle adore glisser dans l'eau et jouer au ballon !"), // 25 janvier
            new Ami("lanterne", "la lanterne", "Sa petite flamme éclaire la nuit !"), // 26 janvier
            new Ami("amis\\loup", "le loup", "La nuit, il chante à la lune ! Aouh !"), // 27 janvier
            new Ami("amis\\narval", "le narval", "C'est la licorne de la mer, avec sa longue corne !"), // 28 janvier
            new Ami("citron", "le citron", "Il est jaune et très acide ! Ça pique !"), // 29 janvier
            new Ami("planete-neptune", "Neptune", "C'est une planète toute bleue, très loin du soleil !"), // 30 janvier
            new Ami("amis\\marchand-de-sable", "le marchand de sable", "Chut... Il passe le soir, pour aider les enfants à s'endormir !"), // 31 janvier
            new Ami("amis\\bougie", "la bougie", "Sa petite flamme danse, et elle éclaire la nuit !"), // 1er février
            new Ami("amis\\crepe", "la crêpe", "Hop ! Elle saute dans la poêle ! C'est la Chandeleur !"), // 2 février
            new Ami("amis\\pot-de-miel", "le pot de miel", "Le miel est tout doux et tout sucré ! Merci, les abeilles !"), // 3 février
            new Ami("ours", "l'ours", "Il adore le miel, et il dort tout l'hiver !"), // 4 février
            new Ami("amis\\clown", "le clown", "Il a un gros nez rouge, et il fait rire tout le monde !"), // 5 février
            new Ami("amis\\arlequin", "Arlequin", "Son costume a toutes les couleurs ! C'est carnaval !"), // 6 février
            new Ami("amis\\pierrot", "Pierrot", "Il est tout blanc, et il rêve en regardant la lune !"), // 7 février
            new Ami("amis\\jongleuse", "la jongleuse", "Elle lance ses balles en l'air, sans les faire tomber !"), // 8 février
            new Ami("amis\\acrobate", "l'acrobate", "La tête en bas, les pieds en l'air ! Bravo !"), // 9 février
            new Ami("amis\\magicienne", "la magicienne", "Abracadabra ! Elle fait de la magie avec sa baguette !"), // 10 février
            new Ami("maracas", "les maracas", "On les secoue : tchik, tchik, tchik !"), // 11 février
            new Ami("tambour-2", "le tambour", "Ran, plan, plan ! On tape dessus avec des baguettes !"), // 12 février
            new Ami("trompette", "la trompette", "Elle joue très fort ! Tut, tut, tut !"), // 13 février
            new Ami("coeur", "le cœur", "Aujourd'hui, on fait plein de bisous à ceux qu'on aime !"), // 14 février
            new Ami("amis\\cygne", "le cygne", "Il glisse sur l'eau, tout blanc et tout gracieux !"), // 15 février
            new Ami("princesse", "la princesse", "Elle vit dans un grand château, et elle adore danser !"), // 16 février
            new Ami("chevalier", "le chevalier", "Avec son épée et son bouclier, il protège le château !"), // 17 février
            new Ami("dragon", "le dragon", "Il crache du feu, mais il est très gentil !"), // 18 février
            new Ami("chateau-conte", "le château", "C'est la maison des rois, des reines et des chevaliers !"), // 19 février
            new Ami("fee", "la fée", "Avec sa baguette magique, elle réalise des vœux !"), // 20 février
            new Ami("licorne", "la licorne", "Elle a une corne magique et une crinière arc-en-ciel !"), // 21 février
            new Ami("magicien", "le magicien", "Abracadabra ! Il fait de la magie avec sa baguette !"), // 22 février
            new Ami("baguette-etoile", "la baguette magique", "Un coup de baguette, et abracadabra !"), // 23 février
            new Ami("potion", "la potion magique", "Glou, glou ! Elle fait des bulles de toutes les couleurs !"), // 24 février
            new Ami("grimoire", "le grimoire", "C'est le grand livre des formules magiques !"), // 25 février
            new Ami("amis\\chat-botte", "le Chat botté", "Il porte de grandes bottes et un chapeau à plume ! Miaou !"), // 26 février
            new Ami("amis\\chaperon-rouge", "le Petit Chaperon rouge", "Elle porte une galette à sa grand-mère, dans son petit panier !"), // 27 février
            new Ami("amis\\pantin", "le pantin", "C'est un petit bonhomme en bois, qui bouge les bras et les jambes !"), // 28 février
            new Ami("grenouille", "la grenouille", "Aujourd'hui, c'est un jour très rare : il ne revient que tous les quatre ans ! Hop, elle saute par-dessus ! Coâ, coâ !"), // 29 février
            new Ami("amis\\genie", "le génie", "Il sort de sa lampe magique pour réaliser des vœux !"), // 1er mars
            new Ami("fee-bleue", "la fée bleue", "Elle vole avec ses petites ailes, et elle sème des étoiles !"), // 2 mars
            new Ami("amis\\super-heroine", "la super-héroïne", "Avec sa cape, elle vole au secours de tout le monde !"), // 3 mars
            new Ami("amis\\super-heros", "le super-héros", "Il est très fort, et il vole avec sa cape ! Zoum !"), // 4 mars
            new Ami("amis\\ninja", "le ninja", "Il se déplace sans faire de bruit... Chut !"), // 5 mars
            new Ami("robot", "le robot", "Bip, bip ! Il marche comme ça : clic, clac !"), // 6 mars
            new Ami("amis\\inventeur", "l'inventeur", "Il a plein d'idées, et il fabrique de drôles de machines !"), // 7 mars
            new Ami("amis\\scientifique", "la scientifique", "Elle fait des expériences avec ses potions ! Pschitt !"), // 8 mars
            new Ami("amis\\pilote", "la pilote", "Elle conduit un avion, tout là-haut dans le ciel !"), // 9 mars
            new Ami("avion", "l'avion", "Il vole très haut dans le ciel ! Vrooom !"), // 10 mars
            new Ami("nuage", "le nuage", "Il se promène dans le ciel, tout blanc et tout doux !"), // 11 mars
            new Ami("parapluie", "le parapluie", "Il nous protège de la pluie ! Plic, ploc !"), // 12 mars
            new Ami("amis\\goutte-d-eau", "la goutte d'eau", "Elle tombe du nuage quand il pleut ! Plic, ploc !"), // 13 mars
            new Ami("bottes", "les bottes", "Avec elles, on saute dans les flaques ! Splash !"), // 14 mars
            new Ami("escargot", "l'escargot", "Il porte sa maison sur son dos, et il va tout doucement !"), // 15 mars
            new Ami("arc-en-ciel", "l'arc-en-ciel", "Il a toutes les couleurs ! Il arrive après la pluie !"), // 16 mars
            new Ami("amis\\trefle", "le trèfle à quatre feuilles", "Il est très rare, et il porte bonheur !"), // 17 mars
            new Ami("amis\\taupe", "la taupe", "Elle creuse de longs tunnels sous la terre !"), // 18 mars
            new Ami("amis\\jardinier", "le jardinier", "Il plante des graines, et il arrose les fleurs !"), // 19 mars
            new Ami("fleur", "la fleur", "Elle sent bon, et elle a de jolies couleurs ! C'est le printemps !"), // 20 mars
            new Ami("amis\\arrosoir", "l'arrosoir", "Il donne à boire aux fleurs ! Plic, ploc !"), // 21 mars
            new Ami("amis\\tulipe", "la tulipe", "C'est une jolie fleur du printemps !"), // 22 mars
            new Ami("papillon", "le papillon", "Il vole de fleur en fleur, tout léger !"), // 23 mars
            new Ami("chenille", "la chenille", "Un jour, elle deviendra un beau papillon !"), // 24 mars
            new Ami("coccinelle", "la coccinelle", "Elle a des petits points noirs sur le dos !"), // 25 mars
            new Ami("amis\\nid", "le nid", "Les oisillons y sont bien au chaud ! Piou, piou !"), // 26 mars
            new Ami("oiseau-bleu", "l'oiseau bleu", "Il chante dès le matin ! Cui, cui !"), // 27 mars
            new Ami("amis\\cigogne", "la cigogne", "Elle fait son nid tout en haut des toits !"), // 28 mars
            new Ami("herisson", "le hérisson", "Il se roule en boule, tout piquant !"), // 29 mars
            new Ami("amis\\marguerite", "la marguerite", "Elle a un cœur jaune et des pétales tout blancs !"), // 30 mars
            new Ami("cerf-volant", "le cerf-volant", "Il danse dans le vent, tout en haut du ciel !"), // 31 mars
            new Ami("amis\\poisson-d-avril", "le poisson d'avril", "Chut ! On le colle dans le dos pour faire une blague ! Poisson d'avril !"), // 1er avril
            new Ami("livre", "le livre", "Il est plein d'histoires et de belles images !"), // 2 avril
            new Ami("poisson", "le poisson rouge", "Il fait des bulles ! Blup, blup !"), // 3 avril
            new Ami("poussin", "le poussin", "Il est tout jaune et tout doux ! Piou, piou !"), // 4 avril
            new Ami("poule", "la poule", "Elle pond des œufs ! Cot, cot, cot !"), // 5 avril
            new Ami("amis\\coq", "le coq", "Il réveille toute la ferme ! Cocorico !"), // 6 avril
            new Ami("amis\\fermiere", "la fermière", "Elle s'occupe de tous les animaux de la ferme !"), // 7 avril
            new Ami("vache", "la vache", "Elle donne du lait ! Meuuuh !"), // 8 avril
            new Ami("cochon", "le cochon", "Il adore se rouler dans la boue ! Groin, groin !"), // 9 avril
            new Ami("mouton", "le mouton", "Il a une laine toute douce ! Bêêê !"), // 10 avril
            new Ami("amis\\berger", "le berger", "Il garde les moutons dans la montagne !"), // 11 avril
            new Ami("chevre", "la chèvre", "Elle grimpe partout ! Bêêê !"), // 12 avril
            new Ami("ane", "l'âne", "Il a de grandes oreilles, et il fait hi-han !"), // 13 avril
            new Ami("amis\\cheval", "le cheval", "Il galope dans le pré ! Tagada, tagada !"), // 14 avril
            new Ami("tracteur", "le tracteur", "Il travaille dans les champs de la ferme !"), // 15 avril
            new Ami("canard", "le caneton", "C'est le bébé du canard ! Il est tout jaune ! Coin, coin !"), // 16 avril
            new Ami("canard-2", "le canard", "Il nage sur la mare ! Coin, coin !"), // 17 avril
            new Ami("faon", "le faon", "C'est le bébé de la biche !"), // 18 avril
            new Ami("crapaud", "le prince grenouille", "Il porte une petite couronne ! Coâ, coâ !"), // 19 avril
            new Ami("amis\\libellule", "la libellule", "Elle vole au-dessus de l'eau, avec ses ailes toutes fines !"), // 20 avril
            new Ami("amis\\fourmi", "la fourmi", "Elle est toute petite, mais elle porte des choses très lourdes !"), // 21 avril
            new Ami("planete-terre", "la Terre", "C'est notre planète ! Elle est toute ronde et toute bleue !"), // 22 avril
            new Ami("arbre", "l'arbre", "Il est très grand, et les oiseaux font leur nid dans ses branches !"), // 23 avril
            new Ami("amis\\nichoir", "le nichoir", "C'est la petite maison des oiseaux ! Cui, cui !"), // 24 avril
            new Ami("feuille-2", "la feuille", "Elle pousse sur les arbres, toute verte !"), // 25 avril
            new Ami("amis\\moulin", "le moulin", "Ses grandes ailes tournent avec le vent !"), // 26 avril
            new Ami("velo", "le vélo", "On pédale, et on file ! Dring, dring !"), // 27 avril
            new Ami("trottinette", "la trottinette", "On pousse avec le pied, et ça roule !"), // 28 avril
            new Ami("amis\\danseuse", "la danseuse", "Elle tourne, elle tourne, sur la pointe des pieds !"), // 29 avril
            new Ami("cloche", "la cloche", "Elle sonne : ding, dong, ding, dong !"), // 30 avril
            new Ami("amis\\muguet", "le muguet", "Ses petites clochettes blanches portent bonheur !"), // 1er mai
            new Ami("fee-verte", "la fée de la forêt", "Elle prend soin des fleurs et des arbres !"), // 2 mai
            new Ami("planete-soleil", "le soleil", "Il brille dans le ciel, et il nous réchauffe !"), // 3 mai
            new Ami("amis\\pompier", "le pompier", "Il éteint le feu avec sa grande lance à eau ! Pin-pon, pin-pon !"), // 4 mai
            new Ami("camion-pompier", "le camion de pompiers", "Il fonce éteindre le feu ! Pin-pon, pin-pon !"), // 5 mai
            new Ami("ambulance", "l'ambulance", "Elle emmène vite les malades à l'hôpital ! Pin-pon !"), // 6 mai
            new Ami("amis\\docteure", "la docteure", "Elle écoute ton cœur, et elle te soigne quand tu es malade !"), // 7 mai
            new Ami("amis\\dentiste", "le dentiste", "Il regarde si tes dents sont bien propres ! Ouvre grand la bouche !"), // 8 mai
            new Ami("amis\\veterinaire", "la vétérinaire", "Elle soigne les animaux, avec beaucoup de douceur !"), // 9 mai
            new Ami("chien", "le chien", "Il remue la queue quand il est content ! Ouaf !"), // 10 mai
            new Ami("chat", "le chat", "Il ronronne quand on le caresse ! Miaou !"), // 11 mai
            new Ami("amis\\infirmier", "l'infirmier", "Il met un pansement sur les bobos, tout doucement !"), // 12 mai
            new Ami("amis\\hamster", "le hamster", "Il cache des graines dans ses grosses joues !"), // 13 mai
            new Ami("souris", "la souris", "Elle est toute petite, et elle adore le fromage !"), // 14 mai
            new Ami("perroquet", "le perroquet", "Il répète tout ce qu'on dit ! Coco !"), // 15 mai
            new Ami("amis\\boulanger", "le boulanger", "Il se lève très tôt pour faire du bon pain tout chaud !"), // 16 mai
            new Ami("amis\\croissant", "le croissant", "Il est tout doré, et il croustille ! Miam !"), // 17 mai
            new Ami("amis\\patissiere", "la pâtissière", "Elle prépare de bons gâteaux ! Miam !"), // 18 mai
            new Ami("cupcake", "le cupcake", "C'est un petit gâteau, avec plein de crème dessus !"), // 19 mai
            new Ami("abeille-2", "l'abeille", "Elle fabrique du miel ! Bzzz !"), // 20 mai
            new Ami("amis\\apicultrice", "l'apicultrice", "Elle s'occupe des abeilles et elle récolte le miel !"), // 21 mai
            new Ami("amis\\ruche", "la ruche", "C'est la maison des abeilles ! Bzzz, bzzz !"), // 22 mai
            new Ami("tortue", "la tortue", "Elle a une grosse carapace, et elle vit très, très longtemps !"), // 23 mai
            new Ami("lapin", "le lapin", "Il a de grandes oreilles, et il adore les carottes !"), // 24 mai
            new Ami("carotte", "la carotte", "Elle pousse sous la terre ! Les lapins l'adorent !"), // 25 mai
            new Ami("radis", "le radis", "Il est rose, et il croque sous la dent !"), // 26 mai
            new Ami("fraise", "la fraise", "Elle est rouge et sucrée ! Miam !"), // 27 mai
            new Ami("cerises", "les cerises", "Elles vont toujours par deux, toutes rouges !"), // 28 mai
            new Ami("amis\\lama", "le lama", "Il a un long cou et une laine toute douce !"), // 29 mai
            new Ami("amis\\sucette", "la sucette", "Elle est toute ronde et toute sucrée !"), // 30 mai
            new Ami("amis\\bonbon", "le bonbon", "Il est tout sucré, dans son joli papier !"), // 31 mai
            new Ami("lion", "le lion", "C'est le roi ! Il fait rooaar !"), // 1er juin
            new Ami("girafe", "la girafe", "Elle a un cou très, très long, pour manger les feuilles tout en haut !"), // 2 juin
            new Ami("elephant", "l'éléphant", "Il arrose tout le monde avec sa trompe ! Pschhh !"), // 3 juin
            new Ami("zebre", "le zèbre", "Il a des rayures noires et blanches, comme un pyjama !"), // 4 juin
            new Ami("hippopotame", "l'hippopotame", "Il adore se baigner toute la journée !"), // 5 juin
            new Ami("amis\\rhinoceros", "le rhinocéros", "Il a une grande corne sur le nez !"), // 6 juin
            new Ami("singe", "le singe", "Il fait des galipettes dans les arbres !"), // 7 juin
            new Ami("baleine", "la baleine", "C'est le plus gros animal du monde ! Elle chante sous l'eau !"), // 8 juin
            new Ami("dauphin", "le dauphin", "Il saute hors de l'eau, et il sourit tout le temps !"), // 9 juin
            new Ami("amis\\gorille", "le gorille", "Il est très fort, et il adore les bananes !"), // 10 juin
            new Ami("tigre", "le tigre", "Il est rayé, et il court très vite !"), // 11 juin
            new Ami("panda", "le panda", "Il mange du bambou toute la journée !"), // 12 juin
            new Ami("koala", "le koala", "Il dort dans les arbres, bien accroché !"), // 13 juin
            new Ami("kangourou", "le kangourou", "Il saute très haut, avec son bébé dans sa poche !"), // 14 juin
            new Ami("crocodile", "le crocodile", "Il a plein de dents, et il sourit dans l'eau !"), // 15 juin
            new Ami("amis\\toucan", "le toucan", "Il a un très gros bec de toutes les couleurs !"), // 16 juin
            new Ami("amis\\paresseux", "le paresseux", "Il fait tout très, très lentement... et il dort beaucoup !"), // 17 juin
            new Ami("amis\\cameleon", "le caméléon", "Il change de couleur, et il attrape les mouches avec sa langue !"), // 18 juin
            new Ami("amis\\serpent", "le serpent", "Il rampe sans faire de bruit, en zigzag !"), // 19 juin
            new Ami("amis\\chef-d-orchestre", "le chef d'orchestre", "Avec sa baguette, il fait jouer tous les musiciens ensemble !"), // 20 juin
            new Ami("amis\\guitariste", "le guitariste", "Gling, gling ! Sa guitare joue une jolie chanson ! C'est la fête de la musique !"), // 21 juin
            new Ami("amis\\chanteuse", "la chanteuse", "Elle chante dans son micro ! La, la, la !"), // 22 juin
            new Ami("piano", "le piano", "On appuie sur ses touches noires et blanches !"), // 23 juin
            new Ami("violon", "le violon", "On frotte ses cordes avec un archet !"), // 24 juin
            new Ami("batterie", "la batterie", "Boum, boum, tchak ! Elle donne le rythme !"), // 25 juin
            new Ami("accordeon", "l'accordéon", "On l'ouvre, on le ferme, et il fait de la musique !"), // 26 juin
            new Ami("note-musique", "la note de musique", "Do, ré, mi, fa, sol, la, si, do !"), // 27 juin
            new Ami("xylophone", "le xylophone", "Chaque lame a sa couleur et sa note ! Ding, dong, ding !"), // 28 juin
            new Ami("harpe", "la harpe", "Ses cordes font une musique toute douce !"), // 29 juin
            new Ami("flute", "la flûte", "On souffle dedans, et elle chante ! Tu, tu, tu !"), // 30 juin
            new Ami("soleil-lunettes", "le soleil de l'été", "Il fait si chaud qu'il a mis ses lunettes de soleil !"), // 1er juillet
            new Ami("amis\\valise", "la valise", "Elle est prête pour partir en vacances !"), // 2 juillet
            new Ami("autocar", "l'autocar", "Il emmène tout le monde en voyage !"), // 3 juillet
            new Ami("train", "le train", "Il roule sur les rails ! Tchou, tchou !"), // 4 juillet
            new Ami("chateau-sable", "le château de sable", "On le construit sur la plage, avec un seau et une pelle !"), // 5 juillet
            new Ami("seau-2", "le seau", "Avec lui, on fait de beaux pâtés de sable !"), // 6 juillet
            new Ami("ballon-de-plage", "le ballon de plage", "Il est léger, et il rebondit sur le sable !"), // 7 juillet
            new Ami("parasol", "le parasol", "Il fait de l'ombre sur la plage !"), // 8 juillet
            new Ami("bouee", "la bouée", "Avec elle, on flotte sur l'eau !"), // 9 juillet
            new Ami("amis\\nageur", "le nageur", "Il met son bonnet, ses lunettes, et plouf, dans la piscine !"), // 10 juillet
            new Ami("coquillage", "le coquillage", "On le ramasse sur la plage !"), // 11 juillet
            new Ami("crabe", "le crabe", "Il marche de côté, avec ses deux pinces ! Clac, clac !"), // 12 juillet
            new Ami("amis\\lampion", "le lampion", "Il brille dans la nuit, les soirs de fête !"), // 13 juillet
            new Ami("amis\\feu-d-artifice", "le feu d'artifice", "Boum ! Il dessine des fleurs de toutes les couleurs dans le ciel !"), // 14 juillet
            new Ami("etoile-de-mer", "l'étoile de mer", "Elle a cinq bras, et elle vit au fond de la mer !"), // 15 juillet
            new Ami("mouette", "la mouette", "Elle vole au-dessus de la mer !"), // 16 juillet
            new Ami("voilier", "le voilier", "Le vent souffle dans sa voile, et il avance !"), // 17 juillet
            new Ami("amis\\marin", "le marin", "Il navigue sur la mer avec son bateau ! Ohé, ohé !"), // 18 juillet
            new Ami("fusee", "la fusée", "Trois, deux, un... décollage ! Elle file vers les étoiles !"), // 19 juillet
            new Ami("amis\\astronaute", "l'astronaute", "Dans sa fusée, direction les étoiles ! Trois, deux, un, décollage !"), // 20 juillet
            new Ami("lune", "la lune", "Chut, elle dort... Elle veille sur nous pendant la nuit !"), // 21 juillet
            new Ami("glace", "la glace", "Elle est toute froide ! Vite, elle fond !"), // 22 juillet
            new Ami("amis\\marchande-de-glaces", "la marchande de glaces", "Vanille, fraise ou chocolat ? Elle fait de bonnes glaces !"), // 23 juillet
            new Ami("camion-glacier", "le camion du glacier", "Il apporte de bonnes glaces ! Ding, ding !"), // 24 juillet
            new Ami("pasteque", "la pastèque", "Elle est verte dehors, rouge dedans, et pleine d'eau !"), // 25 juillet
            new Ami("melon", "le melon", "Il est rond, sucré, et on le mange en été !"), // 26 juillet
            new Ami("amis\\surfeuse", "la surfeuse", "Elle glisse sur les vagues avec sa planche !"), // 27 juillet
            new Ami("mer", "la vague", "Elle roule sur la mer, et elle fait splash sur la plage !"), // 28 juillet
            new Ami("requin", "le requin", "Il a plein de dents, mais celui-ci est très gentil !"), // 29 juillet
            new Ami("amis\\plongeuse", "la plongeuse", "Elle nage sous l'eau pour voir les poissons ! Blup, blup !"), // 30 juillet
            new Ami("pieuvre", "la pieuvre", "Elle a huit bras, pour faire plein de câlins !"), // 31 juillet
            new Ami("sous-marin", "le sous-marin", "Il plonge tout au fond de la mer !"), // 1er août
            new Ami("meduse", "la méduse", "Elle flotte dans la mer, comme un petit parapluie !"), // 2 août
            new Ami("amis\\hippocampe", "l'hippocampe", "C'est le petit cheval de la mer !"), // 3 août
            new Ami("amis\\sirene", "la sirène", "Elle a une queue de poisson, et elle nage au fond de la mer !"), // 4 août
            new Ami("phare", "le phare", "Sa lumière guide les bateaux dans la nuit !"), // 5 août
            new Ami("amis\\capitaine", "la capitaine", "C'est elle qui commande le grand bateau ! Larguez les amarres !"), // 6 août
            new Ami("paquebot", "le paquebot", "C'est un énorme bateau, qui traverse la mer !"), // 7 août
            new Ami("bateau", "le bateau", "Il flotte sur l'eau ! Tut, tut !"), // 8 août
            new Ami("amis\\pecheur", "le pêcheur", "Il attend que le poisson morde... Ça y est, ça mord !"), // 9 août
            new Ami("amis\\ile", "l'île", "Elle est toute petite, au milieu de la mer, avec son palmier !"), // 10 août
            new Ami("noix-de-coco", "la noix de coco", "Elle pousse tout en haut des cocotiers !"), // 11 août
            new Ami("etoile-filante", "l'étoile filante", "Elle traverse le ciel très vite ! Fais un vœu !"), // 12 août
            new Ami("amis\\tente", "la tente", "On dort dedans quand on fait du camping, sous les étoiles !"), // 13 août
            new Ami("amis\\randonneuse", "la randonneuse", "Elle marche dans la montagne avec son sac à dos !"), // 14 août
            new Ami("amis\\cow-boy", "le cow-boy", "Il galope avec son grand chapeau ! Au galop !"), // 15 août
            new Ami("cactus", "le cactus", "Attention, il pique ! Il vit dans le désert !"), // 16 août
            new Ami("chameau", "le chameau", "Il traverse le désert sans avoir soif !"), // 17 août
            new Ami("amis\\exploratrice", "l'exploratrice", "Elle part à l'aventure, tout au bout du monde !"), // 18 août
            new Ami("amis\\photographe", "le photographe", "Clic, clac ! Il prend de belles photos ! Souriez !"), // 19 août
            new Ami("montgolfiere", "la montgolfière", "Elle monte tout doucement dans le ciel !"), // 20 août
            new Ami("avion-en-papier", "l'avion en papier", "On le plie, on le lance... et il plane !"), // 21 août
            new Ami("peche", "la pêche", "Sa peau est toute douce, comme du velours !"), // 22 août
            new Ami("abricot", "l'abricot", "Il est tout doux, tout orange, et il a un noyau !"), // 23 août
            new Ami("tomate", "la tomate", "Elle est toute rouge, et elle pousse au soleil !"), // 24 août
            new Ami("mais", "le maïs", "Ses petits grains jaunes font du pop-corn ! Pop, pop !"), // 25 août
            new Ami("tournesol", "le tournesol", "Il tourne sa tête vers le soleil !"), // 26 août
            new Ami("ananas", "l'ananas", "Il vient des pays chauds, et il a une drôle de coiffure !"), // 27 août
            new Ami("mangue", "la mangue", "C'est un fruit du soleil, très sucré !"), // 28 août
            new Ami("banane", "la banane", "On l'épluche avant de la manger ! Les singes l'adorent !"), // 29 août
            new Ami("amis\\flamant-rose", "le flamant rose", "Il dort debout, sur une seule patte !"), // 30 août
            new Ami("amis\\paon", "le paon", "Il ouvre sa queue comme un grand éventail !"), // 31 août
            new Ami("sac-a-dos", "le sac à dos", "Il est prêt pour l'école ! C'est la rentrée !"), // 1er septembre
            new Ami("amis\\maitresse", "la maîtresse", "Elle apprend plein de choses aux enfants, à l'école !"), // 2 septembre
            new Ami("crayon", "le crayon", "Avec lui, on dessine tout ce qu'on veut !"), // 3 septembre
            new Ami("bus", "le bus", "Il emmène les enfants à l'école !"), // 4 septembre
            new Ami("amis\\bibliothecaire", "le bibliothécaire", "Il range les livres, et il connaît plein d'histoires !"), // 5 septembre
            new Ami("loupe", "la loupe", "Avec elle, on voit les toutes petites choses en très gros !"), // 6 septembre
            new Ami("amis\\footballeuse", "la footballeuse", "Elle tire dans le ballon... et but !"), // 7 septembre
            new Ami("ballon-foot", "le ballon de foot", "On tire dedans... et but !"), // 8 septembre
            new Ami("reveil", "le réveil", "Dring, dring ! Debout, c'est l'heure !"), // 9 septembre
            new Ami("amis\\policiere", "la policière", "Elle protège les gens, et elle aide à traverser la rue !"), // 10 septembre
            new Ami("voiture-police", "la voiture de police", "Elle a un gyrophare ! Pin-pon !"), // 11 septembre
            new Ami("amis\\factrice", "la factrice", "Elle apporte les lettres et les colis !"), // 12 septembre
            new Ami("amis\\boite-aux-lettres", "la boîte aux lettres", "On y glisse les lettres, et la factrice vient les chercher !"), // 13 septembre
            new Ami("camion-livraison", "le camion de livraison", "Il apporte les colis jusqu'à la maison !"), // 14 septembre
            new Ami("amis\\macon", "le maçon", "Il construit des maisons, brique après brique !"), // 15 septembre
            new Ami("betonniere", "la bétonnière", "Elle tourne, elle tourne, pour préparer le béton !"), // 16 septembre
            new Ami("pelleteuse", "la pelleteuse", "Elle creuse de grands trous avec son bras !"), // 17 septembre
            new Ami("amis\\bateau-pirate", "le bateau pirate", "Il vogue sur les mers, à la recherche d'un trésor !"), // 18 septembre
            new Ami("amis\\pirate", "le pirate", "Il cherche un trésor sur son grand bateau ! À l'abordage !"), // 19 septembre
            new Ami("coffre-tresor", "le coffre au trésor", "Il est plein de pièces d'or et de bijoux !"), // 20 septembre
            new Ami("amis\\mecanicienne", "la mécanicienne", "Elle répare les voitures avec ses outils !"), // 21 septembre
            new Ami("voiture", "la voiture", "Elle roule sur la route ! Tut, tut !"), // 22 septembre
            new Ami("amis\\feuille-d-automne", "la feuille d'automne", "Elle devient orange, et elle tombe de l'arbre en tourbillonnant ! C'est l'automne !"), // 23 septembre
            new Ami("pomme", "la pomme", "Croc ! Elle est rouge et croquante !"), // 24 septembre
            new Ami("poire", "la poire", "Elle est sucrée et pleine de jus !"), // 25 septembre
            new Ami("raisin", "le raisin", "Ses grains poussent en grappe !"), // 26 septembre
            new Ami("prune", "la prune", "Elle est violette et très sucrée !"), // 27 septembre
            new Ami("amis\\eboueur", "l'éboueur", "Il ramasse les poubelles, pour que la ville soit toute propre !"), // 28 septembre
            new Ami("camion-poubelle", "le camion-poubelle", "Il ramasse les poubelles de toute la rue !"), // 29 septembre
            new Ami("amis\\conducteur-de-train", "le conducteur de train", "Il conduit la locomotive ! Tchou, tchou !"), // 30 septembre
            new Ami("locomotive", "la locomotive", "Elle tire tous les wagons ! Tchou, tchou !"), // 1er octobre
            new Ami("ecureuil", "l'écureuil", "Il cache des noisettes pour l'hiver !"), // 2 octobre
            new Ami("gland", "le gland", "C'est le fruit du chêne ! L'écureuil en raffole !"), // 3 octobre
            new Ami("cerf", "le cerf", "Il porte de grands bois sur la tête !"), // 4 octobre
            new Ami("blaireau", "le blaireau", "Il est noir et blanc, et il sort la nuit !"), // 5 octobre
            new Ami("amis\\raton-laveur", "le raton laveur", "Il a un masque sur les yeux, et il lave tout ce qu'il mange !"), // 6 octobre
            new Ami("castor", "le castor", "Il construit des barrages avec ses grandes dents !"), // 7 octobre
            new Ami("champignon", "le champignon", "Il pousse dans la forêt, après la pluie !"), // 8 octobre
            new Ami("champignon-maison", "la maison champignon", "C'est la toute petite maison des lutins de la forêt !"), // 9 octobre
            new Ami("amis\\chataigne", "la châtaigne", "Elle se cache dans une bogue pleine de piquants !"), // 10 octobre
            new Ami("amis\\pomme-de-pin", "la pomme de pin", "Elle tombe du sapin, et l'écureuil adore ses graines !"), // 11 octobre
            new Ami("amis\\epouvantail", "l'épouvantail", "Il garde le jardin, les bras grands ouverts !"), // 12 octobre
            new Ami("nuage-musique", "le nuage de pluie", "Plic, ploc ! Sa pluie fait de la musique !"), // 13 octobre
            new Ami("chouette", "la chouette", "Elle voit dans le noir avec ses grands yeux ! Hou, hou !"), // 14 octobre
            new Ami("dinosaure", "le dinosaure", "Il est très grand et il fait grrr... mais il est très gentil !"), // 15 octobre
            new Ami("amis\\triceratops", "le tricératops", "C'est un dinosaure avec trois cornes !"), // 16 octobre
            new Ami("amis\\diplodocus", "le diplodocus", "C'est un dinosaure géant, avec un très, très long cou !"), // 17 octobre
            new Ami("amis\\volcan", "le volcan", "C'est une montagne qui crache du feu ! Boum !"), // 18 octobre
            new Ami("amis\\peintre", "la peintre", "Elle peint de beaux tableaux avec plein de couleurs !"), // 19 octobre
            new Ami("palette", "la palette", "Elle porte toutes les couleurs du peintre !"), // 20 octobre
            new Ami("amis\\coucou", "le coucou", "Dans cette horloge, un petit oiseau sort pour chanter : coucou, coucou !"), // 21 octobre
            new Ami("dragon-rouge", "le dragon rouge", "Il garde un trésor au fond de sa grotte !"), // 22 octobre
            new Ami("chaudron", "le chaudron", "La sorcière y prépare sa soupe magique !"), // 23 octobre
            new Ami("amis\\chauve-souris", "la chauve-souris", "Elle dort la tête en bas, et elle vole la nuit !"), // 24 octobre
            new Ami("amis\\araignee", "l'araignée", "Elle tisse une belle toile avec son fil !"), // 25 octobre
            new Ami("amis\\squelette", "le squelette", "Il danse, et ses os font clic, clac !"), // 26 octobre
            new Ami("amis\\momie", "la momie", "Elle est tout enroulée dans ses bandelettes ! Hou, hou !"), // 27 octobre
            new Ami("amis\\vampire", "le petit vampire", "Il a deux petites dents pointues, mais il est très gentil !"), // 28 octobre
            new Ami("amis\\fantome", "le fantôme", "Hou, hou ! Il veut juste jouer à cache-cache !"), // 29 octobre
            new Ami("sorciere", "la sorcière", "Elle vole sur son balai ! Hi, hi, hi !"), // 30 octobre
            new Ami("citrouille", "la citrouille", "Elle est toute ronde et toute orange ! C'est Halloween !"), // 31 octobre
            new Ami("planete-saturne", "Saturne", "C'est la planète qui porte de beaux anneaux !"), // 1er novembre
            new Ami("planete-jupiter", "Jupiter", "C'est la plus grosse de toutes les planètes !"), // 2 novembre
            new Ami("planete-mars", "Mars", "C'est la planète rouge !"), // 3 novembre
            new Ami("amis\\extraterrestre", "l'extraterrestre", "Il vient d'une autre planète, très, très loin ! Bip, bip !"), // 4 novembre
            new Ami("soucoupe", "la soucoupe volante", "Elle vole dans l'espace avec son petit pilote ! Bip, bip !"), // 5 novembre
            new Ami("robot-2", "le petit robot", "Il lève les bras pour dire bonjour ! Bip, bip !"), // 6 novembre
            new Ami("telescope", "le télescope", "Avec lui, on regarde les étoiles et les planètes !"), // 7 novembre
            new Ami("amis\\judoka", "le judoka", "Il salue, puis il fait une belle roulade sur le tapis !"), // 8 novembre
            new Ami("amis\\gymnaste", "la gymnaste", "Elle fait danser son ruban, et elle saute très haut !"), // 9 novembre
            new Ami("amis\\basketteur", "le basketteur", "Il saute très haut pour mettre le ballon dans le panier !"), // 10 novembre
            new Ami("figue", "la figue", "Elle est violette dehors, et toute rouge dedans !"), // 11 novembre
            new Ami("amis\\coiffeuse", "la coiffeuse", "Elle coupe les cheveux avec ses ciseaux ! Clic, clic !"), // 12 novembre
            new Ami("helicoptere", "l'hélicoptère", "Son hélice tourne très vite ! Flap, flap, flap !"), // 13 novembre
            new Ami("taxi", "le taxi", "Il emmène les gens où ils veulent, dans la ville !"), // 14 novembre
            new Ami("metro", "le tramway", "Il roule sur ses rails, au milieu de la ville ! Ding, ding !"), // 15 novembre
            new Ami("moto", "la moto", "Elle roule très vite, sur ses deux roues ! Vroum !"), // 16 novembre
            new Ami("voiture-de-course", "la voiture de course", "C'est la plus rapide ! Vrooom !"), // 17 novembre
            new Ami("camion-benne", "le camion-benne", "Il transporte du sable, et il le verse : braoum !"), // 18 novembre
            new Ami("bulldozer", "le bulldozer", "Il pousse la terre avec sa grande lame !"), // 19 novembre
            new Ami("skateboard", "le skateboard", "On monte dessus, et ça roule tout seul !"), // 20 novembre
            new Ami("amis\\mamie", "la mamie", "Elle fait de gros câlins, et elle raconte de belles histoires !"), // 21 novembre
            new Ami("amis\\papi", "le papi", "Il connaît plein d'histoires, et il fait de gros câlins !"), // 22 novembre
            new Ami("amis\\bebe", "le bébé", "Il fait areuh, areuh, et il dort beaucoup !"), // 23 novembre
            new Ami("maison", "la maison", "On y est bien au chaud, tous ensemble !"), // 24 novembre
            new Ami("brocoli", "le brocoli", "On dirait un petit arbre tout vert !"), // 25 novembre
            new Ami("poivron", "le poivron", "Il est rouge, tout brillant, et il croque !"), // 26 novembre
            new Ami("pomme-de-terre", "la pomme de terre", "Avec elle, on fait des frites et de la purée !"), // 27 novembre
            new Ami("oignon", "l'oignon", "Attention, il fait pleurer quand on le coupe !"), // 28 novembre
            new Ami("kiwi", "le kiwi", "Il est vert, avec des petits grains noirs !"), // 29 novembre
            new Ami("orange", "l'orange", "Elle est pleine de jus et de vitamines !"), // 30 novembre
            new Ami("lutin", "le lutin", "Il aide le Père Noël à fabriquer les jouets !"), // 1er décembre
            new Ami("amis\\sapin", "le sapin de Noël", "Il brille, avec ses boules et sa belle étoile !"), // 2 décembre
            new Ami("amis\\boule-de-noel", "la boule de Noël", "Elle brille dans le sapin !"), // 3 décembre
            new Ami("amis\\sucre-d-orge", "le sucre d'orge", "C'est un bonbon de Noël, rouge et blanc !"), // 4 décembre
            new Ami("cookie", "le cookie", "Il est plein de pépites de chocolat !"), // 5 décembre
            new Ami("amis\\pain-d-epices", "le bonhomme de pain d'épices", "C'est un petit biscuit qui sent très bon ! Miam !"), // 6 décembre
            new Ami("amis\\casse-noisette", "le casse-noisette", "C'est un petit soldat en bois ! Il casse les noisettes : crac !"), // 7 décembre
            new Ami("etoile", "l'étoile", "Elle brille dans la nuit !"), // 8 décembre
            new Ami("renne", "le renne", "Il tire le traîneau du Père Noël !"), // 9 décembre
            new Ami("amis\\chaussette-de-noel", "la chaussette de Noël", "Elle est pleine de petites surprises !"), // 10 décembre
            new Ami("amis\\rouge-gorge", "le rouge-gorge", "Avec son ventre tout rouge, il chante même en hiver ! Tsip, tsip !"), // 11 décembre
            new Ami("amis\\lettre-au-pere-noel", "la lettre au Père Noël", "Dedans, il y a la liste des cadeaux ! Vite, à la poste !"), // 12 décembre
            new Ami("amis\\couronne-de-noel", "la couronne de Noël", "On l'accroche sur la porte, pour dire : bienvenue !"), // 13 décembre
            new Ami("amis\\mere-noel", "la Mère Noël", "Elle prépare de bons biscuits pour le Père Noël et pour les lutins !"), // 14 décembre
            new Ami("poupee", "la poupée", "Elle adore qu'on la coiffe et qu'on lui fasse des câlins !"), // 15 décembre
            new Ami("ours-peluche", "l'ours en peluche", "C'est le doudou des gros câlins !"), // 16 décembre
            new Ami("cheval-a-bascule", "le cheval à bascule", "Il se balance : hue, dada !"), // 17 décembre
            new Ami("toupie", "la toupie", "Elle tourne, elle tourne, très vite !"), // 18 décembre
            new Ami("yoyo", "le yoyo", "Il descend, il remonte, il descend, il remonte !"), // 19 décembre
            new Ami("amis\\poupee-russe", "la poupée russe", "Elle cache une poupée plus petite dans son ventre... et encore une autre !"), // 20 décembre
            new Ami("flocon", "le flocon de neige", "Il tombe du ciel tout doucement, quand il fait très froid ! C'est l'hiver !"), // 21 décembre
            new Ami("amis\\tirelire", "la tirelire", "On glisse des pièces dans son dos ! Gling !"), // 22 décembre
            new Ami("amis\\buche-de-noel", "la bûche de Noël", "C'est le bon gâteau du repas de Noël ! Miam !"), // 23 décembre
            new Ami("amis\\traineau", "le traîneau", "Cette nuit, il emporte le Père Noël et tous les cadeaux !"), // 24 décembre
            new Ami("amis\\pere-noel", "le Père Noël", "Ho, ho, ho ! Il a apporté des cadeaux à tous les enfants ! Joyeux Noël !"), // 25 décembre
            new Ami("cadeau", "le cadeau", "Qu'est-ce qui se cachait dedans ? Surprise !"), // 26 décembre
            new Ami("amis\\manege", "le manège", "Il tourne, il tourne, avec son petit cheval !"), // 27 décembre
            new Ami("puzzle", "le puzzle", "On assemble les pièces pour faire une image !"), // 28 décembre
            new Ami("cubes", "les cubes", "On les empile pour faire une grande tour !"), // 29 décembre
            new Ami("tambourin", "le tambourin", "On le secoue pour faire la fête : gling, gling !"), // 30 décembre
            new Ami("ballon", "le ballon", "C'est la fête ! Demain, une nouvelle année commence !"), // 31 décembre
        };

        /// <summary>Ceux de Pâques, dont la date change chaque année : le dimanche, puis le lundi.</summary>
        private static readonly Ami DePaques = new Ami("amis\\lapin-de-paques", "le lapin de Pâques", "Il cache des œufs en chocolat dans le jardin ! Joyeuses Pâques !");
        private static readonly Ami DuLundiDePaques = new Ami("amis\\oeuf-de-paques", "l'œuf de Pâques", "Il est en chocolat, et il se cache dans le jardin ! Cherche bien !");

        /// <summary>L'ami de ce jour-là (le même toute la journée, un autre le lendemain, le même l'année suivante).</summary>
        public static Ami DuJour(DateTime d)
        {
            var paques = Paques(d.Year);
            if (d.Date == paques) return DePaques;
            if (d.Date == paques.AddDays(1)) return DuLundiDePaques;
            return Tous[new DateTime(2024, d.Month, d.Day).DayOfYear - 1]; // 2024 : une année de 366 jours
        }

        /// <summary>Le dimanche de Pâques de cette année-là (calcul de Meeus).</summary>
        public static DateTime Paques(int annee)
        {
            int a = annee % 19, b = annee / 100, c = annee % 100, d = b / 4, e = b % 4, f = (b + 8) / 25, g = (b - f + 1) / 3;
            int h = (19 * a + b - d - g + 15) % 30, i = c / 4, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451;
            return new DateTime(annee, (h + l - 7 * m + 114) / 31, (h + l - 7 * m + 114) % 31 + 1);
        }
    }
}

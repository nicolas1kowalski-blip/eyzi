// FICHIER FABRIQUÉ par desktop/amis/fabrique-calendrier.js à partir de desktop/amis/catalogue.js.
// Ne pas le modifier à la main : changer le catalogue, puis relancer la fabrique.
using System;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// L'AMI DU JOUR : chaque jour de l'année, l'accueil présente un ami différent (son image, son nom avec l'article, et sa
    /// petite phrase, dite à voix haute quand on le regarde). 366 jours, plus ceux de Pâques. Rien que du vivant : des
    /// animaux, des gens (métiers, artistes, sportifs, famille) et des personnages d'histoires et de fêtes, jamais un objet.
    /// Ils suivent l'année : le roi le jour de la galette, Cupidon le 14 février, l'hirondelle au printemps, l'artificière
    /// le 14 juillet, la sorcière à Halloween, le Père Noël le 25 décembre…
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
            new Ami("amis\\coq", "le coq", "Cocorico ! Il réveille tout le monde pour fêter la nouvelle année ! Bonne année !"), // 1er janvier
            new Ami("mouette", "la mouette", "Elle vole au-dessus de la mer !"), // 2 janvier (en visite, en attendant « horloger »)
            new Ami("pingouin", "le pingouin", "Il glisse sur la glace, sur le ventre ! Youpi !"), // 3 janvier
            new Ami("crabe", "le crabe", "Il marche de côté, avec ses deux pinces ! Clac, clac !"), // 4 janvier (en visite, en attendant « bebe-manchot »)
            new Ami("amis\\reine", "la reine", "Elle porte une belle couronne, et elle vit dans un château !"), // 5 janvier
            new Ami("amis\\roi", "le roi", "Il porte une couronne en or ! Aujourd'hui, c'est le jour de la galette des rois !"), // 6 janvier
            new Ami("amis\\ours-polaire", "l'ours polaire", "Il vit sur la banquise, et il n'a jamais froid !"), // 7 janvier
            new Ami("etoile-de-mer", "l'étoile de mer", "Elle a cinq bras, et elle vit au fond de la mer !"), // 8 janvier (en visite, en attendant « renard-polaire »)
            new Ami("amis\\marin", "le marin", "Il navigue sur la mer avec son bateau ! Ohé, ohé !"), // 9 janvier (en visite, en attendant « harfang »)
            new Ami("phoque", "le phoque", "Il nage très vite, et il se repose sur les rochers !"), // 10 janvier
            new Ami("amis\\morse", "le morse", "Il a deux longues dents et de grosses moustaches !"), // 11 janvier
            new Ami("amis\\astronaute", "l'astronaute", "Dans sa fusée, direction les étoiles ! Trois, deux, un, décollage !"), // 12 janvier (en visite, en attendant « beluga »)
            new Ami("amis\\extraterrestre", "l'extraterrestre", "Il vient d'une autre planète, très, très loin ! Bip, bip !"), // 13 janvier (en visite, en attendant « orque »)
            new Ami("amis\\narval", "le narval", "C'est la licorne de la mer, avec sa longue corne !"), // 14 janvier
            new Ami("amis\\skieur", "le skieur", "Il glisse sur la neige ! Tout schuss !"), // 15 janvier
            new Ami("amis\\patineuse", "la patineuse", "Elle glisse et elle tourne sur la glace !"), // 16 janvier
            new Ami("dauphin", "le dauphin", "Il saute hors de l'eau, et il sourit tout le temps !"), // 17 janvier (en visite, en attendant « hockeyeur »)
            new Ami("otarie", "l'otarie", "Elle adore glisser dans l'eau et jouer au ballon !"), // 18 janvier (en visite, en attendant « husky »)
            new Ami("pieuvre", "la pieuvre", "Elle a huit bras, pour faire plein de câlins !"), // 19 janvier (en visite, en attendant « saint-bernard »)
            new Ami("amis\\yeti", "le yéti", "Il vit tout en haut de la montagne, dans la neige ! Il est tout poilu !"), // 20 janvier
            new Ami("amis\\corbeau", "le corbeau", "Il est tout noir, et il tient un fromage dans son bec ! Croa, croa !"), // 21 janvier (en visite, en attendant « hermine »)
            new Ami("meduse", "la méduse", "Elle flotte dans la mer, comme un petit parapluie !"), // 22 janvier (en visite, en attendant « lynx »)
            new Ami("amis\\loup", "le loup", "La nuit, il chante à la lune ! Aouh !"), // 23 janvier
            new Ami("tigre", "le tigre", "Il est rayé, et il court très vite !"), // 24 janvier (en visite, en attendant « louveteau »)
            new Ami("requin", "le requin", "Il a plein de dents, mais celui-ci est très gentil !"), // 25 janvier (en visite, en attendant « elan »)
            new Ami("amis\\hippocampe", "l'hippocampe", "C'est le petit cheval de la mer !"), // 26 janvier (en visite, en attendant « bison »)
            new Ami("amis\\sirene", "la sirène", "Elle a une queue de poisson, et elle nage au fond de la mer !"), // 27 janvier (en visite, en attendant « yack »)
            new Ami("amis\\mammouth", "le mammouth", "Il vivait il y a très, très longtemps, avec ses longs poils !"), // 28 janvier
            new Ami("hibou", "le hibou", "Il ouvre ses grands yeux la nuit ! Hou, hou !"), // 29 janvier
            new Ami("amis\\marchand-de-sable", "le marchand de sable", "Chut... Il passe le soir, pour aider les enfants à s'endormir !"), // 30 janvier
            new Ami("amis\\pecheur", "le pêcheur", "Il attend que le poisson morde... Ça y est, ça mord !"), // 31 janvier (en visite, en attendant « loir »)
            new Ami("amis\\randonneuse", "la randonneuse", "Elle marche dans la montagne avec son sac à dos !"), // 1er février (en visite, en attendant « marmotte »)
            new Ami("amis\\photographe", "le photographe", "Clic, clac ! Il prend de belles photos ! Souriez !"), // 2 février (en visite, en attendant « crepiere »)
            new Ami("amis\\exploratrice", "l'exploratrice", "Elle part à l'aventure, tout au bout du monde !"), // 3 février (en visite, en attendant « monsieur-loyal »)
            new Ami("amis\\clown", "le clown", "Il a un gros nez rouge, et il fait rire tout le monde !"), // 4 février
            new Ami("amis\\jongleuse", "la jongleuse", "Elle lance ses balles en l'air, sans les faire tomber !"), // 5 février
            new Ami("amis\\acrobate", "l'acrobate", "La tête en bas, les pieds en l'air ! Bravo !"), // 6 février
            new Ami("chameau", "le chameau", "Il traverse le désert sans avoir soif !"), // 7 février (en visite, en attendant « funambule »)
            new Ami("amis\\cow-boy", "le cow-boy", "Il galope avec son grand chapeau ! Au galop !"), // 8 février (en visite, en attendant « trapeziste »)
            new Ami("amis\\magicienne", "la magicienne", "Abracadabra ! Elle fait de la magie avec sa baguette !"), // 9 février
            new Ami("amis\\arlequin", "Arlequin", "Son costume a toutes les couleurs ! C'est carnaval !"), // 10 février
            new Ami("amis\\pierrot", "Pierrot", "Il est tout blanc, et il rêve en regardant la lune !"), // 11 février
            new Ami("amis\\guignol", "Guignol", "C'est une marionnette très rigolote ! Les enfants l'appellent : Guignol, Guignol !"), // 12 février
            new Ami("amis\\lama", "le lama", "Il a un long cou et une laine toute douce !"), // 13 février (en visite, en attendant « marionnettiste »)
            new Ami("amis\\cupidon", "Cupidon", "Avec son arc, il envoie des cœurs ! Aujourd'hui, on fait des bisous à ceux qu'on aime !"), // 14 février
            new Ami("amis\\flamant-rose", "le flamant rose", "Il dort debout, sur une seule patte !"), // 15 février (en visite, en attendant « inseparables »)
            new Ami("amis\\cygne", "le cygne", "Il glisse sur l'eau, tout blanc et tout gracieux !"), // 16 février
            new Ami("princesse", "la princesse", "Elle vit dans un grand château, et elle adore danser !"), // 17 février
            new Ami("amis\\paon", "le paon", "Il ouvre sa queue comme un grand éventail !"), // 18 février (en visite, en attendant « prince »)
            new Ami("chevalier", "le chevalier", "Avec son épée et son bouclier, il protège le château !"), // 19 février
            new Ami("dragon-foret", "le dragon", "Il crache du feu, mais il est très gentil !"), // 20 février
            new Ami("fee-foret", "la petite fée", "D'un coup de baguette, elle fait apparaître plein d'étincelles !"), // 21 février
            new Ami("licorne-foret", "la licorne", "Elle a une corne magique et une crinière arc-en-ciel !"), // 22 février
            new Ami("magicien", "le magicien", "Abracadabra ! Il fait de la magie avec sa baguette !"), // 23 février
            new Ami("amis\\cendrillon", "Cendrillon", "Elle va au bal avec sa belle robe et sa pantoufle de verre !"), // 24 février
            new Ami("perroquet", "le perroquet", "Il répète tout ce qu'on dit ! Coco !"), // 25 février (en visite, en attendant « belle-au-bois-dormant »)
            new Ami("amis\\maitresse", "la maîtresse", "Elle apprend plein de choses aux enfants, à l'école !"), // 26 février (en visite, en attendant « raiponce »)
            new Ami("amis\\chat-botte", "le Chat botté", "Il porte de grandes bottes et un chapeau à plume ! Miaou !"), // 27 février
            new Ami("amis\\chaperon-rouge", "le Petit Chaperon rouge", "Elle porte une galette à sa grand-mère, dans son petit panier !"), // 28 février
            new Ami("grenouille", "la grenouille", "Aujourd'hui, c'est un jour très rare : il ne revient que tous les quatre ans ! Hop, elle saute par-dessus ! Coâ, coâ !"), // 29 février
            new Ami("amis\\super-heroine", "la super-héroïne", "Avec sa cape, elle vole au secours de tout le monde !"), // 1er mars
            new Ami("amis\\super-heros", "le super-héros", "Il est très fort, et il vole avec sa cape ! Zoum !"), // 2 mars
            new Ami("amis\\ninja", "le ninja", "Il se déplace sans faire de bruit... Chut !"), // 3 mars
            new Ami("amis\\robin-des-bois", "Robin des Bois", "Il vit dans la forêt, et il tire à l'arc mieux que personne !"), // 4 mars
            new Ami("amis\\mousquetaire", "le mousquetaire", "Avec son épée et son grand chapeau à plume ! Un pour tous, tous pour un !"), // 5 mars
            new Ami("amis\\viking", "le Viking", "Il traverse la mer sur son grand bateau, avec son casque à cornes !"), // 6 mars
            new Ami("amis\\genie", "le génie", "Il sort de sa lampe magique pour réaliser des vœux !"), // 7 mars
            new Ami("amis\\pilote", "la pilote", "Elle conduit un avion, tout là-haut dans le ciel !"), // 8 mars
            new Ami("amis\\scientifique", "la scientifique", "Elle fait des expériences avec ses potions ! Pschitt !"), // 9 mars
            new Ami("amis\\macon", "le maçon", "Il construit des maisons, brique après brique !"), // 10 mars (en visite, en attendant « informaticienne »)
            new Ami("amis\\inventeur", "l'inventeur", "Il a plein d'idées, et il fabrique de drôles de machines !"), // 11 mars
            new Ami("amis\\mecanicienne", "la mécanicienne", "Elle répare les voitures avec ses outils !"), // 12 mars (en visite, en attendant « archeologue »)
            new Ami("amis\\conducteur-de-train", "le conducteur de train", "Il conduit la locomotive ! Tchou, tchou !"), // 13 mars (en visite, en attendant « pharaon »)
            new Ami("amis\\taupe", "la taupe", "Elle creuse de longs tunnels sous la terre !"), // 14 mars
            new Ami("amis\\coiffeuse", "la coiffeuse", "Elle coupe les cheveux avec ses ciseaux ! Clic, clic !"), // 15 mars (en visite, en attendant « ver-de-terre »)
            new Ami("escargot", "l'escargot", "Il porte sa maison sur son dos, et il va tout doucement !"), // 16 mars
            new Ami("amis\\farfadet", "le farfadet", "Ce petit lutin d'Irlande porte bonheur, avec son trèfle à quatre feuilles !"), // 17 mars
            new Ami("amis\\jardinier", "le jardinier", "Il plante des graines, et il arrose les fleurs !"), // 18 mars
            new Ami("amis\\coucou", "le coucou", "Il chante son nom dans la forêt ! Coucou, coucou !"), // 19 mars
            new Ami("amis\\hirondelle", "l'hirondelle", "Elle revient avec les beaux jours ! C'est le printemps !"), // 20 mars
            new Ami("amis\\mesange", "la mésange", "Elle est bleue et jaune, et elle adore les graines !"), // 21 mars
            new Ami("amis\\moineau", "le moineau", "Il sautille dans le jardin, et il picore des miettes de pain !"), // 22 mars
            new Ami("amis\\merle", "le merle", "Il est tout noir, avec un bec orange, et il siffle très bien !"), // 23 mars
            new Ami("amis\\pie", "la pie", "Elle est noire et blanche, et elle adore tout ce qui brille !"), // 24 mars
            new Ami("amis\\pic-vert", "le pic vert", "Toc, toc, toc ! Il tape sur le tronc de l'arbre avec son bec !"), // 25 mars
            new Ami("amis\\cigogne", "la cigogne", "Elle fait son nid tout en haut des toits !"), // 26 mars
            new Ami("herisson", "le hérisson", "Il se roule en boule, tout piquant !"), // 27 mars
            new Ami("coccinelle", "la coccinelle", "Elle a des petits points noirs sur le dos !"), // 28 mars
            new Ami("chenille", "la chenille", "Un jour, elle deviendra un beau papillon !"), // 29 mars
            new Ami("papillon", "le papillon", "Il vole de fleur en fleur, tout léger !"), // 30 mars
            new Ami("amis\\footballeuse", "la footballeuse", "Elle tire dans le ballon... et but !"), // 31 mars (en visite, en attendant « bourdon »)
            new Ami("cerf", "le cerf", "Il porte de grands bois sur la tête !"), // 1er avril (en visite, en attendant « poisson-clown »)
            new Ami("faon", "le faon", "C'est le bébé de la biche !"), // 2 avril (en visite, en attendant « libraire »)
            new Ami("poule", "la poule", "Elle pond des œufs ! Cot, cot, cot !"), // 3 avril
            new Ami("poussin", "le poussin", "Il est tout jaune et tout doux ! Piou, piou !"), // 4 avril
            new Ami("renard", "le renard", "Il est roux et très malin !"), // 5 avril (en visite, en attendant « petite-poule-rousse »)
            new Ami("amis\\fermiere", "la fermière", "Elle s'occupe de tous les animaux de la ferme !"), // 6 avril
            new Ami("vache", "la vache", "Elle donne du lait ! Meuh !"), // 7 avril
            new Ami("amis\\veau", "le veau", "C'est le bébé de la vache ! Il boit du lait !"), // 8 avril
            new Ami("amis\\taureau", "le taureau", "Il est très fort, avec ses deux grandes cornes !"), // 9 avril
            new Ami("cochon", "le cochon", "Il adore se rouler dans la boue ! Groin, groin !"), // 10 avril
            new Ami("mouton", "le mouton", "Il a une laine toute douce ! Bê, bê !"), // 11 avril
            new Ami("amis\\agneau", "l'agneau", "C'est le bébé du mouton ! Il gambade dans le pré !"), // 12 avril
            new Ami("amis\\berger", "le berger", "Il garde les moutons dans la montagne !"), // 13 avril
            new Ami("chevre", "la chèvre", "Elle grimpe partout, même sur les rochers !"), // 14 avril
            new Ami("ane", "l'âne", "Il a de grandes oreilles, et il fait hi-han !"), // 15 avril
            new Ami("amis\\cheval", "le cheval", "Il galope dans le pré ! Tagada, tagada !"), // 16 avril
            new Ami("amis\\poney", "le poney", "C'est un petit cheval, avec une grosse frange ! Il adore les pommes !"), // 17 avril
            new Ami("amis\\oie", "l'oie", "Elle est toute blanche, avec un long cou, et elle garde la ferme !"), // 18 avril
            new Ami("amis\\dindon", "le dindon", "Il ouvre sa queue en éventail, et il fait glouglou !"), // 19 avril
            new Ami("canard-2", "le canard", "Il nage sur la mare ! Coin, coin !"), // 20 avril
            new Ami("canard", "le caneton", "C'est le bébé du canard ! Il est tout jaune ! Coin, coin !"), // 21 avril
            new Ami("amis\\araignee", "l'araignée", "Elle tisse une belle toile avec son fil !"), // 22 avril (en visite, en attendant « garde-forestiere »)
            new Ami("amis\\bibliothecaire", "le bibliothécaire", "Il range les livres, et il connaît plein d'histoires !"), // 23 avril
            new Ami("amis\\chauve-souris", "la chauve-souris", "Elle dort la tête en bas, et elle vole la nuit !"), // 24 avril (en visite, en attendant « vilain-petit-canard »)
            new Ami("amis\\libellule", "la libellule", "Elle vole au-dessus de l'eau, avec ses ailes toutes fines !"), // 25 avril
            new Ami("lapin-2", "le lapin gris", "Il remue son petit nez, et il fait des bonds dans l'herbe !"), // 26 avril (en visite, en attendant « heron »)
            new Ami("amis\\mamie", "la mamie", "Elle fait de gros câlins, et elle raconte de belles histoires !"), // 27 avril (en visite, en attendant « martin-pecheur »)
            new Ami("amis\\papi", "le papi", "Il connaît plein d'histoires, et il fait de gros câlins !"), // 28 avril (en visite, en attendant « rainette »)
            new Ami("amis\\danseuse", "la danseuse", "Elle tourne, elle tourne, sur la pointe des pieds !"), // 29 avril
            new Ami("amis\\bebe", "le bébé", "Il fait areuh, areuh, et il dort beaucoup !"), // 30 avril (en visite, en attendant « danseur »)
            new Ami("amis\\petit-poucet", "le Petit Poucet", "Il sème des petits cailloux blancs pour retrouver son chemin !"), // 1er mai (en visite, en attendant « fleuriste »)
            new Ami("fee-verte", "la fée de la forêt", "Elle prend soin des fleurs et des arbres !"), // 2 mai
            new Ami("amis\\gnome", "le gnome", "Il est tout petit, sous son grand bonnet rouge ! Il vit près des champignons !"), // 3 mai
            new Ami("amis\\pompier", "le pompier", "Il éteint le feu avec sa grande lance à eau ! Pin-pon, pin-pon !"), // 4 mai
            new Ami("amis\\boucle-d-or", "Boucle d'or", "Elle a goûté la soupe des trois ours ! Miam, celle-ci est parfaite !"), // 5 mai (en visite, en attendant « ambulancier »)
            new Ami("amis\\docteure", "la docteure", "Elle écoute ton cœur, et elle te soigne quand tu es malade !"), // 6 mai
            new Ami("amis\\troll", "le troll", "Il vit dans la montagne ! Il a un gros nez, et il adore les fleurs !"), // 7 mai (en visite, en attendant « pharmacienne »)
            new Ami("amis\\dentiste", "le dentiste", "Il regarde si tes dents sont bien propres ! Ouvre grand la bouche !"), // 8 mai
            new Ami("amis\\petite-souris", "la petite souris", "Quand une dent tombe, elle passe pendant la nuit, et elle laisse une petite pièce !"), // 9 mai (en visite, en attendant « opticien »)
            new Ami("amis\\pantin", "le pantin", "C'est un petit bonhomme en bois, qui bouge les bras et les jambes !"), // 10 mai (en visite, en attendant « kine »)
            new Ami("amis\\judoka", "le judoka", "Il salue, puis il fait une belle roulade sur le tapis !"), // 11 mai (en visite, en attendant « orthophoniste »)
            new Ami("amis\\infirmier", "l'infirmier", "Il met un pansement sur les bobos, tout doucement !"), // 12 mai
            new Ami("amis\\veterinaire", "la vétérinaire", "Elle soigne les animaux, avec beaucoup de douceur !"), // 13 mai
            new Ami("chien", "le chien", "Il remue la queue quand il est content ! Ouaf !"), // 14 mai
            new Ami("amis\\chiot", "le chiot", "C'est le bébé du chien ! Il adore jouer, et ronger son os !"), // 15 mai
            new Ami("chat", "le chat", "Il ronronne quand on le caresse ! Miaou !"), // 16 mai
            new Ami("amis\\chaton", "le chaton", "C'est le bébé du chat ! Il joue avec sa pelote de laine !"), // 17 mai
            new Ami("amis\\hamster", "le hamster", "Il cache des graines dans ses grosses joues !"), // 18 mai
            new Ami("amis\\cochon-d-inde", "le cochon d'Inde", "Il grignote de la salade, et il pousse de petits cris tout doux !"), // 19 mai
            new Ami("abeille-2", "l'abeille", "Elle butine les fleurs, et elle fabrique du bon miel !"), // 20 mai
            new Ami("amis\\apicultrice", "l'apicultrice", "Elle s'occupe des abeilles et elle récolte le miel !"), // 21 mai
            new Ami("lapin", "le lapin", "Il a de grandes oreilles, et il adore les carottes !"), // 22 mai
            new Ami("tortue", "la tortue", "Elle a une grosse carapace, et elle vit très, très longtemps !"), // 23 mai
            new Ami("amis\\perruche", "la perruche", "Elle est verte et jaune, et elle bavarde toute la journée !"), // 24 mai
            new Ami("amis\\canari", "le canari", "Il est tout jaune, et il chante très bien !"), // 25 mai
            new Ami("souris", "la souris", "Elle est toute petite, et elle adore le fromage !"), // 26 mai
            new Ami("amis\\boulanger", "le boulanger", "Il se lève très tôt pour faire du bon pain tout chaud !"), // 27 mai
            new Ami("amis\\patissiere", "la pâtissière", "Elle prépare de bons gâteaux ! Miam !"), // 28 mai
            new Ami("amis\\serpent", "le serpent", "Il rampe sans faire de bruit, en zigzag !"), // 29 mai (en visite, en attendant « joueuse-de-tennis »)
            new Ami("amis\\cameleon", "le caméléon", "Il change de couleur, et il attrape les mouches avec sa langue !"), // 30 mai (en visite, en attendant « chocolatier »)
            new Ami("amis\\toucan", "le toucan", "Il a un très gros bec de toutes les couleurs !"), // 31 mai (en visite, en attendant « cuisiniere »)
            new Ami("lion", "le lion", "C'est le roi des animaux ! Il rugit très fort !"), // 1er juin
            new Ami("amis\\chien-guide", "le chien guide", "Il guide les personnes qui ne voient pas, et il les aide à traverser !"), // 2 juin (en visite, en attendant « lionne »)
            new Ami("ours", "l'ours", "Il adore le miel, et il dort tout l'hiver !"), // 3 juin (en visite, en attendant « lionceau »)
            new Ami("girafe", "la girafe", "Elle a un cou très, très long, pour manger les feuilles tout en haut !"), // 4 juin
            new Ami("elephant", "l'éléphant", "Il arrose tout le monde avec sa trompe ! Pschitt !"), // 5 juin
            new Ami("poisson-2", "le poisson orange", "Il nage dans l'eau claire, en remuant la queue !"), // 6 juin (en visite, en attendant « elephanteau »)
            new Ami("zebre", "le zèbre", "Il a des rayures noires et blanches, comme un pyjama !"), // 7 juin
            new Ami("baleine", "la baleine", "C'est le plus gros animal du monde ! Elle chante sous l'eau !"), // 8 juin
            new Ami("hippopotame", "l'hippopotame", "Il adore se baigner toute la journée !"), // 9 juin
            new Ami("amis\\rhinoceros", "le rhinocéros", "Il a une grande corne sur le nez !"), // 10 juin
            new Ami("fee-bleue", "la fée bleue", "Elle vole avec ses petites ailes, et elle sème des étoiles !"), // 11 juin (en visite, en attendant « guepard »)
            new Ami("amis\\pegase", "Pégase", "C'est un cheval qui a des ailes ! Il galope dans le ciel, parmi les étoiles !"), // 12 juin (en visite, en attendant « gazelle »)
            new Ami("amis\\phenix", "le phénix", "C'est l'oiseau de feu ! Ses plumes brillent comme des flammes !"), // 13 juin (en visite, en attendant « suricate »)
            new Ami("dragon-rouge", "le dragon rouge", "Il garde un trésor au fond de sa grotte !"), // 14 juin (en visite, en attendant « phacochere »)
            new Ami("crocodile", "le crocodile", "Il a plein de dents, et il sourit dans l'eau !"), // 15 juin
            new Ami("crapaud", "le prince grenouille", "Il porte une petite couronne ! Coâ, coâ !"), // 16 juin (en visite, en attendant « autruche »)
            new Ami("singe", "le singe", "Il fait des galipettes dans les arbres !"), // 17 juin
            new Ami("amis\\teckel", "le teckel", "Il a un corps très long et des pattes toutes courtes ! Quel drôle de chien !"), // 18 juin (en visite, en attendant « chimpanze »)
            new Ami("amis\\gorille", "le gorille", "Il est très fort, et il adore les bananes !"), // 19 juin
            new Ami("amis\\chef-d-orchestre", "le chef d'orchestre", "Avec sa baguette, il fait jouer tous les musiciens ensemble !"), // 20 juin
            new Ami("amis\\guitariste", "le guitariste", "Gling, gling ! Sa guitare joue une jolie chanson ! C'est la fête de la musique !"), // 21 juin
            new Ami("amis\\chanteuse", "la chanteuse", "Elle chante dans son micro ! La, la, la !"), // 22 juin
            new Ami("pingouin", "le pingouin", "Il glisse sur la glace, sur le ventre ! Youpi !"), // 23 juin (en visite, en attendant « pianiste »)
            new Ami("amis\\reine", "la reine", "Elle porte une belle couronne, et elle vit dans un château !"), // 24 juin (en visite, en attendant « violoniste »)
            new Ami("amis\\ours-polaire", "l'ours polaire", "Il vit sur la banquise, et il n'a jamais froid !"), // 25 juin (en visite, en attendant « trompettiste »)
            new Ami("phoque", "le phoque", "Il nage très vite, et il se repose sur les rochers !"), // 26 juin (en visite, en attendant « saxophoniste »)
            new Ami("amis\\morse", "le morse", "Il a deux longues dents et de grosses moustaches !"), // 27 juin (en visite, en attendant « flutiste »)
            new Ami("amis\\narval", "le narval", "C'est la licorne de la mer, avec sa longue corne !"), // 28 juin (en visite, en attendant « batteur »)
            new Ami("amis\\yeti", "le yéti", "Il vit tout en haut de la montagne, dans la neige ! Il est tout poilu !"), // 29 juin (en visite, en attendant « danseuse-de-hip-hop »)
            new Ami("amis\\loup", "le loup", "La nuit, il chante à la lune ! Aouh !"), // 30 juin (en visite, en attendant « danseuse-de-flamenco »)
            new Ami("amis\\capitaine", "la capitaine", "C'est elle qui commande le grand bateau ! Larguez les amarres !"), // 1er juillet
            new Ami("amis\\marin", "le marin", "Il navigue sur la mer avec son bateau ! Ohé, ohé !"), // 2 juillet
            new Ami("mouette", "la mouette", "Elle vole au-dessus de la mer !"), // 3 juillet
            new Ami("amis\\fourmi", "la fourmi", "Elle est toute petite, mais elle porte des choses très lourdes !"), // 4 juillet (en visite, en attendant « pelican »)
            new Ami("amis\\mammouth", "le mammouth", "Il vivait il y a très, très longtemps, avec ses longs poils !"), // 5 juillet (en visite, en attendant « macareux »)
            new Ami("crabe", "le crabe", "Il marche de côté, avec ses deux pinces ! Clac, clac !"), // 6 juillet
            new Ami("hibou", "le hibou", "Il ouvre ses grands yeux la nuit ! Hou, hou !"), // 7 juillet (en visite, en attendant « bernard-l-ermite »)
            new Ami("etoile-de-mer", "l'étoile de mer", "Elle a cinq bras, et elle vit au fond de la mer !"), // 8 juillet
            new Ami("amis\\marchand-de-sable", "le marchand de sable", "Chut... Il passe le soir, pour aider les enfants à s'endormir !"), // 9 juillet (en visite, en attendant « oursin »)
            new Ami("amis\\clown", "le clown", "Il a un gros nez rouge, et il fait rire tout le monde !"), // 10 juillet (en visite, en attendant « crevette »)
            new Ami("amis\\jongleuse", "la jongleuse", "Elle lance ses balles en l'air, sans les faire tomber !"), // 11 juillet (en visite, en attendant « homard »)
            new Ami("amis\\acrobate", "l'acrobate", "La tête en bas, les pieds en l'air ! Bravo !"), // 12 juillet (en visite, en attendant « cycliste »)
            new Ami("amis\\magicienne", "la magicienne", "Abracadabra ! Elle fait de la magie avec sa baguette !"), // 13 juillet (en visite, en attendant « accordeoniste »)
            new Ami("amis\\artificiere", "l'artificière", "C'est elle qui tire le feu d'artifice ! Boum ! Oh, la belle bleue !"), // 14 juillet
            new Ami("amis\\nageur", "le nageur", "Il met son bonnet, ses lunettes, et plouf, dans la piscine !"), // 15 juillet
            new Ami("amis\\pierrot", "Pierrot", "Il est tout blanc, et il rêve en regardant la lune !"), // 16 juillet (en visite, en attendant « sauveteuse »)
            new Ami("amis\\surfeuse", "la surfeuse", "Elle glisse sur les vagues avec sa planche !"), // 17 juillet
            new Ami("amis\\marchande-de-glaces", "la marchande de glaces", "Vanille, fraise ou chocolat ? Elle fait de bonnes glaces !"), // 18 juillet
            new Ami("amis\\guignol", "Guignol", "C'est une marionnette très rigolote ! Les enfants l'appellent : Guignol, Guignol !"), // 19 juillet (en visite, en attendant « astronome »)
            new Ami("amis\\astronaute", "l'astronaute", "Dans sa fusée, direction les étoiles ! Trois, deux, un, décollage !"), // 20 juillet
            new Ami("amis\\extraterrestre", "l'extraterrestre", "Il vient d'une autre planète, très, très loin ! Bip, bip !"), // 21 juillet
            new Ami("dauphin", "le dauphin", "Il saute hors de l'eau, et il sourit tout le temps !"), // 22 juillet
            new Ami("otarie", "l'otarie", "Elle adore glisser dans l'eau et jouer au ballon !"), // 23 juillet
            new Ami("amis\\cygne", "le cygne", "Il glisse sur l'eau, tout blanc et tout gracieux !"), // 24 juillet (en visite, en attendant « tortue-de-mer »)
            new Ami("pieuvre", "la pieuvre", "Elle a huit bras, pour faire plein de câlins !"), // 25 juillet
            new Ami("princesse", "la princesse", "Elle vit dans un grand château, et elle adore danser !"), // 26 juillet (en visite, en attendant « calmar »)
            new Ami("meduse", "la méduse", "Elle flotte dans la mer, comme un petit parapluie !"), // 27 juillet
            new Ami("chevalier", "le chevalier", "Avec son épée et son bouclier, il protège le château !"), // 28 juillet (en visite, en attendant « raie »)
            new Ami("tigre", "le tigre", "Il est rayé, et il court très vite !"), // 29 juillet
            new Ami("dragon-foret", "le dragon", "Il crache du feu, mais il est très gentil !"), // 30 juillet (en visite, en attendant « poisson-volant »)
            new Ami("fee-foret", "la petite fée", "D'un coup de baguette, elle fait apparaître plein d'étincelles !"), // 31 juillet (en visite, en attendant « espadon »)
            new Ami("amis\\plongeuse", "la plongeuse", "Elle nage sous l'eau pour voir les poissons ! Blup, blup !"), // 1er août
            new Ami("requin", "le requin", "Il a plein de dents, mais celui-ci est très gentil !"), // 2 août
            new Ami("licorne-foret", "la licorne", "Elle a une corne magique et une crinière arc-en-ciel !"), // 3 août (en visite, en attendant « requin-marteau »)
            new Ami("magicien", "le magicien", "Abracadabra ! Il fait de la magie avec sa baguette !"), // 4 août (en visite, en attendant « cachalot »)
            new Ami("amis\\cendrillon", "Cendrillon", "Elle va au bal avec sa belle robe et sa pantoufle de verre !"), // 5 août (en visite, en attendant « poisson-globe »)
            new Ami("amis\\chat-botte", "le Chat botté", "Il porte de grandes bottes et un chapeau à plume ! Miaou !"), // 6 août (en visite, en attendant « poisson-lanterne »)
            new Ami("amis\\hippocampe", "l'hippocampe", "C'est le petit cheval de la mer !"), // 7 août
            new Ami("amis\\sirene", "la sirène", "Elle a une queue de poisson, et elle nage au fond de la mer !"), // 8 août
            new Ami("amis\\chaperon-rouge", "le Petit Chaperon rouge", "Elle porte une galette à sa grand-mère, dans son petit panier !"), // 9 août (en visite, en attendant « lamantin »)
            new Ami("amis\\pecheur", "le pêcheur", "Il attend que le poisson morde... Ça y est, ça mord !"), // 10 août
            new Ami("amis\\super-heroine", "la super-héroïne", "Avec sa cape, elle vole au secours de tout le monde !"), // 11 août (en visite, en attendant « kayakiste »)
            new Ami("amis\\super-heros", "le super-héros", "Il est très fort, et il vole avec sa cape ! Zoum !"), // 12 août (en visite, en attendant « campeuse »)
            new Ami("amis\\ninja", "le ninja", "Il se déplace sans faire de bruit... Chut !"), // 13 août (en visite, en attendant « luciole »)
            new Ami("amis\\robin-des-bois", "Robin des Bois", "Il vit dans la forêt, et il tire à l'arc mieux que personne !"), // 14 août (en visite, en attendant « cigale »)
            new Ami("amis\\mousquetaire", "le mousquetaire", "Avec son épée et son grand chapeau à plume ! Un pour tous, tous pour un !"), // 15 août (en visite, en attendant « sauterelle »)
            new Ami("amis\\randonneuse", "la randonneuse", "Elle marche dans la montagne avec son sac à dos !"), // 16 août
            new Ami("amis\\viking", "le Viking", "Il traverse la mer sur son grand bateau, avec son casque à cornes !"), // 17 août (en visite, en attendant « alpiniste »)
            new Ami("amis\\genie", "le génie", "Il sort de sa lampe magique pour réaliser des vœux !"), // 18 août (en visite, en attendant « bouquetin »)
            new Ami("amis\\photographe", "le photographe", "Clic, clac ! Il prend de belles photos ! Souriez !"), // 19 août
            new Ami("amis\\pilote", "la pilote", "Elle conduit un avion, tout là-haut dans le ciel !"), // 20 août (en visite, en attendant « aigle »)
            new Ami("amis\\scientifique", "la scientifique", "Elle fait des expériences avec ses potions ! Pschitt !"), // 21 août (en visite, en attendant « puma »)
            new Ami("amis\\exploratrice", "l'exploratrice", "Elle part à l'aventure, tout au bout du monde !"), // 22 août
            new Ami("dinosaure", "le dinosaure", "Il est grand et tout vert, et il est très gentil !"), // 23 août (en visite, en attendant « dromadaire »)
            new Ami("chameau", "le chameau", "Il traverse le désert sans avoir soif !"), // 24 août
            new Ami("amis\\inventeur", "l'inventeur", "Il a plein d'idées, et il fabrique de drôles de machines !"), // 25 août (en visite, en attendant « fennec »)
            new Ami("amis\\cow-boy", "le cow-boy", "Il galope avec son grand chapeau ! Au galop !"), // 26 août
            new Ami("amis\\lama", "le lama", "Il a un long cou et une laine toute douce !"), // 27 août
            new Ami("amis\\flamant-rose", "le flamant rose", "Il dort debout, sur une seule patte !"), // 28 août
            new Ami("amis\\paon", "le paon", "Il ouvre sa queue comme un grand éventail !"), // 29 août
            new Ami("amis\\taupe", "la taupe", "Elle creuse de longs tunnels sous la terre !"), // 30 août (en visite, en attendant « colibri »)
            new Ami("perroquet", "le perroquet", "Il répète tout ce qu'on dit ! Coco !"), // 31 août
            new Ami("escargot", "l'escargot", "Il porte sa maison sur son dos, et il va tout doucement !"), // 1er septembre (en visite, en attendant « ecoliere »)
            new Ami("amis\\jardinier", "le jardinier", "Il plante des graines, et il arrose les fleurs !"), // 2 septembre (en visite, en attendant « ecolier »)
            new Ami("amis\\maitresse", "la maîtresse", "Elle apprend plein de choses aux enfants, à l'école !"), // 3 septembre
            new Ami("amis\\coucou", "le coucou", "Il chante son nom dans la forêt ! Coucou, coucou !"), // 4 septembre (en visite, en attendant « conductrice-de-bus »)
            new Ami("amis\\policiere", "la policière", "Elle protège les gens, et elle aide à traverser la rue !"), // 5 septembre
            new Ami("amis\\factrice", "la factrice", "Elle apporte les lettres et les colis !"), // 6 septembre
            new Ami("amis\\mesange", "la mésange", "Elle est bleue et jaune, et elle adore les graines !"), // 7 septembre (en visite, en attendant « livreur »)
            new Ami("amis\\eboueur", "l'éboueur", "Il ramasse les poubelles, pour que la ville soit toute propre !"), // 8 septembre
            new Ami("amis\\macon", "le maçon", "Il construit des maisons, brique après brique !"), // 9 septembre
            new Ami("amis\\moineau", "le moineau", "Il sautille dans le jardin, et il picore des miettes de pain !"), // 10 septembre (en visite, en attendant « menuisiere »)
            new Ami("amis\\merle", "le merle", "Il est tout noir, avec un bec orange, et il siffle très bien !"), // 11 septembre (en visite, en attendant « plombier »)
            new Ami("amis\\pie", "la pie", "Elle est noire et blanche, et elle adore tout ce qui brille !"), // 12 septembre (en visite, en attendant « electricienne »)
            new Ami("amis\\mecanicienne", "la mécanicienne", "Elle répare les voitures avec ses outils !"), // 13 septembre
            new Ami("amis\\conducteur-de-train", "le conducteur de train", "Il conduit la locomotive ! Tchou, tchou !"), // 14 septembre
            new Ami("amis\\pic-vert", "le pic vert", "Toc, toc, toc ! Il tape sur le tronc de l'arbre avec son bec !"), // 15 septembre (en visite, en attendant « journaliste »)
            new Ami("amis\\coiffeuse", "la coiffeuse", "Elle coupe les cheveux avec ses ciseaux ! Clic, clic !"), // 16 septembre
            new Ami("amis\\cigogne", "la cigogne", "Elle fait son nid tout en haut des toits !"), // 17 septembre (en visite, en attendant « couturiere »)
            new Ami("herisson", "le hérisson", "Il se roule en boule, tout piquant !"), // 18 septembre (en visite, en attendant « cordonnier »)
            new Ami("amis\\pirate", "le pirate", "Il cherche un trésor sur son grand bateau ! À l'abordage !"), // 19 septembre
            new Ami("coccinelle", "la coccinelle", "Elle a des petits points noirs sur le dos !"), // 20 septembre (en visite, en attendant « vigneronne »)
            new Ami("amis\\colombe", "la colombe", "Toute blanche, avec son rameau d'olivier, elle apporte la paix !"), // 21 septembre
            new Ami("chenille", "la chenille", "Un jour, elle deviendra un beau papillon !"), // 22 septembre (en visite, en attendant « maraicher »)
            new Ami("ecureuil", "l'écureuil", "Il cache des noisettes pour l'hiver !"), // 23 septembre
            new Ami("papillon", "le papillon", "Il vole de fleur en fleur, tout léger !"), // 24 septembre (en visite, en attendant « fromagere »)
            new Ami("poule", "la poule", "Elle pond des œufs ! Cot, cot, cot !"), // 25 septembre (en visite, en attendant « pizzaiolo »)
            new Ami("poussin", "le poussin", "Il est tout jaune et tout doux ! Piou, piou !"), // 26 septembre (en visite, en attendant « serveur »)
            new Ami("amis\\pigeon", "le pigeon", "Il se promène dans la ville, et il roucoule ! Rou, rou !"), // 27 septembre
            new Ami("amis\\peintre", "la peintre", "Elle peint de beaux tableaux avec plein de couleurs !"), // 28 septembre
            new Ami("amis\\footballeuse", "la footballeuse", "Elle tire dans le ballon... et but !"), // 29 septembre
            new Ami("amis\\fermiere", "la fermière", "Elle s'occupe de tous les animaux de la ferme !"), // 30 septembre (en visite, en attendant « rugbyman »)
            new Ami("cerf", "le cerf", "Il porte de grands bois sur la tête !"), // 1er octobre
            new Ami("vache", "la vache", "Elle donne du lait ! Meuh !"), // 2 octobre (en visite, en attendant « biche »)
            new Ami("faon", "le faon", "C'est le bébé de la biche !"), // 3 octobre
            new Ami("amis\\veau", "le veau", "C'est le bébé de la vache ! Il boit du lait !"), // 4 octobre (en visite, en attendant « soigneuse »)
            new Ami("amis\\taureau", "le taureau", "Il est très fort, avec ses deux grandes cornes !"), // 5 octobre (en visite, en attendant « sanglier »)
            new Ami("cochon", "le cochon", "Il adore se rouler dans la boue ! Groin, groin !"), // 6 octobre (en visite, en attendant « marcassin »)
            new Ami("renard", "le renard", "Il est roux et très malin !"), // 7 octobre
            new Ami("mouton", "le mouton", "Il a une laine toute douce ! Bê, bê !"), // 8 octobre (en visite, en attendant « renardeau »)
            new Ami("blaireau", "le blaireau", "Il est noir et blanc, et il sort la nuit !"), // 9 octobre
            new Ami("amis\\raton-laveur", "le raton laveur", "Il a un masque sur les yeux, et il lave tout ce qu'il mange !"), // 10 octobre
            new Ami("castor", "le castor", "Il construit des barrages avec ses grandes dents !"), // 11 octobre
            new Ami("amis\\agneau", "l'agneau", "C'est le bébé du mouton ! Il gambade dans le pré !"), // 12 octobre (en visite, en attendant « loutre »)
            new Ami("amis\\berger", "le berger", "Il garde les moutons dans la montagne !"), // 13 octobre (en visite, en attendant « lievre »)
            new Ami("chouette", "la chouette", "Elle voit dans le noir avec ses grands yeux ! Hou, hou !"), // 14 octobre
            new Ami("amis\\epouvantail", "l'épouvantail", "Il garde le jardin, les bras grands ouverts !"), // 15 octobre
            new Ami("amis\\cheval", "le cheval", "Il galope dans le pré ! Tagada, tagada !"), // 16 octobre (en visite, en attendant « tyrannosaure »)
            new Ami("amis\\triceratops", "le tricératops", "C'est un dinosaure avec trois cornes !"), // 17 octobre
            new Ami("amis\\diplodocus", "le diplodocus", "C'est un dinosaure géant, avec un très, très long cou !"), // 18 octobre
            new Ami("amis\\dindon", "le dindon", "Il ouvre sa queue en éventail, et il fait glouglou !"), // 19 octobre (en visite, en attendant « stegosaure »)
            new Ami("canard-2", "le canard", "Il nage sur la mare ! Coin, coin !"), // 20 octobre (en visite, en attendant « pterodactyle »)
            new Ami("canard", "le caneton", "C'est le bébé du canard ! Il est tout jaune ! Coin, coin !"), // 21 octobre (en visite, en attendant « velociraptor »)
            new Ami("amis\\bibliothecaire", "le bibliothécaire", "Il range les livres, et il connaît plein d'histoires !"), // 22 octobre (en visite, en attendant « bebe-dinosaure »)
            new Ami("amis\\araignee", "l'araignée", "Elle tisse une belle toile avec son fil !"), // 23 octobre
            new Ami("amis\\chauve-souris", "la chauve-souris", "Elle dort la tête en bas, et elle vole la nuit !"), // 24 octobre
            new Ami("amis\\chat-noir", "le chat noir", "Il se promène la nuit, sans faire de bruit, avec ses yeux tout jaunes !"), // 25 octobre
            new Ami("amis\\momie", "la momie", "Elle est tout enroulée dans ses bandelettes ! Hou, hou !"), // 26 octobre
            new Ami("amis\\squelette", "le squelette", "Il danse, et ses os font clic, clac !"), // 27 octobre
            new Ami("amis\\loup-garou", "le loup-garou", "Les soirs de pleine lune, il devient tout poilu ! Mais il est très gentil !"), // 28 octobre
            new Ami("amis\\vampire", "le petit vampire", "Il a deux petites dents pointues, mais il est très gentil !"), // 29 octobre
            new Ami("amis\\fantome", "le fantôme", "Hou, hou ! Il veut juste jouer à cache-cache !"), // 30 octobre
            new Ami("sorciere", "la sorcière", "Elle vole sur son balai ! Hi, hi, hi ! C'est Halloween !"), // 31 octobre
            new Ami("amis\\mamie", "la mamie", "Elle fait de gros câlins, et elle raconte de belles histoires !"), // 1er novembre
            new Ami("amis\\papi", "le papi", "Il connaît plein d'histoires, et il fait de gros câlins !"), // 2 novembre
            new Ami("amis\\bebe", "le bébé", "Il fait areuh, areuh, et il dort beaucoup !"), // 3 novembre
            new Ami("amis\\pompier", "le pompier", "Il éteint le feu avec sa grande lance à eau ! Pin-pon, pin-pon !"), // 4 novembre (en visite, en attendant « nounou »)
            new Ami("amis\\petit-poucet", "le Petit Poucet", "Il sème des petits cailloux blancs pour retrouver son chemin !"), // 5 novembre
            new Ami("amis\\boucle-d-or", "Boucle d'or", "Elle a goûté la soupe des trois ours ! Miam, celle-ci est parfaite !"), // 6 novembre
            new Ami("amis\\dentiste", "le dentiste", "Il regarde si tes dents sont bien propres ! Ouvre grand la bouche !"), // 7 novembre (en visite, en attendant « trois-petits-cochons »)
            new Ami("amis\\docteure", "la docteure", "Elle écoute ton cœur, et elle te soigne quand tu es malade !"), // 8 novembre (en visite, en attendant « jack »)
            new Ami("amis\\infirmier", "l'infirmier", "Il met un pansement sur les bobos, tout doucement !"), // 9 novembre (en visite, en attendant « geant »)
            new Ami("amis\\troll", "le troll", "Il vit dans la montagne ! Il a un gros nez, et il adore les fleurs !"), // 10 novembre
            new Ami("amis\\petite-souris", "la petite souris", "Quand une dent tombe, elle passe pendant la nuit, et elle laisse une petite pièce !"), // 11 novembre
            new Ami("amis\\pantin", "le pantin", "C'est un petit bonhomme en bois, qui bouge les bras et les jambes !"), // 12 novembre
            new Ami("amis\\judoka", "le judoka", "Il salue, puis il fait une belle roulade sur le tapis !"), // 13 novembre
            new Ami("amis\\gymnaste", "la gymnaste", "Elle fait danser son ruban, et elle saute très haut !"), // 14 novembre
            new Ami("amis\\basketteur", "le basketteur", "Il saute très haut pour mettre le ballon dans le panier !"), // 15 novembre
            new Ami("amis\\chaton", "le chaton", "C'est le bébé du chat ! Il joue avec sa pelote de laine !"), // 16 novembre (en visite, en attendant « escrimeuse »)
            new Ami("amis\\hamster", "le hamster", "Il cache des graines dans ses grosses joues !"), // 17 novembre (en visite, en attendant « cavaliere »)
            new Ami("panda", "le panda", "Il mange du bambou toute la journée !"), // 18 novembre
            new Ami("abeille-2", "l'abeille", "Elle butine les fleurs, et elle fabrique du bon miel !"), // 19 novembre (en visite, en attendant « panda-roux »)
            new Ami("koala", "le koala", "Il dort dans les arbres, bien accroché !"), // 20 novembre
            new Ami("kangourou", "le kangourou", "Il saute très haut, avec son bébé dans sa poche !"), // 21 novembre
            new Ami("tortue", "la tortue", "Elle a une grosse carapace, et elle vit très, très longtemps !"), // 22 novembre (en visite, en attendant « quokka »)
            new Ami("amis\\perruche", "la perruche", "Elle est verte et jaune, et elle bavarde toute la journée !"), // 23 novembre (en visite, en attendant « ornithorynque »)
            new Ami("amis\\canari", "le canari", "Il est tout jaune, et il chante très bien !"), // 24 novembre (en visite, en attendant « oiseau-kiwi »)
            new Ami("amis\\paresseux", "le paresseux", "Il fait tout très, très lentement... et il dort beaucoup !"), // 25 novembre
            new Ami("amis\\toucan", "le toucan", "Il a un très gros bec de toutes les couleurs !"), // 26 novembre
            new Ami("amis\\cameleon", "le caméléon", "Il change de couleur, et il attrape les mouches avec sa langue !"), // 27 novembre
            new Ami("amis\\serpent", "le serpent", "Il rampe sans faire de bruit, en zigzag !"), // 28 novembre
            new Ami("amis\\patissiere", "la pâtissière", "Elle prépare de bons gâteaux ! Miam !"), // 29 novembre (en visite, en attendant « panthere »)
            new Ami("lion", "le lion", "C'est le roi des animaux ! Il rugit très fort !"), // 30 novembre (en visite, en attendant « orang-outan »)
            new Ami("amis\\rouge-gorge", "le rouge-gorge", "Avec son ventre tout rouge, il chante même en hiver ! Tsip, tsip !"), // 1er décembre
            new Ami("girafe", "la girafe", "Elle a un cou très, très long, pour manger les feuilles tout en haut !"), // 2 décembre (en visite, en attendant « mulot »)
            new Ami("elephant", "l'éléphant", "Il arrose tout le monde avec sa trompe ! Pschitt !"), // 3 décembre (en visite, en attendant « basketteuse-en-fauteuil »)
            new Ami("amis\\chien-guide", "le chien guide", "Il guide les personnes qui ne voient pas, et il les aide à traverser !"), // 4 décembre
            new Ami("amis\\pain-d-epices", "le bonhomme de pain d'épices", "C'est un petit biscuit qui sent très bon ! Miam !"), // 5 décembre
            new Ami("amis\\saint-nicolas", "saint Nicolas", "Aujourd'hui, il apporte des friandises aux enfants sages ! Vive saint Nicolas !"), // 6 décembre
            new Ami("amis\\casse-noisette", "le casse-noisette", "C'est un petit soldat en bois ! Il casse les noisettes : crac !"), // 7 décembre
            new Ami("baleine", "la baleine", "C'est le plus gros animal du monde ! Elle chante sous l'eau !"), // 8 décembre (en visite, en attendant « ange »)
            new Ami("ours", "l'ours", "Il adore le miel, et il dort tout l'hiver !"), // 9 décembre
            new Ami("amis\\rhinoceros", "le rhinocéros", "Il a une grande corne sur le nez !"), // 10 décembre (en visite, en attendant « ourson »)
            new Ami("hippopotame", "l'hippopotame", "Il adore se baigner toute la journée !"), // 11 décembre (en visite, en attendant « bucheron »)
            new Ami("crocodile", "le crocodile", "Il a plein de dents, et il sourit dans l'eau !"), // 12 décembre (en visite, en attendant « gardien-de-phare »)
            new Ami("poisson", "le poisson rouge", "Il fait des bulles ! Blup, blup !"), // 13 décembre (en visite, en attendant « furet »)
            new Ami("fee-bleue", "la fée bleue", "Elle vole avec ses petites ailes, et elle sème des étoiles !"), // 14 décembre
            new Ami("amis\\pegase", "Pégase", "C'est un cheval qui a des ailes ! Il galope dans le ciel, parmi les étoiles !"), // 15 décembre
            new Ami("amis\\phenix", "le phénix", "C'est l'oiseau de feu ! Ses plumes brillent comme des flammes !"), // 16 décembre
            new Ami("dragon-rouge", "le dragon rouge", "Il garde un trésor au fond de sa grotte !"), // 17 décembre
            new Ami("crapaud", "le prince grenouille", "Il porte une petite couronne ! Coâ, coâ !"), // 18 décembre
            new Ami("amis\\gorille", "le gorille", "Il est très fort, et il adore les bananes !"), // 19 décembre (en visite, en attendant « elfe »)
            new Ami("amis\\teckel", "le teckel", "Il a un corps très long et des pattes toutes courtes ! Quel drôle de chien !"), // 20 décembre
            new Ami("amis\\bonhomme-de-neige", "le bonhomme de neige", "Il a une carotte à la place du nez, et il adore le froid ! C'est l'hiver !"), // 21 décembre
            new Ami("amis\\mere-noel", "la Mère Noël", "Elle prépare de bons biscuits pour le Père Noël et pour les lutins !"), // 22 décembre
            new Ami("lutin", "le lutin", "Il aide le Père Noël à fabriquer les jouets !"), // 23 décembre
            new Ami("renne", "le renne", "Ce soir, il tire le traîneau du Père Noël dans le ciel !"), // 24 décembre
            new Ami("amis\\pere-noel", "le Père Noël", "Ho, ho, ho ! Il a apporté des cadeaux à tous les enfants ! Joyeux Noël !"), // 25 décembre
            new Ami("amis\\chanteuse", "la chanteuse", "Elle chante dans son micro ! La, la, la !"), // 26 décembre (en visite, en attendant « capybara »)
            new Ami("amis\\capitaine", "la capitaine", "C'est elle qui commande le grand bateau ! Larguez les amarres !"), // 27 décembre (en visite, en attendant « axolotl »)
            new Ami("amis\\chef-d-orchestre", "le chef d'orchestre", "Avec sa baguette, il fait jouer tous les musiciens ensemble !"), // 28 décembre (en visite, en attendant « pangolin »)
            new Ami("singe", "le singe", "Il fait des galipettes dans les arbres !"), // 29 décembre (en visite, en attendant « tatou »)
            new Ami("zebre", "le zèbre", "Il a des rayures noires et blanches, comme un pyjama !"), // 30 décembre (en visite, en attendant « lemurien »)
            new Ami("amis\\boulanger", "le boulanger", "Il se lève très tôt pour faire du bon pain tout chaud !"), // 31 décembre (en visite, en attendant « dj »)
        };

        /// <summary>Ceux de Pâques, dont la date change chaque année : le dimanche, puis le lundi.</summary>
        private static readonly Ami DePaques = new Ami("amis\\lapin-de-paques", "le lapin de Pâques", "Il cache des œufs en chocolat dans le jardin ! Joyeuses Pâques !");
        private static readonly Ami DuLundiDePaques = new Ami("amis\\poussin-de-paques", "le poussin de Pâques", "Toc, toc ! Il sort de son œuf tout décoré ! Joyeuses Pâques !");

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

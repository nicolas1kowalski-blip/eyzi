using System;
using System.Collections.Generic;

namespace MesPremiersJeux.Games
{
    // ══════════════════════════════════════════════════════════════════════
    //  Le jeu « La cuisine » (Jouer → Je regarde, ça bouge) : Nounours, avec
    //  sa toque et son tablier, cuisine avec l'enfant.
    //
    //  L'enfant choisit la recette (des crêpes, un gâteau au chocolat, une
    //  pizza), puis fait chaque geste au regard : l'ingrédient arrive sur le
    //  plan de travail, et tant que l'enfant le regarde il se lève, se penche
    //  et se verse dans le saladier ; l'œuf se casse ; le fouet tourne ; la
    //  crêpe dore dans la poêle, puis saute ; le gâteau et la pizza vont au
    //  four (« Ding ! »). L'enfant choisit ce qu'on met dessus (des fraises,
    //  du chocolat…), souffle les bougies du gâteau, et un ami vient goûter
    //  (« Miam ! ») : la fête, et on recommence.
    //
    //  Rien ne bouge sans le regard : un geste n'avance que tant que l'enfant
    //  regarde ce qu'il faut ; s'il regarde ailleurs, tout attend (une lueur
    //  au bout de 3 secondes, la voix au bout de 6,5). Pas d'échec possible.
    //  Ce que le moteur signale (par Demande) : rien ; il parle (Dit) et fait
    //  la fête (Bravo) lui-même.
    // ══════════════════════════════════════════════════════════════════════

    internal sealed class CuisineMoteur : VecMoteur
    {
        private const double PlanY = 652, ChefX = 190, IngX = 470, BolX = 800;   // le plan de travail, Nounours, la place des ingrédients, le saladier
        private const double FourX = 1326, FourY = 896, PoeleX = 1290, PoeleY = 628;

        public readonly VecCalque Fond = new VecCalque(), Halo = new VecCalque(), Four = new VecCalque(), Porte = new VecCalque(), Chef = new VecCalque(),
            Bol = new VecCalque(), Dedans = new VecCalque(), Devant = new VecCalque(), Objets = new VecCalque(), Effets = new VecCalque(), Choix = new VecCalque(), Voile = new VecCalque();
        private readonly VecCalque[] _calques;
        public override VecCalque[] Calques => _calques;
        public override Dictionary<string, VecForme[]> Dessins => CuisineArt.Dessins;
        protected override VecCalque CalqueDesMots => Effets;
        public override double Horizon => 694;

        /// <summary>0 : les recettes courtes ; 1 et plus : toutes les étapes (l'application le règle avant chaque recette).</summary>
        public int Niveau;
        public bool MancheReussie { get; private set; }

        private enum Phase { Choix, Recette, Fete, Rideau }
        private enum G { Verse, Oeuf, Melange, Louche, Cuisson, Saute, Moule, Four, Etale, Garniture, Bougies, Gouter }
        private sealed class Pas { public G Geste; public string Quoi; }

        private static readonly string[] Titres = { "Les crêpes", "Le gâteau", "La pizza" };
        private static readonly string[] DitsRecette = { "Des crêpes ! C'est parti !", "Un gâteau au chocolat ! C'est parti !", "Une pizza ! C'est parti !" };
        private static readonly string[][] Invites = { new[] { "lot_lapin", "Lapinou" }, new[] { "lot_canard", "Coin-Coin" }, new[] { "lot_pingouin", "Pingou" } };
        /// <summary>Ce qu'on met dessus, pour chaque recette : clé, dessin de la bulle, ce que dit la voix.</summary>
        private static readonly string[][][] Garnitures =
        {
            new[] { new[] { "sucre", "ch_sucre", "Du sucre !" }, new[] { "choco", "ch_choco", "Du chocolat !" }, new[] { "confiture", "ch_confiture", "De la confiture !" }, new[] { "fraises", "ch_fraises", "Des fraises !" } },
            new[] { new[] { "fraises", "ch_fraises", "Des fraises !" }, new[] { "bonbons", "ch_bonbons", "Des bonbons !" }, new[] { "chantilly", "ch_chantilly", "De la chantilly !" }, new[] { "vermicelles", "ch_vermicelles", "Des vermicelles !" } },
            new[] { new[] { "champi", "ch_champi", "Des champignons !" }, new[] { "jambon", "ch_jambon", "Du jambon !" }, new[] { "olive", "ch_olives", "Des olives !" }, new[] { "tomate", "ch_tomates", "Des tomates !" } },
        };

        /// <summary>Un ingrédient qu'on verse : son dessin, la hauteur de son ouverture au-dessus de l'origine, la hauteur de l'origine au-dessus
        /// du plan (0 : l'origine est en bas), s'il se penche pour verser, ce qui en tombe, le mot et le bruit, ce que dit la voix.</summary>
        private sealed class Ingr { public string Dessin, Particule, Mot, Son, Dit, Rappel; public double Haut, Bas, Angle; }
        private static readonly Dictionary<string, Ingr> Ingrs = new Dictionary<string, Ingr>
        {
            ["farine"] = new Ingr { Dessin = "farine", Haut = 205, Angle = 115, Particule = "grain_sucre", Mot = "Pouf !", Son = "pof", Dit = "Regarde la farine : on la verse dans le saladier !", Rappel = "Regarde la farine !" },
            ["sucre"] = new Ingr { Dessin = "sucre", Haut = 205, Angle = 115, Particule = "grain_sucre", Mot = "Hop !", Son = "pschhh", Dit = "Maintenant, le sucre ! Regarde le paquet !", Rappel = "Regarde le sucre !" },
            ["lait"] = new Ingr { Dessin = "lait", Haut = 236, Angle = 120, Particule = "goutte_lait", Mot = "Glouglou !", Son = "plouf", Dit = "Et le lait ! Regarde la bouteille !", Rappel = "Regarde le lait !" },
            ["chocolat"] = new Ingr { Dessin = "chocolat", Haut = 50, Angle = 0, Particule = "carre_choco", Mot = "Ploc !", Son = "pof", Dit = "D'abord, le chocolat ! Regarde la tablette !", Rappel = "Regarde le chocolat !" },
            ["sauce"] = new Ingr { Dessin = "pot_sauce", Haut = 82, Bas = 58, Angle = 115, Particule = "goutte_sauce", Mot = "Splotch !", Son = "splat", Dit = "La sauce tomate ! Regarde le pot !", Rappel = "Regarde la sauce tomate !" },
            ["fromage"] = new Ingr { Dessin = "fromage", Haut = 100, Angle = 0, Particule = "grain_fromage", Mot = "Hop !", Son = "pop", Dit = "Et le fromage ! Regarde le fromage !", Rappel = "Regarde le fromage !" },
        };

        private Phase _phase = Phase.Choix;
        private double _tPhase;
        private int _recette = -1, _faites, _choisi = -1;
        private double _tChoisi;
        private List<Pas> _pas = new List<Pas>();
        private int _iPas;
        private double _tPas, _u, _fini = -1, _sansRegard, _prochainRappel, _saut = 9, _vuL, _phi, _emet, _chefSaut = 9;
        private bool _regarde, _ecrit, _fait;
        private readonly Queue<string> _aDire = new Queue<string>();
        private double _tBoite = -1;

        // la cuisine
        private VecObjet _halo, _porte, _porteLueur, _lueur, _feu, _poele, _voile, _voileChoix;
        private Groupe _chef;
        // le saladier et ce qu'il y a dedans
        private Groupe _bol;
        private Membre _tas, _liquide, _pate, _bolOmbre;
        private readonly List<Membre> _jaunes = new List<Membre>();
        private double _tasE, _liq, _liqOp = 1, _pateOp, _jauneOp = 1, _bolOp = 1, _bolArrive = -1, _tas0, _liq0;
        // ce qu'on prépare (la crêpe, le gâteau, la pizza) et ce qui va avec
        private Groupe _plat, _invite;
        private Membre _crepeCru, _crepeDoree, _pPate, _pSauce, _pFromage, _pCuite;
        private VecObjet _ingr, _outil, _boite, _oeuf, _coqG, _coqD, _jauneVol, _assiette, _planche, _boule, _moule, _moulePate;
        private readonly List<VecObjet> _oeufs = new List<VecObjet>();
        private readonly List<Membre> _flammes = new List<Membre>();
        private double _x0, _y0, _e0, _platF = 1, _platCible = 1, _tMorsure = -9, _planchArrive = -1;
        private int _mordus, _eteintes, _garnitures;
        private bool _auFour;
        private sealed class Chute { public Membre M; public double T0, Y; }
        private readonly List<Chute> _chutes = new List<Chute>();
        // les choix (les recettes, ce qu'on met dessus)
        private sealed class Carte { public Groupe G; public Membre Halo, Cadre; public double X, Y, Lu; }
        private readonly List<Carte> _cartes = new List<Carte>();
        private sealed class Bulle { public VecObjet Halo, Fond, Item, Cadre; public double X, Y, Lu; public string[] Opt; }
        private readonly List<Bulle> _bulles = new List<Bulle>();
        private readonly List<string> _dejaMis = new List<string>();
        private int _choisie = -1;
        // les effets
        private readonly Dictionary<string, Bac> _bacs = new Dictionary<string, Bac>();
        private Bac _poudre, _vapeur, _etincelles, _coeurs, _fumee;

        public CuisineMoteur(int graine = 0) : base(graine)
        {
            _calques = new[] { Fond, Halo, Four, Porte, Chef, Bol, Dedans, Devant, Objets, Effets, Choix, Voile };
        }

        public override void Demarre(int scene = 0)
        {
            Construit();
            MontreLeChoix();
            // le banc d'essai peut demander une recette tout de suite (« cuisine1 » : le gâteau, « cuisine2 » : la pizza)
            _faites = Math.Max(0, Math.Min(2, scene));
        }

        // ------------------------------------------------------------------
        //  La cuisine
        // ------------------------------------------------------------------
        private void Construit()
        {
            foreach (var c in _calques) c.Vide();
            _jaunes.Clear(); _oeufs.Clear(); _flammes.Clear(); _aDire.Clear(); _tBoite = -1; _chutes.Clear(); _cartes.Clear(); _bulles.Clear(); _dejaMis.Clear(); _bacs.Clear();
            _bol = null; _plat = null; _invite = null; _ingr = _outil = _boite = _oeuf = _coqG = _coqD = _jauneVol = _assiette = _planche = _boule = _moule = _moulePate = null;
            _tasE = _liq = _pateOp = 0; _liqOp = _jauneOp = _bolOp = 1; _bolArrive = _planchArrive = -1; _platF = _platCible = 1; _mordus = _eteintes = _garnitures = 0; _auFour = false;
            var ciel = CuisineArt.Ciels["cuisine"];
            CielHaut = ciel[0]; CielBas = ciel[1]; Sol = ciel[2];

            Pose(Fond, "k_cuisine", 0, 0);
            _feu = Pose(Halo, "feu", PoeleX, PoeleY - 2); _feu.Op = 0;
            _halo = Pose(Halo, "bulle_halo", BolX, 400); _halo.Op = 0;
            Pose(Four, "four_dedans", FourX, FourY - 4);
            _lueur = Pose(Four, "four_lueur", FourX, FourY - 4); _lueur.Op = 0;
            _porte = Pose(Porte, "four_porte", FourX, FourY);
            _porteLueur = Pose(Porte, "four_fenetre_lueur", FourX, FourY); _porteLueur.Op = 0;
            _poele = Pose(Bol, "poele", PoeleX, PoeleY);

            // Nounours, le chef
            _chef = new Groupe { X = ChefX, Y = PlanY };
            _chef.Ajoute(Pose(Chef, "lot_ours", 0, 0), 0, 0, 1.05);
            _chef.Ajoute(Pose(Chef, "tablier", 0, 0), 0, 0, 1.05);
            _chef.Ajoute(Pose(Chef, "toque", 0, 0), 0, -187, 1.05);
            _chef.Place();

            _poudre = new Bac(this, Effets, "poudre", 10);
            _vapeur = new Bac(this, Effets, "vapeur", 12);
            _etincelles = new Bac(this, Effets, "etoile", 16);
            _coeurs = new Bac(this, Effets, "coeur", 14);
            _fumee = new Bac(this, Effets, "fumee", 6);
            _voile = Voile.Ajoute(new VecObjet { Genre = VecGenre.Plein, Couleur = "#FFFFFF", Points = new double[] { 0, 0, W, 0, W, H, 0, H }, Op = 0 });
        }

        private static void Enleve(VecCalque[] calques, VecObjet o) { if (o == null) return; foreach (var c in calques) c.Retire(o); }
        private void Enleve(VecObjet o) => Enleve(_calques, o);
        private void Deplace(Groupe g, VecCalque vers) { foreach (var m in g.Membres) { Enleve(m.O); vers.Ajoute(m.O); } }
        private void Dire(string s) { if (_aDire.Count >= 3) _aDire.Dequeue(); _aDire.Enqueue(s); }
        private static double Sq(double v) => v * v;
        private double Saut() => _saut < 0.45 ? 40 * Math.Sin(Math.PI * _saut / 0.45) : 0;
        private void ChefSaute() { _chefSaut = 0; }

        private void Etincelles(double x, double y, int n, double force = 260)
        {
            for (int i = 0; i < n; i++)
            {
                double a = Entre(0, 2 * Math.PI), v = Entre(.4, 1) * force;
                _etincelles.Lance(x, y, Math.Cos(a) * v, Math.Sin(a) * v - 120, 380, Entre(.5, .9), Entre(.6, 1.1), 0, Entre(-200, 200));
            }
        }

        private void Coeurs(double x, double y, int n)
        {
            for (int i = 0; i < n; i++) _coeurs.Lance(x + Entre(-50, 50), y + Entre(-20, 20), Entre(-60, 60), Entre(-260, -160), 60, Entre(1.1, 1.6), Entre(.8, 1.3), .2, Entre(-40, 40));
        }

        /// <summary>Le temps qu'un grain lancé de y0 (vitesse vy, pesanteur g) met pour arriver en y1.</summary>
        private static double Chute1(double y0, double vy, double g, double y1)
        {
            double d = Math.Max(0, y1 - y0);
            return g <= 0 ? (vy > 0 ? d / vy : 0.5) : (-vy + Math.Sqrt(vy * vy + 2 * g * d)) / g;
        }

        // ------------------------------------------------------------------
        //  Le choix de la recette
        // ------------------------------------------------------------------
        private void MontreLeChoix()
        {
            _phase = Phase.Choix; _tPhase = 0; _choisi = -1; _sansRegard = 0; _prochainRappel = 0;
            _voileChoix = Choix.Ajoute(new VecObjet { Genre = VecGenre.Plein, Couleur = "#FFF8EE", Points = new double[] { 0, 0, W, 0, W, H, 0, H }, Op = 0 });
            for (int r = 0; r < 3; r++)
            {
                var c = new Carte { X = 400 + r * 400, Y = 370 };
                c.G = new Groupe { X = c.X, Y = c.Y, SX = 0, SY = 0 };
                c.Halo = c.G.Ajoute(Pose(Choix, "carte_halo", 0, 0)); c.Halo.O.Op = 0;
                c.G.Ajoute(Pose(Choix, "carte", 0, 0));
                switch (r)
                {
                    case 0:
                        c.G.Ajoute(Pose(Choix, "assiette", 0, 0), 0, 70, .82);
                        for (int k = 0; k < 4; k++) c.G.Ajoute(Pose(Choix, "crepe", 0, 0, 1, "c", "#FFD27A", "c2", "#C9822E"), 0, 62 - k * 14, .82);
                        c.G.Ajoute(Pose(Choix, "garn_fraises", 0, 0), 0, 18, .82);
                        c.G.Ajoute(Pose(Choix, "garn_choco", 0, 0), 0, 18, .82);
                        break;
                    case 1:
                        c.G.Ajoute(Pose(Choix, "gateau", 0, 0), 0, 122, .95);
                        c.G.Ajoute(Pose(Choix, "deco_chantilly", 0, 0), 0, 122, .95);
                        c.G.Ajoute(Pose(Choix, "deco_fraises", 0, 0), 0, 122, .95);
                        foreach (var (dx, dy) in new[] { (-62.0, -114.0), (0, -108), (62, -114) })
                        {
                            c.G.Ajoute(Pose(Choix, "bougie", 0, 0), dx * .95, 122 + dy * .95, .85);
                            c.G.Ajoute(Pose(Choix, "flamme", 0, 0), dx * .95, 122 + (dy - 88) * .95, .85);
                        }
                        break;
                    default:
                        foreach (var d in new[] { "pizza_pate", "pizza_sauce", "pizza_fromage", "pizza_cuite" }) c.G.Ajoute(Pose(Choix, d, 0, 0), 0, 40, .72);
                        foreach (var (d, dx, dy) in new[] { ("g_champi", -84.0, 30.0), ("g_olive", 40, 22), ("g_jambon", 0, 50), ("g_tomate", -30, 22), ("g_olive", -110, 48), ("g_champi", 84, 46), ("g_tomate", 60, 58), ("g_jambon", 104, 28) })
                            c.G.Ajoute(Pose(Choix, d, 0, 0), dx, dy, .62);
                        break;
                }
                c.Cadre = c.G.Ajoute(Pose(Choix, "carte_cadre", 0, 0)); c.Cadre.O.Op = 0;
                c.G.Ajoute(Choix.Ajoute(new VecObjet { Genre = VecGenre.Texte, Texte = Titres[r], Taille = 50, Couleur = "#FFFFFF" }), 0, 212);
                c.G.Place();
                _cartes.Add(c);
            }
            Dire(_faites == 0 && Reussites == 0 ? "Qu'est-ce qu'on cuisine ? Des crêpes, un gâteau au chocolat, ou une pizza ?" : "On cuisine encore ? Choisis !");
            RefaitZones();
        }

        private void AvanceChoix(double dt)
        {
            if (_voileChoix != null) _voileChoix.Op = _choisi < 0 ? .4 * Borne(_tPhase / .4) : .4 * Borne(1 - (_tPhase - _tChoisi - .4) / .5);
            for (int r = 0; r < _cartes.Count; r++)
            {
                var c = _cartes[r];
                bool lu = _choisi < 0 && _temps - _vu < .25 && Math.Abs(_rx - c.X) < 170 && Math.Abs(_ry - c.Y) < 190;
                if (lu) _regarde = true;
                c.Lu += ((lu ? 1 : 0) - c.Lu) * Math.Min(1, dt * 8);
                double e = Rebond((_tPhase - .12 * r) / .6) * (1 + .05 * c.Lu);
                if (_choisi >= 0)
                {
                    double a = _tPhase - _tChoisi;
                    if (r == _choisi) { e = 1.05 + .1 * Sortant(a / .3); foreach (var m in c.G.Membres) if (m != c.Halo && m != c.Cadre) m.O.Op = Borne(1 - (a - .5) / .4); c.Halo.O.Op = Borne(1 - (a - .3) / .4); c.Cadre.O.Op = Borne(1 - (a - .3) / .4); }
                    else { e *= 1 - .3 * Sortant(a / .4); foreach (var m in c.G.Membres) m.O.Op = Math.Min(m.O.Op, Borne(1 - a / .4)); }
                }
                else { c.Halo.O.Op = c.Lu; c.Cadre.O.Op = c.Lu; }
                c.G.SX = c.G.SY = Math.Max(0, e);
                c.G.Place();
            }
            if (_choisi < 0)
            {
                if (_tPhase > .7 && _tPhase - dt <= .7) RefaitZones();
                if (_regarde) _sansRegard = 0; else _sansRegard += dt;
                if (_tPhase > 11 && _sansRegard > 6 && _temps >= _prochainRappel && !VoixOccupee() && _aDire.Count == 0) { Rappelle("Regarde ce que tu veux cuisiner !"); _prochainRappel = _temps + 14; }
                return;
            }
            if (_tPhase - _tChoisi > 1.05)
            {
                Choix.Vide(); _cartes.Clear(); _voileChoix = null;
                PrepareLaRecette(_choisi);
            }
        }

        // ------------------------------------------------------------------
        //  Les recettes
        // ------------------------------------------------------------------
        private List<Pas> Recette(int r)
        {
            bool court = Niveau <= 0;
            var l = new List<Pas>();
            void A(G g, string q = null) => l.Add(new Pas { Geste = g, Quoi = q });
            switch (r)
            {
                case 0:
                    A(G.Verse, "farine"); if (!court) A(G.Verse, "sucre"); A(G.Oeuf); if (!court) A(G.Oeuf); A(G.Verse, "lait");
                    A(G.Melange); A(G.Louche); A(G.Cuisson); A(G.Saute); A(G.Garniture); if (!court) A(G.Garniture); A(G.Gouter);
                    break;
                case 1:
                    A(G.Verse, "chocolat"); if (!court) A(G.Verse, "sucre"); A(G.Oeuf); if (!court) A(G.Oeuf); A(G.Verse, "farine");
                    A(G.Melange); A(G.Moule); A(G.Four); A(G.Garniture); if (!court) A(G.Garniture); A(G.Bougies); A(G.Gouter);
                    break;
                default:
                    A(G.Etale); A(G.Verse, "sauce"); A(G.Verse, "fromage"); A(G.Garniture); if (!court) A(G.Garniture); A(G.Four); A(G.Gouter);
                    break;
            }
            return l;
        }

        private void PrepareLaRecette(int r)
        {
            _recette = r; _pas = Recette(r); _iPas = 0; _phase = Phase.Recette; _tPhase = 0;
            foreach (var b in new[] { "grain_sucre", "goutte_lait", "goutte_pate", "carre_choco", "goutte_choco", "goutte_sauce", "grain_fromage" })
            {
                bool utile = r == 0 ? b == "grain_sucre" || b == "goutte_lait" || b == "goutte_pate" : r == 1 ? b == "carre_choco" || b == "grain_sucre" || b == "goutte_choco" : b == "goutte_sauce" || b == "grain_fromage";
                if (utile) _bacs[b] = new Bac(this, Dedans, b, b == "carre_choco" ? 16 : 26);
            }
            if (r < 2)
            {
                // le saladier, vide, arrive au milieu du plan de travail
                _bol = new Groupe { X = BolX, Y = PlanY, SX = 0, SY = 0 };
                _bolOmbre = _bol.Ajoute(Pose(Bol, "bol_ombre", 0, 0));
                _bol.Ajoute(Pose(Bol, "bol_dos", 0, 0));
                _liquide = _bol.Ajoute(r == 0 ? Pose(Bol, "cont_liquide", 0, 0, 1, "c", "#FFFFFF", "c2", "#E3ECF5") : Pose(Bol, "cont_liquide", 0, 0, 1, "c", "#8A5A3A", "c2", "#4A2410"), 0, -100);
                _tas = _bol.Ajoute(Pose(Bol, "cont_tas", 0, 0, 1, "c", "#EFE6D2"), 0, -142);
                _pate = _bol.Ajoute(r == 0 ? Pose(Bol, "cont_pate", 0, 0, 1, "c", "#FFE9A8", "c2", "#F2C860") : Pose(Bol, "cont_pate", 0, 0, 1, "c", "#9A6A44", "c2", "#5A3518"), 0, -142);
                _bol.Ajoute(Pose(Devant, "bol_devant", 0, 0));
                _bolArrive = _temps;
                if (r == 0)
                {
                    // la crêpe attend dans la poêle (elle n'existe qu'une fois la pâte versée)
                    _plat = new Groupe { X = PoeleX, Y = PoeleY - 38, SX = .12, SY = .12 };
                    _crepeCru = _plat.Ajoute(Pose(Dedans, "crepe", 0, 0, 1, "c", "#FFF1C4", "c2", "#F2DC9A")); _crepeCru.O.Op = 0;
                    _crepeDoree = _plat.Ajoute(Pose(Dedans, "crepe", 0, 0, 1, "c", "#FFD27A", "c2", "#C9822E")); _crepeDoree.O.Op = 0;
                }
            }
            else
            {
                // la planche, la boule de pâte ; la pizza (encore invisible) se fera dessus
                _planche = Pose(Bol, "planche", BolX, PlanY - 30); _planche.E = 0;
                _plat = new Groupe { X = BolX, Y = PlanY - 42, SX = .85, SY = .85 };
                _pPate = _plat.Ajoute(Pose(Bol, "pizza_pate", 0, 0)); _pPate.O.Op = 0;
                _pSauce = _plat.Ajoute(Pose(Bol, "pizza_sauce", 0, 0)); _pSauce.O.Op = 0;
                _pFromage = _plat.Ajoute(Pose(Bol, "pizza_fromage", 0, 0)); _pFromage.O.Op = 0;
                _pCuite = _plat.Ajoute(Pose(Bol, "pizza_cuite", 0, 0)); _pCuite.O.Op = 0;
                _boule = Pose(Bol, "pate_boule", BolX, PlanY - 30); _boule.E = 0;
                _planchArrive = _temps;
            }
            Dire(DitsRecette[r]);
            Commence();
        }

        private Pas P => _pas[_iPas];

        private void Commence()
        {
            _tPas = 0; _u = 0; _fini = -1; _sansRegard = 0; _prochainRappel = 0; _emet = 0; _phi = 0; _ecrit = false; _fait = false; _saut = 9;
            var p = P;
            switch (p.Geste)
            {
                case G.Verse:
                {
                    var ing = Ingrs[p.Quoi];
                    _ingr = Pose(Objets, ing.Dessin, IngX, PlanY - ing.Bas); _ingr.E = 0;
                    _tas0 = _tasE; _liq0 = _liq;
                    Dire(ing.Dit);
                    break;
                }
                case G.Oeuf:
                {
                    int restants = 0; for (int i = _iPas; i < _pas.Count; i++) if (_pas[i].Geste == G.Oeuf) restants++;
                    bool premier = _boite == null;
                    if (premier)
                    {
                        _boite = Pose(Objets, "boite_oeufs", IngX, PlanY); _boite.E = 0; _tBoite = _temps;
                        for (int i = 0; i < restants; i++) { var o = Pose(Objets, "oeuf", IngX + (restants == 1 ? 0 : i == 0 ? -42 : 42), PlanY - 52); o.E = 0; _oeufs.Add(o); }
                    }
                    _oeuf = _oeufs[_oeufs.Count - 1];
                    _x0 = _oeuf.X; _y0 = _oeuf.Y;
                    Dire(premier ? "Un œuf ! Regarde l'œuf pour le casser !" : "Encore un œuf !");
                    break;
                }
                case G.Melange:
                    _outil = Pose(Dedans, "fouet", BolX + 80, PlanY - 560);
                    _tas0 = _tasE;
                    Dire("On mélange ! Regarde le saladier !");
                    break;
                case G.Louche:
                    _outil = Pose(Objets, "louche", BolX + 10, PlanY - 140); _outil.E = 0;
                    Dire("On verse la pâte dans la poêle ! Regarde la poêle !");
                    break;
                case G.Cuisson: Dire("La crêpe cuit… Regarde-la bien !"); break;
                case G.Saute: Dire("Fais sauter la crêpe ! Regarde la poêle !"); break;
                case G.Moule:
                    _moule = Pose(Bol, "moule", IngX, PlanY); _moule.E = 0;
                    _moulePate = Pose(Bol, "moule_pate", IngX, PlanY); _moulePate.Op = 0;
                    Dire("On verse la pâte dans le moule ! Regarde le moule !");
                    break;
                case G.Four:
                    _x0 = _plat.X; _y0 = _plat.Y; _e0 = _plat.SX; _auFour = false;
                    Dire("Au four ! Regarde le four !");
                    break;
                case G.Etale:
                    _outil = Pose(Objets, "rouleau", BolX, PlanY - 600);
                    Dire("On étale la pâte ! Regarde la boule de pâte !");
                    break;
                case G.Garniture:
                {
                    _choisie = -1;
                    var opts = new List<string[]>();
                    foreach (var o in Garnitures[_recette]) if (!_dejaMis.Contains(o[0])) opts.Add(o);
                    double pas = opts.Count >= 4 ? 280 : 320, x0 = BolX - pas * (opts.Count - 1) / 2;
                    for (int j = 0; j < opts.Count; j++)
                    {
                        var b = new Bulle { X = x0 + j * pas, Y = 300, Opt = opts[j] };
                        b.Halo = Pose(Choix, "bulle_halo", b.X, b.Y); b.Halo.Op = 0;
                        b.Fond = Pose(Choix, "bulle_choix", b.X, b.Y);
                        b.Item = Pose(Choix, opts[j][1], b.X, b.Y);
                        b.Cadre = Pose(Choix, "bulle_cadre", b.X, b.Y); b.Cadre.Op = 0;
                        foreach (var o in new[] { b.Halo, b.Fond, b.Item, b.Cadre }) o.E = 0;
                        _bulles.Add(b);
                    }
                    Dire(_garnitures > 0 ? "Et encore ? Choisis !" : _recette == 0 ? "Qu'est-ce qu'on met sur la crêpe ?" : _recette == 1 ? "On décore le gâteau ! Qu'est-ce qu'on met ?" : "Qu'est-ce qu'on met sur la pizza ?");
                    break;
                }
                case G.Bougies:
                    _eteintes = 0;
                    foreach (var (dx, dy) in new[] { (-62.0, -114.0), (0, -108), (62, -114) })
                    {
                        var b = _plat.Ajoute(Pose(Objets, "bougie", 0, 0), dx, dy, .9);
                        var f = _plat.Ajoute(Pose(Objets, "flamme", 0, 0), dx, dy - 86, .9);
                        _chutes.Add(new Chute { M = b, T0 = _temps + .15 * _flammes.Count, Y = dy });
                        _chutes.Add(new Chute { M = f, T0 = _temps + .15 * _flammes.Count, Y = dy - 86 });
                        b.O.Op = 0; f.O.Op = 0;
                        _flammes.Add(f);
                    }
                    Dire("Souffle les bougies ! Regarde le gâteau !");
                    break;
                case G.Gouter:
                {
                    var qui = Invites[_faites % Invites.Length];
                    _invite = new Groupe { X = IngX, Y = PlanY, SX = 0, SY = 0 };
                    _invite.Ajoute(Pose(Chef, qui[0], 0, 0));
                    _mordus = 0; _platF = 1; _platCible = 1; _e0 = _plat.SX;
                    Etincelles(IngX, PlanY - 120, 10);
                    Son("pop", 0);
                    Dire(qui[1] + " vient goûter ! Regarde !");
                    break;
                }
            }
            RefaitZones();
        }

        private static double Duree(G g)
        {
            switch (g)
            {
                case G.Verse: return 2.6;
                case G.Oeuf: return 1.6;
                case G.Melange: return 4.0;
                case G.Louche: return 2.4;
                case G.Cuisson: return 3.5;
                case G.Saute: return 1.2;
                case G.Moule: return 2.6;
                case G.Four: return 4.5;
                case G.Etale: return 3.0;
                case G.Bougies: return 3.0;
                default: return 3.0;
            }
        }

        private static double DureeApres(G g)
        {
            switch (g)
            {
                case G.Oeuf: return 1.1;
                case G.Saute: return 2.8;
                case G.Moule: return .9;
                case G.Four: return 2.4;
                case G.Garniture: return 1.4;
                case G.Bougies: return .9;
                default: return .6;
            }
        }

        private string Rappel(Pas p)
        {
            switch (p.Geste)
            {
                case G.Verse: return Ingrs[p.Quoi].Rappel;
                case G.Oeuf: return "Regarde l'œuf !";
                case G.Melange: return "Regarde le saladier pour mélanger !";
                case G.Louche: case G.Cuisson: return "Regarde la poêle !";
                case G.Saute: return "Regarde la poêle pour faire sauter la crêpe !";
                case G.Moule: return "Regarde le moule !";
                case G.Four: return "Regarde le four !";
                case G.Etale: return "Regarde la pâte !";
                case G.Bougies: return "Regarde les bougies !";
                case G.Gouter: return "Regarde " + Invites[_faites % Invites.Length][1] + " !";
                default: return "Regarde ce que tu veux mettre !";
            }
        }

        /// <summary>Ce que l'enfant doit regarder pour faire avancer le geste : le centre et les deux rayons d'une ellipse.</summary>
        private bool Cible(Pas p, out double x, out double y, out double rx, out double ry)
        {
            x = BolX; y = 400; rx = ry = 200;
            switch (p.Geste)
            {
                case G.Verse:
                {
                    if (_ingr == null) return false;
                    var ing = Ingrs[p.Quoi];
                    double hc = ing.Bas > 0 ? 0 : ing.Haut * .5, a = _ingr.R * Math.PI / 180;
                    x = _ingr.X + hc * Math.Sin(a); y = _ingr.Y - hc * Math.Cos(a); rx = 160; ry = 170;
                    return true;
                }
                case G.Oeuf: if (_oeuf == null) return false; x = _oeuf.X; y = _oeuf.Y - 10; rx = ry = 130; return true;
                case G.Melange: y = PlanY - 170; rx = 260; ry = 190; return true;
                case G.Louche: case G.Cuisson: case G.Saute: x = PoeleX - 10; y = PoeleY - 70; rx = 240; ry = 150; return true;
                case G.Moule: x = IngX + 60; y = PlanY - 130; rx = 240; ry = 200; return true;
                case G.Four: x = FourX; y = FourY - 90; rx = 230; ry = 150; return true;
                case G.Etale: y = PlanY - 70; rx = 260; ry = 150; return true;
                case G.Bougies: y = PlanY - 230; rx = 240; ry = 170; return true;
                case G.Gouter: x = IngX + 170; y = PlanY - 140; rx = 330; ry = 210; return true;
                default: return false;
            }
        }

        private void AvancePas(double dt)
        {
            var p = P;
            _tPas += dt; _saut += dt;
            if (_fini < 0)
            {
                if (p.Geste == G.Garniture) AvanceBulles(dt);
                else if (_tPas > .8 && _aDire.Count == 0 && Cible(p, out double cx, out double cy, out double rx, out double ry))
                {
                    bool vu = _temps - _vu < .25 && Sq((_rx - cx) / rx) + Sq((_ry - cy) / ry) <= 1;
                    _regarde = vu;
                    if (vu) { _u = Math.Min(1, _u + dt / Duree(p.Geste)); _sansRegard = 0; }
                    else _sansRegard += dt;
                    if (!vu && _sansRegard > 6.5 && _temps >= _prochainRappel && !VoixOccupee() && _aDire.Count == 0) { Rappelle(Rappel(p)); _prochainRappel = _temps + 14; _saut = 0; }
                    _halo.X = cx; _halo.Y = cy; _halo.SX = rx / 150; _halo.SY = ry / 150;
                    double cible = _sansRegard > 3 ? .55 + .3 * Math.Sin(_temps * 4) : 0;
                    _halo.Op += (cible - _halo.Op) * Math.Min(1, dt * 5);
                }
                Montre(p, dt);
                if (_u >= 1 && _fini < 0) { _fini = 0; _halo.Op = 0; Termine(p); }
            }
            else
            {
                _fini += dt;
                Apres(p, dt);
                if (_phase == Phase.Recette && _fini >= DureeApres(p.Geste))
                {
                    Range(p);
                    _iPas++;
                    if (_iPas < _pas.Count) Commence();
                }
            }
        }

        // ------------------------------------------------------------------
        //  Chaque geste, tant que l'enfant regarde
        // ------------------------------------------------------------------
        private void Montre(Pas p, double dt)
        {
            switch (p.Geste)
            {
                case G.Verse: MontreVerse(p, dt); break;
                case G.Oeuf:
                {
                    if (_boite != null && _tBoite >= 0)
                    {
                        double a = _temps - _tBoite, e = a > .8 ? 1 : Rebond(a / .6);
                        _boite.E = e; foreach (var o in _oeufs) o.E = e;
                        if (a > .8) _tBoite = -1;
                    }
                    double k1 = Doux(_u / .7);
                    _oeuf.X = Mel(_x0, BolX - 20, k1); _oeuf.Y = Mel(_y0, PlanY - 290, k1) - 110 * Math.Sin(Math.PI * k1) - (_u == 0 ? Saut() : 0);
                    _oeuf.R = _u > .7 && _regarde ? 14 * Math.Sin(_temps * 30) : 0;
                    break;
                }
                case G.Melange:
                {
                    double arrive = Sortant(_tPas / .6);
                    if (_regarde) { _phi += dt * 7; if (Hasard() < dt * 5) LanceGoutte(_recette == 0 ? "goutte_pate" : "goutte_choco", BolX + 80 * Math.Cos(_phi), PlanY - 150, Entre(-80, 80), Entre(-420, -300), 1400, PlanY - 122); }
                    double tx = BolX + 80 * Math.Cos(_phi), ty = PlanY - 138 + 14 * Math.Sin(_phi);
                    _outil.X = Mel(BolX + 80, tx, arrive); _outil.Y = Mel(PlanY - 560, ty, arrive); _outil.R = 15 + 12 * Math.Cos(_phi);
                    _tasE = _tas0 * (1 - _u); _liqOp = 1 - _u; _jauneOp = 1 - _u; _pateOp = _u;
                    if (_u > .45 && !_ecrit) { _ecrit = true; Ecris("Tourne, tourne !", BolX, PlanY - 360, "#FFC21A", 58); }
                    break;
                }
                case G.Louche:
                {
                    _outil.E = Math.Min(1, Rebond(_tPas / .5));
                    double k1 = Doux(_u / .35);
                    double rond = _u > .35 && _u < .85 ? 1 : 0;
                    if (_regarde && rond > 0) _phi += dt * 6;
                    _outil.X = Mel(BolX + 10, PoeleX - 40, k1) + rond * 24 * Math.Cos(_phi);
                    _outil.Y = Mel(PlanY - 140, PoeleY - 175, k1) - 150 * Math.Sin(Math.PI * k1) + rond * 8 * Math.Sin(_phi);
                    _outil.R = Mel(0, -55, Borne((_u - .25) / .15)) * (_u > .85 ? 1 - Borne((_u - .85) / .15) : 1);
                    if (_regarde && _u > .35 && _u < .85) Verse("goutte_pate", _outil.X - 28, _outil.Y + 4, 26, PoeleY - 42, dt);
                    double k2 = Borne((_u - .35) / .5);
                    if (_u > .35) { _crepeCru.O.Op = 1; _plat.SX = _plat.SY = Mel(.12, 1, k2); }
                    break;
                }
                case G.Cuisson:
                {
                    _feu.Op = _vuL;
                    _crepeDoree.O.Op = _u;
                    if (_regarde && Hasard() < dt * 7) _vapeur.Lance(PoeleX + Entre(-90, 90), PoeleY - 50, Entre(-15, 15), -70, 0, 1.2, Entre(.6, 1), 1.0);
                    if (_u > .3 && !_ecrit) { _ecrit = true; Ecris("Pschhh !", PoeleX - 40, PoeleY - 230, "#FF8A5C", 58); }
                    break;
                }
                case G.Saute:
                    _feu.Op = _vuL * .7;
                    _poele.R = _regarde ? 2.5 * Math.Sin(_temps * 25) : 0;
                    break;
                case G.Moule:
                {
                    _moule.E = Math.Min(1, Rebond(_tPas / .6)); _moulePate.E = _moule.E;
                    double k1 = Doux(_u / .3);
                    _bol.X = Mel(BolX, IngX + 156, k1); _bol.Y = Mel(PlanY, PlanY - 330, k1) - 60 * Math.Sin(Math.PI * k1); _bol.R = Mel(0, -115, k1);   // à -115°, l'ouverture regarde en bas, juste au-dessus du moule
                    double k2 = Borne((_u - .3) / .55);
                    if (_regarde && _u > .3 && _u < .88)
                    {
                        double a = _bol.R * Math.PI / 180, bx = _bol.X + 150 * Math.Sin(a), by = _bol.Y - 150 * Math.Cos(a);
                        Verse("goutte_choco", bx - 6, by + 10, 30, PlanY - 66, dt);
                    }
                    _pateOp = 1 - .8 * k2;
                    if (k2 > 0) { _moulePate.Op = 1; _moulePate.SX = Mel(.3, 1, k2); _moulePate.SY = Mel(.3, 1, k2); }
                    break;
                }
                case G.Four: MontreFour(dt); break;
                case G.Etale:
                {
                    double arrive = Sortant(_tPas / .6);
                    if (_regarde) _phi += dt * 5;
                    _outil.X = BolX + 130 * Math.Sin(_phi) * arrive;
                    _outil.Y = Mel(PlanY - 600, Mel(PlanY - 112, PlanY - 64, _u), arrive);
                    _boule.SY = Mel(1, .3, _u); _boule.SX = Mel(1, 1.8, _u); _boule.Op = Borne(1 - (_u - .55) / .35);
                    _pPate.O.Op = Borne((_u - .2) / .4); _pPate.SX = _pPate.SY = Mel(.4, 1, _u);
                    if (_u > .5 && !_ecrit) { _ecrit = true; Ecris("Toute plate !", BolX, PlanY - 330, "#FFC21A", 58); }
                    break;
                }
                case G.Bougies:
                {
                    for (int k = 0; k < _flammes.Count; k++)
                    {
                        var f = _flammes[k];
                        if (k < _eteintes) continue;
                        f.SX = .9 * (1 + (_regarde ? .18 * Math.Sin(_temps * 21 + k * 2) : 0)); f.SY = .9 * (1 - (_regarde ? .1 * Math.Sin(_temps * 17 + k) : 0));
                        f.R = _regarde ? 12 * Math.Sin(_temps * 13 + k * 2) : 0;
                    }
                    while (_eteintes < _flammes.Count && _u >= (_eteintes + 1) / (double)_flammes.Count - 1e-9) Eteint();
                    break;
                }
                case G.Gouter:
                {
                    double a = Rebond(_tPas / .6);
                    _invite.SX = _invite.SY = a;
                    while (_mordus < 2 && _u >= (_mordus + 1) / 3.0) Mord();
                    break;
                }
            }
        }

        private void MontreVerse(Pas p, double dt)
        {
            var ing = Ingrs[p.Quoi];
            _ingr.E = Math.Min(1, Rebond(_tPas / .6));
            double k1 = Doux(_u / .3), restX = IngX, restY = PlanY - ing.Bas, hop = _u == 0 ? Saut() : 0;
            bool pizza = _recette == 2;
            double surface = pizza ? PlanY - 46 : PlanY - 122;
            if (ing.Angle > 0)
            {
                // il se lève, vient au-dessus du saladier (ou de la pizza) et se penche : son ouverture juste au-dessus
                double a = ing.Angle * Math.PI / 180, px = BolX - 20, py = pizza ? PlanY - 220 : PlanY - 250;
                double ox = px - ing.Haut * Math.Sin(a), oy = py + ing.Haut * Math.Cos(a);
                _ingr.X = Mel(restX, ox, k1); _ingr.Y = Mel(restY, oy, k1) - 120 * Math.Sin(Math.PI * k1) - hop;
                _ingr.R = ing.Angle * Doux(Borne((_u - .1) / .25)) * (_u > .9 ? 1 - Doux((_u - .9) / .1) * .3 : 1);
                if (_regarde && _u > .3 && _u < .88)
                {
                    double r = _ingr.R * Math.PI / 180;
                    Verse(ing.Particule, _ingr.X + ing.Haut * Math.Sin(r), _ingr.Y - ing.Haut * Math.Cos(r), ing.Particule.StartsWith("grain") ? 40 : 28, surface, dt);
                    if (p.Quoi == "farine" && Hasard() < dt * 5) _poudre.Lance(BolX + Entre(-90, 90), PlanY - 150, Entre(-30, 30), -60, 0, .9, .6, 1.4);
                }
            }
            else
            {
                // la tablette de chocolat (au-dessus, les carrés tombent) ; le fromage (on le râpe en allant et venant)
                bool fromage = p.Quoi == "fromage";
                if (_regarde && _u > .3) _phi += dt * 6;
                double tx = fromage ? BolX + 110 * Math.Sin(_phi) : BolX, ty = PlanY - (fromage ? 250 : 300);
                _ingr.X = Mel(restX, tx, k1); _ingr.Y = Mel(restY, ty, k1) - 90 * Math.Sin(Math.PI * k1) - hop;
                _ingr.R = fromage ? -8 : (_regarde && _u > .3 ? 5 * Math.Sin(_temps * 22) : 0);
                if (_regarde && _u > .3 && _u < .88)
                {
                    if (fromage) Verse(ing.Particule, _ingr.X + Entre(-50, 50), _ingr.Y + 4, 34, surface, dt, true);
                    else Verse(ing.Particule, _ingr.X + Entre(-70, 70), _ingr.Y - 10, 9, surface, dt, true);
                }
            }
            double k2 = Borne((_u - .3) / .55);
            switch (p.Quoi)
            {
                case "farine": _tasE = Math.Max(_tasE, Mel(_tas0, 1, k2)); break;
                case "sucre": _tasE = Mel(_tas0, Math.Min(1, Math.Max(.45, _tas0 + .3)), k2); break;
                case "lait": _liq = Mel(_liq0, 1, k2); break;
                case "chocolat": _liq = Mel(_liq0, .85, k2); break;
                case "sauce": if (k2 > 0) { _pSauce.O.Op = 1; _pSauce.SX = _pSauce.SY = Mel(.12, 1, k2); } break;
                case "fromage": _pFromage.O.Op = k2; _pFromage.SX = _pFromage.SY = Mel(.9, 1, k2); break;
            }
        }

        /// <summary>Fait tomber des grains (ou des gouttes) d'un point jusqu'à la surface, au rythme donné (par seconde).</summary>
        private void Verse(string bac, double x, double y, double rythme, double surface, double dt, bool toutDroit = false)
        {
            if (!_bacs.TryGetValue(bac, out var b)) return;
            _emet += dt * rythme;
            while (_emet >= 1)
            {
                _emet -= 1;
                double vx = toutDroit ? Entre(-15, 15) : Entre(-35, 35), vy = Entre(20, 90), sy = surface + Entre(-8, 8);
                b.Lance(x + Entre(-8, 8), y, vx, vy, 1100, Chute1(y, vy, 1100, sy), Entre(.75, 1.15), 0, bac == "carre_choco" ? Entre(-300, 300) : 0);
            }
        }

        private void LanceGoutte(string bac, double x, double y, double vx, double vy, double g, double surface)
        {
            if (_bacs.TryGetValue(bac, out var b)) b.Lance(x, y, vx, vy, g, Chute1(y, vy, g, surface) + (vy < 0 ? 2 * -vy / g : 0), Entre(.6, .9));
        }

        private void MontreFour(double dt)
        {
            double ko = Doux(Borne(_u / .12)), kf = Doux(Borne((_u - .38) / .1));
            _porte.SY = _porteLueur.SY = _u < .38 ? Mel(1, .12, ko) : Mel(.12, 1, kf);
            double k1 = Doux(Borne((_u - .12) / .26)), eFour = _recette == 1 ? .7 : .5, yFour = _recette == 1 ? FourY - 64 : FourY - 82;
            _plat.X = Mel(_x0, FourX, k1); _plat.Y = Mel(_y0, yFour, k1) - 180 * Math.Sin(Math.PI * k1); _plat.SX = _plat.SY = Mel(_e0, eFour, k1);
            if (k1 > .75 && !_auFour) { _auFour = true; Deplace(_plat, Four); }
            double kc = Borne((_u - .48) / .52), glow = (.25 + .75 * _vuL) * Borne(kc * 4);
            _lueur.Op = glow; _porteLueur.Op = glow;
            if (_u > .7 && !_ecrit) { _ecrit = true; Ecris("Ça chauffe !", FourX, FourY - 260, "#FF8A5C", 58); }
        }

        private void Eteint()
        {
            var f = _flammes[_eteintes++];
            f.O.Op = 0;
            double fx, fy; _plat.Monde(f.X, f.Y - 20, out fx, out fy);
            _fumee.Lance(fx, fy, Entre(-10, 10), -80, 0, 1.4, .8, 1.2);
            Son("pschhh", 0);
            Ecris("Pfff !", fx, fy - 120, "#9AD8FF", 56);
        }

        private void Mord()
        {
            _mordus++; _tMorsure = _temps;
            _platCible = Math.Max(.1, 1 - .3 * _mordus);
            Ecris("Miam !", IngX + 40, PlanY - 320, "#FF5B8A", 64);
            Son("pop", 0);
            Coeurs(IngX, PlanY - 230, 3);
            double fx = _plat.X, fy = _plat.Y - 40; Etincelles(fx, fy, 5, 180);
        }

        // ------------------------------------------------------------------
        //  Le geste est fait
        // ------------------------------------------------------------------
        private void Termine(Pas p)
        {
            ChefSaute();
            switch (p.Geste)
            {
                case G.Verse:
                {
                    var ing = Ingrs[p.Quoi];
                    Ecris(ing.Mot, BolX, PlanY - 360, "#FFC21A", 64); Son(ing.Son, 0);
                    break;
                }
                case G.Oeuf:
                    _oeuf.Op = 0;
                    _coqG = Pose(Objets, "coquille_g", _oeuf.X, _oeuf.Y); _coqD = Pose(Objets, "coquille_d", _oeuf.X, _oeuf.Y);
                    _jauneVol = Pose(Dedans, "jaune_seul", _oeuf.X, _oeuf.Y + 10);
                    _x0 = _oeuf.X; _y0 = _oeuf.Y;
                    Ecris("Crac !", _oeuf.X, _oeuf.Y - 120, "#FFC21A", 64); Son("choc", 0);
                    break;
                case G.Melange: Dire("Bravo, la pâte est prête !"); Son("pop", 0); break;
                case G.Louche: Ecris("Hop !", PoeleX - 40, PoeleY - 250, "#FFC21A", 60); Son("plouf", 0); break;
                case G.Cuisson: Dire("Elle est toute dorée !"); Son("pop", 0); break;
                case G.Saute: Son("lancer", 0); break;
                case G.Moule: Ecris("Glouglou !", IngX, PlanY - 360, "#FFC21A", 60); Son("plouf", 0); break;
                case G.Four: Ecris("Ding !", FourX, FourY - 260, "#FFC21A", 70); Son("note", 14); break;
                case G.Etale: Dire("Bravo, la pâte est toute plate !"); Son("pop", 0); break;
                case G.Garniture:
                {
                    var b = _bulles[_choisie];
                    _dejaMis.Add(b.Opt[0]); _garnitures++;
                    Dire(b.Opt[2]); Son("pop", 0);
                    MetLaGarniture(b.Opt[0]);
                    RefaitZones();
                    break;
                }
                case G.Bougies:
                    Dire("Bravo ! Toutes les bougies sont soufflées !");
                    break;
                case G.Gouter:
                    Mord(); _platCible = 0;
                    Coeurs(IngX, PlanY - 200, 6); Coeurs(ChefX, PlanY - 200, 4);
                    Dire("Miam ! C'est délicieux ! Bravo, chef !");
                    MancheReussie = true; Reussites++;
                    Bravo();
                    _phase = Phase.Fete; _tPhase = 0;
                    break;
            }
        }

        private void MetLaGarniture(string cle)
        {
            if (_recette == 2)
            {
                // cinq morceaux, posés un à un sur la pizza (les places changent d'une garniture à l'autre)
                var places = new[] { (-112.0, -6.0), (-58, -22), (-4, -28), (54, -20), (108, -6), (-84, 16), (-30, 8), (26, 12), (80, 16), (0, -8), (-136, 10), (136, 6) };
                string d = cle == "champi" ? "g_champi" : cle == "jambon" ? "g_jambon" : cle == "olive" ? "g_olive" : "g_tomate";
                int debut = (_garnitures - 1) % 2;
                for (int i = 0; i < 6; i++)
                {
                    var (x, y) = places[(debut + 2 * i) % places.Length];
                    var m = _plat.Ajoute(Pose(Bol, d, 0, 0), x, y, .9); m.O.Op = 0;
                    _chutes.Add(new Chute { M = m, T0 = _temps + .1 * i, Y = y });
                }
                return;
            }
            string dessin = _recette == 0 ? "garn_" + (cle == "choco" ? "choco" : cle) : "deco_" + cle;
            var g = _plat.Ajoute(Pose(Objets, dessin, 0, 0), 0, _recette == 0 ? -3 : 0); g.O.Op = 0;
            _chutes.Add(new Chute { M = g, T0 = _temps, Y = _recette == 0 ? -3 : 0 });
            Etincelles(_plat.X, _plat.Y - (_recette == 0 ? 20 : 120), 8);
        }

        // ------------------------------------------------------------------
        //  Ce qui suit le geste (tout seul, un court moment)
        // ------------------------------------------------------------------
        private void Apres(Pas p, double dt)
        {
            double t = _fini;
            switch (p.Geste)
            {
                case G.Verse:
                    _ingr.E = 1 - Sortant(t / .5); _ingr.Op = Borne(1 - t / .5);
                    break;
                case G.Oeuf:
                {
                    double k = Sortant(t / .5);
                    _coqG.X = _x0 - 80 * k; _coqG.Y = _y0 - 20 * k; _coqG.R = -35 * k;
                    _coqD.X = _x0 + 80 * k; _coqD.Y = _y0 - 20 * k; _coqD.R = 35 * k;
                    double fade = Borne(1 - (t - .55) / .4); _coqG.Op = _coqD.Op = fade;
                    double dx = _jaunes.Count == 0 ? -35 : 40, k3 = Borne(t / .35);
                    if (_jauneVol != null)
                    {
                        _jauneVol.X = Mel(_x0, BolX + dx, k3); _jauneVol.Y = Mel(_y0 + 10, SurfaceBol(dx), k3 * k3);
                        if (k3 >= 1)
                        {
                            Enleve(_jauneVol); _jauneVol = null;
                            var j = new Membre { O = Bol.Avant(_pate.O, Dessin("jaune")), X = dx };
                            _bol.Membres.Insert(_bol.Membres.IndexOf(_pate), j);
                            _jaunes.Add(j);
                            Son("plouf", 0);
                        }
                    }
                    bool dernier = _iPas + 1 >= _pas.Count || _pas.FindIndex(_iPas + 1, q => q.Geste == G.Oeuf) < 0;
                    if (dernier && _boite != null) { _boite.Op = Borne(1 - (t - .4) / .5); foreach (var o in _oeufs) o.Op = Math.Min(o.Op, _boite.Op); }
                    break;
                }
                case G.Melange:
                case G.Etale:
                    _outil.Y -= dt * (300 + 1400 * t); _outil.Op = Borne(1 - t / .5);
                    break;
                case G.Louche:
                    _outil.Y -= dt * (200 + 1000 * t); _outil.Op = Borne(1 - t / .5);
                    break;
                case G.Cuisson: _feu.Op = Math.Max(0, _feu.Op - dt * 2); break;
                case G.Saute: ApresSaute(t, dt); break;
                case G.Moule:
                    _bolOp = Borne(1 - t / .6);
                    _bol.SX = _bol.SY = 1 - .2 * Sortant(t / .6);
                    break;
                case G.Four: ApresFour(t, dt); break;
                case G.Garniture:
                {
                    for (int j = 0; j < _bulles.Count; j++)
                    {
                        var b = _bulles[j];
                        double e = j == _choisie ? .85 * (1 + .35 * Sortant(t / .4)) : .85 * (1 - Sortant(t / .4));
                        double op = j == _choisie ? Borne(1 - (t - .15) / .3) : Borne(1 - t / .3);
                        foreach (var o in new[] { b.Halo, b.Fond, b.Item, b.Cadre }) { o.E = Math.Max(0, e); o.Op = Math.Min(o.Op, op); }
                    }
                    break;
                }
                case G.Bougies: break;
            }
        }

        /// <summary>Le geste est fini : on range ce qui ne sert plus.</summary>
        private void Range(Pas p)
        {
            switch (p.Geste)
            {
                case G.Verse: Enleve(_ingr); _ingr = null; break;
                case G.Oeuf:
                {
                    Enleve(_coqG); Enleve(_coqD); _coqG = _coqD = null;
                    _oeufs.Remove(_oeuf); Enleve(_oeuf); _oeuf = null;
                    bool dernier = _iPas + 1 >= _pas.Count || _pas.FindIndex(_iPas + 1, q => q.Geste == G.Oeuf) < 0;
                    if (dernier) { Enleve(_boite); _boite = null; foreach (var o in _oeufs) Enleve(o); _oeufs.Clear(); }
                    break;
                }
                case G.Melange: case G.Louche: Enleve(_outil); _outil = null; break;
                case G.Etale: Enleve(_outil); _outil = null; Enleve(_boule); _boule = null; break;
                case G.Moule:
                    if (_bol != null) { foreach (var m in _bol.Membres) Enleve(m.O); _bol = null; _jaunes.Clear(); }
                    _plat = new Groupe { X = IngX, Y = PlanY };
                    _plat.Ajoute(_moule); _plat.Ajoute(_moulePate);
                    break;
                case G.Garniture:
                    foreach (var b in _bulles) { Enleve(b.Halo); Enleve(b.Fond); Enleve(b.Item); Enleve(b.Cadre); }
                    _bulles.Clear();
                    break;
            }
        }

        private void ApresSaute(double t, double dt)
        {
            _feu.Op = Math.Max(0, _feu.Op - dt * 2);
            double tp = Borne(t / .2);
            _poele.Y = PoeleY - 40 * Math.Sin(Math.PI * tp); _poele.R = -6 * Math.Sin(Math.PI * tp);
            if (t < 1.0)
            {
                double k = Borne((t - .08) / .92);
                _plat.Y = PoeleY - 38 - 330 * 4 * k * (1 - k);
                _plat.SY = Math.Cos(2 * Math.PI * k); _plat.SX = 1;
            }
            else if (!_fait)
            {
                _fait = true; _plat.Y = PoeleY - 38; _plat.SY = 1;
                Ecris("Hop !", PoeleX - 40, PoeleY - 260, "#FFC21A", 66); Son("pof", 0);
                Etincelles(PoeleX - 10, PoeleY - 60, 8);
            }
            else if (t < 1.25) _plat.SY = 1 - .22 * Math.Sin(Math.PI * (t - 1) / .25);
            // le saladier s'en va, l'assiette arrive
            if (t > 1.2 && _bol != null)
            {
                _bolOp = Borne(1 - (t - 1.2) / .35); _bol.SX = _bol.SY = 1 - .2 * Sortant((t - 1.2) / .35);
                if (t > 1.6) { foreach (var m in _bol.Membres) Enleve(m.O); _bol = null; _jaunes.Clear(); }
            }
            if (t > 1.3)
            {
                if (_assiette == null) { _assiette = Pose(Devant, "assiette", BolX, PlanY); Son("pop", 0); }
                _assiette.E = Rebond((t - 1.3) / .5);
            }
            // la crêpe vole jusqu'à l'assiette
            if (t > 1.7)
            {
                if (_plat.Membres[0].O != null && Dedans.Objets.Contains(_plat.Membres[0].O)) Deplace(_plat, Objets);
                double k = Doux(Borne((t - 1.7) / .8));
                _plat.X = Mel(PoeleX, BolX, k); _plat.Y = Mel(PoeleY - 38, PlanY - 10, k) - 220 * Math.Sin(Math.PI * k); _plat.SY = 1;
                if (k >= 1 && _ecrit == false) { _ecrit = true; Son("pof", 0); Etincelles(BolX, PlanY - 30, 8); }
            }
        }

        private void ApresFour(double t, double dt)
        {
            double ko = Doux(Borne(t / .3)), kf = Doux(Borne((t - 1.2) / .3));
            _porte.SY = _porteLueur.SY = t < 1.2 ? Mel(1, .12, ko) : Mel(.12, 1, kf);
            _lueur.Op = _porteLueur.Op = Math.Max(0, _lueur.Op - dt * 1.2);
            double eFour = _recette == 1 ? .7 : .5;
            if (t > .3 && !_fait)
            {
                _fait = true;
                if (_recette == 1)
                {
                    // le gâteau est cuit : on le démoule
                    double x = _plat.X, y = _plat.Y;
                    foreach (var m in _plat.Membres) Enleve(m.O);
                    _plat = new Groupe { X = x, Y = y, SX = eFour, SY = eFour };
                    _plat.Ajoute(Four.Ajoute(Dessin("gateau")));
                }
                else _pCuite.O.Op = 1;
                _x0 = _plat.X; _y0 = _plat.Y;
            }
            if (t > .35)
            {
                if (Four.Objets.Contains(_plat.Membres[0].O)) Deplace(_plat, _recette == 1 ? Bol : Bol);
                double k = Doux(Borne((t - .35) / .85)), xb = BolX, yb = _recette == 1 ? PlanY : PlanY - 42, eb = _recette == 1 ? 1 : .85;
                _plat.X = Mel(_x0, xb, k); _plat.Y = Mel(_y0, yb, k) - 220 * Math.Sin(Math.PI * k); _plat.SX = _plat.SY = Mel(eFour, eb, k);
                if (k >= 1 && !_ecrit) { _ecrit = true; Ecris("Tadaa !", BolX, PlanY - 330, "#FFC21A", 66); Son("pop", 0); Etincelles(BolX, PlanY - 120, 12); }
            }
        }

        // ------------------------------------------------------------------
        //  Les bulles : ce qu'on met dessus
        // ------------------------------------------------------------------
        private void AvanceBulles(double dt)
        {
            bool vuUne = false;
            for (int j = 0; j < _bulles.Count; j++)
            {
                var b = _bulles[j];
                bool lu = _temps - _vu < .25 && Sq(_rx - b.X) + Sq(_ry - b.Y) < 120 * 120;
                if (lu) vuUne = true;
                b.Lu += ((lu ? 1 : 0) - b.Lu) * Math.Min(1, dt * 8);
                double e = .85 * Rebond((_tPas - .1 * j) / .5) * (1 + .06 * b.Lu);
                foreach (var o in new[] { b.Halo, b.Fond, b.Item, b.Cadre }) o.E = Math.Max(0, e);
                b.Halo.Op = b.Lu; b.Cadre.Op = b.Lu;
            }
            _regarde = vuUne;
            if (vuUne) _sansRegard = 0; else _sansRegard += dt;
            if (_tPas > 9 && _sansRegard > 6 && _temps >= _prochainRappel && !VoixOccupee() && _aDire.Count == 0) { Rappelle("Regarde ce que tu veux mettre !"); _prochainRappel = _temps + 14; }
            if (_tPas > .7 && _tPas - dt <= .7) RefaitZones();
        }

        // ------------------------------------------------------------------
        //  La fête, puis une autre recette
        // ------------------------------------------------------------------
        private void AvanceFete(double dt)
        {
            double t = _tPhase;
            double saut = t < 3 ? Math.Abs(Math.Sin(t * 6)) * 36 * (1 - t / 3) : 0;
            if (_invite != null) { _invite.Y = PlanY - saut; _invite.SX = _invite.SY = 1; }
            _chef.Y = PlanY - saut;
            if (t < 3 && Hasard() < dt * 4) Coeurs(Hasard() < .5 ? ChefX : IngX, PlanY - 220, 1);
            if (t > 2.2 && t - dt <= 2.2) { Etincelles(ChefX, PlanY - 200, 8); Etincelles(IngX, PlanY - 200, 8); }
            if (t > 6.5) { _phase = Phase.Rideau; _tPhase = 0; _fait = false; }
        }

        private void AvanceRideau(double dt)
        {
            if (_tPhase < .4) { _voile.Op = Borne(_tPhase / .4); return; }
            if (!_fait)
            {
                _fait = true; _faites++;
                Construit();
                MontreLeChoix();
                _phase = Phase.Rideau; _tPhase = .4;
            }
            _voile.Op = Borne(1 - (_tPhase - .4) / .45);
            foreach (var c in _cartes) { c.G.SX = c.G.SY = 0; c.G.Place(); }
            if (_tPhase > .85) { _voile.Op = 0; _phase = Phase.Choix; _tPhase = 0; RefaitZones(); }
        }

        // ------------------------------------------------------------------
        //  Chaque image
        // ------------------------------------------------------------------
        public override void Avance(double dt)
        {
            _temps += dt; _tPhase += dt;
            if (_aDire.Count > 0 && !VoixOccupee()) Dit(_aDire.Dequeue());
            _regarde = false;
            switch (_phase)
            {
                case Phase.Choix: AvanceChoix(dt); break;
                case Phase.Recette: AvancePas(dt); break;
                case Phase.Fete: AvanceFete(dt); break;
                case Phase.Rideau: AvanceRideau(dt); break;
            }
            _vuL += ((_regarde ? 1 : 0) - _vuL) * Math.Min(1, dt * 6);

            // le chef saute de joie après chaque geste
            _chefSaut += dt;
            if (_phase != Phase.Fete) _chef.Y = PlanY - (_chefSaut < .4 ? 30 * Math.Sin(Math.PI * _chefSaut / .4) : 0);
            _chef.Place();

            // le saladier et ce qu'il y a dedans
            if (_bol != null)
            {
                if (_bolArrive >= 0) { double a = _temps - _bolArrive; _bol.SX = _bol.SY = Rebond(a / .55); if (a > .8) { _bol.SX = _bol.SY = 1; _bolArrive = -1; } }
                _tas.SY = _tasE; _tas.SX = .55 + .45 * _tasE; _tas.O.Op = _tasE > .01 ? 1 : 0;
                _liquide.Y = -100 - 42 * _liq; _liquide.SX = _liquide.SY = .78 + .22 * _liq; _liquide.O.Op = _liq > .01 ? _liqOp : 0;
                foreach (var j in _jaunes) { j.Y = SurfaceBol(j.X) - PlanY + 2; j.SX = j.SY = .6 + .4 * _jauneOp; j.O.Op = _jauneOp; }
                _pate.O.Op = _pateOp; _pate.SX = _pate.SY = .8 + .2 * _pateOp;
                _bolOmbre.O.Op = Borne(1 - (PlanY - _bol.Y) / 40) * (_bol.R == 0 ? 1 : 0);
                _bol.Place();
                if (_bolOp < 1) foreach (var m in _bol.Membres) m.O.Op = Math.Min(m.O.Op, _bolOp);
            }
            if (_planche != null && _planchArrive >= 0)
            {
                double a = _temps - _planchArrive; _planche.E = Rebond(a / .55); if (_boule != null) _boule.E = Rebond((a - .2) / .55);
                if (a > 1) { _planche.E = 1; if (_boule != null) _boule.E = 1; _planchArrive = -1; }
            }

            // ce qui tombe sur le plat (les garnitures, les bougies)
            for (int i = _chutes.Count - 1; i >= 0; i--)
            {
                var c = _chutes[i]; double age = _temps - c.T0;
                if (age < 0) continue;
                c.M.Y = c.Y - 170 * (1 - Rebond(age / .6)); c.M.O.Op = Borne(age / .12);
                if (age > .9) { c.M.Y = c.Y; c.M.O.Op = 1; _chutes.RemoveAt(i); }
            }
            // l'ami goûte : il se penche vers le plat, le plat diminue
            if (_invite != null)
            {
                double a = _temps - _tMorsure;
                double l = a < .45 ? Math.Sin(Math.PI * a / .45) : 0;
                _invite.X = IngX + 60 * l; _invite.R = 10 * l;
                _invite.Place();
                if (_plat != null)
                {
                    _platF += (_platCible - _platF) * Math.Min(1, dt * 9);
                    _plat.SX = _plat.SY = _e0 * Math.Max(0, _platF);
                    if (_platCible == 0 && _platF < .05) foreach (var m in _plat.Membres) m.O.Op = 0;
                }
            }
            _plat?.Place();

            foreach (var b in _bacs.Values) b.Avance(dt);
            _poudre.Avance(dt); _vapeur.Avance(dt); _etincelles.Avance(dt); _coeurs.Avance(dt); _fumee.Avance(dt);
            AvanceMots(dt);
        }

        /// <summary>La hauteur de ce qu'il y a dans le saladier, à dx du milieu (pour y poser les jaunes d'œuf).</summary>
        private double SurfaceBol(double dx)
        {
            double y = PlanY - 70;
            if (_liq > .01) y = PlanY - 100 - 42 * _liq;
            if (_tasE > .01) { double k = Math.Max(0, 1 - dx * dx / (110.0 * 110)); y = Math.Min(y, PlanY - 142 - 60 * _tasE * k); }
            return y;
        }

        // ------------------------------------------------------------------
        //  Les zones (les cartes des recettes, les bulles), le banc d'essai
        // ------------------------------------------------------------------
        private readonly List<VecZone> _zones = new List<VecZone>();
        private int _etatZones;
        public override List<VecZone> Zones => _zones;
        public override int EtatDesZones => _etatZones;

        private void RefaitZones()
        {
            _zones.Clear();
            if (_phase == Phase.Choix && _choisi < 0 && _tPhase >= .7)
                for (int r = 0; r < _cartes.Count; r++) _zones.Add(new VecZone { Id = "r:" + r, X = _cartes[r].X - 170, Y = _cartes[r].Y - 170, L = 340, H = 340 });
            if (_phase == Phase.Recette && _iPas < _pas.Count && P.Geste == G.Garniture && _fini < 0 && _tPas >= .7)
                for (int j = 0; j < _bulles.Count; j++) _zones.Add(new VecZone { Id = "g:" + j, X = _bulles[j].X - 110, Y = _bulles[j].Y - 110, L = 220, H = 220 });
            _etatZones++;
        }

        public override void Appuie(string id)
        {
            if (id.StartsWith("r:") && _phase == Phase.Choix && _choisi < 0 && _tPhase >= .6)
            {
                _choisi = int.Parse(id.Substring(2)); _tChoisi = _tPhase;
                Son("pop", 0);
                RefaitZones();
            }
            else if (id.StartsWith("g:") && _phase == Phase.Recette && P.Geste == G.Garniture && _fini < 0 && _tPas >= .6)
            {
                int j = int.Parse(id.Substring(2));
                if (j < 0 || j >= _bulles.Count) return;
                _choisie = j; _u = 1;
            }
        }

        public override double Bruit
        {
            get
            {
                if (_phase != Phase.Recette || _fini >= 0) return 0;
                var g = P.Geste;
                if (g == G.Cuisson) return _vuL * .8;
                if (g == G.Four && _u > .48) return _vuL * .45;
                return 0;
            }
        }

        public override int Etapes => _phase == Phase.Recette || _phase == Phase.Fete ? _pas.Count : 0;
        public override int Etape => _phase == Phase.Fete ? _pas.Count : Math.Min(_pas.Count, _iPas + (_fini >= 0 ? 1 : 0));

        public override bool ProchaineCible(out double x, out double y)
        {
            x = W / 2; y = H / 2;
            if (_phase == Phase.Choix)
            {
                if (_choisi >= 0 || _tPhase < .8 || _cartes.Count < 3) return false;
                var c = _cartes[_faites % 3]; x = c.X; y = c.Y; return true;
            }
            if (_phase != Phase.Recette || _fini >= 0) return false;
            var p = P;
            if (p.Geste == G.Garniture)
            {
                if (_tPas < .8 || _bulles.Count == 0) return false;
                var b = _bulles[(_faites + _garnitures) % _bulles.Count]; x = b.X; y = b.Y; return true;
            }
            if (_tPas < .8 || _aDire.Count > 0 || !Cible(p, out x, out y, out _, out _)) return false;
            return true;
        }
    }
}

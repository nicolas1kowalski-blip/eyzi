using System;
using System.Collections.Generic;
using System.Linq;

namespace MesPremiersJeux.Games
{
    // ══════════════════════════════════════════════════════════════════════
    //  Le jeu « La course » (Jouer → Je regarde, ça bouge) : des petites
    //  voitures de course conduites par les peluches.
    //
    //  L'enfant choisit sa voiture (le nounours, le lapin, le canard ou le
    //  pingouin), le feu passe au vert, et sa voiture n'avance QUE quand elle
    //  la regarde : le décor défile alors derrière elle (le lointain, les
    //  arbres, la barrière, le bord de la route, chacun à sa vitesse). Les deux
    //  autres voitures partent devant, puis l'enfant les rattrape et les
    //  double (« Tut tut ! »). En chemin : des étoiles à attraper, un tremplin,
    //  une flaque. La ligne d'arrivée : la coupe, les confettis, et la course
    //  suivante sur un autre circuit (la campagne, la plage, la ville le soir).
    //
    //  Rien ne bouge sans le regard : les autres voitures n'avancent que quand
    //  la voiture de l'enfant avance (elles vont plus vite au début, moins
    //  ensuite : l'enfant gagne toujours). Pas d'échec possible.
    //  Ce que le moteur signale (par Demande) : rien ; il parle (Dit) et fait
    //  la fête (Bravo) lui-même.
    // ══════════════════════════════════════════════════════════════════════

    internal sealed class CourseMoteur : VecMoteur
    {
        private const double CarX = 470;                                   // la voiture de l'enfant, à l'écran
        private const double RouteHaut = 596, RouteBas = 856;
        private static readonly double[] VoieY = { 676, 760, 846 };        // le sol de chaque voie : au fond, au milieu, devant
        private static readonly double[] VoieE = { .72, .86, 1 };
        private const double VMax = 620, Accel = 950, Frein = 720;
        private const double Depart = 200;                                 // la ligne de départ (le nez des voitures juste derrière)

        public readonly VecCalque Ciel = new VecCalque(), Loin = new VecCalque(), Milieu = new VecCalque(), Bord = new VecCalque(), Piste = new VecCalque(),
            Voitures = new VecCalque(), Devant = new VecCalque(), Effets = new VecCalque(), Voile = new VecCalque();
        private readonly VecCalque[] _calques;
        public override VecCalque[] Calques => _calques;
        public override Dictionary<string, VecForme[]> Dessins => CourseArt.Dessins;
        protected override VecCalque CalqueDesMots => Effets;
        public override double Horizon => 520;

        /// <summary>Les voitures : clé, nom dit par la voix, carrosserie, clair, foncé, dessin du pilote, nom du pilote.</summary>
        public static readonly string[][] Autos = CourseArt.Listes["voitures"];
        public static readonly string[][] Circuits = CourseArt.Listes["circuits"];

        /// <summary>0, 1 ou 2 : la longueur de la course (l'application le règle avant chaque course).</summary>
        public int Niveau;
        public bool MancheReussie { get; private set; }

        private enum Phase { Choix, Feu, Course, Arrivee, Rideau }
        private Phase _phase = Phase.Choix;
        private double _tPhase;

        private sealed class Auto
        {
            public readonly Groupe G = new Groupe();
            public Membre Ombre, Halo, Faisceau, Dos, Pilote, Corps, RoueAr, RoueAv;
            public int Couleur, Voie;
            public double D, V, Angle, Lift, Tilt, Vol = -1, Atterrit = 9, Hop = 9, HaloOp;
            public double Boost, Fin;                // les autres : leur élan du début, leur allure ensuite
            public bool Doublee, Arrivee;
            public double X => G.X;
        }
        private readonly List<Auto> _choix = new List<Auto>();
        private readonly List<Auto> _autres = new List<Auto>();
        private Auto _moi;
        private int _couleur = -1, _circuit, _regardeChoix = -1;
        private double _L = 10000, _cam, _sansRegard, _prochainRappel, _sansChoix, _arret = -1;
        private bool _ouvert, _aBouge, _aditDevant, _aditDouble, _aSaute, _refait;
        private double _lift0, _tilt0;

        // le décor
        private sealed class Prop { public VecObjet O, Pales; public double M, F, Y, E, Tourne; }
        private readonly List<Prop> _props = new List<Prop>();
        private readonly List<VecObjet> _loins = new List<VecObjet>(), _barrieres = new List<VecObjet>(), _bords = new List<VecObjet>();
        private readonly List<KeyValuePair<VecObjet, double>> _nuages = new List<KeyValuePair<VecObjet, double>>();
        private readonly List<VecObjet> _tirets = new List<VecObjet>();
        // sur la route
        private VecObjet _portique, _portiqueTexte, _feu, _ligneDepart, _arrivee, _arriveeTexte, _ligneArrivee, _tremplin, _flaque, _coupe;
        private readonly VecObjet[] _lampes = new VecObjet[3];
        private double _wTremplin, _wFlaque, _coupeAge = -1;
        private bool _flaqueFaite;
        private sealed class Etoile { public VecObjet O; public double W, Y, Vol = -1, X0, Y0; public bool Prise; }
        private readonly List<Etoile> _etoiles = new List<Etoile>();
        private VecObjet _compteIcone, _compteTexte;
        private int _prises;
        // les effets
        private Bac _poussiere, _gouttes, _etincelles;
        private readonly List<Bac> _confettis = new List<Bac>();
        private readonly List<VecObjet> _vent = new List<VecObjet>();
        private VecObjet _voile;
        private double _poussiereT;

        public CourseMoteur(int graine = 0) : base(graine)
        {
            _calques = new[] { Ciel, Loin, Milieu, Bord, Piste, Voitures, Devant, Effets, Voile };
        }

        public override void Demarre(int scene = 0)
        {
            _circuit = Math.Max(0, Math.Min(Circuits.Length - 1, scene));
            Construit();
            MontreLeChoix();
            _ouvert = true;
        }

        // ------------------------------------------------------------------
        //  Le circuit
        // ------------------------------------------------------------------
        private string Cle => Circuits[_circuit][0];

        private void Construit()
        {
            foreach (var c in _calques) c.Vide();
            _props.Clear(); _loins.Clear(); _barrieres.Clear(); _bords.Clear(); _nuages.Clear(); _tirets.Clear();
            _etoiles.Clear(); _choix.Clear(); _autres.Clear(); _moi = null; _confettis.Clear(); _vent.Clear();
            _L = new[] { 10000.0, 14000, 18000 }[Math.Max(0, Math.Min(2, Niveau))];
            _cam = 0; _prises = 0; _flaqueFaite = false; _coupeAge = -1; _arret = -1;
            var ciel = CourseArt.Ciels[Cle];
            CielHaut = ciel[0]; CielBas = ciel[1]; Sol = ciel[2];
            bool nuit = Cle == "ville";

            // le ciel : le soleil (ou la lune et les étoiles), les nuages, une montgolfière, des oiseaux
            if (nuit)
            {
                Pose(Ciel, "v_lune", 1320, 140, 1);
                foreach (var (x, y) in new[] { (180.0, 90.0), (420, 160), (640, 70), (900, 130), (1100, 60), (1500, 260), (300, 260), (780, 230) }) Pose(Ciel, "etoile", x, y, Entre(.5, .9));
            }
            else
            {
                Pose(Ciel, "lueur", 1380, 120, .6); Pose(Ciel, "rayons", 1380, 120, .62); Pose(Ciel, "soleil", 1380, 120, .62);
                foreach (var (x, y, e) in new[] { (260.0, 120.0, .55), (820, 80, .42), (1700, 200, .5) }) _nuages.Add(new KeyValuePair<VecObjet, double>(Pose(Ciel, "nuage", x, y, e), x));
                foreach (var (x, y) in new[] { (560.0, 170.0), (606, 196), (1010, 150) }) Pose(Ciel, "oiseau", x, y, .8);
            }

            // le lointain (deux tuiles de 1600 qui se suivent)
            for (int k = 0; k < 2; k++) _loins.Add(Pose(Loin, Cle[0] + "_loin", k * 1600, 520));

            // le décor du milieu : des objets placés le long du circuit (ils défilent moins vite que la route)
            string[][] choix = Cle == "campagne"
                ? new[] { new[] { "c_arbre", "4" }, new[] { "c_sapin", "3" }, new[] { "c_moulin", "1" }, new[] { "c_vache", "2" }, new[] { "c_ferme", "1" }, new[] { "c_foin", "2" } }
                : Cle == "plage"
                ? new[] { new[] { "p_palmier", "4" }, new[] { "p_parasol", "2" }, new[] { "p_chateau", "2" }, new[] { "p_phare", "1" } }
                : new[] { new[] { "v_immeuble_a", "2" }, new[] { "v_immeuble_b", "2" }, new[] { "v_immeuble_c", "2" }, new[] { "v_arbre", "2" }, new[] { "v_lampadaire", "3" } };
            var sac = choix.SelectMany(c => Enumerable.Repeat(c[0], int.Parse(c[1]))).ToList();
            const double F = 0.45;
            string avant = null;
            for (double m = -200; m < 1800 + _L * F + 900; m += Entre(300, 560))
            {
                string d; int garde = 0;
                do d = sac[_alea.Next(sac.Count)]; while (d == avant && ++garde < 10);
                avant = d;
                double y = Entre(560, 588), e = Entre(.62, .8);
                var p = new Prop { M = m, F = F, Y = y, E = e };
                p.O = Pose(Milieu, d, m, y, e);
                if (_alea.NextDouble() < .5 && d != "c_moulin") p.O.SX = -e;     // l'un regarde à gauche, l'autre à droite
                if (d == "c_moulin") { p.Pales = Pose(Milieu, "c_pales", m, y - 250 * e, e); p.Tourne = Entre(0, 90); }
                _props.Add(p);
            }
            if (Cle == "campagne") _props.Add(new Prop { O = Pose(Ciel, "c_montgolfiere", 1100, 230, .7), M = 1100, F = .12, Y = 230, E = .7 });

            // la barrière au fond de la route, la route et ses lignes, le bord devant
            for (int k = 0; k < 9; k++) _barrieres.Add(Pose(Bord, "r_barriere", k * 240, RouteHaut));
            Pose(Piste, "r_route", 0, RouteHaut);
            _tirets.Add(Ligne(Piste, RouteHaut + 6, 14, "#FF4B4B", 0, 0));
            _tirets.Add(Ligne(Piste, RouteHaut + 6, 14, "#FFFFFF", 3, 3));
            _tirets.Add(Ligne(Piste, 718, 8, "#FFFFFF", 6, 6)); _tirets[2].Op = .75;
            _tirets.Add(Ligne(Piste, 803, 8, "#FFFFFF", 6, 6)); _tirets[3].Op = .75;
            _tirets.Add(Ligne(Piste, RouteBas - 4, 14, "#FF4B4B", 0, 0));
            _tirets.Add(Ligne(Piste, RouteBas - 4, 14, "#FFFFFF", 3, 3));
            for (int k = 0; k < 6; k++) _bords.Add(Pose(Devant, Cle[0] + "_bord", k * 400, RouteBas));

            // le départ : le portique, le feu, la ligne blanche
            _portique = Pose(Bord, "r_portique", Depart, RouteHaut);
            _portiqueTexte = Bord.Ajoute(new VecObjet { Genre = VecGenre.Texte, Texte = "DÉPART", Taille = 50, Couleur = "#FFFFFF" }.En(Depart, RouteHaut - 283));
            _feu = Pose(Bord, "r_feu", Depart, RouteHaut);
            string[] lampes = { "#FF3B3B", "#FFA51F", "#2FE06A" };
            for (int k = 0; k < 3; k++) { _lampes[k] = Pose(Bord, "r_lampe", Depart, RouteHaut - 190 + 51 * k, 1, "c", lampes[k]); _lampes[k].Op = 0; }
            _ligneDepart = Pose(Piste, "r_ligne_depart", Depart, RouteHaut);
            // l'arrivée
            _arrivee = Pose(Bord, "r_portique_arrivee", _L + Depart, RouteHaut);
            _arriveeTexte = Bord.Ajoute(new VecObjet { Genre = VecGenre.Texte, Texte = "ARRIVÉE", Taille = 44, Couleur = "#FF4B4B" }.En(_L + Depart, RouteHaut - 283));
            _ligneArrivee = Pose(Piste, "r_ligne_arrivee", _L + Depart, RouteHaut);
            // le tremplin et la flaque, sur la voie de devant ; les étoiles, par trois
            _wTremplin = _L * .4; _wFlaque = _L * .66;
            _tremplin = Pose(Piste, "r_tremplin", 0, VoieY[2]);
            _flaque = Pose(Piste, "r_flaque", 0, VoieY[2] - 6);
            foreach (double f in new[] { .16, .54, .86 })
                for (int k = 0; k < 3; k++)
                {
                    double y = VoieY[2] - 150 - (k == 1 ? 34 : 0);
                    _etoiles.Add(new Etoile { W = _L * f + k * 170, Y = y, O = Pose(Piste, "c_etoile", 0, y, .9) });
                }

            // les effets
            _poussiere = new Bac(this, Effets, "poussiere", 24);
            _gouttes = new Bac(this, Effets, "goutte", 30);
            _etincelles = new Bac(this, Effets, "etoile", 30);
            for (int k = 0; k < 3; k++) { var v = Effets.Ajoute(new VecObjet { Genre = VecGenre.Ligne, Couleur = "#FFFFFF", Epaisseur = 7, Points = new double[] { 0, 0, 120, 0 }, Op = 0 }); _vent.Add(v); }
            foreach (var c in new[] { "r", "b", "j", "v" }) _confettis.Add(new Bac(this, Effets, "confetti_" + c, 24));
            _coupe = Pose(Effets, "coupe", 0, 0, 0); _coupe.Op = 0;
            _compteIcone = Pose(Effets, "c_etoile", 70, 74, .7); _compteIcone.Op = 0;
            _compteTexte = Effets.Ajoute(new VecObjet { Genre = VecGenre.Texte, Texte = "0", Taille = 54, Couleur = "#FFD23D", Op = 0 }.En(132, 76));
            _voile = Voile.Ajoute(new VecObjet { Genre = VecGenre.Plein, Couleur = "#FFFFFF", Points = new double[] { 0, 0, W, 0, W, H, 0, H }, Op = 0 });
            Defile();
        }

        private VecObjet Ligne(VecCalque c, double y, double ep, string couleur, double tiret, double espace)
            => c.Ajoute(new VecObjet { Genre = VecGenre.Ligne, Couleur = couleur, Epaisseur = ep, Tiret = tiret, Espace = espace, Points = new double[] { -60, 0, W + 60, 0 } }.En(0, y));

        // ------------------------------------------------------------------
        //  Les voitures
        // ------------------------------------------------------------------
        private Auto NouvelleAuto(int couleur)
        {
            var v = Autos[couleur];
            var teinte = new[] { "carro", v[2], "clair", v[3], "fonce", v[4] };
            var a = new Auto { Couleur = couleur };
            a.Ombre = a.G.Ajoute(Pose(Voitures, "v_ombre", 0, 0));
            a.Halo = a.G.Ajoute(Pose(Voitures, "v_halo", 0, 0)); a.Halo.O.Op = 0;
            a.Faisceau = a.G.Ajoute(Pose(Voitures, "v_faisceau", 0, 0)); a.Faisceau.O.Op = Cle == "ville" ? 1 : 0;
            a.Dos = a.G.Ajoute(Pose(Voitures, "v_dos", 0, 0));
            a.Pilote = a.G.Ajoute(Pose(Voitures, v[5], 0, 0), -46, -62, .64);
            a.Corps = a.G.Ajoute(Pose(Voitures, "v_corps", 0, 0, 1, teinte));
            a.RoueAr = a.G.Ajoute(Pose(Voitures, "v_roue", 0, 0, 1, teinte), -112, -44);
            a.RoueAv = a.G.Ajoute(Pose(Voitures, "v_roue", 0, 0, 1, teinte), 118, -44);
            return a;
        }

        private void MontreLeChoix()
        {
            _phase = Phase.Choix; _tPhase = 0; _sansChoix = 0; _regardeChoix = -1;
            Voitures.Vide(); _choix.Clear();
            for (int k = 0; k < Autos.Length; k++)
            {
                var a = NouvelleAuto(k);
                a.Voie = 2; a.Hop = -0.15 * k;
                a.G.X = 220 + k * 387; a.G.Y = 800; a.G.SX = a.G.SY = .8;
                _choix.Add(a);
            }
            foreach (var t in new[] { _compteIcone, _compteTexte }) t.Op = 0;
            Dit(_couleur < 0 ? "On fait une course ! Choisis ta voiture : la rouge, la bleue, la verte ou la jaune ?" : "Choisis ta voiture !");
            Son("pop", 0);
            RefaitZones();
        }

        private readonly List<VecZone> _zones = new List<VecZone>();
        private int _etatZones;
        public override List<VecZone> Zones => _zones;
        public override int EtatDesZones => _etatZones;
        private void RefaitZones()
        {
            _zones.Clear();
            if (_phase == Phase.Choix && _tPhase > 0.6)
                foreach (var a in _choix) _zones.Add(new VecZone { Id = "v:" + a.Couleur, X = a.G.X - 165, Y = 800 - 200, L = 330, H = 192 /* s'arrête au-dessus du petit « Parler » */ });
            _etatZones++;
        }

        public override void Appuie(string id)
        {
            if (_phase != Phase.Choix || id == null || !id.StartsWith("v:") || !int.TryParse(id.Substring(2), out int k)) return;
            Choisit(k);
        }

        private void Choisit(int k)
        {
            _couleur = k;
            var v = Autos[k];
            Dit("La voiture " + v[1] + " de " + v[6] + " ! Regarde-la bien : quand tu la regardes, elle avance !");
            Son("klaxon", 0);
            Ecris("Vroum !", 470, 520, v[2], 76);
            PrepareLaCourse();
        }

        /// <summary>Les trois voitures sur la ligne : les deux autres au fond et au milieu, celle de l'enfant devant.</summary>
        private void PrepareLaCourse()
        {
            Voitures.Vide(); _choix.Clear(); _autres.Clear();
            int[] rivaux = { (_couleur + 1) % Autos.Length, (_couleur + 2) % Autos.Length };
            // la grille en quinconce : celle du fond part 280 devant, celle du milieu 140 devant.
            // Chacune a un élan au début (b), puis une allure plus lente (f) choisie pour que l'enfant la double
            // au moment voulu (q, en part de la course) : l0/L + 0,15 (1,5 b − 2 + f/2) = (q − 0,3)(1 − f).
            double[][] grille = { new[] { 280, 1.35, .78 }, new[] { 140, 1.25, .5 } };   // avance au départ, élan, moment où on la double
            for (int i = 0; i < 2; i++)
            {
                var a = NouvelleAuto(rivaux[i]);
                double l0 = grille[i][0], b = grille[i][1], k = grille[i][2] - .3;
                a.Voie = i; a.D = l0; a.Boost = b; a.Fin = Borne((k + .3 - .225 * b - l0 / _L) / (.075 + k), .5, .95);
                _autres.Add(a);
            }
            _moi = NouvelleAuto(_couleur); _moi.Voie = 2;
            _cam = 0; _aSaute = false; _aBouge = false; _aditDevant = false; _aditDouble = false; _sansRegard = 0; _prochainRappel = 0;
            _phase = Phase.Feu; _tPhase = 0; _tFeu = -0.01;
            for (int k = 0; k < 3; k++) _lampes[k].Op = 0;
            RefaitZones();
            Defile();
        }

        /// <summary>L'allure d'une autre voiture par rapport à celle de l'enfant : plus vite au début, puis moins (l'enfant la double au milieu ou aux quatre cinquièmes).</summary>
        private double Allure(Auto a)
        {
            double u = _moi.D / _L;
            if (u < .15) return a.Boost;
            if (u < .3) return Mel(a.Boost, a.Fin, (u - .15) / .15);
            return a.Fin;
        }

        private bool Regarde(Auto a)
        {
            if (a == null || _temps - _vu > 0.35) return false;
            double e = a.G.SX;
            return Math.Abs(_rx - a.G.X) < 250 * e && _ry > a.G.Y - 250 * e && _ry < a.G.Y + 70;
        }

        // ------------------------------------------------------------------
        //  Une image de plus
        // ------------------------------------------------------------------
        public override void Avance(double dt)
        {
            if (!_ouvert) return;
            dt = Math.Min(dt, 0.05);
            _temps += dt; _tPhase += dt;

            switch (_phase)
            {
                case Phase.Choix: AvanceChoix(dt); break;
                case Phase.Feu: AvanceFeu(dt); break;
                case Phase.Course: AvanceCourse(dt); break;
                case Phase.Arrivee: AvanceArrivee(dt); break;
                case Phase.Rideau: AvanceRideau(dt); break;
            }

            if (_phase != Phase.Choix) { foreach (var a in _autres) PlaceAuto(a, dt); if (_moi != null) PlaceAuto(_moi, dt); }
            Defile();
            AvanceEtoiles(dt);
            _poussiere.Avance(dt); _gouttes.Avance(dt); _etincelles.Avance(dt);
            foreach (var b in _confettis) b.Avance(dt);
            AvanceMots(dt);
        }

        private void AvanceChoix(double dt)
        {
            _sansChoix += dt;
            if (_tPhase > 0.6 && _tPhase - dt <= 0.6) RefaitZones();
            int vu = -1;
            for (int k = 0; k < _choix.Count; k++)
            {
                var a = _choix[k];
                a.Hop += dt;
                bool regarde = _temps - _vu < 0.35 && Math.Abs(_rx - a.G.X) < 165 && _ry > 600 && _ry < 830;
                if (regarde) vu = k;
                a.HaloOp = Vers(a.HaloOp, regarde ? 1 : 0, 5, dt);
                double saut = a.Hop >= 0 && a.Hop < 0.5 ? -46 * Math.Sin(a.Hop / 0.5 * Math.PI) : 0;
                a.G.Y = 800 + saut; a.G.R = 0;
                a.Halo.O.Op = a.HaloOp;
                a.G.Place();
                a.Ombre.O.Y = 800;
            }
            if (vu != _regardeChoix) { _regardeChoix = vu; if (vu >= 0) Son("note", vu + 2); }
            // personne ne choisit : les voitures sautent l'une après l'autre, et la voix redemande
            if (_sansChoix > 11 && !VoixOccupee())
            {
                _sansChoix = 0;
                for (int k = 0; k < _choix.Count; k++) _choix[k].Hop = -0.25 * k;
                Rappelle("Quelle voiture veux-tu ? La rouge, la bleue, la verte ou la jaune ?");
            }
        }

        private void AvanceFeu(double dt)
        {
            // on attend que la voix ait fini, puis rouge, orange, vert
            if (_tPhase < 1.2 || (VoixOccupee() && _tPhase < 9)) { _tFeu = -0.01; return; }
            double avant = _tFeu; _tFeu += dt;
            for (int k = 0; k < 3; k++)
            {
                double t0 = k * 0.9;
                if (avant < t0 && _tFeu >= t0)
                {
                    for (int j = 0; j < 3; j++) _lampes[j].Op = j == k ? 1 : 0;
                    if (k < 2) { Son("note", k * 2); Ecris(k == 0 ? "Prêt ?" : "Attention…", 800, 250, k == 0 ? "#FF4B4B" : "#FFA51F", 70); }
                    else { Son("sifflet", 0); Ecris("Partez !", 800, 250, "#2FE06A", 96); _phase = Phase.Course; _tPhase = 0; }
                }
            }
        }
        private double _tFeu;

        private void AvanceCourse(double dt)
        {
            bool regarde = Regarde(_moi);
            if (_moi.Vol >= 0) { }                                             // en l'air : elle garde son élan
            else if (regarde) _moi.V = Math.Min(VMax, _moi.V + Accel * dt);
            else _moi.V = Math.Max(0, _moi.V - Frein * dt);
            if (_moi.V > 0 && !_aBouge) { _aBouge = true; Ecris("Vroum !", CarX + 60, 560, Autos[_couleur][2], 70); }
            _moi.D += _moi.V * dt;
            foreach (var a in _autres) { a.V = _moi.V * Allure(a); a.D += a.V * dt; }
            _cam = _moi.D;

            // l'invitation : la voiture attend le regard (elle brille, puis klaxonne et saute)
            if (regarde) _sansRegard = 0; else _sansRegard += dt;
            _moi.HaloOp = Vers(_moi.HaloOp, _sansRegard > 3 ? .9 : 0, 3, dt);
            if (_sansRegard > 6.5 && _temps > _prochainRappel && !VoixOccupee())
            {
                _prochainRappel = _temps + 14;
                _moi.Hop = 0; if (PeutRappeler()) Son("klaxon", 0);      // pas de klaxon non plus quand on ne rappelle plus
                Rappelle(Rappels[_alea.Next(Rappels.Length)]);
            }

            // les autres sont devant (au début), puis on les double
            if (!_aditDevant && _moi.D > _L * .12 && !VoixOccupee())
            {
                _aditDevant = true;
                Dit(Autos[_autres[0].Couleur][6] + " et " + Autos[_autres[1].Couleur][6] + " sont devant ! Regarde ta voiture pour les rattraper !");
            }
            foreach (var a in _autres)
                if (!a.Doublee && _moi.D > a.D + 30)
                {
                    a.Doublee = true;
                    Son("klaxon", 0);
                    Ecris("Tut tut !", CarX + 120, 560, "#FFFFFF", 64);
                    if (!_aditDouble) { _aditDouble = true; Dit("Tu dépasses " + Autos[a.Couleur][6] + " !"); }
                }

            // le tremplin : les roues montent la pente l'une après l'autre ; quand celles de derrière quittent le haut, on s'envole
            const double Pente = 70.0 / 240;
            double wr = _moi.D - 112 - _wTremplin, wf = _moi.D + 118 - _wTremplin;
            if (_moi.Vol < 0 && !_aSaute)
            {
                if (wf >= 0 && wr < 240)
                {
                    double hr = wr < 0 ? 0 : Pente * wr, hf = wf <= 240 ? Pente * wf : hr + Pente * 230;
                    _moi.Lift = (hr + hf) / 2; _moi.Tilt = -Math.Atan2(hf - hr, 230) * 180 / Math.PI;
                }
                else if (wr >= 240)
                {
                    _aSaute = true; _moi.Vol = 0; _lift0 = _moi.Lift; _tilt0 = _moi.Tilt; _moi.V = Math.Max(_moi.V, 400);
                    Son("lancer", 0); Ecris("Youpi !", CarX + 40, 440, "#FFD23D", 88);
                }
            }
            if (_moi.Vol >= 0)
            {
                _moi.Vol += dt;
                double t = _moi.Vol;
                _moi.Lift = _lift0 + 520 * t - 820 * t * t;
                _moi.Tilt = Mel(_tilt0, 8, Borne(t / 0.78));
                if (_moi.Lift <= 0)
                {
                    _moi.Lift = 0; _moi.Tilt = 0; _moi.Vol = -1; _moi.Atterrit = 0;
                    Son("pof", 0);
                    for (int n = 0; n < 8; n++) _poussiere.Lance(CarX + Entre(-160, 160), VoieY[2] - 10, Entre(-260, 60), Entre(-160, -40), 120, 0.7, Entre(.8, 1.3), .6);
                    for (int n = 0; n < 8; n++) _etincelles.Lance(CarX + Entre(-120, 120), VoieY[2] - 160, Entre(-300, 300), Entre(-420, -160), 700, 0.9, Entre(1.2, 1.8), 0, Entre(-200, 200));
                }
            }
            else if (_aSaute || wf < 0) { _moi.Lift = 0; _moi.Tilt = 0; }

            // la flaque : plouf !
            if (!_flaqueFaite && _moi.D >= _wFlaque)
            {
                _flaqueFaite = true;
                Son("plouf", 0); Ecris("Splash !", CarX + 80, 560, "#48B0F8", 76);
                for (int n = 0; n < 22; n++) _gouttes.Lance(CarX + Entre(-130, 130), VoieY[2] - 14, Entre(-360, 360), Entre(-620, -260), 1500, 0.9, Entre(1.2, 2));
            }

            // la poussière derrière les roues quand on va vite
            _poussiereT += dt;
            if (_moi.V > VMax * .55 && _moi.Vol < 0 && _poussiereT > 0.09)
            {
                _poussiereT = 0;
                _poussiere.Lance(CarX - 150, VoieY[2] - 14, Entre(-320, -200), Entre(-60, -10), 0, 0.55, Entre(.6, 1), .9);
            }

            // la ligne d'arrivée
            if (_moi.D + 190 >= _L + Depart)
            {
                _phase = Phase.Arrivee; _tPhase = 0;
                MancheReussie = true; Reussites++;
                _moi.V = Math.Max(_moi.V, 360);
                Son("sifflet", 0);
                Ecris("Gagné !", 800, 300, "#FFD23D", 120);
                for (int n = 0; n < 90; n++) _confettis[n % 4].Lance(Entre(0, W), Entre(-60, 0), Entre(-60, 60), Entre(80, 240), 160, Entre(2.6, 3.6), Entre(1, 1.6), 0, Entre(-300, 300));
                Dit("Bravo ! Tu as gagné la course !");
                Bravo();
            }
        }

        private void AvanceArrivee(double dt)
        {
            // la voiture de l'enfant s'arrête doucement après la ligne ; les autres arrivent derrière
            _moi.V = Math.Max(0, _moi.V - 300 * dt);
            _moi.D += _moi.V * dt;
            _cam = _moi.D;
            foreach (var a in _autres)
            {
                double cible = _moi.D - (a.Voie == 1 ? 360 : 150);      // elles viennent se ranger derrière la gagnante
                a.V = Borne(Math.Min(a.V + 600 * dt, (cible - a.D) * 2.2), 0, 460);
                a.D += a.V * dt;
                if (!a.Arrivee && a.D + 190 >= _L + Depart) { a.Arrivee = true; Son("note", 1); }
            }
            _moi.HaloOp = Vers(_moi.HaloOp, 0, 3, dt);
            if (_moi.V <= 0 && _coupeAge < 0) { _coupeAge = 0; Son("pof", 0); for (int n = 0; n < 14; n++) _etincelles.Lance(CarX + Entre(-80, 80), VoieY[2] - 300, Entre(-320, 320), Entre(-460, -160), 700, 1.1, Entre(1.2, 2), 0, Entre(-200, 200)); }
            if (_coupeAge >= 0)
            {
                _coupeAge += dt;
                _coupe.Op = 1; _coupe.X = _moi.G.X - 46; _coupe.Y = VoieY[2] - 262 + 4 * Math.Sin(_coupeAge * 3) * Math.Max(0, 1 - _coupeAge / 3);
                _coupe.E = .8 * (_coupeAge < 0.6 ? Rebond(_coupeAge / 0.6) : 1);
            }
            // la course suivante, sur un autre circuit
            if (_tPhase > 8 && !VoixOccupee()) { _phase = Phase.Rideau; _tPhase = 0; _refait = false; }
        }

        private void AvanceRideau(double dt)
        {
            // le blanc monte, on change de circuit derrière, puis le blanc s'en va
            if (_tPhase < 0.4) { _voile.Op = Borne(_tPhase / 0.4); return; }
            if (!_refait)
            {
                _refait = true;
                _circuit = (_circuit + 1) % Circuits.Length;
                Construit();
                PrepareLaCourse();
                _phase = Phase.Rideau; _tPhase = 0.4;
                Dit("Une nouvelle course, à " + Circuits[_circuit][1] + " ! Regarde ta voiture pour la faire avancer !");
            }
            _voile.Op = Borne(1 - (_tPhase - 0.4) / 0.45);
            if (_tPhase > 0.85) { _voile.Op = 0; _phase = Phase.Feu; _tPhase = 0; _refait = false; }
        }

        private void PlaceAuto(Auto a, double dt)
        {
            double e = VoieE[a.Voie], sol = VoieY[a.Voie];
            double x = a == _moi ? CarX + (_moi.D - _cam) : CarX + (a.D - _cam);
            a.Angle += a.V * dt / (44 * e) * 180 / Math.PI;
            a.Hop += dt; a.Atterrit += dt;
            double hop = a.Hop < 0.6 ? 60 * Math.Sin(a.Hop / 0.6 * Math.PI) : 0;
            double vib = a.V > 0 ? 2.2 * Math.Sin(a.D * 0.06) * a.V / VMax : 0;
            double ecrase = a.Atterrit < 0.35 ? Math.Sin(a.Atterrit / 0.35 * Math.PI) : 0;
            a.G.X = x; a.G.Y = sol - (a.Lift + hop) * e + vib; a.G.R = a.Tilt;
            a.G.SX = e * (1 + .06 * ecrase); a.G.SY = e * (1 - .08 * ecrase);
            a.RoueAr.R = a.Angle; a.RoueAv.R = a.Angle;
            a.Pilote.Y = -62 - 3 * Math.Abs(Math.Sin(a.D * 0.03)) * Math.Min(1, a.V / VMax);
            a.Halo.O.Op = a.HaloOp;
            a.G.Place();
            // l'ombre reste par terre, plus petite quand la voiture est en l'air
            double haut = (a.Lift + hop) / 200;
            a.Ombre.O.X = x; a.Ombre.O.Y = sol; a.Ombre.O.R = 0;
            a.Ombre.O.SX = e * (1 - .45 * Borne(haut)); a.Ombre.O.SY = e * (1 - .45 * Borne(haut));
            a.Ombre.O.Op = 1 - .5 * Borne(haut);
            bool ecran = x > -300 && x < W + 300;
            foreach (var m in a.G.Membres) if (m != a.Halo && m != a.Faisceau) m.O.Op = ecran ? (m == a.Ombre ? a.Ombre.O.Op : 1) : 0;
            a.Faisceau.O.Op = ecran && Cle == "ville" ? 1 : 0;
        }

        /// <summary>Fait défiler le décor : chaque plan à sa vitesse.</summary>
        private void Defile()
        {
            double c = _cam;
            for (int k = 0; k < _loins.Count; k++) _loins[k].X = -Mod(c * 0.08, 1600) + k * 1600;
            foreach (var n in _nuages) n.Key.X = Mod(n.Value - c * 0.03 + 300, 2200) - 300;
            foreach (var p in _props)
            {
                double x = p.M - c * p.F;
                bool vu = x > -400 && x < W + 400;
                p.O.X = x; p.O.Op = vu ? 1 : 0;
                if (p.Pales != null) { p.Pales.X = x; p.Pales.Op = p.O.Op; p.Pales.R = p.Tourne + c * 0.12; }
            }
            double ob = Mod(c, 240);
            for (int k = 0; k < _barrieres.Count; k++) _barrieres[k].X = -ob + (k - 1) * 240;
            double od = Mod(c * 1.15, 400);
            for (int k = 0; k < _bords.Count; k++) _bords[k].X = -od + (k - 1) * 400;
            // les tirets de la route : le motif glisse vers la gauche
            foreach (var t in _tirets) if (t.Tiret > 0) t.Decalage = Mod(c / t.Epaisseur, t.Tiret + t.Espace);
            // ce qui est posé sur la route
            double Ecran(double w) => CarX + (w - c);
            foreach (var o in new[] { _portique, _portiqueTexte, _feu, _ligneDepart }) { o.X = Ecran(Depart); }
            for (int k = 0; k < 3; k++) _lampes[k].X = Ecran(Depart);
            foreach (var o in new[] { _arrivee, _arriveeTexte, _ligneArrivee }) o.X = Ecran(_L + Depart);
            _tremplin.X = Ecran(_wTremplin); _flaque.X = Ecran(_wFlaque);
            foreach (var o in new[] { _portique, _portiqueTexte, _feu, _ligneDepart, _arrivee, _arriveeTexte, _ligneArrivee, _tremplin, _flaque })
                o.Op = o.X > -500 && o.X < W + 500 ? 1 : 0;
            for (int k = 0; k < 3; k++) if (!(_lampes[k].X > -500 && _lampes[k].X < W + 500)) _lampes[k].Op = 0;
            // le vent derrière la voiture quand elle va vite
            double vite = _moi == null || _phase == Phase.Choix ? 0 : Borne((_moi.V - VMax * .5) / (VMax * .5));
            for (int k = 0; k < _vent.Count; k++)
            {
                var v = _vent[k];
                v.X = CarX - 380 - 60 * k + 30 * Math.Sin(_temps * 7 + k); v.Y = (_moi?.G.Y ?? 0) - 70 - 46 * k;
                v.Op = vite * .7;
            }
        }

        private void AvanceEtoiles(double dt)
        {
            bool course = _phase == Phase.Course || _phase == Phase.Arrivee;
            _compteIcone.Op = _compteTexte.Op = course ? 1 : 0;
            foreach (var s in _etoiles)
            {
                if (s.Prise)
                {
                    if (s.Vol < 0) continue;
                    s.Vol += dt;
                    double u = Borne(s.Vol / 0.6), d = Doux(u);
                    s.O.X = Mel(s.X0, 70, d); s.O.Y = Mel(s.Y0, 74, d) - 120 * Math.Sin(Math.PI * u); s.O.E = Mel(.9, .5, d);
                    if (u >= 1)
                    {
                        s.Vol = -1; s.O.Op = 0;
                        _prises++; _compteTexte.Texte = _prises.ToString(); _compteTexte.Etat++;
                        _compteIcone.E = .9;
                        Son("note", Math.Min(7, _prises));
                    }
                    continue;
                }
                double x = CarX + (s.W - _cam);
                s.O.X = x; s.O.Y = s.Y; s.O.Op = x > -200 && x < W + 200 ? 1 : 0;
                // la voiture passe dessus : l'étoile s'envole vers le compteur
                if (_moi != null && course && _moi.D + 150 >= s.W)
                {
                    s.Prise = true; s.Vol = 0; s.X0 = x; s.Y0 = s.Y;
                    Son("pop", 0);
                    for (int n = 0; n < 5; n++) _etincelles.Lance(x, s.Y, Entre(-200, 200), Entre(-260, -60), 500, 0.6, Entre(.9, 1.3), 0, Entre(-200, 200));
                }
            }
            if (_compteIcone.E > .7) _compteIcone.E = Math.Max(.7, _compteIcone.E - dt * .8);
        }

        private static readonly string[] Rappels =
        {
            "Regarde ta voiture : elle va avancer !",
            "Ta voiture t'attend ! Regarde-la !",
            "Vroum ! Regarde ta voiture pour la faire rouler !",
        };

        private static double Mod(double a, double b) { double r = a % b; return r < 0 ? r + b : r; }
        private static double Vers(double v, double cible, double vitesse, double dt)
        {
            double pas = vitesse * dt;
            return Math.Abs(cible - v) <= pas ? cible : v + Math.Sign(cible - v) * pas;
        }

        /// <summary>Le bruit du moteur : il gronde quand la voiture roule, se tait quand elle s'arrête.</summary>
        public override double Bruit => _moi == null || _phase == Phase.Choix ? 0 : Borne(_moi.V / VMax) * .9;
        public override int Etapes => _phase == Phase.Course || _phase == Phase.Arrivee ? 5 : 0;
        public override int Etape => _moi == null ? 0 : (int)Math.Min(5, Math.Floor(5 * _moi.D / _L));

        public override bool ProchaineCible(out double x, out double y)
        {
            x = 800; y = 420;
            if (_phase == Phase.Choix) { if (_tPhase < 0.8 || _choix.Count < 2) return false; x = _choix[1].G.X; y = 720; return true; }
            if (_moi == null || _phase == Phase.Arrivee || _phase == Phase.Rideau) return false;
            x = _moi.G.X + 10; y = _moi.G.Y - 100; return true;
        }
    }

}

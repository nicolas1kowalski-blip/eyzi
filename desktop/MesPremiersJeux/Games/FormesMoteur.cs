using System;
using System.Collections.Generic;

namespace MesPremiersJeux.Games
{
    // ══════════════════════════════════════════════════════════════════════
    //  Le décor animé de l'activité « Les formes » (Apprendre) : Gloup, le
    //  petit monstre des formes, dans un pré.
    //
    //  Gloup a faim : sa bouche grande ouverte a la forme de ce qu'il veut
    //  (un rond, un triangle…). En bas, deux à quatre cartes montrent chacune
    //  une forme rigolote ; c'est elles que l'enfant choisit du regard. La
    //  bonne forme saute dans la bouche, y rentre pile, et Gloup mâche.
    //  L'activité (ShapesGame.cs) choisit les formes et parle.
    //
    //  Rien ne bouge tout seul (la tablette chauffe) : Gloup ne s'anime que
    //  quand l'enfant le regarde (ses yeux suivent le regard) ou répond.
    //  Ce que le moteur signale à l'activité (par Demande) : « choix:2 » — la
    //  carte choisie, de gauche à droite.
    // ══════════════════════════════════════════════════════════════════════

    internal sealed class FormesMoteur : VecMoteur
    {
        private const double GX = 800, GY = 612;                // les pieds de Gloup
        private const double BoucheY = -160, BoucheE = 0.85;    // sa bouche, dans son repère
        private const double CarteY = 766, CarteE = 0.88;        // les cartes, et la forme dessus
        private const double OeilX = 88, OeilY = -322;
        private const double MiamX = GX, MiamY = GY + BoucheY;     // la bouche, dans la scène

        public readonly VecCalque Fond = new VecCalque(), Monstre = new VecCalque(), Cartes = new VecCalque(), Vol = new VecCalque(), Effets = new VecCalque();
        private readonly VecCalque[] _calques;
        public override VecCalque[] Calques => _calques;
        public override Dictionary<string, VecForme[]> Dessins => FormesArt.Dessins;
        protected override VecCalque CalqueDesMots => Effets;
        public override double Horizon => 560;

        /// <summary>Les formes, dans l'ordre de FormesArt (« rond », « carre »…).</summary>
        public static readonly string[] Cles = { "rond", "carre", "triangle", "rectangle", "etoile", "coeur", "losange" };

        private sealed class Carte
        {
            public VecObjet Halo, Fond, Forme, Voile, Cadre;
            public string Cle;
            public double X, Arrive, Secoue = 9, Saute = 9, Halo0;
            public bool Refusee, Partie;
            public IEnumerable<VecObjet> Tous() { yield return Halo; yield return Fond; if (!Partie) yield return Forme; yield return Voile; yield return Cadre; }
        }
        private readonly List<Carte> _cartes = new List<Carte>();

        private readonly Groupe _gloup = new Groupe();
        private readonly Dictionary<string, Membre> _bouches = new Dictionary<string, Membre>();
        private readonly Membre _miam, _brasG, _brasD, _oeilG, _oeilD, _pupG, _pupD, _ritG, _ritD;
        private readonly VecObjet _ombre;
        private readonly Bac _etoiles, _coeurs;
        private readonly List<VecZone> _zones = new List<VecZone>();
        private int _etatZones;
        public override List<VecZone> Zones => _zones;
        public override int EtatDesZones => _etatZones;

        /// <summary>La carte que l'activité attend (pour l'indice et le banc d'essai), ou -1.</summary>
        public int Attendu = -1;
        private bool _ouvert, _actif;
        private string _cible;
        private double _ouvre = 9, _mache = 9, _non = 9, _joie = 9, _sansChoix, _px, _py;
        // la forme qui vole vers la bouche
        private Carte _vole; private double _vol = -1, _vx0, _vy0;

        public FormesMoteur(int graine = 0) : base(graine)
        {
            _calques = new[] { Fond, Monstre, Cartes, Vol, Effets };
            foreach (var p in FormesArt.Scenes["pre"]) Fond.Ajoute(new VecObjet { Genre = VecGenre.Dessin, Dessin = p.Dessin }.En(p.X, p.Y, p.E, p.R));
            var ciel = FormesArt.Ciels["pre"];
            CielHaut = ciel[0]; CielBas = ciel[1]; Sol = ciel[2];

            _ombre = Pose(Monstre, "m_ombre", GX, GY);
            _gloup.X = GX; _gloup.Y = GY;
            _brasG = _gloup.Ajoute(Pose(Monstre, "m_bras", 0, 0), -226, -196);
            _brasD = _gloup.Ajoute(Pose(Monstre, "m_bras", 0, 0), 226, -196); _brasD.SX = -1;
            _gloup.Ajoute(Pose(Monstre, "m_corps", 0, 0));
            foreach (var k in Cles) { var b = _gloup.Ajoute(Pose(Monstre, "b_" + k, 0, 0), 0, BoucheY, BoucheE); b.O.Op = 0; _bouches[k] = b; }
            _miam = _gloup.Ajoute(Pose(Monstre, "b_miam", 0, 0), 0, BoucheY, BoucheE);
            _oeilG = _gloup.Ajoute(Pose(Monstre, "m_oeil", 0, 0), -OeilX, OeilY);
            _oeilD = _gloup.Ajoute(Pose(Monstre, "m_oeil", 0, 0), OeilX, OeilY);
            _pupG = _gloup.Ajoute(Pose(Monstre, "m_pupille", 0, 0), -OeilX, OeilY + 6);
            _pupD = _gloup.Ajoute(Pose(Monstre, "m_pupille", 0, 0), OeilX, OeilY + 6);
            _ritG = _gloup.Ajoute(Pose(Monstre, "m_oeil_rit", 0, 0), -OeilX, OeilY); _ritG.O.Op = 0;
            _ritD = _gloup.Ajoute(Pose(Monstre, "m_oeil_rit", 0, 0), OeilX, OeilY); _ritD.O.Op = 0;
            _py = 6;
            _gloup.Place();
            _etoiles = new Bac(this, Effets, "etoile", 30);
            _coeurs = new Bac(this, Effets, "coeur", 16);
        }

        public override void Demarre(int scene = 0) { _ouvert = true; }

        private static double CarteX(int k, int n)
        {
            double ecart = n >= 4 ? 380 : n == 3 ? 440 : 560;
            return 800 + (k - (n - 1) / 2.0) * ecart;
        }

        // ------------------------------------------------------------------
        //  Ce que l'activité demande
        // ------------------------------------------------------------------
        /// <summary>Une nouvelle question : la forme que Gloup veut (sa bouche prend cette forme), et les formes des cartes.</summary>
        public void Prepare(string cible, IList<string> choix)
        {
            _cible = Array.IndexOf(Cles, cible) >= 0 ? cible : Cles[0];
            foreach (var c in _cartes) foreach (var o in c.Tous()) Cartes.Retire(o);
            if (_vole != null) { Vol.Retire(_vole.Forme); _vole = null; _vol = -1; }
            _cartes.Clear();
            int n = Math.Max(1, Math.Min(4, choix.Count));
            for (int k = 0; k < n; k++)
            {
                string cle = Array.IndexOf(Cles, choix[k]) >= 0 ? choix[k] : Cles[0];
                var c = new Carte { Cle = cle, X = CarteX(k, n), Arrive = -0.1 * k };
                c.Halo = Cartes.Ajoute(Dessin("carte_halo").En(c.X, CarteY, 0)); c.Halo.Op = 0;
                c.Fond = Cartes.Ajoute(Dessin("carte").En(c.X, CarteY, 0));
                c.Forme = Cartes.Ajoute(Dessin("f_" + cle).En(c.X, CarteY, 0));
                c.Voile = Cartes.Ajoute(Dessin("carte_voile").En(c.X, CarteY, 0)); c.Voile.Op = 0;
                c.Cadre = Cartes.Ajoute(Dessin("carte_cadre").En(c.X, CarteY, 0)); c.Cadre.Op = 0;
                _cartes.Add(c);
            }
            Attendu = _cartes.FindIndex(c => c.Cle == _cible);
            // la bouche s'ouvre en grand, à la forme voulue
            foreach (var b in _bouches) b.Value.O.Op = b.Key == _cible ? 1 : 0;
            _miam.O.Op = 0; _ouvre = 0;
            _actif = true; _sansChoix = 0;
            Son("pop", 0);
            RefaitZones();
        }

        /// <summary>Les cartes peuvent-elles être choisies ?</summary>
        public void Actif(bool oui) { _actif = oui; _sansChoix = 0; RefaitZones(); }

        /// <summary>Ce n'est pas la bonne forme : la carte se secoue et se voile, Gloup dit non de la tête.</summary>
        public void Refuse(int k)
        {
            if (k < 0 || k >= _cartes.Count) return;
            _cartes[k].Secoue = 0; _cartes[k].Refusee = true; _non = 0;
            RefaitZones();
        }

        /// <summary>C'est la bonne forme : elle saute dans la bouche de Gloup, qui la mange.</summary>
        public void Mange(int k)
        {
            if (k < 0 || k >= _cartes.Count || _vole != null) return;
            var c = _cartes[k];
            _actif = false; RefaitZones();
            c.Saute = 0; c.Partie = true;
            Cartes.Retire(c.Forme); Vol.Ajoute(c.Forme);
            _vole = c; _vol = 0; _vx0 = c.Forme.X; _vy0 = c.Forme.Y;
            for (int n = 0; n < 8; n++) _etoiles.Lance(c.X + Entre(-120, 120), CarteY + Entre(-90, 50), Entre(-160, 160), Entre(-320, -80), 500, 0.9, Entre(0.7, 1.2), 0, Entre(-200, 200));
            Son("lancer", 0);
        }

        /// <summary>La série est finie : Gloup a le ventre plein, il saute de joie.</summary>
        public void Rassasie()
        {
            _joie = 0;
            Ecris("Miam miam !", 1180, 240, "#FFD23D", 76);
            for (int n = 0; n < 14; n++) _coeurs.Lance(GX + Entre(-200, 200), GY - 260 + Entre(-120, 60), Entre(-260, 260), Entre(-520, -220), 650, 1.4, Entre(1.2, 2), 0, Entre(-120, 120));
            for (int n = 0; n < 16; n++) _etoiles.Lance(GX + Entre(-260, 260), GY - 300 + Entre(-120, 60), Entre(-300, 300), Entre(-560, -200), 650, 1.3, Entre(1, 1.8), 0, Entre(-240, 240));
            Son("pof", 0);
        }

        private void RefaitZones()
        {
            _zones.Clear();
            if (_actif && _vole == null)
                for (int k = 0; k < _cartes.Count; k++)
                    if (!_cartes[k].Refusee) _zones.Add(new VecZone { Id = "c:" + k, X = _cartes[k].X - 150, Y = CarteY - 116, L = 300, H = 232 });
            _etatZones++;
        }

        public override void Appuie(string id)
        {
            if (!_actif || id == null || id.Length < 3 || id[0] != 'c') return;
            if (int.TryParse(id.Substring(2), out int k)) Demande("choix:" + k);
        }

        // ------------------------------------------------------------------
        //  Une image de plus
        // ------------------------------------------------------------------
        /// <summary>Approche v de la cible d'au plus « vitesse » par seconde, et l'atteint exactement (une valeur qui ne change plus ne fait rien redessiner).</summary>
        private static double Vers(double v, double cible, double vitesse, double dt)
        {
            double pas = vitesse * dt;
            return Math.Abs(cible - v) <= pas ? cible : v + Math.Sign(cible - v) * pas;
        }

        public override void Avance(double dt)
        {
            if (!_ouvert) return;
            dt = Math.Min(dt, 0.05);
            _temps += dt; _sansChoix += dt;
            _ouvre += dt; _mache += dt; _non += dt; _joie += dt;

            // la forme qui vole : un saut en cloche jusqu'à la bouche, où elle rentre pile ; puis la bouche se ferme
            if (_vole != null)
            {
                _vol += dt;
                double u = Math.Min(1, _vol / 0.8), d = Doux(u);
                var f = _vole.Forme;
                f.X = Mel(_vx0, MiamX, d); f.Y = Mel(_vy0, MiamY, d) - 230 * Math.Sin(Math.PI * u);
                f.E = Mel(CarteE, BoucheE, d) * (1 + 0.25 * Math.Sin(Math.PI * u)); f.R = -16 * Math.Sin(Math.PI * u);
                if (_vol >= 1.0)
                {
                    Vol.Retire(f); _vole = null; _vol = -1;
                    foreach (var b in _bouches.Values) b.O.Op = 0;
                    _miam.O.Op = 1; _mache = 0;
                    Ecris("Miam !", 1150, 250, "#FFD23D", 80);
                    Son("pof", 0);
                    for (int n = 0; n < 8; n++) { double c = n % 2 == 0 ? -1 : 1; _coeurs.Lance(MiamX + c * Entre(110, 170), MiamY + Entre(-50, 30), c * Entre(120, 380), Entre(-520, -260), 650, 1.2, Entre(1.1, 1.7), 0, Entre(-120, 120)); }
                    for (int n = 0; n < 10; n++) { double c = n % 2 == 0 ? -1 : 1; _etoiles.Lance(MiamX + c * Entre(100, 200), MiamY + Entre(-80, 40), c * Entre(160, 420), Entre(-500, -180), 650, 1.0, Entre(0.9, 1.4), 0, Entre(-240, 240)); }
                }
            }

            // Gloup : il mâche (s'écrase un peu, trois fois), dit non de la tête, ou saute de joie ; sinon il ne bouge pas
            double sx = 1, sy = 1, r = 0, y = 0;
            if (_mache < 1.5) { double u = _mache / 1.5, a = Math.Abs(Math.Sin(u * 3 * Math.PI)) * (1 - u); sy = 1 - 0.08 * a; sx = 1 + 0.06 * a; }
            if (_non < 0.7) r = 6 * Math.Sin(_non * 26) * (1 - _non / 0.7);
            if (_joie < 2.0) { y = -70 * Math.Abs(Math.Sin(_joie / 0.5 * Math.PI)) * (1 - _joie / 2.0); }
            _gloup.SX = sx; _gloup.SY = sy; _gloup.R = r; _gloup.Y = GY + y;
            _ombre.SX = 1 + y / 400; _ombre.SY = 1 + y / 400;

            // la bouche s'ouvre d'un coup, avec un petit rebond
            if (_cible != null && _bouches.TryGetValue(_cible, out var bouche)) bouche.E = BoucheE * (_ouvre < 0.6 ? Rebond(_ouvre / 0.6) : 1);

            // les bras se lèvent quand il mange, puis redescendent
            double leve = (_mache < 1.6 || _joie < 2.0) ? 1 : 0;
            _brasG.R = Vers(_brasG.R, 70 * leve, 420, dt); _brasD.R = -_brasG.R;

            // les yeux : ils rient quand il mange ; sinon les pupilles suivent le regard de l'enfant (rien sans regard)
            bool rit = _mache < 1.5 || _joie < 2.0;
            _ritG.O.Op = _ritD.O.Op = rit ? 1 : 0;
            _oeilG.O.Op = _oeilD.O.Op = _pupG.O.Op = _pupD.O.Op = rit ? 0 : 1;
            if (_temps - _vu < 0.5 && !rit)
            {
                double ex = GX, ey = GY + OeilY, dx = _rx - ex, dy = _ry - ey, l = Math.Sqrt(dx * dx + dy * dy);
                double k = Math.Min(1, l / 260), tx = l > 1 ? dx / l * 24 * k : 0, ty = l > 1 ? dy / l * 26 * k : 0;
                _px = Vers(_px, tx, 220, dt); _py = Vers(_py, ty, 220, dt);
            }
            _pupG.X = -OeilX + _px; _pupG.Y = OeilY + _py; _pupD.X = OeilX + _px; _pupD.Y = OeilY + _py;
            _gloup.Place();

            // les cartes : elles arrivent en sautant, se secouent si ce n'est pas la bonne, sautent de joie sinon
            bool vu = _temps - _vu < 0.4;
            for (int k = 0; k < _cartes.Count; k++)
            {
                var c = _cartes[k];
                c.Arrive += dt; c.Secoue += dt; c.Saute += dt;
                double e = c.Arrive <= 0 ? 0 : c.Arrive < 0.55 ? Rebond(c.Arrive / 0.55) : 1;
                double dx = c.Secoue < 0.5 ? 14 * Math.Sin(c.Secoue * 44) * (1 - c.Secoue / 0.5) : 0;
                double dy = c.Saute < 1.2 ? -26 * Math.Abs(Math.Sin(c.Saute / 0.4 * Math.PI)) * (1 - c.Saute / 1.2) : 0;
                foreach (var o in c.Tous()) { o.X = c.X + dx; o.Y = CarteY + dy; o.E = o == c.Forme ? CarteE * e : e; }
                bool regardee = _actif && vu && !c.Refusee && Math.Abs(_rx - c.X) < 150 && Math.Abs(_ry - CarteY) < 116;
                // l'indice : au bout d'un moment sans choix, la bonne carte s'allume, et reste allumée (sans clignoter)
                bool indice = _actif && k == Attendu && _sansChoix > 14;
                c.Halo0 = Vers(c.Halo0, c.Saute < 1.4 ? 1 : indice ? 0.85 : 0, 4, dt);
                c.Halo.Op = c.Halo0;
                c.Cadre.Op = regardee ? 1 : 0;
                c.Voile.Op = c.Refusee ? Borne((c.Secoue - 0.3) / 0.3) : 0;
            }

            _etoiles.Avance(dt);
            _coeurs.Avance(dt);
            AvanceMots(dt);
        }

        public override bool ProchaineCible(out double x, out double y)
        {
            x = 800; y = 420;
            if (!_actif || _vole != null || Attendu < 0 || Attendu >= _cartes.Count || _cartes[Attendu].Arrive < 0.6) return false;
            x = _cartes[Attendu].X; y = CarteY; return true;
        }
    }
}

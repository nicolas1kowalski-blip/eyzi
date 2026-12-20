using System;
using System.Collections.Generic;
using System.Linq;

namespace MesPremiersJeux.Games
{
    // ══════════════════════════════════════════════════════════════════════
    //  Le décor animé du jeu « Le caméléon » (Jouer → Couleurs) : Caméo, le
    //  petit caméléon, sur sa branche dans la jungle.
    //
    //  Caméo veut changer de couleur : une bulle au-dessus de sa tête montre
    //  une tache de la couleur voulue. En bas, deux à quatre pots de peinture ;
    //  c'est eux que l'enfant choisit du regard. Le bon pot saute, une grosse
    //  goutte vole jusqu'à Caméo, éclabousse, et il prend la couleur.
    //  L'activité (ColorsGame.cs) choisit les couleurs et parle.
    //
    //  Rien ne bouge tout seul (la tablette chauffe) : Caméo ne s'anime que
    //  quand l'enfant le regarde (son œil suit le regard) ou répond.
    //  Ce que le moteur signale à l'activité (par Demande) : « choix:2 » — le
    //  pot choisi, de gauche à droite.
    // ══════════════════════════════════════════════════════════════════════

    internal sealed class CameleonMoteur : VecMoteur
    {
        private const double CX = 720, CY = 478, CE = 1.1;          // Caméo : ses pattes sur la branche, sa taille
        private const double OeilX = 176, OeilY = -194;             // son œil, dans son repère
        private const double PotY = 736;                            // le milieu des pots
        private const double BulleX = 1270, BulleY = 186;

        public readonly VecCalque Fond = new VecCalque(), Bete = new VecCalque(), Bulle = new VecCalque(), Pots = new VecCalque(), Vol = new VecCalque(), Effets = new VecCalque();
        private readonly VecCalque[] _calques;
        public override VecCalque[] Calques => _calques;
        public override Dictionary<string, VecForme[]> Dessins => CameleonArt.Dessins;
        protected override VecCalque CalqueDesMots => Effets;
        public override double Horizon => 660;

        /// <summary>Les couleurs : clé, ce que dit la voix, peau, clair, foncé (dans l'ordre de CameleonArt).</summary>
        public static readonly string[][] Couleurs = CameleonArt.Listes["couleurs"];
        public static readonly string[] Cles = Couleurs.Select(c => c[0]).ToArray();
        private static string[] Teinte(string cle) { var c = Couleurs.FirstOrDefault(x => x[0] == cle) ?? Couleurs[0]; return new[] { "peau", c[2], "clair", c[3], "fonce", c[4] }; }
        private static string Vive(string cle) => (Couleurs.FirstOrDefault(x => x[0] == cle) ?? Couleurs[0])[2];

        private sealed class Pot
        {
            public VecObjet Halo, Corps, Voile, Cadre;
            public string Cle;
            public double X, Arrive, Secoue = 9, Saute = 9, Halo0;
            public bool Refuse;
            public IEnumerable<VecObjet> Tous() { yield return Halo; yield return Corps; yield return Voile; yield return Cadre; }
        }
        private readonly List<Pot> _pots = new List<Pot>();

        private readonly Groupe _cameo = new Groupe();
        private readonly Dictionary<string, Membre> _peaux = new Dictionary<string, Membre>();
        private readonly Membre _oeil, _pupille, _rit;
        private readonly VecObjet _bulle;
        private VecObjet _tacheBulle;
        private readonly Dictionary<string, Bac> _gouttes = new Dictionary<string, Bac>();
        private readonly Bac _etoiles, _coeurs;
        private readonly List<VecZone> _zones = new List<VecZone>();
        private int _etatZones;
        public override List<VecZone> Zones => _zones;
        public override int EtatDesZones => _etatZones;

        /// <summary>Le pot que l'activité attend (pour l'indice et le banc d'essai), ou -1.</summary>
        public int Attendu = -1;
        /// <summary>La couleur de Caméo en ce moment.</summary>
        public string Actuelle { get; private set; } = "pale";
        private string _ancienne = "pale", _cible;
        private double _mix = 1, _bulleE = 9, _non = 9, _joie = 9, _sansChoix, _px, _py;
        private bool _ouvert, _actif;
        // la goutte qui vole vers Caméo, puis la tache qui s'étale sur lui
        private VecObjet _goutte, _tache; private double _vol = -1, _gx0, _gy0, _tacheAge = 9; private string _gCle;
        // la fête de fin de série : Caméo passe par toutes les couleurs gagnées
        private readonly List<string> _gagnees = new List<string>();
        private double _fete = 9; private int _feteRang = -1;

        public CameleonMoteur(int graine = 0) : base(graine)
        {
            _calques = new[] { Fond, Bete, Bulle, Pots, Vol, Effets };
            foreach (var p in CameleonArt.Scenes["jungle"]) Fond.Ajoute(new VecObjet { Genre = VecGenre.Dessin, Dessin = p.Dessin }.En(p.X, p.Y, p.E, p.R));
            var ciel = CameleonArt.Ciels["jungle"];
            CielHaut = ciel[0]; CielBas = ciel[1]; Sol = ciel[2];

            _cameo.X = CX; _cameo.Y = CY; _cameo.SX = _cameo.SY = CE;
            foreach (var k in Cles) { var m = _cameo.Ajoute(Pose(Bete, "c_corps", 0, 0, 1, Teinte(k))); m.O.Op = k == Actuelle ? 1 : 0; _peaux[k] = m; }
            _oeil = _cameo.Ajoute(Pose(Bete, "c_oeil", 0, 0), OeilX, OeilY);
            _pupille = _cameo.Ajoute(Pose(Bete, "c_pupille", 0, 0), OeilX + 8, OeilY);
            _rit = _cameo.Ajoute(Pose(Bete, "c_rit", 0, 0), OeilX, OeilY - 4); _rit.O.Op = 0;
            _px = 8;
            _cameo.Place();

            _bulle = Pose(Bulle, "bulle", BulleX, BulleY, 0);
            foreach (var k in Cles) _gouttes[k] = new Bac(this, Effets, "gp_" + k, 14);
            _etoiles = new Bac(this, Effets, "etoile", 30);
            _coeurs = new Bac(this, Effets, "coeur", 16);
        }

        public override void Demarre(int scene = 0) { _ouvert = true; }

        private static double PotX(int k, int n)
        {
            double ecart = n >= 4 ? 330 : n == 3 ? 400 : 500;
            return 800 + (k - (n - 1) / 2.0) * ecart;
        }

        // ------------------------------------------------------------------
        //  Ce que l'activité demande
        // ------------------------------------------------------------------
        /// <summary>Une nouvelle question : la couleur que Caméo veut (dans la bulle), et la couleur de chaque pot.</summary>
        public void Prepare(string cible, IList<string> choix)
        {
            _cible = Array.IndexOf(Cles, cible) >= 0 ? cible : Cles[0];
            foreach (var p in _pots) foreach (var o in p.Tous()) Pots.Retire(o);
            _pots.Clear();
            int n = Math.Max(1, Math.Min(4, choix.Count));
            for (int k = 0; k < n; k++)
            {
                string cle = Array.IndexOf(Cles, choix[k]) >= 0 ? choix[k] : Cles[0];
                var p = new Pot { Cle = cle, X = PotX(k, n), Arrive = -0.12 * k };
                p.Halo = Pots.Ajoute(Dessin("pot_halo").En(p.X, PotY, 0)); p.Halo.Op = 0;
                p.Corps = Pots.Ajoute(Dessin("pot", Teinte(cle)).En(p.X, PotY, 0));
                p.Voile = Pots.Ajoute(Dessin("pot_voile").En(p.X, PotY, 0)); p.Voile.Op = 0;
                p.Cadre = Pots.Ajoute(Dessin("pot_cadre").En(p.X, PotY, 0)); p.Cadre.Op = 0;
                _pots.Add(p);
            }
            Attendu = _pots.FindIndex(p => p.Cle == _cible);
            // la bulle de pensée montre la couleur voulue
            if (_tacheBulle != null) Bulle.Retire(_tacheBulle);
            _tacheBulle = Bulle.Ajoute(Dessin("tache", Teinte(_cible)).En(BulleX + 2, BulleY - 6, 0));
            _bulleE = 0;
            _actif = true; _sansChoix = 0;
            Son("pop", 0);
            RefaitZones();
        }

        /// <summary>Les pots peuvent-ils être choisis ?</summary>
        public void Actif(bool oui) { _actif = oui; _sansChoix = 0; RefaitZones(); }

        /// <summary>Ce n'est pas la bonne couleur : le pot se secoue et se voile, Caméo dit non de la tête.</summary>
        public void Refuse(int k)
        {
            if (k < 0 || k >= _pots.Count) return;
            _pots[k].Secoue = 0; _pots[k].Refuse = true; _non = 0;
            RefaitZones();
        }

        /// <summary>C'est la bonne couleur : le pot saute, une grosse goutte vole jusqu'à Caméo, qui prend la couleur.</summary>
        public void Peint(int k)
        {
            if (k < 0 || k >= _pots.Count || _goutte != null) return;
            var p = _pots[k];
            _actif = false; RefaitZones();
            p.Saute = 0;
            _gCle = p.Cle;
            _gx0 = p.X; _gy0 = PotY - 70;
            _goutte = Vol.Ajoute(Dessin("goutte_p", Teinte(p.Cle)).En(_gx0, _gy0, 0.4));
            _vol = 0;
            for (int n = 0; n < 6; n++) _gouttes[p.Cle].Lance(p.X + Entre(-60, 60), PotY - 70, Entre(-160, 160), Entre(-420, -200), 1100, 0.8, Entre(0.7, 1.1));
            Son("lancer", 0);
        }

        /// <summary>La série est finie : Caméo passe par toutes les couleurs qu'il a gagnées, et saute de joie.</summary>
        public void Fete()
        {
            _fete = 0; _feteRang = -1; _joie = 0;
            Ecris("Bravo !", 1180, 300, "#FFD23D", 84);
            for (int n = 0; n < 14; n++) _coeurs.Lance(CX + Entre(-220, 220), CY - 260 + Entre(-120, 60), Entre(-260, 260), Entre(-520, -220), 650, 1.4, Entre(1.2, 2), 0, Entre(-120, 120));
            for (int n = 0; n < 16; n++) _etoiles.Lance(CX + Entre(-280, 280), CY - 300 + Entre(-120, 60), Entre(-300, 300), Entre(-560, -200), 650, 1.3, Entre(1, 1.8), 0, Entre(-240, 240));
            Son("pof", 0);
        }

        /// <summary>Une nouvelle série : Caméo redevient tout pâle.</summary>
        public void Recommence() { _gagnees.Clear(); ChangeCouleur("pale"); }

        private void ChangeCouleur(string cle)
        {
            if (cle == Actuelle) return;
            // l'ancienne peau reste visible pendant le fondu : on ne voit jamais à travers Caméo
            foreach (var m in _peaux) m.Value.O.Op = m.Key == Actuelle ? 1 : 0;
            _ancienne = Actuelle; Actuelle = cle; _mix = 0;
        }

        private void RefaitZones()
        {
            _zones.Clear();
            if (_actif && _goutte == null)
                for (int k = 0; k < _pots.Count; k++)
                    if (!_pots[k].Refuse) _zones.Add(new VecZone { Id = "p:" + k, X = _pots[k].X - 130, Y = PotY - 190, L = 260, H = 320 });
            _etatZones++;
        }

        public override void Appuie(string id)
        {
            if (!_actif || id == null || id.Length < 3 || id[0] != 'p') return;
            if (int.TryParse(id.Substring(2), out int k)) Demande("choix:" + k);
        }

        // ------------------------------------------------------------------
        //  Une image de plus
        // ------------------------------------------------------------------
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
            _bulleE += dt; _non += dt; _joie += dt; _fete += dt; _tacheAge += dt;

            // la goutte qui vole : un saut en cloche jusqu'au flanc de Caméo, où elle éclabousse
            if (_goutte != null)
            {
                _vol += dt;
                _cameo.Monde(10, -150, out double bx, out double by);
                double u = Math.Min(1, _vol / 0.75), d = Doux(u);
                _goutte.X = Mel(_gx0, bx, d); _goutte.Y = Mel(_gy0, by, d) - 260 * Math.Sin(Math.PI * u);
                _goutte.E = Mel(0.6, 1.5, d); _goutte.R = 30 * Math.Sin(Math.PI * u);
                if (_vol >= 0.75)
                {
                    Vol.Retire(_goutte); _goutte = null; _vol = -1;
                    if (_tache != null) Vol.Retire(_tache);
                    _tache = Vol.Ajoute(Dessin("tache", Teinte(_gCle)).En(bx, by, 0.5));
                    _tacheAge = 0;
                    ChangeCouleur(_gCle);
                    _gagnees.Add(_gCle);
                    _joie = 0;
                    Ecris(Nom(_gCle) + " !", 1150, 320, Vive(_gCle), 84);
                    Son("pof", 0);
                    for (int n = 0; n < 12; n++) _gouttes[_gCle].Lance(bx + Entre(-40, 40), by + Entre(-30, 30), Entre(-480, 480), Entre(-560, -120), 1300, 0.9, Entre(0.8, 1.4));
                    for (int n = 0; n < 10; n++) { double c = n % 2 == 0 ? -1 : 1; _etoiles.Lance(CX + c * Entre(120, 260), CY - 220 + Entre(-80, 40), c * Entre(160, 420), Entre(-500, -180), 650, 1.0, Entre(0.9, 1.4), 0, Entre(-240, 240)); }
                }
            }
            // la tache s'étale sur Caméo, puis s'efface (il a pris la couleur)
            if (_tache != null)
            {
                _tache.E = Mel(0.5, 1.25, Sortant(_tacheAge / 0.35));
                _tache.Op = Borne((0.9 - _tacheAge) / 0.5);
                if (_tacheAge > 0.95) { Vol.Retire(_tache); _tache = null; }
            }

            // la fête : un coup de chaque couleur gagnée, puis la dernière reste
            if (_fete < 3.2 && _gagnees.Count > 0)
            {
                int rang = Math.Min(_gagnees.Count * 2 - 1, (int)(_fete / 0.22));
                if (rang != _feteRang) { _feteRang = rang; var cle = _gagnees[rang % _gagnees.Count]; foreach (var m in _peaux) m.Value.O.Op = m.Key == cle ? 1 : 0; Actuelle = _ancienne = cle; _mix = 1; }
            }
            // le fondu d'une couleur à l'autre
            else if (_mix < 1)
            {
                _mix = Math.Min(1, _mix + dt / 0.6);
                bool dessus = Array.IndexOf(Cles, Actuelle) > Array.IndexOf(Cles, _ancienne);
                foreach (var m in _peaux)
                    m.Value.O.Op = m.Key == Actuelle ? (dessus ? _mix : 1) : m.Key == _ancienne ? (dessus ? 1 : 1 - _mix) : 0;
                if (_mix >= 1) foreach (var m in _peaux) m.Value.O.Op = m.Key == Actuelle ? 1 : 0;
            }

            // Caméo : il dit non de la tête, ou saute de joie ; sinon il ne bouge pas
            double r = 0, y = 0, sx = 1, sy = 1;
            if (_non < 0.7) r = 4 * Math.Sin(_non * 26) * (1 - _non / 0.7);
            double joieDuree = _fete < 3.2 ? 3.2 : 1.6;
            if (_joie < joieDuree) { double u = _joie / 0.5; y = -60 * Math.Abs(Math.Sin(u * Math.PI)) * (1 - _joie / joieDuree); double a = Math.Abs(Math.Sin(u * Math.PI)); sy = 1 + 0.04 * a; sx = 1 - 0.03 * a; }
            _cameo.R = r; _cameo.Y = CY + y; _cameo.SX = CE * sx; _cameo.SY = CE * sy;

            // l'œil : il rit pendant la joie ; sinon la pupille suit le regard de l'enfant (rien sans regard)
            bool rit = _joie < joieDuree;
            _rit.O.Op = rit ? 1 : 0;
            _oeil.O.Op = _pupille.O.Op = rit ? 0 : 1;
            if (_temps - _vu < 0.5 && !rit)
            {
                _cameo.Monde(OeilX, OeilY, out double ex, out double ey);
                double dx = _rx - ex, dy = _ry - ey, l = Math.Sqrt(dx * dx + dy * dy);
                double k = Math.Min(1, l / 240), tx = l > 1 ? dx / l * 15 * k : 0, ty = l > 1 ? dy / l * 15 * k : 0;
                _px = Vers(_px, tx, 140, dt); _py = Vers(_py, ty, 140, dt);
            }
            _pupille.X = OeilX + _px; _pupille.Y = OeilY + _py;
            _cameo.Place();

            // la bulle : elle apparaît avec un rebond à chaque nouvelle couleur voulue, et s'efface pendant la fête
            double be = _bulleE < 0.6 ? Rebond(_bulleE / 0.6) : 1;
            bool montre = _cible != null && _fete >= 3.2;
            _bulle.E = montre ? be : 0;
            if (_tacheBulle != null) _tacheBulle.E = montre ? 0.72 * (_bulleE < 0.15 ? 0 : Rebond((_bulleE - 0.15) / 0.6)) : 0;

            // les pots : ils arrivent en sautant, se secouent si ce n'est pas la bonne couleur, sautent de joie sinon
            bool vu = _temps - _vu < 0.4;
            for (int k = 0; k < _pots.Count; k++)
            {
                var p = _pots[k];
                p.Arrive += dt; p.Secoue += dt; p.Saute += dt;
                double e = p.Arrive <= 0 ? 0 : p.Arrive < 0.55 ? Rebond(p.Arrive / 0.55) : 1;
                double dx = p.Secoue < 0.5 ? 14 * Math.Sin(p.Secoue * 44) * (1 - p.Secoue / 0.5) : 0;
                double dy = p.Saute < 1.2 ? -40 * Math.Abs(Math.Sin(p.Saute / 0.4 * Math.PI)) * (1 - p.Saute / 1.2) : 0;
                foreach (var o in p.Tous()) { o.X = p.X + dx; o.Y = PotY + dy; o.E = e; }
                bool regarde = _actif && vu && !p.Refuse && Math.Abs(_rx - p.X) < 130 && _ry > PotY - 190 && _ry < PotY + 130;
                bool indice = _actif && k == Attendu && _sansChoix > 14;
                p.Halo0 = Vers(p.Halo0, p.Saute < 1.4 ? 1 : indice ? 0.85 : 0, 4, dt);
                p.Halo.Op = p.Halo0;
                p.Cadre.Op = regarde ? 1 : 0;
                p.Voile.Op = p.Refuse ? Borne((p.Secoue - 0.3) / 0.3) : 0;
            }

            foreach (var b in _gouttes.Values) b.Avance(dt);
            _etoiles.Avance(dt);
            _coeurs.Avance(dt);
            AvanceMots(dt);
        }

        private static string Nom(string cle) { var n = (Couleurs.FirstOrDefault(x => x[0] == cle) ?? Couleurs[0])[1]; return char.ToUpperInvariant(n[0]) + n.Substring(1); }

        public override bool ProchaineCible(out double x, out double y)
        {
            x = 800; y = 420;
            if (!_actif || _goutte != null || Attendu < 0 || Attendu >= _pots.Count || _pots[Attendu].Arrive < 0.6) return false;
            x = _pots[Attendu].X; y = PotY - 30; return true;
        }
    }
}

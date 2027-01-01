using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using MesPremiersJeux.Lib.Visage;

namespace MesPremiersJeux.Games
{
    // ══════════════════════════════════════════════════════════════════════
    //  Le moteur du jeu « Le miroir magique ».
    //
    //  La même disposition que Patatou : les familles de pièces à gauche, les pièces de la famille ouverte à droite, et
    //  au milieu… l'enfant, filmé par la caméra avant. Il regarde une pièce : elle s'envole de sa carte et vient se poser
    //  sur son visage, puis elle le suit. Elle penche avec sa tête, se tourne avec elle, les gros yeux regardent où il
    //  regarde et clignent quand il cligne, la bouche s'ouvre avec la sienne.
    //
    //  Comme les autres jeux « dessinés », le moteur ne connaît ni l'écran ni Windows : l'application lui dit ce que voit la
    //  caméra (les visages trouvés par Lib/Visage/SuiviVisage.cs), il rend où poser l'image et les pièces. Le banc d'essai le
    //  fait tourner sous Linux.
    // ══════════════════════════════════════════════════════════════════════

    internal sealed class MiroirMoteur : VecMoteur
    {
        // Le miroir dans la page (le même que dans jeux-dessines/miroir.js).
        public const double MirX = 196, MirY = 14, MirL = 824, MirH = 776;
        private const double CX = MirX + MirL / 2, CY = MirY + MirH / 2;
        private const string Encre = "#2A1C4E", Paupiere = "#B79BFF";
        private const string Consigne = "Regarde-toi dans le miroir ! Choisis des yeux, un nez, une bouche… et transforme-toi !";
        private static readonly CultureInfo Inv = CultureInfo.InvariantCulture;

        public readonly VecCalque Fond = new VecCalque(), Monde = new VecCalque(), Porte = new VecCalque(), Interface = new VecCalque(), Effets = new VecCalque(), Devant = new VecCalque();
        private readonly VecCalque[] _calques;
        public override VecCalque[] Calques => _calques;
        private static Dictionary<string, VecForme[]> _dessins;
        /// <summary>Les dessins de Patatou (les pièces, les panneaux, les cartes), et ceux du miroir.</summary>
        public override Dictionary<string, VecForme[]> Dessins
        {
            get
            {
                if (_dessins != null) return _dessins;
                var d = new Dictionary<string, VecForme[]>(PatateArt.Dessins);
                foreach (var p in MiroirArt.Dessins) d[p.Key] = p.Value;
                return _dessins = d;
            }
        }
        protected override VecCalque CalqueDesMots => Effets;
        public override double Horizon => 660;

        /// <summary>Le prénom de l'enfant (le miroir lui dit bonjour).</summary>
        public string Prenom = "toi";

        // ───────────── Les pièces ─────────────
        private sealed class Piece
        {
            public string Cle, Nom, Ou, Pupille; public double X0, Y0, X1, Y1, AX, AY, Ref, Course;
            public readonly List<double[]> Yeux = new List<double[]>();
            public bool Paire => Ou == "P" || Ou == "Q";
        }
        private sealed class Bout { public VecObjet O; public double X, Y, E = 1, SX = 1; public string Role = "base"; public int Cote; }
        private sealed class Famille
        {
            public string Cle, Clair, Fonce, Icone; public int Choix = -1, Page; public double Age = 9;
            public readonly List<Piece> Pieces = new List<Piece>();
            public VecObjet Coche;
        }
        /// <summary>Une tête dans le miroir, et ce qu'elle porte.</summary>
        private sealed class Tete
        {
            public int Numero; public VisageVu V; public double Vue, Op; public bool Partie;
            public readonly Dictionary<Famille, List<Bout>> Pieces = new Dictionary<Famille, List<Bout>>();
            public readonly List<VecObjet> Paupieres = new List<VecObjet>();
            public double AngleY, VitesseY, VuX = double.NaN;                  // ce qui gigote : chapeau, oreilles, antennes
            public int Cote = 1;                                               // le côté où il regarde (la trompe, la carotte…)
            public double OuvertG = .28, OuvertD = .28, FermeG, FermeD;        // ses yeux, quand ils sont bien ouverts ; de combien ils sont fermés
        }
        private sealed class Vol { public Famille F; public int Index; public List<Bout> Bouts; public double T, D, X0, Y0, S0; public bool DuCiel; }
        private sealed class Chute { public VecObjet O; public double VX, VY, VR, Age; }

        private readonly List<Famille> _familles = new List<Famille>();
        private Famille F(string cle) => _familles.Find(f => f.Cle == cle);
        private readonly Dictionary<string, VecObjet> _reperes = new Dictionary<string, VecObjet>();
        private readonly List<Tete> _tetes = new List<Tete>();
        private readonly List<Vol> _vols = new List<Vol>();
        private readonly List<Chute> _chutes = new List<Chute>();

        private readonly List<VecZone> _zones = new List<VecZone>();
        private int _etatZones;
        public override List<VecZone> Zones => _zones;
        public override int EtatDesZones => _etatZones;

        // ───────────── La caméra ─────────────
        private int _camL = 640, _camH = 480;
        private bool _image, _sansCamera;
        private double _k = 1.6, _px, _py, _kVise, _pxVise, _pyVise; private bool _cadre, _bouge;
        private double _instant, _dernierVisage = -10;
        private List<VisageVu> _bruts = new List<VisageVu>();
        /// <summary>L'image de la caméra dans la page, en miroir : son échelle, son coin en haut à gauche.</summary>
        public double ImageK => _k;
        public double ImageX => _px;
        public double ImageY => _py;
        /// <summary>Le miroir fou : 0 normal, 1 large, 2 fin, 3 à l'envers, 4 qui tremble, 5 géant.</summary>
        public int MiroirFou { get; private set; }

        private readonly VecObjet _verre, _tete, _teteYeux, _teteNez, _teteBouche, _guide, _actif, _choisie, _flash;
        private VecObjet _monde;
        private readonly List<VecObjet> _cartes = new List<VecObjet>();
        private readonly Bac _etoiles, _coeurs;
        private int _courante = -1, _bulle = -1, _mondeChoisi = -1, _fouChoisi = -1;
        private bool _ouvert, _complet, _dejaComplet, _salue;
        private double _depuisBravo = 99, _sansRien, _avance = -1, _surprise = -1, _flashT, _ox, _oy, _fixe, _fx, _fy, _repos;
        private int _surpriseFaite; private List<Famille> _surprises = new List<Famille>();

        public MiroirMoteur(int graine = 0) : base(graine)
        {
            _calques = new[] { Fond, Monde, Porte, Interface, Effets, Devant };
            CielHaut = "#EADFFF"; CielBas = "#D9C8FF"; Sol = "#C9B2FF";
            LisLesPieces();

            _verre = Pose(Fond, "m_fond", 0, 0);
            _tete = Pose(Fond, "m_tete", CX, CY + 40, 1.05); _teteNez = Pose(Fond, "m_tete_nez", CX, CY + 40, 1.05); _teteYeux = Pose(Fond, "m_tete_yeux", CX, CY + 40, 1.05); _teteBouche = Pose(Fond, "m_tete_bouche", CX, CY + 40, 1.05);
            _tete.Op = _teteNez.Op = _teteYeux.Op = _teteBouche.Op = 0;
            _guide = Fond.Ajoute(new VecObjet { Genre = VecGenre.Ligne, Couleur = "#FFFFFF", Epaisseur = 7, Tiret = 2.2, Espace = 2.6, Op = 0, Points = Ovale(CX, CY + 10, 165, 215) });

            foreach (var c in new[] { "cou", "oreilles", "bouche", "nez", "yeux", "chapeau", "magie" }) _reperes[c] = Porte.Ajoute(new VecObjet { Genre = VecGenre.Ligne, Couleur = Encre, Epaisseur = 1, Op = 0 });

            // --- Le cadre du miroir, puis les panneaux : les familles à gauche, les pièces à droite, les trois boutons en bas ---
            Pose(Interface, "m_verre", 0, 0); Pose(Interface, "m_cadre", 0, 0);
            Pose(Interface, "ui_rail", 8, 8); Pose(Interface, "ui_panneau", 1036, 8);
            for (int i = 0; i < _familles.Count; i++)
            {
                var f = _familles[i]; OngletDe(i, out double x, out double y);
                Pose(Interface, "ui_onglet", x, y, EchelleOnglet, "c", f.Clair, "f", f.Fonce);
                Pose(Interface, "ui_pastille", x + 74 * EchelleOnglet, y + 56 * EchelleOnglet, EchelleOnglet);
                int k = Math.Max(0, f.Pieces.FindIndex(p => p.Cle == f.Icone));
                var bouts = Assemble(f.Pieces[k]);
                Ajuste(bouts, f.Pieces[k], x + 74 * EchelleOnglet, y + 56 * EchelleOnglet, 104, 74, 1.5);
                foreach (var b in bouts) Interface.Ajoute(b.O);
                f.Coche = Pose(Interface, "ui_coche", x + 132 * EchelleOnglet, y + 16 * EchelleOnglet); f.Coche.Op = 0;
            }
            _actif = Pose(Interface, "ui_onglet_actif", 20, 22, EchelleOnglet);
            string[,] boutons = { { "surprise", "#FFA0C8", "#E0508C", "ic_surprise" }, { "photo", "#7FC4FF", "#2F7FE0", "ic_photo" }, { "nu", "#D5DEF0", "#8793AD", "ic_balai" } };
            for (int i = 0; i < 3; i++)
            {
                double x = 365 + i * 175, y = 808;
                Pose(Interface, "ui_bouton", x, y, 1, "c", boutons[i, 1], "f", boutons[i, 2]);
                Pose(Interface, boutons[i, 3], x + 75, y + 42, 1.05);
            }
            _choisie = Dessin("ui_carte_choisie"); _choisie.Op = 0;

            _etoiles = new Bac(this, Effets, "etoile", 60);
            _coeurs = new Bac(this, Effets, "coeur", 20);
            _flash = Devant.Ajoute(new VecObjet { Genre = VecGenre.Plein, Couleur = "#FFFFFF", Points = new[] { -20.0, -20, W + 20, -20, W + 20, H + 20, -20, H + 20 }, Op = 0 });
            CadreParDefaut(); _k = _kVise; _px = _pxVise; _py = _pyVise;
        }

        private static double[] Ovale(double x, double y, double rx, double ry) { var p = new double[98]; for (int i = 0; i <= 48; i++) { double a = Math.PI * 2 * i / 48; p[2 * i] = x + rx * Math.Cos(a); p[2 * i + 1] = y + ry * Math.Sin(a); } return p; }
        private static double Nombre(string s) => double.Parse(s, Inv);

        private void LisLesPieces()
        {
            foreach (var l in MiroirArt.Listes["familles"])
            {
                var f = new Famille { Cle = l[0], Clair = l[1], Fonce = l[2], Icone = l[3] };
                foreach (var q in MiroirArt.Listes[f.Cle])
                {
                    var p = new Piece { Cle = q[0], Nom = q[1], X0 = Nombre(q[2]), Y0 = Nombre(q[3]), X1 = Nombre(q[4]), Y1 = Nombre(q[5]), AX = Nombre(q[6]), AY = Nombre(q[7]), Ref = Nombre(q[8]), Ou = q[9] };
                    var mots = q[10].Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
                    if (mots.Length == 2)
                    {
                        p.Pupille = mots[0]; p.Course = Nombre(mots[1]);
                        foreach (var o in q[11].Split(';')) { var v = o.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries); p.Yeux.Add(new[] { Nombre(v[0]), Nombre(v[1]), Nombre(v[2]), Nombre(v[3]), Nombre(v[4]) }); }
                    }
                    f.Pieces.Add(p);
                }
                _familles.Add(f);
            }
        }

        /// <summary>Les dessins d'une pièce, dans son propre repère.</summary>
        private List<Bout> Assemble(Piece p)
        {
            var l = new List<Bout>();
            if (p.Paire) { foreach (int c in new[] { -1, 1 }) l.Add(new Bout { O = Dessin(p.Cle), Cote = c, SX = c }); return l; }
            l.Add(new Bout { O = Dessin(p.Cle) });
            foreach (var y in p.Yeux) l.Add(new Bout { O = Dessin(p.Pupille), X = y[0], Y = y[1], E = y[4], Role = "pupille" });
            if (Dessins.ContainsKey(p.Cle + "_devant")) l.Add(new Bout { O = Dessin(p.Cle + "_devant"), Role = "devant", X = p.Ou == "R" ? 128 : 0, Y = p.Ou == "R" ? -94 : 0 });      // ce qu'il y a dans la bulle
            return l;
        }
        private static void Place(List<Bout> l, double x, double y, double s, double r = 0)
        {
            double a = r * Math.PI / 180, c = Math.Cos(a), si = Math.Sin(a);
            foreach (var b in l) { b.O.X = x + (b.X * c - b.Y * si) * s; b.O.Y = y + (b.X * si + b.Y * c) * s; b.O.SX = b.E * s * b.SX; b.O.SY = b.E * s; b.O.R = r; }
        }
        /// <summary>La boîte d'une pièce ; une paire (deux oreilles) est montrée côte à côte.</summary>
        private static void Boite(Piece p, out double x0, out double x1, out double ecart) { ecart = p.Paire ? 26 - p.X0 : 0; x0 = p.Paire ? -(ecart + p.X1) : p.X0; x1 = p.Paire ? ecart + p.X1 : p.X1; }
        /// <summary>Met une pièce à la taille d'une case, centrée dedans ; rend l'échelle choisie.</summary>
        private static double Ajuste(List<Bout> l, Piece p, double cx, double cy, double largeur, double hauteur, double maxi)
        {
            Boite(p, out double x0, out double x1, out double ecart);
            double s = Math.Min(maxi, Math.Min(largeur / (x1 - x0), hauteur / (p.Y1 - p.Y0)));
            foreach (var b in l) if (b.Cote != 0) b.X = b.Cote * ecart;
            Place(l, cx - (x0 + x1) / 2 * s, cy - (p.Y0 + p.Y1) / 2 * s, s);
            return s;
        }

        // ------------------------------------------------------------------
        //  Ouvrir le jeu, ouvrir une famille
        // ------------------------------------------------------------------
        public override void Demarre(int scene = 0)
        {
            if (_ouvert) return;
            _ouvert = true;
            Ouvre(0);
            Dit(Consigne);
        }
        public override bool ProchaineCible(out double x, out double y) { x = y = 0; return false; }

        // Le premier onglet laisse la place au bouton « Menu », en haut à gauche.
        private const double EchelleOnglet = .92;
        private static void OngletDe(int i, out double x, out double y) { x = 26; y = 104 + i * 111; }
        private static void CaseDe(int i, out double x, out double y) { x = 1049 + (i % 3) * 178; y = 24 + (i / 3) * 214; }

        /// <summary>Ce que montre chaque case de la page ouverte : un numéro de pièce, -1 enlever, -2 la suite.</summary>
        private List<int> Cases()
        {
            var f = _familles[_courante]; var l = new List<int>(); int n = f.Pieces.Count;
            if (n <= 10) { for (int i = 0; i < n; i++) l.Add(i); l.Add(-1); return l; }
            for (int i = f.Page * 9; i < Math.Min(n, f.Page * 9 + 9); i++) l.Add(i);
            while (l.Count < 9) l.Add(-3);
            l.Add(-1); l.Add(-2);
            return l;
        }

        /// <summary>Montre à droite les pièces d'une famille.</summary>
        private void Ouvre(int k)
        {
            _courante = k; var f = _familles[k];
            foreach (var o in _cartes) Interface.Retire(o);
            _cartes.Clear(); Interface.Retire(_choisie);
            var cases = Cases();
            for (int i = 0; i < cases.Count; i++)
            {
                if (cases[i] == -3) continue;
                CaseDe(i, out double x, out double y);
                _cartes.Add(Interface.Ajoute(Dessin("ui_carte").En(x, y)));
                if (cases[i] == -1) { _cartes.Add(Interface.Ajoute(Dessin("ui_rien").En(x + 85, y + 100))); continue; }
                if (cases[i] == -2) { _cartes.Add(Interface.Ajoute(Dessin("ui_suite").En(x + 85, y + 100))); continue; }
                var bouts = Assemble(f.Pieces[cases[i]]);
                Ajuste(bouts, f.Pieces[cases[i]], x + 85, y + 100, 142, 154, 1.5);
                foreach (var b in bouts) _cartes.Add(Interface.Ajoute(b.O));
            }
            Interface.Ajoute(_choisie);
            OngletDe(k, out _, out double yo); _actif.X = 26; _actif.Y = yo;
            MarqueLeChoix();
            RefaisLesZones();
        }
        private void MarqueLeChoix()
        {
            var f = _familles[_courante]; _choisie.Op = 0;
            // la famille magique a trois choix à la fois (un monde, un miroir, une bulle) : on marque le dernier pris
            int i = f.Choix < 0 ? -1 : Cases().IndexOf(f.Choix);
            if (i < 0) return;
            CaseDe(i, out double x, out double y); _choisie.X = x; _choisie.Y = y; _choisie.Op = 1;
        }
        private void RefaisLesZones()
        {
            _zones.Clear();
            for (int i = 0; i < _familles.Count; i++) { OngletDe(i, out double x, out double y); _zones.Add(new VecZone { Id = "f:" + i, X = x, Y = y, L = 148 * EchelleOnglet, H = 110 * EchelleOnglet }); }
            var cases = Cases();
            for (int i = 0; i < cases.Count; i++) { if (cases[i] == -3) continue; CaseDe(i, out double x, out double y); _zones.Add(new VecZone { Id = "c:" + cases[i], X = x, Y = y, L = 170, H = 200 }); }
            string[] noms = { "surprise", "photo", "nu" };
            for (int i = 0; i < 3; i++) _zones.Add(new VecZone { Id = noms[i], X = 365 + i * 175, Y = 808, L = 150, H = 82 });
            _etatZones++;
        }

        // ------------------------------------------------------------------
        //  Ce que l'enfant choisit
        // ------------------------------------------------------------------
        public override void Appuie(string id)
        {
            if (!_ouvert || id == null) return;
            _sansRien = 0;
            if (id.StartsWith("f:")) { int k = int.Parse(id.Substring(2)); if (k >= 0 && k < _familles.Count) { _avance = -1; if (k == _courante) return; Ouvre(k); Son("pop", 0); } return; }
            if (id.StartsWith("c:"))
            {
                var f = _familles[_courante]; int i = int.Parse(id.Substring(2));
                if (i == -2) { f.Page = (f.Page + 1) * 9 < f.Pieces.Count ? f.Page + 1 : 0; _avance = -1; Ouvre(_courante); Son("pop", 0); return; }
                if (i == -1) { if (f.Choix >= 0) { Enleve(f, true); Son("pop", 0); MarqueLeChoix(); Regarde(); } return; }
                if (i < 0 || i >= f.Pieces.Count || (i == f.Choix && !_vols.Any(v => v.F == f))) return;
                if (f.Cle == "magie") Magie(f, i, false); else Choisis(f, i, false);
                return;
            }
            if (_surprise >= 0) return;
            if (id == "surprise")
            {
                _surprise = 0; _surpriseFaite = 0; _avance = -1; Son("tambour", 0); Dit("Roulement de tambour…");
                // des yeux, un nez, une bouche ; des oreilles ou un chapeau ; quelque chose au cou ; et parfois un monde magique
                _surprises = new List<Famille> { F("yeux"), F("nez"), F("bouche"), Hasard() < .5 ? F("oreilles") : F("chapeau"), F("cou"), F("magie") };
                Enleve(_surprises[3] == F("chapeau") ? F("oreilles") : F("chapeau"), true);
            }
            else if (id == "photo") { _flashT = 1; Son("clic", 0); Demande("photo"); Reussites++; Dit("Clic-clac ! Quelle belle photo ! Elle est dans l'album."); }
            else if (id == "nu") ToutEnlever();
        }

        /// <summary>Un monde, un miroir fou ou une bulle : chacun remplace celui de sa sorte.</summary>
        private void Magie(Famille f, int i, bool duCiel)
        {
            var p = f.Pieces[i];
            if (p.Ou == "R") { _bulle = i; Choisis(f, i, duCiel); return; }
            f.Choix = i; f.Coche.Op = 1; MarqueSiOuverte(f);
            if (p.Ou.StartsWith("monde:")) { _mondeChoisi = i; ChangeLeMonde(p.Ou.Substring(6)); }
            else { MiroirFou = int.Parse(p.Ou.Substring(7)); _fouChoisi = i; }
            if (!duCiel) { Son("sifflet", 0); Dit(Majuscule(p.Nom) + " !"); Pluie(18); }
        }
        private void MarqueSiOuverte(Famille f) { if (f == _familles[_courante]) MarqueLeChoix(); }
        private void ChangeLeMonde(string dessin) { if (_monde != null) Monde.Retire(_monde); _monde = dessin == null ? null : Pose(Monde, dessin, 0, 0); if (_monde != null) _monde.Op = 0; }

        /// <summary>La pièce quitte sa carte (ou tombe du ciel) et vole jusqu'au visage.</summary>
        private void Choisis(Famille f, int i, bool duCiel)
        {
            for (int v = _vols.Count - 1; v >= 0; v--) if (_vols[v].F == f) { Atterris(_vols[v], false); _vols.RemoveAt(v); }      // un vol déjà parti se pose tout de suite
            var p = f.Pieces[i];
            var vol = new Vol { F = f, Index = i, Bouts = Assemble(p), D = duCiel ? 0.42 : 0.5, DuCiel = duCiel };
            Boite(p, out double x0, out double x1, out double ecart);
            foreach (var b in vol.Bouts) if (b.Cote != 0) b.X = b.Cote * ecart;
            if (duCiel) { vol.X0 = CX + Entre(-120, 120); vol.Y0 = -160; vol.S0 = 1; }
            else
            {
                CaseDe(Math.Max(0, Cases().IndexOf(i)), out double x, out double y);
                vol.S0 = Math.Min(1.5, Math.Min(142 / (x1 - x0), 154 / (p.Y1 - p.Y0)));
                vol.X0 = x + 85 - (x0 + x1) / 2 * vol.S0; vol.Y0 = y + 100 - (p.Y0 + p.Y1) / 2 * vol.S0;
            }
            foreach (var b in vol.Bouts) Effets.Ajoute(b.O);
            Place(vol.Bouts, vol.X0, vol.Y0, vol.S0);
            _vols.Add(vol);
            f.Choix = i; f.Coche.Op = 1; MarqueSiOuverte(f);
            if (!duCiel) { Son("pop", 0); Dit(Majuscule(p.Nom) + " !"); }
        }
        private static string Majuscule(string s) => char.ToUpper(s[0]) + s.Substring(1);

        private void Atterris(Vol v, bool fete)
        {
            foreach (var b in v.Bouts) Effets.Retire(b.O);
            v.F.Choix = v.Index; v.F.Age = 0; v.F.Coche.Op = 1;
            Habille(v.F);
            if (!fete) return;
            var p = v.F.Pieces[v.Index];
            Ancre(TetePrincipale, p, 0, out double x, out double y, out _, out _, out _); Deforme(ref x, ref y);
            for (int i = 0; i < 9; i++) { double a = Math.PI * 2 * i / 9 + Hasard(); _etoiles.Lance(x, y, Math.Cos(a) * 260 * Entre(.6, 1), Math.Sin(a) * 260 * Entre(.6, 1) - 60, 420, Entre(.45, .75), Entre(.7, 1.2), 0, Entre(-200, 200)); }
            if (v.DuCiel) return;
            if (p.Nom.Contains("clown")) Son("pouet", 0); else Son("note", 3 + _familles.IndexOf(v.F));
            if (p.Nom.Contains("bisou") || p.Nom.Contains("cœur")) for (int i = 0; i < 5; i++) _coeurs.Lance(x + Entre(-40, 40), y, Entre(-80, 80), Entre(-260, -160), 60, 1.2, Entre(.9, 1.4));
            if (!_dejaComplet) _avance = 1.2;      // au début, on passe tout seul des yeux au nez, puis à la bouche
            Regarde();
        }

        /// <summary>Met à chaque tête la pièce choisie dans cette famille (ou l'enlève).</summary>
        private void Habille(Famille f)
        {
            foreach (var t in _tetes) Habille(t, f);
            Replace();
        }
        private void Habille(Tete t, Famille f)
        {
            if (t.Pieces.TryGetValue(f, out var vieux)) { foreach (var b in vieux) Porte.Retire(b.O); t.Pieces.Remove(f); }
            if (f.Cle == "yeux") { foreach (var o in t.Paupieres) Porte.Retire(o); t.Paupieres.Clear(); }
            int i = f.Cle == "magie" ? _bulle : f.Choix;
            if (i < 0 || _vols.Any(v => v.F == f && v.Index == i)) return;
            var p = f.Pieces[i]; var l = Assemble(p); t.Pieces[f] = l;
            foreach (var b in l) if (b.Role != "devant") Porte.Avant(_reperes[f.Cle], b.O);
            foreach (var y in p.Yeux)
            {
                t.Paupieres.Add(Porte.Avant(_reperes[f.Cle], new VecObjet { Genre = VecGenre.Plein, Couleur = Paupiere, Op = 0 }));
                t.Paupieres.Add(Porte.Avant(_reperes[f.Cle], new VecObjet { Genre = VecGenre.Ligne, Couleur = Encre, Epaisseur = 5, Op = 0 }));
            }
            foreach (var b in l) if (b.Role == "devant") Porte.Avant(_reperes[f.Cle], b.O);
        }

        /// <summary>Retire ce qui est porté d'une famille ; « tombe » : la pièce saute et tombe par terre.</summary>
        private void Enleve(Famille f, bool tombe)
        {
            foreach (var t in _tetes)
            {
                if (!t.Pieces.TryGetValue(f, out var l)) continue;
                t.Pieces.Remove(f);
                foreach (var b in l) { Porte.Retire(b.O); if (tombe && _chutes.Count < 40) { Effets.Ajoute(b.O); _chutes.Add(new Chute { O = b.O, VX = Entre(-260, 260), VY = Entre(-520, -300), VR = Entre(-300, 300) }); } }
                if (f.Cle == "yeux") { foreach (var o in t.Paupieres) Porte.Retire(o); t.Paupieres.Clear(); }
            }
            for (int v = _vols.Count - 1; v >= 0; v--) if (_vols[v].F == f) { foreach (var b in _vols[v].Bouts) Effets.Retire(b.O); _vols.RemoveAt(v); }
            if (f.Cle == "magie") { _bulle = _mondeChoisi = _fouChoisi = -1; MiroirFou = 0; ChangeLeMonde(null); }
            f.Choix = -1; f.Coche.Op = 0;
        }

        private void ToutEnlever()
        {
            bool avait = _familles.Any(f => f.Choix >= 0);
            foreach (var f in _familles) Enleve(f, true);
            _complet = false; _avance = -1; _surprise = -1;
            MarqueLeChoix();
            if (!avait) return;
            Son("pof", 0); Dit("Hop ! On enlève tout ! " + (Prenom == "toi" ? "Te revoilà !" : "Coucou " + Prenom + " !"));
            foreach (var f in _familles) f.Page = 0;
            Ouvre(0);
        }

        /// <summary>Des yeux, un nez, une bouche : la transformation est réussie.</summary>
        private void Regarde()
        {
            bool complet = F("yeux").Choix >= 0 && F("nez").Choix >= 0 && F("bouche").Choix >= 0;
            if (complet && !_complet && _surprise < 0)
            {
                _avance = -1; Reussites++; Pluie(24); Son("sifflet", 0);
                Dit(_dejaComplet ? "Encore une nouvelle tête !" : "Oh ! " + (Prenom == "toi" ? "Te voilà transformé !" : Prenom + ", quelle drôle de tête !") + " Et si on ajoutait des oreilles, ou un chapeau ?");
                if (_depuisBravo > 25) { _depuisBravo = 0; Bravo(); }
                _dejaComplet = true;
            }
            _complet = complet;
        }
        private void Pluie(int n) { for (int i = 0; i < n; i++) (i % 4 == 3 ? _coeurs : _etoiles).Lance(Entre(MirX + 60, MirX + MirL - 60), Entre(MirY + 40, MirY + 360), Entre(-60, 60), Entre(-160, 20), 260, Entre(.7, 1.2), Entre(.8, 1.5), 0, Entre(-200, 200)); }

        // ------------------------------------------------------------------
        //  Ce que voit la caméra
        // ------------------------------------------------------------------
        /// <summary>La taille des images de la caméra.</summary>
        public void Camera(int largeur, int hauteur)
        {
            if (_image && largeur == _camL && hauteur == _camH) return;
            if (_sansCamera) { foreach (var t in _tetes) Deshabille(t); _tetes.Clear(); }      // la caméra est revenue : le bonhomme laisse la place
            _camL = largeur; _camH = hauteur; _image = true; _sansCamera = false; _cadre = false;
            _verre.Op = 0; _tete.Op = _teteNez.Op = _teteYeux.Op = _teteBouche.Op = 0;
            CadreParDefaut(); _k = _kVise; _px = _pxVise; _py = _pyVise;
        }
        /// <summary>Pas de caméra : on habille un bonhomme à la place.</summary>
        public void SansCamera()
        {
            if (_sansCamera) return;
            _sansCamera = true; _image = false; _verre.Op = 1; _guide.Op = 0;
            foreach (var q in _tetes) Deshabille(q);
            _tetes.Clear();
            var t = new Tete { Numero = -1, Op = 1, Vue = double.MaxValue, V = Bonhomme() }; _tetes.Add(t);
            foreach (var f in _familles) Habille(t, f);
            Dit("Je ne trouve pas la caméra. Alors on déguise ce bonhomme !");
            Replace();
        }
        /// <summary>Le visage dessiné, décrit comme un vrai.</summary>
        private static VisageVu Bonhomme()
        {
            const double k = 1.05; double x = CX, y = CY + 40;
            return new VisageVu
            {
                Numero = -1, OeilGX = x - 52 * k, OeilGY = y, OeilDX = x + 52 * k, OeilDY = y, NezX = x, NezY = y + 58 * k, BaseNezX = x, BaseNezY = y + 74 * k, BoucheX = x, BoucheY = y + 122 * k, BoucheLargeur = 88 * k,
                LevreHautX = x, LevreHautY = y + 104 * k, LevreBasX = x, LevreBasY = y + 140 * k, FrontX = x, FrontY = y - 128 * k, MentonX = x, MentonY = y + 214 * k, JoueGX = x - 150 * k, JoueGY = y + 24 * k, JoueDX = x + 150 * k, JoueDY = y + 24 * k,
                Ecart = 104 * k, OeilG = .3, OeilD = .3, Confiance = 1,
            };
        }

        /// <summary>Les visages trouvés dans la dernière image de la caméra (dans son repère à elle, pas encore en miroir).</summary>
        public void Voit(List<VisageVu> visages)
        {
            if (_sansCamera) return;
            _bruts = visages ?? new List<VisageVu>(); _instant = _temps;
            if (_bruts.Count > 0)
            {
                _dernierVisage = _temps;
                if (!_salue && _ouvert) { _salue = true; if (!VoixOccupee()) Dit((Prenom == "toi" ? "Coucou" : "Coucou " + Prenom) + " ! C'est toi, dans le miroir magique !"); }
            }
            foreach (var v in _bruts)
            {
                var t = _tetes.Find(q => q.Numero == v.Numero);
                if (t == null)
                {
                    // le même visage retrouvé après une absence reprend ses affaires sans faire de bruit
                    t = new Tete { Numero = v.Numero }; _tetes.Add(t);
                    foreach (var f in _familles) Habille(t, f);
                }
                t.V = v; t.Vue = _temps;
                // de combien ses yeux sont fermés : on apprend d'abord comment ils sont quand ils sont ouverts
                Oeil(v.OeilG, ref t.OuvertG, ref t.FermeG); Oeil(v.OeilD, ref t.OuvertD, ref t.FermeD);
            }
        }
        private static void Oeil(double mesure, ref double ouvert, ref double ferme)
        {
            ouvert += (mesure - ouvert) * (mesure > ouvert ? .2 : .004); ouvert = Math.Max(.16, ouvert);
            ferme = Borne((ouvert * .68 - mesure) / (ouvert * .34));
        }

        // Le cadrage : le visage au milieu et assez grand, sans à-coups.
        private double Couvre => Math.Max(MirL / _camL, MirH / _camH);
        private void CadreParDefaut() { _kVise = Couvre; _pxVise = CX - _camL * _kVise / 2; _pyVise = CY - _camH * _kVise / 2; }
        private void Cadre(double dt)
        {
            if (!_image) return;
            var v = _bruts.Count > 0 ? _bruts[0] : null;
            if (v != null)
            {
                double haut = Math.Sqrt((v.FrontX - v.MentonX) * (v.FrontX - v.MentonX) + (v.FrontY - v.MentonY) * (v.FrontY - v.MentonY));
                double k = Borne(MirH * .37 / Math.Max(20, haut), Couvre, Couvre * 2.3), x = _camL - (v.FrontX + v.MentonX) / 2, y = (v.FrontY + v.MentonY) / 2;
                if (_bruts.Count > 1)
                {
                    // quelqu'un à côté de l'enfant : on garde les deux dans le miroir
                    var w = _bruts[1]; double x2 = _camL - (w.FrontX + w.MentonX) / 2;
                    k = Borne(Math.Min(k, MirL * .52 / Math.Max(20, Math.Abs(x2 - x))), Couvre, Couvre * 2.3); x = (x + x2) / 2;
                }
                // où il serait avec le cadrage visé maintenant : tant qu'il reste vers le milieu, on ne bouge pas
                double dx = _pxVise + x * _kVise - CX, dy = _pyVise + y * _kVise - (CY + 34);
                if (!_cadre || Math.Abs(dx) > MirL * .13 || Math.Abs(dy) > MirH * .12 || k / _kVise > 1.3 || k / _kVise < .78) _bouge = true;
                if (_bouge) { _kVise = k; _pxVise = CX - x * k; _pyVise = CY + 34 - y * k; if (_cadre) _bouge = Math.Abs(_k / _kVise - 1) > .03 || Math.Abs(_px - _pxVise) > 14 || Math.Abs(_py - _pyVise) > 14; _cadre = true; }
            }
            else if (_temps - _dernierVisage > 4) { CadreParDefaut(); _cadre = false; }
            Tient(_kVise, ref _pxVise, ref _pyVise);
            double u = 1 - Math.Exp(-dt * 2.4);
            _k += (_kVise - _k) * u; _px += (_pxVise - _px) * u; _py += (_pyVise - _py) * u;
            Tient(_k, ref _px, ref _py);
        }
        /// <summary>L'image remplit toujours tout le miroir.</summary>
        private void Tient(double k, ref double x, ref double y) { x = Borne(x, MirX + MirL - _camL * k, MirX); y = Borne(y, MirY + MirH - _camH * k, MirY); }

        /// <summary>Un visage de la caméra, en miroir et dans la page.</summary>
        private VisageVu DansLaPage(VisageVu v)
        {
            if (_sansCamera) return v;
            double X(double x) => _px + (_camL - x) * _k; double Y(double y) => _py + y * _k;
            return new VisageVu
            {
                Numero = v.Numero, OeilGX = X(v.OeilDX), OeilGY = Y(v.OeilDY), OeilDX = X(v.OeilGX), OeilDY = Y(v.OeilGY), NezX = X(v.NezX), NezY = Y(v.NezY), BaseNezX = X(v.BaseNezX), BaseNezY = Y(v.BaseNezY),
                BoucheX = X(v.BoucheX), BoucheY = Y(v.BoucheY), BoucheLargeur = v.BoucheLargeur * _k, LevreHautX = X(v.LevreHautX), LevreHautY = Y(v.LevreHautY), LevreBasX = X(v.LevreBasX), LevreBasY = Y(v.LevreBasY),
                FrontX = X(v.FrontX), FrontY = Y(v.FrontY), MentonX = X(v.MentonX), MentonY = Y(v.MentonY), JoueGX = X(v.JoueDX), JoueGY = Y(v.JoueDY), JoueDX = X(v.JoueGX), JoueDY = Y(v.JoueGY),
                Penche = -v.Penche, Tourne = -v.Tourne, Bouche = v.Bouche, OeilG = v.OeilD, OeilD = v.OeilG, Ecart = v.Ecart * _k, Confiance = v.Confiance,
            };
        }

        private Tete TetePrincipale => _tetes.OrderByDescending(t => t.Partie ? 0 : t.V?.Ecart ?? 0).FirstOrDefault();

        // ------------------------------------------------------------------
        //  Poser les pièces sur un visage
        // ------------------------------------------------------------------
        /// <summary>Où va une pièce sur une tête : le point d'attache dans la page, son échelle en largeur et en hauteur, son angle.</summary>
        private void Ancre(Tete t, Piece p, int cote, out double x, out double y, out double sx, out double sy, out double r)
        {
            if (t?.V == null) { x = CX; y = CY - 20; sx = sy = 1.3; r = 0; return; }
            var v = DansLaPage(t.V);
            double a = v.Penche * Math.PI / 180, ux = Math.Cos(a), uy = Math.Sin(a), vx = -uy, vy = ux;      // vers la droite du visage, vers son menton
            double ct = Borne(Math.Cos(v.Tourne * Math.PI / 180), .5), st = Math.Sin(v.Tourne * Math.PI / 180), e = v.Ecart;
            double haut = Math.Sqrt((v.FrontX - v.MentonX) * (v.FrontX - v.MentonX) + (v.FrontY - v.MentonY) * (v.FrontY - v.MentonY));
            // la largeur de la tête, ramenée à l'écart des yeux (la tête d'un enfant est plus large que celle d'un adulte, à écart égal)
            double l = Borne(Math.Sqrt((v.JoueGX - v.JoueDX) * (v.JoueGX - v.JoueDX) + (v.JoueGY - v.JoueDY) * (v.JoueGY - v.JoueDY)) / ct / 2.25, e * .85, e * 1.35);
            double mil = (v.OeilGX + v.OeilDX) / 2, miy = (v.OeilGY + v.OeilDY) / 2, unite = e;
            r = v.Penche; sx = ct; sy = 1;
            switch (p.Ou)
            {
                case "Y": x = mil; y = miy; sx = Borne(Math.Sqrt((v.OeilGX - v.OeilDX) * (v.OeilGX - v.OeilDX) + (v.OeilGY - v.OeilDY) * (v.OeilGY - v.OeilDY)) / e, .5, 1.05); break;
                case "NC":
                case "N": x = Mel(v.NezX, v.BaseNezX, .3); y = Mel(v.NezY, v.BaseNezY, .3); sx = Mel(1, ct, .6) * (p.Ou == "NC" ? t.Cote : 1); break;
                case "M": x = Mel(v.BaseNezX, v.LevreHautX, .55); y = Mel(v.BaseNezY, v.LevreHautY, .55); break;
                case "B":
                    {
                        x = v.BoucheX * .5 + (v.LevreHautX + v.LevreBasX) * .25; y = v.BoucheY * .5 + (v.LevreHautY + v.LevreBasY) * .25;
                        double large = Mel(1, Borne(v.BoucheLargeur / (e * .84), .9, 1.35), .5);                          // un vrai sourire élargit le faux
                        sx = ct * large; sy = large * (1 + .42 * Borne((v.Bouche - .06) / .6)); break;          // et il s'ouvre avec sa bouche
                    }
                case "J": x = v.BoucheX * .5 + (v.LevreHautX + v.LevreBasX) * .25; y = v.BoucheY * .5 + (v.LevreHautY + v.LevreBasY) * .25; unite = l; sx = Mel(1, ct, .7); sy = Borne(haut / (l * 2.85), .8, 1.25); break;
                case "V":
                    {
                        // tout autour : le trou de la pièce épouse le visage, en largeur et en hauteur
                        x = (v.FrontX + v.MentonX) / 2 + (v.JoueGX + v.JoueDX - v.FrontX - v.MentonX) * .2; y = (v.FrontY + v.MentonY) / 2; unite = l;
                        sx = Mel(1, ct, .35); sy = Borne(haut / (l * 2.85), .8, 1.25); break;
                    }
                case "H": x = v.FrontX; y = v.FrontY; unite = l; sx = Mel(1, ct, .4); r += t.AngleY * .5; break;
                case "Q": unite = l; x = v.FrontX + ux * cote * l * .74 * ct - vx * l * .28; y = v.FrontY + uy * cote * l * .74 * ct - vy * l * .28; sx = Mel(1, ct, .5); r += cote * 16 + t.AngleY; break;
                case "P":
                    {
                        unite = l; double jx = cote < 0 ? v.JoueGX : v.JoueDX, jy = cote < 0 ? v.JoueGY : v.JoueDY;
                        x = jx - vx * l * .16 - ux * cote * l * .12; y = jy - vy * l * .16 - uy * cote * l * .12;
                        sx = Borne(1 - 1.7 * cote * st, 0, 1.15); r += t.AngleY * .8; break;                     // l'oreille de l'autre côté se cache quand il tourne la tête
                    }
                case "C": unite = l; x = v.MentonX + vx * haut * .3; y = Math.Min(v.MentonY + Math.Abs(vy) * haut * .3, Math.Max(v.MentonY - haut * .02, MirY + MirH - (p.Y1 - p.AY) * l / p.Ref * .8));      // s'il n'y a plus de place sous le menton, il remonte un peu
                    sx = Mel(1, ct, .5); r *= .35; break;
                default:
                    {
                        // la bulle : du côté où il y a de la place
                        unite = l; int c = v.NezX > CX + 60 ? -1 : 1; x = v.FrontX + c * l * 1.25; y = v.FrontY + l * .25; sx = c; r = 0; break;
                    }
            }
            sx *= unite / p.Ref; sy *= unite / p.Ref;
            // un chapeau trop haut pour ce qui reste au-dessus de la tête descend un peu sur le front, puis se tasse, plutôt que d'être coupé
            if (p.Ou == "H" || p.Ou == "Q")
            {
                double faut = (p.AY - p.Y0) * sy, reste = y - MirY - 10, manque = Math.Max(0, faut - reste), d = Math.Min(manque * .5, unite * (p.Ou == "H" ? .2 : .1));
                x += vx * d; y += vy * d;
                double k = Borne((reste + d) / Math.Max(1, faut), .62, 1); sy *= k; sx *= Mel(1, k, .25);
            }
            // une bulle reste tout entière dans le miroir
            if (p.Ou == "R") x = Borne(x, MirX + 10 + (sx < 0 ? p.X1 * -sx : 0), MirX + MirL - 10 - (sx > 0 ? p.X1 * sx : 0));
        }

        /// <summary>Le miroir fou déforme aussi l'endroit où arrive une pièce.</summary>
        private void Deforme(ref double x, ref double y) { x = CX + (x - CX) * DefX; y = CY + (y - CY) * DefY; }
        /// <summary>Le miroir fou : ce qu'il fait à l'image et aux pièces portées, autour du milieu du miroir (étirement, biais en degrés).</summary>
        public double DefX { get; private set; } = 1;
        public double DefY { get; private set; } = 1;
        public double Biais { get; private set; }
        public const double DefCX = CX, DefCY = CY;
        private double _fouT;
        private void AvanceFou(double dt)
        {
            _fouT = MiroirFou == 4 ? _fouT + dt : 0;
            double vx = MiroirFou == 1 ? 1.5 : MiroirFou == 5 ? 1.4 : MiroirFou == 4 ? 1.18 + .1 * Math.Sin(_fouT * 9) : 1, vy = MiroirFou == 2 ? 1.42 : MiroirFou == 3 ? -1 : MiroirFou == 5 ? 1.4 : MiroirFou == 4 ? 1.18 + .1 * Math.Sin(_fouT * 7.3 + 1) : 1, vb = MiroirFou == 4 ? 7 * Math.Sin(_fouT * 6.1) : 0;
            double u = 1 - Math.Exp(-dt * (MiroirFou == 4 ? 20 : 9));
            DefX += (vx - DefX) * u; DefY += (vy - DefY) * u; Biais += (vb - Biais) * u;
        }
        /// <summary>L'image doit passer en couleurs de vieille photo.</summary>
        public bool VieillePhoto => _mondeChoisi >= 0 && F("magie").Pieces[_mondeChoisi].Ou == "monde:w_photo";

        /// <summary>Remet chaque pièce à sa place sur chaque visage (à chaque image de la caméra, et à chaque image du jeu).</summary>
        public void Replace()
        {
            foreach (var t in _tetes)
            {
                if (t.V == null) continue;
                foreach (var q in t.Pieces)
                {
                    var f = q.Key; var p = f.Pieces[f.Cle == "magie" ? _bulle : f.Choix < 0 ? 0 : f.Choix];
                    double pop = f.Age < 0.5 ? Rebond(f.Age / 0.45) : 1;
                    foreach (var b in q.Value)
                    {
                        Ancre(t, p, b.Cote, out double x, out double y, out double sx, out double sy, out double r);
                        double m = b.Role == "devant" && sx < 0 ? -1 : 1;                     // une bulle à gauche : sa pointe se retourne, pas ce qui est écrit
                        double a = r * Math.PI / 180, c = Math.Cos(a), s = Math.Sin(a), miroir = b.Cote == 0 ? 1 : b.Cote;
                        double lx = (b.X - p.AX) * sx * pop * miroir, ly = (b.Y - p.AY) * sy * pop;
                        if (b.Role == "pupille") { lx += _ox * p.Course * b.E * Math.Abs(sx) * pop; ly += _oy * p.Course * b.E * sy * pop; }
                        b.O.X = x + lx * c - ly * s; b.O.Y = y + lx * s + ly * c;
                        b.O.SX = b.E * sx * pop * miroir * m; b.O.SY = b.E * sy * pop; b.O.R = r; b.O.Op = t.Op;
                    }
                    if (f.Cle == "yeux") Paupieres(t, p, pop);
                }
            }
        }

        /// <summary>Les gros yeux clignent quand l'enfant cligne : le haut du blanc de l'œil, jusqu'à une ligne qui descend.</summary>
        private void Paupieres(Tete t, Piece p, double pop)
        {
            if (t.Paupieres.Count < p.Yeux.Count * 2) return;
            Ancre(t, p, 0, out double x, out double y, out double sx, out double sy, out double r);
            double a = r * Math.PI / 180, c = Math.Cos(a), s = Math.Sin(a);
            for (int i = 0; i < p.Yeux.Count; i++)
            {
                var o = p.Yeux[i]; var plein = t.Paupieres[2 * i]; var cil = t.Paupieres[2 * i + 1];
                double ferme = p.Yeux.Count == 1 ? Math.Max(t.FermeG, t.FermeD) : (o[0] < 0 ? t.FermeD : t.FermeG);      // en miroir, son œil gauche est à gauche
                ferme = ferme < .12 ? 0 : ferme;
                if (ferme <= 0 || t.Op < .5) { plein.Op = cil.Op = 0; continue; }
                double rx = o[2] - 2.5, ry = o[3] - 2.5, yc = -ry + 2 * ry * Borne(ferme, 0, .999), a0 = Math.Asin(Borne(yc / ry, -1, 1));
                const int n = 16; var pts = new double[(n + 1) * 2];
                for (int k = 0; k <= n; k++)
                {
                    double an = Math.PI - a0 + (Math.PI + 2 * a0) * k / n, lx = (o[0] + rx * Math.Cos(an) - p.AX) * sx * pop, ly = (o[1] + ry * Math.Sin(an) - p.AY) * sy * pop;
                    pts[2 * k] = x + lx * c - ly * s; pts[2 * k + 1] = y + lx * s + ly * c;
                }
                plein.Points = pts; plein.Etat++; plein.Op = t.Op;
                cil.Points = new[] { pts[0], pts[1], pts[n * 2], pts[n * 2 + 1] }; cil.Etat++; cil.Epaisseur = Math.Max(3, 5 * sy); cil.Op = t.Op;
            }
        }

        // ------------------------------------------------------------------
        //  Une image du jeu
        // ------------------------------------------------------------------
        public override void Avance(double dt)
        {
            if (dt <= 0 || !_ouvert) return;
            dt = Math.Min(dt, 0.1);
            _temps += dt; _sansRien += dt; _depuisBravo += dt;

            if (_sansRien > 24 && !_complet && !VoixOccupee())
            {
                _sansRien = 0;
                if (_sansCamera || _temps - _dernierVisage < 6) Rappelle(Consigne);      // la caméra ne voit personne : on n'appelle pas une chaise vide
            }
            if (_avance >= 0 && (_avance -= dt) < 0)
            {
                int suivante = _familles.FindIndex(f => (f.Cle == "yeux" || f.Cle == "nez" || f.Cle == "bouche") && f.Choix < 0);
                if (suivante >= 0 && suivante != _courante) Ouvre(suivante);
            }
            if (_surprise >= 0)
            {
                _surprise += dt;
                while (_surpriseFaite < _surprises.Count && _surprise >= 0.9 + _surpriseFaite * 0.2)
                {
                    var f = _surprises[_surpriseFaite++];
                    if (f.Cle != "magie") { Choisis(f, _alea.Next(f.Pieces.Count), true); continue; }
                    if (Hasard() < .5) continue;
                    var sortes = Enumerable.Range(0, f.Pieces.Count).Where(i => !f.Pieces[i].Ou.StartsWith("miroir:")).ToList();
                    Magie(f, sortes[_alea.Next(sortes.Count)], true);
                }
                if (_surprise >= 0.9 + _surprises.Count * 0.2 + 0.5)
                {
                    _surprise = -1; Son("boum", 0); Pluie(22);
                    Dit("Surprise ! " + Majuscule(Nom(_surprises[0])) + ", " + Nom(_surprises[1]) + ", " + Nom(_surprises[2]) + " et " + Nom(_surprises[3]) + " !");
                    _complet = _dejaComplet = true; Reussites++;
                    if (_depuisBravo > 25) { _depuisBravo = 0; Bravo(); }
                }
            }

            // --- Le regard : les gros yeux regardent où l'enfant regarde ; fixer le miroir fait jaillir quelques étoiles ---
            bool regarde = _temps - _vu < 1.2;
            double tx = regarde ? Borne((_rx - CX) / 420, -1, 1) : 0, ty = regarde ? Borne((_ry - CY) / 380, -1, 1) : 0;
            _ox += (tx - _ox) * Math.Min(1, dt * 9); _oy += (ty - _oy) * Math.Min(1, dt * 9);
            _repos -= dt;
            if (regarde && _rx > MirX + 30 && _rx < MirX + MirL - 30 && _ry > MirY + 30 && _ry < MirY + MirH - 30 && Distance(_rx, _ry, _fx, _fy) < 95) _fixe += dt; else { _fixe = 0; _fx = _rx; _fy = _ry; }
            if (_fixe > Fixation + .2 && _repos <= 0)
            {
                _fixe = 0; _repos = 2.6;
                for (int i = 0; i < 7; i++) (i % 3 == 2 ? _coeurs : _etoiles).Lance(_rx + Entre(-26, 26), _ry + Entre(-26, 26), Entre(-120, 120), Entre(-220, -60), 260, Entre(.5, .9), Entre(.6, 1.1), 0, Entre(-200, 200));
            }

            if (!_image && !_sansCamera && _temps > 12) SansCamera();      // la caméra ne donne rien : on n'attend pas devant un miroir noir
            foreach (var f in _familles) f.Age += dt;
            Cadre(dt); AvanceFou(dt);
            Tetes(dt);
            if (_monde != null) _monde.Op = Math.Min(1, _monde.Op + dt * 3);
            if (_sansCamera)
            {
                _tete.Op = 1; _teteYeux.Op = F("yeux").Choix < 0 ? 1 : 0; _teteNez.Op = F("nez").Choix < 0 ? 1 : 0; _teteBouche.Op = F("bouche").Choix < 0 ? 1 : 0;
            }
            _guide.Op += ((_image && !_sansCamera && _temps - _dernierVisage > 1.6 ? .55 : 0) - _guide.Op) * Math.Min(1, dt * 3);

            Replace();
            AvanceVols(dt);
            for (int i = _chutes.Count - 1; i >= 0; i--)
            {
                var c = _chutes[i];
                c.Age += dt; c.VY += 1700 * dt; c.O.X += c.VX * dt; c.O.Y += c.VY * dt; c.O.R += c.VR * dt; c.O.Op = Borne((1.0 - c.Age) * 3);
                if (c.Age >= 1.0) { Effets.Retire(c.O); _chutes.RemoveAt(i); }
            }
            if (_flashT > 0) { _flashT = Math.Max(0, _flashT - dt * 2.4); _flash.Op = _flashT * _flashT; }
            _etoiles.Avance(dt); _coeurs.Avance(dt);
            AvanceMots(dt);
        }
        private static string Nom(Famille f) => f.Choix >= 0 ? f.Pieces[f.Choix].Nom : "rien";

        private void Tetes(double dt)
        {
            for (int i = _tetes.Count - 1; i >= 0; i--)
            {
                var t = _tetes[i];
                if (_sansCamera) { t.Op = 1; continue; }
                t.Partie = _temps - t.Vue > .45;
                t.Op = Borne(t.Op + (t.Partie ? -dt * 4 : dt * 8));
                if (t.Partie && t.Op <= 0)
                {
                    Deshabille(t); _tetes.RemoveAt(i); continue;
                }
                // un petit ressort : les oreilles et les antennes gigotent quand la tête bouge
                double nez = _sansCamera ? 0 : -(t.V.NezX - (t.V.OeilGX + t.V.OeilDX) / 2) / Math.Max(1, t.V.Ecart); if (nez > .14) t.Cote = 1; else if (nez < -.14) t.Cote = -1;      // l'image est en miroir
                double x = t.V.FrontX * _k / Math.Max(1, t.V.Ecart * _k);
                double pousse = double.IsNaN(t.VuX) ? 0 : Borne((x - t.VuX) * 60, -14, 14); t.VuX = x;
                t.VitesseY += (-t.AngleY * 120 - t.VitesseY * 9 + pousse * 90) * dt; t.AngleY = Borne(t.AngleY + t.VitesseY * dt, -22, 22);
            }
        }

        private void Deshabille(Tete t)
        {
            foreach (var l in t.Pieces.Values) foreach (var b in l) Porte.Retire(b.O);
            foreach (var o in t.Paupieres) Porte.Retire(o);
        }

        private void AvanceVols(double dt)
        {
            for (int i = _vols.Count - 1; i >= 0; i--)
            {
                var v = _vols[i]; var p = v.F.Pieces[v.Index];
                v.T += dt;
                double u = Borne(v.T / v.D), w = v.DuCiel ? u * u : Doux(u);
                Ancre(TetePrincipale, p, 0, out double ax, out double ay, out double sx, out double sy, out double r);
                if (p.Paire && TetePrincipale?.V != null) { var g = DansLaPage(TetePrincipale.V); ax = (g.OeilGX + g.OeilDX) / 2; ay = Mel((g.OeilGY + g.OeilDY) / 2, g.FrontY, p.Ou == "Q" ? 1 : .2); }
                sy = Math.Abs(sy); ax -= p.AX * sy; ay -= p.AY * sy; Deforme(ref ax, ref ay);
                double x = Mel(v.X0, ax, w), y = Mel(v.Y0, ay, w) - (v.DuCiel ? 0 : 150 * 4 * u * (1 - u)), s = Mel(v.S0, sy, w) * (1 + .25 * Math.Sin(Math.PI * u));
                Place(v.Bouts, x, y, s, r * w + (v.DuCiel ? 0 : -24 * Math.Sin(Math.PI * u)));
                if (Hasard() < dt * 30) _etoiles.Lance(x + Entre(-20, 20), y + Entre(-20, 20), 0, 40, 100, .4, Entre(.3, .6), 0, 200);
                if (u >= 1) { _vols.RemoveAt(i); Atterris(v, true); }
            }
        }
    }
}

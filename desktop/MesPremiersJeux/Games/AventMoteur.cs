using System;
using System.Collections.Generic;
using System.Globalization;

namespace MesPremiersJeux.Games
{
    // ════════════════════════════════════════════════════════════════════
    //  Le calendrier de l'Avent.
    //
    //  Un village de Noël sous la neige, avec son marché, son manège et sa
    //  grande roue. Vingt-quatre cases (des boules de Noël numérotées) y sont
    //  accrochées. L'enfant regarde la case du jour : elle s'ouvre en grand
    //  dans une boule de verre, la surprise s'anime tant qu'il la regarde,
    //  puis elle va prendre sa place dans le village, où elle reste vivante.
    //  Chaque case ouverte allume aussi une boule sur le grand sapin ; le 24,
    //  le traîneau passe devant la lune.
    //
    //  Les cases des jours passés peuvent toujours s'ouvrir (on rattrape) ;
    //  celles des jours à venir attendent (« Encore trois dodos ! ») — un
    //  appui long du parent les ouvre en avance, sans que ce soit retenu.
    //
    //  Ce que le moteur signale à l'application (par Demande) : « ouvre:7 » —
    //  la case 7 vient d'être ouverte pour de bon (à retenir).
    // ════════════════════════════════════════════════════════════════════

    internal sealed class AventMoteur : VecMoteur
    {
        private const double BulleX = 800, BulleY = 430;

        public readonly VecCalque Ciel = new VecCalque(), Decor = new VecCalque(), Village = new VecCalque(), Neige = new VecCalque(),
            Cases = new VecCalque(), Voile = new VecCalque(), Bulle = new VecCalque(), Effets = new VecCalque();
        private readonly VecCalque[] _calques;
        public override VecCalque[] Calques => _calques;
        public override Dictionary<string, VecForme[]> Dessins => AventArt.Dessins;
        protected override VecCalque CalqueDesMots => Effets;
        public override double Horizon => 620;

        // ── les cases ──
        private readonly double[] _x = new double[25], _y = new double[25], _e = new double[25], _px = new double[25], _py = new double[25], _pe = new double[25];
        private readonly bool[] _ouverte = new bool[25];
        private readonly VecObjet[] _halo = new VecObjet[25], _boule = new VecObjet[25], _numero = new VecObjet[25], _cadenas = new VecObjet[25];
        private readonly double[] _refus = new double[25], _vie = new double[25];      // la case qui dit non ; l'apparition de la surprise à sa place
        /// <summary>Le jour du calendrier (1 à 24) ; 0 : décembre n'a pas commencé.</summary>
        public int Jour { get; private set; }

        // ── une surprise : ses pièces, leur place de départ et leur place du moment ──
        private sealed class Piece { public VecObjet O; public double X, Y, E = 1, R; public bool Miroir; public double x, y, e, r, op; public bool miroir; }
        private sealed class Surprise
        {
            public int Jour; public bool Grand; public double X, Y, E = 1, Angle, Alpha = 1, T, Coup;
            public readonly List<Piece> P = new List<Piece>(), F = new List<Piece>();     // ses pièces ; le fond de la boule (quand elle est en grand)
            public readonly double[] Elan = new double[4];
        }
        private readonly Surprise[] _petite = new Surprise[25];
        private Surprise _grande;

        // ── le décor vivant ──
        private readonly Dictionary<string, VecObjet> _decor = new Dictionary<string, VecObjet>();
        private readonly VecObjet[] _boulesSapin = new VecObjet[24], _chevaux = new VecObjet[4], _nacelles = new VecObjet[12], _train = new VecObjet[3], _aurore = new VecObjet[3], _filantes = new VecObjet[3], _cadeaux = new VecObjet[3], _lumSapin = new VecObjet[10], _attelage = new VecObjet[9];
        private VecObjet _guirlandeSapin, _cime, _cimeLueur, _voile, _bulle;
        private double _sx, _sy, _mx, _my, _me, _rox, _roy, _angleRoue, _angleManege, _angleTrain;
        private sealed class Flocon { public VecObjet O; public double X, Y, V, Phase, Taille; }
        private readonly List<Flocon> _flocons = new List<Flocon>();
        private readonly Bac _etoiles, _fumee;

        // ── l'ouverture d'une case ──
        private enum Phase { Rien, Ouvre, Joue, Fete, Range }
        private Phase _phase = Phase.Rien;
        private int _jourMontre; private bool _apercu;
        private double _p, _tPhase, _silence, _rappel = 6;
        private bool _ouvert;

        private readonly List<VecZone> _zones = new List<VecZone>();
        private int _etatZones;
        public override List<VecZone> Zones => _zones;
        public override int EtatDesZones => _etatZones;

        private static readonly string[] Phrases =
        {
            "",
            "Les illuminations s'allument ! Le marché de Noël est ouvert.", "Un bonhomme de neige ! Avec son chapeau et son écharpe.", "L'étoile brille tout en haut du grand sapin !",
            "Un rouge-gorge sur la boîte aux lettres du Père Noël. Il chante !", "Le chalet des biscuits ! Des cœurs en pain d'épices. Miam !", "Le casse-noisette joue du tambour. Ram, pam, pam !",
            "Coucou ! C'est le renard, caché derrière le sapin.", "Ding, dong ! Les cloches sonnent.", "La luge glisse sur la neige. Youpi !",
            "Hou hou ! Le hibou se réveille.", "Le manège tourne ! En avant les chevaux de bois.", "Un cadeau ! C'est une toupie qui tourne.",
            "Le canard fait du patin sur la glace !", "La boule à neige ! Il neige sur le village.", "Tchou tchou ! Le petit train tourne autour du sapin.",
            "La grande roue s'élance dans le ciel.", "Miaou ! Le chat regarde par la fenêtre.", "Quatre bougies brillent à la fenêtre.",
            "Un chocolat chaud avec des guimauves. Hmm !", "Un cerf sort de la forêt.", "Une aurore danse dans le ciel.",
            "Des étoiles filantes ! Fais un vœu.", "Le renne mange sa carotte.", "Le traîneau passe devant la lune. Joyeux Noël !",
        };
        private static readonly string[] Noms =
        {
            "", "Les illuminations.", "Le bonhomme de neige.", "L'étoile du sapin.", "Le rouge-gorge.", "Les biscuits.", "Le tambour.", "Le renard.", "Les cloches.", "La luge.", "Le hibou.", "Le manège.", "La toupie.",
            "Le canard.", "La boule à neige.", "Le petit train.", "La grande roue.", "Le chat.", "Les bougies.", "Le chocolat chaud.", "Le cerf.", "L'aurore.", "Les étoiles filantes.", "Le renne.", "Le traîneau du Père Noël.",
        };
        // les bruits de chaque surprise, à mesure qu'elle avance : le moment (0 à 1), le bruit, son numéro
        private static readonly (double, string, int)[][] Sons = FabriqueSons();
        private static (double, string, int)[][] FabriqueSons()
        {
            var s = new (double, string, int)[25][];
            (double, string, int)[] Air(double de, double a, string son, params int[] notes) { var l = new (double, string, int)[notes.Length]; for (int i = 0; i < notes.Length; i++) l[i] = (de + (a - de) * i / Math.Max(1, notes.Length - 1), son, notes[i]); return l; }
            for (int i = 0; i < 25; i++) s[i] = new (double, string, int)[0];
            s[1] = Air(.1, .9, "note", 0, 1, 2, 3, 4, 5, 6, 7, 9, 11);
            s[2] = Air(.1, .84, "pof", 0, 0, 0, 0, 0);
            s[3] = Air(.1, .92, "note", -3, 0, 0, 0, 1, 2, 2, 2, 1, 2, 7);                 // Mon beau sapin
            s[4] = Air(.45, .95, "oiseau", 0, 1, 2, 0);
            s[5] = Air(.2, .7, "pop", 0, 0, 0);
            s[6] = Air(.15, .9, "tambour", 0, 0, 0, 0, 0, 0, 0);
            s[7] = new[] { (.3, "pop", 0) };
            s[8] = Air(.08, .92, "note", 2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2);                  // Vive le vent
            s[9] = new[] { (.22, "lancer", 0), (.6, "pof", 0) };
            s[10] = new[] { (.5, "note", -3), (.62, "note", -3) };
            s[11] = Air(.15, .95, "note", 0, 2, 4, 7, 4, 2, 0, 2, 4, 7, 9, 7);
            s[12] = new[] { (.36, "pof", 0), (.6, "note", 7) };
            s[13] = new[] { (.76, "lancer", 0) };
            s[14] = Air(.2, .5, "pop", 0, 0, 0);
            s[15] = new[] { (.26, "sifflet", 0), (.7, "sifflet", 0) };
            s[16] = Air(.15, .95, "note", 0, 4, 2, 5, 4, 7, 5, 9);
            s[17] = new[] { (.38, "pop", 0) };
            s[18] = Air(.2, .8, "note", 4, 5, 4, 2);                                         // Douce nuit
            s[19] = Air(.3, .8, "pof", 0, 0, 0);
            s[20] = new[] { (.2, "pof", 0) };
            s[21] = Air(.15, .75, "note", 4, 7, 9);
            s[22] = Air(.15, .75, "note", 9, 11, 12);
            s[23] = new[] { (.12, "note", 4), (.22, "note", 4), (.32, "note", 4), (.79, "pop", 0), (.84, "pop", 0), (.89, "pop", 0), (.94, "pop", 0) };
            s[24] = new[] { (.06, "lancer", 0), (.14, "note", 9), (.2, "note", 9), (.26, "note", 9), (.42, "pop", 0), (.56, "pop", 0), (.7, "pop", 0), (.9, "note", 7), (.95, "note", 9), (.99, "note", 11) };
            return s;
        }

        public AventMoteur(int graine = 0) : base(graine)
        {
            _calques = new[] { Ciel, Decor, Village, Neige, Cases, Voile, Bulle, Effets };
            foreach (var l in AventArt.Listes["cases"])
            {
                int j = int.Parse(l[0]);
                _x[j] = D(l[1]); _y[j] = D(l[2]); _e[j] = D(l[3]);
                _px[j] = l.Length > 4 ? D(l[4]) : _x[j]; _py[j] = l.Length > 5 ? D(l[5]) : _y[j]; _pe[j] = l.Length > 6 ? D(l[6]) : _e[j];
            }
            _sx = D(AventArt.Listes["sapin"][0][0]); _sy = D(AventArt.Listes["sapin"][0][1]);
            var couleurs = AventArt.Listes["couleurs"];

            // ── le ciel : l'aurore passe derrière la lune, les étoiles filantes et le traîneau devant ──
            foreach (var p in AventArt.Scenes["village"])
            {
                var o = new VecObjet { Genre = VecGenre.Dessin, Dessin = p.Dessin }.En(p.X, p.Y, p.E, p.R);
                _decor[p.Nom] = o;
                if (p.Nom == "ciel") { Ciel.Ajoute(o); string[] c = { "#5EF0A0", "#5EE0E0", "#B58CFF" }; for (int i = 0; i < 3; i++) { _aurore[i] = Pose(Ciel, "a_aurore", 300 + i * 330, 170 + (i % 2) * 40, 4.2, "c", c[i]); _aurore[i].Op = 0; } }
                else if (p.Nom == "lune") { Ciel.Ajoute(o); for (int i = 0; i < 3; i++) { _filantes[i] = Pose(Ciel, "a_filante", 0, 0, 2.1); _filantes[i].Op = 0; } for (int i = 0; i < 9; i++) { _attelage[i] = Pose(Ciel, PiecesAttelage[i], -300, 200, 1); _attelage[i].Op = 0; } }
                else
                {
                    Decor.Ajoute(o);
                    if (p.Nom == "roue")
                    {
                        _rox = p.X; _roy = p.Y;
                        for (int i = 0; i < 12; i++) { string c = couleurs[i % couleurs.Length][0]; _nacelles[i] = Pose(Decor, "m_nacelle", p.X, p.Y, 1, "c", c, "f", c); }
                    }
                }
            }

            // ── le village : tout ce qui est devant, du plus loin au plus près (le grand sapin, le marché, les surprises) ──
            var rangs = new List<KeyValuePair<double, List<VecObjet>>>();
            void Range(double pied, params VecObjet[] objets) => rangs.Add(new KeyValuePair<double, List<VecObjet>>(pied, new List<VecObjet>(objets)));
            // le grand sapin, sa guirlande, ses 24 boules, son étoile, et les cadeaux du 24
            var sapin = new List<VecObjet> { Dessin("v_sapin").En(_sx, _sy) };
            _guirlandeSapin = Dessin("v_guirlande").En(_sx, _sy); _guirlandeSapin.Op = 0; sapin.Add(_guirlandeSapin);
            var places = AventArt.Listes["boules"];
            for (int i = 0; i < 24; i++) { _boulesSapin[i] = Dessin("v_boule", "c", couleurs[i % couleurs.Length][0]).En(_sx + D(places[i][0]), _sy + D(places[i][1])); _boulesSapin[i].Op = 0; sapin.Add(_boulesSapin[i]); }
            double[,] lum = { { -100, -58 }, { 0, -40 }, { 100, -58 }, { -84, -132 }, { 84, -132 }, { 0, -196 }, { -60, -208 }, { 60, -208 }, { -36, -276 }, { 36, -276 } };
            for (int i = 0; i < 10; i++) { _lumSapin[i] = Dessin("a_ampoule", "c", couleurs[(i + 3) % couleurs.Length][0]).En(_sx + lum[i, 0], _sy + lum[i, 1], 1.2); _lumSapin[i].Op = 0; sapin.Add(_lumSapin[i]); }
            _cimeLueur = Dessin("lueur").En(_sx, _sy - 468, .5); _cimeLueur.Op = 0; sapin.Add(_cimeLueur);
            _cime = Dessin("a_etoile_papier").En(_sx, _sy - 468, 1.1); _cime.Op = 0; sapin.Add(_cime);
            Range(_sy, sapin.ToArray());
            string[,] paquets = { { "#F2473C", "#B5261F", "#FFD24D" }, { "#48A0F8", "#1E68C6", "#FFFFFF" }, { "#3DBA62", "#1E7A3A", "#F2473C" } };
            for (int i = 0; i < 3; i++) { _cadeaux[i] = Dessin("a_cadeau", "papier", paquets[i, 0], "fonce", paquets[i, 1], "ruban", paquets[i, 2]).En(_sx - 96 + i * 96, _sy - 22 + (i == 1 ? 12 : 0), .44); _cadeaux[i].Op = 0; }
            Range(_sy + 6, _cadeaux);
            // le petit train qui tourne autour du sapin
            _train[0] = Dessin("a_wagon", "c", "#48A0F8", "f", "#1E68C6"); _train[1] = Dessin("a_wagon", "c", "#3DBA62", "f", "#1E7A3A"); _train[2] = Dessin("a_loco");
            foreach (var t in _train) t.Op = 0;
            Range(_sy + 14, _train);
            // le marché
            VecObjet toit = null;
            foreach (var p in AventArt.Scenes["devant"])
            {
                var o = new VecObjet { Genre = VecGenre.Dessin, Dessin = p.Dessin }.En(p.X, p.Y, p.E, p.R);
                _decor[p.Nom] = o;
                if (p.Nom == "manege_toit") { toit = o; continue; }
                if (p.Nom == "manege")
                {
                    _mx = p.X; _my = p.Y; _me = p.E;
                    string[] robes = { "#F2473C", "#48A0F8", "#3DBA62", "#FFD24D" };
                    for (int i = 0; i < 4; i++) _chevaux[i] = Dessin("m_manege_cheval", "c", robes[i]);
                    Range(p.Y, o, _chevaux[0], _chevaux[1], _chevaux[2], _chevaux[3]);
                }
                else Range(p.Dessin.StartsWith("v_") ? 700 : p.Y, o);
            }
            if (toit != null) Range(_my + .5, toit);
            // les surprises, à leur place dans le village (invisibles tant que leur case est fermée)
            for (int j = 1; j <= 24; j++)
            {
                if (Speciale(j)) continue;
                var s = _petite[j] = Fabrique(j, false);
                s.X = _px[j]; s.Y = _py[j]; s.E = _pe[j]; s.Alpha = 0; s.T = j * 1.7;
                var objets = new VecObjet[s.P.Count]; for (int i = 0; i < objets.Length; i++) { objets[i] = s.P[i].O; objets[i].Op = 0; }
                Range(_py[j] + 80 * _pe[j], objets);
            }
            rangs.Sort((a, b) => a.Key.CompareTo(b.Key));
            foreach (var r in rangs) foreach (var o in r.Value) Village.Ajoute(o);

            // la fumée des cheminées, la neige qui tombe
            _fumee = new Bac(this, Village, "fumee", 18);
            for (int i = 0; i < 80; i++)
            {
                var f = new Flocon { O = Pose(Neige, i % 5 == 0 ? "flocon6" : "flocon", 0, 0), X = Entre(0, W), Y = Entre(-40, H), V = Entre(40, 95), Phase = Entre(0, 6.28) };
                f.Taille = i % 5 == 0 ? Entre(.45, .8) : Entre(.5, 1.5);
                _flocons.Add(f);
            }
            // le voile et la boule de verre
            _voile = Voile.Ajoute(new VecObjet { Genre = VecGenre.Plein, Couleur = "#050822", Points = new double[] { -200, -200, W + 200, -200, W + 200, H + 200, -200, H + 200 }, Op = 0 });
            _bulle = Pose(Bulle, "bulle", BulleX, BulleY); _bulle.Op = 0;
            _etoiles = new Bac(this, Effets, "etoile", 60);

            var ciel = AventArt.Ciels["village"];
            CielHaut = ciel[0]; CielBas = ciel[1]; Sol = ciel[2];
            Prepare(0, null);
        }

        private static double D(string s) => double.Parse(s, CultureInfo.InvariantCulture);
        /// <summary>Ces surprises-là n'ont pas de petit double dans le village : c'est le décor lui-même qui s'anime.</summary>
        private static bool Speciale(int j) => j == 1 || j == 3 || j == 11 || j == 15 || j == 16 || j == 21 || j == 22 || j == 24;

        // ------------------------------------------------------------------
        //  Ce que l'application demande
        // ------------------------------------------------------------------
        /// <summary>Le jour du calendrier (0 : pas encore décembre ; 24 : le 24 et après) et les cases déjà ouvertes.</summary>
        public void Prepare(int jour, IEnumerable<int> ouvertes)
        {
            Jour = Math.Max(0, Math.Min(24, jour));
            for (int j = 1; j <= 24; j++) { _ouverte[j] = false; _vie[j] = 0; }
            if (ouvertes != null) foreach (int j in ouvertes) if (j >= 1 && j <= 24) { _ouverte[j] = true; _vie[j] = 1; }
            Cases.Vide();
            for (int j = 1; j <= 24; j++)
            {
                bool dispo = j <= Jour, aujourdhui = j == Jour;
                string[] c = aujourdhui ? new[] { "clair", "#FFF6C4", "fond", "#FFD24D", "bord", "#C98A0E", "ruban", "#F2473C" }
                           : dispo ? new[] { "clair", "#FFC2B8", "fond", "#EE4A3E", "bord", "#9A1F18", "ruban", "#FFD24D" }
                                   : new[] { "clair", "#B9C8F2", "fond", "#6E82C8", "bord", "#34407C", "ruban", "#C9D3EC" };
                _halo[j] = Pose(Cases, "case_halo", _x[j], _y[j]); _halo[j].Op = 0;
                _boule[j] = Cases.Ajoute(Dessin("case", c).En(_x[j], _y[j])); _boule[j].Op = _ouverte[j] ? 0 : 1;
                _numero[j] = Cases.Ajoute(new VecObjet { Genre = VecGenre.Texte, Texte = j.ToString(), Taille = 40, Couleur = dispo ? "#FFFFFF" : "#DCE6FF" }.En(_x[j], _y[j] + 2));
                _cadenas[j] = Pose(Cases, "cadenas", _x[j] + 30, _y[j] + 30, .9); _cadenas[j].Op = dispo ? 0 : 1;
            }
            _phase = Phase.Rien; RefaitZones();
        }

        public override void Demarre(int scene = 0)
        {
            _ouvert = true; _rappel = 5;
            int n = ProchaineCase();
            if (Jour == 0) Dit("Le calendrier de l'Avent commence le premier décembre.");
            else if (n > 0) Dit(n == Jour ? "Voici le village de Noël ! Aujourd'hui, c'est la case numéro " + n + " : regarde, elle brille !" : "Voici le village de Noël ! Regarde la case numéro " + n + ".");
            else Dit(Jour >= 24 ? "Joyeux Noël !" : "Toutes les cases d'aujourd'hui sont ouvertes. À demain pour une nouvelle surprise !");
        }

        /// <summary>La case à ouvrir : celle du jour si elle est encore fermée, sinon la plus petite des jours passés (0 : aucune).</summary>
        private int ProchaineCase() { if (Jour >= 1 && !_ouverte[Jour]) return Jour; for (int j = 1; j <= Jour; j++) if (!_ouverte[j]) return j; return 0; }

        private void RefaitZones()
        {
            _zones.Clear();
            if (_phase == Phase.Rien) for (int j = 1; j <= 24; j++) _zones.Add(new VecZone { Id = "j:" + j, X = _x[j] - 66, Y = _y[j] - 66, L = 132, H = 132 });
            else if (_phase == Phase.Joue) _zones.Add(new VecZone { Id = "bulle", X = BulleX - 240, Y = BulleY - 240, L = 480, H = 480 });
            _etatZones++;
        }

        public override void Appuie(string id) => Choisit(id, false);
        public override void AppuieLong(string id) => Choisit(id, true);
        private void Choisit(string id, bool appuiLong)
        {
            if (!_ouvert) return;
            if (id == "bulle") { if (_phase == Phase.Joue) { _p = Math.Min(1, _p + .14); Son("pop", 0); } return; }
            if (_phase != Phase.Rien || !id.StartsWith("j:")) return;
            int j = int.Parse(id.Substring(2));
            if (_ouverte[j])
            {
                // une surprise déjà ouverte : elle fait son petit numéro
                if (_petite[j] != null) _petite[j].Coup = 1; _coup[j] = 1;
                Son("pop", 0); for (int i = 0; i < 6; i++) _etoiles.Lance(_px[j], _py[j], Entre(-160, 160), Entre(-260, -60), 420, .8, Entre(.5, .9), 0, Entre(-200, 200));
                if (!VoixOccupee()) Dit(Noms[j]);
            }
            else if (j <= Jour || appuiLong) Ouvre(j, j > Jour);
            else
            {
                _refus[j] = .7; Son("pof", 0);
                int dodos = j - Jour;
                if (!VoixOccupee()) Dit(Jour == 0 ? "Pas encore ! C'est pour le " + (j == 1 ? "premier" : j.ToString()) + " décembre." : dodos == 1 ? "Pas encore ! C'est pour demain." : "Pas encore ! Encore " + dodos + " dodos.");
            }
        }
        private readonly double[] _coup = new double[25];

        private void Ouvre(int j, bool apercu)
        {
            _jourMontre = j; _apercu = apercu; _phase = Phase.Ouvre; _tPhase = 0; _p = 0;
            _grande = Fabrique(j, true);
            _grande.X = BulleX; _grande.Y = BulleY + 6; _grande.E = Echelle(j); _grande.Alpha = 0;
            foreach (var q in _grande.F) { q.O.Op = 0; Bulle.Ajoute(q.O); }
            foreach (var q in _grande.P) { q.O.Op = 0; Bulle.Ajoute(q.O); }
            Son("note", 4); RefaitZones();
        }

        // ------------------------------------------------------------------
        //  Le temps qui passe
        // ------------------------------------------------------------------
        public override void Avance(double dt)
        {
            _temps += dt;
            AvanceCases(dt);
            AvanceOuverture(dt);
            AvanceVillage(dt);
            for (int j = 1; j <= 24; j++)
            {
                var s = _petite[j]; if (s == null) continue;
                s.Alpha = _vie[j]; s.T += dt; s.Coup = Math.Max(0, s.Coup - dt * .7);
                if (s.Alpha <= 0) { foreach (var q in s.P) q.O.Op = 0; continue; }
                Anime(s, 1, dt); Place(s);
            }
            // la neige (plus serrée une fois la boule à neige ouverte)
            int actifs = _ouverte[14] ? _flocons.Count : 34;
            for (int i = 0; i < _flocons.Count; i++)
            {
                var f = _flocons[i];
                f.Y += f.V * dt; f.X += Math.Sin(_temps * .9 + f.Phase) * 22 * dt;
                if (f.Y > H + 20) { f.Y = -20; f.X = Entre(0, W); }
                f.O.X = f.X; f.O.Y = f.Y; f.O.E = f.Taille; f.O.R = f.Phase * 40 + _temps * 30; f.O.Op = i < actifs ? .9 : 0;
            }
            _fumee.Avance(dt); _etoiles.Avance(dt); AvanceMots(dt);
        }

        private void AvanceCases(double dt)
        {
            int prochaine = ProchaineCase();
            for (int j = 1; j <= 24; j++)
            {
                _refus[j] = Math.Max(0, _refus[j] - dt); _coup[j] = Math.Max(0, _coup[j] - dt * .7);
                bool visible = !_ouverte[j] && !(_phase != Phase.Rien && j == _jourMontre);
                double but = visible ? 1 : 0, op = _boule[j].Op + (but - _boule[j].Op) * Math.Min(1, dt * 8);
                // la case du jour est en pleine lumière : plus grande, elle bat, son halo tourne, des étoiles s'en échappent
                bool dispo = j <= Jour, brille = j == prochaine && _phase == Phase.Rien, duJour = brille && j == Jour;
                double bat = duJour ? 1.32 + .1 * Math.Sin(_temps * 4) : brille ? 1.12 + .08 * Math.Sin(_temps * 4) : dispo ? 1 + .03 * Math.Sin(_temps * 2 + j) : .88;
                if (duJour && visible && Hasard() < dt * 5) { double a = Entre(0, 6.283); _etoiles.Lance(_x[j] + Math.Cos(a) * 46, _y[j] + Math.Sin(a) * 46, Math.Cos(a) * Entre(40, 110), Math.Sin(a) * Entre(40, 110) - 30, 60, Entre(.7, 1.1), Entre(.45, .8), 0, Entre(-180, 180)); }
                double x = _x[j] + (_refus[j] > 0 ? 9 * Math.Sin(_refus[j] * 40) * _refus[j] / .7 : 0), y = _y[j] + (brille ? -5 * Math.Abs(Math.Sin(_temps * 2.2)) : 2 * Math.Sin(_temps * 1.3 + j));
                _boule[j].X = x; _boule[j].Y = y; _boule[j].E = bat; _boule[j].R = 5 * Math.Sin(_temps * 1.1 + j * 2) + (_refus[j] > 0 ? 10 * Math.Sin(_refus[j] * 30) : 0); _boule[j].Op = op * (dispo ? 1 : .92);
                _numero[j].X = x; _numero[j].Y = y + 2; _numero[j].E = bat; _numero[j].Op = op;
                _cadenas[j].X = x + 30 * bat; _cadenas[j].Y = y + 30 * bat; _cadenas[j].Op = dispo ? 0 : op;
                _halo[j].X = x; _halo[j].Y = y; _halo[j].E = duJour ? 1.75 + .25 * Math.Sin(_temps * 4) : brille ? 1.2 + .15 * Math.Sin(_temps * 4) : .8; _halo[j].R = _temps * (duJour ? 50 : 30); _halo[j].Op = op * (brille ? 1 : dispo ? .35 : 0);
            }
            // un rappel de temps en temps, s'il reste une case à ouvrir
            if (_phase != Phase.Rien || !_ouvert) return;
            _silence = VoixOccupee() ? 0 : _silence + dt;
            if (prochaine > 0 && _silence > _rappel + 18) { _silence = 0; Rappelle("Regarde la case numéro " + prochaine + "."); }
        }

        private void AvanceOuverture(double dt)
        {
            double voile = 0, bulle = 0;
            if (_phase != Phase.Rien)
            {
                _tPhase += dt;
                var s = _grande; int j = _jourMontre;
                s.T += dt;
                if (_phase == Phase.Ouvre)
                {
                    double u = Borne(_tPhase / .7); voile = u; bulle = Rebond(u);
                    _bulle.X = Mel(_x[j], BulleX, Doux(u)); _bulle.Y = Mel(_y[j], BulleY, Doux(u));
                    s.Alpha = Borne((u - .5) / .5);
                    if (u >= 1) { _phase = Phase.Joue; _tPhase = 0; RefaitZones(); }
                }
                else if (_phase == Phase.Joue)
                {
                    voile = 1; bulle = 1; s.Alpha = 1;
                    // la surprise avance tant qu'on la regarde (et toute seule, lentement, sinon)
                    bool regarde = _temps - _vu < .4 && Distance(_rx, _ry, BulleX, BulleY) < 330;
                    double avant = _p; _p = Math.Min(1, _p + dt / (regarde ? 3.4 : 9));
                    foreach (var (seuil, son, n) in Sons[j]) if (avant < seuil && _p >= seuil) Son(son, n);
                    if (_p >= 1)
                    {
                        _phase = Phase.Fete; _tPhase = 0; RefaitZones();
                        for (int i = 0; i < 30; i++) _etoiles.Lance(BulleX + Entre(-200, 200), BulleY + Entre(-120, 120), Entre(-260, 260), Entre(-420, -80), 480, Entre(.9, 1.5), Entre(.7, 1.4), 0, Entre(-260, 260));
                        int dodos = 24 - Jour;
                        Dit(Phrases[j] + (j == Jour && dodos > 0 ? (dodos == 1 ? " Encore un dodo avant Noël !" : " Encore " + dodos + " dodos avant Noël !") : ""));
                        if (!_apercu) Demande("ouvre:" + j);
                        Bravo();
                    }
                }
                else if (_phase == Phase.Fete)
                {
                    voile = 1; bulle = 1 + .03 * Math.Sin(_tPhase * 6); s.Alpha = 1;
                    if (_tPhase > 2.6 && (!VoixOccupee() || _tPhase > 9)) { _phase = Phase.Range; _tPhase = 0; }
                }
                else
                {
                    // la boule rapetisse et file vers sa place ; la surprise y apparaît
                    double u = Borne(_tPhase / .8), k = 1 - Doux(u);
                    voile = k; bulle = Math.Max(.02, k); s.Alpha = k;
                    _bulle.X = Mel(BulleX, _x[j], Doux(u)); _bulle.Y = Mel(BulleY, _y[j], Doux(u));
                    s.X = _bulle.X; s.Y = _bulle.Y; s.E *= Math.Pow(.03, dt / .8);
                    if (u >= 1)
                    {
                        foreach (var q in s.F) Bulle.Retire(q.O);
                        foreach (var q in s.P) Bulle.Retire(q.O);
                        _grande = null; _phase = Phase.Rien; _ouverte[j] = true; _silence = 0; _rappel = 4;
                        for (int i = 0; i < 12; i++) _etoiles.Lance(_x[j], _y[j], Entre(-200, 200), Entre(-300, -60), 460, .9, Entre(.5, 1), 0, Entre(-200, 200));
                        Son("pop", 0); RefaitZones();
                        if (TousOuverts() && Jour >= 24 && !VoixOccupee()) Dit("Tout le village est en fête !");
                    }
                }
                if (_grande != null) { Anime(s, _phase == Phase.Ouvre ? 0 : _p, dt); Place(s); }
            }
            _voile.Op = .62 * voile;
            _bulle.E = bulle; _bulle.Op = bulle > .03 ? Math.Min(1, voile * 3) : 0; _bulle.R = 0;
            if (_phase == Phase.Rien) { _bulle.Op = 0; }
            // les surprises ouvertes apparaissent doucement à leur place
            for (int j = 1; j <= 24; j++) _vie[j] = _ouverte[j] ? Math.Min(1, _vie[j] + dt * 1.6) : 0;
        }
        private bool TousOuverts() { for (int j = 1; j <= 24; j++) if (!_ouverte[j]) return false; return true; }

        // ------------------------------------------------------------------
        //  Le village : ce qui s'anime dans le décor lui-même
        // ------------------------------------------------------------------
        private void AvanceVillage(double dt)
        {
            double t = _temps;
            // 1. les illuminations
            _decor["guirlandes"].Op = _vie[1] * (.86 + .14 * Math.Sin(t * 5));
            // 3. l'étoile et la guirlande du grand sapin ; une boule de plus par case ouverte
            _guirlandeSapin.Op = _vie[3];
            _cime.Op = _vie[3]; _cime.E = 1.1 * (1 + .07 * Math.Sin(t * 4) + .5 * _coup[3]); _cime.R = 8 * Math.Sin(t * 1.2); _cimeLueur.Op = .55 * _vie[3];
            for (int i = 0; i < 10; i++) _lumSapin[i].Op = _vie[3] * (.6 + .4 * Math.Sin(t * 5 + i * 1.9));
            for (int i = 0; i < 24; i++) { _boulesSapin[i].Op = _vie[i + 1]; _boulesSapin[i].R = 8 * Math.Sin(t * 1.5 + i); }
            // 6. le casse-noisette bat la mesure
            _decor["garde_b"].R = _vie[6] * (3 * Math.Sin(t * 6) + 8 * _coup[6] * Math.Sin(t * 20));
            // 11. le manège : les chevaux tournent, montent et descendent
            _angleManege += dt * (_vie[11] > 0 ? .9 + 2.4 * _coup[11] : 0);
            for (int i = 0; i < 4; i++)
            {
                double a = _angleManege + i * Math.PI / 2, s = Math.Sin(a), fond = .5 - .5 * s;      // fond : 1 quand il est derrière le mât
                var c = _chevaux[i];
                c.X = _mx + Math.Cos(a) * 78 * _me; c.Y = _my + (-78 + 10 * s + 9 * Math.Sin(a * 2 + i)) * _me;
                double e = _me * (.86 - .2 * fond); c.SY = e; c.SX = -Math.Sin(a) >= 0 ? e : -e; c.Op = 1 - .45 * fond;
            }
            // 15. le petit train autour du sapin (il passe derrière le tronc)
            _angleTrain += dt * (.8 + 2 * _coup[15]);
            for (int i = 0; i < 3; i++)
            {
                double a = _angleTrain - (i == 0 ? .46 : i == 1 ? .26 : 0), s = Math.Sin(a);
                _train[i].X = _sx + Math.Cos(a) * 190; _train[i].Y = _sy + 26 + s * 20;
                double e = .62 + .12 * s; _train[i].SY = e; _train[i].SX = -Math.Sin(a) >= 0 ? e : -e;
                _train[i].Op = _vie[15] * Borne((s + .35) / .3);
            }
            // 16. la grande roue : elle tourne, les nacelles restent droites
            _angleRoue += dt * (_vie[16] > 0 ? 9 + 60 * _coup[16] : 0);
            _decor["roue"].R = _angleRoue;
            for (int i = 0; i < 12; i++) { double a = (_angleRoue + i * 30) * Math.PI / 180; _nacelles[i].X = _rox + Math.Cos(a) * 150; _nacelles[i].Y = _roy + Math.Sin(a) * 150; _nacelles[i].R = 5 * Math.Sin(t * 1.4 + i); }
            // 21. l'aurore
            for (int i = 0; i < 3; i++) { _aurore[i].Op = _vie[21] * (.5 + .4 * Math.Sin(t * .5 + i * 2.1)); _aurore[i].SX = 4.2 * (1 + .1 * Math.Sin(t * .37 + i)); _aurore[i].X = 300 + i * 330 + 40 * Math.Sin(t * .23 + i * 1.7); }
            // 22. les étoiles filantes
            for (int i = 0; i < 3; i++)
            {
                double cycle = (t * .16 + i / 3.0 + _coup[22]) % 1, u = cycle / .14;
                var f = _filantes[i];
                if (_vie[22] <= 0 || u > 1) { f.Op = 0; continue; }
                f.X = 200 + i * 420 + 330 * u; f.Y = 60 + i * 34 + 150 * u; f.Op = Math.Sin(Math.PI * u);
            }
            // 24. le traîneau passe devant la lune ; les cadeaux sont au pied du sapin
            {
                double cycle = (t / 15 + _coup[24]) % 1, u = cycle / .5;
                bool vole = _vie[24] > 0 && u <= 1;
                double tx = -260 + 2140 * u, ty = 340 - 110 * Math.Sin(Math.PI * u), tr = -10 * Math.Cos(Math.PI * u), rad = tr * Math.PI / 180, co = Math.Cos(rad), si = Math.Sin(rad);
                const double te = .7;
                for (int i = 0; i < 9; i++)
                {
                    Attelage(i, t, 1, out double dx, out double dy, out double ke, out double dr, out double op);
                    var o = _attelage[i]; o.X = tx + (dx * co - dy * si) * te; o.Y = ty + (dx * si + dy * co) * te; o.E = te * ke; o.R = tr + dr; o.Op = vole ? op * _vie[24] : 0;
                }
                // la poussière d'étoiles derrière le traîneau
                if (vole && Hasard() < dt * 9) _etoiles.Lance(tx - 80 * te + Entre(-10, 10), ty - 20 * te + Entre(-14, 14), Entre(-90, -30), Entre(-20, 30), 30, Entre(.7, 1.2), Entre(.35, .7), 0, Entre(-200, 200));
                for (int i = 0; i < 3; i++) _cadeaux[i].Op = _vie[24];
            }
            // la fumée de la boulangerie
            if (Hasard() < dt * 2.2) { var b = _decor["maison_b"]; _fumee.Lance(b.X + 74 + Entre(-5, 5), b.Y - 240, Entre(-10, 14), Entre(-46, -30), -4, Entre(2.4, 3.4), Entre(.5, .8), 1.6); }
        }

        // ------------------------------------------------------------------
        //  Les vingt-quatre surprises : leurs pièces
        // ------------------------------------------------------------------
        // ── l'attelage du Père Noël : ses pièces, de la plus lointaine à la plus proche ──
        private static readonly string[] PiecesAttelage = { "a_renne_vol_a", "a_renne_vol_b", "a_renes", "a_renne_vol_a", "a_renne_vol_b", "a_traineau_fond", "a_pere_noel", "a_traineau", "a_pere_noel_bras" };
        /// <summary>La place d'une pièce de l'attelage dans le repère du traîneau : les rennes galopent (deux poses qui alternent), le Père Noël salue.</summary>
        private static void Attelage(int i, double t, double salut, out double dx, out double dy, out double ke, out double dr, out double op)
        {
            dx = 0; dy = 0; ke = 1; dr = 0; op = 1;
            double galop = t * 7; bool tendu = Math.Sin(galop) > 0;
            switch (i)
            {
                case 0: case 1: dx = 194; dy = -102 + 4 * Math.Sin(galop * .5 + 1.5); ke = .64; dr = 5 * Math.Sin(galop * .5 + 1.5); op = (i == 0) == tendu ? 0 : 1; break;
                case 3: case 4: dx = 166; dy = -86 + 4 * Math.Sin(galop * .5); ke = .7; dr = 5 * Math.Sin(galop * .5); op = (i == 3) == tendu ? 1 : 0; break;
                case 6: dy = -1.6 * Math.Abs(Math.Sin(t * 2.4)); break;
                case 8: dx = -26; dy = -106 - 1.6 * Math.Abs(Math.Sin(t * 2.4)); dr = 6 + 17 * Math.Sin(t * 5.5) * salut; break;
            }
        }

        /// <summary>La taille d'une surprise dans la grande boule.</summary>
        private static double Echelle(int j) => j == 1 || j == 6 ? 1.75 : j == 2 ? 1.6 : j == 24 ? 1.5 : j == 10 || j == 17 || j == 18 ? 1.55 : j == 19 ? 1.8 : j == 4 || j == 5 || j == 7 || j == 11 || j == 14 || j == 16 || j == 20 ? 1.9 : j == 15 ? 2 : 2.1;
        private const double EchelleFond = 2.2;

        private Surprise Fabrique(int jour, bool grand)
        {
            var s = new Surprise { Jour = jour, Grand = grand };
            Piece p(string dessin, double x = 0, double y = 0, double e = 1, double r = 0, params string[] couleurs)
            { var q = new Piece { O = Dessin(dessin, couleurs), X = x, Y = y, E = e, R = r }; s.P.Add(q); return q; }
            // un décor au fond de la grande boule (il garde sa taille, quelle que soit celle de la surprise)
            void f(string dessin, double x = 0, double y = 0, double e = 1, params string[] couleurs)
            { if (!grand) return; double k = EchelleFond / Echelle(jour); s.F.Add(new Piece { O = Dessin(dessin, couleurs), x = x * k, y = y * k, e = k * e, op = 1 }); }
            // un accessoire immobile derrière la surprise, à sa taille (dans la grande boule seulement)
            void d(string dessin, double x, double y, double e = 1, params string[] couleurs)
            { if (grand) s.F.Add(new Piece { O = Dessin(dessin, couleurs), x = x, y = y, e = e, op = 1 }); }
            string[] rouge = { "papier", "#F2473C", "fonce", "#B5261F", "ruban", "#FFFFFF" }, vert = { "papier", "#3DBA62", "fonce", "#1E7A3A", "ruban", "#FFD24D" };
            var couleurs8 = AventArt.Listes["couleurs"];
            switch (jour)
            {
                case 1:
                    f("f_village"); d("a_poteau", -112, -58); d("a_poteau", 112, -58);
                    p("a_fil_lum");
                    foreach (var g in AventArt.Listes["guirlande"]) { p("a_ampoule_grosse_eteinte", D(g[0]), D(g[1])); p("a_ampoule_grosse", D(g[0]), D(g[1]), 1, 0, "c", couleurs8[(s.P.Count / 2) % couleurs8.Length][0]); }
                    p("a_etoile_papier", 0, 30, .8);
                    break;
                case 2:
                    f("f_foret"); f("sapinet", -78, 46, .5); f("sapinet", 80, 42, .4);
                    p("a_boule", 0, 40); p("a_boule", 0, -18, .74); p("a_boutons", 0, -18); p("a_bras", -30, -26).Miroir = true; p("a_bras", 30, -26);
                    p("a_tete", 0, -70); p("a_echarpe", 0, -44, .82); p("a_chapeau", 0, -100);
                    if (grand) foreach (var q in s.P) q.Y += 10;
                    break;
                case 3:
                    f("f_foret"); p("v_sapin", 0, 98, .44); p("a_fil_sapin");
                    double[,] b = { { -56, 66 }, { 0, 74 }, { 56, 66 }, { -44, 34 }, { 44, 34 }, { -32, 2 }, { 30, 0 }, { -20, -30 }, { 20, -32 }, { 0, -58 } };
                    for (int i = 0; i < 10; i++) { p("a_ampoule_eteinte", b[i, 0], b[i, 1]); p("a_ampoule", b[i, 0], b[i, 1], 1, 0, "c", couleurs8[i % couleurs8.Length][0]); }
                    p("a_etoile_papier", 0, -110, .5);
                    // deux cadeaux au pied du sapin
                    p("a_cadeau", -52, 78, .42, 0, rouge); p("a_couvercle", -52, 78, .42, 0, rouge); p("a_cadeau", 50, 82, .34, 0, vert); p("a_couvercle", 50, 82, .34, 0, vert);
                    break;
                case 4: f("f_foret"); p("m_boite_noel", -10, 100, 1.05); p("a_rougegorge", 22, -46, .55); p("a_note"); p("a_note"); p("a_note"); break;
                case 5: f("f_foret"); p("m_chalet_biscuits", 0, 100, .8); p("a_biscuit_etoile", -46, 34, .9); p("a_biscuit_coeur", 0, 36, .9); p("a_biscuit_bonhomme", 46, 30, .9); break;
                case 6: f("f_village"); d("m_sucre", -92, 96, .5); d("m_sucre", 94, 96, .5); p("m_casse_noisette", -34, 96, .82); p("a_tambour", 58, 62, .85); p("a_baguette", 40, 28, .85); p("a_baguette", 76, 28, .85).Miroir = true; break;
                case 7: f("f_foret"); p("a_renard", -30, 10); p("v_sapin", grand ? -40 : -34, 94, grand ? .36 : .42); break;
                case 8:
                    f("f_village");
                    if (grand) { p("a_poutre", 0, -62, .84); p("a_cloche", -56, -56, .68, 0, "c", "#FFD24D"); p("a_cloche", 0, -56, .86, 0, "c", "#FFD24D"); p("a_cloche", 56, -56, .68, 0, "c", "#FFD24D"); }
                    else { p("a_poutre", 0, -70); p("a_cloche", -58, -62, .9, 0, "c", "#FFD24D"); p("a_cloche", 0, -62, 1.1, 0, "c", "#FFD24D"); p("a_cloche", 58, -62, .9, 0, "c", "#FFD24D"); }
                    break;
                case 9: f("f_montagnes", 0, -14); f("sapinet", -72, -22, .32); f("sapinet", -44, -27, .24); p("a_pente"); p("a_luge"); p("lot_ours", 0, 0, .34); p("a_giclee"); break;
                case 10: f("f_foret"); p("a_tronc"); p("a_hibou", 0, 8); p("a_hibou_yeux", 0, 8); p("a_hibou_dodo", 0, 8); p("a_zzz"); p("a_zzz"); break;
                case 11:
                    f("f_village"); p("m_manege_socle", 0, 100, .68);
                    p("m_manege_cheval", 0, 0, .58, 0, "c", "#F2473C"); p("m_manege_cheval", 0, 0, .58, 0, "c", "#48A0F8"); p("m_manege_cheval", 0, 0, .58, 0, "c", "#3DBA62");
                    p("m_manege_toit", 0, 100, .68);
                    break;
                case 12:
                    f("f_foret"); d("a_cadeau", 92, 34, .46, rouge); d("a_couvercle", 92, 34, .46, rouge); d("a_cadeau", -96, 46, .34, vert); d("a_couvercle", -96, 46, .34, vert);
                    p("a_cadeau", -44, 0, 1, 0, "papier", "#48A0F8", "fonce", "#1E68C6", "ruban", "#FFD24D"); p("a_tourbillon", 48, 56); p("a_toupie", 48, 4, .8);
                    p("a_couvercle", -44, 0, 1, 0, "papier", "#48A0F8", "fonce", "#1E68C6", "ruban", "#FFD24D");
                    break;
                case 13: f("f_foret"); p("a_glace", 0, 8, .9); p("a_canard", 0, 8, .8); break;
                case 14:
                    f("f_village"); p("a_globe_socle"); p("a_globe_dedans");
                    for (int i = 0; i < 8; i++) p("flocon", 0, -24, .9);
                    p("a_globe_verre");
                    break;
                case 15:
                    f("f_foret"); p("a_rails", 0, 10, .84); p("v_sapin", 0, 64, .3);
                    p("a_wagon", 0, 0, .62, 0, "c", "#48A0F8", "f", "#1E68C6"); p("a_wagon", 0, 0, .62, 0, "c", "#3DBA62", "f", "#1E7A3A"); p("a_loco", 0, 0, .62);
                    p("v_sapin", 0, 64, .3); p("a_vapeur"); p("a_vapeur"); p("a_vapeur");
                    break;
                case 16:
                    f("f_village"); p("m_roue_pied", 0, -24, .52); p("m_roue", 0, -24, .52);
                    for (int i = 0; i < 8; i++) { string c = couleurs8[i % couleurs8.Length][0]; p("m_nacelle", 0, 0, .8, 0, "c", c, "f", c); }
                    break;
                case 17: f("f_mur"); p("a_fenetre"); p("a_fenetre_feu"); p("a_chat_queue", 30, 44); p("a_chat"); p("a_fenetre_cadre"); p("coeur"); p("coeur"); break;
                case 18:
                    f("f_mur"); p("a_fenetre"); p("a_fenetre_feu"); p("a_fenetre_cadre");
                    for (int i = 0; i < 4; i++) p("a_bougie", -54 + i * 36, 4, 1, 0, "c", i % 2 == 0 ? "#F25F52" : "#FFF4E4", "f", i % 2 == 0 ? "#B5261F" : "#E0D0B8");
                    for (int i = 0; i < 4; i++) p("a_flamme", -54 + i * 36, 4);
                    p("a_couronne");
                    break;
                case 19:
                    f("f_foret"); p("a_tasse", 0, 14); p("a_volute", -24, -42); p("a_volute", 0, -52); p("a_volute", 24, -42);
                    p("a_guimauve", -20, -22, 1, 0, "c", "#FFC2DC"); p("a_guimauve", 4, -34, 1, 0, "c", "#E8ECFA"); p("a_guimauve", 24, -18, 1, 0, "c", "#FFC2DC");
                    break;
                case 20: f("f_foret"); p("v_sapin", -56, 82, .32); p("a_cerf", 0, 80, .9); p("a_cerf_tete", 0, 0, .9); p("v_sapin", -84, 74, .14); p("a_souffle"); p("a_souffle"); break;
                case 21:
                    p("a_aurore", -20, -18, .78, 0, "c", "#5EF0A0"); p("a_aurore", -8, -30, .66, 0, "c", "#5EE0E0"); p("a_aurore", 0, -8, .7, 0, "c", "#B58CFF");
                    if (grand) { double k = EchelleFond / Echelle(jour); p("f_montagnes", 0, -3 * k, k); p("sapinet", -70, 72, .42); p("sapinet", 76, 68, .36); }
                    break;
                case 22: f("f_village"); d("sapinet", -74, 76, .42); d("sapinet", 78, 72, .36); p("a_filante", 0, 0, .8); p("a_filante", 0, 0, .8); p("a_filante", 0, 0, .8); break;
                case 23: f("f_foret"); p("a_renne", 0, 80, .85); p("a_renne_tete", 0, 0, .85); p("a_carotte", 74, 64, .9); break;
                default:
                    f("f_village"); p("v_lune", 40, -30, .9);
                    foreach (string piece in PiecesAttelage) p(piece);
                    p("a_parachute", 0, 0, .8, 0, "c", "#F2473C", "p", "#3DBA62"); p("a_parachute", 0, 0, .8, 0, "c", "#48A0F8", "p", "#FFD24D"); p("a_parachute", 0, 0, .8, 0, "c", "#3DBA62", "p", "#F2473C");
                    break;
            }
            return s;
        }

        // ------------------------------------------------------------------
        //  Les vingt-quatre surprises : leur animation
        //  p : l'avancement (0 → 1) pendant qu'on l'ouvre ; 1 une fois dans le village.
        // ------------------------------------------------------------------
        private static double Ap(double p, double seuil, double duree = .12) => Borne((p - seuil) / duree);
        private static void Tombe(Piece q, double a) { q.op = a > 0 ? 1 : 0; q.y -= 220 * (1 - a) * (1 - a); }
        private static void Surgit(Piece q, double a) { q.op = a > 0 ? 1 : 0; q.e *= Rebond(a); }

        private void Anime(Surprise s, double p, double dt)
        {
            var q = s.P; double t = s.T, coup = s.Coup; bool grand = s.Grand;
            foreach (var z in q) { z.x = z.X; z.y = z.Y; z.e = z.E; z.r = z.R; z.op = 1; z.miroir = z.Miroir; }
            s.Angle = 0;
            switch (s.Jour)
            {
                case 1:
                    {
                        int n = (q.Count - 2) / 2;
                        for (int i = 0; i < n; i++) { bool allume = p > .1 + i * .08; q[2 + i * 2].op = allume ? .75 + .25 * Math.Sin(t * 6 + i * 1.3) : 0; q[1 + i * 2].r = q[2 + i * 2].r = 6 * Math.Sin(t * 2 + i); }
                        var e = q[q.Count - 1]; double a = Ap(p, .86, .12); e.op = .25 + .75 * a; e.e *= .8 + .2 * Rebond(a) + .05 * Math.Sin(t * 5); e.r = 8 * Math.Sin(t * 1.4);
                        break;
                    }
                case 2:
                    Tombe(q[0], Ap(p, .1)); Tombe(q[1], Ap(p, .3)); q[2].op = Ap(p, .42, .06);
                    Surgit(q[3], Ap(p, .6)); Surgit(q[4], Ap(p, .6)); Tombe(q[5], Ap(p, .5)); Surgit(q[6], Ap(p, .7)); Tombe(q[7], Ap(p, .84));
                    q[3].r = -(8 + 26 * coup) * Math.Sin(t * 3); q[4].r = (8 + 26 * coup) * Math.Sin(t * 3 + 1); q[7].r = 4 * Math.Sin(t * 2) + 20 * coup * Math.Sin(t * 14); q[5].r = 3 * Math.Sin(t * 1.6);
                    break;
                case 3:
                    q[1].op = 0;
                    for (int i = 0; i < 10; i++) { bool allume = p > .1 + i * .08; q[3 + i * 2].op = allume ? .7 + .3 * Math.Sin(t * 6 + i * 1.7) : 0; }
                    Surgit(q[22], Ap(p, .9, .1)); q[22].r = 8 * Math.Sin(t * 1.5);
                    break;
                case 4:
                    {
                        if (!grand) q[0].op = 0;
                        var o = q[1]; double a = Doux(Ap(p, .1, .3));
                        o.x += 170 * (1 - a); o.y += -90 * (1 - a) - 30 * Math.Sin(Math.PI * a);
                        double saut = Math.Pow(Math.Max(0, Math.Sin(t * 2.1)), 10) * 16 + coup * 14 * Math.Abs(Math.Sin(t * 12));
                        if (p > .44 && p < 1) saut += 14 * Math.Abs(Math.Sin(p * 40));
                        o.y -= saut; o.r = 6 * Math.Sin(t * 4) * a;
                        // il chante : les notes s'envolent de son bec
                        double chante = (p < 1 ? Ap(p, .44, .06) : 1) * (grand ? 1 : Borne(coup * 2));
                        for (int i = 0; i < 3; i++)
                        {
                            var n = q[2 + i]; double u = (t * .55 + i / 3.0) % 1;
                            n.x = o.x + 24 + 22 * u + 7 * Math.Sin(u * 9 + i * 2); n.y = o.y - 12 - 34 * u; n.e = .6 + .4 * u; n.r = 14 * Math.Sin(u * 7 + i * 2); n.op = Math.Sqrt(Math.Sin(Math.PI * u)) * chante;
                        }
                        break;
                    }
                case 5:
                    if (!grand) q[0].op = 0;
                    for (int i = 0; i < 3; i++) { var o = q[1 + i]; double a = Ap(p, .2 + i * .25); Surgit(o, a); o.y += 40 * (1 - a); o.r = 9 * Math.Sin(t * 3 + i * 2); }
                    q[3].y -= Math.Pow(Math.Max(0, Math.Sin(t * 2.4)), 6) * 16 + coup * 18 * Math.Abs(Math.Sin(t * 10));
                    break;
                case 6:
                    {
                        if (!grand) q[0].op = 0;
                        double bat = p < 1 ? Math.Abs(Math.Sin(p * Math.PI * 7)) : Math.Pow(Math.Abs(Math.Sin(t * 3)), 4) * (.4 + .6 * coup);
                        q[0].r = 3 * Math.Sin(t * 6) * (p < 1 ? 1 : .4); Surgit(q[1], Ap(p, .05, .1));
                        q[2].op = q[3].op = Ap(p, .1, .05); q[2].r = -30 * bat; q[3].r = 30 * (1 - bat) - 30;
                        q[1].e *= 1 + .04 * bat;
                        break;
                    }
                case 7:
                    {
                        double a = p < 1 ? Doux(Ap(p, .15, .45)) : .6 + .4 * Math.Sin(t * .8) + coup;
                        a = Borne(a); q[0].x += (grand ? 60 : 112) * a; q[0].r = 9 * Math.Sin(t * 2) * a;
                        break;
                    }
                case 8:
                    for (int i = 0; i < 3; i++)
                    {
                        if (p < 1) { int note = (int)(Ap(p, .08, .84) * 10.999); if (note % 3 == i && Ap(p, .08, .84) > 0) s.Elan[i] = 24; }
                        s.Elan[i] = Math.Max(5 + 22 * coup, s.Elan[i] - dt * 26);
                        q[1 + i].r = s.Elan[i] * Math.Sin(t * 6 + i * 2.1);
                    }
                    break;
                case 9:
                    {
                        double v, op = 1;        // v : sa descente, de 0 à 1
                        if (p < 1) v = Ap(p, .2, .7);
                        else { double cycle = (t % 5) / 5; if (cycle > .9) { v = 0; op = (cycle - .9) / .1; } else { v = Math.Min(1, cycle / .55); op = Borne((.82 - cycle) / .08); } }
                        double u = .28 + Doux(v) * .52, saut = 12 * Math.Sin(Math.PI * Borne((u - .5) / .16));
                        double x = (1 - u) * (1 - u) * -108 + 2 * u * (1 - u) * -20 + u * u * 100, y = (1 - u) * (1 - u) * -30 + 2 * u * (1 - u) * -34 + u * u * 50 - saut;
                        double dx = 2 * (1 - u) * 88 + 2 * u * 120, dy = 2 * (1 - u) * -4 + 2 * u * 84, r = Math.Atan2(dy, dx) * 180 / Math.PI - saut;
                        q[1].x = x; q[1].y = y - 14; q[1].r = r; q[1].op = op; q[2].x = x - 4; q[2].y = y - 22; q[2].r = r; q[2].op = op;
                        // la neige gicle derrière la luge tant qu'elle glisse
                        double rad = r * Math.PI / 180, glisse = v > 0 && v < 1 && saut < 3 ? 1 : 0;
                        var g = q[3]; g.x = x - 44 * Math.Cos(rad); g.y = y - 6 - 44 * Math.Sin(rad); g.r = r; g.e *= .8 + .4 * Math.Abs(Math.Sin(t * 17)); g.op = op * glisse * (.6 + .4 * Math.Sin(t * 31));
                        break;
                    }
                case 10:
                    {
                        double a = Rebond(Ap(p, .08, .3)); q[1].e *= a; q[2].e *= a; q[3].e *= a;
                        bool sommeil = p < .4, dort = sommeil || (p >= 1 && t % 4 < .16);
                        q[2].op = dort ? 0 : 1; q[3].op = dort ? 1 : 0;
                        double tete = (p > .5 ? 12 * Math.Sin(t * 1.3) : 0) + 20 * coup * Math.Sin(t * 12), sursaut = 9 * Math.Sin(Math.PI * Ap(p, .4, .1));
                        q[1].r = tete * .4; q[2].r = q[3].r = tete; q[1].y -= sursaut; q[2].y -= sursaut; q[3].y -= sursaut;
                        // tant qu'il dort, les « z » montent
                        for (int i = 0; i < 2; i++) { var z = q[4 + i]; double u = (t * .5 + i * .5) % 1; z.x = 36 + 18 * u + 4 * Math.Sin(u * 8); z.y = -46 - 44 * u; z.e = .5 + .6 * u; z.r = 10 * Math.Sin(u * 6 + i); z.op = sommeil ? Math.Sin(Math.PI * u) * a : 0; }
                        break;
                    }
                case 11:
                    {
                        s.Elan[0] += dt * (p < 1 ? 3.2 * Ap(p, .12, .4) : 1 + 2.4 * coup);
                        for (int i = 0; i < 3; i++)
                        {
                            double a = s.Elan[0] + i * 2 * Math.PI / 3, si = Math.Sin(a), fond = .5 - .5 * si; var c = q[1 + i];
                            c.x = Math.Cos(a) * 52; c.y = 100 - 54 + 7 * si + 6 * Math.Sin(a * 2 + i); c.e *= 1 - .22 * fond; c.miroir = -Math.Sin(a) < 0; c.op = 1 - .45 * fond;
                        }
                        break;
                    }
                case 12:
                    {
                        if (!grand) { q[0].op = 0; q[3].op = 0; }
                        double secoue = p < .35 ? 5 * Math.Sin(t * 30) * p / .35 : 0, a = Ap(p, .35, .25), b = Ap(p, .5, .3);
                        // le couvercle saute et retombe de travers sur la boîte
                        q[0].r = secoue; q[3].r = secoue + 30 * Math.Sin(Math.PI * a) - 22 * Rebond(a); q[3].y -= 34 * Math.Sin(Math.PI * a);
                        var o = q[2]; o.op = b > 0 ? 1 : 0; o.x = Mel(-44, 48, Doux(b)) + (b >= 1 ? 6 * Math.Sin(t * 1.7) : 0); o.y = Mel(0, 4, b) - 90 * Math.Sin(Math.PI * b); o.e *= .3 + .7 * b;
                        o.r = 9 * Math.Sin(t * 5) + 30 * coup * Math.Sin(t * 9);
                        // elle tourne sur sa pointe : le tourbillon la suit
                        double rad = o.r * Math.PI / 180; var w = q[1];
                        w.x = o.x - 52 * .8 * Math.Sin(rad); w.y = o.y + 52 * .8 * Math.Cos(rad) + 10; w.miroir = Math.Sin(t * 26) > 0; w.e *= 1 + .1 * Math.Sin(t * 9); w.op = Ap(p, .8, .08) * (.65 + .35 * Math.Abs(Math.Sin(t * 13)));
                        break;
                    }
                case 13:
                    {
                        if (!grand) q[0].op = 0;        // dans le village, il patine sur la vraie patinoire
                        var o = q[1]; double a = Sortant(Ap(p, .1, .4));
                        o.x = 58 * Math.Sin(t * 1.1) - 170 * (1 - a); o.y += 6 * Math.Sin(t * 2.2); o.miroir = Math.Cos(t * 1.1) < 0; o.op = Ap(p, .1, .06);
                        double tour = p < 1 ? Doux(Ap(p, .75, .2)) : t % 7 < 1 ? Doux(t % 7) : 0;
                        o.r = 360 * tour + 360 * coup * 2;
                        break;
                    }
                case 14:
                    {
                        double secoue = Math.Sin(Math.PI * Ap(p, .15, .35)) + coup;
                        s.Angle = 12 * Math.Sin(t * 22) * secoue;
                        for (int i = 0; i < 8; i++)
                        {
                            double a = t * (.8 + .12 * i) * (1 + 3 * secoue) + i * .8, r = 18 + (i * 17 % 52);
                            var o = q[2 + i]; o.x = Math.Cos(a) * r; o.y = -24 + Math.Sin(a) * r * .9; o.op = Ap(p, .25, .2); o.e *= 1 + .6 * ((i * 7 % 5) / 5.0);
                        }
                        break;
                    }
                case 15:
                    {
                        s.Elan[0] = p < 1 ? Math.PI / 2 + 4 * Math.PI * Doux(Ap(p, .25, .75)) : s.Elan[0] + dt * (1.2 + 2 * coup);
                        bool derriere = false;         // un wagon passe derrière le sapin : on le recouvre
                        for (int i = 0; i < 3; i++)
                        {
                            double a = s.Elan[0] - (i == 0 ? 1.05 : i == 1 ? .6 : 0), si = Math.Sin(a); var o = q[2 + i];
                            o.x = Math.Cos(a) * 84; o.y = 60 + si * 22 + 4; o.e *= .9 + .15 * si; o.miroir = si > 0;
                            if (si < 0 && Math.Abs(o.x) < 70) derriere = true;
                        }
                        q[5].op = derriere ? 1 : 0;
                        // la vapeur sort de la cheminée et reste en arrière
                        var loco = q[4]; double sens = loco.miroir ? -1 : 1, roule = p < 1 ? Ap(p, .25, .05) : 1;
                        for (int i = 0; i < 3; i++) { var v = q[6 + i]; double u = (t * 1.3 + i / 3.0) % 1; v.x = loco.x + sens * (17 - 36 * u) * loco.e / .62; v.y = loco.y - 44 * loco.e / .62 - 30 * u; v.e = .3 + .55 * u; v.op = (1 - u) * .95 * roule; }
                        break;
                    }
                case 16:
                    {
                        s.Elan[0] += dt * (p < 1 ? 60 * Ap(p, .12, .4) : 14 + 60 * coup);
                        q[1].r = s.Elan[0];
                        for (int i = 0; i < 8; i++) { double a = (s.Elan[0] + i * 45) * Math.PI / 180; var o = q[2 + i]; o.x = Math.Cos(a) * 150 * .52; o.y = -24 + Math.Sin(a) * 150 * .52; o.r = 6 * Math.Sin(t * 1.5 + i); }
                        break;
                    }
                case 17:
                    {
                        q[1].op = Ap(p, .1, .25) * (.9 + .1 * Math.Sin(t * 3));
                        double a = Sortant(Ap(p, .35, .3));
                        q[3].op = Ap(p, .35, .08); q[3].y += 40 * (1 - a); q[2].op = q[3].op; q[2].y += 40 * (1 - a);
                        q[2].r = 22 * Math.Sin(t * 2.5) + 30 * coup * Math.Sin(t * 10); q[3].r = 3 * Math.Sin(t * 1.2) + 8 * coup * Math.Sin(t * 12);
                        // il ronronne : des petits cœurs montent
                        double ronron = Ap(p, .6, .1) * (grand ? 1 : Borne(coup * 2));
                        for (int i = 0; i < 2; i++) { var c = q[5 + i]; double u = (t * .4 + i * .5) % 1; c.x = (i == 0 ? -30 : 30) + 8 * Math.Sin(u * 6 + i); c.y = -44 - 44 * u; c.e = .3 + .3 * u; c.r = 12 * Math.Sin(u * 5 + i * 2); c.op = Math.Sin(Math.PI * u) * ronron; }
                        break;
                    }
                case 18:
                    {
                        int allumees = 0;
                        for (int i = 0; i < 4; i++) { bool ok = p > .2 + i * .2 - .001; if (ok) allumees++; var f = q[7 + i]; f.op = ok ? .85 + .15 * Math.Sin(t * 9 + i * 2) : 0; f.e *= 1 + .08 * Math.Sin(t * 11 + i) + .3 * coup; f.r = 5 * Math.Sin(t * 5 + i); }
                        q[1].op = .2 + .2 * allumees;
                        break;
                    }
                case 19:
                    for (int i = 0; i < 3; i++)
                    {
                        double u = (t * .5 + i / 3.0) % 1; var v = q[1 + i]; v.y -= 36 * u; v.x += 6 * Math.Sin(u * 6 + i); v.op = Math.Sin(Math.PI * u) * .85 * Ap(p, .08, .15); v.e *= .8 + .5 * u;
                        var g = q[4 + i]; Tombe(g, Ap(p, .3 + i * .25)); g.y += 2 * Math.Sin(t * 2 + i); g.r = 8 * Math.Sin(t * 1.5 + i * 2) + 40 * coup * Math.Sin(t * 9);
                    }
                    break;
                case 20:
                    {
                        double a = p < 1 ? Doux(Ap(p, .12, .5)) : 1, x = -58 + 68 * a, pas = p < 1 ? 3 * Math.Abs(Math.Sin(a * 20)) : 0;
                        double hx = x + 40 * .9, hy = 80 - 82 * .9 - pas, hr = p < 1 ? -8 * Ap(p, .7, .2) : 30 * Math.Pow(Math.Max(0, Math.Sin(t * .8)), 2) - 14 * coup;
                        q[1].x = x; q[1].y -= pas; q[2].x = hx; q[2].y = hy; q[2].r = hr;
                        q[1].op = q[2].op = Ap(p, .1, .1);
                        // son souffle fait de la buée dans le froid
                        double rad = hr * Math.PI / 180, nx = hx + 60 * Math.Cos(rad) + 36 * Math.Sin(rad), ny = hy + 60 * Math.Sin(rad) - 36 * Math.Cos(rad);
                        for (int i = 0; i < 2; i++) { var b = q[4 + i]; double u = (t * .45 + i * .5) % 1; b.x = nx + 8 + 22 * u; b.y = ny - 8 * u; b.e = .5 + .6 * u; b.op = Math.Sin(Math.PI * u) * .85 * Ap(p, .66, .1); }
                        break;
                    }
                case 21:
                    for (int i = 0; i < 3; i++) { var o = q[i]; o.op = Ap(p, .1 + i * .25, .3) * (.6 + .4 * Math.Sin(t * .9 + i * 2)); o.x += 6 * Math.Sin(t * .5 + i); o.e *= 1 + .04 * Math.Sin(t * .7 + i); }
                    break;
                case 22:
                    for (int i = 0; i < 3; i++)
                    {
                        double a = p < 1 ? Ap(p, .1 + i * .27, .3) : ((t * .3 + i / 3.0) % 1) / .4; var o = q[i];
                        if (a <= 0 || a >= 1) { o.op = 0; continue; }
                        o.x = -50 + 26 * i + 110 * a; o.y = -88 + 12 * i + 66 * a; o.op = Math.Sin(Math.PI * a);
                    }
                    break;
                case 23:
                    {
                        double a = p < 1 ? Doux(Ap(p, .08, .4)) : 1, x = -62 + 48 * a, pas = p < 1 ? 3 * Math.Abs(Math.Sin(a * 14)) : 0;
                        double hx = x + 40 * .85, hy = 80 - 82 * .85 - pas;
                        // il baisse la tête, attrape la carotte, la relève et la croque
                        double hr = p < 1 ? 80 * Doux(Ap(p, .5, .1)) - 70 * Doux(Ap(p, .66, .08)) + (p > .76 ? 4 * Math.Sin(t * 18) : 0) : 6 * Math.Sin(t * 1.5) + 30 * Math.Pow(Math.Max(0, Math.Sin(t * .6)), 3) - 16 * coup;
                        q[0].x = x; q[0].y -= pas; q[1].x = hx; q[1].y = hy; q[1].r = hr; q[0].op = q[1].op = Ap(p, .06, .1);
                        var c = q[2]; double rad = hr * Math.PI / 180, mx = 62 * .85, my = -34 * .85, prise = Doux(Ap(p, .59, .04));
                        c.x = Mel(c.x, hx + mx * Math.Cos(rad) - my * Math.Sin(rad), prise); c.y = Mel(c.y, hy + mx * Math.Sin(rad) + my * Math.Cos(rad) + 4, prise); c.r = (hr - 80) * prise;
                        int bouchees = (int)(Ap(p, .74, .2) * 4);
                        c.e *= 1 - .25 * bouchees; c.op = p < 1 && bouchees < 4 ? Ap(p, .04, .08) : 0;
                        break;
                    }
                default:
                    {
                        // le traîneau arrive du fond du ciel et vient planer devant la lune ; le Père Noël salue
                        double a = p < 1 ? Sortant(Ap(p, .04, .32)) : 1, entree = Ap(p, .04, .1);
                        double x = -32 - 60 * (1 - a) + 3 * Math.Sin(t * .9), y = 80 + 30 * (1 - a) + 4 * Math.Sin(t * 1.6), e = .77 * (.5 + .5 * a), r = -8 - 12 * (1 - a) + 2 * Math.Sin(t * 1.3);
                        double rad = r * Math.PI / 180, co = Math.Cos(rad), si = Math.Sin(rad);
                        for (int i = 0; i < 9; i++)
                        {
                            Attelage(i, t, .5 + .5 * a + coup, out double dx, out double dy, out double ke, out double dr, out double op);
                            var z = q[1 + i]; z.x = x + (dx * co - dy * si) * e; z.y = y + (dx * si + dy * co) * e; z.e = e * ke; z.r = r + dr; z.op = op * entree;
                        }
                        // la poussière d'étoiles derrière les patins
                        if (grand && entree > 0 && Hasard() < dt * 9) _etoiles.Lance(s.X + (x - 100 * e) * s.E + Entre(-12, 12), s.Y + (y - 16 * e) * s.E + Entre(-16, 16), Entre(-110, -40), Entre(-20, 40), 40, Entre(.7, 1.2), Entre(.4, .8), 0, Entre(-200, 200));
                        // trois cadeaux descendent en parachute et se posent dans la neige
                        for (int i = 0; i < 3; i++)
                        {
                            double v = p < 1 ? Ap(p, .42 + i * .14, .26) : 1; var c = q[10 + i];
                            double xe = i == 0 ? -70 : i == 1 ? 24 : 102, ye = i == 0 ? 96 : i == 1 ? 116 : 84, balance = Math.Sin(Math.PI * v);
                            c.x = Mel(x - 50 + 46 * i, xe, Doux(v)) + 9 * Math.Sin(t * 2.2 + i) * balance; c.y = Mel(y - 34, ye, v); c.e *= .35 + .65 * Borne(v * 3);
                            c.r = 12 * Math.Sin(t * 2.2 + i + 1) * balance; c.op = v > 0 ? 1 : 0;
                        }
                        break;
                    }
            }
        }

        /// <summary>Pose les pièces d'une surprise dans la scène : sa place, sa taille, son angle, sa transparence.</summary>
        private static void Place(Surprise s)
        {
            double a = s.Angle * Math.PI / 180, c = Math.Cos(a), si = Math.Sin(a);
            // le fond ne penche pas avec la surprise
            foreach (var q in s.F) { q.O.X = s.X + q.x * s.E; q.O.Y = s.Y + q.y * s.E; q.O.SX = q.O.SY = s.E * q.e; q.O.Op = s.Alpha; }
            foreach (var q in s.P)
            {
                double x = q.x * s.E, y = q.y * s.E;
                q.O.X = s.X + x * c - y * si; q.O.Y = s.Y + x * si + y * c; q.O.R = s.Angle + q.r;
                q.O.SY = s.E * q.e; q.O.SX = q.miroir ? -s.E * q.e : s.E * q.e; q.O.Op = Borne(q.op) * s.Alpha;
            }
        }

        public override bool ProchaineCible(out double x, out double y)
        {
            x = BulleX; y = BulleY;
            if (_phase != Phase.Rien) return true;
            int j = ProchaineCase();
            if (j == 0) return false;
            x = _x[j]; y = _y[j]; return true;
        }
    }
}

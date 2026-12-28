using System;
using System.Collections.Generic;
using System.Linq;

namespace MesPremiersJeux.Lib.Visage
{
    /// <summary>
    /// Un visage suivi d'une image à l'autre : où sont ses yeux, son nez, sa bouche, son front, son menton, et comment la tête
    /// penche et tourne. Tout est en pixels de l'image donnée au suivi.
    /// </summary>
    internal sealed class VisageVu
    {
        public int Numero;                      // reste le même tant qu'on suit la même personne
        public double OeilGX, OeilGY, OeilDX, OeilDY;      // l'œil à gauche dans l'image, l'œil à droite
        public double NezX, NezY, BaseNezX, BaseNezY;       // le bout du nez, et sa base
        public double BoucheX, BoucheY, BoucheLargeur;      // le milieu de la bouche, d'un coin à l'autre
        public double LevreHautX, LevreHautY, LevreBasX, LevreBasY;
        public double FrontX, FrontY, MentonX, MentonY;     // le haut du front (à la naissance des cheveux), le bout du menton
        public double JoueGX, JoueGY, JoueDX, JoueDY;       // les bords du visage, à hauteur des oreilles
        /// <summary>La tête penchée, en degrés (positif : vers la droite de l'image).</summary>
        public double Penche;
        /// <summary>La tête tournée, en degrés (positif : le nez va vers la droite de l'image).</summary>
        public double Tourne;
        /// <summary>De combien la bouche et les yeux sont ouverts (0 : fermés ; environ 0,3 pour un œil ouvert ; jusqu'à 1 pour une bouche grande ouverte).</summary>
        public double Bouche, OeilG, OeilD;
        /// <summary>L'écart entre les deux yeux, comme si la tête était de face.</summary>
        public double Ecart;
        public double Confiance;
        internal double[] P;                    // tous ces nombres à la suite, pour le lissage
    }

    /// <summary>
    /// Trouve les visages d'une image de caméra et suit leurs traits, hors ligne, avec les deux réseaux de MediaPipe : le premier
    /// cherche un visage (même penché, ce que le détecteur de Windows ne sait pas faire), le second en place les 478 points.
    /// Tant qu'un visage est suivi, seul le second travaille.
    /// </summary>
    internal sealed class SuiviVisage
    {
        private const int Maximum = 2;           // l'enfant, et quelqu'un à côté de lui
        private readonly Reseau _cherche, _points;
        private readonly double[] _ancres;
        private sealed class Cadre { public double X, Y, Cote, Angle; }                    // un carré tourné dans l'image
        private sealed class Piste { public int Numero; public Cadre C; public Filtre[] F; public VisageVu V; public int Rates; }
        private readonly List<Piste> _pistes = new List<Piste>();
        private int _numero, _depuis;
        private byte[] _image; private int _l, _h;

        public SuiviVisage(string modele)
        {
            var r = Reseau.Lis(modele, 2); _cherche = r[0]; _points = r[1];
            // les points de départ du premier réseau : 2 par case d'une grille de 16, puis 6 par case d'une grille de 8
            var a = new List<double>();
            foreach (var (n, k) in new[] { (16, 2), (8, 6) })
                for (int y = 0; y < n; y++) for (int x = 0; x < n; x++) for (int i = 0; i < k; i++) { a.Add((x + .5) / n); a.Add((y + .5) / n); }
            _ancres = a.ToArray();
        }

        /// <summary>Oublie tout le monde (la caméra a changé).</summary>
        public void Oublie() { _pistes.Clear(); }

        /// <summary>Regarde une image (BGRA, largeur × hauteur) prise à l'instant donné, en secondes. Rend les visages, du plus grand au plus petit.</summary>
        public List<VisageVu> Regarde(byte[] bgra, int largeur, int hauteur, double instant)
        {
            _image = bgra; _l = largeur; _h = hauteur;
            for (int i = _pistes.Count - 1; i >= 0; i--) if (!Suis(_pistes[i], instant)) _pistes.RemoveAt(i);
            // un visage vient de sortir de son cadre (un mouvement brusque) : on le rattrape tout de suite
            var perdue = _pistes.Find(p => p.Rates > 0);
            if (perdue != null)
            {
                var c = Cherche().Where(q => !_pistes.Any(p => p != perdue && Distance(p.C, q) < p.C.Cote * .45)).OrderBy(q => Distance(q, perdue.C)).FirstOrDefault();
                if (c != null) { perdue.C = c; perdue.Rates = 0; if (!Suis(perdue, instant)) _pistes.Remove(perdue); }
            }
            // personne : on cherche à chaque image ; quelqu'un : on regarde de temps en temps si une autre personne est arrivée
            if (_pistes.Count == 0 || (_pistes.Count < Maximum && ++_depuis >= 12))
            {
                _depuis = 0;
                foreach (var c in Cherche())
                {
                    if (_pistes.Count >= Maximum) break;
                    if (_pistes.Any(p => Distance(p.C, c) < Math.Max(p.C.Cote, c.Cote) * .45)) continue;
                    var n = new Piste { Numero = ++_numero, C = c };
                    if (Suis(n, instant) && Suis(n, instant)) _pistes.Add(n);      // la deuxième fois, le cadre est déjà bien droit sur le visage
                }
            }
            // deux pistes sur la même tête : on garde la plus ancienne
            for (int i = _pistes.Count - 1; i > 0; i--) for (int k = 0; k < i; k++) if (Distance(_pistes[i].C, _pistes[k].C) < _pistes[k].C.Cote * .35) { _pistes.RemoveAt(i); break; }
            return _pistes.Where(p => p.V != null).Select(p => p.V).OrderByDescending(v => v.Ecart).ToList();
        }

        private static double Distance(Cadre a, Cadre b) => Math.Sqrt((a.X - b.X) * (a.X - b.X) + (a.Y - b.Y) * (a.Y - b.Y));

        /// <summary>Recopie un carré tourné de l'image dans l'entrée d'un réseau ; hors de l'image : du noir.</summary>
        private void Decoupe(Cadre c, Reseau r, float echelle, float decalage)
        {
            int n = r.Cote; var e = r.Entree; double pas = c.Cote / n, co = Math.Cos(c.Angle) * pas, si = Math.Sin(c.Angle) * pas; int o = 0;
            float k = echelle / 255f;
            for (int y = 0; y < n; y++)
            {
                double dx = .5 - n / 2.0, dy = y + .5 - n / 2.0, sx = c.X + dx * co - dy * si - .5, sy = c.Y + dx * si + dy * co - .5;
                for (int x = 0; x < n; x++, sx += co, sy += si, o += 3)
                {
                    int x0 = (int)Math.Floor(sx), y0 = (int)Math.Floor(sy);
                    if (x0 < -1 || y0 < -1 || x0 >= _l || y0 >= _h) { e[o] = e[o + 1] = e[o + 2] = decalage; continue; }
                    float fx = (float)(sx - x0), fy = (float)(sy - y0), b = 0, v = 0, ro = 0;
                    for (int j = 0; j < 2; j++)
                    {
                        int yy = y0 + j; if (yy < 0 || yy >= _h) continue; float wy = j == 0 ? 1 - fy : fy;
                        for (int i = 0; i < 2; i++)
                        {
                            int xx = x0 + i; if (xx < 0 || xx >= _l) continue; float w = wy * (i == 0 ? 1 - fx : fx); int q = (yy * _l + xx) * 4;
                            b += w * _image[q]; v += w * _image[q + 1]; ro += w * _image[q + 2];
                        }
                    }
                    e[o] = ro * k + decalage; e[o + 1] = v * k + decalage; e[o + 2] = b * k + decalage;
                }
            }
        }

        // ------------------------------------------------------------------ le premier réseau : où est un visage ?
        private List<Cadre> Cherche()
        {
            double cote = Math.Max(_l, _h), x0 = _l / 2.0 - cote / 2, y0 = _h / 2.0 - cote / 2;
            Decoupe(new Cadre { X = _l / 2.0, Y = _h / 2.0, Cote = cote }, _cherche, 2, -1);
            _cherche.Calcule();
            var boites = _cherche.Sortie(0); var notes = _cherche.Sortie(1); int large = 16;
            if (boites.Length < notes.Length) { var z = boites; boites = notes; notes = z; }
            var l = new List<(double Note, Cadre C, double T)>();
            for (int i = 0; i < notes.Length; i++)
            {
                if (notes[i] < 0) continue;                                              // moins d'une chance sur deux
                double ax = _ancres[2 * i], ay = _ancres[2 * i + 1], n = _cherche.Cote;
                double V(int k) => boites[i * large + k] / n;
                double cx = V(0) + ax, cy = V(1) + ay, t = Math.Max(V(2), V(3));
                double angle = Math.Atan2(V(7) - V(5), V(6) - V(4));                      // d'un œil à l'autre
                l.Add((notes[i], new Cadre { X = x0 + cx * cote, Y = y0 + cy * cote, Cote = t * cote * 1.5, Angle = angle }, t * cote));
            }
            var gardes = new List<Cadre>();
            foreach (var q in l.OrderByDescending(q => q.Note)) if (!gardes.Any(g => Distance(g, q.C) < g.Cote * .4)) gardes.Add(q.C);
            return gardes.OrderByDescending(g => g.Cote).ToList();
        }

        // ------------------------------------------------------------------ le second réseau : les points du visage
        private bool Suis(Piste p, double instant, int encore = 2)
        {
            Decoupe(p.C, _points, 1, 0);
            _points.Calcule();
            float[] pts = null; double note = 0;
            for (int i = 0; i < _points.NombreDeSorties; i++) { var s = _points.Sortie(i); if (s.Length > 100) pts = s; else if (i == 1) note = 1 / (1 + Math.Exp(-s[0])); }
            if (note < .5) { if (++p.Rates > 2 || p.V == null) return false; return true; }      // une image ratée n'efface pas tout
            p.Rates = 0;

            double n = _points.Cote, ech = p.C.Cote / n, co = Math.Cos(p.C.Angle), si = Math.Sin(p.C.Angle);
            double X(int k) { double a = (pts[3 * k] - n / 2) * ech, b = (pts[3 * k + 1] - n / 2) * ech; return p.C.X + a * co - b * si; }
            double Y(int k) { double a = (pts[3 * k] - n / 2) * ech, b = (pts[3 * k + 1] - n / 2) * ech; return p.C.Y + a * si + b * co; }
            double Z(int k) => pts[3 * k + 2] * ech;
            double D(int a, int b) => Math.Sqrt((X(a) - X(b)) * (X(a) - X(b)) + (Y(a) - Y(b)) * (Y(a) - Y(b)));

            // le prochain cadre : autour des points, tourné comme les yeux
            double angle = Math.Atan2(Y(263) - Y(33), X(263) - X(33)), ca = Math.Cos(angle), sa = Math.Sin(angle), u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
            for (int k = 0; k < 468; k++) { double x = X(k), y = Y(k), u = x * ca + y * sa, v = -x * sa + y * ca; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
            double mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, cote = Math.Max(u1 - u0, v1 - v0) * 1.5;
            if (cote < 24) return false;
            var avant = p.C;
            p.C = new Cadre { X = mu * ca - mv * sa, Y = mu * sa + mv * ca, Cote = cote, Angle = angle };
            // la tête a bougé d'un coup : le cadre était à côté, donc les points aussi ; on regarde encore, bien en face
            if (encore > 0 && (Distance(avant, p.C) > cote * .07 || Math.Abs(Math.Sin(angle - avant.Angle)) > .14 || Math.Abs(cote - avant.Cote) > cote * .15)) return Suis(p, instant, encore - 1);
            if (p.C.X < -cote / 3 || p.C.Y < -cote / 3 || p.C.X > _l + cote / 3 || p.C.Y > _h + cote / 3) return false;

            double tourne = Math.Atan2(Z(454) - Z(234), D(234, 454)), face = Math.Max(.45, Math.Cos(tourne));
            var brut = new[]
            {
                (X(33) + X(133)) / 2, (Y(33) + Y(133)) / 2, (X(362) + X(263)) / 2, (Y(362) + Y(263)) / 2,
                X(4), Y(4), X(2), Y(2),
                (X(61) + X(291)) / 2, (Y(61) + Y(291)) / 2, D(61, 291) / face,
                X(0), Y(0), X(17), Y(17), X(10), Y(10), X(152), Y(152), X(234), Y(234), X(454), Y(454),
                Math.Cos(angle), Math.Sin(angle), tourne,
                D(13, 14) / Math.Max(1, D(61, 291)), D(159, 145) / Math.Max(1, D(33, 133)), D(386, 374) / Math.Max(1, D(362, 263)),
            };
            if (p.F == null) p.F = brut.Select((_, i) => new Filtre(i >= 23)).ToArray();
            double unite = Math.Max(8, D(33, 263));
            for (int i = 0; i < brut.Length; i++) brut[i] = i < 23 ? p.F[i].Passe(brut[i] / unite, instant, unite) : p.F[i].Passe(brut[i], instant, 1);
            var q = brut;
            p.V = new VisageVu
            {
                Numero = p.Numero, Confiance = note, P = q,
                OeilGX = q[0], OeilGY = q[1], OeilDX = q[2], OeilDY = q[3], NezX = q[4], NezY = q[5], BaseNezX = q[6], BaseNezY = q[7],
                BoucheX = q[8], BoucheY = q[9], BoucheLargeur = q[10], LevreHautX = q[11], LevreHautY = q[12], LevreBasX = q[13], LevreBasY = q[14],
                FrontX = q[15], FrontY = q[16], MentonX = q[17], MentonY = q[18], JoueGX = q[19], JoueGY = q[20], JoueDX = q[21], JoueDY = q[22],
                Penche = Math.Atan2(q[24], q[23]) * 180 / Math.PI, Tourne = q[25] * 180 / Math.PI, Bouche = q[26], OeilG = q[27], OeilD = q[28],
            };
            double dx = q[2] - q[0], dy = q[3] - q[1];
            p.V.Ecart = Math.Sqrt(dx * dx + dy * dy) / Math.Max(.45, Math.Cos(q[25]));
            return true;
        }

        /// <summary>
        /// Le lissage « un euro » (Casiez, Roussel, Vogel, 2012) : très calme quand la tête ne bouge pas, sans retard quand elle bouge vite.
        /// Les positions sont comptées en largeurs de visage, pour qu'un visage lointain ne tremble pas plus qu'un visage proche.
        /// </summary>
        private sealed class Filtre
        {
            private readonly double _base, _vif; private double _x, _v, _t; private bool _pret;
            public Filtre(bool mesure) { _base = mesure ? 2.2 : 1.6; _vif = mesure ? 1.2 : 2.6; }
            private static double Part(double coupe, double dt) { double r = 2 * Math.PI * coupe * dt; return r / (r + 1); }
            public double Passe(double x, double t, double unite)
            {
                x *= unite;
                if (!_pret || t <= _t || t - _t > .6) { _pret = true; _x = x; _v = 0; _t = t; return x; }
                double dt = t - _t, v = (x - _x) / dt / unite; _t = t;
                _v += Part(1, dt) * (v - _v);
                _x += Part(_base + _vif * Math.Abs(_v), dt) * (x - _x);
                return _x;
            }
        }
    }
}

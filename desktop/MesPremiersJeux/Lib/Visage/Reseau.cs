using System;
using System.Collections.Generic;
using System.IO;
using System.Numerics;
using System.Threading.Tasks;
using V = System.Numerics.Vector<float>;

namespace MesPremiersJeux.Lib.Visage
{
    /// <summary>
    /// Un petit réseau de neurones, calculé ici même : juste les dix opérations dont se servent les
    /// deux réseaux de MediaPipe (Google, licence Apache 2.0) qui trouvent un visage et ses 478 points. Rien ne sort de la
    /// tablette. Le fichier « visage.bin » est fabriqué par desktop/tools/visage_modele.py, qui en décrit le format.
    /// Les images sont rangées ligne par ligne, puis colonne, puis canal.
    /// </summary>
    internal sealed class Reseau
    {
        private enum Genre { Conv, Canal, PRelu, Relu, Ajoute, Maximum, Borde, Range, Colle, Sigmoide }
        private sealed class Tenseur
        {
            public int[] Dim; public float[] V; public bool Fixe;
            public int H => Dim.Length == 4 ? Dim[1] : 1; public int L => Dim.Length == 4 ? Dim[2] : 1; public int C => Dim[Dim.Length - 1];
            public int Taille { get { int n = 1; foreach (var d in Dim) n *= d; return n; } }
        }
        private sealed class Operation { public Genre G; public int[] A = new int[6]; public int[] E; public int S; public float[] Poids, Biais; }

        private Tenseur[] _t;
        private readonly List<Operation> _ops = new List<Operation>();
        private int _entree; private int[] _sorties;
        private static readonly int Lot = Vector<float>.Count;

        /// <summary>L'image d'entrée, à remplir avant Calcule : cote × cote × 3.</summary>
        public float[] Entree => _t[_entree].V;
        public int Cote => _t[_entree].Dim[1];
        public float[] Sortie(int i) => _t[_sorties[i]].V;
        public int NombreDeSorties => _sorties.Length;

        /// <summary>Lit les réseaux rangés dans un fichier, l'un après l'autre.</summary>
        public static Reseau[] Lis(string fichier, int combien)
        {
            using (var r = new BinaryReader(new BufferedStream(File.OpenRead(fichier), 1 << 16)))
            {
                if (new string(r.ReadChars(4)) != "EYZV") throw new InvalidDataException("ce n'est pas un modèle de visage");
                var l = new Reseau[combien];
                for (int i = 0; i < combien; i++) l[i] = new Reseau(r);
                return l;
            }
        }

        private Reseau(BinaryReader r)
        {
            _t = new Tenseur[r.ReadInt32()];
            for (int i = 0; i < _t.Length; i++)
            {
                var t = new Tenseur { Dim = new int[r.ReadInt32()] };
                for (int k = 0; k < t.Dim.Length; k++) t.Dim[k] = r.ReadInt32();
                int n = r.ReadInt32();
                if (n > 0)
                {
                    t.Fixe = true; t.V = new float[n];
                    var b = r.ReadBytes(n * 2);
                    for (int k = 0; k < n; k++) t.V[k] = Demi((ushort)(b[2 * k] | b[2 * k + 1] << 8));
                }
                _t[i] = t;
            }
            _entree = r.ReadInt32(); _sorties = new int[r.ReadInt32()];
            for (int i = 0; i < _sorties.Length; i++) _sorties[i] = r.ReadInt32();
            for (int n = r.ReadInt32(); n > 0; n--)
            {
                var o = new Operation { G = (Genre)r.ReadInt32() };
                for (int k = 0; k < 6; k++) o.A[k] = r.ReadInt32();
                o.E = new int[r.ReadInt32()]; for (int k = 0; k < o.E.Length; k++) o.E[k] = r.ReadInt32();
                o.S = r.ReadInt32(); _ops.Add(o);
            }
            foreach (var t in _t) if (!t.Fixe) t.V = new float[t.Taille];
            foreach (var o in _ops) if (o.G == Genre.Conv || o.G == Genre.Canal) Prepare(o);
        }

        /// <summary>Un nombre à virgule de 16 bits.</summary>
        private static float Demi(ushort h)
        {
            int s = h >> 15, e = h >> 10 & 31, m = h & 1023; double v;
            if (e == 0) v = m / 1024.0 * Math.Pow(2, -14); else if (e == 31) v = 65504; else v = (1 + m / 1024.0) * Math.Pow(2, e - 15);
            return (float)(s == 1 ? -v : v);
        }

        private static int Rond(int n) => (n + Lot - 1) / Lot * Lot;

        /// <summary>Range les poids pour que le calcul aille vite : les canaux de sortie par paquets de quatre, deux ou un registres ; dans un paquet, case du filtre après case, canal d'entrée après canal.</summary>
        private void Prepare(Operation o)
        {
            var w = _t[o.E[1]]; var b = _t[o.E[2]].V; int cs = _t[o.S].C, large = Rond(cs);
            o.Biais = new float[large]; Array.Copy(b, o.Biais, cs);
            if (o.G == Genre.Conv)
            {
                int kh = w.Dim[1], kl = w.Dim[2], ce = w.Dim[3];
                o.Poids = new float[kh * kl * ce * large];
                int lots = large / Lot, taille = kh * kl * ce;
                for (int b0 = 0; b0 < lots;)
                {
                    int nb = lots - b0 >= 4 ? 4 : lots - b0 >= 2 ? 2 : 1, de = b0 * Lot;      // les mêmes paquets que dans ConvLignes
                    for (int k = 0; k < kh * kl; k++) for (int c = 0; c < ce; c++) for (int q = 0; q < nb * Lot && de + q < cs; q++) o.Poids[de * taille + (k * ce + c) * nb * Lot + q] = w.V[((de + q) * kh * kl + k) * ce + c];
                    b0 += nb;
                }
            }
            else
            {
                int kh = w.Dim[1], kl = w.Dim[2];
                if (w.C != _t[o.E[0]].C) throw new InvalidDataException("filtre par canal non prévu");
                o.Poids = new float[kh * kl * large];
                for (int k = 0; k < kh * kl; k++) Array.Copy(w.V, k * cs, o.Poids, k * large, cs);
            }
        }

        public void Calcule()
        {
            foreach (var o in _ops)
            {
                var e = _t[o.E[0]]; var s = _t[o.S];
                switch (o.G)
                {
                    case Genre.Conv: Conv(o, e, s); break;
                    case Genre.Canal: Canal(o, e, s); break;
                    case Genre.PRelu: PRelu(e, _t[o.E[1]].V, s); break;
                    case Genre.Relu: Relu(e.V, s.V); break;
                    case Genre.Ajoute: Ajoute(e.V, _t[o.E[1]].V, s.V, o.A[3] == 1); break;
                    case Genre.Maximum: Maximum(o, e, s); break;
                    case Genre.Borde: Borde(o, e, s); break;
                    case Genre.Range: Array.Copy(e.V, s.V, s.V.Length); break;
                    case Genre.Colle: Colle(o, s); break;
                    case Genre.Sigmoide: for (int i = 0; i < s.V.Length; i++) s.V[i] = (float)(1 / (1 + Math.Exp(-e.V[i]))); break;
                }
            }
        }

        private static int Marge(bool pareil, int entree, int sortie, int pas, int filtre) => pareil ? Math.Max(0, (sortie - 1) * pas + filtre - entree) / 2 : 0;

        // ───────────── Le partage du travail ─────────────
        // Les gros calculs se font sur plusieurs cœurs à la fois, bande de lignes par bande de lignes, en en laissant un au reste de
        // l'application (le regard ne doit jamais attendre).
        private static readonly int Coeurs = Math.Max(1, Math.Min(4, Environment.ProcessorCount - 1));
        private static void Partage(int lignes, long travail, Action<int, int> bande)
        {
            int n = (int)Math.Min(Math.Min(Coeurs, lignes), 1 + travail / 150000);
            if (n <= 1) { bande(0, lignes); return; }
            Parallel.For(0, n, i => bande(lignes * i / n, lignes * (i + 1) / n));
        }

        private void Conv(Operation o, Tenseur e, Tenseur s)
        {
            var w = _t[o.E[1]];
            Partage(s.H, (long)s.H * s.L * w.Taille, (a, b) => ConvLignes(o, e, s, w.Dim[1], w.Dim[2], a, b));
        }

        /// <summary>Un filtre qui mélange les canaux. Les sommes d'un paquet de canaux restent dans les registres du processeur d'un
        /// bout à l'autre du calcul ; quand le filtre ne regarde qu'un point, deux points voisins avancent ensemble.</summary>
        private static unsafe void ConvLignes(Operation o, Tenseur e, Tenseur s, int kh, int kl, int y0, int y1)
        {
            int ce = e.C, cs = s.C, lots = Rond(cs) / Lot, taille = kh * kl * ce, pl = o.A[0], ph = o.A[1], lot = Lot, n;
            int mh = Marge(o.A[2] == 1, e.H, s.H, ph, kh), ml = Marge(o.A[2] == 1, e.L, s.L, pl, kl); bool relu = o.A[3] == 1, seul = kh * kl == 1;
            var zero = V.Zero; int* de = stackalloc int[kh * kl], dp = stackalloc int[kh * kl]; float* t = stackalloc float[2 * cs + 2 * lot];
            fixed (float* ev = e.V, sv = s.V, p0 = o.Poids, bi = o.Biais)
                for (int y = y0; y < y1; y++)
                    for (int x = 0; x < s.L; x++)
                    {
                        n = 0;
                        for (int ky = 0; ky < kh; ky++)
                        {
                            int ye = y * ph - mh + ky; if (ye < 0 || ye >= e.H) continue;
                            for (int kx = 0; kx < kl; kx++) { int xe = x * pl - ml + kx; if (xe < 0 || xe >= e.L) continue; de[n] = (ye * e.L + xe) * ce; dp[n++] = (ky * kl + kx) * ce * lot; }
                        }
                        float* sortie = sv + (y * s.L + x) * cs;
                        bool paire = seul && x + 1 < s.L;
                        for (int b = 0; b < lots;)
                        {
                            int nb = lots - b >= 4 ? 4 : lots - b >= 2 ? 2 : 1; float* pb = p0 + b * lot * taille, bb = bi + b * lot, r = t + b * lot;
                            if (nb == 4)
                            {
                                V v0 = *(V*)bb, v1 = *(V*)(bb + lot), v2 = *(V*)(bb + 2 * lot), v3 = *(V*)(bb + 3 * lot);
                                if (paire)
                                {
                                    V w0 = v0, w1 = v1, w2 = v2, w3 = v3; float* q = pb, x0 = ev + de[0], x1 = x0 + ce * pl;
                                    for (int c = 0; c < ce; c++, q += 4 * lot)
                                    {
                                        V a = new V(x0[c]), d = new V(x1[c]), k = *(V*)q; v0 += a * k; w0 += d * k; k = *(V*)(q + lot); v1 += a * k; w1 += d * k;
                                        k = *(V*)(q + 2 * lot); v2 += a * k; w2 += d * k; k = *(V*)(q + 3 * lot); v3 += a * k; w3 += d * k;
                                    }
                                    float* r2 = r + cs + lot; *(V*)r2 = w0; *(V*)(r2 + lot) = w1; *(V*)(r2 + 2 * lot) = w2; *(V*)(r2 + 3 * lot) = w3;
                                }
                                else
                                    for (int i = 0; i < n; i++)
                                    {
                                        float* q = pb + dp[i] * 4, x0 = ev + de[i];
                                        for (int c = 0; c < ce; c++, q += 4 * lot) { V a = new V(x0[c]); v0 += a * *(V*)q; v1 += a * *(V*)(q + lot); v2 += a * *(V*)(q + 2 * lot); v3 += a * *(V*)(q + 3 * lot); }
                                    }
                                *(V*)r = v0; *(V*)(r + lot) = v1; *(V*)(r + 2 * lot) = v2; *(V*)(r + 3 * lot) = v3;
                            }
                            else if (nb == 2)
                            {
                                V v0 = *(V*)bb, v1 = *(V*)(bb + lot);
                                if (paire)
                                {
                                    V w0 = v0, w1 = v1; float* q = pb, x0 = ev + de[0], x1 = x0 + ce * pl;
                                    for (int c = 0; c < ce; c++, q += 2 * lot) { V a = new V(x0[c]), d = new V(x1[c]), k = *(V*)q; v0 += a * k; w0 += d * k; k = *(V*)(q + lot); v1 += a * k; w1 += d * k; }
                                    float* r2 = r + cs + lot; *(V*)r2 = w0; *(V*)(r2 + lot) = w1;
                                }
                                else
                                    for (int i = 0; i < n; i++) { float* q = pb + dp[i] * 2, x0 = ev + de[i]; for (int c = 0; c < ce; c++, q += 2 * lot) { V a = new V(x0[c]); v0 += a * *(V*)q; v1 += a * *(V*)(q + lot); } }
                                *(V*)r = v0; *(V*)(r + lot) = v1;
                            }
                            else
                            {
                                V v0 = *(V*)bb;
                                if (paire)
                                {
                                    V w0 = v0; float* q = pb, x0 = ev + de[0], x1 = x0 + ce * pl;
                                    for (int c = 0; c < ce; c++, q += lot) { V k = *(V*)q; v0 += new V(x0[c]) * k; w0 += new V(x1[c]) * k; }
                                    *(V*)(r + cs + lot) = w0;
                                }
                                else
                                    for (int i = 0; i < n; i++) { float* q = pb + dp[i], x0 = ev + de[i]; for (int c = 0; c < ce; c++, q += lot) v0 += new V(x0[c]) * *(V*)q; }
                                *(V*)r = v0;
                            }
                            b += nb;
                        }
                        Range(t, sortie, cs, relu);
                        if (paire) { Range(t + cs + lot, sortie + cs, cs, relu); x++; }
                    }
        }
        private static unsafe void Range(float* de, float* vers, int n, bool relu)
        {
            int k = 0, lot = Lot;
            if (relu) { var zero = V.Zero; for (; k + lot <= n; k += lot) *(V*)(vers + k) = Vector.Max(*(V*)(de + k), zero); for (; k < n; k++) vers[k] = de[k] > 0 ? de[k] : 0; }
            else { for (; k + lot <= n; k += lot) *(V*)(vers + k) = *(V*)(de + k); for (; k < n; k++) vers[k] = de[k]; }
        }

        private void Canal(Operation o, Tenseur e, Tenseur s)
        {
            var w = _t[o.E[1]];
            Partage(s.H, (long)s.H * s.L * w.Taille * 2, (a, b) => CanalLignes(o, e, s, w.Dim[1], w.Dim[2], a, b));
        }

        /// <summary>Un filtre qui travaille chaque canal à part.</summary>
        private static unsafe void CanalLignes(Operation o, Tenseur e, Tenseur s, int kh, int kl, int y0, int y1)
        {
            int cs = s.C, large = Rond(cs), lot = Lot, pl = o.A[0], ph = o.A[1], n;
            int mh = Marge(o.A[2] == 1, e.H, s.H, ph, kh), ml = Marge(o.A[2] == 1, e.L, s.L, pl, kl); bool relu = o.A[3] == 1; var zero = V.Zero;
            int* de = stackalloc int[kh * kl], dp = stackalloc int[kh * kl];
            fixed (float* ev = e.V, sv = s.V, p = o.Poids, bi = o.Biais)
                for (int y = y0; y < y1; y++)
                    for (int x = 0; x < s.L; x++)
                    {
                        n = 0;
                        for (int ky = 0; ky < kh; ky++)
                        {
                            int ye = y * ph - mh + ky; if (ye < 0 || ye >= e.H) continue;
                            for (int kx = 0; kx < kl; kx++) { int xe = x * pl - ml + kx; if (xe < 0 || xe >= e.L) continue; de[n] = (ye * e.L + xe) * cs; dp[n++] = (ky * kl + kx) * large; }
                        }
                        float* r = sv + (y * s.L + x) * cs; int k = 0;
                        for (; k + 2 * lot <= cs; k += 2 * lot)
                        {
                            V v0 = *(V*)(bi + k), v1 = *(V*)(bi + k + lot);
                            for (int i = 0; i < n; i++) { float* a = ev + de[i] + k, q = p + dp[i] + k; v0 += *(V*)a * *(V*)q; v1 += *(V*)(a + lot) * *(V*)(q + lot); }
                            if (relu) { v0 = Vector.Max(v0, zero); v1 = Vector.Max(v1, zero); }
                            *(V*)(r + k) = v0; *(V*)(r + k + lot) = v1;
                        }
                        for (; k < cs; k++) { float v = bi[k]; for (int i = 0; i < n; i++) v += ev[de[i] + k] * p[dp[i] + k]; r[k] = relu && v < 0 ? 0 : v; }
                    }
        }

        private static unsafe void PRelu(Tenseur e, float[] alpha, Tenseur s)
        {
            int c = e.C, entiers = c / Lot * Lot, lot = Lot, n = e.V.Length; var zero = V.Zero;
            fixed (float* ev = e.V, sv = s.V, al = alpha)
                for (int i = 0; i < n; i += c)
                {
                    int k = 0;
                    for (; k < entiers; k += lot) { var v = *(V*)(ev + i + k); *(V*)(sv + i + k) = Vector.Max(v, zero) + *(V*)(al + k) * Vector.Min(v, zero); }
                    for (; k < c; k++) { float v = ev[i + k]; sv[i + k] = v > 0 ? v : v * al[k]; }
                }
        }
        private static void Relu(float[] e, float[] s) { for (int i = 0; i < s.Length; i++) s[i] = e[i] > 0 ? e[i] : 0; }
        private static unsafe void Ajoute(float[] a, float[] b, float[] s, bool relu)
        {
            int i = 0, n = s.Length, lot = Lot;
            fixed (float* pa = a, pb = b, ps = s)
            {
                for (; i + 2 * lot <= n; i += 2 * lot) { V v = *(V*)(pa + i) + *(V*)(pb + i), w = *(V*)(pa + i + lot) + *(V*)(pb + i + lot); *(V*)(ps + i) = v; *(V*)(ps + i + lot) = w; }
                for (; i < n; i++) ps[i] = pa[i] + pb[i];
            }
            if (relu) Relu(s, s);
        }
        private static unsafe void Maximum(Operation o, Tenseur e, Tenseur s)
        {
            int kl = o.A[4], kh = o.A[5], c = s.C, lot = Lot, mh = Marge(o.A[2] == 1, e.H, s.H, o.A[1], kh), ml = Marge(o.A[2] == 1, e.L, s.L, o.A[0], kl);
            fixed (float* ev = e.V, sv = s.V)
                for (int y = 0; y < s.H; y++)
                    for (int x = 0; x < s.L; x++)
                    {
                        float* r = sv + (y * s.L + x) * c; bool premier = true;
                        for (int ky = 0; ky < kh; ky++)
                            for (int kx = 0; kx < kl; kx++)
                            {
                                int ye = y * o.A[1] - mh + ky, xe = x * o.A[0] - ml + kx; if (ye < 0 || xe < 0 || ye >= e.H || xe >= e.L) continue;
                                float* a = ev + (ye * e.L + xe) * c; int k = 0;
                                if (premier) { for (; k + lot <= c; k += lot) *(V*)(r + k) = *(V*)(a + k); for (; k < c; k++) r[k] = a[k]; premier = false; continue; }
                                for (; k + lot <= c; k += lot) *(V*)(r + k) = Vector.Max(*(V*)(r + k), *(V*)(a + k)); for (; k < c; k++) if (a[k] > r[k]) r[k] = a[k];
                            }
                    }
        }
        private static void Borde(Operation o, Tenseur e, Tenseur s)
        {
            Array.Clear(s.V, 0, s.V.Length);
            for (int y = 0; y < e.H; y++) for (int x = 0; x < e.L; x++) Array.Copy(e.V, (y * e.L + x) * e.C, s.V, ((y + o.A[0]) * s.L + x + o.A[2]) * s.C + o.A[4], e.C);
        }
        private void Colle(Operation o, Tenseur s) { int i = 0; foreach (var k in o.E) { Array.Copy(_t[k].V, 0, s.V, i, _t[k].V.Length); i += _t[k].V.Length; } }
    }
}

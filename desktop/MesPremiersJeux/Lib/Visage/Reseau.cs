using System;
using System.Collections.Generic;
using System.IO;
using System.Numerics;

namespace MesPremiersJeux.Lib.Visage
{
    /// <summary>
    /// Un petit réseau de neurones, calculé ici même, sans aucune bibliothèque : juste les dix opérations dont se servent les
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
        private sealed class Operation { public Genre G; public int[] A = new int[6]; public int[] E; public int S; public float[] Poids, Biais, Somme; }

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

        /// <summary>Range les poids pour que le calcul aille vite : pour chaque case du filtre et chaque canal d'entrée, les canaux de sortie à la suite.</summary>
        private void Prepare(Operation o)
        {
            var w = _t[o.E[1]]; var b = _t[o.E[2]].V; int cs = _t[o.S].C, large = Rond(cs);
            o.Biais = new float[large]; Array.Copy(b, o.Biais, cs); o.Somme = new float[large];
            if (o.G == Genre.Conv)
            {
                int kh = w.Dim[1], kl = w.Dim[2], ce = w.Dim[3];
                o.Poids = new float[kh * kl * ce * large];
                for (int s = 0; s < cs; s++) for (int k = 0; k < kh * kl; k++) for (int c = 0; c < ce; c++) o.Poids[(k * ce + c) * large + s] = w.V[(s * kh * kl + k) * ce + c];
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

        private void Conv(Operation o, Tenseur e, Tenseur s)
        {
            var w = _t[o.E[1]]; int kh = w.Dim[1], kl = w.Dim[2], ce = e.C, cs = s.C, large = Rond(cs), pl = o.A[0], ph = o.A[1];
            int mh = Marge(o.A[2] == 1, e.H, s.H, ph, kh), ml = Marge(o.A[2] == 1, e.L, s.L, pl, kl);
            float[] ev = e.V, sv = s.V, p = o.Poids, somme = o.Somme; bool relu = o.A[3] == 1;
            for (int y = 0; y < s.H; y++)
                for (int x = 0; x < s.L; x++)
                {
                    Array.Copy(o.Biais, somme, large);
                    for (int ky = 0; ky < kh; ky++)
                    {
                        int ye = y * ph - mh + ky; if (ye < 0 || ye >= e.H) continue;
                        for (int kx = 0; kx < kl; kx++)
                        {
                            int xe = x * pl - ml + kx; if (xe < 0 || xe >= e.L) continue;
                            int ie = (ye * e.L + xe) * ce, ip = (ky * kl + kx) * ce * large, c = 0;
                            // quatre canaux d'entrée à la fois : moins d'allers et retours avec la mémoire
                            for (; c + 4 <= ce; c += 4, ip += 4 * large)
                            {
                                var a0 = new Vector<float>(ev[ie + c]); var a1 = new Vector<float>(ev[ie + c + 1]); var a2 = new Vector<float>(ev[ie + c + 2]); var a3 = new Vector<float>(ev[ie + c + 3]);
                                int i1 = ip + large, i2 = i1 + large, i3 = i2 + large;
                                for (int k = 0; k < large; k += Lot)
                                    (new Vector<float>(somme, k) + a0 * new Vector<float>(p, ip + k) + a1 * new Vector<float>(p, i1 + k) + a2 * new Vector<float>(p, i2 + k) + a3 * new Vector<float>(p, i3 + k)).CopyTo(somme, k);
                            }
                            for (; c < ce; c++, ip += large)
                            {
                                var a = new Vector<float>(ev[ie + c]);
                                for (int k = 0; k < large; k += Lot) (new Vector<float>(somme, k) + a * new Vector<float>(p, ip + k)).CopyTo(somme, k);
                            }
                        }
                    }
                    int os = (y * s.L + x) * cs;
                    if (relu) for (int k = 0; k < cs; k++) sv[os + k] = Math.Max(0, somme[k]); else Array.Copy(somme, 0, sv, os, cs);
                }
        }

        private void Canal(Operation o, Tenseur e, Tenseur s)
        {
            var w = _t[o.E[1]]; int kh = w.Dim[1], kl = w.Dim[2], cs = s.C, large = Rond(cs), entiers = cs / Lot * Lot, pl = o.A[0], ph = o.A[1];
            int mh = Marge(o.A[2] == 1, e.H, s.H, ph, kh), ml = Marge(o.A[2] == 1, e.L, s.L, pl, kl);
            float[] ev = e.V, sv = s.V, p = o.Poids, somme = o.Somme; bool relu = o.A[3] == 1;
            for (int y = 0; y < s.H; y++)
                for (int x = 0; x < s.L; x++)
                {
                    Array.Copy(o.Biais, somme, large);
                    for (int ky = 0; ky < kh; ky++)
                    {
                        int ye = y * ph - mh + ky; if (ye < 0 || ye >= e.H) continue;
                        for (int kx = 0; kx < kl; kx++)
                        {
                            int xe = x * pl - ml + kx; if (xe < 0 || xe >= e.L) continue;
                            int ie = (ye * e.L + xe) * cs, ip = (ky * kl + kx) * large, k = 0;
                            for (; k < entiers; k += Lot) (new Vector<float>(somme, k) + new Vector<float>(ev, ie + k) * new Vector<float>(p, ip + k)).CopyTo(somme, k);
                            for (; k < cs; k++) somme[k] += ev[ie + k] * p[ip + k];
                        }
                    }
                    int os = (y * s.L + x) * cs;
                    if (relu) for (int k = 0; k < cs; k++) sv[os + k] = Math.Max(0, somme[k]); else Array.Copy(somme, 0, sv, os, cs);
                }
        }

        private static void PRelu(Tenseur e, float[] alpha, Tenseur s)
        {
            int c = e.C, entiers = c / Lot * Lot; float[] ev = e.V, sv = s.V; var zero = Vector<float>.Zero;
            for (int i = 0; i < ev.Length; i += c)
            {
                int k = 0;
                for (; k < entiers; k += Lot) { var v = new Vector<float>(ev, i + k); (Vector.Max(v, zero) + new Vector<float>(alpha, k) * Vector.Min(v, zero)).CopyTo(sv, i + k); }
                for (; k < c; k++) { float v = ev[i + k]; sv[i + k] = v > 0 ? v : v * alpha[k]; }
            }
        }
        private static void Relu(float[] e, float[] s) { for (int i = 0; i < s.Length; i++) s[i] = e[i] > 0 ? e[i] : 0; }
        private static void Ajoute(float[] a, float[] b, float[] s, bool relu)
        {
            int i = 0, entiers = s.Length / Lot * Lot;
            for (; i < entiers; i += Lot) (new Vector<float>(a, i) + new Vector<float>(b, i)).CopyTo(s, i);
            for (; i < s.Length; i++) s[i] = a[i] + b[i];
            if (relu) Relu(s, s);
        }
        private static void Maximum(Operation o, Tenseur e, Tenseur s)
        {
            int kl = o.A[4], kh = o.A[5], c = s.C, mh = Marge(o.A[2] == 1, e.H, s.H, o.A[1], kh), ml = Marge(o.A[2] == 1, e.L, s.L, o.A[0], kl);
            for (int y = 0; y < s.H; y++)
                for (int x = 0; x < s.L; x++)
                {
                    int os = (y * s.L + x) * c; for (int k = 0; k < c; k++) s.V[os + k] = float.MinValue;
                    for (int ky = 0; ky < kh; ky++)
                        for (int kx = 0; kx < kl; kx++)
                        {
                            int ye = y * o.A[1] - mh + ky, xe = x * o.A[0] - ml + kx; if (ye < 0 || xe < 0 || ye >= e.H || xe >= e.L) continue;
                            int ie = (ye * e.L + xe) * c; for (int k = 0; k < c; k++) if (e.V[ie + k] > s.V[os + k]) s.V[os + k] = e.V[ie + k];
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

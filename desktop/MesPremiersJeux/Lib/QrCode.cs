using System;
using System.Text;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 🔳 LE QR CODE : la tablette affiche un QR code que le téléphone d'un
    /// parent scanne pour se relier à la famille. Encodeur complet, sans
    /// dépendance : mode octets (UTF-8), versions 1 à 40, niveaux L/M/Q/H,
    /// blocs Reed–Solomon entrelacés, les 8 masques départagés par les
    /// pénalités de la norme. Ne dessine rien : rend la grille des modules
    /// [ligne, colonne] (true = noir, SANS la marge blanche), l'appli la peint.
    /// </summary>
    // Structure reprise du générateur QR de Project Nayuki (licence MIT).
    public static class QrCode
    {
        /// <summary>
        /// Encode le texte (UTF-8) dans la plus petite version qui le contient
        /// au niveau de correction demandé ('L', 'M', 'Q' ou 'H').
        /// ArgumentException si le texte est trop long.
        /// </summary>
        public static bool[,] Encode(string text, char ecc = 'M')
        {
            if (text == null) throw new ArgumentNullException(nameof(text));
            int e = EccIndex(ecc);
            byte[] data = Encoding.UTF8.GetBytes(text);

            // La plus petite version où tiennent : mode (4 bits) + longueur + octets.
            int version = 0;
            for (int v = 1; v <= 40 && version == 0; v++)
                if (4 + CountBits(v) + data.Length * 8 <= NumDataCodewords(v, e) * 8) version = v;
            if (version == 0)
                throw new ArgumentException("Texte trop long pour un QR code (" + data.Length + " octets, niveau " + char.ToUpperInvariant(ecc) + ").", nameof(text));

            // Le train de bits : mode octets, longueur, données, fin, bourrage.
            int capBytes = NumDataCodewords(version, e);
            var cw = new byte[capBytes];
            int bitLen = 0;
            void Put(int val, int n)
            {
                for (int i = n - 1; i >= 0; i--, bitLen++)
                    if (((val >> i) & 1) != 0) cw[bitLen >> 3] |= (byte)(0x80 >> (bitLen & 7));
            }
            Put(0x4, 4);
            Put(data.Length, CountBits(version));
            foreach (byte b in data) Put(b, 8);
            bitLen += Math.Min(4, capBytes * 8 - bitLen);   // terminateur
            bitLen = (bitLen + 7) & ~7;                     // jusqu'à l'octet
            for (int i = bitLen >> 3, k = 0; i < capBytes; i++, k++) cw[i] = (byte)(k % 2 == 0 ? 0xEC : 0x11);

            byte[] all = AddEccAndInterleave(cw, version, e);

            // La grille : motifs fixes, données, puis le meilleur des 8 masques.
            int size = version * 4 + 17;
            var m = new bool[size, size];
            var fn = new bool[size, size];
            DrawFunctionPatterns(m, fn, version, e);
            DrawCodewords(m, fn, all);

            int best = 0, minPenalty = int.MaxValue;
            for (int k = 0; k < 8; k++)
            {
                ApplyMask(m, fn, k);
                DrawFormatBits(m, fn, e, k);
                int p = Penalty(m);
                if (p < minPenalty) { best = k; minPenalty = p; }
                ApplyMask(m, fn, k);   // XOR : on défait
            }
            ApplyMask(m, fn, best);
            DrawFormatBits(m, fn, e, best);
            return m;
        }

        // ---------- Tables de la norme (indice 0 inutilisé) : L, M, Q, H ----------

        private static readonly int[,] EccCodewordsPerBlock =
        {
            { -1,  7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30 },
            { -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28 },
            { -1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30 },
            { -1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30 },
        };

        private static readonly int[,] NumEccBlocks =
        {
            { -1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25 },
            { -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49 },
            { -1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68 },
            { -1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81 },
        };

        // Bits de format du niveau (L=01, M=00, Q=11, H=10).
        private static readonly int[] EccFormatBits = { 1, 0, 3, 2 };

        private static int EccIndex(char ecc)
        {
            switch (char.ToUpperInvariant(ecc))
            {
                case 'L': return 0;
                case 'M': return 1;
                case 'Q': return 2;
                case 'H': return 3;
                default: throw new ArgumentException("Niveau de correction inconnu : " + ecc + " (L, M, Q ou H).", nameof(ecc));
            }
        }

        // Longueur du champ « nombre d'octets » en mode octets.
        private static int CountBits(int version) => version <= 9 ? 8 : 16;

        // Modules disponibles pour les données (+ correction) une fois les motifs fixes posés.
        private static int NumRawDataModules(int ver)
        {
            int result = (16 * ver + 128) * ver + 64;
            if (ver >= 2)
            {
                int numAlign = ver / 7 + 2;
                result -= (25 * numAlign - 10) * numAlign - 55;
                if (ver >= 7) result -= 36;
            }
            return result;
        }

        private static int NumDataCodewords(int ver, int e) =>
            NumRawDataModules(ver) / 8 - EccCodewordsPerBlock[e, ver] * NumEccBlocks[e, ver];

        // ---------- Reed–Solomon : blocs, correction, entrelacement ----------

        private static byte[] AddEccAndInterleave(byte[] data, int ver, int e)
        {
            int numBlocks = NumEccBlocks[e, ver];
            int blockEccLen = EccCodewordsPerBlock[e, ver];
            int rawCodewords = NumRawDataModules(ver) / 8;
            int numShortBlocks = numBlocks - rawCodewords % numBlocks;
            int shortBlockLen = rawCodewords / numBlocks;

            // Découpe en blocs (les derniers ont un octet de plus), correction de chacun.
            var blocks = new byte[numBlocks][];
            byte[] div = RsDivisor(blockEccLen);
            for (int i = 0, k = 0; i < numBlocks; i++)
            {
                int datLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
                var block = new byte[shortBlockLen + 1];
                Array.Copy(data, k, block, 0, datLen);
                byte[] ecc = RsRemainder(data, k, datLen, div);
                k += datLen;
                Array.Copy(ecc, 0, block, block.Length - blockEccLen, blockEccLen);
                blocks[i] = block;
            }

            // Entrelacement colonne par colonne (en sautant le trou des blocs courts).
            var result = new byte[rawCodewords];
            for (int i = 0, k = 0; i < shortBlockLen + 1; i++)
                for (int j = 0; j < numBlocks; j++)
                    if (i != shortBlockLen - blockEccLen || j >= numShortBlocks)
                        result[k++] = blocks[j][i];
            return result;
        }

        // Polynôme générateur de degré « degree » (coefficients, plus haut degré d'abord, sans le 1 de tête).
        private static byte[] RsDivisor(int degree)
        {
            var result = new byte[degree];
            result[degree - 1] = 1;
            int root = 1;
            for (int i = 0; i < degree; i++)
            {
                for (int j = 0; j < degree; j++)
                {
                    result[j] = (byte)RsMultiply(result[j], root);
                    if (j + 1 < degree) result[j] ^= result[j + 1];
                }
                root = RsMultiply(root, 0x02);
            }
            return result;
        }

        private static byte[] RsRemainder(byte[] data, int offset, int len, byte[] div)
        {
            var result = new byte[div.Length];
            for (int n = 0; n < len; n++)
            {
                int factor = data[offset + n] ^ result[0];
                Array.Copy(result, 1, result, 0, result.Length - 1);
                result[result.Length - 1] = 0;
                for (int i = 0; i < result.Length; i++) result[i] ^= (byte)RsMultiply(div[i], factor);
            }
            return result;
        }

        // Produit dans GF(2^8) modulo x^8 + x^4 + x^3 + x^2 + 1.
        private static int RsMultiply(int x, int y)
        {
            int z = 0;
            for (int i = 7; i >= 0; i--)
            {
                z = (z << 1) ^ ((z >> 7) * 0x11D);
                z ^= ((y >> i) & 1) * x;
            }
            return z;
        }

        // ---------- Motifs fixes ----------

        private static void Set(bool[,] m, bool[,] fn, int x, int y, bool dark) { m[y, x] = dark; fn[y, x] = true; }

        private static void DrawFunctionPatterns(bool[,] m, bool[,] fn, int ver, int e)
        {
            int size = m.GetLength(0);
            // Lignes de synchronisation.
            for (int i = 0; i < size; i++) { Set(m, fn, 6, i, i % 2 == 0); Set(m, fn, i, 6, i % 2 == 0); }
            // Les trois carrés de repérage (avec leur bordure blanche).
            DrawFinder(m, fn, 3, 3);
            DrawFinder(m, fn, size - 4, 3);
            DrawFinder(m, fn, 3, size - 4);
            // Les motifs d'alignement (sauf aux coins des carrés de repérage).
            int[] pos = AlignmentPositions(ver);
            int n = pos.Length;
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                    if (!(i == 0 && j == 0 || i == 0 && j == n - 1 || i == n - 1 && j == 0))
                        for (int dy = -2; dy <= 2; dy++)
                            for (int dx = -2; dx <= 2; dx++)
                                Set(m, fn, pos[i] + dx, pos[j] + dy, Math.Max(Math.Abs(dx), Math.Abs(dy)) != 1);
            // Réserve la place du format (provisoire) et pose la version.
            DrawFormatBits(m, fn, e, 0);
            DrawVersion(m, fn, ver);
        }

        private static void DrawFinder(bool[,] m, bool[,] fn, int x, int y)
        {
            int size = m.GetLength(0);
            for (int dy = -4; dy <= 4; dy++)
                for (int dx = -4; dx <= 4; dx++)
                {
                    int d = Math.Max(Math.Abs(dx), Math.Abs(dy));
                    int xx = x + dx, yy = y + dy;
                    if (xx >= 0 && xx < size && yy >= 0 && yy < size) Set(m, fn, xx, yy, d != 2 && d != 4);
                }
        }

        private static int[] AlignmentPositions(int ver)
        {
            if (ver == 1) return new int[0];
            int numAlign = ver / 7 + 2;
            int step = (ver * 8 + numAlign * 3 + 5) / (numAlign * 4 - 4) * 2;
            var result = new int[numAlign];
            result[0] = 6;
            for (int i = numAlign - 1, p = ver * 4 + 17 - 7; i >= 1; i--, p -= step) result[i] = p;
            return result;
        }

        // Format : niveau + masque, BCH(15,5), en deux copies.
        private static void DrawFormatBits(bool[,] m, bool[,] fn, int e, int mask)
        {
            int size = m.GetLength(0);
            int data = EccFormatBits[e] << 3 | mask;
            int rem = data;
            for (int i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
            int bits = (data << 10 | rem) ^ 0x5412;

            for (int i = 0; i <= 5; i++) Set(m, fn, 8, i, Bit(bits, i));
            Set(m, fn, 8, 7, Bit(bits, 6));
            Set(m, fn, 8, 8, Bit(bits, 7));
            Set(m, fn, 7, 8, Bit(bits, 8));
            for (int i = 9; i < 15; i++) Set(m, fn, 14 - i, 8, Bit(bits, i));

            for (int i = 0; i < 8; i++) Set(m, fn, size - 1 - i, 8, Bit(bits, i));
            for (int i = 8; i < 15; i++) Set(m, fn, 8, size - 15 + i, Bit(bits, i));
            Set(m, fn, 8, size - 8, true);   // le module toujours noir
        }

        // Version (à partir de 7) : BCH(18,6), en deux blocs 6×3.
        private static void DrawVersion(bool[,] m, bool[,] fn, int ver)
        {
            if (ver < 7) return;
            int size = m.GetLength(0);
            int rem = ver;
            for (int i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1F25);
            int bits = ver << 12 | rem;
            for (int i = 0; i < 18; i++)
            {
                bool b = Bit(bits, i);
                int a = size - 11 + i % 3, c = i / 3;
                Set(m, fn, a, c, b);
                Set(m, fn, c, a, b);
            }
        }

        private static bool Bit(int x, int i) => ((x >> i) & 1) != 0;

        // ---------- Données, masques, pénalités ----------

        // Pose les octets en zigzag, par colonnes de deux, de bas en haut puis de haut en bas.
        private static void DrawCodewords(bool[,] m, bool[,] fn, byte[] data)
        {
            int size = m.GetLength(0);
            int i = 0, total = data.Length * 8;
            for (int right = size - 1; right >= 1; right -= 2)
            {
                if (right == 6) right = 5;   // on saute la colonne de synchronisation
                bool upward = ((right + 1) & 2) == 0;
                for (int vert = 0; vert < size; vert++)
                    for (int j = 0; j < 2; j++)
                    {
                        int x = right - j;
                        int y = upward ? size - 1 - vert : vert;
                        if (!fn[y, x] && i < total)
                        {
                            m[y, x] = ((data[i >> 3] >> (7 - (i & 7))) & 1) != 0;
                            i++;
                        }
                    }
            }
        }

        private static void ApplyMask(bool[,] m, bool[,] fn, int mask)
        {
            int size = m.GetLength(0);
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    if (fn[y, x]) continue;
                    bool inv;
                    switch (mask)
                    {
                        case 0: inv = (x + y) % 2 == 0; break;
                        case 1: inv = y % 2 == 0; break;
                        case 2: inv = x % 3 == 0; break;
                        case 3: inv = (x + y) % 3 == 0; break;
                        case 4: inv = (x / 3 + y / 2) % 2 == 0; break;
                        case 5: inv = x * y % 2 + x * y % 3 == 0; break;
                        case 6: inv = (x * y % 2 + x * y % 3) % 2 == 0; break;
                        default: inv = ((x + y) % 2 + x * y % 3) % 2 == 0; break;
                    }
                    if (inv) m[y, x] = !m[y, x];
                }
        }

        // Pénalité de la norme : longues suites, carrés 2×2, faux repères, équilibre noir/blanc.
        private static int Penalty(bool[,] m)
        {
            int size = m.GetLength(0);
            int result = 0;
            var hist = new int[7];

            // Lignes (pass 0) puis colonnes (pass 1).
            for (int pass = 0; pass < 2; pass++)
                for (int a = 0; a < size; a++)
                {
                    bool runColor = false;
                    int run = 0;
                    Array.Clear(hist, 0, 7);
                    for (int b = 0; b < size; b++)
                    {
                        bool c = pass == 0 ? m[a, b] : m[b, a];
                        if (c == runColor)
                        {
                            run++;
                            if (run == 5) result += 3;
                            else if (run > 5) result++;
                        }
                        else
                        {
                            AddHistory(run, hist, size);
                            if (!runColor) result += CountFinderLike(hist) * 40;
                            runColor = c;
                            run = 1;
                        }
                    }
                    // Fin de ligne : la marge blanche prolonge la dernière suite.
                    if (runColor) { AddHistory(run, hist, size); run = 0; }
                    AddHistory(run + size, hist, size);
                    result += CountFinderLike(hist) * 40;
                }

            // Carrés 2×2 d'une même couleur.
            for (int y = 0; y < size - 1; y++)
                for (int x = 0; x < size - 1; x++)
                {
                    bool c = m[y, x];
                    if (c == m[y, x + 1] && c == m[y + 1, x] && c == m[y + 1, x + 1]) result += 3;
                }

            // Équilibre : 10 points par tranche de 5 % d'écart à 50 %.
            int dark = 0;
            foreach (bool c in m) if (c) dark++;
            int total = size * size;
            int k = (Math.Abs(dark * 20 - total * 10) + total - 1) / total - 1;
            result += k * 10;
            return result;
        }

        private static void AddHistory(int run, int[] hist, int size)
        {
            if (hist[0] == 0) run += size;   // la marge blanche avant la première suite
            Array.Copy(hist, 0, hist, 1, hist.Length - 1);
            hist[0] = run;
        }

        // Motif 1:1:3:1:1 entouré de blanc (4 de large d'un côté au moins).
        private static int CountFinderLike(int[] h)
        {
            int n = h[1];
            bool core = n > 0 && h[2] == n && h[3] == n * 3 && h[4] == n && h[5] == n;
            return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0)
                 + (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0);
        }
    }
}

using System;
using System.Collections.Generic;
using System.Linq;

namespace MesPremiersJeux.Lib.Capteurs
{
    /// <summary>Ce qu'un capteur annonce dans une trame : la pile, la température, la position.</summary>
    public sealed class Mesure
    {
        public bool AAcceleration;
        public int X, Y, Z;             // l'accélération sur les trois axes ; au repos, la longueur du vecteur vaut 1 g
        public int? PileMv;
        public double? Temperature;
        public int? Alarme;
    }

    /// <summary>
    /// 📡 LES TRAMES DES CAPTEURS KKM (le K21 à glisser dans le doudou). Le capteur ne se connecte pas : il CRIE quelques
    /// octets en Bluetooth, plusieurs fois par seconde ou par minute selon son réglage, et la tablette écoute. Deux formes,
    /// relevées dans la bibliothèque officielle du fabricant (kbeaconlib2 1.3.5, licence Apache 2.0) :
    ///  · l'ancienne, dans les données du service 0xFEAA : 0x21, un masque de deux octets, puis les valeurs dans l'ordre du masque ;
    ///  · la nouvelle, dans les données du fabricant 0x0A53 : 0x24, le modèle, la pile, la puce, puis des blocs « longueur, sorte, valeur ».
    /// Les trames chiffrées (0x06, 0x07) ne sont pas lues : il faut laisser le chiffrement éteint dans l'application du fabricant.
    /// </summary>
    public static class TrameKkm
    {
        public const ushort Service = 0xFEAA, Fabricant = 0x0A53;

        private static int Mot(byte[] d, int i) => (d[i] << 8) | d[i + 1];
        private static int Signe(byte[] d, int i) => (short)((d[i] << 8) | d[i + 1]);

        /// <summary>Les données du service 0xFEAA (sans les deux octets de l'identifiant). null si ce n'est pas une trame de capteur.</summary>
        public static Mesure LireService(byte[] d)
        {
            if (d == null || d.Length < 3 || d[0] != 0x21) return null;
            int masque = Mot(d, 1), i = 3;
            var m = new Mesure();
            bool Reste(int n) => i + n <= d.Length;
            if ((masque & 0x01) != 0) { if (!Reste(2)) return null; m.PileMv = Mot(d, i); i += 2; }
            if ((masque & 0x02) != 0) { if (!Reste(2)) return null; m.Temperature = Signe(d, i) / 256.0; i += 2; }  // un octet entier, un octet de fraction
            if ((masque & 0x04) != 0) { if (!Reste(2)) return null; i += 2; }                                       // l'humidité : pas sur le K21
            if ((masque & 0x08) != 0) { if (!Reste(6)) return null; Position(m, d, i); i += 6; }
            if ((masque & 0x10) != 0) { if (!Reste(1)) return null; m.Alarme = d[i]; }
            return m;
        }

        /// <summary>Les données du fabricant 0x0A53 (sans les deux octets de l'identifiant). null si ce n'est pas une trame de capteur.</summary>
        public static Mesure LireFabricant(byte[] d)
        {
            if (d == null || d.Length < 5 || d[0] != 0x24) return null;
            var m = new Mesure { PileMv = Mot(d, 2), Temperature = (sbyte)d[4] };
            for (int i = 5; i + 3 <= d.Length;)
            {
                int n = d[i] - 1, sorte = d[i + 1];
                i += 2;
                if (n < 0 || i + n > d.Length) break;
                if (sorte == 0x2 && n >= 2) m.Temperature = Signe(d, i) / 10.0;
                else if (sorte == 0x4 && n >= 6) Position(m, d, i);
                else if (sorte == 0x5 && n >= 1) m.Alarme = d[i];
                i += n;
            }
            return m;
        }

        private static void Position(Mesure m, byte[] d, int i) { m.AAcceleration = true; m.X = Signe(d, i); m.Y = Signe(d, i + 2); m.Z = Signe(d, i + 4); }
    }

    public enum Geste { Aucun, Bouge, Secoue, Tombe, Calme, Berce }

    /// <summary>
    /// 🧸 CE QUI ARRIVE AU DOUDOU, d'après la suite des mesures : il bouge, on le secoue, il tombe, il se repose. Sans
    /// horloge ni Bluetooth ici : on lui donne des mesures datées (en secondes), il rend des gestes. Il se vérifie donc
    /// sans capteur. Une chute se reconnaît à un choc ou à un instant sans poids, SUIVI du repos : un doudou qu'on
    /// balance n'est pas tombé. À une mesure par seconde, un choc peut passer entre deux mesures ; à dix, presque jamais.
    /// </summary>
    public sealed class DoudouMoteur
    {
        private const double SeuilBouge = 0.12, SeuilSecoue = 0.8, SeuilRepos = 0.08, Choc = 2.2, SansPoids = 0.4;
        private const double SecondesCalme = 8, SecondesRepos = 1.2, ApresChoc = 5;

        private readonly Queue<double> _secousses = new Queue<double>();
        private readonly List<double> _normesAuRepos = new List<double>();
        private double _g = 1000, _t = -1, _x, _y, _z, _dernierMouvement = -1000, _choc = -1000, _reposDepuis = -1, _derniereTrame = -1000, _secoueDit = -1000, _secoueVu = -1000;

        private readonly Queue<double[]> _balance = new Queue<double[]>();   // les six dernières secondes : date, direction du haut, longueur
        private double _berceDit = -1000;
        /// <summary>Ce que le capteur mesure quand il ne sent que la pesanteur.</summary>
        public double G => _g;

        public bool EnMouvement { get; private set; }
        /// <summary>La force du dernier mouvement (0 au repos, 1 : un g de différence), pour l'afficher.</summary>
        public double Force { get; private set; }

        public Geste Lire(Mesure m, double t)
        {
            double silence = t - _derniereTrame;
            _derniereTrame = t;
            if (!m.AAcceleration)
            {
                // Réglé pour ne crier que quand il bouge, le capteur ne donne plus sa position : c'est le cri qui parle.
                Force = 0.3;
                bool nouveau = silence > SecondesCalme || !EnMouvement;
                _dernierMouvement = t; EnMouvement = true;
                return nouveau ? Geste.Bouge : Geste.Aucun;
            }
            double norme = Math.Sqrt((double)m.X * m.X + (double)m.Y * m.Y + (double)m.Z * m.Z);
            if (_t < 0 || silence > 60) { Poser(m, t); return Geste.Aucun; }
            double dx = m.X - _x, dy = m.Y - _y, dz = m.Z - _z, ecart = Math.Sqrt(dx * dx + dy * dy + dz * dz) / _g;
            Poser(m, t);
            Force = ecart;

            double repos = Math.Max(SeuilRepos, 2.5 / _g); // un capteur grossier saute d'un cran sans bouger
            if (ecart < repos) { if (_reposDepuis < 0) _reposDepuis = t; Etalonner(norme); } else _reposDepuis = -1;
            if (norme > Choc * _g || norme < SansPoids * _g) _choc = t;

            // tombé : un choc (ou un instant sans poids), puis plus rien
            if (_choc > -999 && _reposDepuis >= _choc && t - _reposDepuis >= SecondesRepos)
            {
                bool recent = _reposDepuis - _choc <= ApresChoc, joue = _choc - _secoueVu < 1;
                _choc = -1000;
                if (recent && !joue) { _dernierMouvement = t; EnMouvement = true; return Geste.Tombe; }
            }
            if (t - _choc > ApresChoc + SecondesRepos) _choc = -1000;

            if (ecart > SeuilSecoue) _secousses.Enqueue(t);
            while (_secousses.Count > 0 && t - _secousses.Peek() > 3) _secousses.Dequeue();
            // secoué : de grands écarts qui DURENT (une chute en donne aussi, mais pendant une seconde seulement)
            if (_secousses.Count >= 5 && t - _secousses.Peek() >= 1.5 && ecart > SeuilSecoue)
            {
                _secoueVu = t; _dernierMouvement = t; EnMouvement = true;
                if (t - _secoueDit > 6) { _secoueDit = t; return Geste.Secoue; }
            }

            if (Bercement(m, norme, t))
            {
                _dernierMouvement = t;
                if (t - _berceDit > 20) { _berceDit = t; EnMouvement = true; return Geste.Berce; }
                return Geste.Aucun;
            }

            if (ecart > Math.Max(SeuilBouge, 1.5 * repos))
            {
                bool nouveau = !EnMouvement;
                _dernierMouvement = t; EnMouvement = true;
                return nouveau ? Geste.Bouge : Geste.Aucun;
            }
            return Passe(t);
        }

        /// <summary>
        /// Bercé : il penche d'un côté, puis de l'autre, lentement, plusieurs fois. Porté en marchant, il est aussi soulevé à
        /// chaque pas (la longueur du vecteur change) : ce n'est pas la même chose. Ne dépend pas de la cadence du capteur.
        /// </summary>
        private bool Bercement(Mesure m, double norme, double t)
        {
            if (norme < 1) return false;
            _balance.Enqueue(new[] { t, m.X / norme, m.Y / norme, m.Z / norme, norme / _g });
            while (_balance.Count > 0 && t - _balance.Peek()[0] > 6.5) _balance.Dequeue();
            if (_balance.Count < 12 || t - _balance.Peek()[0] < 5.8) return false;
            var l = _balance.ToArray();
            if (l.Any(v => Math.Abs(v[4] - 1) > 0.22)) return false;
            double x = l.Average(v => v[1]), y = l.Average(v => v[2]), z = l.Average(v => v[3]), ampl = 0; var axe = new double[3];
            foreach (var v in l) { double a = v[1] - x, b = v[2] - y, c = v[3] - z, n = Math.Sqrt(a * a + b * b + c * c); if (n > ampl) { ampl = n; axe = new[] { a / n, b / n, c / n }; } }
            if (ampl < 0.05 || ampl > 0.6) return false;
            int cote = 0, retours = 0;
            foreach (var v in l) { double s = (v[1] - x) * axe[0] + (v[2] - y) * axe[1] + (v[3] - z) * axe[2]; int c = s > 0.35 * ampl ? 1 : s < -0.35 * ampl ? -1 : 0; if (c != 0 && c != cote) { if (cote != 0) retours++; cote = c; } }
            return retours >= 3;
        }

        /// <summary>Le temps passe, avec ou sans trame : le doudou finit par se reposer.</summary>
        public Geste Passe(double t)
        {
            if (!EnMouvement || t - _dernierMouvement < SecondesCalme) return Geste.Aucun;
            EnMouvement = false; Force = 0;
            return Geste.Calme;
        }

        private void Poser(Mesure m, double t) { _t = t; _x = m.X; _y = m.Y; _z = m.Z; }

        /// <summary>Au repos, le capteur ne sent que la pesanteur : ce qu'il mesure alors vaut 1 g, quelle que soit son unité.</summary>
        private void Etalonner(double norme)
        {
            if (norme < 1) return;
            _normesAuRepos.Add(norme);
            if (_normesAuRepos.Count < 5) return;
            if (_normesAuRepos.Count > 25) _normesAuRepos.RemoveAt(0);
            _g = _normesAuRepos.OrderBy(v => v).ElementAt(_normesAuRepos.Count / 2);
        }
    }
}

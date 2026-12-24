using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Windows.Threading;
using Windows.Devices.Bluetooth.Advertisement;
using Windows.Storage.Streams;

namespace MesPremiersJeux.Lib.Capteurs
{
    /// <summary>
    /// 🧸 LE DOUDOU CONNECTÉ : écoute en Bluetooth le petit capteur glissé dans une peluche (K21 de KKM, ou un autre
    /// capteur KKM à accéléromètre), et prévient l'application quand il bouge, qu'on le secoue ou qu'il tombe. Rien n'est
    /// appairé et rien ne sort de la tablette. Éteint tant que la famille n'a pas choisi son capteur.
    /// À savoir pour la version du Microsoft Store : il faudra y déclarer l'accès « bluetooth » (AppxManifest).
    /// </summary>
    public static class Doudou
    {
        public sealed class Vu { public string Adresse; public int Force; public DateTime Quand; public Mesure Derniere; }

        /// <summary>Un geste du doudou choisi, sur le fil de l'interface.</summary>
        public static event Action<Geste> Arrive;

        /// <summary>Ce que sent le capteur choisi, à chaque trame, en g sur ses trois axes (fil de l'interface).</summary>
        public static event Action<double, double, double> Sent;

        private static readonly object _verrou = new object();
        private static readonly Dictionary<string, Vu> _vus = new Dictionary<string, Vu>();
        private static readonly Stopwatch _montre = Stopwatch.StartNew();
        private static BluetoothLEAdvertisementWatcher _ecoute;
        private static DoudouMoteur _moteur = new DoudouMoteur();
        private static DispatcherTimer _temps;
        private static string _choisi = "";

        /// <summary>« ecoute », « bluetooth » (éteint ou absent), « arret ».</summary>
        public static string Etat { get; internal set; } = "arret";
        public static Geste DernierGeste { get; private set; }
        public static DateTime DernierGesteA { get; private set; }
        public static bool EnMouvement => _moteur.EnMouvement;
        public static double Force => _moteur.Force;

        /// <summary>Les capteurs entendus depuis une minute, le plus proche d'abord.</summary>
        public static List<Vu> Entendus()
        {
            lock (_verrou) return _vus.Values.Where(v => (DateTime.Now - v.Quand).TotalSeconds < 60).OrderByDescending(v => v.Force).ToList();
        }

        public static Vu Celui(string adresse) { lock (_verrou) return _vus.TryGetValue(adresse ?? "", out var v) ? v : null; }

        /// <summary>Écoute le capteur choisi (ou tous, pour en choisir un). À appeler depuis l'interface.</summary>
        public static void Demarrer(string adresse)
        {
            if (_choisi != (adresse ?? "")) { _choisi = adresse ?? ""; _moteur = new DoudouMoteur(); }
            if (_temps == null)
            {
                _temps = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
                _temps.Tick += (s, e) => Dire(_moteur.Passe(_montre.Elapsed.TotalSeconds));
            }
            _temps.Start();
            if (_ecoute != null) return;
            try
            {
                var w = new BluetoothLEAdvertisementWatcher { ScanningMode = BluetoothLEScanningMode.Active };
                var fil = Dispatcher.CurrentDispatcher;
                w.Received += (s, a) =>
                {
                    try
                    {
                        var m = Lire(a.Advertisement);
                        if (m == null) return;
                        string adr = a.BluetoothAddress.ToString("X12");
                        int force = a.RawSignalStrengthInDBm;
                        fil.BeginInvoke(new Action(() => Recevoir(adr, force, m)));
                    }
                    catch (Exception ex) { if (_pannes++ < 3) Log.Write("doudou", "Trame : " + ex.Message); }
                };
                w.Stopped += (s, a) => fil.BeginInvoke(new Action(() =>
                {
                    if (!ReferenceEquals(_ecoute, w)) return;
                    _ecoute = null;
                    Etat = "bluetooth";
                    Log.Write("doudou", "L'écoute s'est arrêtée : " + a.Error);
                }));
                _ecoute = w;
                Etat = "ecoute";
                w.Start();
            }
            catch (Exception ex) { _ecoute = null; Etat = "bluetooth"; Log.Write("doudou", "Bluetooth : " + ex.Message); }
        }
        private static int _pannes;

        public static void Arreter()
        {
            var w = _ecoute; _ecoute = null; Etat = "arret";
            _temps?.Stop();
            try { w?.Stop(); } catch { }
        }

        private static Mesure Lire(BluetoothLEAdvertisement a)
        {
            foreach (var f in a.ManufacturerData)
                if (f.CompanyId == TrameKkm.Fabricant) { var m = TrameKkm.LireFabricant(Octets(f.Data)); if (m != null) return m; }
            foreach (var s in a.DataSections)
            {
                if (s.DataType != 0x16) continue;               // données d'un service : son identifiant, puis les octets
                var d = Octets(s.Data);
                if (d.Length > 2 && (d[0] | (d[1] << 8)) == TrameKkm.Service) { var m = TrameKkm.LireService(d.Skip(2).ToArray()); if (m != null) return m; }
            }
            return null;
        }

        private static byte[] Octets(IBuffer b)
        {
            var d = new byte[b.Length];
            if (d.Length > 0) DataReader.FromBuffer(b).ReadBytes(d);
            return d;
        }

        /// <summary>Une trame d'un capteur (vraie, ou simulée par la vitrine).</summary>
        public static void Recevoir(string adresse, int force, Mesure m)
        {
            lock (_verrou) _vus[adresse] = new Vu { Adresse = adresse, Force = force, Quand = DateTime.Now, Derniere = m };
            if (_choisi == "" || adresse != _choisi) return;
            var g = _moteur.Lire(m, _montre.Elapsed.TotalSeconds);
            if (m.AAcceleration) try { Sent?.Invoke(m.X / _moteur.G, m.Y / _moteur.G, m.Z / _moteur.G); } catch (Exception ex) { if (_pannes++ < 3) Log.Write("doudou", ex.Message); }
            Dire(g);
        }

        private static void Dire(Geste g)
        {
            if (g == Geste.Aucun) return;
            DernierGeste = g; DernierGesteA = DateTime.Now;
            Log.Write("doudou", g.ToString());
            try { Arrive?.Invoke(g); } catch (Exception ex) { Log.Write("doudou", ex.Message); }
        }
    }
}

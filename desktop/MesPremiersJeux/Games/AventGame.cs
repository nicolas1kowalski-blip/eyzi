using System;
using System.Collections.Generic;
using System.IO;
using System.Windows.Controls;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// 🎄 « Le calendrier de l'Avent » — un village de Noël sous la neige, avec son marché, son manège et sa grande
    /// roue. Vingt-quatre cases y sont accrochées ; l'enfant regarde celle du jour, elle s'ouvre en grand dans une
    /// boule de verre, la surprise s'anime tant qu'il la regarde, puis elle prend sa place dans le village et y
    /// reste vivante. Les cases des jours passés peuvent toujours s'ouvrir ; celles des jours à venir attendent
    /// (un appui long d'un adulte les montre en avance, sans que ce soit retenu).
    ///
    /// Le jeu est dans AventMoteur.cs, ses dessins dans AventArt.cs (fabriqué par desktop/jeux-dessines) ;
    /// l'affichage, le regard, la voix et les bruits sont dans VecToile.cs. Les cases ouvertes sont retenues,
    /// une saison après l'autre, dans le dossier de l'application.
    /// </summary>
    public sealed class AventGame : UserControl
    {
        private readonly VecToile _toile;

        public AventGame(Action celebrate)
        {
            var moteur = new AventMoteur();
            moteur.Prepare(Jour(DateTime.Now), Ouvertes());
            _toile = new VecToile(this, moteur, celebrate, nameof(AventGame));
            moteur.Demande = s => { if (s.StartsWith("ouvre:") && int.TryParse(s.Substring(6), out int j)) Retient(j); };
        }

        /// <summary>Le calendrier se montre du 24 novembre au 6 janvier.</summary>
        public static bool EnSaison(DateTime d) => d.Month == 12 || (d.Month == 11 && d.Day >= 24) || (d.Month == 1 && d.Day <= 6);
        /// <summary>Le jour du calendrier : 0 avant le 1er décembre, puis 1 à 24 (24 jusqu'à la fin de la saison).</summary>
        private static int Jour(DateTime d) => d.Month == 12 ? Math.Min(24, d.Day) : d.Month == 1 ? 24 : 0;

        private static string Fichier
        {
            get
            {
                var d = DateTime.Now; int saison = d.Month == 1 ? d.Year - 1 : d.Year;
                return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux", "avent-" + saison + ".txt");
            }
        }

        private static List<int> Ouvertes()
        {
            var l = new List<int>();
            try { if (File.Exists(Fichier)) foreach (var v in File.ReadAllText(Fichier).Split(new[] { ',', ' ', '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries)) if (int.TryParse(v, out int j) && j >= 1 && j <= 24 && !l.Contains(j)) l.Add(j); }
            catch (Exception ex) { Log.Write("avent", "Lecture : " + ex.Message); }
            return l;
        }

        private static void Retient(int jour)
        {
            try
            {
                var l = Ouvertes(); if (l.Contains(jour)) return;
                l.Add(jour); l.Sort();
                Directory.CreateDirectory(Path.GetDirectoryName(Fichier));
                File.WriteAllText(Fichier, string.Join(",", l));
            }
            catch (Exception ex) { Log.Write("avent", "Écriture : " + ex.Message); }
        }
    }
}

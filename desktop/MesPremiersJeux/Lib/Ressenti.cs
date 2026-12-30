using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// « COMMENT JE ME SENS » : une échelle de 1 (je vais bien, vert) à 4 (ça ne va pas, rouge), choisie d'un regard, et la raison quand
    /// ça ne va pas. Les parents en voient la semaine dans Réglages → Suivi. Ces notes parlent de santé : elles restent sur cette
    /// tablette (%AppData%\MesPremiersJeux\ressenti.txt), ne partent ni dans le nuage, ni dans les statistiques, et s'effacent d'un bouton.
    /// </summary>
    public static class Ressenti
    {
        public sealed class Note { public DateTime Quand; public int Niveau; public string Raison = ""; }

        public static readonly string[] Titres = { "", "Je vais bien", "Moyen", "Pas très bien", "Ça ne va pas" };
        public static readonly string[] Phrases = { "", "Je vais bien !", "Ça va moyen.", "Je ne vais pas très bien.", "Ça ne va pas du tout !" };
        public static readonly string[] Moments = { "Matin", "Midi", "Après-midi", "Soir" };
        private static readonly Color[] Clairs = { Colors.White, Color.FromRgb(0x7B, 0xE3, 0x9A), Color.FromRgb(0xFF, 0xE2, 0x7A), Color.FromRgb(0xFF, 0xB8, 0x77), Color.FromRgb(0xFF, 0x9A, 0x92) };
        private static readonly Color[] Vifs = { Colors.White, Color.FromRgb(0x3F, 0xC2, 0x6C), Color.FromRgb(0xFF, 0xCB, 0x3A), Color.FromRgb(0xFF, 0x92, 0x40), Color.FromRgb(0xF2, 0x60, 0x5B) };

        /// <summary>La même couleur, très pâle : le fond d'une case de la semaine, sous le smiley.</summary>
        public static Brush Pale(int niveau) { var c = Clairs[niveau]; var b = new SolidColorBrush(Color.FromRgb((byte)(255 - (255 - c.R) * 0.42), (byte)(255 - (255 - c.G) * 0.42), (byte)(255 - (255 - c.B) * 0.42))); b.Freeze(); return b; }

        /// <summary>La couleur d'un niveau, du vert au rouge.</summary>
        public static Brush Couleur(int niveau) { var b = new LinearGradientBrush(Clairs[niveau], Vifs[niveau], 90); b.Freeze(); return b; }

        private static readonly BitmapImage[] _dessins = new BitmapImage[5];
        /// <summary>Le smiley de ce niveau : vert, jaune, orange ou rouge (Images\echelle, fabriqué par desktop/humeurs/fabrique-echelle.js).</summary>
        public static Image Dessin(int niveau, double hauteur)
        {
            try
            {
                if (_dessins[niveau] == null)
                {
                    var bi = new BitmapImage(); bi.BeginInit(); bi.CacheOption = BitmapCacheOption.OnLoad;
                    bi.UriSource = new Uri(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Images", "echelle", niveau + ".png")); bi.EndInit(); bi.Freeze(); _dessins[niveau] = bi;
                }
            }
            catch (Exception ex) { Log.Write("ressenti", "Dessin " + niveau + " : " + ex.Message); }
            var im = new Image { Source = _dessins[niveau], Height = hauteur, Stretch = Stretch.Uniform };
            RenderOptions.SetBitmapScalingMode(im, BitmapScalingMode.HighQuality);
            return im;
        }

        // ------------------------------------------------------------------ les notes
        private static string Fichier => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux", "ressenti.txt");
        private static List<Note> _notes;
        private const string Format = "yyyy-MM-dd HH:mm:ss";

        public static List<Note> Toutes()
        {
            if (_notes != null) return _notes;
            _notes = new List<Note>();
            try
            {
                if (File.Exists(Fichier))
                    foreach (var l in File.ReadAllLines(Fichier))
                    {
                        var p = l.Split(new[] { '|' }, 3);
                        if (p.Length < 2 || !DateTime.TryParseExact(p[0], Format, CultureInfo.InvariantCulture, DateTimeStyles.None, out var d) || !int.TryParse(p[1], out var n) || n < 1 || n > 4) continue;
                        _notes.Add(new Note { Quand = d, Niveau = n, Raison = p.Length > 2 ? p[2] : "" });
                    }
            }
            catch (Exception ex) { Log.Write("ressenti", "Lecture : " + ex.Message); }
            return _notes;
        }

        private static void Ecrire()
        {
            try
            {
                _notes.RemoveAll(n => n.Quand < DateTime.Today.AddYears(-1));      // un an, pas plus
                Directory.CreateDirectory(Path.GetDirectoryName(Fichier));
                File.WriteAllLines(Fichier, _notes.OrderBy(n => n.Quand).Select(n => n.Quand.ToString(Format, CultureInfo.InvariantCulture) + "|" + n.Niveau + "|" + (n.Raison ?? "").Replace("|", " ").Replace("\r", " ").Replace("\n", " ")));
            }
            catch (Exception ex) { Log.Write("ressenti", "Écriture : " + ex.Message); }
        }

        /// <summary>L'enfant a choisi une marche. S'il en choisit une autre dans la minute sans avoir dit pourquoi, c'est qu'il se corrige : la dernière compte.</summary>
        public static void Noter(int niveau) => Noter(niveau, DateTime.Now);
        public static void Noter(int niveau, DateTime quand, string raison = "")
        {
            if (niveau < 1 || niveau > 4) return;
            var l = Toutes(); var der = l.Count > 0 ? l[l.Count - 1] : null;
            if (der != null && quand >= der.Quand && (quand - der.Quand).TotalSeconds < 60 && der.Raison.Length == 0) { der.Quand = quand; der.Niveau = niveau; der.Raison = raison; }
            else l.Add(new Note { Quand = quand, Niveau = niveau, Raison = raison });
            Ecrire();
        }

        /// <summary>Ce qui ne va pas, ajouté à la marche choisie juste avant (dans les cinq minutes) ; deux raisons au plus.</summary>
        public static void Raisonner(string raison)
        {
            var l = Toutes(); var der = l.Count > 0 ? l[l.Count - 1] : null;
            raison = (raison ?? "").Trim().TrimEnd('.', '!', ' ');
            if (der == null || raison.Length == 0 || der.Niveau < 3 || (DateTime.Now - der.Quand).TotalMinutes > 5) return;
            var deja = der.Raison.Length == 0 ? new List<string>() : der.Raison.Split(new[] { " · " }, StringSplitOptions.None).ToList();
            // « J'ai mal », puis « J'ai mal au ventre » : la seconde dit tout
            deja.RemoveAll(x => raison.StartsWith(x, StringComparison.OrdinalIgnoreCase));
            deja.Add(raison);
            der.Raison = string.Join(" · ", deja.Skip(Math.Max(0, deja.Count - 2)));
            Ecrire();
        }

        public static void Effacer()
        {
            _notes = new List<Note>();
            try { if (File.Exists(Fichier)) File.Delete(Fichier); } catch (Exception ex) { Log.Write("ressenti", "Effacer : " + ex.Message); }
        }

        /// <summary>Le moment de la journée : 0 matin, 1 midi, 2 après-midi, 3 soir.</summary>
        public static int Moment(DateTime d) => d.Hour < 11 ? 0 : d.Hour < 14 ? 1 : d.Hour < 18 ? 2 : 3;
        public static DateTime Lundi(DateTime d) => d.Date.AddDays(-(((int)d.DayOfWeek + 6) % 7));
        /// <summary>Les notes d'un jour et d'un moment.</summary>
        public static List<Note> De(DateTime jour, int moment) => Toutes().Where(n => n.Quand.Date == jour.Date && Moment(n.Quand) == moment).OrderBy(n => n.Quand).ToList();
    }
}

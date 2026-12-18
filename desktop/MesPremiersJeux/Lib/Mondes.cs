using System;
using System.IO;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// LES QUATRE MONDES (Jouer, Apprendre, Créer, Parler) : leur couleur et l'objet de chacun pour la barre du haut
    /// (Images\portes, fabriqués par desktop/humeurs/fabrique-portes.js) ; et de quoi lire les images des tuiles de
    /// l'accueil (Images\accueil, fabriquées par desktop/accueil/fabrique-accueil.js).
    /// </summary>
    public static class Mondes
    {
        public static readonly Color Jouer = Color.FromRgb(0xFF, 0x9F, 0x43), Apprendre = Color.FromRgb(0x2E, 0xB8, 0x8A),
                                     Creer = Color.FromRgb(0xF2, 0x6B, 0x8A), Parler = Color.FromRgb(0x7E, 0x3F, 0xF2),
                                     Sombre = Color.FromRgb(0x3B, 0x2A, 0x5A);

        /// <summary>La couleur d'un monde (« jouer », « apprendre », « creer », « parler ») ; l'accueil est en violet sombre.</summary>
        public static Color Couleur(string monde)
        {
            switch (monde)
            {
                case "jouer": return Jouer;
                case "apprendre": return Apprendre;
                case "creer": return Creer;
                case "parler": return Parler;
                default: return Sombre;
            }
        }

        /// <summary>La couleur éclaircie : k = 1 la couleur, k = 0 le blanc (0,30 : la pastille d'un onglet au repos).</summary>
        public static Color Clair(Color c, double k) =>
            Color.FromRgb((byte)Math.Round(c.R * k + 255 * (1 - k)), (byte)Math.Round(c.G * k + 255 * (1 - k)), (byte)Math.Round(c.B * k + 255 * (1 - k)));

        /// <summary>La couleur assombrie (le rebord d'une porte).</summary>
        public static Color Fonce(Color c, double k = 0.78) => Color.FromRgb((byte)Math.Round(c.R * k), (byte)Math.Round(c.G * k), (byte)Math.Round(c.B * k));

        /// <summary>Une image du dossier Images\&lt;dossier&gt; (sans extension), prête à passer d'un fil à l'autre ; null si elle manque.</summary>
        public static BitmapSource Image(string dossier, string nom) =>
            Charger(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Images", dossier, nom + ".png"));

        /// <summary>Une image par son chemin complet, lue tout de suite (le fichier est libéré) et figée ; null si elle manque.</summary>
        public static BitmapSource Charger(string chemin)
        {
            try
            {
                if (!File.Exists(chemin)) return null;
                var bmp = new BitmapImage();
                bmp.BeginInit();
                bmp.CacheOption = BitmapCacheOption.OnLoad;
                bmp.UriSource = new Uri(chemin);
                bmp.EndInit();
                bmp.Freeze();
                return bmp;
            }
            catch (Exception ex) { Log.Write("images", Path.GetFileName(chemin) + " : " + ex.Message); return null; }
        }

        /// <summary>L'objet d'un monde, seul (la manette, le livre, la palette, la bulle ; « accueil » : la maison), pour un onglet.</summary>
        public static BitmapSource Objet(string monde) => Image("portes", "objet-" + monde);
    }
}

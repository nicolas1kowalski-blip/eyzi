using System;
using System.IO;
using System.Windows.Media;
using System.Windows.Media.Imaging;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// LES QUATRE MONDES (Jouer, Apprendre, Créer, Parler) : leur couleur, l'objet de chacun pour la barre du haut,
    /// et les images du personnage d'Eyzi pour les rendez-vous de l'accueil (il dit bonjour, il présente son ami du jour…).
    /// Les images sont fabriquées par desktop/humeurs/fabrique-portes.js et livrées dans Images\portes et Images\accueil.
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

        /// <summary>L'animation d'Eyzi dans une porte de l'accueil : 32 images, 12,5 par seconde (une toutes les 80 ms), en boucle. L'image 0 est la pose au repos.</summary>
        public const int Images = 32;
        public const int MillisecondesParImage = 80;

        /// <summary>Une image du dossier Images\&lt;dossier&gt;, prête à passer d'un fil à l'autre ; null si elle manque.</summary>
        private static BitmapSource Image(string dossier, string nom)
        {
            try
            {
                var chemin = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Images", dossier, nom + ".png");
                if (!File.Exists(chemin)) return null;
                var bmp = new BitmapImage();
                bmp.BeginInit();
                bmp.CacheOption = BitmapCacheOption.OnLoad;      // le fichier est lu tout de suite, et libéré
                bmp.UriSource = new Uri(chemin);
                bmp.EndInit();
                bmp.Freeze();
                return bmp;
            }
            catch (Exception ex) { Log.Write("portes", nom + " : " + ex.Message); return null; }
        }

        /// <summary>Eyzi à un rendez-vous de l'accueil (« bonjour », « presente », « avent », « lettre », « surprise ») : l'image i de son animation (0 : au repos).</summary>
        public static BitmapSource Film(string cle, int i) => Image("accueil", cle + "-" + i.ToString("00"));

        /// <summary>L'objet d'un monde, seul (la manette, le livre, la palette, la bulle ; « accueil » : la maison), pour un onglet.</summary>
        public static BitmapSource Objet(string monde) => Image("portes", "objet-" + monde);
    }
}

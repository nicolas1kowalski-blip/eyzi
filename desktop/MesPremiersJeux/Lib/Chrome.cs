using System;
using System.Windows;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// Mode « immersif » : pendant une activité (un jeu ouvert, un livre en lecture,
    /// un dessin en cours de coloriage…), la barre d'onglets du haut est masquée pour
    /// laisser le MAXIMUM d'écran à l'activité. Revenir au menu de l'activité la
    /// réaffiche. La fenêtre principale écoute <see cref="Changed"/>.
    /// </summary>
    public static class Chrome
    {
        private static bool _immersive;

        public static event Action Changed;

        public static bool Immersive
        {
            get => _immersive;
            set
            {
                if (_immersive == value) return;
                _immersive = value;
                Changed?.Invoke();
            }
        }

        /// <summary>La hauteur prise en bas par « Oui », « Non » et « Parler » sur les pages de menu (0 quand elles n'y sont pas).</summary>
        public static double Bande { get; private set; }
        private static event Action BandeChange;
        public static void Reserver(double hauteur)
        {
            if (Math.Abs(Bande - hauteur) < 0.5) return;
            Bande = hauteur;
            BandeChange?.Invoke();
        }

        /// <summary>Une page de cases s'arrête au-dessus de cette bande : « Oui » et « Non » étaient posés SUR la première case, et le regard
        /// qui cherchait « Coloriage » disait « Oui ». À appeler une fois, sur les écrans qui vivent aussi longtemps que l'application.</summary>
        public static void AuDessusDeLaBande(FrameworkElement page)
        {
            var m = page.Margin;
            void Placer() => page.Margin = new Thickness(m.Left, m.Top, m.Right, Math.Max(m.Bottom, Bande));
            BandeChange += Placer;
            Placer();
        }
    }
}

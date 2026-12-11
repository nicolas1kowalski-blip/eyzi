using System;
using System.Threading;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 💤 LE REPOS : quand rien ne se passe (ni regard, ni doigt, ni voix) pendant quelques minutes, l'application
    /// cesse de dessiner et les jeux attendent, pour que la tablette ne chauffe pas à animer un écran que personne
    /// ne regarde. Tout revient au premier regard ou au premier toucher. Ici, seulement l'horloge de la dernière
    /// activité ; l'écran de repos est posé par la fenêtre principale.
    /// </summary>
    public static class Repos
    {
        private static long _derniere = DateTime.UtcNow.Ticks;

        /// <summary>L'application est au repos (écran de repos affiché).</summary>
        public static volatile bool EnRepos;

        /// <summary>Quelque chose s'est passé pendant le repos : il faut revenir (peut être levé depuis n'importe quel fil).</summary>
        public static event Action Reveil;

        /// <summary>Quelqu'un est là : un regard qui bouge, un doigt, une touche, une voix. Appelable depuis n'importe quel fil.</summary>
        public static void Activite()
        {
            Interlocked.Exchange(ref _derniere, DateTime.UtcNow.Ticks);
            if (EnRepos) { try { Reveil?.Invoke(); } catch { } }
        }

        /// <summary>Depuis combien de secondes il ne se passe rien.</summary>
        public static double SecondesCalmes => (DateTime.UtcNow.Ticks - Interlocked.Read(ref _derniere)) / (double)TimeSpan.TicksPerSecond;
    }
}

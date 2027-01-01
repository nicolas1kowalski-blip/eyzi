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
        private static long _derniere = DateTime.UtcNow.Ticks, _presence = DateTime.UtcNow.Ticks;

        /// <summary>L'application est au repos (écran de repos affiché).</summary>
        public static volatile bool EnRepos;

        /// <summary>Quelque chose s'est passé pendant le repos : il faut revenir (peut être levé depuis n'importe quel fil).</summary>
        public static event Action Reveil;

        /// <summary>Quelqu'un est là : un regard qui bouge, un doigt, une touche, une voix. Appelable depuis n'importe quel fil.</summary>
        public static void Activite()
        {
            Interlocked.Exchange(ref _presence, DateTime.UtcNow.Ticks);
            Occupee();
        }

        /// <summary>La tablette est prise (elle parle, une voix enregistrée joue) : on ne s'endort pas au milieu d'une phrase. Mais ce n'est
        /// pas quelqu'un : une tablette qui parle toute seule ne doit pas croire qu'on l'écoute.</summary>
        public static void Occupee()
        {
            Interlocked.Exchange(ref _derniere, DateTime.UtcNow.Ticks);
            if (EnRepos) { try { Reveil?.Invoke(); } catch { } }
        }

        /// <summary>Depuis combien de secondes personne n'a rien fait : ni regard, ni doigt, ni voix (celle de la tablette ne compte pas).</summary>
        public static double SecondesSansPersonne => (DateTime.UtcNow.Ticks - Interlocked.Read(ref _presence)) / (double)TimeSpan.TicksPerSecond;

        /// <summary>Un rappel (« Regarde-toi dans le miroir ! ») se redit deux fois, et seulement s'il y a quelqu'un pour l'entendre.
        /// Après, la tablette se tait : l'enfant n'est plus là, ou n'en a pas envie.</summary>
        public const int RappelsMax = 2;
        public static bool RappelUtile(int dejaDits) => dejaDits < RappelsMax && SecondesSansPersonne < 30;

        /// <summary>Depuis combien de secondes il ne se passe rien.</summary>
        public static double SecondesCalmes => (DateTime.UtcNow.Ticks - Interlocked.Read(ref _derniere)) / (double)TimeSpan.TicksPerSecond;
    }
}

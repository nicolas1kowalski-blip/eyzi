using System;

namespace MesPremiersJeux.Learning
{
    /// <summary>
    /// 👩‍🏫 MONTRER LES LEÇONS : d'habitude, une leçon s'ouvre quand le niveau d'avant est acquis. Pour les présenter
    /// (à une orthophoniste, une maîtresse, une autre famille), l'accompagnant les ouvre toutes d'un coup, depuis
    /// l'administration. Rien de ce qui est fait pendant ce temps ne compte : ni les progrès, ni les étoiles de
    /// l'enfant. Elle s'arrête toute seule au bout de deux heures (et à la fermeture) : oubliée, elle ferait perdre
    /// à l'enfant le fruit de ses vraies leçons.
    /// </summary>
    public static class Demonstration
    {
        private static readonly TimeSpan Duree = TimeSpan.FromHours(2);
        private static DateTime _fin = DateTime.MinValue;

        public static bool Active => DateTime.Now < _fin;
        public static event Action Changed;

        public static void Demarrer() { _fin = DateTime.Now + Duree; Changed?.Invoke(); }
        public static void Arreter() { _fin = DateTime.MinValue; Changed?.Invoke(); }
    }
}

using System;
using System.Windows.Controls;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// 🏎️ « La course » (Jouer → Je regarde, ça bouge) — l'enfant choisit sa petite voiture de course (le nounours, le
    /// lapin, le canard ou le pingouin au volant), le feu passe au vert, et la voiture n'avance QUE quand l'enfant la
    /// regarde : le décor défile, le moteur gronde. Les deux autres voitures partent devant, puis l'enfant les double.
    /// Des étoiles à attraper, un tremplin, une flaque, la coupe à l'arrivée ; puis une autre course sur un autre
    /// circuit (la campagne, la plage, la ville le soir), plus longue d'un niveau à l'autre (niveau mémorisé).
    /// Pas d'échec possible. À la souris ou au doigt, on pose le pointeur sur la voiture.
    ///
    /// Le jeu est dans CourseMoteur.cs, ses dessins dans CourseArt.cs (fabriqué par desktop/jeux-dessines/course.js) ;
    /// l'affichage, le regard, la voix et les bruits sont dans VecToile.cs.
    /// </summary>
    public sealed class RaceGame : UserControl
    {
        private readonly VecToile _toile;

        public RaceGame(Action celebrate)
        {
            var moteur = new CourseMoteur { Niveau = Adaptive.Level("course") };
            _toile = new VecToile(this, moteur, celebrate, nameof(RaceGame), SoundFx.EngineLoopFile);
            // la course est gagnée : la suivante se joue au niveau que l'application a retenu
            _toile.ApresBravo = () => { Adaptive.Report("course", moteur.MancheReussie); moteur.Niveau = Adaptive.Level("course"); };
        }
    }
}

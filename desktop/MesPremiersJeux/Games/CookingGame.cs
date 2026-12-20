using System;
using System.Windows.Controls;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// 🥞 « La cuisine » (Jouer → Je regarde, ça bouge) — Nounours, avec sa toque, cuisine avec l'enfant : des crêpes,
    /// un gâteau au chocolat ou une pizza. Chaque geste se fait au regard : la farine se verse tant qu'on la regarde,
    /// l'œuf se casse, le fouet tourne, la crêpe dore et saute, le gâteau et la pizza vont au four (« Ding ! »).
    /// L'enfant choisit ce qu'on met dessus, souffle les bougies, et un ami vient goûter (« Miam ! »). Les recettes
    /// s'allongent d'un niveau à l'autre (le sucre, un deuxième œuf, une deuxième garniture ; niveau mémorisé).
    /// Pas d'échec possible. À la souris ou au doigt, on pose le pointeur sur ce qu'il faut regarder.
    ///
    /// Le jeu est dans CuisineMoteur.cs, ses dessins dans CuisineArt.cs (fabriqué par desktop/jeux-dessines/cuisine.js) ;
    /// l'affichage, le regard, la voix et les bruits sont dans VecToile.cs.
    /// </summary>
    public sealed class CookingGame : UserControl
    {
        private readonly VecToile _toile;

        public CookingGame(Action celebrate)
        {
            var moteur = new CuisineMoteur { Niveau = Adaptive.Level("cuisine") };
            _toile = new VecToile(this, moteur, celebrate, nameof(CookingGame), SoundFx.SizzleLoopFile);
            // l'ami a goûté : la recette suivante se joue au niveau que l'application a retenu
            _toile.ApresBravo = () => { Adaptive.Report("cuisine", moteur.MancheReussie); moteur.Niveau = Adaptive.Level("cuisine"); };
        }
    }
}

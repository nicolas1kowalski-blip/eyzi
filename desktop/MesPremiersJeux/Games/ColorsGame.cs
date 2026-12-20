using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows.Controls;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// 🦎 « Le caméléon » (Jouer → Couleurs, PS/MS) : Caméo, le petit caméléon, est
    /// tout pâle sur sa branche, dans la jungle. Il veut changer de couleur : la
    /// bulle au-dessus de sa tête montre une tache de la couleur voulue, et la voix
    /// la nomme (« Caméo veut devenir rouge ! »). En bas, deux à quatre pots de
    /// peinture (selon le niveau) ; l'enfant choisit du regard le bon pot, qui
    /// saute : une grosse goutte vole jusqu'à Caméo, éclabousse, et il devient rouge.
    /// Six couleurs, et c'est la fête : il repasse par toutes ses couleurs.
    ///   Niveau 1 : rouge, jaune, bleu, vert.   Niveau 2 : + orange, rose, violet.
    ///   Niveau 3 : + turquoise.
    /// L'erreur enseigne : la voix nomme la couleur choisie, puis redit celle que
    /// Caméo veut. Zéro lecture.
    ///
    /// L'activité choisit les couleurs et parle ; ce qu'on voit est dans
    /// CameleonMoteur.cs, ses dessins dans CameleonArt.cs (fabriqué par
    /// desktop/jeux-dessines/cameleon.js).
    /// </summary>
    public sealed class ColorsGame : GameControl
    {
        private static readonly string[][] Niveaux =
        {
            new[] { "rouge", "jaune", "bleu", "vert" },
            new[] { "orange", "rose", "violet" },
            new[] { "turquoise" },
        };
        private static readonly string[] Relances = { "Maintenant, Caméo veut devenir ", "Et maintenant, il veut devenir ", "Caméo a envie d'une autre couleur : " };
        private const int ParSerie = 6;

        private readonly CameleonMoteur _moteur = new CameleonMoteur();
        private readonly UserControl _scene = new UserControl();
        private readonly VecToile _toile;
        private List<string> _choix;
        private string _cible, _derniere;
        private int _peints;
        private bool _premiere = true;

        public ColorsGame(Action celebrate) : base(celebrate)
        {
            _toile = new VecToile(_scene, _moteur, null, nameof(ColorsGame), null, incruste: true);
            _moteur.Demande = quoi =>
            {
                if (Closed || quoi == null || !quoi.StartsWith("choix:") || !int.TryParse(quoi.Substring(6), out int k)) return;
                Answer(k);
            };
        }

        private static string Nom(string cle) => CameleonMoteur.Couleurs.First(c => c[0] == cle)[1];

        protected override void NewRound()
        {
            _peints = 0;
            if (!_premiere) _moteur.Recommence();
            NextColor();
        }

        private void NextColor()
        {
            Locked = false;
            var pool = Niveaux.Take(Math.Max(1, Math.Min(Niveaux.Length, Level.Current))).SelectMany(n => n).ToList();
            string cible; int garde = 0;
            do cible = GameKit.Rand(pool); while ((cible == _derniere || cible == _moteur.Actuelle) && ++garde < 30);
            _cible = _derniere = cible;
            _choix = Level.Pick(pool, cible, 4);
            _moteur.Prepare(cible, _choix);
            if (_scene.Parent == null) SetBodyFill(_scene);

            string nom = Nom(cible);
            Question.Text = "🦎 Caméo veut devenir " + nom + " !";
            SetConsigne(null, () => "Caméo veut devenir " + nom + " ! Trouve le pot " + nom + " !");
            string phrase = _premiere
                ? "Voici Caméo, le caméléon ! Il est tout pâle. Il veut devenir " + nom + ". Trouve le pot " + nom + " !"
                : _peints == 0 ? "Caméo est redevenu tout pâle ! Il veut devenir " + nom + ". Trouve le pot " + nom + " !"
                : GameKit.Rand(Relances) + nom + " ! Trouve le pot " + nom + " !";
            _premiere = false;
            Schedule(500, () => Speak(phrase));
        }

        private void Answer(int k)
        {
            if (Locked || _choix == null || k < 0 || k >= _choix.Count) return;
            var c = _choix[k];
            if (c != _cible)
            {
                _moteur.Refuse(k);
                GazeStats.RecordWrong();
                Level.Record(false);
                Speak("Ça, c'est le pot " + Nom(c) + ". Caméo veut devenir " + Nom(_cible) + " !");
                return;
            }
            Locked = true;
            GameKit.Success();
            _moteur.Peint(k);
            _peints++;
            RewardStar();
            var nom = Nom(_cible);
            Schedule(1000, () => { Speak(GameKit.Praise() + " Caméo est " + nom + " !"); Celebrate(); });
            if (_peints >= ParSerie) Schedule(3400, Finish); else Schedule(4000, NextColor);
        }

        private void Finish()
        {
            Locked = true;
            Question.Text = "🎉 Caméo a toutes les couleurs !";
            SetConsigne(null, null);
            _moteur.Fete();
            Speak("Caméo a pris toutes les couleurs ! Bravo ! " + GameKit.Praise());
            Celebrate();
            Schedule(5200, NewRound);
        }
    }
}

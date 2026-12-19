using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows.Controls;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// 😋 « Les formes » (PS/MS) : Gloup, le petit monstre des formes, a faim.
    /// Sa bouche grande ouverte a la forme de ce qu'il veut manger, et la voix
    /// la nomme (« Donne-lui le triangle ! »). En bas, deux à quatre cartes (selon
    /// le niveau) montrent des formes rigolotes ; l'enfant choisit du regard la
    /// bonne, qui saute dans la bouche et y rentre pile. Gloup mâche, rit, et en
    /// redemande. Six formes, et il a le ventre plein.
    ///   Niveau 1 : le rond, le carré, le triangle, l'étoile, le cœur.
    ///   Niveau 2 : + le rectangle.   Niveau 3 : + le losange.
    /// L'erreur enseigne : la voix nomme la forme choisie, puis redit celle que
    /// Gloup veut. Zéro lecture.
    ///
    /// L'activité choisit les formes et parle ; ce qu'on voit est dans
    /// FormesMoteur.cs, ses dessins dans FormesArt.cs (fabriqué par
    /// desktop/jeux-dessines).
    /// </summary>
    public sealed class ShapesGame : GameControl
    {
        private sealed class Forme
        {
            public readonly string Cle, Nom; public readonly int Niveau;
            public Forme(string cle, string nom, int niveau) { Cle = cle; Nom = nom; Niveau = niveau; }
        }

        private static readonly Forme[] Formes =
        {
            new Forme("rond", "le rond", 1), new Forme("carre", "le carré", 1), new Forme("triangle", "le triangle", 1),
            new Forme("etoile", "l'étoile", 1), new Forme("coeur", "le cœur", 1),
            new Forme("rectangle", "le rectangle", 2), new Forme("losange", "le losange", 3),
        };
        private static readonly string[] Relances = { "Gloup a encore faim ! Donne-lui ", "Et maintenant, Gloup veut ", "Encore un peu ! Gloup veut " };
        private const int ParSerie = 6;

        private readonly FormesMoteur _moteur = new FormesMoteur();
        private readonly UserControl _scene = new UserControl();
        private readonly VecToile _toile;
        private List<Forme> _choix;
        private Forme _cible, _derniere;
        private int _manges;
        private bool _premiere = true;

        public ShapesGame(Action celebrate) : base(celebrate)
        {
            _toile = new VecToile(_scene, _moteur, null, nameof(ShapesGame), null, incruste: true);
            _moteur.Demande = quoi =>
            {
                if (Closed || quoi == null || !quoi.StartsWith("choix:") || !int.TryParse(quoi.Substring(6), out int k)) return;
                Answer(k);
            };
        }

        protected override void NewRound()
        {
            _manges = 0;
            NextShape();
        }

        private void NextShape()
        {
            Locked = false;
            var pool = Formes.Where(f => f.Niveau <= Level.Current).ToList();
            Forme cible; int garde = 0;
            do cible = GameKit.Rand(pool); while (cible == _derniere && ++garde < 20);
            _cible = _derniere = cible;
            _choix = Level.Pick(pool, cible, 4);
            _moteur.Prepare(cible.Cle, _choix.Select(f => f.Cle).ToList());
            if (_scene.Parent == null) SetBodyFill(_scene);

            Question.Text = "😋 Gloup veut " + cible.Nom + " !";
            SetConsigne(null, () => "Gloup a faim ! Donne-lui " + cible.Nom + " !");
            string phrase = _premiere
                ? "Voici Gloup, le monstre des formes ! Il a faim. Donne-lui " + cible.Nom + " !"
                : _manges == 0 ? "Gloup a de nouveau faim ! Donne-lui " + cible.Nom + " !"
                : GameKit.Rand(Relances) + cible.Nom + " !";
            _premiere = false;
            Schedule(500, () => Speak(phrase));
        }

        private void Answer(int k)
        {
            if (Locked || _choix == null || k < 0 || k >= _choix.Count) return;
            var f = _choix[k];
            if (f != _cible)
            {
                _moteur.Refuse(k);
                GazeStats.RecordWrong();
                Level.Record(false);
                Speak("Ça, c'est " + f.Nom + ". Gloup veut " + _cible.Nom + " !");
                return;
            }
            Locked = true;
            GameKit.Success();
            _moteur.Mange(k);
            _manges++;
            RewardStar();
            var nom = _cible.Nom;
            Schedule(1000, () => { Speak("Miam ! " + Cap(nom) + " ! " + GameKit.Praise()); Celebrate(); });
            if (_manges >= ParSerie) Schedule(4200, Finish); else Schedule(4000, NextShape);
        }

        private void Finish()
        {
            Locked = true;
            Question.Text = "🎉 Gloup a le ventre plein !";
            SetConsigne(null, null);
            _moteur.Rassasie();
            Speak("Gloup a le ventre tout plein ! Merci ! " + GameKit.Praise());
            Celebrate();
            Schedule(5200, NewRound);
        }

        private static string Cap(string s) => s.Length == 0 ? s : char.ToUpperInvariant(s[0]) + s.Substring(1);
    }
}

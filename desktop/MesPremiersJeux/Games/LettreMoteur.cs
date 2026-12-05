using System;
using System.Collections.Generic;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// ✉️ Le décor de « La lettre au Père Noël » : une nuit de Noël — des étoiles par centaines, la lune, la forêt
    /// sous la neige, une guirlande de sapin illuminée en haut de l'écran, la neige qui tombe. Quand la lettre
    /// part, une enveloppe s'envole et le traîneau du Père Noël traverse le ciel pour la prendre au passage.
    /// Ce n'est qu'un décor : la lettre elle-même (le catalogue, les questions, le papier) est dans LetterGame.cs.
    /// Les dessins sont ceux du calendrier de l'Avent (AventArt.cs, fabriqué par desktop/jeux-dessines).
    /// </summary>
    internal sealed class LettreMoteur : VecMoteur
    {
        public readonly VecCalque Ciel = new VecCalque(), Fond = new VecCalque(), Neige = new VecCalque(), Haut = new VecCalque(), Vol = new VecCalque(), Effets = new VecCalque();
        private readonly VecCalque[] _calques;
        public override VecCalque[] Calques => _calques;
        public override Dictionary<string, VecForme[]> Dessins => AventArt.Dessins;
        protected override VecCalque CalqueDesMots => Effets;
        public override double Horizon => 830;

        private static readonly string[] Pieces = { "a_renne_vol_a", "a_renne_vol_b", "a_renes", "a_renne_vol_a", "a_renne_vol_b", "a_traineau_fond", "a_pere_noel", "a_traineau", "a_pere_noel_bras" };
        private readonly VecObjet[] _attelage = new VecObjet[9], _aurore = new VecObjet[2], _scintille = new VecObjet[10];
        private readonly VecObjet _enveloppe;
        private sealed class Flocon { public VecObjet O; public double X, Y, V, Phase, Taille; }
        private readonly List<Flocon> _flocons = new List<Flocon>();
        private readonly Bac _etoiles;
        private double _vol = -1, _passage = -1, _ex, _ey;
        private bool _prise;

        public LettreMoteur(int graine = 0) : base(graine)
        {
            _calques = new[] { Ciel, Fond, Neige, Haut, Vol, Effets };
            foreach (var p in AventArt.Scenes["lettre"])
            {
                var o = new VecObjet { Genre = VecGenre.Dessin, Dessin = p.Dessin }.En(p.X, p.Y, p.E, p.R);
                if (p.Nom == "ciel")
                {
                    Ciel.Ajoute(o);
                    // une aurore très douce, tout en haut
                    _aurore[0] = Pose(Ciel, "a_aurore", 380, 250, 3.6, "c", "#5EF0A0"); _aurore[1] = Pose(Ciel, "a_aurore", 980, 230, 3.2, "c", "#B58CFF");
                }
                else if (p.Nom == "lune") Ciel.Ajoute(o);
                else if (p.Nom == "guirlande") Haut.Ajoute(o);
                else Fond.Ajoute(o);
            }
            // quelques étoiles qui scintillent
            for (int i = 0; i < _scintille.Length; i++) _scintille[i] = Pose(Ciel, "l_paillette", Entre(80, W - 80), Entre(110, 620), Entre(.5, 1.1));
            for (int i = 0; i < 60; i++)
            {
                var f = new Flocon { O = Pose(Neige, i % 5 == 0 ? "flocon6" : "flocon", 0, 0), X = Entre(0, W), Y = Entre(-40, H), V = Entre(30, 80), Phase = Entre(0, 6.28) };
                f.Taille = i % 5 == 0 ? Entre(.45, .8) : Entre(.5, 1.4);
                _flocons.Add(f);
            }
            for (int i = 0; i < 9; i++) { _attelage[i] = Pose(Vol, Pieces[i], -400, 300); _attelage[i].Op = 0; }
            _enveloppe = Pose(Vol, "l_enveloppe", 0, 0); _enveloppe.Op = 0;
            _etoiles = new Bac(this, Effets, "etoile", 70);
            var ciel = AventArt.Ciels["lettre"];
            CielHaut = ciel[0]; CielBas = ciel[1]; Sol = ciel[2];
        }

        public override void Demarre(int scene = 0) { }
        public override bool ProchaineCible(out double x, out double y) { x = W / 2; y = H / 2; return false; }

        /// <summary>La lettre part : l'enveloppe s'envole du point (x, y), le traîneau passe et l'emporte. Quand c'est fait, le moteur demande « partie ».</summary>
        public void Envoie(double x, double y)
        {
            _ex = x; _ey = y; _vol = 0; _prise = false;
            Son("lancer", 0);
        }
        /// <summary>Le traîneau traverse simplement le ciel (la réponse du Père Noël est arrivée).</summary>
        public void Passe() { if (_vol < 0) _passage = 0; }

        // la place d'une pièce de l'attelage, dans le repère du traîneau (comme dans le calendrier)
        private static void Piece(int i, double t, out double dx, out double dy, out double ke, out double dr, out double op)
        {
            dx = 0; dy = 0; ke = 1; dr = 0; op = 1;
            double galop = t * 7; bool tendu = Math.Sin(galop) > 0;
            switch (i)
            {
                case 0: case 1: dx = 194; dy = -102 + 4 * Math.Sin(galop * .5 + 1.5); ke = .64; dr = 5 * Math.Sin(galop * .5 + 1.5); op = (i == 0) == tendu ? 0 : 1; break;
                case 3: case 4: dx = 166; dy = -86 + 4 * Math.Sin(galop * .5); ke = .7; dr = 5 * Math.Sin(galop * .5); op = (i == 3) == tendu ? 1 : 0; break;
                case 6: dy = -1.6 * Math.Abs(Math.Sin(t * 2.4)); break;
                case 8: dx = -26; dy = -106 - 1.6 * Math.Abs(Math.Sin(t * 2.4)); dr = 6 + 17 * Math.Sin(t * 5.5); break;
            }
        }
        private void PlaceAttelage(double x, double y, double e, double r, bool visible)
        {
            double rad = r * Math.PI / 180, co = Math.Cos(rad), si = Math.Sin(rad);
            for (int i = 0; i < 9; i++)
            {
                Piece(i, _temps, out double dx, out double dy, out double ke, out double dr, out double op);
                var o = _attelage[i]; o.X = x + (dx * co - dy * si) * e; o.Y = y + (dx * si + dy * co) * e; o.E = e * ke; o.R = r + dr; o.Op = visible ? op : 0;
            }
        }
        // le chemin du traîneau dans le ciel : u de 0 (à gauche, hors de l'écran) à 1 (à droite)
        private static void Chemin(double u, out double x, out double y, out double r)
        {
            x = -320 + 2260 * u; y = 400 - 120 * Math.Sin(Math.PI * u); r = -9 * Math.Cos(Math.PI * u);
        }

        public override void Avance(double dt)
        {
            _temps += dt;
            double t = _temps;
            for (int i = 0; i < 2; i++) { _aurore[i].Op = .22 + .14 * Math.Sin(t * .4 + i * 2.2); _aurore[i].SX = (i == 0 ? 3.6 : 3.2) * (1 + .08 * Math.Sin(t * .31 + i)); }
            for (int i = 0; i < _scintille.Length; i++) _scintille[i].Op = Math.Max(0, Math.Sin(t * (1.1 + i * .17) + i * 1.9));
            foreach (var f in _flocons)
            {
                f.Y += f.V * dt; f.X += Math.Sin(t * .9 + f.Phase) * 20 * dt;
                if (f.Y > H + 20) { f.Y = -20; f.X = Entre(0, W); }
                f.O.X = f.X; f.O.Y = f.Y; f.O.E = f.Taille; f.O.R = f.Phase * 40 + t * 30; f.O.Op = .9;
            }

            if (_vol >= 0)
            {
                // 0 → 1,6 s : l'enveloppe monte en tournoyant vers le traîneau qui arrive ; puis il l'emporte
                _vol += dt;
                const double Duree = 5.2, Rencontre = 1.7;
                double u = Borne(_vol / Duree);
                Chemin(u, out double x, out double y, out double r);
                PlaceAttelage(x, y, .9, r, true);
                if (Hasard() < dt * 14) _etoiles.Lance(x - 90 + Entre(-12, 12), y - 16 + Entre(-16, 16), Entre(-120, -40), Entre(-20, 40), 40, Entre(.7, 1.2), Entre(.4, .8), 0, Entre(-200, 200));
                if (_vol < Rencontre)
                {
                    double a = _vol / Rencontre, k = Doux(a);
                    Chemin(Rencontre / Duree, out double cx, out double cy, out double _);
                    cx -= 26 * .9; cy -= 150 * .9;                       // la main levée du Père Noël
                    _enveloppe.X = Mel(_ex, cx, k); _enveloppe.Y = Mel(_ey, cy, k) - 150 * Math.Sin(Math.PI * a);
                    _enveloppe.E = Mel(1.5, .34, k); _enveloppe.R = -10 + 380 * k; _enveloppe.Op = Borne(_vol / .25);
                    if (Hasard() < dt * 22) _etoiles.Lance(_enveloppe.X + Entre(-20, 20), _enveloppe.Y + Entre(-14, 14), Entre(-60, 60), Entre(-10, 90), 60, Entre(.5, .9), Entre(.35, .7), 0, Entre(-200, 200));
                }
                else
                {
                    if (!_prise)
                    {
                        _prise = true; Son("note", 7);
                        for (int i = 0; i < 26; i++) _etoiles.Lance(_enveloppe.X, _enveloppe.Y, Entre(-260, 260), Entre(-300, 120), 320, Entre(.8, 1.4), Entre(.5, 1.1), 0, Entre(-260, 260));
                    }
                    _enveloppe.Op = 0;
                }
                if (_vol >= Duree) { _vol = -1; PlaceAttelage(0, 0, 1, 0, false); Demande?.Invoke("partie"); }
            }
            else if (_passage >= 0)
            {
                _passage += dt;
                double u = Borne(_passage / 6.5);
                Chemin(u, out double x, out double y, out double r);
                PlaceAttelage(x, y - 60, .8, r, true);
                if (Hasard() < dt * 12) _etoiles.Lance(x - 80 + Entre(-12, 12), y - 76 + Entre(-16, 16), Entre(-120, -40), Entre(-20, 40), 40, Entre(.7, 1.2), Entre(.4, .8), 0, Entre(-200, 200));
                if (_passage >= 6.5) { _passage = -1; PlaceAttelage(0, 0, 1, 0, false); }
            }
            _etoiles.Avance(dt); AvanceMots(dt);
        }
    }
}

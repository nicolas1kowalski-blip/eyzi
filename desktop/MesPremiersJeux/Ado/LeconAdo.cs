using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using System.Windows.Threading;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Ado
{
    /// <summary>
    /// UNE LEÇON, en cinq temps : la question, je regarde (quatre points d'une grande image), je fais bouger (quatre états),
    /// j'essaie (deux questions, sans note ni bruit d'erreur), j'en parle (un avis, et des phrases à dire). On peut toujours passer.
    /// </summary>
    public sealed class LeconAdo : AdoPage
    {
        private readonly JLecon _l; private int _temps, _question; private readonly HashSet<int> _vus = new HashSet<int>();
        private readonly Canvas _c = new Canvas { Width = 1600, Height = 900 }; private int _tour; private DispatcherTimer _pouls;
        private static readonly string[] Temps = { "La question", "Je regarde", "Je fais bouger", "J'essaie", "J'en parle" };
        private Color Teinte => Kit.Couleur(_l.couleur);

        public LeconAdo(AdoMode m, JLecon l) : base(m) { _l = l; Children.Add(_c); ClipToBounds = false; Aller(0); }
        public override void Quitter() { _tour++; _pouls?.Stop(); }

        private void Aller(int t)
        {
            _tour++; _pouls?.Stop(); Speech.Stop(); M.Son.Taire(); _temps = t; _c.Children.Clear();
            M.Fond(0, T.Contraste ? Colors.Black : Kit.Fonce(Teinte, .45));
            switch (t) { case 0: Question(); break; case 1: Regarde(); break; case 2: Bouge(0, true); break; case 3: _question = 0; Essaie(); break; default: Parle(); break; }
            _c.BeginAnimation(OpacityProperty, new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(180)));
        }
#if VITRINE
        internal void VitrineAller(int t) => Aller(t);
#endif
        private AdoBouton Bouton(AdoBouton b) { Children.Remove(b); _c.Children.Add(b); return b; }
        private void Retourner() => Bouton(Retour(() => { if (_temps == 0) M.Montrer(new ApprendreAdo(M, AdoDonnees.Lecons.familles.First(f => f.id == _l.famille))); else Aller(_temps - 1); }));
        private AdoBouton Suivant(string nom, Action fait, double x = 1300, double y = 710) => Bouton(Avancer(nom, fait, x, y));

        /// <summary>Où l'on en est : cinq points, le nom du temps. Rien à viser.</summary>
        private void Fil(double x = 610, double y = 18, bool court = false)
        {
            var g = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
            for (int i = 0; i < 5; i++) g.Children.Add(new Ellipse { Width = i == _temps ? 24 : 14, Height = i == _temps ? 24 : 14, Margin = new Thickness(6, 0, 6, 0), VerticalAlignment = VerticalAlignment.Center, Fill = Kit.Pinceau(i <= _temps ? (T.Contraste ? T.Accent : Kit.Couleur("#FFD23F")) : Color.FromArgb(0x88, 255, 255, 255)) });
            if (!court) { g.Children.Add(new Border { Width = 14 }); var n = Kit.Texte(Temps[_temps], 28, Colors.White); n.VerticalAlignment = VerticalAlignment.Center; g.Children.Add(n); }
            _c.Poser(new Border { Background = Kit.Pinceau(Color.FromArgb(0xB0, 0x0D, 0x11, 0x30)), CornerRadius = new CornerRadius(26), Padding = new Thickness(20, 6, 24, 8), Child = g, IsHitTestVisible = false }, x, y);
        }
        private Image Vue(string fichier, double w, double h, int large)
        {
            var i = new Image { Source = Kit.Image("lecons/" + fichier, large), Width = w, Height = h, Stretch = Stretch.UniformToFill, IsHitTestVisible = false };
            RenderOptions.SetBitmapScalingMode(i, BitmapScalingMode.HighQuality); return i;
        }
        private static Border Arrondi(string fichier, double w, double h, double r)
        {
            var s = Kit.Image("lecons/" + fichier, 1600);
            return new Border { Width = w, Height = h, CornerRadius = new CornerRadius(r), Background = s == null ? Brushes.Gray : new ImageBrush(s) { Stretch = Stretch.UniformToFill }, IsHitTestVisible = false };
        }
        private Border Panneau(double w, double h, UIElement dedans, Color? fond = null) => new Border
        { Width = w, Height = h, CornerRadius = new CornerRadius(34), Background = Kit.Pinceau(fond ?? T.Carte), BorderBrush = T.Contraste ? Kit.Pinceau(T.Accent) : null, BorderThickness = new Thickness(T.Contraste ? 5 : 0), Padding = new Thickness(34, 14, 34, 14), Child = dedans, IsHitTestVisible = false };

        // ───────────── 1. La question ─────────────
        private void Question()
        {
            _c.Children.Add(Vue(_l.image, 1600, 900, 1600));
            var bas = new LinearGradientBrush(Color.FromArgb(0, 0x0D, 0x11, 0x30), Color.FromArgb(0xE8, 0x0D, 0x11, 0x30), 90); bas.Freeze();
            _c.Poser(new Rectangle { Width = 1600, Height = 620, Fill = bas, IsHitTestVisible = false }, 0, 280);
            var s = new StackPanel { Children = { Kit.Texte(_l.matiere + " · " + _l.titre, 36, T.Contraste ? T.Accent : Kit.Couleur("#FFD23F"), 1180), new Border { Height = 10 }, Kit.Texte(_l.question, 66, Colors.White, 1180) }, VerticalAlignment = VerticalAlignment.Bottom };
            _c.Poser(new Grid { Width = 1200, Height = 330, Children = { s } }, 60, 540);
            Retourner(); Suivant("On y va", () => Aller(1));
            M.Dire(_l.titre + ". " + _l.question);
        }

        // ───────────── 2. Je regarde ─────────────
        private void Regarde()
        {
            var plan = new Canvas { Width = 1600, Height = 900, ClipToBounds = true }; var image = Vue(_l.image, 1600, 900, 0);
            var z = new ScaleTransform(1, 1); var d = new TranslateTransform(); image.RenderTransform = new TransformGroup { Children = { z, d } };
            plan.Children.Add(image); _c.Children.Add(plan);
            var dessus = new Canvas { Width = 1600, Height = 900 }; _c.Children.Add(dessus);
            void Zoomer(double s, double x, double y)
            {
                var t = TimeSpan.FromMilliseconds(520); var ease = new CubicEase { EasingMode = EasingMode.EaseInOut };
                double tx = Math.Max(1600 - 1600 * s, Math.Min(0, 800 - x * s)), ty = Math.Max(900 - 900 * s, Math.Min(0, 330 - y * s));
                z.BeginAnimation(ScaleTransform.ScaleXProperty, new DoubleAnimation(s, t) { EasingFunction = ease }); z.BeginAnimation(ScaleTransform.ScaleYProperty, new DoubleAnimation(s, t) { EasingFunction = ease });
                d.BeginAnimation(TranslateTransform.XProperty, new DoubleAnimation(tx, t) { EasingFunction = ease }); d.BeginAnimation(TranslateTransform.YProperty, new DoubleAnimation(ty, t) { EasingFunction = ease });
            }
            void Ensemble()
            {
                _tour++; Speech.Stop(); Zoomer(1, 800, 450); dessus.Children.Clear(); var garde = _c.Children.OfType<UIElement>().ToList();
                Fil(318, 30, true);
                for (int i = 0; i < _l.points.Length; i++) { int k = i; var p = _l.points[i]; dessus.Poser(Rond(p, _vus.Contains(i), () => Pres(k)), Math.Max(8, Math.Min(1346, p.x - 123)), Math.Max(8, Math.Min(646, p.y - 123))); }
                Retourner(); Suivant(_vus.Count == _l.points.Length ? "La suite" : "Passer", () => Aller(2));
                foreach (var e in _c.Children.OfType<UIElement>().Except(garde).ToList()) { _c.Children.Remove(e); dessus.Children.Add(e); }
            }
            void Pres(int k)
            {
                _tour++; var p = _l.points[k]; _vus.Add(k); dessus.Children.Clear(); Zoomer(2, p.x, p.y);
                var s = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Children = { Kit.Texte(p.titre, 46, T.Contraste ? T.Accent : Teinte, 1150), Kit.Texte(p.dit, p.dit.Length > 130 ? 33 : 37, T.Encre, 1150, false) } };
                dessus.Poser(Panneau(1220, 230, s), 40, 640);
                var b = Avancer("J'ai vu", Ensemble, 1300, 640, 260, 230); Children.Remove(b); dessus.Children.Add(b);
                M.Dire(p.titre + ". " + p.dit);
            }
            Ensemble();
        }
        private AdoBouton Rond(JPoint p, bool vu, Action fait)
        {
            var b = new AdoBouton(p.titre, 246, 246, Kit.Pinceau(Color.FromArgb(0x18, 255, 255, 255)), fait, T, 123);
            b.Corps.BorderBrush = Kit.Pinceau(vu ? Kit.Couleur("#7CE0A3") : T.Contraste ? T.Accent : Colors.White); b.Corps.BorderThickness = new Thickness(8);
            b.Dedans.Children.Add(new Ellipse { Stroke = Kit.Pinceau(Color.FromArgb(0x9C, 0x16, 0x1B, 0x3D)), StrokeThickness = 4, Margin = new Thickness(-12), IsHitTestVisible = false });
            var t = Kit.Texte(p.titre, 27, Colors.White, double.NaN, true, TextAlignment.Center); t.TextWrapping = TextWrapping.NoWrap;
            b.Dedans.Children.Add(new Border { Background = Kit.Pinceau(Color.FromArgb(0xF0, 0x16, 0x1B, 0x3D)), CornerRadius = new CornerRadius(20), Padding = new Thickness(16, 3, 16, 5), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(-60, 0, -60, 8), Child = t, IsHitTestVisible = false });
            if (vu) b.Dedans.Children.Add(new Border { Width = 58, Height = 58, CornerRadius = new CornerRadius(29), Background = Kit.Pinceau("#1FA463"), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(0, -22, 0, 0), Child = Kit.Signe(Kit.Coche, 34, Colors.White), IsHitTestVisible = false });
            return b;
        }

        // ───────────── 3. Je fais bouger ─────────────
        private void Bouge(int n, bool debut = false)
        {
            int tour = ++_tour; _pouls?.Stop(); M.Son.Taire(); Speech.Stop(); _c.Children.Clear();
            var e = _l.agir.etapes[n]; Fil();
            _c.Poser(Arrondi(e.image, 920, 517, 34), 340, 76);
            _c.Poser(new StackPanel { Width = 920, Children = { Kit.Texte(e.titre, 50, T.Contraste ? T.Accent : Kit.Couleur("#FFD23F"), 920, true, TextAlignment.Center), Kit.Texte(e.dit, 37, Colors.White, 920, false, TextAlignment.Center) } }, 340, 610);
            Retourner();
            var place = new[] { (40.0, 245.0, 290.0), (40.0, 580.0, 290.0), (1300.0, 120.0, 260.0), (1300.0, 415.0, 260.0) };
            for (int i = 0; i < _l.agir.etapes.Length && i < 4; i++)
            {
                int k = i; var s = _l.agir.etapes[i]; var (x, y, h) = place[i]; bool ici = i == n;
                var b = new AdoBouton(s.titre, 260, h, Kit.Pinceau(T.Carte), () => Bouge(k), T, 32);
                var im = Arrondi(s.image, 260, h - 92, 0); im.CornerRadius = new CornerRadius(30, 30, 0, 0); im.VerticalAlignment = VerticalAlignment.Top; b.Dedans.Children.Add(im);
                b.Dedans.Children.Add(new Grid { Height = 92, VerticalAlignment = VerticalAlignment.Bottom, IsHitTestVisible = false, Children = { Centre(Kit.Texte(s.titre, s.titre.Length > 15 ? 25 : 30, T.Encre, 240, true, TextAlignment.Center)) } });
                if (ici) { b.Corps.BorderBrush = Kit.Pinceau("#FFD23F"); b.Corps.BorderThickness = new Thickness(9); }
                _c.Poser(b, x, y);
            }
            Suivant(_l.debat != null && _l.debat.Length > 0 ? "Et moi ?" : "J'essaie", () => Aller(3));
            M.Dire((debut ? _l.agir.consigne + " " : "") + e.titre + ". " + e.dit);
            if (!string.IsNullOrEmpty(e.son)) Speech.WhenQuiet(() => { if (tour == _tour) M.Son.Jouer(e.son + ".mp3", .8); }, .8, 14);
            if (e.pouls > 0) Battre(e.pouls, tour);
        }
        /// <summary>Le cœur qui bat au rythme de l'activité : on le voit, et on l'entend une fois la phrase finie.</summary>
        private void Battre(int parMinute, int tour)
        {
            var ech = new ScaleTransform(1, 1, 60, 56);
            var coeur = Kit.Trace("M60,104 C10,68 4,40 12,24 C22,4 48,6 60,28 C72,6 98,4 108,24 C116,40 110,68 60,104 Z", Kit.Couleur("#E8484F"), Colors.White, 6); coeur.RenderTransform = ech;
            var g = new Canvas { Width = 230, Height = 130 }; g.Poser(coeur, 0, 6); g.Poser(Kit.Texte(parMinute.ToString(), 62, Colors.White, 110), 124, 26);
            _c.Poser(new Border { Background = Kit.Pinceau(Color.FromArgb(0xC0, 0x0D, 0x11, 0x30)), CornerRadius = new CornerRadius(36), Padding = new Thickness(18, 2, 10, 2), Child = g, IsHitTestVisible = false }, 362, 440);
            bool son = false; int n = 0; Speech.WhenQuiet(() => { if (tour == _tour) { son = true; M.Son.Jouer("coeur.mp3", .9); } }, .8, 14);
            _pouls = new DispatcherTimer(DispatcherPriority.Render) { Interval = TimeSpan.FromSeconds(60.0 / parMinute) };
            _pouls.Tick += (s, e) =>
            {
                if (tour != _tour) { (s as DispatcherTimer)?.Stop(); return; }
                var a = new DoubleAnimation(1, 1.16, TimeSpan.FromSeconds(12.0 / parMinute)) { AutoReverse = true, EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut } };
                ech.BeginAnimation(ScaleTransform.ScaleXProperty, a); ech.BeginAnimation(ScaleTransform.ScaleYProperty, a);
                if (son && n++ < 24) M.Son.Rejouer();
            };
            _pouls.Start();
        }

        // ───────────── 4. J'essaie (ou, pour les grandes questions, « et moi, j'en pense quoi ? ») ─────────────
        private void Essaie()
        {
            int tour = ++_tour; Speech.Stop(); _c.Children.Clear(); bool debat = _l.debat != null && _l.debat.Length > 0; int total = debat ? _l.debat.Length : _l.essais.Length;
            if (_question >= total) { Aller(4); return; }
            Fil(); Retourner();
            string q = debat ? _l.debat[_question].phrase : _l.essais[_question].question;
            _c.Poser(new Grid { Width = 930, Height = 170, Children = { Centre(Kit.Texte(q, q.Length > 48 ? 44 : 52, Colors.White, 930, true, TextAlignment.Center)) } }, 340, 70);
            var bas = new Grid { Width = 1200, Height = 160 }; _c.Poser(bas, 60, 720);
            AdoBouton suite = null;
            void Suite(string nom) { if (suite != null) _c.Children.Remove(suite); suite = Suivant(nom, () => { _question++; Essaie(); }); }
            Suite("Passer");
            void Reponse(string t, bool bien) { bas.Children.Clear(); bas.Children.Add(Panneau(1200, 160, Centre(Kit.Texte(t, t.Length > 90 ? 34 : 40, bien && !T.Contraste ? Kit.Couleur("#0F6B3E") : T.Encre, 1120, true, TextAlignment.Center)), bien && !T.Contraste ? Kit.Couleur("#DDF7E6") : (Color?)null)); Speech.Stop(); M.Dire(t); }
            if (debat)
            {
                var avis = new[] { ("D'accord", "#1FA463"), ("Pas d'accord", "#C2453F"), ("Je ne sais pas", "#5E6AA8") };
                for (int i = 0; i < 3; i++)
                {
                    var (nom, c) = avis[i]; var b = new AdoBouton(nom, 440, 380, T.Contraste ? Brushes.Black : Kit.Pinceau(c), () => { Reponse(_l.debat[_question].suite, false); Suite("La suite"); }, T);
                    b.Dedans.Children.Add(Centre(Kit.Texte(nom, 56, T.Contraste ? T.Accent : Colors.White, 400, true, TextAlignment.Center))); _c.Poser(b, 60 + i * 520, 280);
                }
                M.Dire(q + " Tu es d'accord ?"); return;
            }
            var es = _l.essais[_question]; int n = es.choix.Length; double w = n == 2 ? 600 : 440, pas = n == 2 ? 880 : 520;
            for (int i = 0; i < n; i++)
            {
                var ch = es.choix[i]; AdoBouton b = null;
                b = new AdoBouton(ch.texte, w, 400, Kit.Pinceau(T.Carte), () =>
                {
                    if (tour != _tour) return;
                    if (ch.juste) { b.Corps.BorderBrush = Kit.Pinceau("#1FA463"); b.Corps.BorderThickness = new Thickness(12); foreach (var o in _c.Children.OfType<AdoBouton>().Where(o => o.Uid == "choix")) { o.IsEnabled = false; o.Regarder(false); if (o != b) o.Opacity = .45; } Reponse(es.oui, true); Suite("La suite"); }
                    else { b.IsEnabled = false; b.Regarder(false); b.Opacity = .4; Reponse("Pas tout à fait. Regarde les autres réponses.", false); }
                }, T) { Uid = "choix" };
                var im = Choix(ch.image, w); double t = ch.texte.Length > 24 ? 36 : 44;
                if (im != null) { im.VerticalAlignment = VerticalAlignment.Top; b.Dedans.Children.Add(im); b.Dedans.Children.Add(new Grid { Height = 110, VerticalAlignment = VerticalAlignment.Bottom, IsHitTestVisible = false, Children = { Centre(Kit.Texte(ch.texte, ch.texte.Length > 24 ? 32 : 40, T.Encre, w - 30, true, TextAlignment.Center)) } }); }
                else b.Dedans.Children.Add(Centre(Kit.Texte(ch.texte, t + 10, T.Encre, w - 50, true, TextAlignment.Center)));
                _c.Poser(b, 60 + i * pas, 275);
            }
            string dernier = es.choix[n - 1].texte;
            M.Dire(q + " " + string.Join(", ", es.choix.Take(n - 1).Select(x => x.texte)) + ", ou " + dernier + " ?");
        }
        /// <summary>« e2 » : l'image de la deuxième étape ; « p3 » : le troisième point de la grande image, vu de près.</summary>
        private Border Choix(string quoi, double w)
        {
            if (string.IsNullOrEmpty(quoi)) return null;
            int i = quoi[1] - '1'; var coins = new CornerRadius(34, 34, 0, 0);
            if (quoi[0] == 'e') { var b = Arrondi(_l.agir.etapes[i].image, w, 290, 0); b.CornerRadius = coins; return b; }
            var s = Kit.Image("lecons/" + _l.image, 1600); if (s == null) return null;
            var p = _l.points[i]; double h = 300, l = h * w / 290; l = Math.Min(l, 640); h = l * 290 / w;
            var vue = new Rect(Math.Max(0, Math.Min(1600 - l, p.x - l / 2)) / 1600, Math.Max(0, Math.Min(900 - h, p.y - h / 2)) / 900, l / 1600, h / 900);
            return new Border { Width = w, Height = 290, CornerRadius = coins, IsHitTestVisible = false, Background = new ImageBrush(s) { Viewbox = vue, ViewboxUnits = BrushMappingMode.RelativeToBoundingBox, Stretch = Stretch.UniformToFill } };
        }

        // ───────────── 5. J'en parle ─────────────
        private void Parle()
        {
            Fil(); Retourner();
            _c.Poser(Kit.Texte("Je le dis à quelqu'un", 50, Colors.White, 920, true, TextAlignment.Center), 340, 84);
            for (int i = 0; i < _l.dire.Length && i < 3; i++)
            {
                string p = _l.dire[i]; var b = new AdoBouton(p, 920, 200, Kit.Pinceau(T.Carte), () => { Speech.Stop(); M.Dire(p); }, T);
                b.Dedans.Children.Add(Centre(Kit.Texte(p, p.Length > 44 ? 40 : 48, T.Encre, 850, true, TextAlignment.Center))); _c.Poser(b, 340, 175 + i * 235);
            }
            var avis = new[] { ("J'ai aimé", "J'ai bien aimé cette leçon.", 40.0, 245.0, "#1FA463"), ("Bof", "Bof, je n'ai pas trop aimé.", 40.0, 580.0, "#5E6AA8"), ("Encore", "", 1300.0, 245.0, "#C2358A") };
            foreach (var (nom, dit, x, y, c) in avis)
            {
                var b = new AdoBouton(nom, 260, 290, T.Contraste ? Brushes.Black : Kit.Pinceau(c), () => { if (dit == "") Aller(1); else { Speech.Stop(); M.Dire(dit); } }, T);
                b.Dedans.Children.Add(Centre(Kit.Texte(nom, 46, T.Contraste ? T.Accent : Colors.White, 230, true, TextAlignment.Center))); _c.Poser(b, x, y);
            }
            Suivant("Fini", () => M.Montrer(new ApprendreAdo(M, AdoDonnees.Lecons.familles.First(f => f.id == _l.famille))));
            M.Dire("Et toi, tu en penses quoi ?");
        }
    }
}

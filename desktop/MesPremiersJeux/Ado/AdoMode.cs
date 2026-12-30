using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Ado
{
    /// <summary>Une page du mode ado : un cadre de 1600 × 900.</summary>
    public abstract class AdoPage : Canvas
    {
        protected readonly AdoMode M;
        protected AdoTheme T => M.Theme;
        protected AdoPage(AdoMode m) { M = m; Width = 1600; Height = 900; }
        /// <summary>La page s'en va : elle arrête ce qu'elle a mis en route.</summary>
        public virtual void Quitter() { }
        /// <summary>Le regard, dans le cadre de la page.</summary>
        public virtual void Regard(Point p) { }

        protected AdoBouton Retour(Action fait, double x = 40, double y = 30)
        {
            var b = new AdoBouton("Retour", 260, 160, Kit.Pinceau(T.Contraste ? Colors.Black : Color.FromArgb(0xF2, 255, 255, 255)), fait, T);
            var c = T.Contraste ? T.Accent : T.Encre;
            b.Dedans.Children.Add(new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, Children = { Kit.Signe(Kit.Fleche, 52, c), Centre(Kit.Texte("Retour", 38, c)) } });
            return this.Poser(b, x, y);
        }
        protected static TextBlock Centre(TextBlock t) { t.VerticalAlignment = VerticalAlignment.Center; t.HorizontalAlignment = HorizontalAlignment.Center; return t; }

        protected AdoBouton Avancer(string nom, Action fait, double x = 1300, double y = 710, double w = 260, double h = 160)
        {
            var fond = T.Contraste ? T.Accent : Kit.Couleur("#FFD23F"); var encre = T.Contraste ? Colors.Black : Kit.Couleur("#161B3D");
            var b = new AdoBouton(nom, w, h, Kit.Pinceau(fond), fait, T, 38, true);
            b.Dedans.Children.Add(Centre(Kit.Texte(nom, nom.Length > 9 ? 34 : 38, encre, w - 24, true, TextAlignment.Center)));
            return this.Poser(b, x, y);
        }

        /// <summary>Une carte illustrée : l'image en haut, le nom dessous.</summary>
        protected AdoBouton Carte(string nom, string image, double x, double y, double w, double h, Action fait, string petit = null, Color? couleur = null)
        {
            double bas = petit == null ? 92 : 124; var c = couleur ?? T.Accent;
            var b = new AdoBouton(nom, w, h, Kit.Pinceau(T.Carte), fait, T);
            var haut = new Border { CornerRadius = new CornerRadius(34, 34, 0, 0), Height = h - bas - (T.Contraste ? 10 : 0), VerticalAlignment = VerticalAlignment.Top, Background = Kit.Pinceau(c), IsHitTestVisible = false };
            var src = image == null ? null : Kit.Image(image, 900);
            if (src != null) haut.Background = new ImageBrush(src) { Stretch = Stretch.UniformToFill };
            var texte = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            if (petit != null) texte.Children.Add(Kit.Texte(petit, 27, T.Contraste ? T.Accent : c, w - 40, true, TextAlignment.Center));
            texte.Children.Add(Kit.Texte(nom, nom.Length * 23 > w - 40 ? 32 : 40, T.Encre, w - 30, true, TextAlignment.Center));
            texte.HorizontalAlignment = HorizontalAlignment.Center;
            b.Dedans.Children.Add(haut);
            b.Dedans.Children.Add(new Grid { Height = bas, VerticalAlignment = VerticalAlignment.Bottom, IsHitTestVisible = false, Children = { texte } });
            return this.Poser(b, x, y);
        }

        protected void Titre(string t, double y = 28)
        {
            var b = Kit.Texte(t, 58, Colors.White, 940, true, TextAlignment.Center); this.Poser(b, 330, y);
        }
    }

    /// <summary>
    /// LE MODE ADO : un lieu à part, posé par-dessus l'application de l'enfant (qui est cachée, à l'arrêt, intacte dessous).
    /// Règle absolue : rien ici ne modifie l'état du mode enfant. Voir LISEZ-MOI.md, et la garde desktop/tools/cloison.py.
    /// </summary>
    public sealed class AdoMode
    {
        public readonly Grid Hote = new Grid { ClipToBounds = true };
        public readonly AdoReglages Reglages;
        public readonly AdoSon Son = new AdoSon();
        public readonly Func<bool> Garcon;
        public AdoTheme Theme => AdoTheme.Trouver(Reglages.Theme);
        public AdoPage Page { get; private set; }

        private readonly Image _fond = new Image { Stretch = Stretch.UniformToFill, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, IsHitTestVisible = false };
        private readonly Border _voile = new Border { IsHitTestVisible = false };
        private readonly Grid _plan = new Grid { Width = 1600, Height = 900 };
        private Point _regard; private bool _regardLa, _enAttente;

        public AdoMode(AdoReglages r, Func<bool> garcon)
        {
            Reglages = r; Garcon = garcon;
            RenderOptions.SetBitmapScalingMode(_fond, BitmapScalingMode.HighQuality);
            Hote.Children.Add(_fond); Hote.Children.Add(_voile); Hote.Children.Add(new Viewbox { Stretch = Stretch.Uniform, Child = _plan });
        }

        public void Ouvrir() { GazeFeed.Sample -= SurRegard; GazeFeed.Sample += SurRegard; Accueil(); }
        public void Fermer() { GazeFeed.Sample -= SurRegard; Page?.Quitter(); Page = null; _plan.Children.Clear(); _fond.Source = null; Son.Taire(); Speech.Stop(); }

        // ───────────── Où l'on va ─────────────
        public void Accueil() => Montrer(new AccueilAdo(this));
        public void Montrer(AdoPage p)
        {
            Page?.Quitter(); Speech.Stop(); Son.Taire();
            Page = p; _plan.Children.Clear(); _plan.Children.Add(p);
            p.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(180)));
        }

        /// <summary>Ce qu'il y a derrière la page, jusqu'aux bords de l'écran : le paysage du thème, plus ou moins voilé, ou une couleur.</summary>
        public void Fond(double voile = 0, Color? couleur = null, string image = null)
        {
            var t = Theme; bool uni = couleur != null || (t.Contraste && image == null);
            _fond.Source = uni ? null : Kit.Image(image ?? "themes/" + t.Id + ".jpg");
            Hote.Background = Kit.Pinceau(couleur ?? t.Fond);
            _voile.Background = uni ? null : Kit.Pinceau(Color.FromArgb((byte)(255 * voile), t.Fond.R, t.Fond.G, t.Fond.B));
        }

        // ───────────── La voix ─────────────
        public void Dire(string t) { if (!string.IsNullOrWhiteSpace(t)) Speech.SayAlways(t.Replace("« ", "").Replace(" »", "")); }
        public string Mot(JMot m) => AdoDonnees.Accorder(m.t[Math.Max(0, Math.Min(m.t.Length - 1, Reglages.Ton))], Garcon());

        // ───────────── Le regard : la cible regardée s'éclaire, les vagues de Détente suivent ─────────────
        private void SurRegard(Point ecran, bool valide)
        {
            lock (_plan) { _regard = ecran; _regardLa = valide; if (_enAttente) return; _enAttente = true; }
            Hote.Dispatcher.BeginInvoke(new Action(() =>
            {
                Point p; bool la; lock (_plan) { p = _regard; la = _regardLa; _enAttente = false; }
                if (Page == null || !Hote.IsVisible || GazeTargets.ModalRoot != Hote) return;
                try
                {
                    var q = _plan.PointFromScreen(p);
                    if (la) Page.Regard(q);
                    foreach (var b in Boutons(Page)) b.Regarder(b.IsMouseOver || (la && b.IsVisible && b.IsEnabled && new Rect(b.TranslatePoint(new Point(0, 0), _plan), new Size(b.ActualWidth, b.ActualHeight)).Contains(q)));
                }
                catch (InvalidOperationException) { /* la fenêtre n'est pas à l'écran */ }
            }), System.Windows.Threading.DispatcherPriority.Input);
        }
        private static IEnumerable<AdoBouton> Boutons(Panel p)
        {
            foreach (UIElement e in p.Children) { if (e is AdoBouton b) yield return b; else if (e is Panel q) foreach (var c in Boutons(q)) yield return c; }
        }
    }
}

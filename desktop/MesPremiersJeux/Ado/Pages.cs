using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Shapes;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Ado
{
    /// <summary>L'accueil : quatre lieux dans les coins, le paysage et l'heure au milieu (le regard s'y repose, rien ne s'y déclenche).</summary>
    public sealed class AccueilAdo : AdoPage
    {
        private readonly TextBlock _heure, _jour; private readonly System.Windows.Threading.DispatcherTimer _tic;
        public AccueilAdo(AdoMode m) : base(m)
        {
            m.Fond();
            Carte("Parler", "accueil/parler.jpg", 60, 120, 400, 350, () => m.Montrer(new ParlerAdo(m)));
            Carte("Apprendre", "accueil/apprendre.jpg", 1140, 120, 400, 350, () => m.Montrer(new ApprendreAdo(m)));
            Carte("Détente", "accueil/detente.jpg", 60, 520, 400, 350, () => m.Montrer(new DetenteAdo(m)));
            Carte("Mon univers", "accueil/univers.jpg", 1140, 520, 400, 350, () => m.Montrer(new UniversAdo(m)));
            _heure = this.Poser(Kit.Texte("", 112, Colors.White, 640, true, TextAlignment.Center), 480, 4);
            _jour = this.Poser(Kit.Texte("", 36, Colors.White, 640, true, TextAlignment.Center), 480, 128);
            _tic = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(10) }; _tic.Tick += (s, e) => Heure(); _tic.Start(); Heure();
        }
        private void Heure() { var d = DateTime.Now; _heure.Text = d.ToString("HH:mm"); _jour.Text = d.ToString("dddd d MMMM", new CultureInfo("fr-FR")); }
        public override void Quitter() => _tic.Stop();
    }

    /// <summary>Mon univers : l'ado choisit son décor et sa façon de parler, tout seul.</summary>
    public sealed class UniversAdo : AdoPage
    {
        public UniversAdo(AdoMode m) : base(m)
        {
            m.Fond(.45); Retour(m.Accueil); Titre("Mon univers");
            for (int i = 0; i < 6; i++)
            {
                var t = AdoTheme.Tous[i]; double x = 340 + (i % 3) * 412, y = 130 + (i / 3) * 385;
                var b = Carte(t.Nom, t.Contraste ? null : "themes/" + t.Id + ".jpg", x, y, 380, 350, () => { m.Reglages.Theme = t.Id; m.Reglages.Garder(); m.Montrer(new UniversAdo(m)); m.Dire(t.Nom); }, null, t.Contraste ? Colors.Black : (Color?)null);
                if (t.Contraste) b.Dedans.Children.Add(new TextBlock { Text = "Aa", FontFamily = Kit.Police, FontWeight = FontWeights.Bold, FontSize = 130, Foreground = Kit.Pinceau("#FFE600"), HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 34, 0, 0), IsHitTestVisible = false });
                if (t.Id == T.Id) b.Dedans.Children.Add(new Border { Width = 74, Height = 74, CornerRadius = new CornerRadius(37), Background = Kit.Pinceau("#1FA463"), HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(14), IsHitTestVisible = false, Child = Kit.Signe(Kit.Coche, 44, Colors.White) });
            }
            Avancer("Ma façon de parler", () => m.Montrer(new TonAdo(m)), 40, 650, 260, 215);
        }
    }

    /// <summary>Le ton des phrases : posé, normal ou cool. Chacun s'essaie avec un exemple.</summary>
    public sealed class TonAdo : AdoPage
    {
        public static readonly string[] Noms = { "Posé", "Normal", "Cool" };
        public TonAdo(AdoMode m, bool dit = false) : base(m)
        {
            m.Fond(.6); Retour(() => m.Montrer(new UniversAdo(m))); Titre("Ma façon de parler");
            var ex = AdoDonnees.Mots.SelectMany(p => p.cases).FirstOrDefault(c => !c.seul && c.t.Length == 3 && c.t.Distinct().Count() == 3 && c.l == "J'ai faim") ?? AdoDonnees.Mots[0].cases[0];
            for (int i = 0; i < 3; i++)
            {
                int k = i; string phrase = AdoDonnees.Accorder(ex.t[k], m.Garcon()); bool choisi = m.Reglages.Ton == k;
                var fond = choisi ? (T.Contraste ? T.Accent : Kit.Couleur("#FFD23F")) : T.Carte; var encre = choisi ? (T.Contraste ? Colors.Black : Kit.Couleur("#161B3D")) : T.Encre;
                var b = new AdoBouton(Noms[k], 380, 480, Kit.Pinceau(fond), () => { m.Reglages.Ton = k; m.Reglages.Garder(); m.Montrer(new TonAdo(m)); m.Dire(phrase); }, T);
                b.Dedans.Children.Add(new StackPanel { VerticalAlignment = VerticalAlignment.Center, Children = { Kit.Texte(Noms[k], 60, encre, 340, true, TextAlignment.Center), new Border { Height = 28 }, Kit.Texte("« " + phrase + " »", 36, encre, 330, false, TextAlignment.Center) } });
                this.Poser(b, 340 + i * 412, 250);
            }
        }
    }

    /// <summary>Parler : les pages de mots, puis les cases. La phrase dite s'écrit en haut ; la regarder l'affiche en grand.</summary>
    public sealed class ParlerAdo : AdoPage
    {
        private readonly JPage _page; private readonly int _debut; private AdoBouton _bande; private TextBlock _dit; private string _phrase; private int _pictoDit;
        public ParlerAdo(AdoMode m, JPage page = null, int debut = 0, string phrase = null, int picto = 0) : base(m)
        {
            _page = page; _debut = debut; m.Fond(.6);
            Retour(() => { if (page == null) m.Accueil(); else m.Montrer(new ParlerAdo(m, null, 0, _phrase, _pictoDit)); });
            int n = page == null ? AdoDonnees.Mots.Length : page.cases.Length, par = m.Reglages.Cases;
            var (col, lig, w, h, dx, dy) = par == 4 ? (2, 2, 590.0, 325.0, 620.0, 353.0) : par == 6 ? (3, 2, 382.0, 325.0, 413.0, 353.0) : (4, 3, 284.0, 214.0, 311.0, 233.0);
            for (int i = 0; i < par && debut + i < n; i++)
            {
                double x = 340 + (i % col) * dx, y = 192 + (i / col) * dy;
                if (page == null) { var g = AdoDonnees.Mots[debut + i]; Case(g.nom, g.cases[0].picto, Kit.Couleur(g.couleur), x, y, w, h, () => { m.Montrer(new ParlerAdo(m, g, 0, _phrase, _pictoDit)); m.Dire(g.nom); }, true); }
                else { var c = page.cases[debut + i]; Case(AdoDonnees.Accorder(c.l, m.Garcon()), c.picto, Kit.Couleur(page.couleur), x, y, w, h, () => Choisir(c), false); }
            }
            if (n > par)
            {
                int suite = debut + par < n ? debut + par : 0;
                Avancer(suite == 0 ? "Début" : "La suite", () => m.Montrer(new ParlerAdo(m, page, suite, _phrase, _pictoDit)), 40, 650, 260, 215);
                this.Poser(Kit.Texte((debut / par + 1) + " / " + ((n + par - 1) / par), 34, Colors.White, 260, true, TextAlignment.Center), 40, 600);
            }
            Bande(phrase, picto, page?.nom ?? "Parler");
        }

        private void Bande(string phrase, int picto, string titre)
        {
            _bande = new AdoBouton("La phrase en grand", 1090, 132, Kit.Pinceau(T.Contraste ? Colors.Black : Color.FromArgb(0xF2, 255, 255, 255)), () => { if (_phrase != null) M.Montrer(new PhraseAdo(M, _phrase, _pictoDit, () => M.Montrer(new ParlerAdo(M, _page, _debut, _phrase, _pictoDit)))); }, T, 34);
            _dit = Centre(Kit.Texte("", 46, T.Encre, 1040, true, TextAlignment.Center)); _bande.Dedans.Children.Add(_dit); this.Poser(_bande, 340, 30);
            Ecrire(phrase, picto, titre);
        }
        private void Ecrire(string phrase, int picto, string titre = null)
        {
            _phrase = phrase; _pictoDit = picto; _dit.Text = phrase ?? titre; _dit.FontSize = (phrase ?? titre).Length > 42 ? 36 : 46; _dit.LineHeight = _dit.FontSize * 1.18;
            _bande.IsEnabled = phrase != null; _bande.Corps.Opacity = phrase != null ? 1 : .82;
        }
        private void Choisir(JMot c) { var p = M.Mot(c); Ecrire(p, c.picto); Speech.Stop(); M.Dire(p); }

        private void Case(string nom, int picto, Color c, double x, double y, double w, double h, Action fait, bool page)
        {
            var b = new AdoBouton(nom, w, h, Kit.Pinceau(page && !T.Contraste ? c : T.Carte), fait, T, h > 250 ? 38 : 30);
            double bas = h > 250 ? 92 : 62, im = h - bas - (h > 250 ? 42 : 34); bool blanc = page && !T.Contraste;
            var rond = new Border { Width = im + 14, Height = im + 14, CornerRadius = new CornerRadius(30), Background = Brushes.White, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(0, h > 250 ? 18 : 10, 0, 0), IsHitTestVisible = false, Child = new Image { Source = Kit.Image("pictos/" + picto + ".png"), Margin = new Thickness(7) } };
            RenderOptions.SetBitmapScalingMode(rond.Child, BitmapScalingMode.HighQuality);
            if (!blanc) b.Dedans.Children.Add(new Border { Height = h > 250 ? 12 : 8, CornerRadius = new CornerRadius(h > 250 ? 6 : 4), Background = Kit.Pinceau(c), VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(w * .3, 0, w * .3, h > 250 ? 8 : 7), IsHitTestVisible = false });
            b.Dedans.Children.Add(rond);
            double t = h > 250 ? 40 : 30; if (nom.Length * t * .56 > w - 24) t = Math.Max(24, (w - 24) / (nom.Length * .56));
            b.Dedans.Children.Add(new Grid { Height = bas, VerticalAlignment = VerticalAlignment.Bottom, Margin = new Thickness(0, 0, 0, h > 250 ? 0 : 10), IsHitTestVisible = false, Children = { Centre(Kit.Texte(nom, t, blanc ? Colors.White : T.Encre, w - 16, true, TextAlignment.Center)) } });
            this.Poser(b, x, y);
        }
    }

    /// <summary>La phrase en très grand, à montrer à quelqu'un.</summary>
    public sealed class PhraseAdo : AdoPage
    {
        public PhraseAdo(AdoMode m, string phrase, int picto, Action retour) : base(m)
        {
            m.Fond(0, T.Contraste ? Colors.Black : Colors.White); Retour(retour);
            if (!T.Contraste) ((AdoBouton)Children[0]).Corps.Background = Kit.Pinceau("#E9ECF6");
            if (picto > 0) this.Poser(new Border { Width = 260, Height = 260, CornerRadius = new CornerRadius(40), Background = Brushes.White, Child = new Image { Source = Kit.Image("pictos/" + picto + ".png"), Margin = new Thickness(10) } }, 670, 70);
            double t = phrase.Length > 70 ? 74 : phrase.Length > 36 ? 96 : 124;
            this.Poser(new Grid { Width = 1480, Height = 320, Children = { Centre(Kit.Texte(phrase, t, T.Encre, 1480, true, TextAlignment.Center)) } }, 60, 345);
            Avancer("Répéter", () => { Speech.Stop(); m.Dire(phrase); });
        }
    }

    /// <summary>Détente : un paysage, un son calme, et des ronds dans l'eau là où l'on regarde. Rien à réussir.</summary>
    public sealed class DetenteAdo : AdoPage
    {
        private static readonly (string Id, string Nom)[] Lieux = { ("mer", "La mer"), ("foret", "La forêt, la nuit"), ("espace", "L'espace"), ("pluie", "La pluie") };
        private readonly bool _dedans; private Point _dernier = new Point(-999, -999); private DateTime _quand; private readonly Canvas _ronds = new Canvas { IsHitTestVisible = false };

        public DetenteAdo(AdoMode m, int lieu = -1) : base(m)
        {
            _dedans = lieu >= 0;
            if (!_dedans)
            {
                m.Fond(.5); Retour(m.Accueil); Titre("Détente");
                for (int i = 0; i < 4; i++) { int k = i; Carte(Lieux[i].Nom, "detente/" + Lieux[i].Id + ".jpg", 340 + (i % 2) * 620, 130 + (i / 2) * 385, 580, 350, () => m.Montrer(new DetenteAdo(m, k))); }
                return;
            }
            m.Fond(0, null, "detente/" + Lieux[lieu].Id + ".jpg"); Children.Add(_ronds);
            Retour(() => m.Montrer(new DetenteAdo(m))).Corps.Opacity = .7;
            m.Son.Jouer(Lieux[lieu].Id + ".mp3", .55, true);
        }

        public override void Regard(Point p)
        {
            if (!_dedans || (p - _dernier).Length < 46 || (DateTime.Now - _quand).TotalMilliseconds < 110 || _ronds.Children.Count > 14) return;
            _dernier = p; _quand = DateTime.Now;
            var e = new Ellipse { Width = 60, Height = 60, Stroke = Brushes.White, StrokeThickness = 3, RenderTransformOrigin = new Point(.5, .5), RenderTransform = new ScaleTransform(.3, .3) };
            _ronds.Poser(e, p.X - 30, p.Y - 30);
            var d = TimeSpan.FromSeconds(1.9); var a = new DoubleAnimation(.3, 4.2, d) { EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut } };
            e.RenderTransform.BeginAnimation(ScaleTransform.ScaleXProperty, a); e.RenderTransform.BeginAnimation(ScaleTransform.ScaleYProperty, a);
            var o = new DoubleAnimation(.75, 0, d); o.Completed += (s, ev) => _ronds.Children.Remove(e); e.BeginAnimation(OpacityProperty, o);
        }
    }

    /// <summary>Apprendre : les cinq familles, puis leurs matières.</summary>
    public sealed class ApprendreAdo : AdoPage
    {
        private static readonly Random Sort = new Random();
        public static IEnumerable<JLecon> Ouvertes(AdoMode m) => AdoDonnees.Lecons.lecons.Where(l => m.Reglages.Sensibles || !l.sensible);

        public ApprendreAdo(AdoMode m, JFamille f = null) : base(m)
        {
            m.Fond(.6);
            if (f == null)
            {
                Retour(m.Accueil); Titre("Apprendre"); int i = 0;
                foreach (var g in AdoDonnees.Lecons.familles) { var premiere = Ouvertes(m).First(l => l.famille == g.id); var ici = g; Carte(g.nom, "lecons/" + premiere.image, 340 + (i % 3) * 412, 130 + (i / 3) * 385, 380, 350, () => { m.Montrer(new ApprendreAdo(m, ici)); m.Dire(ici.nom); }, null, Kit.Couleur(g.couleur)); i++; }
                Carte("Surprends-moi", null, 340 + 2 * 412, 130 + 385, 380, 350, () => { var t = Ouvertes(m).ToList(); Ouvrir(m, t[Sort.Next(t.Count)]); }, null, Kit.Couleur("#FF7A5C")).Dedans.Children.Add(new TextBlock { Text = "?", FontFamily = Kit.Police, FontWeight = FontWeights.Bold, FontSize = 170, Foreground = Brushes.White, HorizontalAlignment = HorizontalAlignment.Center, IsHitTestVisible = false });
                return;
            }
            Retour(() => m.Montrer(new ApprendreAdo(m))); Titre(f.nom);
            var L = Ouvertes(m).Where(l => l.famille == f.id).ToList();
            for (int i = 0; i < L.Count; i++) { var l = L[i]; Carte(l.titre, "lecons/" + l.image, 340 + (i % 2) * 620, 130 + (i / 2) * 385, 580, 350, () => Ouvrir(m, l), l.matiere, Kit.Couleur(l.couleur)); }
        }
        public static void Ouvrir(AdoMode m, JLecon l) => m.Montrer(new LeconAdo(m, l));
    }
}

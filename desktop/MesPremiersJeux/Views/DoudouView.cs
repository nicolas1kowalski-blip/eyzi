using System;
using System.Globalization;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using System.Windows.Threading;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
using MesPremiersJeux.Lib;
using MesPremiersJeux.Lib.Capteurs;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// 🧸 MON DOUDOU : la peluche de l'enfant, en 3D, qui fait ce que fait la vraie. Le capteur glissé dedans dit comment
    /// elle est tenue et ce qui lui arrive. Sans capteur, l'enfant la fait vivre avec ses yeux : la regarder, c'est lui dire
    /// bonjour, puis lui donner une idée ; les cases, rangées par familles, sont ce qu'on peut lui demander (saluer, manger, surfer, mettre ses lunettes…), et chacune montre
    /// SON doudou en train de la faire. Quand personne ne s'en occupe, tout se pose, même la cape.
    /// </summary>
    public sealed class DoudouView : UserControl
    {
        private static readonly Brush Dark = Gele(0x3B, 0x2A, 0x5A);
        private static Brush Gele(byte r, byte g, byte b) { var x = new SolidColorBrush(Color.FromRgb(r, g, b)); x.Freeze(); return x; }
        private readonly Border _cadre;
        private readonly TextBlock _attente = new TextBlock { FontSize = 30, FontWeight = FontWeights.Bold, Foreground = Gele(0x7A, 0x5A, 0x66), TextAlignment = TextAlignment.Center, TextWrapping = TextWrapping.Wrap, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(40), Text = "Il arrive…" };
        private WebView2 _vue;
        private bool _pret, _montre, _enCours, _dort;
        private Settings _s;
        private Doudou3D.Calage _calage;
        private DateTime _calme = DateTime.MaxValue, _vuDepuis = DateTime.MinValue, _salue = DateTime.MinValue, _pose = DateTime.MinValue;
        private readonly DispatcherTimer _temps = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };

        public DoudouView()
        {
            Background = Gele(0xEB, 0xD8, 0xCD);
            var g = new Grid();
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(2.1, GridUnitType.Star) });
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            _cadre = new Border { Child = _attente };
            // au-dessus de lui, pour l'adulte : le code de son doudou à soi, et les messages (posés sur l'image, ils passeraient derrière)
            var gauche = new Grid(); gauche.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto }); gauche.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            var haut = new StackPanel(); Gaze.GazeTargets.SetParentOnly(haut, true); haut.Children.Add(_avis); haut.Children.Add(Bandeau()); gauche.Children.Add(haut);
            Grid.SetRow(_cadre, 1); gauche.Children.Add(_cadre);
            g.Children.Add(gauche);
            var droite = new Grid { Margin = new Thickness(0, 12, 16, 12) };
            droite.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            droite.RowDefinitions.Add(new RowDefinition { Height = new GridLength(122) });
            droite.Children.Add(_cases);
            _bas.Margin = new Thickness(0, 0, 134, 0);      // en bas à droite, la place de « Parler »
            Grid.SetRow(_bas, 1); droite.Children.Add(_bas);
            Grid.SetColumn(droite, 1);
            g.Children.Add(droite);
            Content = g;
            Cases();

            _temps.Tick += (s, e) => Ecouter();
            _temps.Tick += (s, e) => { if (DateTime.Now > _calme) { _calme = DateTime.MaxValue; if (!_dort) Faire("dodo"); } };
            Doudou3D.Change += () => Dispatcher.BeginInvoke(new Action(() => { _portraits = Doudou3D.Portraits(); Cases(); MontrerBandeau(); if (_vue?.CoreWebView2 != null) Charger(); }));
            IsVisibleChanged += (s, e) => { if (IsVisible) Entrer(); else Sortir(); };
        }

        // ------------------------------------------------------------------ « ce n'est pas mon doudou » : son code, ici même
        private readonly Border _avis = new Border { Background = Gele(0x3B, 0x2A, 0x5A), CornerRadius = new CornerRadius(16), Padding = new Thickness(18, 10, 18, 10), Margin = new Thickness(14, 10, 14, 0), Visibility = Visibility.Collapsed };
        private readonly Border _bandeau = new Border { Background = Brushes.White, CornerRadius = new CornerRadius(18), Padding = new Thickness(18, 12, 18, 12), Margin = new Thickness(14, 10, 14, 10), Visibility = Visibility.Collapsed };
        private readonly TextBlock _dit = new TextBlock { FontSize = 18, Foreground = Dark, TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 0, 0, 8) };
        private readonly TextBox _code = new TextBox { FontSize = 20, Width = 330, MaxLength = 40, CharacterCasing = CharacterCasing.Upper, Padding = new Thickness(10, 8, 10, 8), VerticalContentAlignment = VerticalAlignment.Center };
        private Button _mettre;

        private UIElement Bandeau()
        {
            Button B(string t, Brush fond, Brush encre) => new Button { Content = new TextBlock { Text = t, FontSize = 18, FontWeight = FontWeights.Bold, Foreground = encre, Margin = new Thickness(16, 8, 16, 8) }, Background = fond, BorderThickness = new Thickness(0), Margin = new Thickness(10, 0, 0, 0), Cursor = System.Windows.Input.Cursors.Hand };
            _mettre = B("Mettre mon doudou", Gele(0x5B, 0x3F, 0xD0), Brushes.White); _mettre.Click += async (s, e) => await Mettre();
            var non = B("Je n'ai pas de code", Gele(0xF0, 0xEA, 0xFA), Dark); non.Click += (s, e) => { _bandeau.Visibility = Visibility.Collapsed; var r = Settings.Load(); r.DoudouSansCode = true; r.Save(); SansCode?.Invoke(); };
            _code.KeyDown += async (s, e) => { if (e.Key == System.Windows.Input.Key.Enter) { e.Handled = true; await Mettre(); } };
            var l = new WrapPanel(); l.Children.Add(_code); l.Children.Add(_mettre); l.Children.Add(non);
            var p = new StackPanel(); p.Children.Add(_dit); p.Children.Add(l); _bandeau.Child = p;
            return _bandeau;
        }

        /// <summary>L'ourson de tout le monde, et on n'a pas dit qu'on n'avait pas de code ; ou un doudou d'avant, qui a appris de nouvelles choses.</summary>
        private void MontrerBandeau()
        {
            bool vieux = Doudou3D.SansCode;
            _dit.Text = vieux ? "Votre doudou a appris de nouvelles choses. Entrez son code encore une fois : ensuite, il se mettra à jour tout seul." : "C'est l'ourson d'Eyzi, le doudou de tout le monde. Vous avez reçu un code pour le vôtre ? Entrez-le ici.";
            _bandeau.Visibility = vieux || (!Doudou3D.ALeSien && !Settings.Load().DoudouSansCode) ? Visibility.Visible : Visibility.Collapsed;
        }

        private async System.Threading.Tasks.Task Mettre()
        {
            if (!_mettre.IsEnabled) return;
            _mettre.IsEnabled = false; _dit.Text = "Je vais le chercher…";
            try { var nom = await Doudou3D.Installer(_code.Text); _code.Text = ""; _bandeau.Visibility = Visibility.Collapsed; Avis("✅ « " + nom + " » est arrivé. Il est aussi sur l'accueil."); }
            catch (Exception ex) { _dit.Text = ex.Message; }
            finally { _mettre.IsEnabled = true; }
        }
        /// <summary>Pour les essais : comme l'adulte qui tape le code et touche le bouton.</summary>
        internal async System.Threading.Tasks.Task<string> EssayerCode(string code) { _code.Text = code; await Mettre(); return _bandeau.IsVisible ? _dit.Text : ((_avis.Child as TextBlock)?.Text ?? ""); }
        /// <summary>« Je n'ai pas de code » : à garder dans les réglages de la fenêtre aussi.</summary>
        internal static event Action SansCode;

        private readonly DispatcherTimer _finAvis = new DispatcherTimer { Interval = TimeSpan.FromSeconds(12) };
        /// <summary>Un message pour l'adulte, au-dessus de l'image.</summary>
        internal void Avis(string texte)
        {
            _avis.Child = new TextBlock { Text = texte, FontSize = 18, Foreground = Brushes.White, TextWrapping = TextWrapping.Wrap }; Emoji.FixTree(_avis);
            _avis.Visibility = Visibility.Visible; _finAvis.Stop(); _finAvis.Tick -= FinAvis; _finAvis.Tick += FinAvis; _finAvis.Start();
        }
        private void FinAvis(object s, EventArgs e) { _finAvis.Stop(); _avis.Visibility = Visibility.Collapsed; }

        /// <summary>Cinq familles, quatre cases dans chacune : tout est à deux regards, et chaque case reste toujours à la même place.</summary>
        private static readonly (string Nom, string Photo, string Emoji, string Dit, (string Geste, string Emoji, string Texte, string Dit)[] Cases)[] Familles =
        {
            ("Tendresse", "calin", "🤗", "Tout doux !", new[] { ("coucou", "👋", "Coucou", "Coucou !"), ("bisou", "😘", "Bisou", "Un gros bisou !"), ("calin", "🤗", "Câlin", "Un gros câlin !"), ("dodo", "😴", "Dodo", "Chut… il dort.") }),
            ("Aventure", "surf", "😎", "À l'aventure !", new[] { ("mange", "😋", "Miam", "Miam, il a faim !"), ("surf", "😎", "Surf", "Il va surfer sur la vague !"), ("boomerang", "🌀", "Boomerang", "Le boomerang… il revient !"), ("copain", "🐾", "Le copain", "Oh, un kangourou !") }),
            ("Il bouge", "danse", "🎵", "Il bouge !", new[] { ("danse", "🎵", "Danse", "On danse !"), ("tourne", "🌀", "Tourne", "Il tourne, il tourne !"), ("galipette", "🎪", "Galipette", "Et hop, une galipette !"), ("super", "🚀", "Super-doudou", "Super-doudou s'envole !") }),
            ("Il rigole", "saute", "😂", "Il rigole !", new[] { ("saute", "⭐", "Youpi", "Youpi !"), ("bravo", "👏", "Bravo", "Bravo !"), ("cache", "👀", "Coucou-caché", "Où il est ? Coucou !"), ("rigole", "😂", "Rigole", "Oh, il rigole !") }),
            ("Il s'habille", "lunettes", "👕", "On l'habille !", new[] { ("lunettes", "😎", "Lunettes", "Ses lunettes de soleil !"), ("casquette", "🧢", "Casquette", "Sa casquette !"), ("chapeau", "⭐", "Chapeau", "Son chapeau !"), ("tout", "🎬", "Le spectacle", "Le spectacle commence !") }),
        };
        private readonly UniformGrid _cases = new UniformGrid { Columns = 1, Rows = 4 };
        private readonly Grid _bas = new Grid();
        private int _famille = -1, _surprise;
        private System.Collections.Generic.Dictionary<string, System.Windows.Media.Imaging.BitmapSource> _portraits = new System.Collections.Generic.Dictionary<string, System.Windows.Media.Imaging.BitmapSource>();

        private static Button Case(UIElement image, string texte)
        {
            var st = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            st.Children.Add(image);
            st.Children.Add(new TextBlock { Text = texte, FontSize = 44, FontWeight = FontWeights.Bold, Foreground = Dark, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(18, 0, 0, 0) });
            Emoji.FixTree(st);
            return new Button { Style = (Style)Application.Current.Resources["MenuTile"], Width = double.NaN, Height = double.NaN, Margin = new Thickness(8), Content = new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, Margin = new Thickness(12, 5, 12, 5), Child = st } };
        }

        private UIElement Photo(string geste, string emoji) => _portraits.TryGetValue(geste, out var b)
            ? (UIElement)new Border { Width = 150, Height = 132, Child = new Image { Source = b, Stretch = Stretch.Uniform } }
            : new Viewbox { Height = 96, Child = Art.Visual("", emoji, 120) };

        /// <summary>Les familles, ou les quatre cases de l'une d'elles ; toujours avec lui en photo (ou un emoji, pour un doudou d'avant).</summary>
        private void Cases()
        {
            _cases.Children.Clear(); _bas.Children.Clear();
            if (_famille < 0)
            {
                for (int i = 0; i < Familles.Length; i++)
                {
                    var f = Familles[i]; int n = i;
                    bool australie = f.Nom == "Aventure" && Doudou3D.Pays == "australie";
                    var c = Case(Photo(f.Photo, f.Emoji), australie ? "Australie" : f.Nom);
                    c.Click += (s, e) => { Speech.Say(australie ? "En Australie !" : f.Dit); _famille = n; Cases(); };
                    if (i < 4) _cases.Children.Add(c); else _bas.Children.Add(c);
                }
                return;
            }
            foreach (var (geste, emoji, texte, dit) in Familles[_famille].Cases)
            {
                var c = Case(Photo(geste, emoji), texte);
                if (_apres == geste) c.Opacity = 0.55;
                c.Click += (s, e) => { _demande = geste; if (geste == "tout") { Speech.Say(dit); Spectacle(); } else Faire(geste); try { Usage.Count("doudou:" + geste); } catch { } };
                _cases.Children.Add(c);
            }
            var retour = Case(new TextBlock { Text = "⬅", FontSize = 52, Foreground = Dark, VerticalAlignment = VerticalAlignment.Center }, "Retour");
            retour.Click += (s, e) => { _famille = -1; Cases(); };
            _bas.Children.Add(retour);
        }

        private void Entrer()
        {
            _s = Settings.Load();
            _calage = Doudou3D.Calage.De(Doudou3D.LirePose(_s.DoudouDebout), Doudou3D.LirePose(_s.DoudouDos));
            Ecouter(); _joue = _spectacle = _dort = false; _apres = _demande = ""; _calme = DateTime.MaxValue; _vuDepuis = DateTime.MinValue; _famille = -1; _surprise = 0;
            _portraits = Doudou3D.Portraits(); Cases(); MontrerBandeau(); _ = Doudou3D.Actualiser();
            Doudou.Sent += Sentir; Doudou.Arrive += Geste; Gaze.GazeFeed.Sample += Regard; _temps.Start();
            if (_vue == null) Brancher(); else if (_vue.CoreWebView2 != null && !_montre) Charger();
        }

        private bool? _sourd;
        /// <summary>Ses sons se taisent quand Eyzi se tait (un appel, la tablette qui écoute, le tableau de communication), et quand on s'en va.</summary>
        private void Ecouter() { var tais = !IsVisible || SoundFx.Hold; if (tais == _sourd || _vue?.CoreWebView2 == null) return; _sourd = tais; try { _vue.CoreWebView2.IsMuted = tais; } catch { } Envoyer("{\"t\":\"silence\",\"oui\":\"" + (tais ? "1" : "0") + "\"}"); }

        private void Sortir() { Ecouter(); _apres = _demande = ""; Doudou.Sent -= Sentir; Doudou.Arrive -= Geste; Gaze.GazeFeed.Sample -= Regard; _temps.Stop(); }

        private async void Brancher()
        {
            if (_enCours) return;
            _enCours = true;
            try
            {
                var v = new WebView2 { DefaultBackgroundColor = System.Drawing.Color.FromArgb(0xEB, 0xD8, 0xCD), Visibility = Visibility.Visible };
                var pile = new Grid(); _cadre.Child = null; pile.Children.Add(_attente); pile.Children.Add(v); _cadre.Child = pile;
                await v.EnsureCoreWebView2Async(await Appels.Environnement());
                var c = v.CoreWebView2;
                c.Settings.AreDefaultContextMenusEnabled = false; c.Settings.AreDevToolsEnabled = false; c.Settings.IsZoomControlEnabled = false; c.Settings.IsStatusBarEnabled = false;
                c.PermissionRequested += (o, e) => e.State = CoreWebView2PermissionState.Deny;
                c.NavigationStarting += (o, e) => { if (!e.Uri.StartsWith("https://doudou.eyzi/", StringComparison.Ordinal)) e.Cancel = true; };
                c.NewWindowRequested += (o, e) => e.Handled = true;
                c.WebMessageReceived += (o, e) => Recevoir(e.TryGetWebMessageAsString());
                c.ProcessFailed += (o, e) => { Log.Write("doudou", "La page s'est arrêtée : " + e.ProcessFailedKind); _pret = _montre = false; Dispatcher.BeginInvoke(new Action(() => { try { c.Reload(); } catch { } }), DispatcherPriority.Background); };
                c.SetVirtualHostNameToFolderMapping("doudou.eyzi", System.IO.Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Doudou3D"), CoreWebView2HostResourceAccessKind.Allow);
                _vue = v;
                Charger();
            }
            catch (WebView2RuntimeNotFoundException) { _attente.Text = "Pour voir le doudou, il faut « WebView2 Runtime » de Microsoft sur cette tablette."; }
            catch (Exception ex) { Log.Write("doudou", "Page : " + ex.Message); _attente.Text = "Le doudou ne peut pas s'afficher sur cette tablette."; }
            finally { _enCours = false; }
        }

        /// <summary>Le dossier du fichier se donne AVANT d'ouvrir la page : une page déjà ouverte ne voit pas un dossier ajouté après.</summary>
        private void Charger()
        {
            try
            {
                _pret = _montre = false; _attente.Text = "Il arrive…"; _vue.Visibility = Visibility.Visible;
                _fichier = Doudou3D.Fichier;
                _vue.CoreWebView2.SetVirtualHostNameToFolderMapping("fichier.eyzi", System.IO.Path.GetDirectoryName(_fichier), CoreWebView2HostResourceAccessKind.Allow);
                _vue.CoreWebView2.Navigate("https://doudou.eyzi/app.html?" + DateTime.Now.Ticks);
            }
            catch (Exception ex) { Log.Write("doudou", "Page : " + ex.Message); }
        }
        private string _fichier = "";

        private void Ouvrir() => Envoyer("{\"t\":\"ouvrir\",\"q\":\"0.7\",\"decor\":\"" + (Settings.Load().DoudouDecor ? "1" : "0") + "\",\"habits\":\"" + new string((Settings.Load().DoudouHabits ?? "").Where(x => x == ',' || (x >= 'a' && x <= 'z')).ToArray()) + "\",\"adresse\":\"https://fichier.eyzi/" + System.IO.Path.GetFileName(_fichier) + "\"}");

        private void Envoyer(string json) { if (_pret && _vue?.CoreWebView2 != null) try { _vue.CoreWebView2.PostWebMessageAsJson(json); } catch (Exception ex) { Log.Write("doudou", ex.Message); } }

        private void Recevoir(string json)
        {
            switch (Cloud.JsonGet(json, "t"))
            {
                case "pret": _pret = true; Ouvrir(); break;
                case "montre": _montre = true; Log.Write("doudou", "À l'écran : " + Cloud.JsonGet(json, "nom")); _sourd = null; Ecouter(); if (_aJouer) Spectacle(); else if (Doudou.EnMouvement) Faire("reveil", true); break;
                case "panne": Log.Write("doudou", "Affichage : " + Cloud.JsonGet(json, "dit")); _attente.Text = "Le doudou ne peut pas s'afficher sur cette tablette."; _vue.Visibility = Visibility.Collapsed; break;
                case "habits": { var s = Settings.Load(); s.DoudouHabits = Cloud.JsonGet(json, "liste") ?? ""; s.Save(); if (_s != null) _s.DoudouHabits = s.DoudouHabits; Habille?.Invoke(s.DoudouHabits); break; }
                case "commence": // on le dit quand il commence, pas avant : une demande faite pendant une animation attend qu'elle soit finie
                    { var nom = Cloud.JsonGet(json, "nom"); _joue = nom != "dodo" && !Familles[4].Cases.Any(x => x.Geste == nom); if (_apres == nom) { _apres = ""; Cases(); } if (nom == "dodo") _dort = true; else if (_joue) _dort = false;
                      if (_demande == nom || _spectacle) { _demande = ""; var dit = Familles.SelectMany(f => f.Cases).Where(x => x.Geste == nom).Select(x => x.Dit).FirstOrDefault(); if (dit != null) Speech.Say(dit); } break; }
                case "apres": { var nom = Cloud.JsonGet(json, "nom"); if (_demande == nom || nom == "tout") { _apres = nom; Cases(); if (nom != "tout") Speech.Say(_dort ? "Il se réveille…" : "Il finit, et après !"); } break; }
                case "fini": _joue = false; _salue = DateTime.Now; break;
                case "spectacle": _spectacle = false; _salue = DateTime.Now; break;
                case "etat": Etat = Cloud.JsonGet(json, "etat"); break;
            }
        }
        /// <summary>Pour les essais : ce que montre la page.</summary>
        internal string Etat { get; private set; } = "";
        internal void DemanderEtat() => Envoyer("{\"t\":\"etat\"}");
        internal WebView2 Vue => _vue;

        /// <summary>Toutes ses animations, l'une après l'autre. Une autre case, et il s'arrête.</summary>
        internal void Spectacle() { if (!_montre) { _aJouer = true; return; } _aJouer = false; _dort = false; _spectacle = true; _calme = DateTime.MaxValue; Envoyer("{\"t\":\"spectacle\"}"); }
        private bool _spectacle, _aJouer;
        /// <summary>Ce qu'il porte a changé : à garder dans les réglages de la fenêtre aussi.</summary>
        internal static event Action<string> Habille;

        /// <summary>Il finit ce qu'il fait, puis il fait ça. « direct » : tout de suite (la vraie peluche vient de tomber, ou de bouger).</summary>
        private void Faire(string geste, bool direct = false) { _spectacle = false; _calme = DateTime.MaxValue; Envoyer("{\"t\":\"geste\",\"nom\":\"" + geste + "\",\"direct\":\"" + (direct ? "1" : "0") + "\"}"); }
        private string _demande = "", _apres = "";
        private bool _joue;

        // ------------------------------------------------------------------ la vraie peluche
        private void Sentir(double x, double y, double z)
        {
            if (!_montre) return;
            var a = new[] { x, y, z };
            if (_calage == null) _calage = Doudou3D.Calage.De(a, null);     // pas encore calé : comme il est maintenant, c'est debout
            if (_calage == null || (DateTime.Now - _pose).TotalMilliseconds < 40) return;
            _pose = DateTime.Now;
            var p = _calage.Lire(a);
            string N(double v) => v.ToString("0.###", CultureInfo.InvariantCulture);
            Envoyer("{\"t\":\"pose\",\"x\":" + N(p.X) + ",\"y\":" + N(p.Y) + ",\"z\":" + N(p.Z) + "}");
        }

        private void Geste(Geste g)
        {
            switch (g)
            {
                case Lib.Capteurs.Geste.Bouge: _calme = DateTime.MaxValue; if (_dort) Faire("reveil", true); break;
                case Lib.Capteurs.Geste.Secoue: Faire("danse"); break;
                case Lib.Capteurs.Geste.Tombe: Faire("tombe", true); break;
                case Lib.Capteurs.Geste.Berce: Faire("calin"); break;
                case Lib.Capteurs.Geste.Calme: _calme = DateTime.Now.AddSeconds(20); break;      // reposé, puis plus rien : il s'endort
            }
        }

        // ------------------------------------------------------------------ le regard posé sur lui : il dit bonjour, puis il a une idée
        private static readonly string[] Surprises = { "coucou", "bisou", "saute", "mange", "cache", "surf", "rigole", "copain", "danse", "boomerang", "galipette", "bravo", "super", "calin", "tourne" };
        private DateTime _regarde = DateTime.MinValue;
        private void Regard(Point ecran, bool valide)
        {
            if (!_montre || !valide) { _vuDepuis = DateTime.MinValue; return; }
            Point p;
            try { p = _cadre.PointFromScreen(ecran); } catch { return; }
            if (p.X < 0 || p.Y < 0 || p.X > _cadre.ActualWidth || p.Y > _cadre.ActualHeight) { _vuDepuis = DateTime.MinValue; return; }
            var n = DateTime.Now;
            if ((n - _regarde).TotalMilliseconds > 140) { _regarde = n; string N(double v) => (2 * v - 1).ToString("0.##", CultureInfo.InvariantCulture); Envoyer("{\"t\":\"regard\",\"x\":" + N(p.X / _cadre.ActualWidth) + ",\"y\":" + N(p.Y / _cadre.ActualHeight) + "}"); }      // il la regarde aussi
            if (_vuDepuis == DateTime.MinValue) { _vuDepuis = n; return; }
            if ((n - _vuDepuis).TotalSeconds < 1.3 || (n - _salue).TotalSeconds < 9 || _dort || _spectacle || _joue || Doudou.EnMouvement) return;
            _salue = n; _demande = ""; Faire(Surprises[_surprise++ % Surprises.Length]);
        }
    }
}

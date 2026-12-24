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
    /// bonjour ; les quatre cases la font saluer, danser, câliner, dormir. Personne ne la touche : elle ne bouge pas.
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
            g.Children.Add(_cadre);
            var cases = new UniformGrid { Columns = 1, Rows = 4, Margin = new Thickness(0, 12, 16, 138) };      // en bas à droite, la place de « Parler »
            foreach (var (emoji, texte, dit, geste) in new[] { ("👋", "Coucou", "Coucou !", "coucou"), ("🎵", "Danse", "On danse !", "danse"), ("🤗", "Câlin", "Un gros câlin !", "calin"), ("😴", "Dodo", "Chut… il dort.", "dodo") })
            {
                var st = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
                st.Children.Add(new Viewbox { Height = 96, Child = Art.Visual("", emoji, 120), Margin = new Thickness(0, 0, 18, 0) });
                st.Children.Add(new TextBlock { Text = texte, FontSize = 44, FontWeight = FontWeights.Bold, Foreground = Dark, VerticalAlignment = VerticalAlignment.Center });
                var b = new Button { Style = (Style)Application.Current.Resources["MenuTile"], Width = double.NaN, Height = double.NaN, Margin = new Thickness(8), Content = new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, Margin = new Thickness(12, 8, 12, 8), Child = st } };
                b.Click += (s, e) => { Speech.Say(dit); Faire(geste); try { Usage.Count("doudou:" + geste); } catch { } };
                Emoji.FixTree(st);
                cases.Children.Add(b);
            }
            Grid.SetColumn(cases, 1);
            g.Children.Add(cases);
            Content = g;

            _temps.Tick += (s, e) => { if (DateTime.Now > _calme) { _calme = DateTime.MaxValue; if (!_dort) Faire("dodo"); } };
            Doudou3D.Change += () => Dispatcher.BeginInvoke(new Action(() => { if (_vue?.CoreWebView2 != null) Charger(); }));
            IsVisibleChanged += (s, e) => { if (IsVisible) Entrer(); else Sortir(); };
        }

        private void Entrer()
        {
            _s = Settings.Load();
            _calage = Doudou3D.Calage.De(Doudou3D.LirePose(_s.DoudouDebout), Doudou3D.LirePose(_s.DoudouDos));
            _dort = false; _calme = DateTime.MaxValue; _vuDepuis = DateTime.MinValue;
            Doudou.Sent += Sentir; Doudou.Arrive += Geste; Gaze.GazeFeed.Sample += Regard; _temps.Start();
            if (_vue == null) Brancher(); else if (_vue.CoreWebView2 != null && !_montre) Charger();
        }

        private void Sortir() { Doudou.Sent -= Sentir; Doudou.Arrive -= Geste; Gaze.GazeFeed.Sample -= Regard; _temps.Stop(); }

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

        private void Ouvrir() => Envoyer("{\"t\":\"ouvrir\",\"q\":\"0.7\",\"adresse\":\"https://fichier.eyzi/" + System.IO.Path.GetFileName(_fichier) + "\"}");

        private void Envoyer(string json) { if (_pret && _vue?.CoreWebView2 != null) try { _vue.CoreWebView2.PostWebMessageAsJson(json); } catch (Exception ex) { Log.Write("doudou", ex.Message); } }

        private void Recevoir(string json)
        {
            switch (Cloud.JsonGet(json, "t"))
            {
                case "pret": _pret = true; Ouvrir(); break;
                case "montre": _montre = true; Log.Write("doudou", "À l'écran : " + Cloud.JsonGet(json, "nom")); if (Doudou.EnMouvement) Faire("reveil"); break;
                case "panne": Log.Write("doudou", "Affichage : " + Cloud.JsonGet(json, "dit")); _attente.Text = "Le doudou ne peut pas s'afficher sur cette tablette."; _vue.Visibility = Visibility.Collapsed; break;
                case "etat": Etat = Cloud.JsonGet(json, "etat"); break;
            }
        }
        /// <summary>Pour les essais : ce que montre la page.</summary>
        internal string Etat { get; private set; } = "";
        internal void DemanderEtat() => Envoyer("{\"t\":\"etat\"}");
        internal WebView2 Vue => _vue;

        private void Faire(string geste) { _dort = geste == "dodo"; _calme = DateTime.MaxValue; Envoyer("{\"t\":\"geste\",\"nom\":\"" + geste + "\"}"); }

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
                case Lib.Capteurs.Geste.Bouge: _calme = DateTime.MaxValue; if (_dort) Faire("reveil"); break;
                case Lib.Capteurs.Geste.Secoue: Faire("danse"); break;
                case Lib.Capteurs.Geste.Tombe: Faire("tombe"); break;
                case Lib.Capteurs.Geste.Berce: Faire("calin"); break;
                case Lib.Capteurs.Geste.Calme: _calme = DateTime.Now.AddSeconds(20); break;      // reposé, puis plus rien : il s'endort
            }
        }

        // ------------------------------------------------------------------ le regard posé sur lui : il dit bonjour
        private void Regard(Point ecran, bool valide)
        {
            if (!_montre || !valide) { _vuDepuis = DateTime.MinValue; return; }
            Point p;
            try { p = _cadre.PointFromScreen(ecran); } catch { return; }
            if (p.X < 0 || p.Y < 0 || p.X > _cadre.ActualWidth || p.Y > _cadre.ActualHeight) { _vuDepuis = DateTime.MinValue; return; }
            var n = DateTime.Now;
            if (_vuDepuis == DateTime.MinValue) { _vuDepuis = n; return; }
            if ((n - _vuDepuis).TotalSeconds < 1.3 || (n - _salue).TotalSeconds < 9 || _dort || Doudou.EnMouvement) return;
            _salue = n; Faire("coucou");
        }
    }
}

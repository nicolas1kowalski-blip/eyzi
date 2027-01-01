using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using System.Windows.Threading;
using Microsoft.Web.WebView2.Wpf;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// 📹 L'ÉCRAN DES APPELS, par-dessus n'importe quel écran : qui appeler, « Mamie t'appelle ! », puis l'appel, avec
    /// l'image à gauche, les cases à droite et les mots de toujours en bas. Le proche peut écrire une question : ses
    /// réponses possibles deviennent des cases, et ce que l'enfant choisit s'affiche en grand sur le téléphone du proche.
    /// L'enfant peut appeler et répondre avec ses yeux ; raccrocher, couper le micro ou la caméra restent à l'adulte.
    /// </summary>
    public sealed class AppelView : UserControl
    {
        private static readonly Brush Dark = Gele(0x3B, 0x2A, 0x5A), Gris = Gele(0x5F, 0x56, 0x78), Vert = Gele(0x2E, 0x9E, 0x4F), Jaune = Gele(0xFF, 0xD2, 0x4D), Pale = Gele(0xE9, 0xE1, 0xF6), Lilas = Gele(0xE4, 0xD8, 0xFF);
        private static Brush Gele(byte r, byte g, byte b) { var x = new SolidColorBrush(Color.FromRgb(r, g, b)); x.Freeze(); return x; }

        /// <summary>L'écran demande à passer devant (un appel arrive), ou à se fermer.</summary>
        public event Action DevantRequested, CloseRequested;

        private readonly TextBlock _titre, _note;
        private readonly Border _image;
        private readonly Grid _corps;
        private readonly UniformGrid _cases, _rangee;
        private readonly ColumnDefinition _colImage;
        private readonly Button _retour, _raccrocher, _micro, _camera, _moi, _plus;
        private WebView2 _vue;
        private Settings _s;
        private Appels.Proche _avec;
        private string _etat = "libre";
        private bool _ouvert, _meCache, _venuSeul;   // _venuSeul : c'est un appel qui a ouvert l'écran, on rend sa place à l'activité après
        private string _manque = "";
        private int _tour;
        private readonly DispatcherTimer _eveil = new DispatcherTimer(), _sonnerie = new DispatcherTimer { Interval = TimeSpan.FromSeconds(6) }, _veille = new DispatcherTimer { Interval = TimeSpan.FromSeconds(15) }, _fin = new DispatcherTimer { Interval = TimeSpan.FromSeconds(4) };

        public bool EnAppel => _etat != "libre";

        public AppelView()
        {
            Background = new LinearGradientBrush(Color.FromRgb(0xF1, 0xE6, 0xFF), Color.FromRgb(0xFF, 0xF3, 0xE6), 90);
            var root = new Grid { Margin = new Thickness(14, 10, 14, 0) };
            root.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            root.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            root.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            root.RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });

            _titre = new TextBlock { FontSize = 38, FontWeight = FontWeights.Bold, Foreground = Dark, Margin = new Thickness(10, 0, 10, 6), TextTrimming = TextTrimming.CharacterEllipsis };
            root.Children.Add(_titre);

            _corps = new Grid();
            _colImage = new ColumnDefinition { Width = new GridLength(0) };
            _corps.ColumnDefinitions.Add(_colImage);
            _corps.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            _image = new Border { Margin = new Thickness(8), Background = Gele(0x1B, 0x14, 0x30) };
            _corps.Children.Add(_image);
            _cases = new UniformGrid();
            Grid.SetColumn(_cases, 1);
            _corps.Children.Add(_cases);
            Grid.SetRow(_corps, 1);
            root.Children.Add(_corps);

            _rangee = new UniformGrid { Rows = 1, Height = 120, Visibility = Visibility.Collapsed };
            Grid.SetRow(_rangee, 2);
            root.Children.Add(_rangee);

            // ---------- la ligne de l'adulte : jamais au regard
            var bas = new WrapPanel { VerticalAlignment = VerticalAlignment.Center };
            _retour = Bouton("🏠", "Revenir", () => Fermer());
            _raccrocher = Bouton("📞", "Raccrocher", () => Appels.Raccrocher());
            _raccrocher.Background = Gele(0xFD, 0xE8, 0xE6);
            _micro = Bouton("🎙", "Micro", () => Appels.Basculer("audio"));
            _camera = Bouton("📷", "Caméra", () => Appels.Basculer("video"));
            _moi = Bouton("🙈", "Me cacher", () => { _meCache = !_meCache; Appels.MeCacher(_meCache); Texte(_moi, _meCache ? "🙂" : "🙈", _meCache ? "Me voir" : "Me cacher"); });
            _note = new TextBlock { FontSize = 17, Foreground = Gris, VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(14, 0, 0, 0), TextWrapping = TextWrapping.Wrap };
            _plus = Bouton("👵", "Ajouter un proche", () => { Fermer(); CoinParents.Demander("proche"); });
            VraieMain.Filtrer(_plus);
            foreach (var b in new UIElement[] { _retour, _raccrocher, _micro, _camera, _moi, _plus, _note }) bas.Children.Add(b);
            var ligne = new Border { Background = Pale, Padding = new Thickness(10, 5, 10, 5), Margin = new Thickness(-14, 6, -14, 0), MinHeight = 52, Child = bas };
            Gaze.GazeTargets.SetParentOnly(ligne, true);
            Grid.SetRow(ligne, 3);
            root.Children.Add(ligne);
            Content = root;
            Emoji.FixTree(ligne);

            _eveil.Tick += (s, e) => { _eveil.Stop(); foreach (var b in _cases.Children.OfType<Button>().Concat(_rangee.Children.OfType<Button>())) if (b.IsHitTestVisible) { b.Opacity = 1; Gaze.GazeTargets.SetParentOnly(b, false); } };
            _sonnerie.Tick += (s, e) => { if (_etat == "sonne" && _avec != null) Speech.SayAlways(_avec.Nom + " t'appelle !"); else _sonnerie.Stop(); };
            _veille.Tick += (s, e) => { if (EnAppel) Lib.Repos.Activite(); };      // pas d'écran de repos pendant un appel

            _fin.Tick += (s, e) => { _fin.Stop(); if (EnAppel || !_ouvert) return; if (_venuSeul) Fermer(); else PageQui(); };

            Appels.Etat += SurEtat;
            Appels.Question += q => { if (_etat == "en-ligne" || _etat == "coupe") PoserQuestion(q); };
            Appels.Surprise += q => { if (_etat != "en-ligne" || _avec == null) return; _titre.Text = _avec.Nom + " : " + q; Speech.SayAlways(q); };
            Appels.Telephones += (p, n) => { if (_etat == "appelle" && _avec != null && p.Id == _avec.Id) _note.Text = n > 0 ? "Le téléphone de " + p.Nom + " sonne, même en veille." : p.Nom + " doit ouvrir son lien. Pour que son téléphone sonne tout seul, il suffit d'y toucher « Faire sonner ce téléphone »."; };
            Appels.Presence += () => { if (_ouvert && _etat == "libre") MontrerPresences(); };
            Appels.CarnetChange += () => { if (_ouvert && _etat == "libre") PageQui(); };
            Visages.Change += () => { if (_ouvert && _etat == "libre" && !_fin.IsEnabled) PageQui(); };
            Appels.Bascule += (genre, oui) =>
            {
                if (genre == "audio") Texte(_micro, oui ? "🎙" : "🔇", oui ? "Micro" : "Micro coupé"); else Texte(_camera, oui ? "📷" : "🚫", oui ? "Caméra" : "Caméra coupée");
            };
        }

        /// <summary>Prépare la page qui porte l'image et la ligne : à partir de là, la tablette peut sonner.</summary>
        public async void Connecter(Settings s)
        {
            _s = s;
            if (_vue == null) { _vue = new WebView2 { DefaultBackgroundColor = System.Drawing.Color.FromArgb(0x1B, 0x14, 0x30) }; _image.Child = _vue; }
            await Appels.Brancher(_vue, s);
            if (_ouvert && _etat == "libre") PageQui();
        }

        public void Ouvrir(Settings s)
        {
            _s = s; _ouvert = true; _venuSeul = false; _fin.Stop();
            if (_etat == "libre") { PageQui(); Speech.SayAlways("Qui veux-tu appeler ?"); }
        }

        /// <summary>Appeler quelqu'un tout droit (« Appeler », sur sa page du passeport) : dès que la ligne est ouverte. Sinon, on reste devant « Qui veux-tu appeler ? ».</summary>
        public async void Appeler(Settings s, Appels.Proche p)
        {
            _s = s; _ouvert = true; _venuSeul = false; _fin.Stop();
            if (_etat != "libre") return;
            PageQui(); Speech.SayAlways("J'appelle " + p.Nom + ".");
            for (int k = 0; k < 50 && !Appels.EnLigne; k++) { await System.Threading.Tasks.Task.Delay(200); if (!_ouvert || _etat != "libre") return; }
            if (_ouvert && _etat == "libre" && Appels.EnLigne) Appels.Appeler(p);
        }

        private void Fermer() { if (EnAppel) return; if (!_venuSeul) _manque = ""; _ouvert = _venuSeul = false; _tour++; _eveil.Stop(); _fin.Stop(); CloseRequested?.Invoke(); }

        // ------------------------------------------------------------------ les pages
        private void Page(string titre, bool image, bool rangee, int colonnes, int lignes)
        {
            _titre.Text = titre;
            _colImage.Width = image ? new GridLength(1.1, GridUnitType.Star) : new GridLength(0);
            _image.Visibility = image ? Visibility.Visible : Visibility.Hidden;
            _rangee.Visibility = rangee ? Visibility.Visible : Visibility.Collapsed;
            _cases.Children.Clear(); _rangee.Children.Clear();
            _cases.Columns = colonnes; _cases.Rows = lignes;
            bool appel = image;
            _retour.Visibility = _plus.Visibility = EnAppel ? Visibility.Collapsed : Visibility.Visible;
            _raccrocher.Visibility = EnAppel ? Visibility.Visible : Visibility.Collapsed;
            _micro.Visibility = _camera.Visibility = _moi.Visibility = appel ? Visibility.Visible : Visibility.Collapsed;
        }

        /// <summary>« Qui veux-tu appeler ? » : une case par proche, avec sa photo de famille si elle porte le même nom.</summary>
        private void PageQui()
        {
            var l = Appels.Liste();
            int n = Math.Max(1, Math.Min(8, l.Count));
            int lignes = n <= 3 ? 1 : 2;
            Page("Qui veux-tu appeler ?", false, true, (int)Math.Ceiling(n / (double)lignes), lignes);
            foreach (var p in l.Take(8))
            {
                var qui = p;
                var b = Case(Portrait(p.Nom), p.Nom, () => { if (_etat != "libre") return; Speech.SayAlways("J'appelle " + qui.Nom + "."); Appels.Appeler(qui); }, _cases);
                b.Tag = p.Id;
            }
            Case(Art.Visual("", "🏠", 200), "Revenir", Fermer, _rangee, true);      // l'enfant ressort tout seul, avec ses yeux
            MontrerPresences();
            Eveiller(true);
        }

        /// <summary>L'appel est fini : on le dit, sans rien à choisir (le regard est encore posé là où il était), puis on rend la place.</summary>
        private void PageFin(string nom, string dit, bool echec)
        {
            Page(dit, false, false, 1, 1);
            var qui = Case(Portrait(nom), nom, () => { }, _cases); qui.IsHitTestVisible = false; Gaze.GazeTargets.SetParentOnly(qui, true);
            _note.Text = echec ? "Détail : " + Appels.Detail : "";
            _fin.Stop(); _fin.Interval = TimeSpan.FromSeconds(echec ? 9 : 4); _fin.Start();
        }

        private void MontrerPresences()
        {
            var l = Appels.Liste();
            foreach (var b in _cases.Children.OfType<Button>())
            {
                bool la = l.Any(p => p.Id == b.Tag as string && p.Present);
                b.BorderBrush = la ? Vert : Brushes.Transparent; b.BorderThickness = new Thickness(la ? 6 : 0);
            }
            var presents = l.Where(p => p.Present).Select(p => p.Nom).ToList();
            _note.Text = _manque + (Appels.Panne.Length > 0 ? "⚠ " + Appels.Panne
                : l.Count == 0 ? "Ajoutez un proche avec « Ajouter »."
                : !Appels.EnLigne ? "Pas encore de connexion : la tablette a-t-elle Internet ?"
                : presents.Count > 0 ? "🟢 " + string.Join(", ", presents) + (presents.Count > 1 ? " sont là." : " est là.") : "Personne n'a sa page ouverte pour l'instant. L'appel sonne quand même, et le téléphone aussi s'il est réglé pour.");
            Emoji.Fix(_note);
        }

        private void PageSonne()
        {
            Page(_avec.Nom + " t'appelle !", false, false, 3, 1);
            var qui = Case(Portrait(_avec.Nom), _avec.Nom, () => { }, _cases); qui.IsHitTestVisible = false; Gaze.GazeTargets.SetParentOnly(qui, true); qui.Tag = "fixe";
            var oui = Case(Art.Visual("", "📹", 200), "Je réponds", () => { _sonnerie.Stop(); Appels.Accepter(); }, _cases); oui.BorderBrush = Vert; oui.BorderThickness = new Thickness(6);
            Case(Art.Visual("", "🙅", 200), "Pas maintenant", () => { _sonnerie.Stop(); Speech.SayAlways("Pas maintenant."); Appels.Refuser(); }, _cases);
            _note.Text = "";
            Speech.SayAlways(_avec.Nom + " t'appelle !");
            _sonnerie.Start();
            Eveiller();
        }

        private void PageAttente()
        {
            _sonnerie.Stop();
            bool appelle = _etat == "appelle";
            Page(appelle ? "J'appelle " + _avec.Nom + "…" : _avec.Nom + " arrive…", false, false, 1, 1);
            var qui = Case(Portrait(_avec.Nom), _avec.Nom, () => { }, _cases); qui.IsHitTestVisible = false; Gaze.GazeTargets.SetParentOnly(qui, true);
            _note.Text = !appelle ? "Les deux appareils se cherchent." : _avec.Present ? "Ça sonne chez " + _avec.Nom + "." : _avec.Nom + " doit avoir ouvert son lien. L'appel sonne une minute et demie.";
        }

        private bool Garcon => _s != null && _s.ChildGarcon;
        private static readonly (string Texte, string Phrase, string Mot, string Emoji)[] Toujours =
        {
            ("Oui", "Oui !", "oui", "✅"), ("Non", "Non !", "non", "❌"), ("Encore", "Encore !", "encore", "🔁"), ("Je t'aime", "Je t'aime !", "amour", "❤️"), ("Au revoir", "Au revoir !", "au revoir", "👋"),
        };

        // Ce que l'enfant peut dire de lui-même pendant l'appel : une liste partagée avec la version web (site/web/data/appel-mots.json).
        [DataContract] private sealed class JCase { [DataMember] public string t, p, e, va, suite; [DataMember] public int i, b, n; }
        [DataContract] private sealed class JPage { [DataMember] public string titre, retour; [DataMember] public int colonnes, lignes; [DataMember] public JCase[] cases; }
        [DataContract] private sealed class JMots { [DataMember] public Dictionary<string, JPage> pages; }
        private static Dictionary<string, JPage> _pages;
        private static Dictionary<string, JPage> Pages()
        {
            if (_pages != null) return _pages;
            try
            {
                using (var f = File.OpenRead(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Appel", "appel-mots.json")))
                    _pages = ((JMots)new DataContractJsonSerializer(typeof(JMots), new DataContractJsonSerializerSettings { UseSimpleDictionaryFormat = true }).ReadObject(f)).pages;
            }
            catch (Exception ex) { Log.Write("appel", "Les mots de l'appel : " + ex.Message); _pages = new Dictionary<string, JPage>(); }
            return _pages;
        }

        private void PageAppel()
        {
            Page("Avec " + _avec.Nom, true, true, 3, 3);
            _note.Text = "";
            foreach (var t in Toujours) { var x = t; Button b = null; b = Case(Dessin(t.Mot, t.Texte, t.Emoji), t.Texte, () => Repondre(b, x.Phrase, "", x.Texte), _rangee, true); }
            Montrer("accueil");
        }

        /// <summary>Une page de ce qu'il peut dire. Neuf places, toujours les mêmes : au départ les trois portes sont en bas ; ailleurs, « Retour » est en haut à gauche.</summary>
        private void Montrer(string cle)
        {
            if (!Pages().TryGetValue(cle, out var page) || page.cases == null) return;
            int tour = ++_tour;      // une question encore en route ne vient plus poser ses cases ici
            _cases.Children.Clear();
            _cases.Columns = page.colonnes > 0 ? page.colonnes : 3; _cases.Rows = page.lignes > 0 ? page.lignes : 3;
            _titre.Text = string.IsNullOrEmpty(page.titre) ? "Avec " + _avec?.Nom : page.titre;
            if (page.retour != null) Porte(Art.Visual("", "⬅️", 200), "Retour", () => Montrer(page.retour));      // en haut à gauche, comme partout ; jamais là où était « Autre chose »
            foreach (var c in page.cases.Take(page.retour == null ? 9 : 8))
            {
                var x = c; var texte = Phrases.Accorder(c.t, Garcon);
                if (!string.IsNullOrEmpty(c.va)) { Porte(Dessin(c), texte, () => { Speech.SayAlways(texte + "…"); Montrer(x.va); }); continue; }
                Button b = null;
                b = Case(cle == "gens" && Visages.Pour(c.t) != null ? Portrait(c.t) : Dessin(c), texte, () =>
                {
                    if (x.n > 0) Ressenti.Noter(x.n); else if (cle == "raisons") Ressenti.Raisonner(texte);
                    Repondre(b, Phrases.Accorder(x.p, Garcon), "", texte, x.n);
                    if (string.IsNullOrEmpty(x.suite)) return;
                    // il dit d'abord sa phrase ; la suite ne vient que s'il est resté là
                    var t = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2.8) };
                    t.Tick += (s, e) => { t.Stop(); if (tour != _tour || !EnAppel || !ReferenceEquals(_choisie, b)) return; Montrer(x.suite); if (Pages().TryGetValue(x.suite, out var suite)) Speech.SayAlways(suite.titre); };
                    t.Start();
                }, _cases);
                if (x.n > 0) b.Background = Ressenti.Pale(x.n);      // l'échelle garde ses quatre couleurs, du vert au rouge
            }
            Eveiller();
        }
        private void Porte(FrameworkElement visuel, string texte, Action action) { var b = Case(visuel, texte, action, _cases); b.Background = Lilas; }
        private static FrameworkElement Dessin(JCase c)
        {
            if (c.n > 0) return Ressenti.Dessin(c.n, 200);
            var secours = Art.Visual("", c.e ?? "💬", 200);
            return c.i > 0 ? Arasaac.ParId(c.i, 200, secours, c.b == 1) : secours;
        }

        private static FrameworkElement Dessin(string mot, string texte, string emoji) => EcouteView.Visuel(new Suggest.Reponse { Texte = texte, Mot = mot, Emoji = emoji, Cle = "", Picto = "" }, null);

        /// <summary>Le proche a écrit une question : les réponses possibles, chacune à sa place dès qu'elle arrive (quatre secondes au plus, comme partout).</summary>
        private async void PoserQuestion(string q)
        {
            q = (q ?? "").Trim();
            if (q.Length < 2) return;
            int moi = ++_tour;
            _titre.Text = char.ToUpperInvariant(q[0]) + q.Substring(1);
            Speech.SayAlways(q);
            _cases.Children.Clear();
            _cases.Columns = 2; _cases.Rows = 3;      // moins de réponses, plus grandes
            var vus = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "Autre chose" };
            var pris = new Dictionary<string, KeyValuePair<string[], string>>();
            void Ajouter(Suggest.Reponse r)
            {
                var texte = (r.Texte ?? "").Trim();
                if (moi != _tour || texte.Length == 0 || _cases.Children.Count >= 5 || !vus.Add(texte)) return;
                Button b = null;
                b = Case(EcouteView.Visuel(r, CommBoard.Trouver(r.Cle), q, pris), texte, () => Repondre(b, Phrases.Dite(texte, r.Dit, q, _s != null && _s.ChildGarcon), q, texte), _cases);
                Eveiller();
            }
            Suggest.Resultat res = null;
            if (!Suggest.EstSimple(q) && _s != null && _s.ListenAnswers && _s.IaConsent && !string.IsNullOrWhiteSpace(_s.LicenceKey))
            {
                try
                {
                    var vocab = CommBoard.VocabulairePartage().Select(m => new Suggest.Mot { Cle = m.Cle, Label = m.LabelIA }).ToList();
                    res = await Suggest.PourFluxPatient(_s, q, vocab, Conversation.Recents(), Suggest.ContexteActuel(_s), null, r => Dispatcher.BeginInvoke(new Action(() => Ajouter(r))));
                }
                catch (Exception ex) { Log.Write("appel", "Question : " + ex.Message); }
                if (moi != _tour) return;
                await Dispatcher.InvokeAsync(() => { }, DispatcherPriority.Background); // les cases déjà en route se posent d'abord
            }
            if (moi != _tour) return;
            foreach (var r in (res ?? Suggest.Defaults(q)).Reponses) Ajouter(r);
            Case(Art.Visual("", "💭", 200), "Autre chose", () => { Speech.SayAlways("Je veux dire autre chose."); Appels.Dire("Je veux dire autre chose.", q); Montrer("autre"); }, _cases);
            Eveiller();
        }

        private Button _choisie;
        private void Repondre(Button b, string phrase, string question, string texte, int niveau = 0)
        {
            if (!EnAppel) return;
            _choisie = b;
            foreach (var x in _cases.Children.OfType<Button>().Concat(_rangee.Children.OfType<Button>())) { x.BorderBrush = Brushes.Transparent; x.BorderThickness = new Thickness(0); }
            if (b != null) { b.BorderBrush = Jaune; b.BorderThickness = new Thickness(8); }
            Speech.SayAlways(phrase);
            Appels.Dire(phrase, question, niveau);
            try { Usage.Count("appel:reponse"); if (question.Length > 0) Habitudes.Choisie(question, texte); } catch { }
        }

        // ------------------------------------------------------------------ ce que dit la page de l'image
        private void SurEtat(Appels.Proche p, string etat, string raison)
        {
            if (etat == "libre")
            {
                if (_avec == null || p.Id != _avec.Id) return;
                _sonnerie.Stop(); _veille.Stop(); _tour++;
                var dit = Appels.Raison(raison, p.Nom);
                bool avait = _etat == "en-ligne" || _etat == "coupe";
                _etat = "libre"; _avec = null; _meCache = false;
                Texte(_micro, "🎙", "Micro"); Texte(_camera, "📷", "Caméra"); Texte(_moi, "🙈", "Me cacher");
                if (raison == "manque") _manque = "📞 " + p.Nom + " a appelé à " + DateTime.Now.ToString("H'h'mm") + ". ";
                PageFin(p.Nom, dit.Length > 0 ? dit : "L'appel est terminé.", raison == "impossible" || raison == "silence" || raison == "coupe");
                if (dit.Length > 0 && (!avait || raison == "coupe")) Speech.SayAlways(dit);
                return;
            }
            if (_avec != null && p.Id != _avec.Id) return;
            _avec = p;
            var avant = _etat; _etat = etat;
            _veille.Start(); _fin.Stop();
            if (!_ouvert) { _ouvert = _venuSeul = true; DevantRequested?.Invoke(); }
            switch (etat)
            {
                case "sonne": PageSonne(); break;
                case "appelle": case "connecte": PageAttente(); break;
                case "en-ligne": if (avant != "coupe") { PageAppel(); try { Usage.Count("appel:fait"); } catch { } } _note.Text = ""; break;
                case "coupe": _note.Text = "La connexion revient…"; break;
            }
        }

        // ------------------------------------------------------------------ les briques
        /// <summary>Le temps de découverte : les cases sont pâles et hors d'atteinte du regard, puis s'allument ensemble.</summary>
        private void Eveiller(bool rangeeAussi = false)
        {
            double duree = _s?.EcoutePause ?? 2;
            _eveil.Stop();
            if (duree <= 0.05) return;
            foreach (var b in _cases.Children.OfType<Button>().Concat(rangeeAussi ? _rangee.Children.OfType<Button>() : Enumerable.Empty<Button>())) if (b.IsHitTestVisible) { b.Opacity = 0.5; Gaze.GazeTargets.SetParentOnly(b, true); }
            _eveil.Interval = TimeSpan.FromSeconds(duree);
            _eveil.Start();
        }

        private static Button Case(FrameworkElement visuel, string texte, Action action, Panel ou, bool large = false)
        {
            var t = new TextBlock { Text = texte, FontSize = large ? 34 : 40, FontWeight = FontWeights.Bold, Foreground = Dark, TextWrapping = large ? TextWrapping.NoWrap : TextWrapping.Wrap, TextAlignment = TextAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, MaxWidth = 460 };
            var st = new StackPanel { Orientation = large ? Orientation.Horizontal : Orientation.Vertical, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            st.Children.Add(new Viewbox { Child = visuel, Height = large ? 90 : visuel is Border ? 345 : 230 /* un vrai visage se montre en grand */, Stretch = Stretch.Uniform, Margin = new Thickness(0, 0, large ? 14 : 0, large ? 0 : 6) });
            st.Children.Add(t);
            var b = new Button
            {
                Style = (Style)Application.Current.Resources["MenuTile"], Width = double.NaN, Height = double.NaN, Margin = new Thickness(large ? 6 : 8),
                Content = new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, Margin = new Thickness(8, 6, 8, 6), Child = st },
            };
            var fond = Ton.Fond(texte); if (fond != null) b.Background = fond;      // « Oui » vert, « Non » rouge, et ce qui leur ressemble
            b.Click += (s, e) => action();
            Emoji.FixTree(st);
            ou.Children.Add(b);
            return b;
        }

        private static FrameworkElement Portrait(string nom)
        {
            try
            {
                var f = Visages.Pour(nom);
                if (f != null)
                {
                    var visage = Gens.Carre(f, 600);
                    if (visage != null) return new Border { Width = 230, Height = 230, CornerRadius = new CornerRadius(28), Background = visage };
                }
            }
            catch { }
            return Art.Visual("", "🙂", 200);
        }

        private static Button Bouton(string emoji, string texte, Action action)
        {
            var b = new Button { Height = 40, Padding = new Thickness(12, 0, 14, 0), Margin = new Thickness(0, 0, 8, 0), BorderThickness = new Thickness(0), Background = Brushes.White, Cursor = System.Windows.Input.Cursors.Hand };
            Texte(b, emoji, texte);
            b.Click += (s, e) => action();
            return b;
        }

        private static void Texte(Button b, string emoji, string texte) =>
            b.Content = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center, Children = { Art.Visual("", emoji, 20), new TextBlock { Text = texte, FontSize = 16, FontWeight = FontWeights.SemiBold, Foreground = Dark, Margin = new Thickness(8, 0, 0, 0), VerticalAlignment = VerticalAlignment.Center } } };
    }
}

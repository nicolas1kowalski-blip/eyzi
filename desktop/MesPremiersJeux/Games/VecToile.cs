using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Shapes;
using System.Windows.Threading;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// L'affichage d'un jeu « dessiné » dans l'application. Le jeu lui-même est un VecMoteur, qui ne connaît
    /// pas l'écran ; la toile fait trois choses : lui donner le regard (ou le pointeur de la souris, le doigt),
    /// dessiner ses objets avec WPF à chaque image, et jouer la voix et les bruits qu'il demande.
    /// </summary>
    internal sealed class VecToile
    {
        private readonly UserControl _hote;
        private readonly string _nom;
        private readonly Func<string> _bruitDeFond;
        private readonly Action _fete;
        private readonly VecMoteur _moteur;
        private readonly bool _incruste;
        /// <summary>Appelé à chaque fête du moteur, après l'étoile et les confettis (ex. pour noter le niveau).</summary>
        public Action ApresBravo;
        private readonly Grid _racine = new Grid();
        private readonly Canvas _monde = new Canvas { Width = VecMoteur.W, Height = VecMoteur.H };
        private readonly Canvas[] _calques;
        private readonly Canvas _boutons = new Canvas();      // les zones du moteur : des boutons invisibles, pour le regard
        private int _zonesVues = -1;
        private readonly int[] _etats;
        /// <summary>La page (1600 × 900), et la feuille d'un de ses calques : pour un jeu qui y glisse autre chose qu'un dessin (l'image de la caméra).</summary>
        public Canvas Monde => _monde;
        public Canvas FeuilleDe(VecCalque calque) => _calques[Array.IndexOf(_moteur.Calques, calque)];
        /// <summary>Un jeu où l'on apprend : ses bruits se taisent pendant les phrases (une toile incrustée dans une activité le fait toujours).</summary>
        public bool VoixDAbord;

        /// <summary>Appelés avant que le jeu avance, et une fois l'image dessinée.</summary>
        public Action AvantImage, ApresImage;
        private readonly Dictionary<VecObjet, Vue> _vues = new Dictionary<VecObjet, Vue>();
        private readonly GradientStop _cielHaut = new GradientStop(Colors.LightSkyBlue, 0), _cielBas = new GradientStop(Colors.White, 0.56),
            _solHaut = new GradientStop(Colors.Green, 0.56), _solBas = new GradientStop(Colors.Green, 1);
        private string _fondVu = "";
        private readonly StackPanel _points = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(0, 14, 0, 0), IsHitTestVisible = false };
        private int _numeroVu = -1;
        private readonly DispatcherTimer _tic = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(30) };
        private readonly Stopwatch _montre = new Stopwatch();
        private double _dernier, _horloge, _flux = -10;
        // Le doigt (ou la souris) : là où il a touché, s'il appuie encore, et jusqu'à quand le pointeur y reste posé.
        private Point _doigt;
        private bool _doigtAppuye;
        private double _doigtJusqua = -1, _clicDuRegard = -10;
        // La souris : où elle était, et quand elle a bougé pour la dernière fois ; le dernier regard valide.
        private Point _sourisVue;
        private double _sourisBouge = -10, _fluxValide = -10;
        private MediaPlayer _son;
        private DateTime _debut = DateTime.Now;

        /// <param name="hote">le jeu (un UserControl) dont la toile devient le contenu</param>
        /// <param name="nom">le nom du jeu pour les statistiques (ex. « WaterJetGame »)</param>
        /// <param name="bruitDeFond">le fichier d'un bruit à jouer en boucle, au volume demandé par le moteur (ou rien)</param>
        /// <param name="incruste">la toile n'est que le décor d'une activité (GameControl) : c'est l'activité qui compte
        /// le temps de jeu, fête les réussites et garde le regard habituel sur ses boutons</param>
        public VecToile(UserControl hote, VecMoteur moteur, Action celebrate, string nom, Func<string> bruitDeFond = null, bool incruste = false)
        {
            _hote = hote; _moteur = moteur; _fete = celebrate; _nom = nom; _bruitDeFond = bruitDeFond; _incruste = incruste;
            _calques = new Canvas[moteur.Calques.Length];
            _etats = new int[moteur.Calques.Length];

            // Le fond de la page : le ciel, puis la couleur du sol sous l'horizon — les bandes autour de la
            // scène (écran plus large ou plus haut) prolongent ainsi le décor.
            var fond = new LinearGradientBrush { StartPoint = new Point(0, 0), EndPoint = new Point(0, 1) };
            fond.GradientStops.Add(_cielHaut); fond.GradientStops.Add(_cielBas); fond.GradientStops.Add(_solHaut); fond.GradientStops.Add(_solBas);
            _racine.Background = fond;
            _racine.SizeChanged += (s, e) => PlaceHorizon();

            for (int i = 0; i < _calques.Length; i++)
            {
                _calques[i] = new Canvas { IsHitTestVisible = false };
                _etats[i] = -1;
                _monde.Children.Add(_calques[i]);
            }
            _monde.Children.Add(_boutons);
            _racine.Children.Add(new Viewbox { Stretch = Stretch.Uniform, Child = _monde });
            _racine.Children.Add(_points);
            _hote.Content = _racine;

            // Ce que le moteur demande : la voix, les bruits, la fête de fin de scène.
            _moteur.Dit = s =>
            {
                if (_consigne == null) _consigne = s;
                else if (s == _consigne) { Rappeler(s); return; }      // la consigne du début, redite : c'est un rappel
                _rappels = 0; Speech.Say(s);      // le jeu dit autre chose : il s'est passé quelque chose
            };
            _moteur.Rappelle = Rappeler;
            _moteur.PeutRappeler = () => Repos.RappelUtile(_rappels);
            _moteur.VoixOccupee = () => Speech.IsBusy;
            _moteur.Son = (nom, n) =>
            {
                if ((_incruste || VoixDAbord) && Speech.EnPhrase) return;      // on apprend en écoutant : un « pouf » couperait la phrase net (même canal)
                switch (nom)
                {
                    case "klaxon": SoundFx.Honk(); break;
                    case "splat": SoundFx.Splat(); break;
                    case "pof": SoundFx.Puff(); break;
                    case "pschhh": SoundFx.Sizzle(); break;
                    case "plouf": SoundFx.Plouf(); break;
                    case "pouet": SoundFx.Honk(); break;
                    case "tambour": SoundFx.Drum(); break;
                    case "boum": SoundFx.Boom(); break;
                    case "sifflet": SoundFx.Whistle(); break;
                    case "clic": SoundFx.Shutter(); break;
                    case "boite": SoundFx.Can(n); break;
                    case "choc": SoundFx.CanHit(); break;
                    case "lancer": SoundFx.Whoosh(); break;
                    case "oiseau": SoundFx.BirdChirp(n); break;
                    case "note": SoundFx.PlayNote(n); break;
                    default: SoundFx.PopSound(); break;
                }
            };
            _moteur.Bravo = () => { _consigne = null; _rappels = 0; if (!_incruste) RewardStore.Add(); try { _fete?.Invoke(); } catch { } try { ApresBravo?.Invoke(); } catch { } };

            // Le doigt et la souris : toucher la scène, c'est y poser le pointeur (et un jeu peut agir tout de suite).
            // Sans cela, dès qu'un capteur de regard est branché, c'est lui seul qui pilote — et s'il ne voit personne
            // (un parent qui montre du doigt, de côté), rien ne répond.
            _racine.MouseLeftButtonDown += (s, e) =>
            {
                if (GameControl.Paused) return;
                if (_montre.Elapsed.TotalSeconds - _clicDuRegard < 0.3) return;      // ce clic-là vient du regard, pas d'un doigt
                Point p; try { p = e.GetPosition(_monde); } catch { return; }
                _rappels = 0;
                _doigt = p; _doigtAppuye = true; _doigtJusqua = _horloge + TenueDuDoigt;
                try { _moteur.Touche(p.X, p.Y); } catch (Exception ex) { if (_pannes++ < 3) Lib.Log.Write("jeu", _nom + " (doigt) : " + ex); }
            };
            _racine.MouseMove += (s, e) =>
            {
                if (!_doigtAppuye) return;
                if (e.LeftButton != System.Windows.Input.MouseButtonState.Pressed) { _doigtAppuye = false; return; }
                try { _doigt = e.GetPosition(_monde); _doigtJusqua = _horloge + TenueDuDoigt; } catch { }
            };
            _racine.MouseLeftButtonUp += (s, e) => { _doigtAppuye = false; };

            _tic.Tick += (s, e) => Tic();
#if VITRINE
            // la vitrine (Lib/Vitrine.cs, « joue-bien ») demande où est la bonne réponse, pour jouer comme un enfant qui a compris
            Lib.Vitrine.Appuyer = id => _moteur.Appuie(id);
            Lib.Vitrine.BonneCible = () =>
            {
                if (!_racine.IsVisible || !_moteur.ProchaineCible(out double x, out double y)) return null;
                return _monde.PointToScreen(new Point(x, y));
            };
#endif
            _hote.Loaded += (s, e) =>
            {
                if (!_incruste) GazeGate.PushTargetsOnly();      // le regard n'actionne que le bouton retour
                GazeFeed.Sample += SurRegard;
                if (DwellController.Instance != null) DwellController.Instance.Clicked += SurClicDuRegard;
                if (!_incruste) Usage.GameStart(_nom);
                _debut = DateTime.Now;
                DemarreSon();
                _montre.Restart(); _dernier = 0;
                _moteur.Demarre();
                _tic.Start();
            };
            _hote.Unloaded += (s, e) =>
            {
                _tic.Stop();
                GazeFeed.Sample -= SurRegard;
                if (DwellController.Instance != null) DwellController.Instance.Clicked -= SurClicDuRegard;
                try { _son?.Stop(); _son?.Close(); } catch { }
                _son = null;
                if (_incruste) return;
                GazeGate.PopTargetsOnly();
                GazeStats.RecordGame(_nom, (DateTime.Now - _debut).TotalSeconds, _moteur.Reussites);
                Usage.GameStop();
            };
        }

        private void PlaceHorizon()
        {
            double w = _racine.ActualWidth, h = _racine.ActualHeight;
            if (w < 10 || h < 10) return;
            double k = Math.Min(w / VecMoteur.W, h / VecMoteur.H), haut = (h - VecMoteur.H * k) / 2;
            double o = Math.Max(0.05, Math.Min(0.98, (haut + _moteur.Horizon * k) / h));
            _cielBas.Offset = o; _solHaut.Offset = o;
        }

        private void DemarreSon()
        {
            if (_bruitDeFond == null) return;
            try
            {
                _son = new MediaPlayer { Volume = 0 };
                var lecteur = _son;
                lecteur.MediaEnded += (s, e) => { lecteur.Position = TimeSpan.Zero; lecteur.Play(); };
                lecteur.Open(new Uri(_bruitDeFond()));
                lecteur.Play();
            }
            catch { _son = null; }
        }

        /// <summary>Le temps pendant lequel le pointeur reste posé là où le doigt a touché : de quoi laisser un jeu
        /// qui attend le regard (le poisson qui mord) aller au bout.</summary>
        private double TenueDuDoigt => Math.Max(2.0, _moteur.Fixation + 1.0);
        private bool DoigtPose => _doigtAppuye || _horloge < _doigtJusqua;
        /// <summary>Rien n'a bougé depuis une minute : l'enfant est parti et le pointeur est resté là. Sans cela, le jeu continuait tout seul
        /// (les poissons mordaient sous un pointeur immobile, et la voix les nommait). Le premier vrai mouvement rend la main.</summary>
        private static bool PointeurFige => Repos.SecondesSansPersonne > 60;
        private void SurClicDuRegard(Point ecran) { _clicDuRegard = _montre.Elapsed.TotalSeconds; _rappels = 0; }

        // Le jeu redemande parce que rien ne se passe. Deux fois, pas plus, et seulement s'il y a quelqu'un : sinon la tablette parlait
        // toute seule, sans fin, et sa propre voix l'empêchait de se mettre au repos.
        private string _consigne;
        private int _rappels;
        private void Rappeler(string s)
        {
            if (Repos.RappelUtile(_rappels)) { _rappels++; Speech.Say(s); return; }
            if (_rappels < 99) { _rappels = 99; Lib.Log.Write("jeu", _nom + " : je me tais (" + (Repos.SecondesSansPersonne >= 30 ? "personne devant" : "déjà redit") + ")"); }
        }

        private void SurRegard(Point ecran, bool valide)
        {
            _flux = _horloge;      // le moteur du regard tourne (même si l'enfant regarde ailleurs)
            if (!valide) return;
            _fluxValide = _horloge;
            if (DoigtPose || PointeurFige) return;      // le doigt posé a la main ; un pointeur figé n'est personne
            try { var p = _monde.PointFromScreen(ecran); _moteur.Regard(p.X, p.Y); } catch { }
        }

        private void Tic()
        {
            // Le temps réel écoulé : si l'affichage a pris du retard, le jeu le rattrape en plusieurs petits pas
            // (au lieu de tourner au ralenti — une fixation d'une seconde doit durer une seconde).
            double maintenant = _montre.Elapsed.TotalSeconds;
            double dt = Math.Min(0.3, maintenant - _dernier);
            _dernier = maintenant;
            if (dt <= 0) return;
            bool pause = GameControl.Paused;      // une surcouche (Parler, écoute) est ouverte : tout attend
            if (_son != null) { try { _son.Volume = pause || SoundFx.Hold ? 0 : _moteur.Bruit * 0.5; } catch { } }
            if (pause) return;
            _horloge += dt;

            // Le doigt posé (ou qui vient de toucher) : le pointeur du jeu reste là, quoi que dise le regard.
            if (_doigtAppuye && System.Windows.Input.Mouse.LeftButton != System.Windows.Input.MouseButtonState.Pressed) _doigtAppuye = false;
            if (_doigtAppuye) Repos.Activite();      // un doigt qui reste posé, c'est quelqu'un
            if (DoigtPose && !_doigtAppuye && _racine.IsMouseOver)
            {
                // une souris qui repart après le clic reprend la main tout de suite
                try { var m = System.Windows.Input.Mouse.GetPosition(_monde); if (Math.Abs(m.X - _doigt.X) + Math.Abs(m.Y - _doigt.Y) > 30) _doigtJusqua = -1; } catch { }
            }
            if (DoigtPose) _moteur.Regard(_doigt.X, _doigt.Y);
            else if (_racine.IsMouseOver && !PointeurFige && !(_moteur.ChoisitEnFixant && Lib.Settings.Load().AuDoigt))
            {
                try
                {
                    var p = System.Windows.Input.Mouse.GetPosition(_monde);
                    if (Math.Abs(p.X - _sourisVue.X) + Math.Abs(p.Y - _sourisVue.Y) > 4) { _sourisVue = p; _sourisBouge = _horloge; }
                    // Sans moteur de regard, l'eau suit le pointeur tant qu'il est sur le jeu, même immobile. Avec un
                    // capteur branché qui ne voit personne, elle suit une souris qui BOUGE (un pointeur figé là où le
                    // regard l'a laissé ne doit rien déclencher).
                    if (_horloge - _flux > 1 || (_horloge - _fluxValide > 1 && _horloge - _sourisBouge < 1.5)) _moteur.Regard(p.X, p.Y);
                }
                catch { }
            }

            // le temps de fixation réglé dans l'application vaut aussi pour les jeux qui attendent le regard eux-mêmes
            try { if (GazeStats.GetDwell != null) _moteur.Fixation = Math.Max(0.3, Math.Min(2.5, GazeStats.GetDwell() / 1000.0)); } catch { }
            // Une erreur ici ne doit jamais arrêter l'horloge : WPF ne relance pas un DispatcherTimer dont le Tick a levé
            // une exception, et le jeu resterait figé sur la dernière image.
            try
            {
                AvantImage?.Invoke();
                for (double reste = dt; reste > 0.0005; reste -= 0.05) _moteur.Avance(Math.Min(0.05, reste));
                Dessine();
                ApresImage?.Invoke();
            }
            catch (Exception ex)
            {
                if (_pannes++ < 3) Lib.Log.Write("jeu", _nom + " : " + ex);
                for (int i = 0; i < _etats.Length; i++) _etats[i] = -1;      // tout sera reposé à la prochaine image
            }
        }
        private int _pannes;

        // ------------------------------------------------------------------
        //  Le dessin : chaque objet du moteur a sa « vue » WPF, qu'on déplace à chaque image
        // ------------------------------------------------------------------
        private sealed class Vue
        {
            public FrameworkElement Ui;
            public readonly TranslateTransform T = new TranslateTransform();
            public readonly ScaleTransform S = new ScaleTransform(1, 1);
            public readonly RotateTransform R = new RotateTransform(0);
            public int Etat = -1;
            public double Decalage = double.NaN;
            public bool Visible = true;
        }

        private void Dessine()
        {
            var calques = _moteur.Calques;
            bool change = false;
            // En deux temps : on vide d'abord tous les calques qui ont changé, puis on les remplit. Un objet qui passe
            // d'un calque à un autre (la boîte touchée qui part derrière la table) doit avoir quitté l'ancien avant
            // d'entrer dans le nouveau, sinon WPF refuse (« déjà l'enfant d'un autre élément »).
            for (int i = 0; i < calques.Length; i++)
                if (calques[i].Etat != _etats[i]) { change = true; _calques[i].Children.Clear(); }
            if (change)
                for (int i = 0; i < calques.Length; i++)
                {
                    if (calques[i].Etat == _etats[i]) continue;
                    _etats[i] = calques[i].Etat;
                    foreach (var o in calques[i].Objets)
                    {
                        var ui = VueDe(o).Ui;
                        if (ui.Parent is Panel ancien) ancien.Children.Remove(ui);
                        _calques[i].Children.Add(ui);
                    }
                }
            if (change)
            {
                // on oublie les vues des objets que le moteur a retirés
                var vivants = new HashSet<VecObjet>();
                foreach (var c in calques) foreach (var o in c.Objets) vivants.Add(o);
                var morts = new List<VecObjet>();
                foreach (var k in _vues.Keys) if (!vivants.Contains(k)) morts.Add(k);
                foreach (var k in morts) _vues.Remove(k);
            }

            foreach (var c in calques)
                foreach (var o in c.Objets)
                {
                    var v = _vues[o];
                    bool visible = o.Op > 0.003;
                    if (visible != v.Visible) { v.Visible = visible; v.Ui.Visibility = visible ? Visibility.Visible : Visibility.Collapsed; }
                    if (!visible) continue;
                    if (v.T.X != o.X) v.T.X = o.X;
                    if (v.T.Y != o.Y) v.T.Y = o.Y;
                    if (v.R.Angle != o.R) v.R.Angle = o.R;
                    if (v.S.ScaleX != o.SX) v.S.ScaleX = o.SX;
                    if (v.S.ScaleY != o.SY) v.S.ScaleY = o.SY;
                    if (v.Ui.Opacity != o.Op) v.Ui.Opacity = o.Op;
                    if ((o.Genre == VecGenre.Plein || o.Genre == VecGenre.Ligne) && v.Etat != o.Etat)
                    {
                        v.Etat = o.Etat;
                        ((Path)v.Ui).Data = Contour(o.Points, o.Genre == VecGenre.Plein);
                    }
                    // un mot qui change (un compteur, le nombre d'un wagon) se redessine
                    if (o.Genre == VecGenre.Texte && v.Etat != o.Etat) { v.Etat = o.Etat; EcrisMot((Canvas)v.Ui, o); }
                    if (o.Genre == VecGenre.Ligne && v.Decalage != o.Decalage) { v.Decalage = o.Decalage; ((Path)v.Ui).StrokeDashOffset = o.Decalage; }
                }

            // les zones que l'enfant peut choisir : un bouton invisible sur chacune (le regard le choisit comme partout ailleurs)
            if (_moteur.Zones != null && _moteur.EtatDesZones != _zonesVues)
            {
                _zonesVues = _moteur.EtatDesZones;
                _boutons.Children.Clear();
                foreach (var z in _moteur.Zones)
                {
                    string id = z.Id;
                    var b = new Button { Width = z.L, Height = z.H, Template = BoutonInvisible, Focusable = false, Cursor = System.Windows.Input.Cursors.Hand };
                    // un appui tenu plus d'une seconde et demie : le geste d'un adulte (le regard ne fait que des appuis brefs)
                    double appuye = -1;
                    b.PreviewMouseLeftButtonDown += (s, e) => { appuye = _montre.Elapsed.TotalSeconds; };
                    b.Click += (s, e) =>
                    {
                        if (GameControl.Paused) return;
                        bool tenu = appuye >= 0 && _montre.Elapsed.TotalSeconds - appuye > 1.5; appuye = -1;
                        if (tenu) _moteur.AppuieLong(id); else _moteur.Appuie(id);
                    };
                    Canvas.SetLeft(b, z.X); Canvas.SetTop(b, z.Y);
                    _boutons.Children.Add(b);
                }
            }

            // le fond de la page et les points d'avancement
            string fond = _moteur.CielHaut + _moteur.CielBas + _moteur.Sol;
            if (fond != _fondVu)
            {
                _fondVu = fond;
                _cielHaut.Color = Couleur(_moteur.CielHaut); _cielBas.Color = Couleur(_moteur.CielBas);
                _solHaut.Color = _solBas.Color = Couleur(_moteur.Sol);
            }
            if (_moteur.Etape != _numeroVu)
            {
                _numeroVu = _moteur.Etape;
                _points.Children.Clear();
                for (int i = 0; i < _moteur.Etapes; i++)
                    _points.Children.Add(new Ellipse { Width = 18, Height = 18, Margin = new Thickness(5, 0, 5, 0), Stroke = Brushes.White, StrokeThickness = 3, Opacity = 0.9,
                        Fill = i < _numeroVu ? Brosse("#FFE066") : i == _numeroVu ? Brushes.White : Brushes.Transparent });
            }
        }

        private static readonly ControlTemplate BoutonInvisible = FaisBoutonInvisible();
        private static ControlTemplate FaisBoutonInvisible()
        {
            var bord = new FrameworkElementFactory(typeof(Border));
            bord.SetValue(Border.BackgroundProperty, Brushes.Transparent);
            bord.SetValue(Border.CornerRadiusProperty, new CornerRadius(26));
            var t = new ControlTemplate(typeof(Button)) { VisualTree = bord };
            t.Seal();
            return t;
        }

        /// <summary>Une image de la scène telle qu'elle est dessinée (x, y, largeur, hauteur dans le repère du jeu).</summary>
        public System.Windows.Media.Imaging.BitmapSource Capture(int x, int y, int largeur, int hauteur)
        {
            var image = new System.Windows.Media.Imaging.RenderTargetBitmap((int)VecMoteur.W, (int)VecMoteur.H, 96, 96, PixelFormats.Pbgra32);
            var dessin = new DrawingVisual();
            using (var c = dessin.RenderOpen())
            {
                c.DrawRectangle(_racine.Background, null, new Rect(0, 0, VecMoteur.W, VecMoteur.H));
                c.DrawRectangle(new VisualBrush(_monde) { Stretch = Stretch.Fill, ViewboxUnits = BrushMappingMode.Absolute, Viewbox = new Rect(0, 0, VecMoteur.W, VecMoteur.H) }, null, new Rect(0, 0, VecMoteur.W, VecMoteur.H));
            }
            image.Render(dessin);
            var morceau = new System.Windows.Media.Imaging.CroppedBitmap(image, new Int32Rect(x, y, largeur, hauteur));
            morceau.Freeze();
            return morceau;
        }

        private Vue VueDe(VecObjet o)
        {
            if (_vues.TryGetValue(o, out var v)) return v;
            v = new Vue();
            switch (o.Genre)
            {
                case VecGenre.Dessin: v.Ui = DessineDessin(o); break;
                case VecGenre.Plein:
                    var plein = new Path { Fill = Brosse(o.Couleur) };
                    if (o.Decoupe != null) plein.Clip = Trace(_moteur.Dessins[o.Decoupe][0].D);
                    v.Ui = plein;
                    break;
                case VecGenre.Ligne:
                    var ligne = new Path { Stroke = Brosse(o.Couleur), StrokeThickness = o.Epaisseur, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round, StrokeLineJoin = PenLineJoin.Round };
                    if (o.Tiret > 0) { ligne.StrokeDashArray = new DoubleCollection { o.Tiret, o.Espace }; ligne.StrokeDashCap = PenLineCap.Round; }
                    v.Ui = ligne;
                    break;
                case VecGenre.Image:
                    // une image de la banque d'images (ou son repli), dans un carré de 200 centré sur l'origine
                    var cadre = new Canvas();
                    try { var image = Art.Visual(o.Image, "📦", 200); Canvas.SetLeft(image, -100); Canvas.SetTop(image, -100); cadre.Children.Add(image); } catch { }
                    v.Ui = cadre;
                    break;
                default: v.Ui = DessineMot(o); v.Etat = o.Etat; break;
            }
            v.Ui.IsHitTestVisible = false;
            var g = new TransformGroup();
            g.Children.Add(v.S); g.Children.Add(v.R); g.Children.Add(v.T);
            v.Ui.RenderTransform = g;
            _vues[o] = v;
            return v;
        }

        private Canvas DessineDessin(VecObjet o)
        {
            var c = new Canvas();
            // Un très grand dessin (un décor de plusieurs centaines de formes) est peint une fois pour toutes dans une
            // image que la carte graphique garde : il ne coûte plus rien aux images suivantes.
            if (_moteur.Dessins[o.Dessin].Length > 150) c.CacheMode = new BitmapCache { RenderAtScale = 2, SnapsToDevicePixels = true };
            foreach (var f in _moteur.Dessins[o.Dessin])
            {
                var p = new Path { Data = Trace(f.D), StrokeLineJoin = PenLineJoin.Round, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round };
                if (f.G != null) p.Fill = Degrade(f.G, o.Couleurs);
                else if (f.F != null) p.Fill = Brosse(Choisie(f.F, o.Couleurs));
                if (f.S != null && f.W > 0) { p.Stroke = Brosse(Choisie(f.S, o.Couleurs)); p.StrokeThickness = f.W; }
                if (f.O < 1) p.Opacity = f.O;
                c.Children.Add(p);
            }
            return c;
        }

        /// <summary>Un dessin seul, pour orner une page hors de toute scène (la lettre au Père Noël…) : ses formes dans un
        /// Canvas sans taille, dont l'origine est celle du dessin. On peut le grandir, le pencher, le retourner.</summary>
        internal static Canvas Vignette(VecForme[] formes, double echelle = 1, double angle = 0, bool miroirX = false, bool miroirY = false, params string[] couleurs)
        {
            var c = new Canvas { Width = 0, Height = 0, IsHitTestVisible = false };
            foreach (var f in formes)
            {
                var p = new Path { Data = Trace(f.D), StrokeLineJoin = PenLineJoin.Round, StrokeStartLineCap = PenLineCap.Round, StrokeEndLineCap = PenLineCap.Round };
                if (f.G != null) p.Fill = Degrade(f.G, couleurs);
                else if (f.F != null) p.Fill = Brosse(Choisie(f.F, couleurs));
                if (f.S != null && f.W > 0) { p.Stroke = Brosse(Choisie(f.S, couleurs)); p.StrokeThickness = f.W; }
                if (f.O < 1) p.Opacity = f.O;
                c.Children.Add(p);
            }
            var t = new TransformGroup();
            t.Children.Add(new ScaleTransform(miroirX ? -echelle : echelle, miroirY ? -echelle : echelle));
            if (angle != 0) t.Children.Add(new RotateTransform(angle));
            c.RenderTransform = t;
            return c;
        }

        /// <summary>Un mot de bande dessinée : les lettres cernées de sombre, centrées sur l'origine.</summary>
        private static Canvas DessineMot(VecObjet o)
        {
            var c = new Canvas();
            EcrisMot(c, o);
            return c;
        }

        private static void EcrisMot(Canvas c, VecObjet o)
        {
            c.Children.Clear();
            try
            {
                var ft = new FormattedText(o.Texte ?? "", CultureInfo.GetCultureInfo("fr-FR"), FlowDirection.LeftToRight,
                    new Typeface(new FontFamily("Arial Black, Arial"), FontStyles.Normal, FontWeights.Black, FontStretches.Normal), o.Taille, Brushes.Black, 1.0);
                var g = ft.BuildGeometry(new Point(-ft.Width / 2, -ft.Height / 2));
                if (g.CanFreeze) g.Freeze();
                c.Children.Add(new Path { Data = g, Stroke = Brosse("#2A1C4E"), StrokeThickness = 10, StrokeLineJoin = PenLineJoin.Round });
                c.Children.Add(new Path { Data = g, Fill = Brosse(o.Couleur) });
            }
            catch { }
        }

        private static Geometry Contour(double[] pts, bool ferme)
        {
            var g = new StreamGeometry();
            if (pts != null && pts.Length >= 4)
                using (var ctx = g.Open())
                {
                    ctx.BeginFigure(new Point(pts[0], pts[1]), ferme, ferme);
                    for (int i = 2; i + 1 < pts.Length; i += 2) ctx.LineTo(new Point(pts[i], pts[i + 1]), true, true);
                }
            g.Freeze();
            return g;
        }

        // ------------------------------------------------------------------
        //  Tracés, couleurs et dégradés (gardés en mémoire : on ne les refait pas à chaque objet)
        // ------------------------------------------------------------------
        private static readonly Dictionary<string, Geometry> Traces = new Dictionary<string, Geometry>();
        private static readonly Dictionary<string, Brush> Brosses = new Dictionary<string, Brush>();

        private static Geometry Trace(string d)
        {
            if (!Traces.TryGetValue(d, out var g))
            {
                g = Geometry.Parse(d);
                if (g.CanFreeze) g.Freeze();
                Traces[d] = g;
            }
            return g;
        }

        private static Color Couleur(string c, double opacite = 1)
        {
            Color k;
            try { k = (Color)ColorConverter.ConvertFromString(c); } catch { k = Colors.Magenta; }
            if (opacite < 1) k.A = (byte)Math.Round(255 * Math.Max(0, opacite));
            return k;
        }

        private static Brush Brosse(string c)
        {
            if (!Brosses.TryGetValue(c, out var b))
            {
                var s = new SolidColorBrush(Couleur(c));
                s.Freeze();
                Brosses[c] = b = s;
            }
            return b;
        }

        private static string Choisie(string v, string[] couleurs)
        {
            if (v == null) return null;
            if (v[0] != '$') return v;
            if (couleurs != null)
                for (int i = 0; i + 1 < couleurs.Length; i += 2)
                    if (couleurs[i] == v.Substring(1)) return couleurs[i + 1];
            return "#FF00FF";
        }

        /// <summary>Un dégradé écrit « L;x1;y1;x2;y2|position;couleur;opacité|… » (droit) ou « R;cx;cy;r|… » (rond), dans le repère du dessin.</summary>
        private static Brush Degrade(string g, string[] couleurs)
        {
            string cle = couleurs == null ? g : g + "#" + string.Join(",", couleurs);
            if (Brosses.TryGetValue(cle, out var b)) return b;
            var inv = CultureInfo.InvariantCulture;
            var parts = g.Split('|');
            var e = parts[0].Split(';');
            GradientBrush d;
            if (e[0] == "L")
                d = new LinearGradientBrush { MappingMode = BrushMappingMode.Absolute, StartPoint = new Point(double.Parse(e[1], inv), double.Parse(e[2], inv)), EndPoint = new Point(double.Parse(e[3], inv), double.Parse(e[4], inv)) };
            else
            {
                var centre = new Point(double.Parse(e[1], inv), double.Parse(e[2], inv));
                double r = double.Parse(e[3], inv);
                d = new RadialGradientBrush { MappingMode = BrushMappingMode.Absolute, Center = centre, GradientOrigin = centre, RadiusX = r, RadiusY = r };
            }
            for (int i = 1; i < parts.Length; i++)
            {
                var a = parts[i].Split(';');
                d.GradientStops.Add(new GradientStop(Couleur(Choisie(a[1], couleurs), double.Parse(a[2], inv)), double.Parse(a[0], inv)));
            }
            d.Freeze();
            Brosses[cle] = d;
            return d;
        }
    }
}

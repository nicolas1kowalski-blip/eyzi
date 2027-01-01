using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Lib;
using MesPremiersJeux.Views;

namespace MesPremiersJeux
{
    public partial class MainWindow : Window
    {
        // Sources du regard : créées/détruites par StartGazeSources() selon le
        // PILOTE choisi dans les réglages (auto / direct / pro / curseur).
        private GazeService _gaze;
        private ProGazeSource _pro;
        private StreamEngineSource _stream; // moteur bas niveau (comme Grid 3)
        private System.Windows.Threading.DispatcherTimer _fallbackWatch;
        private string _srcName = "Regard";
        private int _clicks;
        private DwellController _dwell;
        private Settings _settings;

        private readonly Dictionary<string, FrameworkElement> _views = new Dictionary<string, FrameworkElement>();

        // Sauvegarde pour la bascule plein écran.
        private WindowStyle _prevStyle;
        private ResizeMode _prevResize;
        private WindowState _prevState;
        private bool _prevTopmost;
        private Rect _prevRect;
        private bool _isFullscreen;

        // ------------------------------------------------------------------
        //  LE DOIGT. Un doigt posé plus d'une demi-seconde devient, pour Windows, un CLIC DROIT : l'application ne recevait
        //  rien, et l'enfant qui appuie lentement croyait que rien ne marche. Windows demande à chaque appui s'il doit
        //  attendre ; on lui répond que non, ni pour l'appui long, ni pour les petits balayages. (Le réglage de WPF,
        //  Stylus.IsPressAndHoldEnabled, ne suffit pas : mesuré, tous les appuis longs restaient perdus.)
        // ------------------------------------------------------------------
        protected override void OnSourceInitialized(EventArgs e)
        {
            base.OnSourceInitialized(e);
#if VITRINE
            if (Lib.Vitrine.SansReglageDuDoigt) return; // le témoin : comme avant
#endif
            try { (PresentationSource.FromVisual(this) as System.Windows.Interop.HwndSource)?.AddHook(AppuiLong); }
            catch (Exception ex) { Lib.Log.Write("doigt", ex.Message); }
        }

        private static IntPtr AppuiLong(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
        {
            const int WM_TABLET_QUERYSYSTEMGESTURESTATUS = 0x02CC;
            if (msg != WM_TABLET_QUERYSYSTEMGESTURESTATUS) return IntPtr.Zero;
            handled = true;
            return new IntPtr(0x00000001 | 0x00000008 | 0x00000010 | 0x00010000); // ni appui long, ni ses effets, ni balayages
        }

        public MainWindow()
        {
            Views.Splash.Status("Préparation des activités…");
            InitializeComponent();
            Emoji.FixTree(TopBar); // les emojis des onglets en couleur
            MettreLesOnglets();
            WireAdminButton();
            // Mode immersif : masque/affiche la barre du haut pendant une activité.
            Chrome.Changed += () => Dispatcher.Invoke(() =>
            {
                TopBar.Visibility = Chrome.Immersive ? Visibility.Collapsed : Visibility.Visible;
                ApplyTiles(); // pendant une activité : Oui/Non cachés, Parler réduit
                Speech.ScreenChanged(); // entrer dans une activité ou en sortir : l'ancienne voix se tait
            });
            BuildViews();
            Loaded += OnLoaded;
#if VITRINE
            Loaded += (s, e) => Lib.Vitrine.Demarrer(this); // le film du site (compilation « vitrine » seulement)
#endif
            Closed += (s, e) =>
            {
                try { System.IO.File.Delete(CrashFlag); } catch { } // fermeture normale : pas un plantage
                StopGazeSources();
                PiperTts.Shutdown(); // le moteur de voix hors ligne ne reste pas en arrière-plan
                // Mise à jour en cours : fermeture RAPIDE (l'envoi au nuage attendra
                // la prochaine fermeture ; les statistiques ont 3 s au plus).
                bool updating = Updater.PendingSetup != null;
                Usage.AtExit(_settings, updating ? 3 : 8);
                if (!updating) CloudSyncAtExit();
            };
        }

        private void BuildViews()
        {
            var coloring = new ColoringView();
            coloring.ToggleFullscreenRequested += (s, e) => ToggleFullscreen();

            // 🏠 L'accueil : bonjour, la date, l'ami du jour… et les grands boutons.
            var accueil = new AccueilView();
            _accueil = accueil;
            accueil.Navigate += id =>
            {
                if (id.StartsWith("monde:")) SelectWorld(id.Substring(6));
                else if (id == "parcours") Parcours_Click(this, null);
                else if (id == "avent") { Select("games"); (_views["games"] as GamesView)?.OuvreAvent(); }      // le calendrier de l'Avent, tout droit
                else if (id == "lettre") { Select("games"); (_views["games"] as GamesView)?.OuvreLettre(); }    // la lettre au Père Noël, tout droit
                else if (id.StartsWith("jeu:")) OuvreJeuDuJour(id.Substring(4));
                else if (id.StartsWith("histoire:")) OuvreHistoireDuJour(id.Substring(9));
                else if (id.StartsWith("chanson:")) OuvreChansonDuJour(id.Substring(8));
                else if (id == "humeurs") Humeurs_Click(this, null);
                else Select(id);
            };
            _views["accueil"] = accueil;
            var stories = new StoriesView();
            stories.RetourAccueil += () => Select("accueil");  // l'histoire du jour, ouverte depuis l'accueil, y ramène
            _views["stories"] = stories;
            var games = new GamesView();
            games.Navigate += id => Select(id);               // Coloriage, Musique depuis le monde Jouer
            _views["games"] = games;
            var edu = new EducationView();
            edu.Navigate += id => { if (id == "parcours") Parcours_Click(this, null); else Select(id); }; // Histoires, Parcours depuis Apprendre
            _views["edu"] = edu;
            var parler = new ParlerView();
            parler.BackRequested += () => Select("accueil");
            _views["parler"] = parler;
            _views["coloring"] = coloring;
            _views["music"] = new MusicView();
            var creer = new CreerView();
            creer.Navigate += id => Select(id);               // Coloriage, Mes musiques depuis le monde Créer
            _views["creer"] = creer;
            var tv = new TvView();
            tv.BackRequested += () => { (_views["games"] as GamesView)?.ShowRoot(); Select("games"); };
            _views["tv"] = tv;
            _views["humeurs"] = new HumeursView();            // les humeurs animées, ouvertes par le logo
            _views["doudou"] = new DoudouView();              // 🧸 Mon doudou : la peluche en 3D, qui suit la vraie
            _vie = new VieView();                             // 📖 Ma vie : le cahier de vie envoyé depuis le téléphone
            _views["vie"] = _vie;

            foreach (var v in _views.Values)
            {
                v.Visibility = Visibility.Collapsed;
                ContentHost.Children.Add(v);
            }
            Select("accueil");

            // 👂 L'écoute en surcouche : « Dis Eyzi » n'importe où, la grille se pose sur l'écran, puis l'activité reprend.
            _ecoute = new EcouteView();
            _ecoute.CloseRequested += FermerEcoute;
            _ecoute.PauseRequested += () => EndPause(true);
            _ecoute.MotsRequested += () => { FermerEcoute(); SelectWorld("parler"); };
            EcouteHost.Children.Add(_ecoute);

            // La boutique de récompenses (surcouche plein écran).
            _shop = new RewardShopView();
            _shop.CloseRequested += () => ShopHost.Visibility = Visibility.Collapsed;
            _shop.MusicRequested += () =>
            {
                ShopHost.Visibility = Visibility.Collapsed;
                Select("music");
            };
            ShopHost.Children.Add(_shop);

            // 📒 Le carnet de progrès (ouvert par le parent depuis les réglages : la porte « Mes étoiles » n'est plus sur l'accueil pour le moment).
            _book = new ProgressBookView();
            _book.CloseRequested += () => BookHost.Visibility = Visibility.Collapsed;
            _book.ShopRequested += () => { BookHost.Visibility = Visibility.Collapsed; Shop_Click(this, null); };
            BookHost.Children.Add(_book);

            // 🙋 Je choisis (ouvert par le parent depuis les réglages).
            _choice = new ChoiceView();
            _choice.CloseRequested += () => { ChoiceHost.Visibility = Visibility.Collapsed; _choice.MarkClosed(); };
            ChoiceHost.Children.Add(_choice);

            // Le parcours du jour (séance rituelle en pictogrammes).
            _parcours = new ParcoursView { Visibility = Visibility.Collapsed };
            // Le parcours est fini : la boutique s'ouvre par-dessus l'accueil (la fermer ramenait sur une page de parcours vide).
            _parcours.ShopRequested += () => { Select("accueil"); ShopHost.Visibility = Visibility.Visible; _shop.Open(); };
            _parcours.ExitRequested += () => Select("edu"); // le parcours se trouve dans le monde Apprendre
            _views["parcours"] = _parcours;
            ContentHost.Children.Add(_parcours);

            // 💬 La grille de communication + son bouton « Parler », posés
            // au-dessus de TOUT (jeux en plein écran, boutique) sauf le regard.
            _comm = new CommBoard { Visibility = Visibility.Collapsed };
            _comm.CloseRequested += CloseComm;
            _commBtn = CommBoard.MakeOpenButton();
            _commBtn.Click += (s, e) => OpenComm();
            _yesNo = CommBoard.MakeYesNoBar();
            int gi = RootGrid.Children.IndexOf(GazeLayer);
            RootGrid.Children.Insert(gi, _yesNo);
            RootGrid.Children.Insert(gi + 1, _commBtn);
            RootGrid.Children.Insert(gi + 2, _comm);
            // Un appel passe devant tout : devant le tableau de communication et la petite tuile « Parler » aussi.
            RootGrid.Children.Remove(AppelHost);
            RootGrid.Children.Insert(RootGrid.Children.IndexOf(GazeLayer), AppelHost);
        }

        private CommBoard _comm;
        private Button _commBtn;
        private FrameworkElement _yesNo;

        private void YesNo_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null) return;
            _settings.YesNoButtons = YesNoCheck.IsChecked == true;
            _settings.Save();
            ApplyTiles();
        }

        private void TilesInGames_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null) return;
            _settings.HideYesNoInGames = HideYesNoCheck.IsChecked == true;
            _settings.HideTalkInGames = HideTalkCheck.IsChecked == true;
            _settings.Save();
            ApplyTiles();
        }

        /// <summary>
        /// Les tuiles Oui/Non et Parler selon le moment : cachées quand le tableau
        /// de communication est ouvert ; pendant une activité (mode immersif),
        /// Oui/Non disparaissent (les jeux ont leurs propres réponses) et Parler
        /// reste, réduit et discret — c'est le canal d'urgence de l'enfant.
        /// </summary>
        private void ApplyTiles()
        {
            if (_commBtn == null || _yesNo == null) return;
            // L'administration aussi : posées par-dessus, les tuiles cachaient « Quitter Eyzi » et le numéro de version.
            // L'écoute de même : elles couvraient les boutons de l'adulte, et le regard ne les vise pas à travers la surcouche.
            if (CommBoard.IsOpen || _coinPause || AdminHost.Visibility == Visibility.Visible || EcouteHost.Visibility == Visibility.Visible || AdoActif)
            {
                _commBtn.Visibility = Visibility.Collapsed;
                _yesNo.Visibility = Visibility.Collapsed;
                return;
            }
            bool inGame = Chrome.Immersive;
            bool yesOn = _settings == null || _settings.YesNoButtons;
            bool talkOn = _settings == null || _settings.CommButton;
            bool hideYes = inGame && (_settings == null || _settings.HideYesNoInGames);
            bool hideTalk = inGame && _settings != null && _settings.HideTalkInGames;
            if (_views.TryGetValue("doudou", out var dou) && dou.Visibility == Visibility.Visible) hideYes = true;      // le doudou en 3D passerait devant elles
            if (_vie != null && _vie.Visibility == Visibility.Visible) hideYes = true;      // elles couvraient « Je dis », et le titre des souvenirs
            _yesNo.Visibility = yesOn && !hideYes ? Visibility.Visible : Visibility.Collapsed;
            _commBtn.Visibility = talkOn && !hideTalk ? Visibility.Visible : Visibility.Collapsed;
            double k = inGame ? 0.6 : 0.85; // Parler réduit pendant le jeu (LayoutTransform : le glisser-déposer garde son RenderTransform)
            if (!(_yesNo.LayoutTransform is ScaleTransform)) _yesNo.LayoutTransform = new ScaleTransform(0.85, 0.85);
            Chrome.Reserver(!inGame && (_yesNo.Visibility == Visibility.Visible || _commBtn.Visibility == Visibility.Visible) ? 122 : 0, inGame && _commBtn.Visibility == Visibility.Visible ? 88 : 0);      // les pages de menu s'arrêtent au-dessus
            if (!(_commBtn.LayoutTransform is ScaleTransform sc) || Math.Abs(sc.ScaleX - k) > 0.01)
                _commBtn.LayoutTransform = new ScaleTransform(k, k);
            _commBtn.Opacity = inGame ? 0.82 : 1.0;
        }

        private void OpenComm()
        {
            SortirDuRepos();
            Speech.Stop();
            Speech.Hold = true;              // les jeux se taisent, la grille parle
            SoundFx.Hold = true;             // … leurs bruitages aussi
            Games.GameControl.Paused = true; // … et leurs suites programmées attendent
            GazeTargets.ModalRoot = _comm;   // le regard ne vise que la grille
            _comm.Visibility = Visibility.Visible;
            _comm.Open();
            ApplyTiles();
        }

        private void CloseComm()
        {
            _comm.Visibility = Visibility.Collapsed;
            _comm.MarkClosed();
            GazeTargets.ModalRoot = null;
            Speech.Hold = false;
            SoundFx.Hold = false;
            Games.GameControl.Paused = EcouteHost.Visibility == Visibility.Visible;
            ApplyTiles();
            Speech.Say("On reprend !");
        }

        private void CommBtn_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null) return;
            _settings.CommButton = CommBtnCheck.IsChecked == true;
            _settings.Save();
            ApplyTiles();
        }

        private void AdminPin_Click(object sender, RoutedEventArgs e)
        {
            if (_settings == null) return;
            var v = (AdminPinBox.Text ?? "").Trim();
            if (v.Length != 0 && (v.Length != 4 || !v.All(char.IsDigit)))
            {
                MessageBox.Show(this, "Le code doit faire exactement 4 chiffres (ou rester vide pour ne pas en mettre).", "Code d'accès");
                return;
            }
            _settings.AdminPin = v;
            _settings.Save();
            MessageBox.Show(this, v.Length == 0 ? "Plus de code : deux appuis sur ⚙ ouvrent l'administration." : "Code enregistré : il sera demandé avant l'administration, et avant d'ajouter un souvenir ou un proche.", "Code d'accès");
        }

        private void LeconsDemo_Click(object sender, RoutedEventArgs e)
        {
            if (Learning.Demonstration.Active) { Learning.Demonstration.Arreter(); ShowAdminPage("enfant"); return; }
            if (!Licence.HasModule(_settings, "apprendre"))
            {
                MessageBox.Show(this, "Le monde Apprendre ne fait pas partie de cette licence.", "Montrer les leçons");
                return;
            }
            CloseAdmin();
            MontrerLesLecons();
        }

#if VITRINE
        private void VitrineRepos(string minutes) => _settings.ReposMinutes = int.Parse(minutes);      // éteint d'office dans les essais
        private void VitrineAuDoigt(string oui) { if (oui == "oui") ModeDoigt.IsChecked = true; else ModeYeux.IsChecked = true; }
#endif

        /// <summary>👩‍🏫 Toutes les leçons ouvertes, sans rien compter dans les progrès, et on y va.</summary>
        private void MontrerLesLecons()
        {
            Learning.Demonstration.Demarrer();
            var edu = _views["edu"] as EducationView;
            edu?.ShowRoot();
            Select("edu");
            edu?.OuvreLecons();
            Lib.Log.Write("lecons", "Démonstration : toutes les leçons ouvertes");
        }

        private void StoryLittle_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null) return;
            _settings.StoryLittle = StoryLittleCheck.IsChecked == true;
            _settings.Save();
            Views.StoriesView.SetLittleMode(_settings.StoryLittle);
        }

        private void AutoDwell_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null) return;
            _settings.AutoDwell = AutoDwellCheck.IsChecked == true;
            _settings.Save();
            GazeStats.AutoDwell = _settings.AutoDwell;
        }

        private RewardShopView _shop;
        private EcouteView _ecoute;

        /// <summary>Ouvre l'écoute par-dessus l'écran courant : le regard ne vise plus que la surcouche, la voix de l'activité se tait.</summary>
        private void OuvrirEcoute(bool ecoute = false)
        {
            if (_settings == null || !Licence.HasModule(_settings, "parler")) return;
            if (AdminHost.Visibility == Visibility.Visible) return;
            SortirDuRepos();      // « Dis Eyzi » réveille l'écran
            if (EcouteHost.Visibility == Visibility.Visible) { if (ecoute) _ecoute.Ecouter(); return; }
            Speech.Stop();
            Speech.Hold = true;              // le jeu du dessous se tait (la surcouche parle avec SayAlways)
            SoundFx.Hold = true;
            Games.GameControl.Paused = true; // … et attend, sans avancer tout seul
            EcouteHost.Visibility = Visibility.Visible;
            GazeTargets.ModalRoot = EcouteHost;
            ApplyTiles();
            _ecoute.Open(ecoute);
            Usage.Screen("ecoute");
        }

        /// <summary>😴 « Tu es fatiguée ? On arrête ? », posée par-dessus l'activité en cours.</summary>
        private void DemanderSiFatigue()
        {
            if (_settings == null || !_settings.VeilleFatigue || !Licence.HasModule(_settings, "parler")) return;
            if (EcouteHost.Visibility == Visibility.Visible || AdminHost.Visibility == Visibility.Visible || PauseHost.Visibility == Visibility.Visible) return;
            OuvrirEcoute();
            if (EcouteHost.Visibility == Visibility.Visible) _ecoute.ShowFatigue();
        }

        /// <summary>Pour la vitrine : la question de fatigue est-elle encore là, et quel écran est dessous ?</summary>
        internal string VitrineOuEstOn() => "écoute " + (EcouteHost.Visibility == Visibility.Visible ? "OUVERTE" : "fermée") + " · écran " + string.Join("+", _views.Where(kv => kv.Value.IsVisible).Select(kv => kv.Key)) + " · jeu " + (Games.GameControl.Paused ? "EN ATTENTE" : "en marche") + " · voix " + (Speech.Hold ? "RETENUE" : "libre");

        /// <summary>Referme l'écoute : l'activité du dessous reprend là où elle en était.</summary>
        private void FermerEcoute()
        {
            if (EcouteHost.Visibility != Visibility.Visible) return;
            EcouteHost.Visibility = Visibility.Collapsed;
            ApplyTiles();
            if (ReferenceEquals(GazeTargets.ModalRoot, EcouteHost)) GazeTargets.ModalRoot = null;
            if (_comm.Visibility != Visibility.Visible) { Speech.Hold = false; SoundFx.Hold = false; Games.GameControl.Paused = false; } // (le tableau posé sur un jeu, pas le monde « Parler »)
        }

        // 📈 L'ENVOI DE L'USAGE (et la revérification de la licence) ne tient plus au seul démarrage : une tablette
        // qu'on met en veille sans jamais fermer Eyzi, ou qui démarre avant que le Wi-Fi soit là, n'envoyait rien.
        // Une minuterie réessaie deux minutes après le démarrage, puis toutes les demi-heures, et au réveil de la veille.
        private System.Windows.Threading.DispatcherTimer _usageTimer;
        private bool _usageBusy;

        private void SuivreUsage()
        {
            _usageTimer = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMinutes(2) };
            _usageTimer.Tick += (s, e) => { _usageTimer.Interval = TimeSpan.FromMinutes(30); EnvoyerUsage("minuterie"); };
            _usageTimer.Start();
            try { Microsoft.Win32.SystemEvents.PowerModeChanged += VeilleOuReveil; } catch { }
        }

        private void VeilleOuReveil(object sender, Microsoft.Win32.PowerModeChangedEventArgs e)
        {
            try
            {
                if (e.Mode == Microsoft.Win32.PowerModes.Suspend) Usage.Suspend();
                else if (e.Mode == Microsoft.Win32.PowerModes.Resume)
                {
                    Usage.Wake();
                    Dispatcher.BeginInvoke(new Action(Appels.Reveiller));
                    // Le Wi-Fi met quelques secondes à revenir : on envoie dans trois quarts de minute.
                    Dispatcher.BeginInvoke(new Action(() => { if (_usageTimer == null) return; _usageTimer.Stop(); _usageTimer.Interval = TimeSpan.FromSeconds(45); _usageTimer.Start(); }));
                }
            }
            catch { }
        }

        private async void EnvoyerUsage(string pourquoi)
        {
            if (_usageBusy || _settings == null) return;
            _usageBusy = true;
            try
            {
                await Licence.RecheckAsync(_settings);
                RefreshLicenceText();
                var err = await Usage.SendAsync(_settings);
                if (err != null) Lib.Log.Write("usage", "Envoi (" + pourquoi + ") : " + err);
            }
            catch (Exception ex) { Lib.Log.Write("usage", "Envoi (" + pourquoi + ") : " + ex.Message); }
            finally { _usageBusy = false; }
        }

        private void Ear_Click(object sender, RoutedEventArgs e)
        {
            OuvrirEcoute();
            _ = Listening.ListenOnce();
        }

        private void RefreshEarButton()
        {
            if (EarBtn == null || _settings == null) return;
            EarBtn.Visibility = (_settings.ListenMode ?? "off") != "off" && Licence.HasModule(_settings, "parler") ? Visibility.Visible : Visibility.Collapsed;
        }
        private AccueilView _accueil;
        private ProgressBookView _book;
        private ChoiceView _choice;

        private void Choice_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            ChoiceHost.Visibility = Visibility.Visible;
            _choice.Open();
        }
        private void Book_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            BookHost.Visibility = Visibility.Visible;
            _book.Open();
        }
        private ParcoursView _parcours;

        private void Parcours_Click(object sender, RoutedEventArgs e)
        {
            Select("parcours");
            _parcours.Start();
        }

        private void Shop_Click(object sender, RoutedEventArgs e)
        {
            ShopHost.Visibility = Visibility.Visible;
            _shop.Open();
        }

        private static FrameworkElement Placeholder(string emoji, string title, string subtitle)
        {
            var panel = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            panel.Children.Add(new TextBlock { Text = emoji, FontSize = 96, HorizontalAlignment = HorizontalAlignment.Center });
            panel.Children.Add(new TextBlock { Text = title, FontSize = 40, FontWeight = FontWeights.Bold, Foreground = new SolidColorBrush(Color.FromRgb(0x3B, 0x2A, 0x5A)), HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 8, 0, 4) });
            panel.Children.Add(new TextBlock { Text = subtitle, FontSize = 20, Foreground = new SolidColorBrush(Color.FromRgb(0x6B, 0x5B, 0x8A)), HorizontalAlignment = HorizontalAlignment.Center });
            return new Grid { Children = { panel } };
        }

        private void OnLoaded(object sender, RoutedEventArgs e)
        {
            Views.Splash.Status("Lecture des réglages…");
            _settings = Settings.Load();
            Views.DoudouView.SansCode += () => _settings.DoudouSansCode = true;
            Views.DoudouView.Couvert = () => (_comm != null && _comm.Visibility == Visibility.Visible) || new FrameworkElement[] { ShopHost, BookHost, EcouteHost, ChoiceHost, PauseHost, ReposHost, AppelHost, CoinHost, AdminHost }.Any(h => h.Visibility == Visibility.Visible);
            Views.DoudouView.Habille += h => _settings.DoudouHabits = h;      // la page du doudou l'a déjà écrit : ne pas l'effacer au prochain enregistrement

            // Les tuiles Oui/Non et Parler se déplacent à la souris ou au doigt.
            Draggable.Attach(_yesNo, "ouinon", _settings);
            Draggable.Attach(_commBtn, "parler", _settings);
            ShowAdminHint(8);

            // Réglages partagés entre tablettes (clé de la voix, prénom…) :
            // appliqués depuis le dossier synchronisé, puis gardés en local.
            _accueil?.RefreshName();

            // ☁ Le serveur de l'application (réglages en priorité, sinon la valeur embarquée).
            if (!string.IsNullOrWhiteSpace(_settings.SupabaseUrl)) Cloud.Url = _settings.SupabaseUrl;
            if (!string.IsNullOrWhiteSpace(_settings.SupabaseKey)) Cloud.AnonKey = _settings.SupabaseKey;

            // Une licence déjà activée mais plus vérifiée depuis 30 jours (tablette restée éteinte un mois, ou toujours
            // ouverte sans réseau) : on la revérifie en silence, avant de redemander le numéro à la famille.
            if (!Licence.IsValid(_settings) && _settings.LicenceOk && !string.IsNullOrWhiteSpace(_settings.LicenceKey))
            {
                try { System.Threading.Tasks.Task.Run(() => Licence.ActivateAsync(_settings, _settings.LicenceKey)).Wait(TimeSpan.FromSeconds(8)); }
                catch (Exception ex) { Lib.Log.Write("licence", "Revérification au démarrage : " + ex.Message); }
            }
            // 🔑 LA LICENCE, avant tout le reste : sans licence valide, on s'arrête là.
            if (!Licence.IsValid(_settings))
            {
                Views.Splash.Close(); // la fenêtre de licence doit être visible
                GazeGate.Push();
                var lw = new LicenceWindow(_settings) { Owner = this };
                bool okLic = lw.ShowDialog() == true;
                GazeGate.Pop();
                if (!okLic) { Lib.Log.Write("licence", "Pas de licence : fermeture"); Close(); return; }
                ProposerTelephone();
            }
            RefreshLicenceText();
            // Le mot-clé « Dis Eyzi » est livré avec l'application : une écoute réglée sur « bouton » passe une fois en « mot-clé ».
            if (Listening.KeywordAvailable && !_settings.MotCleAuto && (_settings.ListenMode ?? "off") == "bouton") { _settings.ListenMode = "motcle"; _settings.MotCleAuto = true; _settings.Save(); Lib.Log.Write("ecoute", "Mot-clé livré : écoute passée en mode mot-clé"); }
            else if (Listening.KeywordAvailable && !_settings.MotCleAuto) { _settings.MotCleAuto = true; _settings.Save(); }
            if (Licence.HasModule(_settings, "parler")) Listening.Start(_settings);
            if (Licence.HasModule(_settings, "parler") && _settings.LieuAuto) Lieux.Demarrer();
            DemarrerDoudou();
            DemarrerAppels();
            _ = Licence.RecheckAsync(_settings).ContinueWith(t => Dispatcher.Invoke(RefreshLicenceText));
            _ = Usage.SendDailyAsync(_settings).ContinueWith(t => { if (t.Result != null) Lib.Log.Write("usage", "Envoi : " + t.Result); });
            SuivreUsage();
            if (!Lib.Paquet.EstStore) Updater.Cleanup();
            if (Lib.Paquet.EstStore) Lib.Log.Write("app", "Version du Microsoft Store (" + Lib.Paquet.Famille + ")");
            CheckUpdatesAtStartup();
            RefreshCloudStatus();
            CloudSyncAtStartup();
            DemarrerLivreDeVie();

            // 👋 PREMIER DÉMARRAGE sur cette tablette : on demande le prénom de
            // l'enfant (une seule fois ; les réglages partagés peuvent déjà l'avoir).
            if (!_settings.NameAsked) Dispatcher.BeginInvoke(new Action(AskChildName), System.Windows.Threading.DispatcherPriority.ApplicationIdle);

            // L'application démarre TOUJOURS en plein écran « kiosque » : en
            // fenêtré elle est inopérable au regard. Le bouton ⛶ reste
            // disponible pour en sortir volontairement (maintenance).
            if (!_isFullscreen) ToggleFullscreen();
            try { PreparerAdo(); } catch (Exception ex) { Lib.Log.Write("ado", "Non préparé : " + ex.Message); } // le mode ado, à part (dossier Ado), éteint par défaut

            // Et elle Y RESTE : si la fenêtre revient d'une réduction (ou si
            // Windows change son état), le mode kiosque est réaffirmé.
            StateChanged += (s2, e2) =>
            {
                if (!_isFullscreen || WindowState == WindowState.Minimized) return;
                WindowState = WindowState.Normal;
                Topmost = true;
                Left = 0;
                Top = 0;
                Width = SystemParameters.PrimaryScreenWidth;
                Height = SystemParameters.PrimaryScreenHeight;
            };

            _dwell = new DwellController(RootGrid, GazeIndicator, GazeProgress, GazeDot);
            GazeFeed.Sample += SurveillerRegardHors;
            InstallerRepos();
            ApplyPointerStyle();

            // Sources du regard : démarrées selon le PILOTE choisi (réglages).
            Views.Splash.Status("Démarrage du regard…");
            StartGazeSources();
            GazeStatus.Text = "👁  Regard actif";
            // L'écran de démarrage s'efface une fois la fenêtre principale dessinée.
            Views.Splash.Status("C'est prêt !");
            Dispatcher.BeginInvoke(new Action(Views.Splash.Close), System.Windows.Threading.DispatcherPriority.ContextIdle);
            _dwell.Clicked += p => Dispatcher.Invoke(() => { _clicks++; if (_settings != null && _settings.PointerSound) SoundFx.GazeClick(); });
            // L'avancement de la fixation : l'image qui grandit, le curseur caché au repos.
            _dwell.Progress += frac => Dispatcher.BeginInvoke(new Action(() => SurAvancement(frac)));

            // Diagnostic en direct : source active + « points valides/reçus » du
            // flux direct + compteur de clics. Rafraîchi toutes les 700 ms.
            var statusTimer = new System.Windows.Threading.DispatcherTimer
            { Interval = TimeSpan.FromMilliseconds(700) };
            statusTimer.Tick += (s2, e2) =>
            {
                // État détaillé des sources, visible dans le panneau de réglages.
                if (AdminHost.Visibility == Visibility.Visible && PageAvance.Visibility == Visibility.Visible && DriverStatus != null)
                    DriverStatus.Text =
                        "Pro : " + (_pro?.IsAvailable == true ? _pro.Stats : "—")
                        + " · Direct : " + (_gaze?.IsAvailable == true ? _gaze.Samples + " pts" : "—")
                        + " · Moteur Tobii : " + (_stream?.IsAvailable == true ? _stream.Stats : (_stream != null ? _stream.Status : "—"))
                        + "\n" + _dwell.PrecisionInfo;

                if (AdminCheck?.IsChecked == true || GazeGate.IsPaused) return; // texte « pause » prioritaire
                if (DateTime.Now < _statusHoldUntil) return;                    // message bref en cours
                // La vérité vient du moteur : quelle source pilote le point, là,
                // maintenant (« Regard direct » via SDK, ou « Curseur »). Le 🧭
                // signale une tête loin de la position de calibration.
                string headHint = _dwell.HeadFarFromRef ? " · 🧭 tête décalée" : "";
                GazeStatus.Text = $"👁  {_dwell.ActiveSource}{headHint} · Clics : {_clicks}";
                SurveillerYeux();
            };
            statusTimer.Start();

            // Pause automatique du regard quand une fenêtre d'édition est ouverte.
            GazeGate.PauseChanged = paused => Dispatcher.Invoke(ApplyGazeMode);
            // GRÂCE AU DÉMARRAGE : le regard est en pause 3 s après l'apparition de
            // l'accueil. Sinon la fixation qui se trouvait déjà là (sur « Mon carnet »,
            // par exemple) se remplit et ouvre quelque chose avant même qu'on ait regardé.
            GazeGate.Push();
            ApplyGazeMode();
            var grace = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(3) };
            grace.Tick += (s2, e2) => { grace.Stop(); GazeGate.Pop(); };
            grace.Start();

            // Étoiles de récompense.
            RewardStore.Load();
            StarsText.Text = $"⭐ {RewardStore.Today}";
            RewardStore.Changed += () => Dispatcher.Invoke(() => StarsText.Text = $"⭐ {RewardStore.Today}");

            // Voix : liste des voix installées + réglages sauvegardés.
            Speech.VoiceName = _settings.VoiceName;
            Speech.Pitch = _settings.VoicePitch;
            Speech.Engine = _settings.VoiceEngine ?? "auto";
            foreach (ComboBoxItem it in EngineCombo.Items)
                if ((string)it.Tag == Speech.Engine) { EngineCombo.SelectedItem = it; break; }
            if (EngineCombo.SelectedItem == null) EngineCombo.SelectedIndex = 0;
            // Les voix naturelles hors ligne livrées (toutes féminines pour l'instant).
            PiperTts.Voice = _settings.PiperVoice ?? "siwis";
            foreach (var v in PiperTts.Voices)
            {
                var it = new ComboBoxItem { Tag = v.Id, Content = "🎙 " + v.Label + (PiperTts.HasVoice(v.Id) ? "" : " (non livrée)"), IsEnabled = PiperTts.HasVoice(v.Id) || !PiperTts.Available };
                PiperVoiceCombo.Items.Add(it);
                if (v.Id == PiperTts.Voice) PiperVoiceCombo.SelectedItem = it;
            }
            if (PiperVoiceCombo.SelectedItem == null && PiperVoiceCombo.Items.Count > 0) PiperVoiceCombo.SelectedIndex = 0;
            RefreshEngineStatus();
            Lib.Log.Write("voix", "Moteur : réglage " + Speech.Engine + " → " + Speech.EngineInUse + (PiperTts.Available ? " (Piper livré : " + PiperTts.VoiceLabel + ")" : " (Piper absent)"));
            foreach (var v in Speech.Voices()) VoiceCombo.Items.Add(v);
            if (!string.IsNullOrEmpty(_settings.VoiceName) && VoiceCombo.Items.Contains(_settings.VoiceName))
                VoiceCombo.SelectedItem = _settings.VoiceName;
            PitchSlider.Value = _settings.VoicePitch;

            // Voix naturelle Azure.
            AzureTts.Key = _settings.AzureKey;
            AzureTts.Region = _settings.AzureRegion;
            AzureTts.Voice = _settings.AzureVoice;
            AzureAcces.Configurer(_settings.AzureKey, _settings.LicenceKey); // sans clé : l'accès prêté par Eyzi, s'il est ouvert
            AzureKeyBox.Text = _settings.AzureKey;
            ClaudeKeyBox.Text = _settings.ClaudeKey;
            AzureRegionBox.Text = _settings.AzureRegion;
            _remplissage = true;
            foreach (var (label, name) in AzureTts.Voices)
                AzureVoiceCombo.Items.Add(new ComboBoxItem { Content = label, Tag = name });
            foreach (ComboBoxItem it in AzureVoiceCombo.Items)
                if ((string)it.Tag == _settings.AzureVoice) { AzureVoiceCombo.SelectedItem = it; break; }
            // L'écoute (Parler). La case d'abord : choisir le mode dans la liste déclenche Listen_Changed, qui
            // relit la case ; avant, la case encore vide était enregistrée à chaque démarrage (IA décochée).
            _remplissage = true;
            // La case n'est montrée cochée que si l'accord IA a bien été donné : une famille qui vient
            // d'une version sans ce choix doit recocher pour voir l'explication et donner son accord.
            ListenAnswersCheck.IsChecked = _settings.ListenAnswers && _settings.IaConsent;
            IaToujoursCheck.IsChecked = _settings.IaToujours;
            CameraCheck.IsChecked = _settings.CameraParler;
            FatigueCheck.IsChecked = _settings.VeilleFatigue;
            ConversationCheck.IsChecked = _settings.EcouteConversation;
            foreach (ComboBoxItem it in PauseCombo.Items)
                if (double.Parse((string)it.Tag, System.Globalization.CultureInfo.InvariantCulture) <= _settings.EcoutePause) PauseCombo.SelectedItem = it;
            foreach (ComboBoxItem it in ListenModeCombo.Items)
                if ((string)it.Tag == (_settings.ListenMode ?? "off")) { ListenModeCombo.SelectedItem = it; break; }
            if (ListenModeCombo.SelectedItem == null) ListenModeCombo.SelectedIndex = 0;
            _remplissage = false;
            RefreshHabitudes();
            // 😴 La veille fatigue : le regard qui se dégrade pendant un jeu → « Tu es fatiguée ? ».
            Fatigue.Signal += raison => Dispatcher.BeginInvoke(new Action(DemanderSiFatigue));
            Fatigue.Demarrer(() => _settings != null && _settings.VeilleFatigue && Licence.HasModule(_settings, "parler") && IsActive && !_repos
                && EcouteHost.Visibility != Visibility.Visible && AdminHost.Visibility != Visibility.Visible && PauseHost.Visibility != Visibility.Visible && !CommBoard.IsOpen
                && _views.Any(kv => kv.Value.IsVisible && (kv.Key == "games" || kv.Key == "edu" || kv.Key == "parcours" || kv.Key == "stories" || kv.Key == "coloring" || kv.Key == "creer")));
            ListenHint.Text += Listening.KeywordAvailable ? " Mot-clé installé : « Dis Eyzi »." : " Le fichier du mot-clé (Voix\\eyzi.table) n'est pas installé : seul le bouton marche pour l'instant.";
            Listening.Heard += text => Dispatcher.BeginInvoke(new Action(() =>
            {
                if (!Licence.HasModule(_settings, "parler")) return;
                Usage.Count("ecoute:question");
                OuvrirEcoute();
                if (EcouteHost.Visibility == Visibility.Visible) _ecoute.ShowHeard(text);
            }));
            // Le mot-clé « Dis Eyzi » (ou le micro) : la surcouche apparaît dès que la tablette écoute, avant la fin de la phrase.
            Listening.StatusChanged += st => Dispatcher.BeginInvoke(new Action(() => { if (st == "ecoute") OuvrirEcoute(ecoute: true); }));
            RefreshEarButton();
            // 📺 La télé.
            TvIpBox.Text = _settings.TvIp ?? "";
            RefreshTvText();
            SpotifyIdBox.Text = _settings.SpotifyClientId ?? "";
            RefreshSpotifyText();
            // 📍 Le lieu d'après le Wi-Fi.
            LieuAutoCheck.IsChecked = _settings.LieuAuto;
            RefreshLieux();
            Lieux.Changed += (reseau, lieu) => Dispatcher.BeginInvoke(new Action(() =>
            {
                if (_settings == null || !_settings.LieuAuto) return;
                if (_settings.ParlerLieu != lieu) { _settings.ParlerLieu = lieu; _settings.Save(); Lib.Log.Write("lieu", "Wi-Fi « " + reseau + " » → " + lieu); }
                (_views["parler"] as ParlerView)?.AfficherLieu(lieu);
                RefreshLieux();
            }));
            Lieux.Inconnu += reseau => Dispatcher.BeginInvoke(new Action(() =>
            {
                if (_settings == null || !_settings.LieuAuto) return;
                (_views["parler"] as ParlerView)?.DemanderLieu(reseau);
                RefreshLieux();
            }));
            try
            {
                EnglishVoiceText.Text = "🇬🇧 Anglais : " + Speech.EnglishMode() +
                    ". Pour une vraie voix anglaise sans clé Azure : Paramètres Windows → Heure et langue → Voix → Ajouter des voix → English.";
            }
            catch { }

            // Sauvegarde en ligne (Supabase).
            CloudSync.Url = _settings.SupabaseUrl;
            CloudSync.Key = _settings.SupabaseKey;
            Cloud.Url = string.IsNullOrWhiteSpace(_settings.SupabaseUrl) ? Cloud.DefaultUrl : _settings.SupabaseUrl;
            Cloud.AnonKey = string.IsNullOrWhiteSpace(_settings.SupabaseKey) ? Cloud.DefaultAnonKey : _settings.SupabaseKey;
            SupabaseUrlBox.Text = _settings.SupabaseUrl;
            SupabaseKeyBox.Text = _settings.SupabaseKey;

            // Synchronisation entre tablettes (dossier partagé type OneDrive).
            RefreshContentDirInfo();

            // Le « Bonjour ! » de papa/maman (s'il est enregistré), après que
            // tout est en place.
            var helloTimer = new System.Windows.Threading.DispatcherTimer
            { Interval = TimeSpan.FromMilliseconds(1500) };
            helloTimer.Tick += (s4, e4) => { helloTimer.Stop(); VoiceBank.Play("bonjour"); };
            helloTimer.Start();


            // Applique les réglages sauvegardés au contrôleur.
            _dwell.DwellTime = _settings.DwellTime;
            ApplySmoothing(_settings.Smoothing);
            _dwell.SetIndicatorSize(_settings.CircleSize);
            _dwell.SetBiasFromString(_settings.BiasMap);   // correction « étoile »
            _dwell.SetQuickOffsetFromString(_settings.QuickOffset); // réglage éclair
            SyncDriverCombo(); // reflète le pilote choisi dans la liste
            ChildNameBox.Text = _settings.ChildName; // prénom (« Mon prénom »)
            ChildAgeBox.Text = _settings.ChildAge.ToString();
            ChildProfileBox.Text = _settings.ChildProfile ?? "";

            // 🎚 Le niveau : réglage, sauvegarde, et la voix quand elle monte.
            Level.Setting = _settings.Level ?? "auto";
            Level.Auto = _settings.AutoLevel;
            Level.Save = () => { _settings.AutoLevel = Level.Auto; _settings.Save(); };
            foreach (ComboBoxItem it in LevelCombo.Items)
                if ((string)it.Tag == Level.Setting) { LevelCombo.SelectedItem = it; break; }
            if (LevelCombo.SelectedItem == null) LevelCombo.SelectedIndex = 0;
            RefreshLevelStatus();
            foreach (ComboBoxItem it in SessionCombo.Items)
                if ((string)it.Tag == _settings.SessionMinutes.ToString()) { SessionCombo.SelectedItem = it; break; }
            if (SessionCombo.SelectedItem == null) SessionCombo.SelectedIndex = 2;
            foreach (ComboBoxItem it in ReposCombo.Items)
                if (int.Parse((string)it.Tag) <= _settings.ReposMinutes) ReposCombo.SelectedItem = it;
            StartSessionWatch();
            Level.Changed += (lvl, up) => Dispatcher.Invoke(() =>
            {
                RefreshLevelStatus();
                if (up)
                {
                    Speech.Say("Bravo ! Tu as grandi : tu passes au niveau suivant !");
                    ShowParentNotice("🎚 Niveau automatique : " + Level.Name(lvl) + " (elle réussit presque tout)");
                }
                else ShowParentNotice("🎚 Niveau automatique : retour à " + Level.Name(lvl) + " (trop d'erreurs ces derniers temps)");
            });

            // 👁 Mesures du regard + temps de fixation ajusté tout seul.
            GazeStats.AutoDwell = _settings.AutoDwell;
            GazeStats.GetDwell = () => _dwell.DwellTime;
            GazeStats.SetDwell = v =>
            {
                _dwell.DwellTime = v;
                _settings.DwellTime = v;
                _settings.Save();
                if (DwellSlider != null) DwellSlider.Value = v;
            };
            CommBtnCheck.IsChecked = _settings.CommButton;
            YesNoCheck.IsChecked = _settings.YesNoButtons;
            HideYesNoCheck.IsChecked = _settings.HideYesNoInGames;
            HideTalkCheck.IsChecked = _settings.HideTalkInGames;
            AutoDwellCheck.IsChecked = _settings.AutoDwell;
            StoryLittleCheck.IsChecked = _settings.StoryLittle;
            Views.StoriesView.SetLittleMode(_settings.StoryLittle);
            ApplyTiles();

            // Bilan de session (carte de chaleur + compteurs).
            SessionLog.Init();
            _dwell.Clicked += p => SessionLog.Clicks++;

            // Reporte ces réglages dans les curseurs du panneau ⚙.
            DwellSlider.Value = _settings.DwellTime;
            SmoothSlider.Value = _settings.Smoothing * 100;
            CircleSlider.Value = _settings.CircleSize;
            PointerSimpleCheck.IsChecked = _settings.PointerSimple;
            _remplissage = true;
            foreach (ComboBoxItem it in PointerColorCombo.Items) if (string.Equals((string)it.Tag, _settings.PointerColor, StringComparison.OrdinalIgnoreCase)) { PointerColorCombo.SelectedItem = it; break; }
            if (PointerColorCombo.SelectedItem == null) PointerColorCombo.SelectedIndex = 0;
            foreach (ComboBoxItem it in PointerThickCombo.Items) if ((string)it.Tag == (_settings.PointerThickness ?? "normal")) { PointerThickCombo.SelectedItem = it; break; }
            if (PointerThickCombo.SelectedItem == null) PointerThickCombo.SelectedIndex = 1;
            foreach (ComboBoxItem it in PointerFillCombo.Items) if ((string)it.Tag == (_settings.PointerFill ?? "arc")) { PointerFillCombo.SelectedItem = it; break; }
            if (PointerFillCombo.SelectedItem == null) PointerFillCombo.SelectedIndex = 0;
            foreach (ComboBoxItem it in PointerImageCombo.Items) if ((string)it.Tag == (_settings.PointerImage ?? "")) { PointerImageCombo.SelectedItem = it; break; }
            if (PointerImageCombo.SelectedItem == null) PointerImageCombo.SelectedIndex = 0;
            PointerHideIdleCheck.IsChecked = _settings.PointerHideIdle;
            PointerSoundCheck.IsChecked = _settings.PointerSound;
            PointerContrastCheck.IsChecked = _settings.PointerContrast;
            PointerWorldColorsCheck.IsChecked = _settings.PointerWorldColors;
            _remplissage = false;

            // Le pilotage au regard est actif par défaut (sans SDK, on suit le curseur déplacé par le regard) ; la
            // tablette où l'enfant choisit au doigt le reste d'un démarrage à l'autre.
            ModeDoigt.IsChecked = _settings.AuDoigt;
            ModeYeux.IsChecked = !_settings.AuDoigt;
            ApplyGazeMode();
        }

        // ------------------------------------------------------------------
        // GESTION DES SOURCES DU REGARD — le « pilote » choisi dans les réglages
        // décide quel moteur possède le tracker. Compatible avec le maximum
        // d'appareils Tobii :
        //   auto    : Pro SDK seul d'abord ; s'il ne donne pas de regard en 6 s,
        //             repli sur le SDK grand public ; sinon curseur (TD Control).
        //   direct  : SDK grand public (Tobii Experience) uniquement.
        //   pro     : Pro SDK uniquement (jamais de concurrent).
        //   curseur : le point suit la souris (TD Control, Computer Control,
        //             Windows Eye Control… — toute commande oculaire) ; le Pro
        //             SDK reste ouvert pour la présence/position des yeux.
        // La bascule se fait À CHAUD, sans redémarrer l'application.
        // ------------------------------------------------------------------

        private GazeService NewConsumer()
        {
            var g = new GazeService();
            g.Gaze += p => _dwell.PushGaze(p);
            g.Eyes += s => { _dwell.PushEye(s.AnyValid); _dwell.PushHead(s); }; // présence + tête
            return g;
        }

        private ProGazeSource NewPro()
        {
            var p = new ProGazeSource();
            p.Gaze += q => _dwell.PushGaze(q);
            p.Presence += v => _dwell.PushEye(v);
            p.Eyes += s => { _dwell.PushEye(s.AnyValid); _dwell.PushHead(s); };
            p.Connected += name => Dispatcher.Invoke(() =>
            {
                _srcName = "Tobii";
                GazeStatus.Text = $"👁  Tobii : {name}";
                Lib.Log.Write("app", $"Tracker connecté (Pro SDK) : {name}");
            });
            return p;
        }

        private void StartGazeSources()
        {
            CheckStreamCrash(); // avant l'arrêt, qui efface le témoin
            StopGazeSources();
            string driver = _settings?.GazeDriver;
            if (string.IsNullOrWhiteSpace(driver)) driver = "auto";
            _dwell.PreferCursor = driver == "curseur";
            Lib.Log.Write("app", "Pilote du regard : " + driver);

            try
            {
                switch (driver)
                {
                    case "direct":
                        StartChain(Engines("consumer", FirstStream(), SecondStream(), "pro")); // secours si la tablette ne répond pas
                        break;

                    case "stream":
                        StartChain(Engines(FirstStream(), SecondStream(), "pro"));
                        break;

                    case "streamA": // le moteur fourni avec l'application, seul
                        StartChain(Engines("stream", "pro"));
                        break;

                    case "pro":
                        StartChain("pro");
                        break;

                    case "curseur":
                        // Le pointage vient du curseur ; le Pro SDK (flux « guide »)
                        // fournit quand même présence + position des yeux.
                        _pro = NewPro();
                        _pro.Start();
                        break;

                    default: // auto
                        StartChain(Engines("pro", "consumer", FirstStream(), SecondStream()));
                        break;
                }
            }
            catch (Exception ex)
            {
                Lib.Log.Write("app", "Démarrage des sources : " + ex.Message);
            }
        }

        private void StopGazeSources()
        {
            _fallbackWatch?.Stop();
            _fallbackWatch = null;
            // Arrêt voulu (changement de pilote, fermeture) : ce n'est pas une fermeture en plein démarrage.
            try { System.IO.File.Delete(CrashFlag); } catch { }
            try { _gaze?.Dispose(); } catch { }
            try { _pro?.Dispose(); } catch { }
            try { _stream?.Dispose(); } catch { }
            _gaze = null;
            _pro = null;
            _stream = null;
        }

        /// <summary>
        /// Essaie les moteurs de regard l'un après l'autre (6 s chacun) jusqu'à
        /// en trouver un qui ENVOIE vraiment des points : « consumer » (SDK grand
        /// public, I-13), « stream » (Stream Engine, comme Grid 3, ex. PCEye 5),
        /// « pro » (Pro SDK). Le Pro SDK, s'il tourne, reste allumé (il donne la
        /// présence des yeux). Si aucun ne répond : on suit le curseur.
        /// </summary>
        private void StartChain(params string[] order)
        {
            int i = 0;
            var t0 = DateTime.UtcNow;
            StartOne(order[0]);
            var w = new System.Windows.Threading.DispatcherTimer
            { Interval = TimeSpan.FromMilliseconds(600) };
            _fallbackWatch = w;
            w.Tick += (s, e) =>
            {
                if (!ReferenceEquals(_fallbackWatch, w)) { w.Stop(); return; } // pilote changé
                if (HasGaze(order[i]))
                {
                    w.Stop();
                    _fallbackWatch = null;
                    Lib.Log.Write("app", "Regard direct confirmé : " + Label(order[i]) + " (" + Diag(order[i]) + ")");
                    // On retient le moteur Tobii direct qui marche : essayé en premier la prochaine fois.
                    if (order[i].StartsWith("stream") && _settings != null && _settings.StreamEngine != order[i])
                    {
                        _settings.StreamEngine = order[i];
                        _settings.Save();
                    }
                    return;
                }
                // Un flux VIVANT mais encore sans point valide (personne devant la
                // caméra ?) : on lui laisse 30 s au lieu de 6 avant de passer au suivant.
                bool alive = order[i].StartsWith("stream") && (_stream?.Events ?? 0) > 0;
                double limit = alive ? 30.0 : 6.0;
                if ((DateTime.UtcNow - t0).TotalSeconds < limit) return;

                // Un Stream Engine VIVANT (il envoie des échantillons, simplement
                // personne n'est encore vu) : on le GARDE TOUJOURS. Changer de
                // moteur Tobii en cours de route faisait FERMER l'application
                // (deux moteurs natifs dans le même programme). En attendant le
                // regard, le curseur prend le relais tout seul.
                if (alive)
                {
                    w.Stop();
                    _fallbackWatch = null;
                    Lib.Log.Write("app", "On garde " + Label(order[i]) + " : flux vivant, en attente d'un regard (" + Diag(order[i]) + ")");
                    try { Lib.Log.Write("app", "Programmes Tobii en marche : " + string.Join(", ", Lib.GazeReport.RunningTobii())); } catch { }
                    if (_stream != null && !_stream.HasGaze)
                        ShowParentNotice("👀 La caméra Tobii marche mais ne voit pas les yeux.\n" +
                                         "• Quelqu'un est-il bien en face, à 50–70 cm ?\n" +
                                         "• Grid 3, TD Control ou un calibrage Tobii est-il ouvert ? (les fermer complètement)\n" +
                                         "• Le suivi est-il en pause dans le logiciel Tobii (icône près de l'horloge) ?\n" +
                                         "• Sinon : redémarrer la tablette.");
                    return;
                }

                Lib.Log.Write("app", "Pas de regard par " + Label(order[i]) + " en " + limit + " s — " + Diag(order[i]));
                if (order[i] == "consumer") { try { _gaze?.Dispose(); } catch { } _gaze = null; }
                if (order[i].StartsWith("stream")) { try { _stream?.Dispose(); } catch { } _stream = null; }
                i++;
                t0 = DateTime.UtcNow;
                if (i >= order.Length)
                {
                    w.Stop();
                    _fallbackWatch = null;
                    NoDirectGaze();
                    return;
                }
                Lib.Log.Write("app", "Essai suivant : " + Label(order[i]));
                StartOne(order[i]);
            };
            w.Start();
        }

        // « streamT » = le Stream Engine INSTALLÉ sur la tablette (plus récent) ;
        // retiré de la liste s'il n'y en a pas.
        // Ordre des deux moteurs Tobii directs : celui qui a déjà marché d'abord,
        // sinon celui de la TABLETTE (récent, comme le logiciel Tobii installé).
        private string FirstStream() => _settings?.StreamEngine == "stream" || TabletEngine() == null ? "stream" : "streamT";
        private string SecondStream() => FirstStream() == "stream" ? "streamT" : "stream";

        private string[] Engines(params string[] keys) =>
            keys.Where(k => k != "streamT" || TabletEngine() != null).ToArray();

        private string _tabletEngine;
        private bool _tabletSearched;

        private string TabletEngine()
        {
            if (_tabletSearched) return _tabletEngine;
            _tabletSearched = true;
            try { _tabletEngine = StreamEngineSource.FindInstalled().FirstOrDefault(); }
            catch (Exception ex) { Lib.Log.Write("stream", "Recherche du moteur de la tablette : " + ex.Message); }
            Lib.Log.Write("stream", "Moteur de la tablette retenu : " + (_tabletEngine ?? "aucun (moteur de l'application seul)"));
            return _tabletEngine;
        }

        // GARDE-FOU : si l'application s'est fermée pendant le démarrage d'un
        // moteur Tobii direct, la prochaine fois on prend l'autre moteur.
        private static string CrashFlag => System.IO.Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux", "moteur-en-cours.txt");

        // Le témoin ne se lit qu'UNE fois, au lancement : un témoin trouvé plus tard vient d'un moteur
        // démarré par ce même programme (le parent change de pilote dans les 20 s), pas d'une fermeture.
        // Le lire à chaque changement de pilote faisait croire à une fermeture et retenait le mauvais moteur.
        private bool _crashVerifie;

        private void CheckStreamCrash()
        {
            if (_crashVerifie) return;
            _crashVerifie = true;
            try
            {
                if (!System.IO.File.Exists(CrashFlag)) return;
                var k = System.IO.File.ReadAllText(CrashFlag).Trim();
                System.IO.File.Delete(CrashFlag);
                if (!k.StartsWith("stream") || _settings == null) return;
                _settings.StreamEngine = k == "stream" ? "streamT" : "stream";
                _settings.Save();
                Lib.Log.Write("app", "La dernière fois, l'application s'est fermée au démarrage de " + Label(k) +
                                     " : on essaie d'abord " + Label(_settings.StreamEngine));
            }
            catch { }
        }

        private void StartOne(string k)
        {
            try
            {
                if (k.StartsWith("stream"))
                {
                    try
                    {
                        System.IO.Directory.CreateDirectory(System.IO.Path.GetDirectoryName(CrashFlag));
                        System.IO.File.WriteAllText(CrashFlag, k);
                    }
                    catch { }
                    var clear = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(20) };
                    clear.Tick += (s, e) => { clear.Stop(); try { System.IO.File.Delete(CrashFlag); } catch { } };
                    clear.Start();
                }
                if (k == "consumer") { _gaze = NewConsumer(); _gaze.Start(); }
                else if (k == "streamT") { _stream = NewStream(TabletEngine()); _stream.Start(); }
                else if (k == "stream") { _stream = NewStream(); _stream.Start(); }
                else if (_pro == null) { _pro = NewPro(); _pro.Start(); }
            }
            catch (Exception ex) { Lib.Log.Write("app", "Démarrage " + Label(k) + " : " + ex.Message); }
        }

        private bool HasGaze(string k) =>
            k == "consumer" ? (_gaze?.Samples ?? 0) > 0
            : k.StartsWith("stream") ? _stream?.HasGaze == true
            : _pro?.HasGaze == true;

        private static string Label(string k) =>
            k == "consumer" ? "SDK grand public (Tobii.Interaction)"
            : k == "streamT" ? "Moteur Tobii direct de la tablette"
            : k == "stream" ? "Stream Engine de l'application"
            : "Pro SDK (Tobii.Research)";

        private string Diag(string k)
        {
            if (k == "consumer")
            {
                long eyes = _gaze?.EyeSamples ?? 0;
                return "points " + (_gaze?.Samples ?? 0) + ", positions des yeux " + eyes +
                       ((_gaze?.Samples ?? 0) == 0
                           ? (eyes > 0 ? " — yeux vus mais pas le regard (écran non configuré dans le logiciel Tobii ?)"
                                       : " — rien du tout (moteur Tobii « Interaction » absent ou incompatible)")
                           : "");
            }
            if (k.StartsWith("stream")) return (_stream?.Status ?? "—") + ", points " + (_stream?.Stats ?? "—");
            return "points " + (_pro?.Stats ?? "—") + ", guide " + (_pro?.GuideEvents ?? 0);
        }

        private StreamEngineSource NewStream(string dllPath = null)
        {
            var st = new StreamEngineSource(dllPath);
            st.Gaze += p => _dwell.PushGaze(p);
            st.Presence += v => _dwell.PushEye(v);
            return st;
        }

        // Aucun regard direct : l'application suit le curseur Windows (déplacé
        // par TD Control / Computer Control) et le dit clairement au parent.
        private void NoDirectGaze()
        {
            Lib.Log.Write("app", "Aucun moteur Tobii ne donne le regard : on suit le CURSEUR");
            ShowParentNotice("👁 Le regard direct ne répond pas sur cette tablette : l'application suit le curseur.\n" +
                             "Activez le contrôle de l'ordinateur au regard (TD Control / Computer Control) en mode « souris », " +
                             "SANS clic automatique — l'application fait elle-même la sélection. (Réglages ⚙ → pilote « Curseur »)");
        }

        private Border _notice;

        // 👁 LE CAPTEUR TOURNE MAIS NE VOIT PERSONNE : le flux Tobii arrive (des échantillons chaque seconde)
        // mais aucun n'est valide depuis 12 s. On le dit à l'écran, une fois par deux minutes : une famille comprend
        // tout de suite que c'est la position de l'enfant, pas l'application.
        private readonly Queue<(DateTime T, long Events, long Valid)> _yeuxHisto = new Queue<(DateTime, long, long)>();
        private DateTime _yeuxAvis = DateTime.MinValue;
        private void SurveillerYeux()
        {
            try
            {
                if (_stream == null || !_stream.IsAvailable) { _yeuxHisto.Clear(); return; }
                long events = _stream.Events;
                long valid = long.TryParse((_stream.Stats ?? "0/0").Split('/')[0], out var v) ? v : 0;
                var now = DateTime.Now;
                _yeuxHisto.Enqueue((now, events, valid));
                while (_yeuxHisto.Count > 0 && (now - _yeuxHisto.Peek().T).TotalSeconds > 13) _yeuxHisto.Dequeue();
                var ancien = _yeuxHisto.Peek();
                if ((now - ancien.T).TotalSeconds < 12) return;               // pas encore 12 s d'historique
                bool fluxVivant = events - ancien.Events > 100;                 // le capteur envoie bien ses échantillons
                bool aucunOeil = valid == ancien.Valid;                         // … mais aucun valide depuis 12 s
                if (!fluxVivant || !aucunOeil) return;
                if ((now - _yeuxAvis).TotalMinutes < 2) return;
                if (AdminHost.Visibility == Visibility.Visible || GazeGate.IsPaused) return;
                _yeuxAvis = now;
                Lib.Log.Write("regard", "Capteur actif, aucun œil vu depuis 12 s : avis affiché");
                ShowParentNotice("👁 Le capteur ne voit pas les yeux : placez l'enfant bien en face de la tablette, à 50 cm environ, sans lunettes qui reflètent.");
            }
            catch { }
        }

        private void ShowParentNotice(string text)
        {
            if (_views.TryGetValue("doudou", out var dd) && dd.Visibility == Visibility.Visible && dd is DoudouView dv) { dv.Avis(text); return; }      // le doudou en 3D passerait devant
            var note = new Border
            {
                Background = new SolidColorBrush(Color.FromArgb(0xF0, 0x3B, 0x2A, 0x5A)),
                CornerRadius = new CornerRadius(18),
                Padding = new Thickness(20, 12, 20, 12),
                Margin = new Thickness(0, 90, 0, 0),
                MaxWidth = 900,
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Top,
                IsHitTestVisible = false,
                Child = new TextBlock { Text = text, Foreground = Brushes.White, FontSize = 18, TextWrapping = TextWrapping.Wrap },
            };
            if (_notice != null) RootGrid.Children.Remove(_notice); // un message à la fois
            _notice = note;
            int gi = RootGrid.Children.IndexOf(GazeLayer);
            RootGrid.Children.Insert(gi, note);
            var t = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(25) };
            t.Tick += (s, e) => { t.Stop(); RootGrid.Children.Remove(note); if (_notice == note) _notice = null; };
            t.Start();
        }

        private void SyncDriverCombo()
        {
            foreach (var item in DriverCombo.Items)
                if (item is ComboBoxItem it && (string)it.Tag == _settings.GazeDriver)
                { DriverCombo.SelectedItem = it; return; }
            DriverCombo.SelectedIndex = 0; // auto
        }

        private void Driver_Changed(object sender, SelectionChangedEventArgs e)
        {
            if (_dwell == null || _settings == null) return; // encore en chargement
            var tag = (DriverCombo.SelectedItem as ComboBoxItem)?.Tag as string;
            if (string.IsNullOrEmpty(tag) || tag == _settings.GazeDriver) return;
            _settings.GazeDriver = tag;
            _settings.PreferCursor = tag == "curseur"; // compat anciennes versions
            // « Moteur Tobii direct (comme Grid 3) » choisi à la main : on repart du moteur de la TABLETTE,
            // même si l'autre avait été retenu. C'est la porte de sortie quand le moteur retenu ne voit rien.
            if (tag == "stream" && _settings.StreamEngine == "stream" && TabletEngine() != null)
            {
                _settings.StreamEngine = "";
                Lib.Log.Write("app", "Moteur Tobii direct choisi par le parent : on repart du moteur de la tablette");
            }
            _settings.Save();
            Lib.Log.Write("app", "Pilote du regard changé par le parent : " + tag);
            StartGazeSources();
        }

        private void ApplySmoothing(double s)
        {
            // s ∈ [0,1] : 0 = réactif (peu de lissage), 1 = très stable (fort lissage
            // + grande zone morte pour compenser les mouvements involontaires).
            double minCutoff = 3.5 - s * 3.0; // 3.5 (réactif) → 0.5 (très lissé)
            double beta = 0.015 + (1 - s) * 0.04;
            double deadZone = 8 + s * 28;     // 8 → 36 px : micro-bougés ignorés
            _dwell.SetStability(minCutoff, beta, deadZone);
        }

        // ------------------------------------------------------------------
        //  ⚙ ADMINISTRATION — réservée à l'accompagnant.
        //  Un appui sur ⚙ : le petit menu des parents ; deux : l'administration
        //  (un appui long aussi). Jamais au regard : le bouton est ParentOnly,
        //  notre dwell l'ignore complètement, et un clic fait par un programme
        //  (TD Control) n'est pas une vraie main (VraieMain).
        //  Tant que le panneau est ouvert, le regard est en pause (GazeGate).
        // ------------------------------------------------------------------
        private const int AdminHoldMs = 900;
        private System.Windows.Threading.DispatcherTimer _adminHold;
        private bool _adminHoldFired;
        private FrameworkElement _modalBeforeAdmin;
        private DateTime _statusHoldUntil = DateTime.MinValue;

        /// <summary>Message bref dans la barre d'état (gardé 3 s avant le texte habituel).</summary>
        private void FlashStatus(string text)
        {
            GazeStatus.Text = text;
            _statusHoldUntil = DateTime.Now.AddSeconds(3);
        }

        private void WireAdminButton()
        {
            PreparerCoin();
            bool vraieMain = false, doigtPose = false;
            _adminHold = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMilliseconds(AdminHoldMs) };
            _adminHold.Tick += (s, e) =>
            {
                _adminHold.Stop();
                _adminHoldFired = true;
                SettingsBtn.Opacity = 1;
                if (SettingsBtn.IsMouseCaptured) SettingsBtn.ReleaseMouseCapture();
                AdminHint.Visibility = Visibility.Collapsed;
                OpenAdmin();
            };
            // Au doigt : le curseur, que le regard de l'enfant promène, n'y change rien.
            Lib.VraieMain.Appui(SettingsBtn,
                () => { _adminHold.Stop(); if (!_adminHoldFired) RoueTouchee(); },
                () => { doigtPose = true; _adminHoldFired = false; SettingsBtn.Opacity = 0.6; _adminHold.Stop(); _adminHold.Start(); },
                () => { doigtPose = false; _adminHold.Stop(); SettingsBtn.Opacity = 1; });
            // À la souris (ou un clic fait par un programme).
            SettingsBtn.PreviewMouseLeftButtonDown += (s, e) =>
            {
                _adminHoldFired = false;
                vraieMain = Lib.VraieMain.Est(e);
                SettingsBtn.Opacity = 0.6; // « je sens l'appui »
                _adminHold.Start();
            };
            void Cancel(object s, EventArgs e)
            {
                if (doigtPose) return;            // la souris (le regard) s'en va, mais le doigt est toujours là
                bool wasHolding = _adminHold.IsEnabled;
                _adminHold.Stop();
                SettingsBtn.Opacity = 1;
                if (wasHolding && !_adminHoldFired && !vraieMain) Lib.Log.Write("parents", "Clic d'un programme sur ⚙ ignoré (regard ?)");
            }
            // Le relâchement n'est PAS marqué « traité » : le bouton termine son
            // clic normalement (il n'a plus de gestionnaire Click) et surtout il
            // RELÂCHE la capture de la souris — sinon plus aucun clic n'arrive au
            // panneau ni au reste de l'application.
            SettingsBtn.PreviewMouseLeftButtonUp += (s, e) =>
            {
                bool bref = _adminHold.IsEnabled && !_adminHoldFired && vraieMain;
                Cancel(s, e);
                if (SettingsBtn.IsMouseCaptured) SettingsBtn.ReleaseMouseCapture();
                if (bref) RoueTouchee();
            };
            SettingsBtn.MouseLeave += Cancel;
            // Dès que la souris arrive sur ⚙, on dit comment l'ouvrir (on ne le devine pas).
            SettingsBtn.MouseEnter += (s, e) => { if (AdminHost.Visibility != Visibility.Visible && !_coin.Ouvert && e.StylusDevice == null) ShowAdminHint(6); };
            // Échap (clavier) : sortir du plein écran, pour retrouver la croix et les autres fenêtres.
            PreviewKeyDown += (s, e) =>
            {
                if (e.Key == System.Windows.Input.Key.Escape && _coin.Ouvert) { e.Handled = true; _coin.Fermer(); return; }
                if (e.Key != System.Windows.Input.Key.Escape || !_isFullscreen || AdminHost.Visibility == Visibility.Visible) return;
                e.Handled = true;
                ToggleFullscreen();
                FlashStatus("Petite fenêtre. Le bouton ⛶ remet le plein écran.");
            };
            SettingsBtn.LostMouseCapture += Cancel;
        }

        private System.Windows.Threading.DispatcherTimer _adminHintTimer;

        /// <summary>Bulle sous le bouton ⚙ : à quoi il sert. Montrée au démarrage, et quand la souris s'y pose.</summary>
        private void ShowAdminHint(double seconds)
        {
            if (AdminHint == null) return;
            AdminHint.Visibility = Visibility.Visible;
            if (_adminHintTimer == null)
            {
                _adminHintTimer = new System.Windows.Threading.DispatcherTimer();
                _adminHintTimer.Tick += (s, e) => { _adminHintTimer.Stop(); AdminHint.Visibility = Visibility.Collapsed; };
            }
            _adminHintTimer.Stop();
            _adminHintTimer.Interval = TimeSpan.FromSeconds(seconds);
            _adminHintTimer.Start();
        }

        // 👋 Le coin des parents : le petit menu sous ⚙, et ses pages
        private Views.CoinParents _coin;
        private bool _coinPause;                  // une page est ouverte : le regard est en pause
        private FrameworkElement _modalAvantCoin;

        private void PreparerCoin()
        {
            _coin = new Views.CoinParents
            {
                LesReglages = () => _settings, Code = CodeParent,
                Ouvrir = l => OuvrirLien(l, "Cahier de vie"),
                Copier = l => { var t = new TextBlock(); CopierLien(l, t, "ok", secret: false); return t.Text == "ok"; },
            };
            CoinHost.Children.Add(_coin);
            _coin.Change += (ouvert, page) =>
            {
                if (ouvert) AdminHint.Visibility = Visibility.Collapsed;
                if (_coin.Page == "telephone" || _coin.Page == "souvenir" || _coin.Page == "passeport") _ = ProfilWeb.EnvoyerAsync(_settings, force: true); // le profil est là quand le téléphone le demande
                CoinHost.Visibility = ouvert ? Visibility.Visible : Visibility.Collapsed;
                if (page && _notice != null) { RootGrid.Children.Remove(_notice); _notice = null; }      // le petit mot ne passe pas devant la page
                if (page == _coinPause) return;
                _coinPause = page;
                if (page) { GazeGate.Push(); _modalAvantCoin = GazeTargets.ModalRoot; GazeTargets.ModalRoot = CoinHost; }
                else { if (ReferenceEquals(GazeTargets.ModalRoot, CoinHost)) GazeTargets.ModalRoot = _modalAvantCoin; _modalAvantCoin = null; GazeGate.Pop(); }
                if (_settings != null) ApplyTiles();      // « Oui / Non » et « Parler » ne passent pas devant la page
            };
            _coin.Ajoute += () => { if (_settings.RecevoirAppels && Licence.HasModule(_settings, "parler")) ConnecterAppels(); };
            _coin.Reglages += quoi =>
            {
                if (quoi == "licence") { Licence_Click(this, null); return; }
                OpenAdmin();
                if (quoi == "motdepasse" && AdminHost.Visibility == Visibility.Visible) VieManque_Click(this, null);
            };
            Views.CoinParents.Demande += quoi => { if (_settings != null && AdminHost.Visibility != Visibility.Visible) _coin.Aller(quoi); };
            // Un appui ailleurs referme le petit menu, et fait ce qu'il devait faire (il n'est pas avalé).
            PreviewMouseDown += (s, e) => { if (_coin.MenuOuvert && !Dans(e.OriginalSource, _coin) && !Dans(e.OriginalSource, SettingsBtn)) _coin.Fermer(); };
        }

#if VITRINE
        internal string VitrineCoin() => (_coin.Page.Length > 0 ? _coin.Page : "fermé") + " · administration " + (AdminHost.Visibility == Visibility.Visible ? "OUVERTE" : "fermée");
        internal void VitrineFermerCoin() => _coin.Fermer();
        internal void VitrineCode(string code) { _settings.AdminPin = code; }
        /// <summary>« telephone » ou « souvenir » comme chez une famille reliée, avec des identifiants inventés, le temps de la photo ; « fin » remet tout.</summary>
        internal void VitrineCoinExemple(string page)
        {
            bool non = page == "fin";
            _coin.Fermer();
            _settings.LicenceKey = non ? "" : "EYZ-EXEM-PLE0-0000-0000"; _settings.LicenceOk = !non; _settings.CloudEmail = non ? "" : "exemple@exemple.invalid"; _settings.CloudSecret = non ? "" : "exemple"; _settings.FamilyPassphrase = non ? "" : "exemple";
            if (!non) _coin.Aller(page);
        }
#endif

        private static bool Dans(object el, DependencyObject parent)
        {
            for (var d = el as DependencyObject; d != null; d = d is Visual || d is System.Windows.Media.Media3D.Visual3D ? VisualTreeHelper.GetParent(d) : LogicalTreeHelper.GetParent(d)) if (ReferenceEquals(d, parent)) return true;
            return false;
        }

        /// <summary>📱 Une seule fois, juste après l'activation : relier son téléphone, ou « Plus tard » (la page reste dans le petit menu).</summary>
        private async void ProposerTelephone()
        {
            if (_settings.TelephonePropose) return;
            try
            {
                await System.Threading.Tasks.Task.Delay(6000);      // l'accueil d'abord
                if (AdminHost.Visibility == Visibility.Visible || !LivreDeVie.PeutRelier(_settings)) return;
                _settings.TelephonePropose = true; _settings.Save();
                _coin.PremiereFois();
            }
            catch (Exception ex) { Lib.Log.Write("parents", "Téléphone : " + ex.Message); }
        }

        /// <summary>Un appui bref sur ⚙, d'une vraie main : le petit menu. Un deuxième : l'administration, tout droit.</summary>
        private void RoueTouchee()
        {
            if (_settings == null || AdminHost.Visibility == Visibility.Visible) return;
            if (_coin.MenuOuvert) { _coin.Fermer(); OpenAdmin(); return; }
            if (_coin.Ouvert) return;
            _coin.Menu();
            Lib.Log.Write("parents", "Petit menu ouvert");
        }

        /// <summary>🔒 Le code parent (si réglé), tapé à la souris ou au doigt, regard en pause. Vrai s'il est bon, ou s'il n'y en a pas.</summary>
        private bool CodeParent()
        {
            var pin = _settings?.AdminPin ?? "";
            if (pin.Length != 4) return true;
            GazeGate.Push();
            bool ok = false;
            try { ok = new Views.PinWindow(pin) { Owner = this }.ShowDialog() == true; }
            finally { GazeGate.Pop(); }
            if (!ok) { Lib.Log.Write("app", "Code parent refusé ou annulé"); FlashStatus("Code incorrect."); }
            return ok;
        }

        private void OpenAdmin()
        {
            if (AdminHost.Visibility == Visibility.Visible) return;
            _coin?.Fermer();
            if (!CodeParent()) return;
            GazeGate.Push();                      // regard en pause tant que c'est ouvert
            if (AdminPinBox != null) AdminPinBox.Text = _settings?.AdminPin ?? "";
            _modalBeforeAdmin = GazeTargets.ModalRoot;
            GazeTargets.ModalRoot = AdminHost;    // aucune cible du jeu derrière
            // La page « Avancé » (état technique, serveur, journal) n'existe
            // que sur le canal de test : en prod, l'écran reste simple.
            NavAvance.Visibility = string.Equals(_settings?.LicenceChannel ?? "prod", "prod", StringComparison.OrdinalIgnoreCase)
                ? Visibility.Collapsed : Visibility.Visible;
            ShowAdminPage("regard");
            AdminHost.Visibility = Visibility.Visible;
            ApplyTiles();
            Lib.Log.Write("app", "Administration ouverte");
        }

        private void CloseAdmin()
        {
            if (AdminHost == null || AdminHost.Visibility != Visibility.Visible) return;
            AdminHost.Visibility = Visibility.Collapsed;
            ApplyTiles();
            CacherQrVie();   // le QR code porte le mot de passe famille : il ne reste pas affiché
            CacherMotDePasse();
            if (ReferenceEquals(GazeTargets.ModalRoot, AdminHost)) GazeTargets.ModalRoot = _modalBeforeAdmin;
            _modalBeforeAdmin = null;
            GazeGate.Pop();
            Lib.Log.Write("app", "Administration fermée");
        }

        private void AdminClose_Click(object sender, RoutedEventArgs e) => CloseAdmin();

        private void AdminNav_Click(object sender, RoutedEventArgs e)
            => ShowAdminPage((sender as FrameworkElement)?.Tag as string ?? "regard");

        private void ShowAdminPage(string key)
        {
            var pages = new Dictionary<string, StackPanel>
            {
                ["regard"] = PageRegard, ["enfant"] = PageEnfant, ["parler"] = PageParler, ["maison"] = PageMaison, ["voix"] = PageVoix,
                ["contenu"] = PageContenu, ["nuage"] = PageNuage, ["suivi"] = PageSuivi, ["avance"] = PageAvance, ["vie"] = PageVie,
            };
            if (key == "vie") RefreshVieAdmin();
            if (key == "nuage") RefreshMotDePasse();
            if (key == "suivi") { if (RessentiHost.Child is Views.RessentiCarte carte) carte.Rafraichir(true); else RessentiHost.Child = new Views.RessentiCarte(); }
            if (key == "parler") { RefreshWeb(); Appels.Relire(); RefreshProches(); }
            SuivreDoudou(key == "maison");
            if (key == "enfant") LeconsDemoBtn.Content = Learning.Demonstration.Active ? "✅  Terminer la démonstration" : "👩‍🏫  Ouvrir toutes les leçons et y aller";
            foreach (var kv in pages)
                kv.Value.Visibility = kv.Key == key ? Visibility.Visible : Visibility.Collapsed;
            // le bouton du menu sélectionné se distingue
            foreach (var b in FindVisualChildren<Button>(AdminHost))
            {
                if (!(b.Tag is string t) || !pages.ContainsKey(t)) continue;
                bool on = t == key;
                b.Background = on ? new SolidColorBrush(Color.FromRgb(0x13, 0x30, 0x6B)) : Brushes.Transparent;
                b.Foreground = on ? Brushes.White : new SolidColorBrush(Color.FromRgb(0x13, 0x30, 0x6B));
            }
        }

        private static IEnumerable<T> FindVisualChildren<T>(DependencyObject d) where T : DependencyObject
        {
            if (d == null) yield break;
            int n = VisualTreeHelper.GetChildrenCount(d);
            for (int i = 0; i < n; i++)
            {
                var c = VisualTreeHelper.GetChild(d, i);
                if (c is T t) yield return t;
                foreach (var x in FindVisualChildren<T>(c)) yield return x;
            }
        }

        private void ResetTiles_Click(object sender, RoutedEventArgs e)
        {
            Draggable.Reset(_settings, _yesNo, _commBtn);
            FlashStatus("↺  Tuiles remises en place");
        }

        // 🔎 Rapport du regard : teste les DEUX moteurs Tobii l'un après l'autre
        // (~7 s chacun), note les logiciels Tobii installés, écrit le rapport
        // dans le dossier Contenu, puis relance le pilote habituel.
        private void GazeReport_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            string driver = string.IsNullOrWhiteSpace(_settings?.GazeDriver) ? "auto" : _settings.GazeDriver;
            string before = _dwell.ActiveSource;
            ShowParentNotice("🔎 Test du regard (20 s) : regarde l'écran tranquillement, sans bouger…");
            StopGazeSources();
            var consumer = NewConsumer();
            try { consumer.Start(); } catch (Exception ex) { Lib.Log.Write("app", "Test grand public : " + ex.Message); }
            _gaze = consumer;

            After(7, () =>
            {
                long cg = consumer.Samples, ce = consumer.EyeSamples;
                try { consumer.Dispose(); } catch { }
                _gaze = null;
                var stream = NewStream(TabletEngine()); // le moteur de la tablette s'il existe
                try { stream.Start(); } catch (Exception ex) { Lib.Log.Write("app", "Test Stream Engine : " + ex.Message); }
                _stream = stream;

                After(7, () =>
                {
                    string sStatus = stream.Status, sStats = stream.Stats;
                    try { stream.Dispose(); } catch { }
                    _stream = null;
                    var pro = NewPro();
                    try { pro.Start(); } catch (Exception ex) { Lib.Log.Write("app", "Test Pro SDK : " + ex.Message); }
                    _pro = pro;

                    After(7, () =>
                    {
                        string path = null;
                        try
                        {
                            path = GazeReport.Write(driver, before, cg, ce, sStatus, sStats,
                                                    pro.Stats, pro.GuideEvents, pro.DeviceName, pro.Diagnostic);
                        }
                        catch (Exception ex) { Lib.Log.Write("app", "Rapport du regard : " + ex.Message); }
                        StartGazeSources(); // retour au pilote habituel
                        if (path != null)
                        {
                            try { System.Diagnostics.Process.Start("notepad.exe", "\"" + path + "\""); } catch { }
                            ShowParentNotice("🔎 Rapport écrit dans le dossier Contenu : " + System.IO.Path.GetFileName(path));
                        }
                    });
                });
            });
        }

        private static void After(double seconds, Action a)
        {
            var t = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(seconds) };
            t.Tick += (s, e) => { t.Stop(); a(); };
            t.Start();
        }

        private void OpenLog_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            Lib.Log.Write("app", "Journal ouvert par l'utilisateur");
            Lib.Log.Open();
        }

        // « Suis l'étoile » : mesure le décalage du regard et applique la correction.
        private void Calibrate_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            var win = new CalibrationWindow { Owner = this };
            if (win.ShowDialog() == true && win.Result.Count > 0)
            {
                _dwell.SetBias(win.Result, win.HeadRef); // remet aussi l'éclair à zéro
                _settings.BiasMap = DwellController.BiasToString(win.Result, win.HeadRef);
                _settings.QuickOffset = "";
                _settings.Save();
            }
        }

        private void ClearBias_Click(object sender, RoutedEventArgs e)
        {
            _dwell.SetBias(null); // efface étoile + dérive + tête + éclair
            _settings.BiasMap = "";
            _settings.QuickOffset = "";
            _settings.Save();
            Speech.Say("Correction annulée.");
        }

        private void Session_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            new SessionWindow { Owner = this }.ShowDialog();
        }

        // Prénom de l'enfant : utilisé par l'activité « Mon prénom » (Éducatif).
        // ------------------------------------------------------------------
        //  🔑 Licence et 🔄 mises à jour
        // ------------------------------------------------------------------
        /// <summary>Les mondes compris dans la licence : les autres disparaissent (portes, pastilles).</summary>
        private void ApplyModules()
        {
            try
            {
                bool j = Licence.HasModule(_settings, "jouer"), a = Licence.HasModule(_settings, "apprendre"), p = Licence.HasModule(_settings, "parler");
                if (TabJouer != null) TabJouer.Visibility = j ? Visibility.Visible : Visibility.Collapsed;
                if (TabCreer != null) TabCreer.Visibility = j ? Visibility.Visible : Visibility.Collapsed; // Créer fait partie du monde Jouer de la licence
                if (TabApprendre != null) TabApprendre.Visibility = a ? Visibility.Visible : Visibility.Collapsed;
                if (TabParler != null) TabParler.Visibility = p ? Visibility.Visible : Visibility.Collapsed;
                _accueil?.SetWorlds(j, a, p);
            }
            catch { }
        }

        private void RefreshLicenceText()
        {
            ApplyModules();
            try
            {
                LicenceText.Text = "Licence : " + Licence.Describe(_settings) + " · mondes : " + Licence.ModulesText(_settings);
                VersionText.Text = "Eyzi bêta · version " + Updater.Current + (Lib.Paquet.EstStore ? " · Microsoft Store (mises à jour par le Store)" : Updater.IsDevBuild ? " (compilée à la main : pas de mise à jour automatique)" : " · canal " + (Licence.IsTest(_settings) ? "TEST" : "prod"));
            }
            catch { }
        }

        private async void ReleaseTablet_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            GazeGate.Push();
            try
            {
                var r = MessageBox.Show(this,
                    "Libérer cette tablette ?\n\nSa place dans la licence « " + (_settings.LicenceFamily ?? "") + " » redevient libre pour une autre tablette. " +
                    "L'application va se fermer et redemandera un numéro de licence au prochain démarrage.\n\nLes photos, voix et livres restent sur la tablette.",
                    "Changement de poste", MessageBoxButton.YesNo, MessageBoxImage.Question);
                if (r != MessageBoxResult.Yes) return;
                Usage.AtExit(_settings);
                var err = await Licence.ReleaseAsync(_settings);
                if (err != null) { MessageBox.Show(this, err, "Libérer cette tablette", MessageBoxButton.OK, MessageBoxImage.Warning); return; }
                MessageBox.Show(this, "C'est fait : la place est libre. À bientôt !", "Libérer cette tablette", MessageBoxButton.OK, MessageBoxImage.Information);
                Close();
            }
            finally { GazeGate.Pop(); }
        }

        private void Licence_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            GazeGate.Push();
            var lw = new LicenceWindow(_settings) { Owner = this };
            lw.ShowDialog();
            GazeGate.Pop();
            RefreshLicenceText();
        }

        private async void CheckUpdate_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            if (Lib.Paquet.EstStore)
            {
                MessageBox.Show(this, "Cette version vient du Microsoft Store : c'est lui qui la met à jour, tout seul. Pour forcer la recherche : ouvrez le Microsoft Store → Bibliothèque (ou Téléchargements) → « Obtenir les mises à jour ».", "Mises à jour");
                return;
            }
            if (Updater.IsDevBuild)
            {
                MessageBox.Show(this, "Cette version a été compilée à la main (Visual Studio) : les mises à jour automatiques ne s'appliquent qu'aux versions installées avec l'installeur.", "Mises à jour");
                return;
            }
            ShowParentNotice("🔄 Recherche d'une mise à jour…");
            Updater.Info info = null;
            try { info = await Updater.CheckAsync(Licence.IsTest(_settings)); }
            catch (Exception ex) { MessageBox.Show(this, "Impossible de vérifier : " + ex.Message, "Mises à jour"); return; }
            if (info == null || !info.IsNewer)
            {
                MessageBox.Show(this, "Tu as déjà la dernière version (" + Updater.Current + ").", "Mises à jour");
                return;
            }
            await OfferUpdate(info);
        }

        private async void CheckUpdatesAtStartup()
        {
            if (Updater.IsDevBuild || Lib.Paquet.EstStore) return; // dans le paquet du Store, c'est le Store qui met à jour
            try
            {
                await System.Threading.Tasks.Task.Delay(4000);
                var info = await Updater.CheckAsync(Licence.IsTest(_settings));
                if (info == null || !info.IsNewer) return;
                Lib.Log.Write("maj", "Version disponible : " + info.Version + (info.Prerelease ? " (test)" : " (prod)"));
                await OfferUpdate(info);
            }
            catch (Exception ex) { Lib.Log.Write("maj", "Vérification au démarrage : " + ex.Message); }
        }

        private async System.Threading.Tasks.Task OfferUpdate(Updater.Info info)
        {
            GazeGate.Push();
            var r = MessageBox.Show(this,
                "Nouvelle version disponible : " + info.Version + (info.Prerelease ? " (test)" : "") + "\n" +
                "Tu as la " + Updater.Current + ".\n\nL'installer maintenant ? L'application se ferme, s'installe toute seule et se relance (moins d'une minute).",
                "Mise à jour", MessageBoxButton.YesNo, MessageBoxImage.Question);
            GazeGate.Pop();
            _settings.LastUpdateSeen = info.Version.ToString();
            _settings.Save();
            if (r != MessageBoxResult.Yes) return;

            // Écran de progression plein écran : l'enfant et le parent voient ce
            // qui se passe (téléchargement en %, vérification, installation).
            CloseAdmin();
            GazeGate.Push();
            var text = new TextBlock { Text = "Mise à jour vers " + info.Version, FontSize = 30, FontWeight = FontWeights.Bold, Foreground = Brushes.White, TextAlignment = TextAlignment.Center, TextWrapping = TextWrapping.Wrap };
            var detail = new TextBlock { Text = "Téléchargement…", FontSize = 20, Foreground = new SolidColorBrush(Color.FromRgb(0xC9, 0xD6, 0xF2)), TextAlignment = TextAlignment.Center, TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 10, 0, 22) };
            var bar = new ProgressBar { Height = 26, Minimum = 0, Maximum = 1, Value = 0, Foreground = new SolidColorBrush(Color.FromRgb(0xFF, 0xC8, 0x3D)), Background = new SolidColorBrush(Color.FromRgb(0x0B, 0x1A, 0x33)), BorderThickness = new Thickness(0) };
            var panel = new StackPanel { Width = 620, VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center };
            panel.Children.Add(new TextBlock { Text = "🔄", FontSize = 64, TextAlignment = TextAlignment.Center, Margin = new Thickness(0, 0, 0, 12) });
            panel.Children.Add(text); panel.Children.Add(detail); panel.Children.Add(bar);
            panel.Children.Add(new TextBlock { Text = "Ne pas éteindre la tablette. L'application se ferme puis se relance toute seule.", FontSize = 15, Foreground = new SolidColorBrush(Color.FromRgb(0xC9, 0xD6, 0xF2)), TextAlignment = TextAlignment.Center, Margin = new Thickness(0, 16, 0, 0) });
            var overlay = new Grid { Background = new SolidColorBrush(Color.FromRgb(0x13, 0x30, 0x6B)) };
            overlay.Children.Add(panel);
            int gi = RootGrid.Children.IndexOf(GazeLayer);
            RootGrid.Children.Insert(gi, overlay);

            var err = await Updater.InstallAsync(info, (s, frac) =>
            {
                detail.Text = s;
                if (frac < 0) bar.IsIndeterminate = true;
                else { bar.IsIndeterminate = false; bar.Value = frac; }
            });
            if (err != null)
            {
                RootGrid.Children.Remove(overlay);
                GazeGate.Pop();
                MessageBox.Show(this, err, "Mise à jour");
            }
            // sinon : l'application se ferme (Updater.Launch) et l'écran reste affiché jusqu'au bout.
        }

        private void Rollback_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            if (Lib.Paquet.EstStore) { MessageBox.Show(this, "Cette version vient du Microsoft Store : on ne peut pas revenir à la précédente depuis l'application.", "Version précédente"); return; }
            var prev = Updater.PreviousSetup();
            if (prev == null) { MessageBox.Show(this, "Aucune version précédente n'est disponible sur cette tablette.", "Version précédente"); return; }
            GazeGate.Push();
            var r = MessageBox.Show(this, "Revenir à la version précédente ?\n" + System.IO.Path.GetFileName(prev) + "\n\nL'application se ferme, se réinstalle et se relance.", "Version précédente", MessageBoxButton.YesNo, MessageBoxImage.Question);
            GazeGate.Pop();
            if (r != MessageBoxResult.Yes) return;
            var err = Updater.Rollback();
            if (err != null) MessageBox.Show(this, err, "Version précédente");
        }

        private void Level_Changed(object sender, SelectionChangedEventArgs e)
        {
            if (_settings == null) return;
            var tag = (LevelCombo.SelectedItem as ComboBoxItem)?.Tag as string;
            if (string.IsNullOrEmpty(tag) || tag == _settings.Level) return;
            _settings.Level = tag;
            Level.Setting = tag;
            _settings.Save();
            RefreshLevelStatus();
            Lib.Log.Write("niveau", "Réglé par le parent : " + tag + " → " + Level.Name(Level.Current));
        }

        private void Repos_Changed(object sender, SelectionChangedEventArgs e)
        {
            if (_settings == null) return;
            var tag = (ReposCombo.SelectedItem as ComboBoxItem)?.Tag as string;
            if (tag == null || !int.TryParse(tag, out var m) || m == _settings.ReposMinutes) return;
            _settings.ReposMinutes = m;
            _settings.Save();
            Lib.Log.Write("repos", m <= 0 ? "Repos : jamais" : "Repos après " + m + " min sans activité");
        }

        // ------------------------------------------------------------------
        //  💤 LE REPOS : quand rien ne se passe, la tablette souffle
        //  Sans regard qui bouge, sans doigt, sans touche et sans voix pendant le temps réglé (3 minutes), un écran
        //  calme et IMMOBILE se pose par-dessus tout : ce qui est dessous n'est plus dessiné (les animations de fond
        //  ne coûtent plus rien à l'affichage) et les jeux attendent. Au premier regard ou au premier toucher, tout
        //  revient exactement où on en était. Jamais pendant la télé, la musique ou les humeurs (on regarde sans
        //  toucher), ni pendant que la tablette parle, ni dans les réglages.
        // ------------------------------------------------------------------
        private bool _repos;
        private DateTime _reposDepuis;
        private FrameworkElement _modalAvantRepos;
        private readonly List<KeyValuePair<UIElement, Geometry>> _reposCaches = new List<KeyValuePair<UIElement, Geometry>>();
        private readonly object _reposVerrou = new object();
        private Point _reposRegard, _reposSouris;

        private void InstallerRepos()
        {
            // le doigt, la souris, le clavier
            PreviewMouseDown += (s, e) => Lib.Repos.Activite();
            PreviewTouchDown += (s, e) => Lib.Repos.Activite();
            PreviewStylusDown += (s, e) => Lib.Repos.Activite();
            PreviewKeyDown += (s, e) => Lib.Repos.Activite();
            PreviewMouseWheel += (s, e) => Lib.Repos.Activite();
            PreviewMouseMove += (s, e) =>
            {
                // WPF rejoue des « déplacements » quand l'écran change sous un pointeur immobile : seul un vrai mouvement compte
                var p = e.GetPosition(this);
                if (Math.Abs(p.X - _reposSouris.X) + Math.Abs(p.Y - _reposSouris.Y) < 6) return;
                _reposSouris = p;
                Lib.Repos.Activite();
            };
            Activated += (s, e) => Lib.Repos.Activite();
            // le regard : des yeux vus, et un point qui bouge (un pointeur figé n'est personne)
            GazeFeed.Sample += (p, valide) =>
            {
                if (!valide) return;
                lock (_reposVerrou)
                {
                    if (Math.Abs(p.X - _reposRegard.X) + Math.Abs(p.Y - _reposRegard.Y) < 40) return;
                    _reposRegard = p;
                }
                Lib.Repos.Activite();
            };
            // la voix de l'adulte (« Dis Eyzi », une phrase entendue)
            Listening.StatusChanged += st => { if (st == "ecoute") Lib.Repos.Activite(); };
            Listening.Heard += t => Lib.Repos.Activite();
            Lib.Repos.Reveil += () => Dispatcher.BeginInvoke(new Action(SortirDuRepos));

            var veille = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(5) };
            veille.Tick += (s, e) =>
            {
                if (_repos) { if (Speech.IsBusy) SortirDuRepos(); return; }      // la tablette parle : on ne reste pas derrière l'écran de repos
                int minutes = _settings?.ReposMinutes ?? 3;
                if (minutes <= 0) return;
                bool occupe = Speech.IsBusy || GazeGate.IsPaused || Listening.Status == "ecoute"
                    || AdminHost.Visibility == Visibility.Visible
                    || _views.Any(kv => kv.Value.IsVisible && (kv.Key == "tv" || kv.Key == "music" || kv.Key == "humeurs"));
                if (occupe) { Lib.Repos.Occupee(); return; }      // occupée, mais ce n'est pas quelqu'un
                if (Lib.Repos.SecondesCalmes >= minutes * 60) EntrerEnRepos();
            };
            veille.Start();
        }

        private void EntrerEnRepos()
        {
            if (_repos) return;
            _repos = true;
            _reposDepuis = DateTime.Now;
            Lib.Log.Write("repos", "Rien ne se passe depuis " + (int)Lib.Repos.SecondesCalmes + " s : l'écran se met au repos");
            try { Usage.Count("repos"); } catch { }

            // L'écran de repos : rien ne bouge dessus.
            ReposHost.Children.Clear();
            var voile = new Grid { Background = new SolidColorBrush(Color.FromRgb(0x1B, 0x17, 0x40)) };
            var pile = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            pile.Children.Add(new Viewbox { Width = 180, Height = 180, Child = Art.Visual("", "🌙", 180), HorizontalAlignment = HorizontalAlignment.Center });
            pile.Children.Add(new TextBlock { Text = "Eyzi se repose", FontSize = 54, FontWeight = FontWeights.ExtraBold, Foreground = Brushes.White, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 26, 0, 10) });
            pile.Children.Add(new TextBlock { Text = "Regarde l'écran ou touche-le pour continuer", FontSize = 28, Foreground = new SolidColorBrush(Color.FromRgb(0xC9, 0xC2, 0xEE)), HorizontalAlignment = HorizontalAlignment.Center });
            voile.Children.Add(pile);
            ReposHost.Children.Add(voile);
            ReposHost.Visibility = Visibility.Visible;

            // Ce qui est dessous n'est plus dessiné du tout (une découpe vide), sans rien fermer ni rien cacher pour de bon :
            // les écrans gardent leur état, et reviennent tels quels.
            _reposCaches.Clear();
            foreach (UIElement enfant in RootGrid.Children)
            {
                if (ReferenceEquals(enfant, ReposHost)) continue;
                _reposCaches.Add(new KeyValuePair<UIElement, Geometry>(enfant, enfant.Clip));
                enfant.Clip = Geometry.Empty;
            }
            // le regard ne vise plus rien de ce qui est dessous
            _modalAvantRepos = GazeTargets.ModalRoot;
            GazeTargets.ModalRoot = ReposHost;
            Lib.Repos.EnRepos = true;      // les jeux attendent (GameControl.Paused)
        }

        private void SortirDuRepos()
        {
            if (!_repos) return;
            _repos = false;
            Lib.Repos.EnRepos = false;
            foreach (var kv in _reposCaches) kv.Key.Clip = kv.Value;
            _reposCaches.Clear();
            if (ReferenceEquals(GazeTargets.ModalRoot, ReposHost)) GazeTargets.ModalRoot = _modalAvantRepos;
            _modalAvantRepos = null;
            ReposHost.Visibility = Visibility.Collapsed;
            ReposHost.Children.Clear();
            Lib.Repos.Activite();
            Lib.Log.Write("repos", "Réveil après " + (int)(DateTime.Now - _reposDepuis).TotalSeconds + " s de repos");
        }

        private void Session_Changed(object sender, SelectionChangedEventArgs e)
        {
            if (_settings == null) return;
            var tag = (SessionCombo.SelectedItem as ComboBoxItem)?.Tag as string;
            if (tag == null || !int.TryParse(tag, out var m)) return;
            _settings.SessionMinutes = m;
            _settings.Save();
            _playedSeconds = 0;
        }

        // ------------------------------------------------------------------
        //  ⏱ LES SÉANCES : au bout de N minutes de jeu, la voix propose une
        //  pause — deux gros choix : « Encore un peu » ou « Une pause » (la
        //  musique, calme). Le temps ne compte que pendant les jeux.
        // ------------------------------------------------------------------
        private double _playedSeconds;
        private bool _pauseShown;

        private void StartSessionWatch()
        {
            var t = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(5) };
            t.Tick += (s, e) =>
            {
                int limit = _settings?.SessionMinutes ?? 0;
                if (limit <= 0 || _pauseShown || CommBoard.IsOpen) return;
                bool playing = _views.Any(kv => kv.Value.IsVisible && (kv.Key == "games" || kv.Key == "edu" || kv.Key == "parcours" || kv.Key == "stories" || kv.Key == "coloring" || kv.Key == "creer"));
                if (!playing || !IsActive || _repos || AppelHost.Visibility == Visibility.Visible) return;      // au repos, personne ne joue : le temps de jeu ne compte pas
                _playedSeconds += 5;
                if (_playedSeconds >= limit * 60) ProposePause();
            };
            t.Start();
        }

        private void ProposePause()
        {
            SortirDuRepos();
            _pauseShown = true;
            _playedSeconds = 0;
            Lib.Log.Write("seance", "Pause proposée après " + (_settings?.SessionMinutes ?? 0) + " min de jeu");
            PauseHost.Children.Clear();
            var veil = new Grid { Background = new SolidColorBrush(Color.FromArgb(0xD8, 0x2A, 0x1E, 0x5A)) };
            var panel = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
            panel.Children.Add(new TextBlock
            {
                Text = "Ça fait un moment qu'on joue !", FontSize = 52, FontWeight = FontWeights.ExtraBold, Foreground = Brushes.White,
                HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 0, 0, 30),
            });
            var row = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
            Button Choice(string pic, string emoji, string label, Color tint)
            {
                var content = new StackPanel { HorizontalAlignment = HorizontalAlignment.Center };
                content.Children.Add(Art.Visual(pic, emoji, 200));
                content.Children.Add(new TextBlock { Text = label, FontSize = 40, FontWeight = FontWeights.ExtraBold, Foreground = new SolidColorBrush(Color.FromRgb(0x3B, 0x2A, 0x5A)), HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 10, 0, 0) });
                return new Button
                {
                    Style = (Style)Application.Current.Resources["AnswerButton"], Width = 420, Height = 360, Margin = new Thickness(30),
                    Background = new SolidColorBrush(tint), Content = new Viewbox { Child = content, Margin = new Thickness(20) },
                };
            }
            var more = Choice("ballon", "🎈", "Encore un peu !", Color.FromRgb(0xFF, 0xF1, 0xB8));
            more.Click += (s, e) => { EndPause(false); };
            var rest = Choice("note-musique", "🎵", "Une pause", Color.FromRgb(0xD6, 0xF0, 0xFF));
            rest.Click += (s, e) => { EndPause(true); };
            row.Children.Add(more);
            row.Children.Add(rest);
            panel.Children.Add(row);
            veil.Children.Add(panel);
            PauseHost.Children.Add(veil);
            PauseHost.Visibility = Visibility.Visible;
            GazeTargets.ModalRoot = PauseHost;
            Speech.Stop();
            Speech.Say("Ça fait un moment qu'on joue ! On continue encore un peu, ou on fait une petite pause ?");
        }

        private void EndPause(bool rest)
        {
            GazeTargets.ModalRoot = null;
            PauseHost.Visibility = Visibility.Collapsed;
            PauseHost.Children.Clear();
            _pauseShown = false;
            _playedSeconds = 0;
            Fatigue.Reprise();
            GazeStats.RecordComm(rest ? "pause-oui" : "pause-non");
            if (rest)
            {
                Speech.Say("On fait une pause, avec un peu de musique. Tu reviendras quand tu veux !");
                Select("music");
            }
            else Speech.Say("On continue ! Mais pas trop longtemps !");
        }

        private void RefreshLevelStatus()
        {
            try
            {
                LevelStatus.Text = "En ce moment : " + Level.Name(Level.Current) + " — " + Level.Choices + " choix, nombres jusqu'à " + Level.MaxNumber +
                    (Level.IsAuto ? ". Toutes les 20 réponses : ≥ 85 % de réussite → niveau suivant, < 40 % → niveau précédent." : ".");
            }
            catch { }
        }

        private void AskChildName()
        {
            if (_settings == null) return;
            GazeGate.Push(); // pas de clics au regard pendant qu'on tape
            try
            {
                var win = new Window
                {
                    Title = "Bienvenue !", Owner = this, Topmost = true,
                    WindowStartupLocation = WindowStartupLocation.CenterOwner, ResizeMode = ResizeMode.NoResize,
                    SizeToContent = SizeToContent.WidthAndHeight, WindowStyle = WindowStyle.ToolWindow,
                };
                var panel = new StackPanel { Margin = new Thickness(26), Width = 460 };
                panel.Children.Add(new TextBlock { Text = "👋 Bienvenue dans Eyzi !", FontSize = 22, FontWeight = FontWeights.Bold, Margin = new Thickness(0, 0, 0, 10) });
                panel.Children.Add(new TextBlock { Text = "Comment s'appelle l'enfant ? Son prénom sera dit par la voix (« Bonjour Laura ! », « Mon prénom »…). Tu pourras le changer dans les réglages.", FontSize = 15, TextWrapping = TextWrapping.Wrap, Margin = new Thickness(0, 0, 0, 14) });
                var box = new TextBox { Text = _settings.ChildName ?? "", FontSize = 26, Padding = new Thickness(10, 8, 10, 8) };
                panel.Children.Add(box);
                var ok = new Button { Content = "C'est parti !", FontSize = 18, Padding = new Thickness(20, 10, 20, 10), Margin = new Thickness(0, 16, 0, 0), HorizontalAlignment = HorizontalAlignment.Right, IsDefault = true };
                ok.Click += (s, e) => win.DialogResult = true;
                panel.Children.Add(ok);
                win.Content = panel;
                win.Loaded += (s, e) => { box.Focus(); box.SelectAll(); };
                if (win.ShowDialog() == true)
                {
                    var n = (box.Text ?? "").Trim();
                    if (n.Length > 0) { _settings.ChildName = n; ChildNameBox.Text = n; }
                }
                _settings.NameAsked = true;
                _settings.Save();
                _accueil?.RefreshName();
                Lib.Log.Write("app", "Premier démarrage : prénom = " + _settings.ChildName);
                Speech.Say("Bonjour " + _settings.ChildName + " ! Bienvenue !");
            }
            catch (Exception ex) { Lib.Log.Write("app", "Demande du prénom : " + ex.Message); }
            finally { GazeGate.Pop(); }
        }

        private void ChildProfile_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || ChildAgeBox == null) return;
            if (int.TryParse((ChildAgeBox.Text ?? "").Trim(), out var age) && age > 0 && age < 30) _settings.ChildAge = age;
            else ChildAgeBox.Text = _settings.ChildAge.ToString();
            _settings.ChildProfile = (ChildProfileBox.Text ?? "").Trim();
            _settings.Save();
            EnvoyerReglagesBientot();
        }

        private void ChildName_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null) return;
            var n = (ChildNameBox.Text ?? "").Trim();
            if (n.Length == 0) { ChildNameBox.Text = _settings.ChildName; return; }
            if (n == _settings.ChildName) return;
            _settings.ChildName = n;
            _settings.Save();
            Lib.Log.Write("app", "Prénom de l'enfant : " + n);
            _accueil?.RefreshName();
        }

        // « Réglage éclair » : une étoile, 3 secondes, recale tout le regard.
        private void QuickFix_Click(object sender, RoutedEventArgs e)        {
            CloseAdmin();
            var win = new QuickFixWindow { Owner = this };
            if (win.ShowDialog() == true && win.Measured)
            {
                _dwell.NudgeQuickOffset(win.Offset);
                _settings.QuickOffset = _dwell.QuickOffsetToString();
                _settings.Save();
            }
        }

        private void EyeTrack_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            // La fenêtre des yeux utilise la meilleure source disponible, et affiche
            // la fiche technique du tracker (diagnostic licence/capacités).
            // Moteur Tobii direct (PCEye 5…) d'abord, puis Pro SDK, puis grand public.
            IEyeStream src = _stream?.IsAvailable == true ? _stream
                : _pro?.IsAvailable == true ? (IEyeStream)_pro : _gaze;
            if (src == null)
            {
                MessageBox.Show(this,
                    "Aucune source de position des yeux n'est active avec ce pilote.\n" +
                    "Choisis « Auto », « Regard direct » ou « Pro SDK » dans les réglages.",
                    "Position des yeux");
                return;
            }
            string diag =
                src == _stream ? "Moteur Tobii direct (" + _stream.Status + ")\nRegard : " + _stream.Stats +
                                 " · position des yeux : " + _stream.EyeStatus + " (" + _stream.EyeEvents + " reçues)"
                : src == _pro ? _pro.Diagnostic + "\nFlux de regard : " + _pro.Stats
                : null;
            new EyeTrackWindow(src, diag, CalibrateDevice) { Owner = this }.ShowDialog();
        }

        private void DeviceCalib_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            CalibrateDevice();
        }

        // 🎯 Calibrage de la TABLETTE (logiciel Tobii / Tobii Dynavox installé),
        // sans TD Control. Pendant ce temps : pas de clics au regard chez nous,
        // et notre fenêtre quitte le premier plan pour laisser la place.
        private void CalibrateDevice()
        {
            List<Lib.TobiiTools.Tool> tools;
            try { tools = Lib.TobiiTools.FindCalibrationTools(); }
            catch (Exception ex) { Lib.Log.Write("calib", "Recherche des outils : " + ex.Message); tools = new List<Lib.TobiiTools.Tool>(); }
            if (tools.Count == 0)
            {
                MessageBox.Show(this,
                    "Aucun programme de calibrage Tobii n'a été trouvé sur cette tablette.\n\n" +
                    "Calibre depuis l'icône Tobii près de l'horloge (en bas à droite), puis reviens ici.\n" +
                    "« 🔎 Rapport du regard » liste les logiciels Tobii installés.",
                    "Calibrer la tablette");
                return;
            }
            if (tools.Count == 1 || tools[0].Rank == 0 && tools.Count(t => t.Rank == 0) == 1) { LaunchTool(tools[0]); return; }

            // Plusieurs candidats : le parent choisit (gros boutons).
            var win = new Window
            {
                Title = "Calibrer la tablette", Owner = this, SizeToContent = SizeToContent.WidthAndHeight,
                WindowStartupLocation = WindowStartupLocation.CenterOwner, ResizeMode = ResizeMode.NoResize,
                Topmost = true,
            };
            var panel = new StackPanel { Margin = new Thickness(20), MinWidth = 420 };
            panel.Children.Add(new TextBlock
            {
                Text = "Quel programme Tobii ouvrir pour calibrer ?", FontSize = 18, FontWeight = FontWeights.Bold,
                Margin = new Thickness(0, 0, 0, 12),
            });
            foreach (var t in tools)
            {
                var b = new Button
                {
                    Content = (t.Rank == 0 ? "🎯 " : "⚙ ") + t.Name, FontSize = 16, Padding = new Thickness(12, 10, 12, 10),
                    Margin = new Thickness(0, 0, 0, 8), HorizontalContentAlignment = HorizontalAlignment.Left,
                    ToolTip = t.Path,
                };
                var tool = t;
                b.Click += (s2, e2) => { win.Close(); LaunchTool(tool); };
                panel.Children.Add(b);
            }
            var cancel = new Button { Content = "Annuler", FontSize = 14, Padding = new Thickness(12, 6, 12, 6), HorizontalAlignment = HorizontalAlignment.Right };
            cancel.Click += (s2, e2) => win.Close();
            panel.Children.Add(cancel);
            win.Content = panel;
            GazeGate.Push();
            win.Closed += (s2, e2) => GazeGate.Pop();
            win.ShowDialog();
        }

        private void LaunchTool(Lib.TobiiTools.Tool tool)
        {
            Lib.Log.Write("calib", "Lancement : " + tool.Path);
            System.Diagnostics.Process proc = null;
            try
            {
                proc = System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(tool.Path)
                {
                    UseShellExecute = true,
                    WorkingDirectory = System.IO.Path.GetDirectoryName(tool.Path),
                });
            }
            catch (Exception ex)
            {
                Lib.Log.Write("calib", "Lancement impossible : " + ex.Message);
                MessageBox.Show(this, "Impossible d'ouvrir « " + tool.Name + " » :\n" + ex.Message, "Calibrer la tablette");
                return;
            }

            // Le temps du calibrage : regard en pause ici, fenêtre en arrière-plan.
            // On reprend dès que l'application est de nouveau au premier plan
            // (vérifié chaque seconde, après 8 s), et au plus tard après 3 min :
            // le regard ne doit JAMAIS rester bloqué en pause.
            GazeGate.Push();
            Topmost = false;
            var since = DateTime.Now;
            var watch = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
            bool resumed = false;
            watch.Tick += (s, e) =>
            {
                double sec = (DateTime.Now - since).TotalSeconds;
                if (!resumed && sec >= 8 && (IsActive || sec >= 180))
                {
                    resumed = true;
                    GazeGate.Pop();
                    Lib.Log.Write("calib", "Retour dans l'application : regard réactivé");
                }
                // Tant que l'outil Tobii est ouvert, on ne repasse PAS par-dessus :
                // un calibrage resté ouvert caché derrière bloque la caméra.
                bool toolOpen = false;
                try { toolOpen = proc != null && !proc.HasExited; } catch { }
                if (resumed && !toolOpen)
                {
                    watch.Stop();
                    Topmost = _isFullscreen;
                    Lib.Log.Write("calib", "Outil Tobii fermé : application de nouveau au premier plan");
                }
            };
            watch.Start();
        }

        private void GazeMode_Changed(object sender, RoutedEventArgs e)
        {
            if (ModeDoigt == null || ReglagesYeux == null) return; // la page se construit
            var yeuxSeulement = ModeDoigt.IsChecked == true ? Visibility.Collapsed : Visibility.Visible;
            ReglagesYeux.Visibility = yeuxSeulement;
            for (int i = 2; i < PageRegard.Children.Count; i++) PageRegard.Children[i].Visibility = yeuxSeulement; // fixation, curseur, calibrage… : rien à y régler au doigt
            if (_settings != null && _settings.AuDoigt != (ModeDoigt.IsChecked == true))
            {
                _settings.AuDoigt = ModeDoigt.IsChecked == true;
                _settings.Save();
            }
            ApplyGazeMode();
        }

        // ------------------------------------------------------------------
        //  LE REGARD NE SORT PAS D'EYZI. Sans commande oculaire, c'est le curseur
        //  de la souris qui fait office de regard : posé un instant sur Word, sur
        //  le bureau ou sur une autre fenêtre, il y déclenchait un clic. Et posé
        //  sur ⚙ (réservé à l'accompagnant), l'aimant l'envoyait cliquer sur le
        //  bouton voisin. Ici, on met simplement le pilotage en pause tant que le
        //  point est hors d'une fenêtre d'Eyzi ou sur une zone réservée — sans
        //  toucher au moteur du regard. Revenu sur Eyzi, tout reprend.
        // ------------------------------------------------------------------
        [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential)]
        private struct PointEcran { public int X, Y; }
        [System.Runtime.InteropServices.DllImport("user32.dll")] private static extern IntPtr WindowFromPoint(PointEcran p);
        [System.Runtime.InteropServices.DllImport("user32.dll")] private static extern IntPtr GetAncestor(IntPtr hwnd, uint flags);
        [System.Runtime.InteropServices.DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
        private static readonly uint NotreProcessus = (uint)System.Diagnostics.Process.GetCurrentProcess().Id;
        private bool _regardVoulu = true, _regardHors;
        private DateTime _horsVu = DateTime.MinValue;

        private void SurveillerRegardHors(Point ecran, bool valide)
        {
            if (!Dispatcher.CheckAccess()) { Dispatcher.BeginInvoke(new Action(() => SurveillerRegardHors(ecran, valide))); return; }
            if (_dwell == null || !valide) return;
            var maintenant = DateTime.Now;
            if ((maintenant - _horsVu).TotalMilliseconds < 100) return;   // dix fois par seconde suffisent
            _horsVu = maintenant;
            bool hors = false;
            try
            {
                if (GazeTargets.IsForbidden(ecran)) hors = true;
                else
                {
                    var h = WindowFromPoint(new PointEcran { X = (int)Math.Round(ecran.X), Y = (int)Math.Round(ecran.Y) });
                    if (h != IntPtr.Zero)
                    {
                        var racine = GetAncestor(h, 2);                 // la fenêtre principale (le lecteur de musique est une fenêtre fille)
                        GetWindowThreadProcessId(racine != IntPtr.Zero ? racine : h, out uint pid);
                        hors = pid != 0 && pid != NotreProcessus;
                    }
                }
            }
            catch { hors = false; }                                     // dans le doute, le regard reste actif
            if (hors == _regardHors) return;
            _regardHors = hors;
            _dwell.Enabled = _regardVoulu && !_regardHors;
            // Au journal : une fenêtre d'un autre programme passée devant l'application coupe les clics au regard,
            // sans rien montrer à l'écran. Le journal dit laquelle.
            if ((maintenant - _horsJournal).TotalSeconds < 5) return;     // un regard au bord d'une fenêtre : pas une ligne par dixième de seconde
            _horsJournal = maintenant;
            Lib.Log.Write("regard", hors ? "Regard hors de l'application, sur " + FenetreSous(ecran) + " : pas de clic" : "Regard revenu sur l'application");
        }
        private DateTime _horsJournal = DateTime.MinValue;

        private static string FenetreSous(Point ecran)
        {
            try
            {
                if (GazeTargets.IsForbidden(ecran)) return "la zone réservée à l'accompagnant (⚙)";
                var h = WindowFromPoint(new PointEcran { X = (int)Math.Round(ecran.X), Y = (int)Math.Round(ecran.Y) });
                var racine = GetAncestor(h, 2);
                GetWindowThreadProcessId(racine != IntPtr.Zero ? racine : h, out uint pid);
                using (var p = System.Diagnostics.Process.GetProcessById((int)pid)) return "une fenêtre de " + p.ProcessName + (string.IsNullOrEmpty(p.MainWindowTitle) ? "" : " « " + p.MainWindowTitle + " »");
            }
            catch { return "?"; }
        }

        private void ApplyGazeMode()
        {
            if (_dwell == null) return;
            // Le regard est actif si : la case est cochée, le mode admin est
            // désactivé, et aucune fenêtre d'édition (parent) n'est ouverte.
            bool admin = AdminCheck != null && AdminCheck.IsChecked == true;
            AdminMode.Set(admin); // affiche/masque les outils parent partout
            bool yeux = ModeDoigt.IsChecked != true;
            bool enabled = yeux && !admin && !GazeGate.IsPaused;
            if (_regardVoulu != enabled)
                Lib.Log.Write("app", $"Pilotage au regard : {(enabled ? "ACTIF" : "en pause")} (avec les yeux={yeux}, admin={admin}, fenêtreParent={GazeGate.IsPaused})");
            _regardVoulu = enabled;
            _dwell.Enabled = enabled && !_regardHors;
            _dwell.TargetsOnly = GazeGate.IsTargetsOnly; // jeux d'exploration
            if (!yeux) GazeStatus.Text = "👆  Au doigt ou à la souris";
            else if (admin || GazeGate.IsPaused)
                GazeStatus.Text = "⏸  Regard en pause";
        }

        private void FamilyManager_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            new FamilyManagerWindow { Owner = this }.ShowDialog();
        }

        private void OpenContent_Click(object sender, RoutedEventArgs e)
        {
            UserContent.EnsureFolders();
            try { System.Diagnostics.Process.Start("explorer.exe", Lib.Paquet.CheminReel(UserContent.RootDir)); } catch { }
        }

        private void ExportContent_Click(object sender, RoutedEventArgs e)
        {
            GazeGate.Push();
            try
            {
                var dlg = new Microsoft.Win32.SaveFileDialog
                {
                    Title = "Exporter le contenu",
                    Filter = "Archive|*.zip",
                    FileName = "MesPremiersJeux-contenu-" + DateTime.Now.ToString("yyyy-MM-dd") + ".zip",
                };
                if (dlg.ShowDialog(this) != true) return;
                MessageBox.Show(this,
                    UserContent.ExportZip(dlg.FileName)
                        ? "Contenu exporté ! Copie ce fichier sur l'autre PC puis « Importer »."
                        : "Impossible d'exporter le contenu.",
                    "Exporter");
            }
            finally { GazeGate.Pop(); }
        }

        private void ImportContent_Click(object sender, RoutedEventArgs e)
        {
            GazeGate.Push();
            try
            {
                var dlg = new Microsoft.Win32.OpenFileDialog
                {
                    Title = "Importer du contenu",
                    Filter = "Archive|*.zip",
                };
                if (dlg.ShowDialog(this) != true) return;
                MessageBox.Show(this,
                    UserContent.ImportZip(dlg.FileName)
                        ? "Contenu importé ! Livres, coloriages et photos sont à jour."
                        : "Impossible d'importer ce fichier.",
                    "Importer");
            }
            finally { GazeGate.Pop(); }
        }

        private void DwellSlider_Changed(object sender, RoutedPropertyChangedEventArgs<double> e)
        {
            if (_dwell == null) return;
            _dwell.DwellTime = (int)e.NewValue;
            if (DwellValue != null) DwellValue.Text = $"{e.NewValue / 1000.0:0.0} s";
            if (_settings != null) { _settings.DwellTime = (int)e.NewValue; _settings.Save(); }
        }

        private void SmoothSlider_Changed(object sender, RoutedPropertyChangedEventArgs<double> e)
        {
            if (_dwell == null) return;
            double s = e.NewValue / 100.0;
            ApplySmoothing(s);
            if (_settings != null) { _settings.Smoothing = s; _settings.Save(); }
        }

        /// <summary>Le style du pointeur : complet (point rose, halo doré, cercle) ou seulement le cercle qui se remplit.
        /// Le moteur du regard pose et retire ces repères lui-même ; on joue sur leur opacité, qu'il ne touche pas.</summary>
        private string _monde = ""; // le monde affiché (pour une couleur par monde)

        private void ApplyPointerStyle()
        {
            if (_settings == null || GazeDot == null) return;
            bool simple = _settings.PointerSimple;
            GazeDot.Opacity = simple ? 0 : 1;
            try
            {
                // La couleur : celle choisie, ou celle du monde, ou le gros contraste.
                var c = (Color)ColorConverter.ConvertFromString(_settings.PointerColor ?? "#7E3FF2");
                if (_settings.PointerWorldColors)
                {
                    if (_monde == "jouer") c = Color.FromRgb(0xF5, 0x7C, 0x00);
                    else if (_monde == "creer") c = Color.FromRgb(0xE0, 0x3E, 0x6B);
                    else if (_monde == "apprendre") c = Color.FromRgb(0x2E, 0x9E, 0x4F);
                    else if (_monde == "parler") c = Color.FromRgb(0x7E, 0x3F, 0xF2);
                }
                bool contraste = _settings.PointerContrast;
                if (contraste) c = Color.FromRgb(0x11, 0x11, 0x11);
                double e = contraste ? 14 : _settings.PointerThickness == "fin" ? 5 : _settings.PointerThickness == "epais" ? 14 : 9;
                bool disque = _settings.PointerFill == "disque";
                Gaze.DwellController.FillStyle = disque ? "disque" : "arc";
                var trait = new SolidColorBrush(c);
                var fond = new SolidColorBrush(Color.FromArgb(0x44, c.R, c.G, c.B));
                var effet = contraste
                    ? new System.Windows.Media.Effects.DropShadowEffect { Color = Colors.White, BlurRadius = 10, ShadowDepth = 0, Opacity = 1 }
                    : c.R + c.G + c.B > 600 ? new System.Windows.Media.Effects.DropShadowEffect { Color = Colors.Black, BlurRadius = 6, ShadowDepth = 0, Opacity = 0.7 } : null;
                // L'image à la place du cercle.
                ImageSource img = null;
                var nomImage = _settings.PointerImage ?? "";
                if (nomImage.Length > 0) { img = Art.Find(nomImage); if (img == null && nomImage != "curseur") img = Emoji.Find(EmojiDuCurseur(nomImage)); }
                bool image = img != null;

                void Habiller(System.Windows.Shapes.Path arc, System.Windows.Shapes.Ellipse anneau, System.Windows.Shapes.Ellipse centre, Image im)
                {
                    arc.Stroke = trait; arc.StrokeThickness = disque ? Math.Max(3, e * 0.4) : e; arc.Fill = disque ? fond : null; arc.Effect = effet;
                    anneau.Stroke = contraste ? new SolidColorBrush(Color.FromArgb(0x99, 0xFF, 0xFF, 0xFF)) : fond; anneau.StrokeThickness = e;
                    anneau.Opacity = image ? 0 : 1;
                    centre.Opacity = image ? 0 : simple ? 0.5 : 1;
                    im.Source = img; im.Visibility = image ? Visibility.Visible : Visibility.Collapsed;
                }
                Habiller(GazeProgress, GazeRing, GazeCenter, GazeImage);
                if (PreviewArc != null)
                {
                    Habiller(PreviewArc, PreviewRing, PreviewCenter, PreviewImage);
                    double cx = 85, cy = 75, r = 37; double frac = 0.7, ang = frac * 2 * Math.PI;
                    var start = new Point(cx, cy - r); var end = new Point(cx + r * Math.Sin(ang), cy - r * Math.Cos(ang));
                    PreviewArc.Data = disque ? Gaze.DwellController.Camembert(cx, cy, r, start, end, frac) : Gaze.DwellController.Arc(start, end, r, frac);
                    PreviewDot.Opacity = simple ? 0 : 1;
                    PreviewHalo.Opacity = simple ? 0 : 1;
                    if (image) { PreviewImage.RenderTransform = new ScaleTransform(0.9, 0.9) { CenterX = 39, CenterY = 39 }; }
                }
                if (!_settings.PointerHideIdle) GazeIndicator.Opacity = 1;
            }
            catch (Exception ex) { Lib.Log.Write("regard", "Curseur : " + ex.Message); }
            // Le halo doré est le premier enfant de la couche du regard (posé là par le moteur).
            if (GazeLayer.Children.Count > 0 && GazeLayer.Children[0] is Border halo && !ReferenceEquals(halo, GazeIndicator)) halo.Opacity = simple ? 0 : 1;
        }

        private static string EmojiDuCurseur(string nom)
        {
            switch (nom) { case "etoile": return "⭐"; case "coeur": return "❤️"; case "ballon": return "🎈"; case "soleil": return "☀️"; case "fleur": return "🌸"; case "papillon": return "🦋"; case "lune": return "🌙"; default: return "⭐"; }
        }

        /// <summary>L'avancement de la fixation (0 → 1) : l'image grandit, et le curseur caché au repos apparaît.</summary>
        private void SurAvancement(double frac)
        {
            if (_settings == null) return;
            if (_settings.PointerHideIdle) GazeIndicator.Opacity = frac > 0.03 ? 1 : 0;
            if (GazeImage.Visibility == Visibility.Visible)
            {
                double k = 0.55 + 0.45 * frac;
                if (!(GazeImage.RenderTransform is ScaleTransform sc)) { sc = new ScaleTransform(k, k); GazeImage.RenderTransform = sc; }
                sc.ScaleX = sc.ScaleY = k;
            }
        }

        private void PointerStyle_Changed(object sender, System.Windows.Controls.SelectionChangedEventArgs e)
        {
            if (_settings == null || PointerColorCombo == null || PointerThickCombo == null || PointerFillCombo == null || PointerImageCombo == null || _remplissage) return;
            if (PointerColorCombo.SelectedItem is ComboBoxItem c) _settings.PointerColor = (string)c.Tag;
            if (PointerThickCombo.SelectedItem is ComboBoxItem t) _settings.PointerThickness = (string)t.Tag;
            if (PointerFillCombo.SelectedItem is ComboBoxItem f) _settings.PointerFill = (string)f.Tag;
            if (PointerImageCombo.SelectedItem is ComboBoxItem i) _settings.PointerImage = (string)i.Tag;
            _settings.Save();
            ApplyPointerStyle();
        }

        private void PointerSimple_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || PointerSimpleCheck == null || PointerHideIdleCheck == null) return;
            _settings.PointerSimple = PointerSimpleCheck.IsChecked == true;
            _settings.PointerHideIdle = PointerHideIdleCheck.IsChecked == true;
            _settings.PointerSound = PointerSoundCheck.IsChecked == true;
            _settings.PointerContrast = PointerContrastCheck.IsChecked == true;
            _settings.PointerWorldColors = PointerWorldColorsCheck.IsChecked == true;
            _settings.Save();
            ApplyPointerStyle();
            if (_settings.PointerSound) SoundFx.GazeClick();
        }

        private void CircleSlider_Changed(object sender, RoutedPropertyChangedEventArgs<double> e)
        {
            if (_dwell == null) return;
            _dwell.SetIndicatorSize(e.NewValue);
            if (_settings != null) { _settings.CircleSize = e.NewValue; _settings.Save(); }
        }

        private void Voice_Changed(object sender, System.Windows.Controls.SelectionChangedEventArgs e)
        {
            if (_settings == null || VoiceCombo.SelectedItem == null) return;
            Speech.VoiceName = VoiceCombo.SelectedItem.ToString();
            _settings.VoiceName = Speech.VoiceName;
            _settings.Save();
        }

        private void Pitch_Changed(object sender, RoutedPropertyChangedEventArgs<double> e)
        {
            if (_settings == null) return;
            Speech.Pitch = e.NewValue;
            _settings.VoicePitch = e.NewValue;
            _settings.Save();
        }

        private void Engine_Changed(object sender, System.Windows.Controls.SelectionChangedEventArgs e)
        {
            if (_settings == null || !(EngineCombo.SelectedItem is ComboBoxItem it)) return;
            Speech.Engine = (string)it.Tag ?? "auto";
            _settings.VoiceEngine = Speech.Engine;
            _settings.Save();
            Speech.Stop();
            RefreshEngineStatus();
            Lib.Log.Write("voix", "Moteur choisi : " + Speech.Engine + " → " + Speech.EngineInUse);
        }

        private void PiperVoice_Changed(object sender, System.Windows.Controls.SelectionChangedEventArgs e)
        {
            if (_settings == null || !(PiperVoiceCombo.SelectedItem is ComboBoxItem it)) return;
            var id = (string)it.Tag ?? "siwis";
            if (id == PiperTts.Voice) return;
            Speech.Stop();
            PiperTts.Voice = id;
            _settings.PiperVoice = id;
            _settings.Save();
            RefreshEngineStatus();
            Lib.Log.Write("voix", "Voix hors ligne choisie : " + id);
            if (Speech.UsePiper) Speech.Say("Bonjour ! C'est moi, " + id + ". On joue ensemble ?");
        }

        private void RefreshEngineStatus()
        {
            if (EngineStatus == null) return;
            string used = Speech.EngineInUse == "azure" ? "la voix naturelle Azure (en ligne)"
                        : Speech.EngineInUse == "piper" ? "la voix naturelle hors ligne (" + PiperTts.VoiceLabel + ")"
                        : "la voix Windows";
            EngineStatus.Text = "En ce moment : " + used + "." +
                (PiperTts.Available ? "" : " La voix naturelle hors ligne n'est pas livrée dans cette version.");
        }

        private void VoiceTest_Click(object sender, RoutedEventArgs e)
        {
            Speech.Say("Bonjour ! On joue ensemble ?");
        }

        /// <summary>Le test qui tranche : demande un jeton à Azure avec la clé et la région saisies. 200 = bonne clé ; 401 = clé ou région fausse.</summary>
        private void Claude_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || ClaudeKeyBox == null || _remplissage) return;
            var cle = ClaudeKeyBox.Text.Trim();
            if (cle == (_settings.ClaudeKey ?? "")) return;
            _settings.ClaudeKey = cle;
            _settings.Save();
            ClaudeTestText.Text = cle.Length == 0 ? "Pas de clé : l'IA se sert des questions offertes par Eyzi." : "";
            EnvoyerReglagesBientot();
        }

        private async void ClaudeTest_Click(object sender, RoutedEventArgs e)
        {
            Claude_Changed(sender, e);
            var cle = (_settings?.ClaudeKey ?? "").Trim();
            if (cle.Length == 0) { ClaudeTestText.Text = "Pas de clé : l'IA se sert des questions offertes par Eyzi."; return; }
            ClaudeTestText.Text = "Essai en cours…";
            var refus = await Suggest.EssayerCle(_settings, cle);
            ClaudeTestText.Text = refus.Length == 0
                ? "✅ La clé est bonne. L'IA s'en sert maintenant. (Si le compte n'a plus de crédit, la prochaine question le dira.)"
                : "❌ " + refus;
        }

        private async void AzureTest_Click(object sender, RoutedEventArgs e)
        {
            Azure_Changed(sender, e);
            var key = (_settings?.AzureKey ?? "").Trim(); var region = string.IsNullOrWhiteSpace(_settings?.AzureRegion) ? "francecentral" : _settings.AzureRegion.Trim();
            if (key.Length == 0)
            {
                // Sans clé de la famille : l'accès prêté par Eyzi, si l'éditeur l'a ouvert pour cette licence.
                AzureTestText.Text = "Pas de clé saisie : on demande l'accès Azure prêté par Eyzi…";
                var jeton = await AzureAcces.Jeton(forcer: true);
                AzureTestText.Text = jeton != null
                    ? "✅ Pas de clé saisie, mais Eyzi prête son accès Azure à cette licence (région « " + AzureAcces.Region + " ») : la voix naturelle et l'écoute peuvent marcher."
                    : "Pas de clé saisie." + (AzureAcces.Message.Length > 0 ? " " + AzureAcces.Message : "");
                if (jeton != null && Licence.HasModule(_settings, "parler")) Listening.Start(_settings);
                return;
            }
            AzureTestText.Text = "Test en cours avec la région « " + region + " »…";
            try
            {
                using (var http = new System.Net.Http.HttpClient { Timeout = TimeSpan.FromSeconds(10) })
                using (var req = new System.Net.Http.HttpRequestMessage(System.Net.Http.HttpMethod.Post, "https://" + region + ".api.cognitive.microsoft.com/sts/v1.0/issueToken"))
                {
                    req.Headers.Add("Ocp-Apim-Subscription-Key", key);
                    req.Content = new System.Net.Http.ByteArrayContent(new byte[0]);
                    using (var res = await http.SendAsync(req))
                    {
                        int code = (int)res.StatusCode;
                        if (res.IsSuccessStatusCode) { AzureTestText.Text = "✅ La clé est bonne pour la région « " + region + " » (" + key.Length + " caractères). La voix et l'écoute peuvent marcher."; Listening.Start(_settings); }
                        else if (code == 401) AzureTestText.Text = "❌ Refusée (401) : la clé ne correspond pas à cette région, ou elle est fausse. Clé saisie : " + key.Length + " caractères" + (key.Length != 32 ? " (il en faut 32)" : "") + ". Ouvrez la ressource dans portal.azure.com → Clés et point de terminaison, copiez CLÉ 1, et vérifiez la région écrite dessous.";
                        else if (code == 403) AzureTestText.Text = "❌ Interdit (403) : la ressource est désactivée ou son quota gratuit est épuisé pour ce mois.";
                        else AzureTestText.Text = "❌ Réponse " + code + " de Azure.";
                    }
                }
            }
            catch (Exception ex) { AzureTestText.Text = "❌ Impossible de joindre Azure (" + ex.GetBaseException().Message + ") : la région « " + region + " » est-elle bien écrite (francecentral) ? La tablette a-t-elle Internet ?"; }
        }

        // ------------------------------------------------------------------
        //  Synchronisation entre tablettes (dossier partagé type OneDrive)
        // ------------------------------------------------------------------
        private void RefreshContentDirInfo()
        {
            try
            {
                var dir = Lib.Art.Dir;
                int n = System.IO.Directory.Exists(dir)
                    ? System.IO.Directory.GetFiles(dir, "*.png").Length +
                      System.IO.Directory.GetFiles(dir, "*.jpg").Length
                    : 0;
                var builtIn = System.IO.Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Images");
                int nb = System.IO.Directory.Exists(builtIn)
                    ? System.IO.Directory.GetFiles(builtIn, "*.png").Length
                    : 0;
                ContentDirInfo.Text = "📂 Contenu lu ici : " + UserContent.RootDir +
                                      "\n🖼 Images du parent : " + n +
                                      " · embarquées avec l'appli : " + nb;
            }
            catch { ContentDirInfo.Text = ""; }
        }

        private void RecordVoices_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            new VoiceRecorderWindow { Owner = this }.ShowDialog();
        }

        private void Bilan_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            new BilanWindow { Owner = this }.ShowDialog();
        }

        private void Supabase_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || SupabaseUrlBox == null) return;
            _settings.SupabaseUrl = SupabaseUrlBox.Text.Trim();
            _settings.SupabaseKey = SupabaseKeyBox.Text.Trim();
            _settings.Save();
            CloudSync.Url = _settings.SupabaseUrl;
            CloudSync.Key = _settings.SupabaseKey;
            Cloud.Url = string.IsNullOrWhiteSpace(_settings.SupabaseUrl) ? Cloud.DefaultUrl : _settings.SupabaseUrl;
            Cloud.AnonKey = string.IsNullOrWhiteSpace(_settings.SupabaseKey) ? Cloud.DefaultAnonKey : _settings.SupabaseKey;
        }

        private async void CloudUp_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            if (!FamilyCloud.Available(_settings))
            {
                MessageBox.Show(this, "Le nuage de la famille n'est pas prêt. " + TexteManque(), "Nuage");
                return;
            }
            CloudUpBtn.IsEnabled = CloudDownBtn.IsEnabled = false;
            var err = await FamilyCloud.UploadAsync(_settings, force: true, status: t => ShowParentNotice("☁️ " + t));
            CloudUpBtn.IsEnabled = CloudDownBtn.IsEnabled = true;
            RefreshCloudStatus();
            MessageBox.Show(this, err == null ? "Contenu envoyé dans le nuage de la famille !" : "Envoi impossible : " + err, "Nuage");
        }

        private async void CloudDown_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            if (!FamilyCloud.Available(_settings))
            {
                MessageBox.Show(this, "Le nuage de la famille n'est pas prêt. " + TexteManque(), "Nuage");
                return;
            }
            CloudUpBtn.IsEnabled = CloudDownBtn.IsEnabled = false;
            var err = await FamilyCloud.DownloadAsync(_settings, force: true, status: t => ShowParentNotice("☁️ " + t));
            CloudUpBtn.IsEnabled = CloudDownBtn.IsEnabled = true;
            RefreshCloudStatus();
            RefreshContentDirInfo();
            if (err == null && FamilyCloud.ReglagesRecus) ReglagesPartagesRecus();
            MessageBox.Show(this, err == null ? "Contenu récupéré ! (" + FamilyCloud.Status + ")" + (FamilyCloud.ReglagesRecus ? "\nLes réglages de la famille (clé Azure, écoute, profil, télé) ont été appliqués." : "") : "Récupération impossible : " + err, "Nuage");
        }

        private void RefreshCloudStatus()
        {
            try
            {
                CloudStatusText.Text = !Cloud.Configured ? "Serveur non configuré."
                    : !FamilyCloud.Available(_settings) ? "Nuage famille : pas prêt (licence en ligne + mot de passe famille)."
                    : "Nuage famille : prêt" + (string.IsNullOrEmpty(FamilyCloud.Status) ? "" : " · " + FamilyCloud.Status) +
                      (string.IsNullOrEmpty(_settings.CloudLastSync) ? "" : " · dernière synchro " + _settings.CloudLastSync.Split('T')[0]);
            }
            catch { }
        }

        // ------------------------------------------------------------------
        //  📖 Le cahier de vie : la boîte aux lettres du téléphone, et sa page d'administration
        // ------------------------------------------------------------------
        private VieView _vie;
        private System.Windows.Threading.DispatcherTimer _vieReleve;

        /// <summary>Relève la boîte une première fois après la synchro du démarrage, puis toutes les deux minutes.</summary>
        private async void DemarrerLivreDeVie()
        {
            _vieReleve = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMinutes(2) };
            _vieReleve.Tick += async (s, e) => await ReleverLivreDeVie();
            _vieReleve.Start();
            try { await System.Threading.Tasks.Task.Delay(9000); await ReleverLivreDeVie(); }
            catch (Exception ex) { Lib.Log.Write("vie", "Première relève : " + ex.Message); }
        }

        private async System.Threading.Tasks.Task ReleverLivreDeVie()
        {
            if (_settings == null || !FamilyCloud.Available(_settings)) return;
            Appels.Relire(); // quelqu'un a pu être ajouté sur une autre tablette
            try
            {
                var avant = Appels.Liste().Select(p => p.Id).ToList();
                if (await Appels.ReleverAsync(_settings) > 0)
                {
                    if (_settings.RecevoirAppels && Licence.HasModule(_settings, "parler")) ConnecterAppels();
                    var neufs = Appels.Liste().Where(p => !avant.Contains(p.Id)).Select(p => p.Nom).ToList();
                    if (neufs.Count > 0) ShowParentNotice("👵 " + string.Join(", ", neufs) + (neufs.Count > 1 ? " sont maintenant dans les appels vidéo." : " est maintenant dans les appels vidéo."));
                }
            }
            catch (Exception ex) { Lib.Log.Write("appel", "Nuage : " + ex.Message); }
            await ProfilWeb.EnvoyerAsync(_settings); // la version web suit ce qui change ici
            int n = await LivreDeVie.ReleverAsync(_settings);
            if (n > 0 || LivreDeVie.Retires)
            {
                _accueil?.MontrerVie();
                _vie?.Recharger();
            }
            if (await Passeport.ReleverAsync(_settings))
            {
                _accueil?.MontrerVie();
                _vie?.Recharger();
                ShowParentNotice("🪪 Son passeport est à jour, dans « Ma vie ».");
            }
            if (n > 0)
            {
                ShowParentNotice("📖 " + (n > 1 ? n + " nouveaux souvenirs" : "Un nouveau souvenir") + " dans « Ma vie ».");
            }
            if (AdminHost.Visibility == Visibility.Visible && PageVie.Visibility == Visibility.Visible) RefreshVieAdmin();
        }

        private void RefreshVieAdmin()
        {
            try
            {
                _remplissage = true;
                VieFilleRadio.IsChecked = !_settings.ChildGarcon;
                VieGarconRadio.IsChecked = _settings.ChildGarcon;
                _remplissage = false;
                bool ok = LivreDeVie.PeutRelier(_settings);
                VieQrBtn.IsEnabled = ok;
                VieIciBtn.Visibility = VieCopierBtn.Visibility = ok ? Visibility.Visible : Visibility.Collapsed;
                VieQrBtn.Visibility = ok ? Visibility.Visible : Visibility.Collapsed; // un bouton gris n'explique rien : on montre celui qui débloque
                var manque = FamilyCloud.Manque(_settings);
                VieManqueBtn.Visibility = manque == "motdepasse" || manque == "licence" || manque == "maitre" ? Visibility.Visible : Visibility.Collapsed;
                VieManqueBtn.Content = manque == "motdepasse" ? "🔐  Créer le mot de passe famille" : "🔑  Entrer le numéro de licence";
                VieRelierInfo.Text = ok
                    ? "Le même QR code que dans « Parler & IA » : si ce téléphone est déjà relié, il n'y a rien à refaire. Sinon, scanne-le une fois avec le téléphone d'un parent. Ensuite, « Cahier de vie », « Choisir des photos » (ou, sur Android, « Partager → Cahier de vie »), une phrase si tu veux, et Envoyer."
                    : TexteManque();
                VieStatusText.Text = string.IsNullOrEmpty(LivreDeVie.Statut) ? (ok ? "Boîte pas encore relevée." : "") : "Boîte : " + LivreDeVie.Statut;
                VieListe.Children.Clear();
                var tous = LivreDeVie.Tous();
                if (tous.Count == 0) VieListe.Children.Add(new TextBlock { Text = "Aucun souvenir pour l'instant.", FontSize = 14, Foreground = new SolidColorBrush(Color.FromRgb(0x55, 0x65, 0x7F)) });
                foreach (var sv in tous)
                {
                    var souvenir = sv;
                    var ligne = new DockPanel { Margin = new Thickness(0, 0, 0, 6) };
                    var suppr = new Button { Content = "🗑  Supprimer", Padding = new Thickness(12, 4, 12, 4), Margin = new Thickness(8, 0, 0, 0) };
                    suppr.Click += (s, e) =>
                    {
                        if (MessageBox.Show(this, "Supprimer le souvenir « " + souvenir.Titre + " » ?\n\nIl disparaîtra de cette tablette et des autres tablettes de la famille.", "Cahier de vie", MessageBoxButton.YesNo) != MessageBoxResult.Yes) return;
                        LivreDeVie.Supprimer(souvenir);
                        _accueil?.MontrerVie();
                        RefreshVieAdmin();
                        _ = ReleverLivreDeVie(); // la suppression part tout de suite vers les autres tablettes
                    };
                    DockPanel.SetDock(suppr, Dock.Right);
                    ligne.Children.Add(suppr);
                    ligne.Children.Add(new TextBlock
                    {
                        Text = souvenir.Emoji + "  " + souvenir.Titre + "  ·  " + souvenir.Date.ToString("dddd d MMMM", new System.Globalization.CultureInfo("fr-FR")) + "  ·  " + souvenir.Pages.Count + " page" + (souvenir.Pages.Count > 1 ? "s" : "") + (souvenir.Lu ? "" : "  · nouveau"),
                        FontSize = 15, VerticalAlignment = VerticalAlignment.Center, TextTrimming = TextTrimming.CharacterEllipsis,
                    });
                    VieListe.Children.Add(ligne);
                }
            }
            catch (Exception ex) { _remplissage = false; Lib.Log.Write("vie", "Page d'administration : " + ex.Message); }
        }

        /// <summary>Ce qui manque pour le nuage et le cahier de vie, dit simplement.</summary>
        private string TexteManque()
        {
            switch (FamilyCloud.Manque(_settings))
            {
                case "motdepasse": return "Il manque le mot de passe famille : il se crée dans « Licence & nuage ». Ensuite, le QR code du téléphone apparaît dans « Cahier de vie ».";
                case "licence": return "Il faut d'abord un numéro de licence activé (gratuit, sur eyzi.fr) : l'essai garde tout sur la tablette.";
                case "maitre": return "Cette tablette a une licence de développement, qui n'a pas de nuage : il faut un numéro de licence de famille (EYZ-…).";
                case "reseau": return "La licence n'est pas encore reliée au nuage : connecte la tablette à Internet, puis « Licence & nuage » → « Changer la licence… » → « Activer ».";
                case "serveur": return "Le serveur n'est pas configuré dans cette version.";
                default: return "";
            }
        }

        private void VieManque_Click(object sender, RoutedEventArgs e)
        {
            if (FamilyCloud.Manque(_settings) != "motdepasse") { Licence_Click(sender, e); return; }
            ShowAdminPage("nuage");
            // Une fois la page affichée : le champ est sous les yeux, prêt à être rempli.
            Dispatcher.BeginInvoke(new Action(() => { MdpCarte.BringIntoView(); MdpBox.Focus(); }), System.Windows.Threading.DispatcherPriority.Loaded);
        }

        // 🔐 Le mot de passe famille (page « Licence & nuage »)
        private void RefreshMotDePasse()
        {
            var manque = FamilyCloud.Manque(_settings);
            bool possible = manque == "" || manque == "motdepasse";
            CacherMotDePasse();
            MdpBox.Password = _settings?.FamilyPassphrase ?? "";
            MdpZone.Visibility = possible ? Visibility.Visible : Visibility.Collapsed;
            MdpInfo.Text = !possible ? TexteManque()
                : manque == "" ? "Il est enregistré sur cette tablette. Il protège les photos et les voix de la famille, et relie le téléphone au cahier de vie."
                : "Pas encore de mot de passe. Invente-le ici : il protège les photos et les voix de la famille, et il est nécessaire pour le cahier de vie. Si une autre tablette de la famille en a déjà un, tape le même.";
            MdpStatut.Text = "";
        }

        private void MdpVoir_Click(object sender, RoutedEventArgs e)
        {
            if (MdpClair.Visibility == Visibility.Visible) { CacherMotDePasse(); return; }
            MdpClair.Text = MdpBox.Password;
            MdpClair.Visibility = Visibility.Visible;
            MdpBox.Visibility = Visibility.Collapsed;
            MdpVoirBtn.Content = "🙈  Cacher";
        }

        private void CacherMotDePasse()
        {
            if (MdpClair == null || MdpClair.Visibility != Visibility.Visible) return;
            MdpBox.Password = MdpClair.Text;
            MdpClair.Text = "";
            MdpClair.Visibility = Visibility.Collapsed;
            MdpBox.Visibility = Visibility.Visible;
            MdpVoirBtn.Content = "👁  Voir";
        }

        private async void Mdp_Click(object sender, RoutedEventArgs e)
        {
            if (_settings == null) return;
            // Les réglages sont relus sans les espaces du début et de la fin : on les enlève dès maintenant.
            var mdp = ((MdpClair.Visibility == Visibility.Visible ? MdpClair.Text : MdpBox.Password) ?? "").Trim();
            var ancien = _settings.FamilyPassphrase ?? "";
            if (mdp.Length < 6) { MdpStatut.Text = "⚠ Il faut au moins 6 caractères."; return; }
            if (mdp == ancien) { MdpStatut.Text = "✅ C'est déjà celui de cette tablette."; return; }
            MdpEnregistrerBtn.IsEnabled = false;
            MdpStatut.Text = "Vérification…";
            try
            {
                var err = await FamilyCloud.VerifierMotDePasseAsync(_settings, mdp);
                if (err != null) { MdpStatut.Text = "⚠ Pas enregistré : " + err; return; }
                _settings.FamilyPassphrase = mdp;
                _settings.CloudLastSync = ""; _settings.CloudLastFingerprint = "";
                _settings.Save();
                RefreshMotDePasse();
                RefreshCloudStatus();
                MdpStatut.Text = ancien.Length == 0
                    ? "✅ Enregistré. Note-le bien. Le QR code du téléphone est maintenant dans « Cahier de vie »."
                    : "✅ Changé. Mets le même sur tes autres tablettes, et rescanne le QR code avec le téléphone.";
                Lib.Log.Write("nuage", "Mot de passe famille " + (ancien.Length == 0 ? "créé" : "changé") + " depuis l'administration");
                CloudSyncAtStartup(); // ce que les autres tablettes ont déjà mis dans le nuage arrive tout de suite
            }
            catch (Exception ex) { MdpStatut.Text = "⚠ Pas enregistré : " + ex.Message; }
            finally { MdpEnregistrerBtn.IsEnabled = true; }
        }

        private void VieQr_Click(object sender, RoutedEventArgs e)
        {
            if (VieQrCadre.Visibility == Visibility.Visible) { CacherQrVie(); return; }
            if (!LivreDeVie.PeutRelier(_settings)) { RefreshVieAdmin(); return; }
            try
            {
                VieQrImage.Source = LivreDeVie.QrImage(LivreDeVie.LienFamille(_settings));
                VieQrCadre.Visibility = Visibility.Visible;
                VieQrBtn.Content = "🙈  Cacher le QR code";
                Lib.Log.Write("vie", "QR code de liaison affiché");
            }
            catch (Exception ex) { MessageBox.Show(this, "QR code impossible : " + ex.Message, "Cahier de vie"); }
        }

        // 📹 Les appels vidéo
        private AppelView _appel;

        private void DemarrerAppels()
        {
            Appels.CarnetChange += () => { RefreshAppelBtn(); _coin?.Rafraichir(); if (AdminHost.Visibility == Visibility.Visible) RefreshProches(); _ = ProfilWeb.EnvoyerAsync(_settings); };
            CommBoard.AppelerDemande += OuvrirAppel;
            CommBoard.PresenterDemande += OuvrirPasseport;
            PasseportView.PeutAppeler = () => Licence.HasModule(_settings, "parler");
            PasseportView.AppelerDemande += p => OuvrirAppel(p);
            // 📷 Les visages des proches : tout de suite quand l'un d'eux met sa photo, sinon au démarrage puis deux fois par heure.
            Appels.VisageArrive += () => Dispatcher.BeginInvoke(new Action(() => _ = ReleverVisages()));
            Visages.Change += () => _coin?.Rafraichir();
            _visages = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(15) };
            _visages.Tick += (s, e) => { _visages.Interval = TimeSpan.FromMinutes(30); _ = ReleverVisages(); };
            _visages.Start();
            RefreshAppelBtn();
            // La ligne ne s'ouvre que s'il y a quelqu'un à attendre : sans proche, rien ne tourne.
            if (_settings.RecevoirAppels && Appels.Liste().Count > 0 && Licence.HasModule(_settings, "parler")) ConnecterAppels();
        }

        private System.Windows.Threading.DispatcherTimer _visages;
        private async System.Threading.Tasks.Task ReleverVisages()
        {
            var noms = await Visages.ReleverAsync();
            if (noms.Count > 0) ShowParentNotice("📷 " + (noms.Count > 1 ? "Nouvelles photos dans les appels : " : "Nouvelle photo dans les appels : ") + string.Join(", ", noms.Distinct()) + ".");
        }

        private void RefreshAppelBtn() { if (AppelBtn != null) AppelBtn.Visibility = Appels.Liste().Count > 0 && Licence.HasModule(_settings, "parler") ? Visibility.Visible : Visibility.Collapsed; }

        private void ConnecterAppels()
        {
            if (_appel == null)
            {
                _appel = new AppelView();
                _appel.DevantRequested += MontrerAppel;
                _appel.CloseRequested += FermerAppel;
                AppelHost.Children.Add(_appel);
                AppelHost.Visibility = Visibility.Hidden;     // cachée, mais vivante : la tablette peut sonner
            }
            _appel.Connecter(_settings);
        }

        /// <summary>🪪 « Me présenter » : le tableau se referme, le passeport s'ouvre.</summary>
        private void OuvrirPasseport()
        {
            if (AdminHost.Visibility == Visibility.Visible || Passeport.Vide) return;
            if (_comm.Visibility == Visibility.Visible) CloseComm();
            Select("vie");
            _vie.OuvrirPasseport();
        }

        private void OuvrirAppel() => OuvrirAppel(null);
        private void OuvrirAppel(Appels.Proche qui)
        {
            if (AdminHost.Visibility == Visibility.Visible) return;
            ConnecterAppels();
            MontrerAppel();
            if (qui == null) _appel.Ouvrir(_settings); else _appel.Appeler(_settings, qui);
        }

        /// <summary>L'écran des appels passe devant : l'activité du dessous se tait et attend, comme sous l'écoute.</summary>
        private void MontrerAppel()
        {
            SortirDuRepos();
            FermerEcoute();
            if (AdminHost.Visibility == Visibility.Visible) CloseAdmin();
            _coin?.Fermer();
            Speech.Stop();
            Speech.Hold = true; SoundFx.Hold = true; Games.GameControl.Paused = true;
            AppelHost.Visibility = Visibility.Visible;
            GazeTargets.ModalRoot = AppelHost;
            Listening.Stop();                // le micro est à l'appel, et le proche ne doit pas réveiller « Dis Eyzi »
            Usage.Screen("appel");
        }

        private void FermerAppel()
        {
            AppelHost.Visibility = Visibility.Hidden;
            if (ReferenceEquals(GazeTargets.ModalRoot, AppelHost)) GazeTargets.ModalRoot = _comm.Visibility == Visibility.Visible ? _comm : null;
            if (_comm.Visibility != Visibility.Visible) { Speech.Hold = false; SoundFx.Hold = false; Games.GameControl.Paused = false; } // (le tableau posé sur un jeu, pas le monde « Parler »)
            if (Licence.HasModule(_settings, "parler")) Listening.Start(_settings);
        }

        private void Appel_Click(object sender, RoutedEventArgs e) => OuvrirAppel();

        private void RefreshProches()
        {
            RecevoirAppelsCheck.IsChecked = _settings.RecevoirAppels;
            ProchesListe.Children.Clear();
            foreach (var p in Appels.Liste())
            {
                var qui = p;
                var l = new WrapPanel { Margin = new Thickness(0, 4, 0, 0) };
                l.Children.Add(new TextBlock { Text = p.Nom, FontSize = 17, FontWeight = FontWeights.Bold, MinWidth = 130, VerticalAlignment = VerticalAlignment.Center, Foreground = new SolidColorBrush(Color.FromRgb(0x0B, 0x1A, 0x33)) });
                Button B(string t, Action a) { var b = new Button { Content = t, Style = (Style)ProchesListe.FindResource("AdminBtn"), Margin = new Thickness(0, 0, 8, 0) }; b.Click += (s, e) => a(); l.Children.Add(b); return b; }
                B("📷  Son QR code", () =>
                {
                    ProcheQrImage.Source = LivreDeVie.QrImage(Appels.Lien(qui, _settings)); ProcheQrCadre.Visibility = Visibility.Visible;
                    ProcheInfo.Text = "Le lien de " + qui.Nom + " : scannez-le avec votre téléphone, puis partagez la page avec " + qui.Nom + ".";
                });
                B("💬  L'envoyer par message", () =>
                {
                    ProcheQrImage.Source = LivreDeVie.QrImage(Appels.LienMessage(qui, _settings)); ProcheQrCadre.Visibility = Visibility.Visible;
                    ProcheInfo.Text = "Scannez ce QR code avec VOTRE téléphone : le message pour " + qui.Nom + " s'ouvre, déjà écrit. Il reste à choisir SMS ou WhatsApp, puis à l'envoyer.";
                });
                B("✉️  L'envoyer par e-mail", () => OuvrirLien("mailto:?subject=" + Uri.EscapeDataString("Pour s'appeler en vidéo") + "&body=" + Uri.EscapeDataString("Voici le lien pour s'appeler en vidéo. Ouvrez-le sur votre téléphone, puis touchez Appeler. Gardez-le, il marchera à chaque fois.\n\n" + Appels.Lien(qui, _settings) + "\n\nCe lien est personnel, ne le donnez à personne."), "Appels vidéo"));
                B("📋  Copier le lien", () => CopierLien(Appels.Lien(qui, _settings), ProcheInfo, "Le lien de " + qui.Nom + " est copié : collez-le dans un message.", secret: false));
                B("✕  Retirer", () => { if (MessageBox.Show(this, "Retirer " + qui.Nom + " ? Son lien ne marchera plus.", "Appels vidéo", MessageBoxButton.YesNo) == MessageBoxResult.Yes) { Appels.Retirer(qui.Id, _settings); ProcheInfo.Text = ""; } });
                ProchesListe.Children.Add(l);
            }
            Emoji.FixTree(ProchesListe);
        }

        private void ProcheAjouter_Click(object sender, RoutedEventArgs e)
        {
            var p = Appels.Ajouter(ProcheNomBox.Text);
            if (p == null) { ProcheInfo.Text = "Écrivez d'abord son nom."; return; }
            ProcheNomBox.Text = "";
            RefreshProches();
            if (_settings.RecevoirAppels) ConnecterAppels();
            ProcheInfo.Text = p.Nom + " est dans la liste. Envoyez-lui maintenant son lien, par message ou par e-mail.";
        }

        private void RecevoirAppels_Changed(object sender, RoutedEventArgs e)
        {
            _settings.RecevoirAppels = RecevoirAppelsCheck.IsChecked == true;
            _settings.Save();
            if (_settings.RecevoirAppels && Appels.Liste().Count > 0) ConnecterAppels();
            else if (!_settings.RecevoirAppels) ProcheInfo.Text = "La tablette ne sonnera plus à partir du prochain démarrage. L'enfant peut toujours appeler.";
        }

        // 🧸 Le doudou connecté : l'écoute, la carte de la page Maison, et ce que la tablette en dit
        private System.Windows.Threading.DispatcherTimer _doudouVue;
        private DateTime _doudouDit = DateTime.MinValue;
        private bool _doudouCherche;

        private void DemarrerDoudou()
        {
            Doudou3D.Change += () => Dispatcher.BeginInvoke(new Action(() => _accueil?.Doudou()));
            Doudou3D.Panne += () => Dispatcher.BeginInvoke(new Action(() => _accueil?.Doudou()));
            Lib.Capteurs.Doudou.Arrive += g =>
            {
                if (g != Lib.Capteurs.Geste.Calme) Lib.Repos.Activite();      // quelqu'un joue avec : l'écran ne s'endort pas
                // la secouer depuis l'accueil, c'est l'appeler : sa page s'ouvre
                if (g == Lib.Capteurs.Geste.Secoue && _settings.DoudouOuvre && AdminHost.Visibility != Visibility.Visible && EcouteHost.Visibility != Visibility.Visible && AppelHost.Visibility != Visibility.Visible && !CommBoard.IsOpen && _views["accueil"].Visibility == Visibility.Visible) { SortirDuRepos(); Select("doudou"); }
                if (!_settings.DoudouParle || Speech.IsBusy || AdminHost.Visibility == Visibility.Visible || (DateTime.Now - _doudouDit).TotalSeconds < 20) return;
                string nom = string.IsNullOrWhiteSpace(_settings.DoudouNom) ? "Doudou" : _settings.DoudouNom.Trim();
                string dit = g == Lib.Capteurs.Geste.Tombe ? "Oh ! " + nom + " est tombé !" : g == Lib.Capteurs.Geste.Secoue ? "Hihi ! " + nom + " danse !" : null;
                if (dit == null) return;
                _doudouDit = DateTime.Now;
                Speech.Say(dit);
            };
            if (!string.IsNullOrEmpty(_settings.DoudouAdresse)) Lib.Capteurs.Doudou.Demarrer(_settings.DoudouAdresse);
        }

        /// <summary>La carte se met à jour pendant qu'on la regarde, et seulement là.</summary>
        private void SuivreDoudou(bool visible)
        {
            _doudouVue?.Stop();
            if (!visible) { _doudouCherche = false; if (string.IsNullOrEmpty(_settings.DoudouAdresse)) Lib.Capteurs.Doudou.Arreter(); return; }
            DoudouNomBox.Text = _settings.DoudouNom;
            DoudouParleCheck.IsChecked = _settings.DoudouParle;
            DoudouOuvreCheck.IsChecked = _settings.DoudouOuvre;
            RefreshDoudou3D();
            if (_doudouVue == null) { _doudouVue = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromMilliseconds(400) }; _doudouVue.Tick += (s, e) => { if (AdminHost.Visibility != Visibility.Visible) SuivreDoudou(false); else RefreshDoudou(); }; }
            _doudouVue.Start();
            RefreshDoudou();
        }

        private string _doudouListe = "";
        private void RefreshDoudou()
        {
            bool choisi = !string.IsNullOrEmpty(_settings.DoudouAdresse);
            bool sansBluetooth = Lib.Capteurs.Doudou.Etat == "bluetooth";
            DoudouReglages.Visibility = choisi ? Visibility.Visible : Visibility.Collapsed;
            DoudouChercher.Visibility = choisi || (_doudouCherche && !sansBluetooth) ? Visibility.Collapsed : Visibility.Visible;
            DoudouForce.Visibility = choisi ? Visibility.Visible : Visibility.Collapsed;
            if (sansBluetooth) DoudouEtat.Text = "Le Bluetooth de la tablette est éteint, ou elle n'en a pas.";
            else if (choisi)
            {
                var v = Lib.Capteurs.Doudou.Celui(_settings.DoudouAdresse);
                DoudouForce.Value = Lib.Capteurs.Doudou.Force;
                if (v == null || (DateTime.Now - v.Quand).TotalSeconds > 90) DoudouEtat.Text = "Capteur choisi, mais pas entendu. Il est peut-être loin, ou il ne parle que quand il bouge.";
                else
                {
                    var g = Lib.Capteurs.Doudou.DernierGeste;
                    bool recent = (DateTime.Now - Lib.Capteurs.Doudou.DernierGesteA).TotalSeconds < 6;
                    DoudouEtat.Text = (recent && g == Lib.Capteurs.Geste.Tombe ? "💥 Il est tombé" : recent && g == Lib.Capteurs.Geste.Secoue ? "🎉 On le secoue" : Lib.Capteurs.Doudou.EnMouvement ? "👋 Il bouge" : "😴 Il se repose")
                        + (v.Derniere.PileMv.HasValue ? "   ·   pile " + (v.Derniere.PileMv.Value / 1000.0).ToString("0.0") + " V" : "") + "   ·   signal " + v.Force + " dBm";
                }
            }
            else DoudouEtat.Text = _doudouCherche ? "J'écoute… Approchez le capteur de la tablette et bougez-le." : "Aucun capteur choisi.";

            var l = !choisi && _doudouCherche ? Lib.Capteurs.Doudou.Entendus() : new System.Collections.Generic.List<Lib.Capteurs.Doudou.Vu>();
            string empreinte = string.Join(",", l.Select(x => x.Adresse));
            if (empreinte == _doudouListe) return;
            _doudouListe = empreinte;
            DoudouListe.Children.Clear();
            foreach (var x in l)
            {
                var b = new Button { Content = "🧸  Choisir le capteur " + x.Adresse.Substring(6) + (x.Force > -60 ? " (tout près)" : ""), Style = (Style)DoudouListe.FindResource("AdminBtn"), Tag = x.Adresse };
                b.Click += (s, e) => { _settings.DoudouAdresse = (string)((Button)s).Tag; _settings.Save(); _doudouCherche = false; DoudouChoisi(); Lib.Capteurs.Doudou.Demarrer(_settings.DoudouAdresse); RefreshDoudou(); };
                DoudouListe.Children.Add(b);
            }
        }

        /// <summary>Un capteur vient d'être choisi : le doudou prend sa place sur l'accueil.</summary>
        private void DoudouChoisi() => DoudouSurAccueil("oui");

        /// <summary>« Mon doudou » sur l'accueil, ou « Mon humeur » à sa place.</summary>
        private void DoudouSurAccueil(string oui) { _settings.DoudouAccueil = oui == "oui"; _settings.Save(); DoudouAccueilCheck.IsChecked = _settings.DoudouAccueil; _accueil?.Doudou(); }
        private void DoudouAccueil_Click(object sender, RoutedEventArgs e) => DoudouSurAccueil(DoudouAccueilCheck.IsChecked == true ? "oui" : "non");

        /// <summary>Les trois doudous d'Eyzi, en photo ; celui de la famille, s'il y en a un, passe devant.</summary>
        private void DoudouChoix()
        {
            if (!Doudou3D.Tous.Any(x => x.Id == _settings.DoudouChoix)) _settings.DoudouChoix = "ourson";
            DoudouChoixBloc.Visibility = Doudou3D.ALeSien ? Visibility.Collapsed : Visibility.Visible;
            DoudouChoixListe.Children.Clear();
            if (Doudou3D.ALeSien) return;
            foreach (var (id, nom) in Doudou3D.Tous)
            {
                var qui = id; bool lui = _settings.DoudouChoix == id;
                var pile = new StackPanel { Width = 150 };
                pile.Children.Add(new Image { Source = Doudou3D.VignetteDe(id), Height = 120, Stretch = Stretch.Uniform });
                pile.Children.Add(new TextBlock { Text = (lui ? "✅ " : "") + nom, FontSize = 14, FontWeight = FontWeights.Bold, TextAlignment = TextAlignment.Center, TextWrapping = TextWrapping.Wrap });
                var b = new Button { Content = pile, Style = (Style)DoudouChoixListe.FindResource("AdminBtn"), Margin = new Thickness(0, 6, 8, 0) };
                if (lui) b.BorderBrush = new SolidColorBrush(Color.FromRgb(0x1F, 0x5E, 0xFF));
                b.Click += (s, e) => DoudouChoisir(qui);
                DoudouChoixListe.Children.Add(b);
            }
            Emoji.FixTree(DoudouChoixListe);
        }
        private void DoudouChoisir(string id) { _settings.DoudouChoix = id; _settings.Save(); Doudou3D.Prevenir(); RefreshDoudou3D(); }

        private void RefreshDoudou3D()
        {
            Doudou3DEtat.Text = Doudou3D.SansCode ? "✅ Votre doudou est installé. Entrez son code encore une fois : il a appris de nouvelles choses, et il se mettra à jour tout seul ensuite." : Doudou3D.ALeSien ? "✅ Votre doudou est installé." : "Pour l'instant, c'est un doudou d'Eyzi : " + Doudou3D.Tous.FirstOrDefault(x => x.Id == _settings.DoudouChoix).Nom + ".";
            DoudouChoix();
            DoudouDecorCheck.IsChecked = _settings.DoudouDecor;
            DoudouAccueilCheck.IsChecked = _settings.DoudouAccueil;
            Doudou3DRetirer.Visibility = Doudou3D.ALeSien ? Visibility.Visible : Visibility.Collapsed;
            var c = Doudou3D.Calage.De(Doudou3D.LirePose(_settings.DoudouDebout), Doudou3D.LirePose(_settings.DoudouDos));
            DoudouCalageEtat.Text = c == null ? (string.IsNullOrEmpty(_settings.DoudouDos) ? "Pas encore calé." : "Commencez par la pose « debout ».") : c.Complet ? "✅ Calé : il penchera du bon côté." : "Il reste la pose « couché sur le dos ».";
        }

        private async void Doudou3DCode_Click(object sender, RoutedEventArgs e)
        {
            Doudou3DBtn.IsEnabled = false; Doudou3DEtat.Text = "Je vais le chercher…";
            try { var nom = await Doudou3D.Installer(Doudou3DCode.Text); Doudou3DCode.Text = ""; DoudouSurAccueil("oui"); RefreshDoudou3D(); Doudou3DEtat.Text = "✅ « " + nom + " » est arrivé. Il est sur l'accueil."; }
            catch (Exception ex) { Doudou3DEtat.Text = ex.Message; }
            finally { Doudou3DBtn.IsEnabled = true; }
        }
        private void Doudou3DRetirer_Click(object sender, RoutedEventArgs e) { Doudou3D.Retirer(); RefreshDoudou3D(); }
        private void Doudou3DVoir_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin(); Select("doudou");
            if ((sender as FrameworkElement)?.Tag as string == "tout" && _views.TryGetValue("doudou", out var v)) (v as DoudouView)?.Spectacle();
        }
        private void DoudouDecor_Click(object sender, RoutedEventArgs e) { _settings.DoudouDecor = DoudouDecorCheck.IsChecked == true; _settings.Save(); Doudou3D.Prevenir(); }

        /// <summary>Le calage : la peluche tenue dans une pose connue, on note ce que sent le capteur.</summary>
        private void DoudouPose_Click(object sender, RoutedEventArgs e)
        {
            var v = Lib.Capteurs.Doudou.Celui(_settings.DoudouAdresse);
            if (v == null || v.Derniere == null || !v.Derniere.AAcceleration || (DateTime.Now - v.Quand).TotalSeconds > 5) { DoudouCalageEtat.Text = "Je n'entends pas le capteur. Bougez un peu la peluche, puis réessayez."; return; }
            if (Lib.Capteurs.Doudou.Force > 0.12) { DoudouCalageEtat.Text = "Il bouge encore : tenez-le immobile, puis touchez à nouveau."; return; }
            var pose = Doudou3D.EcrirePose(new double[] { v.Derniere.X, v.Derniere.Y, v.Derniere.Z });
            if ((sender as FrameworkElement)?.Tag as string == "dos") _settings.DoudouDos = pose; else { _settings.DoudouDebout = pose; _settings.DoudouDos = ""; }
            _settings.Save();
            RefreshDoudou3D();
        }

        private void DoudouChercher_Click(object sender, RoutedEventArgs e) { _doudouCherche = true; Lib.Capteurs.Doudou.Demarrer(""); RefreshDoudou(); }

        private void Doudou_Changed(object sender, RoutedEventArgs e)
        {
            _settings.DoudouNom = DoudouNomBox.Text.Trim();
            _settings.DoudouParle = DoudouParleCheck.IsChecked == true;
            _settings.DoudouOuvre = DoudouOuvreCheck.IsChecked == true;
            _settings.Save();
        }

        private void DoudouOublier_Click(object sender, RoutedEventArgs e)
        {
            _settings.DoudouAdresse = _settings.DoudouDebout = _settings.DoudouDos = "";
            _settings.Save();
            _accueil?.Doudou();
            Lib.Capteurs.Doudou.Arreter();
            RefreshDoudou();
        }

        // 🌐 La version web : elle reprend le profil, les habitudes et la clé Azure de cette tablette
        private void RefreshWeb()
        {
            var manque = FamilyCloud.Manque(_settings);
            bool ok = LivreDeVie.PeutRelier(_settings);
            WebQrBtn.Visibility = WebIciBtn.Visibility = WebCopierBtn.Visibility = ok ? Visibility.Visible : Visibility.Collapsed;
            WebManqueBtn.Visibility = manque == "motdepasse" || manque == "licence" || manque == "maitre" ? Visibility.Visible : Visibility.Collapsed;
            WebManqueBtn.Content = manque == "motdepasse" ? "🔐  Créer le mot de passe famille" : "🔑  Entrer le numéro de licence";
            WebInfo.Text = ok
                ? "Un seul lien pour tout : communiquer avec les cases, appeler en vidéo et envoyer des photos au cahier de vie. Scannez ce QR code une fois avec l'appareil d'un parent, ou celui dont l'enfant se sert : tout ce qui est réglé ici est repris."
                : TexteManque();
        }

        /// <summary>La version web, déjà reliée, dans le navigateur de cette tablette (on ne peut pas scanner son propre écran).</summary>
        private async void WebIci_Click(object sender, RoutedEventArgs e)
        {
            if (!LivreDeVie.PeutRelier(_settings)) { RefreshWeb(); return; }
            WebIciBtn.IsEnabled = false;
            try
            {
                await ProfilWeb.EnvoyerAsync(_settings, force: true);
                System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(LivreDeVie.LienFamille(_settings)) { UseShellExecute = true });
            }
            catch (Exception ex) { MessageBox.Show(this, "Le navigateur ne s'ouvre pas : " + ex.Message, "Accès famille"); }
            WebIciBtn.IsEnabled = true;
        }

        /// <summary>Le lien à la place du QR code. Il porte le mot de passe famille : Windows ne le garde pas dans l'historique du presse-papiers et ne l'envoie pas aux autres appareils.</summary>
        private void CopierLien(string lien, TextBlock info, string dit, bool secret = true)
        {
            try
            {
                var d = new DataObject();
                d.SetText(lien);
                if (secret)
                {
                    d.SetData("ExcludeClipboardContentFromMonitorProcessing", new System.IO.MemoryStream(new byte[4]));
                    d.SetData("CanIncludeInClipboardHistory", new System.IO.MemoryStream(new byte[4]));
                    d.SetData("CanUploadToCloudClipboard", new System.IO.MemoryStream(new byte[4]));
                }
                Clipboard.SetDataObject(d, true);
                info.Text = dit;
            }
            catch (Exception ex) { info.Text = "Copie impossible : " + ex.Message; }
            info.Visibility = Visibility.Visible;
        }

        private void OuvrirLien(string lien, string quoi)
        {
            try { System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(lien) { UseShellExecute = true }); }
            catch (Exception ex) { MessageBox.Show(this, "Cela ne s'ouvre pas : " + ex.Message, quoi); }
        }

        private async void WebCopier_Click(object sender, RoutedEventArgs e)
        {
            if (!LivreDeVie.PeutRelier(_settings)) { RefreshWeb(); return; }
            CopierLien(LivreDeVie.LienFamille(_settings), WebLienInfo, "Le lien est copié. Collez-le dans la barre d'adresse d'un navigateur : Eyzi s'ouvre, déjà relié.");
            await ProfilWeb.EnvoyerAsync(_settings, force: true);
        }

        private void VieIci_Click(object sender, RoutedEventArgs e)
        {
            if (!LivreDeVie.PeutRelier(_settings)) { RefreshVieAdmin(); return; }
            OuvrirLien(LivreDeVie.LienFamille(_settings), "Cahier de vie");
        }

        private void VieCopier_Click(object sender, RoutedEventArgs e)
        {
            if (!LivreDeVie.PeutRelier(_settings)) { RefreshVieAdmin(); return; }
            CopierLien(LivreDeVie.LienFamille(_settings), VieLienInfo, "Le lien est copié. Colle-le dans la barre d'adresse d'un navigateur : la page s'ouvre, déjà reliée.");
        }

        private async void WebQr_Click(object sender, RoutedEventArgs e)
        {
            if (WebQrCadre.Visibility == Visibility.Visible) { CacherQrVie(); return; }
            if (!LivreDeVie.PeutRelier(_settings)) { RefreshWeb(); return; }
            try
            {
                WebQrImage.Source = LivreDeVie.QrImage(LivreDeVie.LienFamille(_settings));
                WebQrCadre.Visibility = Visibility.Visible;
                WebQrBtn.Content = "🙈  Cacher le QR code";
                await ProfilWeb.EnvoyerAsync(_settings, force: true); // le profil est là quand l'appareil le demande
            }
            catch (Exception ex) { MessageBox.Show(this, "QR code impossible : " + ex.Message, "Accès famille"); }
        }

        private void CacherQrVie()
        {
            if (WebLienInfo != null) WebLienInfo.Visibility = Visibility.Collapsed;
            if (VieLienInfo != null) VieLienInfo.Visibility = Visibility.Collapsed;
            if (ProcheQrCadre != null) { ProcheQrImage.Source = null; ProcheQrCadre.Visibility = Visibility.Collapsed; }
            if (WebQrCadre != null)
            {
                WebQrImage.Source = null;
                WebQrCadre.Visibility = Visibility.Collapsed;
                WebQrBtn.Content = "📷  Montrer le QR code";
            }
            if (VieQrCadre == null) return;
            VieQrImage.Source = null;
            VieQrCadre.Visibility = Visibility.Collapsed;
            VieQrBtn.Content = "📷  Montrer le QR code";
        }

        private void VieGenre_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || _remplissage) return;
            bool garcon = VieGarconRadio.IsChecked == true;
            if (garcon == _settings.ChildGarcon) return;
            _settings.ChildGarcon = garcon;
            _settings.Save();
            if (VieQrCadre.Visibility == Visibility.Visible) VieQrImage.Source = LivreDeVie.QrImage(LivreDeVie.LienFamille(_settings));
        }

        private async void VieReleve_Click(object sender, RoutedEventArgs e)
        {
            if (!FamilyCloud.Available(_settings)) { RefreshVieAdmin(); return; }
            VieStatusText.Text = "Relève en cours…";
            await ReleverLivreDeVie();
            RefreshVieAdmin();
        }

        // Au démarrage : on récupère ce que l'autre tablette a ajouté ; à la fermeture : on envoie ce qu'on a ajouté.
        private async void CloudSyncAtStartup()
        {
            if (!FamilyCloud.Available(_settings)) return;
            try
            {
                await System.Threading.Tasks.Task.Delay(2500);
                var err = await FamilyCloud.DownloadAsync(_settings, force: false);
                if (err != null) Lib.Log.Write("nuage", "Synchro au démarrage : " + err);
                else if (FamilyCloud.Status.StartsWith("récupéré")) { ShowParentNotice("☁️ Contenu de la famille récupéré."); RefreshContentDirInfo(); if (FamilyCloud.ReglagesRecus) ReglagesPartagesRecus(); }
                RefreshCloudStatus();
            }
            catch (Exception ex) { Lib.Log.Write("nuage", "Synchro au démarrage : " + ex.Message); }
        }

        private void CloudSyncAtExit()
        {
            if (!FamilyCloud.Available(_settings)) return;
            Partage.Ecrire(_settings); // une clé Azure tapée aujourd'hui doit partir, même sans nouveau contenu
            if (FamilyCloud.LocalFingerprint() == _settings.CloudLastFingerprint) return;
            try
            {
                // On envoie avant de partir (quelques secondes au plus : le reste attendra la prochaine fermeture).
                // Sur un autre fil : attendre ici la suite d'un envoi commencé sur le fil de l'écran bloquait jusqu'au bout
                // du délai, et le nuage n'était jamais marqué à jour : les autres tablettes ne recevaient rien.
                System.Threading.Tasks.Task.Run(() => FamilyCloud.UploadAsync(_settings, force: false)).Wait(TimeSpan.FromSeconds(25));
            }
            catch (Exception ex) { Lib.Log.Write("nuage", "Envoi à la fermeture : " + ex.Message); }
        }
        private bool _remplissage; // vrai pendant que l'administration se remplit depuis les réglages : rien à enregistrer

        private void IaToujours_Changed(object sender, RoutedEventArgs e) { if (_settings == null) return; _settings.IaToujours = IaToujoursCheck.IsChecked == true; _settings.Save(); }

        private void Listen_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || ListenModeCombo == null || _remplissage) return;
            if (ListenModeCombo.SelectedItem is ComboBoxItem it) _settings.ListenMode = (string)it.Tag;

            bool veutIa = ListenAnswersCheck.IsChecked == true;
            // On coche « Proposer des réponses » et l'accord IA n'a pas encore été donné : on demande.
            if (veutIa && !_settings.IaConsent)
            {
                var rep = MessageBox.Show(this,
                    "Pour proposer des réponses, Eyzi interroge une intelligence artificielle (Claude, de la société Anthropic), en passant par le serveur eyzi.fr.\n\n"
                    + "Ce qui est envoyé :\n"
                    + "•  la question, écrite, et les derniers échanges de la journée ;\n"
                    + "•  le prénom, l'âge et le profil de l'enfant, tels que tu les as remplis ;\n"
                    + "•  son vocabulaire, ses habitudes, ses réponses préférées et ses activités ;\n"
                    + "•  le lieu, le jour et l'heure ;\n"
                    + "•  une photo, seulement si tu autorises la caméra ;\n"
                    + "•  le numéro de licence et le nom de la tablette.\n\n"
                    + "eyzi.fr n'enregistre pas ces échanges. La voix ne passe jamais par eyzi.fr : c'est Microsoft (Azure) qui l'écrit.\n\n"
                    + "Ces informations peuvent toucher à la santé de l'enfant. En répondant Oui, tu donnes ton accord, comme parent ou représentant légal, pour les tablettes de la famille. "
                    + "Tu peux arrêter quand tu veux : décoche la case, sur chaque tablette.\n\n"
                    + "Détails : eyzi.fr/confidentialite.html et eyzi.fr/conditions.html\n\n"
                    + "Acceptes-tu d'activer l'IA ?",
                    "Activer l'IA", MessageBoxButton.YesNo, MessageBoxImage.Question);
                if (rep == MessageBoxResult.Yes)
                {
                    _settings.IaConsent = true;
                    _settings.IaConsentDate = DateTime.Now.ToString("yyyy-MM-dd");
                }
                else
                {
                    _settings.IaConsentDate = DateTime.Now.ToString("yyyy-MM-dd"); // un « non » est une réponse : une autre tablette ne la changera pas
                    // Refus : on remet la case comme avant, sans IA.
                    _remplissage = true;
                    ListenAnswersCheck.IsChecked = false;
                    _remplissage = false;
                    veutIa = false;
                }
            }

            // Case décochée : l'accord est retiré sur cette tablette (il sera redemandé si on la recoche).
            if (!veutIa && _settings.IaConsent)
            {
                _settings.IaConsent = false;
                _settings.IaConsentDate = DateTime.Now.ToString("yyyy-MM-dd");
            }

            _settings.ListenAnswers = veutIa;
            _settings.Save();
            Listening.Start(_settings);
            RefreshEarButton();
            EnvoyerReglagesBientot();
        }

        /// <summary>Le nuage a apporté des réglages partagés : on les affiche et on relance ce qui en dépend.</summary>
        private void ReglagesPartagesRecus()
        {
            try
            {
                ClaudeKeyBox.Text = _settings.ClaudeKey;
                AzureKeyBox.Text = _settings.AzureKey; AzureRegionBox.Text = _settings.AzureRegion;
                foreach (ComboBoxItem it in AzureVoiceCombo.Items) if ((string)it.Tag == _settings.AzureVoice) { AzureVoiceCombo.SelectedItem = it; break; }
                AzureTts.Key = _settings.AzureKey; AzureTts.Region = _settings.AzureRegion; AzureTts.Voice = _settings.AzureVoice;
                AzureAcces.Configurer(_settings.AzureKey, _settings.LicenceKey);
                _remplissage = true;
                ListenAnswersCheck.IsChecked = _settings.ListenAnswers && _settings.IaConsent;
                foreach (ComboBoxItem it in ListenModeCombo.Items) if ((string)it.Tag == (_settings.ListenMode ?? "off")) { ListenModeCombo.SelectedItem = it; break; }
                _remplissage = false;
                ChildAgeBox.Text = _settings.ChildAge.ToString(); ChildProfileBox.Text = _settings.ChildProfile ?? "";
                TvIpBox.Text = _settings.TvIp ?? ""; RefreshTvText(); (_views["games"] as GamesView)?.ShowTv(!string.IsNullOrWhiteSpace(_settings.TvIp));
                RefreshLieux();
                if (Licence.HasModule(_settings, "parler")) Listening.Start(_settings);
                RefreshEarButton();
                ShowParentNotice("☁️ Réglages de la famille reçus : clé Azure, écoute, profil, télé.");
            }
            catch (Exception ex) { Lib.Log.Write("nuage", "Réglages reçus : " + ex.Message); }
        }

        // ---------------- 📺 La télé LG ----------------
        private void Tv_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || TvIpBox == null) return;
            var ip = TvIpBox.Text.Trim();
            if (ip != _settings.TvIp) { _settings.TvIp = ip; _settings.TvKey = ""; _settings.TvMac = ""; _settings.Save(); LgTv.Disconnect(); }
            (_views["games"] as GamesView)?.ShowTv(ip.Length > 0);
            RefreshTvText();
        }

        private async void TvFind_Click(object sender, RoutedEventArgs e)
        {
            TvStatusText.Text = "Je cherche une télé LG sur le réseau…";
            var ip = await LgTv.DiscoverAsync();
            if (ip == null) { TvStatusText.Text = "Aucune télé trouvée. Allumez-la, vérifiez qu'elle est sur le même Wi-Fi, ou tapez son adresse (Réglages de la télé → Réseau)."; return; }
            TvIpBox.Text = ip;
            Tv_Changed(sender, e);
            TvStatusText.Text = "Télé trouvée à " + ip + ". Cliquez « Associer » : la télé demandera l'autorisation.";
        }

        private async void TvPair_Click(object sender, RoutedEventArgs e)
        {
            if (_settings == null) return;
            Tv_Changed(sender, e);
            if (string.IsNullOrWhiteSpace(_settings.TvIp)) { TvStatusText.Text = "Donnez d'abord l'adresse de la télé."; return; }
            TvStatusText.Text = "Connexion… Si la télé affiche « Autoriser Eyzi ? », acceptez avec sa télécommande.";
            var key = await LgTv.ConnectAsync(_settings.TvIp, _settings.TvKey);
            if (key == null) { TvStatusText.Text = "Échec : " + LgTv.LastError; return; }
            _settings.TvKey = key;
            var mac = await LgTv.GetMacAsync();
            if (mac != null) _settings.TvMac = mac;
            _settings.Save();
            EnvoyerReglagesBientot();
            await LgTv.Toast("Eyzi est associée à la télé !");
            RefreshTvText();
        }

        private void RefreshTvText()
        {
            if (TvStatusText == null || _settings == null) return;
            if (string.IsNullOrWhiteSpace(_settings.TvIp)) TvStatusText.Text = "Pas de télé réglée : la tuile 📺 n'apparaît pas dans le monde Jouer.";
            else if (string.IsNullOrEmpty(_settings.TvKey)) TvStatusText.Text = "Télé à " + _settings.TvIp + ", pas encore associée.";
            else TvStatusText.Text = "Télé associée (" + _settings.TvIp + (string.IsNullOrEmpty(_settings.TvMac) ? ", allumage par le réseau impossible : adresse matérielle inconnue" : ", allumage par le réseau " + _settings.TvMac) + ").";
        }

        // 🎧 Spotify : le Client ID et la connexion, depuis la page Maison connectée.
        private void RefreshSpotifyText()
        {
            if (SpotifyStatusText == null) return;
            SpotifyStatusText.Text = string.IsNullOrWhiteSpace(_settings?.SpotifyClientId) ? "Pas de Client ID : collez-le ci-dessus."
                : Spotify.IsConnected ? "Spotify est connecté : la tuile Musique du monde Jouer joue vos playlists." : "Client ID enregistré, pas encore connecté : cliquez Connecter.";
        }

        private void Spotify_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || SpotifyIdBox == null) return;
            var id = SpotifyIdBox.Text.Trim();
            if (id != (_settings.SpotifyClientId ?? "")) { _settings.SpotifyClientId = id; _settings.Save(); }
            RefreshSpotifyText();
        }

        private async void SpotifyConnect_Click(object sender, RoutedEventArgs e)
        {
            Spotify_Changed(sender, e);
            if (!Spotify.IsConfigured) { SpotifyStatusText.Text = "Collez d'abord le Client ID."; return; }
            SpotifyConnectBtn.IsEnabled = false; SpotifyConnectBtn.Content = "⏳  Connexion… (le navigateur s'ouvre)";
            try
            {
                var err = await Spotify.LoginAsync();
                SpotifyStatusText.Text = err ?? "Spotify est connecté !";
            }
            catch (Exception ex) { SpotifyStatusText.Text = "Échec : " + ex.Message; }
            finally { SpotifyConnectBtn.IsEnabled = true; SpotifyConnectBtn.Content = "🎧  Connecter Spotify"; if (Spotify.IsConnected) RefreshSpotifyText(); }
        }

        private void SpotifyDisconnect_Click(object sender, RoutedEventArgs e)
        {
            try { Spotify.Disconnect(); } catch (Exception ex) { Lib.Log.Write("spotify", ex.Message); }
            RefreshSpotifyText();
        }

        private void Parler_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || CameraCheck == null || _remplissage) return;
            _settings.CameraParler = CameraCheck.IsChecked == true;
            _settings.VeilleFatigue = FatigueCheck.IsChecked == true;
            _settings.EcouteConversation = ConversationCheck.IsChecked == true;
            _settings.Save();
            Lib.Log.Write("ecoute", "Caméra " + (_settings.CameraParler ? "autorisée" : "interdite") + ", veille fatigue " + (_settings.VeilleFatigue ? "active" : "éteinte"));
        }

        private void RefreshHabitudes()
        {
            if (HabitudesText == null) return;
            int n = 0; try { n = Habitudes.Total(); } catch { }
            HabitudesText.Text = n == 0
                ? "Habitudes : rien d'appris pour l'instant. Chaque réponse regardée est retenue avec sa question (fichier habitudes-<tablette>.ini dans le dossier de la famille, partagé entre les tablettes) ; les questions proches reprennent ces réponses en premier."
                : "Habitudes : " + n + " choix retenus avec leur question (fichiers habitudes-*.ini du dossier de la famille, partagés entre les tablettes). Les questions proches reprennent ces réponses en premier ; un choix ancien pèse moins qu'un récent.";
            int fil = 0; try { fil = Conversation.Aujourdhui(); } catch { }
            HabitudesText.Text += " Fil du jour : " + (fil == 0 ? "aucun échange" : fil + " échange" + (fil > 1 ? "s" : "")) + " (gardé sur cette tablette, effacé chaque jour).";
        }

        private void Pause_Changed(object sender, SelectionChangedEventArgs e)
        {
            if (_settings == null || _remplissage || !(PauseCombo?.SelectedItem is ComboBoxItem it)) return;
            _settings.EcoutePause = double.Parse((string)it.Tag, System.Globalization.CultureInfo.InvariantCulture);
            _settings.Save();
            Lib.Log.Write("ecoute", "Temps de découverte des cases : " + _settings.EcoutePause + " s");
        }

        private void HabitudesForget_Click(object sender, RoutedEventArgs e)
        {
            try { Habitudes.Oublier(); Conversation.Oublier(); } catch (Exception ex) { Lib.Log.Write("habitudes", ex.Message); }
            RefreshHabitudes();
        }

        private void LieuAuto_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || LieuAutoCheck == null) return;
            _settings.LieuAuto = LieuAutoCheck.IsChecked == true;
            _settings.Save();
            if (_settings.LieuAuto && Licence.HasModule(_settings, "parler")) Lieux.Demarrer(); else Lieux.Arreter();
            RefreshLieux();
        }

        private bool _lieuRemplit;

        /// <summary>Le lieu choisi à la main (sans Wi-Fi, ou pour corriger) : il oriente les réponses proposées.</summary>
        private void LieuCombo_Changed(object sender, SelectionChangedEventArgs e)
        {
            if (_lieuRemplit || _settings == null || !(LieuCombo?.SelectedItem is ComboBoxItem it)) return;
            var cle = (string)it.Tag;
            if (_settings.ParlerLieu == cle) return;
            _settings.ParlerLieu = cle;
            _settings.Save();
            Lib.Log.Write("lieu", "Choisi à la main → " + cle);
        }

        /// <summary>La carte 📍 Lieux : le réseau actuel et les réseaux appris, modifiables.</summary>
        private void RefreshLieux()
        {
            if (LieuxPanel == null || LieuReseauText == null) return;
            try
            {
                var r = Lieux.ReseauActuel;
                if (LieuCombo != null)
                {
                    _lieuRemplit = true;
                    if (LieuCombo.Items.Count == 0)
                        foreach (var l in Lieux.Tous) LieuCombo.Items.Add(new ComboBoxItem { Content = l.Icone + " " + l.Nom, Tag = l.Cle });
                    foreach (ComboBoxItem it in LieuCombo.Items) if ((string)it.Tag == (_settings?.ParlerLieu ?? "maison")) { LieuCombo.SelectedItem = it; break; }
                    _lieuRemplit = false;
                }
                LieuReseauText.Text = r.Length == 0 ? "Pas de Wi-Fi connecté pour le moment : le lieu se règle avec la liste ci-dessus."
                    : "Réseau actuel : « " + r + " »" + (Lieux.LieuDe(r).Length > 0 ? " → " + Lieux.Nom(Lieux.LieuDe(r)) : " (pas encore associé : Parler demandera « on est où ? »)");
                LieuxPanel.Children.Clear();
                foreach (var kv in Lieux.Associations())
                {
                    var reseau = kv.Key;
                    var row = new DockPanel { Margin = new Thickness(0, 6, 0, 0), LastChildFill = true };
                    var del = new Button { Content = "🗑", Width = 44, Height = 34, Margin = new Thickness(6, 0, 0, 0), ToolTip = "Oublier ce réseau" };
                    del.Click += (s, e2) => { Lieux.Oublier(reseau); RefreshLieux(); };
                    DockPanel.SetDock(del, Dock.Right);
                    row.Children.Add(del);
                    var combo = new ComboBox { Width = 190, Margin = new Thickness(6, 0, 0, 0), VerticalAlignment = VerticalAlignment.Center };
                    foreach (var l in Lieux.Tous) combo.Items.Add(new ComboBoxItem { Content = l.Icone + " " + l.Nom, Tag = l.Cle });
                    combo.Items.Add(new ComboBoxItem { Content = "Ne pas demander", Tag = Lieux.Ignorer });
                    foreach (ComboBoxItem it in combo.Items) if ((string)it.Tag == kv.Value) { combo.SelectedItem = it; break; }
                    combo.SelectionChanged += (s, e2) => { if (combo.SelectedItem is ComboBoxItem it) Lieux.Associer(reseau, (string)it.Tag); };
                    DockPanel.SetDock(combo, Dock.Right);
                    row.Children.Add(combo);
                    row.Children.Add(new TextBlock { Text = reseau, FontSize = 14.5, VerticalAlignment = VerticalAlignment.Center, TextTrimming = TextTrimming.CharacterEllipsis });
                    LieuxPanel.Children.Add(row);
                }
            }
            catch (Exception ex) { Lib.Log.Write("lieu", "Carte : " + ex.Message); }
        }

        private void Azure_Changed(object sender, RoutedEventArgs e)
        {
            if (_settings == null || AzureKeyBox == null || _remplissage) return;
            _settings.AzureKey = AzureKeyBox.Text.Trim();
            _settings.AzureRegion = AzureRegionBox.Text.Trim();
            if (AzureVoiceCombo.SelectedItem is ComboBoxItem it)
                _settings.AzureVoice = (string)it.Tag;
            _settings.Save();

            AzureTts.Key = _settings.AzureKey;
            AzureTts.Region = _settings.AzureRegion;
            AzureTts.Voice = _settings.AzureVoice;
            AzureAcces.Configurer(_settings.AzureKey, _settings.LicenceKey); // clé effacée : l'accès prêté par Eyzi peut prendre le relais
            Listening.Start(_settings); // l'écoute utilise la même clé
            EnvoyerReglagesBientot();   // … et descend sur les autres tablettes de la famille
        }

        // Un réglage partagé vient de changer : on l'envoie au nuage une minute plus tard (le temps de finir de taper),
        // pour que les autres tablettes le trouvent à leur prochain démarrage sans attendre la fermeture de celle-ci.
        private System.Windows.Threading.DispatcherTimer _envoiReglages;
        private void EnvoyerReglagesBientot()
        {
            if (_settings == null || !FamilyCloud.Available(_settings)) return;
            if (_envoiReglages == null)
            {
                _envoiReglages = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(60) };
                _envoiReglages.Tick += async (s, e) =>
                {
                    _envoiReglages.Stop();
                    try
                    {
                        var err = await FamilyCloud.UploadAsync(_settings, force: false);
                        Lib.Log.Write("nuage", err == null ? "Réglages partagés envoyés (" + FamilyCloud.Status + ")" : "Réglages partagés : " + err);
                        RefreshCloudStatus();
                    }
                    catch (Exception ex) { Lib.Log.Write("nuage", "Réglages partagés : " + ex.Message); }
                };
            }
            _envoiReglages.Stop(); _envoiReglages.Start();
        }

        // Les rendez-vous de l'accueil qui mènent dans un monde. Select() fait taire la voix et remet la barre du haut :
        // on l'appelle AVANT d'ouvrir l'activité, et on ne parle qu'après. Hors licence, SelectWorld le dit.

        /// <summary>🎮 Le jeu du jour, tout droit (monde Jouer).</summary>
        private void OuvreJeuDuJour(string cle)
        {
            var jeu = Games.DuJour.JeuPar(cle);
            if (jeu == null || !Licence.HasModule(_settings, "jouer") || !(_views["games"] is GamesView g)) { SelectWorld("jouer"); return; }
            Select("games");
            if (g.OuvreJeu(jeu.Cle)) Speech.Say("Aujourd'hui, le jeu du jour : " + jeu.Dit + " !");
        }

        /// <summary>📖 L'histoire du jour, ouverte à la première page (monde Apprendre).</summary>
        private void OuvreHistoireDuJour(string titre)
        {
            if (!Licence.HasModule(_settings, "apprendre") || !(_views["stories"] is StoriesView s)) { SelectWorld("apprendre"); return; }
            Select("stories");
            if (s.OuvreLivre(titre)) Speech.Say("L'histoire du jour : " + titre + " !");
        }

        /// <summary>🎵 La chanson du jour, au piano (l'école de musique annonce elle-même son titre).</summary>
        private void OuvreChansonDuJour(string titre)
        {
            if (!Licence.HasModule(_settings, "jouer") || !(_views["games"] is GamesView g)) { SelectWorld("jouer"); return; }
            Select("games");
            g.OuvreChanson(titre);
        }

        /// <summary>Le logo, en haut à gauche : la page des humeurs animées.</summary>
        private void Humeurs_Click(object sender, RoutedEventArgs e)
        {
            if (!(_views.TryGetValue("humeurs", out var v) && v is HumeursView h) || !h.Disponible) return;
            h.Debut();
            Select("humeurs");
            Speech.Say("Les humeurs !");
        }

        private void Tab_Click(object sender, RoutedEventArgs e)
        {
            if (!(sender is FrameworkElement fe) || !(fe.Tag is string id)) return;
            if (id.StartsWith("monde:")) SelectWorld(id.Substring(6));
            else Select(id);
        }

        // Les trois MONDES. Chaque écran appartient à un monde ; le monde de l'écran
        // affiché est mis en avant dans la barre, et un regard suffit pour en changer.
        private static string WorldOf(string id)
        {
            switch (id)
            {
                case "games": case "tv": return "jouer";
                case "creer": case "coloring": case "music": return "creer";
                case "edu": case "stories": case "parcours": return "apprendre";
                case "parler": return "parler";
                default: return "";
            }
        }

        /// <summary>Entre dans un monde, par sa porte (son écran d'accueil).</summary>
        private void SelectWorld(string world)
        {
            if (!Licence.HasModule(_settings, world))
            {
                Speech.Say("Ce monde n'est pas dans la licence.");
                Select("accueil");
                return;
            }
            switch (world)
            {
                case "creer": (_views["creer"] as CreerView)?.ShowRoot(); Select("creer"); Speech.Say("Le monde pour créer !"); break;
                case "jouer": (_views["games"] as GamesView)?.ShowRoot(); Select("games"); Speech.Say("Le monde des jeux !"); break;
                case "apprendre": (_views["edu"] as EducationView)?.ShowRoot(); Select("edu"); Speech.Say("Le monde pour apprendre !"); break;
                case "parler": Select("parler"); break;
                default: Select("accueil"); break;
            }
        }

        /// <summary>Pour la vitrine : « games|Couleurs » ou « edu|Les suites » ouvre cette activité tout droit.</summary>
        private void OuvrirActivite(string arg)
        {
            int i = arg.IndexOf('|');
            string vue = arg.Substring(0, i), nom = arg.Substring(i + 1);
            Select(vue);
            bool ok = vue == "games" ? (_views["games"] as GamesView)?.OuvreParNom(nom) == true
                    : vue == "edu" && (_views["edu"] as EducationView)?.OuvreParNom(nom) == true;
            if (!ok) throw new ArgumentException("activité introuvable : " + arg);
        }

        private void Select(string id)
        {
            Chrome.Immersive = false; // changer d'écran réaffiche toujours la barre
            Speech.ScreenChanged();   // la voix de l'écran quitté se tait (phrase en cours et en attente)
            // Le monde Parler s'ouvre et se ferme comme un lieu.
            if (_views.TryGetValue("parler", out var pv) && pv is ParlerView parler)
            {
                bool was = parler.Visibility == Visibility.Visible;
                if (id == "parler" && !was) parler.Enter();
                else if (id != "parler" && was) parler.Leave();
            }
            if (id == "tv" && _views.TryGetValue("tv", out var tvv) && tvv is TvView tvView && tvView.Visibility != Visibility.Visible) tvView.Enter();
            foreach (var kv in _views) kv.Value.Visibility = kv.Key == id ? Visibility.Visible : Visibility.Collapsed;
            if (id == "doudou" && _notice != null) { var texte = (_notice.Child as TextBlock)?.Text; RootGrid.Children.Remove(_notice); _notice = null; if (!string.IsNullOrEmpty(texte) && _views["doudou"] is DoudouView dv) dv.Avis(texte); }      // l'image du doudou passerait devant le message
            // Un jeu resté ouvert dans un autre monde attend qu'on y revienne : il n'avance pas tout seul, caché.
            Games.GameControl.Paused = CommBoard.IsOpen || EcouteHost.Visibility == Visibility.Visible
                || !(id == "games" || id == "edu" || id == "parcours" || id == "stories" || id == "coloring" || id == "music" || id == "creer");
            HighlightWorld(WorldOf(id), id == "accueil");
            if (HumeursBtn != null) HumeursBtn.Background = new SolidColorBrush(id == "humeurs" ? Color.FromRgb(0xFF, 0xF3, 0xC4) : Color.FromRgb(0xF4, 0xF0, 0xFA));
            ApplyTiles();
            if (_monde != WorldOf(id)) { _monde = WorldOf(id); if (_settings != null && _settings.PointerWorldColors) ApplyPointerStyle(); }
            Usage.Screen(id);
        }

        /// <summary>L'onglet du monde où l'on est (ou celui de l'accueil) se remplit de sa couleur, texte en blanc ; les autres restent en pastille pâle.</summary>
        private void HighlightWorld(string world, bool accueil = false)
        {
            if (TabJouer == null) return;
            var sombre = new SolidColorBrush(Lib.Mondes.Sombre);
            foreach (var (btn, key) in new[] { (TabAccueil, "accueil"), (TabJouer, "jouer"), (TabApprendre, "apprendre"), (TabCreer, "creer"), (TabParler, "parler") })
            {
                bool on = key == "accueil" ? accueil : key == world;
                var c = Lib.Mondes.Couleur(key);
                btn.Background = new SolidColorBrush(on ? c : key == "accueil" ? Color.FromRgb(0xEC, 0xE6, 0xF7) : Lib.Mondes.Clair(c, 0.30));
                btn.Foreground = on ? Brushes.White : sombre;
            }
        }

        /// <summary>Les images des onglets : l'objet de chaque monde, le même que tient le personnage sur la porte de l'accueil.</summary>
        private void MettreLesOnglets()
        {
            foreach (var (img, key) in new[] { (IcAccueil, "accueil"), (IcJouer, "jouer"), (IcApprendre, "apprendre"), (IcCreer, "creer"), (IcParler, "parler") })
            {
                var src = Lib.Mondes.Objet(key);
                if (src != null) img.Source = src; else img.Visibility = Visibility.Collapsed;      // image absente : le nom seul
            }
            HighlightWorld("", true);
        }

        private void Fullscreen_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            ToggleFullscreen();
        }

        private void Minimize_Click(object sender, RoutedEventArgs e)
        {
            CloseAdmin();
            WindowState = WindowState.Minimized;
        }

        private void Close_Click(object sender, RoutedEventArgs e) => Close();

        // Plein écran « kiosque » : on dimensionne la fenêtre à l'écran entier et on
        // la met au premier plan (Topmost) pour passer PAR-DESSUS la barre des tâches
        // Windows, ce qu'un simple « Maximisé » ne fait pas toujours (surtout I-13).
        private void ToggleFullscreen()
        {
            if (!_isFullscreen)
            {
                _prevStyle = WindowStyle;
                _prevResize = ResizeMode;
                _prevState = WindowState;
                _prevTopmost = Topmost;
                _prevRect = new Rect(Left, Top, ActualWidth, ActualHeight);

                WindowStyle = WindowStyle.None;
                ResizeMode = ResizeMode.NoResize;
                WindowState = WindowState.Normal; // repart de Normal pour poser nos dimensions
                Topmost = true;
                Left = 0;
                Top = 0;
                Width = SystemParameters.PrimaryScreenWidth;
                Height = SystemParameters.PrimaryScreenHeight;
                _isFullscreen = true;
            }
            else
            {
                WindowStyle = _prevStyle;
                ResizeMode = _prevResize;
                Topmost = _prevTopmost;
                if (_prevState == WindowState.Normal)
                {
                    // La petite fenêtre tient toujours dans l'écran (1280 × 800 dépassait
                    // sur un portable réglé à 150 % : le bas et la droite étaient coupés).
                    var zone = SystemParameters.WorkArea;
                    double w = Math.Min(_prevRect.Width >= 400 ? _prevRect.Width : 1280, zone.Width);
                    double h = Math.Min(_prevRect.Height >= 300 ? _prevRect.Height : 800, zone.Height);
                    Width = w;
                    Height = h;
                    Left = Math.Max(zone.Left, Math.Min(_prevRect.Left, zone.Right - w));
                    Top = Math.Max(zone.Top, Math.Min(_prevRect.Top, zone.Bottom - h));
                }
                WindowState = _prevState;
                _isFullscreen = false;
            }
        }
    }
}

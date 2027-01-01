using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Effects;
using System.Windows.Shapes;
using System.Windows.Threading;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// Socle commun des jeux « trouve la bonne réponse » : titre en haut, corps
    /// de jeu en dessous, verrouillage pendant la félicitation, animation de
    /// tremblement sur une mauvaise réponse, et planification du tour suivant.
    /// </summary>
    public abstract class GameControl : UserControl
    {
        private readonly Action _celebrate;
        protected readonly TextBlock Question;
        protected readonly Grid Body;
        protected bool Locked;

        /// <summary>
        /// « LA VOIX D'ABORD » : quand true (défaut), la consigne va jusqu'au
        /// bout. Un clic pendant qu'elle parle n'est PAS perdu : le bouton
        /// s'enfonce et fait « pop » (l'enfant voit qu'il a cliqué), et le
        /// clic part tout seul dès que la voix se tait. Les jeux sensoriels
        /// purs (cause-à-effet) restent instantanés.
        /// </summary>
        protected bool GateVoice = true;

        // Une consigne n'est jamais protégée plus de 12 s (sécurité).
        private const double GateSeconds = 12.0;

        /// <summary>Le jeu n'accepte pas de sélection pour l'instant : tour
        /// verrouillé, ou consigne en train d'être dite (jusqu'au bout).</summary>
        private bool InputBlocked() => Locked || ConsigneProtegee;

        /// <summary>
        /// APPRENDRE : le regard attend la fin de CHAQUE phrase (le nom de l'image, la question, l'explication), pas seulement des
        /// consignes longues. Un regard se promène sans rien vouloir ; sans cela, il coupait une phrase sur deux, souvent juste avant le
        /// mot utile (« Trouve le… »). Un doigt ou une souris, lui, est voulu : il agit tout de suite et coupe la voix. Les petits mots
        /// (« M ! ») ne font attendre personne. Posé par les pages qui ouvrent ces jeux ; les jeux d'action ne sont pas concernés.
        /// </summary>
        public bool VoixEntiere;
        private bool RegardAttend() => InputBlocked() || VoixEntiere && GateVoice && Speech.EnPhrase && Speech.BusyElapsedSeconds < GateSeconds;

        /// <summary>La consigne est en train d'être dite, et on la laisse finir. Pas quand l'enfant choisit au doigt : un
        /// appui est voulu, il compte tout de suite et coupe la voix (un regard, lui, passe sur les réponses en écoutant).</summary>
        private bool ConsigneProtegee => GateVoice && !Settings.Load().AuDoigt && Speech.IsGating && Speech.BusyElapsedSeconds < GateSeconds;

        // Le clic EN ATTENTE de la fin de la consigne (le dernier bouton visé).
        private Button _pendingClick;
        private DispatcherTimer _pendingWatch;

        protected GameControl(Action celebrate)
        {
            _celebrate = celebrate;

            // Le verrou « la voix d'abord » : intercepte le clic AVANT les
            // boutons (vrai clic souris comme clic injecté par le regard).
            // Il est LIMITÉ (jamais plus de 7 s de blocage, même sur une longue
            // phrase) et VISIBLE : une petite oreille 👂 apparaît là où l'enfant
            // a cliqué, pour dire « écoute d'abord ! » — fini les clics avalés
            // mystérieusement. Un clic repousse aussi le coup de pouce.
            // TROIS CAS, dans l'ordre :
            //  1. Le jeu est VERROUILLÉ (fin de tour, animation, épellation…) : le
            //     clic est ignoré SANS faire semblant (pas de bouton enfoncé, pas
            //     de surbrillance) et surtout sans couper la voix — c'était ça qui
            //     coupait « Ça fait… Laura ! » quand l'enfant regardait encore
            //     les lettres. Une petite oreille 👂 si la voix parle.
            //  2. La CONSIGNE est en cours (phrase à écouter) : on la laisse finir.
            //     Le clic est ignoré, avec l'oreille 👂 ; le regard, lui, ne
            //     remplit même pas le cercle (InputGate). Jamais plus de 12 s.
            //  3. Sinon (retour, bravo, phrase courte) : le clic a le dernier mot,
            //     il coupe la voix et agit tout de suite.
            PreviewMouseLeftButtonDown += (s, e) =>
            {
                if (_hint != null) { _hint.Stop(); _hint.Start(); }
                var under = ButtonUnder(e.OriginalSource as DependencyObject);
                if (under == null) return;
                if (InputBlocked())
                {
                    e.Handled = true;
                    if (Speech.IsBusy) ShowListenCue(e.GetPosition(this));
                    return;
                }
                if (Speech.IsBusy) Speech.Stop();
                // Ce dont la voix parle reste EN SURBRILLANCE tant qu'elle parle.
                Highlight(under);
            };
            Loaded += (s, e) => InputGate.Set(this, RegardAttend);

            // VRAI PLEIN ÉCRAN : une seule couche — le jeu occupe TOUT l'écran,
            // et la consigne flotte par-dessus le décor dans une petite bulle.
            var root = new Grid();

            // Le titre écrit n'est plus affiché (l'enfant ne lit pas : la voix
            // dit tout) — gardé pour les jeux qui le remplissent.
            Question = new TextBlock
            {
                FontSize = 30,
                FontWeight = FontWeights.Bold,
                Foreground = new SolidColorBrush(Color.FromRgb(0x3B, 0x2A, 0x5A)),
                HorizontalAlignment = HorizontalAlignment.Center,
                TextWrapping = TextWrapping.Wrap,
                TextAlignment = TextAlignment.Center,
                Margin = new Thickness(16, 4, 16, 0),
                Visibility = Visibility.Collapsed,
            };

            Body = new Grid(); // tout l'écran, sans marge
            root.Children.Add(Body);
            _rootGrid = root;

            // La consigne SANS LECTURE (le modèle + le bouton 🔊), en bulle
            // translucide posée sur le décor, en haut au centre.
            _consigne = new StackPanel { Orientation = Orientation.Horizontal };
            _consigneBubble = new Border
            {
                Background = new SolidColorBrush(Color.FromArgb(0xB8, 0xFF, 0xFF, 0xFF)),
                CornerRadius = new CornerRadius(40),
                Padding = new Thickness(12, 6, 12, 6),
                Margin = new Thickness(0, 8, 0, 0),
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Top,
                Effect = new DropShadowEffect { BlurRadius = 14, ShadowDepth = 1, Opacity = 0.2 },
                Visibility = Visibility.Collapsed,
                Child = _consigne,
            };
            root.Children.Add(_consigneBubble);

            // 👂 « J'ÉCOUTE D'ABORD » : pendant que la consigne se dit (et que rien
            // n'est sélectionnable), une oreille reste affichée sur la bulle.
            _ear = new TextBlock
            {
                Text = "👂", FontSize = 40, VerticalAlignment = VerticalAlignment.Center,
                Margin = new Thickness(10, 0, 4, 0), Visibility = Visibility.Collapsed, IsHitTestVisible = false,
            };
            _consigne.Children.Add(_ear);
            _earWatch = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(200) };
            _earWatch.Tick += (s, e) =>
            {
                bool listening = ConsigneProtegee;
                var v = listening ? Visibility.Visible : Visibility.Collapsed;
                if (_ear.Visibility != v) _ear.Visibility = v;
                if (listening && _consigneBubble.Visibility != Visibility.Visible) _consigneBubble.Visibility = Visibility.Visible;
            };
            _earWatch.Start();

            // LA TIRELIRE D'ÉTOILES, visible pendant le jeu (en haut à droite) :
            // à chaque réussite, une étoile VOLE dedans et le compteur saute.
            _jarText = new TextBlock
            {
                Text = "⭐ " + RewardStore.Balance,
                FontSize = 24,
                FontWeight = FontWeights.Bold,
                Foreground = new SolidColorBrush(Color.FromRgb(0x7A, 0x52, 0x0A)),
            };
            _jar = new Border
            {
                // Pilule dorée toute douce (dégradé, bord blanc, ombre légère).
                Background = new LinearGradientBrush(
                    Color.FromArgb(235, 0xFF, 0xF8, 0xDC),
                    Color.FromArgb(235, 0xFF, 0xDF, 0x8A), 90),
                BorderBrush = Brushes.White,
                BorderThickness = new Thickness(3),
                CornerRadius = new CornerRadius(26),
                Padding = new Thickness(20, 8, 20, 8),
                Effect = new DropShadowEffect
                { BlurRadius = 16, ShadowDepth = 2, Opacity = 0.25, Color = Color.FromRgb(0xB8, 0x86, 0x00) },
                HorizontalAlignment = HorizontalAlignment.Right,
                VerticalAlignment = VerticalAlignment.Top,
                Margin = new Thickness(0, 8, 14, 0),
                IsHitTestVisible = false,
                RenderTransformOrigin = new Point(0.5, 0.5),
                Child = _jarText,
            };
            _jar.RenderTransform = new ScaleTransform(1, 1);
            root.Children.Add(_jar);

            _fxLayer = new Canvas { IsHitTestVisible = false };
            root.Children.Add(_fxLayer);

            _onStars = () => Dispatcher.Invoke(() => _jarText.Text = "⭐ " + RewardStore.Balance);
            RewardStore.Changed += _onStars;
            Unloaded += (s, e) =>
            {
                // Retour au menu : le jeu s'arrête VRAIMENT (voix, suites programmées).
                Closed = true;
                InputGate.Clear(this);
                try { _earWatch?.Stop(); } catch { }
                if (_gazeHooked) { _gazeHooked = false; GazeFeed.Sample -= OnGazeSample; }
                Unlight();
                _pendingClick = null;
                try { _pendingWatch?.Stop(); } catch { }
                foreach (var t in _scheduled.ToArray()) t.Stop();
                _scheduled.Clear();
                // Une longue consigne s'arrête ; un petit « Bravo ! » finit sa phrase
                // (le parcours enchaîne les jeux : ses mots ne doivent pas être coupés).
                if (Speech.IsGating) Speech.Stop();
                RewardStore.Changed -= _onStars;
                DisarmHint();
                GazeStats.RecordGame(GetType().Name, (DateTime.Now - _playStart).TotalSeconds, _wins);
                Usage.GameStop();
            };

            Content = root;
            Loaded += (s, e) =>
            {
                if (!_gazeHooked) { _gazeHooked = true; GazeFeed.Sample += OnGazeSample; }
                Usage.GameStart(GetType().Name);
                _playStart = _lastWin = DateTime.Now; // mesures du bilan
                _wins = 0;
                if (_started)
                {
                    // Revenu dans la page après en être sorti : on repart d'un tour neuf.
                    if (Closed) { Closed = false; try { NewRound(); Emoji.Fix(Question); } catch { } }
                    return;
                }
                _started = true;
                try { NewRound(); Emoji.Fix(Question); }
                catch (Exception ex)
                {
                    Question.Text = "Oups, ce jeu a un souci.";
                    System.Diagnostics.Debug.WriteLine("NewRound error: " + ex);
                }
            };
        }

        private bool _started;
        private DateTime _playStart = DateTime.Now, _lastWin = DateTime.Now;
        private int _wins;
        private Grid _rootGrid;
        private StackPanel _consigne;
        private Border _consigneBubble;
        private TextBlock _ear;
        private DispatcherTimer _earWatch;
        private bool _pageExplicit; // le jeu a choisi lui-même la couleur de page

        /// <summary>
        /// La couleur de PAGE du jeu : elle remplit les bandes autour de la
        /// scène (la scène garde ses proportions), pour que le jeu semble
        /// occuper TOUT l'écran — ciel qui continue, espace qui continue…
        /// </summary>
        protected void SetPageBackground(Brush b) { _pageExplicit = true; _rootGrid.Background = b; }

        /// <summary>Proportions de l'écran de jeu (largeur / hauteur) — pour les
        /// jeux « tout l'écran » qui adaptent la largeur de leur scène.</summary>
        protected double ScreenAspect
        {
            get
            {
                double w = ActualWidth, h = ActualHeight;
                if (w < 100 || h < 100)
                {
                    w = SystemParameters.PrimaryScreenWidth;
                    h = SystemParameters.PrimaryScreenHeight;
                }
                return Math.Max(1.2, Math.Min(2.6, w / h));
            }
        }
        private Border _jar;
        private TextBlock _jarText;
        private Canvas _fxLayer;
        private Action _onStars;

        // ------------------------------------------------------------------
        //  💫 LE COUP DE POUCE AU REGARD : si l'enfant ne clique rien pendant
        //  un moment, la BONNE réponse se met à « respirer » doucement, puis la
        //  consigne est redite — un échafaudage qui s'efface dès qu'elle agit.
        //  Chaque jeu l'arme avec ArmHint(bonBouton, consigne).
        // ------------------------------------------------------------------
        private DispatcherTimer _hint;
        private FrameworkElement _hintTarget;
        private Func<string> _hintSay;
        private int _hintStage;

        protected void ArmHint(FrameworkElement target, Func<string> say = null)
        {
            DisarmHint();
            _hintTarget = target;
            _hintSay = say;
            _hintStage = 0;
            _hint = new DispatcherTimer { Interval = TimeSpan.FromSeconds(12) };
            _hint.Tick += (s, e) =>
            {
                if (Speech.IsBusy || Locked || Paused || Views.CommBoard.IsOpen) return; // on n'interrompt pas la voix
                if (Repos.SecondesSansPersonne > 30) return;      // personne devant : on n'appelle pas une chaise vide
                _hintStage++;
                PulseHint();
            };
            _hint.Start();
        }

        protected void DisarmHint()
        {
            try { _hint?.Stop(); } catch { }
            _hint = null;
            _hintTarget = null;
        }

        private void PulseHint()
        {
            var t = _hintTarget;
            if (t == null) return;
            // La cible « respire » : douce la première fois, plus franche ensuite.
            int reps = _hintStage == 1 ? 3 : 5;
            var pulse = new DoubleAnimation(1, 0.45, TimeSpan.FromMilliseconds(420))
            { AutoReverse = true, RepeatBehavior = new RepeatBehavior(reps), EasingFunction = new SineEase() };
            t.BeginAnimation(OpacityProperty, pulse);
            if (_hintStage == 1 && _hintSay != null) { try { Speak(_hintSay()); } catch { } }
            else if (_hintStage == 2) Speak("Regarde ! C'est par ici !");      // ensuite la réponse respire encore, mais sans un mot
        }

        /// <summary>
        /// Une PETITE réussite (une lettre trouvée, un wagon rempli…) : une
        /// étoile vole dans la tirelire, sans la grande fête de Celebrate —
        /// l'enfant voit CHAQUE pas récompensé, pas seulement la fin.
        /// </summary>
        protected void RewardStar()
        {
            RewardStore.Add();
            FlyStarToJar();
        }

        // L'étoile gagnée VOLE du centre de l'écran jusqu'à la tirelire —
        // halo doré, traînée d'étincelles et petit éclat à l'arrivée, pour
        // qu'elle se voie même au milieu d'une fête de confettis.
        private void FlyStarToJar()
        {
            try
            {
                double w = ActualWidth, h = ActualHeight;
                if (w < 100 || h < 100) return;

                // Le point d'arrivée est le VRAI centre de la tirelire.
                var target = new Point(w - 110, 36);
                try { target = _jar.TranslatePoint(new Point(_jar.ActualWidth / 2, _jar.ActualHeight / 2), this); }
                catch { }

                var star = Emoji.Effet("⭐", 76);
                star.RenderTransformOrigin = new Point(0.5, 0.5);
                star.Effect = new DropShadowEffect { BlurRadius = 24, ShadowDepth = 0, Color = Color.FromRgb(0xFF, 0xC1, 0x07), Opacity = 0.95 };
                Panel.SetZIndex(star, 999);
                double x0 = w / 2 - 38, y0 = h / 2 - 38;
                Canvas.SetLeft(star, x0);
                Canvas.SetTop(star, y0);
                _fxLayer.Children.Add(star);

                var dur = TimeSpan.FromMilliseconds(850);
                var ax = new DoubleAnimation(x0, target.X - 38, dur)
                { EasingFunction = new SineEase { EasingMode = EasingMode.EaseIn } };
                var ay = new DoubleAnimationUsingKeyFrames { Duration = dur };
                ay.KeyFrames.Add(new SplineDoubleKeyFrame(y0 - 160, KeyTime.FromPercent(0.4), new KeySpline(0.2, 0.8, 0.4, 1)));
                ay.KeyFrames.Add(new SplineDoubleKeyFrame(target.Y - 38, KeyTime.FromPercent(1), new KeySpline(0.5, 0, 0.8, 1)));
                var sc = new ScaleTransform(1, 1);
                star.RenderTransform = sc;
                var shrink = new DoubleAnimation(1.35, 0.55, dur);

                // La traînée d'étincelles derrière l'étoile.
                var rng = new Random();
                var trail = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(70) };
                trail.Tick += (s, e) =>
                {
                    if (!_fxLayer.Children.Contains(star)) { trail.Stop(); return; }
                    var spark = Emoji.Effet("✨", 21 + rng.Next(17));
                    Canvas.SetLeft(spark, Canvas.GetLeft(star) + 20 + rng.Next(24));
                    Canvas.SetTop(spark, Canvas.GetTop(star) + 24 + rng.Next(24));
                    _fxLayer.Children.Add(spark);
                    var f = new DoubleAnimation(0.9, 0, TimeSpan.FromMilliseconds(450));
                    var cap = spark;
                    f.Completed += (s2, e2) => _fxLayer.Children.Remove(cap);
                    spark.BeginAnimation(OpacityProperty, f);
                };
                trail.Start();

                ay.Completed += (s, e) =>
                {
                    trail.Stop();
                    _fxLayer.Children.Remove(star);
                    // Petit éclat à l'arrivée + la tirelire saute de joie.
                    for (int i = 0; i < 5; i++)
                    {
                        var p = Emoji.Effet("✨", 24 + rng.Next(12));
                        Canvas.SetLeft(p, target.X - 30 + rng.Next(60));
                        Canvas.SetTop(p, target.Y - 20 + rng.Next(40));
                        _fxLayer.Children.Add(p);
                        var f = new DoubleAnimation(1, 0, TimeSpan.FromMilliseconds(500));
                        var cap = p;
                        f.Completed += (s2, e2) => _fxLayer.Children.Remove(cap);
                        p.BeginAnimation(OpacityProperty, f);
                    }
                    var jsc = (ScaleTransform)_jar.RenderTransform;
                    var bump = new DoubleAnimation(1, 1.25, TimeSpan.FromMilliseconds(180))
                    { AutoReverse = true, EasingFunction = new SineEase() };
                    jsc.BeginAnimation(ScaleTransform.ScaleXProperty, bump);
                    jsc.BeginAnimation(ScaleTransform.ScaleYProperty, bump);
                };
                star.BeginAnimation(Canvas.LeftProperty, ax);
                star.BeginAnimation(Canvas.TopProperty, ay);
                sc.BeginAnimation(ScaleTransform.ScaleXProperty, shrink);
                sc.BeginAnimation(ScaleTransform.ScaleYProperty, shrink);
            }
            catch { }
        }

        /// <summary>
        /// Remplit la barre de consigne accessible : un MODÈLE montré en grand
        /// (facultatif — la lettre, la couleur, l'objet à trouver…) et un gros
        /// bouton 🔊 qui redit la consigne à voix haute. Pensé pour un enfant qui
        /// ne lit pas : la consigne se voit et s'entend, elle ne se lit pas.
        /// À appeler à chaque tour ; (null, null) masque la barre.
        /// </summary>
        protected void SetConsigne(UIElement model, Func<string> speech, double modelHeight = 72)
        {
            _consigne.Children.Clear();
            if (model == null && speech == null)
            {
                _consigneBubble.Visibility = Visibility.Collapsed;
                return;
            }
            modelHeight = Math.Min(modelHeight, 80); // bulle compacte : le jeu garde la place
            if (model != null)
            {
                Emoji.FixTree(model);
                _consigne.Children.Add(new Border
                {
                    CornerRadius = new CornerRadius(30),
                    Background = new LinearGradientBrush(Colors.White, Color.FromRgb(0xFF, 0xF6, 0xE0), 90),
                    BorderBrush = new SolidColorBrush(Color.FromRgb(0xFF, 0xC1, 0x07)),
                    BorderThickness = new Thickness(4),
                    Effect = new DropShadowEffect { BlurRadius = 14, ShadowDepth = 2, Opacity = 0.2 },
                    Padding = new Thickness(14, 8, 14, 8),
                    Margin = new Thickness(0, 0, 18, 0),
                    VerticalAlignment = VerticalAlignment.Center,
                    Child = new Viewbox { Child = model, Height = modelHeight, Stretch = Stretch.Uniform },
                });
            }
            if (speech != null)
            {
                var b = SpeakerButton(speech, 66);
                b.VerticalAlignment = VerticalAlignment.Center;
                _consigne.Children.Add(b);
            }
            _consigneBubble.Visibility = Visibility.Visible;
        }

        /// <summary>Ajoute un bouton à la bulle de consigne (🎬 revoir l'explication…).</summary>
        protected void ConsigneBouton(FrameworkElement b)
        {
            b.VerticalAlignment = VerticalAlignment.Center;
            b.Margin = new Thickness(12, 0, 0, 0);
            _consigne.Children.Add(b);
            _consigneBubble.Visibility = Visibility.Visible;
        }

        /// <summary>Cache la bulle de consigne le temps d'une explication, puis la remet.</summary>
        protected void ConsigneVisible(bool visible)
        {
            if (_consigne.Children.Count == 0) return;
            _consigneBubble.Visibility = visible ? Visibility.Visible : Visibility.Collapsed;
        }

        private static Button ButtonUnder(DependencyObject d)
        {
            while (d != null && !(d is Button))
                d = d is Visual || d is System.Windows.Media.Media3D.Visual3D ? VisualTreeHelper.GetParent(d) : LogicalTreeHelper.GetParent(d);
            return d as Button;
        }

        // Le bouton s'ENFONCE (comme un vrai clic) et le clic est rejoué dès que
        // la voix a fini — l'enfant a cliqué, c'est juste que ça arrive après.
        private void HoldClick(Button btn)
        {
            SoundFx.PopSound();
            PressAnim(btn);
            Highlight(btn); // le clic est pris : on le voit
            _pendingClick = btn;
            if (_pendingWatch == null)
            {
                _pendingWatch = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(80) };
                _pendingWatch.Tick += (s, e) =>
                {
                    if (!Settings.Load().AuDoigt && Speech.IsGating && Speech.BusyElapsedSeconds < GateSeconds) return;
                    _pendingWatch.Stop();
                    var b = _pendingClick;
                    _pendingClick = null;
                    if (b == null || Closed || !b.IsLoaded || !b.IsEnabled) return;
                    if (!b.IsLoaded) return;
                    b.RaiseEvent(new RoutedEventArgs(System.Windows.Controls.Primitives.ButtonBase.ClickEvent, b));
                };
            }
            _pendingWatch.Stop();
            _pendingWatch.Start();
        }

        private static void PressAnim(FrameworkElement el)
        {
            if (!(el.RenderTransform is ScaleTransform sc))
            {
                // Un bouton déjà tourné/déplacé par le jeu garde sa transformation.
                if (el.RenderTransform != null && el.RenderTransform != Transform.Identity &&
                    !(el.RenderTransform is MatrixTransform m && m.Matrix.IsIdentity)) return;
                sc = new ScaleTransform(1, 1);
                el.RenderTransform = sc;
                el.RenderTransformOrigin = new Point(0.5, 0.5);
            }
            var a = new DoubleAnimation(1, 0.88, TimeSpan.FromMilliseconds(110))
            { AutoReverse = true, EasingFunction = new SineEase(), FillBehavior = FillBehavior.Stop };
            sc.BeginAnimation(ScaleTransform.ScaleXProperty, a);
            sc.BeginAnimation(ScaleTransform.ScaleYProperty, a);
        }

        // ------------------------------------------------------------------
        //  SURBRILLANCE : l'élément dont la voix parle garde un halo doré tant
        //  qu'elle parle (puis il s'éteint tout seul).
        // ------------------------------------------------------------------
        private FrameworkElement _lit;
        private GlowAdorner _litAdorner;
        private DispatcherTimer _litWatch;

        protected void Highlight(FrameworkElement el, bool untilQuiet = true)
        {
            Unlight();
            if (el == null) return;
            _lit = el;
            // Un liseré doré dessiné par-dessus (adorner) : aucun effet bitmap,
            // donc rien à recalculer à chaque image — fluide même sur tablette.
            try
            {
                var layer = AdornerLayer.GetAdornerLayer(el);
                if (layer != null) { _litAdorner = new GlowAdorner(el); layer.Add(_litAdorner); }
            }
            catch { }
            if (!untilQuiet) return;
            var start = DateTime.Now;
            _litWatch = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(120) };
            var watch = _litWatch;
            watch.Tick += (s, e) =>
            {
                double sec = (DateTime.Now - start).TotalSeconds;
                if (sec < 0.4 || (sec < 12 && (Speech.IsBusy || _pendingClick != null))) return;
                watch.Stop();
                if (_lit == el) Unlight();
            };
            watch.Start();
        }

        protected void Unlight()
        {
            try { _litWatch?.Stop(); } catch { }
            _litWatch = null;
            if (_lit != null && _litAdorner != null)
            {
                try { AdornerLayer.GetAdornerLayer(_lit)?.Remove(_litAdorner); } catch { }
            }
            _litAdorner = null;
            _lit = null;
        }

        /// <summary>Liseré doré arrondi autour d'un élément (léger : un simple tracé).</summary>
        private sealed class GlowAdorner : Adorner
        {
            private static readonly Pen Outer = new Pen(new SolidColorBrush(Color.FromArgb(0x70, 0xFF, 0xB3, 0x00)), 14);
            private static readonly Pen Inner = new Pen(new SolidColorBrush(Color.FromRgb(0xFF, 0xB3, 0x00)), 6);
            static GlowAdorner() { Outer.Freeze(); Inner.Freeze(); }
            public GlowAdorner(UIElement el) : base(el) { IsHitTestVisible = false; }
            protected override void OnRender(DrawingContext dc)
            {
                var r = new Rect(AdornedElement.RenderSize);
                r.Inflate(6, 6);
                dc.DrawRoundedRectangle(null, Outer, r, 22, 22);
                dc.DrawRoundedRectangle(null, Inner, r, 22, 22);
            }
        }

        // ------------------------------------------------------------------
        //  REGARD POSÉ (sans clic) : le jeu déclare des « pads » ; dès que le
        //  regard arrive sur l'un d'eux, onEnter(index) est appelé (−1 : aucun).
        //  Sert aux instruments : ça joue dès qu'on regarde, sans attendre.
        // ------------------------------------------------------------------
        private bool _gazeHooked;
        private IList<FrameworkElement> _gazePads;
        private Action<int> _gazeEnter;
        private int _gazeIdx = -1;

        protected void SetGazePads(IList<FrameworkElement> pads, Action<int> onEnter)
        {
            _gazePads = pads;
            _gazeEnter = onEnter;
            _gazeIdx = -1;
        }

        /// <summary>Le dernier point de regard valide (coordonnées écran) et son instant — pour les jeux qui visent là où l'enfant regarde.</summary>
        protected Point LastGazeScreen { get; private set; }
        protected DateTime LastGazeAt { get; private set; } = DateTime.MinValue;

        /// <summary>La zone que le regard touche déjà compte comme une nouvelle entrée (la question est finie : il peut la nommer).</summary>
        protected void RelireLeRegard() => _gazeIdx = -1;

        private void OnGazeSample(Point screen, bool valid)
        {
            if (valid) { LastGazeScreen = screen; LastGazeAt = DateTime.Now; }
            if (_gazePads == null) return;
            if (Closed || !IsVisible)
            {
                // Le jeu est caché (on est passé ailleurs) alors que le regard était sur une lame : elle est quittée,
                // sinon la note se répéterait toute seule derrière l'accueil.
                if (_gazeIdx != -1) { _gazeIdx = -1; try { _gazeEnter?.Invoke(-1); } catch { } }
                return;
            }
            int hit = -1;
            if (valid)
                for (int i = 0; i < _gazePads.Count; i++)
                {
                    var p = _gazePads[i];
                    if (!p.IsLoaded || !p.IsVisible) continue;
                    try
                    {
                        var l = p.PointFromScreen(screen);
                        if (l.X >= 0 && l.Y >= 0 && l.X < p.ActualWidth && l.Y < p.ActualHeight) { hit = i; break; }
                    }
                    catch { }
                }
            if (hit == _gazeIdx) return;
            _gazeIdx = hit;
            try { _gazeEnter?.Invoke(hit); } catch { }
        }

        // La petite oreille « écoute d'abord ! » là où le clic a été bloqué.
        private DateTime _lastCue = DateTime.MinValue;

        private void ShowListenCue(Point at)
        {
            if ((DateTime.Now - _lastCue).TotalMilliseconds < 600) return; // pas de spam
            _lastCue = DateTime.Now;
            // Une jolie bulle toute ronde plutôt qu'une oreille nue.
            var cue = new Border
            {
                CornerRadius = new CornerRadius(34),
                Background = new LinearGradientBrush(Colors.White, Color.FromRgb(0xED, 0xE4, 0xFF), 90),
                Padding = new Thickness(18, 10, 18, 10),
                IsHitTestVisible = false,
                RenderTransformOrigin = new Point(0.5, 0.5),
                Effect = new DropShadowEffect
                { BlurRadius = 18, ShadowDepth = 2, Opacity = 0.3, Color = Color.FromRgb(0x7E, 0x3F, 0xF2) },
                Child = new TextBlock { Text = "👂", FontSize = 46 },
            };
            var sc = new ScaleTransform(0.4, 0.4);
            cue.RenderTransform = sc;
            Canvas.SetLeft(cue, at.X - 48);
            Canvas.SetTop(cue, at.Y - 100);
            _fxLayer.Children.Add(cue);
            var grow = new DoubleAnimation(0.4, 1.15, TimeSpan.FromMilliseconds(260))
            { AutoReverse = true, EasingFunction = new SineEase() };
            sc.BeginAnimation(ScaleTransform.ScaleXProperty, grow);
            sc.BeginAnimation(ScaleTransform.ScaleYProperty, grow);
            var fade = new DoubleAnimation(1, 0, TimeSpan.FromMilliseconds(400)) { BeginTime = TimeSpan.FromMilliseconds(450) };
            var captured = cue;
            fade.Completed += (s, e) => _fxLayer.Children.Remove(captured);
            cue.BeginAnimation(OpacityProperty, fade);
        }

        /// <summary>Démarre un nouveau tour (implémenté par chaque jeu).</summary>
        protected abstract void NewRound();

        // Jeu QUITTÉ (retour au menu) : plus un mot, plus une suite programmée.
        protected bool Closed { get; private set; }

        /// <summary>Une surcouche est ouverte (la grille Parler, l'écoute) : les suites
        /// programmées des jeux attendent, et reprennent quand elle se referme.</summary>
        public static bool Paused { get => _paused || Lib.Repos.EnRepos; set => _paused = value; }
        private static bool _paused;      // (au repos, quand personne n'est là, les jeux attendent aussi : Lib.Repos)
        private readonly List<DispatcherTimer> _scheduled = new List<DispatcherTimer>();

        protected void Speak(string text) { if (!Closed) Speech.Say(text); }

        protected void SpeakSlow(string text) { if (!Closed) Speech.SaySlow(text); }

        /// <summary>La consigne d'un exercice : dite jusqu'au bout avant toute réponse (le clic attend, l'oreille 👂 s'affiche).</summary>
        protected void SpeakConsigne(string text) { if (!Closed) Speech.SayConsigne(text); }

        /// <summary>
        /// Gros bouton 🔊 qui RÉPÈTE la consigne à voix haute — pour un enfant qui
        /// ne lit pas encore : la consigne s'entend et se voit (modèle en grand),
        /// elle ne se lit pas. Le texte est relu à chaque appui (il peut changer
        /// d'un tour à l'autre grâce à la fonction passée en paramètre).
        /// </summary>
        protected Button SpeakerButton(Func<string> text, double size = 108)
        {
            var b = new Button
            {
                Style = (Style)Application.Current.Resources["AnswerButton"],
                Width = size,
                Height = size,
                Content = new TextBlock
                {
                    Text = "🔊",
                    FontSize = size * 0.46,
                    HorizontalAlignment = HorizontalAlignment.Center,
                    VerticalAlignment = VerticalAlignment.Center,
                },
            };
            b.Click += (s, e) => { try { SpeakConsigne(text()); } catch { } }; // demandée exprès : elle va jusqu'au bout
            return b;
        }

        private static readonly Random PraiseRng = new Random();

        protected void Celebrate()
        {
            RewardStore.Add(); // chaque réussite gagne une étoile ⭐
            Progress.Add(GetType().Name); // ... comptée dans le bilan parent
            Usage.Success(GetType().Name);
            GazeStats.RecordSuccess((DateTime.Now - _lastWin).TotalSeconds);
            Level.Record(true);
            _lastWin = DateTime.Now;
            _wins++;
            DisarmHint();      // plus besoin d'aide : c'est gagné
            FlyStarToJar();    // ... qui VOLE dans la tirelire, sous ses yeux
            // La voix de PAPA/MAMAN dit bravo (si enregistrée dans les
            // réglages) — une fois sur trois, pour garder l'effet de surprise ;
            // la synthèse attend la fin avant de reprendre.
            if (PraiseRng.Next(3) == 0) VoiceBank.PlayPraise();
            _celebrate?.Invoke();
        }

        protected void ScheduleNext(int ms) => Schedule(ms, NewRound);

        private int _attente; // change à chaque attente : la précédente est oubliée

        /// <summary>L'écran change : ce qui attendait la fin d'une phrase de l'écran d'avant n'a plus lieu d'être.</summary>
        protected void OublierLaSuite() => _attente++;

        /// <summary>Agit quand la voix s'est VRAIMENT tue (0,8 s de silence, la phrase suivante arrivée) : aucun mot coupé, même avec une
        /// phrase en plusieurs morceaux ou une tablette qui met du temps à la préparer. <paramref name="auPlus"/> : la sécurité.</summary>
        protected void QuandCalme(double auMoins, double auPlus, Action faire)
        {
            int moi = ++_attente;
            var debut = DateTime.Now;
            DateTime? calme = null;
            void Voir()
            {
                if (moi != _attente) return;
                var t = DateTime.Now;
                if (Speech.IsBusy || PiperTts.EnRoute) calme = null; else calme = calme ?? t;
                double passe = (t - debut).TotalSeconds;
                if (passe >= auPlus || passe >= auMoins && calme != null && (t - calme.Value).TotalSeconds >= 0.8) { faire(); return; }
                Schedule(120, Voir);
            }
            Schedule(120, Voir);
        }

        protected void Schedule(int ms, Action action)
        {
            if (Closed) return;
            var t = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(ms) };
            // Une attente d'au moins 1 s est une ÉTAPE SUIVANTE (le mot est dit,
            // puis la grenouille scande ; le tour suivant ; un nouveau jeu) :
            // elle attend que la voix ait fini sa phrase (6 s au plus) — plus
            // de mots coupés. Les attentes plus courtes rythment les animations.
            bool transition = ms >= 1000;
            double extra = 0;
            t.Tick += (s, e) =>
            {
                if (Paused) { t.Interval = TimeSpan.FromMilliseconds(150); return; } // le jeu attend derrière la surcouche
                if (transition && Speech.IsBusy && extra < 6)
                {
                    extra += 0.12;
                    t.Interval = TimeSpan.FromMilliseconds(120);
                    return;
                }
                t.Stop();
                _scheduled.Remove(t);
                if (!Closed) action();
            };
            _scheduled.Add(t);
            t.Start();
        }

        /// <summary>
        /// PLEIN ÉCRAN AUTOMATIQUE : si la scène commence par un grand fond
        /// (rectangle couvrant toute la scène), ses coins arrondis disparaissent
        /// et sa couleur devient celle de la page — le décor continue jusqu'aux
        /// bords de l'écran, sans cadre ni bandes. (Un jeu qui a choisi sa page
        /// avec SetPageBackground garde la sienne.)
        /// </summary>
        private void AutoPage(UIElement content)
        {
            if (_pageExplicit) return;
            var decor = DecorBrush();
            if (content is Canvas c && c.Children.Count > 0 && c.Children[0] is Rectangle r
                && r.Width >= c.Width - 1 && r.Height >= c.Height - 1 && r.Fill != null)
            {
                r.RadiusX = 0;
                r.RadiusY = 0;
                if (decor != null) r.Fill = Brushes.Transparent; // le décor se voit à travers
                else _rootGrid.Background = r.Fill;
            }
            if (decor != null) _rootGrid.Background = decor;
        }

        // ------------------------------------------------------------------
        //  LES DÉCORS PLEIN ÉCRAN : chaque jeu a son paysage dessiné (Images        //  decor-*.jpg), qui remplit TOUT l'écran derrière le jeu. Les décors
        //  chargés reçoivent un voile blanc léger pour garder les objets lisibles.
        // ------------------------------------------------------------------
        private static readonly System.Collections.Generic.Dictionary<string, (string Decor, byte Veil)> Decors =
            new System.Collections.Generic.Dictionary<string, (string, byte)>
        {
            { "SyllableGame", ("decor-mare", 0) },
            { "NameGame", ("decor-atelier-lettres", 0) },
            { "LettersGame", ("decor-atelier-lettres", 0) },
            { "AlphabetBookGame", ("decor-atelier-lettres", 0) },
            { "HearLetterGame", ("decor-atelier-lettres", 0) },
            { "EyeWriteGame", ("decor-atelier-lettres", 0) },
            { "ReadingGame", ("decor-atelier-lettres", 0) },
            { "MusicSchoolGame", ("decor-concert", 0) },
            { "EnglishGame", ("decor-londres", 0x30) },
            { "BodyGame", ("decor-chambre", 0) },
            { "FoodGame", ("decor-cuisine", 0) },
            { "ColorMagicGame", ("decor-atelier-sorciere", 0) },
            { "CapitalsGame", ("decor-carte-monde", 0) },
            { "TicTacToeGame", ("decor-salle-jeux", 0) },
            { "ConnectFourGame", ("decor-salle-jeux", 0) },
            { "GooseGame", ("decor-salle-jeux", 0) },
            { "HorseGame", ("decor-salle-chevaux", 0) },
            { "LotoGame", ("decor-salle-jeux", 0) },
            { "MagicWindowGame", ("decor-chambre", 0) },
            { "StringsGame", ("decor-table-couture", 0) },
            { "CountGame", ("decor-pre-compter", 0) },
            { "NumbersGame", ("decor-ferme", 0x30) },
            { "FamiliesGame", ("decor-cabinet-observe", 0) },
            { "CompleteGame", ("decor-ferme", 0x30) },
            { "SizeGame", ("decor-montagnes", 0) },
            { "VocabGame", ("decor-montagnes", 0) },
            { "PuzzleGame", ("decor-salle-puzzle", 0) },
            { "ShadowGame", ("decor-theatre-ombres", 0) },
            { "MemoryGame", ("decor-tapis-cartes", 0) },
            { "SameGame", ("decor-cabinet-observe", 0) },
            { "NecklaceGame", ("decor-bonbons", 0x50) },
            { "NumberPartyGame", ("decor-montgolfieres", 0x20) },
            { "NumberFormsGame", ("decor-jungle", 0x60) },
            { "PatternGame", ("decor-atelier-jouets", 0) },
            { "ShapesGame", ("decor-robots", 0x70) },
            { "ModelCopyGame", ("decor-atelier-jouets", 0) },
            { "SeekFindGame", ("decor-jardin-cherche", 0) },
            { "CupsGame", ("decor-tente-magicien", 0) },
            { "EmotionsGame", ("decor-theatre-doux", 0) },
        };

        private Brush _decorBrush;
        private bool _decorTried;

        private Brush DecorBrush()
        {
            if (_decorTried) return _decorBrush;
            _decorTried = true;
            if (!Decors.TryGetValue(GetType().Name, out var d)) return null;
            _decorBrush = MakeDecorBrush(d.Decor, d.Veil);
            return _decorBrush;
        }

        /// <summary>Le décor <paramref name="name"/> en pinceau plein écran
        /// (UniformToFill), avec un voile blanc d'opacité <paramref name="veil"/>.</summary>
        public static Brush MakeDecorBrush(string name, byte veil)
        {
            var img = Art.Find(name);
            if (img == null) return null;
            var rect = new Rect(0, 0, img.Width, img.Height);
            var group = new DrawingGroup();
            group.Children.Add(new ImageDrawing(img, rect));
            if (veil > 0)
                group.Children.Add(new GeometryDrawing(
                    new SolidColorBrush(Color.FromArgb(veil, 0xFF, 0xFF, 0xFF)), null, new RectangleGeometry(rect)));
            var brush = new DrawingBrush(group) { Stretch = Stretch.UniformToFill };
            brush.Freeze();
            return brush;
        }

        /// <summary>Dispose une « scène » centrale et une rangée de réponses en bas.</summary>
        protected void SetBody(UIElement stage, UIElement answers)
        {
            Emoji.FixTree(stage); Emoji.FixTree(answers);
            AutoPage(stage);
            Body.Children.Clear();
            var dp = new DockPanel { LastChildFill = true };
            if (answers != null)
            {
                var ans = new ContentControl
                {
                    Content = answers,
                    HorizontalAlignment = HorizontalAlignment.Center,
                    Margin = new Thickness(0, 10, 0, 6),
                };
                DockPanel.SetDock(ans, Dock.Bottom);
                dp.Children.Add(ans);
            }
            dp.Children.Add(new ContentControl
            {
                Content = stage,
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center,
            });
            Body.Children.Add(FitBox(dp));
        }

        /// <summary>Remplit le corps avec un contenu unique (grilles, etc.).</summary>
        protected void SetBody(UIElement content)
        {
            Emoji.FixTree(content);
            AutoPage(content);
            Body.Children.Clear();
            Body.Children.Add(FitBox(content));
        }

        // Met le contenu à l'échelle pour occuper toute la page (cibles maximales),
        // sans défilement ni rognage.
        private static Viewbox FitBox(UIElement child) => new Viewbox
        {
            Child = child,
            Stretch = Stretch.Uniform,
            StretchDirection = StretchDirection.Both,
        };

        /// <summary>Remplit toute la page avec un contenu étiré (ex. grille de cartes
        /// dont chaque carte occupe sa cellule au maximum).</summary>
        protected void SetBodyFill(UIElement content)
        {
            Emoji.FixTree(content);
            AutoPage(content);
            Body.Children.Clear();
            if (content is FrameworkElement fe)
            {
                fe.HorizontalAlignment = HorizontalAlignment.Stretch;
                fe.VerticalAlignment = VerticalAlignment.Stretch;
            }
            Body.Children.Add(content);
        }

        /// <summary>Cellule : agrandit l'élément (sans le déformer) pour remplir sa case.</summary>
        protected static UIElement Cell(UIElement child) => new Viewbox
        {
            Child = child,
            Stretch = Stretch.Uniform,
            StretchDirection = StretchDirection.Both,
            Margin = new Thickness(10),
        };

        // --- Fabrique de boutons-réponses (gaze-cliquables : ce sont des Button) ---
        protected Button AnswerButton(UIElement content, double size = 210)
        {
            return new Button
            {
                Style = (Style)Application.Current.Resources["AnswerButton"],
                Content = content,
                Width = size,
                Height = size,
            };
        }

        protected static StackPanel Row()
        {
            return new StackPanel
            {
                Orientation = Orientation.Horizontal,
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center,
            };
        }

        // --- Animation de tremblement (mauvaise réponse) ---
        protected static void Shake(FrameworkElement el)
        {
            GazeStats.RecordWrong(); // une erreur (bilan + réglage du regard)
            Level.Record(false);     // ... et le niveau automatique
            el.RenderTransformOrigin = new Point(0.5, 0.5);
            var tt = new TranslateTransform();
            el.RenderTransform = tt;
            var a = new DoubleAnimationUsingKeyFrames();
            foreach (var (p, v) in new[] { (0.0, 0.0), (0.2, -12.0), (0.4, 10.0), (0.6, -8.0), (0.8, 6.0), (1.0, 0.0) })
                a.KeyFrames.Add(new LinearDoubleKeyFrame(v, KeyTime.FromPercent(p)));
            a.Duration = TimeSpan.FromMilliseconds(500);
            tt.BeginAnimation(TranslateTransform.XProperty, a);
        }
    }
}

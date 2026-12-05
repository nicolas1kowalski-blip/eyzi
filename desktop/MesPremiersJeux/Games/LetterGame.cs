using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Imaging;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Lib;
using MesPremiersJeux.Views;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// ✉️ « La lettre au Père Noël » — comme à la maison : l'enfant feuillette le catalogue de jouets de la famille
    /// (les pages déposées par le parent : un PDF ou des photos), regarde ce qui lui plaît — des ciseaux le
    /// découpent — et le colle sur sa lettre (cinq souhaits au plus). Puis la lettre se compose phrase par
    /// phrase, au regard : « cette année j'ai été… », « ce que je préfère à Noël… », « pour toi et tes rennes je
    /// prépare… ». La voix la relit, elle s'envole vers le pôle Nord, et une image en est gardée dans les Images
    /// de la tablette (dossier Eyzi) pour l'imprimer ou la poster pour de bon. Le lendemain, une réponse attend
    /// l'enfant : elle cite ses souhaits sans jamais rien promettre.
    ///
    /// Sans catalogue, une page de jouets dessinés (des émojis) le remplace. Le catalogue reste sur la tablette
    /// de la famille : il n'est ni fourni avec l'application, ni envoyé où que ce soit.
    /// </summary>
    public sealed class LetterGame : UserControl
    {
        private const int Max = 5;
        private sealed class Voeu { public BitmapSource Image; public string Emoji; }

        private readonly Action _fete;
        private readonly Grid _scene = new Grid { Width = 1600, Height = 900 };
        private readonly Canvas _fx = new Canvas { IsHitTestVisible = false };
        // le décor : une nuit de Noël (les étoiles, la forêt, la guirlande, la neige qui tombe, le traîneau qui emporte la lettre)
        private readonly LettreMoteur _moteur = new LettreMoteur();
        private readonly UserControl _decor = new UserControl { IsHitTestVisible = false };
        private readonly VecToile _toile;
        private bool _enCartes, _attendLeDepart;
        private readonly List<Voeu> _voeux = new List<Voeu>();
        private readonly string[] _mots = new string[3];
        private readonly string _prenom;
        private List<string> _pages = new List<string>(), _jouets = new List<string>();
        /// <summary>Le nombre de pages à feuilleter : six jouets détourés par page, ou les pages du catalogue.</summary>
        private int NbPages => _enCartes ? (_jouets.Count + 5) / 6 : _pages.Count;
        private int _numero;
        private BitmapSource _image;
        private FrameworkElement _papier, _voile;
        private static readonly FontFamily Main = new FontFamily("Segoe Print, Comic Sans MS, Segoe UI");
        private static readonly Brush Encre = new SolidColorBrush(Color.FromRgb(0x2A, 0x2A, 0x5A));

        private static readonly (string Question, (string Icone, string Mot, string Phrase)[] Choix)[] Questions =
        {
            ("Cette année, j'ai été…", new[] { ("😇", "très sage", "très sage"), ("🙂", "sage", "sage"), ("😜", "presque sage", "presque sage") }),
            ("Ce que je préfère à Noël…", new[] { ("🎄", "le sapin", "le sapin"), ("🍫", "les chocolats", "les chocolats"), ("❄️", "la neige", "la neige"), ("🎶", "les chansons", "les chansons") }),
            ("Pour toi et tes rennes, je prépare…", new[] { ("🍪", "du lait et des biscuits", "du lait et des biscuits"), ("🥕", "des carottes", "des carottes"), ("🖍️", "un dessin", "un dessin") }),
        };
        private static readonly (string, string)[] Jouets =
        {
            ("🧸", "un nounours"), ("🚂", "un train"), ("🚗", "une voiture"), ("🪀", "un yoyo"), ("🎨", "de la peinture"), ("⚽", "un ballon"),
            ("🧩", "un puzzle"), ("🎸", "une guitare"), ("🚲", "un vélo"), ("📚", "des livres"), ("🪁", "un cerf-volant"), ("🤖", "un robot"),
        };

        public LetterGame(Action celebrate)
        {
            _fete = celebrate;
            _prenom = (Settings.Load().ChildName ?? "").Trim();
            var fond = new Grid { Background = new SolidColorBrush(Color.FromRgb(0x05, 0x08, 0x22)) };
            _toile = new VecToile(_decor, _moteur, null, nameof(LetterGame), null, incruste: true);
            _moteur.Demande = quoi => { if (quoi == "partie") Dispatcher.BeginInvoke(new Action(() => { if (_attendLeDepart) { _attendLeDepart = false; Partie(); } })); };
            fond.Children.Add(_decor);
            fond.Children.Add(new Viewbox { Stretch = Stretch.Uniform, Child = _scene });
            Content = fond;
            Loaded += (s, e) => Debut();
            Unloaded += (s, e) => { if (_voile != null && ReferenceEquals(GazeTargets.ModalRoot, _voile)) GazeTargets.ModalRoot = null; try { Speech.Stop(); } catch { } };
        }

        /// <summary>La lettre se montre avec le calendrier de l'Avent : du 24 novembre au 25 décembre.</summary>
        public static bool EnSaison(DateTime d) => AventGame.EnSaison(d);

        // ------------------------------------------------------------------
        //  Ce qui est retenu d'une fois sur l'autre
        // ------------------------------------------------------------------
        private static string Dossier => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux", "lettre-" + DateTime.Now.Year);
        private static string FichierEtat => Path.Combine(Dossier, "etat.txt");
        private static Dictionary<string, string> LitEtat()
        {
            var d = new Dictionary<string, string>();
            try { if (File.Exists(FichierEtat)) foreach (var l in File.ReadAllLines(FichierEtat)) { int i = l.IndexOf('='); if (i > 0) d[l.Substring(0, i)] = l.Substring(i + 1); } }
            catch (Exception ex) { Log.Write("lettre", "Lecture : " + ex.Message); }
            return d;
        }

        private void Debut()
        {
            var etat = LitEtat();
            if (etat.TryGetValue("envoyee", out var jour) && DateTime.TryParseExact(jour, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var quand))
            {
                etat.TryGetValue("sage", out _mots[0]); etat.TryGetValue("prefere", out _mots[1]); etat.TryGetValue("offre", out _mots[2]);
                int n = etat.TryGetValue("voeux", out var v) && int.TryParse(v, out int k) ? k : 0;
                if (DateTime.Today > quand.Date) Reponse(n); else Partie();
            }
            else MontreCatalogue();
        }

        // ------------------------------------------------------------------
        //  Les petits outils d'écran
        // ------------------------------------------------------------------
        private void Efface() { _scene.Children.Clear(); _scene.Children.Add(_fx); }
        private static TextBlock Texte(string t, double taille, Brush couleur = null, bool gras = true) => new TextBlock
        {
            Text = t, FontSize = taille, FontWeight = gras ? FontWeights.ExtraBold : FontWeights.SemiBold, Foreground = couleur ?? Brushes.White,
            TextWrapping = TextWrapping.Wrap, TextAlignment = TextAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center,
        };
        private static Button Bouton(string icone, string mot, double largeur, double hauteur, Action clic)
        {
            var b = MenuKit.GameTile(icone, mot);
            b.Width = largeur; b.Height = hauteur; b.Margin = new Thickness(10);
            b.Click += (s, e) => { SoundFx.PopSound(); clic(); };
            return b;
        }
        private FrameworkElement VueDuVoeu(Voeu v, double taille)
        {
            FrameworkElement dedans = v.Image != null
                ? (FrameworkElement)new Image { Source = v.Image, Width = taille, Height = taille, Stretch = Stretch.Uniform }
                : new Viewbox { Width = taille, Height = taille, Child = Art.ForEmoji(v.Emoji, 120) };
            return new Border { Background = Brushes.White, BorderBrush = Brushes.White, BorderThickness = new Thickness(6), CornerRadius = new CornerRadius(8), Margin = new Thickness(8), Child = dedans,
                Effect = null, RenderTransformOrigin = new Point(.5, .5) };
        }

        // ------------------------------------------------------------------
        //  1. Le catalogue : on feuillette, on regarde un jouet, les ciseaux le découpent
        // ------------------------------------------------------------------
        private void MontreCatalogue()
        {
            Efface();
            CatalogueJouets.ImporteLotTelecharge();      // un lot de jouets tout prêt, simplement téléchargé sur la tablette
            var aFaire = CatalogueJouets.PdfADecouper();
            if (aFaire.Count > 0)
            {
                var attente = Texte("Je prépare le catalogue…", 54);
                attente.VerticalAlignment = VerticalAlignment.Center;
                _scene.Children.Add(attente);
                CatalogueJouets.Decoupe((i, n) => Dispatcher.BeginInvoke(new Action(() => attente.Text = "Je prépare le catalogue… page " + i + " sur " + n)),
                                  n => Dispatcher.BeginInvoke(new Action(MontreCatalogue)));
                return;
            }
            CatalogueJouets.OuvreLotMaisonRetenu();      // un catalogue plus récent livré avec une mise à jour : le code est déjà connu ici
            _jouets = CatalogueJouets.Jouets();
            _pages = CatalogueJouets.Pages();
            // un vrai catalogue (des pages et leurs zones) passe avant les cartes de jouets détourés
            _enCartes = _jouets.Count > 0 && !CatalogueJouets.AvecZones(_pages);
            if (_enCartes) _pages = new List<string>();
            if (_numero >= NbPages) _numero = 0;

            var grille = new Grid();
            grille.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1120) });
            grille.ColumnDefinitions.Add(new ColumnDefinition());
            _scene.Children.Add(grille);

            // à droite : ma liste, les pages, « j'ai fini »
            var droite = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Margin = new Thickness(0, 0, 14, 0) };
            Grid.SetColumn(droite, 1); grille.Children.Add(droite);
            droite.Children.Add(Texte("Ma lettre au Père Noël", 34));
            droite.Children.Add(Texte(_voeux.Count + " sur " + Max, 26, new SolidColorBrush(Color.FromRgb(0xFF, 0xE0, 0x8A))));
            var liste = new WrapPanel { HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 6, 0, 6), MaxWidth = 450 };
            foreach (var v in _voeux) liste.Children.Add(VueDuVoeu(v, 108));
            droite.Children.Add(liste);

            if (NbPages > 0)
            {
                var tourne = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
                tourne.Children.Add(Bouton("⬅️", "Avant", 200, 170, () => Tourne(-1)));
                tourne.Children.Add(Bouton("➡️", "Après", 200, 170, () => Tourne(1)));
                droite.Children.Add(tourne);
                var bas = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
                bas.Children.Add(Bouton("⏩", "Plus loin", 200, 170, () => Tourne(5)));
                if (_voeux.Count > 0) bas.Children.Add(Bouton("✅", "J'ai fini", 200, 170, () => Mots(0)));
                droite.Children.Add(bas);
                droite.Children.Add(Texte("Page " + (_numero + 1) + " sur " + NbPages, 22, new SolidColorBrush(Color.FromRgb(0xC9, 0xD6, 0xFF)), false));
            }
            else if (_voeux.Count > 0) droite.Children.Add(Bouton("✅", "J'ai fini", 300, 190, () => Mots(0)));

            // pour l'adulte seulement (appui au doigt ou à la souris, jamais le regard) : ajouter un catalogue
            var ajoute = new Button { Content = "📄 Ajouter un catalogue (PDF, photos, ou lot de jouets .zip)", FontSize = 18, Padding = new Thickness(14, 8, 14, 8), Margin = new Thickness(0, 14, 0, 0), HorizontalAlignment = HorizontalAlignment.Center, Opacity = .8 };
            GazeTargets.SetParentOnly(ajoute, true);
            ajoute.Click += (s, e) => AjouteUnCatalogue();
            droite.Children.Add(ajoute);
            // le catalogue de la maison, livré chiffré avec l'application : l'adulte tape son code une fois
            if (CatalogueJouets.LotMaisonAOuvrir)
            {
                var cle = new Button { Content = "🔑 J'ai un code", FontSize = 18, Padding = new Thickness(14, 8, 14, 8), Margin = new Thickness(0, 10, 0, 0), HorizontalAlignment = HorizontalAlignment.Center, Opacity = .8 };
                GazeTargets.SetParentOnly(cle, true);
                cle.Click += (s, e) => DemandeLeCode();
                droite.Children.Add(cle);
            }

            // à gauche : six jouets détourés, ou la page du catalogue (ou, sans catalogue, des jouets dessinés)
            if (_enCartes)
            {
                var cartes = new UniformGrid { Columns = 3, Rows = 2, Margin = new Thickness(20, 14, 10, 14) };
                for (int k = _numero * 6; k < Math.Min(_jouets.Count, _numero * 6 + 6); k++)
                {
                    var image = CatalogueJouets.Charge(_jouets[k], 0);
                    if (image == null) continue;
                    var carte = new Button
                    {
                        Style = (Style)Application.Current.Resources["MenuTile"], Margin = new Thickness(10), Background = Brushes.White,
                        Content = new Image { Source = image, Stretch = Stretch.Uniform, Margin = new Thickness(14) },
                    };
                    carte.Click += (s, e) => { SoundFx.PopSound(); DemandeSiVeut(image, null); };
                    cartes.Children.Add(carte);
                }
                grille.Children.Add(cartes);
                Speech.Say(_voeux.Count == 0 ? "Voici les jouets ! Regarde celui que tu voudrais." : "Encore un ? Ou alors regarde : j'ai fini.");
                return;
            }
            if (_pages.Count == 0)
            {
                var jouets = new UniformGrid { Columns = 4, Margin = new Thickness(20), VerticalAlignment = VerticalAlignment.Center };
                foreach (var (emoji, nom) in Jouets)
                {
                    string e2 = emoji, n2 = nom;
                    var b = Bouton(emoji, nom, 250, 240, () => Ajoute(new Voeu { Emoji = e2 }, n2));
                    jouets.Children.Add(b);
                }
                grille.Children.Add(jouets);
                Speech.Say(_voeux.Count == 0 ? "Écrivons au Père Noël ! Regarde le jouet que tu voudrais." : "Encore un ? Ou alors regarde : j'ai fini.");
                return;
            }
            _image = CatalogueJouets.Charge(_pages[_numero]);
            if (_image == null) { grille.Children.Add(Texte("Cette page ne s'ouvre pas.", 30)); return; }
            var zones = CatalogueJouets.Zones(_pages[_numero]);
            double pl = _image.PixelWidth, ph = _image.PixelHeight;
            var feuille = new Grid { Width = pl, Height = ph };
            var page = new Image { Source = _image, Stretch = Stretch.Fill };
            feuille.Children.Add(page);
            if (zones.Count > 0)
            {
                // chaque jouet de la page est une cible : on le regarde, il se découpe le long de ses pointillés
                var dessus = new Canvas();
                foreach (var z in zones)
                {
                    var zone = z;
                    double l = z.L * pl, h = z.H * ph;
                    var cible = new Button { Width = l, Height = h, Template = ModeleDeZone(z.Rond ? Math.Min(l, h) / 2 : Math.Min(l, h) * .1), Cursor = System.Windows.Input.Cursors.Hand, Focusable = false };
                    Canvas.SetLeft(cible, z.X * pl); Canvas.SetTop(cible, z.Y * ph);
                    cible.Click += (s, e) => { SoundFx.PopSound(); var morceau = CatalogueJouets.Decoupe(_image, zone); if (morceau != null) DemandeSiVeut(morceau, null); };
                    dessus.Children.Add(cible);
                }
                feuille.Children.Add(dessus);
            }
            else
            {
                // une page sans zones (un catalogue photographié par la famille) : un carré se découpe là où l'on regarde
                page.Cursor = System.Windows.Input.Cursors.Hand;
                page.MouseLeftButtonUp += (s, e) =>
                {
                    if (_image == null || page.ActualWidth < 10) return;
                    var p = e.GetPosition(page);
                    Propose(p.X / page.ActualWidth, p.Y / page.ActualHeight, false);
                };
            }
            var cadre = new Border { Margin = new Thickness(20, 14, 20, 14), Background = Brushes.White, BorderBrush = Brushes.White, BorderThickness = new Thickness(6), CornerRadius = new CornerRadius(10),
                HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center, Child = new Viewbox { Stretch = Stretch.Uniform, Child = feuille },
                Effect = new System.Windows.Media.Effects.DropShadowEffect { BlurRadius = 30, ShadowDepth = 8, Opacity = .55, Color = Color.FromRgb(0x05, 0x08, 0x22) } };
            grille.Children.Add(cadre);
            Speech.Say(_voeux.Count == 0 ? "Voici le catalogue ! Regarde le jouet que tu voudrais." : "Encore un ? Ou alors regarde : j'ai fini.");
        }

        /// <summary>Une zone de la page : invisible (les pointillés du catalogue la montrent déjà), elle se dore quand on la vise.</summary>
        private static ControlTemplate ModeleDeZone(double rayon)
        {
            var modele = new ControlTemplate(typeof(Button));
            var bord = new FrameworkElementFactory(typeof(Border), "bord");
            bord.SetValue(Border.BackgroundProperty, Brushes.Transparent);
            bord.SetValue(Border.BorderBrushProperty, Brushes.Transparent);
            bord.SetValue(Border.BorderThicknessProperty, new Thickness(8));
            bord.SetValue(Border.CornerRadiusProperty, new CornerRadius(rayon));
            modele.VisualTree = bord;
            var survol = new Trigger { Property = UIElement.IsMouseOverProperty, Value = true };
            survol.Setters.Add(new Setter(Border.BorderBrushProperty, new SolidColorBrush(Color.FromRgb(0xFF, 0xC2, 0x2E)), "bord"));
            survol.Setters.Add(new Setter(Border.BackgroundProperty, new SolidColorBrush(Color.FromArgb(0x38, 0xFF, 0xE0, 0x8A)), "bord"));
            modele.Triggers.Add(survol);
            return modele;
        }

        private void Tourne(int pas)
        {
            if (NbPages == 0) return;
            _numero = ((_numero + pas) % NbPages + NbPages) % NbPages;
            MontreCatalogue();
        }

        private void AjouteUnCatalogue()
        {
            GazeGate.Push();
            try
            {
                var dlg = new Microsoft.Win32.OpenFileDialog { Title = "Le catalogue de jouets (PDF, images, ou lot de jouets .zip)", Filter = "Catalogue|*.pdf;*.jpg;*.jpeg;*.png;*.bmp;*.zip", Multiselect = true };
                if (dlg.ShowDialog() == true) { CatalogueJouets.Ajoute(dlg.FileNames); _numero = 0; MontreCatalogue(); }
            }
            catch (Exception ex) { Log.Write("lettre", "Ajout d'un catalogue : " + ex.Message); }
            finally { GazeGate.Pop(); }
        }

        /// <summary>Pour l'adulte : un pavé de chiffres (au doigt ou à la souris, jamais au regard) pour taper le code du catalogue de la maison.</summary>
        private void DemandeLeCode()
        {
            var voile = new Grid { Background = new SolidColorBrush(Color.FromArgb(0xE6, 0x08, 0x0C, 0x30)) };
            var colonne = new StackPanel { VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center };
            voile.Children.Add(colonne);
            colonne.Children.Add(Texte("🔑 Le code du catalogue", 40));
            string code = "";
            var affiche = Texte("", 50);
            var message = Texte("Tapez les 12 chiffres.", 24, new SolidColorBrush(Color.FromRgb(0xC9, 0xD6, 0xFF)), false);
            colonne.Children.Add(affiche); colonne.Children.Add(message);
            void Montre() => affiche.Text = string.Join("", Enumerable.Range(0, 12).Select(i => (i > 0 && i % 4 == 0 ? "   " : i > 0 ? " " : "") + (i < code.Length ? code[i].ToString() : "–")));
            Montre();
            void Ferme() { _scene.Children.Remove(voile); if (ReferenceEquals(GazeTargets.ModalRoot, voile)) GazeTargets.ModalRoot = null; }
            var pave = new UniformGrid { Columns = 3, Width = 420, Margin = new Thickness(0, 14, 0, 0) };
            Button Touche(string texte, Action action)
            {
                var b = new Button { Content = texte, FontSize = 34, Height = 84, Margin = new Thickness(6) };
                GazeTargets.SetParentOnly(b, true);
                b.Click += (s, e) => action();
                return b;
            }
            bool occupe = false;
            async void Valide()
            {
                if (occupe || code.Length == 0) return;
                occupe = true; message.Text = "Un instant…";
                string essai = code;
                bool ok = await System.Threading.Tasks.Task.Run(() => CatalogueJouets.OuvreLotMaison(essai));
                occupe = false;
                if (ok) { Ferme(); _numero = 0; MontreCatalogue(); }
                else { code = ""; Montre(); message.Text = "Ce n'est pas le bon code."; }
            }
            foreach (char c in "123456789") { char chiffre = c; pave.Children.Add(Touche(c.ToString(), () => { if (code.Length < 12) { code += chiffre; Montre(); } })); }
            pave.Children.Add(Touche("⌫", () => { if (code.Length > 0) { code = code.Substring(0, code.Length - 1); Montre(); } }));
            pave.Children.Add(Touche("0", () => { if (code.Length < 12) { code += '0'; Montre(); } }));
            pave.Children.Add(Touche("OK", Valide));
            colonne.Children.Add(pave);
            var annule = Touche("Annuler", Ferme); annule.FontSize = 22; annule.Height = 56; annule.Width = 200; annule.Margin = new Thickness(0, 12, 0, 0);
            colonne.Children.Add(annule);
            GazeTargets.ModalRoot = voile;
            _scene.Children.Add(voile);
        }

        /// <summary>Découpe un carré de la page autour du point regardé et le propose : « Tu veux ça ? »</summary>
        private void Propose(double u, double v, bool grand)
        {
            if (_image == null) return;
            int l = _image.PixelWidth, h = _image.PixelHeight;
            int cote = Math.Max(40, Math.Min(Math.Min(l, h), (int)(l * (grand ? .58 : .36))));
            int x = Math.Max(0, Math.Min(l - cote, (int)(u * l - cote / 2.0))), y = Math.Max(0, Math.Min(h - cote, (int)(v * h - cote / 2.0)));
            BitmapSource morceau;
            try { morceau = new CroppedBitmap(_image, new Int32Rect(x, y, cote, cote)); morceau.Freeze(); }
            catch (Exception ex) { Log.Write("lettre", "Découpage : " + ex.Message); return; }

            DemandeSiVeut(morceau, grand ? (Action)null : () => Propose(u, v, true));
        }

        /// <summary>« Tu veux ça ? » : le jouet en grand, et Oui, Non (et « Plus grand » pour un découpage dans une page).</summary>
        private void DemandeSiVeut(BitmapSource morceau, Action plusGrand)
        {
            var voile = new Grid { Background = new SolidColorBrush(Color.FromArgb(0xCC, 0x08, 0x0C, 0x30)) };
            var colonne = new StackPanel { VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center };
            voile.Children.Add(colonne);
            colonne.Children.Add(Texte("✂️ Tu veux ça ?", 46));
            var photo = new Border { Background = Brushes.White, BorderBrush = Brushes.White, BorderThickness = new Thickness(12), CornerRadius = new CornerRadius(12), Margin = new Thickness(0, 12, 0, 12), HorizontalAlignment = HorizontalAlignment.Center,
                RenderTransformOrigin = new Point(.5, .5), RenderTransform = new RotateTransform(-3), Child = new Image { Source = morceau, Width = 470, Height = 470, Stretch = Stretch.Uniform } };
            colonne.Children.Add(photo);
            var choix = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
            // tant que la question est posée, le regard ne vise que ses boutons
            void Ferme() { _scene.Children.Remove(voile); if (ReferenceEquals(GazeTargets.ModalRoot, voile)) GazeTargets.ModalRoot = null; }
            choix.Children.Add(Bouton("❌", "Non", 230, 190, Ferme));
            if (plusGrand != null) choix.Children.Add(Bouton("🔍", "Plus grand", 230, 190, () => { Ferme(); plusGrand(); }));
            choix.Children.Add(Bouton("💚", "Oui, je le veux !", 300, 190, () => { Ferme(); Ajoute(new Voeu { Image = morceau }, null); }));
            colonne.Children.Add(choix);
            _scene.Children.Add(voile);
            _voile = voile; GazeTargets.ModalRoot = voile;
            Speech.Say("Tu veux ça ?");
        }

        private void Ajoute(Voeu v, string nom)
        {
            _voeux.Add(v);
            if (_voeux.Count >= Max) { Speech.Say("Ta liste est pleine ! Maintenant, les mots de la lettre."); Mots(0); return; }
            MontreCatalogue();
            Speech.Say(nom != null ? "C'est noté : " + nom + " !" : "C'est noté !");
        }

        // ------------------------------------------------------------------
        //  2. Les mots de la lettre : trois phrases à finir
        // ------------------------------------------------------------------
        private void Mots(int i)
        {
            if (i >= Questions.Length) { MontreLettre(true); return; }
            Efface();
            var q = Questions[i];
            var colonne = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            _scene.Children.Add(colonne);
            colonne.Children.Add(Texte("Cher Père Noël,", 40, new SolidColorBrush(Color.FromRgb(0xFF, 0xE0, 0x8A))));
            colonne.Children.Add(Texte(q.Question, 58));
            var choix = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 30, 0, 0) };
            foreach (var c in q.Choix)
            {
                var c2 = c;
                choix.Children.Add(Bouton(c.Icone, c.Mot, 330, 300, () => { _mots[i] = c2.Phrase; Mots(i + 1); }));
            }
            colonne.Children.Add(choix);
            Speech.Say(q.Question);
        }

        // ------------------------------------------------------------------
        //  3. La lettre : on la relit, puis elle s'envole
        // ------------------------------------------------------------------
        private string TexteDeLaLettre(bool pourLaVoix)
        {
            string souhaits = _voeux.Count == 1 ? "ce cadeau" : "ces " + _voeux.Count + " cadeaux";
            return "Cher Père Noël,\n"
                 + "Cette année, j'ai été " + (_mots[0] ?? "sage") + ".\n"
                 + "Ce que je préfère à Noël, c'est " + (_mots[1] ?? "le sapin") + ".\n"
                 + (pourLaVoix ? "Pour Noël, j'aimerais beaucoup " + souhaits + ".\n" : "Pour Noël, j'aimerais beaucoup :\n");
        }
        private string FinDeLaLettre() => "Pour toi et tes rennes, je prépare " + (_mots[2] ?? "des carottes") + ".\nMerci Père Noël ! Gros bisous." + (_prenom.Length > 0 ? "\n" + _prenom : "");

        // un ornement dessiné (houx, nœud, timbre, sceau…) posé sur le papier : son origine se place depuis un bord
        private static Canvas Orne(string dessin, HorizontalAlignment h, VerticalAlignment v, double dx, double dy, double echelle = 1, double angle = 0, bool miroirX = false, bool miroirY = false)
        {
            var c = VecToile.Vignette(AventArt.Dessins[dessin], echelle, angle, miroirX, miroirY);
            c.HorizontalAlignment = h; c.VerticalAlignment = v;
            c.Margin = new Thickness(h == HorizontalAlignment.Left ? dx : 0, v == VerticalAlignment.Top ? dy : 0, h == HorizontalAlignment.Right ? dx : 0, v == VerticalAlignment.Bottom ? dy : 0);
            return c;
        }
        private static readonly Brush Rouge = new SolidColorBrush(Color.FromRgb(0xC2, 0x26, 0x1F));

        /// <summary>Le papier à lettres de Noël : un parchemin bordé de sucre d'orge, du houx aux quatre coins, un grand nœud,
        /// le timbre du pôle Nord et son cachet, un sceau de cire. La première ligne est écrite en grand, en rouge.</summary>
        private FrameworkElement Papier(string debut, IEnumerable<Voeu> voeux, string fin, string signature, bool duPereNoel = false)
        {
            var lignes = debut.TrimEnd('\n').Split(new[] { '\n' }, 2);
            var feuille = new StackPanel { Margin = new Thickness(66, 64, 66, 44) };
            feuille.Children.Add(new TextBlock { Text = lignes[0], FontFamily = Main, FontSize = 44, FontWeight = FontWeights.Bold, Foreground = Rouge, Margin = new Thickness(0, 0, 0, 6) });
            if (lignes.Length > 1) feuille.Children.Add(new TextBlock { Text = lignes[1], FontFamily = Main, FontSize = 29, Foreground = Encre, TextWrapping = TextWrapping.Wrap, LineHeight = 45, Margin = new Thickness(0, duPereNoel ? 52 : 0, 0, 0) });
            if (voeux != null)
            {
                // les jouets, collés comme des images découpées : un peu de travers, un bout de ruban adhésif doré
                var colles = new WrapPanel { HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 10, 0, 6) };
                int k = 0;
                foreach (var v in voeux)
                {
                    var vue = VueDuVoeu(v, 128); ((Border)vue).BorderBrush = Brushes.White;
                    vue.Effect = new System.Windows.Media.Effects.DropShadowEffect { BlurRadius = 10, ShadowDepth = 3, Opacity = .3, Color = Color.FromRgb(0x4A, 0x30, 0x10) };
                    var colle = new Grid { RenderTransformOrigin = new Point(.5, .5), RenderTransform = new RotateTransform(k % 2 == 0 ? -4 : 3) };
                    colle.Children.Add(vue);
                    colle.Children.Add(new Border { Width = 56, Height = 20, Background = new SolidColorBrush(Color.FromArgb(0xD8, 0xFF, 0xDD, 0x80)), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Top, RenderTransformOrigin = new Point(.5, .5), RenderTransform = new RotateTransform(k % 2 == 0 ? 5 : -4) });
                    colles.Children.Add(colle); k++;
                }
                feuille.Children.Add(colles);
            }
            feuille.Children.Add(new TextBlock { Text = fin, FontFamily = Main, FontSize = 29, Foreground = Encre, TextWrapping = TextWrapping.Wrap, LineHeight = 45 });
            var bas = new Grid { Margin = new Thickness(0, 4, 150, 0), MinHeight = duPereNoel ? 176 : 70 };
            if (duPereNoel)
            {
                // le portrait du Père Noël, dans un médaillon doré
                var medaillon = new Grid { Width = 172, Height = 172, HorizontalAlignment = HorizontalAlignment.Left };
                medaillon.Children.Add(new System.Windows.Shapes.Ellipse { Fill = new RadialGradientBrush(Color.FromRgb(0x4A, 0x5E, 0xC0), Color.FromRgb(0x14, 0x1C, 0x5C)), Stroke = new SolidColorBrush(Color.FromRgb(0xE0, 0xB4, 0x3C)), StrokeThickness = 5 });
                var portrait = VecToile.Vignette(AventArt.Dessins["a_pere_noel"], .9);
                portrait.Clip = new EllipseGeometry(new Point(2, -132), 90, 90);
                portrait.HorizontalAlignment = HorizontalAlignment.Left; portrait.VerticalAlignment = VerticalAlignment.Top; portrait.Margin = new Thickness(86 - 2 * .9, 86 + 132 * .9, 0, 0);
                medaillon.Children.Add(portrait);
                bas.Children.Add(medaillon);
            }
            if (!string.IsNullOrEmpty(signature)) bas.Children.Add(new TextBlock { Text = signature, FontFamily = Main, FontSize = 46, FontWeight = FontWeights.Bold, Foreground = Rouge, HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Center });
            feuille.Children.Add(bas);

            var coins = new Grid { Width = 900, RenderTransformOrigin = new Point(.5, .5) };
            var sucre = new LinearGradientBrush { MappingMode = BrushMappingMode.Absolute, StartPoint = new Point(0, 0), EndPoint = new Point(14, 14), SpreadMethod = GradientSpreadMethod.Repeat };
            sucre.GradientStops.Add(new GradientStop(Color.FromRgb(0xE0, 0x48, 0x3C), 0)); sucre.GradientStops.Add(new GradientStop(Color.FromRgb(0xE0, 0x48, 0x3C), .5));
            sucre.GradientStops.Add(new GradientStop(Colors.White, .5)); sucre.GradientStops.Add(new GradientStop(Colors.White, 1));
            coins.Children.Add(new Border { Background = new LinearGradientBrush(Color.FromRgb(0xFF, 0xFE, 0xF6), Color.FromRgb(0xFB, 0xEF, 0xD2), 90), BorderBrush = new SolidColorBrush(Color.FromRgb(0xE0, 0xB4, 0x3C)), BorderThickness = new Thickness(3), CornerRadius = new CornerRadius(16),
                Effect = new System.Windows.Media.Effects.DropShadowEffect { BlurRadius = 30, ShadowDepth = 9, Opacity = .55, Color = Color.FromRgb(0x05, 0x08, 0x22) } });
            coins.Children.Add(new Border { BorderBrush = sucre, BorderThickness = new Thickness(7), CornerRadius = new CornerRadius(12), Margin = new Thickness(13) });
            coins.Children.Add(new Border { BorderBrush = new SolidColorBrush(Color.FromRgb(0x2F, 0x94, 0x68)), BorderThickness = new Thickness(2), CornerRadius = new CornerRadius(8), Margin = new Thickness(26) });
            coins.Children.Add(feuille);
            coins.Children.Add(Orne("l_cachet", HorizontalAlignment.Right, VerticalAlignment.Top, 250, 98, 1, -8));
            coins.Children.Add(Orne("l_timbre", HorizontalAlignment.Right, VerticalAlignment.Top, 116, 114, 1, 6));
            coins.Children.Add(Orne("l_houx", HorizontalAlignment.Left, VerticalAlignment.Top, 22, 22));
            coins.Children.Add(Orne("l_houx", HorizontalAlignment.Right, VerticalAlignment.Top, 22, 22, 1, 0, true));
            coins.Children.Add(Orne("l_houx", HorizontalAlignment.Left, VerticalAlignment.Bottom, 22, 22, 1, 0, false, true));
            coins.Children.Add(Orne("l_houx", HorizontalAlignment.Right, VerticalAlignment.Bottom, 22, 22, 1, 0, true, true));
            coins.Children.Add(Orne("l_noeud", HorizontalAlignment.Center, VerticalAlignment.Top, 0, 30, .9));
            coins.Children.Add(Orne("l_sceau", HorizontalAlignment.Right, VerticalAlignment.Bottom, 118, 128, 1.1, -8));
            coins.Children.Add(Orne("l_paillette", HorizontalAlignment.Left, VerticalAlignment.Top, 470, 86, .9));
            coins.Children.Add(Orne("l_paillette", HorizontalAlignment.Left, VerticalAlignment.Top, 506, 112, .5));
            return coins;
        }

        private void MontreLettre(bool lit)
        {
            Efface();
            var grille = new Grid();
            grille.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1000) });
            grille.ColumnDefinitions.Add(new ColumnDefinition());
            _scene.Children.Add(grille);
            string fin = "Pour toi et tes rennes, je prépare " + (_mots[2] ?? "des carottes") + ".\nMerci Père Noël ! Gros bisous,";
            _papier = Papier(TexteDeLaLettre(false), _voeux, fin, _prenom);
            grille.Children.Add(new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, Margin = new Thickness(24, 16, 10, 16), Child = _papier });
            var droite = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            Grid.SetColumn(droite, 1); grille.Children.Add(droite);
            droite.Children.Add(Bouton("🔊", "Relire ma lettre", 340, 210, () => Speech.Say(TexteDeLaLettre(true) + FinDeLaLettre())));
            droite.Children.Add(Bouton("✉️", "Envoyer au Père Noël", 340, 230, Envoie));
            droite.Children.Add(Bouton("✂️", "Changer mes jouets", 340, 190, () => { _voeux.Clear(); MontreCatalogue(); }));
            // pour l'adulte (au doigt ou à la souris, jamais au regard) : l'adresse pour la réponse, et l'impression pour la poster pour de bon
            droite.Children.Add(BoutonAdulte("🏠 Notre adresse, pour la réponse", () => DemandeAdresse(null)));
            droite.Children.Add(BoutonAdulte("🖨️ Imprimer la lettre et les étiquettes", () => { var image = ImageDuPapier(); if (image != null) Imprime(image); }));
            if (lit) Speech.Say("Voici ta lettre. " + TexteDeLaLettre(true) + FinDeLaLettre());
        }

        private void Envoie()
        {
            // la lettre, et ses deux pages à imprimer, sont gardées dans les Images de la tablette : pour la poster pour de bon
            Enregistre(ImageDuPapier());
            try
            {
                Directory.CreateDirectory(Dossier);
                File.WriteAllLines(FichierEtat, new[] { "envoyee=" + DateTime.Today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), "sage=" + _mots[0], "prefere=" + _mots[1], "offre=" + _mots[2], "voeux=" + _voeux.Count });
            }
            catch (Exception ex) { Log.Write("lettre", "Écriture : " + ex.Message); }

            // la lettre se replie ; son enveloppe s'envole dans le ciel, le traîneau du Père Noël passe et l'emporte
            double cx = 520, cy = 450;
            try { var centre = _papier.TransformToAncestor(_scene).Transform(new Point(_papier.ActualWidth / 2, _papier.ActualHeight / 2)); cx = centre.X; cy = centre.Y; } catch { }
            var taille = new ScaleTransform(1, 1);
            _papier.RenderTransformOrigin = new Point(.5, .5); _papier.RenderTransform = taille;
            var duree = TimeSpan.FromSeconds(.7);
            var doux = new CubicEase { EasingMode = EasingMode.EaseIn };
            taille.BeginAnimation(ScaleTransform.ScaleXProperty, new DoubleAnimation(1, .12, duree) { EasingFunction = doux });
            var plie = new DoubleAnimation(1, .12, duree) { EasingFunction = doux };
            plie.Completed += (s, e) =>
            {
                Efface();
                _attendLeDepart = true;
                _moteur.Envoie(cx, cy);
                // si le décor ne répondait pas, on n'attend pas pour rien
                var garde = new System.Windows.Threading.DispatcherTimer { Interval = TimeSpan.FromSeconds(8) };
                garde.Tick += (s2, e2) => { garde.Stop(); if (_attendLeDepart) { _attendLeDepart = false; Partie(); } };
                garde.Start();
            };
            taille.BeginAnimation(ScaleTransform.ScaleYProperty, plie);
            _papier.BeginAnimation(OpacityProperty, new DoubleAnimation(1, .2, duree));
            Speech.Say("Ta lettre s'envole vers le pôle Nord ! Regarde : le Père Noël l'attrape au passage.");
            try { _fete?.Invoke(); } catch { }
        }

        // ------------------------------------------------------------------
        //  Pour la poster pour de bon : l'adresse de la famille, les pages à imprimer
        // ------------------------------------------------------------------
        private static string DossierImages => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyPictures), "Eyzi");
        private static string FichierImage => Path.Combine(DossierImages, "Lettre au Père Noël " + DateTime.Now.Year + ".png");
        private static string FichierAdresse => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux", "adresse-famille.txt");

        /// <summary>L'adresse de la famille (le nom de l'enfant, la rue, le code postal et la ville) : elle reste sur la tablette, elle ne sert qu'à l'impression.</summary>
        private string[] LitAdresse()
        {
            var a = new[] { _prenom, "", "" };
            try { if (File.Exists(FichierAdresse)) { var l = File.ReadAllLines(FichierAdresse); for (int i = 0; i < 3 && i < l.Length; i++) a[i] = l[i].Trim(); } }
            catch (Exception ex) { Log.Write("lettre", "Adresse : " + ex.Message); }
            return a;
        }

        private Button BoutonAdulte(string texte, Action clic)
        {
            var b = new Button { Content = texte, FontSize = 18, Padding = new Thickness(14, 8, 14, 8), Margin = new Thickness(6, 10, 6, 0), HorizontalAlignment = HorizontalAlignment.Center, Opacity = .85 };
            GazeTargets.SetParentOnly(b, true);
            b.Click += (s, e) => clic();
            return b;
        }

        /// <summary>Pour l'adulte : l'adresse où le Père Noël répondra. La Poste répond aux lettres qui portent, au dos de l'enveloppe, le nom et l'adresse de l'enfant.</summary>
        private void DemandeAdresse(Action apres)
        {
            var voile = new Grid { Background = new SolidColorBrush(Color.FromArgb(0xEE, 0x08, 0x0C, 0x30)) };
            var colonne = new StackPanel { VerticalAlignment = VerticalAlignment.Top, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 60, 0, 0), Width = 760 };
            voile.Children.Add(colonne);
            colonne.Children.Add(Texte("🏠 Notre adresse, pour la réponse du Père Noël", 34));
            colonne.Children.Add(Texte("Elle sera imprimée sur l'étiquette à coller au dos de l'enveloppe : c'est elle qui permet au Père Noël de répondre. Elle reste sur cette tablette.", 20, new SolidColorBrush(Color.FromRgb(0xC9, 0xD6, 0xFF)), false));
            var adresse = LitAdresse();
            string[] titres = { "Le prénom et le nom de l'enfant", "Le numéro et la rue", "Le code postal et la ville" };
            var champs = new TextBox[3];
            for (int i = 0; i < 3; i++)
            {
                colonne.Children.Add(new TextBlock { Text = titres[i], FontSize = 20, Foreground = Brushes.White, Margin = new Thickness(0, 16, 0, 4) });
                champs[i] = new TextBox { Text = adresse[i], FontSize = 28, Padding = new Thickness(10, 6, 10, 6), MaxLength = 60 };
                GazeTargets.SetParentOnly(champs[i], true);
                colonne.Children.Add(champs[i]);
            }
            void Ferme() { _scene.Children.Remove(voile); if (ReferenceEquals(GazeTargets.ModalRoot, voile)) GazeTargets.ModalRoot = null; }
            var boutons = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 22, 0, 0) };
            var annule = BoutonAdulte("Annuler", Ferme); annule.FontSize = 24; annule.Width = 200;
            var garde = BoutonAdulte("Enregistrer", () =>
            {
                try { Directory.CreateDirectory(Path.GetDirectoryName(FichierAdresse)); File.WriteAllLines(FichierAdresse, champs.Select(c => (c.Text ?? "").Trim())); }
                catch (Exception ex) { Log.Write("lettre", "Adresse : " + ex.Message); }
                Ferme(); apres?.Invoke();
            });
            garde.FontSize = 24; garde.Width = 240; garde.FontWeight = FontWeights.Bold;
            boutons.Children.Add(annule); boutons.Children.Add(garde);
            colonne.Children.Add(boutons);
            GazeTargets.ModalRoot = voile; _voile = voile;
            _scene.Children.Add(voile);
            champs[adresse[1].Length == 0 ? 1 : 0].Focus();
        }

        /// <summary>Une image du papier à lettres tel qu'il est à l'écran (deux fois plus fine).</summary>
        private BitmapSource ImageDuPapier()
        {
            try
            {
                double l = _papier.ActualWidth, h = _papier.ActualHeight;
                if (l < 10 || h < 10) return null;
                var dessin = new DrawingVisual();
                using (var dc = dessin.RenderOpen()) dc.DrawRectangle(new VisualBrush(_papier), null, new Rect(0, 0, l, h));
                var image = new RenderTargetBitmap((int)(l * 2), (int)(h * 2), 192, 192, PixelFormats.Pbgra32);
                image.Render(dessin); image.Freeze();
                return image;
            }
            catch (Exception ex) { Log.Write("lettre", "Image de la lettre : " + ex.Message); return null; }
        }

        private const double PageL = 794, PageH = 1123;      // une feuille A4, en points d'écran
        private static readonly Brush Gris = new SolidColorBrush(Color.FromRgb(0x6A, 0x6A, 0x8A));
        private static TextBlock Ligne(string t, double taille, Brush couleur = null, bool gras = false) => new TextBlock { Text = t, FontFamily = Main, FontSize = taille, FontWeight = gras ? FontWeights.Bold : FontWeights.Normal, Foreground = couleur ?? Encre, TextWrapping = TextWrapping.Wrap };
        // un cadre en pointillés, à découper
        private static FrameworkElement Etiquette(string titre, FrameworkElement dedans, double largeur, double hauteur)
        {
            var g = new Grid { Width = largeur, Height = hauteur, Margin = new Thickness(8) };
            g.Children.Add(new System.Windows.Shapes.Rectangle { Stroke = Gris, StrokeThickness = 2, StrokeDashArray = new DoubleCollection { 5, 4 }, RadiusX = 12, RadiusY = 12 });
            g.Children.Add(new TextBlock { Text = "✂ " + titre, FontSize = 12, Foreground = Gris, Margin = new Thickness(14, 8, 0, 0) });
            dedans.VerticalAlignment = VerticalAlignment.Center; dedans.HorizontalAlignment = HorizontalAlignment.Center; dedans.Margin = new Thickness(18, 22, 18, 10);
            g.Children.Add(dedans);
            return g;
        }

        /// <summary>La première page à imprimer : la lettre, et dessous l'adresse où répondre.</summary>
        private FrameworkElement PageDeLaLettre(BitmapSource lettre)
        {
            var page = new Grid { Width = PageL, Height = PageH, Background = Brushes.White };
            var colonne = new StackPanel { Margin = new Thickness(38, 34, 38, 30) };
            page.Children.Add(colonne);
            colonne.Children.Add(new Image { Source = lettre, Stretch = Stretch.Uniform, MaxHeight = 850, HorizontalAlignment = HorizontalAlignment.Center });
            var a = LitAdresse();
            var cadre = new StackPanel();
            cadre.Children.Add(Ligne("Pour me répondre, voici mon adresse :", 17, Rouge, true));
            bool vide = a[1].Length == 0 && a[2].Length == 0;
            cadre.Children.Add(Ligne(a[0].Length > 0 ? a[0] : "…………………………………………", 21));
            cadre.Children.Add(Ligne(vide ? "…………………………………………" : a[1], 21));
            cadre.Children.Add(Ligne(vide ? "…………………………………………" : a[2], 21));
            colonne.Children.Add(new Border { BorderBrush = Rouge, BorderThickness = new Thickness(2), CornerRadius = new CornerRadius(12), Padding = new Thickness(20, 12, 20, 12), Margin = new Thickness(40, 18, 40, 0), Child = cadre });
            return page;
        }

        /// <summary>La seconde page : comment la poster, et les deux étiquettes à coller sur l'enveloppe.</summary>
        private FrameworkElement PageDeLEnveloppe()
        {
            var page = new Grid { Width = PageL, Height = PageH, Background = Brushes.White };
            var colonne = new StackPanel { Margin = new Thickness(60, 70, 60, 40) };
            page.Children.Add(colonne);
            page.Children.Add(Orne("l_houx", HorizontalAlignment.Left, VerticalAlignment.Top, 26, 26));
            page.Children.Add(Orne("l_houx", HorizontalAlignment.Right, VerticalAlignment.Top, 26, 26, 1, 0, true));
            page.Children.Add(Orne("l_sceau", HorizontalAlignment.Right, VerticalAlignment.Bottom, 90, 130, 1, -8));
            colonne.Children.Add(new TextBlock { Text = "Pour poster la lettre au Père Noël", FontFamily = Main, FontSize = 32, FontWeight = FontWeights.Bold, Foreground = Rouge, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 0, 0, 18) });
            string[] etapes =
            {
                "1.  Plie la lettre et glisse-la dans une enveloppe.",
                "2.  Découpe l'étiquette « Père Noël » et colle-la sur le devant de l'enveloppe (ou recopie l'adresse).",
                "3.  Découpe l'étiquette avec ton adresse et colle-la au dos : c'est elle qui permet au Père Noël de te répondre.",
                "4.  Pas besoin de timbre ! Poste l'enveloppe dans n'importe quelle boîte aux lettres, avant la mi-décembre.",
            };
            foreach (var e in etapes) { var l = Ligne(e, 21); l.Margin = new Thickness(0, 0, 0, 12); l.LineHeight = 32; colonne.Children.Add(l); }

            var devant = new StackPanel();
            devant.Children.Add(new TextBlock { Text = "PÈRE NOËL", FontFamily = Main, FontSize = 40, FontWeight = FontWeights.Bold, Foreground = Rouge, HorizontalAlignment = HorizontalAlignment.Center });
            devant.Children.Add(new TextBlock { Text = "1 rue du Ciel Étoilé", FontFamily = Main, FontSize = 30, Foreground = Encre, HorizontalAlignment = HorizontalAlignment.Center });
            devant.Children.Add(new TextBlock { Text = "PÔLE NORD", FontFamily = Main, FontSize = 34, FontWeight = FontWeights.Bold, Foreground = Encre, HorizontalAlignment = HorizontalAlignment.Center });
            var grande = Etiquette("à coller sur le devant de l'enveloppe", devant, 560, 230);
            grande.HorizontalAlignment = HorizontalAlignment.Center; grande.Margin = new Thickness(0, 20, 0, 8);
            colonne.Children.Add(grande);

            var a = LitAdresse();
            bool vide = a[1].Length == 0 && a[2].Length == 0;
            var dos = new StackPanel();
            dos.Children.Add(Ligne("De la part de :", 16, Gris));
            dos.Children.Add(Ligne(a[0].Length > 0 ? a[0] : "……………………………………", 26, Encre, true));
            dos.Children.Add(Ligne(vide ? "……………………………………" : a[1], 24));
            dos.Children.Add(Ligne(vide ? "……………………………………" : a[2], 24));
            var petite = Etiquette("à coller au dos de l'enveloppe", dos, 560, 210);
            petite.HorizontalAlignment = HorizontalAlignment.Center; petite.Margin = new Thickness(0, 8, 0, 18);
            colonne.Children.Add(petite);

            var note = Ligne("En France, c'est le secrétariat du Père Noël de La Poste qui reçoit les lettres et qui y répond. Il lui faut le nom et l'adresse de l'enfant, au dos de l'enveloppe. Il ferme vers la mi-décembre : mieux vaut poster la lettre tôt.", 15, Gris);
            note.Margin = new Thickness(0, 0, 150, 0); note.LineHeight = 22;
            colonne.Children.Add(note);
            return page;
        }

        // met une page en place hors de l'écran, à la taille voulue, pour la peindre ou l'imprimer
        private static void Installe(FrameworkElement page, double largeur, double hauteur)
        {
            page.Measure(new Size(largeur, hauteur)); page.Arrange(new Rect(0, 0, largeur, hauteur)); page.UpdateLayout();
        }
        private static void EcritPng(FrameworkElement page, string fichier)
        {
            Installe(page, PageL, PageH);
            var image = new RenderTargetBitmap((int)(PageL * 2), (int)(PageH * 2), 192, 192, PixelFormats.Pbgra32);
            image.Render(page);
            var png = new PngBitmapEncoder(); png.Frames.Add(BitmapFrame.Create(image));
            using (var f = File.Create(fichier)) png.Save(f);
        }

        /// <summary>Garde la lettre dans les Images de la tablette (dossier Eyzi) : l'image du papier, et les deux pages prêtes à imprimer.</summary>
        private void Enregistre(BitmapSource lettre)
        {
            if (lettre == null) return;
            try
            {
                Directory.CreateDirectory(DossierImages);
                var png = new PngBitmapEncoder(); png.Frames.Add(BitmapFrame.Create(lettre));
                using (var f = File.Create(FichierImage)) png.Save(f);
                string nom = Path.Combine(DossierImages, "Lettre au Père Noël " + DateTime.Now.Year + " - à imprimer ");
                EcritPng(PageDeLaLettre(lettre), nom + "1 (la lettre).png");
                EcritPng(PageDeLEnveloppe(), nom + "2 (l'enveloppe).png");
            }
            catch (Exception ex) { Log.Write("lettre", "Image de la lettre : " + ex.Message); }
        }

        /// <summary>Pour l'adulte : imprime la lettre, puis la page des étiquettes de l'enveloppe. Sans adresse encore, on la demande d'abord.</summary>
        private void Imprime(BitmapSource lettre)
        {
            var a = LitAdresse();
            if (a[1].Length == 0 && a[2].Length == 0 && !_adresseDemandee) { _adresseDemandee = true; DemandeAdresse(() => Imprime(lettre)); return; }
            Enregistre(lettre);
            GazeGate.Push();
            try
            {
                var imprimante = new PrintDialog();
                if (imprimante.ShowDialog() != true) return;
                foreach (var page in new[] { PageDeLaLettre(lettre), PageDeLEnveloppe() })
                {
                    double k = Math.Min(imprimante.PrintableAreaWidth / PageL, imprimante.PrintableAreaHeight / PageH);
                    page.LayoutTransform = new ScaleTransform(k, k);
                    Installe(page, imprimante.PrintableAreaWidth, imprimante.PrintableAreaHeight);
                    imprimante.PrintVisual(page, "Lettre au Père Noël");
                }
            }
            catch (Exception ex) { Log.Write("lettre", "Impression : " + ex.Message); MessageBox.Show("Impression impossible : " + ex.Message + "\n\nLes deux pages sont aussi dans les Images de la tablette, dossier Eyzi.", "Lettre au Père Noël"); }
            finally { GazeGate.Pop(); }
        }
        private bool _adresseDemandee;

        /// <summary>La lettre est partie : on attend la réponse.</summary>
        private void Partie()
        {
            Efface();
            var colonne = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            _scene.Children.Add(colonne);
            var enveloppe = new Grid { Width = 300, Height = 220 };
            enveloppe.Children.Add(Orne("l_enveloppe", HorizontalAlignment.Center, VerticalAlignment.Center, 0, 0, 1.3, -6));
            colonne.Children.Add(enveloppe);
            colonne.Children.Add(Texte("Ta lettre est partie au pôle Nord !", 60));
            colonne.Children.Add(Texte("Le Père Noël va la lire. Reviens demain : il t'aura peut-être répondu.", 32, new SolidColorBrush(Color.FromRgb(0xC9, 0xD6, 0xFF)), false));
            var choix = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 26, 0, 0) };
            choix.Children.Add(Bouton("✏️", "Refaire ma lettre", 340, 210, Recommence));
            colonne.Children.Add(choix);
            if (File.Exists(FichierImage))
            {
                colonne.Children.Add(Texte("Pour qu'elle parte vraiment par la poste : imprimez-la, avec ses étiquettes pour l'enveloppe.", 22, new SolidColorBrush(Color.FromRgb(0xC9, 0xD6, 0xFF)), false));
                var adulte = new StackPanel { Orientation = Orientation.Horizontal, HorizontalAlignment = HorizontalAlignment.Center };
                adulte.Children.Add(BoutonAdulte("🏠 Notre adresse, pour la réponse", () => DemandeAdresse(null)));
                adulte.Children.Add(BoutonAdulte("🖨️ Imprimer la lettre et les étiquettes", () => { var image = CatalogueJouets.Charge(FichierImage, 0); if (image != null) Imprime(image); }));
                colonne.Children.Add(adulte);
            }
            Speech.Say("Ta lettre est partie au pôle Nord ! Le Père Noël va la lire. Reviens demain : il t'aura peut-être répondu.");
        }

        private void Recommence()
        {
            try { if (File.Exists(FichierEtat)) File.Delete(FichierEtat); } catch { }
            _voeux.Clear(); _mots[0] = _mots[1] = _mots[2] = null; _numero = 0;
            MontreCatalogue();
        }

        // ------------------------------------------------------------------
        //  4. La réponse du Père Noël (le lendemain) : elle ne promet rien
        // ------------------------------------------------------------------
        private void Reponse(int souhaits)
        {
            Efface();
            string texte = (_prenom.Length > 0 ? "Bonjour " + _prenom + ",\n" : "Bonjour,\n")
                + "J'ai bien reçu ta lettre, et elle m'a fait très plaisir.\n"
                + "Tu me dis que tu as été " + (_mots[0] ?? "sage") + " : bravo, continue comme ça !\n"
                + (souhaits > 1 ? "J'ai bien noté tes " + souhaits + " souhaits." : "J'ai bien noté ton souhait.")
                + " Mes lutins font de leur mieux, mais je ne peux pas tout promettre : il y a beaucoup d'enfants sur la Terre.\n"
                + "Merci pour " + (_mots[2] ?? "les carottes") + ", mes rennes adorent ça.\n"
                + "Je passerai dans la nuit du 24. Dors bien !";
            var grille = new Grid();
            grille.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1000) });
            grille.ColumnDefinitions.Add(new ColumnDefinition());
            _scene.Children.Add(grille);
            _papier = Papier(texte, null, "Joyeux Noël !", "Le Père Noël", true);
            _moteur.Passe();
            grille.Children.Add(new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, Margin = new Thickness(24, 16, 10, 16), Child = _papier });
            var droite = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            Grid.SetColumn(droite, 1); grille.Children.Add(droite);
            droite.Children.Add(Texte("📬 Le Père Noël t'a répondu !", 34));
            string voix = "Le Père Noël t'a répondu ! Je te lis sa lettre. " + texte + " Joyeux Noël ! Signé : le Père Noël.";
            droite.Children.Add(Bouton("🔊", "Relire la réponse", 340, 210, () => Speech.Say(voix)));
            droite.Children.Add(Bouton("✏️", "Refaire ma lettre", 340, 200, Recommence));
            Speech.Say(voix);
            try { _fete?.Invoke(); } catch { }
        }
    }
}

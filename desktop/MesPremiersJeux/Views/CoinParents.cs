using System;
using System.Collections.Generic;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux.Views
{
    /// <summary>
    /// 👋 LE COIN DES PARENTS. Un appui sur ⚙ : un petit menu (ajouter un souvenir, ajouter un proche, Eyzi sur mon
    /// téléphone, tous les réglages). Un deuxième appui sur ⚙ : l'administration, tout droit. Rien de plus à l'écran de
    /// l'enfant. Le menu et ses pages répondent au doigt et à la souris, jamais au regard (VraieMain), et se referment
    /// tout seuls. Le code d'accès parent, s'il y en a un, est demandé avant d'ouvrir une page.
    /// </summary>
    public sealed class CoinParents : Grid
    {
        private static readonly Brush Encre = Gele(0x2A, 0x1C, 0x4E), Gris = Gele(0x5F, 0x56, 0x78), Violet = Gele(0x7E, 0x3F, 0xF2), Lavande = Gele(0xF1, 0xEC, 0xFF),
            Pale = Gele(0xF8, 0xF5, 0xFF), Vert = Gele(0x1F, 0x7D, 0x3A), Soleil = Gele(0xFF, 0xF0, 0xC9), Menthe = Gele(0xD8, 0xF5, 0xDF), Mauve = Gele(0xED, 0xE8, 0xFA), Rose = Gele(0xFD, 0xE8, 0xE6);
        private static Brush Gele(byte r, byte g, byte b) { var x = new SolidColorBrush(Color.FromRgb(r, g, b)); x.Freeze(); return x; }

        private static readonly string[] Idees = { "Mamie", "Papi", "Maman", "Papa", "Tata", "Tonton", "Marraine", "Parrain", "Nounou" };

        /// <summary>Un petit « ＋ Ajouter » ailleurs dans l'application (Ma vie, les appels) ouvre une page : « souvenir », « proche » ou « telephone ».</summary>
        public static event Action<string> Demande;
        public static void Demander(string quoi) => Demande?.Invoke(quoi);

        /// <summary>Ouvrir l'administration ("" : la première page ; « motdepasse », « licence » : tout droit à ce qui manque).</summary>
        public event Action<string> Reglages;
        /// <summary>Quelque chose s'ouvre ou se ferme : (ouvert, avec une page qui prend tout l'écran).</summary>
        public event Action<bool, bool> Change;
        /// <summary>Un proche vient d'être ajouté : la tablette peut se mettre à l'attendre.</summary>
        public event Action Ajoute;
        public Func<Settings> LesReglages = () => null;
        public Func<bool> Code = () => true;
        public Action<string> Ouvrir = l => { };
        public Func<string, bool> Copier = l => false;

        private readonly DispatcherTimer _oubli = new DispatcherTimer();
        private string _page = "";                 // "", « menu », « souvenir », « proche », « photo », « telephone »
        private string _choisi, _aRetirer, _dit = "";
        private bool _premiere;
        private TextBox _nom;

        public bool MenuOuvert => _page == "menu";
        public bool Ouvert => _page.Length > 0;
        public string Page => _page;

        public CoinParents()
        {
            VraieMain.Filtrer(this);
            _oubli.Tick += (s, e) => Fermer();
            PreviewMouseDown += (s, e) => Relancer();
            PreviewKeyDown += (s, e) => Relancer();
        }

        /// <summary>Oublié ouvert, le coin se referme : l'enfant ne reste pas devant une page qui n'est pas pour lui.</summary>
        private void Relancer() { _oubli.Stop(); if (!Ouvert) return; _oubli.Interval = TimeSpan.FromSeconds(MenuOuvert ? 15 : 240); _oubli.Start(); }

        public void Fermer()
        {
            if (!Ouvert) return;
            _page = ""; _choisi = _aRetirer = null; _dit = ""; _premiere = false; _nom = null;
            _oubli.Stop();
            Children.Clear();                      // le QR code de la famille ne reste nulle part
            Change?.Invoke(false, false);
        }

        private void Poser(string page, UIElement contenu)
        {
            _page = page;
            Children.Clear();
            Children.Add(contenu);
            Gaze.GazeTargets.SetParentOnly(contenu, true);      // la carte seulement : autour du petit menu, le regard continue de marcher
            Emoji.FixTree(contenu);
            Relancer();
            Change?.Invoke(true, page != "menu");
        }

        // ------------------------------------------------------------------ le petit menu
        public void Menu()
        {
            var col = new StackPanel();
            var noms = Appels.Liste().Select(p => p.Nom).ToList();
            bool parler = Licence.HasModule(LesReglages(), "parler");
            col.Children.Add(Ligne("📖", "Ajouter un souvenir", "Des photos pour son cahier de vie", Soleil, () => Aller("souvenir")));
            col.Children.Add(Ligne("🪪", "Son passeport", "Sa famille, son école, ses goûts", Rose, () => Aller("passeport")));
            if (parler) col.Children.Add(Ligne("👵", "Ajouter un proche", noms.Count == 0 ? "Pour les appels vidéo" : string.Join(", ", noms), Menthe, () => Aller("proche")));
            col.Children.Add(Ligne("📱", "Eyzi sur mon téléphone", "Photos, appels, invitations", Mauve, () => Aller("telephone")));
            var tous = Bouton("⚙  Tous les réglages, et quitter", Brushes.White, Gris, () => { Fermer(); Reglages?.Invoke(""); }, 18);
            tous.HorizontalAlignment = HorizontalAlignment.Stretch; tous.Margin = new Thickness(0, 2, 0, 0);
            col.Children.Add(tous);
            var carte = Carte(col, 14);
            carte.Width = 410;
            carte.HorizontalAlignment = HorizontalAlignment.Right; carte.VerticalAlignment = VerticalAlignment.Top;
            carte.Margin = new Thickness(0, 102, 14, 0);
            Poser("menu", carte);
        }

        /// <summary>Ouvre une page (après le code parent, s'il y en a un).</summary>
        public void Aller(string quoi)
        {
            Fermer();
            if (!Code()) return;
            Montrer(quoi);
        }

        private void Montrer(string quoi)
        {
            if (quoi == "souvenir") Souvenir(); else if (quoi == "passeport") SonPasseport(); else if (quoi == "proche") Proche(); else if (quoi == "telephone") Telephone(); else Menu();
        }

        /// <summary>Le carnet a changé ailleurs (un proche invité depuis un téléphone) : la page suit, sans effacer un nom en train de s'écrire.</summary>
        public void Rafraichir() { if (_page == "proche" && string.IsNullOrEmpty(_nom?.Text)) Proche(); else if (_page == "photo") Photo(); }

        // ------------------------------------------------------------------ un proche
        private void Proche()
        {
            var l = Appels.Liste();
            var choisi = l.FirstOrDefault(p => p.Id == _choisi);
            var g = new Grid();
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(1, GridUnitType.Star) });
            g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(350) });

            var gauche = new DockPanel { Margin = new Thickness(0, 0, 28, 0) };
            var haut = new StackPanel(); DockPanel.SetDock(haut, Dock.Top); gauche.Children.Add(haut);
            haut.Children.Add(Texte("Qui ajoutez-vous ?", 21, Encre, FontWeights.Bold));
            var puces = new WrapPanel { Margin = new Thickness(0, 10, 0, 0) };
            // d'abord ceux que le passeport connaît déjà (leur photo suit toute seule), puis les noms habituels
            var connus = Gens.Tous().Where(g => g.Proche == null && g.Fiche != null && g.Fiche.Role != "chien" && g.Fiche.Role != "chat" && g.Nom.Length <= 24).OrderBy(g => g.Fiche.Rub == "famille" ? 0 : 1).ToList();
            foreach (var n in connus.Select(g => g.Nom).Concat(Idees.Where(i => !l.Any(p => MemeNom(p.Nom, i)) && !connus.Any(g => MemeNom(g.Nom, i) || QuiEstCe.Decouper(i).Role?.Cle == g.Fiche.Role))).Take(6)) { var nom = n; puces.Children.Add(Puce(nom, () => Ajouter(nom))); }
            haut.Children.Add(puces);
            var saisie = new DockPanel { Margin = new Thickness(0, 4, 0, 0) };
            var plus = Bouton("Ajouter", Violet, Brushes.White, () => Ajouter(_nom.Text)); plus.Margin = new Thickness(10, 0, 0, 0);
            DockPanel.SetDock(plus, Dock.Right); saisie.Children.Add(plus);
            _nom = new TextBox { FontSize = 20, MaxLength = 24, Height = 50, Padding = new Thickness(12, 0, 12, 0), VerticalContentAlignment = VerticalAlignment.Center, BorderBrush = Violet, BorderThickness = new Thickness(2), Foreground = Encre };
            _nom.KeyDown += (s, e) => { if (e.Key == Key.Enter) { e.Handled = true; Ajouter(_nom.Text); } };
            var fantome = Texte("Un autre prénom…", 20, Gris); fantome.IsHitTestVisible = false; fantome.VerticalAlignment = VerticalAlignment.Center; fantome.Margin = new Thickness(18, 0, 0, 0);
            _nom.TextChanged += (s, e) => fantome.Visibility = ((TextBox)s).Text.Length == 0 ? Visibility.Visible : Visibility.Collapsed;
            saisie.Children.Add(new Grid { Children = { _nom, fantome } });
            haut.Children.Add(saisie);

            if (l.Count > 0)
            {
                haut.Children.Add(Avec(Texte("Dans ses appels", 17, Gris, FontWeights.Bold), new Thickness(0, 16, 0, 4)));
                var liste = new StackPanel();
                foreach (var p in l)
                {
                    var qui = p;
                    var rang = new DockPanel { Margin = new Thickness(0, 0, 0, 6) };
                    if (_aRetirer == p.Id)
                    {
                        var non = Bouton("Le garder", Lavande, Encre, () => { _aRetirer = null; Proche(); }, 16); DockPanel.SetDock(non, Dock.Right); rang.Children.Add(non);
                        var oui = Bouton("Retirer", Rose, Gele(0xB0, 0x00, 0x20), () => { _aRetirer = null; if (_choisi == qui.Id) _choisi = null; Appels.Retirer(qui.Id, LesReglages()); Proche(); }, 16); DockPanel.SetDock(oui, Dock.Right); oui.Margin = new Thickness(0, 0, 8, 0); rang.Children.Add(oui);
                        rang.Children.Add(Milieu(Texte("Retirer " + p.Nom + " ? Son lien ne marchera plus.", 16, Encre, FontWeights.SemiBold)));
                    }
                    else
                    {
                        var tete = Rond(p.Nom, 48, () => { _choisi = qui.Id; Photo(); }); DockPanel.SetDock(tete, Dock.Left); rang.Children.Add(tete);
                        var x = Bouton("✕", Brushes.White, Gris, () => { _aRetirer = qui.Id; Proche(); }, 16); x.ToolTip = "Retirer " + p.Nom; System.Windows.Automation.AutomationProperties.SetName(x, "Retirer " + p.Nom); DockPanel.SetDock(x, Dock.Right); rang.Children.Add(x);
                        var m = Bouton("💬  Son message", p.Id == _choisi ? Violet : Lavande, p.Id == _choisi ? Brushes.White : Encre, () => { _choisi = qui.Id; _dit = ""; Proche(); }, 16); m.Margin = new Thickness(0, 0, 6, 0); DockPanel.SetDock(m, Dock.Right); rang.Children.Add(m);
                        var ph = Bouton("📷  Sa photo", Lavande, Encre, () => { _choisi = qui.Id; Photo(); }, 16); ph.Margin = new Thickness(0, 0, 6, 0); DockPanel.SetDock(ph, Dock.Right); rang.Children.Add(ph);
                        var np = Milieu(Texte(p.Nom, 20, Encre, FontWeights.Bold)); np.TextWrapping = TextWrapping.NoWrap; np.TextTrimming = TextTrimming.CharacterEllipsis; rang.Children.Add(np);
                    }
                    liste.Children.Add(rang);
                }
                gauche.Children.Add(new ScrollViewer { Content = liste, VerticalScrollBarVisibility = ScrollBarVisibility.Auto, PanningMode = PanningMode.VerticalOnly });
            }
            g.Children.Add(gauche);

            var droite = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            if (choisi == null)
            {
                droite.Children.Add(new ContentControl { Content = Art.Visual("", "💬", 90), Focusable = false, HorizontalAlignment = HorizontalAlignment.Center });
                droite.Children.Add(Avec(Texte("Choisissez un nom : le message à lui envoyer apparaît ici, déjà écrit.", 19, Gris, FontWeights.SemiBold, TextAlignment.Center), new Thickness(0, 14, 0, 0)));
            }
            else
            {
                droite.Children.Add(Qr(Appels.LienMessage(choisi, LesReglages()), 230));
                droite.Children.Add(Avec(Texte("Scannez avec votre téléphone", 20, Encre, FontWeights.Bold, TextAlignment.Center), new Thickness(0, 10, 0, 0)));
                droite.Children.Add(Avec(Texte("Le message pour " + choisi.Nom + " est déjà écrit. Il reste à l'envoyer, par SMS ou WhatsApp.", 16, Gris, FontWeights.SemiBold, TextAlignment.Center), new Thickness(0, 4, 0, 0)));
                var copie = Bouton("Copier son lien", Brushes.White, Encre, () => { _dit = Copier(Appels.Lien(choisi, LesReglages())) ? "Le lien est copié." : "La copie n'a pas marché."; Proche(); }, 16);
                copie.HorizontalAlignment = HorizontalAlignment.Center; copie.Margin = new Thickness(0, 10, 0, 0);
                droite.Children.Add(copie);
                if (_dit.Length > 0) droite.Children.Add(Avec(Texte(_dit, 16, Vert, FontWeights.Bold, TextAlignment.Center), new Thickness(0, 6, 0, 0)));
            }
            var cadre = new Border { Background = Pale, CornerRadius = new CornerRadius(22), Padding = new Thickness(20, 16, 20, 16), Child = droite };
            SetColumn(cadre, 1); g.Children.Add(cadre);
            Feuille("proche", "Les proches", "Pour s'appeler en vidéo. Rien à installer sur leur téléphone.", g);
        }

        private static bool MemeNom(string a, string b) => string.Equals((a ?? "").Trim(), (b ?? "").Trim(), StringComparison.CurrentCultureIgnoreCase);

        private void Ajouter(string nom)
        {
            var deja = Appels.Liste().FirstOrDefault(p => MemeNom(p.Nom, nom));
            var neuf = deja ?? Appels.Ajouter(nom);
            if (neuf == null) { _nom?.Focus(); return; }
            _choisi = neuf.Id; _aRetirer = null; _dit = ""; _nom = null;
            if (deja == null) { Log.Write("parents", "Un proche ajouté depuis le petit menu"); Ajoute?.Invoke(); }
            Proche();
        }

        // ------------------------------------------------------------------ la photo d'un proche
        /// <summary>Son visage à la place du bonhomme jaune. Le plus simple : le proche la met lui-même, depuis son lien.</summary>
        private void Photo()
        {
            var p = Appels.Liste().FirstOrDefault(x => x.Id == _choisi);
            if (p == null) { Proche(); return; }
            bool ici = Visages.Chemin(p) != null;
            var gauche = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            var tete = Rond(p.Nom, 250, null); tete.HorizontalAlignment = HorizontalAlignment.Center; tete.Margin = new Thickness(0); gauche.Children.Add(tete);
            gauche.Children.Add(Avec(Texte(_dit.Length > 0 ? _dit : ici ? "C'est ce que voit l'enfant." : "Pas encore de photo.", 18, _dit.Length > 0 ? Vert : Gris, FontWeights.Bold, TextAlignment.Center), new Thickness(0, 14, 0, 0)));
            if (ici) { var o = Bouton("Retirer la photo", Brushes.White, Gris, () => { _dit = ""; _ = Visages.Oter(p); Photo(); }, 16); o.HorizontalAlignment = HorizontalAlignment.Center; o.Margin = new Thickness(0, 10, 0, 0); gauche.Children.Add(o); }

            var droite = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            droite.Children.Add(Texte("Le plus simple", 21, Encre, FontWeights.Bold));
            droite.Children.Add(Avec(Texte(p.Nom + " peut mettre sa photo depuis son lien, avec le bouton « Ma photo ». Elle arrive ici toute seule.", 18, Gris, FontWeights.SemiBold), new Thickness(0, 4, 0, 10)));
            var lien = Bouton("💬  Son message", Violet, Brushes.White, () => { _dit = ""; Proche(); }); lien.HorizontalAlignment = HorizontalAlignment.Left; droite.Children.Add(lien);
            droite.Children.Add(Avec(Texte("Ou maintenant, ici", 21, Encre, FontWeights.Bold), new Thickness(0, 30, 0, 10)));
            var b1 = Bouton("Choisir une photo de la tablette", Lavande, Encre, () => ChoisirPhoto(p)); b1.HorizontalAlignment = HorizontalAlignment.Left; droite.Children.Add(b1);
            var b2 = Bouton("Prendre une photo", Lavande, Encre, () => _ = PrendrePhoto(p)); b2.HorizontalAlignment = HorizontalAlignment.Left; b2.Margin = new Thickness(0, 10, 0, 0); droite.Children.Add(b2);
            Feuille("photo", "La photo : " + p.Nom, "Pour reconnaître qui appelle, et qui l'on appelle.", Deux(gauche, droite), () => { _dit = ""; Proche(); });
        }

        private void ChoisirPhoto(Appels.Proche p)
        {
            var d = new Microsoft.Win32.OpenFileDialog { Title = "La photo : " + p.Nom, Filter = "Images|*.jpg;*.jpeg;*.png;*.bmp;*.gif;*.tif;*.tiff", InitialDirectory = Environment.GetFolderPath(Environment.SpecialFolder.MyPictures) };
            if (d.ShowDialog(Window.GetWindow(this)) != true) return;
            Mettre(p, () => System.IO.File.ReadAllBytes(d.FileName));
        }

        private void Mettre(Appels.Proche p, Func<byte[]> image)
        {
            try { _ = Visages.Poser(p, image()); _dit = "La photo est en place."; Log.Write("visage", "Photo mise sur la tablette"); }
            catch (Exception ex) { _dit = "Cette image ne s'ouvre pas. Essayez-en une autre."; Log.Write("visage", ex.Message); }
            if (Ouvert) { _choisi = p.Id; Photo(); }
        }

        /// <summary>La caméra avant de la tablette, après « 3, 2, 1 » : pour quelqu'un qui est là.</summary>
        private async System.Threading.Tasks.Task PrendrePhoto(Appels.Proche p)
        {
            for (int i = 3; i > 0; i--) { _dit = "Regardez la tablette… " + i; Photo(); await System.Threading.Tasks.Task.Delay(1000); if (_page != "photo" || _choisi != p.Id) return; }
            _dit = "Ne bougez plus…"; Photo();
            var r = await Lib.Photo.Prendre(true, 1280);
            if (_page != "photo" || _choisi != p.Id) return;
            if (r?.Jpeg == null) { _dit = r?.Erreur ?? "La caméra n'a pas répondu."; Photo(); return; }
            Mettre(p, () => r.Jpeg);
        }

        /// <summary>Le visage dans un rond, ou le bonhomme qui attend sa photo.</summary>
        private static Button Rond(string nom, double cote, Action action)
        {
            UIElement dedans = null;
            try { var f = Visages.Pour(nom); if (f != null) dedans = new System.Windows.Shapes.Ellipse { Width = cote, Height = cote, Fill = Gens.Carre(f, (int)(cote * 2)) }; } catch { }
            if (dedans == null) dedans = new Grid { Width = cote, Height = cote, Children = { new System.Windows.Shapes.Ellipse { Fill = Soleil }, new ContentControl { Content = Art.Visual("", "🙂", cote * 0.62), Focusable = false, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center } } };
            var b = Bouton(null, Brushes.Transparent, Encre, action ?? (() => { })); b.Content = dedans; b.Padding = new Thickness(0); b.MinHeight = 0; b.Margin = new Thickness(0, 0, 12, 0); b.IsHitTestVisible = action != null;
            System.Windows.Automation.AutomationProperties.SetName(b, "La photo : " + nom);
            return b;
        }

        // ------------------------------------------------------------------ un souvenir
        private void Souvenir()
        {
            if (Manque("souvenir", "Ajouter un souvenir", "Quelques photos, une petite phrase, et la page arrive dans « Ma vie ».")) return;
            var s = LesReglages();
            var tel = new StackPanel();
            tel.Children.Add(Texte("Depuis votre téléphone", 22, Encre, FontWeights.Bold, TextAlignment.Center));
            tel.Children.Add(Avec(Qr(LivreDeVie.LienFamille(s), 262), new Thickness(0, 10, 0, 0)));
            tel.Children.Add(Avec(Texte("Scannez une seule fois, puis touchez « Cahier de vie ». Ensuite, Eyzi reste sur votre téléphone.", 17, Gris, FontWeights.SemiBold, TextAlignment.Center), new Thickness(0, 10, 0, 0)));
            var ici = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            ici.Children.Add(Texte("Depuis cette tablette", 22, Encre, FontWeights.Bold, TextAlignment.Center));
            ici.Children.Add(Avec(new ContentControl { Content = Art.Visual("", "📷", 96), Focusable = false, HorizontalAlignment = HorizontalAlignment.Center }, new Thickness(0, 16, 0, 0)));
            ici.Children.Add(Avec(Texte("Si les photos sont déjà dessus. La page s'ouvre dans le navigateur.", 17, Gris, FontWeights.SemiBold, TextAlignment.Center), new Thickness(0, 14, 0, 14)));
            var b = Bouton("Choisir des photos", Violet, Brushes.White, () => { var l = LivreDeVie.LienVie(LesReglages()); Fermer(); Ouvrir(l); }); b.HorizontalAlignment = HorizontalAlignment.Center;
            ici.Children.Add(b);
            Feuille("souvenir", "Ajouter un souvenir", "Quelques photos, une petite phrase, et la page arrive dans « Ma vie ».", Deux(tel, ici));
        }

        // ------------------------------------------------------------------ son passeport
        private void SonPasseport()
        {
            const string titre = "Son passeport", sous = "Pour se présenter à quelqu'un de nouveau : sa famille, son école, ce qui lui plaît.";
            if (Manque("passeport", titre, sous)) return;
            var tel = new StackPanel();
            tel.Children.Add(Texte("Depuis votre téléphone", 22, Encre, FontWeights.Bold, TextAlignment.Center));
            tel.Children.Add(Avec(Qr(LivreDeVie.LienFamille(LesReglages()), 262), new Thickness(0, 10, 0, 0)));
            tel.Children.Add(Avec(Texte("Scannez une seule fois, puis touchez « Passeport ». Une photo, « ma tante Julie » : c'est rangé.", 17, Gris, FontWeights.SemiBold, TextAlignment.Center), new Thickness(0, 10, 0, 0)));
            var ici = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            ici.Children.Add(Texte("Depuis cette tablette", 22, Encre, FontWeights.Bold, TextAlignment.Center));
            ici.Children.Add(Avec(new ContentControl { Content = Art.Visual("", "🪪", 96), Focusable = false, HorizontalAlignment = HorizontalAlignment.Center }, new Thickness(0, 16, 0, 0)));
            ici.Children.Add(Avec(Texte("Si les photos sont déjà dessus. La page s'ouvre dans le navigateur.", 17, Gris, FontWeights.SemiBold, TextAlignment.Center), new Thickness(0, 14, 0, 14)));
            var b = Bouton("Ouvrir le passeport", Violet, Brushes.White, () => { var l = LivreDeVie.LienPasseport(LesReglages()); Fermer(); Ouvrir(l); }); b.HorizontalAlignment = HorizontalAlignment.Center;
            ici.Children.Add(b);
            Feuille("passeport", titre, sous, Deux(tel, ici));
        }

        // ------------------------------------------------------------------ Eyzi sur mon téléphone
        /// <summary>La toute première fois, juste après l'activation : la même page, avec « Plus tard ».</summary>
        public void PremiereFois() { if (Ouvert || !LivreDeVie.PeutRelier(LesReglages())) return; _premiere = true; Telephone(); }

        private void Telephone()
        {
            const string sous = "À faire une seule fois, avec le téléphone d'un parent.";
            if (Manque("telephone", "Eyzi sur mon téléphone", sous)) return;
            var gauche = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            gauche.Children.Add(Qr(LivreDeVie.LienFamille(LesReglages()), 310));
            gauche.Children.Add(Avec(Texte("Scannez avec l'appareil photo de votre téléphone", 18, Encre, FontWeights.Bold, TextAlignment.Center), new Thickness(0, 12, 0, 0)));
            var prenom = (LesReglages()?.ChildName ?? "").Trim(); if (prenom.Length == 0) prenom = "votre enfant";
            var droite = new StackPanel { VerticalAlignment = VerticalAlignment.Center };
            droite.Children.Add(Avec(Texte("Ensuite, où que vous soyez :", 21, Encre, FontWeights.Bold), new Thickness(0, 0, 0, 8)));
            foreach (var x in new[] { ("📖", "envoyer des photos à son cahier de vie"), ("📱", "appeler " + prenom + ", et recevoir ses appels"), ("💬", "poser une question, avec ses cases"), ("👵", "inviter un proche par SMS ou WhatsApp") })
            {
                var r = new DockPanel { Margin = new Thickness(0, 0, 0, 10) };
                r.Children.Add(new ContentControl { Content = Art.Visual("", x.Item1, 34), Focusable = false, Margin = new Thickness(0, 0, 14, 0), VerticalAlignment = VerticalAlignment.Center });
                r.Children.Add(Milieu(Texte(x.Item2, 19, Encre, FontWeights.SemiBold)));
                droite.Children.Add(r);
            }
            droite.Children.Add(Avec(Texte("Ce QR code est la clé de la famille : gardez-le pour les parents. Un proche reçoit son propre lien, dans « Ajouter un proche ».", 15.5, Gris, FontWeights.SemiBold), new Thickness(0, 6, 0, 0)));
            Feuille("telephone", "Eyzi sur mon téléphone", sous, Deux(gauche, droite));
        }

        /// <summary>Ce qui manque avant de pouvoir relier un téléphone, dit simplement, avec le bouton qui y mène.</summary>
        private bool Manque(string page, string titre, string sous)
        {
            var s = LesReglages();
            if (LivreDeVie.PeutRelier(s)) return false;
            var quoi = FamilyCloud.Manque(s);
            string dit = quoi == "motdepasse" ? "Il faut d'abord choisir le mot de passe de la famille. Il protège vos photos : sans lui, personne ne peut les voir, même pas l'éditeur d'Eyzi."
                : quoi == "licence" ? "L'essai garde tout sur la tablette. Avec un numéro de licence, que vous demandez sur eyzi.fr, votre téléphone peut envoyer des photos ici."
                : quoi == "maitre" ? "Cette tablette a une licence de développement. Il faut le numéro de licence d'une famille."
                : quoi == "reseau" ? "La tablette n'a pas encore pu se relier au nuage de la famille. Connectez-la à Internet, puis fermez Eyzi et rouvrez-le."
                : "Cette version d'Eyzi ne peut pas se relier à un téléphone.";
            string bouton = quoi == "motdepasse" ? "Choisir le mot de passe" : quoi == "licence" || quoi == "maitre" ? "Entrer le numéro de licence" : null;
            var col = new StackPanel { VerticalAlignment = VerticalAlignment.Center, HorizontalAlignment = HorizontalAlignment.Center, MaxWidth = 640 };
            col.Children.Add(new ContentControl { Content = Art.Visual("", "📱", 110), Focusable = false, HorizontalAlignment = HorizontalAlignment.Center });
            col.Children.Add(Avec(Texte(dit, 21, Encre, FontWeights.SemiBold, TextAlignment.Center), new Thickness(0, 18, 0, 20)));
            if (bouton != null) { var b = Bouton(bouton, Violet, Brushes.White, () => { Fermer(); Reglages?.Invoke(quoi == "motdepasse" ? "motdepasse" : "licence"); }); b.HorizontalAlignment = HorizontalAlignment.Center; col.Children.Add(b); }
            Feuille(page, titre, sous, col);
            return true;
        }

        // ------------------------------------------------------------------ les pièces
        private void Feuille(string page, string titre, string sous, UIElement contenu, Action retour = null)
        {
            var voile = new Border { Background = new SolidColorBrush(Color.FromArgb(0x73, 0x1B, 0x14, 0x30)) };
            voile.MouseLeftButtonUp += (s, e) => Fermer();
            var dock = new DockPanel { Width = 960, Height = 520 };
            var tete = new DockPanel { Margin = new Thickness(0, 0, 0, 16) };
            DockPanel.SetDock(tete, Dock.Top); dock.Children.Add(tete);
            var x = Bouton(_premiere ? "Plus tard" : "Fermer", Lavande, Encre, Fermer); x.VerticalAlignment = VerticalAlignment.Top; DockPanel.SetDock(x, Dock.Right); tete.Children.Add(x);
            if (retour != null) { var r = Bouton("Retour", Lavande, Encre, retour); r.VerticalAlignment = VerticalAlignment.Top; r.Margin = new Thickness(0, 0, 8, 0); DockPanel.SetDock(r, Dock.Right); tete.Children.Add(r); }
            tete.Children.Add(new StackPanel { Children = { Texte(titre, 32, Encre, FontWeights.Bold), Texte(sous, 17, Gris, FontWeights.SemiBold) } });
            dock.Children.Add(contenu);
            var carte = Carte(dock, 28);
            var g = new Grid { Children = { voile, new Viewbox { Stretch = Stretch.Uniform, StretchDirection = StretchDirection.DownOnly, Child = carte, Margin = new Thickness(24), HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center } } };
            Poser(page, g);
        }

        private static Grid Deux(UIElement a, UIElement b)
        {
            var g = new Grid();
            g.ColumnDefinitions.Add(new ColumnDefinition()); g.ColumnDefinitions.Add(new ColumnDefinition { Width = new GridLength(24) }); g.ColumnDefinitions.Add(new ColumnDefinition());
            Border C(UIElement u) => new Border { Background = Pale, CornerRadius = new CornerRadius(22), Padding = new Thickness(24, 18, 24, 18), Child = u };
            var ca = C(a); var cb = C(b); SetColumn(cb, 2);
            g.Children.Add(ca); g.Children.Add(cb);
            return g;
        }

        private static Border Carte(UIElement u, double marge) => new Border
        {
            Background = Brushes.White, CornerRadius = new CornerRadius(26), Padding = new Thickness(marge), Child = u,
            BorderBrush = Gele(0xD9, 0xCF, 0xF2), BorderThickness = new Thickness(2),
        };

        private static FrameworkElement Qr(string lien, double cote) => new Border
        {
            Background = Brushes.White, CornerRadius = new CornerRadius(14), Padding = new Thickness(4), HorizontalAlignment = HorizontalAlignment.Center,
            Child = Nette(new Image { Source = LivreDeVie.QrImage(lien), Width = cote, Height = cote }),
        };
        private static Image Nette(Image i) { RenderOptions.SetBitmapScalingMode(i, BitmapScalingMode.HighQuality); return i; }

        private static TextBlock Texte(string t, double taille, Brush c, FontWeight? gras = null, TextAlignment al = TextAlignment.Left) =>
            new TextBlock { Text = Insecable(t), FontSize = taille, Foreground = c, FontWeight = gras ?? FontWeights.Normal, TextAlignment = al, TextWrapping = TextWrapping.Wrap };
        private static string Insecable(string t) => t.Replace("« ", "«\u00A0").Replace(" »", "\u00A0»").Replace(" :", "\u00A0:").Replace(" ?", "\u00A0?").Replace(" !", "\u00A0!");
        private static T Avec<T>(T e, Thickness m) where T : FrameworkElement { e.Margin = m; return e; }
        private static T Milieu<T>(T e) where T : FrameworkElement { e.VerticalAlignment = VerticalAlignment.Center; return e; }

        private static Button Ligne(string emoji, string titre, string sous, Brush fond, Action action)
        {
            var textes = new StackPanel { VerticalAlignment = VerticalAlignment.Center, Children = { Texte(titre, 21, Encre, FontWeights.Bold), new TextBlock { Text = sous, FontSize = 15.5, Foreground = Gris, FontWeight = FontWeights.SemiBold, TextTrimming = TextTrimming.CharacterEllipsis } } };
            var d = new DockPanel { Children = { new ContentControl { Content = Art.Visual("", emoji, 40), Focusable = false, Margin = new Thickness(0, 0, 14, 0), VerticalAlignment = VerticalAlignment.Center }, textes } };
            var b = Bouton(null, fond, Encre, action); b.Content = d; b.Padding = new Thickness(16, 10, 14, 10); b.MinHeight = 70; b.Margin = new Thickness(0, 0, 0, 10); b.HorizontalContentAlignment = HorizontalAlignment.Left;
            System.Windows.Automation.AutomationProperties.SetName(b, titre);
            return b;
        }

        private static Button Puce(string nom, Action action) { var b = Bouton(nom, Lavande, Encre, action); b.Margin = new Thickness(0, 0, 8, 8); return b; }

        private static ControlTemplate _forme;
        /// <summary>Un bouton arrondi, de la taille d'un doigt (le bouton gris de Windows changeait de couleur sous la souris).</summary>
        internal static Button Bouton(string texte, Brush fond, Brush encre, Action action, double taille = 19)
        {
            if (_forme == null)
            {
                var bd = new FrameworkElementFactory(typeof(Border));
                bd.SetValue(Border.CornerRadiusProperty, new CornerRadius(18));
                foreach (var p in new[] { Control.BackgroundProperty, Control.BorderBrushProperty, Control.BorderThicknessProperty, Control.PaddingProperty }) bd.SetBinding(p == Control.PaddingProperty ? Border.PaddingProperty : p == Control.BackgroundProperty ? Border.BackgroundProperty : p == Control.BorderBrushProperty ? Border.BorderBrushProperty : Border.BorderThicknessProperty, new System.Windows.Data.Binding(p.Name) { RelativeSource = System.Windows.Data.RelativeSource.TemplatedParent });
                var cp = new FrameworkElementFactory(typeof(ContentPresenter));
                cp.SetValue(FrameworkElement.VerticalAlignmentProperty, VerticalAlignment.Center);
                cp.SetBinding(FrameworkElement.HorizontalAlignmentProperty, new System.Windows.Data.Binding("HorizontalContentAlignment") { RelativeSource = System.Windows.Data.RelativeSource.TemplatedParent });
                bd.AppendChild(cp);
                _forme = new ControlTemplate(typeof(Button)) { VisualTree = bd };
                _forme.Triggers.Add(new Trigger { Property = UIElement.IsMouseOverProperty, Value = true, Setters = { new Setter(UIElement.OpacityProperty, 0.88) } });
                _forme.Triggers.Add(new Trigger { Property = System.Windows.Controls.Primitives.ButtonBase.IsPressedProperty, Value = true, Setters = { new Setter(UIElement.OpacityProperty, 0.7) } });
                _forme.Seal();
            }
            var b = new Button { Template = _forme, Content = texte, Background = fond, Foreground = encre, FontSize = taille, FontWeight = FontWeights.Bold, MinHeight = 48, Padding = new Thickness(18, 6, 18, 6), BorderThickness = new Thickness(0), Cursor = Cursors.Hand, HorizontalContentAlignment = HorizontalAlignment.Center };
            if (fond == Brushes.White) { b.BorderBrush = Gele(0xD9, 0xCF, 0xF2); b.BorderThickness = new Thickness(2); }
            b.Click += (s, e) => action();
            VraieMain.Appui(b, action, () => b.Opacity = 0.7, () => b.Opacity = 1);
            return b;
        }

        /// <summary>Le petit « ＋ Ajouter » posé dans une page de l'enfant : discret, et jamais pour le regard.</summary>
        internal static Button PetitPlus(string texte, string quoi) { var b = Bouton("＋  " + texte, Brushes.White, Encre, () => Demander(quoi), 19); return VraieMain.Reserver(b); }
    }
}

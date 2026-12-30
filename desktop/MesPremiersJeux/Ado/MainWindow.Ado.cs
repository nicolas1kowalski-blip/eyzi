using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Threading;
using MesPremiersJeux.Ado;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Lib;

namespace MesPremiersJeux
{
    /// <summary>
    /// L'unique porte entre l'application de l'enfant et le mode ado. Éteint (le cas de toutes les familles tant que l'adulte ne l'a pas
    /// allumé) : rien n'est créé, sauf une carte dans l'administration. Allumé : le lieu de l'ado se pose par-dessus, l'application de
    /// l'enfant est cachée telle quelle ; éteint à nouveau, elle revient comme elle était.
    /// </summary>
    public partial class MainWindow
    {
        private AdoReglages _adoReglages; private AdoMode _ado; private DispatcherTimer _adoVeille; private Panel _roueChez; private int _rouePlace; private Border _roueIci; private TextBlock _adoEtat; private Button _adoBouton;
        internal bool AdoActif => _ado != null;

        /// <summary>Au démarrage, après tout le reste.</summary>
        private void PreparerAdo()
        {
            _adoReglages = AdoReglages.Lire();
            CarteAdo();
            if (_adoReglages.Actif) OuvrirAdo();
        }

        private UIElement EnfantDessous => RootGrid.Children[0]; // la barre et les écrans de l'enfant

        internal void OuvrirAdo()
        {
            if (_ado != null) return;
            try
            {
                Select("accueil"); Speech.Stop();
                _ado = new AdoMode(_adoReglages, () => _settings != null && _settings.ChildGarcon);
                EnfantDessous.Visibility = Visibility.Collapsed;
                RootGrid.Children.Insert(1, _ado.Hote);
                // La roue ⚙ garde ses gestes et sa protection contre le regard : elle est seulement déplacée.
                _roueChez = (Panel)SettingsBtn.Parent; _rouePlace = _roueChez.Children.IndexOf(SettingsBtn); _roueChez.Children.Remove(SettingsBtn);
                _roueIci = new Border { HorizontalAlignment = HorizontalAlignment.Right, VerticalAlignment = VerticalAlignment.Top, Margin = new Thickness(0, 8, 8, 0), Child = SettingsBtn };
                _ado.Hote.Children.Add(_roueIci);
                GazeStats.EnPause = true; // ses regards ne vont pas dans le carnet de l'enfant, et ne règlent pas sa durée de fixation
                ApplyTiles();
                if (GazeTargets.ModalRoot == null) GazeTargets.ModalRoot = _ado.Hote;
                // Les autres surcouches (réglages, appel, écoute) remettent la cible du regard à rien en se fermant : on la reprend.
                _adoVeille = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(250) };
                _adoVeille.Tick += (s, e) => { if (_ado != null && GazeTargets.ModalRoot == null) GazeTargets.ModalRoot = _ado.Hote; };
                _adoVeille.Start();
                _ado.Ouvrir();
                Lib.Log.Write("ado", "Mode ado ouvert");
            }
            catch (Exception ex)
            {
                Lib.Log.Write("ado", "Le mode ado n'a pas pu s'ouvrir, retour au mode enfant : " + ex);
                _adoReglages.Actif = false; _adoReglages.Garder(); FermerAdo();
            }
            EtatAdo();
        }

        internal void FermerAdo()
        {
            if (_ado == null) return;
            var a = _ado; _ado = null;
            _adoVeille?.Stop(); _adoVeille = null;
            try { a.Fermer(); } catch (Exception ex) { Lib.Log.Write("ado", "Fermeture : " + ex.Message); }
            if (_roueIci != null) { _roueIci.Child = null; _roueIci = null; }
            if (_roueChez != null && SettingsBtn.Parent == null) _roueChez.Children.Insert(Math.Min(_rouePlace, _roueChez.Children.Count), SettingsBtn);
            _roueChez = null;
            RootGrid.Children.Remove(a.Hote);
            if (ReferenceEquals(GazeTargets.ModalRoot, a.Hote)) GazeTargets.ModalRoot = null;
            if (ReferenceEquals(_modalBeforeAdmin, a.Hote)) _modalBeforeAdmin = null;
            GazeStats.EnPause = false;
            EnfantDessous.Visibility = Visibility.Visible;
            Select("accueil");
            Lib.Log.Write("ado", "Mode enfant");
            EtatAdo();
        }

        // ───────────── La carte de l'administration, page « Enfant & jeux » ─────────────
        private void CarteAdo()
        {
            var s = new StackPanel();
            TextBlock T(string t, string style, Thickness? marge = null) { var b = new TextBlock { Text = t, Style = (Style)AdminHost.Resources[style], TextWrapping = TextWrapping.Wrap }; if (marge != null) b.Margin = marge.Value; s.Children.Add(b); return b; }
            T("Le mode ado (nouveau, en essai)", "CardTitle");
            T("Un autre Eyzi, à part, pour les 11-18 ans : des mots d'ado, dix-huit matières, des décors. Le mode enfant reste intact dessous, et revient tel quel. Rien de ce que fait l'ado n'est noté.", "Hint");
            _adoEtat = T("", "Hint", new Thickness(0, 6, 0, 6));
            _adoBouton = new Button { Style = (Style)AdminHost.Resources["AdminBtn"], HorizontalAlignment = HorizontalAlignment.Left };
            _adoBouton.Click += (o, e) => { bool allumer = _ado == null; _adoReglages.Actif = allumer; _adoReglages.Garder(); CloseAdmin(); if (allumer) OuvrirAdo(); else FermerAdo(); };
            s.Children.Add(_adoBouton);
            T("Cases par écran dans « Parler » (mode ado)", "Label");
            var cases = new ComboBox { Style = (Style)AdminHost.Resources["Pick"] };
            foreach (var (n, t) in new[] { (4, "4 très grandes cases"), (6, "6 grandes cases"), (12, "12 cases") }) { var it = new ComboBoxItem { Tag = n, Content = t }; cases.Items.Add(it); if (n == _adoReglages.Cases) cases.SelectedItem = it; }
            cases.SelectionChanged += (o, e) => { if ((cases.SelectedItem as ComboBoxItem)?.Tag is int n) { _adoReglages.Cases = n; _adoReglages.Garder(); } };
            s.Children.Add(cases);
            var sens = new CheckBox { Style = (Style)AdminHost.Resources["Check"], Content = "Montrer la leçon sur la puberté", IsChecked = _adoReglages.Sensibles };
            sens.Click += (o, e) => { _adoReglages.Sensibles = sens.IsChecked == true; _adoReglages.Garder(); };
            s.Children.Add(sens);
            PageEnfant.Children.Add(new Border { Style = (Style)AdminHost.Resources["Card"], Child = s });
            EtatAdo();
        }
        private void EtatAdo()
        {
            if (_adoBouton == null) return;
            _adoEtat.Text = _ado != null ? "En ce moment : le mode ado." : "En ce moment : le mode enfant.";
            _adoBouton.Content = _ado != null ? "Revenir au mode enfant" : "Passer en mode ado";
        }

        /// <summary>Le mode enfant est-il exactement à sa place ? (écrit au journal de la vitrine)</summary>
        private string OuEnEstOn() => (_ado != null ? "ADO " + _ado.Page?.GetType().Name : "ENFANT") + " · barre et écrans " + EnfantDessous.Visibility + " · roue dans " + (SettingsBtn.Parent as FrameworkElement)?.GetType().Name
            + (SettingsBtn.Parent is StackPanel p ? " place " + p.Children.IndexOf(SettingsBtn) + " sur " + p.Children.Count : "") + " · roue interdite au regard " + GazeTargets.GetParentOnly(SettingsBtn) + " · couches " + RootGrid.Children.Count
            + " · cible du regard " + (GazeTargets.ModalRoot == null ? "tout" : ReferenceEquals(GazeTargets.ModalRoot, _ado?.Hote) ? "ado" : GazeTargets.ModalRoot.GetType().Name) + " · carnet en pause " + GazeStats.EnPause;

#if VITRINE
        internal string VitrineAdo(string quoi, string suite)
        {
            if (quoi == "oui") OuvrirAdo();
            else if (quoi == "non") FermerAdo();
            else if (quoi == "bouton") _adoBouton.RaiseEvent(new RoutedEventArgs(System.Windows.Controls.Primitives.ButtonBase.ClickEvent));
            else if (quoi == "carte") _adoBouton.BringIntoView();
            else if (quoi == "theme") { _adoReglages.Theme = suite; _ado.Accueil(); }
            else if (quoi == "cases") _adoReglages.Cases = int.Parse(suite);
            else if (quoi == "page") _ado.Montrer(suite == "parler" ? new ParlerAdo(_ado) : suite == "univers" ? new UniversAdo(_ado) : suite == "ton" ? new TonAdo(_ado) : suite == "detente" ? new DetenteAdo(_ado) : suite == "apprendre" ? (AdoPage)new ApprendreAdo(_ado) : new AccueilAdo(_ado));
            else if (quoi == "famille") _ado.Montrer(new ApprendreAdo(_ado, System.Array.Find(AdoDonnees.Lecons.familles, f => f.id == suite)));
            else if (quoi == "lecon") { var m = suite.Split(':'); var l = new LeconAdo(_ado, System.Array.Find(AdoDonnees.Lecons.lecons, x => x.id == m[0])); _ado.Montrer(l); if (m.Length > 1) l.VitrineAller(int.Parse(m[1])); }
            return OuEnEstOn();
        }
#endif
    }
}

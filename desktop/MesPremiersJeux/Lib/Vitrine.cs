#if VITRINE
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// LA VITRINE : le film et les photos de l'application pour le site eyzi.fr.
// Compilé SEULEMENT avec « dotnet build -p:Vitrine=1 » (workflow .github/workflows/vitrine.yml) : jamais dans les
// versions livrées aux familles. Ne touche pas au moteur du regard : l'application est réglée sur le pilote
// « Curseur » (comme avec TD Control), et la vitrine déplace le curseur de Windows comme le ferait un regard
// (saut rapide vers la cible, puis fixation avec un léger tremblement). Tout le reste est l'application telle quelle.
//
// Variables d'environnement :
//   EYZI_VITRINE           dossier de sortie (photos, film.mp4, journal.txt, marques.txt)
//   EYZI_VITRINE_PARCOURS  le fichier du parcours (desktop/vitrine/parcours.txt)
//   EYZI_FFMPEG            ffmpeg.exe (pour filmer l'écran ; sans lui : seulement les photos)
//
// Le son : la machine de GitHub n'a pas de carte son. Pendant le film, chaque son que l'application lance
// (voix Piper, bruitages, films des humeurs, voix enregistrées) est noté dans son/son.txt (l'instant depuis
// « filme », le canal, début ou fin) avec une copie du fichier joué ; le montage (vitrine/montage/son.py) les
// remet sous l'image. Les sons de SoundPlayer partagent un seul canal (« winmm ») : sous Windows, un son lancé
// coupe le précédent, et le montage fait de même.
//
// Le parcours, une commande par ligne (# = commentaire) :
//   attends <s>                     ne rien faire (le regard reste où il est)
//   filme | coupe                   démarre / arrête le film de l'écran
//   marque <texte>                  note l'instant (secondes depuis « filme ») et un titre, pour le montage
//   photo <nom> [regard]            photo nette de la fenêtre en 2× (photos/<nom>.png) ; « regard » garde le point
//   cibles                          écrit au journal toutes les cibles visibles (texte, nom, position)
//   regarde <cible> [s]             saute sur la cible et la fixe (s secondes, 1,8 par défaut) : elle se déclenche
//   coup-d-oeil <cible> [s]         un regard bref, sans déclencher (0,5 s par défaut)
//   regarde-jeu <n> [s]             fixe la n-ième cible de la zone d'activité (sous la barre du haut, sans Oui/Non/Parler)
//   vise <x> <y> [s]                regarde un point de la fenêtre (x, y entre 0 et 1)
//   balade <s>                      des coups d'œil brefs sur des cibles au hasard (rien ne se déclenche)
//   trace <forme> <s> [x0 y0 x1 y1] le regard suit une forme (vague, spirale, huit, boucle) dans ce rectangle (fractions
//                                   de la fenêtre) : pour peindre, sculpter, faire éclater des bulles…
//   joue <s> [fixation]             fixe des cibles au hasard de la zone d'activité (ou, sans cible, des points au hasard),
//                                   jamais les boutons de service (Parler, Oui/Non, Retour, réglages…)
//   joue-bien <s> [fixation] [erreurs]  dans un jeu dessiné, fixe la bonne réponse (et parfois, d'abord, une autre :
//                                   « erreurs », de 0 à 1) ; entre deux questions, regarde le jeu sans rien choisir
//   aller <vue> | monde <nom>       ouvre directement une page (secours, si une cible n'est pas trouvée) ; referme d'abord
//                                   le tableau de communication s'il est ouvert par-dessus
//   parler | ferme                  ouvre / referme le tableau de communication (comme le bouton 💬 et « Retour au jeu »)
//   ailleurs                        le regard quitte l'écran (le point disparaît)
//   fin                             arrête le film et ferme l'application
// Une <cible> : un texte entre guillemets (« "L'ami du jour" » : texte exact, sinon contenu), « #Nom » (x:Name),
// ou « @étiquette » (Tag, ex. @monde:jouer). « …|n » prend la n-ième (1 = la première, dans l'ordre de l'écran).
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using MesPremiersJeux.Gaze;
using MesPremiersJeux.Views;

namespace MesPremiersJeux.Lib
{
    public static class Vitrine
    {
        [DllImport("user32.dll")] private static extern bool SetCursorPos(int x, int y);
        [DllImport("user32.dll")] private static extern void mouse_event(uint quoi, uint x, uint y, uint donnee, UIntPtr extra);
        [StructLayout(LayoutKind.Sequential)] private struct PointWin { public int X, Y; }
        [DllImport("user32.dll")] private static extern IntPtr WindowFromPoint(PointWin p);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(IntPtr h, StringBuilder b, int n);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr h, StringBuilder b, int n);
        private static string Dessous(int x, int y)
        {
            var h = WindowFromPoint(new PointWin { X = x, Y = y }); var c = new StringBuilder(120); var t = new StringBuilder(120);
            GetClassName(h, c, 120); GetWindowText(h, t, 120);
            return c + " « " + t + " »" + (h == new System.Windows.Interop.WindowInteropHelper(_w).Handle ? " (Eyzi)" : "");
        }

        /// <summary>Note chaque appui reçu : sur quoi, d'où il vient, et qui tient la souris.</summary>
        private static void Mouchard()
        {
            string Nom(object o) => o == null ? "rien" : o.GetType().Name + (o is FrameworkElement f && f.Name.Length > 0 ? " " + f.Name : "");
            void Souris(string quoi, System.Windows.Input.MouseButtonEventArgs e) => Ecrire("   ~ souris " + quoi + " sur " + Nom(e.OriginalSource) + (e.StylusDevice != null ? " (doigt)" : VraieMain.Est(e) ? " (main)" : " (programme)") + (e.Handled ? " DÉJÀ TRAITÉ" : "") + " · tenue par " + Nom(System.Windows.Input.Mouse.Captured));
            _w.AddHandler(UIElement.PreviewMouseLeftButtonDownEvent, new System.Windows.Input.MouseButtonEventHandler((s, e) => Souris("bas", e)), true);
            _w.AddHandler(UIElement.PreviewMouseLeftButtonUpEvent, new System.Windows.Input.MouseButtonEventHandler((s, e) => Souris("haut", e)), true);
            _w.AddHandler(UIElement.PreviewTouchDownEvent, new EventHandler<System.Windows.Input.TouchEventArgs>((s, e) => Ecrire("   ~ doigt posé sur " + Nom(e.OriginalSource))), true);
            _w.AddHandler(UIElement.PreviewTouchUpEvent, new EventHandler<System.Windows.Input.TouchEventArgs>((s, e) => Ecrire("   ~ doigt levé sur " + Nom(e.OriginalSource))), true);
        }

        /// <summary>Ce qui est ouvert : le petit menu ou une de ses pages, l'administration, et si le regard est en pause.</summary>
        private static string Etat() { var m = (MainWindow)_w; return m.VitrineCoin() + " · regard en pause : " + (Gaze.GazeGate.IsPaused ? "oui" : "non"); }

        private static MainWindow _w;
        private static string _dir;
        private static StreamWriter _journal;
        private static readonly Stopwatch _depuisDebut = new Stopwatch();
        private static readonly Stopwatch _depuisFilm = new Stopwatch();
        private static Process _ffmpeg;
        private static readonly Random _rng = new Random(20270604);
        private static bool _lance;
        /// <summary>Vrai pendant un parcours de vitrine (photos, film).</summary>
        public static bool EnCours => _lance;

        // ── Le « regard » : un fil à part déplace le curseur 125 fois par seconde ──
        private static readonly object _verrou = new object();
        private static double _fixX = -50, _fixY = -50;          // le point fixé
        private static double _depX = -50, _depY = -50;          // départ du saut
        private static long _sautDebut, _sautDuree;              // en ticks Stopwatch
        private static double _bruitX, _bruitY, _deriveX, _deriveY;

        public static void Demarrer(MainWindow w)
        {
            if (_lance) return;
            var dir = Environment.GetEnvironmentVariable("EYZI_VITRINE");
            var parcours = Environment.GetEnvironmentVariable("EYZI_VITRINE_PARCOURS");
            if (string.IsNullOrWhiteSpace(dir) || string.IsNullOrWhiteSpace(parcours) || !File.Exists(parcours)) return;
            _lance = true;
            _w = w;
            _dir = dir;
            Directory.CreateDirectory(Path.Combine(_dir, "photos"));
            _journal = new StreamWriter(Path.Combine(_dir, "journal.txt"), false, new UTF8Encoding(false)) { AutoFlush = true };
            _depuisDebut.Start();
            Ecrire("Vitrine : parcours " + parcours + " ; écran " + SystemParameters.PrimaryScreenWidth + "×" + SystemParameters.PrimaryScreenHeight
                + " ; date " + DateTime.Now.ToString("dddd d MMMM yyyy HH:mm", CultureInfo.GetCultureInfo("fr-FR")));
            // Le curseur attend dans le coin (0 ; 0) : le regard y choisirait le logo (les humeurs). Il reste en pause
            // jusqu'au premier mouvement du parcours.
            GazeGate.Push(); _regardRetenu = true;
            // Sur la machine de GitHub, la console de l'agent repasse parfois devant l'application : le regard
            // tombe alors sur une fenêtre d'un autre programme (pas de clic, à raison) et le film montre la console.
            // L'application reste donc au premier plan pendant tout le parcours.
            _w.Topmost = true; _w.Activate();
            Guetter();
            var fil = new Thread(BougerLeCurseur) { IsBackground = true, Name = "vitrine-regard", Priority = ThreadPriority.AboveNormal };
            fil.Start();
            var lignes = File.ReadAllLines(parcours, Encoding.UTF8);
            _w.Dispatcher.BeginInvoke(new Action(async () => await Jouer(lignes)), System.Windows.Threading.DispatcherPriority.ApplicationIdle);
        }

        private static readonly object _verrouJournal = new object();
        private static void Ecrire(string texte)
        {
            lock (_verrouJournal)
                try { _journal?.WriteLine((_depuisDebut.Elapsed.TotalSeconds).ToString("000.00", CultureInfo.InvariantCulture) + "  " + texte); } catch { }
        }

        // ── Le guetteur : quand le fil de l'interface ne répond plus (plus de 200 ms), il note ce que ce fil est en train
        // de faire (quelques relevés de sa pile), puis combien de temps il est resté pris. Sur la machine de GitHub, sans
        // carte graphique, l'image se fige parfois une demi-seconde : ce relevé dit où.
        private static long _pouls;
        private static void Guetter()
        {
            var ui = _w.Dispatcher.Thread;
            var tic = new System.Windows.Threading.DispatcherTimer(System.Windows.Threading.DispatcherPriority.Normal) { Interval = TimeSpan.FromMilliseconds(20) };
            tic.Tick += (s, e) => Interlocked.Exchange(ref _pouls, Stopwatch.GetTimestamp());
            Interlocked.Exchange(ref _pouls, Stopwatch.GetTimestamp());
            tic.Start();
            new Thread(() =>
            {
                long pris = 0, dernierReleve = 0; int releves = 0, blocages = 0;
                while (blocages < 80)
                {
                    Thread.Sleep(25);
                    long p = Interlocked.Read(ref _pouls), maintenant = Stopwatch.GetTimestamp();
                    double ms = (maintenant - p) * 1000.0 / Stopwatch.Frequency;
                    if (ms < 120)
                    {
                        if (pris != 0)
                        {
                            Ecrire("   [guetteur] l'interface répond de nouveau, après " + ((p - pris) * 1000.0 / Stopwatch.Frequency).ToString("0", CultureInfo.InvariantCulture) + " ms");
                            pris = 0; releves = 0; blocages++;
                        }
                        continue;
                    }
                    if (ms < 200 || releves >= 4 || (maintenant - dernierReleve) * 1000.0 / Stopwatch.Frequency < 110) continue;
                    if (pris == 0) pris = p;
                    dernierReleve = maintenant; releves++;
                    Ecrire("   [guetteur] l'interface ne répond plus depuis " + ms.ToString("0", CultureInfo.InvariantCulture) + " ms ; elle est dans :\n" + Pile(ui));
                }
            }) { IsBackground = true, Name = "vitrine-guetteur", Priority = ThreadPriority.Highest }.Start();
        }

#pragma warning disable 618 // Suspend et StackTrace(Thread) : obsolètes, mais c'est le seul moyen de lire la pile d'un autre fil (.NET Framework)
        private static string Pile(Thread t)
        {
            string pile;
            try { t.Suspend(); } catch (Exception ex) { return "      (pile illisible : " + ex.Message + ")"; }
            try { pile = new StackTrace(t, false).ToString(); }
            catch (Exception ex) { pile = "(pile illisible : " + ex.Message + ")"; }
            finally { try { t.Resume(); } catch { } }
            var l = pile.Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
            return string.Join("\n", l.Take(45).Select(x => "      " + x.Trim()));
        }
#pragma warning restore 618

        // ───────────────────────────── Le parcours ─────────────────────────────
        private static async Task Jouer(string[] lignes)
        {
            int n = 0;
            foreach (var brute in lignes)
            {
                n++;
                var ligne = brute.Trim();
                if (ligne.Length == 0 || ligne.StartsWith("#")) continue;
                var mots = Decouper(ligne);
                if (mots.Count == 0) continue;
                var cmd = mots[0].ToLowerInvariant();
                Ecrire("» " + ligne);
                try
                {
                    switch (cmd)
                    {
                        case "attends": await Task.Delay(Ms(Nombre(mots, 1, 1))); break;
                        case "filme": DemarrerFilm(); break;
                        case "coupe": ArreterFilm(); break;
                        case "marque":
                            File.AppendAllText(Path.Combine(_dir, "marques.txt"),
                                _depuisFilm.Elapsed.TotalSeconds.ToString("0.00", CultureInfo.InvariantCulture) + "\t" + string.Join(" ", mots.Skip(1)) + "\n", new UTF8Encoding(false));
                            break;
                        case "photo": Photo(mots.Count > 1 ? mots[1] : "photo-" + n, mots.Count > 2 && mots[2] == "regard"); break;
                        case "cibles": EcrireCibles(); break;
                        case "ressenti": // « Comment je me sens » : quatre semaines d'exemple ; « ressenti vide » efface ; « ressenti feuille » photographie la page à imprimer ; « ressenti » les écrit
                            {
                                string quoi = mots.Count > 1 ? mots[1] : "";
                                if (quoi == "vide") Ressenti.Effacer();
                                if (quoi == "exemple")
                                {
                                    Ressenti.Effacer(); var alea = new Random(4); var raisons = new[] { "J'ai mal au ventre", "Je suis fatiguée", "J'ai faim", "Trop de bruit", "Je suis triste" };
                                    for (var d = Ressenti.Lundi(DateTime.Today).AddDays(-21); d <= DateTime.Today; d = d.AddDays(1))
                                        foreach (var h in new[] { 9, 12, 16, 19 })
                                        {
                                            var q = d.AddHours(h).AddMinutes(alea.Next(50)); if (q > DateTime.Now || alea.Next(5) == 0) continue;
                                            int tir = alea.Next(20), niv = tir < 12 ? 1 : tir < 16 ? 2 : tir < 19 ? 3 : 4; Ressenti.Noter(niv, q, niv >= 3 ? raisons[alea.Next(raisons.Length)] : "");
                                        }
                                }
                                if (quoi == "feuille")
                                {
                                    var f = (FrameworkElement)new Views.RessentiCarte().Feuille(794, 1123); var im = new System.Windows.Media.Imaging.RenderTargetBitmap(1588, 2246, 192, 192, System.Windows.Media.PixelFormats.Pbgra32); im.Render(f);
                                    var png = new System.Windows.Media.Imaging.PngBitmapEncoder(); png.Frames.Add(System.Windows.Media.Imaging.BitmapFrame.Create(im)); using (var s = File.Create(Path.Combine(_dir, "photos", "feuille.png"))) png.Save(s);
                                }
                                if (quoi == "") foreach (var note in Ressenti.Toutes()) Ecrire("   RESSENTI " + note.Quand.ToString("dd/MM HH:mm") + " niveau " + note.Niveau + " : " + note.Raison);
                                break;
                            }
                        case "chevauche": // deux cases qui se recouvrent sur la page ouverte : le regard ne saurait pas laquelle il vise
                            {
                                var l = Cibles().ToList(); int touches = 0;
                                for (int i = 0; i < l.Count; i++) for (int j = i + 1; j < l.Count; j++)
                                {
                                    var r = Rect.Intersect(l[i].Ecran, l[j].Ecran);
                                    if (r.IsEmpty || r.Width < 6 || r.Height < 6) continue;
                                    touches++; Ecrire("   CHEVAUCHE " + (mots.Count > 1 ? mots[1] + " : " : "") + l[i].Resume + "  ×  " + l[j].Resume + "  (" + r.Width.ToString("0") + " × " + r.Height.ToString("0") + ")");
                                }
                                Ecrire("   " + (mots.Count > 1 ? mots[1] + " : " : "") + l.Count + " cases, " + touches + " chevauchement(s)");
                                break;
                            }
                        case "regarde": await Regarder(mots.Count > 1 ? mots[1] : "", Nombre(mots, 2, 1.8), true); break;
                        case "regarde-jeu":
                            {
                                var zone = ZoneActivite();
                                var jeu = Cibles().Where(c => CibleDeJeu(c, zone)).ToList();
                                int rang = (int)Nombre(mots, 1, 1);
                                if (jeu.Count == 0) { Ecrire("   aucune cible dans la zone d'activité"); break; }
                                var c = jeu[Math.Max(0, Math.Min(jeu.Count, rang) - 1)];
                                Ecrire("   → " + c.Resume);
                                Sauter(c.Ecran.X + c.Ecran.Width / 2, c.Ecran.Y + c.Ecran.Height / 2);
                                await Task.Delay(Ms(Nombre(mots, 2, 1.8)));
                                break;
                            }
                        case "coup-d-oeil": await Regarder(mots.Count > 1 ? mots[1] : "", Nombre(mots, 2, 0.5), false); break;
                        case "personne": _fige = true; break; // plus personne devant : le pointeur reste figé là où le regard l'a laissé (jusqu'au prochain regard)
                        case "vise":
                            {
                                var p = PointFenetre(Nombre(mots, 1, 0.5), Nombre(mots, 2, 0.5));
                                Sauter(p.X, p.Y);
                                await Task.Delay(Ms(Nombre(mots, 3, 1.2)));
                                break;
                            }
                        case "balade": await Balader(Nombre(mots, 1, 3)); break;
                        case "trace": await Tracer(mots.Count > 1 ? mots[1] : "vague", Nombre(mots, 2, 6), Nombre(mots, 3, 0.25), Nombre(mots, 4, 0.3), Nombre(mots, 5, 0.75), Nombre(mots, 6, 0.85)); break;
                        case "joue": await JouerAuHasard(Nombre(mots, 1, 10), Nombre(mots, 2, 1.5)); break;
                        case "joue-bien": await JouerBien(Nombre(mots, 1, 10), Nombre(mots, 2, 1.5), Nombre(mots, 3, 0.2)); break;
                        case "aller": FermerSurcouches(); Appeler("Select", mots[1]); await Task.Delay(800); break;
                        case "essai": FermerSurcouches(); Appeler("OuvrirActivite", mots[1] + "|" + mots[2]); await Task.Delay(800); break;
                        case "monde": FermerSurcouches(); Appeler("SelectWorld", mots[1]); await Task.Delay(800); break;
                        case "lecons": FermerSurcouches(); Appeler("MontrerLesLecons", null); await Task.Delay(800); break;
                        case "lecon": // « lecon 12 » : la 12e leçon, tous chemins confondus (pour vérifier que chacune s'ouvre)
                            {
                                var v = Descendants(_w).OfType<Views.LearningView>().FirstOrDefault();
                                Ecrire("   → " + (v == null ? "Mes leçons n'est pas ouvert" : v.OuvrePourEssai((int)Nombre(mots, 1, 1))));
                                await Task.Delay(500);
                                break;
                            }
                        case "doigt": Doigt(mots.Count > 1 ? mots[1] : ""); await Task.Delay(500); break; // un bouton réservé à l'accompagnant
                        case "touche-la": // « touche-la SettingsBtn 0.12 » : un vrai doigt sur un élément nommé
                        case "clic-programme": // un clic fait par un programme, comme un logiciel de commande oculaire
                        {
                            var el = _w.FindName(mots[1]) as FrameworkElement;
                            if (el == null || !el.IsVisible) { Ecrire("   élément introuvable : " + mots[1]); break; }
                            var ou = el.PointToScreen(new Point(el.ActualWidth / 2, el.ActualHeight / 2));
                            if (mots[0] == "touche-la") await ToucherEcran(ou.X, ou.Y, Nombre(mots, 2, 0.12));
                            else { Sauter(ou.X, ou.Y); await Task.Delay(400); mouse_event(2, 0, 0, 0, UIntPtr.Zero); await Task.Delay(Ms(Nombre(mots, 2, 0.05))); mouse_event(4, 0, 0, 0, UIntPtr.Zero); }
                            await Task.Delay(500);
                            Ecrire("   COIN DES PARENTS : " + Etat());
                            break;
                        }
                        case "coin-exemple": ((MainWindow)_w).VitrineCoinExemple(mots[1]); await Task.Delay(700); Ecrire("   COIN DES PARENTS : " + Etat()); break; // la page comme chez une famille reliée (des identifiants inventés)
                        case "vingt-appuis": // la roue, touchée vingt fois pendant que le regard se promène partout, la roue comprise
                        {
                            int menus = 0, admins = 0, rates = 0, tours = (int)Nombre(mots, 1, 20); var alea = new Random(7);
                            for (int k = 0; k < tours; k++)
                            {
                                Appeler("CloseAdmin", null); ((MainWindow)_w).VitrineFermerCoin(); await Task.Delay(150);
                                var roue = (FrameworkElement)_w.FindName("SettingsBtn"); var c = roue.PointToScreen(new Point(roue.ActualWidth / 2, roue.ActualHeight / 2));
                                foreach (bool deux in new[] { false, true })
                                {
                                    bool pres = alea.Next(2) == 0; var ici = pres ? c : PointFenetre(0.1 + 0.8 * alea.NextDouble(), 0.2 + 0.7 * alea.NextDouble());
                                    Sauter(ici.X + alea.Next(-30, 31), ici.Y + alea.Next(-20, 21)); await Task.Delay(alea.Next(0, 220));
                                    await ToucherEcran(c.X, c.Y, 0.05 + 0.25 * alea.NextDouble()); await Task.Delay(350);
                                    var e = ((MainWindow)_w).VitrineCoin();
                                    if (!deux && e.StartsWith("menu")) menus++; else if (deux && e.EndsWith("OUVERTE")) admins++; else { rates++; Ecrire("   raté : " + (deux ? "deuxième" : "premier") + " appui → " + e); }
                                }
                            }
                            Appeler("CloseAdmin", null); ((MainWindow)_w).VitrineFermerCoin();
                            Ecrire("   VINGT APPUIS : menu " + menus + "/" + tours + " · administration " + admins + "/" + tours + " · ratés " + rates);
                            break;
                        }
                        case "coin-ferme": Appeler("CloseAdmin", null); ((MainWindow)_w).VitrineFermerCoin(); await Task.Delay(300); break;
                        case "coin-menu": Appeler("RoueTouchee", null); await Task.Delay(300); break;
                        case "clic-ici": mouse_event(2, 0, 0, 0, UIntPtr.Zero); await Task.Delay(50); mouse_event(4, 0, 0, 0, UIntPtr.Zero); await Task.Delay(400); break;
                        case "mouchard": Mouchard(); break;
                        case "dessous": { var p = PointFenetre(Nombre(mots, 1, 0.5), Nombre(mots, 2, 0.5)); Ecrire("   fenêtre sous ce point : " + Dessous((int)p.X, (int)p.Y)); break; }
                        case "coin": Ecrire("   COIN DES PARENTS : " + Etat()); break;
                        case "code-parent": ((MainWindow)_w).VitrineCode(mots.Count > 1 ? mots[1] : ""); break;
                        case "touche": await Toucher(Nombre(mots, 1, 0.5), Nombre(mots, 2, 0.5), Nombre(mots, 3, 0.12)); break; // un doigt posé là, tant de secondes
                        case "joue-doigt": await JouerAuDoigt((int)Nombre(mots, 1, 6), n); break; // des appuis courts et longs, et ce qui en arrive
                        case "doudou": await SimulerDoudou(mots.Count > 1 ? mots[1] : "repos", Nombre(mots, 2, 6)); break; // des trames de K21 simulées
                        case "tableau": Appeler(mots.Count > 1 && mots[1] == "ferme" ? "CloseComm" : "OpenComm", null); await Task.Delay(600); break; // le tableau posé sur un jeu
                        case "muet": Ecrire("   voix retenue : " + Speech.Hold + " · bruits retenus : " + SoundFx.Hold + " · jeu en pause : " + Games.GameControl.Paused); break;
                        case "montre-tout": // des éléments cachés faute de licence, montrés pour la photo
                            foreach (var elt in mots.Skip(1)) if (_w.FindName(elt) is FrameworkElement fe) { fe.Visibility = Visibility.Visible; fe.BringIntoView(); }
                            await Task.Delay(400); break;
                        case "copie": // le lien du presse-papiers
                            typeof(MainWindow).GetMethod("CopierLien", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic).Invoke(_w, new object[] { "https://eyzi.fr/web/#k=essai", _w.FindName("WebLienInfo"), "Le lien est copié. Collez-le dans la barre d'adresse d'un navigateur : Eyzi s'ouvre, déjà relié.", true });
                            Ecrire("   presse-papiers : " + Clipboard.GetText() + " · hors historique : " + Clipboard.ContainsData("CanIncludeInClipboardHistory")); break;
                        case "cases": // des réponses d'IA simulées dans la vraie grille : cases "Vanille=yaourt vanille" "Fraise=…"
                            {
                                Appeler("OuvrirEcoute", null); await Task.Delay(500);
                                const System.Reflection.BindingFlags F = System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic;
                                var ec = typeof(MainWindow).GetField("_ecoute", F).GetValue(_w);
                                ec.GetType().GetMethod("Montrer", F).Invoke(ec, new object[] { "grille" });
                                ec.GetType().GetMethod("PreparerGrille", F).Invoke(ec, new object[] { "ouverte", mots.Count - 1 });
                                foreach (var m in mots.Skip(1)) { var d = m.Split('='); ec.GetType().GetMethod("AjouterCase", F).Invoke(ec, new object[] { new Suggest.Reponse { Texte = d[0], Mot = d.Length > 1 ? d[1] : "", Emoji = d.Length > 2 ? d[2] : "🥣", Cle = "", Picto = "" }, "ouverte", false }); }
                                ec.GetType().GetMethod("FinDeFlux", F).Invoke(ec, null);
                                await Task.Delay(4000); break;
                            }
                        case "fatigue": ((Settings)typeof(MainWindow).GetField("_settings", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic).GetValue(_w)).VeilleFatigue = true; Appeler("DemanderSiFatigue", null); await Task.Delay(900); break; // « Tu es fatiguée ? », comme si la veille l'avait demandé
                        case "ou-est-on": Ecrire("   OÙ EST-ON : " + ((MainWindow)_w).VitrineOuEstOn()); break;
                        case "question": // l'adulte pose une question : la vraie grille (sans licence, les réponses devinées) ; « question "…" "Oui" » : puis l'enfant choisit
                            {
                                Appeler("OuvrirEcoute", null); await Task.Delay(400);
                                const System.Reflection.BindingFlags F = System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic;
                                var ec = typeof(MainWindow).GetField("_ecoute", F).GetValue(_w);
                                ec.GetType().GetMethod("Lancer", F).Invoke(ec, new object[] { mots[1], false, null });
                                await Task.Delay(3500);
                                if (mots.Count > 2)
                                {
                                    var choix = mots[2].Split('='); // « Du fromage=Je veux du fromage. » : avec la phrase écrite par l'IA
                                    ec.GetType().GetMethod("Choisir", F).Invoke(ec, new object[] { new Suggest.Reponse { Texte = choix[0], Mot = "", Emoji = "", Cle = "", Picto = "", Dit = choix.Length > 1 ? choix[1] : "" }, null, "fermee" });
                                    Ecrire("   " + mots[1] + " → " + choix[0] + " : LA VOIX DIT « " + Speech.Dite + " »");
                                    for (int k = 0; k < 40 && Speech.IsBusy; k++) await Task.Delay(150);
                                }
                                break;
                            }
                        case "ado": Ecrire("   ADO : " + ((MainWindow)_w).VitrineAdo(mots.Count > 1 ? mots[1] : "", mots.Count > 2 ? mots[2] : "")); await Task.Delay(500); break; // « ado oui | non | etat | lecon espace:2 | theme route | page parler »
                        case "ferme-admin": Appeler("CloseAdmin", null); await Task.Delay(400); break;
                        case "carnet": foreach (var nom in mots.Skip(1)) Appels.Ajouter(nom); Ecrire("   SES GENS : " + string.Join(" · ", Gens.Tous().Select(x => x.Nom + (x.Fiche != null ? " [passeport]" : "") + (x.Proche != null ? " [appels]" : "") + (x.Photo != null ? " [photo]" : "")))); break;       // des proches dans le carnet des appels
                        case "proche": await OuvrirProche(mots.Count > 1 ? mots[1] : "Mamie"); break;       // un proche, sur la vraie page eyzi.fr, dans une fenêtre hors de l'écran
                        case "proche-photo": // le proche met sa photo depuis son lien : la vraie page, le vrai serveur. « proche-photo <vidéo> <instant> <cadre> »
                        {
                            var f = Path.Combine(Path.GetTempPath(), "proche.jpg");
                            using (var p = Process.Start(new ProcessStartInfo(Environment.GetEnvironmentVariable("EYZI_FFMPEG") ?? "ffmpeg", "-y -loglevel error -ss " + mots[2] + " -i " + mots[1] + " -frames:v 1 -vf " + mots[3] + ",scale=900:-1 -q:v 2 \"" + f + "\"") { UseShellExecute = false, CreateNoWindow = true }))
                                await Task.Run(() => p.WaitForExit(60000));
                            await Proche("window.__img='" + Convert.ToBase64String(File.ReadAllBytes(f)) + "';1");
                            await Proche("(async()=>{const a=ms=>new Promise(o=>setTimeout(o,ms));HTMLInputElement.prototype.click=function(){};document.querySelector('.vs-actions button').click();await a(300);" +
                                "const d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob(window.__img),c=>c.charCodeAt(0))],'moi.jpg',{type:'image/jpeg'}));const i=document.querySelector('#vs-fichier');i.files=d.files;i.dispatchEvent(new Event('change'));" +
                                "for(let k=0;k<40&&!document.querySelector('.vs-oui');k++)await a(100);await a(1200);document.querySelector('.vs-oui').click();})();1");
                            await Task.Delay(700); await PhotoProche("cadrage"); await Task.Delay(4500);
                            Ecrire("   LA PAGE DU PROCHE DIT : " + await Proche("document.querySelector('.vs-visage p').textContent"));
                            await PhotoProche("envoyee");
                            break;
                        }
                        case "visages": // ce que la tablette a reçu
                            foreach (var x in Appels.Liste()) Ecrire("   VISAGE de " + x.Nom + " : " + (Visages.Chemin(x) is string v ? new FileInfo(v).Length + " octets" : "aucun"));
                            break;
                        case "visages-serveur": // une tablette neuve demande : y a-t-il une photo pour ces liens ?
                            Ecrire("   CHEZ EYZI.FR : " + await Proche("0") + " " + await VisagesServeur(mots.Count > 1 ? mots[1] : "")); break;
                        case "proche-clic": await Proche("document.querySelector('" + mots[1] + "').click()"); break;
                        case "proche-ecrit": await Proche("document.querySelector('#question').value=" + JsTexte(mots[1]) + ";document.querySelector('#poser button').click()"); break;
                        case "proche-voit": Ecrire("   LE PROCHE VOIT : " + await Proche("(()=>{const t=s=>{const e=document.querySelector(s);return e&&!e.hidden&&e.offsetParent!==null?e.innerText.replace(/\\n+/g,' / '):'-'};const v=document.querySelector('#eux');return 'présence « '+(document.querySelector('#presence')||{}).textContent+' » · message « '+t('#message')+' » · réponse « '+t('#reponse')+' » · image '+(v?v.videoWidth+'x'+v.videoHeight+' à '+v.currentTime.toFixed(1)+' s':'?')+' · écran '+(document.querySelector('#appel').hidden?'accueil':'appel')})()")); break;
                        case "doudou-cale": // comme l'adulte qui touche « 1. debout » puis « 2. sur le dos »
                            typeof(MainWindow).GetMethod("DoudouPose_Click", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic).Invoke(_w, new object[] { new System.Windows.Controls.Button { Tag = mots[1] }, null });
                            Ecrire("   calage : " + ((_w.FindName("DoudouCalageEtat") as System.Windows.Controls.TextBlock)?.Text)); break;
                        case "code-doudou": // l'adulte entre le code d'un doudou sur la page : le vrai téléchargement, depuis eyzi.fr
                            { var v = Descendants(_w).OfType<DoudouView>().FirstOrDefault(); if (v == null) { Ecrire("   pas de page"); break; } Ecrire("   CODE : " + await v.EssayerCode(mots.Count > 1 ? mots[1] : "")); break; }
                        case "vie-exemple": // un souvenir d'exemple (vitrine/vie-exemple), comme s'il arrivait du téléphone
                            {
                                var de = Path.Combine(Path.GetDirectoryName(Environment.GetEnvironmentVariable("EYZI_VITRINE_PARCOURS") ?? "") ?? "", "vie-exemple");
                                var vers = Path.Combine(LivreDeVie.Dir, "exemple-coeur"); Directory.CreateDirectory(vers);
                                File.Copy(Path.Combine(de, "souvenir.json"), Path.Combine(vers, "souvenir.json"), true);
                                // ses photos : des images d'une vidéo libre, prises sur place (elles ne sont pas dans le dépôt)
                                foreach (var li in File.ReadAllLines(Path.Combine(de, "images.txt")).Where(x => x.Length > 0 && x[0] != '#'))
                                {
                                    var c = li.Split(' ');
                                    using (var p = Process.Start(new ProcessStartInfo(Environment.GetEnvironmentVariable("EYZI_FFMPEG") ?? "ffmpeg", "-y -loglevel error -ss " + c[1] + " -i " + c[2] + " -frames:v 1 -vf scale=1440:-1 -q:v 2 \"" + Path.Combine(vers, c[0]) + "\"") { UseShellExecute = false, CreateNoWindow = true }))
                                        await Task.Run(() => p.WaitForExit(60000));
                                    Ecrire("   " + c[0] + " : " + (File.Exists(Path.Combine(vers, c[0])) ? new FileInfo(Path.Combine(vers, c[0])).Length + " octets" : "absente"));
                                }
                                Descendants(_w).OfType<VieView>().FirstOrDefault()?.Recharger(); break;
                            }
                        case "passeport-exemple": // de vraies fiches chiffrées par la page du téléphone (personnages dessinés), déchiffrées et rangées comme à la relève
                            foreach (var f in Directory.GetFiles(Path.Combine(Path.GetDirectoryName(Environment.GetEnvironmentVariable("EYZI_VITRINE_PARCOURS") ?? "") ?? "", "passeport-exemple"), "*.enc"))
                            { var m = Regex.Match(Path.GetFileName(f), @"^([a-z0-9]+)_(\d{17})"); Passeport.Ranger(FamilyCloud.DechiffrerPourEssai("mot de passe famille", "famille123", File.ReadAllBytes(f)), m.Groups[1].Value, m.Groups[2].Value); }
                            Ecrire("   PASSEPORT : " + string.Join(" · ", Passeport.Toutes().Select(x => x.Rub + "/" + x.Titre + (x.Photo == null ? " (sans photo)" : ""))));
                            Descendants(_w).OfType<AccueilView>().FirstOrDefault()?.MontrerVie(); Descendants(_w).OfType<VieView>().FirstOrDefault()?.Recharger(); break;
                        case "voix": // voix siwis "Bonjour" : une phrase avec une voix de l'application (gardée dans son/ pendant le film)
                            if (mots[1] == "doudou") Speech.SayDoudou(mots[2]); else { PiperTts.Voice = mots[1]; await Task.Delay(1500); Speech.SayAlways(mots[2]); } await Task.Delay(1500);
                            for (int k = 0; k < 60 && Speech.IsBusy; k++) await Task.Delay(150);
                            Ecrire("   VOIX " + mots[1] + " : " + mots[2]); await Task.Delay(700); break;
                        case "doudou-panne": Doudou3D.EnPanne(); await Task.Delay(500); break; // comme sur une tablette qui ne sait pas l'afficher
                        case "doudou-choix": Appeler("DoudouChoisir", mots[1]); await Task.Delay(800); break; // la photo touchée dans les réglages
                        case "doudou-accueil": Appeler("DoudouSurAccueil", mots.Count > 1 ? mots[1] : "oui"); await Task.Delay(500); break; // la case à cocher des réglages
                        case "dit-au-tableau": // l'enfant dit une phrase avec le grand tableau, ouvert par-dessus le doudou
                            Descendants(_w).OfType<DoudouView>().FirstOrDefault()?.Entendre(mots.Count > 1 ? mots[1] : ""); break;
                        case "message-parent": Appeler("ShowParentNotice", mots.Count > 1 ? mots[1] : "essai"); await Task.Delay(500); break;
                        case "doudou-etat":
                            { var v = Descendants(_w).OfType<DoudouView>().FirstOrDefault(); v?.DemanderEtat(); await Task.Delay(500); Ecrire("   À L'ÉCRAN : " + (v?.Etat ?? "pas de page")); break; }
                        case "photo-doudou":
                            { var v = Descendants(_w).OfType<DoudouView>().FirstOrDefault()?.Vue; if (v?.CoreWebView2 == null) { Ecrire("   pas de page"); break; } using (var s = File.Create(Path.Combine(_dir, "photos", mots[1] + ".png"))) { var prise = v.CoreWebView2.CapturePreviewAsync(Microsoft.Web.WebView2.Core.CoreWebView2CapturePreviewImageFormat.Png, s); if (await Task.WhenAny(prise, Task.Delay(15000)) == prise) Ecrire("   image " + mots[1]); else { Ecrire("   image " + mots[1] + " : pas de réponse"); break; } } break; }
                        case "camera": MirrorCamera.Fausse = mots.Count > 1 && mots[1] != "aucune" ? mots[1] + "|" + (mots.Count > 2 ? mots[2] : "0") : null; break; // une vidéo libre à la place de la caméra : « camera https://… 1.5 »
                        case "zone": Ecrire(Appuyer == null ? "   pas de jeu dessiné" : "   zone " + mots[1]); Appuyer?.Invoke(mots[1]); await Task.Delay(300); break; // une zone d'un jeu dessiné, par son nom
                        case "photo-appel": await PhotoAppel(mots.Count > 1 ? mots[1] : "appel"); break;
                        case "montre": // fait défiler jusqu'à un élément nommé
                            (_w.FindName(mots.Count > 1 ? mots[1] : "") as FrameworkElement)?.BringIntoView(); await Task.Delay(500); break;
                        case "type-de": // ce que la tablette comprend d'une question, sans IA
                            Ecrire("   " + mots[1] + " → " + Suggest.TypeDe(mots[1]) + (Suggest.EstSimple(mots[1]) ? " · immédiate" : " · IA")); break;
                        case "ecran-tactile": Ecrire("   écrans tactiles vus par l'application : " + System.Windows.Input.Tablet.TabletDevices.Count); break;
                        case "messages": CompterMessages(); break;
                        case "touche-bulles": await ToucherBulles((int)Nombre(mots, 1, 6), Nombre(mots, 2, 0.12)); break;
                        case "repos": Appeler("VitrineRepos", mots.Count > 1 ? mots[1] : "3"); break; // l'écran de repos après N minutes, comme chez les familles
                        case "au-doigt": Appeler("VitrineAuDoigt", mots.Count > 1 ? mots[1] : "oui"); await Task.Delay(300); break;
                        case "admin": Appeler("OpenAdmin", null); Appeler("ShowAdminPage", mots.Count > 1 ? mots[1] : "regard"); await Task.Delay(500); break;
                        case "ferme": FermerSurcouches(); await Task.Delay(500); break;
                        case "parler": if (!CommBoard.IsOpen) Appeler("OpenComm", null); await Task.Delay(800); break;
                        case "ailleurs": Sauter(-60, -60); break;
                        case "fin": await Finir(); return;
                        default: Ecrire("   commande inconnue : " + cmd); break;
                    }
                }
                catch (Exception ex) { Ecrire("   ERREUR : " + ex.Message); }
            }
            await Finir();
        }

        private static async Task Finir()
        {
            Ecrire("Fin du parcours");
            ArreterFilm();
            try { await _photos; } catch { }
            try { File.WriteAllText(Path.Combine(_dir, "FINI.txt"), "ok"); } catch { }
            await Task.Delay(500);
            try { _journal?.Flush(); } catch { }
            Application.Current.Shutdown();
        }

        private static List<string> Decouper(string ligne)
        {
            var mots = new List<string>();
            var sb = new StringBuilder();
            bool guillemets = false;
            foreach (var c in ligne)
            {
                if (c == '"') { guillemets = !guillemets; continue; }
                if (char.IsWhiteSpace(c) && !guillemets)
                {
                    if (sb.Length > 0) { mots.Add(sb.ToString()); sb.Clear(); }
                    continue;
                }
                sb.Append(c);
            }
            if (sb.Length > 0) mots.Add(sb.ToString());
            return mots;
        }

        private static double Nombre(List<string> mots, int i, double defaut) =>
            i < mots.Count && double.TryParse(mots[i].Replace(',', '.'), NumberStyles.Float, CultureInfo.InvariantCulture, out var v) ? v : defaut;

        private static int Ms(double secondes) => (int)Math.Max(0, Math.Round(secondes * 1000));

        private static void Appeler(string methode, string arg)
        {
            var m = typeof(MainWindow).GetMethod(methode, System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Public);
            if (m == null) { Ecrire("   méthode introuvable : " + methode); return; }
            m.Invoke(_w, m.GetParameters().Length == 0 ? new object[0] : new object[] { m.GetParameters()[0].ParameterType == typeof(bool) ? (object)false : arg });
        }

        // ───────────────────────────── Le doigt ───────────────────
        [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential)]
        private struct PointeurInfo
        {
            public int Type; public uint Id, Image, Drapeaux; public IntPtr Appareil, Fenetre;
            public int Px, Py, Hx, Hy, RPx, RPy, RHx, RHy; public uint Temps, Historique; public int Donnee; public uint Touches; public ulong Compteur; public int Bouton;
        }
        [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential)]
        private struct DoigtInfo { public PointeurInfo P; public int TDrapeaux, TMasque; public int G, H, D, B, Rg, Rh, Rd, Rb; public uint Orientation, Pression; }
        [System.Runtime.InteropServices.DllImport("user32.dll", SetLastError = true)] private static extern bool InitializeTouchInjection(uint max, uint mode);
        [System.Runtime.InteropServices.DllImport("user32.dll", SetLastError = true)] private static extern bool InjectTouchInput(uint n, [System.Runtime.InteropServices.In] DoigtInfo[] d);
        private static bool? _tactile;

        private static bool Doigt(int x, int y, uint drapeaux)
        {
            var d = new DoigtInfo { TMasque = 0x7, Orientation = 90, Pression = 32000, G = x - 3, H = y - 3, D = x + 3, B = y + 3 };
            d.P.Type = 2; d.P.Id = 0; d.P.Px = x; d.P.Py = y; d.P.Drapeaux = drapeaux;
            return InjectTouchInput(1, new[] { d });
        }

        private static async Task Toucher(double fx, double fy, double secondes) { var p = PointFenetre(fx, fy); await ToucherEcran(p.X, p.Y, secondes); }

        private static async Task ToucherEcran(double x, double y, double secondes)
        {
            if (_tactile == null) { _tactile = InitializeTouchInjection(1, 3); Ecrire("   écran tactile simulé : " + (_tactile == true ? "prêt" : "refusé (" + System.Runtime.InteropServices.Marshal.GetLastWin32Error() + ")")); }
            if (_tactile != true) return;
            int ix = (int)x, iy = (int)y;
            bool ok = Doigt(ix, iy, 0x2 | 0x4 | 0x10000);            // posé
            var fin = DateTime.Now.AddSeconds(secondes);
            while (DateTime.Now < fin) { await Task.Delay(20); Doigt(ix, iy, 0x2 | 0x4 | 0x20000); } // tenu
            ok &= Doigt(ix, iy, 0x40000);                            // levé
            Ecrire("   doigt à " + ix + ";" + iy + " pendant " + secondes.ToString("0.00") + " s" + (ok ? "" : " (refusé : " + System.Runtime.InteropServices.Marshal.GetLastWin32Error() + ")"));
            await Task.Delay(120);
        }

        /// <summary>Le témoin d'un banc au doigt : un parcours qui contient « # TEMOIN » laisse Windows garder les appuis longs.</summary>
        public static bool SansReglageDuDoigt
        {
            get { try { var p = Environment.GetEnvironmentVariable("EYZI_VITRINE_PARCOURS"); return p != null && File.ReadAllText(p).Contains("# TEMOIN"); } catch { return false; } }
        }

        private static readonly SortedDictionary<string, int> _messages = new SortedDictionary<string, int>();
        private static bool _compte;
        /// <summary>Ce que Windows et WPF ont envoyé à la fenêtre depuis la dernière fois (pour comprendre un appui perdu).</summary>
        private static void CompterMessages()
        {
            if (!_compte)
            {
                _compte = true;
                void Un(string n) { _messages.TryGetValue(n, out int k); _messages[n] = k + 1; }
                (PresentationSource.FromVisual(_w) as System.Windows.Interop.HwndSource)?.AddHook((IntPtr h, int msg, IntPtr w, IntPtr l, ref bool fait) =>
                {
                    if (msg == 0x201) Un("Windows : bouton gauche"); else if (msg == 0x204) Un("Windows : bouton droit"); else if (msg == 0x240) Un("Windows : tactile");
                    else if (msg == 0x246) Un("Windows : pointeur posé"); else if (msg == 0x2CC) Un("Windows : question sur l'appui long");
                    return IntPtr.Zero;
                });
                _w.AddHandler(UIElement.PreviewStylusDownEvent, new System.Windows.Input.StylusDownEventHandler((s, e) => Un("WPF : stylet")), true);
                _w.AddHandler(UIElement.PreviewTouchDownEvent, new EventHandler<System.Windows.Input.TouchEventArgs>((s, e) => Un("WPF : doigt")), true);
                _w.AddHandler(UIElement.PreviewMouseLeftButtonDownEvent, new System.Windows.Input.MouseButtonEventHandler((s, e) => Un("WPF : souris")), true);
            }
            else Ecrire("   MESSAGES " + string.Join(" · ", _messages.Select(m => m.Key + " " + m.Value)));
            _messages.Clear();
        }

        /// <summary>Un K21 qui n'existe pas : ses octets passent par le vrai décodeur, comme s'ils venaient du Bluetooth.</summary>
        private static bool _cale;
        private static async Task SimulerDoudou(string scene, double secondes)
        {
            var debut = Stopwatch.StartNew();
            var reglages = (Settings)typeof(MainWindow).GetField("_settings", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic).GetValue(_w);
            if (string.IsNullOrEmpty(reglages.DoudouAdresse)) { reglages.DoudouAdresse = "A1B2C3D4E5F6"; reglages.Save(); Appeler("DoudouChoisi", null); Capteurs.Doudou.Demarrer(reglages.DoudouAdresse); await Task.Delay(1500); Ecrire("   Bluetooth de cette machine : " + Capteurs.Doudou.Etat); debut.Restart(); }
            while (debut.Elapsed.TotalSeconds < secondes)
            {
                Capteurs.Doudou.Etat = "ecoute"; // la machine de test n'a pas de Bluetooth
                double t = debut.Elapsed.TotalSeconds, x = 0, y = 0, z = 1;
                if (scene == "bouge") { x = 0.35 * Math.Sin(3 * t); y = 0.3 * Math.Cos(2.3 * t); }
                else if (scene == "secoue") { x = 1.6 * Math.Sin(19 * t); z = 1 + 0.8 * Math.Cos(23 * t); }
                else if (scene == "tombe") { if (t < 1) { } else if (t < 1.45) { z = 0.1; } else if (t < 1.75) { x = 1.5; y = 2.1; z = 1.8; } else { x = 0.98; z = 0.15; } }
                else if (scene == "dos") { y = 0; z = 1; }
                else if (scene == "penche") { x = 0.5; y = 0.866; z = 0; }
                else if (scene == "tete-en-bas") { y = -1; z = 0; }
                else if (scene == "debout") { y = 1; z = 0; }
                else if (scene == "berce") { double a = 0.14 * Math.Sin(2.4 * t); x = Math.Sin(a); y = Math.Cos(a); z = 0; }
                if (scene == "dos" || scene == "penche" || scene == "tete-en-bas" || scene == "debout" || scene == "berce" || scene == "secoue" && _cale)
                {   // le capteur n'est jamais cousu droit : on tourne ce qu'il sent (0,7 puis -1,1 puis 0,4 radian)
                    void T(ref double p, ref double q, double an) { double c = Math.Cos(an), s = Math.Sin(an), u = c * p - s * q; q = s * p + c * q; p = u; }
                    T(ref y, ref z, 0.7); T(ref z, ref x, -1.1); T(ref x, ref y, 0.4); _cale = true;
                }
                byte[] o(double v) { int n = (int)(v * 1000 + _rng.Next(-12, 12)); return new[] { (byte)(n >> 8), (byte)n }; }
                var trame = new byte[] { 0x24, 0x15, 0x0B, 0xA9, 22, 7, 4 }.Concat(o(x)).Concat(o(y)).Concat(o(z)).ToArray();
                Capteurs.Doudou.Recevoir("A1B2C3D4E5F6", -48, Capteurs.TrameKkm.LireFabricant(trame));
                await Task.Delay(100);
            }
            Ecrire("   doudou, scène « " + scene + " » : dernier geste " + Capteurs.Doudou.DernierGeste);
        }

        private static Microsoft.Web.WebView2.Wpf.WebView2 _proche;
        private static string JsTexte(string s) => "'" + (s ?? "").Replace("\\", "\\\\").Replace("'", "\\'") + "'";

        private static async Task OuvrirProche(string nom)
        {
            var p = Appels.Ajouter(nom);
            Settings.Load().RecevoirAppels = true;
            Appeler("ConnecterAppels", null);
            _proche = new Microsoft.Web.WebView2.Wpf.WebView2();
            var f = new Window { Title = "Le téléphone de " + nom, Width = 400, Height = 760, Left = 3000, Top = 0, WindowStartupLocation = WindowStartupLocation.Manual, ShowActivated = false, ShowInTaskbar = false, Content = _proche };
            f.Show();
            try { await _proche.EnsureCoreWebView2Async(await Appels.Environnement()); } catch (Exception ex) { Ecrire("   WebView2 : " + ex.Message); return; }
            _proche.CoreWebView2.PermissionRequested += (o, e) => e.State = Microsoft.Web.WebView2.Core.CoreWebView2PermissionState.Allow;
            _proche.CoreWebView2.NavigationCompleted += (o, e) => Ecrire("   page du proche : " + (e.IsSuccess ? "chargée" : "échec " + e.WebErrorStatus));
            _proche.CoreWebView2.Navigate(Appels.Lien(p, Settings.Load()));
            _w.Activate();
        }

        private static async Task PhotoProche(string nom)
        {
            try { using (var s = File.Create(Path.Combine(_dir, "photos", "proche-" + nom + ".png"))) await _proche.CoreWebView2.CapturePreviewAsync(Microsoft.Web.WebView2.Core.CoreWebView2CapturePreviewImageFormat.Png, s); } catch (Exception ex) { Ecrire("   " + ex.Message); }
        }

        private static readonly Dictionary<string, string> _liens = new Dictionary<string, string>();
        private static async Task<string> VisagesServeur(string nom)
        {
            var p = Appels.Liste().FirstOrDefault(x => x.Nom == nom); if (p != null) _liens[nom] = p.Secret;
            if (!_liens.TryGetValue(nom, out var s)) return "lien inconnu";
            using (var h = new System.Net.Http.HttpClient()) { var r = await h.PostAsync("https://eyzi.fr/api/visage", new System.Net.Http.StringContent("{\"faire\":\"voir\",\"boites\":[\"" + Visages.Boite(s) + "\"]}", Encoding.UTF8, "application/json")); return (int)r.StatusCode + " " + Regex.Replace(await r.Content.ReadAsStringAsync(), "[0-9a-f]{32}", "(boîte)"); }
        }

        private static async Task<string> Proche(string js)
        {
            if (_proche?.CoreWebView2 == null) return "pas de page";
            try { return Regex.Unescape(await _proche.CoreWebView2.ExecuteScriptAsync(js)).Trim('"'); } catch (Exception ex) { return ex.Message; }
        }

        /// <summary>L'image de l'appel ne se voit pas dans « photo » (elle est peinte par le navigateur) : on la demande au navigateur, des deux côtés.</summary>
        private static async Task PhotoAppel(string nom)
        {
            foreach (var (v, n) in new[] { (Descendants(_w).OfType<Microsoft.Web.WebView2.Wpf.WebView2>().FirstOrDefault(x => x.CoreWebView2 != null && x.CoreWebView2.Source.Contains(Appels.Hote)), nom + "-tablette"), (_proche, nom + "-proche") })
                try
                {
                    if (v?.CoreWebView2 == null) { Ecrire("   pas d'image : " + n); continue; }
                    var s = new MemoryStream();
                    var prise = v.CoreWebView2.CapturePreviewAsync(Microsoft.Web.WebView2.Core.CoreWebView2CapturePreviewImageFormat.Png, s);
                    // Le navigateur ne rend parfois jamais l'image d'une page qui ne se redessine pas : on n'attend pas plus de cinq secondes.
                    if (await Task.WhenAny(prise, Task.Delay(5000)) != prise) { Ecrire("   image " + n + " : pas rendue par le navigateur"); continue; }
                    await prise; File.WriteAllBytes(Path.Combine(_dir, "photos", n + ".png"), s.ToArray());
                    Ecrire("   image " + n);
                }
                catch (Exception ex) { Ecrire("   image " + n + " : " + ex.Message); }
        }

        private static int _appuisRecus, _clicsRecus;
        private static bool _compteurs;

        /// <summary>Joue au doigt, un appui court (0,12 s) puis un long (0,8 s) à tour de rôle, et compte ce que l'application a reçu.</summary>
        private static async Task JouerAuDoigt(int appuis, int ligne)
        {
            if (!_compteurs)
            {
                _compteurs = true;
                _w.AddHandler(UIElement.PreviewMouseLeftButtonDownEvent, new System.Windows.Input.MouseButtonEventHandler((s, e) => _appuisRecus++), true);
                _w.AddHandler(System.Windows.Controls.Primitives.ButtonBase.ClickEvent, new RoutedEventHandler((s, e) => _clicsRecus++), true);
                Ecrire("   écrans tactiles vus par l'application : " + System.Windows.Input.Tablet.TabletDevices.Count);
            }
            int[] faits = new int[2], recus = new int[2], clics = new int[2];
            for (int i = 0; i < appuis; i++)
            {
                var zone = ZoneActivite();
                var possibles = Cibles().Where(c => CibleDeJeu(c, zone)).ToList();
                Point p;
                if (possibles.Count > 0) { var r = possibles[_rng.Next(possibles.Count)].Ecran; p = new Point(r.X + r.Width / 2, r.Y + r.Height / 2); }
                else p = PointSur(zone, 0.14);
                int long_ = i % 2, a = _appuisRecus, k = _clicsRecus;
                await ToucherEcran(p.X, p.Y, long_ == 1 ? 0.8 : 0.12);
                await Task.Delay(250);
                faits[long_]++;
                if (_appuisRecus > a) recus[long_]++;
                if (_clicsRecus > k) clics[long_]++;
                await Task.Delay(450);
            }
            Ecrire("   DOIGT ligne " + ligne + " : courts " + recus[0] + "/" + faits[0] + " reçus, " + clics[0] + " clics ; longs " + recus[1] + "/" + faits[1] + " reçus, " + clics[1] + " clics");
        }

        /// <summary>Touche les bulles de « Bulles magiques » là où elles sont, et dit combien ont éclaté.</summary>
        private static async Task ToucherBulles(int n, double secondes)
        {
            var jeu = Descendants(_w).OfType<Games.MagicGame>().FirstOrDefault();
            if (jeu == null) { Ecrire("   le jeu des bulles n'est pas ouvert"); return; }
            int avant = jeu.Eclatees, essais = 0;
            for (int i = 0; i < n; i++)
            {
                var p = jeu.UneBulle();
                if (p == null) { await Task.Delay(500); continue; }
                essais++;
                await ToucherEcran(p.Value.X, p.Value.Y, secondes);
                await Task.Delay(250);
            }
            Ecrire("   BULLES : " + essais + " touchées au doigt, " + (jeu.Eclatees - avant) + " éclatées");
        }

        private static IEnumerable<DependencyObject> Descendants(DependencyObject d)
        {
            int n = VisualTreeHelper.GetChildrenCount(d);
            for (int i = 0; i < n; i++)
            {
                var c = VisualTreeHelper.GetChild(d, i);
                yield return c;
                foreach (var x in Descendants(c)) yield return x;
            }
        }

        /// <summary>Appuie sur un bouton comme un doigt : ceux de l'accompagnant ne répondent pas au regard.</summary>
        private static void Doigt(string texte)
        {
            var q = Normaliser(texte);
            foreach (var b in Descendants(_w).OfType<System.Windows.Controls.Button>())
            {
                if (!b.IsVisible || !b.IsEnabled) continue;
                var sb = new StringBuilder();
                Textes(b, sb, 0);
                if (Normaliser(sb.ToString()).IndexOf(q, StringComparison.OrdinalIgnoreCase) < 0) continue;
                Ecrire("   → doigt sur « " + Normaliser(sb.ToString()) + " »");
                b.RaiseEvent(new RoutedEventArgs(System.Windows.Controls.Primitives.ButtonBase.ClickEvent, b));
                return;
            }
            Ecrire("   bouton introuvable : " + texte);
        }

        /// <summary>Referme le tableau de communication s'il est ouvert par-dessus (comme le bouton « Retour au jeu »).</summary>
        private static void FermerSurcouches()
        {
            if (!CommBoard.IsOpen) return;
            Ecrire("   tableau de communication ouvert : on le referme");
            Appeler("CloseComm", null);
        }

        // ───────────────────────────── Le regard ─────────────────────────────
        private static bool _regardRetenu;
        private static void Lacher()
        {
            if (!_regardRetenu) return;
            _regardRetenu = false;
            _w.Dispatcher.BeginInvoke(new Action(GazeGate.Pop));
        }

        private static volatile bool _fige;
        private static void Sauter(double x, double y)
        {
            _fige = false;
            Lacher();
            lock (_verrou)
            {
                var (cx, cy) = PositionActuelle(Stopwatch.GetTimestamp());
                _depX = cx; _depY = cy;
                _fixX = x; _fixY = y;
                double dist = Math.Sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
                double ms = Math.Min(170, 70 + dist * 0.09);
                _sautDebut = Stopwatch.GetTimestamp();
                _sautDuree = (long)(ms / 1000.0 * Stopwatch.Frequency);
            }
        }

        /// <summary>Le regard qui suit doucement (poursuite) : pas de saut, la position change un peu à chaque fois.</summary>
        private static void Glisser(double x, double y)
        {
            Lacher();
            lock (_verrou) { _fixX = x; _fixY = y; _depX = x; _depY = y; _sautDuree = 0; }
        }

        /// <summary>« trace » : le regard suit une forme (vague, spirale, huit, boucle) dans un rectangle de la fenêtre,
        /// comme un enfant qui peint ou sculpte avec les yeux.</summary>
        private static async Task Tracer(string forme, double secondes, double fx0, double fy0, double fx1, double fy1)
        {
            var a = PointFenetre(fx0, fy0); var b = PointFenetre(fx1, fy1);
            double cx = (a.X + b.X) / 2, cy = (a.Y + b.Y) / 2, rx = Math.Abs(b.X - a.X) / 2, ry = Math.Abs(b.Y - a.Y) / 2;
            // on rejoint le départ d'un saut, puis on suit
            (double, double) Pt(double t)
            {
                double u = t / Math.Max(0.1, secondes);
                switch (forme)
                {
                    case "spirale": { double r = 0.12 + 0.88 * (0.5 - 0.5 * Math.Cos(2 * Math.PI * u)); double ang = t * 2.6; return (cx + rx * r * Math.Cos(ang), cy + ry * r * Math.Sin(ang)); }
                    case "huit": { double ang = t * 1.5; return (cx + rx * Math.Sin(ang), cy + ry * Math.Sin(2 * ang) * 0.8); }
                    case "boucle": { double ang = t * 1.3; return (cx + rx * Math.Sin(3 * ang + 0.5), cy + ry * Math.Sin(2 * ang)); }
                    default: { double x = 0.5 - 0.5 * Math.Cos(Math.PI * t / 2.2); return (a.X + (b.X - a.X) * x, cy + ry * Math.Sin(t * 3.4)); }   // vague
                }
            }
            var d = Pt(0); Sauter(d.Item1, d.Item2); await Task.Delay(260);
            var debut = _depuisDebut.Elapsed.TotalSeconds;
            while (true)
            {
                double t = _depuisDebut.Elapsed.TotalSeconds - debut;
                if (t >= secondes) break;
                var q = Pt(t); Glisser(q.Item1, q.Item2);
                await Task.Delay(16);
            }
        }

        private static (double, double) PositionActuelle(long maintenant)
        {
            if (_sautDuree <= 0) return (_fixX, _fixY);
            double k = (maintenant - _sautDebut) / (double)_sautDuree;
            if (k >= 1) return (_fixX, _fixY);
            k = k < 0 ? 0 : k;
            double e = k < 0.5 ? 4 * k * k * k : 1 - Math.Pow(-2 * k + 2, 3) / 2; // départ doux, arrivée douce
            return (_depX + (_fixX - _depX) * e, _depY + (_fixY - _depY) * e);
        }

        private static double Gauss()
        {
            double u1 = 1.0 - _rng.NextDouble(), u2 = _rng.NextDouble();
            return Math.Sqrt(-2.0 * Math.Log(u1)) * Math.Cos(2 * Math.PI * u2);
        }

        private static void BougerLeCurseur()
        {
            while (true)
            {
                try
                {
                    double x, y;
                    if (_fige) { Thread.Sleep(30); continue; }
                    lock (_verrou)
                    {
                        (x, y) = PositionActuelle(Stopwatch.GetTimestamp());
                        // Le tremblement d'une fixation (quelques pixels) et une lente dérive : un vrai regard n'est jamais immobile.
                        _bruitX = 0.82 * _bruitX + 1.5 * Gauss();
                        _bruitY = 0.82 * _bruitY + 1.5 * Gauss();
                        _deriveX = 0.995 * _deriveX + 0.25 * Gauss();
                        _deriveY = 0.995 * _deriveY + 0.25 * Gauss();
                    }
                    if (x > -40 && y > -40) { x += _bruitX + _deriveX; y += _bruitY + _deriveY; }
                    SetCursorPos((int)Math.Round(x), (int)Math.Round(y));
                }
                catch { }
                Thread.Sleep(8);
            }
        }

        private static Point PointFenetre(double fx, double fy)
        {
            var root = _w.RootGrid;
            return root.PointToScreen(new Point(root.ActualWidth * fx, root.ActualHeight * fy));
        }

        // ───────────────────────────── Les cibles ─────────────────────────────
        private sealed class Cible
        {
            public FrameworkElement El;
            public Rect Ecran;
            public string Texte = "", Nom = "", Etiquette = "";
            public string Resume => (Nom.Length > 0 ? "#" + Nom + " " : "") + (Etiquette.Length > 0 ? "@" + Etiquette + " " : "") + "« " + Texte + " »"
                + FormattableString.Invariant($" [{Ecran.X:0},{Ecran.Y:0} {Ecran.Width:0}×{Ecran.Height:0}]");
        }

        private static List<Cible> Cibles()
        {
            var liste = new List<Cible>();
            foreach (var t in GazeTargets.Collect(_w.RootGrid))
            {
                var c = new Cible { El = t.Element, Ecran = t.ScreenRect, Nom = t.Element.Name ?? "", Etiquette = t.Element.Tag as string ?? "" };
                var sb = new StringBuilder();
                Textes(t.Element, sb, 0);
                if (t.Element is ContentControl cc && cc.Content is string s) sb.Append(' ').Append(s);
                if (t.Element.ToolTip is string tip) sb.Append(' ').Append(tip);
                var nomAuto = System.Windows.Automation.AutomationProperties.GetName(t.Element);
                if (!string.IsNullOrWhiteSpace(nomAuto)) sb.Append(' ').Append(nomAuto);
                c.Texte = Normaliser(sb.ToString());
                liste.Add(c);
            }
            // L'ordre de l'écran : de haut en bas, puis de gauche à droite.
            return liste.OrderBy(c => Math.Round(c.Ecran.Y / 40)).ThenBy(c => c.Ecran.X).ToList();
        }

        private static void Textes(DependencyObject d, StringBuilder sb, int profondeur)
        {
            if (d == null || profondeur > 40) return;
            if (d is TextBlock tb && !string.IsNullOrWhiteSpace(tb.Text)) sb.Append(' ').Append(tb.Text);
            int n = VisualTreeHelper.GetChildrenCount(d);
            for (int i = 0; i < n; i++) Textes(VisualTreeHelper.GetChild(d, i), sb, profondeur + 1);
        }

        private static string Normaliser(string s) =>
            System.Text.RegularExpressions.Regex.Replace((s ?? "").Replace('’', '\'').Replace('\u00A0', ' ').Replace('\u202F', ' '), @"\s+", " ").Trim();

        private static Cible Trouver(string recherche)
        {
            int rang = 1;
            int barre = recherche.LastIndexOf('|');
            if (barre > 0 && int.TryParse(recherche.Substring(barre + 1), out var r)) { rang = Math.Max(1, r); recherche = recherche.Substring(0, barre); }
            var toutes = Cibles();
            List<Cible> trouvees;
            if (recherche.StartsWith("#")) trouvees = toutes.Where(c => string.Equals(c.Nom, recherche.Substring(1), StringComparison.OrdinalIgnoreCase)).ToList();
            else if (recherche.StartsWith("@")) trouvees = toutes.Where(c => string.Equals(c.Etiquette, recherche.Substring(1), StringComparison.OrdinalIgnoreCase)).ToList();
            else
            {
                var q = Normaliser(recherche);
                trouvees = toutes.Where(c => string.Equals(c.Texte, q, StringComparison.OrdinalIgnoreCase)).ToList();
                if (trouvees.Count == 0) trouvees = toutes.Where(c => c.Texte.IndexOf(q, StringComparison.OrdinalIgnoreCase) >= 0).ToList();
            }
            if (trouvees.Count == 0)
            {
                Ecrire("   cible introuvable : " + recherche + " — cibles visibles :");
                foreach (var c in toutes) Ecrire("      " + c.Resume);
                return null;
            }
            var choisie = trouvees[Math.Min(rang, trouvees.Count) - 1];
            Ecrire("   → " + choisie.Resume + (trouvees.Count > 1 ? " (" + trouvees.Count + " possibles)" : ""));
            return choisie;
        }

        private static void EcrireCibles()
        {
            foreach (var c in Cibles()) Ecrire("      " + c.Resume);
        }

        private static async Task Regarder(string recherche, double secondes, bool fixer)
        {
            var c = Trouver(recherche);
            if (c == null) return;
            // Un vrai regard ne tombe pas pile au centre : un peu à côté, mais bien dedans.
            double ox = (_rng.NextDouble() - 0.5) * Math.Min(60, c.Ecran.Width * 0.25);
            double oy = (_rng.NextDouble() - 0.5) * Math.Min(50, c.Ecran.Height * 0.25);
            Sauter(c.Ecran.X + c.Ecran.Width / 2 + ox, c.Ecran.Y + c.Ecran.Height / 2 + oy);
            await Task.Delay(Ms(fixer ? secondes : Math.Min(secondes, 0.7)));
        }

        private static Rect ZoneActivite()
        {
            var root = _w.RootGrid;
            var tl = root.PointToScreen(new Point(0, 0));
            var br = root.PointToScreen(new Point(root.ActualWidth, root.ActualHeight));
            var zone = new Rect(tl, br);
            try
            {
                if (_w.TopBar.IsVisible)
                {
                    var bas = _w.TopBar.PointToScreen(new Point(0, _w.TopBar.ActualHeight)).Y;
                    zone = new Rect(zone.X, bas, zone.Width, Math.Max(10, zone.Bottom - bas));
                }
            }
            catch { }
            return zone;
        }

        private static readonly string[] Interdits = { "Oui", "Non", "Parler", "Retour", "⚙", "⛶", "Accueil", "🏠", "←", "⬅", "Pause", "Stop", "Quitter", "Fermer" };

        private static bool CibleDeJeu(Cible c, Rect zone)
        {
            if (!zone.Contains(new Point(c.Ecran.X + c.Ecran.Width / 2, c.Ecran.Y + c.Ecran.Height / 2))) return false;
            if (Interdite(c)) return false;
            return c.Ecran.Width < zone.Width * 0.9 || c.Ecran.Height < zone.Height * 0.9;
        }

        /// <summary>Les boutons de service (Parler, Oui/Non, réglages, retour…) : un mot interdit n'importe où dans le texte
        /// (« 💬 Parler », « ⬅ Retour au jeu »…).</summary>
        private static bool Interdite(Cible c)
        {
            var mots = c.Texte.Split(new[] { ' ', '\'', '!', '?', ',', '.', '(', ')', ':' }, StringSplitOptions.RemoveEmptyEntries);
            foreach (var i in Interdits)
            {
                if (c.Texte.StartsWith(i, StringComparison.OrdinalIgnoreCase)) return true;
                foreach (var m in mots) if (m.Equals(i, StringComparison.OrdinalIgnoreCase)) return true;
            }
            return false;
        }

        /// <summary>Un point au hasard dans la zone, loin (60 px) de tous les boutons de service.</summary>
        private static Point PointSur(Rect zone, double marge)
        {
            var aEviter = Cibles().Where(Interdite).Select(c => { var r = c.Ecran; r.Inflate(60, 60); return r; }).ToList();
            var p = new Point(zone.X + zone.Width / 2, zone.Y + zone.Height / 2);
            for (int essai = 0; essai < 40; essai++)
            {
                p = new Point(zone.X + zone.Width * (marge + (1 - 2 * marge) * _rng.NextDouble()), zone.Y + zone.Height * (marge + (1 - 2 * marge) * _rng.NextDouble()));
                if (!aEviter.Any(r => r.Contains(p))) break;
            }
            return p;
        }

        private static async Task Balader(double secondes)
        {
            var fin = _depuisDebut.Elapsed.TotalSeconds + secondes;
            Cible derniere = null;
            while (_depuisDebut.Elapsed.TotalSeconds < fin)
            {
                var toutes = Cibles();
                var zone = ZoneActivite();
                var possibles = toutes.Where(c => CibleDeJeu(c, zone) && !ReferenceEquals(c.El, derniere?.El)).ToList();
                if (possibles.Count == 0) { var p = PointSur(zone, 0.2); Sauter(p.X, p.Y); }
                else
                {
                    derniere = possibles[_rng.Next(possibles.Count)];
                    Sauter(derniere.Ecran.X + derniere.Ecran.Width * (0.3 + 0.4 * _rng.NextDouble()), derniere.Ecran.Y + derniere.Ecran.Height * (0.3 + 0.4 * _rng.NextDouble()));
                }
                await Task.Delay(350 + _rng.Next(250)); // trop court pour déclencher
            }
        }

        private static async Task JouerAuHasard(double secondes, double fixation)
        {
            var fin = _depuisDebut.Elapsed.TotalSeconds + secondes;
            FrameworkElement derniere = null;
            int tours = 0;
            while (_depuisDebut.Elapsed.TotalSeconds < fin)
            {
                var zone = ZoneActivite();
                var possibles = Cibles().Where(c => CibleDeJeu(c, zone) && !ReferenceEquals(c.El, derniere)).ToList();
                if (tours++ == 0) Ecrire("   " + possibles.Count + " cibles de jeu : " + string.Join(" ; ", possibles.Take(12).Select(c => c.Resume)));
                if (possibles.Count == 0)
                {
                    var p = PointSur(zone, 0.14);
                    Sauter(p.X, p.Y);
                    await Task.Delay(Ms(fixation * 0.8));
                    continue;
                }
                var c = possibles[_rng.Next(possibles.Count)];
                derniere = c.El;
                Sauter(c.Ecran.X + c.Ecran.Width * (0.35 + 0.3 * _rng.NextDouble()), c.Ecran.Y + c.Ecran.Height * (0.35 + 0.3 * _rng.NextDouble()));
                await Task.Delay(Ms(fixation));
            }
        }

        /// <summary>Un jeu dessiné (VecToile) dit ici où se trouve la bonne réponse, en coordonnées d'écran (ou rien).</summary>
        public static Func<Point?> BonneCible;
        /// <summary>Choisit une zone du jeu dessiné ouvert (« c:3 », « surprise »…).</summary>
        public static Action<string> Appuyer;

        /// <summary>Joue comme un enfant qui a compris : le regard va sur la bonne réponse (et parfois, d'abord, sur une
        /// autre) ; entre deux questions, il regarde le jeu sans rien choisir. Pour les jeux dessinés ; sinon, au hasard.</summary>
        private static async Task JouerBien(double secondes, double fixation, double erreurs)
        {
            var fin = _depuisDebut.Elapsed.TotalSeconds + secondes;
            bool attente = false;
            while (_depuisDebut.Elapsed.TotalSeconds < fin)
            {
                Point? p = null;
                try { p = BonneCible?.Invoke(); } catch { }
                if (p == null)
                {
                    // pas de question en cours : on regarde le milieu du jeu (une seule fois, le regard ne saute pas sans arrêt)
                    if (!attente) { var z = ZoneActivite(); Sauter(z.X + z.Width * (0.45 + 0.1 * _rng.NextDouble()), z.Y + z.Height * (0.36 + 0.08 * _rng.NextDouble())); attente = true; }
                    await Task.Delay(250);
                    continue;
                }
                attente = false;
                var bonne = p.Value;
                if (_rng.NextDouble() < erreurs)
                {
                    var zone = ZoneActivite();
                    var autres = Cibles().Where(c => CibleDeJeu(c, zone) && !c.Ecran.Contains(bonne)).ToList();
                    if (autres.Count > 0)
                    {
                        var c = autres[_rng.Next(autres.Count)];
                        Sauter(c.Ecran.X + c.Ecran.Width * (0.4 + 0.2 * _rng.NextDouble()), c.Ecran.Y + c.Ecran.Height * (0.4 + 0.2 * _rng.NextDouble()));
                        await Task.Delay(Ms(fixation));
                        continue;
                    }
                }
                Sauter(bonne.X + (_rng.NextDouble() - 0.5) * 40, bonne.Y + (_rng.NextDouble() - 0.5) * 30);
                await Task.Delay(Ms(fixation));
            }
        }

        // ───────────────────────────── Photos et film ─────────────────────────────
        private static Task _photos = Task.CompletedTask;   // les PNG encore en cours d'écriture
        private static void Photo(string nom, bool avecRegard)
        {
            var root = _w.RootGrid;
            var calque = _w.GazeLayer;
            var avant = calque.Visibility;
            if (!avecRegard) calque.Visibility = Visibility.Hidden;
            try
            {
                root.UpdateLayout();
                const double echelle = 2;
                var rtb = new RenderTargetBitmap((int)Math.Round(root.ActualWidth * echelle), (int)Math.Round(root.ActualHeight * echelle), 96 * echelle, 96 * echelle, PixelFormats.Pbgra32);
                rtb.Render(root);
                rtb.Freeze();
                // Le PNG s'écrit à côté : le fil de l'interface ne reste pris que le temps de l'image (le guetteur a montré
                // que chaque photo figeait le film, et le jeu en cours, une demi-seconde).
                var chemin = Path.Combine(_dir, "photos", nom + ".png");
                _photos = Task.WhenAll(_photos, Task.Run(() =>
                {
                    try
                    {
                        var enc = new PngBitmapEncoder();
                        enc.Frames.Add(BitmapFrame.Create(rtb));
                        using (var f = File.Create(chemin)) enc.Save(f);
                        Ecrire("   photo " + chemin + " (" + rtb.PixelWidth + "×" + rtb.PixelHeight + ")");
                    }
                    catch (Exception ex) { Ecrire("   photo " + nom + " : " + ex.Message); }
                }));
            }
            finally { calque.Visibility = avant; }
        }

        private static void DemarrerFilm()
        {
            var ffmpeg = Environment.GetEnvironmentVariable("EYZI_FFMPEG");
            if (string.IsNullOrWhiteSpace(ffmpeg) || _ffmpeg != null) { Ecrire("   pas de film (ffmpeg absent ou déjà en route)"); return; }
            var root = _w.RootGrid;
            var tl = root.PointToScreen(new Point(0, 0));
            var br = root.PointToScreen(new Point(root.ActualWidth, root.ActualHeight));
            int l = ((int)Math.Round(br.X - tl.X)) / 2 * 2, h = ((int)Math.Round(br.Y - tl.Y)) / 2 * 2;
            var args = string.Format(CultureInfo.InvariantCulture,
                "-y -hide_banner -loglevel warning -f gdigrab -framerate 30 -draw_mouse 0 -offset_x {0} -offset_y {1} -video_size {2}x{3} -i desktop " +
                "-c:v libx264 -preset ultrafast -crf 16 -pix_fmt yuv420p \"{4}\"",
                (int)Math.Round(tl.X), (int)Math.Round(tl.Y), l, h, Path.Combine(_dir, "film.mp4"));
            var psi = new ProcessStartInfo(ffmpeg, args)
            {
                UseShellExecute = false,
                RedirectStandardInput = true,
                RedirectStandardError = true,
                CreateNoWindow = true,
            };
            _ffmpeg = Process.Start(psi);
            // La machine de GitHub n'a que quelques cœurs : l'encodage passe après l'application, sinon les animations
            // saccadent à l'écran (et donc dans le film).
            try { _ffmpeg.PriorityClass = ProcessPriorityClass.BelowNormal; } catch { }
            _ffmpeg.ErrorDataReceived += (s, e) => { if (e.Data != null) Ecrire("   ffmpeg : " + e.Data); };
            _ffmpeg.BeginErrorReadLine();
            _depuisFilm.Restart();
            Ecrire("   film : ffmpeg " + args);
        }

        // ───────────────────────────── Le son ─────────────────────────────
        private static readonly object _sonVerrou = new object();
        private static readonly Dictionary<string, string> _sonCopies = new Dictionary<string, string>();

        /// <summary>Un son commence sur ce canal : le fichier joué (copié une fois).</summary>
        public static void Son(string canal, string fichier)
        {
            if (!EnFilm() || string.IsNullOrEmpty(fichier)) return;
            double t = _depuisFilm.Elapsed.TotalSeconds;
            try
            {
                lock (_sonVerrou)
                {
                    if (!_sonCopies.TryGetValue(fichier, out var nom))
                    {
                        nom = (_sonCopies.Count + 1).ToString("0000", CultureInfo.InvariantCulture) + Path.GetExtension(fichier).ToLowerInvariant();
                        File.Copy(fichier, Path.Combine(DossierSon(), nom), true);
                        _sonCopies[fichier] = nom;
                    }
                    NoterSon(t, canal, "debut", nom);
                }
            }
            catch (Exception ex) { Ecrire("   son : " + ex.Message); }
        }

        /// <summary>Un son commence sur ce canal : un WAV en mémoire (les bruitages), rangé sous sa clé.</summary>
        public static void Son(string canal, byte[] wav, string cle)
        {
            if (!EnFilm() || wav == null) return;
            double t = _depuisFilm.Elapsed.TotalSeconds;
            try
            {
                lock (_sonVerrou)
                {
                    var k = "fx:" + cle;
                    if (!_sonCopies.TryGetValue(k, out var nom))
                    {
                        nom = (_sonCopies.Count + 1).ToString("0000", CultureInfo.InvariantCulture) + "-" + string.Concat(cle.Where(char.IsLetterOrDigit)) + ".wav";
                        File.WriteAllBytes(Path.Combine(DossierSon(), nom), wav);
                        _sonCopies[k] = nom;
                    }
                    NoterSon(t, canal, "debut", nom);
                }
            }
            catch (Exception ex) { Ecrire("   son : " + ex.Message); }
        }

        /// <summary>Le son de ce canal s'arrête.</summary>
        public static void SonStop(string canal)
        {
            if (!EnFilm()) return;
            double t = _depuisFilm.Elapsed.TotalSeconds;
            try { lock (_sonVerrou) NoterSon(t, canal, "fin", ""); } catch { }
        }

        /// <summary>Une phrase vient d'être demandée à la voix : la trace du son dira si elle a été dite, et jusqu'au bout.</summary>
        public static void Phrase(string texte)
        {
            if (!EnFilm()) return;
            try { lock (_sonVerrou) NoterSon(_depuisFilm.Elapsed.TotalSeconds, "voix", "demande", (texte ?? "").Replace("\t", " ").Replace("\n", " ")); } catch { }
        }

        private static bool EnFilm() => _dir != null && _ffmpeg != null;

        private static string DossierSon()
        {
            var d = Path.Combine(_dir, "son");
            Directory.CreateDirectory(d);
            return d;
        }

        private static void NoterSon(double t, string canal, string quoi, string nom)
            => File.AppendAllText(Path.Combine(DossierSon(), "son.txt"),
                t.ToString("0.000", CultureInfo.InvariantCulture) + "\t" + canal + "\t" + quoi + "\t" + nom + "\n", new UTF8Encoding(false));

        private static void ArreterFilm()
        {
            if (_ffmpeg == null) return;
            try
            {
                _ffmpeg.StandardInput.Write("q");
                _ffmpeg.StandardInput.Flush();
                if (!_ffmpeg.WaitForExit(20000)) { _ffmpeg.Kill(); Ecrire("   ffmpeg arrêté de force"); }
                Ecrire("   film arrêté après " + _depuisFilm.Elapsed.TotalSeconds.ToString("0.0", CultureInfo.InvariantCulture) + " s");
            }
            catch (Exception ex) { Ecrire("   arrêt du film : " + ex.Message); }
            _ffmpeg = null;
        }
    }
}
#endif

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using MesPremiersJeux.Lib;
using MesPremiersJeux.Lib.Visage;

namespace MesPremiersJeux.Games
{
    /// <summary>
    /// 🪞 « Le miroir magique » — l'enfant se voit (caméra avant) et se déguise du regard. La même disposition
    /// que Patatou : les familles de pièces à gauche (yeux, nez, bouche, oreilles, chapeau, cou, magie), les pièces
    /// de la famille ouverte à droite, et l'enfant au milieu. La pièce regardée s'envole de sa carte et se pose sur son
    /// visage ; elle le suit, penche, se tourne et cligne avec lui. En bas : la surprise, la photo (rangée dans
    /// le dossier Miroir de la famille), tout enlever.
    ///
    /// Le jeu est dans MiroirMoteur.cs, ses dessins dans MiroirArt.cs (fabriqué par desktop/jeux-dessines), le
    /// suivi du visage dans Lib/Visage, l'affichage et le regard dans VecToile.cs. Ici : la caméra, son image et la
    /// photo. Tout se passe dans la tablette : aucune image n'en sort, et rien n'est gardé sauf les photos demandées.
    /// </summary>
    public sealed class MagicMirrorGame : UserControl
    {
        private readonly VecToile _toile;
        private readonly MiroirMoteur _moteur;
        private readonly Image _image = new Image { Stretch = Stretch.Fill };
        private readonly MatrixTransform _place = new MatrixTransform(), _fou = new MatrixTransform();
        private readonly TextBlock _mot = new TextBlock { FontSize = 21, Foreground = Brushes.White, TextWrapping = TextWrapping.Wrap, TextAlignment = TextAlignment.Center, Width = 700, IsHitTestVisible = false };
        private WriteableBitmap _bitmap;

        private MirrorCamera _camera;
        private static SuiviVisage _suivi;                     // les deux réseaux se lisent une fois pour toutes
        private readonly object _verrou = new object();
        private readonly Stopwatch _montre = Stopwatch.StartNew();
        // la dernière image prête, avec les visages qu'on y a trouvés (écrite par le fil de la caméra, lue par l'affichage)
        private byte[] _pret, _libre;
        private int _large, _haut;
        private bool _nouvelle, _ferme;
        private List<VisageVu> _visages = new List<VisageVu>();
        private double _duree;                                 // le temps que prend la recherche du visage, en moyenne (ms)
        private int _images, _cherche, _cherches;
        private byte[] _aPart;

        public MagicMirrorGame(Action celebrate)
        {
            string prenom = null;
            try { prenom = Settings.Load().ChildName; } catch { }
            _moteur = new MiroirMoteur { Prenom = string.IsNullOrWhiteSpace(prenom) ? "toi" : prenom.Trim() };
            _toile = new VecToile(this, _moteur, celebrate, nameof(MagicMirrorGame));
            _moteur.Demande = quoi => { if (quoi == "photo") GardeLaPhoto(); };

            // L'image de la caméra se glisse sous les dessins, découpée au bord du miroir.
            RenderOptions.SetBitmapScalingMode(_image, BitmapScalingMode.Linear);
            _image.RenderTransform = _place;
            var deforme = new Canvas { RenderTransform = _fou, IsHitTestVisible = false };
            deforme.Children.Add(_image);
            var miroir = new Canvas { Clip = new RectangleGeometry(new Rect(MiroirMoteur.MirX, MiroirMoteur.MirY, MiroirMoteur.MirL, MiroirMoteur.MirH), 44, 44), IsHitTestVisible = false };
            miroir.Children.Add(deforme);
            _toile.Monde.Children.Insert(1, miroir);            // au-dessus du fond, sous tout le reste
            _toile.Monde.ClipToBounds = true;
            _toile.FeuilleDe(_moteur.Porte).RenderTransform = _fou;
            Canvas.SetLeft(_mot, MiroirMoteur.MirX + 62); Canvas.SetTop(_mot, MiroirMoteur.MirY + 26);
            _toile.Monde.Children.Insert(_toile.Monde.Children.Count - 1, _mot);

            _toile.AvantImage = MontreLImage;
            _toile.ApresImage = Place;
            Loaded += (s, e) => { _ferme = false; Allume(); };
            Unloaded += (s, e) => Eteins();
        }

        // ------------------------------------------------------------------
        //  La caméra
        // ------------------------------------------------------------------
        private void Allume()
        {
            Eteins(); _ferme = false;
            _mot.Text = "La caméra s'allume…";
            if (_suivi != null) lock (_suivi) _suivi.Oublie();      // une nouvelle partie : personne n'est encore devant le miroir
            _camera = new MirrorCamera();
            _camera.Frame += Recoit;
            _camera.Failed += raison => Dispatcher.BeginInvoke(new Action(() =>
            {
                if (_ferme || _images > 0) return;
                _mot.Text = raison;
                _moteur.SansCamera();
            }));
            _camera.Start();
        }

        private void Eteins()
        {
            _ferme = true;
            var c = _camera; _camera = null;
            if (c == null) return;
            c.Frame -= Recoit;
            try { c.Stop(); } catch { }
            if (_images > 0) Log.Write("miroir", _images + " images, visage cherché " + _cherches + " fois, " + _duree.ToString("0") + " ms à chaque fois");
        }

        private static SuiviVisage Suivi()
        {
            if (_suivi != null) return _suivi;
            try { _suivi = new SuiviVisage(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Visage", "visage.bin")); }
            catch (Exception ex) { Log.Write("miroir", "Suivi du visage : " + ex.Message); }
            return _suivi;
        }

        /// <summary>Une image de la caméra (fil de fond). On y cherche le visage avant de la montrer : les pièces tombent pile
        /// dessus. Sur une tablette trop lente pour ça, l'image n'attend pas, et le visage est cherché à côté.</summary>
        private void Recoit(int l, int h, byte[] pixels)
        {
            if (_ferme) return;
            var suivi = Suivi();
            if (suivi != null)
            {
                if (_duree < 85)
                {
                    var trouves = Cherche(suivi, pixels, l, h);
                    if (trouves != null) lock (_verrou) _visages = trouves;
                }
                else if (Interlocked.CompareExchange(ref _cherche, 1, 0) == 0)
                {
                    if (_aPart == null || _aPart.Length != pixels.Length) _aPart = new byte[pixels.Length];
                    System.Buffer.BlockCopy(pixels, 0, _aPart, 0, pixels.Length);
                    ThreadPool.QueueUserWorkItem(_ =>
                    {
                        try { var trouves = Cherche(suivi, _aPart, l, h); if (trouves != null) lock (_verrou) _visages = trouves; }
                        finally { _cherche = 0; }
                    });
                }
            }
            if (_moteur.VieillePhoto) Jaunis(pixels);
            lock (_verrou)
            {
                if (_libre == null || _libre.Length != pixels.Length) _libre = new byte[pixels.Length];
                System.Buffer.BlockCopy(pixels, 0, _libre, 0, pixels.Length);
                var p = _pret; _pret = _libre; _libre = p;
                _large = l; _haut = h; _nouvelle = true; _images++;
            }
        }

        private int _pannes;
        private List<VisageVu> Cherche(SuiviVisage suivi, byte[] pixels, int l, int h)
        {
            try
            {
                double debut = _montre.Elapsed.TotalMilliseconds;
                List<VisageVu> r; lock (suivi) r = suivi.Regarde(pixels, l, h, debut / 1000);
                double t = _montre.Elapsed.TotalMilliseconds - debut;
                _duree = _images < 4 ? Math.Min(60, t) : _duree * .93 + t * .07;      // les toutes premières comptent moins : le code se prépare
                if (++_cherches == 60) Log.Write("miroir", "Visage trouvé en " + _duree.ToString("0") + " ms");
                return r;
            }
            catch (Exception ex) { if (_pannes++ < 3) Log.Write("miroir", "Visage : " + ex); return null; }
        }

        /// <summary>Les couleurs d'une vieille photo.</summary>
        private static void Jaunis(byte[] p)
        {
            for (int i = 0; i + 3 < p.Length; i += 4)
            {
                int g = (p[i] * 29 + p[i + 1] * 150 + p[i + 2] * 77) >> 8;
                p[i] = (byte)(g * 186 >> 8); p[i + 1] = (byte)(g * 224 >> 8); p[i + 2] = (byte)Math.Min(255, (g * 258 >> 8) + 6);
            }
        }

        // ------------------------------------------------------------------
        //  À chaque image du jeu
        // ------------------------------------------------------------------
        private void MontreLImage()
        {
            lock (_verrou)
            {
                if (!_nouvelle) return;
                _nouvelle = false;
                if (_bitmap == null || _bitmap.PixelWidth != _large || _bitmap.PixelHeight != _haut)
                {
                    _bitmap = new WriteableBitmap(_large, _haut, 96, 96, PixelFormats.Bgr32, null);
                    _image.Source = _bitmap; _image.Width = _large; _image.Height = _haut;
                    _mot.Text = "";
                }
                _bitmap.WritePixels(new Int32Rect(0, 0, _large, _haut), _pret, _large * 4, 0);
                _moteur.Camera(_large, _haut);
                _moteur.Voit(_visages);
            }
        }

        private void Place()
        {
            _image.Visibility = _bitmap == null ? Visibility.Collapsed : Visibility.Visible;
            // en miroir : la gauche de l'enfant reste à gauche
            _place.Matrix = new Matrix(-_moteur.ImageK, 0, 0, _moteur.ImageK, _moteur.ImageX + _large * _moteur.ImageK, _moteur.ImageY);
            var m = new Matrix();
            m.Translate(-MiroirMoteur.DefCX, -MiroirMoteur.DefCY); m.Scale(_moteur.DefX, _moteur.DefY); m.Skew(_moteur.Biais, 0); m.Translate(MiroirMoteur.DefCX, MiroirMoteur.DefCY);
            _fou.Matrix = m;
        }

        /// <summary>La photo du miroir (l'enfant déguisé, dans son cadre) va dans le dossier Miroir de la famille.</summary>
        private void GardeLaPhoto()
        {
            try
            {
                var image = _toile.Capture(184, 2, 848, 800);
                var dossier = Path.Combine(UserContent.RootDir, "Miroir");
                Directory.CreateDirectory(dossier);
                using (var f = File.Create(Path.Combine(dossier, "miroir-" + DateTime.Now.ToString("yyyyMMdd-HHmmss") + ".png")))
                {
                    var png = new PngBitmapEncoder();
                    png.Frames.Add(BitmapFrame.Create(image));
                    png.Save(f);
                }
            }
            catch (Exception ex) { Log.Write("miroir", "Photo : " + ex.Message); }
        }
    }
}

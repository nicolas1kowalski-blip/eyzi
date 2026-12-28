using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using Windows.Devices.Enumeration;
using Windows.Foundation;
using Windows.Graphics.Imaging;
using Windows.Media.Capture;
using Windows.Media.Capture.Frames;
using Windows.Media.MediaProperties;
using Windows.Storage.Streams;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 📷 La caméra avant de la tablette, pour le miroir magique : les images (BGRA, une vingtaine par
    /// seconde). Rien ne sort de la tablette, rien n'est enregistré. Tout vient d'un fil de fond, une image
    /// à la fois : tant que l'appelant travaille sur une image, les suivantes sont sautées. Si la caméra
    /// manque ou est interdite (réglages de confidentialité Windows), « Failed » le dit.
    /// </summary>
    public sealed class MirrorCamera
    {
        /// <summary>Largeur, hauteur, pixels BGRA. Le tableau est réutilisé pour l'image suivante : l'appelant copie ce qu'il garde.</summary>
        public event Action<int, int, byte[]> Frame;
        public event Action<string> Failed;

        private MediaCapture _mc;
        private MediaFrameReader _reader;
        private volatile bool _stopped;
        private int _occupe;
        private byte[] _pixels;
        private Windows.Storage.Streams.Buffer _tampon;
        private DateTime _lastFrame = DateTime.MinValue;
        private TypedEventHandler<MediaFrameReader, MediaFrameArrivedEventArgs> _onFrame;

        // Les opérations Windows sont asynchrones ; on enchaîne par rappels.
        private static void Then<TR>(IAsyncOperation<TR> op, Action<TR> ok, Action<Exception> fail)
        {
            op.Completed = (o, st) =>
            {
                try { if (st == AsyncStatus.Completed) ok(o.GetResults()); else fail(o.ErrorCode ?? new Exception("opération annulée")); }
                catch (Exception ex) { fail(ex); }
            };
        }

        private static void Then(IAsyncAction op, Action ok, Action<Exception> fail)
        {
            op.Completed = (o, st) =>
            {
                try { if (st == AsyncStatus.Completed) ok(); else fail(o.ErrorCode ?? new Exception("opération annulée")); }
                catch (Exception ex) { fail(ex); }
            };
        }

        private void Fail(Exception ex)
        {
            if (_stopped) return;
            string msg = ex is UnauthorizedAccessException
                ? "Windows interdit la caméra aux applications. Réglages Windows → Confidentialité → Caméra → autoriser les applications de bureau."
                : "Caméra indisponible : " + ex.Message;
            Log.Write("miroir", "Caméra : " + ex);
            Failed?.Invoke(msg);
        }

#if VITRINE
        /// <summary>La vitrine n'a pas de caméra : une vidéo libre la remplace (« adresse|instant »), lue par ffmpeg.</summary>
        public static string Fausse;
        private void JoueLaVideo(string quoi)
        {
            new Thread(() =>
            {
                try
                {
                    var c = quoi.Split('|'); const int l = 960, h = 720; var b = new byte[l * h * 4];
                    var local = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "camera-" + Math.Abs(c[0].GetHashCode()) + ".mp4");
                    if (!System.IO.File.Exists(local)) using (var w = new System.Net.WebClient()) w.DownloadFile(c[0], local);
                    while (!_stopped)
                        using (var p = System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(Environment.GetEnvironmentVariable("EYZI_FFMPEG") ?? "ffmpeg",
                            "-loglevel error -re -ss " + c[1] + " -i \"" + local + "\" -vf \"fps=20,scale=" + l + ":" + h + ":force_original_aspect_ratio=increase,crop=" + l + ":" + h + ":(iw-ow)/2:(ih-oh)*0.05\" -pix_fmt bgra -f rawvideo -") { UseShellExecute = false, RedirectStandardOutput = true, CreateNoWindow = true }))
                        {
                            var f = p.StandardOutput.BaseStream; int n = 0, k;
                            while (!_stopped && (k = f.Read(b, n, b.Length - n)) > 0) if ((n += k) == b.Length) { n = 0; Frame?.Invoke(l, h, b); }
                            try { if (!p.HasExited) p.Kill(); } catch { }
                        }
                }
                catch (Exception ex) { Log.Write("miroir", "Vidéo d'essai : " + ex.Message); Failed?.Invoke("Vidéo d'essai : " + ex.Message); }
            }) { IsBackground = true }.Start();
        }
#endif

        public void Start()
        {
#if VITRINE
            if (Fausse != null) { JoueLaVideo(Fausse); return; }
#endif
            try
            {
                Then(DeviceInformation.FindAllAsync(DeviceClass.VideoCapture), devices =>
                {
                    if (devices.Count == 0) { Failed?.Invoke("Aucune caméra sur cette tablette."); return; }
                    // La caméra AVANT (celle qui voit l'enfant) ; sinon la première.
                    var front = devices.FirstOrDefault(d => d.EnclosureLocation != null && d.EnclosureLocation.Panel == Panel.Front)
                                ?? devices.FirstOrDefault(d => d.Name.IndexOf("front", StringComparison.OrdinalIgnoreCase) >= 0)
                                ?? devices[0];
                    Log.Write("miroir", "Caméra : " + front.Name + " (" + devices.Count + " caméra(s))");
                    _mc = new MediaCapture();
                    var settings = new MediaCaptureInitializationSettings
                    {
                        VideoDeviceId = front.Id,
                        StreamingCaptureMode = StreamingCaptureMode.Video,
                        MemoryPreference = MediaCaptureMemoryPreference.Cpu,
                    };
                    Then(_mc.InitializeAsync(settings), () =>
                    {
                        var src = _mc.FrameSources.Values.FirstOrDefault(s => s.Info.SourceKind == MediaFrameSourceKind.Color && s.Info.MediaStreamType == MediaStreamType.VideoPreview)
                                  ?? _mc.FrameSources.Values.FirstOrDefault(s => s.Info.SourceKind == MediaFrameSourceKind.Color)
                                  ?? _mc.FrameSources.Values.FirstOrDefault();
                        if (src == null) { Failed?.Invoke("La caméra ne fournit pas d'image."); return; }
                        // Une image nette sans épuiser la tablette : autour de 960 à 1280 de large, à 15 images par seconde au moins.
                        double Cadence(MediaFrameFormat f) => f.FrameRate.Numerator / Math.Max(1.0, f.FrameRate.Denominator);
                        var fmt = src.SupportedFormats
                            .Where(f => f.VideoFormat != null && f.VideoFormat.Width >= 320 && f.VideoFormat.Width <= 1920)
                            .OrderBy(f => Math.Abs((int)f.VideoFormat.Width - 1120) + (Cadence(f) < 14.5 ? 2000 : 0))
                            .ThenByDescending(f => Math.Min(30, Cadence(f)))
                            .FirstOrDefault();
                        if (fmt != null) Log.Write("miroir", "Image : " + fmt.VideoFormat.Width + "×" + fmt.VideoFormat.Height + " à " + Cadence(fmt).ToString("0") + " par seconde (" + fmt.Subtype + ")");
                        Action afterFormat = () =>
                        {
                            Then(_mc.CreateFrameReaderAsync(src, MediaEncodingSubtypes.Bgra8), reader =>
                            {
                                _reader = reader;
                                if (_stopped) { Stop(); return; }      // le jeu s'est fermé pendant que la caméra s'allumait
                                _onFrame = OnFrameArrived;
                                _reader.FrameArrived += _onFrame;
                                Then(_reader.StartAsync(), status =>
                                {
                                    if (_stopped) return;
                                    if (status != MediaFrameReaderStartStatus.Success) { Log.Write("miroir", "La caméra n'a pas démarré : " + status); Failed?.Invoke("La caméra n'a pas démarré (" + status + ")."); }
                                }, Fail);
                            }, Fail);
                        };
                        if (fmt != null) Then(src.SetFormatAsync(fmt), afterFormat, ex => afterFormat());
                        else afterFormat();
                    }, Fail);
                }, Fail);
            }
            catch (Exception ex) { Fail(ex); }
        }

        private void OnFrameArrived(MediaFrameReader sender, MediaFrameArrivedEventArgs e)
        {
            if (_stopped || Interlocked.CompareExchange(ref _occupe, 1, 0) != 0) return;
            try
            {
                var now = DateTime.UtcNow;
                if ((now - _lastFrame).TotalMilliseconds < 38) return;      // une vingtaine d'images par seconde suffisent
                using (var f = sender.TryAcquireLatestFrame())
                {
                    var bmp = f?.VideoMediaFrame?.SoftwareBitmap;
                    if (bmp == null) return;
                    _lastFrame = now;
                    SoftwareBitmap bgra = bmp;
                    bool converted = false;
                    if (bmp.BitmapPixelFormat != BitmapPixelFormat.Bgra8)
                    {
                        bgra = SoftwareBitmap.Convert(bmp, BitmapPixelFormat.Bgra8, BitmapAlphaMode.Ignore);
                        converted = true;
                    }
                    int w = bgra.PixelWidth, h = bgra.PixelHeight, n = w * h * 4;
                    if (_pixels == null || _pixels.Length != n) { _pixels = new byte[n]; _tampon = new Windows.Storage.Streams.Buffer((uint)n); }
                    bgra.CopyToBuffer(_tampon);
                    using (var lecteur = DataReader.FromBuffer(_tampon)) lecteur.ReadBytes(_pixels);
                    if (converted) bgra.Dispose();
                    if (!_stopped) Frame?.Invoke(w, h, _pixels);
                }
            }
            catch (Exception ex) { if (_pannes++ < 3) Log.Write("miroir", "Image : " + ex.Message); }
            finally { _occupe = 0; }
        }
        private int _pannes;

        public void Stop()
        {
            _stopped = true;
            try
            {
                var r = _reader; var mc = _mc;
                _reader = null; _mc = null;
                if (r != null)
                {
                    if (_onFrame != null) r.FrameArrived -= _onFrame;
                    Then(r.StopAsync(), () => { try { r.Dispose(); mc?.Dispose(); } catch { } }, ex => { try { r.Dispose(); mc?.Dispose(); } catch { } });
                }
                else mc?.Dispose();
            }
            catch (Exception ex) { Log.Write("miroir", "Arrêt caméra : " + ex.Message); }
        }
    }
}

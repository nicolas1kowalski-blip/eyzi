using System;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Input;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// ✋ Est-ce une vraie main ? Ce qui est réservé aux parents (la roue ⚙, son petit menu) répond au doigt, au stylet et
    /// à la souris, jamais au regard. Le regard d'Eyzi n'y va pas (GazeTargets.ParentOnly), mais un logiciel de commande
    /// oculaire (Tobii) sait cliquer tout seul, là où l'enfant regarde : Windows dit si un clic vient d'un appareil tenu
    /// en main ou d'un programme, et ceux d'un programme sont ignorés ici.
    /// </summary>
    public static class VraieMain
    {
        [StructLayout(LayoutKind.Sequential)] private struct Source { public int Appareil, Origine; }
        [DllImport("user32.dll", SetLastError = true)] private static extern bool GetCurrentInputMessageSource(out Source s);
        private const int DoigtOuStylet = 0x4 | 0x8, Programme = 0x2 | 0x4; // IMDT_TOUCH | IMDT_PEN ; IMO_INJECTED | IMO_SYSTEM

        /// <summary>À demander pendant l'appui (PreviewMouseLeftButtonDown) : Windows répond pour le message en cours.</summary>
        public static bool Est(MouseEventArgs e)
        {
            if (e == null || e.StylusDevice != null) return true;                    // un doigt ou un stylet, vu par WPF
            try
            {
                if (!GetCurrentInputMessageSource(out var s)) return true;           // Windows ne sait pas : on ne bloque pas le parent
                return (s.Appareil & DoigtOuStylet) != 0 || (s.Origine & Programme) == 0;
            }
            catch (EntryPointNotFoundException) { return true; }                    // avant Windows 8
        }

        /// <summary>
        /// L'appui d'un DOIGT, suivi pour lui-même. WPF le traduit d'ordinaire en souris ; or, sur la tablette, le regard de
        /// l'enfant promène le curseur pendant que le parent touche : la souris « quitte » le bouton, et l'appui se perd.
        /// Ici le curseur ne compte pas : posé puis levé au même endroit, c'est un appui.
        /// </summary>
        public static void Appui(FrameworkElement el, Action appui, Action pose = null, Action leve = null)
        {
            int doigt = -1;
            el.PreviewTouchDown += (s, e) =>
            {
                e.Handled = true;
                if (doigt >= 0) return;
                doigt = e.TouchDevice.Id;
                el.CaptureTouch(e.TouchDevice);
                pose?.Invoke();
            };
            el.PreviewTouchUp += (s, e) =>
            {
                e.Handled = true;
                if (e.TouchDevice.Id != doigt) return;
                doigt = -1;
                var p = e.GetTouchPoint(el).Position;
                bool dedans = p.X > -14 && p.Y > -14 && p.X < el.ActualWidth + 14 && p.Y < el.ActualHeight + 14;
                el.ReleaseTouchCapture(e.TouchDevice);
                if (dedans && el.IsEnabled) appui();
                leve?.Invoke();
            };
            // WPF envoie quand même une « souris » pour ce doigt : elle compterait une deuxième fois.
            void Double(object s, MouseButtonEventArgs e) { if (e.StylusDevice?.TabletDevice?.Type == TabletDeviceType.Touch) e.Handled = true; }
            el.PreviewMouseLeftButtonDown += Double;
            el.PreviewMouseLeftButtonUp += Double;
            el.LostTouchCapture += (s, e) => { if (e.TouchDevice.Id != doigt) return; doigt = -1; leve?.Invoke(); };
        }

        /// <summary>Réserve un élément (et tout ce qu'il contient) aux parents : ni le regard, ni un clic fait par un programme.</summary>
        public static T Reserver<T>(T el) where T : UIElement
        {
            Gaze.GazeTargets.SetParentOnly(el, true);
            return Filtrer(el);
        }

        /// <summary>Ignore les clics faits par un programme sur cet élément et ce qu'il contient.</summary>
        public static T Filtrer<T>(T el) where T : UIElement
        {
            el.PreviewMouseLeftButtonDown += (s, e) =>
            {
                if (Est(e)) return;
                e.Handled = true;
                Log.Write("parents", "Clic d'un programme ignoré (regard ?)");
            };
            return el;
        }
    }
}

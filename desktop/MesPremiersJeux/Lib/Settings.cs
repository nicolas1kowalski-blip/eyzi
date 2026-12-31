using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// Réglages du pilotage au regard, sauvegardés sur le disque pour être
    /// conservés d'une session à l'autre (utile sur la TD I-13).
    /// Fichier : %AppData%\MesPremiersJeux\settings.ini
    /// </summary>
    public sealed class Settings
    {
        public int DwellTime = 900;      // ms
        public double Smoothing = 0.8;   // 0 = réactif … 1 = très lissé/stable
        public double CircleSize = 90;   // diamètre du cercle de progression (px)
        public bool PointerSimple = false; // seulement le cercle qui se remplit : ni le point rose du regard, ni le halo doré sur la cible
        public string PointerColor = "#7E3FF2"; // la couleur du cercle qui se remplit
        public string PointerThickness = "normal"; // fin | normal | epais
        public string PointerFill = "arc";       // arc (le bord se remplit) | disque (un camembert)
        public string PointerImage = "";         // une image à la place du cercle : etoile, coeur, ballon, soleil, fleur, papillon, lune, curseur (l'image de la famille), vide = aucune
        public bool PointerHideIdle = false;     // le cercle n'apparaît qu'une fois la fixation commencée
        public bool PointerSound = false;        // un petit « tic » à chaque sélection
        public bool PointerContrast = false;     // gros contraste : noir cerclé de blanc, trait épais
        public bool PointerWorldColors = false;  // une couleur par monde (jouer orange, apprendre vert, parler violet)
        public string VoiceName = "";    // voix Windows choisie (vide = par défaut)
        public string VoiceEngine = "auto"; // auto | azure | piper | windows (le moteur de la voix)
        public string PiperVoice = "siwis"; // voix naturelle hors ligne choisie (siwis | jessica)
        public double VoicePitch = 25;   // hauteur (%) : +25 ≈ voix enfantine
        public string ClaudeKey = "";    // la clé Claude de la famille (vide = les questions offertes par Eyzi) ; jamais dans un journal
        public string AzureKey = "";     // clé Azure Speech (vide = voix Windows)
        public string AzureRegion = "francecentral";
        public string AzureVoice = "fr-FR-EloiseNeural";
        public string SupabaseUrl = "";  // sauvegarde en ligne du contenu
        public string SupabaseKey = "";
        public string BiasMap = "";      // correction de précision (« étoile »)
        public string DoudouDebout = "", DoudouDos = "";   // ce que sent le capteur quand la peluche est debout, puis couchée sur le dos
        public bool DoudouDecor = true;                    // son pays derrière lui (sinon, un fond uni)
        public bool TelephonePropose;                      // « Eyzi sur mon téléphone » a déjà été montré après l'activation (une seule fois)
        public bool DoudouAccueil = true;                  // « Mon doudou » sur l'accueil, pour tout le monde (décoché : « Mon humeur » reprend sa place)
        public string DoudouChoix = "ourson";              // le doudou d'Eyzi choisi : ourson, pompon ou filou (sans effet si la famille a le sien)
        public string LettresGagnees = "";                  // « J'entends la lettre » : les lettres dont les six étoiles sont gagnées (« AOM »)
        public bool DoudouSansCode;                        // « je n'ai pas de code » : ne plus le demander sur la page
        public string DoudouHabits = "";                   // ce qu'il porte : « lunettes,chapeau »
        public bool DoudouOuvre = true;                    // la secouer, depuis l'accueil, ouvre « Mon doudou »
        public bool RecevoirAppels = true; // 📹 la tablette sonne quand un proche appelle (s'il y a des proches)
        public bool IaToujours;          // ✨ pour montrer Eyzi : toujours l'IA, même lente, même pour un oui ou non (réglage de CETTE tablette)
        public bool AuDoigt;             // l'enfant choisit au doigt ou à la souris : le regard ne choisit rien (réglage de CETTE tablette)
        public string ProfilWebEmpreinte = ""; // le dernier profil envoyé à la version web (pour ne le renvoyer que s'il change)
        public string DoudouAdresse = "", DoudouNom = "Doudou"; // 🧸 le capteur glissé dans la peluche (réglage de CETTE tablette)
        public bool DoudouParle = true;  // la tablette dit quand il tombe ou qu'on le secoue
        public bool PreferCursor;        // (hérité) pointer via le curseur TD Control
        public string GazeDriver = "";   // pilote du regard : auto | direct | pro | curseur
        public string QuickOffset = "";  // décalage du « réglage éclair » (x;y)
        public string ChildName = "Laura"; // prénom de l'enfant (activité « Mon prénom »)
        public int ChildAge = 4;           // âge (réponses proposées adaptées)
        public bool ChildGarcon = false;   // pour les accords du cahier de vie écrit par l'IA (« je suis allée » / « je suis allé »)
        public string ChildProfile = "";   // ce qu'elle aime, n'aime pas, ses habitudes (pour les réponses proposées)
        public string ContentDir = "";   // dossier du contenu (ex. OneDrive partagé entre tablettes)
        public string SpotifyClientId = "";     // « Client ID » de l'app Spotify du parent
        public string SpotifyRefreshToken = ""; // jeton de reconnexion Spotify (après login)
        public bool CommButton = true;   // bouton « Parler » (grille de communication) toujours visible
        public string StreamEngine = ""; // moteur Tobii direct qui a déjà marché : streamT (tablette) | stream (application)
        public bool YesNoButtons = true; // les boutons « Oui / Non » toujours visibles
        public string TilePositions = ""; // où la famille a glissé les tuiles Oui/Non et Parler ("ouinon=x,y;parler=x,y")
        public bool HideYesNoInGames = true;  // pendant une activité : Oui/Non cachés (les jeux ont leurs propres réponses)
        public bool HideTalkInGames = false;  // pendant une activité : Parler caché aussi (sinon réduit et discret)
        public bool StoryLittle = false;      // histoires : mode jeune enfant (texte par morceaux, avec des pictos)
        public string AdminPin = "";          // code d'accès à l'administration (4 chiffres ; vide = aucun)
        public string ListenMode = "off";     // écoute (Parler) : off | bouton | motcle
        public bool MotCleAuto = false;       // le passage automatique au mode mot-clé (fichier eyzi.table livré) a déjà été fait
        public bool ListenAnswers = true;     // réponses proposées en ligne (eyzi.fr → Claude)
        public bool IaConsent = false;        // la famille a accepté, en connaissance de ce qui part, que l'IA reçoive les demandes (RGPD : données pouvant toucher à la santé)
        public string IaConsentDate = "";     // quand la famille a répondu, oui ou non (AAAA-MM-JJ ; vide = jamais demandé ici)
        public const string TexteAccordIa = "2"; // à augmenter quand ce qui est envoyé à l'IA change : l'accord est alors redemandé
        public string ParlerLieu = "maison";  // où est l'enfant (maison | ecole | dehors | voiture) : contexte des réponses
        public bool LieuAuto = true;          // le lieu se règle d'après le Wi-Fi (réseaux appris dans lieux.ini)
        public bool CameraParler = false;     // 📷 « Dis Eyzi, regarde » : une photo (caméra arrière : la scène ; avant : l'enfant) part avec la question
        public bool VeilleFatigue = true;     // 😴 le regard qui se dégrade pendant un jeu → « Tu es fatiguée ? »
        public double EcoutePause = 2;         // ⏳ le temps de découverte : après l'affichage des cases (et la fin de la lecture de la question), le regard ne peut pas encore choisir pendant ce temps-là (secondes ; 0 : aucun)
        public bool EcouteConversation = true; // 💬 après la réponse de l'enfant : des rebonds, et le micro réécoute l'adulte sans « Dis Eyzi »
        public string TvIp = "";              // 📺 la télé LG (webOS) : adresse sur le réseau de la maison
        public string TvKey = "";             // la clé d'association donnée par la télé
        public string TvMac = "";             // son adresse matérielle, pour l'allumer par le réseau
        public string Level = "auto";    // niveau : auto | 1 | 2 | 3
        public int ReposMinutes = 3;     // 💤 après N minutes sans regard, ni doigt, ni voix, l'écran se met au repos (0 = jamais)
        public int SessionMinutes = 10;  // au bout de N minutes de jeu, on propose une pause (0 = jamais)
        public bool NameAsked = false;   // le prénom a été demandé au premier démarrage sur cette tablette
        // 🔑 Licence (voir Lib/Licence.cs)
        public string LicenceKey = "", LicenceFamily = "", LicenceChannel = "prod", LicenceUntil = "", LicenceChecked = "";
        public string LicenceModules = "jouer,apprendre,parler"; // les mondes compris dans la licence
        public int LicenceMax = 2, LicenceUsed = 0;
        public string UsageSent = "";     // dernier jour d'envoi des compteurs d'usage
        public string TrialStart = "";    // premier jour de l'essai sans licence (10 jours)
        public bool LicenceOk = false;
        public string LastUpdateSeen = ""; // dernière version proposée (pour ne pas insister)
        // ☁🔒 Nuage de la famille (voir Lib/FamilyCloud.cs)
        public string CloudEmail = "", CloudSecret = "", FamilyPassphrase = "", CloudLastSync = "", CloudLastFingerprint = "";
        public string PartageStamp = "", PartageEmpreinte = ""; // réglages partagés de la famille (famille.ini) : dernier changement ici, et son empreinte
        public int AutoLevel = 1;        // niveau atteint en automatique
        public bool AutoDwell = true;    // temps de fixation ajusté tout seul selon le jeu de l'enfant

        private static string Dir =>
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux");
        private static string FilePath => Path.Combine(Dir, "settings.ini");

        private static Settings _current;

        /// <summary>
        /// LES réglages de l'application : un seul objet partagé par tous les écrans. Avant, chaque écran lisait sa
        /// propre copie et, en l'enregistrant, écrasait ce que l'administration venait de changer (le temps de
        /// fixation, par exemple). Lire une fois, puis tout le monde travaille sur le même objet.
        /// </summary>
        public static Settings Load()
        {
            if (_current == null) _current = Lire();
            return _current;
        }

        private static Settings Lire()
        {
            var s = new Settings();
            try
            {
                if (!File.Exists(FilePath)) return s;
                foreach (var line in File.ReadAllLines(FilePath))
                {
                    int eq = line.IndexOf('=');
                    if (eq <= 0) continue;
                    var key = line.Substring(0, eq).Trim();
                    var val = line.Substring(eq + 1).Trim();
                    switch (key)
                    {
                        case "DwellTime": if (int.TryParse(val, NumberStyles.Integer, CultureInfo.InvariantCulture, out var d)) s.DwellTime = d; break;
                        case "Smoothing": if (double.TryParse(val, NumberStyles.Float, CultureInfo.InvariantCulture, out var sm)) s.Smoothing = sm; break;
                        case "CircleSize": if (double.TryParse(val, NumberStyles.Float, CultureInfo.InvariantCulture, out var c)) s.CircleSize = c; break;
                        case "PointerSimple": s.PointerSimple = val == "1"; break;
                        case "PointerColor": if (System.Text.RegularExpressions.Regex.IsMatch(val, "^#[0-9A-Fa-f]{6}$")) s.PointerColor = val; break;
                        case "PointerThickness": if (val == "fin" || val == "normal" || val == "epais") s.PointerThickness = val; break;
                        case "PointerFill": if (val == "arc" || val == "disque") s.PointerFill = val; break;
                        case "PointerImage": if (System.Text.RegularExpressions.Regex.IsMatch(val, "^[a-z-]{0,30}$")) s.PointerImage = val; break;
                        case "PointerHideIdle": s.PointerHideIdle = val == "1"; break;
                        case "PointerSound": s.PointerSound = val == "1"; break;
                        case "PointerContrast": s.PointerContrast = val == "1"; break;
                        case "PointerWorldColors": s.PointerWorldColors = val == "1"; break;
                        case "VoiceName": s.VoiceName = val; break;
                        case "VoiceEngine": s.VoiceEngine = string.IsNullOrWhiteSpace(val) ? "auto" : val; break;
                        case "PiperVoice": s.PiperVoice = string.IsNullOrWhiteSpace(val) ? "siwis" : val; break;
                        case "VoicePitch": if (double.TryParse(val, NumberStyles.Float, CultureInfo.InvariantCulture, out var vp)) s.VoicePitch = vp; break;
                        case "ClaudeKey": s.ClaudeKey = val; break;
                        case "AzureKey": s.AzureKey = val; break;
                        case "AzureRegion": if (val.Length > 0) s.AzureRegion = val; break;
                        case "AzureVoice": if (val.Length > 0) s.AzureVoice = val; break;
                        case "SupabaseUrl": s.SupabaseUrl = val; break;
                        case "SupabaseKey": s.SupabaseKey = val; break;
                        case "BiasMap": s.BiasMap = val; break;
                        case "DoudouAdresse": s.DoudouAdresse = val; break;
                        case "DoudouNom": s.DoudouNom = val; break;
                        case "DoudouParle": s.DoudouParle = val == "1"; break;
                        case "DoudouDebout": s.DoudouDebout = val; break;
                        case "DoudouDos": s.DoudouDos = val; break;
                        case "DoudouOuvre": s.DoudouOuvre = val != "0"; break;
                        case "DoudouDecor": s.DoudouDecor = val != "0"; break;
                        case "DoudouHabits": s.DoudouHabits = val; break;
                        case "TelephonePropose": s.TelephonePropose = val == "1"; break;
                        case "DoudouAccueil": s.DoudouAccueil = val != "0"; break;
                        case "DoudouChoix": s.DoudouChoix = val; break;
                        case "LettresGagnees": s.LettresGagnees = val; break;
                        case "DoudouSansCode": s.DoudouSansCode = val == "1"; break;
                        case "RecevoirAppels": s.RecevoirAppels = val != "0"; break;
                        case "IaToujours": s.IaToujours = val == "1"; break;
                        case "AuDoigt": s.AuDoigt = val == "1"; break;
                        case "ProfilWebEmpreinte": s.ProfilWebEmpreinte = val; break;
                        case "PreferCursor": s.PreferCursor = val == "1" || val.ToLowerInvariant() == "true"; break;
                        case "GazeDriver": s.GazeDriver = val; break;
                        case "QuickOffset": s.QuickOffset = val; break;
                        case "ChildName": if (val.Length > 0) s.ChildName = val; break;
                        case "ChildGarcon": s.ChildGarcon = val == "1"; break;
                        case "ChildAge": if (int.TryParse(val, out var age) && age > 0 && age < 30) s.ChildAge = age; break;
                        case "ChildProfile": s.ChildProfile = val.Replace("\\n", "\n"); break;
                        case "ContentDir": s.ContentDir = val; break;
                        case "SpotifyClientId": s.SpotifyClientId = val; break;
                        case "SpotifyRefreshToken": s.SpotifyRefreshToken = val; break;
                        case "CommButton": s.CommButton = val != "0"; break;
                        case "AutoDwell": s.AutoDwell = val != "0"; break;
                        case "StreamEngine": s.StreamEngine = val; break;
                        case "YesNoButtons": s.YesNoButtons = val != "0"; break;
                        case "TilePositions": s.TilePositions = val; break;
                        case "HideYesNoInGames": s.HideYesNoInGames = val != "0"; break;
                        case "HideTalkInGames": s.HideTalkInGames = val == "1"; break;
                        case "StoryLittle": s.StoryLittle = val == "1"; break;
                        case "AdminPin": s.AdminPin = val.Trim(); break;
                        case "ListenMode": if (val.Length > 0) s.ListenMode = val.Trim().ToLowerInvariant(); break;
                        case "MotCleAuto": s.MotCleAuto = val != "0"; break;
                        case "ListenAnswers": s.ListenAnswers = val != "0"; break;
                        // Le numéro est celui du TEXTE accepté : un accord donné sur un texte qui a changé depuis se redemande.
                        case "IaAccord": s.IaConsent = val == TexteAccordIa; break;
                        case "IaAccordDate": s.IaConsentDate = val; break;
                        case "CameraParler": s.CameraParler = val == "1"; break;
                        case "VeilleFatigue": s.VeilleFatigue = val != "0"; break;
                        case "EcouteConversation": s.EcouteConversation = val != "0"; break;
                        case "EcoutePause": if (double.TryParse(val, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out var pause)) s.EcoutePause = Math.Max(0, Math.Min(10, pause)); break;
                        case "ParlerLieu": if (val.Length > 0) s.ParlerLieu = val.Trim(); break;
                        case "LieuAuto": s.LieuAuto = val != "0"; break;
                        case "TvIp": s.TvIp = val.Trim(); break;
                        case "TvKey": s.TvKey = val.Trim(); break;
                        case "TvMac": s.TvMac = val.Trim(); break;
                        case "Level": s.Level = val; break;
                        case "SessionMinutes": int.TryParse(val, out s.SessionMinutes); break;
                        case "ReposMinutes": if (int.TryParse(val, out var repos)) s.ReposMinutes = Math.Max(0, Math.Min(60, repos)); break;
                        case "NameAsked": s.NameAsked = val != "0"; break;
                        case "LicenceKey": s.LicenceKey = val; break;
                        case "LicenceFamily": s.LicenceFamily = val; break;
                        case "LicenceChannel": s.LicenceChannel = val; break;
                        case "LicenceModules": if (val.Trim().Length > 0) s.LicenceModules = val.Trim(); break;
                        case "LicenceUntil": s.LicenceUntil = val; break;
                        case "LicenceChecked": s.LicenceChecked = val; break;
                        case "LicenceMax": int.TryParse(val, out s.LicenceMax); break;
                        case "LicenceUsed": int.TryParse(val, out s.LicenceUsed); break;
                        case "UsageSent": s.UsageSent = val; break;
                        case "TrialStart": s.TrialStart = val; break;
                        case "LicenceOk": s.LicenceOk = val != "0"; break;
                        case "LastUpdateSeen": s.LastUpdateSeen = val; break;
                        case "CloudEmail": s.CloudEmail = val; break;
                        case "CloudSecret": s.CloudSecret = val; break;
                        case "FamilyPassphrase": s.FamilyPassphrase = val; break;
                        case "CloudLastSync": s.CloudLastSync = val; break;
                        case "CloudLastFingerprint": s.CloudLastFingerprint = val; break;
                        case "PartageStamp": s.PartageStamp = val; break;
                        case "PartageEmpreinte": s.PartageEmpreinte = val; break;
                        case "AutoLevel": int.TryParse(val, out s.AutoLevel); break;
                    }
                }
            }
            catch { /* réglages par défaut */ }
            // Migration : l'ancienne case « curseur TD Control » devient un pilote.
            if (string.IsNullOrWhiteSpace(s.GazeDriver))
                s.GazeDriver = s.PreferCursor ? "curseur" : "auto";
            return s;
        }

        public void Save()
        {
            try
            {
                Directory.CreateDirectory(Dir);
                var lines = new List<string>
                {
                    "DwellTime=" + DwellTime.ToString(CultureInfo.InvariantCulture),
                    "Smoothing=" + Smoothing.ToString(CultureInfo.InvariantCulture),
                    "CircleSize=" + CircleSize.ToString(CultureInfo.InvariantCulture),
                    "PointerSimple=" + (PointerSimple ? "1" : "0"),
                    "PointerColor=" + (PointerColor ?? "#7E3FF2"),
                    "PointerThickness=" + (PointerThickness ?? "normal"),
                    "PointerFill=" + (PointerFill ?? "arc"),
                    "PointerImage=" + (PointerImage ?? ""),
                    "PointerHideIdle=" + (PointerHideIdle ? "1" : "0"),
                    "PointerSound=" + (PointerSound ? "1" : "0"),
                    "PointerContrast=" + (PointerContrast ? "1" : "0"),
                    "PointerWorldColors=" + (PointerWorldColors ? "1" : "0"),
                    "VoiceName=" + (VoiceName ?? ""),
                    "VoicePitch=" + VoicePitch.ToString(CultureInfo.InvariantCulture),
                    "VoiceEngine=" + (VoiceEngine ?? "auto"),
                    "PiperVoice=" + (PiperVoice ?? "siwis"),
                    "ClaudeKey=" + (ClaudeKey ?? ""),
                    "AzureKey=" + (AzureKey ?? ""),
                    "AzureRegion=" + (AzureRegion ?? ""),
                    "AzureVoice=" + (AzureVoice ?? ""),
                    "SupabaseUrl=" + (SupabaseUrl ?? ""),
                    "SupabaseKey=" + (SupabaseKey ?? ""),
                    "SpotifyClientId=" + (SpotifyClientId ?? ""),
                    "SpotifyRefreshToken=" + (SpotifyRefreshToken ?? ""),
                    "BiasMap=" + (BiasMap ?? ""),
                    "DoudouAdresse=" + (DoudouAdresse ?? ""),
                    "DoudouNom=" + (DoudouNom ?? "").Replace("\r", " ").Replace("\n", " "),
                    "DoudouParle=" + (DoudouParle ? "1" : "0"),
                    "DoudouDebout=" + DoudouDebout,
                    "DoudouDos=" + DoudouDos,
                    "DoudouOuvre=" + (DoudouOuvre ? "1" : "0"),
                    "DoudouDecor=" + (DoudouDecor ? "1" : "0"),
                    "TelephonePropose=" + (TelephonePropose ? "1" : "0"),
                    "DoudouAccueil=" + (DoudouAccueil ? "1" : "0"),
                    "DoudouChoix=" + (DoudouChoix ?? ""),
                    "LettresGagnees=" + LettresGagnees,
                    "DoudouSansCode=" + (DoudouSansCode ? "1" : "0"),
                    "DoudouHabits=" + (DoudouHabits ?? "").Replace("\r", "").Replace("\n", ""),
                    "RecevoirAppels=" + (RecevoirAppels ? "1" : "0"),
                    "IaToujours=" + (IaToujours ? "1" : "0"),
                    "AuDoigt=" + (AuDoigt ? "1" : "0"),
                    "ProfilWebEmpreinte=" + (ProfilWebEmpreinte ?? ""),
                    "PreferCursor=" + (PreferCursor ? "1" : "0"),
                    "GazeDriver=" + (GazeDriver ?? "auto"),
                    "QuickOffset=" + (QuickOffset ?? ""),
                    "ChildName=" + (ChildName ?? "Laura"),
                    "ChildAge=" + ChildAge,
                    "ChildGarcon=" + (ChildGarcon ? "1" : "0"),
                    "ChildProfile=" + (ChildProfile ?? "").Replace("\r", "").Replace("\n", "\\n"),
                    "ContentDir=" + (ContentDir ?? ""),
                    "CommButton=" + (CommButton ? "1" : "0"),
                    "AutoDwell=" + (AutoDwell ? "1" : "0"),
                    "StreamEngine=" + (StreamEngine ?? ""),
                    "YesNoButtons=" + (YesNoButtons ? "1" : "0"),
                    "TilePositions=" + (TilePositions ?? ""),
                    "HideYesNoInGames=" + (HideYesNoInGames ? "1" : "0"),
                    "HideTalkInGames=" + (HideTalkInGames ? "1" : "0"),
                    "StoryLittle=" + (StoryLittle ? "1" : "0"),
                    "AdminPin=" + (AdminPin ?? ""),
                    "ListenMode=" + (ListenMode ?? "off"),
                    "MotCleAuto=" + (MotCleAuto ? "1" : "0"),
                    "ListenAnswers=" + (ListenAnswers ? "1" : "0"),
                    "IaAccord=" + (IaConsent ? TexteAccordIa : "0"),
                    "IaAccordDate=" + (IaConsentDate ?? ""),
                    "CameraParler=" + (CameraParler ? "1" : "0"),
                    "VeilleFatigue=" + (VeilleFatigue ? "1" : "0"),
                    "EcouteConversation=" + (EcouteConversation ? "1" : "0"),
                    "EcoutePause=" + EcoutePause.ToString(System.Globalization.CultureInfo.InvariantCulture),
                    "ParlerLieu=" + (ParlerLieu ?? "maison"),
                    "LieuAuto=" + (LieuAuto ? "1" : "0"),
                    "TvIp=" + (TvIp ?? ""),
                    "TvKey=" + (TvKey ?? ""),
                    "TvMac=" + (TvMac ?? ""),
                    "Level=" + (Level ?? "auto"),
                    "SessionMinutes=" + SessionMinutes,
                    "ReposMinutes=" + ReposMinutes,
                    "NameAsked=" + (NameAsked ? "1" : "0"),
                    "LicenceKey=" + (LicenceKey ?? ""),
                    "LicenceFamily=" + (LicenceFamily ?? ""),
                    "LicenceChannel=" + (LicenceChannel ?? "prod"),
                    "LicenceModules=" + (LicenceModules ?? "jouer,apprendre,parler"),
                    "LicenceUntil=" + (LicenceUntil ?? ""),
                    "LicenceChecked=" + (LicenceChecked ?? ""),
                    "LicenceMax=" + LicenceMax,
                    "LicenceUsed=" + LicenceUsed,
                    "UsageSent=" + (UsageSent ?? ""),
                    "TrialStart=" + (TrialStart ?? ""),
                    "LicenceOk=" + (LicenceOk ? "1" : "0"),
                    "LastUpdateSeen=" + (LastUpdateSeen ?? ""),
                    "CloudEmail=" + (CloudEmail ?? ""),
                    "CloudSecret=" + (CloudSecret ?? ""),
                    "FamilyPassphrase=" + (FamilyPassphrase ?? ""),
                    "CloudLastSync=" + (CloudLastSync ?? ""),
                    "CloudLastFingerprint=" + (CloudLastFingerprint ?? ""),
                    "PartageStamp=" + (PartageStamp ?? ""),
                    "PartageEmpreinte=" + (PartageEmpreinte ?? ""),
                    "AutoLevel=" + AutoLevel,
                };
                File.WriteAllLines(FilePath, lines);
            }
            catch { /* ignore */ }
        }
    }
}

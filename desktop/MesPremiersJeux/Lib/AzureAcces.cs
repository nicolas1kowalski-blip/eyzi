using System;
using System.Net.Http;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// L'ACCÈS AZURE PRÊTÉ PAR EYZI : quand la famille n'a pas saisi de clé Azure (page Voix vide), la
    /// tablette demande à eyzi.fr/api/azure un JETON Azure Speech, valable dix minutes, pour la voix
    /// naturelle en ligne et l'écoute. L'éditeur choisit les licences qui y ont droit (canal test,
    /// PARLER_LICENCES, AZURE_LICENCES, dans Vercel) ; sa clé ne quitte jamais le serveur. Une clé saisie
    /// par la famille passe toujours avant. Refusé (licence non listée) : on ne redemande pas avant six
    /// heures, et la tablette garde sa voix hors ligne.
    /// </summary>
    public static class AzureAcces
    {
        public static string Url = "https://eyzi.fr/api/azure";

        private static readonly HttpClient Http = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
        private static readonly SemaphoreSlim Verrou = new SemaphoreSlim(1, 1);
        private static string _licence = "";
        private static string _jeton = "", _region = "francecentral";
        private static DateTime _valideJusqua = DateTime.MinValue, _prochainEssai = DateTime.MinValue;

        /// <summary>Vrai quand le serveur prête l'accès à cette licence (un jeton a été obtenu et pas refusé depuis).</summary>
        public static bool Serveur { get; private set; }
        /// <summary>La région du jeton prêté (celle de la ressource de l'éditeur).</summary>
        public static string Region => _region;
        /// <summary>Fin de validité (UTC) du jeton en mémoire.</summary>
        public static DateTime ValideJusqua => _valideJusqua;
        /// <summary>Le dernier message du serveur (refus, erreur), pour la page Voix.</summary>
        public static string Message { get; private set; } = "";

        /// <summary>
        /// Au démarrage et quand la clé ou la licence changent : sans clé de la famille, demande un premier
        /// jeton en arrière-plan ; avec une clé, l'accès prêté ne sert pas.
        /// </summary>
        public static void Configurer(string cleFamille, string licence)
        {
            var l = (licence ?? "").Trim();
            if (!string.Equals(l, _licence, StringComparison.OrdinalIgnoreCase)) { _licence = l; Oublier(); }
            if (!string.IsNullOrWhiteSpace(cleFamille) || _licence.Length == 0) return;
            _ = Task.Run(() => Jeton());
        }

        /// <summary>Le jeton en mémoire s'il vaut encore au moins une minute, sinon null (sans attendre le réseau).</summary>
        public static string JetonEnCache()
            => _jeton.Length > 0 && DateTime.UtcNow < _valideJusqua.AddSeconds(-60) ? _jeton : null;

        /// <summary>Peut-on demander maintenant (une licence, et pas de refus récent) ?</summary>
        public static bool PeutDemander => _licence.Length > 0 && DateTime.UtcNow >= _prochainEssai;

        /// <summary>Un jeton valable encore au moins une minute, ou null (pas de licence, refus, pas de réseau).</summary>
        public static async Task<string> Jeton(bool forcer = false)
        {
            var j = JetonEnCache();
            if (j != null) return j;
            if (_licence.Length == 0 || (!forcer && DateTime.UtcNow < _prochainEssai)) return null;
            await Verrou.WaitAsync().ConfigureAwait(false);
            try
            {
                j = JetonEnCache();
                if (j != null) return j;
                var corps = "{\"key\":\"" + Esc(_licence) + "\",\"machine\":\"" + Esc(Environment.MachineName) + "\"}";
                using (var res = await Http.PostAsync(Url, new StringContent(corps, Encoding.UTF8, "application/json")).ConfigureAwait(false))
                {
                    var txt = await res.Content.ReadAsStringAsync().ConfigureAwait(false);
                    int code = (int)res.StatusCode;
                    if (code == 403)
                    {
                        if (Serveur) Log.Write("azure", "Accès prêté retiré : " + Champ(txt, "message"));
                        Oublier();
                        Message = Champ(txt, "message");
                        _prochainEssai = DateTime.UtcNow.AddHours(6);
                        return null;
                    }
                    var jeton = Champ(txt, "token");
                    if (!res.IsSuccessStatusCode || jeton.Length < 20)
                    {
                        Message = "Accès Azure d'Eyzi indisponible (" + code + ")" + (Champ(txt, "message").Length > 0 ? " : " + Champ(txt, "message") : "") + ".";
                        Log.Write("azure", Message);
                        _prochainEssai = DateTime.UtcNow.AddMinutes(2);
                        return null;
                    }
                    int.TryParse(Regex.Match(txt, "\"expiresIn\"\\s*:\\s*(\\d+)").Groups[1].Value, out var secondes);
                    var region = Champ(txt, "region");
                    _jeton = jeton;
                    _region = Regex.IsMatch(region, "^[a-z0-9]+$") ? region : "francecentral";
                    _valideJusqua = DateTime.UtcNow.AddSeconds(Math.Max(120, Math.Min(600, secondes > 0 ? secondes : 540)));
                    _prochainEssai = DateTime.MinValue;
                    if (!Serveur) { Log.Write("azure", "Accès Azure prêté par Eyzi (région " + _region + ")"); try { Usage.Once("ecoute:azure-eyzi"); } catch { } }
                    Serveur = true;
                    Message = "";
                    return _jeton;
                }
            }
            catch (Exception ex)
            {
                Message = "Accès Azure d'Eyzi injoignable (" + ex.GetBaseException().Message + ").";
                _prochainEssai = DateTime.UtcNow.AddMinutes(2);
                return null;
            }
            finally { Verrou.Release(); }
        }

        private static void Oublier()
        {
            _jeton = ""; _valideJusqua = DateTime.MinValue; _prochainEssai = DateTime.MinValue; Serveur = false;
        }

        // Les réponses du serveur sont simples (chaînes sans guillemets échappés : jeton JWT, région, message).
        private static string Champ(string json, string nom)
        {
            var m = Regex.Match(json ?? "", "\"" + nom + "\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"");
            return m.Success ? Regex.Unescape(m.Groups[1].Value) : "";
        }

        private static string Esc(string s) => (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"");
    }
}

using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 🌐 LE PROFIL POUR LA VERSION WEB (eyzi.fr/web) : le prénom, l'âge, le profil de l'enfant, ses habitudes, ses mots et
    /// les clés de la famille (Azure, Claude), pour que la version web réponde comme la tablette sans rien ressaisir. Un petit paquet
    /// « profil.enc » dans le nuage de la famille, chiffré avec le mot de passe famille comme tout le reste : ni le serveur
    /// ni l'éditeur ne peuvent le lire. Envoyé seulement quand quelque chose a changé ici (deux tablettes ne se le
    /// renvoient donc pas sans fin), et jamais par une tablette où rien n'est rempli.
    /// </summary>
    public static class ProfilWeb
    {
        [DataContract] private sealed class JHabitude { [DataMember(Name = "q")] public string Q; [DataMember(Name = "r")] public string R; [DataMember(Name = "n")] public int N; }
        [DataContract] private sealed class JMot { [DataMember(Name = "cle")] public string Cle; [DataMember(Name = "mot")] public string Mot; }
        [DataContract] private sealed class JAzure { [DataMember(Name = "cle")] public string Cle; [DataMember(Name = "region")] public string Region; [DataMember(Name = "voix")] public string Voix; }
        [DataContract] private sealed class JProche { [DataMember(Name = "id")] public string Id; [DataMember(Name = "nom")] public string Nom; [DataMember(Name = "secret")] public string Secret; }
        [DataContract]
        private sealed class JProfil
        {
            [DataMember(Name = "v", Order = 0)] public int V = 1;
            [DataMember(Name = "maj", Order = 1)] public string Maj;
            [DataMember(Name = "prenom", Order = 2)] public string Prenom;
            [DataMember(Name = "genre", Order = 3)] public string Genre;
            [DataMember(Name = "age", Order = 4)] public int Age;
            [DataMember(Name = "profil", Order = 5)] public string Profil;
            [DataMember(Name = "habitudes", Order = 6)] public List<JHabitude> Habitudes;
            [DataMember(Name = "preferees", Order = 7)] public List<string> Preferees;
            [DataMember(Name = "mots", Order = 8)] public List<JMot> Mots;
            [DataMember(Name = "azure", Order = 9, EmitDefaultValue = false)] public JAzure Azure;
            [DataMember(Name = "claude", Order = 10, EmitDefaultValue = false)] public string Claude;
            [DataMember(Name = "proches", Order = 11, EmitDefaultValue = false)] public List<JProche> Proches;
            [DataMember(Name = "passeport", Order = 12)] public bool Passeport = true;      // cette tablette sait montrer le passeport : le téléphone peut le proposer
        }

        private static byte[] Json(Settings s, string maj)
        {
            var p = new JProfil
            {
                Maj = maj,
                Prenom = (s.ChildName ?? "").Trim(), Genre = s.ChildGarcon ? "garcon" : "fille", Age = s.ChildAge, Profil = (s.ChildProfile ?? "").Trim(),
                Habitudes = new List<JHabitude>(), Preferees = new List<string>(), Mots = new List<JMot>(),
            };
            try { p.Habitudes = Lib.Habitudes.Principales(80).Where(h => Gens.SansNoms(h.Reponse) == h.Reponse).Select(h => new JHabitude { Q = h.Question, R = h.Reponse, N = h.N }).ToList(); } catch (Exception ex) { Log.Write("web", "Habitudes : " + ex.Message); }
            try { p.Preferees = ReponsesPref.Preferees().Select(x => x.Texte).Where(x => Gens.SansNoms(x) == x).Take(15).ToList(); } catch (Exception ex) { Log.Write("web", "Réponses préférées : " + ex.Message); }
            try { p.Mots = Views.CommBoard.VocabulairePartage().Take(120).Select(m => new JMot { Cle = m.Cle, Mot = m.LabelIA }).ToList(); } catch (Exception ex) { Log.Write("web", "Mots : " + ex.Message); }
            if (!string.IsNullOrWhiteSpace(s.AzureKey)) p.Azure = new JAzure { Cle = s.AzureKey.Trim(), Region = string.IsNullOrWhiteSpace(s.AzureRegion) ? "francecentral" : s.AzureRegion.Trim(), Voix = s.AzureVoice };
            if (!string.IsNullOrWhiteSpace(s.ClaudeKey)) p.Claude = s.ClaudeKey.Trim();
            var proches = Appels.Liste();
            if (proches.Count > 0) p.Proches = proches.Select(x => new JProche { Id = x.Id, Nom = x.Nom, Secret = x.Secret }).ToList();
            using (var ms = new System.IO.MemoryStream())
            {
                new DataContractJsonSerializer(typeof(JProfil)).WriteObject(ms, p);
                return ms.ToArray();
            }
        }

        private static bool _enCours;

        /// <summary>Envoie le profil s'il a changé depuis la dernière fois (ou si on le force). Ne jette jamais.</summary>
        public static async Task EnvoyerAsync(Settings s, bool force = false)
        {
            if (_enCours || !FamilyCloud.Available(s)) return;
            if (string.IsNullOrWhiteSpace(s.ChildName) && string.IsNullOrWhiteSpace(s.ChildProfile) && string.IsNullOrWhiteSpace(s.AzureKey) && string.IsNullOrWhiteSpace(s.ClaudeKey)) return;
            _enCours = true;
            try
            {
                string emp;
                using (var sha = SHA256.Create()) emp = BitConverter.ToString(sha.ComputeHash(Json(s, ""))).Replace("-", "").Substring(0, 24);
                if (!force && emp == s.ProfilWebEmpreinte) return;
                await FamilyCloud.DeposerAsync(s, "profil.enc", Json(s, DateTime.UtcNow.ToString("o")));
                s.ProfilWebEmpreinte = emp;
                s.Save();
                Log.Write("web", "Profil envoyé pour la version web");
            }
            catch (Exception ex) { Log.Write("web", "Profil pour la version web : " + ex.Message); }
            finally { _enCours = false; }
        }
    }
}

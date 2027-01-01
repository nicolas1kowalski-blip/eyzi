using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Runtime.Serialization;
using System.Runtime.Serialization.Json;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Media;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 🪪 LE PASSEPORT : l'enfant se présente (moi, ce que j'aime, ce que je n'aime pas, ma famille, mon école, ceux qui m'aident,
    /// comment me comprendre). Un parent le remplit depuis son téléphone (eyzi.fr/passeport.html) : une photo, « ma tante Julie »,
    /// et la fiche se range toute seule. Chaque fiche est un paquet chiffré dans le nuage de la famille,
    /// « passeport/&lt;fiche&gt;_&lt;date&gt;.enc » : la date la plus récente gagne, « .sup » veut dire retirée. La tablette ne fait que
    /// prendre ce qui est nouveau ; tout se remplit et se corrige au téléphone. Rien ne passe par l'IA.
    /// </summary>
    public static class Passeport
    {
        /// <summary>Une phrase de la fiche : qui (« Voici ma tante Julie. »), surnom, fait, avec, habite, plus ; Mot : ce qu'on dessine à côté.</summary>
        public sealed class Phrase { public string Cle, Texte, Mot; }
        public sealed class Fiche { public string Id, Maj, Cree, Rub, Role, Titre, Sous, Texte, Mot, Photo, Prenom /* null : une ancienne fiche ne le notait pas */, Surnom = "", Appel = "" /* la même personne que ce proche des appels */; public List<Phrase> Phrases = new List<Phrase>(); }
        public sealed class Rubrique { public string Id, Nom, Emoji, Mot; public Color Teinte; public string[] Ordre; }

        private static Rubrique R(string id, string nom, string emoji, string mot, byte r, byte g, byte b, string ordre) => new Rubrique { Id = id, Nom = nom, Emoji = emoji, Mot = mot, Teinte = Color.FromRgb(r, g, b), Ordre = ordre.Split(' ') };
        /// <summary>La couleur d'une fiche : celle de sa rubrique ; « Comment je dis oui » est verte, « Comment je dis non » rouge.</summary>
        public static Color TeinteDe(Fiche f, Rubrique r) => f?.Role == "oui" ? Color.FromRgb(0x9F, 0xE4, 0xA8) : f?.Role == "non" ? Color.FromRgb(0xFF, 0xAE, 0xAE) : r.Teinte;

        /// <summary>« J'aime » est vert, « Je n'aime pas » rouge : ces deux couleurs-là ne servent qu'à ça. Les rubriques, dans l'ordre où l'on se présente ; dans chacune, l'ordre de la vie (papa, maman, frère…). Le même que sur le téléphone.</summary>
        public static readonly Rubrique[] Rubriques =
        {
            R("moi", "Moi", "😊", "moi", 0xFF, 0xE3, 0x8A, "portrait age maison doudou"),
            R("aime", "J'aime", "❤️", "aimer", 0xBE, 0xEC, 0xB8, ""),
            R("pas", "Je n'aime pas", "🙅", "ne pas aimer", 0xFF, 0xBD, 0xBD, ""),
            R("famille", "Ma famille", "🏡", "famille", 0xFF, 0xD9, 0xB0, "papa maman frere soeur mamie papi tante oncle cousin cousine marraine parrain chien chat"),
            R("ecole", "Mon école", "🏫", "école", 0xFF, 0xD3, 0xE6, "ecole classe maitresse maitre aesh copine copain"),
            R("aides", "Ceux qui m'aident", "🤝", "aider", 0xC6, 0xE2, 0xFC, "nounou aidedevie kine ortho psychomot ergo docteur infirmiere educatrice taxi"),
            R("comprendre", "Pour me comprendre", "💬", "communiquer", 0xDC, 0xD0, 0xFB, "oui non parle mal calme"),
        };

        [DataContract]
        private sealed class JFiche
        {
            [DataMember(Name = "id")] public string Id; [DataMember(Name = "maj")] public string Maj; [DataMember(Name = "cree")] public string Cree;
            [DataMember(Name = "rub")] public string Rub; [DataMember(Name = "role")] public string Role; [DataMember(Name = "titre")] public string Titre;
            [DataMember(Name = "sous")] public string Sous; [DataMember(Name = "texte")] public string Texte; [DataMember(Name = "mot")] public string Mot;
            [DataMember(Name = "phrases")] public List<JPhrase> Phrases;
            [DataMember(Name = "prenom")] public string Prenom; [DataMember(Name = "surnom")] public string Surnom; [DataMember(Name = "appel")] public string Appel;
        }
        [DataContract] private sealed class JPhrase { [DataMember(Name = "c")] public string C; [DataMember(Name = "t")] public string T; [DataMember(Name = "m")] public string M; }

        // Une fiche écrite avant les détails : « C'est Julie, ma tante. » se dit mieux « Voici ma tante Julie. »
        private static readonly Regex Ancienne = new Regex(@"^C'est ([^,.]{1,60}), ((?:mon|ma) [^,.]{1,40})\.$");
        private static readonly string[] Intimes = { "copine", "copain", "nounou" };
        internal static string Mieux(string texte, string rub, string role)
        {
            if (string.IsNullOrEmpty(role) || rub == "moi" || rub == "comprendre" || role == "ecole" || role == "classe") return texte;
            var m = Ancienne.Match(texte);
            if (m.Success) return rub == "famille" || Intimes.Contains(role) ? "Voici " + m.Groups[2].Value + " " + m.Groups[1].Value + "." : "Voici " + m.Groups[1].Value + ", " + m.Groups[2].Value + ".";
            m = Regex.Match(texte, @"^C'est (Mamie|Papi) ([^,.]{1,60})\.$"); if (m.Success) return "Voici " + (m.Groups[1].Value == "Mamie" ? "ma mamie " : "mon papi ") + m.Groups[2].Value + ".";
            return Regex.Replace(texte, @"^C'est (?=(?:mon|ma) )", "Voici ");
        }

        /// <summary>À côté des réglages, pas dans le Contenu : chaque tablette prend les fiches dans le nuage, elles n'ont pas à voyager deux fois.</summary>
        public static string Dir => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "MesPremiersJeux", "Passeport");
        private static readonly Regex NomPaquet = new Regex(@"^([a-z0-9]{6,24})_(\d{17})\.(enc|sup)$");
        private static List<Fiche> _toutes, _cachees;
        /// <summary>« Mamie » est dans les appels, et le parent ne la veut pas dans le passeport : une fiche qui ne se montre pas le dit.</summary>
        public const string Cachee = "cache";
        internal static List<Fiche> Cachees() { Toutes(); return _cachees; }

        private static JFiche Lire(byte[] utf8) { using (var ms = new MemoryStream(utf8)) return (JFiche)new DataContractJsonSerializer(typeof(JFiche)).ReadObject(ms); }
        private static string Propre(string s, int max) { var t = (s ?? "").Replace("\r", " ").Replace("\n", " ").Trim(); return t.Length > max ? t.Substring(0, max) : t; }

        /// <summary>Toutes les fiches, dans l'ordre de la présentation.</summary>
        public static List<Fiche> Toutes()
        {
            if (_toutes != null) return _toutes;
            var l = new List<Fiche>(); var cachees = new List<Fiche>();
            try
            {
                if (Directory.Exists(Dir))
                    foreach (var d in Directory.GetDirectories(Dir).Where(d => !d.EndsWith(".tmp")))
                        try
                        {
                            var j = Lire(File.ReadAllBytes(Path.Combine(d, "fiche.json")));
                            string prenom = j.Prenom == null ? null : Propre(j.Prenom, 60), surnom = Propre(j.Surnom, 60), appel = Propre(j.Appel, 24);
                            if (j.Rub == Cachee) { cachees.Add(new Fiche { Id = Path.GetFileName(d), Rub = Cachee, Role = j.Role ?? "", Titre = Propre(j.Titre, 60), Sous = Propre(j.Sous, 60), Prenom = prenom, Surnom = surnom, Appel = appel }); continue; }
                            if (!Rubriques.Any(r => r.Id == j.Rub) || string.IsNullOrWhiteSpace(j.Texte)) continue;
                            var photo = Path.Combine(d, "photo.jpg");
                            var phrases = (j.Phrases ?? new List<JPhrase>()).Where(p => !string.IsNullOrWhiteSpace(p?.T)).Take(6).Select(p => new Phrase { Cle = p.C ?? "", Texte = Propre(p.T, 220), Mot = Propre(p.M, 40) }).ToList();
                            if (phrases.Count == 0) phrases.Add(new Phrase { Cle = "qui", Texte = Mieux(Propre(j.Texte, 220), j.Rub, j.Role), Mot = Propre(j.Mot, 40) });
                            l.Add(new Fiche { Prenom = prenom, Surnom = surnom, Appel = appel, Id = Path.GetFileName(d), Maj = j.Maj ?? "", Cree = j.Cree ?? "", Rub = j.Rub, Role = j.Role ?? "", Titre = Propre(j.Titre, 60), Sous = Propre(j.Sous, 60), Texte = phrases[0].Texte, Phrases = phrases, Mot = Propre(j.Mot, 40), Photo = File.Exists(photo) ? photo : null });
                        }
                        catch (Exception ex) { Log.Write("passeport", "Fiche illisible " + Path.GetFileName(d) + " : " + ex.Message); }
            }
            catch (Exception ex) { Log.Write("passeport", ex.Message); }
            _cachees = cachees; return _toutes = Ranger(l);
        }
        /// <summary>L'ordre de la présentation : la rubrique, puis celui de la vie (papa, maman, frère…), puis l'ordre d'arrivée.</summary>
        internal static List<Fiche> Ranger(List<Fiche> l)
        {
            int Rub(Fiche f) => Array.FindIndex(Rubriques, r => r.Id == f.Rub);
            int Rang(Fiche f) { int i = f.Role.Length == 0 ? -1 : Array.IndexOf(Rubriques[Rub(f)].Ordre, f.Role); return i < 0 ? 99 : i; }
            return l.OrderBy(Rub).ThenBy(Rang).ThenBy(f => f.Cree, StringComparer.Ordinal).ThenBy(f => f.Id, StringComparer.Ordinal).ToList();
        }
        public static bool Vide => Toutes().Count == 0;
        public static List<Fiche> De(string rub) => Toutes().Where(f => f.Rub == rub).ToList();
        /// <summary>La photo de la couverture : le portrait, sinon une autre photo de « Moi ».</summary>
        public static Fiche Portrait => De("moi").OrderBy(f => f.Role == "portrait" ? 0 : 1).FirstOrDefault(f => f.Photo != null);

        /// <summary>Range un paquet déchiffré (« PSP1 », la fiche, puis la photo ou aucune), d'un coup : jamais de fiche à moitié écrite.</summary>
        internal static void Ranger(byte[] p, string id, string maj)
        {
            if (p == null || p.Length < 12 || Encoding.ASCII.GetString(p, 0, 4) != "PSP1") throw new Exception("paquet inattendu");
            int jl = BitConverter.ToInt32(p, 4);
            if (jl <= 0 || 12L + jl > p.Length) throw new Exception("paquet abîmé");
            var json = new byte[jl]; Array.Copy(p, 8, json, 0, jl);
            var j = Lire(json); if (string.IsNullOrWhiteSpace(j?.Rub)) throw new Exception("fiche vide");
            int photo = 0;
            if (BitConverter.ToInt32(p, 8 + jl) == 1) { if (16L + jl > p.Length) throw new Exception("photo abîmée"); photo = BitConverter.ToInt32(p, 12 + jl); if (photo <= 0 || 16L + jl + photo > p.Length) throw new Exception("photo abîmée"); }
            string dossier = Path.Combine(Dir, id), tmp = dossier + ".tmp";
            if (Directory.Exists(tmp)) Directory.Delete(tmp, true);
            Directory.CreateDirectory(tmp);
            File.WriteAllBytes(Path.Combine(tmp, "fiche.json"), json);
            if (photo > 0) using (var f = File.Create(Path.Combine(tmp, "photo.jpg"))) f.Write(p, 16 + jl, photo);
            File.WriteAllText(Path.Combine(tmp, "maj.txt"), maj);
            if (Directory.Exists(dossier)) Directory.Delete(dossier, true);
            Directory.Move(tmp, dossier);
            _toutes = null; Gens.Oublier();
        }
        private static string Ici(string id) { try { var f = Path.Combine(Dir, id, "maj.txt"); return File.Exists(f) ? File.ReadAllText(f).Trim() : ""; } catch { return ""; } }

        private static bool _enCours;
        private static readonly HashSet<string> Rates = new HashSet<string>(StringComparer.Ordinal);
        /// <summary>Prend ce qui est nouveau dans le nuage de la famille ; vrai si quelque chose a changé ici. Ne jette jamais.</summary>
        public static async Task<bool> ReleverAsync(Settings s)
        {
            if (_enCours || !FamilyCloud.Available(s)) return false;
            _enCours = true; bool change = false;
            try
            {
                var actuelles = (await FamilyCloud.ListeAsync(s, "passeport")).Select(n => NomPaquet.Match(n)).Where(m => m.Success).GroupBy(m => m.Groups[1].Value)
                    .Select(g => g.OrderByDescending(m => m.Groups[2].Value, StringComparer.Ordinal).ThenByDescending(m => m.Groups[3].Value, StringComparer.Ordinal).First()).ToList();   // à date égale, « retirée » l'emporte
                foreach (var m in actuelles)
                {
                    string nom = m.Value, id = m.Groups[1].Value, maj = m.Groups[2].Value, ici = Ici(id);
                    if (string.CompareOrdinal(ici, maj) >= 0 || Rates.Contains(nom)) continue;
                    try
                    {
                        if (m.Groups[3].Value == "sup")
                        {
                            var d = Path.Combine(Dir, id);
                            if (Directory.Exists(d)) { Directory.Delete(d, true); _toutes = null; Gens.Oublier(); change = true; Log.Write("passeport", "Fiche retirée : " + id); }
                            continue;
                        }
                        var clair = await FamilyCloud.LireAsync(s, "passeport/" + nom);
                        await Task.Run(() => Ranger(clair, id, maj));
                        change = true; Log.Write("passeport", "Fiche reçue : " + id);
                    }
                    catch (Exception ex) { Rates.Add(nom); Log.Write("passeport", nom + " : " + ex.Message); }      // réessayée au prochain démarrage
                }
            }
            catch (Exception ex) { Log.Write("passeport", "Relève : " + ex.Message); }
            finally { _enCours = false; }
            return change;
        }
    }
}

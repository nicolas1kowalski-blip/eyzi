using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// 👪 « Mamie » dans les appels, « mamie.jpg » dans les photos, « Mamie Jeanne » dans le passeport : la même personne. Ici, la règle qui
    /// le dit, et rien d'autre (Gens.cs s'en sert). La même que sur le téléphone (site/web/js/gens.js) : les deux sont vérifiées avec les
    /// mêmes noms (web-outils/gens-attendus.json). Dans le doute (deux mamies, et un appel « Mamie »), personne n'est relié.
    /// </summary>
    public static class QuiEstCe
    {
        public sealed class Role { public string Cle, Rub, Mot, Poss, Picto; public Regex Dit; }
        /// <summary>Ce qu'il faut savoir de quelqu'un pour le reconnaître.</summary>
        public sealed class Connu { public string Rub = "", Cle = "", Titre = "", Sous = "", Prenom, Surnom = ""; }
        public sealed class Nom { public Role Role; public string Reste = ""; /// <summary>Un nom tout net (« Mamie », « Tata Julie »), pas un bout de phrase (« jouer avec papa »).</summary>
            public bool Net; }

        // clé | rubrique | le mot | mon ou ma | pictogramme | les façons de le dire (la liste de site/web/js/passeport.js)
        private static readonly string[] Table =
        {
            "papa|famille|papa|mon|papa|papa;mon pere",
            "maman|famille|maman|ma|maman|maman;ma mere",
            "demifrere|famille|demi-frère|mon|frère|demi[ -]frere",
            "demisoeur|famille|demi-sœur|ma|sœur|demi[ -]s(?:oe;œ)ur",
            "beaupere|famille|beau-père|mon|père|beau[ -]pere",
            "bellemere|famille|belle-mère|ma|mère|belle[ -]mere",
            "frere|famille|frère|mon|frère|(?:petit ;grand )?frere",
            "soeur|famille|sœur|ma|sœur|(?:petite ;grande )?s(?:oe;œ)ur",
            "mamie|famille|mamie|ma|grand-mère|mamie;mamy;meme;mamou;nonna;grand[ -]?mere",
            "papi|famille|papi|mon|grand-père|papi;papy;pepe;papou;nonno;grand[ -]?pere",
            "tante|famille|tante|ma|tante|tante;tata;tatie;tati",
            "oncle|famille|oncle|mon|oncle|oncle;tonton",
            "cousine|famille|cousine|ma|cousin|cousine",
            "cousin|famille|cousin|mon|cousin|cousin",
            "marraine|famille|marraine|ma|marraine|marraine",
            "parrain|famille|parrain|mon|parrain|parrain",
            "chien|famille|chien|mon|chien|chiens?;chienne",
            "chat|famille|chat|mon|chat|chats?;chatte",
            "maitresse|ecole|maîtresse|ma|maîtresse|maitresse;institutrice;prof",
            "maitre|ecole|maître|mon|professeur|maitre;instituteur",
            "aesh|ecole|AESH|mon|aider|aesh;a e s h;esh;avs",
            "atsem|ecole|ATSEM|mon|aider|atsem",
            "copine|ecole|copine|ma|amie|copine;amie",
            "copain|ecole|copain|mon|ami|copain;ami",
            "directrice|ecole|directrice|ma|directrice|directrice",
            "directeur|ecole|directeur|mon|directeur|directeur",
            "nounou|aides|nounou|ma|nounou|nounou;assistante maternelle;baby[ -]?sitter",
            "aidedevie|aides|aide de vie|mon|aider|aide de vie;auxiliaire de vie;auxiliaire;aide a domicile;avk",
            "kine|aides|kiné|mon|kinésithérapeute|kine;kinesitherapeute",
            "ortho|aides|orthophoniste|mon|orthophoniste|orthophoniste;ortho",
            "psychomot|aides|psychomotricienne|ma|psychomotricité|psychomotricienne;psychomot",
            "psychomotm|aides|psychomotricien|mon|psychomotricité|psychomotricien",
            "ergo|aides|ergothérapeute|mon|ergothérapeute|ergotherapeute;ergo",
            "orthoptiste|aides|orthoptiste|mon|œil|orthoptiste",
            "docteure|aides|docteure|ma|docteur|docteure;doctoresse",
            "docteur|aides|docteur|mon|docteur|docteur;medecin;pediatre;neurologue;neuropediatre",
            "infirmiere|aides|infirmière|mon|infirmière|infirmiere",
            "infirmier|aides|infirmier|mon|infirmier|infirmier",
            "educatrice|aides|éducatrice|mon|éducatrice|educatrice;educ",
            "educateur|aides|éducateur|mon|éducateur|educateur",
            "psy|aides|psychologue|ma|psychologue|psychologue;psy",
            "taxi|aides|chauffeur|mon|taxi|chauffeur;taxi",
        };
        public static readonly Role[] Roles = Table.Select(l => l.Split('|')).Select(c => new Role { Cle = c[0], Rub = c[1], Mot = c[2], Poss = c[3], Picto = c[4], Dit = new Regex(@"(?:^|\b)(?:" + c[5].Replace(';', '|') + @")(?=$|\b)", RegexOptions.CultureInvariant | RegexOptions.Compiled) }).ToArray();
        public static Role RoleDe(string cle) => string.IsNullOrEmpty(cle) ? null : Roles.FirstOrDefault(r => r.Cle == cle);

        private static string Propre(string t) => Regex.Replace((t ?? "").Normalize(NormalizationForm.FormC).Replace("œ", "oe").Replace("Œ", "Oe").Replace('’', '\''), @"\s+", " ").TrimEnd(' ', '!', '.').Trim();
        /// <summary>Sans accents ni majuscules, à la même longueur : pour couper le vrai texte au même endroit.</summary>
        internal static string Plat(string t) => new string((t ?? "").Select(c => { foreach (var d in c.ToString().Normalize(NormalizationForm.FormD)) if (CharUnicodeInfo.GetUnicodeCategory(d) != UnicodeCategory.NonSpacingMark) return char.ToLowerInvariant(d); return c; }).ToArray());

        private static readonly Regex AutreMaison = new Regex(@"^ ?(?:de |d'|du |des )"), Petits = new Regex(@"(?:^|\s)(?:ma|mon|ta|ton|sa|son|notre|la|le|l')\s*$"), Bords = new Regex(@"^[\s,:()\-]+|[\s,:()\-]+$"),
            SAppelle = new Regex(@"^(?:c'est|s'appelle|qui s'appelle)\s+"), Majuscules = new Regex(@"^\p{Lu}[^\s]*(?: \p{Lu}[^\s]*)?$");
        private static string Bord(string t) => Bords.Replace(t, "");

        /// <summary>« Tata Julie » : une tante, Julie. « La maman de Léa » n'est pas maman.</summary>
        public static Nom Decouper(string nom)
        {
            var o = Propre(nom); var s = Plat(o); Role r = null; Match m = null;
            foreach (var x in Roles) { var q = x.Dit.Match(s); if (q.Success && (m == null || q.Index < m.Index || q.Index == m.Index && q.Length > m.Length)) { m = q; r = x; } }
            if (m == null || AutreMaison.IsMatch(s.Substring(m.Index + m.Length))) return new Nom { Reste = o, Net = true };
            string avant = o.Substring(0, m.Index), apres = Bord(o.Substring(m.Index + m.Length));
            var petit = Petits.Match(Plat(avant)); if (petit.Success) avant = avant.Substring(0, petit.Index);
            avant = Bord(avant); var sa = SAppelle.Match(Plat(apres)); if (sa.Success) apres = apres.Substring(sa.Length);
            var reste = apres.Length > 0 ? apres : avant;
            return new Nom { Role = r, Reste = reste, Net = avant.Length == 0 && (reste.Length == 0 || Majuscules.IsMatch(reste)) };
        }

        /// <summary>Le prénom d'une fiche ; les plus anciennes ne le notaient pas à part.</summary>
        public static string PrenomDe(Connu c)
        {
            if (c.Prenom != null) return c.Prenom;
            if (c.Cle == "papa" || c.Cle == "maman") return c.Sous ?? "";
            var d = Decouper(c.Titre); return d.Role != null && d.Role.Cle == c.Cle ? d.Reste : c.Titre ?? "";
        }
        private static bool Meme(string a, string b, bool exact)
        {
            a = Plat(Propre(a)); b = Plat(Propre(b)); if (a.Length == 0 || b.Length == 0) return false; if (a == b) return true; if (exact) return false;
            string[] x = a.Split(' '), y = b.Split(' '); return x[0] == y[0] && (x.Length == 1 || y.Length == 1);      // « Julie » et « Julie Martin »
        }
        private static readonly string[] Parents = { "papa", "maman", "mamie", "papi" };

        /// <summary>Qui, dans la liste, porte ce nom ? -1 : personne, ou on n'est pas sûr. <paramref name="net"/> : le nom seul, rien autour (une réponse, pas une phrase).</summary>
        public static int Trouver(string nom, IList<Connu> l, bool net = false)
        {
            int Seul(Func<int, bool> f) { var q = Enumerable.Range(0, l.Count).Where(f).Take(2).ToList(); return q.Count == 1 ? q[0] : -1; }
            var d = Decouper(nom); var n = Propre(nom); if (n.Length == 0 || net && !d.Net) return -1;
            int i = Seul(k => Meme(l[k].Titre, n, true) || Meme(l[k].Surnom, n, true)); if (i >= 0) return i;
            if (d.Role == null) return Seul(k => Meme(PrenomDe(l[k]), n, net));
            var c = d.Role.Cle;
            if (d.Reste.Length == 0) return Seul(k => l[k].Cle == c);
            i = Seul(k => l[k].Cle == c && (Meme(PrenomDe(l[k]), d.Reste, false) || Meme(l[k].Surnom, d.Reste, true))); if (i >= 0) return i;
            i = Seul(k => l[k].Cle == c); if (i >= 0 && PrenomDe(l[i]).Length == 0) return i;      // « Mamie Jeanne » et une fiche « Ma mamie », sans prénom
            return Seul(k => l[k].Cle != c && !Parents.Contains(c) && !Parents.Contains(l[k].Cle) && Meme(PrenomDe(l[k]), d.Reste, true));      // « Tonton Marc », et Marc est le parrain
        }

        /// <summary>Le texte, sans ces noms : « J'ai joué avec Tata Julie » devient « J'ai joué avec ma tante ». « Mamie » tout court ne nomme personne : il reste.</summary>
        public static string SansNoms(string texte, IEnumerable<KeyValuePair<string, string>> gens)
        {
            if (string.IsNullOrEmpty(texte)) return texte;
            foreach (var g in gens.Where(g => (g.Key ?? "").Trim().Length > 1).OrderByDescending(g => g.Key.Length))
            {
                var d = Decouper(g.Key); if (d.Role != null && d.Reste.Length == 0) continue;
                var r = RoleDe(g.Value) ?? d.Role; var qui = r == null ? "quelqu'un que je connais" : r.Poss + " " + r.Mot;
                texte = Regex.Replace(texte, @"(?<![\p{L}\p{N}-])" + Regex.Escape(g.Key.Trim()) + @"(?![\p{L}\p{N}-])", qui.Replace("$", "$$"), RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
            }
            return texte;
        }

        /// <summary>« Voici ma tante Julie. » : la phrase de quelqu'un dont on ne sait que le nom.</summary>
        public static string Phrase(Role r, string prenom)
        {
            var qui = "Voici " + r.Poss + " " + r.Mot;
            if (r.Cle == "papa" || r.Cle == "maman") return qui + "." + (prenom.Length > 0 ? (r.Cle == "maman" ? " Elle" : " Il") + " s'appelle " + prenom + "." : "");
            return prenom.Length == 0 ? qui + "." : r.Rub == "famille" || r.Cle == "copine" || r.Cle == "copain" || r.Cle == "nounou" ? qui + " " + prenom + "." : "Voici " + prenom + ", " + r.Poss + " " + r.Mot + ".";
        }
    }
}

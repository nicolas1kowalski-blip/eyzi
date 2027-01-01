using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Media;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// LA COULEUR D'UNE RÉPONSE : ce qui est positif sur du vert, ce qui est négatif sur du rouge, le reste ne change pas. « Oui » est
    /// vert, « Non » est rouge, partout (réponses à une question, appels, passeport), comme dans le tableau Parler. La même règle que la
    /// version web (site/web/js/ton.js) : les deux sont vérifiées avec les mêmes phrases (web-outils/tons-attendus.json).
    /// </summary>
    public static class Ton
    {
        private static Regex R(string r) => new Regex(r, RegexOptions.CultureInvariant | RegexOptions.Compiled);
        private static readonly Regex SaisPas = R(@"\bsais pas\b|\bpeut etre\b|\bca depend\b|\bpas encore\b|\bcomme ci\b|\bbof\b"),
            Oui = R(@"^(?:oui|ouais|d'accord|ok|bien sur|volontiers|avec plaisir|pas de probleme|pas de souci|pas mal)\b|^encore$"),
            Non = R(@"^(?:non|stop|arrete|arretez)\b"),
            Refus = R(@"\baime(?:s|nt)? (?:pas|plus)\b|\bpas envie\b|\b(?:veux|veut) (?:pas|plus)\b|\bva pas\b|\bpas bien\b|\bpas (?:tres|trop) bien\b|\bpas (?:bon|bonne|content|contente|maintenant)\b"),
            Nie = R(@"\bpas\b|\bjamais\b|\baucune?\b|\brien\b|\bnulle part\b|\b(?:n'\w+|ne \w+) plus\b"),
            Mal = R(@"\b(?:mal|maux|douleur|triste|tristesse|colere|fache|fachee|enerve|enervee|peur|fatigue|fatiguee|epuise|epuisee|malade|fievre|vomi|vomir|nausee|ennuie|ennuye|degoute|degoutee|beurk|deteste|nul|nulle|horrible|mauvais|mauvaise|stresse|stressee|inquiet|inquiete|angoisse|decu|decue|jaloux|jalouse|pleure|pleurer|cauchemar|arreter)\b|\bsens seule?\b|\btrop (?:de bruit|fort|chaud|froid|dur|long|vite)\b|\bca (?:gratte|pique|brule|serre)\b|\bmoins bien\b"),
            Bien = R(@"\b(?:content|contente|heureux|heureuse|joyeux|joyeuse|joie|super|genial|geniale|youpi|bravo|aime|adore|bien|mieux|drole|rigolo|rigolote|amuse|amusee|amusant|fier|fiere|calme|chouette|magnifique|envie|gagne)\b|\bca va\b|\ben forme\b|\bc'(?:est|etait) (?:trop |tres )?(?:bon|beau|belle)\b"),
            Franc = R(@"^(?:oui|non)\b"), Signes = R(@"[^a-z0-9'?]+"), Question = R(@" *\? *"), NullePart = R(@"\bnulle part\b");

        private static string Plat(string t)
        {
            var d = (t ?? "").ToLowerInvariant().Replace("œ", "oe").Normalize(NormalizationForm.FormD);
            var s = new string(d.Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray()).Replace('’', '\'').Replace('`', '\'');
            return Question.Replace(Signes.Replace(s, " "), " ?").Trim();
        }
        private static int Juger(string t)
        {
            if (t.Length == 0 || t.EndsWith("?")) return 0;                                        // « Ça va ? » est une question, pas une réponse
            if (Oui.IsMatch(t)) return 1; if (Non.IsMatch(t)) return -1;
            if (SaisPas.IsMatch(t)) return 0;
            if (Refus.IsMatch(t)) return -1;
            if (Nie.IsMatch(t)) return Mal.IsMatch(NullePart.Replace(t, "")) ? 1 : -1;              // « Je n'ai pas mal » : une bonne nouvelle
            return Mal.IsMatch(t) ? -1 : Bien.IsMatch(t) ? 1 : 0;
        }

        /// <summary>1 : positif, -1 : négatif, 0 : ni l'un ni l'autre. On juge ce qui est écrit sur la case (pas « J'aime la piscine » dit pour
        /// « La piscine » : à « Qu'est-ce que tu aimes ? », tout serait vert, et la couleur ne dirait plus rien).</summary>
        public static int De(string texte) => Juger(Plat(texte));

        private static Brush Gele(byte r, byte g, byte b) { var x = new SolidColorBrush(Color.FromRgb(r, g, b)); x.Freeze(); return x; }
        // « Oui » et « Non » tout court : les couleurs franches du tableau Parler ; les autres, plus douces.
        public static readonly Brush VertFranc = Gele(0x8F, 0xE0, 0x9B), RougeFranc = Gele(0xFF, 0xA3, 0xA3);
        private static readonly Brush Vert = Gele(0xCF, 0xF2, 0xC8), Rouge = Gele(0xFF, 0xC4, 0xC4);

        /// <summary>Le fond de la case, ou null s'il ne change pas.</summary>
        public static Brush Fond(string texte)
        {
            int t = De(texte); if (t == 0) return null;
            bool franc = Franc.IsMatch(Plat(texte)); return t > 0 ? franc ? VertFranc : Vert : franc ? RougeFranc : Rouge;
        }
    }
}

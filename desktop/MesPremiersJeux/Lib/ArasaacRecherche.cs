using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// LA RECHERCHE d'un pictogramme ARASAAC pour un texte français, sans rien d'autre (ni image, ni réseau) : de
    /// quoi la vérifier hors de l'application. Les règles, dans l'ordre :
    ///  1. la phrase entière telle quelle (« au revoir », « d'accord », « je ne veux pas »), puis sans ses articles ;
    ///  2. une phrase NÉGATIVE (« je sais pas », « je n'ai pas faim ») : le picto négatif s'il existe (« je ne sais
    ///     pas »), sinon le picto de la chose, BARRÉ de rouge comme dans les classeurs de communication. Jamais le
    ///     mot « pas » pris pour un pas de marche ;
    ///  3. les groupes de mots, du plus long au plus court, puis chaque mot, en sautant les petits mots de grammaire
    ///     (« est » n'est pas le point cardinal, « plus » n'est pas le signe +, « été » n'est pas la saison).
    /// </summary>
    public sealed class IndexPictos
    {
        public readonly Dictionary<string, List<int>> ParMot = new Dictionary<string, List<int>>(StringComparer.Ordinal);   // mot normalisé → ids, dans l'ordre de l'index
        public readonly Dictionary<string, int> ParTete = new Dictionary<string, int>(StringComparer.Ordinal);             // premier mot d'un libellé composé → id (« tartine » → « tartine à la tomate »)
        public readonly HashSet<int> Negatifs = new HashSet<int>();                                                          // les pictos qui disent déjà « non » ou « ne … pas »

        private static readonly Regex MotNegatif = new Regex(@"(^| )(pas|ne|jamais|non)( |$)|(^| )n'", RegexOptions.Compiled);

        public static IndexPictos Charger(string csv)
        {
            var ix = new IndexPictos();
            if (!File.Exists(csv)) return ix;
            bool first = true;
            foreach (var line in File.ReadLines(csv, Encoding.UTF8))
            {
                if (first) { first = false; continue; }
                var parts = line.Split(';');
                if (parts.Length < 3 || !int.TryParse(parts[0], out var id)) continue;
                foreach (var w in parts[2].Split('|'))
                {
                    var k = RecherchePicto.Norm(w); if (k.Length == 0) continue;
                    if (!ix.ParMot.TryGetValue(k, out var l)) ix.ParMot[k] = l = new List<int>();
                    if (!l.Contains(id)) l.Add(id);
                    if (MotNegatif.IsMatch(k)) ix.Negatifs.Add(id);
                    int sp = k.IndexOf(' ');
                    if (sp > 0) { var tete = k.Substring(0, sp); if (tete.Length >= 3 && !ix.ParTete.ContainsKey(tete)) ix.ParTete[tete] = id; }
                }
            }
            return ix;
        }
    }

    public static class RecherchePicto
    {
        /// <summary>Minuscules, sans accents, sans ponctuation.</summary>
        public static string Norm(string s)
        {
            if (string.IsNullOrWhiteSpace(s)) return "";
            var t = s.Normalize(NormalizationForm.FormD).ToLowerInvariant().Replace('’', '\'');
            var sb = new StringBuilder();
            foreach (var c in t) if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark) sb.Append(c);
            return Regex.Replace(Regex.Replace(sb.ToString(), @"[!?.,;:«»""]+", " "), @"\s+", " ").Trim();
        }

        // L'article (ou la tournure) en tête de phrase : « du jus », « à l'école », « d'eau », « je veux un câlin ».
        private static readonly Regex Article = new Regex(@"^(?:(?:le|la|les|un|une|des|du|de la|de|au|aux|a la|a|mon|ma|mes|ton|ta|tes|son|sa|ses|notre|votre|nos|vos|en|avec|chez|dans|sur|je veux|je voudrais|j'ai|c'est|il y a)\s+|(?:de |a )?l'|d')", RegexOptions.IgnoreCase | RegexOptions.Compiled);
        // L'élision collée à un mot au milieu d'une phrase : « à l'école » → « école ».
        private static readonly Regex Elision = new Regex(@"^(?:l'|d'|j'|n'|m'|t'|s'|c'|qu')(.+)$", RegexOptions.Compiled);

        /// <summary>Les petits mots de grammaire : seuls dans une phrase, ils ne donnent jamais le picto (leur homonyme est souvent tout autre chose).</summary>
        private static readonly HashSet<string> Vides = new HashSet<string>((
            "le la les un une des du de au aux avec chez dans sur " +
            "pas ne plus tres trop tout tous toute toutes est es suis sommes etes sont ete etais etait ai as avons avez ont avais avait " +
            "vais vas va allons allez vont veux veut voulons voulez peux peut pouvons dois doit faut fais fait faisons " +
            "que qui dont mais donc car ni si comme pour par vers entre cette ces cet ce ca cela ceci lui leur leurs elle elles ils nous vous " +
            "aussi alors puis meme deja en on il je tu me te se son sa ses mon ma mes ton ta tes notre votre nos vos " +
            "bon bonne bons bonnes point suite fois chose envie").Split(' '), StringComparer.Ordinal);

        /// <summary>Un mot que la banque n'a pas, dit autrement (le libellé qu'elle connaît).</summary>
        private static readonly Dictionary<string, string> Alias = new Dictionary<string, string>(StringComparer.Ordinal)
        {
            ["bain"] = "prendre un bain", ["soir"] = "nuit", ["cartable"] = "sac a dos", ["doudou"] = "peluche", ["bruit"] = "bruyant", ["sommeil"] = "dormir",
            ["paques"] = "oeuf de paques", ["feu d'artifice"] = "feux d'artifice", ["comptine"] = "chanson", ["emotion"] = "emotions", ["dispute"] = "embeter",
            ["smoothie"] = "milk-shake", ["ne pas savoir"] = "je ne sais pas", ["ne pas comprendre"] = "je ne comprends pas", ["rigolo"] = "drole", ["mieux"] = "bien",
        };

        /// <summary>Quand le premier picto de la banque pour ce mot n'est pas le bon sens (la glace à manger, pas le miroir ; « taper », pas un marteau).
        /// Choisis à l'œil, un par un (27/12/2026). La même liste que la version web (site/web/js/pictos.js).</summary>
        private static readonly Dictionary<string, int> Prefere = new Dictionary<string, int>(StringComparer.Ordinal)
        {
            ["rien"] = 29839, ["pas d'accord"] = 37182, ["plus"] = 5508, ["bon"] = 32340, ["avocat"] = 8009, ["glace"] = 35209, ["poulet"] = 4952, ["un peu"] = 5546, ["coeur"] = 8020, ["crepe"] = 38311,
            ["fini"] = 28429, ["c'est fini"] = 28429, ["jambon"] = 2963, ["riz"] = 39387, ["calin"] = 4550, ["gros calin"] = 4550, ["dessiner"] = 8088, ["peindre"] = 5574, ["peinture"] = 35793,
            ["tablette"] = 28099, ["jardin"] = 30608, ["froid"] = 35557, ["avoir froid"] = 35557, ["trop froid"] = 26865, ["chaud"] = 2300, ["avoir chaud"] = 2300, ["verre"] = 2610, ["lego"] = 8508,
            ["legos"] = 8508, ["briques"] = 8508, ["brique"] = 8508, ["cubes"] = 4930, ["jeu de construction"] = 4935, ["construire"] = 4935, ["construction"] = 4935, ["serre"] = 4643,
            ["se changer"] = 2781, ["ballon de baudruche"] = 2408, ["marche"] = 37527, ["vacances"] = 39446, ["triangle"] = 4763, ["dessin anime"] = 8089, ["dessins animes"] = 8089,
            ["regarder un dessin anime"] = 8089, ["tomber"] = 29674, ["tombe"] = 29674, ["tombee"] = 29674, ["avoir peur"] = 10261, ["trop long"] = 8109, ["longtemps"] = 8109, ["baskets"] = 36680,
            ["lire"] = 28643, ["lecture"] = 28643, ["serviette"] = 2593, ["salle de bain"] = 33954, ["salle de bains"] = 33954, ["classe"] = 33078, ["toute la classe"] = 33078, ["ensemble"] = 39801,
            ["histoire"] = 8346, ["appeler"] = 38375, ["telephoner"] = 38375, ["jaloux"] = 36911, ["brioche"] = 38491, ["carte"] = 7215, ["pousser"] = 15375, ["poussee"] = 15375, ["pousse"] = 15375,
            ["taper"] = 34496, ["frapper"] = 34496, ["tape"] = 34496, ["dispute"] = 4634, ["se disputer"] = 4634, ["casser"] = 4736, ["casse"] = 4736, ["perdu"] = 6175, ["perdre"] = 6175,
            ["casque"] = 36357, ["se laver"] = 2371, ["laver"] = 8975, ["partager"] = 26377, ["graines"] = 3371, ["grains"] = 3371, ["caresser"] = 35471, ["foin"] = 6163, ["paille"] = 6164,
            ["jardiner"] = 2816, ["arroser"] = 2816, ["secret"] = 9037, ["rigolo"] = 30393, ["drole"] = 30393, ["amusant"] = 30393, ["rire"] = 30393, ["mauvais"] = 5504, ["copain"] = 8487,
            ["copine"] = 8486, ["copains"] = 6975, ["copines"] = 6975, ["amis"] = 6975, ["dehors"] = 2806, ["confiture"] = 36988, ["pipi"] = 2430, ["faire pipi"] = 2430, ["bravo"] = 4563,
            ["bientot"] = 32749, ["dommage"] = 2606, ["petite soeur"] = 2422, ["grande soeur"] = 2422, ["petit frere"] = 2423, ["grand frere"] = 2423, ["nounou"] = 2476, ["tonton"] = 30255,
            ["tata"] = 30271, ["film"] = 34319, ["bleu"] = 4869, ["bobo"] = 8331, ["mal"] = 30620, ["avoir mal"] = 30620, ["a pied"] = 2432, ["ca va"] = 5397, ["ca va aller"] = 5397,
            ["ca va mieux"] = 5397, ["cœur"] = 8020, ["petite sœur"] = 2422, ["grande sœur"] = 2422, ["balle"] = 3241, ["figurine"] = 9813, ["figurines"] = 9813, ["energie"] = 39090,
            ["plein d'energie"] = 39090, ["en forme"] = 39090, ["tartine"] = 2494, ["lunettes de bain"] = 3105, ["lunettes de piscine"] = 3105, ["lunettes de natation"] = 3105, ["bassin"] = 3142,
            ["petit bassin"] = 3142, ["grand bassin"] = 3142, ["mains sur les oreilles"] = 39871, ["se boucher les oreilles"] = 39871, ["boucher les oreilles"] = 39871, ["trop de bruit"] = 36165,
            ["bruit"] = 36165, ["trop fort"] = 36165, ["brassards"] = 15455,
        };

        /// <summary>Des phrases toutes faites qui n'ont pas de picto juste : mieux vaut l'emoji ou l'image de la tuile qu'un picto à côté.</summary>
        private static readonly HashSet<string> Sans = new HashSet<string>(StringComparer.Ordinal) { "de rien", "pas ca", "pas du tout", "tout de suite", "nulle part" };

        /// <summary>Le parler de tous les jours (« je sais pas », « j'en veux plus ») → le libellé négatif de la banque.</summary>
        private static readonly KeyValuePair<Regex, string>[] Negations =
        {
            N(@"\b(sais|sait) (pas|plus)\b", "je ne sais pas"),
            N(@"\b(veux|veut) (pas|plus)\b", "je ne veux pas"),
            N(@"\b(aime|aimes) (pas|plus)\b", "je n'aime pas"),
            N(@"\b(comprends|comprend) (pas|plus)\b|\bpas compris\b", "je ne comprends pas"),
            N(@"\bpas d'accord\b", "je ne suis pas d'accord"),
            N(@"\b(vais|va|sens) pas\b|\bpas bien\b|\bpas en forme\b", "je ne me sens pas bien"),
            N(@"\bpas bon\b", "pas bon"),
            N(@"\b(touche|touchez|toucher) pas\b", "ne pas toucher"),
        };
        private static KeyValuePair<Regex, string> N(string rx, string cle) => new KeyValuePair<Regex, string>(new Regex(rx, RegexOptions.Compiled), cle);

        // « un pas », « des pas », « trace de pas » : là, c'est bien le pas de marche.
        private static readonly HashSet<string> AvantLePas = new HashSet<string>("un le des les ce ces mes tes ses premier premiers grand grands petit petits faux quelques deux trois quatre de".Split(' '), StringComparer.Ordinal);

        private static bool Vide(string w) => w.Length < 3 || Vides.Contains(w);
        /// <summary>Les mots d'appoint : ils ne donnent l'image que s'il n'y a rien d'autre (« Je veux encore jouer » : jouer, pas « encore »).</summary>
        private static readonly HashSet<string> Appoint = new HashSet<string>(("encore bien aller faire avoir etre mettre prendre vouloir pouvoir petit petite grand grande vrai vraie autre dit dire regarde veux " +
            "pris prend prends mis met mets fait trop peu seulement juste").Split(' '), StringComparer.Ordinal);
        /// <summary>Des réponses toutes faites : leur image ne dépend pas de la question (« Rien » n'est pas une assiette de pâtes).</summary>
        private static readonly HashSet<string> ToutesFaites = new HashSet<string>(StringComparer.Ordinal) { "rien", "les deux", "tous les deux", "je ne sais pas", "je sais pas", "personne", "tout", "aucun", "aucune", "un peu",
            "beaucoup", "plus tard", "pas maintenant", "peut-etre", "oui", "non", "nulle part", "d'accord" };

        private static bool Negatif(string[] mots, out bool ne)
        {
            ne = false;
            foreach (var m in mots) if (m == "ne" || m.StartsWith("n'", StringComparison.Ordinal)) { ne = true; break; }
            for (int i = 0; i < mots.Length; i++)
            {
                if (mots[i] == "pas" && (i == 0 || !AvantLePas.Contains(mots[i - 1]))) return true;
                if (ne && (mots[i] == "plus" || mots[i] == "jamais" || mots[i] == "rien")) return true;
            }
            return false;
        }

        /// <summary>La phrase dit « non » ou « ne … pas » (« je n'ai pas faim », « pas maintenant »), et pas « un pas ».</summary>
        public static bool EstNegatif(string texte)
        {
            var t = Norm(texte);
            return t.Length > 0 && Negatif(t.Split(' '), out _);
        }

        private static int Exact(IndexPictos ix, string k)
        {
            int id = Direct(ix, k);
            if (id != 0) return id;
            if (k.Length > 1 && (k.EndsWith("s", StringComparison.Ordinal) || k.EndsWith("x", StringComparison.Ordinal) || k.EndsWith("e", StringComparison.Ordinal)))   // pommes → pomme, gâteaux → gâteau, fatiguée → fatigué
            {
                id = Direct(ix, k.Substring(0, k.Length - 1));
                if (id != 0) return id;
            }
            if (k.IndexOf(' ') < 0 && ix.ParTete.TryGetValue(k, out var t)) return t;      // tartine → tartine à la tomate
            return 0;
        }

        private static int Direct(IndexPictos ix, string k)
        {
            if (Prefere.TryGetValue(k, out var p)) return p;
            if (ix.ParMot.TryGetValue(k, out var l) && l.Count > 0) return l[0];
            if (Alias.TryGetValue(k, out var a) && ix.ParMot.TryGetValue(a, out l) && l.Count > 0) return l[0];
            return 0;
        }

        /// <summary>L'id du picto pour un texte français, ou 0. <paramref name="barre"/> : le picto montre la chose, et la phrase la nie : il faut le barrer.</summary>
        public static int Find(IndexPictos ix, string texte, out bool barre)
        {
            barre = false;
            var t = Norm(texte);
            if (t.Length == 0 || ix == null || ix.ParMot.Count == 0 || Sans.Contains(t)) return 0;

            // 1) la phrase entière, puis sans ses articles de tête, un par un
            int id = Exact(ix, t);
            if (id != 0) return id;
            for (int i = 0; i < 3; i++)
            {
                var m = Article.Match(t);
                if (!m.Success) break;
                var t2 = t.Substring(m.Length).Trim();
                if (t2.Length == 0) break;
                t = t2;
                if ((id = Exact(ix, t)) != 0) return id;
            }
            var mots = t.Split(' ').Where(x => x.Length > 0).ToArray();

            // 2) la négation
            if (Negatif(mots, out bool ne))
            {
                foreach (var kv in Negations)
                    if (kv.Key.IsMatch(t) && (id = Exact(ix, kv.Value)) != 0) return id;
                // un groupe de mots négatif que la banque connaît (« je n'aime pas ça du tout » → « je n'aime pas ça »)
                for (int n = Math.Min(4, mots.Length); n >= 2; n--)
                    for (int s = 0; s + n <= mots.Length; s++)
                    {
                        if (Array.IndexOf(mots, "pas", s, n) < 0) continue;
                        var g = string.Join(" ", mots, s, n);
                        if (ix.ParMot.ContainsKey(g)) return Exact(ix, g);
                    }
                // sinon : le picto de la chose, barré
                mots = mots.Where(x => x != "ne" && x != "pas" && x != "jamais" && !(ne && x == "plus"))
                           .Select(x => x.StartsWith("n'", StringComparison.Ordinal) ? x.Substring(2) : x).Where(x => x.Length > 0).ToArray();
                if (mots.Length == 0 || mots.All(Vide)) return 0;
                barre = true;
                if ((id = Exact(ix, string.Join(" ", mots))) != 0) return id;
            }

            // 3) les groupes de mots, du plus long au plus court, puis chaque mot (sauf les petits mots de grammaire)
            // deux passages : les mots qui portent l'image d'abord, les mots d'appoint ensuite
            for (int passage = 0; passage < 2; passage++)
            for (int n = Math.Min(3, mots.Length); n >= 1; n--)
                for (int s = 0; s + n <= mots.Length; s++)
                {
                    string g;
                    if (n == 1)
                    {
                        g = mots[s];
                        var e = Elision.Match(g);
                        if (e.Success) g = e.Groups[1].Value;
                        if (Vide(g) || (passage == 0 && Appoint.Contains(g))) continue;
                    }
                    else
                    {
                        bool plein = false;
                        for (int i = s; i < s + n; i++) if (!Vide(mots[i])) { plein = true; break; }
                        if (!plein) continue;
                        g = string.Join(" ", mots, s, n);
                        if (passage == 0 && g == "un peu") continue; // « un peu froide » : le froid
                    }
                    if ((id = Exact(ix, g)) != 0) return id;
                }
            // « Où est » : « où » fait deux lettres, mais c'est lui le mot
            if ((texte ?? "").ToLowerInvariant().Contains("où") && (id = Exact(ix, "ou")) != 0) return id;
            barre = false;
            return 0;
        }

        /// <summary>
        /// Le picto d'une réponse courte dans le contexte de la question : « Nature » après « quel yaourt tu veux ? »
        /// → « yaourt nature » avant « nature ». On essaie les noms de la question (ceux qui sont dans l'index) composés
        /// avec la réponse, dans les deux ordres et avec « au / à la / aux / de ».
        /// </summary>
        public static int FindEnContexte(IndexPictos ix, string texte, string question, out bool barre)
        {
            barre = false;
            var rep = Norm(texte);
            for (int i = 0; i < 3; i++) { var m = Article.Match(rep); if (!m.Success) break; rep = rep.Substring(m.Length).Trim(); }
            if (rep.Length == 0 || string.IsNullOrWhiteSpace(question) || ix == null || EstNegatif(texte)) return Find(ix, texte, out barre);
            var noms = Norm(question).Split(' ').Where(w => w.Length >= 4 && ix.ParMot.ContainsKey(w) && !Vide(w)).Distinct().ToList();
            foreach (var n in noms)
            {
                if (n == rep) continue;
                if (Neutres.Contains(rep)) { if (Generiques.Contains(n)) continue; int seul = Exact(ix, n); if (seul != 0) return seul; }
                foreach (var cand in new[] { n + " " + rep, n + " au " + rep, n + " a la " + rep, n + " a l'" + rep, n + " aux " + rep, n + " de " + rep, n + " d'" + rep, rep + " " + n, rep + " de " + n })
                    if (ix.ParMot.TryGetValue(cand, out var l) && l.Count > 0) return l[0];
            }
            return Find(ix, texte, out barre);
        }

        // « nature », pour un yaourt, veut dire « sans rien » : le pot tout seul, pas un paysage.
        private static readonly HashSet<string> Neutres = new HashSet<string>("nature naturel normal normale simple classique ordinaire".Split(' '));
        private static readonly HashSet<string> Generiques = new HashSet<string>("parfum parfums gout gouts couleur couleurs sorte sortes genre genres type marque prefere preferes preferer aimes voudrais mange manger quel quelle quels quelles lequel laquelle comment combien quand pourquoi".Split(' '));
        private static readonly Regex Liens = new Regex("(?: au| aux| a la| a| de la| de| du| des| en| avec| d'| l')+$", RegexOptions.Compiled);
        private static string SansArticle(string s)
        {
            var t = Norm(s);
            for (int i = 0; i < 3; i++) { var m = Article.Match(t); if (!m.Success) break; var u = t.Substring(m.Length).Trim(); if (u.Length == 0) break; t = u; }
            return t;
        }

        private static readonly Regex Basket = new Regex("(^| )basket( |$)", RegexOptions.Compiled);
        private static readonly Regex Couleurs = new Regex(" (rouge|bleu|bleue|jaune|vert|verte|orange|violet|violette|rose|noir|noire|blanc|blanche|marron|gris|grise)s?$", RegexOptions.Compiled);

        /// <summary>
        /// L'image d'UNE CASE parmi d'autres : deux cases d'une même grille ne doivent pas porter la même image, sinon
        /// l'enfant ne peut pas choisir. La banque n'a qu'un seul « yaourt » : pour « Vanille » (mot : « yaourt vanille »),
        /// on dessine la vanille, avec le petit pot dans le coin. <paramref name="pris"/> : ce que montrent déjà les cases
        /// de cette grille. Mêmes règles que trouverCase dans site/web/js/pictos.js : les changer ensemble.
        /// </summary>
        public static int FindCase(IndexPictos ix, string texte, string mot, string emoji, string question, Dictionary<string, KeyValuePair<string[], string>> pris, out bool barre, out int coin)
        {
            coin = 0; barre = false;
            if (ix == null) return 0;
            if (ToutesFaites.Contains(Norm(texte)) || Appoint.Contains(Norm(mot)) || Norm(mot) == "un peu") mot = texte;
            // les baskets qu'on met aux pieds, pas le basket qu'on joue
            if (Basket.IsMatch(Norm(mot)) && !Regex.IsMatch(Norm(texte), "(^| )(au|le|du|un) basket( |$)")) mot = Basket.Replace(Norm(mot), "$1baskets$2", 1);
            string rep = SansArticle(texte), m = SansArticle(mot);
            // une expression vérifiée passe avant le mot donné par l'IA (« Mes baskets », mot : « basket »)
            int id = Prefere.TryGetValue(rep, out var sur) && !(m.Length > rep.Length && m.Contains(rep)) ? sur : string.IsNullOrWhiteSpace(mot) ? FindEnContexte(ix, texte, question, out barre) : Find(ix, mot, out barre);
            if (id != 0 && !barre && rep.Length > 0 && m.Length > rep.Length && Exact(ix, m) == 0 && m.EndsWith(rep, StringComparison.Ordinal) && (m[m.Length - rep.Length - 1] == ' ' || m[m.Length - rep.Length - 1] == '\''))
            {
                int tete = Find(ix, Liens.Replace(m.Substring(0, m.Length - rep.Length).Trim(), ""), out _); if (tete == 0) tete = id;
                int propre = Neutres.Contains(rep) ? 0 : Find(ix, rep, out _);
                if (propre != 0 && propre != tete) { id = propre; coin = tete; } else id = tete;
            }
            // « Le pull rouge » : le pull, avec sa couleur dans le coin (la banque n'a qu'un pull, vert)
            var entier = m.Length > 0 ? m : rep; var teinte = Couleurs.Match(entier);
            if (id != 0 && coin == 0 && !barre && sur == 0 && teinte.Success && Exact(ix, entier) == 0)
            {
                int chose = Find(ix, entier.Substring(0, teinte.Index), out _), ton = Find(ix, teinte.Groups[1].Value, out _);
                if (chose != 0 && ton != 0 && chose != ton) { id = chose; coin = ton; }
            }
            // « Je n'ai pas faim » dessiné par « faim » : barré, sinon l'image dirait le contraire de la phrase
            if (id != 0 && coin == 0 && !barre && m.Length > 0 && m != "rien" && !ix.Negatifs.Contains(id) && EstNegatif(texte) && MotDansPhrase(mot, texte)) barre = true;
            if (pris == null || id == 0) return id;
            var mots = (m.Length > 0 ? m : rep).Split(' ');
            string Cle(int c, bool b) => id + "/" + c + "/" + b;
            if (pris.TryGetValue(Cle(coin, barre), out var deja))
            {   // la même image est déjà là : on ajoute dans le coin ce qui fait la différence, sinon l'emoji de cette case
                var diff = string.Join(" ", mots.Where(w => !deja.Key.Contains(w)));
                int d = diff.Length > 0 && !Neutres.Contains(diff) ? Find(ix, diff, out _) : 0;
                if (coin == 0 && d != 0 && d != id) coin = d;
                else if (!string.IsNullOrWhiteSpace(emoji) && emoji.Trim() != deja.Value) { barre = false; return 0; }
            }
            var cle = Cle(coin, barre);
            if (!pris.ContainsKey(cle)) pris[cle] = new KeyValuePair<string[], string>(mots, (emoji ?? "").Trim());
            return id;
        }

        /// <summary>Le mot dessiné (« faim ») est-il dit tel quel dans la phrase (« je n'ai pas faim ») ? Alors c'est bien lui que la phrase nie.</summary>
        public static bool MotDansPhrase(string mot, string phrase)
        {
            var m = Norm(mot); var p = " " + Norm(phrase).Replace("'", " ") + " ";
            if (m.Length < 3) return false;
            m = m.Replace("'", " ");
            var tige = Regex.IsMatch(m, "[ei]r$") ? m.Substring(0, m.Length - 1) : m; // « Elle m'a pas écouté », mot : « écouter »
            return new[] { m, tige }.Any(x => p.Contains(" " + x + " ") || p.Contains(" " + x + "s ") || p.Contains(" " + x + "e ") || p.Contains(" " + x + "es "));
        }
    }
}

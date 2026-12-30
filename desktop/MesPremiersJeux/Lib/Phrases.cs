using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// CE QUE L'ENFANT DIT, EN PHRASE ENTIÈRE : la case montre deux mots (« Du fromage »), la voix dit une phrase
    /// (« Je veux du fromage. »). L'adulte dit « tu », l'enfant répond « je ». Au moindre doute, rien n'est transformé.
    /// Les mêmes règles que la version web (site/web/js/devine.js) : les changer ensemble.
    /// </summary>
    public static class Phrases
    {
        private const RegexOptions I = RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;
        private const string L = @"\p{L}\p{N}_";

        private static readonly Regex RxAnglais = new Regex(@"(^|(?<=[ ']))(what|where|who|when|why|how|which|do|does|did|you|your|want|would|like|are|is|the|to|some|have|or)(?=[ ']|$)");
        /// <summary>Deux petits mots anglais au moins : « What do you want to drink? ».</summary>
        public static bool EnAnglais(string nue) => RxAnglais.Matches(nue ?? "").Count >= 2;

        // « tu » → « je » : les verbes que l'on dit à un enfant (les autres ne sont pas transformés, plutôt que mal transformés)
        private static readonly Dictionary<string, string> Verbes = ("veux:veux voudrais:voudrais as:ai es:suis vas:vais fais:fais peux:peux aimes:aime aimerais:aimerais préfères:préfère sais:sais dois:dois viens:viens sens:sens " +
            "penses:pense prends:prends choisis:choisis manges:mange bois:bois joues:joue regardes:regarde dis:dis vois:vois cherches:cherche attends:attends écoutes:écoute dors:dors restes:reste " +
            "mets:mets pars:pars pleures:pleure lis:lis finis:finis gardes:garde ennuies:ennuie amuses:amuse rappelles:rappelle souviens:souviens appelles:appelle connais:connais reconnais:reconnais entends:entends " +
            "comprends:comprends dessines:dessine danses:danse chantes:chante rentres:rentre sors:sors étais:étais avais:avais voulais:voulais").Split(' ').Select(x => x.Split(':')).ToDictionary(x => x[0], x => x[1]);
        private static readonly Dictionary<string, string> Echange = new Dictionary<string, string> { ["ton"] = "mon", ["ta"] = "ma", ["tes"] = "mes", ["toi"] = "moi", ["mon"] = "ton", ["ma"] = "ta", ["mes"] = "tes", ["moi"] = "toi", ["te"] = "me" };
        private static readonly Regex RxEchange = new Regex("(?<![" + L + "'-])(ton|ta|tes|toi|mon|ma|mes|moi|te)(?![" + L + "'-])", I), RxQueTu = new Regex("(?<![" + L + "])que tu ", I);

        /// <summary>Ce qui suit le verbe : « avec moi » (l'adulte) devient « avec toi » (l'enfant), « ton doudou » devient « mon doudou ».</summary>
        public static string Retourne(string s) => RxQueTu.Replace(RxEchange.Replace(s ?? "", m => Echange[m.Value.ToLowerInvariant()]), "que je ");
        private static bool Voyelle(string s) => Regex.IsMatch(s ?? "", "^[aeiouyhâàéèêëîïôöûü]", I);

        private sealed class Morceaux { public bool Non, Moi; public string Cl = "", Verbe = "", Reste = ""; }
        private static readonly Regex RxInverse = new Regex("^(ne |n')?(te |t'|y |en |l'|le |la |les )?([" + L + "]+)[- ]tu(?![" + L + @"])\s*(.*)$", I);
        private static readonly Regex RxDirect = new Regex("^tu (ne |n')?(te |t')?((?:y |en |l'|le |la |les )*)([" + L + "]+)(?: (.*))?$", I);

        private static Morceaux Decoupe(string s)
        {
            var t = Regex.Replace((s ?? "").Trim(), "^est[- ]ce (que |qu')", "", I);
            var inv = RxInverse.Match(t);
            if (inv.Success && Verbes.ContainsKey(inv.Groups[3].Value.ToLowerInvariant()))
                t = ("tu " + inv.Groups[1].Value + inv.Groups[2].Value + inv.Groups[3].Value + " " + inv.Groups[4].Value).Trim();
            t = Regex.Replace(t, "^t'(?=(as|es|aimes|aimerais|étais|avais|attends|entends|écoutes) )", "tu ", I);
            var m = RxDirect.Match(t);
            if (!m.Success || !Verbes.TryGetValue(m.Groups[4].Value.ToLowerInvariant(), out var verbe)) return null;
            return new Morceaux { Non = m.Groups[1].Length > 0, Moi = m.Groups[2].Length > 0, Cl = m.Groups[3].Value, Verbe = verbe, Reste = Retourne(m.Groups[5].Value) };
        }
        private static string Assemble(Morceaux d, string reste, string non = "")
        {
            var suite = d.Cl + d.Verbe;
            var av = d.Moi ? (Voyelle(suite) ? "m'" : "me ") + suite : suite;
            var tete = non.Length > 0 ? (Voyelle(av) ? "je n'" : "je ne ") + av + " " + non : (Voyelle(av) ? "j'" : "je ") + av;
            return Regex.Replace(tete + (reste.Length > 0 ? " " + reste : ""), @"\s+", " ").Trim();
        }

        /// <summary>Une phrase dite à l'enfant, redite par lui : « tu veux encore jouer » → « je veux encore jouer ». Inchangée si on n'est pas sûr.</summary>
        public static string EnJe(string s)
        {
            var d = Decoupe(s);
            return d != null && !d.Non ? Assemble(d, d.Reste) : s;
        }

        /// <summary>Après « ne … pas » : « du jus » → « de jus », « un ami » → « d'ami », « mangé des pâtes » → « mangé de pâtes ».</summary>
        private static string SansPartitif(string r)
        {
            const string tete = @"^(encore |[\p{L}]+(?:é|i|u|is|it) )?";
            r = Regex.Replace(r, tete + "(du|de la|des|un|une) (?=[aeiouyhâéèêîôû])", "$1d'", I);
            r = Regex.Replace(r, tete + "(du|de la|des|un|une) ", "$1de ", I);
            return Regex.Replace(r, tete + "de l'", "$1d'", I);
        }

        private static readonly Regex RxCa = new Regex("^ça (te |t')?([" + L + "]+)(?: (.+))?$", I);

        /// <summary>« Tu veux du jus ? » → « Oui, je veux du jus. » et « Non, je ne veux pas de jus. ». Faux si on ne sait pas.</summary>
        public static bool OuiNon(string q, out string oui, out string non)
        {
            oui = non = null;
            var nue = Regex.Replace(Regex.Replace(Suggest.QuestionNue(q), @"\s*\?$", ""), "^est[- ]ce (que |qu')", "");
            // « Il y a eu un gros orage cette nuit, tu l'as entendu ? » : la question est à la fin
            var bout = Regex.Match(nue, "^[^,]+, (?=(tu |t'|c'est |ça ))([^,]+)$");
            if (bout.Success) nue = bout.Groups[2].Value;
            if (Suggest.TypeDe(q) != "fermee" || EnAnglais(nue) || nue.Split(' ').Length > 9 || Regex.IsMatch(nue, @"[,;:]|(?<![\p{L}])(si|quand|parce|qui|où|que)(?![\p{L}])")) return false;
            string o, n;
            var m = Regex.Match(nue, "^c'(est|était) (.+)$");
            if (m.Success) { o = "c'" + m.Groups[1].Value + " " + Retourne(m.Groups[2].Value); n = "ce n'" + m.Groups[1].Value + " pas " + Retourne(m.Groups[2].Value); }
            else if ((m = RxCa.Match(nue)).Success)
            {
                var v = m.Groups[2].Value;
                var me = m.Groups[1].Length > 0 ? (Voyelle(v) ? "m'" : "me ") : "";
                var r = m.Groups[3].Length > 0 ? " " + Retourne(m.Groups[3].Value) : "";
                o = "ça " + me + v + r; n = "ça " + (me.Length > 0 || !Voyelle(v) ? "ne " : "n'") + me + v + " pas" + r;
            }
            else if ((m = Regex.Match(nue, "^on (?!s'|se )(.+)$")).Success) { o = "on " + Retourne(m.Groups[1].Value); n = "je ne veux pas"; }
            // « La musique est trop forte pour toi ? », « Il y a trop de bruit ? »
            else if ((m = Regex.Match(nue, "^((?:(?:le|la|les|ton|ta|tes|mon|ma|mes) |l')[^,]+?) (est|sont|était|étaient) (.+)$")).Success)
            {
                string s = Retourne(m.Groups[1].Value), v = m.Groups[2].Value, r = Retourne(m.Groups[3].Value);
                o = s + " " + v + " " + r; n = s + " " + (Voyelle(v) ? "n'" : "ne ") + v + " pas " + r;
            }
            else if ((m = Regex.Match(nue, "^il y (a|avait) (.+)$")).Success)
            {
                var r = Retourne(m.Groups[2].Value);
                o = "il y " + m.Groups[1].Value + " " + r; n = "il n'y " + m.Groups[1].Value + " pas " + SansPartitif(r);
            }
            else
            {
                var d = Decoupe(nue);
                if (d == null || d.Non) return false;
                o = Assemble(d, d.Reste);
                var r = d.Reste; var mot = "pas";
                if (Regex.IsMatch(r, "^(encore|toujours)( |$)")) { mot = "plus"; r = Regex.Replace(r, "^(encore|toujours) ?", ""); }
                else if (r.StartsWith("déjà ", StringComparison.Ordinal)) { mot = "pas encore"; r = r.Substring(5); }
                if (Regex.IsMatch(d.Verbe, "^(veux|voudrais|ai|prends|mange|bois|vois)$")) r = SansPartitif(r);
                n = Assemble(d, r, mot);
            }
            oui = "Oui, " + o + "."; non = "Non, " + n + ".";
            return true;
        }

        private static readonly Regex RxPhrase = new Regex("^(je |j'|tu |t'|on |c'est|ça |il |elle |moi|et |pourquoi|où |qui |quand|regarde(?!r)|arrête(?!r)|aide(?!r)|merci|encore|oui|non|d'accord|attends|maintenant|vite|bonjour|au revoir|bravo|super)", I);
        private static readonly Regex RxArticle = new Regex("^(un |une |des |du |de la |de l'|le |la |les |l'|mon |ma |mes )", I);

        /// <summary>La phrase dite à voix haute quand l'enfant choisit une case. « dit » : celle que l'IA a écrite, si elle l'a fait.</summary>
        public static string Dite(string texte, string dit, string question, bool garcon)
        {
            return Accorder(DiteBrute((texte ?? "").Trim(), (dit ?? "").Trim(), question), garcon);
        }
        private static string DiteBrute(string t, string dit, string question)
        {
            if (!string.IsNullOrWhiteSpace(question) && Regex.IsMatch(t, "^(oui|non)$", I))
            {
                if (OuiNon(question, out var o, out var n)) return t.ToLowerInvariant() == "oui" ? o : n;
                if (dit.Length == 0) return t + " !";
            }
            if (dit.Length > 0) return Francais.Redresser(dit);
            if (t.Length == 0 || RxPhrase.IsMatch(t) || Regex.IsMatch(t, "[?!]$")) return Francais.Redresser(t);
            var q = (question ?? "").Replace('’', '\'').ToLowerInvariant();
            var bas = char.ToLowerInvariant(t[0]) + t.Substring(1);
            if (Regex.IsMatch(q, @"(^|[^\p{L}])(mal|bobo)([^\p{L}]|$)"))
            {
                var m = Regex.Match(bas, "^(le |la |les |l')(.+)$");
                if (m.Success) { var a = m.Groups[1].Value; return "J'ai mal " + (a == "le " ? "au " : a == "la " ? "à la " : a == "les " ? "aux " : "à l'") + m.Groups[2].Value; }
            }
            if (Regex.IsMatch(q, "(^| )c'est ") && q.Contains(" ou ") && RxArticle.IsMatch(t)) return "C'est " + bas;
            var juste = Francais.Repondre(t, question);      // « Tu as mangé quoi ? » : « J'ai mangé des pâtes », pas « Je veux »
            if (juste.Length > 0) return juste;
            if (Regex.IsMatch(q + " ", "(^| )(va|vas|aller) ") && Regex.IsMatch(t, "^(au|aux|à|chez|dans|en) ", I)) return "Je veux aller " + bas;
            if (Regex.IsMatch(q, "veux|voudrais|préfère|aimerais|envie|mang|boire|bois|goûter|gouter|faire|jouer") && (RxArticle.IsMatch(t) || Regex.IsMatch(t, @"^[\p{L}-]+(er|ir|re)$", I))) return "Je veux " + bas;
            return t;
        }

        private const string Avant = @"(?: (?:très|trop|un peu|si|bien|pas|encore|plus|tellement))* )";
        private static readonly Regex RxFille = new Regex(@"((?:^|[^\p{L}])(?:je suis|j'étais|je serai)" + Avant + @"(content|fatigué|fâché|tombé|allé|allongé|rentré|resté|seul|prêt|inquiet|heureux|excité|énervé|déçu|perdu|surpris|assis|blessé|embêté|mouillé|réveillé)(?![\p{L}])", I);
        private static readonly Regex RxGarcon = new Regex(@"((?:^|[^\p{L}])(?:suis|serai|étais)(?: (?:très|trop|un peu|déjà|bien|pas|encore|plus|toute|tellement))* \p{L}+é)e(?![\p{L}])", I);
        private static readonly Regex RxGarcon2 = new Regex(@"((?:^|[^\p{L}])suis(?: (?:très|trop|un peu|bien|pas|plus|tellement))* )(heureuse|curieuse|jalouse|malheureuse)(?![\p{L}])", I);
        private static readonly Regex RxGarcon3 = new Regex(@"(suis (?:déjà |bien )?)(sortie|partie|venue)(?![\p{L}])", I);
        private static readonly KeyValuePair<string, string>[] Masculin = "contente:content Contente:Content fatiguée:fatigué Fatiguée:Fatigué fière:fier mouillée:mouillé embêtée:embêté prête:prêt surprise:surpris"
            .Split(' ').Select(x => x.Split(':')).Select(x => new KeyValuePair<string, string>(x[0], x[1])).ToArray();

        /// <summary>L'accord : « je suis contente » pour une fille, « je suis content » pour un garçon. L'IA oublie parfois.</summary>
        public static string Accorder(string texte, bool garcon)
        {
            if (string.IsNullOrEmpty(texte)) return texte;
            if (!garcon) return RxFille.Replace(texte, m => { var v = m.Groups[2].Value; return m.Groups[1].Value + (v == "inquiet" ? "inquiète" : v == "heureux" ? "heureuse" : v + "e"); });
            var t = RxGarcon2.Replace(RxGarcon.Replace(texte, "$1"), m => m.Groups[1].Value + Regex.Replace(m.Groups[2].Value, "se$", "x")).Replace("toute seule", "tout seul");
            t = RxGarcon3.Replace(t, m => m.Groups[1].Value + m.Groups[2].Value.Substring(0, m.Groups[2].Length - 1));
            foreach (var x in Masculin)
                t = Regex.Replace(t, (x.Key == "surprise" ? "(?<=[Jj]e suis )" : @"(?<![\p{L}])") + x.Key + @"(?![\p{L}])", x.Value);
            return t;
        }
    }
}

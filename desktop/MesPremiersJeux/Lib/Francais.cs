using System.Collections.Generic;
using System.Text.RegularExpressions;

namespace MesPremiersJeux.Lib
{
    /// <summary>
    /// CE QUE L'ENFANT RACONTE, EN VRAI FRANÇAIS : « La piscine » après « Qu'est-ce que tu as fait ? » se dit « Je suis allée à la
    /// piscine », pas « J'ai fait la piscine ». Les mêmes règles que la version web (site/web/js/francais.js) : les changer ensemble.
    /// Tout est écrit au féminin, l'accord pour un garçon se fait après (Phrases.Accorder). Au moindre doute, rien n'est transformé.
    /// </summary>
    public static class Francais
    {
        private const RegexOptions I = RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;
        private const string Fin = @"(?!\p{L})";
        private const string Famille = "papa|maman|mamie|mémé|papi|papy|pépé|tata|tatie|tonton|nounou";
        private static Regex R(string s) => new Regex(s, I | RegexOptions.Compiled);

        private static readonly Regex
            Gens = R("^(?:" + Famille + "|copains?|copines?|amie?s?|cousine?s?|frères?|sœurs?|bébé|maîtresse|maître|voisine?s?|grands-parents|parrain|marraine|famille|enfants|aesh|chiens?|chats?)" + Fin),
            Chez = R("^(?:docteur|médecin|kiné|kinésithérapeute|orthophoniste|dentiste|coiffeur|coiffeuse|psychomotricienne?|ergothérapeute|infirmière|pharmacien)" + Fin),
            Lieux = R("^(?:piscine|parc|école|crèche|plage|mer|montagne|campagne|zoo|ferme|cinéma|cirque|musée|marché|magasin|supermarché|boulangerie|pharmacie|bibliothèque|médiathèque|ludothèque|forêt|maison|jardin|théâtre|aquarium|hôpital|récré|récréation|centre|gymnase|stade|square|bois|lac|rivière|manège|fête foraine|ville)" + Fin),
            Vu = R("^(?:télé|télévision|dessins? animés?|films?|photos?|spectacle|vidéos?|oiseaux|étoiles)" + Fin),
            Entendu = R("^(?:musique|chansons?|histoires?|comptines?|contes?)" + Fin),
            Jouets = R("^(?:ballon|poupées?|cubes|légos?|legos?|briques|voitures?|petites voitures|train|dînette|marchande|playmobils?|cache-cache|loto|billes|quilles|toboggan|raquettes|cartes|eau|sable|bac à sable)" + Fin),
            Du = R("^(?:vélo|foot|football|basket|rugby|tennis|bulles|tricycle|trottinette|sport|gym|gymnastique|motricité|danse|peinture|pâte à modeler|natation|judo|poney|cheval|équitation|musculation|yoga|bricolage|coloriage|collage|dessin|cuisine|balançoire|trampoline|toboggan|ski|luge|patin|tambour|piano|guitare|poterie|couture|jardinage|lecture)" + Fin),
            FaitLe = R("^(?:courses|devoirs|magasins|sieste|fête|ménage|vaisselle|course|clown|fou|folle|sapin|singe|lit|table|tour|galipette|grasse matinée|même chose)" + Fin),
            Article = R("^(du |de la |de l'|des |d'|un |une |le |la |les |l'|mon |ma |mes |notre |nos )"),
            LieuDit = R("^(au |aux |à |chez |dans |en |sur |sous )"),
            Infinitif = R(@"^\p{L}+(er|ir|re)( |$)"),
            SansMajuscule = R("^(?:" + Famille + "|personne|dehors|nulle part|rien|dodo|avec|chez|dans|en|sur|sous|aux?|à|tout le monde|toute? seule?)" + Fin);

        private static readonly Dictionary<string, string> Participes = Table("dormir:dormi courir:couru lire:lu rire:ri peindre:peint boire:bu voir:vu faire:fait prendre:pris écrire:écrit construire:construit finir:fini apprendre:appris découvrir:découvert ouvrir:ouvert attendre:attendu entendre:entendu dire:dit recevoir:reçu applaudir:applaudi réussir:réussi vomir:vomi choisir:choisi");
        private static readonly Dictionary<string, string> AvecEtre = Table("aller:allée sortir:sortie partir:partie venir:venue rester:restée tomber:tombée rentrer:rentrée monter:montée arriver:arrivée");
        private static Dictionary<string, string> Table(string s) { var d = new Dictionary<string, string>(); foreach (var x in s.Split(' ')) { var y = x.Split(':'); d[y[0]] = y[1]; } return d; }
        private const string VerbesQ = "mangé|goûté|gouté|dîné|déjeuné|bu|joué|vu|rencontré|invité|regardé|écouté|lu|fait|dessiné|peint|colorié|reçu|eu|choisi|acheté|trouvé|appris|chanté|construit|préparé|cuisiné|entendu|visité|pris|perdu|cassé|préféré|aimé|raconté|fabriqué|dansé|travaillé|dormi|passé|été";
        private static readonly Regex
            QVeut = R(" (?:veux|voudrais|aimerais)(?:-tu| tu)?(?: bien)? "),
            QInfinitif = R(" (jouer|aller|manger|lire|dormir|danser|chanter|parler|dessiner|te promener|regarder la télé|rester|voir|appeler|inviter|embrasser) "),
            QAllee = R(" (?:tu es|t'es|es-tu|es tu|vous êtes|on est|tu as été|t'as été) (?:déjà )?(?:allée?s?|partie?s?|sortie?s?|où|avec|chez)? ?"),
            QAllee2 = R(" (?:allée?s?|partie?s?|sortie?s?|été) "),
            QPasse = R(" (?:tu as|tu l'as|t'as|as-tu|as tu|vous avez|avez-vous|on a) (?:bien |déjà |encore |aussi |surtout |le plus |tout )?(" + VerbesQ + ") "),
            QQui = R(" qui (?:est|t'a|t'as|a|va|vient|t'|c'est|était) | c'est qui ");

        private static bool Va(string s, string modele) => Regex.IsMatch(s, modele, I);
        private static string Change(string s, string modele, string par) => Regex.Replace(s, modele, par, I);
        private static string Maj(string s) => string.IsNullOrEmpty(s) ? "" : char.ToUpperInvariant(s[0]) + s.Substring(1);
        private static string SansArticle(string s) => Article.Replace(s, "", 1);

        /// <summary>« la piscine » → « à la piscine », « le parc » → « au parc », « l'école » → « à l'école ».</summary>
        private static string Vers(string bas)
        {
            if (LieuDit.IsMatch(bas) || Va(bas, "^(dehors|là-bas|ici|nulle part)")) return bas;
            if (Va(bas, "^la forêt$")) return "en forêt";
            if (Va(bas, "^(le |du )")) return "au " + bas.Substring(3);
            if (Va(bas, "^les ")) return "aux " + bas.Substring(4);
            if (Va(bas, "^(de )?(la |l')")) return "à " + Change(bas, "^de ", "");
            if (Va(bas, "^(un|une|des) ")) return "dans " + bas;
            return Va(bas, "^(mon|ma|mes|notre|nos) ") ? "à " + bas : bas;
        }
        private static string ChezQui(string bas) => Va(bas, "^chez ") ? bas : "chez " + Change(bas, "^du ", "le ");

        /// <summary>Un infinitif raconté : « jouer au ballon » → « j'ai joué au ballon », « me promener » → « je me suis promenée ».</summary>
        private static string Verbe(string bas)
        {
            var m = Regex.Match(bas, @"^(?:me |m'|se |s')(\p{L}+)er( .*)?$", I);
            if (m.Success) return "je me suis " + m.Groups[1].Value + "ée" + m.Groups[2].Value;
            m = Regex.Match(bas, @"^(\p{L}+(?:er|ir|re))( .*)?$", I);
            if (!m.Success) return "";
            string v = m.Groups[1].Value.ToLowerInvariant(), suite = m.Groups[2].Value;
            if (AvecEtre.TryGetValue(v, out var e)) return "je suis " + e + suite;
            if (Participes.TryGetValue(v, out var p)) return "j'ai " + p + suite;
            return v.EndsWith("er", System.StringComparison.Ordinal) && !Va(v, "^(souper|hiver|mer|dernier|premier|cahier|panier|papier|escalier|atelier|clavier|boulanger|danger)$") ? "j'ai " + v.Substring(0, v.Length - 2) + "é" + suite : "";
        }

        /// <summary>Une activité, une personne ou un lieu, racontés. Vide si on ne sait pas.</summary>
        public static string Raconter(string bas)
        {
            string nu = SansArticle(LieuDit.Replace(bas, "", 1)); bool defini = Va(bas, "^(le |la |les |l')");
            if (Va(bas, "^rien$")) return "je n'ai rien fait";
            if (Va(nu, "^(jeux?|jouets?)$")) return "j'ai joué";
            if (Va(bas, "^(dehors|avec )")) return "j'ai joué " + bas;
            var v = Verbe(bas); if (v.Length > 0) return v;
            if (Va(nu, "^cantine")) return "j'ai mangé à la cantine";
            if (Va(nu, "^pique-nique")) return "j'ai fait un pique-nique";
            if (Va(nu, "^(restaurant|resto)")) return "j'ai mangé " + Vers(bas);
            if (Va(nu, "^(repas|goûter|déjeuner|dîner|petit[- ]déjeuner)")) return "j'ai pris mon " + nu;
            if (Chez.IsMatch(nu)) return "je suis allée " + ChezQui(Change(Change(bas, "^au ", "le "), "^à la ", "la "));
            if (Lieux.IsMatch(nu)) return "je suis allée " + Vers(bas);
            if (Va(bas, "^chez ")) return "je suis allée " + bas;
            if (Gens.IsMatch(nu)) return "j'ai vu " + bas;
            if (Va(nu, "^(promenade|balade)") && defini) return "je me suis promenée" + Regex.Replace(nu, @"^\p{L}+", "");
            if (Va(nu, "^bain")) return "j'ai pris " + (Va(bas, "^(un|mon) ") ? bas : "mon " + nu);
            if (Va(nu, "^douche")) return "j'ai pris " + (Va(bas, "^(une|ma) ") ? bas : "ma " + nu);
            if (Vu.IsMatch(nu)) return "j'ai regardé " + bas;
            if (Entendu.IsMatch(nu)) return "j'ai écouté " + Change(Change(bas, "^la musique$", "de la musique"), "^l'histoire$", "une histoire");
            if (Va(nu, @"^(livres?|bd)" + Fin)) return "j'ai lu " + Change(Change(bas, "^les ", "des "), "^le ", "un ");
            if (Va(nu, "^(tablette|ordinateur|téléphone)")) return "j'ai joué sur " + (defini ? bas : "la tablette");
            if (Va(nu, "^(doudou|peluches?|poupées?$)") && Va(bas, "^(mon|ma|mes) ")) return "j'ai joué avec " + bas;
            if (Va(nu, "^cuisine$") && defini) return "j'ai cuisiné";
            if (Va(nu, "^dessin$") && defini) return "j'ai dessiné";
            if (Va(nu, "^dodo$")) return "j'ai fait dodo";
            if (Va(nu, "^sieste$")) return "j'ai fait la sieste";
            if (Va(nu, "^(câlins?|bisous?)")) return "j'ai fait " + (Va(bas, "^(un|des) ") ? bas : Va(nu, "s$") ? "des " + nu : "un " + nu);
            if (Jouets.IsMatch(nu) && (defini || LieuDit.IsMatch(bas))) return "j'ai joué " + Vers(bas);
            if (Du.IsMatch(nu) && defini) return "j'ai fait " + (Va(bas, "^le ") ? "du " + bas.Substring(3) : Va(bas, "^les ") ? "des " + bas.Substring(4) : "de " + bas);
            if (defini) return FaitLe.IsMatch(nu) ? "j'ai fait " + bas : "";
            return Va(bas, "^(mon|ma|mes|un|une|des|du|de la|de l'|d')") ? "j'ai fait " + bas : "";
        }

        private static readonly Dictionary<string, string> Infinitifs = Table("fait:faire joué:jouer regardé:regarder écouté:écouter pris:prendre lu:lire vu:voir cuisiné:cuisiner dessiné:dessiner mangé:manger");
        /// <summary>Une envie, avec son vrai verbe : « La piscine » → « aller à la piscine », « Le vélo » → « faire du vélo », « La télé » → « regarder la télé ».</summary>
        private static string Envie(string bas)
        {
            if (Va(bas, @"^\p{L}+(er|ir|re) ") || Va(bas, "^(me |m')")) return bas;
            if (Va(bas, "^dehors$")) return "aller dehors";
            var d = Raconter(bas);
            if (d.StartsWith("je suis allée ", System.StringComparison.Ordinal)) return "aller " + d.Substring(14);
            if (d.StartsWith("je me suis promenée", System.StringComparison.Ordinal)) return "me promener" + d.Substring(19);
            var m = Regex.Match(d, "^j'ai (fait|joué|regardé|écouté|pris|lu|vu|cuisiné|dessiné|mangé)(.*)$");
            return m.Success ? Infinitifs[m.Groups[1].Value] + m.Groups[2].Value : "";
        }

        private static readonly Regex RxFait = R(@"^((?:aujourd'hui|ce matin|cet après-midi|ce soir|hier|cette semaine|à l'école)[, ]+)?j['’]ai fait ((?:les? |la |l['’])\p{L}[\p{L}'-]*?)((?: (?:avec|chez|à|au|aux|dans|en|ce|cet|hier|sur|toute?|et) .*)?)([ .!…]*)$");
        /// <summary>« J'ai fait la piscine », écrit par l'IA ou par la famille, redressé : « Je suis allée à la piscine ».</summary>
        public static string Redresser(string phrase)
        {
            var m = RxFait.Match(phrase ?? "");
            if (!m.Success) return phrase;
            var chose = m.Groups[2].Value.ToLowerInvariant().Replace('’', '\'');
            var dit = Raconter(chose);
            if (dit.Length == 0 || dit == "j'ai fait " + chose) return phrase;
            return (m.Groups[1].Length > 0 ? m.Groups[1].Value + dit : Maj(dit)) + m.Groups[3].Value + m.Groups[4].Value;
        }

        private static string SansMaj(string t) => SansMajuscule.IsMatch(t) || Article.IsMatch(t) || Infinitif.IsMatch(t) || Va(t, "^(me |m'|se |s')") ? char.ToLowerInvariant(t[0]) + t.Substring(1) : t;
        private static string Avec(string bas) => Va(bas, "^avec ") ? bas : "avec " + bas;

        /// <summary>La réponse à une question au PASSÉ (« Tu as mangé quoi ? » → « J'ai mangé des pâtes ») ou sur une PERSONNE (« Tu veux jouer avec qui ? »). Vide si on n'est pas sûr.</summary>
        public static string Repondre(string texte, string question)
        {
            var t = (texte ?? "").Trim();
            var q = " " + Regex.Replace(Regex.Replace((question ?? "").ToLowerInvariant().Replace('’', '\''), "[?!.,]+", " "), @"\s+", " ").Trim() + " ";
            if (t.Length == 0 || q.Length < 5 || Va(t, "^(autre chose|les deux|je ne sais pas)$")) return "";
            string bas = SansMaj(t), nu = SansArticle(bas);
            bool qui = q.Contains(" qui "), avecQui = q.Contains(" avec qui "), ou = q.Contains(" où "), personne = Va(bas, "^personne$"), article = Article.IsMatch(bas), infinitif = Infinitif.IsMatch(bas);
            Match m;
            if (QVeut.IsMatch(q))
            {
                if (!qui)
                {
                    if (Va(bas, "^dehors$")) return "Je veux aller dehors";
                    if (Va(q, " (faire|aller|où) ")) { var e = Envie(bas); return e.Length > 0 ? "Je veux " + e : ""; }      // « La piscine » : « Je veux aller à la piscine »
                    return Va(bas, @"^\p{L}+(er|ir|re) ") ? "Je veux " + bas : "";
                }
                m = QInfinitif.Match(q);
                if (!m.Success) return Gens.IsMatch(nu) ? "Je veux " + bas : "";
                var moi = Regex.Replace(m.Groups[1].Value, "^te ", "me ");
                if (avecQui) return personne ? "Je veux " + moi + " toute seule" : "Je veux " + moi + " " + Avec(bas);
                return Va(moi, "^(voir|appeler|inviter|embrasser)$") ? personne ? "Je ne veux " + moi + " personne" : "Je veux " + moi + " " + bas : "";
            }
            if (!qui && Va(q, " (envie|besoin|faim|soif|peur|mal) ")) return "";
            if (ou && Va(q, " (?:tu|vous|on) étai[st]|étais-tu "))
                return Va(bas, "^nulle part$") ? "Je n'étais nulle part" : LieuDit.IsMatch(bas) || bas == "dehors" ? "J'étais " + bas : "";
            if (QAllee.IsMatch(q) && QAllee2.IsMatch(q))
            {
                if (avecQui) return personne ? "J'y suis allée toute seule" : "J'y suis allée " + Avec(bas);
                if (Va(bas, "^nulle part$")) return "Je ne suis allée nulle part";
                if (LieuDit.IsMatch(bas) || bas == "dehors") return "Je suis allée " + bas;
                if (Chez.IsMatch(nu) || Gens.IsMatch(nu)) return "Je suis allée " + ChezQui(bas);
                return article && Lieux.IsMatch(nu) ? "Je suis allée " + Vers(bas) : "";
            }
            m = QPasse.Match(q);
            if (!m.Success)
            {
                if (q.Contains(" raconte")) return Maj(Raconter(bas));      // « Raconte-moi ta journée ! »
                if (!qui && Va(q, " (?:tu aimes|aimes-tu|tu adores)(?: bien)? ")) return Va(bas, "^(le |la |les |l'|mon |ma |mes )") || infinitif ? "J'aime " + bas : "";
                if (Va(q, " (?:tu fais quoi|fais-tu|que fais tu|tu es en train de faire quoi) "))
                {
                    if (Va(bas, "^dormir$")) return "Je dors";
                    if (Va(bas, "^lire")) return "Je lis" + bas.Substring(4);
                    var e = Regex.Match(bas, @"^(\p{L}+)er( .*)?$", I);
                    if (e.Success && !Va(e.Groups[1].Value, "^(all|promen|envoy|essay|pes|lev)$")) return (Va(e.Groups[1].Value, "^[aeiouyhéèêâîôû]") ? "J'" : "Je ") + e.Groups[1].Value + "e" + e.Groups[2].Value;
                    return Va(bas, "^(un|une|des|du|de la) ") && !Entendu.IsMatch(nu) ? "Je fais " + bas : "";
                }
                return qui && QQui.IsMatch(q) && Gens.IsMatch(nu) ? "C'est " + bas : "";
            }
            var v = Regex.Replace(m.Groups[1].Value, "^(goûté|gouté|dîné|déjeuné)$", "mangé");
            if (avecQui) return personne || Va(bas, "^toute? seule?$") ? "J'ai " + v + " toute seule" : "J'ai " + (v == "fait" ? "fait ça" : v) + " " + Avec(bas);
            if (qui) return Va(v, "^(vu|rencontré|invité|entendu|regardé|dessiné)$") ? personne ? "Je n'ai " + v + " personne" : "J'ai " + v + " " + bas : "";
            if (Va(bas, "^rien$")) return "Je n'ai rien " + v;
            switch (v)
            {
                case "aimé": case "préféré": return Va(bas, "^(le |la |les |l'|mon |ma |mes )") || infinitif ? "J'ai " + v + " " + bas : "";
                case "appris": return article ? "J'ai appris " + bas : infinitif ? "J'ai appris à " + bas : "";
                case "raconté": return article ? "J'ai raconté " + bas : "";
                case "fait": case "passé": return Maj(Raconter(bas));
                case "joué":
                    if (LieuDit.IsMatch(bas) || Va(bas, "^(dehors|avec )")) return "J'ai joué " + bas;
                    if (Va(bas, "^(mon|ma|mes|un|une|des) "))
                        return Va(bas, "^(un|une|des) ") && (Va(nu, "^(puzzles?|bulles|coloriages?|dessins?|constructions?|courses?)") || Entendu.IsMatch(nu)) ? Maj(Raconter(bas)) : "J'ai joué avec " + bas;
                    if (Va(bas, "^(de la |du |de l')")) return Maj(Raconter(bas));
                    if (article) return "J'ai joué " + Vers(bas);
                    return Va(bas, "^cache-cache$") ? "J'ai joué à cache-cache" : Maj(Raconter(bas));
                case "dormi" when Va(bas, "^(mon|ma) (lit|chambre|poussette)"): return "J'ai dormi dans " + bas;
                case "été": case "dormi": case "travaillé": case "dansé": case "chanté":
                    return LieuDit.IsMatch(bas) || Va(bas, "^(dehors|avec )") ? "J'ai " + v + " " + bas : v == "chanté" && article ? "J'ai chanté " + bas : "";
            }
            return article || (ou && (LieuDit.IsMatch(bas) || bas == "dehors")) ? "J'ai " + v + " " + bas : "";
        }
    }
}

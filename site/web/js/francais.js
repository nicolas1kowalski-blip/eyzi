// CE QUE L'ENFANT RACONTE, EN VRAI FRANÇAIS : « La piscine » après « Qu'est-ce que tu as fait ? » se dit « Je suis allée à la
// piscine », pas « J'ai fait la piscine ». Les mêmes règles que l'application Windows (desktop/MesPremiersJeux/Lib/Francais.cs) :
// les changer ensemble. Tout est écrit au féminin, l'accord pour un garçon se fait après. Au moindre doute, rien n'est transformé.

const FAMILLE = 'papa|maman|mamie|mémé|papi|papy|pépé|tata|tatie|tonton|nounou';
const R = (s) => new RegExp(s, 'iu');
const GENS = R(`^(?:${FAMILLE}|copains?|copines?|amie?s?|cousine?s?|frères?|sœurs?|bébé|maîtresse|maître|voisine?s?|grands-parents|parrain|marraine|famille|enfants|aesh|chiens?|chats?)(?!\\p{L})`);
const CHEZ = R('^(?:docteur|médecin|kiné|kinésithérapeute|orthophoniste|dentiste|coiffeur|coiffeuse|psychomotricienne?|ergothérapeute|infirmière|pharmacien)(?!\\p{L})');
const LIEUX = R("^(?:piscine|parc|école|crèche|plage|mer|montagne|campagne|zoo|ferme|cinéma|cirque|musée|marché|magasin|supermarché|boulangerie|pharmacie|bibliothèque|médiathèque|ludothèque|forêt|maison|jardin|théâtre|aquarium|hôpital|récré|récréation|centre|gymnase|stade|square|bois|lac|rivière|manège|fête foraine|ville)(?!\\p{L})");
const VU = R('^(?:télé|télévision|dessins? animés?|films?|photos?|spectacle|vidéos?|oiseaux|étoiles)(?!\\p{L})');
const ENTENDU = R('^(?:musique|chansons?|histoires?|comptines?|contes?)(?!\\p{L})');
const JOUETS = R('^(?:ballon|poupées?|cubes|légos?|legos?|briques|voitures?|petites voitures|train|dînette|marchande|playmobils?|cache-cache|loto|billes|quilles|toboggan|raquettes|cartes|eau|sable|bac à sable)(?!\\p{L})');
const DU = R('^(?:vélo|foot|football|basket|rugby|tennis|bulles|tricycle|trottinette|sport|gym|gymnastique|motricité|danse|peinture|pâte à modeler|natation|judo|poney|cheval|équitation|musculation|yoga|bricolage|coloriage|collage|dessin|cuisine|balançoire|trampoline|toboggan|ski|luge|patin|tambour|piano|guitare|poterie|couture|jardinage|lecture)(?!\\p{L})');
const FAIT_LE = R('^(?:courses|devoirs|magasins|sieste|fête|ménage|vaisselle|course|clown|fou|folle|sapin|singe|lit|table|tour|galipette|grasse matinée|même chose)(?!\\p{L})');

const PARTICIPES = { dormir: 'dormi', courir: 'couru', lire: 'lu', rire: 'ri', peindre: 'peint', boire: 'bu', voir: 'vu', faire: 'fait', prendre: 'pris', écrire: 'écrit', construire: 'construit', finir: 'fini', apprendre: 'appris', découvrir: 'découvert', ouvrir: 'ouvert', attendre: 'attendu', entendre: 'entendu', dire: 'dit', recevoir: 'reçu', applaudir: 'applaudi', réussir: 'réussi', vomir: 'vomi', choisir: 'choisi' };
const AVEC_ETRE = { aller: 'allée', sortir: 'sortie', partir: 'partie', venir: 'venue', rester: 'restée', tomber: 'tombée', rentrer: 'rentrée', monter: 'montée', arriver: 'arrivée' };
const VERBES_Q = 'mangé|goûté|gouté|dîné|déjeuné|bu|joué|vu|rencontré|invité|regardé|écouté|lu|fait|dessiné|peint|colorié|reçu|eu|choisi|acheté|trouvé|appris|chanté|construit|préparé|cuisiné|entendu|visité|pris|perdu|cassé|préféré|aimé|raconté|fabriqué|dansé|travaillé|dormi|passé|été';
const ARTICLE = /^(du |de la |de l'|des |d'|un |une |le |la |les |l'|mon |ma |mes |notre |nos )/i;
const LIEU_DIT = /^(au |aux |à |chez |dans |en |sur |sous )/i;

/** « la piscine » → « à la piscine », « le parc » → « au parc », « l'école » → « à l'école ». */
function vers(bas) {
  if (LIEU_DIT.test(bas) || /^(dehors|là-bas|ici|nulle part)/.test(bas)) return bas;
  if (/^la forêt$/.test(bas)) return 'en forêt';
  return bas.replace(/^(?:le |du )/, 'au ').replace(/^les /, 'aux ').replace(/^(?:de )?(la |l')/, 'à $1').replace(/^(?:un|une|des|mon|ma|mes|notre|nos) /, (m) => (/^(un|une|des)/.test(m) ? 'dans ' : 'à ') + m);
}
const chez = (bas) => (/^chez /.test(bas) ? bas : 'chez ' + bas.replace(/^du /, 'le '));
/** Un infinitif raconté : « jouer au ballon » → « j'ai joué au ballon », « me promener » → « je me suis promenée ». */
function verbe(bas) {
  let m = bas.match(/^(?:me |m'|se |s')(\p{L}+)er( .*)?$/u);
  if (m) return `je me suis ${m[1]}ée${m[2] || ''}`;
  m = bas.match(/^(\p{L}+(?:er|ir|re))( .*)?$/u);
  if (!m) return '';
  const suite = m[2] || '';
  if (AVEC_ETRE[m[1]]) return `je suis ${AVEC_ETRE[m[1]]}${suite}`;
  if (PARTICIPES[m[1]]) return `j'ai ${PARTICIPES[m[1]]}${suite}`;
  return /er$/.test(m[1]) && !/^(goûter|déjeuner|dîner|souper|hiver|mer|dernier|premier|cahier|panier|papier|escalier|atelier|clavier|boulanger|danger)$/.test(m[1]) ? `j'ai ${m[1].slice(0, -2)}é${suite}` : /^(goûter|déjeuner|dîner)$/.test(m[1]) ? `j'ai ${m[1].slice(0, -2)}é${suite}` : '';
}
/** Une activité, une personne ou un lieu, racontés. Vide si on ne sait pas. */
export function raconter(bas) {
  const nu = bas.replace(LIEU_DIT, '').replace(ARTICLE, ''), defini = /^(le |la |les |l')/.test(bas);
  if (/^rien$/.test(bas)) return "je n'ai rien fait";
  if (/^(jeux?|jouets?)$/.test(nu)) return "j'ai joué";
  if (/^dehors/.test(bas)) return `j'ai joué ${bas}`;
  if (/^avec /.test(bas)) return `j'ai joué ${bas}`;
  const v = verbe(bas); if (v) return v;
  if (/^cantine/.test(nu)) return "j'ai mangé à la cantine";
  if (/^(restaurant|resto|pique-nique)/.test(nu)) return /^pique/.test(nu) ? "j'ai fait un pique-nique" : `j'ai mangé ${vers(bas)}`;
  if (/^(repas|goûter|déjeuner|dîner|petit[- ]déjeuner)/.test(nu)) return `j'ai pris mon ${nu}`;
  if (CHEZ.test(nu)) return `je suis allée ${chez(bas.replace(/^(au |à la )/, (m) => (m === 'au ' ? 'le ' : 'la ')))}`;
  if (LIEUX.test(nu)) return `je suis allée ${vers(bas)}`;
  if (/^chez /.test(bas)) return `je suis allée ${bas}`;
  if (GENS.test(nu)) return `j'ai vu ${bas}`;
  if (/^(promenade|balade)/.test(nu) && defini) return `je me suis promenée${nu.replace(/^\p{L}+/u, '')}`;
  if (/^bain/.test(nu)) return `j'ai pris ${/^(un|mon) /.test(bas) ? bas : 'mon ' + nu}`;
  if (/^douche/.test(nu)) return `j'ai pris ${/^(une|ma) /.test(bas) ? bas : 'ma ' + nu}`;
  if (VU.test(nu)) return `j'ai regardé ${bas}`;
  if (ENTENDU.test(nu)) return `j'ai écouté ${bas.replace(/^la musique$/, 'de la musique').replace(/^l'histoire$/, 'une histoire')}`;
  if (/^(livres?|bd)(?!\p{L})/u.test(nu)) return `j'ai lu ${bas.replace(/^les /, 'des ').replace(/^le /, 'un ')}`;
  if (/^(tablette|ordinateur|téléphone)/.test(nu)) return `j'ai joué sur ${defini ? bas : 'la tablette'}`;
  if (/^(doudou|peluches?|poupées?$)/.test(nu) && /^(mon|ma|mes) /.test(bas)) return `j'ai joué avec ${bas}`;
  if (/^cuisine$/.test(nu) && defini) return "j'ai cuisiné";
  if (/^dessin$/.test(nu) && defini) return "j'ai dessiné";
  if (/^dodo$/.test(nu)) return "j'ai fait dodo";
  if (/^sieste$/.test(nu)) return "j'ai fait la sieste";
  if (/^(câlins?|bisous?)/.test(nu)) return `j'ai fait ${/^(un|des) /.test(bas) ? bas : /s$/.test(nu) ? 'des ' + nu : 'un ' + nu}`;
  if (JOUETS.test(nu) && (defini || LIEU_DIT.test(bas))) return `j'ai joué ${vers(bas)}`;
  if (DU.test(nu) && defini) return `j'ai fait ${bas.replace(/^le /, 'du ').replace(/^les /, 'des ').replace(/^(la |l')/, 'de $1')}`;
  if (defini) return FAIT_LE.test(nu) ? `j'ai fait ${bas}` : '';
  if (/^(mon|ma|mes|un|une|des|du|de la|de l'|d')/.test(bas)) return `j'ai fait ${bas}`;
  return '';
}

/** Une envie, avec son vrai verbe : « La piscine » → « aller à la piscine », « Le vélo » → « faire du vélo », « La télé » → « regarder la télé ». */
function envie(bas) {
  if (/^\p{L}+(er|ir|re) /u.test(bas) || /^(me |m')/.test(bas)) return bas;
  if (/^dehors$/.test(bas)) return 'aller dehors';
  const d = raconter(bas); let m;
  if ((m = d.match(/^je suis allée (.+)$/))) return 'aller ' + m[1];
  if ((m = d.match(/^je me suis promenée(.*)$/))) return 'me promener' + m[1];
  if ((m = d.match(/^j'ai (fait|joué|regardé|écouté|pris|lu|vu|cuisiné|dessiné|mangé)(.*)$/))) return { fait: 'faire', joué: 'jouer', regardé: 'regarder', écouté: 'écouter', pris: 'prendre', lu: 'lire', vu: 'voir', cuisiné: 'cuisiner', dessiné: 'dessiner', mangé: 'manger' }[m[1]] + m[2];
  return '';
}

/** « J'ai fait la piscine », écrit par l'IA ou par la famille, redressé : « Je suis allée à la piscine ». */
export function redresser(phrase) {
  const m = String(phrase || '').match(/^((?:aujourd'hui|ce matin|cet après-midi|ce soir|hier|cette semaine|à l'école)[, ]+)?j['’]ai fait ((?:les? |la |l['’])\p{L}[\p{L}'-]*?)((?: (?:avec|chez|à|au|aux|dans|en|ce|cet|hier|sur|toute?|et) .*)?)([ .!…]*)$/iu);
  if (!m) return phrase;
  const dit = raconter(m[2].toLowerCase().replace(/’/g, "'"));
  if (!dit || dit === `j'ai fait ${m[2].toLowerCase()}`) return phrase;
  return (m[1] ? m[1] + dit : dit[0].toUpperCase() + dit.slice(1)) + m[3] + m[4];
}

const sansMaj = (t) => (R(`^(?:${FAMILLE}|personne|dehors|nulle part|rien|dodo|avec|chez|dans|en|sur|sous|aux?|à|tout le monde|toute? seule?)(?!\\p{L})`).test(t) || ARTICLE.test(t) || /^\p{L}+(er|ir|re)( |$)/u.test(t) || /^(me |m'|se |s')/i.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

/** La réponse à une question au PASSÉ (« Tu as mangé quoi ? » → « J'ai mangé des pâtes ») ou sur une PERSONNE (« Tu veux jouer avec qui ? »). Vide si on n'est pas sûr. */
export function repondreJuste(texte, question) {
  const t = String(texte || '').trim(), q = ' ' + String(question || '').toLowerCase().replace(/’/g, "'").replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  if (!t || q.length < 5 || /^(autre chose|les deux|je ne sais pas)$/i.test(t)) return '';
  const bas = sansMaj(t), maj = (s) => s[0].toUpperCase() + s.slice(1), qui = / qui /.test(q), avecQui = / avec qui /.test(q), personne = /^personne$/.test(bas);
  const veut = q.match(/ (?:veux|voudrais|aimerais)(?:-tu| tu)?(?: bien)? /);
  if (veut) {
    if (!qui) {
      if (/^dehors$/.test(bas)) return 'Je veux aller dehors';
      if (/ (faire|aller|où) /.test(q)) { const e = envie(bas); return e ? `Je veux ${e}` : ''; }      // « La piscine » : « Je veux aller à la piscine »
      return /^\p{L}+(er|ir|re) /u.test(bas) ? `Je veux ${bas}` : '';
    }
    const inf = (q.match(/ (jouer|aller|manger|lire|dormir|danser|chanter|parler|dessiner|te promener|regarder la télé|rester|voir|appeler|inviter|embrasser) /) || [])[1];
    if (!inf) return GENS.test(bas.replace(ARTICLE, '')) ? `Je veux ${bas}` : '';
    const moi = inf.replace(/^te /, 'me ');
    if (avecQui) return personne ? `Je veux ${moi} toute seule` : `Je veux ${moi} ${/^avec /.test(bas) ? bas : 'avec ' + bas}`;
    return /^(voir|appeler|inviter|embrasser)$/.test(inf) ? (personne ? `Je ne veux ${moi} personne` : `Je veux ${moi} ${bas}`) : '';
  }
  if (!qui && / (envie|besoin|faim|soif|peur|mal) /.test(q)) return '';
  let m = q.match(/ (?:tu|vous|on) étai[st]|étais-tu /);
  if (m && / où /.test(q)) return LIEU_DIT.test(bas) || /^(dehors|nulle part)$/.test(bas) ? maj(/^nulle/.test(bas) ? "je n'étais nulle part" : `j'étais ${bas}`) : '';
  if (/ (?:tu es|t'es|es-tu|es tu|vous êtes|on est|tu as été|t'as été) (?:déjà )?(?:allée?s?|partie?s?|sortie?s?|où|avec|chez)? ?/.test(q) && / (?:allée?s?|partie?s?|sortie?s?|été) /.test(q)) {
    if (avecQui) return personne ? 'Je suis allée toute seule' : `Je suis allée ${/^avec /.test(bas) ? bas : 'avec ' + bas}`.replace(/^Je suis allée toute seule$/, "J'y suis allée toute seule").replace(/^Je suis allée avec/, "J'y suis allée avec");
    if (/^nulle part$/.test(bas)) return 'Je ne suis allée nulle part';
    if (LIEU_DIT.test(bas) || bas === 'dehors') return `Je suis allée ${bas}`;
    const nu = bas.replace(ARTICLE, '');
    if (CHEZ.test(nu) || GENS.test(nu)) return `Je suis allée ${chez(bas)}`;
    return ARTICLE.test(bas) && LIEUX.test(nu) ? `Je suis allée ${vers(bas)}` : '';
  }
  m = q.match(new RegExp(` (?:tu as|tu l'as|t'as|as-tu|as tu|vous avez|avez-vous|on a) (?:bien |déjà |encore |aussi |surtout |le plus |tout )?(${VERBES_Q}) `, 'u'));
  if (!m && / raconte/.test(q)) { const dit = raconter(bas); return dit ? maj(dit) : ''; }      // « Raconte-moi ta journée ! »
  if (!m && / (?:tu aimes|aimes-tu|tu adores)(?: bien)? /.test(q) && !qui) return /^(le |la |les |l'|mon |ma |mes )/.test(bas) || /^\p{L}+(er|ir|re)( |$)/u.test(bas) ? `J'aime ${bas}` : '';
  if (!m && / (?:tu fais quoi|fais-tu|que fais tu|tu es en train de faire quoi) /.test(q)) {
    const e = bas.match(/^(\p{L}+)er( .*)?$/u);
    if (/^dormir$/.test(bas)) return 'Je dors';
    if (/^lire/.test(bas)) return 'Je lis' + bas.slice(4);
    return e && !/^(all|promen|envoy|essay|pes|lev)$/.test(e[1]) ? `Je ${e[1]}e${e[2] || ''}`.replace(/^Je (?=[aeiouyhéèêâîôû])/, "J'") : /^(un|une|des|du|de la) /.test(bas) && !ENTENDU.test(bas.replace(ARTICLE, '')) ? `Je fais ${bas}` : '';
  }
  if (!m) return qui && / qui (?:est|t'a|t'as|a|va|vient|t'|c'est|était) | c'est qui /.test(q) && GENS.test(bas.replace(ARTICLE, '')) ? `C'est ${bas}` : '';
  const v = m[1].replace(/^(goûté|gouté|dîné|déjeuné)$/, 'mangé');
  if (avecQui) return personne || /^toute? seule?$/.test(bas) ? `J'ai ${v} toute seule` : `J'ai ${v === 'fait' ? 'fait ça' : v} ${/^avec /.test(bas) ? bas : 'avec ' + bas}`;
  if (qui && /^(vu|rencontré|invité|entendu|regardé|dessiné)$/.test(v)) return personne ? `Je n'ai ${v} personne` : `J'ai ${v} ${bas}`;
  if (qui) return '';
  if (/^rien$/.test(bas)) return `Je n'ai rien ${v}`;
  if (v === 'fait' || v === 'passé' || v === 'appris' || v === 'aimé' || v === 'préféré' || v === 'raconté') {
    if (/^(aimé|préféré)$/.test(v)) return /^(le |la |les |l'|mon |ma |mes )/.test(bas) ? `J'ai ${v} ${bas}` : /^\p{L}+(er|ir|re)( |$)/u.test(bas) ? `J'ai ${v} ${bas}` : '';
    if (v === 'appris') return ARTICLE.test(bas) ? `J'ai appris ${bas}` : /^\p{L}+(er|ir|re)( |$)/u.test(bas) ? `J'ai appris à ${bas}` : '';
    if (v === 'raconté') return ARTICLE.test(bas) ? `J'ai raconté ${bas}` : '';
    const dit = raconter(bas); return dit ? maj(dit) : '';
  }
  if (v === 'joué') {
    if (LIEU_DIT.test(bas) || /^(dehors|avec )/.test(bas)) return `J'ai joué ${bas}`;
    const nu = bas.replace(ARTICLE, '');
    if (/^(mon|ma|mes|un|une|des) /.test(bas)) return /^(un|une|des) /.test(bas) && (/^(puzzles?|bulles|coloriages?|dessins?|constructions?|courses?)/.test(nu) || ENTENDU.test(nu)) ? maj(raconter(bas)) : `J'ai joué avec ${bas}`;
    if (/^(de la |du |de l')/.test(bas)) return maj(raconter(bas));
    if (ARTICLE.test(bas)) return `J'ai joué ${vers(bas)}`;
    if (/^cache-cache$/i.test(bas)) return "J'ai joué à cache-cache";
    const dit = raconter(bas); return dit ? maj(dit) : '';
  }
  if (v === 'dormi' && /^(mon|ma) (lit|chambre|poussette)/.test(bas)) return `J'ai dormi dans ${bas}`;
  if (/^(été|dormi|travaillé|dansé|chanté)$/.test(v)) return LIEU_DIT.test(bas) || /^(dehors|avec )/.test(bas) ? `J'ai ${v} ${bas}` : v === 'chanté' && ARTICLE.test(bas) ? `J'ai chanté ${bas}` : '';
  if (ARTICLE.test(bas) || (LIEU_DIT.test(bas) && / où /.test(q)) || (bas === 'dehors' && / où /.test(q))) return `J'ai ${v} ${bas}`;
  return '';
}

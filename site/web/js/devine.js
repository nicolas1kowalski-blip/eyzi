// LES RÉPONSES SANS IA : le type de la phrase deviné, les options d'une question
// « A ou B », des réponses selon le moment de la journée, les thèmes de « Autre
// chose » et « Je veux dire… ». Les mêmes règles et les mêmes mots que
// l'application Windows (Lib/Suggest.cs, Lib/Themes.cs, Lib/Spontane.cs).

import { redresser, repondreJuste } from './francais.js';

const R = (texte, mot = '', emoji = '', phrase = '') => ({ texte, mot, emoji, ...(phrase ? { phrase } : {}) });
const AUTRE = () => R('Autre chose', '', '💭');

const L = '\\p{L}\\p{N}_';
const fin = (s) => new RegExp(s, 'iu');

let prenom = '';
/** Le prénom de l'enfant : on l'appelle souvent avant ou après la question. */
export function reglerPrenom(p) { prenom = String(p || '').trim().toLowerCase(); }

const TU = '(veux|voudrais|as|es|vas|fais|peux|aimes|aimerais|préfères|sais|dois|viens|sens|penses|prends|choisis|manges|bois|joues|regardes|dis|vois|cherches|attends|écoutes)[- ]tu(?![' + L + '])';
const DEBUT = fin(`^(qu'|quoi|qui |où |ou est|quand |combien|comment|quel |quelle |quels |quelles |lequel|laquelle|pourquoi|(à|de|avec|chez|pour) (quoi|qui|quel|quelle|quels|quelles)|que ${TU}|que tu |est[- ]ce|tu |t'|on |ça |c'est|il y a|il faut|il est|${TU}|viens|donne|regarde|allez|mets|prends|attends|arrête|raconte|dis[- ]moi)`);
const DEBUT_CHOIX = fin(`^(le |la |les |l'|du |de |des |un |une |au |à |en |chez |dans |avec )`);
const APPEL = fin(`[ ,]+(ma|mon) (chérie|chéri|puce|cœur|coeur|amour|belle|beau|grand|grande|fille|poussin|bébé|loulou|louloute|trésor)$|[ ,]+(s'il te plaît|s'il te plait|hein|dis)$`);

/**
 * Une phrase telle qu'on la DIT, ramenée à la question : sans le prénom ni les petits mots devant (« Laura… », « alors
 * Laura… », « ma chérie… ») ou derrière. La dictée n'écrit ni virgule ni point d'interrogation : on ne compte pas dessus.
 */
export function question(q) {
  let t = String(q || '').trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');
  const demande = /\?\s*$/.test(t);
  t = t.replace(/[?!. ]+$/, '');
  for (let n = 0; n < 2; n++) {
    t = t.replace(APPEL, '');
    if (prenom && t.endsWith(' ' + prenom) && !fin(`(?<![${L}])(ou|et|de|à|pour|avec|chez) ${prenom.replace(/[^\p{L}\p{N} -]/gu, '')}$`).test(t)) t = t.slice(0, -prenom.length).replace(/[ ,]+$/, '');
  }
  const choix = /\sou\s/.test(t);
  const debute = (x) => DEBUT.test(x) || (choix && DEBUT_CHOIX.test(x));
  if (!debute(t) && !/^(je |j'|nous |il |elle |ils |elles )/.test(t)) { // « je t'aime » n'est pas une question
    const mots = t.split(' ');
    for (let k = 1; k <= 3 && k < mots.length; k++) {
      if (mots[k - 1] === 'ou') break; // « papa ou maman » : le premier mot est une réponse
      const suite = mots.slice(k).join(' ');
      if (debute(suite)) { t = suite; break; }
    }
  }
  return t + (demande ? ' ?' : '');
}

/** Le type de phrase deviné : fermee, choix, ouverte, consigne, autre. */
export function typeDe(q) {
  const t = question(q), nue = t.replace(/\s*\?$/, ''), demande = t.endsWith('?');
  if (!nue) return 'autre';
  if (enAnglais(nue)) return /(^| )(what|where|who|when|why|how|which)( |$|')/.test(nue) ? 'ouverte' : / or /.test(nue) ? 'choix' : 'fermee';
  if (/\sou (pas|non)$/.test(nue)) return 'fermee';
  if (/\sou\s/.test(nue) && (demande || fin(`^(tu |t'|on |est[- ]ce|qu|${TU})`).test(nue) || DEBUT_CHOIX.test(nue))) return 'choix';
  // un mot interrogatif au début (« que veux-tu », « à quoi »), n'importe où (« tu veux faire quoi ce soir »), ou à la fin (« tu as mal où »)
  if (fin(`^(que ${TU}|que tu |qu'est|qu'|quoi|qui(?![${L}])|où(?![${L}])|ou est|quand|combien|comment|quel|quelle|quels|quelles|lequel|laquelle|(à|de|avec|chez|pour) (quoi|qui|quel|quelle)|pourquoi|dis[- ]moi|raconte|explique)`).test(nue)) return 'ouverte';
  if (/^que(?=\s)/.test(nue)) return 'ouverte';
  if (fin(`(?<![${L}])(quoi|quel|quelle|quels|quelles|combien|lequel|laquelle|lesquels|lesquelles)(?![${L}])`).test(nue) && !/n'importe (quoi|quel|quelle|lequel|laquelle)/.test(nue)) return 'ouverte';
  if (fin(`(?<![${L}])(qui|où|quand|comment|pourquoi)$|(?<![${L}])que ${TU}|qu'est[- ]ce|(?<![${L}])(vu|voir|invité|invite|avec|chez|pour) qui(?![${L}])|(?<![${L}])(vas|va|aller|allé|allée|mal|pars|partir|mettre|jouer|dormir|manger) où(?![${L}])|(?<![${L}])(vas|va|pars|part|vient|arrive|mange|joue|rentre) quand(?![${L}])`).test(nue)) return 'ouverte';
  if (!demande && /^(on va|viens|donne|regarde|allez|c'est l'heure|il faut|on doit|attends|arrête|mets|prends)/.test(nue)) return 'consigne';
  if (demande || fin(`^(est[- ]ce qu|tu |t'|on |il y a|c'est|ça |${TU})`).test(nue)) return 'fermee';
  return 'autre';
}

/**
 * Une question à laquelle Eyzi répond aussi bien que l'IA, tout de suite et sans réseau : oui ou non, ou « A ou B ».
 * Au moindre doute (un « qui », un « où » au milieu, pas de point d'interrogation), non : l'IA fera mieux.
 */
export function estSimple(q) {
  const t = question(q), nue = t.replace(/\s*\?$/, ''), type = typeDe(q);
  if (enAnglais(nue)) return false; // l'IA, elle, comprend l'anglais, et propose des cases en français
  if (type === 'choix') {
    // seulement les choix évidents : une phrase courte, qui commence par un « tu veux… » connu ou par la première option elle-même.
    // « Et les cheveux, on les fait ce soir ou demain ? », « là, plutôt fatigué ou plein d'énergie ? » : l'IA fera mieux.
    const o = optionsDuChoix(q), clauses = o.filter((x) => /^(je |j'|on |c'est |il |elle )/i.test(x)).length;
    return o.length >= 2 && nue.split(' ').length <= 12 && o.every((x) => x.split(' ').length <= 4 && !/^(on |il |elle |là$|plutôt )/i.test(x))
      && (clauses === 0 || clauses === o.length) && !/(^| )(ya|y a|sinon|pour|quoi|comment|quand|qui|où|que|si|là|bon|alors)( |,|$)/.test(nue)
      && (fin(`^(est[- ]ce que )?(tu (veux|voudrais|préfères|as|es|aimes|aimerais|prends|choisis|pars|vas) |t'(as|es) |on va |c'est |${TU} )`).test(nue) || (ARTICLE_OU_PREP.test(nue) && !/(^| )(on|tu|je|il|elle) /.test(nue)) || nue.split(' ').length <= 4);
  }
  return type === 'fermee' && !fin(`(?<![${L}])(qui|où|quand|comment|pourquoi)(?![${L}])`).test(nue)
    && (t.endsWith('?') || fin(`^(est[- ]ce (que|qu')|tu (veux|as|es|aimes) |t'(as|es) |ça va|${TU})`).test(nue));
}

/** Deux petits mots anglais au moins : « What do you want to drink? ». */
const enAnglais = (t) => (t.match(/(^|(?<=[ ']))(what|where|who|when|why|how|which|do|does|did|you|your|want|would|like|are|is|the|to|some|have|or)(?=[ ']|$)/g) || []).length >= 2;

// « tu » → « je » : les verbes que l'on dit à un enfant (les autres ne sont pas transformés, plutôt que mal transformés)
const VERBES = { veux: 'veux', voudrais: 'voudrais', as: 'ai', es: 'suis', vas: 'vais', fais: 'fais', peux: 'peux', aimes: 'aime', aimerais: 'aimerais', 'préfères': 'préfère', sais: 'sais', dois: 'dois', viens: 'viens', sens: 'sens',
  penses: 'pense', prends: 'prends', choisis: 'choisis', manges: 'mange', bois: 'bois', joues: 'joue', regardes: 'regarde', dis: 'dis', vois: 'vois', cherches: 'cherche', attends: 'attends', 'écoutes': 'écoute', dors: 'dors', restes: 'reste',
  mets: 'mets', pars: 'pars', pleures: 'pleure', lis: 'lis', finis: 'finis', gardes: 'garde', ennuies: 'ennuie', amuses: 'amuse', rappelles: 'rappelle', souviens: 'souviens', appelles: 'appelle', connais: 'connais', reconnais: 'reconnais', entends: 'entends', comprends: 'comprends', dessines: 'dessine', danses: 'danse', chantes: 'chante', rentres: 'rentre', sors: 'sors', 'étais': 'étais', avais: 'avais', voulais: 'voulais' };
const ECHANGE = { ton: 'mon', ta: 'ma', tes: 'mes', toi: 'moi', mon: 'ton', ma: 'ta', mes: 'tes', moi: 'toi', "t'": "m'", te: 'me' };
/** Ce qui suit le verbe : « avec moi » (l'adulte) devient « avec toi » (l'enfant), « ton doudou » devient « mon doudou ». */
const retourne = (s) => s.replace(fin(`(?<![${L}'-])(ton|ta|tes|toi|mon|ma|mes|moi|te)(?![${L}'-])`.replace(/^/, '')), (m) => ECHANGE[m.toLowerCase()] || m)
  .replace(fin(`(?<![${L}])que tu `), 'que je ');
const voyelle = (s) => /^[aeiouyhâàéèêëîïôöûü]/i.test(s);

/** « tu es fatiguée » → { sujet, clitiques, verbe, reste } à la première personne ; null si le verbe n'est pas connu. */
function decoupe(s) {
  let t = String(s || '').trim().replace(/^est[- ]ce (que |qu')/i, '');
  const inv = t.match(fin(`^(ne |n')?(te |t'|y |en |l'|le |la |les )?([${L}]+)[- ]tu(?![${L}])\\s*(.*)$`));
  if (inv && VERBES[inv[3].toLowerCase()]) t = `tu ${inv[1] || ''}${inv[2] || ''}${inv[3]} ${inv[4]}`.trim();
  const m = t.replace(/^t'(?=(as|es|aimes|aimerais|étais|avais|attends|entends|écoutes) )/i, 'tu ').match(fin(`^tu (ne |n')?(te |t')?((?:y |en |l'|le |la |les )*)([${L}]+)(?: (.*))?$`));
  if (!m || !VERBES[m[4].toLowerCase()]) return null;
  return { non: !!m[1], moi: !!m[2], cl: m[3] || '', verbe: VERBES[m[4].toLowerCase()], reste: retourne(m[5] || '') };
}
function assemble({ moi, cl, verbe, reste }, non = '') {
  const suite = `${cl}${verbe}`, av = moi ? (voyelle(suite) ? "m'" : 'me ') + suite : suite;
  const tete = non ? (voyelle(av) ? "je n'" : 'je ne ') + av + ' ' + non : (voyelle(av) ? "j'" : 'je ') + av;
  return (tete + (reste ? ' ' + reste : '')).replace(/\s+/g, ' ').trim();
}
/** Une phrase dite à l'enfant, redite par lui : « tu veux encore jouer » → « je veux encore jouer ». Inchangée si on n'est pas sûr. */
export function enJe(s) {
  const d = decoupe(s);
  return d && !d.non ? assemble(d) : s;
}

/** Après « ne … pas » : « du jus » → « de jus », « un ami » → « d'ami », « mangé des pâtes » → « mangé de pâtes ». */
const sansPartitif = (r) => r.replace(/^(encore |[\p{L}]+(?:é|i|u|is|it) )?(du|de la|des|un|une) (?=[aeiouyhâéèêîôû])/iu, "$1d'").replace(/^(encore |[\p{L}]+(?:é|i|u|is|it) )?(du|de la|des|un|une) /iu, '$1de ').replace(/^(encore |[\p{L}]+(?:é|i|u|is|it) )?de l'/iu, "$1d'");

/** Oui ou non en une phrase entière : « Tu veux du jus ? » → { oui: « Oui, je veux du jus. », non: « Non, je ne veux pas de jus. » }. null : on ne sait pas. */
export function ouiNon(q) {
  let nue = question(q).replace(/\s*\?$/, '').replace(/^est[- ]ce (que |qu')/, '');
  // « Il y a eu un gros orage cette nuit, tu l'as entendu ? » : la question est à la fin
  const bout = nue.match(/^[^,]+, (?=(tu |t'|c'est |ça ))([^,]+)$/);
  if (bout) nue = bout[2];
  if (typeDe(q) !== 'fermee' || enAnglais(nue) || nue.split(' ').length > 9 || /[,;:]|(?<![\p{L}])(si|quand|parce|qui|où|que)(?![\p{L}])/u.test(nue)) return null;
  const phrase = (o, n) => ({ oui: `Oui, ${o}.`, non: `Non, ${n}.` });
  let m;
  if ((m = nue.match(/^c'(est|était) (.+)$/))) return phrase(`c'${m[1]} ${retourne(m[2])}`, `ce n'${m[1]} pas ${retourne(m[2])}`);
  if ((m = nue.match(fin(`^ça (te |t')?([${L}]+)(?: (.+))?$`)))) {
    const me = m[1] ? (voyelle(m[2]) ? "m'" : 'me ') : '', r = m[3] ? ' ' + retourne(m[3]) : '';
    return phrase(`ça ${me}${m[2]}${r}`, `ça ${me || !voyelle(m[2]) ? 'ne ' : "n'"}${me}${m[2]} pas${r}`);
  }
  if ((m = nue.match(/^on (?!s'|se )(.+)$/))) return phrase(`on ${retourne(m[1])}`, 'je ne veux pas');
  // « La musique est trop forte pour toi ? », « Il y a trop de bruit ? »
  if ((m = nue.match(/^((?:(?:le|la|les|ton|ta|tes|mon|ma|mes) |l')[^,]+?) (est|sont|était|étaient) (.+)$/))) { const s = retourne(m[1]); return phrase(`${s} ${m[2]} ${retourne(m[3])}`, `${s} ${voyelle(m[2]) ? "n'" : 'ne '}${m[2]} pas ${retourne(m[3])}`); }
  if ((m = nue.match(/^il y (a|avait) (.+)$/))) return phrase(`il y ${m[1]} ${retourne(m[2])}`, `il n'y ${m[1]} pas ${sansPartitif(retourne(m[2]))}`);
  const d = decoupe(nue);
  if (!d || d.non) return null;
  const o = assemble(d);
  let r = d.reste, mot = 'pas';
  if (/^(encore|toujours)( |$)/.test(r)) { mot = 'plus'; r = r.replace(/^(encore|toujours) ?/, ''); }
  else if (/^déjà /.test(r)) { mot = 'pas encore'; r = r.replace(/^déjà /, ''); }
  if (/^(veux|voudrais|ai|prends|mange|bois|vois)$/.test(d.verbe)) r = sansPartitif(r);
  return phrase(o, assemble({ ...d, reste: r }, mot));
}

const TETES = new Set(['au', 'aux', 'à', 'de', 'du', 'des', "d'", 'le', 'la', 'les', "l'", 'un', 'une', 'en', 'avec', 'chez', 'dans', 'sur', 'ton', 'ta', 'tes', 'mon', 'ma', 'mes']);

function nettoie(s) {
  s = s.trim().replace(/[?.! ]+$/, '').replace(/^(plutôt|bien)\s+/i, '');
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** « Lina, veux-tu un yaourt au chocolat, à la vanille ou aux fruits ? » → Au chocolat · À la vanille · Aux fruits. */
export function optionsDuChoix(q) {
  // la question sans son habillage, avec ses majuscules d'origine (« chez mamie Josette »)
  const nue = question(q).replace(/\s*\?$/, ''), entiere = String(q || '').replace(/’/g, "'").replace(/\s+/g, ' ').trim(), ou = entiere.toLowerCase().indexOf(nue);
  let s = ou >= 0 ? entiere.slice(ou, ou + nue.length) : nue;
  if (!s) return [];
  s = s.replace(/^[A-ZÀ-Ý][\p{L}-]+\s*,\s*/u, '');
  const m = s.match(/^(.+?)\s+ou\s+(?:bien\s+)?(.+)$/i);
  if (!m) return [];
  const morceaux = m[1].split(',').map((x) => x.trim()).filter(Boolean);
  if (!morceaux.length) return [];
  let premier = morceaux[0];
  if (/ (que|si) /i.test(` ${s} `)) return []; // « tu veux que je lise ou… » : l'IA fera mieux
  const dernier = m[2].trim(), CLAUSE = /^(tu |t'|on |je |j'|c'est |il |elle |est[- ]ce )/i;
  if (CLAUSE.test(dernier)) return unique([...morceaux, dernier].map((x) => nettoie(enJe(x)))); // « tu es fatiguée ou tu veux jouer » : deux phrases entières
  // « tu es contente ou triste », « tu as chaud ou froid » : le verbe vaut pour les deux
  const etre = premier.match(fin(`^(?:est[- ]ce que )?(?:tu |t')(es|as) ([${L}-]+)$`)) || premier.match(fin(`^(es|as)[- ]tu ([${L}-]+)$`));
  if (etre && !ARTICLE_OU_PREP.test(dernier)) { const v = etre[1].toLowerCase() === 'es' ? 'je suis ' : "j'ai "; return unique([etre[2], ...morceaux.slice(1), dernier].map((x) => nettoie(v + retourne(x)))); }
  const mv = premier.match(/(?:veux|préfères|prends|choisis|aimes|voudrais|plutôt|veux-tu|tu veux|préfères-tu|tu préfères|voulez-vous|est-ce que)\s+(?:tu\s+|vous\s+)?(?:veux\s+|préfères\s+)?(.+)$/i);
  if (mv) premier = mv[1].trim();
  premier = premier.replace(/^(c'est|c'était)\s+/i, '');
  const mots = premier.split(' '), bas = (i) => mots[i].toLowerCase().replace(/^l'.*/, "l'");
  if (morceaux.length >= 2 || (ARTICLE_OU_PREP.test(dernier) && (PREP.test(dernier) || !ARTICLE_OU_PREP.test(premier)))) {
    // « un yaourt au chocolat, à la vanille ou aux fruits », « on va au parc ou à la piscine » : on garde ce qui change
    let coupe = -1;
    for (let i = mots.length - 2; i >= 1; i--) if (TETES.has(bas(i)) && (morceaux.length >= 2 || !PREP.test(dernier) || PREP.test(mots[i] + ' '))) { coupe = i; break; }
    while (coupe > 1 && TETES.has(bas(coupe - 1))) coupe--;
    if (coupe > 0) premier = mots.slice(coupe).join(' ');
  }
  return unique([premier, ...morceaux.slice(1), dernier].map((x) => nettoie(retourne(x))));
}

const PREP = /^(au|aux|à|avec|chez|dans|sur|en) /i, ARTICLE_OU_PREP = /^((au|aux|à|avec|chez|dans|sur|en|du|de|des|le|la|les|un|une|ton|ta|tes|mon|ma|mes) |l'|d')/i;
function unique(res) {
  const vus = new Set();
  return res.filter(Boolean).filter((x) => { const k = x.toLowerCase(); if (vus.has(k)) return false; vus.add(k); return true; }).slice(0, 6);
}

/** Le moment de la journée (pour les réponses et pour « Ma journée »). */
export function momentDe(h) {
  if (h < 11) return 'matin';
  if (h < 14) return 'midi';
  if (h < 18) return 'apres-midi';
  return 'soir';
}

/** « Les deux » seulement quand ça se peut : à manger, à boire, deux personnes. Ni deux pulls, ni « seul ou avec un copain », ni « maintenant ou après ». */
const lesDeux = (q, options) => !/^c'(est|était) /i.test(question(q)) && !/(^| )(mets|prends|mettre|enfiles?|habilles?|vas|va|aller|pars|es|sens) |[- ]tu (vas|es) /.test(question(q) + ' ')
  && (options.every((o) => /^(du |de la |de l'|des |un |une |d')/i.test(o)) || options.every((o) => /^(avec )?(papa|maman|mamie|papi|papy|tonton|tata|nounou)$/i.test(o)))
  && !options.some((o) => /^(un |une |des |du )?(pull|veste|manteau|gilet|robe|jupe|pantalon|short|pyjama|chaussures|bottes|baskets|sandales|bonnet|casquette|matin|soir)( |$)/i.test(o));

// « Comment tu te sens ? », « Comment s'est passée ta journée ? » : des façons d'aller, pas des jeux. (Les mêmes règles que Suggest.cs.)
const SENS = /comment (ça va|(est-ce que )?tu (vas|te sens|es)( |\?|$)|te sens-tu|vas-tu|es-tu)|(te sens|vas|es) comment( |\?|$)|(que|qu'est-ce que tu|tu) ressens/, BILAN = /comment (ça )?s'est passée?|ça s'est passé comment|(c'était|était) comment( |\?|$)|comment (c'était|était)/;

/** Sans IA : des réponses selon le type deviné et l'heure. */
export function reponsesDevinees(q, heure = new Date().getHours()) {
  const dit = String(q || '').toLowerCase().replace(/’/g, "'"), type = SENS.test(dit) || BILAN.test(dit) ? 'ouverte' : typeDe(q);
  const l = [];
  const add = (t, e, phrase) => l.push(R(t, '', e, phrase));
  if (type === 'choix') {
    const options = optionsDuChoix(q);
    if (options.length >= 2) { options.forEach((o) => add(o, '👉')); if (options.length === 2 && lesDeux(q, options)) add('Les deux', '🤲'); }
    else { add('Oui', '✅'); add('Non', '❌'); }
    l.push(AUTRE());
  } else if (type === 'ouverte') {
    const t = String(q || '').toLowerCase();
    if (BILAN.test(dit)) { add("C'était bien", '😊'); add('Je me suis amusée', '🥳'); add('Je suis fatiguée', '😴'); add('Pas bien', '🙁', "Ce n'était pas bien"); add("J'étais triste", '😢'); l.push(AUTRE()); }
    else if (SENS.test(dit)) { add('Contente', '🥳', 'Je suis contente'); add('Bien', '😊', 'Ça va bien'); add('Fatiguée', '😴', 'Je suis fatiguée'); add('Triste', '😢', 'Je suis triste'); add("J'ai mal", '🤕'); add('Pas bien', '🙁', 'Ça ne va pas'); }
    else if (/(^| )avec qui( |$|\?)/.test(t)) { add('Papa', '👨'); add('Maman', '👩'); add('Mamie', '👵'); add('Papi', '👴'); add('Toute seule', '🙋'); }
    else if (/mang|goûter|gouter|repas|dîner|diner|déjeun|dejeun|petit[- ]déj/.test(t)) {
      const repas = /dîner|diner|(?<!petit[- ])déj|soir|midi/.test(t);
      const matin = /petit[- ]déj|matin/.test(t) || (heure < 10 && !repas && !/goûter|gouter/.test(t));
      const gouter = /goûter|gouter/.test(t) || (heure >= 15 && heure < 18 && !repas && !matin);
      if (matin) { add('Une tartine', '🍞'); add('Des céréales', '🥣'); add('Un chocolat chaud', '☕'); add('Une banane', '🍌'); add('Un yaourt', '🥛'); }
      else if (gouter) { add('Une compote', '🍎'); add('Un gâteau', '🍪'); add('Un pain au chocolat', '🥐'); add('Un yaourt', '🥣'); add('Un fruit', '🍓'); }
      else { add('Des pâtes', '🍝'); add('De la purée', '🥔'); add('Du poulet', '🍗'); add('Un yaourt', '🥣'); add('Une compote', '🍎'); }
      l.push(AUTRE());
    } else if (/boire|soif|bois|as bu/.test(t)) { add("De l'eau", '💧'); add('Du jus', '🧃'); add('Du lait', '🥛'); add('Un chocolat', '☕'); l.push(AUTRE()); }
    else if (/(^|[^\p{L}])(mal|bobo|douleur)([^\p{L}]|$)/u.test(t)) {
      add('La tête', '🤕', "J'ai mal à la tête"); add('Le ventre', '🤢', "J'ai mal au ventre"); add('La jambe', '🦵', "J'ai mal à la jambe");
      add('Le bras', '💪', "J'ai mal au bras"); add('Les dents', '🦷', "J'ai mal aux dents"); add('Nulle part', '🙂', "Je n'ai mal nulle part");
    } else if (/(^|[^\p{L}])(qui|avec qui)([^\p{L}]|$)/u.test(t)) { add('Papa', '👨'); add('Maman', '👩'); add('Mamie', '👵'); add('Papi', '👴'); add('Personne', '🙅'); }
    else if (/(^|[^\p{L}])où([^\p{L}]|$)|aller/u.test(t)) { add('Dehors', '🌳'); add('Dans ma chambre', '🛏️'); add('Au parc', '🛝'); add('Chez mamie', '🏡'); add('Nulle part', '🏠'); }
    else if (/raconte|explique/.test(t)) { add("J'ai joué", '🎮'); add("J'ai mangé", '🍽️'); add("J'ai dessiné", '🎨'); add("J'ai vu les copains", '🧒'); add("C'était bien", '😊'); l.push(AUTRE()); }
    else if (/jou(é|er|es) à quoi|à quoi .*jou/.test(t)) { add('Au ballon', '⚽'); add('Aux cubes', '🧱'); add('À la poupée', '🪆'); add('Aux petites voitures', '🚗'); add('Dehors', '🌳'); l.push(AUTRE()); }
    else if (/as (regardé|vu)/.test(t)) { add('Un dessin animé', '📺'); add('Un livre', '📖'); add('Des photos', '🖼️'); add('Des animaux', '🐶'); add('Les copains', '🧒'); l.push(AUTRE()); }
    else { add('Jouer', '🎮'); add('Une histoire', '📖'); add('De la musique', '🎵'); add('Dehors', '🌳'); add('Un câlin', '🤗'); l.push(AUTRE()); }
  } else if (type === 'consigne') { add("D'accord", '👍'); add('Non', '❌'); add('Attends', '✋'); }
  else if (type === 'fermee') { add('Oui', '✅'); add('Non', '❌'); add('Je ne sais pas', '🤷'); }
  else { add("D'accord", '👍'); add('Encore', '🔁'); add("Je t'aime", '❤️'); }
  return { type, reponses: l };
}

/** Après une réponse de l'enfant : ce qu'il pourrait dire ensuite. */
export function rebonds() {
  return [R('Encore', 'encore', '🔁'), R('Et toi ?', 'toi', '👉'), R('Pourquoi ?', 'pourquoi', '❓'), R('Maintenant !', 'maintenant', '⚡'), R('Avec toi', 'ensemble', '🤝'), R("Je t'aime", 'amour', '❤️')];
}

/** « Je veux dire… » sans IA : des envies plausibles selon le lieu et l'heure. */
export function jeVeuxDire(lieu = 'maison', heure = new Date().getHours()) {
  const l = [];
  const add = (t, mot, e) => l.push(R(t, mot, e));
  if (lieu === 'ecole') {
    add('Je veux aller aux toilettes', 'toilettes', '🚽'); add("J'ai mal", 'douleur', '🤕'); add('Je veux jouer avec un copain', 'ami', '🧒'); add("J'ai soif", 'boire', '💧');
    add('Je suis fatiguée', 'fatigue', '😴'); add('Maman arrive quand ?', 'maman', '👩'); add('On fait quoi après ?', 'après', '⏭️');
  } else if (lieu === 'voiture') {
    add('On arrive quand ?', 'voiture', '🚗'); add('Je veux de la musique', 'musique', '🎵'); add("J'ai soif", 'boire', '💧'); add("J'ai mal au ventre", 'ventre', '🤢');
    add('Je veux mon doudou', 'peluche', '🧸'); add('On va où ?', 'où', '🗺️');
  } else if (lieu === 'dehors') {
    add('Je veux aller au parc', 'parc', '🛝'); add('Je veux un câlin', 'câlin', '🤗'); add("J'ai froid", 'froid', '🥶'); add("J'ai soif", 'boire', '💧');
    add('Je veux rentrer', 'maison', '🏠'); add('Regarde !', 'regarder', '👀'); add('On fait quoi après ?', 'après', '⏭️');
  } else {
    if (heure < 11) { add("J'ai faim", 'manger', '🍞'); add('Je veux un câlin', 'câlin', '🤗'); add('Je veux jouer', 'jouer', '🎮'); add('Je veux regarder un dessin animé', 'télévision', '📺'); }
    else if (heure >= 15 && heure < 18) { add('Je veux mon goûter', 'goûter', '🍪'); add("J'ai soif", 'boire', '💧'); add('Je veux jouer dehors', 'jardin', '🌳'); add('Je veux une histoire', 'livre', '📖'); }
    else if (heure >= 18) { add('Je suis fatiguée', 'fatigue', '😴'); add('Je veux mon doudou', 'peluche', '🧸'); add('Je veux une histoire', 'livre', '📖'); add('Je veux un câlin', 'câlin', '🤗'); }
    else { add('Je veux jouer', 'jouer', '🎮'); add("J'ai soif", 'boire', '💧'); add('Je veux un câlin', 'câlin', '🤗'); add('Je veux de la musique', 'musique', '🎵'); }
    add("J'ai mal", 'douleur', '🤕'); add('Je veux aller aux toilettes', 'toilettes', '🚽'); add('Tu viens jouer avec moi ?', 'jouer', '🤝');
  }
  l.push(AUTRE());
  return l;
}

/** La rangée du bas, toujours au même endroit. */
export function rangeeDeBase() {
  return [R('Oui', 'oui', '✅', 'Oui !'), R('Non', 'non', '❌', 'Non !'), R('Encore', 'encore', '🔁', "Encore ! J'en veux encore !"), R('Fini', 'fini', '🏁', "C'est fini."), R('Pas ça', '', '🙅', "Non, pas ça. Je veux dire autre chose.")];
}

/** « Mes mots » au départ : la famille les change (photos, prénoms). */
export function mesMotsDeDepart() {
  return [R('Maman', 'maman', '👩'), R('Papa', 'papa', '👨'), R('Mon doudou', 'peluche', '🧸'), R('Un câlin', 'câlin', '🤗', 'Je veux un câlin'),
    R("Je t'aime", 'amour', '❤️'), R('Aide-moi', 'aider', '🙋', "Aide-moi, s'il te plaît"), R('Arrête', 'stop', '✋', 'Arrête !'), R('Merci', 'merci', '🙏')];
}

const T = (cle, nom, emoji, mot, mots) => ({ cle, nom, emoji, mot, mots: mots.map((m) => R(m[0], m[1], m[2])) });

/** 💭 « Autre chose » : les grilles par thème. */
export const THEMES = [
  T('manger', 'Manger', '🍽️', 'manger', [['Du pain', 'pain', '🍞'], ['Une tartine', 'tartine', '🍞'], ['Des céréales', 'céréales', '🥣'], ['Un yaourt', 'yaourt', '🥛'], ['Une compote', 'compote', '🍎'],
    ['Une banane', 'banane', '🍌'], ['Une pomme', 'pomme', '🍎'], ['Des fraises', 'fraise', '🍓'], ['Du raisin', 'raisin', '🍇'], ['Une clémentine', 'mandarine', '🍊'],
    ['Un gâteau', 'gâteau', '🍰'], ['Un biscuit', 'biscuit', '🍪'], ['Du chocolat', 'chocolat', '🍫'], ['Une glace', 'glace', '🍦'], ['Des bonbons', 'bonbon', '🍬'],
    ['Des pâtes', 'pâtes', '🍝'], ['Du riz', 'riz', '🍚'], ['Des frites', 'frites', '🍟'], ['De la purée', 'purée', '🥔'], ['Du poulet', 'poulet', '🍗'],
    ['Du poisson', 'poisson', '🐟'], ['Du jambon', 'jambon', '🥓'], ['Du fromage', 'fromage', '🧀'], ['Un œuf', 'œuf', '🥚'], ['Une pizza', 'pizza', '🍕'],
    ['De la soupe', 'soupe', '🍲'], ['Des légumes', 'légumes', '🥕'], ['Des carottes', 'carotte', '🥕'], ['Des petits pois', 'petit pois', '🟢'], ['Une crêpe', 'crêpe', '🥞'],
    ["J'ai faim", 'faim', '😋'], ["Je n'ai plus faim", 'fini', '🙅'], ['Encore', 'encore', '🔁'], ["C'est bon", 'bon', '😋'], ["Je n'aime pas", 'ne pas aimer', '🙁']]),
  T('boire', 'Boire', '🥤', 'boire', [["De l'eau", 'eau', '💧'], ['Du lait', 'lait', '🥛'], ['Un jus de pomme', 'jus de pomme', '🧃'], ["Un jus d'orange", "jus d'orange", '🍊'], ['Un chocolat chaud', 'chocolat chaud', '☕'],
    ['Un sirop', 'sirop', '🧃'], ['Une tisane', 'tisane', '🍵'], ['Un smoothie', 'smoothie', '🥤'], ['Avec une paille', 'paille', '🥤'], ['Dans mon verre', 'verre', '🥛'],
    ['Dans mon biberon', 'biberon', '🍼'], ['Chaud', 'chaud', '🔥'], ['Froid', 'froid', '🧊'], ["J'ai soif", 'soif', '💧'], ['Encore', 'encore', '🔁'], ["Je n'ai plus soif", 'fini', '🙅']]),
  T('gens', 'Les gens', '👪', 'famille', [['Maman', 'maman', '👩'], ['Papa', 'papa', '👨'], ['Mamie', 'grand-mère', '👵'], ['Papi', 'grand-père', '👴'], ['Mon frère', 'frère', '👦'], ['Ma sœur', 'sœur', '👧'],
    ['Le bébé', 'bébé', '👶'], ['Tonton', 'oncle', '🧔'], ['Tata', 'tante', '👩‍🦰'], ['Mon cousin', 'cousin', '🧒'], ['Ma cousine', 'cousine', '👧'], ['La nounou', 'nounou', '👩‍🍼'],
    ['La maîtresse', 'maîtresse', '👩‍🏫'], ['Mon AESH', 'accompagnante', '🧑‍🤝‍🧑'], ['Un copain', 'ami', '🧒'], ['Une copine', 'amie', '👧'], ['Le docteur', 'médecin', '🩺'], ['La kiné', 'kinésithérapeute', '💪'],
    ["L'orthophoniste", 'orthophoniste', '🗣️'], ['Le chien', 'chien', '🐶'], ['Le chat', 'chat', '🐱'], ['Tout le monde', 'tous', '👥'], ['Personne', 'personne', '🚫'], ['Moi', 'moi', '🙋']]),
  T('lieux', 'Aller où ?', '🏠', 'aller', [['À la maison', 'maison', '🏠'], ['Dans ma chambre', 'chambre', '🛏️'], ['Au salon', 'salon', '🛋️'], ['À la cuisine', 'cuisine', '🍳'], ['Au lit', 'lit', '🛏️'], ['Aux toilettes', 'toilettes', '🚽'],
    ['Dans le bain', 'bain', '🛁'], ['Au jardin', 'jardin', '🌳'], ['Dehors', 'dehors', '🌤️'], ['Au parc', 'parc', '🛝'], ["À l'école", 'école', '🏫'], ['Chez mamie', 'grand-mère', '👵'],
    ['Chez papi', 'grand-père', '👴'], ['À la piscine', 'piscine', '🏊'], ['Au magasin', 'magasin', '🛒'], ['En voiture', 'voiture', '🚗'], ['À la plage', 'plage', '🏖️'], ['Dans la forêt', 'forêt', '🌲'],
    ['Au manège', 'manège', '🎠'], ['À la bibliothèque', 'bibliothèque', '📚'], ['Au restaurant', 'restaurant', '🍽️'], ['Chez le docteur', 'médecin', '🩺'], ['Au cinéma', 'cinéma', '🎬'], ['Je veux rester ici', 'rester', '🧍']]),
  T('ressens', 'Je ressens', '😊', 'émotion', [['Je suis contente', 'content', '😄'], ['Je suis triste', 'triste', '😢'], ['Je suis en colère', 'colère', '😠'], ["J'ai peur", 'peur', '😨'], ['Je suis fatiguée', 'fatigue', '😴'], ["J'ai sommeil", 'dormir', '🌙'],
    ["Je m'ennuie", 'ennui', '😐'], ['Je suis fière', 'fier', '😎'], ["C'est rigolo", 'rire', '😂'], ['Je suis surprise', 'surprise', '😲'], ["J'ai honte", 'honte', '😳'], ['Je suis calme', 'calme', '😌'],
    ["J'ai mal", 'douleur', '🤕'], ["J'ai chaud", 'chaud', '🥵'], ["J'ai froid", 'froid', '🥶'], ['Je suis malade', 'malade', '🤒'], ["J'ai envie de pleurer", 'pleurer', '😭'], ["Je t'aime", 'amour', '❤️'],
    ['Je veux un câlin', 'câlin', '🤗'], ['Je veux être tranquille', 'tranquille', '🤫'], ["C'est trop fort", 'bruit', '🙉'], ['Je ne sais pas', 'ne pas savoir', '🤷'], ['Ça va', 'bien', '🙂'], ['Ça ne va pas', 'mal', '🙁']]),
  T('faire', 'Faire', '🎮', 'jouer', [['Je veux jouer', 'jouer', '🎮'], ['Je veux dessiner', 'dessiner', '✏️'], ['Je veux peindre', 'peindre', '🎨'], ['Une histoire', 'livre', '📖'], ['Regarder la télé', 'télévision', '📺'], ['De la musique', 'musique', '🎵'],
    ['Danser', 'danser', '💃'], ['Chanter', 'chanter', '🎤'], ['Des bulles', 'bulles de savon', '🫧'], ['Jouer dehors', 'jardin', '🌳'], ['Faire du vélo', 'vélo', '🚲'], ['Me balancer', 'balançoire', '🛝'],
    ['Dormir', 'dormir', '😴'], ['Prendre le bain', 'bain', '🛁'], ['Cuisiner', 'cuisiner', '👩‍🍳'], ['Un puzzle', 'puzzle', '🧩'], ['La tablette', 'tablette', '📱'], ['Regarder des photos', 'photo', '🖼️'],
    ["Jouer à l'eau", 'eau', '💦'], ['Un jeu', 'jeu', '🎲'], ['Me promener', 'promenade', '🚶'], ['Me reposer', 'repos', '🛋️'], ['Rien', 'rien', '🚫']]),
  T('jouets', 'Les jouets', '🧸', 'jouet', [['Mon doudou', 'peluche', '🧸'], ['Ma poupée', 'poupée', '🪆'], ['Le ballon', 'ballon', '⚽'], ['Les cubes', 'cubes', '🧱'], ['Les briques', 'briques', '🧱'], ['La voiture', 'petite voiture', '🚗'],
    ['Le train', 'train', '🚂'], ['La dînette', 'dînette', '🍽️'], ['Les crayons', 'crayon', '🖍️'], ['La pâte à modeler', 'pâte à modeler', '🟣'], ['Les bulles', 'bulles de savon', '🫧'], ['Le tambour', 'tambour', '🥁'],
    ['Le xylophone', 'xylophone', '🎹'], ['Le livre', 'livre', '📖'], ['Le puzzle', 'puzzle', '🧩'], ['La trottinette', 'trottinette', '🛴'], ['Le toboggan', 'toboggan', '🛝'], ['Le trampoline', 'trampoline', '🤸'],
    ['Les animaux', 'animaux', '🐘'], ['Le déguisement', 'déguisement', '🎭'], ['Les gommettes', 'gommettes', '⭐'], ['Le tricycle', 'tricycle', '🚲'], ['Les perles', 'perles', '📿'], ['Mon jouet préféré', 'jouet', '💖']]),
  T('corps', 'Mon corps', '🤕', 'corps', [["J'ai mal à la tête", 'tête', '🤕'], ["J'ai mal au ventre", 'ventre', '🤢'], ["J'ai mal aux dents", 'dent', '🦷'], ["J'ai mal à l'oreille", 'oreille', '👂'], ["J'ai mal à la gorge", 'gorge', '😷'], ["J'ai mal au bras", 'bras', '💪'],
    ["J'ai mal à la jambe", 'jambe', '🦵'], ["J'ai mal à la main", 'main', '✋'], ["J'ai mal au pied", 'pied', '🦶'], ["J'ai mal au dos", 'dos', '🧍'], ["J'ai mal au genou", 'genou', '🦵'], ["J'ai mal aux yeux", 'œil', '👁️'],
    ["J'ai mal au nez", 'nez', '👃'], ["J'ai mal à la bouche", 'bouche', '👄'], ["J'ai mal aux fesses", 'fesses', '🍑'], ['Je veux aller aux toilettes', 'toilettes', '🚽'], ['Je suis mouillée', 'mouillé', '💧'], ['Ça gratte', 'gratter', '🖐️'],
    ["J'ai envie de vomir", 'vomir', '🤮'], ["J'ai le hoquet", 'hoquet', '😮'], ["J'ai le nez bouché", 'rhume', '🤧'], ['Je veux un pansement', 'pansement', '🩹'], ['Je veux un médicament', 'médicament', '💊'], ['Ça va mieux', 'mieux', '🙂']]),
  T('ecole', "L'école", '🏫', 'école', [['La maîtresse', 'maîtresse', '👩‍🏫'], ['Les copains', 'ami', '🧒'], ['La récré', 'récréation', '🛝'], ['La cantine', 'cantine', '🍽️'], ['La sieste', 'sieste', '😴'], ['La peinture', 'peinture', '🎨'],
    ['Les chansons', 'chanson', '🎵'], ['Le dessin', 'dessin', '✏️'], ['La cour', 'cour', '🏫'], ['Le cartable', 'cartable', '🎒'], ['La motricité', 'gymnastique', '🤸'], ['Les livres', 'livre', '📚'],
    ['La pâte à modeler', 'pâte à modeler', '🟣'], ['Les comptines', 'comptine', '🎶'], ['Le bus', 'bus', '🚌'], ['Mon AESH', 'accompagnante', '🧑‍🤝‍🧑'], ['Les ateliers', 'atelier', '✂️'], ['Le goûter', 'goûter', '🍪'],
    ['La bibliothèque', 'bibliothèque', '📖'], ["Un copain m'a embêtée", 'dispute', '😠'], ["J'ai bien travaillé", 'bravo', '⭐'], ['Je veux y aller', 'école', '🏫'], ['Je ne veux pas y aller', 'non', '🙅'], ['Je veux rentrer', 'maison', '🏠']]),
  T('habits', 'Les habits', '👕', 'vêtement', [['Le pull', 'pull', '🧥'], ['Le tee-shirt', 'tee-shirt', '👕'], ['Le pantalon', 'pantalon', '👖'], ['La robe', 'robe', '👗'], ['La jupe', 'jupe', '👗'], ['Le manteau', 'manteau', '🧥'],
    ['Les chaussures', 'chaussures', '👟'], ['Les bottes', 'bottes', '👢'], ['Les chaussettes', 'chaussettes', '🧦'], ['Le bonnet', 'bonnet', '🧢'], ["L'écharpe", 'écharpe', '🧣'], ['Les gants', 'gants', '🧤'],
    ['Le pyjama', 'pyjama', '🛏️'], ['La culotte', 'culotte', '🩲'], ['Le gilet', 'gilet', '🧥'], ['La casquette', 'casquette', '🧢'], ['Les lunettes', 'lunettes', '👓'], ['Le maillot de bain', 'maillot de bain', '🩱'],
    ['Le bavoir', 'bavoir', '🍼'], ['La couche', 'couche', '👶'], ["J'ai trop chaud", 'chaud', '🥵'], ["J'ai froid", 'froid', '🥶'], ['Ça me serre', 'serré', '😣'], ['Je veux me changer', 'changer', '🔁']]),
  T('animaux', 'Les animaux', '🐱', 'animal', [['Le chat', 'chat', '🐱'], ['Le chien', 'chien', '🐶'], ['Le lapin', 'lapin', '🐰'], ['Le cheval', 'cheval', '🐴'], ['La poule', 'poule', '🐔'], ['La vache', 'vache', '🐮'],
    ['Le mouton', 'mouton', '🐑'], ['Le cochon', 'cochon', '🐷'], ['Le canard', 'canard', '🦆'], ["L'oiseau", 'oiseau', '🐦'], ['Le poisson', 'poisson', '🐟'], ['Le papillon', 'papillon', '🦋'],
    ['La coccinelle', 'coccinelle', '🐞'], ['Le lion', 'lion', '🦁'], ["L'éléphant", 'éléphant', '🐘'], ['La girafe', 'girafe', '🦒'], ['Le singe', 'singe', '🐵'], ["L'ours", 'ours', '🐻'],
    ['La tortue', 'tortue', '🐢'], ['La grenouille', 'grenouille', '🐸'], ["L'escargot", 'escargot', '🐌'], ['Le dinosaure', 'dinosaure', '🦕'], ['La licorne', 'licorne', '🦄'], ['Le loup', 'loup', '🐺']]),
  T('dehors', 'Dehors', '🌳', 'nature', [['Le soleil', 'soleil', '☀️'], ['La pluie', 'pluie', '🌧️'], ['La neige', 'neige', '❄️'], ['Le vent', 'vent', '🌬️'], ['Les nuages', 'nuage', '☁️'], ["L'arc-en-ciel", 'arc-en-ciel', '🌈'],
    ['Les arbres', 'arbre', '🌳'], ['Les fleurs', 'fleur', '🌸'], ["L'herbe", 'herbe', '🌿'], ['Les feuilles', 'feuille', '🍂'], ['Les cailloux', 'caillou', '🪨'], ['Le sable', 'sable', '🏖️'],
    ['La mer', 'mer', '🌊'], ['La rivière', 'rivière', '🏞️'], ['La montagne', 'montagne', '⛰️'], ['La lune', 'lune', '🌙'], ['Les étoiles', 'étoile', '⭐'], ['Le bateau', 'bateau', '⛵'],
    ['Les flaques', 'flaque', '💦'], ['La balançoire', 'balançoire', '🛝'], ['Le toboggan', 'toboggan', '🛝'], ['Le vélo', 'vélo', '🚲'], ['La poussette', 'poussette', '👶'], ['Je veux sortir', 'sortir', '🚪']]),
  T('quand', 'Quand ?', '⏰', 'temps', [['Maintenant', 'maintenant', '👉'], ['Tout de suite', 'vite', '⚡'], ['Après', 'après', '⏭️'], ['Plus tard', 'plus tard', '⏰'], ['Encore un peu', 'un peu', '🤏'], ['Ce soir', 'soir', '🌆'],
    ['Demain', 'demain', '📅'], ['Après le dodo', 'dormir', '😴'], ['Après manger', 'manger', '🍽️'], ["Après l'école", 'école', '🏫'], ['Ce week-end', 'week-end', '🎉'], ['À midi', 'midi', '🕛'],
    ['Jamais', 'jamais', '🚫'], ['Tout le temps', 'toujours', '♾️'], ['Pas encore', 'attendre', '✋'], ['Vite', 'vite', '🏃'], ['Doucement', 'doucement', '🐢'], ["C'est fini", 'fini', '🏁']]),
  T('demande', 'Je demande', '❓', 'question', [['Et toi ?', 'toi', '👉'], ['Pourquoi ?', 'pourquoi', '❓'], ["C'est quand ?", 'quand', '⏰'], ['On va où ?', 'où', '🗺️'], ['Qui vient ?', 'qui', '👥'], ["C'est quoi ?", 'quoi', '❔'],
    ['Tu restes avec moi ?', 'rester', '🤝'], ['On y va ?', 'aller', '🚶'], ["Tu m'aides ?", 'aide', '🙋'], ['Je peux ?', 'pouvoir', '🙏'], ['Raconte-moi', 'raconter', '📣'], ['Montre-moi', 'montrer', '👀'],
    ['On fait quoi après ?', 'après', '⏭️'], ['Maman arrive quand ?', 'maman', '👩'], ['Où est papa ?', 'papa', '👨'], ["C'est bientôt fini ?", 'fini', '🏁'], ['Encore une fois ?', 'encore', '🔁'], ['Tu viens jouer ?', 'jouer', '🎮'],
    ["Qu'est-ce qu'on mange ?", 'repas', '🍽️'], ['Tu es fâchée ?', 'colère', '😠'], ["Tu m'aimes ?", 'amour', '❤️'], ["C'est pour moi ?", 'cadeau', '🎁'], ['On peut sortir ?', 'dehors', '🌳'], ["Je t'écoute", 'écouter', '👂']]),
  T('fetes', 'Les fêtes', '🎉', 'fête', [['Noël', 'Noël', '🎄'], ['Le sapin', 'sapin de Noël', '🎄'], ['Le Père Noël', 'Père Noël', '🎅'], ['Les cadeaux', 'cadeau', '🎁'], ['Mon anniversaire', 'anniversaire', '🎂'], ['Les bougies', 'bougie', '🕯️'],
    ['Le gâteau', 'gâteau', '🍰'], ['Les ballons', 'ballon de baudruche', '🎈'], ['Un déguisement', 'déguisement', '🎭'], ['La musique', 'musique', '🎵'], ['Danser', 'danser', '💃'], ['Les copains', 'ami', '🧒'],
    ['Le cinéma', 'cinéma', '🎬'], ['Le zoo', 'zoo', '🦁'], ['La ferme', 'ferme', '🐄'], ['Le manège', 'manège', '🎠'], ['Le marché', 'marché', '🛒'], ['Le train', 'train', '🚂'],
    ['La piscine', 'piscine', '🏊'], ['Les vacances', 'vacances', '🏖️'], ['Un pique-nique', 'pique-nique', '🧺'], ["Les feux d'artifice", "feu d'artifice", '🎆'], ['Pâques', 'Pâques', '🐣'], ['Halloween', 'Halloween', '🎃']]),
  T('couleurs', 'Les couleurs', '🎨', 'couleur', [['Rouge', 'rouge', '🔴'], ['Bleu', 'bleu', '🔵'], ['Jaune', 'jaune', '🟡'], ['Vert', 'vert', '🟢'], ['Rose', 'rose', '🩷'], ['Violet', 'violet', '🟣'],
    ['Orange', 'orange', '🟠'], ['Noir', 'noir', '⚫'], ['Blanc', 'blanc', '⚪'], ['Marron', 'marron', '🟤'], ['Gris', 'gris', '🩶'], ['Doré', 'doré', '⭐'],
    ['Un rond', 'cercle', '⭕'], ['Un carré', 'carré', '🟥'], ['Un triangle', 'triangle', '🔺'], ['Une étoile', 'étoile', '⭐'], ['Un cœur', 'cœur', '❤️'], ['Grand', 'grand', '🐘'],
    ['Petit', 'petit', '🐜'], ['Beaucoup', 'beaucoup', '🔢'], ['Un peu', 'un peu', '🤏'], ['Pareil', 'pareil', '🟰'], ['Pas pareil', 'différent', '↔️'], ['Celui-là', 'celui-là', '👉']]),
];

// L'accord pour un garçon : les mots sont écrits au féminin, comme dans l'application.
const MASCULIN = [
  [/\bcontente\b/g, 'content'], [/\bContente\b/g, 'Content'], [/\bfatiguée\b/g, 'fatigué'], [/\bFatiguée\b/g, 'Fatigué'],
  [/(suis (?:déjà |bien )?)(sortie|partie|venue)(?![\p{L}])/gu, (_, a, m) => a + m.slice(0, -1)], [/\bfière\b/g, 'fier'], [/\bmouillée\b/g, 'mouillé'], [/\bembêtée\b/g, 'embêté'], [/\bprête\b/g, 'prêt'], [/\btoute seule\b/g, 'tout seul'],
  [/Je suis surprise/g, 'Je suis surpris'], [/Tu es fatiguée/g, 'Tu es fatigué'],
];
export function accorder(texte, genre) {
  if (!texte) return texte;
  if (genre !== 'garcon') // l'IA oublie parfois : « Je suis content » → « contente »
    return texte.replace(/((?:^|[^\p{L}])(?:je suis|j'étais|je serai)(?: (?:très|trop|un peu|si|bien|pas|encore|plus|tellement))* )(content|fatigué|fâché|tombé|allé|allongé|rentré|resté|seul|prêt|inquiet|heureux|excité|énervé|déçu|perdu|surpris|assis|blessé|embêté|mouillé|réveillé)(?![\p{L}])/giu,
      (_, a, m) => a + (m === 'inquiet' ? 'inquiète' : m === 'heureux' ? 'heureuse' : m + 'e'));
  let t = texte.replace(/((?:^|[^\p{L}])(?:suis|serai|étais)(?: (?:très|trop|un peu|déjà|bien|pas|encore|plus|toute|tellement))* \p{L}+é)e(?![\p{L}])/giu, '$1') // « je suis tombée »
    .replace(/((?:^|[^\p{L}])suis(?: (?:très|trop|un peu|bien|pas|plus|tellement))* )(heureuse|curieuse|jalouse|malheureuse)(?![\p{L}])/giu, (_, a, m) => a + m.replace(/se$/, 'x'));
  for (const [rx, v] of MASCULIN) t = t.replace(rx, v);
  return t;
}

const COMMENCE_PAR_PHRASE = /^(je |j'|tu |t'|on |c'est|ça |il |elle |moi|et |pourquoi|où |qui |quand|regarde(?!r)|arrête(?!r)|aide(?!r)|merci|encore|oui|non|d'accord|attends|maintenant|vite|bonjour|au revoir|bravo|super)/i;
const ARTICLE_DEBUT = /^(un |une |des |du |de la |de l'|le |la |les |l'|mon |ma |mes )/i;

/** La phrase dite à voix haute quand l'enfant choisit une case (à la première personne). */
export function phraseDe(c, question) {
  const t = (c.texte || '').trim();
  if (question && /^(oui|non)$/i.test(t)) { const e = ouiNon(question); if (e) return e[t.toLowerCase()]; if (!c.phrase) return t + ' !'; }
  if (c.phrase) return redresser(c.phrase);
  if (!t) return t;
  const q = String(question || '').toLowerCase();
  if (COMMENCE_PAR_PHRASE.test(t) || /[?!]$/.test(t)) return redresser(t);
  const bas = t[0].toLowerCase() + t.slice(1);
  if (/(^|[^\p{L}])(mal|bobo)([^\p{L}]|$)/u.test(q)) {
    const m = bas.match(/^(le |la |les |l')(.+)$/);
    if (m) return "J'ai mal " + ({ 'le ': 'au ', 'la ': 'à la ', 'les ': 'aux ', "l'": "à l'" }[m[1]]) + m[2];
  }
  if (/(^| )c'est /.test(q) && / ou /.test(q) && ARTICLE_DEBUT.test(t)) return "C'est " + bas;
  const juste = repondreJuste(t, question);      // « Tu as mangé quoi ? » : « J'ai mangé des pâtes », pas « Je veux »
  if (juste) return juste;
  if (/(^| )(va|vas|aller) /.test(q + ' ') && /^(au|aux|à|chez|dans|en) /i.test(t)) return 'Je veux aller ' + bas;
  if (/veux|voudrais|préfère|aimerais|envie|mang|boire|bois|goûter|gouter|faire|jouer/.test(q) && (ARTICLE_DEBUT.test(t) || /^[\p{L}-]+(er|ir|re)$/u.test(t))) return 'Je veux ' + bas;
  return t;
}

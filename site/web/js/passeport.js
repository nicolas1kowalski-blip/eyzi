// 🪪 LE PASSEPORT : l'enfant se présente. Un parent ajoute des photos depuis son téléphone et dit qui c'est, ou ce que c'est
// (« ma tante Julie », « la piscine », « mon AESH Sophie ») : cette page range chaque photo au bon endroit et écrit la phrase
// que l'enfant dira. Tout se fait ICI, sans intelligence artificielle : rien n'est envoyé pour être lu ou regardé.
// Une fiche = un paquet chiffré dans le nuage de la famille, « passeport/<fiche>_<date>.enc » : la date la plus récente gagne,
// « .sup » veut dire retirée. Les noms ne resservent jamais, donc rien ne s'écrase entre deux téléphones.
import { lister, lireOctets, deposerOctets, effacerPaquet } from './famille.js';

export const RUBRIQUES = [
  { id: 'moi', nom: 'Moi', emoji: '😊', aide: 'Son portrait, son âge, là où l’on habite.' },
  { id: 'aime', nom: 'J’aime', emoji: '❤️', aide: 'Un jeu, un plat, une musique, un endroit…' },
  { id: 'pas', nom: 'Je n’aime pas', emoji: '🙅', aide: 'Ce qui dérange ou fait peur.' },
  { id: 'famille', nom: 'Ma famille', emoji: '👨‍👩‍👧', aide: 'Papa, maman, les tantes, les oncles, le chat…' },
  { id: 'ecole', nom: 'Mon école', emoji: '🏫', aide: 'L’école, la maîtresse, l’AESH, les copains.' },
  { id: 'aides', nom: 'Ceux qui m’aident', emoji: '🤝', aide: 'La nounou, l’aide de vie, le kiné…' },
  { id: 'comprendre', nom: 'Pour me comprendre', emoji: '💬', aide: 'Comment on dit oui, comment on dit non.' },
];

// Les gens : [clé, rubrique, le mot, « mon/ma », les façons de le dire, le pictogramme, seul ?]
export const GENS = [
  ['papa', 'famille', 'papa', 'mon', 'papa|mon pere', 'papa', 1], ['maman', 'famille', 'maman', 'ma', 'maman|ma mere', 'maman', 1],
  ['demifrere', 'famille', 'demi-frère', 'mon', 'demi[ -]frere', 'frère'], ['demisoeur', 'famille', 'demi-sœur', 'ma', 'demi[ -]s(?:oe|œ)ur', 'sœur'],
  ['beaupere', 'famille', 'beau-père', 'mon', 'beau[ -]pere', 'père'], ['bellemere', 'famille', 'belle-mère', 'ma', 'belle[ -]mere', 'mère'],
  ['frere', 'famille', 'frère', 'mon', '(?:petit |grand )?frere', 'frère'], ['soeur', 'famille', 'sœur', 'ma', '(?:petite |grande )?s(?:oe|œ)ur', 'sœur'],
  ['mamie', 'famille', 'mamie', 'ma', 'mamie|mamy|meme|mamou|nonna|grand[ -]?mere', 'grand-mère'], ['papi', 'famille', 'papi', 'mon', 'papi|papy|pepe|papou|nonno|grand[ -]?pere', 'grand-père'],
  ['tante', 'famille', 'tante', 'ma', 'tante|tata|tatie|tati', 'tante'], ['oncle', 'famille', 'oncle', 'mon', 'oncle|tonton', 'oncle'],
  ['cousine', 'famille', 'cousine', 'ma', 'cousine', 'cousin'], ['cousin', 'famille', 'cousin', 'mon', 'cousin', 'cousin'],
  ['marraine', 'famille', 'marraine', 'ma', 'marraine', 'marraine'], ['parrain', 'famille', 'parrain', 'mon', 'parrain', 'parrain'],
  ['chien', 'famille', 'chien', 'mon', 'chiens?|chienne', 'chien'], ['chat', 'famille', 'chat', 'mon', 'chats?|chatte', 'chat'],
  ['maitresse', 'ecole', 'maîtresse', 'ma', 'maitresse|institutrice|prof', 'maîtresse'], ['maitre', 'ecole', 'maître', 'mon', 'maitre|instituteur', 'professeur'],
  ['aesh', 'ecole', 'AESH', 'mon', 'aesh|a e s h|esh|avs', 'aider'], ['atsem', 'ecole', 'ATSEM', 'mon', 'atsem', 'aider'],
  ['copine', 'ecole', 'copine', 'ma', 'copine|amie', 'amie'], ['copain', 'ecole', 'copain', 'mon', 'copain|ami', 'ami'],
  ['directrice', 'ecole', 'directrice', 'ma', 'directrice', 'directrice'], ['directeur', 'ecole', 'directeur', 'mon', 'directeur', 'directeur'],
  ['nounou', 'aides', 'nounou', 'ma', 'nounou|assistante maternelle|baby[ -]?sitter', 'nounou'],
  ['aidedevie', 'aides', 'aide de vie', 'mon', 'aide de vie|auxiliaire de vie|auxiliaire|aide a domicile|avk', 'aider'],
  ['kine', 'aides', 'kiné', 'mon', 'kine|kinesitherapeute', 'kinésithérapeute'], ['ortho', 'aides', 'orthophoniste', 'mon', 'orthophoniste|ortho', 'orthophoniste'],
  ['psychomot', 'aides', 'psychomotricienne', 'ma', 'psychomotricienne|psychomot', 'psychomotricité'], ['psychomotm', 'aides', 'psychomotricien', 'mon', 'psychomotricien', 'psychomotricité'],
  ['ergo', 'aides', 'ergothérapeute', 'mon', 'ergotherapeute|ergo', 'ergothérapeute'], ['orthoptiste', 'aides', 'orthoptiste', 'mon', 'orthoptiste', 'œil'],
  ['docteure', 'aides', 'docteure', 'ma', 'docteure|doctoresse', 'docteur'], ['docteur', 'aides', 'docteur', 'mon', 'docteur|medecin|pediatre|neurologue|neuropediatre', 'docteur'],
  ['infirmiere', 'aides', 'infirmière', 'mon', 'infirmiere', 'infirmière'], ['infirmier', 'aides', 'infirmier', 'mon', 'infirmier', 'infirmier'],
  ['educatrice', 'aides', 'éducatrice', 'mon', 'educatrice|educ', 'éducatrice'], ['educateur', 'aides', 'éducateur', 'mon', 'educateur', 'éducateur'],
  ['psy', 'aides', 'psychologue', 'ma', 'psychologue|psy', 'psychologue'], ['taxi', 'aides', 'chauffeur', 'mon', 'chauffeur|taxi', 'taxi'],
].map(([cle, rub, mot, poss, dit, picto, seul]) => ({ cle, rub, mot, poss, dit: new RegExp(`(?:^|\\b)(?:${dit})(?=$|\\b)`), picto, seul: !!seul }));
export const gens = (cle) => GENS.find((g) => g.cle === cle);

// Ce qu'on peut ajouter d'un doigt, sans rien écrire. Une phrase qui finit par « … » attend la suite.
export const IDEES = {
  moi: [['portrait', 'Mon portrait'], ['age', 'Mon âge'], ['maison', 'Ma maison'], ['doudou', 'Mon doudou']],
  aime: [['', 'Une chose que j’aime']],
  pas: [['', 'Une chose que je n’aime pas']],
  famille: ['papa', 'maman', 'frere', 'soeur', 'mamie', 'papi', 'tante', 'oncle', 'cousin', 'cousine', 'marraine', 'parrain', 'chien', 'chat'],
  ecole: [['ecole', 'Mon école'], ['classe', 'Ma classe'], 'maitresse', 'maitre', 'aesh', 'copine', 'copain'],
  aides: ['nounou', 'aidedevie', 'kine', 'ortho', 'psychomot', 'ergo', 'docteur', 'infirmiere', 'educatrice', 'taxi'],
  comprendre: [['oui', 'Comment je dis oui'], ['non', 'Comment je dis non'], ['parle', 'Comment je parle'], ['mal', 'Quand j’ai mal'], ['calme', 'Pour me calmer']],
};
const DEBUTS = {
  portrait: (p) => [p || 'Moi', p ? `Bonjour ! Je m'appelle ${p}.` : 'Bonjour ! C\'est moi.', 'moi'], age: (p, a) => ['Mon âge', a ? `J'ai ${a} ans.` : 'J\'ai … ans.', 'anniversaire'],
  maison: () => ['Ma maison', 'C\'est ma maison.', 'maison'], doudou: () => ['Mon doudou', 'C\'est mon doudou.', 'peluche'],
  ecole: () => ['Mon école', 'C\'est mon école.', 'école'], classe: () => ['Ma classe', 'C\'est ma classe.', 'classe'],
  oui: () => ['Comment je dis oui', 'Pour dire oui, …', 'oui'], non: () => ['Comment je dis non', 'Pour dire non, …', 'non'], parle: () => ['Comment je parle', 'Je parle avec …', 'communiquer'],
  mal: () => ['Quand j\'ai mal', 'Quand j\'ai mal, …', 'douleur'], calme: () => ['Pour me calmer', 'Pour me calmer, …', 'calme'],
};

export const simple = (t) => String(t || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const propre = (t) => String(t || '').replace(/’/g, "'").replace(/\s+/g, ' ').replace(/^[\s,.:;!-]+|[\s,.:;-]+$/g, '').trim();
/** La même longueur que l'original, sans accents : pour couper le vrai texte au même endroit. */
const plat = (t) => Array.from(String(t)).map((c) => { const s = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return s.length === c.length ? s : (c.length === 1 ? s[0] || c : c); }).join('');

// ---------------------------------------------------------------- une personne, en détail
// Le parent écrit des bouts (« infirmière », « la sœur de maman », « faire des gâteaux ») ; l'enfant dit de vraies phrases.
// Chaque détail est facultatif, et chaque phrase se corrige à la main : elle est montrée au parent avant d'être rangée.
const FEMMES = /^(?:maman|demisoeur|bellemere|soeur|mamie|tante|cousine|marraine|maitresse|copine|directrice|nounou|psychomot|docteure|infirmiere|educatrice|aesh|atsem|ortho|ergo|orthoptiste|aidedevie|psy)$/;
/** Ceux dont le mot ne dit pas si c'est « il » ou « elle » : le téléphone le demande. */
export const AMBIGU = /^(?:aesh|atsem|kine|ortho|ergo|orthoptiste|aidedevie|psy|docteur|taxi|chien|chat)$/;
export const genreDe = (cle, poss) => (poss === 'ma' || FEMMES.test(cle) ? 'f' : 'm');
/** « ma kiné » ou « mon kiné » ; devant une voyelle (« mon AESH »), c'est toujours « mon ». */
export const possDe = (cle, genre) => (cle === 'kine' || cle === 'psy' ? (genre === 'f' ? 'ma' : 'mon') : gens(cle).poss);
export const animal = (cle) => cle === 'chien' || cle === 'chat';
/** Les cases à remplir, dans l'ordre où l'enfant en parle. `sel` : pas pour tout le monde. */
export const DETAILS = ['lien', 'surnom', 'fait', 'avec', 'habite', 'plus'];
/** Dans la famille et chez les copains, on dit « ma tante Julie » ; à l'école et chez les soignants, « Karine, mon AESH ». */
const intime = (g) => g.rub === 'famille' || g.cle === 'copine' || g.cle === 'copain' || g.cle === 'nounou';

const point = (p) => (/[.!?]$/.test(p) ? p : p + '.');
const sansPoint = (p) => propre(p).replace(/[\s.]+$/, '');
/** « Infirmière » → « infirmière », mais « AESH », « Lyon » et « Tata Ju » ne bougent pas. */
const bas = (p) => (/^[A-ZÀ-Ý][a-zà-ÿ'œ-]/.test(p) && !/^[A-ZÀ-Ý][^\s]*\s+(?:de |d')?[A-ZÀ-Ý]/.test(p) ? p[0].toLowerCase() + p.slice(1) : p);
/** « jouer, lire, danser » → « jouer, lire et danser ». */
const liste = (p) => { const k = p.lastIndexOf(', '); return k < 0 || / et /.test(p.slice(k)) ? p : p.slice(0, k) + ' et ' + p.slice(k + 2); };
const PARENTE = { soeur: 'la', frere: 'le', maman: 'la', mere: 'la', papa: 'le', pere: 'le', fille: 'la', fils: 'le', mari: 'le', femme: 'la', compagnon: 'le', compagne: 'la', copain: 'le', copine: 'la', cousin: 'le', cousine: 'la', neveu: 'le', niece: 'la', voisin: 'le', voisine: 'la', ami: "l'", amie: "l'", oncle: "l'", tante: 'la', parrain: 'le', marraine: 'la', jumeau: 'le', jumelle: 'la', chien: 'le', chat: 'le' };
const QUI = /^(?:(?:c'est|voici|elle est|il est|elle|il)\s+(?=\S))/i;
// « travaille à l'hôpital », « m'aide à manger », « s'occupe des chevaux » : un verbe déjà accordé
const V3 = /^(?:(?:me|se|nous|te|ne) |(?:m|s|n)')?(?:est|a|fait|va|vient|vit|dit|lit|rit|met|prend|sait|peut|veut|voit|boit|dort|sort|part|court|tient|suit|conduit|construit|produit|ecrit|peint|coud|vend|rend|repond|entend|attend|defend|apprend|comprend|travaille|soigne|garde|aide|joue|occupe|repare|cuisine|enseigne|dessine|chante|danse|cultive|eleve|plante|coupe|voyage|nage|pilote|mange|aime|adore|etudie|dirige|gere|livre|nettoie|tricote|jardine|bricole|filme|photographie|range|porte|transporte|masse|emmene|amene|accompagne|ronronne|aboie|saute|chasse|grimpe|raconte|invente|fabrique|prepare|donne|lave|habille|change|promene|regarde|ecoute|parle|montre|reste|passe|appelle|apporte|surveille|entraine|marche|roule|monte|pousse|cherche|trouve|ramasse|leche|miaule|cache|caline|embrasse|console|rassure|installe|branche|collectionne)(?=$|[\s,.])/;
const VERBE3 = { test: (p, q) => V3.test(p) && !/^à(?=\s)/i.test(q) };      // « à la retraite » n'est pas « a la grippe »
// des métiers qui ressemblent à des verbes (« boulanger », « pompier »)
const METIER = /^(?:boulang|berg|horlog|fromag|messag|menag)er\b|^(?:polic|offic|epic|pomp|ambulanc|financ|sorc|ecol|hotel|caval|serrur|coutur|ouvr|teintur|templ|roul|usin|charpent|jardin|cuisin)ier\b/;
const LIEU = /^(?:a|au|aux|en|dans|chez|pres|tout|loin|pas|avec|sur|sous|juste|ici|la-bas|derriere|devant|entre|non)(?=$|[\s'])|^a cote/;

/** Qui c'est : « Voici ma tante Julie, la sœur de maman. » */
function quiEst(g, n, poss, lien, elle) {
  let l = sansPoint(lien).replace(QUI, ''); const p = plat(l), tete = p.match(/^[a-z]+/);
  if (l && tete && PARENTE[tete[0]]) { const a = PARENTE[tete[0]]; l = a + (a.endsWith("'") ? '' : ' ') + bas(l); } else if (l && NOYAU.test(p)) l = bas(l);
  const qui = `${poss} ${g.mot}`;
  if (g.cle === 'papa' || g.cle === 'maman') return point(`Voici ${qui}`) + (n ? ` ${elle} s'appelle ${n}.` : '') + (l ? ` C'est ${l}.` : '');
  if (!l) return point(intime(g) ? `Voici ${qui}${n ? ' ' + n : ''}` : n ? `Voici ${n}, ${qui}` : `Voici ${qui}`);
  return intime(g) ? point(`Voici ${qui}${n ? ' ' + n : ''}, ${l}`) : point(n ? `Voici ${n}, ${qui}` : `Voici ${qui}`) + ` C'est ${l}.`;
}
function ceQuIlFait(v, Elle) {
  let q = sansPoint(v); const pronom = plat(q).match(/^(?:elle|il|on) (?=\S)/); if (pronom) q = q.slice(pronom[0].length);
  q = q.replace(/^(?:son )?(?:m[ée]tier|travail)\s*(?::|c'est)\s*/i, '').replace(/^c'est\s+/i, ''); const p = plat(q); if (!q) return '';
  if (pronom || VERBE3.test(p, q)) return point(`${Elle} ${bas(q)}`);
  if (METIER.test(p)) return point(`${Elle} est ${bas(q)}`);
  if (VERBE.test(p)) return point(`Ce qu'${Elle.toLowerCase()} fait, c'est ${bas(liste(q))}`);
  if (NOYAU.test(p) && !/^(?:la|le|l'|une?)\s*\S*(?:eur|euse|trice|iere|ier|iste|ien|ienne|ecin|esse|chef|cheffe)\b/.test(p)) return point(`${Elle} fait ${bas(liste(q))}`);
  return point(`${Elle} est ${bas(q)}`);
}
function avecLui(v, Elle, lui) {
  let q = sansPoint(v).replace(/^(?:ce que )?(?:moi,? )?(?:j'|elle |il |on )?(?:aime|adore)(?: bien| beaucoup| trop)?\s+(?=\S)/i, '').replace(/^se (?=\S+(?:er|ir|re)\b)/i, 'me ').replace(/^s'(?=[a-zéè]+er\b)/i, "m'");
  const p = plat(q); if (!q) return '';
  if (/^(?:quand|qu')/.test(p)) return point(`J'aime ${bas(q)}`);
  if (/^(?:on|nous) /.test(p)) return point(`Avec ${lui}, ${bas(liste(q))}`);
  if (/^(?:elle|il) /.test(p)) return point(cap(q));
  if (/^(?:son|sa|ses) /.test(p)) return point(`J'aime ${bas(liste(q))}`);
  if (VERBE.test(p)) return point(`Avec ${lui}, j'aime ${bas(liste(q))}`);
  if (VERBE3.test(p, q)) return point(`${Elle} ${bas(q)}`);
  if (NOYAU.test(p)) return point(`Avec ${lui}, j'aime ${bas(liste(q))}`);
  return point(`Avec ${lui}, j'aime ça : ${bas(q)}`);
}
function ouHabite(v, Elle) {
  let q = sansPoint(v).replace(/^(?:elle |il )?habite\s+/i, ''); const p = plat(q); if (!q) return '';
  if (LIEU.test(p)) return point(`${Elle} habite ${bas(q)}`);
  if (/^le /.test(p) && /^Le /.test(q)) return point(`${Elle} habite au ${q.slice(3)}`);
  if (/^les /.test(p) && /^Les /.test(q)) return point(`${Elle} habite aux ${q.slice(4)}`);
  if (/^(?:une?|la|le|les|l'|notre|nos|sa|son|mon|ma) ?/.test(p) && /^(?:une? |la |le |les |l'|notre |nos |sa |son |mon |ma )/i.test(q) && !/^La [A-Z]/.test(q)) return point(`${Elle} habite dans ${bas(q)}`);
  return point(`${Elle} habite à ${q}`);
}
// Le mot à dessiner à côté de la phrase : le métier, la chose, l'endroit. Aucun mot sûr : la tablette met un petit dessin neutre.
function motDe(cle, v) {
  if (cle === 'habite') return 'maison'; if (cle !== 'fait' && cle !== 'avec') return '';
  const q = sansPoint(v).replace(/^(?:elle|il|on|c'est) (?:est )?/i, ''), p = plat(q); if (!q) return '';
  if (cle === 'fait' && !VERBE3.test(p, q) && !NOYAU.test(p) && (METIER.test(p) || !VERBE.test(p))) return /^(?:a|au|aux|en|dans|chez) /.test(p) ? '' : q.split(/[ ,]/)[0];
  if (VERBE3.test(p, q) && !VERBE.test(p)) { const m = p.match(/^\S+(?: \S+)?? (?:a la|a l'|au|aux|a|des|du|de la|de l'|les|la|le|l'|une?|dans une?|dans la|dans le) ?(?=\S)/); return m ? q.slice(m[0].length).split(/[ ,]/)[0] : ''; }
  return ficheChose('aime', q.split(',')[0]).mot || '';
}

/** Tout ce que l'enfant dira de quelqu'un : une phrase par détail. `f.corr` : les phrases que le parent a réécrites lui-même. */
export function phrasesPersonne(f) {
  const g = gens(f.role), x = f.genre || genreDe(f.role, f.poss), Elle = x === 'f' ? 'Elle' : 'Il', lui = x === 'f' ? 'elle' : 'lui', corr = f.corr || {};
  const auto = {
    qui: quiEst(g, propre(f.prenom), f.poss || g.poss, f.lien || '', Elle),
    surnom: (() => { const n = propre(f.surnom).replace(/^(?:(?:je|on) l'appelle|son surnom,? c'est|c'est)\s+/i, '').replace(/[«»"“”]/g, '').trim(); return n ? point(`Son surnom, c'est ${cap(n)}`) : ''; })(),
    fait: ceQuIlFait(f.fait || '', Elle), avec: avecLui(f.avec || '', Elle, lui), habite: ouHabite(f.habite || '', Elle),
    plus: propre(f.plus) ? point(cap(String(f.plus).replace(/’/g, "'").replace(/\s+/g, ' ').trim())) : '',
  };
  return ['qui', 'surnom', 'fait', 'avec', 'habite', 'plus'].map((c) => ({ c, t: String(corr[c] || auto[c] || '').trim(), m: c === 'qui' ? g.picto : motDe(c, f[c] || '') })).filter((p) => p.t);
}
/** Les phrases mises bout à bout, sans jamais en couper une (une tablette pas encore à jour ne lit que ce texte-là). */
export const bout = (phrases, max = 220) => phrases.reduce((s, p) => (s && (s + ' ' + p.t).length > max ? s : (s ? s + ' ' : '') + p.t), '').slice(0, max);

/** La fiche d'une personne : « Voici ma tante Julie. » */
export function fichePersonne(cle, nom, poss, details = {}) {
  const g = gens(cle), n = propre(nom), m = poss || g.poss, qui = `${m} ${g.mot}`, f = { role: cle, prenom: n, poss: m, ...details }, phrases = phrasesPersonne(f);
  const base = { rub: g.rub, role: cle, prenom: n, poss: m, texte: bout(phrases), phrases, mot: g.picto };
  if (cle === 'papa' || cle === 'maman') return { ...base, titre: cap(g.mot), sous: n };
  if ((cle === 'mamie' || cle === 'papi') && n) return { ...base, titre: `${cap(g.mot)} ${n}`, sous: '' };
  return n ? { ...base, titre: n, sous: qui } : { ...base, titre: cap(qui), sous: '' };
}
/** Une chose, un endroit, une façon de dire : la phrase, et un détail en plus si le parent en a mis un. */
export function avecPlus(f) {
  const plus = propre(f.plus) ? point(cap(String(f.plus).replace(/’/g, "'").replace(/\s+/g, ' ').trim())) : ''; if (!plus) return { ...f, phrases: [], plus: '' };
  const phrases = [{ c: 'qui', t: String(f.texte || '').trim(), m: f.mot || '' }, { c: 'plus', t: plus, m: '' }]; return { ...f, phrases, texte: bout(phrases) };
}
/** Une fiche d'avant les détails : on retrouve le prénom ; si le parent avait écrit sa propre phrase, on la garde. */
export function reprendre(f) {
  const g = gens(f.role); if (!g) return { ...f, texte: f.phrases?.[0]?.t || f.texte };
  if (f.phrases?.length) return { ...f, corr: { ...(f.corr || {}) } };
  const possible = ['mon', 'ma', 'mes'].find((p) => f.sous === `${p} ${g.mot}`), poss = possible || (f.sous || f.titre || '').match(/^(mon|ma)\b/i)?.[1].toLowerCase() || g.poss;
  const prenom = f.role === 'papa' || f.role === 'maman' ? f.sous : (f.role === 'mamie' || f.role === 'papi') && simple(f.titre).startsWith(g.mot + ' ') ? f.titre.slice(g.mot.length + 1) : possible ? f.titre : '';
  const qui = `${poss} ${g.mot}`, avant = [`C'est ${qui}.`, `C'est ${prenom}, ${qui}.`, `C'est ${qui}. Il s'appelle ${prenom}.`, `C'est ${qui}. Elle s'appelle ${prenom}.`, `C'est ${cap(g.mot)} ${prenom}.`, ''];
  const connu = prenom || simple(f.titre) === simple(qui) || f.role === 'papa' || f.role === 'maman' || !f.titre;
  return { ...f, prenom, poss, ...(connu ? {} : { nomMain: f.titre }), corr: avant.includes(f.texte || '') ? {} : { qui: f.texte } };
}
/** Une idée toute prête (« Comment je dis oui ») ; `prenom` et `age` viennent de la tablette. */
export function ficheIdee(cle, rub, prenom, age) { const [titre, texte, mot] = DEBUTS[cle](prenom, age); return { rub, role: cle, titre, sous: '', texte, mot }; }

export const NOYAU = /^(?:(?:les?|la|une?|des|du|de la|mon|ma|mes|son|sa|ses|notre|nos)\s+|(?:de )?l'\s*)/;
// un verbe au début (« aller à la mer ») : les noms qui y ressemblent (« voiture », « hiver », « cahier ») n'en sont pas
const VERBE = /^(?:(?!(?:mer|fer|ver|hiver|hamster|laser|poster|burger|hamburger|cheeseburger|scooter|enfer|super|gouter|diner|dejeuner)\b)(?![a-z]*[^cplor]ier\b)(?:se |me |m'|s')?[a-z]{2,}er|(?:se |me |m'|s')?(?:faire|prendre|lire|rire|boire|mettre|attendre|entendre|etre|ecrire|construire|peindre|vivre|suivre|apprendre|descendre|dormir|courir|sortir|partir|voir|avoir|recevoir|finir|venir|tenir|sentir|asseoir)|quand|qu'on|qu')(?= |$|')/;
/** Ce qu'on aime, ou pas : « J'aime la piscine. » */
export function ficheChose(rub, texte) {
  let q = propre(texte).replace(/^se /i, 'me ').replace(/^s'(?=[a-zéè]+er\b)/i, "m'"); const s = plat(q);
  const debut = s.match(/^(?:(?:je|elle|il|on|laura) )?(?:n['’]?\s?)?(?:j['’]\s?)?(?:aime|adore|deteste|a peur)s?(?: pas)?(?: trop| beaucoup| bien)?\s*(?:de |du )?/) || s.match(/^j['’](?:aime|adore)(?: beaucoup| trop| bien)?\s*/);
  if (debut && debut[0].length < q.length) q = q.slice(debut[0].length);
  q = propre(q); if (!q) return { rub, role: '', titre: '', sous: '', texte: '', mot: '' };
  const m = plat(q), article = NOYAU.test(m), verbe = VERBE.test(m), bas = /^[A-ZÀ-Ý][a-zà-ÿ' ]/.test(q) && (article || verbe) ? q[0].toLowerCase() + q.slice(1) : q;
  const chose = article || verbe ? bas : null, avant = rub === 'pas' ? 'Je n\'aime pas' : 'J\'aime';
  // le mot du pictogramme : la chose elle-même (« les pâtes à la tomate » : pâtes ; « aller à la mer » : mer)
  let debutMot = m.length - m.replace(NOYAU, '').length; if (verbe) { const x = m.match(/^\S+\s+(?:(?:a|au|aux|de|du|des|la|le|les|dans|sur|avec|mon|ma|mes|une?)\s+|l')*(?=\S)/); if (x && x[0].length < m.length) debutMot = x[0].length; }
  const noyau = m.slice(debutMot).split(/ (?:avec|chez|dans|a|au|aux|et|quand|de|du|des) /)[0];
  return { rub, role: '', titre: cap(q), sous: '', texte: chose ? `${avant} ${chose}.` : (rub === 'pas' ? `Je n'aime pas ça : ${q}.` : `J'aime ça : ${q}.`), mot: q.slice(debutMot, debutMot + noyau.length) };
}

/** Le cœur : où va cette photo, d'après ce qu'en dit le parent ? `sur` = faux quand on n'en est pas certain (on demande). */
export function deviner(dit, { prenom = '', age = '' } = {}) {
  const t = propre(dit), s = plat(t); if (!t) return { rub: '', sur: false };
  const peur = s.match(/\bpeur (?=d)/);
  if (peur && !/^(?:elle |il )?n'a pas peur/.test(s)) { const de = t.slice(peur.index); return { rub: 'pas', role: '', titre: cap(de), sous: '', texte: `J'ai ${de}.`, mot: 'peur', sur: true }; }
  if (/\bn['’ ]?(?:aime|adore)s? pas\b|\baime pas\b|\bdeteste/.test(s)) return { ...ficheChose('pas', t), sur: true };
  if (/\b(?:j['’]|elle |il |on )?(?:aime|adore)\b/.test(s)) return { ...ficheChose('aime', t), sur: true };
  if (prenom && simple(t) === simple(prenom) || /^(?:c'est )?moi\b|^(?:mon |son )?portrait/.test(s)) return { ...ficheIdee('portrait', 'moi', prenom, age), sur: true };
  if (/^(?:mon |son |l')?ecole\b|^(?:mon |son |l')?i\.?m\.?e\.?\b|^(?:ma |la )?creche\b/.test(s)) return { ...ficheIdee('ecole', 'ecole'), ...(/^(?:mon |son |l'|ma |la )?ecole$/.test(s) ? {} : { titre: cap(t), texte: `C'est ${/^(?:mon|ma|l')/.test(s) ? t[0].toLowerCase() + t.slice(1) : 'mon ' + t}.` }), sur: true };
  if (/^(?:ma |sa |la )?classe\b/.test(s)) return { ...ficheIdee('classe', 'ecole'), sur: true };
  if (/^(?:ma |sa |la |notre )?(?:maison|chambre)\b/.test(s)) { const c = /chambre/.test(s) ? 'chambre' : 'maison'; return { rub: 'moi', role: 'maison', titre: `Ma ${c}`, sous: '', texte: `C'est ma ${c}.`, mot: c, sur: true }; }
  if (/\bdoudou\b/.test(s)) return { ...ficheIdee('doudou', 'moi'), sur: true };
  if (/\b(?:dit|dire|dis) (?:oui|non)\b/.test(s)) { const c = /oui/.test(s) ? 'oui' : 'non'; const f = ficheIdee(c, 'comprendre'); return { ...f, texte: /^(?:comment|pour) |^\S+ \S+ (?:oui|non)$/.test(s) && s.split(' ').length < 6 ? f.texte : cap(t) + '.', sur: true }; }
  if (VERBE.test(s)) return { ...ficheChose('aime', t), sur: false };                   // « jouer avec mon frère »
  // plusieurs personnes d'un coup : « mes cousins », « Léa et Tom, mes cousins », « mon papa et ma maman »
  const pluriel = /\bmes\b/.test(s) || / et (?:mon|ma|mes|sa|son)\b/.test(s);
  if (pluriel) { const g = GENS.find((x) => x.dit.test(s) || new RegExp(x.dit.source.replace('(?=$|\\b)', 's(?=$|\\b)')).test(s)); if (g) { const q = NOYAU.test(s) || /^mes\b/.test(s) ? t[0].toLowerCase() + t.slice(1) : t; return { rub: g.rub, role: '', titre: cap(t), sous: '', texte: `C'est ${q}.`.replace(/^C'est mes/, 'Ce sont mes'), mot: g.picto, sur: true }; } }
  // une personne : le premier mot de parenté ou de métier trouvé
  let mieux = null;
  for (const g of GENS) { const m = s.match(g.dit); if (m && (!mieux || m.index < mieux.m.index || (m.index === mieux.m.index && m[0].length > mieux.m[0].length))) mieux = { g, m }; }
  // « le chocolat de mamie » parle d'une chose, « la maman de Léa » de quelqu'un d'autre : ce ne sont pas ses gens à lui
  if (mieux) { const av = s.slice(0, mieux.m.index), reste = av.replace(NOYAU, ''); if (reste.trim() && reste !== av && !/,\s*(?:mon|ma|la|le|l'|une?|son|sa)?\s*$/.test(av)) return { ...ficheChose('aime', t), sur: false }; }
  if (mieux && /^ (?:de |d'|du )(?!l'ecole|la maison)/.test(s.slice(mieux.m.index + mieux.m[0].length))) { const q = t.replace(/^(?:c'est|voici)\s+/i, ''); return { rub: mieux.g.rub, role: '', titre: cap(q), sous: '', texte: `C'est ${/^[A-Z]/.test(q) && NOYAU.test(plat(q)) ? q[0].toLowerCase() + q.slice(1) : q}.`, mot: mieux.g.picto, sur: false }; }
  if (mieux) {
    const { g, m } = mieux, avant = s.slice(0, m.index), poss = /\bma\s*$/.test(avant) ? 'ma' : /\bmon\s*$/.test(avant) ? 'mon' : null;
    let nom = propre(t.slice(m.index + m[0].length).replace(/^\s*(?:de |à |a )?(?:l['’]école|l['’]ecole|la maison)\b/i, '').replace(/^\s*(?:c['’]est|s['’]appelle|qui s['’]appelle|:|,)\s*/i, ''));
    if (!nom) nom = propre(t.slice(0, m.index).replace(/^(?:c['’]est|voici|voilà|avec)\s+/i, '').replace(/[\s,]*\b(?:mon|ma|son|sa|notre|la|le|l['’])\s*$/i, ''));
    nom = nom.split(/\s*[,.(]/)[0].split(' ').slice(0, 3).map(cap).join(' ');
    return { ...fichePersonne(g.cle, nom, poss), sur: true };
  }
  if (NOYAU.test(s) || VERBE.test(s)) return { ...ficheChose('aime', t), sur: false };                      // « la piscine » : sûrement un goût, à confirmer d'un doigt
  if (/^[A-ZÀ-Ý][a-zà-ÿ-]+$/.test(t)) return { rub: '', role: '', titre: t, sous: '', texte: `C'est ${t}.`, mot: '', sur: false };       // un prénom seul : de quel côté ?
  return { ...ficheChose('aime', t), sur: false };
}
/** Le parent a touché une autre rubrique : la phrase suit. */
export function ranger(dit, rub, moi) {
  const f = deviner(dit, moi); if (f.rub === rub) return f;
  if (rub === 'aime' || rub === 'pas') return ficheChose(rub, dit);
  return { rub, role: f.role || '', titre: f.titre && f.rub !== 'aime' && f.rub !== 'pas' ? f.titre : cap(propre(dit)), sous: f.sous || '', texte: f.rub && f.rub !== 'aime' && f.rub !== 'pas' ? f.texte : (propre(dit) ? `C'est ${propre(dit)}.` : ''), mot: f.mot || '' };
}

// ---------------------------------------------------------------- le paquet : « PSP1 », la fiche en JSON, puis la photo (ou aucune)
const te = new TextEncoder(), td = new TextDecoder();
export function emballer(fiche, photo) {
  const j = te.encode(JSON.stringify(fiche)), n = photo ? photo.length : 0, out = new Uint8Array(12 + j.length + (n ? 4 + n : 0)), dv = new DataView(out.buffer);
  out.set(te.encode('PSP1'), 0); dv.setUint32(4, j.length, true); out.set(j, 8); dv.setUint32(8 + j.length, n ? 1 : 0, true);
  if (n) { dv.setUint32(12 + j.length, n, true); out.set(photo, 16 + j.length); }
  return out;
}
export function deballer(o) {
  if (o.length < 12 || td.decode(o.slice(0, 4)) !== 'PSP1') throw new Error('fiche illisible');
  const dv = new DataView(o.buffer, o.byteOffset, o.byteLength), jl = dv.getUint32(4, true); if (12 + jl > o.length) throw new Error('fiche abîmée');
  const fiche = JSON.parse(td.decode(o.slice(8, 8 + jl)));
  if (dv.getUint32(8 + jl, true) !== 1) return { fiche, photo: null };
  const n = dv.getUint32(12 + jl, true); if (16 + jl + n > o.length) throw new Error('photo abîmée');
  return { fiche, photo: o.slice(16 + jl, 16 + jl + n) };
}

// ---------------------------------------------------------------- le nuage de la famille
const NOM = /^([a-z0-9]{6,24})_(\d{17})\.(enc|sup)$/;
/** Dans une liste de fichiers, la dernière version de chaque fiche, et les vieilles à effacer. */
export function dernieres(noms) {
  const par = new Map(), vieux = [];
  for (const n of noms) { const m = n.match(NOM); if (!m) continue; const x = { nom: n, id: m[1], maj: m[2], retiree: m[3] === 'sup' }, y = par.get(x.id); if (!y || x.maj > y.maj || (x.maj === y.maj && x.retiree)) { if (y) vieux.push(y.nom); par.set(x.id, x); } else vieux.push(n); }
  return { actuelles: [...par.values()], vieux };
}
const maintenant = () => new Date().toISOString().replace(/\D/g, '').slice(0, 17);
export const nouvelId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => (x % 36).toString(36)).join('');
const apres = (maj) => { const m = maintenant(); return !maj || m > maj ? m : String(BigInt(maj) + 1n).padStart(17, '0'); };       // une horloge en retard ne fait pas perdre la correction

const memoire = async () => { try { return await caches.open('eyzi-passeport'); } catch { return null; } };        // les paquets, toujours CHIFFRÉS, pour ne pas les retélécharger
export async function lireTout(l, avance = () => {}) {
  const { actuelles, vieux } = dernieres(await lister(l, 'passeport')), cache = await memoire(), vus = actuelles.filter((x) => !x.retiree); let n = 0;
  const lues = await Promise.all(vus.map(async (x) => {
    try {
      const cle = '/passeport-cache/' + x.nom; let brut = cache && await cache.match(cle).then((r) => r && r.arrayBuffer());
      const { clair, chiffre } = await lireOctets(l, 'passeport/' + x.nom, brut ? new Uint8Array(brut) : null);
      if (cache && !brut) await cache.put(cle, new Response(chiffre)).catch(() => {});
      const { fiche, photo } = deballer(clair); avance(++n, vus.length);
      return { ...fiche, id: x.id, maj: x.maj, photo };
    } catch (e) { console.warn('passeport', x.nom, e.message); return { id: x.id, maj: x.maj, illisible: true }; }
  }));
  if (cache) for (const k of await cache.keys()) if (!vus.some((x) => k.url.endsWith('/' + x.nom))) cache.delete(k);
  if (vieux.length) Promise.all(vieux.slice(0, 20).map((v) => effacerPaquet(l, 'passeport/' + v).catch(() => {})));
  return lues;
}
/** Dépose une fiche (nouvelle ou corrigée) et rend sa version rangée. */
export async function deposer(l, f) {
  const id = f.id || nouvelId(), maj = apres(f.maj), { photo, ...reste } = f;
  const court = (v, n = 90) => propre(v).slice(0, n), plusieurs = (reste.phrases || []).map((p) => ({ c: String(p.c || ''), t: String(p.t || '').trim().slice(0, 220), m: court(p.m, 40) })).filter((p) => p.t);
  const fiche = { v: 1, id, maj, cree: f.cree || maj, rub: reste.rub, role: reste.role || '', titre: propre(reste.titre).slice(0, 60), sous: propre(reste.sous).slice(0, 60), texte: String(reste.texte || '').trim().slice(0, 220), mot: propre(reste.mot).slice(0, 40) };
  if (plusieurs.length) fiche.phrases = plusieurs;
  if (/^[A-Za-z0-9_-]{4,24}$/.test(f.appel || '')) fiche.appel = f.appel;      // la même personne que ce proche des appels
  if (gens(fiche.role)) { for (const c of ['prenom', 'poss', 'genre', 'nomMain', ...DETAILS]) if (reste[c]) fiche[c] = c === 'plus' ? String(reste[c]).trim().slice(0, 200) : court(reste[c]); if (reste.corr && Object.keys(reste.corr).length) fiche.corr = reste.corr; }
  else if (reste.plus) fiche.plus = String(reste.plus).trim().slice(0, 200);
  await deposerOctets(l, `passeport/${id}_${maj}.enc`, emballer(fiche, photo));
  if (f.maj) effacerPaquet(l, `passeport/${id}_${f.maj}.enc`).catch(() => {});
  return { ...fiche, photo };
}
export async function retirer(l, f) {
  await deposerOctets(l, `passeport/${f.id}_${apres(f.maj)}.sup`, te.encode('1'), false);
  effacerPaquet(l, `passeport/${f.id}_${f.maj}.enc`).catch(() => {});
}
/** L'ordre dans une rubrique : celui de la vie (papa, maman, frère…), puis l'ordre d'arrivée. */
const rang = (f) => { const l = IDEES[f.rub] || [], i = l.findIndex((x) => (Array.isArray(x) ? x[0] : x) === f.role && f.role); return i < 0 ? 99 : i; };
export const trier = (l) => [...l].sort((a, b) => rang(a) - rang(b) || String(a.cree).localeCompare(String(b.cree)));

// LA RECHERCHE d'un pictogramme ARASAAC pour un texte français : les mêmes
// règles que l'application Windows (desktop/MesPremiersJeux/Lib/ArasaacRecherche.cs).
//  1. la phrase entière telle quelle, puis sans ses articles ;
//  2. une phrase NÉGATIVE : le picto négatif s'il existe, sinon le picto de la
//     chose, BARRÉ de rouge. Jamais le mot « pas » pris pour un pas de marche ;
//  3. les groupes de mots, du plus long au plus court, puis chaque mot, en
//     sautant les petits mots de grammaire.
// Pictogrammes : Sergio Palao, ARASAAC (Gouvernement d'Aragon), CC BY-NC-SA.

let MOTS = null;   // mot normalisé → ids, les plus téléchargés d'abord
let TETES = null;  // premier mot d'un libellé composé → id
let chargement = null;

export function chargerPictos() {
  if (MOTS) return Promise.resolve();
  if (!chargement) {
    chargement = fetch(new URL('../data/pictos-fr.json', import.meta.url))
      .then((r) => r.json())
      .then((d) => { MOTS = d.mots || {}; TETES = d.tetes || {}; })
      .catch(() => { MOTS = {}; TETES = {}; chargement = null; });
  }
  return chargement;
}

export const pictosPrets = () => !!MOTS && Object.keys(MOTS).length > 0;
export const urlPicto = (id) => `https://static.arasaac.org/pictograms/${id}/${id}_300.png`;

/** Minuscules, sans accents, sans ponctuation. */
export function norm(s) {
  if (!s || !String(s).trim()) return '';
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/’/g, "'")
    .replace(/[!?.,;:«»"]+/g, ' ').replace(/\s+/g, ' ').trim();
}

const ARTICLE = /^(?:(?:le|la|les|un|une|des|du|de la|de|au|aux|a la|a|mon|ma|mes|ton|ta|tes|son|sa|ses|notre|votre|nos|vos|en|avec|chez|dans|sur|je veux|je voudrais|j'ai|c'est|il y a)\s+|(?:de |a )?l'|d')/i;
const ELISION = /^(?:l'|d'|j'|n'|m'|t'|s'|c'|qu')(.+)$/;

const VIDES = new Set((
  'le la les un une des du de au aux avec chez dans sur ' +
  'pas ne plus tres trop tout tous toute toutes est es suis sommes etes sont ete etais etait ai as avons avez ont avais avait ' +
  'vais vas va allons allez vont veux veut voulons voulez peux peut pouvons dois doit faut fais fait faisons ' +
  'que qui dont mais donc car ni si comme pour par vers entre cette ces cet ce ca cela ceci lui leur leurs elle elles ils nous vous ' +
  'aussi alors puis meme deja en on il je tu me te se son sa ses mon ma mes ton ta tes notre votre nos vos ' +
  'bon bonne bons bonnes point suite fois chose envie').split(' '));

const ALIAS = {
  bain: 'prendre un bain', soir: 'nuit', cartable: 'sac a dos', doudou: 'peluche', bruit: 'bruyant', sommeil: 'dormir',
  paques: 'oeuf de paques', "feu d'artifice": "feux d'artifice", comptine: 'chanson', emotion: 'emotions', dispute: 'embeter',
  smoothie: 'milk-shake', 'ne pas savoir': 'je ne sais pas', 'ne pas comprendre': 'je ne comprends pas', rigolo: 'drole', mieux: 'bien',
};

// Choisies à l'œil, une par une (27/12/2026) : la première image de la banque n'est pas toujours la bonne pour un enfant (« taper » y est un marteau,
// « serviette » une figure de géométrie, « avoir peur » une scène de guerre). La même liste que l'application Windows (Lib/ArasaacRecherche.cs).
const PREFERE = {
  disputer: 4634, dore: 2739, doree: 2739, "pas d'accord": 37182, plus: 5508, bon: 32340, avocat: 8009, glace: 35209, poulet: 4952, 'un peu': 5546, coeur: 8020, crepe: 38311, fini: 28429, "c'est fini": 28429, jambon: 2963, riz: 39387,
  calin: 4550, 'gros calin': 4550, dessiner: 8088, peindre: 5574, peinture: 35793, tablette: 28099, jardin: 30608, froid: 35557, 'avoir froid': 35557, 'trop froid': 26865, chaud: 2300,
  'avoir chaud': 2300, verre: 2610, lego: 8508, legos: 8508, briques: 8508, brique: 8508, cubes: 4930, 'jeu de construction': 4935, construire: 4935, construction: 4935, serre: 38853, 'se changer': 2781,
  'ballon de baudruche': 2408, marche: 37527, vacances: 39446, triangle: 4763, 'dessin anime': 8089, 'dessins animes': 8089, 'regarder un dessin anime': 8089, tomber: 29674, tombe: 29674, tombee: 29674,
  'avoir peur': 10261, 'trop long': 8109, longtemps: 8109, baskets: 36680, lire: 28643, lecture: 28643, serviette: 2593, 'salle de bain': 33954, 'salle de bains': 33954, classe: 33078,
  'toute la classe': 33078, ensemble: 39801, histoire: 8346, appeler: 38375, telephoner: 38375, jaloux: 36911, brioche: 38491, carte: 7215, pousser: 15375, poussee: 15375, pousse: 15375, taper: 34496,
  frapper: 34496, tape: 34496, dispute: 4634, 'se disputer': 4634, casser: 4736, casse: 4736, perdu: 6175, perdre: 6175, casque: 36357, 'se laver': 2371, laver: 8975, partager: 26377, graines: 3371,
  grains: 3371, caresser: 35471, foin: 6163, paille: 6164, jardiner: 2816, arroser: 2816, secret: 9037, rigolo: 30393, drole: 30393, amusant: 30393, rire: 30393, mauvais: 5504, copain: 8487,
  copine: 8486, copains: 6975, copines: 6975, amis: 6975, dehors: 2806, confiture: 36988, pipi: 2430, 'faire pipi': 2430, bravo: 4563, bientot: 32749, dommage: 2606, 'petite soeur': 2422,
  'grande soeur': 2422, 'petit frere': 2423, 'grand frere': 2423, nounou: 2476, tonton: 30255, tata: 30271, film: 34319, bleu: 4869, bobo: 8331, mal: 30620, 'avoir mal': 30620, 'a pied': 2432,
  'ca va': 5397, 'ca va aller': 5397, 'ca va mieux': 5397, 'cœur': 8020, 'petite sœur': 2422, 'grande sœur': 2422, balle: 3241, figurine: 9813, figurines: 9813, energie: 39090, "plein d'energie": 39090,
  'en forme': 39090, tartine: 2494, 'lunettes de bain': 3105, 'lunettes de piscine': 3105, 'lunettes de natation': 3105, bassin: 3142, 'petit bassin': 3142, 'grand bassin': 3142,
  'mains sur les oreilles': 39871, 'se boucher les oreilles': 39871, 'boucher les oreilles': 39871, 'trop de bruit': 36165, bruit: 36165, 'trop fort': 36165, brassards: 15455, rien: 29839, aimer: 21917,
  plaire: 21917, 'ca me plait': 21917, adorer: 39091, "je n'aime pas": 22005, "je n'aime pas ca": 22005, 'ne pas aimer': 22005, detester: 22005, 'ca ne me plait pas': 22005, "je t'aime": 37721,
  "tu m'aimes": 37721, amour: 37721, vouloir: 5441, envie: 5441, 'je veux ca': 5441, 'je veux celui-la': 5441, 'pas envie': 6156, "j'ai pas envie": 6156, "je n'ai pas envie": 6156, beau: 11194,
  belle: 11194, joli: 11194, jolie: 11194, piquer: 39277, essayer: 11750, comment: 22619, fermer: 7056, sale: 4750, 'en haut': 5451, derriere: 5443, manquer: 39426, smoothie: 11463, 'un sirop': 11461,
  'tout le monde': 36081, tous: 36081, 'se promener': 37345, promenade: 37345, promener: 37345, 'ca me serre': 38853, singe: 2477, etoile: 4644, etoiles: 6978, parc: 2859, savoir: 9034, 'je sais': 9034,
  comprendre: 11697, 'je comprends': 11697, pouvoir: 11750, 'je peux': 11750, reussir: 21383, "j'y arrive": 21383, 'je y arrive': 21383, venir: 11708, "va-t'en": 21793, 'on y va': 2432, aller: 2432,
  'on rentre': 29714, rentrer: 29714, chut: 5936, silence: 5936, 'moins fort': 5936, bruler: 10266, chatouiller: 5480, gratter: 11356, courir: 2719, travailler: 2599, bonsoir: 6942, oups: 6992,
  zut: 6992, beurk: 30964, youpi: 9907, miam: 32340, "c'est trop bon": 32340, 'trop bon': 32340, 'tres bon': 32340, assez: 28429, 'ca suffit': 28429, 'pas trop': 5546, allumer: 8103, eteindre: 8027,
  eteint: 8027, changer: 17054, surpris: 31099, surprise: 8517, 'je suis surprise': 31099, 'etre surpris': 31099, atelier: 38914, ateliers: 38914, motricite: 6193, arrete: 8289, arreter: 8289,
  'laisse-moi': 7076, 'laisse-moi tranquille': 7076, 'laissez-moi': 7076, nul: 5504, "c'est nul": 5504, "c'etait nul": 5504, 'ca va pas': 37183, 'ca ne va pas': 37183, dodo: 2369, 'faire dodo': 2369,
  jalouse: 36911, boire: 2276, chanter: 2315, jouer: 2439, manger: 2349, dormir: 2369, embeter: 28459, gronder: 10175, "s'amuser": 8992, amuser: 8992, raconter: 5973, pleurer: 3239, gagner: 7218,
  "jouer a l'eau": 26423,
};
const SANS = new Set(['de rien', 'pas ca', 'pas du tout', 'tout de suite', 'nulle part']);  // « nulle part » : sinon une part de gâteau

const NEGATIONS = [
  [/\b(sais|sait) (pas|plus)\b/, 'je ne sais pas'],
  [/\b(veux|veut) (pas|plus)\b/, 'je ne veux pas'],
  [/\b(aime|aimes) (pas|plus)\b/, "je n'aime pas"],
  [/\b(comprends|comprend) (pas|plus)\b|\bpas compris\b/, 'je ne comprends pas'],
  [/\bpas d'accord\b/, "je ne suis pas d'accord"],
  [/\b(vais|va|sens) pas\b|\bpas bien\b|\bpas en forme\b/, 'je ne me sens pas bien'],
  [/\bpas bon\b/, 'pas bon'],
  [/\b(touche|touchez|toucher) pas\b/, 'ne pas toucher'],
];

const AVANT_LE_PAS = new Set('un le des les ce ces mes tes ses premier premiers grand grands petit petits faux quelques deux trois quatre de'.split(' '));

const vide = (w) => w.length < 3 || VIDES.has(w);
const APPOINT = new Set('encore bien aller faire avoir etre mettre prendre vouloir pouvoir petit petite grand grande vrai vraie autre dit dire regarde veux pris prend prends mis met mets fait trop peu seulement juste beaucoup fort gros grosse'.split(' '));

// ---------- « J'ai mangé », « Je joue », « Regarde-moi » : la banque ne connaît que « manger », « jouer », « regarder »
const IRREGULIERS = { bu: 'boire', bois: 'boire', boit: 'boire', lu: 'lire', lis: 'lire', lit: 'lire', vu: 'voir', vois: 'voir', voit: 'voir', dormi: 'dormir', dors: 'dormir', dort: 'dormir', ri: 'rire', ris: 'rire', rit: 'rire', rigole: 'rire',
  couru: 'courir', cours: 'courir', court: 'courir', ecrit: 'ecrire', ecris: 'ecrire', grandi: 'grandir', sorti: 'sortir', sortie: 'sortir', sors: 'sortir', parti: 'partir', partie: 'partir', pars: 'partir', part: 'partir',
  venu: 'venir', venue: 'venir', viens: 'venir', vient: 'venir', attends: 'attendre', attendu: 'attendre', entends: 'entendre', entendu: 'entendre', comprends: 'comprendre', compris: 'comprendre',
  perdu: 'perdre', perdue: 'perdre', perds: 'perdre', reussi: 'reussir', appelle: 'appeler', appelles: 'appeler', battu: 'taper', battue: 'taper', mordu: 'mordre', mordue: 'mordre' };
// ceux-là disent l'essentiel de la phrase, même quand il y a un nom : « Mon jouet est cassé », « On m'a poussée »
const FORTS = new Set('casser perdre manquer pousser taper frapper gronder embeter mordre tomber pleurer piquer gratter bruler chatouiller'.split(' '));
const AVEC_LA_CHOSE = new Set(['casser', 'perdre', 'manquer']); // et la chose (ou la personne) dans le coin
const ADJECTIFS = new Set('fatigue fatiguee fache fachee enerve enervee mouille mouillee desole desolee'.split(' '));
const ORDRES = new Set('regarde ecoute attends viens raconte aide laisse donne reste mange dors bois arrete'.split(' '));
const AVANT_VERBE = new Set("je tu il elle on ils elles me te se y ca ai as a ont avons avez".split(' ')), ADVERBES = new Set('bien trop rien pas beaucoup tout encore plus deja un peu'.split(' '));
const connu = (k) => k in PREFERE || !!(MOTS[k] && MOTS[k].length);
/** Les mots de la phrase, sans accents ; « ~ » marque un participe (« fermé », pas « la ferme »). */
function decouper(texte) {
  const t = String(texte || '').normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/-(moi|toi|nous|vous)(?![\p{L}])/gu, ' $1')
    .replace(/(^|[^\p{L}'])((?:le|la|les|un|une|des|du|au|aux|ce|cette|mon|ma|mes|ton|ta|tes|son|sa|ses|de|en|chez)\s+)?((?:[\p{L}]+')?[\p{L}]+?)(é|ée|és|ées)(?![\p{L}])/gu, (tout, avant, art, base, fin) => (art || /^[ld]'/.test(base) ? tout : tout + '~'));
  return norm(t).split(' ').filter(Boolean);
}
const nu = (w) => (w.endsWith('~') ? w.slice(0, -1) : w);
/** L'infinitif du mot n° i si c'est un verbe de la banque, sinon ''. */
function infinitif(mots, i) {
  const participe = mots[i].endsWith('~');
  let w = nu(mots[i]), lie = false;
  const e = w.match(/^(j|m|t|s|n|qu)'(.+)$/);
  if (e) { w = e[2]; lie = true; }
  if (ADJECTIFS.has(w) || w.length < 2) return '';
  if (!participe && !lie && !(i === 0 && ORDRES.has(w))) {
    let k = i - 1;
    while (k > 0 && ADVERBES.has(nu(mots[k]))) k--;
    const p = k < 0 ? '' : nu(mots[k]), etre = /(^|')(est|suis|es|sont|etait|etais)$/.test(p) && p !== "c'est" && p !== "c'etait";
    if (!(AVANT_VERBE.has(p) || /'(ai|as|a|ont|y)$/.test(p) || (etre && IRREGULIERS[w]))) return '';
  }
  if (IRREGULIERS[w]) return connu(IRREGULIERS[w]) ? IRREGULIERS[w] : '';
  const m = w.match(/^(.{2,}?)(ees|ee|es|ent|e)$/);
  return m && connu(m[1] + 'er') ? m[1] + 'er' : '';
}
/** « J'ai mangé », « Je m'amuse », « Regarde-moi » : un verbe et des petits mots, rien d'autre. */
function verbeSeul(mots) {
  let v = '';
  for (let i = 0; i < mots.length; i++) {
    const inf = infinitif(mots, i), w = nu(mots[i]), e = w.match(ELISION), g = e ? e[1] : w;
    if (inf && !v) { v = inf; continue; }
    if (inf || !(vide(g) || APPOINT.has(g) || g === 'moi' || g === 'toi')) return '';
  }
  return v;
}

function negatif(mots) {
  const ne = mots.some((m) => m === 'ne' || m.startsWith("n'"));
  for (let i = 0; i < mots.length; i++) {
    if (mots[i] === 'pas' && (i === 0 || !AVANT_LE_PAS.has(mots[i - 1]))) return { oui: true, ne };
    if (ne && (mots[i] === 'plus' || mots[i] === 'jamais' || mots[i] === 'rien')) return { oui: true, ne };
  }
  return { oui: false, ne };
}

export function estNegatif(texte) {
  const t = norm(texte);
  return t.length > 0 && negatif(t.split(' ')).oui;
}

function direct(k) {
  if (k in PREFERE) return PREFERE[k];
  const l = MOTS[k];
  if (l && l.length) return l[0];
  const a = ALIAS[k];
  if (a && MOTS[a] && MOTS[a].length) return MOTS[a][0];
  return 0;
}

function exact(k) {
  let id = direct(k);
  if (id) return id;
  if (k.length > 1 && /[sxe]$/.test(k)) { id = direct(k.slice(0, -1)); if (id) return id; }  // pommes → pomme, fatiguée → fatigué
  if (k.indexOf(' ') < 0 && TETES[k]) return TETES[k];                                       // tartine → tartine à la tomate
  return 0;
}

/** Le picto d'un texte français : { id, barre } (id 0 : aucun ; barre : la phrase nie la chose dessinée). */
export function trouver(texte) {
  const rien = { id: 0, barre: false };
  if (!MOTS) return rien;
  let t = norm(texte);
  if (!t || SANS.has(t)) return rien;
  let id = PREFERE[t] || 0;
  if (id) return { id, barre: false };
  const seul = estNegatif(texte) ? '' : verbeSeul(decouper(texte));
  if (seul && (id = exact(seul))) return { id, barre: false };
  if ((id = exact(t))) return { id, barre: false };
  for (let i = 0; i < 3; i++) {
    const m = t.match(ARTICLE);
    if (!m) break;
    const t2 = t.slice(m[0].length).trim();
    if (!t2 || t2 === 'ca' || t2 === 'pas') break; // « Je veux ça » : pas le calcium ; « Je veux pas » : pas une trace de pas
    t = t2;
    if ((id = exact(t))) return { id, barre: false };
  }
  let mots = decouper(texte);
  let barre = false;
  const neg = negatif(mots);
  if (neg.oui) {
    for (const [rx, cle] of NEGATIONS) if (rx.test(t) && (id = exact(cle))) return { id, barre: false };
    for (let n = Math.min(4, mots.length); n >= 2; n--)
      for (let s = 0; s + n <= mots.length; s++) {
        const groupe = mots.slice(s, s + n).map(nu);
        if (!groupe.includes('pas')) continue;
        const g = groupe.join(' ');
        if (MOTS[g]) return { id: exact(g), barre: false };
      }
    mots = mots.filter((x) => x !== 'ne' && x !== 'pas' && x !== 'jamais' && !(neg.ne && x === 'plus'))
      .map((x) => (x.startsWith("n'") ? x.slice(2) : x)).filter(Boolean);
    barre = true;
    const reste = mots.map(nu).join(' ');
    if (PREFERE[reste]) return { id: PREFERE[reste], barre }; // « Je peux pas » : pouvoir, barré
    if (!mots.length || mots.every((x) => vide(nu(x)))) return rien;
    if ((id = exact(reste))) return { id, barre };
    const nie = verbeSeul(mots);
    if (nie && (id = exact(nie))) return { id, barre };
  }
  const verbes = mots.map((_, i) => infinitif(mots, i));
  mots = mots.map(nu);
  // d'abord les verbes qui disent tout (« On m'a poussée ») ; puis les noms (« J'ai mangé un gâteau » : le gâteau) ;
  // puis les autres verbes ; et les mots d'appoint en dernier (« Je veux encore jouer » : jouer)
  for (const v of verbes) if (FORTS.has(v) && (id = exact(v))) return { id, barre };
  for (const appoint of [false, true]) {
    for (let n = Math.min(3, mots.length); n >= 1; n--)
      for (let s = 0; s + n <= mots.length; s++) {
        let g;
        if (n === 1) {
          if (verbes[s]) continue;
          g = mots[s];
          const e = g.match(ELISION);
          if (e) g = e[1];
          if (vide(g) || (!appoint && APPOINT.has(g))) continue;
        } else {
          if (mots.slice(s, s + n).every(vide)) continue;
          g = mots.slice(s, s + n).join(' ');
          if (!appoint && /^(un|une|je|tu|on|ca|j'|c')( |[a-z])/.test(g)) continue; // « un peu froide » : le froid ; « je sais nager » : nager
        }
        if ((id = exact(g))) return { id, barre };
      }
    if (!appoint) for (const v of verbes) if (v && (id = exact(v))) return { id, barre };
  }
  if (String(texte || '').toLowerCase().includes('où') && (id = exact('ou'))) return { id, barre: false };
  return rien;
}

// « nature », pour un yaourt, veut dire « sans rien » : le pot tout seul, pas un paysage.
const NEUTRES = new Set('nature naturel normal normale simple classique ordinaire'.split(' '));
const GENERIQUES = new Set('parfum parfums gout gouts couleur couleurs sorte sortes genre genres type marque prefere preferes preferer aimes voudrais mange manger quel quelle quels quelles lequel laquelle comment combien quand pourquoi'.split(' '));
const LIENS = /(?: au| aux| a la| a| de la| de| du| des| en| avec| d'| l')+$/;
const sansArticle = (s) => { let t = norm(s); for (let i = 0; i < 3; i++) { const m = t.match(ARTICLE); if (!m) break; const u = t.slice(m[0].length).trim(); if (!u) break; t = u; } return t; };

// les pictos qui disent déjà « non » ou « ne … pas » : on ne les barre pas une deuxième fois
let NEGATIFS = null;
function negatifs() {
  if (!NEGATIFS) { NEGATIFS = new Set(); for (const k in MOTS) if (/(^| )(pas|ne|jamais|non)( |$)|(^| )n'/.test(k)) MOTS[k].forEach((id) => NEGATIFS.add(id)); }
  return NEGATIFS;
}
function motDansPhrase(mot, phrase) {
  const m = norm(mot).replace(/'/g, ' '), p = ` ${norm(phrase).replace(/'/g, ' ')} `;
  const tige = /[ei]r$/.test(m) ? m.slice(0, -1) : m; // « Elle m'a pas écouté », mot : « écouter »
  return m.length >= 3 && [m, tige].some((x) => ['', 's', 'e', 'es'].some((f) => p.includes(` ${x}${f} `)));
}

/**
 * L'image d'UNE CASE parmi d'autres : deux cases d'une même grille ne doivent pas porter la même image, sinon l'enfant ne
 * peut pas choisir. La banque n'a qu'un seul « yaourt » : pour « Vanille » (mot : « yaourt vanille »), on dessine la
 * vanille, avec le petit pot dans le coin (« coin »). « pris » : ce que montrent déjà les cases de cette grille.
 */
// Des réponses toutes faites : leur image ne dépend pas de la question (« Rien » n'est pas une assiette de pâtes).
const TOUTES_FAITES = new Set(['rien', 'les deux', 'tous les deux', 'je ne sais pas', 'je sais pas', 'personne', 'tout', 'aucun', 'aucune', 'un peu', 'beaucoup', 'plus tard', 'pas maintenant', 'peut-etre', 'oui', 'non', 'nulle part', "d'accord"]);

// Où l'enfant a mal : la vraie image de cette douleur si la banque l'a, sinon l'endroit, avec la douleur dans le coin.
const DOULEUR = 30620, MAUX = { tete: 28651, ventre: 28766, oreille: 28778, gorge: 28762, dent: 10263, dos: 7775, fesse: 11242, jambe: 28770, pied: 35809 };
const ORANGE = 2888; // la couleur, pas le fruit
/** Ce qui ne se devine pas mot à mot : { id, coin } ou null. */
function SPECIAUX(t, rep, q) {
  let m = t.match(/(?:^| )mal (?:au |a la |aux |a l'|a mon |a ma |a mes )([a-z]+)/);
  if (m) { const ou = MAUX[m[1]] || MAUX[m[1].replace(/s$/, '')]; if (ou) return { id: ou }; const id = exact(m[1]); if (id) return { id, coin: DOULEUR }; }
  if (/(^| )(m'a|m'ont) (pris|vole|arrache)( |$)/.test(t)) return { id: 16869 };
  if (/(^| )(me|te|se) changer$/.test(t)) return { id: 2781 };
  if (rep === 'orange' && (/couleur|peindre|peinture|pull|feutre|crayon/.test(q) || (/^(le )?orange$/.test(t) && !/fruit|mang|gout|dessert/.test(q)))) return { id: ORANGE };
  return null;
}
const COULEURS = / (rouge|bleu|bleue|jaune|vert|verte|orange|violet|violette|rose|noir|noire|blanc|blanche|marron|gris|grise)s?$/;

export function trouverCase(c, question, pris) {
  const { texte = '', emoji = '' } = c;
  let mot = TOUTES_FAITES.has(norm(texte)) || APPOINT.has(norm(c.mot)) || norm(c.mot) === 'un peu' ? texte : c.mot || '';
  // les baskets qu'on met aux pieds, pas le basket qu'on joue
  if (/(^| )basket( |$)/.test(norm(mot)) && !/(^| )(au|le|du|un) basket( |$)/.test(norm(texte))) mot = norm(mot).replace(/(^| )basket( |$)/, '$1baskets$2');
  // « Mon jouet est cassé », « Maman me manque » : c'est la phrase qui compte, pas le seul nom donné par l'IA
  const phrase = decouper(texte), fort = phrase.map((_, i) => infinitif(phrase, i)).find((v) => AVEC_LA_CHOSE.has(v)) || (/(^| )(me|te|lui) manque( |$)/.test(norm(texte)) ? 'manquer' : '');
  if (fort) mot = texte;
  const rep = sansArticle(texte), m = sansArticle(mot), entier = norm(texte);
  const special = SPECIAUX(entier, rep, norm(question));
  let r, coin = 0;
  if (special) { r = { id: special.id, barre: estNegatif(texte) }; coin = special.coin || 0; }
  else {
    const sur = PREFERE[entier] || (rep in PREFERE && !verbeSeul(phrase) && !(m.length > rep.length && m.includes(rep)) ? PREFERE[rep] : 0);
    r = sur ? { id: sur, barre: false } : mot ? trouver(mot) : trouverEnContexte(texte, question);
    if (r.id && !r.barre && rep && m.length > rep.length && !exact(m) && /[ ']$/.test(m.slice(0, -rep.length)) && m.endsWith(rep)) {
      const tete = trouver(m.slice(0, -rep.length).trim().replace(LIENS, '')).id || r.id, propre = NEUTRES.has(rep) ? 0 : trouver(rep).id;
      if (propre && propre !== tete) { r = { id: propre, barre: false }; coin = tete; }
      else r = { id: tete, barre: false };
    }
    if (fort && !r.barre && r.id === exact(fort)) { const chose = trouver(phrase.filter((_, i) => !infinitif(phrase, i) && nu(phrase[i]) !== 'manque').map(nu).join(' ')).id; if (chose && chose !== r.id) coin = chose; }
    // « Le pull rouge » : le pull, avec sa couleur dans le coin (la banque n'a qu'un pull, vert)
    const teinte = !coin && !r.barre && !sur && !exact(m || rep) && (m || rep).match(COULEURS);
    if (teinte && r.id) { const chose = trouver((m || rep).slice(0, teinte.index)).id, ton = teinte[1] === 'orange' ? ORANGE : trouver(teinte[1]).id; if (chose && ton && chose !== ton) { r = { id: chose, barre: false }; coin = ton; } }
    // « Je n'ai pas faim » dessiné par « faim » : barré, sinon l'image dirait le contraire de la phrase
    if (mot && m !== 'rien' && r.id && !coin && !r.barre && !negatifs().has(r.id) && estNegatif(texte) && motDansPhrase(mot, texte)) r = { id: r.id, barre: true };
  }
  if (!pris || !r.id) return { ...r, coin };
  const cle = () => `${r.id}/${coin}/${r.barre}`, mots = (m || rep).split(' '), deja = pris.get(cle());
  if (deja) {   // la même image est déjà là : on ajoute dans le coin ce qui fait la différence, sinon l'emoji de cette case
    const diff = mots.filter((w) => !deja.mots.includes(w)).join(' '), d = diff && !NEUTRES.has(diff) ? trouver(diff).id : 0;
    if (!coin && d && d !== r.id) coin = d;
    else if (emoji && emoji !== deja.emoji) return { id: 0, barre: false, coin: 0 };
  }
  if (!pris.has(cle())) pris.set(cle(), { mots, emoji });
  return { ...r, coin };
}

/** Le picto d'une réponse courte dans le contexte de la question : « Nature » après « quel yaourt ? » → yaourt nature. */
export function trouverEnContexte(texte, question) {
  if (!MOTS) return { id: 0, barre: false };
  let rep = norm(texte);
  for (let i = 0; i < 3; i++) { const m = rep.match(ARTICLE); if (!m) break; rep = rep.slice(m[0].length).trim(); }
  if (!rep || !question || estNegatif(texte)) return trouver(texte);
  const noms = [...new Set(norm(question).split(' ').filter((w) => w.length >= 4 && MOTS[w] && !vide(w)))];
  for (const n of noms) {
    if (n === rep) continue;
    if (NEUTRES.has(rep)) { if (GENERIQUES.has(n)) continue; const id = exact(n); if (id) return { id, barre: false }; }
    for (const c of [`${n} ${rep}`, `${n} au ${rep}`, `${n} a la ${rep}`, `${n} a l'${rep}`, `${n} aux ${rep}`, `${n} de ${rep}`, `${n} d'${rep}`, `${rep} ${n}`, `${rep} de ${n}`])
      if (MOTS[c] && MOTS[c].length) return { id: MOTS[c][0], barre: false };
  }
  return trouver(texte);
}

/** Pour l'adulte qui choisit une image : les pictos qui correspondent à ce qu'il tape (24 au plus). */
export function chercher(texte, max = 24) {
  if (!MOTS) return [];
  const t = norm(texte);
  if (!t) return [];
  const vus = new Set();
  const res = [];
  const ajoute = (l) => { for (const id of l || []) { if (res.length >= max) return; if (!vus.has(id)) { vus.add(id); res.push(id); } } };
  ajoute(MOTS[t]);
  const p = trouver(texte);
  if (p.id) ajoute([p.id]);
  if (t.length >= 3) {
    // les libellés qui commencent par ce mot, puis ceux qui le contiennent
    const debut = [], dedans = [];
    for (const k in MOTS) {
      if (k === t) continue;
      if (k.startsWith(t + ' ') || k.startsWith(t)) debut.push(k);
      else if (k.includes(' ' + t)) dedans.push(k);
      if (debut.length > 60) break;
    }
    debut.sort((a, b) => a.length - b.length).forEach((k) => ajoute(MOTS[k].slice(0, 2)));
    dedans.sort((a, b) => a.length - b.length).slice(0, 30).forEach((k) => ajoute(MOTS[k].slice(0, 1)));
  }
  return res;
}

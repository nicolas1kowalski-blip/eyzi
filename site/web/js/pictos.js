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
  rien: 29839, "pas d'accord": 37182, plus: 5508, bon: 32340, avocat: 8009, glace: 35209, poulet: 4952, 'un peu': 5546, coeur: 8020, crepe: 38311, fini: 28429, "c'est fini": 28429, jambon: 2963, riz: 39387,
  calin: 4550, 'gros calin': 4550, dessiner: 8088, peindre: 5574, peinture: 35793, tablette: 28099, jardin: 30608, froid: 35557, 'avoir froid': 35557, 'trop froid': 26865, chaud: 2300,
  'avoir chaud': 2300, verre: 2610, lego: 8508, legos: 8508, briques: 8508, brique: 8508, cubes: 4930, 'jeu de construction': 4935, construire: 4935, construction: 4935, serre: 4643, 'se changer': 2781,
  'ballon de baudruche': 2408, marche: 37527, vacances: 39446, triangle: 4763, 'dessin anime': 8089, 'dessins animes': 8089, 'regarder un dessin anime': 8089, tomber: 29674, tombe: 29674, tombee: 29674,
  'avoir peur': 10261, 'trop long': 8109, longtemps: 8109, baskets: 36680, lire: 28643, lecture: 28643, serviette: 2593, 'salle de bain': 33954, 'salle de bains': 33954, classe: 33078,
  'toute la classe': 33078, ensemble: 39801, histoire: 8346, appeler: 38375, telephoner: 38375, jaloux: 36911, brioche: 38491, carte: 7215, pousser: 15375, poussee: 15375, pousse: 15375, taper: 34496,
  frapper: 34496, tape: 34496, dispute: 4634, 'se disputer': 4634, casser: 4736, casse: 4736, perdu: 6175, perdre: 6175, casque: 36357, 'se laver': 2371, laver: 8975, partager: 26377, graines: 3371,
  grains: 3371, caresser: 35471, foin: 6163, paille: 6164, jardiner: 2816, arroser: 2816, secret: 9037, rigolo: 30393, drole: 30393, amusant: 30393, rire: 30393, mauvais: 5504, copain: 8487,
  copine: 8486, copains: 6975, copines: 6975, amis: 6975, dehors: 2806, confiture: 36988, pipi: 2430, 'faire pipi': 2430, bravo: 4563, bientot: 32749, dommage: 2606, 'petite soeur': 2422,
  'grande soeur': 2422, 'petit frere': 2423, 'grand frere': 2423, nounou: 2476, tonton: 30255, tata: 30271, film: 34319, bleu: 4869, bobo: 8331, mal: 30620, 'avoir mal': 30620, 'a pied': 2432,
  'ca va': 5397, 'ca va aller': 5397, 'ca va mieux': 5397, 'cœur': 8020, 'petite sœur': 2422, 'grande sœur': 2422, balle: 3241, figurine: 9813, figurines: 9813, energie: 39090, "plein d'energie": 39090,
  'en forme': 39090, tartine: 2494, 'lunettes de bain': 3105, 'lunettes de piscine': 3105, 'lunettes de natation': 3105, bassin: 3142, 'petit bassin': 3142, 'grand bassin': 3142,
  'mains sur les oreilles': 39871, 'se boucher les oreilles': 39871, 'boucher les oreilles': 39871, 'trop de bruit': 36165, bruit: 36165, 'trop fort': 36165, brassards: 15455,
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
const APPOINT = new Set('encore bien aller faire avoir etre mettre prendre vouloir pouvoir petit petite grand grande vrai vraie autre dit dire regarde veux pris prend prends mis met mets fait trop peu seulement juste'.split(' '));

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
  let id = exact(t);
  if (id) return { id, barre: false };
  for (let i = 0; i < 3; i++) {
    const m = t.match(ARTICLE);
    if (!m) break;
    const t2 = t.slice(m[0].length).trim();
    if (!t2) break;
    t = t2;
    if ((id = exact(t))) return { id, barre: false };
  }
  let mots = t.split(' ').filter(Boolean);
  let barre = false;
  const neg = negatif(mots);
  if (neg.oui) {
    for (const [rx, cle] of NEGATIONS) if (rx.test(t) && (id = exact(cle))) return { id, barre: false };
    for (let n = Math.min(4, mots.length); n >= 2; n--)
      for (let s = 0; s + n <= mots.length; s++) {
        const groupe = mots.slice(s, s + n);
        if (!groupe.includes('pas')) continue;
        const g = groupe.join(' ');
        if (MOTS[g]) return { id: exact(g), barre: false };
      }
    mots = mots.filter((x) => x !== 'ne' && x !== 'pas' && x !== 'jamais' && !(neg.ne && x === 'plus'))
      .map((x) => (x.startsWith("n'") ? x.slice(2) : x)).filter(Boolean);
    if (!mots.length || mots.every(vide)) return rien;
    barre = true;
    if ((id = exact(mots.join(' ')))) return { id, barre };
  }
  // deux passages : les mots qui portent l'image d'abord (« Je veux encore jouer » : jouer), les mots d'appoint ensuite
  for (const appoint of [false, true]) for (let n = Math.min(3, mots.length); n >= 1; n--)
    for (let s = 0; s + n <= mots.length; s++) {
      let g;
      if (n === 1) {
        g = mots[s];
        const e = g.match(ELISION);
        if (e) g = e[1];
        if (vide(g) || (!appoint && APPOINT.has(g))) continue;
      } else {
        if (mots.slice(s, s + n).every(vide)) continue;
        g = mots.slice(s, s + n).join(' ');
        if (!appoint && g === 'un peu') continue; // « un peu froide » : le froid
      }
      if ((id = exact(g))) return { id, barre };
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

const COULEURS = / (rouge|bleu|bleue|jaune|vert|verte|orange|violet|violette|rose|noir|noire|blanc|blanche|marron|gris|grise)s?$/;

export function trouverCase(c, question, pris) {
  const { texte = '', emoji = '' } = c;
  let mot = TOUTES_FAITES.has(norm(texte)) || APPOINT.has(norm(c.mot)) || norm(c.mot) === 'un peu' ? texte : c.mot || '';
  // les baskets qu'on met aux pieds, pas le basket qu'on joue
  if (/(^| )basket( |$)/.test(norm(mot)) && !/(^| )(au|le|du|un) basket( |$)/.test(norm(texte))) mot = norm(mot).replace(/(^| )basket( |$)/, '$1baskets$2');
  const rep = sansArticle(texte), m = sansArticle(mot);
  const sur = rep in PREFERE && !(m.length > rep.length && m.includes(rep)) ? PREFERE[rep] : 0;
  let r = sur ? { id: sur, barre: false } : mot ? trouver(mot) : trouverEnContexte(texte, question);
  let coin = 0;
  if (r.id && !r.barre && rep && m.length > rep.length && !exact(m) && /[ ']$/.test(m.slice(0, -rep.length)) && m.endsWith(rep)) {
    const tete = trouver(m.slice(0, -rep.length).trim().replace(LIENS, '')).id || r.id, propre = NEUTRES.has(rep) ? 0 : trouver(rep).id;
    if (propre && propre !== tete) { r = { id: propre, barre: false }; coin = tete; }
    else r = { id: tete, barre: false };
  }
  // « Le pull rouge » : le pull, avec sa couleur dans le coin (la banque n'a qu'un pull, vert)
  const teinte = !coin && !r.barre && !sur && !exact(m || rep) && (m || rep).match(COULEURS);
  if (teinte && r.id) { const chose = trouver((m || rep).slice(0, teinte.index)).id, ton = trouver(teinte[1]).id; if (chose && ton && chose !== ton) { r = { id: chose, barre: false }; coin = ton; } }
  // « Je n'ai pas faim » dessiné par « faim » : barré, sinon l'image dirait le contraire de la phrase
  if (mot && m !== 'rien' && r.id && !coin && !r.barre && !negatifs().has(r.id) && estNegatif(texte) && motDansPhrase(mot, texte)) r = { id: r.id, barre: true };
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

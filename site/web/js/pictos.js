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

const PREFERE = { "pas d'accord": 37182, plus: 5508, bon: 32340, avocat: 8009, glace: 2420, poulet: 4952, 'un peu': 5546, coeur: 8020, 'cœur': 8020 };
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
  for (let n = Math.min(3, mots.length); n >= 1; n--)
    for (let s = 0; s + n <= mots.length; s++) {
      let g;
      if (n === 1) {
        g = mots[s];
        const e = g.match(ELISION);
        if (e) g = e[1];
        if (vide(g)) continue;
      } else {
        if (mots.slice(s, s + n).every(vide)) continue;
        g = mots.slice(s, s + n).join(' ');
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
  return m.length >= 3 && ['', 's', 'e', 'es'].some((f) => p.includes(` ${m}${f} `));
}

/**
 * L'image d'UNE CASE parmi d'autres : deux cases d'une même grille ne doivent pas porter la même image, sinon l'enfant ne
 * peut pas choisir. La banque n'a qu'un seul « yaourt » : pour « Vanille » (mot : « yaourt vanille »), on dessine la
 * vanille, avec le petit pot dans le coin (« coin »). « pris » : ce que montrent déjà les cases de cette grille.
 */
export function trouverCase(c, question, pris) {
  const { texte = '', mot = '', emoji = '' } = c, rep = sansArticle(texte), m = sansArticle(mot);
  let r = mot ? trouver(mot) : trouverEnContexte(texte, question);
  let coin = 0;
  if (r.id && !r.barre && rep && m.length > rep.length && !exact(m) && /[ ']$/.test(m.slice(0, -rep.length)) && m.endsWith(rep)) {
    const tete = trouver(m.slice(0, -rep.length).trim().replace(LIENS, '')).id || r.id, propre = NEUTRES.has(rep) ? 0 : trouver(rep).id;
    if (propre && propre !== tete) { r = { id: propre, barre: false }; coin = tete; }
    else r = { id: tete, barre: false };
  }
  // « Je n'ai pas faim » dessiné par « faim » : barré, sinon l'image dirait le contraire de la phrase
  if (mot && r.id && !coin && !r.barre && !negatifs().has(r.id) && estNegatif(texte) && motDansPhrase(mot, texte)) r = { id: r.id, barre: true };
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

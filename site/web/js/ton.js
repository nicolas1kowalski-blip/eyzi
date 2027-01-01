// La couleur d'une réponse : ce qui est positif sur du vert, ce qui est négatif sur du rouge, le reste ne change pas.
// « Oui » est vert, « Non » est rouge, partout. La même règle que l'application Windows (Lib/Ton.cs) :
// les deux sont vérifiées avec les mêmes phrases (web-outils/tons-attendus.json).
const plat = (t) => String(t || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/[^a-z0-9'?]+/g, ' ').replace(/ *\? */g, ' ?').trim();

const SAIS_PAS = /\bsais pas\b|\bpeut etre\b|\bca depend\b|\bpas encore\b|\bcomme ci\b|\bbof\b/;
const OUI = /^(?:oui|ouais|d'accord|ok|bien sur|volontiers|avec plaisir|pas de probleme|pas de souci|pas mal)\b|^encore$/;
const NON = /^(?:non|stop|arrete|arretez)\b/;
const REFUS = /\baime(?:s|nt)? (?:pas|plus)\b|\bpas envie\b|\b(?:veux|veut) (?:pas|plus)\b|\bva pas\b|\bpas bien\b|\bpas (?:tres|trop) bien\b|\bpas (?:bon|bonne|content|contente|maintenant)\b/;
const NIE = /\bpas\b|\bjamais\b|\baucune?\b|\brien\b|\bnulle part\b|\b(?:n'\w+|ne \w+) plus\b/;
const MAL = /\b(?:mal|maux|douleur|triste|tristesse|colere|fache|fachee|enerve|enervee|peur|fatigue|fatiguee|epuise|epuisee|malade|fievre|vomi|vomir|nausee|ennuie|ennuye|degoute|degoutee|beurk|deteste|nul|nulle|horrible|mauvais|mauvaise|stresse|stressee|inquiet|inquiete|angoisse|decu|decue|jaloux|jalouse|pleure|pleurer|cauchemar|arreter)\b|\bsens seule?\b|\btrop (?:de bruit|fort|chaud|froid|dur|long|vite)\b|\bca (?:gratte|pique|brule|serre)\b|\bmoins bien\b/;
const BIEN = /\b(?:content|contente|heureux|heureuse|joyeux|joyeuse|joie|super|genial|geniale|youpi|bravo|aime|adore|bien|mieux|drole|rigolo|rigolote|amuse|amusee|amusant|fier|fiere|calme|chouette|magnifique|envie|gagne)\b|\bca va\b|\ben forme\b|\bc'(?:est|etait) (?:trop |tres )?(?:bon|beau|belle)\b/;

function juger(t) {
  if (!t || t.endsWith('?')) return 0;                 // « Ça va ? » est une question, pas une réponse
  if (OUI.test(t)) return 1; if (NON.test(t)) return -1;
  if (SAIS_PAS.test(t)) return 0;
  if (REFUS.test(t)) return -1;
  if (NIE.test(t)) return MAL.test(t.replace(/\bnulle part\b/, '')) ? 1 : -1;    // « Je n'ai pas mal » : une bonne nouvelle
  return MAL.test(t) ? -1 : BIEN.test(t) ? 1 : 0;
}
/** « Oui » et « Non » tout court : le vert et le rouge francs du tableau Parler ; les autres, plus doux. */
export const franc = (texte) => /^(?:oui|non)\b/.test(plat(texte));
/** 1 : positif, -1 : négatif, 0 : ni l'un ni l'autre. On juge ce qui est écrit sur la case (pas « J'aime la piscine » dit pour « La piscine » :
 *  à « Qu'est-ce que tu aimes ? », tout serait vert, et la couleur ne dirait plus rien). */
export const ton = (texte) => juger(plat(texte));
/** Les classes de la case (app.css) : « bien » ou « mal », et « franc » pour oui et non. */
export const classeTon = (texte) => { const t = ton(texte); return t ? (t > 0 ? ' bien' : ' mal') + (franc(texte) ? ' franc' : '') : ''; };

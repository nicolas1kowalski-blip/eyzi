// 👪 « Mamie » dans les appels, « Mamie Jeanne » dans le passeport : la même personne. La règle qui le dit ; la même que sur la tablette
// (desktop/MesPremiersJeux/Lib/QuiEstCe.cs), vérifiée avec les mêmes noms (web-outils/gens-attendus.mjs). Dans le doute, personne n'est relié.
import { GENS, gens, fichePersonne } from './passeport.js';

const net = (t) => String(t || '').normalize('NFC').replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/’/g, "'").replace(/\s+/g, ' ').replace(/[\s!.]+$/, '').trim();
/** Sans accents ni majuscules, à la même longueur : pour couper le vrai texte au même endroit. */
const plat = (t) => Array.from(String(t || '')).map((c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0]?.toLowerCase() || c).join('');
const bord = (t) => t.replace(/^[\s,:()-]+|[\s,:()-]+$/g, '');
const PARENTS = ['papa', 'maman', 'mamie', 'papi'];

/** « Tata Julie » : une tante, Julie. « La maman de Léa » n'est pas maman. `net` : un nom tout seul, pas un bout de phrase. */
export function decouper(nom) {
  const o = net(nom), s = plat(o); let m = null, g = null;
  for (const x of GENS) { const q = s.match(x.dit); if (q && (!m || q.index < m.index || (q.index === m.index && q[0].length > m[0].length))) { m = q; g = x; } }
  if (!m || /^ ?(?:de |d'|du |des )/.test(s.slice(m.index + m[0].length))) return { role: '', reste: o, net: true };
  let avant = o.slice(0, m.index), apres = bord(o.slice(m.index + m[0].length));
  const petit = plat(avant).match(/(?:^|\s)(?:ma|mon|ta|ton|sa|son|notre|la|le|l')\s*$/); if (petit) avant = avant.slice(0, petit.index);
  avant = bord(avant); const sa = plat(apres).match(/^(?:c'est|s'appelle|qui s'appelle)\s+/); if (sa) apres = apres.slice(sa[0].length);
  const reste = apres || avant;
  return { role: g.cle, reste, net: !avant && (!reste || /^\p{Lu}[^\s]*(?: \p{Lu}[^\s]*)?$/u.test(reste)) };
}
/** Le prénom d'une fiche ; les plus anciennes ne le notaient pas à part. */
export function prenomDe(f) {
  if (f.prenom != null) return f.prenom;
  if (f.role === 'papa' || f.role === 'maman') return f.sous || '';
  const d = decouper(f.titre); return d.role && d.role === f.role ? d.reste : f.titre || '';
}
function meme(a, b, exact) {
  a = plat(net(a)); b = plat(net(b)); if (!a || !b) return false; if (a === b) return true; if (exact) return false;
  const x = a.split(' '), y = b.split(' '); return x[0] === y[0] && (x.length === 1 || y.length === 1);      // « Julie » et « Julie Martin »
}
/** Qui, dans ces fiches, porte ce nom ? null : personne, ou on n'est pas sûr. `seul` : le nom seul, rien autour. */
export function trouver(nom, fiches, seul = false) {
  const un = (f) => { const q = fiches.filter(f); return q.length === 1 ? q[0] : null; }, d = decouper(nom), n = net(nom); if (!n || (seul && !d.net)) return null;
  const tout = un((f) => meme(f.titre, n, true) || meme(f.surnom, n, true)); if (tout) return tout;
  if (!d.role) return un((f) => meme(prenomDe(f), n, seul));
  if (!d.reste) return un((f) => f.role === d.role);
  const bon = un((f) => f.role === d.role && (meme(prenomDe(f), d.reste) || meme(f.surnom, d.reste, true))); if (bon) return bon;
  const seule = un((f) => f.role === d.role); if (seule && !prenomDe(seule)) return seule;                    // « Mamie Jeanne » et une fiche « Ma mamie », sans prénom
  return un((f) => f.role !== d.role && !PARENTS.includes(d.role) && !PARENTS.includes(f.role) && meme(prenomDe(f), d.reste, true));      // « Tonton Marc », et Marc est le parrain
}

/** Une fiche où l'on reconnaît quelqu'un (pas « Mon école », pas « la piscine »). */
export const quelquun = (f) => ['famille', 'ecole', 'aides', 'cache'].includes(f.rub) && f.role !== 'ecole' && f.role !== 'classe' && !f.illisible;

/** Qui est qui : pour chaque proche des appels, sa fiche. D'abord ceux que le parent a reliés lui-même (`appel`), puis les noms. */
export function relier(proches, fiches) {
  const par = new Map(), libres = new Set(fiches.filter(quelquun));
  for (const p of proches) { const f = [...libres].find((x) => x.appel && x.appel === p.id); if (f) { par.set(p.id, f); libres.delete(f); } }
  for (const f of [...libres]) if (f.appel && proches.some((p) => p.id === f.appel)) libres.delete(f);
  for (const p of proches) { if (par.has(p.id)) continue; const f = trouver(p.nom, [...libres]); if (f) { par.set(p.id, f); libres.delete(f); } }
  return par;
}
/** Le nom à mettre dans les appels : ce que l'enfant dit (« Maman », « Mamie Jeanne », « Tata Juju »). */
export const nomDAppel = (f) => { const s = net(f.surnom); return (f.role !== 'papa' && f.role !== 'maman' && s && s.length <= 20 ? s[0].toUpperCase() + s.slice(1) : String(f.titre || '')).replace(/[|\r\n]+/g, ' ').trim().slice(0, 24); };
/** La fiche de quelqu'un dont on ne connaît que le nom dans les appels ; null si rien ne dit qui c'est (« Julie »). */
export function ficheDuProche(p) {
  const d = decouper(p.nom), g = gens(d.role); if (!g) return null;
  return { ...fichePersonne(g.cle, d.reste, g.poss), titre: p.nom, sous: '', appel: p.id };
}

// 👪 Reconnaît-on la même personne dans les appels et dans le passeport ? Les mêmes noms servent à la tablette (Lib/QuiEstCe.cs).
//   node web-outils/gens-attendus.mjs
import { readFileSync } from 'node:fs';
globalThis.location ??= { hostname: 'localhost' };
const { trouver } = await import('../site/web/js/gens.js'), D = JSON.parse(readFileSync(new URL('./gens-attendus.json', import.meta.url)));
let faux = 0;
for (const [l, seul] of [[D.cas, false], [D.nets, true]]) for (const [nom, v] of l) { const r = trouver(nom, D.fiches, seul)?.titre || null; if (r !== v) { faux++; console.log(`✗ « ${nom} »${seul ? ' (seul)' : ''} : ${r}, attendu ${v}`); } }
const n = D.cas.length + D.nets.length; console.log(`${n - faux} / ${n}`); process.exit(faux ? 1 : 0);

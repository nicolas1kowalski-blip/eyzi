// node web-outils/tons-attendus.mjs : la couleur des réponses (site/web/js/ton.js), avec les mêmes phrases que Lib/Ton.cs
import fs from 'node:fs'; import { ton } from '../site/web/js/ton.js';
const D = JSON.parse(fs.readFileSync(new URL('./tons-attendus.json', import.meta.url), 'utf8')), nom = { 1: 'vert', '-1': 'rouge', 0: 'neutre' };
const L = [...D.vert.map((t) => [t, 1]), ...D.rouge.map((t) => [t, -1]), ...D.neutre.map((t) => [t, 0])]; let faux = 0;
for (const [t, v] of L) if (ton(t) !== v) { faux++; console.log(`✗ « ${t} » : ${nom[ton(t)]}, attendu ${nom[v]}`); }
console.log(`${L.length - faux} / ${L.length}`); process.exit(faux ? 1 : 0);

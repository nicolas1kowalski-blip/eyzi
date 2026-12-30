// node web-outils/phrases-attendues.mjs : chaque question, la case choisie, et la phrase qui doit être dite. À relancer dès qu'on touche à
// site/web/js/francais.js (et à son jumeau de la tablette, desktop/MesPremiersJeux/Lib/Francais.cs).
import fs from 'fs';
const m = await import('../site/web/js/devine.js'), T = JSON.parse(fs.readFileSync(new URL('./phrases-attendues.json', import.meta.url))); let ko = 0;
for (const [q, t, v] of T) { const r = q === '!' ? m.phraseDe({ texte: 'x', phrase: t }, 'Tu as fait quoi ?') : m.phraseDe({ texte: t }, q); if (r !== v) { ko++; console.log(`✗ ${q} | ${t} → ${r}   (attendu : ${v})`); } }
console.log(`${T.length - ko} justes sur ${T.length}`); process.exitCode = ko ? 1 : 0;

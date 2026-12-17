// L'affiche du calendrier des amis du jour : pour chaque jour de l'année, l'image livrée et le nom de l'ami.
// Sert à relire le catalogue d'un coup d'œil (une image qui ne va pas avec son nom se voit tout de suite).
//   node planche-calendrier.js <dossier de sortie> [colonnes=7] [mois par image=3] [échelle=1]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { AMIS, CALENDRIER, PAQUES } = require('./catalogue.js'); const DESSINS = require('./dessins.js');
const IMAGES = path.join(__dirname, '..', 'MesPremiersJeux', 'Images');
const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const TEINTES = ['#49B6F2', '#F26B8A', '#2EB88A', '#FFC53D', '#2EB88A', '#FF9F43', '#FFC53D', '#FF9F43', '#7E3FF2', '#E0A56A', '#7E3FF2', '#EF5350'];
const [sortie = '.', cols = 7, parImage = 3, echelle = 1] = process.argv.slice(2);
const src = c => 'file://' + path.join(IMAGES, DESSINS[c] ? 'amis' : '', c + '.png');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const cell = (c, n, t) => `<div class="c"><b style="background:${t}">${n}</b><img src="${src(c)}"><span>${cap(AMIS[c][0])}</span></div>`;
const mois = m => `<section><h2 style="color:${TEINTES[m - 1]}">${MOIS[m - 1]}</h2><div class="g">${CALENDRIER[m].trim().split(/\s+/).map((c, i) => cell(c, i + 1, TEINTES[m - 1])).join('')}</div></section>`;
const page = corps => `<html><head><meta charset="utf-8"><style>
body{margin:0;background:#FFF8EC;font:13px 'Nunito','Segoe UI',sans-serif;color:#3B2A5A;padding:18px 18px 8px}
h1{font-size:30px;margin:0 0 4px}p{margin:0 0 12px;font-size:15px}h2{font-size:26px;margin:14px 0 8px}
.g{display:grid;grid-template-columns:repeat(${cols},128px);gap:8px}
.c{position:relative;background:#fff;border-radius:16px;height:150px;text-align:center;box-shadow:0 2px 0 #EADFCB}
.c img{width:104px;height:104px;object-fit:contain;margin-top:10px}.c span{display:block;font-size:12.5px;font-weight:700;line-height:1.05;padding:0 4px}
.c b{position:absolute;left:6px;top:6px;min-width:22px;height:22px;line-height:22px;border-radius:11px;color:#fff;font-size:12px}
</style></head><body>${corps}</body></html>`;
(async () => {
  fs.mkdirSync(sortie, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: cols * 136 + 30, height: 800 }, deviceScaleFactor: +echelle });
  for (let m = 1, k = 1; m <= 12; m += +parImage, k++) {
    let corps = m === 1 ? `<h1>Le calendrier des amis du jour</h1><p>Un ami par jour, toute l'année : ${Object.keys(AMIS).length} amis.</p>` : '';
    for (let i = m; i < m + +parImage && i <= 12; i++) corps += mois(i);
    if (m + +parImage > 12) corps += `<section><h2 style="color:#F26B8A">Pâques (la date change chaque année)</h2><div class="g">${PAQUES.map((c, i) => cell(c, i ? 'L' : 'D', '#F26B8A')).join('')}</div></section>`;
    const f = path.join(sortie, `calendrier-${k}.html`); fs.writeFileSync(f, page(corps));
    await p.goto('file://' + f); await p.screenshot({ path: path.join(sortie, `calendrier-${k}.png`), fullPage: true }); fs.unlinkSync(f);
  }
  await b.close(); console.log('affiches écrites dans', sortie);
})();

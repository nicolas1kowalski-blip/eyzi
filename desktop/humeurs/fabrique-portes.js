// Fabrique les images des portes de l'accueil et des onglets de la barre du haut, rangées dans ../MesPremiersJeux/Images/portes :
//   <monde>-00.png … <monde>-31.png   le personnage d'Eyzi dans le monde (jouer, apprendre, creer, parler), 660 × 448, fond transparent.
//                                     L'image 00 est la pose au repos ; les suivantes sont l'animation jouée quand on regarde la porte
//                                     (12,5 images par seconde, en boucle).
//   objet-<monde>.png                 l'objet seul (et la maison de l'accueil), 288 × 288, pour les onglets.
// Il faut Node avec Playwright (Chromium). Les scènes sont dans portes.js.
// Si pngquant est installé, les images sont ensuite réduites à 256 couleurs (quatre fois plus légères, sans différence visible).
//   node fabrique-portes.js            tout fabriquer
//   node fabrique-portes.js jouer      seulement ce monde
// Le cadre d'une porte : 330 × 224 unités d'écran (dont 40 qui dépassent au-dessus de la porte) ↔ 594 × 403 unités du personnage.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ICI = __dirname, APP = path.join(ICI, '..', 'MesPremiersJeux'), SORTIE = path.join(APP, 'Images', 'portes');
const lire = f => fs.readFileSync(path.join(ICI, f), 'utf8');
const POLICE = fs.readFileSync(path.join(APP, 'Fonts', 'FredokaOne-Regular.ttf')).toString('base64');
const IMAGES = 32, CADENCE = 12.5, SOL = 610, L = 594, H = 403;
const CENTRE = { jouer: 600, apprendre: 600, creer: 572, parler: 600 };      // le milieu du cadre (pas toujours celui du personnage)
// L'autocollant : un contour blanc tout autour (arrondi), et une ombre douce dessous.
const page = (vue, l, h, flou = 5.5) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>@font-face{font-family:'Fredoka One';src:url(data:font/ttf;base64,${POLICE})}
html,body{margin:0;background:transparent;overflow:hidden}svg{display:block}</style></head><body><div id="titre" style="display:none"></div>
<svg id="s" width="${l}" height="${h}" viewBox="${vue}"><defs>
<filter id="autocollant" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="${flou}" result="f"/><feComponentTransfer in="f" result="g"><feFuncA type="linear" slope="14" intercept="-1.1"/></feComponentTransfer>
  <feFlood flood-color="#fff"/><feComposite in2="g" operator="in" result="blanc"/>
  <feGaussianBlur in="g" stdDeviation="5" result="o1"/><feOffset in="o1" dy="9" result="o2"/><feComponentTransfer in="o2" result="ombre"><feFuncA type="linear" slope=".28"/></feComponentTransfer>
  <feFlood flood-color="#2A1C4E"/><feComposite in2="ombre" operator="in" result="ombreC"/>
  <feMerge><feMergeNode in="ombreC"/><feMergeNode in="blanc"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<g filter="url(#autocollant)"><g id="fond"></g><g id="persoG"></g><g id="devant"></g></g></svg>
<script>${lire('rig.js')}</script><script>${lire('scene.js')}</script><script>${lire('portes.js')}</script>
<script>window.pret=(cle,sansPerso)=>{ demarrer(cle); P.ombre.setAttribute('display','none'); if(sansPerso) P.G.setAttribute('display','none'); window.rendu=rendu; };</script></body></html>`;
(async () => {
  const choix = process.argv.slice(2); fs.mkdirSync(SORTIE, { recursive: true });
  const tmp = path.join(process.env.HUMEURS_TMP || require('os').tmpdir(), 'portes-page.html');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 660, height: 448 } }); let err = 0; p.on('pageerror', e => { if (err++ < 8) console.log('  ERREUR JS :', e.message); });
  const charger = async (html, cle, seul) => { fs.writeFileSync(tmp, html); await p.goto('file://' + tmp); await p.evaluate(() => document.fonts.load('74px "Fredoka One"')); await p.evaluate(([c, s]) => window.pret(c, s), [cle, seul]); };
  for (const cle of Object.keys(CENTRE)) { if (choix.length && !choix.includes(cle)) continue;
    await p.setViewportSize({ width: 660, height: 448 }); await charger(page(`${CENTRE[cle] - L / 2} ${SOL - 405} ${L} ${H}`, 660, 448), cle, false);
    for (let i = 0; i < IMAGES; i++) { await p.evaluate(t => window.rendu(t), i / CADENCE); await p.screenshot({ path: path.join(SORTIE, `${cle}-${String(i).padStart(2, '0')}.png`), omitBackground: true }); }
    console.log('fabriqué', cle, IMAGES, 'images'); }
  for (const cle of ['accueil', 'jouer', 'apprendre', 'creer', 'parler']) { if (choix.length && !choix.includes(cle)) continue;
    await p.setViewportSize({ width: 288, height: 288 }); await charger(page('464 264 272 272', 288, 288, 8), 'objet-' + cle, true);
    await p.evaluate(() => window.rendu(0)); await p.screenshot({ path: path.join(SORTIE, `objet-${cle}.png`), omitBackground: true }); }
  await b.close(); console.log(err ? ('⚠ ' + err + ' erreur(s) JavaScript') : 'sans erreur JavaScript');
  const faits = fs.readdirSync(SORTIE).filter(f => f.endsWith('.png') && (!choix.length || choix.some(c => f.startsWith(c + '-') || f === `objet-${c}.png`))).map(f => path.join(SORTIE, f));
  try { execFileSync('pngquant', ['--quality=85-100', '--speed', '1', '--force', '--ext', '.png', ...faits]); console.log('allégé par pngquant :', faits.length, 'images'); }
  catch (e) { console.log('⚠ pngquant absent ou en échec : les images restent en pleines couleurs (plus lourdes).', e.message.split('\n')[0]); }
})();

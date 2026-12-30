// Fabrique les quatre Eyzi de l'échelle « Comment je me sens » (1 : je vais bien … 4 : ça ne va pas), fond transparent :
//   ../MesPremiersJeux/Images/echelle/<1-4>.png   pour l'application
//   ../../site/web/img/echelle-<1-4>.png          pour la version web
// Il faut Node avec Playwright (Chromium).   node fabrique-echelle.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'MesPremiersJeux', 'Images', 'echelle'), WEB = path.join(__dirname, '..', '..', 'site', 'web', 'img'), RIG = fs.readFileSync(path.join(__dirname, 'rig.js'), 'utf8');
const POSES = {
  1: { saut: -14, oeil: 'heureux', bouche: 'rire', ouvre: .75, k: 1.15, joues: .9, sourcilY: 10, tAngle: 5, g: { x: -138, y: -232, plie: .4, main: 27, pouce: -90 }, d: { x: 138, y: -232, plie: -.4, main: 27, pouce: -90 } },
  2: { oeil: 'normal', bouche: 'plat', k: .85, joues: .3, sourcilY: 3, sourcilTilt: 5, tAngle: 7, px: .1, lid: .12, g: { x: -72, y: -74 }, d: { x: 146, y: -150, plie: .3, main: 26, pouce: -90 } },
  3: { angle: -2, oeil: 'normal', bouche: 'triste', k: .8, lid: .06, py: .5, px: -.25, grand: 1.14, brillant: 1, sourcilTilt: -17, sourcilY: 8, tAngle: -9, tdy: 6, g: { x: -66, y: -62, plie: .2 }, d: { x: 66, y: -62, plie: -.2 } },
  4: { angle: -3, sy: .97, oeil: 'serre', bouche: 'vague', k: 1.05, sourcilTilt: -16, tAngle: -10, tdy: 10, teinte: .22, g: { x: -40, y: -150, plie: 1, devant: true, main: 25 }, d: { x: 40, y: -132, plie: -1, devant: true, main: 25 } },
};
const larme = (d) => `el('path',{d:'${d}',fill:'#7CC4FF',stroke:N,'stroke-width':6},P.surTete);`;
(async () => {
  fs.mkdirSync(APP, { recursive: true });
  const b = await chromium.launch();
  for (const k in POSES) {
    const p = await b.newPage({ viewport: { width: 420, height: 440 } }); p.on('pageerror', (e) => { console.log('ERREUR', e.message); process.exitCode = 1; });
    // tous à la même échelle, les pieds au même endroit : sur l'escalier, seule l'humeur change
    await p.setContent(`<style>body{margin:0;background:transparent}</style><svg id="s" width="420" height="440" viewBox="430 180 420 440"><g id="persoG"></g></svg><script>${RIG}
const P=creerPerso(document.getElementById('persoG')); P.pose(${JSON.stringify({ x: 640, sol: 600, ...POSES[k] })}); ${k === '4' ? larme('M-46,8 q-13,20 0,30 q13,-10 0,-30 Z') + larme('M74,2 q-11,17 0,26 q11,-9 0,-26 Z') : ''}</script>`);
    await p.waitForTimeout(80);
    const png = await p.screenshot({ omitBackground: true }); fs.writeFileSync(path.join(APP, k + '.png'), png); fs.writeFileSync(path.join(WEB, `echelle-${k}.png`), png); await p.close();
  }
  await b.close(); console.log('fabriqué : 4 humeurs');
})();

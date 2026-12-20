// Rend le plateau, les 4 pions et le dé des petits chevaux (voir LISEZ-MOI.txt).
// Sortie brute (en 2×) dans ./brut ; finir.py recadre, réduit et écrit l'appli.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ICI = __dirname, BRUT = path.join(ICI, 'brut');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };
const serveur = http.createServer((q, r) => {
  const f = path.join(ICI, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ICI) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const png = (d, nom) => fs.writeFileSync(path.join(BRUT, nom), Buffer.from(d.split(',')[1], 'base64'));
(async () => {
  fs.mkdirSync(BRUT, { recursive: true });
  await new Promise(ok => serveur.listen(0, ok));
  const port = serveur.address().port;
  const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await nav.newPage();
  page.on('console', m => console.log('page:', m.text()));
  page.on('pageerror', e => console.log('ERREUR page:', e.message));
  await page.goto(`http://localhost:${port}/page.html`);
  await page.waitForFunction(() => window.pret === true, null, { timeout: 60000 });
  const W = 3600, H = 2700, quoi = process.argv.slice(2);
  const tout = !quoi.length, infos = fs.existsSync(path.join(BRUT, 'infos.json')) ? JSON.parse(fs.readFileSync(path.join(BRUT, 'infos.json'))) : {};
  if (tout || quoi.includes('plateau')) {
    const p = await page.evaluate(([w, h]) => window.plateau(w, h), [W, H]);
    png(p.png, 'plateau.png'); infos.plateau = p.pts; console.log('plateau');
  }
  if (tout || quoi.includes('pions')) {
    infos.pions = [];
    for (let i = 0; i < 4; i++) {
      for (const [sens, lacet] of [['d', -0.4], ['g', Math.PI + 0.4]]) {
        const p = await page.evaluate(([i, l, w, h]) => window.pion(i, l, w, h), [i, lacet, W, H]);
        png(p.png, `pion-${i}-${sens}.png`); infos.pions.push({ couleur: i, sens, ancre: p.ancre, echelle: p.echelle, taille: p.taille });
      }
      console.log('pion', i);
    }
  }
  if (tout || quoi.includes('de')) {
    infos.de = {};
    const faces = await page.evaluate(() => window.FACE_EN_HAUT);
    for (let n = 1; n <= 6; n++) {
      const [rx, ry, rz] = faces[n];
      const p = await page.evaluate(([a, b, c, w, h]) => window.de(a, b, c, 0.55, 0, w, h), [rx, ry, rz, W, H]);
      png(p.png, `de-${n}.png`); infos.de[n] = { ancre: p.ancre, taille: p.taille, echelle: p.echelle };
    }
    // le dé qui roule : 8 positions en l'air, de biais
    const roule = [[0.6, 0.3, 0.9], [1.7, 1.1, 0.2], [2.6, 0.4, 1.4], [0.9, 2.2, 2.5], [3.5, 1.6, 0.7], [1.2, 2.9, 1.9], [2.2, 0.9, 3.1], [0.3, 1.8, 2.2]];
    for (let k = 0; k < roule.length; k++) {
      const [a, b, c] = roule[k];
      const p = await page.evaluate(([a, b, c, w, h]) => window.de(a, b, c, 0, 0.25, w, h), [a, b, c, W, H]);
      png(p.png, `de-roule-${k + 1}.png`); infos.de['r' + (k + 1)] = { ancre: p.ancre, taille: p.taille, echelle: p.echelle };
    }
    console.log('dé');
  }
  fs.writeFileSync(path.join(BRUT, 'infos.json'), JSON.stringify(infos));
  await nav.close(); serveur.close();
})().catch(e => { console.error(e); process.exit(1); });

// Fabrique les images des amis du jour dessinés ici : ../MesPremiersJeux/Images/amis/<clé>.png (640 × 640, fond transparent,
// chaque ami cadré au plus près pour remplir son image).
//   node fabrique-amis.js                 tout fabriquer (puis alléger avec pngquant s'il est installé)
//   node fabrique-amis.js pompier pirate  seulement ceux-là
//   node fabrique-amis.js --planche fichier.png [clés…]   une planche de contrôle (sans toucher aux images livrées)
//   … --lot lots/foret.js    ne prendre que les amis de ce lot (à mettre avant --planche ou avant les clés)
//   … --reserve              les objets mis en réserve (ils ne sont plus des amis du jour)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ICI = __dirname, SORTIE = path.join(ICI, '..', 'MesPremiersJeux', 'Images', 'amis');
let AMIS = null;      // choisi plus bas : tous les amis (dessins.js et les lots), ou un seul lot, ou la réserve
const TAILLE = 640;      // sur l'accueil, l'ami est grand (356 unités, soit 534 points à 150 % et plus de 700 à 200 %)
// L'autocollant : un fin contour blanc tout autour, comme les autres images de l'application.
const svg = (dedans, t = TAILLE, vue = '-20 -20 440 440') => `<svg xmlns="http://www.w3.org/2000/svg" width="${t}" height="${t}" viewBox="${vue}"><defs>
<filter id="a" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="f"/><feComponentTransfer in="f" result="g"><feFuncA type="linear" slope="16" intercept="-1.2"/></feComponentTransfer>
<feFlood flood-color="#fff"/><feComposite in2="g" operator="in" result="blanc"/><feMerge><feMergeNode in="blanc"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#a)">${dedans}</g></svg>`;
(async () => {
  let args = process.argv.slice(2), planche = null;
  if (args[0] === '--lot') { AMIS = require(path.resolve(args[1])); args = args.slice(2); }
  else if (args[0] === '--reserve') { AMIS = require('./dessins.js').reserve; args = args.slice(1); }
  else AMIS = require('./tous.js');
  if (args[0] === '--planche') { planche = args[1]; args = args.slice(2); }
  const cles = Object.keys(AMIS).filter(c => !args.length || args.includes(c) || args.some(a => a.endsWith('*') && c.startsWith(a.slice(0, -1))));
  const b = await chromium.launch(); let err = 0;
  if (planche) {
    const cell = +(process.env.CELL || 230), cols = Math.min(+(process.env.COLS || 8), cles.length), fond = process.env.FOND || '#FFC53D';
    const html = `<html><body style="margin:0;background:${fond};font:13px sans-serif"><div style="display:grid;grid-template-columns:repeat(${cols},${cell}px)">${cles.map(c => { let d; try { d = AMIS[c].dessin(); } catch (e) { d = ''; err++; console.log('ERREUR', c, e.message); } return `<div style="height:${cell + 16}px;text-align:center;color:#2A1C4E">${svg(d, cell - 6)}<div style="margin-top:-6px">${c}</div></div>`; }).join('')}</div></body></html>`;
    const tmp = path.resolve(planche).replace(/\.png$/i, '') + '.html'; fs.writeFileSync(tmp, html);      // (à côté de la planche : plusieurs planches peuvent se fabriquer en même temps)
    const p = await b.newPage({ viewport: { width: cols * cell, height: Math.ceil(cles.length / cols) * (cell + 16) } }); await p.goto('file://' + tmp); await p.screenshot({ path: planche }); fs.unlinkSync(tmp); console.log('planche', planche, cles.length, 'amis');
  } else {
    fs.mkdirSync(SORTIE, { recursive: true });
    const p = await b.newPage({ viewport: { width: TAILLE, height: TAILLE } }); const faits = [];
    for (const c of cles) { let d; try { d = AMIS[c].dessin(); } catch (e) { err++; console.log('ERREUR', c, e.message); continue; }
      // Le cadrage : chaque ami remplit son image, comme les autocollants de la banque. On mesure d'abord ce qu'il occupe
      // vraiment (dessiné une première fois dans un grand cadre), puis on le redessine dans le carré qui le serre au plus près.
      const [x0, y0, x1, y1] = await p.evaluate(async texte => {
        const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(texte); await im.decode();
        const n = 560, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const px = x.getImageData(0, 0, n, n).data; let a = n, b = n, e = -1, f = -1;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (px[(j * n + i) * 4 + 3] > 8) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; }
        return [a - 80, b - 80, e - 80 + 1, f - 80 + 1];
      }, svg(d, 560, '-80 -80 560 560'));
      // … centré en largeur, et posé en bas (à 4 % du bord) : sur l'accueil, tous les amis ont les pieds sur le même sol.
      const cote = Math.max(x1 - x0 + 8, (y1 - y0 + 4) / .96), vue = `${(x0 + x1 - cote) / 2} ${y1 - .96 * cote} ${cote} ${cote}`;
      await p.setContent(`<html><body style="margin:0;background:transparent">${svg(d, TAILLE, vue)}</body></html>`); const f = path.join(SORTIE, c + '.png'); await p.screenshot({ path: f, omitBackground: true }); faits.push(f); }
    console.log('fabriqué', faits.length, 'images');
    try { for (let i = 0; i < faits.length; i += 60) execFileSync('pngquant', ['--quality=85-100', '--speed', '1', '--force', '--ext', '.png', ...faits.slice(i, i + 60)]); console.log('allégé par pngquant'); }
    catch (e) { console.log('⚠ pngquant absent ou en échec : les images restent en pleines couleurs.', e.message.split('\n')[0]); }
  }
  await b.close(); if (err) { console.log('⚠', err, 'erreur(s)'); process.exitCode = 1; }
})();

// Fabrique les leçons du mode ado : les images (Ado/Donnees/lecons/*.jpg) et le texte (Ado/Donnees/lecons.json).
// MODULES=/chemin/node_modules node desktop/ado/fabrique.js [matière…] [--planche dossier]
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const K = require('./kit.js'), carte = require('./carte.js');
(async () => {
  await carte.charge();
  const args = process.argv.slice(2), ip = args.indexOf('--planche'), planche = ip >= 0 ? args.splice(ip, 2)[1] : null;
  const toutes = fs.readdirSync(path.join(__dirname, 'lecons')).filter((n) => n.endsWith('.js')).flatMap((n) => require('./lecons/' + n));
  const ordre = require('./familles.js'); const L = ordre.flatMap((F) => F.matieres.map((m) => toutes.find((l) => l.id === m)).filter(Boolean));
  const dest = path.join(__dirname, '../MesPremiersJeux/Ado/Donnees'); fs.mkdirSync(path.join(dest, 'lecons'), { recursive: true });
  const police = `<style>${[600, 700].map((w) => `@font-face{font-family:Kanit;font-weight:${w};src:url(data:font/ttf;base64,${fs.readFileSync(path.join(__dirname, `../MesPremiersJeux/Ado/Fonts/Kanit_${w === 600 ? '600SemiBold' : '700Bold'}.ttf`)).toString('base64')})}`).join('')}</style>`;
  const b = await chromium.launch(), travaux = [];
  const image = (nom, scene, large) => { travaux.push({ nom, scene, large }); return nom + '.jpg'; };
  const data = L.map((l) => {
    const pt = (p) => { const [ou, titre, dit, dec = [0, 0]] = p, [x, y] = typeof ou === 'function' ? ou() : ou; return { x: Math.round(x + dec[0]), y: Math.round(y + dec[1]), titre, dit }; };
    return { id: l.id, famille: l.famille, matiere: l.matiere, titre: l.titre, question: l.question, couleur: l.couleur, sensible: !!l.sensible, image: image(l.id, l.scene, true), points: l.points.map(pt),
      agir: { consigne: l.agir.consigne, etapes: l.agir.etapes.map(([titre, dit, scene, o = {}], i) => ({ titre, dit, image: image(`${l.id}-${i + 1}`, scene), son: o.son || '', pouls: o.pouls || 0 })) },
      essais: (l.essais || []).map((e) => ({ question: e.q, choix: e.c.map(([img, texte, juste]) => ({ image: img || '', texte, juste: !!juste })), oui: e.oui })), debat: (l.debat || []).map((d) => ({ phrase: d[0], suite: d[1] })), dire: l.dire };
  });
  const faire = travaux.filter((t) => !args.length || args.some((a) => t.nom === a || t.nom.startsWith(a + '-')));
  const pages = await Promise.all([0, 1, 2, 3].map(async (i) => { const large = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 }), n = await b.newPage({ viewport: { width: 1600, height: 900 } }); return { large, n }; }));
  await Promise.all(pages.map(async (p, i) => { for (let k = i; k < faire.length; k += pages.length) { const t = faire[k], g = t.large ? p.large : p.n; await g.setContent(police + '<body style="margin:0;background:#000">' + K.affiche(t.scene())); await g.evaluate(() => document.fonts.ready); await g.screenshot({ path: path.join(dest, 'lecons', t.nom + '.jpg'), type: 'jpeg', quality: t.large ? 76 : 82 }); } }));
  if (planche) {
    const pg = await b.newPage({ viewport: { width: 1640, height: 900 } }), ids = [...new Set(faire.map((t) => t.nom.replace(/-\d$/, '')))];
    for (const q of ids) {
      const l = data.find((x) => x.id === q), im = (n) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dest, 'lecons', n)).toString('base64');
      await pg.setContent(`<body style="margin:0;font:600 15px sans-serif;background:#fff"><div style="position:relative;width:1080px;float:left"><img src="${im(l.image)}" style="width:1080px;display:block">${l.points.map((p, i) => `<div style="position:absolute;left:${p.x * .675 - 85}px;top:${p.y * .675 - 85}px;width:166px;height:166px;border:4px solid #fff;border-radius:50%;box-shadow:0 0 0 2px #000"></div><b style="position:absolute;left:${p.x * .675 - 60}px;top:${p.y * .675 + 60}px;background:#fff">${i + 1} ${p.titre}</b>`).join('')}<div style="position:absolute;left:24px;top:14px;width:128px;height:128px;border-radius:50%;background:#0008"></div><div style="position:absolute;left:904px;top:436px;width:158px;height:158px;border-radius:50%;background:#0008"></div></div><div style="float:left;width:550px;display:grid;grid-template-columns:1fr 1fr;gap:4px">${l.agir.etapes.map((e) => `<div><img src="${im(e.image)}" style="width:270px"><br>${e.titre}</div>`).join('')}</div>`);
      await pg.screenshot({ path: path.join(planche, q + '.png'), clip: { x: 0, y: 0, width: 1640, height: 610 } });
    }
  }
  await b.close();
  fs.writeFileSync(path.join(dest, 'lecons.json'), JSON.stringify({ familles: ordre.map((F) => ({ id: F.id, nom: F.nom, couleur: F.couleur })), lecons: data }, null, 1));
  console.log(L.length + ' leçons, ' + faire.length + ' images');
})().catch((e) => { console.error(e); process.exit(1); });

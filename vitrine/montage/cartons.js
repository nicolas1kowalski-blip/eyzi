// cartons.js <cartons.json> <dossier> : les cartons (titre, fin), le fond qui encadre l'application, le masque
// à coins ronds, et les légendes (PNG transparents 1280×720), avec la police Fredoka One de l'application.
// Mise en page du film : l'application réduite à 1088×612, en (96,14) ; la légende dessous, de 636 à 706.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [, , fic, out] = process.argv; const items = JSON.parse(fs.readFileSync(fic, 'utf8'));
// « images » d'un carton : des dessins de l'application (chemins depuis desktop/MesPremiersJeux, ex. Images/amis/girafe.png),
// cherchés à côté du fichier json, puis dans le dépôt.
const image = f => { for (const d of [path.dirname(path.resolve(fic)), path.join(__dirname, '../../desktop/MesPremiersJeux')]) { const q = path.join(d, f); if (fs.existsSync(q)) return 'file://' + q; } throw new Error('image introuvable : ' + f); };
const css = `@font-face{font-family:F;src:url(FredokaOne-Regular.ttf)}*{box-sizing:border-box}html,body{margin:0;width:1280px;height:720px;font-family:F,sans-serif;color:#2A1C4E;background:transparent}
.fondc{position:absolute;inset:0;background:radial-gradient(700px 420px at 12% 0%,rgba(255,190,120,.55),transparent 65%),radial-gradient(640px 420px at 92% 100%,rgba(242,107,138,.28),transparent 65%),#FFF8EE}
.ombre{position:absolute;left:96px;top:14px;width:1088px;height:612px;border-radius:22px;box-shadow:0 18px 44px rgba(42,28,78,.28),0 0 0 7px #1B1430}
.masque{position:absolute;left:96px;top:14px;width:1088px;height:612px;border-radius:22px;background:#fff}
.st{position:absolute;left:0;right:0;top:640px;height:66px;display:flex;justify-content:center;align-items:center}
.pill{display:flex;align-items:center;gap:14px;background:#fff;border-radius:22px;padding:8px 26px 8px 10px;box-shadow:0 8px 24px rgba(42,28,78,.16)}
.pill .ic{width:48px;height:48px;border-radius:15px;display:flex;align-items:center;justify-content:center;font-size:28px;color:#fff}
.pill b{font-size:29px;line-height:1;font-weight:400}.pill span{font-size:21px;opacity:.7;margin-left:12px}
.carton{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.carton img{height:150px}.carton h1{font-size:62px;font-weight:400;margin:22px 0 0;line-height:1.1}.carton p{font-size:30px;margin:12px 0 0;opacity:.75}
.carton .url{margin-top:30px;background:#2A1C4E;color:#fff;border-radius:999px;padding:12px 36px;font-size:36px}
.dots{display:flex;gap:14px;margin-top:28px}.dots i{width:26px;height:26px;border-radius:50%}
.images{display:flex;gap:26px;align-items:flex-end;margin-bottom:6px}.images img{height:118px;filter:drop-shadow(0 8px 10px rgba(42,28,78,.22))}
.images img:nth-child(odd){transform:rotate(-6deg)}.images img:nth-child(even){transform:rotate(5deg) translateY(-8px)}.images img.grand{height:150px}`;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const tmp = path.join(__dirname, '_carton.html');
  for (const it of items) {
    let html, opaque = true;
    if (it.id === 'fond') html = `<div class="fondc"></div><div class="ombre"></div>`;
    else if (it.id === 'masque') html = `<div style="position:absolute;inset:0;background:#000"></div><div class="masque"></div>`;
    else if (it.carton) html = `<div class="fondc"></div><div class="carton">${it.images ? `<div class="images">${it.images.map((f, k) => `<img class="${k === (it.images.length >> 1) ? 'grand' : ''}" src="${image(f)}">`).join('')}</div>` : ''}${it.logo ? '<img src="logo.png">' : ''}<h1>${it.titre}</h1>${it.sous ? `<p>${it.sous}</p>` : ''}${it.url ? `<div class="url">${it.url}</div>` : ''}${it.points ? '<div class="dots"><i style="background:#FF9F43"></i><i style="background:#2EB88A"></i><i style="background:#F26B8A"></i><i style="background:#7E3FF2"></i></div>' : ''}</div>`;
    else { opaque = false; html = `<div class="st"><div class="pill"><div class="ic" style="background:${it.couleur || '#7E3FF2'}">${it.ic || ''}</div><b>${it.titre}</b>${it.sous ? `<span>${it.sous}</span>` : ''}</div></div>`; }
    fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>${css}</style>${html}`);
    await p.goto('file://' + tmp); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(120);
    await p.screenshot({ path: path.join(out, it.id + '.png'), omitBackground: !opaque });
  }
  await b.close();
})();

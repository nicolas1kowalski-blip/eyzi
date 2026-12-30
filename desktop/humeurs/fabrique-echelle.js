// Fabrique les quatre smileys de l'échelle « Comment je me sens » (1 : je vais bien … 4 : ça ne va pas), fond transparent :
//   ../MesPremiersJeux/Images/echelle/<1-4>.png   pour l'application
//   ../../site/web/img/echelle-<1-4>.png          pour la version web
// L'humeur se lit à la bouche et aux sourcils, pas seulement à la couleur. Il faut Node avec Playwright (Chromium).   node fabrique-echelle.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const APP = path.join(__dirname, '..', 'MesPremiersJeux', 'Images', 'echelle'), WEB = path.join(__dirname, '..', '..', 'site', 'web', 'img');
const N = '#24163F', trait = (d, l) => `<path d="${d}" fill="none" stroke="${N}" stroke-width="${l}" stroke-linecap="round"/>`, oeil = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="6.4" fill="${N}"/>`;
const S = {
  1: { clair: '#7BE39A', vif: '#3FC26C', tour: '#1F8F4A', visage: trait('M27,43 q6,-9 12,0 M61,43 q6,-9 12,0', 5.6) + `<path d="M27,57 h46 a23,22 0 0 1 -46,0 Z" fill="${N}" stroke="${N}" stroke-width="4" stroke-linejoin="round"/><path d="M38,74 a13,8 0 0 1 24,0 a22,20 0 0 1 -24,0 Z" fill="#FF7D94"/>` },
  2: { clair: '#FFE27A', vif: '#FFCB3A', tour: '#C99400', visage: oeil(34, 42) + oeil(66, 42) + trait('M34,67 h32', 5.6) },
  3: { clair: '#FFB877', vif: '#FF9240', tour: '#CC6410', visage: oeil(34, 45) + oeil(66, 45) + trait('M24,34 q7,-3 13,-7 M76,34 q-7,-3 -13,-7', 4.4) + trait('M34,73 q16,-13 32,0', 5.6) },
  4: { clair: '#FF9A92', vif: '#F2605B', tour: '#B93430', visage: trait('M27,47 q6,6 12,0 M61,47 q6,6 12,0', 5.6) + trait('M22,36 q8,-3 15,-10 M78,36 q-8,-3 -15,-10', 4.8) + `<path d="M27,55 q-7,11 0,16 q7,-5 0,-16 Z" fill="#6DBBFF" stroke="#2F7FD0" stroke-width="2"/><path d="M33,79 a17,15 0 0 1 34,0 Z" fill="${N}" stroke="${N}" stroke-width="4" stroke-linejoin="round"/>` },
};
(async () => {
  fs.mkdirSync(APP, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 440, height: 440 } });
  for (const k in S) {
    const s = S[k];
    await p.setContent(`<style>body{margin:0;background:transparent}</style><svg width="440" height="440" viewBox="2 2 96 96"><defs><radialGradient id="g" cx="38%" cy="28%" r="85%"><stop offset="0" stop-color="${s.clair}"/><stop offset="1" stop-color="${s.vif}"/></radialGradient></defs><circle cx="50" cy="50" r="46" fill="url(#g)" stroke="${s.tour}" stroke-width="3.4"/><ellipse cx="34" cy="20" rx="13" ry="6" fill="#fff" opacity=".45" transform="rotate(-24 34 20)"/>${s.visage}</svg>`);
    const f = path.join(APP, k + '.png'); fs.writeFileSync(f, await p.screenshot({ omitBackground: true }));
    try { execFileSync('pngquant', ['--force', '--quality', '80-98', '--output', f, f]); } catch { /* sans pngquant, l'image reste telle quelle */ }
    fs.copyFileSync(f, path.join(WEB, `echelle-${k}.png`));
  }
  await b.close(); console.log('fabriqué : 4 smileys');
})();

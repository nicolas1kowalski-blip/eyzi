// Fabrique les DÉCORS plein écran des activités (MesPremiersJeux/Images/decor-<nom>.jpg) à partir des dessins de decors.js :
//   NODE_PATH=$(npm root -g) node decors-images.js            → tous les décors
//   NODE_PATH=$(npm root -g) node decors-images.js tartes feux  → seulement ceux-là
// Un décor est dessiné dans une scène de 1600 × 900, avec les mêmes outils que les jeux dessinés (outils.js), puis
// photographié en 1920 × 1072 (la taille des autres décors) par le navigateur de Playwright. L'application le pose
// derrière le jeu (GameControl.Decors, ou Art.Find dans le jeu lui-même), en remplissant tout l'écran.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { DECORS } = require('./decors.js');

let id = 0;
/** Une forme { d, f, s, w, o } en SVG ; les dégradés vont dans defs (en coordonnées du dessin). */
function forme(f, defs) {
  let fill = 'none';
  if (f.f && typeof f.f === 'object') {
    const g = f.f, nom = 'g' + (++id), stops = g.s.map(([p, c, o]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${o ?? 1}"/>`).join('');
    defs.push(g.g === 'L'
      ? `<linearGradient id="${nom}" gradientUnits="userSpaceOnUse" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}">${stops}</linearGradient>`
      : `<radialGradient id="${nom}" gradientUnits="userSpaceOnUse" cx="${g.cx}" cy="${g.cy}" r="${g.r}">${stops}</radialGradient>`);
    fill = `url(#${nom})`;
  } else if (f.f) fill = f.f;
  const trait = f.s && f.w > 0 ? ` stroke="${f.s}" stroke-width="${f.w}" stroke-linejoin="round" stroke-linecap="round"` : '';
  return `<path d="${f.d}" fill="${fill}"${trait}${f.o < 1 ? ` opacity="${f.o}"` : ''}/>`;
}
/** Un décor en SVG : le ciel (dégradé du haut en bas), puis ses éléments (une liste de formes, ou { formes, x, y, e, r, miroir }). */
function svg(decor) {
  const defs = [], corps = [];
  const [haut, bas] = decor.ciel;
  defs.push(`<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${haut}"/><stop offset="1" stop-color="${bas}"/></linearGradient>`);
  corps.push('<rect x="-200" y="-200" width="2000" height="1300" fill="url(#ciel)"/>');
  for (const el of decor.elements) {
    if (Array.isArray(el)) { for (const f of el.flat(9)) corps.push(forme(f, defs)); continue; }
    if (el.texte) {   // un mot écrit (lettres de l'alphabet, craie…)
      const tr = el.contour ? ` stroke="${el.contour}" stroke-width="${el.epais || 6}" paint-order="stroke" stroke-linejoin="round"` : '';
      corps.push(`<text x="${el.x}" y="${el.y}" transform="rotate(${el.r || 0} ${el.x} ${el.y})" font-family="${el.police || 'Arial Rounded MT Bold, Nunito, Verdana, sans-serif'}" font-weight="900" font-size="${el.taille}" fill="${el.couleur}" text-anchor="middle" dominant-baseline="central" opacity="${el.o ?? 1}"${tr}>${el.texte}</text>`);
      continue;
    }
    if (!el.formes) { corps.push(forme(el, defs)); continue; }   // une forme seule
    const t = `translate(${el.x || 0},${el.y || 0}) rotate(${el.r || 0}) scale(${(el.miroir ? -1 : 1) * (el.e || 1)},${el.e || 1})`;
    corps.push(`<g transform="${t}">${el.formes.map(f => forme(f, defs)).join('')}</g>`);
  }
  // 1600 × 900 photographié en 1920 × 1072 : la scène remplit l'image (un peu rognée en haut et en bas)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1072" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>${defs.join('')}</defs>${corps.join('')}</svg>`;
}

(async () => {
  const voulus = process.argv.slice(2), noms = Object.keys(DECORS).filter(n => !voulus.length || voulus.includes(n));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1072 } });
  for (const nom of noms) {
    await p.setContent(`<html><body style="margin:0;background:#000">${svg(DECORS[nom])}</body></html>`);
    const f = path.join(__dirname, '..', 'MesPremiersJeux', 'Images', 'decor-' + nom + '.jpg');
    await p.screenshot({ path: f, type: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1920, height: 1072 } });
    console.log('écrit', path.basename(f), Math.round(fs.statSync(f).size / 1024), 'Ko');
  }
  await b.close();
})();

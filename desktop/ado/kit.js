// Les outils de dessin des leçons du mode ado : le style « affiche » (de grands paysages, des aplats, des silhouettes sans visage).
// Tout est en SVG, dans un cadre de 1600 × 900.
let serie = 0;
const id = (p) => `${p}${++serie}`;
const f = (v) => +(+v).toFixed(1);
const hasard = (g) => () => (g = (g * 16807) % 2147483647) / 2147483647;
const melange = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
const fonce = (c, k = .25) => melange(c, '#0D1130', k), clair = (c, k = .3) => melange(c, '#FFFFFF', k);

const rect = (x, y, w, h, c, r = 0, o = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${c}" ${o}/>`;
const rond = (x, y, r, c, o = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" ${o}/>`;
const ovale = (x, y, rx, ry, c, o = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}" ${o}/>`;
const trace = (d, c, o = '') => `<path d="${d}" fill="${c}" ${o}/>`;
const ligne = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const groupe = (x, y, s, d, r = 0) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${r}) scale(${s})">${d}</g>`;
const degrade = (couleurs, sens = 'v') => { const i = id('g'); return [`<linearGradient id="${i}" ${sens === 'h' ? 'x2="1" y2="0"' : 'x2="0" y2="1"'}>${couleurs.map((c, k) => `<stop offset="${k / (couleurs.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`, `url(#${i})`]; };
const halo = (x, y, r, c, o = .7) => { const i = id('h'); return `<radialGradient id="${i}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>${rond(x, y, r, `url(#${i})`)}`; };
const ciel = (...c) => { const [d, u] = degrade(c); return d + rect(-20, -20, 1640, 940, u); };
const soleil = (x, y, r, c = '#FFF8E0') => rond(x, y, r * 1.35, c, 'opacity=".45"') + rond(x, y, r, c);
const etoiles = (n, g, hMax = 500, c = '#fff') => { const h = hasard(g); return Array.from({ length: n }, () => rond(h() * 1600, h() * hMax, 1.2 + h() * 2.6, c, `opacity="${f(.4 + h() * .6)}"`)).join(''); };
const nuage = (x, y, s, c = '#fff', o = .85) => groupe(x, y, s, `<path opacity="${o}" d="M-120 40a38 38 0 0 1 8 -75a66 66 0 0 1 122 -22a52 52 0 0 1 86 40a32 32 0 0 1 4 57Z" fill="${c}"/>`);
const crete = (y, h, n, g, c, o = '') => { const r = hasard(g); let d = `M-60 1000L-60 ${y}`; for (let i = 0; i <= n; i++) d += `L${f(-60 + i * 1720 / n)} ${f(y - (i % 2 ? h * (.55 + r() * .45) : h * r() * .3))}`; return trace(d + 'L1660 1000Z', c, o); };
const colline = (y, a, l, c, dec = 0) => { let d = `M${-l - dec} 1000V${y}`; for (let x = -l - dec; x < 1700; x += l) d += `q${l / 4} ${-a} ${l / 2} 0t${l / 2} 0`; return trace(d + 'V1000Z', c); };
const sapin = (x, y, h, c) => trace(`M${x} ${y - h}l${f(h * .16)} ${f(h * .3)}h${f(-h * .07)}l${f(h * .15)} ${f(h * .28)}h${f(-h * .08)}l${f(h * .17)} ${f(h * .3)}h${f(-h * .27)}v${f(h * .12)}h${f(-h * .12)}v${f(-h * .12)}h${f(-h * .27)}l${f(h * .17)} ${f(-h * .3)}h${f(-h * .08)}l${f(h * .15)} ${f(-h * .28)}h${f(-h * .07)}Z`, c);
const arbre = (x, y, s, c = '#3FA36B', t = '#6B3F3A') => groupe(x, y, s, rect(-9, -90, 18, 92, t, 4) + rond(0, -150, 62, c) + rond(-42, -118, 44, c) + rond(44, -116, 46, c) + rond(22, -160, 40, clair(c, .14)));
const palmier = (x, y, s, c = '#2F8F6B', t = '#7A4B3A') => groupe(x, y, s, ligne('M0 0Q-18 -110 14 -210', t, 17) + [-150, -110, -65, -20, 25].map((a) => `<path d="M0 0q52 -44 128 10q-70 -8 -128 18Z" fill="${c}" transform="translate(14 -210) rotate(${a})"/>`).join(''));
const maison = (x, y, w, h, mur, toit, o = {}) => { const fen = o.fenetre || '#FFE9A8'; return rect(x, y - h, w, h, mur) + rect(x + w * .55, y - h, w * .45, h, '#0D1130', 0, 'opacity=".08"') + trace(`M${x - w * .08} ${y - h}L${x + w / 2} ${y - h - w * .42}L${x + w * 1.08} ${y - h}Z`, toit) + rect(x + w * .16, y - h * .72, w * .22, h * .28, fen, 3) + rect(x + w * .62, y - h * .72, w * .22, h * .28, fen, 3) + rect(x + w * .39, y - h * .42, w * .22, h * .42, fonce(toit, .2), 3); };
const immeuble = (x, y, w, h, c, g, fen = '#FFE9A8') => { const r = hasard(g); let d = rect(x, y - h, w, h, c) + rect(x + w * .6, y - h, w * .4, h, '#0D1130', 0, 'opacity=".12"'); const nx = Math.max(2, Math.floor(w / 34)), ny = Math.floor(h / 44); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (r() > .32) d += rect(x + (i + .5) * w / nx - 8, y - h + 18 + j * 44, 16, 22, fen, 2, `opacity="${f(.55 + r() * .45)}"`); return d; };

// ───────────── Les gens : 300 de haut, les pieds en (x, y), sans visage ─────────────
// pose : angles des bras et des jambes en degrés, 0 = le long du corps, positif = vers l'extérieur. bg = [bras, avant-bras] gauche, bd = droite ; jg, jd = [cuisse, tibia].
const coupes = {
  court: (c) => `<path d="M-28 -262C-32 -302 32 -302 28 -262C24 -276 14 -282 0 -282S-24 -276 -28 -262Z" fill="${c}"/>`,
  boucle: (c) => [[-22, -274, 13], [-10, -287, 14], [7, -289, 14], [21, -277, 13], [-27, -260, 10], [27, -261, 10]].map(([x, y, r]) => rond(x, y, r, c)).join(''),
  long: (c) => `<path d="M-30 -256C-36 -306 36 -306 30 -256V-214C22 -208 24 -250 20 -272C6 -282 -10 -280 -20 -270C-24 -250 -22 -208 -30 -214Z" fill="${c}"/>`,
  chignon: (c) => rond(0, -299, 13, c) + `<path d="M-28 -262C-32 -302 32 -302 28 -262C20 -280 -20 -280 -28 -262Z" fill="${c}"/>`,
  afro: (c) => rond(0, -274, 38, c) + rond(-24, -262, 20, c) + rond(24, -262, 20, c),
  casquette: (c) => `<path d="M-28 -266C-30 -302 30 -302 28 -266Z" fill="${c}"/><path d="M4 -272H46q6 6 -2 9H4Z" fill="${fonce(c, .2)}"/>`,
  bonnet: (c) => `<path d="M-28 -264C-30 -306 30 -306 28 -264Z" fill="${c}"/>` + rect(-31, -272, 62, 13, clair(c, .25), 6),
  casque: (c) => `<path d="M-31 -258C-34 -308 34 -308 31 -258Z" fill="${c}"/>` + rect(-36, -264, 72, 9, fonce(c, .2), 4),
  chauve: () => '',
};
function perso(o) {
  const { x, y, s = 1, peau = '#E9B08A', cheveux = '#3A2430', coupe = 'court', haut = '#E8574F', bas = '#2C3A6B', chaussures = '#1B1F3B', bg = [14, 6], bd = [14, 6], jg = [5, 2], jd = [5, 2], miroir = 1, dos = false, jupe = null, plus = '', avant = '' } = o;
  const seg = (x0, y0, a, l, k) => { const t = a * Math.PI / 180; return [x0 + k * Math.sin(t) * l, y0 + Math.cos(t) * l]; };
  const membre = (x0, y0, [a, b], l1, l2, k) => { const p = seg(x0, y0, a, l1, k), q = seg(p[0], p[1], b, l2, k); return [p, q]; };
  const bras = (k, ang, c) => { const [p, q] = membre(k * 33, -214, ang, 46, 44, k); return ligne(`M${f(k * 33)} -214L${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`, c, 19) + rond(q[0], q[1], 10.5, peau); };
  const jambe = (k, ang, c) => { const [p, q] = membre(k * 13, -134, ang, 64, 62, k); return ligne(`M${f(k * 13)} -134L${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`, c, 25) + `<path d="M${f(q[0] - 13)} ${f(q[1] + 6)}h${26}q${k * 8} 0 ${k * 8} 8h${-26 - k * 0}Z" fill="${chaussures}"/>`; };
  const tronc = `<path d="M-43 -212Q-40 -232 -14 -234H14Q40 -232 43 -212L30 -130H-30Z" fill="${haut}"/><path d="M6 -234H14Q40 -232 43 -212L30 -130H10Z" fill="#0D1130" opacity=".12"/>`;
  const tete = rect(-9, -246, 18, 20, fonce(peau, .12), 6) + (dos ? '' : '') + ovale(0, -262, 25, 28, peau) + (coupes[coupe] || coupes.court)(cheveux) + (dos ? ovale(0, -266, 26, 28, cheveux) : '');
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * miroir)} ${s})">${plus}${jambe(-1, jg, fonce(bas, .12))}${jambe(1, jd, bas)}${jupe ? `<path d="M-31 -146H31L48 -72H-48Z" fill="${jupe}"/>` : ''}${bras(-1, bg, fonce(haut, .14))}${tronc}${tete}${bras(1, bd, clair(haut, .06))}${avant}</g>`;
}
// quelqu'un en fauteuil roulant, vu de trois quarts : assis, les pieds en (x, y)
function fauteuil(o) {
  const { x, y, s = 1, peau = '#C98E60', cheveux = '#20150F', coupe = 'boucle', haut = '#FFB01F', bas = '#2C3A6B', cadre = '#22305E', bd = [70, 95], bg = [30, 60], miroir = 1, avant = '' } = o;
  const seg = (x0, y0, a, l, k = 1) => { const t = a * Math.PI / 180; return [x0 + k * Math.sin(t) * l, y0 + Math.cos(t) * l]; };
  const bras = (x0, ang, c, k = 1) => { const p = seg(x0, -192, ang[0], 42, k), q = seg(p[0], p[1], ang[1], 40, k); return ligne(`M${x0} -192L${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`, c, 18) + rond(q[0], q[1], 10, peau); };
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * miroir)} ${s})">${ligne('M-52 -212H-66M-46 -206L-40 -96H44L58 -34H86', cadre, 9)}${bras(-14, bg, fonce(haut, .16), 1)}`
    + ligne('M-18 -112H42L54 -34', fonce(bas, .1), 27) + rect(48, -40, 40, 17, '#1B1F3B', 7)
    + `<path d="M-42 -190Q-40 -212 -12 -212H8Q26 -210 27 -190L22 -104H-34Z" fill="${haut}"/><path d="M4 -212H8Q26 -210 27 -190L22 -104H6Z" fill="#0D1130" opacity=".12"/>`
    + `<g transform="translate(-6 22)">${rect(-9, -246, 18, 20, fonce(peau, .12), 6)}${ovale(0, -262, 25, 28, peau)}${(coupes[coupe] || coupes.court)(cheveux)}</g>`
    + bras(18, bd, clair(haut, .06)) + rond(-20, -58, 56, 'none', `stroke="${cadre}" stroke-width="9"`) + rond(-20, -58, 46, 'none', `stroke="${clair(cadre, .5)}" stroke-width="3"`) + rond(-20, -58, 8, cadre) + rond(70, -13, 13, 'none', `stroke="${cadre}" stroke-width="7"`) + avant + '</g>';
}
const foule = (y, c, g, n = 30, s = 1) => { const r = hasard(g); return Array.from({ length: n }, (_, i) => { const x = -30 + i * 1660 / n + r() * 26, t = (24 + r() * 10) * s, h = y + r() * 46 * s, b = r(); return rond(x, h, t, c) + trace(`M${f(x - t * 1.8)} 1000V${f(h + t * 2.2)}q0 ${f(-t * 1.2)} ${f(t * 1.8)} ${f(-t * 1.2)}t${f(t * 1.8)} ${f(t * 1.2)}V1000Z`, c) + (b > .5 ? ligne(`M${f(x + t * 1.3)} ${f(h + t * 1.9)}L${f(x + t * (1.6 + b * .5))} ${f(h - t * 2.4)}`, c, f(t * .5)) : '') + (b > .8 ? ligne(`M${f(x - t * 1.3)} ${f(h + t * 1.9)}L${f(x - t * 1.9)} ${f(h - t * 2.1)}`, c, f(t * .5)) : ''); }).join(''); };
const affiche = (d) => { const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900" preserveAspectRatio="xMidYMid slice">${d}</svg>`; return s; };

module.exports = { id, f, hasard, melange, fonce, clair, rect, rond, ovale, trace, ligne, groupe, degrade, halo, ciel, soleil, etoiles, nuage, crete, colline, sapin, arbre, palmier, maison, immeuble, perso, fauteuil, foule, affiche };

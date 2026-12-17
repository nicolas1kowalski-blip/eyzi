// LE NÉCESSAIRE À DESSIN DES AMIS DU JOUR.
// Chaque ami est un dessin vectoriel (SVG) dans un carré de 400 × 400 unités, dans le style des images de l'application :
// un gros trait sombre, des couleurs franches, de petits yeux noirs qui brillent, des joues roses.
// Ce fichier donne les briques : formes, visages, et le petit personnage (tête ronde, coiffure, tenue, bras, objets).
const T = '#2A1B1E';                 // le trait
const W = 8;                         // son épaisseur
const n = v => Math.round(v * 10) / 10;
const A = o => Object.entries(o || {}).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => ` ${k}="${v}"`).join('');
const st = (fill, w = W, x) => A({ fill, stroke: T, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...x });
const path = (d, fill = 'none', w = W, x) => `<path d="${d}"${st(fill, w, x)}/>`;
const circ = (cx, cy, r, fill, w = W, x) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"${st(fill, w, x)}/>`;
const ell = (cx, cy, rx, ry, fill, w = W, x) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"${st(fill, w, x)}/>`;
const rect = (x0, y0, l, h, r, fill, w = W, x) => `<rect x="${n(x0)}" y="${n(y0)}" width="${n(l)}" height="${n(h)}" rx="${n(r)}"${st(fill, w, x)}/>`;
// sans trait (les aplats : reflets, ombres, joues)
const tache = (d, fill, x) => `<path d="${d}" fill="${fill}"${A(x)}/>`;
const rond = (cx, cy, r, fill, x) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}"${A(x)}/>`;
const ovale = (cx, cy, rx, ry, fill, x) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${A(x)}/>`;
const pave = (x0, y0, l, h, r, fill, x) => `<rect x="${n(x0)}" y="${n(y0)}" width="${n(l)}" height="${n(h)}" rx="${n(r)}" fill="${fill}"${A(x)}/>`;
// un trait seul (sourire, pli, moustache de chat)
const ligne = (d, w = 6, c = T, x) => `<path d="${d}"${A({ fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...x })}/>`;
const g = (dedans, transform, x) => `<g${A({ transform, ...x })}>${dedans}</g>`;
const tourne = (dedans, angle, cx, cy) => g(dedans, `rotate(${angle} ${cx} ${cy})`);
const miroir = (dedans, cx = 200) => g(dedans, `translate(${2 * cx} 0) scale(-1 1)`);
const deux = (f, cx = 200) => f() + miroir(f(), cx);      // le même dessin à gauche et à droite
const echelle = (dedans, k, cx = 200, cy = 200) => g(dedans, `translate(${n(cx - cx * k)} ${n(cy - cy * k)}) scale(${k})`);
const place = (dedans, dx, dy, k = 1, angle = 0) => g(dedans, `translate(${dx} ${dy})${angle ? ` rotate(${angle})` : ''}${k !== 1 ? ` scale(${k})` : ''}`);
// une étoile à cinq branches, un cœur
const etoile = (cx, cy, r, fill = '#FFD23F', w = 5, r2 = r * 0.46) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r2 : r; d += (i ? 'L' : 'M') + n(cx + q * Math.cos(a)) + ',' + n(cy + q * Math.sin(a)); } return path(d + 'Z', fill, w); };
const coeur = (cx, cy, s, fill = '#F0483E', w = 5) => path(`M${cx},${n(cy + s * .9)} C${n(cx - s * 1.5)},${n(cy - s * .1)} ${n(cx - s * .8)},${n(cy - s * 1.2)} ${cx},${n(cy - s * .35)} C${n(cx + s * .8)},${n(cy - s * 1.2)} ${n(cx + s * 1.5)},${n(cy - s * .1)} ${cx},${n(cy + s * .9)}Z`, fill, w);
let _id = 0;
// ne garder d'un dessin que ce qui tombe dans une forme (les rayures d'un maillot, les losanges d'un costume)
const decoupe = (d, dedans) => { const id = 'd' + (++_id); return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${dedans}</g>`; };
// une forme pleine dont les détails ne dépassent pas (taches, rayures, ventre), puis son trait par-dessus
const forme = (d, fill, dedans = '', w = W) => tache(d, fill) + (dedans ? decoupe(d, dedans) : '') + path(d, 'none', w);
const dEll = (cx, cy, rx, ry) => `M${n(cx - rx)},${n(cy)} a${n(rx)},${n(ry)} 0 1 0 ${n(2 * rx)},0 a${n(rx)},${n(ry)} 0 1 0 ${n(-2 * rx)},0 Z`;
const clair = (c, k = .5) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
const fonce = (c, k = .8) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

// ───────────────────────── LE VISAGE ─────────────────────────
// Les yeux : « rond » (noirs, avec leur reflet), « joie » (fermés en arc), « dodo » (fermés vers le bas), « clin » (un clin d'œil), « cils »
function yeux(cx, y, ecart = 30, r = 9.5, type = 'rond') {
  const un = (x, t) => {
    if (t === 'joie') return ligne(`M${n(x - r)},${n(y + 2)} Q${x},${n(y - r * 1.3)} ${n(x + r)},${n(y + 2)}`, 5.5);
    if (t === 'dodo') return ligne(`M${n(x - r)},${n(y - 1)} Q${x},${n(y + r * 1.1)} ${n(x + r)},${n(y - 1)}`, 5.5);
    return rond(x, y, r, T) + rond(x + r * .32, y - r * .36, r * .36, '#fff') + rond(x - r * .36, y + r * .34, r * .17, '#fff')
      + (t === 'cils' ? ligne(`M${n(x - r * .9)},${n(y - r * .9)} l${n(-r * .5)},${n(-r * .45)} M${n(x - r * 1.05)},${n(y - r * .2)} l${n(-r * .6)},${n(-r * .1)}`, 3.5) : '');
  };
  if (type === 'clin') return un(cx - ecart, 'rond') + un(cx + ecart, 'joie');
  if (type === 'cils') return un(cx - ecart, 'cils') + miroir(un(2 * 200 - (cx + ecart), 'cils'));
  return un(cx - ecart, type) + un(cx + ecart, type);
}
const joues = (cx, y, ecart = 47, rx = 11, ry = 7, c = '#F48FA0') => ovale(cx - ecart, y, rx, ry, c, { opacity: .85 }) + ovale(cx + ecart, y, rx, ry, c, { opacity: .85 });
// La bouche : « sourire », « grand » (ouverte, avec la langue), « o », « chat », « petit », « dents »
function bouche(cx, y, type = 'sourire', s = 1) {
  if (type === 'grand') return path(`M${n(cx - 13 * s)},${y} h${n(26 * s)} a${n(13 * s)},${n(14 * s)} 0 0 1 ${n(-26 * s)},0 Z`, '#8F2437', 5) + ovale(cx, y + 10 * s, 7 * s, 4 * s, '#F77E93');
  if (type === 'o') return ell(cx, y + 3, 5.5 * s, 7 * s, '#8F2437', 4.5);
  if (type === 'chat') return ligne(`M${n(cx - 10 * s)},${y} q${n(5 * s)},${n(7 * s)} ${n(10 * s)},0 q${n(5 * s)},${n(7 * s)} ${n(10 * s)},0`, 5);
  if (type === 'petit') return ligne(`M${n(cx - 6 * s)},${y} q${n(6 * s)},${n(6 * s)} ${n(12 * s)},0`, 5);
  if (type === 'dents') return path(`M${n(cx - 14 * s)},${y} h${n(28 * s)} a${n(14 * s)},${n(13 * s)} 0 0 1 ${n(-28 * s)},0 Z`, '#fff', 5);
  return ligne(`M${n(cx - 11 * s)},${y} q${n(11 * s)},${n(11 * s)} ${n(22 * s)},0`, 5.5);
}
const visage = (cx, y, o = {}) => yeux(cx, y, o.ecart ?? 30, o.r ?? 9.5, o.yeux || 'rond') + joues(cx, y + (o.dj ?? 19), (o.ecart ?? 30) + 17, o.jx ?? 11, o.jy ?? 7, o.joue) + bouche(cx, y + (o.db ?? 22), o.bouche || 'sourire', o.sb ?? 1);

// ───────────────────────── LE PETIT PERSONNAGE ─────────────────────────
// La peau (cinq teintes), les cheveux
const PEAUX = ['#FFD9B8', '#F6C49C', '#E0A070', '#B97A4E', '#8A5636'];
const CHEVEUX = { brun: '#6B3F22', chatain: '#9A5B2E', blond: '#F2C24B', roux: '#E0752A', noir: '#33272B', gris: '#C9CCD6', blanc: '#F4F4F8', rose: '#F27CA8', bleu: '#5C8DF0' };
const TETE = { x: 200, y: 150, rx: 76, ry: 70 };
// Un bras : de l'épaule à la main, d'un seul trait épais (la manche), avec la main au bout.
function bras(ex, ey, mx, my, manche, peau, courbe = 0) {
  const qx = (ex + mx) / 2 + courbe * (my - ey) * .5, qy = (ey + my) / 2 - courbe * (mx - ex) * .5, d = `M${ex},${ey} Q${n(qx)},${n(qy)} ${mx},${my}`;
  return ligne(d, 27, T) + ligne(d, 14, manche) + circ(mx, my, 11, peau, 6);
}
// Les coiffures : derrière la tête (longueurs) et devant (calotte et frange)
const COIFFURES = {
  court: c => ({ devant: path('M124,146 C116,84 162,70 200,70 C238,70 284,84 276,146 C266,124 250,112 234,110 L224,126 L210,108 L194,126 L180,108 C158,112 136,124 124,146 Z', c) }),
  meche: c => ({ devant: path('M123,150 C114,84 160,68 200,68 C240,68 286,84 277,150 C268,128 256,116 246,112 C214,132 160,128 136,110 C128,122 124,136 123,150 Z', c) }),
  frange: c => ({ devant: path('M122,152 C112,84 160,68 200,68 C240,68 288,84 278,152 C272,136 268,128 262,122 C230,112 170,112 138,122 C132,128 128,136 122,152 Z', c) }),
  carre: c => ({ derriere: path('M118,150 C108,70 160,62 200,62 C240,62 292,70 282,150 L286,206 C270,216 250,214 244,206 L156,206 C150,214 130,216 114,206 Z', c), devant: path('M122,152 C112,84 160,68 200,68 C240,68 288,84 278,152 C272,136 268,128 262,122 C230,112 170,112 138,122 C132,128 128,136 122,152 Z', c) }),
  long: c => ({ derriere: path('M116,150 C104,66 160,60 200,60 C240,60 296,66 284,150 C290,200 296,250 284,290 C262,298 250,290 246,270 L154,270 C150,290 138,298 116,290 C104,250 110,200 116,150 Z', c), devant: path('M123,150 C114,84 160,68 200,68 C240,68 286,84 277,150 C268,128 256,116 246,112 C214,132 160,128 136,110 C128,122 124,136 123,150 Z', c) }),
  couettes: c => ({ derriere: deux(() => path('M118,136 C84,128 66,160 78,196 C92,206 112,200 124,176 Z', c)), devant: path('M122,152 C112,84 160,68 200,68 C240,68 288,84 278,152 C272,134 262,122 250,116 L200,112 L150,116 C138,122 128,134 122,152 Z', c) + ligne('M200,70 L200,112', 4) }),
  chignon: c => ({ derriere: circ(200, 62, 30, c), devant: path('M122,152 C112,84 160,68 200,68 C240,68 288,84 278,152 C272,134 262,122 250,116 L200,112 L150,116 C138,122 128,134 122,152 Z', c) }),
  queue: c => ({ derriere: path('M262,96 C306,92 322,140 300,186 C290,196 276,190 274,176 C282,150 276,124 256,116 Z', c), devant: path('M123,150 C114,84 160,68 200,68 C240,68 286,84 277,150 C268,128 256,116 246,112 C214,132 160,128 136,110 C128,122 124,136 123,150 Z', c) }),
  boucles: c => ({ derriere: [[130, 120, 30], [150, 84, 32], [200, 68, 34], [250, 84, 32], [270, 120, 30], [118, 158, 22], [282, 158, 22]].map(([x, y, r]) => circ(x, y, r, c)).join('') + ovale(200, 112, 78, 50, c), devant: [[150, 108, 20], [182, 98, 20], [218, 98, 20], [250, 108, 20]].map(([x, y, r]) => circ(x, y, r, c)).join('') + ovale(200, 96, 62, 22, c) }),
  tresses: c => ({ derriere: deux(() => path('M126,160 C108,170 104,200 110,236 C112,262 104,280 112,292 C128,296 136,284 134,264 C132,236 140,200 138,170 Z', c) + ligne('M110,214 L134,222 M108,250 L134,254', 4)), devant: path('M122,152 C112,84 160,68 200,68 C240,68 288,84 278,152 C272,134 262,122 250,116 L200,112 L150,116 C138,122 128,134 122,152 Z', c) + ligne('M200,70 L200,112', 4) }),
  pics: c => ({ devant: path('M124,146 C116,96 140,84 150,58 L170,80 L186,50 L204,78 L224,50 L236,82 L258,62 C262,90 284,100 276,146 C266,124 250,114 234,112 L222,126 L208,110 L192,126 L178,110 C158,114 136,124 124,146 Z', c) }),
  cotes: c => ({ devant: deux(() => path('M124,150 C118,126 124,108 138,98 C146,112 142,134 134,150 Z', c)) }),      // juste deux mèches sur les tempes (sous un chapeau)
  rien: () => ({}),
};
// Les tenues : le haut du corps (et la jupe s'il y en a une). Elles renvoient { corps, jupe? (longueur des jambes visibles) }
const CORPS = 'M160,226 Q200,210 240,226 L248,302 Q200,314 152,302 Z';
const TENUES = {
  haut: (c, o = {}) => ({ corps: path(CORPS, c) + (o.col ? path('M182,218 L200,236 L218,218', o.col, 6) : '') + (o.boutons ? [246, 268, 290].map(y => rond(200, y, 4.5, o.boutons)).join('') : '') + (o.ceinture ? pave(154, 280, 92, 12, 0, o.ceinture) + ligne('M153,280 L247,280 M152,292 L248,292', 4) + rect(190, 277, 20, 18, 3, '#FFD23F', 4) : '') + (o.motif || '') }),
  robe: (c, o = {}) => ({ robe: true, corps: path('M162,226 Q200,210 238,226 L270,318 Q200,338 130,318 Z', c) + (o.col ? path('M180,220 Q200,238 220,220', o.col, 6) : '') + (o.ceinture ? ligne('M154,262 Q200,272 246,262', 9, o.ceinture) : '') + (o.motif || '') }),
  blouse: (c = '#FFFFFF', o = {}) => ({ corps: path('M158,226 Q200,210 242,226 L252,314 Q200,324 148,314 Z', c) + ligne('M200,232 L200,318', 4) + path('M184,218 L200,240 L216,218', o.dessous || '#7FC8F0', 6) + [256, 280].map(y => rond(210, y, 4, '#9AA3B5')).join('') + rect(214, 286, 24, 20, 3, c, 4) + (o.motif || '') }),
  salopette: (c, haut = '#F7F2E8', o = {}) => ({ corps: path(CORPS, haut) + path('M172,250 L228,250 L246,300 Q200,314 154,300 Z', c) + ligne('M176,250 L170,222 M224,250 L230,222', 10, T) + ligne('M176,250 L170,222 M224,250 L230,222', 5, c) + rond(178, 256, 4.5, '#FFD23F') + rond(222, 256, 4.5, '#FFD23F') + (o.motif || '') }),
  tablier: (c, haut, o = {}) => ({ corps: path(CORPS, haut) + path('M176,236 L224,236 L240,304 Q200,314 160,304 Z', c) + ligne('M176,236 L184,218 M224,236 L216,218', 5) + (o.poche === false ? '' : rect(186, 270, 28, 20, 5, c, 4)) + (o.motif || '') }),
  tutu: (c, o = {}) => ({ robe: true, court: true, corps: path('M168,226 Q200,214 232,226 L236,272 Q200,280 164,272 Z', c) + path('M150,268 Q128,280 122,300 Q140,292 148,304 Q160,290 172,306 Q186,290 200,308 Q214,290 228,306 Q240,290 252,304 Q260,292 278,300 Q272,280 250,268 Q200,278 150,268 Z', clair(c, .45)) + (o.motif || '') }),
  combi: (c, o = {}) => ({ combi: true, corps: path(CORPS, c) + ligne('M200,226 L200,304', 4) + (o.ceinture ? pave(154, 282, 92, 11, 0, o.ceinture) + ligne('M153,282 L247,282 M152,293 L248,293', 4) : '') + (o.motif || '') }),
};
function perso(o = {}) {
  const peau = o.peauC || PEAUX[o.peau ?? 0], cheveu = CHEVEUX[o.couleur || 'brun'] || o.couleur;
  const co = (COIFFURES[o.cheveux || 'court'] || COIFFURES.court)(cheveu);
  const tenue = o.tenue || TENUES.haut('#5C8DF0');
  const manche = o.manche === 'peau' ? peau : (o.manche || '#5C8DF0');
  const ch = o.chaussures || '#6B4A3A', jambe = o.jambes === 'peau' ? peau : (o.jambes || '#3F4A6B');
  // les mains : [x, y, devant ?, courbe]
  const mg = o.mainG || [128, 286], md = o.mainD || [272, 286];
  const main = o.gants || peau;
  const brasG = bras(164, 236, mg[0], mg[1], manche, main, mg[3] ?? -.25), brasD = bras(236, 236, md[0], md[1], manche, main, md[3] ?? .25);
  const hautJ = tenue.robe ? (tenue.court ? 296 : 316) : 296;
  const soulier = 'M163,341 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z';
  const jambes = o.sansJambes ? '' : (o.bas !== undefined ? o.bas : [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), hautJ, 24, 346 - hautJ + 6, 8, jambe)).join(''))
    + (o.bottes ? [-1, 1].map(s => rect(200 + (s < 0 ? -34 : 6), 318, 28, 30, 6, ch)).join('') : '')
    + (o.pieds !== undefined ? o.pieds : (path(soulier, ch) + miroir(path(soulier, ch))));
  const tete = (o.sansOreilles ? '' : circ(TETE.x - 75, TETE.y + 8, 12, peau) + circ(TETE.x + 75, TETE.y + 8, 12, peau)) + (o.oreilles || '') + ell(TETE.x, TETE.y, TETE.rx, TETE.ry, peau);
  const v = o.visage || {};
  return (o.fond || '') + (co.derriere || '') + (o.derriere || '')
    + (mg[2] ? '' : brasG) + (md[2] ? '' : brasD) + (o.objetDerriere || '')
    + jambes + tenue.corps + (o.surCorps || '')
    + tete + (o.sousVisage || '') + (o.sansVisage ? '' : visage(TETE.x, TETE.y + 8, v)) + (o.surVisage || '')
    + (o.chapeauSeul ? '' : (co.devant || '')) + (o.chapeau || '')
    + (mg[2] ? brasG : '') + (md[2] ? brasD : '') + (o.objet || '');
}
module.exports = { forme, dEll, decoupe, T, W, n, A, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur, clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, TETE, bras, COIFFURES, TENUES, CORPS, perso };

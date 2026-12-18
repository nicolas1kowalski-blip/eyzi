// LES ANIMAUX DE LA MER (lot 05) : le poisson-clown, le bernard-l'ermite, l'oursin, la crevette, le homard, la tortue de mer,
// le calmar, la raie, le poisson volant, l'espadon, le requin-marteau, le cachalot, le poisson-globe, le poisson-lanterne, le lamantin.
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, tuyau, oeil, joue } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (une tige, une antenne, une patte fine)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// une goutte d'eau (la pointe en haut), tournée de a degrés
const goutte = (x, y, r, a = 0, c = '#7FD0F5') => tourne(path(`M${x},${n(y - r * 1.6)} q${n(r * 1.2)},${n(r * 1.4)} 0,${n(r * 2.4)} q${n(-r * 1.2)},${n(-r)} 0,${n(-r * 2.4)} Z`, c, 4) + rond(x - r * .3, y + r * .2, r * .28, '#fff', { opacity: .8 }), a, x, y);
// une bulle d'eau
const bulle = (x, y, r) => circ(x, y, r, '#DDF3FB', 3.5, { 'fill-opacity': .75 }) + rond(x - r * .35, y - r * .35, r * .3, '#fff');
// un reflet blanc (un trait clair un peu transparent)
const lustre = (d, w = 8, o = .4) => ligne(d, w, '#fff', { opacity: o });
const P = ([x, y]) => `${n(x)},${n(y)}`;
// Les formes allongées qui suivent une courbe (un corps de crevette, une queue, un bras) : une suite de courbes de Bézier
// [[p0, p1, p2, p3], …] et la largeur larg(t) le long de la courbe (t de 0 au départ à 1 au bout).
const bez = ([a, b, c, d], t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
function leLong(segs, larg, k = 24) {
  const pts = []; segs.forEach((sg, i) => { for (let j = i ? 1 : 0; j <= k; j++) pts.push(bez(sg, j / k)); });
  const N = pts.length - 1, G = [], D = [];
  pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2;
    G.push([q[0] - dy / l * h, q[1] + dx / l * h]); D.push([q[0] + dy / l * h, q[1] - dx / l * h]); });
  return { pts, G, D, N };
}
// une forme lisse et effilée qui suit la courbe ; « rond » arrondit aussi le départ
function effile(segs, larg, rond = false) {
  const { G, D, N } = leLong(segs, larg), rc = n(larg(1) / 2), r0 = n(larg(0) / 2);
  return 'M' + G.map(P).join(' L') + ` A${rc},${rc} 0 0 0 ${P(D[N])} L` + D.slice().reverse().map(P).join(' L') + (rond ? ` A${r0},${r0} 0 0 0 ${P(G[0])}` : '') + ' Z';
}
// un trait qui suit la même courbe, décalé de « dec » (en part de la demi-largeur : -1 à 1), de t0 à t1
function meche(segs, larg, dec, t0, t1, w = 4, c = T, x) {
  const { pts, N } = leLong(segs, larg); const L2 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2 * dec;
    L2.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); }
  return ligne('M' + L2.map(P).join(' L'), w, c, x);
}
// des traits EN TRAVERS de la courbe aux endroits ts (les anneaux d'une queue), sur k de la largeur
function travers(segs, larg, ts, k = .8, w = 3.5, c = T, bombe = .25) {
  const { pts, N } = leLong(segs, larg); let d = '';
  for (const t of ts) { const i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, h = larg(i / N) / 2 * k, [x, y] = pts[i];
    d += `M${n(x - uy * h)},${n(y + ux * h)} Q${n(x + ux * h * bombe)},${n(y + uy * h * bombe)} ${n(x + uy * h)},${n(y - ux * h)} `; }
  return ligne(d, w, c);
}
// un point de la courbe (x, y) et sa direction a (en degrés)
function surLaCourbe(segs, larg, t) {
  const { pts, N } = leLong(segs, larg), i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1];
  return { x: pts[i][0], y: pts[i][1], a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI };
}
// une bande en travers de la courbe, entre t0 et t1 (un anneau), à découper dans la forme
function anneau(segs, larg, t0, t1) {
  const { pts, N } = leLong(segs, larg), i0 = Math.round(t0 * N), i1 = Math.round(t1 * N), H = [], B = [];
  for (let i = i0; i <= i1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = 90;
    H.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); B.push([pts[i][0] + dy / l * h, pts[i][1] - dx / l * h]); }
  return 'M' + H.map(P).join(' L') + ' L' + B.reverse().map(P).join(' L') + ' Z';
}
// la bande comprise entre deux décalages dec0 et dec1 de la courbe (en part de la demi-largeur), de t0 à t1 (un ventre clair)
function bande(segs, larg, dec0, dec1, t0 = 0, t1 = 1) {
  const { pts, N } = leLong(segs, larg), A0 = [], A1 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2;
    A0.push([pts[i][0] - dy / l * h * dec0, pts[i][1] + dx / l * h * dec0]); A1.push([pts[i][0] - dy / l * h * dec1, pts[i][1] + dx / l * h * dec1]); }
  return 'M' + A0.map(P).join(' L') + ' L' + A1.reverse().map(P).join(' L') + ' Z';
}
// une feuille (une algue) en amande, de la base b à la pointe p, large de l
function amande(b, p, l) { const dx = p[0] - b[0], dy = p[1] - b[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, vx = uy, vy = -ux;
  const Q = (s, t) => [b[0] + ux * L0 * s + vx * l * t, b[1] + uy * L0 * s + vy * l * t];
  return { d: `M${P(b)} C${P(Q(.22, .66))} ${P(Q(.72, .6))} ${P(p)} C${P(Q(.72, -.6))} ${P(Q(.22, -.66))} ${P(b)} Z`, Q }; }
// ne garder d'un dessin que ce qui tombe HORS d'une forme
let _hors = 0;
const hors = (d, dedans) => { const id = 'h05-' + (++_hors); return `<clipPath id="${id}"><path d="M-200,-200 H600 V600 H-200 Z ${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${dedans}</g>`; };
// une petite bande d'eau à vaguelettes : de x0 à x1, la surface à y, le fond à yb
const vagues = (x0, x1, y, yb, nb) => { const l = (x1 - x0) / nb; let d = `M${x0},${y}`;
  for (let i = 0; i < nb; i++) d += ` q${n(l / 4)},${-9} ${n(l / 2)},0 q${n(l / 4)},${9} ${n(l / 2)},0`;
  return d + ` C${x1 + 8},${y + 22} ${x1 - 2},${yb} ${x1 - 26},${yb} Q${n((x0 + x1) / 2)},${yb + 10} ${x0 + 26},${yb} C${x0 + 2},${yb} ${x0 - 8},${y + 22} ${x0},${y} Z`; };
// l'œil d'une bête de profil, fermé de bonheur (un arc)
const oeilJoie = (x, y, r = 10, w = 5.5) => ligne(`M${n(x - r)},${n(y + 2)} Q${x},${n(y - r * 1.3)} ${n(x + r)},${n(y + 2)}`, w);
// des écailles en quinconce (de petits arcs « u ») dans un rectangle
const ecailles = (x0, y0, x1, y1, pas, c, w = 3) => { let d = ''; let r = 0;
  for (let y = y0; y <= y1; y += pas * .7, r++) for (let x = x0 + (r % 2) * pas / 2; x <= x1; x += pas) d += `M${n(x - pas * .32)},${n(y)} q${n(pas * .32)},${n(pas * .34)} ${n(pas * .64)},0 `;
  return ligne(d, w, c); };

// Les grandes écailles d'une carapace : des polygones (les cellules autour de « graines »), séparés par des chemins de
// largeur gap, les coins arrondis (comme les taches de la girafe du lot 20). graines : [[x, y], …]
function cellules(graines, gap, c, cadre = [-60, -60, 460, 460], dedans) {
  return graines.map((s, i) => {
    let poly = [[cadre[0], cadre[1]], [cadre[2], cadre[1]], [cadre[2], cadre[3]], [cadre[0], cadre[3]]];
    graines.forEach((t, j) => { if (i === j) return; const dx = t[0] - s[0], dy = t[1] - s[1], l = Math.hypot(dx, dy); if (l > 160) return;
      const ux = dx / l, uy = dy / l, mx = (s[0] + t[0]) / 2 - ux * gap / 2, my = (s[1] + t[1]) / 2 - uy * gap / 2;
      const f = p => (p[0] - mx) * ux + (p[1] - my) * uy;
      const out = []; poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length], fp = f(p), fq = f(q);
        if (fp <= 0) out.push(p); if ((fp <= 0) !== (fq <= 0)) { const t2 = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t2, p[1] + (q[1] - p[1]) * t2]); } });
      poly = out; });
    if (poly.length < 3) return '';
    let d = ''; poly.forEach((v, k) => { const p = poly[(k + poly.length - 1) % poly.length], q = poly[(k + 1) % poly.length], r = .26;
      const a = [v[0] + (p[0] - v[0]) * r, v[1] + (p[1] - v[1]) * r], b = [v[0] + (q[0] - v[0]) * r, v[1] + (q[1] - v[1]) * r];
      d += (k ? ' L' : 'M') + P(a) + ` Q${P(v)} ${P(b)}`; });
    return tache(d + ' Z', c) + (dedans ? dedans(s, i) : ''); }).join('');
}

// ───────────────────────── LE POISSON-CLOWN ─────────────────────────
// De profil, il file vers le haut en agitant sa nageoire : tout rond, orange vif, trois larges bandes blanches bordées de noir
// (derrière l'œil, au milieu avec sa pointe, au bout de la queue), toutes ses nageoires arrondies bordées de noir ; l'œil
// malicieux, le sourcil levé et la bouche qui rit : c'est le jour des farces (Poisson d'avril !). Trois bulles devant lui.
ami('poisson-clown', () => { const o = '#FF7A1A', oF = '#D9560E', oC = '#FFAE62', b = '#FFFFFF';
  // une nageoire orange : son bord noir (le long de « arc »), ses rayons plus foncés
  const nag = (d, arc, rayons = '', bord = 24) => forme(d, o, (rayons ? ligne(rayons, 3, oF) : '') + ligne(arc, bord, T));
  const CORPS = 'M60,214 C60,156 114,116 182,116 C242,116 284,150 304,188 L306,238 C286,274 242,302 182,302 C114,302 60,268 60,214 Z';
  const dos = nag('M132,138 C130,104 156,86 182,100 C196,76 226,68 252,80 C282,94 298,128 296,172 L200,150 Z',
    'M132,138 C130,104 156,86 182,100 C196,76 226,68 252,80 C282,94 298,128 296,172', 'M150,128 L150,100 M172,124 L176,96 M200,120 L210,82 M226,124 L240,80 M252,132 L268,94 M272,146 L286,118');
  const anale = nag('M200,284 C190,340 236,368 280,344 C304,330 310,296 294,254 Z', 'M200,326 C208,354 244,364 280,344 C304,330 310,296 300,270', 'M222,300 L224,348 M246,296 L256,350 M270,286 L286,336', 18);
  const ventrale = nag('M124,280 C100,322 118,364 156,358 C182,350 190,316 178,284 Z', 'M110,328 C114,352 134,362 156,358 C180,350 188,326 184,306', 'M140,296 L134,350 M160,296 L164,350', 18);
  const queue = nag('M292,176 C316,140 366,134 382,172 C390,196 386,226 382,240 C368,282 316,276 292,242 Z', 'M300,166 C320,138 366,134 382,172 C390,196 386,226 382,240 C368,282 316,276 300,252',
    'M300,204 L372,170 M302,210 L382,204 M302,218 L380,236 M300,226 L364,262');
  // la nageoire de côté, levée comme une main qui salue
  const pect = tourne(nag('M192,206 C196,176 236,166 262,174 C284,182 286,212 266,222 C240,234 204,232 192,206 Z', 'M250,170 C276,174 290,200 274,216 C266,224 256,228 246,230', 'M196,204 L262,180 M198,208 L276,200 M200,212 L264,222', 18)
    + ovale(206, 206, 10, 14, oF, { opacity: .5 }), -40, 200, 210);
  const bandes = path('M140,92 C118,150 118,268 146,330 L182,330 C158,268 158,150 180,92 Z', b, 6)
    + path('M212,92 C222,146 196,182 196,208 C196,236 222,270 212,330 L250,330 C260,270 236,236 236,208 C236,182 262,146 250,92 Z', b, 6)
    + path('M282,120 C294,170 296,250 282,300 L340,300 L340,120 Z', b, 6);
  const corps = forme(CORPS, o, ecailles(100, 150, 300, 290, 24, oF, 2.4) + bandes
    + lustre('M96,150 C120,128 156,120 190,122', 9, .45) + tache('M80,250 C110,290 180,300 300,250 V320 H60 Z', oF, { opacity: .25 }));
  const tete = oeil(102, 180, 13.5) + ligne('M84,154 q16,-14 36,-6', 5) + joue(122, 216)
    + path('M64,222 C70,248 100,256 118,236 C100,240 80,236 64,222 Z', '#8F2437', 4.5) + ovale(94, 244, 9, 4, '#F77E93') + ligne('M118,236 q6,-2 8,-8', 4);
  return tourne(dos + anale + ventrale + queue + corps + tete + pect
    + ligne('M286,142 q14,-10 18,-26 M300,154 q18,-6 26,-20', 4.5), -14, 210, 210)
    + bulle(42, 132, 12) + bulle(30, 90, 8) + bulle(62, 70, 5.5) + eclat(330, 76, 8, '#fff', 3) + eclat(110, 352, 6, '#fff', 3); });

// ───────────────────────── LE BERNARD-L'ERMITE ─────────────────────────
// Il sort à moitié de sa maison, un grand coquillage pointu en spirale, beige à bandes roses : deux yeux noirs au bout de
// deux tiges, une petite pince qui salue, la grosse posée par terre, des pattes rayées qui marchent sur le sable.
ami('bernard-l-ermite', () => { const be = '#F6E2BF', beF = '#D9B98A', beC = '#FFF4E0', ro = '#F49AB4', roF = '#E0708F', roC = '#FFD3E0',
    o = '#F47A35', oF = '#C9551E', oC = '#FFB47A', sable = '#F7E7C4', sableF = '#E0C894';
  // les tours de la coquille, du plus petit (tout en haut à droite) au plus gros (devant)
  const tours = [[330, 64, 26, 20], [306, 104, 44, 32], [274, 158, 66, 46], [238, 236, 104, 76]];
  const tour = ([x, y, rx, ry], i) => tourne(forme(dEll(x, y, rx, ry), be,
      ligne(`M${x - rx},${y + ry * .02} Q${x},${y + ry * .95} ${x + rx},${y + ry * .02}`, rx * .2, ro) + ligne(`M${x - rx},${y + ry * .5} Q${x},${y + ry * 1.45} ${x + rx},${y + ry * .5}`, rx * .1, ro)
      + ligne(`M${x - rx},${y - ry * .45} Q${x},${y + ry * .3} ${x + rx},${y - ry * .45}`, rx * .06, beF)
      + [-.55, -.18, .18, .55].map(k => rond(x + rx * k, y - ry * .62 + Math.abs(k) * ry * .3, Math.max(3, rx * .065), roF)).join('')
      + ligne(`M${x - rx * .7},${y - ry * .5} Q${x - rx * .2},${y - ry * .85} ${x + rx * .3},${y - ry * .8}`, Math.max(4, rx * .1), '#fff', { opacity: .55 })), -32, x, y);
  const coquille = tours.map(tour).join('');
  // l'ouverture rose, d'où il sort
  const bouche_ = tourne(ell(152, 268, 58, 70, roC, 8) + ovale(156, 272, 40, 52, ro), -18, 152, 268);
  // une pince : la paume et ses deux doigts (x, y : la paume ; a : l'angle)
  const pince = (x, y, a, k, gros) => place(forme('M-30,0 C-30,-22 -8,-30 12,-26 C34,-38 58,-34 66,-16 C52,-18 38,-12 30,-4 C44,-2 58,4 62,16 C44,26 22,24 8,20 C-12,26 -30,18 -30,0 Z', o,
      ovale(-6, 8, 18, 10, oC) + [[-12, -12], [4, -14], [-18, 2], [20, -20]].map(([u, v]) => rond(u, v, 3.2, oF)).join('') + tache('M44,-30 C56,-30 66,-22 66,-16 C60,-18 54,-18 48,-16 Z', '#7A2A14') + tache('M50,10 C56,12 62,14 62,16 C58,20 54,22 50,22 Z', '#7A2A14')), x, y, k, a);
  // une patte rayée qui marche
  const patte = d => tuyau(d, 13, o) + ligne(d, 13, beC, { 'stroke-dasharray': '5 13', 'stroke-dashoffset': -6, 'stroke-linecap': 'butt' });
  return path('M18,368 C40,346 120,344 200,346 C290,348 370,350 388,370 C370,388 40,390 18,368 Z', sable, 6) + ligne('M60,372 q8,-4 16,0 M300,374 q8,-4 16,0 M190,380 q6,-3 12,0', 3.5, sableF)
    + patte('M196,318 C214,334 226,348 232,366') + patte('M178,324 C186,344 190,356 188,368')
    + coquille + bouche_
    + patte('M120,316 C98,330 84,346 80,366') + patte('M142,326 C130,344 124,356 124,368')
    // le corps qui sort de la coquille
    + forme('M100,300 C92,250 116,222 150,222 C186,222 206,252 196,302 Q148,316 100,300 Z', o, ovale(150, 290, 34, 18, oC) + ligne('M110,250 Q140,232 176,236', 6, '#fff', { opacity: .4 }) + [[124, 270], [176, 266], [150, 254]].map(([u, v]) => rond(u, v, 3.5, oF)).join(''))
    // les yeux au bout de leurs tiges
    + tuyau('M130,232 C122,206 112,184 106,160', 9, o) + tuyau('M168,230 C174,204 182,182 190,158', 9, o)
    + circ(104, 148, 17, '#fff', 6) + circ(192, 146, 17, '#fff', 6) + oeil(106, 150, 11) + oeil(194, 148, 11)
    + joues(148, 282, 30, 10, 6.5) + ligne('M138,280 q10,9 20,0', 4.5)
    + ligne('M140,230 C134,212 124,206 112,206 M156,230 C162,212 172,206 184,208', 3.5)
    // la grosse pince posée, la petite qui salue
    + tuyau('M118,290 C100,300 86,306 74,316', 16, o) + pince(66, 318, 168, 1.05)
    + tuyau('M184,286 C206,274 222,254 230,236', 13, o) + pince(236, 226, -60, .78)
    + ligne('M262,176 q10,-4 14,-14 M274,196 q12,0 20,-8', 4.5)
    + eclat(46, 290, 7, '#fff', 3) + eclat(370, 150, 7, '#fff', 3); });

// ───────────────────────── L'OURSIN ─────────────────────────
// Une boule violette hérissée de piquants tout autour (longs et courts, le bout plus clair), des rangées de petites bosses,
// et au milieu un petit visage tout mignon ; il se dandine sur ses petits pieds roses à ventouses.
ami('oursin', () => { const v = '#9257D1', vF = '#6E3AAE', vC = '#B98AE8', pq = '#7A3FC0', pqC = '#D9B8FF', ro = '#F7A8C8', roF = '#E07AA4';
  const cx = 200, cy = 206, R = 104;
  const piquants = (sel) => { let s = '';
    for (let i = 0; i < 36; i++) { if (i % 2 !== sel) continue; const a = (i * 10 - 90) * Math.PI / 180, bas = Math.sin(a) > .55;
      const l = bas ? 26 : (i % 2 ? 64 : 82), w = i % 2 ? 9 : 11, ux = Math.cos(a), uy = Math.sin(a), x0 = cx + ux * (R - 10), y0 = cy + uy * (R - 10), x1 = cx + ux * (R + l), y1 = cy + uy * (R + l);
      const d = `M${n(x0 - uy * w)},${n(y0 + ux * w)} L${n(x1 - uy * 2.5)},${n(y1 + ux * 2.5)} Q${n(x1 + ux * 4)},${n(y1 + uy * 4)} ${n(x1 + uy * 2.5)},${n(y1 - ux * 2.5)} L${n(x0 + uy * w)},${n(y0 - ux * w)} Z`;
      s += forme(d, i % 2 ? vC : pq, tache(`M${n(x1 - ux * 22 - uy * 9)},${n(y1 - uy * 22 + ux * 9)} L${n(x1 - ux * 22 + uy * 9)},${n(y1 - uy * 22 - ux * 9)} L${n(x1 + ux * 9 + uy * 9)},${n(y1 + uy * 9 - ux * 9)} L${n(x1 + ux * 9 - uy * 9)},${n(y1 + uy * 9 + ux * 9)} Z`, pqC), 5); }
    return s; };
  const bosses = []; for (let k = 0; k < 5; k++) { const a = (k * 72 - 90 + 36) * Math.PI / 180; for (let j = 1; j <= 3; j++) bosses.push([cx + Math.cos(a) * (R * (.42 + j * .17)), cy + Math.sin(a) * (R * (.42 + j * .17)), 4.5 - j * .6]); }
  const roc = '#A39A92', rocC = '#BDB5AC', rocF = '#7E746C', algue = '#4FA86A';
  return path('M84,372 C84,336 132,318 200,318 C268,318 318,334 318,370 C318,388 84,390 84,372 Z', roc) + tache('M110,346 C130,332 170,326 206,326 C170,334 140,340 110,346 Z', rocC)
    + ligne('M260,344 q16,6 30,2 M136,362 l14,6', 4, rocF)
    + baton('M300,348 C306,326 296,312 306,294', 6, algue, 4) + baton('M314,352 C322,334 316,322 326,308', 5, algue, 4)
    + ovale(200, 326, 64, 8, rocF, { opacity: .5 }) + ligne('M168,312 v-12 M200,314 v-14 M232,312 v-12', 4.5)
    + place(tourne(piquants(1)
    + piquants(0)
    + forme(dEll(cx, cy, R, R * .96), v, bosses.map(([x, y, r]) => rond(x, y, r, vC)).join('')
      + [0, 1, 2, 3, 4].map(k => { const a = (k * 72 - 90) * Math.PI / 180; return ligne(`M${n(cx + Math.cos(a) * 50)},${n(cy + Math.sin(a) * 50)} L${n(cx + Math.cos(a) * 112)},${n(cy + Math.sin(a) * 112)}`, 5, vF, { 'stroke-dasharray': '1 13' }); }).join('')
      + ovale(cx, cy + 22, 64, 46, '#A974E0') + lustre('M126,150 C140,124 166,110 192,106', 12, .4))
    + yeux(cx, cy + 10, 30, 12) + joues(cx, cy + 36, 50, 13, 8) + bouche(cx, cy + 36, 'chat', 1)
    + ligne('M150,176 q10,-8 22,-4 M228,172 q12,-4 22,4', 4.5), -8, 200, 206), 0, -40)
    + eclat(60, 300, 8, '#fff', 3) + eclat(352, 300, 7, '#fff', 3) + bulle(352, 46, 9) + bulle(374, 20, 5.5); });

// ───────────────────────── LA CREVETTE ─────────────────────────
// Rose corail, le corps courbé en virgule avec ses anneaux (une bande claire à chaque anneau), la queue en éventail repliée
// dessous, de longues antennes qui ondulent par-dessus, de petites pattes fines ; elle salue d'une patte.
ami('crevette', () => { const c = '#FF8270', f = '#E0553F', cl = '#FFC0B2', cc = '#FFE1D8';
  const segs = [[[146, 150], [230, 116], [304, 156], [308, 234]], [[308, 234], [312, 302], [262, 340], [200, 330]]];
  const larg = t => 108 - 66 * t;
  const corps = effile(segs, larg);
  const bout = surLaCourbe(segs, larg, 1);
  const eventail = place(path('M4,-12 C-14,-40 -54,-48 -68,-28 C-56,-14 -42,-6 -34,0 C-42,6 -56,14 -68,28 C-54,48 -14,40 4,12 Z', c, 6)
      + ligne('M-6,-12 L-56,-30 M-6,12 L-56,30 M-10,-6 L-48,-16 M-10,6 L-48,16', 3, f)
      + path('M0,-9 C-22,-12 -46,-10 -62,0 C-46,10 -22,12 0,9 Z', cl, 5), n(bout.x), n(bout.y), 1, n(bout.a - 180));
  const pattesV = [.38, .5, .62, .74].map(t => { const p = surLaCourbe(segs, larg, t), r = (p.a + 90) * Math.PI / 180, h = larg(t) / 2 - 4, x = p.x + Math.cos(r) * h, y = p.y + Math.sin(r) * h;
    return baton(`M${n(x)},${n(y)} l${n(Math.cos(r) * 22 - Math.sin(r) * 8)},${n(Math.sin(r) * 22 + Math.cos(r) * 8)}`, 4, c, 4); }).join('');
  return baton('M84,132 C44,66 98,10 196,18 C270,24 330,58 360,118', 4, c, 4) + baton('M96,122 C92,70 140,46 214,52 C268,58 300,86 316,112', 4, c, 4)
    + pattesV
    + baton('M112,206 L96,250 M132,212 L124,256 M152,214 L150,258', 4, c, 4)
    + forme(corps, c, [[.12, .2], [.3, .38], [.48, .56], [.66, .74], [.84, .92]].map(([a, b]) => tache(anneau(segs, larg, a, b), cl)).join('')
      + travers(segs, larg, [.12, .3, .48, .66, .84], 1.1, 4, f, .3)
      + meche(segs, larg, -.55, .1, .7, 8, '#fff', { opacity: .45 }))
    + eventail
    // la tête (la carapace), le rostre pointu, l'œil, le sourire
    + forme('M74,156 C78,112 126,96 168,108 C204,118 220,152 212,190 C204,218 170,228 132,222 C96,216 72,194 74,156 Z', c,
      ovale(150, 200, 52, 22, cl) + ligne('M150,112 C170,130 176,164 168,212', 4, f) + lustre('M92,140 C102,120 124,110 146,110', 10, .45))
    + path('M82,140 C70,130 56,126 42,128 C54,138 66,148 80,152 Z', c, 5) + ligne('M56,132 l3,5 M66,136 l2,5', 2.5, f)
    + oeil(110, 150, 13) + joue(116, 184) + path('M78,176 C84,192 100,196 110,186 C98,188 86,184 78,176 Z', '#8F2437', 4)
    // la patte qui salue
    + baton('M98,214 C80,224 64,226 52,212', 4, c, 4) + ligne('M36,198 q-6,8 -4,18 M44,186 q-10,6 -12,16', 3.5)
    + eclat(352, 200, 8, '#fff', 3) + eclat(46, 296, 6, '#fff', 3) + bulle(266, 74, 7) + bulle(240, 82, 4.5); });

// ───────────────────────── LE HOMARD ─────────────────────────
// Debout sur sa queue en éventail, il montre fièrement ses deux grosses pinces levées : bleu nuit (vivant, le homard est bleu !)
// moucheté de petits points clairs, de longues antennes orange, de petites pattes fines, les anneaux de la queue.
ami('homard', () => { const c = '#2C4AA0', f = '#1C3176', cl = '#5A80DC', sp = '#A9C4FA', ant = '#F0703C', antF = '#B8401E', cr = '#FCEFD8';
  const pts = (L, r = 3.2) => L.map(([x, y, k]) => rond(x, y, k ?? r, sp)).join('');
  // les lobes de l'éventail, du bord vers le milieu
  const lobe = a => tourne(forme('M183,296 L176,366 Q200,392 224,366 L217,296 Z', c, ligne('M200,330 V374', 3.5, f) + tache('M170,362 Q200,398 230,362 V400 H170 Z', cl) + rond(200, 352, 3, sp)), a, 200, 296);
  const segQ = [[[200, 232], [200, 254], [200, 276], [200, 298]]], largQ = t => 108 - 38 * t;
  const queue = forme(effile(segQ, largQ), c, [[.2, .3], [.48, .58], [.76, .86]].map(([a, b]) => tache(anneau(segQ, largQ, a, b), cl)).join('') + travers(segQ, largQ, [.2, .48, .76], 1.05, 4, f, .3) + pts([[176, 258], [222, 262], [186, 288], [214, 292]]));
  // une pince : la paume, et les deux doigts qui s'ouvrent vers le haut (le point (0,0) est le poignet)
  const PINCE = 'M-26,0 C-42,-22 -44,-66 -36,-98 C-30,-120 -18,-136 -2,-142 C-8,-122 -8,-104 -2,-86 L6,-86 C12,-100 16,-118 28,-128 C38,-110 42,-80 36,-46 C32,-18 22,0 10,6 C0,10 -16,8 -26,0 Z';
  const pince = forme(PINCE, c, pts([[-18, -30, 5], [4, -44, 4], [-24, -60, 4], [14, -20, 3.5], [-6, -16, 3.5], [20, -64, 3.5]])
      + tache('M-12,-142 C-18,-130 -20,-120 -18,-110 L-6,-112 C-8,-122 -6,-132 -2,-142 Z', cr) + tache('M20,-132 C28,-124 34,-116 36,-106 L24,-104 C22,-114 18,-120 14,-124 Z', cr)
      + ligne('M-6,-90 l-6,-6 M-6,-104 l-6,-5 M8,-96 l6,-5 M14,-110 l6,-4', 3, sp) + lustre('M-30,-40 C-32,-70 -24,-96 -12,-110', 8, .35));
  const bras = baton('M150,196 C120,204 98,194 92,166', 22, c) + ligne('M112,194 l-6,-10', 3.5, f);
  const patte = (y, l) => baton(`M146,${y} L${120 - l * .2},${y + 12} L${108 - l * .4},${y + 34 + l}`, 6, c, 4);
  const antenne = baton('M188,104 C168,50 128,24 80,24 C46,24 22,44 18,74', 5, ant, 4) + baton('M192,104 C186,74 170,56 150,48', 4, ant, 4);
  return miroir(antenne) + antenne
    + [-58, 58, -29, 29].map(lobe).join('') + lobe(0)
    + [204, 218, 232, 246].map((y, i) => patte(y, i * 6) + miroir(patte(y, i * 6))).join('')
    + queue
    + bras + miroir(bras)
    + path('M190,110 L200,80 L210,110 Z', c, 6)
    + forme('M200,98 C242,98 268,126 268,170 C268,216 250,254 200,258 C150,254 132,216 132,170 C132,126 158,98 200,98 Z', c,
      ovale(200, 204, 50, 30, cl) + pts([[160, 120], [244, 126], [148, 160], [256, 168], [166, 238], [236, 236], [200, 118, 2.6], [150, 206], [252, 206]])
      + ligne('M144,226 Q200,246 256,226', 4, f) + lustre('M150,140 C156,120 172,108 190,104', 9, .35))
    + circ(174, 150, 19, '#fff', 6) + circ(226, 150, 19, '#fff', 6) + oeil(176, 152, 11) + oeil(228, 152, 11)
    + joues(200, 192, 46, 11, 7) + bouche(200, 192, 'grand', 1.05)
    + place(tourne(pince, -18, 0, 0), 92, 164) + place(miroir(tourne(pince, -18, 0, 0), 0), 308, 164)
    + eclat(46, 160, 7, '#fff', 3) + eclat(356, 156, 7, '#fff', 3) + eclat(300, 340, 6, '#fff', 3); });

// ───────────────────────── LA TORTUE DE MER ─────────────────────────
// Vue de dessus, elle nage vers le haut : quatre nageoires en palettes (les deux grandes de devant en plein mouvement), une
// carapace verte à grandes écailles bien dessinées, la tête levée vers nous qui sourit ; des bulles derrière elle.
ami('tortue-de-mer', () => { const v = '#2E8E52', vC = '#55BE78', vCC = '#8FDCA6', vF = '#1F6E3C', pe = '#B6DA74', peF = '#86B54C', peC = '#DDF0AE';
  const taches = L => L.map(([x, y, r]) => path(`M${x - r},${y} L${x - r * .4},${y - r * .9} L${x + r * .6},${y - r * .8} L${x + r},${y + r * .1} L${x + r * .4},${y + r * .9} L${x - r * .6},${y + r * .8} Z`, peF, 0)).join('');
  const NAG_AV = 'M130,148 C100,114 56,96 22,104 C2,110 4,136 26,152 C62,178 100,194 138,202 Z';
  const NAG_AR = 'M150,296 C128,312 110,334 108,356 C126,364 150,346 168,316 Z';
  const nagAv = forme(NAG_AV, pe, taches([[104, 160, 9], [76, 146, 8], [50, 132, 7], [120, 184, 7], [90, 172, 6], [62, 156, 6], [32, 132, 5]]) + ligne('M128,150 C98,122 58,106 24,110', 8, peC, { opacity: .8 })) + ell(40, 112, 5, 4, '#F1EDE4', 3);
  const nagAr = forme(NAG_AR, pe, taches([[138, 318, 6], [124, 340, 5]]));
  const CARA = dEll(200, 220, 106, 118);
  const graines = [[200, 132], [200, 180], [200, 228], [200, 276], [200, 318], [148, 160], [134, 214], [140, 266], [158, 310], [252, 160], [266, 214], [260, 266], [242, 310]];
  const corps = forme(CARA, v, decoupe(dEll(200, 220, 88, 100), cellules(graines, 9, vC, [60, 80, 340, 360], ([x, y]) => ovale(x - 4, y - 5, 12, 9, vCC, { opacity: .7 })))
      + [...Array(28)].map((_, i) => { const a = i * Math.PI * 2 / 28; return ligne(`M${n(200 + Math.cos(a) * 92)},${n(220 + Math.sin(a) * 104)} L${n(200 + Math.cos(a) * 110)},${n(220 + Math.sin(a) * 122)}`, 3.5, vF); }).join('')
      + ell(200, 220, 92, 104, 'none', 4, { stroke: vF }) + lustre('M120,150 C140,118 170,104 200,102', 10, .35));
  return bulle(318, 372, 10) + bulle(346, 340, 7) + bulle(292, 396, 5) + tourne(''
    + nagAr + miroir(nagAr) + forme('M188,330 L200,362 L212,330 Z', pe, '', 6)
    + tourne(nagAv, 14, 132, 176) + tourne(miroir(nagAv), 34, 268, 176)
    + forme('M166,120 C164,96 176,84 200,84 C224,84 236,96 234,120 Z', pe)
    + corps
    + forme(dEll(200, 68, 56, 48), pe, taches([[172, 36, 7], [200, 28, 6], [228, 38, 7], [152, 60, 5], [248, 60, 5], [186, 106, 5], [214, 106, 5]]) + ovale(200, 90, 36, 16, peC))
    + yeux(200, 64, 26, 10.5) + joues(200, 86, 40, 10, 6.5) + bouche(200, 86, 'sourire', 1)
    + ligne('M352,250 q10,8 8,20 M366,232 q12,8 12,22', 4.5), -14, 200, 220)
    + eclat(330, 70, 8, '#fff', 3) + eclat(66, 300, 7, '#fff', 3); });

// ───────────────────────── LE CALMAR ─────────────────────────
// Un corps en fuseau rose-rouge pointé vers le haut, deux nageoires en pointe de flèche tout en haut, de gros yeux brillants
// (il fait un clin d'œil), et en bas ses huit bras qui ondulent ; ses deux longs tentacules s'ouvrent comme pour dire « coucou ».
ami('calmar', () => { const c = '#F2657E', f = '#C93E5A', cl = '#FFB0BE', cv = '#FFE3E9', pt = '#D9475F';
  const bras = (segs, w0, w1, nv = 4) => { const larg = t => w0 + (w1 - w0) * t, d = effile(segs, larg);
    let v = ''; for (let j = 1; j <= nv; j++) { const p = surLaCourbe(segs, larg, .25 + .65 * j / nv), r = (p.a - 90) * Math.PI / 180, h = larg(.25 + .65 * j / nv) * .18;
      v += circ(p.x + Math.cos(r) * h, p.y + Math.sin(r) * h, Math.max(2.4, larg(.25 + .65 * j / nv) * .2), cv, 2.4); }
    return path(d, c) + v; };
  const massue = (x, y, a) => place(forme('M0,-14 C22,-18 44,-12 48,0 C44,12 22,18 0,14 Z', c, [10, 22, 34].map(u => rond(u, 2, 3.6, cv)).join('')), x, y, 1, a);
  const huit = bras([[[156, 248], [136, 280], [118, 300], [112, 336]], [[112, 336], [108, 356], [96, 366], [86, 360]]], 30, 12)
    + bras([[[244, 248], [264, 280], [282, 300], [288, 336]], [[288, 336], [292, 356], [304, 366], [314, 360]]], 30, 12)
    + bras([[[172, 256], [160, 296], [168, 320], [150, 352]], [[150, 352], [140, 368], [142, 380], [154, 378]]], 28, 12)
    + bras([[[228, 256], [240, 296], [232, 320], [250, 352]], [[250, 352], [260, 368], [258, 380], [246, 378]]], 28, 12)
    + bras([[[188, 260], [192, 296], [180, 322], [186, 358]], [[186, 358], [188, 372], [178, 384], [170, 380]]], 26, 12, 3)
    + bras([[[212, 260], [208, 296], [220, 322], [214, 358]], [[214, 358], [212, 372], [222, 384], [230, 380]]], 26, 12, 3);
  const longs = bras([[[150, 236], [100, 252], [60, 236], [50, 198]], [[50, 198], [44, 176], [56, 160], [70, 164]]], 22, 12, 0) + massue(70, 164, -40)
    + bras([[[250, 236], [300, 252], [340, 236], [350, 198]], [[350, 198], [356, 176], [344, 160], [330, 164]]], 22, 12, 0) + massue(330, 164, 220);
  const MANTEAU = 'M200,22 C238,58 264,128 264,186 C264,236 240,264 200,266 C160,264 136,236 136,186 C136,128 162,58 200,22 Z';
  const nag = forme('M184,46 C156,70 118,98 92,126 C122,140 150,144 166,142 Z', c, ligne('M176,62 L112,124 M170,86 L126,132', 3.5, f) + tache('M150,90 C130,108 110,120 96,126 C120,136 140,140 158,140 Z', cl, { opacity: .6 }));
  return longs + huit
    + nag + miroir(nag)
    + forme(MANTEAU, c, [[178, 70, 4], [214, 84, 5], [190, 110, 4.5], [236, 124, 4], [162, 128, 5], [210, 140, 4], [178, 158, 3.5], [244, 160, 4.5], [156, 172, 3.5]].map(([x, y, r]) => rond(x, y, r, pt)).join('')
      + ovale(200, 238, 52, 30, cl) + lustre('M168,96 C172,72 184,52 198,38', 10, .45))
    + circ(170, 194, 24, '#fff', 6) + oeil(172, 196, 14) + oeilJoie(230, 198, 15, 6) + ligne('M212,170 q16,-8 34,0', 5)
    + joues(200, 224, 50, 12, 7.5) + bouche(200, 222, 'grand', 1)
    + ligne('M30,150 q-10,-12 -6,-28 M370,150 q10,-12 6,-28', 4.5)
    + eclat(300, 60, 8, '#fff', 3) + eclat(84, 70, 6, '#fff', 3) + bulle(312, 104, 8) + bulle(330, 82, 5); });

// ───────────────────────── LA RAIE ─────────────────────────
// Elle remonte vers nous et montre son dessous tout blanc qui sourit : un grand losange bleu-gris dont les ailes ondulent (le bout
// d'une aile se recourbe et montre le dessus tacheté), deux petites nageoires derrière, une longue queue fine qui ondule.
ami('raie', () => { const c = '#7E9CBA', f = '#5A7896', sp = '#A9C1D8', b = '#FBFCFE', bF = '#D9E1EC';
  const RAIE = 'M200,62 C238,62 270,92 306,122 C334,146 362,160 388,166 C376,188 352,206 320,222 C282,240 246,262 222,300 L178,300 C154,262 120,242 84,228 C52,214 26,196 12,170 C40,160 66,142 94,118 C130,88 162,62 200,62 Z';
  const DESSOUS = 'M200,98 C230,98 256,118 284,142 C306,160 326,170 346,176 C328,192 304,206 284,216 C256,230 234,254 216,284 L184,284 C166,254 144,230 116,218 C94,208 72,196 54,182 C74,172 96,158 116,142 C144,118 170,98 200,98 Z';
  const queue = baton('M200,300 C206,334 236,352 262,356 C290,360 312,374 324,394', 7, c, 4) + path('M226,346 l14,-12 l2,16 Z', c, 4);
  const nageoires = deux(() => path('M182,282 C168,292 162,310 170,322 C180,318 190,304 192,290 Z', c, 6));
  return queue + nageoires
    + forme(RAIE, c, [[172, 80, 6], [228, 80, 6], [200, 74, 4], [130, 114, 5.5], [270, 114, 5.5], [100, 140, 4.5], [300, 140, 4.5], [64, 166, 4], [150, 100, 3.5], [250, 100, 3.5]].map(([x, y, r]) => rond(x, y, r, sp)).join('')
      + lustre('M150,82 C170,70 190,66 206,66', 8, .4))
    + forme(DESSOUS, b, tache('M60,190 C110,214 160,250 190,284 H210 C240,250 290,214 340,190 V300 H60 Z', bF, { opacity: .6 })
      + ligne('M124,206 q6,-8 4,-18 M138,214 q6,-8 4,-18 M152,222 q6,-8 4,-18 M276,206 q-6,-8 -4,-18 M262,214 q-6,-8 -4,-18 M248,222 q-6,-8 -4,-18', 3, '#B9C6D8'))
    // le bout de l'aile droite qui se recourbe vers le haut (on en voit le dessus, tacheté)
    + forme('M388,166 C368,150 340,146 318,152 C330,170 340,190 352,204 C366,196 380,182 388,166 Z', c, rond(350, 170, 5, sp) + rond(368, 166, 3.5, sp))
    + yeux(200, 148, 30, 11) + joues(200, 172, 50, 13, 8) + bouche(200, 172, 'grand', 1.15)
    + ligne('M150,124 q14,-8 28,-2 M222,122 q14,-6 28,2', 4.5)
    + ligne('M6,214 q14,14 34,10 M24,234 q14,8 28,4 M394,214 q-8,10 -22,12', 4.5)
    + eclat(64, 82, 8, '#fff', 3) + eclat(338, 82, 7, '#fff', 3) + bulle(96, 300, 8) + bulle(76, 324, 5); });

// ───────────────────────── LE POISSON VOLANT ─────────────────────────
// De profil, il jaillit de la vague et plane : bleu vif sur le dos, le ventre argenté, deux immenses nageoires ouvertes comme des
// ailes (et deux plus petites derrière), la queue fourchue au long lobe du bas qui frôle encore l'eau ; les yeux plissés de
// bonheur, la bouche grande ouverte : « youpi ! ».
ami('poisson-volant', () => { const c = '#2F74D0', f = '#1F55A6', cl = '#5C9BEA', ar = '#E6EDF6', arF = '#B9C6D8', ai = '#BFE7FB', aiF = '#6FB8E6', eau = '#7FD0F5', eauF = '#4FA8DE', eauC = '#D4F1FF';
  const aile = (d, rayons, k = ai) => forme(d, k, ligne(rayons, 3, aiF) + lustre(rayons.split(' M')[0], 5, .5));
  const CORPS = 'M90,214 C114,180 176,162 246,164 C302,166 338,186 350,212 C338,238 302,256 246,258 C176,260 114,248 90,214 Z';
  const ventre = 'M80,214 C130,226 200,230 344,210 V260 H80 Z';
  const poisson = aile('M236,192 C214,150 196,104 160,64 C146,78 140,92 140,106 C126,102 112,108 104,120 C140,138 180,166 220,204 Z', 'M232,194 L160,70 M226,196 L144,104 M222,200 L112,124 M228,196 L152,86 M224,198 L126,114', '#9AD2F2')
    + path('M106,214 C86,196 66,174 46,156 C50,180 58,198 70,212 C54,232 34,254 14,276 C48,266 80,246 106,220 Z', c) + ligne('M96,210 L56,170 M96,218 L32,266', 3, f)
    + forme(CORPS, c, tache(ventre, ar) + ligne('M84,216 C140,228 220,228 344,212', 4, arF) + ligne('M110,196 C160,182 220,178 284,184', 7, f) + lustre('M150,188 C190,180 230,178 264,180', 6, .45)
      + [[150, 236], [180, 240], [210, 240], [240, 238], [166, 226], [196, 230], [226, 230]].map(([x, y]) => ligne(`M${x - 6},${y - 3} q6,6 12,0`, 2.6, arF)).join(''))
    + aile('M170,228 C150,250 120,266 92,272 C104,254 124,238 156,222 Z', 'M164,228 L104,264 M160,226 L120,252')
    + aile('M262,200 C232,170 208,124 190,70 C206,64 220,70 228,84 C238,70 256,68 270,80 C262,104 262,130 272,156 C276,172 274,188 268,202 Z', 'M264,198 L196,78 M266,196 L224,88 M268,192 L258,86 M268,196 L210,82 M268,194 L242,84')
    + oeilJoie(306, 196, 13, 6) + ligne('M290,176 q14,-8 30,-2', 4.5) + joue(306, 220)
    + path('M346,214 C342,236 318,246 302,234 C318,232 332,226 346,214 Z', '#8F2437', 4.5) + ovale(324, 236, 7, 3.4, '#F77E93');
  return forme(vagues(10, 260, 338, 380, 4), eau, tache('M0,362 Q140,374 280,362 V400 H0 Z', eauF) + ligne('M60,356 q14,-6 28,0 M170,360 q14,-6 28,0', 4, eauC))
    + path('M40,322 C30,304 40,290 54,296 C58,282 76,280 82,294 C92,288 104,296 100,310 Z', eauC, 5)
    + tourne(poisson, -24, 200, 230)
    + goutte(110, 312, 6, -20) + goutte(132, 296, 5, 10) + goutte(22, 290, 5, -30)
    + eclat(330, 60, 8, '#fff', 3) + eclat(360, 160, 6, '#fff', 3) + eclat(300, 330, 6, '#fff', 3); });

// ───────────────────────── L'ESPADON ─────────────────────────
// Il bondit hors de l'eau, le corps courbé : bleu acier sur le dos, argenté dessous, sa longue épée (le bout bien arrondi :
// il ne pique personne), la grande nageoire en croissant sur le dos, la queue en croissant de lune ; l'œil rieur et un
// petit sourire tranquille. Des éclaboussures sous lui.
ami('espadon', () => { const c = '#4A72A6', f = '#30527E', cl = '#7FA2CF', ar = '#E3EAF3', arF = '#B4C2D6', eau = '#7FD0F5', eauF = '#4FA8DE', eauC = '#D4F1FF';
  const segs = [[[262, 150], [222, 166], [176, 196], [168, 238]], [[168, 238], [160, 278], [172, 300], [196, 320]]];
  const larg = t => t < .16 ? 56 + 48 * Math.sin(t / .16 * Math.PI / 2) : 104 - 82 * Math.pow((t - .16) / .84, .9);
  const corps = effile(segs, larg), q = surLaCourbe(segs, larg, 1), d0 = surLaCourbe(segs, larg, .02);
  const at = (t, dec) => { const p = surLaCourbe(segs, larg, t), r = (p.a + 90) * Math.PI / 180, h = larg(t) / 2 * dec; return [p.x + Math.cos(r) * h, p.y + Math.sin(r) * h, p.a]; };
  const [dx, dy] = at(.2, .9), [ax, ay] = at(.84, -1), [bx, by] = at(.84, 1), [px, py] = at(.22, -.5);
  // l'épée, dans le prolongement du museau
  const ang = d0.a + 180, ra = ang * Math.PI / 180;
  const epee = place(path('M-6,-11 C36,-9 78,-7 108,-5 C118,-4 118,5 108,6 C78,6 36,7 -6,9 Z', '#5A7FB0', 6) + ligne('M10,-2 C44,-2 78,-1 104,0', 3, cl), n(262 + Math.cos(ra) * 6), n(150 + Math.sin(ra) * 6), 1, n(ang));
  const dorsale = place(path('M-30,8 C-30,-28 -32,-66 -52,-100 C-12,-88 14,-48 24,6 Z', c) + ligne('M-14,0 C-16,-30 -22,-60 -38,-86 M4,0 C2,-24 -4,-46 -16,-66', 3.5, f) + lustre('M-30,-56 C-34,-70 -38,-80 -44,-90', 5, .4), n(dx), n(dy), 1.1, n(surLaCourbe(segs, larg, .2).a + 180));
  const queue = place(path('M-4,0 C10,-26 30,-50 58,-64 C52,-34 44,-12 30,0 C44,12 52,34 58,64 C30,50 10,26 -4,0 Z', c) + ligne('M8,-4 L48,-52 M8,4 L48,52', 3, f), n(q.x), n(q.y), 1, n(q.a));
  return forme(vagues(56, 330, 346, 384, 4), eau, tache('M40,368 Q200,382 350,368 V400 H40 Z', eauF) + ligne('M100,362 q14,-6 28,0 M240,364 q14,-6 28,0', 4, eauC))
    + path('M150,352 C136,336 146,318 164,324 C166,306 190,300 200,316 C214,306 236,316 232,334 C246,338 244,354 232,354 Z', eauC, 5)
    + dorsale + queue
    + place(path('M0,0 C4,-12 4,-24 0,-34 C14,-22 18,-10 14,4 Z', c, 5), n(ax), n(ay), 1, n(surLaCourbe(segs, larg, .84).a + 180))
    + place(path('M0,0 C4,12 4,24 0,34 C14,22 18,10 14,-4 Z', c, 5), n(bx), n(by), 1, n(surLaCourbe(segs, larg, .84).a + 180))
    + epee
    + forme(corps, c, tache(bande(segs, larg, -.08, -1.3), ar) + tache(bande(segs, larg, .62, 1.3, 0, 1), f) + meche(segs, larg, -.08, .06, .92, 4, arF) + meche(segs, larg, .3, .14, .7, 7, '#fff', { opacity: .3 })
      + travers(segs, larg, [.9], .9, 3.5, f) + [.42, .52, .62, .72].map(t => { const [x, y] = at(t, -.55); return rond(x, y, 3, arF); }).join(''))
    + place(path('M0,0 C18,-10 34,-24 44,-42 C26,-40 10,-28 -4,-12 Z', cl, 5) + ligne('M4,-8 L34,-32', 3, f), n(px), n(py), 1, n(surLaCourbe(segs, larg, .22).a))
    + oeil(242, 148, 13) + ligne('M224,124 q14,-10 32,-4', 4.5) + joue(248, 180) + ligne('M264,170 q-10,12 -26,8', 5)
    + goutte(126, 318, 7, -24) + goutte(262, 322, 6, 24) + goutte(108, 290, 5, -40) + goutte(282, 296, 5, 36)
    + eclat(86, 120, 8, '#fff', 3) + eclat(330, 220, 7, '#fff', 3); });

// ───────────────────────── LE REQUIN-MARTEAU ─────────────────────────
// Il arrive vers nous : la tête élargie en marteau avec un œil tout au bout de chaque côté, un sourire tout doux sans une dent,
// les joues roses, l'aileron dressé derrière la tête, le ventre blanc ; il salue d'une nageoire, la queue qui frétille.
ami('requin-marteau', () => { const c = '#8C9AB0', f = '#66758C', cl = '#B5C1D2', b = '#F6F8FB', bF = '#D9DFE8';
  const MARTEAU = 'M34,154 C34,124 66,110 108,118 C146,124 170,122 200,122 C230,122 254,124 292,118 C334,110 366,124 366,154 C366,182 338,194 302,186 C268,180 240,192 200,194 C160,192 132,180 98,186 C62,194 34,182 34,154 Z';
  const CORPS = 'M146,170 C130,228 134,300 166,342 C182,360 218,360 234,342 C266,300 270,228 254,170 Z';
  const nagG = forme('M154,252 C118,262 92,288 82,318 C114,318 146,300 166,276 Z', c, ligne('M150,262 C126,274 108,292 96,310', 3.5, f));
  const nagD = forme('M236,274 C282,270 322,250 348,222 C354,214 348,204 338,208 C306,222 268,226 236,226 Z', c, ligne('M258,256 C286,252 314,240 336,220', 3.5, f));
  return path('M222,336 C246,338 276,326 300,304 C300,330 292,348 280,358 C296,364 306,376 310,392 C284,390 254,378 228,358 Z', c) + ligne('M240,346 C262,344 280,334 292,318 M244,354 C264,362 282,370 296,382', 3.5, f)
    + path('M172,132 C180,86 200,48 238,28 C234,62 236,100 246,132 Z', c) + ligne('M196,110 C202,84 212,62 226,46', 3.5, f)
    + nagD + forme(CORPS, c, ovale(200, 290, 44, 64, b) + ligne('M152,222 q-6,12 -2,24 M162,218 q-6,12 -2,24 M248,222 q6,12 2,24 M238,218 q6,12 2,24', 3.5, f))
    + nagG + ligne('M362,214 q14,-2 20,-16 M364,240 q14,2 24,-8', 4.5)
    + forme(MARTEAU, c, tache('M20,170 C60,196 140,206 200,204 C260,206 340,196 380,170 V220 H20 Z', bF, { opacity: .9 }) + lustre('M70,130 C100,124 140,130 170,130', 8, .5) + lustre('M230,130 C260,130 300,124 330,130', 8, .5)
      + rond(126, 140, 3.5, f) + rond(274, 140, 3.5, f))
    + oeil(62, 152, 13) + oeil(338, 152, 13) + ligne('M44,126 q14,-10 30,-6 M326,120 q16,-4 30,6', 4.5)
    + joues(200, 168, 52, 13, 8) + path('M168,164 Q200,190 232,164 Q200,176 168,164 Z', '#8F2437', 4.5) + ovale(200, 177, 9, 3.6, '#F77E93')
    + eclat(70, 70, 8, '#fff', 3) + eclat(332, 70, 7, '#fff', 3) + eclat(90, 352, 6, '#fff', 3); });

// ───────────────────────── LE CACHALOT ─────────────────────────
// De profil, une énorme tête carrée gris-bleu (plus grande que tout le reste du corps), la petite mâchoire fine dessous avec
// ses petites dents rondes, un petit œil tout au fond de la tête, la peau plissée derrière ; il lève la queue et souffle un
// grand jet d'eau en avant.
ami('cachalot', () => { const c = '#6F86A8', f = '#506887', cl = '#9AAFCB', b = '#F2F5FA', bF = '#D5DDE8', eau = '#7FD0F5', eauC = '#D4F1FF';
  const TETE = 'M36,176 C36,130 54,112 92,110 L222,108 C252,108 268,126 270,160 L276,262 C276,290 254,302 222,302 L96,302 C58,302 36,284 36,252 Z';
  const CORPS = 'M232,116 C278,118 314,150 326,196 C334,226 336,252 344,270 C330,286 300,300 252,302 Z';
  const segQ = [[[320, 214], [340, 190], [348, 160], [344, 126]]], largQ = t => 60 - 34 * t;
  const queue = forme(effile(segQ, largQ), c, ligne('M328,180 q12,-4 18,-16', 3.5, f))
    + place(path('M0,6 C-24,-6 -54,-6 -72,8 C-60,-14 -34,-28 0,-20 C34,-28 60,-14 72,8 C54,-6 24,-6 0,6 Z', c) + ligne('M-6,-10 C-24,-16 -44,-12 -58,-2 M6,-10 C24,-16 44,-12 58,-2', 3, f), 344, 120, .92, -18);
  const jet = path('M64,112 C58,86 52,64 40,46 C30,32 36,18 50,24 C54,10 70,6 76,22 C84,8 102,10 100,28 C112,26 118,40 108,48 C94,62 84,84 80,110 Z', eauC, 5)
    + ligne('M70,100 C66,76 60,58 52,44 M76,100 C78,80 82,62 90,46', 3.5, eau) + goutte(28, 70, 6, -30) + goutte(112, 72, 6, 30) + goutte(20, 40, 4.5, -40) + goutte(122, 42, 4.5, 36);
  return jet + queue
    + forme(CORPS, c, tache('M240,256 C280,256 320,260 350,272 V320 H240 Z', cl) + ligne('M284,150 q10,20 4,40 M300,168 q10,20 4,40 M282,206 q8,16 2,32 M312,216 q6,14 0,30', 4, f))
    + forme(TETE, c, tache('M20,250 C80,262 200,262 290,250 V320 H20 Z', cl) + ligne('M60,128 C90,118 140,116 190,118', 10, '#fff', { opacity: .3 })
      + [[110, 150, 7, 5], [150, 140, 5, 3.5], [190, 158, 6, 4], [86, 200, 5, 3.5], [132, 190, 4, 3]].map(([x, y, rx, ry]) => ovale(x, y, rx, ry, cl)).join('')
      + ligne('M244,140 q10,24 4,48 M256,190 q8,18 2,36', 4, f) + rond(62, 118, 4.5, f))
    // la mâchoire fine, sous la tête, avec ses petites dents rondes
    + [92, 110, 128, 146, 164, 182].map(x => circ(x, 294, 5, '#fff', 3.5)).join('')
    + forme('M66,296 C100,292 170,292 222,296 C226,312 206,324 170,324 L98,324 C74,324 62,312 66,296 Z', b, ligne('M78,312 C120,318 170,318 214,308', 3, bF))
    + ligne('M44,262 C90,278 170,280 232,262', 5) + ligne('M232,262 q8,-2 12,-10', 4.5)
    + oeil(206, 228, 9) + ligne('M194,210 q10,-6 22,-2', 4) + joue(196, 250)
    + eclat(170, 60, 8, '#fff', 3) + eclat(300, 330, 6, '#fff', 3); });

// ───────────────────────── LE POISSON-GLOBE ─────────────────────────
// Gonflé comme un ballon tout rond (il a eu une petite peur !) : jaune sable à taches brunes, le ventre blanc, hérissé de petits
// piquants tout autour et partout sur la peau, de toutes petites nageoires qui battent, la bouche en « o » et les sourcils levés :
// il a l'air bien étonné.
ami('poisson-globe', () => { const c = '#F3D488', f = '#D2A24A', ta = '#B9853C', b = '#FFFCF2', bF = '#EADFC6', ai = '#FFE6A8', aiF = '#D9AE52';
  const cx = 200, cy = 206, R = 132;
  const pic = (a, r0, l, w, k) => { const ux = Math.cos(a), uy = Math.sin(a), x0 = cx + ux * r0, y0 = cy + uy * r0;
    return path(`M${n(x0 - uy * w)},${n(y0 + ux * w)} L${n(x0 + ux * l)},${n(y0 + uy * l)} L${n(x0 + uy * w)},${n(y0 - ux * w)} Z`, k, 4.5); };
  const tour = [...Array(34)].map((_, i) => pic(i * Math.PI * 2 / 34 + .05, R - 6, 26, 8, i % 2 ? c : f)).join('');
  // les petits piquants sur la peau : un petit « v » pointé vers l'extérieur
  const dedans = []; for (let r = 0; r < 9; r++) for (let k = 0; k < 10; k++) { const x = 72 + k * 28 + (r % 2) * 14, y = 90 + r * 28, dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
    if (d < R - 18 && !(Math.abs(dx) < 92 && dy > -78 && dy < 64)) dedans.push([x, y, Math.atan2(dy, dx)]); }
  const vs = dedans.map(([x, y, a]) => { const ux = Math.cos(a), uy = Math.sin(a); return `M${n(x - uy * 5 - ux * 3)},${n(y + ux * 5 - uy * 3)} L${n(x + ux * 5)},${n(y + uy * 5)} L${n(x + uy * 5 - ux * 3)},${n(y - ux * 5 - uy * 3)}`; }).join(' ');
  const nag = forme('M330,206 C352,180 376,176 388,186 C380,200 380,214 388,228 C376,238 352,234 330,212 Z', ai, ligne('M336,206 L380,190 M338,208 L382,208 M336,210 L380,226', 3, aiF));
  return path('M346,176 C366,150 392,148 398,162 C390,180 392,196 400,212 C394,228 366,230 346,206 Z', c) + ligne('M352,180 L388,164 M354,190 L392,186 M352,200 L390,210', 3, f)
    + tour
    + forme(dEll(cx, cy, R, R), c, tache('M60,230 C110,260 290,260 340,230 V360 H60 Z', b) + ligne('M70,236 C120,262 280,262 330,236', 4, bF)
      + [[108, 120, 13], [150, 92, 9], [258, 96, 12], [300, 134, 10], [94, 178, 8], [312, 186, 9], [210, 82, 7]].map(([x, y, r]) => ovale(x, y, r, r * .8, ta)).join('')
      + ligne(vs, 3.5, f) + lustre('M104,110 C124,86 152,74 180,72', 12, .5))
    + tourne(nag, -16, 330, 210) + tourne(miroir(nag), 20, 70, 210)
    + circ(162, 178, 22, '#fff', 6) + circ(238, 178, 22, '#fff', 6) + oeil(164, 182, 12.5) + oeil(240, 182, 12.5)
    + ligne('M136,138 q24,-18 48,-6 M216,132 q24,-12 48,6', 6)
    + joues(200, 226, 64, 13, 8)
    + ell(200, 238, 17, 20, '#F6A4A0', 6) + ell(200, 240, 8, 10, '#8F2437', 0)
    + ligne('M150,26 l8,20 M200,14 v22 M250,26 l-8,20', 5)
    + eclat(46, 80, 8, '#fff', 3) + eclat(360, 300, 7, '#fff', 3); });

// ───────────────────────── LE POISSON-LANTERNE ─────────────────────────
// Le poisson des grands fonds, en tout gentil : tout rond, bleu nuit semé de petits points lumineux, de grands yeux brillants
// posés sur deux ronds clairs, un immense sourire, et devant lui sa petite lumière jaune qui pend au bout d'une tige
// et rayonne dans le noir (avec son halo) ; de petites nageoires qui frétillent.
ami('poisson-lanterne', () => { const c = '#2C3F7E', f = '#1C2A5C', cl = '#4E67AE', lu = '#7FE3F0', j = '#FFE45C', jF = '#F2B92E';
  const CORPS = 'M86,214 C86,138 146,92 222,92 C298,92 346,146 346,214 C346,288 292,334 216,334 C140,334 86,290 86,214 Z';
  const queue = path('M332,196 C352,168 380,156 396,162 C388,186 388,214 396,240 C380,248 352,236 332,224 Z', cl) + ligne('M340,204 L386,174 M342,212 L390,210 M340,218 L386,236', 3, c);
  const dorsale = path('M226,96 C232,72 250,58 272,56 C268,74 270,90 280,104 Z', cl) + path('M262,104 C276,86 296,80 312,86 C302,98 300,112 304,124 Z', cl);
  const pect = forme('M262,250 C286,240 312,246 322,264 C306,272 282,274 262,262 Z', cl, ligne('M268,254 L312,258 M268,258 L304,268', 3, c));
  return queue + dorsale
    + forme(CORPS, c, tache('M70,250 C120,300 260,320 360,250 V360 H70 Z', cl)
      + [[262, 130], [300, 162], [318, 204], [286, 300], [244, 316], [196, 124], [296, 238], [150, 112]].map(([x, y], i) => rond(x, y, i % 2 ? 3.5 : 4.5, lu)).join('')
      + lustre('M120,140 C138,112 168,98 200,96', 12, .3))
    + pect
    // la grande bouche qui sourit (la mâchoire du bas un peu en avant), deux petites dents toutes rondes
    + path('M96,226 C116,276 186,292 246,256 C220,262 150,262 96,226 Z', '#8F2437', 5) + ovale(176, 268, 22, 8, '#F77E93')
    + path('M138,248 q6,10 12,0 Z', '#fff', 3) + path('M196,254 q6,10 12,0 Z', '#fff', 3)
    + circ(144, 176, 27, '#F2F6FF', 6) + circ(218, 170, 27, '#F2F6FF', 6) + oeil(148, 180, 15) + oeil(222, 174, 15)
    + joues(186, 220, 64, 13, 8, '#F48FA0')
    // la tige qui sort du front et sa lumière, avec son halo
    + baton('M188,100 C182,56 150,30 112,32 C82,34 64,56 66,86', 5, '#3E559C', 4)
    + circ(66, 106, 44, j, 0, { opacity: .22 }) + circ(66, 106, 31, j, 0, { opacity: .35 })
    + circ(66, 104, 19, j, 6) + rond(60, 98, 6, '#fff', { opacity: .9 }) + ligne('M66,85 v-4', 4)
    + [[0, -48], [40, -28], [44, 18], [-40, -28], [-46, 16]].map(([u, v]) => ligne(`M${66 + u * .62},${106 + v * .62} L${66 + u * .82},${106 + v * .82}`, 4, jF)).join('')
    + eclat(330, 60, 8, '#fff', 3) + eclat(40, 300, 7, '#fff', 3) + bulle(118, 330, 8) + bulle(98, 356, 5); });

// ───────────────────────── LE LAMANTIN ─────────────────────────
// Gros et tout rond, gris, de face : un bon gros museau moustachu en deux bosses, de petits yeux fermés de plaisir, deux petites
// nageoires aux ongles ronds qui tiennent une longue algue verte qu'il grignote ; la queue en grosse palette ronde dépasse derrière.
ami('lamantin', () => { const c = '#9CA6B6', f = '#727D90', cl = '#C6CDD9', mu = '#B4BCCB', muF = '#8A94A6', ve = '#5DBB63', veF = '#3E9148', veC = '#9EE08A', ongle = '#F1EDE4';
  const CORPS = 'M200,62 C278,62 320,126 320,206 C320,286 292,338 238,354 L162,354 C108,338 80,286 80,206 C80,126 122,62 200,62 Z';
  const feuille = (b, p, l) => { const a = amande(b, p, l); return forme(a.d, ve, ligne(`M${P(a.Q(.08, 0))} L${P(a.Q(.82, 0))}`, 3, veF), 5); };
  const nag = forme('M104,214 C84,238 92,276 128,280 C154,282 176,270 182,256 C168,246 146,238 126,214 Z', c, ligne('M112,250 q14,6 30,4', 3.5, f))
    + [[150, 274], [164, 268], [176, 258]].map(([x, y]) => ell(x, y, 5, 4, ongle, 3)).join('');
  return tourne(forme(dEll(276, 352, 88, 34), c, ligne('M206,350 Q276,330 352,346', 4, f) + lustre('M222,340 C250,330 290,328 318,332', 7, .35)), -16, 276, 352)
    + forme(CORPS, c, ovale(200, 282, 86, 78, cl) + ligne('M150,236 q50,14 100,0 M160,252 q40,10 80,0', 4, muF)
      + [[112, 150, 5], [290, 160, 5.5], [272, 116, 4], [124, 196, 4], [300, 220, 4]].map(([x, y, r]) => rond(x, y, r, cl)).join('')
      + ligne('M270,300 q14,-8 22,-22 M108,300 q-10,-8 -16,-22', 3.5, f) + lustre('M118,118 C136,88 166,72 198,70', 12, .35))
    // le gros museau en deux bosses, ses points de moustache, ses narines
    + forme('M128,184 C126,150 160,138 200,140 C240,138 274,150 272,184 C272,214 246,226 218,218 Q200,212 182,218 C154,226 128,214 128,184 Z', mu,
      [[150, 186], [164, 194], [178, 188], [158, 206], [174, 208], [250, 186], [236, 194], [222, 188], [242, 206], [226, 208], [190, 200], [210, 200]].map(([x, y]) => rond(x, y, 3, muF)).join('')
      + lustre('M146,158 C160,148 180,144 196,144', 6, .45))
    + ligne('M184,156 q-6,6 -4,12 M216,156 q6,6 4,12', 4.5)
    + ligne('M136,190 l-36,-8 M134,200 l-38,2 M138,210 l-32,12 M264,190 l36,-8 M266,200 l38,2 M262,210 l32,12', 3)
    + oeilJoie(158, 120, 11, 6) + oeilJoie(242, 120, 11, 6) + joues(200, 150, 72, 12, 7.5)
    // l'algue : il en tient une longue tige, et en grignote le bout
    + baton('M212,348 C200,320 206,290 198,262 C192,244 196,232 200,222', 10, ve, 5)
    + feuille([204, 300], [250, 318], 18) + feuille([200, 276], [154, 296], 16) + feuille([196, 252], [236, 262], 14)
    + path('M184,216 C186,234 214,234 216,216 Q200,224 184,216 Z', '#8F2437', 4.5)
    + feuille([196, 226], [158, 246], 12) + feuille([206, 226], [238, 240], 11)
    + nag + miroir(nag)
    + eclat(64, 92, 8, '#fff', 3) + eclat(352, 290, 7, '#fff', 3) + bulle(330, 50, 8) + bulle(352, 32, 5); });

module.exports = L;

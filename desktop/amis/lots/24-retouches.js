// CINQ AMIS REPRIS (lot 24) : le fennec, la chèvre, la cigale, le quokka et le perroquet, entièrement redessinés
// (leurs anciennes versions, jugées trop faibles, étaient dans les lots 04, 19, 14, 21 et 20).
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, tuyau, oeil, joue } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// (reprises du lot 22 : le trait bordé, l'étincelle, les formes qui suivent une courbe, la queue en panache, la feuille, la touffe)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
const P = ([x, y]) => `${n(x)},${n(y)}`;
const bez = ([a, b, c, d], t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
function leLong(segs, larg, k = 24) {
  const pts = []; segs.forEach((sg, i) => { for (let j = i ? 1 : 0; j <= k; j++) pts.push(bez(sg, j / k)); });
  const N = pts.length - 1, G = [], D = [];
  pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2;
    G.push([q[0] - dy / l * h, q[1] + dx / l * h]); D.push([q[0] + dy / l * h, q[1] - dx / l * h]); });
  return { pts, G, D, N };
}
function effile(segs, larg, rondDepart = false) {
  const { G, D, N } = leLong(segs, larg), rc = n(larg(1) / 2), r0 = n(larg(0) / 2);
  return 'M' + G.map(P).join(' L') + ` A${rc},${rc} 0 0 0 ${P(D[N])} L` + D.slice().reverse().map(P).join(' L') + (rondDepart ? ` A${r0},${r0} 0 0 0 ${P(G[0])}` : '') + ' Z';
}
function panache(segs, larg, pas = 22, gonfle = .62) {
  const { G, D } = leLong(segs, larg, 40);
  const reech = E => { const lg = [0]; for (let i = 1; i < E.length; i++) lg.push(lg[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]));
    const tot = lg[lg.length - 1], nb = Math.max(1, Math.round(tot / pas)), R = []; let j = 0;
    for (let k = 0; k <= nb; k++) { const v = tot * k / nb; while (j < E.length - 2 && lg[j + 1] < v) j++; const u = (v - lg[j]) / ((lg[j + 1] - lg[j]) || 1); R.push([E[j][0] + (E[j + 1][0] - E[j][0]) * u, E[j][1] + (E[j + 1][1] - E[j][1]) * u]); }
    return R; };
  const arcs = R => R.slice(1).map((q, i) => { const p = R[i], r = n(Math.hypot(q[0] - p[0], q[1] - p[1]) * gonfle); return ` A${r},${r} 0 0 0 ${P(q)}`; }).join('');
  const g2 = reech(G), d2 = reech(D.slice().reverse()), rc = n(larg(1) / 2);
  return 'M' + P(g2[0]) + arcs(g2) + ` A${rc},${rc} 0 0 0 ${P(d2[0])}` + arcs(d2) + ' Z';
}
function meche(segs, larg, dec, t0, t1, w = 4, c = T, x) {
  const { pts, N } = leLong(segs, larg); const L2 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2 * dec;
    L2.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); }
  return ligne('M' + L2.map(P).join(' L'), w, c, x);
}
function boutTouffu(segs, larg, t, nb = 3, prof = .55) {
  const { pts, N } = leLong(segs, larg), i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, [x, y] = pts[i], h = larg(t) * .58;
  const Q = (s, k = 0) => [x - uy * s + ux * k, y + ux * s + uy * k];
  let d = 'M' + P(Q(300)) + ' L' + P(Q(h));
  for (let k = 0; k < nb; k++) { const s0 = h - 2 * h * k / nb, s1 = h - 2 * h * (k + 1) / nb; d += ` Q${P(Q((s0 + s1) / 2, -(s0 - s1) * prof))} ${P(Q(s1))}`; }
  return d + ` L${P(Q(-300))} L${P(Q(-300, 400))} L${P(Q(300, 400))} Z`;
}
const moustaches = (x, y, l = 38, w = 3, c = T) => deux(() => ligne(`M${400 - x},${y - 6} l${-l},${-8} M${400 - x},${y + 1} l${-l - 2},0 M${400 - x},${y + 8} l${-l},${8}`, w, c));
function amande(b, p, l) { const dx = p[0] - b[0], dy = p[1] - b[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, vx = uy, vy = -ux;
  const Q = (s, t) => [b[0] + ux * L0 * s + vx * l * t, b[1] + uy * L0 * s + vy * l * t];
  return `M${P(b)} C${P(Q(.22, .66))} ${P(Q(.72, .6))} ${P(p)} C${P(Q(.72, -.6))} ${P(Q(.22, -.66))} ${P(b)} Z`; }
const feuille = (b, p, l, c = '#5DBB63', nerv = '#3E9148', w = 4.5) => path(amande(b, p, l), c, w) + ligne(`M${P(b)} L${P([b[0] + (p[0] - b[0]) * .8, b[1] + (p[1] - b[1]) * .8])}`, 2.6, nerv);
const touffe = (x, y, k = 1, c = '#5DBB63', cF = '#3E9148') => place(path('M-22,0 C-24,-14 -30,-26 -40,-34 C-24,-30 -14,-20 -10,-10 C-10,-26 -6,-40 2,-50 C4,-36 4,-22 2,-10 C8,-22 18,-32 32,-36 C22,-24 18,-12 20,0 Z', c, 4.5) + ligne('M-12,-4 C-12,-18 -6,-32 0,-42 M8,-4 C12,-16 18,-24 26,-30', 2.6, cF), x, y, k);
// de grands yeux qui brillent (un œil noir, un gros reflet, un petit, et un éclat en bas)
const grosOeil = (x, y, r) => rond(x, y, r, T) + rond(x + r * .3, y - r * .34, r * .4, '#fff') + rond(x - r * .38, y + r * .3, r * .18, '#fff') + rond(x + r * .42, y + r * .36, r * .1, '#fff', { opacity: .8 });

// ───────────────────────── LE FENNEC ─────────────────────────
// Le petit renard du désert, couleur sable, assis sur une petite dune où pousse un brin d'herbe sèche. D'IMMENSES oreilles,
// plus hautes que sa tête (rose pâle dedans, bordées d'un rose plus soutenu, avec des poils blancs) ; l'une se dresse, l'autre
// tourne sur le côté pour écouter. Un museau fin et pointu à truffe noire, de gros yeux brillants ; il penche la tête et tire
// un petit bout de langue, l'air coquin. Sa queue en panache, d'un seul tenant, sort de derrière lui et remonte en S, le bout noir en haut.
ami('fennec', () => { const c = '#F3D29B', f = '#CC9E62', cC = '#FBE6C0', cr = '#FFF8EA', crF = '#E9D6B4', rose = '#F9D0CA', roseF = '#E7A09A', noir = '#3A2E2A', noirC = '#5E4E48',
  du = '#E3A04C', duF = '#B97A2E', duC = '#F2C27A', herbe = '#CFAE62', herbeF = '#9C7C3A';
  // la petite dune, avec ses rides de sable
  const dune = forme('M22,392 C40,350 104,326 196,324 C292,322 360,348 380,392 Z', du, ligne('M66,362 Q116,344 172,346 M232,344 Q292,342 338,364 M116,380 q30,-10 60,-6 M248,378 q30,-6 54,2', 4, duF)
    + ligne('M58,354 Q130,330 200,330', 6, duC, { opacity: .9 }));
  // le brin d'herbe sèche : trois feuilles fines qui sortent de la dune, à droite, devant le départ de la queue
  const lame = (segs, l) => path(effile(segs, t => l * (1 - t) + 2.5), herbe, 4);
  const brin = lame([[[350, 372], [348, 346], [342, 328], [330, 310]]], 11) + lame([[[360, 372], [364, 348], [374, 330], [394, 316]]], 11) + lame([[[344, 374], [338, 362], [326, 356], [310, 356]]], 9)
    + ligne('M350,366 C348,346 344,334 336,320 M361,366 C364,350 370,338 384,326', 2.5, herbeF);
  // la queue en panache : elle part de derrière le corps, sort à droite et remonte en S, toute lisse, le dessous crème,
  // le bout noir en pointe tout en haut
  const segQ = [[[246, 332], [300, 366], [364, 352], [362, 300]], [[362, 300], [360, 258], [322, 246], [326, 206]], [[326, 206], [328, 182], [340, 162], [348, 142]]];
  const lisse = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  const largQ = t => 3 + (34 + 32 * lisse(0, .3, t)) * (1 - lisse(.55, 1, t));
  const QT = effile(segQ, largQ);
  const queue = path(QT, c) + decoupe(QT, meche(segQ, largQ, -.7, 0, .7, 18, cr) + meche(segQ, largQ, .3, .1, .62, 9, cC, { opacity: .8 })
      + tache(boutTouffu(segQ, largQ, .76, 2, .5), noir) + meche(segQ, largQ, -.1, .8, .95, 3, noirC)
      + meche(segQ, largQ, .55, .18, .28, 3.5, f) + meche(segQ, largQ, .5, .42, .52, 3.5, f) + meche(segQ, largQ, -.2, .3, .4, 3, crF))
    + path(QT, 'none');
  // le corps assis, le poitrail crème en jabot
  const CORPS = 'M156,236 C150,220 174,208 200,208 C226,208 250,220 244,236 C264,258 288,292 288,322 C288,352 258,368 200,368 C142,368 112,352 112,322 C112,292 136,258 156,236 Z';
  const corps = forme(CORPS, c, tache('M150,214 Q200,202 250,214 L244,330 Q200,346 156,330 Z', cr)
    + ligne('M192,258 q4,8 10,10 M206,276 q4,8 10,10 M186,292 q4,8 10,10', 3.5, crF));
  const cuisse = () => forme('M112,330 C108,292 140,272 168,290 C188,304 184,348 162,368 C132,372 114,358 112,330 Z', c, ligne('M130,296 q-10,10 -12,24', 4, cC) + ligne('M148,346 q6,8 4,16', 3, f));
  // les pattes avant, fines et écartées (le poitrail se voit entre elles), leurs petits pieds clairs
  const avant = () => forme('M148,246 C140,280 142,318 146,350 Q162,358 178,350 C176,318 178,284 184,256 Z', c, ligne('M156,262 q-4,22 -4,46', 4, cC))
    + ell(162, 354, 20, 11, cC, 6) + ligne('M155,349 v9 M168,349 v9', 3, f);
  // la patte avant droite se lève, toute coquine, et montre ses petits coussinets roses
  const leve = tuyau('M238,252 C250,284 262,300 270,284', 24, c) + ligne('M242,264 q8,18 18,24', 4, cC)
    + circ(270, 270, 17, cC, 6) + ovale(270, 274, 7, 5.5, '#F2A6A6') + rond(261, 263, 3.4, '#F2A6A6') + rond(270, 259, 3.4, '#F2A6A6') + rond(279, 263, 3.4, '#F2A6A6');
  // la tête : de larges joues en touffes, un museau fin
  const TETE = 'M200,94 C252,94 290,124 292,166 C292,176 290,184 286,192 Q306,198 318,214 Q300,213 290,215 Q292,223 292,230 Q276,225 262,229 C244,244 222,258 200,260 C178,258 156,244 138,229 Q124,225 108,230 Q108,223 110,215 Q100,213 82,214 Q94,198 114,192 C110,184 108,176 108,166 C110,124 148,94 200,94 Z';
  // l'oreille gauche, dressée ; la droite, qui tourne vers le côté (on voit moins son creux rose)
  const oreilleG = forme('M122,162 C84,124 52,62 44,8 Q42,-8 58,-2 C110,22 160,62 190,110 Z', c,
      tache('M132,146 C104,114 78,70 68,26 C112,46 148,80 172,114 Z', roseF) + tache('M138,140 C114,112 92,76 82,42 C116,60 144,88 164,116 Z', rose)
      + ligne('M140,136 l-14,-10 M148,128 l-10,-14 M156,122 l-4,-16 M134,144 l-16,-4', 3, '#fff') + ligne('M58,6 C96,24 138,58 168,96', 4, cC))
    + ligne('M126,150 C96,118 70,72 60,30', 3, f, { opacity: .7 });
  const oreilleD = forme('M278,164 C322,150 366,120 394,78 Q402,62 386,58 C334,60 258,80 212,114 Z', c,
      tache('M268,150 C306,138 342,116 370,82 C326,84 278,100 244,122 Z', roseF) + tache('M272,142 C302,132 330,114 352,90 C318,94 282,106 256,124 Z', rose)
      + ligne('M262,140 l14,-4 M254,134 l12,-8 M248,128 l8,-10', 3, '#fff') + ligne('M386,66 C338,70 270,90 228,116', 4, cC));
  const tete = oreilleG + oreilleD
    + forme(TETE, c, tache('M64,214 C100,184 150,176 178,190 C188,196 196,204 200,212 C204,204 212,196 222,190 C250,176 300,184 336,214 L336,270 L64,270 Z', cr)
      + rond(160, 172, 24, cr) + rond(240, 172, 24, cr)
      + tache('M186,96 Q200,92 214,96 L210,130 Q200,136 190,130 Z', f, { opacity: .55 }) + ligne('M126,150 q-6,14 -2,30 M274,150 q6,14 2,30', 4, cC))
    // les traits sombres du coin de l'œil vers le museau, la truffe, le petit bout de langue
    + ligne('M176,186 q8,10 14,22 M224,186 q-8,10 -14,22', 3.5, f, { opacity: .8 })
    + grosOeil(160, 168, 14) + grosOeil(240, 168, 14)
    + ligne('M142,144 q18,-8 36,-2', 5.5, f) + ligne('M222,134 q18,-16 38,-4', 5.5, f)
    + joues(200, 196, 64, 13, 8)
    + ovale(200, 222, 28, 22, cr) + ligne('M176,226 q-2,-8 2,-14 M224,226 q2,-8 -2,-14', 3, crF)
    + path('M188,204 Q200,198 212,204 Q210,216 200,219 Q190,216 188,204 Z', T, 4) + rond(205, 204, 3, '#fff', { opacity: .7 })
    + ligne('M200,218 v6', 3.5) + path('M206,228 q4,12 12,10 q6,-2 4,-12 Z', '#F77E93', 3.5) + ligne('M212,230 v5', 2, '#D9566E')
    + ligne('M186,226 q7,6 14,0 q8,6 16,-2', 4.5) + moustaches(222, 214, 34, 2.6, noirC);
  return dune + queue + brin + corps + cuisse() + miroir(cuisse())
    + avant() + leve
    + tourne(tete, -8, 200, 240)
    + eclat(388, 206, 7, '#fff', 3.5) + eclat(52, 182, 6, '#fff', 3); });

// ───────────────────────── LA CHÈVRE ─────────────────────────
// Une chèvre blanche à taches brun clair qui GRIMPE : les pattes arrière poussent sur un rocher bas, une patte avant se pose
// tout en haut d'un gros rocher, l'autre se plie ; le corps monte en diagonale. Une grosse tête ronde tournée vers nous, deux
// petites cornes lisses recourbées vers l'arrière, des oreilles tombantes sur les côtés, une barbichette, de grands yeux
// ronds rieurs, et une fleur qu'elle mâchonne au coin de la bouche. Un peu d'herbe pousse sur les rochers.
ami('chevre', () => { const b = '#FCFAF5', bF = '#DCD6DF', bO = '#C2BBC8', ta = '#DDAA6E', taF = '#B9844A', co = '#B7AA98', coF = '#8A7C6A', coC = '#D9CFC0',
  sab = '#4A4048', sabC = '#6E6470', rose = '#F6B8C0', roseF = '#E58FA0', mu = '#F8E4E2', ro = '#A7ABB8', roF = '#7D8191', roC = '#C9CCD6';
  // les rochers : un bas à gauche (les pattes arrière), un plus haut à droite (les pattes avant)
  const haut = forme('M188,392 C182,340 200,304 240,294 C276,286 326,282 356,296 C384,310 394,350 392,392 Z', ro,
    ligne('M232,306 Q290,290 346,302', 7, roC, { opacity: .9 }) + ligne('M300,322 l-16,28 l12,16 M354,330 l-10,24 M226,352 q14,-6 26,4', 4.5, roF));
  const bas = forme('M10,392 C8,370 26,352 70,348 C114,344 168,346 196,360 C214,368 222,380 222,392 Z', ro,
    ligne('M36,364 Q90,350 150,352', 7, roC, { opacity: .9 }) + ligne('M120,370 l-8,16 M174,366 l10,14 M60,380 q12,-6 24,0', 4.5, roF));
  const herbe = touffe(30, 362, .6) + touffe(370, 304, .62) + touffe(206, 366, .48);
  // un sabot fendu (x, y : le bas du sabot, a : penché)
  const sabot = (x, y, a = 0) => tourne(path(`M${x - 13},${y} L${x - 10},${y - 16} L${x + 10},${y - 16} L${x + 13},${y} Z`, sab, 5) + ligne(`M${x},${y - 14} v12`, 3, sabC), a, x, y);
  // les pattes : bien épaisses, avec leurs genoux ; celles de l'autre côté en gris clair (dans l'ombre)
  const jambe = (d, c, l = 24) => tuyau(d, l, c);
  const arriereLoin = jambe('M96,300 C82,318 70,330 64,346', bF, 22) + sabot(62, 356, 14);
  const avantLoin = jambe('M252,236 C280,232 304,236 312,250 C316,258 314,264 306,268', bF, 21) + sabot(296, 274, 50);
  const cuisse = tache('M66,262 C56,300 80,328 114,326 C142,324 156,302 152,278 C146,256 90,246 66,262 Z', b) + ligne('M66,262 C56,300 80,328 114,326 C134,324 148,312 152,296', 8)
    + ligne('M96,268 q30,-8 52,10', 4, bF) + ligne('M80,284 q-2,16 8,28', 4, bF);
  const arriere = jambe('M118,316 C114,330 102,336 106,346', b, 24) + ligne('M108,322 q-4,8 -4,14', 3, bF) + sabot(106, 356, -4);
  const avant = jambe('M262,250 C266,264 266,276 264,284', b, 25) + sabot(264, 296, 0);
  // le corps, qui monte en diagonale, avec sa grande tache brun clair sur le dos
  const CORPS = tourne(dEll(176, 250, 98, 56), -26, 176, 250);
  const corps = tourne(forme(dEll(176, 250, 98, 56), b, tache('M120,190 C160,184 200,190 222,204 C228,224 210,240 180,238 C150,236 128,226 116,208 Z', ta)
    + ell(96, 262, 22, 16, ta, 0) + ligne('M118,286 q24,10 50,8 M186,290 q24,4 44,-6', 4, bF) + ligne('M110,222 q24,-22 56,-22', 6, '#fff')), -26, 176, 250);
  const queue = path('M88,254 C74,250 64,238 66,222 C80,228 90,236 98,246 Z', b, 6) + path('M66,222 C74,224 80,228 84,232 C74,234 68,230 66,222 Z', ta, 0);
  // la tête, ronde et grosse, tournée vers nous ; le museau un peu de côté
  const corne = (x, segs) => { const d = effile(segs, t => 26 * (1 - t) + 7); return path(d, co, 6) + decoupe(d, meche(segs, t => 26 * (1 - t) + 7, -.4, .1, .9, 5, coC) + ligne('M0,0', 1)) + path(d, 'none', 6); };
  const cornes = corne(0, [[[256, 70], [244, 30], [212, 10], [178, 26]]]) + corne(0, [[[296, 66], [292, 24], [264, 2], [230, 10]]]);
  const oreilles = forme('M216,112 C188,110 160,122 146,146 C164,158 196,150 224,134 Z', b, tache('M210,120 C190,122 172,130 162,142 C180,146 200,140 216,130 Z', rose))
    + forme('M336,106 C364,104 390,116 400,140 C382,152 352,146 326,130 Z', b, tache('M338,114 C360,114 378,122 386,136 C368,140 350,136 334,126 Z', rose) + tache('M336,100 L404,100 L404,130 C380,124 356,118 336,116 Z', ta));
  const TETE = 'M276,52 C326,52 358,86 358,124 C358,146 350,160 340,174 C334,198 312,212 288,212 C266,212 250,202 244,190 C214,180 196,154 196,124 C196,86 228,52 276,52 Z';
  const tete = forme(TETE, b, tache('M196,60 C226,50 252,60 260,86 C264,110 252,132 230,140 C210,142 196,130 190,112 Z', ta)
      + ovale(292, 178, 40, 28, mu) + ligne('M226,80 q14,-14 34,-16', 6, '#fff', { opacity: .9 }))
    // la mèche entre les cornes
    + path('M252,66 C254,50 268,44 278,52 C284,40 302,42 304,56 C292,56 284,62 280,72 C272,62 262,62 252,66 Z', b, 5)
    + grosOeil(244, 122, 12.5) + grosOeil(306, 120, 12.5) + ligne('M228,98 q14,-10 30,-4 M292,96 q14,-8 28,0', 5)
    + joue(226, 150) + joue(330, 148)
    + ligne('M284,162 q-5,5 -2,11 M300,162 q5,5 2,11', 4.5, '#B86A7A') + ligne('M292,172 v9', 3.5)
    + ligne('M268,184 Q290,200 312,184', 5.5) + ligne('M266,180 q-4,4 -2,9', 3.5);
  // la barbichette, et la fleur mâchonnée au coin de la bouche
  const barbe = path('M272,204 C270,226 278,246 292,262 C300,244 306,224 304,204 Q288,210 272,204 Z', '#EFE8DC', 6) + ligne('M282,216 q2,14 8,30 M294,216 q2,12 2,26', 3, '#CFC4B2');
  const fleur = ligne('M310,188 C326,192 340,196 350,196', 8, T) + ligne('M310,188 C326,192 340,196 350,196', 3.5, '#5DBB63')
    + feuille([326, 192], [336, 214], 9) + [0, 72, 144, 216, 288].map(a => tourne(ell(362, 182, 8, 12, '#F27CA8', 4), a, 362, 196)).join('') + circ(362, 196, 7, '#FFD23F', 4);
  return haut + bas + herbe + arriereLoin + avantLoin + queue + corps + cuisse + arriere + avant
    + cornes + oreilles + tete + barbe + fleur
    + ell(38, 332, 6, 4.5, roC, 3.5) + ell(24, 314, 4.5, 3.5, roC, 3) + ligne('M50,322 q-6,-4 -8,-12', 3)
    + eclat(380, 240, 7, '#fff', 3) + eclat(150, 140, 6, '#fff', 3); });

// ───────────────────────── LA CIGALE ─────────────────────────
// Une cigale de face, posée sur une branche de pin (des bouquets d'aiguilles, une pomme de pin), devant un soleil tout rond.
// Une tête large, avec deux gros yeux ronds et brillants sur les côtés, un front à petites rainures ; le corps trapu brun-vert,
// le ventre à anneaux ; ses grandes ailes transparentes, à fines nervures, tombent en toit de chaque côté. Elle chante à
// tue-tête, la bouche grande ouverte, un bras levé, et les notes s'envolent.
ami('cigale', () => { const c = '#8C7A3A', cF = '#5E5024', cC = '#B9A75E', v = '#86AE3E', vF = '#5E8526', ve = '#E0C98E', veF = '#B79C5C',
  oe = '#3A2B2E', oeC = '#6A5558', aile = '#EAF6FF', nerv = '#8A6E3E', bois = '#8A5A34', boisF = '#62402A', boisC = '#B07A4A', pin = '#3FA05A', pinC = '#7FCB6E',
  cone = '#B0703A', coneF = '#7E4A22', coneC = '#D9975A', sol = '#FFE066', solF = '#F2B42E';
  // le soleil, tout rond, derrière elle
  const soleil = [0, 45, 90, 135, 180, 225, 270, 315].map(a => tourne(baton('M96,6 v-12', 9, solF, 4), a, 96, 58)).join('')
    + circ(96, 58, 36, sol) + ligne('M74,46 q8,-12 22,-14', 6, '#fff', { opacity: .7 });
  // des notes qui s'envolent
  const note = (x, y, k = 1, a = 0) => tourne(place(ell(0, 0, 11, 8, T, 0) + ligne('M9,-2 V-38 q12,4 16,16', 5), x, y, k), a, x, y);
  const notes = note(322, 70, 1, -10) + note(358, 40, .8, 8) + place(ell(0, 0, 9, 7, T, 0) + ell(28, -6, 9, 7, T, 0) + ligne('M7,-2 V-32 L35,-38 V-8', 5), 340, 112, .8);
  // la branche de pin, ses aiguilles, sa pomme de pin
  const aiguilles = (x, y, angles, l = 46) => angles.map(a => tourne(ligne(`M${x},${y} l${l},0`, 10, T) + ligne(`M${x},${y} l${l},0`, 4.5, pin), a, x, y)).join('');
  const branche = forme('M30,346 C110,334 290,334 372,344 L372,368 C290,360 110,362 30,372 Z', bois, ligne('M50,354 q30,-6 60,-4 M150,350 q40,-4 70,0 M262,348 q40,0 70,6', 4, boisF) + ligne('M40,344 Q200,330 366,340', 5, boisC, { opacity: .8 }));
  const touffesPin = aiguilles(40, 354, [-160, -140, -120, -100, 170, 190], 38) + aiguilles(362, 348, [-80, -60, -40, -20, 0, 16], 38);
  const pommePin = place(path('M0,-34 C22,-30 30,-6 26,14 C22,34 10,46 0,48 C-10,46 -22,34 -26,14 C-30,-6 -22,-30 0,-34 Z', cone, 6)
    + decoupe('M0,-34 C22,-30 30,-6 26,14 C22,34 10,46 0,48 C-10,46 -22,34 -26,14 C-30,-6 -22,-30 0,-34 Z',
      [-20, -6, 8, 22, 36].map(y => ligne(`M-30,${y} q15,10 30,0 q15,10 30,0`, 4, coneF)).join('') + ligne('M-10,-24 q-8,16 -8,34', 5, coneC, { opacity: .8 })) + path('M0,-34 C22,-30 30,-6 26,14 C22,34 10,46 0,48 C-10,46 -22,34 -26,14 C-30,-6 -22,-30 0,-34 Z', 'none', 6)
    + ligne('M0,48 v10', 7), 380, 316, .56, 200);
  // les grandes ailes en toit, transparentes, avec leurs nervures (et leurs petites cellules au bout)
  const AILE = 'M168,196 C122,206 84,250 70,302 C62,336 74,362 98,360 C128,356 150,318 164,276 C172,250 176,224 172,200 Z';
  const ailes = deux(() => path(AILE, aile, 7, { 'fill-opacity': .88 }) + decoupe(AILE, ligne('M166,204 C130,232 104,276 92,330', 4, nerv) + ligne('M168,210 C150,250 136,292 120,340', 3, nerv)
      + ligne('M92,330 q16,-6 28,10 M98,306 q14,-4 26,8 M106,282 q14,-2 28,10 M120,256 q12,2 22,12', 3, nerv) + ligne('M166,204 C150,214 140,226 132,240', 6, v, { opacity: .7 })
      + ligne('M120,236 C104,256 92,280 86,304', 5, '#fff', { opacity: .9 })) + path(AILE, 'none', 7));
  // les petites pattes qui serrent la branche
  const pattes = deux(() => ligne('M168,316 C150,322 144,334 148,346 M184,326 C176,334 174,342 178,350', 12, T) + ligne('M168,316 C150,322 144,334 148,346 M184,326 C176,334 174,342 178,350', 5, cF)
    + ell(148, 346, 9, 6, cF, 4) + ell(178, 350, 8, 5.5, cF, 4));
  // le corps : le thorax à motif vert, le ventre à anneaux
  const ventre = forme('M150,236 C148,290 168,336 200,342 C232,336 252,290 250,236 Z', c, ovale(200, 290, 34, 50, ve) + ligne('M164,262 h72 M166,284 h68 M170,306 h60 M178,326 h44', 4, veF) + ligne('M160,246 q-6,30 4,62', 5, cC, { opacity: .8 }));
  const thorax = forme('M140,232 C136,206 160,188 200,188 C240,188 264,206 260,232 C252,246 228,252 200,252 C172,252 148,246 140,232 Z', c,
    tache('M136,200 Q200,176 264,200 L264,212 Q200,192 136,212 Z', v) + tache('M136,226 Q200,210 264,226 L264,240 Q200,226 136,240 Z', cF, { opacity: .55 })
    + ligne('M150,236 q50,20 100,0', 4, cF, { opacity: .6 }) + ligne('M152,218 q6,-6 14,-8', 5, cC));
  // un bras levé (elle chante avec tout son cœur), l'autre posé sur le ventre
  const brasLeve = ligne('M254,224 C286,224 306,210 318,186', 14, T) + ligne('M254,224 C286,224 306,210 318,186', 6, cC) + circ(321, 180, 9, c, 5) + ligne('M316,170 l-3,-9 M325,170 l3,-9', 3.5);
  const brasVentre = ligne('M146,226 C130,246 136,270 166,272', 14, T) + ligne('M146,226 C130,246 136,270 166,272', 6, cC) + circ(170, 272, 9, c, 5);
  // la tête large, les gros yeux sur les côtés, le front à rainures
  const TETE = 'M200,70 C262,70 298,96 300,132 C302,168 262,198 200,198 C138,198 98,168 100,132 C102,96 138,70 200,70 Z';
  const oeilG = (x, y) => circ(x, y, 28, oe) + rond(x - 4, y + 6, 18, oeC, { opacity: .7 }) + rond(x + 8, y - 10, 11, '#fff') + rond(x - 10, y + 10, 5, '#fff') + rond(x + 14, y + 12, 3, '#fff', { opacity: .8 });
  const tete = ligne('M170,78 q-6,-14 -18,-20 M230,78 q6,-14 18,-20', 5)
    + forme(TETE, c, tache('M160,74 Q200,62 240,74 L232,116 Q200,124 168,116 Z', cC) + ligne('M172,84 h56 M170,96 h60 M172,108 h56', 4, cF, { opacity: .8 })
      + ovale(200, 164, 66, 34, clair(c, .35)) + ligne('M120,120 q-8,16 -2,34', 5, cC, { opacity: .8 }))
    + oeilG(110, 128) + miroir(oeilG(110, 128))
    + joues(200, 160, 56, 13, 8) + path('M176,154 h48 a24,28 0 0 1 -48,0 Z', '#8F2437', 5) + ovale(200, 174, 13, 7, '#F77E93');
  return soleil + notes + echelle(ailes, 1.1, 200, 350) + branche + touffesPin + pommePin + echelle(pattes + ventre + brasVentre + thorax + brasLeve + tete, 1.1, 200, 350)
    + eclat(46, 160, 7, '#fff', 3) + eclat(356, 230, 6, '#fff', 3); });

// ───────────────────────── LE QUOKKA ─────────────────────────
// Le petit marsupial d'Australie, tout rond et brun-gris : de petites oreilles rondes posées haut, des joues rebondies, un
// petit museau court à truffe noire, et surtout un ÉNORME SOURIRE, les yeux plissés de joie. Assis sur ses grandes pattes
// arrière (de longs pieds de sauteur), sa petite queue courte posée par terre, il tient une feuille entre ses petites mains.
ami('quokka', () => { const c = '#A48B72', f = '#76614D', cC = '#C4AC92', cr = '#EFE3D0', crF = '#D2BFA4', nz = '#2E2220', ore = '#7A604C', vt = '#5DBB63', vtF = '#3E9148';
  // assis de trois quarts, ramassé comme un petit kangourou : la grosse cuisse, le long pied à plat, la petite queue courte
  const queue = path('M300,330 C330,326 360,334 378,352 C368,366 336,366 304,356 Z', c, 7) + ligne('M320,338 q20,2 40,14', 3.5, f);
  const piedLoin = path('M182,352 C160,348 128,350 104,356 C92,360 92,370 104,372 C130,374 160,372 184,368 Z', fonce(c, .9), 7);
  const CORPS = 'M138,252 C136,208 182,186 230,190 C292,196 334,246 332,302 C330,348 296,368 244,368 C192,368 152,352 142,316 C136,294 138,272 138,252 Z';
  const corps = forme(CORPS, c, tache('M120,230 C150,216 186,226 196,262 C204,300 196,340 176,370 L120,370 Z', cr)
    + ligne('M150,300 q8,6 16,0 M158,328 q8,6 16,0', 3, crF) + ligne('M236,204 q40,8 68,40', 6, cC, { opacity: .8 })
    + ligne('M250,214 l4,8 M276,226 l2,8 M300,246 l0,8 M314,272 l-2,8', 3, f, { opacity: .45 }));
  const cuisse = forme('M206,312 C202,262 238,236 278,240 C318,244 338,282 330,320 C322,354 290,368 256,366 C222,362 208,340 206,312 Z', c,
    ligne('M232,262 q-16,16 -16,40', 5, cC, { opacity: .85 }) + ligne('M256,256 l3,8 M296,262 l-2,8 M312,290 l-6,4', 3, f, { opacity: .45 }));
  const pied = path('M276,350 C250,344 196,346 150,352 C128,356 120,366 128,374 C136,380 180,380 230,378 C262,376 284,370 276,350 Z', c, 7)
    + ligne('M140,358 q-6,6 -4,14 M152,356 q-5,8 -2,16 M164,356 q-4,8 -1,16', 3.5, f) + ligne('M170,354 q40,-6 84,-2', 3.5, cC);
  // les petites mains (de petits bras courts) qui tiennent la feuille contre la poitrine
  const feuilleT = feuille([170, 294], [194, 222], 34, vt, vtF, 5) + ligne('M174,276 l-14,-8 M179,260 l14,-8 M184,246 l-12,-8', 2.6, vtF) + ligne('M170,294 v12', 6, T) + ligne('M170,294 v10', 3, vtF);
  const mainLoin = tuyau('M196,262 C200,276 194,284 184,284', 15, fonce(c, .9)) + circ(180, 282, 9.5, fonce(c, .9), 5);
  const mainPres = tuyau('M146,252 C136,268 146,282 162,282', 16, c) + circ(166, 280, 10, c, 5) + ligne('M162,289 l-2,5 M169,290 l0,5', 3, f);
  // la tête, toute ronde, aux joues rebondies (des touffes de poils), tournée vers nous ; de petites oreilles rondes
  const TETE = 'M172,50 C232,50 266,90 266,136 C274,140 280,148 280,158 C274,158 270,160 270,164 C276,170 278,180 272,188 C268,188 264,190 262,194 C248,222 214,238 172,238 C130,238 96,222 82,194 C80,190 76,188 72,188 C66,180 68,170 74,164 C74,160 70,158 64,158 C64,148 72,140 80,136 C80,90 112,50 172,50 Z';
  const oreille = (x, y, a) => tourne(path(`M${x - 18},${y + 34} C${x - 24},${y + 12} ${x - 14},${y - 4} ${x},${y - 4} C${x + 14},${y - 4} ${x + 22},${y + 12} ${x + 16},${y + 32} Z`, c)
    + path(`M${x - 11},${y + 30} C${x - 14},${y + 16} ${x - 8},${y + 6} ${x},${y + 6} C${x + 8},${y + 6} ${x + 12},${y + 16} ${x + 9},${y + 30} Z`, ore, 0) + ligne(`M${x - 12},${y + 10} q4,-8 10,-10`, 3, cC), a, x, y + 34);
  const tete = oreille(108, 52, -22) + oreille(236, 50, 20)
    + forme(TETE, c, ovale(110, 188, 38, 28, cr) + ovale(234, 188, 38, 28, cr) + ovale(172, 222, 52, 26, cr)
      + ligne('M92,140 q-6,14 -2,28', 4, cC, { opacity: .9 }) + ligne('M136,88 l4,8 M154,80 l2,9 M190,80 l-2,9 M208,88 l-4,8 M172,76 v9', 3, f, { opacity: .45 }))
    + yeux(172, 136, 46, 12.5, 'joie') + ligne('M112,128 l-9,-4 M232,128 l9,-4', 4)
    + ovale(110, 170, 19, 11, '#F48FA0', { opacity: .85 }) + ovale(234, 170, 19, 11, '#F48FA0', { opacity: .85 })
    + path('M158,146 Q172,139 186,146 Q184,158 172,161 Q160,158 158,146 Z', nz, 4) + rond(176, 147, 2.6, '#fff', { opacity: .7 })
    + ligne('M172,161 v5', 3.5)
    + path('M120,164 Q172,196 224,164 Q216,208 172,214 Q128,208 120,164 Z', '#8F2437', 5)
    + decoupe('M120,164 Q172,196 224,164 Q216,208 172,214 Q128,208 120,164 Z', ovale(172, 214, 24, 12, '#F77E93'))
    + path('M120,164 Q172,196 224,164 Q216,208 172,214 Q128,208 120,164 Z', 'none', 5)
    + ligne('M112,156 q2,10 10,10 M232,156 q-2,10 -10,10', 4);
  const herbe = touffe(96, 378, .55) + touffe(372, 372, .45);
  return queue + piedLoin + corps + cuisse + pied + herbe
    + mainLoin + feuilleT + mainPres + tete
    + eclat(42, 100, 8, '#fff', 3.5) + eclat(312, 120, 6, '#fff', 3) + eclat(330, 200, 7, '#fff', 3); });

// ───────────────────────── LE PERROQUET ─────────────────────────
// Un ara rouge perché sur sa branche, de profil vers la droite : une TÊTE ronde bien à part (un cou), la joue blanche rayée de
// fines lignes, l'œil vif, un gros bec crochu (le dessus clair, le dessous noir) grand ouvert, car il parle (des traits de
// son en sortent). Son corps s'affine vers une très longue queue rouge et bleue ; l'aile repliée porte des bandes jaune, verte
// et bleue ; l'autre aile, levée, bien attachée à l'épaule, nous fait coucou. Ses pattes grises serrent la branche.
ami('perroquet', () => { const r = '#E8352E', rF = '#B8262A', rC = '#FF7A62', j = '#FFD23F', jF = '#E0A21C', v = '#3FAE5A', vF = '#2B8A44', bl = '#2F7FD9', blF = '#1F5BA8', blC = '#6FA8F0',
  bec = '#F4EDE0', becF = '#C9BFAE', nr = '#2E2A33', b = '#FDFBF7', gr = '#8A93A8', grF = '#6A7388', bois = '#8A5A2E', boisF = '#62402A', boisC = '#B07A4A';
  // la très longue queue : deux plumes rouges au bout bleu, deux plumes bleues sur les côtés
  const plume = (segs, l, c, bout, cF) => { const d = effile(segs, t => l * (1 - .75 * t)); return path(d, c, 7) + decoupe(d, (bout ? tache(boutTouffu(segs, t => l * (1 - .75 * t), .62, 1, .1), bout) : '') + meche(segs, t => l * (1 - .75 * t), 0, .05, .95, 3, cF)) + path(d, 'none', 7); };
  const queue = plume([[[176, 270], [156, 310], [126, 350], [96, 396]]], 30, bl, null, blF) + plume([[[188, 272], [182, 316], [170, 356], [160, 404]]], 30, bl, null, blF)
    + plume([[[180, 268], [166, 312], [146, 356], [124, 408]]], 36, r, bl, rF);
  // l'aile levée qui salue : elle part de l'épaule, derrière le cou ; le haut rouge, une bande jaune, puis les grandes plumes bleues en éventail
  const AILE_L = 'M-28,14 C-42,-36 -48,-96 -44,-138 C-42,-158 -28,-166 -20,-156 C-18,-174 -2,-178 2,-164 C8,-176 24,-174 24,-158 C32,-166 46,-158 42,-142 C50,-140 54,-128 46,-118 C44,-76 36,-28 28,14 Z';
  const aileLevee = place(forme(AILE_L, bl, tache('M-60,30 L60,30 L60,-58 Q0,-48 -60,-58 Z', r) + ligne('M-60,-62 Q0,-52 60,-62', 16, j) + ligne('M-60,-80 Q0,-70 60,-80', 14, v)
      + [[-12, -96], [0, -98], [12, -98]].map(([x, y], i) => ligne(`M${x * 1.6},${y} Q${x * 1.8},-130 ${x * 2.2 + (i - 1) * 4},-152`, 3.5, blF)).join('') + ligne('M-34,-96 Q-36,-120 -30,-140', 4, blC, { opacity: .8 })
      + [[-24, -10], [0, -14], [22, -10], [-12, -32], [12, -32]].map(([x, y]) => ligne(`M${x - 8},${y} q8,8 16,0`, 3, rF)).join('')) + path(AILE_L, 'none'), 194, 196, 1, -38);
  // la branche, ses feuilles
  const branche = forme('M14,284 C120,270 270,262 388,252 L390,274 C270,284 120,292 16,306 Z', bois, ligne('M40,292 q30,-6 60,-6 M150,282 q40,-4 70,-4 M270,272 q40,-4 70,-6', 4, boisF) + ligne('M20,284 Q200,262 384,254', 5, boisC, { opacity: .8 }))
    + feuille([350, 258], [386, 222], 18, '#5DBB63', '#3E9148') + feuille([330, 262], [354, 296], 16, '#5DBB63', '#3E9148') + feuille([40, 290], [8, 262], 16, '#5DBB63', '#3E9148');
  // le corps, qui s'affine vers la queue, et le cou bien marqué
  const CORPS = 'M216,148 C254,156 276,190 272,228 C268,264 242,286 206,292 C180,296 158,282 156,262 C152,222 172,172 216,148 Z';
  const corps = forme(CORPS, r, ligne('M240,180 q18,22 16,52', 6, rC, { opacity: .8 }) + ligne('M206,220 q8,8 16,0 M226,242 q8,8 16,0 M208,256 q8,8 16,0', 3.5, rF));
  // l'aile repliée : les épaules rouges, puis les bandes jaune, verte et bleue, et le bout des plumes bleues sur la queue
  const AILE_R = 'M222,170 C246,184 252,228 236,266 C224,292 198,316 168,332 C164,300 168,258 182,220 C192,194 204,176 222,170 Z';
  const aileRepliee = forme(AILE_R, bl, tache('M160,170 L260,170 L262,214 C236,210 204,214 176,226 Z', r)
      + ligne('M176,232 C204,218 232,214 262,218', 14, j) + ligne('M172,254 C200,240 230,236 258,240', 14, v)
      + ligne('M200,276 q-12,22 -26,40 M216,270 q-12,26 -32,48 M230,262 q-10,24 -26,42', 3.5, blF)
      + [[196, 194], [214, 188], [232, 190], [206, 208], [226, 206]].map(([x, y]) => ligne(`M${x - 7},${y} q7,7 14,0`, 3, rF)).join('')) + path(AILE_R, 'none');
  // les pattes grises qui serrent la branche (deux doigts devant, bien enroulés)
  const patte = (x, y) => tuyau(`M${x},${y - 16} L${x},${y - 2}`, 10, gr)
    + [-11, 3].map(dx => tuyau(`M${x + dx * .4},${y - 2} C${x + dx},${y + 2} ${x + dx * 1.2},${y + 10} ${x + dx * 1.1},${y + 18}`, 8, gr) + path(`M${x + dx * 1.1 - 4},${y + 20} l3,7 l5,-6 Z`, nr, 2.5)).join('')
    + ligne(`M${x - 8},${y - 8} h16`, 2.5, grF);
  // la tête ronde, la joue blanche à fines rayures, l'œil vif, le bec crochu ouvert
  const tete = circ(236, 104, 64, r) + ligne('M196,62 q22,-16 50,-12', 6, rC, { opacity: .8 })
    + forme('M232,88 C244,76 270,76 282,90 C290,104 288,124 278,134 C264,144 244,140 236,128 C228,116 226,98 232,88 Z', b,
      ligne('M240,112 q14,6 30,2 M242,124 q12,4 26,0 M244,100 q10,-4 20,-4', 3, '#E8A4A4'))
    + circ(256, 104, 13, '#FFF4C8', 3.5) + grosOeil(257, 104, 9.5)
    + ligne('M240,84 q14,-10 30,-6', 5)
    + joue(262, 132)
    // le bec : le dessus clair et crochu, le dessous noir, la langue
    + path('M282,120 C296,122 310,130 314,144 C304,154 288,152 280,142 Z', nr, 6) + ovale(296, 136, 7, 5, '#5A5260')
    + path('M276,84 C304,72 336,92 336,126 C336,144 328,156 318,160 C320,146 314,132 300,126 C292,122 284,122 278,124 Z', bec, 7)
    + ligne('M292,86 q20,6 30,28', 4, '#fff', { opacity: .9 }) + ligne('M284,104 q10,0 16,6', 3, becF)

  const son = ligne('M346,104 q10,14 0,28 M360,92 q18,24 0,50 M374,80 q26,34 0,74', 5);
  return queue + aileLevee + branche + corps + aileRepliee + patte(206, 272) + patte(236, 266) + tete + son
    + eclat(52, 200, 7, '#fff', 3) + eclat(330, 30, 8, '#fff', 3.5); });

module.exports = L;

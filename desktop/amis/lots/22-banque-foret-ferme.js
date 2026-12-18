// LES ANCIENS AMIS REDESSINÉS, LA FORÊT ET LA FERME (lot 22) : le renard, l'écureuil, la chouette, le faon, le cerf, le castor,
// le blaireau, l'ours, l'âne, la vache, le cochon, le canard (colvert) et l'abeille.
// (Ils existaient déjà sous la forme d'anciennes petites images de la banque : ce sont les mêmes amis, dans le style maison.)
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, CORPS_BETE, pm, nez, tuyau, oeil, joue } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// La bête assise de dessins.js, avec quelques libertés de plus (comme aux lots 06 et 19) : la tête peut pencher (penche),
// chaque bras se dessine à part (brasG, brasD), un objet se glisse devant le ventre (devant), le corps et la tête peuvent
// changer de forme (corps, tete), le ventre aussi (ventre).
const BRAS = 'M142,254 C118,268 116,304 132,316 C146,318 153,300 151,276 Z';
const patte = (c, bout, dedans = '') => forme(BRAS, c, (bout ? pave(100, 300, 70, 30, 0, bout) : '') + dedans);
function bete2(o) {
  const c = o.c, c2 = o.c2 || clair(c, .6), ty = o.ty ?? 138, trx = o.trx ?? 98, try_ = o.try ?? 84, ey = ty + (o.dy ?? 4), ec = o.ecart ?? 40;
  const tete = (o.oreilles || '') + forme(o.tete || dEll(200, ty, trx, try_), c, o.masque || '') + (o.sousVisage || '')
    + (o.sansVisage ? '' : yeux(200, ey, ec, o.r ?? 11, o.yeux) + joues(200, ey + (o.dj ?? 24), ec + (o.ej ?? 22), 13, 8, o.joue)) + (o.museau || '') + (o.surTete || '');
  return (o.fond || '') + (o.queue || '')
    + forme(o.corps || CORPS_BETE, c, (o.sansVentre ? '' : (o.ventre ?? ovale(200, 306, 42, 48, c2))) + (o.surCorps || ''))
    + (o.pieds ?? deux(() => ell(158, 358, 30, 17, o.pied || c)))
    + (o.devant || '')
    + (o.brasG ?? patte(o.bras || c)) + (o.brasD ?? miroir(patte(o.bras || c)))
    + (o.cou || '')
    + (o.penche ? tourne(tete, o.penche, 200, ty + try_ - 6) : tete)
    + (o.objet || '');
}
// un trait épais bordé de sombre, à bouts ronds (une tige, un manche, une antenne)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
const P = ([x, y]) => `${n(x)},${n(y)}`;
// Les formes allongées qui suivent une courbe (une queue touffue, un cou) : une suite de courbes de Bézier
// [[p0, p1, p2, p3], …], et la largeur larg(t) le long de la courbe (t de 0 au départ à 1 au bout).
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
// le contour d'une queue touffue : des bosses espacées régulièrement (tous les « pas » unités) sur chaque bord, qui restent
// rondes même à l'intérieur d'un virage serré (une queue qui s'enroule), et le bout arrondi
function panache(segs, larg, pas = 22, gonfle = .62) {
  const { G, D, N } = leLong(segs, larg, 40);
  const reech = E => { const lg = [0]; for (let i = 1; i < E.length; i++) lg.push(lg[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1]));
    const tot = lg[lg.length - 1], nb = Math.max(1, Math.round(tot / pas)), R = []; let j = 0;
    for (let k = 0; k <= nb; k++) { const v = tot * k / nb; while (j < E.length - 2 && lg[j + 1] < v) j++; const u = (v - lg[j]) / ((lg[j + 1] - lg[j]) || 1); R.push([E[j][0] + (E[j + 1][0] - E[j][0]) * u, E[j][1] + (E[j + 1][1] - E[j][1]) * u]); }
    return R; };
  const arcs = R => R.slice(1).map((q, i) => { const p = R[i], r = n(Math.hypot(q[0] - p[0], q[1] - p[1]) * gonfle); return ` A${r},${r} 0 0 0 ${P(q)}`; }).join('');
  const g2 = reech(G), d2 = reech(D.slice().reverse()), rc = n(larg(1) / 2);
  return 'M' + P(g2[0]) + arcs(g2) + ` A${rc},${rc} 0 0 0 ${P(d2[0])}` + arcs(d2) + ' Z';
}
// un trait qui suit la même courbe, décalé de « dec » (en part de la demi-largeur : -1 à 1), de t0 à t1 (les mèches d'une queue)
function meche(segs, larg, dec, t0, t1, w = 4, c = T) {
  const { pts, N } = leLong(segs, larg); const L2 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2 * dec;
    L2.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); }
  return ligne('M' + L2.map(P).join(' L'), w, c);
}
// tout ce qui est au-delà du point t d'une courbe (le bout blanc d'une queue, à découper dans sa forme) ; la limite fait des
// festons (nb), qui avancent vers le départ, pour que le bout soit touffu
function boutTouffu(segs, larg, t, nb = 3, prof = .55) {
  const { pts, N } = leLong(segs, larg), i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, [x, y] = pts[i], h = larg(t) * .58;
  const Q = (s, k = 0) => [x - uy * s + ux * k, y + ux * s + uy * k];
  let d = 'M' + P(Q(300)) + ' L' + P(Q(h));
  for (let k = 0; k < nb; k++) { const s0 = h - 2 * h * k / nb, s1 = h - 2 * h * (k + 1) / nb; d += ` Q${P(Q((s0 + s1) / 2, -(s0 - s1) * prof))} ${P(Q(s1))}`; }
  return d + ` L${P(Q(-300))} L${P(Q(-300, 400))} L${P(Q(300, 400))} Z`;
}
// des moustaches : trois poils de chaque côté du museau (x, y : le départ à droite ; l : leur longueur)
const moustaches = (x, y, l = 38, w = 3, c = T) => deux(() => ligne(`M${400 - x},${y - 6} l${-l},${-8} M${400 - x},${y + 1} l${-l - 2},0 M${400 - x},${y + 8} l${-l},${8}`, w, c));
// une feuille en amande, de la base b à la pointe p, large de l
function amande(b, p, l) { const dx = p[0] - b[0], dy = p[1] - b[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, vx = uy, vy = -ux;
  const Q = (s, t) => [b[0] + ux * L0 * s + vx * l * t, b[1] + uy * L0 * s + vy * l * t];
  return `M${P(b)} C${P(Q(.22, .66))} ${P(Q(.72, .6))} ${P(p)} C${P(Q(.72, -.6))} ${P(Q(.22, -.66))} ${P(b)} Z`; }
const feuille = (b, p, l, c = '#5DBB63', nerv = '#3E9148') => path(amande(b, p, l), c, 4.5) + ligne(`M${P(b)} L${P([b[0] + (p[0] - b[0]) * .8, b[1] + (p[1] - b[1]) * .8])}`, 2.6, nerv);
// une touffe d'herbe (x : le milieu, y : le sol)
const touffe = (x, y, k = 1, c = '#5DBB63', cF = '#3E9148') => place(path('M-22,0 C-24,-14 -30,-26 -40,-34 C-24,-30 -14,-20 -10,-10 C-10,-26 -6,-40 2,-50 C4,-36 4,-22 2,-10 C8,-22 18,-32 32,-36 C22,-24 18,-12 20,0 Z', c, 4.5) + ligne('M-12,-4 C-12,-18 -6,-32 0,-42 M8,-4 C12,-16 18,-24 26,-30', 2.6, cF), x, y, k);
// une noisette (x, y : son milieu ; a : penchée de a degrés)
const noisette = (x, y, k = 1, a = 0) => tourne(place(path('M0,-24 C12,-22 22,-8 22,6 C22,18 12,24 0,24 C-12,24 -22,18 -22,6 C-22,-8 -12,-22 0,-24 Z', '#B8763A', 5)
  + tache('M-21,4 C-14,10 14,10 21,4 C22,14 14,23 0,23 C-14,23 -22,14 -21,4 Z', '#E9C08A') + ligne('M-21,5 C-14,11 14,11 21,5', 3.5, '#8A5226')
  + ligne('M-12,-12 q-4,8 -4,16', 4, '#fff', { opacity: .6 }) + ligne('M4,-18 q8,6 10,16', 2.6, '#8A5226', { opacity: .6 }) + path('M-3,-23 q3,-8 6,0 Z', '#8A5226', 3), x, y, k), a, x, y);

// ───────────────────────── LE RENARD ─────────────────────────
// Un renard adulte, roux vif, assis bien droit de face, l'air malin : il nous fait un clin d'œil avec un sourire en coin,
// un sourcil levé. Le poitrail, les joues et le bout de la queue blancs, de grandes oreilles pointues à bout noir, des
// « chaussettes » noires ; sa grosse queue en panache est enroulée devant ses pattes.
ami('renard', () => { const c = '#E5612A', f = '#B4461A', cC = '#F5894C', b = '#FFF8EE', bF = '#E6D8C6', noir = '#3A2A2A', noirC = '#5E4A4A';
  // la queue : elle sort de sous la cuisse droite et vient s'enrouler devant les pattes, le bout blanc relevé à gauche
  const segQ = [[[262, 342], [236, 374], [186, 386], [146, 378]], [[146, 378], [100, 370], [74, 340], [92, 296]]];
  const largQ = t => 34 + 30 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2);
  const QT = panache(segQ, largQ, 30, .6);
  const bout = tache(boutTouffu(segQ, largQ, .76, 3, .6), b);
  const queue = path(QT, c) + decoupe(QT, tache(effile(segQ, t => largQ(t) * .45), cC, { opacity: .55 }) + bout + meche(segQ, largQ, -.5, .05, .62, 3.5, f) + meche(segQ, largQ, .46, .1, .6, 3.5, f)
    + meche(segQ, largQ, -.1, .88, .98, 3.5, bF) + meche(segQ, largQ, .3, .86, .96, 3.5, bF)) + path(QT, 'none');
  // le corps : étroit au poitrail, large aux cuisses ; le poitrail blanc en jabot
  const CORPS = 'M150,236 C148,210 172,196 200,196 C228,196 252,210 250,236 C268,256 296,290 296,324 C296,354 266,372 200,372 C134,372 104,354 104,324 C104,290 132,256 150,236 Z';
  const corps = forme(CORPS, c, tache('M146,196 Q200,184 254,196 L250,276 L234,268 L222,296 L210,282 L200,304 L190,282 L178,296 L166,268 L150,276 Z', b)
    + ligne('M190,250 l5,7 l5,-7 l5,7 l5,-7 M186,272 l5,7 l5,-7 M206,272 l5,7 l5,-7', 3, bF));
  const cuisse = () => forme('M106,326 C104,288 138,270 166,286 C186,300 182,346 160,366 C130,370 108,354 106,326 Z', c, ligne('M126,294 q-10,10 -12,24', 4, cC, { opacity: .8 }));
  // les pattes avant, droites, en chaussettes noires
  const avant = () => forme('M150,238 C144,274 144,318 146,348 Q164,358 182,348 C182,318 184,282 188,246 Z', c, tache('M140,300 Q168,290 200,302 L200,370 L140,370 Z', noir) + ligne('M156,310 q4,16 2,30', 3, noirC)
      + ligne('M158,252 q-4,20 -4,40', 4, cC, { opacity: .8 }))
    + ell(164, 352, 21, 12, noir, 6) + ligne('M156,346 v10 M170,346 v10', 3, noirC);
  // la tête : de grosses joues blanches en touffes, de grandes oreilles à bout noir
  const TETE = 'M200,54 C254,54 294,86 296,132 C296,144 294,154 290,162 Q314,168 328,184 Q308,186 294,188 Q300,196 302,204 Q282,200 268,204 C250,220 228,228 200,228 C172,228 150,220 132,204 Q118,200 98,204 Q100,196 106,188 Q92,186 72,184 Q86,168 110,162 C106,154 104,144 104,132 C106,86 146,54 200,54 Z';
  const oreille = () => forme('M118,106 C104,70 106,30 120,-4 C150,12 172,42 184,74 Z', c, tache('M96,-20 L160,-20 L154,30 L104,42 Z', noir)
    + tache('M126,90 C118,68 120,44 128,26 C144,42 158,62 166,82 Z', b) + ligne('M134,80 l-4,-14 M144,82 l0,-14 M154,84 l4,-12', 3, bF));
  const tete = deux(oreille)
    + forme(TETE, c, tache('M66,196 C104,160 152,154 180,172 C190,180 196,190 200,196 C204,190 210,180 220,172 C248,154 296,160 334,196 L334,250 L66,250 Z', b)
      + tache('M184,56 Q200,52 216,56 L210,106 Q200,114 190,106 Z', f) + ligne('M120,130 q-6,14 -2,28 M280,130 q6,14 2,28', 4, cC, { opacity: .8 }))
    // le museau clair, la truffe, le sourire en coin
    + ovale(200, 186, 34, 24, b) + ligne('M168,192 q-4,-8 0,-16 M232,192 q4,-8 0,-16', 3, bF)
    + ovale(200, 170, 14, 10, T) + rond(205, 166.5, 3.6, '#fff', { opacity: .7 }) + ligne('M200,180 v6', 4)
    + ligne('M184,190 Q200,200 222,184', 5.5) + ligne('M219,180 q6,0 7,6', 4)
    // les yeux : l'un grand ouvert sous un sourcil levé, l'autre qui cligne
    + yeux(200, 134, 40, 11.5, 'clin') + ligne('M142,106 q16,-14 34,-6', 6, f) + ligne('M224,114 q16,-6 34,0', 6, f)
    + joues(200, 160, 64, 13, 8);
  // (la queue passe devant la cuisse gauche, mais sous la cuisse droite, qui cache son départ)
  return corps + cuisse() + queue + miroir(cuisse())
    + avant() + miroir(avant())
    + tourne(tete, -5, 200, 220)
    + eclat(320, 60, 9, '#fff', 3.5) + eclat(78, 100, 6, '#fff', 3); });

// ───────────────────────── L'ÉCUREUIL ─────────────────────────
// Un écureuil roux assis, le ventre crème, de petites oreilles à pinceaux ; sa grande queue en panache remonte dans son dos
// en S. Il serre contre lui une noisette, tout fier ; une autre est déjà à moitié cachée sous les feuilles, près de ses pieds.
ami('ecureuil', () => { const c = '#D2622A', f = '#A0421A', cC = '#EE8D52', cr = '#FCEBD0', crF = '#E2C39A', nz = '#4A2A22';
  // la queue en S, derrière lui
  const segQ = [[[236, 332], [326, 356], [376, 300], [346, 232]], [[346, 232], [318, 176], [282, 150], [298, 100]], [[298, 100], [310, 54], [362, 40], [378, 82]]];
  const largQ = t => 44 + 40 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2) - 18 * t;
  const QT = panache(segQ, largQ, 30, .6);
  const queue = path(QT, c) + decoupe(QT, tache(effile(segQ, t => largQ(t) * .42), cC, { opacity: .6 }) + meche(segQ, largQ, -.55, .08, .92, 3.5, f) + meche(segQ, largQ, .5, .1, .9, 3.5, f)
    + meche(segQ, largQ, 0, .2, .8, 3, f, { opacity: .5 })) + path(QT, 'none');
  // une oreille pointue, à long pinceau de poils
  const oreille = () => path('M118,40 C112,26 112,12 118,0 C122,10 126,12 128,4 C132,14 136,14 140,8 C146,22 146,36 140,46 Z', f, 4.5) + ligne('M126,30 q0,-10 2,-16', 2.6, cC)
    + forme('M124,92 C112,66 116,40 132,22 C152,34 166,58 168,84 Z', c, tache('M132,80 C126,62 128,46 136,36 C148,48 156,64 156,80 Z', '#F4A99A'));
  const bras = () => tuyau('M152,244 C128,262 136,290 172,288', 22, c) + circ(176, 284, 13, c, 6) + ligne('M170,276 q-4,6 0,12', 3, f);
  return bete2({ c, c2: cr, ty: 134, trx: 94, try: 80, ecart: 38, penche: 5,
    queue,
    ventre: ovale(200, 310, 46, 54, cr) + ligne('M184,300 q8,6 16,0 M200,322 q8,6 16,0 M182,340 q8,6 16,0', 3, crF),
    pieds: deux(() => ell(150, 360, 36, 14, c) + ligne('M120,356 v8 M131,358 v8', 3, f)),
    devant: noisette(200, 274, 1.25, -8),
    brasG: bras(), brasD: miroir(bras()),
    oreilles: deux(oreille),
    masque: tache('M102,164 C126,146 170,150 200,170 C230,150 274,146 298,164 L298,230 L102,230 Z', cr) + rond(162, 138, 18, cr) + rond(238, 138, 18, cr)
      + tache('M186,56 Q200,52 214,56 L208,96 Q200,102 192,96 Z', f) + ligne('M134,104 q-10,16 -8,34 M266,104 q10,16 8,34', 4, cC, { opacity: .8 }),
    museau: path('M190,158 Q200,152 210,158 Q206,168 200,170 Q194,168 190,158 Z', nz, 4) + rond(203, 158, 2.2, '#fff', { opacity: .7 }) + ligne('M200,170 v5', 3.5)
      + bouche(200, 176, 'chat', .9) + path('M193,182 h14 v10 q-7,3 -14,0 Z', '#fff', 3.5) + ligne('M200,182 v9', 2.5) + moustaches(226, 170, 30, 2.6),
    fond: noisette(100, 348, .95, -18),
    objet: feuille([140, 382], [70, 370], 24, '#E8902E', '#B8641E') + feuille([92, 386], [46, 356], 20, '#D9533A', '#A33A26')
      + eclat(66, 220, 7, '#fff', 3) + eclat(326, 352, 6, '#fff', 3) }); });

// ───────────────────────── LA CHOUETTE ─────────────────────────
// Perchée sur sa branche, la nuit (un petit croissant de lune tout près) : une tête ronde SANS aigrettes, un grand disque
// clair en forme de cœur, de très grands yeux ronds et brillants, le plumage gris-beige moucheté de blanc. Elle penche la
// tête et fait « hou, hou ».
ami('chouette', () => { const c = '#B5A189', f = '#8D785F', fC = '#CDBDA6', v = '#F2EADF', vF = '#B9A285', disque = '#FBF6EE', disqueF = '#DCCBB2', bec = '#EDCB7E', becF = '#B98F3E', bois = '#8A5A34', boisF = '#62402A', boisC = '#B07A4A';
  const CORPS = 'M200,62 C280,62 316,134 314,214 C312,294 270,342 200,342 C130,342 88,294 86,214 C84,134 120,62 200,62 Z';
  // les mouchetures blanches, rangées en lignes un peu de travers
  let points = ''; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const x = 104 + i * 25 + (j % 2) * 12, y = 84 + j * 22; points += rond(x, y, j < 2 ? 3.6 : 3, '#fff', { opacity: .9 }); }
  const corps = forme(CORPS, c, points + tache('M200,196 C262,196 300,240 300,282 L300,360 L100,360 L100,282 C100,240 138,196 200,196 Z', v)
    + [[160, 246], [200, 236], [240, 246], [140, 276], [180, 270], [220, 270], [260, 276], [160, 302], [200, 298], [240, 302], [180, 326], [220, 326]].map(([x, y]) => ligne(`M${x - 7},${y - 3} l7,6 l7,-6`, 3, vF)).join(''));
  // les ailes repliées, rayées et tachetées de blanc
  const aile = () => forme('M96,178 C66,214 66,292 104,332 C128,318 140,262 132,196 Z', f, ligne('M86,236 q22,6 46,0 M84,264 q24,6 50,0 M90,292 q20,6 42,0', 4, fC)
    + rond(104, 222, 4, '#fff') + rond(118, 250, 4, '#fff') + rond(100, 278, 4, '#fff') + rond(120, 304, 3.5, '#fff'));
  // la branche, les serres
  const branche = forme('M28,350 C90,338 300,334 376,346 C384,350 384,366 374,370 C300,362 100,368 32,372 C20,370 18,354 28,350 Z', bois, ligne('M60,360 q40,-4 80,-2 M220,354 q50,-2 100,2', 3.5, boisF) + ligne('M50,352 q60,-8 140,-8', 4, boisC, { opacity: .8 }))
    + path('M346,350 q22,-22 18,-50 q16,22 -2,52 Z', bois, 4.5) + feuille([356, 316], [334, 268], 16, '#5DBB63', '#3E9148') + feuille([40, 362], [6, 340], 13, '#5DBB63', '#3E9148');
  const serre = x => [-14, 0, 14].map(d => ell(x + d, 350, 7, 11, '#C9B49A', 4.5) + path(`M${x + d - 4},360 q4,8 8,0`, T, 2.5)).join('');
  // la tête : le disque en cœur, les très grands yeux, le petit bec
  const DISQUE = 'M200,112 C186,82 122,80 112,130 C104,172 144,214 200,234 C256,214 296,172 288,130 C278,80 214,82 200,112 Z';
  const tete = forme(DISQUE, disque, ligne(DISQUE, 12, disqueF) + ligne('M200,118 C200,150 200,190 200,226', 3, disqueF, { opacity: .7 })
      + [[132, 186], [146, 200], [254, 186], [268, 200], [128, 162], [272, 162]].map(([x, y]) => ligne(`M${x - 6},${y} q6,4 12,0`, 2.6, disqueF)).join(''))
    + deux(() => circ(158, 150, 30, '#EFE3CF', 0) + rond(158, 150, 21, T) + rond(165, 141, 8, '#fff') + rond(151, 159, 3.6, '#fff'))
    + path('M190,176 Q200,170 210,176 Q208,194 200,204 Q192,194 190,176 Z', bec, 5) + ligne('M196,182 q2,8 4,14', 2.5, becF)
    + joues(200, 180, 56, 12, 7.5);
  const lune = path('M66,22 a34,34 0 1 0 34,50 a27,27 0 1 1 -34,-50 Z', '#FFD95A', 5) + eclat(110, 22, 8, '#fff', 3) + eclat(40, 106, 6, '#fff', 3);
  return lune + path('M170,330 L162,382 L182,372 L200,388 L218,372 L238,382 L230,330 Z', f, 6)
    + corps + aile() + miroir(aile()) + tourne(tete, -8, 200, 160)
    + branche + serre(170) + serre(230)
    + ligne('M312,140 q12,10 12,24 M324,124 q18,16 18,40', 4.5) + eclat(352, 96, 7, '#fff', 3); });

// ───────────────────────── LE FAON ─────────────────────────
// Le bébé de la biche, couché dans l'herbe, les pattes repliées sous lui : fauve clair, de petites taches blanches sur le dos
// et les flancs, une petite queue blanche ; il lève vers nous sa tête aux grandes oreilles, ses grands yeux doux à longs cils
// et son museau fin au bout noir.
ami('faon', () => { const c = '#D99A5B', f = '#AE6F3E', cC = '#EDB97F', cr = '#FBEBD3', crF = '#E3C7A0', tb = '#FFFDF8', rose = '#F6B3B8', sab = '#3A2A26';
  // l'herbe sous lui
  const sol = path('M30,370 C80,352 320,350 372,368 C340,388 70,392 30,370 Z', '#7CCB5E', 5) + ligne('M56,370 q40,-8 90,-8 M240,364 q50,0 100,6', 3, '#4FA14A');
  // le corps couché, la cuisse repliée, les taches du dos
  const CORPS = 'M90,330 C84,286 128,256 196,254 C268,252 334,270 344,316 C350,350 328,370 296,372 L116,372 C98,372 92,354 90,330 Z';
  const taches = [[176, 272, 7, 5], [206, 268, 7, 5], [236, 268, 7, 5], [266, 272, 6.5, 5], [294, 280, 6, 4.5], [190, 292, 6, 4.5], [222, 288, 6, 4.5], [254, 290, 6, 4.5], [284, 300, 5.5, 4], [160, 290, 5.5, 4], [214, 310, 5, 4]]
    .map(([x, y, rx, ry]) => ovale(x, y, rx, ry, tb)).join('');
  const corps = forme(CORPS, c, ovale(200, 372, 120, 34, cr) + taches + ligne('M150,262 Q230,250 320,276', 5, cC, { opacity: .7 }));
  const cuisse = forme('M250,318 C252,284 300,276 326,302 C344,322 336,356 306,364 C272,370 248,348 250,318 Z', c,
    [[284, 300], [306, 314], [298, 336], [276, 324]].map(([x, y]) => ovale(x, y, 5.5, 4.2, tb)).join('') + ligne('M262,310 q4,-16 22,-22', 4, cC, { opacity: .8 }));
  const sabot = (x, y, a) => tourne(path(`M${x},${y - 8} q-14,2 -16,10 q0,6 6,6 h12 Z`, sab, 4.5) + ligne(`M${x - 8},${y - 6} v12`, 2.5, '#6A5A56'), a, x, y);
  // les pattes avant repliées devant lui, la patte arrière qui dépasse
  const avant = tuyau('M170,358 C140,364 116,366 96,362', 18, c) + sabot(94, 364, -4) + tuyau('M300,362 C280,368 262,370 246,368', 16, c) + sabot(246, 370, 0);
  // la petite queue blanche, dressée
  const queue = path('M332,292 C338,270 354,262 362,270 C366,282 356,298 340,304 Z', tb, 6) + tache('M338,280 C344,268 354,264 360,270 C356,276 348,280 338,286 Z', f);
  // le cou, la tête aux grandes oreilles
  const cou = forme('M120,300 C112,262 124,230 144,212 L200,212 C214,238 218,270 212,300 Z', c, tache('M148,214 L198,214 C206,240 198,264 174,280 C158,262 148,240 148,214 Z', cr) + ligne('M132,262 q-2,-20 10,-38', 4, cC, { opacity: .8 }));
  const TETE = 'M0,-72 C46,-72 72,-40 70,-4 C68,26 48,46 32,64 C22,76 12,84 0,84 C-12,84 -22,76 -32,64 C-48,46 -68,26 -70,-4 C-72,-40 -46,-72 0,-72 Z';
  const oreille = () => tourne(forme('M-50,-34 C-82,-54 -122,-52 -142,-34 C-122,-10 -84,-4 -54,-14 Z', c, tache('M-62,-30 C-86,-42 -112,-42 -128,-32 C-112,-20 -88,-16 -64,-22 Z', rose)
    + ligne('M-84,-38 l-4,6 M-100,-40 l-2,6', 2.6, '#E08E96')), 14, -52, -24);
  const tete = deux(oreille, 0) + forme(TETE, c, ovale(0, 56, 34, 32, cr) + tache('M-16,-70 Q0,-76 16,-70 L10,-26 Q0,-18 -10,-26 Z', f)
      + ligne('M-50,-40 q-6,14 -4,30 M50,-40 q6,14 4,30', 4, cC, { opacity: .8 }))
    + yeux(0, -4, 31, 13, 'cils') + ligne('M-42,-30 q10,-6 22,-4 M20,-34 q12,-2 22,4', 4, f)
    + joues(0, 22, 50, 12, 7.5)
    + path('M-13,50 Q0,42 13,50 Q12,64 0,70 Q-12,64 -13,50 Z', T, 4) + rond(4, 50, 3.2, '#fff', { opacity: .7 }) + ligne('M0,70 v4', 3.5) + bouche(0, 76, 'petit', .9);
  return sol + queue + cou + corps + cuisse + avant + place(tourne(tete, 8, 0, 20), 166, 150)
    + touffe(60, 376, .8) + touffe(190, 382, .62) + touffe(344, 376, .75)
    + ligne('M128,376 q2,-18 0,-30', 4.5, '#3E9148') + fleur(128, 342) + eclat(300, 150, 8, '#fff', 3.5) + eclat(330, 200, 5.5, '#fff', 3); });
// une pâquerette (x, y : son cœur)
function fleur(x, y, k = 1) { return place([0, 45, 90, 135, 180, 225, 270, 315].map(a => tourne(ell(0, -10, 4.6, 8.5, '#fff', 3), a, 0, 0)).join('') + circ(0, 0, 6, '#FFD23F', 3), x, y, k); }

// ───────────────────────── LE CERF ─────────────────────────
// Un grand cerf brun-roux, assis tout fier, le poitrail bombé : de GRANDS bois ramifiés, bien symétriques, le cou à la
// crinière plus foncée, le museau clair. Il relève la tête et brame de tout son cœur (bouche en « o », petits traits).
ami('cerf', () => { const c = '#AD653B', f = '#7E4527', cC = '#C9844F', cou = '#6E3D24', couC = '#8E5232', mz = '#F1DDBC', mzF = '#D6B88E', bo = '#E9D0A0', boF = '#B8935C', boC = '#FFF4DA', sab = '#3A2A26';
  // les bois : une perche qui s'écarte largement, des andouillers qui montent, une couronne au bout
  const bois = () => { const d = ['M182,86 C160,66 120,62 96,44 C76,28 62,6 60,-18', 'M158,72 C150,58 148,42 152,26', 'M116,58 C112,40 114,22 122,6', 'M84,34 C70,30 54,24 42,10', 'M66,0 C76,-12 88,-20 98,-32'];
    return d.map((x, i) => ligne(x, (i ? 13 : 19) + 10, T)).join('') + d.map((x, i) => ligne(x, i ? 13 : 19, bo)).join('')
      + ligne('M172,76 C152,62 124,58 104,46', 4, boF) + ligne('M76,22 C70,12 66,2 66,-8', 3.5, boF)
      + [[152, 26], [122, 6], [42, 10], [98, -32], [60, -18]].map(([x, y]) => rond(x, y, 3.4, boC)).join(''); };
  const sabot = (x, y, a = 0) => tourne(path(`M${x - 14},${y - 4} h28 l4,15 q-18,7 -36,0 Z`, sab, 5) + ligne(`M${x},${y - 1} v11`, 3, '#7A6A66'), a, x, y);
  // la crinière du cou, plus foncée, en mèches, qui retombe sur le poitrail
  const criniere = forme('M146,176 C150,206 154,228 158,246 L170,236 L178,256 L190,242 L200,264 L210,242 L222,256 L230,236 L242,246 C246,228 250,206 254,176 Z', cou,
    ligne('M168,206 l4,22 M186,214 l3,22 M214,214 l-3,22 M232,206 l-4,22', 3.5, couC));
  // la tête relevée : les oreilles sur les côtés, le museau clair, la bouche ouverte qui brame
  const TETE = 'M200,58 C244,58 266,86 264,122 C262,152 248,172 238,192 C230,208 218,218 200,218 C182,218 170,208 162,192 C152,172 138,152 136,122 C134,86 156,58 200,58 Z';
  const oreille = () => forme('M146,104 C120,84 90,84 72,98 C88,120 118,126 146,120 Z', c, tache('M138,106 C118,94 98,94 86,100 C98,112 118,116 138,114 Z', '#F2B8B0'));
  return bete2({ c, c2: cC, ty: 128, trx: 64, try: 90, sansVisage: true,
    fond: path('M158,170 C156,204 150,230 144,252 L256,252 C250,230 244,204 242,170 Z', c),
    corps: 'M118,304 C114,240 156,212 200,212 C244,212 286,240 282,304 C282,352 246,370 200,370 C154,370 118,352 118,304 Z',
    ventre: ovale(200, 306, 46, 54, cC) + ligne('M186,300 q8,6 16,0 M196,326 q8,6 16,0', 3, f, { opacity: .5 }),
    pieds: deux(() => forme('M114,300 C98,326 104,354 134,364 L164,364 C172,344 166,318 146,302 C136,294 122,292 114,300 Z', c, ligne('M124,316 q-4,20 8,36', 4, f)) + sabot(150, 362, -4)),
    brasG: tuyau('M180,262 C179,292 178,322 177,346', 20, c) + ligne('M172,304 q5,4 10,0', 3.5, f) + sabot(177, 352),
    brasD: tuyau('M220,262 C221,292 222,322 223,346', 20, c) + ligne('M218,304 q5,4 10,0', 3.5, f) + sabot(223, 352),
    cou: criniere,
    oreilles: deux(bois) + deux(oreille),
    tete: TETE,
    masque: ovale(200, 196, 40, 30, mz) + tache('M180,60 Q200,54 220,60 L212,104 Q200,112 188,104 Z', f)
      + ligne('M152,104 q-6,16 -4,32 M248,104 q6,16 4,32', 4, cC, { opacity: .8 }),
    sousVisage: yeux(200, 130, 34, 11, 'joie') + ligne('M156,110 q12,-8 26,-4 M218,106 q14,-4 26,4', 5, f) + joues(200, 152, 54, 12, 7.5),
    museau: ovale(200, 180, 18, 11, T) + rond(206, 176, 3.6, '#fff', { opacity: .7 }) + ell(200, 204, 10, 11, '#8F2437', 5) + ovale(200, 209, 5.5, 3.5, '#F77E93')
      + deux(() => ligne('M128,172 l-22,-12 M124,190 l-26,0 M128,208 l-22,12', 5)),
    objet: eclat(62, 150, 7, '#fff', 3) + eclat(340, 136, 8, '#fff', 3.5) }); });

// ───────────────────────── LE CASTOR ─────────────────────────
// Un castor brun, assis sur sa grosse queue plate quadrillée (bien étalée à côté de lui), ses deux grandes dents orange : il
// ronge une branche qu'il tient à deux mains, et les copeaux volent ; à côté de lui, un petit tronc qu'il a taillé en pointe.
ami('castor', () => { const c = '#8E5C38', f = '#64402A', cC = '#AE7A50', v = '#C99A6C', vF = '#A87C52', q = '#5E4D57', qC = '#82717C', dent = '#F7A53A', nzC = '#3A2622', bois = '#9A6A3E', boisF = '#6E4A2A', clairB = '#F1D3A2';
  // la queue plate, posée à plat sur le sol, à droite
  const QUEUE = 'M226,346 C262,322 338,314 374,334 C396,348 388,380 356,386 C316,392 262,388 232,372 Z';
  const queue = forme(QUEUE, q, decoupe(QUEUE, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ligne(`M${240 + i * 20},300 l-30,100`, 3.5, qC)).join('') + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ligne(`M${220 + i * 20},300 l40,100`, 3.5, qC)).join(''))
    + ligne('M262,334 q40,-12 92,-4', 5, '#9C8C96', { opacity: .7 }));
  // le petit tronc taillé en pointe, et ses copeaux
  const tronc = forme('M30,370 L34,272 C34,262 102,262 102,272 L106,370 Z', bois, ligne('M48,286 l-2,70 M70,290 v74 M90,284 l2,66', 4, boisF) + ligne('M40,300 q8,10 4,24', 4, '#B8844E'))
    + path('M34,274 C46,250 58,226 68,206 C78,226 90,250 102,274 C90,262 46,262 34,274 Z', clairB, 6) + ligne('M50,254 l10,8 M62,232 l8,10 M84,248 l-8,10', 3, '#C9A472')
    + path('M30,370 q-10,-4 -12,-14 q10,0 16,8 Z', '#5DBB63', 4);
  const copeau = (x, y, a, k = 1) => tourne(place(path('M-11,3 C-9,-7 9,-9 12,-1 C6,-4 -2,-2 -4,6 Z', clairB, 3.5) + ligne('M-3,-3 q4,-2 8,-1', 2, '#C9A472'), x, y, k), a, x, y);
  // la branche rongée, tenue à deux mains devant la bouche
  const branche = baton('M96,214 C150,206 250,206 312,196', 14, bois, 5) + baton('M290,198 q16,-14 30,-14', 7, bois, 4)
    + feuille([318, 184], [360, 160], 16) + feuille([304, 196], [342, 214], 14) + path('M184,204 q16,-6 32,0 l-2,14 q-14,4 -28,0 Z', clairB, 4);
  const main = x => circ(x, 212, 15, c, 6) + ligne(`M${x - 6},204 v10 M${x + 6},204 v10`, 3, f);
  const bras = () => tuyau('M162,274 C136,268 128,242 140,214', 22, c);
  return tronc + bete2({ c, c2: v, ty: 136, trx: 100, try: 82, ecart: 42, dy: -10,
    queue,
    corps: 'M116,302 C110,240 154,214 200,214 C246,214 290,240 284,302 C284,352 248,370 200,370 C152,370 116,352 116,302 Z',
    ventre: ovale(200, 314, 50, 50, v) + ligne('M180,300 q10,6 20,0 M196,324 q10,6 20,0 M178,344 q10,6 20,0', 3, vF),
    pieds: deux(() => ell(150, 362, 34, 15, f) + ligne('M126,358 v8 M138,360 v8 M150,360 v8', 3, '#8A6A52')),
    brasG: bras(), brasD: miroir(bras()),
    oreilles: deux(() => circ(116, 84, 20, c) + rond(116, 85, 9, '#D9A58A')),
    masque: ovale(200, 168, 58, 36, cC) + ligne('M150,80 q22,-12 48,-10', 6, cC, { opacity: .9 }),
    museau: ovale(200, 150, 19, 13, nzC) + rond(206, 146, 4, '#fff', { opacity: .6 }) + ligne('M200,163 v6', 4) + bouche(200, 170, 'chat', 1)
      + moustaches(232, 166, 30, 2.6),
    objet: branche + path('M185,180 h14 v24 q0,8 -7,8 q-7,0 -7,-8 Z', dent, 4.5) + path('M201,180 h14 v24 q0,8 -7,8 q-7,0 -7,-8 Z', dent, 4.5) + ligne('M190,186 v10 M206,186 v10', 2.5, '#fff', { opacity: .7 })
      + main(140) + main(262)
      + copeau(84, 178, -30, 1.1) + copeau(66, 214, 20) + copeau(310, 238, 40) + copeau(98, 146, -60, .9) + copeau(64, 378, 10) + copeau(116, 380, -10)
      + ligne('M112,188 l-10,-2 M110,170 l-8,-8 M294,226 l8,4', 3.5)
      + eclat(330, 110, 7, '#fff', 3) }); });

// ───────────────────────── LE BLAIREAU ─────────────────────────
// Un blaireau trapu, qui sort de son terrier à la nuit tombée (une petite lune, une étoile) : le corps gris, les pattes
// noires, le visage blanc barré de deux larges bandes noires qui passent sur les yeux (posés sur des ronds clairs), de
// petites oreilles bordées de blanc. Une patte sur le bord de terre, il nous fait coucou de l'autre.
ami('blaireau', () => { const gr = '#9C9BA8', grF = '#75748A', grC = '#BDBCC8', nr = '#2F2B36', nrC = '#4E4858', b = '#FDFBF7', bF = '#DCDAE3', te = '#A06F42', teF = '#74502E', teC = '#C08E5A', trou = '#3A2A26', griffe = '#F1E4CC';
  // le terrier : la butte de terre, l'entrée sombre
  const butte = forme('M14,384 C22,310 96,250 200,246 C304,250 378,310 386,384 Z', te, ligne('M52,330 q14,-8 28,0 M318,320 q14,-8 28,0 M96,290 q10,-6 20,0 M290,284 q10,-6 20,0', 4, teF)
    + ligne('M60,300 Q120,258 200,254', 6, teC, { opacity: .8 }))
    + path('M84,384 C84,318 134,276 200,274 C266,276 316,318 316,384 Z', trou, 6);
  // le corps gris qui sort du trou, les pattes noires
  const corps = forme('M104,384 C100,306 140,240 200,236 C260,240 300,306 296,384 Z', gr, ligne('M134,300 q8,-6 16,0 M250,300 q8,-6 16,0 M124,336 q8,-6 16,0 M262,336 q8,-6 16,0', 3.5, grF)
    + tache('M110,250 C140,270 150,330 146,384 L96,384 L96,250 Z', nr) + tache('M290,250 C260,270 250,330 254,384 L304,384 L304,250 Z', nr));
  // le bord de terre, devant lui
  const bord = forme('M40,388 C60,356 120,346 200,346 C280,346 340,356 360,388 Z', te, ligne('M70,374 Q200,352 330,374', 5, teC, { opacity: .7 }))
    + ell(92, 376, 10, 6, '#C9C2B6', 4) + ell(314, 380, 8, 5, '#C9C2B6', 4) + touffe(46, 388, .7) + touffe(362, 388, .6);
  // une patte posée sur le bord, une patte qui fait coucou
  const griffes = (x, y) => ligne(`M${x - 13},${y + 8} l-2,8 M${x - 4},${y + 11} l-1,8 M${x + 5},${y + 11} l1,8 M${x + 14},${y + 8} l2,8`, 4, griffe);
  const pose = tuyau('M142,292 C138,316 140,336 148,350', 26, nr) + ell(150, 354, 22, 14, nr, 6) + griffes(150, 356);
  const coucou = tuyau('M260,286 C290,280 304,262 304,236', 26, nr) + circ(306, 226, 18, nr, 6) + ligne('M292,210 l-4,-8 M304,206 v-9 M316,208 l4,-8', 4, griffe)
    + ligne('M330,206 q10,10 8,24 M340,192 q16,16 12,38', 4.5);
  // la tête : le visage blanc, les deux bandes noires, les yeux sur deux ronds clairs
  const TETE = 'M200,62 C260,62 302,100 300,148 C298,190 262,230 224,246 C214,250 206,252 200,252 C194,252 186,250 176,246 C138,230 102,190 100,148 C98,100 140,62 200,62 Z';
  const bande = () => tache('M146,62 C126,80 120,110 124,140 C128,176 158,214 186,238 L196,236 C188,206 184,168 182,136 C180,100 176,76 168,60 Z', nr);
  const oreille = () => circ(110, 100, 19, b, 6) + rond(110, 102, 10, nr);
  const tete = deux(oreille) + forme(TETE, b, deux(bande) + tache('M104,150 C118,180 140,206 170,228 L104,228 Z', bF, { opacity: .7 }) + ligne('M200,70 V120', 3, bF))
    + rond(160, 146, 17, b) + rond(240, 146, 17, b) + yeux(200, 146, 40, 10.5) + joues(200, 176, 58, 12, 7.5)
    + ovale(200, 222, 17, 12, T) + rond(206, 218, 4, '#fff', { opacity: .7 }) + ligne('M200,234 v4', 3.5) + bouche(200, 238, 'chat', .7);
  const lune = path('M318,18 a32,32 0 1 0 38,46 a25,25 0 1 1 -38,-46 Z', '#FFD95A', 5) + etoile(366, 118, 11, '#FFD95A', 4) + eclat(46, 160, 7, '#fff', 3) + eclat(70, 116, 5, '#fff', 3);
  return lune + butte + corps + tete + bord + pose + coucou; });

// ───────────────────────── L'OURS ─────────────────────────
// Un gros ours brun adulte, assis, tout doux : une bosse sur les épaules, un long museau clair. Il plonge une patte dans
// son pot de miel qui déborde (le miel doré coule partout), lèche l'autre patte toute collante, et se pourlèche les
// babines ; une abeille tourne autour de lui.
ami('ours', () => { const c = '#7E5034', f = '#5A3622', cC = '#9E6C48', cr = '#DDB68C', crF = '#B88E64', nz = '#2E1E1A', mi = '#F5B335', miF = '#C98A1E', miC = '#FFE08A', pot = '#4E9FCB', potF = '#2F78A6', potC = '#9ED3EE';
  // une petite abeille (x, y), qui vole
  const abeille = (x, y, k = 1, a = 0) => tourne(place(ell(-4, -14, 9, 13, '#fff', 3.5, { 'fill-opacity': .9 }) + ell(8, -13, 8, 11, '#fff', 3.5, { 'fill-opacity': .9 })
    + forme(dEll(2, 2, 19, 13), '#FFD23F', ligne('M-3,-12 v28 M9,-12 v28', 6.5, T)) + path('M20,2 l8,0 l-8,5 Z', T, 2)
    + rond(-9, -1, 3.2, T) + rond(-8, -2.2, 1.1, '#fff') + ovale(-9, 6, 3.4, 2.2, '#F48FA0', { opacity: .9 }) + ligne('M-12,-10 q-6,-10 -2,-16', 2.5), x, y, k), a, x, y);
  // le pot de miel : une jarre bleue à bande blanche, le miel qui déborde et coule
  const POT = 'M152,292 C146,268 166,254 200,254 C234,254 254,268 248,292 C262,318 258,352 236,364 C214,374 186,374 164,364 C142,352 138,318 152,292 Z';
  const jarre = forme(POT, pot, ligne('M146,318 Q200,330 254,318', 12, potC) + ligne('M150,318 q10,-8 20,0 q10,8 20,0 q10,-8 20,0 q10,8 20,0 q10,-8 20,0', 3, potF)
      + ligne('M164,300 q-10,22 -2,48', 7, '#fff', { opacity: .45 }))
    + ell(200, 262, 46, 13, potF, 6) + path('M156,262 C160,250 240,250 244,262 C246,272 236,286 228,280 C222,296 214,300 210,286 C204,300 192,298 190,282 C182,290 168,290 168,278 C158,280 152,272 156,262 Z', mi, 5)
    + ligne('M176,260 q20,-6 40,-2', 4, miC) + path('M228,278 q4,24 -2,34 q-9,-6 -6,-32 Z', mi, 4) + rond(226, 300, 2.2, '#fff', { opacity: .8 });
  // la patte plongée dans le pot, l'autre levée vers la bouche, toute collante
  const plonge = tuyau('M150,240 C146,258 160,268 176,264', 24, c) + path('M162,256 C170,246 192,248 194,262 C190,272 170,274 162,256 Z', mi, 5);
  const levee = tuyau('M250,246 C284,244 300,222 294,200', 24, c) + circ(290, 192, 18, c, 6) + ligne('M280,204 q4,6 12,6', 3, f)
    + path('M274,186 C276,170 304,170 306,186 C304,194 300,190 298,198 C294,192 290,200 286,194 C282,200 276,194 274,186 Z', mi, 4) + ligne('M280,180 q8,-5 18,-2', 3, miC)
    + path('M300,200 q6,12 2,22 q-8,-4 -6,-20 Z', mi, 3.5) + rond(300, 212, 1.8, '#fff', { opacity: .8 });
  // les gros pieds aux coussinets
  const pied = () => ell(140, 352, 38, 24, c) + ovale(140, 358, 18, 11, cr) + rond(120, 342, 5, cr) + rond(134, 336, 5, cr) + rond(150, 336, 5, cr) + rond(162, 342, 5, cr);
  return bete2({ c, c2: cC, ty: 130, trx: 96, try: 82, ecart: 40, dy: -8, dj: 22, sansVisage: true,
    // la bosse : de grosses épaules qui montent derrière la tête
    fond: forme('M90,292 C84,190 134,124 200,124 C266,124 316,190 310,292 Z', c, ligne('M112,200 q18,-34 52,-46 M288,200 q-18,-34 -52,-46', 5, cC, { opacity: .8 })),
    corps: 'M88,300 C84,232 132,196 200,196 C268,196 316,232 312,300 C312,354 266,376 200,376 C134,376 88,354 88,300 Z',
    ventre: ovale(200, 314, 70, 56, cC),
    pieds: deux(pied),
    devant: jarre,
    brasG: plonge, brasD: '',
    oreilles: deux(() => circ(126, 64, 20, c) + rond(126, 66, 10, crF)),
    masque: ligne('M146,80 q22,-14 50,-12', 6, cC, { opacity: .9 }),
    sousVisage: yeux(200, 118, 40, 11) + ligne('M148,96 q12,-8 26,-4 M226,92 q14,-4 26,4', 5, f) + joues(200, 142, 62, 12, 7.5)
      + ovale(200, 168, 44, 34, cr) + ligne('M164,184 q-4,-10 2,-18', 3, crF),
    museau: ovale(200, 150, 18, 12, nz) + rond(206, 146, 4, '#fff', { opacity: .6 }) + ligne('M200,162 v8', 4) + ligne('M180,172 q20,16 40,0', 5.5)
      + path('M212,176 q14,10 22,-4 q-6,-10 -18,-6 Z', '#F77E93', 4.5) + path('M178,180 q2,8 -2,14 q-6,-4 -2,-14 Z', mi, 3),
    objet: levee + abeille(336, 92, 1, -10) + ligne('M310,118 q-6,14 4,22 q12,6 20,-6', 3, T, { 'stroke-dasharray': '1 9' }) + eclat(76, 132, 8, '#fff', 3) }); });

// ───────────────────────── L'ÂNE ─────────────────────────
// Un âne gris, debout de trois quarts : de TRÈS grandes oreilles dressées (l'intérieur clair, le bout noir), le museau et le
// tour des yeux blancs, une crinière en brosse, un licol bleu de la ferme ; il lève la tête et brait de toutes ses forces :
// « hi-han ! ».
ami('ane', () => { const c = '#A5A0A4', f = '#7D777E', cC = '#C4C0C4', b = '#FBF8F4', bF = '#DAD5D2', nr = '#3A3436', rose = '#F3B6BE', sab = '#3A3436';
  // la queue à pompon noir
  const queue = tuyau('M352,236 C372,250 378,276 374,300', 8, c) + path('M366,292 C360,312 368,330 378,336 C390,326 392,306 384,290 Z', nr, 5);
  // les pattes : celles de derrière un peu plus foncées
  const jambe = (x, y0, cc) => forme(`M${x - 13},${y0} C${x - 14},${y0 + 30} ${x - 12},${y0 + 60} ${x - 11},350 L${x + 11},350 C${x + 12},${y0 + 60} ${x + 14},${y0 + 30} ${x + 13},${y0} Z`, cc, ligne(`M${x - 4},${y0 + 10} v40`, 3.5, clair(cc, .3), { opacity: .7 }))
    + path(`M${x - 14},348 h28 l2,18 q-16,6 -32,0 Z`, sab, 6);
  const CORPS = 'M156,256 C154,214 196,198 254,198 C322,198 362,218 364,260 C366,298 338,318 300,318 L200,318 C170,318 156,292 156,256 Z';
  const corps = forme(CORPS, c, ovale(260, 318, 90, 30, b) + ligne('M196,224 Q270,206 344,230', 5, cC, { opacity: .8 }) + ligne('M330,250 q8,20 -6,40', 4, f, { opacity: .5 }));
  // le cou, sa crinière en brosse
  const cou = forme('M150,292 C134,250 126,214 124,184 L184,168 C190,204 204,232 226,256 Z', c, tache('M128,214 C150,232 168,262 180,292 L140,300 Z', bF, { opacity: .6 }));
  const brosse = [0, 1, 2, 3, 4, 5, 6].map(i => { const t = i / 6, x = 182 + t * 46, y = 168 + t * 84; return path(`M${n(x - 9)},${n(y + 4)} L${n(x + 10)},${n(y - 14)} L${n(x + 8)},${n(y + 8)} Z`, nr, 4); }).join('');
  // la tête, levée : un long museau blanc grand ouvert, les yeux fermés de plaisir
  const TETE = 'M0,-62 C34,-62 48,-36 46,-6 C44,20 52,42 54,62 C56,94 32,112 0,112 C-32,112 -56,94 -54,62 C-52,42 -44,20 -46,-6 C-48,-36 -34,-62 0,-62 Z';
  const oreille = () => tourne(forme('M-28,-50 C-44,-92 -46,-138 -34,-170 C-12,-140 -4,-96 -8,-54 Z', c, tache('M-26,-62 C-36,-94 -36,-124 -30,-146 C-18,-122 -14,-92 -16,-64 Z', rose)
    + tache('M-60,-200 L0,-200 L0,-150 Q-30,-140 -60,-156 Z', nr)), -8, -20, -54);
  const tete = deux(oreille, 0) + forme(TETE, c, ovale(0, 76, 52, 44, b) + ovale(-24, -6, 20, 17, b) + ovale(24, -6, 20, 17, b) + ligne('M-30,-40 q-4,14 -2,28', 4, cC, { opacity: .8 }))
    + path('M-10,-66 C-24,-86 -6,-100 0,-82 C6,-102 26,-88 10,-66 C14,-56 -14,-56 -10,-66 Z', nr, 4.5)
    + yeux(0, -6, 24, 10, 'joie') + joues(0, 18, 40, 11, 7)
    // son licol de ferme, bleu, avec un anneau doré
    + ligne('M-48,28 Q0,40 48,28 M-46,30 L-44,-18 M46,30 L44,-18', 13, T) + ligne('M-48,28 Q0,40 48,28 M-46,30 L-44,-18 M46,30 L44,-18', 6, '#3F7FD9') + circ(-46, 32, 7, '#FFD23F', 4)
    + ovale(-20, 50, 6, 8, f) + ovale(20, 50, 6, 8, f)
    + path('M-32,66 Q0,58 32,66 Q30,104 0,106 Q-30,104 -32,66 Z', '#8F2437', 5) + path('M-24,66 Q0,60 24,66 L22,76 Q0,72 -22,76 Z', '#fff', 3.5) + ovale(0, 96, 15, 7, '#F77E93');
  return queue + jambe(320, 280, f) + jambe(206, 280, f) + corps + jambe(296, 290, c) + jambe(182, 290, c)
    + cou + brosse + place(tourne(tete, -12, 0, 30), 118, 152)
    + ligne('M30,206 l-22,10 M36,226 l-24,22 M24,184 l-22,-2', 5) + eclat(300, 120, 8, '#fff', 3.5) + eclat(344, 168, 5.5, '#fff', 3); });

// ───────────────────────── LA VACHE ─────────────────────────
// Une vache blanche à grandes taches noires, debout de profil, la tête tournée vers nous : une tache noire sur un œil aussi
// (l'œil posé sur un rond blanc), le gros museau rose, de petites cornes, une cloche dorée au cou, un brin d'herbe au coin de
// la bouche qu'elle mâchonne, et sous le ventre sa mamelle rose.
ami('vache', () => { const b = '#FDFBF7', bF = '#DCDAE3', nr = '#2F2B36', nrC = '#4E4858', rose = '#F6A8B8', roseF = '#E0788F', mz = '#F7B9C4', corne = '#F3E6C8', corneF = '#C9B48A', or = '#FFD23F', orF = '#D9A520', sab = '#4A3A36', cuir = '#C0463A';
  // la queue, au pompon noir
  const queue = tuyau('M64,224 C42,240 34,270 38,300', 8, b) + path('M30,292 C22,312 30,332 40,338 C52,328 54,306 46,290 Z', nr, 5);
  // les pattes (celles du fond un peu grisées)
  const jambe = (x, y0, cc) => forme(`M${x - 14},${y0} C${x - 15},${y0 + 30} ${x - 13},${y0 + 50} ${x - 12},350 L${x + 12},350 C${x + 13},${y0 + 50} ${x + 15},${y0 + 30} ${x + 14},${y0} Z`, cc)
    + path(`M${x - 15},348 h30 l2,18 q-17,6 -34,0 Z`, sab, 6) + ligne(`M${x},350 v14`, 3, '#7A6A66');
  // le corps : ses grandes taches noires
  const CORPS = 'M58,250 C56,210 98,196 168,196 C236,196 290,204 312,236 C330,264 318,312 270,318 L104,318 C74,318 58,292 58,250 Z';
  const corps = forme(CORPS, b, path('M98,190 C128,186 150,206 144,232 C138,260 106,262 88,246 C72,232 76,194 98,190 Z', nr, 0) + path('M196,236 C226,226 256,246 250,274 C244,300 206,306 188,290 C172,274 172,244 196,236 Z', nr, 0)
    + path('M232,190 C262,188 290,200 300,214 L300,180 Z', nr, 0) + path('M80,290 C96,282 120,292 118,314 L70,320 Z', nr, 0)
    + ligne('M120,212 Q180,200 250,212', 5, '#fff', { opacity: .7 }) + ovale(176, 318, 80, 18, bF, { opacity: .6 }));
  // la mamelle rose
  const mamelle = path('M96,312 C94,336 108,348 124,348 C140,348 152,336 150,312 Z', rose, 6) + [104, 118, 132, 144].map(x => path(`M${x - 4},344 q4,12 8,0`, rose, 4)).join('');
  // la tête de face : les cornes, les oreilles, la tache sur l'œil, le gros museau rose
  const TETE = 'M300,74 C346,74 372,104 370,144 C368,170 362,186 354,198 L246,198 C238,186 232,170 230,144 C228,104 254,74 300,74 Z';
  const tete = path('M248,92 C236,82 232,64 240,52 C250,60 258,72 262,84 Z', corne, 5) + path('M352,92 C364,82 368,64 360,52 C350,60 342,72 338,84 Z', corne, 5)
    + ligne('M244,74 q6,4 10,2 M356,74 q-6,4 -10,2', 3, corneF)
    + forme('M240,124 C218,110 198,110 186,122 C200,140 220,144 242,140 Z', b, tache('M232,126 C216,118 202,118 194,124 C204,134 218,136 232,134 Z', rose))
    + forme('M360,124 C382,110 402,110 414,122 C400,140 380,144 358,140 Z', b, tache('M368,126 C384,118 398,118 406,124 C396,134 382,136 368,134 Z', rose))
    + forme(TETE, b, path('M318,72 C352,70 378,96 372,132 C368,156 346,164 330,152 C314,140 300,120 302,100 C304,86 308,76 318,72 Z', nr, 0) + ligne('M248,104 q-6,16 -4,32', 4, bF))
    + rond(326, 136, 17, b) + yeux(300, 136, 26, 10.5) + joues(300, 160, 44, 11, 7)
    + path('M300,78 C288,70 294,58 300,66 C306,58 314,70 300,78 Z', nr, 4)
    + ell(300, 196, 60, 38, mz) + ovale(280, 190, 7, 9, roseF) + ovale(320, 190, 7, 9, roseF) + rond(282, 186, 2.4, '#fff', { opacity: .7 }) + rond(322, 186, 2.4, '#fff', { opacity: .7 })
    + ligne('M282,212 Q300,224 318,212', 5.5) + baton('M318,212 C330,206 342,196 350,182', 4, '#5DBB63', 3.5) + path('M348,184 q8,-12 18,-14 q-4,12 -18,14 Z', '#5DBB63', 3.5);
  // le collier et sa cloche dorée
  const cloche = ligne('M246,214 Q300,236 354,214', 16, T) + ligne('M246,214 Q300,236 354,214', 9, cuir)
    + path('M286,236 C286,224 314,224 314,236 L320,262 Q300,270 280,262 Z', or, 5.5) + circ(300, 268, 6, orF, 4) + ligne('M292,238 l-3,18', 4, '#fff', { opacity: .7 });
  return queue + jambe(108, 280, bF) + jambe(240, 280, bF) + mamelle + corps + jambe(84, 290, b) + jambe(214, 290, b)
    + place(echelle(tete + cloche, 1.16, 300, 236), -22, 0) + eclat(150, 150, 7, '#fff', 3) + eclat(56, 170, 5.5, '#fff', 3); });

// ───────────────────────── LE COCHON ─────────────────────────
// Un cochon tout rose et tout rond, assis dans une flaque de boue (il y en a des éclaboussures partout sur lui) : le groin rond
// à deux narines, les oreilles en triangle, la queue en tire-bouchon. Il est ravi, et tape dans la boue en riant.
ami('cochon', () => { const c = '#F7A3B5', f = '#E07A92', cC = '#FBC6D2', bo = '#8A5A3A', boF = '#64402A', boC = '#A8774E';
  const tacheBoue = (x, y, k = 1) => place(path('M-12,-6 C-10,-14 6,-14 10,-8 C16,-6 16,4 10,6 C8,14 -6,14 -10,8 C-16,6 -16,-2 -12,-6 Z', bo, 0) + rond(-3, -5, 2.4, boC), x, y, k);
  const goutte = (x, y, a, k = 1) => tourne(place(path('M0,-12 C6,-4 8,2 8,6 C8,12 -8,12 -8,6 C-8,2 -6,-4 0,-12 Z', bo, 4), x, y, k), a, x, y);
  // la flaque de boue, sous lui, et ses éclaboussures
  const flaque = forme('M20,360 C30,330 110,318 200,318 C290,318 370,330 380,360 C376,388 290,396 200,396 C110,396 24,388 20,360 Z', bo, ligne('M60,348 Q200,326 340,348', 6, boC, { opacity: .8 }) + ell(92, 370, 14, 6, boF, 0) + ell(310, 376, 16, 6, boF, 0));
  const queue = baton('M266,330 C298,338 318,318 306,304 C294,292 280,312 300,320 C322,328 338,310 332,294', 6, c, 4);
  const brasG = tuyau('M146,252 C124,262 120,296 132,316', 26, c) + circ(134, 322, 15, c, 6) + ligne('M128,330 v-8 M140,330 v-8', 3, f) + tacheBoue(136, 300, .7);
  const brasD = tuyau('M254,252 C284,246 300,222 300,198', 26, c) + circ(300, 188, 16, c, 6) + ligne('M294,176 v8 M306,176 v8', 3, f) + path('M290,190 q10,8 22,0 q-4,10 -10,10 q-8,0 -12,-10 Z', bo, 0);
  return flaque + bete2({ c, c2: cC, ty: 140, trx: 104, try: 86, ecart: 46, dy: -16, dj: 26, ej: 18, yeux: 'joie', r: 12,
    queue,
    corps: 'M118,300 C112,236 154,212 200,212 C246,212 288,236 282,300 C282,350 246,368 200,368 C154,368 118,350 118,300 Z',
    ventre: ovale(200, 312, 54, 50, cC) + tacheBoue(180, 300, .9) + tacheBoue(226, 330, .7) + tacheBoue(150, 340, .8),
    pieds: deux(() => ell(152, 358, 30, 16, c) + ligne('M152,346 v14', 4) + tache('M122,362 Q152,374 182,362 L182,380 L122,380 Z', bo)),
    brasG, brasD,
    oreilles: deux(() => forme('M120,96 C104,76 90,52 82,24 C114,30 148,44 174,64 Z', c, tache('M118,84 C108,70 100,54 96,40 C116,46 136,54 152,66 Z', f)) + path('M82,24 C98,34 108,46 112,58 C100,54 90,44 82,24 Z', f, 4.5)),
    masque: tacheBoue(132, 104, .8) + tacheBoue(268, 80, .6) + tacheBoue(250, 196, .55) + ligne('M150,76 q24,-12 50,-10', 6, cC, { opacity: .9 }),
    museau: ell(200, 168, 36, 26, cC, 6) + ovale(188, 168, 6.5, 10, f) + ovale(212, 168, 6.5, 10, f) + rond(196, 158, 4, '#fff', { opacity: .6 })
      + bouche(200, 200, 'grand', 1.15),
    objet: goutte(318, 140, 20) + goutte(342, 176, 50, .8) + goutte(86, 250, -30, .9) + goutte(60, 300, -60, .7) + goutte(352, 280, 40, .8)
      + eclat(80, 150, 8, '#fff', 3.5) + eclat(330, 76, 6, '#fff', 3) }); });

// ───────────────────────── LE CANARD (COLVERT) ─────────────────────────
// Un canard colvert, qui nage sur une vaguelette, de profil : la tête vert bouteille qui brille, le collier blanc, le
// poitrail brun-roux, le corps gris, la bande bleue sur l'aile, le bec jaune, les plumes noires de la queue en boucle.
// Il lance un joyeux « coin, coin ! ».
ami('canard-2', () => { const v = '#1F8A5B', vF = '#156B46', vC = '#3FC48A', ro = '#9A5434', roF = '#6E3A22', roC = '#BC7550', gr = '#C9CCD6', grF = '#9EA3B3', grC = '#E3E6EE', nr = '#2F2B36', bl = '#3F6FD8', blC = '#7FA6F2', j = '#FFC930', jF = '#E0A01C', eau = '#7FD0F5', eauF = '#4FB0E0';
  // la vaguelette
  const vague = path('M22,338 Q46,322 70,338 T118,338 T166,338 T214,338 T262,338 T310,338 T358,338 L366,344 C356,372 30,374 18,344 Z', eau, 6) + ligne('M60,354 q16,-8 32,0 M190,358 q16,-8 32,0 M296,352 q16,-8 32,0', 4, '#fff')
    + [[350, 300, 30], [372, 318, 60], [334, 280, 0]].map(([x, y, a]) => tourne(path(`M${x},${y - 9} C${x + 5},${y - 3} ${x + 6},${y + 1} ${x + 6},${y + 4} C${x + 6},${y + 9} ${x - 6},${y + 9} ${x - 6},${y + 4} C${x - 6},${y + 1} ${x - 5},${y - 3} ${x},${y - 9} Z`, eau, 3.5), a, x, y)).join('');
  // le corps : le gris, le poitrail brun-roux, le croupion noir et ses plumes en boucle
  const CORPS = 'M70,252 C66,206 104,184 150,186 C200,188 240,206 290,206 C324,206 352,214 364,238 C374,268 350,312 300,326 C240,342 130,342 96,320 C78,306 72,280 70,252 Z';
  const corps = forme(CORPS, gr, tache('M60,180 C120,180 150,220 152,262 C154,300 130,330 100,340 L40,340 L40,180 Z', ro) + ligne('M76,228 q10,-24 36,-30', 5, roC)
      + tache('M300,190 L400,190 L400,340 L300,340 C320,300 322,240 300,190 Z', nr)
      + ligne('M170,300 q30,6 60,0 M190,316 q30,6 60,0 M160,284 q20,4 40,0', 3, grF))
    + path('M340,214 C352,190 372,182 382,194 C370,196 362,204 358,216 Z', nr, 4.5) + path('M330,208 C336,182 352,170 364,178 C352,184 346,194 344,208 Z', nr, 4.5);
  // l'aile repliée, en plumes, sa bande bleue bordée de blanc
  const AILE = 'M162,234 C194,208 268,202 314,212 C336,218 352,224 364,218 C358,242 336,262 302,274 C258,288 196,286 172,272 C154,262 150,244 162,234 Z';
  const aile = forme(AILE, '#BDB6AC', ligne('M178,248 Q232,236 300,228 M190,264 Q240,256 296,246', 3.5, '#958E84')
    + tache('M224,262 C258,260 300,250 338,232 L350,246 C312,268 268,280 228,280 Z', bl)
    + ligne('M224,262 C258,260 300,250 338,232', 4, '#fff') + ligne('M228,280 C268,280 312,268 350,246', 4, '#fff') + ligne('M250,268 q24,-4 48,-14', 3, blC)
    + ligne('M178,226 Q230,212 290,214', 5, '#E3DDD4', { opacity: .8 }));
  // la tête verte qui brille, le collier blanc, le bec jaune (un peu ouvert : coin, coin !)
  const tete = forme('M78,214 C64,188 68,166 80,150 L128,150 C136,176 136,198 130,220 Z', v, tache('M70,200 L134,200 L134,214 L70,214 Z', '#fff'))
    + ligne('M70,200 Q100,208 132,200', 3.5) + ligne('M72,214 Q100,222 132,214', 3.5)
    + forme(dEll(108, 110, 62, 56), v, ligne('M70,84 Q90,60 126,58', 10, vC, { opacity: .85 }) + rond(150, 84, 6, vC, { opacity: .8 }) + ligne('M60,140 q20,18 50,22', 5, vF, { opacity: .6 }))
    + path('M52,106 C32,100 12,102 0,112 C-4,120 2,128 14,128 C28,128 42,124 54,120 Z', j, 5) + path('M54,124 C42,136 24,146 12,144 C10,136 18,130 30,128 Z', jF, 4.5)
    + rond(14, 112, 2.4, T)
    + rond(98, 98, 15, vC) + oeil(98, 98, 10.5) + joue(118, 124) + ligne('M84,76 q14,-8 28,0', 4, vF);
  return vague + g(corps + aile, 'translate(13 0) scale(.9 1)') + tete
    + ligne('M-6,92 l-14,-8 M-4,110 l-18,2 M0,74 l-8,-14', 4.5)
    + eclat(200, 150, 8, '#fff', 3.5) + eclat(250, 120, 5.5, '#fff', 3); });

// ───────────────────────── L'ABEILLE ─────────────────────────
// Une abeille ronde, jaune et noire (les rayures bien bordées), deux paires d'ailes transparentes bleutées, deux antennes ;
// elle arrive sur une grande fleur rose qu'elle butine, les pattes chargées de boules de pollen ; à côté, un petit pot de
// miel qui coule. (Rien à voir avec le bourdon, tout rond et poilu : elle a une tête bien à part, des rayures nettes, un dard.)
ami('abeille-2', () => { const j = '#FFD23F', jC = '#FFF0A8', nr = '#2E2A33', nrC = '#5A5462', aile = '#DDF2FF', aileF = '#8CC6EA', po = '#F7922E', poF = '#D2701A', rose = '#F27CA8', roseF = '#D75890', roseC = '#FBB6D0', mi = '#F5B335', miC = '#FFE08A';
  // la fleur, à gauche : une tige, deux feuilles, de grands pétales roses, le cœur jaune
  const FX = 116, FY = 216;
  const fleurG = baton(`M134,374 C130,330 124,290 ${FX},${FY + 20}`, 8, '#5DBB63', 4) + feuille([131, 344], [76, 318], 22) + feuille([128, 316], [178, 290], 18)
    + [0, 72, 144, 216, 288].map(a => tourne(forme(dEll(FX, FY - 40, 27, 38), rose, ligne(`M${FX},${FY - 14} V${FY - 62}`, 3, roseF) + ligne(`M${FX - 14},${FY - 58} q8,-12 20,-12`, 4.5, roseC)), a + 36, FX, FY)).join('')
    + circ(FX, FY, 28, '#FFE04F', 5.5) + [[-10, -10], [6, -12], [-2, 4], [12, 4], [-14, 6], [0, 16]].map(([x, y]) => rond(FX + x, FY + y, 3, '#E0A01C')).join('');
  // le petit pot de miel, en bas à droite, et sa cuillère en bois
  const pot = forme('M300,320 C296,304 308,296 334,296 C360,296 372,304 368,320 C376,340 370,366 352,372 L316,372 C298,366 292,340 300,320 Z', '#F2D9A8', ligne('M298,336 h72', 8, '#E0B878') + ligne('M310,316 q-6,18 0,40', 6, '#fff', { opacity: .5 }))
    + ell(334, 300, 32, 9, '#D9B377', 5)
    + tourne(rect(328, 248, 10, 52, 4, '#C98A4A', 4.5) + ell(333, 248, 12, 10, '#C98A4A', 4.5) + ligne('M322,244 h22 M322,252 h22', 2.5, '#8A5A2E'), 24, 333, 300)
    + path('M306,300 C308,290 360,290 362,300 C362,310 356,318 350,312 C346,324 340,326 338,314 C332,322 322,322 322,312 C314,316 304,310 306,300 Z', mi, 4.5)
    + path('M350,312 q4,18 -2,26 q-8,-6 -4,-26 Z', mi, 4) + ligne('M318,298 q14,-4 28,-2', 3.5, miC);
  // l'abeille, tournée vers la fleur : l'abdomen rayé (et son dard), le thorax, la tête ; les ailes derrière
  const AB = 'M254,170 C268,132 326,124 354,150 C376,172 370,210 342,224 C310,240 260,226 254,202 C250,190 250,180 254,170 Z';
  const abdomen = forme(AB, j, [284, 312, 340].map(x => tache(`M${x},100 L${x + 15},100 L${x + 9},260 L${x - 6},260 Z`, nr)).join('')
      + [284, 312, 340].map(x => ligne(`M${x},100 L${x - 6},260 M${x + 15},100 L${x + 9},260`, 4)).join('') + ligne('M270,156 Q290,138 320,134', 6, jC))
    + path('M370,182 L394,190 L370,198 Z', nr, 4);
  const ailes = path('M266,150 C246,106 256,60 288,54 C318,50 322,98 284,148 Z', aile, 5, { 'fill-opacity': .85 }) + ligne('M274,138 C270,110 276,84 290,70', 3, aileF)
    + path('M294,154 C300,114 326,86 350,94 C372,104 356,140 306,158 Z', aile, 5, { 'fill-opacity': .85 }) + ligne('M304,148 C316,126 332,110 348,106', 3, aileF);
  const thorax = circ(240, 194, 28, nr) + ligne('M226,180 q8,-8 18,-6 M228,204 q10,4 20,-2', 3, nrC);
  // les pattes : celles de devant tiennent un pétale, celles de derrière portent leurs boules de pollen
  const pattes = ligne('M226,214 L206,226 L190,222 M240,222 L236,244 L226,256 M256,214 L276,236 L280,254', 6)
    + circ(226, 258, 11, po, 4.5) + circ(282, 258, 12, po, 4.5) + rond(222, 254, 3, '#FFD08A') + rond(278, 253, 3, '#FFD08A') + ligne('M220,262 l4,-6 M276,264 l5,-6', 2.5, poF);
  const tete = forme(dEll(192, 158, 46, 43), j, ligne('M162,134 Q176,120 196,118', 6, jC))
    + baton('M178,120 C168,94 152,80 136,78', 3.5, nr, 2.5) + circ(134, 76, 7, nr, 3.5) + baton('M204,118 C210,90 222,74 238,68', 3.5, nr, 2.5) + circ(240, 66, 7, nr, 3.5)
    + yeux(186, 158, 18, 9.5) + joues(186, 176, 31, 10, 6.5) + bouche(184, 178, 'o', .7);
  // (les deux ailes de l'autre côté, un peu en arrière)
  const ailesLoin = tourne(path('M266,150 C246,106 256,60 288,54 C318,50 322,98 284,148 Z', '#C4E4F7', 5, { 'fill-opacity': .9 }) + path('M294,154 C300,114 326,86 350,94 C372,104 356,140 306,158 Z', '#C4E4F7', 5, { 'fill-opacity': .9 }), 24, 250, 180);
  return fleurG + pot + ailesLoin + ailes + pattes + abdomen + thorax + tete
    + ligne('M380,140 q10,8 10,20 M384,118 q18,12 18,34', 4) + eclat(60, 118, 8, '#fff', 3.5) + eclat(268, 300, 6, '#fff', 3); });

module.exports = L;

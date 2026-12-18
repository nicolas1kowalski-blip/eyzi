// LA SAVANE ET LA JUNGLE (lot 04) : la lionne, le lionceau, l'éléphanteau, le guépard, la gazelle, le suricate, le phacochère,
// le chimpanzé, le fennec, la panthère noire, l'orang-outan.
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur, clair, fonce,
  yeux, joues, bouche, CORPS_BETE, pm, nez, tuyau, oeil, joue } = A;

// ───────────────────────── LES AIDES DU LOT ─────────────────────────
// La bête assise de dessins.js, avec quelques libertés de plus (comme dans le lot de la forêt) : la tête peut pencher (penche),
// chaque bras se dessine à part (brasG, brasD), un collier passe sous le menton (cou), un objet se glisse entre le ventre et
// les pattes (devant), le corps et la tête peuvent changer de forme (corps, tete), le ventre aussi (ventre).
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
// un trait épais bordé de sombre, à bouts ronds (une tige, un manche)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// les coussinets roses d'une patte vue de dessous (x, y : le gros coussinet)
const coussinets = (x, y, k = 1, c = '#F9A8B8') => rond(x, y + 2 * k, 6.5 * k, c) + rond(x - 9 * k, y - 8 * k, 3.6 * k, c) + rond(x, y - 11 * k, 3.6 * k, c) + rond(x + 9 * k, y - 8 * k, 3.6 * k, c);
// une goutte d'eau (la pointe en haut), tournée de a degrés
const goutte = (x, y, r, a = 0, c = '#7FD0F5') => tourne(path(`M${x},${n(y - r * 1.6)} q${n(r * 1.2)},${n(r * 1.4)} 0,${n(r * 2.4)} q${n(-r * 1.2)},${n(-r)} 0,${n(-r * 2.4)} Z`, c, 4) + rond(x - r * .3, y + r * .2, r * .28, '#fff', { opacity: .8 }), a, x, y);
// des moustaches : trois poils de chaque côté du museau (x, y : le départ à droite ; l : leur longueur)
const moustaches = (x, y, l = 38, w = 3, c = T) => deux(() => ligne(`M${400 - x},${y - 6} l${-l},${-8} M${400 - x},${y + 1} l${-l - 2},0 M${400 - x},${y + 8} l${-l},${8}`, w, c));
// de petites taches rondes (pts : [x, y, r] ou [x, y] avec le rayon r par défaut)
const points = (pts, c, r = 4.5) => pts.map(([x, y, rr]) => rond(x, y, rr ?? r, c)).join('');
// une touffe d'herbe sèche de la savane (x, y : sa base), k : sa taille
const herbe = (x, y, k = 1, c = '#9CC24A', cf = '#6E9A2E') => place(path('M-22,0 C-24,-14 -30,-26 -38,-34 C-22,-30 -14,-20 -10,-10 C-12,-26 -10,-42 -2,-54 C4,-40 6,-24 4,-10 C10,-24 20,-32 34,-36 C26,-24 20,-12 20,0 Z', c, 5)
  + ligne('M-12,-4 C-12,-16 -8,-28 -2,-40 M8,-4 C12,-14 18,-22 26,-28', 3, cf), x, y, k);

// Les formes allongées qui suivent une courbe (une queue, une trompe) : une suite de courbes de Bézier [[p0, p1, p2, p3], …],
// et la largeur larg(t) le long de la courbe (t de 0 au départ à 1 au bout).
const bez = ([a, b, c, d], t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
function leLong(segs, larg, k = 24) {
  const pts = []; segs.forEach((sg, i) => { for (let j = i ? 1 : 0; j <= k; j++) pts.push(bez(sg, j / k)); });
  const N = pts.length - 1, G = [], D = [];
  pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2;
    G.push([q[0] - dy / l * h, q[1] + dx / l * h]); D.push([q[0] + dy / l * h, q[1] - dx / l * h]); });
  return { pts, G, D, N };
}
const P = ([x, y]) => `${n(x)},${n(y)}`;
// une forme lisse et effilée qui suit la courbe ; « rond » arrondit aussi le départ
function effile(segs, larg, rond = false) {
  const { G, D, N } = leLong(segs, larg), rc = n(larg(1) / 2), r0 = n(larg(0) / 2);
  return 'M' + G.map(P).join(' L') + ` A${rc},${rc} 0 0 0 ${P(D[N])} L` + D.slice().reverse().map(P).join(' L') + (rond ? ` A${r0},${r0} 0 0 0 ${P(G[0])}` : '') + ' Z';
}
// le contour d'une queue touffue : des bosses tous les « pas » points, le bout arrondi
function touffue(segs, larg, pas = 4, gonfle = .7) {
  const { G, D, N } = leLong(segs, larg);
  const bosses = (E, de, a, sens) => { let d = ''; for (let i = de + sens * pas; sens > 0 ? i <= a : i >= a; i += sens * pas) { const p = E[i - sens * pas], q = E[i], r = n(Math.hypot(q[0] - p[0], q[1] - p[1]) * gonfle); d += ` A${r},${r} 0 0 0 ${P(q)}`; } return d; };
  const rc = n(larg(1) / 2);
  return 'M' + P(G[0]) + bosses(G, 0, N, 1) + ` A${rc},${rc} 0 0 0 ${P(D[N])}` + bosses(D, N, 0, -1) + ' Z';
}
// un trait qui suit la même courbe, décalé de « dec » (en part de la demi-largeur : -1 à 1), de t0 à t1
function meche(segs, larg, dec, t0, t1, w = 4, c = T) {
  const { pts, N } = leLong(segs, larg); const L2 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2 * dec;
    L2.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); }
  return ligne('M' + L2.map(P).join(' L'), w, c);
}
// des traits EN TRAVERS de la courbe aux endroits ts (les plis d'une trompe, les anneaux d'une queue), sur k de la largeur
function travers(segs, larg, ts, k = .8, w = 3.5, c = T, bombe = .25) {
  const { pts, N } = leLong(segs, larg); let d = '';
  for (const t of ts) { const i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, h = larg(i / N) / 2 * k, [x, y] = pts[i];
    d += `M${n(x - uy * h)},${n(y + ux * h)} Q${n(x + ux * h * bombe)},${n(y + uy * h * bombe)} ${n(x + uy * h)},${n(y - ux * h)} `; }
  return ligne(d, w, c);
}
// tout ce qui est au-delà du point t d'une courbe (pour colorer le bout d'une queue, découpé dans sa forme)
function auBout(segs, larg, t) {
  const { pts, N } = leLong(segs, larg), i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, [x, y] = pts[i];
  return `M${n(x - uy * 300)},${n(y + ux * 300)} L${n(x + uy * 300)},${n(y - ux * 300)} L${n(x + uy * 300 + ux * 400)},${n(y - ux * 300 + uy * 400)} L${n(x - uy * 300 + ux * 400)},${n(y + ux * 300 + uy * 400)} Z`;
}
// un bande en travers, entre t0 et t1 (un anneau de queue), à découper dans la forme
function anneau(segs, larg, t0, t1) {
  const { pts, N } = leLong(segs, larg), i0 = Math.round(t0 * N), i1 = Math.round(t1 * N), H = [], B = [];
  for (let i = i0; i <= i1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = 60;
    H.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); B.push([pts[i][0] + dy / l * h, pts[i][1] - dx / l * h]); }
  return 'M' + H.map(P).join(' L') + ' L' + B.reverse().map(P).join(' L') + ' Z';
}
// ne garder d'un dessin que ce qui tombe HORS d'une forme (une oreille qui passe devant un bras, mais derrière la tête)
let _hors = 0;
const hors = (d, dedans) => { const id = 'h' + (++_hors); return `<clipPath id="${id}"><path d="M-200,-200 H600 V600 H-200 Z ${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${dedans}</g>`; };
// le pompon de poils au bout d'une queue de lion (x, y : là où il s'attache ; a : son angle, 0 = vers le haut)
const pompon = (x, y, a = 0, k = 1, c = '#5A3A26', cf = '#8A5E3E') => tourne(place(path('M-8,6 C-20,0 -25,-16 -19,-28 Q-15,-37 -8,-31 Q-7,-45 2,-41 Q11,-45 11,-33 Q19,-37 21,-26 C24,-12 18,2 8,6 Q0,10 -8,6 Z', c, 5)
  + ligne('M-7,0 q-6,-12 -4,-24 M4,0 q1,-14 4,-26', 3, cf), x, y, k), a, x, y);

// ───────────────────────── LA LIONNE ─────────────────────────
// Toute dorée et sans crinière, les oreilles rondes au revers sombre, le museau et le menton crème ; assise bien droite, les
// pattes avant croisées l'une sur l'autre, la tête un peu penchée, les paupières mi-closes ornées de grands cils : douce et
// tranquille, elle sourit à peine. Sa longue queue au pompon brun se relève derrière elle.
ami('lionne', () => { const c = '#E3A64E', f = '#B97A34', fC = '#D2913E', cr = '#FBEBCF', crF = '#E5C79A', brun = '#5A3A26', nz = '#C9776A';
  const segQ = [[[250, 342], [300, 362], [344, 344], [346, 302]], [[346, 302], [348, 278], [340, 262], [330, 252]]];
  const largQ = t => 16 - 4 * t;
  const queue = forme(effile(segQ, largQ), c, meche(segQ, largQ, .45, .05, .92, 4, f)) + pompon(330, 254, -42, 1.05, brun);
  const TETE_LI = 'M200,58 C258,58 296,94 296,140 C296,158 292,172 286,182 Q300,188 306,202 Q292,200 282,204 C266,220 236,228 200,228 C164,228 134,220 118,204 Q108,200 94,202 Q100,188 114,182 C108,172 104,158 104,140 C104,94 142,58 200,58 Z';
  const oreille = () => forme(dEll(126, 86, 25, 23), c, tache('M96,64 Q126,50 156,64 L156,76 Q126,64 96,78 Z', brun) + rond(128, 92, 13, cr)) + ligne('M120,96 q6,-6 14,-4', 3, crF);
  // l'œil doux : la paupière mi-close (couleur du pelage) et ses grands cils
  const oeilDoux = (x, y, r, s) => rond(x, y, r, T) + rond(x + r * .3, y + r * .22, r * .3, '#fff') + rond(x - r * .38, y + r * .52, r * .15, '#fff')
    + tache(`M${n(x - r - 3)},${n(y - r * .3)} Q${x},${n(y - r * 1.02)} ${n(x + r + 3)},${n(y - r * .3)} L${n(x + r + 3)},${n(y - r - 5)} L${n(x - r - 3)},${n(y - r - 5)} Z`, c)
    + ligne(`M${n(x - r - 2)},${n(y - r * .3)} Q${x},${n(y - r * 1.02)} ${n(x + r + 2)},${n(y - r * .3)}`, 4.5)
    + ligne(`M${n(x - s * (r + 1))},${n(y - r * .34)} l${-s * 9},-4 M${n(x - s * (r - 3))},${n(y - r * .66)} l${-s * 8},-9 M${n(x - s * (r - 9))},${n(y - r * .78)} l${-s * 4},-10`, 3.5);
  const doigts = (x, y) => ligne(`M${x - 7},${y - 3} v8 M${x + 2},${y - 4} v9`, 3, f);
  return bete2({ c, c2: cr, ty: 140, sansVisage: true, penche: 6,
    queue,
    surCorps: tache('M150,216 Q200,240 250,216 L242,262 Q200,282 158,262 Z', cr) + ligne('M140,296 q-8,26 8,48 M260,296 q8,26 -8,48', 4, f),
    ventre: ovale(200, 312, 40, 46, cr),
    pieds: deux(() => ell(150, 360, 30, 15, c) + doigts(146, 362) + ligne('M158,357 v8', 3, f)),
    // les pattes avant bien droites, la droite posée avec grâce sur la gauche
    brasG: tuyau('M162,250 C158,284 162,318 176,338', 22, c) + ell(180, 346, 19, 12, c, 6) + doigts(178, 348),
    brasD: tuyau('M238,250 C244,288 234,318 214,332', 22, c) + ell(208, 336, 19, 12, c, 6) + doigts(206, 338),
    oreilles: deux(oreille),
    tete: TETE_LI,
    masque: ovale(156, 120, 12, 6, cr) + ovale(244, 120, 12, 6, cr) + ovale(160, 166, 20, 8, cr) + ovale(240, 166, 20, 8, cr)
      + ovale(178, 194, 29, 21, cr) + ovale(222, 194, 29, 21, cr) + ovale(200, 218, 24, 14, cr)
      + ligne('M178,80 q22,-10 44,0 M186,92 q14,-6 28,0', 4, fC) + ligne('M120,146 q-6,12 -4,24 M280,146 q6,12 4,24', 4, fC) + ligne('M104,196 l-10,4 M296,196 l10,4', 3.5, f),
    sousVisage: oeilDoux(160, 146, 12, 1) + miroir(oeilDoux(160, 146, 12, 1)) + joues(200, 172, 64, 13, 8),
    museau: path('M183,168 h34 q5,0 2,5 l-13,13 q-6,5 -12,0 l-13,-13 q-3,-5 2,-5 Z', nz, 4) + rond(193, 172, 3, '#fff', { opacity: .75 })
      + ligne('M200,186 v8', 4) + bouche(200, 194, 'chat', .95)
      + [[172, 190], [182, 198], [170, 204]].map(([x, y]) => rond(x, y, 2.4, f) + rond(400 - x, y, 2.4, f)).join('')
      + moustaches(250, 198, 26, 2.6),
    objet: herbe(96, 370, .85) + ligne('M360,226 q14,6 18,22 M356,206 q24,6 32,32', 4.5) + eclat(312, 110, 8, '#fff', 3) + eclat(84, 230, 6, '#fff', 3) }); });

// ───────────────────────── LE LIONCEAU ─────────────────────────
// Fauve clair, tout rond, de grandes oreilles rondes, un petit toupet de poils sur le haut de la tête (mais pas de crinière),
// des petites taches sur le front et les pattes ; il joue avec le bout de sa propre queue : une grosse patte levée, les
// coussinets roses en l'air, prête à l'attraper.
ami('lionceau', () => { const c = '#EEC680', f = '#C99248', ta = '#D9A55C', cr = '#FFF4DE', crF = '#EBD3AA', brun = '#7A4E2E', rose = '#F7A9B6', nz = '#D98A7A';
  const segQ = [[[156, 352], [120, 368], [82, 370], [66, 356]], [[66, 356], [54, 346], [54, 330], [62, 320]]];
  const largQ = t => 15 - 3 * t;
  const queue = forme(effile(segQ, largQ), c, meche(segQ, largQ, -.45, .05, .9, 3.5, f)) + pompon(64, 320, 22, .95, brun);
  const toupet = tache('M186,66 C182,54 188,44 196,48 C198,38 210,36 212,46 C218,40 228,46 222,58 L218,72 L188,72 Z', c)
    + ligne('M186,66 C182,54 188,44 196,48 C198,38 210,36 212,46 C218,40 228,46 222,58', 5) + ligne('M200,50 q1,6 -1,12 M211,50 q0,6 -3,11', 3, f);
  // les yeux grands ouverts, qui guettent le pompon de la queue (en bas à gauche)
  const guette = (x, y) => circ(x, y, 15, '#fff', 4.5) + rond(x - 4, y + 4, 9.5, T) + rond(x - 1, y + .5, 3.4, '#fff') + rond(x - 7, y + 7, 1.6, '#fff');
  const grossePatte = (x, y) => circ(x, y, 21, c, 6) + ligne(`M${x - 9},${y + 8} v9 M${x},${y + 10} v9 M${x + 9},${y + 8} v9`, 3, f);
  return bete2({ c, c2: cr, ty: 142, trx: 104, try: 86, sansVisage: true, penche: -8,
    queue,
    corps: 'M132,302 C128,244 162,222 200,222 C238,222 272,244 268,302 C268,350 240,366 200,366 C160,366 132,350 132,302 Z',
    ventre: ovale(200, 312, 44, 46, cr) + points([[186, 296, 3.5], [214, 304, 3.5], [196, 326, 3.5]], crF),
    surCorps: points([[148, 290], [140, 316], [256, 286], [262, 316], [250, 340]], ta),
    pieds: deux(() => ell(152, 356, 36, 19, c) + ligne('M134,352 v10 M148,354 v11 M162,354 v10', 3.5, f) + points([[150, 342, 3.5]], ta)),
    // la patte levée, ses coussinets bien roses vers nous ; l'autre posée par terre
    brasG: '',
    brasD: tuyau('M248,258 C256,288 254,312 246,328', 24, c) + points([[252, 290, 4]], ta) + grossePatte(244, 336),
    oreilles: deux(() => forme(dEll(118, 78, 31, 30), c, rond(120, 82, 18, cr) + tache('M84,52 Q118,36 152,52 L152,62 Q118,48 84,64 Z', f))),
    masque: points([[172, 92, 4.5], [186, 84, 4], [200, 82, 4.5], [214, 84, 4], [228, 92, 4.5], [180, 104, 3.5], [200, 98, 3.5], [220, 104, 3.5]], ta)
      + ovale(178, 196, 31, 22, cr) + ovale(222, 196, 31, 22, cr) + ovale(200, 222, 24, 14, cr)
      + ligne('M112,160 q-4,16 2,30 M288,160 q4,16 -2,30', 4, ta),
    sousVisage: toupet + guette(158, 142) + guette(242, 142) + joues(200, 170, 64, 13, 8),
    museau: path('M185,170 h30 q5,0 2,5 l-11,11 q-6,5 -12,0 l-11,-11 q-3,-5 2,-5 Z', nz, 4) + rond(194, 174, 2.8, '#fff', { opacity: .75 })
      + ligne('M200,187 v5', 4) + bouche(200, 192, 'chat', .9) + path('M190,196 q-5,13 4,15 q9,1 6,-13 Z', '#F77E93', 3.5) + ligne('M195,200 l1,6', 2.5, '#D9566E')
      + [[172, 192], [182, 200], [170, 206]].map(([x, y]) => rond(x, y, 2.4, f) + rond(400 - x, y, 2.4, f)).join('') + moustaches(252, 198, 24, 2.6),
    objet: tuyau('M156,258 C130,256 104,248 88,232', 23, c) + points([[128, 254, 4]], ta) + circ(80, 222, 23, c, 6) + coussinets(80, 225, 1.15, rose)
      + ligne('M34,318 q-10,-8 -10,-22 M40,296 q-4,-10 0,-20 M94,300 q8,-4 10,-14', 4.5) + eclat(322, 92, 8, '#fff', 3) + eclat(300, 230, 6, '#fff', 3) }); });

// ───────────────────────── L'ÉLÉPHANTEAU ─────────────────────────
// Un bébé éléphant gris clair, petit et tout rond, de grandes oreilles rosées qui battent de joie, une touffe de poils sur le
// haut du crâne ; il lève sa petite trompe bien haut et fait jaillir une fontaine de gouttes. Des ongles clairs à ses pieds.
ami('elephanteau', () => { const c = '#BCC3CF', f = '#8E97A8', cl = '#D9DEE6', rose = '#F7B8C8', roseF = '#E48FA8', ongle = '#FFF8EC', poil = '#5E6574';
  const OREILLE = 'M128,118 C100,84 44,84 24,124 C6,164 22,224 60,248 C88,264 118,254 130,226 Z';
  const oreille = () => forme(OREILLE, c, tache('M120,130 C98,104 58,104 42,134 C28,166 40,210 68,230 C90,242 110,234 118,214 Z', rose)
    + ligne('M56,140 q20,-6 36,6 M50,178 q24,-4 40,10 M64,214 q18,0 30,-8', 3.5, roseF)) + ligne('M28,150 q-4,20 2,38', 3.5, f);
  // la trompe : elle descend du milieu du visage, se courbe vers la droite et remonte en l'air
  const segT = [[[200, 168], [198, 204], [214, 230], [246, 228]], [[246, 228], [284, 224], [302, 190], [296, 150]]];
  const largT = t => 38 - 16 * t;
  const trompe = forme(effile(segT, largT), c, meche(segT, largT, .55, .05, .95, 9, cl)) + travers(segT, largT, [.18, .3, .42, .54, .66, .78], .7, 3.2, f)
    + ell(296, 148, 12.5, 6.5, '#9AA2B0', 4.5) + rond(291, 148, 2.6, T) + rond(301, 148, 2.6, T);
  const ongles = (x, y) => [-1, 0, 1].map(k => path(`M${x + k * 11 - 5},${y} q5,-8 10,0 Z`, ongle, 3)).join('');
  const JB = 'M154,282 C146,316 146,346 148,366 L190,366 C192,344 192,314 188,282';
  const jambe = () => tache(JB + ' Z', c) + ligne(JB, 8) + ongles(169, 365) + ligne('M152,326 q16,6 34,0 M152,336 q16,6 34,0', 3, f);
  const touffe = path('M196,70 C186,58 182,44 188,30 C196,40 200,54 202,68 Z', poil, 4) + path('M202,70 C206,52 216,40 230,36 C226,50 218,62 208,72 Z', poil, 4) + path('M192,72 C180,66 168,66 160,72 C170,76 180,78 192,76 Z', poil, 4);
  return bete2({ c, c2: cl, ty: 148, trx: 90, try: 82, ecart: 44, r: 11.5, dy: -6, dj: 22, ej: 18,
    queue: tuyau('M262,332 C284,340 298,330 300,312', 6, c) + path('M300,312 C292,304 294,290 302,284 C312,292 312,304 304,314 Z', poil, 4),
    corps: 'M138,300 C134,246 166,224 200,224 C234,224 266,246 262,300 C262,350 236,366 200,366 C164,366 138,350 138,300 Z',
    ventre: ovale(200, 262, 34, 26, cl) + ligne('M146,262 q-6,14 -4,30 M254,262 q6,14 4,30', 3.5, f),
    pieds: deux(() => ell(136, 358, 30, 15, c) + ongles(136, 372)),
    brasG: jambe(), brasD: miroir(jambe()),
    oreilles: deux(oreille),
    masque: ligne('M176,86 q24,-10 48,0 M184,98 q16,-6 32,0', 3.5, f) + ovale(152, 118, 18, 8, cl) + ovale(248, 118, 18, 8, cl),
    sousVisage: touffe,
    museau: path('M166,200 q8,14 22,10 Z', '#8F2437', 4) + trompe,
    objet: forme('M290,144 C288,124 282,108 270,96 Q284,88 294,100 Q302,84 318,86 Q330,90 324,102 C312,112 304,126 302,144 Z', '#8FD6F7', ligne('M292,136 C290,122 286,112 280,104 M308,98 q6,-6 12,-4', 3.5, '#fff', { opacity: .8 }), 5)
      + goutte(262, 82, 7, -34) + goutte(290, 66, 8, -8) + goutte(322, 64, 7.5, 18) + goutte(344, 92, 6.5, 40) + goutte(272, 54, 5, -20) + goutte(342, 58, 4.5, 30)
      + eclat(86, 282, 7, '#fff', 3) }); });

// ───────────────────────── LE GUÉPARD ─────────────────────────
// Jaune doré couvert de petites taches noires pleines, deux « larmes » noires qui descendent du coin des yeux jusqu'à la
// bouche, la tête petite et ronde, le museau blanc ; le plus rapide de la savane vient de gagner la course : il fait un clin
// d'œil et montre fièrement sa médaille d'or. Sa longue queue annelée au bout blanc se relève derrière lui.
ami('guepard', () => { const c = '#F4C55A', f = '#D99E36', b = '#FFF9EA', noir = '#2E2628', or = '#FFD23F', orF = '#E0A21C', rouge = '#E0393E', bleu = '#3F7FD9';
  const segQ = [[[250, 344], [306, 360], [350, 330], [344, 286]], [[344, 286], [338, 248], [346, 222], [362, 208]]];
  const largQ = t => 17 - 4 * t;
  const QG = effile(segQ, largQ);
  const queue = path(QG, c) + decoupe(QG, points([[270, 352, 4], [292, 356, 4], [316, 350, 4], [334, 336, 4], [342, 316, 3.5]], noir)
    + [[.58, .64], [.7, .76], [.82, .88]].map(([a, z]) => tache(anneau(segQ, largQ, a, z), noir)).join('') + tache(auBout(segQ, largQ, .93), b)) + path(QG, 'none');
  const taches = [[146, 236], [162, 226], [238, 226], [254, 236], [142, 262], [258, 262], [150, 290, 4], [250, 290, 4], [140, 320], [260, 320], [150, 344, 4], [250, 344, 4], [166, 248, 3.5], [234, 248, 3.5]];
  const medaille = ligne('M168,222 L196,282 M232,222 L204,282', 15, T) + ligne('M168,222 L196,282', 8, rouge) + ligne('M232,222 L204,282', 8, bleu)
    + circ(200, 296, 20, or, 5) + circ(200, 296, 13, 'none', 3, { stroke: orF }) + etoile(200, 297, 8, '#FFF1A8', 2.5) + rond(191, 287, 3, '#fff', { opacity: .85 });
  return bete2({ c, c2: b, ty: 142, trx: 92, try: 80, ecart: 38, dy: 0, yeux: 'clin', dj: 22, ej: 22, penche: -5,
    queue,
    ventre: tache('M152,216 Q200,236 248,216 L240,262 Q200,276 160,262 Z', b) + ovale(200, 318, 38, 42, b),
    surCorps: points(taches, noir),
    pieds: deux(() => ell(156, 358, 30, 16, c) + points([[144, 352, 3.5], [166, 350, 3.5]], noir) + ligne('M150,362 v6 M160,362 v6', 3, f)),
    cou: medaille,
    brasG: patte(c, '', points([[132, 278, 4], [140, 298, 3.5], [128, 306, 3]], noir)),
    // la patte droite remonte vers la médaille, comme pour la montrer
    brasD: tuyau('M248,258 C262,284 248,300 226,302', 20, c) + points([[256, 276, 4]], noir) + circ(220, 302, 14, c, 6) + ligne('M212,296 l-4,4 M214,306 l-4,2', 3, f),
    oreilles: deux(() => forme(dEll(122, 86, 21, 20), c, tache('M96,66 Q122,54 148,68 L148,80 Q122,68 96,82 Z', noir) + rond(124, 92, 11, b))),
    masque: points([[150, 98], [168, 86], [188, 80, 4], [212, 80, 4], [232, 86], [250, 98], [138, 120], [262, 120], [178, 102, 3.5], [222, 102, 3.5], [200, 94, 3.5], [124, 146], [276, 146], [130, 172, 4], [270, 172, 4], [160, 116, 3], [240, 116, 3]], noir)
      + ovale(160, 158, 18, 7, b) + ovale(240, 158, 18, 7, b) + ovale(200, 196, 42, 28, b)
      + deux(() => tache('M166,150 C174,144 182,148 182,156 C182,172 186,186 192,200 C184,194 174,180 170,164 C168,158 164,154 166,150 Z', noir)),
    museau: path('M188,166 h24 q4,0 1,4 l-10,9 q-3,3 -6,0 l-10,-9 q-3,-4 1,-4 Z', noir, 3.5) + rond(194, 169, 2.4, '#fff', { opacity: .75 })
      + ligne('M200,180 v6', 3.5) + bouche(200, 189, 'grand', .78) + moustaches(234, 190, 30, 2.6),
    objet: ligne('M98,232 h-26 M104,252 h-38 M98,272 h-24', 5) + eclat(312, 128, 8, '#fff', 3) + eclat(90, 180, 6, '#fff', 3) }); });

// ───────────────────────── LA GAZELLE ─────────────────────────
// Fine et élégante, vue de côté, la tête tournée vers nous : fauve clair, une bande sombre le long du flanc, le ventre blanc,
// deux fines cornes annelées en forme de lyre, de longues oreilles, de grands yeux cernés de blanc et de longs cils ; elle
// trottine sur ses pattes très fines, une patte avant repliée, la petite queue noire qui frétille.
ami('gazelle', () => { const c = '#DDA466', f = '#B57C42', fond = '#B98247', bande = '#6B4428', b = '#FFFBF2', bF = '#E6D8C2', corne = '#6E5A48', corneC = '#A08A74', sab = '#3A2A26', rose = '#F7B6C4';
  const sabot = (x, y, a = 0) => tourne(path(`M${x - 7},${y - 6} h14 l3,12 q-10,5 -20,0 Z`, sab, 4) + ligne(`M${x},${y - 3} v8`, 2.5, '#8A6A58'), a, x, y);
  const jambe = (d, k) => tuyau(d, 11, k);
  // les pattes de l'autre côté (plus sombres)
  const fondJ = jambe('M160,252 L156,290 L146,316 L152,360', fond) + sabot(152, 364, 4) + jambe('M246,248 L248,308 L246,360', fond) + sabot(246, 364);
  const CORPS_G = 'M110,222 C106,192 138,174 182,176 C218,178 246,172 268,186 C292,202 290,236 272,248 C246,262 156,264 128,256 C114,250 110,236 110,222 Z';
  const corps = forme(CORPS_G, c, tache('M100,226 C150,216 240,210 300,218 L300,232 C240,226 150,232 100,242 Z', bande) + tache('M100,242 C150,234 240,228 300,234 V290 H100 Z', b)
    + tache('M100,180 C122,182 132,198 130,222 C124,236 112,240 100,238 Z', b) + ligne('M150,192 q40,-10 84,-6', 4, '#EBC08A') + ligne('M150,252 q30,6 70,4', 3, bF));
  const queue = path('M116,200 C104,192 100,178 106,166 C116,174 122,186 122,196 Z', '#3A2E2A', 5);
  // les pattes de notre côté : l'arrière avec sa cuisse, l'avant repliée qui trottine
  const devant = ligne('M124,216 q-8,28 18,48', 4, f) + jambe('M140,256 L134,290 L122,316 L128,360', c) + sabot(128, 364, 4)
    + jambe('M262,244 L284,282 L268,312', c) + sabot(266, 318, 40);
  // le cou fin, un peu penché vers l'avant, la tête de face
  const cou = tache('M232,214 C238,182 248,154 256,132 L288,136 C282,160 278,186 282,212 Q256,224 232,214 Z', c) + tache('M276,150 C272,170 270,190 272,210 L282,212 C278,188 282,166 287,150 Z', b)
    + ligne('M241,182 C246,164 251,148 256,132 M288,136 C284,154 281,172 280,194', 8);
  const segC = [[[258, 60], [240, 34], [250, 14], [238, -8]]], largC = t => 12 - 6 * t;
  const cornes = deux(() => forme(effile(segC, largC), corne, ligne('M248,56 C240,36 246,18 240,0', 3, corneC)) + travers(segC, largC, [.12, .24, .36, .48, .6, .72], .9, 2.8, '#3E3028', .5), 272);
  const OREILLE = 'M236,82 C214,66 186,58 158,62 C176,84 204,96 232,98 Z';
  const oreilles = deux(() => forme(OREILLE, c, tache('M228,86 C210,76 192,72 174,70 C190,84 208,90 226,92 Z', b) + ligne('M222,82 l-14,-2 M214,88 l-12,-2', 2.5, bF)), 272);
  const TETE_G = 'M272,44 C308,44 334,68 332,100 C330,124 316,140 302,152 Q290,166 272,166 Q254,166 242,152 C228,140 214,124 212,100 C210,68 236,44 272,44 Z';
  const cils = (x, y, s) => ligne(`M${x - s * 10},${y - 9} l${-s * 7},-7 M${x - s * 13},${y - 3} l${-s * 9},-2 M${x - s * 4},${y - 13} l${-s * 2},-9`, 3.5);
  const tete = oreilles + cornes
    + forme(TETE_G, c, tache('M262,46 Q272,42 282,46 L278,100 Q272,106 266,100 Z', f) + ovale(246, 104, 19, 17, b) + ovale(298, 104, 19, 17, b)
      + ovale(272, 150, 24, 17, b) + ligne('M222,80 q8,-14 22,-20 M322,80 q-8,-14 -22,-20', 4, f))
    + yeux(272, 104, 26, 12) + cils(246, 104, 1) + cils(298, 104, -1) + joues(272, 128, 44, 10, 6.5)
    + path('M264,138 h16 q4,0 1,4 l-6,6 q-3,3 -6,0 l-6,-6 q-3,-4 1,-4 Z', '#3A2A26', 3.5) + rond(268, 140, 2, '#fff', { opacity: .7 }) + bouche(272, 154, 'petit', .9);
  return place(fondJ + queue + corps + devant + cou + tourne(tete, -5, 272, 160)
    + herbe(96, 368, .7) + eclat(176, 120, 7, '#fff', 3) + eclat(340, 200, 6, '#fff', 3)
    + ligne('M98,160 q-8,-6 -8,-16 M92,180 q-10,-2 -14,-10', 3.5), 0, 14); });

// ───────────────────────── LE SURICATE ─────────────────────────
// Beige, debout tout droit sur ses pattes arrière au sommet d'un petit tas de sable, les bras le long du corps : il fait le
// guet. Le tour des yeux sombre, le petit museau pointu, de petites oreilles sombres sur les côtés ; ses yeux regardent au
// loin sur le côté. Sa queue fine (au bout sombre) l'aide à tenir en équilibre.
ami('suricate', () => { const c = '#D9BC92', f = '#A8865A', fl = '#C4A274', dk = '#5E4332', cr = '#F5E8CF', crF = '#DCC7A4', sable = '#F2D59A', sableF = '#D9B16A', nz = '#3A2A26';
  const tas = path('M92,378 C104,354 150,342 200,342 C252,342 300,354 312,378 Q200,392 92,378 Z', sable) + ligne('M120,368 q16,-8 30,-8 M244,358 q20,2 34,12', 4, sableF) + rond(150, 376, 3.5, sableF) + rond(262, 374, 3, sableF);
  const queue = tuyau('M232,334 C270,346 304,352 320,338 C332,326 332,310 324,298', 10, c) + tuyau('M327,312 C330,306 328,300 324,296', 10, dk);
  const CORPS_S = 'M200,168 C234,168 252,208 254,260 C256,306 250,340 236,356 L164,356 C150,340 144,306 146,260 C148,208 166,168 200,168 Z';
  const corps = forme(CORPS_S, c, tache('M200,192 C220,192 232,222 234,262 C236,302 228,334 216,352 L184,352 C172,334 164,302 166,262 C168,222 180,192 200,192 Z', cr)
    + ligne('M146,222 l16,6 M144,244 l18,6 M144,266 l18,6 M146,288 l16,5 M254,222 l-16,6 M256,244 l-18,6 M256,266 l-18,6 M254,288 l-16,5', 4.5, f)
    + ligne('M188,262 q12,6 24,0 M186,290 q14,6 28,0 M190,318 q10,5 20,0', 3, crF));
  const cuisse = () => forme('M154,312 C144,328 146,350 164,358 L186,358 C190,344 184,326 172,314 C166,310 160,308 154,312 Z', c, ligne('M152,326 q-2,12 6,20', 3.5, f));
  const pied = () => ell(168, 362, 22, 9, fl) + ligne('M154,360 v6 M163,361 v6 M172,361 v6', 2.6, dk);
  const brasS = () => tuyau('M164,210 C150,234 150,262 158,284', 13, c) + ell(160, 290, 9, 8, fl, 4.5) + ligne('M155,295 l-2,5 M160,297 v5 M166,295 l2,5', 2.4, dk);
  const TETE_S = 'M200,50 C246,50 276,80 276,114 C276,142 260,160 240,174 Q220,196 200,208 Q180,196 160,174 C140,160 124,142 124,114 C124,80 154,50 200,50 Z';
  // les yeux, posés sur deux ronds clairs au milieu des taches sombres ; ils regardent sur le côté
  const oeilS = x => rond(x, 122, 14.5, cr) + rond(x + 4, 122, 9.5, T) + rond(x + 7, 118.5, 3.4, '#fff') + rond(x + 1.5, 125.5, 1.6, '#fff');
  const tete = deux(() => circ(128, 124, 13, dk) + rond(130, 125, 5.5, '#8A6A54'))
    + forme(TETE_S, c, tache('M110,150 C140,140 170,150 200,170 C230,150 260,140 290,150 V210 H110 Z', cr)
      + tache('M130,92 C150,58 250,58 270,92 C250,76 150,76 130,92 Z', fl) + ligne('M172,66 q28,-10 56,0', 4, f)
      + deux(() => tourne(ovale(164, 126, 27, 18, dk), 30, 164, 126)) + tache('M191,132 Q200,128 209,132 L206,174 Q200,178 194,174 Z', fl))
    + oeilS(162) + oeilS(238) + joues(200, 154, 58, 11, 7)
    + ell(200, 188, 9.5, 7, nz, 0) + rond(203, 186, 2.4, '#fff', { opacity: .7 }) + ligne('M200,194 v4', 3.5) + bouche(200, 198, 'petit', .75)
    + ligne('M182,184 l-26,-4 M182,192 l-26,4 M218,184 l26,-4 M218,192 l26,4', 2.4, '#8A6A54');
  return tas + queue + deux(cuisse) + deux(pied) + corps + deux(cuisse) + deux(pied) + deux(brasS) + tourne(tete, 6, 200, 200)
    + ligne('M306,100 q12,10 12,26 M322,84 q20,16 20,44', 4.5) + eclat(80, 150, 8, '#fff', 3) + eclat(330, 222, 6, '#fff', 3); });

// ───────────────────────── LE PHACOCHÈRE ─────────────────────────
// Gris-brun, une grosse tête large, deux grandes défenses blanches recourbées vers le haut, des bosses sur les joues, un gros
// groin rose, une haute crinière de poils raides en brosse et des favoris blancs ; un petit pique-bœuf (l'oiseau qui lui
// fait sa toilette) s'est perché sur sa tête, et ça le fait rire aux éclats. Sa queue mince se dresse comme une antenne.
ami('phacochere', () => { const c = '#8F7F76', f = '#6A5B53', cl = '#B3A498', crin = '#4A3A33', crinC = '#7A665A', blanc = '#F4EDE2', blancF = '#D8CDBE', gr = '#D9A99B', grF = '#A6766A', def = '#FFF8E6', defF = '#DCCFAE', sab = '#3A2E2A', rose = '#F2A9B6';
  const TETE_P = 'M200,74 C264,74 312,104 314,152 C316,196 288,228 246,240 Q200,250 154,240 C112,228 84,196 86,152 C88,104 136,74 200,74 Z';
  const oreille = () => forme('M112,118 C84,106 64,84 58,58 C90,62 116,80 130,104 Z', c, tache('M108,108 C88,98 76,84 72,70 C92,74 108,86 118,100 Z', rose));
  // la crinière en brosse : de longues mèches raides, du front jusqu'en haut du dos
  const crins = [[-30, 96, -48, 40], [-20, 88, -30, 26], [-10, 84, -12, 16], [0, 82, 4, 12], [10, 84, 20, 16], [20, 88, 36, 26], [30, 96, 50, 42]]
    .map(([dx, y, ex, ey]) => path(`M${200 + dx - 8},${y} C${200 + dx - 6},${(y + ey) / 2} ${200 + ex - 4},${ey + 10} ${200 + ex},${ey} C${200 + ex + 4},${ey + 12} ${200 + dx + 8},${(y + ey) / 2} ${200 + dx + 8},${y} Z`, crin, 4.5)).join('')
    + ligne('M176,64 l-4,-20 M200,64 v-30 M224,64 l4,-20', 2.5, crinC);
  const favori = () => path('M98,180 L74,190 L94,198 L76,212 L100,212 L88,228 L112,222 L110,240 L130,226 Z', blanc, 4.5) + ligne('M96,204 l14,6', 2.5, blancF);
  const defense = () => path('M166,222 C134,226 106,206 100,164 C102,152 110,148 116,156 C122,186 142,202 168,204 Z', def, 5) + ligne('M110,170 q10,22 34,30', 2.6, defF);
  const bras = () => tuyau('M152,250 C136,276 138,306 150,326', 22, c) + path('M136,322 h28 l2,14 q-16,8 -32,0 Z', sab, 4.5) + ligne('M150,323 v13', 3, '#6A5A54');
  // le pique-bœuf : un petit oiseau brun au ventre crème, au bec rouge et jaune
  const oiseauPB = place(path('M-30,6 C-44,0 -50,-10 -50,-16 C-40,-14 -32,-8 -26,-2 Z', '#6E5038', 4)
    + forme(dEll(-6, 0, 26, 20), '#8A6A4A', tache('M-30,6 C-20,22 8,24 20,8 V30 H-30 Z', '#EBD6AE'))
    + path('M-14,-2 C-24,2 -30,12 -26,18 C-16,16 -8,8 -6,0 Z', '#6E5038', 4)
    + circ(16, -14, 15, '#8A6A4A', 5) + path('M28,-18 l18,4 l-18,6 Z', '#E0393E', 4) + path('M28,-18 l8,2 l-8,4 Z', '#FFD23F', 0)
    + circ(19, -17, 5.5, '#FFD23F', 2.5) + rond(19.5, -17, 3.2, T) + rond(20.5, -18.2, 1.1, '#fff')
    + ligne('M-12,20 l-2,10 M0,20 v10', 3.5, '#E0A23A'), 254, 70, 1, -4);
  return bete2({ c, c2: cl, ty: 152, trx: 114, try: 88, sansVisage: true,
    queue: tuyau('M262,334 C300,330 320,308 324,268', 6, c) + path('M324,268 C314,262 312,246 320,236 C330,244 336,258 328,268 Z', crin, 4),
    corps: 'M120,302 C114,240 158,214 200,214 C242,214 286,240 280,302 C280,350 244,366 200,366 C156,366 120,350 120,302 Z',
    ventre: ovale(200, 314, 48, 46, cl),
    surCorps: ligne('M140,246 l10,6 M134,272 l12,4 M260,246 l-10,6 M266,272 l-12,4 M146,300 l10,2 M254,300 l-10,2', 3.5, f),
    pieds: deux(() => path('M130,352 h40 l3,14 q-23,9 -46,0 Z', sab, 5) + ligne('M150,352 v14', 3, '#6A5A54')),
    brasG: bras(), brasD: miroir(bras()),
    oreilles: deux(oreille) + crins,
    tete: TETE_P,
    masque: tache('M160,150 Q200,136 240,150 L252,214 L148,214 Z', cl) + ligne('M150,108 q20,-10 40,-8 M210,100 q22,-2 40,8', 4, f)
      + ligne('M120,150 q-8,14 -4,30 M280,150 q8,14 4,30', 4, f),
    sousVisage: deux(favori) + deux(() => circ(150, 214, 9, c, 4.5))
      + yeux(200, 128, 46, 9.5, 'joie') + joues(200, 152, 76, 12, 7.5),
    museau: deux(defense) + deux(() => path('M170,226 C160,230 152,224 150,214 C158,218 164,218 170,216 Z', def, 4))
      + ell(200, 198, 44, 28, gr) + ovale(184, 198, 7.5, 11, grF) + ovale(216, 198, 7.5, 11, grF) + ligne('M170,182 q30,-10 60,0', 3.5, '#EFC3B6')
      + path('M176,226 h48 a24,22 0 0 1 -48,0 Z', '#8F2437', 5) + ovale(200, 240, 12, 6, '#F77E93'),
    objet: oiseauPB + ligne('M304,42 q12,-8 22,-4 M310,58 q14,-2 22,6', 4) + eclat(78, 260, 8, '#fff', 3) + eclat(330, 200, 6, '#fff', 3) }); });

// ───────────────────────── LE CHIMPANZÉ ─────────────────────────
// Le poil noir, le visage, les grandes oreilles, les mains et les pieds beige rosé, le museau qui avance ; il se gratte le haut
// de la tête d'un air amusé (un sourcil levé), et tient de l'autre main une banane épluchée dont il a déjà croqué le bout.
ami('chimpanze', () => { const nr = '#463D4A', nf = '#6E6478', nC = '#564C5C', p = '#EBC3A6', pF = '#C99878', pC = '#F7DDC9', ba = '#FFD84A', baF = '#D9A52A', baC = '#FFF5C2', brun = '#7A5A3A';
  const VIS = 'M200,98 C222,80 262,86 270,118 C276,142 266,160 258,170 C274,192 266,226 236,234 Q200,244 164,234 C134,226 126,192 142,170 C134,160 124,142 130,118 C138,86 178,80 200,98 Z';
  const oreille = () => forme(dEll(98, 150, 34, 38), p, ligne('M86,136 C100,128 112,144 104,160 C98,170 106,178 114,174', 4, pF));
  // la banane épluchée (dessinée debout à partir de sa queue, en 0, 0), et la main qui la serre
  const banane = place(path('M-10,-44 C-8,-62 -4,-76 4,-86 L10,-80 L14,-86 C18,-72 16,-58 12,-44 Z', baC, 4.5) + ligne('M2,-78 C0,-66 0,-56 2,-48', 2.5, '#E8D9A0')
    + forme('M-12,4 C-14,-16 -12,-32 -8,-44 L12,-44 C14,-30 14,-14 12,4 Z', ba, ligne('M2,-40 V0', 3, baF))
    + path('M-8,-44 C-20,-42 -30,-32 -34,-16 C-24,-22 -16,-30 -8,-34 Z', ba, 4.5) + path('M12,-44 C24,-42 32,-32 36,-18 C28,-24 20,-30 12,-34 Z', ba, 4.5)
    + path('M0,-44 C-4,-34 -2,-24 4,-16 C8,-26 8,-36 6,-44 Z', ba, 4) + rect(-5, 2, 10, 10, 3, brun, 4), 112, 296, 1, -14);
  const doigts = (x, y) => ligne(`M${x - 10},${y - 4} h14 M${x - 10},${y + 4} h14`, 3, pF);
  return bete2({ c: nr, c2: nC, ty: 140, trx: 94, try: 84, sansVisage: true,
    surCorps: ligne('M146,250 l10,8 M140,280 l12,4 M254,250 l-10,8 M260,280 l-12,4 M182,340 q18,6 36,0', 3.5, nf),
    ventre: ovale(200, 310, 40, 44, nC),
    pieds: deux(() => ell(152, 358, 30, 15, p) + ligne('M134,356 v7 M144,358 v8 M154,358 v8', 3, pF) + ell(176, 352, 9, 7, p, 4.5)),
    // la main gauche tient la banane ; la droite monte se gratter la tête (elle se dessine par-dessus, à la fin)
    brasG: tuyau('M152,254 C128,268 116,290 114,306', 24, nr) + ligne('M140,262 l-6,8', 3, nf),
    brasD: '',
    devant: '',
    oreilles: deux(oreille),
    masque: ligne('M168,66 q14,-8 30,-2 M206,62 q16,-4 28,4 M150,82 q10,-6 22,-4', 4, nf),
    sousVisage: forme(VIS, p, ovale(200, 200, 52, 38, pC) + ligne('M146,152 q-4,10 2,18 M254,152 q4,10 -2,18', 3.5, pF))
      + ligne('M150,120 q22,-14 44,0', 5, pF) + ligne('M208,110 q22,-20 44,-6', 5, pF)
      + yeux(200, 138, 28, 10.5) + joues(200, 162, 54, 12, 7.5),
    museau: rond(192, 184, 3.6, T) + rond(208, 184, 3.6, T) + ligne('M184,176 q16,-6 32,0', 3, pF)
      + path('M172,204 h56 a28,24 0 0 1 -56,0 Z', '#8F2437', 5) + path('M178,205 h44 q-2,8 -6,8 h-32 q-4,0 -6,-8 Z', '#fff', 0) + ovale(200, 220, 12, 6, '#F77E93')
      + ligne('M176,236 q24,10 48,0', 3.5, pF),
    objet: banane + ell(116, 304, 16, 14, p, 5) + doigts(118, 304)
      // le bras droit replié au-dessus de l'oreille, la main qui gratte le haut du crâne
      + tuyau('M248,256 C300,246 326,196 320,152 C316,118 300,92 276,76', 24, nr) + ligne('M300,226 q8,-10 10,-22', 3.5, nf)
      + hors(dEll(200, 140, 94, 84), miroir(oreille()))
      + [[232, 80, 20], [238, 66, 6], [248, 56, -8]].map(([x, y, a]) => tourne(ell(x, y, 11, 7.5, p, 4.5), a, x, y)).join('')
      + ell(262, 70, 24, 17, p, 5) + ligne('M250,62 q-6,4 -8,12 M262,60 q-8,2 -12,10', 3, pF)
      + ligne('M228,40 q-6,-10 -2,-20 M244,30 q0,-10 6,-18 M290,44 q8,-6 18,-6', 4) + eclat(82, 230, 7, '#fff', 3) + eclat(340, 270, 6, '#fff', 3) }); });

// ───────────────────────── LE FENNEC ─────────────────────────
// Le petit renard du désert, couleur sable crème, avec deux ÉNORMES oreilles (l'une qui pivote pour mieux écouter), de
// grands yeux, un petit museau pointu ; il penche la tête, tout curieux, sa grosse queue touffue à bout noir enroulée
// devant ses pattes.
ami('fennec', () => { const c = '#F2DCAE', f = '#D2AA72', fC = '#E3C38E', cr = '#FFF8EC', crF = '#E9DCC4', rose = '#F7C2C0', roseF = '#E59A9A', noir = '#3A2E2A', ro = '#C98A5A';
  const segQ = [[[152, 336], [102, 352], [62, 330], [64, 284]], [[64, 284], [66, 258], [78, 242], [94, 236]]];
  const largQ = t => t < .6 ? 18 + 30 * Math.sin(t / .6 * Math.PI / 2) : 48 - 38 * Math.pow((t - .6) / .4, 1.6);
  const QF = touffue(segQ, largQ, 6, .6);
  const queue = path(QF, '#EDCC94') + decoupe(QF, tache(auBout(segQ, largQ, .8), noir) + meche(segQ, largQ, -.3, .2, .7, 3.5, f) + meche(segQ, largQ, .3, .4, .78, 3.5, fC)) + path(QF, 'none');
  const OREILLE = 'M132,140 C98,112 66,66 58,14 C108,22 158,60 186,110 Z';
  const oreille = () => forme(OREILLE, c, tache('M136,126 C110,102 86,68 78,38 C112,50 144,80 166,108 Z', rose) + ligne('M96,58 C110,78 126,100 144,120', 3, roseF))
    + ligne('M140,128 l-14,-10 M148,118 l-14,-12 M158,110 l-12,-14', 3, cr);
  const TETE_F = 'M200,96 C254,96 292,124 292,162 C292,192 270,214 240,228 Q218,244 200,248 Q182,244 160,228 C130,214 108,192 108,162 C108,124 146,96 200,96 Z';
  return bete2({ c, c2: cr, ty: 170, trx: 92, try: 76, ecart: 40, r: 13, dy: -6, dj: 24, ej: 20, penche: 8,
    corps: 'M136,304 C132,258 164,238 200,238 C236,238 268,258 264,304 C264,350 236,366 200,366 C164,366 136,350 136,304 Z',
    ventre: ovale(200, 300, 38, 42, cr) + ligne('M188,280 q12,6 24,0 M186,304 q14,6 28,0', 3, crF),
    pieds: deux(() => ell(158, 356, 26, 13, c) + ligne('M148,354 v6 M158,356 v6', 2.6, f)),
    queue,
    brasG: tuyau('M160,256 C150,280 152,306 164,322', 19, c) + ell(166, 328, 14, 11, c, 5) + ligne('M162,328 v6 M170,328 v6', 2.6, f),
    brasD: tuyau('M240,256 C250,280 248,306 236,322', 19, c) + ell(234, 328, 14, 11, c, 5) + ligne('M230,328 v6 M238,328 v6', 2.6, f),
    oreilles: oreille() + tourne(miroir(oreille()), 10, 262, 130),
    tete: TETE_F,
    masque: ovale(200, 218, 36, 26, cr) + ovale(146, 188, 24, 13, cr) + ovale(254, 188, 24, 13, cr) + ligne('M176,108 q24,-10 48,0', 4, fC)
      + ligne('M182,170 q-4,10 -2,20 M218,170 q4,10 2,20', 3.5, fC),
    museau: ell(200, 222, 10, 7.5, noir, 0) + rond(203, 220, 2.6, '#fff', { opacity: .7 }) + ligne('M200,229 v4', 3.5) + bouche(200, 233, 'chat', .8)
      + moustaches(226, 228, 30, 2.4),
    objet: eclat(54, 150, 8, '#fff', 3) + eclat(360, 210, 7, '#fff', 3) + eclat(318, 252, 6, '#fff', 3) }); });

// ───────────────────────── LA PANTHÈRE NOIRE ─────────────────────────
// Toute noire aux reflets bleutés (on devine ses taches en rosaces plus claires), les yeux posés sur deux grands ronds
// jaune-vert, de longues moustaches claires, une longue queue qui ondule ; elle fait sa toilette et se lèche une patte,
// le bout de la langue rose dehors.
ami('panthere', () => { const c = '#2F3549', cl = '#454E6C', clC = '#6A7598', jv = '#CBE35E', jvF = '#93AE36', mz = '#5E6890', mous = '#E6ECF6', nz = '#1C2030', rose = '#F58FAE';
  const segQ = [[[150, 346], [96, 364], [56, 336], [66, 290]], [[66, 290], [74, 250], [58, 214], [36, 204]]];
  const largQ = t => 19 - 6 * t;
  const queue = forme(effile(segQ, largQ), c, meche(segQ, largQ, .4, .05, .95, 4, cl));
  const rosace = (x, y, r = 7) => circ(x, y, r, 'none', 3, { stroke: cl });
  const TETE_N = 'M200,62 C256,62 296,96 298,140 C300,162 296,180 288,194 C272,216 238,228 200,228 C162,228 128,216 112,194 C104,180 100,162 102,140 C104,96 144,62 200,62 Z';
  const oreille = () => forme('M112,122 C102,92 106,66 118,46 C142,54 162,70 172,88 Z', c, tache('M118,106 C112,86 114,70 122,60 C136,68 148,78 156,90 Z', clC));
  const oeilN = x => circ(x, 140, 18, jv, 4) + rond(x + 1, 141, 10.5, T) + rond(x + 4.5, 137, 3.8, '#fff') + rond(x - 3, 145, 1.8, '#fff');
  return bete2({ c, c2: cl, ty: 144, sansVisage: true, penche: 6,
    queue,
    ventre: ovale(200, 310, 40, 46, cl),
    surCorps: rosace(146, 254) + rosace(256, 256) + rosace(140, 290, 6) + rosace(262, 294, 6) + rosace(150, 330, 6) + rosace(254, 334, 6) + rosace(170, 236, 5) + rosace(232, 238, 5),
    pieds: deux(() => ell(156, 358, 30, 17, c) + ligne('M144,354 v10 M156,356 v10 M168,354 v10', 3.5, clC)),
    brasG: patte(c, '', rosace(132, 286, 5)),
    brasD: tuyau('M240,252 C256,246 262,232 256,218', 22, c),
    oreilles: deux(oreille),
    tete: TETE_N,
    masque: rosace(170, 88, 6) + rosace(200, 80, 6) + rosace(230, 88, 6) + rosace(124, 168, 5) + rosace(276, 168, 5)
      + ovale(200, 186, 40, 28, mz) + ligne('M186,96 q14,-6 28,0', 4, cl),
    sousVisage: oeilN(158) + oeilN(242) + joues(200, 170, 66, 13, 8, '#F58FAE'),
    museau: path('M188,166 h24 q4,0 1,4 l-10,9 q-3,3 -6,0 l-10,-9 q-3,-4 1,-4 Z', nz, 3) + rond(194, 169, 2.4, '#fff', { opacity: .6 })
      + ligne('M200,180 v7', 3.5, nz) + ligne('M188,190 q6,6 12,-2 q6,8 12,2', 3.5, nz)
      + path('M206,192 C212,200 222,204 232,202 C234,210 226,216 216,212 C208,208 204,200 206,192 Z', rose, 3.5)
      + ligne('M170,186 l-44,-8 M170,194 l-46,2 M172,202 l-40,10 M230,186 l40,-10', 3, mous),
    objet: circ(250, 206, 18, c, 6) + ligne('M240,200 l-2,8 M250,198 v9 M260,200 l2,8', 3, clC) + eclat(316, 98, 8, '#fff', 3) + eclat(86, 160, 6, '#fff', 3)
      + eclat(300, 280, 5, '#fff', 3) }); });

// ───────────────────────── L'ORANG-OUTAN ─────────────────────────
// De longs poils roux orangé tout ébouriffés, un large visage gris-brun aux grosses joues rondes, de petits yeux doux, un
// grand museau souriant ; ses bras TRÈS longs et poilus : l'un tout en haut qui nous fait coucou, la main grande ouverte,
// l'autre qui descend jusqu'au sol où il pose les doigts.
ami('orang-outan', () => { const c = '#D8662A', f = '#A84818', cl = '#F28E4E', vi = '#9C8676', viF = '#7A6656', viC = '#C2AE9E', main = '#8E7868';
  const segH = [[[152, 254], [104, 250], [76, 212], [74, 170]], [[74, 170], [72, 132], [70, 108], [72, 88]]], largH = t => 32 - 6 * t;
  const segB = [[[248, 254], [284, 268], [302, 304], [302, 340]]], largB = t => 32 - 4 * t;
  const BH = touffue(segH, largH, 4, .72), BB = touffue(segB, largB, 4, .72);
  const brasHaut = path(BH, c) + decoupe(BH, meche(segH, largH, .35, .05, .9, 3.5, f) + meche(segH, largH, -.4, .1, .8, 3.5, cl)) + path(BH, 'none');
  const brasBas = path(BB, c) + decoupe(BB, meche(segB, largB, -.3, .05, .9, 3.5, f) + meche(segB, largB, .35, .1, .8, 3.5, cl)) + path(BB, 'none');
  // la grande main ouverte qui salue
  const mainOuverte = place(forme(dEll(0, 0, 18, 16), main, '') + [[-16, -16, -30], [-6, -22, -10], [6, -22, 10], [16, -15, 30]].map(([x, y, a]) => tourne(ell(x, y - 4, 6, 11, main, 4.5), a, x, y)).join('')
    + tourne(ell(20, 6, 5.5, 10, main, 4.5), 70, 20, 6) + ell(0, 2, 14, 11, main, 0) + ligne('M-8,4 q8,6 16,0', 2.6, viF), 72, 78, 1, -10);
  const CHEV = 'M200,46 C210,34 226,40 228,52 C240,44 258,52 256,66 C274,66 290,84 284,100 C302,108 306,134 294,148 L106,148 C94,134 98,108 116,100 C110,84 126,66 144,66 C142,52 160,44 172,52 C174,40 190,34 200,46 Z';
  const VIS = 'M200,90 C236,90 252,108 258,124 C294,120 318,140 316,168 C314,198 292,214 264,210 C252,228 228,240 200,240 C172,240 148,228 136,210 C108,214 86,198 84,168 C82,140 106,120 142,124 C148,108 164,90 200,90 Z';
  return bete2({ c, c2: cl, ty: 150, trx: 100, try: 86, sansVisage: true,
    queue: '',
    corps: 'M126,302 C120,242 160,216 200,216 C240,216 280,242 274,302 C274,350 242,366 200,366 C158,366 126,350 126,302 Z',
    ventre: ovale(200, 310, 44, 46, '#E58448') + ligne('M182,280 l6,14 M200,276 v16 M218,280 l-6,14 M186,318 l6,14 M214,318 l-6,14', 3.5, f),
    surCorps: ligne('M142,250 l8,12 M134,286 l10,8 M262,284 l-10,8', 3.5, f),
    pieds: deux(() => ell(158, 358, 30, 15, main) + ligne('M140,356 v7 M150,358 v8 M160,358 v8 M170,356 v7', 3, viF)),
    brasG: brasHaut, brasD: brasBas + ell(306, 352, 20, 13, main) + ligne('M296,348 v10 M306,348 v11 M316,348 v10', 3, viF),
    oreilles: path('M188,52 C182,40 184,28 192,20 C194,30 198,38 204,46 Z', c, 4.5) + path('M202,50 C206,36 216,28 228,26 C222,36 220,44 218,54 Z', c, 4.5) + path('M174,58 C164,50 160,40 162,30 C170,38 178,42 186,46 Z', c, 4.5)
      + forme(CHEV, c, ligne('M150,80 l6,20 M176,64 l4,24 M200,56 v26 M224,64 l-4,24 M250,80 l-6,20', 4, f)),
    tete: dEll(200, 150, 100, 86),
    masque: ligne('M112,190 l10,14 M288,190 l-10,14', 4, f),
    sousVisage: forme(VIS, vi, ovale(200, 196, 44, 34, viC) + ligne('M110,146 q-8,22 4,40 M290,146 q8,22 -4,40', 4, viF))
      + ligne('M164,122 q18,-12 34,-2 M202,120 q16,-10 34,2', 5, viF)
      + yeux(200, 142, 20, 9.5) + joues(200, 164, 62, 13, 8),
    museau: rond(192, 182, 3.4, T) + rond(208, 182, 3.4, T) + ligne('M182,174 q18,-6 36,0', 3, viF)
      + ligne('M170,206 q30,22 60,0', 5.5) + ligne('M184,222 q16,6 32,0', 3.5, viF),
    objet: mainOuverte + ligne('M38,58 q-10,-16 -2,-34 M52,30 q2,-16 14,-24 M102,40 q10,-10 22,-10', 4.5) + eclat(340, 120, 8, '#fff', 3) + eclat(330, 230, 6, '#fff', 3) }); });

module.exports = L;

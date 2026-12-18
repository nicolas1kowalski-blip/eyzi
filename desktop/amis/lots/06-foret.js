// LES ANIMAUX DE LA FORÊT (lot 06) : l'hermine, le lynx, le louveteau, le loir, la biche, le sanglier, le marcassin,
// le renardeau, la loutre, le lièvre, le mulot, l'ourson, le furet.
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur, clair, fonce,
  yeux, joues, bouche, CORPS_BETE, pm, nez, tuyau, oeil, joue } = A;

// ───────────────────────── LES AIDES DU LOT ─────────────────────────
// La bête assise de dessins.js, avec quelques libertés de plus : la tête peut pencher (penche), chaque bras se dessine à part
// (brasG, brasD : pour saluer, tenir quelque chose), un collier passe sous le menton (cou), un objet se glisse entre le
// ventre et les pattes (devant), le corps et la tête peuvent changer de forme (corps, tete), le ventre aussi (ventre).
const BRAS = 'M142,254 C118,268 116,304 132,316 C146,318 153,300 151,276 Z';
const patte = (c, bout, dedans = '') => forme(BRAS, c, (bout ? pave(100, 300, 70, 30, 0, bout) : '') + dedans);
const leve = (dessin, angle) => tourne(dessin, angle, 146, 262);                      // le bras gauche, tourné autour de l'épaule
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
// Les formes allongées qui suivent une courbe (une queue touffue, un corps souple) : une suite de courbes de Bézier
// [[p0, p1, p2, p3], …], et la largeur larg(t) le long de la courbe (t de 0 au départ à 1 au bout).
const bez = ([a, b, c, d], t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
function leLong(segs, larg, k = 24) {
  const pts = []; segs.forEach((sg, i) => { for (let j = i ? 1 : 0; j <= k; j++) pts.push(bez(sg, j / k)); });
  const N = pts.length - 1, G = [], D = [];
  pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2;
    G.push([q[0] - dy / l * h, q[1] + dx / l * h]); D.push([q[0] + dy / l * h, q[1] - dx / l * h]); });
  return { pts, G, D, N };
}
const P = ([x, y]) => `${n(x)},${n(y)}`;
// une forme lisse et effilée qui suit la courbe (une queue de loutre, un corps souple) ; « rond » arrondit aussi le départ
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
// un trait qui suit la même courbe, décalé de « dec » (en part de la demi-largeur : -1 à 1), de t0 à t1 (les mèches d'une queue)
function meche(segs, larg, dec, t0, t1, w = 4, c = T) {
  const { pts, N } = leLong(segs, larg); const L2 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2 * dec;
    L2.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); }
  return ligne('M' + L2.map(P).join(' L'), w, c);
}
// de petites mèches en « v » le long d'une courbe (le poil d'une queue touffue) : ts = les endroits (0 à 1), dec = le décalage
function poils(segs, larg, ts, dec = 0, l = 9, w = 3.5, c = T) {
  const { pts, N } = leLong(segs, larg); let d = '';
  for (const t of ts) { const i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], ll = Math.hypot(dx, dy) || 1, ux = dx / ll, uy = dy / ll, h = larg(i / N) / 2 * dec;
    const x = pts[i][0] - uy * h, y = pts[i][1] + ux * h;
    d += `M${n(x - ux * l + uy * l * .7)},${n(y - uy * l - ux * l * .7)} L${n(x)},${n(y)} L${n(x - ux * l - uy * l * .7)},${n(y - uy * l + ux * l * .7)} `; }
  return ligne(d, w, c);
}
// tout ce qui est au-delà du point t d'une courbe (pour colorer le bout d'une queue, découpé dans sa forme)
function auBout(segs, larg, t) {
  const { pts, N } = leLong(segs, larg), i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, [x, y] = pts[i];
  return `M${n(x - uy * 300)},${n(y + ux * 300)} L${n(x + uy * 300)},${n(y - ux * 300)} L${n(x + uy * 300 + ux * 400)},${n(y - ux * 300 + uy * 400)} L${n(x - uy * 300 + ux * 400)},${n(y + ux * 300 + uy * 400)} Z`;
}
// un flocon de neige à six branches, avec ses petites fourches (comme dans le lot de l'hiver)
const flocon = (x, y, r, c = '#fff') => { let d = '';
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, cx = Math.cos(a), sy = Math.sin(a), px = x + r * .58 * cx, py = y + r * .58 * sy;
    d += `M${x},${y} L${n(x + r * cx)},${n(y + r * sy)} `;
    for (const s of [-1, 1]) { const b = a + s * .75; d += `M${n(px)},${n(py)} L${n(px + r * .36 * Math.cos(b))},${n(py + r * .36 * Math.sin(b))} `; } }
  return ligne(d, 9, T) + ligne(d, 3.8, c) + rond(x, y, 3.4, c); };
// des moustaches : trois poils de chaque côté du museau (x, y : le départ à droite ; l : leur longueur)
const moustaches = (x, y, l = 38, w = 3, c = T) => deux(() => ligne(`M${400 - x},${y - 6} l${-l},${-8} M${400 - x},${y + 1} l${-l - 2},0 M${400 - x},${y + 8} l${-l},${8}`, w, c));

// ───────────────────────── L'HERMINE ─────────────────────────
// Toute blanche (son manteau d'hiver), debout sur ses pattes arrière comme une petite sentinelle : le corps long et fin,
// la tête en pointe douce, les petites oreilles rondes sur les côtés, le bout de la queue NOIR ; elle nous fait coucou
// d'une patte, sur un petit tas de neige.
ami('hermine', () => { const b = '#FDFBF7', om = '#E3E9F2', omF = '#B3BFD0', rose = '#F7B3C4', noir = '#2F2B38', noirC = '#5E5870', neige = '#EEF5FC', neigeF = '#BFD9EE';
  // la queue, couchée sur la neige à gauche puis relevée : blanche, de la même largeur partout, le bout NOIR en pinceau
  const segQ = [[[168, 336], [132, 362], [84, 366], [62, 340]], [[62, 340], [46, 320], [48, 292], [64, 270]]];
  const largQ = t => t < .8 ? 22 + 6 * t : 26.8 - 13 * (t - .8) / .2;
  const QT = effile(segQ, largQ);
  const queue = path(QT, b) + decoupe(QT, tache(auBout(segQ, largQ, .66), noir) + meche(segQ, largQ, .35, .72, .97, 3, noirC) + meche(segQ, largQ, -.3, .8, .99, 3, noirC)
    + meche(segQ, largQ, -.45, .06, .5, 3, omF)) + path(QT, 'none');
  const neigeTas = path('M44,378 C56,352 118,342 200,342 C266,342 300,352 308,378 Q176,394 44,378 Z', neige) + ligne('M76,370 q30,-12 60,-14 M244,356 q24,2 40,10', 4, neigeF);
  const CORPS_H = 'M170,192 C154,236 144,290 150,334 C154,358 246,358 250,334 C256,290 246,236 230,192 Z';
  const corps = forme(CORPS_H, b, tache('M226,192 C246,240 254,296 248,350 H272 V192 Z', om) + ligne('M188,246 q8,8 16,0 M194,270 q8,8 16,0 M188,296 q8,8 16,0', 3, omF));
  const cuisse = () => path('M152,308 C140,322 142,348 164,354 L184,354 C190,336 184,318 168,308 Z', b) + ligne('M158,330 q6,8 14,10', 3, omF);
  const pied = () => ell(166, 358, 30, 12, b) + ligne('M148,358 v7 M158,360 v7', 3, omF);
  // la patte qui fait coucou (avec ses coussinets roses) et celle repliée contre la poitrine
  const coucou = tuyau('M230,234 C268,232 296,212 304,186', 18, b) + circ(308, 172, 16, b, 6) + coussinets(308, 174, .9, rose)
    + ligne('M330,150 q10,8 10,22 M338,132 q18,12 18,36', 4.5);
  const repliee = tuyau('M170,236 C150,256 158,278 184,272', 17, b) + ell(190, 270, 14, 11, b, 5) + ligne('M190,262 v6 M198,264 v6', 2.5, omF);
  const TETE_H = 'M200,62 C256,62 290,92 290,134 C290,170 256,198 218,206 Q200,210 182,206 C144,198 110,170 110,134 C110,92 144,62 200,62 Z';
  const oreille = () => circ(126, 92, 21, b) + rond(127, 94, 11, rose);
  const tete = deux(oreille)
    + forme(TETE_H, b, tache('M262,74 C296,104 298,160 262,196 H300 V60 Z', om) + ligne('M170,72 q12,-6 26,-4 M208,68 q12,0 22,8', 4, omF))
    + yeux(200, 128, 34, 10.5) + joues(200, 152, 56, 12, 7.5)
    + ell(200, 170, 10, 7.5, T, 0) + rond(197, 168, 2.6, '#fff', { opacity: .8 }) + ligne('M200,177 v6', 3.5) + bouche(200, 183, 'chat', .8)
    + moustaches(224, 178, 32, 2.6, '#8C93A6');
  return neigeTas + queue + deux(cuisse) + deux(pied) + corps + deux(cuisse) + deux(pied) + repliee + coucou + tourne(tete, -5, 200, 206)
    + flocon(80, 146, 13) + flocon(338, 82, 10) + eclat(102, 232, 6, '#fff', 3); });

// ───────────────────────── LE LYNX ─────────────────────────
// Un grand chat fauve tacheté de brun, ses deux oreilles pointues terminées par un pinceau de poils noirs, de longs favoris
// rayés qui pendent en pointe de chaque côté de la tête, une petite queue courte au bout noir ; il lève sa grosse patte.
ami('lynx', () => { const c = '#DCA66A', f = '#8A5634', cr = '#FBF0DD', noir = '#33272B', om = '#C48C52';
  const TETE_L = 'M200,66 C258,66 300,98 300,146 C300,160 298,170 294,180 Q320,188 340,210 Q316,208 296,206 Q312,222 318,242 Q288,232 262,230 C244,238 224,242 200,242 C176,242 156,238 138,230 Q112,232 82,242 Q88,222 104,206 Q84,208 60,210 Q80,188 106,180 C102,170 100,160 100,146 C100,98 142,66 200,66 Z';
  const oreille = () => forme('M106,118 C100,84 106,52 120,26 C142,42 162,62 176,84 Z', c, tache('M96,10 L150,10 L146,52 L108,62 Z', noir) + tache('M118,100 C116,78 120,60 128,46 C140,58 150,70 158,84 Z', cr))
    + path('M114,34 C112,20 110,8 104,-8 C118,0 128,14 130,30 Z', noir, 5);
  const QUEUE_L = 'M244,316 C268,322 292,318 306,302 C316,290 334,292 336,308 C334,332 300,348 258,344 Z';
  const taches = [[150, 246, 7, 5], [166, 232, 5, 4], [240, 236, 6, 4], [256, 252, 7, 5], [142, 284, 6, 5], [262, 290, 7, 5], [152, 330, 6, 4], [250, 330, 6, 5], [236, 266, 4, 3], [162, 266, 4, 3]];
  return bete2({ c, c2: cr, ty: 148, ecart: 42, dy: 2, penche: 5,
    queue: forme(QUEUE_L, c, tache('M312,280 H350 V340 H318 Z', noir) + ovale(280, 330, 5, 4, f)),
    tete: TETE_L,
    surCorps: tache('M148,214 Q200,236 252,214 L244,262 Q200,282 156,262 Z', cr) + taches.map(([x, y, rx, ry]) => ovale(x, y, rx, ry, f)).join(''),
    // le bras levé passe derrière les favoris ; la patte (avec ses coussinets) se dessine par-dessus, à côté de la tête
    brasG: tuyau('M150,262 C112,258 86,226 80,176', 22, c) + ovale(112, 250, 5, 4, f),
    brasD: miroir(patte(c, '', ovale(132, 290, 5, 4, f) + ovale(140, 270, 4, 3, f))),
    pieds: deux(() => ell(158, 358, 32, 18, c) + ligne('M146,354 v10 M158,356 v10 M170,354 v10', 3.5, om)),
    oreilles: deux(oreille),
    masque: deux(() => tache('M120,168 L54,206 L80,250 L160,240 Z', cr) + ligne('M110,186 Q92,196 72,206 M116,206 Q102,216 92,234', 5.5, noir))
      + rond(158, 150, 17, cr) + rond(242, 150, 17, cr)
      + ovale(178, 192, 30, 24, cr) + ovale(222, 192, 30, 24, cr) + ovale(200, 208, 22, 17, cr)
      + ligne('M188,84 l2,22 M200,80 v26 M212,84 l-2,22', 4.5, f) + [[166, 100], [234, 100], [150, 112], [250, 112]].map(([x, y]) => ovale(x, y, 5, 3.5, f)).join('')
      + ligne('M146,164 q-8,10 -6,24 M254,164 q8,10 6,24', 4.5, f),
    museau: path('M187,170 h26 l-13,14 Z', '#F27CA8', 4) + ligne('M200,184 v6', 4) + bouche(200, 190, 'chat', 1.05)
      + [[172, 188], [182, 196], [170, 200]].map(([x, y]) => rond(x, y, 2.3, f) + rond(400 - x, y, 2.3, f)).join('')
      + moustaches(250, 192, 24, 3),
    objet: circ(80, 162, 21, c, 6) + coussinets(80, 165, 1.05) + ligne('M48,136 q-10,10 -10,26 M40,114 q-18,16 -18,44', 4.5) }); });

// ───────────────────────── LE LOUVETEAU ─────────────────────────
// Un petit loup gris clair, avec des oreilles et des pattes bien trop grandes pour lui (une oreille qui se replie), la tête
// penchée, les yeux fermés : il essaie de hurler comme les grands (la bouche en « o »), la queue qui frétille.
ami('louveteau', () => { const c = '#B9C0CD', f = '#8C95A7', b = '#F7F8FB', rose = '#F9B7CE';
  const segQ = [[[250, 330], [300, 340], [338, 316], [344, 270]], [[344, 270], [348, 244], [340, 226], [330, 214]]];
  const largQ = t => 24 + 30 * Math.sin(Math.min(1, t * 1.3) * Math.PI / 2);
  const QT = touffue(segQ, largQ, 6, .62);
  const queue = path(QT, c) + decoupe(QT, tache('M300,180 H380 V246 C360,240 340,244 316,256 Z', f)) + path(QT, 'none')
    + meche(segQ, largQ, -.2, .2, .62, 3.5, f) + ligne('M360,300 q12,-6 16,-20 M352,322 q16,-4 26,-18', 4.5);
  const TETE_P = 'M200,70 C256,70 300,102 302,150 C304,166 300,178 294,188 Q310,194 316,210 Q298,208 288,214 C270,232 238,240 200,240 C162,240 130,232 112,214 Q102,208 84,210 Q90,194 106,188 C100,178 96,166 98,150 C100,102 144,70 200,70 Z';
  // la grande oreille de gauche, bien droite ; celle de droite, dont la pointe se replie vers l'extérieur
  const oreilleG = path('M114,118 C94,86 88,46 98,10 C126,22 156,50 172,84 Z', c) + tache('M120,100 C108,78 104,54 108,32 C126,44 142,62 154,84 Z', rose);
  const oreilleD = path('M286,118 C302,96 310,76 312,56 Q280,50 246,58 C238,68 232,76 228,84 Z', c) + tache('M280,100 C290,84 294,72 296,64 Q276,60 256,66 C252,72 248,78 246,84 Z', rose)
    + path('M312,56 Q280,50 246,58 C270,62 302,80 334,110 C340,90 332,68 312,56 Z', f);
  const grossePatte = x => circ(x, 312, 20, b, 6) + ligne(`M${x - 8},322 v8 M${x},324 v8 M${x + 8},322 v8`, 3, '#B4BCCB');
  const note = (x, y, k = 1, a = 0) => tourne(ligne(`M${x},${y} v${-30 * k} q${10 * k},${4 * k} ${14 * k},${14 * k}`, 5) + ovale(x - 7 * k, y, 9 * k, 7 * k, T), a, x, y);
  return bete2({ c, c2: b, ty: 150, trx: 100, try: 82, dy: -2, ecart: 40, penche: -10, yeux: 'joie', dj: 22,
    queue,
    surCorps: tache('M150,214 Q200,240 250,214 L244,268 Q200,300 156,268 Z', b),
    pieds: deux(() => ell(156, 358, 38, 20, b) + ligne('M138,352 v12 M152,354 v12 M166,352 v12', 3.5, '#B4BCCB')),
    brasG: tuyau('M150,256 C138,276 136,292 140,304', 22, c) + grossePatte(140), brasD: miroir(tuyau('M150,256 C138,276 136,292 140,304', 22, c) + grossePatte(140)),
    oreilles: oreilleG + oreilleD,
    tete: TETE_P,
    masque: tache('M90,184 C126,150 166,160 200,182 C234,160 274,150 310,184 L310,250 L90,250 Z', b)
      + tache('M178,66 Q200,58 222,66 L212,118 Q200,128 188,118 Z', f) + ovale(160, 122, 13, 7, b) + ovale(240, 122, 13, 7, b)
      + ligne('M104,196 l-14,4 M296,196 l14,4', 4, f),
    sousVisage: path('M184,70 C178,56 186,44 196,50 C198,36 214,36 214,52 C222,48 228,58 220,70 Z', c, 5) + ligne('M198,56 q2,6 0,12 M210,58 q0,6 -2,10', 3, f),
    museau: ovale(200, 174, 15, 11, T) + rond(205, 170, 3.6, '#fff', { opacity: .7 }) + ligne('M200,185 v6', 4) + ell(200, 202, 8.5, 10.5, '#8F2437', 4.5) + ovale(200, 207, 5, 3.5, '#F77E93'),
    objet: note(330, 62, 1, 12) + note(364, 30, .75, 18) + eclat(90, 256, 7, '#fff', 3) }); });

// ───────────────────────── LE LOIR ─────────────────────────
// Il dort, roulé en boule sur une grande feuille : le dos gris tout rond, la tête posée sur ses petites pattes roses,
// les yeux fermés dans leurs cernes, et sa grosse queue touffue enroulée devant lui comme une couverture.
ami('loir', () => { const c = '#A9ADBA', f = '#7C8193', cl = '#C6CAD5', b = '#F6F7FA', rose = '#F2A9BA', vert = '#7CC15A', vertF = '#4E9A3A', vertC = '#A9DB84';
  const feuille = forme('M30,350 C70,316 170,306 270,314 C320,318 362,330 386,348 C356,366 316,378 266,382 C170,390 70,384 30,350 Z', vert,
      ligne('M44,350 C140,342 260,340 376,348', 5, vertF) + ligne('M100,348 l-22,-22 M100,348 l-18,24 M160,345 l-20,-30 M160,345 l-16,32 M220,344 l-14,-32 M220,344 l-10,34 M280,345 l-8,-30 M280,345 l-6,32 M332,346 l-4,-22 M332,346 l-2,24', 3.5, vertF)
      + ligne('M70,332 C120,320 180,316 240,318', 5, vertC))
    + baton('M34,350 C20,352 10,360 8,372', 5, vertF, 3.5);
  const segQ = [[[296, 190], [356, 226], [362, 318], [294, 342]], [[294, 342], [228, 364], [150, 360], [108, 328]]];
  const largQ = t => 34 + 38 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2);
  const QT = touffue(segQ, largQ, 4, .66);
  const queue = path(QT, c) + decoupe(QT, meche(segQ, largQ, -.75, 0, 1, 26, '#979BAA')) + path(QT, 'none')
    + meche(segQ, largQ, -.3, .1, .32, 3.5, f) + meche(segQ, largQ, .25, .26, .5, 3.5, f) + meche(segQ, largQ, -.25, .46, .66, 3.5, f) + meche(segQ, largQ, .3, .62, .8, 3.5, f) + meche(segQ, largQ, -.2, .8, .94, 3.5, f);
  const DOS = dEll(220, 228, 118, 104);
  const dos = forme(DOS, c, ligne('M150,154 C190,124 250,124 296,150', 10, cl) + ligne('M126,200 C150,150 210,130 262,140 M290,170 q20,24 24,54', 4, f));
  const oreille = (x, y) => circ(x, y, 17, c) + rond(x, y + 1, 8.5, rose);
  const tete = oreille(126, 168) + oreille(210, 160)
    + forme(dEll(168, 230, 76, 64), c, tache('M92,244 C120,262 216,262 244,244 V300 H92 Z', b) + ovale(140, 227, 16, 10, '#969AAA') + ovale(198, 227, 16, 10, '#969AAA')
      + ligne('M144,180 q10,-6 22,-2', 4, cl))
    + yeux(169, 226, 29, 10, 'dodo') + joues(169, 248, 48, 11, 7)
    + ovale(169, 250, 8, 6, '#F27CA8') + rond(171, 248, 2.2, '#fff', { opacity: .7 }) + bouche(169, 260, 'petit', .9)
    + ligne('M128,254 l-30,-4 M128,262 l-30,4 M210,254 l30,-4 M210,262 l30,4', 2.6);
  const menotte = (x, y) => ell(x, y, 13, 10, rose, 5) + ligne(`M${x - 5},${y - 6} v5 M${x + 1},${y - 7} v5 M${x + 7},${y - 6} v5`, 2.4, '#C9788C');
  return feuille + dos + tete + queue + menotte(150, 300) + menotte(184, 304)
    + path('M318,96 a26,26 0 1 0 24,36 a20,20 0 1 1 -24,-36 Z', '#FFE07A', 5) + etoile(282, 72, 10, '#FFE07A', 4) + eclat(352, 66, 7, '#fff', 3); });

// ───────────────────────── LA BICHE ─────────────────────────
// Fauve, sans bois, le cou fin, de grandes oreilles, de grands cils, le museau fin et clair au bout noir ; assise bien droite,
// une patte avant repliée avec grâce, la tête penchée et une petite fleur glissée près de l'oreille.
ami('biche', () => { const c = '#C98A50', f = '#9A6238', cr = '#F7E7CF', mz = '#F3DFC2', sab = '#4A3328', rose = '#F9B7CE';
  const TETE_B = 'M200,52 C252,52 288,86 288,126 C288,152 274,170 254,180 C242,198 222,208 200,208 C178,208 158,198 146,180 C126,170 112,152 112,126 C112,86 148,52 200,52 Z';
  const oreille = () => path('M130,110 C98,108 62,90 44,62 C80,52 118,64 144,92 Z', c) + tache('M126,102 C102,100 78,88 62,72 C88,66 112,76 132,92 Z', rose);
  const sabot = (x, y, a = 0) => tourne(path(`M${x - 13},${y - 4} h26 l4,14 q-17,7 -34,0 Z`, sab, 5) + ligne(`M${x},${y - 1} v10`, 3, '#8A6A58'), a, x, y);
  const cils = (x, y, s) => ligne(`M${x - s * 9},${y - 9} l${-s * 7},-8 M${x - s * 12.5},${y - 3} l${-s * 10},-3 M${x - s * 4},${y - 12} l${-s * 2},-10`, 4);
  const fleur = (x, y) => path(`M${x - 4},${y + 6} q-14,10 -26,6 q8,-14 24,-10 Z`, '#5DBB63', 4) + path(`M${x + 6},${y + 8} q12,12 24,10 q-6,-14 -22,-14 Z`, '#5DBB63', 4)
    + [0, 72, 144, 216, 288].map(a => tourne(ell(x, y - 12, 8, 12, '#FDFBF7', 4), a, x, y)).join('') + circ(x, y, 7.5, '#FFD23F', 4) + rond(x - 2, y - 2, 2.2, '#fff');
  return bete2({ c, c2: cr, ty: 128, trx: 88, try: 78, ecart: 38, r: 12.5, dy: 2, penche: 7, dj: 26, ej: 24,
    fond: path('M170,176 C168,200 164,216 158,236 L242,236 C236,216 232,200 230,176 Z', c) + tache('M184,190 C184,206 182,220 178,236 L222,236 C218,220 216,206 216,190 Z', cr) + path('M184,190 C184,206 182,220 178,236 M222,236 C218,220 216,206 216,190', 'none', 0),
    queue: path('M258,326 C276,316 292,322 292,338 C288,352 270,352 260,344 Z', cr),
    corps: 'M130,302 C126,244 162,220 200,220 C238,220 274,244 270,302 C270,350 240,366 200,366 C160,366 130,350 130,302 Z',
    ventre: tache('M162,224 Q200,244 238,224 L232,284 Q200,300 168,284 Z', cr) + ovale(200, 326, 30, 34, cr),
    pieds: deux(() => forme('M128,300 C116,322 120,350 146,360 L170,360 C178,342 172,316 152,300 C144,294 134,294 128,300 Z', c, ligne('M136,316 q-4,18 6,32', 4, f)) + sabot(158, 358, -4)),
    brasG: tuyau('M182,262 C181,292 179,322 178,344', 17, c) + ligne('M174,306 q4,4 8,0', 3.5, f) + sabot(178, 350),
    brasD: tuyau('M218,262 C220,282 226,296 228,306 C229,314 228,320 226,326', 17, c) + ligne('M223,300 q5,3 9,-1', 3.5, f) + sabot(226, 332, -6),
    oreilles: deux(oreille),
    tete: TETE_B,
    masque: ovale(200, 186, 44, 28, mz) + tache('M186,58 Q200,54 214,58 L208,124 Q200,130 192,124 Z', f),
    sousVisage: cils(162, 130, 1) + cils(238, 130, -1),
    museau: ell(200, 176, 15, 11, '#3A2A26', 0) + rond(195, 172, 3.5, '#fff', { opacity: .7 }) + ligne('M200,187 v5', 4) + bouche(200, 192, 'sourire', .8),
    surTete: fleur(258, 72),
    objet: eclat(84, 168, 8, '#fff', 3) + eclat(318, 200, 6, '#fff', 3) }); });

// ───────────────────────── LE SANGLIER ─────────────────────────
// Brun foncé et trapu, un gros groin rond, deux petites défenses blanches qui remontent, une crête de poils raides
// sur la tête (et qui descend sur le dos) ; tout content, il serre contre lui un gros gland.
ami('sanglier', () => { const c = '#6E4C38', f = '#46301F', cl = '#9C7756', mz = '#B98270', mzF = '#7E4E40', b = '#FDF6E3', sab = '#2E211C', gl = '#C99A4E', glF = '#9A6B2E', cup = '#8A6038';
  const CRETE = 'M156,90 L156,52 L170,72 L176,34 L190,64 L200,22 L210,64 L224,34 L230,72 L244,52 L244,90 Z';
  const oreille = () => forme('M124,122 C104,108 94,84 96,60 C118,66 136,82 148,104 Z', c, tache('M114,106 C106,94 104,80 106,70 C120,76 130,88 136,100 Z', '#3A2618')) + ligne('M96,60 l-6,-8 M100,62 l-2,-10', 3.5);
  const favori = () => path('M112,168 L86,174 L106,184 L88,198 L112,200 L100,214 L126,210 Z', c);
  const bras = () => tuyau('M148,246 C134,268 140,288 160,292', 22, c) + ell(166, 292, 14, 12, sab, 5) + ligne('M166,282 v18', 3, '#5A4438');
  const gland = rect(195, 226, 10, 16, 3, '#6B4A2E', 4)
    + forme('M174,270 C172,306 188,326 200,330 C212,326 228,306 226,270 Z', gl, ligne('M186,280 C186,302 192,314 200,320', 6, '#E5C07A'))
    + forme('M166,266 C164,236 236,236 234,266 C230,278 170,278 166,266 Z', cup, ligne('M176,250 l9,18 M192,242 l6,24 M208,242 l-4,24 M224,250 l-9,18 M170,258 h60', 3, '#5E3E22'));
  return bete2({ c, c2: cl, ty: 140, trx: 104, try: 82, ecart: 44, dy: -6, r: 10.5, dj: 24,
    queue: tuyau('M268,332 C296,334 310,318 306,298', 7, c) + path('M300,302 C292,290 296,274 308,268 C318,280 318,294 310,304 Z', f, 5),
    corps: 'M120,300 C114,238 156,212 200,212 C244,212 286,238 280,300 C280,350 244,366 200,366 C156,366 120,350 120,300 Z',
    ventre: ovale(200, 310, 50, 50, cl),
    surCorps: ligne('M136,250 l10,6 M128,278 l12,4 M264,250 l-10,6 M272,278 l-12,4 M150,232 l8,8 M250,232 l-8,8', 4, f),
    pieds: deux(() => ell(156, 358, 30, 16, sab) + ligne('M156,346 v20', 3.5, '#5A4438')),
    devant: gland,
    brasG: bras(), brasD: miroir(bras()),
    oreilles: deux(oreille) + deux(favori) + forme(CRETE, f, ligne('M186,40 l6,40 M214,40 l-6,40', 3, '#6A4A34')),
    masque: tache('M96,150 C120,108 170,116 200,132 C230,116 280,108 304,150 L304,240 L96,240 Z', cl) + tache('M176,150 Q200,138 224,150 L234,200 L166,200 Z', '#B08866')
      + ligne('M166,80 l6,22 M186,72 l2,24 M214,72 l-2,24 M234,80 l-6,22', 4, f),
    sousVisage: rond(156, 134, 15, '#E9CDAE') + rond(244, 134, 15, '#E9CDAE'),
    museau: deux(() => path('M164,214 C146,216 132,204 132,180 C142,192 154,198 172,200 Z', b, 5) + ligne('M140,192 q8,6 18,8', 2.5, '#D9CDAE'))
      + ell(200, 192, 42, 29, mz) + ovale(185, 192, 7.5, 10.5, mzF) + ovale(215, 192, 7.5, 10.5, mzF) + ligne('M172,176 q28,-10 56,0', 4, '#D9A08C')
      + bouche(200, 224, 'grand', .8),
    objet: eclat(76, 150, 8, '#fff', 3) + eclat(330, 120, 6, '#fff', 3) }); });

// ───────────────────────── LE MARCASSIN ─────────────────────────
// Le bébé sanglier, de profil, qui trottine tout content : petit et rond, beige clair avec ses longues rayures brunes
// sur le dos (son pyjama), son groin rose, sa petite queue en tire-bouchon.
ami('marcassin', () => { const c = '#EBCB9C', f = '#9A6A40', cl = '#F8E6C6', rose = '#F4A3A8', roseF = '#D9737E', sab = '#5A4030', fond = '#C9A274';
  const CORPS_M = 'M72,256 C68,212 112,186 176,188 C234,190 272,212 280,250 C286,292 250,314 184,314 C120,314 76,298 72,256 Z';
  const raies = ligne('M56,226 C110,196 210,192 292,222', 13, f) + ligne('M50,254 C110,224 216,222 300,250', 13, f) + ligne('M52,284 C110,256 220,254 300,280', 11, f)
    + ligne('M54,240 C110,210 214,206 296,236', 5, cl) + ligne('M50,270 C110,240 218,238 300,266', 5, cl);
  const jambe = (d, k, x, y, a = 0) => tuyau(d, 22, k) + tourne(path(`M${x - 12},${y - 4} h24 l3,13 q-15,6 -30,0 Z`, sab, 4.5) + ligne(`M${x},${y - 1} v9`, 2.5, '#9A7A64'), a, x, y);
  const TETE_M = 'M290,134 C334,134 360,164 362,196 C364,232 338,262 296,264 C254,266 222,240 220,202 C218,164 250,134 290,134 Z';
  // les pattes du fond (plus sombres), la queue
  return jambe('M112,294 L92,320', fond, 88, 326, 40) + jambe('M234,296 L256,320', fond, 262, 326, -44)
    + tuyau('M76,250 C56,248 46,232 54,218 C60,208 72,214 66,224', 6, c) + path('M60,226 C52,232 44,228 44,220 C50,216 58,218 60,226 Z', f, 4)
    + forme(CORPS_M, c, raies + tache('M60,292 C120,318 240,318 300,288 V330 H60 Z', cl))
    // les pattes vers nous : l'arrière qui pousse, l'avant levée qui trottine
    + jambe('M142,300 L118,330', c, 112, 336, 38) + jambe('M210,302 L236,334', c, 242, 340, -40)
    // les oreilles, la tête ronde, le groin
    + path('M262,154 C254,136 258,118 272,106 C284,120 286,138 280,154 Z', fond) + forme('M292,146 C290,126 300,110 318,102 C326,120 322,138 310,150 Z', c, tache('M300,138 C300,124 306,114 316,108 C318,122 314,132 306,140 Z', rose))
    + forme(TETE_M, c, ligne('M232,176 C252,150 292,138 330,144', 11, f) + ligne('M240,196 C264,170 304,160 342,168', 5, cl) + tache('M220,224 C250,262 320,268 364,230 V280 H220 Z', cl))
    + forme('M336,196 C348,192 364,194 372,200 C384,210 384,236 372,244 C362,250 346,248 336,242 Z', rose)
    + ell(374, 222, 11, 21, rose, 5) + ovale(372, 214, 3.2, 5, roseF) + ovale(372, 230, 3.2, 5, roseF)
    + oeil(306, 186, 10.5) + joue(318, 222) + path('M312,240 q14,15 30,-1 Z', '#8F2437', 4) + ligne('M296,166 q10,-6 22,-2', 4, f)
    + ligne('M30,300 q10,-4 14,-14 M22,326 q12,-2 18,-12', 4.5) + [[40, 346, 9], [62, 356, 6]].map(([x, y, r]) => circ(x, y, r, '#F3E3C8', 4)).join('')
    + eclat(352, 112, 8, '#fff', 3) + eclat(194, 140, 6, '#fff', 3); });

// ───────────────────────── LE RENARDEAU ─────────────────────────
// Un petit renard roux vif, de grandes oreilles au bout noir, le poitrail et le bout de la queue blancs, des chaussettes noires ;
// un papillon bleu s'est posé sur le bout de son nez, et il le regarde en louchant, émerveillé.
// un papillon (x, y : son corps), ailes ouvertes
const papillon = (x, y, k = 1, a = 0, c1 = '#4FA3E8', c2 = '#9FD3F7') => tourne(place(
  deux(() => path('M-2,-2 C-14,-26 -40,-32 -44,-14 C-46,0 -26,6 -2,2 Z', c1, 4.5) + path('M-2,2 C-18,6 -32,18 -24,30 C-16,38 -4,24 -2,6 Z', c2, 4.5) + rond(-28, -14, 5.5, '#fff', { opacity: .85 }) + rond(-18, 22, 3.5, '#fff', { opacity: .85 }), 0)
  + ell(0, 2, 4.5, 13, T, 0) + ligne('M-2,-10 q-6,-14 -14,-18 M2,-10 q6,-14 14,-18', 3) + rond(-16, -28, 3, T) + rond(16, -28, 3, T), x, y, k), a, x, y);
ami('renardeau', () => { const c = '#F07A2C', f = '#C9581C', b = '#FFF8EE', noir = '#3A2A2A', rose = '#F9B7CE';
  const segQ = [[[248, 334], [306, 350], [356, 318], [354, 262]], [[354, 262], [352, 230], [338, 210], [318, 202]]];
  const largQ = t => 26 + 44 * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2);
  const QT = touffue(segQ, largQ, 6, .64);
  const queue = path(QT, c) + decoupe(QT, tache(auBout(segQ, largQ, .76), b) + meche(segQ, largQ, -.3, .2, .6, 3.5, f) + meche(segQ, largQ, .25, .35, .7, 3.5, f) + meche(segQ, largQ, 0, .82, .98, 3.5, '#E9DCCB')) + path(QT, 'none');
  const TETE_R = 'M200,72 C258,72 300,104 302,150 C304,166 300,178 292,188 Q318,198 332,216 Q302,214 284,218 C264,236 236,244 200,244 C164,244 136,236 116,218 Q98,214 68,216 Q82,198 108,188 C100,178 96,166 98,150 C100,104 142,72 200,72 Z';
  const oreille = () => forme('M112,124 C100,88 102,46 116,12 C146,28 166,58 178,92 Z', c, tache('M96,0 L152,0 L148,42 L108,52 Z', noir) + tache('M122,106 C116,82 118,56 126,36 C140,52 152,72 160,94 Z', b));
  // les yeux qui louchent vers le papillon
  const oeilL = (x, dx) => circ(x, 146, 15, '#fff', 4.5) + rond(x + dx, 151, 8.5, T) + rond(x + dx + 3, 147.5, 3, '#fff') + rond(x + dx - 3, 154, 1.5, '#fff');
  return bete2({ c, c2: b, ty: 150, trx: 100, try: 80, sansVisage: true, penche: -4,
    queue,
    surCorps: tache('M148,214 Q200,238 252,214 L242,262 L224,252 L212,274 L200,258 L188,274 L176,252 L158,262 Z', b),
    ventre: '',
    pieds: deux(() => ell(158, 358, 30, 17, noir) + ligne('M148,350 v10 M160,352 v10', 3, '#6A5A5A')),
    brasG: patte(c, noir), brasD: miroir(patte(c, noir)),
    oreilles: deux(oreille),
    tete: TETE_R,
    masque: tache('M70,204 C110,172 152,170 176,186 C186,194 194,204 200,212 C206,204 214,194 224,186 C248,170 290,172 330,204 L330,256 L70,256 Z', b)
      + tache('M182,74 Q200,70 218,74 L210,120 Q200,128 190,120 Z', f),
    sousVisage: oeilL(160, 6) + oeilL(240, -6) + joues(200, 176, 62, 13, 8),
    museau: ell(200, 190, 13, 9.5, T, 0) + rond(204, 187, 3, '#fff', { opacity: .7 }) + ligne('M200,199 v5', 4) + bouche(200, 204, 'grand', .72)
      + papillon(200, 176, .62, -8),
    objet: eclat(96, 262, 7, '#fff', 3) + eclat(300, 70, 7, '#fff', 3) }); });

// ───────────────────────── LA LOUTRE ─────────────────────────
// Brune et luisante, le museau, la gorge et le ventre crème, de grosses babines à moustaches, une grosse queue effilée ;
// sortie de l'eau (des gouttes perlent encore), elle serre contre elle le petit poisson qu'elle vient d'attraper.
ami('loutre', () => { const c = '#94603C', f = '#64402A', cr = '#F2DFC2', crF = '#D9BC96', nez = '#3A2622', bleu = '#7DB9EA', bleuF = '#4A8FD0', or = '#F7A33A';
  const segQ = [[[246, 338], [296, 356], [340, 340], [350, 300]], [[350, 300], [358, 272], [350, 252], [336, 240]]];
  const largQ = t => 46 - 34 * t;
  const queue = forme(effile(segQ, largQ), c, meche(segQ, largQ, .5, .04, .92, 7, f) + meche(segQ, largQ, -.45, .1, .6, 4, '#B07A52'));
  const TETE_O = 'M200,66 C262,66 306,98 306,144 C306,190 260,220 200,220 C140,220 94,190 94,144 C94,98 138,66 200,66 Z';
  const poisson = place(path('M34,0 L56,-18 C52,-6 52,6 56,18 Z', or, 5) + forme('M-46,0 C-34,-24 6,-26 36,0 C6,26 -34,24 -46,0 Z', bleu, tache('M-50,2 C-20,14 10,14 40,2 V30 H-50 Z', '#D6ECFA') + ligne('M-10,-20 v40 M6,-18 v36 M20,-12 v24', 3.5, bleuF), 5)
    + path('M-18,-17 Q-10,-34 12,-30 Q10,-22 12,-14 Z', bleuF, 4) + rond(-30, -4, 5, T) + rond(-28, -6, 1.8, '#fff') + ligne('M-44,4 q5,4 10,2', 3), 198, 268, 1.22, -6);
  const bras = () => tuyau('M146,238 C128,262 136,284 164,286', 21, c) + ell(168, 284, 14, 11, f, 5) + ligne('M160,278 v10 M168,279 v10', 2.5, '#8A5E44');
  const goutte = (x, y, r, a = 0) => tourne(path(`M${x},${n(y - r * 1.6)} q${n(r * 1.2)},${n(r * 1.4)} 0,${n(r * 2.4)} q${n(-r * 1.2)},${n(-r)} 0,${n(-r * 2.4)} Z`, '#7FD0F5', 4) + rond(x - r * .3, y + r * .2, r * .28, '#fff', { opacity: .8 }), a, x, y);
  return bete2({ c, c2: cr, ty: 142, ecart: 42, dy: -8, dj: 22, ej: 24,
    queue,
    corps: 'M134,302 C128,238 160,208 200,208 C240,208 272,238 266,302 C266,350 238,366 200,366 C162,366 134,350 134,302 Z',
    ventre: tache('M150,214 Q200,238 250,214 C256,262 254,320 238,352 Q200,368 162,352 C146,320 144,262 150,214 Z', cr) + ligne('M176,316 q24,8 48,0 M182,338 q18,6 36,0', 3.5, crF),
    pieds: deux(() => path('M128,352 C128,338 146,336 162,340 C178,344 186,352 184,362 C182,370 132,370 128,352 Z', f) + ligne('M142,350 v12 M154,350 v13 M166,352 v11', 3, '#8A5E44')),
    devant: poisson,
    brasG: bras(), brasD: miroir(bras()),
    oreilles: deux(() => circ(108, 108, 17, c) + rond(108, 109, 8, f)),
    tete: TETE_O,
    masque: tache('M90,160 C124,138 166,146 200,164 C234,146 276,138 310,160 L310,236 L90,236 Z', cr) + ligne('M150,86 q20,-10 42,-8', 6, '#B07A52', { opacity: .8 }),
    sousVisage: ell(180, 178, 23, 17, cr, 4) + ell(220, 178, 23, 17, cr, 4) + [[170, 174], [180, 182], [168, 186], [230, 174], [220, 182], [232, 186]].map(([x, y]) => rond(x, y, 2.4, '#A07A5A')).join(''),
    museau: path('M182,152 h36 q6,0 3,6 l-13,13 q-7,6 -14,0 l-13,-13 q-3,-6 3,-6 Z', nez, 4) + rond(192, 157, 3.2, '#fff', { opacity: .7 })
      + bouche(200, 196, 'grand', .78) + moustaches(242, 180, 44, 3),
    objet: goutte(98, 70, 7, -20) + goutte(318, 84, 6, 20) + goutte(328, 128, 4.5, 10) + eclat(76, 196, 7, '#fff', 3) }); });

// ───────────────────────── LE LIÈVRE ─────────────────────────
// Brun-roux moucheté, de TRÈS longues oreilles au bout noir, de grandes pattes arrière : vu de côté, accroupi, la grosse
// cuisse repliée sur son long pied, les fines pattes avant posées devant lui, prêt à bondir ; il tourne la tête vers nous
// et son petit nez remue.
ami('lievre', () => { const c = '#BC7C48', f = '#8A5532', fond = '#9A6238', cr = '#F4E4CB', noir = '#33272B', rose = '#F7B6C4', blanc = '#FDFBF7';
  const OREILLE = 'M-12,0 C-25,-38 -24,-98 0,-128 C24,-98 25,-38 12,0 Z';
  const oreille = (x, y, a) => place(forme(OREILLE, c, tache('M-40,-150 H40 V-100 Q0,-88 -40,-100 Z', noir) + tache('M-5,-4 C-13,-36 -13,-74 0,-92 C13,-74 13,-36 5,-4 Z', rose)), x, y, 1, a);
  const tete = oreille(180, 132, -24) + oreille(222, 132, 8)
    + forme(dEll(200, 184, 84, 70), c, tache('M190,116 Q200,112 210,116 L206,156 Q200,162 194,156 Z', f) + rond(166, 180, 18, cr) + rond(234, 180, 18, cr) + ovale(200, 218, 40, 26, cr))
    + yeux(200, 180, 34, 12) + joues(200, 206, 60, 13, 8)
    + path('M191,202 h18 l-9,9 Z', '#F27CA8', 4) + ligne('M200,211 v5', 4) + bouche(200, 216, 'chat', .9)
    + moustaches(238, 214, 48, 3) + ligne('M174,196 q-7,6 -2,13 M226,196 q7,6 2,13', 3.5);
  const CORPS = 'M62,300 C54,246 92,206 146,204 C196,202 250,222 290,250 C318,272 322,306 304,322 C290,334 250,336 214,344 L110,352 C80,348 64,328 62,300 Z';
  const CUISSE = 'M74,332 C54,290 72,232 128,228 C180,224 210,268 200,310 C194,336 176,348 152,350 L92,350 C84,346 78,340 74,332 Z';
  const PIED = 'M70,354 C68,342 80,338 96,340 C140,342 180,334 206,334 C226,334 238,344 236,355 C234,366 222,370 206,370 L88,370 C76,370 70,364 70,354 Z';
  const mouche = pts => pts.map(([x, y]) => ligne(`M${x - 4},${y + 1} l8,-3`, 3, f)).join('');
  return tuyau('M260,302 C262,324 264,340 268,352', 18, fond) + ell(278, 358, 17, 9, fond) + ligne('M282,355 v6', 2.5, f)          // la patte avant de l'autre côté
    + forme(CORPS, c, tache('M266,246 C300,250 328,282 324,314 C316,332 290,338 262,338 C258,310 258,276 266,246 Z', cr) + mouche([[100, 226], [138, 214], [178, 214]]))
    + forme(dEll(54, 256, 19, 18), blanc, tache('M20,200 H90 V254 Q54,246 20,258 Z', noir))          // la queue : noire dessus, blanche dessous
    + forme(CUISSE, c, ligne('M98,300 q-4,24 10,42', 4, f) + mouche([[110, 258], [146, 252], [98, 282], [170, 276]]))
    + forme(PIED, c, ovale(152, 370, 84, 8, cr)) + ligne('M214,346 q6,7 4,17 M226,348 q4,6 3,13', 3.5, f)
    + tuyau('M290,298 C292,322 298,340 304,352', 20, c) + ell(316, 358, 20, 10, c) + ligne('M314,356 v6 M324,356 v6', 2.5, f)   // la patte avant
    + place(tourne(tete, 6, 200, 250), 60, 0)
    + ligne('M36,216 q-12,12 -8,28 M22,228 q-8,8 -6,18', 4.5)   // il va bondir !
    + eclat(100, 168, 8, '#fff', 3) + eclat(352, 60, 6, '#fff', 3); });

// ───────────────────────── LE MULOT ─────────────────────────
// Tout petit, brun-roux sur le dos et blanc dessous, de grandes oreilles rondes, de gros yeux noirs, une très longue queue
// fine qui s'enroule ; il serre contre lui un bel épi de blé, plus grand que lui (et en a déjà croqué un grain).
ami('mulot', () => { const c = '#B8693A', f = '#8A4A26', b = '#FBF7EE', rose = '#F7A8B8', roseF = '#D97A90', ble = '#F5D98A', bleC = '#FFF1C9', bleF = '#D9A94A', tige = '#E6C266';
  // l'épi, dessiné couché vers la droite à partir de (0, 0) : des grains par paires, leurs barbes, un grain au bout
  const epi = () => { let barbes = '', grains = '';
    for (let i = 0; i < 7; i++) { const x = 12 + 13 * i;
      for (const k of [-1, 1]) { const y = 8 * k;
        barbes += `M${x + 9},${y + 5 * k} l26,${15 * k} `;
        grains += tourne(ell(x, y, 11, 7, ble, 3.5) + ovale(x - 2.5, y - 2, 4.5, 2.2, bleC), 30 * k, x, y); } }
    return ligne(barbes + 'M116,0 l28,0', 2.4) + ligne('M0,0 H100', 4, bleF) + grains + ell(104, 0, 12, 7.5, ble, 3.5) + ovale(101, -2, 5, 2.2, bleC); };
  const main = (x, y) => ell(x, y, 11, 9, rose, 4.5) + ligne(`M${x - 4},${y - 6} v4 M${x + 2},${y - 7} v4`, 2.2, roseF);
  // la tige, tenue en biais à deux mains (de (160, 340) vers le haut à droite), sa feuille, et l'épi au bout
  const ble_ = baton('M160,340 L260,229', 6, tige, 3.5) + path('M236,256 C260,252 284,262 298,284 C280,278 260,272 240,265 Z', '#B9C35A', 3.5)
    + place(epi(), 260, 229, 1, -48);
  return bete2({ c, c2: b, ty: 138, trx: 94, try: 78, ecart: 40, r: 13.5, dy: 0, dj: 26,
    queue: tuyau('M154,350 C100,364 50,344 48,300 C46,262 82,250 96,272 C106,290 86,302 72,288', 6, '#D99A84'),
    corps: 'M144,306 C140,254 168,228 200,228 C232,228 260,254 256,306 C256,350 232,366 200,366 C168,366 144,350 144,306 Z',
    ventre: tache('M156,236 Q200,256 244,236 C256,276 254,330 236,358 Q200,370 164,358 C146,330 144,276 156,236 Z', b),
    pieds: deux(() => ell(166, 360, 26, 12, rose, 6) + ligne('M150,358 v8 M160,360 v8 M170,360 v8', 2.6, roseF)),
    devant: ble_,
    brasG: tuyau('M154,250 C138,278 150,310 172,316', 15, c) + main(182, 316),
    brasD: tuyau('M246,248 C262,262 254,274 236,270', 15, c) + main(226, 268),
    oreilles: deux(() => circ(116, 78, 40, c) + rond(118, 80, 26, rose) + ligne('M104,92 q8,10 22,10', 3, roseF)),
    masque: ovale(200, 184, 40, 26, b) + ligne('M184,74 q16,-8 34,-2', 5, '#D0885A'),
    museau: ovale(200, 172, 10, 7.5, '#F27CA8') + rond(203, 169, 2.4, '#fff', { opacity: .7 }) + ligne('M200,179 v5', 3.5) + bouche(200, 185, 'chat', .9)
      + moustaches(236, 178, 40, 2.6),
    objet: eclat(84, 184, 7, '#fff', 3) + eclat(66, 236, 5, '#fff', 3) }); });

// ───────────────────────── L'OURSON ─────────────────────────
// Un petit ours brun clair tout rond, le museau crème ; il serre un rayon de miel doré qui coule, se lèche le bout du museau,
// et une abeille (gentille) tourne près de lui.
// une petite abeille (x, y : son corps), ailes levées, qui vole vers la gauche
const abeille = (x, y, k = 1, a = 0) => tourne(place(
  ell(4, -14, 10, 14, '#fff', 3.5, { 'fill-opacity': .9 }) + ell(16, -12, 9, 12, '#fff', 3.5, { 'fill-opacity': .9 })
  + forme(dEll(6, 4, 22, 15), '#FFD23F', ligne('M2,-14 v36 M14,-14 v36', 7, T)) + path('M28,4 l8,0 l-8,5 Z', T, 2)
  + rond(-7, 0, 3.6, T) + rond(-6, -1.4, 1.2, '#fff') + ovale(-6, 8, 3.5, 2.4, '#F48FA0', { opacity: .9 }) + ligne('M-12,-8 q-6,-10 -2,-16 M-8,-10 q-2,-10 4,-14', 2.5), x, y, k), a, x, y);
ami('ourson', () => { const c = '#C68A52', f = '#9A6434', cr = '#F3DDB8', nez = '#3A2622', mi = '#F5B335', miF = '#C98A1E', miC = '#FFE08A';
  // le rayon de miel : un morceau cassé, aux bords en vagues, plein d'alvéoles à six côtés (certaines brillent), le miel qui coule
  const rayon = () => { const r = 13.5, w = r * Math.sqrt(3);
    const hexa = (x, y, rr) => 'M' + [0, 1, 2, 3, 4, 5].map(k => { const a = Math.PI / 6 + k * Math.PI / 3; return `${n(x + rr * Math.cos(a))},${n(y + rr * Math.sin(a))}`; }).join(' L') + ' Z';
    let alv = '', brille = '';
    for (let j = 0; j < 5; j++) for (let i = -1; i < 6; i++) { const x = 156 + i * w + (j % 2) * w / 2, y = 244 + j * 1.5 * r;
      alv += path(hexa(x, y, r - 2.8), (i * 3 + j * 5) % 4 === 0 ? miC : '#FFD25A', 3, { stroke: miF });
      if ((i + j * 2) % 3 === 0) brille += rond(n(x - 3.5), n(y - 4.5), 2.6, '#fff', { opacity: .85 }); }
    const R = 'M150,262 C148,246 166,238 182,244 C194,234 214,236 224,244 C240,236 256,246 252,262 L254,300 C258,316 244,326 230,320 C218,330 200,330 190,322 C176,330 156,324 152,310 Z';
    return forme(R, mi, alv + brille)
      + path('M176,322 q3,16 -3,24 q-9,-6 -5,-23 Z', mi, 4) + path('M212,326 q4,20 -3,28 q-9,-8 -5,-27 Z', mi, 4) + path('M238,320 q2,12 -3,17 q-6,-5 -3,-16 Z', mi, 4)
      + rond(171, 334, 2, '#fff', { opacity: .8 }) + rond(207, 340, 2, '#fff', { opacity: .8 }); };
  const bras = () => tuyau('M146,242 C126,262 130,286 152,290', 22, c) + circ(156, 288, 14, c, 6) + ligne('M150,280 q-4,6 0,12', 3, f);
  return bete2({ c, c2: cr, ty: 142, trx: 102, try: 86, ecart: 42, dy: -2, dj: 24,
    corps: 'M120,300 C114,238 156,212 200,212 C244,212 286,238 280,300 C280,350 244,366 200,366 C156,366 120,350 120,300 Z',
    ventre: ovale(200, 314, 52, 48, cr),
    pieds: deux(() => ell(156, 358, 32, 18, c) + ovale(156, 360, 14, 9, cr) + rond(144, 348, 4, cr) + rond(156, 345, 4, cr) + rond(168, 348, 4, cr)),
    devant: rayon(),
    brasG: bras(), brasD: miroir(bras()),
    oreilles: deux(() => circ(116, 74, 30, c) + rond(117, 76, 15, cr)),
    masque: ovale(200, 186, 46, 34, cr) + ligne('M150,92 q20,-12 44,-10', 6, '#DDA570', { opacity: .9 }),
    museau: ovale(200, 170, 16, 11, nez) + rond(205, 166, 4, '#fff', { opacity: .6 }) + ligne('M200,181 v8', 4) + bouche(200, 190, 'sourire', 1.1)
      + path('M212,194 q8,10 20,2 q-2,-10 -14,-10 Z', '#F77E93', 4) + path('M226,170 q4,8 0,12 q-6,-4 0,-12 Z', mi, 3),
    objet: abeille(318, 104, 1, -8) + ligne('M286,118 q-14,6 -10,18 q6,10 18,2', 3, T, { 'stroke-dasharray': '1 9' }) + eclat(78, 170, 8, '#fff', 3) }); });

// ───────────────────────── LE FURET ─────────────────────────
// Crème et brun (les pattes et la queue foncées), un masque sombre sur les yeux, de petites oreilles claires ; dressé sur ses
// pattes arrière, le corps long et souple qui ondule, il brandit tout fier la chaussette rayée qu'il vient de chiper.
ami('furet', () => { const cr = '#F5E6C8', crF = '#D8B88E', br = '#7A5238', brF = '#5A3A26', ma = '#6A4630', b = '#FDFBF7', rose = '#F2A0B0', rouge = '#E0393E';
  const segC = [[[196, 330], [178, 290], [228, 262], [214, 226]], [[214, 226], [206, 206], [202, 196], [200, 186]]];
  const largC = t => 94 - 30 * t;
  const CORPS_F = effile(segC, largC, true);
  const segQ = [[[226, 334], [274, 352], [320, 334], [326, 292]], [[326, 292], [330, 264], [318, 248], [302, 248]]];
  const largQ = t => 24 + 10 * Math.sin(t * Math.PI);
  const QF = touffue(segQ, largQ, 6, .9);
  const queue = path(QF, br) + decoupe(QF, tache(auBout(segQ, largQ, .7), brF) + meche(segQ, largQ, .3, .1, .6, 3.5, '#9A6E50')) + path(QF, 'none');
  const cuisse = () => forme('M146,312 C130,326 132,354 156,362 L184,362 C190,342 182,322 166,312 C160,308 152,308 146,312 Z', br, ligne('M144,330 q-2,14 6,24', 3.5, brF));
  const pied = () => ell(160, 362, 28, 11, br) + ligne('M142,360 v7 M152,362 v7', 3, brF);
  const chaussette = place(forme('M-15,0 h30 v56 q0,22 -20,22 h-30 q-16,0 -16,-14 q0,-14 16,-14 h20 Z', '#FDFBF7',
      [14, 30, 46].map(y => pave(-40, y, 60, 9, 0, rouge)).join('') + pave(-50, 62, 30, 30, 0, rouge)) + rect(-18, -8, 36, 14, 4, '#5C8DF0', 5), 106, 196, 1, 14);
  const TETE_F = 'M200,62 C254,62 288,92 288,132 C288,168 256,196 218,204 Q200,208 182,204 C144,196 112,168 112,132 C112,92 146,62 200,62 Z';
  const tete = deux(() => circ(128, 92, 20, cr) + rond(129, 94, 10, rose))
    + forme(TETE_F, cr, tache('M100,40 H300 V118 C270,104 236,104 200,116 C164,104 130,104 100,118 Z', '#C9A07A')
      + tache('M108,124 C132,108 168,110 200,126 C232,110 268,108 292,124 L294,150 C268,160 236,156 216,146 Q200,152 184,146 C164,156 132,160 106,150 Z', ma)
      + tache('M140,160 C160,150 186,150 200,158 C214,150 240,150 260,160 C262,196 236,210 200,210 C164,210 138,196 140,160 Z', b) + ligne('M150,80 q22,-12 48,-10', 5, '#DDBB94'))
    + rond(162, 132, 16, cr) + rond(238, 132, 16, cr) + yeux(200, 132, 38, 10.5) + joues(200, 162, 58, 12, 7.5)
    + ell(200, 174, 10, 7.5, rose, 4) + ligne('M200,181 v5', 3.5) + bouche(200, 187, 'grand', .78) + moustaches(226, 180, 34, 2.6, '#8C7A6A');
  return queue + deux(cuisse) + deux(pied)
    + forme(CORPS_F, cr, tache('M120,296 C160,280 240,280 280,300 V380 H120 Z', crF) + ligne('M190,240 q10,8 20,0 M186,262 q10,8 20,0', 3, crF))
    + deux(cuisse) + deux(pied)
    // la patte gauche lève la chaussette, la droite est repliée contre la poitrine
    + tuyau('M178,236 C150,232 124,216 112,192', 17, br) + chaussette + circ(108, 188, 13, br, 5)
    + tuyau('M226,238 C246,252 244,272 222,276', 16, br) + ell(218, 276, 12, 10, br, 5)
    + tourne(tete, 6, 200, 204)
    + ligne('M74,232 q-12,4 -16,16 M84,252 q-10,8 -10,20', 4.5) + eclat(318, 120, 8, '#fff', 3) + eclat(78, 120, 6, '#fff', 3); });

module.exports = L;

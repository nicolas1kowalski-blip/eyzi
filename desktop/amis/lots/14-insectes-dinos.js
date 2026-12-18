// LES PETITES BÊTES ET LES DINOSAURES (lot 14) : le ver de terre, le bourdon, la luciole, la cigale, la sauterelle,
// le tyrannosaure, le stégosaure, le ptérodactyle, le vélociraptor, le bébé dinosaure.
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, tuyau, oeil, joue, OB } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (une tige, une antenne, une patte fine)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
const P = ([x, y]) => `${n(x)},${n(y)}`;
// Les formes allongées qui suivent une courbe (un corps de ver, une queue, un cou) : une suite de courbes de Bézier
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
// des traits EN TRAVERS de la courbe aux endroits ts (les anneaux d'un ver, les plis d'une queue), sur k de la largeur
function travers(segs, larg, ts, k = .8, w = 3.5, c = T, bombe = .25) {
  const { pts, N } = leLong(segs, larg); let d = '';
  for (const t of ts) { const i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, h = larg(i / N) / 2 * k, [x, y] = pts[i];
    d += `M${n(x - uy * h)},${n(y + ux * h)} Q${n(x + ux * h * bombe)},${n(y + uy * h * bombe)} ${n(x + uy * h)},${n(y - ux * h)} `; }
  return ligne(d, w, c);
}
// une bande en travers de la courbe, entre t0 et t1 (la ceinture du ver), à découper dans la forme
function anneau(segs, larg, t0, t1) {
  const { pts, N } = leLong(segs, larg), i0 = Math.round(t0 * N), i1 = Math.round(t1 * N), H = [], B = [];
  for (let i = i0; i <= i1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = 90;
    H.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); B.push([pts[i][0] + dy / l * h, pts[i][1] - dx / l * h]); }
  return 'M' + H.map(P).join(' L') + ' L' + B.reverse().map(P).join(' L') + ' Z';
}
// le point de la courbe en t (pour y accrocher quelque chose)
const surLaCourbe = (segs, larg, t) => { const { pts, N } = leLong(segs, larg); return pts[Math.round(t * N)]; };
// une feuille (ou une aile, une plaque) en amande, de la base b à la pointe p, large de l
function amande(b, p, l) { const dx = p[0] - b[0], dy = p[1] - b[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, vx = uy, vy = -ux;
  const Q = (s, t) => [b[0] + ux * L0 * s + vx * l * t, b[1] + uy * L0 * s + vy * l * t];
  return { d: `M${P(b)} C${P(Q(.22, .66))} ${P(Q(.72, .6))} ${P(p)} C${P(Q(.72, -.6))} ${P(Q(.22, -.66))} ${P(b)} Z`, Q }; }
// une feuille verte avec sa nervure
const feuille = (b, p, l, c = '#5DBB63', cf = '#3E9148', w = 6, cc = '#8ED68A') => { const a = amande(b, p, l);
  return forme(a.d, c, ligne(`M${P(a.Q(.06, 0))} Q${P(a.Q(.5, .1))} ${P(a.Q(.9, 0))}`, 3.5, cf) + ligne(`M${P(a.Q(.25, .32))} Q${P(a.Q(.5, .42))} ${P(a.Q(.75, .3))}`, 5, cc, { opacity: .8 }), w); };
// une aile d'insecte transparente, nervurée (de la base b à la pointe p, large de l)
const aileFine = (b, p, l, c = '#E8F6FF', cf = '#8FBCE0', w = 6) => { const a = amande(b, p, l);
  return path(a.d, c, w, { 'fill-opacity': .82 }) + ligne(`M${P(a.Q(.04, 0))} Q${P(a.Q(.5, .08))} ${P(a.Q(.92, 0))} M${P(a.Q(.3, .04))} L${P(a.Q(.62, .44))} M${P(a.Q(.42, .05))} L${P(a.Q(.74, -.4))} M${P(a.Q(.62, .06))} L${P(a.Q(.86, .3))}`, 3, cf)
    + ligne(`M${P(a.Q(.18, .34))} Q${P(a.Q(.4, .5))} ${P(a.Q(.6, .44))}`, 5, '#fff', { opacity: .8 }); };
// ne garder d'un dessin que ce qui tombe HORS d'une forme
let _hors = 0;
const hors = (d, dedans) => { const id = 'h14-' + (++_hors); return `<clipPath id="${id}"><path d="M-200,-200 H600 V600 H-200 Z ${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${dedans}</g>`; };
// un contour tout poilu (de petites touffes pointues autour d'une ellipse)
const poilu = (cx, cy, rx, ry, nb, h, sens = 1) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = i * 2 * Math.PI / nb, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
    if (!i) d = `M${n(x)},${n(y)}`; else { const m = a - sens * Math.PI / nb * .3, tx = cx + (rx + h) * Math.cos(m), ty = cy + (ry + h) * Math.sin(m), m2 = a - Math.PI / nb, cx2 = cx + (rx + h * .2) * Math.cos(m2), cy2 = cy + (ry + h * .2) * Math.sin(m2);
      d += ` Q${n(cx2)},${n(cy2)} ${n(tx)},${n(ty)} L${n(x)},${n(y)}`; } }
  return d + ' Z'; };
// un œil de profil fermé de bonheur (un arc)
const oeilJoie = (x, y, r = 10, w = 5.5) => ligne(`M${n(x - r)},${n(y + 2)} Q${x},${n(y - r * 1.3)} ${n(x + r)},${n(y + 2)}`, w);
// deux petits arcs de mouvement (il bouge, il vibre)
const vibre = (x, y, r, a = 0) => tourne(ligne(`M${x},${n(y - r)} q${n(r * .5)},${r} 0,${n(2 * r)} M${n(x + r * .7)},${n(y - r * 1.4)} q${n(r * .7)},${n(r * 1.4)} 0,${n(2.8 * r)}`, 4.5), a, x, y);

// ───────────────────────── LE VER DE TERRE ─────────────────────────
// Tout rose et annelé, avec sa ceinture plus foncée : il sort de sa petite motte de terre en ondulant, une feuille posée sur
// la tête comme un chapeau, un grand sourire ; un peu plus loin, le bout de sa queue sort aussi de terre et fait coucou.
ami('ver-de-terre', () => { const c = '#F7A1B9', f = '#DC7593', cl = '#FFD3DF', ce = '#E97F9E', te = '#9A6440', teF = '#6E4428', teC = '#BC8659', pi = '#B9B2BE';
  // le corps, du trou jusque sous la tête
  const segs = [[[180, 348], [180, 314], [142, 286], [168, 248]], [[168, 248], [192, 212], [238, 196], [214, 140]]], larg = t => 64 - 4 * t;
  const TUBE = effile(segs, larg), HX = 208, HY = 116, HEAD = dEll(HX, HY, 84, 74);
  const penche = -8;
  const corps = path(TUBE, 'none', 16) + tourne(path(HEAD, 'none', 16), penche, HX, HY + 40) + tache(TUBE, c)
    + decoupe(TUBE, tache(anneau(segs, larg, .44, .58), ce) + travers(segs, larg, [.08, .16, .24, .32, .4, .62, .7, .78, .86], 1.1, 4.5, f, .3)
      + travers(segs, larg, [.44, .58], 1.1, 4.5, fonce(ce, .8), .3) + meche(segs, larg, -.55, .06, .9, 7, cl, { opacity: .85 }));
  // la tête (un peu penchée), sa feuille-chapeau
  const fe = amande([140, 58], [282, 40], 50);
  const chapeau = baton('M146,56 C132,50 124,36 130,22', 4, '#3E9148', 4)
    + forme(fe.d, '#5DBB63', ligne(`M${P(fe.Q(.04, 0))} Q${P(fe.Q(.5, .06))} ${P(fe.Q(.94, 0))}`, 4, '#3E9148') + [.3, .52, .74].map(s => ligne(`M${P(fe.Q(s, 0))} L${P(fe.Q(s + .12, .44))} M${P(fe.Q(s, 0))} L${P(fe.Q(s + .12, -.44))}`, 3, '#3E9148')).join('')
      + ligne(`M${P(fe.Q(.2, .36))} Q${P(fe.Q(.45, .5))} ${P(fe.Q(.7, .34))}`, 6, '#9BE08F', { opacity: .9 }));
  const tete = tache(HEAD, c) + decoupe(HEAD, ligne('M140,96 Q150,64 186,52', 10, cl, { opacity: .9 }) + tache(`M120,150 Q208,214 296,150 V210 H120 Z`, ce, { opacity: .35 }))
    + yeux(HX, HY + 4, 33, 11.5) + joues(HX, HY + 28, 54, 13, 8) + bouche(HX, HY + 30, 'grand', 1.15)
    + ligne(`M${HX - 66},${HY - 30} q6,-8 14,-10 M${HX + 52},${HY - 40} q8,2 14,10`, 3.5, f, { opacity: .7 }) + chapeau;
  // la motte de terre, le trou, le bord de devant
  const MOTTE = 'M48,388 C56,340 110,306 196,306 C284,306 344,338 354,388 Z';
  const motte = forme(MOTTE, te, tache('M40,358 Q200,392 360,350 V400 H40 Z', teF, { opacity: .45 }) + ligne('M86,340 Q120,316 170,312', 8, teC, { opacity: .9 })
      + [[96, 364, 7, 5], [262, 368, 8, 5.5], [318, 360, 5, 4], [142, 372, 5, 3.5]].map(([x, y, rx, ry]) => ell(x, y, rx, ry, pi, 3.5) + rond(x - rx * .3, y - ry * .35, rx * .3, '#fff', { opacity: .7 })).join('')
      + ligne('M226,352 q8,-5 16,0 M118,346 q7,-4 14,0 M292,384 q8,-5 16,0', 3.5, teF));
  const trou = ell(180, 324, 48, 14, '#4A2E1A', 6);
  const bord = tache('M128,324 A52,14 0 0 0 232,324 L232,364 L128,364 Z', te) + ligne('M132,326 A48,14 0 0 0 228,326', 6);
  // le bout de la queue qui sort plus loin et fait coucou
  const segQ = [[[300, 344], [298, 318], [314, 300], [336, 302]]], largQ = t => 26 - 4 * t;
  const QUEUE = effile(segQ, largQ);
  const queue = ell(300, 346, 22, 7, '#4A2E1A', 5) + forme(QUEUE, c, travers(segQ, largQ, [.3, .55, .8], 1.1, 3.5, f, .3) + meche(segQ, largQ, -.5, .1, .8, 4, cl, { opacity: .8 }))
    + tache('M276,346 A24,7 0 0 0 324,346 L324,356 L276,356 Z', te) + ligne('M278,348 A22,7 0 0 0 322,348', 5)
    + vibre(358, 296, 10, -20);
  // des miettes de terre qui sautent
  const miettes = [[116, 296, 6, 20], [100, 312, 4.5, -10], [252, 292, 5, 40], [262, 314, 3.8, 0]].map(([x, y, r, a]) => tourne(path(`M${x - r},${y} l${r},${-r} l${r * 1.1},${r * .6} l${-r * .3},${r} l${-r * 1.2},${r * .2} Z`, teC, 3), a, x, y)).join('');
  const touffe = path('M70,352 C66,330 58,318 48,312 C64,314 74,326 78,342 C80,322 86,306 96,298 C94,318 92,334 90,350 C96,336 104,328 114,326 C106,336 100,346 98,356 Z', '#5DBB63', 5) + ligne('M60,320 Q70,330 74,346 M92,310 Q88,330 88,348', 3, '#3E9148');
  return motte + touffe + trou + corps + bord + tourne(tete, penche, HX, HY + 40) + queue + miettes + eclat(70, 280, 8, '#fff', 3) + eclat(336, 230, 6, '#fff', 3); });

// ───────────────────────── LE BOURDON ─────────────────────────
// Tout rond et tout poilu (le contour en petites touffes), de face : un bonnet noir sur la tête, le visage jaune, une bande
// noire, une bande jaune et le derrière tout blanc ; deux petites ailes qui vrombissent, deux antennes, des petites pattes
// aux pelotes de pollen orange ; il serre une grosse fleur rose contre lui et la respire, les yeux fermés de bonheur.
ami('bourdon', () => { const j = '#FFE04F', jF = '#E9AE22', jC = '#FFF3B0', nr = '#2E2A33', nrC = '#5A5462', b = '#FDFBF7', bF = '#D8D3E0', po = '#FF9F2E', poF = '#D9741A',
    rose = '#F27CA8', roseF = '#D2558A', roseC = '#FFB8D2', vf = '#5DBB63', vF = '#3E9148';
  const CX = 196, CY = 210, RX = 126, RY = 134;
  const CORPS = poilu(CX, CY, RX, RY, 50, 10, 1);
  // une limite de bande toute frangée (les poils d'une couleur qui entrent dans l'autre), de gauche à droite
  const frange = (y0, d = 16) => { const pts = []; for (let x = CX - RX - 24; x <= CX + RX + 24; x += 13) { const u = (x - CX) / RX; pts.push([x, y0 + d * (1 - u * u)]); } return pts; };
  const touffes = (pts, s) => pts.slice(1).map((p, i) => { const q = pts[i]; return `Q${n((p[0] + q[0]) / 2 - 3)},${n((p[1] + q[1]) / 2 + s * 13)} ${P(p)}`; }).join(' ');
  const bande = (y0, y1, c) => { const h = frange(y0), bas = frange(y1).reverse(); return tache('M' + P(h[0]) + ' ' + touffes(h, 1) + ' L' + P(bas[0]) + ' ' + touffes(bas, -1) + ' Z', c); };
  const poils = (pts, c, w = 3.5) => ligne(pts.map(([x, y]) => `M${x},${y} q-3,6 -1,12`).join(' '), w, c);
  const dedans = tache(dEll(CX, CY, RX + 20, RY + 20), j)
    + bande(30, 98, nr) + bande(214, 246, nr) + bande(282, 420, b)
    + tache('M60,250 Q196,300 332,250 V282 H60 Z', jF, { opacity: .25 }) + tache('M60,316 Q196,380 332,316 V400 H60 Z', bF, { opacity: .6 })
    + poils([[120, 130], [270, 128], [104, 196], [288, 196], [150, 224], [244, 226]], jF) + poils([[118, 226], [196, 236], [272, 224]], nrC) + poils([[150, 310], [236, 310], [196, 322], [120, 300], [270, 298]], bF)
    + poils([[160, 80], [232, 80], [196, 70]], nrC)
    + ligne('M104,150 Q116,112 150,96', 10, jC, { opacity: .9 });
  // les ailes (derrière), les antennes
  const ailes = aileFine([150, 104], [70, 30], 46) + aileFine([126, 128], [52, 96], 30) + aileFine([242, 104], [322, 30], 46) + aileFine([266, 128], [340, 96], 30)
    + vibre(40, 40, 10, -30) + vibre(352, 44, 10, 200);
  const antennes = baton('M172,92 C166,70 154,56 140,52', 3, nr, 4) + baton('M220,92 C226,70 238,56 252,52', 3, nr, 4) + circ(138, 50, 9, nr, 5) + circ(254, 50, 9, nr, 5)
    + rond(135, 47, 3, '#fff', { opacity: .8 }) + rond(251, 47, 3, '#fff', { opacity: .8 });
  // les pattes du bas, avec leurs pelotes de pollen
  const patte = (x, s) => baton(`M${x},330 Q${x + 4 * s},352 ${x + 14 * s},362`, 7, nr, 4) + ell(x + 18 * s, 364, 13, 8, nr, 5) + circ(x + 3 * s, 346, 12, po, 5) + rond(x - 1 * s, 342, 4, '#FFD08A');
  // la fleur qu'il serre contre lui
  const FX = 290, FY = 214;
  const fleur = baton(`M220,318 C238,292 266,256 ${FX},${FY}`, 7, vf, 4) + feuille([246, 282], [298, 290], 28, vf, vF, 5)
    + [0, 1, 2, 3, 4, 5].map(i => { const a = (i * 60 - 90) * Math.PI / 180, x = FX + 26 * Math.cos(a), y = FY + 26 * Math.sin(a); return tourne(ell(x, y, 20, 15, rose, 5), i * 60 - 90, x, y) + rond(x - 4 * Math.cos(a), y - 4 * Math.sin(a), 5, roseC); }).join('')
    + circ(FX, FY, 15, '#FFD23F', 5) + [[-5, -4], [5, -3], [0, 5]].map(([u, v]) => rond(FX + u, FY + v, 2.4, jF)).join('');
  const bras = baton('M126,262 Q170,286 222,274', 10, nr, 4) + circ(226, 272, 10, nr, 4) + baton('M268,258 Q262,276 248,282', 10, nr, 4) + circ(244, 284, 10, nr, 4);
  return ailes
    + path(CORPS, j, 8) + decoupe(CORPS, dedans) + path(CORPS, 'none', 8) + patte(160, -1) + patte(232, 1)
    + antennes
    + yeux(CX - 14, 176, 32, 11, 'joie') + joues(CX - 14, 196, 54, 13, 8) + bouche(CX - 14, 202, 'sourire', 1)
    + fleur + bras
    + [[316, 160], [328, 178], [306, 148]].map(([x, y]) => rond(x, y, 3.5, '#FFD23F', { stroke: T, 'stroke-width': 2.5 })).join('')
    + eclat(46, 200, 8, '#fff', 3) + eclat(66, 236, 5, '#fff', 3); });

// ───────────────────────── LA LUCIOLE ─────────────────────────
// Un petit insecte brun qui vole, de profil : sa tête ronde au visage clair (elle fait un clin d'œil), deux antennes, ses
// étuis bruns ouverts et ses ailes fines qui vibrent ; son gros derrière s'allume d'une lumière jaune-vert, entouré d'un halo
// clair ; deux petites étoiles brillent près d'elle.
ami('luciole', () => { const br = '#8A5A38', brF = '#64402A', brC = '#B07A50', vi = '#F7D9B0', viF = '#E2B888', lu = '#DDF25A', luC = '#F8FFC2', luF = '#B9D234', ha = '#F5FFD0';
  const AX = 128, AY = 268;
  // le halo de lumière autour du derrière
  const halo = circ(AX, AY, 104, ha, 4, { 'fill-opacity': .45, stroke: '#FFFFFF', 'stroke-opacity': .9, 'stroke-dasharray': '2 14' }) + rond(AX, AY, 82, '#FAFFE0', { opacity: .55 });
  // le derrière lumineux : des anneaux, le dernier tout allumé
  const VENTRE = 'M206,232 C196,198 150,190 110,206 C64,226 52,282 76,316 C100,350 160,348 192,314 C214,290 214,260 206,232 Z';
  const ventre = forme(VENTRE, lu, tache('M206,232 C196,198 150,190 140,198 C150,236 170,290 192,314 C214,290 214,260 206,232 Z', br)
      + ligne('M140,198 C150,236 170,290 192,314', 6, brF) + ligne('M170,200 C180,236 196,270 206,290', 4, brF)
      + rond(108, 266, 34, luC, { opacity: .9 }) + ligne('M84,246 Q92,226 112,218', 8, '#fff', { opacity: .9 })
      + ligne('M120,206 C128,240 138,290 154,330', 4, luF));
  // les ailes fines et les étuis ouverts
  const ailes = aileFine([214, 190], [126, 64], 50) + aileFine([226, 196], [180, 48], 40)
    + forme(amande([212, 196], [110, 120], 44).d, br, ligne('M206,196 Q160,150 118,124', 5, brF) + ligne('M196,182 Q160,154 130,136', 6, brC, { opacity: .9 }))
    + vibre(88, 70, 10, -40);
  // les pattes
  const pattes = baton('M222,262 L210,300 L220,318', 3, brF, 4) + baton('M240,258 L240,298 L254,312', 3, brF, 4) + baton('M204,262 L182,290 L188,312', 3, brF, 4);
  // la tête et le visage
  const HX = 278, HY = 172;
  const tete = forme(dEll(234, 222, 46, 40), br, ligne('M206,206 Q220,190 244,188', 6, brC))
    + baton(`M${HX - 6},${HY - 60} C${HX - 16},${HY - 92} ${HX - 38},${HY - 112} ${HX - 60},${HY - 116}`, 3, brF, 4) + baton(`M${HX + 22},${HY - 56} C${HX + 30},${HY - 92} ${HX + 48},${HY - 110} ${HX + 70},${HY - 112}`, 3, brF, 4)
    + circ(HX - 62, HY - 116, 8, lu, 4.5) + circ(HX + 72, HY - 112, 8, lu, 4.5)
    + forme(dEll(HX, HY, 74, 66), br, ovale(HX + 12, HY + 20, 58, 46, vi) + ligne(`M${HX - 50},${HY - 30} Q${HX - 36},${HY - 56} ${HX - 6},${HY - 60}`, 9, brC, { opacity: .9 }))
    + yeux(HX + 12, HY + 10, 26, 10.5, 'clin') + joues(HX + 12, HY + 32, 44, 11, 7) + bouche(HX + 12, HY + 34, 'sourire', .9);
  // la petite patte qui salue
  const salut = baton('M254,250 C278,262 306,262 324,248', 4, brF, 4) + circ(328, 244, 7, brF, 4);
  const lueurs = [[46, 250, 5], [70, 340, 4], [150, 372, 4.5], [206, 336, 3.5]].map(([x, y, r]) => rond(x, y, r, '#fff', { opacity: .95 })).join('');
  return halo + lueurs + ailes + ventre + pattes + tete + salut
    + etoile(50, 140, 16, '#FFF6B8', 4.5) + etoile(84, 104, 10, '#FFF6B8', 4); });

// ───────────────────────── LA CIGALE ─────────────────────────
// Brun doré, de face, posée sur une branche de pin : une grosse tête très large, ses deux yeux tout au bout sur deux bosses
// claires, trois petits rubis sur le front ; ses deux grandes ailes transparentes aux nervures dorées ouvertes comme une cape ;
// elle lève une patte et chante à tue-tête au soleil (deux notes s'envolent).
ami('cigale', () => { const c = '#C9973F', cF = '#94672A', cC = '#E9C47A', dome = '#F7E6B4', ai = '#EEF8FF', aiF = '#B88A44', bois = '#8A5A30', boisF = '#62401F', boisC = '#B07A48',
    pin = '#3FA65A', pinF = '#2B7A44', so = '#FFD23F', soF = '#F29A2E', rubis = '#F2546A';
  // la branche de pin et ses touffes d'aiguilles
  const BR = 'M44,344 C100,338 200,334 290,336 C320,337 344,332 362,326 L366,346 C346,354 320,358 290,357 C200,356 110,360 48,366 Z';
  const aiguilles = (x, y, a0, nb, l) => Array.from({ length: nb }, (_, i) => { const a = (a0 + (i - (nb - 1) / 2) * 18) * Math.PI / 180; return baton(`M${x},${y} L${n(x + l * Math.cos(a))},${n(y + l * Math.sin(a))}`, 3, pin, 3); }).join('');
  const branche = aiguilles(56, 354, 190, 6, 36) + aiguilles(352, 338, -12, 6, 36) + aiguilles(250, 340, 80, 5, 30)
    + forme(BR, bois, ligne('M66,354 q16,-4 32,0 M120,350 q24,-4 48,0 M222,348 q24,-4 48,0 M300,350 q20,-4 40,-2', 3.5, boisF) + ligne('M60,348 Q160,338 300,341', 5, boisC, { opacity: .8 }));
  // une grande aile transparente : sa nervure dorée tout le long du bord, ses cellules
  const aile = () => { const a = amande([178, 204], [38, 318], 80), q = (s, t) => P(a.Q(s, t));
    return path(a.d, ai, 6, { 'fill-opacity': .82 }) + decoupe(a.d, ligne(`M${q(0, -.2)} Q${q(.5, -.62)} ${q(1, 0)}`, 9, aiF)
        + ligne(`M${q(.02, 0)} Q${q(.5, -.12)} ${q(.96, -.02)} M${q(.05, .1)} Q${q(.4, .3)} ${q(.62, .38)} M${q(.3, .06)} Q${q(.55, .1)} ${q(.8, .3)}`, 3.5, aiF)
        + ligne(`M${q(.62, -.5)} Q${q(.66, 0)} ${q(.6, .5)} M${q(.8, -.4)} Q${q(.84, 0)} ${q(.8, .36)} M${q(.44, -.4)} L${q(.46, -.06)}`, 3, aiF)
        + ligne(`M${q(.15, .3)} Q${q(.35, .48)} ${q(.55, .44)}`, 6, '#fff', { opacity: .9 }))
      + path(a.d, 'none', 6); };
  // le corps : le ventre annelé, le thorax et sa marque, la tête très large
  const ventre = forme(dEll(200, 292, 54, 48), c, ovale(200, 312, 36, 34, cC) + ligne('M150,282 Q200,298 250,282 M152,304 Q200,320 248,304 M160,324 Q200,338 240,324', 4.5, cF));
  const thorax = forme(dEll(200, 232, 70, 42), c, deux(() => tache('M170,214 C160,226 164,244 178,250 C182,238 180,224 170,214 Z', cF)) + ligne('M200,200 V262', 4, cF) + ligne('M148,226 Q160,208 186,202', 7, cC));
  const TETE = 'M104,152 C104,108 150,90 200,90 C250,90 296,108 296,152 C296,192 256,214 200,214 C144,214 104,192 104,152 Z';
  const tete = forme(TETE, c, ovale(200, 178, 66, 34, cC) + ligne('M132,122 Q150,102 184,98', 8, cC, { opacity: .9 }) + ligne('M188,190 v12 M200,192 v12 M212,190 v12', 3, '#C79C52'))
    + baton('M178,98 Q170,82 158,76', 2, cF, 3) + baton('M222,98 Q230,82 242,76', 2, cF, 3)
    + [[186, 112], [200, 106], [214, 112]].map(([x, y]) => circ(x, y, 4.5, rubis, 2.5)).join('')
    + deux(() => forme(dEll(108, 150, 34, 34), dome, tache('M70,160 Q108,196 146,160 V190 H70 Z', '#E8CF8E') + ligne('M86,136 Q94,122 108,118', 5, '#fff', { opacity: .9 })))
    + yeux(200, 152, 92, 12.5) + joues(200, 186, 62, 13, 8) + bouche(200, 180, 'o', 1.35);
  // les pattes : deux qui tiennent la branche, une sur le cœur, une levée bien haut
  const pattes = baton('M166,318 L156,340', 5, cF, 4) + baton('M234,318 L244,340', 5, cF, 4) + ell(152, 344, 10, 6, cF, 4) + ell(248, 344, 10, 6, cF, 4)
    + baton('M146,252 Q156,276 184,270', 6, cF, 4) + circ(188, 268, 8, c, 4)
    + baton('M262,236 Q300,232 318,194', 6, cF, 4) + circ(320, 188, 9, c, 4) + ligne('M334,166 l8,-8 M340,184 l12,-2 M318,164 l2,-12', 4);
  // le soleil et les deux notes
  const note = (x, y, a) => tourne(ligne(`M${x},${y} v-30 q10,6 16,16`, 5) + ell(x - 7, y + 1, 9, 7, T, 0), a, x, y);
  const soleil = circ(52, 60, 24, so, 6) + rond(46, 54, 7, '#FFF3B0') + Array.from({ length: 8 }, (_, i) => { const a = i * 45 * Math.PI / 180; return ligne(`M${n(52 + 34 * Math.cos(a))},${n(60 + 34 * Math.sin(a))} L${n(52 + 46 * Math.cos(a))},${n(60 + 46 * Math.sin(a))}`, 6, soF); }).join('');
  return branche + deux(aile) + ventre + thorax + pattes + tete + soleil + note(312, 80, 10) + note(356, 112, -8) + eclat(358, 214, 7, '#fff', 3); });

// ───────────────────────── LA SAUTERELLE ─────────────────────────
// Vert vif, de profil, posée sur un grand brin d'herbe qui plie sous elle : ses grandes pattes arrière pliées en V, la cuisse
// rayée en arêtes, prêtes à la détendre comme un ressort ; ses deux très longues antennes, ses ailes repliées sur le dos ; elle
// tourne la tête vers nous avec un sourire plein de dents (« attention, je vais sauter ! »).
ami('sauterelle', () => { const c = '#7FD34A', f = '#4FA42C', cl = '#C9F296', cF2 = '#5BB43A', he = '#2E9E5B', heF = '#1F7A44', heC = '#6CCB8A';
  // le brin d'herbe
  const HERBE = 'M18,394 C80,340 210,306 320,306 C356,306 382,316 398,336 C376,328 352,326 324,328 C222,332 108,362 44,398 Z';
  const herbe = forme(HERBE, he, ligne('M40,388 C110,342 220,318 330,316', 4, heF) + ligne('M60,372 C130,334 220,316 300,314', 5, heC, { opacity: .8 }));
  // les pattes arrière : la cuisse en pilon (du bassin au genou), la jambe fine qui redescend jusqu'au brin d'herbe
  const cuisse = (k, ombre) => { const segs = [[[180, 266], [160, 236], [126, 190], [100, 160]]], larg = t => 16 + 36 * (1 - t) ** .7;
    return forme(effile(segs, larg, true), k, travers(segs, larg, [.2, .34, .48, .62, .76], .9, 3.5, ombre, -.7) + meche(segs, larg, -.5, .1, .8, 5, cl, { opacity: .7 }))
      + circ(100, 160, 11, k, 6); };
  const jambe = (k, ombre) => baton('M98,164 L70,250 L58,316', 6, k, 4) + [.3, .5, .7].map(t => { const x = 98 - 30 * t * 1.2, y = 164 + 120 * t; return rond(x - 6, y, 3, ombre); }).join('')
    + ell(60, 322, 13, 7, k, 4) + ligne('M48,324 l-8,4 M56,328 l-4,6', 3.5);
  const loin = place(jambe(f, fonce(f, .8)), 18, -2);
  // le corps : le ventre annelé, les ailes repliées, le dos
  const VENTRE = 'M226,232 C170,218 110,224 74,248 C60,258 62,282 82,288 C124,300 186,296 232,282 Z';
  const ventre = forme(VENTRE, c, tache('M60,270 C120,290 190,292 240,276 V320 H60 Z', cl) + ligne('M112,236 q-8,26 2,56 M146,230 q-8,30 0,62 M180,228 q-6,30 0,62', 3.5, f) + [[96, 262], [128, 268], [162, 270], [196, 268]].map(([x, y]) => rond(x, y, 3.2, f)).join(''));
  const AILE = amande([228, 230], [70, 244], 40);
  const aile = forme(AILE.d, cF2, ligne(`M${P(AILE.Q(.04, 0))} L${P(AILE.Q(.96, 0))}`, 3.5, f) + [.3, .5, .7].map(s => ligne(`M${P(AILE.Q(s, 0))} L${P(AILE.Q(s + .12, -.5))} M${P(AILE.Q(s, 0))} L${P(AILE.Q(s + .12, .5))}`, 3, f)).join('')
    + ligne(`M${P(AILE.Q(.2, -.3))} L${P(AILE.Q(.7, -.34))}`, 5, cl, { opacity: .8 }));
  const dos = forme('M206,212 C232,196 270,204 280,232 C288,258 270,282 240,284 C214,286 196,266 196,244 C196,230 198,220 206,212 Z', c, ligne('M214,214 Q240,204 262,214', 6, cl) + ligne('M206,250 Q236,262 274,250', 4, f) + ligne('M204,232 Q238,240 278,230', 3.5, f) + [[228, 222], [250, 224], [238, 268], [260, 266]].map(([x, y]) => rond(x, y, 3.5, f)).join(''));
  // les petites pattes de devant (une sur l'herbe, une qui fait signe)
  const devant = baton('M226,278 L226,306 L238,316', 5, f, 4) + baton('M254,278 L262,304 L276,312', 5, f, 4);
  const signe = baton('M286,248 Q312,256 334,240', 5, c, 4) + circ(338, 236, 8, c, 4) + vibre(354, 222, 8, -30);
  // la tête (tournée vers nous), les antennes
  const HX = 300, HY = 170;
  const antennes = baton(`M${HX - 26},${HY - 62} C250,40 170,14 84,36`, 2.5, f, 3) + baton(`M${HX - 4},${HY - 70} C284,20 220,-4 140,6`, 2.5, f, 3);
  const tete = forme(dEll(HX, HY, 64, 74), c, ovale(HX + 6, HY + 40, 46, 30, cl) + ligne(`M${HX - 46},${HY - 30} Q${HX - 34},${HY - 62} ${HX - 4},${HY - 66}`, 8, cl, { opacity: .9 }))
    + yeux(HX + 4, HY + 4, 27, 11) + joues(HX + 4, HY + 28, 44, 11, 7) + bouche(HX + 4, HY + 30, 'dents', .95) + ligne(`M${HX - 3},${HY + 31} v9 M${HX + 11},${HY + 31} v9`, 2.5, '#C9CCD6');
  // le ressort : de petits traits sous le pied, prêts à sauter
  const ressort = ligne('M30,300 q-10,-8 -6,-20 M18,318 q-12,-4 -14,-16', 4);
  return herbe + loin + antennes + ventre + aile + dos + devant + jambe(c, f) + cuisse(c, f) + tete + signe + ressort + eclat(170, 120, 8, '#fff', 3) + eclat(36, 150, 6, '#fff', 3); });

// ───────────────────────── LE TYRANNOSAURE ─────────────────────────
// Debout sur ses deux grosses pattes, de trois quarts : orange, des rayures plus foncées sur le dos, la tête et la queue ; une
// énorme tête ronde qui éclate de rire (de toutes petites dents arrondies), de grands yeux rieurs ; ses deux bras minuscules
// (l'un fait coucou), son gros ventre crème, sa grosse queue posée par terre. Un gentil géant.
ami('tyrannosaure', () => { const c = '#FF9B3D', f = '#DE6A1E', cl = '#FFC17A', ve = '#FFE7B8', veF = '#EBC98C', ongle = '#FFF6E0', bo = '#B8324A', la = '#F77E93';
  // la queue, posée par terre derrière lui
  const segQ = [[[250, 246], [318, 252], [364, 290], [384, 344]]], largQ = t => 84 - 66 * t;
  const QUEUE = effile(segQ, largQ);
  const raie = (x0, y0, x1, y1, w) => ligne(`M${x0},${y0} L${x1},${y1}`, w, f);
  const queue = forme(QUEUE, c, tache('M250,300 C300,300 350,330 392,360 L400,400 H240 Z', clair(c, .25)) + raie(296, 236, 288, 262, 12) + raie(332, 252, 318, 276, 11) + raie(362, 278, 344, 296, 10) + raie(382, 308, 362, 318, 8)
    + meche(segQ, largQ, -.6, .05, .7, 6, cl, { opacity: .8 }));
  // la patte de derrière (plus foncée) et la grosse patte de devant
  const pied = (x, y, k) => path(`M${x - 44},${y + 14} C${x - 48},${y - 8} ${x - 28},${y - 20} ${x},${y - 20} C${x + 28},${y - 20} ${x + 44},${y - 8} ${x + 40},${y + 14} Z`, k)
    + [-30, -10, 12].map(u => path(`M${x + u - 9},${y + 14} q0,-14 9,-14 q9,0 9,14 Z`, ongle, 4.5)).join('');
  const k2 = fonce(c, .88);
  const loin = forme('M150,286 C150,260 196,254 206,284 L204,340 L160,340 Z', k2) + pied(170, 352, k2);
  const pres = pied(250, 352, c) + forme('M214,300 C206,262 236,240 268,248 C298,256 306,290 292,316 L280,344 L230,344 C222,330 216,316 214,300 Z', c, raie(276, 252, 264, 268, 10) + ligne('M226,288 Q238,262 262,256', 6, cl));
  // le corps et son ventre crème rayé
  const CORPS = 'M134,212 C130,170 182,150 236,164 C292,178 318,232 300,282 C286,322 236,338 196,326 C158,314 138,268 134,212 Z';
  const corps = forme(CORPS, c, tache('M120,214 C150,222 196,270 222,338 L120,338 Z', ve) + ligne('M134,236 q16,8 34,4 M140,262 q18,8 40,4 M150,288 q20,8 46,2 M164,312 q18,6 40,0', 4, veF)
    + raie(232, 160, 224, 186, 12) + raie(266, 172, 252, 196, 12) + raie(292, 196, 274, 214, 11) + ligne('M206,176 Q240,170 270,186', 7, cl, { opacity: .8 }));
  // les deux bras minuscules : l'un contre le ventre, l'autre fait coucou
  const main2 = (x, y) => circ(x, y, 9, c, 5) + ligne(`M${x - 4},${y - 8} l-4,-7 M${x + 4},${y - 8} l3,-8`, 0) ;
  const bras = baton('M176,262 Q164,276 166,290', 9, c, 4) + circ(168, 294, 9, c, 4)
    + baton('M160,246 Q140,246 126,236', 9, c, 4) + circ(122, 232, 9, c, 4) + ligne('M114,226 l-7,-3 M118,220 l-4,-7', 3.5) + vibre(98, 228, 9, 0);
  // la grosse tête qui rit
  const TETE = 'M38,126 C32,82 70,44 134,38 C198,32 256,60 264,112 C270,156 244,190 204,198 C168,204 94,206 64,190 C46,180 40,156 38,126 Z';
  const BOUCHE = 'M66,146 Q136,172 206,148 C200,186 170,206 136,206 C100,206 72,186 66,146 Z';
  const dents = [.16, .33, .5, .67, .84].map(t => { const x = (1 - t) ** 2 * 66 + 2 * t * (1 - t) * 136 + t * t * 206, y = (1 - t) ** 2 * 146 + 2 * t * (1 - t) * 172 + t * t * 148; return circ(x, y + 1, 7, '#fff', 3.5); }).join('');
  const tete = forme(TETE, c, tache('M30,160 C80,210 200,214 270,160 V230 H30 Z', clair(c, .2)) + raie(212, 44, 206, 70, 13) + raie(240, 60, 228, 82, 12) + raie(258, 88, 242, 104, 11) + raie(182, 38, 180, 60, 12)
      + ligne('M74,78 Q100,52 144,48', 9, cl, { opacity: .9 }))
    + forme(BOUCHE, bo, ovale(138, 200, 32, 13, la) + dents)
    + ligne('M66,146 Q136,172 206,148', 6)
    + rond(52, 118, 4, T) + rond(66, 110, 4, T)
    + ligne('M96,70 q16,-10 32,-2 M166,62 q18,-8 34,2', 6, f)
    + yeux(148, 98, 36, 15)
    + ovale(80, 136, 14, 9, '#F48FA0', { opacity: .9 }) + ovale(220, 130, 14, 9, '#F48FA0', { opacity: .9 });
  return queue + loin + corps + pres + bras + tete + eclat(30, 236, 8, '#fff', 3) + eclat(330, 120, 8, '#fff', 3) + eclat(352, 152, 5, '#fff', 3); });

// ───────────────────────── LE STÉGOSAURE ─────────────────────────
// De profil, bien trapu sur ses quatre pattes courtes : le dos tout rond couvert d'une double rangée de grandes plaques en
// losange (orange, celles de derrière plus foncées), quatre piquants crème au bout de la queue relevée ; une toute petite tête
// tournée vers nous, qui mâchonne tranquillement une feuille de fougère.
ami('stegosaure', () => { const c = '#9C8BE6', f = '#7462C4', cl = '#C9BEF7', ve = '#E4DCFF', veF = '#BDB0EE', pl = '#FFB347', plF = '#DE7F22', plC = '#FFD898', pl2 = '#F08A3A', pi = '#FFF3D6', piF = '#E2CFA4', vf = '#5DBB63', vF = '#3E9148';
  const EX = 206, EY = 256, ERX = 108, ERY = 90;
  // une plaque en losange posée sur le dos à l'angle th (en degrés, sur l'ellipse du dos), haute de h
  const plaque = (th, h, k, kf, kc) => { const a = th * Math.PI / 180, x = EX + (ERX - 8) * Math.cos(a), y = EY + (ERY - 8) * Math.sin(a), nrm = Math.atan2(Math.sin(a) / ERY, Math.cos(a) / ERX) * 180 / Math.PI + 90, w = h * .78;
    return place(path(`M0,10 L${n(-w / 2)},${n(-h * .45)} L0,${-h} L${n(w / 2)},${n(-h * .45)} Z`, k, 7) + tache(`M0,${n(-h * .2)} L${n(-w * .24)},${n(-h * .5)} L0,${n(-h * .8)} L${n(w * .24)},${n(-h * .5)} Z`, kc)
      + ligne(`M0,2 L0,${n(-h * .86)}`, 3.5, kf), n(x), n(y), 1, n(nrm)); };
  const loinP = [[236, 82], [261, 96], [287, 94], [312, 78], [334, 58]].map(([t, h]) => plaque(t, h, pl2, plF, pl)).join('');
  const presP = [[222, 64], [249, 94], [274, 102], [300, 92], [324, 74], [345, 52]].map(([t, h]) => plaque(t, h, pl, plF, plC)).join('');
  // la queue relevée et ses quatre piquants
  const segQ = [[[124, 294], [76, 300], [30, 292], [4, 258]]], largQ = t => 58 - 40 * t;
  const pique = (a, l, k, kf) => g(path(`M-11,4 Q-7,${n(-l * .55)} 0,${-l} Q7,${n(-l * .55)} 11,4 Z`, k, 6) + ligne(`M-3,-12 Q-2,${n(-l * .5)} 0,${n(-l * .8)}`, 3, '#fff', { opacity: .9 }), `rotate(${a})`);
  const pq = (t, a, l, k = pi, kf = piF) => { const { pts, N } = leLong(segQ, largQ), [x, y] = pts[Math.round(t * N)]; return place(pique(a, l, k, kf), n(x), n(y)); };
  const queue = pq(.4, 14, 60) + pq(.6, -4, 68) + pq(.79, -22, 66) + pq(.96, -40, 58)
    + forme(effile(segQ, largQ), c, meche(segQ, largQ, .55, .05, .95, 7, ve) + meche(segQ, largQ, -.4, .1, .8, 5, cl, { opacity: .8 }))
    ;
  // les pattes : courtes et rondes, trois ongles crème
  const patte = (x, k) => rect(x - 22, 300, 44, 66, 16, k) + path(`M${x - 26},372 q0,-14 26,-14 q26,0 26,14 Z`, k, 6) + [-14, 0, 14].map(u => path(`M${x + u - 7},372 q0,-10 7,-10 q7,0 7,10 Z`, pi, 4)).join('');
  const k2 = fonce(c, .86);
  // le corps tout rond, ses taches et son ventre clair
  const CORPS = dEll(EX, EY, ERX, ERY);
  const corps = forme(CORPS, c, tache('M80,300 Q206,360 330,290 V360 H80 Z', ve) + ligne('M118,322 q10,6 20,0 M168,332 q10,6 20,0 M222,332 q10,6 20,0 M272,320 q10,6 20,0', 3.5, veF)
    + [[164, 220, 12], [208, 204, 10], [250, 224, 13], [142, 262, 9], [278, 262, 9], [208, 248, 9]].map(([x, y, r]) => rond(x, y, r, cl)).join('')
    + ligne('M126,200 Q164,172 210,170', 9, cl, { opacity: .9 }));
  // la petite tête (de trois quarts) au bout d'un cou court, la fougère dans la bouche
  const HX = 338, HY = 262;
  const fougere = baton('M350,290 C368,294 386,288 402,272', 3.5, vf, 3.5) + [[360, 292, -40], [373, 290, -50], [386, 284, -60], [397, 276, -70], [364, 293, 120], [377, 290, 110], [390, 283, 100]].map(([x, y, a]) => place(path('M0,0 C5,-8 15,-10 24,-7 C15,1 7,3 0,0 Z', vf, 3.5), x, y, 1, a)).join('');
  const tete = forme('M292,232 C304,220 322,222 330,236 L322,282 L296,276 Z', c) + forme(dEll(HX, HY, 46, 38), c, ovale(HX + 6, HY + 20, 34, 16, ve) + ligne(`M${HX - 30},${HY - 18} Q${HX - 18},${HY - 34} ${HX + 4},${HY - 36}`, 7, cl))
    + yeux(HX + 2, HY - 4, 17, 8.5) + joues(HX + 2, HY + 14, 30, 9, 6) + fougere + ligne(`M${HX - 8},${HY + 22} q10,8 20,2`, 5) + rond(HX + 26, HY + 6, 2.6, T) + rond(HX + 34, HY + 4, 2.6, T);
  return echelle(loinP + queue + patte(130, k2) + patte(246, k2) + corps + presP + patte(158, c) + patte(276, c) + tete
    + eclat(372, 190, 8, '#fff', 3) + eclat(352, 160, 5, '#fff', 3), .9, 200, 372); });

// ───────────────────────── LE PTÉRODACTYLE ─────────────────────────
// En plein vol, de face, ses deux grandes ailes de peau levées (le long doigt sur le bord, la petite main au pli de l'aile,
// le bord festonné) ; une longue crête rouge qui part en arrière de la tête, un long bec jaune entrouvert (il crie « youpi ! »),
// un petit ventre clair et deux petites pattes qui pendent.
ami('pterodactyle', () => { const c = '#5FB2EA', f = '#3A86C4', cl = '#A6D8F7', me = '#8FCBF2', meF = '#5E9FD6', meC = '#C6E7FB', cr = '#F2604A', crF = '#C8402E', crC = '#FF9A86', bec = '#FFC94A', becF = '#E09A22', becC = '#FFE79A', ve = '#E2F3FD';
  // une aile (celle de gauche ; l'autre en miroir)
  const BORD = 'M186,214 C162,186 132,142 108,108 C88,80 60,38 28,8';
  const AILE = BORD + ' Q52,62 44,120 Q66,138 80,176 Q108,186 128,220 Q158,226 178,262 Z';
  const aile = () => forme(AILE, me, tache('M108,108 C120,150 150,196 178,240 L186,214 Z', meC, { opacity: .8 }) + ligne(BORD, 13, f) + ligne('M108,110 L48,122 M108,110 L84,176 M110,112 L130,218', 3.5, meF)
      + ligne('M62,56 Q84,84 100,110', 4, meC))
    + [[96, 94, -30], [108, 90, 0], [120, 94, 30]].map(([x, y, a]) => tourne(ell(x, y, 5.5, 9, c, 4.5), a, x, y)).join('') + circ(108, 108, 10, c, 5) + vibre(24, 120, 9, 200);
  // le corps, les pattes
  const corps = forme(dEll(200, 236, 36, 50), c, ovale(200, 252, 24, 32, ve) + ligne('M188,244 q12,5 24,0 M188,260 q12,5 24,0', 3, '#BFDDF0') + ligne('M176,214 Q182,198 196,194', 6, cl));
  const pattes = baton('M188,280 L182,304', 5, c, 4) + baton('M212,280 L218,304', 5, c, 4) + ligne('M176,306 l6,-4 l6,4 M212,306 l6,-4 l6,4', 4);
  // la tête, sa crête, son bec
  const HX = 204, HY = 150;
  const crete = forme('M172,128 C160,100 150,70 132,34 C158,52 180,80 200,112 Z', cr, ligne('M182,116 C170,94 158,70 142,46', 4, crF) + ligne('M168,112 C160,90 152,72 140,50', 5, crC, { opacity: .9 }));
  const becs = path('M236,170 C266,174 296,178 330,182 C302,194 262,196 236,188 Z', bec, 6) + path('M236,170 L330,182 C302,188 262,188 236,184 Z', '#C93A52', 0)
    + forme('M232,134 C270,132 316,142 356,160 C326,168 280,170 236,168 Z', bec, ligne('M250,142 Q290,142 330,154', 5, becC, { opacity: .9 })) + ligne('M236,168 C280,170 326,168 356,160', 5);
  const tete = crete + forme(dEll(HX, HY, 46, 42), c, ovale(HX + 6, HY + 22, 30, 16, ve) + ligne(`M${HX - 30},${HY - 18} Q${HX - 18},${HY - 34} ${HX + 2},${HY - 38}`, 7, cl))
    + becs + yeux(HX + 4, HY - 4, 20, 9.5) + joues(HX + 2, HY + 16, 32, 10, 6) + rond(HX + 92, HY + 2, 2.6, T);
  return deux(aile) + pattes + corps + tete
    + ligne('M140,300 q16,-6 32,0 M228,300 q16,-6 32,0', 4.5) + eclat(330, 90, 8, '#fff', 3) + eclat(70, 220, 6, '#fff', 3); });

// ───────────────────────── LE VÉLOCIRAPTOR ─────────────────────────
// Petit et vif, debout sur ses deux pattes, en plein élan : tout couvert de plumes turquoise (le ventre plus clair), une crête
// de plumes sur la tête, de petits bras-ailes à plumes (l'un fait coucou), une longue queue au bout en éventail ; à son pied,
// sa grande griffe relevée (toute ronde au bout). Il tire un bout de langue, l'air malicieux.
ami('velociraptor', () => { const c = '#2BBFAE', f = '#1E8F84', cl = '#8DE6D8', ve = '#D4F7EE', veF = '#A6E3D4', ro = '#F2607A', roC = '#FF9AAD', pa = '#F2B33D', paF = '#C98A1E', gr = '#FFF3D6';
  // une plume (une amande) de la base b à la pointe p, son bout coloré
  const plume = (b, p, l, k, bout) => { const a = amande(b, p, l); return forme(a.d, k, (bout ? tache(`M${P(a.Q(.62, -1))} L${P(a.Q(.62, 1))} L${P(a.Q(1.2, 1))} L${P(a.Q(1.2, -1))} Z`, bout) : '') + ligne(`M${P(a.Q(.05, 0))} L${P(a.Q(.85, 0))}`, 3, fonce(k, .75)), 5.5); };
  // des rangées de petites plumes en écailles
  const ecailles = (x0, y0, nx, ny, pas, k) => { let d = ''; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * pas + (j % 2) * pas / 2, y = y0 + j * pas * .7; d += `M${x - pas / 2},${y} q${pas / 2},${pas * .5} ${pas},0 `; } return ligne(d, 3, k); };
  // la longue queue et son éventail de plumes
  const segQ = [[[170, 240], [120, 244], [70, 230], [40, 186]]], largQ = t => 50 - 34 * t;
  const queue = plume([44, 196], [14, 146], 26, c, ro) + plume([48, 192], [40, 134], 26, f, roC) + plume([40, 200], [6, 182], 24, f, ro)
    + forme(effile(segQ, largQ), c, ecailles(40, 196, 8, 5, 20, f) + meche(segQ, largQ, .5, .05, .9, 8, ve));
  // le pied : trois doigts, et la grande griffe relevée (en crochet, toute ronde au bout)
  const pied = (k) => baton('M-6,0 L36,2', 9, k, 4) + baton('M-4,0 L24,8', 9, k, 4) + ell(41, 2, 7, 5, gr, 3.5) + ell(29, 9, 6, 5, gr, 3.5)
    + baton('M2,-2 Q10,-10 12,-20', 9, k, 4) + path('M4,-24 C2,-46 26,-56 42,-40 C32,-42 24,-38 22,-26 Q14,-18 4,-24 Z', gr, 5) + ligne('M12,-32 Q18,-44 32,-44', 3, '#fff');
  const jambeLoin = baton('M176,284 L160,318 L166,342', 10, paF, 4) + place(pied(paF), 168, 346);
  const jambe = baton('M222,298 L214,326 L226,344', 11, pa, 4) + ligne('M209,314 h12 M213,330 h12', 3, paF) + place(pied(pa), 228, 348);
  // le corps, le cou et la tête d'un seul tenant (un seul contour)
  const CORPS = 'M136,236 C134,198 176,176 222,180 C258,184 282,206 282,240 C282,276 246,298 204,298 C164,298 138,272 136,236 Z';
  const segN = [[[230, 216], [252, 196], [262, 176], [282, 148]]], largN = t => 52 - 12 * t, COU = effile(segN, largN, true);
  const TETE = 'M248,132 C246,96 276,78 306,80 C340,82 368,98 376,122 C382,146 364,160 334,162 L288,164 C264,162 250,150 248,132 Z';
  const crete = plume([282, 92], [226, 60], 22, f, ro) + plume([288, 88], [244, 38], 22, c, roC) + plume([298, 86], [272, 28], 22, f, ro) + plume([308, 86], [304, 32], 20, c, roC);
  const brasLoin = plume([262, 236], [292, 268], 16, f) + plume([270, 230], [304, 252], 16, f) + baton('M252,226 Q272,236 290,236', 9, f, 4);
  const corps = path(CORPS, 'none', 16) + path(COU, 'none', 16) + path(TETE, 'none', 16)
    + tache(CORPS, c) + decoupe(CORPS, tache('M170,300 C210,300 262,284 290,236 L300,320 H160 Z', ve) + ligne('M200,296 q14,-4 26,-14 M226,290 q12,-6 22,-18', 3, veF) + ecailles(150, 206, 7, 4, 22, f) + ligne('M150,214 Q172,192 206,188', 8, cl, { opacity: .9 }))
    + tache(COU, c) + decoupe(COU, ecailles(236, 160, 3, 4, 18, f) + meche(segN, largN, .62, .05, 1, 16, ve))
    + tache(TETE, c) + decoupe(TETE, tache('M250,140 C280,170 340,170 384,130 V180 H250 Z', ve) + ligne('M262,104 Q280,86 306,86', 7, cl));
  // la cuisse en plumes, par-dessus la jambe
  const CUISSE = 'M196,236 C222,226 248,244 244,274 C240,298 226,310 216,314 C202,298 188,280 186,260 C186,248 190,240 196,236 Z';
  const cuisse = forme(CUISSE, c, ecailles(190, 252, 3, 4, 16, f) + ligne('M198,246 Q212,236 230,240', 5, cl));
  // le petit bras à plumes qui fait coucou (pas de griffes : une petite main ronde)
  const coucou = plume([262, 244], [254, 286], 20, c, ro) + plume([280, 240], [282, 282], 20, f, roC) + plume([296, 232], [306, 270], 18, c, ro)
    + baton('M240,240 Q274,246 306,222', 11, c, 4) + circ(310, 218, 10, c, 4) + vibre(332, 206, 9, -20);
  const visage = yeux(304, 112, 24, 11) + joues(302, 134, 40, 10, 6) + rond(368, 118, 3, T)
    + ligne('M316,146 Q342,156 368,140', 5) + path('M338,150 q4,14 14,12 q6,-6 0,-14 Z', '#F77E93', 4);
  return queue + jambeLoin + brasLoin + crete + corps + visage + jambe + cuisse + coucou
    + eclat(358, 234, 8, '#fff', 3) + eclat(110, 120, 6, '#fff', 3) + ligne('M96,322 h30 M106,338 h22', 4.5); });

// ───────────────────────── LE BÉBÉ DINOSAURE ─────────────────────────
// Il vient d'éclore : un gros œuf crème à taches, fendu en zigzag ; il en sort sa grosse tête verte toute ronde, s'accroche au
// bord avec ses deux petites pattes, et sa queue à petits piquants dépasse par un trou de la coquille ; il porte encore le haut
// de la coquille sur la tête comme un chapeau. Il découvre le monde, tout content.
ami('bebe-dinosaure', () => { const v = '#7DCB4E', vF = '#4E9F2E', vC = '#BDEB8E', ve = '#EAF8BF', pq = '#FFD23F', pqF = '#E0A21C', oe = '#FFF4DE', oeF = '#E9D6B2', oeC = '#FFFDF6', ta = '#8CCFE8', taF = '#5FAFD3';
  // les taches de l'œuf
  const taches = (lst) => lst.map(([x, y, rx, ry]) => ovale(x, y, rx, ry, ta) + ovale(x - rx * .2, y - ry * .25, rx * .45, ry * .4, '#B8E2F2')).join('');
  // le fond de l'œuf (l'intérieur, derrière lui)
  const ZIG = [[78, 262], [96, 240], [114, 262], [134, 236], [154, 260], [176, 234], [198, 258], [220, 232], [242, 258], [262, 234], [282, 260], [302, 238], [322, 262]];
  const dedans = path('M84,250 C92,206 140,192 200,192 C260,192 308,206 316,250 Z', oeF, 6);
  // le corps (on voit le haut de sa poitrine) et la tête
  const HX = 200, HY = 152;
  const bebe = forme('M146,196 C150,180 250,180 254,196 L258,262 L142,262 Z', v, ovale(200, 238, 34, 30, ve))
    + forme(dEll(HX, HY, 84, 72), v, ovale(HX, HY + 34, 56, 30, vC) + [[140, 110, 7], [258, 116, 6], [262, 140, 4.5], [134, 136, 4.5]].map(([x, y, r]) => rond(x, y, r, vC)).join('')
      + ligne(`M${HX - 62},${HY - 24} Q${HX - 50},${HY - 50} ${HX - 20},${HY - 58}`, 8, '#fff', { opacity: .45 }))
    + yeux(HX, HY + 2, 34, 13.5) + joues(HX, HY + 28, 56, 13, 8) + bouche(HX, HY + 30, 'grand', .85) + rond(HX - 8, HY + 18, 2.6, T) + rond(HX + 8, HY + 18, 2.6, T);
  // le devant de la coquille, fendu en zigzag
  const AVANT = 'M' + ZIG.map(P).join(' L') + ' C324,340 270,386 200,386 C130,386 76,340 78,262 Z';
  const avant = forme(AVANT, oe, taches([[110, 300, 14, 10], [150, 340, 9, 7], [252, 300, 16, 11], [292, 330, 9, 12], [204, 366, 12, 7], [180, 292, 7, 6], [322, 290, 6, 8]])
    + ligne('M96,300 Q104,350 150,372', 10, oeC) + tache('M240,380 C290,370 320,340 326,290 V400 H240 Z', oeF, { opacity: .45 }));
  // ses deux petites pattes accrochées au bord
  const patte = (x, y, a) => place(path('M-21,-8 C-21,-24 21,-24 21,-8 L21,6 Q14,18 7,8 Q0,20 -7,8 Q-14,18 -21,6 Z', v, 6) + ligne('M-7,0 v8 M7,0 v8', 3, vF) + ligne('M-12,-14 q6,-5 14,-4', 4, vC) + [[-14, 11], [0, 13], [14, 11]].map(([u, w]) => ovale(u, w, 3.6, 2.6, '#FFFDF6')).join(''), x, y, 1, a);
  const pattes = baton('M158,216 Q142,228 134,244', 14, v, 4) + baton('M242,216 Q260,226 266,242', 14, v, 4) + patte(128, 254, -8) + patte(272, 252, 8);
  // la queue qui sort par un trou de la coquille
  const segQ = [[[308, 322], [340, 322], [366, 304], [372, 272]]], largQ = t => 30 - 22 * t;
  const queue = ell(310, 324, 14, 18, '#7A6A54', 5) + [.3, .55, .78].map(t => { const [x, y] = surLaCourbe(segQ, largQ, t); return place(path('M-7,4 L0,-12 L7,4 Z', pq, 4), x, y - 12 + t * 4, 1, t * 40); }).join('')
    + forme(effile(segQ, largQ), v, meche(segQ, largQ, .5, .1, .9, 6, vC));
  // le chapeau de coquille, un peu de travers
  const CHAPEAU = 'M132,110 C136,62 166,34 202,34 C238,34 266,62 270,110 L256,94 L240,112 L224,92 L208,112 L192,92 L176,112 L160,94 L146,112 Z';
  const chapeau = tourne(forme(CHAPEAU, oe, taches([[176, 62, 10, 7], [232, 70, 12, 8], [206, 90, 6, 5]]) + ligne('M150,90 Q156,58 186,46', 8, oeC)), -12, 200, 100);
  // des miettes de coquille par terre
  const miette = (x, y, a, k = 1) => place(path('M-12,6 L-6,-8 L4,-4 L12,-10 L10,6 Z', oe, 4.5), x, y, k, a);
  return dedans + bebe + avant + queue + pattes + chapeau
    + miette(60, 378, -10) + miette(344, 380, 16, .8) + miette(36, 356, 30, .6)
    + eclat(346, 200, 9, '#fff', 3) + eclat(58, 200, 7, '#fff', 3) + eclat(330, 120, 5, '#fff', 3); });

module.exports = L;

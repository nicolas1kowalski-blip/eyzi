// LES ANCIENS AMIS REDESSINÉS, LE PRINTEMPS (lot 19) : l'escargot, le hérisson, la coccinelle, la chenille, le papillon,
// la poule, le poussin, le mouton, la chèvre, le caneton, le chien, le chat, le lapin, la tortue, la souris.
// (Ils existaient déjà sous la forme d'anciennes petites images de la banque : ce sont les mêmes amis, dans le style maison.)
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, CORPS_BETE, pm, nez, tuyau, oeil, joue, OEUF, OB } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (une tige, une antenne, une sangle)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
const P = ([x, y]) => `${n(x)},${n(y)}`;
// une spirale (la coquille de l'escargot) : du rayon r0 (à l'angle a0, en degrés) au rayon r1, en « tours » tours
const spirale = (cx, cy, r0, r1, tours, a0 = 0) => { let d = ''; const N = Math.round(tours * 90);
  for (let i = 0; i <= N; i++) { const t = i / N, a = (a0 + t * tours * 360) * Math.PI / 180, r = r0 + (r1 - r0) * t; d += (i ? ' L' : 'M') + P([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return d; };
// ne garder d'un dessin que ce qui tombe HORS d'une forme (la bouchée dans une feuille) : le cadre entier, moins la forme
let _trou = 0;
const sauf = (d, dedans) => { const id = 'trou19-' + (++_trou);
  return `<clipPath id="${id}"><path d="M-200,-200 H600 V600 H-200 Z ${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${dedans}</g>`; };
// un point d'une courbe de Bézier [p0, p1, p2, p3] (t entre 0 et 1)
const bez = ([a, b, c, d], t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
// une feuille en amande, de la base b à la pointe p, large de l (rend son contour, et de quoi placer des points dessus)
function amande(b, p, l) { const dx = p[0] - b[0], dy = p[1] - b[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, vx = uy, vy = -ux;
  const Q = (s, t) => [b[0] + ux * L0 * s + vx * l * t, b[1] + uy * L0 * s + vy * l * t];
  const g = [b, Q(.22, .66), Q(.72, .6), p], dr = [p, Q(.72, -.6), Q(.22, -.66), b];
  return { d: `M${P(b)} C${P(g[1])} ${P(g[2])} ${P(p)} C${P(dr[1])} ${P(dr[2])} ${P(b)} Z`, Q, g, dr }; }
// La bête assise (comme au lot 02) : la tête peut pencher (penche), chaque bras se dessine à part (brasG, brasD),
// un collier passe sous le menton (cou), un objet se glisse devant le ventre (devant), le corps peut changer (corps).
const BRAS = 'M142,254 C118,268 116,304 132,316 C146,318 153,300 151,276 Z';
const bras = (c, bout) => forme(BRAS, c, bout ? tache('M100,298 H170 V330 H100 Z', bout) + ligne('M128,316 l2,-7 M139,317 l1,-7', 2.6, fonce(bout, .82)) : '');
const leve = (dessin, angle) => tourne(dessin, angle, 146, 262);
function bete2(o) {
  const c = o.c, c2 = o.c2 || clair(c, .6), ty = o.ty ?? 138, trx = o.trx ?? 98, try_ = o.try ?? 84, ey = ty + (o.dy ?? 4), ec = o.ecart ?? 40;
  const tete = (o.oreilles || '') + forme(dEll(200, ty, trx, try_), c, o.masque || '') + (o.sousVisage || '')
    + (o.sansVisage ? '' : yeux(200, ey, ec, o.r ?? 11, o.yeux) + joues(200, ey + 24, ec + 22, 13, 8, o.joue)) + (o.museau || '') + (o.surTete || '');
  return (o.fond || '') + (o.queue || '')
    + forme(o.corps || CORPS_BETE, c, (o.sansVentre ? '' : ovale(200, 306, 42, 48, c2)) + (o.surCorps || ''))
    + (o.pieds ?? deux(() => ell(158, 358, 30, 17, o.pied || c)))
    + (o.devant || '')
    + (o.brasG ?? bras(o.bras || c)) + (o.brasD ?? miroir(bras(o.bras || c)))
    + (o.cou || '')
    + (o.penche ? tourne(tete, o.penche, 200, ty + try_ - 6) : tete)
    + (o.objet || '');
}
// une petite fleur à cinq pétales ronds
// un contour tout en bosses (la laine, une feuille de salade) : nb arcs autour d'une ellipse (comme au lot 02)
const bosses = (cx, cy, rx, ry, nb, gonfle = .62, a0 = 0) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = a0 + i * 2 * Math.PI / nb, x = n(cx + rx * Math.cos(a)), y = n(cy + ry * Math.sin(a));
    if (!i) d = `M${x},${y}`; else { const b = a0 + (i - 1) * 2 * Math.PI / nb, r = n(Math.hypot(rx * Math.cos(a) - rx * Math.cos(b), ry * Math.sin(a) - ry * Math.sin(b)) * gonfle); d += ` A${r},${r} 0 0 1 ${x},${y}`; } }
  return d + ' Z'; };
const fleurette = (x, y, r, c, cc = '#FFD23F', w = 3.5) => [0, 72, 144, 216, 288].map(a => circ(x + r * Math.sin(a * Math.PI / 180), y - r * Math.cos(a * Math.PI / 180), r * .7, c, w)).join('') + circ(x, y, r * .55, cc, w);

// ───────────────────────── L'ESCARGOT ─────────────────────────
// De profil, il avance vers la droite sur une grande feuille : sa grosse coquille orange à la spirale brune bien soulignée,
// son corps beige-vert qui luit, ses deux yeux au bout de deux longues cornes (et deux petites cornes dessous) ;
// derrière lui, sa traînée qui brille.
ami('escargot', () => { const co = '#F59A3A', coF = '#C2602A', coC = '#FFD08A', c = '#D5E59E', f = '#AFC86E', cl = '#F3F9D6', vf = '#4FAE5A', vF = '#3A8F46', vC = '#86D17E';
  // la feuille, couchée sous lui (la pointe à droite), et la traînée qui brille derrière lui
  const FEUILLE = 'M8,362 C50,330 150,326 232,330 C304,334 362,344 392,358 C352,384 282,394 200,394 C118,394 44,388 8,362 Z';
  const feuille = forme(FEUILLE, vf, ligne('M30,350 Q140,330 250,334', 6, vC, { opacity: .7 })) + ligne('M20,362 Q200,356 382,358', 4, vF)
    + ligne('M330,359 l-16,-10 M330,362 l-14,10', 3, vF);
  const trainee = path('M12,360 C32,344 62,340 104,344 L104,368 C62,372 30,372 12,364 Z', '#CBEEFF', 0) + ligne('M22,356 C42,348 66,346 96,348', 5, '#fff')
    + rond(34, 363, 3.2, '#fff') + rond(62, 362, 2.6, '#fff') + rond(84, 364, 2.2, '#fff');
  // le corps : le pied tout du long, le cou qui se dresse et la tête bien ronde
  const CORPS = 'M70,354 C84,338 108,330 140,328 L276,326 C276,302 278,280 282,262 C266,240 264,204 282,176 C298,152 324,142 348,148 C376,156 390,186 386,216 C384,238 374,254 366,264 C368,292 372,318 380,336 C386,354 374,360 358,360 L86,360 C76,360 70,360 70,354 Z';
  const corps = forme(CORPS, c, tache('M30,346 Q200,338 400,340 V380 H30 Z', f) + ligne('M96,352 q12,-6 24,0 q12,-6 24,0 M250,350 q12,-6 24,0 q12,-6 24,0 q12,-6 24,0', 3.5, '#93AE58')
    + ligne('M282,226 Q280,190 300,168', 9, cl, { opacity: .9 }) + ligne('M84,342 Q104,334 132,332', 7, cl, { opacity: .8 })
    + [[300, 286, 4], [318, 304, 3.2], [356, 284, 3.6], [350, 312, 3], [334, 322, 3.4], [302, 318, 3]].map(([x, y, r]) => rond(x, y, r, '#B8CF7A')).join(''));
  // la coquille : un grand rond orange, la spirale (une bande brune le long du sillon), ses stries, son reflet
  const SX = 172, SY = 214, SR = 112, cx = 164, cy = 206;
  const COQ = dEll(SX, SY, SR, SR - 2);
  const coquille = forme(COQ, co, ligne(spirale(cx, cy, SR - 4, 16, 2.4, 50), 18, coF)
      + ligne([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const a = (50 + i * 30) * Math.PI / 180, k = 1 - i / 30; return `M${P([cx + (SR - 26) * k * Math.cos(a), cy + (SR - 26) * k * Math.sin(a)])} L${P([cx + (SR - 4) * k * Math.cos(a), cy + (SR - 4) * k * Math.sin(a)])}`; }).join(' '), 3, coF, { opacity: .55 })
      + ligne('M86,168 Q100,124 146,108', 10, coC, { opacity: .9 }))
    + decoupe(COQ, ligne(spirale(cx, cy, SR + 6, 6, 2.4, 50), 6)) + circ(cx, cy, 6, coF, 4);
  // les cornes : les deux longues, avec un œil au bout, et les deux petites, dessous
  const longue = (x0, y0, qx, qy, x1, y1) => baton(`M${x0},${y0} Q${qx},${qy} ${x1},${y1}`, 12, c, 6) + circ(x1, y1, 19, c, 7) + oeil(x1 + 2, y1 + 1, 11);
  const petite = (x0, y0, x1, y1) => baton(`M${x0},${y0} L${x1},${y1}`, 7, c, 4.5) + circ(x1, y1, 6, c, 4.5);
  return feuille + trainee + eclat(28, 326, 9, '#fff', 3) + eclat(60, 312, 6, '#fff', 3)
    + corps
    + petite(300, 168, 288, 148) + petite(372, 170, 386, 152)
    + longue(318, 152, 304, 110, 298, 68) + longue(352, 152, 368, 110, 372, 64)
    + coquille
    + joues(334, 210, 34, 12, 8) + bouche(334, 214, 'grand', .95); });

// ───────────────────────── LE HÉRISSON ─────────────────────────
// Assis de face, tout rond : un dos couvert de piquants bruns en couches (le bout plus clair), le visage beige en pointe
// jusqu'au petit nez noir, le ventre clair ; il nous salue d'une patte, et une pomme rouge est restée piquée sur son dos.
ami('herisson', () => { const br = '#7A4A2A', pq = '#94603A', pqF = '#6A3E22', bout = '#F4DFBC', vis = '#F2D2A4', visC = '#FBE8C9', visF = '#D9AD78', rose = '#F4A3A8', rouge = '#E0393E', rf = '#B52A30';
  const CX = 200, CY = 218, RX = 128, RY = 124;
  // un piquant : une longue amande pointue, brune, au bout clair (x, y : le milieu de sa base ; a : sa direction, en degrés)
  const piquant = (x, y, a, l, w, c) => { const r = a * Math.PI / 180, ux = Math.cos(r), uy = Math.sin(r), px = -uy, py = ux;
    const Q = (s, t) => P([x + ux * l * s + px * w * t, y + uy * l * s + py * w * t]);
    const d = `M${Q(0, .5)} C${Q(.4, .5)} ${Q(.78, .2)} ${Q(1, 0)} C${Q(.78, -.2)} ${Q(.4, -.5)} ${Q(0, -.5)} Z`;
    return forme(d, c, tache(`M${Q(.62, 1)} L${Q(1.2, 1)} L${Q(1.2, -1)} L${Q(.62, -1)} Z`, bout) + ligne(`M${Q(.1, .12)} L${Q(.52, .04)}`, 3, fonce(c, .82)), 5); };
  // une rangée de piquants autour du dos (de l'angle a0 à l'angle a1, 270 = en haut), un peu penchés vers l'arrière
  const rang = (a0, a1, nb, k, l, w, c) => { let s = '';
    for (let i = 0; i < nb; i++) { const a = a0 + (i + .5) * (a1 - a0) / nb, r = a * Math.PI / 180;
      s += piquant(CX + RX * k * Math.cos(r), CY + RY * k * Math.sin(r), a + (a - 270) * .16, l, w, c); }
    return s; };
  const FACE = 'M200,140 C254,140 286,172 284,210 C282,240 262,256 242,270 C226,282 216,298 200,300 C184,298 174,282 158,270 C138,256 118,240 116,210 C114,172 146,140 200,140 Z';
  const pomme = place(circ(0, 0, 30, rouge) + ligne('M-16,-12 Q-12,-22 -2,-24', 6, '#fff', { opacity: .7 }) + ligne('M10,-18 q4,10 10,14', 4, rf)
    + baton('M2,-28 q2,-14 10,-20', 3, '#8A5A2E', 3) + path('M8,-38 q16,-14 30,-4 q-14,12 -30,4 Z', '#5DBB63', 4) + ligne('M12,-38 q10,-4 20,-2', 2.5, '#3E9148'), 292, 100, 1, 12);
  const patteSalut = tuyau('M262,300 C292,296 306,272 310,252', 20, vis) + circ(316, 242, 15, vis, 6) + ligne('M306,232 l-3,-7 M316,228 v-8 M326,232 l3,-7', 3.5);
  return forme(dEll(CX, CY, RX, RY), br)
    + rang(146, 394, 13, .9, 62, 42, pqF) + rang(152, 388, 12, .7, 58, 40, br) + rang(176, 364, 9, .5, 52, 36, pq)
    + pomme + piquant(296, 92, -66, 30, 14, br) + piquant(280, 100, -132, 26, 12, pq)
    // le ventre, les pieds, la patte posée sur le ventre, celle qui salue
    + ell(200, 324, 66, 40, visC) + ligne('M184,334 q8,6 16,0 M204,346 q8,6 16,0', 3, visF)
    + deux(() => ell(162, 362, 28, 14, vis) + ligne('M148,360 v8 M160,362 v8 M172,360 v8', 3, visF))
    + path('M146,270 C124,284 124,316 140,326 C154,328 160,310 158,288 Z', vis) + ligne('M134,318 l2,-6 M142,322 l2,-6', 2.6, visF)
    + deux(() => circ(134, 166, 18, vis) + rond(135, 168, 9, rose))
    + forme(FACE, vis, ovale(200, 268, 30, 26, visC) + ligne('M150,158 q16,-10 34,-8 M216,150 q18,-2 32,8', 4.5, visF))
    + yeux(200, 210, 36, 11.5) + joues(200, 236, 62, 13, 8)
    + ovale(200, 268, 14, 10.5, T) + rond(205, 264, 3.6, '#fff', { opacity: .75 }) + ligne('M200,278 v4', 3.5) + bouche(200, 284, 'chat', .75)
    + patteSalut + eclat(74, 70, 8, '#fff', 3); });

// ───────────────────────── LA COCCINELLE ─────────────────────────
// Toute ronde, de face, posée sur sa feuille : la grande carapace rouge vif à sept points noirs bien ronds, fendue au milieu,
// la tête noire et ses deux taches blanches où se posent les yeux, deux antennes à boule ; elle lève une patte pour dire bonjour.
ami('coccinelle', () => { const r = '#EE3B32', rF = '#C42A2C', rC = '#FF8F80', nr = '#2B2530', nrC = '#4E4658', vf = '#5DBB63', vF = '#3E9148', vC = '#8ED68A';
  const FEUILLE = 'M22,360 C66,326 296,320 382,344 C340,386 98,396 22,360 Z';
  const feuille = forme(FEUILLE, vf, ligne('M44,350 Q200,326 360,340', 6, vC, { opacity: .7 })) + ligne('M34,360 Q200,352 370,346', 4, vF)
    + ligne('M90,358 l-14,-12 M90,360 l-12,12 M300,350 l-12,-10 M300,352 l-10,12', 3, vF) + baton('M22,360 q-8,2 -12,12', 4, vF, 3);
  const COQUE = dEll(200, 186, 152, 136);
  // les six pattes : deux devant, deux au milieu, une derrière… et une levée pour saluer
  const patte = (d, x, y) => ligne(d, 11) + ell(x, y, 11, 7, nr, 4);
  const pattes = patte('M96,262 L66,300 L60,342', 60, 346) + patte('M304,262 L334,300 L340,342', 340, 346)
    + patte('M130,300 L108,326 L110,346', 108, 350) + patte('M270,300 L292,326 L290,346', 292, 350)
    + patte('M164,320 L152,350', 150, 354);
  const salut = ligne('M268,304 C300,302 330,282 344,250', 11) + circ(348, 242, 11, nr, 4) + rond(345, 238, 3.4, '#fff', { opacity: .7 }) + ligne('M362,218 q10,8 8,22 M372,200 q16,14 12,36', 4.5);
  const points = [[200, 80, 20], [122, 122, 23], [278, 122, 23], [82, 210, 19], [318, 210, 19], [126, 188, 14], [274, 188, 14]];
  return feuille + pattes
    + forme(COQUE, r, tache('M40,200 C60,290 140,330 200,330 C260,330 340,290 360,200 V340 H40 Z', rF)
        + points.map(([x, y, rr]) => rond(x, y, rr, nr) + rond(x - rr * .35, y - rr * .38, rr * .26, nrC)).join('')
        + ligne('M84,118 Q118,70 170,58', 11, rC, { opacity: .9 }) + ligne('M74,150 q2,-8 6,-14', 9, rC, { opacity: .9 }))
    + ligne('M200,52 V180', 6)
    // la tête noire, ses antennes, les taches blanches et le visage
    + baton('M182,210 C178,190 174,172 166,154', 2, nr, 4) + baton('M218,210 C222,190 226,172 234,154', 2, nr, 4)
    + circ(164, 146, 11, nr, 5) + circ(236, 146, 11, nr, 5) + rond(160, 142, 3.5, '#fff', { opacity: .8 }) + rond(232, 142, 3.5, '#fff', { opacity: .8 })
    + ell(200, 266, 90, 72, nr) + ligne('M140,222 Q160,206 186,202', 7, nrC)
    + rond(164, 254, 26, '#fff') + rond(236, 254, 26, '#fff') + yeux(200, 256, 34, 12.5)
    + ovale(134, 290, 13, 8, '#F48FA0') + ovale(266, 290, 13, 8, '#F48FA0')
    + path('M180,290 h40 a20,19 0 0 1 -40,0 Z', '#C93A52', 0) + ovale(200, 302, 10, 5, '#F77E93')
    + salut + eclat(56, 64, 8, '#fff', 3) + eclat(346, 70, 6, '#fff', 3); });

// ───────────────────────── LA CHENILLE ─────────────────────────
// Toute verte, faite de boules qui ondulent derrière elle (chacune avec son ventre clair et son point jaune, ses petites pattes) ;
// sa grosse tête ronde aux deux antennes ; elle tient une feuille de ses petites mains et la grignote : on voit la bouchée en demi-lune.
ami('chenille', () => { const c = '#8CD24E', f = '#5E9F34', cl = '#C8F096', j = '#FFD23F', o = '#FF9F2E', vf = '#3E9F55', vF = '#2B7F40', vC = '#7FCB86';
  // la feuille, dressée à droite (la tige en bas), et la bouchée dans son bord gauche
  const fe = amande([300, 330], [364, 90], 102), bx = 284, by = 196, br = 24;
  const feuille = baton('M300,330 Q304,348 316,362', 5, vF, 4)
    + sauf(dEll(bx, by, br, br), forme(fe.d, vf, ligne(`M${P(fe.Q(.04, 0))} L${P(fe.Q(.96, 0))}`, 5, vF) + [.28, .5, .72].map(s => ligne(`M${P(fe.Q(s, 0))} L${P(fe.Q(s + .16, .42))} M${P(fe.Q(s, 0))} L${P(fe.Q(s + .16, -.42))}`, 3.5, vF)).join('')
      + ligne(`M${P(fe.Q(.3, -.42))} Q${P(fe.Q(.55, -.5))} ${P(fe.Q(.8, -.34))}`, 7, vC, { opacity: .8 })))
    + decoupe(fe.d, circ(bx, by, br, 'none', 8));
  // une boule du corps (x, y : son milieu ; r : son rayon), ses deux petites pattes, son ventre clair et son point jaune
  const boule = (x, y, r, sol = 356) => { const pl = Math.max(6, sol - (y + r * .78));
    return (sol ? [-.45, .45].map(k => rect(x + k * r - 7, y + r * .7, 14, pl + 4, 7, f, 5)).join('') : '')
      + forme(dEll(x, y, r, r), c, ovale(x + r * .1, y + r * .62, r * .82, r * .46, cl) + ligne(`M${P([x - r * .62, y - r * .2])} Q${P([x - r * .52, y - r * .62])} ${P([x - r * .12, y - r * .74])}`, 6, '#fff', { opacity: .55 }))
      + circ(x + r * .12, y - r * .36, r * .19, j, 4); };
  const tete = baton('M180,102 Q172,76 158,54', 5, c, 5) + baton('M220,100 Q230,74 246,54', 5, c, 5) + circ(156, 48, 10, o, 5) + circ(248, 48, 10, o, 5) + rond(153, 45, 3, '#fff', { opacity: .8 }) + rond(245, 45, 3, '#fff', { opacity: .8 })
    + forme(dEll(200, 158, 72, 66), c, ovale(210, 194, 50, 28, cl) + ligne('M148,120 Q162,102 188,96', 9, '#fff', { opacity: .5 }))
    + yeux(210, 148, 30, 11.5) + joues(210, 172, 48, 13, 8)
    + path('M216,180 q12,12 26,0', 'none', 5.5) + path('M242,182 l12,-6 l4,12 Z', vf, 3.5);
  // les petites mains qui tiennent la feuille
  const mains = baton('M244,236 Q262,232 276,228', 9, c, 5) + circ(282, 226, 10.5, c, 5) + baton('M248,264 Q268,266 286,262', 9, c, 5) + circ(292, 260, 10.5, c, 5);
  const miettes = [[262, 204, -20], [258, 224, 30], [268, 150, 10]].map(([x, y, a]) => tourne(path(`M${x - 6},${y} l6,-6 l7,4 l-2,7 l-8,1 Z`, vC, 3), a, x, y)).join('');
  return feuille + boule(58, 316, 31) + boule(106, 268, 37, 306) + boule(160, 300, 40) + boule(212, 248, 42, 0) + tete + mains + miettes
    + eclat(62, 236, 7, '#fff', 3) + eclat(36, 262, 5, '#fff', 3); });

// ───────────────────────── LE PAPILLON ─────────────────────────
// De face, ses quatre ailes grandes ouvertes, orange et roses, bordées de violet semé de points blancs, avec un grand œil
// jaune et bleu sur chaque aile du haut ; un petit corps rond tout souriant, deux antennes enroulées ; il s'est posé sur une
// marguerite et bat des ailes.
ami('papillon', () => { const o = '#FF8A3D', oC = '#FFC27E', oF = '#E0652A', vi = '#7E3FB5', rose = '#F45E9E', roseC = '#FFA9CC', roseF = '#D23F80', j = '#FFD23F', bl = '#3F8FE0',
    co = '#B7A1F2', coF = '#8E74DC', coC = '#DCD0FF', blanc = '#FDFBF7';
  // les ailes de gauche (celles de droite en miroir) : le bord extérieur, et ce qui les ferme près du corps
  const BH = [[[192, 150], [170, 96], [118, 44], [70, 40]], [[70, 40], [26, 36], [12, 84], [26, 126]], [[26, 126], [40, 168], [96, 196], [150, 196]]];
  const AILE_H = `M${P(BH[0][0])} ` + BH.map(s => `C${P(s[1])} ${P(s[2])} ${P(s[3])}`).join(' ') + ' Q176,196 196,186 Z';
  const BB = [[[194, 200], [150, 202], [92, 214], [74, 254]], [[74, 254], [58, 290], [80, 330], [114, 328]], [[114, 328], [152, 326], [184, 280], [198, 232]]];
  const AILE_B = `M${P(BB[0][0])} ` + BB.map(s => `C${P(s[1])} ${P(s[2])} ${P(s[3])}`).join(' ') + ' Z';
  const bordH = `M${P(BH[0][0])} ` + BH.map(s => `C${P(s[1])} ${P(s[2])} ${P(s[3])}`).join(' ');
  const bordB = `M${P(BB[0][0])} ` + BB.map(s => `C${P(s[1])} ${P(s[2])} ${P(s[3])}`).join(' ');
  const points = (segs, ts, k = 0) => ts.map(([i, t]) => bez(segs[i], t)).map(([x, y]) => rond(x, y, 4.2, blanc)).join('');
  const aileH = () => forme(AILE_H, o, tache('M196,120 C176,150 150,176 120,190 L200,200 Z', oC) + ligne(bordH, 34, vi)
      + points(BH, [[0, .55], [0, .8], [1, .05], [1, .35], [1, .65], [1, .92], [2, .25], [2, .55]])
      + ligne('M188,160 L120,96 M184,170 L70,120 M184,178 L104,176', 3.5, oF, { opacity: .7 })
      + circ(86, 98, 25, j, 5) + rond(86, 98, 13, bl) + rond(82, 93, 4.5, '#fff') + rond(132, 150, 9, j));
  const aileB = () => forme(AILE_B, rose, tache('M196,206 C170,220 150,246 140,276 L200,260 Z', roseC) + ligne(bordB, 30, vi)
      + points(BB, [[0, .7], [1, .15], [1, .5], [1, .85], [2, .3]])
      + ligne('M190,214 L112,262 M192,226 L132,300', 3.5, roseF, { opacity: .7 })
      + circ(124, 270, 15, j, 4.5) + rond(124, 270, 6.5, '#FF8A3D'));
  // la marguerite où il s'est posé (un peu de biais), sa tige et ses feuilles
  const marguerite = baton('M200,372 Q202,386 198,398', 6, '#3FA65A', 4) + path('M200,388 q-30,-14 -48,-2 q22,16 48,2 Z', '#5DBB63', 4.5) + path('M202,384 q28,-16 46,-6 q-20,18 -46,6 Z', '#5DBB63', 4.5)
    + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i * 36 * Math.PI / 180, x = 200 + 46 * Math.cos(a), y = 352 + 16 * Math.sin(a);
      return tourne(ell(x, y, 22, 10, blanc, 4.5), i * 36, x, y); }).join('') + ell(200, 352, 28, 12, j, 5) + ovale(194, 349, 12, 4, '#FFE88A');
  // le corps : le ventre rayé, le thorax tout rond, la tête et le visage ; les antennes enroulées
  const antenne = () => baton('M186,98 C176,72 160,48 136,40 C118,34 108,48 116,58 C124,66 136,60 134,50', 3, coF, 3.5);
  return marguerite
    + deux(aileB) + deux(aileH)
    + ligne('M62,196 q-10,10 -10,22', 4.5) + miroir(ligne('M62,196 q-10,10 -10,22', 4.5))
    + ligne('M186,276 L170,334 M214,276 L230,334 M190,262 L158,326 M210,262 L242,326', 4.5)
    + forme(dEll(200, 244, 38, 48), co,
      ligne('M160,232 Q200,246 240,232 M162,256 Q200,270 238,256 M170,278 Q200,290 230,278', 6, coF) + ligne('M180,212 q-8,16 -6,34', 7, coC))
    + circ(200, 184, 26, co) + deux(antenne)
    + forme(dEll(200, 128, 48, 44), co, ligne('M166,108 Q176,92 194,88', 8, coC))
    + yeux(200, 124, 22, 10) + joues(200, 144, 36, 11, 7) + bouche(200, 146, 'grand', .8)
    + eclat(46, 236, 8, '#fff', 3) + eclat(352, 246, 7, '#fff', 3); });

// ───────────────────────── LA POULE ─────────────────────────
// Une poule rousse, de profil, bien installée sur son nid de paille ; elle tourne la tête vers nous et caquette (le bec ouvert) :
// sa crête et ses barbillons rouges, son aile brune aux plumes en écailles, sa queue relevée ; un œuf blanc dépasse du nid.
ami('poule', () => { const c = '#C8622C', f = '#9A441E', cl = '#F2A866', ai = '#94491F', aiF = '#6A3014', aiC = '#C47440', rouge = '#E0393E', rf = '#B52A30', bec = '#FFC02E', becF = '#E0951A',
    pa = '#EDBE4E', paF = '#C48A2A', paC = '#FFE08A', paS = '#B5822E', blanc = '#FDFBF7';
  // la queue relevée : un éventail de plumes
  const plume = (b, p, l, k) => { const a = amande(b, p, l); return forme(a.d, k, ligne(`M${P(a.Q(.12, 0))} L${P(a.Q(.86, 0))}`, 3.5, fonce(k, .7))); };
  const queue = plume([284, 230], [334, 108], 40, f) + plume([290, 236], [364, 142], 40, c) + plume([292, 246], [372, 196], 36, f);
  const CORPS = 'M74,254 C68,196 118,156 184,156 C246,156 292,186 310,228 C322,256 324,286 318,314 L82,314 C76,298 74,276 74,254 Z';
  const AILE = 'M158,216 C196,190 262,192 292,222 C306,248 300,284 268,300 C230,314 180,306 160,280 C148,262 148,232 158,216 Z';
  const ecailles = [[176, 226, 5], [168, 252, 6], [176, 276, 5]].map(([x0, y, nb]) => { let d = ''; for (let i = 0; i < nb; i++) d += `M${x0 + i * 22},${y} q11,13 22,0 `; return d; }).join('');
  const aile = forme(AILE, ai, ligne(ecailles, 4, aiF) + ligne('M196,204 Q236,194 270,206', 7, aiC, { opacity: .8 })
    + [[226, 296], [250, 292], [274, 284]].map(([x, y]) => path(`M${x - 14},${y - 18} q6,24 26,30 q-2,-22 -26,-30 Z`, aiF, 0)).join(''));
  const NID_FOND = dEll(204, 300, 158, 34);
  const NID = 'M40,296 C60,330 128,344 204,344 C280,344 348,330 368,296 C374,350 298,392 204,392 C110,392 34,350 40,296 Z';
  const paille = forme(NID, pa, ligne('M52,318 l26,10 M90,338 l30,6 M140,350 l34,4 M200,356 l36,-2 M252,350 l34,-6 M300,338 l30,-10 M70,350 l40,14 M130,372 l42,6 M214,378 l44,-4 M280,366 l40,-14 M60,330 l-6,18 M344,328 l8,16', 4, paF)
      + ligne('M60,312 q60,22 140,24 q80,0 146,-26', 6, paC, { opacity: .8 }))
    + ligne('M44,300 l-14,-14 M64,316 l-8,-22 M346,316 l10,-22 M362,300 l16,-12 M120,336 l-6,-18', 5, paS);
  const oeuf = tourne(ell(94, 302, 26, 33, blanc) + ligne('M80,286 q4,-10 12,-14', 5, '#fff') + tache('M106,282 q14,14 10,40 q-8,8 -14,6 q12,-22 4,-46 Z', '#E3E2EA'), -18, 94, 302);
  const tete = path('M92,90 C80,62 102,48 116,68 C116,40 146,38 146,64 C160,46 182,58 170,86 Z', rouge) + ligne('M112,70 q4,8 2,16 M142,68 q0,8 -4,16', 3, rf)
    + forme(dEll(124, 132, 56, 54), c, ovale(124, 168, 40, 18, cl) + ligne('M84,106 Q96,88 116,82', 8, '#E88B52', { opacity: .9 }))
    + yeux(124, 126, 21, 10) + joues(124, 150, 40, 12, 7.5)
    + path('M114,170 C104,176 104,196 116,198 C126,196 126,180 120,170 Z', rouge, 5) + path('M134,170 C144,176 146,194 134,196 C126,194 124,180 128,170 Z', rouge, 5)
    + path('M110,140 Q124,134 138,140 L124,160 Z', bec, 5) + path('M116,164 Q124,162 132,164 L124,174 Z', becF, 4.5) + ligne('M118,162 h12', 3, '#8F2437');
  return path(NID_FOND, '#B5852E') + ligne('M70,300 q30,-14 60,-12 M150,286 q30,-6 60,-4 M240,288 q30,0 60,10', 4, paS)
    + queue
    + forme(CORPS, c, ovale(108, 264, 52, 58, cl) + ligne('M96,232 q10,10 22,6 M88,258 q10,10 22,6 M98,284 q10,10 22,6', 3.5, '#E08B4C'))
    + aile + oeuf + paille + tete
    + ligne('M52,120 q-12,8 -12,22 M58,104 q-22,10 -24,40', 4.5) + eclat(300, 70, 8, '#fff', 3) + eclat(52, 232, 6, '#fff', 3); });

// ───────────────────────── LE POUSSIN ─────────────────────────
// Une petite boule de duvet jaune qui trottine (une patte en l'air) en piaillant, le bec orange grand ouvert ;
// ses petites ailes orangées écartées, trois petites plumes sur la tête, deux brins d'herbe à ses pieds.
ami('poussin', () => { const j = '#FFE14D', jF = '#EFB92E', jC = '#FFF4B5', ai = '#FFCB45', aiF = '#E8A034', aiC = '#FFE6A0', o = '#FF8F1F', bec = '#FF9A2E', becF = '#E2741C', vert = '#5DBB63', vC = '#8ED68A';
  const BX = 186;
  // une aile qui pend le long du corps (à gauche), trois petites plumes au bout ; on l'écarte en la tournant autour de l'épaule
  const AILE = 'M120,222 C94,232 82,262 88,292 C92,306 104,308 110,298 C114,308 126,306 128,294 C134,298 140,290 136,280 C138,256 134,236 120,222 Z';
  const aile = a => tourne(forme(AILE, ai, ligne('M112,236 Q100,256 102,280', 6, aiC, { opacity: .9 }) + ligne('M110,298 l1,-14 M128,294 l-2,-12', 3.5, aiF)), a, 120, 226);
  const PLUME = 'M0,0 C-14,-12 -12,-34 -2,-46 C10,-34 12,-14 0,0 Z';
  const herbe = path('M244,378 C242,352 250,330 268,316 C260,336 256,356 258,378 Z', vert, 5) + path('M256,378 C260,358 272,346 290,340 C278,354 270,366 268,378 Z', '#7CCB4F', 5);
  const pattes = tuyau('M212,346 L218,368', 7, o) + tuyau('M218,370 l-18,4 M218,370 l2,8 M218,370 l20,2', 5.5, o)
    + tuyau('M158,344 L140,358', 7, o) + tuyau('M140,358 l-18,-2 M140,358 l-14,10 M140,358 l-2,14', 5.5, o);
  return herbe + pattes
    + forme(bosses(BX, 270, 88, 84, 22, .7, .1), j, ovale(206, 296, 60, 54, jC) + ligne('M120,250 q8,-5 15,1 M124,300 q8,-5 15,1 M236,312 q8,-5 15,1', 3.5, jF)
      + ligne('M116,236 Q124,214 146,200', 8, '#fff', { opacity: .6 }))
    + aile(104) + miroir(aile(72), BX)
    + place(path(PLUME, j, 6), 204, 88, 1, -32) + place(path(PLUME, j, 6), 218, 84, 1, 0) + place(path(PLUME, j, 6), 232, 88, 1, 32)
    + forme(dEll(214, 144, 76, 72), j, ligne('M156,108 Q170,88 194,82', 9, '#fff', { opacity: .6 }) + ligne('M150,170 q8,-5 15,1', 3.5, jF))
    + yeux(222, 126, 26, 12) + joues(222, 154, 48, 13, 8)
    + path('M222,160 L258,170 L226,182 Z', '#C93A52', 0)
    + path('M220,148 L274,158 L222,168 Z', bec, 5.5) + ligne('M230,154 L254,157', 3.5, '#FFC77A')
    + path('M226,174 L262,179 L228,188 Z', becF, 5)
    + ligne('M288,144 l14,-8 M292,164 h16 M288,184 l14,8', 4.5)
    + eclat(64, 120, 8, '#fff', 3) + eclat(330, 260, 6, '#fff', 3); });

// ───────────────────────── LE MOUTON ─────────────────────────
// Un grand mouton assis de face, dans sa grosse laine blanche toute frisée (un nuage de boucles) ; la tête et les pattes
// gris foncé, le visage clair, les oreilles tombantes ; il bêle, la tête penchée, et la clochette de son collier tinte.
ami('mouton', () => { const w = '#FDFBF7', wF = '#ECE3D2', wB = '#CFC2AA', gr = '#57505F', grF = '#3A343F', vis = '#EDE3DA', visF = '#D6C8BC', rose = '#F6AEBB', or = '#FFC93C', orF = '#D9962A', orC = '#FFE7A0', rouge = '#E0483E', rF = '#B5333A';
  // une boucle de laine : un petit « 6 » couché
  const boucle = (x, y, s = 1, c = wB) => ligne(`M${n(x - 8 * s)},${n(y + 6 * s)} C${n(x - 14 * s)},${n(y - 6 * s)} ${n(x - 2 * s)},${n(y - 14 * s)} ${n(x + 6 * s)},${n(y - 8 * s)} C${n(x + 12 * s)},${n(y - 2 * s)} ${n(x + 6 * s)},${n(y + 6 * s)} ${x},${n(y + 3 * s)}`, 4, c);
  const LAINE = bosses(200, 280, 124, 90, 15, .6, .15);
  const laine = forme(LAINE, w, tache('M40,300 Q200,350 360,300 V420 H40 Z', wF)
    + [[118, 236], [156, 214], [254, 220], [286, 250], [110, 290], [292, 300], [140, 330], [262, 334], [96, 256]].map(([x, y], i) => boucle(x, y, i % 2 ? .9 : 1.1)).join('')
    + ligne('M106,232 Q114,210 136,198', 8, '#fff'));
  const patte = x => rect(x - 15, 300, 30, 58, 14, gr) + path(`M${x - 17},${346} h34 l3,18 q-20,6 -40,0 Z`, grF, 6) + ligne(`M${x},350 v12`, 3, '#211C25');
  // le jabot de laine qui retombe sur le haut des pattes de devant
  const JABOT = bosses(200, 302, 70, 22, 11, .62, .1);
  const jabot = forme(JABOT, w, tache('M120,312 Q200,330 280,312 V340 H120 Z', wF)) + boucle(176, 300, .8) + boucle(226, 304, .8);
  const oreille = () => tourne(path('M146,124 C118,118 90,132 80,156 C102,170 130,160 150,146 Z', gr) + tache('M134,132 C116,130 100,140 94,152 C110,158 126,152 138,142 Z', rose), -24, 148, 135);
  const tete = deux(oreille)
    + forme(dEll(200, 150, 70, 72), gr, tache('M200,112 C240,112 258,136 256,164 C254,196 232,218 200,218 C168,218 146,196 144,164 C142,136 160,112 200,112 Z', vis)
      + ligne('M152,150 Q156,128 174,118', 6, '#fff', { opacity: .7 }))
    + path(bosses(200, 94, 54, 30, 9, .62, .3), w) + boucle(186, 92, .8) + boucle(214, 96, .8)
    + yeux(200, 152, 26, 11) + joues(200, 178, 36, 12, 7.5)
    + ovale(200, 182, 12, 8, grF) + rond(204, 179, 3, '#fff', { opacity: .6 }) + ligne('M200,190 v5', 4)
    + path('M188,196 h24 a12,13 0 0 1 -24,0 Z', '#8F2437', 5) + ovale(200, 205, 6, 3.5, '#F77E93');
  const cloche = path('M150,214 Q200,240 250,214 L254,230 Q200,258 146,230 Z', rouge) + ligne('M152,222 Q200,246 248,222', 3, rF)
    + circ(200, 240, 6, orF, 4)
    + path('M180,272 C180,254 188,244 200,244 C212,244 220,254 220,272 L226,280 H174 Z', or, 6) + ligne('M190,256 q-4,8 -4,16', 4, orC)
    + circ(200, 284, 6, orF, 4) + ligne('M160,262 q-10,8 -8,20 M240,262 q10,8 8,20', 4.5);
  return deux(() => ell(128, 356, 32, 18, gr) + ligne('M128,346 v18', 3.5, grF))
    + laine + patte(166) + patte(234) + jabot
    + cloche
    + tourne(tete, -8, 200, 214)
    + eclat(62, 120, 8, '#fff', 3) + eclat(340, 150, 6, '#fff', 3); });

// ───────────────────────── LA CHÈVRE ─────────────────────────
// Une chèvre blanche qui grimpe sur un gros caillou (les pattes de devant plus haut), la tête tournée vers nous :
// ses deux cornes recourbées vers l'arrière, ses oreilles à l'horizontale, sa petite barbiche ; elle mâchonne une fleur.
ami('chevre', () => { const b = '#FBF8F2', bF = '#DCD7E2', bO = '#C3BDCC', co = '#DCC8A6', coF = '#A88D64', sab = '#5A5260', rose = '#F6AEBB', roseF = '#E58FA0', mu = '#F6E8E8',
    barbe = '#E6E1EC', ro = '#AEA8BA', roF = '#8A8398', roC = '#CFCAD8', vert = '#5DBB63', fl = '#F7619A';
  // le gros caillou : plus haut à droite, là où ses pattes de devant ont grimpé
  const ROC = 'M64,392 C56,368 70,350 100,344 C124,340 142,342 160,334 C174,316 198,306 232,304 C274,302 306,316 318,340 C330,364 328,384 318,392 Z';
  const rocher = forme(ROC, ro, tache('M40,372 Q200,358 360,364 V400 H40 Z', roF) + ligne('M84,352 Q120,342 154,344 M186,322 Q230,310 286,318', 8, roC)
      + ligne('M214,340 l12,16 l-4,14 M118,362 l14,12 M286,346 l-10,20', 4, roF))
    + path('M72,392 q4,-16 14,-22 q0,12 4,22 Z', vert, 4.5) + path('M306,392 q6,-18 18,-22 q-4,12 -4,22 Z', vert, 4.5);
  const sabot = (x, y, a = 0) => tourne(path(`M${x - 13},${y - 2} h26 l3,14 h-32 Z`, sab, 5), a, x, y);
  const jambe = (d, x1, y1, c, a = 0) => baton(d, 20, c, 5) + sabot(x1, y1, a);
  const corne = (x, y, a) => place(forme('M-10,4 C-16,-26 -34,-48 -58,-54 C-42,-40 -30,-20 -26,8 Z', co, ligne('M-18,-6 l-12,4 M-24,-22 l-12,2 M-34,-36 l-10,0', 3.5, coF)), x, y, .92, a);
  const oreille = () => path('M216,118 C194,106 170,108 158,120 C172,134 196,136 218,132 Z', b) + tache('M206,120 C192,114 178,116 172,122 C182,128 196,130 208,128 Z', rose);
  return rocher
    // les pattes de l'autre côté (dans l'ombre), la queue dressée, le corps, les pattes de ce côté-ci (celle de devant se lève pour grimper)
    + jambe('M110,282 L112,328', 112, 330, bF) + jambe('M218,262 L222,290', 222, 292, bF)
    + path('M104,244 C88,230 82,210 90,196 C104,204 112,222 116,238 Z', b)
    + tourne(forme(dEll(176, 254, 84, 46), b, tache('M70,272 Q176,262 270,272 V320 H70 Z', bF) + ligne('M106,234 Q140,216 196,212', 8, '#fff')
      + ligne('M118,258 q10,6 20,2 M156,268 q10,6 20,2', 3, bO)), -12, 176, 254)
    + jambe('M144,288 L140,328', 140, 330, b) + jambe('M244,262 L272,276 L276,284', 278, 286, b, -10)
    // le cou, les cornes recourbées, les oreilles à l'horizontale, la grosse tête et sa barbiche
    + path('M212,266 C204,234 216,206 240,190 L290,196 C292,228 276,252 252,270 C238,278 218,278 212,266 Z', b) + ligne('M232,246 q6,-18 18,-32', 3, bO)
    + corne(248, 90, -10) + corne(284, 84, -4)
    + oreille() + miroir(oreille(), 270)
    + forme(dEll(270, 134, 64, 58), b, ovale(274, 166, 40, 26, mu) + ligne('M220,112 Q230,92 254,86', 7, '#fff'))
    + path('M260,186 C254,206 262,226 280,240 C286,222 290,206 288,186 Z', barbe, 6) + ligne('M270,198 q0,12 6,22 M280,198 v18', 3, bO)
    + yeux(270, 124, 27, 11.5) + joues(270, 150, 50, 12.5, 7.5)
    + ovale(274, 157, 10, 6.5, roseF) + rond(277, 155, 2.5, '#fff', { opacity: .7 }) + ligne('M274,164 v5', 3.5) + ligne('M260,172 q14,10 28,0', 4.5)
    + baton('M286,174 Q314,184 336,170', 3, vert, 3) + path('M306,182 q10,-16 26,-12 q-8,16 -26,12 Z', vert, 3.5) + fleurette(344, 162, 11, fl)
    + eclat(58, 160, 8, '#fff', 3) + eclat(360, 64, 6, '#fff', 3); });

// ───────────────────────── LE CANETON ─────────────────────────
// Le bébé du canard, tout jaune, de trois quarts vers la gauche : son large bec plat orange, sa petite queue relevée,
// une aile orangée qui bat ; il barbote dans une petite flaque bleue et fait gicler deux gouttes avec ses pattes palmées.
ami('canard', () => { const j = '#FFE45E', jF = '#EDBA2E', jC = '#FFF4B8', ai = '#FFBE45', aiF = '#E39328', aiC = '#FFDC8E', o = '#FF8F1F', oF = '#D9701A', oC = '#FFB766',
    eau = '#7FCFF5', eauF = '#4FA8DE', eauC = '#C9EEFF';
  // une patte palmée (la cheville en 0,0, les doigts vers la gauche)
  const PALME = 'M2,-6 C-10,-10 -26,-14 -36,-10 Q-44,-2 -37,3 Q-46,11 -35,15 Q-38,26 -25,23 C-15,17 -6,11 2,6 Z';
  const palme = (x, y, a) => place(forme(PALME, o, ligne('M-2,0 L-32,-5 M-2,0 L-34,9 M-2,0 L-24,18', 3, oF)), x, y, 1, a);
  const flaque = forme(dEll(204, 366, 134, 22), eau, tache('M40,374 Q204,394 370,374 V400 H40 Z', eauF) + ligne('M118,358 q14,-6 28,0 M250,356 q14,-6 28,0 M186,370 q14,-6 28,0', 4.5, eauC));
  const goutte = (x, y, a, k = 1) => place(path('M0,-14 C6,-6 10,0 10,5 C10,11 5,15 0,15 C-5,15 -10,11 -10,5 C-10,0 -6,-6 0,-14 Z', eau, 4.5) + rond(-3, 6, 2.6, '#fff', { opacity: .8 }), x, y, k, a);
  const CORPS = 'M122,258 C122,216 158,198 202,200 C238,202 262,206 282,194 C292,188 300,178 306,166 C318,186 318,220 304,246 C290,278 258,302 212,304 C164,306 122,294 122,258 Z';
  const AILE = 'M184,224 C206,200 256,196 288,212 C302,220 300,236 290,240 C300,248 294,262 282,262 C286,274 274,284 262,280 C240,292 206,284 192,264 C182,250 178,236 184,224 Z';
  return flaque
    + goutte(330, 296, 24) + goutte(356, 326, 44, .8)
    + tuyau('M240,296 L266,316', 8, o) + palme(270, 320, 150)
    + tuyau('M182,300 L178,342', 8, o) + palme(180, 346, -6)
    + forme(CORPS, j, ovale(190, 280, 74, 28, jC) + ligne('M284,204 q10,-8 14,-20 M292,222 q10,-6 12,-14', 3.5, jF))
    + place(forme(AILE, ai, ligne('M200,226 Q236,210 276,218', 7, aiC, { opacity: .9 }) + ligne('M282,262 l-14,-8 M262,280 l-10,-12 M240,284 l-4,-14', 3.5, aiF)), -10, 92, .82, -12)
    + forme(dEll(148, 136, 74, 68), j, ligne('M96,100 Q108,78 132,72', 9, '#fff', { opacity: .6 }) + ligne('M184,186 q8,-5 15,1', 3.5, jF))
    + path('M142,72 C138,52 148,40 164,38 C158,48 160,60 168,68 Z', j, 5)
    + yeux(156, 124, 26, 12) + joues(156, 152, 44, 12.5, 7.5)
    + path('M136,150 C114,140 70,140 48,152 C34,160 38,178 54,182 C80,188 120,184 140,174 Z', o, 6) + ligne('M58,156 Q84,150 116,154', 4.5, oC)
    + rond(76, 160, 3.2, oF) + rond(92, 158, 3.2, oF) + ligne('M52,172 Q90,180 136,166', 4, oF)
    + eclat(346, 120, 8, '#fff', 3) + eclat(44, 250, 6, '#fff', 3); });

// ───────────────────────── LE CHIEN ─────────────────────────
// Un grand chien assis de face, tout content : fauve et blanc (le chanfrein, le museau, le poitrail, le bout des pattes),
// ses longues oreilles qui tombent (l'une se retourne, tellement il est content), la langue rose qui pend,
// un collier rouge à médaille dorée ; il tend la patte, et sa queue remue (deux traits de mouvement).
ami('chien', () => { const c = '#E59A4C', cF = '#B8692E', cC = '#F6BE7E', b = '#FFF8EC', bF = '#E8DCC6', rouge = '#E0483E', rF = '#B5333A', or = '#FFC93C', orF = '#D9962A', orC = '#FFE7A0';
  const oreille = () => path('M140,74 C108,66 84,96 82,142 C80,176 94,196 112,190 C128,166 132,128 154,96 Z', cF) + ligne('M110,96 Q98,130 100,170', 4, fonce(cF, .8), { opacity: .6 });
  return bete2({ c, c2: b, ty: 138, trx: 94, try: 80, dy: 0, ecart: 38, r: 11.5, penche: 7,
    queue: path('M262,328 C300,330 330,300 334,258 C336,242 322,238 316,250 C310,284 294,302 264,308 Z', c) + tache('M318,252 C326,244 334,248 332,262 C330,270 322,266 318,258 Z', b)
      + ligne('M350,246 q12,14 6,32 M366,232 q18,20 8,50', 4.5),
    pieds: deux(() => ell(156, 358, 30, 17, b) + ligne('M146,350 v10 M158,352 v10', 3, bF)),
    surCorps: tache('M150,330 C136,300 140,260 160,246 L132,246 V340 Z', cF, { opacity: .25 }),
    brasG: leve(bras(c, b), 66), brasD: miroir(bras(c, b)),
    cou: path('M146,206 Q200,234 254,206 L258,222 Q200,252 142,222 Z', rouge) + ligne('M150,214 Q200,240 250,214', 3, rF)
      + circ(200, 238, 5, orF, 4) + circ(200, 258, 16, or, 6) + circ(200, 258, 9, 'none', 3) + ligne('M190,250 q2,-4 6,-6', 3.5, orC),
    masque: tache('M188,56 C192,82 186,104 176,124 C170,150 180,176 200,178 C220,176 230,150 224,124 C214,104 208,82 212,56 Z', b) + ovale(200, 182, 50, 34, b)
      + ligne('M132,92 Q142,72 164,66', 7, cC),
    museau: ovale(200, 168, 15, 11, T) + rond(205, 164, 4, '#fff', { opacity: .6 }) + ligne('M200,178 v8', 4)
      + path('M182,188 Q200,200 218,188 Q214,206 200,208 Q186,206 182,188 Z', '#8F2437', 5)
      + path('M190,200 C188,222 194,232 200,232 C206,232 212,222 210,200 Z', '#F77E93', 4.5) + ligne('M200,206 v16', 2.5, '#D9566E'),
    surTete: tourne(oreille(), 34, 146, 82) + miroir(oreille()) }); });

// ───────────────────────── LE CHAT ─────────────────────────
// Un grand chat tigré gris, assis de face, tout câlin : les yeux mi-clos de plaisir, la tête penchée, le poitrail et les
// pattes blancs, ses longues moustaches, la queue enroulée autour de ses pattes ; un petit cœur et trois traits de ronron.
ami('chat', () => { const c = '#A3A9B8', cF = '#6F7789', b = '#FBF8F4', bF = '#DAD5DF', rose = '#F6AEBB', roseF = '#F27CA8';
  const dq = 'M248,346 C298,342 316,372 266,382 C222,390 156,388 124,372 C108,362 110,346 124,344';
  return bete2({ c, c2: b, ty: 142, trx: 100, try: 84, penche: -8, sansVisage: true,
    corps: 'M134,300 C128,244 160,216 200,216 C240,216 272,244 266,300 C264,346 240,364 200,364 C160,364 136,346 134,300 Z',
    surCorps: ligne('M136,262 q16,6 28,-2 M134,290 q16,8 28,2 M264,262 q-16,6 -28,-2 M266,290 q-16,8 -28,2', 8, cF),
    pieds: deux(() => ell(146, 352, 30, 17, c) + ligne('M134,346 v10 M146,348 v10', 3, cF)),
    brasG: '', brasD: '',
    devant: forme('M166,276 C160,306 160,336 162,354 C172,364 194,364 200,356 C206,364 228,364 238,354 C240,336 240,306 234,276 Z', c,
        tache('M150,326 H250 V380 H150 Z', b) + ligne('M200,300 V356', 4) + ligne('M174,354 v-8 M186,354 v-8 M214,354 v-8 M226,354 v-8', 2.6, bF) + ligne('M174,290 Q172,310 174,322', 5, '#C2C7D3'))
      + ligne(dq, 36, T) + ligne(dq, 24, c) + ligne(dq, 24, cF, { 'stroke-dasharray': '9 20', 'stroke-linecap': 'butt' }),
    oreilles: deux(() => path('M126,98 L116,38 L176,70 Z', c) + tache('M133,86 L128,54 L158,71 Z', rose)),
    masque: ligne('M184,62 L188,90 M200,58 V94 M216,62 L212,90', 8, cF) + ligne('M98,138 L128,144 M102,160 L130,160 M302,138 L272,144 M298,160 L270,160', 8, cF) + ovale(200, 190, 44, 30, b),
    museau: yeux(200, 150, 42, 13, 'joie') + joues(200, 174, 64, 13, 8)
      + path('M190,170 h20 l-10,11 Z', roseF, 3.5) + ligne('M200,181 v5', 4) + bouche(200, 186, 'chat', .95)
      + ligne('M150,182 l-60,-10 M150,192 l-60,6 M250,182 l60,-10 M250,192 l60,6', 3),
    objet: coeur(330, 92, 14, roseF) + ligne('M62,232 q6,-6 12,0 q6,6 12,0 M56,252 q6,-6 12,0 q6,6 12,0 M62,272 q6,-6 12,0 q6,6 12,0', 4.5) }); });

// ───────────────────────── LE LAPIN ─────────────────────────
// Un lapin blanc assis de face, ses très grandes oreilles dressées (roses dedans), son pompon de queue qui dépasse ;
// il tient une carotte à deux pattes et la croque à pleines joues : il en manque déjà une bouchée.
ami('lapin', () => { const w = '#FDFBF7', wF = '#E4DFEA', rose = '#F6AEBB', roseF = '#E58FA0', ca = '#FF8A2E', caF = '#D9661C', caC = '#FFB870', vert = '#5DBB63', vF = '#3E9148', vC = '#8ED68A';
  const oreille = () => path('M164,112 C146,76 140,26 158,8 C180,-6 196,40 194,106 Z', w) + tache('M168,98 C156,70 152,34 162,22 C176,14 184,50 184,96 Z', rose) + ligne('M152,58 Q150,36 158,22', 4, '#fff');
  // la carotte, en biais devant lui : la pointe à gauche, les fanes en haut à droite, une bouchée en moins sur le dessus
  const CAROTTE = 'M100,324 C158,290 219,262 281,239 C300,234 308,274 295,281 C232,301 167,315 100,324 Z';
  const bx = 198, by = 272, br = 16;
  const fanes = path('M286,252 C288,220 302,196 326,186 C320,212 310,234 296,258 Z', vert, 5) + path('M294,262 C308,238 330,226 356,228 C342,248 322,262 302,270 Z', vC, 5)
    + path('M280,250 C268,224 270,200 282,184 C290,206 292,228 290,252 Z', vF, 5);
  const carotte = fanes + sauf(dEll(bx, by, br, br), forme(CAROTTE, ca, ligne('M132,310 l5,10 M172,296 l5,10 M232,276 l5,10 M262,264 l4,10', 3.5, caF) + ligne('M128,310 Q160,294 180,286 M218,270 Q250,258 280,248', 6, caC, { opacity: .9 })))
    + decoupe(CAROTTE, circ(bx, by, br, 'none', 7));
  return deux(() => ell(148, 360, 44, 16, w) + ligne('M112,358 v8 M124,360 v8', 3, wF))
    + path(bosses(272, 334, 24, 22, 9, .62, .2), w) + ligne('M262,330 q6,-6 14,-4', 3.5, wF)
    + forme('M134,310 C128,258 160,232 200,232 C240,232 272,258 266,310 C264,352 240,370 200,370 C160,370 136,352 134,310 Z', w,
      tache('M100,340 Q200,368 300,340 V400 H100 Z', wF) + ovale(200, 318, 40, 40, '#fff'))
    + carotte
    + ell(146, 304, 18, 15, w, 6) + ligne('M138,313 l1,-7 M149,315 l1,-7', 2.6, wF) + ell(254, 274, 18, 15, w, 6) + ligne('M248,283 l1,-7 M259,284 l1,-7', 2.6, wF)
    + tourne(oreille(), -6, 178, 110) + miroir(tourne(oreille(), -16, 178, 110))
    + forme(dEll(200, 168, 88, 76), w, ovale(200, 208, 48, 30, '#FFF6F4') + ligne('M128,130 Q138,108 162,100', 7, wF))
    + yeux(200, 160, 36, 12.5) + joues(200, 192, 60, 15, 10)
    + ovale(200, 188, 10, 7.5, '#F27CA8') + rond(203, 185, 2.6, '#fff', { opacity: .7 }) + ligne('M200,195 v5', 4) + bouche(200, 200, 'chat', .95) + path('M194,206 h12 v9 h-12 Z', '#fff', 3)
    + ligne('M152,196 l-46,-8 M152,206 l-46,6 M248,196 l46,-8 M248,206 l46,6', 3)
    + [[232, 228, 20], [250, 216, -16], [178, 252, 8]].map(([x, y, a]) => tourne(path(`M${x - 5},${y - 4} h9 l1,8 h-10 Z`, ca, 3), a, x, y)).join('')
    + eclat(64, 120, 8, '#fff', 3) + eclat(340, 270, 6, '#fff', 3); });

// ───────────────────────── LA TORTUE ─────────────────────────
// Une tortue de terre, de trois quarts : sa grosse carapace en dôme, faite d'écailles bien cernées (vert olive, le bord
// brun clair), une petite fleur posée dessus ; elle sort la tête en souriant pour croquer une feuille de salade.
ami('tortue', () => { const ca = '#6E8A2E', pl = '#9DB847', plC = '#C2D873', bo = '#C9A15A', boF = '#9C7636', pe = '#BFD17A', peF = '#93A84E', peC = '#DDE9A6', sal = '#8ED65A', salF = '#5DAA3A', salC = '#D2F4A6';
  const DOME = 'M84,284 C80,182 140,102 220,100 C300,98 354,178 350,284 Z';
  const plaque = (cx, cy, rx, ry) => { const d = `M${cx - rx},${cy} Q${cx - rx},${cy - ry} ${n(cx - rx * .45)},${cy - ry} H${n(cx + rx * .45)} Q${cx + rx},${cy - ry} ${cx + rx},${cy} Q${cx + rx},${cy + ry} ${n(cx + rx * .45)},${cy + ry} H${n(cx - rx * .45)} Q${cx - rx},${cy + ry} ${cx - rx},${cy} Z`;
    return path(d, pl, 4.5) + tache(`M${n(cx - rx * .6)},${n(cy - ry * .2)} Q${n(cx - rx * .55)},${n(cy - ry * .6)} ${n(cx - rx * .1)},${n(cy - ry * .62)}`, 'none') + ligne(`M${n(cx - rx * .62)},${n(cy - ry * .1)} Q${n(cx - rx * .56)},${n(cy - ry * .56)} ${n(cx - rx * .1)},${n(cy - ry * .6)}`, 5, plC); };
  const jambe = (x, c, k = 1) => path(`M${x - 22},${290} C${x - 24},${318} ${x - 24},${336} ${x - 20},${346} H${x + 22} C${x + 24},${334} ${x + 22},${316} ${x + 20},${290} Z`, c)
    + [-12, 0, 12].map(dx => ell(x + dx, 344, 5.5, 4, '#FFF6E0', 3)).join('');
  const RIM = 'M70,282 C140,302 290,302 362,282 C372,288 372,300 362,304 C290,328 142,328 72,304 C62,300 62,288 70,282 Z';
  return path('M346,296 C362,292 376,298 386,308 C374,314 358,314 348,312 Z', pe, 6)
    + jambe(176, peF) + jambe(276, peF) + jambe(122, pe) + jambe(320, pe)
    + forme(DOME, ca, plaque(218, 156, 48, 34) + plaque(136, 214, 40, 38) + plaque(300, 214, 40, 38) + plaque(218, 236, 44, 32)
      + plaque(96, 272, 22, 24) + plaque(338, 272, 22, 24) + plaque(160, 128, 26, 22) + plaque(278, 128, 26, 22))
    + forme(RIM, bo, ligne('M110,292 l-2,22 M150,298 l-1,24 M190,301 v24 M230,302 v24 M270,300 l1,24 M310,296 l2,22 M346,288 l2,20', 4, boF) + ligne('M80,288 Q200,312 356,288', 4, '#E3C789'))
    + place(fleurette(0, 0, 10, '#F7619A'), 262, 108, 1, 12) + path('M244,112 q-14,-12 -26,-6 q8,14 26,6 Z', '#5DBB63', 3.5)
    // le cou et la tête qui sortent de la carapace, et la feuille de salade
    + path('M118,288 C98,282 82,262 74,238 L118,212 C132,238 142,262 154,288 Z', pe) + ligne('M96,262 q10,-6 22,-4 M106,280 q10,-4 20,-2', 3.5, peF)
    + forme(dEll(72, 198, 56, 50), pe, ligne('M30,176 Q40,154 62,148', 7, peC) + ovale(78, 236, 34, 14, peC))
    + yeux(76, 190, 22, 11) + joues(76, 216, 40, 11, 7)
    + path('M60,226 q16,14 34,0', 'none', 5)
    + forme(bosses(66, 300, 50, 34, 11, .6, .3), sal, ligne('M66,334 V270 M66,296 l-26,-14 M66,296 l26,-14 M66,316 l-30,-10 M66,316 l30,-10', 4, salC) + tache('M10,320 Q66,346 124,320 V360 H10 Z', salF))
    + [[46, 248, 20], [102, 254, -14]].map(([x, y, a]) => tourne(path(`M${x - 5},${y - 4} h9 l1,8 h-10 Z`, sal, 3), a, x, y)).join('')
    + eclat(372, 150, 8, '#fff', 3) + eclat(26, 120, 6, '#fff', 3); });

// ───────────────────────── LA SOURIS ─────────────────────────
// Une petite souris grise, assise de trois quarts, qui serre contre elle un gros morceau de fromage à trous (plus gros
// qu'elle !) ; ses deux grandes oreilles rondes et roses, ses moustaches, sa longue queue rose qui fait une boucle.
ami('souris', () => { const c = '#A9AEC0', cF = '#868BA0', b = '#F2F1F6', rose = '#F6AEBB', roseF = '#E58FA0', fr = '#FFE27A', frF = '#F2B830', frC = '#FFF3B8', frD = '#E39E1E';
  // le fromage : une grosse part, la face avant (pleine de trous) et le dessus en triangle
  const FACE_AV = 'M178,292 L344,292 L344,372 L178,372 Z', DESSUS = 'M178,292 L344,292 L324,230 Z';
  const fromage = forme(DESSUS, frC, ell(278, 266, 14, 7, frF, 0) + ell(306, 252, 8, 4, frF, 0)) + forme(FACE_AV, fr,
      [[214, 322, 14], [268, 342, 18], [318, 312, 11], [236, 362, 9], [324, 356, 10], [178, 346, 12], [344, 330, 13]].map(([x, y, r]) => rond(x, y, r, frF) + rond(x + r * .25, y + r * .25, r * .6, frD)).join('')
      + ligne('M186,302 H336', 6, frC));
  return tuyau('M110,350 C66,362 30,344 34,312 C38,286 70,282 74,302 C78,322 48,334 30,318', 6, rose)
    + ell(150, 364, 28, 12, rose, 6) + ligne('M134,362 v6 M146,364 v6', 2.4, roseF)
    + forme(dEll(170, 302, 62, 66), c, ovale(188, 314, 38, 46, b))
    + ell(112, 362, 26, 12, rose, 6) + ligne('M96,360 v6 M108,362 v6', 2.4, roseF)
    + tuyau('M206,254 C222,256 236,262 248,270', 13, c) + ell(254, 272, 12, 10, rose, 5)
    + fromage
    + tuyau('M186,276 C204,288 212,302 214,316', 13, c) + ell(216, 322, 12, 10, rose, 5) + ligne('M211,328 l2,-5 M219,330 l1,-5', 2.4, roseF)
    + tourne(circ(110, 116, 44, c) + rond(112, 118, 28, rose) + circ(204, 104, 40, c) + rond(204, 106, 25, rose)
      + forme(dEll(154, 182, 70, 62), c, ovale(174, 214, 42, 26, b) + ligne('M108,148 Q118,128 140,122', 7, '#C9CDD8'))
      + yeux(158, 178, 26, 11) + joues(160, 204, 44, 12, 7.5)
      + ovale(164, 206, 10, 7.5, '#F27CA8') + rond(167, 203, 2.6, '#fff', { opacity: .7 }) + ligne('M164,213 v5', 4) + bouche(164, 218, 'chat', .9)
      + ligne('M124,208 l-44,-8 M124,218 l-44,6 M204,208 l44,-8 M204,218 l44,6', 3), 10, 164, 240)
    + coeur(336, 192, 13, '#F27CA8')
    + eclat(370, 246, 7, '#fff', 3) + eclat(44, 200, 6, '#fff', 3); });

module.exports = L;

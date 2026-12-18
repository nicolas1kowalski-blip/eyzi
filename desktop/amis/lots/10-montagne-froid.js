// LOT 10 — LA MONTAGNE ET LES PAYS DU FROID : le husky, le saint-bernard, l'élan, le bison, le yack, la marmotte,
// le macareux, le bouquetin, l'aigle, le puma.
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, clair, fonce,
  yeux, joues, bouche, CORPS_BETE, pm, nez, tuyau, oeil, joue, OEUF } = A;

// ───────────────────────── LES AIDES DU LOT ─────────────────────────
// La bête assise de dessins.js, avec quelques libertés de plus : la tête peut pencher (penche), chaque bras se dessine à part
// (brasG, brasD : pour saluer, tenir quelque chose), un collier passe sous le menton (cou), un objet se glisse entre le
// ventre et les pattes (devant), le corps peut changer de forme (corps), les oreilles peuvent tomber devant la tête (surTete).
const BRAS = 'M142,254 C118,268 116,304 132,316 C146,318 153,300 151,276 Z';
const patte = (c, bout, dedans = '') => forme(BRAS, c, (bout ? pave(100, 300, 70, 30, 0, bout) : '') + dedans);
const leve = (dessin, angle) => tourne(dessin, angle, 146, 262);                      // le bras gauche, tourné autour de l'épaule
function bete2(o) {
  const c = o.c, c2 = o.c2 || clair(c, .6), ty = o.ty ?? 138, trx = o.trx ?? 98, try_ = o.try ?? 84, ey = ty + (o.dy ?? 4), ec = o.ecart ?? 40;
  const tete = (o.oreilles || '') + forme(o.tete || dEll(200, ty, trx, try_), c, o.masque || '') + (o.sousVisage || '')
    + (o.sansVisage ? '' : yeux(200, ey, ec, o.r ?? 11, o.yeux) + joues(200, ey + (o.dj ?? 24), ec + (o.ej ?? 22), 13, 8, o.joue)) + (o.museau || '') + (o.surTete || '');
  return (o.fond || '') + (o.queue || '')
    + forme(o.corps || CORPS_BETE, c, (o.sansVentre ? '' : ovale(200, 306, 42, 48, c2)) + (o.surCorps || ''))
    + (o.pieds ?? deux(() => ell(158, 358, 30, 17, o.pied || c)))
    + (o.devant || '')
    + (o.brasG ?? patte(o.bras || c)) + (o.brasD ?? miroir(patte(o.bras || c)))
    + (o.cou || '')
    + (o.penche ? tourne(tete, o.penche, 200, ty + try_ - 6) : tete)
    + (o.objet || '');
}
const GROS = 'M120,300 C114,238 156,212 200,212 C244,212 286,238 280,300 C280,350 244,366 200,366 C156,366 120,350 120,300 Z';      // un corps plus large
// un petit flocon de neige
const flocon = (x, y, r, c = '#fff') => { let d = ''; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, dx = n(r * Math.cos(a)), dy = n(r * Math.sin(a)); d += `M${n(x - dx)},${n(y - dy)} L${n(x + dx)},${n(y + dy)} `; }
  return ligne(d, 8, T) + ligne(d, 3.5, c); };

// ───────────────────────── LE HUSKY ─────────────────────────
ami('husky', () => { const c = '#7F8CA6', f = '#56607A', b = '#F6F7FB', rouge = '#E5433A';
  const dq = 'M258,336 C314,350 360,318 356,262 C352,222 316,208 300,232 C292,248 302,262 314,258 C312,282 292,294 266,292 Z';
  return bete2({ c, c2: b, ty: 142, trx: 100, try: 84, dy: 4, pied: b, penche: -4,
    queue: forme(dq, c, tache('M286,190 H376 V276 C352,262 326,262 300,274 Z', b)) + ligne('M330,300 q10,-10 12,-26 M312,312 q8,-6 12,-16', 4, f),
    surCorps: tache('M150,216 Q200,236 250,216 L246,262 Q200,300 154,262 Z', b)
      + tuyau('M124,282 Q200,306 276,282', 17, rouge) + tuyau('M152,216 L200,286 L248,216', 13, rouge)
      + ligne('M132,281 Q200,303 268,281', 2.5, '#FFB1A8', { 'stroke-dasharray': '6 7' })
      + circ(200, 290, 12, '#FFD23F', 5) + rond(200, 290, 4.5, T),
    brasG: tuyau('M150,268 Q110,272 92,232', 21, c) + circ(90, 222, 17, b, 6) + rond(90, 225, 6, '#F9A8B8') + rond(80, 214, 3.4, '#F9A8B8') + rond(90, 210, 3.4, '#F9A8B8') + rond(100, 214, 3.4, '#F9A8B8')
      + ligne('M58,196 q-8,10 -6,24 M44,186 q-12,16 -8,40', 4.5), brasD: miroir(patte(c, b)),
    oreilles: deux(() => path('M120,112 L106,22 L182,70 Z', f) + tache('M128,94 L120,48 L160,74 Z', '#F9B7CE')),
    masque: tache('M90,236 V156 C92,104 160,92 186,120 Q200,142 214,120 C240,92 308,104 310,156 V236 Z', b)
      + tache('M180,50 Q200,44 220,50 L208,120 Q200,132 192,120 Z', f) + ligne('M146,104 q12,-9 26,-3 M254,104 q-12,-9 -26,-3', 6, f),
    sousVisage: rond(160, 146, 15.5, '#7FD0F5') + rond(240, 146, 15.5, '#7FD0F5'),
    museau: nez(176) + path('M191,192 q-1,24 9,26 q10,-2 9,-26 Z', '#F77E93', 4) + ligne('M200,198 v12', 2.5, '#D9566E'),
    objet: flocon(330, 150, 13) + flocon(356, 190, 9) }); });

// ───────────────────────── LE SAINT-BERNARD ─────────────────────────
ami('saint-bernard', () => { const b = '#FDFBF7', r = '#CC7436', f = '#8C4A26', bois = '#C98A4A', fer = '#9AA3B5';
  const oreille = () => path('M126,74 C90,62 62,98 66,156 C70,196 100,204 114,182 C126,156 128,120 148,92 Z', f) + ligne('M84,150 q6,22 20,26', 4, '#6E3819');
  const tonneau = forme('M162,250 Q200,240 238,250 Q248,270 238,292 Q200,302 162,292 Q152,270 162,250 Z', bois,
    ligne('M150,262 Q200,254 250,262 M150,280 Q200,288 250,280', 3.5, '#A86C30') + ligne('M176,240 V304 M224,240 V304', 10, T) + ligne('M176,240 V304 M224,240 V304', 5, fer))
    + rect(193, 262, 14, 14, 4, '#F6E3B4', 4) + ligne('M168,256 q10,-4 20,-5', 4, '#E9B77A');
  return bete2({ c: b, c2: '#FFF1E2', ty: 134, trx: 106, try: 88, dy: -2, ecart: 42, pied: b, corps: GROS, penche: 3,
    queue: forme('M262,332 C306,338 346,312 342,262 C320,266 296,282 270,300 Z', r, tache('M320,240 H360 V288 C346,276 334,274 322,282 Z', b)) + ligne('M356,256 q12,14 4,32 M370,246 q16,22 4,50', 4.5),
    surCorps: tache('M108,232 C140,224 164,246 160,282 C154,316 122,320 108,300 Z', r) + tache('M292,232 C260,224 236,246 240,282 C246,316 278,320 292,300 Z', r),
    brasG: patte(r, b), brasD: miroir(patte(r, b)),
    cou: path('M140,212 Q200,244 260,212 L264,232 Q200,264 136,232 Z', '#E0483E') + echelle(tonneau, 1.28, 200, 252),
    masque: tache('M80,40 H178 C190,84 186,130 172,170 C150,214 110,214 80,196 Z', r) + tache('M320,40 H222 C210,84 214,130 228,170 C250,214 290,214 320,196 Z', r),
    museau: path('M186,214 q-2,30 14,32 q16,-2 14,-32 Z', '#F77E93', 5) + ligne('M200,220 v16', 3, '#D9566E')
      + deux(() => ell(174, 194, 35, 29, b, 6)) + tache('M176,176 h48 v30 h-48 Z', b)
      + [[158, 190], [172, 184], [164, 204], [180, 200]].map(([x, y]) => rond(x, y, 2.6, T) + rond(400 - x, y, 2.6, T)).join('')
      + ovale(200, 172, 17, 12.5, T) + rond(206, 168, 3.6, '#fff', { opacity: .6 }) + ligne('M200,184 v14', 4)
      + ligne('M140,106 q14,-10 30,-4 M260,106 q-14,-10 -30,-4', 5, f),
    surTete: oreille() + miroir(oreille()) }); });

// ───────────────────────── L'ÉLAN ─────────────────────────
ami('elan', () => { const c = '#7B5238', f = '#553626', m = '#C9A07A', bo = '#F3DDAA', bof = '#D9B878', sab = '#3A2622';
  const bois = () => forme('M140,80 C124,72 114,60 110,44 L114,8 Q98,16 92,30 L78,-6 Q66,10 64,28 L42,0 Q36,18 38,36 L8,22 Q0,62 30,84 C60,104 100,96 128,104 Z', bo,
    ligne('M118,86 C90,84 56,76 36,56 M100,74 L98,40 M78,68 L74,34 M56,60 L48,32', 4, bof));
  const feuille = (x, y, a, k = '#6DBB4E') => tourne(path(`M${x},${y} q12,-15 32,-8 q-10,17 -32,8 Z`, k, 4), a, x, y);
  return bete2({ c, c2: '#A67C5A', ty: 134, trx: 92, try: 84, dy: -8, ecart: 38, pied: sab, ej: 26,
    queue: path('M262,326 C290,322 304,304 298,284 C282,288 272,300 262,312 Z', c),
    brasG: patte(c, sab), brasD: miroir(patte(c, sab)),
    devant: path('M184,236 C180,262 192,280 200,288 C208,280 220,262 216,236 Z', f) + ligne('M194,250 v18 M206,250 v16', 3.5, '#3E2618'),
    oreilles: deux(() => bois() + path('M122,130 C92,108 62,112 50,132 C62,154 96,158 124,148 Z', c) + tache('M108,132 C90,122 74,124 66,134 C76,146 94,148 110,142 Z', '#F9B7CE')),
    sousVisage: rond(162, 126, 15.5, '#fff') + rond(238, 126, 15.5, '#fff'),
    museau: ligne('M236,204 C262,196 288,200 312,188', 13, T) + ligne('M236,204 C262,196 288,200 312,188', 5.5, '#8A5A2E')
      + feuille(268, 198, -70) + feuille(286, 198, 40) + feuille(300, 190, -50, '#5AA340') + feuille(312, 188, 10)
      + ell(200, 194, 64, 47, m) + ovale(200, 176, 40, 12, '#D9B592')
      + ovale(176, 184, 7, 9, f) + ovale(224, 184, 7, 9, f) + ligne('M172,212 Q200,230 232,208', 5.5)
      + path('M176,62 C170,40 190,32 200,48 C210,32 230,40 224,62 C214,56 208,60 200,70 C192,60 186,56 176,62 Z', f) }); });

// un contour tout en bosses (la laine) : nb arcs autour d'une ellipse
const bosses = (cx, cy, rx, ry, nb, gonfle = .62, a0 = 0) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = a0 + i * 2 * Math.PI / nb, x = n(cx + rx * Math.cos(a)), y = n(cy + ry * Math.sin(a));
    if (!i) d = `M${x},${y}`; else { const b = a0 + (i - 1) * 2 * Math.PI / nb, r = n(Math.hypot(rx * Math.cos(a) - rx * Math.cos(b), ry * Math.sin(a) - ry * Math.sin(b)) * gonfle); d += ` A${r},${r} 0 0 1 ${x},${y}`; } }
  return d + ' Z'; };
const boucles = (pts, c, w = 4) => ligne(pts.map(([x, y]) => `M${x - 8},${y} q8,-9 16,0`).join(' '), w, c);

// ───────────────────────── LE BISON ─────────────────────────
ami('bison', () => { const c = '#8A5E40', laine = '#4E3226', lc = '#74503A', bosse = '#6B4530', m = '#D2AB84', sab = '#33221E', bleu = '#4FA3E8';
  const corne = () => forme('M122,124 C84,128 58,98 66,48 C84,72 106,88 134,96 Z', '#F6E7C4', rond(64, 50, 24, '#BFA27A'));
  const piou = place(path('M-22,4 l-20,-6 l6,18 Z', '#2F7FC8', 5) + circ(0, 0, 21, bleu, 6) + ovale(3, 8, 11, 9, '#DDF0FF') + path('M-12,2 q-4,14 10,12 q4,-8 -10,-12 Z', '#2F7FC8', 4)
    + rond(8, -6, 4.5, T) + rond(9.5, -7.5, 1.6, '#fff') + path('M18,-4 l13,4 l-13,5 Z', '#FFB52E', 4) + ligne('M-4,20 v8 M6,20 v8', 4), 282, 16);
  return bete2({ c, c2: '#A9785A', ty: 152, pied: sab, corps: GROS, dy: 0, ecart: 34, ej: 20, dj: 26,
    fond: forme('M126,300 C52,220 96,14 200,12 C304,14 348,220 274,300 Z', bosse, boucles([[150, 48], [200, 34], [250, 48], [120, 80], [280, 80], [176, 62], [228, 62]], '#8A6248')),
    queue: tuyau('M270,336 C310,344 332,326 334,300', 8, c) + path(bosses(336, 290, 15, 17, 7, .62, .3), laine, 6),
    brasG: patte(laine, sab), brasD: miroir(patte(laine, sab)),
    devant: path(bosses(200, 250, 34, 34, 9, .62, .1), laine) + boucles([[190, 262], [210, 270]], lc),
    oreilles: deux(corne),
    tete: bosses(200, 152, 106, 90, 17, .62, .18),
    masque: tache(dEll(200, 152, 130, 110), laine) + boucles([[112, 128], [118, 168], [128, 204], [288, 128], [282, 168], [272, 204], [140, 96], [260, 96], [158, 226], [242, 226]], lc),
    sousVisage: ell(200, 170, 64, 58, c, 7) + ovale(200, 150, 50, 30, '#9A6C4C'),
    museau: ell(200, 200, 42, 27, m, 6) + ovale(184, 194, 6, 8, sab) + ovale(216, 194, 6, 8, sab) + ligne('M184,212 Q200,222 216,212', 5)
      + path(bosses(200, 108, 44, 26, 8, .64, .4), laine) + boucles([[184, 106], [214, 112], [200, 96]], lc),
    objet: piou }); });

// ───────────────────────── LE YACK ─────────────────────────
ami('yack', () => { const c = '#4B3A34', f = '#33262A', lc = '#6E594E', m = '#EAD8BE', sab = '#2C2024';
  const rouge = '#E5433A', jaune = '#FFD23F', turq = '#35B8B0', rose = '#F27CA8';
  const dCorps = 'M98,250 C98,182 150,150 232,150 C312,150 374,180 378,250 C382,300 380,336 376,368 L360,346 L344,372 L328,346 L312,372 L296,346 L280,372 L264,346 L248,372 L232,346 L216,372 L200,346 L184,372 L168,346 L152,372 L136,346 L120,372 L104,346 Z';
  const dCouv = 'M228,150 Q284,134 344,158 L354,268 Q290,282 222,268 Z';
  const corne = () => forme('M66,152 C36,150 6,118 14,68 C30,96 54,116 84,124 Z', '#F4ECDC', rond(12, 72, 24, '#B9AC9A'));
  const oreille = () => path('M56,176 C30,164 8,174 2,192 C16,208 42,208 60,196 Z', c) + tache('M46,180 C30,174 18,180 14,190 C26,198 40,198 52,192 Z', '#F9B7CE');
  const tete = deux(corne, 120) + deux(oreille, 120)
    + forme(dEll(120, 200, 84, 72), c, ligne('M50,236 q-6,20 2,34 M190,236 q6,20 -2,34', 4, lc))
    + rond(88, 210, 15, '#fff') + rond(152, 210, 15, '#fff') + yeux(120, 212, 32, 10.5) + joues(120, 232, 58, 12, 8)
    + ell(120, 244, 44, 30, m, 6) + ovale(106, 236, 5, 7, f) + ovale(134, 236, 5, 7, f) + bouche(120, 246, 'grand', .95)
    + path('M50,170 C54,116 186,116 190,170 Q180,192 164,176 Q150,194 136,178 Q120,196 104,178 Q90,194 76,176 Q60,192 50,170 Z', f) + ligne('M90,140 q2,14 -6,28 M120,134 v38 M150,140 q-2,14 6,28', 4, lc);
  return deux(() => ell(142, 378, 25, 14, sab), 166) + deux(() => ell(306, 378, 25, 14, sab), 328)
    + path('M362,190 C404,198 416,262 408,336 L396,318 L386,342 L374,320 L362,338 C356,280 360,230 350,204 Z', c) + ligne('M384,226 q10,44 4,84 M398,250 q4,30 0,56', 4, lc)
    + forme(dCorps, c, ligne('M118,280 q-8,40 0,66 M150,290 q-6,34 2,58 M196,286 q-4,38 2,62 M236,292 q-4,30 2,56 M280,296 q-2,30 4,52 M322,290 q2,34 8,58 M356,270 q6,40 4,76', 4.5, lc))
    + forme(dCouv, rouge, ligne('M214,184 Q290,170 360,186', 12, jaune) + ligne('M214,208 Q290,196 360,210', 9, turq)
      + ligne('M218,234 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10 l12,-10 l12,10', 4.5, '#fff') + ligne('M214,252 Q290,264 360,252', 9, rose))
    + [[230, 272, jaune], [256, 277, turq], [283, 279, rose], [310, 278, jaune], [336, 274, turq]].map(([x, y, k]) => circ(x, y, 8.5, k, 5)).join('')
    + tourne(tete, -5, 120, 250)
    + ligne('M424,250 q10,18 4,38', 4.5); });

// ───────────────────────── LA MARMOTTE ─────────────────────────
ami('marmotte', () => { const c = '#B08D68', f = '#7A5C44', c2 = '#F3E2C4', rose = '#F2A9A0';
  const bras = () => tuyau('M148,244 C138,266 154,284 184,272', 17, c) + ell(188, 270, 14, 12, f, 5);
  const edel = (x, y) => [0, 1, 2, 3, 4, 5, 6].map(i => tourne(ell(x, y - 11, 4.5, 8, '#fff', 3.5), i * 51.4, x, y)).join('') + circ(x, y, 6, '#FFD23F', 3.5);
  return bete2({ c, c2, ty: 116, trx: 96, try: 76, dy: 0, ecart: 38, pied: f, ej: 26, dj: 22,
    corps: 'M134,300 C130,236 160,196 200,196 C240,196 270,236 266,300 C268,346 244,366 200,366 C156,366 132,346 134,300 Z',
    fond: ligne('M100,356 q-6,-20 4,-34', 11, T) + ligne('M100,356 q-6,-20 4,-34', 4.5, '#3FA65A') + edel(106, 316)
      + path('M70,378 C84,350 130,340 200,340 C270,340 316,350 330,378 Q200,394 70,378 Z', '#6DBB4E') + ligne('M96,372 l6,-12 l6,12 M286,370 l6,-12 l6,12 M318,376 l4,-10', 4, '#3E9148'),
    queue: path('M258,330 C292,340 318,326 322,300 C304,294 284,300 262,310 Z', f),
    pieds: deux(() => ell(160, 360, 30, 15, f) + ligne('M146,358 v8 M158,360 v8 M170,358 v8', 3.5, '#4A3628')),
    brasG: bras(), brasD: miroir(bras()),
    oreilles: deux(() => circ(124, 62, 19, f) + rond(124, 62, 8.5, rose)),
    masque: tache('M90,30 H310 V84 C276,64 236,62 200,84 C164,62 124,64 90,84 Z', f)
      + tache('M96,200 V140 C116,116 172,124 200,146 C228,124 284,116 304,140 V200 Z', c2),
    museau: path('M188,136 h24 l-12,12 Z', '#5A3A2E', 4) + ligne('M200,148 v6', 4)
      + ell(200, 168, 11, 13, '#8F2437', 4.5) + path('M191,154 h18 v14 q-4.5,4 -9,0 q-4.5,4 -9,0 Z', '#fff', 3.5) + ligne('M200,155 v12', 2.5)
      + ligne('M150,146 l-30,-6 M150,156 l-30,6 M250,146 l30,-6 M250,156 l30,6', 3),
    objet: ligne('M296,150 q14,-8 16,-24 M312,164 q22,-10 26,-36 M100,152 q-12,-8 -14,-22', 4.5) }); });

// ───────────────────────── LES OISEAUX ─────────────────────────
// L'oiseau de face de dessins.js, avec des ailes et des pattes au choix.
const AILE = 'M108,214 C78,234 78,286 104,306 C122,294 126,252 124,220 Z';
function piaf(o) {
  const c = o.c, bec = o.bec || '#FFB52E', ec = o.ecart ?? 34, ey = o.ey ?? 182;
  const aile = () => forme(AILE, o.aile || fonce(c, .9), o.aileMotif || '');
  return (o.fond || '')
    + (o.pattes ?? deux(() => path('M172,336 l-16,28 h40 l-8,-28 Z', o.patte || bec, 6)))
    + forme(OEUF, c, (o.ventre ? ovale(200, 276, 62, 66, o.ventre) : '') + (o.dedans || ''))
    + (o.aileG ?? aile()) + (o.aileD ?? miroir(aile()))
    + (o.tete || '') + yeux(200, ey, ec, o.r ?? 11, o.yeux) + joues(200, ey + 24, ec + 24, 13, 8, o.joue)
    + (o.becDessin || path('M182,198 h36 l-18,24 Z', bec, 6)) + (o.objet || '');
}
const aileLevee = (dessin, angle) => tourne(dessin, angle, 116, 220);

ami('macareux', () => { const noir = '#2F2C3C', b = '#FDFBF7', o = '#F58A1F', of = '#D96A12', rouge = '#E5352B', bleu = '#5E7FA8', arg = '#A9CBE6';
  const aile = () => forme(AILE, noir, ligne('M90,250 q12,8 30,2 M90,276 q12,8 28,2', 4, '#55516A'));
  const palme = () => path('M176,332 L140,366 Q168,376 204,366 L190,332 Z', o, 6) + ligne('M166,346 l-6,16 M184,346 l2,18', 3.5, of);
  const poisson = place(path('M30,0 l16,-11 v22 Z', arg, 4) + forme('M-34,0 C-22,-13 14,-13 32,0 C14,13 -22,13 -34,0 Z', arg, tache('M-40,2 C-20,12 16,12 36,2 V20 H-40 Z', '#E9F3FB'), 4.5)
    + rond(-21, -2, 3, T) + ligne('M-10,-6 q4,6 0,12', 2.5, '#6E96B8'), 198, 244, .92, -5);
  return piaf({ c: noir, pattes: deux(palme),
    dedans: ovale(200, 306, 74, 66, b) + ovale(158, 176, 48, 47, b) + ovale(242, 176, 48, 47, b) + ligne('M168,296 q8,8 16,0 M216,296 q8,8 16,0 M192,316 q8,8 16,0', 4, '#D5DAE6')
      + ligne('M150,102 Q170,84 200,82', 6, '#55516A'),
    aileG: aileLevee(aile(), 52), aileD: miroir(aileLevee(aile(), 14)),
    ey: 172,
    tete: path('M155,151 l11,-12 l11,12 Z', '#6E6A86', 3.5) + path('M223,151 l11,-12 l11,12 Z', '#6E6A86', 3.5),
    becDessin: forme('M158,198 Q200,172 242,198 C244,236 222,262 200,276 C178,262 156,236 158,198 Z', o,
        tache('M150,160 H250 V208 Q200,188 150,208 Z', bleu) + ligne('M154,210 Q200,190 246,210', 7, '#FFD84A') + tache('M150,250 Q200,236 250,250 V290 H150 Z', rouge)
        + ligne('M164,230 Q200,214 236,230', 3.5, of) + ligne('M200,176 V206', 3.5, '#3F5F86'), 6.5)
      + circ(157, 204, 7, '#FFD84A', 4) + circ(243, 204, 7, '#FFD84A', 4) + poisson }); });

// ───────────────────────── LE BOUQUETIN (sur son rocher) ─────────────────────────
ami('bouquetin', () => { const c = '#CDA57A', f = '#9A7250', c2 = '#F3E4C8', co = '#B3A28A', cof = '#7D6C5A', sab = '#3A2E2A', barbe = '#6B4A36';
  const corne = (k, kf) => forme('M140,118 C146,6 284,-40 330,96 C276,22 204,34 194,118 Z', k, ligne('M168,120 C170,34 262,-4 322,84', 70, kf, { 'stroke-dasharray': '5 15', 'stroke-linecap': 'butt' }));
  const jambe = (x, k, a = 0) => tourne(rect(x - 13, 296, 26, 58, 10, k) + rect(x - 14, 340, 28, 20, 7, sab), a, x, 300);
  const oreille = () => path('M92,150 C62,134 34,142 26,162 C40,180 70,182 96,170 Z', c) + tache('M82,154 C64,146 48,150 42,160 C52,170 68,170 86,164 Z', '#F9B7CE');
  return path('M100,400 L136,372 L172,362 L340,362 L370,380 L388,400 Z', '#A9B2C2') + ligne('M172,362 L188,400 M340,362 L320,400 M136,372 L150,400', 4, '#7F8AA0') + tache('M144,376 l28,-8 l8,16 Z', '#C9D0DC')
    + place(path('M344,228 C368,222 380,204 374,188 C358,190 346,202 338,214 Z', f)
    + jambe(224, f, -7) + jambe(294, f, 9)
    + forme('M150,254 C150,208 196,190 254,192 C314,194 354,218 352,264 C350,302 320,318 270,318 L204,318 C170,318 150,294 150,254 Z', c, ovale(250, 326, 96, 30, c2) + ovale(170, 280, 44, 50, c2) + tache('M190,180 H360 V206 Q280,190 190,214 Z', f))
    + jambe(330, c, -8) + jambe(192, c, 7)
    + tourne(corne(fonce(co, .86), fonce(cof, .86)), -24, 150, 124) + tourne(corne(co, cof), 6, 150, 124)
    + deux(oreille, 150)
    + path('M132,222 C128,254 142,272 150,282 C158,272 172,254 168,222 Z', barbe) + ligne('M144,240 v20 M156,240 v18', 3.5, '#4A3024')
    + forme(dEll(150, 172, 74, 64), c, ovale(150, 214, 44, 34, c2) + tache('M138,100 Q150,96 162,100 L158,160 Q150,166 142,160 Z', f))
    + yeux(150, 172, 34, 10.5) + joues(150, 194, 54, 12, 8) + path('M139,198 h22 l-11,11 Z', sab, 4) + ligne('M150,209 v5', 4) + bouche(150, 214, 'chat', .95)
    + path('M130,116 C128,100 144,96 150,108 C156,96 172,100 170,116 Q150,108 130,116 Z', f, 6), 0, 12); });

// ───────────────────────── L'AIGLE ─────────────────────────
ami('aigle', () => { const c = '#9A6534', f = '#6B4424', cl = '#E9C27E', j = '#FFC93C', jf = '#E09A1E', gr = '#4A4753';
  const aile = () => forme('M128,204 C102,170 60,160 26,172 C6,180 8,204 28,206 C12,216 16,240 38,238 C28,254 40,272 60,264 C54,280 70,296 90,284 C90,298 110,304 126,292 Z', f,
    ligne('M28,206 Q72,200 114,226 M38,238 Q78,228 114,246 M60,264 Q88,250 116,264 M90,284 Q104,272 120,278', 4, '#8E6238') + tache('M130,196 C104,170 70,160 40,166 C74,176 100,196 118,222 Z', c));
  const serre = x => [0, 1, 2].map(i => path(`M${x - 11 + i * 12},356 q0,12 -5,15 q9,2 11,-13 Z`, gr, 3.5) + rect(x - 17 + i * 12, 330, 11, 28, 5.5, j, 4)).join('');
  const sapin = (x, y, a) => tourne(path(`M${x},${y} l12,-9 l2,8 l12,-8 l2,8 l12,-7 l2,8 l14,-4 l-14,4 l-2,8 l-12,-7 l-2,8 l-12,-8 l-2,8 Z`, '#3FA65A', 5), a, x, y);
  return piaf({ c, pattes: '',
    fond: path('M172,340 L160,396 L200,406 L240,396 L228,340 Z', f) + ligne('M186,360 v36 M200,360 v40 M214,360 v36', 4, '#8E6238') + aile() + miroir(aile()),
    aileG: '', aileD: '',
    dedans: ligne('M132,262 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 M144,286 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 M156,310 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0', 4, '#B98248')
      + tache('M90,80 H310 V206 C296,220 286,228 274,238 q-18.5,18 -37,0 q-18.5,18 -37,0 q-18.5,18 -37,0 q-18.5,18 -37,0 C114,228 104,220 90,206 Z', cl)
      + ligne('M96,210 C110,222 118,230 126,238 q18.5,18 37,0 q18.5,18 37,0 q18.5,18 37,0 q18.5,18 37,0 C282,230 290,222 304,210', 5)
      + ligne('M176,112 q8,9 16,0 M208,112 q8,9 16,0 M192,130 q8,9 16,0', 4, '#D2A458'),
    tete: ligne('M150,161 L182,166 M250,161 L218,166', 7.5, f),
    becDessin: forme('M176,196 Q200,180 224,196 C228,216 214,226 206,246 C202,254 194,250 196,240 C190,224 172,216 176,196 Z', j, tache('M170,232 H230 V262 H170 Z', gr), 6)
      + rond(191, 203, 2.6, jf) + rond(209, 203, 2.6, jf),
    objet: rect(66, 338, 268, 19, 9.5, '#8A5A2E', 7) + ligne('M92,348 h40 M250,348 h54', 3, '#6B4424') + sapin(330, 340, -20) + sapin(72, 346, 200)
      + serre(170) + serre(230) }); });

// ───────────────────────── LE PUMA ─────────────────────────
ami('puma', () => { const c = '#DDA264', f = '#5A3A2E', b = '#FFF8EC', ombre = '#C4874A';
  const dq = 'M256,340 C324,368 380,318 352,262 C334,224 290,262 190,300';
  const laQueue = tuyau(dq, 24, c) + ligne('M222,287 L190,300', 24, f);
  const coussins = rond(137, 296, 6.5, '#F9A8B8') + rond(128, 306, 3.4, '#F9A8B8') + rond(135, 311, 3.4, '#F9A8B8') + rond(143, 307, 3.4, '#F9A8B8');
  return bete2({ c, c2: b, ty: 142, trx: 100, try: 82, ecart: 42, dy: 2, penche: -4,
    queue: laQueue,
    surCorps: tache('M148,214 Q200,236 252,214 L244,262 Q200,282 156,262 Z', b) + ovale(200, 272, 44, 40, b),
    devant: decoupe('M100,200 H336 V296 L232,324 H100 Z', laQueue),
    brasG: leve(patte(c), -40), brasD: miroir(patte(c)),
    pieds: deux(() => ell(158, 358, 30, 17, c) + ligne('M148,354 v10 M160,356 v10', 3.5, ombre)),
    oreilles: deux(() => forme(dEll(118, 80, 28, 28), c, rond(104, 64, 20, f)) + rond(122, 84, 13, '#F7D9BC')),
    masque: tache('M178,66 Q200,60 222,66 L214,150 Q200,158 186,150 Z', ombre) + ovale(160, 118, 12, 6.5, '#F6DDB6') + ovale(240, 118, 12, 6.5, '#F6DDB6')
      + ovale(178, 188, 30, 25, b) + ovale(222, 188, 30, 25, b) + ovale(200, 204, 22, 17, b)
      + ligne('M152,170 q-10,14 -6,30 M248,170 q10,14 6,30', 8, f),
    museau: path('M187,168 h26 l-13,14 Z', '#F27CA8', 4) + ligne('M200,182 v6', 4) + bouche(200, 188, 'chat', 1.05)
      + [[170, 186], [180, 194], [168, 198]].map(([x, y]) => rond(x, y, 2.3, f) + rond(400 - x, y, 2.3, f)).join('')
      + ligne('M146,186 l-40,-8 M146,196 l-40,6 M254,186 l40,-8 M254,196 l40,6', 3),
    objet: '' }); });

module.exports = L;

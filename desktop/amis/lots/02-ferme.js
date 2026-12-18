// LES ANIMAUX DE LA FERME ET DE LA MAISON (lot 02) : dindon, oie, taureau, veau, agneau, poney, chaton, chiot,
// cochon d'Inde, perruche, canari, pigeon, colombe, chien guide, teckel.
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, tourne, miroir, deux, place, etoile, clair, fonce, yeux, joues, bouche,
  CORPS_BETE, pm, nez, tuyau, oeil, joue, OEUF, OB } = A;

// ───────────────────────── LES AIDES DU LOT ─────────────────────────
// La bête assise de dessins.js, avec quelques libertés de plus : la tête peut pencher (penche), chaque bras se dessine à part
// (brasG, brasD : pour saluer, tenir quelque chose), un collier passe sous le menton (cou), un objet se glisse entre le
// ventre et les pattes (devant), le corps peut changer de forme (corps).
const BRAS = 'M142,254 C118,268 116,304 132,316 C146,318 153,300 151,276 Z';
const patte = (c, sabot) => forme(BRAS, c, sabot ? pave(100, 303, 70, 30, 0, sabot) + ligne('M110,303 h50', 3.5) : '');
const leve = (dessin, angle) => tourne(dessin, angle, 146, 262);                      // le bras gauche, tourné autour de l'épaule
function bete2(o) {
  const c = o.c, c2 = o.c2 || clair(c, .6), ty = o.ty ?? 138, trx = o.trx ?? 98, try_ = o.try ?? 84, ey = ty + (o.dy ?? 4), ec = o.ecart ?? 40;
  const tete = (o.oreilles || '') + forme(dEll(200, ty, trx, try_), c, o.masque || '') + (o.sousVisage || '')
    + (o.sansVisage ? '' : yeux(200, ey, ec, o.r ?? 11, o.yeux) + joues(200, ey + 24, ec + 22, 13, 8, o.joue)) + (o.museau || '') + (o.surTete || '');
  return (o.fond || '') + (o.queue || '')
    + forme(o.corps || CORPS_BETE, c, (o.sansVentre ? '' : ovale(200, 306, 42, 48, c2)) + (o.surCorps || ''))
    + (o.pieds ?? deux(() => ell(158, 358, 30, 17, o.pied || c)))
    + (o.devant || '')
    + (o.brasG ?? patte(o.bras || c)) + (o.brasD ?? miroir(patte(o.bras || c)))
    + (o.cou || '')
    + (o.penche ? tourne(tete, o.penche, 200, ty + try_ - 6) : tete)
    + (o.objet || '');
}
// L'oiseau de face de dessins.js, avec des ailes qu'on peut lever ou décorer, et des pattes d'une autre couleur que le bec.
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
// un contour tout en bosses (la laine, une feuille de salade) : n arcs autour d'une ellipse
const bosses = (cx, cy, rx, ry, nb, gonfle = .62, a0 = 0) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = a0 + i * 2 * Math.PI / nb, x = n(cx + rx * Math.cos(a)), y = n(cy + ry * Math.sin(a));
    if (!i) d = `M${x},${y}`; else { const b = a0 + (i - 1) * 2 * Math.PI / nb, r = n(Math.hypot(rx * Math.cos(a) - rx * Math.cos(b), ry * Math.sin(a) - ry * Math.sin(b)) * gonfle); d += ` A${r},${r} 0 0 1 ${x},${y}`; } }
  return d + ' Z'; };

// ───────────────────────── LA BASSE-COUR ─────────────────────────
ami('dindon', () => {
  const plume = (a, c) => tourne(forme('M200,226 L172,82 C168,32 232,32 228,82 Z', c, ovale(200, 44, 44, 24, '#FBEFD2') + ligne('M160,82 Q200,68 240,82', 10, '#4A2E1C')) + ligne('M200,212 V92', 3.5, fonce(c, .78)), a, 200, 226);
  return piaf({ c: '#6B4226', bec: '#FFB52E', patte: '#F08A2E', aile: '#F3E2BD', aileMotif: ligne('M70,240 L132,230 M70,262 L132,254 M74,284 L130,278', 9, '#5A3A22'),
    fond: [-80, 80, -60, 60, -40, 40, -20, 20, 0].map(a => plume(a, (Math.abs(a) / 20) % 2 ? '#B0703C' : '#8A5230')).join(''),
    dedans: ovale(200, 300, 56, 46, '#7E5230') + ligne('M128,274 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 M140,298 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0 M152,320 q12,13 24,0 q12,13 24,0 q12,13 24,0 q12,13 24,0', 4, '#9A6A3E')
      + tache('M90,80 H310 V200 C296,214 286,224 274,236 q-18.5,18 -37,0 q-18.5,18 -37,0 q-18.5,18 -37,0 q-18.5,18 -37,0 C114,224 104,214 90,200 Z', '#A9C8E8')
      + ligne('M96,204 C110,216 118,226 126,236 q18.5,18 37,0 q18.5,18 37,0 q18.5,18 37,0 q18.5,18 37,0 C282,226 290,216 304,204', 5),
    tete: path('M184,222 C172,236 178,258 198,258 C216,258 224,238 214,222 Q200,234 184,222 Z', '#E0483E', 6),
    becDessin: path('M179,196 h42 l-21,29 Z', '#FFB52E', 6),
    objet: path('M197,192 C196,178 214,178 216,192 C219,206 234,218 232,240 C230,253 215,251 216,240 C217,228 206,218 201,207 C198,202 197,198 197,192 Z', '#E0483E', 6) + ligne('M224,228 q4,7 1,13', 3.5, '#F7A0A0') });
});
ami('oie', () => { const b = '#FDFBF7', o = '#F08A2E', of = '#D9701E', gris = '#D5DAE6';
  const palme = (x, y, c = o) => path(`M${x - 9},${y - 4} L${x + 8},${y - 4} L${x + 42},${y + 10} Q${x + 46},${y + 20} ${x + 34},${y + 20} L${x - 8},${y + 20} Q${x - 18},${y + 20} ${x - 15},${y + 8} Z`, c, 6) + ligne(`M${x + 4},${y + 4} L${x + 20},${y + 14} M${x - 2},${y + 6} L${x + 4},${y + 16}`, 3.5, of);
  return tuyau('M152,316 L132,350', 11, of) + tourne(palme(130, 350, of), 28, 130, 350)
    + path('M96,216 C66,198 44,172 36,144 C72,152 108,172 132,198 Z', b) + ligne('M62,168 q22,10 40,28 M76,160 q20,10 36,26', 4, gris)
    + path('M66,252 C66,200 128,176 196,180 C258,184 300,214 300,258 C300,304 250,330 180,330 C112,330 66,302 66,252 Z', b)
    + tache('M84,290 C120,322 220,330 280,296 C254,322 216,326 180,326 C136,326 100,314 84,290 Z', '#E3E9F2')
    + tuyau('M262,228 C294,182 288,140 290,108', 38, b) + ovale(254, 238, 28, 26, b)
    + path('M326,60 L394,80 L330,90 Z', o, 7) + path('M324,88 L376,102 L324,108 Z', of, 6)
    + ell(292, 80, 48, 44, b) + oeil(306, 70, 10.5) + joue(288, 98)
    + path('M264,228 C212,196 132,206 106,238 Q94,254 116,258 Q106,276 132,276 Q130,292 158,286 C198,294 252,270 264,228 Z', b) + ligne('M150,258 q40,6 86,-18 M170,272 q30,2 54,-12 M118,256 q12,-2 20,-8 M134,274 q12,-2 18,-8', 4, gris)
    + tuyau('M268,174 L310,162', 13, '#3F8FE0')
    + path('M310,162 l28,-18 l4,28 Z', '#3F8FE0', 6) + path('M310,162 l24,20 l-26,12 Z', '#3F8FE0', 6) + circ(310, 162, 8.5, '#2F6FD0', 5)
    + tuyau('M206,322 V362', 11, o) + palme(206, 364); });

// ───────────────────────── LES BÊTES DE LA FERME ─────────────────────────
ami('taureau', () => { const c = '#7A4A30', f = '#4A2A1A', sab = '#3A2622';
  const corne = () => forme('M110,108 C70,86 60,40 86,8 C96,40 120,60 154,72 Z', '#FBEFD2', rond(84, 10, 26, '#D9C39A'));
  const biceps = () => tuyau('M254,250 Q312,268 304,214', 28, c) + circ(304, 208, 16, sab) + ligne('M294,204 q10,-6 20,0', 3.5, '#6A4A40');
  return bete2({ c, c2: '#A9744E', ty: 136, try: 90, trx: 100, dy: 0, pied: sab,
    corps: 'M120,300 C114,238 156,212 200,212 C244,212 286,238 280,300 C280,350 244,366 200,366 C156,366 120,350 120,300 Z',
    queue: tuyau('M268,338 C306,352 340,344 346,318', 8, c) + path('M346,330 C328,312 334,286 352,278 C368,296 366,320 346,330 Z', f, 6),
    brasG: miroir(biceps()), brasD: biceps(),
    oreilles: deux(() => corne() + path('M114,128 C84,110 58,116 46,136 C60,156 92,160 118,150 Z', c) + tache('M102,132 C86,122 70,126 62,136 C72,148 90,150 106,144 Z', '#F9B7CE')),
    masque: ovale(200, 196, 66, 44, '#EBC7A4'),
    sousVisage: rond(160, 136, 15.5, '#fff') + rond(240, 136, 15.5, '#fff'),
    museau: ovale(180, 180, 6, 8, f) + ovale(220, 180, 6, 8, f) + ligne('M174,208 Q200,224 226,208', 5.5)
      + path('M188,184 A13,13 0 1 0 212,184', 'none', 10) + ligne('M188,184 A13,13 0 1 0 212,184', 4.5, '#FFD23F')
      + path('M170,66 C160,42 186,30 198,46 C206,28 234,36 228,58 C246,62 244,86 226,90 C216,76 208,84 200,94 C192,82 184,78 174,90 C156,86 152,68 170,66 Z', f) }); });
ami('veau', () => { const b = '#FDFBF7', k = '#DB9A56', rose = '#F7B4BF', sab = '#B98A64';
  const oreille = c => path('M116,112 C82,88 46,96 34,122 C52,148 90,152 120,138 Z', c) + tache('M104,118 C84,106 62,110 52,122 C66,136 90,138 108,130 Z', '#F9B7CE');
  return bete2({ c: b, c2: '#FCEBE4', ty: 138, trx: 100, try: 86, penche: -5, pied: sab,
    queue: tuyau('M262,326 C306,330 328,300 322,262', 8, b) + path('M322,270 C306,252 312,228 330,222 C344,238 342,260 322,270 Z', k, 6),
    surCorps: tache('M122,228 C150,214 180,232 176,262 C170,286 140,292 122,280 Z', k) + tache('M244,300 C262,290 282,300 280,330 C270,356 240,352 232,330 Z', k),
    brasG: patte(k, sab), brasD: miroir(patte(b, sab)),
    oreilles: oreille(k) + miroir(oreille(b)) + path('M178,62 C168,38 190,28 200,46 C210,28 232,38 222,62 Z', k),
    masque: tache('M96,50 H186 C198,96 190,146 166,172 C140,190 108,178 96,160 Z', k) + tache('M240,50 C262,60 292,84 304,116 C280,118 250,102 236,78 Z', k) + ovale(200, 198, 60, 40, rose),
    museau: ovale(182, 190, 5, 7, '#C96A7C') + ovale(218, 190, 5, 7, '#C96A7C') + ligne('M180,208 Q200,220 220,208', 5.5) + path('M198,214 q-4,18 9,20 q13,-2 9,-22 Z', '#F2647E', 4),
    cou: path('M146,212 Q200,240 254,212 L258,230 Q200,260 142,230 Z', '#E0483E')
      + rect(193, 232, 14, 12, 3, '#C9CCD6', 4) + path('M186,240 h28 l9,32 q-23,9 -46,0 Z', '#FFC93C', 6) + ligne('M184,262 q16,6 32,0', 3, '#D99A1E') + circ(200, 277, 6, '#8A5A2E', 4) }); });

ami('agneau', () => { const w = '#FDFBF7', p = '#FBDCCB', gris = '#D5DAE6';
  const fleur = (x, y) => ligne(`M${x},${y} Q${x + 2},${y + 26} ${x - 40},${y + 44}`, 12, T) + ligne(`M${x},${y} Q${x + 2},${y + 26} ${x - 40},${y + 44}`, 5, '#3FA65A')
    + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => tourne(ell(x, y - 17, 7, 12, '#fff', 4), i * 40, x, y)).join('') + circ(x, y, 10, '#FFD23F', 4);
  return circ(126, 322, 18, w)
    + path(bosses(200, 296, 70, 68, 11, .62, .3), w) + ligne('M170,282 q9,-9 18,0 M212,300 q9,-9 18,0 M180,326 q9,-9 18,0 M226,270 q8,-8 16,0', 4, gris)
    + deux(() => ell(160, 358, 29, 17, p) + ligne('M160,350 v14', 3.5, '#D9A593'))
    + patte(p) + fleur(340, 210) + miroir(leve(patte(p), 86))
    + path(bosses(200, 134, 100, 88, 14, .62, .22), w)
    + deux(() => path('M126,132 C94,122 66,142 62,172 C88,184 120,168 136,150 Z', p) + tache('M114,142 C96,138 80,150 76,164 C92,168 108,160 120,150 Z', '#F9B7CE'))
    + ell(200, 148, 72, 62, p)
    + circ(166, 92, 21, w) + circ(234, 92, 21, w) + circ(200, 82, 24, w) + ligne('M192,78 q8,-8 16,0 M160,90 q7,-7 14,0 M228,90 q7,-7 14,0', 4, gris)
    + yeux(200, 152, 32, 10.5) + joues(200, 174, 52, 12, 8) + ovale(200, 170, 9, 6.5, '#F27CA8') + ligne('M200,176 v6', 4) + bouche(200, 182, 'chat', .9); });
ami('poney', () => { const c = '#C3C9D5', c2 = '#E9ECF2', cr = '#D98E3C', crf = '#B4691F', sab = '#5E5560';
  return bete2({ c, c2, ty: 140, trx: 102, try: 84, dy: 10, pied: sab,
    queue: path('M260,300 C322,288 344,330 328,374 C306,372 296,352 286,340 C280,330 270,324 262,320 Z', cr) + ligne('M286,312 q26,14 30,50 M276,318 q16,12 24,34', 4, crf),
    surCorps: [[146, 258, 9], [136, 286, 7], [150, 312, 8], [256, 256, 8], [264, 284, 7], [250, 314, 9]].map(([x, y, r]) => rond(x, y, r, c2)).join(''),
    devant: ligne('M200,276 q2,-12 10,-16', 5) + path('M204,268 q14,-16 28,-6 q-10,14 -28,6 Z', '#5DBB63', 5) + circ(200, 304, 28, '#E0483E', 7) + ligne('M184,290 q-8,10 -4,22', 6, '#fff', { opacity: .6 }),
    brasG: leve(patte(c, sab), -34), brasD: miroir(leve(patte(c, sab), -34)),
    oreilles: path('M270,74 C324,96 338,170 320,240 C302,228 292,208 286,180 Z', cr) + ligne('M302,120 q16,50 8,96', 4, crf)
      + deux(() => path('M146,78 L140,18 L186,58 Z', c) + tache('M151,66 L149,38 L170,56 Z', '#F9B7CE')),
    masque: [[114, 128, 8], [108, 154, 6], [126, 104, 6], [286, 128, 8], [292, 154, 6], [274, 104, 6]].map(([x, y, r]) => rond(x, y, r, c2)).join('') + ovale(200, 206, 66, 40, '#F3DCD6'),
    museau: rond(180, 200, 5, T) + rond(220, 200, 5, T) + bouche(200, 206, 'sourire', 1.2)
      + path('M122,104 C114,60 158,34 200,34 C242,34 286,60 278,104 C276,118 270,128 262,134 C254,124 246,136 238,134 C230,128 222,142 214,150 C208,138 200,156 194,150 C186,140 178,136 170,134 C162,128 154,136 146,132 C136,128 126,118 122,104 Z', cr)
      + ligne('M156,62 Q144,96 150,124 M200,46 V144 M244,62 Q256,96 250,124 M178,50 Q170,92 176,128 M222,50 Q230,92 224,132', 4, crf) }); });

// ───────────────────────── LES AMIS DE LA MAISON ─────────────────────────
ami('chaton', () => { const c = '#F6A640', r = '#DB7B2A', b = '#FFF6E8', bleu = '#4FA3E8';
  const dq = 'M142,336 C84,340 54,300 70,256 C78,238 96,244 92,262';
  return bete2({ c, c2: b, ty: 142, trx: 100, try: 84, ecart: 44, r: 16.5, dy: 6,
    queue: ligne(dq, 36, T) + ligne(dq, 24, c) + ligne(dq, 24, r, { 'stroke-dasharray': '9 20', 'stroke-linecap': 'butt' }),
    surCorps: ligne('M128,262 q18,6 30,-2 M128,288 q16,8 30,2 M272,262 q-18,6 -30,-2 M272,288 q-16,8 -30,2', 8, r),
    devant: tuyau('M232,352 C262,378 292,352 310,368 C320,376 334,372 338,360', 5, bleu)
      + forme(dEll(200, 328, 38, 38), bleu, ligne('M160,316 Q200,290 240,316 M158,336 Q200,306 242,336 M166,356 Q200,326 236,356', 4, '#2F7FC8') + ligne('M178,292 Q160,330 182,366 M202,288 Q188,330 206,368 M226,294 Q216,330 230,364', 4, '#9AD0F7')),
    brasG: leve(patte(c), -38),
    brasD: miroir(leve(patte(c) + rond(137, 294, 6.5, '#F9A8B8') + rond(128, 304, 3.4, '#F9A8B8') + rond(135, 309, 3.4, '#F9A8B8') + rond(143, 305, 3.4, '#F9A8B8'), 118)),
    oreilles: deux(() => path('M128,98 L118,42 L172,68 Z', c) + tache('M134,86 L129,58 L154,71 Z', '#F9B7CE')),
    masque: ligne('M182,54 L186,88 M200,50 V92 M218,54 L214,88', 9, r) + ligne('M94,142 L126,146 M98,166 L128,164 M306,142 L274,146 M302,166 L272,164', 9, r) + ovale(200, 190, 38, 28, b),
    museau: path('M191,174 h18 l-9,10 Z', '#F27CA8', 3.5) + ligne('M200,184 v5', 4) + bouche(200, 189, 'chat', .95)
      + ligne('M152,184 l-36,-6 M152,194 l-36,6 M248,184 l36,-6 M248,194 l36,6', 3) }); });
ami('chiot', () => { const c = '#EBCB98', m = '#A9683C', b = '#FFF8EC';
  const oreille = () => path('M132,74 C96,62 68,96 70,152 C72,188 100,198 114,178 C126,152 128,118 148,90 Z', m);
  return bete2({ c, c2: b, ty: 140, trx: 100, try: 84, dy: 2,
    queue: path('M262,330 C302,328 328,300 324,260 C306,266 290,282 268,302 Z', c) + ligne('M342,268 q10,14 2,30 M356,256 q14,22 2,48', 4.5),
    devant: place(path('M-52,-9 L52,-9 A13,13 0 1 1 72,0 A13,13 0 1 1 52,9 L-52,9 A13,13 0 1 1 -72,0 A13,13 0 1 1 -52,-9 Z', '#FFF8EC', 7) + ligne('M-40,3 h60', 3, '#E3D6BE'), 200, 310, 1, -5),
    brasG: leve(patte(c), -30), brasD: miroir(leve(patte(c), -30)),
    cou: path('M148,214 Q200,240 252,214 L256,230 Q200,258 144,230 Z', '#E0483E') + circ(200, 250, 9, '#FFD23F', 4),
    masque: tache(dEll(156, 140, 42, 40), m) + ovale(200, 186, 44, 32, b),
    museau: nez(172) + path('M191,188 q-1,24 9,26 q10,-2 9,-26 Z', '#F77E93', 4) + ligne('M200,194 v12', 2.5, '#D9566E'),
    surTete: oreille() + miroir(oreille()) }); });

ami('cochon-d-inde', () => { const b = '#FDFBF7', r = '#E8923C', nr = '#453A40', rose = '#F6AEBB', vert = '#7CCB4F', vc = '#CDEFA8';
  const oreille = () => path('M114,116 C88,94 62,106 60,130 C74,148 102,148 122,134 Z', rose) + tache('M104,120 C90,108 76,114 74,128 C84,136 98,136 110,128 Z', '#E88DA0');
  return bete2({ c: b, c2: '#FFF1E2', ty: 152, trx: 112, try: 88, dy: 6, ecart: 46, pied: rose, brasG: '', brasD: '',
    corps: 'M112,304 C108,246 150,224 200,224 C250,224 292,246 288,304 C288,350 250,366 200,366 C150,366 112,350 112,304 Z',
    surCorps: tache('M100,246 C134,240 160,266 150,304 C140,334 110,334 100,312 Z', nr) + tache('M300,236 C262,244 238,272 250,310 C262,344 300,334 300,300 Z', r),
    oreilles: path('M170,84 C160,62 166,46 178,40 C182,50 186,56 192,60 C192,46 198,34 208,30 C212,44 216,52 222,58 C226,50 232,46 240,46 C244,60 240,74 230,84 Z', b) + ligne('M192,60 q2,10 0,18 M222,58 q-2,10 -6,18', 3.5, '#D5DAE6') + deux(oreille),
    masque: tache('M80,56 H178 C188,100 182,150 162,192 C142,232 110,240 80,240 Z', r) + tache('M226,56 H330 V146 C300,138 260,124 240,102 C230,88 226,72 226,56 Z', nr),
    museau: ovale(200, 180, 9, 6.5, '#F27CA8') + ligne('M200,186 v6', 4) + bouche(200, 192, 'chat', .9),
    objet: path(bosses(200, 252, 54, 44, 12, .6, .26), vert) + ligne('M200,214 V292', 6, vc) + ligne('M200,236 l-26,-12 M200,236 l26,-12 M200,258 l-32,-10 M200,258 l32,-10 M200,278 l-24,-6 M200,278 l24,-6', 4, vc)
      + circ(150, 256, 12.5, rose, 6) + circ(250, 256, 12.5, rose, 6) }); });
const aileP = (c, motif) => forme(AILE, c, motif || '');
const aileLevee = (c, motif, angle) => tourne(aileP(c, motif), angle, 116, 220);
ami('perruche', () => { const v = '#5FC24A', j = '#FFE24A', bl = '#3FA7D8';
  const ecailles = ligne('M82,242 q10,10 20,0 q10,10 20,0 M78,264 q10,10 20,0 q10,10 20,0 M84,286 q10,10 20,0 q8,8 16,0', 4, '#2E5E2A');
  const doigts = x => [0, 1, 2].map(i => rect(x - 17 + i * 12, 333, 10, 25, 5, '#F2A9A0', 4)).join('');
  return place(piaf({ c: v, ventre: '#92DE6C', pattes: '',
    fond: path('M178,330 L166,400 L184,414 Z', '#4FC26A', 6) + path('M222,330 L234,400 L216,414 Z', '#4FC26A', 6) + path('M186,326 L190,430 L200,446 L210,430 L214,326 Z', bl) + ligne('M200,340 V432', 3.5, '#2F7FB0'),
    dedans: tache('M90,80 H310 V202 C292,222 262,232 236,228 C222,240 178,240 164,228 C138,232 108,222 90,202 Z', j)
      + [[154, 226], [172, 234], [228, 234], [246, 226]].map(([x, y]) => rond(x, y, 5.5, T)).join(''),
    aileG: aileP('#B5E04E', ecailles), aileD: miroir(aileLevee('#B5E04E', ecailles, 118)),
    becDessin: path('M186,198 C186,186 214,186 214,198 C214,212 206,220 200,226 C194,220 186,212 186,198 Z', '#F0A23C', 6) + ell(200, 191, 13, 7, '#5C8DF0', 4),
    objet: rect(84, 340, 232, 18, 9, '#B5793E', 7) + ligne('M110,349 h40 M230,349 h50', 3, '#8A5A2E') + doigts(172) + doigts(228) }), 0, -34); });
ami('canari', () => { const j = '#FFE23F', o = '#FFAE2E', bec = '#FF8A2E';
  const aile = () => aileLevee(o, ligne('M82,250 q14,8 32,2 M82,274 q14,8 30,2', 4, '#E0861E'), 34);
  return piaf({ c: j, ventre: '#FFF6C4', bec, yeux: 'joie',
    dedans: ligne('M172,288 q8,8 16,0 M212,288 q8,8 16,0 M192,308 q8,8 16,0', 4, '#F2D77E'),
    aileG: aile(), aileD: miroir(aile()),
    tete: path('M184,100 C170,76 188,60 200,78 C204,56 228,62 218,84 C234,78 240,96 222,102 Q200,92 184,100 Z', o),
    becDessin: ell(200, 211, 15, 14, '#8F2437', 5) + ovale(200, 217, 7, 4.5, '#F77E93') + path('M178,206 L200,188 L222,206 Q200,198 178,206 Z', bec, 5) + path('M183,217 Q200,240 217,217 Q200,226 183,217 Z', bec, 5),
    objet: OB.notes(286, 92) }); });
ami('pigeon', () => { const gr = '#9DAFC8', gf = '#4A5670', pain = '#E8B25C';
  const miette = (x, y, k = 1) => place(path('M-9,-2 l7,-6 l10,2 l5,8 l-8,7 l-10,-2 Z', pain, 4), x, y, k);
  return piaf({ c: gr, ventre: '#CBD5E4', patte: '#F2879B', aile: '#BAC7DA', aileMotif: ligne('M70,250 L132,238 M72,278 L130,268', 10, gf),
    dedans: tache('M90,206 Q200,256 310,206 V236 Q200,286 90,236 Z', '#3FB08F') + tache('M90,232 Q200,282 310,232 V254 Q200,304 90,254 Z', '#9B6FD0')
      + ligne('M140,232 q10,8 22,10 M240,244 q12,-2 22,-10', 4, '#9FE8CC') + ligne('M170,268 q14,6 28,6', 4, '#CDB0F2'),
    tete: rond(166, 182, 15, '#F08A2E') + rond(234, 182, 15, '#F08A2E'),
    becDessin: path('M186,200 h28 l-14,21 Z', '#5A6478', 6) + ell(200, 198, 13, 7.5, '#FDFBF7', 4) + miette(201, 226, 1.1),
    objet: miette(108, 358) + miette(88, 372, .8) + miette(128, 374, .7) }); });

ami('colombe', () => { const b = '#FDFBF7', gris = '#D5DAE6', rameau = '#6B8F3A';
  const aile = () => forme('M150,200 L124,136 C108,104 88,70 62,46 Q26,70 48,104 Q22,126 50,152 Q30,176 62,196 Q50,220 86,232 Q98,246 116,250 Z', b,
    ligne('M48,104 Q84,120 116,160 M50,152 Q84,160 116,196 M62,196 Q88,200 112,224', 4, gris));
  const feuille = (x, y, a, c = '#7DB84A') => tourne(path(`M${x},${y} q10,-13 28,-7 q-8,15 -28,7 Z`, c, 4), a, x, y);
  return piaf({ c: b, ventre: '#EEF2F8', patte: '#F5937A', aileG: '', aileD: '',
    fond: aile() + miroir(aile()),
    dedans: ligne('M168,290 q8,8 16,0 M216,290 q8,8 16,0 M192,308 q8,8 16,0 M150,270 q8,8 16,0 M234,270 q8,8 16,0', 4, gris),
    becDessin: path('M184,198 h32 l-16,22 Z', '#F5937A', 6)
      + feuille(176, 212, 170) + feuille(218, 214, -48) + feuille(232, 226, 62, '#5FA03A') + feuille(244, 228, -40, '#5FA03A') + feuille(256, 238, 58) + feuille(266, 246, 12)
      + ligne('M178,212 Q230,214 268,246', 10, T) + ligne('M178,212 Q230,214 268,246', 4, rameau) + circ(240, 244, 6.5, '#5A4A7A', 4) }); });
ami('chien-guide', () => { const c = '#EDBE62', f = '#D69C3C', b = '#FBE9BE', bleu = '#2F6FD0';
  const oreille = () => path('M130,76 C94,68 68,104 74,154 C78,182 102,188 114,170 C124,146 128,118 148,92 Z', f);
  const dp = 'M262,262 L338,112 C344,94 378,108 368,126 L294,274';
  return bete2({ c, c2: b, ty: 138, trx: 100, try: 86, dy: 2,
    fond: path(dp, 'none', 21) + path(dp, 'none', 10, { stroke: '#FDFBF7' }) + ligne('M340,110 C346,96 376,108 368,124', 13, '#33405A'),
    queue: path('M140,330 C100,328 70,344 58,372 C92,380 128,368 150,350 Z', c),
    surCorps: tuyau('M112,272 Q200,298 288,272', 20, bleu) + tuyau('M150,214 L200,276 L250,214', 14, bleu)
      + ligne('M120,271 Q200,296 280,271', 2.5, '#A9CCF7', { 'stroke-dasharray': '6 7' })
      + rect(184, 266, 32, 26, 6, '#FDFBF7', 5) + pave(190, 275, 20, 8, 2, '#FFD23F'),
    masque: ovale(200, 186, 46, 32, '#FFF3D6'),
    museau: nez(172, T, 'sourire') + ligne('M146,116 q14,-8 26,-2 M254,116 q-14,-8 -26,-2', 4.5, f),
    surTete: oreille() + miroir(oreille()) }); });
ami('teckel', () => { const c = '#B8622E', f = '#8A4520', t = '#E8A860';
  const pat = (x, col, a) => tourne(rect(x - 14, 280, 28, 58, 12, col) + ell(x + 5, 342, 23, 12.5, col === c ? t : fonce(t, .82)), a, x, 290);
  const dq = 'M64,238 C40,214 30,172 40,122';
  const dTete = 'M236,166 C236,122 270,92 310,94 C344,96 362,116 368,140 C388,142 404,156 404,176 C404,198 382,212 352,212 C330,226 296,230 274,222 C250,212 236,192 236,166 Z';
  return tuyau(dq, 7, c) + ligne('M18,134 q-6,14 2,28 M60,110 q10,10 8,26', 4.5)
    + pat(128, f, -14) + pat(236, f, 16)
    + forme('M54,254 C54,218 80,204 112,204 L262,204 C298,204 314,224 314,256 C314,290 296,306 262,306 L108,306 C74,306 54,290 54,254 Z', c,
      tache('M40,246 C60,212 84,200 112,200 L270,200 C300,200 316,214 322,240 C286,222 250,220 200,220 C140,220 90,224 40,246 Z', fonce(c, .9)) + ovale(302, 302, 34, 40, t) + ovale(190, 324, 120, 26, t))
    + pat(92, c, 14) + pat(272, c, -16)
    + path('M246,222 Q284,250 316,226 L318,240 Q284,266 244,236 Z', '#E0483E', 6) + circ(290, 258, 8, '#FFD23F', 4)
    + forme(dTete, c, ovale(380, 202, 54, 22, t))
    + ovale(396, 164, 11.5, 9.5, T) + rond(399, 161, 3, '#fff', { opacity: .6 }) + ligne('M354,202 q18,8 36,-2', 5)
    + path('M367,207 q0,17 11,17 q10,-2 8,-19 Z', '#F77E93', 4)
    + oeil(326, 146, 11) + rond(338, 122, 7, t) + joue(304, 180)
    + path('M266,106 C236,110 220,160 226,216 C230,250 258,256 270,232 C278,200 288,156 298,120 Z', f); });

module.exports = L;

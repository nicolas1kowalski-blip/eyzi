// LOT 01 — LES AMIS DES FÊTES, ET LES CRÉATURES DES LÉGENDES
// Cupidon, le farfadet, saint Nicolas, la petite souris, le poussin de Pâques, l'artificière, le chat noir, le loup-garou,
// le troll, le gnome, Pégase, le phénix, Robin des Bois, le mousquetaire, le Viking.
const A = require('../atelier.js');
const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, bras, perso,
  CH, OB, lunettes, moustache, barbe, cape, masque, CORPS_BETE, bete, pm, nez, tuyau, oeil, joue, OEUF, oiseau, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (un manche, une tige, une flèche)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// un trèfle à quatre feuilles (quatre petits cœurs autour d'un point)
const trefle4 = (x, y, s, c = '#4DB86B') => [45, 135, 225, 315].map(a => tourne(coeur(x, n(y - s * .9), s, c, 4.5) + ligne(`M${x},${n(y - s * .25)} V${n(y - s * 1.0)}`, 2.5, fonce(c, .72)), a, x, y)).join('') + rond(x, y, s * .22, fonce(c, .72));

// ───────────────────────── CUPIDON ─────────────────────────
// la flèche de Cupidon, pointe en haut : un cœur au bout, deux plumes roses à l'autre bout
const flecheCoeur = (x, y, a, l = 96, s = 19) => place(baton(`M0,${l} V0`, 5, '#C98B4A') + path(`M0,${l - 42} l-15,12 v20 l15,-12 Z`, '#FDFBF7', 4) + path(`M0,${l - 42} l15,12 v20 l-15,-12 Z`, '#FDFBF7', 4) + ligne(`M-8,${l - 28} v12 M8,${l - 28} v12`, 3, '#F27CA8')
  + coeur(0, -s * .6, s, '#F0483E', 6) + ligne(`M${n(-s * .5)},${n(-s * .9)} q${n(s * .1)},${n(-s * .3)} ${n(s * .32)},${n(-s * .2)}`, 4, '#fff', { opacity: .75 }), x, y, 1, a);
ami('cupidon', () => { const p = PEAUX[1], TUNIQUE = 'M160,226 Q200,210 240,226 L258,312 Q200,328 142,312 Z';
  const aile = () => path('M158,214 C150,172 104,130 44,124 C38,144 48,162 66,170 C58,184 70,198 88,200 C86,212 102,222 120,218 C134,222 150,220 158,214 Z', '#FDFBF7')
    + ligne('M70,146 q32,8 62,40 M90,178 q24,4 44,24 M114,204 q16,2 28,8', 4, '#C9D9EC');
  return perso({ peau: 1, cheveux: 'boucles', couleur: 'blond', manche: 'peau', jambes: 'peau', chaussures: p,
    fond: deux(aile),
    tenue: { corps: path(TUNIQUE, '#FDFBF7') + decoupe(TUNIQUE, ligne('M250,214 L138,318', 26, T) + ligne('M250,214 L138,318', 17, '#F27CA8') + ligne('M204,232 q-10,20 -6,44 M232,250 q6,26 2,58', 3, '#E3DDD2'))
      + path(TUNIQUE) + path('M160,292 q-20,6 -26,26 q14,2 22,-8 q2,12 12,16 q4,-16 -8,-34 Z', '#F27CA8', 6) + circ(160, 292, 7, '#F9B7CE', 4) },
    pieds: deux(() => path('M163,341 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z', p) + ligne('M160,348 q10,-8 20,0', 4, '#F2B53C')),
    mainG: [100, 286, true, -.2], mainD: [283, 291, true, .2], visage: { bouche: 'grand', jx: 14, jy: 10 },
    objet: tourne(baton('M122,226 C94,232 82,258 100,286 C82,314 94,340 122,346', 7, '#F2B53C') + ligne('M122,226 V346', 3.5) + rond(122, 226, 4, T) + rond(122, 346, 4, T), -8, 100, 286) + circ(100, 286, 11, p, 6)
      + flecheCoeur(294, 248, 14, 106) + circ(283, 291, 11, p, 6)
      + tourne(coeur(72, 92, 11, '#F27CA8', 5), -14, 72, 92) + tourne(coeur(330, 100, 9, '#F0483E', 5), 14, 330, 100) }); });

// ───────────────────────── LE FARFADET ─────────────────────────
ami('farfadet', () => { const p = PEAUX[0], vert = '#35A455', roux = '#E0752A';
  return perso({ peau: 0, cheveux: 'cotes', couleur: 'roux', manche: vert, chaussures: '#33272B', sansOreilles: true,
    oreilles: path('M128,146 l-22,-16 l8,34 Z', p) + path('M272,146 l22,-16 l-8,34 Z', p),
    chapeau: CH.hautdeforme(vert, '#2A1B1E') + rect(184, 78, 32, 30, 5, '#FFD23F', 5) + pave(193, 87, 14, 12, 2, '#2A1B1E') + ligne('M160,40 Q164,60 162,76', 6, '#fff', { opacity: .45 }),
    tenue: TENUES.haut(vert, { ceinture: '#33272B', motif: path('M160,226 Q176,218 190,224 L186,280 L154,280 Z', fonce(vert, .8), 5) + path('M240,226 Q224,218 210,224 L214,280 L246,280 Z', fonce(vert, .8), 5) + rond(200, 252, 4.5, '#FFD23F') + rond(200, 268, 4.5, '#FFD23F') }),
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 318, 24, 34, 6, '#FDFBF7') + ligne(`M${200 + (s < 0 ? -30 : 10)},330 h20 M${200 + (s < 0 ? -30 : 10)},340 h20`, 4, vert) + rect(200 + (s < 0 ? -34 : 6), 296, 28, 28, 6, fonce(vert, .72))).join(''),
    pieds: deux(() => path('M163,341 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z', '#33272B') + rect(166, 343, 14, 12, 2, '#FFD23F', 3.5)),
    mainG: [150, 280, true, -1.1], mainD: [298, 236, false, .4], visage: { yeux: 'clin', bouche: 'petit', db: 60 },
    surVisage: path('M126,154 C120,214 156,246 200,252 C244,246 280,214 274,154 C266,176 248,186 230,184 Q214,172 200,180 Q186,172 170,184 C152,186 134,176 126,154 Z', roux)
      + ligne('M146,206 q8,10 18,6 M236,212 q10,4 18,-6 M188,232 q12,8 24,0', 4, fonce(roux, .78)) + bouche(200, 188, 'grand', .95)
      + [[150, 166], [158, 174], [242, 174], [250, 166]].map(([x, y]) => rond(x, y, 2.2, '#C97B4A')).join(''),
    objet: baton('M300,232 Q306,212 306,196', 4, '#3FA65A', 3.5) + trefle4(308, 176, 19) + eclat(344, 138, 9, '#FFD23F') + eclat(350, 214, 6, '#FFD23F') }); });

// ───────────────────────── SAINT NICOLAS ─────────────────────────
ami('saint-nicolas', () => { const rouge = '#D9342B', MANTEAU = 'M156,226 Q200,208 244,226 L274,338 Q200,356 126,338 Z', MITRE = 'M130,114 C120,74 158,24 200,-4 C242,24 280,74 270,114 Q200,96 130,114 Z';
  const bonhomme = (x, y, a = 0, k = 1) => place(path('M0,-8 C-10,-8 -14,-2 -22,-6 C-30,-8 -34,2 -28,8 C-22,12 -14,8 -12,12 C-10,20 -16,26 -18,34 C-18,44 -8,46 -4,38 L0,30 L4,38 C8,46 18,44 18,34 C16,26 10,20 12,12 C14,8 22,12 28,8 C34,2 30,-8 22,-6 C14,-2 10,-8 0,-8 Z', '#C8793A', 5)
    + circ(0, -22, 16, '#C8793A', 5) + rond(-6, -24, 2.6, T) + rond(6, -24, 2.6, T) + ligne('M-7,-17 q7,6 14,0', 3, '#fff') + rond(0, 4, 3, '#fff') + rond(0, 16, 3, '#E0483E') + ligne('M-27,-1 q3,4 1,8 M27,-1 q-3,4 -1,8', 3, '#fff'), x, y, k, a);
  return perso({ peau: 2, cheveux: 'cotes', couleur: 'blanc', manche: rouge, gants: '#FDFBF7', chaussures: '#33272B',
    chapeau: forme(MITRE, rouge, pave(189, -12, 22, 134, 0, '#FFD23F') + ligne('M189,-12 V124 M211,-12 V124', 3.5) + ligne('M126,106 Q200,86 274,106', 20, T) + ligne('M126,106 Q200,86 274,106', 12, '#FFD23F'))
      + circ(200, 48, 7, '#fff', 3.5) + ligne('M150,60 Q156,44 168,32', 6, '#fff', { opacity: .4 }),
    tenue: { robe: true, corps: path(MANTEAU, rouge) + path('M187,216 h26 v132 h-26 Z', '#FDFBF7', 6) + path('M126,324 Q200,342 274,324 L277,342 Q200,362 123,342 Z', '#FDFBF7', 6) },
    bas: '',
    mainG: [120, 270, true, -.2], mainD: [288, 254, true, .2], visage: { bouche: 'petit', db: 60 },
    surVisage: path('M126,156 C116,226 150,270 174,288 C188,300 200,302 200,302 C200,302 212,300 226,288 C250,270 284,226 274,156 C268,176 252,188 236,188 Q218,176 200,184 Q182,176 164,188 C148,188 132,176 126,156 Z', '#FDFBF7')
      + ligne('M150,226 q8,12 20,8 M232,232 q12,4 20,-8 M184,262 q16,10 32,0 M192,284 q8,5 16,0', 4, '#D5DAE6')
      + path('M200,184 Q180,170 158,184 Q170,202 200,192 Q230,202 242,184 Q220,170 200,184 Z', '#FDFBF7', 6) + path('M190,198 q10,10 20,0 Z', '#8F2437', 4)
      + ligne('M156,140 q12,-8 26,-2 M218,138 q14,-6 26,2', 7, '#FDFBF7'),
    objet: baton('M290,372 V98 C290,58 338,56 340,92 C342,118 312,122 308,102', 7, '#FFD23F') + circ(290, 132, 10, '#F2B53C', 5) + circ(288, 256, 11, '#FDFBF7', 6)
      + bonhomme(102, 250, -10, 1.15) + circ(122, 272, 11, '#FDFBF7', 6) }); });

// ───────────────────────── LA PETITE SOURIS ─────────────────────────
const dent = (x, y, k = 1, a = 0) => place(path('M-32,-13 q0,-22 16,-22 q10,0 16,6 q6,-6 16,-6 q16,0 16,22 q0,16 -8,26 q-4,22 -12,22 q-6,0 -6,-16 q0,-8 -6,-8 q-6,0 -6,8 q0,16 -6,16 q-8,0 -12,-22 q-8,-10 -8,-26 Z', '#FFFFFF', 6)
  + ligne('M-22,-14 q0,-12 9,-13', 5, '#CFE6F5'), x, y, k, a);
ami('petite-souris', () => { const c = '#A7ADBC', c2 = '#F4F5F9', rose = '#F6B5C4';
  const patte = (ex, ey, mx, my) => ligne(`M${ex},${ey} L${mx},${my}`, 36, T) + ligne(`M${ex},${ey} L${mx},${my}`, 22, c) + circ(mx, my, 14, rose, 6);
  return bete({ c, c2, sansBras: true, pied: rose,
    fond: baton('M246,292 L366,120', 7, '#A9713C'),
    queue: tuyau('M140,338 C84,346 46,322 60,288 C70,266 54,250 40,256', 9, rose),
    oreilles: deux(() => circ(110, 70, 47, c) + rond(110, 72, 30, rose)),
    masque: pm(170, c2, 40, 30) + ligne('M150,74 Q170,58 196,58', 7, '#C5CAD6', { opacity: .8 }),
    museau: ovale(200, 164, 11, 8, '#F27CA8') + rond(204, 161, 3, '#fff', { opacity: .7 }) + ligne('M200,172 v6', 4) + bouche(200, 178, 'chat', .9) + path('M194,186 h12 v9 h-12 Z', '#fff', 3)
      + ligne('M152,172 l-36,-8 M152,182 l-36,6 M248,172 l36,-8 M248,182 l36,6', 3) + ligne('M190,60 q-4,-14 -12,-18 M202,58 q0,-14 6,-20', 4),
    objet: path('M346,146 l-22,-12 l6,24 Z', '#E0483E', 5) + path('M350,142 l22,-6 l-10,22 Z', '#E0483E', 5)
      + forme('M350,146 C374,150 388,170 382,190 C376,206 354,210 338,204 C320,196 316,172 328,158 C334,150 342,146 350,146 Z', '#E0483E', [[336, 168], [356, 160], [372, 178], [350, 184], [332, 190], [366, 198]].map(([x, y]) => rond(x, y, 4.5, '#fff')).join('')) + circ(349, 146, 7, '#C62F3C', 4)
      + patte(150, 262, 110, 270) + patte(250, 262, 292, 274)
      + dent(96, 226, .9, -8) + eclat(60, 190, 10) + eclat(132, 188, 6)
      + circ(302, 248, 25, '#FFE066', 6) + circ(302, 248, 16, 'none', 3, { stroke: '#E0A52E' }) + etoile(302, 248, 8, '#F2B53C', 0) + ligne('M286,238 q4,-10 14,-13', 4, '#fff', { opacity: .8 })
      + circ(110, 270, 14, rose, 6) + circ(292, 274, 14, rose, 6) }); });

// ───────────────────────── LE POUSSIN DE PÂQUES ─────────────────────────
ami('poussin-de-paques', () => { const j = '#FFD84D', bec = '#FF9F2E', bleu = '#BDE7F7';
  const COQ = 'M84,270 L107,246 L130,272 L153,246 L176,272 L200,246 L224,272 L247,246 L270,272 L293,246 L316,270 C320,334 272,376 200,376 C128,376 80,334 84,270 Z';
  const CALOTTE = 'M146,96 L162,80 L178,98 L194,80 L212,98 L230,80 L246,96 C246,56 222,36 196,36 C170,36 146,56 146,96 Z';
  return deux(() => path('M116,206 C76,196 54,160 62,130 C92,134 118,158 128,188 Z', '#F7C52E') + ligne('M76,150 q18,8 30,26', 4, '#E0A52E'))
    + circ(200, 166, 96, j) + ligne('M128,130 Q140,100 168,86', 8, '#fff', { opacity: .55 })
    + yeux(200, 160, 34, 11) + joues(200, 186, 58, 13, 8) + path('M182,176 h36 l-18,22 Z', bec, 6)
    + path('M200,236 l-24,-13 v26 Z', '#F27CA8', 5) + path('M200,236 l24,-13 v26 Z', '#F27CA8', 5) + circ(200, 236, 8, '#F27CA8', 4)
    + forme(COQ, bleu, ligne('M70,304 Q200,326 330,304', 18, '#F9B7CE') + ligne('M70,340 q16,-12 32,0 t32,0 t32,0 t32,0 t32,0 t32,0 t32,0 t32,0', 6, '#FFE98A')
      + [[112, 284], [156, 290], [200, 292], [244, 290], [288, 284]].map(([x, y]) => rond(x, y, 6, '#fff')).join('') + [[134, 356], [178, 362], [222, 362], [266, 356]].map(([x, y]) => rond(x, y, 6, '#B8E6C4')).join(''))
    + ligne('M100,300 Q98,280 106,268', 6, '#fff', { opacity: .7 })
    + tourne(forme(CALOTTE, bleu, ligne('M140,66 Q196,50 252,66', 12, '#F9B7CE') + rond(176, 50, 4.5, '#fff') + rond(214, 48, 4.5, '#fff')), -14, 196, 80); });

// ───────────────────────── L'ARTIFICIÈRE ─────────────────────────
const gerbe = (cx, cy, r, c, nb = 8, a0 = 0) => Array.from({ length: nb }, (_, i) => { const a = a0 + i * 2 * Math.PI / nb, x1 = cx + r * .4 * Math.cos(a), y1 = cy + r * .4 * Math.sin(a), x2 = cx + r * Math.cos(a), y2 = cy + r * Math.sin(a);
  return baton(`M${n(x1)},${n(y1)} L${n(x2)},${n(y2)}`, 5, c, 3); }).join('') + eclat(cx, cy, r * .26, '#fff', 3);
ami('artificiere', () => { const p = PEAUX[4], nuit = '#2F3E73', casque = '#F08A2E';
  const fusee = (x, y, a) => place(baton('M0,66 V0', 4, '#C98B4A', 4) + ligne('M9,2 q12,8 4,20', 3.5) + eclat(13, 26, 7, '#FFD23F', 3)
    + forme('M-16,-58 h32 v60 q-16,8 -32,0 Z', '#FDFBF7', [0, 1, 2, 3].map(i => ligne(`M-24,${-60 + i * 22} l48,16`, 9, '#E0483E')).join('')) + path('M-20,-56 L0,-96 L20,-56 Q0,-64 -20,-56 Z', '#FFD23F', 6), x, y, 1, a);
  return perso({ peau: 4, cheveux: 'cotes', couleur: 'noir', manche: nuit, gants: '#F2B25C', jambes: nuit, chaussures: '#33272B', bottes: true,
    derriere: circ(114, 160, 27, CHEVEUX.noir) + circ(286, 160, 27, CHEVEUX.noir) + ligne('M98,152 q4,-12 16,-14 M106,170 q-6,-6 -6,-12 M278,146 q10,-6 20,2 M296,162 q2,8 -4,14', 4, '#6E5C64'),
    chapeau: CH.chantier(casque) + ligne('M122,104 Q200,88 278,104', 12, T) + ligne('M122,104 Q200,88 278,104', 6, '#4A4A5A')
      + rect(150, 80, 44, 30, 12, '#9AD8FF', 6) + rect(206, 80, 44, 30, 12, '#9AD8FF', 6) + ligne('M194,95 h12', 6) + ligne('M160,90 q8,-5 18,-4 M216,90 q8,-5 18,-4', 4, '#fff', { opacity: .85 }),
    tenue: TENUES.combi(nuit, { ceinture: '#F08A2E', motif: pave(156, 246, 34, 9, 0, '#D5DAE6') + pave(210, 246, 34, 9, 0, '#D5DAE6') + rect(210, 256, 24, 18, 3, nuit, 4) + path('M186,220 L200,238 L214,220', '#D5DAE6', 5) }),
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 296, 24, 56, 8, nuit) + pave(200 + (s < 0 ? -28 : 12), 316, 16, 7, 0, '#D5DAE6')).join(''),
    mainG: [116, 238, false, -.4], mainD: [284, 244, true, .3], visage: { bouche: 'grand' },
    objet: echelle(fusee(288, 240, 14), 1.12, 286, 246) + circ(284, 246, 11, '#F2B25C', 6)
      + gerbe(74, 88, 44, '#F27CA8', 8, .2) + gerbe(326, 62, 38, '#5CC8F0', 8, .4) + gerbe(52, 176, 24, '#7BD957', 6, .3) }); });

// ───────────────────────── LE CHAT NOIR ─────────────────────────
ami('chat-noir', () => { const c = '#35334E', bleu = '#5A6AA8', rose = '#F9B7CE';
  return bete({ c, sansVentre: true, sansBras: true,
    queue: tuyau('M254,340 C318,348 340,306 320,276 C304,252 312,222 338,220 C362,220 370,246 354,256', 20, c) + ligne('M312,326 C330,310 328,290 318,276', 6, bleu, { opacity: .9 }),
    surCorps: ligne('M146,262 Q138,296 150,330', 8, bleu, { opacity: .9 }),
    oreilles: deux(() => path('M120,108 L106,24 L180,64 Z', c) + tache('M127,90 L120,48 L158,70 Z', rose)),
    masque: ligne('M122,112 Q136,78 172,64', 9, bleu, { opacity: .9 }) + ligne('M224,58 q10,2 18,6', 7, bleu, { opacity: .7 }),
    sousVisage: ovale(160, 142, 21, 20, '#FFD84D') + ovale(240, 142, 21, 20, '#FFD84D'),
    museau: path('M191,160 h18 l-9,10 Z', '#F27CA8', 3) + ligne('M190,178 q5,7 10,0 q5,7 10,0', 5, '#EFEDF8') + ligne('M200,170 v8', 4, '#EFEDF8')
      + ligne('M150,170 l-34,-8 M150,180 l-34,5 M250,170 l34,-8 M250,180 l34,5', 3, '#fff'),
    objet: path('M258,254 C282,268 284,304 268,316 C254,318 247,300 249,276 Z', c)
      + ligne('M148,266 L108,226', 38, T) + ligne('M148,266 L108,226', 24, c) + circ(104, 220, 19, c, 6) + ovale(104, 223, 7, 6, rose) + rond(93, 212, 3.4, rose) + rond(104, 208, 3.4, rose) + rond(115, 212, 3.4, rose)
      + path('M200,230 l-24,-13 v26 Z', '#F08A2E', 5) + path('M200,230 l24,-13 v26 Z', '#F08A2E', 5) + circ(200, 230, 8, '#F2A13E', 4)
      + etoile(62, 150, 9, '#FFD84D', 3.5) + etoile(84, 110, 6, '#FFD84D', 3) }); });

// ───────────────────────── LE LOUP-GAROU ─────────────────────────
ami('loup-garou', () => { const f = '#A38D7A', f2 = '#EADBC8', fd = '#7E6A5A', rouge = '#D9483E', CHEMISE = 'M160,226 Q200,210 240,226 L248,300 L236,290 L224,304 L212,292 L200,306 L188,292 L176,304 L164,290 L152,300 Z';
  return perso({ peauC: f, cheveux: 'rien', manche: f, gants: f, sansOreilles: true, sansVisage: true,
    derriere: path('M232,296 C292,322 338,294 330,236 C312,256 290,262 262,262 Z', f) + tache('M326,244 C330,262 326,280 314,292 C306,280 306,262 316,250 Z', f2),
    oreilles: deux(() => path('M134,112 L118,34 L184,76 Z', f) + tache('M140,96 L132,56 L164,78 Z', '#F9B7CE'))
      + deux(() => path('M134,150 L108,158 L126,170 L110,186 L138,194 Z', f)),
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 296, 24, 56, 8, f) + path(`M${200 + (s < 0 ? -33 : 7)},294 h26 v30 l-6,-7 l-7,8 l-7,-8 l-6,7 Z`, '#4F74B8', 6)).join(''),
    pieds: deux(() => path('M160,338 h34 q8,0 8,10 v6 q0,10 -10,10 h-36 q-16,0 -16,-12 q0,-14 20,-14 Z', f) + ligne('M150,353 v9 M162,355 v8', 3.5)),
    tenue: { corps: path(CHEMISE, rouge) + decoupe(CHEMISE, [172, 228].map(x => ligne(`M${x},200 V320`, 9, '#A8302A')).join('') + [246, 274].map(y => ligne(`M140,${y} H260`, 9, '#A8302A')).join('') + [186, 242].map(x => ligne(`M${x},200 V320`, 2.5, '#FFD98A')).join('') + [260, 288].map(y => ligne(`M140,${y} H260`, 2.5, '#FFD98A')).join(''))
      + path(CHEMISE) + path('M180,218 L200,244 L220,218 Z', f2, 5) + path('M180,218 L200,244 L186,250 L170,226 Z', rouge, 5) + path('M220,218 L200,244 L214,250 L230,226 Z', rouge, 5) + rond(200, 262, 4, '#FDFBF7') + rond(200, 282, 4, '#FDFBF7') },
    surCorps: path('M160,224 L134,244 L142,252 L134,260 L146,264 L144,274 L160,264 L168,246 Z', rouge, 6) + path('M240,224 L262,208 L270,216 L280,210 L282,224 L268,238 L252,246 Z', rouge, 6),
    mainG: [124, 284, false, -.25], mainD: [304, 206, false, .35],
    surVisage: ovale(200, 186, 46, 30, f2) + yeux(200, 152, 30, 9.5) + joues(200, 174, 52)
      + ovale(200, 168, 13, 9.5, T) + rond(204, 165, 3.2, '#fff', { opacity: .6 }) + ligne('M200,178 v6', 4) + ligne('M178,186 Q200,206 222,186', 5.5)
      + path('M184,191 l3,11 l7,-7 Z', '#fff', 3) + path('M216,191 l-3,11 l-7,-7 Z', '#fff', 3)
      + ligne('M158,134 q12,-8 24,-3 M218,131 q12,-5 24,3', 6, fd),
    chapeau: path('M170,90 L180,58 L194,80 L206,52 L218,80 L232,60 L234,92 Q200,80 170,90 Z', fd),
    objet: circ(330, 78, 34, '#FFF1B0', 6) + rond(318, 66, 8, '#F2DC84') + rond(342, 88, 6, '#F2DC84') + rond(338, 62, 4, '#F2DC84') + rond(322, 94, 3.5, '#F2DC84') }); });

// ───────────────────────── LE TROLL ─────────────────────────
ami('troll', () => { const p = '#A5B592', pf = '#8A9C78', mousse = '#6E8B3D', peau = '#B5793E', TUN = 'M160,226 Q200,210 240,226 L254,306 L240,298 L226,312 L212,300 L200,314 L188,300 L174,312 L160,298 L146,306 Z';
  return perso({ peauC: p, cheveux: 'rien', manche: p, jambes: p, chaussures: p, sansOreilles: true, sansVisage: true,
    derriere: tuyau('M168,304 C122,322 92,298 96,264 C98,246 88,234 72,234', 7, p) + path('M80,234 C68,216 46,212 22,220 L38,228 L18,236 L38,242 L26,252 C48,256 68,250 80,234 Z', mousse) + ligne('M66,230 q-12,-4 -22,-2 M66,240 q-12,2 -20,6', 3.5, fonce(mousse, .75)),
    oreilles: deux(() => path('M132,146 C100,116 66,118 46,136 C68,146 84,168 96,190 C112,190 126,180 134,170 Z', p) + tache('M118,156 C100,140 82,138 70,142 C84,152 94,164 102,176 C110,174 116,168 120,164 Z', pf)),
    tenue: { corps: path(TUN, peau) + decoupe(TUN, [[176, 250, 9], [226, 268, 11], [190, 290, 7], [236, 240, 6]].map(([x, y, r]) => rond(x, y, r, fonce(peau, .78))).join(''))
      + path(TUN) + ligne('M152,278 Q200,290 248,278', 9, T) + ligne('M152,278 Q200,290 248,278', 4, '#E8C08A') + baton('M206,284 q-2,14 -8,22', 3, '#E8C08A', 3) + baton('M212,284 q6,10 6,20', 3, '#E8C08A', 3) },
    pieds: deux(() => path('M160,338 h34 q8,0 8,10 v6 q0,10 -10,10 h-36 q-16,0 -16,-12 q0,-14 20,-14 Z', p) + ligne('M150,353 v9 M162,355 v8', 3.5)),
    mainG: [128, 284, false, -.25], mainD: [296, 262, true, .3],
    surVisage: yeux(200, 150, 34, 9, 'joie') + joues(200, 178, 54, 12, 8) + ligne('M152,132 q14,-10 28,-4 M220,128 q14,-6 28,4', 7, mousse)
      + ligne('M176,202 Q200,216 224,202', 5.5) + path('M206,206 l3,-12 l8,9 Z', '#fff', 3)
      + circ(200, 176, 24, '#B9C6A6', 6) + rond(192, 167, 6, '#fff', { opacity: .6 }),
    chapeau: path('M120,150 C104,124 100,100 112,84 L94,62 L124,64 L122,36 L150,56 L164,26 L184,52 L206,22 L222,54 L250,30 L254,60 L286,48 L276,78 L306,88 L286,106 C298,124 290,140 282,150 C270,128 252,116 236,114 L226,128 L212,112 L198,128 L184,112 L170,128 L160,114 C140,120 128,132 120,150 Z', mousse)
      + ligne('M140,84 q10,-14 24,-18 M214,62 q12,-4 22,2', 5, clair(mousse, .35)) + path('M252,70 q20,-18 36,-6 q-14,16 -36,6 Z', '#8FBF4D', 4),
    objet: OB.fleur(298, 258, '#F27CA8', 40) + circ(296, 262, 11, p, 6) }); });

// ───────────────────────── LE GNOME ─────────────────────────
ami('gnome', () => { const p = PEAUX[1], bleu = '#3F7FD9', rouge = '#E0483E', blanc = '#FDFBF7';
  const BONNET = 'M100,188 C116,130 146,68 188,24 C198,12 214,10 222,22 C250,72 284,132 300,188 Q200,160 100,188 Z';
  const botte = () => path('M150,342 h40 q8,0 8,10 v10 q0,10 -10,10 h-44 q-18,0 -18,-14 q0,-16 24,-16 Z', '#8A5A2E') + ligne('M140,352 q8,-4 14,0', 4, '#B5793E');
  return rect(304, 316, 30, 58, 10, '#FBEFD9') + ligne('M312,330 v30', 3, '#E3D3B5')
    + forme('M266,318 C262,280 290,262 320,262 C350,262 378,280 374,318 Q320,330 266,318 Z', rouge, [[290, 290, 8], [322, 280, 9], [350, 298, 7], [312, 308, 6], [342, 316, 5], [276, 312, 5]].map(([x, y, r]) => rond(x, y, r, '#fff')).join(''))
    + bras(152, 246, 100, 232, bleu, p, -.3) + bras(248, 246, 296, 276, bleu, p, .3)
    + deux(botte)
    + path('M142,236 Q200,214 258,236 L284,338 Q200,358 116,338 Z', bleu) + ligne('M122,304 Q200,322 278,304', 12, T) + ligne('M122,304 Q200,322 278,304', 6, '#8A5A2E')
    + circ(122, 196, 13, p) + circ(278, 196, 13, p) + ell(200, 190, 78, 42, p)
    + path('M126,196 C114,252 138,312 170,336 C184,348 200,350 200,350 C200,350 216,348 230,336 C262,312 286,252 274,196 C262,214 240,218 224,212 Q212,204 200,210 Q188,204 176,212 C160,218 138,214 126,196 Z', blanc)
    + ligne('M146,250 q8,14 22,10 M236,258 q12,2 20,-10 M176,296 q24,14 48,0 M190,326 q10,6 20,0', 4, '#D5DAE6')
    + path('M190,226 q10,12 20,0 Z', '#8F2437', 4)
    + path('M200,212 Q178,198 150,212 Q168,232 200,220 Q232,232 250,212 Q222,198 200,212 Z', blanc, 6)
    + ovale(150, 200, 13, 8, '#F48FA0', { opacity: .9 }) + ovale(250, 200, 13, 8, '#F48FA0', { opacity: .9 })
    + path(BONNET, rouge) + ligne('M150,128 Q166,88 190,58', 7, '#fff', { opacity: .4 }) + ligne('M192,46 q14,8 30,2', 4, fonce(rouge, .78))
    + circ(200, 196, 23, '#F4AE92', 6) + rond(192, 188, 6, '#fff', { opacity: .65 })
    + circ(296, 276, 11, p, 6); });

// ───────────────────────── PÉGASE ─────────────────────────
ami('pegase', () => { const c = '#FDFBF7', bleu = '#7CC8F2', bf = '#4FA8DE';
  const aile = () => path('M152,264 C126,206 76,134 14,104 C6,134 18,162 38,176 C30,198 44,222 66,230 C60,250 78,270 100,268 C104,284 126,290 140,282 C148,276 152,270 152,264 Z', c)
    + ligne('M40,136 q54,26 98,104 M70,196 q40,16 72,62 M104,244 q20,4 38,24', 4, '#C9D9EC');
  return bete({ c, c2: '#E8F1FA', trx: 88, try: 90, ty: 134, pied: '#FFD23F',
    fond: deux(aile),
    queue: path('M260,300 C322,288 344,330 328,374 C306,372 296,352 286,340 C280,330 270,324 262,320 Z', bleu) + ligne('M286,312 q28,10 32,46', 4, bf),
    oreilles: path('M270,84 C314,108 320,172 300,226 C290,204 282,184 268,172 Z', bleu) + ligne('M284,112 q18,30 14,70', 4, bf) + deux(() => path('M140,74 L128,14 L178,52 Z', c) + tache('M144,62 L138,32 L162,52 Z', '#F9B7CE')),
    masque: ovale(200, 200, 66, 44, '#FBDDE3'),
    museau: rond(180, 198, 5, T) + rond(220, 198, 5, T) + bouche(200, 206, 'sourire', 1.2)
      + path('M172,52 C174,26 226,26 228,52 C246,62 240,88 224,96 C216,78 208,72 200,72 C192,72 184,78 176,96 C160,88 154,62 172,52 Z', bleu) + ligne('M186,44 q14,-6 28,0', 4, clair(bleu, .5)),
    objet: etoile(66, 56, 13, '#FFD84D', 4.5) + etoile(338, 50, 11, '#FFD84D', 4.5) + etoile(366, 96, 7, '#FFD84D', 3.5) }); });

// ───────────────────────── LE PHÉNIX ─────────────────────────
ami('phenix', () => { const rouge = '#EE4B35', orange = '#F98A2B', or = '#FFD84D';
  const plume = (a, c, k = 1) => tourne(place(path('M-22,8 C-50,-30 -52,-80 -30,-116 C-34,-146 -22,-176 2,-204 C0,-180 6,-164 16,-150 C20,-160 28,-170 40,-176 C38,-150 46,-130 44,-104 C46,-64 42,-30 24,8 Z', c)
    + tache('M-8,-10 C-26,-50 -24,-86 -10,-112 C-10,-134 -4,-150 4,-166 C6,-146 14,-130 18,-112 C26,-80 22,-40 10,-10 Z', or) + ligne('M0,-8 C-6,-50 -4,-90 4,-130', 3, '#F2A01E'), 200, 310, k), a, 200, 310);
  return oiseau({ c: rouge, ventre: '#FFC94A', aile: orange,
    fond: deux(() => plume(-76, rouge, .84)) + deux(() => plume(-51, orange, .95)) + deux(() => plume(-26, '#FFB52E', 1)),
    dedans: ligne('M152,262 q12,12 24,0 q12,12 24,0 q12,12 24,0 q12,12 24,0 M164,290 q12,12 24,0 q12,12 24,0 q12,12 24,0', 4, '#F2A01E'),
    tete: path('M166,106 C156,74 172,58 176,38 C188,52 194,66 194,82 C196,54 202,30 216,12 C226,38 234,60 228,86 C236,72 246,62 254,50 C260,78 252,98 240,110 Q200,90 166,106 Z', orange)
      + path('M190,98 C188,76 200,62 208,46 C216,66 218,82 212,96 Q200,92 190,98 Z', or, 5),
    objet: eclat(60, 96, 10, or) + eclat(344, 84, 12, or) + eclat(26, 150, 6, '#fff') + eclat(374, 148, 7, '#fff') + eclat(146, 44, 6, '#fff') }); });

// ───────────────────────── ROBIN DES BOIS ─────────────────────────
ami('robin-des-bois', () => { const p = PEAUX[3], vert = '#3FA65A', vf = fonce(vert, .78), TUN = 'M160,226 Q200,210 240,226 L250,304 L238,316 L226,304 L213,318 L200,304 L187,318 L174,304 L162,316 L150,304 Z';
  const fleche = (x, c) => baton(`M${x},184 V154`, 3, '#C98B4A', 3) + path(`M${x},146 l-7,6 v13 l7,-6 l7,6 v-13 Z`, c, 3.5);
  return perso({ peau: 3, cheveux: 'meche', couleur: 'brun', manche: vert, jambes: '#9A6B3E', chaussures: '#6B4A3A', bottes: true,
    derriere: tourne(fleche(257, '#E0483E') + fleche(277, '#FFD23F') + fleche(267, '#FDFBF7') + rect(250, 178, 34, 82, 9, '#A9713C') + ligne('M250,192 h34', 4, '#6B3F22'), 24, 267, 222),
    tenue: { corps: path(TUN, vert) + decoupe(TUN, ligne('M240,222 L158,300', 9, T) + ligne('M240,222 L158,300', 4, '#A9713C')) + pave(153, 278, 94, 12, 0, '#6B3F22') + ligne('M152,278 h96 M151,290 h98', 4) + rect(190, 275, 20, 18, 3, '#FFD23F', 4) + path(TUN)
      + path('M164,222 Q200,238 236,222 L246,244 L232,238 L222,252 L210,240 L200,254 L190,240 L178,252 L168,238 L154,244 Z', vf, 6) },
    chapeau: path('M152,98 C122,72 106,38 112,4 C136,22 158,54 164,92 Z', '#E0483E') + ligne('M156,92 Q128,58 116,16', 3.5, '#A8302A') + ligne('M130,56 l-12,-2 M140,74 l-14,0 M124,38 l-8,-6', 3, '#A8302A')
      + path('M118,122 C110,70 150,40 196,40 C240,40 282,70 336,114 Q290,104 262,112 Q200,94 118,122 Z', vert)
      + path('M110,124 Q200,92 268,108 Q300,104 336,114 Q296,134 262,130 Q200,112 122,140 Q102,140 110,124 Z', vf),
    mainG: [96, 266, true, -.15], mainD: [250, 282, true, 1.1], visage: { bouche: 'grand' },
    objet: baton('M124,176 C84,220 84,312 124,356', 7, '#A9713C') + ligne('M124,176 V356', 3.5) + rond(124, 176, 4, T) + rond(124, 356, 4, T) + circ(96, 266, 11, p, 6) }); });

// ───────────────────────── LE MOUSQUETAIRE ─────────────────────────
ami('mousquetaire', () => { const p = PEAUX[2], bleu = '#2F6FD0', argent = '#DDE3EE', feutre = '#4A4753', poil = CHEVEUX.brun, gant = '#C98B4A', CAS = 'M158,226 Q200,210 242,226 L260,314 Q200,330 140,314 Z';
  const epee = (x, y, a) => place(rect(-4.5, -6, 9, 30, 3, '#8A5A2E', 4) + circ(0, 28, 6.5, '#FFD23F', 4) + path('M-6,-12 L0,-152 L6,-12 Z', '#EEF1F6', 5) + ligne('M0,-22 V-124', 2.5, '#B9C2D0')
    + path('M-21,-16 q21,14 42,0 q-2,12 -21,14 q-19,-2 -21,-14 Z', '#FFD23F', 5), x, y, 1, a);
  return perso({ peau: 2, cheveux: 'carre', couleur: 'brun', manche: '#FDFBF7', gants: gant, jambes: '#8A3B3B', chaussures: '#8A5A2E',
    derriere: path('M164,224 Q200,236 236,224 L282,326 Q200,346 118,326 Z', fonce(bleu, .72)),
    tenue: { corps: path(CAS, bleu) + decoupe(CAS, ligne('M138,306 Q200,322 262,306', 16, argent) + ligne('M160,222 L138,316 M240,222 L262,316', 12, argent)) + path(CAS) + ligne('M148,300 Q200,314 252,300', 3)
      + eclat(200, 268, 21, argent, 4) + circ(200, 268, 5, bleu, 3)
      + path('M172,220 Q200,238 228,220 L238,240 Q218,254 200,244 Q182,254 162,240 Z', '#FDFBF7', 6) },
    pieds: deux(() => path('M160,318 h40 v30 q0,16 -12,16 h-32 q-14,0 -14,-12 q0,-12 16,-12 Z', '#8A5A2E') + path('M154,306 h50 v16 h-50 Z', '#A9713C', 6)),
    chapeau: path('M256,84 C262,30 220,-12 160,-8 C110,-4 76,24 60,66 C76,52 92,48 106,52 C100,62 102,72 108,78 C122,60 142,50 162,48 C160,56 162,64 166,70 C180,54 200,46 218,50 C232,54 240,66 240,84 Z', '#FDFBF7')
      + ligne('M248,66 C244,28 208,6 166,6 C124,8 94,28 76,52', 3.5, '#C9D2E0')
      + path('M84,116 Q190,66 296,78 Q316,82 306,100 Q294,114 280,112 Q200,94 100,132 Q78,134 84,116 Z', feutre)
      + path('M142,104 C138,58 168,46 200,46 C232,46 260,58 258,98 Q200,86 142,104 Z', feutre) + ligne('M144,94 Q200,78 256,90', 7, '#FFD23F'),
    mainG: [150, 282, true, -1.1], mainD: [290, 198, false, .4], visage: { bouche: 'grand', db: 36, sb: .8 },
    surVisage: path('M200,180 Q186,168 170,178 Q160,174 158,164 Q152,182 170,188 Q188,190 200,184 Q212,190 230,188 Q248,182 242,164 Q240,174 230,178 Q214,168 200,180 Z', poil, 5)
      + path('M190,210 Q200,206 210,210 L200,230 Z', poil, 5),
    objet: epee(290, 196, 9) + circ(290, 198, 11, gant, 6) + eclat(322, 40, 8, '#fff') }); });

// ───────────────────────── LE VIKING ─────────────────────────
ami('viking', () => { const p = PEAUX[0], roux = '#E0752A', fer = '#B9C2D0', ferF = '#8A93A8', tunique = '#3E8F8A';
  const corne = () => path('M130,102 C100,106 76,84 80,48 C96,62 116,70 140,74 Z', '#FDF6E3') + ligne('M96,82 q8,-8 6,-18 M112,94 q8,-10 6,-22', 3.5, '#D9CDAE');
  const tresse = (x) => forme(`M${x - 10},244 C${x - 14},256 ${x - 12},268 ${x - 7},278 L${x + 7},278 C${x + 12},268 ${x + 14},256 ${x + 10},244 Z`, roux, ligne(`M${x - 14},254 l28,10 M${x - 14},266 l28,10 M${x - 14},242 l28,10`, 3.5, fonce(roux, .72)), 6)
    + rect(x - 9, 274, 18, 9, 3, '#FFD23F', 4) + path(`M${x - 7},285 L${x},298 L${x + 7},285 Z`, roux, 5);
  const bouclier = (x, y, r) => forme(dEll(x, y, r, r), '#FDF6E3', [0, 1, 2, 3].map(i => tourne(tache(`M${x},${y} L${x + 2 * r},${y} L${x + 2 * r},${y + 2 * r} Z`, i % 2 ? '#3F7FD9' : '#E0483E'), i * 90 + 22, x, y)).join(''))
    + circ(x, y, r - 6, 'none', 4, { stroke: ferF }) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => rond(x + (r - 6) * Math.cos(i * Math.PI / 4), y + (r - 6) * Math.sin(i * Math.PI / 4), 3.2, T)).join('')
    + circ(x, y, 15, fer, 6) + rond(x - 4, y - 5, 4.5, '#fff', { opacity: .7 });
  return perso({ peau: 0, cheveux: 'cotes', couleur: 'roux', manche: tunique, jambes: '#8A6A4A', chaussures: '#6B4A3A',
    derriere: path('M164,224 Q200,236 236,224 L288,318 Q276,334 262,322 Q250,338 236,326 Q224,342 212,330 Q200,344 188,330 Q176,342 164,326 Q150,338 138,322 Q124,334 112,318 Z', '#8A5A2E'),
    tenue: TENUES.haut(tunique, { ceinture: '#6B3F22', motif: decoupe(CORPS, ligne('M150,300 Q200,312 250,300', 12, '#F2C24B')) + path(CORPS) }),
    surCorps: path('M146,230 q6,-16 22,-10 q8,-12 20,-4 q12,-8 24,0 q12,-8 20,4 q16,-6 22,10 q-6,16 -22,10 q-10,10 -20,2 q-12,8 -24,0 q-10,8 -20,-2 q-16,6 -22,-10 Z', '#E8D3B0', 6),
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 296, 24, 56, 8, '#8A6A4A') + ligne(`M${200 + (s < 0 ? -30 : 10)},318 l20,12 M${200 + (s < 0 ? -10 : 30)},318 l-20,12`, 3.5, '#E8C08A')).join(''),
    chapeau: deux(corne) + path('M122,124 C114,64 160,48 200,48 C240,48 286,64 278,124 Q200,106 122,124 Z', fer) + ligne('M146,76 Q158,62 176,58', 7, '#fff', { opacity: .6 })
      + path('M190,50 h20 v64 h-20 Z', ferF, 5) + path('M118,122 Q200,102 282,122 L282,138 Q200,118 118,138 Z', ferF, 6) + [136, 168, 232, 264].map(x => rond(x, 127 - Math.abs(x - 200) * -.07, 3.4, T)).join('')
      + path('M190,116 h20 v32 q-10,8 -20,0 Z', ferF, 6),
    mainG: [128, 286, true, -.2], mainD: [292, 204, false, .4], visage: { bouche: 'petit', db: 60 },
    surVisage: path('M124,158 C118,222 150,258 200,264 C250,258 282,222 276,158 C268,178 250,188 234,186 Q216,176 200,184 Q184,176 166,186 C150,188 132,178 124,158 Z', roux)
      + ligne('M146,214 q8,10 18,6 M236,220 q10,4 18,-6', 4, fonce(roux, .75)) + tresse(176) + tresse(224)
      + path('M190,198 q10,10 20,0 Z', '#8F2437', 4)
      + path('M200,182 Q176,168 150,182 Q156,206 174,206 Q190,202 200,192 Q210,202 226,206 Q244,206 250,182 Q224,168 200,182 Z', '#EE8A3A', 6),
    objet: bouclier(110, 290, 52) }); });

module.exports = L;

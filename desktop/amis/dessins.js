// LES DESSINS DES AMIS DU JOUR (ceux qui ne viennent pas de la banque d'images de l'application).
// clé de l'image → { dessin() } : le dessin tient dans un carré de 400 × 400 (voir kit.js).
const K = require('./kit.js');
const { forme, dEll, decoupe, CORPS, T, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur, clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, bras, TENUES, perso } = K;
const D = {};
const ami = (cle, dessin) => { D[cle] = { dessin }; };

// ───────────────────────── LES CHAPEAUX ─────────────────────────
const CH = {
  pompier: (c = '#E53935') => path('M118,120 C110,58 160,42 200,42 C240,42 290,58 282,120 Q200,100 118,120 Z', c) + path('M106,122 Q200,94 294,122 Q300,136 286,136 Q200,112 114,136 Q100,136 106,122 Z', fonce(c, .82)) + path('M182,58 h36 v24 q-18,18 -36,0 Z', '#FFD23F', 5) + tache('M150,62 Q170,50 186,50', 'none', { stroke: '#fff', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: .5 }),
  toque: () => circ(158, 60, 30, '#fff') + circ(242, 60, 30, '#fff') + circ(200, 46, 36, '#fff') + path('M146,66 h108 v40 q-54,-12 -108,0 Z', '#fff') + ligne('M172,78 v18 M200,76 v18 M228,78 v18', 4, '#C9CCD6'),
  casquette: (c, o = {}) => path('M122,124 C112,66 160,50 200,50 C240,50 288,66 278,124 Q200,106 122,124 Z', c) + path('M124,122 Q200,104 276,122 Q292,140 262,140 Q200,124 150,136 Q112,144 124,122 Z', o.visiere || fonce(c, .8)) + (o.badge || ''),
  paille: (c = '#F2C24B') => ell(200, 110, 118, 26, c) + path('M136,108 C132,62 164,48 200,48 C236,48 268,62 264,108 Q200,122 136,108 Z', c) + ligne('M138,100 Q200,114 262,100', 9, '#E0483E') + ligne('M150,70 Q200,60 250,70 M144,84 Q200,74 256,84', 3, fonce(c, .8)),
  chantier: (c = '#FFC928') => path('M122,118 C114,60 160,44 200,44 C240,44 286,60 278,118 Z', c) + path('M108,116 h184 q8,0 8,9 q0,9 -8,9 h-184 q-8,0 -8,-9 q0,-9 8,-9 Z', c) + path('M188,46 h24 v70 h-24 Z', clair(c, .35), 5),
  beret: (c = '#3B4A6B') => path('M112,112 C96,60 170,40 214,46 C268,52 300,84 282,112 Q200,96 112,112 Z', c) + ligne('M208,46 q4,-14 14,-16', 6) + path('M122,116 Q200,98 278,116 L276,126 Q200,110 124,126 Z', fonce(c, .8), 5),
  hautdeforme: (c = '#33272B', ruban = '#E0483E') => ell(200, 104, 100, 20, c) + path('M148,102 L142,28 Q200,14 258,28 L252,102 Q200,114 148,102 Z', c) + path('M146,82 Q200,94 254,82 L252,102 Q200,114 148,102 Z', ruban, 5),
  tricorne: (c = '#33272B') => path('M96,112 Q120,60 200,46 Q280,60 304,112 Q250,90 200,100 Q150,90 96,112 Z', c) + path('M96,112 Q150,90 200,100 Q250,90 304,112 Q296,124 280,120 Q240,106 200,114 Q160,106 120,120 Q104,124 96,112 Z', '#FFD23F', 5),
  bandana: (c = '#E0483E') => path('M122,128 C112,70 160,58 200,58 C240,58 288,70 278,128 Q200,104 122,128 Z', c) + path('M276,112 q26,4 34,26 q-18,2 -30,-8 q4,16 -4,26 q-12,-14 -8,-36 Z', c, 6) + [[160, 84], [196, 76], [234, 86], [178, 104], [220, 104]].map(([x, y]) => rond(x, y, 5, '#fff')).join(''),
  couronne: (c = '#FFD23F') => path('M138,96 L130,40 L162,66 L182,30 L200,62 L218,30 L238,66 L270,40 L262,96 Q200,84 138,96 Z', c) + rond(182, 36, 0, c) + circ(200, 78, 7, '#E0483E', 4) + circ(164, 82, 5, '#5C8DF0', 4) + circ(236, 82, 5, '#5C8DF0', 4),
  bonnet: (c = '#E0483E', revers = '#fff', pompon = '#fff') => path('M124,118 C116,60 160,40 200,40 C240,40 284,60 276,118 Z', c) + rect(114, 100, 172, 30, 14, revers) + circ(200, 34, 18, pompon),
  cowboy: (c = '#A9713C') => path('M82,108 Q120,132 200,126 Q280,132 318,108 Q300,92 264,98 Q200,110 136,98 Q100,92 82,108 Z', c) + path('M140,104 C136,50 168,40 184,52 Q200,62 216,52 C232,40 264,50 260,104 Q200,118 140,104 Z', c) + ligne('M142,96 Q200,110 258,96', 8, '#6B3F22'),
  explorateur: (c = '#D9C08A') => path('M96,114 Q200,84 304,114 Q308,128 292,128 Q200,104 108,128 Q92,128 96,114 Z', c) + path('M128,112 C124,58 162,44 200,44 C238,44 276,58 272,112 Q200,96 128,112 Z', c) + ligne('M130,102 Q200,86 270,102', 8, '#8A6A3A'),
  capitaine: () => path('M118,106 C120,66 160,52 200,52 C240,52 280,66 282,106 Q200,92 118,106 Z', '#fff') + path('M124,104 Q200,90 276,104 L274,122 Q200,108 126,122 Z', '#2F3E63') + path('M130,122 Q200,108 270,122 Q286,138 258,138 Q200,124 142,138 Q114,138 130,122 Z', '#33272B') + circ(200, 78, 12, '#FFD23F', 5),
  velo: (c = '#5C8DF0') => path('M120,120 C112,62 160,44 200,44 C240,44 288,62 280,120 Q200,104 120,120 Z', c) + ligne('M150,66 Q146,90 144,108 M184,52 Q182,80 182,102 M216,52 Q218,80 218,102 M250,66 Q254,90 256,108', 7, fonce(c, .7)),
  bain: (c = '#5C8DF0') => path('M124,128 C114,66 160,58 200,58 C240,58 286,66 276,128 Q200,108 124,128 Z', c),
  pointu: (c = '#7E57C2', o = {}) => path('M130,112 Q160,60 214,16 Q250,60 270,112 Q200,96 130,112 Z', c) + (o.etoiles ? etoile(196, 72, 11) + etoile(228, 96, 7) : '') + (o.bord === false ? '' : ell(200, 112, 108, 20, c)),
  noel: () => path('M124,112 C120,60 170,34 226,42 C276,50 312,90 300,134 Q286,104 276,112 Q200,96 124,112 Z', '#E0483E') + rect(112, 98, 176, 30, 14, '#fff') + circ(300, 138, 17, '#fff'),
  capuche: (c = '#E0483E') => path('M108,170 C92,70 150,36 200,36 C250,36 308,70 292,170 C296,196 290,214 280,222 L120,222 C110,214 104,196 108,170 Z', c),
  nuit: (c = '#5C8DF0') => path('M124,112 C120,60 170,36 220,42 C262,48 300,76 312,120 Q292,96 276,112 Q200,96 124,112 Z', c) + rect(114, 98, 172, 26, 12, clair(c, .5)) + etoile(312, 128, 15),
};

// ───────────────────────── LES PERSONNAGES : LES MÉTIERS ─────────────────────────
ami('pompier', () => perso({ peau: 1, cheveux: 'cotes', couleur: 'brun', chapeau: CH.pompier(), manche: '#3B4A6B', jambes: '#3B4A6B', chaussures: '#33272B',
  tenue: TENUES.haut('#3B4A6B', { motif: pave(154, 262, 93, 11, 0, '#FFD23F') + ligne('M154,262 h92 M153,273 h94', 4) + ligne('M200,226 V304', 4) }),
  mainD: [282, 262, true, .2], visage: { bouche: 'grand' },
  objet: tourne(rect(262, 238, 60, 18, 6, '#C9CCD6') + path('M318,232 h14 l10,-6 v42 l-10,-6 h-14 Z', '#E0483E'), -24, 282, 250) + [[352, 196, 8], [368, 176, 6], [372, 204, 5]].map(([x, y, r]) => path(`M${x},${y - r * 1.6} q${r * 1.2},${r * 1.4} 0,${r * 2.4} q${-r * 1.2},${-r} 0,${-r * 2.4} Z`, '#6EC6FF', 4)).join('') }));
ami('docteure', () => perso({ peau: 3, cheveux: 'chignon', couleur: 'noir', manche: '#fff', jambes: '#5C8DF0', chaussures: '#fff',
  tenue: TENUES.blouse('#fff', { dessous: '#4FC3A1' }), mainD: [286, 214, false, .5], visage: { yeux: 'cils' },
  surCorps: ligne('M180,228 Q170,262 196,270 M220,228 Q228,250 214,262', 5, '#4A5568') + circ(203, 274, 9, '#C9CCD6', 5) }));
ami('boulanger', () => perso({ peau: 0, cheveux: 'cotes', couleur: 'chatain', chapeau: CH.toque(), manche: '#fff', jambes: '#8A93A8', chaussures: '#33272B',
  tenue: TENUES.tablier('#fff', '#fff', { poche: false, motif: ligne('M176,236 h48', 4) }), mainG: [136, 262, true, -.2], mainD: [266, 250, true, .2], visage: { bouche: 'grand' },
  surVisage: path('M176,172 Q188,162 200,172 Q212,162 224,172 Q212,184 200,176 Q188,184 176,172 Z', '#9A5B2E', 5),
  objet: tourne(path('M110,250 q-6,-18 14,-22 l150,-2 q22,2 18,22 q-4,16 -22,14 l-146,2 q-12,0 -14,-14 Z', '#E8A54B') + ligne('M150,236 l10,22 M186,234 l10,24 M222,233 l10,24 M256,232 l8,22', 5, '#B5712A'), -18, 200, 244) + circ(136, 262, 11, PEAUX[0], 6) + circ(266, 250, 11, PEAUX[0], 6) }));
ami('danseuse', () => perso({ peau: 1, cheveux: 'chignon', couleur: 'blond', manche: 'peau', jambes: '#FBD3DF', chaussures: '#F27CA8',
  tenue: TENUES.tutu('#F27CA8'), mainG: [110, 250, false, -.3], mainD: [284, 190, false, .5], visage: { yeux: 'joie' }, derriere: circ(200, 62, 6, '#F27CA8', 0) }));
ami('pirate', () => perso({ peau: 2, cheveux: 'cotes', couleur: 'noir', chapeau: CH.tricorne() + rond(200, 76, 9, '#fff') + rond(196, 74, 2.4, T) + rond(204, 74, 2.4, T), manche: '#fff', jambes: '#6B4A3A', chaussures: '#33272B',
  tenue: TENUES.haut('#E0483E', { ceinture: '#33272B', motif: [236, 250, 264].map(y => ligne(`M${158 - (y - 226) * .08},${y} Q200,${y - 8} ${242 + (y - 226) * .08},${y}`, 6, '#fff')).join('') }),
  mainD: [284, 236, true, .3], visage: { bouche: 'grand' },
  surVisage: ovale(170, 158, 15, 13, T) + ligne('M126,134 L184,150 M184,150 L270,128', 5),
  objet: tourne(rect(270, 196, 26, 54, 5, '#A9713C') + rect(266, 168, 34, 34, 5, '#FFD23F') + rect(262, 150, 42, 24, 5, '#A9713C'), 26, 284, 236) }));
ami('astronaute', () => perso({ peau: 0, cheveux: 'meche', couleur: 'roux', manche: '#F4F6FA', gants: '#8A93A8', jambes: '#F4F6FA', chaussures: '#8A93A8',
  fond: rect(142, 214, 116, 96, 22, '#C9CCD6') + circ(200, 146, 96, '#F4F6FA'),
  tenue: TENUES.combi('#F4F6FA', { ceinture: '#5C8DF0', motif: rect(178, 244, 44, 28, 6, '#DDE3EE', 5) + rond(188, 258, 5, '#E0483E') + rond(200, 258, 5, '#FFD23F') + rond(212, 258, 5, '#4FC3A1') }),
  mainD: [288, 206, false, .5], visage: { bouche: 'grand' },
  objet: ell(200, 150, 86, 80, '#BFE9FF', 8, { 'fill-opacity': .10 }) + ligne('M140,112 Q152,86 176,76', 9, '#fff', { opacity: .85 }) + ligne('M254,196 Q262,186 266,174', 6, '#fff', { opacity: .7 }) + path('M150,218 Q200,238 250,218 L252,232 Q200,252 148,232 Z', '#5C8DF0', 6) }));


// ───────────────────────── LES OBJETS QU'ON TIENT ─────────────────────────
const OB = {
  lettre: (x, y, a = 0) => tourne(rect(x - 26, y - 17, 52, 34, 4, '#FFF7EC', 5) + ligne(`M${x - 24},${y - 14} L${x},${y + 4} L${x + 24},${y - 14}`, 4) + coeur(x, y + 5, 5, '#F0483E', 3), a, x, y),
  fleur: (x, y, c = '#F27CA8', h = 40) => ligne(`M${x},${y} v${-h}`, 6, '#3FA65A') + [0, 72, 144, 216, 288].map(a => circ(x + 11 * Math.cos(a * Math.PI / 180), y - h - 6 + 11 * Math.sin(a * Math.PI / 180), 8, c, 4)).join('') + circ(x, y - h - 6, 7, '#FFD23F', 4),
  livre: (x, y, c = '#E0483E', a = 0) => tourne(rect(x - 22, y - 28, 44, 56, 5, c, 6) + pave(x - 10, y - 16, 22, 8, 2, '#FFF7EC') + ligne(`M${x - 13},${y - 28} v56`, 4), a, x, y),
  micro: (x, y, a = 0) => tourne(rect(x - 6, y - 4, 12, 40, 5, '#4A4A5A', 5) + circ(x, y - 14, 14, '#C9CCD6', 6) + ligne(`M${x - 8},${y - 18} h16 M${x - 9},${y - 11} h18`, 2.5, '#8A93A8'), a, x, y),
  ballon: (x, y, r = 26, c = '#fff', motif = '#33272B') => circ(x, y, r, c, 6) + path(`M${x},${y - r * .42} l${r * .4},${r * .3} l${-r * .15},${r * .46} h${-r * .5} l${-r * .15},${-r * .46} Z`, motif, 3) + ligne(`M${x},${y - r * .42} V${y - r} M${x + r * .4},${y - r * .12} L${x + r * .92},${y - r * .3} M${x - r * .4},${y - r * .12} L${x - r * .92},${y - r * .3} M${x + r * .25},${y + r * .34} L${x + r * .56},${y + r * .82} M${x - r * .25},${y + r * .34} L${x - r * .56},${y + r * .82}`, 3),
  basket: (x, y, r = 26) => circ(x, y, r, '#F08A2E', 6) + ligne(`M${x - r},${y} h${2 * r} M${x},${y - r} v${2 * r} M${x - r * .7},${y - r * .7} q${r * .5},${r * .7} 0,${r * 1.4} M${x + r * .7},${y - r * .7} q${-r * .5},${r * .7} 0,${r * 1.4}`, 3),
  baguette: (x, y, a = 0) => tourne(ligne(`M${x},${y + 14} V${y - 52}`, 9, T) + ligne(`M${x},${y + 14} V${y - 52}`, 4, '#8A5A2E') + etoile(x, y - 62, 17), a, x, y),
  etincelles: (x, y) => etoile(x, y, 9, '#fff', 3) + etoile(x + 26, y + 18, 6, '#fff', 3) + etoile(x - 18, y + 24, 5, '#fff', 3),
  notes: (x, y, c = T) => ligne(`M${x},${y} v-26 l18,-6 v26`, 5, c) + ovale(x - 6, y, 8, 6, c) + ovale(x + 12, y - 6, 8, 6, c) + ligne(`M${x + 44},${y + 26} v-22`, 5, c) + ovale(x + 38, y + 26, 7, 5.5, c),
  panier: (x, y, dedans = '') => ligne(`M${x - 22},${y} Q${x},${y - 46} ${x + 22},${y}`, 6) + dedans + path(`M${x - 30},${y} h60 l-7,30 q-23,8 -46,0 Z`, '#C98B4A', 6) + ligne(`M${x - 26},${y + 12} h52 M${x - 23},${y + 22} h46`, 3, '#8A5A2E'),
  cle: (x, y, a = 0) => tourne(path(`M${x - 7},${y + 30} V${y - 18} q-14,-8 -12,-24 l12,8 h14 l12,-8 q2,16 -12,24 V${y + 30} q-7,6 -14,0 Z`, '#C9CCD6', 5), a, x, y),
};
const lunettes = (c = T, r = 17) => circ(170, 158, r, '#fff', 5, { 'fill-opacity': .35, stroke: c }) + circ(230, 158, r, '#fff', 5, { 'fill-opacity': .35, stroke: c }) + ligne(`M${170 + r},156 q${30 - r},-8 ${60 - 2 * r},0 M${170 - r},154 L126,148 M${230 + r},154 L274,148`, 4.5, c);
const moustache = (c = '#9A5B2E') => path('M172,174 Q186,162 200,172 Q214,162 228,174 Q214,186 200,178 Q186,186 172,174 Z', c, 5);
const barbe = (c = '#6B3F22') => path('M128,160 C128,214 164,234 200,234 C236,234 272,214 272,160 C262,178 244,186 228,184 Q214,174 200,180 Q186,174 172,184 C156,186 138,178 128,160 Z', c);
const cape = (c, c2) => path('M164,224 Q200,236 236,224 L290,330 Q200,352 110,330 Z', c) + (c2 ? tache('M176,236 Q200,246 224,236 L262,322 Q200,338 138,322 Z', c2) : '');
const masque = (c) => path('M134,150 Q168,132 200,146 Q232,132 266,150 Q268,172 240,176 Q214,176 200,164 Q186,176 160,176 Q132,172 134,150 Z', c, 5);

ami('infirmier', () => perso({ peau: 2, cheveux: 'court', couleur: 'noir', manche: '#4FC3A1', jambes: '#4FC3A1', chaussures: '#fff',
  tenue: TENUES.haut('#4FC3A1', { col: '#fff', motif: rect(212, 262, 24, 22, 4, '#4FC3A1', 4) + coeur(180, 256, 7, '#fff', 0) }), mainG: [124, 268, true, -.2], mainD: [286, 214, false, .5],
  objet: rect(92, 262, 64, 50, 8, '#fff') + ligne('M110,262 q0,-16 14,-16 q14,0 14,16', 6) + pave(118, 276, 12, 30, 2, '#E0483E') + pave(109, 285, 30, 12, 2, '#E0483E') }));
ami('patissiere', () => perso({ peau: 1, cheveux: 'queue', couleur: 'roux', chapeau: CH.toque(), manche: '#fff', jambes: '#F27CA8', chaussures: '#fff',
  tenue: TENUES.tablier('#F9B7CE', '#fff', { poche: false }), mainG: [158, 274, true, -.3], mainD: [242, 274, true, .3], visage: { yeux: 'joie', bouche: 'grand' },
  objet: ell(200, 282, 58, 10, '#fff', 6) + rect(160, 244, 80, 36, 8, '#F7D9A8', 6) + path('M160,252 q10,12 20,0 q10,12 20,0 q10,12 20,0 q10,12 20,0 v-8 q-40,-10 -80,0 Z', '#F27CA8', 5) + rect(176, 218, 48, 28, 8, '#F7D9A8', 6) + path('M176,226 q8,10 16,0 q8,10 16,0 q8,10 16,0 v-8 q-24,-8 -48,0 Z', '#fff', 5) + circ(200, 210, 9, '#E0483E', 5) + ligne('M200,202 q4,-10 12,-12', 4, '#3FA65A') }));
ami('factrice', () => perso({ peau: 0, cheveux: 'carre', couleur: 'blond', chapeau: CH.casquette('#2F5DA8', { visiere: '#1F3F7A', badge: pave(170, 96, 60, 9, 2, '#FFD23F') + ligne('M170,96 h60 M170,105 h60', 3) }), manche: '#2F5DA8', jambes: '#3B4A6B', chaussures: '#33272B',
  tenue: TENUES.haut('#2F5DA8', { boutons: '#FFD23F', col: '#fff' }), mainD: [284, 206, false, .5],
  surCorps: ligne('M166,226 L236,300', 9, T) + ligne('M166,226 L236,300', 4, '#C98B4A') + rect(216, 282, 46, 36, 7, '#C98B4A', 6) + ligne('M216,296 h46', 4) + rect(234, 291, 10, 10, 2, '#FFD23F', 3),
  objet: OB.lettre(292, 186, 14) }));
ami('jardinier', () => perso({ peau: 3, cheveux: 'cotes', couleur: 'noir', chapeau: CH.paille(), manche: '#F08A2E', jambes: '#3FA65A', chaussures: '#6B4A3A', bottes: true,
  tenue: TENUES.salopette('#3FA65A', '#F08A2E'), mainG: [122, 262, true, -.2], mainD: [280, 262, true, .2], visage: { bouche: 'grand' },
  objet: OB.fleur(120, 262, '#F27CA8', 44) + path('M262,248 h46 l-4,46 q-19,8 -38,0 Z', '#6EC6FF', 6) + ligne('M308,256 q24,-2 22,22 q-2,14 -24,10', 6) + path('M262,262 l-30,-22 l-8,10 l-10,-12 l-4,22 l18,6 l34,12 Z', '#6EC6FF', 5) + [[214, 268], [224, 282], [206, 286]].map(([x, y]) => rond(x, y, 3.5, '#6EC6FF')).join('') }));
ami('fermiere', () => perso({ peau: 0, cheveux: 'tresses', couleur: 'roux', chapeau: CH.bandana('#E0483E'), manche: '#E0483E', jambes: '#5C8DF0', chaussures: '#3FA65A', bottes: true,
  tenue: TENUES.salopette('#5C8DF0', '#E0483E', { motif: ligne('M168,230 v18 M184,226 v22 M216,226 v22 M232,230 v18', 3, '#fff') }), mainD: [272, 262, true, .2], visage: { yeux: 'joie' }, surVisage: [[150, 170], [158, 178], [242, 178], [250, 170]].map(([x, y]) => rond(x, y, 2.2, '#C97B4A')).join(''),
  objet: OB.panier(288, 268, ell(276, 264, 11, 14, '#FFF7EC', 4) + ell(298, 262, 11, 14, '#F7E2C0', 4) + ell(287, 258, 11, 14, '#fff', 4)) }));
ami('pilote', () => perso({ peau: 1, cheveux: 'long', couleur: 'brun', chapeau: CH.casquette('#2F3E63', { visiere: '#33272B', badge: path('M172,86 q14,-10 28,0 q14,-10 28,0 q-14,12 -28,4 q-14,8 -28,-4 Z', '#FFD23F', 4) }), manche: '#2F3E63', jambes: '#2F3E63', chaussures: '#33272B',
  tenue: TENUES.haut('#2F3E63', { col: '#fff', boutons: '#FFD23F', motif: pave(160, 228, 22, 8, 2, '#FFD23F') + pave(218, 228, 22, 8, 2, '#FFD23F') }), mainD: [286, 212, false, .5], visage: { yeux: 'clin' },
  derriere: path('M168,222 q-40,10 -62,52 q16,6 30,-6 q-2,16 10,26 q18,-30 34,-62 Z', '#fff', 6),
  surCorps: path('M184,220 Q200,236 216,220 L212,244 Q200,250 188,244 Z', '#fff', 5) }));
ami('conducteur-de-train', () => perso({ peau: 0, cheveux: 'cotes', couleur: 'gris', manche: '#F4F6FA', jambes: '#5C8DF0', chaussures: '#33272B',
  chapeau: path('M124,122 C116,70 156,48 200,48 C244,48 284,70 276,122 Q200,104 124,122 Z', '#F4F6FA') + decoupe('M124,122 C116,70 156,48 200,48 C244,48 284,70 276,122 Q200,104 124,122 Z', [140, 160, 180, 200, 220, 240, 260].map(x => ligne(`M${x},40 V130`, 6, '#5C8DF0')).join('')) + path('M124,122 C116,70 156,48 200,48 C244,48 284,70 276,122 Q200,104 124,122 Z') + path('M126,120 Q200,102 274,120 Q290,138 262,138 Q200,124 150,134 Q114,142 126,120 Z', '#2F5DA8'),
  tenue: TENUES.salopette('#5C8DF0', '#F4F6FA', { motif: decoupe('M172,250 L228,250 L246,300 Q200,314 154,300 Z', [164, 180, 196, 212, 228, 244].map(x => ligne(`M${x},246 V312`, 4, '#F4F6FA')).join('')) }),
  surCorps: path('M176,222 Q200,238 224,222 L214,250 L200,240 L186,250 Z', '#E0483E', 6), surVisage: moustache('#C9CCD6'), mainD: [286, 214, false, .5], visage: { bouche: 'grand', db: 26 },
  objet: ligne('M292,206 V150', 6) + path('M292,150 h44 l-10,16 l10,16 h-44 Z', '#3FA65A', 6) }));
ami('policiere', () => perso({ peau: 4, cheveux: 'chignon', couleur: 'noir', chapeau: CH.casquette('#2F3E63', { visiere: '#33272B', badge: etoile(200, 86, 13, '#C9CCD6', 4) }), manche: '#7FB6F5', jambes: '#2F3E63', chaussures: '#33272B',
  tenue: TENUES.haut('#7FB6F5', { col: '#fff', ceinture: '#33272B', motif: path('M194,238 h12 l4,30 l-10,10 l-10,-10 Z', '#2F3E63', 4) + etoile(226, 250, 8, '#FFD23F', 3) }), mainD: [282, 226, true, .4],
  objet: ligne('M286,224 V176', 9, T) + ligne('M286,224 V176', 4, '#C9CCD6') + circ(290, 148, 32, '#E0483E') + pave(270, 142, 40, 12, 3, '#fff') }));
ami('macon', () => perso({ peau: 2, cheveux: 'cotes', couleur: 'brun', chapeau: CH.chantier(), manche: '#F4F6FA', jambes: '#5C6B8A', chaussures: '#8A5A2E',
  tenue: TENUES.haut('#F4F6FA', { motif: path('M160,226 Q176,218 186,222 L186,306 Q166,306 152,302 Z', '#F08A2E', 6) + path('M240,226 Q224,218 214,222 L214,306 Q234,306 248,302 Z', '#F08A2E', 6) + pave(154, 268, 30, 9, 0, '#FFE98A') + pave(216, 268, 30, 9, 0, '#FFE98A') }),
  mainG: [130, 268, true, -.2], mainD: [274, 256, true, .2], visage: { bouche: 'grand' },
  objet: rect(96, 262, 58, 30, 4, '#D9643A', 6) + ligne('M96,277 h58 M124,262 v15 M110,277 v15 M140,277 v15', 3, '#F7C9B0') + tourne(rect(268, 232, 12, 34, 5, '#8A5A2E', 5) + path('M274,232 l-22,-46 q22,-12 44,0 Z', '#C9CCD6', 6), 24, 274, 256) }));
ami('peintre', () => perso({ peau: 0, cheveux: 'long', couleur: 'roux', chapeau: CH.beret('#E0483E'), manche: '#F4F6FA', jambes: '#5C6B8A', chaussures: '#6B4A3A',
  tenue: TENUES.blouse('#F4F6FA', { dessous: '#F2C24B', motif: rond(172, 262, 7, '#5C8DF0') + rond(184, 290, 6, '#F27CA8') + rond(228, 250, 6, '#3FA65A') + rond(166, 296, 5, '#FFD23F') }),
  mainG: [130, 262, true, -.2], mainD: [280, 232, true, .4], visage: { yeux: 'joie' },
  objet: path('M70,262 q0,-34 44,-36 q44,-2 46,30 q2,26 -30,26 q-12,0 -12,10 q0,12 -18,10 q-30,-6 -30,-40 Z', '#E8C08A', 6) + rond(96, 254, 8, '#E0483E') + rond(118, 244, 8, '#FFD23F') + rond(140, 252, 8, '#5C8DF0') + rond(92, 278, 7, '#3FA65A') + circ(130, 272, 7, '#fff', 4)
    + tourne(rect(275, 180, 10, 56, 4, '#8A5A2E', 5) + path('M272,182 q-2,-22 8,-34 q10,12 8,34 Z', '#F27CA8', 5), 28, 280, 232) }));
ami('guitariste', () => perso({ peau: 3, cheveux: 'boucles', couleur: 'noir', manche: 'peau', jambes: '#3B4A6B', chaussures: '#E0483E',
  tenue: TENUES.haut('#FFD23F', { motif: etoile(200, 250, 14, '#F08A2E', 4) }), mainG: [150, 268, true, -.3], mainD: [262, 244, true, .3], visage: { yeux: 'joie', bouche: 'grand' },
  objet: tourne(rect(196, 180, 16, 92, 4, '#6B3F22', 6) + rect(190, 160, 28, 28, 6, '#33272B', 6) + path('M204,262 q-40,-6 -40,26 q0,16 12,22 q-10,10 -6,26 q8,22 34,22 q26,0 34,-22 q4,-16 -6,-26 q12,-6 12,-22 q0,-32 -40,-26 Z', '#E8A54B', 7) + circ(204, 312, 13, '#33272B', 4) + ligne('M201,180 V330 M207,180 V330', 2, '#F4F6FA'), 62, 204, 272) + circ(150, 268, 11, PEAUX[3], 6) + circ(262, 244, 11, PEAUX[3], 6) + OB.notes(296, 150) }));
ami('chanteuse', () => perso({ peau: 1, cheveux: 'long', couleur: 'rose', manche: 'peau', jambes: 'peau', chaussures: '#7E57C2',
  tenue: TENUES.robe('#7E57C2', { motif: etoile(184, 262, 7, '#FFD23F', 0) + etoile(222, 284, 9, '#FFD23F', 0) + etoile(176, 302, 6, '#FFD23F', 0) + etoile(238, 258, 5, '#FFD23F', 0) }),
  mainG: [112, 220, false, -.5], mainD: [232, 214, true, 1.2], visage: { yeux: 'joie', bouche: 'o' },
  objet: OB.micro(226, 206, -20) + circ(232, 216, 11, PEAUX[1], 6) + OB.notes(290, 120, '#7E57C2') }));
ami('clown', () => perso({ peau: 0, cheveux: 'boucles', couleur: '#F08A2E', manche: '#FFD23F', gants: '#fff', jambes: '#5C8DF0', chaussures: '#E0483E',
  chapeau: tourne(ell(200, 52, 34, 9, '#3FA65A', 6) + rect(182, 20, 36, 32, 5, '#3FA65A', 6) + pave(182, 40, 36, 8, 0, '#FFD23F'), 14, 200, 60),
  tenue: TENUES.combi('#FFD23F', { motif: rond(176, 250, 8, '#E0483E') + rond(226, 262, 8, '#5C8DF0') + rond(184, 288, 8, '#3FA65A') + rond(224, 294, 7, '#F27CA8') }),
  surCorps: path('M150,226 q8,-16 22,-6 q8,-14 20,-4 q8,-12 16,0 q12,-10 20,4 q14,-10 22,6 q-8,16 -22,8 q-8,12 -20,4 q-8,10 -16,0 q-12,8 -20,-4 q-14,8 -22,-8 Z', '#fff', 6),
  pieds: path('M150,338 h44 q8,0 8,10 v6 q0,10 -10,10 h-46 q-18,0 -18,-13 q0,-13 22,-13 Z', '#E0483E') + miroir(path('M150,338 h44 q8,0 8,10 v6 q0,10 -10,10 h-46 q-18,0 -18,-13 q0,-13 22,-13 Z', '#E0483E')),
  mainG: [116, 240, false, -.4], mainD: [284, 240, false, .4], visage: { bouche: 'grand', sb: 1.25, db: 26 }, surVisage: circ(200, 166, 13, '#E0483E', 6) + rond(196, 162, 3.5, '#fff') }));
ami('magicienne', () => perso({ peau: 2, cheveux: 'long', couleur: 'noir', manche: '#33272B', gants: '#fff', jambes: '#33272B', chaussures: '#33272B',
  derriere: cape('#7E57C2', '#E0483E'),
  chapeau: path('M184,26 q-6,-26 6,-30 q10,6 10,28 Z', '#fff', 5) + path('M204,24 q2,-26 14,-26 q8,10 0,28 Z', '#fff', 5) + circ(202, 34, 17, '#fff', 6) + rond(196, 32, 2.6, T) + rond(208, 32, 2.6, T) + CH.hautdeforme('#33272B', '#7E57C2'),
  tenue: TENUES.haut('#33272B', { motif: path('M186,222 L200,244 L214,222 Z', '#fff', 5) + path('M200,234 l-16,-9 v18 Z', '#E0483E', 4) + path('M200,234 l16,-9 v18 Z', '#E0483E', 4) }),
  mainD: [282, 232, true, .4], visage: { yeux: 'clin' }, objet: OB.baguette(284, 226, 24) + OB.etincelles(318, 120) }));
ami('reine', () => perso({ peau: 1, cheveux: 'long', couleur: 'blond', chapeau: CH.couronne(), manche: '#7E57C2', jambes: 'peau', chaussures: '#FFD23F',
  derriere: cape('#E0483E'), tenue: TENUES.robe('#7E57C2', { ceinture: '#FFD23F', col: '#FFD23F', motif: ligne('M132,316 Q200,336 268,316', 9, '#FFD23F') }),
  mainD: [278, 250, true, .3], visage: { yeux: 'cils' }, objet: ligne('M280,268 V178', 10, T) + ligne('M280,268 V178', 5, '#FFD23F') + circ(280, 166, 14, '#F27CA8', 6) + rond(276, 162, 4, '#fff') }));
ami('roi', () => perso({ peau: 0, cheveux: 'cotes', couleur: 'brun', manche: '#E0483E', jambes: '#7E57C2', chaussures: '#33272B',
  derriere: cape('#E0483E'), chapeau: tache('M140,94 Q200,60 260,94 Z', '#E0483E') + CH.couronne(),
  tenue: TENUES.haut('#E0483E', { ceinture: '#33272B', motif: path('M186,222 h28 v58 h-28 Z', '#fff', 5) + [[196, 236], [204, 252], [196, 266]].map(([x, y]) => rond(x, y, 2.6, T)).join('') }),
  surVisage: barbe('#6B3F22'), visage: { bouche: 'grand', db: 20 }, mainD: [280, 252, true, .3],
  objet: circ(284, 236, 18, '#FFD23F', 6) + ligne('M266,236 h36', 4) + ligne('M284,218 v-16 M276,208 h16', 5) }));
ami('super-heroine', () => perso({ peau: 3, cheveux: 'queue', couleur: 'noir', manche: '#19B5B0', gants: '#F27CA8', jambes: '#19B5B0', chaussures: '#F27CA8', bottes: true,
  derriere: path('M166,224 Q200,236 234,224 L300,318 Q250,330 226,300 Q200,330 174,300 Q150,330 100,318 Z', '#F27CA8'),
  tenue: TENUES.combi('#19B5B0', { ceinture: '#FFD23F', motif: etoile(200, 252, 17, '#FFD23F', 4) }), surVisage: masque('#F27CA8') + yeux(200, 158, 30, 8),
  mainG: [152, 280, true, -1.1], mainD: [286, 180, false, .3], visage: { bouche: 'grand' } }));
ami('super-heros', () => perso({ peau: 0, cheveux: 'pics', couleur: 'blond', manche: '#E0483E', gants: '#FFD23F', jambes: '#E0483E', chaussures: '#FFD23F', bottes: true,
  derriere: path('M166,224 Q200,236 234,224 L296,326 Q200,346 104,326 Z', '#5C8DF0'),
  tenue: TENUES.combi('#E0483E', { ceinture: '#FFD23F', motif: path('M206,234 l-18,24 h12 l-8,22 l22,-28 h-12 Z', '#FFD23F', 4) }), surVisage: masque('#5C8DF0') + yeux(200, 158, 30, 8),
  mainG: [150, 280, true, -1.1], mainD: [250, 280, true, 1.1], visage: { bouche: 'sourire' } }));
ami('cow-boy', () => perso({ peau: 2, cheveux: 'cotes', couleur: 'chatain', chapeau: CH.cowboy(), manche: '#7FB6F5', jambes: '#5C6B8A', chaussures: '#8A5A2E', bottes: true,
  tenue: TENUES.haut('#7FB6F5', { ceinture: '#6B3F22', motif: path('M160,226 Q174,218 184,222 L180,280 L154,280 Z', '#A9713C', 6) + path('M240,226 Q226,218 216,222 L220,280 L246,280 Z', '#A9713C', 6) }),
  surCorps: path('M174,220 Q200,232 226,220 L200,256 Z', '#E0483E', 6), mainD: [284, 214, false, .5], visage: { bouche: 'grand' },
  objet: ell(296, 150, 40, 26, 'none', 12) + ell(296, 150, 40, 26, 'none', 5, { stroke: '#E8C08A' }) + ligne('M288,206 Q280,186 270,170', 12, T) + ligne('M288,206 Q280,186 270,170', 5, '#E8C08A') }));
ami('exploratrice', () => perso({ peau: 1, cheveux: 'tresses', couleur: 'brun', chapeau: CH.explorateur(), manche: '#C9B37A', jambes: 'peau', chaussures: '#6B4A3A', bottes: true,
  fond: rect(146, 222, 108, 80, 18, '#3FA65A'),
  tenue: TENUES.haut('#D9C08A', { col: '#fff', ceinture: '#6B3F22', motif: rect(166, 244, 22, 18, 3, '#D9C08A', 4) + rect(212, 244, 22, 18, 3, '#D9C08A', 4) }),
  mainG: [172, 222, true, -1], mainD: [228, 222, true, 1], visage: { bouche: 'o' },
  surVisage: rect(150, 140, 44, 40, 12, '#33272B', 6) + rect(206, 140, 44, 40, 12, '#33272B', 6) + pave(192, 150, 16, 12, 2, '#33272B') + circ(172, 160, 12, '#9AD8FF', 4) + circ(228, 160, 12, '#9AD8FF', 4) + rond(168, 156, 4, '#fff') + rond(224, 156, 4, '#fff'),
  objet: circ(172, 196, 11, PEAUX[1], 6) + circ(228, 196, 11, PEAUX[1], 6) }));
ami('pecheur', () => perso({ peau: 0, cheveux: 'cotes', couleur: 'gris', manche: '#FFD23F', jambes: '#5C6B8A', chaussures: '#3FA65A', bottes: true,
  chapeau: path('M100,120 Q200,84 300,120 Q310,140 286,134 Q200,110 114,134 Q90,140 100,120 Z', '#FFD23F') + path('M128,116 C124,60 162,46 200,46 C238,46 276,60 272,116 Q200,98 128,116 Z', '#FFD23F'),
  tenue: TENUES.haut('#FFD23F', { boutons: '#33272B' }), surVisage: barbe('#F4F6FA'), visage: { bouche: 'grand', db: 20 }, mainD: [276, 250, true, .3],
  objet: ligne('M270,270 L318,96', 9, T) + ligne('M270,270 L318,96', 4, '#A9713C') + ligne('M318,96 Q356,150 344,196', 3) + path('M344,196 q-22,6 -22,24 q0,18 22,24 q22,-6 22,-24 q0,-18 -22,-24 Z', '#F08A2E', 5) + path('M344,244 l-12,16 h24 Z', '#F08A2E', 5) + rond(338, 212, 3, T) }));
ami('plongeuse', () => perso({ peau: 2, cheveux: 'queue', couleur: 'noir', manche: '#33272B', jambes: '#33272B', chaussures: '#19B5B0',
  tenue: TENUES.combi('#33272B', { motif: path('M160,226 Q200,210 240,226 L236,250 Q200,262 164,250 Z', '#19B5B0', 6) }),
  pieds: path('M176,340 h20 l6,24 q-40,10 -66,-4 q12,-18 40,-20 Z', '#19B5B0') + miroir(path('M176,340 h20 l6,24 q-40,10 -66,-4 q12,-18 40,-20 Z', '#19B5B0')),
  surVisage: rect(142, 134, 116, 50, 20, '#BFE9FF', 7, { 'fill-opacity': .18, stroke: '#0E8F8B' }) + ligne('M142,158 h-18 M258,158 h18', 7) + yeux(200, 158, 30, 9) + ligne('M158,146 q10,-6 22,-4', 5, '#fff', { opacity: .8 }) + path('M262,150 v-66 q0,-14 14,-14', 'none', 12) + path('M262,150 v-66 q0,-14 14,-14', 'none', 5, { stroke: '#FFD23F' }),
  mainD: [286, 214, false, .5], objet: circ(316, 150, 8, '#fff', 4, { 'fill-opacity': .5 }) + circ(330, 122, 6, '#fff', 4, { 'fill-opacity': .5 }) + circ(310, 100, 4, '#fff', 3, { 'fill-opacity': .5 }) }));
ami('nageur', () => perso({ peau: 1, cheveux: 'rien', chapeau: CH.bain('#E0483E') + rect(150, 92, 42, 24, 10, '#9AD8FF', 5) + rect(208, 92, 42, 24, 10, '#9AD8FF', 5) + ligne('M192,104 h16 M150,104 L126,112 M250,104 L274,112', 5), manche: 'peau', jambes: 'peau', chaussures: PEAUX[1],
  tenue: TENUES.haut(PEAUX[1], { motif: path('M153,284 L247,284 L248,302 Q200,314 152,302 Z', '#5C8DF0', 6) }), mainG: [118, 252, true, -.3], mainD: [282, 252, true, .3], visage: { bouche: 'grand' },
  objet: path('M118,262 q0,-22 82,-22 q82,0 82,22 q0,26 -82,26 q-82,0 -82,-26 Z', '#FFD23F', 7) + ell(200, 256, 52, 9, PEAUX[1], 5) + circ(200, 246, 0, 'none') + path('M238,268 q-4,-26 20,-28 q22,0 22,20 q0,14 -14,16 Z', '#FFD23F', 6) + path('M278,254 l18,4 l-16,8 Z', '#F08A2E', 4) + rond(264, 252, 3.2, T) + circ(118, 252, 11, PEAUX[1], 6) + circ(282, 252, 0, 'none') }));
ami('footballeuse', () => perso({ peau: 4, cheveux: 'tresses', couleur: 'noir', manche: '#5C8DF0', jambes: 'peau', chaussures: '#33272B',
  tenue: TENUES.haut('#5C8DF0', { motif: decoupe(CORPS, [172, 200, 228].map(x => ligne(`M${x},200 V320`, 12, '#fff')).join('')) + path(CORPS) + path('M152,280 L248,280 L250,302 Q200,314 150,302 Z', '#33272B', 6) }),
  bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 298, 24, 26, 4, PEAUX[4]) + rect(200 + (s < 0 ? -33 : 7), 316, 26, 32, 5, '#fff') + pave(200 + (s < 0 ? -30 : 10), 322, 20, 6, 0, '#5C8DF0')).join(''),
  mainD: [276, 262, true, .2], visage: { bouche: 'grand' }, objet: OB.ballon(296, 282, 28) }));
ami('basketteur', () => perso({ peau: 3, cheveux: 'court', couleur: 'noir', manche: 'peau', jambes: 'peau', chaussures: '#fff',
  chapeau: path('M126,124 Q200,100 274,124 L274,138 Q200,114 126,138 Z', '#E0483E', 6),
  tenue: TENUES.haut('#F08A2E', { motif: path('M152,276 L248,276 L250,302 Q200,314 150,302 Z', '#F08A2E', 6) + ligne('M154,276 h92', 4, '#fff') + `<text x="200" y="262" text-anchor="middle" font-family="Fredoka One, sans-serif" font-size="30" fill="#fff" stroke="${T}" stroke-width="1.5">7</text>` }),
  mainG: [122, 270, false, -.2], mainD: [284, 176, false, .4], visage: { bouche: 'grand' }, objet: OB.basket(292, 146, 30) }));


ami('skieur', () => perso({ peau: 0, cheveux: 'cotes', couleur: 'blond', manche: '#5C8DF0', gants: '#E0483E', jambes: '#5C8DF0', chaussures: '#33272B', bottes: true,
  chapeau: CH.bonnet('#E0483E', '#fff', '#FFD23F') + rect(140, 86, 120, 30, 12, '#F08A2E', 6, { 'fill-opacity': .9 }) + ligne('M154,96 q16,-6 34,-2', 5, '#fff', { opacity: .7 }),
  tenue: TENUES.combi('#5C8DF0', { motif: path('M160,226 Q200,210 240,226 L238,246 Q200,256 162,246 Z', '#E0483E', 6) }),
  surCorps: path('M166,218 Q200,234 234,218 L236,236 Q200,250 164,236 Z', '#FFD23F', 6), mainD: [282, 250, true, .2], visage: { bouche: 'grand' },
  objet: path('M290,360 V96 q0,-22 12,-26 q10,4 6,26 V360 Z', '#F27CA8', 6) + path('M312,360 V96 q0,-22 12,-26 q10,4 6,26 V360 Z', '#F27CA8', 6) + pave(290, 240, 40, 12, 3, '#33272B') }));
ami('patineuse', () => perso({ peau: 1, cheveux: 'chignon', couleur: 'brun', manche: '#7FD0F0', gants: '#fff', jambes: '#FBD3DF', chaussures: '#fff',
  chapeau: ligne('M126,150 Q200,40 274,150', 8) + ligne('M126,150 Q200,40 274,150', 3, '#F27CA8') + circ(124, 156, 18, '#F27CA8', 6) + circ(276, 156, 18, '#F27CA8', 6),
  tenue: TENUES.robe('#7FD0F0', { motif: path('M132,312 Q200,332 268,312 L270,326 Q200,346 130,326 Z', '#fff', 6) + path('M182,220 Q200,234 218,220 L216,230 Q200,244 184,230 Z', '#fff', 5) }),
  pieds: deux(() => path('M163,336 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z', '#fff') + ligne('M146,368 h56 q6,0 6,-6', 5, '#8A93A8')),
  mainG: [112, 244, false, -.3], mainD: [288, 244, false, .3], visage: { yeux: 'joie' }, objet: etoile(318, 190, 8, '#fff', 3) + etoile(86, 200, 6, '#fff', 3) + etoile(330, 290, 6, '#fff', 3) }));
ami('judoka', () => perso({ peau: 2, cheveux: 'court', couleur: 'noir', manche: '#fff', jambes: '#fff', chaussures: PEAUX[2],
  tenue: TENUES.haut('#fff', { motif: ligne('M176,220 L214,282 M224,220 L190,270', 5) + pave(153, 278, 94, 13, 0, '#F08A2E') + ligne('M152,278 h96 M151,291 h98', 4) + path('M190,276 h20 v18 h-20 Z', '#F08A2E', 4) + ligne('M194,294 l-8,22 M206,294 l8,22', 9, T) + ligne('M194,294 l-8,22 M206,294 l8,22', 4, '#F08A2E') }),
  mainG: [150, 282, true, -1], mainD: [250, 282, true, 1], visage: { bouche: 'sourire' } }));
ami('gymnaste', () => perso({ peau: 0, cheveux: 'chignon', couleur: 'roux', manche: 'peau', jambes: 'peau', chaussures: '#F4F6FA',
  tenue: TENUES.haut('#7E57C2', { motif: etoile(200, 256, 15, '#FFD23F', 4) + path('M152,290 L248,290 L248,302 Q200,314 152,302 Z', '#7E57C2', 0) }),
  mainG: [112, 248, false, -.3], mainD: [286, 186, false, .4], visage: { yeux: 'joie', bouche: 'grand' },
  objet: ligne('M290,180 q30,-40 4,-70 q-30,-30 -60,-4 q-24,24 6,44 q30,16 50,-10 M290,180 L296,168', 12, T) + ligne('M290,180 q30,-40 4,-70 q-30,-30 -60,-4 q-24,24 6,44 q30,16 50,-10', 5, '#F27CA8') }));
ami('maitresse', () => perso({ peau: 3, cheveux: 'carre', couleur: 'noir', manche: '#3FA65A', jambes: 'peau', chaussures: '#E0483E',
  tenue: TENUES.robe('#F2C24B', { motif: path('M162,226 Q176,218 186,222 L178,300 L148,290 Z', '#3FA65A', 6) + path('M238,226 Q224,218 214,222 L222,300 L252,290 Z', '#3FA65A', 6) }),
  surVisage: lunettes('#E0483E'), mainG: [130, 264, true, -.2], mainD: [284, 218, false, .5],
  objet: OB.livre(120, 262, '#5C8DF0', -10) + circ(130, 266, 11, PEAUX[3], 6) + path('M292,180 q-22,-10 -22,12 q0,22 22,26 q22,-4 22,-26 q0,-22 -22,-12 Z', '#E0483E', 6) + ligne('M292,180 q2,-12 10,-14', 5, '#6B3F22') + path('M300,170 q12,-10 20,-2 q-10,8 -20,2 Z', '#3FA65A', 4) }));
ami('bibliothecaire', () => perso({ peau: 0, cheveux: 'meche', couleur: 'chatain', manche: '#E0A030', jambes: '#5C6B8A', chaussures: '#6B4A3A',
  tenue: TENUES.haut('#E0A030', { col: '#fff', motif: path('M200,232 l-14,-8 v16 Z', '#E0483E', 4) + path('M200,232 l14,-8 v16 Z', '#E0483E', 4) }), surVisage: lunettes(T, 16),
  mainG: [156, 300, true, -.4], mainD: [244, 300, true, .4],
  objet: rect(156, 276, 88, 22, 4, '#5C8DF0', 6) + rect(162, 254, 76, 22, 4, '#E0483E', 6) + rect(152, 232, 84, 22, 4, '#3FA65A', 6) + pave(166, 282, 30, 6, 2, '#fff') + pave(172, 260, 26, 6, 2, '#fff') + pave(162, 238, 30, 6, 2, '#fff') + circ(156, 300, 11, PEAUX[0], 6) + circ(244, 300, 11, PEAUX[0], 6) }));
ami('veterinaire', () => perso({ peau: 1, cheveux: 'queue', couleur: 'chatain', manche: '#fff', jambes: '#4FC3A1', chaussures: '#fff',
  tenue: TENUES.blouse('#fff', { dessous: '#4FC3A1' }), mainG: [168, 286, true, -.5], mainD: [232, 286, true, .5], visage: { yeux: 'joie' },
  objet: path('M170,250 l6,-22 l16,14 Z', '#F08A2E', 6) + path('M230,250 l-6,-22 l-16,14 Z', '#F08A2E', 6) + ell(200, 264, 34, 28, '#F08A2E', 6) + rond(188, 262, 4.5, T) + rond(212, 262, 4.5, T) + ovale(200, 274, 12, 9, '#FFF7EC') + path('M196,270 h8 l-4,5 Z', '#F27CA8', 2) + ligne('M192,278 q4,5 8,0 q4,5 8,0', 3) + circ(168, 286, 11, PEAUX[1], 6) + circ(232, 286, 11, PEAUX[1], 6) }));
ami('dentiste', () => perso({ peau: 2, cheveux: 'court', couleur: 'noir', manche: '#BFE9E0', jambes: '#4FC3A1', chaussures: '#fff',
  tenue: TENUES.blouse('#BFE9E0', { dessous: '#fff' }), mainG: [124, 250, true, -.2], mainD: [280, 250, true, .2], visage: { bouche: 'dents' },
  objet: path('M92,218 q0,-22 16,-22 q10,0 16,6 q6,-6 16,-6 q16,0 16,22 q0,16 -8,26 q-4,22 -12,22 q-6,0 -6,-16 q0,-8 -6,-8 q-6,0 -6,8 q0,16 -6,16 q-8,0 -12,-22 q-8,-10 -8,-26 Z', '#fff', 6) + rond(114, 222, 4, T) + rond(134, 222, 4, T) + ligne('M116,234 q8,7 16,0', 4)
    + tourne(rect(274, 150, 14, 110, 6, '#5C8DF0', 6) + rect(268, 100, 26, 52, 6, '#fff', 6) + ligne('M268,112 h26 M268,124 h26 M268,136 h26', 3, '#9AD8FF'), 16, 280, 250) }));
ami('coiffeuse', () => perso({ peau: 0, cheveux: 'boucles', couleur: 'rose', manche: '#33272B', jambes: '#33272B', chaussures: '#F27CA8',
  tenue: TENUES.tablier('#33272B', '#F4F6FA'), mainG: [120, 250, true, -.2], mainD: [282, 232, true, .3], visage: { yeux: 'cils' },
  objet: rect(90, 222, 60, 16, 5, '#19B5B0', 6) + [98, 108, 118, 128, 138].map(x => ligne(`M${x},238 v18`, 5, '#19B5B0')).join('') + ligne('M90,238 h60', 4)
    + tourne(ligne('M276,232 L262,170 M290,232 L304,170', 10, T) + ligne('M276,232 L262,170 M290,232 L304,170', 4, '#C9CCD6') + circ(272, 250, 12, 'none', 7, { stroke: '#E0483E' }) + circ(296, 250, 12, 'none', 7, { stroke: '#E0483E' }), 18, 284, 236) }));
ami('photographe', () => perso({ peau: 4, cheveux: 'court', couleur: 'noir', manche: '#F4F6FA', jambes: '#5C6B8A', chaussures: '#E0483E',
  tenue: TENUES.haut('#F4F6FA', { motif: path('M160,226 Q176,218 186,222 L184,304 Q166,306 152,302 Z', '#C9B37A', 6) + path('M240,226 Q224,218 214,222 L216,304 Q234,306 248,302 Z', '#C9B37A', 6) }),
  mainG: [158, 262, true, -.5], mainD: [242, 262, true, .5], visage: { yeux: 'clin', bouche: 'grand' },
  objet: ligne('M172,226 L176,246 M228,226 L224,246', 5) + rect(162, 240, 76, 50, 9, '#4A4A5A', 6) + rect(176, 230, 24, 14, 4, '#4A4A5A', 5) + circ(200, 266, 18, '#9AD8FF', 6) + circ(200, 266, 8, '#33272B', 0) + rond(195, 261, 4, '#fff') + rond(226, 250, 4, '#FFD23F') + circ(158, 268, 11, PEAUX[4], 6) + circ(242, 268, 11, PEAUX[4], 6) + etoile(262, 216, 12, '#fff', 3) + etoile(284, 240, 6, '#fff', 3) }));
ami('scientifique', () => perso({ peau: 1, cheveux: 'carre', couleur: 'roux', manche: '#fff', gants: '#7FB6F5', jambes: '#5C6B8A', chaussures: '#33272B',
  tenue: TENUES.blouse('#fff', { dessous: '#F27CA8' }), surVisage: lunettes('#19B5B0', 18), mainD: [282, 244, true, .3], visage: { bouche: 'o' },
  objet: path('M274,170 h24 v8 h-4 v26 l28,48 q4,12 -10,12 h-52 q-14,0 -10,-12 l28,-48 v-26 h-4 Z', '#E8F6FF', 6) + tache('M264,236 h44 l12,20 q2,6 -6,6 h-56 q-8,0 -6,-6 Z', '#7BD957') + circ(280, 248, 5, '#fff', 3) + circ(296, 242, 4, '#fff', 3) + circ(284, 150, 7, '#7BD957', 4) + circ(302, 130, 5, '#7BD957', 4) + circ(282, 244, 0, 'none') }));
ami('inventeur', () => perso({ peau: 0, cheveux: 'pics', couleur: 'blanc', manche: '#F4F6FA', jambes: '#6B4A3A', chaussures: '#33272B',
  tenue: TENUES.tablier('#A9713C', '#F4F6FA'), surVisage: lunettes(T, 18), mainG: [122, 256, true, -.2], mainD: [284, 206, false, .5], visage: { bouche: 'grand' },
  objet: OB.cle(120, 244, -24) + circ(122, 258, 11, PEAUX[0], 6) + path('M300,170 q-28,-6 -28,-34 q0,-28 28,-28 q28,0 28,28 q0,28 -28,34 Z', '#FFE98A', 6) + rect(288, 168, 24, 18, 4, '#C9CCD6', 5) + ligne('M292,146 l8,-16 l8,16', 4, '#F08A2E') + ligne('M300,92 v-14 M262,104 l-10,-10 M338,104 l10,-10 M254,136 h-14 M346,136 h14', 5, '#FFD23F') }));
ami('marin', () => perso({ peau: 0, cheveux: 'cotes', couleur: 'blond', manche: '#fff', jambes: '#2F3E63', chaussures: '#33272B',
  chapeau: path('M128,112 C126,70 160,54 200,54 C240,54 274,70 272,112 Q200,96 128,112 Z', '#fff') + path('M124,110 Q200,92 276,110 L274,126 Q200,108 126,126 Z', '#2F3E63') + circ(200, 50, 13, '#E0483E', 6),
  tenue: TENUES.haut('#fff', { motif: decoupe(CORPS, [236, 252, 268, 284, 300].map(y => ligne(`M140,${y} H260`, 7, '#2F5DA8')).join('')) + path(CORPS) }),
  surCorps: path('M176,220 Q200,236 224,220 L210,250 L200,240 L190,250 Z', '#E0483E', 6), mainG: [128, 260, true, -.2], mainD: [286, 212, false, .5], visage: { bouche: 'grand' },
  objet: circ(118, 270, 34, '#fff', 7) + circ(118, 270, 15, '#FFC53D', 6) + decoupe('M84,270 a34,34 0 1 0 68,0 a34,34 0 1 0 -68,0 Z M103,270 a15,15 0 1 1 30,0 a15,15 0 1 1 -30,0 Z', '') + [0, 90, 180, 270].map(a => tourne(pave(110, 236, 16, 19, 0, '#E0483E'), a, 118, 270)).join('') + circ(118, 270, 34, 'none', 7) + circ(118, 270, 15, 'none', 6) }));
ami('capitaine', () => perso({ peau: 3, cheveux: 'carre', couleur: 'noir', chapeau: CH.capitaine(), manche: '#2F3E63', jambes: '#fff', chaussures: '#33272B',
  tenue: TENUES.haut('#2F3E63', { col: '#fff', motif: [[186, 250], [214, 250], [186, 274], [214, 274]].map(([x, y]) => circ(x, y, 5, '#FFD23F', 3)).join('') + pave(158, 228, 22, 8, 2, '#FFD23F') + pave(220, 228, 22, 8, 2, '#FFD23F') }),
  mainG: [160, 286, true, -.6], mainD: [240, 286, true, .6], visage: { bouche: 'grand' },
  objet: [0, 45, 90, 135].map(a => tourne(ligne('M200,238 V342', 14, T) + ligne('M200,240 V340', 6, '#A9713C'), a, 200, 290)).join('') + circ(200, 290, 36, 'none', 18) + circ(200, 290, 36, 'none', 8, { stroke: '#A9713C' }) + circ(200, 290, 10, '#FFD23F', 5) + circ(160, 286, 11, PEAUX[3], 6) + circ(240, 286, 11, PEAUX[3], 6) }));
ami('ninja', () => perso({ peau: 1, cheveux: 'rien', manche: '#33384A', gants: '#33384A', jambes: '#33384A', chaussures: '#22232E',
  chapeau: path('M124,150 C124,96 160,78 200,78 C240,78 276,96 276,150 C276,196 240,222 200,222 C160,222 124,196 124,150 Z M138,140 Q200,124 262,140 L262,176 Q200,190 138,176 Z', '#33384A', 8, { 'fill-rule': 'evenodd' }) + path('M126,116 Q200,96 274,116 L274,132 Q200,112 126,132 Z', '#E0483E', 6) + path('M272,118 q30,-6 44,10 q-18,6 -30,0 q10,12 6,26 q-16,-8 -22,-24 Z', '#E0483E', 6),
  tenue: TENUES.haut('#33384A', { motif: pave(153, 274, 94, 13, 0, '#E0483E') + ligne('M152,274 h96 M151,287 h98', 4) + ligne('M178,222 L206,262 M222,222 L196,258', 5, '#22232E') }),
  mainG: [118, 236, false, -.4], mainD: [282, 262, true, .2], visage: { db: 60, bouche: 'petit', joue: '#33384A' }, objet: etoile(302, 250, 20, '#C9CCD6', 5, 9) }));
ami('mamie', () => perso({ peau: 0, cheveux: 'chignon', couleur: 'gris', manche: '#B79AE0', jambes: 'peau', chaussures: '#7E57C2',
  tenue: TENUES.robe('#B79AE0', { col: '#fff', motif: [[176, 262], [222, 252], [200, 290], [160, 300], [240, 296]].map(([x, y]) => rond(x, y, 5, '#fff') + rond(x, y, 2, '#FFD23F')).join('') }),
  surVisage: lunettes('#8A5A2E', 16), mainG: [156, 262, true, -.5], mainD: [244, 262, true, .5], visage: { yeux: 'joie' },
  objet: ligne('M150,236 L226,290 M250,236 L174,290', 8, T) + ligne('M150,236 L226,290 M250,236 L174,290', 3, '#E8C08A') + path('M172,262 h56 v40 q-28,10 -56,0 Z', '#F27CA8', 6) + ligne('M172,276 h56 M172,290 h56', 3, '#FBD3DF') + circ(280, 320, 22, '#F27CA8', 6) + ligne('M264,312 q16,-10 32,4 M262,326 q18,-8 36,2', 3, '#FBD3DF') + ligne('M228,300 Q250,330 262,322', 4, '#F27CA8') + circ(156, 264, 11, PEAUX[0], 6) + circ(244, 264, 11, PEAUX[0], 6) }));
ami('papi', () => perso({ peau: 1, cheveux: 'cotes', couleur: 'blanc', manche: '#3FA65A', jambes: '#8A6A4A', chaussures: '#6B4A3A',
  chapeau: path('M120,116 C112,66 164,50 204,52 C250,54 290,76 282,116 Q200,100 120,116 Z', '#8A93A8') + path('M122,114 Q170,104 210,108 Q200,128 150,132 Q112,136 122,114 Z', '#6B7388', 6),
  tenue: TENUES.haut('#F4F6FA', { motif: path('M160,226 Q176,218 188,222 L186,306 Q166,306 152,302 Z', '#3FA65A', 6) + path('M240,226 Q224,218 212,222 L214,306 Q234,306 248,302 Z', '#3FA65A', 6) + path('M200,232 l-12,-7 v14 Z', '#E0483E', 4) + path('M200,232 l12,-7 v14 Z', '#E0483E', 4) }),
  surVisage: lunettes(T, 15) + moustache('#F4F6FA'), visage: { bouche: 'grand', db: 27 }, mainD: [278, 262, true, .2],
  objet: path('M282,356 V250 q0,-22 20,-22 q18,0 18,18', 'none', 13) + path('M282,356 V250 q0,-22 20,-22 q18,0 18,18', 'none', 5, { stroke: '#A9713C' }) + circ(280, 268, 11, PEAUX[1], 6) }));
ami('bebe', () => perso({ peau: 0, cheveux: 'rien', manche: '#9AD8FF', jambes: '#9AD8FF', chaussures: '#9AD8FF',
  chapeau: path('M196,84 q-12,-26 6,-36 q20,2 14,22 q-8,-8 -14,-2 q4,8 -6,16 Z', '#E8A54B', 6),
  tenue: TENUES.combi('#9AD8FF', { motif: etoile(200, 262, 16, '#FFD23F', 4) }), mainG: [124, 262, false, -.3], mainD: [284, 222, false, .5],
  visage: { bouche: 'petit', db: 60 }, surVisage: circ(200, 180, 13, '#F27CA8', 6) + circ(200, 180, 5, '#FFD23F', 3) + path('M186,192 q14,12 28,0', 'none', 5),
  objet: ligne('M288,214 V188', 9, T) + ligne('M288,214 V188', 4, '#FFD23F') + circ(288, 168, 20, '#F27CA8', 6) + rond(282, 162, 4, '#fff') + rond(294, 174, 3.5, '#FFD23F') + ligne('M318,150 l8,-8 M322,170 h12 M312,134 l2,-12', 4) }));
ami('jongleuse', () => perso({ peau: 2, cheveux: 'couettes', couleur: 'brun', manche: '#F27CA8', jambes: '#7E57C2', chaussures: '#FFD23F',
  tenue: TENUES.haut('#F27CA8', { motif: decoupe(CORPS, [164, 188, 212, 236].map(x => ligne(`M${x},200 V320`, 10, '#FFD23F')).join('')) + path(CORPS) }),
  mainG: [116, 230, false, -.4], mainD: [284, 230, false, .4], visage: { yeux: 'joie', bouche: 'grand' },
  objet: circ(112, 208, 15, '#E0483E', 6) + circ(146, 40, 15, '#5C8DF0', 6) + circ(200, 22, 15, '#FFD23F', 6) + circ(254, 40, 15, '#3FA65A', 6) + circ(288, 208, 15, '#19B5B0', 6) }));
ami('acrobate', () => tourne(perso({ peau: 1, cheveux: 'court', couleur: 'blond', manche: 'peau', jambes: 'peau', chaussures: '#F4F6FA',
  tenue: TENUES.haut('#E0483E', { motif: etoile(200, 256, 15, '#FFD23F', 4) + path('M152,290 L248,290 L248,302 Q200,314 152,302 Z', '#E0483E', 0) }),
  mainG: [136, 58, false, -.25], mainD: [264, 58, false, .25], visage: { bouche: 'grand' } }), 180, 200, 206));


// ───────────────────────── LES PERSONNAGES DES CONTES, DES FÊTES ET D'AILLEURS ─────────────────────────
ami('sirene', () => perso({ peau: 1, cheveux: 'long', couleur: 'roux', manche: 'peau', pieds: '',
  bas: path('M200,344 C174,348 148,362 138,386 C166,390 190,380 200,364 C210,380 234,390 262,386 C252,362 226,348 200,344 Z', '#7FE0D8') + ligne('M172,372 L190,358 M228,372 L210,358', 4, '#19B5B0')
    + path('M150,278 Q200,292 250,278 C254,318 234,344 214,354 L186,354 C166,344 146,318 150,278 Z', '#19B5B0') + [[176, 302], [200, 306], [224, 302], [188, 322], [212, 322], [200, 338]].map(([x, y]) => ligne(`M${x - 9},${y} q9,10 18,0`, 3.5, '#7FE0D8')).join(''),
  tenue: TENUES.haut(PEAUX[1], { motif: path('M166,246 q4,-16 17,-16 q13,0 17,16 q-17,14 -34,0 Z', '#F27CA8', 5) + path('M200,246 q4,-16 17,-16 q13,0 17,16 q-17,14 -34,0 Z', '#F27CA8', 5) + ligne('M176,236 v12 M183,232 v16 M190,236 v12 M210,236 v12 M217,232 v16 M224,236 v12', 2.5, '#C94F7E') }),
  mainG: [122, 276, false, -.25], mainD: [286, 212, false, .5], visage: { yeux: 'cils', bouche: 'grand' }, chapeau: etoile(256, 104, 15, '#FFD23F', 5, 8) }));
ami('genie', () => perso({ peau: 3, cheveux: 'rien', manche: 'peau', pieds: '',
  bas: path('M156,290 Q200,306 244,290 C252,326 236,342 222,350 C206,358 214,376 236,380 C200,392 176,372 180,350 C150,340 150,312 156,290 Z', '#7FD0F0') + ligne('M182,318 q12,10 30,2 M196,344 q10,4 16,0', 4, '#fff', { opacity: .8 })
    + ell(262, 382, 34, 13, '#FFD23F', 6) + path('M292,378 q22,-14 34,-8 q-6,14 -30,18 Z', '#FFD23F', 6) + path('M234,376 q-18,-16 -6,-22', 'none', 6) + ell(262, 368, 14, 6, '#F2B53C', 5),
  chapeau: path('M124,122 C108,66 160,44 200,44 C240,44 292,66 276,122 Q200,100 124,122 Z', '#7E57C2') + ligne('M132,96 Q200,70 268,96 M146,70 Q200,52 254,70', 4, '#B79AE0') + circ(200, 92, 12, '#E0483E', 5) + path('M200,80 q-6,-34 10,-52 q14,22 2,52 Z', '#FFD23F', 5),
  tenue: TENUES.haut(PEAUX[3], { motif: path('M160,226 Q176,218 188,224 L184,290 Q166,296 153,290 Z', '#7E57C2', 6) + path('M240,226 Q224,218 212,224 L216,290 Q234,296 247,290 Z', '#7E57C2', 6) + pave(153, 282, 94, 12, 0, '#FFD23F') + ligne('M152,282 h96 M152,294 h96', 4) }),
  mainG: [150, 276, true, -1.1], mainD: [250, 276, true, 1.1], visage: { yeux: 'joie', bouche: 'grand' }, surVisage: path('M186,196 q14,16 28,0 q-6,26 -14,30 q-8,-4 -14,-30 Z', '#33272B', 5),
  objet: pave(140, 246, 18, 10, 3, '#FFD23F') + pave(242, 246, 18, 10, 3, '#FFD23F') + etoile(310, 300, 9, '#fff', 3) + etoile(96, 330, 7, '#fff', 3) }));
ami('chaperon-rouge', () => perso({ peau: 0, cheveux: 'frange', couleur: 'blond', manche: '#E0483E', jambes: '#fff', chaussures: '#33272B',
  derriere: CH.capuche('#E0483E') + cape('#E0483E'),
  tenue: TENUES.robe('#7FB6F5', { motif: path('M176,238 L224,238 L246,318 Q200,332 154,318 Z', '#fff', 6) }), surCorps: path('M178,222 q22,16 44,0 l-6,18 q-16,8 -32,0 Z', '#E0483E', 6) + circ(200, 236, 7, '#FFD23F', 4),
  mainD: [276, 262, true, .2], visage: { yeux: 'cils' },
  objet: OB.panier(292, 268, path('M266,270 q26,-26 52,0 Z', '#fff', 5) + ligne('M276,262 l8,8 M290,256 v12 M304,262 l-6,8', 3, '#E0483E')) }));
ami('pantin', () => perso({ peauC: '#F0CB94', cheveux: 'frange', couleur: 'noir', manche: '#F4F6FA', gants: '#F0CB94', jambes: '#F0CB94', chaussures: '#E0483E',
  fond: ligne('M112,214 L150,26 M288,214 L250,26 M200,70 V30', 3, '#8A6A4A') + tourne(rect(120, 14, 160, 16, 6, '#A9713C', 6), 0, 200, 22) + rect(192, 4, 16, 36, 6, '#A9713C', 6),
  tenue: TENUES.salopette('#3FA65A', '#F4F6FA'), surCorps: path('M200,230 l-18,-10 v20 Z', '#E0483E', 5) + path('M200,230 l18,-10 v20 Z', '#E0483E', 5) + circ(200, 230, 6, '#E0483E', 4),
  mainG: [112, 214, false, -.5], mainD: [288, 214, false, .5], visage: { joue: '#E8574E', jx: 12, jy: 12, bouche: 'grand' },
  surVisage: ligne('M186,194 V214 M214,194 V214', 3.5, '#A9713C') + ell(200, 168, 9, 8, '#E8A860', 5) + circ(164, 236, 7, '#C9A26A', 4) + circ(236, 236, 7, '#C9A26A', 4) }));
ami('pierrot', () => perso({ peauC: '#FDFBF7', cheveux: 'rien', chapeau: CH.bain('#33272B'), manche: '#FDFBF7', gants: '#FDFBF7', jambes: '#FDFBF7', chaussures: '#33272B',
  fond: path('M330,30 a44,44 0 1 0 30,76 a34,34 0 1 1 -30,-76 Z', '#FFD23F', 6) + etoile(300, 86, 9, '#FFD23F', 4),
  tenue: TENUES.combi('#FDFBF7', { motif: circ(200, 256, 9, '#33272B', 0) + circ(200, 286, 9, '#33272B', 0) }),
  surCorps: path('M146,228 q8,-18 24,-6 q8,-14 20,-4 q10,-12 20,0 q12,-10 20,4 q16,-12 24,6 q-8,18 -24,8 q-8,12 -20,4 q-10,10 -20,0 q-12,8 -20,-4 q-16,10 -24,-8 Z', '#FDFBF7', 6),
  mainG: [124, 280, false, -.25], mainD: [278, 186, false, .3], visage: { yeux: 'joie', joue: '#F9B7CE' } }));
ami('arlequin', () => { const los = (d) => decoupe(d, pave(120, 200, 160, 180, 0, '#FFD23F') + [0, 1, 2, 3, 4, 5, 6].map(i => [0, 1, 2, 3, 4].map(j => K.path(`M${152 + i * 16 + (j % 2) * 8},${212 + j * 22} l8,11 l-8,11 l-8,-11 Z`, ['#E0483E', '#3FA65A', '#5C8DF0'][(i + j) % 3], 1.5)).join('')).join(''));
  return perso({ peau: 1, cheveux: 'cotes', couleur: 'brun', chapeau: path('M104,112 Q130,58 200,52 Q270,58 296,112 Q250,94 200,100 Q150,94 104,112 Z', '#33272B') + circ(296, 108, 8, '#FFD23F', 4) + circ(104, 108, 8, '#FFD23F', 4),
    manche: '#E0483E', gants: '#fff', jambes: '#3FA65A', chaussures: '#33272B',
    tenue: { combi: true, corps: K.path(CORPS, '#FFD23F') + los(CORPS) + K.path(CORPS) },
    surCorps: path('M150,226 q8,-16 22,-6 q8,-14 20,-4 q8,-12 16,0 q12,-10 20,4 q14,-10 22,6 q-8,16 -22,8 q-8,12 -20,4 q-8,10 -16,0 q-12,8 -20,-4 q-14,8 -22,-8 Z', '#fff', 6),
    surVisage: masque('#33272B') + yeux(200, 158, 30, 8) + rond(203, 155, 3, '#fff') , mainG: [116, 240, false, -.4], mainD: [280, 250, true, .2], visage: { bouche: 'grand' },
    objet: tourne(rect(272, 150, 16, 112, 6, '#E8C08A', 6) + ligne('M280,160 v70', 3, '#A9713C'), 22, 280, 250) }); });
ami('marchand-de-sable', () => perso({ peau: 0, cheveux: 'cotes', couleur: 'blanc', chapeau: CH.nuit('#3B4A9B'), manche: '#3B4A9B', jambes: '#3B4A9B', chaussures: '#F2C24B',
  tenue: TENUES.robe('#3B4A9B', { motif: etoile(180, 262, 8, '#FFD23F', 0) + etoile(224, 284, 10, '#FFD23F', 0) + etoile(170, 304, 6, '#FFD23F', 0) + etoile(236, 252, 5, '#FFD23F', 0) + etoile(204, 312, 6, '#FFD23F', 0) }),
  surVisage: barbe('#F4F6FA'), visage: { yeux: 'joie', bouche: 'petit', db: 18 }, mainG: [130, 270, true, -.2], mainD: [284, 206, false, .5],
  objet: path('M92,262 q4,-18 22,-14 q20,-6 30,10 q14,30 -2,52 q-26,14 -48,-2 q-12,-24 -2,-46 Z', '#E8C08A', 6) + ligne('M108,252 q10,8 24,2', 5, '#8A5A2E') + [[300, 180, 5], [316, 200, 4], [296, 214, 3.5], [322, 228, 4], [306, 246, 3], [330, 258, 3.5], [312, 274, 3]].map(([x, y, r]) => rond(x, y, r, '#FFE98A')).join('') + etoile(326, 172, 9, '#FFD23F', 3) + etoile(338, 290, 7, '#FFD23F', 3) }));
ami('apicultrice', () => perso({ peau: 1, cheveux: 'carre', couleur: 'brun', manche: '#FDFBF7', gants: '#FFD23F', jambes: '#FDFBF7', chaussures: '#8A6A4A', bottes: true,
  tenue: TENUES.combi('#FDFBF7', { ceinture: '#C9CCD6' }), mainG: [124, 280, false, -.25], mainD: [276, 256, true, .2],
  chapeau: path('M112,112 L112,206 Q200,236 288,206 L288,112 Z', '#fff', 6, { 'fill-opacity': .22 }) + [130, 270].map(x => ligne(`M${x},118 V212`, 1.5, '#fff', { opacity: .8 })).join('') + ligne('M112,196 Q200,226 288,196', 1.5, '#fff', { opacity: .8 }) + ell(200, 108, 112, 22, '#F7E9C0') + path('M140,104 C136,60 166,46 200,46 C234,46 264,60 260,104 Q200,116 140,104 Z', '#F7E9C0'),
  objet: rect(264, 250, 50, 54, 10, '#F2A93C', 6) + rect(262, 240, 54, 16, 5, '#E0483E', 6) + pave(272, 268, 34, 20, 4, '#FFF7EC') + ligne('M272,268 h34 v20 h-34 Z', 3)
    + [[96, 150, -20], [322, 120, 14]].map(([x, y, a]) => tourne(ovale(x - 6, y - 12, 9, 6, '#fff', { stroke: T, 'stroke-width': 3 }) + ovale(x + 8, y - 12, 9, 6, '#fff', { stroke: T, 'stroke-width': 3 }) + ell(x, y, 15, 10, '#FFD23F', 4) + ligne(`M${x - 4},${y - 9} v18 M${x + 5},${y - 9} v18`, 4), a, x, y)).join('') }));
ami('berger', () => perso({ peau: 2, cheveux: 'cotes', couleur: 'noir', chapeau: CH.explorateur('#8A6A4A'), manche: '#C97B4A', jambes: '#6B4A3A', chaussures: '#33272B', bottes: true,
  tenue: TENUES.haut('#C97B4A', { motif: path('M160,226 Q176,218 188,224 L186,306 Q166,306 152,302 Z', '#FDFBF7', 6) + path('M240,226 Q224,218 212,224 L214,306 Q234,306 248,302 Z', '#FDFBF7', 6) + ligne('M158,250 q10,6 22,0 M156,276 q12,6 26,0 M220,250 q12,6 22,0 M218,276 q14,6 26,0', 3, '#C9CCD6') }),
  mainD: [278, 244, true, .2], visage: { bouche: 'grand' },
  objet: path('M282,370 V120 q0,-34 28,-34 q26,0 26,26 q0,16 -14,18', 'none', 14) + path('M282,370 V120 q0,-34 28,-34 q26,0 26,26 q0,16 -14,18', 'none', 6, { stroke: '#A9713C' }) + circ(280, 250, 11, PEAUX[2], 6)
    + [[80, 312, 20], [104, 296, 22], [128, 312, 20], [86, 338, 20], [122, 338, 20], [104, 324, 24]].map(([x, y, r]) => circ(x, y, r, '#FDFBF7', 6)).join('') + ovale(104, 322, 34, 30, '#FDFBF7') + ell(104, 318, 22, 20, '#4A3F45', 6) + rond(96, 314, 4, '#fff') + rond(112, 314, 4, '#fff') + rond(96, 314, 2, T) + rond(112, 314, 2, T) + ovale(104, 326, 5, 3.5, '#F48FA0') + ell(78, 308, 9, 6, '#4A3F45', 5) + ell(130, 308, 9, 6, '#4A3F45', 5) }));
ami('chef-d-orchestre', () => perso({ peau: 0, cheveux: 'pics', couleur: 'gris', manche: '#33272B', gants: '#fff', jambes: '#33272B', chaussures: '#22232E',
  derriere: path('M166,290 L150,346 L190,330 L200,300 L210,330 L250,346 L234,290 Z', '#33272B'),
  tenue: TENUES.haut('#33272B', { motif: path('M182,222 L200,290 L218,222 Z', '#fff', 5) + path('M200,234 l-16,-9 v18 Z', '#fff', 4) + path('M200,234 l16,-9 v18 Z', '#fff', 4) + rond(200, 256, 3, T) + rond(200, 272, 3, T) }),
  mainG: [116, 236, false, -.4], mainD: [284, 196, false, .4], visage: { yeux: 'joie', bouche: 'grand' },
  objet: ligne('M286,192 L330,120', 8, T) + ligne('M286,192 L330,120', 3.5, '#fff') + OB.notes(60, 150, '#7E57C2') + OB.notes(306, 60, '#E0483E') }));
ami('mecanicienne', () => perso({ peau: 3, cheveux: 'queue', couleur: 'noir', chapeau: CH.casquette('#E0483E'), manche: '#3F6FB5', jambes: '#3F6FB5', chaussures: '#33272B',
  tenue: TENUES.combi('#3F6FB5', { ceinture: '#2A4A7A', motif: rect(210, 240, 26, 16, 3, '#fff', 4) + ligne('M216,248 h14', 3, '#E0483E') }), surVisage: ovale(240, 182, 9, 5, '#5A5560', { opacity: .7 }),
  mainG: [124, 262, true, -.2], mainD: [276, 270, true, .2], visage: { bouche: 'grand' },
  objet: OB.cle(120, 250, -18) + circ(124, 264, 11, PEAUX[3], 6) + circ(308, 318, 44, '#33272B', 7) + circ(308, 318, 22, '#C9CCD6', 6) + rond(308, 318, 7, '#8A93A8') + [0, 60, 120, 180, 240, 300].map(a => rond(308 + 14 * Math.cos(a * Math.PI / 180), 318 + 14 * Math.sin(a * Math.PI / 180), 2.5, '#5A5560')).join('') + circ(276, 272, 11, PEAUX[3], 6) }));
ami('eboueur', () => perso({ peau: 1, cheveux: 'cotes', couleur: 'brun', chapeau: CH.casquette('#3FA65A'), manche: '#3FA65A', gants: '#F08A2E', jambes: '#3FA65A', chaussures: '#33272B',
  tenue: TENUES.haut('#3FA65A', { motif: path('M160,226 Q176,218 188,222 L186,306 Q166,306 152,302 Z', '#D8F040', 6) + path('M240,226 Q224,218 212,222 L214,306 Q234,306 248,302 Z', '#D8F040', 6) + pave(154, 262, 32, 9, 0, '#C9CCD6') + pave(214, 262, 32, 9, 0, '#C9CCD6') + pave(154, 284, 32, 9, 0, '#C9CCD6') + pave(214, 284, 32, 9, 0, '#C9CCD6') }),
  mainG: [116, 240, false, -.4], mainD: [270, 262, true, .2], visage: { bouche: 'grand' },
  objet: circ(292, 362, 12, '#33272B', 5) + path('M270,280 h72 l-8,82 h-56 Z', '#2E8F4A', 7) + rect(262, 262, 88, 20, 7, '#3FA65A', 7) + ligne('M290,296 v50 M306,296 v50 M322,296 v50', 4, '#1F6F36') + circ(270, 264, 11, '#F08A2E', 6) }));
ami('marchande-de-glaces', () => perso({ peau: 0, cheveux: 'couettes', couleur: 'roux', manche: '#fff', jambes: 'peau', chaussures: '#F27CA8',
  chapeau: path('M146,84 L160,52 Q200,40 240,52 L254,84 Q200,72 146,84 Z', '#fff') + ligne('M150,76 Q200,64 250,76', 7, '#F27CA8'),
  tenue: TENUES.robe('#fff', { motif: decoupe('M176,238 L224,238 L246,318 Q200,332 154,318 Z', pave(150, 230, 100, 110, 0, '#F9B7CE') + [164, 184, 204, 224, 244].map(x => ligne(`M${x},230 V336`, 8, '#fff')).join('')) + path('M176,238 L224,238 L246,318 Q200,332 154,318 Z') }),
  mainG: [118, 244, true, -.3], mainD: [284, 216, false, .5], visage: { yeux: 'joie', bouche: 'grand' },
  objet: path('M104,236 h30 l-15,48 Z', '#E8A54B', 5) + circ(119, 224, 19, '#F27CA8', 6) + rond(112, 216, 4, '#fff', { opacity: .7 }) + circ(118, 248, 11, PEAUX[0], 6)
    + path('M272,196 h32 l-16,50 Z', '#E8A54B', 5) + circ(288, 184, 19, '#8A5A2E', 6) + circ(288, 158, 17, '#FFF3C4', 6) + circ(288, 140, 6, '#E0483E', 4) }));
ami('surfeuse', () => perso({ peau: 2, cheveux: 'long', couleur: 'blond', manche: 'peau', jambes: 'peau', chaussures: PEAUX[2],
  fond: tourne(path('M300,50 C338,90 344,280 316,366 Q300,376 284,366 C256,280 262,90 300,50 Z', '#FFD23F') + path('M300,56 V370', 'none', 9, { stroke: '#F27CA8' }) + circ(300, 150, 13, '#F27CA8', 5) + rond(300, 150, 5, '#FFD23F'), 8, 300, 210),
  tenue: TENUES.haut('#19B5B0', { motif: ligne('M158,246 Q200,256 242,246', 7, '#F27CA8') + path('M152,280 L248,280 L250,302 Q200,314 150,302 Z', '#F27CA8', 6) }),
  mainG: [124, 280, false, -.25], mainD: [276, 250, true, .3], visage: { yeux: 'joie', bouche: 'grand' },
  chapeau: [0, 72, 144, 216, 288].map(a => circ(142 + 11 * Math.cos(a * Math.PI / 180), 108 + 11 * Math.sin(a * Math.PI / 180), 8.5, '#F27CA8', 4)).join('') + circ(142, 108, 6, '#FFD23F', 3) }));
ami('randonneuse', () => perso({ peau: 1, cheveux: 'tresses', couleur: 'brun', chapeau: CH.casquette('#F08A2E'), manche: '#E0483E', jambes: 'peau', chaussures: '#6B4A3A',
  fond: rect(140, 216, 120, 92, 20, '#3FA65A') + rect(150, 196, 100, 28, 14, '#7E57C2'),
  tenue: TENUES.haut('#E0483E', { motif: decoupe(CORPS, [176, 200, 224].map(x => ligne(`M${x},200 V320`, 3, '#fff')).join('') + [244, 268, 292].map(y => ligne(`M140,${y} H260`, 3, '#fff')).join('')) + path('M152,280 L248,280 L250,302 Q200,314 150,302 Z', '#C9B37A', 6) + ligne('M170,224 L166,280 M230,224 L234,280', 9, T) + ligne('M170,224 L166,280 M230,224 L234,280', 4, '#2E8F4A') }),
  bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 298, 24, 30, 4, PEAUX[1]) + rect(200 + (s < 0 ? -33 : 7), 324, 26, 24, 5, '#F4F6FA')).join(''),
  mainG: [130, 280, false, -.25], mainD: [280, 246, true, .2], visage: { bouche: 'grand' },
  objet: ligne('M284,372 L282,150', 12, T) + ligne('M284,372 L282,150', 5, '#A9713C') + circ(282, 248, 11, PEAUX[1], 6) }));


ami('pere-noel', () => perso({ peau: 0, cheveux: 'cotes', couleur: 'blanc', chapeau: CH.noel(), manche: '#E0483E', gants: '#fff', jambes: '#E0483E', chaussures: '#33272B', bottes: true,
  fond: path('M236,214 Q304,176 322,250 Q332,316 284,322 Q240,322 230,280 Z', '#B5793E') + ligne('M252,226 q30,-10 50,10', 5, '#8A5A2E') + rect(276, 178, 34, 30, 5, '#3FA65A', 6) + ligne('M293,178 v30 M276,193 h34', 5, '#FFD23F') + path('M256,206 V170 q0,-14 12,-14 q10,0 10,10', 'none', 11) + path('M256,206 V170 q0,-14 12,-14 q10,0 10,10', 'none', 5, { stroke: '#fff' }) + ligne('M256,196 l1,-8 M256,180 l2,-8 M262,158 l6,-2', 5, '#E0483E'),
  tenue: { combi: true, corps: K.path('M150,226 Q200,206 250,226 L262,306 Q200,322 138,306 Z', '#E0483E') + K.path('M188,220 h24 v92 h-24 Z', '#fff', 6) + pave(142, 272, 116, 16, 0, '#33272B') + ligne('M141,272 h118 M140,288 h120', 4) + rect(186, 268, 28, 24, 4, '#FFD23F', 5) + pave(194, 275, 12, 10, 2, '#33272B') + path('M138,298 Q200,316 262,298 L264,312 Q200,330 136,312 Z', '#fff', 6) },
  bas: [-1, 1].map(s => rect(200 + (s < 0 ? -34 : 8), 306, 26, 30, 6, '#E0483E')).join('') + rect(162, 312, 36, 13, 6, '#fff', 5) + rect(202, 312, 36, 13, 6, '#fff', 5),
  mainG: [114, 214, false, -.5], mainD: [262, 232, true, 1],
  visage: { yeux: 'joie', bouche: 'petit', db: 60, joue: '#F48FA0', jx: 13, jy: 9 },
  surVisage: path('M126,158 C118,236 162,270 200,270 C238,270 282,236 274,158 C268,176 252,188 236,188 Q218,176 200,184 Q182,176 164,188 C148,188 132,176 126,158 Z', '#fff') + ligne('M156,228 q8,10 18,4 M226,232 q10,6 18,-4 M190,250 q10,8 20,0', 4, '#D5DAE6')
    + path('M200,182 Q180,168 160,182 Q170,200 200,190 Q230,200 240,182 Q220,168 200,182 Z', '#fff', 6) + circ(200, 174, 10, '#F7A0A8', 5) + path('M190,196 q10,10 20,0 Z', '#8F2437', 4)
    + ligne('M158,140 q12,-8 24,-2 M218,138 q12,-6 24,2', 7, '#fff') + ligne('M158,140 q12,-8 24,-2 M218,138 q12,-6 24,2', 0, T) }));
ami('mere-noel', () => perso({ peau: 0, cheveux: 'chignon', couleur: 'blanc', manche: '#E0483E', jambes: '#fff', chaussures: '#33272B',
  chapeau: path('M178,58 q-16,-18 2,-30 q16,6 12,24 Z', '#3FA65A', 5) + path('M214,60 q20,-12 12,-32 q-18,0 -22,20 Z', '#3FA65A', 5) + circ(198, 56, 7, '#E0483E', 4) + circ(210, 62, 6, '#E0483E', 4),
  tenue: TENUES.robe('#E0483E', { motif: path('M178,240 L222,240 L242,312 Q200,324 158,312 Z', '#fff', 6) + path('M130,312 Q200,332 270,312 L272,328 Q200,348 128,328 Z', '#fff', 6) + path('M180,220 Q200,236 220,220 L218,232 Q200,246 182,232 Z', '#fff', 5) }),
  surVisage: lunettes('#C98B2E', 15), mainG: [152, 276, true, -.5], mainD: [248, 276, true, .5], visage: { yeux: 'joie' },
  objet: ell(200, 286, 66, 11, '#C9CCD6', 6) + [[168, 270], [200, 266], [232, 270]].map(([x, y]) => circ(x, y - 8, 9, '#C8793A', 5) + path(`M${x - 16},${y + 2} h32 l-4,14 h-24 Z`, '#C8793A', 5) + rond(x - 3, y - 9, 1.8, '#fff') + rond(x + 3, y - 9, 1.8, '#fff') + ligne(`M${x - 8},${y + 8} h16`, 2.5, '#fff')).join('') + circ(152, 284, 11, PEAUX[0], 6) + circ(248, 284, 11, PEAUX[0], 6) }));
ami('casse-noisette', () => perso({ peau: 0, cheveux: 'cotes', couleur: 'blanc', manche: '#E0483E', gants: '#fff', jambes: '#2F5DA8', chaussures: '#22232E', bottes: true,
  chapeau: path('M190,18 q-14,-26 10,-34 q24,8 10,34 Z', '#E0483E', 6) + rect(148, 14, 104, 96, 12, '#33272B') + pave(152, 86, 96, 16, 0, '#FFD23F') + ligne('M150,86 h100 M150,102 h100', 4) + circ(200, 54, 15, '#FFD23F', 5) + etoile(200, 54, 8, '#E0483E', 2),
  tenue: TENUES.haut('#E0483E', { ceinture: '#33272B', motif: [240, 258].map(y => ligne(`M176,${y} h48`, 6, '#FFD23F') + rond(176, y, 5, '#FFD23F') + rond(224, y, 5, '#FFD23F')).join('') }),
  surCorps: ell(160, 228, 22, 11, '#FFD23F', 6) + ell(240, 228, 22, 11, '#FFD23F', 6) + ligne('M146,234 v12 M156,238 v12 M166,238 v12 M244,238 v12 M254,238 v12 M234,238 v12', 4, '#F2B53C'),
  visage: { bouche: 'petit', db: 70, joue: '#E8574E', jx: 12, jy: 12 },
  surVisage: rect(174, 184, 52, 30, 6, '#fff', 6) + ligne('M187,184 v30 M200,184 v30 M213,184 v30 M174,199 h52', 3.5) + path('M200,180 Q178,164 156,178 Q168,194 200,186 Q232,194 244,178 Q222,164 200,180 Z', '#F4F6FA', 6) + ligne('M158,140 l22,4 M242,140 l-22,4', 7) + path('M174,214 h52 v14 q-26,18 -52,0 Z', '#F4F6FA', 6),
  mainG: [130, 288], mainD: [270, 288] }));
ami('vampire', () => perso({ peauC: '#E9E2F5', cheveux: 'meche', couleur: 'noir', manche: '#33272B', gants: '#E9E2F5', jambes: '#33272B', chaussures: '#22232E',
  derriere: path('M150,214 L112,150 L132,216 Q100,250 84,330 Q108,318 124,336 Q142,318 160,336 Q180,320 200,338 Q220,320 240,336 Q258,318 276,336 Q292,318 316,330 Q300,250 268,216 L288,150 L250,214 Z', '#33272B') + tache('M160,232 Q200,246 240,232 L270,316 Q200,330 130,316 Z', '#C62F3C'),
  chapeau: path('M186,112 L200,134 L214,112 Z', CHEVEUX.noir, 6),
  tenue: TENUES.haut('#3A3540', { motif: path('M182,222 L200,286 L218,222 Z', '#fff', 5) + path('M200,234 l-16,-9 v18 Z', '#C62F3C', 4) + path('M200,234 l16,-9 v18 Z', '#C62F3C', 4) + circ(200, 264, 7, '#FFD23F', 4) }),
  mainG: [118, 262, false, -.2], mainD: [282, 262, false, .2], visage: { bouche: 'grand', sb: 1.1 },
  surVisage: path('M190,180 l5,12 l5,-12 Z', '#fff', 3) + path('M200,180 l5,12 l5,-12 Z', '#fff', 3), oreilles: path('M128,146 l-22,-16 l8,34 Z', '#E9E2F5') + path('M272,146 l22,-16 l-8,34 Z', '#E9E2F5'), sansOreilles: true }));
ami('momie', () => perso({ peauC: '#F1E9D6', cheveux: 'rien', manche: '#F1E9D6', jambes: '#F1E9D6', chaussures: '#E3D8BE', sansOreilles: true,
  tenue: TENUES.combi('#F1E9D6', { motif: ligne('M156,244 Q200,256 244,240 M154,266 Q200,272 246,262 M153,286 Q200,296 247,284', 3.5, '#B8AB8A') }),
  sousVisage: path('M132,150 Q200,128 268,150 L266,180 Q200,196 134,180 Z', '#5A4A6A', 5),
  visage: { db: 58, bouche: 'petit', joue: '#F4B6BE', dj: 44 },
  surVisage: ligne('M130,128 Q200,108 270,128 M126,196 Q200,216 274,196 M142,102 Q200,86 258,102', 3.5, '#B8AB8A') + rond(170, 158, 11, '#fff') + rond(230, 158, 11, '#fff') + rond(172, 160, 5.5, T) + rond(232, 160, 5.5, T)
    + path('M270,120 q26,6 30,36 q-12,-4 -18,-16 q-2,14 -12,18 Z', '#F1E9D6', 5),
  mainG: [112, 250, false, -.1], mainD: [288, 236, false, .1],
  objet: path('M108,262 q-12,22 -4,44 q10,-8 12,-22 Z', '#F1E9D6', 5) + ligne('M176,300 v40 M224,304 v36', 3, '#B8AB8A') }));
ami('squelette', () => perso({ peauC: '#FDFBF7', cheveux: 'rien', manche: '#3A3540', gants: '#FDFBF7', jambes: '#3A3540', chaussures: '#22232E', sansOreilles: true, sansVisage: true,
  tenue: TENUES.combi('#3A3540', { motif: ligne('M200,232 V296', 7, '#FDFBF7') + ligne('M172,244 Q200,236 228,244 M168,262 Q200,254 232,262 M170,280 Q200,272 230,280', 6, '#FDFBF7') }),
  surVisage: ell(170, 152, 17, 20, T, 0) + ell(230, 152, 17, 20, T, 0) + rond(176, 146, 5, '#fff') + rond(236, 146, 5, '#fff') + path('M200,172 l-7,12 h14 Z', T, 3) + ligne('M170,200 Q200,212 230,200', 5) + ligne('M182,198 v12 M194,201 v12 M206,201 v12 M218,198 v12', 3.5) + ovale(150, 182, 9, 6, '#F9B7CE') + ovale(250, 182, 9, 6, '#F9B7CE'),
  bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 296, 24, 56, 8, '#3A3540') + ligne(`M${200 + (s < 0 ? -20 : 20)},306 V338`, 6, '#FDFBF7')).join(''),
  mainG: [116, 206, false, -.5], mainD: [286, 268, false, .3], objet: ligne('M146,226 L124,212 M256,244 L278,262', 5, '#FDFBF7') + OB.notes(300, 110, '#7E57C2') }));

// ───────────────────────── CEUX QUI NE SONT PAS DES ENFANTS ─────────────────────────
ami('fantome', () => path('M112,220 Q62,214 58,164 Q88,162 116,188 Z', '#FDFBF7') + path('M288,220 Q338,214 342,164 Q312,162 284,188 Z', '#FDFBF7')
  + path('M108,336 C92,200 106,62 200,62 C294,62 308,200 292,336 Q272,356 254,336 Q236,356 218,336 Q200,356 182,336 Q164,356 146,336 Q128,356 108,336 Z', '#FDFBF7')
  + tache('M262,110 C286,170 290,260 284,326 Q272,340 258,330 C270,250 272,170 262,110 Z', '#E6E1F2') + yeux(200, 170, 34, 15) + joues(200, 198, 56, 14, 9) + bouche(200, 206, 'grand', 1.3) + etoile(84, 96, 10, '#fff', 3) + etoile(322, 84, 7, '#fff', 3));
ami('extraterrestre', () => perso({ peauC: '#8FE06B', cheveux: 'rien', manche: '#B79AE0', jambes: '#B79AE0', chaussures: '#7E57C2', sansOreilles: true,
  oreilles: ligne('M160,92 Q150,56 138,40 M240,92 Q250,56 262,40', 12, T) + ligne('M160,92 Q150,56 138,40 M240,92 Q250,56 262,40', 5, '#8FE06B') + circ(136, 36, 13, '#FFD23F', 6) + circ(264, 36, 13, '#FFD23F', 6),
  tenue: TENUES.combi('#B79AE0', { ceinture: '#7E57C2', motif: circ(200, 250, 12, '#FFD23F', 4) + ell(200, 250, 22, 6, 'none', 4) }),
  visage: { r: 15, ecart: 33, bouche: 'grand', joue: '#5FC848', dj: 26, db: 30 }, surVisage: circ(200, 110, 9, T, 0) + rond(203, 107, 3, '#fff'),
  mainG: [124, 280, false, -.25], mainD: [286, 212, false, .5], objet: ell(92, 120, 26, 26, '#F08A2E', 6) + ell(92, 120, 42, 10, 'none', 5) + etoile(318, 130, 9, '#fff', 3) + etoile(338, 250, 6, '#fff', 3) }));
ami('yeti', () => path('M92,214 Q40,180 50,118 Q84,126 112,168 Z', '#FDFBF7') + path('M308,214 Q360,180 350,118 Q316,126 288,168 Z', '#FDFBF7') + ell(56, 122, 20, 18, '#BFE3F5', 6) + ell(344, 122, 20, 18, '#BFE3F5', 6)
  + path('M148,346 q-30,0 -30,20 q0,14 22,14 h36 q14,0 14,-14 Z', '#BFE3F5') + miroir(path('M148,346 q-30,0 -30,20 q0,14 22,14 h36 q14,0 14,-14 Z', '#BFE3F5'))
  + path('M200,40 L222,56 L246,46 L260,70 L286,74 L288,102 L310,118 L302,146 L318,172 L304,196 L316,226 L300,248 L306,280 L286,298 L282,330 L256,340 L240,362 L214,354 L200,368 L186,354 L160,362 L144,340 L118,330 L114,298 L94,280 L100,248 L84,226 L96,196 L82,172 L98,146 L90,118 L112,102 L114,74 L140,70 L154,46 L178,56 Z', '#FDFBF7')
  + path('M158,74 l-16,-30 l30,14 Z', '#9FB8D0', 6) + path('M242,74 l16,-30 l-30,14 Z', '#9FB8D0', 6)
  + ell(200, 160, 74, 62, '#BFE3F5') + yeux(200, 150, 30, 11) + joues(200, 172, 50, 12, 8) + path('M168,180 h64 a32,30 0 0 1 -64,0 Z', '#8F2437', 5) + path('M184,180 h12 v10 h-12 Z', '#fff', 3) + path('M204,180 h12 v10 h-12 Z', '#fff', 3) + ovale(200, 200, 14, 7, '#F77E93')
  + ell(200, 286, 50, 44, '#EEF4FA', 0) + ligne('M176,270 l8,8 l8,-8 M208,290 l8,8 l8,-8 M180,306 l8,8 l8,-8', 4, '#C9D6E4'));
ami('bonhomme-de-neige', () => ligne('M130,250 L70,206 M70,206 l-18,2 M70,206 l-4,-18 M270,250 L334,196 M334,196 l18,0 M334,196 l2,-18', 14, T) + ligne('M130,250 L70,206 M70,206 l-18,2 M70,206 l-4,-18 M270,250 L334,196 M334,196 l18,0 M334,196 l2,-18', 6, '#8A5A2E')
  + circ(200, 290, 84, '#FDFBF7') + tache('M252,226 a84,84 0 0 1 -20,142 a100,100 0 0 0 20,-142 Z', '#DDE8F5') + circ(200, 156, 64, '#FDFBF7') + tache('M240,106 a64,64 0 0 1 -12,108 a80,80 0 0 0 12,-108 Z', '#DDE8F5')
  + [262, 294, 326].map(y => circ(200, y, 8, '#33272B', 0)).join('')
  + path('M140,198 Q200,226 260,198 L262,220 Q200,250 138,220 Z', '#E0483E') + path('M232,222 l-4,62 l30,4 l-2,-66 Z', '#E0483E') + ligne('M232,264 l28,3 M160,214 l-2,18 M184,220 v18 M216,220 l2,18', 4, '#fff')
  + ell(200, 96, 86, 16, '#33272B') + path('M150,94 L148,30 Q200,18 252,30 L250,94 Q200,104 150,94 Z', '#33272B') + path('M149,72 Q200,84 251,72 L250,94 Q200,104 150,94 Z', '#3FA65A', 5) + circ(226, 82, 6, '#E0483E', 3) + circ(236, 88, 5, '#E0483E', 3)
  + yeux(200, 146, 26, 9) + joues(200, 172, 46, 12, 8) + path('M200,158 L250,170 L200,176 Z', '#F08A2E', 6) + [[166, 184], [180, 194], [198, 198], [216, 196], [232, 188]].map(([x, y]) => rond(x, y, 4, '#33272B')).join(''));
ami('epouvantail', () => perso({ peauC: '#F5DFA8', cheveux: 'rien', manche: '#3F8F5A', gants: '#F2C24B', jambes: '#5C6B8A', chaussures: '#F2C24B', sansOreilles: true,
  fond: rect(190, 200, 20, 190, 6, '#8A5A2E'),
  oreilles: [[122, 132, -20], [130, 150, -40], [278, 132, 20], [270, 150, 40]].map(([x, y, a]) => tourne(rect(x - 4, y - 22, 8, 30, 3, '#F2C24B', 4), a, x, y)).join(''),
  chapeau: path('M100,116 Q200,90 300,116 Q306,130 290,130 Q200,108 110,130 Q94,130 100,116 Z', '#A9713C') + path('M136,112 Q150,60 216,26 Q232,70 266,112 Q200,96 136,112 Z', '#A9713C') + rect(208, 62, 22, 20, 3, '#E0483E', 4) + ligne('M212,66 l14,12 M226,66 l-14,12', 2.5),
  tenue: TENUES.haut('#3F8F5A', { ceinture: '#8A5A2E', motif: rect(166, 240, 24, 22, 3, '#F08A2E', 4) + rect(214, 256, 20, 18, 3, '#5C8DF0', 4) + ligne('M170,244 h16 M170,256 h16 M218,260 h12', 2.5) }),
  mainG: [100, 244, false, 0], mainD: [300, 244, false, 0],
  visage: { bouche: 'sourire', sb: 1.4, joue: '#F08A2E' }, surVisage: path('M200,166 l-9,14 h18 Z', '#F08A2E', 4) + ligne('M178,176 v10 M188,182 v10 M212,182 v10 M222,176 v10', 3),
  objet: [[94, 232], [88, 244], [94, 256], [306, 232], [312, 244], [306, 256]].map(([x, y]) => ligne(`M${x < 200 ? 104 : 296},244 L${x - (x < 200 ? 10 : -10)},${y}`, 4, '#F2C24B')).join('') + ell(302, 214, 20, 15, '#33272B', 5) + circ(318, 200, 11, '#33272B', 5) + path('M328,198 l12,4 l-12,5 Z', '#FFD23F', 3) + rond(320, 197, 2.5, '#fff') + path('M286,216 l-18,8 l20,2 Z', '#33272B', 4) }));
ami('pain-d-epices', () => path('M200,198 C160,198 150,208 122,196 C96,184 70,196 68,220 C66,246 92,254 116,248 C132,244 146,250 150,262 C154,290 140,304 132,330 C124,356 140,378 162,376 C184,374 190,352 200,330 C210,352 216,374 238,376 C260,378 276,356 268,330 C260,304 246,290 250,262 C254,250 268,244 284,248 C308,254 334,246 332,220 C330,196 304,184 278,196 C250,208 240,198 200,198 Z', '#C8793A')
  + circ(200, 124, 78, '#C8793A') + ligne('M84,206 q8,10 2,22 M316,206 q-8,10 -2,22 M140,348 q12,-8 24,2 M236,350 q12,-10 24,-2', 7, '#fff')
  + rond(170, 118, 10, T) + rond(230, 118, 10, T) + rond(173, 114, 3.6, '#fff') + rond(233, 114, 3.6, '#fff') + joues(200, 140, 50, 12, 8, '#E8574E') + ligne('M172,150 Q200,176 228,150', 7, '#fff')
  + path('M200,214 l-22,-12 v24 Z', '#E0483E', 5) + path('M200,214 l22,-12 v24 Z', '#E0483E', 5) + circ(200, 214, 7, '#E0483E', 4) + circ(200, 248, 9, '#3FA65A', 5) + circ(200, 278, 9, '#fff', 5) + circ(200, 308, 9, '#E0483E', 5)
  + ligne('M150,72 q14,-18 34,-20 M250,72 q-14,-18 -34,-20', 6, '#fff'));
ami('chat-botte', () => perso({ peauC: '#F2A13E', cheveux: 'rien', manche: '#2F5DA8', gants: '#FDFBF7', jambes: '#F2A13E', chaussures: '#8A5A2E', sansOreilles: true,
  derriere: path('M240,300 q60,10 70,-40 q4,-26 -18,-28 q-16,2 -10,18 q10,30 -44,28 Z', '#F2A13E') + cape('#E0483E'),
  oreilles: path('M130,112 L122,58 L170,84 Z', '#F2A13E') + path('M270,112 L278,58 L230,84 Z', '#F2A13E'),
  chapeau: path('M246,70 q40,-50 78,-36 q-10,40 -62,52 Z', '#fff', 6) + ligne('M256,74 q30,-22 56,-32', 3, '#C9CCD6') + path('M92,108 Q200,70 308,108 Q314,124 296,122 Q200,96 104,122 Q86,124 92,108 Z', '#6B4A3A') + path('M140,102 C138,60 168,48 200,48 C232,48 262,60 260,102 Q200,88 140,102 Z', '#6B4A3A') + ligne('M142,92 Q200,78 258,92', 7, '#FFD23F'),
  tenue: TENUES.haut('#2F5DA8', { ceinture: '#33272B', col: '#fff' }),
  pieds: deux(() => path('M160,318 h40 v30 q0,16 -12,16 h-32 q-14,0 -14,-12 q0,-12 16,-12 Z', '#8A5A2E') + path('M154,306 h50 v16 h-50 Z', '#A9713C', 6)),
  sousVisage: ovale(200, 178, 40, 28, '#FDFBF7') + ligne('M176,112 l6,16 M200,108 v18 M224,112 l-6,16', 5, '#C9742A'),
  visage: { bouche: 'chat', db: 24, joue: '#F48FA0' }, surVisage: path('M192,170 h16 l-8,9 Z', '#F27CA8', 3) + ligne('M150,176 l-34,-6 M150,186 l-34,6 M250,176 l34,-6 M250,186 l34,6', 3),
  mainG: [150, 280, true, -1.1], mainD: [286, 214, false, .5] }));


// ───────────────────────── LES BÊTES ─────────────────────────
// Une bête assise, de face : un corps en poire, une grosse tête ronde, et ce qui change de l'une à l'autre
// (oreilles, queue, masque sur la tête, museau, ce qu'elle tient).
const CORPS_BETE = 'M130,300 C126,240 160,216 200,216 C240,216 274,240 270,300 C270,350 240,366 200,366 C160,366 130,350 130,300 Z';
function bete(o) {
  const c = o.c, c2 = o.c2 || clair(c, .6), ty = o.ty ?? 138, trx = o.trx ?? 98, try_ = o.try ?? 84, ey = ty + (o.dy ?? 4), ec = o.ecart ?? 40;
  return (o.fond || '') + (o.queue || '')
    + forme(CORPS_BETE, c, (o.sansVentre ? '' : ovale(200, 306, 42, 48, c2)) + (o.surCorps || ''))
    + deux(() => ell(158, 358, 30, 17, o.pied || c))
    + (o.sansBras ? '' : deux(() => path('M142,254 C118,268 116,304 132,316 C146,318 153,300 151,276 Z', o.bras || c)))
    + (o.oreilles || '')
    + forme(dEll(200, ty, trx, try_), c, o.masque || '')
    + (o.sousVisage || '')
    + (o.sansVisage ? '' : yeux(200, ey, ec, o.r ?? 11, o.yeux) + joues(200, ey + 24, ec + 22, 13, 8, o.joue))
    + (o.museau || '') + (o.objet || '');
}
const pm = (y, c2, rx = 36, ry = 27) => ovale(200, y + 8, rx, ry, c2);                    // la tache claire du museau (à mettre dans « masque »)
const nez = (y, c = T, b = 'chat') => ovale(200, y - 4, 12, 9, c) + rond(204, y - 7, 3, '#fff', { opacity: .6 }) + ligne(`M200,${y + 5} v8`, 4) + bouche(200, y + 13, b, 1);

ami('loup', () => bete({ c: '#8E97AB', c2: '#F4F5F9',
  queue: path('M256,330 C316,338 354,300 338,242 C322,262 300,272 272,282 Z', '#8E97AB'),
  oreilles: deux(() => path('M122,106 L104,20 L178,66 Z', '#8E97AB') + tache('M128,88 L118,46 L156,70 Z', '#F9B7CE')),
  masque: tache('M96,152 C130,126 164,150 200,176 C236,150 270,126 304,152 L304,230 L96,230 Z', '#F4F5F9'), museau: nez(172),
  objet: path('M318,40 a36,36 0 1 0 26,62 a28,28 0 1 1 -26,-62 Z', '#FFD23F', 6) }));
ami('raton-laveur', () => bete({ c: '#9AA0AE', c2: '#F4F5F9',
  queue: forme('M250,326 C310,342 358,306 342,244 C330,228 308,234 306,254 C310,284 292,298 262,292 Z', '#9AA0AE', ligne('M298,244 L352,262 M290,276 L346,302 M266,294 L316,334', 14, '#55525E')),
  oreilles: deux(() => circ(126, 72, 28, '#9AA0AE') + rond(126, 72, 13, '#55525E')),
  masque: pm(172, '#F4F5F9', 40, 30) + deux(() => tache('M98,158 C104,118 164,108 190,138 C188,168 150,184 108,178 Z', '#55525E')) + tache('M176,70 Q200,60 224,70 L212,128 Q200,134 188,128 Z', '#55525E'),
  sousVisage: rond(160, 142, 16, '#fff') + rond(240, 142, 16, '#fff'), museau: nez(172) }));
ami('hamster', () => bete({ c: '#F2B25C', c2: '#FFF3DC', trx: 104, sansBras: true,
  oreilles: deux(() => circ(122, 70, 25, '#F2B25C') + rond(122, 70, 12, '#F9B7CE')),
  masque: tache('M90,166 C120,128 170,150 200,172 C230,150 280,128 310,166 L310,230 L90,230 Z', '#FFF3DC'),
  museau: ovale(200, 166, 9, 7, '#F27CA8') + ligne('M200,172 v6', 4) + bouche(200, 178, 'chat', .9) + path('M194,186 h12 v9 h-12 Z', '#fff', 3),
  objet: forme('M200,232 C182,252 182,280 200,298 C218,280 218,252 200,232 Z', '#55525E', ligne('M200,236 V294 M190,250 V284 M210,250 V284', 3.5, '#F4F5F9')) + circ(180, 272, 11, '#F2B25C', 6) + circ(220, 272, 11, '#F2B25C', 6) }));
ami('ours-polaire', () => bete({ c: '#FDFBF7', c2: '#E6F0FA', pied: '#FDFBF7',
  oreilles: deux(() => circ(120, 72, 27, '#FDFBF7') + rond(120, 72, 12, '#C9D9EC')), masque: pm(170, '#E6F0FA'), museau: nez(170),
  objet: path('M140,216 Q200,244 260,216 L264,240 Q200,270 136,240 Z', '#3FA7E0') + path('M226,246 l-6,58 l30,4 l0,-62 Z', '#3FA7E0') + ligne('M222,288 l28,4 M160,232 l-2,16 M186,238 v16 M214,238 l2,16', 4, '#fff') }));
ami('gorille', () => bete({ c: '#57525E', c2: '#8D8894',
  oreilles: deux(() => circ(106, 142, 19, '#8D8894')),
  masque: tache('M126,150 C124,104 172,100 200,118 C228,100 276,104 274,150 C288,196 250,222 200,222 C150,222 112,196 126,150 Z', '#8D8894') + ovale(200, 186, 44, 28, '#A9A4B0'),
  museau: rond(189, 174, 4.5, T) + rond(211, 174, 4.5, T) + bouche(200, 190, 'sourire', 1.2) + ligne('M150,116 q14,-8 26,0 M224,116 q12,-8 26,0', 6),
  objet: path('M88,250 C92,294 124,316 162,310 C134,298 116,274 110,244 Z', '#FFD23F', 6) + ligne('M88,250 l10,-9', 7) }));
ami('paresseux', () => bete({ c: '#B59A7A', c2: '#EAD9BE', sansBras: true,
  fond: path('M24,40 Q200,14 376,40 L376,62 Q200,36 24,62 Z', '#8A5A2E') + path('M318,34 q30,-34 54,-12 q-20,22 -54,12 Z', '#5DBB63', 6) + path('M84,36 q-26,-34 -52,-10 q22,22 52,10 Z', '#5DBB63', 6),
  queue: deux(() => ligne('M148,252 C92,222 78,120 92,52', 34, T) + ligne('M148,252 C92,222 78,120 92,52', 22, '#B59A7A') + ligne('M82,40 v-16 M92,38 v-18 M102,40 v-16', 5, '#F4F5F9')),
  masque: ovale(200, 148, 80, 62, '#F3E6CF') + deux(() => tache('M124,176 C132,140 160,124 184,134 C178,152 158,170 124,176 Z', '#7A5F48')),
  museau: ovale(200, 162, 11, 8, '#4A3A30') + bouche(200, 174, 'sourire', 1.3) }));
ami('taupe', () => bete({ c: '#6A5A66', c2: '#8A7A86', r: 6.5, ecart: 34, sansBras: true,
  masque: ovale(200, 180, 34, 26, '#F4C7CF'),
  museau: ovale(200, 164, 15, 11, '#F27CA8') + rond(205, 160, 3.5, '#fff', { opacity: .7 }) + bouche(200, 184, 'sourire', .9) + ligne('M160,176 l-30,-6 M160,186 l-30,6 M240,176 l30,-6 M240,186 l30,6', 3),
  objet: path('M52,378 C70,318 130,298 200,298 C270,298 330,318 348,378 Z', '#9A6B3E') + ligne('M110,340 q10,-8 20,0 M250,330 q10,-8 20,0 M180,352 q10,-8 20,0 M290,360 q8,-6 16,0', 5, '#7A5230')
    + deux(() => path('M150,292 C124,280 100,290 98,310 C110,326 140,322 156,306 Z', '#F4C7CF') + ligne('M104,304 l-12,-6 M108,314 l-14,2 M116,322 l-10,10', 5)) }));
ami('chauve-souris', () => bete({ c: '#7A63B8', c2: '#B9A6E8', sansBras: true,
  fond: deux(() => path('M150,236 C110,186 60,180 18,202 C38,220 42,246 38,270 C58,256 76,258 88,276 C98,258 116,258 130,274 C134,292 146,300 150,300 Z', '#5A468F') + ligne('M148,240 L38,270 M148,246 L88,276', 4, '#42316E')),
  oreilles: deux(() => path('M126,110 L98,16 L186,66 Z', '#7A63B8') + tache('M130,92 L114,44 L162,72 Z', '#F9B7CE')),
  museau: ovale(200, 170, 8, 6, T) + bouche(200, 180, 'grand', .9) + path('M189,180 l4,9 l4,-9 Z', '#fff', 2.5) + path('M203,180 l4,9 l4,-9 Z', '#fff', 2.5),
  objet: etoile(60, 80, 10, '#FFD23F', 4) + etoile(340, 60, 8, '#FFD23F', 4) }));
ami('rhinoceros', () => bete({ c: '#9FAEC4', c2: '#C9D4E4', ecart: 48,
  oreilles: deux(() => path('M122,88 C98,60 102,30 120,24 C142,36 152,62 150,84 Z', '#9FAEC4') + tache('M124,74 C112,58 114,44 122,40 C132,50 138,62 138,72 Z', '#F9B7CE')),
  masque: ovale(200, 192, 58, 34, '#C9D4E4'),
  museau: rond(180, 200, 4.5, T) + rond(220, 200, 4.5, T) + ligne('M184,212 q16,8 32,0', 5) + path('M176,176 C180,130 194,100 204,80 C216,110 224,140 224,176 Q200,188 176,176 Z', '#FDF6E3') + ligne('M190,150 q10,6 22,0', 3.5, '#D9CDAE') }));
ami('morse', () => bete({ c: '#B0785A', c2: '#D9A584', ecart: 46, dy: -4,
  museau: deux(() => path('M176,200 C168,236 172,262 186,278 C194,256 194,226 192,202 Z', '#FDFBF7', 6)) + deux(() => ell(174, 182, 32, 25, '#E8C3A6', 6)) + [[160, 176], [174, 172], [188, 178], [164, 190], [180, 190]].map(([x, y]) => rond(x, y, 2.6, T) + rond(400 - x, y, 2.6, T)).join('') + ovale(200, 160, 14, 10, T) + rond(205, 157, 3, '#fff', { opacity: .6 }) }));
ami('cheval', () => bete({ c: '#B9774A', c2: '#E9C9A6', trx: 88, try: 90, ty: 134,
  queue: path('M260,300 C322,288 344,330 328,374 C306,372 296,352 286,340 C280,330 270,324 262,320 Z', '#5A3A28'),
  oreilles: path('M270,84 C314,108 320,172 300,226 C290,204 282,184 268,172 Z', '#5A3A28') + deux(() => path('M140,74 L128,14 L178,52 Z', '#B9774A') + tache('M144,62 L138,32 L162,52 Z', '#F9B7CE')),
  masque: ovale(200, 200, 66, 44, '#E9C9A6') + tache('M186,40 Q200,34 214,40 L218,150 Q200,162 182,150 Z', '#FDFBF7'),
  museau: rond(180, 198, 5, T) + rond(220, 198, 5, T) + bouche(200, 206, 'sourire', 1.2) + path('M172,52 C174,26 226,26 228,52 C246,62 240,88 224,96 C216,78 208,72 200,72 C192,72 184,78 176,96 C160,88 154,62 172,52 Z', '#5A3A28') }));
ami('triceratops', () => bete({ c: '#55B8A6', c2: '#C4EEDD',
  queue: path('M256,326 C310,340 352,328 372,296 C342,298 320,292 298,280 Z', '#55B8A6'),
  oreilles: path('M96,160 C56,96 96,14 200,10 C304,14 344,96 304,160 Z', '#3E9C8C') + [[86, 96], [112, 48], [160, 20], [240, 20], [288, 48], [314, 96]].map(([x, y]) => circ(x, y, 12, '#F2C24B', 5)).join(''),
  museau: path('M168,178 Q200,160 232,178 Q228,214 200,220 Q172,214 168,178 Z', '#F2D28A', 6) + rond(190, 196, 3.5, T) + rond(210, 196, 3.5, T) + ligne('M186,208 q14,7 28,0', 4)
    + deux(() => path('M146,108 C138,72 142,48 152,32 C164,54 172,78 174,104 Z', '#FDF6E3')) + path('M186,172 Q200,126 214,172 Q200,180 186,172 Z', '#FDF6E3', 6) }));
ami('mammouth', () => bete({ c: '#9A6B4A', c2: '#B98A64', ecart: 52, dy: -6,
  oreilles: deux(() => ell(100, 150, 34, 46, '#9A6B4A') + ovale(100, 152, 17, 28, '#D9A584')),
  museau: deux(() => path('M160,190 C124,226 112,268 150,296 C150,266 160,238 180,214 Z', '#FDFBF7', 6))
    + path('M178,156 C174,220 180,262 200,280 C218,292 240,280 234,260 C228,250 216,254 214,262 C204,240 222,200 222,156 Z', '#9A6B4A') + ligne('M182,196 h36 M184,222 h28 M190,246 h18', 4, '#7A5236')
    + path('M150,70 C156,34 186,24 200,44 C214,24 244,34 250,70 C234,60 216,62 200,74 C184,62 166,60 150,70 Z', '#6B4A32') }));
ami('lapin-de-paques', () => bete({ c: '#FDFBF7', c2: '#FBE3EA', pied: '#FDFBF7', sansBras: true,
  oreilles: deux(() => path('M152,84 C122,44 118,2 142,-6 C168,2 178,44 176,78 Z', '#FDFBF7') + tache('M152,66 C136,40 134,14 144,8 C158,16 164,44 164,64 Z', '#F9B7CE')),
  museau: ovale(200, 164, 9, 7, '#F27CA8') + ligne('M200,170 v6', 4) + bouche(200, 176, 'chat', .9) + path('M194,184 h12 v9 h-12 Z', '#fff', 3),
  objet: path('M128,292 C128,224 272,224 272,292', 'none', 14) + ligne('M128,292 C128,224 272,224 272,292', 6, '#D9A066')
    + ell(160, 292, 20, 26, '#F27CA8', 6) + ell(200, 284, 21, 28, '#5CC8F0', 6) + ell(240, 292, 20, 26, '#FFD23F', 6) + ligne('M186,276 q14,8 28,0 M188,290 q12,8 24,0', 4, '#fff') + rond(156, 284, 4, '#fff') + rond(166, 296, 4, '#fff') + rond(236, 284, 4, '#fff') + rond(246, 298, 4, '#fff')
    + forme('M116,298 h168 l-16,68 h-136 Z', '#D9A066', ligne('M116,318 h168 M120,340 h160 M150,298 l10,68 M200,298 v68 M250,298 l-10,68', 4, '#B5793E')) + circ(120, 300, 13, '#FDFBF7', 6) + circ(280, 300, 13, '#FDFBF7', 6)
    + path('M200,228 l-20,-11 v22 Z', '#3FA65A', 5) + path('M200,228 l20,-11 v22 Z', '#3FA65A', 5) + circ(200, 228, 7, '#3FA65A', 4) }));


// le trait épais d'un cou, d'une queue, d'un serpent : un gros trait sombre, puis sa couleur par-dessus
const tuyau = (d, l, c, x) => ligne(d, l + 12, T) + ligne(d, l, c) + (x || '');
// un œil seul (les bêtes vues de côté)
const oeil = (x, y, r = 10) => rond(x, y, r, T) + rond(x + r * .32, y - r * .36, r * .36, '#fff') + rond(x - r * .36, y + r * .34, r * .17, '#fff');
const joue = (x, y, c = '#F48FA0') => ovale(x, y, 12, 8, c, { opacity: .85 });

ami('lama', () => { const c = '#FBF3E4';
  return deux(() => rect(150, 310, 28, 62, 10, c) + rect(150, 352, 28, 20, 6, '#8A6A4A'))
    + path('M120,300 C100,290 102,260 124,254 C120,230 146,220 164,232 C180,216 220,216 236,232 C254,220 280,230 276,254 C298,260 300,290 280,300 C288,324 262,338 244,326 C226,342 174,342 156,326 C138,338 112,324 120,300 Z', c)
    + forme('M146,244 Q200,228 254,244 L260,296 Q200,310 140,296 Z', '#E0483E', ligne('M140,262 Q200,248 260,262', 9, '#FFD23F') + ligne('M140,280 Q200,266 260,280', 9, '#3FA7E0'))
    + [[146, 300, '#3FA65A'], [173, 305, '#FFD23F'], [200, 307, '#F27CA8'], [227, 305, '#3FA7E0'], [254, 300, '#F08A2E']].map(([x, y, k]) => circ(x, y, 8, k, 5)).join('')
    + path('M168,246 C162,206 164,176 170,150 L230,150 C236,176 238,206 232,246 Q200,258 168,246 Z', c)
    + deux(() => path('M160,66 C142,36 146,8 160,0 C176,10 184,38 182,64 Z', c) + tache('M162,56 C152,36 154,20 160,14 C170,24 174,40 174,54 Z', '#F9B7CE'))
    + ell(200, 106, 68, 60, c) + path('M168,54 C172,34 192,30 200,42 C208,30 228,34 232,54 C216,46 184,46 168,54 Z', c)
    + ovale(200, 130, 32, 24, '#F1DFC4') + yeux(200, 104, 32, 9.5) + joues(200, 124, 50, 11, 7) + ovale(200, 120, 9, 6, '#8A6A4A') + ligne('M200,126 v6', 4) + bouche(200, 132, 'chat', .9); });
ami('diplodocus', () => { const c = '#7BC96F', f = '#5EAE58';
  return path('M112,248 C60,246 28,290 12,344 C52,332 92,318 130,308 Z', c)
    + rect(140, 296, 36, 72, 13, f) + rect(232, 296, 36, 72, 13, f)
    + forme('M96,268 C96,218 150,198 200,204 C238,208 254,190 258,150 C262,112 274,92 298,82 L344,118 C322,124 314,140 310,166 C304,220 300,252 290,282 C276,332 108,336 96,268 Z', c, ovale(190, 318, 96, 34, '#D9F2B4') + [[150, 226], [186, 218], [224, 230], [262, 170], [270, 128]].map(([x, y]) => rond(x, y, 10, f)).join(''))
    + rect(108, 304, 38, 70, 13, c) + rect(200, 304, 38, 70, 13, c) + ligne('M116,368 v-8 M127,368 v-8 M138,368 v-8 M208,368 v-8 M219,368 v-8 M230,368 v-8', 4, '#fff')
    + ell(326, 80, 50, 40, c) + yeux(330, 74, 17, 8.5) + joues(330, 92, 32, 10, 6) + bouche(332, 92, 'sourire', .9) + rond(356, 64, 2.5, T) + rond(366, 68, 2.5, T); });
ami('cameleon', () => { const c = '#6CC24A', c2 = '#B7E36A';
  return path('M14,306 Q200,284 386,306 L386,328 Q200,306 14,328 Z', '#8A5A2E') + path('M330,300 q30,-36 56,-14 q-20,24 -56,14 Z', '#5DBB63', 6)
    + tuyau('M280,250 C350,252 376,198 342,172 C316,154 288,176 298,202 C306,220 328,216 328,202', 20, c)
    + path('M150,276 L138,306 L166,306 Z', c, 6) + path('M236,280 L228,308 L256,308 Z', c, 6)
    + forme('M92,214 C98,150 172,118 242,148 C292,170 312,222 296,262 C280,296 180,296 132,280 C102,270 88,248 92,214 Z', c, ligne('M176,120 L164,300 M222,130 L212,300 M266,150 L256,300', 16, c2) + [[190, 170], [240, 190], [200, 240], [246, 250], [150, 200]].map(([x, y]) => rond(x, y, 7, '#FFD23F')).join(''))
    + path('M40,214 C40,172 76,140 118,138 C128,112 150,106 158,126 C172,160 170,214 152,244 C122,268 62,262 40,240 Z', c)
    + circ(98, 190, 31, c2) + rond(98, 190, 15, T) + rond(103, 184, 5.5, '#fff') + rond(93, 196, 2.6, '#fff') + joue(132, 226) + ligne('M44,230 Q84,248 128,240', 5)
    + ligne('M42,228 C22,220 16,200 26,182', 7, '#F27CA8') + circ(27, 178, 8, '#F27CA8', 4) + ell(30, 146, 9, 7, '#3A3540', 3) + path('M24,140 q-12,-14 -2,-18 q8,6 4,16 Z', '#DDF3FB', 3) + path('M34,140 q10,-16 2,-20 q-8,6 -4,18 Z', '#DDF3FB', 3); });
ami('serpent', () => { const c = '#5DBB63', d = 'M330,340 C250,372 110,372 84,318 C62,268 130,246 200,248 C270,250 322,232 314,184 C308,150 272,136 240,138';
  return tuyau(d, 52, c) + ligne(d, 16, '#FFE27A', { 'stroke-dasharray': '1 40' }) + path('M330,318 q36,4 50,30 q-30,10 -52,-8 Z', c, 6)
    + ligne('M150,112 C120,106 104,90 96,76 M150,112 C124,120 100,118 84,110', 5, '#E0483E')
    + ell(214, 120, 64, 52, c) + ovale(214, 142, 40, 22, '#C9EBA6') + yeux(214, 112, 28, 10) + joues(214, 134, 46, 11, 7) + bouche(214, 136, 'sourire', 1) + rond(206, 124, 2.5, T) + rond(222, 124, 2.5, T); });
ami('hippocampe', () => { const c = '#F9A03F', c2 = '#FFD98A';
  return path('M262,184 L304,170 L294,204 L310,226 L270,236 Z', '#F27CA8')
    + tuyau('M216,282 C196,310 172,330 186,354 C200,374 232,362 228,340 C226,328 212,326 208,336', 18, c)
    + forme('M172,118 C232,108 272,168 264,230 C258,276 222,298 198,292 C174,284 170,252 186,228 C200,206 190,180 160,172 Z', c, ovale(196, 240, 26, 60, c2) + ligne('M176,200 h50 M172,222 h54 M172,244 h54 M176,266 h50', 4, '#F0B44A'))
    + path('M150,74 L160,40 L178,68 L196,36 L208,70 L230,50 L228,84 Z', '#F27CA8', 6)
    + path('M122,112 L52,128 Q40,142 54,154 L126,150 Z', c) + ell(48, 141, 9, 13, c2, 5)
    + ell(166, 116, 56, 50, c) + oeil(160, 108, 11) + joue(176, 134) + ligne('M122,146 q12,8 24,2', 5)
    + [[330, 90, 12], [346, 130, 8], [322, 50, 7]].map(([x, y, r]) => circ(x, y, r, '#DDF3FB', 4, { 'fill-opacity': .7 })).join(''); });
ami('fourmi', () => { const c = '#C0603C', f = '#9A452A';
  return path('M64,92 C116,16 262,8 338,60 C280,122 146,132 64,92 Z', '#5DBB63') + ligne('M76,90 Q200,60 332,62 M150,76 l-10,-30 M210,66 l-6,-32 M270,62 l-2,-28', 4, '#3E9148')
    + ligne('M168,252 C130,230 116,170 124,112 M232,252 C270,230 284,170 276,112', 10) + ell(244, 322, 60, 44, c) + ligne('M214,300 q30,-14 60,0 M210,326 q36,-12 70,2', 4, f)
    + ligne('M184,288 L150,330 L150,372 M150,372 h-18 M216,288 L250,330 L250,372 M250,372 h18 M172,270 L128,286 M228,270 L272,286', 10)
    + ell(200, 268, 38, 36, c) + ell(200, 180, 74, 62, c)
    + ligne('M166,128 C156,100 150,86 134,78 M234,128 C244,100 250,86 266,78', 7) + circ(132, 76, 9, c, 5) + circ(268, 76, 9, c, 5)
    + yeux(200, 180, 32, 11) + joues(200, 202, 52, 12, 8) + bouche(200, 204, 'grand', 1); });
ami('libellule', () => { const c = '#3FA7E0', a = '#DDF3FB';
  return deux(() => path('M186,176 C128,112 48,100 22,132 C18,164 100,194 186,196 Z', a, 6, { 'fill-opacity': .88 }) + path('M186,206 C120,204 52,232 44,266 C62,294 142,264 190,226 Z', a, 6, { 'fill-opacity': .88 }) + ligne('M176,182 Q100,150 40,140 M176,214 Q110,230 60,262', 3, '#9BCFEA'))
    + forme('M186,216 h28 v132 q-14,30 -28,0 Z', c, ligne('M186,246 h28 M186,274 h28 M186,302 h28 M186,330 h28', 5, '#2B7FB8')) + ell(200, 200, 32, 36, c)
    + ligne('M180,88 q-8,-26 -24,-32 M220,88 q8,-26 24,-32', 6) + ell(200, 130, 60, 50, c) + rond(168, 126, 20, '#fff') + rond(232, 126, 20, '#fff') + yeux(200, 128, 30, 11) + joues(200, 152, 46, 11, 7) + bouche(200, 152, 'sourire', 1); });
ami('araignee', () => { const c = '#6B5A96';
  return ligne('M200,-20 V150', 5) + deux(() => ligne('M146,206 Q96,160 54,204 M134,232 Q78,208 36,262 M138,258 Q88,266 52,322 M152,282 Q118,312 104,362', 11))
    + circ(200, 240, 88, c) + ovale(200, 276, 50, 36, '#8E7CBF') + rond(168, 228, 21, '#fff') + rond(232, 228, 21, '#fff') + yeux(200, 230, 32, 13) + rond(176, 190, 6, T) + rond(224, 190, 6, T)
    + joues(200, 262, 56, 13, 8) + bouche(200, 262, 'grand', 1.1)
    + path('M236,160 l-26,-16 v32 Z', '#F27CA8', 5) + path('M236,160 l26,-16 v32 Z', '#F27CA8', 5) + circ(236, 160, 8, '#F27CA8', 4); });
// un oiseau de face : un corps en œuf, deux petites ailes, un bec, deux pattes
const OEUF = 'M200,92 C262,92 300,152 300,232 C300,302 258,342 200,342 C142,342 100,302 100,232 C100,152 138,92 200,92 Z';
function oiseau(o) {
  const c = o.c, bec = o.bec || '#FFB52E';
  return (o.fond || '') + deux(() => path('M172,336 l-16,28 h40 l-8,-28 Z', bec, 6))
    + forme(OEUF, c, (o.ventre ? ovale(200, 276, 62, 66, o.ventre) : '') + (o.dedans || ''))
    + deux(() => path('M108,214 C78,234 78,286 104,306 C122,294 126,252 124,220 Z', o.aile || fonce(c, .9)))
    + (o.tete || '') + yeux(200, 182, o.ecart ?? 34, o.r ?? 11, o.yeux) + joues(200, 206, (o.ecart ?? 34) + 24, 13, 8)
    + (o.becDessin || path('M182,198 h36 l-18,24 Z', bec, 6)) + (o.objet || '');
}
ami('coq', () => oiseau({ c: '#FDFBF7', aile: '#F2E9DA',
  fond: path('M262,280 C340,270 380,200 352,120 C320,166 296,200 258,226 Z', '#2F8F6B') + path('M258,262 C318,232 340,160 306,92 C286,140 268,176 240,206 Z', '#2F5DA8') + path('M246,240 C290,200 296,130 262,76 C250,120 240,160 222,190 Z', '#E0483E'),
  dedans: tache('M100,232 C140,262 260,262 300,232 L300,150 L100,150 Z', '#F6B24A') + ligne('M104,236 q16,18 32,0 q16,18 32,0 q16,18 32,0 q16,18 32,0 q16,18 32,0 q16,18 32,0', 5, '#E08A2A'),
  tete: path('M160,104 C150,66 176,58 186,78 C188,48 216,48 218,78 C228,58 252,68 240,104 Q200,88 160,104 Z', '#E0483E'),
  objet: path('M188,224 C184,248 194,260 200,260 C206,260 216,248 212,224 Q200,232 188,224 Z', '#E0483E', 6) }));
ami('paon', () => oiseau({ c: '#2F6FD0', ventre: '#5C9BEA', aile: '#2558A8',
  fond: path('M4,262 A196,196 0 0 1 396,262 Z', '#2FA58A') + [10, 40, 70, 90, 110, 140, 170].map(a => { const r = a * Math.PI / 180, x = 200 - 150 * Math.cos(r), y = 262 - 150 * Math.sin(r); return ligne(`M200,262 L${K.n(x)},${K.n(y)}`, 4, '#1F7F6A') + circ(x, y, 22, '#F2C24B', 5) + rond(x, y, 13, '#3FA7E0') + rond(x, y + 2, 7, '#2A3B8F'); }).join(''),
  tete: ligne('M200,96 V66 M184,98 L172,70 M216,98 L228,70', 5) + circ(200, 62, 7, '#3FA7E0', 4) + circ(170, 66, 7, '#3FA7E0', 4) + circ(230, 66, 7, '#3FA7E0', 4) }));
ami('cigogne', () => tuyau('M178,250 V340 M214,250 V340', 6, '#E0483E')
  + path('M60,324 Q200,296 340,324 Q332,384 200,388 Q68,384 60,324 Z', '#B5793E') + ligne('M84,336 l40,10 M150,330 l50,14 M230,332 l60,-4 M110,362 l60,-8 M210,366 l70,-12 M300,340 l24,10', 5, '#8A5A2E')
  + path('M108,220 C108,170 170,150 222,160 C272,170 292,212 276,246 C262,276 180,280 140,264 C120,256 108,240 108,220 Z', '#FDFBF7')
  + path('M112,214 C80,232 58,258 40,282 C92,284 152,272 192,240 C172,214 136,206 112,214 Z', '#3A3540') + ligne('M70,270 q40,-8 70,-26 M100,276 q40,-10 64,-26', 4, '#6B6470')
  + tuyau('M250,186 C264,146 264,118 264,96', 30, '#FDFBF7') + ell(266, 78, 46, 42, '#FDFBF7') + path('M304,66 L392,88 L304,98 Z', '#E0483E') + oeil(278, 70, 10) + joue(262, 94));
ami('cygne', () => path('M72,272 C40,236 44,206 58,184 C76,206 130,202 190,206 C240,172 300,182 330,230 C336,282 290,312 200,314 C130,316 68,312 68,270 Z', '#FDFBF7')
  + path('M128,262 C150,214 232,196 300,222 C290,264 230,292 170,286 C150,284 134,274 128,262 Z', '#FDFBF7') + ligne('M160,262 q40,6 80,-14 M176,274 q30,2 56,-10', 4, '#D5DAE6')
  + tuyau('M300,244 C346,206 348,152 314,126 C294,110 290,94 298,80', 30, '#FDFBF7') + ell(300, 70, 42, 38, '#FDFBF7')
  + path('M334,58 L384,76 L336,90 Z', '#F08A2E') + path('M326,54 q14,-2 14,14 q0,14 -12,20 Z', '#33272B', 5) + oeil(306, 64, 9.5) + joue(292, 86)
  + path('M270,36 l8,-22 l14,14 l14,-18 l12,22 l14,-8 l-4,26 Z', '#FFD23F', 5)
  + path('M10,312 Q40,296 70,312 T130,312 T190,312 T250,312 T310,312 T370,312 L392,316 V352 Q200,378 10,352 Z', '#7FD0F5') + ligne('M60,338 q20,-10 40,0 M180,344 q20,-10 40,0 M290,338 q20,-10 40,0', 4, '#fff'));
ami('flamant-rose', () => { const c = '#F78FB3', f = '#EE6E9C';
  return tuyau('M204,256 V374 M204,374 h-26', 6, f) + tuyau('M228,256 L256,300 L218,326', 6, f)
    + path('M286,196 C320,190 344,206 356,230 C330,236 304,232 286,222 Z', f)
    + path('M130,214 C130,164 200,144 252,164 C302,184 312,234 282,256 C242,280 150,274 130,214 Z', c) + path('M176,206 C206,180 262,184 290,214 C270,246 214,252 186,234 C178,228 174,216 176,206 Z', f) + ligne('M206,224 q30,8 60,-8', 4, '#D95A88')
    + tuyau('M156,206 C112,186 98,146 122,114 C140,90 150,76 142,60', 24, c) + ell(142, 54, 40, 36, c)
    + forme('M110,46 C80,44 66,68 76,96 C92,90 106,74 116,64 Z', '#FDF6E3', tache('M60,70 L100,70 L80,104 L60,100 Z', '#33272B'), 6) + oeil(146, 46, 9.5) + joue(160, 66)
    + path('M40,372 Q200,356 360,372 Q200,392 40,372 Z', '#7FD0F5', 5); });
ami('toucan', () => path('M40,318 Q200,298 372,318 L372,340 Q200,320 40,340 Z', '#8A5A2E') + path('M326,312 q30,-36 56,-14 q-20,24 -56,14 Z', '#5DBB63', 6)
  + path('M246,292 L296,378 L232,356 Z', '#3A3540')
  + forme('M150,152 C150,100 222,80 264,112 C302,142 296,252 262,300 C230,332 170,322 156,282 C146,252 150,202 150,152 Z', '#3A3540', ovale(172, 196, 52, 72, '#FDFBF7') + ovale(168, 262, 40, 18, '#FFD23F'))
  + forme('M164,118 C104,94 40,114 16,172 C60,186 124,180 172,160 Z', '#F9A72B', tache('M164,118 C104,94 40,114 16,172 C60,150 120,140 170,140 Z', '#FFD23F') + tache('M10,150 L50,130 L56,190 L10,190 Z', '#33272B'), 8) + ligne('M36,160 Q100,150 168,142', 4, '#D97F1A')
  + circ(196, 132, 20, '#5CC8F0', 5) + oeil(196, 132, 10) + joue(214, 160)
  + path('M176,306 l-6,16 M190,308 l-2,16 M214,308 l2,16 M228,306 l6,16', 'none', 9) + ligne('M176,306 l-6,16 M190,308 l-2,16 M214,308 l2,16 M228,306 l6,16', 4, '#7FA6D8'));
ami('narval', () => path('M92,176 L6,84 L120,150 Z', '#FDF6E3') + ligne('M30,112 l14,-8 M52,134 l14,-10 M74,156 l14,-10', 4, '#D9CDAE')
  + path('M330,226 C352,196 380,186 394,160 C402,196 396,236 372,252 C380,272 372,292 354,300 C350,280 340,262 322,254 Z', '#8FB8D8')
  + forme('M44,234 C44,160 130,118 226,130 C300,140 340,190 350,236 C340,292 256,320 166,314 C92,308 44,286 44,234 Z', '#8FB8D8', ovale(180, 316, 150, 56, '#E6F0FA') + [[220, 160], [262, 180], [290, 220], [240, 204], [190, 150]].map(([x, y]) => rond(x, y, 8, '#7AA3C6')).join(''))
  + path('M190,270 C200,300 230,316 256,310 C246,290 226,272 206,264 Z', '#7AA3C6', 6)
  + oeil(110, 214, 11) + joue(92, 240) + ligne('M56,250 q24,18 52,10', 5)
  + ligne('M200,118 C200,90 180,80 170,66 M200,118 C200,90 222,80 232,66', 6, '#7FD0F5') + rond(168, 62, 6, '#7FD0F5') + rond(234, 62, 6, '#7FD0F5'));


// ───────────────────────── LES AMIS DE FÊTE ET DE SAISON (des choses, avec un visage) ─────────────────────────
const reflet = (d, w = 8, o = .55) => ligne(d, w, '#fff', { opacity: o });
ami('galette-des-rois', () => forme(dEll(200, 256, 156, 122), '#F2B94B', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => tourne(ligne('M200,256 Q262,200 350,196', 5, '#D9952E'), i * 36, 200, 256)).join('') + ovale(200, 262, 82, 56, '#F2B94B'))
  + ell(200, 256, 134, 100, 'none', 4, { stroke: '#D9952E' }) + visage(200, 250, { ecart: 34, r: 10.5 })
  + path('M118,152 L104,62 L150,104 L174,44 L200,100 L226,44 L250,104 L296,62 L282,152 Q200,128 118,152 Z', '#FFD23F') + ligne('M120,138 Q200,114 280,138', 5, '#E0A52E')
  + circ(174, 46, 9, '#E0483E', 5) + circ(226, 46, 9, '#3FA7E0', 5) + circ(104, 62, 8, '#3FA65A', 5) + circ(296, 62, 8, '#3FA65A', 5) + circ(200, 124, 9, '#E0483E', 5));
ami('crepe', () => ell(190, 330, 136, 34, '#4A4753') + ell(190, 322, 116, 22, '#6B6873', 5) + path('M318,318 L392,292 Q402,300 396,312 L324,340 Z', '#B5793E')
  + ligne('M112,272 v22 M190,280 v20 M268,272 v22', 7, '#fff')
  + forme('M200,52 C252,46 306,76 320,128 C332,176 300,226 248,240 C196,254 126,244 96,198 C66,152 88,86 140,64 C160,56 180,54 200,52 Z', '#F6CF7A', [[130, 110, 16], [270, 110, 12], [150, 206, 13], [262, 196, 17], [208, 84, 9], [110, 160, 8]].map(([x, y, r]) => rond(x, y, r, '#E2A852')).join(''))
  + visage(206, 138, { ecart: 34, r: 10.5, bouche: 'grand' }));
const OEUF_P = 'M200,44 C270,44 322,150 322,238 C322,312 268,362 200,362 C132,362 78,312 78,238 C78,150 130,44 200,44 Z';
ami('oeuf-de-paques', () => forme(OEUF_P, '#8ED6F7', ligne('M60,132 l28,-24 l28,24 l28,-24 l28,24 l28,-24 l28,24 l28,-24 l28,24 l28,-24 l28,24', 11, '#FFD23F') + pave(60, 284, 280, 30, 0, '#F27CA8') + [96, 136, 176, 216, 256, 296].map(x => rond(x, 299, 7, '#fff')).join('') + ligne('M70,334 q20,-14 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0', 7, '#5DBB63') + [[150, 76], [250, 76], [200, 64]].map(([x, y]) => rond(x, y, 7, '#fff')).join(''))
  + reflet('M112,190 Q110,150 130,112') + visage(200, 204, { ecart: 34, r: 11 })
  + path('M200,46 l-34,-20 v38 Z', '#F27CA8', 6) + path('M200,46 l34,-20 v38 Z', '#F27CA8', 6) + circ(200, 46, 10, '#F27CA8', 5));
ami('poisson-d-avril', () => tourne(forme('M50,206 C92,128 204,108 276,164 L352,108 L340,206 L356,300 L276,246 C204,300 92,280 50,206 Z', '#FFB25C', [0, 1, 2].map(i => ligne(`M${170 + i * 36},150 q22,56 0,112`, 5, '#F08A2E')).join('') + tache('M276,164 L352,108 L340,206 L356,300 L276,246 Z', '#FF8F6B') + ligne('M300,170 L340,150 M300,206 H340 M300,240 L344,264', 4, '#E0603E'))
    + path('M176,134 C190,96 226,90 244,112 C226,118 208,130 200,146 Z', '#FF8F6B', 6)
    + rond(118, 186, 20, '#fff') + oeil(120, 188, 12) + joue(146, 220) + ligne('M62,220 q22,22 52,12', 6), -8, 200, 200)
  + tourne(rect(160, 92, 76, 28, 3, '#FFF6C9', 4), -14, 198, 106) + ligne('M40,90 l-10,-16 M60,70 l-4,-20 M350,330 l14,12 M330,350 l8,18', 6, '#fff'));
const clochette = (x, y, k = 1) => place(ligne('M0,-22 V-6', 4, '#2F8F4A') + path('M-17,2 q17,-30 34,0 q4,18 -3,24 l-7,-7 l-7,9 l-7,-9 l-7,7 q-7,-6 -3,-24 Z', '#FDFBF7', 5), x, y, k);
ami('muguet', () => path('M196,304 C118,262 98,160 140,56 C190,140 212,222 204,304 Z', '#3FA65A') + ligne('M150,90 C170,160 190,230 198,296', 4, '#2F8F4A')
  + path('M204,304 C200,222 250,150 316,122 C316,202 274,272 212,308 Z', '#5DBB63') + ligne('M200,300 C198,206 226,96 316,52', 7, '#2F8F4A')
  + clochette(224, 176, 1.15) + clochette(248, 132, 1.05) + clochette(280, 104, .95) + clochette(310, 82, .8)
  + path('M126,304 h148 l-14,70 h-120 Z', '#E08A5A') + rect(116, 292, 168, 28, 9, '#F0A070') + visage(200, 338, { ecart: 26, r: 8.5, db: 16, dj: 14 }));
const gerbe = (cx, cy, r, c) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i * Math.PI / 5, x1 = cx + r * .38 * Math.cos(a), y1 = cy + r * .38 * Math.sin(a), x2 = cx + r * Math.cos(a), y2 = cy + r * Math.sin(a); return ligne(`M${K.n(x1)},${K.n(y1)} L${K.n(x2)},${K.n(y2)}`, 11, T) + ligne(`M${K.n(x1)},${K.n(y1)} L${K.n(x2)},${K.n(y2)}`, 5.5, c); }).join('') + etoile(cx, cy, r * .22, '#fff', 4);
ami('feu-d-artifice', () => gerbe(104, 110, 84, '#F27CA8') + gerbe(308, 96, 72, '#5CC8F0') + gerbe(322, 276, 56, '#FFD23F')
  + tourne(ligne('M200,300 V392', 16) + ligne('M200,300 V392', 7, '#D9A066') + path('M176,312 q-8,34 8,56 q6,-16 16,-22 q10,6 16,22 q16,-22 8,-56 Z', '#FFB52E', 6)
    + forme('M160,180 h80 v130 q-40,16 -80,0 Z', '#E0483E', pave(150, 262, 100, 22, 0, '#fff') + pave(150, 180, 100, 14, 0, '#fff')) + path('M154,184 L200,96 L246,184 Q200,170 154,184 Z', '#FFD23F')
    + visage(200, 216, { ecart: 20, r: 8.5, db: 18, dj: 15, bouche: 'grand', sb: .8 }), 18, 200, 240));
ami('sapin', () => rect(178, 318, 44, 52, 6, '#8A5A2E')
  + path('M200,196 L330,330 Q200,356 70,330 Z', '#2F8F4A') + path('M200,120 L302,246 Q200,270 98,246 Z', '#3FA65A') + path('M200,54 L272,162 Q200,182 128,162 Z', '#4DB86B')
  + ligne('M112,236 Q200,262 288,236 M86,318 Q200,348 314,318', 6, '#FFD23F')
  + [[150, 228, '#E0483E'], [250, 228, '#3FA7E0'], [120, 312, '#F27CA8'], [200, 330, '#FFD23F'], [280, 312, '#E0483E'], [176, 150, '#F27CA8'], [226, 150, '#FFD23F']].map(([x, y, k]) => circ(x, y, 11, k, 5) + rond(x + 3, y - 4, 3, '#fff', { opacity: .7 })).join('')
  + visage(200, 276, { ecart: 26, r: 9.5, db: 20 }) + etoile(200, 44, 30, '#FFD23F', 6));
ami('boule-de-noel', () => rect(176, 44, 48, 40, 8, '#FFD23F') + ligne('M186,52 v26 M200,52 v26 M214,52 v26', 3.5, '#E0A52E') + path('M186,46 C186,10 214,10 214,46', 'none', 7)
  + forme(dEll(200, 220, 142, 142), '#E0483E', pave(40, 262, 320, 44, 0, '#fff') + ligne('M56,284 l22,-16 l22,16 l22,-16 l22,16 l22,-16 l22,16 l22,-16 l22,16 l22,-16 l22,16 l22,-16 l22,16 l22,-16', 6, '#3FA65A') + [[110, 130], [290, 130], [200, 104], [130, 336], [270, 336], [200, 346]].map(([x, y]) => etoile(x, y, 9, '#FFD98A', 0)).join(''))
  + reflet('M92,200 Q96,150 130,116', 10) + visage(200, 204, { ecart: 36, r: 11.5 }));
ami('sucre-d-orge', () => { const d = 'M140,366 V156 C140,56 290,56 290,156 V184';
  return ligne(d, 66, T) + ligne(d, 52, '#fff') + ligne(d, 52, '#E0483E', { 'stroke-dasharray': '22 30', 'stroke-linecap': 'butt' })
    + rond(128, 250, 9, T) + rond(131, 247, 3.2, '#fff') + rond(152, 250, 9, T) + rond(155, 247, 3.2, '#fff') + ligne('M130,270 q10,10 20,0', 5) + ovale(118, 266, 6, 4, '#F48FA0') + ovale(162, 266, 6, 4, '#F48FA0')
    + path('M140,316 l-38,-22 v44 Z', '#3FA65A', 6) + path('M140,316 l38,-22 v44 Z', '#3FA65A', 6) + path('M130,322 l-16,40 l22,-8 Z', '#3FA65A', 6) + path('M150,322 l16,40 l-22,-8 Z', '#3FA65A', 6) + circ(140, 316, 12, '#4DB86B', 5)
    + etoile(300, 260, 16, '#FFD23F', 5) + etoile(250, 330, 10, '#fff', 4) + etoile(320, 330, 8, '#fff', 4); });
ami('bougie', () => ell(200, 346, 136, 30, '#F2C24B') + path('M330,336 q50,-6 50,-34 q0,-26 -34,-24 l2,18 q14,0 14,8 q0,12 -30,14 Z', '#F2C24B', 6) + ell(200, 338, 96, 18, '#FFE08A', 5)
  + forme('M140,150 h120 v186 q-60,16 -120,0 Z', '#E0483E', tache('M130,140 h140 v40 q-12,18 -24,0 q-10,34 -26,0 q-12,24 -26,0 q-10,44 -28,2 q-14,18 -36,-2 Z', '#FDF6E3'))
  + ligne('M200,150 V124', 7) + path('M200,36 C236,76 232,112 200,124 C168,112 164,76 200,36 Z', '#FFB52E') + path('M200,74 C216,92 214,110 200,116 C186,110 184,92 200,74 Z', '#FFE98A', 0)
  + visage(200, 250, { ecart: 26, r: 9.5 }) + ligne('M120,60 l-16,-14 M100,96 h-22 M280,60 l16,-14 M300,96 h22', 6, '#FFE98A'));
ami('chapeau-de-fete', () => path('M96,330 Q200,366 304,330 L300,346 Q200,384 100,346 Z', '#FFD23F', 6)
  + forme('M200,54 L306,330 Q200,362 94,330 Z', '#7E57C2', ligne('M150,150 L260,190 M126,220 L286,270 M104,292 L300,340', 16, '#F27CA8') + [[190, 130], [230, 230], [160, 250], [250, 300], [140, 316]].map(([x, y]) => etoile(x, y, 8, '#FFD23F', 0)).join(''))
  + circ(200, 50, 26, '#FFD23F') + ligne('M186,40 l-12,-12 M200,32 v-16 M214,40 l12,-12', 5, '#F2A13E')
  + visage(200, 206, { ecart: 22, r: 9, bouche: 'grand', sb: .85 })
  + [[60, 120, '#F27CA8'], [340, 140, '#5CC8F0'], [70, 230, '#FFD23F'], [336, 240, '#3FA65A'], [44, 180, '#5CC8F0'], [350, 60, '#F27CA8']].map(([x, y, k], i) => tourne(rect(x - 8, y - 5, 16, 10, 2, k, 3.5), i * 40, x, y)).join(''));
ami('chataigne', () => path('M60,300 C40,250 50,200 80,170 L60,136 L100,150 L110,110 L140,140 L164,104 L180,142 L214,112 L220,150 L258,128 L254,168 L296,156 L282,194 L326,196 L302,228 L344,244 L312,266 C330,300 320,340 300,360 Q200,392 100,360 C80,350 68,326 60,300 Z', '#8FBF4D')
  + path('M100,300 C100,280 140,262 200,262 C260,262 300,280 300,300 C300,350 260,372 200,372 C140,372 100,350 100,300 Z', '#C9E08A', 6)
  + forme('M200,150 C208,170 246,182 276,224 C300,262 290,326 240,344 C214,352 186,352 160,344 C110,326 100,262 124,224 C154,182 192,170 200,150 Z', '#8A4B2A', ovale(200, 350, 90, 34, '#D9A878'))
  + reflet('M136,246 Q146,220 170,206', 8, .4) + visage(200, 262, { ecart: 32, r: 10.5 }));
ami('pomme-de-pin', () => ligne('M200,70 V30', 10) + ligne('M200,70 V30', 4, '#8A5A2E')
  + deux(() => path('M200,40 C160,20 110,24 80,50 C120,66 166,62 200,48 Z', '#3FA65A') + ligne('M110,46 l-14,-18 M134,42 l-10,-20 M160,42 l-6,-20', 5, '#2F8F4A'))
  + forme('M200,64 C262,64 306,130 306,214 C306,300 262,366 200,366 C138,366 94,300 94,214 C94,130 138,64 200,64 Z', '#A9713C', [0, 1, 2, 3, 4, 5, 6].map(j => [0, 1, 2, 3, 4, 5].map(i => ligne(`M${78 + i * 52 + (j % 2) * 26},${88 + j * 44} q26,34 52,0`, 6, '#7A4E26')).join('')).join('') + ovale(200, 214, 74, 52, '#B98248'))
  + visage(200, 204, { ecart: 30, r: 10.5 }));
ami('nid', () => ligne('M20,270 Q200,250 380,270', 22) + ligne('M20,270 Q200,250 380,270', 12, '#8A5A2E') + path('M340,262 q30,-38 54,-16 q-18,24 -54,16 Z', '#5DBB63', 6)
  + ell(130, 226, 38, 48, '#9ADCF2') + [[120, 206], [142, 232], [124, 244]].map(([x, y]) => rond(x, y, 4, '#5FB4D2')).join('') + ell(272, 226, 38, 48, '#9ADCF2') + [[262, 210], [284, 228], [268, 246]].map(([x, y]) => rond(x, y, 4, '#5FB4D2')).join('')
  + circ(200, 190, 56, '#FFD86B') + path('M186,138 q14,-24 22,-2 q14,-14 12,8', '#FFD86B', 6) + yeux(200, 184, 22, 9.5) + joues(200, 204, 38, 11, 7) + path('M186,198 h28 l-14,18 Z', '#FF9F2E', 5)
  + forme('M52,250 Q200,222 348,250 C344,330 286,366 200,366 C114,366 56,330 52,250 Z', '#B5793E', ligne('M70,280 l60,14 M150,268 l70,20 M240,270 l80,-6 M90,316 l70,-10 M190,322 l90,-14 M130,344 l80,6 M250,340 l50,-16', 6, '#8A5A2E') + ligne('M100,262 l50,30 M260,300 l60,10 M180,300 l40,-20', 5, '#D9A066')));
ami('ruche', () => rect(60, 340, 280, 30, 8, '#A9713C')
  + forme('M200,50 C262,50 300,96 304,150 C326,160 334,200 322,230 C344,250 346,300 330,344 L70,344 C54,300 56,250 78,230 C66,200 74,160 96,150 C100,96 138,50 200,50 Z', '#F6B93B', ligne('M92,150 Q200,170 308,150 M76,230 Q200,252 324,230 M130,84 Q200,100 270,84 M62,300 Q200,320 338,300', 6, '#D9902A'))
  + path('M168,344 v-34 a32,32 0 0 1 64,0 v34 Z', '#5A3A28') + visage(200, 196, { ecart: 32, r: 10.5 })
  + [[70, 90, 0], [336, 120, 20], [318, 40, -20]].map(([x, y, a]) => place(ell(-12, -12, 10, 7, '#DDF3FB', 3) + ell(10, -13, 10, 7, '#DDF3FB', 3) + forme(dEll(0, 0, 18, 13), '#FFD23F', ligne('M-4,-14 v28 M6,-14 v28', 5, T), 4) + rond(-10, -2, 2.4, T), x, y, 1, a)).join(''));
ami('trefle', () => ligne('M200,250 C204,300 220,340 250,372', 18) + ligne('M200,250 C204,300 220,340 250,372', 8, '#3FA65A')
  + [0, 90, 180, 270].map(a => tourne(path('M200,206 C150,180 120,130 140,96 C156,70 190,76 200,104 C210,76 244,70 260,96 C280,130 250,180 200,206 Z', '#4DB86B') + ligne('M200,196 V120', 4, '#3FA65A'), a + 45, 200, 206)).join('')
  + circ(200, 206, 54, '#5DC97A', 0) + visage(200, 198, { ecart: 24, r: 9.5 }));
ami('croissant', () => forme('M40,236 C30,150 110,70 200,70 C290,70 370,150 360,236 C356,270 330,286 304,270 C290,220 250,190 200,190 C150,190 110,220 96,270 C70,286 44,270 40,236 Z', '#F2B25C', ligne('M130,100 C150,130 150,170 130,206 M200,70 V190 M270,100 C250,130 250,170 270,206 M74,170 C100,180 110,214 100,250 M326,170 C300,180 290,214 300,250', 6, '#C98230'))
  + reflet('M150,96 Q174,86 190,86', 8, .5) + visage(200, 136, { ecart: 30, r: 10 }));
ami('pot-de-miel', () => forme('M112,150 C84,170 76,220 76,262 C76,330 120,366 200,366 C280,366 324,330 324,262 C324,220 316,170 288,150 Z', '#FFE9A8', pave(60, 196, 290, 190, 0, '#F6A93B') + tache('M60,196 q30,-16 60,0 t60,0 t60,0 t60,0 t60,0 v20 h-300 Z', '#F6A93B'))
  + reflet('M104,240 Q102,290 126,322', 9, .45) + rect(102, 112, 196, 46, 12, '#E0483E') + ligne('M130,112 v46 M166,112 v46 M200,112 v46 M234,112 v46 M270,112 v46 M102,134 h196', 4, '#fff', { opacity: .7 })
  + visage(200, 262, { ecart: 34, r: 11 })
  + tourne(ligne('M300,20 V96', 16) + ligne('M300,20 V96', 7, '#D9A066') + forme(dEll(300, 60, 26, 34), '#D9A066', ligne('M270,44 h60 M270,60 h60 M270,76 h60', 5, '#A9713C'), 6), 24, 300, 96)
  + path('M286,96 q-6,24 4,34 q10,-10 6,-34 Z', '#F6A93B', 5));
ami('chocolat-chaud', () => path('M292,206 q64,-6 64,44 q0,48 -70,48 l4,-26 q38,0 38,-22 q0,-18 -34,-16 Z', '#E0483E')
  + forme('M84,180 h220 v100 q0,90 -110,90 q-110,0 -110,-90 Z', '#E0483E', pave(70, 300, 250, 16, 0, '#fff') + pave(70, 326, 250, 8, 0, '#fff'))
  + ell(194, 180, 110, 26, '#7A4A2E') + path('M112,180 C104,150 130,132 152,142 C150,106 200,92 218,122 C240,100 282,118 270,152 C292,160 290,184 276,188 Q194,206 112,180 Z', '#FDFBF7')
  + ligne('M150,160 q20,-12 40,-4 M210,150 q20,-8 36,6', 4, '#D5DAE6') + tourne(rect(212, 98, 30, 24, 6, '#F9B7CE', 5), 16, 227, 110) + tourne(rect(160, 110, 28, 22, 6, '#fff', 5), -14, 174, 121)
  + visage(194, 244, { ecart: 32, r: 10.5 }) + ligne('M150,70 q-14,-20 0,-36 M196,60 q-14,-20 0,-36 M242,70 q-14,-20 0,-36', 7, '#fff', { opacity: .9 }));
ami('sucette', () => ligne('M200,250 V392', 22) + ligne('M200,250 V392', 11, '#FDFBF7')
  + forme(dEll(200, 164, 138, 138), '#F78FB3', [0, 1, 2, 3, 4, 5].map(i => tourne(tache('M200,164 C230,120 290,90 360,100 C330,130 270,160 200,164 Z', '#FFF0F5'), i * 60, 200, 164)).join('') + rond(200, 176, 62, '#F78FB3'))
  + reflet('M96,150 Q104,96 150,66', 10) + visage(200, 168, { ecart: 28, r: 10.5 })
  + path('M200,318 l-36,-20 v40 Z', '#5CC8F0', 6) + path('M200,318 l36,-20 v40 Z', '#5CC8F0', 6) + circ(200, 318, 11, '#5CC8F0', 5));


ami('manege', () => rect(44, 326, 312, 42, 12, '#F27CA8') + ligne('M66,347 h268', 5, '#fff', { opacity: .6 })
  + tuyau('M92,176 V326 M308,176 V326', 6, '#FFD23F') + rect(182, 176, 36, 150, 4, '#FDF6E3') + ligne('M182,206 l36,20 M182,246 l36,20 M182,286 l36,20', 6, '#5CC8F0')
  + place(path('M-58,6 q-22,6 -20,34 q14,-6 24,-18 Z', '#F27CA8', 5) + deux(() => rect(-40, 14, 14, 40, 6, '#FDFBF7', 5), 0) + ell(0, 0, 54, 30, '#FDFBF7', 6) + path('M30,-14 C36,-52 56,-70 80,-62 C96,-50 92,-26 72,-18 L54,2 Z', '#FDFBF7', 6) + path('M36,-30 C30,-58 44,-74 62,-72 C52,-60 48,-44 50,-30 Z', '#F27CA8', 5) + path('M60,-66 l2,-18 l14,12 Z', '#FDFBF7', 5)
    + rond(72, -44, 5, T) + rond(74, -46, 1.8, '#fff') + ovale(62, -32, 6, 4, '#F48FA0') + path('M-18,-28 h36 l6,26 q-24,10 -48,0 Z', '#E0483E', 5), 186, 262, .95)
  + tuyau('M200,176 V326', 5, '#FFD23F')
  + forme('M36,170 L200,40 L364,170 Z', '#E0483E', tache('M200,40 L96,170 L140,170 Z', '#fff') + tache('M200,40 L260,170 L304,170 Z', '#fff') + tache('M200,40 L178,170 L222,170 Z', '#FFE08A'))
  + [56, 104, 152, 200, 248, 296, 344].map((x, i) => path(`M${x - 24},168 a24,22 0 0 0 48,0 Z`, i % 2 ? '#FFD23F' : '#5CC8F0', 6)).join('')
  + visage(200, 118, { ecart: 19, r: 8, db: 17, dj: 14 }) + ligne('M200,40 V10', 6) + path('M200,8 l32,10 l-32,12 Z', '#FFD23F', 5));
ami('tente', () => ell(200, 348, 186, 26, '#8FCF6B', 6) + ligne('M70,300 L22,352 M330,300 L378,352', 5)
  + forme('M200,56 L372,340 H28 Z', '#F08A2E', tache('M200,56 L282,340 H118 Z', '#FFB25C'))
  + path('M200,214 L250,340 H150 Z', '#5A3A28', 6) + path('M200,214 L150,340 h24 Q194,270 200,214 Z', '#FFE08A', 5) + path('M200,214 L250,340 h-24 Q206,270 200,214 Z', '#FFE08A', 5)
  + visage(200, 150, { ecart: 20, r: 9, db: 18, dj: 15 }) + ligne('M200,56 V26', 7) + path('M200,24 l36,11 l-36,13 Z', '#E0483E', 5)
  + etoile(64, 110, 14, '#fff', 4) + etoile(336, 150, 10, '#fff', 4) + path('M316,40 a28,28 0 1 0 20,48 a22,22 0 1 1 -20,-48 Z', '#FFE98A', 5));
ami('igloo', () => ell(200, 348, 192, 26, '#F4FAFE', 6)
  + forme('M36,340 C36,180 108,84 200,84 C292,84 364,180 364,340 Z', '#CFEAF8', ligne('M40,280 H360 M60,214 H340 M100,150 H300 M110,280 V340 M290,280 V340 M84,214 V280 M150,214 V280 M250,214 V280 M316,214 V280 M124,150 V214 M200,150 V214 M276,150 V214 M166,90 V150 M234,90 V150', 5, '#9CCBE6') + ovale(200, 232, 76, 44, '#CFEAF8'))
  + reflet('M70,230 Q80,160 130,116', 9, .7) + path('M144,340 v-36 a56,56 0 0 1 112,0 v36 Z', '#E4F3FB') + path('M164,340 v-32 a36,36 0 0 1 72,0 v32 Z', '#3A4A6B', 6)
  + visage(200, 214, { ecart: 34, r: 10.5 }) + [[60, 70, 11], [340, 60, 9], [320, 130, 6], [84, 130, 6]].map(([x, y, r]) => etoile(x, y, r, '#fff', 3.5)).join(''));
ami('moulin', () => ell(200, 358, 150, 20, '#8FCF6B', 6)
  + forme('M150,130 h100 l32,228 h-164 Z', '#FDF6E3', ligne('M140,190 h30 M230,200 h36 M130,300 h34 M240,290 h40', 4, '#E0D3B4')) + path('M180,358 v-36 a20,20 0 0 1 40,0 v36 Z', '#8A5A2E', 6)
  + path('M134,138 L200,62 L266,138 Q200,124 134,138 Z', '#E0483E') + visage(200, 262, { ecart: 24, r: 9.5 })
  + tourne([0, 90, 180, 270].map(a => tourne(ligne('M200,130 V16', 12) + ligne('M200,130 V16', 5, '#8A5A2E') + forme('M206,22 h38 v80 h-38 Z', '#FDFBF7', ligne('M206,48 h38 M206,76 h38 M225,22 v80', 4, '#C9CCD6'), 5), a, 200, 130)).join(''), 24, 200, 130) + circ(200, 130, 14, '#FFD23F', 6));
ami('bateau-pirate', () => tuyau('M200,250 V34', 6, '#8A5A2E') + path('M204,34 h72 l-14,19 l14,19 h-72 Z', '#33272B', 6) + rond(236, 52, 10, '#fff') + rond(232, 51, 2.6, T) + rond(240, 51, 2.6, T) + ligne('M224,66 l24,-4 M224,62 l24,4', 3, '#fff')
  + forme('M104,96 Q200,122 296,96 L306,216 Q200,244 94,216 Z', '#FDFBF7', ligne('M136,90 V250 M200,100 V250 M264,90 V250', 24, '#E0483E'))
  + forme('M34,244 H366 C362,312 322,352 270,352 H130 C78,352 38,312 34,244 Z', '#A9713C', ligne('M30,276 H370', 5, '#7A4E26') + pave(30, 244, 340, 14, 0, '#8A5A2E'))
  + circ(98, 300, 15, '#FFD23F', 5) + circ(302, 300, 15, '#FFD23F', 5) + visage(200, 298, { ecart: 30, r: 10.5 })
  + path('M4,346 Q36,328 68,346 T132,346 T196,346 T260,346 T324,346 T388,346 L396,350 V384 Q200,398 4,384 Z', '#5CC8F0'));
ami('volcan', () => circ(150, 58, 30, '#EDEAF4') + circ(250, 62, 28, '#EDEAF4') + circ(200, 40, 38, '#EDEAF4') + rond(170, 60, 26, '#EDEAF4') + rond(228, 60, 26, '#EDEAF4')
  + [[96, 110, -20], [306, 104, 24], [330, 170, 40]].map(([x, y, a]) => tourne(path(`M${x},${y - 16} q14,18 0,30 q-14,-12 0,-30 Z`, '#FF7A2E', 5), a, x, y)).join('')
  + forme('M146,122 H254 L376,362 H24 Z', '#8A6A5A', tache('M140,116 h120 l14,50 q-12,36 -24,4 q-8,60 -30,10 q-10,70 -34,6 q-14,34 -28,-12 q-10,20 -22,-10 Z', '#FF7A2E') + [[90, 320], [300, 300], [130, 270], [330, 340]].map(([x, y]) => ovale(x, y, 14, 8, '#735548')).join(''))
  + ell(200, 122, 56, 15, '#FFB52E', 6) + visage(200, 274, { ecart: 34, r: 11, bouche: 'grand' }));
ami('ile', () => echelle(ell(200, 326, 194, 48, '#5CC8F0') + ligne('M40,330 q20,-10 40,0 M320,334 q20,-10 40,0 M150,360 q20,-10 40,0', 5, '#fff')
  + path('M64,318 C84,250 150,228 200,228 C250,228 316,250 336,318 Q200,350 64,318 Z', '#FFE08A')
  + tuyau('M262,256 C268,196 252,136 212,96', 14, '#B5793E', ligne('M258,220 l18,-4 M252,180 l18,-6 M240,144 l16,-10', 4, '#8A5A2E'))
  + [[-150, '#3FA65A'], [-95, '#4DB86B'], [-40, '#3FA65A'], [15, '#4DB86B'], [-200, '#4DB86B']].map(([a, k]) => tourne(path('M208,94 C250,60 300,62 330,96 C286,96 246,104 208,94 Z', k), a, 208, 94)).join('')
  + circ(204, 104, 12, '#8A5A2E', 5) + circ(226, 110, 12, '#8A5A2E', 5)
  + visage(170, 280, { ecart: 26, r: 9.5 }) + path('M286,296 l8,-20 l8,20 l20,2 l-16,12 l6,20 l-18,-12 l-18,12 l6,-20 l-16,-12 Z', '#FF8F6B', 5), .9, 200, 380));
ami('arrosoir', () => path('M262,176 C344,156 362,262 286,300', 'none', 26) + ligne('M262,176 C344,156 362,262 286,300', 12, '#3FB8A8')
  + path('M150,150 C150,84 256,84 256,150', 'none', 24) + ligne('M150,150 C150,84 256,84 256,150', 10, '#3FB8A8')
  + path('M124,262 L50,160 L74,142 L134,214 Z', '#3FB8A8') + tourne(ell(58, 148, 34, 15, '#2E9C8E'), -38, 58, 148)
  + forme('M112,150 h180 l-14,206 h-152 Z', '#3FB8A8', pave(100, 190, 210, 18, 0, '#2E9C8E')) + reflet('M134,220 v90', 9, .4)
  + visage(202, 266, { ecart: 32, r: 11 })
  + [[26, 196], [50, 232], [14, 252], [38, 286]].map(([x, y]) => path(`M${x},${y - 14} q12,16 0,26 q-12,-10 0,-26 Z`, '#5CC8F0', 4)).join(''));
const tige = (h = 226) => tuyau(`M200,${h} V384`, 9, '#3FA65A') + path('M196,366 C138,346 108,288 116,226 C160,256 190,304 196,366 Z', '#5DBB63') + path('M204,366 C262,346 292,288 284,226 C240,256 210,304 204,366 Z', '#3FA65A');
ami('tulipe', () => tige(226) + forme('M106,84 C128,106 150,112 164,96 C176,66 190,46 200,36 C210,46 224,66 236,96 C250,112 272,106 294,84 C304,166 272,238 200,238 C128,238 96,166 106,84 Z', '#F0527A', ligne('M164,96 C158,150 170,204 200,238 M236,96 C242,150 230,204 200,238', 5, '#C93A62'))
  + reflet('M128,130 Q130,170 150,200', 8, .4) + visage(200, 160, { ecart: 28, r: 10.5 }));
ami('marguerite', () => tige(210) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => tourne(ell(200, 62, 25, 52, '#FDFBF7', 6), i * 30, 200, 156)).join('')
  + circ(200, 156, 60, '#FFD23F') + visage(200, 150, { ecart: 25, r: 10 }));
ami('goutte-d-eau', () => path('M200,30 C262,130 314,190 314,256 C314,322 264,368 200,368 C136,368 86,322 86,256 C86,190 138,130 200,30 Z', '#5CC8F0')
  + reflet('M122,280 Q116,224 148,180', 11) + visage(200, 252, { ecart: 36, r: 12, bouche: 'grand' })
  + [[64, 110, .7], [344, 150, .8], [326, 60, .5]].map(([x, y, k]) => place(path('M0,-26 q22,30 0,48 q-22,-18 0,-48 Z', '#9ADCF2', 5), x, y, k)).join(''));
ami('bonbon', () => tourne(deux(() => path('M110,200 L22,124 Q48,200 22,276 Z', '#F9B7CE') + ligne('M96,200 L44,160 M96,200 L44,240', 4, '#F27CA8'))
  + forme(dEll(200, 200, 112, 86), '#F0527A', ligne('M110,90 L170,320 M176,90 L236,320 M242,90 L302,320', 22, '#FFD0DE') + ovale(200, 206, 66, 44, '#F0527A'))
  + reflet('M112,176 Q122,140 156,126', 9) + visage(200, 196, { ecart: 30, r: 10.5 }), -12, 200, 200));
ami('tirelire', () => circ(200, 62, 32, '#FFD23F') + ligne('M200,46 v32', 5, '#E0A52E') + etoile(264, 44, 9, '#fff', 3.5) + etoile(140, 30, 7, '#fff', 3.5)
  + rect(104, 300, 40, 60, 14, '#F78FB3') + rect(256, 300, 40, 60, 14, '#F78FB3') + rect(160, 310, 34, 54, 12, '#F78FB3') + rect(206, 310, 34, 54, 12, '#F78FB3')
  + ligne('M346,220 q30,-10 30,10 q0,16 -16,12 q-10,-4 -4,-12', 7)
  + deux(() => path('M112,160 L92,96 L156,126 Z', '#F78FB3') + tache('M116,148 L106,116 L138,132 Z', '#F9C6D8'))
  + ell(200, 232, 152, 112, '#F9A8C4') + reflet('M80,200 Q96,150 140,130', 10, .5) + rect(168, 128, 64, 13, 6, '#8F2437', 4)
  + yeux(200, 208, 52, 11.5) + joues(200, 240, 86, 14, 9) + ell(200, 262, 46, 32, '#F78FB3', 6) + ovale(184, 262, 7, 10, '#C9527E') + ovale(216, 262, 7, 10, '#C9527E'));
const fleurette = (x, y, k, c = '#F27CA8') => place([0, 72, 144, 216, 288].map(a => tourne(circ(0, -13, 10, c, 4), a, 0, 0)).join('') + circ(0, 0, 8, '#FFD23F', 4), x, y, k);
ami('poupee-russe', () => forme('M200,30 C252,30 290,72 290,120 C290,148 280,166 272,178 C320,214 334,272 324,318 C316,354 272,370 200,370 C128,370 84,354 76,318 C66,272 80,214 128,178 C120,166 110,148 110,120 C110,72 148,30 200,30 Z', '#E0483E', ovale(200, 294, 80, 74, '#FFE9A8') + ligne('M70,340 Q200,372 330,340', 14, '#FFD23F'))
  + circ(200, 120, 62, PEAUX[0], 6) + path('M144,104 C148,66 190,62 200,84 C210,62 252,66 256,104 C238,90 218,88 200,98 C182,88 162,90 144,104 Z', '#6B3F22', 5) + visage(200, 128, { ecart: 24, r: 9.5 })
  + path('M200,190 l-24,-12 v24 Z', '#FFD23F', 5) + path('M200,190 l24,-12 v24 Z', '#FFD23F', 5) + circ(200, 190, 8, '#FFD23F', 4)
  + fleurette(200, 276, 1.3) + fleurette(160, 320, .8, '#5CC8F0') + fleurette(240, 320, .8, '#5CC8F0') + ligne('M176,250 q-14,-6 -22,6 M224,250 q14,-6 22,6', 5, '#3FA65A'));
ami('lampion', () => tuyau('M340,18 L206,58', 5, '#8A5A2E') + ligne('M206,58 V94', 4) + ligne('M200,340 V372', 7, '#E0483E') + path('M186,368 h28 l4,24 h-36 Z', '#E0483E', 5)
  + forme('M160,110 h80 C304,128 326,180 326,216 C326,252 304,304 240,322 h-80 C96,304 74,252 74,216 C74,180 96,128 160,110 Z', '#FFD23F', ligne('M200,110 V322 M150,112 C106,160 106,272 150,320 M250,112 C294,160 294,272 250,320', 5, '#F2A13E') + pave(60, 146, 280, 22, 0, '#E0483E') + pave(60, 266, 280, 22, 0, '#E0483E') + ovale(200, 216, 70, 40, '#FFD23F'))
  + rect(156, 90, 88, 26, 7, '#33272B') + rect(156, 316, 88, 26, 7, '#33272B') + reflet('M100,236 Q96,196 116,170', 9) + visage(200, 208, { ecart: 32, r: 11 })
  + ligne('M50,120 l-18,-10 M40,160 h-22 M350,300 l18,10 M356,260 h22', 6, '#FFE98A'));
ami('boite-aux-lettres', () => rect(184, 300, 32, 86, 4, '#8A8F9C') + tourne(rect(150, 70, 104, 76, 6, '#FDFBF7') + ligne('M152,74 l50,36 l50,-36', 5) + coeur(202, 118, 9, '#E0483E', 4), -8, 200, 110)
  + rect(350, 150, 14, 80, 4, '#E0483E', 6) + rect(350, 136, 42, 30, 5, '#E0483E', 6)
  + forme('M66,116 h268 q18,0 18,18 v160 q0,18 -18,18 h-268 q-18,0 -18,-18 v-160 q0,-18 18,-18 Z', '#FFD23F', pave(40, 262, 320, 60, 0, '#F2B53C'))
  + rect(116, 140, 168, 20, 10, '#33272B', 5) + reflet('M76,150 v70', 8, .5) + visage(200, 216, { ecart: 36, r: 11.5 }));
ami('feuille-d-automne', () => tourne(tuyau('M200,316 V384', 8, '#A9713C')
  + forme('M200,330 C150,340 108,316 108,284 C108,268 122,258 136,258 C104,240 88,206 102,184 C112,168 132,170 142,180 C120,150 122,114 146,100 C160,92 176,102 178,118 C176,86 184,54 200,40 C216,54 224,86 222,118 C224,102 240,92 254,100 C278,114 280,150 258,180 C268,170 288,168 298,184 C312,206 296,240 264,258 C278,258 292,268 292,284 C292,316 250,340 200,330 Z', '#F08A2E', ligne('M200,70 V330 M200,150 L160,124 M200,150 L240,124 M200,250 L140,262 M200,250 L260,262 M200,290 L160,306 M200,290 L240,306', 4, '#C9661A') + tache('M200,40 C230,60 300,120 310,200 C260,160 230,100 200,40 Z', '#F5A64B'))
  + visage(200, 204, { ecart: 28, r: 10.5 }), 10, 200, 200)
  + tourne(path('M60,330 q-20,-30 6,-50 q22,24 -6,50 Z', '#E0483E', 5), -30, 60, 310) + tourne(path('M340,90 q-18,-26 6,-44 q20,22 -6,44 Z', '#FFD23F', 5), 30, 340, 70));
ami('chaussette-de-noel', () => tourne(tuyau('M176,120 V70 C176,30 226,30 226,62', 12, '#fff', ligne('M176,120 V70 C176,30 226,30 226,62', 12, '#E0483E', { 'stroke-dasharray': '10 14', 'stroke-linecap': 'butt' })), -8, 176, 120)
  + rect(206, 66, 56, 56, 6, '#3FA65A') + ligne('M234,66 v56 M206,94 h56', 7, '#FFD23F') + path('M234,66 q-22,-26 -24,-4 q8,8 24,4 q22,-26 24,-4 q-8,8 -24,4', '#FFD23F', 5)
  + forme('M126,116 h140 v126 C266,264 276,278 302,292 C346,314 350,368 302,374 C254,380 198,362 162,332 C140,314 126,292 126,264 Z', '#E0483E', ovale(326, 346, 44, 40, '#FDFBF7') + ovale(132, 306, 40, 44, '#FDFBF7') + [[160, 264], [236, 300], [206, 330]].map(([x, y]) => etoile(x, y, 9, '#FFD98A', 0)).join(''))
  + rect(110, 96, 172, 54, 24, '#FDFBF7') + path('M124,104 C92,96 92,62 118,66', 'none', 6) + visage(196, 206, { ecart: 27, r: 10 }));
ami('valise', () => path('M150,112 V84 Q150,58 176,58 H224 Q250,58 250,84 V112', 'none', 24) + ligne('M150,112 V84 Q150,58 176,58 H224 Q250,58 250,84 V112', 11, '#8A5A2E')
  + circ(106, 346, 15, '#33272B') + circ(294, 346, 15, '#33272B')
  + forme('M64,108 h272 q22,0 22,22 v190 q0,22 -22,22 h-272 q-22,0 -22,-22 v-190 q0,-22 22,-22 Z', '#3FB8A8', pave(104, 100, 24, 250, 0, '#F2B53C') + pave(272, 100, 24, 250, 0, '#F2B53C') + pave(40, 108, 320, 14, 0, '#2E9C8E'))
  + reflet('M60,150 v90', 8, .4) + visage(200, 216, { ecart: 34, r: 11.5 })
  + tourne(circ(156, 300, 20, '#FFD23F', 5) + ligne('M146,300 h20 M156,290 v20', 4, '#F2A13E'), 0, 0, 0) + tourne(rect(216, 284, 44, 30, 5, '#F27CA8', 5), -10, 238, 300) + coeur(238, 300, 8, '#fff', 0) + etoile(200, 150, 12, '#fff', 4));
ami('nichoir', () => rect(186, 306, 28, 84, 4, '#8A5A2E')
  + forme('M92,150 h216 v170 h-216 Z', '#F6CF7A', ligne('M92,206 h216 M92,262 h216', 4, '#D9A84A'))
  + forme(dEll(200, 226, 46, 46), '#5A3A28', circ(200, 252, 38, '#5CC8F0', 6) + rond(187, 240, 7, T) + rond(189, 238, 2.5, '#fff') + rond(213, 240, 7, T) + rond(215, 238, 2.5, '#fff') + path('M191,250 h18 l-9,12 Z', '#FFB52E', 4) + ovale(176, 254, 7, 5, '#F48FA0') + ovale(224, 254, 7, 5, '#F48FA0'))
  + rect(168, 290, 64, 12, 6, '#8A5A2E', 5) + path('M64,164 L200,48 L336,164 L312,188 L200,94 L88,188 Z', '#E0483E') + coeur(200, 128, 11, '#FDFBF7', 4)
  + path('M318,300 q30,-36 56,-14 q-20,24 -56,14 Z', '#5DBB63', 6) + path('M82,300 q-30,-36 -56,-14 q20,24 56,14 Z', '#5DBB63', 6));
ami('coucou', () => ligne('M160,318 V352 M240,318 V340', 5) + forme(dEll(160, 366, 13, 20), '#A9713C', ligne('M146,358 h28 M146,370 h28', 3.5, '#7A4E26'), 5) + forme(dEll(240, 354, 13, 20), '#A9713C', ligne('M226,346 h28 M226,358 h28', 3.5, '#7A4E26'), 5)
  + forme('M92,156 L200,66 L308,156 V320 H92 Z', '#B5793E', ligne('M92,200 h216 M92,244 h216 M92,288 h216', 4, '#8A5A2E'))
  + rect(174, 104, 52, 46, 8, '#5A3A28', 6) + circ(226, 128, 20, '#FFD23F', 5) + rond(232, 124, 4.5, T) + rond(233.5, 122.5, 1.6, '#fff') + path('M244,126 l18,6 l-18,7 Z', '#FF9F2E', 4)
  + path('M66,168 L200,46 L334,168 L312,190 L200,90 L88,190 Z', '#E0483E')
  + circ(200, 238, 66, '#FDF6E3') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => tourne(ligne('M200,180 v10', i % 3 ? 3.5 : 6), i * 30, 200, 238)).join('') + visage(200, 232, { ecart: 24, r: 9.5 })
  + path('M92,300 q-34,-30 -58,-6 q22,24 58,6 Z', '#3FA65A', 6) + path('M308,300 q34,-30 58,-6 q-22,24 -58,6 Z', '#3FA65A', 6));


ami('rouge-gorge', () => oiseau({ c: '#A9713C', aile: '#8A5A2E', dedans: ovale(200, 300, 70, 60, '#FDF6E3') + ovale(200, 214, 78, 74, '#F0603A'),
  objet: [[60, 80, 10], [344, 110, 12], [330, 250, 8], [56, 230, 8]].map(([x, y, r]) => etoile(x, y, r, '#fff', 3.5)).join('')
    + path('M146,110 C150,60 250,60 254,110 Q200,92 146,110 Z', '#E0483E') + path('M136,108 Q200,84 264,108 Q270,124 254,124 Q200,104 146,124 Q130,124 136,108 Z', '#FDFBF7') + circ(200, 62, 15, '#FDFBF7', 6) }));
ami('buche-de-noel', () => ell(200, 332, 184, 30, '#F4F6FA', 6)
  + forme('M64,176 h236 q44,0 44,62 v18 q0,62 -44,62 h-236 q-34,0 -34,-71 q0,-71 34,-71 Z', '#8A4B2A', ligne('M60,300 q40,10 80,0 M176,304 q40,10 80,0', 5, '#6B3820') + tache('M20,166 h340 v34 q-22,26 -44,0 q-20,32 -46,0 q-24,28 -50,0 q-22,36 -50,0 q-24,24 -50,0 q-22,28 -46,0 q-22,18 -54,-4 Z', '#FDFBF7'))
  + ell(322, 247, 34, 68, '#F6CF7A') + ligne('M322,250 q12,-18 0,-30 q-20,4 -20,30 q4,36 22,46', 5, '#8A4B2A')
  + visage(176, 256, { ecart: 32, r: 11 })
  + path('M150,160 C120,150 104,124 108,100 C132,104 150,124 156,150 Z', '#3FA65A', 6) + path('M166,158 C176,128 200,112 226,112 C224,138 204,156 176,164 Z', '#4DB86B', 6) + circ(160, 164, 11, '#E0483E', 5) + circ(142, 174, 10, '#E0483E', 5) + circ(166, 182, 9, '#E0483E', 5));
ami('couronne-de-noel', () => circ(200, 200, 112, 'none', 92) + circ(200, 200, 112, 'none', 76, { stroke: '#3FA65A' })
  + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => tourne(ligne('M200,66 q14,14 0,30 M176,84 q14,10 6,28 M224,84 q-14,10 -6,28', 5, '#2F8F4A'), i * 30 + 15, 200, 200)).join('')
  + [[112, 130], [288, 130], [84, 224], [316, 224], [130, 300], [270, 300]].map(([x, y]) => circ(x, y, 10, '#E0483E', 5) + rond(x + 3, y - 3, 3, '#fff', { opacity: .7 })).join('')
  + yeux(200, 84, 20, 8.5) + joues(200, 100, 36, 9, 6) + bouche(200, 100, 'sourire', .8)
  + path('M200,312 l-62,-34 v72 Z', '#E0483E') + path('M200,312 l62,-34 v72 Z', '#E0483E') + path('M186,322 l-22,60 l30,-12 Z', '#E0483E') + path('M214,322 l22,60 l-30,-12 Z', '#E0483E') + circ(200, 312, 17, '#F0603A'));
ami('lettre-au-pere-noel', () => tourne(rect(48, 112, 304, 204, 14, '#FDF6E3') + ligne('M54,120 L200,226 L346,120', 6) + ligne('M54,308 L150,214 M346,308 L250,214', 4, '#D9CDAE')
    + coeur(200, 224, 17, '#E0483E', 5) + visage(200, 268, { ecart: 30, r: 10, db: 18, dj: 15 }), -6, 200, 214)
  + tourne(path('M250,112 C262,50 330,36 356,92 Q300,86 250,112 Z', '#E0483E') + path('M240,104 Q304,74 364,90 Q372,106 358,110 Q304,96 250,124 Q234,122 240,104 Z', '#FDFBF7') + circ(356, 96, 15, '#FDFBF7', 6), 8, 300, 100)
  + etoile(70, 80, 13, '#FFD23F', 4) + etoile(344, 340, 10, '#FFD23F', 4) + coeur(60, 340, 9, '#F27CA8', 4));
ami('traineau', () => path('M128,184 C104,120 150,74 200,80 C252,74 290,124 268,184 Z', '#B5793E') + ligne('M170,108 q30,-12 60,0', 5, '#8A5A2E')
  + rect(140, 44, 50, 46, 5, '#3FA65A') + ligne('M165,44 v46 M140,67 h50', 6, '#FFD23F') + tourne(rect(204, 34, 46, 50, 5, '#5CC8F0') + ligne('M227,34 v50 M204,59 h46', 6, '#F27CA8'), 10, 227, 60) + etoile(200, 36, 14, '#FFD23F', 5)
  + tuyau('M52,340 H296 C340,340 358,308 346,280', 8, '#FFD23F') + tuyau('M118,290 V340 M262,290 V340', 6, '#FFD23F')
  + forme('M56,198 C56,150 102,146 122,178 L258,178 C294,178 308,146 338,130 C352,182 340,264 300,290 L102,290 C72,290 56,252 56,198 Z', '#E0483E', ligne('M50,272 H350', 14, '#FFD23F') + ligne('M70,190 q20,-18 40,0', 6, '#FFD23F'))
  + reflet('M76,214 v30', 8, .4) + visage(198, 226, { ecart: 32, r: 11 }));
// ───────────────────────── LA RÉSERVE ─────────────────────────
// L'ami du jour est toujours un ÊTRE VIVANT : un animal, une personne, un personnage. Les objets dessinés plus haut (la
// galette, le sapin, la toupie…) ne sont donc plus des amis du jour ; leurs dessins restent ici, en réserve, pour un autre usage.
const OBJETS = ['galette-des-rois', 'crepe', 'oeuf-de-paques', 'poisson-d-avril', 'muguet', 'feu-d-artifice', 'sapin', 'boule-de-noel', 'sucre-d-orge', 'bougie',
  'chapeau-de-fete', 'chataigne', 'pomme-de-pin', 'nid', 'ruche', 'trefle', 'croissant', 'pot-de-miel', 'chocolat-chaud', 'sucette', 'manege', 'tente', 'igloo', 'moulin',
  'bateau-pirate', 'volcan', 'ile', 'arrosoir', 'tulipe', 'marguerite', 'goutte-d-eau', 'bonbon', 'tirelire', 'poupee-russe', 'lampion', 'boite-aux-lettres',
  'feuille-d-automne', 'chaussette-de-noel', 'valise', 'nichoir', 'coucou', 'buche-de-noel', 'couronne-de-noel', 'lettre-au-pere-noel', 'traineau'];
const RESERVE = {};
for (const c of OBJETS) { if (!D[c]) throw new Error('objet inconnu : ' + c); RESERVE[c] = D[c]; delete D[c]; }
// (non énumérables : Object.keys(D) ne donne que les amis)
Object.defineProperty(D, 'reserve', { value: RESERVE });
Object.defineProperty(D, 'outils', { value: { CH, OB, lunettes, moustache, barbe, cape, masque, CORPS_BETE, bete, pm, nez, tuyau, oeil, joue, OEUF, oiseau, reflet } });
module.exports = D;

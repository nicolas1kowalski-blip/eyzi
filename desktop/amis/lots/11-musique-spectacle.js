// LOT 11 — LA MUSIQUE, LA DANSE ET LE CIRQUE
// Monsieur Loyal, la funambule, le trapéziste, le marionnettiste, le danseur, la pianiste, le violoniste, la trompettiste,
// le saxophoniste, la flûtiste, le batteur, la danseuse de hip-hop, la danseuse de flamenco, l'accordéoniste.
const A = require('../atelier.js');
const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, bras, perso,
  CH, OB, lunettes, moustache, barbe, cape, masque, tuyau, oeil, joue, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (une canne, un archet, une baguette, un pied de cymbale)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// les notes de musique : une croche seule, deux croches liées
const croche = (x, y, c = T, k = 1, a = 0) => place(ligne('M7,-2 V-34 q4,12 15,15', 5, c) + g(ovale(0, 0, 9, 6.5, c), 'rotate(-18)'), x, y, k, a);
const croches = (x, y, c = T, k = 1, a = 0) => place(ligne('M7,-2 V-32 L33,-38 V-8', 5, c) + ligne('M7,-30 L33,-36', 8, c) + g(ovale(0, 0, 9, 6.5, c), 'rotate(-18)') + g(ovale(26, -6, 9, 6.5, c), 'rotate(-18 26 -6)'), x, y, k, a);
// un bras libre : comme celui du petit personnage, mais de la largeur qu'on veut (une manche ample), avec un motif possible
const dBras = (ex, ey, mx, my, courbe = 0) => `M${ex},${ey} Q${n((ex + mx) / 2 + courbe * (my - ey) * .5)},${n((ey + my) / 2 - courbe * (mx - ex) * .5)} ${mx},${my}`;
const manche = (ex, ey, mx, my, c, courbe = 0, l = 14, motif = '') => { const d = dBras(ex, ey, mx, my, courbe); return ligne(d, l + 13, T) + ligne(d, l, c) + (motif ? ligne(d, l, motif, { 'stroke-dasharray': '7 9', 'stroke-linecap': 'butt' }) : ''); };
const main = (x, y, p, r = 11) => circ(x, y, r, p, 6);
// pour dessiner soi-même les bras : ceux du petit personnage se rangent derrière le corps
const SANS_BRAS = { mainG: [186, 262], mainD: [214, 262] };
// une jambe d'un seul trait épais, un soulier (la cheville en haut au milieu, le bout vers la gauche ; sens = −1 : vers la droite),
// un chausson pointé (la cheville en haut, la pointe en bas)
const jambe = (d, c, l = 16) => ligne(d, l + 16, T) + ligne(d, l, c);
const SOULIER = 'M-17,0 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z';
const soulier = (x, y, c, sens = 1, a = 0, k = 1, dedans = '') => g(forme(SOULIER, c, dedans, n(8 / k)), `translate(${x} ${y}) rotate(${a}) scale(${sens * k} ${k})`);
const chausson = (x, y, c, a = 0, k = 1) => place(ell(0, 10, 11.5, 16, c, 7) + ligne('M-9,3 Q0,9 9,3', 3.5, fonce(c, .78)), x, y, k, a);
const pointe = (x, y, c, a = 0, k = 1) => place(path('M-12,-8 C-14,8 -9,30 0,32 C9,30 14,8 12,-8 Z', c, 7) + ligne('M-10,2 Q0,8 10,2', 3.5, fonce(c, .78)), x, y, k, a);

// ───────────────────────── MONSIEUR LOYAL ─────────────────────────
ami('monsieur-loyal', () => { const rouge = '#D9342B', or = '#FFD23F', noir = '#33272B', blanc = '#FDFBF7';
  const brandebourg = y => baton(`M178,${y} H222`, 4, or, 3) + circ(178, y, 5, or, 3.5) + circ(222, y, 5, or, 3.5);
  const epaulette = () => path('M146,238 Q148,214 178,220 L178,236 Q162,232 152,248 Z', or, 5) + ligne('M153,243 v9 M161,237 v9 M169,234 v9', 3.5, '#D9961C');
  const guidon = () => path('M200,176 C206,168 220,166 228,174 C233,180 240,178 240,166 C247,180 240,193 230,191 C218,191 208,187 200,186 Z', noir, 5);
  return perso({ peau: 1, cheveux: 'cotes', couleur: 'noir', manche: rouge, gants: blanc, jambes: blanc, chaussures: noir, bottes: true,
    chapeau: CH.hautdeforme(noir, rouge) + reflet('M162,40 Q164,58 163,72', 6, .28) + etoile(200, 94, 9, or, 3.5),
    derriere: path('M164,286 L144,352 L186,336 L200,304 L214,336 L256,352 L236,286 Z', fonce(rouge, .8)),
    tenue: TENUES.haut(rouge, { motif: path('M182,220 L200,256 L218,220 Z', blanc, 5) + [266, 280, 294].map(brandebourg).join('') }),
    surCorps: deux(epaulette) + path('M200,234 l-17,-10 v20 Z', noir, 4.5) + path('M200,234 l17,-10 v20 Z', noir, 4.5) + circ(200, 234, 5.5, or, 3.5),
    mainG: [96, 204, false, -.35], mainD: [298, 228, false, .35],
    visage: { bouche: 'grand', db: 30, ecart: 33, dj: 17 }, surVisage: deux(guidon),
    objet: tourne(baton('M298,300 V128', 6, noir, 4.5) + pave(294, 286, 8, 16, 2, or) + circ(298, 120, 11, or, 5) + rond(294, 116, 3.5, '#fff'), 14, 298, 228) + main(298, 228, blanc)
      + eclat(62, 172, 9, or) + eclat(80, 144, 5.5, '#fff', 3) }); });

// ───────────────────────── LA FUNAMBULE ─────────────────────────
ami('funambule', () => { const p = PEAUX[3], bleu = '#19B5B0', rose = '#F27CA8', noir = CHEVEUX.noir, or = '#FFD23F';
  const DOME = 'M-66,-128 C-66,-192 66,-192 66,-128 Q49.5,-114 33,-128 Q16.5,-114 0,-128 Q-16.5,-114 -33,-128 Q-49.5,-114 -66,-128 Z';
  const ombrelle = place(baton('M0,16 V-92', 5, '#A9713C', 4) + g(forme(DOME, rose, tache('M0,-178 Q-22,-160 -33,-128 L-16,-108 L0,-128 Z', '#FDFBF7') + tache('M0,-178 Q22,-160 33,-128 L50,-108 L66,-128 L74,-160 Z', '#FDFBF7') + ligne('M0,-176 Q-22,-160 -33,-128 M0,-176 L0,-128 M0,-176 Q22,-160 33,-128', 3.5) + reflet('M-46,-146 q6,-16 22,-24', 5, .5))
    + circ(0, -180, 6.5, or, 4), 'translate(0 32)'), 296, 204, 1.1, 26);
  const noeud = (x, y, a) => place(path('M0,0 l-12,-8 v16 Z', rose, 3.5) + path('M0,0 l12,-8 v16 Z', rose, 3.5) + circ(0, 0, 4, '#FBD3DF', 3), x, y, 1, a);
  return perso({ peau: 3, cheveux: 'frange', couleur: 'noir', manche: bleu, chaussures: rose,
    fond: ombrelle + circ(140, 84, 28, noir) + circ(260, 84, 28, noir) + reflet('M124,74 q6,-10 16,-12', 5, .3) + reflet('M244,74 q6,-10 16,-12', 5, .3),
    chapeau: noeud(150, 104, -30) + noeud(250, 104, 30),
    tenue: TENUES.haut(bleu, { col: or, motif: [[178, 252, 9], [222, 246, 7], [204, 272, 8], [232, 274, 5], [168, 276, 5]].map(([x, y, r]) => etoile(x, y, r, or, 3)).join('') }),
    bas: jambe('M214,300 L272,326', p) + pointe(274, 327, rose, -66, .95) + jambe('M188,298 L194,344', p) + soulier(196, 345, rose),
    surCorps: path('M152,282 Q200,294 248,282 L266,310 Q250,304 239,316 Q225,304 213,318 Q200,306 187,318 Q175,304 161,316 Q150,304 134,310 Z', rose) + ligne('M168,292 l-4,13 M200,297 v13 M232,292 l4,13', 3.5, '#D9578A'),
    pieds: ligne('M80,363 L186,372 H206 L350,361', 5.5),
    mainG: [98, 234, false, -.2], mainD: [296, 204, false, .4], visage: { yeux: 'cils', bouche: 'sourire' },
    objet: main(296, 204, p) }); });

// ───────────────────────── LE TRAPÉZISTE ─────────────────────────
ami('trapeziste', () => { const p = PEAUX[0], bleu = '#3F7FE0', blanc = '#FDFBF7', rouge = '#E0483E', corde = '#E8C98A';
  const cordes = deux(() => baton('M120,50 V12', 5, corde, 3.5) + ligne('M123,38 l-6,-5 M123,24 l-6,-5', 3, '#B98A4A'));
  const lui = perso({ peau: 0, cheveux: 'meche', couleur: 'roux', manche: 'peau',
    fond: cordes + baton('M106,50 H294', 9, '#C98B4A', 5) + reflet('M130,47 H200', 3, .5),
    tenue: { corps: path(CORPS, blanc) + decoupe(CORPS, [236, 256, 276].map(y => ligne(`M140,${y} H260`, 10, bleu)).join('')) + path(CORPS) + path('M178,218 Q200,244 222,218', p, 6) + path('M153,284 Q200,294 247,284 L248,302 Q200,314 152,302 Z', rouge, 6) + circ(200, 296, 5, '#FFD23F', 3.5) },
    bas: jambe('M186,298 Q190,324 204,342', p) + chausson(204, 342, rouge, -30) + jambe('M216,298 Q232,318 250,332', p) + chausson(250, 332, rouge, -44),
    objetDerriere: tourne(rect(124, 66, 27, 13, 4, rouge, 5), -9, 137, 72) + tourne(rect(249, 66, 27, 13, 4, rouge, 5), 9, 263, 72),
    pieds: '', mainG: [134, 50, false, 0], mainD: [266, 50, false, 0], visage: { bouche: 'grand' } });
  return tourne(lui, -15, 200, -60) + ligne('M176,286 q-16,20 -14,46 M150,300 q-10,14 -9,30', 5); });

// ───────────────────────── LE MARIONNETTISTE ─────────────────────────
ami('marionnettiste', () => { const p = PEAUX[2], creme = '#FDF3DC', violet = '#7E57C2', gris = '#9AA3B5', blanc = '#FDFBF7', rosec = '#F9B7CE';
  const GAINE = 'M-20,-14 Q0,-20 20,-14 L30,38 Q15,46 0,38 Q-15,46 -30,38 Z';
  const yeuxM = y => [-11, 11].map(x => rond(x, y, 4.6, T) + rond(x + 1.6, y - 1.8, 1.7, '#fff')).join('');
  const loup = place(deux(() => ell(-28, 4, 10, 7.5, gris, 5), 0)
    + forme(GAINE, '#E0483E', [[-12, 2], [10, -2], [0, 16], [-18, 26], [18, 24]].map(([x, y]) => rond(x, y, 4, '#fff')).join(''), 6)
    + deux(() => path('M-25,-46 L-30,-80 L-5,-60 Z', gris, 6) + tache('M-23,-56 L-25,-70 L-13,-60 Z', rosec), 0)
    + ell(0, -40, 29, 25, gris, 6) + ovale(0, -30, 16, 12, '#F4F5F9') + yeuxM(-45) + ovale(0, -36, 5.5, 4, T) + ligne('M-7,-27 q7,6 14,0', 3) + ovale(-20, -34, 5, 3.5, '#F48FA0') + ovale(20, -34, 5, 3.5, '#F48FA0'), 88, 210, 1.24, -8);
  const lapin = place(deux(() => ell(-28, 4, 10, 7.5, blanc, 5), 0)
    + forme(GAINE, '#3F7FE0', ligne('M-30,0 H30 M-30,14 H30 M-30,28 H30', 5, '#FFD23F'), 6)
    + deux(() => path('M-18,-56 C-30,-88 -16,-108 -6,-92 C-2,-80 -3,-66 -5,-58 Z', blanc, 6) + ligne('M-14,-68 q-3,-14 2,-22', 5, rosec), 0)
    + ell(0, -40, 27, 24, blanc, 6) + yeuxM(-44) + path('M-4,-36 h8 l-4,5 Z', '#F27CA8', 2.5) + ligne('M-6,-27 q3,4 6,0 q3,4 6,0', 3) + ovale(-18, -33, 5, 3.5, '#F48FA0') + ovale(18, -33, 5, 3.5, '#F48FA0'), 312, 210, 1.24, 8);
  return perso({ peau: 2, cheveux: 'boucles', couleur: 'chatain', manche: creme, jambes: '#6B4A3A', chaussures: '#33272B',
    tenue: TENUES.haut(creme, { motif: path('M160,226 Q176,218 188,224 L186,306 Q166,306 152,302 Z', violet, 6) + path('M240,226 Q224,218 212,224 L214,306 Q234,306 248,302 Z', violet, 6) + rond(200, 262, 4, '#C9B37A') + rond(200, 280, 4, '#C9B37A') + rond(180, 286, 3.5, '#FFD23F') + rond(220, 286, 3.5, '#FFD23F') }),
    surCorps: path('M200,234 l-17,-10 v20 Z', '#F08A2E', 4.5) + path('M200,234 l17,-10 v20 Z', '#F08A2E', 4.5) + circ(200, 234, 5.5, '#FFD23F', 3.5),
    mainG: [90, 220, false, 1.1], mainD: [310, 220, false, -1.1], visage: { bouche: 'grand', sb: 1.15 },
    objet: loup + lapin }); });

// ───────────────────────── LE DANSEUR ─────────────────────────
ami('danseur', () => { const p = PEAUX[4], blanc = '#FDFBF7', gris = '#9AA3B5', chausson = '#F3E3CF', pli = '#D5DAE6';
  const CHEMISE = 'M156,226 Q200,208 244,226 L252,292 Q200,304 148,292 Z';
  const couronne = () => { const d = 'M166,238 C82,232 72,104 180,50'; return ligne(d, 31, T) + ligne(d, 18, blanc) + ligne('M112,196 q-8,-14 -6,-30', 3.5, pli) + main(184, 47, p); };
  return perso({ peau: 4, cheveux: 'court', couleur: 'noir', ...SANS_BRAS,
    derriere: deux(couronne),
    tenue: { corps: path('M152,280 L248,280 L246,306 Q200,316 154,306 Z', gris) + path(CHEMISE, blanc) + path('M182,219 L200,250 L218,219 Z', p, 5) + ligne('M182,219 l-8,14 M218,219 l8,14', 5)
      + ligne('M166,250 q5,18 0,34 M234,250 q-5,18 0,34 M200,262 v24', 3.5, pli) },
    bas: jambe('M190,300 L193,364', gris, 14) + pointe(193, 368, chausson, 0, .9) + jambe('M212,304 L280,312 L222,336', gris, 14) + pointe(220, 337, chausson, 64, .8),
    pieds: '', visage: { yeux: 'joie', bouche: 'sourire' },
    objet: eclat(88, 64, 9, '#fff') + eclat(314, 78, 7, '#fff', 3) + eclat(112, 318, 6, '#fff', 3) + ligne('M302,296 q10,12 8,28', 4.5) }); });

// ───────────────────────── LA PIANISTE ─────────────────────────
ami('pianiste', () => { const p = PEAUX[0], vert = '#2FA36B', noir = '#33272B', ivoire = '#FDFBF7', or = '#FFD23F';
  const x0 = 104, l = 16;
  const clavier = deux(() => rect(98, 316, 18, 50, 5, noir) + pave(100, 352, 14, 8, 0, or))
    + rect(90, 254, 220, 72, 12, noir) + reflet('M104,263 H170', 4, .22)
    + pave(x0, 272, 12 * l, 42, 0, ivoire) + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => ligne(`M${x0 + i * l},272 V314`, 2.5, '#8A93A8')).join('')
    + [1, 2, 4, 5, 6, 8, 9, 11].map(i => pave(x0 + i * l - 5.5, 272, 11, 25, 2, noir)).join('')
    + rect(x0, 272, 12 * l, 42, 2, 'none', 5) + ligne(`M${x0},270 H${x0 + 12 * l}`, 3.5, '#E0483E');
  const noeud = place(path('M0,0 l-20,-13 q-6,13 0,26 Z', '#E0483E', 5) + path('M0,0 l20,-13 q6,13 0,26 Z', '#E0483E', 5) + circ(0, 0, 6.5, '#F27C6E', 4), 244, 84, 1, 22);
  return perso({ peau: 0, cheveux: 'long', couleur: 'roux', manche: vert, jambes: 'peau', chaussures: noir,
    tenue: TENUES.robe(vert, { motif: [[184, 227], [192, 232], [200, 234], [208, 232], [216, 227]].map(([x, y]) => circ(x, y, 4, ivoire, 2.5)).join('') }),
    surCorps: clavier, chapeau: noeud,
    mainG: [156, 300, true, -.45], mainD: [244, 300, true, .45], visage: { yeux: 'cils', bouche: 'grand' },
    objet: croches(72, 128, '#7E57C2', .95, -10) + croche(318, 120, '#E0483E', 1, 10) }); });

// ───────────────────────── LE VIOLONISTE ─────────────────────────
ami('violoniste', () => { const p = PEAUX[2], blanc = '#FDFBF7', bordeaux = '#9A2F4E', bois = '#D9812E', ebene = '#3A2A2A';
  const violon = place(path('M-40,0 C-40,-28 -10,-28 -5,-14 C-2,-7 6,-7 9,-14 C15,-26 38,-24 38,0 C38,24 15,26 9,14 C6,7 -2,7 -5,14 C-10,28 -40,28 -40,0 Z', bois, 7)
    + reflet('M-30,-12 q8,-8 18,-6', 4, .4) + ligne('M-3,-12 q-4,4 0,8 M-3,12 q-4,-4 0,-8', 3, ebene) + path('M-36,-5 L-16,-3.5 V3.5 L-36,5 Z', ebene, 0) + ovale(-30, 15, 8, 5.5, ebene)
    + ligne('M8,0 H84', 17, T) + ligne('M8,0 H82', 8, ebene) + ligne('M74,-13 V13 M83,-13 V13', 4.5) + circ(93, 0, 9, bois, 5) + rond(93, 0, 3, T)
    + ligne('M-9,-8 V8', 4, '#F7E2C0') + ligne('M-18,-2.6 H86 M-18,2.6 H86', 1.4, '#F4F6FA'), 242, 238, 1.15, 10);
  const archet = baton('M186,293 L310,158', 3.5, '#8A5A2E', 3) + ligne('M194,296 L313,166', 6.5, T) + ligne('M194,296 L313,166', 2.5, blanc) + path('M182,288 l9,8 l-7,8 l-9,-8 Z', ebene, 3.5);
  return perso({ peau: 2, cheveux: 'meche', couleur: 'noir', manche: blanc, jambes: '#3B4A6B', chaussures: '#33272B',
    tenue: TENUES.haut(blanc, { motif: path('M160,226 Q176,218 188,224 L186,306 Q166,306 152,302 Z', bordeaux, 6) + path('M240,226 Q224,218 212,224 L214,306 Q234,306 248,302 Z', bordeaux, 6) + rond(200, 270, 4, '#C9CCD6') + rond(200, 288, 4, '#C9CCD6') }),
    surCorps: path('M200,236 l-15,-9 v18 Z', bordeaux, 4.5) + path('M200,236 l15,-9 v18 Z', bordeaux, 4.5) + violon,
    mainG: [199, 279, true, -1.2], mainD: [310, 254, false, -.6], visage: { yeux: 'joie', bouche: 'sourire' },
    objet: archet + main(199, 279, p) + main(310, 251, p) + croche(98, 112, '#7E57C2', 1, -10) }); });

// ───────────────────────── LA TROMPETTISTE ─────────────────────────
ami('trompettiste', () => { const p = PEAUX[4], bleu = '#3F6FE0', or = '#FFC928', orf = '#E09A1A', jaune = '#FFD23F';
  const coulisse = 'M64,2 V22 Q64,32 74,32 H126 Q136,32 136,22 V2';
  const trompette = place(path(coulisse, 'none', 14) + path(coulisse, 'none', 6, { stroke: or })
    + ligne('M4,0 H146', 16, T) + ligne('M4,0 H146', 7.5, or)
    + [82, 100, 118].map(x => ligne(`M${x},-12 V-23`, 4) + ell(x, -25, 7.5, 4, '#FDFBF7', 3.5) + rect(x - 6.5, -12, 13, 36, 3.5, or, 4) + ligne(`M${x - 2.5},-6 V16`, 2.5, '#FFE98A')).join('')
    + path('M140,-7 C162,-8 176,-18 184,-38 Q193,0 184,38 C176,18 162,8 140,7 Z', or, 6) + ell(186, 0, 8, 37, orf, 5) + reflet('M150,-5 q16,-3 26,-14', 4, .6)
    + path('M-6,-8 L8,-4 V4 L-6,8 Z', '#E4E7EF', 4), 205, 192, 1, 3);
  return perso({ peau: 4, cheveux: 'boucles', couleur: 'noir', manche: bleu, jambes: 'peau', chaussures: '#FDFBF7',
    tenue: TENUES.robe(bleu, { ceinture: jaune, motif: path('M178,219 Q200,240 222,219 L226,228 Q200,252 174,228 Z', '#FDFBF7', 5) + ligne('M134,312 Q200,332 266,312', 6, jaune) }),
    chapeau: baton('M140,84 Q200,50 260,84', 9, jaune, 4) + place(path('M0,0 l-16,-12 q-5,12 0,24 Z', jaune, 4.5) + path('M0,0 l16,-12 q5,12 0,24 Z', jaune, 4.5) + circ(0, 0, 5.5, orf, 3.5), 252, 78, 1, 35),
    oreilles: circ(118, 176, 8, jaune, 4),
    mainG: [150, 282, true, -1.1], mainD: [304, 218, true, -1], visage: { bouche: 'o', db: 31, jx: 16, jy: 12, dj: 16 },
    objet: trompette + main(304, 219, p) + croches(318, 124, '#E0483E', .9, -8) + croche(366, 120, '#7E57C2', .9, 12) }); });

// ───────────────────────── LE SAXOPHONISTE ─────────────────────────
ami('saxophoniste', () => { const p = PEAUX[3], violet = '#6A4BC4', nuit = '#33384A', or = '#FFC928', orf = '#E09A1A', clairOr = '#FFE98A', noir = '#33272B', blanc = '#FDFBF7';
  const SAX = 'M232,214 L236,302 C236,346 306,346 306,300 L316,256 L274,252 L280,298 C280,318 262,318 262,300 L250,212 Z';
  const sax = baton('M198,189 L213,192', 6, noir, 3.5) + tuyau('M214,192 Q238,190 241,216', 8, or)
    + path(SAX, or) + reflet('M246,318 Q262,334 284,326', 5, .55) + ligne('M254,224 L263,296', 3, orf)
    + ell(295, 254, 21, 7.5, orf, 5) + [[242, 234, 6.5], [244, 256, 7], [246, 279, 7.5], [293, 296, 8]].map(([x, y, r]) => circ(x, y, r, clairOr, 3.5)).join('') + ligne('M228,246 h-8 M229,268 h-8', 4);
  const chapeau = tourne(path('M148,98 C140,56 168,44 200,44 C232,44 260,56 252,98 Q200,84 148,98 Z', violet) + path('M147,80 Q200,66 253,80 L252,98 Q200,84 148,98 Z', or, 5)
    + path('M112,100 Q200,70 288,100 Q294,116 276,116 Q200,92 124,116 Q106,116 112,100 Z', violet) + reflet('M164,58 q-6,8 -6,16', 5, .3)
    + path('M240,80 q18,-18 12,-40 q-18,10 -18,36 Z', '#E0483E', 4.5) + ligne('M240,78 q8,-14 9,-28', 2.5, '#A82A2A'), -6, 200, 100);
  const haut = perso({ peau: 3, cheveux: 'cotes', couleur: 'noir', manche: violet, sansJambes: true, chapeau,
    tenue: TENUES.haut(blanc, { motif: path('M160,226 Q176,218 190,224 L186,306 Q166,306 152,302 Z', violet, 6) + path('M240,226 Q224,218 210,224 L214,306 Q234,306 248,302 Z', violet, 6) }),
    surCorps: ligne('M178,224 Q204,252 238,248', 4),
    mainG: [238, 242, true, -.6], mainD: [254, 284, true, .5], visage: { yeux: 'joie', bouche: 'petit', db: 60 },
    surVisage: path('M188,204 q12,8 24,0 q-4,15 -12,15 q-8,0 -12,-15 Z', noir, 4),
    objet: sax + main(239, 244, p) + main(254, 285, p) });
  const deuxTons = pave(-34, -2, 18, 28, 0, noir) + ligne('M-16,0 V24', 3) + ligne('M-8,4 h12', 3, '#C9CCD6');
  return jambe('M186,296 L170,346', nuit) + soulier(170, 346, blanc, 1, 0, 1, deuxTons) + jambe('M214,296 L234,346', nuit) + soulier(234, 346, blanc, -1, 0, 1, deuxTons)
    + tourne(haut, -10, 200, 302) + croches(318, 196, '#7E57C2', .9, 8) + croche(342, 232, '#E0483E', .85, 14); });

// ───────────────────────── LA FLÛTISTE ─────────────────────────
ami('flutiste', () => { const p = PEAUX[1], rose = '#F27CA8', argent = '#DDE2EC', bleu = '#5C8DF0';
  const cle = x => circ(x, -1, 5.5, '#F7F8FB', 3);
  const flute = place(ligne('M26,0 H-152', 16, T) + ligne('M26,0 H-152', 7.5, argent) + ligne('M20,-2.5 H-146', 2, '#fff', { opacity: .8 }) + ligne('M26,0 h-7', 7.5, '#AEB5C6') + ligne('M-28,-4 v8 M-146,-4 v8', 2.5, '#8A93A8')
    + ell(5, -1, 9.5, 5.5, '#F7F8FB', 3) + rond(5, -1, 2.6, T) + [-64, -78, -118, -132].map(cle).join(''), 202, 193, 1, -6);
  return perso({ peau: 1, cheveux: 'long', couleur: 'noir', manche: rose, jambes: 'peau', chaussures: '#7E57C2',
    tenue: TENUES.robe(rose, { motif: path('M178,219 Q200,240 222,219 L226,228 Q200,252 174,228 Z', '#FDFBF7', 5) + ligne('M134,311 Q200,331 266,311', 6, '#FDFBF7') + [[170, 270], [200, 282], [230, 270], [156, 296], [186, 302], [216, 302], [246, 296]].map(([x, y]) => rond(x, y, 3.5, '#FBD3DF')).join('') }),
    chapeau: baton('M132,112 Q200,74 268,112', 8, bleu, 4) + etoile(244, 92, 10, '#FFD23F', 3.5),
    mainG: [103, 206, false, .4], mainD: [157, 201, true, .55], visage: { yeux: 'joie', bouche: 'o', db: 17, sb: .85 },
    objet: flute + main(103, 207, p) + main(157, 202, p) + croches(58, 138, bleu, .9, -10) + croche(98, 104, '#7E57C2', .9, 8) }); });

// ───────────────────────── LE BATTEUR ─────────────────────────
ami('batteur', () => { const p = PEAUX[1], rouge = '#E0483E', argent = '#C9CCD6', or = '#FFC928', orf = '#E09A1A', noir = '#33272B', jean = '#3F6FB5', bois = '#E8C08A';
  const baguette = (x, y, a) => place(baton('M0,8 V-70', 4.5, bois, 3.5) + ell(0, -73, 5, 6.5, bois, 3.5), x, y, 1, a);
  const pied = (x, y0) => baton(`M${x},${y0} V352`, 5, argent, 4) + baton(`M${x},350 L${x - 22},366`, 4, argent, 3.5) + baton(`M${x},350 L${x + 22},366`, 4, argent, 3.5);
  const tambour = pied(200, 322)
    + path('M138,270 V314 Q200,336 262,314 V270 Z', rouge) + reflet('M152,286 V306', 6, .3)
    + [[160, 3], [200, 7], [240, 3]].map(([x, dy]) => rect(x - 5, 284 + dy, 10, 22, 3, argent, 3.5)).join('')
    + path('M138,304 Q200,326 262,304 V316 Q200,338 138,316 Z', argent, 5)
    + ell(200, 270, 62, 16, argent) + ell(200, 269, 52, 11, '#FDFBF7', 4);
  const cymbale = pied(330, 232)
    + tourne(ell(330, 226, 50, 11, or) + ligne('M294,227 Q330,236 366,227', 2.5, orf) + path('M316,221 Q330,206 344,221 Z', or, 5) + circ(330, 208, 4.5, argent, 3.5) + reflet('M296,222 q12,-5 22,-5', 3.5, .7), -9, 330, 226)
    + ligne('M384,196 l11,-6 M388,214 h13 M382,232 l11,5', 4.5);
  return perso({ peau: 1, cheveux: 'pics', couleur: 'roux', manche: 'peau',
    tenue: TENUES.haut(noir, { motif: etoile(200, 244, 13, '#FFD23F', 3.5) }),
    chapeau: path('M126,122 Q200,98 274,122 L274,137 Q200,113 126,137 Z', '#19B5B0', 6) + path('M272,122 q28,-8 42,6 q-16,8 -28,4 q10,10 8,24 q-16,-6 -22,-22 Z', '#19B5B0', 6),
    bas: jambe('M178,300 L150,346', jean) + jambe('M222,300 L250,346', jean),
    pieds: soulier(148, 346, rouge, 1, 0, 1, pave(-34, -2, 19, 28, 0, '#FDFBF7') + ligne('M-15,0 V24', 3) + pave(-34, 16, 60, 10, 0, '#FDFBF7') + ligne('M-34,16 H24', 3)) + soulier(252, 346, rouge, -1, 0, 1, pave(-34, -2, 19, 28, 0, '#FDFBF7') + ligne('M-15,0 V24', 3) + pave(-34, 16, 60, 10, 0, '#FDFBF7') + ligne('M-34,16 H24', 3)),
    mainG: [106, 198, false, -.4], mainD: [292, 186, false, .4], visage: { bouche: 'grand', sb: 1.15 },
    surVisage: [[150, 172], [158, 180], [242, 180], [250, 172]].map(([x, y]) => rond(x, y, 2.2, '#C97B4A')).join(''),
    objet: tambour + cymbale + baguette(106, 198, -20) + main(106, 198, p) + baguette(292, 186, 24) + main(292, 186, p)
      + ligne('M60,150 q-8,10 -6,22 M342,104 q10,8 12,20', 4.5) }); });

// ───────────────────────── LA DANSEUSE DE HIP-HOP ─────────────────────────
ami('danseuse-de-hip-hop', () => { const p = PEAUX[3], violet = '#8B5CF6', vf = fonce('#8B5CF6', .8), rose = '#F2559A', gris = '#4A5568', gf = '#2F3848', blanc = '#FDFBF7', turq = '#19B5B0', jaune = '#FFD23F';
  const SWEAT = 'M150,228 Q200,206 250,228 L262,296 Q200,314 138,296 Z';
  const casquette = tourne(path('M124,122 C112,64 160,44 200,44 C240,44 288,64 276,122 Q200,100 124,122 Z', rose) + ligne('M200,46 Q194,74 200,102 M158,56 Q146,84 152,112 M242,56 Q254,84 250,110', 3, fonce(rose, .78))
    + path('M262,90 C296,70 338,80 350,102 C330,118 296,122 268,116 Z', fonce(rose, .82)) + reflet('M286,90 q20,-8 40,0', 4, .35) + circ(200, 44, 6.5, jaune, 4), 7, 200, 110);
  const basket = (x, y, sens, a) => soulier(x, y, blanc, sens, a, 1.3, pave(-34, 13, 60, 14, 0, turq) + ligne('M-34,13 H24', 2.5) + ligne('M-10,2 l-4,9 M-1,2 l-4,9', 3.5, rose));
  const anneau = x => circ(x, 180, 8, 'none', 9) + circ(x, 180, 8, 'none', 4, { stroke: jaune });
  return perso({ peau: 3, cheveux: 'long', couleur: 'brun', ...SANS_BRAS, chapeau: casquette,
    oreilles: anneau(119) + anneau(281),
    objetDerriere: manche(160, 240, 82, 138, violet, .3, 20) + ligne('M88,160 l20,-10', 5, vf) + main(79, 133, p, 12)
      + manche(240, 240, 306, 262, violet, -.4, 20) + ligne('M292,248 l-8,18', 5, vf) + main(310, 264, p, 12),
    tenue: { corps: forme(SWEAT, violet, path('M139,284 Q200,302 261,284 L264,298 Q200,316 136,298 Z', vf, 5)) + path('M170,258 Q200,250 230,258 L238,280 Q200,290 162,280 Z', fonce(violet, .9), 5)
      + path('M180,219 Q200,236 220,219 L224,227 Q200,246 176,227 Z', vf, 5) + ligne('M190,232 v20 M210,232 v16', 4, blanc) + rond(190, 254, 4, blanc) + rond(210, 250, 4, blanc) },
    bas: jambe('M216,300 L262,322 L250,344', gris, 24) + ligne('M246,318 q8,-2 12,-10', 4, gf) + jambe('M186,298 L158,340', gris, 24) + ligne('M150,318 l24,10', 4, gf),
    pieds: basket(250, 340, -1, 0) + basket(156, 338, 1, 0),
    visage: { yeux: 'clin', bouche: 'grand' },
    objet: eclat(56, 96, 9, jaune) + eclat(332, 208, 7, turq, 3) + ligne('M52,150 q-8,8 -8,20 M104,104 q8,-8 20,-8', 4.5) }); });

// ───────────────────────── LA DANSEUSE DE FLAMENCO ─────────────────────────
ami('danseuse-de-flamenco', () => { const p = PEAUX[2], rouge = '#E5352B', rf = '#BC2330', noir = CHEVEUX.noir, blanc = '#FDFBF7', or = '#FFD23F';
  const ROBE = 'M164,226 Q200,210 236,226 L242,264 C258,292 286,316 298,346 Q284,338 272,352 Q256,338 240,356 Q224,340 206,358 Q190,342 172,358 Q156,342 138,354 Q124,340 108,348 Q98,338 86,342 C106,310 148,292 158,264 Z';
  const vague = (x0, x1, y0, y1, nb) => { const dx = (x1 - x0) / nb, dy = (y1 - y0) / nb; let d = `M${x0},${y0}`; for (let i = 0; i < nb; i++) d += ` q${n(dx / 2)},${n(dy / 2 + 11)} ${n(dx)},${n(dy)}`; return d; };
  const pois = [[182, 238], [214, 234], [198, 254], [224, 256], [174, 258], [190, 280], [222, 284], [160, 290], [250, 296], [206, 302], [176, 308], [138, 316], [236, 316], [270, 322], [118, 334], [154, 338], [190, 334], [222, 340], [256, 342], [284, 340], [100, 342]];
  const robe = forme(ROBE, rouge, tache('M60,330 Q200,300 320,330 V380 H60 Z', rf) + pois.map(([x, y]) => rond(x, y, 4.6, blanc)).join('')
    + ligne(vague(140, 264, 296, 300, 5), 4.5) + ligne(vague(104, 290, 326, 328, 7), 4.5))
    + path('M158,262 Q200,274 242,262', 'none', 5) + path('M180,219 Q200,244 220,219', p, 6);
  const volant = () => path('M146,236 q-2,-16 14,-18 q14,-2 22,8 q-2,12 -14,16 q-14,4 -22,-6 Z', rouge, 6) + rond(160, 230, 3.5, blanc) + rond(172, 236, 3, blanc);
  const sect = (r, a1, a2) => `M0,0 L${n(r * Math.cos(a1 * Math.PI / 180))},${n(r * Math.sin(a1 * Math.PI / 180))} A${r},${r} 0 0 1 ${n(r * Math.cos(a2 * Math.PI / 180))},${n(r * Math.sin(a2 * Math.PI / 180))} Z`;
  const eventail = place(forme(sect(68, -158, -22), blanc, path(sect(68, -158, -22) + ' ' + sect(52, -158, -22), rouge, 0, { 'fill-rule': 'evenodd', stroke: 'none' })
      + [-141, -124, -107, -90, -73, -56, -39].map(a => ligne(`M0,0 L${n(70 * Math.cos(a * Math.PI / 180))},${n(70 * Math.sin(a * Math.PI / 180))}`, 2.5)).join('') + ligne(`M${n(52 * Math.cos(-158 * Math.PI / 180))},${n(52 * Math.sin(-158 * Math.PI / 180))} A52,52 0 0 1 ${n(52 * Math.cos(-22 * Math.PI / 180))},${n(52 * Math.sin(-22 * Math.PI / 180))}`, 3), 6)
    + path(sect(24, -158, -22), '#C98B4A', 5) + circ(0, 0, 5, or, 3.5), 298, 246, 1, 32);
  const fleur = (x, y) => path(`M${x - 20},${y + 10} q-14,-2 -18,-14 q14,-4 22,6 Z`, '#3FA65A', 4.5) + [0, 72, 144, 216, 288].map(a => circ(x + 11 * Math.cos((a - 90) * Math.PI / 180), y + 11 * Math.sin((a - 90) * Math.PI / 180), 9.5, rouge, 4.5)).join('') + circ(x, y, 6.5, or, 4);
  return perso({ peau: 2, cheveux: 'chignon', couleur: 'noir', manche: 'peau',
    oreilles: circ(119, 180, 7.5, or, 4) + circ(281, 180, 7.5, or, 4),
    tenue: { robe: true, corps: robe }, surCorps: deux(volant),
    bas: ell(180, 358, 16, 8, noir, 6) + ell(224, 358, 16, 8, noir, 6), pieds: '',
    chapeau: fleur(238, 64) + reflet('M176,48 q8,-10 20,-12', 5, .25),
    mainG: [98, 82, false, .6], mainD: [298, 246, true, .35], visage: { yeux: 'cils', bouche: 'sourire' },
    objet: eventail + main(298, 246, p) + ligne('M76,58 q-6,-10 -2,-22 M118,50 q4,-10 0,-20', 4.5) }); });

// ───────────────────────── L'ACCORDÉONISTE ─────────────────────────
ami('accordeoniste', () => { const p = PEAUX[0], marine = '#2F4F9A', blanc = '#FDFBF7', rouge = '#E0483E', vert = '#1F9E7A', ivoire = '#FFF3D6', ombre = '#E6CF9C', noir = '#33272B', or = '#FFD23F';
  // le soufflet s'ouvre en éventail : ses plis rayonnent autour d'un point placé loin sous les pieds
  const cx = 200, cy = 760, R1 = 432, R2 = 508, A0 = 11, N = 12, rad = Math.PI / 180, lc = 44;
  const pt = (r, a) => `${n(cx + r * Math.sin(a * rad))},${n(cy - r * Math.cos(a * rad))}`;
  const ang = i => -A0 + i * 2 * A0 / N, haut = [], bas = [];
  for (let i = 0; i <= N; i++) { haut.push(pt(R2 + (i % 2 ? 7 : -1), ang(i))); bas.push(pt(R1 - (i % 2 ? 7 : -1), ang(i))); }
  const SOUFFLET = 'M' + haut.join(' L') + ' L' + [...bas].reverse().join(' L') + ' Z';
  const plis = [...Array(N + 1).keys()].map(i => `M${haut[i]} L${bas[i]}`);
  const soufflet = forme(SOUFFLET, ivoire, [...Array(N).keys()].filter(i => i % 2).map(i => tache(`M${haut[i]} L${haut[i + 1]} L${bas[i + 1]} L${bas[i]} Z`, ombre)).join('') + ligne(plis.filter((_, i) => i % 2 === 0).join(' '), 3, '#B99A5A') + ligne(plis.filter((_, i) => i % 2).join(' '), 3.5));
  const y0 = cy - R2 - 8, h = R2 - R1 + 16, pas = (h - 20) / 8;
  const caisseG = tourne(rect(cx - lc, y0, lc, h, 10, vert) + reflet(`M${cx - lc + 8},${y0 + 12} v22`, 5, .3) + rect(cx - 32, y0 + 10, 26, h - 20, 3, blanc, 4)
    + [1, 2, 3, 4, 5, 6, 7].map(i => ligne(`M${cx - 32},${n(y0 + 10 + i * pas)} h26`, 2.5, '#8A93A8')).join('') + [1, 2, 4, 5, 6].map(i => pave(cx - 32, n(y0 + 10 + i * pas - 3.5), 15, 7, 2, noir)).join(''), -A0, cx, cy);
  const caisseD = tourne(rect(cx, y0, lc, h, 10, vert) + reflet(`M${cx + lc - 8},${y0 + 12} v22`, 5, .3) + pave(cx + 6, y0 + 9, 5, h - 18, 2, or)
    + [0, 1, 2, 3, 4, 5].map(i => [0, 1].map(j => circ(cx + 20 + j * 12, y0 + 16 + i * (h - 32) / 5, 3.8, blanc, 2.5)).join('')).join(''), A0, cx, cy);
  const foulard = path('M170,221 Q200,240 230,221 L230,233 Q200,254 170,233 Z', rouge, 6) + path('M212,240 q18,4 22,22 q-14,0 -22,-10 Z', rouge, 5) + path('M208,242 q2,18 -10,26 q-8,-10 -2,-24 Z', rouge, 5) + circ(209, 241, 7, fonce(rouge, .85), 4.5);
  const brasM = () => manche(164, 240, 72, 306, blanc, -.5, 14, marine);
  return perso({ peau: 0, cheveux: 'cotes', couleur: 'chatain', ...SANS_BRAS, chapeau: CH.beret('#2F3E63'), jambes: '#5C6B8A', chaussures: '#6B4A3A',
    derriere: deux(brasM),
    tenue: TENUES.haut(blanc, { motif: decoupe(CORPS, [232, 246, 260, 274, 288].map(y => ligne(`M140,${y} H260`, 7, marine)).join('')) + path(CORPS) }),
    surCorps: soufflet + caisseG + caisseD, surVisage: moustache('#9A5B2E'), visage: { yeux: 'joie', bouche: 'grand', db: 27 },
    objet: foulard + main(71, 306, p) + main(329, 306, p)
      + croches(300, 104, rouge, .95, 8) + croche(86, 128, '#7E57C2', .95, -12) }); });

module.exports = L;

// LOT 08 — LES OISEAUX
// L'hirondelle, la mésange, le moineau, le merle, la pie, le corbeau, le coucou, le pic vert, le faisan, le martin-pêcheur,
// le pélican, l'autruche, le colibri, les inséparables, le héron.
const A = require('../atelier.js');
const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, tuyau, oeil, joue, OEUF, oiseau, OB, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// L'oiseau de face du lot : le même œuf, les mêmes yeux et le même bec que oiseau() de dessins.js, mais avec des ailes et des
// pattes au choix (une aile levée, des doigts serrés sur une branche) et des détails sur les ailes.
const AILE = 'M108,214 C78,234 78,286 104,306 C122,294 126,252 124,220 Z', PATTE = 'M172,336 l-16,28 h40 l-8,-28 Z';
function piaf(o) {
  const c = o.c, bec = o.bec || '#FFB52E', ec = o.ecart ?? 34, aile = o.aile || fonce(c, .9);
  const uneAile = () => path(AILE, aile) + (o.surAile || '');
  return (o.fond || '')
    + (o.pattes !== undefined ? o.pattes : deux(() => path(PATTE, o.patte || bec, 6)))
    + forme(OEUF, c, (o.ventre ? ovale(200, 276, 62, 66, o.ventre) : '') + (o.dedans || ''))
    + (o.aileG !== undefined ? o.aileG : uneAile()) + (o.aileD !== undefined ? o.aileD : miroir(uneAile()))
    + (o.tete || '') + yeux(200, 182, ec, o.r ?? 11, o.yeux) + joues(200, 206, ec + 24, 13, 8, o.joue)
    + (o.becDessin || path('M182,198 h36 l-18,24 Z', bec, 6)) + (o.objet || '');
}
// une petite étincelle à quatre branches (ce qui brille)
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);

// ───────────────────────── L'HIRONDELLE (en vol) ─────────────────────────
ami('hirondelle', () => { const nuit = '#2F4196', nuit2 = '#5670CF', brique = '#C9553A', blanc = '#FDFBF7';
  const aile = () => forme('M164,184 C112,146 48,170 10,262 C58,216 108,214 152,244 Z', nuit, ligne('M158,206 C116,186 70,200 34,240', 5, nuit2) + ligne('M154,228 C124,214 96,216 70,232', 4, nuit2));
  const tout = forme('M178,286 C170,326 154,362 128,390 C164,382 190,358 200,332 C210,358 236,382 272,390 C246,362 230,326 222,286 Z', nuit, rond(170, 342, 5, blanc) + rond(230, 342, 5, blanc))
    + deux(aile)
    + forme('M200,158 C246,158 262,200 258,240 C254,282 232,306 200,306 C168,306 146,282 142,240 C138,200 154,158 200,158 Z', blanc, tache('M130,150 H270 V198 Q200,226 130,198 Z', nuit) + ligne('M184,262 q8,8 16,0 M204,276 q8,8 16,0 M180,284 q8,8 16,0', 3.5, '#D5DAE6'))
    + forme(dEll(200, 118, 70, 62), nuit, tache('M140,112 C150,84 186,84 200,100 C214,84 250,84 260,112 C268,150 240,186 200,186 C160,186 132,150 140,112 Z', brique) + ligne('M150,86 Q168,66 196,62', 6, nuit2))
    + yeux(200, 122, 30, 10.5) + joues(200, 144, 50, 11, 7) + path('M188,134 h24 l-12,16 Z', '#4A4753', 5);
  return tourne(tout, -16, 200, 215); });

// ───────────────────────── LA MÉSANGE ─────────────────────────
ami('mesange', () => { const jaune = '#FFD94A', bleu = '#4A90E2', bleuF = '#2F6FC4', marine = '#2B3A67', blanc = '#FDFBF7';
  const graine = place(forme('M0,-21 C-13,-6 -13,9 0,21 C13,9 13,-6 0,-21 Z', '#3A3540', ligne('M0,-18 V18 M-6,-8 V10 M6,-8 V10', 3, '#F4F5F9'), 5), 232, 270, 1, -25);
  return piaf({ c: jaune, aile: bleu, patte: '#7A8CA8',
    fond: path('M224,318 C252,338 270,364 278,392 C250,388 224,366 208,334 Z', bleuF),
    dedans: ovale(200, 186, 104, 54, blanc) + tache('M96,152 Q200,116 304,152 V84 H96 Z', bleu) + ligne('M150,108 Q170,96 196,94', 6, '#8FC0F5')
      + ligne('M166,182 C140,182 116,176 94,164', 8, marine) + ligne('M234,182 C260,182 284,176 306,164', 8, marine)
      + ligne('M98,216 Q200,270 302,216', 14, marine) + tache('M184,214 Q200,206 216,214 L212,246 Q200,252 188,246 Z', marine)
      + ligne('M168,290 q8,8 16,0 M196,306 q8,8 16,0 M150,270 q8,8 16,0', 3.5, '#F2B53C'),
    surAile: ligne('M90,254 q14,10 32,4', 5, blanc) + ligne('M98,272 q4,12 2,24 M110,268 q4,14 0,30', 3.5, bleuF),
    aileD: path('M290,212 C306,240 292,276 252,288 C238,286 232,272 242,264 C262,256 276,238 276,218 Z', bleu) + ligne('M286,244 q-8,18 -26,28', 3.5, bleuF) + graine,
    becDessin: path('M186,198 h28 l-14,19 Z', '#5A5560', 5) }); });

// ───────────────────────── LE MOINEAU ─────────────────────────
ami('moineau', () => { const beige = '#EAD6B6', ventre = '#F8EFDF', brun = '#A8663A', brunF = '#7A4A28', gris = '#8D95A6', pale = '#FBF3E3', noir = '#3A3540', corne = '#6B6470', mie = '#F8DE9C';
  const miette = (x, y, k = 1, a = 0) => place(path('M-12,-2 q2,-10 12,-8 q10,-6 14,4 q8,6 0,12 q-4,8 -14,4 q-12,2 -12,-12 Z', mie, 4.5) + rond(-2, 0, 2, '#D9A066') + rond(6, 3, 1.8, '#D9A066'), x, y, k, a);
  return piaf({ c: beige, aile: brun, bec: corne, patte: '#E8A08A',
    fond: path('M246,300 C290,298 322,276 340,246 C344,288 318,330 262,338 Z', brun) + ligne('M270,318 q30,-12 56,-44', 4, brunF),
    dedans: ovale(200, 292, 58, 50, ventre) + tache('M90,80 H310 V178 H90 Z', brun) + ovale(200, 106, 76, 36, gris)
      + ovale(150, 198, 56, 44, pale) + ovale(250, 198, 56, 44, pale)
      + tache('M170,212 Q200,200 230,212 C242,250 226,276 200,278 C174,276 158,250 170,212 Z', noir)
      + ligne('M118,264 v14 M130,288 v12 M282,264 v14 M270,288 v12', 4, '#CDAE85'),
    surAile: ligne('M90,248 q14,10 32,4', 5, pale) + ligne('M96,266 q4,14 2,28 M110,262 q4,16 0,34', 3.5, brunF),
    becDessin: path('M176,196 Q200,186 224,196 L200,226 Z', corne, 6) + miette(202, 232, 1.1, -8),
    objet: miette(108, 366, .8, 20) + miette(296, 370, .7, -30) }); });

// ───────────────────────── LE MERLE ─────────────────────────
ami('merle', () => { const noir = '#37333F', noir2 = '#4A4656', lueur = '#6F6C8C', or = '#FFC42E', bec = '#FF9F1C';
  return piaf({ c: noir, aile: noir2, bec, ventre: '#423E4C',
    fond: path('M150,318 C120,336 96,360 84,390 C116,390 150,372 172,340 Z', noir2),
    dedans: ligne('M136,156 Q146,122 176,106', 7, lueur) + ligne('M176,268 q8,8 16,0 M208,268 q8,8 16,0 M192,290 q8,8 16,0', 4, '#5C5870'),
    surAile: ligne('M96,262 q4,14 2,28 M110,256 q4,16 0,36', 3.5, lueur),
    aileD: path('M284,236 C314,226 340,196 350,154 C352,140 340,134 332,144 C328,128 312,128 310,144 C300,132 288,138 290,152 C278,170 270,192 268,214 Z', noir2) + ligne('M300,206 q18,-14 28,-38 M288,200 q12,-12 18,-30', 3.5, lueur),
    tete: rond(166, 182, 18, or) + rond(234, 182, 18, or), r: 10.5,
    becDessin: ell(200, 214, 15, 15, '#8F2437', 5) + ovale(200, 222, 8, 5, '#F77E93') + path('M176,201 Q200,184 224,201 Q200,212 176,201 Z', bec, 6) + path('M184,222 Q200,236 216,222 Q200,246 184,222 Z', bec, 5),
    objet: OB.notes(48, 112, '#7E57C2') }); });

// ───────────────────────── LA PIE (de profil, un anneau doré dans le bec) ─────────────────────────
ami('pie', () => { const noir = '#37333F', blanc = '#FDFBF7', bleu = '#2F62B8', bleu2 = '#6C9BEE', vert = '#14908C', vert2 = '#5AD8C4', gris = '#625D6C', or = '#FFD23F';
  return tuyau('M198,300 V364 h22 M234,296 V364 h22', 6, gris)
    + forme('M154,220 C112,220 62,212 20,192 C10,204 12,222 22,232 C62,256 106,272 144,280 Z', vert, ligne('M150,238 C104,236 60,226 22,208', 7, vert2) + ligne('M146,262 C108,256 70,244 34,228', 5, bleu2))
    + forme('M214,146 C170,160 132,206 118,266 C140,300 164,318 196,320 C250,322 300,280 302,222 C304,190 296,168 280,150 Z', noir, tache('M312,220 C270,250 220,262 108,282 V340 H312 Z', blanc))
    + forme('M250,184 C206,174 150,208 122,266 C172,280 232,254 256,206 Z', bleu, tache('M262,172 C216,164 178,182 152,214 C188,222 228,214 262,200 Z', blanc) + ligne('M140,260 C176,262 214,244 240,216', 4, bleu2) + ligne('M150,246 q14,4 26,0 M176,236 q14,2 24,-4', 3.5, '#1F4690'))
    + circ(346, 146, 17, 'none', 15) + circ(346, 146, 17, 'none', 7, { stroke: or }) + path('M346,157 l9,9 l-9,11 l-9,-11 Z', '#7FE0F0', 4)
    + forme(dEll(262, 116, 60, 56), noir, ligne('M216,98 Q230,72 258,66', 7, '#6F6C8C'))
    + path('M314,98 L364,120 L316,138 Z', gris) + ligne('M322,120 L352,121', 3.5, '#3F3B49')
    + rond(282, 110, 17, '#fff') + oeil(282, 110, 10.5) + joue(262, 142)
    + eclat(380, 140, 9, '#fff') + eclat(322, 178, 6, '#fff'); });

// ───────────────────────── LE CORBEAU (et son fromage) ─────────────────────────
ami('corbeau', () => { const noir = '#34334A', noir2 = '#454766', bleu = '#6C7FD0', bec = '#5F5D70', bois = '#9A6B3E';
  const doigts = x => tuyau(`M${x - 13},338 v16 M${x},340 v18 M${x + 13},338 v16`, 7, '#7A7890');
  return piaf({ c: noir, aile: noir2, bec,
    fond: path('M176,326 L166,396 L190,384 L200,398 L210,384 L234,396 L224,326 Z', noir2) + path('M172,108 L166,74 L188,92 L200,60 L212,92 L234,74 L228,108 Z', noir)
      + path('M48,340 Q200,326 352,340 L352,362 Q200,348 48,362 Z', bois) + ligne('M90,350 q30,-4 60,-4 M250,346 q30,0 60,4', 4, '#7A5230') + path('M336,340 q30,-36 56,-14 q-20,24 -56,14 Z', '#5DBB63', 6),
    pattes: doigts(170) + doigts(230),
    dedans: ligne('M136,156 Q146,122 176,106', 7, bleu) + ligne('M150,292 q8,8 16,0 M234,292 q8,8 16,0 M192,312 q8,8 16,0', 4, bleu),
    surAile: ligne('M96,262 q4,14 2,28 M110,256 q4,16 0,36', 3.5, bleu),
    tete: rond(166, 182, 17.5, '#F4F6FA') + rond(234, 182, 17.5, '#F4F6FA'),
    becDessin: forme(dEll(200, 262, 32, 30), '#FFDD6B', rond(186, 258, 6.5, '#F2AE2E') + rond(211, 274, 5.5, '#F2AE2E') + rond(208, 250, 4, '#F2AE2E') + rond(190, 280, 3.5, '#F2AE2E'))
      + path('M172,198 Q200,180 228,198 L208,238 Q200,246 192,238 Z', bec, 7) + ligne('M186,204 Q200,198 214,204', 3.5, '#8D8BA0') + rond(191, 214, 2.5, T) + rond(209, 214, 2.5, T) }); });

// ───────────────────────── LE COUCOU (l'oiseau) ─────────────────────────
ami('coucou', () => { const gris = '#8C9BB3', gris2 = '#6F7F9A', grisF = '#56637C', blanc = '#FDFBF7', jaune = '#FFC42E', bois = '#9A6B3E';
  const barres = [236, 249, 262, 275, 288, 301, 314, 327].map(y => ligne(`M132,${y} Q200,${y + 9} 268,${y}`, 4, gris2)).join('');
  const doigts = x => tuyau(`M${x - 13},340 v16 M${x},342 v18 M${x + 13},340 v16`, 7, jaune);
  const aile = () => path('M108,212 C70,222 50,262 64,302 C92,300 118,268 124,222 Z', gris2) + ligne('M76,270 q14,-8 22,-28 M92,284 q14,-10 20,-32', 3.5, grisF);
  return piaf({ c: gris, aile: gris2, bec: jaune,
    fond: forme('M214,318 C246,328 286,356 302,398 C270,400 234,380 202,338 Z', grisF, rond(246, 352, 5, blanc) + rond(266, 372, 5, blanc) + rond(284, 390, 6, blanc))
      + path('M52,342 Q200,330 348,342 L348,364 Q200,352 52,364 Z', bois) + ligne('M100,352 q30,-4 60,-4 M240,348 q30,0 60,4', 4, '#7A5230') + path('M66,342 q-22,-38 -52,-22 q14,28 52,22 Z', '#5DBB63', 6),
    pattes: doigts(170) + doigts(230),
    dedans: ovale(200, 282, 66, 62, blanc) + decoupe(dEll(200, 282, 66, 62), barres) + ligne('M140,150 Q150,120 178,104', 7, '#B4C0D4'),
    aileG: aile(), aileD: miroir(aile()),
    becDessin: ell(200, 214, 14, 15, '#8F2437', 5) + ovale(200, 222, 7, 5, '#F77E93') + path('M176,201 Q200,184 224,201 Q200,212 176,201 Z', jaune, 6) + path('M184,222 Q200,236 216,222 Q200,246 184,222 Z', jaune, 5),
    objet: OB.notes(300, 112, '#2F8FD0') }); });

// ───────────────────────── LE PIC VERT (accroché à son tronc) ─────────────────────────
ami('pic-vert', () => { const vert = '#6DB53B', vertF = '#4C9630', pale = '#DDEDA0', rouge = '#E0483E', noir = '#37333F', bec = '#6B6873', bois = '#A9713C', ecorce = '#8A5A2E', clairBois = '#F2D9A6';
  return forme('M296,12 C290,80 300,150 294,220 C290,290 298,340 292,398 H382 C376,330 386,260 380,190 C374,120 384,60 378,12 Z', bois,
      ligne('M318,44 q8,30 -2,60 M352,96 q-6,26 4,50 M326,196 q6,24 -2,44 M356,236 q-6,30 2,56 M320,318 q8,26 0,50 M354,330 q-4,20 2,44', 5, ecorce) + ovale(300, 118, 12, 16, clairBois))
    + path('M146,318 C160,350 214,384 296,396 C262,366 232,344 206,322 Z', '#3F6B34') + ligne('M176,338 C206,362 246,380 280,390', 4, '#2E5226')
    + tuyau('M246,258 L296,250 M244,290 L296,288', 6, '#8A93A8') + ligne('M296,244 l10,-5 M296,252 l12,1 M296,282 l10,-5 M296,290 l12,1', 5)
    + forme('M178,150 C136,162 108,214 114,274 C118,316 146,344 186,340 C230,336 258,296 258,240 C258,200 240,164 214,150 Z', vert, ovale(258, 256, 48, 88, pale) + ovale(118, 300, 30, 36, '#F4E04A'))
    + forme('M166,196 C136,208 124,254 136,302 C168,300 202,270 208,222 C200,204 186,196 166,196 Z', vertF, [[150, 290], [166, 280], [180, 266], [192, 250]].map(([x, y]) => rond(x, y, 4, '#EEF27A')).join('') + ligne('M150,220 C144,244 144,268 148,284 M168,214 C162,236 162,254 166,268', 3.5, '#3C7F25'))
    + forme(dEll(190, 108, 60, 56), vert, tache('M126,146 C132,110 180,90 256,98 V40 H126 Z', rouge) + ligne('M150,78 Q170,60 196,58', 6, '#F58A80')
      + tache('M256,100 C236,84 206,88 196,108 C190,128 210,142 236,138 C250,134 258,120 256,100 Z', noir) + ligne('M240,134 q-12,8 -26,4', 6, rouge))
    + rond(222, 112, 15, '#F4F6FA') + oeil(222, 112, 9.5) + joue(190, 142)
    + path('M242,94 L304,116 L244,128 Z', bec) + ligne('M250,112 L290,116', 3.5, '#4A4753')
    + path('M274,76 l12,-6 l2,12 Z', clairBois, 4) + path('M268,146 l12,4 l-8,10 Z', clairBois, 4) + ligne('M288,96 l-8,-12 M286,140 l-10,10', 4); });

module.exports = L;

// LOT 09 — LES HÉROS DES CONTES
// Cendrillon, le Petit Poucet, Boucle d'or, Guignol, la Belle au bois dormant, Raiponce, les trois petits cochons,
// le vilain petit canard, la petite poule rousse, Jack et le haricot magique, le prince, le pharaon, l'elfe, le géant, l'ange.
const A = require('../atelier.js');
const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, TETE, bras, perso,
  CH, OB, lunettes, moustache, barbe, cape, masque, CORPS_BETE, bete, pm, nez, tuyau, oeil, joue, OEUF, oiseau, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (un manche, une tige, un ruban)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// une petite fleur à cinq pétales
const fleur = (x, y, r, c, cc = '#FFD23F', w = 3) => [0, 72, 144, 216, 288].map(a => circ(x + r * Math.sin(a * Math.PI / 180), y - r * Math.cos(a * Math.PI / 180), r * .68, c, w)).join('') + circ(x, y, r * .56, cc, w);
// un arc de cercle (de l'angle a0 à l'angle a1, en degrés, dans le sens des aiguilles d'une montre)
const arc = (cx, cy, r, a0, a1) => { const p = a => [n(cx + r * Math.cos(a * Math.PI / 180)), n(cy + r * Math.sin(a * Math.PI / 180))], [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0},${y0} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1},${y1}`; };
// une boucle de cheveux : un rond, et sa spirale
const boucle = (x, y, r, c, f) => circ(x, y, r, c) + ligne(arc(x, y, r * .52, -20, 250) + ' ' + arc(x + r * .1, y + r * .06, r * .2, 120, 380), 4, f);
// un nœud de ruban (deux coques et le cœur du nœud)
const noeud = (x, y, l, h, c, w = 5) => path(`M${x},${y} l${-l},${-h} q${-l * .3},${h} 0,${2 * h} Z`, c, w) + path(`M${x},${y} l${l},${-h} q${l * .3},${h} 0,${2 * h} Z`, c, w) + circ(x, y, h * .5, c, w - 1);
// un caillou blanc
const caillou = (x, y, rx = 13, ry = 9.5, a = 0) => tourne(ell(x, y, rx, ry, '#FDFBF7', 5) + ligne(`M${n(x - rx * .1)},${n(y + ry * .45)} q${n(rx * .4)},${n(ry * .2)} ${n(rx * .6)},${n(-ry * .4)}`, 3, '#C9D0DC') + rond(x - rx * .35, y - ry * .3, 2.2, '#fff'), a, x, y);

// Le même petit personnage que perso() (voir kit.js), mais sa tête peut pencher : « penche » est l'angle, autour du cou.
function persoP(o = {}) {
  const peau = o.peauC || PEAUX[o.peau ?? 0], cheveu = CHEVEUX[o.couleur || 'brun'] || o.couleur;
  const co = (COIFFURES[o.cheveux || 'court'] || COIFFURES.court)(cheveu);
  const tenue = o.tenue || TENUES.haut('#5C8DF0');
  const manche = o.manche === 'peau' ? peau : (o.manche || '#5C8DF0');
  const ch = o.chaussures || '#6B4A3A', jambe = o.jambes === 'peau' ? peau : (o.jambes || '#3F4A6B');
  const mg = o.mainG || [128, 286], md = o.mainD || [272, 286], main = o.gants || peau;
  const brasG = bras(164, 236, mg[0], mg[1], manche, main, mg[3] ?? -.25), brasD = bras(236, 236, md[0], md[1], manche, main, md[3] ?? .25);
  const hautJ = tenue.robe ? (tenue.court ? 296 : 316) : 296;
  const soulier = 'M163,341 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z';
  const jambes = o.sansJambes ? '' : (o.bas !== undefined ? o.bas : [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), hautJ, 24, 346 - hautJ + 6, 8, jambe)).join(''))
    + (o.pieds !== undefined ? o.pieds : (path(soulier, ch) + miroir(path(soulier, ch))));
  const pen = d => (o.penche ? tourne(d, o.penche, 200, 216) : d);
  const tete = (o.sansOreilles ? '' : circ(TETE.x - 75, TETE.y + 8, 12, peau) + circ(TETE.x + 75, TETE.y + 8, 12, peau)) + (o.oreilles || '') + ell(TETE.x, TETE.y, TETE.rx, TETE.ry, peau);
  return (o.fond || '') + pen(co.derriere || '') + (o.derriere || '')
    + (mg[2] ? '' : brasG) + (md[2] ? '' : brasD) + (o.objetDerriere || '')
    + jambes + tenue.corps + (o.surCorps || '')
    + pen(tete + (o.sousVisage || '') + (o.sansVisage ? '' : visage(TETE.x, TETE.y + 8, o.visage || {})) + (o.surVisage || '') + (o.chapeauSeul ? '' : (co.devant || '')) + (o.chapeau || ''))
    + (mg[2] ? brasG : '') + (md[2] ? brasD : '') + (o.objet || '');
}

// ───────────────────────── CENDRILLON ─────────────────────────
ami('cendrillon', () => { const p = PEAUX[2], lilas = '#C9A9F2', lilasF = '#9C74D8', argent = '#EDF0F7', argentF = '#B9C2D2', ruban = '#7E57C2', verre = '#DDF3FB';
  const JUPE = 'M172,256 C120,264 94,314 86,350 Q200,384 314,350 C306,314 280,264 228,256 Z';
  const pantoufle = 'M-42,12 C-44,2 -32,-2 -20,-2 C-6,-2 6,-8 14,-18 C20,-26 34,-28 38,-20 C42,-8 40,8 38,22 L28,22 L26,6 C18,12 6,18 -6,20 C-20,22 -40,22 -42,12 Z';
  return perso({ peau: 2, cheveux: 'chignon', couleur: 'chatain', manche: '#E3D2FA', sansJambes: true,
    tenue: { robe: true, corps: ell(176, 368, 15, 9, verre, 5) + rond(171, 365, 3, '#fff') + ell(224, 368, 15, 9, p, 5)
      + forme(JUPE, argent, deux(() => tache('M200,244 C162,272 132,326 124,400 L60,400 L60,230 Z', lilas) + ligne('M200,244 C162,272 132,326 124,400', 5)
          + ligne('M158,290 Q132,318 122,350 M136,280 Q112,306 104,338', 4, lilasF))
        + ligne('M88,340 Q200,374 312,340', 5, '#fff', { 'stroke-dasharray': '0.1 13' })
        + [[200, 322, 8], [186, 348, 6], [215, 350, 6]].map(([x, y, r]) => etoile(x, y, r, lilasF, 0)).join('')
        + [[146, 322, 7], [258, 318, 7], [118, 312, 5], [284, 306, 5]].map(([x, y, r]) => eclat(x, y, r, '#fff', 0)).join(''))
      + path('M162,226 Q200,212 238,226 L232,262 Q200,270 168,262 Z', lilasF) + path('M180,220 Q200,240 220,220', p, 6) },
    mainG: [164, 294, true, -.4], mainD: [240, 294, true, .4], visage: { yeux: 'cils' },
    derriere: ligne('M176,74 Q200,60 224,74', 6, fonce(CHEVEUX.chatain, .78)),
    chapeau: noeud(200, 84, 26, 13, ruban) + ligne('M184,78 l-8,-4 M216,78 l8,-4', 3, clair(ruban, .45)) + circ(125, 172, 5, '#FDFBF7', 3.5) + circ(275, 172, 5, '#FDFBF7', 3.5),
    objet: place(path(pantoufle, verre, 5.5) + tache('M-36,12 C-36,4 -28,2 -18,2 C-6,2 6,-2 14,-12 L22,-4 C12,6 0,12 -10,14 C-20,16 -34,16 -36,12 Z', '#fff', { opacity: .55 })
        + ligne('M33,-14 v24', 4.5, '#fff') + ligne('M-34,8 q6,-6 14,-6', 4, '#fff') + etoile(-20, 8, 0, '#fff', 0), 203, 262, 1.22, 3)
      + circ(164, 294, 11, p, 6) + circ(240, 295, 11, p, 6)
      + eclat(126, 246, 13) + eclat(282, 240, 14) + eclat(298, 270, 8, '#fff', 3) }); });

// ───────────────────────── LE PETIT POUCET ─────────────────────────
ami('petit-poucet', () => { const p = PEAUX[1], lin = '#F4E9D2', linF = '#D9C9A8', rouge = '#D9553B', cuir = '#B5793E';
  const TUNIQUE = 'M156,228 Q200,210 244,228 L264,320 Q200,340 136,320 Z';
  return perso({ peau: 1, cheveux: 'cotes', couleur: 'brun', manche: lin, jambes: '#7A5236', chaussures: '#D9A066',
    tenue: { robe: true, corps: forme(TUNIQUE, lin, ligne('M150,296 Q200,312 250,296', 3.5, linF) + ligne('M174,250 q-4,30 -10,56 M228,254 q6,26 10,50', 3.5, linF))
      + path('M180,220 L200,252 L220,220', p, 6) + ligne('M190,238 l20,0 M194,246 l12,0', 3, '#A9713C')
      + rect(160, 282, 26, 24, 4, '#7BB86F', 4) + ligne('M164,288 h4 M174,288 h4 M164,298 h4 M174,298 h4', 2.5, '#3E8A45') },
    surCorps: baton('M170,224 L250,300', 5, cuir, 4)
      + circ(242, 292, 10, '#FDFBF7', 4.5) + circ(260, 290, 11, '#FDFBF7', 4.5)
      + path('M226,296 q26,-8 52,0 l4,30 q-30,14 -60,0 Z', cuir, 6) + path('M226,296 q26,-8 52,0 l-2,12 q-24,10 -48,0 Z', fonce(cuir, .82), 5) + circ(252, 310, 4.5, '#FFD23F', 3),
    chapeau: path('M158,54 C122,28 82,52 74,104 C90,86 108,84 122,96 C130,78 142,64 158,54 Z', rouge) + ligne('M92,74 q10,-14 26,-18', 4, fonce(rouge, .78))
      + path('M122,122 C112,60 160,36 204,38 C248,40 288,66 280,122 Q200,102 122,122 Z', rouge) + ligne('M170,58 Q190,48 214,50', 6, '#fff', { opacity: .4 })
      + tourne(rect(226, 62, 26, 22, 4, '#5C8DF0', 4) + ligne('M231,68 h4 M243,68 h4 M231,78 h4 M243,78 h4', 2.5, '#DCE8FF'), 14, 239, 73)
      + path('M118,116 Q200,94 282,116 Q286,134 276,136 Q200,114 124,136 Q114,134 118,116 Z', fonce(rouge, .8)) + ligne('M150,112 l2,14 M184,106 l1,14 M216,106 l-1,14 M250,112 l-2,14', 3, fonce(rouge, .6)),
    mainG: [106, 268, true, -.2], mainD: [262, 280, true, .3], visage: { bouche: 'grand' },
    surVisage: path('M176,112 q10,18 24,8 q10,14 26,2 q-4,-12 -8,-16 Z', CHEVEUX.brun, 5),
    objet: path('M246,270 q16,-10 30,0 l6,24 q-20,12 -40,0 Z', lin, 6) + ligne('M254,284 q8,4 16,0', 3, linF)
      + tourne(ell(126, 256, 9, 15, lin, 5), -29, 126, 256)
      + caillou(97, 283, 12, 9, -15)
      + caillou(124, 362, 14, 10, 8) + caillou(88, 350, 13, 9.5, -10) + caillou(56, 364, 12, 9, 12) }); });

// ───────────────────────── BOUCLE D'OR ─────────────────────────
ami('boucle-d-or', () => { const p = PEAUX[0], or = '#FFBF1F', orF = '#DD900C', vert = '#3FA65A', vertF = '#2E8A48';
  const TABLIER = 'M176,240 L224,240 L244,306 q-8,12 -15,2 q-7,12 -14.5,2 q-7.5,12 -14.5,2 q-7,12 -14.5,2 q-7.5,12 -14.5,2 q-7,12 -15,-10 Z';
  return perso({ peau: 0, cheveux: 'rien', manche: vert, jambes: '#FDFBF7', chaussures: '#E0483E',
    derriere: [[150, 84, 32], [200, 66, 34], [250, 84, 32]].map(([x, y, r]) => circ(x, y, r, or)).join('')
      + deux(() => boucle(116, 130, 31, or, orF) + boucle(104, 176, 30, or, orF) + boucle(114, 220, 27, or, orF)) + ovale(200, 112, 80, 52, or),
    tenue: TENUES.robe(vert, { motif: [[150, 286], [142, 310], [164, 322], [250, 286], [258, 310], [236, 322], [166, 250], [234, 250]].map(([x, y]) => rond(x, y, 4, '#BFE6A8')).join('')
      + path(TABLIER, '#FDFBF7', 6) + ligne('M176,240 L184,220 M224,240 L216,220', 5) + rect(187, 268, 26, 22, 6, '#FDFBF7', 4) + coeur(200, 279, 6, '#E0483E', 0)
      + path('M200,224 Q184,214 172,226 Q180,240 200,232 Q220,240 228,226 Q216,214 200,224 Z', '#FDFBF7', 5) }),
    chapeau: [[146, 114, 20], [174, 100, 21], [206, 96, 22], [238, 104, 21], [262, 124, 16]].map(([x, y, r]) => circ(x, y, r, or)).join('') + ovale(202, 92, 64, 24, or)
      + [[146, 114, 20], [174, 100, 21], [206, 96, 22], [238, 104, 21]].map(([x, y, r]) => ligne(arc(x, y, r * .5, -10, 240), 4, orF)).join('')
      + ligne('M168,62 Q190,48 216,52', 6, '#FFE9A0') + noeud(246, 70, 20, 11, vert) ,
    mainG: [130, 292, true, -.2], mainD: [286, 214, true, .5], visage: { bouche: 'grand' },
    objet: baton('M92,274 q-8,-9 0,-18 q8,-9 0,-18', 4, '#fff', 3) + baton('M116,272 q-8,-9 0,-18 q8,-9 0,-18', 4, '#fff', 3)
      + path('M66,284 q2,38 38,40 q36,-2 38,-40 Z', '#5C8DF0', 6) + ell(104, 284, 38, 9, '#F7E2B8', 6) + ligne('M72,300 q32,12 64,0', 5, '#fff') + ligne('M88,283 q8,-4 16,0 M108,286 q6,-3 12,0', 3, '#E2C48E')
      + circ(132, 296, 11, p, 6)
      + tourne(baton('M286,220 V172', 6, '#C9CCD6', 4) + ell(286, 156, 13, 18, '#DDE3EE', 5) + ligne('M281,150 q3,-6 8,-6', 3, '#fff'), 16, 286, 214) + circ(286, 214, 11, p, 6) }); });

// ───────────────────────── GUIGNOL ─────────────────────────
ami('guignol', () => { const p = '#FFD9B8', marron = '#8A5A2E', marronF = '#6B4423', noir = '#33272B';
  const VESTE = 'M156,226 Q200,210 244,226 L268,346 Q200,356 132,346 Z';
  return perso({ peauC: p, cheveux: 'cotes', couleur: 'noir', manche: marron, sansJambes: true,
    derriere: baton('M262,142 Q306,158 334,118', 12, noir, 4) + ligne('M285,139 l4,12 M300,137 l4,12 M313,130 l8,10', 3, '#7A6A76') + tourne(noeud(336, 114, 13, 8, '#E0483E', 4), -40, 336, 114),
    tenue: { robe: true, corps: forme(VESTE, marron, tache('M200,226 L176,232 L190,352 L210,352 L224,232 Z', fonce(marron, .86)))
      + path('M160,226 Q178,218 196,226 L190,266 L170,254 Z', marronF, 5) + path('M240,226 Q222,218 204,226 L210,266 L230,254 Z', marronF, 5)
      + [[184, 276], [216, 276], [182, 300], [218, 300]].map(([x, y]) => circ(x, y, 6.5, '#FFD23F', 3.5) + rond(x - 2, y - 2, 2, '#fff')).join('')
      + path('M186,218 L200,236 L214,218 Z', '#FDFBF7', 5) + noeud(200, 236, 27, 15, '#E0483E') },
    chapeau: path('M138,96 C136,64 166,54 200,54 C234,54 264,64 262,96 Q200,84 138,96 Z', noir)
      + path('M94,88 Q96,60 122,70 Q200,104 278,70 Q304,60 306,88 Q300,124 262,114 Q200,98 138,114 Q100,124 94,88 Z', noir) + ligne('M156,70 Q174,60 198,60', 5, '#fff', { opacity: .3 }) + ligne('M110,96 Q200,122 290,96', 3, '#7A6A76'),
    mainG: [120, 256, true, -.2], mainD: [290, 232, false, .4],
    visage: { bouche: 'grand', db: 28, joue: '#E8574E', jx: 13, jy: 13, dj: 20 },
    surVisage: ligne('M156,138 q14,-9 28,-1 M216,137 q14,-8 28,1', 6) + ell(200, 170, 9, 8, '#F7B08C', 5),
    objet: tourne(baton('M120,300 V134', 14, '#D9A066') + ligne('M116,152 v40 M124,212 v30', 3, '#B5793E'), -13, 120, 256) + circ(120, 256, 11, p, 6)
      + forme('M60,330 h280 v40 q0,8 -8,8 h-264 q-8,0 -8,-8 Z', '#D9342B', [88, 128, 168, 208, 248, 288, 328].map(x => pave(x - 10, 320, 20, 70, 0, '#FDF6E3')).join(''))
      + rect(52, 318, 296, 18, 7, '#C98B4A') + ligne('M70,327 h40 M150,327 h60 M250,327 h70', 3, '#A9713C') }); });

module.exports = L;

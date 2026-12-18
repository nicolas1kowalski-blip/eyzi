// LES AMIS DES PROCHAINS JOURS (lot 17) : l'elfe, le capybara, l'axolotl, le pangolin, le tatou, le lémurien, la DJ, l'horloger,
// le bébé manchot, le renard polaire, la chouette des neiges, le béluga, l'orque.
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, bras, perso,
  CH, OB, lunettes, moustache, barbe, cape, masque, CORPS_BETE, bete, pm, nez, tuyau, oeil, joue, OEUF, oiseau, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (un manche, une tige, une flûte)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// La bête assise de dessins.js, avec quelques libertés de plus : la tête peut pencher (penche) ou changer de forme (tete),
// chaque bras se dessine à part (brasG, brasD), un objet se glisse entre le ventre et les pattes (devant), sur la tête (surTete).
const BRAS = 'M142,254 C118,268 116,304 132,316 C146,318 153,300 151,276 Z';
const patte = (c, dedans = '') => forme(BRAS, c, dedans);
const leve = (dessin, angle) => tourne(dessin, angle, 146, 262);                      // le bras gauche, tourné autour de l'épaule
function assise(o) {
  const c = o.c, c2 = o.c2 || clair(c, .6), ty = o.ty ?? 138, trx = o.trx ?? 98, try_ = o.try ?? 84, ey = ty + (o.dy ?? 4), ec = o.ecart ?? 40;
  const tete = (o.oreilles || '') + forme(o.tete || dEll(200, ty, trx, try_), c, o.masque || '') + (o.sousVisage || '')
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
// des écailles qui se chevauchent comme des tuiles : la pointe en bas, puis tout le semis tourné de « angle » autour de (cx, cy)
const ecailles = (cx, cy, ex, ey, r, angle, c1, c2, w = 4) => { let s = ''; const pas = r * 1.9, h = r * 1.25, nb = Math.ceil(ex / pas) + 1, nl = Math.ceil(ey / h) + 1;
  for (let j = nl; j >= -nl; j--) for (let i = -nb; i <= nb; i++) { const x = cx + i * pas + (j & 1 ? pas / 2 : 0), y = cy + j * h, k = (j & 1) ? c1 : c2;
    s += path(`M${n(x - r)},${n(y - r * 1.6)} V${n(y - r * .3)} Q${n(x - r)},${n(y + r * .7)} ${n(x)},${n(y + r * 1.3)} Q${n(x + r)},${n(y + r * .7)} ${n(x + r)},${n(y - r * .3)} V${n(y - r * 1.6)} Z`, k, w)
      + ligne(`M${n(x)},${n(y + r * .25)} V${n(y + r * .8)}`, w * .7, fonce(k, .8)); }
  return tourne(s, angle, cx, cy); };

// ───────────────────────── L'ELFE ─────────────────────────
ami('elfe', () => { const p = PEAUX[1], blond = '#F9E9B0', vert = '#5DBB63', vf = '#2E8F4A', bois = '#C98B4A';
  const TUNIQUE = 'M160,226 Q200,210 240,226 L256,304 L242,318 L228,304 L214,320 L200,304 L186,320 L172,304 L158,318 L144,304 Z';
  const feuille = (x, y, a, s = 1, c = vert) => place(path('M0,0 C-10,-8 -10,-24 0,-32 C10,-24 10,-8 0,0 Z', c, 4) + ligne('M0,-5 V-23', 2.5, vf), x, y, s, a);
  const oreille = () => path('M132,126 C104,118 78,98 60,66 C94,76 132,96 142,150 C142,166 136,174 128,174 Z', p) + ligne('M124,140 C112,122 98,108 84,96', 4, fonce(p, .8));
  const soulier = () => path('M166,341 h26 q8,0 8,9 v5 q0,9 -9,9 h-36 q-18,0 -30,-26 q14,10 26,8 q6,-5 15,-5 Z', vf);
  const fl = t => [200 + 106 * t, 187 + 30 * t];
  return perso({ peau: 1, cheveux: 'long', couleur: blond, manche: vert, jambes: '#9A7B4F', sansOreilles: true,
    oreilles: deux(oreille),
    derriere: ligne('M132,170 q-8,50 -4,104 M268,170 q8,50 4,104 M150,250 v30 M250,250 v30', 4, '#E3CC80'),
    tenue: { corps: forme(TUNIQUE, vert, ligne('M150,262 Q200,274 250,262', 11, '#8A5A2E') + ligne('M176,296 v10 M224,296 v10 M200,292 v8', 3.5, vf))
      + rect(190, 258, 20, 18, 4, '#FFD23F', 4)
      + path('M156,228 Q200,212 244,228 L238,246 L226,238 L214,250 L200,240 L186,250 L174,238 L162,246 Z', vf, 6) + feuille(200, 252, 180, .7, '#B7E36A') },
    pieds: deux(soulier),
    chapeau: baton('M130,118 Q200,90 270,118', 4, '#FFD23F', 3.5) + feuille(150, 113, -52, .8) + feuille(250, 113, 52, .8) + feuille(174, 104, -26, .95) + feuille(226, 104, 26, .95) + feuille(200, 100, 0, 1.15, '#8FD46B') + circ(200, 101, 5.5, '#E0483E', 3.5),
    mainG: [237, 198, true, -.55], mainD: [282, 211, true, .45], visage: { yeux: 'joie', bouche: 'o' },
    objet: baton(`M${fl(0)} L${fl(1)}`, 12, bois) + [.3, .45, .6, .93].map(t => rond(fl(t)[0], fl(t)[1], t > .9 ? 0 : 3.2, T)).join('')
      + [.1, .97].map(t => ligne(`M${n(fl(t)[0] + 2)},${n(fl(t)[1] - 6.5)} L${n(fl(t)[0] - 2)},${n(fl(t)[1] + 6.5)}`, 3.5, '#8A5A2E')).join('')
      + circ(237, 198, 11, p, 6) + circ(282, 211, 11, p, 6) + OB.notes(306, 152) }); });

// ───────────────────────── LE CAPYBARA ─────────────────────────
ami('capybara', () => { const c = '#B8834F', c2 = '#DDB27E', f = '#8A5A34', nz = '#4A3226';
  const TETE = 'M122,112 C122,72 154,50 200,50 C246,50 278,72 278,112 L298,172 C304,214 262,234 200,234 C138,234 96,214 102,172 Z';
  const oeilCalme = x => path(`M${x - 12},116 h24 a12,12 0 0 1 -24,0 Z`, T, 0) + rond(x + 4, 121, 3, '#fff') + ligne(`M${x - 16},116 h32`, 5.5);
  const oiseau1 = () => ligne('M190,48 v10 M206,48 v10', 4, '#F08A2E') + path('M176,28 L146,20 L152,42 Z', '#F2B53C', 5)
    + ell(198, 26, 28, 25, '#FFD23F', 6) + path('M178,28 C182,44 204,46 208,30 C198,34 188,32 178,28 Z', '#F2B53C', 4.5)
    + path('M224,20 l18,7 l-18,7 Z', '#F08A2E', 5) + rond(212, 18, 4.5, T) + rond(213.5, 16.5, 1.6, '#fff') + ovale(210, 30, 6, 4, '#F48FA0', { opacity: .85 })
    + ligne('M192,2 q4,-12 12,-10', 4);
  return assise({ c, c2, tete: TETE, sansVisage: true,
    corps: 'M120,300 C114,238 156,214 200,214 C244,214 286,238 280,300 C280,350 244,366 200,366 C156,366 120,350 120,300 Z',
    surCorps: ligne('M138,264 l6,8 M262,264 l-6,8 M136,330 l8,4 M264,330 l-8,4', 4, f),
    pieds: deux(() => ell(156, 358, 32, 17, c) + ligne('M142,352 v10 M154,350 v12', 3.5, f)),
    oreilles: deux(() => tourne(ell(132, 66, 13, 19, f) + ovale(132, 68, 5.5, 10, '#5A3A24'), -32, 132, 70)),
    masque: pave(124, 134, 152, 116, 46, c2) + ligne('M180,66 l4,12 M200,62 v14 M220,66 l-4,12', 4, f),
    museau: joues(200, 148, 80, 13, 8) + oeilCalme(146) + oeilCalme(254)
      + path('M166,150 Q200,138 234,150 Q238,172 200,176 Q162,172 166,150 Z', nz, 5) + ligne('M182,158 q5,6 10,2 M218,158 q-5,6 -10,2', 3.5, '#9A7560') + ligne('M200,178 v12', 4.5) + path('M192,199 h16 v11 q-8,5 -16,0 Z', '#FDF6E3', 3.5) + ligne('M200,200 v12', 2.5) + bouche(200, 190, 'chat', 1.25)
      + [[156, 186], [166, 198], [152, 204], [244, 186], [234, 198], [248, 204]].map(([x, y]) => rond(x, y, 2.6, f)).join('')
      + ligne('M226,204 C244,212 262,212 276,200', 5, '#3E9148') + path('M274,202 q12,-16 26,-10 q-6,16 -26,10 Z', '#5DBB63', 4.5),
    surTete: oiseau1() }); });

// ───────────────────────── L'AXOLOTL ─────────────────────────
ami('axolotl', () => { const c = '#FBC6D6', c2 = '#FDE6EC', v = '#F0568A', vf = '#C93A6E';
  const franges = l => [.28, .5, .72, .92].map(t => `M0,${n(-l * t)} l-17,-9 M0,${n(-l * t)} l17,-9`).join(' ');
  const branchie = (x, y, a, l) => place(ligne(`M0,0 V${-l} ${franges(l)}`, 22, T) + ligne(`M0,0 V${-l}`, 13, v) + ligne(franges(l), 11, v) + ligne(`M0,${-l * .2} V${-l * .86}`, 4, '#F98FB2'), x, y, 1, a);
  const main = () => ligne('M100,246 l-16,-10 M96,254 l-19,-1 M98,262 l-15,9', 13, T) + ligne('M100,246 l-16,-10 M96,254 l-19,-1 M98,262 l-15,9', 5, c) + tuyau('M150,268 Q124,268 102,254', 15, c);
  return assise({ c, c2, ty: 134, trx: 112, try: 76, sansVisage: true,
    fond: deux(() => branchie(124, 92, -42, 70) + branchie(100, 126, -76, 76) + branchie(104, 162, -108, 64)),
    queue: forme('M246,296 C300,340 376,316 372,226 C346,262 310,272 268,270 Z', '#F79AB8', tache('M240,318 C300,332 348,300 366,246 C340,286 300,296 262,292 Z', c)) + ligne('M300,292 q14,-4 24,-14 M330,300 q14,-8 22,-22', 3.5, vf),
    surCorps: [[178, 262], [226, 270], [168, 300], [234, 312]].map(([x, y]) => rond(x, y, 4, '#F79AB8')).join(''),
    pieds: deux(() => ell(158, 358, 30, 17, c) + ligne('M144,352 v10 M156,350 v12 M168,352 v10', 3.5, '#E58AA8')),
    brasG: main(),
    masque: [[150, 86], [168, 76], [240, 80], [256, 92], [200, 72]].map(([x, y]) => rond(x, y, 4.5, '#F79AB8')).join(''),
    museau: yeux(200, 128, 62, 9) + joues(200, 152, 84, 14, 9, '#F26D93') + ligne('M146,150 Q200,196 254,150', 6) + ligne('M142,146 q4,6 8,5 M258,146 q-4,6 -8,5', 4.5) + rond(191, 140, 2.4, vf) + rond(209, 140, 2.4, vf),
    objet: circ(186, 34, 10, '#DDF3FB', 4, { 'fill-opacity': .85 }) + rond(183, 31, 2.5, '#fff') + circ(210, 14, 6.5, '#DDF3FB', 3.5, { 'fill-opacity': .85 }) }); });

// ───────────────────────── LE PANGOLIN ─────────────────────────
ami('pangolin', () => { const b1 = '#B5793E', b2 = '#9A6230', peau = '#EBCBA4', pf = '#C99F70';
  const CORPS_P = 'M112,250 C102,160 160,84 240,84 C316,84 368,150 362,236 C358,300 310,342 236,342 C166,342 118,316 112,250 Z';
  const QUEUE = 'M330,200 C404,250 392,372 290,378 C210,382 120,380 76,356 C50,342 44,312 60,302 C76,294 88,306 96,318 C120,340 200,330 260,320 Z';
  const TETE_P = 'M176,166 C130,148 86,170 68,214 C58,236 36,252 28,268 C24,284 38,292 56,288 C92,282 140,292 176,268 C206,248 210,186 176,166 Z';
  const CASQUE = 'M176,166 C140,152 100,164 78,196 C112,182 150,190 166,216 C172,234 184,248 196,240 C204,214 198,180 176,166 Z';
  const griffes = (x, y, a) => place([-12, 0, 12].map(dx => path(`M${dx - 5},0 q5,13 10,0 Z`, '#FDF6E3', 3.5)).join(''), x, y, 1, a);
  return forme(QUEUE, b2, ecailles(220, 340, 220, 80, 21, 82, b1, b2))
    + forme(CORPS_P, b2, ecailles(236, 212, 180, 180, 25, -38, b1, b2))
    + ell(292, 350, 38, 17, peau) + griffes(272, 362, 16)
    + forme(TETE_P, peau, decoupe(CASQUE, ecailles(150, 200, 70, 70, 14, -50, b1, b2, 3.5)) + path(CASQUE, 'none', 5))
    + ell(178, 232, 9, 13, pf, 5)
    + oeil(118, 222, 10.5) + joue(140, 252) + rond(31, 270, 7, T) + rond(33, 268, 2.2, '#fff', { opacity: .7 }) + ligne('M60,272 q16,10 34,2', 5)
    + path('M196,268 C172,270 144,298 130,322 C124,340 142,350 156,340 C178,324 204,312 214,292 Z', peau) + griffes(136, 334, 38); });

// ───────────────────────── LE TATOU ─────────────────────────
ami('tatou', () => { const car = '#C9A5AB', carF = '#A5838C', carC = '#E3CBCD', sk = '#F6CFCB', skF = '#DDA7A8';
  const CARA = 'M72,262 C62,170 122,100 196,100 C262,100 306,150 304,238 C304,270 290,290 268,294 C210,304 150,304 104,294 C84,290 74,278 72,262 Z';
  const TETE_T = 'M262,176 C300,150 346,168 372,214 C382,230 396,240 392,256 C388,270 370,272 352,268 C320,276 282,272 262,250 C246,230 246,196 262,176 Z';
  const patteT = (x, c, a = 0) => tourne(rect(x, 268, 34, 82, 14, c) + ligne(`M${x + 8},343 v7 M${x + 17},344 v7 M${x + 26},343 v7`, 4, '#fff'), a, x + 17, 282);
  const semis = (x0, x1, y0 = 112, nl = 10, r = 4.5) => { let s = ''; for (let j = 0; j < nl; j++) for (let x = x0 + (j & 1 ? 10 : 0); x < x1; x += 20) s += rond(x, y0 + j * 19, r, carF); return s; };
  const bandes = [0, 1, 2, 3, 4].map(i => ligne(`M${161 + i * 18},90 Q${151 + i * 18},200 ${161 + i * 18},312`, 18, i % 2 ? car : carC)).join('') + [0, 1, 2, 3, 4, 5].map(i => ligne(`M${152 + i * 18},90 Q${142 + i * 18},200 ${152 + i * 18},312`, 4.5)).join('');
  const oreilleT = (x, y, a, c) => place(path('M0,0 C-18,-34 -12,-72 6,-84 C24,-70 30,-34 22,0 Z', c) + tache('M5,-10 C-5,-34 -1,-56 8,-66 C17,-54 19,-32 15,-10 Z', '#F9A9B4'), x, y, .9, a);
  const tete = oreilleT(262, 186, -16, skF) + oreilleT(288, 178, 8, sk)
    + forme(TETE_T, sk, tache('M240,150 C300,140 346,160 368,206 C334,192 296,198 240,236 Z', car) + semis(250, 370, 160, 4, 3.5) + ligne('M368,206 C334,192 296,198 250,230', 4.5))
    + oeil(326, 226, 10) + joue(304, 250) + rond(387, 252, 7.5, T) + rond(389, 250, 2.4, '#fff', { opacity: .7 }) + ligne('M344,256 q14,10 30,3', 5);
  return forme('M92,240 C62,236 40,216 30,184 C66,186 98,202 112,226 Z', car, ligne('M50,188 q-6,14 0,28 M70,194 q-6,16 0,32 M90,204 q-4,14 0,28', 4, carF))
    + patteT(128, skF) + patteT(238, skF)
    + patteT(92, sk) + patteT(206, sk, -32)
    + forme(CARA, car, semis(60, 320) + bandes + ligne('M74,266 C110,290 262,292 303,252', 4.5, carF)) + ligne('M112,150 Q128,124 150,114', 7, '#fff', { opacity: .5 })
    + place(echelle(tete, 1.16, 270, 240), -14, 0); });

// ───────────────────────── LE LÉMURIEN ─────────────────────────
ami('lemurien', () => { const c = '#A9ADB8', b = '#FDFBF7', nr = '#3A3540';
  const Q = 'M258,330 C322,350 366,308 356,238 C348,178 328,126 348,84 C356,66 376,64 382,80';
  const main = pave(100, 296, 70, 30, 0, nr) + ligne('M112,296 h46', 3.5);
  return assise({ c, c2: b, pied: nr, ecart: 40, r: 9.5,
    queue: ligne(Q, 46, T) + ligne(Q, 34, b) + ligne(Q, 34, nr, { 'stroke-dasharray': '24 26', 'stroke-dashoffset': 12, 'stroke-linecap': 'butt' }) + rond(382, 80, 17, nr),
    brasG: leve(patte(c, main), 104), brasD: miroir(patte(c, main)),
    oreilles: deux(() => path('M122,108 C96,90 92,52 112,34 C140,42 160,64 164,88 Z', b) + tache('M124,92 C110,78 108,60 118,50 C134,58 144,70 148,84 Z', '#F9B7CE')),
    masque: ovale(200, 164, 92, 68, b) + deux(() => tache('M126,150 C124,120 152,108 176,120 C192,130 192,154 180,166 C162,178 130,172 126,150 Z', nr)),
    sousVisage: rond(160, 142, 16, '#F9A03F') + rond(240, 142, 16, '#F9A03F'), museau: nez(182, nr) }); });

// ───────────────────────── LA DJ ─────────────────────────
ami('dj', () => { const p = PEAUX[4], tur = '#19B5B0', rose = '#F27CA8', vio = '#7E57C2';
  const croche = (x, y, c = T, k = 1, a = 0) => place(ligne('M0,0 v-32 q12,2 16,14', 5, c) + ovale(-7, 0, 9, 6.5, c), x, y, k, a);
  const casque = baton('M120,142 C110,36 290,36 280,142', 11, tur) + deux(() => rect(102, 126, 32, 56, 14, rose) + ligne('M112,142 v24', 4.5, '#fff', { opacity: .6 }));
  const table = rect(112, 340, 176, 26, 5, '#3B3550') + ligne('M140,353 h120', 4, vio)
    + rect(78, 274, 244, 72, 12, '#5A5478') + ligne('M90,284 h220', 4, '#7A749A', { opacity: .9 })
    + circ(140, 311, 31, '#22232E', 6) + circ(140, 311, 20, 'none', 2, { stroke: '#6A6488' }) + circ(140, 311, 11, rose, 4) + rond(140, 311, 2.6, T) + ligne('M118,300 q6,-10 16,-13', 3.5, '#fff', { opacity: .5 })
    + ligne('M196,286 L182,312', 5, '#C9CCD6') + circ(198, 286, 6, '#C9CCD6', 4)
    + [[226, tur, 300], [250, '#FFD23F', 318], [274, rose, 306]].map(([x, k, y]) => ligne(`M${x},292 v40`, 5, '#33272B') + rect(x - 9, y - 6, 18, 12, 4, k, 4)).join('')
    + circ(300, 300, 7, '#E0483E', 4) + circ(300, 324, 7, '#8FE06B', 4);
  return perso({ peau: 4, cheveux: 'boucles', couleur: 'noir', manche: 'peau', sansJambes: true, pieds: '',
    tenue: TENUES.haut(vio, { motif: etoile(200, 254, 15, '#FFD23F', 4) }),
    chapeau: casque, mainG: [160, 290, false, -.2], mainD: [300, 186, false, .5], visage: { yeux: 'joie', bouche: 'grand' },
    objet: table + bras(164, 240, 160, 298, p, p, -.2)
      + croche(62, 122, vio, 1, -10) + place(ligne('M0,0 v-30 l22,-7 v30', 5, rose) + ovale(-7, 0, 9, 6.5, rose) + ovale(15, -7, 9, 6.5, rose), 330, 122, 1, 8)
      + eclat(92, 62, 10) + eclat(338, 232, 8) }); });

// ───────────────────────── L'HORLOGER ─────────────────────────
ami('horloger', () => { const p = PEAUX[2], or = '#FFD23F', orF = '#E0A92A', gilet = '#2E6F5A';
  const engrenage = (x, y, r, c = '#C9CCD6') => [0, 45, 90, 135].map(a => tourne(rect(x - r * .24, y - r * 1.3, r * .48, r * 2.6, 2, c, 4), a, x, y)).join('') + circ(x, y, r, c, 4) + circ(x, y, r * .38, '#FDFBF7', 3.5);
  const montre = (x, y, r) => circ(x, y - r - 17, 8, 'none', 10) + circ(x, y - r - 17, 8, 'none', 4, { stroke: or }) + rect(x - 7, y - r - 12, 14, 14, 3, orF, 4.5)
    + circ(x, y, r, or, 7) + ligne(`M${x - r * .62},${y - r * .5} q${r * .2},${-r * .3} ${r * .5},${-r * .34}`, 4, '#fff', { opacity: .7 })
    + circ(x, y, r * .72, '#FDFBF7', 4) + [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => tourne(ligne(`M${x},${n(y - r * .6)} v${a % 90 ? 2 : 5}`, 2.5), a, x, y)).join('')
    + ligne(`M${x},${y} l${n(-r * .3)},${n(-r * .22)} M${x},${y} l${n(r * .18)},${n(-r * .5)}`, 4) + rond(x, y, 3.2, '#E0483E');
  const chaine = pts => pts.map(([x, y]) => circ(x, y, 4, or, 3)).join('');
  return perso({ peau: 2, cheveux: 'cotes', couleur: 'gris', manche: '#F4F6FA', jambes: '#5C5466', chaussures: '#33272B',
    tenue: TENUES.haut('#F4F6FA', { motif: path('M160,226 Q172,220 181,221 L198,264 L198,307 Q172,308 152,302 Z', gilet, 6) + path('M240,226 Q228,220 219,221 L202,264 L202,307 Q228,308 248,302 Z', gilet, 6)
      + rond(191, 278, 4, or) + rond(191, 294, 4, or) + ligne('M214,282 h22', 3.5, fonce(gilet, .7)) + ligne('M194,280 Q210,296 224,284', 3, or) }),
    surCorps: path('M200,232 l-17,-10 v20 Z', '#E0483E', 5) + path('M200,232 l17,-10 v20 Z', '#E0483E', 5) + circ(200, 232, 6, '#E0483E', 4),
    mainG: [122, 264, true, -.2], mainD: [306, 178, false, .5], visage: { bouche: 'grand', db: 27 },
    surVisage: ligne('M127,140 L156,150 M186,150 L272,128', 4.5, '#4A4550') + circ(170, 158, 18, '#4A4550', 6) + circ(170, 158, 11.5, '#CDEFFF', 3.5) + rond(170, 159, 6.5, T) + rond(172.5, 156.5, 2.4, '#fff') + ligne('M160,150 q4,-5 9,-5', 3, '#fff', { opacity: .9 })
      + moustache('#C9CCD6') + ligne('M216,138 q12,-7 24,-1', 6, '#C9CCD6'),
    objet: engrenage(110, 242, 17) + circ(122, 264, 11, p, 6)
      + chaine([[306, 192], [308, 202], [308, 212]]) + montre(308, 268, 29) + circ(306, 180, 11, p, 6) }); });

// ───────────────────────── LES OISEAUX DU FROID ─────────────────────────
// L'oiseau de face de dessins.js, avec des ailes qu'on peut lever ou décorer, des pattes à part, des joues qu'on rapproche (ej).
const AILE = 'M108,214 C78,234 78,286 104,306 C122,294 126,252 124,220 Z';
function piaf(o) {
  const c = o.c, bec = o.bec || '#FFB52E', ec = o.ecart ?? 34, ey = o.ey ?? 182;
  const aile = () => forme(AILE, o.aile || fonce(c, .9), o.aileMotif || '');
  return (o.fond || '')
    + (o.pattes ?? deux(() => path('M172,336 l-16,28 h40 l-8,-28 Z', o.patte || bec, 6)))
    + forme(OEUF, c, (o.ventre ? ovale(200, 276, 62, 66, o.ventre) : '') + (o.dedans || ''))
    + (o.aileG ?? aile()) + (o.aileD ?? miroir(aile()))
    + (o.tete || '') + yeux(200, ey, ec, o.r ?? 11, o.yeux) + joues(200, ey + 24, o.ej ?? ec + 24, 13, 8, o.joue)
    + (o.becDessin || path('M182,198 h36 l-18,24 Z', bec, 6)) + (o.objet || '');
}
// un flocon de neige à six branches
const flocon = (x, y, r, c = '#fff') => { const d = [0, 60, 120].map(a => { const q = a * Math.PI / 180, dx = n(r * Math.cos(q)), dy = n(r * Math.sin(q)); return `M${n(x - dx)},${n(y - dy)} L${n(x + dx)},${n(y + dy)}`; }).join(' '); return ligne(d, 9, T) + ligne(d, 4, c) + rond(x, y, 3, c); };

ami('bebe-manchot', () => { const gr = '#CDD3DE', grF = '#A7AFBF', nr = '#33272B', b = '#FDFBF7';
  const FACE = 'M200,146 C176,120 128,138 128,184 C128,216 164,234 200,228 C236,234 272,216 272,184 C272,138 224,120 200,146 Z';
  const aile = () => tourne(forme(AILE, grF, ligne('M92,262 q8,8 16,0 M96,284 q7,7 14,0', 3.5, '#8A93A8')), 44, 116, 224);
  const duvet = [[160, 268], [200, 262], [240, 268], [178, 290], [222, 290], [200, 314], [152, 306], [248, 306]].map(([x, y]) => ligne(`M${x - 8},${y} q4,7 8,0 q4,7 8,0`, 3.5, '#C0C8D6')).join('');
  return piaf({ c: gr, ventre: '#EEF1F6', patte: '#55525E', ej: 50,
    fond: path('M70,368 C78,340 134,328 200,328 C266,328 322,340 330,368 Z', b) + ligne('M110,354 q14,-8 28,0 M262,354 q14,-8 28,0', 4, '#C9D9EC') + flocon(84, 150, 13) + flocon(326, 116, 10),
    dedans: duvet + tache('M90,80 H310 V222 Q200,262 90,222 Z', nr) + tache(FACE, b),
    aileG: aile(), aileD: miroir(aile()),
    tete: path('M184,98 q-6,-18 6,-24 q2,8 8,12 q2,-14 16,-16 q-4,12 4,26 Z', nr, 6),
    becDessin: path('M185,198 h30 l-15,19 Z', nr, 5) + ligne('M192,202 h9', 3, '#9A94A2') }); });

ami('harfang', () => { const b = '#FDFBF7', nr = '#3A3540', gr = '#E6ECF4';
  const barres = (pts, l = 15) => pts.map(([x, y]) => ligne(`M${x - l / 2},${y} q${l / 2},6 ${l},0`, 5, nr)).join('');
  const semis = []; for (let j = 0; j < 5; j++) for (let x = 122 + (j & 1 ? 16 : 0); x <= 280; x += 32) semis.push([x, 246 + j * 20]);
  const aile = () => forme(AILE, b, barres([[98, 246], [106, 264], [98, 282], [108, 296]], 13));
  return piaf({ c: b, patte: b, ej: 62, r: 11.5,
    fond: baton('M84,362 H316', 16, '#8A5A2E', 4) + path('M100,356 q14,-14 30,-4 q10,-10 24,0 Z', b, 4.5) + path('M250,356 q12,-12 26,-2 q10,-8 20,2 Z', b, 4.5),
    pattes: deux(() => ell(174, 350, 24, 14, b, 6) + ligne('M160,354 v9 M174,356 v9 M188,354 v9', 4.5, nr)),
    dedans: tache('M200,138 C170,112 118,130 118,182 C118,220 160,238 200,226 C240,238 282,220 282,182 C282,130 230,112 200,138 Z', gr)
      + barres(semis) + barres([[166, 110], [200, 104], [234, 110], [184, 122], [218, 122], [140, 128], [262, 128]], 12),
    aileG: tourne(aile(), 114, 116, 228), aileD: miroir(aile()),
    tete: circ(166, 182, 24, '#FFD23F', 5) + circ(234, 182, 24, '#FFD23F', 5),
    becDessin: path('M189,200 h22 l-11,21 Z', '#4A4550', 5) + ligne('M194,204 h7', 2.5, '#9A94A2') }); });

// ───────────────────────── LE RENARD POLAIRE ─────────────────────────
ami('renard-polaire', () => { const c = '#FDFBF7', bl = '#DCEAF7', blF = '#B5CDE6';
  const TETE = 'M200,54 C254,54 292,86 298,134 C310,146 324,154 338,158 C326,170 312,178 298,182 C282,210 244,222 200,222 C156,222 118,210 102,182 C88,178 74,170 62,158 C76,154 90,146 102,134 C108,86 146,54 200,54 Z';
  const QUEUE = 'M246,322 C296,358 378,340 378,258 C378,214 354,184 322,178 C332,196 326,212 314,212 C322,232 310,246 296,242 C302,266 286,284 262,288 Z';
  return assise({ c, c2: bl, pied: c, tete: TETE,
    queue: forme(QUEUE, c, tache('M378,258 C378,214 354,184 322,178 C332,196 326,212 314,212 C340,220 356,244 352,280 Z', bl)) + ligne('M290,316 q22,6 40,-4 M306,296 q20,4 36,-8 M330,330 q16,-2 26,-14', 4, blF),
    surCorps: ligne('M160,232 l12,14 l12,-10 l16,14 l16,-14 l12,10 l12,-14', 4, blF),
    pieds: deux(() => ell(158, 358, 30, 17, c) + ligne('M146,352 v10 M158,350 v12', 3.5, blF)),
    brasG: leve(patte(c), 108),
    oreilles: deux(() => path('M124,100 C106,74 112,44 132,30 C156,38 172,60 174,84 Z', c) + tache('M132,86 C122,68 126,52 134,44 C148,52 156,64 158,78 Z', '#F9B7CE')),
    masque: pm(172, bl, 42, 30) + deux(() => tache('M62,158 C76,154 90,146 102,134 C104,150 110,170 126,186 C110,196 80,180 62,158 Z', bl)) + ligne('M184,74 l6,12 M200,70 v14 M216,74 l-6,12', 4, blF),
    museau: nez(170, T, 'sourire'),
    objet: flocon(70, 206, 16) + flocon(344, 132, 11) }); });

// ───────────────────────── LE BÉLUGA ─────────────────────────
ami('beluga', () => { const b = '#FDFBF7', bl = '#DCEAF7', blF = '#B5CDE6', eau = '#7FD0F5';
  const CORPS_B = 'M346,228 C368,198 358,146 308,124 C254,102 176,112 124,150 C96,170 78,198 62,222 C84,264 144,306 222,310 C286,314 334,294 350,268 C372,266 394,252 388,238 C384,228 362,224 346,228 Z';
  return path('M96,190 C72,184 50,164 34,134 C18,148 10,176 18,200 C4,214 4,246 20,262 C42,248 70,244 100,248 Z', b) + ligne('M40,160 q14,20 36,30 M36,236 q20,-8 44,-8', 4, blF)
    + ligne('M258,112 C258,84 238,74 228,60 M258,112 C258,84 280,74 290,60', 6, eau) + rond(226, 56, 6, eau) + rond(292, 56, 6, eau) + rond(258, 66, 5, eau)
    + forme(CORPS_B, b, ovale(206, 326, 150, 56, bl) + ligne('M322,146 q24,16 24,46', 4.5, blF) + ligne('M150,150 q10,-8 22,-12 M184,134 q10,-4 20,-6', 4, blF))
    + path('M238,266 C234,298 208,318 178,316 C186,292 206,272 224,260 Z', bl, 6)
    + oeil(306, 204, 10.5) + joue(298, 234) + ligne('M384,246 Q352,266 324,248', 5.5) + ligne('M320,240 q2,6 8,8', 4.5)
    + path('M66,322 Q94,304 122,322 T178,322 T234,322 T290,322 T346,322 L352,326 V344 Q206,366 60,344 V326 Z', eau, 6) + ligne('M106,340 q16,-8 32,0 M196,346 q16,-8 32,0 M282,338 q14,-8 28,0', 4, '#fff'); });

// ───────────────────────── L'ORQUE ─────────────────────────
ami('orque', () => { const nr = '#2F2B36', b = '#FDFBF7', gr = '#77728A', eau = '#7FD0F5';
  const CORPS_O = 'M346,204 C346,160 300,128 236,126 C170,124 110,150 66,192 C100,236 164,268 240,266 C304,264 346,246 346,204 Z';
  const bete1 = path('M88,176 C64,168 40,148 26,120 C8,138 4,168 16,190 C4,208 6,240 24,254 C42,236 64,224 90,216 Z', nr)
    + path('M186,136 C190,96 210,62 240,48 C238,84 248,112 266,132 Z', nr)
    + forme(CORPS_O, nr, tache('M360,192 C326,198 292,208 250,226 C200,236 150,226 116,212 L100,300 L360,300 Z', b)
      + tache('M150,152 C170,138 196,136 216,142 C202,154 176,158 150,152 Z', gr) + tourne(ovale(272, 168, 27, 12, b), -12, 272, 168) + ligne('M120,172 Q170,140 230,138', 5, '#fff', { opacity: .18 }))
    + path('M230,240 C228,274 204,296 174,298 C180,272 196,250 212,236 Z', nr)
    + rond(314, 184, 12.5, b) + oeil(314, 184, 9) + joue(302, 218) + ligne('M342,208 Q336,226 316,230', 5);
  const goutte = (x, y, r, a = 0) => tourne(path(`M${x},${y - r * 1.6} q${r * 1.2},${r * 1.4} 0,${r * 2.4} q${-r * 1.2},${-r} 0,${-r * 2.4} Z`, eau, 4), a, x, y);
  return tourne(bete1, -40, 200, 200)
    + path('M30,356 C22,330 40,316 60,324 C62,300 92,292 108,312 C124,296 152,302 156,324 C176,316 196,330 190,356 Z', '#DDF3FB', 6)
    + path('M12,354 Q40,338 68,354 T124,354 T180,354 T236,354 T292,354 L300,358 V374 Q156,392 12,374 Z', eau, 6) + ligne('M60,370 q16,-8 32,0 M160,374 q16,-8 32,0 M240,368 q12,-6 24,0', 4, '#fff')
    + goutte(196, 300, 8, 30) + goutte(222, 326, 6, 40) + goutte(20, 296, 7, -30); });

module.exports = L;

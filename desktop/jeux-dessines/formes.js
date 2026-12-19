// Les dessins de l'activité « Les formes » (Apprendre) : Gloup, le petit monstre des formes. genere.js en tire
// Games/FormesArt.cs (pour l'application) ; le banc d'essai s'en sert pour produire de vraies images sans Windows.
//
// Gloup a faim, et sa bouche grande ouverte a la forme de ce qu'il veut manger (un rond, un triangle…). En bas, deux à
// quatre cartes : sur chacune, une forme rigolote avec des yeux. La bonne forme saute dans la bouche, elle y rentre
// pile, et Gloup mâche. La scène fait 1600 × 900 ; Gloup a l'origine de ses dessins entre ses pieds.
const { N, P, A, T, TT, GL, GR, GV, GH, r1, ci, el, rr, pol, alea } = require('./outils.js');
const communs = require('./communs.js');

const S = {};
communs(S);

/** Un polygone aux coins arrondis (r : la longueur coupée de chaque côté du coin). */
const arrondi = (pts, r) => {
  const n = pts.length; let d = '';
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, da / 2), rb = Math.min(r, db / 2);
    const x1 = p[0] + (a[0] - p[0]) * ra / da, y1 = p[1] + (a[1] - p[1]) * ra / da;
    const x2 = p[0] + (b[0] - p[0]) * rb / db, y2 = p[1] + (b[1] - p[1]) * rb / db;
    d += `${i ? 'L' : 'M'}${r1(x1)},${r1(y1)} Q${r1(p[0])},${r1(p[1])} ${r1(x2)},${r1(y2)} `;
  }
  return d + 'Z';
};

// ═════════════ Les sept formes (centrées sur l'origine, environ 200 de haut) ═════════════
const FORMES = {
  rond: ci(0, 0, 92),
  carre: rr(-86, -86, 172, 172, 26),
  triangle: arrondi([[0, -100], [108, 82], [-108, 82]], 24),
  rectangle: rr(-120, -70, 240, 140, 24),
  etoile: arrondi([...Array(10)].map((_, i) => pol(-90 + i * 36, i % 2 ? 48 : 106)), 10),
  coeur: 'M0,94 C-52,60 -114,16 -108,-38 C-103,-86 -38,-102 0,-56 C38,-102 103,-86 108,-38 C114,16 52,60 0,94 Z',
  losange: arrondi([[0, -110], [82, 0], [0, 110], [-82, 0]], 18),
};
// la couleur claire et la couleur foncée de chaque forme
const COULEURS = {
  rond: ['#FF9A9A', '#EE3F4E'], carre: ['#86EADF', '#16A596'], triangle: ['#C2F27E', '#57B22A'], rectangle: ['#FFCB80', '#F7861A'],
  etoile: ['#FFEC8C', '#FFB414'], coeur: ['#FFB0D6', '#EE4F98'], losange: ['#96CEFF', '#347FEA'],
};
// le visage : son milieu (x, y), sa taille, l'écart des joues (0 : pas de joues)
const VISAGE = {
  rond: [0, 4, 1, 56], carre: [0, 4, 1, 56], triangle: [0, 32, .9, 48], rectangle: [0, 6, 1, 66],
  etoile: [0, 8, .78, 0], coeur: [0, -6, 1, 56], losange: [0, 4, .82, 40],
};
// le reflet brillant, en haut à gauche
const REFLET = {
  rond: 'M-62,-36 Q-48,-66 -14,-74', carre: 'M-64,-18 V-48 Q-64,-64 -48,-64 H-20', triangle: 'M-54,30 L-22,-30',
  rectangle: 'M-98,-8 V-32 Q-98,-48 -82,-48 H-46', etoile: 'M-28,-26 Q-22,-42 -8,-48', coeur: 'M-80,-44 Q-70,-74 -38,-74',
  losange: 'M-50,-6 L-16,-58',
};
// la langue, au fond de la bouche de Gloup : milieu, demi-largeur, demi-hauteur
const LANGUE = {
  rond: [0, 52, 46, 24], carre: [0, 56, 52, 22], triangle: [0, 56, 44, 18], rectangle: [0, 40, 62, 20],
  etoile: [0, 24, 24, 13], coeur: [0, 38, 36, 18], losange: [0, 58, 24, 16],
};

for (const k of Object.keys(FORMES)) {
  const d = FORMES[k], [c1, c2] = COULEURS[k], [fx, fy, s, j] = VISAGE[k];
  const x = v => r1(fx + v * s), y = v => r1(fy + v * s);
  // la forme rigolote des cartes
  S['f_' + k] = [
    P(d, GR(-40, -56, 210, [0, c1], [.55, c2], [1, c2]), 8),
    T(REFLET[k], '#FFFFFF', 13, .6),
    A(el(x(-30), y(-8), 13 * s, 17 * s), N), A(el(x(30), y(-8), 13 * s, 17 * s), N),
    A(ci(x(-25), y(-15), 5.5 * s), '#FFFFFF'), A(ci(x(35), y(-15), 5.5 * s), '#FFFFFF'),
    ...(j ? [A(el(x(-j), y(16), 15 * s, 9 * s), '#FF5C8A', .45), A(el(x(j), y(16), 15 * s, 9 * s), '#FF5C8A', .45)] : []),
    T(`M${x(-15)},${y(13)} Q${x(0)},${y(29)} ${x(15)},${y(13)}`, N, 6.5 * s),
  ];
  // la bouche de Gloup ouverte en grand, à la forme voulue
  const [lx, ly, lrx, lry] = LANGUE[k];
  S['b_' + k] = [
    P(d, GR(0, -30, 150, [0, '#7C2450'], [.55, '#4E1034'], [1, '#2B0820']), 10),
    A(el(lx, ly, lrx, lry), GR(lx, ly - lry, lrx * 1.3, [0, '#FFA8BE'], [1, '#E55780'])),
    T(`M${lx},${ly - lry + 5} v${r1(lry * .9)}`, '#B83260', 4, .6),
  ];
}
// la bouche fermée qui mâche
S.b_miam = [
  P('M-34,18 Q-30,52 0,50 Q30,52 34,18 Z', GV(18, 52, '#FF9AB4', '#E55780'), 6),
  T('M-82,-8 Q0,52 82,-8', N, 11),
  T('M-94,-22 Q-78,-14 -80,4 M94,-22 Q78,-14 80,4', N, 7),
];

// ═════════════ Gloup ═════════════
S.m_ombre = [A(el(0, 4, 270, 34), GR(0, 4, 270, [0, '#1E4A14', .38], [1, '#1E4A14', 0]))];
// les bras (l'origine est l'épaule ; le bras gauche, le droit est le même retourné)
S.m_bras = [
  P('M10,-30 C-46,-34 -100,-6 -110,40 C-116,70 -80,80 -62,56 C-46,36 -22,28 10,28 Z', GR(-70, 10, 110, [0, '#BDA2FF'], [1, '#7650DA']), 7),
  T('M-92,40 q-6,14 6,22', '#FFFFFF', 6, .35),
];
S.m_corps = [
  // les deux petites cornes
  P('M-148,-372 Q-200,-440 -172,-496 Q-118,-458 -94,-398 Z', GV(-496, -372, '#FFF0A8', '#FFB23E'), 7),
  P('M148,-372 Q200,-440 172,-496 Q118,-458 94,-398 Z', GV(-496, -372, '#FFF0A8', '#FFB23E'), 7),
  // le corps tout rond
  P('M-204,-6 C-266,-72 -268,-252 -206,-342 C-156,-412 -84,-440 0,-440 C84,-440 156,-412 206,-342 C268,-252 266,-72 204,-6 C122,12 -122,12 -204,-6 Z',
    GR(-90, -310, 440, [0, '#D6C4FF'], [.5, '#A985F8'], [1, '#7450D8']), 9),
  // le ventre plus clair
  A(el(0, -96, 168, 84), '#E8DEFF', .35),
  // des taches
  ...[[-200, -140, 16], [-214, -210, 10], [-176, -300, 13], [196, -150, 14], [214, -230, 9], [170, -310, 12], [-60, -400, 10], [70, -406, 8]]
    .map(([x, y, r]) => A(ci(x, y, r), '#CDB8FF', .9)),
  // le reflet sur la tête
  T('M-158,-352 Q-110,-414 -26,-424', '#FFFFFF', 17, .42),
  // les joues
  A(el(-172, -214, 38, 23), '#FF8CC0', .62), A(el(172, -214, 38, 23), '#FF8CC0', .62),
  // les pieds
  P(el(-118, -4, 78, 30), GV(-34, 26, '#A988FA', '#6A44CC'), 7), P(el(118, -4, 78, 30), GV(-34, 26, '#A988FA', '#6A44CC'), 7),
  T('M-150,-14 v14 M-118,-12 v16 M-86,-14 v14 M86,-14 v14 M118,-12 v16 M150,-14 v14', N, 4, .45),
];
// les yeux : le blanc, la pupille (qui suit le regard de l'enfant) et l'œil qui rit
S.m_oeil = [P(el(0, 0, 58, 62), GR(-16, -22, 84, [0, '#FFFFFF'], [1, '#E6E0F4']), 7)];
S.m_pupille = [A(ci(0, 0, 28), GR(-6, -8, 32, [0, '#4C3C80'], [1, N])), A(ci(-9, -11, 9), '#FFFFFF'), A(ci(9, 9, 4), '#FFFFFF', .8)];
S.m_oeil_rit = [T('M-38,10 Q0,-36 38,10', N, 12)];

// ═════════════ Une carte (l'origine est son milieu ; 300 × 232), son halo, son voile, son cadre ═════════════
S.carte = [
  A(rr(-144, -104, 300, 232, 34), '#1B1238', .22),
  P(rr(-150, -116, 300, 232, 34), GV(-116, 116, '#FFFFFF', '#EEF2FF'), 8),
  A(rr(-136, -102, 272, 204, 24), GR(0, -30, 200, [0, '#FFFFFF'], [1, '#E2EEFF'])),
];
S.carte_halo = [A(rr(-190, -152, 380, 304, 58), GR(0, 0, 236, [0, '#FFF6A8', .95], [.7, '#FFD23D', .6], [1, '#FFD23D', 0]))];
S.carte_voile = [A(rr(-150, -116, 300, 232, 34), '#5A6684', .55)];
S.carte_cadre = [T(rr(-150, -116, 300, 232, 34), '#FFD23D', 14)];

// ═════════════ Le décor : un pré au pied des collines, un arc-en-ciel ═════════════
S.s_arc = ['#FF6B6B', '#FFA94D', '#FFE066', '#69DB7C', '#4DABF7', '#9775FA'].map((c, i) => {
  const r = 600 - i * 26;
  return T(`M${800 - r},620 A${r},${r} 0 0 1 ${800 + r},620`, c, 27, .42);
});
const touffe = (x, y, k) => `M${x},${y} q${-8 * k},${-30 * k} ${-16 * k},${-34 * k} q${12 * k},${10 * k} ${14 * k},${24 * k} q${2 * k},${-26 * k} ${10 * k},${-40 * k} q${6 * k},${18 * k} ${4 * k},${36 * k} q${8 * k},${-16 * k} ${20 * k},${-22 * k} q${-6 * k},${14 * k} ${-8 * k},${36 * k} Z`;
const fleur = (x, y, c) => [T(`M${x},${y} v-24`, '#3E8E3A', 4), ...[0, 72, 144, 216, 288].map(a => { const [dx, dy] = pol(a - 90, 9); return A(ci(x + dx, y - 28 + dy, 7.5), c); }), A(ci(x, y - 28, 5.5), '#FFC93D')];
const arbre = (x, y, k, c) => [A(rr(x - 7 * k, y - 26 * k, 14 * k, 56 * k, 5), '#8A6238'), A(ci(x, y - 60 * k, 42 * k), c), A(ci(x - 24 * k, y - 40 * k, 28 * k), c), A(ci(x + 26 * k, y - 42 * k, 30 * k), c), A(ci(x - 12 * k, y - 76 * k, 16 * k), '#FFFFFF', .18)];
S.s_pre = [
  // les collines
  A('M0,470 Q260,380 560,446 T1060,420 T1600,388 V640 H0 Z', GV(388, 620, '#B5E59A', '#93D27A')),
  A('M0,528 Q300,456 660,508 T1260,478 T1600,500 V660 H0 Z', GV(470, 640, '#9AD97C', '#7CC862')),
  ...arbre(96, 520, 1, '#6CBF5C'), ...arbre(220, 506, .72, '#5DAE52'), ...arbre(1420, 498, 1.05, '#6CBF5C'), ...arbre(1530, 512, .76, '#5DAE52'),
  // le pré
  A('M0,566 Q400,536 800,556 T1600,552 V900 H0 Z', GV(546, 900, '#86D366', '#52AA40')),
  A('M0,650 Q500,612 1000,650 T1600,640 V700 Q1100,660 600,700 T0,710 Z', '#A4E082', .32),
  ...[[60, 700, 1], [300, 640, .9], [480, 610, .8], [1130, 606, .8], [1300, 640, .9], [1560, 700, 1], [36, 880, 1.2], [1580, 880, 1.2]].map(([x, y, k]) => A(touffe(x, y, k), '#3E9A38', .85)),
  ...fleur(150, 620, '#FFFFFF'), ...fleur(420, 600, '#FF9DC0'), ...fleur(1190, 598, '#FFE066'), ...fleur(1460, 616, '#FFFFFF'), ...fleur(40, 760, '#FF9DC0'), ...fleur(1566, 770, '#FFE066'),
];

const SCENES = {
  pre: [
    { n: 'arc', s: 's_arc', x: 0, y: 0 },
    { n: 'soleil', s: 'lueur', x: 1430, y: 120, e: .7 }, { n: 'rayons', s: 'rayons', x: 1430, y: 120, e: .7 }, { n: 'soleil2', s: 'soleil', x: 1430, y: 120, e: .7 },
    { n: 'nuage1', s: 'nuage', x: 250, y: 140, e: .8 }, { n: 'nuage2', s: 'nuage', x: 1160, y: 230, e: .5 }, { n: 'nuage3', s: 'nuage', x: 560, y: 260, e: .42 },
    { n: 'pre', s: 's_pre', x: 0, y: 0 },
  ],
};
const CIELS = { pre: ['#7CC8FF', '#E6F6FF', '#52AA40', 1] };
const LISTES = {
  // les formes : la clé, ce que dit la voix
  formes: Object.keys(FORMES).map(k => [k, { rond: 'le rond', carre: 'le carré', triangle: 'le triangle', rectangle: 'le rectangle', etoile: "l'étoile", coeur: 'le cœur', losange: 'le losange' }[k]]),
};

module.exports = { S, SCENES, CIELS, LISTES };

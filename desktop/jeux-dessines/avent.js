// Les dessins du « Calendrier de l'Avent ». genere.js en tire Games/AventArt.cs (pour l'application) ;
// le banc d'essai s'en sert pour produire de vraies images du jeu sans Windows. Les outils de dessin sont dans outils.js.
//
// Un village sous la neige, une nuit de pleine lune. Vingt-quatre cases sont accrochées dans le village ; chacune
// cache une surprise, qui s'ouvre en grand dans une bulle puis reste vivante à sa place. La scène fait 1600 × 900.
// La lune est à droite : les faces tournées vers la droite sont éclairées, les ombres tombent vers la gauche.
// Les dessins des surprises tiennent dans un carré de 200 centré sur l'origine (le sol est vers y = 80) : le
// même dessin sert en grand dans la bulle et en petit dans le village.
const { N, P, A, T, TT, GL, GR, GV, GH, r1, ci, el, rr, pol, alea } = require('./outils.js');
const communs = require('./communs.js');
const peluches = require('./peluches.js');

const S = {};
communs(S);
peluches(S);

// ═════════════ Les matières ═════════════
const NEIGE = (y0, y1) => GV(y0, y1, '#FFFFFF', '#C6D6F4');
const BOIS = (y0, y1) => GV(y0, y1, '#B77A42', '#7E4C22');
const OR = (cx, cy, r) => GR(cx, cy, r, [0, '#FFFBD6'], [.55, '#FFD24D'], [1, '#E79A12']);
const BOULE = (cx, cy, r) => GR(cx - r * .32, cy - r * .36, r * 1.45, [0, '#FFFFFF'], [.7, '#D5E1F8'], [1, '#B4C6EC']);
const CHAUD = (cx, cy, r, o = 1) => GR(cx, cy, r, [0, '#FFF8CE', o], [.5, '#FFD47A', o], [1, '#FF9F2E', o]);
const LUEUR = (cx, cy, r, o = .5, c = '#FFD98A') => A(ci(cx, cy, r), GR(cx, cy, r, [0, c, o], [.5, c, o * .35], [1, c, 0]));
const oeil = (x, y, r = 5) => [A(ci(x, y, r), N), A(ci(x + r * .3, y - r * .35, r * .34), '#FFFFFF')];
const etoile5 = (R, r, a0 = -90) => 'M' + [...Array(10)].map((_, i) => pol(a0 + i * 36, i % 2 ? r : R).join(',')).join(' L') + ' Z';
const eclat = (x, y, k) => `M${r1(x)},${r1(y - 9 * k)} Q${r1(x + k)},${r1(y - k)} ${r1(x + 9 * k)},${r1(y)} Q${r1(x + k)},${r1(y + k)} ${r1(x)},${r1(y + 9 * k)} Q${r1(x - k)},${r1(y + k)} ${r1(x - 9 * k)},${r1(y)} Q${r1(x - k)},${r1(y - k)} ${r1(x)},${r1(y - 9 * k)} Z`;
// une rangée de glaçons sous une ligne (x0 → x1, à la hauteur y)
const glacons = (x0, x1, y, n, graine = 1) => [...Array(n)].map((_, i) => {
  const x = r1(x0 + (x1 - x0) * (i + .5) / n), h = r1(7 + alea(i * 3 + graine) * 15), w = r1(2.4 + alea(i + graine) * 2);
  return A(`M${r1(x - w)},${y} L${x},${r1(y + h)} L${r1(x + w)},${y} Z`, GV(y, y + h, '#FFFFFF', '#A9C8F2'), .95);
});

// ═════════════ Le ciel ═════════════
const ciel = [
  A('M0,0 H1600 V680 H0 Z', GL(0, 0, 0, 680, [0, '#050822'], [.42, '#131D54'], [.74, '#33469A'], [1, '#8A84CC'])),
  A('M0,330 H1600 V680 H0 Z', GL(0, 330, 0, 680, [0, '#F0B4D6', 0], [1, '#F0B4D6', .3])),
];
// la voie lactée : un voile et une poussière d'étoiles en travers du ciel
for (let i = 0; i < 9; i++) { const t = i / 8, x = r1(-60 + t * 1180), y = r1(350 - t * 380); ciel.push(A(ci(x, y, 150), GR(x, y, 150, [0, '#B4C2FF', .11], [1, '#B4C2FF', 0]))); }
for (let i = 0; i < 300; i++) {
  const t = alea(i * 13 + 1), ecart = (alea(i * 17 + 3) - .5) * alea(i * 19 + 5) * 230, x = t * 1250 - 80 + ecart * .4, y = 350 - t * 400 + ecart * .9;
  if (y < 2 || y > 470) continue;
  ciel.push(A(ci(r1(x), r1(y), r1(.5 + alea(i * 7) * 1.1)), i % 7 ? '#DCE6FF' : '#FFE6C4', r1(.25 + alea(i * 23) * .5)));
}
for (let i = 0; i < 150; i++) {
  const x = alea(i * 3 + 1) * 1600, y = alea(i * 7 + 2) * 480, r = .8 + alea(i + 5) * 2.2;
  if (Math.hypot(x - 1330, y - 150) < 120) continue;
  if (i % 9 === 0) { ciel.push(A(ci(r1(x), r1(y), r1(r * 3.4)), GR(r1(x), r1(y), r1(r * 3.4), [0, '#FFFFFF', .5], [1, '#FFFFFF', 0]))); ciel.push(A(eclat(x, y, .7 + r * .45), i % 18 ? '#FFFFFF' : '#FFE9A0', .95)); }
  else ciel.push(A(ci(r1(x), r1(y), r1(r)), i % 5 ? '#FFFFFF' : '#CFE0FF', r1(.3 + alea(i * 11) * .65)));
}
const nuage = (x, y, w, o) => A(`M${x - w},${y} q${r1(w * .3)},-20 ${r1(w * .7)},-9 q${r1(w * .45)},-18 ${r1(w * .8)},0 q${r1(w * .3)},-6 ${r1(w * .5)},9 q${-w},15 ${-2 * w},0 Z`, GL(0, y - 22, 0, y + 14, [0, '#D6E0FF', o], [1, '#6676C4', 0]));
ciel.push(
  A(ci(1330, 150, 400), GR(1330, 150, 400, [0, '#DCE6FF', .55], [.22, '#AFC4FF', .26], [1, '#8FB0FF', 0])),
  T(ci(1330, 150, 148), '#FFFFFF', 2.5, .13), T(ci(1330, 150, 216), '#FFFFFF', 2, .07),
  nuage(1120, 236, 150, .34), nuage(1470, 92, 110, .3), nuage(360, 250, 190, .16), nuage(820, 150, 130, .14),
);
S.v_ciel = ciel;
S.v_lune = [
  P(ci(0, 0, 76), GR(26, -22, 124, [0, '#FFFEF2'], [.55, '#F6E9B4'], [1, '#D9C47C']), 4, '#C9B45E'),
  ...[[-26, -20, 20, 15], [22, 12, 24, 19], [-10, 36, 14, 10], [34, -36, 11, 9], [-44, 12, 9, 12], [6, -46, 10, 6]].flatMap(([x, y, a, b]) => [A(el(x, y, a, b), '#DCC98A', .5), T(`M${x - a},${y} a${a},${b} 0 0 1 ${2 * a},0`, '#C2AC66', 2, .45), T(`M${r1(x - a * .8)},${r1(y + b * .5)} a${a},${b} 0 0 0 ${r1(a * 1.6)},0`, '#FFFFFF', 2, .5)]),
  ...[[-52, -34, 3], [48, 36, 4], [-20, 58, 3], [56, -8, 2.5], [10, 24, 2.5], [-34, 42, 2]].map(([x, y, r]) => A(ci(x, y, r), '#CDB872', .6)),
  T('M-56,-36 q18,-30 52,-38', '#FFFFFF', 5, .6),
];

// ═════════════ Les montagnes, la forêt, le hameau ═════════════
const loin = [];
// la chaîne de montagnes : une face éclairée par la lune (à droite), une face dans l'ombre, la neige en haut
for (const [x, h, w] of [[-20, 190, 190], [150, 250, 210], [340, 200, 170], [520, 290, 230], [730, 220, 190], [920, 310, 250], [1130, 240, 200], [1320, 200, 180], [1500, 270, 220], [1660, 200, 180]]) {
  const y = 540 - h, k = x + w * .16;
  loin.push(A(`M${x},${y} L${x - w},540 L${k},540 Z`, GV(y, 540, '#27367E', '#4F62AA')), A(`M${x},${y} L${x + w},540 L${k},540 Z`, GV(y, 540, '#7D90D4', '#8FA2DC')));
  const n = h * .34;   // la calotte de neige, découpée en dents
  loin.push(A(`M${x},${y} L${r1(x - w * .34)},${r1(y + n)} l${r1(w * .09)},-9 l${r1(w * .07)},15 l${r1(w * .1)},-12 L${r1(x + w * .05)},${r1(y + n * .9)} Z`, '#B4C4EE', .95));
  loin.push(A(`M${x},${y} L${r1(x + w * .05)},${r1(y + n * .9)} l${r1(w * .08)},12 l${r1(w * .08)},-14 l${r1(w * .08)},13 L${r1(x + w * .34)},${r1(y + n)} Z`, '#F4F8FF', .97));
}
loin.push(A('M0,410 H1600 V600 H0 Z', GL(0, 410, 0, 600, [0, '#DCE6FF', 0], [.6, '#DCE6FF', .38], [1, '#DCE6FF', .1])));   // la brume au pied des montagnes
// un sapin en silhouette, avec un peu de neige du côté de la lune
const silhouette = (x, y, h, c, neige) => {
  const p = [[0, -1], [.15, -.6], [.07, -.6], [.24, -.28], [.12, -.28], [.32, 0]];
  const d = 'M' + p.map(([a, b]) => `${r1(x + a * h)},${r1(y + b * h)}`).join(' L') + ' L' + p.slice(1).reverse().map(([a, b]) => `${r1(x - a * h)},${r1(y + b * h)}`).join(' L') + ' Z';
  return [A(d, c), ...(neige ? [A(`M${x},${r1(y - h)} L${r1(x + .15 * h)},${r1(y - .6 * h)} L${r1(x + .05 * h)},${r1(y - .64 * h)} Z M${r1(x + .09 * h)},${r1(y - .6 * h)} L${r1(x + .24 * h)},${r1(y - .28 * h)} L${r1(x + .13 * h)},${r1(y - .33 * h)} Z M${r1(x + .14 * h)},${r1(y - .28 * h)} L${r1(x + .32 * h)},${y} L${r1(x + .2 * h)},${r1(y - .06 * h)} Z`, '#DCE8FF', neige)] : [])];
};
const rangee = (n, y, h, graine, c, neige) => [...Array(n)].flatMap((_, i) => silhouette(r1(i * 1640 / n - 20 + alea(i + graine) * 26), r1(y + alea(i * 3 + graine) * 16), r1(h * (.65 + alea(i * 5 + graine) * .6)), c, neige));
loin.push(...rangee(64, 492, 52, 3, '#4A5CA4'), ...rangee(46, 512, 76, 40, '#2C3B7C', .35));
// la colline du fond, avec le hameau et ses petites fenêtres
loin.push(A('M0,526 Q260,478 520,512 T1000,506 T1600,480 V740 H0 Z', GV(478, 740, '#B4C6EE', '#E2EBFF')), T('M0,526 Q260,478 520,512 T1000,506 T1600,480', '#FFFFFF', 4, .75));
for (const [x, y, k] of [[536, 500, 1], [574, 505, .8], [868, 496, .9], [906, 502, 1.1], [1116, 490, .9], [70, 510, .8]]) {
  loin.push(A(`M${r1(x - 9 * k)},${y} v${r1(-11 * k)} l${r1(9 * k)},${r1(-9 * k)} l${r1(9 * k)},${r1(9 * k)} v${r1(11 * k)} Z`, '#34437F'), A(`M${r1(x - 11 * k)},${r1(y - 10 * k)} l${r1(11 * k)},${r1(-11 * k)} l${r1(11 * k)},${r1(11 * k)} l${r1(-3 * k)},0 l${r1(-8 * k)},${r1(-8 * k)} l${r1(-8 * k)},${r1(8 * k)} Z`, '#F4F8FF'));
  loin.push(LUEUR(x, r1(y - 5 * k), r1(15 * k), .6), A(rr(r1(x - 2.5 * k), r1(y - 8 * k), r1(5 * k), r1(6 * k), 1), '#FFE08A'));
}
loin.push(...rangee(28, 548, 104, 77, '#18234F', .5));
// la colline de la luge, à droite : son arête éclairée, les traces de la luge
loin.push(
  A('M1140,612 Q1320,384 1500,388 Q1570,392 1600,420 V660 H1140 Z', GL(1180, 400, 1500, 660, [0, '#D2DEF8'], [.5, '#EEF3FF'], [1, '#C9D8F5'])),
  A('M1140,612 Q1320,384 1500,388 Q1420,430 1330,520 Q1260,590 1140,612 Z', '#A9BCE8', .35),
  T('M1150,604 Q1322,388 1500,390 Q1570,394 1600,422', '#FFFFFF', 6, .9), T('M1500,402 Q1400,430 1300,560 M1516,406 Q1420,436 1322,566', '#B9C9EC', 3, .8),
);
S.v_loin = loin;

// ═════════════ Le premier plan : la neige, le chemin, l'étang ═════════════
const sol = [
  A('M0,596 Q300,568 700,590 T1600,584 V900 H0 Z', GL(0, 570, 0, 900, [0, '#FBFDFF'], [.5, '#E4ECFF'], [1, '#BFD0F2'])),
  T('M0,596 Q300,568 700,590 T1600,584', '#FFFFFF', 5, .9),
  // de grandes congères, leur ombre bleue du côté opposé à la lune
  ...[[150, 690, 250, 26], [1010, 706, 300, 24], [1420, 742, 240, 30], [640, 870, 380, 30], [1260, 872, 300, 26]].flatMap(([x, y, w, h]) => [
    A(`M${x - w},${y + 6} Q${x},${r1(y - h * 1.6)} ${x + w},${y + 6} Q${x},${r1(y + h * .8)} ${x - w},${y + 6} Z`, GL(x - w, 0, x + w, 0, [0, '#B9CBF0', .55], [.6, '#FFFFFF', .7], [1, '#FFFFFF', .2])),
    T(`M${r1(x - w * .5)},${r1(y - h * .52)} Q${r1(x + w * .2)},${r1(y - h * .9)} ${r1(x + w * .8)},${r1(y - h * .2)}`, '#FFFFFF', 4, .85),
  ]),
  // le chemin creusé dans la neige, ses talus, les traces de pas
  A('M600,900 Q660,820 772,772 Q892,728 868,700 Q852,684 792,682 Q830,712 716,754 Q540,814 462,900 Z', GL(460, 0, 880, 0, [0, '#93A8DA', .75], [.5, '#B9C9EC', .7], [1, '#DCE6FB', .6])),
  T('M600,900 Q660,820 772,772 Q892,728 868,700', '#FFFFFF', 5, .9), T('M462,900 Q540,814 716,754 Q830,712 792,682', '#8499CF', 4, .55),
  ...[[536, 882], [570, 852], [596, 832], [634, 806], [664, 790], [706, 770], [738, 756], [778, 738], [804, 722], [832, 706]].map(([x, y], i) => A(el(x + (i % 2 ? 9 : -9), y, 7, 4), '#7E94CC', .55)),
  // la lumière des portes et des fenêtres sur la neige
  ...[[296, 628, 96], [206, 628, 70], [570, 630, 96], [662, 628, 80], [1060, 630, 96], [964, 628, 70], [440, 626, 60]].map(([x, y, w]) => A(el(x, y, w, r1(w * .24)), GR(x, y, w, [0, '#FFD98A', .55], [1, '#FFD98A', 0]))),
];
// l'étang gelé : son talus de neige, la glace, le reflet de la lune, les fissures, les roseaux
sol.push(
  A(el(250, 826, 214, 66), '#93A8DA', .55), A(el(250, 818, 204, 60), '#FFFFFF'),
  P(el(250, 818, 178, 48), GL(72, 780, 428, 860, [0, '#8FC2EE'], [.35, '#D6F0FF'], [.6, '#F4FCFF'], [1, '#9CC8F0']), 4, '#7FA6D6'),
  A(el(330, 812, 26, 30), GR(330, 812, 30, [0, '#FFFBE0', .75], [1, '#FFFBE0', 0])), A(el(330, 842, 14, 8), '#FFFBE0', .35),
  T('M120,812 q46,-16 100,-7 M270,840 q54,9 96,-9 M196,796 l34,22 l-12,26 M230,818 l44,-6', '#FFFFFF', 2.5, .85),
  T('M150,836 q30,10 70,8', '#6F9AD0', 2, .5),
  ...[[78, 0], [92, -8], [104, 4], [418, 2], [432, -6]].flatMap(([x, d]) => [T(`M${x},830 q${d},-34 ${d - 4},-62`, '#5E4A34', 3), P(rr(x + d - 8, 756, 7, 18, 3), '#7A5A3A', 2), A(el(x + d - 4.5, 757, 5, 4), '#FFFFFF')]),
  ...[[112, 846, 15], [398, 852, 12], [140, 858, 9]].flatMap(([x, y, r]) => [P(el(x, y, r, r1(r * .62)), GR(r1(x + r * .3), r1(y - r * .3), r1(r * 1.4), [0, '#B4BEDC'], [1, '#6C779E']), 3), A(`M${x - r},${y - 2} a${r},${r1(r * .62)} 0 0 1 ${2 * r},0 q${-r},-8 ${-2 * r},0 Z`, '#FFFFFF')]),
);
// la neige qui scintille sous la lune
for (let i = 0; i < 170; i++) { const x = alea(i * 5 + 9) * 1600, y = 606 + alea(i * 9 + 4) * 290; sol.push(i % 11 ? A(ci(r1(x), r1(y), r1(.8 + alea(i) * 1.3)), '#FFFFFF', r1(.45 + alea(i * 3) * .5)) : A(eclat(x, y, .55 + alea(i) * .5), '#FFFFFF', .95)); }
S.v_sol = sol;

// ═════════════ Les maisons ═════════════
// une fenêtre éclairée : la lueur, les volets, le cadre, les rideaux, l'appui chargé de neige, les glaçons
const fenetre = (fx, fy, volet, k = 1) => {
  const w = 20 * k, h = 25 * k;
  return [
    LUEUR(fx, fy, 62 * k, .42),
    ...(volet ? [-1, 1].flatMap(c => [P(rr(r1(fx + c * (w + 9 * k) - 8 * k), fy - h, 16 * k, 2 * h, 3), GV(fy - h, fy + h, volet[0], volet[1]), 3.5), T(`M${r1(fx + c * (w + 9 * k) - 5 * k)},${r1(fy - h * .5)} h${10 * k} M${r1(fx + c * (w + 9 * k) - 5 * k)},${fy} h${10 * k} M${r1(fx + c * (w + 9 * k) - 5 * k)},${r1(fy + h * .5)} h${10 * k}`, N, 1.8, .45)]) : []),
    P(rr(fx - w - 3, fy - h - 3, 2 * w + 6, 2 * h + 6, 5), '#F6E7CE', 4),
    A(rr(fx - w, fy - h, 2 * w, 2 * h, 3), CHAUD(fx, fy + 4, 34 * k)),
    A(`M${fx - w},${fy - h} h${r1(w * .9)} q${r1(-w * .1)},${r1(h * 1.1)} ${r1(-w * .9)},${r1(h * 1.5)} Z M${fx + w},${fy - h} h${r1(-w * .9)} q${r1(w * .1)},${r1(h * 1.1)} ${r1(w * .9)},${r1(h * 1.5)} Z`, '#FFFFFF', .5),
    T(`M${fx},${fy - h} v${2 * h} M${fx - w},${fy} h${2 * w}`, '#8A5A34', 3.5), T(rr(fx - w, fy - h, 2 * w, 2 * h, 3), N, 3),
    P(rr(fx - w - 8, fy + h + 2, 2 * w + 16, 8, 3), '#D9C2A0', 3), A(`M${fx - w - 10},${fy + h + 3} q${r1(w * .5)},-10 ${w + 10},-5 q${r1(w * .6)},-7 ${w + 10},5 Z`, '#FFFFFF'),
    ...glacons(fx - w - 6, fx + w + 6, fy + h + 10, 5, fx),
  ];
};
// origine : le milieu du bas de la façade
const maison = o => {
  const { w, h, mur, toit, porteX, fenetres, volet, enseigne } = o, x0 = -w / 2, haut = -h, pic = r1(-h - w * .5), f = [];
  f.push(A(`M${x0},0 l-70,16 h${r1(w * .8)} L${-x0},0 Z`, '#35488E', .3));                                   // l'ombre sur la neige
  // la cheminée de briques, sa neige
  const cx = r1(w * (o.cheminee ?? .2)), cy = r1(haut - w * .2), cl = r1(w * .15);
  f.push(P(`M${cx},${cy + 30} V${cy - 44} h${cl} V${cy + 44} Z`, GH(cx, cx + cl, '#9A5C48', '#C27A60'), 5), T(`M${cx},${cy - 28} h${cl} M${cx},${cy - 12} h${cl} M${cx},${cy + 4} h${cl} M${r1(cx + cl * .5)},${cy - 44} v16 M${r1(cx + cl * .28)},${cy - 28} v16 M${r1(cx + cl * .7)},${cy - 12} v16`, '#6E3A2C', 2, .6));
  f.push(P(rr(cx - 6, cy - 54, cl + 12, 12, 5), '#B9806A', 4), A(`M${cx - 9},${cy - 52} q${r1(cl * .5)},-20 ${cl + 18},-2 q4,8 -4,8 h${-cl - 10} q-8,0 -4,-6 Z`, '#FFFFFF'));
  // la façade : le pignon et le mur, plus clairs du côté de la lune
  f.push(P(`M${x0},0 V${haut} L0,${pic + 10} L${-x0},${haut} V0 Z`, GH(x0, -x0, mur[1], mur[0]), 6));
  f.push(A(`M${x0},${haut} L0,${pic + 10} L${-x0},${haut} Z`, '#2A1C4E', .1));
  // le soubassement de pierre
  f.push(A(`M${x0},0 v-24 h${w} v24 Z`, GH(x0, -x0, '#7C86AE', '#B4BCD8')));
  for (let i = 0, x = x0 + 4; x < -x0 - 12; i++) { const l = 16 + alea(i * 3 + w) * 14, ll = r1(Math.min(l, -x0 - 4 - x)); if (ll > 6) f.push(P(rr(r1(x), i % 2 ? -22 : -12, ll, 10, 3), i % 3 ? '#9CA6CA' : '#C2CAE4', 1.8, '#5B6590')); x += i % 2 ? l + 3 : l * .5; }
  // les colombages
  if (o.colombage) {
    const b = `M${x0 + 5},-26 V${haut + 4} M${-x0 - 5},-26 V${haut + 4} M${x0},${haut + 2} H${-x0} M${x0},${r1(haut * .52)} H${-x0} M${r1(x0 * .34)},${haut + 2} V${r1(haut * .52)} M${r1(-x0 * .34)},${haut + 2} V${r1(haut * .52)} M${x0 + 5},${r1(haut * .52)} L${r1(x0 * .34)},${haut + 2} M${-x0 - 5},${r1(haut * .52)} L${r1(-x0 * .34)},${haut + 2} M0,${haut + 2} V${r1(pic + 46)} M${r1(x0 * .5)},${haut + 2} L0,${r1(haut - w * .2)} L${r1(-x0 * .5)},${haut + 2}`;
    f.push(T(b, N, 9), T(b, '#7A4E2C', 5));
  }
  // la lucarne ronde du grenier
  const ly = r1(haut - w * .2);
  f.push(LUEUR(0, ly, 40, .4), P(ci(0, ly, 15), '#F6E7CE', 4), A(ci(0, ly, 11), CHAUD(0, ly, 14)), T(`M0,${ly - 11} v22 M-11,${ly} h22`, '#8A5A34', 2.5));
  // le toit : deux pans épais couverts de tuiles, puis la neige et ses glaçons, la guirlande de lumières
  for (const c of [-1, 1]) {
    const ex = c * (-x0 + 26), ey = haut + 22;
    f.push(P(`M0,${pic - 8} L${ex},${ey} l${c * -6},16 L0,${pic + 22} Z`, GV(pic, ey, toit[0], toit[1]), 5));
    for (let i = 1; i < 6; i++) { const u = i / 6, x = r1(ex * u), y = r1(pic - 8 + (ey - pic + 8) * u); f.push(T(`M${x},${y + 4} l${c * -4},22`, '#2A1C4E', 2, .3)); }
    f.push(A(`M0,${pic - 16} L${ex + c * 6},${ey - 2} q${c * 2},10 ${c * -8},8 L${r1(ex * .74)},${r1(pic + (ey - pic) * .76)} q${c * -8},10 ${c * -18},-6 L${r1(ex * .4)},${r1(pic + (ey - pic) * .44)} q${c * -10},8 ${c * -16},-6 L0,${pic + 4} Z`, GV(pic - 16, ey, '#FFFFFF', '#CBD9F6')));
    f.push(T(`M0,${pic - 15} L${ex + c * 5},${ey - 3}`, c > 0 ? '#FFFFFF' : '#B9CBF0', 3, .9));
    f.push(...glacons(Math.min(ex, ex - c * 34), Math.max(ex, ex - c * 34), ey + 12, 4, c * 7 + w));
    for (let i = 1; i < 8; i++) { const u = i / 8, x = r1(ex * u + c * -4), y = r1(pic + 26 + (ey + 18 - pic - 26) * u + 5), col = ['#FF5A4E', '#FFD24D', '#5EE08A', '#5EC8FF'][i % 4]; f.push(LUEUR(x, y, 13, .7, col), A(ci(x, y, 3.6), col), A(ci(x - 1, y - 1, 1.3), '#FFFFFF', .9)); }
  }
  f.push(A(`M-18,${pic - 12} q18,-16 36,0 q-18,8 -36,0 Z`, '#FFFFFF'));
  // les fenêtres éclairées
  for (const [fx, fy, k] of fenetres) f.push(...fenetre(fx, fy, volet, k ?? 1));
  // la porte : ses planches, sa couronne, la marche et la lanterne
  f.push(P(`M${porteX - 21},0 V-58 a21,21 0 0 1 42,0 V0 Z`, GH(porteX - 21, porteX + 21, '#8A5630', '#B77A42'), 5), T(`M${porteX - 7},-2 V-76 M${porteX + 7},-2 V-76`, '#5E3516', 2, .6), A(ci(porteX + 12, -30, 3.2), '#FFD24D'));
  f.push(T(ci(porteX, -52, 10), '#1E6E44', 7), T(ci(porteX, -52, 10), '#3DA868', 3.5), ...[0, 72, 144, 216, 288].map(a => { const [x, y] = pol(a, 10); return A(ci(porteX + x, -52 + y, 2.2), '#F2473C'); }), P(`M${porteX},-42 l-7,7 h14 Z`, '#F2473C', 2));
  f.push(P(rr(porteX - 30, -4, 60, 9, 4), '#C9D3EC', 3.5), A(`M${porteX - 32},-3 q16,-10 32,-5 q18,-6 32,5 Z`, '#FFFFFF'));
  const lx = porteX + (porteX > 0 ? -36 : 36);
  f.push(LUEUR(lx, -62, 44, .6), T(`M${lx},-84 v8`, N, 3), P(`M${lx - 8},-76 h16 l-3,24 h-10 Z`, CHAUD(lx, -64, 16), 3), P(`M${lx - 10},-76 h20 l-5,-8 h-10 Z`, '#3B4474', 3), A(`M${lx - 11},-77 q11,-12 22,0 Z`, '#FFFFFF'));
  // l'enseigne de la boulangerie : un bretzel au bout d'une potence
  if (enseigne) {
    const ex = -x0 - 8, ey = haut + 40;
    f.push(T(`M${ex - 22},${ey} h56 M${ex - 22},${ey + 22} l22,-22`, N, 5), T(`M${ex + 12},${ey} v12 M${ex + 28},${ey} v12`, N, 2));
    f.push(P(rr(ex + 2, ey + 12, 36, 34, 8), GV(ey + 12, ey + 46, '#FFF2C8', '#F2D08A'), 4), T(`M${ex + 11},${ey + 38} q-4,-18 9,-18 q13,0 9,18 M${ex + 12},${ey + 25} l16,13 M${ex + 28},${ey + 25} l-16,13`, '#9A5A1E', 4), A(`M${ex},${ey + 13} q20,-12 40,0 Z`, '#FFFFFF'));
  }
  return f;
};
S.v_maison_a = maison({ w: 196, h: 128, mur: ['#E9EEFB', '#A9B8DE'], toit: ['#D25648', '#8A2C34'], porteX: 48, fenetres: [[-44, -78]], volet: ['#3E8A7A', '#27594F'], colombage: 1 });
S.v_maison_b = maison({ w: 232, h: 140, mur: ['#FBE9CC', '#CDAA82'], toit: ['#7566D6', '#3F3490'], porteX: -74, fenetres: [[22, -68, 1.25]], cheminee: .24, enseigne: 1 });
S.v_maison_c = maison({ w: 200, h: 132, mur: ['#F2DCEC', '#B89CC6'], toit: ['#3F9A84', '#215A4E'], porteX: 52, fenetres: [[-46, -80]], volet: ['#C94C4C', '#8E2F3A'], colombage: 1 });

// le clocher : origine au milieu du bas
const clocher = [A('M-54,0 l-74,18 h100 L54,0 Z', '#35488E', .3), P('M-56,0 V-268 H56 V0 Z', GH(-56, 56, '#A7987F', '#EDE3D2'), 6)];
for (let j = 0; j < 12; j++) for (let i = 0; i < 4; i++) { const x = -40 + i * 26 - (j % 2 ? 13 : 0), y = -22 - j * 21; if (alea(i * 7 + j * 13) > .45 && Math.abs(y + 198) > 40 && Math.abs(y + 112) > 34 && y < -70) clocher.push(P(rr(Math.max(-36, x), y, 22, 15, 3), '#FFFFFF', 1.6, '#8A7C66', .3)); }
clocher.push(
  ...[-1, 1].flatMap(c => [...Array(9)].map((_, i) => P(rr(c > 0 ? 40 : -58, -30 - i * 29, 18, 22, 3), c > 0 ? '#F8F1E4' : '#C2B49C', 2.5, '#6F6250'))),
  P(rr(-64, -276, 128, 14, 5), '#EDE3D2', 5), A('M-66,-275 q30,-14 62,-4 q34,-12 70,4 Z', '#FFFFFF'), ...glacons(-62, 62, -262, 9, 5),
  // la chambre des cloches, ses abat-sons
  P('M-33,-170 V-226 a33,33 0 0 1 66,0 V-170 Z', GV(-260, -170, '#0C1034', '#1E2660'), 5), T('M-30,-186 h60 M-30,-204 h60 M-28,-222 h56', '#39448A', 4, .7),
  P(rr(-42, -174, 84, 10, 4), '#EDE3D2', 4), A('M-44,-173 q22,-12 44,-4 q24,-10 44,4 Z', '#FFFFFF'), ...glacons(-38, 38, -164, 6, 9),
  // l'horloge
  LUEUR(0, -112, 46, .4, '#FFF2C8'), P(ci(0, -112, 30), '#FFD24D', 5), P(ci(0, -112, 24), GR(-6, -118, 34, [0, '#FFFFFF'], [1, '#F2E6C4']), 3),
  ...[...Array(12)].map((_, i) => { const [x1, y1] = pol(i * 30, 18), [x2, y2] = pol(i * 30, 22); return T(`M${x1},${r1(y1 - 112)} L${x2},${r1(y2 - 112)}`, N, i % 3 ? 1.5 : 3); }),
  T('M0,-112 v-16 M0,-112 l11,6', N, 3.5), A(ci(0, -112, 3), '#F2473C'),
  // la porte et sa marche
  P('M-23,0 V-44 a23,23 0 0 1 46,0 V0 Z', GH(-23, 23, '#8A5630', '#B77A42'), 5), T('M-8,-2 V-62 M8,-2 V-62 M-23,-40 h46', '#5E3516', 2, .6), A(ci(13, -24, 3.2), '#FFD24D'),
  P(rr(-34, -4, 68, 9, 4), '#C9D3EC', 3.5), A('M-36,-3 q18,-10 36,-5 q20,-6 36,5 Z', '#FFFFFF'),
  // la flèche : ses rangées d'ardoises, sa neige, le coq
  P('M-70,-272 L0,-424 L70,-272 Z', GH(-70, 70, '#33407E', '#6E82D6'), 6),
  ...[...Array(6)].map((_, i) => { const y = -296 - i * 22, w = (y + 424) * .46, n = Math.max(2, Math.round(w / 7)); return T(`M${r1(-w)},${y} ` + [...Array(n)].map(() => `q${r1(w / n)},7 ${r1(2 * w / n)},0`).join(' '), '#1E2660', 2, .45); }),
  A('M-72,-270 L0,-430 L72,-270 q-10,-18 -24,-8 L0,-380 L-48,-278 q-14,-10 -24,8 Z', GV(-430, -270, '#FFFFFF', '#C6D6F4')), T('M0,-428 L70,-272', '#FFFFFF', 3, .9),
  T('M0,-428 v-30 M-12,-446 h24', N, 4), T('M0,-428 v-30 M-12,-446 h24', '#FFD24D', 2),
  P('M-10,-460 q-4,-12 6,-14 q2,-8 8,-4 l8,-2 l-4,6 q8,10 -2,16 q-8,4 -16,-2 Z', '#FFD24D', 2.5), A('M4,-478 l4,-5 l2,5 Z', '#F2473C'),
);
S.v_clocher = clocher;

// ═════════════ Les sapins ═════════════
// un étage de branches : le bas festonné, l'ombre dessous, les aiguilles, la neige et son ombre bleue
const etage = (y, w, h, c1, c2, g, fin = 1) => {
  const n = Math.max(3, Math.round(w / 34)), pas = 2 * w / n, f = [];
  let bas = ''; for (let i = 0; i < n; i++) bas += ` q${r1(-pas * .5)},${r1(16 + alea(i + g) * 8)} ${r1(-pas)},0`;
  f.push(P(`M0,${y - h} Q${r1(w * .26)},${r1(y - h * .34)} ${w},${y}${bas} Q${r1(-w * .26)},${r1(y - h * .34)} 0,${y - h} Z`, GL(-w, 0, w, 0, [0, c2], [.62, c1], [1, c1]), fin ? 5 : 3.5, '#0C3326'));
  f.push(A(`M${w},${y}${bas} q${r1(w * .5)},${r1(-h * .24)} ${w},${r1(-h * .2)} q${r1(w * .5)},${r1(h * .04)} ${w},${r1(h * .2)} Z`, '#06241A', .26));
  if (fin) for (let i = 0; i < Math.round(w / 8); i++) { const u = alea(i * 5 + g) * 2 - 1, v = .3 + alea(i * 9 + g) * .65, x = r1(u * w * v * .9), yy = r1(y - h * (1 - v) * .85 - 6); f.push(T(`M${x},${yy} l${r1(u * 7)},9`, u > 0 ? '#8ADDA8' : '#0F4A34', 2, .55)); }
  // la neige : une étole en haut (et son ombre), des paquets au bout des branches
  const etole = (dy, c, o) => A(`M0,${y - h + dy} Q${r1(w * .2)},${r1(y - h * .62 + dy)} ${r1(w * .5)},${r1(y - h * .36 + dy)} q${r1(-w * .12)},5 ${r1(-w * .24)},-1 q${r1(-w * .1)},7 ${r1(-w * .26)},-1 q${r1(-w * .12)},7 ${r1(-w * .28)},-1 q${r1(-w * .12)},-5 ${r1(-w * .22)},1 Q${r1(-w * .2)},${r1(y - h * .62 + dy)} 0,${y - h + dy} Z`, c, o);
  f.push(etole(5, '#8FA8DC', .9), etole(0, GH(-w * .5, w * .5, '#DCE7FB', '#FFFFFF'), 1));
  for (const c of [-1, -.45, .45, 1]) { const x = r1(c * w * .84), yy = r1(y - 3 - (1 - Math.abs(c)) * h * .1), rx = r1(w * (Math.abs(c) === 1 ? .2 : .15)); f.push(A(el(x, yy + 4, rx, 8), '#8FA8DC', .9), A(el(x, yy, rx, 8), c > 0 ? '#FFFFFF' : '#E4ECFC')); }
  return f;
};
S.v_sapin = [
  A('M0,6 l-170,26 h260 Z', '#35488E', .28), A(el(0, 6, 120, 16), '#FFFFFF'), P(rr(-20, -44, 40, 50, 6), GH(-20, 20, '#6E4322', '#A9703C'), 6), T('M-8,-40 v38 M6,-40 v38', '#4E2C12', 2, .6), A(el(0, 6, 60, 9), '#FFFFFF'),
  ...etage(-34, 182, 138, '#2F9468', '#134C38', 1), ...etage(-112, 154, 128, '#339B6D', '#15523C', 2), ...etage(-186, 126, 118, '#38A374', '#17583F', 3),
  ...etage(-256, 98, 108, '#3EAB7B', '#195E43', 4), ...etage(-320, 70, 98, '#44B382', '#1B6447', 5), ...etage(-378, 44, 82, '#4ABB89', '#1E6A4B', 6),
];
// un petit sapin (origine au pied, 150 de haut)
S.sapinet = [
  A('M0,3 l-62,12 h96 Z', '#35488E', .28), A(el(0, 3, 44, 7), '#FFFFFF'), P(rr(-7, -16, 14, 18, 3), GH(-7, 7, '#6E4322', '#A9703C'), 3.5),
  ...etage(-12, 62, 54, '#2F9468', '#134C38', 11, 0), ...etage(-46, 48, 50, '#339B6D', '#15523C', 12, 0), ...etage(-78, 34, 44, '#38A374', '#17583F', 13, 0), ...etage(-106, 20, 40, '#3EAB7B', '#195E43', 14, 0),
];
// l'arbre du hibou (origine au pied) : l'écorce, les branches chargées de neige, le creux
const branche = (d, w) => [T(d, N, w + 5), T(d, '#6E5140', w), T(d, '#9A7A62', Math.max(1.5, w * .3), .7)];
S.v_arbre = [
  A('M-26,0 l-90,20 h130 Z', '#35488E', .28), A(el(0, 4, 70, 11), '#FFFFFF'),
  ...branche('M-14,-196 Q-40,-232 -84,-262 M-56,-242 l-26,6 M-66,-250 l-6,-26', 9), ...branche('M14,-200 Q44,-244 70,-286 M52,-258 l28,-4 M40,-240 l-4,-30', 9), ...branche('M-2,-214 Q-6,-270 -20,-318 M-12,-284 l-22,-10 M-10,-270 l20,-18', 8),
  ...branche('M20,-150 Q56,-170 96,-170 M70,-170 l16,-18', 7), ...branche('M-22,-120 Q-58,-140 -92,-136 M-66,-138 l-14,-18', 7),
  P('M-30,2 Q-18,-90 -24,-200 Q0,-222 22,-200 Q18,-90 32,2 Q0,10 -30,2 Z', GH(-30, 32, '#4E3626', '#8A6A52'), 6),
  T('M-14,-10 q6,-70 -2,-150 M4,-6 q-4,-60 4,-110 M16,-20 q4,-80 -2,-160 M-22,-60 q4,-30 0,-60', '#3A2618', 2.2, .6), T('M20,-8 q4,-90 -2,-186', '#B9977A', 2.5, .6),
  A('M-90,-264 q22,-18 42,2 q-20,-6 -42,-2 Z M52,-292 q20,-14 30,8 q-14,-8 -30,-8 Z M-30,-322 q14,-12 22,6 q-12,-6 -22,-6 Z M62,-176 q22,-14 40,4 q-20,-6 -40,-4 Z M-98,-142 q20,-14 38,2 q-18,-4 -38,-2 Z M-58,-240 q14,-10 26,4 q-12,-4 -26,-4 Z M22,-248 q14,-12 26,2 q-12,-4 -26,-2 Z', '#FFFFFF'),
  P(el(0, -128, 23, 29), GR(0, -120, 30, [0, '#12091C'], [1, '#2E2038']), 5), T('M-23,-128 a23,29 0 0 1 46,0', '#9A7A62', 3, .8), A('M-24,-132 a24,30 0 0 1 48,0 q-24,-16 -48,0 Z', '#FFFFFF'), ...glacons(-16, 16, -112, 3, 4),
];

// ═════════════ Les cases et la bulle ═════════════
// une case : une boule de Noël accrochée à son ruban (le numéro est écrit par le jeu)
S.case_halo = [A(ci(0, 0, 100), GR(0, 0, 100, [0, '#FFE9A0', .9], [.45, '#FFD24D', .4], [1, '#FFD24D', 0])), ...[0, 45, 90, 135].map(a => { const [x, y] = pol(a, 86); return T(`M${-x},${-y} L${x},${y}`, '#FFF2C8', 2.5, .5); })];
S.case = [
  A(el(4, 48, 34, 7), '#101642', .3),
  P(ci(0, 0, 42), GR(-14, -16, 66, [0, '$clair'], [.55, '$fond'], [1, '$bord']), 5, '$bord'),
  T(ci(0, 0, 34), '#FFFFFF', 2, .5), T('M-36,-8 q36,-16 72,0 M-36,10 q36,16 72,0', '#FFFFFF', 2, .28),
  A(el(-15, -19, 13, 8), '#FFFFFF', .55), A(ci(20, 22, 4), '#FFFFFF', .3),
  P(rr(-9, -50, 18, 11, 3), GH(-9, 9, '#C98A0E', '#FFE9A0'), 3), T('M0,-50 v-8', N, 3),
  P('M0,-54 q-22,-20 -26,-2 q8,10 26,2 Z', '$ruban', 3.5), P('M0,-54 q22,-20 26,-2 q-8,10 -26,2 Z', '$ruban', 3.5), P(ci(0, -54, 5.5), '$ruban', 3),
];
S.cadenas = [P(rr(-11, -4, 22, 18, 4), GV(-4, 14, '#FFE9A0', '#E79A12'), 3), T('M-6,-4 v-6 a6,6 0 0 1 12,0 v6', N, 4), A(ci(0, 4, 2.5), N)];
// la bulle où la surprise s'ouvre en grand (rayon 250) : une boule de verre cerclée d'or, la neige au fond
S.bulle = [
  A(ci(0, 0, 340), GR(0, 0, 340, [.66, '#FFE9A0', 0], [.79, '#FFE9A0', .65], [1, '#FFE9A0', 0])),
  P(ci(0, 0, 250), GR(0, -80, 360, [0, '#5672CC'], [.6, '#1D2A70'], [1, '#0E1444']), 14, '#C98A0E'), T(ci(0, 0, 250), '#FFE9A0', 6), T(ci(0, 0, 241), '#FFFFFF', 1.5, .5),
  ...[...Array(34)].map((_, i) => { const [x, y] = pol(alea(i + 3) * 360, 40 + alea(i * 7) * 190), yy = Math.min(y, 30); return i % 6 ? A(ci(x, yy, r1(1.2 + alea(i * 2) * 2)), '#FFFFFF', r1(.3 + alea(i * 9) * .6)) : A(eclat(x, yy, .7), '#FFF2C8', .9); }),
  A('M-234,88 Q-120,40 0,62 Q120,84 234,88 A250,250 0 0 1 -234,88 Z', GL(0, 50, 0, 250, [0, '#FFFFFF'], [1, '#B4C6EC'])), T('M-234,88 Q-120,40 0,62 Q120,84 234,88', '#FFFFFF', 4),
  T('M-150,132 q70,-22 150,-6 q80,14 150,-10', '#A9BEEA', 4, .6),
  T('M-200,-112 a232,232 0 0 1 116,-86', '#FFFFFF', 10, .32), A(el(-150, -150, 16, 9), '#FFFFFF', .4),
];
S.flocon = [A(ci(0, 0, 5), GR(0, 0, 5, [0, '#FFFFFF', 1], [1, '#FFFFFF', .2]))];
S.flocon6 = [0, 60, 120].flatMap(a => { const [x, y] = pol(a, 13); return [T(`M${-x},${-y} L${x},${y}`, '#FFFFFF', 2.4, .95)]; });
S.fumee = [A(ci(0, 0, 22), GR(0, 0, 22, [0, '#FFFFFF', .6], [1, '#DDE6FA', 0]))];

// la guirlande du grand sapin (origine : le pied du sapin) et les places de ses 24 boules
const swags = 'M-160,-66 Q0,-6 160,-66 M-134,-144 Q0,-92 134,-144 M-108,-216 Q0,-170 108,-216 M-82,-284 Q0,-244 82,-284 M-56,-346 Q0,-312 56,-346';
S.v_guirlande = [T(swags, '#C98A0E', 6, .9), T(swags, '#FFE9A0', 2.5)];
S.v_boule = [A(ci(0, 0, 28), GR(0, 0, 28, [0, '$c', .65], [1, '$c', 0])), P(ci(0, 0, 11), GR(-4, -4, 16, [0, '#FFFFFF'], [.45, '$c'], [1, '$c']), 2.5), A(el(-4, -4, 3.5, 2.5), '#FFFFFF', .8), P(rr(-3, -15, 6, 5, 1), '#FFD24D', 1.5)];
const boules = [];
for (const [y, demi, n] of [[-44, 150, 5], [-122, 126, 5], [-196, 100, 4], [-266, 76, 4], [-330, 50, 3], [-388, 28, 3]])
  for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1) * 2 - 1; boules.push([r1(u * demi), r1(y - 20 + 20 * (1 - u * u))]); }

const outils = { N, P, A, T, TT, GL, GR, GV, GH, r1, ci, el, rr, pol, alea, NEIGE, BOIS, OR, BOULE, CHAUD, LUEUR, oeil, etoile5, eclat, glacons };
require('./avent-surprises.js')(S, outils);
require('./avent-surprises2.js')(S, outils);
require('./avent-marche.js')(S, outils);

// ═════════════ La scène ═════════════
const SCENES = {
  // derrière le grand sapin, du fond vers le devant
  village: [
    { n: 'ciel', s: 'v_ciel', x: 0, y: 0 }, { n: 'lune', s: 'v_lune', x: 1330, y: 150 }, { n: 'loin', s: 'v_loin', x: 0, y: 0 },
    { n: 'roue_pied', s: 'm_roue_pied', x: 1215, y: 392 }, { n: 'roue', s: 'm_roue', x: 1215, y: 392 },
    { n: 'sol', s: 'v_sol', x: 0, y: 0 },
    { n: 'sapin_a', s: 'sapinet', x: 96, y: 624, e: .9 }, { n: 'sapin_a_l', s: 'sapinet_lumieres', x: 96, y: 624, e: .9 },
    { n: 'sapin_b', s: 'sapinet', x: 742, y: 608, e: .7 }, { n: 'sapin_c', s: 'sapinet', x: 890, y: 608, e: .8 },
    { n: 'sapin_d', s: 'sapinet', x: 1130, y: 620, e: .85 }, { n: 'sapin_d_l', s: 'sapinet_lumieres', x: 1130, y: 620, e: .85 },
    { n: 'maison_a', s: 'v_maison_a', x: 210, y: 604 }, { n: 'clocher', s: 'v_clocher', x: 400, y: 602 }, { n: 'maison_b', s: 'v_maison_b', x: 600, y: 606 },
    { n: 'maison_c', s: 'v_maison_c', x: 1010, y: 606 }, { n: 'arbre', s: 'v_arbre', x: 1420, y: 664 },
    { n: 'guirlandes', s: 'v_guirlandes', x: 0, y: 0 },
  ],
  // devant : le marché de Noël (le jeu range ces objets et les surprises du plus loin au plus près)
  devant: [
    { n: 'lampe_a', s: 'm_lampadaire', x: 706, y: 700, e: .8 }, { n: 'lampe_b', s: 'm_lampadaire', x: 938, y: 704, e: .8 },
    { n: 'chalet_a', s: 'm_chalet_biscuits', x: 286, y: 726, e: .92 }, { n: 'chalet_b', s: 'm_chalet_chocolat', x: 1078, y: 730, e: .92 }, { n: 'chalet_c', s: 'm_chalet_jouets', x: 1300, y: 742, e: .96 },
    { n: 'manege', s: 'm_manege_socle', x: 538, y: 760, e: .9 }, { n: 'manege_toit', s: 'm_manege_toit', x: 538, y: 760, e: .9 },
    { n: 'patinoire', s: 'v_patinoire', x: 0, y: 0 },
    { n: 'boite_noel', s: 'm_boite_noel', x: 930, y: 836, e: 1 }, { n: 'lampe_c', s: 'm_lampadaire', x: 1452, y: 716, e: .85 },
    { n: 'garde_a', s: 'm_casse_noisette', x: 452, y: 890, e: .8 }, { n: 'garde_b', s: 'm_casse_noisette', x: 668, y: 892, e: .8 },
    { n: 'sucre_a', s: 'm_sucre', x: 496, y: 896, e: .7 }, { n: 'sucre_b', s: 'm_sucre', x: 600, y: 898, e: .7 },
    { n: 'sapin_f', s: 'sapinet', x: 1568, y: 880, e: 1.7 }, { n: 'sapin_f_l', s: 'sapinet_lumieres', x: 1568, y: 880, e: 1.7 },
    { n: 'sapin_g', s: 'sapinet', x: 36, y: 896, e: 1.5 }, { n: 'sapin_g_l', s: 'sapinet_lumieres', x: 36, y: 896, e: 1.5 },
  ],
};
const CIELS = { village: ['#050822', '#33469A', '#BFD0F2', 0] };
const LISTES = {
  // les cases : le jour, sa place dans le village (le centre de la surprise) et la taille de la surprise une fois ouverte
  cases: [
    [1, 560, 300, 1], [2, 1190, 850, .58], [3, 820, 330, 1], [4, 930, 772, .5, 939.5, 741, .952], [5, 286, 648, 1, 286, 611, 1.15], [6, 668, 806, 1, 696, 851, .34],
    [7, 1500, 800, .6], [8, 400, 404, .34], [9, 1520, 440, .55], [10, 1420, 536, .34], [11, 538, 640, 1], [12, 1300, 664, .5, 1344, 676, .3],
    [13, 250, 818, .62], [14, 1370, 850, .55], [15, 820, 650, 1], [16, 1215, 392, 1], [17, 166, 526, .34], [18, 964, 526, .34],
    [19, 1078, 655, 1, 1126, 662, .26], [20, 56, 610, .55], [21, 700, 90, 1], [22, 1000, 120, 1], [23, 1050, 850, .55], [24, 1330, 150, 1],
  ],
  // les ampoules du fil des illuminations (dans le carré de la surprise)
  guirlande: [...Array(9)].map((_, i) => { const t = (i + .5) / 9, u = t < .5 ? t * 2 : t * 2 - 1, [x0, x1, x2, y0, y1, y2] = t < .5 ? [-112, -56, 0, -58, 6, -34] : [0, 56, 112, -34, 6, -58]; return [r1((1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * x1 + u * u * x2), r1((1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * y1 + u * u * y2 + 10)]; }),
  sapin: [[820, 704]],
  boules: boules,
  couleurs: [['#F2473C'], ['#FFD24D'], ['#48A0F8'], ['#3DBA62'], ['#FF8A2E'], ['#B58CFF'], ['#FF7AB8'], ['#5EE0E0']],
};
// deux cases ne doivent jamais se gêner : au moins 135 entre deux centres
for (const a of LISTES.cases) for (const b of LISTES.cases)
  if (a[0] < b[0] && Math.hypot(a[1] - b[1], a[2] - b[2]) < 135) throw new Error(`les cases ${a[0]} et ${b[0]} sont trop proches (${Math.round(Math.hypot(a[1] - b[1], a[2] - b[2]))})`);

require('./avent-lettre.js')(S, outils, SCENES, CIELS);

module.exports = { S, SCENES, CIELS, LISTES };

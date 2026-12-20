// Les DÉCORS plein écran des activités qui n'ont pas de scène dessinée : un paysage ou une pièce, derrière le jeu.
// decors-images.js les photographie en MesPremiersJeux/Images/decor-<nom>.jpg.
// Règle : le milieu de l'écran reste calme (c'est là que le jeu pose ses cartes) ; la vie est sur les bords.
// Chaque décor : ciel [haut, bas] et éléments (listes de formes, ou { formes, x, y, e, r, miroir }). Scène 1600 × 900.
const { N, P, A, T, GL, GR, GV, GH, r1, ci, el, rr, pol, alea } = require('./outils.js');
const S = {}; require('./communs.js')(S);

const DECORS = {};

// ───────────── Petites briques ─────────────
/** Une rangée de fanions de (x1, y1) à (x2, y2). */
const fanions = (x1, y1, x2, y2, creux, n, couleurs) => {
  const out = [T(`M${x1},${y1} Q${(x1 + x2) / 2},${(y1 + y2) / 2 + creux * 2} ${x2},${y2}`, '#5A3E2B', 4)];
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * (x1 + x2) / 2 + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * ((y1 + y2) / 2 + creux * 2) + t * t * y2;
    out.push(P(`M${r1(x - 26)},${r1(y)} L${r1(x + 26)},${r1(y)} L${r1(x)},${r1(y + 52)} Z`, couleurs[i % couleurs.length], 4));
  }
  return out;
};
/** Un rideau de théâtre drapé, du haut de l'écran, retenu par une embrasse ; côté « g » ou « d ». */
const rideau = (cote, c1, c2) => {
  const s = cote === 'g' ? 1 : -1, x0 = cote === 'g' ? -20 : 1620;
  const X = v => r1(x0 + s * v);
  const d = `M${X(0)},-20 L${X(250)},-20 C${X(230)},200 ${X(150)},330 ${X(120)},430 C${X(150)},560 ${X(200)},760 ${X(230)},920 L${X(0)},920 Z`;
  const plis = [50, 100, 150, 200].map(v => T(`M${X(v)},-10 C${X(v * .9)},200 ${X(v * .5)},340 ${X(v * .45)},430 C${X(v * .6)},600 ${X(v * .8)},780 ${X(v * .9)},910`, c2, 10, .45));
  return [P(d, GH(Math.min(X(0), X(250)), Math.max(X(0), X(250)), cote === 'g' ? c1 : c2, cote === 'g' ? c2 : c1), 8), ...plis,
    P(el(X(128), 432, 34, 20), GV(412, 452, '#FFE27A', '#E0A21C'), 6), T(`M${X(128)},452 q${s * 6},40 ${s * -4},70`, '#E0A21C', 8), P(el(X(124), 530, 16, 22), GV(508, 552, '#FFE27A', '#E0A21C'), 5)];
};
/** Un auvent à festons rayé, en haut de l'écran. */
const auvent = (c1, c2, n) => {
  const out = [], l = 1640 / n;
  for (let i = 0; i < n; i++) {
    const x = -20 + i * l, c = i % 2 ? c2 : c1;
    out.push(P(`M${r1(x)},-20 L${r1(x + l)},-20 L${r1(x + l)},96 Q${r1(x + l / 2)},150 ${r1(x)},96 Z`, GV(-20, 140, c, c === '#FFFFFF' ? '#F1E6EA' : c), 6));
  }
  return out;
};
const etoile5 = (x, y, r, c) => P(`M${[...Array(10)].map((_, i) => { const [dx, dy] = pol(-90 + i * 36, i % 2 ? r * .45 : r); return r1(x + dx) + ',' + r1(y + dy); }).join(' L')} Z`, c, 4);

// ═════════════ « Tartes à la crème » : la baraque de fête foraine ═════════════
DECORS.tartes = {
  ciel: ['#FFE8EE', '#FFF4DE'],
  elements: [
    // le fond de la baraque : de larges rayures douces
    [...Array(12)].map((_, i) => A(`M${i * 140 - 40},0 h70 V900 h-70 Z`, '#FFD7E1', .55)),
    // les petits ballons sur les côtés, attachés au comptoir
    ...[[262, 420, '#FF6B8B'], [338, 360, '#FFC93D'], [1270, 380, '#6EC6FF'], [1344, 436, '#7ED87A']].map(([x, y, c]) => [
      T(`M${x},${y + 66} q-10,120 ${x < 800 ? 40 : -40},${750 - y - 66}`, '#B89A8A', 3),
      P(el(x, y, 50, 62), GR(x - 16, y - 20, 70, [0, '#FFFFFF'], [.3, c], [1, c]), 6), P(`M${x - 8},${y + 60} L${x + 8},${y + 60} L${x},${y + 74} Z`, c, 4),
      T(`M${x - 24},${y - 30} q8,-18 24,-20`, '#FFFFFF', 7, .7),
    ]).flat(),
    // les rideaux rouges retenus sur les côtés
    rideau('g', '#E8344E', '#A81636'), rideau('d', '#E8344E', '#A81636'),
    // l'auvent rayé, les fanions et la guirlande d'ampoules
    auvent('#E8344E', '#FFFFFF', 12),
    fanions(150, 186, 1450, 186, 46, 16, ['#FFC93D', '#4DB8FF', '#7ED87A', '#FF7BAC', '#B987FF']),
    // une ampoule au bas de chaque feston de l'auvent
    [...Array(12)].map((_, i) => { const x = r1(-20 + (i + .5) * 1640 / 12), c = ['#FFE066', '#FF8FB1', '#8FD3FF', '#A6F28F'][i % 4];
      return [A(ci(x, 136, 30), GR(x, 136, 30, [0, c, .6], [1, c, 0])), P(el(x, 138, 10, 13), GR(x - 3, 133, 15, [0, '#FFFFFF'], [1, c]), 3)]; }),
    // le comptoir en bois, peint d'étoiles
    P('M-20,760 H1620 V920 H-20 Z', GV(760, 920, '#F6B76B', '#C57B3A'), 8),
    P('M-20,744 H1620 V780 H-20 Z', GV(744, 780, '#FFD9A0', '#E89A52'), 7),
    T('M-20,840 H1620', '#A8642E', 4, .5),
    ...[110, 330, 1270, 1490].map((x, i) => etoile5(x, 842, 30, ['#FFE066', '#FF8FB1', '#8FD3FF', '#A6F28F'][i])),
  ],
};

// ═════════════ « Feux d'artifice » : le village au bord du lac, la nuit ═════════════
const maison = (x, y, l, h, toit, mur, fenetres) => {
  const out = [P(`M${x},${y} h${l} v${-h} l${-l / 2},${-h * .55} l${-l / 2},${h * .55} Z`, mur, 5), P(`M${x - 10},${y - h + 2} l${l / 2 + 10},${-h * .55 - 8} l${l / 2 + 10},${h * .55 + 8}`, null, 0)];
  out[1] = P(`M${r1(x - 12)},${r1(y - h + 4)} L${r1(x + l / 2)},${r1(y - h - h * .55 - 6)} L${r1(x + l + 12)},${r1(y - h + 4)} Z`, toit, 5);
  for (const [fx, fy] of fenetres) out.push(A(rr(x + fx - 16, y - fy - 18, 32, 36, 6), GR(x + fx, y - fy, 40, [0, '#FFF6B0'], [1, '#FFB93D'])), A(ci(x + fx, y - fy, 46), GR(x + fx, y - fy, 46, [0, '#FFD45A', .35], [1, '#FFD45A', 0])));
  return out;
};
DECORS.feux = {
  ciel: ['#0B1033', '#3B2D72'],
  elements: [
    // la lune et quelques étoiles fixes (le jeu en ajoute d'autres)
    [A(ci(1370, 140, 130), GR(1370, 140, 130, [0, '#FFF6C8', .16], [.6, '#FFF6C8', .07], [1, '#FFF6C8', 0])), P('M1404,86 A62,62 0 1 0 1404,198 A48,48 0 1 1 1404,86 Z', GR(1370, 130, 70, [0, '#FFFBE0'], [1, '#FFE08A']), 5)],
    [[180, 90], [420, 160], [640, 70], [900, 130], [1120, 60], [1240, 220], [300, 260], [760, 240], [1520, 300], [80, 330]].map(([x, y], i) => A(`M${x},${y - 9} Q${x + 2},${y - 2} ${x + 9},${y} Q${x + 2},${y + 2} ${x},${y + 9} Q${x - 2},${y + 2} ${x - 9},${y} Q${x - 2},${y - 2} ${x},${y - 9} Z`, '#FFF6D0', .5 + .4 * alea(i))),
    // les collines au loin
    [A('M-20,700 Q180,610 420,650 Q640,590 900,640 Q1120,600 1340,630 Q1500,610 1620,640 V900 H-20 Z', GV(600, 760, '#2C2A66', '#211E50'))],
    // le château sur sa colline, à droite
    [
      A('M1090,700 Q1250,560 1500,640 Q1560,660 1620,660 V760 H1090 Z', GV(560, 760, '#3A2F78', '#2A2260')),
      P('M1260,600 h170 v-110 h-170 Z', GV(490, 600, '#6C5BB8', '#4A3C90'), 5),
      ...[[1240, 470, 60, 150], [1410, 470, 60, 150], [1322, 420, 56, 120]].map(([x, y, l, h]) => [
        P(`M${x},${y + h} h${l} v${-h} h${-l} Z`, GV(y, y + h, '#7A69C8', '#4A3C90'), 5),
        P(`M${x - 8},${y} L${x + l / 2},${y - 70} L${x + l + 8},${y} Z`, GV(y - 70, y, '#FF7BAC', '#C8407A'), 5),
        T(`M${x + l / 2},${y - 70} v-34`, '#E9E2FF', 4), P(`M${x + l / 2},${y - 104} l30,10 l-30,10 Z`, '#FFC93D', 3),
        A(rr(x + l / 2 - 9, y + 30, 18, 26, 9), GR(x + l / 2, y + 42, 22, [0, '#FFF6B0'], [1, '#FFB93D'])),
      ]).flat(),
      A(rr(1326, 546, 36, 54, 18), '#2A2058'),
    ],
    // le village au bord de l'eau
    [
      A('M-20,760 Q300,720 640,742 Q900,756 1200,736 Q1420,724 1620,744 V800 H-20 Z', GV(720, 800, '#1F3A5C', '#183050')),
      ...maison(60, 772, 130, 90, '#C8407A', '#4F4A9A', [[40, 52], [92, 52]]),
      ...maison(230, 770, 110, 110, '#E0A21C', '#5A55A8', [[55, 66]]),
      ...maison(380, 774, 150, 80, '#3FA7A0', '#4F4A9A', [[40, 44], [110, 44]]),
      ...maison(580, 768, 100, 120, '#C8407A', '#5A55A8', [[50, 76], [50, 34]]),
      ...maison(720, 772, 140, 86, '#E0A21C', '#4F4A9A', [[36, 48], [104, 48]]),
      // des arbres ronds sombres
      ...[[200, 770, 34], [548, 770, 30], [886, 768, 40], [1010, 764, 32]].map(([x, y, r]) => [A(rr(x - 5, y - 30, 10, 30, 3), '#1B1640'), A(ci(x, y - 40 - r * .6, r), '#25306A'), A(ci(x - r * .4, y - 50 - r * .8, r * .55), '#2F3C80')]).flat(),
    ],
    // le lac : reflets des fenêtres et de la lune
    [
      A('M-20,800 H1620 V920 H-20 Z', GV(800, 920, '#1A2D63', '#10194A')),
      ...[[100, 820], [245, 830], [420, 824], [500, 826], [630, 820], [756, 826], [824, 822], [1394, 836]].map(([x, y], i) => A(rr(x - 22, y, 44, 6, 3), '#FFD45A', .45 - .1 * (i % 2))),
      ...[[300, 860, 120], [900, 880, 160], [1300, 870, 140], [600, 900, 100]].map(([x, y, l]) => A(rr(x - l / 2, y, l, 5, 2.5), '#8FA8FF', .35)),
      A(rr(1340, 812, 100, 8, 4), '#FFF6C8', .5), A(rr(1360, 834, 70, 6, 3), '#FFF6C8', .4),
    ],
  ],
};

// ═════════════ « La fenêtre magique » : le mur d'une chambre douce (la fenêtre est dessinée par le jeu) ═════════════
DECORS.chambre = {
  ciel: ['#FFF1DC', '#FDE3C6'],
  elements: [
    // le papier peint : de larges rayures et des petites fleurs
    [...Array(14)].map((_, i) => A(`M${i * 120 - 20},0 h52 V820 h-52 Z`, '#FBDDBE', .6)),
    [...Array(14)].map((_, i) => [...Array(8)].map((_, j) => {
      const x = i * 120 + 66, y = j * 104 + 40 + (i % 2) * 52, c = ['#FFB3C6', '#A8D8FF', '#FFD66B'][(i + j) % 3];
      return [0, 72, 144, 216, 288].map(a => { const [dx, dy] = pol(a, 7); return A(ci(x + dx, y + dy, 6), c, .55); }).concat([A(ci(x, y, 4), '#FFFFFF', .8)]);
    })),
    // la plinthe et le parquet
    P('M-20,800 H1620 V832 H-20 Z', GV(800, 832, '#FFFFFF', '#EADBCB'), 5),
    P('M-20,832 H1620 V920 H-20 Z', GV(832, 920, '#E0A96E', '#B97B45'), 5),
    [...Array(9)].map((_, i) => T(`M${i * 200 - 40},834 L${i * 200 - 90},920`, '#A86A38', 3, .45)),
  ],
};

// ═════════════ Les jeux de société : la grande table en bois, vue d'en haut ═════════════
const de = (x, y, l, r, points, c) => {
  const out = [{ formes: [P(rr(-l / 2, -l / 2, l, l, l * .2), GL(-l / 2, -l / 2, l / 2, l / 2, [0, '#FFFFFF'], [1, c]), 5)], x, y, r }];
  const o = l * .26, pos = { 1: [[0, 0]], 2: [[-o, -o], [o, o]], 3: [[-o, -o], [0, 0], [o, o]], 4: [[-o, -o], [o, -o], [-o, o], [o, o]], 5: [[-o, -o], [o, -o], [0, 0], [-o, o], [o, o]], 6: [[-o, -o], [o, -o], [-o, 0], [o, 0], [-o, o], [o, o]] }[points];
  out.push({ formes: pos.map(([a, b]) => A(ci(a, b, l * .085), N)), x, y, r });
  return out;
};
const pionTable = (x, y, c) => [A(el(x + 6, y + 8, 30, 26), '#000000', .12), P(ci(x, y, 28), GR(x - 9, y - 10, 34, [0, '#FFFFFF'], [.35, c], [1, c]), 5), A(ci(x, y, 16), '#FFFFFF', .25)];
DECORS['salle-jeux'] = {
  ciel: ['#E9B27A', '#D79A5E'],
  elements: [
    // les planches de la table, avec leurs veines et quelques nœuds
    [...Array(7)].map((_, i) => {
      const y = i * 140 - 30, c = ['#E7AE74', '#DDA167', '#E3A96F', '#D99B60'][i % 4];
      const v = [...Array(3)].map((_, k) => { const yy = y + 30 + k * 36 + alea(i * 7 + k) * 10;
        return T(`M-20,${r1(yy)} C300,${r1(yy - 14)} 600,${r1(yy + 16)} 900,${r1(yy)} S1400,${r1(yy - 12)} 1620,${r1(yy + 6)}`, '#B7773F', 3, .28); });
      const noeud = i % 2 ? [A(el(260 + i * 190 % 1100, y + 70, 26, 12), '#B7773F', .35), T(`M${230 + i * 190 % 1100},${y + 70} q30,-22 60,0 q-30,22 -60,0`, '#A8662F', 3, .3)] : [];
      return [A(`M-20,${y} H1620 V${y + 140} H-20 Z`, c), ...v, ...noeud, T(`M-20,${y + 140} H1620`, '#9C5F2C', 4, .55)];
    }),
    // sur le bord gauche : un bol de chocolat chaud
    { x: -70, y: 0, formes: [T('M192,446 q46,6 44,34 q-2,30 -42,26', N, 26), T('M192,446 q46,6 44,34 q-2,30 -42,26', '#FFD7E4', 15)] },
    { x: -70, y: 0, formes: [A(el(118, 486, 92, 88), '#000000', .12), P(ci(108, 474, 88), GR(90, 450, 100, [0, '#FFFFFF'], [1, '#FFD7E4']), 6), P(ci(108, 474, 64), GR(100, 466, 70, [0, '#B4703F'], [1, '#7A4320']), 5),
      A(el(92, 458, 20, 10), '#FFFFFF', .35)] },
    // sur le bord droit : deux dés
    ...de(1556, 300, 84, 14, 5, '#FFF1E0'),
    ...de(1530, 410, 72, -22, 3, '#FFF1E0'),
    // en bas à gauche : des pions
    [...pionTable(84, 780, '#FF5C7A'), ...pionTable(164, 820, '#4DB8FF'), ...pionTable(110, 860, '#FFC93D'), ...pionTable(220, 760, '#5ED67A')],
    // à droite, à mi-hauteur : un petit paquet de cartes en éventail (le bouton Parler est en bas)
    ...[[-26, '#FFFFFF'], [-8, '#FFFFFF'], [10, '#FFFFFF']].map(([r, c], i) => ({ formes: [A(rr(-48, -70, 96, 140, 12), '#000000', .1), P(rr(-52, -76, 96, 140, 12), c, 5), P(rr(-40, -64, 72, 116, 8), null, 0),
      ...(i === 2 ? [P('M-4,-24 C-30,-52 -54,-14 -4,16 C46,-14 22,-52 -4,-24 Z', '#FF5C7A', 4)] : [A(rr(-40, -64, 72, 116, 8), i ? '#7FC8F8' : '#FFB3C6', .9)])], x: 1466 + i * 30, y: 600, r })),
  ],
};

// ═════════════ L'atelier des lettres : un mur calme, la guirlande de l'alphabet et la chouette ═════════════
const chouette = (x, y, e) => ({ x, y, e, formes: [
  // les pattes, le corps, le ventre
  P('M-30,92 l-10,22 M-30,92 l0,24 M-30,92 l10,22 M30,92 l-10,22 M30,92 l0,24 M30,92 l10,22', null, 0),
  P(el(0, 30, 86, 96), GR(-20, 0, 120, [0, '#C8946A'], [1, '#8A5A3A']), 6),
  P(el(0, 52, 54, 60), GR(0, 40, 70, [0, '#FFF3DF'], [1, '#F1D2A8']), 4),
  ...[[-18, 36], [0, 46], [18, 36], [-10, 66], [10, 66]].map(([a, b]) => T(`M${a - 7},${b} q7,8 14,0`, '#C8946A', 4)),
  // les ailes
  P('M-80,10 C-110,50 -100,100 -62,110 C-72,80 -72,40 -80,10 Z', GV(10, 110, '#A8714A', '#7A4A2A'), 5),
  P('M80,10 C110,50 100,100 62,110 C72,80 72,40 80,10 Z', GV(10, 110, '#A8714A', '#7A4A2A'), 5),
  // la tête : aigrettes, gros yeux, bec
  P('M-70,-40 L-78,-104 L-34,-66 Z', '#8A5A3A', 5), P('M70,-40 L78,-104 L34,-66 Z', '#8A5A3A', 5),
  P(el(0, -44, 82, 66), GR(-20, -70, 110, [0, '#D6A47A'], [1, '#9A6A44']), 6),
  P(ci(-32, -44, 30), '#FFFFFF', 5), P(ci(32, -44, 30), '#FFFFFF', 5),
  A(ci(-28, -42, 16), N), A(ci(36, -42, 16), N), A(ci(-23, -48, 6), '#FFFFFF'), A(ci(41, -48, 6), '#FFFFFF'),
  P('M-10,-18 L10,-18 L0,0 Z', '#FFB43D', 4),
  A(el(-58, -20, 12, 7), '#FF8FB1', .55), A(el(58, -20, 12, 7), '#FF8FB1', .55),
  // le petit chapeau d'écolier
  P('M-46,-104 L0,-126 L46,-104 L0,-84 Z', '#3B2A5A', 5), P('M-26,-100 v18 q26,14 52,0 v-18', '#3B2A5A', 5), T('M40,-104 v28', '#FFC93D', 5), A(ci(40, -72, 7), '#FFC93D'),
] });
DECORS['atelier-lettres'] = {
  ciel: ['#FFF6DE', '#FFEBC8'],
  elements: [
    // un papier peint très doux, à petits pois
    [...Array(17)].map((_, i) => [...Array(9)].map((_, j) => A(ci(i * 100 + (j % 2) * 50, j * 100 + 20, 6), '#F7D9A8', .55))),
    // le bas du mur : un lambris clair (une bande plate, rien qui dépasse derrière les lettres)
    A('M-20,610 H1620 V830 H-20 Z', GV(610, 830, '#FFE6BF', '#F8D6A4'), 1),
    [...Array(9)].map((_, i) => T(rr(i * 200 - 70, 640, 160, 160, 16), '#E8BC84', 4, .55)),
    P('M-20,596 H1620 V614 H-20 Z', GV(596, 614, '#F2C48C', '#D99A62'), 4),
    // la guirlande de l'alphabet, tout en haut
    T('M330,40 Q910,128 1500,40', '#8A5A3A', 4),
    ...'ABCDEFGHIJKL'.split('').map((l, i) => {
      const t = (i + .5) / 12, x = 330 + t * 1170, y = (1 - t) * (1 - t) * 40 + 2 * (1 - t) * t * 128 + t * t * 40, c = ['#FF6B8B', '#FFC93D', '#4DB8FF', '#7ED87A', '#B987FF'][i % 5];
      return [{ formes: [P('M-30,0 L30,0 L30,50 L0,68 L-30,50 Z', GV(0, 68, '#FFFFFF', c), 4)], x: r1(x), y: r1(y) },
        { texte: l, x: r1(x), y: r1(y + 30), taille: 34, couleur: '#3B2A5A' }];
    }).flat(),
    // en haut à gauche, sous le bouton Menu : la chouette sur sa petite étagère
    P('M150,232 H350 V250 H150 Z', GV(232, 250, '#D99A62', '#A8693A'), 5),
    T('M176,250 l14,22 M324,250 l-14,22', '#A8693A', 6),
    chouette(252, 160, .55),
    // en bas à gauche, par terre : le pot à crayons
    ...[[-30, '#FF6B8B', -8], [-10, '#FFC93D', -3], [10, '#4DB8FF', 4], [30, '#7ED87A', 9]].map(([dx, c, r]) => ({ x: 196 + dx, y: 790, r, formes: [
      P('M-9,0 V-120 L0,-142 L9,-120 V0 Z', c, 4), P('M-9,-120 L0,-142 L9,-120 Z', '#F6D7A8', 3), A('M-3,-134 L0,-142 L3,-134 Z', N)] })),
    P('M146,770 H246 L238,860 H154 Z', GV(770, 860, '#B987FF', '#8A5AD8'), 5), T('M152,800 H240', '#FFFFFF', 4, .5),
    // en bas à droite, par terre : une pile de livres
    P(rr(1360, 822, 120, 34, 8), GH(1360, 1480, '#4DB8FF', '#2E86D0'), 4),
    P(rr(1372, 790, 100, 32, 8), GH(1372, 1472, '#FF6B8B', '#D8436A'), 4),
    P(rr(1364, 760, 112, 30, 8), GH(1364, 1476, '#FFC93D', '#E0A21A'), 4),
    T('M1378,840 H1462 M1388,806 H1456 M1380,775 H1460', '#FFFFFF', 3, .55),
    // le parquet et un tapis rond
    P('M-20,830 H1620 V920 H-20 Z', GV(830, 920, '#E0A96E', '#B97B45'), 5),
    [...Array(9)].map((_, i) => T(`M${i * 200 - 40},832 L${i * 200 - 90},920`, '#A86A38', 3, .45)),
    P(el(800, 900, 520, 60), GV(840, 960, '#FFB3C6', '#FF8FB1'), 5), T('M330,898 Q800,820 1270,898', '#FFFFFF', 6, .5),
  ],
};

// ═════════════ La musique : la scène de concert ═════════════
const note = (x, y, e, c, r) => ({ formes: [P('M10,-60 L44,-70 L44,-8 M10,-60 L10,0', null, 0), T('M12,-62 L44,-72 L44,-10 M12,-62 L12,-2', N, 14), T('M12,-62 L44,-72 L44,-10 M12,-62 L12,-2', c, 7),
  P(el(0, 0, 16, 12), c, 5), P(el(32, -8, 16, 12), c, 5)], x, y, e, r });
DECORS.concert = {
  ciel: ['#2B1F5C', '#5B3A8C'],
  elements: [
    // le fond de scène : un velours sombre à larges plis
    [...Array(12)].map((_, i) => A(`M${i * 140 - 20},0 h70 V820 h-70 Z`, '#24184E', .45)),
    // les faisceaux des projecteurs
    ...[[300, '#FFF3A0'], [800, '#FFB3E6'], [1300, '#A8E6FF']].map(([x, c]) => [A(`M${x - 30},60 L${x + 30},60 L${x + 220},820 L${x - 220},820 Z`, GV(60, 820, c, c), .16)]),
    // des notes de musique au fond
    note(420, 360, 1.1, '#FFD23D', -10), note(1180, 320, 1.2, '#7FE3FF', 8), note(620, 520, .8, '#FF8FB1', 6), note(1020, 540, .9, '#9BE87A', -6),
    // la rampe et ses projecteurs
    P('M-20,0 H1620 V40 H-20 Z', GV(0, 40, '#4A4A5A', '#2A2A36'), 5),
    ...[300, 800, 1300].map(x => [P(rr(x - 34, 28, 68, 48, 12), GV(28, 76, '#5A5A6A', '#2A2A36'), 5), P(el(x, 76, 30, 10), '#FFF8D0', 4)]),
    // les rideaux rouges et le lambrequin à franges d'or
    rideau('g', '#E8344E', '#A81636'), rideau('d', '#E8344E', '#A81636'),
    [...Array(9)].map((_, i) => P(`M${i * 200 - 120},-20 h200 v80 q-100,60 -200,0 Z`, GV(-20, 120, '#F0405A', '#B01A3A'), 6)),
    [...Array(9)].map((_, i) => T(`M${i * 200 - 112},66 q92,52 184,0`, '#FFD23D', 7)),
    // la scène en bois et ses petites lumières
    P('M-20,800 H1620 V920 H-20 Z', GV(800, 920, '#D99A62', '#9A5F32'), 6),
    T('M-20,840 H1620', '#7A451E', 4, .5),
    ...[...Array(15)].map((_, i) => [A(ci(i * 110 + 30, 820, 18), GR(i * 110 + 30, 820, 18, [0, '#FFE680', .8], [1, '#FFE680', 0])), P(ci(i * 110 + 30, 820, 6), '#FFF3A0', 3)]),
  ],
};

// ═════════════ L'anglais : une rue de Londres ═════════════
const maisonLondres = (x, l, h, mur, porte) => [
  P(`M${x},780 V${780 - h} H${x + l} V780 Z`, GV(780 - h, 780, mur, mur), 5),
  P(`M${x - 6},${780 - h} H${x + l + 6} V${780 - h + 18} H${x - 6} Z`, '#FFFFFF', 4),
  ...[0, 1].map(k => [P(rr(x + 22 + k * (l / 2), 780 - h + 50, l / 2 - 44, 70, 6), GV(0, 1, '#BFE6FF', '#8CCBF0'), 4), T(`M${x + 22 + k * (l / 2) + (l / 2 - 44) / 2},${780 - h + 50} v70`, '#FFFFFF', 4)]).flat(),
  P(rr(x + l / 2 - 26, 780 - 120, 52, 120, 26), porte, 5), A(ci(x + l / 2 + 14, 780 - 60, 4), '#FFD23D'),
];
DECORS.londres = {
  ciel: ['#9ED8FF', '#E6F6FF'],
  elements: [
    // des nuages tout doux
    ...[[420, 120, 1], [1150, 90, .8]].map(([x, y, e]) => ({ formes: [P('M0,50 a34,34 0 0 1 40,-36 a46,46 0 0 1 84,-6 a36,36 0 0 1 56,42 Z', '#FFFFFF', 4)], x, y, e })),
    // Big Ben, au loin à gauche
    { x: 0, y: 0, formes: [
      P('M180,780 V300 H270 V780 Z', GV(300, 780, '#E9C98A', '#C9A15E'), 5),
      P('M170,300 H280 V250 H170 Z', '#D8B270', 5), P(ci(225, 210, 40), '#FFFDF0', 5), T('M225,210 V184 M225,210 H244', N, 5),
      P('M172,170 H278 V250 H172 Z', null, 0), P('M170,170 L225,60 L280,170 Z', GV(60, 170, '#5A7A8A', '#3A5A6A'), 5), T('M225,60 V30', N, 5),
      ...[360, 440, 520, 600, 680].map(y => T(`M190,${y} H260`, '#B48A4E', 3, .6)),
    ] },
    // une rangée de maisons de toutes les couleurs
    ...[[330, 190, 300, '#FFD3DF', '#E8344E'], [520, 170, 260, '#FFF0B8', '#2E7FE8'], [690, 210, 320, '#CDEFD9', '#FF8C1A'], [900, 180, 280, '#D9E6FF', '#E8344E'], [1080, 200, 310, '#FFE0C8', '#2FA34D'], [1280, 190, 270, '#EADCFF', '#E8344E']]
      .map(([x, l, h, mur, porte]) => maisonLondres(x, l, h, mur, porte)),
    // le trottoir et la rue
    P('M-20,780 H1620 V820 H-20 Z', GV(780, 820, '#E4E0DA', '#C8C2BA'), 5),
    P('M-20,820 H1620 V920 H-20 Z', GV(820, 920, '#7A7A86', '#5E5E6A'), 5),
    ...[...Array(8)].map((_, i) => A(rr(i * 220 + 40, 862, 110, 12, 6), '#FFFFFF', .8)),
    // la cabine téléphonique rouge
    P(rr(132, 560, 96, 230, 14), GV(560, 790, '#FF4D4D', '#C81E2A'), 6), P('M126,560 Q180,520 234,560 Z', '#C81E2A', 5),
    P(rr(148, 600, 64, 120, 6), '#BFE6FF', 4), T('M180,600 v120 M148,640 h64 M148,680 h64', '#C81E2A', 4),
    // le bus rouge à deux étages
    P(rr(1180, 600, 330, 210, 26), GV(600, 810, '#FF4D4D', '#C81E2A'), 6),
    ...[0, 1, 2, 3].map(k => P(rr(1200 + k * 74, 620, 60, 52, 10), '#BFE6FF', 4)),
    ...[0, 1, 2].map(k => P(rr(1200 + k * 74, 700, 60, 50, 10), '#BFE6FF', 4)), P(rr(1430, 700, 60, 96, 8), '#9FD3F0', 4),
    T('M1180,688 H1510', '#FFD23D', 6),
    ...[1250, 1440].map(x => [P(ci(x, 812, 32), '#3B3B48', 6), P(ci(x, 812, 12), '#C8C8D2', 4)]),
  ],
};

// ═════════════ Les bons plats : la cuisine du chef (le bas reste uni : le jeu y pose sa nappe) ═════════════
DECORS.cuisine = {
  ciel: ['#FFF7E8', '#FFF0DC'],
  elements: [
    // le carrelage du mur (petits carreaux crème)
    [...Array(17)].map((_, i) => T(`M${i * 100},0 V560`, '#F3DDBF', 3)),
    [...Array(6)].map((_, j) => T(`M-20,${j * 100 + 40} H1620`, '#F3DDBF', 3)),
    // une frise de carreaux bleus
    [...Array(33)].map((_, i) => P(`M${i * 50 - 10},520 l25,-25 l25,25 l-25,25 Z`, i % 2 ? '#7FC8F8' : '#FFFFFF', 3)),
    // tout en haut, de chaque côté du titre : les ustensiles accrochés à leur barre
    // (rien ne descend sous y≈180 : les plats arrivent plus bas)
    ...[[230, 560], [1060, 1370]].map(([x0, x1]) => [T(`M${x0},46 H${x1}`, N, 12), T(`M${x0},46 H${x1}`, '#C8C8D2', 6), P(ci(x0, 46, 10), '#8A8A96', 4), P(ci(x1, 46, 10), '#8A8A96', 4)]),
    ...[[290, 'louche'], [370, 'poele', '#FF6B6B'], [460, 'fouet'], [520, 'spatule'], [1110, 'spatule'], [1180, 'poele', '#4DB8FF'], [1270, 'louche'], [1330, 'fouet']].map(([x, k, c]) => {
      const croc = T(`M${x},46 v14`, N, 4);
      if (k === 'louche') return [croc, T(`M${x},60 v84`, N, 10), T(`M${x},60 v84`, '#C8C8D2', 5), P(`M${x - 26},144 a26,22 0 0 0 52,0 Z`, '#C8C8D2', 4)];
      if (k === 'fouet') return [croc, T(`M${x},60 v40`, N, 10), T(`M${x},60 v40`, '#F6C27A', 5), P(`M${x},100 C${x - 26},130 ${x - 18},168 ${x},170 C${x + 18},168 ${x + 26},130 ${x},100 Z`, null, 0), T(`M${x},100 C${x - 26},130 ${x - 18},168 ${x},170 C${x + 18},168 ${x + 26},130 ${x},100 M${x},100 V170`, '#8A8A96', 4)];
      if (k === 'spatule') return [croc, T(`M${x},60 v60`, N, 10), T(`M${x},60 v60`, '#F6C27A', 5), P(rr(x - 18, 118, 36, 44, 8), '#F6C27A', 4)];
      return [croc, T(`M${x},60 v36`, N, 12), T(`M${x},60 v36`, '#8A5A3A', 6), P(ci(x, 134, 40), GR(x - 10, 120, 46, [0, '#FFFFFF'], [.35, c], [1, c]), 5), A(ci(x, 134, 24), '#FFFFFF', .25)];
    }).flat(),
    // le plan de travail (le jeu pose sa nappe juste en dessous)
    P('M-20,560 H1620 V920 H-20 Z', GV(560, 920, '#FFF2DC', '#FFE2C8'), 0),
  ],
};

// ═════════════ Couleurs magiques : l'atelier de la petite sorcière ═════════════
const fiole = (x, y, h, c, ronde) => ronde
  ? [P(ci(x, y - h / 2, h / 2), GR(x - 8, y - h / 2 - 8, h / 2, [0, '#FFFFFF'], [.4, c], [1, c]), 5), P(rr(x - 10, y - h - 20, 20, 26, 5), '#E6D6FF', 4), P(rr(x - 13, y - h - 28, 26, 12, 4), '#A8693A', 4)]
  : [P(`M${x - 18},${y} L${x - 26},${y - h * .5} L${x - 10},${y - h} H${x + 10} L${x + 26},${y - h * .5} L${x + 18},${y} Z`, GV(y - h, y, '#FFFFFF', c), 5), P(rr(x - 12, y - h - 12, 24, 14, 4), '#A8693A', 4)];
DECORS['atelier-sorciere'] = {
  ciel: ['#4A3380', '#7A55B0'],
  elements: [
    // les pierres du mur
    [...Array(9)].map((_, j) => [...Array(9)].map((_, i) => A(rr(i * 200 - (j % 2) * 100 - 20, j * 100 + 6, 188, 88, 22), '#5A3F94', .55))),
    // une guirlande de petites étoiles, tout en haut
    T('M330,34 Q800,110 1270,34', '#E6D6FF', 3, .7),
    ...[...Array(9)].map((_, i) => { const t = (i + .5) / 9, x = 330 + t * 940, y = (1 - t) * (1 - t) * 34 + 2 * (1 - t) * t * 110 + t * t * 34 + 22;
      return P(`M${r1(x)},${r1(y - 16)} Q${r1(x + 3)},${r1(y - 3)} ${r1(x + 16)},${r1(y)} Q${r1(x + 3)},${r1(y + 3)} ${r1(x)},${r1(y + 16)} Q${r1(x - 3)},${r1(y + 3)} ${r1(x - 16)},${r1(y)} Q${r1(x - 3)},${r1(y - 3)} ${r1(x)},${r1(y - 16)} Z`, i % 2 ? '#FFE07A' : '#FFFFFF', 3); }),
    // à gauche, sous le bouton Menu : la fenêtre ronde et la lune
    P(ci(250, 240, 104), GV(136, 344, '#A8693A', '#7A451E'), 6), P(ci(250, 240, 84), GV(156, 324, '#1E1650', '#3B2A7A'), 5),
    P('M270,196 A46,46 0 1 0 270,284 A54,54 0 0 1 270,196 Z', '#FFF3B0', 4), T('M250,156 V324 M166,240 H334', '#7A451E', 9),
    A(ci(212, 196, 4), '#FFFFFF'), A(ci(300, 280, 3), '#FFFFFF'),
    // à gauche en bas : une petite étagère et deux fioles
    P('M126,660 H276 V680 H126 Z', GV(660, 680, '#C98B55', '#8A5226'), 5),
    ...fiole(166, 660, 88, '#FF6B8B', true), ...fiole(236, 660, 104, '#7ED87A'),
    // à droite : l'étagère des fioles, puis le grimoire et le chapeau pointu
    P('M1330,450 H1480 V470 H1330 Z', GV(450, 470, '#C98B55', '#8A5226'), 5),
    ...fiole(1366, 450, 96, '#4DB8FF', true), ...fiole(1442, 450, 108, '#FFC93D'),
    P('M1330,690 H1480 V710 H1330 Z', GV(690, 710, '#C98B55', '#8A5226'), 5),
    P('M1336,690 l44,-20 l44,20 l-44,8 Z', '#FFF8E8', 4), P('M1336,690 l44,8 l44,-8 v7 l-44,10 l-44,-10 Z', '#8A3A9A', 4),
    P('M1424,688 h56 l-18,-12 l-8,-70 q-6,-16 -14,2 l-8,68 Z', GV(600, 690, '#6A3AB0', '#3B1E78'), 5), A(rr(1438, 670, 30, 9, 4), '#FFC93D'),
    // quelques étoiles sur les côtés
    ...[[1420, 330], [420, 380], [1220, 560], [140, 470]].map(([x, y], i) => P(`M${x},${y - 14} Q${x + 3},${y - 3} ${x + 14},${y} Q${x + 3},${y + 3} ${x},${y + 14} Q${x - 3},${y + 3} ${x - 14},${y} Q${x - 3},${y - 3} ${x},${y - 14} Z`, i % 2 ? '#FFE07A' : '#FFFFFF', 3, N, .8)),
    // le plancher
    P('M-20,800 H1620 V920 H-20 Z', GV(800, 920, '#8A5A3A', '#5E3A22'), 5),
    [...Array(9)].map((_, i) => T(`M${i * 200 - 40},802 L${i * 200 - 90},920`, '#4A2A14', 3, .5)),
  ],
};

// ═════════════ Le tour du monde : la carte, les océans et les continents ═════════════
DECORS['carte-monde'] = {
  ciel: ['#8FD3F8', '#5FB6EE'],
  elements: [
    // des vaguelettes
    [...Array(8)].map((_, j) => [...Array(7)].map((_, i) => T(`M${i * 240 + (j % 2) * 120},${j * 120 + 60} q20,-14 40,0 q20,14 40,0`, '#FFFFFF', 4, .35))),
    // les continents (formes douces, pas une carte exacte)
    ...[
      ['M150,170 C230,110 400,120 470,170 C520,210 470,280 420,300 C380,320 360,380 320,400 C280,420 250,360 230,330 C190,300 120,260 150,170 Z', '#9BE07A'],
      ['M380,470 C430,450 470,480 480,540 C490,620 450,700 420,770 C400,810 370,790 370,740 C360,660 330,560 380,470 Z', '#9BE07A'],
      ['M720,160 C780,130 860,140 880,190 C890,230 840,250 800,250 C760,250 700,220 720,160 Z', '#C8E87A'],
      ['M740,300 C820,280 900,320 910,400 C920,500 860,600 810,640 C780,660 760,600 750,540 C740,470 690,340 740,300 Z', '#FFD37A'],
      ['M920,140 C1040,100 1240,110 1330,170 C1400,220 1360,300 1280,330 C1200,360 1120,340 1060,370 C1000,400 940,330 940,280 C940,230 880,170 920,140 Z', '#B8E07A'],
      ['M1220,560 C1290,530 1380,550 1400,600 C1420,650 1360,690 1300,690 C1240,690 1190,620 1220,560 Z', '#FFB86B'],
    ].map(([d, c]) => [A(d, '#2A6FA8', .18), P(d, c, 5)]),
    // les pointillés du voyage et la rose des vents
    T('M300,260 Q560,120 800,210 Q1000,280 1150,240', '#FFFFFF', 6, .9),
    { x: 1460, y: 760, formes: [P(ci(0, 0, 70), GV(-70, 70, '#FFF8E8', '#F2DFC0'), 5), P('M0,-62 L12,0 L0,62 L-12,0 Z', '#E8344E', 4), P('M-62,0 L0,-12 L62,0 L0,12 Z', '#3B2A5A', 4), P(ci(0, 0, 8), '#FFC93D', 3)] },
    { texte: 'N', x: 1460, y: 670, taille: 34, couleur: '#3B2A5A' },
  ],
};


// ═════════════ Les oiseaux chanteurs : la campagne et ses deux fils ═════════════
// (image calée par BirdSongGame : les fils DOIVENT passer là où le jeu pose les pattes —
//  fil du haut : 436 aux bords, 460 au milieu ; fil du bas : 756 aux bords, 780 au milieu)
const filY = (bord, milieu, x) => { const u = (x - 800) / 800; return bord + (milieu - bord) * (1 - u * u); };
const fleur = (x, y, c, e) => ({ x, y, e: e || 1, formes: [
  ...[0, 72, 144, 216, 288].map(a => P(el(Math.cos(a * Math.PI / 180) * 11, Math.sin(a * Math.PI / 180) * 11, 9, 9), c, 3)),
  P(ci(0, 0, 7), '#FFD23D', 3)] });
DECORS.oiseaux = {
  ciel: ['#88D7F8', '#E2F6FF'],
  elements: [
    // le soleil et ses rayons doux
    A(ci(1330, 120, 120), '#FFF7C8', .35),
    [...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return T(`M${r1(1330 + Math.cos(a) * 78)},${r1(120 + Math.sin(a) * 78)} L${r1(1330 + Math.cos(a) * 104)},${r1(120 + Math.sin(a) * 104)}`, '#FFC83D', 8); }),
    P(ci(1330, 120, 62), GR(1310, 100, 70, [0, '#FFF3A0'], [1, '#FFC83D']), 6),
    // des nuages
    ...[[230, 70, 1.1], [700, 40, .8], [980, 150, .9], [1500, 260, .6]].map(([x, y, e]) => ({ x, y, e, formes: [P('M0,60 a40,40 0 0 1 46,-42 a54,54 0 0 1 98,-8 a42,42 0 0 1 66,50 Z', '#FFFFFF', 5)] })),
    // les collines au loin, et une petite ferme entre les oiseaux du bas
    A('M-20,690 C200,610 420,630 620,680 C820,730 1000,620 1240,640 C1420,655 1540,690 1620,680 V920 H-20 Z', '#B9E6A0'),
    A('M-20,740 C300,700 560,720 800,744 C1060,770 1320,708 1620,728 V920 H-20 Z', '#A4DD88'),
    { x: 686, y: 0, formes: [P('M-46,712 V668 H46 V712 Z', '#FFF3E0', 4), P('M-56,672 L0,628 L56,672 Z', '#E8344E', 4), P(rr(-12, 686, 24, 26, 4), '#A8693A', 3), P(rr(20, 680, 16, 14, 3), '#BFE6FF', 3)] },
    // l'herbe de devant (sous la barrière, sans trait : rien qui ressemble à un fil)
    A('M-20,812 C400,800 1200,800 1620,812 V920 H-20 Z', GV(800, 900, '#8CD670', '#6CC255')),
    // les poteaux en bois, avec leurs traverses à la hauteur des fils
    ...[60, 1540].map(x => [P(rr(x - 12, 380, 24, 520, 8), GH(x - 12, x + 12, '#C08A56', '#8A5A32'), 5),
      ...[filY(436.4, 459.6, x), filY(756.4, 779.6, x)].map(y => [P(rr(x - 34, r1(y - 7), 68, 14, 6), '#A8693A', 4), P(ci(x - 26, r1(y - 12), 6), '#BFE6FF', 3), P(ci(x + 26, r1(y - 12), 6), '#BFE6FF', 3)])]),
    // les deux fils (une courbe qui pend un peu au milieu)
    ...[[436.4, 459.6], [756.4, 779.6]].map(([b, m]) => [T(`M0,${b} Q800,${r1(2 * m - b)} 1600,${b}`, '#3A2E4A', 6), T(`M0,${b - 2} Q800,${r1(2 * m - b - 2)} 1600,${b - 2}`, '#8A7E9A', 2, .5)]),
    // la barrière blanche et les fleurs, devant
    ...[...Array(21)].map((_, i) => P(`M${i * 80 - 10},880 V836 l12,-14 l12,14 V880 Z`, '#FFFFFF', 4)),
    P('M-20,846 H1620 V858 H-20 Z', '#FFFFFF', 4),
    ...[[90, 872, '#FF6B8B'], [250, 884, '#B987FF'], [430, 870, '#FFFFFF'], [610, 886, '#FF8C1A'], [800, 874, '#FF6B8B'], [980, 884, '#4DB8FF'], [1160, 870, '#FFFFFF'], [1340, 886, '#B987FF'], [1500, 872, '#FF6B8B']]
      .map(([x, y, c]) => fleur(x, y, c, 1.1)),
  ],
};


// ═════════════ Les suites, Reproduis le modèle : l'atelier des jouets (calme au milieu) ═════════════
const robot = (x, y, e) => ({ x, y, e, formes: [
  // les jambes et les pieds
  P(rr(-34, 70, 22, 50, 8), '#B8C4D6', 5), P(rr(12, 70, 22, 50, 8), '#B8C4D6', 5),
  P(rr(-46, 112, 44, 20, 9), '#7FA8D8', 5), P(rr(2, 112, 44, 20, 9), '#7FA8D8', 5),
  // le corps, son écran et ses boutons
  P(rr(-64, -40, 128, 116, 26), GV(-40, 76, '#9FD3FF', '#5FA8E8'), 6),
  P(rr(-40, -16, 80, 52, 12), '#E8F8FF', 4), T('M-26,10 q13,-16 26,0 t26,0', '#4DB8FF', 5),
  A(ci(-26, 54, 8), '#FF6B8B'), A(ci(0, 54, 8), '#FFC93D'), A(ci(26, 54, 8), '#7ED87A'),
  // les bras
  T('M-64,0 q-34,20 -30,56', N, 16), T('M-64,0 q-34,20 -30,56', '#B8C4D6', 9), P(ci(-94, 60, 12), '#7FA8D8', 4),
  T('M64,0 q36,-14 44,-52', N, 16), T('M64,0 q36,-14 44,-52', '#B8C4D6', 9), P(ci(108, -56, 12), '#7FA8D8', 4),
  // la tête, les yeux, l'antenne
  P(rr(-50, -126, 100, 80, 24), GV(-126, -46, '#C8E6FF', '#8FC4F0'), 6),
  P(ci(-20, -88, 15), '#FFFFFF', 4), P(ci(20, -88, 15), '#FFFFFF', 4), A(ci(-17, -86, 8), N), A(ci(23, -86, 8), N),
  A(ci(-14, -90, 3), '#FFFFFF'), A(ci(26, -90, 3), '#FFFFFF'),
  T('M-12,-62 q12,10 24,0', N, 5), A(el(-38, -66, 9, 5), '#FF8FB1', .6), A(el(38, -66, 9, 5), '#FF8FB1', .6),
  T('M0,-126 v-24', N, 6), P(ci(0, -156, 11), '#FFC93D', 4),
] });
const cube = (x, y, l, c, lettre) => [P(rr(x, y, l, l, 12), GV(y, y + l, c, c), 5), A(rr(x + 8, y + 8, l - 16, l - 16, 8), '#FFFFFF', .22),
  { texte: lettre, x: x + l / 2, y: y + l / 2 + 2, taille: l * .55, couleur: '#FFFFFF', contour: N, epais: 6 }];
DECORS['atelier-jouets'] = {
  ciel: ['#EAF8F6', '#D8F0EE'],
  elements: [
    // un papier peint quadrillé très léger (comme un cahier de plans)
    [...Array(33)].map((_, i) => T(`M${i * 50},0 V820`, '#C8E8E4', 2, .7)),
    [...Array(17)].map((_, j) => T(`M0,${j * 50} H1600`, '#C8E8E4', 2, .7)),
    // en haut : une guirlande de fanions, au-dessus des activités (rien sous le menu ni sous la consigne)
    T('M260,34 Q800,150 1340,34', '#8A7AA8', 4),
    [...Array(13)].map((_, i) => {
      const t = (i + .5) / 13, x = 260 + 1080 * t, y = 34 + 116 * 2 * t * (1 - t) - 2, c = ['#FF8FB1', '#FFC93D', '#7ED8C8', '#9FB8FF'][i % 4];
      return P(`M${x - 26},${y} L${x + 26},${y} L${x},${y + 52} Z`, c, 4);
    }),
    // le sol de l'atelier
    P('M-20,820 H1620 V920 H-20 Z', GV(820, 920, '#F2C48C', '#D99A62'), 5),
    [...Array(9)].map((_, i) => T(`M${i * 200 - 40},822 L${i * 200 - 90},920`, '#B97B45', 3, .45)),
    // en bas à gauche : le petit robot qui salue
    robot(214, 718, .85),
    // en bas à droite : des cubes de couleurs
    ...cube(1300, 744, 80, '#FF6B8B', 'A'), ...cube(1384, 744, 80, '#4DB8FF', 'B'), ...cube(1342, 664, 80, '#FFC93D', 'C'),
  ],
};

// ═════════════ Les émotions : le petit théâtre doux ═════════════
DECORS['theatre-doux'] = {
  ciel: ['#F3E8FF', '#E6D6FB'],
  elements: [
    // le fond de scène, à plis légers
    [...Array(12)].map((_, i) => A(`M${i * 140 - 20},0 h70 V840 h-70 Z`, '#D9C4F6', .45)),
    // les rideaux roses, retenus sur les côtés
    rideau('g', '#FFB3C6', '#F07AA0'), rideau('d', '#FFB3C6', '#F07AA0'),
    // le lambrequin festonné et sa frange dorée
    [...Array(9)].map((_, i) => P(`M${i * 200 - 120},-20 h200 v70 q-100,56 -200,0 Z`, GV(-20, 110, '#FFC4D4', '#F58AAE'), 6)),
    [...Array(9)].map((_, i) => T(`M${i * 200 - 112},56 q92,48 184,0`, '#FFD23D', 6)),
    // des petits cœurs accrochés
    ...[[420, 150, '#FF8FB1'], [1180, 150, '#B987FF']].map(([x, y, c]) => [T(`M${x},60 V${y - 20}`, '#C8A8E8', 3), P(`M${x},${y + 22} C${x - 40},${y - 6} ${x - 24},${y - 38} ${x},${y - 18} C${x + 24},${y - 38} ${x + 40},${y - 6} ${x},${y + 22} Z`, c, 4)]),
    // la scène en bois clair et ses petites lumières
    P('M-20,840 H1620 V920 H-20 Z', GV(840, 920, '#F2C48C', '#D99A62'), 6),
    ...[...Array(15)].map((_, i) => [A(ci(i * 110 + 30, 858, 16), GR(i * 110 + 30, 858, 16, [0, '#FFE680', .8], [1, '#FFE680', 0])), P(ci(i * 110 + 30, 858, 5), '#FFF3A0', 3)]),
  ],
};

// ═════════════ J'observe : le cabinet de l'explorateur (Le même, Les familles) ═════════════
// Le modèle et les cartes occupent le milieu et tout le bas : les objets restent dans les coins du haut,
// et les cartes se posent sur la grande table.
const bois = (y1, y2) => GV(y1, y2, '#D99A5E', '#B97A42');
DECORS['cabinet-observe'] = {
  ciel: ['#EAF5EE', '#DCEEE2'],
  elements: [
    // le papier peint : de petites brindilles très douces
    [...Array(11)].map((_, i) => [...Array(5)].map((_, j) => {
      const x = i * 160 + (j % 2) * 80 - 20, y = 60 + j * 130;
      return [T(`M${x},${y + 18} q4,-20 0,-36`, '#BFDCC8', 4, .8), P(`M${x},${y - 4} q-18,-4 -20,-18 q16,0 20,18 Z`, '#CFE7D6', 0), P(`M${x},${y + 6} q18,-6 20,-20 q-16,2 -20,20 Z`, '#CFE7D6', 0)];
    })),
    // en haut à gauche : la fenêtre, et la campagne dehors
    A(rr(184, 154, 290, 300, 26), '#000000', .08),
    P(rr(170, 140, 290, 300, 26), bois(140, 440), 6),
    P(rr(192, 162, 246, 256, 14), GV(162, 418, '#9ED8FF', '#E6F7FF'), 4),
    { formes: S.nuage, x: 280, y: 232, e: .32 },
    A('M194,350 Q262,308 330,336 T436,326 V416 H194 Z', '#A6DD8C'),
    A('M194,384 Q300,356 436,374 V416 H194 Z', '#8FD072'),
    P('M384,336 v-30', null, 0), T('M384,350 v-34', '#8A5A3A', 8), P(ci(384, 302, 26), '#6CC46A', 4),
    T('M315,164 V416 M194,290 H436', '#C98B55', 12), T('M315,164 V416 M194,290 H436', N, 2, .35),
    P(rr(156, 432, 318, 26, 10), bois(432, 458), 5),
    // un petit pot de fleurs sur l'appui
    P('M196,432 l6,-40 h44 l6,40 Z', GV(392, 432, '#FF9C7A', '#E86A4A'), 4), P(ci(212, 372, 14), '#FF8FB1', 3), P(ci(236, 366, 14), '#FFC93D', 3), T('M224,392 v-22', '#4FA65A', 5),
    // en haut à droite : le tableau du papillon, puis l'étagère de l'explorateur
    A(rr(1234, 146, 150, 124, 12), '#000000', .08),
    P(rr(1224, 136, 150, 124, 12), bois(136, 260), 5), P(rr(1240, 152, 118, 92, 6), '#FFF8EC', 3),
    { x: 1299, y: 198, e: .8, formes: [P('M0,0 C-30,-40 -56,-20 -40,4 C-56,24 -24,40 0,10 Z', GV(-40, 40, '#FFB3D1', '#F07AA0'), 4), P('M0,0 C30,-40 56,-20 40,4 C56,24 24,40 0,10 Z', GV(-40, 40, '#B3D9FF', '#6FB2F0'), 4), P(el(0, 4, 6, 24), N, 0), T('M-2,-18 q-8,-16 -16,-18 M2,-18 q8,-16 16,-18', N, 3)] },
    T('M1100,452 l26,30 M1440,452 l-26,30', '#9C6A3E', 8),
    P(rr(1090, 432, 370, 24, 8), bois(432, 456), 5),
    // le globe
    P('M1168,432 l12,-20 h32 l12,20 Z', '#9C6A3E', 4), T('M1196,412 v-14', N, 5),
    P(ci(1196, 344, 56), GR(1180, 326, 70, [0, '#BFE9FF'], [1, '#5DB6F0']), 5),
    A('M1164,322 q18,-16 34,-6 q8,14 -8,22 q-10,14 -26,4 q-10,-10 0,-20 Z', '#7ED87A'), A('M1206,352 q20,-10 32,6 q-4,22 -22,24 q-16,-8 -10,-30 Z', '#7ED87A'),
    T(el(1196, 344, 70, 70), '#C98B55', 5, .0), T('M1132,344 a64,64 0 0 1 128,0', '#D4A24C', 6),
    // la loupe, posée de biais
    { x: 1318, y: 372, r: -28, formes: [P(rr(-10, 34, 20, 72, 8), GV(34, 106, '#B3734A', '#8A5230'), 4), P(ci(0, 0, 42), GR(-12, -12, 50, [0, '#FFFFFF', .9], [1, '#D6F0FF', .6]), 9, '#E2A93A'), T('M-20,-14 q8,-14 22,-18', '#FFFFFF', 6, .9)] },
    // deux livres
    P(rr(1372, 370, 34, 62, 5), GV(370, 432, '#7FB8F0', '#4F8ED6'), 4), P(rr(1408, 382, 30, 50, 5), GV(382, 432, '#FFB070', '#E8834A'), 4),
    T('M1380,390 h18 M1414,400 h16', '#FFFFFF', 3, .7),
    // la grande table, où les cartes se posent
    P('M-20,640 H1620 V920 H-20 Z', GV(640, 920, '#E4AA70', '#C88A50'), 6),
    A('M-20,640 H1620 V662 H-20 Z', '#F2C48C', .8),
    [...Array(5)].map((_, k) => T(`M-20,${700 + k * 44} C400,${690 + k * 44} 900,${712 + k * 44} 1620,${698 + k * 44}`, '#B7773F', 3, .22)),
  ],
};

// ═════════════ Les ombres : le petit théâtre d'ombres ═════════════
// L'écran lumineux est dans le jeu lui-même (l'ombre s'y pose) ; ici la salle : rideaux, lambrequin, scène.
DECORS['theatre-ombres'] = {
  ciel: ['#2E2758', '#1C1736'],
  elements: [
    [...Array(12)].map((_, i) => A(`M${i * 140 - 20},0 h70 V820 h-70 Z`, '#3A3168', .45)),
    // la lueur chaude de l'écran, derrière
    A(el(800, 340, 620, 420), GR(800, 340, 620, [0, '#FFD98A', .38], [.55, '#FFB867', .12], [1, '#FFB867', 0])),
    // de petites étoiles peintes sur le mur du fond
    ...[[300, 150], [1290, 170], [380, 560], [1230, 600], [250, 360], [1350, 400]].map(([x, y], i) => P(`M${x},${y - 14} Q${x + 2},${y - 2} ${x + 14},${y} Q${x + 2},${y + 2} ${x},${y + 14} Q${x - 2},${y + 2} ${x - 14},${y} Q${x - 2},${y - 2} ${x},${y - 14} Z`, '#FFE7A0', 0, N, .5 + .1 * (i % 3))),
    rideau('g', '#C2304A', '#7A1430'), rideau('d', '#C2304A', '#7A1430'),
    [...Array(9)].map((_, i) => P(`M${i * 200 - 120},-20 h200 v66 q-100,52 -200,0 Z`, GV(-20, 104, '#C8304A', '#8C1A32'), 6)),
    [...Array(9)].map((_, i) => T(`M${i * 200 - 112},52 q92,46 184,0`, '#F2C14E', 6)),
    // la scène en bois et ses petites lumières
    P('M-20,800 H1620 V920 H-20 Z', GV(800, 920, '#9A6640', '#6E4329'), 6),
    A('M-20,800 H1620 V818 H-20 Z', '#C08458', .8),
    ...[...Array(15)].map((_, i) => [A(ci(i * 110 + 30, 846, 18), GR(i * 110 + 30, 846, 18, [0, '#FFE680', .7], [1, '#FFE680', 0])), P(ci(i * 110 + 30, 846, 5), '#FFF3A0', 3)]),
  ],
};

// ═════════════ Le puzzle : la salle de jeux ═════════════
// Le plateau et les pièces tiennent le milieu : les jouets sont sur les côtés, à mi-hauteur, et sur le tapis.
const nounours = (x, y, e) => ({ x, y, e, formes: [
  P(ci(-46, -96, 22), '#C98B55', 5), P(ci(46, -96, 22), '#C98B55', 5), A(ci(-46, -96, 11), '#F2C9A0'), A(ci(46, -96, 11), '#F2C9A0'),
  P(el(0, 10, 64, 70), GV(-60, 80, '#D9A06A', '#B97A42'), 6), A(el(0, 22, 36, 42), '#F2D2AE'),
  P(el(-58, 66, 26, 20), '#C98B55', 5), P(el(58, 66, 26, 20), '#C98B55', 5),
  P(ci(0, -64, 58), GV(-122, -6, '#DDA46E', '#C08046'), 6), P(el(0, -44, 26, 20), '#F2D2AE', 4),
  A(ci(-20, -74, 6), N), A(ci(20, -74, 6), N), A(el(0, -52, 9, 6), N), T('M-8,-36 q8,8 16,0', N, 3),
  P('M-16,-8 l16,10 l16,-10 l-4,20 l-12,-8 l-12,8 Z', '#FF6B8B', 3),
] });
DECORS['salle-puzzle'] = {
  ciel: ['#E4F0FF', '#D6E7FB'],
  elements: [
    [...Array(12)].map((_, i) => [...Array(6)].map((_, j) => A(ci(i * 140 + (j % 2) * 70 + 10, 50 + j * 120, 7), '#C6DCF5', .8))),
    // à gauche : l'étagère, le nounours et deux cubes
    T('M168,470 l22,28 M362,470 l-22,28', '#9C6A3E', 8),
    P(rr(140, 450, 250, 22, 8), bois(450, 472), 5),
    nounours(212, 446, .62),
    ...cube(290, 384, 66, '#4DB8FF', '1'), ...cube(312, 318, 66, '#FFC93D', '2'),
    // à droite : la fenêtre et son arc-en-ciel
    A(rr(1232, 196, 236, 250, 24), '#000000', .08),
    P(rr(1220, 184, 236, 250, 24), '#FFFFFF', 6), P(rr(1238, 202, 200, 214, 14), GV(202, 416, '#A9DCFF', '#E6F6FF'), 4),
    ...[['#FF6B6B', 88], ['#FFC93D', 74], ['#7ED87A', 60], ['#6FB2F0', 46]].map(([c, r]) => T(`M${1338 - r},404 a${r},${r} 0 0 1 ${2 * r},0`, c, 13)),
    { formes: S.nuage, x: 1400, y: 380, e: .22 }, { formes: S.nuage, x: 1272, y: 386, e: .18 },
    T('M1338,202 V416 M1238,306 H1438', '#FFFFFF', 10),
    P('M1206,170 q40,140 4,280 h-26 V170 Z', GV(170, 450, '#FFB3C6', '#F58AAE'), 5), P('M1470,170 q-40,140 -4,280 h26 V170 Z', GV(170, 450, '#FFB3C6', '#F58AAE'), 5),
    P(rr(1180, 160, 316, 18, 9), '#C98B55', 4),
    // le parquet et le grand tapis
    P('M-20,720 H1620 V920 H-20 Z', GV(720, 920, '#F3D3A6', '#E0B47E'), 6),
    [...Array(9)].map((_, i) => T(`M${i * 200 - 20},722 L${i * 200 - 60},920`, '#C99A62', 3, .4)),
    P(el(800, 830, 660, 74), GV(756, 904, '#A9D8F8', '#86C2EE'), 6), T(el(800, 830, 616, 56), '#FFFFFF', 6, .75),
    // sur le tapis : un ballon et une pyramide d'anneaux
    P(ci(226, 772, 52), GR(206, 752, 64, [0, '#FFFFFF'], [.3, '#FF6B8B'], [1, '#E8344E']), 5), T('M182,750 q44,30 90,0 M200,812 q30,-60 50,-90', '#FFFFFF', 7, .85),
    T('M1392,690 v120', '#9C6A3E', 10),
    ...[['#7ED87A', 64, 806], ['#4DB8FF', 54, 776], ['#FFC93D', 44, 748], ['#FF6B8B', 34, 722]].map(([c, l, y]) => P(el(1392, y, l, 16), c, 5)),
    P(ci(1392, 700, 14), '#B987FF', 4),
  ],
};

// ═════════════ Cherche et trouve : le jardin ═════════════
// Une grande prairie très calme : les personnages s'y posent, chacun sur sa petite ombre.
DECORS['jardin-cherche'] = {
  ciel: ['#A9DCFF', '#E6F6FF'],
  elements: [
    { formes: S.lueur, x: 1360, y: 120, e: .55 }, { formes: S.rayons, x: 1360, y: 120, e: .7 }, { formes: S.soleil, x: 1360, y: 120, e: .7 },
    { formes: S.nuage, x: 470, y: 104, e: .55 }, { formes: S.nuage, x: 980, y: 70, e: .4 },
    A('M-20,250 Q200,170 420,226 T860,212 T1300,200 T1620,226 V420 H-20 Z', '#C7EBB2'),
    A('M-20,290 Q300,230 640,272 T1240,258 T1620,270 V440 H-20 Z', '#B2E29A'),
    A('M-20,318 Q400,282 800,304 T1620,296 V920 H-20 Z', GV(300, 920, '#A2DB86', '#82C866')),
    // l'allée de sable qui serpente
    T('M760,930 C800,760 980,700 1020,560 S960,400 1120,330', '#F2E2B0', 64, .55),
    // des touffes d'herbe et de petites fleurs, légères
    ...[...Array(26)].map((_, i) => { const x = r1(60 + alea(i * 3) * 1480), y = r1(360 + alea(i * 5 + 1) * 520);
      return T(`M${x - 10},${y} l4,-16 M${x},${y} l0,-20 M${x + 10},${y} l-4,-16`, '#5FA84A', 4, .55); }),
    ...[...Array(14)].map((_, i) => { const x = r1(80 + alea(i * 7 + 2) * 1440), y = r1(380 + alea(i * 11 + 3) * 480), c = ['#FFFFFF', '#FFD34D', '#FF9FBF'][i % 3];
      return [A(ci(x, y, 9), c, .95), A(ci(x, y, 4), '#F2A93A')]; }),
    // à gauche, l'arbre ; en bas à gauche, la petite mare ; à droite, un buisson
    T('M64,520 V300', '#8A5A3A', 34), P(ci(60, 250, 120), GR(30, 210, 150, [0, '#8EDB7A'], [1, '#55AA4E']), 6), P(ci(150, 330, 70), GR(130, 310, 90, [0, '#8EDB7A'], [1, '#55AA4E']), 6),
    P(el(200, 846, 170, 46), GV(800, 892, '#8FD3FF', '#5DB6F0'), 5), T('M120,840 q40,-10 80,0', '#FFFFFF', 5, .8),
    P('M1440,800 a70,60 0 0 1 120,-40 a60,60 0 0 1 80,40 Z', GR(1500, 760, 120, [0, '#8EDB7A'], [1, '#55AA4E']), 6),
  ],
};

// ═════════════ Les paires : le tapis de jeu, vu d'en haut ═════════════
// Les cartes (violettes) se posent sur un grand tapis vert ; la table en bois fait le cadre.
DECORS['tapis-cartes'] = {
  ciel: ['#E2A86C', '#D39254'],
  elements: [
    [...Array(9)].map((_, i) => T(`M${i * 200 - 10},-20 V920`, '#B7773F', 4, .35)),
    [...Array(16)].map((_, i) => T(`M${i * 104 + 40},${-20 + (i % 3) * 300} q14,40 0,80`, '#C8874C', 3, .35)),
    A(rr(58, 36, 1500, 850, 70), '#000000', .14),
    P(rr(46, 22, 1500, 850, 70), GR(800, 420, 900, [0, '#3DB596'], [1, '#2A957A']), 7),
    T(rr(76, 52, 1440, 790, 50), '#FFFFFF', 4, .45),
    ...[[140, 140], [1460, 150], [130, 760], [1470, 770], [800, 70], [800, 840], [110, 450], [1490, 450]].map(([x, y], i) => P(`M${x},${y - 16} Q${x + 2},${y - 2} ${x + 16},${y} Q${x + 2},${y + 2} ${x},${y + 16} Q${x - 2},${y + 2} ${x - 16},${y} Q${x - 2},${y - 2} ${x},${y - 16} Z`, '#FFFFFF', 0, N, .22)),
  ],
};
// La tente du magicien : rayures douces, guirlande d'étoiles, le chapeau et son lapin ; la table est dans le jeu.
const lapinChapeau = (x, y, e) => ({ x, y, e, formes: [
  P(el(0, 70, 120, 22), '#000000', 0, N, .15),
  P('M-60,-8 L-50,62 Q0,80 50,62 L60,-8 Z', GV(-8, 70, '#3A3158', '#221C38'), 6),
  P(el(0, -8, 62, 18), '#2A2244', 6), A('M-56,30 L56,30 L54,46 L-54,46 Z', '#E2384F'),
  P('M-26,-14 q-14,-70 6,-82 q14,2 10,72 Z', '#FFFFFF', 5), P('M8,-16 q6,-74 28,-78 q14,10 -10,76 Z', '#FFFFFF', 5),
  A('M-18,-30 q-6,-44 4,-56 q6,2 4,52 Z', '#FFC2D4'), A('M16,-30 q6,-46 18,-52 q6,6 -8,50 Z', '#FFC2D4'),
  P('M-38,-6 q0,-40 38,-40 q38,0 38,40 Z', '#FFFFFF', 5), A(ci(-14, -20, 5), N), A(ci(14, -20, 5), N), A(el(0, -10, 6, 4), '#FF8FB1'),
] });
DECORS['tente-magicien'] = {
  ciel: ['#5B3F8C', '#3E2A66'],
  elements: [
    [...Array(10)].map((_, i) => A(`M800,-60 L${i * 200 - 220},920 L${i * 200 - 120},920 Z`, '#7A5BB0', .32)),
    A(el(800, 330, 560, 380), GR(800, 330, 560, [0, '#FFE6A8', .34], [.6, '#FFD27A', .1], [1, '#FFD27A', 0])),
    fanions(-20, 70, 1620, 70, 50, 15, ['#FFC93D', '#FF8FB1', '#7ED8C8', '#9FB8FF']),
    ...[[220, 260], [1380, 250], [320, 470], [1290, 460], [160, 620], [1440, 640]].map(([x, y], i) => etoile5(x, y, 14 + (i % 3) * 4, '#FFE27A')),
    lapinChapeau(170, 760, 1.05),
    { x: 1430, y: 770, r: -24, formes: [P(rr(-10, -110, 20, 200, 8), '#241C3A', 5), P(rr(-10, -110, 20, 34, 6), '#FFFFFF', 5), P(rr(-10, 56, 20, 34, 6), '#FFFFFF', 5)] },
    ...[[1360, 660], [1500, 690], [1400, 600]].map(([x, y]) => etoile5(x, y, 12, '#FFFFFF')),
    P('M-20,840 H1620 V920 H-20 Z', GV(840, 920, '#4A3570', '#35264F'), 0),
  ],
};
// La table de couture : un grand drap de lin clair, des bobines et des boutons sur les bords.
const bobine = (x, y, c, e, r) => ({ x, y, e, r: r || 0, formes: [
  P(rr(-46, -70, 92, 20, 8), GV(-70, -50, '#E8B880', '#C98B55'), 5), P(rr(-46, 50, 92, 20, 8), GV(50, 70, '#E8B880', '#C98B55'), 5),
  P(rr(-36, -50, 72, 100, 6), GV(-50, 50, c, c), 5),
  ...[-34, -18, -2, 14, 30].map(v => T(`M-34,${v} L34,${v + 10}`, '#FFFFFF', 3, .35)),
] });
const bouton = (x, y, rr_, c) => [P(ci(x, y, rr_), c, 5), A(ci(x, y, rr_ * .62), '#000000', .1), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => A(ci(x + a * rr_ * .22, y + b * rr_ * .22, rr_ * .1), N, .7))];
DECORS['table-couture'] = {
  ciel: ['#D9A066', '#C88B52'],
  elements: [
    [...Array(9)].map((_, i) => T(`M-20,${i * 110 + 20} H1620`, '#B7773F', 4, .3)),
    A(rr(84, 40, 1450, 830, 40), '#000000', .12),
    P(rr(72, 26, 1450, 830, 40), GV(26, 856, '#FFFBF2', '#F7EEDC'), 6),
    [...Array(28)].map((_, i) => T(`M${110 + i * 51},40 V846`, '#E9DCC4', 2, .55)),
    [...Array(16)].map((_, i) => T(`M86,${60 + i * 50} H1508`, '#E9DCC4', 2, .55)),
    T(rr(104, 58, 1386, 766, 26), '#E2B9A0', 4, .7),
    bobine(150, 790, '#FF8FB1', .8, -8), bobine(260, 820, '#7FB8F0', .66, 10),
    bobine(1460, 160, '#7ED87A', .72, 8),
    ...bouton(1420, 800, 30, '#FFC93D'), ...bouton(1500, 750, 22, '#B987FF'), ...bouton(150, 150, 24, '#7ED8C8'),
  ],
};
// Compter : le pré, sa barrière et une grande pancarte ; les dessins à compter se posent dans l'herbe.
DECORS['pre-compter'] = {
  ciel: ['#9FD6FF', '#E3F5FF'],
  elements: [
    { formes: S.lueur, x: 1390, y: 130, e: .5 }, { formes: S.rayons, x: 1390, y: 130, e: .62 }, { formes: S.soleil, x: 1390, y: 130, e: .62 },
    { formes: S.nuage, x: 300, y: 150, e: .5 }, { formes: S.nuage, x: 860, y: 96, e: .36 },
    A('M-20,300 Q260,220 560,270 T1120,250 T1620,280 V480 H-20 Z', '#C2E8AC'),
    A('M-20,346 Q420,296 820,330 T1620,322 V920 H-20 Z', GV(320, 920, '#9FDA84', '#7DC562')),
    // la barrière, tout du long
    T('M-20,350 Q800,330 1620,350', '#B98552', 12), T('M-20,388 Q800,368 1620,388', '#B98552', 12),
    ...[...Array(17)].map((_, i) => { const x = i * 100 - 10, y = 354 - 20 * (1 - ((x - 800) / 800) ** 2); return P(rr(x - 12, y - 46, 24, 96, 8), GV(y - 46, y + 50, '#D9A06A', '#B98552'), 4); }),
    ...[...Array(22)].map((_, i) => { const x = r1(40 + alea(i * 3 + 7) * 1520), y = r1(470 + alea(i * 5 + 2) * 420);
      return T(`M${x - 10},${y} l4,-16 M${x},${y} l0,-20 M${x + 10},${y} l-4,-16`, '#5FA84A', 4, .5); }),
    ...[...Array(12)].map((_, i) => { const x = r1(60 + alea(i * 7 + 4) * 1480), y = r1(480 + alea(i * 11 + 5) * 400), c = ['#FFFFFF', '#FFD34D', '#FF9FBF'][i % 3];
      return [A(ci(x, y, 9), c, .95), A(ci(x, y, 4), '#F2A93A')]; }),
  ],
};

module.exports = { DECORS };

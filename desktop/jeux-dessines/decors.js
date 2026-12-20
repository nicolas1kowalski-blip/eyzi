// Les DÉCORS plein écran des activités qui n'ont pas de scène dessinée : un paysage ou une pièce, derrière le jeu.
// decors-images.js les photographie en MesPremiersJeux/Images/decor-<nom>.jpg.
// Règle : le milieu de l'écran reste calme (c'est là que le jeu pose ses cartes) ; la vie est sur les bords.
// Chaque décor : ciel [haut, bas] et éléments (listes de formes, ou { formes, x, y, e, r, miroir }). Scène 1600 × 900.
const { N, P, A, T, GL, GR, GV, GH, r1, ci, el, rr, pol, alea } = require('./outils.js');
const S = {}; require('./communs.js')(S);

const DECORS = {};

// ───────────── Petites briques ─────────────
/** Une guirlande d'ampoules qui pend en arc de (x1, y1) à (x2, y2), creusée de « creux ». */
const guirlande = (x1, y1, x2, y2, creux, n, couleurs) => {
  const fil = `M${x1},${y1} Q${(x1 + x2) / 2},${(y1 + y2) / 2 + creux * 2} ${x2},${y2}`;
  const out = [T(fil, '#3B2A4A', 4)];
  for (let i = 1; i < n; i++) {
    const t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * (x1 + x2) / 2 + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * ((y1 + y2) / 2 + creux * 2) + t * t * y2;
    const c = couleurs[i % couleurs.length];
    out.push(A(ci(x, y + 14, 26), GR(x, y + 14, 26, [0, c, .55], [1, c, 0])), P(el(x, y + 14, 9, 12), GR(x - 3, y + 10, 14, [0, '#FFFFFF'], [1, c]), 3), A(rr(x - 6, y - 2, 12, 8, 2), '#5A4A66'));
  }
  return out;
};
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
    [T('M192,446 q46,6 44,34 q-2,30 -42,26', N, 26), T('M192,446 q46,6 44,34 q-2,30 -42,26', '#FFD7E4', 15)],
    [A(el(118, 486, 92, 88), '#000000', .12), P(ci(108, 474, 88), GR(90, 450, 100, [0, '#FFFFFF'], [1, '#FFD7E4']), 6), P(ci(108, 474, 64), GR(100, 466, 70, [0, '#B4703F'], [1, '#7A4320']), 5),
      A(el(92, 458, 20, 10), '#FFFFFF', .35)],
    // sur le bord droit : deux dés
    ...de(1506, 330, 92, 14, 5, '#FFF1E0'),
    ...de(1436, 432, 80, -22, 3, '#FFF1E0'),
    // en bas à gauche : des pions
    [...pionTable(84, 780, '#FF5C7A'), ...pionTable(164, 820, '#4DB8FF'), ...pionTable(110, 860, '#FFC93D'), ...pionTable(220, 760, '#5ED67A')],
    // en bas à droite : un petit paquet de cartes en éventail
    ...[[-26, '#FFFFFF'], [-8, '#FFFFFF'], [10, '#FFFFFF']].map(([r, c], i) => ({ formes: [A(rr(-48, -70, 96, 140, 12), '#000000', .1), P(rr(-52, -76, 96, 140, 12), c, 5), P(rr(-40, -64, 72, 116, 8), null, 0),
      ...(i === 2 ? [P('M-4,-24 C-30,-52 -54,-14 -4,16 C46,-14 22,-52 -4,-24 Z', '#FF5C7A', 4)] : [A(rr(-40, -64, 72, 116, 8), i ? '#7FC8F8' : '#FFB3C6', .9)])], x: 1360 + i * 34, y: 760, r })),
  ],
};

module.exports = { DECORS };

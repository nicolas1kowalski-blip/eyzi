// La lettre au Père Noël : le décor de nuit féerique derrière la lettre, et les ornements du papier
// (houx des coins, nœud, timbre du pôle Nord, cachet, sceau de cire, enveloppe). Appelé par avent.js.
module.exports = function lettre(S, o, SCENES, CIELS) {
  const { N, P, A, T, GL, GR, GV, GH, r1, ci, el, rr, pol, alea, OR, BOULE, LUEUR, etoile5, eclat } = o;
  const DORE = '#FFD24D', COULEURS = ['#FF5A4E', '#FFD24D', '#5EE08A', '#5EC8FF', '#FF8AD0'];
  const dec = (d, x, y) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${r1(+a + x)},${r1(+b + y)}`);
  const tourne = ([x, y], a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return [r1(x * c - y * s), r1(x * s + y * c)]; };

  // ═════════════ Le décor : une nuit de Noël ═════════════
  // le ciel : du bleu nuit au violet, des étoiles par centaines, une voie lactée très douce
  S.l_ciel = [
    A('M0,0 H1600 V900 H0 Z', GL(0, 0, 0, 900, [0, '#050822'], [.45, '#141C5C'], [.8, '#2A2F86'], [1, '#4A3F9C'])),
    A(el(520, 250, 760, 190), GR(520, 250, 760, [0, '#6C7CE0', .22], [1, '#6C7CE0', 0])), A(el(1180, 520, 620, 170), GR(1180, 520, 620, [0, '#8A6CD8', .18], [1, '#8A6CD8', 0])),
    ...[...Array(170)].map((_, i) => A(ci(r1(alea(i * 3 + 1) * 1600), r1(alea(i * 3 + 2) * 760), r1(.8 + alea(i * 3 + 3) * 1.7)), '#FFFFFF', r1(.35 + alea(i * 7) * .6))),
    ...[...Array(16)].map((_, i) => A(eclat(r1(60 + alea(i * 11 + 5) * 1480), r1(40 + alea(i * 13 + 2) * 600), r1(.7 + alea(i * 5) * .8)), i % 3 ? '#FFFFFF' : '#FFF2A8', .9)),
  ];
  // la forêt au loin (deux rangs de sapins en ombres), puis la neige du premier plan
  const ombreSapin = (x, y, h, c) => A(`M${x},${r1(y - h)} l${r1(h * .15)},${r1(h * .4)} h${r1(-h * .07)} l${r1(h * .16)},${r1(h * .32)} h${r1(-h * .1)} l${r1(h * .2)},${r1(h * .28)} h${r1(-h * .68)} l${r1(h * .2)},${r1(-h * .28)} h${r1(-h * .1)} l${r1(h * .16)},${r1(-h * .32)} h${r1(-h * .07)} Z`, c);
  S.l_foret = [
    A('M0,770 Q400,720 800,756 Q1200,790 1600,740 V900 H0 Z', GL(0, 730, 0, 860, [0, '#3D4AA0'], [1, '#2A3382'])),
    ...[...Array(34)].map((_, i) => ombreSapin(r1(i * 48 + alea(i) * 30), r1(770 + 14 * Math.sin(i * .7)), r1(60 + alea(i * 9) * 70), '#1E2870')),
    ...[...Array(26)].map((_, i) => ombreSapin(r1(20 + i * 63 + alea(i * 5 + 3) * 36), r1(812 + 10 * Math.sin(i * 1.1)), r1(70 + alea(i * 4 + 1) * 80), '#121A52')),
  ];
  S.l_sol = [
    A('M0,838 Q260,800 560,826 Q900,856 1180,822 Q1420,796 1600,828 V900 H0 Z', GL(0, 800, 0, 900, [0, '#FFFFFF'], [1, '#B4C6EC'])),
    T('M0,838 Q260,800 560,826 Q900,856 1180,822 Q1420,796 1600,828', '#FFFFFF', 5), T('M120,860 q120,-14 240,2 M900,872 q160,-16 320,0', '#A9BEEA', 3, .6),
    ...[[90, 846, .7], [420, 828, .6], [760, 850, .7], [1040, 846, .6], [1330, 824, .7], [1520, 834, .6]].map(([x, y, k]) => A(eclat(x, y, k), '#FFFFFF', .95)),
  ];
  // la guirlande de sapin en haut de l'écran : trois festons, leurs lumières, des nœuds et des étoiles suspendues
  const feston = (x0, x1) => { const m = (x0 + x1) / 2, d = `M${x0},-6 Q${m},96 ${x1},-6`; const pts = [...Array(9)].map((_, i) => { const u = (i + .5) / 9, v = 1 - u; return [r1(v * v * x0 + 2 * u * v * m + u * u * x1), r1(v * v * -6 + 2 * u * v * 96 + u * u * -6)]; });
    return [T(d, '#082A1E', 26), T(d, '#1F7A54', 17), T(d, '#3EAB7B', 8), T(dec(d, 0, -5), '#8ADDA8', 2.2, .7),
      ...pts.flatMap(([x, y], i) => [T(`M${x - 9},${y - 8} l-7,12 M${x + 9},${y - 8} l7,12 M${x},${y - 4} v15`, '#145C40', 3.4)]),
      ...pts.flatMap(([x, y], i) => [LUEUR(x, y + 12, 26, .7, COULEURS[i % 5]), P(rr(x - 3.5, y + 2, 7, 6, 2), '#3B4474', 1.6), P(`M${x},${y + 7} q8,7 0,19 q-8,-12 0,-19 Z`, GR(x - 1, y + 14, 10, [0, '#FFFFFF'], [.5, COULEURS[i % 5]], [1, COULEURS[i % 5]]), 2.2)])]; };
  const noeud = (x, y, k = 1) => [
    P(`M${x},${y} q${-34 * k},${-28 * k} ${-48 * k},${-4 * k} q${16 * k},${22 * k} ${48 * k},${4 * k} Z`, GV(y - 22 * k, y + 12 * k, '#FF6A5C', '#B5261F'), 2.6), P(`M${x},${y} q${34 * k},${-28 * k} ${48 * k},${-4 * k} q${-16 * k},${22 * k} ${-48 * k},${4 * k} Z`, GV(y - 22 * k, y + 12 * k, '#FF6A5C', '#B5261F'), 2.6),
    P(`M${x - 4 * k},${y + 4 * k} l${-16 * k},${30 * k} l${14 * k},${-5 * k} l${8 * k},${-22 * k} Z`, GV(y, y + 34 * k, '#E0483C', '#8E1410'), 2.4), P(`M${x + 4 * k},${y + 4 * k} l${16 * k},${30 * k} l${-14 * k},${-5 * k} l${-8 * k},${-22 * k} Z`, GV(y, y + 34 * k, '#E0483C', '#8E1410'), 2.4),
    T(`M${x - 40 * k},${y - 6 * k} q${14 * k},${-8 * k} ${30 * k},${2 * k} M${x + 40 * k},${y - 6 * k} q${-14 * k},${-8 * k} ${-30 * k},${2 * k}`, DORE, 2 * k, .9),
    P(ci(x, y, 8 * k), OR(x + 2 * k, y - 2 * k, 10 * k), 2.4), A(ci(x + 2 * k, y - 3 * k, 2 * k), '#FFFFFF', .9),
  ];
  const pendue = (x, y, l, r) => [T(`M${x},${y} v${l}`, '#C98A0E', 2), LUEUR(x, y + l + r, r * 2.2, .7, '#FFE9A0'), P(dec(etoile5(r, r * .44), x, y + l + r), OR(x - 2, y + l + r - 3, r * 1.2), 2.4, '#B5761A'), A(ci(x, y + l + r, r * .16), '#FFFFFF', .9)];
  S.l_guirlande = [
    ...feston(-40, 420), ...feston(420, 800), ...feston(800, 1180), ...feston(1180, 1640),
    ...pendue(420, 4, 44, 17), ...pendue(800, 4, 62, 21), ...pendue(1180, 4, 44, 17), ...pendue(210, 40, 30, 11), ...pendue(1390, 40, 30, 11),
    ...noeud(420, 6, 1), ...noeud(800, 6, 1.15), ...noeud(1180, 6, 1),
  ];
  SCENES.lettre = [
    { n: 'ciel', s: 'l_ciel', x: 0, y: 0 }, { n: 'lune', s: 'v_lune', x: 1034, y: 150, e: .56 }, { n: 'foret', s: 'l_foret', x: 0, y: 0 }, { n: 'sol', s: 'l_sol', x: 0, y: 0 },
    { n: 'sapin_a', s: 'sapinet', x: 64, y: 876, e: 1.25 }, { n: 'sapin_a_l', s: 'sapinet_lumieres', x: 64, y: 876, e: 1.25 },
    { n: 'sapin_b', s: 'sapinet', x: 1544, y: 880, e: 1.3 }, { n: 'sapin_b_l', s: 'sapinet_lumieres', x: 1544, y: 880, e: 1.3 },
    { n: 'guirlande', s: 'l_guirlande', x: 0, y: 0 },
  ];
  CIELS.lettre = ['#050822', '#2A2F86', '#B4C6EC', 0];

  // ═════════════ Les ornements du papier à lettres ═════════════
  // une feuille de houx (de l'origine vers l'angle a, longue de 62 × k), puis un brin : trois feuilles et leurs baies
  const feuille = (x, y, a, k, c) => {
    const pt = (px, py) => { const [dx, dy] = tourne([px * k, py * k], a); return `${r1(x + dx)},${r1(y + dy)}`; };
    const bord = [[8, -10, 14, -6], [16, -17, 26, -10], [30, -21, 40, -11], [46, -17, 52, -7], [58, -6, 62, 0], [58, 6, 52, 7], [46, 17, 40, 11], [30, 21, 26, 10], [16, 17, 14, 6], [8, 10, 0, 0]];
    return [P('M' + pt(0, 0) + bord.map(([a1, b1, a2, b2]) => ` Q${pt(a1, b1)} ${pt(a2, b2)}`).join('') + ' Z', c, 2.4, '#0C3326'), T(`M${pt(3, 0)} L${pt(56, 0)}`, '#0C3326', 1.4, .55), T(`M${pt(14, -1)} L${pt(22, -7)} M${pt(28, 1)} L${pt(36, 8)} M${pt(40, -1)} L${pt(46, -6)}`, '#0C3326', 1.1, .45), T(`M${pt(8, -3)} Q${pt(28, -9)} ${pt(50, -4)}`, '#B4F2CC', 1.3, .6)];
  };
  const baies = (x, y, k) => [[-5, -3], [5, -4], [0, 5]].flatMap(([a, b]) => [P(ci(x + a * k, y + b * k, 5.4 * k), GR(x + (a - 1.5) * k, y + (b - 2) * k, 7 * k, [0, '#FF9A8A'], [.5, '#F2473C'], [1, '#A81C16']), 1.8), A(ci(x + (a - 1.6) * k, y + (b - 1.8) * k, 1.5 * k), '#FFFFFF', .85)]);
  // le coin du papier (origine : le coin en haut à gauche ; les trois autres coins sont ses reflets)
  S.l_houx = [
    T('M6,34 Q10,10 34,6', '#C98A0E', 3), T('M6,34 Q10,10 34,6', '#FFE9A0', 1.2),
    ...feuille(20, 20, 8, 1.15, '#2F9468'), ...feuille(20, 20, 82, 1.05, '#3EAB7B'), ...feuille(20, 20, 45, .8, '#1F7A54'), ...baies(21, 21, 1.15),
  ];
  // le grand nœud du haut de la lettre
  S.l_noeud = noeud(0, 0, 1.7);
  // le timbre du pôle Nord (origine : son centre) : un sapin sous la lune, des dents tout autour
  const dents = [...Array(9)].flatMap((_, i) => [[-38 + i * 9.5, -50], [-38 + i * 9.5, 50]]).concat([...Array(11)].flatMap((_, i) => [[-43, -47.5 + i * 9.5], [43, -47.5 + i * 9.5]]));
  S.l_timbre = [
    A(rr(-45, -53, 90, 106, 3), '#101642', .25), P(rr(-43, -50, 86, 100, 2), '#FFFDF6', 1.6, '#B8A888'), ...dents.map(([x, y]) => A(ci(x, y, 3.2), '#FBEFD2')),
    A(rr(-35, -42, 70, 84, 3), GL(0, -42, 0, 42, [0, '#141C5C'], [.7, '#3A4AB0'], [1, '#6C7CE0'])), T(rr(-35, -42, 70, 84, 3), '#C2261F', 2.4),
    ...[[-24, -30], [-8, -36], [22, -32], [28, -14], [-28, -10], [6, -20]].map(([x, y]) => A(ci(x, y, 1.1), '#FFFFFF', .9)), P(ci(20, -26, 8), GR(18, -28, 10, [0, '#FFFBE0'], [1, '#F2DC8A']), 1.2, '#C9A84A'),
    A('M-35,26 Q-10,12 10,22 Q24,28 35,18 V39 a3,3 0 0 1 -3,3 H-32 a3,3 0 0 1 -3,-3 Z', '#FFFFFF'),
    ...[[18, 22, 18], [6, 17, 15], [-5, 12, 12]].flatMap(([y, w, h]) => [P(`M-6,${y - h} L${-6 + w},${y} H${-6 - w} Z`, GH(-6 - w, -6 + w, '#134C38', '#3EAB7B'), 1.6, '#0C3326'), A(`M-6,${y - h} l${r1(w * .5)},${r1(h * .5)} q${r1(-w * .25)},4 ${r1(-w * .5)},-1 q${r1(-w * .25)},5 ${r1(-w * .5)},1 Z`, '#FFFFFF')]),
    P(rr(-8.5, 18, 5, 7, 1), '#6E4322', 1.2), A(dec(etoile5(5.5, 2.4), -6, -20), DORE), T(dec(etoile5(5.5, 2.4), -6, -20), '#B5761A', 1),
    A(rr(-35, 30, 70, 12, 2), '#C2261F'), ...[-24, -12, 0, 12, 24].map(x => A(dec(etoile5(3, 1.3), x, 36), '#FFE9A0')),
  ];
  // le cachet de la poste (origine : son centre) : deux cercles, une étoile, des vagues
  S.l_cachet = [
    T(ci(0, 0, 34), '#2A2F86', 2.6, .6), T(ci(0, 0, 26), '#2A2F86', 1.6, .6), A(dec(etoile5(11, 4.8), 0, 0), '#2A2F86', .6),
    ...[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const [x, y] = pol(a, 30); return A(ci(x, y, 1.6), '#2A2F86', .6); }),
    T('M36,-16 q10,-7 20,0 q10,7 20,0 q10,-7 20,0 M36,-4 q10,-7 20,0 q10,7 20,0 q10,-7 20,0 M36,8 q10,-7 20,0 q10,7 20,0 q10,-7 20,0 M36,20 q10,-7 20,0 q10,7 20,0 q10,-7 20,0', '#2A2F86', 2.2, .55),
  ];
  // le sceau de cire rouge (origine : son centre), frappé d'une étoile, sur deux bouts de ruban doré
  const cire = 'M0,-36 Q14,-40 24,-30 Q38,-26 38,-10 Q46,4 36,16 Q34,32 18,34 Q6,44 -8,36 Q-24,40 -32,26 Q-44,16 -38,2 Q-44,-14 -30,-24 Q-22,-40 0,-36 Z';
  S.l_sceau = [
    P('M-10,14 l-22,46 l14,-4 l8,14 l14,-44 Z', GV(14, 74, '#FFE98A', '#D98A0C'), 2.2, '#8A5A12'), P('M10,14 l22,46 l-14,-4 l-8,14 l-14,-44 Z', GV(14, 74, '#FFD24D', '#C27A0A'), 2.2, '#8A5A12'),
    A(dec(cire, 2, 4), '#101642', .3), P(cire, GR(-10, -14, 56, [0, '#FF7A6C'], [.5, '#D9362E'], [1, '#8E1410']), 2.6, '#6E0C0C'),
    T(ci(0, 0, 24), '#8E1410', 2.4, .7), T(ci(0, -1, 24), '#FF9A8A', 1.2, .6),
    A(dec(etoile5(15, 6.6), 0, 1.5), '#8E1410', .7), A(dec(etoile5(15, 6.6), 0, 0), '#F25F52'), T('M-22,-22 q8,-10 20,-10', '#FFFFFF', 3, .45), A(ci(-18, -20, 3), '#FFFFFF', .5),
  ];
  // l'enveloppe qui s'envole (origine : son centre) : papier crème, liseré rouge et vert, timbre, sceau
  S.l_enveloppe = [
    LUEUR(0, 0, 130, .5, '#FFE9A0'), A(rr(-96, -60, 196, 128, 8), '#101642', .3),
    P(rr(-100, -66, 200, 132, 8), GV(-66, 66, '#FFFEF6', '#F4E4BE'), 3.2),
    ...[...Array(13)].map((_, i) => A(`M${-97 + i * 15.4},-63 h9 l-5,7 h-9 Z`, i % 2 ? '#2F9468' : '#F2473C')), ...[...Array(13)].map((_, i) => A(`M${-97 + i * 15.4},56 h9 l-5,7 h-9 Z`, i % 2 ? '#F2473C' : '#2F9468')),
    T('M-98,-58 L0,14 L98,-58', '#C9B48A', 2.6), T('M-98,62 L-28,-4 M98,62 L28,-4', '#D9C8A0', 2, .8), A('M-98,-58 L0,14 L98,-58 L98,-62 H-98 Z', '#FFFFFF', .5),
    T('M-70,26 h60 M-70,38 h44', '#93A8DA', 3, .7),
    // le timbre, en petit, et le sceau sur le rabat
    P(rr(56, -52, 32, 38, 2), '#FFFDF6', 1.4, '#B8A888'), A(rr(59, -49, 26, 32, 2), GL(0, -49, 0, -17, [0, '#141C5C'], [1, '#6C7CE0'])), P('M72,-42 l8,14 h-16 Z', '#2F9468', 1.2, '#0C3326'), A(dec(etoile5(4, 1.8), 72, -43), DORE), A('M59,-24 q13,-6 26,0 v7 h-26 Z', '#FFFFFF'),
    P(ci(0, 16, 15), GR(-4, 10, 22, [0, '#FF7A6C'], [.5, '#D9362E'], [1, '#8E1410']), 2.4, '#6E0C0C'), A(dec(etoile5(8.5, 3.8), 0, 16), '#FF9A8A'), A(ci(-6, 9, 2.4), '#FFFFFF', .5),
  ];
  // une paillette dorée (les ornements du titre)
  S.l_paillette = [A(eclat(0, 0, 1.6), '#FFE9A0', .95), A(eclat(0, 0, .8), '#FFFFFF')];
};

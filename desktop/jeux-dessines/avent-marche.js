// Le marché de Noël du Calendrier de l'Avent (appelé par avent.js) : les chalets, le manège, la grande roue,
// les guirlandes tendues entre les maisons, les sucres d'orge, les casse-noisettes, la boîte aux lettres du Père Noël.
// Sauf mention contraire, l'origine d'un dessin est le milieu de son pied.
module.exports = function marche(S, o) {
  const { N, P, A, T, GL, GR, GV, GH, r1, ci, el, rr, pol, alea, NEIGE, BOIS, OR, CHAUD, LUEUR, oeil, etoile5, eclat, glacons } = o;
  const COULEURS = ['#FF5A4E', '#FFD24D', '#5EE08A', '#5EC8FF', '#FF8AD0', '#FFA24A'];
  const ampoule = (x, y, i, r = 4) => [LUEUR(x, y, r * 3.6, .75, COULEURS[i % 6]), A(ci(x, y, r), COULEURS[i % 6]), A(ci(r1(x - r * .3), r1(y - r * .3), r1(r * .36)), '#FFFFFF', .9)];
  const ROUGE = (y0, y1) => GV(y0, y1, '#F25F52', '#B5261F');
  const etoileLum = (x, y, k) => [LUEUR(x, y, 40 * k, .7, '#FFE9A0'), P(etoile5(18 * k, 8 * k).replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${r1(+a + x)},${r1(+b + y)}`), OR(x - 3, y - 4, 22 * k), 2.5, '#D98A0C'), A(ci(x, y, 4 * k), '#FFFFFF', .9)];

  // ═════════════ Les guirlandes tendues au-dessus de la place (repère de la scène) ═════════════
  const guirlandes = [];
  const tendue = (x1, y1, x2, y2, creux, g) => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + creux * 2;
    guirlandes.push(T(`M${x1},${y1} Q${r1(mx)},${r1(my)} ${x2},${y2}`, '#161C4A', 2.5, .9));
    const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / 24);
    for (let i = 1; i < n; i++) { const t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * t * (1 - t) * mx + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * my + t * t * y2; guirlandes.push(...ampoule(r1(x), r1(y + 5), i + g, 4.2)); }
    return [r1(.25 * x1 + .5 * mx + .25 * x2), r1(.25 * y1 + .5 * my + .25 * y2)];
  };
  const milieux = [tendue(60, 430, 210, 388, 24, 0), tendue(210, 388, 400, 332, 30, 2), tendue(400, 332, 600, 356, 34, 4), tendue(600, 356, 820, 296, 36, 1), tendue(820, 296, 1010, 380, 34, 3), tendue(1010, 380, 1215, 300, 36, 5)];
  // des étoiles de papier suspendues au milieu des guirlandes
  for (const [i, k] of [[1, 1], [3, 1.15], [4, 1]]) { const [x, y] = milieux[i]; guirlandes.push(T(`M${x},${y} v${r1(22 * k)}`, '#161C4A', 2), ...etoileLum(x, r1(y + 22 * k + 18 * k), k)); }
  S.v_guirlandes = guirlandes;

  // ═════════════ Un chalet du marché ═════════════
  // genre : « biscuits », « chocolat » ou « jouets » ; toile : les deux couleurs du lambrequin rayé
  const chalet = (genre, toile) => {
    const f = [A('M-92,0 l-70,16 h150 L92,0 Z', '#35488E', .3), LUEUR(0, -70, 150, .45)];
    // le fond éclairé, les montants, le comptoir de planches
    f.push(P(rr(-84, -128, 168, 92, 4), GR(0, -84, 120, [0, '#FFF2B8'], [.6, '#F2B65A'], [1, '#A8662A']), 5));
    f.push(T('M-84,-98 h168 M-84,-68 h168', '#8A5630', 2, .35));
    f.push(P(rr(-92, -44, 184, 44, 4), GH(-92, 92, '#8A5630', '#C08A52'), 5), T('M-60,-42 v40 M-28,-42 v40 M4,-42 v40 M36,-42 v40 M68,-42 v40', '#5E3516', 2, .5), T('M-88,-22 h176', '#5E3516', 1.5, .35));
    f.push(P(rr(-98, -52, 196, 12, 5), GV(-52, -40, '#E3B27A', '#B77A42'), 4), A('M-100,-51 q24,-12 50,-4 q26,-10 52,-2 q28,-10 54,2 q24,-8 44,4 Z', '#FFFFFF'), ...glacons(-94, 94, -40, 9, genre.length));
    // la guirlande de sapin sur le comptoir, ses nœuds rouges
    f.push(T('M-92,-30 q30,22 62,0 q30,22 60,0 q30,22 62,0', '#134C38', 9), T('M-92,-30 q30,22 62,0 q30,22 60,0 q30,22 62,0', '#3EAB7B', 4, .9));
    for (const x of [-30, 30]) f.push(P(`M${x},-30 l-10,-8 v16 Z`, '#F2473C', 2.5), P(`M${x},-30 l10,-8 v16 Z`, '#F2473C', 2.5), A(ci(x, -30, 3.5), '#FFD24D'));
    f.push(P(rr(-92, -140, 12, 100, 3), BOIS(-140, -40), 4), P(rr(80, -140, 12, 100, 3), GH(80, 92, '#B77A42', '#E3B27A'), 4));
    // ce qu'on y vend
    if (genre === 'biscuits') {
      const coeur = (x, y, k, c) => [T(`M${x},-126 V${y - 10 * k}`, '#5E3516', 1.5), P(`M${x},${r1(y + 14 * k)} C${r1(x - 30 * k)},${r1(y - 6 * k)} ${r1(x - 14 * k)},${r1(y - 26 * k)} ${x},${r1(y - 10 * k)} C${r1(x + 14 * k)},${r1(y - 26 * k)} ${r1(x + 30 * k)},${r1(y - 6 * k)} ${x},${r1(y + 14 * k)} Z`, GR(x - 4, y - 8, 22 * k, [0, '#E3A862'], [1, '#A8662A']), 3, '#6E3A12'), T(`M${r1(x - 9 * k)},${r1(y - 4 * k)} q${r1(9 * k)},${r1(-8 * k)} ${r1(18 * k)},0`, c, 2.5), A(ci(x, r1(y + 3 * k), 2.2 * k), c)];
      f.push(...coeur(-56, -98, 1, '#FFFFFF'), ...coeur(-22, -90, 1.2, '#FF8FA8'), ...coeur(16, -100, .95, '#FFFFFF'), ...coeur(52, -92, 1.15, '#B4F0C4'));
      for (const [x, k] of [[-62, 1], [-40, .9], [50, 1], [70, .9]]) f.push(P(etoile5(11 * k, 5 * k).replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${r1(+a + x)},${r1(+b - 60)}`), GR(x, -62, 12, [0, '#F2C078'], [1, '#B9772E']), 2.5, '#7E4C1A'));
      f.push(P(rr(-14, -76, 28, 24, 6), GR(-4, -70, 26, [0, '#FFFFFF', .85], [1, '#CDE0FF', .5]), 3), P(rr(-17, -82, 34, 8, 3), '#F2473C', 3), ...[[-6, -62], [5, -66], [0, -58], [7, -57]].map(([x, y]) => A(ci(x, y, 4), '#C98A4A')));
    } else if (genre === 'chocolat') {
      f.push(P('M-58,-98 h60 q4,40 -10,46 h-40 q-14,-6 -10,-46 Z', GL(-60, 0, 4, 0, [0, '#8A4A1E'], [.35, '#F2B07A'], [.7, '#C46A2A'], [1, '#7A3A12']), 4), P(el(-28, -98, 31, 8), '#4E2A12', 3.5), A(el(-32, -99, 18, 4), '#7A4A28'), T('M-58,-100 q-12,0 -12,10 M2,-100 q12,0 12,10', N, 4));
      for (const [x, d] of [[-40, 0], [-24, 6], [-10, -4]]) f.push(T(`M${x},-108 q-9,-10 0,-20 q9,-10 0,-20`, '#FFFFFF', 5, .5 - d * .01));
      for (const [x, c] of [[26, '#F2473C'], [48, '#3DBA62'], [70, '#F2473C']]) f.push(P(`M${x - 9},-76 h18 l-2,22 h-14 Z`, c, 3), T(`M${x + 9},-72 q9,0 8,8 q-1,6 -9,6`, c, 4), A(el(x, -76, 9, 3), '#5E3516'), A(ci(x - 3, -78, 3), '#FFFFFF'), A(ci(x + 3, -79, 2.6), '#FFC2DC'));
      f.push(P(rr(18, -112, 60, 18, 4), '#FFF8E0', 3), ...[26, 36, 46, 56, 66].map((x, i) => A(rr(x - 3, -108, 7, 10, 3), i % 2 ? '#FFFFFF' : '#FFC2DC')), T('M22,-103 h52', '#C9B48A', 1.5));
    } else {
      // un ourson, une toupie, un tambour, un ballon, un petit train de bois
      f.push(P(ci(-56, -72, 15), GR(-52, -76, 20, [0, '#DDA066'], [1, '#A86A30']), 3), P(ci(-56, -94, 12), GR(-52, -98, 16, [0, '#E3AA72'], [1, '#B0723A']), 3), P(ci(-66, -104, 5), '#B0723A', 2.5), P(ci(-46, -104, 5), '#B0723A', 2.5), A(el(-56, -90, 5, 4), '#F8E2C0'), A(ci(-60, -96, 1.6), N), A(ci(-52, -96, 1.6), N), P('M-56,-82 l-8,-4 v8 Z M-56,-82 l8,-4 v8 Z', '#F2473C', 2));
      f.push(P('M-30,-78 Q-18,-90 -6,-78 Q-10,-62 -18,-56 Q-26,-62 -30,-78 Z', GL(-30, 0, -6, 0, [0, '#C2261F'], [.4, '#FF8A7A'], [1, '#9A1F18']), 3), A('M-29,-76 Q-18,-70 -7,-76 l-1,5 Q-18,-65 -28,-71 Z', '#FFD24D'), T('M-18,-88 v-8', N, 3));
      f.push(P(rr(4, -80, 30, 24, 3), GV(-80, -56, '#48A0F8', '#1E68C6'), 3), P(el(19, -80, 15, 5), '#FFF2C8', 3), T('M6,-78 l8,20 l8,-20 l8,20', '#FFD24D', 2.5), T('M10,-92 l12,10 M30,-92 l-12,10', N, 3));
      f.push(P(ci(60, -70, 16), GR(56, -76, 22, [0, '#FFFFFF'], [.5, '#FFD24D'], [1, '#E79A12']), 3), A('M46,-76 q14,-10 28,0 q-14,6 -28,0 Z', '#F2473C'), A('M47,-62 q13,8 26,0 q-13,-4 -26,0 Z', '#48A0F8'));
      f.push(P(rr(-74, -122, 22, 14, 3), '#F2473C', 2.5), P(rr(-50, -120, 18, 12, 2), '#3DBA62', 2.5), P(rr(-30, -120, 18, 12, 2), '#FFD24D', 2.5), ...[-68, -58, -45, -37, -25, -17].map(x => P(ci(x, -106, 3.4), '#3A2A20', 1.5)), P(rr(-70, -130, 6, 9, 1), '#3A3260', 2));
      f.push(...[[36, '#FF8AD0'], [56, '#5EC8FF'], [74, '#FFD24D']].flatMap(([x, c], i) => [T(`M${x},-126 v${12 + i * 3}`, '#5E3516', 1.5), P(etoile5(9, 4).replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${r1(+a + x)},${r1(+b - 104 + i * 3)}`), c, 2)]));
    }
    // le lambrequin rayé et festonné, sous le toit
    for (let i = 0; i < 8; i++) { const x = -96 + i * 24; f.push(P(`M${x},-146 h24 v16 q-12,14 -24,0 Z`, i % 2 ? toile[1] : toile[0], 3)); }
    // le toit de bois, sa neige épaisse, ses glaçons, sa guirlande, son étoile
    f.push(P('M-112,-140 L0,-200 L112,-140 l-6,12 L0,-180 L-106,-128 Z', GV(-200, -128, '#B77A42', '#6E4322'), 5), P('M-96,-142 L0,-192 L96,-142 Z', GH(-96, 96, '#7A4E2C', '#C08A52'), 4), T('M-60,-160 v16 M-24,-178 v34 M24,-178 v34 M60,-160 v16', '#5E3516', 2, .5));
    f.push(A('M-116,-140 L0,-208 L116,-140 q-4,-16 -20,-10 L62,-166 q-10,8 -20,-8 L20,-190 q-10,8 -18,-6 L0,-196 L-30,-182 q-8,12 -20,2 L-70,-160 q-8,12 -22,2 Q-112,-152 -116,-140 Z', GV(-208, -140, '#FFFFFF', '#C6D6F4')), T('M0,-207 L114,-142', '#FFFFFF', 3, .9));
    f.push(...glacons(-112, -84, -136, 3, 3), ...glacons(84, 112, -136, 3, 6));
    for (let i = 0; i < 9; i++) { const x = -96 + i * 24; f.push(...ampoule(x, -148 + (i % 2 ? 3 : 0), i + genre.length, 3.6)); }
    f.push(...etoileLum(0, -214, .9));
    // l'ardoise de l'enseigne
    const ic = genre === 'biscuits' ? P('M0,-166 C-13,-176 -6,-186 0,-178 C6,-186 13,-176 0,-166 Z', '#FF8FA8', 2) : genre === 'chocolat' ? P('M-7,-181 h14 l-2,13 h-10 Z', '#FFFFFF', 2) : P(etoile5(9, 4).replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${r1(+a)},${r1(+b - 174)}`), '#FFD24D', 2);
    f.push(P(ci(0, -174, 15), '#2A3A30', 3.5, '#E3B27A'), ic);
    return f;
  };
  S.m_chalet_biscuits = chalet('biscuits', ['#F2473C', '#FFFFFF']);
  S.m_chalet_chocolat = chalet('chocolat', ['#3DBA62', '#FFFFFF']);
  S.m_chalet_jouets = chalet('jouets', ['#48A0F8', '#FFF2C8']);

  // ═════════════ Le manège ═════════════
  // le socle et le mât ; les chevaux et le toit sont posés par-dessus (le jeu fait tourner les chevaux)
  S.m_manege_socle = [
    A('M-110,0 l-80,18 h170 L110,0 Z', '#35488E', .3), LUEUR(0, -80, 170, .5),
    P(el(0, -6, 112, 20), GV(-26, 14, '#F2473C', '#9A1F18'), 5), P(el(0, -14, 112, 20), GV(-34, 6, '#FFF2C8', '#E3C078'), 5), T(el(0, -14, 96, 15), '#C98A0E', 2, .6),
    ...[...Array(11)].flatMap((_, i) => ampoule(r1(-100 + i * 20), r1(-2 + 16 * Math.sqrt(Math.max(0, 1 - Math.pow((-100 + i * 20) / 112, 2)))), i, 3.4)),
    P(rr(-15, -150, 30, 136, 6), GL(-15, 0, 15, 0, [0, '#C98A0E'], [.35, '#FFF6C4'], [.7, '#FFD24D'], [1, '#B5760A']), 4),
    ...[-128, -100, -72, -44].map(y => P(rr(-11, y, 22, 20, 4), GR(-3, y + 6, 18, [0, '#FFFFFF'], [1, '#8FC2EE']), 2.5, '#C98A0E')), T('M-6,-146 v126', '#FFFFFF', 2, .5),
  ];
  // un cheval de bois sur sa barre torsadée : origine au milieu de la selle
  S.m_manege_cheval = [
    T('M0,-70 V58', N, 7), T('M0,-70 V58', '#FFD24D', 3.5), ...[-60, -44, -28, 30, 46].map(y => T(`M-3,${y} l6,6`, '#C98A0E', 2)),
    P('M-30,-8 Q-34,14 -24,18 l-6,22 h8 l8,-18 h22 l4,18 h8 l-2,-24 Q26,10 24,-6 Q0,-18 -30,-8 Z', GR(6, -8, 44, [0, '#FFFFFF'], [1, '#C9D6F2']), 3.5),
    P('M18,-8 Q22,-34 36,-40 l10,10 q4,10 -6,12 q-8,0 -12,8 Z', GR(34, -30, 26, [0, '#FFFFFF'], [1, '#C9D6F2']), 3.5), A(ci(38, -28, 2), N), P('M26,-38 l-2,-10 l8,6 Z', '#FFFFFF', 2.5),
    T('M20,-10 Q14,-30 26,-40', '$c', 6), P('M-30,-8 q-14,4 -12,22 q8,-4 10,-12 Z', '$c', 3),
    P('M-12,-14 h22 l4,14 h-30 Z', '$c', 3), A('M-10,-12 h18 l1,4 h-20 Z', '#FFD24D'), T('M22,-16 l20,-6', '#FFD24D', 2),
  ];
  S.m_manege_toit = [
    // le lambrequin et ses ampoules, puis le chapiteau rayé, sa neige, sa couronne
    ...[...Array(10)].map((_, i) => P(`M${-120 + i * 24},-156 h24 v18 q-12,16 -24,0 Z`, i % 2 ? '#FFF2C8' : '#F2473C', 3.5)),
    ...[...Array(11)].flatMap((_, i) => ampoule(-120 + i * 24, -128, i + 2, 3.8)),
    ...[...Array(8)].map((_, i) => { const x0 = -128 + i * 32, x1 = x0 + 32; return A(`M0,-248 L${x0},-158 H${x1} Z`, i % 2 ? '#FFF2C8' : '#F2473C'); }),
    A('M0,-248 L-128,-158 H-40 Z', '#2A1C4E', .16), T('M0,-248 L-128,-158 H128 Z', N, 5), T('M0,-246 L126,-159', '#FFFFFF', 2.5, .6),
    A('M-132,-158 L0,-254 L132,-158 q-8,-14 -24,-6 L60,-204 q-10,10 -22,-6 L8,-240 Q0,-232 -8,-240 L-40,-216 q-10,12 -22,-2 L-108,-166 q-16,-6 -24,8 Z', GV(-254, -158, '#FFFFFF', '#CBD9F6'), .96),
    P(rr(-126, -164, 252, 12, 6), GV(-164, -152, '#FFE9A0', '#C98A0E'), 4),
    T('M0,-252 v-22', N, 5), T('M0,-252 v-22', '#FFD24D', 2.5), P('M0,-274 l22,7 l-22,8 Z', '#F2473C', 3), ...etoileLum(0, -282, .55),
  ];

  // ═════════════ La grande roue ═════════════ (origine : le moyeu)
  S.m_roue_pied = [
    T('M0,0 L-78,222 M0,0 L78,222 M-52,150 H52 M-70,200 H70', N, 11), T('M0,0 L-78,222 M0,0 L78,222 M-52,150 H52 M-70,200 H70', '#C9D3EC', 6), T('M0,0 L74,214', '#FFFFFF', 2, .7),
    P(rr(-96, 214, 192, 14, 5), '#6C779E', 4), A('M-98,215 q30,-12 60,-4 q40,-10 76,-2 q30,-8 60,6 Z', '#FFFFFF'),
  ];
  const rayons = [...Array(12)].map((_, i) => { const [x, y] = pol(i * 30, 150); return `M0,0 L${x},${y}`; }).join(' ');
  S.m_roue = [
    A(ci(0, 0, 190), GR(0, 0, 190, [.6, '#FFE9A0', 0], [.8, '#FFE9A0', .3], [1, '#FFE9A0', 0])),
    T(rayons, N, 6), T(rayons, '#DCE6FF', 3), T(ci(0, 0, 150), N, 9), T(ci(0, 0, 150), '#DCE6FF', 5), T(ci(0, 0, 112), N, 5), T(ci(0, 0, 112), '#B4C4EE', 2.5), T(ci(0, 0, 64), '#B4C4EE', 2),
    ...[...Array(36)].flatMap((_, i) => { const [x, y] = pol(i * 10, 150); return ampoule(x, y, i, 3.6); }),
    ...[...Array(12)].flatMap((_, i) => { const [x, y] = pol(i * 30 + 15, 112); return ampoule(x, y, i + 3, 3); }),
    ...etoileLum(0, 0, 1.5),
  ];
  // une nacelle : origine à son point d'accroche
  S.m_nacelle = [T('M0,0 v8', N, 3), P('M-13,8 h26 l2,8 h-30 Z', '$c', 3), P('M-15,16 h30 v8 q0,8 -8,8 h-14 q-8,0 -8,-8 Z', GV(16, 32, '$c', '$f'), 3), A(rr(-10, 9, 20, 6, 2), '#FFE39A'), A('M-15,7 q15,-8 30,0 Z', '#FFFFFF')];

  // ═════════════ Les sucres d'orge géants, les casse-noisettes ═════════════
  S.m_sucre = [
    A('M0,0 l-44,10 h70 Z', '#35488E', .3), A(el(0, 2, 30, 8), '#FFFFFF'),
    T('M0,0 V-120 a26,26 0 0 1 52,0 v14', N, 26), T('M0,0 V-120 a26,26 0 0 1 52,0 v14', '#FFFFFF', 18),
    T('M-9,-12 l18,-12 M-9,-38 l18,-12 M-9,-64 l18,-12 M-9,-90 l18,-12 M-7,-118 l16,-8 M2,-140 l12,6 M22,-150 l2,13 M42,-140 l-10,8 M43,-116 l18,-4', '#F2473C', 8),
    T('M-5,-4 V-120', '#FFFFFF', 3, .7),
    P('M0,-58 q-26,-18 -32,2 q10,14 32,-2 Z', ROUGE(-70, -50), 3.5), P('M0,-58 q26,-18 32,2 q-10,14 -32,-2 Z', ROUGE(-70, -50), 3.5), P(ci(0, -58, 7), '#FFD24D', 3), T('M-4,-52 l-8,22 M4,-52 l8,22', '#F2473C', 5),
  ];
  S.m_casse_noisette = [
    A('M0,0 l-56,12 h80 Z', '#35488E', .3), P(rr(-30, -10, 60, 12, 4), GV(-10, 2, '#3DBA62', '#1E7A3A'), 4), A('M-32,-9 q16,-10 32,-4 q18,-8 32,4 Z', '#FFFFFF'),
    // les bottes, le pantalon, la veste et ses brandebourgs
    P(rr(-22, -30, 18, 22, 4), '#1E1528', 3.5), P(rr(4, -30, 18, 22, 4), '#1E1528', 3.5), P(rr(-20, -66, 16, 38, 3), GH(-20, -4, '#FFFFFF', '#DCE6FF'), 3.5), P(rr(4, -66, 16, 38, 3), GH(4, 20, '#FFFFFF', '#DCE6FF'), 3.5),
    P('M-28,-62 Q-32,-112 -22,-122 H22 Q32,-112 28,-62 Z', GL(-30, 0, 30, 0, [0, '#9A1F18'], [.55, '#F25F52'], [1, '#C2261F']), 4.5),
    T('M0,-120 V-64', '#FFD24D', 3), ...[-112, -98, -84, -70].flatMap(y => [T(`M-14,${y} h28`, '#FFD24D', 3), A(ci(-14, y, 3), '#FFE9A0'), A(ci(14, y, 3), '#FFE9A0')]),
    P(rr(-30, -66, 60, 9, 3), '#1E1528', 3), P(rr(-7, -68, 14, 13, 2), '#FFD24D', 2.5),
    // les bras, les épaulettes
    P(rr(-44, -120, 16, 50, 6), GV(-120, -70, '#F25F52', '#B5261F'), 4), P(rr(28, -120, 16, 50, 6), GV(-120, -70, '#F25F52', '#B5261F'), 4), P(ci(-36, -66, 8), '#FFE0C4', 3), P(ci(36, -66, 8), '#FFE0C4', 3),
    P(el(-36, -120, 14, 7), '#FFD24D', 3), P(el(36, -120, 14, 7), '#FFD24D', 3),
    // la tête, la moustache et la barbe blanches, les joues rouges
    P(rr(-22, -162, 44, 42, 8), GR(6, -148, 40, [0, '#FFE8D2'], [1, '#F2C4A0']), 4.5), A(ci(-13, -138, 6), '#FF7A8A', .7), A(ci(13, -138, 6), '#FF7A8A', .7),
    ...oeil(-9, -148, 4.5), ...oeil(9, -148, 4.5), T('M-16,-158 h12 M4,-158 h12', N, 3.5),
    P('M-18,-130 q9,-10 18,0 q9,-10 18,0 q-6,8 -18,4 q-12,4 -18,-4 Z', '#FFFFFF', 2.5), P('M-12,-124 h24 l-4,16 h-16 Z', '#FFFFFF', 2.5), T('M-4,-120 v10 M4,-120 v10', '#C9D3EC', 1.5),
    A(rr(-24, -150, 8, 22, 3), '#FFFFFF'), A(rr(16, -150, 8, 22, 3), '#FFFFFF'),
    // le haut chapeau, son galon et son plumet
    P('M-24,-160 V-206 Q0,-214 24,-206 V-160 Z', GL(-24, 0, 24, 0, [0, '#16102C'], [.65, '#4A4274'], [1, '#2A2148']), 4.5), P(rr(-27, -168, 54, 9, 3), '#FFD24D', 3), P(etoile5(8, 4).replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${r1(+a)},${r1(+b - 186)}`), '#FFD24D', 2),
    A('M-25,-206 Q0,-216 25,-206 q-6,-12 -16,-8 q-10,-8 -20,0 q-10,-4 -14,8 Z', '#FFFFFF'), P('M0,-212 q-10,-20 4,-30 q12,12 -4,30 Z', '#F2473C', 3),
    // la hallebarde dorée
    T('M44,-4 V-196', N, 6), T('M44,-4 V-196', '#C98A0E', 3), P('M44,-196 l-10,-14 l10,-20 l10,20 Z', '#FFE9A0', 3),
  ];

  // ═════════════ La boîte aux lettres du Père Noël, les lampadaires ═════════════
  S.m_boite_noel = [
    A('M0,0 l-56,12 h80 Z', '#35488E', .3), LUEUR(0, -70, 90, .45), P(rr(-34, -10, 68, 12, 4), '#8E2F3A', 4), A('M-36,-9 q18,-10 36,-4 q20,-8 36,4 Z', '#FFFFFF'),
    P('M-28,-10 V-98 a28,26 0 0 1 56,0 V-10 Z', GL(-28, 0, 28, 0, [0, '#9A1F18'], [.55, '#F25F52'], [1, '#C2261F']), 5), T('M16,-112 V-14', '#FFFFFF', 3, .3),
    T('M-28,-34 h56 M-28,-96 h56', '#FFD24D', 4), P(rr(-18, -88, 36, 9, 3), '#2A0E0E', 2.5), T('M-18,-84 h36', '#FFD24D', 1.5, .7),
    P(rr(-16, -70, 32, 22, 3), '#FFF8E0', 2.5), T('M-16,-70 l16,12 l16,-12', '#C94C4C', 2), P(etoile5(6, 3).replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, a, b) => `${r1(+a)},${r1(+b - 44)}`), '#FFD24D', 1.5),
    A('M-32,-100 a32,30 0 0 1 64,0 q-10,-10 -20,-4 q-12,-10 -24,0 q-10,-6 -20,4 Z', '#FFFFFF'), ...glacons(-26, 26, -96, 5, 2), ...etoileLum(0, -138, .75),
  ];
  S.m_lampadaire = [
    A('M0,0 l-40,9 h56 Z', '#35488E', .3), A(el(0, 2, 20, 6), '#FFFFFF'), LUEUR(-22, -146, 70, .6), LUEUR(22, -146, 70, .6),
    P(rr(-5, -150, 10, 152, 4), GH(-5, 5, '#27306A', '#5A66A8'), 4), P(rr(-10, -14, 20, 14, 4), '#27306A', 4), T('M-26,-158 Q0,-178 26,-158', N, 7), T('M-26,-158 Q0,-178 26,-158', '#3B4474', 3.5),
    ...[-24, 24].flatMap(x => [T(`M${x},-158 v8`, N, 3), P(`M${x - 10},-150 h20 l-4,26 h-12 Z`, CHAUD(x, -138, 18), 3), P(`M${x - 12},-150 h24 l-6,-9 h-12 Z`, '#27306A', 3), A(`M${x - 13},-151 q13,-14 26,0 Z`, '#FFFFFF'), A(`M${x},-144 q5,8 0,14 q-5,-6 0,-14 Z`, '#FF8A1E')]),
    T(ci(0, -118, 11), '#134C38', 8), T(ci(0, -118, 11), '#3EAB7B', 4), P('M0,-106 l-9,10 h18 Z', '#F2473C', 2.5), A(ci(0, -106, 3.5), '#FFD24D'),
  ];
  // la guirlande autour de la patinoire (repère de la scène : l'étang est en 250, 818)
  const piquets = [[66, 800], [150, 770], [250, 760], [350, 770], [434, 800]];
  S.v_patinoire = [
    ...piquets.flatMap(([x, y], i) => [P(rr(x - 4, y - 46, 8, 48, 3), BOIS(y - 46, y), 3), A(rr(x - 7, y - 52, 14, 8, 4), '#FFFFFF'), ...(i < 4 ? (() => { const [x2, y2] = piquets[i + 1], f = [T(`M${x},${y - 44} Q${(x + x2) / 2},${(y + y2) / 2 - 26} ${x2},${y2 - 44}`, '#161C4A', 2)]; for (let k = 1; k < 4; k++) { const t = k / 4, mx = (x + x2) / 2, my = (y + y2) / 2 - 26; f.push(...ampoule(r1((1 - t) * (1 - t) * x + 2 * t * (1 - t) * mx + t * t * x2), r1((1 - t) * (1 - t) * (y - 44) + 2 * t * (1 - t) * my + t * t * (y2 - 44) + 4), k + i, 3.4)); } return f; })() : [])]),
  ];
  // les petites lumières d'un sapin illuminé (se posent sur un « sapinet », même origine)
  S.sapinet_lumieres = [[-40, -18], [-14, -10], [14, -12], [40, -20], [-30, -54], [0, -46], [30, -56], [-20, -86], [16, -84], [0, -118]].flatMap(([x, y], i) => ampoule(x, y, i, 3.2));
};

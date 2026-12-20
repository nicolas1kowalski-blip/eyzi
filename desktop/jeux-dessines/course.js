// Les dessins du jeu « La course » (Jouer → Je regarde, ça bouge) : des petites voitures de course conduites par
// les peluches, sur trois circuits (la campagne, la plage, la ville le soir).
// genere.js en tire Games/CourseArt.cs (pour l'application) ; le banc d'essai s'en sert pour produire de vraies images.
//
// La voiture de l'enfant n'avance que quand l'enfant la regarde : le décor défile alors derrière elle (plusieurs
// plans, plus ou moins vite). La scène fait 1600 × 900 ; la route va de y = 596 à y = 856.
// Les dessins des voitures utilisent « $carro », « $clair » et « $fonce » : c'est le jeu qui choisit la couleur.
// Les « tuiles » (la barrière, le bord de la route, le lointain) se répètent sans couture : rien ne doit dépasser
// de leur largeur, et les lignes continues n'y sont que des traits du même ton d'un bout à l'autre.
const { N, P, A, T, TT, GL, GR, GV, GH, r1, ci, el, rr, pol, alea } = require('./outils.js');
const communs = require('./communs.js');

const S = {};
communs(S);
require('./peluches.js')(S);

// ═════════════ Les voitures : clé, nom dit par la voix, carrosserie, clair, foncé, pilote, nom du pilote ═════════════
const VOITURES = [
  ['rouge', 'rouge', '#FF4B4B', '#FFA0A0', '#C42633', 'lot_ours', 'Nounours'],
  ['bleue', 'bleue', '#3D8BFF', '#A6CCFF', '#1F57C4', 'lot_lapin', 'Lapinou'],
  ['verte', 'verte', '#26C46A', '#98EEB8', '#118A45', 'lot_canard', 'Coin-Coin'],
  ['jaune', 'jaune', '#FFC21A', '#FFE58F', '#D98A00', 'lot_pingouin', 'Pingou'],
];
const CIRCUITS = [['campagne', 'la campagne'], ['plage', 'la plage'], ['ville', 'la ville, le soir']];

const ombre = (rx, ry = 12, o = .3) => A(el(0, 0, rx, ry), GR(0, 0, rx, [0, '#1B1238', o], [1, '#1B1238', 0]));
const oeil = (x, y, r = 6.5) => [A(ci(x, y, r), N), A(ci(x + r * .3, y - r * .35, r * .32), '#FFFFFF')];
/** Une étoile à cinq branches (le tracé). */
const etoile5 = (cx, cy, R, r) => { let d = ''; for (let i = 0; i < 10; i++) { const [x, y] = pol(-90 + i * 36, i % 2 ? r : R); d += (i ? ' L' : 'M') + r1(cx + x) + ',' + r1(cy + y); } return d + ' Z'; };
/** Fait tourner une liste de points [x, y] de a degrés et en fait un tracé fermé. */
const tourne = (pts, a) => 'M' + pts.map(([x, y]) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return r1(x * c - y * s) + ',' + r1(x * s + y * c); }).join(' L') + ' Z';
/** Une ligne de crête qui se répète tous les 1600 (deux et trois bosses par tuile) : le tracé fermé jusqu'à y = fond. */
const crete = (h, a1, a2, ph, fond = 90) => {
  const y = x => -h - a1 * Math.sin(2 * Math.PI * x / 1600 * 2 + ph) - a2 * Math.sin(2 * Math.PI * x / 1600 * 3 + ph * 2.3);
  let d = `M-2,${fond} L-2,${r1(y(-2))}`;
  for (let x = 0; x <= 1600; x += 20) d += ` L${x},${r1(y(x))}`;
  return { d: d + ` L1602,${r1(y(1602))} L1602,${fond} Z`, y };
};

// ═════════════ La voiture (l'origine : au sol, entre les roues ; elle va vers la droite) ═════════════
const CARRO = 'M-182,-50 C-192,-72 -190,-104 -174,-116 L-118,-124 C-104,-125 -97,-119 -95,-108 L-90,-96 L4,-96 ' +
  'C12,-96 18,-103 24,-111 C70,-124 132,-118 170,-96 C190,-85 198,-68 192,-54 C188,-46 182,-42 172,-42 L-170,-42 C-177,-42 -181,-45 -182,-50 Z';
S.v_ombre = [ombre(200, 15, .38)];
S.v_halo = [A(el(0, -96, 270, 150), GR(0, -96, 270, [0, '#FFFBD8', 1], [.5, '#FFE45C', .75], [.8, '#FFD23D', .3], [1, '#FFD23D', 0]))];
S.v_faisceau = [A('M186,-76 L560,-160 L560,18 Z', GL(186, 0, 560, 0, [0, '#FFF3A0', .6], [1, '#FFF3A0', 0]))];
// le dossier du siège, derrière le pilote
S.v_dos = [P('M-100,-100 L-98,-176 Q-97,-190 -82,-190 L-74,-190 Q-58,-190 -60,-176 L-66,-100 Z', GV(-190, -100, '#57507A', '#2E2846'), 6)];
S.v_corps = [
  // l'aileron et son pied
  P('M-164,-116 L-150,-116 L-144,-158 L-158,-158 Z', '#3A3350', 5),
  P(rr(-206, -174, 88, 20, 10), GV(-174, -154, '$clair', '$carro'), 6),
  // le pot d'échappement
  P(rr(-212, -66, 36, 15, 7), GV(-66, -51, '#F2F4F8', '#9AA3B8'), 5),
  // la carrosserie
  P(CARRO, GL(0, -126, 0, -42, [0, '$clair'], [.42, '$carro'], [1, '$fonce']), 8),
  // la bande de course et le rond du numéro (une étoile)
  A('M-182,-88 L184,-88 C188,-82 190,-77 190,-72 L-188,-72 C-188,-78 -186,-84 -182,-88 Z', '#FFFFFF', .92),
  P(ci(8, -70, 24), '#FFFFFF', 5), P(etoile5(8, -71, 16, 7), '$carro', 3.5),
  // les passages de roue
  A('M-168,-42 A56,56 0 0 1 -56,-42 Z', '#2A1C4E', .9), A('M62,-42 A56,56 0 0 1 174,-42 Z', '#2A1C4E', .9),
  // le phare et le feu arrière
  P(el(187, -73, 6.5, 11), '#FFE680', 4), P(el(-187, -84, 5, 9), '#FF5B5B', 4),
  // les reflets
  T('M-160,-110 Q-132,-120 -106,-118', '#FFFFFF', 7, .6), T('M44,-114 Q112,-114 158,-94', '#FFFFFF', 7, .5),
  // le volant et le pare-brise
  T('M18,-106 L-2,-128', N, 7), P(el(-4, -132, 6, 14), '#3A3350', 4),
  P('M12,-104 L30,-111 L6,-162 L-8,-156 Z', '#D6F3FF', 4, N, .72),
  T('M16,-118 L4,-146', '#FFFFFF', 4, .8),
];
S.v_roue = [
  P(ci(0, 0, 44), GR(-12, -14, 62, [0, '#5A5575'], [1, '#1C1830']), 6),
  T('M-30,-22 A37,37 0 0 1 22,-31', '#FFFFFF', 4, .25),
  P(ci(0, 0, 27), GR(-8, -10, 34, [0, '#FFFFFF'], [1, '#AEB8CE']), 4),
  ...[0, 72, 144, 216, 288].map(a => { const [x, y] = pol(a, 24); return T(`M0,0 L${x},${y}`, '#7D86A0', 6); }),
  P(ci(0, 0, 10), '$carro', 4),
];
// la coupe du vainqueur (l'origine : sous son pied)
S.coupe = [
  ombre(80, 10, .3),
  P(rr(-58, -30, 116, 30, 8), GV(-30, 0, '#8A5A2E', '#5A3518'), 6),
  P('M-16,-30 L-12,-62 L12,-62 L16,-30 Z', GV(-62, -30, '#FFE27A', '#D99A12'), 6),
  P('M-64,-168 C-100,-168 -104,-118 -60,-108', null, 14), T('M-64,-168 C-100,-168 -104,-118 -60,-108', '#F2B92C', 8),
  P('M64,-168 C100,-168 104,-118 60,-108', null, 14), T('M64,-168 C100,-168 104,-118 60,-108', '#F2B92C', 8),
  P('M-72,-176 L72,-176 C72,-104 40,-66 0,-62 C-40,-66 -72,-104 -72,-176 Z', GL(-72, 0, 72, 0, [0, '#FFE98A'], [.45, '#FFC83D'], [1, '#D99A12']), 7),
  P(el(0, -176, 72, 12), GV(-188, -164, '#FFF6C8', '#F2B92C'), 6),
  P(etoile5(0, -120, 28, 12), '#FFFFFF', 4),
  T('M-50,-160 Q-50,-112 -22,-84', '#FFFFFF', 8, .55),
];
// l'étoile à attraper, et sa lueur
S.c_etoile = [
  A(ci(0, 0, 70), GR(0, 0, 70, [0, '#FFF6B0', .75], [1, '#FFF6B0', 0])),
  P(etoile5(0, 2, 40, 18), GR(-10, -12, 50, [0, '#FFFBD0'], [.5, '#FFD63D'], [1, '#F2A51C']), 6),
  T('M-12,-18 L-4,-30', '#FFFFFF', 6, .8),
];
// la petite poussière derrière les roues, et les confettis de l'arrivée
S.poussiere = [P('M-24,8 a14,14 0 0 1 4,-22 a18,18 0 0 1 32,-4 a14,14 0 0 1 12,24 Z', GV(-26, 10, '#FFFFFF', '#E4DCCB'), 3.5, '#B8AE98')];
for (const [k, c] of [['r', '#FF4B6E'], ['b', '#3D8BFF'], ['j', '#FFC21A'], ['v', '#26C46A']])
  S['confetti_' + k] = [P(rr(-9, -5, 18, 10, 3), c, 2.5)];

// ═════════════ La route (l'origine : en haut à gauche de la route, y = 596) ═════════════
S.r_route = [
  A('M-40,0 L1640,0 L1640,262 L-40,262 Z', GV(0, 262, '#6A6E86', '#4C5068')),
  A('M-40,0 L1640,0 L1640,22 L-40,22 Z', '#3E4258', .35),
  // un peu de grain dans le goudron (immobile : il ne se voit pas défiler)
  ...Array.from({ length: 60 }, (_, i) => A(ci(r1(alea(i) * 1600), r1(30 + alea(i + 70) * 220), r1(2 + alea(i + 140) * 3)), '#FFFFFF', .06)),
];
// la barrière de sécurité, au fond de la route (tuile de 240, l'origine au pied, sur le bord de la route)
S.r_barriere = [
  A('M-1,-40 L241,-40 L241,-26 L-1,-26 Z', '#F2F4FA'), A('M-1,-33 L241,-33 L241,-26 L-1,-26 Z', '#C9CFE0'),
  T('M-6,-41 L246,-41', N, 4), T('M-6,-25 L246,-25', N, 4),
  ...[50, 170].map(x => P(rr(x - 8, -52, 16, 54, 5), GH(x - 8, x + 8, '#FFFFFF', '#C9CFE0'), 5)),
  ...[50, 170].map(x => A(rr(x - 6, -44, 12, 10, 2), '#FF4B4B')),
];
// les tuiles du bord de route, devant (largeur 400, l'origine en haut à gauche, y = 856)
const touffe = (x, y, c, e = 1) => T(`M${x - 12 * e},${y} q${4 * e},${-18 * e} ${-2 * e},${-28 * e} M${x},${y} q0,${-22 * e} ${4 * e},${-34 * e} M${x + 12 * e},${y} q${-4 * e},${-16 * e} ${6 * e},${-26 * e}`, c, 6);
const fleur = (x, y, c, cc, e = 1) => [
  ...[0, 72, 144, 216, 288].map(a => { const [dx, dy] = pol(a - 90, 10 * e); return P(ci(r1(x + dx), r1(y + dy), r1(8 * e)), c, 3); }),
  P(ci(x, y, 6 * e), cc, 3),
];
S.c_bord = [
  ...[[30, 40, 1], [120, 30, .8], [210, 44, 1.1], [300, 36, .9], [370, 42, 1]].map(([x, y, e]) => touffe(x, y, '#3E9F45', e)),
  ...fleur(76, 24, '#FFFFFF', '#FFC21A'), ...fleur(254, 20, '#FF9EC0', '#FFFFFF', .9), ...fleur(340, 30, '#FFE066', '#FF8C1A', .8),
];
S.p_bord = [
  // un coquillage, une étoile de mer, des petits cailloux
  P('M60,34 q-16,-2 -18,-18 q14,-22 36,-4 q4,16 -18,22 Z', GV(10, 34, '#FFE2D6', '#FFB39A'), 4), T('M60,34 L56,14 M60,34 L66,14 M60,34 L48,20', '#E8907A', 3),
  P(etoile5(222, 26, 18, 8), '#FF8C5A', 4), A(ci(222, 26, 4), '#FFD6B0'),
  ...[[140, 30, 6], [156, 38, 4], [316, 28, 7], [332, 38, 4], [380, 24, 5]].map(([x, y, r]) => P(el(x, y, r * 1.4, r), '#E9D2A4', 3)),
];
S.v_bord = [
  // le trottoir (des dalles)
  A('M-1,6 L401,6 L401,44 L-1,44 Z', '#9AA6BE'), T('M-6,6 L406,6', '#C9D2E4', 6),
  T('M100,10 L94,44 M200,10 L194,44 M300,10 L294,44 M400,10 L394,44', '#7D89A3', 4),
];

// ═════════════ Le départ et l'arrivée (l'origine : au bord de la route, au fond, y = 596) ═════════════
const poteau = x => [P(rr(x - 13, -312, 26, 314, 9), GH(x - 13, x + 13, '#FFFFFF', '#C9CFE0'), 6), ...[-280, -210, -140, -70].map(y => A(rr(x - 10, y, 20, 26, 3), '#FF4B4B'))];
S.r_portique = [
  ...poteau(-160), ...poteau(160),
  P(rr(-196, -326, 392, 86, 18), GV(-326, -240, '#FF7070', '#D42F3A'), 7),
  T('M-176,-312 L176,-312', '#FFFFFF', 5, .35),
];
const damier = (x0, y0, l, h, n, m) => { const out = []; const cl = l / n, ch = h / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2 === 0) out.push(A(`M${r1(x0 + i * cl)},${r1(y0 + j * ch)} h${r1(cl)} v${r1(ch)} h${r1(-cl)} Z`, '#2A1C4E')); return out; };
S.r_portique_arrivee = [
  ...poteau(-160), ...poteau(160),
  P(rr(-196, -326, 392, 86, 18), '#FFFFFF', 7),
  ...damier(-190, -320, 380, 16, 24, 1), ...damier(-190, -262, 380, 16, 24, 1).map(f => ({ ...f, d: f.d })),
  T('M-190,-320 L190,-320', N, 4), T('M-190,-246 L190,-246', N, 4),
  // les deux drapeaux à damier
  ...[-160, 160].map(x => [T(`M${x},-312 L${x},-380`, N, 8), P(`M${x},-380 C${x + 30},-396 ${x + 50},-364 ${x + 84},-378 L${x + 84},-336 C${x + 50},-322 ${x + 30},-354 ${x},-338 Z`, '#FFFFFF', 5)]).flat(),
  ...[-160, 160].map(x => damier(x + 2, -378, 80, 40, 4, 2)).flat(),
];
// la ligne sur la route (en biais : la route s'éloigne vers le haut)
const ligneBiais = (blanc) => {
  const out = [A('M14,0 L50,0 L26,262 L-10,262 Z', blanc ? '#FFFFFF' : '#FFFFFF', blanc ? .95 : 1)];
  if (!blanc) for (let j = 0; j < 12; j++) for (let i = 0; i < 2; i++) if ((i + j) % 2 === 0) {
    const y0 = j * 262 / 12, y1 = (j + 1) * 262 / 12, x = y => 14 - 24 * y / 262 + i * 18;
    out.push(A(`M${r1(x(y0))},${r1(y0)} L${r1(x(y0) + 18)},${r1(y0)} L${r1(x(y1) + 18)},${r1(y1)} L${r1(x(y1))},${r1(y1)} Z`, '#2A1C4E'));
  }
  return out;
};
S.r_ligne_depart = ligneBiais(true);
S.r_ligne_arrivee = ligneBiais(false);
// le feu tricolore, pendu sous la banderole du départ ; les lampes allumées sont des dessins à part
S.r_feu = [
  T('M0,-240 L0,-222', N, 8),
  P(rr(-36, -224, 72, 170, 20), GV(-224, -54, '#4A4366', '#2A2440'), 7),
  ...[-190, -139, -88].map(y => P(ci(0, y, 20), '#1C1830', 4)),
];
S.r_lampe = [A(ci(0, 0, 48), GR(0, 0, 48, [0, '$c', .55], [1, '$c', 0])), P(ci(0, 0, 20), GR(-7, -7, 26, [0, '#FFFFFF'], [.35, '$c'], [1, '$c']), 4)];

// ═════════════ Sur la route : le tremplin, la flaque ═════════════
// le tremplin (l'origine : au pied de la montée, sur le sol de la voie de devant ; 240 de long, 70 de haut)
S.r_tremplin = [
  ombre(150, 10, .3),
  P('M-6,0 L240,-70 L246,0 Z', GV(-70, 0, '#FFD06B', '#E08A1C'), 7),
  ...[0, 1, 2, 3].map(i => { const x = 40 + i * 50; return A(`M${x},${r1(-70 * x / 240 + 2)} L${x + 22},${r1(-70 * (x + 22) / 240 + 2)} L${x + 22},-2 L${x},-2 Z`, '#FF5B4B', .9); }),
  T('M4,-6 L236,-72', '#FFFFFF', 5, .55),
  P(rr(236, -74, 14, 76, 5), '#C46A12', 5),
];
S.r_flaque = [
  P('M-130,0 C-128,-16 -60,-22 0,-20 C70,-22 132,-14 128,0 C126,14 60,20 0,18 C-60,20 -132,14 -130,0 Z', GV(-22, 20, '#BFE8FF', '#4FA8F0'), 5, '#2F7CC4'),
  T('M-80,-6 Q-40,-14 0,-10', '#FFFFFF', 6, .7), T('M40,6 Q70,2 96,4', '#FFFFFF', 5, .5),
];

// ═════════════ La campagne ═════════════
{
  const loin = crete(110, 44, 26, .4), milieu = crete(56, 30, 18, 2.1), pres = crete(18, 16, 10, 4.0);
  const arbustes = [];
  for (let i = 0; i < 14; i++) { const x = r1(60 + i * 110 + alea(i + 5) * 50); arbustes.push(P(ci(x, r1(milieu.y(x) + 6), r1(12 + alea(i) * 8)), '#4FB050', 4, '#2E7D3A')); }
  S.c_loin = [
    A(loin.d, GV(-170, 0, '#A7D8C2', '#CFEBD8')),
    A(milieu.d, GV(-110, 20, '#8ED67A', '#B8E8A0')), ...arbustes,
    A(pres.d, GV(-50, 40, '#79C95C', '#9AD87A')),
  ];
}
S.c_arbre = [
  ombre(80, 10, .2),
  P('M-16,0 C-12,-40 -12,-80 -10,-124 L10,-124 C12,-80 12,-40 16,0 Z', GH(-16, 16, '#A8743F', '#6E4421'), 6),
  P('M-104,-134 C-132,-176 -100,-236 -48,-232 C-30,-282 46,-292 70,-246 C118,-250 140,-190 114,-152 C126,-112 86,-88 48,-104 C20,-84 -30,-86 -50,-104 C-84,-90 -112,-108 -104,-134 Z',
    GR(-20, -232, 190, [0, '#B4F08A'], [.55, '#5CC15A'], [1, '#2F8C3E']), 7),
  T('M-74,-192 Q-56,-224 -18,-226', '#FFFFFF', 10, .4),
  ...[[-40, -158], [32, -202], [66, -140]].map(([x, y]) => P(ci(x, y, 10), '#FF5B5B', 4)),
];
S.c_sapin = [
  ombre(90, 10, .2),
  P(rr(-12, -52, 24, 54, 6), '#7A4A22', 6),
  P('M0,-290 L72,-176 L40,-176 L100,-94 L60,-94 L120,-32 L-120,-32 L-60,-94 L-100,-94 L-40,-176 L-72,-176 Z', GV(-290, -32, '#78D884', '#1F7A3E'), 7),
  T('M-16,-246 L-44,-200 M-40,-150 L-70,-108', '#FFFFFF', 7, .35),
];
S.c_moulin = [
  ombre(100, 12, .22),
  P('M-72,0 L-46,-236 L46,-236 L72,0 Z', GV(-236, 0, '#FFFAF0', '#E2D4BE'), 7),
  T('M-66,-60 L66,-60 M-60,-120 L60,-120 M-54,-180 L54,-180', '#D8C8AE', 5),
  P('M-62,-230 L0,-296 L62,-230 Z', GV(-296, -230, '#FF8A70', '#D23D3D'), 7),
  P('M-22,0 L-22,-56 Q0,-78 22,-56 L22,0 Z', GV(-78, 0, '#B07A44', '#7A4A22'), 6),
  P(ci(0, -160, 18), '#A6DCFF', 6), T('M0,-178 L0,-142 M-18,-160 L18,-160', N, 4),
];
S.c_pales = [
  ...[0, 90, 180, 270].map(a => [
    T(tourne([[0, 0], [154, 0]], a).replace(' Z', ''), '#7A4A22', 10),
    P(tourne([[40, -6], [156, -6], [156, -50], [40, -42]], a), '#FFFFFF', 5, N, .95),
    T(tourne([[70, -8], [70, -45]], a).replace(' Z', '') + ' ' + tourne([[100, -8], [100, -47]], a).replace(' Z', '').replace('M', 'M') + ' ' + tourne([[130, -8], [130, -49]], a).replace(' Z', ''), '#C9CFE0', 3),
  ]).flat(),
  P(ci(0, 0, 17), GR(-5, -5, 20, [0, '#D9A06A'], [1, '#7A4A22']), 6),
];
S.c_vache = [
  ombre(100, 10, .22),
  ...[-60, -30, 34, 60].map((x, i) => [P(rr(x - 10, -58, 20, 58, 8), i % 2 ? '#F2F2F6' : '#E2E4EE', 5), A(rr(x - 10, -12, 20, 12, 4), '#3A2A20')]).flat(),
  T('M-80,-96 Q-108,-80 -100,-44', N, 6), P(el(-100, -40, 8, 12), '#3A2A20', 3),
  P(el(0, -88, 86, 46), GR(-20, -112, 110, [0, '#FFFFFF'], [1, '#E3E6F0']), 7),
  A('M-62,-120 C-40,-128 -20,-110 -30,-92 C-42,-80 -70,-92 -62,-120 Z', '#2E2640'),
  A('M10,-128 C40,-134 52,-108 34,-96 C16,-90 0,-108 10,-128 Z', '#2E2640'),
  A('M-20,-62 C0,-70 22,-60 14,-48 C2,-44 -24,-50 -20,-62 Z', '#2E2640'),
  P(el(-6, -44, 18, 9), '#FFB3C8', 4),
  // la tête, tournée vers nous
  P('M66,-150 q-16,-16 -28,-8 q10,16 30,18 Z', '#F2F2F6', 4), P('M126,-150 q16,-16 28,-8 q-10,16 -30,18 Z', '#F2F2F6', 4),
  P('M78,-158 q-6,-22 4,-30 M114,-158 q6,-22 -4,-30', null, 8), T('M78,-158 q-6,-22 4,-30 M114,-158 q6,-22 -4,-30', '#FFE9B0', 5),
  P(el(96, -124, 36, 38), GR(86, -140, 50, [0, '#FFFFFF'], [1, '#E3E6F0']), 6),
  A('M70,-150 C80,-160 96,-150 90,-136 C84,-126 66,-136 70,-150 Z', '#2E2640'),
  P(el(96, -96, 30, 19), GV(-114, -78, '#FFC8D8', '#FF9AB4'), 5), A(el(86, -96, 4, 6), '#C45A7A'), A(el(106, -96, 4, 6), '#C45A7A'),
  ...oeil(84, -128, 6), ...oeil(108, -128, 6),
];
S.c_ferme = [
  ombre(130, 12, .22),
  P('M-112,0 L-112,-124 L-70,-176 L70,-176 L112,-124 L112,0 Z', GV(-176, 0, '#FF7060', '#C83A33'), 7),
  T('M-124,-118 L-74,-186 L74,-186 L124,-118', N, 16), T('M-124,-118 L-74,-186 L74,-186 L124,-118', '#FFFFFF', 8),
  P(rr(-44, -100, 88, 100, 6), '#FFFFFF', 6), P(rr(-36, -92, 72, 92, 3), '#B8322C', 5), T('M-36,-92 L36,0 M36,-92 L-36,0', '#FFFFFF', 7),
  P(rr(-22, -158, 44, 36, 5), '#FFFFFF', 6), A(rr(-14, -150, 28, 22, 3), '#5A3518'),
  P(rr(-96, -90, 30, 30, 4), '#FFF6C8', 5), P(rr(66, -90, 30, 30, 4), '#FFF6C8', 5),
];
S.c_foin = [
  ombre(66, 9, .22),
  P(ci(0, -50, 50), GR(-14, -64, 62, [0, '#FFE58A'], [1, '#D9A23A']), 7),
  T('M0,-50 m-30,0 a30,30 0 1 1 30,30 a20,20 0 1 1 -14,-26 a10,10 0 1 1 10,10', '#B98520', 5, .8),
  T('M-38,-82 q8,-10 18,-12 M30,-90 q10,4 16,14', '#FFF2B8', 4, .8),
];
S.c_montgolfiere = [
  T('M-30,40 L-16,96 M30,40 L16,96', N, 4),
  P(rr(-22, 92, 44, 34, 6), GV(92, 126, '#C88A4E', '#8A5A2E'), 5),
  P('M0,-110 C70,-110 96,-50 80,0 C68,30 36,44 26,48 L-26,48 C-36,44 -68,30 -80,0 C-96,-50 -70,-110 0,-110 Z', GL(-90, 0, 90, 0, [0, '#FF6B6B'], [.3, '#FFC21A'], [.55, '#26C46A'], [.8, '#3D8BFF'], [1, '#B15CFF']), 7),
  T('M-46,-96 C-60,-40 -48,20 -26,48 M0,-110 L0,48 M46,-96 C60,-40 48,20 26,48', N, 4, .6),
  T('M-56,-70 Q-44,-96 -16,-102', '#FFFFFF', 8, .5),
];

// ═════════════ La plage ═════════════
{
  // la mer à l'horizon (elle couvre le bas du ciel), des îles au loin, deux voiliers
  // (l'origine : à gauche, sur l'horizon y = 520 ; la mer va de -80 à +12, puis le sable)
  const ile = (x, l, h) => P(`M${x - l},-78 C${x - l * .6},${-78 - h} ${x + l * .5},${r1(-78 - h * 1.1)} ${x + l},-78 Z`, GV(-78 - h, -78, '#8FCFA6', '#5FAF86'), 4, '#3E8A66');
  const voilier = (x, y, e) => [
    P(`M${r1(x - 22 * e)},${y} L${r1(x + 24 * e)},${y} L${r1(x + 16 * e)},${r1(y + 10 * e)} L${r1(x - 16 * e)},${r1(y + 10 * e)} Z`, '#FFFFFF', 3),
    P(`M${r1(x + 2 * e)},${r1(y - 4 * e)} L${r1(x + 2 * e)},${r1(y - 50 * e)} L${r1(x + 26 * e)},${r1(y - 4 * e)} Z`, '#FFFFFF', 3),
    P(`M${r1(x - 2 * e)},${r1(y - 4 * e)} L${r1(x - 2 * e)},${r1(y - 40 * e)} L${r1(x - 20 * e)},${r1(y - 4 * e)} Z`, '#FF6B6B', 3),
  ];
  S.p_loin = [
    A('M-1,-80 L1601,-80 L1601,14 L-1,14 Z', GV(-80, 14, '#3FA9E8', '#86D8F6')),
    ile(260, 110, 40), ile(420, 60, 22), ile(1180, 140, 52),
    ...Array.from({ length: 16 }, (_, i) => { const x = r1(40 + i * 98 + alea(i + 30) * 40), y = r1(-62 + alea(i + 9) * 66); return T(`M${x},${y} l${r1(24 + alea(i) * 30)},0`, '#FFFFFF', 4, .55); }),
    ...voilier(660, -40, 1), ...voilier(1450, -24, .8),
    A('M-1,8 L1601,8 L1601,90 L-1,90 Z', GV(8, 90, '#FBE8B4', '#F4D58C')),
    T('M-6,10 L1606,10', '#FFFFFF', 6, .85),
  ];
}
S.p_palmier = [
  ombre(90, 10, .2),
  P('M-14,0 C-10,-90 6,-190 34,-262 L52,-256 C26,-186 12,-92 14,0 Z', GH(-14, 52, '#D9A06A', '#9A6534'), 6),
  ...[-40, -90, -140, -190, -232].map((y, i) => T(`M${r1(-12 + i * 7)},${y} q14,-4 26,2`, '#8A5A2E', 4, .7)),
  ...[[-150, -30], [-110, 10], [-60, 40], [20, 30], [80, 0], [130, -40]].map(([a, b]) => { const tx = 44 + 140 * Math.cos(a * Math.PI / 180), ty = -262 + 80 * Math.sin(a * Math.PI / 180) - 10;
    return P(`M44,-262 Q${r1((44 + tx) / 2 + b)},${r1((-262 + ty) / 2 - 60)} ${r1(tx)},${r1(ty + 40)} Q${r1((44 + tx) / 2 - b * .3)},${r1((-262 + ty) / 2 - 10)} 44,-252 Z`, GL(44, -262, r1(tx), r1(ty), [0, '#8CE07A'], [1, '#2E9E4A']), 5); }),
  P(ci(34, -246, 13), '#8A5A2E', 4), P(ci(56, -244, 12), '#7A4A22', 4), P(ci(46, -232, 12), '#8A5A2E', 4),
];
S.p_parasol = [
  ombre(110, 10, .2),
  P('M-90,-4 L60,-4 L80,12 L-70,12 Z', '#3D8BFF', 4), T('M-60,2 L66,2', '#FFFFFF', 4, .8),
  T('M10,0 L-6,-190', N, 9), T('M10,0 L-6,-190', '#F2F4FA', 5),
  P('M-130,-150 C-120,-220 100,-240 118,-180 C80,-170 50,-180 26,-168 C0,-180 -30,-176 -52,-162 C-80,-176 -108,-166 -130,-150 Z', '#FF5B5B', 7),
  A('M-52,-162 C-30,-176 0,-180 26,-168 C20,-210 -30,-218 -52,-162 Z', '#FFFFFF', .95),
  A('M118,-180 C110,-210 80,-226 60,-226 C76,-208 82,-186 80,-172 Z', '#FFFFFF', .95),
  P(ci(-6, -228, 8), '#FFC21A', 4),
];
S.p_chateau = [
  ombre(110, 10, .2),
  P('M-100,0 L-100,-80 L100,-80 L100,0 Z', GV(-80, 0, '#FFE3A0', '#E6B85C'), 6),
  P('M-110,-80 L-110,-150 L-90,-150 L-90,-136 L-74,-136 L-74,-150 L-54,-150 L-54,-80 Z', GV(-150, -80, '#FFE8AE', '#E6B85C'), 6),
  P('M54,-80 L54,-150 L74,-150 L74,-136 L90,-136 L90,-150 L110,-150 L110,-80 Z', GV(-150, -80, '#FFE8AE', '#E6B85C'), 6),
  P('M-34,-80 L-34,-178 L-16,-178 L-16,-160 L0,-160 L0,-178 L16,-178 L16,-160 L34,-160 L34,-80 Z', GV(-178, -80, '#FFEDBA', '#E6B85C'), 6),
  P('M-18,0 L-18,-36 Q0,-56 18,-36 L18,0 Z', '#B98A4A', 5),
  T('M0,-178 L0,-228', N, 5), P('M0,-228 L34,-216 L0,-204 Z', '#FF5B5B', 4),
  ...[[-80, -40], [70, -50], [-60, -110], [80, -112]].map(([x, y]) => A(ci(x, y, 4), '#C99A4E', .8)),
];
S.p_phare = [
  ombre(80, 10, .2),
  P('M-48,0 L-32,-270 L32,-270 L48,0 Z', '#FFFFFF', 7),
  A('M-45.6,-40 L-43,-90 L43,-90 L45.6,-40 Z', '#FF4B4B'), A('M-40.4,-140 L-37.6,-190 L37.6,-190 L40.4,-140 Z', '#FF4B4B'), A('M-35,-236 L-33.6,-262 L33.6,-262 L35,-236 Z', '#FF4B4B'),
  P('M-48,0 L-32,-270 L32,-270 L48,0 Z', null, 7),
  P(rr(-46, -282, 92, 14, 5), '#3A3350', 5),
  P(rr(-26, -330, 52, 50, 8), '#FFF3A0', 6), T('M-8,-330 L-8,-282 M8,-330 L8,-282', N, 4),
  P('M-34,-330 L0,-362 L34,-330 Z', '#FF4B4B', 6),
  P('M-14,0 L-14,-34 Q0,-48 14,-34 L14,0 Z', '#3D8BFF', 5),
];

// ═════════════ La ville, le soir ═════════════
{
  const out = [], fen = [];
  let x = -1, i = 0;
  while (x < 1600) {
    const l = Math.min(1601 - x, r1(70 + alea(i + 3) * 90)), h = r1(70 + alea(i + 11) * 150);
    out.push(A(`M${r1(x)},40 L${r1(x)},${-h} L${r1(x + l)},${-h} L${r1(x + l)},40 Z`, i % 2 ? '#4B4A8E' : '#5A579C'));
    for (let fy = -h + 18; fy < -10; fy += 30) for (let fx = x + 14; fx < x + l - 18; fx += 26)
      if (alea(fx * 7 + fy) > .45) fen.push(A(rr(r1(fx), r1(fy), 12, 16, 2), '#FFE48A', r1(.55 + alea(fx + fy * 3) * .4)));
    x += l; i++;
  }
  S.v_loin = [...out, ...fen];
}
const immeuble = (l, h, c1, c2, toit) => {
  const out = [ombre(l * .6, 10, .25), P(rr(-l / 2, -h, l, h + 2, 6), GH(-l / 2, l / 2, c1, c2), 7)];
  if (toit) out.push(P(rr(-l / 2 - 8, -h - 14, l + 16, 18, 6), '#3A3350', 6));
  let k = 0;
  for (let y = -h + 26; y < -70; y += 46) for (let x = -l / 2 + 22; x < l / 2 - 40; x += 44) {
    const allume = alea(k++ * 3.1 + l) > .3;
    out.push(P(rr(x, y, 26, 30, 4), allume ? '#FFE48A' : '#3E3A6A', 4));
    if (allume) out.push(T(`M${x + 6},${y + 8} l8,-2`, '#FFFFFF', 3, .7));
  }
  out.push(P(rr(-20, -64, 40, 64, 5), '#3E3A6A', 5), A(rr(-14, -56, 28, 22, 3), '#FFD66B', .9));
  return out;
};
S.v_immeuble_a = immeuble(170, 300, '#FF8A70', '#D85A4A', true);
S.v_immeuble_b = immeuble(140, 230, '#7AA8FF', '#4A78D8', false);
S.v_immeuble_c = immeuble(190, 260, '#FFC95C', '#E09A2A', true);
S.v_lampadaire = [
  A(ci(0, -238, 110), GR(0, -238, 110, [0, '#FFF2A0', .65], [1, '#FFF2A0', 0])),
  ombre(40, 8, .25),
  T('M0,0 L0,-230 Q0,-250 22,-250', N, 14), T('M0,0 L0,-230 Q0,-250 22,-250', '#5A5A7A', 8),
  P('M10,-254 L44,-254 L38,-232 L16,-232 Z', '#3A3350', 5), P(el(27, -228, 13, 7), '#FFF6C8', 4),
];
S.v_arbre = [
  ombre(80, 10, .22),
  P('M-16,0 C-12,-40 -12,-80 -10,-124 L10,-124 C12,-80 12,-40 16,0 Z', GH(-16, 16, '#7A5236', '#4A3020'), 6),
  P('M-104,-134 C-132,-176 -100,-236 -48,-232 C-30,-282 46,-292 70,-246 C118,-250 140,-190 114,-152 C126,-112 86,-88 48,-104 C20,-84 -30,-86 -50,-104 C-84,-90 -112,-108 -104,-134 Z',
    GR(-20, -232, 190, [0, '#6FBF86'], [.55, '#3E8A62'], [1, '#24584A']), 7),
  T('M-74,-192 Q-56,-224 -18,-226', '#FFE9B0', 10, .3),
];
S.v_lune = [A(ci(0, 0, 120), GR(0, 0, 120, [0, '#FFF6D0', .5], [1, '#FFF6D0', 0])), P('M14,-52 C-30,-46 -50,0 -26,34 C-6,60 36,58 54,34 C20,36 -8,10 -2,-20 C2,-38 10,-48 14,-52 Z', GV(-52, 56, '#FFFBE0', '#FFE48A'), 6)];

const SCENES = {};
const CIELS = {
  campagne: ['#78C8FF', '#DDF3FF', '#86CF63', 1],
  plage: ['#55BEFF', '#E9F8FF', '#F4D58C', 1],
  ville: ['#2B2F72', '#F6A57E', '#7D8AA6', 0],
};
const LISTES = { voitures: VOITURES, circuits: CIRCUITS };

module.exports = { S, SCENES, CIELS, LISTES };

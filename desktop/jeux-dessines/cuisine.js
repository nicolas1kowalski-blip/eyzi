// Les dessins du jeu « La cuisine » (Jouer → Je regarde, ça bouge) : Nounours, avec sa toque, cuisine avec l'enfant.
// genere.js en tire Games/CuisineArt.cs (pour l'application) ; le banc d'essai s'en sert pour produire de vraies images.
//
// Trois recettes : les crêpes, le gâteau au chocolat, la pizza. Chaque geste se fait au regard : l'ingrédient arrive
// sur le plan de travail, l'enfant le regarde, il se verse dans le saladier ; on mélange en regardant le saladier, on
// fait cuire en regardant la poêle ou le four. La scène fait 1600 × 900 ; le plan de travail est à y = 650.
// Les dessins qui changent de couleur utilisent « $c » (et « $c2 ») : c'est le jeu qui choisit.
const { N, P, A, T, TT, GL, GR, GV, GH, r1, ci, el, rr, pol, alea } = require('./outils.js');
const communs = require('./communs.js');

const S = {};
communs(S);
require('./peluches.js')(S);

const ombre = (rx, ry = 10, o = .28) => A(el(0, 0, rx, ry), GR(0, 0, rx, [0, '#1B1238', o], [1, '#1B1238', 0]));
const etoile5 = (cx, cy, R, r) => { let d = ''; for (let i = 0; i < 10; i++) { const [x, y] = pol(-90 + i * 36, i % 2 ? r : R); d += (i ? ' L' : 'M') + r1(cx + x) + ',' + r1(cy + y); } return d + ' Z'; };
const reflet = (d, o = .55, w = 8) => T(d, '#FFFFFF', w, o);

// ═════════════ La cuisine (le décor, l'origine en haut à gauche) ═════════════
{
  const f = [];
  // le mur, et la crédence en carreaux
  f.push(A('M-10,-10 L1610,-10 L1610,660 L-10,660 Z', GV(0, 660, '#FFF6E8', '#FFE6CC')));
  f.push(A('M-10,470 L1610,470 L1610,660 L-10,660 Z', '#D4F2EA'));
  for (let y = 470; y < 650; y += 45) f.push(T(`M-10,${y} L1610,${y}`, '#FFFFFF', 4, .9));
  for (let j = 0, y = 470; y < 650; y += 45, j++) for (let x = (j % 2) * 40 - 40; x < 1640; x += 80) f.push(T(`M${x},${y} L${x},${y + 45}`, '#FFFFFF', 4, .9));
  f.push(T('M-10,470 L1610,470', '#B8E2D8', 6));
  // la fenêtre, ses rideaux, une plante
  f.push(P(rr(96, 66, 330, 270, 18), '#FFFFFF', 8));
  f.push(A(rr(116, 86, 290, 230, 8), GV(86, 316, '#8FD3FF', '#DDF4FF')));
  f.push(A('M116,280 C180,250 240,268 300,252 C340,244 380,254 406,262 L406,316 L116,316 Z', '#9FDC8A'));
  f.push(A('M150,150 a24,24 0 0 1 40,-20 a28,28 0 0 1 50,4 a20,20 0 0 1 16,32 L152,168 a14,14 0 0 1 -2,-18 Z', '#FFFFFF', .95));
  f.push(T('M261,86 L261,316 M116,201 L406,201', '#FFFFFF', 10));
  f.push(P(rr(96, 66, 330, 270, 18), null, 8));
  for (const s of [-1, 1]) {
    const x = s < 0 ? 70 : 452;
    f.push(P(`M${x - 40 * s},44 L${x + 46 * s},44 C${x + 40 * s},140 ${x + 18 * s},250 ${x + 34 * s},360 L${x - 34 * s},360 C${x - 46 * s},250 ${x - 40 * s},140 ${x - 40 * s},44 Z`, GH(x - 40, x + 46, '#FF9DB8', '#F0628E'), 7));
    f.push(T(`M${x - 10 * s},60 C${x - 2 * s},150 ${x - 16 * s},250 ${x - 8 * s},350`, '#FFFFFF', 6, .35));
  }
  f.push(T('M20,46 L500,46', N, 12), T('M20,46 L500,46', '#C98A4E', 6));
  f.push(P(rr(96, 330, 330, 22, 8), '#FFFFFF', 7));
  // une plante sur le rebord
  f.push(P('M312,330 L304,290 L352,290 L344,330 Z', '#FF8A5C', 6));
  for (const [a, l] of [[-120, 52], [-90, 64], [-60, 50], [-150, 38], [-30, 40]]) { const [x, y] = pol(a, l); f.push(P(`M328,290 Q${r1(328 + x * .3 - 12)},${r1(290 + y * .6)} ${r1(328 + x)},${r1(290 + y)} Q${r1(328 + x * .6 + 10)},${r1(290 + y * .4)} 328,290 Z`, GL(328, 290, r1(328 + x), r1(290 + y), [0, '#3E9F45'], [1, '#8EE08A']), 4)); }
  // l'étagère et ses bocaux (entre la barre aux ustensiles et la hotte)
  f.push(P(rr(950, 214, 176, 22, 8), GV(214, 236, '#E8B57E', '#B97E44'), 6));
  f.push(P('M976,236 L986,268 L1000,236 Z', '#B97E44', 5), P('M1078,236 L1088,268 L1102,236 Z', '#B97E44', 5));
  const bocal = (x, h, c, cc) => [P(rr(x - 34, 214 - h, 68, h, 14), GH(x - 34, x + 34, '#FFFFFF', '#E3ECF5'), 6, N, .95), A(rr(x - 28, 214 - h * .62, 56, h * .62 - 6, 10), c, .9), P(rr(x - 38, 214 - h - 16, 76, 20, 6), cc, 6), reflet(`M${x - 20},${214 - h + 16} L${x - 20},${214 - 20}`, .6, 6)];
  f.push(...bocal(996, 110, '#FFD978', '#FF6B6B'), ...bocal(1080, 86, '#FF9DB8', '#3D8BFF'));
  // la barre aux ustensiles
  f.push(T('M550,120 L910,120', N, 12), T('M550,120 L910,120', '#C9CFE0', 6));
  f.push(...TT('M620,120 L620,240', '#E8B57E', 8), P(el(620, 262, 26, 30), '#E8B57E', 6));                    // la cuillère en bois
  f.push(...TT('M720,120 L720,236', '#C9CFE0', 7), P('M692,236 L748,236 L742,290 L698,290 Z', '#C9CFE0', 6)); // la spatule
  f.push(...TT('M820,120 L820,226', '#C9CFE0', 7), P('M820,226 C780,240 780,300 820,300 C860,300 860,240 820,226 Z', '#E3ECF5', 6)); // la louche
  f.push(...TT('M890,120 L890,196', '#FF8A5C', 8), P('M890,196 C860,220 866,300 890,306 C914,300 920,220 890,196 Z', null, 5), T('M890,200 C872,230 876,290 890,302 M890,200 C908,230 904,290 890,302', '#C9CFE0', 4));
  // la hotte au-dessus des feux
  f.push(P('M1190,-10 L1470,-10 L1470,180 L1520,250 L1140,250 L1190,180 Z', GH(1140, 1520, '#F2F4FA', '#B9C2D6'), 8));
  f.push(P(rr(1140, 240, 380, 22, 6), '#9AA3B8', 6), A(rr(1200, 254, 260, 6, 3), '#FFF6C8', .9));
  f.push(reflet('M1220,10 L1220,170', .6, 10));
  // le plan de travail, les placards
  f.push(P('M-10,632 L1610,632 L1610,662 L-10,662 Z', GV(632, 662, '#FFFFFF', '#EDE3D6'), 6));
  f.push(P('M-10,662 L1610,662 L1610,694 L-10,694 Z', GV(662, 694, '#F0BE84', '#C98A4E'), 6));
  f.push(A('M-10,694 L1610,694 L1610,910 L-10,910 Z', GV(694, 910, '#86D0DA', '#5BAFC0')));
  for (const [x0, x1] of [[10, 360], [380, 730], [750, 1100]]) {
    f.push(P(rr(x0 + 8, 710, x1 - x0 - 16, 200, 14), GV(710, 910, '#9EDCE4', '#6CBECD'), 6));
    f.push(P(rr((x0 + x1) / 2 - 40, 740, 80, 14, 7), '#FFFFFF', 5));
  }
  f.push(P(rr(1515, 710, 100, 200, 14), GV(710, 910, '#9EDCE4', '#6CBECD'), 6));
  // la plaque de cuisson et le four (la porte est un dessin à part)
  f.push(P('M1146,626 L1514,626 L1514,644 L1146,644 Z', GV(626, 644, '#4A4560', '#24203A'), 6));
  f.push(T('M1230,635 L1430,635', '#6A6488', 5, .8));
  f.push(P(rr(1140, 700, 372, 200, 12), GV(700, 900, '#E8ECF5', '#AEB8CE'), 7));
  for (const x of [1190, 1240, 1290]) f.push(P(ci(x, 718, 11), '#4A4560', 4));
  f.push(P(rr(1350, 710, 120, 18, 6), '#24203A', 4), A(rr(1360, 714, 40, 10, 3), '#7CF0A6', .9));
  S.k_cuisine = f;
}
// l'intérieur du four (derrière la porte), sa lueur quand il chauffe
S.four_dedans = [P(rr(-150, -150, 300, 150, 10), GV(-150, 0, '#3A3350', '#1C1830'), 6), T('M-140,-60 L140,-60', '#7D86A0', 5), T('M-140,-110 L140,-110', '#7D86A0', 4, .6)];
S.four_lueur = [A(rr(-146, -146, 292, 142, 10), GR(0, -60, 200, [0, '#FFB347', .8], [1, '#FF6B2E', .25]))];
// la porte du four (l'origine : sa charnière, en bas au milieu ; on l'ouvre en l'écrasant vers le bas)
S.four_porte = [
  P(rr(-156, -156, 312, 156, 12), GV(-156, 0, '#F2F4FA', '#C9CFE0'), 7),
  P(rr(-120, -116, 240, 96, 10), GV(-116, -20, '#4A4560', '#2A2440'), 6, N, .92),
  reflet('M-96,-104 L-60,-32', .35, 10),
  ...TT('M-100,-136 L100,-136', '#9AA3B8', 9),
];
S.four_fenetre_lueur = [A(rr(-116, -112, 232, 88, 9), GR(0, -60, 150, [0, '#FFC36B', .85], [1, '#FF7A2E', .35]))];
// les feux sous la poêle
S.feu = [A(el(0, 0, 120, 16), GR(0, 0, 120, [0, '#FF6B2E', .7], [1, '#FF6B2E', 0])), T('M-80,0 Q0,10 80,0', '#FF8A3C', 6, .8)];

// ═════════════ Nounours le cuisinier : la toque ═════════════
S.toque = [
  P('M-46,-4 C-80,-10 -84,-70 -50,-74 C-48,-110 2,-124 18,-94 C40,-124 92,-100 76,-64 C100,-50 90,-6 50,-4 Z', GR(-10, -80, 110, [0, '#FFFFFF'], [1, '#E3E8F2']), 6),
  P(rr(-50, -14, 100, 26, 10), GV(-14, 12, '#FFFFFF', '#E3E8F2'), 6),
  reflet('M-50,-60 Q-40,-90 -10,-96', .9, 7),
];
S.tablier = [P('M-34,-104 L34,-104 L44,-20 Q0,-6 -44,-20 Z', GV(-104, -10, '#FFFFFF', '#E3E8F2'), 5), P(rr(-14, -72, 28, 20, 6), '#FF9DB8', 4)];

// ═════════════ Le saladier (le dos, le devant ; l'origine : au fond, posé sur le plan) ═════════════
S.bol_ombre = [ombre(170, 14, .3)];
S.bol_dos = [P(el(0, -150, 162, 30), GV(-180, -120, '#C9E9F5', '#8FC8DE'), 6)];
S.bol_devant = [
  P('M-162,-150 C-160,-80 -120,-8 -70,0 L70,0 C120,-8 160,-80 162,-150 C150,-134 90,-120 0,-120 C-90,-120 -150,-134 -162,-150 Z',
    GL(-162, 0, 162, 0, [0, '#9CDCF0'], [.45, '#5FB8DC'], [1, '#3E92B8']), 7),
  ...[-110, -55, 0, 55, 110].map((x, i) => A(ci(x, r1(-70 + Math.abs(x) * .25), 9), '#FFFFFF', .85)),
  T('M-162,-150 C-150,-134 -90,-120 0,-120 C90,-120 150,-134 162,-150', '#FFFFFF', 5, .6),
  reflet('M-136,-118 C-128,-80 -108,-44 -84,-24', .5, 9),
];
// ce qu'il y a dedans (l'origine : le milieu de la surface ; le jeu les pose à 142 au-dessus du fond du saladier)
S.cont_tas = [P('M-120,0 C-90,-26 -50,-62 -4,-64 C44,-64 92,-28 122,0 C80,14 -80,14 -120,0 Z', GR(-20, -58, 140, [0, '#FFFFFF'], [1, '$c']), 5, N, .95), T('M-70,-22 Q-40,-40 -10,-46', '#FFFFFF', 6, .8)];
S.cont_liquide = [P(el(0, 0, 146, 22), GR(-30, -10, 160, [0, '#FFFFFF'], [.5, '$c'], [1, '$c2']), 5), reflet('M-90,-6 Q-40,-14 10,-12', .7, 6)];
S.cont_pate = [P(el(0, 0, 148, 23), GR(-30, -10, 160, [0, '#FFFFFF'], [.45, '$c'], [1, '$c2']), 5), T('M-60,0 C-30,8 30,8 60,0 M-30,-6 C-10,-2 10,-2 30,-6', '$c2', 4, .7), reflet('M-100,-6 Q-60,-14 -20,-13', .7, 6)];
S.jaune = [P(el(0, 0, 34, 12), '#FFFFFF', 4, N, .95), P(ci(4, -3, 13), GR(0, -8, 16, [0, '#FFF2A0'], [1, '#FFB21C']), 4), A(ci(0, -8, 4), '#FFFFFF', .8)];
S.jaune_seul = [P(ci(0, 0, 14), GR(-4, -5, 17, [0, '#FFF2A0'], [1, '#FFB21C']), 4), A(ci(-4, -5, 4), '#FFFFFF', .8), A('M-10,10 q10,8 20,0 q-10,14 -20,0 Z', '#FFFFFF', .9)];
S.carre_choco = [P(rr(-15, -11, 30, 22, 5), GV(-11, 11, '#8A5A3A', '#5A3518'), 4), T('M-10,-6 L10,-6', '#A87A54', 3, .8)];
S.grain_sucre = [P(ci(0, 0, 6), '#FFFFFF', 2, '#C9D2E4')];
S.grain_fromage = [P('M-8,-3 L6,-5 L8,3 L-6,5 Z', '#FFE47A', 2, '#E8B840')];
const goutte = (c1, c2, s) => [P('M0,-14 q-11,15 0,22 q11,-7 0,-22 Z', GV(-14, 8, c1, c2), 3, s)];
S.goutte_lait = goutte('#FFFFFF', '#E3ECF5', '#9AA3B8');
S.goutte_pate = goutte('#FFF6D8', '#F2D478', '#C9A040');
S.goutte_choco = goutte('#A87A54', '#5A3518', '#3A2010');
S.goutte_sauce = goutte('#FF8A6A', '#D8302A', '#A01E18');

// le fouet (l'origine : le bout des fils)
S.fouet = [
  T('M0,-40 L-6,-250', N, 22), T('M0,-40 L-6,-250', '#FF8A5C', 14), reflet('M-4,-80 L-8,-230', .5, 4),
  P('M0,-40 C-50,-50 -40,-10 0,0 C40,-10 50,-50 0,-40', null, 5),
  T('M0,-40 C-36,-30 -30,-4 0,0 C30,-4 36,-30 0,-40 M0,-40 C-18,-30 -14,-4 0,0 C14,-4 18,-30 0,-40 M0,-40 C-52,-44 -46,-8 0,0 C46,-8 52,-44 0,-40', '#C9CFE0', 4),
];

// ═════════════ Les ingrédients (l'origine : en bas au milieu, posés sur le plan) ═════════════
const sac = (c1, c2, icone) => [
  ombre(80, 10, .3),
  P('M-66,0 L-70,-190 L-50,-210 L50,-210 L70,-190 L66,0 Z', GV(-210, 0, c1, c2), 7),
  T('M-62,-176 L62,-176', '#FFFFFF', 5, .5), T('M-50,-210 L-40,-196 L-30,-210 L-20,-196 L-10,-210 L0,-196 L10,-210 L20,-196 L30,-210 L40,-196 L50,-210', N, 4),
  P(rr(-46, -150, 92, 92, 20), '#FFFFFF', 5), ...icone,
  reflet('M-54,-160 L-52,-20', .4, 8),
];
const ble = [T('M0,-70 L0,-136', '#D9A23A', 5), ...[-124, -110, -96, -82].map(y => [P(`M0,${y} q-18,-6 -20,-20 q16,2 20,20 Z`, '#F2C14E', 3), P(`M0,${y} q18,-6 20,-20 q-16,2 -20,20 Z`, '#F2C14E', 3)]).flat(), P(el(0, -140, 6, 12), '#F2C14E', 3)];
const morceaux = [P('M-30,-120 l22,-12 l22,12 l-22,12 Z', '#FFFFFF', 4), P('M-30,-120 l22,12 v26 l-22,-12 Z', '#E3E8F2', 4), P('M14,-120 l22,12 v26 l-22,-12 Z', '#FFFFFF', 4), P('M-8,-108 l22,-12 l22,12 l-22,12 Z', '#FFFFFF', 4), P('M-8,-108 l22,12 v26 l-22,-12 Z', '#E3E8F2', 4), P('M36,-108 v26 l-22,12 v-26 Z', '#C9D2E4', 4)];
S.farine = sac('#FFF6E0', '#EAD9B4', ble);
S.sucre = sac('#A6CCFF', '#5E9BEA', morceaux);
S.lait = [
  ombre(60, 9, .3),
  P('M-46,0 L-46,-150 C-46,-176 -26,-190 -22,-206 L22,-206 C26,-190 46,-176 46,-150 L46,0 Z', GH(-46, 46, '#FFFFFF', '#E3E8F2'), 7),
  P(rr(-24, -236, 48, 32, 8), '#3D8BFF', 6),
  P(rr(-46, -128, 92, 76, 6), '#FFFFFF', 0), A('M-46,-128 L46,-128 L46,-52 L-46,-52 Z', '#FFFFFF'),
  A('M-40,-120 C-20,-128 -10,-110 -24,-100 C-36,-92 -46,-104 -40,-120 Z', '#2E2640'), A('M12,-96 C28,-104 40,-86 30,-74 C18,-66 4,-80 12,-96 Z', '#2E2640'), A('M-10,-70 C2,-74 10,-64 2,-58 C-6,-54 -14,-62 -10,-70 Z', '#2E2640'),
  P('M-46,-150 L-46,0 L46,0 L46,-150', null, 7),
  reflet('M-32,-160 L-32,-20', .6, 8),
];
S.boite_oeufs = [ombre(120, 10, .3), P('M-116,-48 L116,-48 L104,0 L-104,0 Z', GV(-48, 0, '#D9C2A0', '#B39470'), 6), T('M-40,-44 L-36,-4 M40,-44 L36,-4', '#9A7A54', 4, .7)];
S.oeuf = [P('M0,-58 C30,-58 42,-18 40,0 C38,24 20,34 0,34 C-20,34 -38,24 -40,0 C-42,-18 -30,-58 0,-58 Z', GR(-12, -30, 70, [0, '#FFFFFF'], [1, '#F2DEC4']), 6), reflet('M-22,-28 Q-18,-42 -6,-48', .9, 6)];
S.coquille_g = [P('M0,-58 C-30,-58 -42,-18 -40,0 C-38,24 -20,34 0,34 L-6,20 L4,8 L-8,-4 L2,-18 L-6,-30 L4,-44 Z', GR(-12, -30, 70, [0, '#FFFFFF'], [1, '#F2DEC4']), 6)];
S.coquille_d = [P('M0,-58 C30,-58 42,-18 40,0 C38,24 20,34 0,34 L-6,20 L4,8 L-8,-4 L2,-18 L-6,-30 L4,-44 Z', GR(12, -30, 70, [0, '#FFFFFF'], [1, '#F2DEC4']), 6)];
S.chocolat = [
  ombre(90, 9, .3),
  P(rr(-90, -50, 180, 50, 8), GV(-50, 0, '#8A5A3A', '#5A3518'), 6),
  ...[-60, -20, 20, 60].map(x => T(`M${x},-46 L${x},-4`, '#4A2A14', 4, .6)), T('M-86,-25 L86,-25', '#4A2A14', 4, .6),
  P('M-90,-50 L-20,-50 L-10,-24 L-20,0 L-90,0 Z', GV(-50, 0, '#FF5B5B', '#C42633'), 6), T('M-80,-30 L-30,-30', '#FFFFFF', 5, .8),
  reflet('M10,-42 L80,-42', .4, 5),
];
// la poêle (l'origine : posée sur le feu, au milieu)
S.poele = [
  ombre(150, 10, .3),
  T('M120,-34 L250,-60', N, 28), T('M120,-34 L250,-60', '#3A3350', 20), T('M176,-46 L246,-60', '#FF8A5C', 14),
  P('M-140,-38 C-136,-10 -100,0 0,0 C100,0 136,-10 140,-38 Z', GV(-38, 0, '#5A5575', '#2A2440'), 7),
  P(el(0, -38, 140, 26), GV(-64, -12, '#3A3350', '#1C1830'), 6),
  reflet('M-110,-36 Q-80,-54 -30,-58', .25, 7),
];
S.crepe = [P('M-112,0 C-114,-14 -70,-22 0,-22 C70,-22 116,-14 112,0 C114,12 70,20 0,20 C-70,20 -116,12 -112,0 Z', GR(-20, -8, 130, [0, '$c'], [.7, '$c'], [1, '$c2']), 5),
  ...[[-60, -6, 10], [10, 4, 14], [60, -8, 9], [-20, 8, 7], [40, 10, 6]].map(([x, y, r]) => A(el(x, y, r, r * .45), '$c2', .55))];
S.louche = [T('M20,-10 L170,-150', N, 20), T('M20,-10 L170,-150', '#C9CFE0', 12), P('M-40,-24 C-40,16 40,16 40,-24 Z', GV(-24, 10, '#E3ECF5', '#9AA3B8'), 6), A(el(0, -24, 38, 8), '#FFF0B8')];
S.assiette = [ombre(190, 12, .3), P(el(0, 0, 186, 42), GV(-42, 42, '#FFFFFF', '#DCE3EE'), 7), P(el(0, -4, 124, 26), GV(-30, 22, '#EEF2F8', '#FFFFFF'), 4, '#C9D2E4'), T('M-150,-18 Q-80,-34 0,-36', '#FFFFFF', 6, .9)];
// les garnitures, posées sur la crêpe dans l'assiette
S.garn_sucre = Array.from({ length: 30 }, (_, i) => P(ci(r1(-88 + alea(i) * 176), r1(-13 + alea(i + 40) * 24), r1(4 + alea(i + 80) * 2.5)), '#FFFFFF', 2, '#B8C2D8'));
S.garn_choco = (() => { const d = 'M-92,-2 Q-79,-20 -66,-6 T-40,-6 T-14,-6 T12,-6 T38,-6 T64,-6 T90,-4'; return [T(d, N, 15), T(d, '#6E3A1E', 9), T('M-70,-12 Q-60,-16 -52,-10 M-18,-12 Q-8,-16 0,-10 M34,-12 Q44,-16 52,-10', '#B07A54', 3, .8)]; })();
S.garn_confiture = [P('M-70,-6 C-60,-18 -20,-16 -10,-6 C0,4 -30,12 -50,8 C-66,6 -76,2 -70,-6 Z', '#E8304A', 4), P('M10,-10 C24,-20 60,-16 72,-4 C80,6 50,12 30,8 C12,4 2,-2 10,-10 Z', '#E8304A', 4), reflet('M-56,-8 L-36,-10', .6, 4), reflet('M24,-10 L50,-10', .6, 4)];
const fraise = (x, y, e = 1) => [P(`M${x},${r1(y + 18 * e)} C${r1(x - 20 * e)},${r1(y + 6 * e)} ${r1(x - 18 * e)},${r1(y - 14 * e)} ${x},${r1(y - 12 * e)} C${r1(x + 18 * e)},${r1(y - 14 * e)} ${r1(x + 20 * e)},${r1(y + 6 * e)} ${x},${r1(y + 18 * e)} Z`, GR(x - 4 * e, y - 6 * e, 22 * e, [0, '#FF8A8A'], [1, '#E8304A']), 4),
  P(`M${r1(x - 10 * e)},${r1(y - 12 * e)} L${x},${r1(y - 20 * e)} L${r1(x + 10 * e)},${r1(y - 12 * e)} L${x},${r1(y - 9 * e)} Z`, '#3E9F45', 3), ...[[-5, -2], [5, 0], [0, 8]].map(([a, b]) => A(ci(r1(x + a * e), r1(y + b * e), 1.6), '#FFE9A0'))];
S.garn_fraises = [...fraise(-62, -6), ...fraise(-18, 4), ...fraise(30, -8), ...fraise(70, 2)];

// ═════════════ Les choix (dans les bulles ; l'origine au milieu) ═════════════
S.bulle_choix = [A(ci(6, 10, 124), '#1B1238', .14), P(ci(0, 0, 122), GR(-30, -40, 170, [0, '#FFFFFF'], [1, '#F2F6FC']), 7)];
S.bulle_halo = [A(ci(0, 0, 165), GR(0, 0, 165, [0, '#FFF3A0', .95], [.7, '#FFE066', .55], [1, '#FFE066', 0]))];
S.bulle_cadre = [T(ci(0, 0, 128), '#FFC21A', 12)];
const pot = (c1, c2, couvercle, etiquette) => [
  P(rr(-52, -60, 104, 118, 22), GH(-52, 52, '#FFFFFF', '#E3ECF5'), 6, N, .95),
  A(rr(-46, -40, 92, 92, 18), GV(-40, 52, c1, c2), .95),
  P(rr(-58, -82, 116, 28, 8), couvercle, 6), ...etiquette,
  reflet('M-36,-36 L-36,40', .6, 7),
];
S.ch_sucre = [
  P('M-44,60 L-48,-30 C-48,-60 48,-60 48,-30 L44,60 Z', GH(-48, 48, '#FFFFFF', '#DDE6F2'), 6, N, .9),
  A('M-42,58 L-44,-10 L44,-10 L42,58 Z', '#FFFFFF'), ...Array.from({ length: 10 }, (_, i) => A(ci(r1(-34 + alea(i) * 68), r1(0 + alea(i + 9) * 50), 3), '#E3E8F2')),
  P('M-44,-46 C-44,-92 44,-92 44,-46 Z', GV(-92, -46, '#E3ECF5', '#9AA3B8'), 6), ...[-18, 0, 18].map(x => A(ci(x, -64, 4), N)),
  reflet('M-30,-20 L-30,44', .7, 7),
];
S.ch_choco = pot('#8A5A3A', '#5A3518', '#FF5B5B', [P(ci(0, 8, 30), '#FFFFFF', 4), P('M0,-14 C16,4 18,26 0,28 C-18,26 -16,4 0,-14 Z', GV(-14, 28, '#9A6A44', '#5A3518'), 3), reflet('M-6,4 Q-8,14 -4,20', .7, 3)]);
S.ch_confiture = pot('#FF5B6E', '#C8203A', '#FFFFFF', [...[-40, -20, 0, 20, 40].map(x => A(rr(x - 6, -82, 12, 28, 2), '#FF5B5B', .85)), ...fraise(0, 10, 1.2)]);
const petitBol = (dessus) => [P('M-80,-4 C-76,40 -40,60 0,60 C40,60 76,40 80,-4 Z', GL(-80, 0, 80, 0, [0, '#FFE58F'], [1, '#F2B92C']), 6), ...dessus, P('M-80,-4 C-60,8 60,8 80,-4', null, 5), reflet('M-60,14 Q-50,36 -28,46', .6, 6)];
S.ch_fraises = petitBol([...fraise(-40, -14, 1.3), ...fraise(0, -26, 1.4), ...fraise(40, -12, 1.3), ...fraise(-18, -2, 1.2), ...fraise(22, 0, 1.2)]);
const bonbon = (x, y, c) => [P(ci(x, y, 12), c, 4), reflet(`M${x - 5},${y - 4} l4,-3`, .8, 3)];
S.ch_bonbons = petitBol(['#FF5B6E', '#3D8BFF', '#FFC21A', '#26C46A', '#B15CFF', '#FF8A1A', '#FF5B6E', '#3D8BFF'].map((c, i) => bonbon(r1(-50 + (i % 4) * 33 + (i > 3 ? 16 : 0)), i > 3 ? -10 : -26, c)).flat());
S.ch_chantilly = petitBol([P('M-62,-4 C-70,-30 -40,-44 -20,-36 C-16,-60 20,-62 26,-38 C50,-44 72,-24 62,-4 Z', GR(-10, -40, 80, [0, '#FFFFFF'], [1, '#EDE6F2']), 5), T('M-30,-20 Q0,-34 30,-22', '#DCD2E6', 4, .8), P('M-4,-50 q6,-18 14,-6', null, 5)]);
S.ch_vermicelles = pot('#FFF0D6', '#F2DEC4', '#B15CFF', Array.from({ length: 16 }, (_, i) => { const x = r1(-36 + alea(i) * 72), y = r1(-28 + alea(i + 20) * 70), [dx, dy] = pol(alea(i + 50) * 180, 8); return T(`M${r1(x - dx)},${r1(y - dy)} L${r1(x + dx)},${r1(y + dy)}`, ['#FF5B6E', '#3D8BFF', '#FFC21A', '#26C46A', '#B15CFF'][i % 5], 5); }));
const champi = (x, y, e = 1) => [P(`M${r1(x - 10 * e)},${y} L${r1(x - 7 * e)},${r1(y + 14 * e)} L${r1(x + 7 * e)},${r1(y + 14 * e)} L${r1(x + 10 * e)},${y} Z`, '#F2E6D6', 3), P(`M${r1(x - 20 * e)},${r1(y + 2 * e)} C${r1(x - 20 * e)},${r1(y - 18 * e)} ${r1(x + 20 * e)},${r1(y - 18 * e)} ${r1(x + 20 * e)},${r1(y + 2 * e)} Z`, GV(y - 16 * e, y + 2 * e, '#D9B08A', '#A8794E'), 3)];
const jambon = (x, y, e = 1) => [P(el(x, y, 20 * e, 9 * e), GR(x, y, 20 * e, [0, '#FFC2CC'], [1, '#FF8AA0']), 3), T(`M${r1(x - 12 * e)},${r1(y - 2 * e)} q${r1(12 * e)},${r1(-5 * e)} ${r1(24 * e)},0`, '#FFFFFF', 2.5, .7)];
const olive = (x, y, e = 1) => [P(el(x, y, 11 * e, 8 * e), '#2E2A3A', 3), A(el(x, y, 4 * e, 3 * e), '#6A5A7A')];
const tomate = (x, y, e = 1) => [P(el(x, y, 18 * e, 9 * e), '#FF4B4B', 3), ...[-1, 1].map(s => A(el(r1(x + s * 7 * e), y, 4 * e, 2.5 * e), '#FFD0A0', .9))];
S.ch_champi = petitBol([...champi(-40, -22, 1.6), ...champi(16, -30, 1.8), ...champi(48, -14, 1.4)]);
S.ch_jambon = petitBol([...jambon(-30, -18, 1.8), ...jambon(26, -24, 1.8), ...jambon(0, -6, 1.8)]);
S.ch_olives = petitBol([[-44, -14], [-18, -24], [10, -16], [36, -24], [56, -10], [-30, -2], [24, -2]].map(([x, y]) => olive(x, y, 1.5)).flat());
S.ch_tomates = petitBol([...tomate(-36, -16, 1.6), ...tomate(10, -26, 1.7), ...tomate(44, -10, 1.5)]);

// ═════════════ Le gâteau ═════════════
S.moule = [ombre(150, 10, .3), P('M-140,-70 L-130,0 L130,0 L140,-70 Z', GH(-140, 140, '#E3ECF5', '#9AA3B8'), 7), P(el(0, -70, 140, 22), GV(-92, -48, '#B9C2D6', '#7D86A0'), 6), reflet('M-110,-56 L-104,-10', .6, 8)];
S.moule_pate = [P(el(0, -66, 128, 18), GR(-30, -74, 140, [0, '#B07A54'], [1, '#6E3A1E']), 5), reflet('M-80,-70 Q-40,-78 0,-76', .5, 5)];
S.gateau = [
  ombre(150, 10, .3),
  P('M-130,-4 L-130,-112 C-130,-140 130,-140 130,-112 L130,-4 C130,12 -130,12 -130,-4 Z', GL(-130, 0, 130, 0, [0, '#9A6A44'], [.5, '#6E3A1E'], [1, '#4A2410']), 7),
  P('M-130,-112 C-130,-140 130,-140 130,-112 L130,-96 C116,-86 108,-70 96,-92 C80,-76 70,-62 56,-90 C40,-80 26,-70 14,-92 C0,-76 -14,-66 -30,-92 C-44,-80 -60,-70 -74,-92 C-90,-82 -104,-70 -116,-94 L-130,-100 Z',
    GV(-140, -60, '#7A4424', '#4A2410'), 6),
  P(el(0, -116, 128, 26), GV(-142, -90, '#8A5434', '#5A2E14'), 5),
  reflet('M-100,-124 Q-40,-138 30,-136', .4, 7), reflet('M-112,-80 L-112,-20', .3, 8),
];
S.deco_fraises = [...fraise(-70, -120, 1.3), ...fraise(-24, -130, 1.3), ...fraise(24, -112, 1.3), ...fraise(72, -126, 1.3), ...fraise(0, -104, 1.2)];
S.deco_bonbons = ['#FF5B6E', '#3D8BFF', '#FFC21A', '#26C46A', '#B15CFF', '#FF8A1A', '#3D8BFF', '#FF5B6E', '#26C46A'].map((c, i) => bonbon(r1(-90 + (i % 5) * 45 + (i > 4 ? 22 : 0)), i > 4 ? -104 : -124, c)).flat();
S.deco_chantilly = [-96, -48, 0, 48, 96].map((x, i) => P(`M${x - 22},-110 C${x - 26},-128 ${x - 10},-140 ${x},-150 C${x + 10},-140 ${x + 26},-128 ${x + 22},-110 Z`, GR(x - 6, -134, 30, [0, '#FFFFFF'], [1, '#EDE6F2']), 4)).concat([T('M-60,-104 L-36,-104', '#DCD2E6', 3)]);
S.deco_vermicelles = Array.from({ length: 30 }, (_, i) => { const x = r1(-110 + alea(i + 3) * 220), y = r1(-132 + alea(i + 33) * 30), [dx, dy] = pol(alea(i + 66) * 180, 6); return T(`M${r1(x - dx)},${r1(y - dy)} L${r1(x + dx)},${r1(y + dy)}`, ['#FF5B6E', '#3D8BFF', '#FFC21A', '#26C46A', '#B15CFF'][i % 5], 5); });
S.bougie = [P(rr(-9, -84, 18, 84, 6), GH(-9, 9, '#FFFFFF', '#FFB3C8'), 5), T('M-8,-70 L8,-60 M-8,-50 L8,-40 M-8,-30 L8,-20', '#FF5B8A', 4, .8), T('M0,-84 L0,-96', N, 4)];
S.flamme = [A(el(0, -14, 26, 34), GR(0, -14, 34, [0, '#FFF6B0', .7], [1, '#FFE066', 0])), P('M0,-38 C14,-22 12,-4 0,0 C-12,-4 -14,-22 0,-38 Z', GR(0, -8, 24, [0, '#FFFFFF'], [.4, '#FFE066'], [1, '#FF8A1C']), 3, '#E8701C')];
S.fumee = [A('M-14,6 a12,12 0 0 1 2,-20 a14,14 0 0 1 24,-2 a10,10 0 0 1 4,22 Z', '#C9CFE0', .8)];

// ═════════════ La pizza ═════════════
S.planche = [ombre(250, 12, .3), P('M-236,0 C-236,-40 236,-40 236,0 C236,40 -236,40 -236,0 Z', GV(-34, 34, '#F2C890', '#C98A4E'), 7),
  P(rr(230, -14, 80, 28, 12), GV(-14, 14, '#F2C890', '#C98A4E'), 6), P(ci(290, 0, 7), '#8A5A2E', 3),
  T('M-180,-10 Q-60,-22 80,-18 M-120,12 Q0,4 140,10', '#D9A06A', 4, .7)];
S.pate_boule = [P('M-70,0 C-80,-40 -50,-80 0,-80 C50,-80 80,-40 70,0 C40,8 -40,8 -70,0 Z', GR(-20, -60, 100, [0, '#FFFBEA'], [1, '#F2DCAA']), 6), reflet('M-40,-50 Q-24,-68 0,-70', .8, 7), A(ci(20, -30, 3), '#E3C890'), A(ci(-10, -20, 3), '#E3C890')];
S.rouleau = [P(rr(-170, -26, 340, 52, 26), GV(-26, 26, '#F2C890', '#C98A4E'), 7), ...[-1, 1].map(s => P(rr(s > 0 ? 164 : -224, -12, 60, 24, 12), '#B97E44', 6)), reflet('M-150,-12 L150,-12', .5, 6)];
S.pizza_pate = [P('M-196,0 C-196,-58 196,-58 196,0 C196,58 -196,58 -196,0 Z', GV(-58, 58, '#FFE7B0', '#E8B86A'), 7), P('M-168,0 C-168,-44 168,-44 168,0 C168,44 -168,44 -168,0 Z', GV(-44, 44, '#FFF4D6', '#F8E2B0'), 4, '#E3B870')];
S.pizza_sauce = [P('M-164,0 C-164,-42 164,-42 164,0 C164,42 -164,42 -164,0 Z', GR(-30, -10, 180, [0, '#FF6B4B'], [1, '#D8302A']), 4, '#B5261F'), ...Array.from({ length: 10 }, (_, i) => A(ci(r1(-120 + alea(i + 1) * 240), r1(-22 + alea(i + 21) * 44), 4), '#FF9A7A', .6))];
S.pizza_fromage = Array.from({ length: 18 }, (_, i) => { const a = i * 137.5, rr_ = Math.sqrt((i + .5) / 18); const x = r1(Math.cos(a * Math.PI / 180) * rr_ * 136), y = r1(Math.sin(a * Math.PI / 180) * rr_ * 32); return P(`M${r1(x - 22)},${y} C${r1(x - 20)},${r1(y - 12)} ${r1(x + 20)},${r1(y - 12)} ${r1(x + 22)},${y} C${r1(x + 20)},${r1(y + 10)} ${r1(x - 20)},${r1(y + 10)} ${r1(x - 22)},${y} Z`, '#FFF2B0', 3, '#E8C860'); });
S.pizza_cuite = [P('M-196,0 C-196,-58 196,-58 196,0 C196,58 -196,58 -196,0 Z', null, 0), T('M-182,0 C-182,-50 182,-50 182,0 C182,50 -182,50 -182,0 Z', '#C98A3A', 16, .55),
  ...Array.from({ length: 14 }, (_, i) => A(el(r1(-130 + alea(i + 7) * 260), r1(-26 + alea(i + 27) * 52), r1(6 + alea(i) * 6), r1(3 + alea(i) * 3)), '#E89A3A', .6))];
S.g_champi = champi(0, 0, 1.5); S.g_jambon = jambon(0, 0, 1.5); S.g_olive = olive(0, 0, 1.4); S.g_tomate = tomate(0, 0, 1.5);
S.pizza_coupe = [T('M-150,-30 L150,30 M-150,30 L150,-30 M0,-42 L0,42', '#B5762E', 6, .9)];
S.roulette = [T('M20,-20 L120,-120', N, 18), T('M20,-20 L120,-120', '#FF8A5C', 11), P(ci(0, 0, 34), GR(-8, -8, 40, [0, '#FFFFFF'], [1, '#AEB8CE']), 6), P(ci(0, 0, 9), '#7D86A0', 4)];
S.pot_sauce = pot('#FF6B4B', '#C8203A', '#26C46A', [P(ci(0, 8, 24), '#FFFFFF', 4), ...tomate(0, 8, 1.1)]).map(f => f);
S.fromage = [ombre(80, 9, .3), P('M-80,0 L-80,-60 L70,-100 L80,-40 L80,0 Z', GV(-100, 0, '#FFF0A0', '#F2C84E'), 6), P('M-80,-60 L70,-100 L80,-40 Z', '#FFE47A', 5), ...[[-40, -30, 10], [20, -20, 8], [50, -50, 7], [-10, -60, 6]].map(([x, y, r]) => P(ci(x, y, r), '#F2C84E', 3))];

// ═════════════ Les cartes des recettes ═════════════
S.carte = [A(rr(-150, -150, 310, 320, 34), '#1B1238', .14), P(rr(-160, -160, 320, 320, 34), GV(-160, 160, '#FFFFFF', '#FFF4E6'), 7)];
S.carte_halo = [A(rr(-200, -200, 400, 400, 70), GR(0, 0, 230, [0, '#FFF3A0', .95], [.7, '#FFE066', .5], [1, '#FFE066', 0]))];
S.carte_cadre = [T(rr(-166, -166, 332, 332, 38), '#FFC21A', 12)];

// les étoiles qui montrent l'avancée (mélanger, cuire…), la petite poussière de farine
S.poudre = [A('M-30,10 a20,20 0 0 1 6,-30 a24,24 0 0 1 42,-4 a18,18 0 0 1 14,34 Z', GV(-36, 12, '#FFFFFF', '#F2ECE0'), .9)];
S.vapeur = [A('M-12,10 C-26,-4 -6,-14 -14,-30 C-6,-40 10,-32 8,-20 C20,-10 10,6 -12,10 Z', '#FFFFFF', .75)];

const SCENES = {};
const CIELS = { cuisine: ['#FFF6E8', '#FFE6CC', '#5BAFC0', 1] };
const LISTES = {};

module.exports = { S, SCENES, CIELS, LISTES };

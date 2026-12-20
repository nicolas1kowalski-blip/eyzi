// Les dessins du jeu « Le caméléon » (Jouer → Couleurs) : Caméo, le petit caméléon, sur sa branche dans la jungle.
// genere.js en tire Games/CameleonArt.cs (pour l'application) ; le banc d'essai s'en sert pour produire de vraies images.
//
// Caméo veut changer de couleur : la bulle au-dessus de sa tête montre une tache de la couleur voulue, la voix la nomme.
// En bas, deux à quatre pots de peinture. Le bon pot saute, une grosse goutte de peinture vole jusqu'à Caméo, et il
// prend sa couleur. Les dessins qui changent de couleur utilisent « $peau », « $clair » et « $fonce » : c'est le jeu
// qui les choisit (voir la liste « couleurs » en bas). La scène fait 1600 × 900.
const { N, P, A, T, GL, GR, GV, r1, ci, el, rr, pol, alea } = require('./outils.js');
const communs = require('./communs.js');

const S = {};
communs(S);

// ═════════════ Les couleurs : clé, nom dit par la voix, peau, clair, foncé ═════════════
const COULEURS = [
  ['rouge', 'rouge', '#FF4D6D', '#FFA3B5', '#D42848'],
  ['jaune', 'jaune', '#FFD500', '#FFF08C', '#DFA600'],
  ['bleu', 'bleu', '#3B9BFF', '#A3D0FF', '#1E6BD4'],
  ['vert', 'vert', '#2FD86B', '#A0F3BD', '#13A648'],
  ['orange', 'orange', '#FF8C1A', '#FFC685', '#D9660A'],
  ['rose', 'rose', '#FF6FAE', '#FFBADA', '#E0397F'],
  ['violet', 'violet', '#B15CFF', '#DAB2FF', '#7F31D4'],
  ['turquoise', 'turquoise', '#1FD5C4', '#9CF1E8', '#0E9F91'],
  ['pale', 'tout pâle', '#EEE8D9', '#FFFEF8', '#C7BDA4'],
];

// ═════════════ Caméo (l'origine : sur la branche, entre ses pattes ; il regarde vers la droite) ═════════════
const CORPS = 'M-176,-104 C-170,-170 -100,-232 0,-238 C70,-242 112,-232 128,-222 C150,-262 186,-288 202,-284 ' +
  'C228,-262 250,-216 256,-176 C266,-162 274,-150 272,-138 C260,-110 224,-98 192,-96 C178,-80 150,-62 110,-54 ' +
  'C40,-44 -60,-44 -120,-56 C-160,-66 -182,-80 -176,-104 Z';
const QUEUE1 = 'M-150,-96 C-252,-102 -304,-30 -274,32 C-252,74 -190,74 -178,28';
const QUEUE2 = 'M-178,28 C-168,-6 -214,-16 -217,13 C-218,28 -206,35 -197,28';
const PATTE_AR = 'M-88,-62 C-98,-34 -110,-16 -104,-2', PATTE_AV = 'M112,-62 C122,-34 108,-16 112,-2';
const doigts = x => [P(el(x - 14, 4, 15, 10), '$fonce', 5), P(el(x + 14, 4, 15, 10), '$fonce', 5)];
S.c_corps = [
  // la queue enroulée (derrière le corps)
  T(QUEUE1, N, 54), T(QUEUE2, N, 36), T(QUEUE1, '$peau', 42), T(QUEUE2, '$peau', 24),
  T('M-238,-60 C-276,-20 -262,30 -230,44', '$clair', 10, .55),
  // le corps et la tête
  P(CORPS, GR(-20, -230, 330, [0, '$clair'], [.45, '$peau'], [1, '$fonce']), 9),
  // le ventre plus clair
  A('M-150,-70 C-80,-52 40,-50 110,-60 C150,-68 176,-86 192,-100 C150,-82 60,-68 -20,-68 C-80,-70 -128,-78 -150,-70 Z', '$clair', .8),
  // les rayures du dos et les taches
  T('M-74,-212 Q-96,-140 -72,-64', '$clair', 18, .45), T('M6,-226 Q-14,-146 8,-58', '$clair', 18, .45), T('M80,-222 Q62,-146 84,-62', '$clair', 16, .45),
  ...[[-124, -150, 12], [-36, -184, 10], [44, -160, 13], [-90, -110, 8], [116, -150, 8], [-150, -112, 7]].map(([x, y, r]) => A(ci(x, y, r), '$fonce', .45)),
  // la crête du casque
  T('M146,-236 Q188,-280 214,-264', '$clair', 11, .7),
  // le reflet
  T('M-124,-188 Q-46,-232 54,-226', '#FFFFFF', 14, .38),
  // la bouche qui sourit, la narine, la joue
  T('M266,-132 Q232,-108 192,-114 q-10,-1 -12,-12', N, 6.5),
  A(ci(256,-160,4.5), N, .75),
  A(el(214, -126, 20, 11), '#FF5C8A', .45),
  // le gros œil-tourelle (le blanc et la pupille sont des dessins à part)
  P(ci(172, -190, 50), GR(158, -212, 64, [0, '$clair'], [1, '$peau']), 7),
  T('M132,-222 Q160,-240 196,-234', '$fonce', 5, .5),
  // les pattes qui tiennent la branche
  T(PATTE_AR, N, 40), T(PATTE_AV, N, 40), T(PATTE_AR, '$peau', 30), T(PATTE_AV, '$peau', 30),
  ...doigts(-104), ...doigts(112),
];
S.c_oeil = [P(ci(0, 0, 33), GR(-9, -11, 42, [0, '#FFFFFF'], [1, '#E6EAF3']), 6)];
S.c_pupille = [A(ci(0, 0, 16), GR(-4, -5, 18, [0, '#433A6E'], [1, N])), A(ci(-5, -6, 5.5), '#FFFFFF'), A(ci(5, 5, 2.5), '#FFFFFF', .8)];
S.c_rit = [T('M-25,7 Q0,-22 25,7', N, 9)];
S.c_ombre = [A(el(0, 0, 150, 14), '#2B1A08', .18)];

// ═════════════ La bulle de pensée et la tache de couleur ═════════════
const NUAGE = 'M-150,40 C-196,30 -200,-30 -158,-46 C-166,-98 -100,-128 -60,-100 C-40,-150 40,-152 60,-108 ' +
  'C100,-136 168,-104 156,-52 C202,-38 198,32 152,44 C150,94 80,108 50,78 C20,112 -50,108 -66,76 C-110,100 -164,82 -150,40 Z';
S.bulle = [
  A('M-142,52 C-186,44 -192,-14 -152,-32 C-158,-82 -94,-112 -56,-86 C-36,-134 42,-136 62,-94 C100,-120 164,-90 152,-40 C196,-26 192,42 148,54 C146,102 78,114 48,86 C18,118 -50,114 -64,86 C-106,108 -158,92 -142,52 Z', '#1E2A4A', .14),
  P(NUAGE, GV(-140, 100, '#FFFFFF', '#E8F1FB'), 7),
  T('M-130,-36 Q-112,-82 -66,-88', '#FFFFFF', 12, .9),
  P(ci(-222, 34, 15), '#FFFFFF', 6), P(ci(-254, 52, 9), '#FFFFFF', 5),
];
const TACHE = 'M0,-70 C20,-72 24,-50 40,-52 C66,-56 80,-30 62,-14 C50,-2 78,10 70,30 C60,56 30,48 20,62 C8,78 -16,74 -22,56 ' +
  'C-30,40 -60,58 -70,36 C-80,16 -56,4 -62,-12 C-70,-34 -48,-58 -28,-50 C-16,-46 -18,-70 0,-70 Z';
S.tache = [
  P(TACHE, GR(-20, -30, 96, [0, '$clair'], [.5, '$peau'], [1, '$fonce']), 6),
  P(ci(88, -48, 10), '$peau', 4), P(ci(-86, -40, 8), '$peau', 4), P(ci(74, 64, 7), '$peau', 4),
  T('M-34,-34 Q-20,-52 2,-54', '#FFFFFF', 8, .7),
];
// la grosse goutte qui vole, et les petites gouttes qui giclent
S.goutte_p = [P('M0,-34 C22,-30 34,-8 30,10 C26,30 8,36 0,36 C-8,36 -26,30 -30,10 C-34,-8 -22,-30 0,-34 Z', GR(-10, -14, 44, [0, '$clair'], [1, '$peau']), 5), T('M-12,-14 q6,-10 16,-10', '#FFFFFF', 6, .7)];
for (const [k, , peau, clair] of COULEURS) S['gp_' + k] = [P(ci(0, 0, 12), GR(-4, -4, 14, [0, clair], [1, peau]), 3), A(ci(-4, -4, 3.5), '#FFFFFF', .8)];

// ═════════════ Un pot de peinture (l'origine est son milieu ; environ 220 × 230) ═════════════
S.pot = [
  A(el(0, 116, 116, 18), '#1B3A12', .25),
  // la boîte en métal
  P(rr(-92, -60, 184, 176, 24), GL(-92, 0, 92, 0, [0, '#9FAAC0'], [.32, '#F4F7FC'], [.62, '#C9D2E2'], [1, '#7F8BA3']), 7),
  // l'étiquette de la couleur
  P('M-92,-6 H92 V66 H-92 Z', GV(-6, 66, '$peau', '$fonce'), 5),
  A('M-92,-6 H92 V8 H-92 Z', '$clair', .75),
  P(ci(0, 30, 23), '#FFFFFF', 4), A(ci(0, 30, 13), '$peau'),
  T('M-70,78 v24 M-70,-36 v16', '#FFFFFF', 9, .6),
  // le bord, la peinture et les coulures
  P(el(0, -60, 94, 23), GV(-83, -37, '#EEF2F8', '#97A3B8'), 7),
  A(el(0, -61, 82, 15), GR(-24, -68, 96, [0, '$clair'], [1, '$peau'])),
  P('M-82,-58 C-84,-30 -66,-22 -64,-40 C-62,-54 -42,-48 -42,-28 C-42,-2 -16,-4 -18,-32 C-18,-46 18,-46 20,-38 C22,-20 44,-18 44,-42 C46,-54 70,-50 72,-34 C74,-18 88,-20 86,-52 C60,-44 -50,-44 -82,-58 Z',
    GV(-58, -4, '$peau', '$fonce'), 5),
  T('M-50,-66 q30,-10 62,-6', '#FFFFFF', 7, .65),
  // le pinceau planté dedans
  T('M26,-64 L44,-92', N, 30), T('M26,-64 L44,-92', '#D3DAE6', 20),
  T('M44,-92 L92,-170', N, 22), T('M44,-92 L92,-170', '#E8A35A', 13), T('M48,-104 L80,-156', '#FFFFFF', 4, .45),
  A(ci(92, -170, 9), N),
];
S.pot_halo = [A(rr(-160, -170, 320, 330, 70), GR(0, 0, 200, [0, '#FFF6A8', .95], [.7, '#FFD23D', .6], [1, '#FFD23D', 0]))];
S.pot_voile = [A(rr(-104, -96, 208, 224, 36), '#5A6684', .5)];
S.pot_cadre = [T(rr(-124, -196, 248, 334, 48), '#FFD23D', 12)];

// ═════════════ Le décor : la jungle, le grand arbre et sa branche ═════════════
const feuilleRonde = (x, y, l, a, c1, c2) => {   // une feuille en amande, posée en (x, y), longue de l, penchée de a degrés
  const [dx, dy] = pol(a, l), [nx, ny] = pol(a + 90, l * .32);
  const d = `M${r1(x)},${r1(y)} Q${r1(x + dx / 2 + nx)},${r1(y + dy / 2 + ny)} ${r1(x + dx)},${r1(y + dy)} Q${r1(x + dx / 2 - nx)},${r1(y + dy / 2 - ny)} ${r1(x)},${r1(y)} Z`;
  return [P(d, GL(x, y, x + dx, y + dy, [0, c1], [1, c2]), 5), T(`M${r1(x)},${r1(y)} L${r1(x + dx * .85)},${r1(y + dy * .85)}`, '#2F7A33', 3, .6)];
};
// une grande feuille découpée (monstera), la tige en (x, y)
const monstera = (x, y, k, a) => {
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, ang = (a - 80 + 160 * t) * Math.PI / 180, r = (190 + 30 * Math.sin(t * Math.PI)) * k; pts.push([x + Math.cos(ang) * r * 0.62 + Math.cos(a * Math.PI / 180) * 200 * k, y + Math.sin(ang) * r * 0.62 + Math.sin(a * Math.PI / 180) * 200 * k]); }
  const [cx, cy] = [x + Math.cos(a * Math.PI / 180) * 200 * k, y + Math.sin(a * Math.PI / 180) * 200 * k];
  let d = `M${r1(x)},${r1(y)} `; for (const [px, py] of pts) d += `L${r1(px)},${r1(py)} `; d += 'Z';
  const fentes = [3, 5, 7, 9, 11, 13].map(i => T(`M${r1(Mid(cx, pts[i][0], .45))},${r1(Mid(cy, pts[i][1], .45))} L${r1(Mid(cx, pts[i][0], 1.02))},${r1(Mid(cy, pts[i][1], 1.02))}`, '#1F5E2A', 9 * k));
  return [P(d, GR(cx, cy, 260 * k, [0, '#5FCB62'], [1, '#2E8E3E']), 6), T(`M${r1(x)},${r1(y)} L${r1(cx + (cx - x) * .55)},${r1(cy + (cy - y) * .55)}`, '#2A7A32', 6), ...fentes];
};
function Mid(a, b, t) { return a + (b - a) * t; }
const fleur = (x, y, k, c1, c2) => [
  ...[0, 72, 144, 216, 288].map(a => { const [dx, dy] = pol(a - 90, 22 * k); return P(el(x + dx, y + dy, 18 * k, 18 * k), GR(x, y, 40 * k, [0, c1], [1, c2]), 4); }),
  P(ci(x, y, 9 * k), '#FFE066', 3), T(`M${x},${y} l${r1(10 * k)},${r1(-22 * k)}`, '#E04B6B', 3),
];
const touffe = (x, y, k, c) => A(`M${x},${y} q${-8 * k},${-30 * k} ${-16 * k},${-34 * k} q${12 * k},${10 * k} ${14 * k},${24 * k} q${2 * k},${-26 * k} ${10 * k},${-40 * k} q${6 * k},${18 * k} ${4 * k},${36 * k} q${8 * k},${-16 * k} ${20 * k},${-22 * k} q${-6 * k},${14 * k} ${-8 * k},${36 * k} Z`, c, .9);
const liane = (x, l, ondule) => {
  let d = `M${x},-10`; for (let y = 60; y <= l; y += 70) d += ` Q${r1(x + ondule * ((y / 70) % 2 ? 1 : -1))},${y - 35} ${x},${y}`;
  const feuilles = []; for (let y = 70; y < l; y += 70) feuilles.push(...feuilleRonde(x, y, 46, (y / 70) % 2 ? 20 : 160, '#8EE08A', '#3E9F45'));
  return [T(d, '#2E6B2C', 9), T(d, '#5DAA4A', 5), ...feuilles];
};
S.s_jungle = [
  // au loin : la canopée et les collines de la forêt
  A('M0,520 Q120,430 260,470 Q380,400 520,456 Q660,392 820,452 Q980,396 1120,450 Q1260,404 1400,448 Q1500,420 1600,440 V700 H0 Z', GV(400, 700, '#A9E3A4', '#86CF83')),
  ...[[180, 520, 70], [430, 500, 58], [700, 512, 66], [1000, 500, 60], [1260, 510, 72], [1500, 500, 56]].map(([x, y, r]) => A(ci(x, y, r), '#9AD994', .9)),
  A('M0,600 Q200,548 420,584 Q640,540 860,580 Q1080,544 1300,578 Q1460,556 1600,570 V760 H0 Z', GV(540, 760, '#86CF78', '#62B85A')),
  // le sol de la clairière
  A('M0,660 Q400,624 800,646 T1600,636 V900 H0 Z', GV(626, 900, '#78C95A', '#3F8F32')),
  A('M0,740 Q500,704 1000,742 T1600,730 V790 Q1100,750 600,790 T0,800 Z', '#9ADD7A', .3),
  ...[[90, 720, 1], [360, 690, .9], [560, 670, .8], [1080, 668, .8], [1300, 700, .9], [1540, 720, 1], [40, 890, 1.3], [1590, 890, 1.3], [880, 676, .7]].map(([x, y, k]) => touffe(x, y, k, '#2F8A30')),
  ...fleur(1530, 700, .9, '#FFB3C8', '#FF5C8A'), ...fleur(190, 704, .7, '#FFD08A', '#FF8C1A'), ...fleur(1472, 792, 1.05, '#D7B6FF', '#9B5CFF'),
  // les lianes qui pendent
  ...liane(420, 230, 14), ...liane(1010, 160, 12), ...liane(590, 120, 10),
  // le grand arbre, à gauche, et la branche où se tient Caméo
  P('M-40,-10 L120,-10 C104,180 100,420 120,640 C130,760 170,860 230,910 L-40,910 Z', GL(0, 0, 160, 0, [0, '#7A4A22'], [.6, '#A8743F'], [1, '#86552A']), 8),
  T('M40,40 C30,180 46,320 36,460 M76,120 C70,260 84,420 76,560 M20,560 C30,680 60,780 100,860', '#5A3518', 6, .45),
  P('M100,440 C300,424 520,470 760,478 C900,482 1040,470 1170,446 C1196,442 1212,452 1206,466 C1050,500 900,512 760,512 C520,512 300,498 104,500 Z',
    GV(430, 512, '#B07C46', '#6E4421'), 8),
  T('M200,470 C330,466 420,486 520,490 M640,496 C760,500 880,498 980,486', '#5A3518', 5, .45),
  T('M1100,462 C1140,440 1170,410 1186,380', N, 14), T('M1100,462 C1140,440 1170,410 1186,380', '#8A5A2E', 7),
  ...feuilleRonde(1186, 380, 90, -60, '#8EE08A', '#3E9F45'), ...feuilleRonde(1186, 380, 80, 10, '#8EE08A', '#3E9F45'), ...feuilleRonde(1206, 458, 84, 20, '#8EE08A', '#3E9F45'),
  ...feuilleRonde(300, 440, 76, -120, '#8EE08A', '#3E9F45'), ...feuilleRonde(330, 444, 66, -60, '#8EE08A', '#3E9F45'),
  // les grandes feuilles du premier plan, sur les côtés
  ...monstera(1650, 140, 1.05, 160), ...monstera(1640, 620, .9, 200), ...monstera(-60, 860, .85, -40),
  // la planche où sont posés les pots
  P(rr(150, 852, 1300, 40, 14), GV(852, 892, '#E2AA6E', '#A86E3A'), 6),
  T('M190,866 H560 M760,874 H1180', '#8A5528', 4, .5),
];

const SCENES = {
  jungle: [
    { n: 'lueur', s: 'lueur', x: 290, y: 100, e: .7 }, { n: 'rayons', s: 'rayons', x: 290, y: 100, e: .6 }, { n: 'soleil', s: 'soleil', x: 290, y: 100, e: .6 },
    { n: 'nuage1', s: 'nuage', x: 780, y: 96, e: .5 }, { n: 'nuage2', s: 'nuage', x: 1400, y: 470, e: .36 },
    { n: 'jungle', s: 's_jungle', x: 0, y: 0 },
  ],
};
const CIELS = { jungle: ['#86D8F2', '#EAFBF2', '#3F8F32', 1] };
const LISTES = { couleurs: COULEURS };

module.exports = { S, SCENES, CIELS, LISTES };

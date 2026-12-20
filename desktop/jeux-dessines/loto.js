// Les dessins du jeu « Le loto » (Jouer → Jeux de société) : le sac de velours d'où sortent les jetons, le jeton de
// bois qui montre l'image tirée, les jetons de verre qui couvrent les cases, Nounours qui joue contre l'enfant.
// genere.js en tire Games/LotoArt.cs ; le jeu les pose sur sa table avec VecToile.Vignette.
// Les cases, les cartons et les images (la banque d'images de l'application) sont posés par le jeu lui-même.
// « $c » / « $c2 » : la couleur du joueur (le jeton de l'enfant, celui de Nounours ou de l'autre joueur).
const { N, P, A, T, TT, GL, GR, GV, GH, r1, ci, el, rr, pol, alea } = require('./outils.js');

const S = {};
require('./peluches.js')(S);
// on ne garde que Nounours : les autres peluches ne jouent pas au loto
delete S.lot_lapin; delete S.lot_canard; delete S.lot_pingouin;

const ombre = (rx, ry = 10, o = .3) => A(el(0, 0, rx, ry), GR(0, 0, rx, [0, '#1B1238', o], [1, '#1B1238', 0]));
const etoile5 = (cx, cy, R, r) => { let d = ''; for (let i = 0; i < 10; i++) { const [x, y] = pol(-90 + i * 36, i % 2 ? r : R); d += (i ? ' L' : 'M') + r1(cx + x) + ',' + r1(cy + y); } return d + ' Z'; };
const reflet = (d, o = .55, w = 8) => T(d, '#FFFFFF', w, o);

// ═════════════ Le sac du tirage (l'origine au pied du sac ; 300 de large, 290 de haut) ═════════════
{
  const f = [];
  f.push(ombre(132, 16));
  // le corps du sac, en velours rouge, bien rond en bas
  f.push(P('M-62,-196 C-170,-172 -156,-18 -104,-6 Q0,16 104,-6 C156,-18 170,-172 62,-196 Z',
    GR(-46, -120, 190, [0, '#F0566E'], [.55, '#C42848'], [1, '#86163A']), 7));
  // les plis du velours
  f.push(T('M-40,-180 C-84,-130 -86,-60 -62,-10', '#86163A', 6, .45));
  f.push(T('M40,-180 C84,-130 88,-60 66,-10', '#86163A', 6, .45));
  f.push(T('M0,-186 C-6,-120 -4,-60 2,-2', '#86163A', 5, .3));
  f.push(reflet('M-104,-140 C-120,-96 -112,-52 -92,-28', .5, 12));
  // l'étoile brodée sur le devant
  f.push(P(etoile5(0, -96, 40, 18), GR(-8, -106, 44, [0, '#FFF4B0'], [1, '#F2B01E']), 5));
  f.push(A(etoile5(-6, -102, 12, 6), '#FFFFFF', .7));
  // l'ouverture froncée, au-dessus du cordon
  f.push(P('M-62,-196 C-92,-222 -104,-250 -88,-268 Q-46,-250 0,-262 Q46,-250 88,-268 C104,-250 92,-222 62,-196 Z',
    GV(-268, -196, '#E8475F', '#A81E3E'), 6));
  // l'intérieur sombre, et les jetons de bois qui dépassent
  f.push(A(el(0, -260, 74, 15), '#4A0A1E'));
  for (const [x, y] of [[-34, -266], [14, -272], [46, -262]]) {
    f.push(P(el(x, y, 24, 24), GR(x - 8, y - 8, 30, [0, '#FBE3B8'], [1, '#D9A660']), 4));
    f.push(T(el(x, y, 16, 16), '#C08A48', 3, .8));
  }
  // la lèvre de devant cache le bas des jetons
  f.push(P('M-88,-268 Q-46,-242 0,-250 Q46,-242 88,-268 Q70,-238 0,-236 Q-70,-238 -88,-268 Z', GV(-268, -236, '#F0566E', '#C42848'), 5));
  // le cordon doré, son nœud et ses deux pompons
  f.push(P(rr(-70, -210, 140, 22, 11), GV(-210, -188, '#FFE48A', '#E0A21A'), 5));
  f.push(...TT('M34,-196 C46,-170 64,-150 72,-118', '#F2C14E', 6));
  f.push(...TT('M42,-196 C70,-176 96,-160 104,-130', '#F2C14E', 6));
  for (const [x, y] of [[72, -112], [104, -124]]) {
    f.push(P(`M${x - 11},${y - 6} Q${x},${y - 16} ${x + 11},${y - 6} L${x + 14},${y + 22} Q${x},${y + 28} ${x - 14},${y + 22} Z`, GV(y - 14, y + 26, '#FFE48A', '#D9951A'), 4));
    f.push(T(`M${x - 6},${y + 2} L${x - 7},${y + 20} M${x + 6},${y + 2} L${x + 7},${y + 20}`, '#B8780E', 3, .7));
  }
  f.push(P(ci(38, -199, 12), GR(34, -204, 14, [0, '#FFF0B0'], [1, '#E0A21A']), 4));
  S.sac = f;
}

// ═════════════ Le jeton de bois qui montre l'image tirée (centré ; rayon 110) ═════════════
S.jeton_bois = [
  A(el(6, 18, 112, 106), '#1B1238', .22),
  P(el(0, 12, 110, 106), GV(-90, 118, '#C98E4E', '#8E5A26'), 6),
  P(ci(0, 0, 110), GR(-30, -36, 150, [0, '#FFF1D6'], [.6, '#F2CD92'], [1, '#DDAA62']), 6),
  T(ci(0, 0, 95), '#C48A46', 5, .75),
  T(ci(0, 0, 99), '#FFF4DE', 2, .6),
  T('M-70,-58 Q-20,-80 40,-72', '#D9A867', 3, .35),
  T('M-84,30 Q-40,60 10,58', '#D9A867', 3, .3),
  reflet('M-78,-50 A92,92 0 0 1 -30,-88', .7, 9),
];

// le halo doré qui pousse le jeton sous les yeux de l'enfant, à sa sortie du sac (centré ; rayon 170)
S.halo_tirage = [A(ci(0, 0, 170), GR(0, 0, 170, [0, '#FFF6B8', .95], [.6, '#FFE066', .55], [1, '#FFE066', 0]))];

// ═════════════ Le jeton de verre qui couvre une case (centré ; rayon 80 ; « $c » la couleur du joueur) ═════════════
S.jeton_couvre = [
  A(el(5, 9, 80, 78), '#1B1238', .18),
  A(ci(0, 0, 80), GR(-26, -30, 120, [0, '$c2', .32], [.7, '$c', .42], [1, '$c', .62])),
  T(ci(0, 0, 76), '$c', 9),
  T(ci(0, 0, 82), N, 4),
  T(ci(0, 0, 68), '#FFFFFF', 3, .55),
  reflet('M-58,-30 A64,64 0 0 1 -22,-60', .85, 10),
  A(ci(36, 42, 7), '#FFFFFF', .7),
];

// la petite étoile qui dit « trouvé » (centrée ; 60 de large)
S.etoile_ok = [
  P(etoile5(0, 0, 30, 14), GR(-6, -8, 34, [0, '#FFF6B0'], [1, '#F2B01E']), 5),
  A(etoile5(-4, -5, 9, 4), '#FFFFFF', .75),
];

// ═════════════ « Je ne l'ai pas » : un petit carton barré (centré ; 220 × 170) ═════════════
{
  const f = [];
  f.push(A(rr(-96, -66, 200, 146, 22), '#1B1238', .2));
  f.push(P(rr(-104, -76, 200, 146, 22), GV(-76, 70, '#FFFFFF', '#F1E6FF'), 6));
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++)
    f.push(P(rr(-88 + i * 58, -60 + j * 60, 50, 50, 10), j + i === 1 ? '#FFE3A3' : '#E9E1F6', 3, '#9C8CC0'));
  // la grosse croix rouge, dans sa pastille
  f.push(P(ci(70, 52, 44), GR(60, 40, 52, [0, '#FF7A6E'], [1, '#D3322A']), 6));
  f.push(...TT('M52,34 L88,70 M88,34 L52,70', '#FFFFFF', 9));
  S.pas_moi = f;
}

const SCENES = {};
const CIELS = {};
const LISTES = {};

module.exports = { S, SCENES, CIELS, LISTES };

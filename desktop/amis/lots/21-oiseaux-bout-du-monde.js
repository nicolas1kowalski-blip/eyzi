// LES AMIS DES PROCHAINS JOURS (lot 21) : des oiseaux et des animaux du bout du monde.
// Les inséparables, le héron, le martin-pêcheur, la rainette, l'autruche, le pélican, le dromadaire, le colibri,
// le panda roux, le quokka, l'ornithorynque, le kiwi.
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, CORPS_BETE, pm, nez, tuyau, oeil, joue, OEUF, OB } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (une tige, une patte fine)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// une goutte d'eau (la pointe en haut), tournée de a degrés
const goutte = (x, y, r, a = 0, c = '#7FD0F5') => tourne(path(`M${x},${n(y - r * 1.6)} q${n(r * 1.2)},${n(r * 1.4)} 0,${n(r * 2.4)} q${n(-r * 1.2)},${n(-r)} 0,${n(-r * 2.4)} Z`, c, 4) + rond(x - r * .3, y + r * .2, r * .28, '#fff', { opacity: .8 }), a, x, y);
const P = ([x, y]) => `${n(x)},${n(y)}`;
// Les formes allongées qui suivent une courbe (un cou, une queue, une plume) : une suite de courbes de Bézier [[p0, p1, p2, p3], …]
// et la largeur larg(t) le long de la courbe (t de 0 au départ à 1 au bout).
const bez = ([a, b, c, d], t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
function leLong(segs, larg, k = 24) {
  const pts = []; segs.forEach((sg, i) => { for (let j = i ? 1 : 0; j <= k; j++) pts.push(bez(sg, j / k)); });
  const N = pts.length - 1, G = [], D = [];
  pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2;
    G.push([q[0] - dy / l * h, q[1] + dx / l * h]); D.push([q[0] + dy / l * h, q[1] - dx / l * h]); });
  return { pts, G, D, N };
}
// une forme lisse et effilée qui suit la courbe ; « rond » arrondit aussi le départ
function effile(segs, larg, rond = false) {
  const { G, D, N } = leLong(segs, larg), rc = n(larg(1) / 2), r0 = n(larg(0) / 2);
  return 'M' + G.map(P).join(' L') + ` A${rc},${rc} 0 0 0 ${P(D[N])} L` + D.slice().reverse().map(P).join(' L') + (rond ? ` A${r0},${r0} 0 0 0 ${P(G[0])}` : '') + ' Z';
}
// le contour d'une queue touffue : des bosses tous les « pas » points, le bout arrondi
function touffue(segs, larg, pas = 4, gonfle = .7) {
  const { G, D, N } = leLong(segs, larg);
  const bosses = (E, de, a, sens) => { let d = ''; for (let i = de + sens * pas; sens > 0 ? i <= a : i >= a; i += sens * pas) { const p = E[i - sens * pas], q = E[i], r = n(Math.hypot(q[0] - p[0], q[1] - p[1]) * gonfle); d += ` A${r},${r} 0 0 0 ${P(q)}`; } return d; };
  const rc = n(larg(1) / 2);
  return 'M' + P(G[0]) + bosses(G, 0, N, 1) + ` A${rc},${rc} 0 0 0 ${P(D[N])}` + bosses(D, N, 0, -1) + ' Z';
}
// un trait qui suit la même courbe, décalé de « dec » (en part de la demi-largeur : -1 à 1), de t0 à t1
function meche(segs, larg, dec, t0, t1, w = 4, c = T, x) {
  const { pts, N } = leLong(segs, larg); const L2 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2 * dec;
    L2.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); }
  return ligne('M' + L2.map(P).join(' L'), w, c, x);
}
// des traits EN TRAVERS de la courbe aux endroits ts (les plis d'un cou, les anneaux d'une queue), sur k de la largeur
function travers(segs, larg, ts, k = .8, w = 3.5, c = T, bombe = .25) {
  const { pts, N } = leLong(segs, larg); let d = '';
  for (const t of ts) { const i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, h = larg(i / N) / 2 * k, [x, y] = pts[i];
    d += `M${n(x - uy * h)},${n(y + ux * h)} Q${n(x + ux * h * bombe)},${n(y + uy * h * bombe)} ${n(x + uy * h)},${n(y - ux * h)} `; }
  return ligne(d, w, c);
}
// une bande en travers de la courbe, entre t0 et t1 (un anneau de queue), à découper dans la forme
function anneau(segs, larg, t0, t1) {
  const { pts, N } = leLong(segs, larg), i0 = Math.round(t0 * N), i1 = Math.round(t1 * N), H = [], B = [];
  for (let i = i0; i <= i1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = 80;
    H.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); B.push([pts[i][0] + dy / l * h, pts[i][1] - dx / l * h]); }
  return 'M' + H.map(P).join(' L') + ' L' + B.reverse().map(P).join(' L') + ' Z';
}
// une feuille (ou une plume) en amande, de la base b à la pointe p, large de l
function amande(b, p, l) { const dx = p[0] - b[0], dy = p[1] - b[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, vx = uy, vy = -ux;
  const Q = (s, t) => [b[0] + ux * L0 * s + vx * l * t, b[1] + uy * L0 * s + vy * l * t];
  return { d: `M${P(b)} C${P(Q(.22, .66))} ${P(Q(.72, .6))} ${P(p)} C${P(Q(.72, -.6))} ${P(Q(.22, -.66))} ${P(b)} Z`, Q }; }
// une feuille verte avec sa nervure
const feuille = (b, p, l, c = '#5DBB63', cf = '#3E9148', w = 6) => { const a = amande(b, p, l); return forme(a.d, c, ligne(`M${P(a.Q(.06, 0))} Q${P(a.Q(.5, .1))} ${P(a.Q(.9, 0))}`, 3.5, cf), w); };
// ne garder d'un dessin que ce qui tombe HORS d'une forme
let _hors = 0;
const hors = (d, dedans) => { const id = 'h21-' + (++_hors); return `<clipPath id="${id}"><path d="M-200,-200 H600 V600 H-200 Z ${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${dedans}</g>`; };
// La bête assise de dessins.js, avec des libertés (comme aux lots 04 et 06) : la tête peut pencher (penche), chaque bras se
// dessine à part (brasG, brasD), un objet se glisse devant le ventre (devant), le corps, la tête et le ventre peuvent changer.
const BRAS = 'M142,254 C118,268 116,304 132,316 C146,318 153,300 151,276 Z';
const patte = (c, bout, dedans = '') => forme(BRAS, c, (bout ? pave(100, 300, 70, 30, 0, bout) : '') + dedans);
function bete2(o) {
  const c = o.c, c2 = o.c2 || clair(c, .6), ty = o.ty ?? 138, trx = o.trx ?? 98, try_ = o.try ?? 84, ey = ty + (o.dy ?? 4), ec = o.ecart ?? 40;
  const tete = (o.oreilles || '') + forme(o.tete || dEll(200, ty, trx, try_), c, o.masque || '') + (o.sousVisage || '')
    + (o.sansVisage ? '' : yeux(200, ey, ec, o.r ?? 11, o.yeux) + joues(200, ey + (o.dj ?? 24), ec + (o.ej ?? 22), 13, 8, o.joue)) + (o.museau || '') + (o.surTete || '');
  return (o.fond || '') + (o.queue || '')
    + forme(o.corps || CORPS_BETE, c, (o.sansVentre ? '' : (o.ventre ?? ovale(200, 306, 42, 48, c2))) + (o.surCorps || ''))
    + (o.pieds ?? deux(() => ell(158, 358, 30, 17, o.pied || c)))
    + (o.devant || '')
    + (o.brasG ?? patte(o.bras || c)) + (o.brasD ?? miroir(patte(o.bras || c)))
    + (o.cou || '')
    + (o.penche ? tourne(tete, o.penche, 200, ty + try_ - 6) : tete)
    + (o.objet || '');
}
// l'œil d'une bête de profil, fermé de bonheur (un arc)
const oeilJoie = (x, y, r = 10, w = 5.5) => ligne(`M${n(x - r)},${n(y + 2)} Q${x},${n(y - r * 1.3)} ${n(x + r)},${n(y + 2)}`, w);
// un œil de profil avec de longs cils (vers l'arrière : s = -1 si la bête regarde à droite)
const oeilCils = (x, y, r = 10, s = -1) => oeil(x, y, r) + ligne(`M${n(x + s * r * .7)},${n(y - r * .8)} l${n(s * r * .55)},${n(-r * .7)} M${n(x + s * r * .15)},${n(y - r * 1.05)} l${n(s * r * .2)},${n(-r * .85)} M${n(x + s * r * 1)},${n(y - r * .3)} l${n(s * r * .75)},${n(-r * .35)}`, 3.5);

// ───────────────────────── LES INSÉPARABLES ─────────────────────────
// Deux petits perroquets verts à la tête orange et rouge, le bec ivoire crochu, un cercle blanc autour des yeux, serrés l'un
// contre l'autre sur une branche, joue contre joue : celle de gauche ferme les yeux de bonheur, celui de droite la tient
// par l'épaule avec son aile ; un petit cœur rouge flotte au-dessus d'eux.
ami('inseparables', () => { const v = '#62C84E', vF = '#3F9C3C', vC = '#B8EB8E', vS = '#8DD86C', or = '#FF8A3D', orC = '#FFBB80', rg = '#EE4A3A', rgC = '#FF8270',
    ivo = '#FFF1D2', ivoF = '#E5C99C', bleu = '#3F8FE0', bleuC = '#86BDF5', pa = '#AEB3C3', paF = '#7E8496', bois = '#9A6B3E', boisF = '#74502C', boisC = '#BC8C5A';
  const CORPS = 'M0,-80 C50,-80 76,-30 76,22 C76,72 44,102 0,102 C-44,102 -76,72 -76,22 C-76,-30 -50,-80 0,-80 Z';
  const AILE = 'M-56,-34 C-92,-2 -96,60 -70,106 C-46,98 -32,52 -34,-14 Z';
  const queue = forme('M-13,84 L-24,146 Q-12,158 0,150 Q12,158 24,146 L13,84 Z', v, tache('M-40,128 Q0,136 40,128 V200 H-40 Z', bleu) + ligne('M0,98 V148 M-9,100 L-14,140 M9,100 L14,140', 3, vF));
  const aile = forme(AILE, vF, ovale(-62, -8, 18, 30, v) + ligne('M-74,6 q8,6 18,4 M-76,24 q8,6 18,4', 3.5, vS) + ligne('M-84,58 q10,18 8,40 M-70,54 q10,20 6,44', 3.5, '#2E7A2E'));
  const corps = forme(CORPS, v, ovale(0, 42, 50, 56, vC) + ligne('M-26,10 q8,8 16,0 q8,8 16,0 q8,8 16,0 M-30,34 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 16,0 M-22,58 q8,8 16,0 q8,8 16,0 q8,8 16,0', 3.5, vS)
);
  // la tête (centrée sur 0,0) : le front rouge, la face orange, la gorge plus claire, le cercle blanc autour des yeux
  const tete = (typeYeux) => forme(dEll(0, 0, 62, 58), or, tache('M-70,-4 C-50,-40 50,-40 70,-4 L70,-70 L-70,-70 Z', rg) + tache('M-70,34 C-40,56 40,56 70,34 V70 H-70 Z', orC)
      + ligne('M-42,-36 Q-26,-50 -6,-52', 6, rgC))
    + circ(-25, -2, 15, '#fff', 3.5) + circ(25, -2, 15, '#fff', 3.5) + yeux(0, -2, 25, 8.5, typeYeux) + joues(0, 22, 44, 11, 7, '#F26A88')
    + path('M-15,8 C-15,-6 15,-6 15,8 C15,24 6,34 0,40 C-6,34 -15,24 -15,8 Z', ivo, 5) + ligne('M-6,4 Q0,0 6,4', 3, ivoF) + ligne('M-8,26 Q0,30 8,26', 3);
  const doigts = (x, y) => ell(x - 7, y, 7, 10, pa, 4) + ell(x + 7, y, 7, 10, pa, 4) + ligne(`M${x - 9},${y + 6} l-2,6 M${x + 5},${y + 6} l-2,6`, 3, paF);
  // un oiseau entier (sans la queue ni les pattes) : x, y le centre du corps ; a, l'inclinaison de la tête
  const oiseau1 = (x, y, a, typeYeux) => place(corps + aile + miroir(aile, 0) + tourne(place(tete(typeYeux), 0, -96), a, 0, -46), x, y);
  const branche = forme('M26,302 C120,294 280,294 374,304 Q382,316 372,328 C280,320 120,320 28,328 Q18,316 26,302 Z', bois,
      ligne('M60,312 h30 M130,316 h40 M226,312 h34 M300,318 h40', 3.5, boisF) + ligne('M40,306 C120,300 280,300 366,308', 4, boisC))
    + feuille([364, 306], [392, 262], 18) + feuille([44, 322], [14, 356], 14);
  return tourne(coeur(200, 44, 25, '#F0483E') + ligne('M186,30 q-7,5 -7,14', 4.5, '#FF9A90'), -8, 200, 44)
    + eclat(150, 30, 7, '#fff', 3) + eclat(252, 26, 6, '#fff', 3)
    + place(queue, 134, 214, 1, 14) + place(queue, 266, 214, 1, -14)
    + branche
    + oiseau1(266, 214, -15, 'rond')
    + oiseau1(134, 214, 17, 'joie')
    + doigts(112, 318) + doigts(154, 318) + doigts(246, 318) + doigts(288, 318); });

// ───────────────────────── LE HÉRON ─────────────────────────
// Gris cendré, debout dans l'eau sur une seule patte (l'autre repliée sous lui), son long cou blanc plié en S rayé de petits
// traits noirs, sa longue huppe noire qui flotte derrière la tête, son long bec jaune en poignard ; il attend, tranquille.
ami('heron', () => { const g = '#A9B6CA', gF = '#7C89A2', gC = '#CDD6E3', b = '#FBFBF8', bF = '#DCE2EC', noir = '#34303C', bec = '#FFC93A', becF = '#E39A1E',
    pa = '#D9A84C', paF = '#A87A2A', eau = '#8AD3F5', eauF = '#55AEE2', eauC = '#E2F6FF';
  const segC = [[[230, 206], [276, 186], [282, 150], [254, 126]], [[254, 126], [226, 102], [232, 76], [262, 64]]];
  const largC = t => 32 - 8 * t;
  const cou = forme(effile(segC, largC), b, meche(segC, largC, -.42, .22, .66, 4.5, noir, { 'stroke-dasharray': '9 15' }) + meche(segC, largC, .55, .1, .7, 3.5, bF));
  const segH1 = [[[236, 48], [214, 34], [190, 30], [160, 34]]], segH2 = [[[236, 56], [214, 50], [196, 54], [174, 64]]];
  const huppe = forme(effile(segH1, t => 9 - 6 * t), noir) + forme(effile(segH2, t => 8 - 5 * t), noir);
  const eauD = dEll(200, 368, 120, 20);
  return forme(eauD, eau, tache('M60,374 Q200,396 340,374 V400 H60 Z', eauF) + ligne('M110,366 q14,-6 28,0 M262,370 q14,-6 28,0', 4, eauC))
    // la patte sur laquelle il se tient, et l'autre repliée
    + baton('M198,262 L202,318 L198,368', 9, pa) + circ(202, 318, 7, pa, 4)
    + ell(198, 368, 30, 8, 'none', 4, { stroke: eauC }) + ell(198, 370, 50, 12, 'none', 3, { stroke: eauC, opacity: .7 })
    + baton('M214,266 L174,296 L204,312', 8, pa) + circ(174, 296, 6.5, pa, 4) + baton('M204,312 q10,2 12,10 M204,312 q4,8 0,16', 4, pa, 4)
    // le corps et l'aile
    + forme('M64,226 C62,186 110,160 170,158 C222,156 262,180 264,214 C266,248 236,272 190,276 C140,280 66,266 64,226 Z', g)
    + forme('M118,192 C160,172 226,178 252,206 C246,240 210,262 160,266 L34,264 C60,250 88,216 118,192 Z', gF,
      tache('M20,230 L104,230 C96,250 90,262 84,280 L20,280 Z', noir) + ligne('M150,200 q12,10 24,4 q12,10 24,4 M138,222 q12,10 24,4 q12,10 24,4 q12,10 24,4 M150,244 q12,10 24,4 q12,10 24,4', 3.5, gC)
      + ligne('M60,256 L104,248 M78,264 L116,256', 3.5, '#5A5670'))
    + cou
    // les longues plumes du jabot
    + path('M246,196 C262,222 262,252 250,282 L242,266 L236,286 L228,264 L220,278 C216,248 226,220 246,196 Z', b) + ligne('M240,222 q4,18 0,40 M232,230 q2,14 -2,30', 3.5, bF)
    + huppe
    + forme(dEll(270, 58, 40, 33), b, tache('M286,38 C268,32 246,34 228,44 L228,62 C244,52 262,46 282,46 Z', noir) + ovale(262, 74, 22, 10, bF))
    + path('M302,50 L394,70 L302,76 Z', bec, 6) + ligne('M306,64 L382,69', 3.5, becF) + ligne('M314,56 L350,62', 3.5, '#FFE48A')
    + oeil(284, 60, 9.5) + joue(268, 80) + ligne('M300,76 q-6,7 -14,5', 4)
    + eclat(334, 116, 7, '#fff', 3) + eclat(72, 150, 6, '#fff', 3); });

// ───────────────────────── LE MARTIN-PÊCHEUR ─────────────────────────
// Une grosse tête, le dos et les ailes bleu turquoise qui brillent (des points clairs), le ventre orange, une bande orange
// et une tache blanche sur la joue, la gorge blanche, de petites pattes rouges ; perché sur un roseau, il tient fièrement en
// travers de son long bec noir le petit poisson qu'il vient de pêcher (des gouttes volent encore).
ami('martin-pecheur', () => { const tu = '#1AA6CB', tuC = '#86E6F4', tuF = '#137EA6', bl = '#1F68B4', blF = '#164C88', blC = '#6FC7EE', or = '#F68B2C', orF = '#D46A16', orC = '#FFB86A',
    b = '#FDFBF7', bec = '#3A3540', becC = '#6B6475', pied = '#EA4A3C', ro = '#8CC64C', roF = '#5A9A30', roC = '#BDE586', po = '#A9CDEB', poF = '#6E9CCB', poC = '#E6F3FC', poQ = '#F2A33A';
  const poisson = place(path('M32,0 L58,-18 C52,-6 52,6 58,18 Z', poQ, 5) + forme('M-46,0 C-34,-22 8,-24 36,0 C8,24 -34,22 -46,0 Z', po, tache('M-50,3 C-20,16 10,16 40,3 V30 H-50 Z', poC) + ligne('M-6,-18 v36 M8,-16 v32 M20,-10 v20', 3.5, poF), 5)
    + path('M-16,-17 Q-8,-32 12,-28 Q10,-20 12,-14 Z', poF, 4) + rond(-30, -4, 5, T) + rond(-28, -6, 1.8, '#fff'), 324, 146, 1.3, 64);
  const TETE = dEll(206, 128, 74, 66);
  return feuille([204, 376], [80, 330], 22, ro, roF) + baton('M206,398 C204,372 202,346 198,312', 13, ro) + ligne('M198,340 h12 M201,372 h10', 3.5, roF)
    + feuille([206, 360], [330, 318], 24, roC, ro)
    // la queue courte, le corps orange au dos turquoise, l'aile tachetée
    + path('M144,300 L102,360 Q114,372 128,364 L162,312 Z', blF, 7) + ligne('M126,326 L114,350', 3.5, blC)
    + forme('M150,168 C212,158 264,190 264,242 C264,290 228,320 186,320 C146,320 120,292 120,248 C120,210 130,178 150,168 Z', or,
      tache('M96,150 H176 C160,200 146,260 150,330 H96 Z', tu) + ligne('M196,268 q8,8 16,0 M218,288 q8,8 16,0 M226,252 q8,8 16,0', 3.5, orF) + ovale(234, 224, 14, 26, orC, { opacity: .7 }))
    + forme('M152,198 C194,192 218,230 210,274 C202,310 164,334 112,350 C114,300 124,234 152,198 Z', bl,
      [[160, 222], [178, 218], [150, 244], [170, 242], [190, 238], [146, 270], [164, 266], [184, 262], [140, 296], [158, 292], [176, 288]].map(([x, y]) => rond(x, y, 4.2, blC)).join('')
      + ligne('M130,318 q14,-6 30,-20 M122,334 q16,-6 30,-18', 3.5, blF))
    // les petites pattes rouges serrées sur le roseau
    + ell(190, 322, 12, 8, pied, 4.5) + ell(208, 324, 11, 8, pied, 4.5) + ligne('M184,326 l-3,7 M195,327 l0,7 M210,328 l2,6', 3, '#B5332A')
    // la grosse tête : le dessus moucheté, la bande orange de la joue, la tache blanche du cou, la gorge blanche
    + forme(TETE, tu, [[166, 86], [190, 76], [216, 76], [242, 84], [178, 98], [204, 92], [230, 96], [156, 106], [258, 100]].map(([x, y]) => ligne(`M${x - 5},${y + 2} l10,-3`, 4, tuC)).join('')
      + tache('M290,108 C250,100 196,112 146,126 L144,152 C196,150 250,150 292,148 Z', or) + ligne('M170,126 C200,118 240,112 272,112', 4, orC)
      + ovale(146, 152, 18, 24, b) + tache('M216,172 C248,168 274,158 292,140 L300,220 L206,220 Z', b))
    + poisson
    + path('M268,116 C312,120 360,128 396,138 C360,143 312,148 270,152 Z', bec, 7) + ligne('M278,135 L386,139', 3.5, becC) + ligne('M288,124 L334,129', 4, becC)
    + oeil(236, 124, 11) + joue(222, 152) + ligne('M270,150 q-8,8 -18,6', 4)
    + goutte(370, 196, 5.5, 30) + goutte(300, 222, 4.5, -20) + eclat(156, 46, 7, '#fff', 3) + eclat(372, 92, 6, '#fff', 3); });

// ───────────────────────── LA RAINETTE ─────────────────────────
// Une petite grenouille des arbres vert vif : ses yeux sont posés sur deux gros ronds rouges, ses flancs sont bleus rayés de
// jaune, ses doigts orange finissent en ventouses rondes. D'une main et d'un pied elle s'accroche à une tige, l'autre pied
// posé sur une feuille, et de l'autre main elle nous fait coucou.
ami('rainette', () => { const v = '#5CD23E', vF = '#3CA52A', vC = '#A9EE7E', cr = '#FFF6D8', crF = '#E8DCA8', rg = '#F2402E', rgF = '#C42A22', rgC = '#FF8A78',
    or = '#FF9A2A', orF = '#DC7410', bl = '#3B78DC', ja = '#FFE04A', ti = '#8AC64E', tiF = '#5C9A32', tiC = '#C2E890';
  // une main ou un pied : la paume, quatre doigts écartés au bout orange (ventouses) ; a : l'angle (0 = doigts vers le haut)
  const main = (x, y, a, k = 1, ecart = 1) => tourne(place([-48, -16, 16, 48].map(d => { const r = d * ecart * Math.PI / 180, ex = n(24 * Math.sin(r)), ey = n(-24 * Math.cos(r));
      return ligne(`M0,0 L${ex},${ey}`, 15, T) + ligne(`M0,0 L${ex},${ey}`, 7, v); }).join('') + circ(0, 0, 10, v, 5)
      + [-48, -16, 16, 48].map(d => { const r = d * ecart * Math.PI / 180; return circ(26 * Math.sin(r), -26 * Math.cos(r), 6.5, or, 4) + rond(26 * Math.sin(r) - 2, -26 * Math.cos(r) - 2, 1.8, '#fff', { opacity: .8 }); }).join(''), x, y, k), a, x, y);
  const CORPS = 'M196,168 C242,168 268,206 264,250 C260,292 230,314 196,314 C162,314 132,292 128,250 C124,206 150,168 196,168 Z';
  const TETE = 'M196,74 C264,74 298,102 298,136 C298,170 260,192 196,192 C132,192 94,170 94,136 C94,102 128,74 196,74 Z';
  const oeilR = x => circ(x, 84, 31, rg) + tache(`M${x - 28},${96} Q${x},${120} ${x + 28},${96} L${x + 34},${118} L${x - 34},${118} Z`, v) + ligne(`M${x - 28},${96} Q${x},${116} ${x + 28},${96}`, 4.5)
    + ligne(`M${x - 16},${64} Q${x - 4},${56} ${x + 10},${58}`, 4.5, rgC) + rond(x + 2, 82, 12.5, T) + rond(x + 6.5, 77, 4.6, '#fff') + rond(x - 2.5, 86.5, 2.2, '#fff');
  return feuille([300, 372], [70, 352], 40, '#6CC04A', '#3E9148') + baton('M300,398 C306,300 302,180 286,40', 15, ti) + ligne('M297,330 h14 M300,230 h14 M294,130 h13', 4, tiF)
    + ligne('M296,370 C300,290 300,200 288,80', 4, tiC) + feuille([288, 60], [348, 16], 22, '#6CC04A', '#3E9148')
    // le pied gauche sur la feuille, la jambe droite repliée, le pied droit sur la tige
    + tuyau('M152,282 C110,292 100,322 128,342', 26, v) + main(134, 350, -84, .9, 1.1)
    + tuyau('M240,282 C282,288 298,306 292,330', 26, v) + main(298, 338, 70, .85, .9)
    + forme(CORPS, v, ovale(196, 262, 46, 50, cr) + ligne('M176,240 q20,8 40,0 M178,264 q18,8 36,0 M184,288 q12,6 24,0', 3.5, crF)
      + ovale(134, 250, 18, 36, bl) + ovale(258, 250, 18, 36, bl) + ligne('M128,236 l14,4 M126,256 l16,2 M130,276 l14,0 M264,236 l-14,4 M266,256 l-16,2 M262,276 l-14,0', 5, ja))
    // le bras qui s'accroche à la tige, le bras qui fait coucou
    + tuyau('M240,204 C266,196 282,176 290,154', 18, v) + main(292, 148, 10, .85, .95)
    + tuyau('M152,206 C118,200 98,178 90,150', 18, v) + main(88, 138, -14, 1, 1.15)
    + forme(TETE, v, tache('M90,150 C140,190 252,190 302,150 V200 H90 Z', vC))
    + oeilR(148) + oeilR(244)
    + rond(186, 126, 3.2, T) + rond(206, 126, 3.2, T) + joues(196, 150, 62, 14, 8)
    + ligne('M140,146 Q196,186 252,146', 6) + path('M188,163 Q196,176 206,163 Q197,168 188,163 Z', '#F77E93', 3)
    + ligne('M60,110 q-10,-8 -8,-22 M74,98 q-6,-12 0,-26', 4.5) + eclat(232, 30, 7, '#fff', 3) + eclat(60, 236, 6, '#fff', 3); });

// un contour tout en bosses (un plumage duveteux) : nb arcs autour d'une ellipse (comme au lot 02)
const bosses = (cx, cy, rx, ry, nb, gonfle = .62, a0 = 0) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = a0 + i * 2 * Math.PI / nb, x = n(cx + rx * Math.cos(a)), y = n(cy + ry * Math.sin(a));
    if (!i) d = `M${x},${y}`; else { const b = a0 + (i - 1) * 2 * Math.PI / nb, r = n(Math.hypot(rx * Math.cos(a) - rx * Math.cos(b), ry * Math.sin(a) - ry * Math.sin(b)) * gonfle); d += ` A${r},${r} 0 0 1 ${x},${y}`; } }
  return d + ' Z'; };

// tout ce qui est au-delà du point t d'une courbe (pour colorer le bout d'une queue, découpé dans sa forme)
function auBout(segs, larg, t) {
  const { pts, N } = leLong(segs, larg), i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, [x, y] = pts[i];
  return `M${n(x - uy * 300)},${n(y + ux * 300)} L${n(x + uy * 300)},${n(y - ux * 300)} L${n(x + uy * 300 + ux * 400)},${n(y - ux * 300 + uy * 400)} L${n(x - uy * 300 + ux * 400)},${n(y + ux * 300 + uy * 400)} Z`;
}
// un contour tout en poils : nb petites mèches pointues autour d'une ellipse, couchées vers l'arrière (« sens »)
const poilu = (cx, cy, rx, ry, nb, h, sens = 1) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = i * 2 * Math.PI / nb, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a);
    if (!i) d = `M${n(x)},${n(y)}`; else { const m = a - sens * Math.PI / nb * .3, tx = cx + (rx + h) * Math.cos(m), ty = cy + (ry + h) * Math.sin(m), m2 = a - Math.PI / nb, cx2 = cx + (rx + h * .2) * Math.cos(m2), cy2 = cy + (ry + h * .2) * Math.sin(m2);
      d += ` Q${n(cx2)},${n(cy2)} ${n(tx)},${n(ty)} L${n(x)},${n(y)}`; } }
  return d + ' Z'; };

// ───────────────────────── L'AUTRUCHE ─────────────────────────
// Un gros corps de plumes noires tout ébouriffé, de grandes plumes blanches au bout des ailes et à la queue, un très long cou
// rose, une petite tête rose à la houppette, de grands yeux aux longs cils, un large bec plat ; sur ses deux longues pattes
// roses aux gros doigts, elle danse : une patte levée, toute coquette.
ami('autruche', () => { const nr = '#3A3440', nrC = '#5E5868', b = '#FDFBF7', bF = '#D5D1DF', ro = '#F6A6B8', roF = '#DC7E97', roC = '#FFD3DD', bec = '#F6D2AA', becF = '#C99A6E', ongle = '#5A5060';
  // une grande plume blanche toute frisée, de la base b0 à la pointe p (l : sa largeur, k : sa courbure)
  const plume = (b0, p, l, k = .18) => { const dx = p[0] - b0[0], dy = p[1] - b0[1], segs = [[b0, [b0[0] + dx / 3 - dy * k, b0[1] + dy / 3 + dx * k], [b0[0] + dx * 2 / 3 - dy * k, b0[1] + dy * 2 / 3 + dx * k], p]];
    const larg = t => l * (.3 + .7 * Math.sin(Math.PI * (.1 + .75 * t)));
    return forme(touffue(segs, larg, 4, .66), b, meche(segs, larg, 0, .04, .9, 3.5, bF) + meche(segs, larg, .45, .25, .85, 3, bF) + meche(segs, larg, -.45, .25, .85, 3, bF)); };
  // un pied : la cheville en (0,0), le gros doigt et le petit doigt vers +x
  const pied = (x, y, a = 0) => place(path('M-4,-14 C8,-20 22,-20 28,-14 Q34,-8 28,-4 C20,-4 8,0 0,4 Z', ro, 5) + path('M-10,-6 C10,-8 32,-8 44,-4 Q52,2 44,8 C28,10 6,10 -12,8 Q-18,0 -10,-6 Z', ro, 6)
    + path('M44,-4 Q58,0 46,9 Z', ongle, 4) + path('M28,-14 Q38,-12 30,-4 Z', ongle, 3.5) + ligne('M8,0 h20', 3, roF), x, y, 1, a);
  const segN = [[[256, 200], [292, 168], [268, 128], [292, 96]]], largN = t => 32 - 9 * t;
  const CORPS = bosses(176, 230, 102, 62, 18, .55);
  return plume([104, 200], [34, 120], 40) + plume([112, 192], [76, 90], 40) + plume([100, 214], [26, 178], 34)
    // la patte d'appui et la patte levée
    + tuyau('M158,282 L148,330', 24, ro) + tuyau('M148,330 L162,382', 15, ro) + circ(148, 330, 12, ro, 5) + pied(160, 384)
    + tuyau('M214,282 L252,312', 24, ro) + tuyau('M252,312 L240,350', 15, ro) + circ(252, 312, 12, ro, 5) + pied(240, 350, 52)
    + forme(effile(segN, largN), ro, travers(segN, largN, [.25, .45, .65], .7, 3, roF) + meche(segN, largN, .5, .05, .95, 4, roC))
    + forme(CORPS, nr, ligne('M120,212 q10,10 20,0 q10,10 20,0 q10,10 20,0 M150,240 q10,10 20,0 q10,10 20,0 q10,10 20,0 q10,10 20,0 M110,264 q10,10 20,0 q10,10 20,0 M216,214 q10,10 20,0 q10,10 20,0', 3.5, nrC)
      + ligne('M120,188 Q160,170 210,172', 6, nrC))
    // le col de plumes noires au bas du cou
    + path('M236,190 q4,-14 16,-10 q4,-14 18,-6 q10,-8 16,6 q12,2 8,16 q8,12 -4,20 q-6,12 -20,6 q-12,8 -22,-4 q-14,0 -12,-14 Z', nr) + ligne('M252,198 q8,6 16,0', 3.5, nrC)
    // l'aile : noire, ses grandes plumes blanches en éventail
    + plume([148, 250], [62, 292], 34) + plume([164, 262], [104, 318], 32) + plume([140, 236], [52, 252], 30)
    + forme('M238,214 C226,248 196,268 152,268 C134,268 124,256 130,242 C146,222 190,206 238,214 Z', nr, ligne('M150,252 q10,8 20,0 q10,8 20,0 q10,8 20,0', 3.5, nrC))
    // la petite tête rose à la houppette, les grands yeux aux longs cils, le large bec plat
    + ligne('M296,34 q-6,-14 4,-22 M306,32 q2,-16 14,-18 M288,38 q-12,-8 -10,-20', 4)
    + forme(dEll(300, 66, 42, 36), ro, ligne('M270,44 Q284,34 300,32', 5, roC))
    + yeux(298, 60, 17, 10, 'cils') + ovale(268, 84, 10, 6.5, '#EE6A8C', { opacity: .85 })
    + path('M284,80 C298,72 336,72 358,82 C356,96 326,102 296,98 C286,96 282,88 284,80 Z', bec, 5.5) + ligne('M290,88 Q322,96 354,84', 3.5, becF) + rond(334, 79, 2.4, becF)
    + ligne('M300,362 q12,-4 16,-16 M296,380 q16,0 26,-12', 4) + eclat(356, 140, 8, '#fff', 3) + eclat(62, 64, 6, '#fff', 3); });

// ───────────────────────── LE PÉLICAN ─────────────────────────
// Tout blanc, le bout des ailes noir, une petite houppe sur la nuque ; son énorme bec jaune orangé porte une grande poche
// pleine, d'où dépasse la queue frétillante d'un poisson. Il ferme les yeux, ravi de son repas, sur ses grosses pattes palmées.
ami('pelican', () => { const b = '#FDFBF7', bF = '#DCE1EC', nr = '#3A3540', bec = '#FFC93A', becF = '#E59A22', becC = '#FFE68A', po = '#FF9F3A', poF = '#DD7A1E', poC = '#FFC783',
    pi = '#FF9A3A', piF = '#D9741A', pf = '#7FB4E8', pfF = '#4F86C6';
  const palme = (x, y) => path(`M${x - 12},${y - 8} L${x + 28},${y - 6} Q${x + 42},${y + 2} ${x + 32},${y + 12} Q${x + 26},${y + 6} ${x + 20},${y + 13} Q${x + 12},${y + 7} ${x + 6},${y + 13} Q${x - 2},${y + 8} ${x - 10},${y + 12} Q${x - 22},${y + 4} ${x - 12},${y - 8} Z`, pi, 6)
    + ligne(`M${x - 2},${y - 2} L${x + 18},${y + 8} M${x - 2},${y - 2} L${x + 4},${y + 10}`, 3, piF);
  const segN = [[[228, 214], [270, 196], [246, 150], [254, 122]]], largN = t => 38 - 6 * t;
  // la queue du poisson qui dépasse du bec
  const queuePoisson = place(forme('M-8,10 C-6,-4 -4,-14 0,-24 C4,-14 6,-4 8,10 Z', pf, ligne('M0,-18 V8', 3, pfF), 5) + path('M0,-22 C-10,-30 -22,-40 -20,-52 C-10,-48 -2,-40 0,-34 C2,-40 10,-48 20,-52 C22,-40 10,-30 0,-22 Z', pf, 5)
    + ligne('M-12,-42 l6,10 M12,-42 l-6,10', 3, pfF), 334, 118, 1.25, 24);
  return tuyau('M156,326 L152,366', 12, pi) + palme(152, 370) + tuyau('M206,328 L212,368', 12, pi) + palme(212, 372)
    + path('M82,250 L28,262 L44,274 L30,292 L88,286 Z', b)
    + forme('M66,266 C62,212 108,176 174,174 C234,172 272,204 278,250 C284,302 242,334 180,336 C112,338 70,312 66,266 Z', b, ligne('M210,300 q10,8 20,0 M232,278 q10,8 20,0 M196,318 q10,6 20,0', 3.5, bF))
    + forme('M122,212 C170,194 238,204 252,240 C244,278 200,298 150,298 L40,292 C68,276 92,234 122,212 Z', b,
      tache('M20,250 L104,250 C98,268 92,284 88,300 L20,300 Z', nr) + ligne('M150,220 q12,10 24,4 q12,10 24,4 M134,244 q12,10 24,4 q12,10 24,4 q12,10 24,4 M140,268 q12,10 24,4 q12,10 24,4', 3.5, bF)
      + ligne('M58,282 L104,272 M76,290 L116,282', 3.5, '#5A5670'))
    + forme(effile(segN, largN), b, meche(segN, largN, .5, .1, .9, 3.5, bF))
    + path('M218,86 q-24,-4 -32,-20 q16,-2 28,6 q-12,-14 -8,-28 q14,8 20,26 Z', b, 6)
    + forme(dEll(258, 104, 46, 42), b, ovale(244, 130, 28, 12, bF))
    + queuePoisson
    // la poche pleine, puis le dessus du bec
    + path('M290,118 C296,180 326,222 356,216 C380,210 394,182 390,156 C358,140 324,128 290,118 Z', po, 7)
    + ligne('M306,158 Q332,190 360,196 M300,138 Q326,170 372,180', 3.5, poF) + ligne('M318,200 q14,8 28,4', 5, poC)
    + path('M286,90 C324,96 366,118 394,144 Q402,158 388,158 C356,140 322,128 288,122 Z', bec, 7) + ligne('M298,104 C330,110 360,126 384,144', 3.5, becF) + ligne('M300,96 L336,104', 4, becC)
    + oeilJoie(268, 96, 10) + joue(254, 118) + ligne('M286,122 q-8,8 -18,6', 4)
    + goutte(370, 80, 6, 20) + goutte(392, 104, 4.5, 40) + ligne('M300,62 q-8,-6 -6,-16 M312,56 q-2,-10 6,-16', 4)
    + eclat(60, 200, 7, '#fff', 3) + eclat(184, 140, 6, '#fff', 3); });

// ───────────────────────── LE DROMADAIRE ─────────────────────────
// De profil, couleur de sable, UNE seule grosse bosse ; un tapis de selle rouge brodé de jaune, à pompons de toutes les
// couleurs, posé autour de la bosse ; un long cou, une tête aux paupières lourdes et aux très longs cils, de grosses lèvres
// qui mâchonnent un brin d'herbe ; il marche tranquillement, une patte avant levée.
ami('dromadaire', () => { const s = '#E6B673', sF = '#B98445', sC = '#F6DAAA', sS = '#CF9F5C', br = '#8A5A30', brF = '#6A4220', rg = '#E0403A', rgF = '#B02A2A', or = '#FFD23F',
    bl = '#3F8FE0', vt = '#3FA65A', ro = '#F27CA8', sab = '#7A5A40';
  const jambe = (d, c) => tuyau(d, 24, c);
  const pied = (x, y, c) => path(`M${x - 18},${y - 4} Q${x},${y - 14} ${x + 20},${y - 4} Q${x + 24},${y + 8} ${x + 12},${y + 8} L${x - 14},${y + 8} Q${x - 24},${y + 6} ${x - 18},${y - 4} Z`, c, 6) + ligne(`M${x + 2},${y - 4} v10`, 3, sab);
  const genou = (x, y) => ovale(x, y, 9, 7, sF);
  const segN = [[[258, 212], [300, 226], [322, 196], [318, 156]], [[318, 156], [316, 128], [318, 108], [326, 94]]], largN = t => 56 - 20 * t;
  const CORPS = 'M52,222 C50,186 76,170 106,170 C112,118 150,88 186,88 C226,88 252,120 258,170 L262,170 C286,172 300,198 298,228 C296,262 270,284 236,286 L104,286 C70,284 54,258 52,222 Z';
  const TAPIS = 'M100,172 C112,150 146,136 186,134 C228,134 256,150 268,172 L276,240 Q186,256 96,240 Z';
  const TETE = 'M302,74 C304,50 326,38 350,42 C372,46 386,62 392,82 C398,100 396,118 382,124 C368,130 346,126 330,118 C312,110 300,94 302,74 Z';
  const pompons = [[104, 248, or], [134, 254, bl], [164, 258, vt], [194, 258, ro], [224, 256, or], [252, 252, bl], [276, 246, vt]].map(([x, y, c]) => ligne(`M${x},${y - 10} v6`, 3) + circ(x, y + 4, 8.5, c, 4.5)).join('');
  // l'œil doux : la paupière lourde (couleur du pelage) et les très longs cils
  const oeilDoux = (x, y, r) => rond(x, y, r, T) + rond(x + r * .3, y + r * .24, r * .3, '#fff') + rond(x - r * .38, y + r * .52, r * .15, '#fff')
    + tache(`M${n(x - r - 3)},${n(y - r * .2)} Q${x},${n(y - r * .9)} ${n(x + r + 3)},${n(y - r * .2)} L${n(x + r + 3)},${n(y - r - 5)} L${n(x - r - 3)},${n(y - r - 5)} Z`, s)
    + ligne(`M${n(x - r - 2)},${n(y - r * .2)} Q${x},${n(y - r * .9)} ${n(x + r + 2)},${n(y - r * .2)}`, 4.5)
    + ligne(`M${n(x - r * .2)},${n(y - r * .62)} l-4,-12 M${n(x - r * .7)},${n(y - r * .5)} l-10,-9 M${n(x + r * .3)},${n(y - r * .62)} l2,-12 M${n(x - r)},${n(y - r * .3)} l-12,-4`, 3.5);
  return place(tuyau('M56,208 C40,228 36,252 42,274', 7, s) + path('M42,268 C30,278 30,300 42,306 C54,300 56,280 46,268 Z', br, 5)
    // les pattes du fond, un peu plus sombres
    + jambe('M96,270 L110,372', sS) + pied(112, 380, sS) + genou(103, 322)
    + jambe('M236,272 L228,372', sS) + pied(228, 380, sS) + genou(232, 322)
    + forme(CORPS, s, tache('M60,250 Q180,300 296,248 V300 H60 Z', sC) + ligne('M140,104 q20,-12 40,-12', 6, sC) + ligne('M70,236 q6,8 4,18 M284,236 q-4,8 0,18', 3.5, sF))
    + forme(TAPIS, rg, tache('M90,226 Q186,244 282,226 V260 H90 Z', or) + ligne('M94,226 Q186,244 282,226', 4) + tache('M100,160 C130,142 240,142 270,164 L272,172 C240,152 130,152 98,170 Z', or)
      + [[146, 196], [186, 192], [226, 196]].map(([x, y]) => path(`M${x},${y - 12} l10,12 l-10,12 l-10,-12 Z`, or, 3.5) + rond(x, y, 3, rgF)).join(''))
    + pompons
    // les pattes de devant (celle-ci levée) et de derrière
    + jambe('M122,272 L102,374', s) + pied(102, 382, s) + genou(112, 322)
    + jambe('M262,270 L286,374', s) + pied(290, 382, s) + genou(274, 322)
    // le long cou à la gorge poilue, la tête
    + forme(effile(segN, largN), s, meche(segN, largN, -.62, .12, .7, 6, sS) + meche(segN, largN, .5, .1, .9, 4, sC))
    + echelle(path('M318,50 q-6,-12 4,-18 q4,-10 14,-6 q8,-8 16,2 q10,0 8,12 Z', br, 5)
    + path('M310,64 C298,52 294,40 300,32 C312,36 318,48 318,60 Z', s, 5)
    + forme(TETE, s, tache('M340,104 C356,98 378,96 400,100 V140 H330 Z', sC) + ligne('M314,60 q12,-12 30,-14', 5, sC))
    + oeilDoux(338, 74, 9.5) + joue(334, 98)
    + path('M352,118 C356,132 378,136 388,124 C380,120 364,118 352,118 Z', sC, 5) + ligne('M352,118 Q372,122 390,114', 4.5)
    + ligne('M378,84 q8,0 10,8', 4)
    + tuyau('M384,118 C394,110 400,100 404,88', 4, vt) + path('M398,98 q14,-6 18,4 q-10,6 -18,-4 Z', vt, 3.5) + path('M402,90 q-6,-14 4,-18 q6,8 -4,18 Z', vt, 3.5), 1.24, 322, 100)
    + eclat(64, 120, 7, '#fff', 3) + eclat(276, 30, 6, '#fff', 3), -22, 0); });

// ───────────────────────── LE COLIBRI ─────────────────────────
// Tout petit et vert émeraude, la gorge rouge rubis qui brille, une tache blanche derrière l'œil ; il vole sur place devant une
// fleur rose, ses deux ailes battent si vite qu'on voit leurs traces, et il plonge son très long bec fin dans la fleur.
ami('colibri', () => { const v = '#2DB874', vF = '#1E8A56', vC = '#86E8B2', ru = '#E8336B', ruC = '#FF8AB0', ve = '#EAF8EF', veF = '#C6E8D2', bec = '#3A3540',
    ai = '#CFF3E2', aiF = '#8CCFB4', fl = '#FF5E8E', flF = '#D93A6A', flC = '#FFB3CB', flI = '#FFD6E2', fj = '#FFD23F', ti = '#5DBB63', tiF = '#3E9148';
  const aile = (b0, p, l) => { const a = amande(b0, p, l); return forme(a.d, ai, ligne(`M${P(a.Q(.1, 0))} L${P(a.Q(.85, 0))}`, 3.5, aiF) + ligne(`M${P(a.Q(.35, .2))} L${P(a.Q(.6, .5))} M${P(a.Q(.55, .15))} L${P(a.Q(.8, .3))}`, 3, aiF)); };
  const CORPS = 'M188,152 C210,194 188,246 146,268 C108,288 70,278 72,242 C74,204 108,172 144,156 Z';
  // la fleur en trompette, ouverte vers le colibri : le tube, la corolle festonnée, l'étoile du cœur
  const COROLLE = bosses(300, 176, 26, 50, 5, .62, -Math.PI / 2);
  const fleur = baton('M354,204 C370,250 366,320 354,398', 9, ti) + feuille([362, 300], [398, 252], 20, ti, tiF) + feuille([358, 346], [316, 312], 18, ti, tiF)
    + forme('M302,148 C326,152 344,166 360,186 C362,198 356,208 346,210 C330,200 316,198 300,204 Z', fl, ligne('M314,172 C330,176 342,186 352,198', 4, flC))
    + path('M346,184 C356,176 368,180 370,192 C372,206 362,214 350,212 Z', ti, 5) + ligne('M356,190 l8,-6 M358,204 l10,2', 3, tiF)
    + tourne(forme(COROLLE, fl, ovale(296, 176, 14, 30, flI) + ligne('M296,176 L292,136 M296,176 L276,160 M296,176 L276,196 M296,176 L292,216 M296,176 L316,176', 3.5, flF)), -14, 300, 176);
  return fleur
    // la queue en éventail, l'aile du fond, le très long bec fin
    + path('M88,258 L30,298 Q36,310 48,308 L42,324 Q56,330 64,318 L72,334 Q86,334 88,320 L106,272 Z', vF, 6) + ligne('M52,306 l30,-36 M70,320 l20,-40', 3, '#156A42')
    + aile([150, 186], [104, 22], 30) + ligne('M80,44 q-14,20 -10,44 M68,34 q-20,28 -14,60', 4)
    + path('M212,128 L300,172 L210,142 Z', bec, 4) + ligne('M222,134 L262,153', 2.5, '#77707F')
    // le corps vert au ventre clair, la tête, la gorge rubis
    + forme(CORPS, v, tache('M198,198 C188,248 148,280 98,284 L158,298 L218,258 Z', ve) + ligne('M128,262 q8,6 16,0 M148,248 q8,6 16,0', 3.5, veF) + ligne('M104,200 Q128,176 154,170', 5, vC)
      + tache('M150,160 L214,150 C214,180 206,200 194,214 C176,206 160,188 150,160 Z', ru))
    + ligne('M128,272 l-4,10 M138,270 l-2,10', 4)
    + forme(dEll(172, 126, 48, 46), v, tache('M216,134 L230,200 L130,200 C150,176 184,152 216,134 Z', ru) + ligne('M138,100 Q152,84 174,82', 6, vC)
      + [[200, 156], [188, 166], [204, 170], [176, 176], [192, 180]].map(([x, y]) => ligne(`M${x - 4},${y} q4,4 8,0`, 2.6, ruC)).join(''))
    + aile([156, 192], [14, 130], 30) + ligne('M12,158 q-12,-14 -10,-34 M4,174 q-20,-20 -16,-52', 4)
    + ovale(162, 124, 7, 5, '#fff') + oeil(186, 116, 10.5) + joue(200, 134)
    + eclat(250, 84, 8, '#fff', 3) + eclat(232, 254, 6, '#fff', 3) + rond(262, 128, 3, fj) + rond(276, 112, 2.5, fj); });

// ───────────────────────── LE PANDA ROUX ─────────────────────────
// Roux vif, la tête ronde aux grosses joues blanches en touffes, le museau blanc, deux taches blanches au-dessus des yeux et
// deux traits roux foncé qui coulent des yeux comme des larmes ; les oreilles blanches, le ventre et les pattes brun très foncé,
// une énorme queue rousse à anneaux clairs dressée derrière lui. Il nous fait coucou d'une patte.
ami('panda-roux', () => { const c = '#D9582A', f = '#A63E1C', cl = '#F2894A', b = '#FFF8EE', bF = '#EADBC8', br = '#4A2A24', brC = '#7A4E3E', an = '#F7BE86', nz = '#33221E';
  const segQ = [[[244, 344], [300, 362], [352, 334], [352, 272]], [[352, 272], [352, 232], [338, 206], [316, 194]]];
  const largQ = t => 50 + 16 * Math.sin(t * Math.PI);
  const QT = touffue(segQ, largQ, 6, .6);
  const queue = path(QT, c) + decoupe(QT, [.16, .36, .56, .76].map(t => tache(anneau(segQ, largQ, t, t + .1), an)).join('') + tache(auBout(segQ, largQ, .93), f)
    + meche(segQ, largQ, .3, .02, .9, 3.5, f)) + path(QT, 'none');
  const TETE = 'M200,62 C260,62 300,96 304,140 C306,156 302,168 296,178 Q314,190 324,210 Q302,206 288,210 C270,226 236,234 200,234 C164,234 130,226 112,210 Q98,206 76,210 Q86,190 104,178 C98,168 94,156 96,140 C100,96 140,62 200,62 Z';
  const oreille = () => forme('M110,100 C96,74 98,42 114,26 C142,30 164,52 172,80 Z', b, tache('M118,86 C110,68 112,50 122,42 C138,48 150,62 156,78 Z', f));
  const brasLeve = tuyau('M152,254 C118,244 98,218 96,190', 26, br) + ell(94, 178, 18, 17, br, 6) + ligne('M84,168 l-2,-7 M94,164 v-8 M104,168 l2,-7', 3.5, brC);
  return bete2({ c, c2: br, ty: 146, dy: 0, ecart: 42, penche: -5,
    queue,
    ventre: ovale(200, 304, 44, 54, br) + ligne('M168,276 q8,6 16,0 M200,286 q8,6 16,0 M178,316 q8,6 16,0', 3.5, brC),
    surCorps: tache('M150,216 Q200,240 250,216 L246,240 Q200,262 154,240 Z', cl),
    pieds: deux(() => ell(158, 358, 30, 17, br) + ligne('M148,352 v9 M160,353 v10', 3, brC)),
    brasG: brasLeve, brasD: miroir(patte(br)),
    oreilles: deux(oreille),
    tete: TETE,
    masque: deux(() => tache('M70,214 C92,180 124,168 146,174 C160,180 166,196 166,214 L166,244 L70,244 Z', b)) + ovale(200, 198, 36, 30, b)
      + ovale(160, 116, 16, 10, b) + ovale(240, 116, 16, 10, b) + deux(() => ligne('M162,162 C167,180 170,198 170,218', 6.5, f))
      + ligne('M150,82 Q176,70 204,70', 6, cl) + ligne('M188,96 q12,-6 24,0', 4, f),
    museau: path('M186,178 h28 q5,0 2,6 l-12,11 q-4,3 -8,0 l-12,-11 q-3,-6 2,-6 Z', nz, 4) + rond(194, 182, 2.8, '#fff', { opacity: .7 })
      + ligne('M200,194 v6', 4) + bouche(200, 200, 'chat', 1) + [[176, 204], [186, 212], [224, 204], [214, 212]].map(([x, y]) => rond(x, y, 2.2, bF)).join(''),
    objet: ligne('M66,160 q-10,-8 -8,-22 M78,146 q-6,-12 0,-24', 4) + eclat(300, 52, 7, '#fff', 3) + eclat(64, 270, 6, '#fff', 3) }); });

// ───────────────────────── LE QUOKKA ─────────────────────────
// Un petit marsupial tout rond, brun-beige, aux petites oreilles rondes, aux grosses joues rebondies, le museau crème et le petit
// nez sombre, et surtout un IMMENSE sourire ; assis sur ses grands pieds de petit kangourou, il serre contre lui une feuille
// qu'il a déjà croquée.
ami('quokka', () => { const c = '#B88E62', f = '#8C6642', cl = '#D8B78C', cr = '#F4E5CA', crF = '#DCC4A0', nz = '#3A2A24', ro = '#EDB0A2', vt = '#5DBB63', vtF = '#3E9148';
  const TETE = 'M200,60 C262,60 302,96 302,140 C302,156 310,170 306,188 C300,212 260,226 200,226 C140,226 100,212 94,188 C90,170 98,156 98,140 C98,96 138,60 200,60 Z';
  const FEUILLE = amande([196, 306], [214, 198], 40), CROC = dEll(229, 226, 12, 12);
  const feuilleCroquee = hors(CROC, forme(FEUILLE.d, vt, ligne(`M${P(FEUILLE.Q(.05, 0))} Q${P(FEUILLE.Q(.5, .1))} ${P(FEUILLE.Q(.92, 0))}`, 3.5, vtF) + ligne(`M${P(FEUILLE.Q(.4, .05))} L${P(FEUILLE.Q(.55, .5))} M${P(FEUILLE.Q(.6, .05))} L${P(FEUILLE.Q(.72, -.45))}`, 3, vtF)))
    + decoupe(FEUILLE.d, path(CROC, 'none', 10));
  const bras = () => tuyau('M148,246 C146,266 158,276 178,274', 20, c) + circ(180, 270, 12, c, 5) + ligne('M174,262 l2,6 M182,260 l2,6', 3, f);
  return bete2({ c, c2: cr, ty: 142, ecart: 40, dy: -6, r: 10.5,
    fond: forme(effile([[[236, 334], [290, 356], [334, 348], [352, 312]]], t => 30 - 22 * t), c, ligne('M262,352 q30,4 60,-14', 3.5, f)),
    ventre: ovale(200, 310, 44, 50, cr) + ligne('M170,320 Q200,334 230,320', 4, crF) + ligne('M184,296 q8,6 16,0', 3.5, crF),
    pieds: deux(() => tourne(ell(150, 360, 42, 15, c), -10, 150, 360) + ligne('M112,358 l-2,8 M120,361 l-1,8', 3, f)),
    devant: feuilleCroquee,
    brasG: bras(), brasD: miroir(bras()),
    oreilles: deux(() => tourne(forme(dEll(128, 70, 24, 30), c, ovale(130, 74, 12, 17, ro)), -18, 128, 70)),
    tete: TETE,
    masque: ovale(200, 184, 58, 36, cr) + ligne('M176,74 q10,-12 24,-10 M200,72 q8,-10 20,-6', 4.5, f) + ligne('M110,180 q-6,10 -2,22 M290,180 q6,10 2,22', 4, f)
      + ligne('M136,96 Q156,80 180,78', 6, cl),
    museau: path('M186,156 h28 q6,0 2,7 l-11,10 q-5,4 -10,0 l-11,-10 q-4,-7 2,-7 Z', nz, 4) + rond(194, 160, 3, '#fff', { opacity: .7 }) + ligne('M200,173 v6', 4)
      + path('M150,180 Q200,200 250,180 Q246,222 200,224 Q154,222 150,180 Z', '#8F2437', 5.5) + path('M170,206 Q200,198 230,206 Q222,220 200,221 Q178,220 170,206 Z', '#F77E93')
      + ligne('M144,176 q4,6 2,13 M256,176 q-4,6 -2,13', 4) + ovale(130, 164, 16, 10, '#F48FA0', { opacity: .85 }) + ovale(270, 164, 16, 10, '#F48FA0', { opacity: .85 }),
    sansVisage: false, joue: 'none',
    objet: eclat(84, 108, 7, '#fff', 3) + eclat(318, 236, 6, '#fff', 3) + eclat(312, 70, 5, '#fff', 3) }); });

// ───────────────────────── L'ORNITHORYNQUE ─────────────────────────
// Brun et doux, de trois quarts : une grosse tête ronde, un large bec plat de canard gris-bleu en spatule (les narines au bout,
// une bouche qui sourit), une queue plate de castor quadrillée dressée derrière lui, quatre pattes palmées aux petites griffes
// claires ; il trottine vers nous, une patte de devant levée.
ami('ornithorynque', () => { const c = '#8E5E3C', f = '#673F24', cl = '#B9875C', ve = '#CFA982', veF = '#B08A62', bec = '#7F94B8', becF = '#4F6286', becC = '#AFC1DC',
    pa = '#6B5049', paC = '#9A8078', ong = '#F2E6D2';
  // une patte palmée : la cheville en haut (0,-12), l'éventail des doigts et de la palmure vers le bas
  const palme = (x, y, a = 0, k = 1) => place(path('M-12,-14 C-32,-4 -40,14 -36,26 Q-27,20 -18,28 Q-9,20 0,30 Q9,20 18,28 Q27,20 36,26 C40,14 32,-4 12,-14 Z', pa, 6) + tache('M-30,14 Q-27,20 -18,26 Q-9,18 0,28 Q9,18 18,26 Q27,20 32,14 Q0,4 -30,14 Z', paC, { opacity: .6 })
    + ligne('M0,-8 L-27,19 M0,-8 L-13,22 M0,-8 L0,24 M0,-8 L13,22 M0,-8 L27,19', 3, paC)
    + [[-27, 19], [-13, 22], [0, 24], [13, 22], [27, 19]].map(([u, v]) => ovale(u, v - 1, 3, 4.5, ong)).join(''), x, y, k, a);
  const QUEUE = 'M134,262 C98,226 72,166 70,112 C68,82 90,68 110,80 C138,98 154,186 160,246 Z';
  const BEC = 'M262,180 C292,178 330,166 364,164 C392,164 406,186 400,206 C394,226 370,232 344,230 C310,228 286,222 262,214 Z';
  return place(forme(QUEUE, c, ligne('M40,120 L170,230 M40,150 L160,250 M50,90 L180,200 M40,180 L150,270 M60,70 L190,170 M70,40 L200,140', 3.5, f)
      + ligne('M70,250 L150,100 M90,262 L170,112 M50,240 L130,90 M110,270 L190,130 M40,200 L120,60', 3.5, f) + ligne('M84,92 Q96,80 110,86', 5, cl))
    + ligne('M50,76 q-10,10 -8,24 M38,66 q-14,14 -10,34', 4)
    + palme(70, 342, 24) + palme(258, 356, -4, .95)
    + forme(dEll(190, 292, 128, 62), c, tache('M50,306 Q190,370 330,306 V370 H50 Z', ve) + ligne('M100,332 q10,6 20,0 M170,340 q10,6 20,0 M240,334 q10,6 20,0', 3.5, veF)
      + ligne('M84,268 q8,6 16,0 M116,252 q8,6 16,0 M90,292 q8,6 16,0', 3.5, f) + ligne('M74,264 Q100,240 140,234', 6, cl))
    + palme(150, 360, 6)
    // la patte de devant levée en marchant
    + tuyau('M290,300 C306,306 318,312 326,324', 22, c) + palme(332, 334, -30, .95)
    + forme(dEll(240, 184, 80, 72), c, ligne('M182,136 Q206,118 236,116', 7, cl) + ligne('M226,126 q14,-6 28,0', 4, f))
    + yeux(248, 156, 28, 10.5) + joue(204, 186)
    // le large bec plat en spatule
    + echelle(path(BEC, bec, 7) + tache('M270,184 C300,182 334,172 364,172 C384,172 394,182 394,192 C360,190 310,194 272,198 Z', becC)
      + ovale(362, 180, 4.5, 3.2, becF) + ovale(378, 182, 4.5, 3.2, becF)
      + ligne('M264,204 C300,216 350,220 398,204', 4.5) + ligne('M262,176 C256,190 256,208 264,220', 6, '#5C6F92'), 1.2, 262, 198)
    + eclat(330, 100, 7, '#fff', 3) + eclat(26, 210, 6, '#fff', 3), -16, 0); });

// ───────────────────────── LE KIWI ─────────────────────────
// Un oiseau tout rond, brun, couvert de plumes qui ressemblent à des poils, sans ailes visibles, de longues moustaches au bout
// du bec ; il penche la tête et fouille la terre de son très long bec fin et courbé, où il a trouvé un petit ver ; deux grosses
// pattes aux trois doigts griffus.
ami('oiseau-kiwi', () => { const c = '#8C6442', f = '#62412A', cl = '#B88C5E', bec = '#EEDDB8', becF = '#C2AA7C', pa = '#DCC69E', paF = '#A88E62', ong = '#5A4A3A',
    te = '#9A6B3E', teF = '#74502C', ver = '#F49AA8', verF = '#D9707E';
  const pied = (x, y, s = 1) => tuyau(`M${x},${y} l${-20 * s},14 M${x},${y} l${4 * s},18 M${x},${y} l${26 * s},10`, 9, pa) + [[-20, 14], [4, 18], [26, 10]].map(([u, v]) => rond(x + u * s + 3 * s * Math.sign(u || 1), y + v + 2, 4.5, ong)).join('');
  const segB = [[[314, 204], [352, 216], [376, 270], [370, 334]]], largB = t => 21 - 11 * t;
  const CORPS = poilu(180, 230, 116, 112, 44, 7, -1), TETEK = poilu(272, 194, 62, 56, 26, 5, -1);
  const poils = [];
  for (let r = 0; r < 7; r++) for (let k = 0; k < 9; k++) { const x = 76 + k * 26 + (r % 2) * 13, y = 142 + r * 30; if (((x - 180) / 106) ** 2 + ((y - 230) / 102) ** 2 < 1) poils.push([x, y]); }
  return tuyau('M146,330 L140,372', 20, pa) + ligne('M134,350 h12 M134,362 h12', 3, paF) + pied(140, 374, -1)
    + path(CORPS, 'none', 16) + path(TETEK, 'none', 16) + tache(CORPS, c) + tache(TETEK, c)
    + decoupe(CORPS, tache('M50,270 Q170,372 310,270 V360 H50 Z', '#7C5638') + poils.map(([x, y], i) => ligne(`M${x},${y} q-6,8 -4,16`, 4, i % 3 ? f : cl)).join('') + ligne('M100,170 Q136,132 186,124', 7, cl))
    + tuyau('M214,334 L222,372', 20, pa) + ligne('M212,350 h13 M214,362 h13', 3, paF) + pied(222, 374)
    // la petite bosse de terre et le ver
    + path('M318,388 C320,360 344,348 368,348 C392,348 404,366 404,388 Z', te) + ligne('M334,372 q6,-4 12,0 M372,368 q6,-4 12,0', 3.5, teF)
    + tuyau('M384,352 C392,336 404,334 404,322', 8, ver) + ligne('M392,340 l4,4 M398,332 l5,2', 2.5, verF)
    + decoupe(TETEK, [[244, 168], [270, 160], [258, 190], [236, 204], [292, 176]].map(([x, y]) => ligne(`M${x},${y} q-5,7 -3,14`, 4, f)).join('') + ligne('M232,158 Q250,144 272,142', 5, cl))
    + forme(effile(segB, largB), bec, meche(segB, largB, -.35, .05, .85, 3.5, becF))
    + ligne('M314,196 l30,-16 M318,204 l32,-6 M316,214 l28,8', 3)
    + oeil(290, 182, 10.5) + joue(276, 208) + ligne('M314,220 q-8,6 -16,4', 4)
    + eclat(330, 120, 8, '#fff', 3) + eclat(46, 132, 6, '#fff', 3); });

module.exports = L;

// LES ANCIENS AMIS REDESSINÉS, LES ANIMAUX DU MONDE (lot 20) : le lion, la girafe, l'éléphant, le zèbre, l'hippopotame,
// le crocodile, le singe, le tigre, le chameau, le perroquet, le panda, le koala, le kangourou.
// (Ils existaient déjà sous la forme d'anciennes petites images de la banque : ce sont les mêmes amis, dans le style maison.)
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, CORPS_BETE, pm, nez, tuyau, oeil, joue, OEUF, oiseau } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (une tige, une branche, une sangle)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// une goutte d'eau (la pointe en haut), tournée de a degrés
const goutte = (x, y, r, a = 0, c = '#7FD0F5') => tourne(path(`M${x},${n(y - r * 1.6)} q${n(r * 1.2)},${n(r * 1.4)} 0,${n(r * 2.4)} q${n(-r * 1.2)},${n(-r)} 0,${n(-r * 2.4)} Z`, c, 4) + rond(x - r * .3, y + r * .2, r * .28, '#fff', { opacity: .8 }), a, x, y);
// une bulle d'eau
const bulle = (x, y, r) => circ(x, y, r, '#DDF3FB', 3.5, { 'fill-opacity': .75 }) + rond(x - r * .35, y - r * .35, r * .3, '#fff');
// des moustaches : trois poils de chaque côté du museau (x, y : le départ à droite ; l : leur longueur)
const moustaches = (x, y, l = 38, w = 3, c = T) => deux(() => ligne(`M${400 - x},${y - 6} l${-l},${-8} M${400 - x},${y + 1} l${-l - 2},0 M${400 - x},${y + 8} l${-l},${8}`, w, c));
// les coussinets roses d'une patte vue de dessous (x, y : le gros coussinet)
const coussinets = (x, y, k = 1, c = '#F9A8B8') => rond(x, y + 2 * k, 6.5 * k, c) + rond(x - 9 * k, y - 8 * k, 3.6 * k, c) + rond(x, y - 11 * k, 3.6 * k, c) + rond(x + 9 * k, y - 8 * k, 3.6 * k, c);
// de petits ronds (pts : [x, y, r] ou [x, y] avec le rayon r par défaut)
const points = (pts, c, r = 4.5) => pts.map(([x, y, rr]) => rond(x, y, rr ?? r, c)).join('');
const P = ([x, y]) => `${n(x)},${n(y)}`;
// un point d'une courbe de Bézier [p0, p1, p2, p3] (t entre 0 et 1)
const bez = ([a, b, c, d], t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
// Les formes allongées qui suivent une courbe (un cou, une queue, une trompe) : une suite de courbes de Bézier [[p0, p1, p2, p3], …],
// et la largeur larg(t) le long de la courbe (t de 0 au départ à 1 au bout).
function leLong(segs, larg, k = 24) {
  const pts = []; segs.forEach((sg, i) => { for (let j = i ? 1 : 0; j <= k; j++) pts.push(bez(sg, j / k)); });
  const N = pts.length - 1, G = [], D = [];
  pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2;
    G.push([q[0] - dy / l * h, q[1] + dx / l * h]); D.push([q[0] + dy / l * h, q[1] - dx / l * h]); });
  return { pts, G, D, N };
}
// une forme lisse et effilée qui suit la courbe (le bout arrondi) ; « rond » arrondit aussi le départ
function effile(segs, larg, rond = false) {
  const { G, D, N } = leLong(segs, larg), rc = n(larg(1) / 2), r0 = n(larg(0) / 2);
  return 'M' + G.map(P).join(' L') + ` A${rc},${rc} 0 0 0 ${P(D[N])} L` + D.slice().reverse().map(P).join(' L') + (rond ? ` A${r0},${r0} 0 0 0 ${P(G[0])}` : '') + ' Z';
}
// un trait qui suit la même courbe, décalé de « dec » (en part de la demi-largeur : -1 à 1), de t0 à t1
function meche(segs, larg, dec, t0, t1, w = 4, c = T) {
  const { pts, N } = leLong(segs, larg); const L2 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2 * dec;
    L2.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); }
  return ligne('M' + L2.map(P).join(' L'), w, c);
}
// des traits EN TRAVERS de la courbe aux endroits ts (les plis d'une trompe, les anneaux d'une queue), sur k de la largeur
function travers(segs, larg, ts, k = .8, w = 3.5, c = T, bombe = .25) {
  const { pts, N } = leLong(segs, larg); let d = '';
  for (const t of ts) { const i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, h = larg(i / N) / 2 * k, [x, y] = pts[i];
    d += `M${n(x - uy * h)},${n(y + ux * h)} Q${n(x + ux * h * bombe)},${n(y + uy * h * bombe)} ${n(x + uy * h)},${n(y - ux * h)} `; }
  return ligne(d, w, c);
}
// le point t d'une courbe (et sa direction, en degrés)
function surLaCourbe(segs, larg, t) {
  const { pts, N } = leLong(segs, larg), i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1];
  return { x: pts[i][0], y: pts[i][1], a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI };
}
// tout ce qui est au-delà du point t d'une courbe (pour colorer le bout d'une queue, découpé dans sa forme)
function auBout(segs, larg, t) {
  const { pts, N } = leLong(segs, larg), i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, [x, y] = pts[i];
  return `M${n(x - uy * 300)},${n(y + ux * 300)} L${n(x + uy * 300)},${n(y - ux * 300)} L${n(x + uy * 300 + ux * 400)},${n(y - ux * 300 + uy * 400)} L${n(x - uy * 300 + ux * 400)},${n(y + ux * 300 + uy * 400)} Z`;
}
// une feuille en amande, de la base b à la pointe p, large de l (rend son contour, et de quoi placer des points dessus)
function amande(b, p, l) { const dx = p[0] - b[0], dy = p[1] - b[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, vx = uy, vy = -ux;
  const Q = (s, t) => [b[0] + ux * L0 * s + vx * l * t, b[1] + uy * L0 * s + vy * l * t];
  return { d: `M${P(b)} C${P(Q(.22, .66))} ${P(Q(.72, .6))} ${P(p)} C${P(Q(.72, -.6))} ${P(Q(.22, -.66))} ${P(b)} Z`, Q }; }
// une feuille pleine, avec sa nervure
const feuille = (b, p, l, c, cf, w = 5) => { const a = amande(b, p, l); return path(a.d, c, w) + ligne(`M${P(a.Q(.08, 0))} L${P(a.Q(.8, 0))}`, 3, cf); };
// un contour tout en bosses (une touffe, un nuage d'eau) : nb arcs autour d'une ellipse
const bosses = (cx, cy, rx, ry, nb, gonfle = .62, a0 = 0) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = a0 + i * 2 * Math.PI / nb, x = n(cx + rx * Math.cos(a)), y = n(cy + ry * Math.sin(a));
    if (!i) d = `M${x},${y}`; else { const b = a0 + (i - 1) * 2 * Math.PI / nb, r = n(Math.hypot(rx * Math.cos(a) - rx * Math.cos(b), ry * Math.sin(a) - ry * Math.sin(b)) * gonfle); d += ` A${r},${r} 0 0 1 ${x},${y}`; } }
  return d + ' Z'; };
// ne garder d'un dessin que ce qui tombe HORS d'une forme : le cadre entier, moins la forme
let _trou = 0;
const sauf = (d, dedans) => { const id = 'trou20-' + (++_trou);
  return `<clipPath id="${id}"><path d="M-200,-200 H600 V600 H-200 Z ${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${dedans}</g>`; };
// de petites vagues bleues (une bande d'eau) : de x0 à x1, la surface à y, le fond à yb
const vagues = (x0, x1, y, yb, nb, c = '#7FD0F5') => { const l = (x1 - x0) / nb; let d = `M${x0},${y}`;
  for (let i = 0; i < nb; i++) d += ` q${n(l / 4)},${-9} ${n(l / 2)},0 q${n(l / 4)},${9} ${n(l / 2)},0`;
  return d + ` C${x1 + 8},${y + 22} ${x1 - 2},${yb} ${x1 - 26},${yb} Q${n((x0 + x1) / 2)},${yb + 10} ${x0 + 26},${yb} C${x0 + 2},${yb} ${x0 - 8},${y + 22} ${x0},${y} Z`; };
// Les taches de la girafe : des polygones (les cellules autour de « graines »), séparés par des chemins de largeur gap,
// les coins arrondis. graines : [[x, y], …]
function cellules(graines, gap, c, cadre = [-60, -60, 460, 460]) {
  return graines.map((s, i) => {
    let poly = [[cadre[0], cadre[1]], [cadre[2], cadre[1]], [cadre[2], cadre[3]], [cadre[0], cadre[3]]];
    graines.forEach((t, j) => { if (i === j) return; const dx = t[0] - s[0], dy = t[1] - s[1], l = Math.hypot(dx, dy); if (l > 140) return;
      const ux = dx / l, uy = dy / l, mx = (s[0] + t[0]) / 2 - ux * gap / 2, my = (s[1] + t[1]) / 2 - uy * gap / 2;
      const f = p => (p[0] - mx) * ux + (p[1] - my) * uy;      // ≤ 0 : du côté de la graine
      const out = []; poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length], fp = f(p), fq = f(q);
        if (fp <= 0) out.push(p); if ((fp <= 0) !== (fq <= 0)) { const t2 = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t2, p[1] + (q[1] - p[1]) * t2]); } });
      poly = out; });
    if (poly.length < 3) return '';
    let d = ''; poly.forEach((v, k) => { const p = poly[(k + poly.length - 1) % poly.length], q = poly[(k + 1) % poly.length], r = .28;
      const a = [v[0] + (p[0] - v[0]) * r, v[1] + (p[1] - v[1]) * r], b = [v[0] + (q[0] - v[0]) * r, v[1] + (q[1] - v[1]) * r];
      d += (k ? ' L' : 'M') + P(a) + ` Q${P(v)} ${P(b)}`; });
    return tache(d + ' Z', c); }).join('');
}
// des « graines » en quinconce dans un rectangle, un peu bousculées (toujours de la même façon)
function quinconce(x0, y0, x1, y1, pas, bouge = .3, germe = 7) { let s = germe; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - .5; };
  const out = []; let r = 0; for (let y = y0; y <= y1; y += pas * .86, r++) for (let x = x0 + (r % 2) * pas / 2; x <= x1; x += pas) out.push([x + rnd() * pas * bouge * 2, y + rnd() * pas * bouge * 2]);
  return out; }

// une rayure effilée (zèbre, tigre) : de (x0, y0), le bout large, à (x1, y1), le bout pointu, en passant près de (cx, cy)
const raie = (x0, y0, cx, cy, x1, y1, w, c = T, w1 = 1.5) => tache(effile([[[x0, y0], [x0 + (cx - x0) * 2 / 3, y0 + (cy - y0) * 2 / 3], [x1 + (cx - x1) * 2 / 3, y1 + (cy - y1) * 2 / 3], [x1, y1]]], t => w + (w1 - w) * t, true), c);

// La bête assise de dessins.js, avec quelques libertés de plus (comme aux lots 06 et 19) : la tête peut pencher (penche),
// chaque bras se dessine à part (brasG, brasD), un collier passe sous le menton (cou), un objet se glisse devant le ventre
// (devant), le corps et la tête peuvent changer de forme (corps, tete), le ventre aussi (ventre).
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

// ───────────────────────── LE LION ─────────────────────────
// Le roi des animaux, assis bien droit, de face : sa grande crinière ronde et touffue (trois couronnes de mèches, brunes
// dehors, orange dedans), le pelage doré, le museau crème ; il rugit de toutes ses forces, les yeux plissés de joie, la gueule
// grande ouverte (pas de crocs : une grosse langue rose). Sa queue se relève, la touffe brune au bout.
ami('lion', () => { const c = '#F5B53F', f = '#C98526', fC = '#E39E34', cr = '#FFF1D4', crF = '#E9CC9A', mB = '#8E4A22', mBF = '#5E2E14', mO = '#E8752B', mOF = '#B5521A', mC = '#F7A24A', mCF = '#D27A2A', nz = '#6E3524';
  const TY = 154;
  // une mèche de la crinière : une flamme arrondie, la pointe un peu recourbée (x, y : sa base ; a : sa direction)
  const lock = (x, y, a, l, w, k, kf) => place(path(`M0,${n(-w / 2)} C${n(l * .45)},${n(-w * .66)} ${n(l * .8)},${n(-w * .46)} ${n(l * .94)},${n(-w * .14)} Q${n(l * 1.04)},${n(w * .1)} ${n(l * .86)},${n(w * .22)} C${n(l * .64)},${n(w * .34)} ${n(l * .4)},${n(w * .62)} 0,${n(w / 2)} Z`, k, 5)
    + ligne(`M${n(l * .2)},${n(-w * .12)} Q${n(l * .52)},${n(-w * .2)} ${n(l * .76)},${n(w * .02)}`, 3, kf), x, y, 1, a);
  // une couronne de mèches (plus courtes en bas, sur le poitrail), penchées vers le bas de chaque côté, comme si elles retombaient
  const couronne = (r, nb, l, w, k, kf, a0 = 0) => { let s = '';
    for (let i = 0; i < nb; i++) { const a = a0 + i * 360 / nb, ra = a * Math.PI / 180, sn = Math.max(0, Math.sin(ra)), ll = l * (1 - .5 * sn * sn);
      s += lock(200 + r * Math.cos(ra), TY + r * .94 * Math.sin(ra), a + 14 * Math.cos(ra), ll, w, k, kf); }
    return s; };
  const criniere = couronne(98, 20, 50, 46, mB, mBF, 9) + couronne(80, 18, 46, 44, mO, mOF, 0) + couronne(62, 16, 40, 40, mC, mCF, 11);
  // la queue, qui remonte à droite, et sa touffe
  const segQ = [[[150, 340], [110, 354], [74, 344], [64, 316]], [[64, 316], [58, 300], [60, 288], [66, 280]]];
  const largQ = t => 16 - 4 * t;
  const touffe = place(path('M-2,8 C-18,4 -26,-12 -20,-26 Q-16,-36 -8,-30 Q-8,-46 2,-42 Q12,-46 12,-32 Q22,-36 22,-24 C24,-8 14,6 -2,8 Z', mB, 5)
    + ligne('M-8,0 q-6,-12 -4,-24 M4,0 q2,-14 6,-26', 3, mBF), 66, 284, 1.05, 22);
  const queue = forme(effile(segQ, largQ), c, meche(segQ, largQ, -.45, .05, .92, 4, f)) + touffe;
  const doigts = (x, y) => ligne(`M${x - 8},${y - 4} v9 M${x + 2},${y - 5} v10 M${x + 12},${y - 4} v9`, 3, f);
  const jambe = () => tuyau('M162,262 C158,292 158,320 160,340', 24, c) + ell(160, 348, 22, 13, c, 6) + doigts(158, 351);
  // la gueule grande ouverte : le dedans rouge sombre, la grosse langue, et le menton crème
  const gueule = path('M172,198 Q200,190 228,198 C230,222 218,240 200,240 C182,240 170,222 172,198 Z', '#8F2437', 5)
    + decoupe('M172,198 Q200,190 228,198 C230,222 218,240 200,240 C182,240 170,222 172,198 Z', ovale(200, 238, 22, 14, '#F77E93')) + ligne('M200,226 v8', 2.5, '#D9566E')
    + path('M172,198 Q200,190 228,198 C230,222 218,240 200,240 C182,240 170,222 172,198 Z', 'none', 5);
  // le rugissement : des arcs de chaque côté de la crinière
  const rugit = deux(() => ligne('M44,118 q-14,22 -4,46 M28,104 q-22,34 -6,74', 5));
  return bete2({ c, c2: cr, ty: TY, trx: 84, try: 80, yeux: 'joie', ecart: 38, r: 12, dy: -12, dj: 22, ej: 26,
    queue,
    surCorps: ligne('M140,270 q-4,16 2,32 M260,270 q4,16 -2,32', 4, fC),
    ventre: ovale(200, 318, 40, 42, cr),
    pieds: deux(() => ell(140, 358, 30, 16, c) + ligne('M128,354 v8 M140,356 v8', 3, f)),
    brasG: jambe(), brasD: miroir(jambe()),
    cou: criniere,
    oreilles: deux(() => forme(dEll(136, 90, 22, 21), c, rond(138, 95, 12, cr))),
    masque: ligne('M182,86 q18,-8 36,0 M188,98 q12,-5 24,0', 4, fC) + ovale(176, 188, 28, 19, cr) + ovale(224, 188, 28, 19, cr) + ovale(200, 226, 30, 18, cr),
    museau: gueule + path('M184,170 h32 q5,0 2,5 l-12,12 q-6,5 -12,0 l-12,-12 q-3,-5 2,-5 Z', nz, 4) + rond(193, 174, 3, '#fff', { opacity: .7 })
      + [[166, 186], [178, 192], [164, 196]].map(([x, y]) => rond(x, y, 2.4, f) + rond(400 - x, y, 2.4, f)).join('')
      + moustaches(250, 192, 30, 2.6),
    objet: rugit + eclat(352, 330, 7, '#fff', 3) }); });

// ───────────────────────── LA GIRAFE ─────────────────────────
// Debout, de profil (elle regarde vers nous), toute en jaune orangé à grandes taches brunes séparées de crème : son long cou
// fait une jolie courbe, ses deux petites cornes ont le bout brun, ses petites oreilles s'écartent ; elle mâchonne tranquillement
// une branche d'acacia et ses petites feuilles. Une crinière brune court le long de son cou, sa queue finit en pinceau.
ami('girafe', () => { const c = '#F7B847', cr = '#FFF0CC', ta = '#B8622A', f = '#D98E2E', mu = '#FCE2B0', brun = '#6E3A1E', sab = '#4A3328', rose = '#F9B7CE', vert = '#6DBE4B', vF = '#3E8F3A', bois = '#8A5A2E';
  // le corps (elle regarde vers la gauche) : plus haut aux épaules qu'à la croupe
  const CORPS_G = 'M178,262 C176,226 208,210 252,212 C294,214 330,222 340,252 C348,282 326,306 298,312 C264,318 216,318 198,306 C184,296 178,280 178,262 Z';
  // le cou, qui sort des épaules et se penche en avant en une jolie courbe
  const segC = [[[226, 282], [200, 236], [172, 214], [142, 196]], [[142, 196], [108, 176], [96, 148], [106, 118]]];
  const largC = t => 62 - 22 * t;
  const COU = effile(segC, largC);
  const corps = forme(CORPS_G, cr, cellules(quinconce(186, 214, 344, 316, 42, .25, 11), 8, ta) + ligne('M206,226 Q246,212 292,220', 6, '#FFF6DE', { opacity: .8 }));
  const cou = forme(COU, cr, cellules(quinconce(70, 90, 240, 290, 30, .22, 5), 6, ta));
  // la crinière : une brosse brune le long de la nuque
  const criniere = meche(segC, largC, 1.1, .06, .9, 12, T) + meche(segC, largC, 1.1, .06, .9, 6, brun);
  const sabot = (x, y) => path(`M${x - 12},${y - 4} h24 l3,12 q-15,6 -30,0 Z`, sab, 5);
  const jambe = (x, k, kt, y0 = 296) => { const d = `M${x - 12},${y0} C${x - 13},${y0 + 24} ${x - 11},${y0 + 44} ${x - 10},362 H${x + 10} C${x + 11},${y0 + 44} ${x + 13},${y0 + 24} ${x + 12},${y0} Z`;
    return forme(d, k, ovale(x + 2, y0 + 12, 8, 7, kt) + tache(`M${x - 20},342 H${x + 20} V370 H${x - 20} Z`, clair(k, .45)) + ligne(`M${x - 6},${y0 + 34} q6,4 12,0`, 3, f)) + sabot(x, 364); };
  // la tête, tournée vers nous : les cornes, les oreilles, le grand museau clair
  const tx = 118, ty2 = 84;
  const corne = () => baton(`M${tx - 16},${ty2 - 36} L${tx - 22},${ty2 - 60}`, 10, c, 4.5) + circ(tx - 23, ty2 - 65, 10, brun, 4.5) + rond(tx - 26, ty2 - 68, 2.8, '#fff', { opacity: .6 });
  const oreille = () => path(`M${tx - 44},${ty2 - 16} C${tx - 64},${ty2 - 30} ${tx - 82},${ty2 - 24} ${tx - 90},${ty2 - 10} C${tx - 78},${ty2 + 2} ${tx - 60},${ty2 + 2} ${tx - 44},${ty2 - 2} Z`, c)
    + tache(`M${tx - 50},${ty2 - 13} C${tx - 62},${ty2 - 21} ${tx - 74},${ty2 - 17} ${tx - 80},${ty2 - 10} C${tx - 70},${ty2 - 4} ${tx - 58},${ty2 - 4} ${tx - 50},${ty2 - 6} Z`, rose);
  // la branche d'acacia, qui dépasse du coin de sa bouche : la tige et ses petites folioles
  const folioles = (x0, y0, x1, y1, nb) => { let s = ''; for (let i = 1; i <= nb; i++) { const t = i / (nb + 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
    s += place(ell(0, -12, 6, 11, vert, 3.5), x, y, 1, a - 30) + place(ell(0, 12, 6, 11, vert, 3.5), x, y, 1, a + 30); } return s; };
  const bx = tx + 26, by = ty2 + 54;
  const acacia = baton(`M${bx},${by} L${bx + 104},${by - 52}`, 4, bois, 3) + folioles(bx + 14, by - 7, bx + 102, by - 51, 5) + place(ell(0, 0, 6.5, 11.5, vert, 3.5), bx + 110, by - 56, 1, -64)
    + baton(`M${bx + 62},${by - 31} L${bx + 92},${by - 6}`, 3, bois, 3) + folioles(bx + 66, by - 27, bx + 92, by - 5, 2) + place(ell(0, 0, 6, 11, vert, 3.5), bx + 98, by - 1, 1, -50)
    + circ(bx + 34, by - 30, 6, '#FFE36A', 3) + circ(bx + 78, by - 52, 5, '#FFE36A', 3);
  const tete = deux(corne, tx) + deux(oreille, tx)
    + forme(dEll(tx, ty2, 56, 48), c, ovale(tx, ty2 - 42, 15, 8, ta) + ovale(tx - 38, ty2 - 22, 8, 6, ta) + ovale(tx + 38, ty2 - 22, 8, 6, ta) + ligne(`M${tx - 34},${ty2 - 32} q10,-8 24,-9`, 5, '#FFD98A'))
    + forme(dEll(tx + 2, ty2 + 44, 44, 32), mu, ligne(`M${tx - 26},${ty2 + 56} q10,6 20,6`, 3.5, '#E9C48A'))
    + yeux(tx, ty2 + 4, 26, 11, 'cils') + joues(tx, ty2 + 28, 44, 12, 7.5)
    + ovale(tx - 10, ty2 + 36, 4.5, 3.2, brun) + ovale(tx + 14, ty2 + 36, 4.5, 3.2, brun)
    + acacia
    + ligne(`M${tx - 16},${ty2 + 56} Q${tx + 2},${ty2 + 66} ${tx + 24},${ty2 + 55}`, 5) + ligne(`M${tx + 23},${ty2 + 55} l3,-7`, 4);
  const QUEUE = 'M334,248 C350,262 354,284 352,306';
  return baton(QUEUE, 4, c, 3.5) + path('M344,302 C340,316 344,328 352,334 C362,326 364,312 358,302 Z', brun, 4.5) + ligne('M350,310 v16 M356,308 l-1,14', 2.4, '#A0663E')
    + jambe(226, fonce(c, .88), fonce(ta, .8)) + jambe(318, fonce(c, .88), fonce(ta, .8), 290)
    + cou + criniere
    + corps
    + jambe(204, c, ta) + jambe(296, c, ta, 292)
    + tete
    + eclat(40, 170, 8, '#fff', 3) + eclat(330, 140, 6, '#fff', 3); });

// ───────────────────────── L'ÉLÉPHANT ─────────────────────────
// Un grand éléphant gris-bleu assis, ses immenses oreilles écartées, deux petites défenses crème ; il dresse sa trompe tout droit
// et fait jaillir un jet d'eau qui retombe en pluie tout autour de lui (« Pschitt ! »), avec un clin d'œil. Une flaque à ses pieds.
ami('elephant', () => { const c = '#8FA3C4', f = '#6A7FA3', cl = '#B9C8DF', ore = '#A6B8D4', oreF = '#7F94B8', ongle = '#FFF6E2', def = '#FFF6E2', defF = '#E3D3B0', eau = '#7FD0F5', eauF = '#4FA8DE', eauC = '#D4F1FF';
  const OREILLE = 'M138,116 C110,70 46,62 22,112 C2,156 14,226 58,256 C92,278 128,262 140,232 Z';
  const oreille = () => forme(OREILLE, c, tache('M132,128 C108,92 60,88 42,124 C26,160 36,212 68,236 C96,254 122,240 130,216 Z', ore)
    + ligne('M50,132 q24,-8 44,6 M40,176 q26,-6 46,10 M56,218 q22,0 36,-10', 3.5, oreF)) ;
  // la trompe, dressée tout droit au-dessus de la tête (elle part entre les yeux et monte)
  const segT = [[[200, 206], [196, 176], [190, 150], [192, 118]], [[192, 118], [194, 82], [206, 52], [222, 34]]];
  const largT = t => 40 - 18 * t;
  const bout = surLaCourbe(segT, largT, 1);
  const trompe = forme(effile(segT, largT), c, meche(segT, largT, .5, .04, .96, 9, cl)) + travers(segT, largT, [.14, .24, .34, .44, .54, .64, .74, .84], .72, 3.2, f)
    + place(ell(0, 0, 13, 7.5, '#6F82A4', 4.5) + rond(-5, 0, 2.6, T) + rond(5, 0, 2.6, T), bout.x + 2, bout.y - 3, 1, bout.a + 90);
  // le jet : il jaillit du bout de la trompe, s'épanouit en gerbe et retombe en gouttes de chaque côté
  const jet = 'M224,30 C214,4 180,-6 156,10 M226,28 C226,12 230,0 238,-10 M228,30 C244,2 280,-6 304,12 M226,30 C222,18 206,10 192,12';
  const gerbe = ligne(jet, 22, T) + ligne(jet, 11, eau) + ligne('M216,10 C204,4 188,2 172,10 M236,8 C248,0 268,-2 288,8', 3.5, eauC)
    + circ(232, 30, 12, eau, 4.5) + rond(228, 26, 3.5, '#fff', { opacity: .8 });
  const pluie = goutte(150, 24, 7, -40) + goutte(116, 40, 8.5, -30) + goutte(84, 66, 9, -18) + goutte(60, 102, 8, -10) + goutte(48, 142, 7, -4) + goutte(118, 84, 6, -20)
    + goutte(306, 26, 7, 40) + goutte(336, 50, 8.5, 30) + goutte(358, 84, 9, 18) + goutte(372, 124, 8, 10) + goutte(376, 166, 7, 4) + goutte(318, 80, 6, 22)
    + goutte(38, 300, 7, 0) + goutte(364, 296, 7, 0) + goutte(56, 338, 5.5, 0);
  const flaque = forme(dEll(200, 368, 162, 14), eau, tache('M30,372 Q200,388 370,372 V400 H30 Z', eauF) + ligne('M80,362 q14,-5 28,0 M286,362 q14,-5 28,0', 4, eauC));
  const ongles = (x, y) => [-1, 0, 1].map(k => path(`M${x + k * 12 - 6},${y} q6,-9 12,0 Z`, ongle, 3)).join('');
  // les pattes de devant, comme deux colonnes
  const JB = 'M156,272 C150,302 150,334 152,360 L192,360 C194,334 194,302 190,272';
  const jambe = () => tache(JB + ' Z', c) + ligne(JB, 8) + ligne('M154,318 q18,6 36,0 M154,330 q18,6 36,0', 3, f) + ongles(172, 360);
  const defense = () => path('M168,212 C160,228 148,238 134,240 C140,230 146,220 150,206 Z', def, 5) + ligne('M152,222 q-4,8 -10,12', 3, defF);
  return bete2({ c, c2: cl, ty: 162, trx: 84, try: 76, yeux: 'clin', ecart: 46, r: 11.5, dy: -6, dj: 24, ej: 16,
    fond: flaque,
    queue: tuyau('M266,330 C290,336 304,324 306,306', 6, c) + path('M306,306 C298,298 300,284 308,278 C318,286 318,298 310,308 Z', '#5C6578', 4),
    corps: 'M118,306 C114,248 154,224 200,224 C246,224 286,248 282,306 C282,352 248,368 200,368 C152,368 118,352 118,306 Z',
    ventre: ovale(200, 290, 48, 40, cl) + ligne('M142,262 q-8,16 -6,34 M258,262 q8,16 6,34', 3.5, f),
    pieds: deux(() => ell(130, 356, 32, 17, c) + ongles(130, 372)),
    brasG: jambe(), brasD: miroir(jambe()),
    oreilles: deux(oreille),
    masque: ligne('M164,104 q36,-14 72,0 M172,118 q28,-10 56,0', 3.5, f) + ovale(150, 186, 16, 8, cl) + ovale(250, 186, 16, 8, cl),
    museau: deux(defense) + path('M178,214 Q200,210 222,214 C220,232 210,240 200,240 C190,240 180,232 178,214 Z', '#8F2437', 5)
      + decoupe('M178,214 Q200,210 222,214 C220,232 210,240 200,240 C190,240 180,232 178,214 Z', ovale(200, 240, 14, 9, '#F77E93')) + path('M178,214 Q200,210 222,214 C220,232 210,240 200,240 C190,240 180,232 178,214 Z', 'none', 5)
      + trompe,
    objet: gerbe + pluie + eclat(380, 220, 7, '#fff', 3) }); });

// ───────────────────────── LE ZÈBRE ─────────────────────────
// Assis de face comme le cheval, tout blanc à grandes rayures noires qui suivent ses formes (le front, les joues, les flancs,
// les pattes), sa crinière rayée dressée en brosse, le museau gris foncé ; il rit aux éclats en se tenant le ventre, la tête
// penchée, les yeux plissés (deux petites larmes de rire).
ami('zebre', () => { const b = '#FDFBF7', nr = '#2E2A33', mz = '#5A5462', mzF = '#3E3946', rose = '#F9B7CE', sab = '#3A3540', bleu = '#7FD0F5';
  // les flancs rayés (un côté, l'autre en miroir)
  const flanc = () => raie(122, 238, 150, 238, 176, 226, 13, nr) + raie(120, 264, 152, 266, 178, 254, 14, nr) + raie(122, 292, 154, 296, 176, 284, 14, nr)
    + raie(126, 320, 154, 322, 172, 312, 12, nr) + raie(136, 346, 156, 346, 170, 338, 10, nr);
  const pied = () => ell(152, 356, 32, 17, b) + raie(124, 350, 140, 346, 150, 344, 7, nr) + raie(128, 362, 144, 358, 156, 356, 6, nr)
    + path('M126,364 Q152,378 180,366 Q184,374 176,378 Q152,384 130,376 Q122,372 126,364 Z', sab, 4);
  // les pattes de devant, repliées sur le ventre (il se tient le ventre de rire) ; les sabots sombres
  const segB = [[[150, 250], [128, 280], [146, 306], [178, 304]]];
  const largB = t => 24 - 2 * t;
  const brasZ = () => forme(effile(segB, largB, true), b, travers(segB, largB, [.3, .5, .7], 1.1, 7, nr, .1)) + tourne(path('M172,290 h16 q8,0 8,10 v10 q0,8 -8,8 h-16 Z', sab, 5), -8, 184, 304);
  const ORE = 'M140,94 C120,72 112,44 118,20 C140,32 158,54 168,80 Z';
  const oreille = () => forme(ORE, b, tache('M104,8 L148,8 L144,38 L112,46 Z', nr) + tache('M140,84 C128,68 124,50 126,36 C138,46 150,62 156,78 Z', rose));
  // la crinière en brosse, dressée au milieu, rayée de noir et de blanc
  const BROSSE = 'M170,86 L166,44 L176,34 L178,18 L190,24 L200,6 L210,24 L222,18 L224,34 L234,44 L230,86 Z';
  const brosse = forme(BROSSE, b, [172, 188, 204, 220].map(x => tache(`M${x},0 h9 v90 h-9 Z`, nr)).join(''));
  // les yeux plissés de rire (> <) et les larmes de joie
  const plisse = ligne('M150,128 L166,138 L150,148', 6) + ligne('M250,128 L234,138 L250,148', 6);
  const larmes = goutte(134, 152, 5.5, 20, bleu) + goutte(266, 152, 5.5, -20, bleu);
  return bete2({ c: b, c2: b, ty: 142, trx: 86, try: 86, sansVisage: true, penche: -9,
    queue: tuyau('M262,334 C296,340 316,322 316,296', 6, b) + path('M308,300 C300,286 304,268 316,260 C328,270 330,288 322,300 Z', nr, 4.5),
    surCorps: deux(flanc) + ligne('M172,226 Q200,246 228,226', 10, nr),
    ventre: ovale(200, 310, 36, 42, b),
    pieds: deux(pied),
    brasG: brasZ(), brasD: miroir(brasZ()),
    oreilles: deux(oreille) + brosse,
    masque: ligne('M146,70 Q200,104 254,70', 10, nr) + ligne('M134,94 Q200,130 266,94', 10, nr) + ligne('M182,144 Q200,154 218,144 M184,162 Q200,170 216,162', 6, nr)
      + deux(() => raie(106, 120, 126, 122, 146, 118, 11, nr) + raie(106, 148, 126, 150, 140, 150, 11, nr) + raie(110, 176, 128, 178, 142, 176, 10, nr) + raie(122, 204, 138, 202, 150, 196, 9, nr))
      + ovale(200, 200, 62, 42, mz) + ligne('M150,186 Q200,166 250,186', 4, '#77707F'),
    sousVisage: plisse + larmes + joues(200, 164, 62, 13, 8),
    museau: path('M184,180 q-8,4 -10,12 M216,180 q8,4 10,12', 'none', 5) + path('M168,204 Q200,198 232,204 C232,226 218,238 200,238 C182,238 168,226 168,204 Z', '#8F2437', 5)
      + decoupe('M168,204 Q200,198 232,204 C232,226 218,238 200,238 C182,238 168,226 168,204 Z', pave(166, 196, 68, 13, 0, '#fff') + ligne('M184,200 v13 M200,198 v14 M216,200 v13', 2.5, '#D5DAE6') + ovale(200, 238, 16, 10, '#F77E93'))
      + path('M168,204 Q200,198 232,204 C232,226 218,238 200,238 C182,238 168,226 168,204 Z', 'none', 5),
    objet: ligne('M66,120 q-12,10 -12,24 M50,104 q-20,18 -18,44 M334,120 q12,10 12,24 M350,104 q20,18 18,44', 4.5) + eclat(330, 340, 7, '#fff', 3) }); });

// ───────────────────────── L'HIPPOPOTAME ─────────────────────────
// Dans l'eau jusqu'au ventre, tout content : gris-mauve à ventre rose, une énorme tête (le crâne et ses yeux tout en haut,
// le très large museau aux narines sur le dessus), de petites oreilles ; il éclabousse d'une main et se laisse flotter.
// Autour de lui, des vaguelettes, des bulles, et une petite fleur de nénuphar.
ami('hippopotame', () => { const c = '#A592BA', f = '#7C6A94', cl = '#C6B8D8', mu = '#BCA9CE', rose = '#F6B0C2', roseF = '#E58AA3', eau = '#7FD0F5', eauF = '#4FA8DE', eauC = '#D4F1FF';
  const CORPS_H = 'M86,320 C82,258 130,218 200,218 C270,218 318,258 314,320 C314,352 270,366 200,366 C130,366 86,352 86,320 Z';
  const corps = forme(CORPS_H, c, ovale(200, 316, 70, 64, rose) + ligne('M150,290 q50,14 100,0', 3.5, roseF) + ligne('M106,286 Q116,252 146,238', 7, cl));
  // la main qui éclabousse (à droite, levée) et celle qui flotte (à gauche, posée sur l'eau)
  const ongles = (x, y, a) => tourne([-9, 0, 9].map(k => ell(x + k, y, 3.6, 4.6, '#FDF6EC', 2.4)).join(''), a, x, y);
  const leve = tuyau('M292,282 C318,268 330,244 330,216', 28, c) + ell(332, 204, 21, 19, c, 6) + ongles(332, 194, 0) + ligne('M326,214 q6,4 12,0', 3, f) + ligne('M356,168 q12,8 14,22 M366,150 q18,12 20,36', 4.5);
  const flotte = tuyau('M114,290 C96,300 84,312 80,322', 28, c) + ell(72, 324, 26, 15, c, 6) + ongles(56, 324, -90);
  // la tête : les oreilles, le crâne aux deux bosses des yeux, puis le grand museau
  const oreille = () => ell(118, 76, 14, 18, c, 6) + ovale(118, 78, 7, 10, rose);
  const tete = deux(oreille) + circ(154, 86, 28, c) + circ(246, 86, 28, c)
    + forme(dEll(200, 126, 84, 64), c, ligne('M170,96 q30,-12 60,0', 4, f) + ligne('M134,110 q4,-20 18,-30', 6, cl))
    + yeux(200, 92, 46, 12) + rond(136, 70, 3, '#fff') + rond(264, 70, 3, '#fff')
    + forme(dEll(200, 196, 110, 64), mu, ovale(200, 150, 64, 18, cl) + ligne('M110,196 q2,-30 26,-48', 7, '#D8CDE6'))
    + ell(170, 152, 9, 6, f, 4) + ell(230, 152, 9, 6, f, 4)
    + ovale(126, 200, 17, 11, rose, { opacity: .9 }) + ovale(274, 200, 17, 11, rose, { opacity: .9 })
    + path('M134,206 Q200,252 266,206 Q200,232 134,206 Z', '#8F2437', 5) + path('M180,226 h10 v8 h-10 Z', '#fff', 3) + path('M210,226 h10 v8 h-10 Z', '#fff', 3)
    + points([[150, 176], [162, 184], [148, 190], [250, 176], [238, 184], [252, 190]], f, 2.4);
  const eauBande = forme(vagues(24, 376, 312, 374, 8), eau, tache('M20,350 Q200,366 380,350 V400 H20 Z', eauF) + ligne('M60,336 q16,-6 32,0 M160,346 q16,-6 32,0 M280,334 q16,-6 32,0', 4, eauC));
  const ronds = ell(200, 318, 132, 10, 'none', 3.5, { stroke: eauC });
  const nenuphar = place(ell(0, 6, 30, 9, '#5DBB63', 4.5) + ligne('M0,6 L12,-1', 3, '#3E9148') + [-34, -12, 12, 34].map(a => tourne(ell(0, -10, 7, 15, '#F7A8C6', 3.5), a, 0, 4)).join('') + ell(0, -12, 7, 15, '#FBC9DB', 3.5) + circ(0, 2, 5, '#FFD23F', 3), 352, 316, 1);
  return corps + leve + tete + eauBande + ronds + flotte + nenuphar
    + goutte(354, 134, 7, 16) + goutte(376, 170, 5.5, 30) + goutte(316, 140, 5, -10)
    + bulle(42, 288, 9) + bulle(62, 262, 6) + bulle(30, 250, 4.5) + bulle(340, 360, 6)
    + eclat(78, 150, 8, '#fff', 3); });

// ───────────────────────── LE CROCODILE ─────────────────────────
// Un crocodile vert, de profil, à moitié dans l'eau : il lève la tête hors de l'eau avec un grand sourire plein de petites dents
// blanches bien rangées, l'œil rieur et la joue rose ; il nous fait coucou d'une patte. Des écailles en bosses sur le dos,
// le bout de la queue qui sort de l'eau en s'enroulant.
ami('crocodile', () => { const c = '#5DBB4C', f = '#3E9A3A', fC = '#8ED66A', v = '#D9F0A0', vF = '#B4D676', eau = '#7FD0F5', eauF = '#4FA8DE', eauC = '#D4F1FF';
  // la queue qui sort de l'eau à droite et s'enroule vers le haut, une rangée de bosses sur le dessus
  const segQ = [[[290, 330], [340, 316], [372, 274], [364, 230]], [[364, 230], [358, 200], [334, 190], [322, 206]]];
  const largQ = t => 46 - 34 * t;
  const bossesQ = [.1, .22, .34, .46, .58, .7].map(t => { const p = surLaCourbe(segQ, largQ, t), h = largQ(t) / 2, r = (p.a - 90) * Math.PI / 180;
    return circ(p.x + Math.cos(r) * h, p.y + Math.sin(r) * h, 9 - 4 * t, f, 4.5); }).join('');
  const queue = bossesQ + forme(effile(segQ, largQ), c, meche(segQ, largQ, .55, .05, .9, 9, v) + travers(segQ, largQ, [.2, .32, .44, .56, .68, .8], .55, 3, f));
  // le dos qui dépasse de l'eau, avec ses grosses écailles en bosses
  const DOS = 'M176,330 C184,282 224,262 262,266 C298,270 318,296 322,330 Z';
  const dos = [[214, 284, 13], [244, 272, 14], [276, 274, 13], [302, 290, 11]].map(([x, y, r]) => circ(x, y - 4, r, f, 5) + rond(x - 3, y - 9, r * .3, fC)).join('')
    + forme(DOS, c, [[226, 300], [256, 292], [286, 300], [240, 318], [272, 316]].map(([x, y]) => ovale(x, y, 9, 6, fC)).join(''));
  // la tête, levée hors de l'eau, le museau vers la gauche : un gros museau arrondi, la grosse bosse de l'œil, et le grand
  // sourire qui remonte jusqu'à la joue, avec sa rangée de petites dents blanches
  const TETE_C = 'M264,334 C270,250 252,164 204,150 C172,142 142,146 112,152 L66,160 C36,164 18,184 24,208 C28,226 44,238 68,242 Q154,264 234,280 L236,334 Z';
  const BOUCHE_C = 'M30,208 Q110,226 166,230 Q212,232 226,200';
  const pt = t => { const u = 1 - t; return t < .74 ? [30 + (166 - 30) * (t / .74), 0] : null; };
  const dents = [46, 62, 78, 94, 110, 126, 142, 158].map((x, i) => { const y = 208 + (x - 30) * .17 - Math.pow((x - 30) / 136, 2) * 4;
    return path(`M${x - 6},${n(y)} L${x},${n(y + 11)} L${x + 6},${n(y + 1)} Z`, '#fff', 3) + (i % 2 && x < 150 ? path(`M${x + 2},${n(y + 1)} L${x + 8},${n(y - 10)} L${x + 14},${n(y + 2)} Z`, '#fff', 3) : ''); }).join('');
  const tete = forme(TETE_C, c, tache('M10,224 Q130,252 270,262 V300 H10 Z', v) + ligne('M20,226 Q130,252 262,264', 3.5, vF)
      + ligne('M72,172 L150,160', 7, fC) + [[96, 186, 8, 5], [124, 180, 7, 5], [150, 188, 8, 5], [112, 200, 6, 4], [176, 200, 7, 5]].map(([x, y, rx, ry]) => ovale(x, y, rx, ry, fC)).join(''))
    + ligne(BOUCHE_C, 5) + dents + ligne('M226,200 l6,-8', 4)
    + circ(46, 158, 10, c, 4.5) + rond(44, 159, 3.4, T) + circ(70, 152, 10, c, 4.5) + rond(68, 153, 3.4, T)
    + circ(198, 136, 36, c) + tache('M162,142 a36,36 0 0 1 72,0 Z', c) + ligne('M172,120 q4,-14 18,-20', 5, fC)
    + oeil(200, 136, 13.5) + ligne('M182,158 q18,10 36,0', 4.5) + ligne('M180,106 q16,-12 36,-4', 5)
    + ovale(232, 214, 14, 9, '#F48FA0', { opacity: .85 });
  const eauBande = forme(vagues(24, 384, 320, 374, 8), eau, tache('M20,354 Q200,370 394,354 V400 H20 Z', eauF) + ligne('M70,346 q16,-6 32,0 M196,352 q16,-6 32,0 M316,344 q16,-6 32,0', 4, eauC));
  return queue + dos + tourne(tete, -5, 250, 270) + eauBande
    + ell(148, 324, 76, 8, 'none', 3.5, { stroke: eauC }) + bulle(40, 296, 8) + bulle(58, 272, 5)
    + eclat(268, 150, 8, '#fff', 3) + eclat(40, 110, 6, '#fff', 3); });

// ───────────────────────── LE SINGE ─────────────────────────
// Un petit singe brun suspendu par la queue à une petite branche, la tête en bas : les jambes en l'air, les bras qui pendent,
// il nous regarde en riant ; d'une main il tient une banane, de l'autre il fait coucou. Le visage, les oreilles et le ventre beiges.
ami('singe', () => { const c = '#9A6238', f = '#6E4224', cC = '#B8814E', be = '#F3D3A6', beF = '#D9AF7A', rose = '#F2A0A8', bois = '#8A5A2E', boisF = '#5E3C1E', vert = '#5DBB63', vF = '#3E9148', ban = '#FFE14D', banF = '#E3B52A';
  // la petite branche en haut, ses feuilles, et la queue enroulée autour
  const branche = baton('M104,40 C160,30 240,28 300,36', 14, bois) + ligne('M130,36 q14,-4 26,-2 M230,32 q14,0 26,2', 3, boisF)
    + feuille([110, 40], [72, 18], 22, vert, vF, 4.5) + feuille([296, 36], [338, 22], 22, vert, vF, 4.5) + feuille([280, 34], [300, 6], 18, '#7CCB4F', vF, 4.5);
  const QUEUE = 'M208,146 C220,112 236,82 232,56 C228,34 210,22 196,32 C182,42 188,62 206,62 C220,62 226,50 222,40';
  const queue = tuyau(QUEUE, 11, c);
  // les jambes en l'air (genoux pliés) et les pieds, plante beige
  const jambe = () => tuyau('M178,150 C156,140 136,126 132,104', 22, c) + ell(132, 92, 20, 14, be, 5) + ligne('M118,84 l-4,-8 M128,80 l-2,-9 M140,80 l1,-9', 3.5, beF);
  // les bras qui pendent : l'un tient la banane, l'autre fait coucou
  const brasB = tuyau('M164,232 C142,256 124,272 108,282', 20, c) + circ(102, 288, 14, be, 5);
  const banane = place(forme('M-6,-34 C10,-30 20,-6 16,18 C14,30 6,38 -2,40 C4,26 6,10 2,-6 C0,-18 -6,-26 -6,-34 Z', ban, ligne('M4,-22 C12,-6 12,12 6,28', 3, banF) + ligne('M-2,-20 C4,-8 6,4 4,16', 4, '#FFF3A0', { opacity: .9 }))
    + path('M-8,-34 l-2,-10 l8,2 Z', '#6E4A2A', 3.5) + rond(-1, 40, 3.5, '#6E4A2A'), 84, 292, 1.45, 30);
  const brasC = tuyau('M236,232 C262,252 282,262 300,262', 20, c) + circ(308, 262, 15, be, 5) + ligne('M300,250 l-2,-8 M308,248 v-9 M316,250 l3,-8', 3, beF) + ligne('M330,244 q12,6 14,20 M338,226 q18,10 20,34', 4.5);
  const CORPS_S = 'M200,134 C236,134 254,160 252,196 C250,228 232,250 200,250 C168,250 150,228 148,196 C146,160 164,134 200,134 Z';
  const corps = forme(CORPS_S, c, ovale(200, 196, 30, 40, be) + ligne('M188,176 q12,6 24,0 M190,206 q10,5 20,0', 3, beF) + ligne('M160,170 q2,-18 14,-26', 6, cC));
  // la tête en bas : les oreilles, le visage beige en cœur, la mèche
  const oreille = () => circ(134, 302, 24, c) + rond(136, 304, 13, be);
  const tete = deux(oreille)
    + forme(dEll(200, 300, 66, 58), c, tache('M200,274 C216,252 254,256 256,286 C258,314 236,330 222,340 C212,350 188,350 178,340 C164,330 142,314 144,286 C146,256 184,252 200,274 Z', be) + ligne('M150,262 q12,-16 32,-18', 6, cC))
    + yeux(200, 290, 26, 11.5) + joues(200, 314, 46, 12, 7.5)
    + ovale(193, 310, 2.8, 2.2, f) + ovale(207, 310, 2.8, 2.2, f)
    + path('M182,322 Q200,318 218,322 C216,336 208,344 200,344 C192,344 184,336 182,322 Z', '#8F2437', 4.5) + decoupe('M182,322 Q200,318 218,322 C216,336 208,344 200,344 C192,344 184,336 182,322 Z', ovale(200, 344, 10, 7, '#F77E93')) + path('M182,322 Q200,318 218,322 C216,336 208,344 200,344 C192,344 184,336 182,322 Z', 'none', 4.5)
    + ligne('M168,266 q10,-6 20,-2 M212,264 q10,-4 20,2', 4.5, f);
  return queue + branche + deux(jambe) + brasB + brasC + corps + tete + banane + circ(100, 290, 13, be, 5)
    + eclat(70, 160, 8, '#fff', 3) + eclat(336, 140, 6, '#fff', 3); });

// ───────────────────────── LE TIGRE ─────────────────────────
// Il court à toute vitesse vers la droite (les pattes lancées, la queue qui flotte derrière, des traits de vitesse), la tête
// tournée vers nous : orange vif à rayures noires en pointes (bien symétriques sur le visage), le menton, les joues et le ventre
// blancs ; il est tout content d'aller si vite.
ami('tigre', () => { const c = '#F7862B', f = '#D2651A', fo = '#D97524', b = '#FFF8EE', bF = '#E8DCCB', nr = '#2E2628', rose = '#F49AA8';
  const HX = 290, HY = 146;
  // la queue qui flotte derrière lui, ses anneaux noirs et son bout noir
  const segQ = [[[104, 236], [70, 228], [42, 204], [44, 164]], [[44, 164], [46, 140], [58, 126], [72, 124]]];
  const largQ = t => 22 - 6 * t;
  const QT = effile(segQ, largQ);
  const queue = path(QT, c) + decoupe(QT, travers(segQ, largQ, [.16, .32, .48, .64], 1.3, 8, nr, .1) + tache(auBout(segQ, largQ, .84), nr)) + path(QT, 'none');
  // une patte (de la hanche ou de l'épaule jusqu'au bout), rayée, et sa grosse patte ronde
  const jambe = (d, k, x, y, a) => { const segs = d; const lg = t => 36 - 6 * t;
    return forme(effile(segs, lg, true), k, travers(segs, lg, [.34, .58], 1.1, 7, nr, .1)) + place(ell(0, 0, 24, 15, k, 6) + ligne('M-8,-4 v10 M2,-5 v11 M12,-4 v10', 3, fonce(k, .8)), x, y, 1, a); };
  const CORPS_T = 'M90,248 C86,212 118,194 164,196 C208,198 246,196 272,206 C300,218 304,256 286,276 C262,298 198,300 152,296 C112,292 94,274 90,248 Z';
  const corps = forme(CORPS_T, c, tache('M84,262 C134,300 240,302 310,254 V330 H84 Z', b) + ligne('M120,214 Q160,200 204,204', 7, '#FFAE64', { opacity: .8 })
    + [118, 148, 178, 208, 238].map((x, i) => raie(x + 8, 190, x + 2, 214, x - 10, 238 + (i % 2) * 8, 15, nr)).join('')
    + raie(92, 232, 104, 240, 118, 244, 12, nr) + raie(94, 262, 106, 266, 120, 266, 11, nr));
  const vitesse = ligne('M10,262 h38 M2,286 h44 M14,310 h34', 5) + [[46, 336, 10], [28, 346, 7], [66, 350, 6]].map(([x, y, r]) => circ(x, y, r, '#FFF1D6', 4)).join('');
  // la tête, tournée vers nous
  const oreille = () => forme(dEll(HX - 50, HY - 54, 22, 21), c, tache(`M${HX - 76},${HY - 78} Q${HX - 50},${HY - 90} ${HX - 24},${HY - 78} L${HX - 24},${HY - 64} Q${HX - 50},${HY - 76} ${HX - 76},${HY - 62} Z`, nr) + rond(HX - 48, HY - 49, 11, b));
  const joueBlanche = () => tache(`M${HX - 62},${HY + 6} L${HX - 84},${HY + 16} L${HX - 68},${HY + 24} L${HX - 86},${HY + 40} L${HX - 62},${HY + 42} L${HX - 70},${HY + 58} L${HX - 40},${HY + 50} C${HX - 30},${HY + 40} ${HX - 32},${HY + 16} ${HX - 50},${HY + 6} Z`, b);
  const rayuresTete = () => raie(HX - 80, HY - 10, HX - 62, HY - 10, HX - 42, HY - 2, 14, nr) + raie(HX - 80, HY + 16, HX - 64, HY + 16, HX - 46, HY + 22, 13, nr)
    + raie(HX - 30, HY - 68, HX - 30, HY - 52, HX - 20, HY - 36, 12, nr) + raie(HX - 58, HY - 54, HX - 50, HY - 42, HX - 36, HY - 34, 11, nr);
  const tete = deux(oreille, HX)
    + forme(dEll(HX, HY, 80, 70), c, deux(joueBlanche, HX) + deux(rayuresTete, HX) + raie(HX, HY - 70, HX, HY - 56, HX, HY - 38, 13, nr)
      + ovale(HX - 15, HY + 36, 24, 18, b) + ovale(HX + 15, HY + 36, 24, 18, b) + ovale(HX, HY + 56, 22, 14, b) + ovale(HX - 32, HY - 22, 11, 6, b) + ovale(HX + 32, HY - 22, 11, 6, b))
    + yeux(HX, HY - 2, 32, 12) + joues(HX, HY + 22, 54, 13, 8)
    + path(`M${HX - 12},${HY + 22} h24 q4,0 1,4 l-10,10 q-3,3 -6,0 l-10,-10 q-3,-4 1,-4 Z`, rose, 4) + rond(HX - 5, HY + 25, 2.6, '#fff', { opacity: .75 })
    + ligne(`M${HX},${HY + 36} v5`, 4) + bouche(HX, HY + 42, 'grand', .9)
    + points([[HX - 24, HY + 34], [HX - 32, HY + 42], [HX - 20, HY + 44], [HX + 24, HY + 34], [HX + 32, HY + 42], [HX + 20, HY + 44]], f, 2.3)
    + deux(() => ligne(`M${HX - 42},${HY + 32} l-24,-7 M${HX - 42},${HY + 40} l-26,0 M${HX - 42},${HY + 48} l-24,7`, 2.6), HX);
  return vitesse + queue
    + jambe([[[126, 276], [104, 296], [80, 312], [62, 322]]], fo, 54, 326, 20) + jambe([[[262, 276], [290, 290], [316, 300], [340, 300]]], fo, 350, 300, -8)
    + corps
    + jambe([[[136, 272], [130, 300], [112, 326], [98, 346]]], c, 92, 350, 30) + jambe([[[252, 276], [270, 304], [286, 330], [304, 346]]], c, 312, 350, -16)
    + tourne(tete, 6, HX, HY + 60)
    + eclat(372, 66, 8, '#fff', 3) + eclat(160, 120, 6, '#fff', 3); });

// ───────────────────────── LE CHAMEAU ─────────────────────────
// Couché sur ses pattes repliées, de profil (il regarde vers nous) : beige-brun, ses DEUX bosses, une belle couverture rayée
// à pompons posée entre les bosses ; il mâchonne tranquillement un brin de paille, les paupières lourdes et de longs cils.
ami('chameau', () => { const c = '#D9A76A', f = '#B07D44', fC = '#E9C08A', cl = '#F3DCB5', rouge = '#E0393E', rf = '#B52A30', jaune = '#FFD23F', bleu = '#3F7FD9', vert = '#3FA65A', paille = '#F2C94C';
  const CORPS_CH = 'M118,302 C112,268 128,246 152,238 C150,184 214,176 222,226 C230,224 236,224 242,226 C246,180 310,178 314,240 C336,254 352,282 344,310 C338,334 318,344 296,344 L142,344 C124,342 118,322 118,302 Z';
  const corps = forme(CORPS_CH, c, tache('M100,312 Q220,330 360,310 V360 H100 Z', cl) + ligne('M164,214 q8,-22 30,-28 M256,212 q8,-22 30,-26', 7, fC) + ligne('M300,262 q16,14 18,36', 3.5, f));
  // la couverture entre les bosses : ses bandes de couleur, sa frange de pompons
  const COUV = 'M196,224 Q232,238 266,224 L284,300 Q232,316 178,300 Z';
  const couverture = forme(COUV, rouge, ligne('M186,252 Q232,264 278,252', 10, jaune) + ligne('M182,276 Q232,290 282,276', 10, bleu)
      + ligne('M184,264 l10,-8 l10,8 l10,-8 l10,8 l10,-8 l10,8 l10,-8 l10,8 l10,-8', 3, rf))
    + [[184, 306, jaune], [202, 312, bleu], [220, 315, vert], [238, 315, jaune], [256, 312, bleu], [274, 306, vert]].map(([x, y, k]) => ligne(`M${x},${y - 8} v6`, 3) + circ(x, y + 4, 7, k, 4)).join('');
  // les pattes repliées dessous, les genoux calleux
  const plie = (x, l) => path(`M${x},334 C${x - 4},320 ${x + 12},316 ${x + 28},318 L${x + l},322 C${x + l + 12},324 ${x + l + 12},346 ${x + l},350 L${x + 14},352 C${x + 4},352 ${x},346 ${x},334 Z`, c) + ovale(x + 22, 336, 12, 8, f) + ligne(`M${x + l - 8},334 v14`, 3, f);
  // le cou, qui monte de la poitrine
  const segN = [[[160, 290], [120, 262], [92, 226], [94, 160]]];
  const largN = t => 58 - 14 * t;
  const cou = forme(effile(segN, largN), c, meche(segN, largN, -.5, .1, .9, 8, cl) + ligne('M122,214 q-6,10 -4,22 M112,240 q-6,8 -4,18', 3.5, f));
  const queue = baton('M342,282 C356,294 360,310 356,326', 5, c, 4) + path('M350,322 C346,334 350,344 358,348 C366,340 366,330 362,322 Z', f, 4);
  // la tête, tournée vers nous : longue, le crâne rond en haut, le grand museau clair en bas ; une petite touffe frisée,
  // de petites oreilles, les yeux rêveurs aux paupières lourdes et aux longs cils ; il mâchonne un brin de paille.
  const HX = 96, HY = 96;
  const TETE_CH = `M${HX - 44},${HY - 6} C${HX - 44},${HY - 40} ${HX - 22},${HY - 56} ${HX},${HY - 56} C${HX + 24},${HY - 56} ${HX + 44},${HY - 40} ${HX + 44},${HY - 8}`
    + ` C${HX + 44},${HY + 8} ${HX + 40},${HY + 16} ${HX + 42},${HY + 28} C${HX + 46},${HY + 56} ${HX + 28},${HY + 76} ${HX + 2},${HY + 76}`
    + ` C${HX - 24},${HY + 76} ${HX - 42},${HY + 56} ${HX - 38},${HY + 30} C${HX - 36},${HY + 16} ${HX - 44},${HY + 8} ${HX - 44},${HY - 6} Z`;
  const oreille = () => tourne(ell(HX - 48, HY - 30, 17, 10, c, 5) + ovale(HX - 48, HY - 30, 9, 4.5, '#E8B28C'), -28, HX - 48, HY - 30);
  // l'œil rêveur : la paupière couleur du pelage couvre le haut, trois longs cils qui remontent vers l'extérieur
  const oeilLourd = (x, y, s) => rond(x, y + 1, 11.5, T) + rond(x + 3, y - 2, 3.6, '#fff') + rond(x - 3, y + 6, 1.6, '#fff')
    + tache(`M${x - 15},${y - 4} Q${x},${y - 14} ${x + 15},${y - 4} L${x + 15},${y - 18} L${x - 15},${y - 18} Z`, c) + ligne(`M${x - 13},${y - 4} Q${x},${y - 14} ${x + 13},${y - 4}`, 4.5)
    + ligne(`M${x - s * 12},${y - 5} l${-s * 8},-2 M${x - s * 8},${y - 9} l${-s * 5},-7 M${x - s * 2},${y - 11} l${-s * 1},-8`, 3.2);
  const tete = deux(oreille, HX)
    + path(bosses(HX - 2, HY - 56, 20, 11, 6, .75, .3), f, 4.5) + ligne(`M${HX - 8},${HY - 60} q6,-4 12,0`, 3, fC)
    + forme(TETE_CH, c, ovale(HX + 2, HY + 50, 40, 30, cl) + ligne(`M${HX - 30},${HY - 30} q8,-14 24,-18`, 5, fC))
    + oeilLourd(HX - 20, HY - 6, 1) + oeilLourd(HX + 20, HY - 6, -1) + joues(HX, HY + 20, 34, 10, 6.5)
    + ligne(`M${HX - 16},${HY + 36} q5,-6 11,-4 M${HX + 20},${HY + 36} q-5,-6 -11,-4`, 4)
    + ligne(`M${HX - 16},${HY + 58} q16,10 34,-2`, 4.5) + ligne(`M${HX - 2},${HY + 66} q6,3 12,0`, 3.5, '#C9A274')
    + baton(`M${HX + 16},${HY + 57} L${HX + 48},${HY + 44}`, 3.5, paille, 2.5) + baton(`M${HX + 18},${HY + 59} L${HX + 46},${HY + 62}`, 3, paille, 2.5)
    + ligne(`M${HX + 54},${HY + 68} q8,4 10,12`, 4);
  return queue + cou + corps + couverture + plie(98, 92) + plie(262, 64) + tete
    + eclat(330, 150, 8, '#fff', 3) + eclat(200, 140, 6, '#fff', 3); });

// ───────────────────────── LE PERROQUET ─────────────────────────
// Un grand ara rouge vif, perché sur sa petite branche : les ailes bleues et jaunes (il en lève une pour parler avec les mains),
// le tour des yeux blanc, le gros bec crochu clair, grand ouvert comme s'il répétait ce qu'on dit ; sa longue queue pend derrière.
ami('perroquet', () => { const r = '#E8352E', rF = '#B8262A', rC = '#FF7A62', j = '#FFD23F', jF = '#E0A21C', bl = '#2F7FD9', blF = '#1F5BA8', bec = '#F4EDE0', becF = '#C9BFAE', gris = '#8A93A8', bois = '#8A5A2E', vert = '#5DBB63', vF = '#3E9148';
  // la queue : de longues plumes rouges et bleues qui pendent derrière la branche
  const plumeQ = (b2, p2, l, k, kc) => { const a = amande(b2, p2, l); return forme(a.d, k, ligne(`M${P(a.Q(.05, 0))} L${P(a.Q(.92, 0))}`, 3.5, kc)); };
  const queue = plumeQ([184, 300], [162, 404], 30, bl, blF) + plumeQ([216, 300], [240, 404], 30, bl, blF) + plumeQ([200, 300], [202, 414], 34, r, rF);
  const branche = baton('M84,350 C150,340 250,340 322,348', 16, bois) + ligne('M120,346 q16,-4 30,-2 M250,344 q16,0 30,3', 3, '#5E3C1E')
    + feuille([96, 350], [58, 334], 20, vert, vF, 4.5) + feuille([316, 348], [352, 330], 20, vert, vF, 4.5);
  const pattes = deux(() => path('M170,330 l-10,14 l-12,6 h16 l6,-6 l4,8 h12 l-4,-8 l10,4 l-4,-18 Z', gris, 5));
  // le corps (l'œuf d'oiseau()), son plastron en écailles
  const corps = forme(OEUF, r, ligne('M150,262 q10,10 20,0 q10,10 20,0 q10,10 20,0 q10,10 20,0 q10,10 20,0 M160,290 q10,10 20,0 q10,10 20,0 q10,10 20,0 q10,10 20,0', 3.5, rF)
    + ligne('M126,150 Q140,118 170,104', 8, rC));
  // l'aile pliée (à gauche) : rouge en haut, une bande jaune, les grandes plumes bleues au bout
  const AILE = 'M116,200 C84,220 74,282 92,330 C108,326 122,306 128,284 C136,256 134,224 116,200 Z';
  const aileG = forme(AILE, r, tache('M60,250 C100,244 130,252 150,264 V340 H60 Z', j) + tache('M60,278 C100,272 130,280 150,292 V340 H60 Z', bl)
    + ligne('M92,306 l8,-14 M104,312 l6,-16 M116,304 l4,-14', 3, blF) + ligne('M98,240 q6,-10 14,-14', 3, rF));
  // l'aile levée (à droite) : il « parle avec les mains » ; ses plumes en éventail
  const AILE_D = 'M272,206 C296,190 322,166 338,136 L352,104 Q362,92 370,104 L368,118 Q380,110 384,124 L376,138 Q388,136 388,150 L374,162 Q384,166 380,178 L360,184 C340,200 310,226 284,240 Z';
  const aileD = forme(AILE_D, bl, tache('M250,150 C290,200 330,190 360,150 L300,130 Z', j) + tache('M250,170 C276,200 300,196 330,178 L260,150 Z', r)
      + tache('M240,140 C280,230 300,236 320,226 L290,200 Z', r) + ligne('M330,150 l28,-34 M340,162 l30,-20 M346,174 l28,-8', 3, blF));
  // le visage : les grandes taches blanches autour des yeux (et leurs petites lignes de plumes)
  const face = deux(() => ovale(162, 182, 26, 30, '#FDFBF7') + ligne('M146,196 q6,3 12,0 M146,206 q6,3 12,0 M150,170 q4,-3 8,-2', 2.4, '#E0B8B0'));
  // le bec crochu, grand ouvert : le dessous sombre, la langue, puis le haut clair qui se recourbe en crochet
  const BEC_H = 'M172,194 C170,172 230,172 228,194 C228,214 218,232 208,242 C204,248 202,254 198,256 C194,250 194,244 190,240 C180,230 172,214 172,194 Z';
  const becOuvert = path('M180,214 C180,240 190,262 200,264 C210,262 220,240 220,214 Z', '#3A3540', 5) + ovale(209, 246, 7, 6, '#F08AA0') + ovale(191, 246, 7, 6, '#F08AA0')
    + forme(BEC_H, bec, tache('M170,232 Q200,226 232,232 V270 H170 Z', '#4A4450') + ligne('M182,186 q6,-8 16,-8', 4, '#fff')) + ligne('M188,216 q12,8 24,0', 3, becF)
    + rond(190, 184, 2.4, becF) + rond(210, 184, 2.4, becF);
  const parle = ligne('M236,246 q10,6 14,16 M244,230 q16,8 20,26', 4.5);
  return queue + branche + pattes + corps + aileG + aileD
    + face + yeux(200, 180, 38, 11) + joues(200, 210, 64, 13, 8)
    + becOuvert + parle + eclat(70, 150, 8, '#fff', 3) + eclat(300, 70, 6, '#fff', 3); });

// ───────────────────────── LE PANDA ─────────────────────────
// Assis de face, tout blanc avec ses oreilles, ses taches autour des yeux (les yeux noirs posés sur des ronds blancs),
// ses bras, ses jambes et une écharpe noire sur les épaules ; il tient à deux mains une tige de bambou comme un épi de maïs
// et la croque : il en manque une bouchée, des miettes volent, ses joues sont pleines.
ami('panda', () => { const b = '#FDFBF7', bF = '#E3E1EA', nr = '#2F2C34', nrC = '#56525E', rose = '#F7A8B8', bam = '#8CC84B', bamF = '#5E9F34', bamC = '#C4E88A', vert = '#5DBB63', vF = '#3E9148';
  const TY = 136;
  // la tige de bambou, en travers devant la bouche : ses nœuds, ses feuilles au bout, et la bouchée qui manque
  const TIGE = 'M104,212 L300,198';
  const bx = 204, by = 197, br = 13;
  const tige = sauf(dEll(bx, by - 6, br, br), ligne(TIGE, 30, T) + ligne(TIGE, 20, bam) + ligne('M108,206 L296,192', 5, bamC)
      + [[146, 210], [252, 202]].map(([x, y]) => ligne(`M${x},${y - 13} v26`, 7, T) + ligne(`M${x},${y - 10} v20`, 3, bamF)).join(''))
    + decoupe('M80,170 L320,170 L320,230 L80,230 Z', decoupe(`M${bx - 40},${by - 9} H${bx + 40} V${by + 30} H${bx - 40} Z`, circ(bx, by - 6, br, 'none', 7)))
    + feuille([300, 198], [356, 168], 16, vert, vF, 4.5) + feuille([300, 198], [354, 222], 15, '#7CCB4F', vF, 4.5) + feuille([290, 196], [318, 150], 13, vert, vF, 4.5);
  const miettes = [[76, 176, 20], [66, 154, -30], [84, 142, 40]].map(([x, y, a]) => tourne(path(`M${x - 5},${y - 4} h9 l1,7 h-10 Z`, bam, 3), a, x, y)).join('');
  // les bras noirs qui montent tenir la tige, les pattes (coussinets roses vers nous)
  const bras = (d, x, y) => tuyau(d, 30, nr) + circ(x, y, 18, nr, 6) + ligne(`M${x - 8},${y - 14} v-4 M${x},${y - 16} v-4 M${x + 8},${y - 14} v-4`, 3, nrC);
  return bete2({ c: b, c2: b, ty: TY, trx: 100, try: 84, ecart: 50, r: 10, dy: 10, dj: 30, ej: 36,
    surCorps: tache('M100,214 Q200,248 300,214 V262 Q200,290 100,262 Z', nr) + ovale(200, 318, 44, 44, '#fff') + ligne('M176,336 q24,10 48,0', 3.5, bF),
    pieds: deux(() => ell(148, 346, 34, 24, nr) + coussinets(148, 348, 1.1, rose) + ligne('M126,330 q4,-6 10,-8', 3, nrC)),
    brasG: '', brasD: '',
    oreilles: deux(() => circ(116, 70, 30, nr) + rond(110, 62, 8, nrC)),
    masque: deux(() => tache('M146,128 C124,126 110,146 114,166 C118,184 142,188 162,174 C178,162 176,130 146,128 Z', nr) + ligne('M150,106 q12,-6 24,-2', 4, bF)),
    sousVisage: rond(150, 146, 15, '#fff') + rond(250, 146, 15, '#fff') + rond(148, 142, 5, nrC) + rond(252, 142, 5, nrC),
    museau: ovale(200, 178, 16, 11, nr) + rond(204, 174, 4, '#fff', { opacity: .6 }) + ligne('M200,189 v4', 4)
      + path('M186,192 Q200,186 214,192 C214,204 206,208 200,208 C194,208 186,204 186,192 Z', '#8F2437', 4.5)
      + ligne('M128,186 q-8,8 -4,18 M272,186 q8,8 4,18', 4, bF),
    objet: bras('M150,258 C132,240 122,224 122,210', 112, 206) + bras('M250,258 C268,240 278,224 280,206', 284, 200)
      + tige + circ(116, 206, 18, nr, 6) + circ(282, 200, 18, nr, 6) + ligne('M108,192 l4,8 M118,190 l2,8 M276,186 l2,8 M286,186 l0,8', 3, nrC)
      + miettes + eclat(64, 104, 8, '#fff', 3) + eclat(340, 290, 6, '#fff', 3) }); });

// ───────────────────────── LE KOALA ─────────────────────────
// Un koala gris tout câlin, accroché à une branche d'eucalyptus qui passe en biais tout contre lui : il la serre dans ses
// bras, la joue posée dessus, les yeux mi-clos (il s'endort) ; ses grandes oreilles rondes toutes poilues, blanches dedans,
// son gros nez noir ovale. Quelques longues feuilles d'eucalyptus au bout de la branche.
ami('koala', () => { const c = '#A3A9B8', f = '#7A8194', cC = '#C4C9D4', b = '#F4F5F9', bF = '#D5D8E2', nez = '#2E2A33', bois = '#9A6A44', boisF = '#6E4A2E', boisC = '#BE8C62', eu = '#8CC4A4', euF = '#5E9C7C', euC = '#B8E0C8';
  // la branche : elle monte en biais, de bas en haut vers la droite
  const BR = 'M96,396 C140,300 190,210 246,128 C262,104 280,74 304,40';
  const branche = baton(BR, 30, bois) + ligne('M110,370 C150,286 196,206 240,142', 4, boisF) + ligne('M128,368 C168,288 214,212 258,146', 5, boisC, { opacity: .8 })
    + baton('M272,86 C298,80 318,70 330,52', 9, bois, 4.5);
  const feuilles = feuille([300, 44], [350, 2], 15, eu, euF, 4.5) + feuille([330, 54], [378, 44], 14, '#9CCFB0', euF, 4.5) + feuille([318, 66], [360, 96], 14, eu, euF, 4.5)
    + feuille([110, 368], [58, 352], 14, eu, euF, 4.5) + feuille([104, 382], [64, 396], 13, '#9CCFB0', euF, 4.5);
  // le corps, derrière la branche ; les pattes qui l'enlacent par-dessus
  const corps = forme(dEll(220, 266, 72, 84), c, ovale(232, 284, 40, 54, b) + ligne('M166,224 q-6,20 -2,40', 4, f));
  const pied = tuyau('M196,330 C176,330 160,326 150,318', 26, c) + ell(142, 316, 20, 15, nez, 5) + ligne('M132,304 l-4,-6 M142,302 v-7 M152,304 l3,-6', 3);
  const brasBas = tuyau('M262,250 C230,262 198,262 176,252', 26, c) + ell(168, 246, 17, 14, nez, 5) + ligne('M158,236 l-4,-6 M166,233 l-1,-7 M175,235 l2,-6', 3);
  const brasHaut = tuyau('M268,206 C252,214 236,212 222,200', 26, c) + ell(214, 194, 16, 14, nez, 5) + ligne('M204,184 l-4,-6 M212,181 l-1,-7 M221,183 l2,-6', 3);
  // la tête, posée contre la branche : les oreilles toutes poilues, le grand nez, les yeux mi-clos
  const HX = 168, HY = 132;
  const oreille = (x, y) => forme(bosses(x, y, 40, 38, 13, .7, .2), c, path(bosses(x + 4, y + 4, 24, 22, 10, .7, .4), b, 0) + ligne(`M${x - 6},${y + 6} l-6,4 M${x + 2},${y + 14} l-2,8 M${x + 12},${y + 4} l6,6`, 3, bF));
  const oeilMiClos = (x, y) => decoupe(`M${x - 14},${y + 1} Q${x},${y - 7} ${x + 14},${y + 1} V${y + 16} H${x - 14} Z`, rond(x, y + 1, 10.5, T) + rond(x + 3, y + 5, 2.6, '#fff'))
    + ligne(`M${x - 13},${y + 1} Q${x},${y - 7} ${x + 13},${y + 1}`, 4.5) + ligne(`M${x - 13},${y + 1} l-4,-3 M${x + 13},${y + 1} l4,-3`, 3.5);
  const tete = oreille(HX - 70, HY - 42) + oreille(HX + 72, HY - 46)
    + forme(dEll(HX, HY, 80, 68), c, ovale(HX, HY + 44, 46, 24, cC) + ligne(`M${HX - 52},${HY - 36} q14,-16 36,-20`, 6, cC))
    + oeilMiClos(HX - 38, HY - 2) + oeilMiClos(HX + 38, HY - 2) + joues(HX, HY + 24, 60, 13, 8)
    + ell(HX, HY + 18, 20, 27, nez, 5) + ligne(`M${HX - 8},${HY + 2} q-2,10 0,20`, 4, '#5A5562') + rond(HX + 6, HY + 4, 3.2, '#fff', { opacity: .5 })
    + ligne(`M${HX - 13},${HY + 51} q13,11 26,0`, 4.5);
  return corps + branche + pied + brasBas + feuilles + tourne(tete, 10, HX + 40, HY + 70) + brasHaut
    + coeur(58, 70, 15, '#F0607A', 4.5) + coeur(34, 108, 9, '#F7A8B8', 4) + eclat(64, 220, 7, '#fff', 3) + eclat(372, 170, 6, '#fff', 3); });

// ───────────────────────── LE KANGOUROU ─────────────────────────
// Un kangourou fauve roux à ventre crème, en plein bond : debout sur ses grands pieds, appuyé sur sa grosse queue, de longues
// oreilles ; il nous fait coucou, et son bébé sort la tête de la poche, tout content. Des traits de mouvement sous ses pieds.
ami('kangourou', () => { const c = '#D9844A', f = '#AE5F2C', cC = '#F0A868', cr = '#FBE6C8', crF = '#E2C292', rose = '#F7B3BE', nz = '#4A2E24';
  // la grosse queue qui balaie vers la droite et touche le sol
  const segQ = [[[232, 300], [274, 318], [316, 334], [358, 346]]];
  const largQ = t => 50 - 28 * t;
  const queue = forme(effile(segQ, largQ, true), c, meche(segQ, largQ, .5, .1, .9, 8, cC));
  // les grands pieds (celui du fond plus sombre), la grosse cuisse
  const PIED = 'M112,340 C112,328 126,324 146,326 L234,330 C248,332 250,350 236,352 L124,354 C114,354 112,348 112,340 Z';
  const cuisse = forme('M170,252 C206,236 252,256 256,296 C258,324 238,340 206,340 C180,340 160,322 160,294 C160,276 162,262 170,252 Z', c, ligne('M180,270 q-10,20 -4,42', 4, f));
  const CORPS_K = 'M182,142 C142,146 124,196 126,248 C128,296 150,330 194,330 C234,330 252,300 248,250 C244,196 222,140 182,142 Z';
  const corps = forme(CORPS_K, c, tache('M184,176 C156,178 148,220 150,262 C152,298 168,318 192,318 C218,318 228,296 226,258 C224,214 212,176 184,176 Z', cr) + ligne('M138,200 q-6,24 -4,50', 6, cC));
  // le bébé dans la poche : sa petite tête, ses oreilles, ses menottes sur le bord
  const bebe = path('M172,248 C166,232 168,214 176,210 C182,220 184,232 184,244 Z', c, 4.5) + path('M208,244 C210,230 216,218 226,214 C228,228 222,240 216,248 Z', c, 4.5)
    + forme(dEll(196, 256, 26, 22), c, ovale(196, 266, 14, 9, cr)) + yeux(196, 252, 11, 6, 'joie') + ovale(196, 262, 5, 3.5, nz) + ligne('M190,268 q6,5 12,0', 3.5) + joues(196, 262, 16, 5.5, 3.5);
  const poche = path('M150,272 Q192,292 230,270 C232,300 214,318 190,318 C166,318 152,300 150,272 Z', cr) + ligne('M154,282 q36,14 72,-6', 3, crF)
    + circ(176, 274, 7, c, 4) + circ(216, 272, 7, c, 4);
  // les petits bras : l'un fait coucou, l'autre est replié contre la poitrine
  const brasC = tuyau('M146,186 C122,184 106,166 102,144', 16, c) + circ(100, 134, 12, c, 5) + ligne('M92,124 l-3,-6 M100,121 v-7 M108,124 l3,-6', 3) + ligne('M76,128 q-8,10 -6,22 M66,110 q-16,16 -12,38', 4.5);
  const brasP = tuyau('M226,190 C238,206 236,222 222,228', 16, c) + circ(216, 230, 11, c, 5);
  // la tête : les longues oreilles, le museau clair, le nez sombre
  const HX = 186, HY = 96;
  const oreille = (a) => place(forme('M-15,0 C-23,-28 -19,-58 0,-76 C19,-58 23,-28 15,0 Z', c, tache('M-6,-6 C-12,-28 -10,-50 0,-62 C10,-50 12,-28 6,-6 Z', rose)), HX, HY - 34, 1, a);
  const tete = oreille(-22) + oreille(22)
    + forme(dEll(HX, HY, 64, 54), c, ovale(HX, HY + 32, 38, 26, cr) + ligne(`M${HX - 42},${HY - 26} q12,-14 30,-16`, 5, cC))
    + yeux(HX, HY - 4, 29, 12) + joues(HX, HY + 20, 48, 12, 7.5)
    + ovale(HX, HY + 20, 12, 9, nz) + rond(HX + 3, HY + 17, 2.8, '#fff', { opacity: .7 }) + ligne(`M${HX},${HY + 29} v4`, 3.5) + bouche(HX, HY + 34, 'grand', .82);
  const saut = ligne('M128,374 q30,8 60,0 M196,378 q24,6 48,0 M300,370 q16,6 34,0', 4.5) + [[110, 368, 8], [96, 356, 5.5]].map(([x, y, r]) => circ(x, y, r, '#FFF1D6', 4)).join('');
  return saut + g(queue + path('M120,346 C120,336 132,332 150,334 L232,338 C246,340 246,354 234,356 L130,358 C122,358 120,352 120,346 Z', f) + cuisse + forme(PIED, c, ligne('M128,346 h96', 3, f))
    + corps + bebe + poche + brasP + brasC + tete, 'rotate(-6 200 340)')
    + eclat(300, 120, 8, '#fff', 3) + eclat(280, 220, 6, '#fff', 3); });

module.exports = L;

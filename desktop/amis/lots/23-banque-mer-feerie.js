// LES ANCIENS AMIS REDESSINÉS, LA MER ET LA FÉERIE (lot 23) : la baleine, le crabe, l'étoile de mer, la méduse, la mouette,
// la fée bleue, la fée de la forêt, la petite fée, la licorne, le dragon vert, le dragon rouge et la sorcière.
// (Ils existaient déjà sous la forme d'anciennes petites images de la banque : ce sont les mêmes amis, dans le style maison.
// Les fées, la licorne, les dragons et la sorcière sont des créations originales.)
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, W, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, TETE, bras, perso,
  CH, OB, tuyau, oeil, joue, CORPS_BETE, pm, nez, OEUF } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (une tige, une patte fine, un tentacule)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// une goutte d'eau (la pointe en haut), tournée de a degrés
const goutte = (x, y, r, a = 0, c = '#7FD0F5') => tourne(path(`M${x},${n(y - r * 1.6)} q${n(r * 1.2)},${n(r * 1.4)} 0,${n(r * 2.4)} q${n(-r * 1.2)},${n(-r)} 0,${n(-r * 2.4)} Z`, c, 4) + rond(x - r * .3, y + r * .2, r * .28, '#fff', { opacity: .8 }), a, x, y);
// une bulle d'eau
const bulle = (x, y, r) => circ(x, y, r, '#DDF3FB', 3.5, { 'fill-opacity': .8 }) + rond(x - r * .35, y - r * .35, r * .3, '#fff');
// un reflet blanc (un trait clair un peu transparent)
const lustre = (d, w = 8, o = .4) => ligne(d, w, '#fff', { opacity: o });
// une note de musique (une croche), bordée de sombre ; « double » : deux croches liées
const note = (x, y, c, k = 1, double = false) => {
  const tete = (cx, cy) => tourne(ell(cx, cy, 10 * k, 7.5 * k, c, 4.5), -22, cx, cy);
  if (double) return baton(`M${n(x + 8 * k)},${y} V${n(y - 40 * k)} L${n(x + 38 * k)},${n(y - 48 * k)} V${n(y - 8 * k)}`, 4.5 * k, c, 3.5) + tete(x, y) + tete(x + 30 * k, y - 8 * k);
  return baton(`M${n(x + 8 * k)},${y} V${n(y - 42 * k)} q${n(4 * k)},${n(12 * k)} ${n(16 * k)},${n(16 * k)} q${n(6 * k)},${n(8 * k)} ${n(2 * k)},${n(18 * k)}`, 4.5 * k, c, 3.5) + tete(x, y);
};
const P = ([x, y]) => `${n(x)},${n(y)}`;
// Les formes allongées qui suivent une courbe (un bras d'étoile de mer, une queue, un ruban) : une suite de courbes de Bézier
// [[p0, p1, p2, p3], …] et la largeur larg(t) le long de la courbe (t de 0 au départ à 1 au bout).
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
// un trait qui suit la même courbe, décalé de « dec » (en part de la demi-largeur : -1 à 1), de t0 à t1
function meche(segs, larg, dec, t0, t1, w = 4, c = T, x) {
  const { pts, N } = leLong(segs, larg); const L2 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2 * dec;
    L2.push([pts[i][0] - dy / l * h, pts[i][1] + dx / l * h]); }
  return ligne('M' + L2.map(P).join(' L'), w, c, x);
}
// des traits EN TRAVERS de la courbe aux endroits ts (des anneaux, des plis), sur k de la largeur
function travers(segs, larg, ts, k = .8, w = 3.5, c = T, bombe = .25) {
  const { pts, N } = leLong(segs, larg); let d = '';
  for (const t of ts) { const i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, h = larg(i / N) / 2 * k, [x, y] = pts[i];
    d += `M${n(x - uy * h)},${n(y + ux * h)} Q${n(x + ux * h * bombe)},${n(y + uy * h * bombe)} ${n(x + uy * h)},${n(y - ux * h)} `; }
  return ligne(d, w, c);
}
// un point de la courbe (x, y) et sa direction a (en degrés)
function surLaCourbe(segs, larg, t) {
  const { pts, N } = leLong(segs, larg), i = Math.max(1, Math.min(N - 1, Math.round(t * N))), a = pts[i - 1], b = pts[i + 1];
  return { x: pts[i][0], y: pts[i][1], a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI };
}
// la bande comprise entre deux décalages dec0 et dec1 de la courbe (en part de la demi-largeur), de t0 à t1 (un ventre clair)
function bandeL(segs, larg, dec0, dec1, t0 = 0, t1 = 1) {
  const { pts, N } = leLong(segs, larg), A0 = [], A1 = [];
  for (let i = Math.round(t0 * N); i <= Math.round(t1 * N); i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = larg(i / N) / 2;
    A0.push([pts[i][0] - dy / l * h * dec0, pts[i][1] + dx / l * h * dec0]); A1.push([pts[i][0] - dy / l * h * dec1, pts[i][1] + dx / l * h * dec1]); }
  return 'M' + A0.map(P).join(' L') + ' L' + A1.reverse().map(P).join(' L') + ' Z';
}
// Plusieurs formes réunies en une seule (un corps et ses bras) : le trait ne court que tout autour de l'ensemble.
// (Chaque forme est d'abord tracée avec un trait double, puis remplie par-dessus ; « dedans » est découpé dans chacune.)
const unir = (ds, c, dedans = '', w = W) => ds.map(d => path(d, 'none', 2 * w)).join('') + ds.map(d => tache(d, c)).join('') + (dedans ? ds.map(d => decoupe(d, dedans)).join('') : '');
// ne garder d'un dessin que ce qui tombe HORS d'une forme
let _hors = 0;
const hors = (d, dedans) => { const id = 'h23-' + (++_hors); return `<clipPath id="${id}"><path d="M-200,-200 H600 V600 H-200 Z ${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">${dedans}</g>`; };
// une petite bande d'eau à vaguelettes : de x0 à x1, la surface à y, le fond à yb
const vagues = (x0, x1, y, yb, nb) => { const l = (x1 - x0) / nb; let d = `M${x0},${y}`;
  for (let i = 0; i < nb; i++) d += ` q${n(l / 4)},${-9} ${n(l / 2)},0 q${n(l / 4)},${9} ${n(l / 2)},0`;
  return d + ` C${x1 + 8},${y + 22} ${x1 - 2},${yb} ${x1 - 26},${yb} Q${n((x0 + x1) / 2)},${yb + 10} ${x0 + 26},${yb} C${x0 + 2},${yb} ${x0 - 8},${y + 22} ${x0},${y} Z`; };
// un petit tas de sable (de x0 à x1, le sommet à y, posé à yb), avec ses grains
const sable = (x0, x1, y, yb, c = '#F7E2B4', cf = '#E0C48A') => { const m = (x0 + x1) / 2, l = x1 - x0;
  return forme(`M${x0},${yb} C${n(x0 + l * .12)},${y + 4} ${n(m - l * .2)},${y} ${m},${y} C${n(m + l * .2)},${y} ${n(x1 - l * .12)},${y + 4} ${x1},${yb} Q${m},${yb + 8} ${x0},${yb} Z`, c,
    [[.2, .55], [.32, .8], [.46, .6], [.6, .78], [.72, .5], [.84, .75], [.4, .35], [.58, .3]].map(([a, b]) => ovale(x0 + l * a, y + (yb - y) * b, 3.4, 1.8, cf)).join('')
    + ligne(`M${n(x0 + l * .16)},${n(y + (yb - y) * .4)} Q${n(m - l * .2)},${y + 5} ${n(m - l * .02)},${y + 5}`, 3.5, '#fff', { opacity: .6 })); };
// l'œil d'une bête de profil, fermé de bonheur (un arc)
const oeilJoie = (x, y, r = 10, w = 5.5) => ligne(`M${n(x - r)},${n(y + 2)} Q${x},${n(y - r * 1.3)} ${n(x + r)},${n(y + 2)}`, w);
// un contour tout en bosses (des cheveux frisés, un nuage, une touffe) : nb arcs autour d'une ellipse
const bosses = (cx, cy, rx, ry, nb, gonfle = .62, a0 = 0) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = a0 + i * 2 * Math.PI / nb, x = n(cx + rx * Math.cos(a)), y = n(cy + ry * Math.sin(a));
    if (!i) d = `M${x},${y}`; else { const b = a0 + (i - 1) * 2 * Math.PI / nb, r = n(Math.hypot(rx * Math.cos(a) - rx * Math.cos(b), ry * Math.sin(a) - ry * Math.sin(b)) * gonfle); d += ` A${r},${r} 0 0 1 ${x},${y}`; } }
  return d + ' Z'; };

// Pour les personnages : un bras dessiné à part (une manche de largeur l), une main, une jambe d'un seul trait épais
const dBras = (ex, ey, mx, my, courbe = 0) => `M${ex},${ey} Q${n((ex + mx) / 2 + courbe * (my - ey) * .5)},${n((ey + my) / 2 - courbe * (mx - ex) * .5)} ${mx},${my}`;
const manche = (ex, ey, mx, my, c, courbe = 0, l = 14) => { const d = dBras(ex, ey, mx, my, courbe); return ligne(d, l + 13, T) + ligne(d, l, c); };
const main = (x, y, p, r = 11) => circ(x, y, r, p, 6);
const jambe = (d, c, l = 16) => ligne(d, l + 16, T) + ligne(d, l, c);
// une petite chaussure ronde (un chausson), centrée en (x, y), tournée de a degrés
const chausson = (x, y, c, a = 0, dedans = '') => tourne(forme(dEll(x, y, 17, 10), c, dedans) , a, x, y);
// une aile de fée transparente (on voit le corps et le fond au travers), avec ses nervures
const aileFee = (d, c, nerv, cN, o = .78) => path(d, c, 6, { 'fill-opacity': o }) + ligne(nerv, 3, cN);
// Le petit personnage de kit.js (perso), mais sa tête peut pencher (« penche » : l'angle, autour du cou), une coiffure peut
// passer derrière la tête et pencher avec elle (« derriereTete »), et « devant » se dessine tout à la fin, par-dessus les mains.
function persoP(o = {}) {
  const peau = o.peauC || PEAUX[o.peau ?? 0], cheveu = CHEVEUX[o.couleur || 'brun'] || o.couleur;
  const co = (COIFFURES[o.cheveux || 'court'] || COIFFURES.court)(cheveu);
  const tenue = o.tenue || TENUES.haut('#5C8DF0');
  const manche_ = o.manche === 'peau' ? peau : (o.manche || '#5C8DF0');
  const ch = o.chaussures || '#6B4A3A', jambe_ = o.jambes === 'peau' ? peau : (o.jambes || '#3F4A6B');
  const mg = o.mainG || [128, 286], md = o.mainD || [272, 286], m = o.gants || peau;
  const brasG = bras(164, 236, mg[0], mg[1], manche_, m, mg[3] ?? -.25), brasD = bras(236, 236, md[0], md[1], manche_, m, md[3] ?? .25);
  const hautJ = tenue.robe ? (tenue.court ? 296 : 316) : 296;
  const soulier_ = 'M163,341 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z';
  const jambes = o.sansJambes ? '' : (o.bas !== undefined ? o.bas : [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), hautJ, 24, 346 - hautJ + 6, 8, jambe_)).join(''))
    + (o.bottes ? [-1, 1].map(s => rect(200 + (s < 0 ? -34 : 6), 318, 28, 30, 6, ch)).join('') : '')
    + (o.pieds !== undefined ? o.pieds : (path(soulier_, ch) + miroir(path(soulier_, ch))));
  const pen = d => (o.penche ? tourne(d, o.penche, 200, 216) : d);
  const tete = (o.sansOreilles ? '' : circ(TETE.x - 75, TETE.y + 8, 12, peau) + circ(TETE.x + 75, TETE.y + 8, 12, peau)) + (o.oreilles || '') + ell(TETE.x, TETE.y, TETE.rx, TETE.ry, peau);
  return (o.fond || '') + pen((co.derriere || '') + (o.derriereTete || '')) + (o.derriere || '')
    + (mg[2] ? '' : brasG) + (md[2] ? '' : brasD) + (o.objetDerriere || '')
    + jambes + tenue.corps + (o.surCorps || '')
    + pen(tete + (o.sousVisage || '') + (o.sansVisage ? '' : visage(TETE.x, TETE.y + 8, o.visage || {})) + (o.surVisage || '') + (o.chapeauSeul ? '' : (co.devant || '')) + (o.chapeau || ''))
    + (mg[2] ? brasG : '') + (md[2] ? brasD : '') + (o.objet || '') + (o.devant || '');
}
// une feuille en amande, de la base b à la pointe p, large de l (renvoie le tracé)
function amande(b, p, l) { const dx = p[0] - b[0], dy = p[1] - b[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, vx = uy, vy = -ux;
  const Q = (s, t) => [b[0] + ux * L0 * s + vx * l * t, b[1] + uy * L0 * s + vy * l * t];
  return `M${P(b)} C${P(Q(.22, .66))} ${P(Q(.72, .6))} ${P(p)} C${P(Q(.72, -.6))} ${P(Q(.22, -.66))} ${P(b)} Z`; }
// une feuille dessinée : son contour, sa nervure du milieu (et ses petites nervures)
const feuille = (b, p, l, c, cN, w = 5) => { const d = amande(b, p, l), m = [(b[0] + p[0]) / 2, (b[1] + p[1]) / 2], dx = p[0] - b[0], dy = p[1] - b[1];
  return forme(d, c, ligne(`M${P(b)} L${n(b[0] + dx * .9)},${n(b[1] + dy * .9)}`, 3, cN) + [.35, .6].map(t => { const x = b[0] + dx * t, y = b[1] + dy * t; return ligne(`M${n(x)},${n(y)} l${n(dx * .14 + dy * .16)},${n(dy * .14 - dx * .16)} M${n(x)},${n(y)} l${n(dx * .14 - dy * .16)},${n(dy * .14 + dx * .16)}`, 2.5, cN); }).join(''), w); };
// une petite fleur à cinq pétales ronds
const fleur = (x, y, r, c, coeurC = '#FFD23F', w = 3.5) => [0, 72, 144, 216, 288].map(a => circ(x + r * Math.cos((a - 90) * Math.PI / 180), y + r * Math.sin((a - 90) * Math.PI / 180), r * .72, c, w)).join('') + circ(x, y, r * .55, coeurC, w);
// un nœud de ruban (deux boucles, un nœud, deux pans), centré en (x, y)
const noeud = (x, y, c, k = 1, a = 0) => { const cf = fonce(c, .8);
  return place(path('M-4,4 L-12,30 L-4,24 L2,32 L4,6 Z', c, 5) + path('M4,4 L16,28 L20,20 L28,24 L10,2 Z', c, 5)
    + path('M-4,0 C-20,-18 -40,-14 -38,2 C-36,16 -18,14 -4,4 Z', c, 5) + path('M4,0 C20,-18 40,-14 38,2 C36,16 18,14 4,4 Z', c, 5)
    + ligne('M-12,-2 q-10,-2 -18,2 M12,-2 q10,-2 18,2', 3, cf) + circ(0, 2, 8, c, 5), x, y, k, a); };

// La bête assise de dessins.js, avec quelques libertés de plus (comme au lot 02) : la tête peut pencher (penche), chaque bras
// se dessine à part (brasG, brasD : pour saluer, tenir quelque chose), un objet se glisse entre le ventre et les bras (devant),
// le corps peut changer de forme (corps), les pieds aussi (pieds), et « surTete » se pose sur la tête (et penche avec elle).
const BRAS_B = 'M142,254 C118,268 116,304 132,316 C146,318 153,300 151,276 Z';
const patte = (c, sabot) => forme(BRAS_B, c, sabot ? pave(100, 303, 70, 30, 0, sabot) + ligne('M110,303 h50', 3.5) : '');
const leve = (dessin, angle) => tourne(dessin, angle, 146, 262);
function bete2(o) {
  const c = o.c, c2 = o.c2 || clair(c, .6), ty = o.ty ?? 138, trx = o.trx ?? 98, try_ = o.try ?? 84, ey = ty + (o.dy ?? 4), ec = o.ecart ?? 40;
  const tete = (o.oreilles || '') + forme(dEll(200, ty, trx, try_), c, o.masque || '') + (o.sousVisage || '')
    + (o.sansVisage ? '' : yeux(200, ey, ec, o.r ?? 11, o.yeux) + joues(200, ey + 24, ec + 22, 13, 8, o.joue)) + (o.museau || '') + (o.surTete || '');
  return (o.fond || '') + (o.queue || '')
    + forme(o.corps || CORPS_BETE, c, (o.sansVentre ? '' : ovale(200, 306, 42, 48, c2)) + (o.surCorps || ''))
    + (o.pieds ?? deux(() => ell(158, 358, 30, 17, o.pied || c)))
    + (o.devant || '')
    + (o.brasG ?? patte(o.bras || c)) + (o.brasD ?? miroir(patte(o.bras || c)))
    + (o.cou || '')
    + (o.penche ? tourne(tete, o.penche, 200, ty + try_ - 6) : tete)
    + (o.objet || '');
}
// des bandes de couleur qui suivent une mèche (une crinière arc-en-ciel) : la même courbe d, décalée de (dx, dy) à chaque bande
const bandes = (d, cs, l, dx, dy) => cs.map((c, i) => g(ligne(d, l, c), `translate(${n((i - (cs.length - 1) / 2) * dx)} ${n((i - (cs.length - 1) / 2) * dy)})`)).join('');
const ARC = ['#F2557A', '#FF9A3D', '#FFD23F', '#5CCB7A', '#4FA8E8', '#9B6BD9'];

// ───────────────────────── LA BALEINE ─────────────────────────
// Une grande baleine bleue de profil, la tête à gauche : un long corps bleu tacheté de clair, le ventre clair rayé de ses
// sillons, la queue relevée bien haut, un jet d'eau en éventail ; elle chante la bouche ouverte, deux notes s'envolent.
ami('baleine', () => { const c = '#4D8FE6', f = '#2F6CC0', cl = '#86B6F2', ve = '#E6F1FD', veF = '#A9C8EE', eau = '#7FD0F5', eauC = '#D4F1FF';
  const CORPS = 'M22,236 C22,184 70,148 140,144 C214,140 270,158 296,184 C310,162 318,138 322,112 L360,106 C356,152 348,200 334,240 C314,290 262,318 190,322 C110,326 50,306 30,276 C24,264 22,250 22,236 Z';
  // la nageoire de la queue, en V : deux grands lobes arrondis (le point (0,0) est le bout du tronc)
  const QUEUE = 'M0,10 C-14,0 -34,-6 -56,-10 C-78,-14 -88,-32 -82,-54 C-62,-42 -40,-40 -22,-34 C-10,-30 -4,-22 0,-12 C4,-22 10,-30 22,-34 C40,-40 62,-42 82,-54 C88,-32 78,-14 56,-10 C34,-6 14,0 0,10 Z';
  const queue = place(forme(QUEUE, c, ligne('M-8,-6 C-26,-18 -50,-24 -76,-40 M8,-6 C26,-18 50,-24 76,-40', 3.5, f) + tache('M-90,-16 C-50,-4 -20,0 0,8 C20,0 50,-4 90,-16 V20 H-90 Z', f, { opacity: .28 })), 332, 106, .86, 4);
  const aileron = path('M244,156 C254,140 266,128 282,124 C280,138 280,152 290,168 Z', c);
  const nageoire = forme('M156,290 C172,318 206,344 244,352 C256,354 260,342 250,334 C226,318 204,300 188,282 Z', c, ligne('M176,300 C196,318 218,332 240,340', 3.5, f) + tache('M150,330 L260,330 L260,360 L150,360 Z', f, { opacity: .25 }));
  // le jet en éventail, sorti de l'évent sur le haut de la tête
  const jet = path('M142,148 C128,122 104,98 86,82 C74,70 82,54 96,60 C98,44 116,40 122,54 C128,38 150,36 156,52 C164,38 184,42 182,58 C196,54 206,68 196,82 C180,98 164,122 156,148 Z', eauC, 5)
    + ligne('M146,142 C134,114 116,92 100,74 M149,140 C144,110 136,84 128,62 M152,140 C158,110 162,86 168,66', 3.5, eau)
    + goutte(74, 100, 6, -34) + goutte(208, 98, 6, 34) + goutte(92, 34, 4.5, -20) + goutte(190, 30, 4.5, 24) + goutte(140, 22, 4, 0);
  const ventre = tache('M0,250 C50,272 120,288 200,290 C256,290 304,272 350,236 V400 H0 Z', ve)
    + ligne([0, 1, 2, 3].map(i => `M${34 + i * 6},${276 + i * 10} C${80 + i * 4},${296 + i * 9} ${150},${306 + i * 8} ${236 - i * 10},${302 + i * 7}`).join(' '), 3.5, veF);
  const taches = [[176, 168, 9, 6], [214, 176, 7, 5], [246, 196, 8, 5.5], [196, 204, 6, 4], [118, 172, 6, 4], [268, 230, 6, 4], [228, 220, 5, 3.5]].map(([x, y, rx, ry]) => ovale(x, y, rx, ry, cl)).join('');
  const corps = forme(CORPS, c, taches + ventre + lustre('M52,190 C72,168 104,156 140,154', 10, .4) + lustre('M318,126 C322,150 322,176 316,200', 7, .3));
  const bec = path('M28,238 C56,252 100,258 136,250 C118,272 90,284 64,280 C44,276 30,260 28,238 Z', '#8F2437', 5) + decoupe('M28,238 C56,252 100,258 136,250 C118,272 90,284 64,280 C44,276 30,260 28,238 Z', ovale(84, 284, 30, 14, '#F77E93'))
    + ligne('M136,250 q8,-2 12,-10', 5);
  return aileron + jet + queue + corps + nageoire + bec
    + oeil(156, 220, 11) + ligne('M142,198 q12,-8 26,-2', 4.5) + joue(170, 246)
    + note(28, 170, '#7E57C2', .9) + note(52, 116, '#E0483E', .8, true)
    + bulle(374, 236, 8) + bulle(384, 206, 5); });


// ───────────────────────── LE CRABE ─────────────────────────
// Un crabe rouge-orangé vu de face, qui file de côté sur un petit tas de sable : une carapace large et festonnée, deux yeux
// ronds au bout de leurs tiges, huit pattes pointues qui trottent, une pince levée grande ouverte (clac !) et l'autre qui
// pince l'air ; des traits de vitesse et de petites traces de pas derrière lui.
ami('crabe', () => { const c = '#F25C3B', f = '#C23B25', cl = '#FF9A78', sp = '#FFD0B8';
  // une patte : la cuisse (un bâton), puis le bout effilé et pointu, de la base au genou puis à la pointe
  const patte = (b, k, p) => baton(`M${P(b)} L${P(k)}`, 14, c) + forme(effile([[k, [k[0] + (p[0] - k[0]) * .33, k[1] + (p[1] - k[1]) * .33], [k[0] + (p[0] - k[0]) * .66, k[1] + (p[1] - k[1]) * .66], p]], t => 20 - 15 * t, true), c, ligne(`M${P(k)} L${P(p)}`, 3.5, f, { opacity: .5 })) + rond(k[0], k[1], 4, f, { opacity: .6 });
  const pattes = patte([104, 230], [56, 200], [26, 246]) + patte([106, 252], [52, 246], [34, 298]) + patte([116, 272], [68, 292], [62, 340]) + patte([132, 288], [104, 318], [116, 352])
    + patte([296, 230], [346, 202], [378, 236]) + patte([294, 252], [354, 248], [378, 296]) + patte([284, 272], [338, 292], [350, 344]) + patte([268, 288], [300, 320], [296, 356]);
  // une pince ronde (le point (0,0) est le poignet) : une boule fendue en V vers le haut ; « ouv » : l'ouverture, en degrés
  const pince = ouv => { const r = 42, cy = -50, a1 = (-90 - ouv / 2) * Math.PI / 180, a2 = (-90 + ouv / 2) * Math.PI / 180, q = [3, cy + 4];
    const p1 = [r * Math.cos(a1), cy + r * Math.sin(a1)], p2 = [r * Math.cos(a2), cy + r * Math.sin(a2)];
    const d = `M${P(q)} L${P(p2)} A${r},${r} 0 1 1 ${P(p1)} Z`;
    const dents = [.35, .62].map(t => [[q[0] + (p1[0] - q[0]) * t, q[1] + (p1[1] - q[1]) * t, 1], [q[0] + (p2[0] - q[0]) * t, q[1] + (p2[1] - q[1]) * t, -1]].map(([x, y, s]) => circ(x + s * 3, y, 3.6, '#fff', 2.5)).join('')).join('');
    return forme(d, c, tache('M-60,-30 C-30,-6 30,-6 60,-30 V20 H-60 Z', f, { opacity: .3 })
        + [[-22, -54, 5.5], [-10, -30, 4], [24, -44, 4.5], [14, -22, 3.5], [-30, -36, 3]].map(([x, y, r2]) => rond(x, y, r2, sp)).join('')
        + lustre(`M-34,-38 C-36,-58 -28,-74 ${n(p1[0] + 4)},${n(p1[1] + 10)}`, 8, .45)
        + ligne(`M${P(q)} Q24,${cy + 6} 38,${cy + 22}`, 4, f)) + dents; };
  const brasG = baton('M100,218 C66,214 44,192 54,150', 18, c) + place(tourne(pince(38), -22, 0, 0), 54, 156, .95);
  const brasD = baton('M300,218 C338,210 360,180 350,132', 18, c) + place(miroir(tourne(pince(74), -14, 0, 0), 0), 350, 138, 1);
  const CARA = 'M86,240 C80,222 82,206 90,196 Q86,184 98,180 Q98,166 112,166 Q116,152 132,156 C152,146 176,142 200,142 C224,142 248,146 268,156 Q284,152 288,166 Q302,166 302,180 Q314,184 310,196 C318,206 320,222 314,240 C306,282 262,302 200,302 C138,302 94,282 86,240 Z';
  const cara = forme(CARA, c, tache('M60,262 C120,300 280,300 340,262 V320 H60 Z', f, { opacity: .35 }) + ovale(200, 196, 70, 28, cl, { opacity: .55 })
    + [[124, 196, 7], [276, 198, 7], [110, 226, 5], [290, 226, 5], [150, 176, 5], [250, 176, 5], [200, 166, 4.5], [138, 270, 4], [262, 270, 4]].map(([x, y, r]) => rond(x, y, r, sp)).join('')
    + lustre('M118,182 C140,164 170,156 196,154', 10, .45) + ligne('M150,280 q50,14 100,0', 3.5, f));
  const tige = (x0, x1, y1) => baton(`M${x0},158 C${x0},132 ${x1},${y1 + 30} ${x1},${y1}`, 12, c);
  const oeilT = (x, y, dx) => circ(x, y, 20, '#fff', 6) + oeil(x + dx, y + 3, 10.5);
  const crabe = pattes + brasG + tige(182, 166, 96) + tige(218, 236, 92) + cara + oeilT(164, 88, 3) + oeilT(238, 84, 4)
    + joues(200, 250, 54, 13, 8) + bouche(200, 236, 'grand', 1.15) + brasD;
  return sable(18, 382, 346, 380) + [[30, 368], [52, 372], [74, 366]].map(([x, y]) => ovale(x, y, 4, 2.2, '#D9B97A') + ovale(x + 6, y - 4, 3, 1.8, '#D9B97A')).join('')
    + tourne(crabe, 5, 200, 300)
    + ligne('M8,196 h26 M2,226 h30 M10,256 h22', 6) + ligne('M318,30 l-6,-14 M340,24 l2,-16 M296,44 l-12,-8', 5); });

// ───────────────────────── L'ÉTOILE DE MER ─────────────────────────
// Une étoile de mer orange à cinq bras bien ronds, couverte de petites perles claires en relief : elle se tient debout sur
// deux bras, lève le bras droit pour dire bonjour ; un visage souriant au milieu. Un petit tas de sable et un coquillage rose.
ami('etoile-de-mer', () => { const c = '#FF8A3D', f = '#D9601E', cl = '#FFC98E', clF = '#F2A25E';
  const larg = t => 98 - 54 * t;
  const BRAS = [
    [[[200, 226], [200, 180], [204, 136], [210, 92]]],            // en haut
    [[[200, 226], [160, 224], [118, 218], [74, 206]]],            // à gauche
    [[[200, 226], [242, 214], [284, 176], [304, 120]]],           // à droite, levé pour saluer
    [[[200, 226], [184, 266], [154, 312], [128, 346]]],           // la jambe gauche
    [[[200, 226], [216, 266], [244, 312], [272, 348]]]];          // la jambe droite
  const ds = BRAS.map(s => effile(s, larg)).concat([dEll(200, 228, 62, 58)]);
  const perles = BRAS.map(s => [.42, .6, .78].map(t => { const q = surLaCourbe(s, larg, t); return circ(q.x, q.y, 7 - 2.5 * t, cl, 3, { stroke: clF }); }).join('')
    + [.5, .7].map(t => [-.55, .55].map(d => { const { pts, N } = leLong(s, larg), i = Math.round(t * N), a = pts[i - 1], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = larg(t) / 2 * d;
      return rond(pts[i][0] - (b[1] - a[1]) / l * h, pts[i][1] + (b[0] - a[0]) / l * h, 4, cl); }).join('')).join('')).join('');
  const ombre = BRAS.map(s => tache(bandeL(s, larg, -.95, -.55, .25, 1), f, { opacity: .25 })).join('');
  const etoileM = unir(ds, c, ombre + perles + lustre('M176,190 C186,170 196,150 200,126', 9, .4) + lustre('M122,206 C108,204 96,204 86,206', 7, .4));
  return sable(60, 340, 350, 384)
    + place(path('M0,4 L-20,-12 C-26,-30 -14,-46 0,-46 C14,-46 26,-30 20,-12 Z', '#F7A8C8', 5) + ligne('M0,0 L-15,-28 M0,0 L-7,-40 M0,0 V-44 M0,0 L7,-40 M0,0 L15,-28', 3, '#E07AA4') + rect(-9, 0, 18, 9, 3, '#F7A8C8', 4), 322, 376, .9, 18)
    + etoileM + yeux(200, 214, 30, 12) + joues(200, 238, 50, 12, 8) + bouche(200, 236, 'sourire', 1.3) + ligne('M158,190 q10,-8 20,-2 M222,188 q10,-6 20,2', 4.5)
    + ligne('M326,110 q14,6 18,22 M320,86 q20,2 32,18', 5) + eclat(86, 150, 8) + eclat(120, 112, 5.5); });

// ───────────────────────── LA MÉDUSE ─────────────────────────
// Une méduse rose-violet qui se laisse porter : un dôme en parapluie au bord festonné, avec ses reflets et sa bordure claire
// à petits points, un visage tout doux aux yeux fermés ; dessous, de longs tentacules ondulants et trois rubans frisés.
ami('meduse', () => { const c = '#E886D2', f = '#BF56AA', cl = '#F8C4EC', te = '#C792EC', teF = '#9A64C8', ru = '#F6B0DE', ruF = '#D77AB8';
  const xs = [322, 282, 241, 200, 159, 118, 78];
  const DOME = 'M78,184 C70,94 130,36 200,36 C270,36 330,94 322,184' + xs.slice(1).map((x, i) => ` Q${n((xs[i] + x) / 2)},212 ${x},184`).join('') + ' Z';
  const tentacule = (d, w = 6) => baton(d, w, te, 4.5);
  // un ruban frisé : sa largeur ondule tout du long (les volants), un trait clair au milieu
  const ruban = (segs, l0) => { const lg = t => (l0 - (l0 - 12) * t) * (1 + .22 * Math.sin(t * Math.PI * 11)); return forme(effile(segs, lg, true), ru, meche(segs, lg, -.5, .04, .96, 3, ruF) + meche(segs, lg, .4, .04, .96, 3.5, '#fff', { opacity: .7 }), 6); };
  const dessous = tentacule('M108,196 C92,240 120,270 100,310 C86,338 104,360 120,352 C130,346 124,334 116,338')
    + tentacule('M292,196 C310,236 282,268 302,306 C316,334 300,358 284,350 C274,344 280,332 288,336')
    + tentacule('M140,200 C132,250 158,290 140,336 C132,358 146,374 158,366', 5) + tentacule('M262,200 C272,250 244,292 262,338 C270,360 256,376 244,368', 5)
    + ruban([[[170, 196], [144, 250], [186, 288], [160, 338]]], 38) + ruban([[[230, 196], [258, 248], [214, 292], [240, 340]]], 38) + ruban([[[200, 200], [198, 262], [216, 312], [198, 380]]], 40)
    + ell(200, 190, 112, 16, fonce(c, .86), 6);
  const dome = forme(DOME, c, tache('M60,150 C120,176 280,176 340,150 V230 H60 Z', cl)
    + xs.map(x => rond(x, 176, 4, '#fff', { opacity: .8 })).join('') + xs.slice(1).map((x, i) => rond((xs[i] + x) / 2, 192, 3.5, f)).join('')
    + ligne('M66,152 C120,178 280,178 334,152', 4, f) + lustre('M104,118 C114,82 146,56 180,50', 12, .5) + lustre('M98,140 C98,134 99,130 100,126', 10, .5)
    + [[262, 70, 8], [286, 96, 6], [236, 58, 5], [300, 128, 5]].map(([x, y, r]) => rond(x, y, r, cl)).join(''));
  return tourne(dessous + dome + yeux(200, 124, 32, 10, 'joie') + joues(200, 140, 52, 13, 8) + bouche(200, 142, 'petit', 1.2), -6, 200, 200)
    + bulle(352, 74, 12) + bulle(372, 36, 7) + bulle(44, 228, 6); });


// ───────────────────────── LA MOUETTE ─────────────────────────
// Elle se pose sur un vieux poteau planté dans la mer, les ailes encore grandes ouvertes en V : blanche, le dos et le dessus des
// ailes gris clair, le bout des ailes noir à petits points blancs ; un long bec jaune crochu avec son point rouge, grand ouvert
// sur un cri de joie ; ses pattes palmées jaunes agrippent le poteau. Une vaguelette au pied du poteau.
ami('mouette', () => { const b = '#FDFBF7', bF = '#DCE3EC', gr = '#B3BFCE', grF = '#8796AA', grS = '#9AA8BA', noir = '#2E2A33', bec = '#FFD23F', becF = '#E0A91C', rouge = '#E5383B',
    pat = '#FFC23B', patF = '#E0961C', bois = '#B5793E', boisF = '#8A5A2E', boisC = '#D9A066', eau = '#7FD0F5', eauF = '#4FA8DE', eauC = '#D4F1FF';
  // l'aile de devant (vers la droite) : le bord d'attaque monte jusqu'au poignet puis à la pointe, le bord de fuite redescend en plumes
  const AILE = 'M196,212 C212,166 238,128 268,102 C294,80 328,56 370,38 Q382,56 372,70 Q380,90 362,98 Q366,118 346,122 Q348,144 326,148 Q326,170 304,174 Q302,196 280,200 Q272,218 250,222 Z';
  const aileDevant = forme(AILE, gr, tache('M314,52 L420,0 L420,150 L362,104 Z', noir) + [[360, 50, 4.5], [366, 74, 4], [352, 92, 3.5]].map(([x, y, r]) => rond(x, y, r, b)).join('')
    + ligne('M252,214 Q274,182 296,154 Q316,128 336,108', 7, '#fff', { opacity: .5 }) + ligne('M276,172 L306,140 M296,150 L326,118 M230,200 C246,172 262,150 280,132', 3.5, grF)
    + tache('M190,150 C214,128 240,108 268,92 L276,104 C250,122 226,146 206,170 Z', '#fff', { opacity: .35 }));
  // l'aile de derrière (vers la gauche), un peu plus sombre, à moitié cachée par la tête
  const AILE2 = 'M212,200 C192,156 162,122 132,98 C106,78 72,60 30,48 Q20,66 32,78 Q26,98 46,104 Q46,124 68,128 Q70,150 92,152 Q98,174 120,176 Q128,198 150,204 Q164,214 182,216 Z';
  const aileDerriere = forme(AILE2, grS, tache('M84,46 L-20,0 L-20,150 L44,112 Z', noir) + [[40, 60, 4], [40, 84, 3.5]].map(([x, y, r]) => rond(x, y, r, b)).join('')
    + ligne('M130,140 L104,110 M112,118 L84,92 M160,172 C150,150 136,130 120,114', 3.5, grF));
  const queue = path('M292,236 L352,226 Q360,238 348,244 Q358,254 344,260 L296,268 Z', b, 6) + ligne('M308,248 l34,-6 M306,258 l30,-4', 3, bF) + tache('M334,224 L354,222 Q360,236 350,244 L340,246 Z', noir, { opacity: 0 });
  const CORPS = 'M120,232 C120,196 158,180 200,182 C246,184 290,204 314,236 C292,262 268,280 236,288 C206,296 176,294 156,284 C134,272 120,256 120,232 Z';
  const TETE = dEll(132, 178, 50, 48);
  const corps = unir([CORPS, TETE], b, tache('M180,190 C220,186 270,206 300,230 C274,224 236,214 196,214 Z', gr) + tache('M130,270 C170,300 240,300 300,250 V320 H130 Z', bF)
      + ligne('M168,252 q8,7 16,0 M196,266 q8,7 16,0 M226,252 q8,7 16,0 M150,236 q8,7 16,0', 3, bF) + lustre('M98,150 C108,136 122,130 138,130', 9, .8));
  const pied = (x, y) => path(`M${x},${y - 4} L${x - 20},${y + 8} Q${x - 16},${y + 16} ${x - 8},${y + 12} Q${x - 4},${y + 20} ${x + 2},${y + 13} Q${x + 8},${y + 18} ${x + 10},${y + 8} Z`, pat, 5) + ligne(`M${x},${y} L${x - 12},${y + 10} M${x},${y} L${x - 2},${y + 10}`, 2.5, patF);
  const pattes = baton('M184,284 L182,302', 7, pat, 4) + baton('M226,282 L228,302', 7, pat, 4);
  const poteau = forme('M168,304 L232,304 L230,380 Q200,388 170,380 Z', bois, ligne('M184,318 V376 M214,322 V370 M198,330 V350', 4, boisF) + pave(160, 334, 80, 14, 0, '#E8D2A0') + ligne('M168,334 h64 M168,348 h64', 3.5) + ligne('M178,334 l8,14 M194,334 l8,14 M210,334 l8,14', 3, '#C9A86A'))
    + ell(200, 304, 32, 9, boisC, 6) + ligne('M184,304 q16,-5 32,0', 3, boisF);
  // la tête, tournée vers la gauche : le bec crochu grand ouvert, le point rouge sous le bout
  const BEC_H = 'M92,168 C74,164 52,166 38,172 C28,176 28,188 34,194 C38,186 44,182 52,182 C66,182 80,184 94,186 Z';
  const BEC_B = 'M94,196 C80,200 64,206 52,214 C46,220 52,226 60,224 C72,220 84,214 96,206 Z';
  const tete = path('M94,186 C80,190 64,196 54,204 L58,214 C70,208 84,202 96,198 Z', '#8F2437', 4) + ovale(76, 202, 9, 4, '#F77E93')
    + forme(BEC_B, bec, ovale(58, 216, 7, 5.5, rouge)) + forme(BEC_H, bec, tache('M20,186 C50,180 80,182 100,186 V196 H20 Z', becF, { opacity: .55 }) + lustre('M48,172 C62,168 76,168 88,170', 5, .7))
    + oeil(126, 164, 12) + ligne('M110,142 q14,-8 30,-2', 4.5) + joue(140, 196);
  return path(vagues(102, 298, 368, 394, 3), eau, 6) + decoupe(vagues(102, 298, 368, 394, 3), tache('M80,386 Q200,378 320,386 V400 H80 Z', eauF, { opacity: .5 }) + ligne('M120,382 q14,-7 28,0 M250,382 q14,-7 28,0', 4, eauC))
    + poteau + aileDerriere + queue + pattes + corps + pied(184, 304) + pied(230, 304) + tete + aileDevant
    + eclat(380, 120, 7) + eclat(16, 120, 6) + goutte(94, 352, 5, -20) + goutte(306, 352, 5, 20); });


// ───────────────────────── LA FÉE BLEUE ─────────────────────────
// Une fée qui file dans le ciel, penchée en avant, les jambes repliées derrière elle : robe bleu ciel semée de petites étoiles,
// manches bouffantes, ceinture dorée ; quatre ailes rondes bleutées et transparentes ; une haute queue de cheval brune qui
// flotte au vent, nouée d'un gros ruban rose. De sa main tendue, elle sème une traînée d'étoiles dorées qu'elle puise dans sa
// petite bourse ; elle fait un clin d'œil.
ami('fee-bleue', () => { const p = PEAUX[0], ciel = '#8ED3F7', cf = '#4FA8DE', cc = '#D4F0FF', or = '#FFD23F', orF = '#E0A91C', brun = CHEVEUX.brun, bnc = '#8A5A3A', rose = '#F27CA8',
    aile = '#C4E9FB', aileN = '#7FC4EA', marine = '#3F7FD9';
  const ailes = aileFee('M196,236 C168,186 118,118 72,110 C38,104 32,146 54,172 C88,208 148,228 196,236 Z', aile, 'M190,232 C150,196 110,158 70,134 M160,214 C130,196 96,180 70,170', aileN)
    + aileFee('M196,248 C164,252 116,272 100,298 C88,320 114,336 138,320 C166,302 186,274 196,248 Z', aile, 'M192,252 C160,272 132,294 116,316', aileN)
    + aileFee('M204,236 C232,186 282,118 328,110 C362,104 368,146 346,172 C312,208 252,228 204,236 Z', aile, 'M210,232 C250,196 290,158 330,134 M240,214 C270,196 304,180 330,170', aileN)
    + aileFee('M204,248 C236,252 284,272 300,298 C312,320 286,336 262,320 C234,302 214,274 204,248 Z', aile, 'M208,252 C240,272 268,294 284,316', aileN)
    + [[84, 132], [110, 150], [316, 132], [292, 150], [120, 306], [282, 306]].map(([x, y]) => rond(x, y, 3.5, '#fff')).join('');
  const QUEUE = 'M236,86 C266,50 330,38 356,74 C376,102 362,150 330,164 C344,134 338,106 310,100 C284,96 264,106 250,116 Z';
  const queue = forme(QUEUE, brun, ligne('M256,90 C290,66 330,64 346,92 M268,104 C296,86 324,90 336,112', 4, bnc) + lustre('M272,70 C296,58 320,58 336,66', 6, .35));
  const JUPE = 'M164,262 Q200,272 236,262 L274,310 Q264,326 248,316 Q238,332 222,320 Q212,334 200,322 Q188,334 178,320 Q162,332 152,316 Q136,326 126,310 Z';
  const jupe = forme(JUPE, ciel, tache('M236,262 L274,310 L250,322 L232,270 Z', cf, { opacity: .35 }) + ligne('M184,280 L172,318 M216,280 L228,318 M200,284 V320', 3, cf)
    + [[150, 300, 6], [176, 292, 5], [204, 304, 6.5], [232, 290, 5], [254, 304, 5.5], [190, 312, 4]].map(([x, y, r]) => etoile(x, y, r, or, 2.2)).join(''));
  const haut = forme('M164,226 Q200,212 236,226 L240,268 Q200,278 160,268 Z', ciel, etoile(186, 244, 5, or, 2.2) + etoile(216, 252, 4.5, or, 2.2) + ligne('M182,222 Q200,236 218,222', 4, cf));
  const ceinture = ligne('M160,266 Q200,277 240,266', 14, T) + ligne('M160,266 Q200,277 240,266', 7, or);
  const bouffe = x => forme(bosses(x, 234, 19, 15, 6, .7), cc, ligne(`M${x - 8},232 q8,6 16,0`, 3, cf));
  const bourse = forme('M256,272 C244,272 240,300 252,310 C262,318 282,318 290,306 C298,292 290,272 278,270 Z', or, ligne('M258,290 q14,6 28,-2', 3, orF) + etoile(270, 298, 5, '#fff', 0) + lustre('M252,288 q2,-10 8,-14', 5, .6))
    + ligne('M256,272 Q266,264 278,270', 5) + etoile(262, 266, 6, '#FFE36B', 2.5) + etoile(276, 262, 5, '#FFE36B', 2.5);
  const fee = persoP({ peau: 0, cheveux: 'meche', couleur: brun, manche: 'peau', penche: 6,
    fond: ailes, derriereTete: queue, chapeau: noeud(252, 84, rose, 1, 32),
    tenue: { robe: true, corps: jupe + haut + ceinture + bouffe(166) + bouffe(234) },
    bas: jambe('M184,316 L180,342 L204,358', p, 15) + jambe('M216,316 L238,336 L264,340', p, 15),
    pieds: chausson(214, 362, marine, 20, rond(210, 356, 4, rose)) + chausson(274, 344, marine, 10, rond(270, 338, 4, rose)),
    mainG: [102, 236, false, -.15], mainD: [266, 278, true, .3],
    visage: { yeux: 'clin', bouche: 'sourire', sb: 1.1 },
    objet: bourse + main(266, 278, p) });
  const traine = ligne('M92,246 C62,270 90,300 62,326 C42,346 66,366 50,388', 16, '#FFF1A8', { opacity: .7 })
    + [[78, 258, 15], [74, 296, 12.5], [62, 328, 11], [60, 360, 9], [48, 386, 7]].map(([x, y, r], i) => tourne(etoile(x, y, r, i % 2 ? '#FFE36B' : or, 3.5), i * 14 - 10, x, y)).join('')
    + [[100, 282], [44, 288], [94, 344], [34, 340], [80, 384]].map(([x, y]) => circ(x, y, 3.6, '#FFE36B', 2.5)).join('') + eclat(56, 230, 8, '#fff', 3) + eclat(104, 316, 6, '#fff', 3) + eclat(30, 366, 5, '#fff', 3);
  return tourne(fee, -10, 200, 250) + traine + eclat(344, 60, 8) + eclat(372, 92, 5); });


// ───────────────────────── LA FÉE DE LA FORÊT ─────────────────────────
// Une fée des bois, debout, qui se penche pour arroser une petite pousse avec un arrosoir minuscule : une robe faite de
// grandes feuilles vertes superposées, une ceinture de liane, une couronne de fleurs dans ses boucles châtaines, des ailes
// en forme de feuilles transparentes ; l'autre main sur la hanche, le sourire tendre.
ami('fee-verte', () => { const p = PEAUX[2], v1 = '#3E9A4E', v1F = '#2B7438', v2 = '#6CC85A', v2F = '#3E9A3E', v3 = '#A8E07A', chat = '#9A5B2E', chf = '#6E3E1E',
    aile = '#B4EC94', aileN = '#4FAE42', terre = '#9A6B44', terreF = '#74502E', arr = '#F2836B', arrF = '#C95E48', arrC = '#FFC0B0', eau = '#7FD0F5';
  const ailes = aileFee(amande([194, 236], [62, 96], 64), aile, 'M194,236 L74,108 M150,190 l-34,-4 M150,190 l2,-34 M118,154 l-26,-2 M118,154 l0,-26', aileN)
    + aileFee(amande([196, 250], [94, 330], 40), aile, 'M196,250 L102,322 M150,284 l-22,4 M150,284 l2,22', aileN)
    + aileFee(amande([206, 236], [338, 96], 64), aile, 'M206,236 L326,108 M250,190 l34,-4 M250,190 l-2,-34 M282,154 l26,-2 M282,154 l0,-26', aileN)
    + aileFee(amande([204, 250], [306, 330], 40), aile, 'M204,250 L298,322 M250,284 l22,4 M250,284 l-2,22', aileN);
  // la robe : une rangée de grandes feuilles sombres derrière, une rangée de feuilles claires devant, le corsage en feuille
  const jupe = [128, 156, 184, 212, 240, 268].map((x, i) => feuille([x * .7 + 60, 268], [x + (x - 200) * .25, 342], 34, v1, v1F)).join('')
    + [140, 170, 200, 230, 260].map(x => feuille([x * .6 + 80, 266], [x + (x - 200) * .2, 322], 32, v2, v2F)).join('');
  const corsage = forme('M164,226 Q200,212 236,226 L242,270 Q200,282 158,270 Z', v2, ligne('M200,224 V272 M200,240 l-18,-10 M200,256 l-24,-10 M200,240 l18,-10 M200,256 l24,-10', 3, v2F) + lustre('M172,236 q-2,14 -2,26', 6, .4));
  const liane = ligne('M156,270 Q200,284 244,270', 13, T) + ligne('M156,270 Q200,284 244,270', 6, '#8A5A2E') + feuille([214, 276], [236, 292], 12, v3, v2F, 4) + feuille([190, 277], [170, 293], 12, v3, v2F, 4);
  const manchette = x => feuille([x, 222], [x + (x < 200 ? -26 : 26), 252], 26, v2, v2F, 5);
  const couronne = [[132, 112, '#F7A8C8'], [150, 92, '#FDFBF7'], [174, 78, '#FFD23F'], [200, 74, '#F27CA8'], [226, 78, '#FDFBF7'], [250, 92, '#B79AE8'], [268, 112, '#F7A8C8']]
    .map(([x, y, c], i) => (i % 2 ? '' : feuille([x, y + 4], [x + (x < 200 ? -18 : 18), y + 16], 10, v2, v2F, 4)) + fleur(x, y, 9.5, c, c === '#FFD23F' ? '#F08A2E' : '#FFD23F', 3)).join('');
  const arrosoir = g(forme('M-26,-20 L22,-20 L26,22 Q0,30 -26,22 Z', arr, pave(-30, -6, 60, 10, 0, arrC) + ligne('M-30,-6 h60 M-30,4 h60', 3, arrF) + lustre('M-18,-14 v22', 5, .5))
      + baton('M22,0 L58,-18', 7, arr, 4) + path('M54,-26 L70,-14 L62,-8 L52,-18 Z', arr, 4.5) + path('M-14,-20 C-14,-46 18,-46 18,-20', 'none', 12) + ligne('M-14,-20 C-14,-46 18,-46 18,-20', 5, arrF), 'translate(290 236) rotate(26)');
  const gouttes = goutte(346, 258, 4.5, 0, eau) + goutte(354, 282, 4.5, 0, eau) + goutte(340, 298, 4, 0, eau);
  const pousse = forme('M290,388 C300,362 330,352 352,352 C374,352 398,364 404,388 Q350,396 290,388 Z', terre, [[316, 376], [340, 368], [368, 372], [386, 382], [354, 382]].map(([x, y]) => ovale(x, y, 4, 2.4, terreF)).join(''))
    + baton('M348,356 C348,342 346,330 350,318', 5, v2, 4) + feuille([350, 330], [322, 314], 18, v2, v2F, 5) + feuille([350, 322], [378, 304], 20, v2, v2F, 5);
  return pousse + persoP({ peau: 2, cheveux: 'boucles', couleur: chat, manche: 'peau', penche: 8, chaussures: '#8A5A3A',
    fond: ailes, tenue: { robe: true, corps: jupe + corsage + liane + manchette(170) + manchette(230) },
    mainG: [124, 250, false, -.2], mainD: [278, 236, false, .1],
    visage: { yeux: 'cils', bouche: 'sourire' }, chapeau: couronne,
    objet: arrosoir + main(278, 236, p) + baton('M124,246 C120,226 112,212 104,198', 4, v2, 3.5) + feuille([116, 222], [96, 216], 9, v2, v2F, 4)
      + [0, 45, 90, 135, 180, 225, 270, 315].map(a => tourne(ell(104, 180, 5.5, 12, '#FDFBF7', 3.5), a, 104, 194)).join('') + circ(104, 194, 7, '#FFD23F', 3.5) + main(124, 250, p) })
    + gouttes + eclat(56, 214, 7) + eclat(372, 140, 7) + eclat(92, 60, 5); });


// ───────────────────────── LA PETITE FÉE ─────────────────────────
// Une toute petite fée sur la pointe d'un pied, l'autre jambe envolée derrière : de grandes ailes de papillon roses à
// bordure framboise et à points blancs, une robe rose à trois volants festonnés, des manches bouffantes, un chignon noir
// entouré de perles roses. Elle lève bien haut sa baguette étoilée, d'où jaillit une gerbe d'étincelles ; elle s'émerveille.
ami('fee-foret', () => { const p = PEAUX[4], rose = '#F27CA8', rf = '#C94F86', rc = '#FBC4DC', rcc = '#FDE3EE', fr = '#D9407E', noir = '#33272B', nc = '#5A4A50', or = '#FFD23F', orF = '#E0A91C';
  // les ailes de papillon : la grande aile du haut et la petite aile ronde du bas
  const AILE_H = 'M194,228 C168,196 130,140 98,106 C78,84 46,82 38,106 C30,132 42,172 70,198 C100,224 150,234 194,232 Z';
  const AILE_B = 'M196,246 C162,244 110,250 84,276 C62,298 68,338 100,342 C134,346 168,314 184,290 C192,276 196,260 196,246 Z';
  const aile = () => forme(AILE_H, rose, ligne(AILE_H, 16, fr) + tache('M188,226 C164,200 132,160 108,132 C92,118 74,130 84,154 C100,190 150,218 188,226 Z', rc)
        + [[52, 112, 5], [44, 140, 4.5], [52, 168, 4], [72, 98, 4], [94, 96, 3.5]].map(([x, y, r]) => rond(x, y, r, '#fff')).join('') + circ(84, 140, 12, or, 4) + rond(84, 140, 5.5, rf))
      + forme(AILE_B, rc, ligne(AILE_B, 14, fr) + [[84, 320, 4.5], [100, 332, 4], [80, 296, 3.5]].map(([x, y, r]) => rond(x, y, r, '#fff')).join('') + circ(108, 304, 10, rose, 3.5) + rond(108, 304, 4, '#fff'));
  const ailes = tourne(aile(), 6, 196, 236) + tourne(miroir(aile()), -6, 204, 236);
  const volant = (y0, y1, l0, l1, nb, c, cf) => { const pas = 2 * l1 / nb; let d = `M${200 - l0},${y0} L${200 + l0},${y0} L${200 + l1},${y1}`;
    for (let i = 0; i < nb; i++) d += ` Q${n(200 + l1 - pas * (i + .5))},${y1 + 14} ${n(200 + l1 - pas * (i + 1))},${y1}`;
    return forme(d + ' Z', c, [-.6, -.2, .2, .6].map(k => ligne(`M${n(200 + k * l0)},${y0 + 4} L${n(200 + k * l1)},${y1 - 4}`, 3, cf)).join('') + lustre(`M${200 - l0 + 6},${y0 + 6} L${200 - l1 + 10},${y1 - 2}`, 5, .5), 6); };
  const robe = volant(302, 336, 54, 82, 7, rc, rose) + volant(280, 312, 44, 66, 6, rose, rf) + volant(258, 290, 36, 52, 5, rc, rose)
    + forme('M166,226 Q200,212 234,226 L238,264 Q200,274 162,264 Z', rose, ligne('M182,222 Q200,236 218,222', 4, rf) + lustre('M174,236 q-2,12 -2,22', 6, .45))
    + ligne('M162,262 Q200,272 238,262', 12, T) + ligne('M162,262 Q200,272 238,262', 6, fr) + noeud(200, 266, fr, .5);
  const bouffe = x => forme(bosses(x, 234, 19, 15, 6, .7), rc, ligne(`M${x - 8},232 q8,6 16,0`, 3, rose));
  const CHIGNON = bosses(200, 52, 34, 28, 9, .7);
  const chignon = forme(CHIGNON, noir, ligne('M184,40 q10,-8 22,-6 M180,58 q14,6 30,2', 3.5, nc));
  const perles = [172, 186, 200, 214, 228].map((x, i) => circ(x, 74 - (x - 200) * (x - 200) * .006 + 0, 6, i % 2 ? '#fff' : rose, 3)).join('');
  const baguette = baton('M286,166 L314,86', 7, '#FDFBF7', 4) + ligne('M290,154 l8,-4 M296,136 l8,-4 M302,118 l8,-4 M308,100 l6,-3', 3, rose) + tourne(etoile(320, 66, 30, or, 5.5) + etoile(320, 68, 13, '#FFE98A', 0), 12, 320, 68) + lustre('M308,52 l8,-8', 4, .8);
  const gerbe = [[270, 36, 9, or], [360, 44, 8, rose], [372, 92, 7, '#7FD0F5'], [258, 76, 6, '#B79AE8'], [346, 122, 6, or], [292, 16, 5, '#7FD0F5'], [344, 10, 6, rose]].map(([x, y, r, c]) => etoile(x, y, r, c, 3)).join('')
    + [[240, 52], [282, 104], [334, 66], [380, 66], [318, 20], [366, 132], [250, 104], [304, 128]].map(([x, y], i) => circ(x, y, i % 2 ? 3 : 4, i % 3 ? '#FFE36B' : '#fff', 2.5)).join('')
    + eclat(232, 26, 9) + eclat(388, 116, 7) + eclat(354, 150, 5) + ligne('M286,62 l-12,-6 M298,44 l-4,-12 M338,48 l8,-10 M344,78 l12,2 M330,96 l8,8', 4);
  return persoP({ peau: 4, cheveux: 'frange', couleur: noir, manche: 'peau', penche: -6,
    fond: ailes, derriereTete: chignon, chapeau: perles,
    tenue: { robe: true, corps: robe + bouffe(166) + bouffe(234) },
    bas: jambe('M188,330 L186,352', p, 15) + jambe('M214,326 L254,346 L286,330', p, 15),
    pieds: chausson(184, 358, rose, 0, ligne('M178,352 h12', 3, fr)) + chausson(298, 324, rose, -28, ligne('M292,318 h12', 3, fr)),
    mainG: [110, 220, false, -.45], mainD: [286, 168, false, .3],
    visage: { yeux: 'rond', bouche: 'grand', r: 10.5 }, surVisage: ligne('M152,128 q12,-8 26,-4 M222,124 q14,-4 26,4', 4.5),
    objet: baguette + main(286, 168, p) + gerbe }); });


// ───────────────────────── LA LICORNE ─────────────────────────
// Une licorne blanche (la bête assise du cheval de dessins.js) qui se cabre de joie : les deux pattes de devant levées, la
// tête penchée, une corne dorée torsadée, une crinière et une grande queue arc-en-ciel qui volent, des sabots dorés ; elle
// rit les yeux fermés, de petites étoiles autour d'elle.
ami('licorne-foret', () => { const c = '#FDFBF7', c2 = '#FBE0EC', ombre = '#E3E6F0', or = '#FFD23F', orF = '#E0A91C', orC = '#FFF0A8';
  const sabot = pave(100, 300, 70, 34, 0, or) + ligne('M108,300 h52', 3.5) + lustre('M112,312 h12', 4, .6);
  const QUEUE = 'M256,318 C298,322 330,302 340,268 C348,238 370,222 394,230 C380,246 378,270 382,296 C388,334 356,364 318,362 C290,360 268,346 256,332 Z';
  const queue = forme(QUEUE, ARC[0], bandes('M250,330 C300,334 340,300 350,264 C356,240 372,228 392,232', ARC, 11, -4, 11) + bandes('M300,360 C340,356 376,330 382,296', ARC.slice(2), 10, -10, -2));
  const CRIN = 'M196,46 C258,28 324,56 342,104 C356,146 336,184 350,224 C360,252 348,280 324,292 C326,264 314,244 298,230 C284,214 292,182 286,154 C280,124 262,100 226,92 Z';
  const criniere = forme(CRIN, ARC[0], bandes('M200,52 C262,40 318,70 330,112 C338,154 320,190 334,232 C340,254 334,274 324,288', ARC, 10, -10, 0) + lustre('M236,52 C270,50 300,64 318,86', 5, .5));
  const MECHE = 'M206,56 C178,48 140,60 124,88 C114,108 118,128 130,138 C134,116 148,100 170,92 C188,86 204,80 212,68 Z';
  const meche = forme(MECHE, ARC[3], bandes('M210,60 C180,56 146,70 132,94 C124,110 124,124 128,134', ARC, 7, 3, -7));
  const CORNE = 'M188,62 L204,-6 Q208,-14 212,-6 L222,62 Q205,70 188,62 Z';
  const corne = forme(CORNE, or, [52, 38, 24, 10].map(y => ligne(`M${190 + (62 - y) * .2},${y + 6} Q205,${y - 6} ${220 - (62 - y) * .14},${y - 2}`, 4, orF)).join('') + lustre('M198,50 L206,6', 4, .6));
  const oreille = () => path('M140,76 L124,14 L178,54 Z', c) + tache('M144,62 L136,32 L162,52 Z', '#F9B7CE');
  // une patte de devant levée et pliée au genou (de l'épaule au sabot doré)
  const jambeAv = (d, hx, hy, a) => ligne(d, 46, T) + ligne(d, 30, c) + tourne(forme(`M${hx - 16},${hy - 4} L${hx + 16},${hy - 4} L${hx + 20},${hy + 20} Q${hx},${hy + 27} ${hx - 20},${hy + 20} Z`, or, tache(`M${hx - 30},${hy + 14} H${hx + 30} V${hy + 40} H${hx - 30} Z`, orF) + lustre(`M${hx - 10},${hy + 3} l-2,10`, 4, .6), 6), a, hx, hy);
  const lic = bete2({ c, c2, trx: 88, try: 90, ty: 134, penche: -8, pied: c, yeux: 'joie',
    fond: tourne(criniere, -8, 200, 218), queue, oreilles: deux(oreille),
    surCorps: tache('M240,236 C272,262 276,320 246,356 C280,340 290,270 240,236 Z', ombre) + lustre('M150,250 C160,236 176,228 192,226', 7, .7),
    pieds: (() => { const pied = () => ell(158, 356, 30, 18, c) + decoupe(dEll(158, 356, 30, 18), pave(120, 356, 80, 30, 0, or) + ligne('M126,356 h64', 3.5)) + ell(158, 356, 30, 18, 'none');
      return tourne(pied(), 18, 188, 352) + miroir(pied()); })(),
    brasG: jambeAv('M158,262 C130,262 108,248 104,222 C102,238 100,252 98,262', 98, 262, 8), brasD: jambeAv('M242,258 C270,250 292,228 294,196 C300,214 304,228 308,240', 308, 240, -14),
    masque: ovale(200, 202, 64, 42, c2) + ovale(200, 186, 70, 30, c2, { opacity: .5 }),
    museau: rond(180, 196, 5, '#C9879E') + rond(220, 196, 5, '#C9879E') + bouche(200, 210, 'grand', 1.05) + meche + corne
      + ligne('M146,124 l-10,-6 M150,116 l-6,-10 M254,124 l10,-6 M250,116 l6,-10', 3.5) });
  return lic + etoile(52, 120, 13, or, 4.5) + etoile(84, 58, 9, '#F7A8C8', 3.5) + etoile(354, 150, 10, '#7FD0F5', 4) + eclat(40, 210, 8) + eclat(320, 30, 7) + eclat(372, 108, 5)
    + ligne('M42,276 q-10,14 -4,30 M56,292 q-8,10 -4,22', 5); });

// ───────────────────────── LE DRAGON VERT ─────────────────────────
// Un gentil dragon vert assis sur sa queue : le ventre crème à bandes, de petites ailes de chauve-souris, une crête de pointes
// toutes rondes de la tête au bout de la queue, deux petites cornes ; il souffle tout doucement une flamme en forme de cœur
// et salue de la patte. Rien qui fasse peur.
ami('dragon-foret', () => { const c = '#4FB667', f = '#36904C', cl = '#8FDC8A', cr = '#FFF0C2', crF = '#E8C98A', crete = '#FFB52E', creteF = '#E0861C', aile = '#B7E36A', aileF = '#7FB83E';
  const pointe = (x, y, a, k = 1) => tourne(path(`M${x - 14 * k},${y} C${x - 14 * k},${y - 18 * k} ${x - 6 * k},${y - 26 * k} ${x},${y - 28 * k} C${x + 6 * k},${y - 26 * k} ${x + 14 * k},${y - 18 * k} ${x + 14 * k},${y} Z`, crete, 5), a, x, y);
  const AILE = 'M150,236 C126,196 92,170 54,168 C60,186 58,198 50,210 C66,208 78,214 84,228 C98,222 112,228 116,242 C128,240 140,244 146,254 Z';
  const ailes = deux(() => forme(AILE, aile, ligne('M148,240 L58,174 M146,246 L86,226 M148,250 L118,242', 4, aileF)) + baton('M150,236 C126,196 92,170 54,168', 4, f, 4));
  const segQ = [[[250, 330], [300, 352], [352, 346], [364, 308]], [[364, 308], [372, 282], [354, 262], [336, 276]]], largQ = t => 46 - 32 * t;
  const queue = [.12, .3, .48, .64, .78].map(t => { const q = surLaCourbe(segQ, largQ, t); return pointe(q.x, q.y, q.a - 90 + 180 * 0, 1 - t * .45); }).join('')
    + forme(effile(segQ, largQ), c, tache(bandeL(segQ, largQ, .2, 1.2, 0, .9), cl, { opacity: .55 }) + [[300, 340], [342, 330], [360, 296]].map(([x, y]) => rond(x, y, 5, f)).join(''));
  const ventre = forme('M168,250 C168,240 232,240 232,250 L240,330 C232,356 168,356 160,330 Z', cr, ligne('M164,268 Q200,276 236,268 M162,288 Q200,296 238,288 M162,308 Q200,316 238,308 M164,328 Q200,336 236,328', 4, crF));
  const pied = x => ell(x, 358, 30, 17, c) + [-16, 0, 16].map(d => circ(x + d - 4, 368, 6, cr, 4)).join('');
  const coeurF = (x, y, s) => coeur(x, y, s, '#FF6A3D', 6) + coeur(x, y + s * .12, s * .55, '#FFD23F', 0) + path(`M${n(x - s * .9)},${n(y - s * .5)} q${n(-s * .2)},${n(-s * .6)} ${n(s * .2)},${n(-s * .9)} q${n(-s * .02)},${n(s * .4)} ${n(s * .22)},${n(s * .55)} Z`, '#FF6A3D', 5) + path(`M${n(x + s * .9)},${n(y - s * .5)} q${n(s * .2)},${n(-s * .6)} ${n(-s * .2)},${n(-s * .9)} q${n(s * .02)},${n(s * .4)} ${n(-s * .22)},${n(s * .55)} Z`, '#FF6A3D', 5);
  const souffle = ligne('M246,214 C262,206 272,196 280,180', 9, '#FFE7A8', { opacity: .8 }) + circ(268, 200, 5, '#FFE7A8', 3) + circ(282, 182, 4, '#FFE7A8', 3);
  return bete2({ c, c2: cr, trx: 104, try: 84, ty: 136, penche: 6, ecart: 44, sansVentre: true,
    fond: ailes, queue,
    surCorps: ventre + [[146, 262], [252, 270], [138, 300]].map(([x, y]) => rond(x, y, 6, f)).join(''),
    pieds: pied(158) + pied(242),
    brasG: leve(patte(c) + [[124, 318], [136, 322], [148, 316]].map(([x, y]) => circ(x, y, 6, cr, 4)).join(''), 118), brasD: miroir(patte(c) + [[124, 318], [136, 322], [148, 316]].map(([x, y]) => circ(x, y, 6, cr, 4)).join('')),
    oreilles: pointe(200, 58, 0, 1.2) + pointe(170, 62, -24, 1) + pointe(230, 62, 24, 1) + pointe(146, 76, -46, .8) + pointe(254, 76, 46, .8)
      + deux(() => path('M150,74 C140,52 140,36 148,26 C160,36 168,52 168,68 Z', cr, 6) + ligne('M150,50 l10,-2 M148,40 l9,-3', 3, crF))
      + deux(() => path('M110,136 C82,126 66,106 68,86 C84,92 100,104 112,118 Z', c)),
    masque: ovale(200, 192, 64, 36, cl) + [[150, 102, 7], [252, 104, 6], [128, 150, 5], [276, 148, 5]].map(([x, y, r]) => rond(x, y, r, f)).join(''),
    museau: ovale(184, 180, 6, 4.5, f) + ovale(216, 180, 6, 4.5, f) + ell(222, 206, 8, 9, '#8F2437', 4.5) + ligne('M150,118 q13,-12 26,-2 M224,116 q13,-10 26,2', 5),
    objet: souffle + tourne(coeurF(318, 146, 38), 14, 318, 146) + eclat(360, 100, 7) + eclat(300, 96, 5) + eclat(50, 132, 6) }); });


// ───────────────────────── LE DRAGON ROUGE ─────────────────────────
// Un dragon rouge assis tout fier sur son petit tas de pièces d'or et de pierres précieuses, au fond de sa grotte : il serre
// contre lui un coffre ouvert qui déborde de pièces, avec un collier de perles qui pend ; le ventre doré à bandes, de grandes
// cornes recourbées au bout bien rond, une crête de pointes douces, de petites ailes orange. Il ferme les yeux, le menton
// levé, l'air fier et gentil.
ami('dragon-rouge', () => { const c = '#E5483A', f = '#B5302A', cl = '#FF8F74', or = '#FFD23F', orF = '#E0A91C', orC = '#FFF0A8', ve = '#FFD36E', veF = '#E0A23A',
    corne = '#FFF0C8', corneF = '#E0C68A', aile = '#FF9A4A', aileF = '#E0702A', bois = '#A8622E', boisF = '#7A4220', boisC = '#C98040';
  const piece = (x, y, k = 1) => ell(x, y, 17 * k, 6.5 * k, or, 4.5) + ell(x, y - 1, 10 * k, 3.4 * k, 'none', 2.5, { stroke: orF });
  const debout = (x, y, k = 1) => ell(x, y, 8 * k, 16 * k, or, 4.5) + ell(x, y, 3.5 * k, 9 * k, 'none', 2.5, { stroke: orF });
  const gemme = (x, y, r, c0, a = 0) => tourne(path(`M${x - r},${y - r * .3} L${x - r * .5},${y - r} L${x + r * .5},${y - r} L${x + r},${y - r * .3} L${x},${y + r} Z`, c0, 4.5)
    + ligne(`M${x - r},${y - r * .3} L${x + r},${y - r * .3} M${x - r * .5},${y - r} L${x - r * .2},${y - r * .3} L${x},${y + r} M${x + r * .5},${y - r} L${x + r * .2},${y - r * .3}`, 2.5, '#fff', { opacity: .6 }), a, x, y);
  const pointe = (x, y, a, k = 1) => tourne(path(`M${x - 12 * k},${y} C${x - 12 * k},${y - 14 * k} ${x - 4 * k},${y - 24 * k} ${x},${y - 26 * k} C${x + 4 * k},${y - 24 * k} ${x + 12 * k},${y - 14 * k} ${x + 12 * k},${y} Z`, f, 5), a, x, y);
  // le tas d'or : une butte de pièces derrière lui, des piles et des pièces éparpillées devant
  const tas = forme('M40,384 C56,330 120,300 200,300 C280,300 344,330 360,384 Q200,394 40,384 Z', or, [[90, 350], [130, 330], [170, 318], [230, 318], [270, 330], [310, 350], [110, 372], [290, 372], [150, 352], [250, 352]].map(([x, y]) => ell(x, y, 15, 5.5, 'none', 3, { stroke: orF })).join('') + lustre('M76,346 C100,322 140,310 176,306', 8, .6));
  const devantTas = piece(76, 376) + piece(96, 366) + piece(84, 356) + debout(60, 370) + piece(318, 378) + piece(300, 368) + piece(338, 364) + debout(352, 372, .9)
    + gemme(122, 372, 13, '#4FA8E8', -10) + gemme(272, 374, 12, '#5CCB7A', 12) + gemme(44, 380, 9, '#F27CA8', 0) + piece(200, 384, 1.1) + piece(176, 380) + piece(224, 380);
  const AILE = 'M150,232 C128,180 96,150 56,146 C64,162 62,178 52,190 C68,190 80,198 84,212 C98,206 112,212 116,228 C128,226 140,232 146,244 Z';
  const ailes = deux(() => forme(AILE, aile, ligne('M148,236 L60,152 M146,240 L88,210 M148,244 L118,228', 4, aileF)) + baton('M150,232 C128,180 96,150 56,146', 4, f, 4));
  const segQ = [[[258, 320], [318, 340], [368, 320], [370, 284]], [[370, 284], [372, 262], [356, 252], [344, 262]]], largQ = t => 44 - 30 * t;
  const queue = [.1, .26, .42, .58, .72].map(t => { const q = surLaCourbe(segQ, largQ, t); return pointe(q.x, q.y, q.a - 90, 1 - t * .4); }).join('')
    + forme(effile(segQ, largQ), c, tache(bandeL(segQ, largQ, .2, 1.2, 0, .9), cl, { opacity: .5 }))
    + tourne(path('M344,262 C330,248 334,230 348,226 C356,238 362,246 360,262 Z', f, 5), -30, 344, 262);
  const ventre = forme('M168,250 C168,240 232,240 232,250 L240,330 C232,356 168,356 160,330 Z', ve, ligne('M164,268 Q200,276 236,268 M162,288 Q200,296 238,288 M162,308 Q200,316 238,308', 4, veF));
  // le coffre ouvert, serré contre le ventre : le couvercle basculé derrière, les pièces qui débordent, un collier qui pend
  const coffre = forme('M138,238 C140,206 260,206 262,238 L256,256 L144,256 Z', bois, ligne('M140,236 C150,214 250,214 260,236', 6, '#4A2A16') + pave(190, 210, 20, 48, 0, or) + ligne('M190,210 v46 M210,210 v46', 3))
    + [[160, 258], [182, 250], [206, 248], [230, 252], [248, 258], [170, 244], [218, 240], [196, 236]].map(([x, y]) => piece(x, y, .9)).join('') + gemme(196, 236, 11, '#E0342B') + debout(236, 240, .8)
    + forme('M140,258 L260,258 L254,328 Q200,336 146,328 Z', bois, ligne('M150,282 h100 M152,304 h96', 4, boisF) + pave(140, 258, 120, 12, 0, or) + ligne('M140,258 h120 M140,270 h120', 3.5) + lustre('M154,276 h20', 5, .35))
    + rect(186, 282, 28, 26, 5, or, 5) + path('M200,290 v8', 'none', 4) + rond(200, 290, 3.5, T)
    + ligne('M150,262 C158,300 182,306 196,300', 7, T) + [[152, 270], [154, 280], [158, 290], [165, 297], [174, 302], [184, 303], [193, 301]].map(([x, y]) => circ(x, y, 4.2, '#FDFBF7', 2.5)).join('');
  const griffes = x => [-10, 0, 10].map(d => circ(x + d, 308, 5, corne, 3.5)).join('');
  const pied = x => ell(x, 350, 30, 16, c) + [-16, 0, 16].map(d => circ(x + d - 4, 360, 6, corne, 4)).join('');
  return tas + bete2({ c, c2: ve, trx: 100, try: 82, ty: 136, penche: -7, ecart: 42, sansVentre: true, yeux: 'joie',
    corps: 'M130,296 C126,236 160,212 200,212 C240,212 274,236 270,296 C270,340 240,356 200,356 C160,356 130,340 130,296 Z',
    fond: ailes, queue, surCorps: ventre + [[146, 262], [254, 268], [140, 300]].map(([x, y]) => rond(x, y, 6, f)).join(''),
    pieds: pied(160) + pied(240), devant: coffre,
    brasG: tourne(patte(c) + griffes(132), -14, 146, 262), brasD: miroir(tourne(patte(c) + griffes(132), -14, 146, 262)),
    oreilles: pointe(200, 58, 0, 1.1) + pointe(176, 60, -20, .9) + pointe(224, 60, 20, .9)
      + deux(() => forme('M148,82 C120,64 112,40 124,18 C134,4 152,6 156,20 C146,22 140,32 144,44 C148,58 160,68 170,74 Z', corne, ligne('M132,48 l14,-4 M126,34 l14,-2 M136,62 l12,-6', 3, corneF)))
      + deux(() => path('M110,134 C84,124 70,106 72,88 C86,94 100,106 112,120 Z', c)),
    masque: ovale(200, 192, 66, 38, cl) + [[150, 104, 6], [250, 104, 6], [126, 150, 5], [274, 150, 5]].map(([x, y, r]) => rond(x, y, r, f)).join('')
      + lustre('M136,92 C150,74 170,66 190,64', 9, .35),
    museau: path('M178,178 q6,-8 12,0', 'none', 4.5) + path('M210,178 q6,-8 12,0', 'none', 4.5) + bouche(200, 204, 'sourire', 1.3) + ligne('M148,118 q12,-10 28,-6 M224,112 q16,-4 28,6', 5),
    objet: devantTas + eclat(52, 268, 8) + eclat(354, 186, 7) + eclat(38, 110, 6) + eclat(330, 96, 6) }); });


// ───────────────────────── LA SORCIÈRE ─────────────────────────
// Une sorcière gentille et rigolote, assise en amazone sur son balai qui file vers la gauche : un grand chapeau pointu violet
// tout cabossé (la pointe pliée, une pièce cousue, un ruban orange), une longue chevelure orange qui vole au vent, une cape
// violet sombre doublée d'orange, une robe verte à ourlet en pointes, des bas rayés et des bottines pointues. Une petite
// citrouille souriante se balance, accrochée au manche ; elle rit aux éclats en saluant.
ami('sorciere', () => { const p = PEAUX[1], roux = '#F07F2A', rxF = '#C95E14', rxC = '#FFB070', violet = '#7E4FC2', vF = '#5A3596', vC = '#A585E0', cape = '#3B3358', capeC = '#F08A2E', doublure = '#9B78DA',
    vert = '#3FA67A', vtF = '#2A7A58', vtC = '#7FD0A8', noir = '#33303A', nc = '#5A5560', bois = '#A8743E', boisF = '#7A4E24', paille = '#F2C25A', pailleF = '#C9902E', ruban = '#E0483E', citr = '#FF9A2E', citrF = '#D9701A';
  // le balai : le manche qui monte un peu vers la gauche, la brosse de paille à droite
  const manche_ = baton('M18,282 L300,306', 10, bois, 5) + ligne('M40,284 l20,2 M120,291 l20,2 M210,298 l20,2', 3, boisF);
  const brosse = forme('M292,290 C318,282 350,276 392,268 C400,286 400,320 392,340 C352,332 318,326 292,322 Z', paille,
      ligne('M300,296 L392,282 M300,304 L396,296 M300,312 L396,312 M300,318 L394,328 M330,288 L360,282', 3.5, pailleF) + tache('M292,312 L400,316 L400,350 L292,330 Z', pailleF, { opacity: .3 }))
    + rect(284, 286, 22, 40, 6, ruban, 5) + ligne('M290,288 v36', 3, '#B5282E');
  const citrouille = ligne('M70,288 L70,312', 4) + place(forme(bosses(0, 0, 26, 22, 7, .55), citr, ligne('M-10,-20 Q-16,0 -10,20 M10,-20 Q16,0 10,20', 3.5, citrF) + lustre('M-18,-8 q2,-8 8,-12', 5, .5))
      + path('M-3,-22 q-2,-10 6,-14', 'none', 8) + ligne('M-3,-22 q-2,-10 6,-14', 4, '#3FA65A') + path('M4,-28 q12,-8 18,2 q-10,6 -18,-2 Z', '#5DBB63', 3.5)
      + oeilJoie(-9, -4, 5, 4.5) + oeilJoie(9, -4, 5, 4.5) + path('M-10,6 Q0,18 10,6 Z', '#8F2437', 3.5) + ovale(-16, 6, 4, 2.6, '#F48FA0') + ovale(16, 6, 4, 2.6, '#F48FA0'), 70, 334, 1, -8);
  // la cape qui vole derrière elle, vers la droite
  const capeD = forme('M166,226 C196,214 222,214 240,226 C280,232 322,226 352,206 C346,232 356,250 370,262 C340,264 330,282 336,300 C300,290 270,300 248,312 L170,312 Z', cape,
    tache('M240,236 C280,244 318,236 344,222 C340,240 346,254 356,262 C334,266 326,280 328,292 C300,284 274,292 256,300 Z', doublure) + ligne('M250,244 C280,256 312,252 336,240 M256,272 C280,276 300,274 318,270', 3.5, '#7A58BA'));
  // les cheveux qui volent vers la droite, en grandes boucles
  const CHEV = 'M124,128 C112,190 132,236 164,246 L236,246 C262,250 300,244 326,226 C346,212 360,190 356,168 C346,182 330,186 318,178 C334,170 340,152 332,134 C318,146 300,148 286,140 C300,128 302,108 292,92 C270,96 250,92 240,84 Z';
  const cheveux = forme(CHEV, roux, ligne('M250,104 C270,120 286,126 300,126 M262,150 C286,166 308,168 326,160 M248,186 C276,206 306,206 334,196 M146,170 C144,200 152,222 166,234', 4, rxF) + lustre('M300,140 C312,144 322,142 330,138', 5, .4));
  // le chapeau pointu, la pointe pliée vers la droite
  const chapeau = path('M136,112 C150,82 168,56 182,30 C190,14 204,2 222,2 C240,4 254,14 262,22 C252,26 246,34 248,44 C238,36 226,34 218,42 C222,64 240,88 264,112 Q200,96 136,112 Z', violet)
    + path('M262,22 C276,26 286,40 282,56 C276,48 262,44 248,44 C246,34 252,26 262,22 Z', vF, 5)
    + ell(200, 112, 112, 20, violet) + tache('M100,114 Q200,96 300,114 Q200,124 100,114 Z', vF, { opacity: .5 })
    + path('M146,96 Q200,82 256,96 L260,110 Q200,96 142,110 Z', capeC, 5) + rect(186, 88, 24, 20, 4, '#FFD23F', 4) + rect(192, 93, 12, 10, 2, capeC, 3)
    + rect(178, 46, 26, 24, 3, '#5DBB63', 4) + ligne('M180,50 l4,4 M180,58 l4,4 M180,66 l4,0 M202,50 l-4,4 M202,58 l-4,4', 2.5, '#2A7A40')
    + lustre('M160,92 C170,70 182,52 194,36', 7, .35) + ligne('M228,60 l6,10 M236,54 l8,6', 3, vC);
  const JUPE = 'M160,262 Q200,274 240,262 L262,316 L248,308 L236,322 L222,310 L210,326 L198,312 L186,326 L174,310 L162,322 L150,308 L138,316 Z';
  const robe = forme(JUPE, vert, ligne('M178,274 L170,312 M222,274 L230,312 M200,278 V316', 3.5, vtF) + tache('M240,262 L262,316 L248,308 L236,264 Z', vtF, { opacity: .4 }))
    + forme('M164,226 Q200,212 236,226 L240,266 Q200,276 160,266 Z', vert, ligne('M186,224 L200,246 L214,224', 4, vtF) + lustre('M172,236 q-2,12 -2,22', 6, .4))
    + ligne('M160,264 Q200,275 240,264', 13, T) + ligne('M160,264 Q200,275 240,264', 6, noir) + rect(190, 260, 20, 16, 3, '#FFD23F', 4)
    + path('M180,222 L200,232 L220,222 L214,212 L200,220 L186,212 Z', vtC, 4);
  // les jambes qui pendent devant le balai : des bas rayés orange et noirs, des bottines pointues
  const bas = d => ligne(d, 31, T) + ligne(d, 15, capeC) + ligne(d, 15, noir, { 'stroke-dasharray': '7 7', 'stroke-linecap': 'butt' });
  const bottine = (x, y, a, sens = 1) => g(path('M-14,-14 h20 v12 q10,0 22,-6 q8,-2 6,6 q-6,14 -26,16 h-24 q-6,0 -6,-8 Z', noir, 6) + ligne('M-10,-6 h14', 3, nc) + rond(-4, -10, 2.5, '#FFD23F'), `translate(${x} ${y}) rotate(${a}) scale(${-sens} 1)`);
  return persoP({ peau: 1, cheveux: 'frange', couleur: roux, manche: violet, penche: -6,
    fond: capeD + manche_ + brosse, derriereTete: cheveux, chapeauSeul: false, chapeau: chapeau,
    tenue: { robe: true, corps: robe },
    bas: bas('M186,318 C180,330 172,342 164,354') + bas('M214,318 C214,332 208,344 200,356'),
    pieds: bottine(160, 360, -20) + bottine(198, 362, 8),
    mainG: [118, 288, true, -.3], mainD: [290, 170, false, .45],
    visage: { yeux: 'joie', bouche: 'grand', sb: 1.15 },
    objet: citrouille + main(118, 288, p) + ligne('M314,152 q10,-6 12,-18 M320,172 q12,-2 18,-12', 4.5)
      + etoile(48, 200, 10, '#FFD23F', 4) + eclat(80, 150, 7) + eclat(350, 120, 6) + ligne('M30,330 h-14 M40,346 h-20', 5) }); });

module.exports = L;

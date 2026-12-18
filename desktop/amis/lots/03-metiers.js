// LES MÉTIERS : LA BONNE CUISINE ET LES ARTISANS (lot 03) : la crêpière, la fleuriste, le chocolatier, la cuisinière,
// la menuisière, le plombier, l'électricienne, la couturière, le cordonnier, la vigneronne, le maraîcher, la fromagère,
// le pizzaïolo, le serveur.
// (Des personnes inventées : aucun logo, aucune marque, rien d'écrit ; les outils sont tenus tranquillement.)
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, TETE, bras, perso,
  CH, OB, lunettes, moustache, barbe, cape, masque, tuyau, oeil, joue, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (un manche, une tige, une sangle)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// une goutte d'eau (la pointe en haut), tournée de a degrés
const goutte = (x, y, r, a = 0, c = '#7FD0F5') => tourne(path(`M${x},${n(y - r * 1.7)} C${n(x + r * .4)},${n(y - r)} ${n(x + r)},${n(y - r * .3)} ${n(x + r)},${n(y + r * .25)} A${r},${r} 0 0 1 ${n(x - r)},${n(y + r * .25)} C${n(x - r)},${n(y - r * .3)} ${n(x - r * .4)},${n(y - r)} ${x},${n(y - r * 1.7)} Z`, c, 4)
  + rond(x - r * .35, y + r * .1, r * .26, '#fff', { opacity: .85 }), a, x, y);
// un contour tout en bosses (des cheveux frisés, une touffe, un nuage) : nb arcs autour d'une ellipse
const bosses = (cx, cy, rx, ry, nb, gonfle = .62, a0 = 0) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = a0 + i * 2 * Math.PI / nb, x = n(cx + rx * Math.cos(a)), y = n(cy + ry * Math.sin(a));
    if (!i) d = `M${x},${y}`; else { const b = a0 + (i - 1) * 2 * Math.PI / nb, r = n(Math.hypot(rx * Math.cos(a) - rx * Math.cos(b), ry * Math.sin(a) - ry * Math.sin(b)) * gonfle); d += ` A${r},${r} 0 0 1 ${x},${y}`; } }
  return d + ' Z'; };
// une volute de vapeur qui monte (x, y : son pied), et trois volutes côte à côte
const volute = (x, y, h = 30, s = 1) => `M${x},${y} q${n(-7 * s)},${n(-h / 4)} 0,${n(-h / 2)} q${n(7 * s)},${n(-h / 4)} 0,${n(-h / 2)}`;
const vapeur = (x, y, h = 34, e = 13, w = 4.5) => ligne(volute(x - e, y + 4, h * .8, 1) + ' ' + volute(x, y, h, -1) + ' ' + volute(x + e, y + 4, h * .8, 1), w, '#fff');
// un bras dessiné à part : de l'épaule (ex, ey) à la main (mx, my), une manche de largeur l ; une bande de couleur sur la manche
const dBras = (ex, ey, mx, my, courbe = 0) => `M${ex},${ey} Q${n((ex + mx) / 2 + courbe * (my - ey) * .5)},${n((ey + my) / 2 - courbe * (mx - ex) * .5)} ${mx},${my}`;
const manche = (ex, ey, mx, my, c, courbe = 0, l = 14) => { const d = dBras(ex, ey, mx, my, courbe); return ligne(d, l + 13, T) + ligne(d, l, c); };
const bande = (ex, ey, mx, my, c, courbe, l, de, long) => ligne(dBras(ex, ey, mx, my, courbe), l, c, { 'stroke-dasharray': `0 ${de} ${long} 3000`, 'stroke-linecap': 'butt' });
// la longueur d'un bras (pour savoir jusqu'où va la manche)
const longBras = (ex, ey, mx, my, courbe = 0) => { const qx = (ex + mx) / 2 + courbe * (my - ey) * .5, qy = (ey + my) / 2 - courbe * (mx - ex) * .5; let l = 0, px = ex, py = ey;
  for (let i = 1; i <= 24; i++) { const t = i / 24, x = (1 - t) * (1 - t) * ex + 2 * t * (1 - t) * qx + t * t * mx, y = (1 - t) * (1 - t) * ey + 2 * t * (1 - t) * qy + t * t * my; l += Math.hypot(x - px, y - py); px = x; py = y; } return l; };
// un bras dont la manche s'arrête aux trois quarts (k) : l'avant-bras nu, un petit revers au bout de la manche
const brasNu = (ex, ey, mx, my, c, p, courbe = 0, k = .55, l = 14, revers) => { const d = dBras(ex, ey, mx, my, courbe), lg = longBras(ex, ey, mx, my, courbe), s = n(lg * k);
  return ligne(d, l + 13, T) + ligne(d, l, p) + ligne(d, l + 13, T, { 'stroke-dasharray': `0 ${n(s - 4)} 8 3000`, 'stroke-linecap': 'butt' }) + ligne(d, l + 2, c, { 'stroke-dasharray': `${s} 3000`, 'stroke-linecap': 'butt' })
    + (revers ? ligne(d, l + 2, revers, { 'stroke-dasharray': `0 ${n(s - 7)} 7 3000`, 'stroke-linecap': 'butt' }) : ''); };
// des rayures en travers d'une manche, de « de » à « a » le long du bras
const rayuresBras = (ex, ey, mx, my, c, courbe, l, de, a, ep = 5, pas = 12) => { const t = [0, de]; for (let x = de; x + ep <= a; x += pas) t.push(ep, pas - ep); t.push(0, 3000);
  return ligne(dBras(ex, ey, mx, my, courbe), l, c, { 'stroke-dasharray': t.slice(0, -2).join(' ') + ' 0 3000', 'stroke-linecap': 'butt' }); };
const main = (x, y, p, r = 11) => circ(x, y, r, p, 6);
const SANS_BRAS = { mainG: [186, 262], mainD: [214, 262] };      // les bras du petit personnage, cachés derrière le corps
// une jambe d'un seul trait épais ; un soulier (la cheville en haut au milieu, le bout vers la gauche ; sens = −1 : vers la droite)
const jambe = (d, c, l = 16) => ligne(d, l + 16, T) + ligne(d, l, c);
const SOULIER = 'M-17,0 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z';
const soulier = (x, y, c, sens = 1, a = 0, k = 1, dedans = '') => g(forme(SOULIER, c, dedans, n(8 / k)), `translate(${x} ${y}) rotate(${a}) scale(${sens * k} ${k})`);
const deuxSouliers = (c, dedans = '') => soulier(180, 341, c, 1, 0, 1, dedans) + soulier(220, 341, c, -1, 0, 1, dedans);
// un bord festonné (une dentelle, un volant) le long d'une suite de points
const festons = (pts, r, sens = 0) => pts.slice(1).map(([x, y]) => ` A${r},${r} 0 0 ${sens} ${n(x)},${n(y)}`).join('');
const surCourbe = (x0, y0, qx, qy, x1, y1, nb) => [...Array(nb + 1)].map((_, i) => { const t = i / nb; return [(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * qx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * qy + t * t * y1]; });
// des bouches de plus : la langue qui pointe au coin du sourire, le petit sourire en coin
const langue = (cx = 200, y = 180, cote = 1) => path(`M${cx + cote * 2},${y + 5} q${cote * 4},${11} ${cote * 12},${7} q${cote * 4},-4 ${cote * 1},-10 Z`, '#F77E93', 4) + ligne(`M${cx + cote * 7},${y + 7} l${cote * 2},5`, 2.4, '#D8566E')
  + ligne(`M${cx - 12},${y} q12,11 24,0`, 5.5);

// Le petit personnage de kit.js (perso), mais sa tête peut pencher (« penche » : l'angle, autour du cou),
// et « devant » se dessine tout à la fin, par-dessus les mains.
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

// ───────────────────────── LA CRÊPIÈRE ─────────────────────────
// C'est la Chandeleur : foulard rouge à pois noué sur la tête, robe marinière, tablier menthe à volant (la petite raclette
// de bois dépasse de la poche) ; d'un coup de poignet, elle fait sauter sa crêpe dorée bien haut au-dessus de sa poêle.
ami('crepiere', () => { const p = PEAUX[1], rouge = '#E0393E', rf = '#B52A30', blanc = '#FDFBF7', marine = '#2F4A8A', menthe = '#7FD6B8', mf = '#3FA889', mc = '#D2F5E8',
    chat = CHEVEUX.chatain, fonte = '#3A3540', fc = '#5E5866', bois = '#D9A05B', bf = '#9A6430', crepe = '#F4C463', cf = '#C98232', cc = '#FCE4A8';
  const ROBE = 'M160,226 Q200,210 240,226 L264,320 Q200,336 136,320 Z';
  const robe = forme(ROBE, blanc, [238, 254, 270, 286, 302, 318].map(y => ligne(`M120,${y} H280`, 7, marine)).join(''))
    + path('M178,220 Q200,236 222,220', 'none', 5);
  // le tablier : la bavette, la jupe à volant festonné, la poche (avec la raclette à crêpes), le cordon à la taille
  const bas = surCourbe(252, 318, 200, 338, 148, 318, 9);
  const TABLIER = 'M178,236 L222,236 L226,266 Q244,292 252,318' + festons(bas, 7, 1) + ' Q156,292 174,266 Z';
  const tablier = forme(TABLIER, menthe, ligne('M154,310 Q200,326 246,310', 4, mf, { 'stroke-dasharray': '6 6' }) + ligne('M186,246 q-2,10 -2,18 M170,282 q-6,14 -8,26', 4, mc))
    + ligne('M160,266 H178 M222,266 H240', 5) + ligne('M178,238 L170,224 M222,238 L230,224', 5)
    + baton('M196,290 L196,262', 4, bois, 3) + baton('M185,262 L207,262', 5, bois, 3)
    + rect(184, 282, 30, 22, 6, menthe, 4) + ligne('M188,290 h22', 3, mf, { 'stroke-dasharray': '4 4' }) + coeur(214, 250, 5, rouge, 3);
  // le foulard noué sur le dessus de la tête (les deux pans du nœud dressés), à pois blancs
  const FOULARD = 'M120,140 C108,74 158,54 200,54 C242,54 292,74 280,140 C270,118 246,104 200,104 C154,104 130,118 120,140 Z';
  const pois = (d) => decoupe(d, [[150, 76], [178, 64], [212, 62], [244, 72], [134, 104], [166, 90], [196, 82], [228, 88], [262, 100], [148, 120], [256, 122], [128, 54], [108, 40], [100, 62], [116, 72], [124, 40]].map(([x, y]) => rond(x, y, 4.2, blanc)).join(''));
  const PAN1 = 'M148,72 C148,48 132,30 108,30 C106,50 118,68 140,80 Z', PAN2 = 'M142,80 C124,62 100,58 86,70 C98,86 118,90 138,86 Z';
  const foulard = tache(PAN1, rouge) + pois(PAN1) + path(PAN1) + tache(PAN2, rouge) + pois(PAN2) + path(PAN2) + ligne('M138,72 q-12,-14 -22,-30', 3, rf)
    + tache(FOULARD, rouge) + pois(FOULARD) + path(FOULARD) + ligne('M132,124 Q160,100 200,98', 3.5, rf) + ligne('M150,70 Q172,58 196,58', 6, '#fff', { opacity: .45 })
    + circ(142, 80, 10, rouge, 5) + ligne('M146,76 q-4,6 -8,8', 3, rf);
  const meche = path('M124,146 C122,120 140,104 170,104 C180,112 186,118 200,116 C214,118 222,112 232,104 C262,104 280,122 276,146 C266,128 250,120 236,118 C226,126 212,128 200,126 C186,128 172,124 162,118 C148,122 132,132 124,146 Z', chat, 5)
    + ligne('M150,116 q-10,8 -16,20 M252,116 q10,8 16,20', 3, fonce(chat, .75));
  // la poêle (en fonte), tenue par son manche de bois, et la crêpe qui saute en tournant
  const mx = 288, my = 186;
  const poele = place(path('M-31,0 L-26,9 Q0,16 26,9 L31,0', fonte, 5) + ell(0, 0, 31, 9, fonte, 5) + ovale(0, 1, 24, 5.5, fc) + ligne('M-16,-2 q10,-4 22,-3', 3, '#8A8494')
      + baton('M-30,3 L-58,9', 6, bois, 3.5) + ligne('M-52,8 h-2', 4, bf), mx + 52, my - 8, 1.12, -6);
  const CREPE = bosses(0, 0, 40, 14, 20, .56);
  const crepeVole = place(forme(CREPE, crepe, ovale(0, 1, 30, 8, '#F8D888') + [[-18, -3, 5, 2.4], [12, 4, 6, 2.6], [24, -4, 3.6, 1.8], [-4, 5, 3.4, 1.6]].map(([x, y, a, b]) => ovale(x, y, a, b, cf)).join('')
      + ligne('M-34,-4 Q-12,-13 16,-12', 3.5, cc), 5), mx + 50, 92, 1, -16);
  const elan = ligne(`M${mx + 20},${my - 30} Q${mx + 8},${my - 62} ${mx + 18},${my - 80} M${mx + 82},${my - 34} Q${mx + 94},${my - 62} ${mx + 86},${my - 80}`, 5)
    + ligne(`M${mx + 34},${my - 40} Q${mx + 30},${my - 54} ${mx + 34},${my - 64} M${mx + 68},${my - 42} Q${mx + 72},${my - 54} ${mx + 68},${my - 64}`, 4);
  const lp = longBras(236, 236, mx, my, -.4);
  return persoP({ peau: 1, cheveux: 'rien', penche: 6, ...SANS_BRAS,
    tenue: { robe: true, corps: robe + tablier },
    bas: jambe('M186,326 L185,342', p, 16) + jambe('M214,326 L215,342', p, 16),
    pieds: soulier(182, 341, rouge, 1, 0, 1, ligne('M-20,6 q8,-5 16,-2', 3, '#fff', { opacity: .6 }) + circ(2, 2, 3.5, blanc, 2.5)) + soulier(218, 341, rouge, -1, 0, 1, ligne('M-20,6 q8,-5 16,-2', 3, '#fff', { opacity: .6 }) + circ(2, 2, 3.5, blanc, 2.5)),
    visage: { yeux: 'cils', bouche: 'grand' }, chapeau: meche + foulard,
    surVisage: [[160, 178], [167, 185], [174, 178], [226, 178], [233, 185], [240, 178]].map(([x, y]) => rond(x, y, 2.2, '#D9895E')).join(''),
    fond: elan + crepeVole + eclat(mx + 100, 70, 7, '#fff', 3) + eclat(mx + 2, 70, 5.5, '#fff', 3),
    objet: brasNu(164, 236, 146, 292, blanc, p, -1.3, .62) + rayuresBras(164, 236, 146, 292, marine, -1.3, 16, 8, longBras(164, 236, 146, 292, -1.3) * .62 - 4, 5, 12) + main(146, 292, p)
      + poele + brasNu(236, 236, mx, my, blanc, p, -.4, .6) + rayuresBras(236, 236, mx, my, marine, -.4, 16, 8, lp * .6 - 4, 5, 12) + main(mx, my, p) }); });

// ───────────────────────── LA FLEURISTE ─────────────────────────
// Ses longs cheveux frisés, une fleur piquée dedans ; tablier vert à grande poche (les ciseaux et le ruban dépassent) ;
// au creux du bras, un gros bouquet emballé de papier kraft, et dans la main levée un brin de muguet qui porte bonheur.
ami('fleuriste', () => { const p = PEAUX[3], noir = '#33272B', nc = '#5A4650', rose = '#F7B8C8', rosF = '#E58AA3', vert = '#4FA56E', vf = '#2F7F4E', vc = '#9ED8AE',
    kraft = '#E3B87A', kf = '#B98A4A', kc = '#F3D6A6', rouge = '#E0393E', rf = '#B52A30', jaune = '#FFD23F', jf = '#E5A91C', bleu = '#5C8DF0', blanc = '#FDFBF7', feuille = '#3FA65A', ff = '#2A7A40', fuchsia = '#E0569A';
  // les cheveux : une grosse masse frisée derrière, une calotte et des boucles devant
  const MASSE = bosses(200, 168, 100, 100, 17, .6, .2);
  const boucle = (x, y, r, s = 1) => `M${n(x - r)},${y} a${r},${r} 0 1 ${s > 0 ? 1 : 0} ${n(r * 1.4)},${n(r * .9)}`;
  const cheveux = forme(MASSE, noir, ligne([[116, 120, 9], [104, 168, 10], [112, 214, 10], [130, 252, 9], [282, 120, 9, -1], [296, 168, 10, -1], [288, 214, 10, -1], [268, 252, 9, -1], [150, 82, 9], [250, 82, 9, -1]].map(([x, y, r, q]) => boucle(x, y, r, q || 1)).join(' '), 4, nc)
    + ligne('M120,150 q-10,24 -4,50', 6, '#fff', { opacity: .18 }));
  const CALOTTE = 'M122,150 C112,86 160,64 200,64 C240,64 288,86 278,150 C272,128 262,114 248,108 C236,122 214,124 200,116 C188,126 168,124 154,110 C140,118 128,132 122,150 Z';
  const calotte = forme(CALOTTE, noir, ligne(boucle(150, 92, 8) + ' ' + boucle(186, 80, 8) + ' ' + boucle(222, 82, 8, -1) + ' ' + boucle(254, 96, 7, -1), 4, nc)) + ligne('M164,74 q14,-8 30,-6', 5, '#fff', { opacity: .22 });
  const fleurT = (x, y, r, c, cf, cc = jaune) => [0, 72, 144, 216, 288].map(a => circ(x + r * .9 * Math.cos((a - 90) * Math.PI / 180), y + r * .9 * Math.sin((a - 90) * Math.PI / 180), r * .62, c, 4)).join('') + circ(x, y, r * .5, cc, 4) + rond(x - r * .15, y - r * .18, r * .16, '#fff', { opacity: .8 });
  // le bouquet : le cornet de kraft, un ruban rose, et les fleurs (roses, tulipes, marguerites, bleuets) avec leurs feuilles
  const rosette = (x, y, r, c, cf) => circ(x, y, r, c, 5) + ligne(`M${x - r * .5},${y + r * .1} a${r * .5},${r * .45} 0 1 1 ${r * .6},${r * .45} M${x - r * .15},${y - r * .05} a${r * .22},${r * .2} 0 1 0 ${r * .3},${-r * .15}`, 3, cf);
  const tulipe = (x, y, r, c, cf, a = 0) => tourne(path(`M${x - r},${y - r * .6} L${x - r * .5},${y - r * .1} L${x},${y - r * .8} L${x + r * .5},${y - r * .1} L${x + r},${y - r * .6} C${x + r * 1.1},${y + r * .6} ${x + r * .6},${y + r} ${x},${y + r} C${x - r * .6},${y + r} ${x - r * 1.1},${y + r * .6} ${x - r},${y - r * .6} Z`, c, 4.5) + ligne(`M${x - r * .3},${y + r * .1} q0,${r * .5} ${r * .3},${r * .7}`, 2.6, cf), a, x, y);
  const marguerite = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; d += `M${n(x + r * .35 * Math.cos(a))},${n(y + r * .35 * Math.sin(a))} L${n(x + r * Math.cos(a))},${n(y + r * Math.sin(a))} `; }
    return ligne(d, r * .5 + 6, T) + ligne(d, r * .5, blanc) + circ(x, y, r * .36, jaune, 3.5); };
  const bleuet = (x, y, r) => { let d = ''; for (let i = 0; i < 7; i++) { const a = i * 2 * Math.PI / 7 - Math.PI / 2; d += `M${x},${y} L${n(x + r * Math.cos(a))},${n(y + r * Math.sin(a))} `; } return ligne(d, 9, T) + ligne(d, 4, bleu) + circ(x, y, r * .3, '#3A4FA8', 3); };
  const fe = (x, y, a, l = 24) => tourne(path(`M${x},${y} q${l * .35},${-l * .5} 0,${-l} q${-l * .35},${l * .5} 0,${l} Z`, feuille, 4) + ligne(`M${x},${y} v${-l * .8}`, 2.4, ff), a, x, y);
  const CORNET = 'M168,302 L52,228 Q70,204 92,202 Q100,178 126,178 Z';
  const bouquet = fe(50, 214, -72, 30) + fe(64, 176, -40, 32) + fe(124, 168, 24, 28) + fe(98, 156, -4, 30)
    + tulipe(78, 148, 13, jaune, jf, -20) + tulipe(116, 152, 12, fuchsia, '#B03A74', 14)
    + rosette(58, 194, 15, rouge, rf) + bleuet(98, 168, 13) + rosette(116, 192, 13, rose, rosF) + marguerite(82, 188, 16) + rosette(98, 214, 11, rouge, rf)
    + marguerite(62, 222, 10) + bleuet(128, 210, 9)
    + forme(CORNET, kraft, ligne('M100,214 L166,298 M124,196 L170,292', 3.5, kf) + ligne('M80,222 L140,268', 5, kc))
    + ligne('M54,228 L64,216 L72,222 L82,208 L90,212 L100,196 L110,194 L116,182 L126,180', 4, kf)
    + path('M134,262 q-24,-14 -30,4 q8,14 30,-4 Z', fuchsia, 4) + path('M138,264 q16,-22 30,-12 q-6,16 -30,12 Z', fuchsia, 4) + ligne('M136,264 q-10,20 -24,28 M136,264 q2,22 -6,36', 5, fuchsia) + circ(136, 263, 6, fuchsia, 4);
  // le brin de muguet : une large feuille, la tige qui s'arque, et ses clochettes blanches pendues tout du long
  const mug = (x, y) => { const P = t => [(1 - t) ** 3 * x + 3 * t * (1 - t) ** 2 * (x + 2) + 3 * t * t * (1 - t) * (x + 16) + t ** 3 * (x + 46), (1 - t) ** 3 * y + 3 * t * (1 - t) ** 2 * (y - 52) + 3 * t * t * (1 - t) * (y - 92) + t ** 3 * (y - 98)];
    const cl = (cx, cy, k) => path(`M${n(cx - 6 * k)},${n(cy + 4 * k)} C${n(cx - 7 * k)},${n(cy - 4 * k)} ${n(cx - 4 * k)},${n(cy - 8 * k)} ${n(cx)},${n(cy - 8 * k)} C${n(cx + 4 * k)},${n(cy - 8 * k)} ${n(cx + 7 * k)},${n(cy - 4 * k)} ${n(cx + 6 * k)},${n(cy + 4 * k)} L${n(cx + 3 * k)},${n(cy + 2 * k)} L${n(cx)},${n(cy + 5 * k)} L${n(cx - 3 * k)},${n(cy + 2 * k)} Z`, blanc, 3.5) + rond(cx - 2.4 * k, cy - 3 * k, 1.6 * k, '#fff');
    return path(`M${x - 2},${y} C${x - 26},${y - 30} ${x - 24},${y - 70} ${x - 14},${y - 94} C${x},${y - 70} ${x + 6},${y - 30} ${x - 2},${y} Z`, '#4FA65A', 5) + ligne(`M${x - 3},${y - 6} C${x - 12},${y - 34} ${x - 14},${y - 62} ${x - 13},${y - 84}`, 2.6, '#2F7F3E')
      + baton(`M${x},${y} C${x + 2},${y - 52} ${x + 16},${y - 92} ${x + 46},${y - 98}`, 3, '#7BC96F', 2.5)
      + [[.42, 1.15], [.56, 1.25], [.7, 1.3], [.84, 1.25], [.97, 1.1]].map(([t, k]) => { const [px, py] = P(t); return ligne(`M${n(px)},${n(py)} q4,3 4,${n(6 * k)}`, 2.4, '#3A8A4A') + cl(px + 4, py + 6 * k + 8 * k, k); }).join(''); };
  const TABLIER = 'M176,236 L224,236 L232,270 L252,326 Q200,340 148,326 L168,270 Z';
  const tablier = forme(TABLIER, vert, ligne('M178,280 q-6,20 -12,40 M222,280 q6,20 12,40', 3.5, vf) + ligne('M184,246 q-2,10 -1,20', 4, vc))
    + ligne('M160,266 H170 M230,266 H240', 5) + ligne('M176,238 L172,222 M224,238 L228,222', 5)
    + baton('M206,290 L214,272', 4, '#F7962B', 3) + circ(216, 268, 5, 'none', 4) + ligne('M194,296 q-6,-16 4,-22', 6, fuchsia) + ligne('M194,296 q-6,-16 4,-22', 2, '#fff', { opacity: .5 })
    + rect(180, 286, 42, 26, 6, vert, 4.5) + ligne('M184,293 h34', 3, vc, { 'stroke-dasharray': '4 4' });
  const HAUT = 'M160,226 Q200,210 240,226 L248,302 Q200,314 152,302 Z';
  const mx = 282, my = 214;
  return persoP({ peau: 3, cheveux: 'rien', penche: 5, ...SANS_BRAS,
    derriereTete: cheveux,
    tenue: { corps: forme('M150,298 L250,298 L262,330 Q200,344 138,330 Z', '#7E57C2', ligne('M170,304 l-6,24 M230,304 l6,24', 3, '#5E3FA0')) + forme(HAUT, rose, ligne('M168,236 q-4,30 -6,58', 3.5, rosF)) + path('M178,220 Q200,238 222,220', 'none', 5) + tablier },
    bas: jambe('M186,328 L185,342', p, 16) + jambe('M214,328 L215,342', p, 16),
    bottes: false, pieds: deuxSouliers(fuchsia, ligne('M-22,6 q8,-5 16,-2', 3, '#fff', { opacity: .6 })),
    visage: { yeux: 'clin', bouche: 'sourire' }, chapeau: calotte + fleurT(258, 104, 15, rose, rosF) + fe(276, 118, 70, 18),
    objet: bouquet + brasNu(164, 236, 150, 276, rose, p, -.9, .35, 14) + main(150, 276, p)
      + mug(mx + 2, my - 6) + brasNu(236, 236, mx, my, rose, p, -.5, .35, 14) + main(mx, my, p) + eclat(352, 150, 6, '#fff', 3) + eclat(262, 70, 5, '#fff', 3) }); });

// ───────────────────────── LE CHOCOLATIER ─────────────────────────
// Calot et tablier couleur chocolat (des coulures dessinées en haut de la bavette), belle moustache brune ;
// sur sa main, un plateau doré de chocolats (carrés, ronds, bruns et blancs) ; de l'autre main il en montre un, et se lèche les lèvres.
ami('chocolatier', () => { const p = PEAUX[2], choco = '#7A4A2A', chf = '#55301A', chc = '#A9714A', lait = '#B5784A', blanc = '#FBF3E4', creme = '#F3E3C8', or = '#F2C24B', orf = '#C9962A', orc = '#FCE9A6',
    brun = CHEVEUX.brun, rouge = '#E0393E', chemise = '#FDFBF7', cf = '#D8DEE8';
  const TABLIER = 'M174,232 L226,232 L232,268 L250,318 Q200,332 150,318 L168,268 Z';
  const coulure = 'M174,232 L226,232 L227,244 Q222,252 218,244 Q214,262 208,246 Q204,252 198,246 Q192,258 188,246 Q182,252 178,244 Q174,250 173,244 Z';
  const tablier = forme(TABLIER, choco, ligne('M154,310 Q200,326 246,310', 3.5, creme, { 'stroke-dasharray': '6 6' }) + ligne('M178,282 q-6,16 -10,30 M222,282 q6,16 10,30', 3.5, chf) + ligne('M190,262 q-2,8 -2,14', 4, chc))
    + tache(coulure, chf) + ligne('M160,266 H168 M232,266 H240', 5) + ligne('M174,234 L172,220 M226,234 L228,220', 5)
    + rect(184, 284, 32, 22, 6, choco, 4) + ligne('M188,291 h24', 3, creme, { 'stroke-dasharray': '4 4' });
  const chemiseC = forme(CORPS, chemise, ligne('M168,240 q-6,30 -8,56', 3.5, cf)) + path('M180,214 L200,234 L220,214 L212,210 L200,224 L188,210 Z', chemise, 5);
  // le calot crème posé de biais (le dessus creusé au milieu), son passepoil chocolat
  const CALOT = 'M128,112 L132,66 Q200,84 268,66 L272,112 Q200,98 128,112 Z';
  const FONDU = 'M118,124 L118,100 q5,8 10,0 q5,-6 10,0 q5,8 10,0 q5,-6 10,0 q5,8 10,0 q5,-6 10,0 q5,8 10,0 q5,-6 10,0 q5,8 10,0 q5,-6 10,0 q5,8 10,0 q5,-6 10,0 q5,8 10,0 q5,-6 10,0 q5,8 10,0 q5,-6 10,0 L282,124 Z';
  const calot = tourne(forme(CALOT, creme, tache(FONDU, choco) + ligne(FONDU.replace(' L282,124 Z', '').replace('M118,124 L118,100', 'M118,100'), 3) + ligne('M140,112 q8,-3 14,0 M200,110 q8,-3 14,0', 3, chc) + ligne('M142,74 Q160,80 182,80', 5, '#fff', { opacity: .7 })), -6, 200, 92);
  const moust = deux(() => path('M200,176 C192,166 176,164 166,170 C160,174 156,172 154,166 C148,174 152,186 166,186 C180,186 192,182 200,180 Z', brun, 5) + ligne('M190,172 q-10,-2 -18,2', 2.6, fonce(brun, .7)));
  // les chocolats (x, y : le milieu du dessus)
  const carre = (x, y, c, deco = '') => path(`M${x - 15},${y + 1} V${y + 10} H${x + 15} V${y + 1}`, fonce(c, .78), 4.5) + rect(x - 15, y - 12, 30, 16, 4, c, 4.5) + deco;
  const truffe = (x, y, c, deco = '') => circ(x, y, 14, c, 4.5) + deco + rond(x - 5, y - 5, 3.2, '#fff', { opacity: .55 });
  const PLAT = 'M146,246 H254 L274,292 H126 Z';
  const plateau = path('M126,292 V300 H274 V292', orf, 5) + forme(PLAT, or, tache('M153,252 H247 L262,286 H138 Z', orc) + ligne('M152,252 H218', 3.5, '#fff', { opacity: .8 }))
    + truffe(168, 258, blanc, ligne('M159,256 l5,5 l5,-5 l5,5', 2.6, choco)) + carre(200, 260, choco, ligne('M190,257 l10,4 l10,-4', 2.8, chc))
    + truffe(232, 258, lait, [[-4, -3], [4, 2], [0, 5], [5, -4], [-5, 4]].map(([a, b]) => rond(232 + a, 258 + b, 1.5, chf)).join(''))
    + carre(158, 282, blanc, rond(158, 278, 3.4, chf)) + truffe(200, 280, choco, ligne('M192,277 q8,-6 16,0', 3, blanc)) + carre(242, 282, lait, ligne('M232,278 h20', 2.8, creme));
  return persoP({ peau: 2, cheveux: 'cotes', couleur: brun, penche: -4, ...SANS_BRAS,
    tenue: { corps: chemiseC + tablier }, jambes: '#4A3A44', chaussures: '#3A2A22',
    visage: { yeux: 'joie', bouche: 'petit', db: 30 }, chapeau: calot,
    surVisage: moust + path('M206,192 q6,9 15,3 q0,-8 -7,-9 Z', '#F77E93', 3.5) + ligne('M190,190 q10,6 20,0', 4.5),
    objet: brasNu(164, 236, 130, 290, chemise, p, -.6, .5, 14, '#E8EDF4') + brasNu(236, 236, 270, 290, chemise, p, .6, .5, 14, '#E8EDF4') + plateau + main(130, 290, p) + main(270, 290, p)
      + eclat(298, 230, 6, '#fff', 3) + eclat(102, 226, 5, '#fff', 3) + coeur(298, 118, 9, '#E0393E', 4) + coeur(316, 92, 6, '#E0393E', 3.5) }); });

// ───────────────────────── LA CUISINIÈRE ─────────────────────────
// Grande toque plissée, veste blanche à double rangée de boutons, pantalon pied-de-poule, un torchon à carreaux à la taille ;
// elle souffle sur sa louche de soupe pour goûter (bouche en « o ») et tient de l'autre main sa casserole qui fume.
ami('cuisiniere', () => { const p = PEAUX[4], blanc = '#FDFBF7', bl = '#D5DCE8', bc = '#FFFFFF', noir = CHEVEUX.noir, bleu = '#3F7FD9', bf = '#2B5FB5', rouge = '#E0573A', rf = '#B03E26', rc = '#F59A7A',
    soupe = '#F29A3A', sf = '#D97A1E', inox = '#C9D2E0', inf = '#8A93A8', or = '#FFD23F', gris = '#3A3540';
  const TOQUE = 'M140,112 L144,72 C120,70 112,44 130,32 C138,14 166,12 176,24 C186,6 214,6 224,24 C234,12 262,14 270,32 C288,44 280,70 256,72 L260,112 Q200,100 140,112 Z';
  const toque = forme(TOQUE, blanc, ligne('M162,76 L160,108 M182,74 L181,104 M200,74 V102 M218,74 L219,104 M238,76 L240,108', 4, bl) + ligne('M150,56 Q156,40 170,36 M188,32 Q196,20 210,22 M234,36 Q246,38 254,50', 4, bl) + ligne('M136,44 Q140,30 154,26', 6, bc))
    + ligne('M144,72 Q200,62 256,72', 4);
  const VESTE = 'M156,224 Q200,208 244,224 L252,306 Q200,318 148,306 Z';
  const veste = forme(VESTE, blanc, ligne('M226,226 Q230,262 226,310', 4.5) + ligne('M170,238 q-6,30 -10,60', 3.5, bl) + pave(140, 296, 120, 20, 0, bl))
    + [246, 268, 290].map(y => circ(186, y, 4.5, gris, 3) + circ(214, y, 4.5, gris, 3)).join('')
    + path('M174,212 Q200,226 226,212 L228,226 Q200,240 172,226 Z', blanc, 5) + ligne('M174,222 Q200,236 226,222', 3, bleu)
    + rect(152, 296, 96, 10, 3, blanc, 4);
  // le torchon glissé à la ceinture
  const torchon = forme('M232,300 L252,298 L262,346 L236,350 Z', blanc, [306, 318, 330, 342].map(y => ligne(`M226,${y} H270`, 4, bleu)).join('') + [238, 248, 258].map(x => ligne(`M${x},296 V354`, 4, bleu, { opacity: .55 })).join(''));
  // le pantalon pied-de-poule (de petits damiers)
  const ppp = (x0) => { let s = ''; for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2 === 0) s += pave(x0 + i * 4.4, 300 + j * 4.4, 4.4, 4.4, 1, gris); return s; };
  const bas = forme('M168,302 h24 v44 h-24 Z', blanc, ppp(166)) + forme('M208,302 h24 v44 h-24 Z', blanc, ppp(206));
  // la louche (inox) pleine de soupe, et la casserole rouge qui fume
  const lx = 268, ly = 204;
  const louche = baton(`M${lx + 30},${ly + 52} Q${lx + 14},${ly + 22} ${lx + 4},${ly + 8}`, 6, inox, 3.5)
    + path(`M${lx - 18},${ly} Q${lx - 18},${ly + 20} ${lx},${ly + 20} Q${lx + 18},${ly + 20} ${lx + 18},${ly} Z`, inox, 5) + ell(lx, ly, 18, 6, soupe, 4.5) + ovale(lx - 5, ly - 1, 6, 2, '#FFC27A')
    + ligne(volute(lx - 6, ly - 10, 26, 1) + ' ' + volute(lx + 6, ly - 12, 30, -1), 4, '#fff');
  const cx = 74, cy = 270;
  const casserole = baton(`M${cx + 36},${cy + 4} L${cx + 62},${cy - 2}`, 8, gris, 3.5)
    + path(`M${cx - 38},${cy} L${cx - 34},${cy + 34} Q${cx - 32},${cy + 46} ${cx - 18},${cy + 46} L${cx + 18},${cy + 46} Q${cx + 32},${cy + 46} ${cx + 34},${cy + 34} L${cx + 38},${cy} Z`, rouge, 6)
    + ligne(`M${cx - 26},${cy + 12} q-2,14 2,26`, 5, rc) + ligne(`M${cx + 26},${cy + 14} q0,14 -4,24`, 4, rf)
    + ell(cx, cy, 40, 10, rouge, 6) + ovale(cx, cy + 1, 32, 6, soupe) + ovale(cx - 10, cy, 8, 2.2, '#FFC27A') + rond(cx + 12, cy + 2, 2.5, '#3FA65A') + rond(cx + 4, cy + 3, 2, '#E0393E')
    + vapeur(cx, cy - 14, 38, 15, 4.5);
  return persoP({ peau: 4, cheveux: 'cotes', couleur: noir, penche: 5, ...SANS_BRAS,
    tenue: { corps: veste + torchon }, bas, pieds: deuxSouliers(gris, ligne('M-22,6 q8,-5 16,-2', 3, '#fff', { opacity: .4 })),
    visage: { yeux: 'rond', bouche: 'o', db: 20 }, chapeau: toque,
    surVisage: circ(124, 176, 4, or, 3) + circ(276, 176, 4, or, 3),
    objet: casserole + manche(164, 236, cx + 58, cy - 2, blanc, .4, 15) + main(cx + 58, cy - 2, p)
      + manche(236, 236, lx + 32, ly + 54, blanc, -.6, 15) + louche + main(lx + 30, ly + 52, p) + eclat(320, 150, 6, '#fff', 3) }); });

// ───────────────────────── LA MENUISIÈRE ─────────────────────────
// Salopette en jean (le mètre pliant jaune dépasse de la poche), tee-shirt lilas, queue de cheval rousse et un crayon
// coincé derrière l'oreille ; une planche de bois sous le bras, sa scie tenue tranquillement vers le sol ; des copeaux tout bouclés.
ami('menuisiere', () => { const p = PEAUX[0], roux = CHEVEUX.roux, rxf = '#B5561A', jean = '#4F7FC8', jf = '#35609E', jc = '#8DB4EE', lilas = '#B79AE0', lf = '#8E6FC4', laiton = '#F2C24B',
    bois = '#F2D49B', boisF = '#C99A5A', boisC = '#FBE9C4', manchon = '#E0573A', mf = '#A83A24', acier = '#DDE4EE', acF = '#9AA6B8', botte = '#8A5A34', jaune = '#FFD23F', rose = '#F27CA8', vert = '#3FB56A';
  const tshirt = forme(CORPS, lilas, ligne('M168,236 q-4,20 -6,40', 3.5, lf)) + path('M180,218 Q200,236 220,218', 'none', 5);
  const SALOP = 'M172,246 L228,246 L231,274 L247,276 L250,306 Q200,318 150,306 L153,276 L169,274 Z';
  const salop = forme(SALOP, jean, ligne('M176,252 h48 M174,278 h-18 M226,278 h18', 3, jc, { 'stroke-dasharray': '4 4' }) + ligne('M200,290 V312', 3.5, jf) + ligne('M160,284 q-2,12 -2,20', 4, jc))
    + rect(186, 256, 28, 18, 4, jean, 3.5) + ligne('M189,262 h22', 2.6, jc, { 'stroke-dasharray': '3 3' }) + rect(196, 252, 4, 12, 1, jaune, 2.5)
    // le mètre pliant qui dépasse de la poche de côté
    + tourne(rect(232, 258, 10, 30, 2, jaune, 3.5) + ligne('M234,264 h6 M234,270 h4 M234,276 h6 M234,282 h4', 2, T), 14, 237, 284)
    + path('M226,280 L248,280 L249,298 L228,298 Z', jean, 3.5) + ligne('M229,286 h18', 2.6, jc, { 'stroke-dasharray': '3 3' });
  const bretelles = deux(() => ligne('M178,250 L172,222', 14) + ligne('M178,250 L172,222', 7, jean) + rect(169, 242, 16, 12, 3, laiton, 3.5) + rond(177, 248, 2, T));
  // la planche (elle passe sous le bras, derrière le corps) et la scie égoïne, la lame vers le sol
  const planche = path('M48,282 L200,252 L201,262 L49,292 Z', boisF, 5) + forme('M44,262 L196,232 L200,252 L48,282 Z', bois, ligne('M56,268 Q110,254 190,240 M60,276 Q120,262 192,248', 3, boisF) + ovale(98, 262, 6, 3.5, boisF) + ovale(98, 262, 2.4, 1.4, '#9A6A3A'))
    + forme('M44,262 L49,292 L41,294 L36,264 Z', boisC, ligne('M39,270 l5,-1 M40,277 l5,-1 M41,285 l5,-1', 2, boisF));
  const SCIE = 'M2,-15 L84,-7 L84,7 L2,15 Z';
  const dents = 'M3,15 ' + [...Array(11)].map((_, i) => `L${n(3 + i * 7.3 + 3.6)},${n(15 - (i + .5) * .7 + 5)} L${n(3 + (i + 1) * 7.3)},${n(15 - (i + 1) * .7)}`).join(' ');
  const scie = g(path(dents, acier, 2.5) + forme(SCIE, acier, ligne('M8,-9 L80,-3', 4, '#fff', { opacity: .9 }) + ligne('M54,2 h22', 2.5, acF)) + rond(76, -1, 2.6, acF)
    + path('M-34,-20 Q-40,2 -30,24 L6,20 L6,-20 Z M-24,-10 Q-26,2 -20,12 L-6,10 L-6,-10 Z', manchon, 5, { 'fill-rule': 'evenodd' }) + ligne('M-30,-14 q-3,10 -1,20', 3, '#F4927A') + rond(0, -10, 3, laiton) + rond(0, 10, 3, laiton),
    'translate(285 280) rotate(48)');
  const copeau = (x, y, k = 1, a = 0) => place(baton('M0,0 q10,-14 20,-4 q6,8 -2,12 q-8,2 -8,-6 q2,-6 8,-4', 4.5, boisC, 3), x, y, k, a);
  // le crayon, coincé entre l'oreille et la tête
  const crayon = tourne(rect(88, 142, 52, 10, 3, jaune, 3.5) + ligne('M92,147 h44', 2, '#E5A91C') + rect(84, 142, 9, 10, 3, rose, 3.5) + rect(92, 142, 4, 10, 0, acier, 2.5), 12, 112, 147);
  const pied = (sens) => soulier(200 - sens * 20, 341, botte, sens, 0, 1, ligne('M-14,3 l6,4 M-8,1 l6,4', 2.6, '#E8C08A') + pave(-32, 19, 48, 5, 2, '#4A2E1C'));
  return persoP({ peau: 0, cheveux: 'queue', couleur: roux, penche: -4, ...SANS_BRAS,
    oreilles: crayon,
    tenue: { corps: tshirt + salop }, surCorps: bretelles,
    bas: [-1, 1].map(s => forme(`M${s < 0 ? 168 : 208},300 h24 v42 h-24 Z`, jean, pave(s < 0 ? 164 : 204, 328, 32, 14, 0, jc) + ligne(`M${s < 0 ? 164 : 204},328 h32`, 3.5))).join(''),
    pieds: pied(1) + pied(-1),
    chapeau: path(bosses(281, 112, 9, 11, 7, .7), vert, 4),
    visage: { bouche: 'sourire' },
    surVisage: [[158, 176], [166, 184], [174, 176], [226, 176], [234, 184], [242, 176]].map(([x, y]) => rond(x, y, 2.4, '#E0905E')).join(''),
    objetDerriere: planche,
    objet: brasNu(164, 236, 140, 288, lilas, p, -.7, .32, 14) + main(140, 288, p)
      + brasNu(236, 236, 277, 271, lilas, p, .35, .32, 14) + scie + main(277, 271, p)
      + copeau(116, 348, 1, -10) + copeau(258, 350, .85, 20) + copeau(90, 356, .7, 10) }); });

// ───────────────────────── LE PLOMBIER ─────────────────────────
// Casquette et combinaison de travail vertes (bandes réfléchissantes, fermeture éclair, ceinture et sacoche à outils) ;
// une grosse clé à molette dans une main, dans l'autre un bout de tuyau de cuivre coudé d'où tombent deux gouttes.
ami('plombier', () => { const p = PEAUX[3], vert = '#3DA35D', vf = '#2A7A44', vc = '#7FD08F', noir = CHEVEUX.noir, acier = '#C9D2E0', acF = '#8A93A8', acC = '#EEF2F8', cuivre = '#E0894A', cuF = '#B5632A', cuC = '#F7B98A',
    eau = '#7FD0F5', jaune = '#FFD23F', gris = '#3A3540', cuir = '#8A5A34', argent = '#E3E9F2';
  const reflet_ = (x, y, l) => pave(x, y, l, 9, 0, argent) + ligne(`M${x},${y} h${l} M${x},${y + 9} h${l}`, 3, jaune);
  const combi = forme(CORPS, vert, ligne('M168,236 q-4,24 -6,46', 3.5, vf) + ligne('M232,236 q4,24 6,46', 3.5, vf) + reflet_(140, 262, 120) + ligne('M150,242 q4,-8 12,-10', 5, vc))
    + ligne('M200,228 V300', 4) + ligne('M200,232 V256', 2.6, acF, { 'stroke-dasharray': '2 3' }) + rect(196, 240, 8, 12, 2, acier, 2.5)
    + rect(212, 238, 22, 18, 3, vert, 3.5) + ligne('M216,238 v-6', 4, '#E0393E')
    + path('M178,214 L200,232 L222,214 L214,208 L200,222 L186,208 Z', vf, 5)
    + pave(150, 284, 100, 11, 0, gris) + ligne('M150,284 h100 M150,295 h100', 3.5) + rect(190, 281, 20, 17, 3, acier, 3.5)
    + rect(152, 286, 26, 26, 5, cuir, 4) + ligne('M156,294 h18', 2.6, '#C9A06A') + rect(158, 274, 5, 14, 1, jaune, 2.5);
  const jambes = [-1, 1].map(s => forme(`M${s < 0 ? 168 : 208},298 h24 v46 h-24 Z`, vert, reflet_(s < 0 ? 164 : 204, 322, 32) + ligne(`M${s < 0 ? 176 : 216},302 v16`, 3, vf))).join('');
  const casquette = path('M122,124 C112,66 160,48 200,48 C240,48 288,66 278,124 Q200,106 122,124 Z', vert) + ligne('M200,52 V110 M164,58 Q150,84 150,112 M236,58 Q250,84 250,112', 3.5, vf)
    + circ(200, 50, 6, vert, 4) + ligne('M142,84 Q152,64 176,56', 7, '#fff', { opacity: .35 })
    + path('M124,122 Q200,104 276,122 Q292,142 262,142 Q200,126 138,142 Q108,142 124,122 Z', vf, 7) + ligne('M136,131 Q200,114 264,131', 3, '#1F5A32');
  // la clé à molette (le manche dans la main, la tête en haut), un peu penchée
  const cle = g(rect(-8, -96, 16, 124, 8, acier, 5) + ligne('M-2,-86 V14', 4, acC) + circ(0, 18, 4.5, '#3A3540', 0) + ligne('M-6,-62 h12 M-6,-54 h12', 2.5, acF)
    + path('M-10,-92 L-24,-104 Q-30,-126 -12,-136 L-8,-118 L10,-118 L12,-136 Q30,-128 26,-106 L12,-92 Z', acier, 5) + ligne('M-20,-110 q-2,-12 6,-20', 3, acC)
    + rect(-8, -106, 18, 9, 3, acF, 3) + ligne('M-4,-106 v9 M0,-106 v9 M4,-106 v9', 1.8, '#5A6270'), 'translate(292 270) rotate(16)');
  // le tuyau de cuivre coudé, ses deux raccords, et l'eau qui goutte
  const tx = 74;
  const tuyau_ = baton(`M134,262 H${tx + 14} Q${tx},262 ${tx},276 V300`, 16, cuivre, 5) + ligne(`M130,257 H${tx + 14} Q${tx - 5},257 ${tx - 5},276 V296`, 3.5, cuC)
    + rect(126, 250, 12, 24, 3, cuF, 4) + rect(tx - 12, 292, 24, 12, 3, cuF, 4) + ell(tx, 305, 9, 3.2, '#5A3A22', 3)
    + goutte(tx, 324, 5.5) + goutte(tx + 3, 348, 4.5);
  return persoP({ peau: 3, cheveux: 'cotes', couleur: noir, penche: 4, ...SANS_BRAS,
    tenue: { corps: combi }, bas: jambes,
    pieds: deux(() => path('M163,338 h29 q8,0 8,9 v8 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-15 Z', gris) + pave(150, 358, 50, 5, 2, '#1F1A1E') + ligne('M170,344 l8,-4', 3, '#77728A')),
    visage: { bouche: 'dents' }, chapeau: casquette,
    objet: tuyau_ + manche(164, 236, 118, 266, vert, -.3, 15) + bande(164, 236, 118, 266, vf, -.3, 15, 44, 6) + main(118, 266, p)
      + cle + manche(236, 236, 284, 272, vert, .3, 15) + bande(236, 236, 284, 272, vf, .3, 15, 46, 6) + main(284, 272, p) + eclat(320, 130, 6, '#fff', 3) }); });

// ───────────────────────── L'ÉLECTRICIENNE ─────────────────────────
// Casque de chantier bleu, deux tresses, gilet orange à bandes réfléchissantes, ceinture à outils (la pince, le rouleau
// de fil rouge) ; elle lève bien haut l'ampoule qui s'allume, et tient son tournevis de l'autre main.
ami('electricienne', () => { const p = PEAUX[2], bleu = '#3F7FD9', bf = '#2B5FB5', bc = '#8DB8F7', orange = '#F7802B', of = '#C95E14', oc = '#FFB070', marine = '#2F3E63', mc = '#4A5C8E',
    argent = '#E3E9F2', jaune = '#FFE45C', jf = '#F2B84B', cuir = '#8A5A34', cf = '#5E3A1E', rouge = '#E0393E', gris = '#3A3540', acier = '#C9D2E0', brun = '#4A2A1C';
  const tshirt = forme(CORPS, marine, ligne('M168,236 q-4,24 -6,46', 3.5, mc));
  const panneau = (s) => forme(s < 0 ? 'M160,226 Q176,218 190,222 L188,304 Q166,306 152,302 Z' : 'M240,226 Q224,218 210,222 L212,304 Q234,306 248,302 Z', orange,
      pave(140, 258, 120, 10, 0, argent) + pave(140, 280, 120, 10, 0, argent) + ligne('M140,258 h120 M140,268 h120 M140,280 h120 M140,290 h120', 2.6, of));
  const gilet = panneau(-1) + panneau(1) + rect(214, 236, 20, 14, 3, orange, 3.5) + rect(219, 226, 4, 14, 1, '#E0393E', 2);
  // la ceinture à outils : la sacoche, la pince, le rouleau de fil
  const ceinture = pave(150, 292, 100, 11, 0, cuir) + ligne('M150,292 h100 M150,303 h100', 3.5) + rect(190, 289, 20, 17, 3, acier, 3.5)
    + tourne(ligne('M232,300 l-6,-26 M238,300 l4,-26', 9, T) + ligne('M232,300 l-6,-26 M238,300 l4,-26', 4, rouge), 0, 0, 0) + rect(222, 294, 30, 26, 5, cuir, 4) + ligne('M226,302 h22', 2.6, '#C9A06A')
    + circ(160, 314, 13, 'none', 9) + circ(160, 314, 13, 'none', 4, { stroke: rouge }) + circ(160, 314, 6, 'none', 3.5, { stroke: rouge }) + ligne('M160,301 V296', 4);
  const casque = forme('M118,120 C110,58 160,40 200,40 C240,40 290,58 282,120 Z', bleu, ligne('M140,72 Q160,52 190,46', 8, '#fff', { opacity: .4 }) + ligne('M150,112 Q148,80 160,62 M250,112 Q252,80 240,62', 3.5, bf))
    + path('M186,42 Q200,38 214,42 L216,118 H184 Z', bc, 5)
    + path('M104,116 h192 q10,0 10,9 q0,10 -10,10 h-192 q-10,0 -10,-10 q0,-9 10,-9 Z', bleu, 6) + ligne('M108,125 h184', 3, bf);
  // l'ampoule allumée (la main tient le culot), son halo et ses rayons
  const ampoule = (x, y) => { const R = [-160, -125, -90, -55, -20, 15, 165].map(a => { const r = a * Math.PI / 180; return `M${n(x + 32 * Math.cos(r))},${n(y - 42 + 32 * Math.sin(r))} L${n(x + 44 * Math.cos(r))},${n(y - 42 + 44 * Math.sin(r))}`; }).join(' ');
    return rond(x, y - 42, 40, '#FFF6B8', { opacity: .6 }) + baton(R, 4.5, jaune, 2.8)
      + path(`M${x - 22},${y - 42} a22,22 0 1 1 44,0 q0,12 -9,21 v7 h-26 v-7 q-9,-9 -9,-21 Z`, jaune, 5) + rond(x, y - 40, 11, '#FFF9D8') + eclat(x, y - 40, 9, '#fff', 2.5)
      + ligne(`M${x - 13},${y - 50} q2,-10 10,-12`, 4, '#fff') + rect(x - 13, y - 15, 26, 16, 4, acier, 4.5) + ligne(`M${x - 13},${y - 10} h26 M${x - 13},${y - 5} h26`, 2.4, '#8A93A8') + path(`M${x - 6},${y + 1} h12 l-3,6 h-6 Z`, gris, 3); };
  const tournevis = g(rect(-7, -16, 14, 34, 6, jaune, 4.5) + ligne('M-3,-10 v22 M3,-10 v22', 2.4, jf) + rect(-7, -22, 14, 8, 3, rouge, 4) + baton('M0,-22 V-62', 3.5, acier, 3) + path('M-4,-60 h8 l-2,8 h-4 Z', acier, 3), 'translate(118 248) rotate(-24)');
  const mx = 288, my = 168;
  return persoP({ peau: 2, cheveux: 'tresses', couleur: brun, penche: 5, ...SANS_BRAS,
    derriereTete: circ(118, 290, 6, jaune, 3.5) + circ(282, 290, 6, jaune, 3.5),
    tenue: { corps: tshirt + gilet + ceinture }, jambes: marine, chaussures: cuir,
    pieds: deux(() => path('M163,338 h29 q8,0 8,9 v8 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-15 Z', cuir) + pave(150, 358, 50, 5, 2, '#4A2E1C') + ligne('M170,344 l8,-4 M174,350 l8,-4', 3, '#E8C08A')),
    visage: { yeux: 'cils', bouche: 'grand' }, chapeau: casque,
    objet: brasNu(164, 236, 124, 258, marine, p, -.4, .4, 14) + tournevis + main(124, 258, p)
      + brasNu(236, 236, mx, my, marine, p, -.35, .35, 14) + ampoule(mx, my - 4) + main(mx, my, p) + eclat(342, 104, 6, '#fff', 3) + eclat(236, 74, 5, '#fff', 3) }); });

// ───────────────────────── LA COUTURIÈRE ─────────────────────────
// Robe turquoise à col blanc, carré blond et bandeau à nœud ; le mètre ruban jaune autour du cou, la pelote d'épingles
// (une petite tomate) au poignet ; elle tient un coupon de tissu rose à pois et lève son aiguille au long fil rouge, en tirant la langue.
ami('couturiere', () => { const p = PEAUX[1], turq = '#2BB3A8', tf = '#1A8A82', tc = '#7FDCD4', blond = '#F9DE8E', blf = '#D9AE4A', blanc = '#FDFBF7', rose = '#F27CA8', rf = '#D0588A',
    jaune = '#FFD23F', jf = '#E5A91C', rouge = '#E0393E', rgf = '#B52A30', vert = '#3FB56A', acier = '#C9D2E0', violet = '#7E57C2';
  const ROBE = 'M162,226 Q200,210 238,226 L266,320 Q200,338 134,320 Z';
  const robe = forme(ROBE, turq, ligne('M174,240 q-8,40 -20,74 M226,240 q8,40 20,74 M200,262 V330', 3.5, tf) + ligne('M170,236 q-4,12 -6,24', 5, tc) + ligne('M140,312 Q200,330 260,312', 4, blanc, { 'stroke-dasharray': '7 6' }))
    + deux(() => path('M200,224 Q186,236 172,232 Q168,224 176,216 Q190,220 200,224 Z', blanc, 4.5)) + [248, 268].map(y => circ(200, y, 4, blanc, 3)).join('');
  // le mètre ruban, autour du cou (les petites graduations, les bouts de métal)
  const ruban = (d) => ligne(d, 15, T) + ligne(d, 9, jaune) + ligne(d, 5, T, { 'stroke-dasharray': '1.8 6', 'stroke-linecap': 'butt' });
  const metre = ruban('M180,220 Q168,256 176,300') + ruban('M220,220 Q234,248 226,288') + rect(170, 298, 13, 9, 2, acier, 3.5) + rect(220, 286, 13, 9, 2, acier, 3.5);
  const bandeau = path('M122,128 Q200,72 278,128', 'none', 15) + path('M122,128 Q200,72 278,128', 'none', 8, { stroke: violet })
    + path('M246,96 q14,-22 30,-12 q-6,18 -30,12 Z', violet, 4) + path('M246,96 q24,-2 28,16 q-18,6 -28,-16 Z', violet, 4) + circ(246, 96, 5.5, violet, 3.5);
  // le coupon de tissu rose à pois, qui pend de sa main
  const TISSU = 'M92,262 Q118,252 146,262 L152,334 Q140,342 130,332 Q120,344 108,334 Q96,342 88,330 Z';
  const tissu = forme(TISSU, rose, [[100, 276], [122, 270], [140, 280], [108, 300], [132, 298], [116, 318], [142, 318], [98, 322]].map(([x, y]) => rond(x, y, 4.2, blanc)).join('')
      + ligne('M112,266 q-4,30 2,62 M132,266 q4,30 6,62', 3.5, rf));
  // la pelote d'épingles au poignet : une tomate, ses épingles à tête de couleur
  const pelote = (x, y) => ligne(`M${x - 10},${y + 8} q10,6 20,0`, 6, '#33272B') + [[-8, -6, '#5C8DF0', -30], [0, -9, jaune, 0], [8, -6, blanc, 30], [11, 1, violet, 70]].map(([a, b, c, r]) => tourne(ligne(`M${x + a},${y + b + 4} v-9`, 2.2, '#8A93A8') + circ(x + a, y + b - 6, 3.2, c, 2.5), r, x + a, y + b + 4)).join('')
    + ell(x, y, 14, 11, rouge, 4.5) + ligne(`M${x - 6},${y - 10} q-3,10 0,20 M${x + 6},${y - 10} q3,10 0,20`, 2.4, rgf) + path(`M${x},${y - 12} l-7,-3 l5,6 l-6,3 l8,0 l0,6 l3,-6 l6,1 l-4,-5 l5,-4 Z`, vert, 2.5) + rond(x - 6, y - 3, 2.4, '#fff', { opacity: .6 });
  // l'aiguille levée, et son long fil rouge qui ondule
  const mx = 286, my = 204;
  const aiguille = baton(`M${mx + 2},${my - 4} L${mx + 18},${my - 70}`, 3, acier, 2) + ell(mx + 17, my - 64, 1.6, 4, 'none', 1.6) + rond(mx + 14, my - 50, 1.4, '#fff')
    + ligne(`M${mx + 17},${my - 64} C${mx + 44},${my - 82} ${mx + 58},${my - 48} ${mx + 40},${my - 34} C${mx + 22},${my - 20} ${mx + 44},${my - 2} ${mx + 56},${my + 10} C${mx + 66},${my + 22} ${mx + 52},${my + 40} ${mx + 40},${my + 44}`, 3.5, rouge);
  return persoP({ peau: 1, cheveux: 'carre', couleur: blond, penche: 6, ...SANS_BRAS, sansVisage: true,
    tenue: { robe: true, corps: robe }, surCorps: metre,
    bas: jambe('M186,326 L185,342', p, 16) + jambe('M214,326 L215,342', p, 16),
    pieds: deuxSouliers(rouge, circ(4, 3, 3.5, blanc, 2.5)),
    surVisage: yeux(200, 158, 30, 9.5, 'cils') + joues(200, 177, 47) + langue(200, 182, 1),
    chapeau: ligne('M150,124 q14,-8 30,-6 M224,118 q14,0 26,8', 3, blf) + bandeau,
    objet: tissu + brasNu(164, 236, 120, 262, turq, p, -.3, .55, 14, blanc) + pelote(134, 246) + main(120, 262, p)
      + brasNu(236, 236, mx, my, turq, p, -.4, .5, 14, blanc) + aiguille + main(mx, my, p) + eclat(318, 116, 6, '#fff', 3) }); });

// ───────────────────────── LE CORDONNIER ─────────────────────────
// Un vieux monsieur au crâne tout rond (couronne de cheveux gris, gros sourcils), petites lunettes dorées sur le nez,
// tablier de cuir cousu et riveté (l'alêne et le crayon dans la poche) ; il montre une bottine rouge comme neuve et tient son petit marteau.
ami('cordonnier', () => { const p = PEAUX[0], gris = '#D5D8E0', gf = '#A3A8B6', cuir = '#9A6438', cuf = '#6E4424', cuc = '#D9A46E', bleu = '#8EC5F0', blf = '#5A9AD0', or = '#D9A43A',
    acier = '#C9D2E0', acF = '#8A93A8', bois = '#D9A05B', boisF = '#9A6430', rouge = '#D8443A', rgf = '#A82E26', rgc = '#F27A6A', noir = '#3A3540', creme = '#F3E3C8', cuivre = '#E0894A';
  const chemise = forme(CORPS, bleu, ligne('M168,236 q-4,24 -6,46 M232,236 q4,24 6,46', 3.5, blf)) + path('M178,214 L200,234 L222,214 L214,208 L200,224 L186,208 Z', bleu, 5);
  const TABLIER = 'M168,230 L232,230 L238,266 L256,328 Q200,342 144,328 L162,266 Z';
  const tablier = forme(TABLIER, cuir, ligne('M174,238 L226,238 L231,268 L246,320 Q200,332 154,320 L169,268 Z', 3, cuc, { 'stroke-dasharray': '5 5' }) + ligne('M184,280 q-6,20 -12,40 M216,280 q6,20 12,40', 3.5, cuf) + ligne('M180,246 q-3,12 -3,22', 5, cuc))
    + ligne('M160,268 H164 M236,268 H240', 5) + ligne('M168,232 L176,214 M232,232 L224,214', 6) + ligne('M168,232 L176,214 M232,232 L224,214', 2.5, cuir)
    + [[174, 238], [226, 238], [168, 268], [232, 268]].map(([x, y]) => circ(x, y, 3.6, cuivre, 2.5)).join('')
    + baton('M190,290 L186,266', 4, bois, 3) + baton('M186,266 L184,256', 1.6, acier, 2) + baton('M210,290 L214,264', 3.5, '#FFD23F', 3) + path('M212,264 l2,-8 l3,8 Z', '#F3D6A6', 2.5)
    + rect(180, 282, 40, 24, 5, cuir, 4) + ligne('M184,289 h32', 2.6, cuc, { 'stroke-dasharray': '4 4' });
  // les sourcils broussailleux, les lunettes rondes posées sur le nez, la couronne de cheveux
  const sourcils = deux(() => path('M154,140 Q160,128 172,130 Q180,128 186,136 Q178,140 170,138 Q162,142 154,140 Z', gris, 3.5));
  const lun = deux(() => circ(171, 164, 15, '#fff', 4, { 'fill-opacity': .3, stroke: or }) + ligne('M163,156 q4,-4 9,-4', 2.6, '#fff', { opacity: .9 }) + ligne('M156,162 L127,156', 3.5, or)) + ligne('M186,163 q14,-7 28,0', 3.5, or);
  const crane = ligne('M150,86 Q170,74 196,72', 7, '#fff', { opacity: .55 }) + ligne('M188,86 q8,-10 22,-8 M198,92 q10,-8 22,-4', 3, gf);
  // la bottine rouge, comme neuve (sa semelle, son talon, ses lacets)
  const bottine = place(path('M-44,16 H38 Q44,16 44,22 V26 H-44 Q-50,26 -50,20 Q-50,16 -44,16 Z', '#5A3A22', 4.5) + rect(18, 22, 24, 10, 2, '#4A2E1C', 4)
      + forme('M-46,16 Q-52,-6 -26,-10 L2,-14 L6,-46 L38,-46 L40,16 Z', rouge, ligne('M-34,-2 Q-20,-10 -4,-10', 4, rgc) + ligne('M6,-46 V16', 3, rgf) + ligne('M-40,8 h76', 2.6, rgf, { 'stroke-dasharray': '4 4' }))
      + rect(4, -50, 36, 9, 3, rgf, 4) + ligne('M10,-38 L22,-30 M22,-38 L10,-30 M10,-28 L22,-20 M22,-28 L10,-20 M10,-18 L22,-10', 2.6, creme) + [[10, -38], [10, -28], [10, -18], [22, -38], [22, -28]].map(([x, y]) => rond(x, y, 1.8, T)).join('')
      + eclat(-30, -24, 5, '#fff', 2.5), 106, 240);
  // le petit marteau de cordonnier
  const marteau = g(baton('M0,20 L0,-48', 6, bois, 3.5) + ligne('M-1,-40 V10', 2, '#F2C890') + rect(-18, -60, 40, 14, 4, acier, 4.5) + rect(18, -62, 8, 18, 3, acier, 4) + ligne('M-12,-56 h20', 2.5, '#fff', { opacity: .8 }), 'translate(286 236) rotate(14)');
  return persoP({ peau: 0, cheveux: 'cotes', couleur: gris, penche: -5, ...SANS_BRAS,
    tenue: { corps: chemise + tablier }, jambes: '#4A4658', chaussures: noir,
    pieds: deuxSouliers(noir, ligne('M-24,4 q8,-4 16,-2', 3, '#fff', { opacity: .55 })),
    visage: { bouche: 'sourire', db: 24 }, surVisage: crane + sourcils + lun,
    objet: bottine + brasNu(164, 236, 120, 262, bleu, p, -.35, .45, 14, '#C6E2F8') + main(120, 262, p)
      + brasNu(236, 236, 286, 238, bleu, p, -.5, .45, 14, '#C6E2F8') + marteau + main(286, 238, p) + eclat(326, 168, 6, '#fff', 3) }); });

// ───────────────────────── LA VIGNERONNE ─────────────────────────
// C'est les vendanges : chapeau de toile, cheveux tout frisés, chemise à carreaux rouges, bottes vertes ; sur son dos, la hotte
// d'osier pleine de raisin ; d'une main elle lève une belle grappe violette, de l'autre elle tient son sécateur, fermé.
ami('vigneronne', () => { const p = PEAUX[4], noir = '#2E2226', nc = '#54434A', toile = '#EAD9AE', tf = '#C4AC76', tc = '#F7EDD2', vert = '#4E9A3A', vf = '#2F6E22', vc = '#8CCB6E',
    rouge = '#E0393E', rose = '#FCE6E6', osier = '#D29B57', of = '#9A6430', oc = '#F0C88A', raisin = '#7A3FA0', rf = '#55267A', rc = '#B07AD6', kaki = '#8C8460', kf = '#6A6444', botte = '#3FA65A', bof = '#2A7A40', acier = '#DDE4EE';
  const chemise = forme(CORPS, rose, [160, 176, 192, 208, 224, 240].map(x => ligne(`M${x},210 V320`, 8, rouge, { opacity: .55 })).join('') + [232, 248, 264, 280, 296].map(y => ligne(`M140,${y} H260`, 8, rouge, { opacity: .55 })).join(''))
    + path('M178,214 L200,234 L222,214 L214,208 L200,224 L186,208 Z', rose, 5) + ligne('M200,232 V302', 3.5);
  const bretelles = deux(() => ligne('M176,222 Q170,262 176,300', 14) + ligne('M176,222 Q170,262 176,300', 7, of) + ligne('M176,232 q-3,12 -3,22', 2.4, oc));
  // une grappe de raisin (x, y : la queue en haut) ; une feuille de vigne
  const grain = (x, y, r = 8.5) => circ(x, y, r, raisin, 4) + rond(x - r * .35, y - r * .35, r * .28, '#fff', { opacity: .55 });
  const grappe = (x, y, k = 1) => place([[0, 14], [-9, 22], [9, 22], [-17, 32], [0, 31], [17, 32], [-9, 41], [9, 41], [0, 50], [-16, 49], [16, 48], [-6, 59], [7, 59], [0, 68]].map(([a, b]) => grain(a, b)).join('')
    + baton('M0,8 Q2,0 -4,-8', 3, '#8A5A2E', 2.5) + ligne('M-2,-2 q10,-10 18,-2', 2.6, '#8A5A2E'), x, y, k);
  const feuille = (x, y, k = 1, a = 0) => place(path('M0,0 C-8,-6 -22,-4 -24,-16 C-16,-18 -16,-26 -8,-26 C-8,-34 0,-38 4,-32 C8,-38 18,-34 16,-24 C24,-24 26,-14 18,-12 C20,-2 8,2 0,0 Z', vert, 4) + ligne('M0,0 L-2,-28 M0,-6 L-16,-14 M0,-8 L14,-18', 2.4, vf), x, y, k, a);
  // la hotte d'osier, sur le dos, pleine de raisin
  const HOTTE = 'M112,190 L288,190 L266,300 Q200,312 134,300 Z';
  const hotte = feuille(286, 180, 1, 40) + feuille(266, 174, .8, 10) + feuille(118, 176, .9, -40) + grappe(108, 148, .82) + grappe(136, 158, .72) + grappe(276, 168, .6)
    + forme(HOTTE, osier, [206, 224, 242, 260, 278, 296].map(y => ligne(`M100,${y} Q200,${y + 6} 300,${y}`, 3.5, of)).join('') + [140, 170, 200, 230, 260].map(x => ligne(`M${x},190 L${200 + (x - 200) * .8},310`, 3, oc)).join(''))
    + rect(104, 182, 192, 16, 8, osier, 5) + ligne('M112,190 h176', 3, of, { 'stroke-dasharray': '6 5' });
  const chapeau = ell(200, 112, 118, 22, toile) + ligne('M96,114 Q200,140 304,114', 3, tf, { 'stroke-dasharray': '6 6' }) + ligne('M112,108 Q200,126 288,108', 3, tf, { 'stroke-dasharray': '6 6' })
    + forme('M138,110 C134,66 164,50 200,50 C236,50 266,66 262,110 Z', toile, ligne('M200,52 V96 M168,58 Q156,78 156,100 M232,58 Q244,78 244,100', 3, tf) + ligne('M150,90 Q154,68 176,58', 6, tc))
    + path('M140,92 Q200,102 260,92 L262,110 Q200,120 138,110 Z', vert, 5) + feuille(244, 104, .55, 20) + grain(226, 104, 5.5) + grain(232, 112, 5);
  // le sécateur, fermé, la pointe vers le haut (les deux poignées rouges dans la main, le ressort, les lames d'acier)
  const secateur = g(path('M-4,0 C-14,-10 -16,-30 -10,-46 L-4,-46 C-8,-30 -4,-14 4,-4 Z', '#C8302E', 4.5) + path('M4,0 C14,-10 18,-30 12,-46 L6,-46 C10,-30 6,-14 -4,-4 Z', rouge, 4.5)
    + ligne('M-6,-30 q6,-6 12,0', 3, '#FFD23F')
    + path('M-8,-46 C-14,-64 -8,-82 4,-90 C2,-74 4,-58 2,-46 Z', '#DDE4EE', 4.5) + path('M8,-46 C14,-58 12,-70 4,-76 L0,-48 Z', '#B4C1D6', 4) + circ(2, -48, 4.5, '#FFD23F', 3) + ligne('M-4,-58 q0,-12 4,-20', 2.6, '#fff'), 'translate(118 300) rotate(-12)');
  const mx = 284, my = 196;
  return persoP({ peau: 4, cheveux: 'rien', penche: -5, ...SANS_BRAS,
    derriereTete: forme(bosses(200, 168, 96, 62, 15, .62, .1), noir, ligne('M112,170 a8,8 0 1 1 10,8 M288,170 a8,8 0 1 0 -10,8 M126,206 a7,7 0 1 1 9,6 M274,206 a7,7 0 1 0 -9,6', 3.5, nc)),
    derriere: hotte,
    tenue: { corps: chemise }, surCorps: bretelles,
    bas: [-1, 1].map(s => forme(`M${s < 0 ? 168 : 208},298 h24 v30 h-24 Z`, kaki, ligne(`M${s < 0 ? 180 : 220},302 v20`, 3, kf))).join(''),
    pieds: deux(() => rect(166, 318, 30, 28, 7, botte) + ligne('M172,326 h18', 3.5, bof) + path('M163,338 h29 q8,0 8,9 v8 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-15 Z', botte) + pave(150, 358, 50, 5, 2, bof) + ligne('M168,330 v10', 4, '#8CDB9A', { opacity: .7 })),
    visage: { yeux: 'clin', bouche: 'grand' },
    surVisage: path('M124,150 C120,126 134,112 150,108 C148,124 138,140 124,150 Z M276,150 C280,126 266,112 250,108 C252,124 262,140 276,150 Z', noir, 4.5),
    chapeau,
    objet: brasNu(164, 236, 122, 276, rose, p, -.3, .5, 14, '#F7C4C4') + secateur + main(122, 276, p)
      + brasNu(236, 236, mx, my, rose, p, -.5, .5, 14, '#F7C4C4') + grappe(mx + 2, my - 2, 1.08) + feuille(mx + 18, my + 2, .7, 60) + main(mx, my, p)
      + eclat(330, 150, 6, '#fff', 3) + eclat(80, 230, 5, '#fff', 3) }); });

// ───────────────────────── LE MARAÎCHER ─────────────────────────
// Casquette orange, barbe courte, chemise à petits carreaux bleus et grand tablier vert ; il porte sur la hanche sa cagette
// de bois pleine de légumes de toutes les couleurs (le poireau, la salade, l'aubergine, les tomates, le radis, les carottes),
// et de l'autre main il nous montre une belle carotte tenue par ses fanes.
ami('maraicher', () => { const p = PEAUX[0], brun = '#7A4A2A', bnf = '#55301A', orange = '#F7802B', of = '#C95E14', oc = '#FFB070', vert = '#3FA65A', vf = '#2A7A40', vc = '#8CDB9A',
    bleuC = '#DCEBFA', bleu = '#5C8DF0', bois = '#F2D49B', boisF = '#C99A5A', boisC = '#FBE9C4', carotte = '#F7962B', caf = '#D9741A', tomate = '#E0393E', tof = '#B52A30',
    salade = '#8CD45A', saf = '#5AA83A', poireauB = '#F4F1DC', poireauV = '#4E9A3A', aub = '#6A3A8A', auf = '#4A2466', radis = '#E8457A', jean = '#4A5C8E';
  const chemise = forme(CORPS, bleuC, [164, 176, 188, 200, 212, 224, 236].map(x => ligne(`M${x},210 V320`, 4, bleu, { opacity: .45 })).join('') + [234, 246, 258, 270, 282, 294].map(y => ligne(`M140,${y} H260`, 4, bleu, { opacity: .45 })).join(''))
    + path('M178,214 L200,234 L222,214 L214,208 L200,224 L186,208 Z', bleuC, 5);
  const TABLIER = 'M174,234 L226,234 L232,268 L252,330 Q200,344 148,330 L168,268 Z';
  const tablier = forme(TABLIER, vert, ligne('M178,282 q-6,20 -12,44 M222,282 q6,20 12,44', 3.5, vf) + ligne('M182,242 q-2,10 -2,20', 4, vc) + ligne('M154,320 Q200,334 246,320', 3.5, vc, { 'stroke-dasharray': '6 6' })) + ligne('M174,236 L174,220 M226,236 L226,220', 5)
    + ligne('M160,268 H168 M232,268 H240', 5) + baton('M206,290 L212,268', 3.5, '#FFD23F', 3) + circ(194, 286, 7, '#E8C08A', 3.5) + ligne('M189,284 q5,4 10,0 M189,289 q5,-3 10,0', 2, '#B98A4A')
    + rect(184, 284, 34, 24, 6, vert, 4) + ligne('M188,291 h26', 2.6, vc, { 'stroke-dasharray': '4 4' });
  const barbe_ = forme('M126,156 C124,206 160,232 200,232 C240,232 276,206 274,156 C268,180 256,192 240,196 Q226,198 216,192 Q200,186 184,192 Q174,198 160,196 C144,192 132,180 126,156 Z', brun,
      ligne('M150,200 q6,10 14,16 M200,206 v16 M250,200 q-6,10 -14,16', 3.5, bnf));
  const casquette = path('M122,124 C112,66 160,48 200,48 C240,48 288,66 278,124 Q200,106 122,124 Z', orange) + ligne('M200,52 V110 M164,58 Q150,84 150,112 M236,58 Q250,84 250,112', 3.5, of)
    + circ(200, 50, 6, orange, 4) + ligne('M142,84 Q152,64 176,56', 7, '#fff', { opacity: .4 })
    + path('M124,122 Q200,104 276,122 Q292,142 262,142 Q200,126 138,142 Q108,142 124,122 Z', of, 7);
  // la cagette et ses légumes
  const carotte_ = (x, y, a) => tourne(path(`M${x - 8},${y} Q${x},${y - 6} ${x + 8},${y} L${x + 2},${y + 40} Q${x},${y + 44} ${x - 2},${y + 40} Z`, carotte, 4) + ligne(`M${x - 5},${y + 12} h5 M${x + 1},${y + 22} h5 M${x - 3},${y + 30} h4`, 2.4, caf)
    + baton(`M${x - 2},${y - 2} q-10,-16 -6,-30 M${x + 2},${y - 2} q2,-18 10,-28 M${x},${y - 2} q-2,-14 0,-30`, 3, vert, 2.5), a, x, y + 20);
  const tomate_ = (x, y, r = 14) => circ(x, y, r, tomate, 4.5) + path(`M${x},${y - r + 2} l-7,-3 l5,6 l-7,3 l8,0 l1,6 l3,-6 l7,1 l-5,-5 l6,-4 Z`, vert, 2.5) + rond(x - r * .4, y - r * .2, r * .22, '#fff', { opacity: .6 });
  const poireau = tourne(path('M-9,0 L-8,-56 Q0,-60 8,-56 L9,0 Z', poireauB, 4.5) + ligne('M-3,-50 V-4 M3,-50 V-4', 2, '#D8D2B0')
    + path('M-8,-54 C-26,-78 -34,-96 -30,-110 C-18,-96 -8,-80 0,-60 Z', poireauV, 4.5) + path('M0,-58 C-2,-84 2,-104 12,-118 C16,-100 10,-78 6,-56 Z', '#6AB84E', 4.5) + path('M6,-56 C18,-76 30,-86 40,-90 C34,-74 22,-62 8,-52 Z', poireauV, 4.5), -18, 0, 0);
  const caisse = forme('M36,254 H162 L156,310 H42 Z', bois, pave(26, 272, 146, 5, 0, boisF) + pave(26, 292, 146, 5, 0, boisF) + ligne('M56,262 h54 M62,282 h40 M60,302 h56', 3, boisC))
    + rect(36, 254, 15, 58, 3, boisC, 4.5) + rect(147, 254, 15, 58, 3, boisC, 4.5) + ligne('M43,260 v46 M155,260 v46', 2.4, boisF);
  const legumes = place(poireau, 58, 256, .92) + tourne(ell(76, 236, 12, 22, aub, 4.5) + path('M68,218 q8,-10 16,0 q-8,6 -16,0 Z', vert, 3.5) + ligne('M71,228 q-2,12 0,20', 3, '#9A6AC0'), -40, 76, 236)
    + carotte_(132, 214, 18) + carotte_(144, 222, 30)
    + forme(bosses(106, 238, 28, 21, 11, .7), salade, ligne('M94,242 q12,-14 24,0 M86,232 q8,-8 16,-4 M114,228 q8,-6 16,2', 3, saf)) + ligne('M106,256 v-18 M106,246 l-8,-8 M106,246 l8,-8', 2.6, saf)
    + tomate_(138, 252, 13) + tomate_(118, 258, 11) + circ(52, 254, 9, radis, 4) + ligne('M52,245 l-2,-10 M52,245 l4,-9', 2.6, vf);
  // la carotte qu'il montre, tenue par ses fanes
  const grosseCarotte = (x, y) => baton(`M${x - 4},${y + 6} q-10,-20 -6,-34 M${x},${y + 6} q0,-22 6,-34 M${x + 3},${y + 6} q8,-16 18,-24`, 3.5, vert, 2.5)
    + path(`M${x - 11},${y + 12} Q${x},${y + 4} ${x + 11},${y + 12} L${x + 3},${y + 62} Q${x},${y + 68} ${x - 3},${y + 62} Z`, carotte, 4.5) + ligne(`M${x - 7},${y + 24} h6 M${x + 1},${y + 36} h6 M${x - 4},${y + 48} h5`, 2.6, caf) + ligne(`M${x - 6},${y + 16} q-2,14 1,26`, 3, '#FFC98A');
  const mx = 290, my = 196;
  return persoP({ peau: 0, cheveux: 'cotes', couleur: brun, penche: 4, ...SANS_BRAS,
    tenue: { corps: chemise + tablier }, jambes: jean, chaussures: '#6B4A3A',
    pieds: deux(() => path('M163,338 h29 q8,0 8,9 v8 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-15 Z', '#6B4A3A') + pave(150, 358, 50, 5, 2, '#4A2E1C')),
    sousVisage: barbe_, visage: { bouche: 'grand', db: 26 },
    surVisage: path('M200,178 C192,170 178,170 172,176 C180,182 192,182 200,181 Z M200,178 C208,170 222,170 228,176 C220,182 208,182 200,181 Z', brun, 4),
    chapeau: casquette,
    objet: brasNu(164, 236, 158, 300, bleuC, p, -.35, .5, 14, '#B8D2F2') + g(legumes + caisse, 'translate(10 0)') + main(158, 302, p)
      + brasNu(236, 236, mx, my, bleuC, p, -.45, .5, 14, '#B8D2F2') + grosseCarotte(mx + 2, my - 2) + main(mx, my, p)
      + eclat(330, 168, 6, '#fff', 3) + eclat(40, 196, 5, '#fff', 3) }); });

// ───────────────────────── LA FROMAGÈRE ─────────────────────────
// Chignon brun noué d'un ruban, tablier à rayures bleues et blanches sur un chemisier blanc ; sur sa main, elle présente
// sa planche de bois : un gros morceau de fromage à trous et un petit fromage rond (une part coupée, tout crémeux). Le pouce levé : c'est bon !
ami('fromagere', () => { const p = PEAUX[3], brun = '#5A3222', bnf = '#3A1E14', bleu = '#3F6FC8', bf = '#2B4F98', blanc = '#FDFBF7', bl = '#D5DCE8', bois = '#E3B26E', boisF = '#B07A3A', boisC = '#F3D39E',
    fro = '#FFE08A', frf = '#E8B53A', frc = '#FFF2BE', croute = '#F2C24B', cam = '#FBF6EC', camf = '#E3DCCB', creme = '#FFF0B8', rouge = '#E0393E';
  const chemisier = forme(CORPS, blanc, ligne('M168,236 q-4,24 -6,46', 3.5, bl)) + path('M178,214 L200,232 L222,214 L214,206 L200,220 L186,206 Z', blanc, 5);
  const TABLIER = 'M172,234 L228,234 L234,268 L254,330 Q200,344 146,330 L166,268 Z';
  const tablier = forme(TABLIER, blanc, [160, 178, 196, 214, 232, 250].map(x => ligne(`M${x},226 V346`, 8, bleu)).join('') + ligne('M150,322 Q200,336 250,322', 4, bf))
    + ligne('M158,268 H166 M234,268 H242', 5) + ligne('M172,236 L176,218 M228,236 L224,218', 5) + rect(184, 284, 32, 22, 5, blanc, 4) + decoupe('M184,284 h32 v22 h-32 Z', [190, 202, 214].map(x => ligne(`M${x},284 v22`, 6, bleu)).join('')) + rect(184, 284, 32, 22, 5, 'none', 4);
  // le chignon et son ruban
  const chignon = forme(bosses(200, 66, 34, 28, 9, .66), brun, ligne('M184,56 q8,-10 22,-8 M212,70 q8,-4 12,-12', 3.5, bnf));
  const ruban = path('M168,84 q-22,-14 -28,4 q10,12 28,-4 Z', bleu, 4) + path('M168,84 q-10,20 4,26 q8,-12 -4,-26 Z', bleu, 4) + circ(168, 84, 5.5, bleu, 3.5);
  // la planche, le gros morceau de fromage à trous, le petit fromage rond
  const trou = (x, y, rx, ry) => ovale(x, y, rx, ry, frf) + ovale(x + rx * .25, y + ry * .2, rx * .6, ry * .55, '#D9A02A');
  const morceau = g(forme('M58,214 L128,192 L136,214 L66,236 Z', fro, trou(84, 212, 6, 3) + trou(108, 204, 4.5, 2.4) + trou(118, 214, 3, 1.8) + ligne('M66,218 L126,198', 3, frc))
    + forme('M66,236 L136,214 L136,240 L66,262 Z', fro, trou(84, 246, 7, 6) + trou(112, 236, 5, 4.5) + trou(126, 230, 3.5, 3) + path('M64,250 a6,6 0 0 0 0,-10 Z', frf))
    + forme('M58,214 L66,236 L66,262 L58,238 Z', croute, ligne('M60,222 l4,10', 2.4, frf)), 'translate(-8 -10)');
  const rondF = path('M126,244 V258 A24,8.5 0 0 0 174,258 V244', camf, 4.5) + forme(dEll(150, 244, 24, 8.5), cam, [[138, 242], [148, 239], [140, 247], [156, 246]].map(([x, y]) => rond(x, y, 1.6, camf)).join(''))
    + path('M152,245 L173,246 L164,251.5 Z', creme, 3) + path('M164,251.5 L173,246 L173,260 L164,266 Z', creme, 3.5) + ligne('M132,254 v6', 3, '#fff', { opacity: .9 });
  const planche = path('M30,252 V262 A74,17 0 0 0 178,262 V252', boisF, 5) + ell(104, 252, 74, 17, bois, 5) + ligne('M50,250 Q104,240 160,248 M64,258 Q110,262 150,256', 2.6, boisC) + ligne('M44,262 Q104,276 166,262', 3, '#9A6430');
  const pouce = (x, y) => rect(x - 12, y - 11, 24, 22, 9, p, 5.5) + path(`M${x - 6},${y - 10} Q${x - 9},${y - 28} ${x},${y - 28} Q${x + 7},${y - 28} ${x + 4},${y - 10}`, p, 5) + ligne(`M${x - 8},${y} h12 M${x - 8},${y + 6} h12`, 2.4, fonce(p, .75));
  return persoP({ peau: 3, cheveux: 'meche', couleur: brun, penche: -6, ...SANS_BRAS,
    derriereTete: chignon,
    tenue: { corps: chemisier + tablier }, jambes: '#3F4A6B', chaussures: bleu,
    pieds: deuxSouliers(bleu, ligne('M-22,6 q8,-5 16,-2', 3, '#fff', { opacity: .5 })),
    visage: { yeux: 'joie', bouche: 'grand' }, chapeau: ruban,
    surVisage: circ(124, 178, 4, '#FFD23F', 3) + circ(276, 178, 4, '#FFD23F', 3),
    objet: brasNu(164, 236, 108, 270, blanc, p, .25, .5, 14, bl) + planche + morceau + rondF + main(108, 272, p)
      + brasNu(236, 236, 282, 218, blanc, p, -.6, .5, 14, bl) + pouce(282, 214)
      + eclat(318, 170, 6, '#fff', 3) + eclat(34, 190, 5, '#fff', 3) }); });

// ───────────────────────── LE PIZZAÏOLO ─────────────────────────
// Petit calot blanc sur ses boucles noires, foulard rouge noué au cou, tee-shirt vert, tablier blanc fariné ;
// il fait tourner sa pizza (tomate, fromage, basilic) sur un doigt, et tient dans l'autre main une belle tomate.
ami('pizzaiolo', () => { const p = PEAUX[2], noir = CHEVEUX.noir, nc = '#5A4650', blanc = '#FDFBF7', bl = '#D5DCE8', farine = '#EFEBE2', rouge = '#E0393E', rf = '#B52A30', rc = '#F27A6A',
    vert = '#3FA65A', vf = '#2A7A40', vc = '#8CDB9A', pate = '#F2C46A', pf = '#C98232', pc = '#FCE4A8', sauce = '#E0483E', moz = '#FFF6DC', basilic = '#2F9A4A';
  const tshirt = forme(CORPS, vert, ligne('M168,236 q-4,24 -6,46', 3.5, vf));
  const TABLIER = 'M170,240 L230,240 L236,270 L256,330 Q200,344 144,330 L164,270 Z';
  const tablier = forme(TABLIER, blanc, ligne('M178,284 q-6,20 -12,40 M222,284 q6,20 12,40', 3.5, bl) + ovale(220, 300, 12, 7, farine) + ovale(176, 316, 9, 5, farine) + ovale(208, 262, 7, 4, farine))
    + ligne('M158,270 H164 M236,270 H242', 5) + ligne('M170,242 L176,224 M230,242 L224,224', 5) + rect(184, 288, 32, 20, 5, blanc, 4);
  // le foulard rouge noué au cou, ses deux pointes
  const foulard = path('M168,214 Q200,240 232,214 L234,228 Q200,252 166,228 Z', rouge, 5) + path('M210,232 L236,256 L222,262 Z', rouge, 4.5) + path('M210,232 L246,242 L240,256 Z', rouge, 4.5) + circ(210, 232, 7, rouge, 4)
    + [[180, 226], [196, 236], [222, 226], [232, 248]].map(([x, y]) => rond(x, y, 2.4, '#fff')).join('');
  const calot = tourne(path('M152,96 L158,66 Q200,58 242,66 L248,96 Q200,88 152,96 Z', blanc) + ligne('M158,66 Q200,76 242,66', 3.5, bl) + ligne('M162,86 Q200,80 238,86', 3, bl) + ligne('M166,72 Q182,68 196,68', 5, '#fff'), -10, 200, 86);
  const boucles = forme('M122,150 C112,86 160,66 200,66 C240,66 288,86 278,150 C270,130 260,118 246,114 C240,126 224,126 218,114 C210,126 192,126 186,114 C178,126 160,124 156,114 C142,120 128,134 122,150 Z', noir,
      ligne('M136,118 a7,7 0 1 1 10,6 M168,100 a7,7 0 1 1 10,6 M226,98 a7,7 0 1 0 -10,6 M262,116 a7,7 0 1 0 -10,6', 3.2, nc));
  // la pizza qui tourne (vue un peu de dessous, elle penche) : la croûte, la tomate, le fromage, le basilic
  const pizza = place(ell(0, 6, 56, 18, pf, 5) + ell(0, 0, 56, 18, pate, 5) + ovale(0, 0, 46, 13, sauce)
      + [[-26, -2, 9, 4], [-4, -6, 8, 3.6], [18, 2, 9, 4], [30, -6, 6, 3], [-14, 6, 7, 3.2], [6, 8, 6, 3]].map(([x, y, a, b]) => ovale(x, y, a, b, moz)).join('')
      + [[-12, -3, 20], [12, -4, -30], [-30, 4, 60], [26, 5, 10]].map(([x, y, a]) => tourne(path(`M${x - 6},${y} Q${x},${y - 6} ${x + 6},${y} Q${x},${y + 5} ${x - 6},${y} Z`, basilic, 2.5), a, x, y)).join('')
      + ligne('M-44,-6 Q-20,-16 12,-15', 3, pc), 314, 76, 1.06, -8);
  const tourbillon = ligne('M246,64 Q240,84 258,96 M382,74 Q388,58 372,46', 4.5) + ligne('M256,52 Q250,64 254,74 M374,90 Q382,82 380,70', 3.5);
  const tomate = (x, y) => circ(x, y, 18, rouge, 5) + ligne(`M${x - 10},${y - 4} q-2,10 4,16`, 4, rc) + path(`M${x},${y - 16} l-9,-4 l6,8 l-9,4 l10,0 l1,8 l4,-8 l9,1 l-6,-6 l8,-5 Z`, vert, 3) + baton(`M${x},${y - 18} q2,-6 6,-8`, 2.5, vf, 2) + rond(x - 7, y - 6, 3, '#fff', { opacity: .7 });
  const mx = 298, my = 142;
  return persoP({ peau: 2, cheveux: 'rien', penche: 4, ...SANS_BRAS,
    tenue: { corps: tshirt + tablier }, surCorps: foulard, jambes: '#3A3540', chaussures: '#6B4A3A',
    visage: { yeux: 'joie', bouche: 'chat', db: 24 }, chapeau: boucles + calot,
    fond: [[258, 112], [336, 110], [326, 126], [266, 128]].map(([x, y]) => rond(x, y, 2.4, '#fff')).join(''),
    objet: brasNu(164, 236, 116, 262, vert, p, -.3, .3, 14) + tomate(110, 248) + main(118, 266, p)
      + brasNu(236, 236, mx, my, vert, p, -.25, .3, 14) + baton(`M${mx + 3},${my - 8} L${mx + 6},${my - 34}`, 7, p, 4.5) + main(mx, my, p) + pizza + tourbillon }); });

// ───────────────────────── LE SERVEUR ─────────────────────────
// Cheveux bien peignés avec la raie, chemise blanche, gilet noir et nœud papillon rouge ; il porte son plateau en équilibre
// sur sa main levée (deux verres de jus avec leur paille et une coupe de glace à la cerise), une serviette blanche pliée sur l'autre bras.
ami('serveur', () => { const p = PEAUX[4], noir = '#2E2A36', nc = '#4A4658', ncc = '#6A6478', blanc = '#FDFBF7', bl = '#D5DCE8', rouge = '#E0393E', rf = '#B52A30', or = '#F2C24B', argent = '#DDE4EE', af = '#9AA6B8',
    orange = '#F7962B', oc = '#FFC27A', grenad = '#E8457A', gc = '#F7A0BC', verre = '#E8F6FF', chocoG = '#8A5A3A', vanille = '#FFF3C4', fraise = '#F7A6C0', gaufre = '#E8B56A', cheveu = '#1F1A1E';
  const chemise = forme(CORPS, blanc, ligne('M200,230 V300', 3, bl));
  const GILET = (s) => s < 0 ? 'M160,226 Q176,218 186,220 L200,262 L198,306 Q172,306 152,302 Z' : 'M240,226 Q224,218 214,220 L200,262 L202,306 Q228,306 248,302 Z';
  const gilet = forme(GILET(-1), noir, ligne('M168,240 q-4,24 -6,46', 3.5, nc) + ligne('M172,276 h18', 3, ncc)) + forme(GILET(1), noir, ligne('M232,240 q4,24 6,46', 3.5, nc) + ligne('M210,276 h18', 3, ncc))
    + [270, 286].map(y => circ(204, y, 3.6, or, 2.5)).join('') + ligne('M176,232 q-6,10 -8,22', 4, ncc);
  const col = path('M180,214 L200,228 L220,214 L218,204 L200,218 L182,204 Z', blanc, 5);
  const noeud = path('M200,226 L180,214 L178,236 Z', rouge, 4.5) + path('M200,226 L220,214 L222,236 Z', rouge, 4.5) + rect(194, 220, 12, 12, 4, rf, 4) + ligne('M184,220 l6,4 M216,220 l-6,4', 2.4, rf);
  const coiffure = path('M122,144 C114,82 160,64 200,64 C240,64 286,82 278,144 C272,120 262,108 248,104 C230,112 196,112 172,102 L166,104 C146,110 128,124 122,144 Z', cheveu, 6)
    + ligne('M166,104 C170,86 178,76 188,70', 3.5, '#4A4050') + ligne('M206,74 Q236,72 258,88 M214,86 Q238,84 254,96', 3, '#4A4050') + ligne('M220,72 Q244,74 262,92', 4, '#fff', { opacity: .25 });
  // le plateau sur la main, et dessus : le jus d'orange, le jus de grenadine (avec leurs pailles), la coupe de glace
  const tx = 288, ty = 186;
  const verreJus = (x, c, cc, paille) => baton(`M${x + 4},${ty - 40} L${x + 14},${ty - 64} l8,-2`, 3, paille, 2.5)
    + path(`M${x - 13},${ty - 46} L${x - 10},${ty - 2} H${x + 10} L${x + 13},${ty - 46} Z`, verre, 4.5) + path(`M${x - 12},${ty - 34} L${x - 10},${ty - 4} H${x + 10} L${x + 12},${ty - 34} Z`, c, 0) + ligne(`M${x - 12},${ty - 34} H${x + 12}`, 2.6, cc)
    + path(`M${x - 13},${ty - 46} L${x - 10},${ty - 2} H${x + 10} L${x + 13},${ty - 46}`, 'none', 4.5) + ligne(`M${x - 7},${ty - 40} v30`, 3, '#fff', { opacity: .8 });
  const coupe = (x) => path(`M${x - 6},${ty - 4} h12 l-3,-16 h-6 Z`, verre, 3.5) + ell(x, ty - 3, 11, 3.5, verre, 3.5)
    + circ(x - 10, ty - 42, 10, fraise, 4) + circ(x + 10, ty - 42, 10, chocoG, 4) + circ(x, ty - 56, 10, vanille, 4)
    + path(`M${x - 22},${ty - 38} Q${x},${ty - 32} ${x + 22},${ty - 38} L${x + 14},${ty - 20} Q${x},${ty - 16} ${x - 14},${ty - 20} Z`, verre, 4) + ligne(`M${x - 14},${ty - 34} l4,10`, 2.6, '#fff')
    + tourne(rect(x + 8, ty - 80, 8, 26, 2, gaufre, 3.5) + ligne(`M${x + 9},${ty - 72} h6 M${x + 9},${ty - 64} h6`, 2, '#B5793E'), 18, x + 12, ty - 66)
    + circ(x - 2, ty - 70, 6, rouge, 3.5) + ligne(`M${x - 1},${ty - 76} q2,-8 8,-10`, 2.5, '#6B3F22') + rond(x - 4, ty - 72, 1.8, '#fff');
  const plateau = path(`M${tx - 54},${ty} L${tx - 50},${ty + 8} H${tx + 50} L${tx + 54},${ty} Z`, af, 4.5) + ell(tx, ty, 54, 12, argent, 5) + ovale(tx, ty, 44, 8, '#F2F5FA')
    + verreJus(tx - 30, orange, oc, '#5C8DF0') + coupe(tx + 2) + verreJus(tx + 32, grenad, gc, '#FFD23F') + ligne(`M${tx - 40},${ty - 5} q16,-4 32,-4`, 2.4, '#fff');
  // la serviette blanche pliée sur l'avant-bras
  const serviette = forme('M136,262 L176,262 L182,318 L168,312 L160,320 L150,312 L138,316 Z', blanc, ligne('M150,266 L156,312 M166,266 L170,310', 3, bl) + ligne('M136,262 L176,262', 5, '#EEF2F8'));
  return persoP({ peau: 4, cheveux: 'rien', penche: -4, ...SANS_BRAS,
    tenue: { corps: chemise + gilet }, surCorps: col + noeud, jambes: '#2A2630', chaussures: noir,
    pieds: deuxSouliers(noir, ligne('M-24,4 q8,-4 16,-2', 3, '#fff', { opacity: .7 })),
    visage: { yeux: 'rond', bouche: 'sourire' }, chapeau: coiffure,
    surVisage: deux(() => ligne('M158,134 q12,-6 24,-2', 4.5)),
    objet: brasNu(164, 236, 186, 270, blanc, p, -1.1, .62, 14) + main(186, 270, p) + serviette
      + brasNu(236, 236, tx, ty + 16, blanc, p, -.3, .58, 14) + main(tx, ty + 16, p) + plateau + eclat(352, 120, 6, '#fff', 3) + eclat(230, 96, 5, '#fff', 3) }); });

module.exports = L;

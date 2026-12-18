// LES MÉTIERS DU GRAND AIR, ET LES SPORTIFS (lot 13) : le hockeyeur, la garde forestière, la joueuse de tennis, le cycliste,
// la sauveteuse en mer, le kayakiste, la campeuse, l'alpiniste, le rugbyman, la soigneuse du zoo, l'escrimeuse, la cavalière,
// la basketteuse en fauteuil, le bûcheron, le gardien de phare.
// (Des personnes inventées : aucun logo, aucune marque, aucun numéro sur les maillots.)
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, TETE, bras, perso,
  CH, OB, lunettes, moustache, barbe, cape, masque, tuyau, oeil, joue, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (un manche, une sangle, une tige)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// une goutte d'eau (la pointe en haut), tournée de a degrés
const goutte = (x, y, r, a = 0, c = '#7FD0F5') => tourne(path(`M${x},${n(y - r * 1.7)} C${n(x + r * .4)},${n(y - r)} ${n(x + r)},${n(y - r * .3)} ${n(x + r)},${n(y + r * .25)} A${r},${r} 0 0 1 ${n(x - r)},${n(y + r * .25)} C${n(x - r)},${n(y - r * .3)} ${n(x - r * .4)},${n(y - r)} ${x},${n(y - r * 1.7)} Z`, c, 4)
  + rond(x - r * .35, y + r * .1, r * .26, '#fff', { opacity: .85 }), a, x, y);
// un flocon de neige à six branches, avec ses petites fourches
const flocon = (x, y, r, c = '#fff') => { let d = '';
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, cx = Math.cos(a), sy = Math.sin(a), px = x + r * .58 * cx, py = y + r * .58 * sy;
    d += `M${x},${y} L${n(x + r * cx)},${n(y + r * sy)} `;
    for (const s of [-1, 1]) { const b = a + s * .75; d += `M${n(px)},${n(py)} L${n(px + r * .36 * Math.cos(b))},${n(py + r * .36 * Math.sin(b))} `; } }
  return ligne(d, 9, T) + ligne(d, 3.8, c) + rond(x, y, 3.4, c); };
// un contour tout en bosses (des cheveux frisés, une touffe) : nb arcs autour d'une ellipse
const bosses = (cx, cy, rx, ry, nb, gonfle = .62, a0 = 0) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = a0 + i * 2 * Math.PI / nb, x = n(cx + rx * Math.cos(a)), y = n(cy + ry * Math.sin(a));
    if (!i) d = `M${x},${y}`; else { const b = a0 + (i - 1) * 2 * Math.PI / nb, r = n(Math.hypot(rx * Math.cos(a) - rx * Math.cos(b), ry * Math.sin(a) - ry * Math.sin(b)) * gonfle); d += ` A${r},${r} 0 0 1 ${x},${y}`; } }
  return d + ' Z'; };
// un bras dessiné à part : de l'épaule (ex, ey) à la main (mx, my), une manche de largeur l ; une bande de couleur sur la manche
const dBras = (ex, ey, mx, my, courbe = 0) => `M${ex},${ey} Q${n((ex + mx) / 2 + courbe * (my - ey) * .5)},${n((ey + my) / 2 - courbe * (mx - ex) * .5)} ${mx},${my}`;
const manche = (ex, ey, mx, my, c, courbe = 0, l = 14) => { const d = dBras(ex, ey, mx, my, courbe); return ligne(d, l + 13, T) + ligne(d, l, c); };
const bande = (ex, ey, mx, my, c, courbe, l, de, long) => ligne(dBras(ex, ey, mx, my, courbe), l, c, { 'stroke-dasharray': `0 ${de} ${long} 3000`, 'stroke-linecap': 'butt' });
const main = (x, y, p, r = 11) => circ(x, y, r, p, 6);
const SANS_BRAS = { mainG: [186, 262], mainD: [214, 262] };      // les bras du petit personnage, cachés derrière le corps
// une jambe d'un seul trait épais ; un soulier (la cheville en haut au milieu, le bout vers la gauche ; sens = −1 : vers la droite)
const jambe = (d, c, l = 16) => ligne(d, l + 16, T) + ligne(d, l, c);
const SOULIER = 'M-17,0 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z';
const soulier = (x, y, c, sens = 1, a = 0, k = 1, dedans = '') => g(forme(SOULIER, c, dedans, n(8 / k)), `translate(${x} ${y}) rotate(${a}) scale(${sens * k} ${k})`);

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

// ───────────────────────── LE HOCKEYEUR ─────────────────────────
// Il file sur la glace en poussant sur une jambe : casque rouge (le visage bien dégagé), gros maillot bleu à bande blanche,
// gros gants rouges serrés sur sa crosse, la palette posée sur la glace qui pousse le palet noir ; des éclats de glace.
ami('hockeyeur', () => { const p = PEAUX[1], bleu = '#3F7FD9', bf = '#2B5FB5', blanc = '#FDFBF7', rouge = '#E0393E', rf = '#B52A30', marine = '#2F3E63', mc = '#4A5C8E',
    bois = '#E8B878', boisF = '#C08A48', acier = '#E3E9F2', noir = '#3A3540', glace = '#DDF3FB', chatain = CHEVEUX.chatain;
  // la crosse : du bout du manche (en haut à droite) au talon de la palette (en bas à gauche) ; les deux mains sur le manche
  const E = [282, 256], H = [98, 354], u = [(H[0] - E[0]) / 208.5, (H[1] - E[1]) / 208.5], sur = t => [n(E[0] + u[0] * t), n(E[1] + u[1] * t)];
  const mH = sur(26), mB = sur(104);
  const manche_ = baton(`M${E[0]},${E[1]} L${H[0]},${H[1]}`, 10, bois, 4.5) + ligne(`M${E[0]},${E[1]} L${sur(18).join(',')}`, 10, '#33272B') + ligne(`M${sur(150).join(',')} L${sur(196).join(',')}`, 3, boisF);
  const palette = forme('M104,346 L110,360 Q80,376 44,372 Q32,370 36,360 Q42,356 54,358 Q80,360 98,348 Z', bois,
      pave(30, 340, 64, 40, 0, blanc) + ligne('M44,356 l4,18 M56,356 l4,18 M68,354 l4,18 M80,352 l4,18', 3, '#9AA3B5'));
  const palet = path('M10,368 V378 A22,7.5 0 0 0 54,378 V368', '#2A2430', 5) + ell(32, 368, 22, 7.5, '#4A4452', 5) + ligne('M20,366 q10,-4 22,-2', 3, '#fff', { opacity: .55 });
  // les gros gants, serrés sur le manche
  const gant = (x, y, a) => place(path('M-15,-36 h30 l4,18 h-38 Z', rouge, 5) + ligne('M-16,-28 h32', 4, blanc)
    + rect(-22, -22, 44, 26, 11, rouge, 6) + ligne('M-12,-15 q12,-4 24,0', 3.5, rf) + ovale(-9, -13, 7, 3.5, '#fff', { opacity: .4 })
    + [-14, 0, 14].map(x => rect(x - 7.5, -2, 15, 21, 7, rouge, 5)).join('') + ell(-22, -2, 8, 11, rouge, 5), x, y, 1.08, a);
  // le maillot ample : la grande bande blanche liserée de rouge, le bas rayé, le col lacé
  const MAILLOT = 'M144,222 Q200,204 256,222 L266,312 Q200,326 134,312 Z';
  const maillot = forme(MAILLOT, bleu, pave(120, 258, 170, 26, 0, blanc) + ligne('M120,258 H290 M120,284 H290', 5, rouge) + pave(120, 300, 170, 9, 0, blanc)
      + ligne('M166,232 q-8,12 -10,24 M236,232 q8,12 10,24 M160,290 q-4,8 -4,18', 4, bf) + ligne('M154,240 q4,-8 14,-12', 5, '#7FAAF0'))
    + path('M182,214 L200,242 L218,214 Z', blanc, 5) + ligne('M190,222 h20 M194,231 h12', 3, rouge);
  // la culotte rembourrée, les bas rayés, les patins
  const culotte = forme('M150,300 L250,300 L260,336 Q234,343 208,336 L200,318 L192,336 Q166,343 140,336 Z', marine, ligne('M146,306 l-6,30 M254,306 l6,30', 7, rouge) + ligne('M176,312 q-2,12 -8,20', 3.5, mc));
  const patin = (x, y, sens, a) => g(path('M-10,-18 H10 Q15,-18 15,-12 V6 Q15,13 8,13 H-24 Q-34,13 -34,5 Q-34,-3 -24,-5 L-10,-7 Z', '#4A5578', 6)
    + ligne('M-6,-13 h11 M-8,-6 h13', 3.5, blanc) + ligne('M-30,4 q8,-6 20,-6', 3.5, '#7F8BB0')
    + path('M-28,13 L-24,20 H6 L10,13 Z', blanc, 4) + rect(-34, 20, 50, 7, 3.5, acier, 4) + ligne('M-26,23.5 h30', 2, '#fff'), `translate(${x} ${y}) rotate(${a}) scale(${sens} 1)`);
  const jambes = jambe('M176,330 L174,346', bleu, 17) + ligne('M174,336 l-1,6', 17, blanc, { 'stroke-linecap': 'butt' }) + patin(176, 352, 1, -4)
    + jambe('M222,330 L248,348', bleu, 17) + ligne('M232,338 l7,5', 17, blanc, { 'stroke-linecap': 'butt' }) + patin(254, 354, -1, -14);
  // le casque : la coque arrondie (aérations, reflet), les protège-oreilles, la jugulaire ; une mèche dépasse devant
  const CASQUE = 'M112,178 C98,84 150,52 200,52 C250,52 302,84 288,178 L284,194 Q272,202 262,194 L262,152 C258,126 236,110 200,108 C164,110 142,126 138,152 L138,194 Q128,202 116,194 Z';
  const casque = forme(CASQUE, rouge, ligne('M134,108 Q148,74 190,62', 8, '#fff', { opacity: .45 }) + ligne('M116,146 Q132,120 150,110 M284,146 Q268,120 250,110', 4, rf))
    + [[172, 70], [200, 64], [228, 70]].map(([x, y]) => rect(x - 9, y - 4, 18, 9, 4.5, '#33272B', 0)).join('')
    + deux(() => ligne('M136,196 Q150,218 176,222', 4.5) + [[124, 160], [130, 172], [124, 182]].map(([x, y]) => rond(x, y, 3.2, '#33272B')).join(''))
    + path('M164,110 Q170,128 184,124 Q190,136 202,126 Q214,134 220,120 Q232,124 236,110 Q200,100 164,110 Z', chatain, 5) + ligne('M182,116 q2,6 6,8 M206,114 q2,6 0,10', 2.6, fonce(chatain, .75));
  return persoP({ peau: 1, cheveux: 'rien', penche: -5, ...SANS_BRAS,
    fond: ligne('M300,288 h24 M308,304 h30 M298,320 h22', 5),
    tenue: { corps: culotte + maillot }, bas: jambes, pieds: '',
    visage: { bouche: 'grand' }, chapeau: casque,
    objet: manche_ + palette + palet + circ(60, 346, 4, glace, 3) + circ(72, 336, 3, glace, 3) + circ(48, 342, 3, glace, 3) + eclat(62, 322, 7, glace, 3)
      + manche(158, 238, mB[0], mB[1], bleu, -.3, 19) + bande(158, 238, mB[0], mB[1], blanc, -.3, 19, 34, 10)
      + manche(242, 238, mH[0], mH[1], bleu, .4, 19)
      + gant(mB[0], mB[1], -28) + gant(mH[0], mH[1], -28) }); });

// ───────────────────────── LA GARDE FORESTIÈRE ─────────────────────────
// Chapeau de garde à large bord et à quatre creux, chemise verte à poches, l'écusson en forme de feuille, les jumelles au cou ;
// sur sa main levée, un petit écureuil roux grignote un gland. L'autre main sur la hanche, elle lui sourit.
ami('garde-forestiere', () => { const p = PEAUX[3], vert = '#3E9A5A', vf = '#2B7543', vc = '#74C489', kaki = '#CFAE72', kf = '#A8834A', kc = '#EAD5A6',
    pant = '#8C7350', pf = '#6A5538', botte = '#7A4E2E', or = '#F2B84B', orF = '#C98A1E', gris = '#4A4658', gc = '#77728A', vitre = '#9AD8FF',
    roux = '#D9742C', rxf = '#A9521E', cr = '#FBE6C8', gland = '#C98B4A', glandF = '#8A5A2E';
  const CHEMISE = 'M158,226 Q200,210 242,226 L250,302 Q200,314 150,302 Z';
  const poche = (x) => rect(x, 240, 26, 24, 4, vert, 4) + path(`M${x - 1},238 h28 v8 q-14,8 -28,0 Z`, vert, 4) + rond(x + 13, 245, 2.6, '#FDF6E3');
  const ecusson = place(path('M0,-22 C14,-16 18,2 0,22 C-18,2 -14,-16 0,-22 Z', or, 5) + path('M0,-14 C8,-10 10,2 0,13 C-10,2 -8,-10 0,-14 Z', vert, 3)
    + ligne('M0,-10 V16 M0,-2 l-5,-4 M0,4 l5,-4 M0,9 l-4,-3', 2.4, or), 177, 254, 1, -8);
  const jumelles = ligne('M184,222 L182,268 M216,222 L218,268', 4, '#3A3540')
    + rect(188, 270, 24, 12, 4, gc, 4) + deux(() => circ(182, 284, 15, gris, 5) + circ(182, 284, 8.5, vitre, 3.5) + rond(179, 281, 3, '#fff', { opacity: .9 }));
  const CHAPEAU = 'M138,104 C136,74 152,54 172,46 L200,32 L228,46 C248,54 264,74 262,104 Q200,116 138,104 Z';
  const chapeau = ell(200, 106, 124, 23, kaki) + ligne('M84,110 Q200,136 316,110', 3.5, kf, { 'stroke-dasharray': '7 7' })
    + forme(CHAPEAU, kaki, ligne('M200,36 V74 M174,50 L186,78 M226,50 L214,78', 4.5, kf) + ligne('M152,92 Q154,66 176,54', 6, kc))
    + path('M140,90 Q200,102 260,90 L262,104 Q200,116 138,104 Z', vf, 5) + place(path('M0,-8 C6,-6 8,1 0,8 C-8,1 -6,-6 0,-8 Z', or, 3) + ligne('M0,-5 V6', 2, orF), 236, 100, 1, 20);
  // l'écureuil, assis sur sa main, tourné vers nous : sa grande queue en panache, un gland serré dans ses pattes
  const ecureuil = place(forme('M-6,-14 C-34,-12 -52,-36 -50,-64 C-48,-94 -22,-112 4,-104 C18,-100 22,-86 12,-80 C0,-88 -20,-82 -26,-62 C-32,-42 -18,-30 -8,-26 Z', roux,
        ligne('M-36,-40 q-8,-14 -4,-30 M-30,-90 q12,-8 26,-6', 4, rxf) + ligne('M-44,-56 q0,-22 16,-36', 5, '#F2A060'))
      + ell(0, -24, 17, 22, roux) + ovale(0, -20, 10, 15, cr) + ell(-9, -3, 9, 5, roux, 5) + ell(9, -3, 9, 5, roux, 5)
      + deux(() => path('M-17,-64 L-21,-86 L-4,-72 Z', roux, 5) + tache('M-15,-68 L-18,-80 L-9,-72 Z', '#F9B7CE') + ligne('M-21,-86 l-3,-7 M-21,-86 l2,-8', 3, rxf), 0)
      + ell(0, -56, 21, 18, roux) + ovale(0, -48, 11, 8, cr) + yeux(0, -59, 8.5, 4.4) + ovale(0, -53, 3.6, 2.6, '#3A2622') + ligne('M-4,-48 q4,3 8,0', 2.4) + joues(0, -51, 14, 4.5, 3)
      + ell(0, -30, 7.5, 9.5, gland, 4) + path('M-9,-35 Q0,-46 9,-35 Z', glandF, 3.5) + ligne('M0,-42 v-4', 3, glandF) + rond(-2.5, -31, 2, '#fff', { opacity: .6 })
      + circ(-9, -28, 4.8, roux, 3.5) + circ(9, -28, 4.8, roux, 3.5), 86, 250, 1.1);
  return persoP({ peau: 3, cheveux: 'carre', couleur: 'noir', penche: -6, manche: vert, jambes: pant, chaussures: botte, bottes: true,
    mainG: [86, 258, false, .45], mainD: [252, 290, false, 1.3],
    tenue: { corps: forme(CHEMISE, vert, ligne('M200,232 V306', 3.5, vf) + [252, 276].map(y => rond(204, y, 2.8, '#FDF6E3')).join('')
        + ligne('M164,236 q-6,30 -8,58 M236,236 q6,30 8,58', 3.5, vf))
      + poche(164) + poche(210) + path('M178,216 L200,240 L222,216 L212,212 L200,226 L188,212 Z', vc, 5)
      + pave(150, 288, 100, 11, 0, '#6A4A30') + ligne('M150,288 h100 M150,299 h100', 4) + rect(190, 285, 20, 17, 3, or, 4) },
    surCorps: deux(() => path('M156,224 l20,-4 l2,9 l-20,4 Z', vf, 3.5)) + jumelles + ecusson,
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 298, 24, 30, 6, pant) + ligne(`M${200 + (s < 0 ? -20 : 20)},304 v14`, 3, pf)).join(''),
    pieds: deux(() => path('M163,338 h29 q8,0 8,9 v8 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-15 Z', botte) + ligne('M170,344 l8,-4 M174,350 l8,-4', 3, '#E8C08A') + pave(150, 358, 50, 5, 2, '#4A2E1C')),
    visage: { yeux: 'cils', bouche: 'grand' }, chapeau,
    objet: ecureuil }); });

// ───────────────────────── LA JOUEUSE DE TENNIS ─────────────────────────
// Robe de tennis blanche plissée, visière turquoise, les cheveux frisés en gros chignon ; elle lève sa raquette pour servir
// et vient de lancer la balle. Sous ses pieds, un petit bout de terre battue orange (le grand tournoi de Paris, fin mai).
ami('joueuse-de-tennis', () => { const p = PEAUX[4], blanc = '#FDFBF7', pli = '#CFD8E6', turq = '#1FB5B0', tf = '#11908C', rose = '#F27CA8', balle = '#DCEB3C', bf = '#A9BD1C',
    terre = '#D97A46', tef = '#B85E30', noir = CHEVEUX.noir, nc = '#5A4A50';
  const raquette = g(baton('M0,0 V-46', 9, '#33272B', 4.5) + ligne('M0,-4 V-40', 9, rose, { 'stroke-dasharray': '6 3', 'stroke-linecap': 'butt' })
    + baton('M-3,-46 L-20,-66 M3,-46 L20,-66', 5, turq, 4)
    + decoupe(dEll(0, -96, 26, 34), [-20, -12, -4, 4, 12, 20].map(x => ligne(`M${x},-136 V-56`, 2.4, '#F4F4F4')).join('') + [-120, -110, -100, -90, -80, -70].map(y => ligne(`M-30,${y} H30`, 2.4, '#F4F4F4')).join(''))
    + ell(0, -96, 30, 38, 'none', 17) + ell(0, -96, 30, 38, 'none', 7, { stroke: turq }) + ligne('M-22,-112 Q-18,-126 -6,-132', 3, '#fff', { opacity: .7 }), 'translate(296 184) rotate(14)');
  const balleD = circ(100, 132, 15, balle, 5) + ligne('M88,124 Q100,132 90,144 M112,120 Q102,132 112,142', 3, '#fff') + rond(95, 127, 3, '#fff', { opacity: .7 })
    + ligne('M92,158 q8,5 16,0 M94,168 q6,4 12,0', 3.5);
  const CHIGNON = bosses(200, 54, 46, 38, 13);
  const visiere = path('M122,130 Q200,104 278,130 L276,114 Q200,88 124,114 Z', turq) + ligne('M126,121 Q200,98 274,121', 3, '#fff', { opacity: .8 })
    + path('M116,130 Q200,108 284,130 Q300,148 270,148 Q200,130 130,148 Q100,148 116,130 Z', tf, 6);
  const JUPE = 'M156,282 L244,282 L276,330 Q200,350 124,330 Z';
  const jupe = forme(JUPE, blanc, ligne('M172,288 L156,338 M188,288 L182,344 M212,288 L218,344 M228,288 L244,338', 3.5, pli) + ligne('M110,326 Q200,350 290,326', 9, turq));
  const haut = forme('M162,226 Q200,214 238,226 L244,288 Q200,298 156,288 Z', blanc, ligne('M172,240 q-4,24 -6,44', 3.5, pli) + path('M180,220 L200,246 L220,220', 'none', 6, { stroke: turq }))
    + path('M180,222 L200,248 L220,222', 'none', 4.5) + pave(156, 280, 88, 9, 0, turq) + ligne('M156,280 h88 M155,289 h90', 3.5);
  const chaussette = (x, y) => rect(x - 10, y - 8, 20, 11, 4, blanc, 4) + circ(x + 9, y - 2, 5, turq, 3);
  return persoP({ peau: 4, cheveux: 'frange', couleur: noir, penche: 4, manche: 'peau',
    fond: forme('M96,368 Q98,359 120,359 Q134,354 158,357 Q190,352 224,356 Q258,352 280,359 Q304,360 304,368 Q302,376 280,377 Q248,382 200,380 Q152,382 120,377 Q98,376 96,368 Z', terre, [[124, 366], [150, 372], [262, 366], [284, 370], [176, 364], [226, 374]].map(([x, y]) => ovale(x, y, 4, 1.6, tef)).join('') + ligne('M118,363 Q160,358 196,360', 3, '#F0A070'))
      + [[252, 356, 4], [262, 350, 3], [244, 348, 2.6]].map(([x, y, r]) => circ(x, y, r, '#F0A070', 2.5)).join(''),
    derriereTete: forme(CHIGNON, noir, ligne('M176,34 q8,6 6,16 M212,26 q10,4 10,16 M232,52 q6,8 2,16 M168,62 q8,2 12,10', 3.5, nc)),
    mainG: [114, 186, false, .3], mainD: [292, 174, false, -.35],
    tenue: { robe: true, corps: jupe + haut },
    bas: jambe('M186,326 L184,344', p, 16) + jambe('M214,326 L222,340', p, 16),
    pieds: chaussette(184, 345) + soulier(186, 348, blanc, 1, 0, 1, ligne('M-24,8 q10,-6 22,-4', 3, turq) + pave(-32, 16, 50, 6, 0, '#CFD8E6'))
      + chaussette(222, 341) + soulier(224, 343, blanc, -1, 22, 1, ligne('M-24,8 q10,-6 22,-4', 3, turq) + pave(-32, 16, 50, 6, 0, '#CFD8E6')),
    visage: { yeux: 'cils', bouche: 'grand' }, chapeau: visiere,
    objet: raquette + main(292, 174, p) + pave(282, 186, 20, 9, 3, turq) + balleD + pave(104, 196, 20, 9, 3, turq)
      + eclat(330, 196, 7, '#fff', 3) + eclat(70, 92, 6, '#fff', 3) }); });

// ───────────────────────── LE CYCLISTE ─────────────────────────
// Il vient de gagner l'étape : les deux bras levés en vainqueur, le maillot jaune (bien bordé de sombre), le cuissard noir,
// le casque de vélo à aérations, les gants bleus ; sa roue de vélo est posée debout contre sa jambe. Des confettis volent.
ami('cycliste', () => { const p = PEAUX[0], jaune = '#FFE347', jf = '#E0B51C', jc = '#FFF6B8', noir = '#34303C', nc = '#5E5868', blanc = '#FDFBF7', bleu = '#3F7FD9', bf = '#2B5FB5',
    pneu = '#4A4552', jante = '#E3E9F2', rayon = '#A9B4C6', roux = CHEVEUX.roux;
  // la roue : le pneu, la jante, les rayons croisés, le moyeu, la valve
  const roue = place(circ(0, 0, 57, 'none', 23) + circ(0, 0, 57, 'none', 13, { stroke: pneu }) + ligne('M-40,-38 A55,55 0 0 1 10,-56', 3, '#7A7484')
    + circ(0, 0, 44, 'none', 5, { stroke: jante }) + circ(0, 0, 41, 'none', 2.5)
    + Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, b = a + (i % 2 ? .55 : -.55); return ligne(`M${n(7 * Math.cos(a))},${n(7 * Math.sin(a))} L${n(40 * Math.cos(b))},${n(40 * Math.sin(b))}`, 2.2, rayon); }).join('')
    + circ(0, 0, 9, '#C9CCD6', 4) + rond(0, 0, 3.5, T) + rect(-3, -55, 6, 10, 2, '#C9CCD6', 2.5), 120, 296);
  // le casque profilé : ses aérations, sa bande blanche, la jugulaire le long des joues ; une mèche rousse dépasse
  const CASQUE = 'M114,134 C106,72 154,42 202,42 C252,42 296,72 286,134 C272,120 250,114 230,116 L200,121 L170,116 C150,114 128,120 114,134 Z';
  const casque = path('M150,120 Q160,134 174,128 Q182,140 196,130 Q206,140 214,126 Q230,132 238,118 Q200,110 150,120 Z', roux, 5)
    + forme(CASQUE, bleu, ligne('M118,112 Q200,70 282,112', 9, blanc) + ligne('M118,112 Q200,70 282,112', 2.5, '#C9D6EE')
      + [[152, 82, -34], [178, 64, -14], [222, 64, 14], [248, 82, 34], [200, 96, 0]].map(([x, y, a]) => tourne(rect(x - 11, y - 5, 22, 10, 5, '#1F3F7A', 0), a, x, y)).join('')
      + ligne('M132,98 Q146,64 182,52', 6, '#fff', { opacity: .45 }))
    + deux(() => ligne('M128,130 Q134,180 152,206 Q172,222 194,224', 4)) + rect(192, 218, 16, 10, 3, '#33272B', 0);
  const MAILLOT = 'M156,226 Q200,210 244,226 L252,302 Q200,314 148,302 Z';
  const confettis = [[62, 96, '#E0393E', 25], [338, 88, '#3FB56A', -20], [96, 46, '#5C8DF0', -35], [306, 40, '#F27CA8', 30], [44, 168, '#FDFBF7', 10], [356, 164, '#E0393E', -15], [200, 22, '#3FB56A', 60]]
    .map(([x, y, c, a]) => tourne(rect(x - 5, y - 8, 10, 16, 2.5, c, 3.5), a, x, y)).join('');
  return persoP({ peau: 0, cheveux: 'cotes', couleur: 'roux', manche: 'peau', gants: bleu,
    fond: roue + confettis + eclat(74, 140, 8, '#fff', 3) + eclat(330, 128, 8, '#fff', 3) + eclat(150, 30, 6, '#fff', 3),
    mainG: [104, 104, false, .35], mainD: [296, 104, false, -.35],
    tenue: { corps: forme('M154,292 L246,292 L252,330 L208,330 L200,314 L192,330 L148,330 Z', noir, pave(140, 320, 120, 12, 0, nc) + ligne('M176,298 q-4,14 -10,22 M224,298 q4,14 10,22', 3.5, nc))
      + forme(MAILLOT, jaune, ligne('M200,232 V308', 3.5, jf) + ligne('M168,240 q-6,26 -8,56 M232,240 q6,26 8,56', 4, jf) + ligne('M163,246 q2,-10 10,-14', 6, jc) + pave(140, 292, 120, 8, 0, jf))
      + path('M178,220 Q200,232 222,220 L220,230 Q200,244 180,230 Z', blanc, 5) + rect(196, 236, 8, 12, 2, '#C9CCD6', 3) },
    surCorps: bande(164, 236, 104, 104, jaune, .35, 14, 0, 32) + bande(164, 236, 104, 104, bleu, .35, 14, 32, 6) + bande(236, 236, 296, 104, jaune, -.35, 14, 0, 32) + bande(236, 236, 296, 104, bleu, -.35, 14, 32, 6),
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 324, 24, 22, 6, p) + rect(200 + (s < 0 ? -33 : 7), 334, 26, 13, 4, blanc, 5)).join(''),
    pieds: soulier(180, 341, bleu, 1, 0, 1, ligne('M-22,4 l10,8 M-12,2 l10,8', 4, blanc) + pave(-32, 17, 50, 6, 0, bf))
      + soulier(220, 341, bleu, -1, 0, 1, ligne('M-22,4 l10,8 M-12,2 l10,8', 4, blanc) + pave(-32, 17, 50, 6, 0, bf)),
    visage: { yeux: 'joie', bouche: 'grand', sb: 1.1 }, chapeau: casque,
    surVisage: [[158, 176], [166, 183], [174, 176], [226, 176], [234, 183], [242, 176]].map(([x, y]) => rond(x, y, 2.4, '#E0905E')).join('') }); });

// ───────────────────────── LA SAUVETEUSE EN MER ─────────────────────────
// Tee-shirt rouge et short jaune, casquette rouge à visière jaune, le sifflet au cou ; elle tient sa grosse bouée orange et
// blanche par sa corde, et fait un grand signe de la main. Pieds nus, comme sur la plage.
ami('sauveteuse', () => { const p = PEAUX[2], rouge = '#E5383B', rf = '#B5282E', jaune = '#FFD23F', jf = '#E0A91C', orange = '#F7802B', blanc = '#FDFBF7',
    corde = '#F3ECDA', argent = '#DDE4EE', brun = CHEVEUX.brun;
  const R = 50, r = 23, cx = 308, cy = 290, P = (a, q) => [n(cx + q * Math.cos(a * Math.PI / 180)), n(cy + q * Math.sin(a * Math.PI / 180))];
  const ANNEAU = `M${cx - R},${cy} a${R},${R} 0 1 0 ${2 * R},0 a${R},${R} 0 1 0 ${-2 * R},0 Z M${cx - r},${cy} a${r},${r} 0 1 1 ${2 * r},0 a${r},${r} 0 1 1 ${-2 * r},0 Z`;
  const bouee = forme(ANNEAU, orange, [45, 135, 225, 315].map(a => ligne(`M${cx},${cy} L${P(a, 60).join(',')}`, 19, blanc)).join('')
      + ligne(`M${P(196, 31).join(',')} A31,31 0 0 1 ${P(232, 31).join(',')}`, 5, '#FFC08A') + ligne(`M${P(286, 31).join(',')} A31,31 0 0 1 ${P(300, 31).join(',')}`, 5, '#fff', { opacity: .7 }))
    // la corde, accrochée sur les bandes blanches, en festons tout autour
    + [45, 135, 225, 315].map(a => { const [x1, y1] = P(a, R), [x2, y2] = P(a + 90, R), [qx, qy] = P(a + 45, R + 15); return baton(`M${x1},${y1} Q${qx},${qy} ${x2},${y2}`, 3.5, corde, 2.5); }).join('')
    + [45, 135, 225, 315].map(a => { const [x, y] = P(a, R - 1); return tourne(rect(x - 4, y - 7, 8, 14, 2.5, corde, 3), a + 90, x, y); }).join('');
  const casquette = path('M122,124 C112,66 160,48 200,48 C240,48 288,66 278,124 Q200,106 122,124 Z', rouge) + ligne('M200,52 V110 M164,58 Q150,84 150,112 M236,58 Q250,84 250,112', 3.5, rf)
    + circ(200, 50, 6, rouge, 4) + ligne('M142,84 Q152,64 176,56', 7, '#fff', { opacity: .4 })
    + path('M124,122 Q200,104 276,122 Q292,142 262,142 Q200,126 138,142 Q108,142 124,122 Z', jaune, 7) + ligne('M136,130 Q200,114 264,130', 3, jf);
  const sifflet = baton('M184,222 Q188,248 198,264 M216,222 Q212,248 202,264', 2.6, blanc, 2)
    + place(rect(-2, -9, 20, 9, 3, argent, 4) + circ(0, 0, 9, argent, 4.5) + rond(-1, 0, 3.2, T) + rond(-4, -3, 2, '#fff'), 198, 274, 1, -20);
  const pied = () => path('M163,341 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z', p) + ligne('M151,350 v6 M157,351 v6 M163,352 v5', 2.6, fonce(p, .72));
  return persoP({ peau: 2, cheveux: 'long', couleur: 'brun', manche: 'peau', penche: 5,
    mainG: [100, 178, false, .45], mainD: [282, 246, false, .25],
    tenue: { corps: forme('M154,292 L246,292 L252,328 L206,328 L200,312 L194,328 L148,328 Z', jaune, ligne('M150,300 l-3,26 M250,300 l3,26', 7, rouge) + ligne('M174,298 q-2,12 -8,20', 3.5, jf))
      + forme(CORPS, rouge, pave(140, 286, 120, 20, 0, jaune) + ligne('M140,286 h120', 4) + ligne('M170,236 q-6,24 -8,46 M232,236 q6,24 6,46', 3.5, rf) + ligne('M166,246 q2,-10 10,-14', 6, '#F27A7C'))
      + path('M178,220 Q200,240 222,220', 'none', 5) },
    surCorps: bande(164, 236, 100, 178, rouge, .45, 14, 0, 26) + bande(164, 236, 100, 178, jaune, .45, 14, 26, 5) + bande(236, 236, 282, 246, rouge, .25, 14, 0, 24) + bande(236, 236, 282, 246, jaune, .25, 14, 24, 5) + sifflet,
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 322, 24, 26, 8, p)).join(''), pieds: pied() + miroir(pied()),
    visage: { yeux: 'cils', bouche: 'grand' }, chapeau: casquette,
    objetDerriere: bouee, objet: main(282, 246, p) + ligne('M74,152 q-10,12 -6,26 M84,138 q-14,14 -12,34', 4) + eclat(356, 214, 7, '#fff', 3) }); });

// ───────────────────────── LE KAYAKISTE ─────────────────────────
// Assis dans son kayak vert sur une vaguelette, il pagaie : casque blanc, gilet de sauvetage orange à sangles, la pagaie
// double tenue à deux mains (une pale rouge à chaque bout) ; une pale plonge dans l'eau, deux gouttes tombent de l'autre.
ami('kayakiste', () => { const p = PEAUX[4], orange = '#F7962B', of = '#D2711A', oc = '#FFC07A', noir = '#33303A', nc = '#5E5868', bleu = '#3F7FD9', bf = '#2B5FB5', blanc = '#FDFBF7', bl = '#DDE4EE',
    vert = '#3FB56A', vf = '#2B8C50', vc = '#8FDB9E', eau = '#7FD0F5', eauF = '#4FB0E0', rouge = '#E0393E', rf = '#B52A30', jaune = '#FFD23F';
  const C = [192, 246], u = [.848, .53], Pt = t => [n(C[0] + u[0] * t), n(C[1] + u[1] * t)];
  const PALE = 'M0,-8 C18,-15 46,-17 60,-11 Q68,0 60,11 C46,17 18,15 0,8 Z';
  const pale = (t, a) => g(forme(PALE, rouge, ligne('M4,0 H56', 3.5, rf) + ligne('M12,-8 Q30,-12 50,-10', 3, '#fff', { opacity: .5 })), `translate(${Pt(t).join(' ')}) rotate(${a})`);
  const pagaie = baton(`M${Pt(-98).join(',')} L${Pt(98).join(',')}`, 7, noir, 4) + pale(95, 32) + pale(-95, 212);
  const mG = Pt(-76), mD = Pt(76);
  const KAYAK = 'M40,314 C76,296 136,290 200,290 C264,290 324,296 360,314 C334,334 272,342 200,342 C128,342 66,334 40,314 Z';
  const kayak = forme(KAYAK, vert, tache('M30,322 C90,336 310,336 370,322 V360 H30 Z', vf) + ligne('M42,318 C100,330 300,330 358,318', 7, jaune) + ligne('M70,304 Q116,296 156,295', 5, vc))
    + ligne('M74,306 L100,299 L126,305 L152,299 M248,299 L274,305 L300,299 L326,306', 3.5, noir)
    + ell(200, 293, 54, 10, noir) + ell(200, 291, 44, 5, nc, 0);
  const vague = path('M18,338 Q34,328 50,338 T82,338 T114,338 T146,338 T178,338 T210,338 T242,338 T274,338 T306,338 T338,338 T370,338 Q384,344 378,352 Q200,366 22,352 Q12,346 18,338 Z', eau, 6)
    + ligne('M56,348 q14,-6 28,0 M168,352 q14,-6 28,0 M286,348 q14,-6 28,0', 3.5, '#fff') + [[338, 324, 4], [350, 312, 3], [300, 322, 3.5]].map(([x, y, r]) => circ(x, y, r, eau, 3)).join('');
  const GILET = 'M148,224 Q200,206 252,224 L258,292 Q200,304 142,292 Z';
  const gilet = forme(GILET, orange, ligne('M174,236 V292 M226,236 V292', 4, of) + ligne('M156,236 q-4,20 -4,40', 6, oc))
    + [254, 276].map(y => pave(144, y - 5, 112, 10, 0, noir) + ligne(`M144,${y - 5} h112 M144,${y + 5} h112`, 3.5) + rect(189, y - 8, 22, 16, 4, '#C9CCD6', 3.5) + pave(195, y - 3, 10, 6, 1, noir)).join('')
    + path('M166,222 Q200,238 234,222 L238,210 Q200,226 162,210 Z', orange, 6) + rect(148, 228, 20, 8, 3, bl, 3) + rect(232, 228, 20, 8, 3, bl, 3);
  const casque = path('M150,124 Q160,136 172,130 Q184,140 196,130 Q206,140 218,128 Q232,134 244,122 Q200,112 150,124 Z', CHEVEUX.noir, 5)
    + forme('M118,134 C110,70 158,46 200,46 C242,46 290,70 282,134 Q200,114 118,134 Z', blanc, ligne('M200,48 V114', 12, bleu) + ligne('M194,48 V114 M206,48 V114', 3, bf)
        + [[150, 78], [250, 78], [168, 62], [232, 62]].map(([x, y]) => ovale(x, y, 7, 4.5, '#5E5868')).join('') + ligne('M130,104 Q142,70 176,56', 6, '#C9D6EE'))
    + path('M122,128 Q200,108 278,128 Q292,144 268,146 Q200,128 132,146 Q108,144 122,128 Z', bleu, 6)
    + deux(() => ligne('M128,138 Q134,182 154,208 Q174,222 194,224', 4)) + rect(192, 218, 16, 10, 3, '#33272B', 0);
  return persoP({ peau: 4, cheveux: 'rien', penche: 4, ...SANS_BRAS, sansJambes: true, pieds: '',
    tenue: { corps: gilet + path('M150,280 Q200,292 250,280 L256,294 Q200,306 144,294 Z', noir) },
    visage: { bouche: 'grand' }, chapeau: casque,
    objet: kayak + pagaie + manche(164, 236, mG[0], mG[1], bleu, .5, 16) + manche(236, 236, mD[0], mD[1], bleu, -.4, 16) + main(mG[0], mG[1], p) + main(mD[0], mD[1], p)
      + vague + goutte(62, 196, 6.5) + goutte(78, 222, 5.5) }); });

// ───────────────────────── LA CAMPEUSE ─────────────────────────
// La nuit, au camp : sa lampe frontale allumée sur le front, un gros pull violet à motif de neige, les couettes rousses ;
// elle montre fièrement sa guimauve bien grillée au bout de son bâton, et tient sa gamelle de chocolat chaud qui fume.
ami('campeuse', () => { const p = PEAUX[0], violet = '#7E57C2', vf = '#5E3FA0', vc = '#B39BE8', blanc = '#FDFBF7', jean = '#4A78C2', jeanF = '#33589A', botte = '#8A5A3A',
    lampe = '#3A4A6A', lumiere = '#FFF3A0', jaune = '#FFD23F', rouge = '#E0393E', gris = '#C9D2E0', grisF = '#8A93A8', bois = '#B5793E', guim = '#FFF7EE', dore = '#E3A85A', doreF = '#B5793E', choco = '#7A4A2A', vert = '#3FB56A';
  const PULL = 'M146,224 Q200,206 254,224 L264,308 Q200,322 136,308 Z';
  const zigzag = 'M120,262 ' + Array.from({ length: 20 }, (_, i) => `l8,${i % 2 ? 8 : -8}`).join(' ');
  const pull = forme(PULL, violet, pave(120, 244, 170, 28, 0, blanc) + ligne(zigzag, 4.5, violet) + [128, 144, 160, 176, 192, 208, 224, 240, 256, 272].map(x => rond(x + 8, 250, 2.4, violet)).join('')
      + pave(120, 296, 170, 30, 0, vf) + Array.from({ length: 16 }, (_, i) => `M${130 + i * 9},298 v20`).map(d => ligne(d, 2.5, '#4A2F86')).join('')
      + [[170, 284], [204, 286], [236, 282], [186, 234], [222, 232]].map(([x, y]) => ligne(`M${x - 4},${y - 3} l4,4 l4,-4`, 2.6, vf)).join(''))
    + path('M166,222 Q200,240 234,222 L232,206 Q200,224 168,206 Z', violet, 6) + ligne('M178,216 v12 M190,220 v12 M200,222 v12 M210,220 v12 M222,216 v12', 2.5, vf);
  const frontale = rond(200, 104, 30, lumiere, { opacity: .55 }) + path('M124,124 Q200,100 276,124 L276,112 Q200,88 124,112 Z', lampe) + rect(182, 92, 36, 26, 9, rouge, 5)
    + circ(200, 105, 9, lumiere, 4) + rond(197, 102, 3, '#fff') + baton([-150, -120, -90, -60, -30].map(d => { const r = d * Math.PI / 180; return `M${n(200 + 30 * Math.cos(r))},${n(105 + 30 * Math.sin(r))} L${n(200 + 40 * Math.cos(r))},${n(105 + 40 * Math.sin(r))}`; }).join(' '), 4, lumiere, 2.5);
  const GUIM = 'M-17,-150 C-19,-162 -10,-168 0,-168 C10,-168 19,-162 17,-150 L18,-124 C18,-114 10,-110 0,-110 C-10,-110 -18,-114 -18,-124 Z';
  const guimauve = place(baton('M0,0 L0,-140', 5, bois, 3.5) + forme(GUIM, dore, tache('M-19,-148 C-8,-142 8,-142 19,-148 V-126 C8,-120 -8,-120 -19,-126 Z', guim)
        + ovale(9, -158, 6, 4, doreF) + ovale(-8, -120, 7, 4, doreF) + ovale(12, -118, 4, 3, '#9A5A26') + ligne('M-10,-140 v12', 3.5, '#fff'))
      + ligne('M-8,-178 q-6,-8 0,-16 q6,-8 0,-16 M8,-180 q-5,-7 0,-14', 3.5, '#fff'), 268, 290, 1, 20);
  const gamelle = place(baton('M22,-6 L46,-2', 5, grisF, 3.5) + path('M-26,-12 h52 v18 q0,14 -14,14 h-24 q-14,0 -14,-14 Z', gris, 6) + ell(0, -12, 26, 7, gris, 5) + ovale(0, -12, 20, 4.5, choco)
      + ligne('M-18,-2 v12', 4, '#fff', { opacity: .7 }) + ligne('M-8,-24 q-6,-8 0,-16 q6,-8 0,-16 M8,-26 q-5,-7 0,-14', 3.5, '#fff'), 72, 268);
  return persoP({ peau: 0, cheveux: 'couettes', couleur: 'roux', manche: violet, jambes: jean, chaussures: botte, bottes: true, penche: -4,
    fond: etoile(64, 84, 10, jaune, 4) + etoile(96, 46, 6, jaune, 3),
    mainG: [118, 266, false, -.3], mainD: [272, 270, false, .25],
    tenue: { corps: pull }, surCorps: deux(() => ligne('M182,322 l8,-4 M182,332 l8,-4', 3, rouge) + pave(166, 316, 28, 5, 1, '#7DA2E0')) + rect(150, 318, 34, 5, 2, '#7DA2E0', 0),
    surVisage: [[158, 176], [166, 183], [174, 176], [226, 176], [234, 183], [242, 176]].map(([x, y]) => rond(x, y, 2.4, '#E0905E')).join('') + deux(() => circ(116, 148, 6, vert, 3.5)),
    visage: { bouche: 'grand' }, chapeau: frontale,
    objet: gamelle + guimauve + main(118, 266, p) + main(272, 270, p) }); });

// ───────────────────────── L'ALPINISTE ─────────────────────────
// Arrivé au sommet, debout sur la neige : casque vert, lunettes de glacier relevées dessus, doudoune rouge vif toute
// gonflée, la corde turquoise enroulée en bandoulière ; il brandit son piolet. Gros souliers orange à crampons.
ami('alpiniste', () => { const p = PEAUX[2], rouge = '#EE4035', rf = '#B8282C', rc = '#FF8A7A', gris = '#4A4F63', gf = '#353A4C', vert = '#5DBB63', vtf = '#3E9A46',
    turq = '#19B5B0', tf = '#0F8A86', metal = '#D5DCE8', mf = '#8A93A8', orange = '#F7962B', blanc = '#FDFBF7', neige = '#F4FAFE', neigeF = '#BFD9EE', verre = '#33405E', cuir = '#8A5A3A', bleu = '#2F5DA8';
  const sommet = path('M66,378 Q70,356 102,354 Q126,342 158,350 Q200,336 242,350 Q274,342 298,354 Q330,356 334,378 Z', neige) + ligne('M104,366 q22,-8 44,0 M236,364 q22,-8 44,0 M170,372 q16,-5 32,0', 3.5, neigeF);
  const DOUDOUNE = 'M146,222 Q200,204 254,222 Q266,236 258,252 Q268,268 260,284 Q266,300 254,312 Q200,326 146,312 Q134,300 140,284 Q132,268 142,252 Q134,236 146,222 Z';
  const doudoune = forme(DOUDOUNE, rouge, ligne('M140,252 Q200,262 260,252 M140,284 Q200,294 260,284', 4.5, rf) + ligne('M200,226 V320', 4, rf) + ligne('M156,234 q-6,8 -6,14 M154,264 q-6,8 -6,14', 6, rc))
    + path('M166,222 Q200,240 234,222 L230,204 Q200,222 170,204 Z', rouge, 6) + ligne('M200,226 v12', 4) + rect(196, 236, 8, 13, 2, metal, 3);
  // la corde : quatre brins enroulés, de l'épaule à la hanche, avec deux tours de ficelle ; la boucle qui pend sur la hanche
  const brin = k => { const dx = -.65 * k, dy = .76 * k; return `M${n(154 + dx)},${n(222 + dy)} Q${n(204 + dx)},${n(246 + dy)} ${n(250 + dx)},${n(304 + dy)}`; };
  const corde = path('M236,296 C226,326 262,338 270,312 C276,296 262,288 252,292', 'none', 11) + ligne('M236,296 C226,326 262,338 270,312 C276,296 262,288 252,292', 5, turq)
    + [-9, -3, 3, 9].map(k => ligne(brin(k), 9.5, T)).join('') + [-9, -3, 3, 9].map(k => ligne(brin(k), 5, turq) + ligne(brin(k), 5, tf, { 'stroke-dasharray': '3 9' })).join('')
    + [[184, 236], [222, 268]].map(([x, y]) => tourne(rect(x - 5, y - 14, 10, 28, 3, '#FFD23F', 3.5), 40, x, y)).join('');
  // le piolet : le manche, la dragonne, la tête (le pic vers l'extérieur, l'herminette vers l'intérieur), la pointe en bas
  const piolet = g(baton('M0,48 V-64', 8, bleu, 4) + ligne('M0,22 V42', 8, '#33272B') + path('M-5,46 L5,46 L0,62 Z', metal, 3.5)
    + path('M6,-72 C26,-72 46,-66 62,-52 L60,-46 C44,-58 26,-62 6,-62 Z', metal, 5) + ligne('M30,-66 l2,6 M42,-62 l2,6', 2.5, mf)
    + path('M-6,-76 L-30,-78 Q-36,-78 -36,-72 L-36,-62 Q-36,-58 -30,-60 L-6,-62 Z', metal, 5) + rect(-9, -80, 18, 20, 5, metal, 4.5) + ligne('M-26,-72 h16', 2.5, '#fff'), 'translate(300 168) rotate(6)');
  const lunettesG = ligne('M122,104 Q200,84 278,104', 6) + deux(() => path('M158,92 C148,92 146,106 158,108 Z', cuir, 4) + circ(174, 98, 15, verre, 6) + rond(169, 93, 4.5, '#fff', { opacity: .85 }) + ligne('M166,105 q5,4 12,1', 2.5, '#7A8AB0')) + ligne('M189,96 q11,-6 22,0', 5);
  const casque = forme('M116,134 C108,68 156,42 200,42 C244,42 292,68 284,134 Q200,114 116,134 Z', vert, ligne('M134,104 Q146,68 182,54', 7, '#fff', { opacity: .4 }) + ligne('M200,44 V80', 4, vtf)
      + [[160, 66], [240, 66]].map(([x, y]) => ovale(x, y, 8, 4.5, vtf)).join(''))
    + path('M118,130 Q200,110 282,130 L284,140 Q200,120 116,140 Z', vtf, 5) + lunettesG
    + deux(() => ligne('M126,140 Q132,182 152,208 Q172,222 194,224', 4)) + rect(192, 218, 16, 10, 3, '#33272B', 0);
  const botte = (x, sens) => g(path('M-14,-24 H12 Q16,-24 16,-18 V6 Q16,12 10,12 H-26 Q-36,12 -36,2 Q-36,-7 -24,-9 L-14,-11 Z', orange, 6) + ligne('M-8,-17 h14 M-10,-9 h16', 3.5, blanc)
    + pave(-36, 6, 52, 8, 3, '#33272B') + ligne('M-36,10 h52', 0) + [-30, -18, -6, 6].map(dx => path(`M${dx - 4},14 l4,9 l4,-9 Z`, metal, 3)).join(''), `translate(${x} 334) scale(${sens} 1)`);
  const mG = [214, 254], mD = [300, 166];
  return persoP({ peau: 2, cheveux: 'cotes', couleur: 'brun', penche: -4, ...SANS_BRAS, gants: turq,
    fond: sommet + flocon(64, 118, 11) + flocon(338, 270, 9) + eclat(96, 72, 6, '#fff', 3),
    tenue: { corps: doudoune + corde },
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 300, 24, 32, 6, gris) + ligne(`M${200 + (s < 0 ? -22 : 22)},312 v12`, 3, gf)).join(''),
    pieds: botte(180, 1) + botte(220, -1),
    visage: { bouche: 'grand' }, chapeau: casque,
    objet: manche(156, 238, mG[0], mG[1], rouge, -.9, 20) + [24, 46].map(d => bande(156, 238, mG[0], mG[1], rf, -.9, 20, d, 3.5)).join('') + main(mG[0], mG[1], turq, 12)
      + piolet + manche(244, 236, mD[0], mD[1], rouge, -.3, 20) + [22, 44].map(d => bande(244, 236, mD[0], mD[1], rf, -.3, 20, d, 3.5)).join('') + main(mD[0], mD[1], turq, 12) }); });

// ───────────────────────── LE RUGBYMAN ─────────────────────────
// Il fonce vers l'essai : maillot à larges rayures vertes et blanches (col blanc), short bleu marine, grosses chaussettes
// rayées, crampons ; le bandeau blanc sur les oreilles ; le ballon ovale bien serré sous le bras, une jambe lancée derrière.
ami('rugbyman', () => { const p = PEAUX[3], vert = '#2E9A55', vf = '#1F7A40', blanc = '#FDFBF7', bl = '#D5DCE8', marine = '#2F3E63', mc = '#46578A', cuir = '#C98A4A', cuirF = '#8E5626', cuirC = '#E8B878', noir = '#33303A';
  const MAILLOT = 'M156,226 Q200,210 244,226 L252,302 Q200,314 148,302 Z';
  const maillot = forme(MAILLOT, vert, [240, 264, 288].map(y => pave(140, y, 120, 12, 0, blanc)).join('') + ligne('M170,232 q-6,30 -8,62', 3.5, vf))
    + path('M174,218 L200,236 L226,218 L230,230 L200,248 L170,230 Z', blanc, 5) + rect(195, 236, 10, 20, 2, blanc, 3.5) + rond(200, 244, 2, T) + rond(200, 251, 2, T);
  const short = forme('M152,296 L248,296 L254,328 L206,328 L200,314 L194,328 L146,328 Z', marine, ligne('M176,304 q-4,12 -10,20', 3.5, mc));
  const chaussette = (d, l = 17) => jambe(d, vert, l) + ligne(d, l, blanc, { 'stroke-dasharray': '0 7 5 99', 'stroke-linecap': 'butt' });
  const crampons = (x, y, sens, a) => soulier(x, y, noir, sens, a, 1, pave(-32, 16, 50, 7, 0, '#5E5868') + ligne('M-22,4 l10,8 M-12,2 l10,8', 3.5, blanc)) ;
  // il court vers la droite : la jambe de devant pose le pied, celle de derrière est lancée en l'air (on voit la semelle à crampons)
  const jambes = jambe('M188,318 L166,344 L138,330', p, 16) + chaussette('M160,341 L138,330') + crampons(138, 330, -1, 115)
    + jambe('M212,318 L240,336 L244,356', p, 16) + chaussette('M241,340 L244,356') + crampons(246, 356, -1, 0);
  // le ballon ovale, blanc avec ses bandes de couleur
  const ballon = place(forme(dEll(0, 0, 34, 21), blanc, ligne('M-25,-16 Q-32,0 -25,16 M25,-16 Q32,0 25,16', 7, '#E0393E') + ligne('M-15,-20 Q-20,0 -15,20 M15,-20 Q20,0 15,20', 4, '#2F5DA8')
      + ligne('M-34,0 Q0,-13 34,0', 3, bl) + ovale(0, 12, 30, 9, '#E6EAF2'))
    + ligne('M-12,-14 q10,-5 22,-3', 4, '#fff'), 258, 270, 1, -32);
  const bandeau = path('M118,170 C112,124 150,102 200,102 C250,102 288,124 282,170 L266,174 C264,138 240,118 200,118 C160,118 136,138 134,174 Z', blanc) + ligne('M122,152 Q130,118 170,108 M278,152 Q270,118 230,108', 3, bl);
  return persoP({ peau: 3, cheveux: 'court', couleur: 'noir', penche: 6, sansOreilles: true, ...SANS_BRAS,
    fond: ligne('M54,232 h28 M46,252 h36 M58,272 h22', 5) + [[108, 366, 7], [92, 372, 5], [100, 380, 4]].map(([x, y, r]) => circ(x, y, r, '#F3E3C4', 3)).join(''),
    tenue: { corps: short + maillot }, bas: jambes, pieds: '',
    visage: { bouche: 'grand' }, chapeau: bandeau,
    objet: manche(158, 238, 112, 270, vert, .3, 15) + bande(158, 238, 112, 270, blanc, .3, 15, 18, 9) + main(112, 270, p)
      + manche(242, 238, 262, 288, vert, .5, 15) + bande(242, 238, 262, 288, blanc, .5, 15, 16, 9) + ballon + main(256, 288, p) + ligne('M248,286 q4,-4 8,-2', 2.6, fonce(p, .8)) }); });

// ───────────────────────── LA SOIGNEUSE DU ZOO ─────────────────────────
// Chemise kaki à poches, manches retroussées, pantalon olive et grandes bottes vertes ; elle porte un seau plein de poissons,
// et un petit manchot collé contre sa jambe lève le bec vers elle (elle lui caresse la tête).
ami('soigneuse', () => { const p = PEAUX[1], kaki = '#CDB57E', kf = '#A48B52', kc = '#E6D3A4', olive = '#6E7A45', of = '#525C32', botte = '#3FA65A', bof = '#2B7F42', boc = '#7FD08E',
    seau = '#E8553E', sf = '#8E2A22', sc = '#FF9A82', poisson = '#B5DCF5', pf = '#5F8AB0', nr = '#3A3F55', nc = '#565B72', blanc = '#FDFBF7', orange = '#F7962B', rose = '#F2A0A8';
  // le petit manchot, de face, le bec levé vers elle, un aileron en l'air
  const manchot = place(path('M30,-70 C48,-68 58,-58 62,-44 C50,-48 40,-50 32,-48 Z', nr, 5)
    + deux(() => ell(-14, -3, 13, 6, orange, 4.5), 0)
    + forme('M0,-108 C30,-108 46,-80 46,-50 C46,-16 28,0 0,0 C-28,0 -46,-16 -46,-50 C-46,-80 -30,-108 0,-108 Z', nr,
        ovale(0, -38, 31, 38, blanc) + tache('M-30,-80 C-26,-92 -10,-96 0,-86 C10,-96 26,-92 30,-80 C30,-66 16,-58 0,-62 C-16,-58 -30,-66 -30,-80 Z', blanc) + ligne('M-34,-96 Q-20,-106 -4,-104', 5, nc))
    + path('M-42,-58 C-60,-62 -70,-48 -66,-36 C-58,-40 -50,-44 -40,-44 Z', nr, 5)
    + yeux(0, -80, 13, 5.5) + joues(0, -70, 22, 6, 4) + path('M-7,-72 L16,-80 L2,-64 Z', orange, 4) + ligne('M-2,-70 l12,-6', 2, '#D2601A'), 112, 366);
  // le seau et ses poissons (une queue, une tête qui dépassent)
  // le seau rouge pend à sa main ; deux poissons argentés en dépassent (une tête avec son œil, une queue)
  const queueP = (x, y, a) => tourne(path(`M${x - 5},${y + 6} L${x - 4},${y - 8} L${x - 15},${y - 22} Q${x},${y - 16} ${x + 15},${y - 22} L${x + 4},${y - 8} L${x + 5},${y + 6} Z`, poisson, 4.5)
    + ligne(`M${x - 6},${y - 17} l4,6 M${x + 6},${y - 17} l-4,6`, 2.5, pf), a, x, y);
  const teteP = (x, y, a) => tourne(path(`M${x - 12},${y + 8} C${x - 13},${y - 12} ${x - 5},${y - 28} ${x},${y - 30} C${x + 5},${y - 28} ${x + 13},${y - 12} ${x + 12},${y + 8} Z`, poisson, 4.5)
    + tache(`M${x - 3},${y - 27} C${x - 8},${y - 14} ${x - 8},${y} ${x - 6},${y + 8} L${x + 6},${y + 8} C${x + 8},${y} ${x + 8},${y - 14} ${x + 3},${y - 27} Z`, pf)
    + oeil(x - 5, y - 14, 3.6) + ligne(`M${x - 9},${y - 4} q9,5 18,0`, 2.5, '#2F5D86'), a, x, y);
  const seauP = ell(292, 306, 30, 8, sf, 5) + queueP(276, 306, -18) + teteP(304, 306, 14)
    + path('M262,306 Q292,320 322,306 L315,352 Q292,360 269,352 Z', seau, 6) + ligne('M262,306 Q292,320 322,306', 9) + ligne('M262,306 Q292,320 322,306', 3.5, sc)
    + ligne('M266,326 Q292,338 318,326', 4, fonce(seau, .8)) + ligne('M272,318 l3,30', 5, sc, { opacity: .7 })
    + path('M263,308 Q292,236 321,308', 'none', 5) + circ(264, 312, 4, '#C9CCD6', 3) + circ(320, 312, 4, '#C9CCD6', 3);
  const CHEMISE = 'M158,226 Q200,210 242,226 L250,302 Q200,314 150,302 Z';
  const poche = x => rect(x, 240, 24, 22, 4, kaki, 4) + path(`M${x - 1},238 h26 v7 q-13,7 -26,0 Z`, kaki, 4) + rond(x + 12, 243, 2.4, '#6B4A3A');
  return persoP({ peau: 1, cheveux: 'chignon', couleur: 'blond', penche: -6, manche: 'peau', jambes: olive,
    mainG: [130, 262, false, -.2], mainD: [292, 270, false, .25],
    tenue: { corps: forme(CHEMISE, kaki, ligne('M200,232 V306', 3.5, kf) + [252, 276, 296].map(y => rond(205, y, 2.4, '#6B4A3A')).join('') + ligne('M164,238 q-6,30 -8,58', 3.5, kf))
      + poche(164) + poche(212) + path('M178,216 L200,240 L222,216 L212,212 L200,226 L188,212 Z', kc, 5)
      + pave(150, 290, 100, 10, 0, '#6B4A3A') + ligne('M150,290 h100 M150,300 h100', 4) + rect(191, 287, 18, 16, 3, '#C9CCD6', 4) },
    surCorps: bande(164, 236, 130, 262, kaki, -.2, 14, 0, 20) + bande(164, 236, 130, 262, kc, -.2, 14, 20, 6) + bande(236, 236, 292, 270, kaki, .25, 14, 0, 22) + bande(236, 236, 292, 270, kc, .25, 14, 22, 6),
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 298, 24, 24, 6, olive)).join(''),
    pieds: deux(() => path('M164,316 h30 v30 q0,4 4,6 q6,4 6,10 v2 h-52 q-6,0 -6,-6 q0,-10 18,-12 Z', botte) + pave(164, 316, 30, 9, 2, boc) + ligne('M164,316 h30 M164,325 h30', 3.5) + ligne('M172,330 v20', 4, boc)),
    chapeau: ell(200, 70, 21, 8, botte, 5) + ligne('M188,64 v12 M200,62 v16 M212,64 v12', 2.5, bof),
    visage: { yeux: 'joie', bouche: 'grand' },
    objetDerriere: seauP,
    objet: manchot + main(130, 258, p) + main(292, 270, p) }); });

// ───────────────────────── L'ESCRIMEUSE ─────────────────────────
// Toute de blanc vêtue (veste à col montant fermée sur le côté, culotte, longues chaussettes), le masque grillagé sous le bras,
// elle lève son fleuret pour saluer, avec un clin d'œil ; sa queue de cheval châtain vole de l'autre côté.
ami('escrimeuse', () => { const p = PEAUX[0], blanc = '#FDFBF7', pli = '#D5DCE8', gris = '#9AA3B5', metal = '#E3E9F2', mf = '#9AA6B8', grille = '#3A3F55', grilleC = '#6A7085', bleu = '#3F7FD9', rouge = '#E0393E', chatain = CHEVEUX.chatain;
  const VESTE = 'M156,224 Q200,208 244,224 L252,304 Q200,316 148,304 Z';
  const veste = forme(VESTE, blanc, ligne('M222,228 Q236,262 246,300', 4, gris) + ligne('M168,236 q-6,30 -8,60 M206,250 q10,20 8,46', 3.5, pli) + [[230, 244], [236, 262], [241, 280]].map(([x, y]) => rond(x, y, 2.6, gris)).join(''))
    + path('M170,206 L172,226 Q200,238 228,226 L230,206 Q200,220 170,206 Z', blanc, 6) + ligne('M184,216 q16,8 32,0', 3, pli);
  const culotte = forme('M152,298 L248,298 L252,330 L206,330 L200,314 L194,330 L148,330 Z', blanc, ligne('M176,306 q-4,12 -10,20', 3.5, pli)) + deux(() => rond(160, 324, 2.6, gris));
  // le masque d'escrime : la grille bombée, la bavette blanche, le rebord
  const GRILLE = 'M-30,-34 C-30,-54 30,-54 30,-34 L28,8 C26,22 -26,22 -28,8 Z';
  const masqueE = place(forme(GRILLE, grille, [-24, -16, -8, 0, 8, 16, 24].map(x => ligne(`M${x},-56 V24`, 2, grilleC)).join('') + [-44, -34, -24, -14, -4, 6, 16].map(y => ligne(`M-34,${y} H34`, 2, grilleC)).join('') + ligne('M-18,-40 q10,-8 24,-6', 4, '#fff', { opacity: .35 }))
    + path('M-30,6 C-26,26 26,26 30,6 L34,30 Q0,48 -34,30 Z', blanc, 5) + ligne('M-20,30 q20,8 40,0', 3, pli) + path('M-32,-36 C-32,-58 32,-58 32,-36', 'none', 9) + path('M-32,-36 C-32,-58 32,-58 32,-36', 'none', 4, { stroke: metal }), 112, 278, 1, -18);
  // le fleuret : la poignée, la coquille ronde, la lame fine et son petit bouton au bout
  const fleuret = g(baton('M0,-14 L0,-150', 4.5, metal, 3) + circ(0, -153, 5.5, bleu, 3.5) + ell(0, -12, 23, 8, metal, 5) + path('M-23,-12 Q0,6 23,-12', 'none', 4) + ligne('M-14,-15 q8,-3 16,-2', 2.5, '#fff')
    + baton('M0,-6 V22', 6, '#4A4552', 3.5) + circ(0, 26, 5, metal, 3.5), 'translate(290 186) rotate(14)');
  const QUEUE = 'M138,96 C94,92 78,140 100,186 C110,196 124,190 126,176 C118,150 124,124 144,116 Z';
  return persoP({ peau: 0, cheveux: 'meche', couleur: 'chatain', penche: -5, manche: blanc, gants: blanc, jambes: blanc, chaussures: blanc,
    derriereTete: path(QUEUE, chatain) + ligne('M120,120 q-14,20 -10,52 M132,130 q-8,20 -4,40', 3.5, fonce(chatain, .78)),
    chapeau: tourne(ell(136, 106, 9, 12, rouge, 4.5) + ligne('M130,100 l4,4 M136,96 l2,6 M132,112 l5,-2', 2.2, fonce(rouge, .75)), -30, 136, 106),
    mainG: [128, 310, true, -.2], mainD: [290, 190, false, -.3],
    tenue: { corps: culotte + veste },
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), 326, 24, 24, 7, blanc) + ligne(`M${200 + (s < 0 ? -26 : 14)},334 h12`, 3, pli)).join(''),
    pieds: soulier(180, 341, blanc, 1, 0, 1, pave(-32, 16, 50, 7, 0, bleu)) + soulier(220, 341, blanc, -1, 0, 1, pave(-32, 16, 50, 7, 0, bleu)),
    visage: { yeux: 'clin', bouche: 'grand' },
    objetDerriere: masqueE + fleuret,
    objet: circ(128, 310, 12, blanc, 6) + ligne('M122,314 h12', 2.5, pli) + rect(278, 194, 26, 14, 5, blanc, 5) + circ(290, 186, 12, blanc, 6) + eclat(346, 52, 8, '#fff', 3) }); });

// ───────────────────────── LA CAVALIÈRE ─────────────────────────
// Bombe de velours noir à petite visière, longue natte brune passée devant l'épaule ; veste bleu marine à boutons dorés,
// col blanc ; le flot rouge du concours épinglé sur la veste ; culotte claire et hautes bottes noires bien cirées.
// Elle tend une carotte pour son poney, l'autre poing sur la hanche.
ami('cavaliere', () => { const p = PEAUX[3], marine = '#2F3E63', mc = '#4A5C8E', mf = '#1F2A47', noir = '#2E2A33', nc = '#5A5363', beige = '#F3E9D6', bf = '#D9C7A6',
    or = '#FFD23F', rouge = '#E0393E', rf = '#A8262C', brun = '#4A2A1C', bc = '#6E4532', carotte = '#F7962B', cf = '#D2601A', vert = '#5DBB63', vf = '#3E9A46', blanc = '#FDFBF7';
  const bombe = path('M122,124 C114,66 158,44 200,44 C242,44 286,66 278,124 Q200,104 122,124 Z', noir) + ligne('M140,96 Q148,68 178,56', 8, nc) + ligne('M200,50 V106', 3, nc) + circ(200, 46, 7, noir, 4)
    + path('M134,120 Q200,102 266,120 Q260,136 200,134 Q140,136 134,120 Z', noir, 6) + ligne('M154,124 Q200,113 246,124', 3, nc)
    + deux(() => ligne('M126,128 Q128,184 152,208 Q174,224 200,226', 4));
  // la natte : des mailles qui se chevauchent, nouée d'un ruban rouge, la petite houppe au bout
  const maille = (x, y, a) => tourne(ell(x, y, 12, 9, brun, 4.5) + ligne(`M${x - 6},${y - 1} q6,4 12,0`, 2.5, bc), a, x, y);
  const natteH = maille(136, 184, 10) + maille(139, 196, -40);
  const natteB = [[142, 208, 10], [146, 220, -40], [150, 232, 10], [153, 244, -40]].map(([x, y, a]) => maille(x, y, a)).join('')
    + path('M148,252 Q142,266 150,276 Q154,270 156,274 Q160,268 164,272 Q166,260 160,252 Z', brun, 4)
    + path('M154,254 C140,244 136,262 154,256 Z', rouge, 4) + path('M156,254 C170,244 174,262 156,256 Z', rouge, 4) + circ(155, 255, 4, rouge, 3.5);
  const VESTE = 'M158,224 Q200,208 242,224 L248,288 Q253,296 249,304 Q200,314 151,304 Q147,296 152,288 Z';
  const veste = forme(VESTE, marine, ligne('M200,250 V314', 4, mf) + ligne('M168,240 q-6,26 -8,46', 3.5, mc) + ligne('M158,286 h24 M218,286 h24', 4, mf))
    + path('M182,216 L200,250 L218,216 Z', blanc, 5) + path('M193,220 h14 l-2,22 h-10 Z', blanc, 4) + circ(200, 232, 3.5, or, 2.5)
    + deux(() => path('M178,216 L200,252 L190,258 L168,226 Z', mc, 5)) + [268, 288].map(y => circ(200, y, 4.5, or, 3)).join('');
  // le flot (la rosette du concours) : les deux rubans, la collerette plissée, le bouton doré
  const flot = g(path('M-8,8 L-16,40 L-9,36 L-4,42 L0,10 Z', rouge, 4) + path('M8,8 L16,40 L9,36 L4,42 L0,10 Z', rf, 4)
    + path(bosses(0, 0, 17, 17, 12, .75), rouge, 4.5) + ligne([...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return `M${n(9 * Math.cos(a))},${n(9 * Math.sin(a))} L${n(15 * Math.cos(a))},${n(15 * Math.sin(a))}`; }).join(' '), 2.2, rf)
    + circ(0, 0, 8, or, 4) + rond(-3, -3, 2.5, '#fff', { opacity: .8 }), 'translate(228 270)');
  const BOTTE = 'M-13,0 Q0,-5 13,0 L13,37 Q13,40 9,40 L-26,40 Q-37,40 -37,32 Q-37,23 -25,22 L-13,21 Z';
  const botte = (x, sens) => g(forme(BOTTE, noir, ligne('M-5,5 V17', 4.5, nc) + ligne('M-30,27 q4,-3 9,-3', 3, nc) + pave(-40, 35, 60, 8, 0, '#1E1A22')) + rect(2, 38, 11, 5, 1.5, '#1E1A22', 3), `translate(${x} 330) scale(${sens} 1)`);
  const carotteD = place(path('M0,-10 C18,-10 42,-5 56,0 C42,5 18,10 0,10 Q-5,0 0,-10 Z', carotte, 5) + ligne('M14,-7 l3,5 M27,-5 l3,5 M39,-3 l2,4', 2.5, cf)
    + path('M-1,-4 C-10,-22 -20,-28 -28,-24 C-22,-14 -12,-8 -1,-2 Z', vert, 4) + path('M-1,0 C-16,-8 -30,-6 -36,2 C-24,6 -12,4 -1,2 Z', vf, 4) + path('M-1,3 C-10,10 -16,20 -14,28 C-6,22 -2,12 0,5 Z', vert, 4), 292, 214, 1, -16);
  return persoP({ peau: 3, cheveux: 'cotes', couleur: brun, manche: marine, mainG: [148, 292, false, -1.3], mainD: [292, 216, false, -.2],
    fond: eclat(338, 160, 7, '#fff', 3) + eclat(78, 214, 6, '#fff', 3),
    derriereTete: natteH,
    tenue: { corps: veste + flot },
    surCorps: bande(236, 236, 292, 216, blanc, -.2, 14, 46, 6),
    bas: deux(() => path('M168,294 h24 v40 h-24 Q156,312 168,294 Z', beige) + ligne('M175,306 q-2,10 0,22', 3, bf)),
    pieds: botte(180, 1) + botte(220, -1),
    visage: { yeux: 'cils', bouche: 'grand' }, chapeau: bombe,
    objet: carotteD + main(292, 216, p), devant: natteB }); });

// ───────────────────────── LA BASKETTEUSE EN FAUTEUIL ─────────────────────────
// Assise bien droite dans son fauteuil de sport : deux grandes roues inclinées (pneu, flasque, rayons, moyeu et main courante),
// le siège, le cadre rose, le repose-pieds et ses petites roulettes. Maillot violet bordé de jaune, médaille d'or au cou,
// longues tresses perlées et bandeau ; une main sur sa roue, l'autre lève le ballon à bout de bras : une championne !
ami('basketteuse-en-fauteuil', () => { const p = PEAUX[4], violet = '#7E57C2', vf = '#5E3FA0', vc = '#A585E0', jaune = '#FFD23F', jf = '#D9A21F', nT = '#5A4A54',
    pneu = '#3A3F55', pc = '#5E6480', disque = '#BFE9E6', dc = '#86CBC5', metal = '#E3E9F2', cadre = '#E8458B', blanc = '#FDFBF7', bleu = '#3F7FD9', rouge = '#E0393E';
  // une grande roue (vue un peu de biais) : s = -1 à gauche, 1 à droite (la main courante est du côté extérieur)
  const roue = (cx, cy, a, s) => tourne(ell(cx, cy, 29, 60, pneu, 8) + ligne(`M${cx - s * 22},${cy - 40} Q${cx - s * 28},${cy} ${cx - s * 22},${cy + 40}`, 3.5, pc)
    + ell(cx + s * 2, cy, 21, 49, disque, 5)
    + ligne([0, 30, 60, 90, 120, 150].map(d => { const r = d * Math.PI / 180; return `M${n(cx + s * 2 - 19 * Math.cos(r))},${n(cy - 47 * Math.sin(r))} L${n(cx + s * 2 + 19 * Math.cos(r))},${n(cy + 47 * Math.sin(r))}`; }).join(' '), 2.5, dc)
    + ell(cx + s * 2, cy, 7, 11, metal, 4)
    + ell(cx + s * 8, cy, 25, 54, 'none', 10) + ell(cx + s * 8, cy, 25, 54, 'none', 4, { stroke: metal })
    + ligne(`M${cx + s * 8 - 12},${cy - 40} q4,-8 12,-11`, 3, '#fff'), a, cx, cy);
  const chassis = baton('M116,320 H284', 8, cadre, 4) + roue(116, 320, 12, -1) + roue(284, 320, -12, 1) + path('M140,298 Q200,288 260,298 L256,320 Q200,328 144,320 Z', pneu, 5) + ligne('M150,304 Q200,296 250,304', 3, pc);
  const avant = deux(() => baton('M142,322 Q152,342 158,358', 8, cadre, 4) + ligne('M158,362 v6', 5) + ell(158, 374, 6, 7.5, pneu, 4)) + baton('M150,360 Q200,368 250,360', 9, cadre, 4);
  // assise : les genoux devant, les tibias, les baskets posées sur le repose-pieds
  const BASKET = 'M-14,4 Q-15,-8 -8,-12 L8,-12 Q15,-8 14,4 L14,8 Q14,13 9,13 L-9,13 Q-14,13 -14,8 Z';
  const jambes = deux(() => jambe('M179,324 L180,342', p, 18) + ell(178, 320, 15, 12, p, 6) + ligne('M171,321 q7,5 14,0', 2.5, fonce(p, .8))
    + g(forme(BASKET, blanc, pave(-16, 7, 32, 8, 0, violet) + ligne('M-12,4 Q0,0 12,4', 3, '#C9CCD6') + ligne('M-5,-7 h10 M-5,-2 h10', 2.5, '#9AA3B5')), 'translate(180 348)'));
  const SHORT = 'M148,288 L252,288 Q258,300 254,314 L208,316 Q200,310 192,316 L146,314 Q142,300 148,288 Z';
  const short = forme(SHORT, violet, deux(() => ligne('M150,292 Q146,304 150,316', 7, jaune)));
  const maillot = forme(CORPS, violet, ligne('M168,240 q-6,28 -8,54', 3.5, vf) + pave(150, 296, 100, 20, 0, vf))
    + deux(() => ligne('M159,228 Q172,238 165,258', 5, jaune)) + path('M180,218 Q200,246 220,218', 'none', 10) + path('M180,218 Q200,246 220,218', 'none', 5, { stroke: jaune });
  const medaille = deux(() => ligne('M184,220 L198,256', 12) + ligne('M184,220 L198,256', 6.5, bleu)) + circ(200, 266, 13, jaune, 5) + etoile(200, 266, 7, jf, 2.5) + rond(195, 261, 2.5, '#fff', { opacity: .8 });
  const tresses = deux(() => ligne('M126,166 Q120,226 124,284 M140,172 Q136,230 140,290', 3, nT)) + deux(() => circ(122, 292, 4.5, jaune, 3) + circ(137, 297, 4.5, jaune, 3) + circ(151, 290, 4.5, jaune, 3));
  const bandeau = path('M124,124 Q200,92 276,124 L277,138 Q200,108 123,138 Z', jaune) + ligne('M140,122 l4,9 M160,113 l3,10 M180,108 l2,10 M200,106 v10 M220,108 l-2,10 M240,113 l-3,10 M260,122 l-4,9', 2.5, jf);
  const mB = [298, 128];
  return persoP({ peau: 4, cheveux: 'long', couleur: 'noir', manche: 'peau', mainG: [122, 270, false, .2], mainD: [mB[0], mB[1], false, -.3],
    fond: eclat(350, 64, 8, '#fff', 3) + eclat(246, 50, 6, '#fff', 3) + etoile(352, 126, 9, '#fff', 3.5),
    derriereTete: tresses, derriere: chassis, objetDerriere: avant,
    tenue: { corps: short + maillot + medaille },
    surCorps: bande(164, 236, 122, 270, jaune, .2, 14, 40, 8) + bande(236, 236, mB[0], mB[1], jaune, -.3, 14, 108, 9),
    bas: jambes, pieds: '',
    visage: { yeux: 'cils', bouche: 'grand' }, chapeau: bandeau,
    objet: OB.basket(302, 94, 30) + main(mB[0], mB[1], p) }); });

// ───────────────────────── LE BÛCHERON ─────────────────────────
// Chemise à gros carreaux rouges et noirs, manches retroussées, bretelles ; bonnet vert à pompon, grosse barbe rousse ;
// une bûche sous le bras (on voit ses cernes) et, dans l'autre main, sa scie à bûches tenue par l'arceau, la lame vers le sol.
ami('bucheron', () => { const p = PEAUX[2], rouge = '#E0393E', rn = '#4A2630', vertB = '#3E7A4A', vbf = '#2A5A36', vbc = '#F3E9D6', barbeC = '#8A4A26', bbf = '#5E2E14', bbc = '#B06A3C',
    jean = '#3F5A8A', ecorce = '#8A5A34', ef = '#5E3A1E', bois = '#F2D49B', cerne = '#C99A5A', orange = '#F7962B', of = '#C9701A', lame = '#DDE4EE', lf = '#9AA6B8', cuir = '#7A4E2E', blanc = '#FDFBF7';
  const CHEMISE = 'M156,224 Q200,208 244,224 L252,304 Q200,316 148,304 Z';
  let car = ''; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 === 0) car += pave(140 + i * 16, 206 + j * 16, 16, 16, 0, rn);
  const chemise = forme(CHEMISE, rouge, car + ligne('M200,230 V312', 4)) + [250, 274].map(y => circ(208, y, 3.2, blanc, 2.5)).join('')
    + path('M178,214 L200,236 L222,214 L214,208 L200,224 L186,208 Z', rouge, 5)
    + deux(() => ligne('M176,222 Q170,262 174,304', 14) + ligne('M176,222 Q170,262 174,304', 7, cuir) + rect(167, 290, 14, 11, 2, '#C9CCD6', 3));
  const revers = (ex, ey, mx, my, courbe) => bande(ex, ey, mx, my, rouge, courbe, 14, 0, 18) + bande(ex, ey, mx, my, rn, courbe, 14, 6, 6)
    + ligne(dBras(ex, ey, mx, my, courbe), 26, T, { 'stroke-dasharray': '0 18 8 3000', 'stroke-linecap': 'butt' }) + ligne(dBras(ex, ey, mx, my, courbe), 19, rouge, { 'stroke-dasharray': '0 19 6 3000', 'stroke-linecap': 'butt' });
  // la bûche, vue un peu de biais : l'écorce, la tranche claire avec ses cernes
  const buche = path('M98,262 L150,248 L156,296 L100,310 Z', ecorce, 6) + ligne('M112,266 l30,-8 M114,300 l32,-8 M120,284 l18,-5', 3.5, ef)
    + ell(98, 286, 20, 25, bois, 6) + ell(98, 286, 13, 17, 'none', 3, { stroke: cerne }) + ell(98, 286, 6, 8, 'none', 3, { stroke: cerne }) + ligne('M98,286 l-12,-14', 2.5, cerne);
  // la scie à bûches, tenue par le haut de l'arceau, la lame (petites dents) en bas
  const scie = pave(252, 330, 84, 9, 2, lame) + path(`M252,339 ${[...Array(12)].map((_, i) => `l3.5,4 l3.5,-4`).join(' ')}`, lame, 2.5) + ligne('M252,330 h84 M252,339 h84', 3)
    + baton('M256,336 Q258,292 294,288 Q330,292 332,336', 8, orange, 4) + ligne('M268,300 Q280,292 294,291', 3, '#FFC98A') + rect(246, 326, 14, 18, 4, '#33303A', 4) + rect(328, 326, 14, 18, 4, '#33303A', 4);
  const bonnet = path('M126,124 C120,66 160,44 200,44 C240,44 280,66 274,124 Z', vertB) + ligne('M156,62 Q152,90 152,118 M178,50 V118 M200,46 V118 M222,50 V118 M244,62 Q248,90 248,118', 3, vbf)
    + path('M118,112 Q200,92 282,112 L284,138 Q200,118 116,138 Z', vertB, 6) + ligne([...Array(13)].map((_, i) => `M${130 + i * 12},${n(114 - Math.sin(Math.PI * i / 12) * 14)} v${n(16 + Math.sin(Math.PI * i / 12) * -4)}`).join(' '), 3, vbf)
    + path(bosses(200, 40, 18, 16, 10, .8), vbc, 5);
  const barbe_ = forme('M124,150 C120,222 160,268 200,270 C240,268 280,222 276,150 C272,178 262,192 246,198 Q230,202 220,194 Q210,188 200,190 Q190,188 180,194 Q170,202 154,198 C138,192 128,178 124,150 Z', barbeC,
      ligne('M150,214 q4,16 12,24 M172,222 q2,18 8,30 M200,226 v30 M228,222 q-2,18 -8,30 M250,214 q-4,16 -12,24', 4, bbf) + ligne('M136,196 q6,10 14,16', 4, bbc));
  const moustache = deux(() => path('M200,182 C192,172 174,172 166,182 C172,189 188,190 200,187 Z', barbeC, 5));
  const mS = [294, 290];
  return persoP({ peau: 2, cheveux: 'cotes', couleur: barbeC, manche: 'peau', jambes: jean, chaussures: cuir, bottes: true, ...SANS_BRAS,
    tenue: { corps: chemise },
    sousVisage: barbe_, surVisage: moustache, visage: { bouche: 'grand', db: 34 }, chapeau: bonnet,
    objetDerriere: '',
    objet: buche + manche(164, 236, 116, 304, p, -.55, 14) + revers(164, 236, 116, 304, -.55) + main(116, 304, p)
      + scie + manche(236, 236, mS[0], mS[1], p, .25, 14) + revers(236, 236, mS[0], mS[1], .25) + main(mS[0], mS[1], p) }); });

// ───────────────────────── LE GARDIEN DE PHARE ─────────────────────────
// Grand ciré jaune (fermé par des olives de bois), bonnet de laine bleu, belle barbe blanche et gros sourcils ;
// il lève bien haut sa lanterne allumée et nous fait coucou. Deux petites étoiles : c'est le soir.
ami('gardien-de-phare', () => { const p = PEAUX[1], cire = '#FFE45C', cf = '#E3B52A', cc = '#FFF6B8', bleu = '#2F5DA8', bc = '#4A78C8', bf = '#1F4380', blanc = '#F4F6FA', bl = '#C9CCD6',
    marine = '#2F3E63', noir = '#33303A', bois = '#8A5A3A', rouge = '#D8343A', rfo = '#A82830', verre = '#FFF2B0', flamme = '#F7962B';
  const CIRE = 'M156,222 Q200,206 244,222 L264,330 Q200,344 136,330 Z';
  const olive = y => ligne(`M200,${y - 9} q-12,0 -14,9 q2,9 14,9`, 3, '#6B4A3A') + rect(194, y - 4, 22, 8, 4, bois, 3.5);
  const ciré = forme(CIRE, cire, ligne('M200,230 V340', 4, cf) + ligne('M170,240 q-10,40 -18,86 M232,240 q10,40 18,86', 4, cf) + ligne('M180,244 q-6,30 -10,60', 5, cc) + pave(120, 318, 160, 30, 0, cf) + ligne('M120,318 H280', 3.5, '#C99A1A'))
    + deux(() => path('M150,288 h30 v8 q-15,6 -30,0 Z', cire, 4)) + [252, 278, 304].map(olive).join('')
    + path('M164,202 L166,234 Q200,248 234,234 L236,202 Q200,224 164,202 Z', cire, 6) + ligne('M172,216 Q200,232 228,216', 3, cf);
  const bonnet = path('M128,120 C124,70 160,52 200,52 C240,52 276,70 272,120 Z', bleu) + ligne('M158,66 Q154,92 154,116 M180,57 V116 M200,54 V116 M220,57 V116 M242,66 Q246,92 246,116', 3, bf)
    + path('M120,110 Q200,90 280,110 L282,136 Q200,116 118,136 Z', bc, 6) + ligne([...Array(13)].map((_, i) => `M${132 + i * 11.3},${n(112 - Math.sin(Math.PI * i / 12) * 13)} v16`).join(' '), 3, bf);
  const barbeG = forme('M126,156 C120,218 160,254 200,256 C240,254 280,218 274,156 C270,182 258,194 244,198 Q230,202 220,194 Q210,188 200,190 Q190,188 180,194 Q170,202 156,198 C142,194 130,182 126,156 Z', blanc,
      ligne('M156,212 q4,12 12,20 M180,222 q2,12 6,22 M220,222 q-2,12 -6,22 M244,212 q-4,12 -12,20', 3.5, bl));
  const moustache = deux(() => path('M200,182 C194,173 178,170 168,178 C166,187 186,190 200,187 Z', blanc, 5)) + deux(() => path('M156,140 Q168,128 186,134 Q182,142 170,142 Q162,144 156,140 Z', blanc, 4));
  // la lanterne : l'anse, le chapeau rouge, le verre et sa flamme, les barreaux, le réservoir ; elle éclaire tout autour
  const lx = 300, ly = 186;
  const halo = rond(lx, ly + 46, 62, '#FFF6C8', { opacity: .6 }) + rond(lx, ly + 46, 42, '#FFFBE0', { opacity: .7 });
  const lanterne = path(`M${lx - 16},${ly + 6} Q${lx},${ly - 26} ${lx + 16},${ly + 6}`, 'none', 5)
    + path(`M${lx - 20},${ly + 14} L${lx - 12},${ly + 2} H${lx + 12} L${lx + 20},${ly + 14} Z`, rouge, 5) + rect(lx - 6, ly - 4, 12, 7, 2, rouge, 3.5)
    + ell(lx, ly + 34, 19, 22, verre, 5) + path(`M${lx},${ly + 18} C${lx + 9},${ly + 28} ${lx + 8},${ly + 44} ${lx},${ly + 44} C${lx - 8},${ly + 44} ${lx - 9},${ly + 28} ${lx},${ly + 18} Z`, flamme, 3.5)
    + path(`M${lx},${ly + 28} C${lx + 4},${ly + 33} ${lx + 4},${ly + 41} ${lx},${ly + 41} C${lx - 4},${ly + 41} ${lx - 4},${ly + 33} ${lx},${ly + 28} Z`, '#FFE45C', 0)
    + ligne(`M${lx - 12},${ly + 16} Q${lx - 22},${ly + 34} ${lx - 12},${ly + 52} M${lx + 12},${ly + 16} Q${lx + 22},${ly + 34} ${lx + 12},${ly + 52} M${lx - 19},${ly + 34} H${lx + 19}`, 3.5)
    + rect(lx - 22, ly + 52, 44, 15, 5, rouge, 5) + ligne(`M${lx - 16},${ly + 58} h12`, 3, '#FF8A7A');
  return persoP({ peau: 1, cheveux: 'cotes', couleur: 'blanc', manche: cire, jambes: marine, chaussures: noir, bottes: true, mainG: [104, 192, false, .45], mainD: [lx, ly - 18, false, -.3],
    fond: halo + eclat(80, 92, 8, '#fff', 3) + eclat(110, 56, 5.5, '#fff', 3) + eclat(346, 196, 6, '#fff', 3) + ligne('M76,170 q-6,12 0,24 M64,164 q-9,18 0,36', 4),
    tenue: { corps: ciré },
    surCorps: bande(164, 236, 104, 192, cf, .45, 14, 52, 7) + bande(236, 236, lx, ly - 18, cf, -.3, 14, 70, 7),
    sousVisage: barbeG, surVisage: moustache, visage: { bouche: 'grand', db: 34 }, chapeau: bonnet,
    objet: g(lanterne, `translate(${lx} ${ly - 18}) scale(1.2) translate(${-lx} ${-(ly - 18)})`) + main(lx, ly - 18, p) }); });

module.exports = L;

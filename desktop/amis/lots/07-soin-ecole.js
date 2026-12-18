// CEUX QUI SOIGNENT, L'ÉCOLE, LA VILLE, LES SAVANTS (lot 07) : l'informaticienne, l'archéologue, le libraire, l'ambulancier,
// la pharmacienne, l'opticien, le kiné, l'orthophoniste, l'astronome, l'écolière, l'écolier, la conductrice de bus,
// le livreur, le journaliste, la nounou.
// (Des personnes inventées : aucun logo, aucune marque, rien d'écrit : des lignes et des formes à la place du texte.)
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, TETE, bras, perso,
  CH, OB, lunettes, moustache, barbe, cape, masque, tuyau, oeil, joue, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (un manche, une sangle, une tige)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// un contour tout en bosses (des cheveux frisés, une touffe, un nuage) : nb arcs autour d'une ellipse
const bosses = (cx, cy, rx, ry, nb, gonfle = .62, a0 = 0) => { let d = '';
  for (let i = 0; i <= nb; i++) { const a = a0 + i * 2 * Math.PI / nb, x = n(cx + rx * Math.cos(a)), y = n(cy + ry * Math.sin(a));
    if (!i) d = `M${x},${y}`; else { const b = a0 + (i - 1) * 2 * Math.PI / nb, r = n(Math.hypot(rx * Math.cos(a) - rx * Math.cos(b), ry * Math.sin(a) - ry * Math.sin(b)) * gonfle); d += ` A${r},${r} 0 0 1 ${x},${y}`; } }
  return d + ' Z'; };
// plusieurs formes réunies sous un seul contour (un os à quatre bosses, un nuage) : le trait d'abord, puis les aplats par-dessus
const silhouette = (ds, c, w = 8) => ds.map(d => tache(d, T, { stroke: T, 'stroke-width': 2 * w, 'stroke-linejoin': 'round' })).join('') + ds.map(d => tache(d, c)).join('');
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
const main = (x, y, p, r = 11) => circ(x, y, r, p, 6);
// une main qui montre (le poing et l'index tendu dans la direction a, en degrés : 0 = vers la droite, −90 = vers le haut)
const doigt = (x, y, p, a = -90, r = 11) => tourne(path(`M${x + r * .2},${y - 6} h${r * 1.7} q6,0 6,6 q0,6 -6,6 h${-r * 1.7} Z`, p, 5), a, x, y) + circ(x, y, r, p, 6) + tourne(ligne(`M${x + 2},${y - 2} q5,1 7,6`, 2.6, fonce(p, .78)), a, x, y);
// le pouce levé : le poing, le pouce dressé au-dessus
const pouce = (x, y, p, r = 11) => path(`M${x - 4},${y - 6} q-2,-16 6,-18 q7,-1 6,8 l-2,10 Z`, p, 5) + circ(x, y, r, p, 6) + ligne(`M${x - 7},${y + 1} h12 M${x - 7},${y + 6} h11`, 2.4, fonce(p, .78));
const SANS_BRAS = { mainG: [186, 262], mainD: [214, 262] };      // les bras du petit personnage, cachés derrière le corps
// une jambe d'un seul trait épais ; un soulier (la cheville en haut au milieu, le bout vers la gauche ; sens = −1 : vers la droite)
const jambe = (d, c, l = 16) => ligne(d, l + 16, T) + ligne(d, l, c);
const SOULIER = 'M-17,0 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z';
const soulier = (x, y, c, sens = 1, a = 0, k = 1, dedans = '') => g(forme(SOULIER, c, dedans, n(8 / k)), `translate(${x} ${y}) rotate(${a}) scale(${sens * k} ${k})`);
const deuxSouliers = (c, dedans = '') => soulier(180, 341, c, 1, 0, 1, dedans) + soulier(220, 341, c, -1, 0, 1, dedans);
// des baskets : le dessus coloré, la semelle blanche, les lacets
const basket = (x, y, c, sens = 1, a = 0) => soulier(x, y, c, sens, a, 1, pave(-34, 16, 52, 9, 0, '#FDFBF7') + ligne('M-34,16 h52', 3) + ligne('M-12,2 l6,5 M-5,0 l6,5', 2.6, '#FDFBF7'));
// un jambage de pantalon droit (de la taille aux chevilles), avec ses dedans
const jambage = (s, c, dedans = '', haut = 298, bas = 344) => forme(`M${s < 0 ? 168 : 208},${haut} h24 v${bas - haut} h-24 Z`, c, dedans);
// des lunettes rondes (cx, cy : le milieu des deux verres), d'une couleur de monture
const besicles = (c, r = 17, y = 158, e = 30, w = 5) => deux(() => circ(200 - e, y, r, '#fff', w, { 'fill-opacity': .32, stroke: c }) + ligne(`M${200 - e - r * .55},${y - r * .45} q${r * .3},${-r * .35} ${r * .65},${-r * .35}`, 2.6, '#fff', { opacity: .9 })
  + ligne(`M${200 - e - r},${y - 3} L126,${y - 9}`, w - .5, c)) + ligne(`M${200 - e + r},${y - 1} q${e - r},${-7} ${2 * (e - r)},0`, w - .5, c);
// des sourcils (un petit arc au-dessus de chaque œil)
const sourcils = (c = T, y = 134, e = 30, w = 4.5, k = 1) => deux(() => ligne(`M${200 - e - 11 * k},${y + 2} q${11 * k},${-8 * k} ${22 * k},0`, w, c));
// des taches de rousseur
// les yeux et les joues seuls (la bouche se dessine à part)
const sansBouche = (o = {}) => yeux(200, 158, o.ecart ?? 30, o.r ?? 9.5, o.yeux || 'rond') + joues(200, 177, (o.ecart ?? 30) + 17);
// la langue qui pointe au coin du sourire (quand on s'applique)
const langue = (cx = 200, y = 182, cote = 1) => path(`M${cx + cote * 2},${y + 5} q${cote * 4},11 ${cote * 12},7 q${cote * 4},-4 ${cote * 1},-10 Z`, '#F77E93', 4) + ligne(`M${cx + cote * 7},${y + 7} l${cote * 2},5`, 2.4, '#D8566E')
  + ligne(`M${cx - 12},${y} q12,11 24,0`, 5.5);
const rousseur = (c = '#D9895E') => [[160, 178], [167, 185], [174, 178], [226, 178], [233, 185], [240, 178]].map(([x, y]) => rond(x, y, 2.2, c)).join('');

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

// ───────────────────────── L'INFORMATICIENNE ─────────────────────────
// Un gros chignon frisé tout rond tenu par un bandeau corail, un sweat violet à capuche (les cordons, la poche ventrale),
// son casque audio posé autour du cou ; elle tient son ordinateur portable ouvert et nous montre l'écran :
// des lignes de couleur (son programme) et un petit dessin (un soleil sur une colline).
ami('informaticienne', () => { const p = PEAUX[4], noir = '#2E2226', nc = '#5A4650', violet = '#7E57C2', vf = '#5E3FA0', vc = '#A98BE6', corail = '#FF7A6B', cof = '#D9564A',
    turq = '#22B5B0', tf = '#11908C', jean = '#3B4A7A', jc = '#5A6CA6', gris = '#C9D2E0', gf = '#8A93A8', ecran = '#22284A', jaune = '#FFD23F', vert = '#5DBB63', rose = '#F27CA8', bleu = '#5C8DF0', blanc = '#FDFBF7';
  // les cheveux : le gros chignon frisé (derrière), la calotte (devant), le bandeau corail entre les deux
  const PUFF = bosses(200, 50, 50, 38, 14, .6, .1);
  const chignon = forme(PUFF, noir, ligne('M168,40 q8,-8 16,-2 M206,26 q10,-4 16,4 M234,52 q8,0 10,8 M176,66 q6,-6 14,-2 M150,48 q2,-8 10,-10', 3.5, nc) + ligne('M164,30 q14,-14 34,-14', 6, '#fff', { opacity: .18 }));
  const CALOTTE = 'M122,152 C112,86 158,70 200,70 C242,70 288,86 278,152 C270,128 252,114 236,112 C226,118 214,116 206,110 C196,118 182,118 172,110 C160,114 132,124 122,152 Z';
  const calotte = forme(CALOTTE, noir, ligne('M140,104 q6,-6 12,-2 M170,90 q6,-6 12,-2 M220,88 q6,-6 12,-2 M252,104 q6,-6 12,-2', 3, nc));
  const bandeau = forme('M128,102 C146,80 172,72 200,72 C228,72 254,80 272,102 L264,112 C246,94 226,86 200,86 C174,86 154,94 136,112 Z', corail, ligne('M146,92 Q170,78 196,78', 3.5, '#FFB0A6'))
    + path('M262,92 q22,-22 34,-8 q-6,14 -28,16 Z', corail, 5) + path('M266,100 q26,0 28,16 q-14,6 -30,-8 Z', corail, 5) + circ(264, 98, 7, cof, 4);
  // le sweat à capuche : la capuche rabattue autour du cou, les cordons, la poche ventrale
  const SWEAT = 'M156,224 Q200,208 244,224 L252,306 Q200,318 148,306 Z';
  const sweat = forme(SWEAT, violet, ligne('M166,240 q-6,30 -8,58', 3.5, vf) + pave(140, 292, 120, 20, 0, vf) + ligne('M148,292 Q200,302 252,292', 3.5))
    + forme('M168,262 Q200,256 232,262 L238,292 Q200,298 162,292 Z', violet, ligne('M172,270 q-2,10 -4,18', 3, vc)) + ligne('M170,264 L164,292 M230,264 L236,292', 3.5)
    + path('M164,222 Q200,250 236,222 Q232,212 220,210 Q200,228 180,210 Q168,212 164,222 Z', vc, 5)
    + baton('M190,232 L188,258', 2.5, blanc, 2.5) + baton('M210,232 L213,256', 2.5, blanc, 2.5) + rect(184, 256, 8, 7, 3, corail, 2.5) + rect(209, 254, 8, 7, 3, corail, 2.5);
  // le casque audio autour du cou : l'arceau (derrière), les deux grosses oreillettes sur les épaules
  const arceau = baton('M160,240 C140,196 166,184 200,184 C234,184 260,196 240,240', 7, turq, 4.5);
  const oreillette = (x, a, s) => tourne(rect(x - 16 + s * 5, 214, 14, 38, 6, '#3A3F55', 5) + rect(x - 17, 212, 30, 42, 14, turq, 6) + rect(x - 10, 219, 16, 28, 8, tf, 0) + ligne(`M${x - 9},223 q4,-4 10,-4`, 3, '#8FE6E0'), a, x, 232);
  // l'ordinateur portable : l'écran tourné vers nous (des lignes de couleur, un petit dessin), et le dessous du clavier
  const ox = 252, oy = 286;
  const ordi = tourne(rect(ox - 62, oy + 34, 124, 12, 5, gris, 5) + ligne(`M${ox - 50},${oy + 40} h100`, 2.6, gf)
      + rect(ox - 58, oy - 44, 116, 80, 9, gris, 6) + rect(ox - 50, oy - 37, 100, 64, 4, ecran, 4)
      + [[0, 30, rose], [1, 18, jaune], [2, 38, turq], [3, 24, vert], [4, 32, bleu]].map(([i, l, c], k) => pave(ox - 44 + (k % 2) * 8, oy - 31 + i * 11, l, 6, 3, c)).join('')
      + rect(ox + 2, oy - 31, 42, 52, 4, '#8ED6F7', 3.5) + path(`M${ox + 3},${oy + 20} Q${ox + 18},${oy + 2} ${ox + 43},${oy + 10} V${oy + 20} Z`, vert, 3) + circ(ox + 30, oy - 16, 7, jaune, 3)
      + rond(ox, oy - 40, 2.2, '#3A3F55') + ligne(`M${ox - 54},${oy - 30} l10,-10`, 3, '#fff', { opacity: .6 }), -6, ox, oy);
  return persoP({ peau: 4, cheveux: 'rien', penche: -5, ...SANS_BRAS,
    derriereTete: chignon, derriere: arceau,
    tenue: { corps: sweat },
    bas: jambage(-1, jean, ligne('M184,304 v36', 3, jc)) + jambage(1, jean, ligne('M216,304 v36', 3, jc)),
    pieds: basket(182, 341, rose) + basket(218, 341, rose, -1),
    visage: { yeux: 'clin', bouche: 'grand' }, chapeau: calotte + bandeau,
    objet: manche(164, 236, 196, 296, violet, .7, 15) + manche(236, 236, 304, 322, violet, -.4, 15)
      + oreillette(168, -18, 1) + miroir(oreillette(168, -18, 1)) + ordi + main(194, 284, p) + main(306, 324, p) + eclat(320, 196, 7, '#fff', 3) + eclat(338, 226, 4.5, '#fff', 3) }); });

// ───────────────────────── L'ARCHÉOLOGUE ─────────────────────────
// Chapeau de brousse kaki (un bord relevé et épinglé d'une cocarde), barbe courte et une trace de terre sur la joue,
// chemise aux manches retroussées, foulard rouge, gilet vert olive plein de poches (un crayon, une petite truelle) ;
// il brandit fièrement un gros os de dinosaure qu'il vient de dégager, et tient son pinceau de l'autre main.
ami('archeologue', () => { const p = PEAUX[1], kaki = '#D9B97A', kf = '#A8864A', kc = '#F0DCAE', brun = '#6B4A2A', chat = '#8A522A', chf = '#5E3418', olive = '#7E8A45', of = '#5A6330', oc = '#AAB56E',
    creme = '#F6EEDC', crf = '#D9CDB4', rouge = '#E0393E', rf = '#B52A30', os = '#F0DFB4', osf = '#C9AE78', osc = '#FFF6DE', bois = '#D9A05B', boisF = '#9A6430', acier = '#C9D2E0', botte = '#7A4E2E', pant = '#8E7656', pf = '#6E5A40';
  // le chapeau de brousse : la calotte cabossée, le ruban, le grand bord (relevé à gauche et épinglé)
  const BORD = 'M96,128 Q102,108 136,104 Q200,96 264,104 Q298,108 304,128 Q308,142 290,140 Q270,124 200,120 Q130,124 110,140 Q92,142 96,128 Z';
  const chapeau = baton('M122,132 Q118,200 196,228', 2.5, kf, 2) + baton('M278,132 Q282,200 204,228', 2.5, kf, 2)
    + forme(BORD, kaki, ligne('M104,130 Q130,114 200,110 Q270,114 296,130', 3, kf, { 'stroke-dasharray': '6 5' }) + ligne('M110,122 Q140,108 176,106', 4, kc))
    + forme('M136,110 C130,62 164,42 200,42 C236,42 270,62 264,110 Q200,98 136,110 Z', kaki, ligne('M176,50 Q200,66 224,50', 4, kf) + ligne('M150,70 Q162,54 182,50', 6, kc))
    + forme('M135,96 Q200,84 265,96 L265,111 Q200,99 135,111 Z', brun, ligne('M142,103 h10 M248,103 h10', 2.5, '#8A6A44')) + circ(158, 100, 3, '#E8C08A', 2) + circ(242, 100, 3, '#E8C08A', 2);
  // la barbe courte, la moustache, puis la bouche par-dessus
  const barbeC = forme('M128,164 C130,206 162,232 200,232 C238,232 270,206 272,164 C262,182 246,192 230,190 C222,184 212,182 200,184 C188,182 178,184 170,190 C154,192 138,182 128,164 Z', chat,
      ligne('M150,200 q6,8 4,16 M246,200 q-6,8 -4,16 M186,214 q0,8 -2,12 M214,214 q0,8 2,12', 3, chf));
  const moust = path('M178,184 Q188,174 200,180 Q212,174 222,184 Q212,190 200,186 Q188,190 178,184 Z', chat, 4.5);
  const terre = ovale(244, 166, 9, 5, '#C99A6A', { opacity: .8 }) + ovale(252, 160, 4, 3, '#C99A6A', { opacity: .8 });
  // la chemise crème, le foulard rouge noué au cou, le gilet olive à poches
  const chemise = forme(CORPS, creme, ligne('M200,232 V304', 3, crf)) + path('M180,214 L200,236 L220,214 L212,208 L200,224 L188,208 Z', creme, 5);
  const foulard = path('M180,220 Q200,232 220,220 L210,252 Q200,258 190,252 Z', rouge, 5) + ligne('M194,230 l6,14 l6,-14', 2.6, rf) + rond(200, 236, 2, '#fff');
  const poche = (x, y, w = 24, h = 20) => rect(x, y, w, h, 4, olive, 4) + path(`M${x - 1},${y - 2} h${w + 2} v8 q${-(w + 2) / 2},7 ${-(w + 2)},0 Z`, olive, 4) + rond(x + w / 2, y + 3, 2.2, '#3A3540');
  const PAN = s => s < 0 ? 'M158,226 Q176,216 190,220 L188,306 Q166,306 150,302 Z' : 'M242,226 Q224,216 210,220 L212,306 Q234,306 250,302 Z';
  const gilet = forme(PAN(-1), olive, ligne('M164,238 q-4,24 -6,50', 3.5, of) + ligne('M152,236 q4,-6 10,-8', 4, oc)) + forme(PAN(1), olive, ligne('M236,238 q4,24 6,50', 3.5, of))
    + baton('M168,246 L166,226', 3, '#FFD23F', 2.5) + path('M164,226 l2,-7 l3,7 Z', '#F3D6A6', 2) + poche(156, 244, 26, 20) + poche(158, 276, 26, 20)
    + g(baton('M0,8 V-10', 4, bois, 2.5) + path('M-7,-10 h14 l-7,-16 Z', acier, 3.5), 'translate(228 248) rotate(12)') + poche(216, 248, 26, 20) + poche(214, 278, 26, 20)
    + ligne('M190,222 L188,306 M210,222 L212,306', 4);
  // le gros os de dinosaure (deux bosses à chaque bout), avec ses fêlures et un peu de terre
  const OS = ['M-58,-11 H58 V11 H-58 Z', dEll(-62, -12, 16, 15), dEll(-62, 12, 16, 15), dEll(62, -12, 16, 15), dEll(62, 12, 16, 15)];
  const osDino = place(silhouette(OS, os) + ligne('M-50,6 H50', 5, osf) + ligne('M-70,-20 q4,-6 10,-6 M-70,4 q4,-6 10,-6 M54,-20 q4,-6 10,-6', 3.5, osc) + ligne('M-6,-11 l4,8 l-4,6 M30,11 l-3,-7', 2.6, osf)
      + ovale(-66, 22, 6, 3, '#B98A5A') + ovale(66, -22, 5, 2.6, '#B98A5A') + ovale(20, 4, 5, 2.4, '#B98A5A'), 94, 262, 1.12, -58);
  // le pinceau d'archéologue (le manche dans la main, les poils en haut) et un petit nuage de poussière
  const pinceau = g(baton('M0,34 V-8', 6, bois, 3.5) + ligne('M-1,-4 V28', 2, '#F2C890') + rect(-8, -20, 16, 14, 3, acier, 4) + ligne('M-8,-14 h16', 2.4, '#8A93A8')
      + path('M-8,-20 Q-14,-40 -12,-50 Q0,-46 12,-50 Q14,-40 8,-20 Z', '#8A5A34', 4.5) + ligne('M-4,-24 l-3,-20 M0,-24 V-46 M4,-24 l3,-20', 2.2, '#B5804E'), 'translate(286 210) rotate(16) scale(1.2)');
  return persoP({ peau: 1, cheveux: 'cotes', couleur: chat, penche: 5, ...SANS_BRAS,
    tenue: { corps: chemise + gilet }, surCorps: foulard,
    bas: jambage(-1, pant, ligne('M174,302 v20', 3, pf)) + jambage(1, pant, ligne('M226,302 v20', 3, pf)),
    pieds: deux(() => path('M164,320 h30 v24 q0,4 4,6 q8,4 8,10 v2 h-54 q-6,0 -6,-6 q0,-10 18,-12 Z', botte) + pave(164, 320, 30, 8, 2, '#5A3A22') + ligne('M164,320 h30 M164,328 h30', 3.5) + ligne('M172,334 l14,6 M172,342 l14,-4', 2.4, '#E8C08A')),
    visage: { yeux: 'rond', bouche: 'dents', db: 28, sb: .8 }, sousVisage: barbeC + moust + terre, chapeau: chapeau + rect(193, 222, 14, 10, 4, brun, 3.5),
    objet: brasNu(164, 236, 104, 258, creme, p, -.2, .5, 14, crf) + osDino + main(104, 258, p)
      + brasNu(236, 236, 286, 212, creme, p, .5, .5, 14, crf) + pinceau + main(286, 214, p) + eclat(330, 150, 6, '#fff', 3) + eclat(52, 168, 6, '#fff', 3) + eclat(150, 330, 5, '#fff', 3) }); });

// ───────────────────────── LE LIBRAIRE ─────────────────────────
// Cheveux gris tout frisés, moustache grise, lunettes rondes d'écaille, chemise bleu ciel et cravate tricotée verte,
// gilet de laine bordeaux à torsades ; il porte contre lui une très haute pile de livres de toutes les couleurs
// et nous en tend un, tout beau (une lune et une étoile dorées sur la couverture, un ruban qui dépasse).
ami('libraire', () => { const p = PEAUX[3], gris = '#D5D8E0', gf = '#9EA3B2', bord = '#A8384A', bdf = '#7A2434', bdc = '#D06A7A', ciel = '#BFE0FA', cif = '#8DBCE0', vert = '#3E8A5E', vtf = '#2A6A44',
    ecaille = '#8A4A26', ecf = '#5E2E14', page = '#FBF3E4', pgf = '#D9CDB4', or = '#F2C24B', pant = '#5C5868', turq = '#22A5A0', tf = '#11807C';
  const CHEV = 'M124,148 C110,92 150,66 200,66 C250,66 290,92 276,148 C272,132 264,120 252,114 q-6,8 -15,3 q-6,9 -16,2 q-7,9 -17,1 q-8,8 -17,-1 q-8,7 -16,-3 q-8,5 -14,-3 C138,120 128,132 124,148 Z';
  const cheveux = forme(CHEV, gris, ligne('M150,96 q6,-8 14,-4 M178,82 q7,-8 15,-3 M212,80 q7,-8 15,-2 M240,92 q7,-6 13,0 M162,110 q5,-5 10,-2 M228,108 q5,-5 10,-2', 3, gf) + ligne('M150,84 Q170,72 194,70', 5, '#fff', { opacity: .5 }))
    + deux(() => forme(bosses(131, 138, 9, 16, 6, .55), gris));
  const moust = deux(() => path('M200,180 C192,170 178,168 170,174 C164,178 160,176 158,172 C154,180 160,190 172,188 C184,188 194,184 200,184 Z', gris, 4.5) + ligne('M190,176 q-8,-2 -14,2', 2.4, gf));
  // la chemise, la cravate tricotée, le gilet de laine (torsades, boutons, poches)
  const chemise = forme(CORPS, ciel) + path('M180,214 L200,234 L220,214 L212,208 L200,222 L188,208 Z', ciel, 5);
  const cravate = path('M194,226 h12 l4,52 l-10,12 l-10,-12 Z', vert, 4.5) + ligne('M194,240 h12 M193,252 h14 M193,264 h14', 2.4, vtf) + path('M193,222 h14 l-2,8 h-10 Z', vert, 4);
  const torsade = x => ligne(`M${x},232 q5,6 0,12 q-5,6 0,12 q5,6 0,12 q-5,6 0,12 q5,6 0,12 q-5,6 0,12`, 3, bdf);
  const PAN = s => s < 0 ? 'M158,226 Q176,216 186,222 L196,306 Q166,306 150,302 Z' : 'M242,226 Q224,216 214,222 L204,306 Q234,306 250,302 Z';
  const gilet = forme(PAN(-1), bord, torsade(170) + pave(140, 294, 60, 14, 0, bdf) + ligne('M152,236 q4,-6 10,-8', 4, bdc)) + forme(PAN(1), bord, torsade(230) + pave(200, 294, 60, 14, 0, bdf))
    + [252, 272, 290].map(y => circ(194 + (y - 252) * .06, y, 4, or, 2.5)).join('') + rect(220, 266, 22, 18, 4, bord, 3.5) + baton('M226,266 L230,252', 3, '#FFD23F', 2.5);
  // la très haute pile de livres (de bas en haut), le dos de chacun décoré de bandes (pas de titre)
  const LIVRES = [[86, 22, '#3F7FD9', 0], [78, 18, '#E0483E', 6], [82, 22, '#FFD23F', -5], [72, 17, '#3FA65A', 4], [80, 21, '#7E57C2', -3], [74, 18, '#F7962B', 5], [68, 17, turq, -1]];
  let y = 300; const pile = LIVRES.map(([w, h, c, dx]) => { y -= h + 1; const x = 98 + dx - w / 2;
    return rect(x, y, w, h, 4, c, 5) + pave(x + w - 14, y + 3, 10, h - 6, 2, page) + ligne(`M${x + w - 13},${y + h / 2} h8`, 2, pgf)
      + ligne(`M${x + 10},${y + 4} v${h - 8} M${x + w - 24},${y + 4} v${h - 8}`, 3, fonce(c, .72)) + pave(x + 18, y + h / 2 - 2.5, w - 48, 5, 2.5, clair(c, .55)); }).join('');
  // le livre qu'il tend : couverture turquoise, un cadre doré, une lune et une étoile, le ruban
  const livre = g(path('M30,34 l8,16 l-8,-4 l-8,4 Z', '#E0393E', 3.5) + rect(-30, -38, 64, 76, 6, page, 5) + rect(-34, -40, 64, 76, 6, turq, 5) + ligne('M-26,-40 V36', 4, tf)
      + rect(-18, -30, 40, 56, 4, 'none', 3, { stroke: or }) + path('M8,-14 a14,14 0 1 1 -12,20 a11,11 0 1 0 12,-20 Z', or, 3) + etoile(8, 10, 7, or, 2.5) + ligne('M-22,-34 q6,-2 12,-2', 3, '#fff', { opacity: .6 }), 'translate(290 214) rotate(12)');
  return persoP({ peau: 3, cheveux: 'rien', penche: 5, ...SANS_BRAS,
    tenue: { corps: chemise + cravate + gilet }, jambes: pant, chaussures: ecaille,
    pieds: deuxSouliers('#6B3F22', ligne('M-24,4 q8,-4 16,-2', 3, '#fff', { opacity: .5 })),
    visage: { yeux: 'rond', bouche: 'sourire', db: 30 }, chapeau: cheveux,
    surVisage: moust + besicles(ecaille, 18) + ligne('M150,136 q10,-6 20,-2 M230,134 q10,-4 20,2', 4.5, gf),
    objet: brasNu(164, 236, 128, 290, bord, p, .3, .8, 14, bdc) + pile + main(132, 288, p)
      + brasNu(236, 236, 270, 238, bord, p, .3, .8, 14, bdc) + livre + main(268, 240, p) + eclat(338, 168, 6, '#fff', 3) + eclat(318, 280, 4.5, '#fff', 3) }); });

// ───────────────────────── L'AMBULANCIER ─────────────────────────
// Cheveux blonds en épis, tenue blanche aux épaules bleues, larges bandes jaune fluo réfléchissantes, une radio sur la poitrine ;
// il porte sa grosse trousse de secours rouge à croix blanche, et lève le pouce : « tout va bien ! »
ami('ambulancier', () => { const p = PEAUX[0], blanc = '#FDFBF7', bl = '#D5DCE8', bleu = '#2F6FD0', bf = '#1F4FA0', fluo = '#E6F23A', ff = '#B8C21C', argent = '#C9D2E0', rouge = '#E5383B', rf = '#B5282E', rc = '#FF8A7A', noir = '#33303A';
  const reflet_ = (x, y, l, h = 14) => pave(x, y, l, h, 0, fluo) + pave(x, y + h / 2 - 2.5, l, 5, 0, argent) + ligne(`M${x},${y} h${l} M${x},${y + h} h${l}`, 3);
  const veste = forme(CORPS, blanc, pave(140, 206, 120, 30, 0, bleu) + ligne('M140,236 H260', 4) + reflet_(140, 262, 120) + pave(140, 294, 120, 20, 0, bleu) + ligne('M140,294 H260', 4) + ligne('M168,244 q-4,10 -6,16', 3.5, bl))
    + ligne('M200,226 V294', 3.5) + path('M180,214 L200,232 L220,214 L212,208 L200,222 L188,208 Z', bleu, 5);
  const radio = rect(214, 236, 18, 24, 4, noir, 4) + baton('M228,236 V222', 2.5, noir, 2.5) + pave(218, 240, 10, 6, 1.5, '#7FD0F5') + rond(223, 253, 2.6, '#5DD06A');
  const jambes = [-1, 1].map(s => jambage(s, bleu, reflet_(s < 0 ? 164 : 204, 320, 32, 12) + ligne(`M${s < 0 ? 176 : 224},300 v16`, 3, bf))).join('');
  // les épis blonds
  const EPIS = 'M124,148 C116,104 130,90 140,74 L158,86 L170,64 L188,80 L202,58 L216,78 L234,62 L242,84 L262,74 C268,94 286,108 276,148 C268,126 252,114 236,112 L222,124 L210,108 L194,124 L180,108 C158,114 134,126 124,148 Z';
  const coiffure = forme(EPIS, CHEVEUX.blond, ligne('M170,86 l8,18 M202,80 v22 M232,86 l-8,18', 3, '#D9A62E') + ligne('M142,100 Q150,88 164,84', 5, '#FFF2B8'));
  // la grosse trousse de secours rouge : les poignées, la fermeture, la croix blanche
  const tx = 300, ty = 300;
  const trousse = ligne(`M${tx - 22},${ty - 26} Q${tx - 6},${ty - 60} ${tx - 2},${ty - 56} M${tx + 22},${ty - 26} Q${tx + 6},${ty - 60} ${tx + 2},${ty - 56}`, 12) + ligne(`M${tx - 22},${ty - 26} Q${tx - 6},${ty - 60} ${tx - 2},${ty - 56} M${tx + 22},${ty - 26} Q${tx + 6},${ty - 60} ${tx + 2},${ty - 56}`, 5, rf)
    + forme(`M${tx - 46},${ty - 22} Q${tx - 46},${ty - 30} ${tx - 38},${ty - 30} H${tx + 38} Q${tx + 46},${ty - 30} ${tx + 46},${ty - 22} V${ty + 34} Q${tx + 46},${ty + 42} ${tx + 38},${ty + 42} H${tx - 38} Q${tx - 46},${ty + 42} ${tx - 46},${ty + 34} Z`, rouge,
        ligne(`M${tx - 40},${ty - 20} h80`, 3, rf, { 'stroke-dasharray': '4 4' }) + pave(tx - 50, ty + 30, 100, 14, 0, rf) + ligne(`M${tx - 38},${ty - 18} q-2,20 0,40`, 4, rc))
    + path(`M${tx - 8},${ty - 14} h16 v14 h14 v16 h-14 v14 h-16 v-14 h-14 v-16 h14 Z`, blanc, 4) + rect(tx + 30, ty - 34, 8, 10, 2, argent, 3);
  return persoP({ peau: 0, cheveux: 'rien', penche: -5, ...SANS_BRAS,
    tenue: { corps: veste }, surCorps: radio, bas: jambes,
    pieds: deux(() => path('M163,338 h29 q8,0 8,9 v8 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-15 Z', noir) + pave(150, 358, 50, 5, 2, '#1F1A1E') + ligne('M170,344 l8,-4', 3, '#77728A')),
    visage: { yeux: 'rond', bouche: 'dents' }, chapeau: coiffure,
    objet: manche(164, 236, 124, 206, blanc, -.6, 15) + bande(164, 236, 124, 206, bleu, -.6, 15, 34, 8) + bande(164, 236, 124, 206, fluo, -.6, 15, 18, 8) + pouce(122, 204, p)
      + trousse + manche(236, 236, 298, 246, blanc, .2, 15) + bande(236, 236, 298, 246, fluo, .2, 15, 24, 8) + bande(236, 236, 298, 246, bleu, .2, 15, 44, 8) + main(298, 246, p)
      + eclat(96, 160, 6, '#fff', 3) + eclat(80, 190, 4, '#fff', 3) }); });

// ───────────────────────── LA PHARMACIENNE ─────────────────────────
// Une longue tresse brune posée sur l'épaule (un chouchou vert), blouse blanche avec un petit écusson à croix verte sur la poitrine,
// un haut menthe dessous ; elle lève un flacon de sirop ambré (le bouchon-doseur, une cerise sur l'étiquette)
// et tient de l'autre main une boîte de pansements d'où dépassent deux pansements.
ami('pharmacienne', () => { const p = PEAUX[2], brun = '#5A3222', bnf = '#3A1E14', bnc = '#7E4A34', blanc = '#FDFBF7', bl = '#D5DCE8', vert = '#2FAE5E', vf = '#1F8A46', menthe = '#8EE0BE', mf = '#4FB894',
    ambre = '#D9822B', amf = '#A85A14', amc = '#F2B06A', rose = '#F7A6C0', rsf = '#E07A9C', beige = '#F2C99A', bgf = '#D9A06E', bleuC = '#9AD8FF', rouge = '#E0393E', pant = '#3F6F8A';
  // la tresse posée sur l'épaule, la calotte avec la raie de côté
  const tresse = [0, 1, 2, 3, 4].map(i => { const y = 200 + i * 22; return path(`M${248 - i * 2},${y} q14,4 14,13 q0,10 -14,13 q-14,-3 -14,-13 q0,-9 14,-13 Z`, brun, 5) + ligne(`M${238 - i * 2},${y + 6} q8,6 18,4`, 2.6, bnc); }).join('')
    + rect(232, 306, 22, 9, 4, vert, 3.5) + path('M243,315 q-8,10 -4,20 q6,2 8,-6 q4,8 10,4 q2,-10 -10,-18 Z', brun, 4.5);
  const CALOTTE = 'M122,152 C110,86 158,66 200,66 C244,66 290,86 278,152 C272,122 256,104 232,96 C212,110 176,118 142,116 C132,126 126,138 122,152 Z';
  const calotte = path('M262,108 C292,124 290,170 266,206 L246,210 C262,170 266,136 256,114 Z', brun) + forme(CALOTTE, brun, ligne('M232,96 C214,80 190,74 164,78 M150,96 q-10,10 -14,22', 3.5, bnf) + ligne('M180,82 Q206,78 226,86', 5, bnc));
  // la blouse blanche (longue, ouverte sur le haut menthe), l'écusson à croix verte, le stylo dans la poche
  const BLOUSE = 'M156,224 Q200,208 244,224 L256,320 Q200,332 144,320 Z';
  const blouse = forme(BLOUSE, blanc, forme('M184,214 L200,248 L216,214 Z', menthe, '', 0) + ligne('M168,240 q-6,34 -10,70', 3.5, bl) + ligne('M232,250 q4,30 6,60', 3.5, bl))
    + path('M180,212 L200,250 L182,262 L168,224 Z', blanc, 5) + path('M220,212 L200,250 L218,262 L232,224 Z', blanc, 5) + ligne('M200,250 V322', 3.5)
    + [272, 296].map(y => circ(208, y, 3.8, bl, 2.5)).join('') + rect(156, 284, 26, 22, 4, blanc, 4) + baton('M164,286 L162,272', 3, '#5C8DF0', 2.5)
    + circ(176, 252, 11, blanc, 4) + path('M172,244 h8 v4 h4 v8 h-4 v4 h-8 v-4 h-4 v-8 h4 Z', vert, 2.5);
  // le flacon de sirop ambré : le bouchon-doseur, l'étiquette (une cerise), un reflet
  const sirop = g(rect(-16, -14, 32, 50, 9, ambre, 5) + path('M-9,-14 v-8 h18 v8', ambre, 4.5) + rect(-12, -36, 24, 16, 4, bleuC, 4.5, { 'fill-opacity': .95 }) + ligne('M-8,-30 h16', 2.4, '#5A9AD0')
      + rect(-11, 0, 22, 26, 3, blanc, 3.5) + circ(-3, 16, 4.5, rouge, 2.5) + circ(5, 18, 4.5, rouge, 2.5) + ligne('M-3,12 q2,-8 8,-10 M5,14 q-2,-6 0,-12', 2, '#3FA65A')
      + ligne('M-12,-6 q0,30 2,36', 4, amc, { opacity: .9 }) + ligne('M12,-4 q0,24 -2,32', 3, amf), 'translate(294 196) rotate(10) scale(1.15)');
  // la boîte de pansements : un grand pansement dessiné sur le devant
  const pansement = (x, y, a, k = 1) => g(rect(-27, -9, 54, 18, 9, beige, 4) + rect(-9, -7, 18, 14, 3, '#FBE3C4', 2.5) + [[-19, -3], [-19, 3], [19, -3], [19, 3], [-14, 0], [14, 0]].map(([dx, dy]) => rond(dx, dy, 1.4, bgf)).join(''), `translate(${x} ${y}) rotate(${a}) scale(${k})`);
  const boite = path('M82,250 L150,250 L150,306 Q116,312 82,306 Z', rose, 5) + path('M82,250 L150,250 L160,236 L92,236 Z', clair(rose, .45), 4.5) + ligne('M150,250 L160,236', 4)
    + path('M150,250 L160,236 L160,292 L150,306 Z', rsf, 4.5) + pansement(116, 278, -22) + ligne('M88,298 h56', 3, rsf, { 'stroke-dasharray': '5 5' }) + coeur(98, 260, 4.5, blanc, 2.5);
  return persoP({ peau: 2, cheveux: 'rien', penche: -4, ...SANS_BRAS,
    tenue: { corps: blouse }, jambes: pant, chaussures: blanc,
    bas: jambage(-1, pant, '', 318) + jambage(1, pant, '', 318),
    pieds: deuxSouliers(blanc, pave(-34, 16, 52, 7, 0, bl) + ligne('M-34,16 h52', 3)),
    visage: { yeux: 'cils', bouche: 'sourire' }, chapeau: calotte,
    surVisage: sourcils(bnf, 132, 30, 4), surCorps: tresse,
    objet: brasNu(164, 236, 140, 282, blanc, p, -.3, .58, 14, bl) + boite + main(142, 284, p)
      + brasNu(236, 236, 290, 222, blanc, p, .4, .58, 14, bl) + sirop + main(290, 222, p) + eclat(330, 156, 6, '#fff', 3) + eclat(72, 222, 5, '#fff', 3) }); });

// ───────────────────────── L'OPTICIEN ─────────────────────────
// Cheveux noirs bouclés coupés courts, fines lunettes rondes dorées sur le nez, pull bleu marine sur une chemise blanche
// (la chiffonnette qui dépasse de la poche) ; il présente fièrement, à deux mains, une grande paire de lunettes rouges toutes neuves.
ami('opticien', () => { const p = PEAUX[4], noir = '#2E2226', nc = '#54434A', marine = '#2F3E63', mf = '#1F2A47', mc = '#4A5C8E', blanc = '#FDFBF7', bl = '#D5DCE8', or = '#E8B43A', rouge = '#E8344A', rgf = '#B01E36', rgc = '#FF8A9A',
    verre = '#BFE9FF', bleu = '#5C8DF0', jaune = '#FFD23F', pant = '#8A7A6A', pf = '#6A5A4C';
  const cheveux = forme(bosses(200, 92, 72, 26, 18, .45, .2), noir, ligne('M150,90 q6,-6 12,-2 M180,80 q6,-6 12,-2 M214,80 q6,-6 12,-2 M244,90 q6,-6 12,-2', 3, nc))
    + deux(() => path('M124,148 C120,128 124,112 134,104 C140,118 138,136 132,150 Z', noir, 5));
  // ses petites lunettes rondes dorées
  const sesLunettes = besicles(or, 15, 160, 30, 4.5);
  // le pull marine, le col de chemise, la chiffonnette
  const pull = forme(CORPS, marine, ligne('M168,238 q-4,24 -6,46', 3.5, mc) + pave(140, 294, 120, 20, 0, mf) + ligne('M150,294 Q200,304 250,294', 3))
    + path('M178,214 L200,236 L222,214 L214,208 L200,224 L186,208 Z', blanc, 5) + path('M186,222 L200,244 L214,222', 'none', 5)
    + rect(160, 252, 24, 18, 4, marine, 3.5) + path('M164,252 q4,-10 8,-2 q4,-10 8,-2 v4 h-16 Z', '#7FD0F5', 3);
  // la grande paire de lunettes rouges qu'il présente : deux grands verres, le pont, les branches tenues dans les mains
  const L1 = 'M-82,-26 Q-82,-34 -74,-34 H-18 Q-8,-34 -8,-24 V2 Q-8,26 -40,26 Q-82,26 -82,-6 Z';
  const grandes = g(deux(() => forme(L1, verre, ligne('M-68,-20 L-48,4 M-56,-24 L-34,4', 5, '#fff', { opacity: .8 }) + ovale(-40, 14, 22, 8, '#9FD8F5'), 9), 0)
      + path('M-10,-22 Q0,-30 10,-22', 'none', 17) + path('M-10,-22 Q0,-30 10,-22', 'none', 7, { stroke: rouge })
      + deux(() => path(L1, 'none', 9, { stroke: rouge }) + ligne('M-78,-28 Q-56,-34 -24,-32', 3, rgc), 0)
      + deux(() => rond(-78, -28, 4.5, jaune) + circ(-78, -28, 4.5, 'none', 2.5), 0), 'translate(200 266) scale(1.02)');
  const branche = s => baton(`M${200 + s * 80},${240} L${200 + s * 92},${262}`, 6, rouge, 4);
  return persoP({ peau: 4, cheveux: 'rien', penche: 4, ...SANS_BRAS,
    tenue: { corps: pull }, jambes: pant,
    bas: jambage(-1, pant, ligne('M174,302 v18', 3, pf)) + jambage(1, pant, ligne('M226,302 v18', 3, pf)),
    pieds: deuxSouliers('#6B3F22', ligne('M-24,4 q8,-4 16,-2', 3, '#fff', { opacity: .5 })),
    visage: { yeux: 'rond', bouche: 'grand', r: 8.5 }, chapeau: cheveux,
    surVisage: sesLunettes + sourcils(noir, 136, 30, 4.5),
    objet: manche(164, 236, 112, 258, marine, -.6, 15) + manche(236, 236, 288, 258, marine, .6, 15) + grandes + branche(-1) + branche(1) + main(112, 258, p) + main(288, 258, p)
      + eclat(116, 316, 6, '#fff', 3) + eclat(300, 214, 6, '#fff', 3) + eclat(318, 240, 4, '#fff', 3) }); });

// ───────────────────────── LE KINÉ ─────────────────────────
// Polo turquoise et pantalon blanc, baskets ; une bande élastique verte autour du cou, dont il tire un bout en riant ;
// l'autre main posée sur un gros ballon de gymnastique aux quartiers de toutes les couleurs, prêt à rebondir.
ami('kine', () => { const p = PEAUX[2], turq = '#1FB5B0', tf = '#11908C', tc = '#7FDCD4', blanc = '#FDFBF7', bl = '#D5DCE8', vert = '#7BD957', vgf = '#4FA82E', brun = '#3A2418', bnc = '#5E4030',
    rouge = '#F0483E', jaune = '#FFD23F', bleu = '#4F8EF0', violet = '#9B6FE0', orange = '#F7962B', rose = '#F27CA8';
  const coiffure = path('M122,148 C112,84 158,64 202,64 C244,64 290,84 278,148 C270,122 256,108 240,102 C222,96 200,104 184,92 C176,108 150,112 132,118 C128,128 124,138 122,148 Z', brun)
    + path('M184,92 C176,74 200,58 226,66 C214,70 200,78 196,94 Z', brun, 5) + ligne('M206,80 Q232,74 254,90 M150,96 q-10,8 -16,20', 3.5, bnc);
  // le polo : le col, la patte à deux boutons, les manches courtes
  const polo = forme(CORPS, turq, ligne('M168,238 q-4,24 -6,46', 3.5, tf) + ligne('M150,236 q4,-8 12,-10', 4, tc))
    + path('M178,214 L200,230 L222,214 L218,206 L200,220 L182,206 Z', turq, 5) + rect(194, 222, 12, 26, 3, tc, 3.5) + rond(200, 232, 2.6, blanc) + rond(200, 242, 2.6, blanc);
  // le gros ballon : des quartiers de couleur, un reflet
  const bx = 308, by = 302, R = 62;
  // des quartiers qui partent du pôle (en haut à gauche) et s'enroulent autour de la boule
  const QUART = [rouge, jaune, bleu, vert, violet, orange], P = [bx - 18, by - 30], rad = d => d * Math.PI / 180;
  const E = d => [n(bx + R * Math.cos(rad(d))), n(by + R * Math.sin(rad(d)))], C = d => [n(bx + R * Math.cos(rad(d)) + .5 * R * Math.sin(rad(d))), n(by + R * Math.sin(rad(d)) - .5 * R * Math.cos(rad(d)))];
  const D = [-30, 30, 90, 150, 210, 270];
  const ballon = forme(dEll(bx, by, R, R), blanc, D.map((d, i) => { const d2 = D[(i + 1) % 6] + (i === 5 ? 360 : 0);
      return tache(`M${P} Q${C(d)} ${E(d)} A${R},${R} 0 0 1 ${E(d2)} Q${C(d2)} ${P} Z`, QUART[i]); }).join('')
      + D.map(d => ligne(`M${P} Q${C(d)} ${E(d)}`, 3.5)).join('')
      + ell(P[0], P[1], 9, 7, blanc, 3.5) + ligne(`M${bx - 44},${by - 6} Q${bx - 40},${by - 30} ${bx - 24},${by - 44}`, 7, '#fff', { opacity: .55 }));
  // la bande élastique autour du cou : un pan qui pend sur la poitrine, l'autre tiré par la main levée
  const elastique = baton('M222,220 Q230,252 226,290', 9, vert, 4) + ligne('M220,232 q4,24 2,48', 3, vgf) + baton('M178,220 Q138,236 112,200', 9, vert, 4) + ligne('M170,226 Q140,236 120,208', 3, '#B8F08E');
  return persoP({ peau: 2, cheveux: 'rien', penche: -5, ...SANS_BRAS,
    tenue: { corps: polo }, jambes: blanc,
    bas: jambage(-1, blanc, ligne('M176,302 v34', 3, bl)) + jambage(1, blanc, ligne('M224,302 v34', 3, bl)),
    pieds: basket(182, 341, turq) + basket(218, 341, turq, -1),
    visage: { yeux: 'joie', bouche: 'grand' }, chapeau: coiffure,
    objet: brasNu(164, 236, 112, 198, turq, p, .1, .22, 14, tc) + elastique + main(112, 198, p) + ballon
      + brasNu(236, 236, 286, 246, turq, p, -.3, .22, 14, tc) + main(286, 246, p)
      + ligne(`M${bx + 62},${by - 56} q8,10 4,22 M${bx + 72},${by - 34} q6,8 2,16`, 4) + eclat(90, 126, 6, '#fff', 3) }); });

// ───────────────────────── L'ORTHOPHONISTE ─────────────────────────
// Un carré frisé couleur cuivre (une barrette fleur), un gilet bleu ciel sur une robe corail à pois ; elle montre en riant
// deux cartes-images, la pomme et le soleil, pour jouer à les nommer ; un tube à bulles dépasse de sa poche, et des bulles s'envolent.
ami('orthophoniste', () => { const p = PEAUX[0], cuivre = '#D9662A', cuf = '#A8481A', cuc = '#F29A5E', ciel = '#7FB6F5', cif = '#4F8ED9', cic = '#BFDCFB', corail = '#F2735E', cof = '#C9503E', blanc = '#FDFBF7',
    jaune = '#FFD23F', jf = '#E5A91C', rouge = '#E5383B', rf = '#B5282E', vert = '#4FA65A', rose = '#F27CA8', bulle = '#CFF0FF', bleu = '#5C8DF0', orange = '#F7962B';
  // les cheveux : la masse frisée du carré (derrière), la calotte à raie de côté (devant), la barrette fleur
  const MASSE = bosses(200, 160, 96, 72, 16, .55, .2);
  const masse = forme(MASSE, cuivre, ligne('M114,170 q-8,14 -2,30 M286,170 q8,14 2,30 M126,214 q8,6 16,4 M274,214 q-8,6 -16,4', 3.5, cuf));
  const CALOTTE = 'M122,154 C108,88 156,66 200,66 C246,66 292,88 278,154 C272,128 258,112 240,106 C220,120 182,126 150,112 C136,124 126,138 122,154 Z';
  const calotte = forme(CALOTTE, cuivre, ligne('M240,106 C224,86 200,76 176,78 M150,112 q-10,8 -14,20 M262,118 q8,10 10,22', 3.5, cuf) + ligne('M168,84 Q190,76 214,78', 5, cuc));
  const fleur = (x, y, r, c) => [0, 72, 144, 216, 288].map(a => circ(x + r * Math.cos((a - 90) * Math.PI / 180), y + r * Math.sin((a - 90) * Math.PI / 180), r * .72, c, 3.5)).join('') + circ(x, y, r * .55, jaune, 3.5);
  // la robe corail à pois, le gilet bleu ciel (ouvert), la poche d'où dépasse le tube à bulles
  const ROBE = 'M162,226 Q200,212 238,226 L268,320 Q200,338 132,320 Z';
  const robe = forme(ROBE, corail, [[184, 250], [214, 262], [192, 290], [226, 300], [166, 304], [204, 316], [240, 280]].map(([x, y]) => rond(x, y, 4.5, blanc)).join(''));
  const tube = g(rect(-7, -20, 14, 40, 5, rose, 4) + rect(-8, -28, 16, 10, 3, jaune, 3.5) + baton('M0,-28 V-44', 2.5, bleu, 2.5) + circ(0, -51, 7, 'none', 7) + circ(0, -51, 7, 'none', 3, { stroke: bleu }) + ligne('M-3,-12 v22', 3, '#FBC3D8'), 'translate(234 288) rotate(12)');
  const PAN = s => s < 0 ? 'M160,226 Q176,216 188,220 L178,312 Q150,312 138,304 Z' : 'M240,226 Q224,216 212,220 L222,312 Q250,312 262,304 Z';
  const gilet = forme(PAN(-1), ciel, ligne('M166,240 q-6,30 -12,58', 3.5, cif) + ligne('M154,238 q4,-6 10,-8', 4, cic)) + forme(PAN(1), ciel, ligne('M234,240 q6,30 12,58', 3.5, cif))
    + [248, 270].map(y => circ(186 - (y - 248) * .1, y, 3.6, blanc, 2.5)).join('') + tube + rect(220, 282, 32, 26, 5, ciel, 4) + ligne('M224,290 h24', 2.6, cif, { 'stroke-dasharray': '4 4' });
  // les deux cartes-images
  const carte = (x, y, a, c, dedans) => tourne(rect(x - 30, y - 38, 60, 76, 9, blanc, 6) + rect(x - 24, y - 32, 48, 64, 6, clair(c, .75), 0) + rect(x - 24, y - 32, 48, 64, 6, 'none', 3, { stroke: c }) + dedans, a, x, y);
  const pomme = (x, y) => path(`M${x},${y - 10} C${x - 8},${y - 18} ${x - 22},${y - 14} ${x - 22},${y + 2} C${x - 22},${y + 18} ${x - 10},${y + 24} ${x},${y + 18} C${x + 10},${y + 24} ${x + 22},${y + 18} ${x + 22},${y + 2} C${x + 22},${y - 14} ${x + 8},${y - 18} ${x},${y - 10} Z`, rouge, 4.5)
    + ligne(`M${x},${y - 10} q0,-8 4,-12`, 4, '#6B3F22') + path(`M${x + 3},${y - 16} q10,-10 18,-4 q-8,10 -18,4 Z`, vert, 3.5) + ligne(`M${x - 14},${y - 2} q2,-8 8,-10`, 4, '#fff', { opacity: .8 });
  const soleil = (x, y) => { let d = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; d += `M${n(x + 18 * Math.cos(a))},${n(y + 18 * Math.sin(a))} L${n(x + 26 * Math.cos(a))},${n(y + 26 * Math.sin(a))} `; }
    return ligne(d, 9, T) + ligne(d, 4, orange) + circ(x, y, 14, jaune, 4.5) + rond(x - 5, y - 2, 2, T) + rond(x + 5, y - 2, 2, T) + ligne(`M${x - 5},${y + 5} q5,4 10,0`, 2.4) + rond(x - 9, y + 3, 2.6, '#F7A0A0') + rond(x + 9, y + 3, 2.6, '#F7A0A0'); };
  const bulles = [[316, 300, 11], [338, 270, 7], [318, 250, 5], [86, 300, 6]].map(([x, y, r]) => circ(x, y, r, bulle, 3.5, { 'fill-opacity': .7 }) + ligne(`M${n(x - r * .5)},${n(y - r * .2)} q${n(r * .2)},${n(-r * .4)} ${n(r * .5)},${n(-r * .4)}`, 2.2, '#fff')).join('');
  return persoP({ peau: 0, cheveux: 'rien', penche: 5, ...SANS_BRAS,
    derriereTete: masse,
    tenue: { robe: true, corps: robe + gilet },
    bas: jambe('M186,326 L185,342', '#E07A6A', 16) + jambe('M214,326 L215,342', '#E07A6A', 16),
    pieds: soulier(182, 341, ciel, 1, 0, 1, circ(2, 4, 3, blanc, 2)) + soulier(218, 341, ciel, -1, 0, 1, circ(2, 4, 3, blanc, 2)),
    visage: { yeux: 'rond', bouche: 'grand' }, chapeau: calotte + fleur(250, 98, 9, rose),
    surVisage: rousseur('#E3A07A') + sourcils(cuf, 134, 30, 4),
    objet: manche(164, 236, 98, 236, ciel, -.5, 15) + carte(92, 196, -10, '#5C8DF0', pomme(92, 198)) + main(98, 236, p)
      + manche(236, 236, 302, 236, ciel, .5, 15) + carte(308, 196, 10, orange, soleil(308, 196)) + main(302, 236, p) + bulles }); });

// ───────────────────────── L'ASTRONOME ─────────────────────────
// Longs cheveux noirs (une barrette étoile), long manteau bleu nuit aux boutons dorés, écharpe semée d'étoiles ;
// une main posée sur sa lunette astronomique blanche (sur son trépied, tout contre elle), elle montre le ciel du doigt :
// une petite planète à anneau et deux étoiles.
ami('astronome', () => { const p = PEAUX[3], noir = '#2E2226', nc = '#54434A', nuit = '#33408A', nuf = '#232E6A', nuc = '#5A6ACB', or = '#F2C24B', orf = '#C9962A', blanc = '#F4F6FA', bl = '#C9D2E0', blf = '#8A93A8',
    rose = '#F27CA8', mauve = '#B79AE0', jaune = '#FFD23F', bois = '#C98A4A', boisF = '#8E5A26', botte = '#5A3A2A', bleu = '#5C8DF0';
  const LONG = 'M118,150 C106,74 160,62 200,62 C240,62 294,74 282,150 C290,200 294,250 282,282 C262,290 250,282 248,264 L152,264 C150,282 138,290 118,282 C106,250 110,200 118,150 Z';
  const longs = forme(LONG, noir, ligne('M120,180 q-4,40 4,86 M280,180 q4,40 -4,86', 3.5, nc));
  const CALOTTE = 'M122,154 C112,86 160,68 200,68 C240,68 288,86 278,154 C270,126 248,110 226,106 C214,114 196,116 184,112 C168,114 136,124 122,154 Z';
  const calotte = forme(CALOTTE, noir, ligne('M226,106 C216,90 204,80 188,76', 3.5, nc) + ligne('M152,90 Q170,76 196,74', 5, '#fff', { opacity: .2 })) + etoile(156, 100, 10, or, 3.5);
  // le long manteau bleu nuit, la ceinture, les boutons dorés ; l'écharpe aux étoiles
  const MANTEAU = 'M156,224 Q200,208 244,224 L262,326 Q200,340 138,326 Z';
  const manteau = forme(MANTEAU, nuit, ligne('M200,240 V332', 4) + ligne('M166,240 q-8,40 -14,80', 3.5, nuf) + pave(140, 286, 120, 12, 0, nuf) + ligne('M150,240 q4,-8 12,-10', 4, nuc))
    + ligne('M146,286 h108 M146,298 h108', 3.5) + rect(190, 284, 20, 16, 3, or, 3.5) + [260, 314].map(y => circ(208, y, 4, or, 2.5)).join('')
    + rect(150, 304, 28, 20, 4, nuit, 3.5) + rect(222, 304, 28, 20, 4, nuit, 3.5);
  const ECH = 'M168,218 Q200,236 232,218 L236,236 Q200,254 164,236 Z';
  const echarpe = forme(ECH, mauve, etoile(178, 230, 5, jaune, 0) + etoile(202, 240, 5, jaune, 0) + etoile(224, 230, 5, jaune, 0)) + forme('M214,236 L230,238 L234,290 L216,292 Z', mauve, etoile(224, 256, 5, jaune, 0) + etoile(224, 276, 4, jaune, 0))
    + ligne('M218,286 v10 M224,286 v10 M230,286 v10', 3);
  // la lunette astronomique sur son trépied (à gauche, tout contre elle), tournée vers le ciel
  const trepied = baton('M100,262 L64,362 M100,262 L102,364 M100,262 L136,358', 5, bois, 3.5) + ligne('M76,330 L126,330', 4, boisF);
  const lunette = g(rect(-60, -15, 120, 30, 10, blanc, 6) + rect(-72, -20, 26, 40, 8, blanc, 6) + ell(-72, 0, 6, 19, '#7FD0F5', 4) + pave(-30, -15, 12, 30, 0, bleu) + ligne('M-30,-15 v30 M-18,-15 v30', 3)
      + rect(58, -8, 20, 16, 4, blf, 4.5) + rect(76, -6, 10, 12, 3, '#3A3540', 3.5) + ligne('M-40,-8 h70', 4, '#fff') + rect(-10, -28, 26, 12, 4, bl, 4), 'translate(100 232) rotate(36)')
    + circ(100, 258, 9, blf, 5);
  // le ciel : la petite planète à anneau, deux étoiles
  const anneau = d => path(d, 'none', 12) + path(d, 'none', 5, { stroke: or });
  const planete = g(anneau('M-36,0 A36,10 0 0 1 36,0') + circ(0, 0, 18, rose, 5) + ligne('M-12,-8 q6,-6 14,-6', 3, '#FBC3D8') + ligne('M-15,7 q15,6 30,0', 3, '#D9588A')
      + anneau('M36,0 A36,10 0 0 1 -36,0'), 'translate(62 92) rotate(-18)');
  return persoP({ peau: 3, cheveux: 'rien', penche: -6, ...SANS_BRAS,
    derriereTete: longs,
    tenue: { corps: manteau }, surCorps: echarpe,
    bas: jambe('M186,330 L185,342', nuf, 16) + jambe('M214,330 L215,342', nuf, 16),
    pieds: soulier(182, 341, botte, 1, 0, 1, ligne('M-20,4 q8,-4 14,-2', 3, '#fff', { opacity: .4 })) + soulier(218, 341, botte, -1, 0, 1, ligne('M-20,4 q8,-4 14,-2', 3, '#fff', { opacity: .4 })),
    visage: { yeux: 'cils', bouche: 'o' }, chapeau: calotte,
    objetDerriere: trepied,
    objet: lunette + manche(164, 236, 124, 236, nuit, .3, 15) + main(124, 234, p)
      + manche(236, 236, 286, 150, nuit, .3, 15) + doigt(286, 150, p, -110) + planete + etoile(318, 74, 13, jaune, 4.5) + etoile(160, 26, 9, jaune, 4) + eclat(350, 110, 6, '#fff', 3) + eclat(108, 40, 5, '#fff', 3) }); });

// ───────────────────────── L'ÉCOLIÈRE ─────────────────────────
// C'est la rentrée ! Deux couettes châtain nouées de gros rubans rouges, des taches de rousseur, chemisier blanc à col rond
// et robe chasuble prune, chaussettes hautes ; un gros cartable bleu sur le dos (les bretelles bien visibles), elle lève
// fièrement son grand crayon tout neuf.
ami('ecoliere', () => { const p = PEAUX[1], chat = '#9A5B2E', chf = '#6B3A18', chc = '#C98A50', rouge = '#E5383B', rf = '#B5282E', prune = '#9B3F7A', pf = '#70285A', pc = '#C46AA4', blanc = '#FDFBF7', bl = '#D5DCE8',
    bleu = '#3F7FD9', bf = '#2B5FB5', bc = '#8DB8F7', jaune = '#FFD23F', jf = '#E5A91C', rose = '#F27CA8', bois = '#F2C890', mine = '#4A4452', vernis = '#E0393E', argent = '#C9D2E0';
  // les couettes (derrière), la calotte avec la raie au milieu, les rubans
  const couette = s => { const x = 200 + s * 92; return forme(`M${200 + s * 74},120 C${x + s * 20},116 ${x + s * 34},146 ${x + s * 30},176 C${x + s * 26},204 ${x + s * 8},222 ${x - s * 2},228 C${x + s * 4},208 ${x - s * 4},186 ${200 + s * 74},170 Z`, chat,
      ligne(`M${x + s * 4},140 q${s * 14},20 ${s * 10},50 M${x - s * 6},150 q${s * 8},20 ${s * 4},40`, 3.5, chf)); };
  const noeud = s => { const x = 200 + s * 74, y = 126; return path(`M${x},${y} l${s * -2},-22 l${s * 24},8 Z`, rouge, 4.5) + path(`M${x},${y} l${s * 22},16 l${s * -20},10 Z`, rouge, 4.5) + circ(x, y, 7, rf, 4); };
  const CALOTTE = 'M122,152 C112,84 160,68 200,68 C240,68 288,84 278,152 C272,134 262,122 250,116 L200,112 L150,116 C138,122 128,134 122,152 Z';
  const calotte = forme(CALOTTE, chat, ligne('M150,86 Q170,74 190,72', 5, chc)) + ligne('M200,70 L200,112', 4);
  // le cartable sur le dos (on en voit les côtés et le haut), les bretelles qui passent sur les épaules
  const cartable = forme('M128,218 Q128,200 146,200 H254 Q272,200 272,218 V300 Q272,312 258,312 H142 Q128,312 128,300 Z', bleu, pave(120, 290, 160, 30, 0, bf) + ligne('M136,214 q-2,30 0,70', 4, bc))
    + rect(132, 250, 14, 30, 4, jaune, 4) + rect(254, 250, 14, 30, 4, jaune, 4);
  const bretelle = s => baton(`M${200 + s * 34},220 Q${200 + s * 40},250 ${200 + s * 36},290`, 9, jaune, 4) + rect(200 + s * 36 - 7, 266, 14, 10, 3, argent, 3);
  // le chemisier à col rond, la robe chasuble
  const chemisier = forme(CORPS, blanc) + deux(() => path('M200,224 Q186,236 172,226 Q176,214 200,218 Z', blanc, 4.5));
  const CHASUBLE = 'M172,236 L228,236 L262,318 Q200,336 138,318 Z';
  const robe = forme(CHASUBLE, prune, ligne('M150,306 Q200,320 250,306', 3.5, pc, { 'stroke-dasharray': '6 6' }) + ligne('M176,252 q-6,24 -14,50', 3.5, pc)) + rect(184, 280, 32, 22, 6, prune, 4) + coeur(200, 290, 6, rose, 3);
  // le grand crayon tout neuf (la mine en haut, la gomme rose en bas)
  const crayon = g(rect(-9, -40, 18, 80, 3, jaune, 5) + ligne('M-3,-36 V36', 3, jf) + path('M-9,-40 L0,-64 L9,-40 Z', bois, 4.5) + path('M-3.5,-53 L0,-64 L3.5,-53 Z', mine, 2.5)
      + rect(-10, 38, 20, 9, 2, argent, 4) + rect(-9, 45, 18, 14, 6, rose, 4.5), 'translate(290 180) rotate(14)');
  return persoP({ peau: 1, cheveux: 'rien', penche: -5, ...SANS_BRAS,
    derriereTete: couette(-1) + couette(1), derriere: cartable,
    tenue: { robe: true, corps: chemisier + robe }, surCorps: bretelle(-1) + bretelle(1),
    bas: [-1, 1].map(s => jambe(`M${200 + s * 14},326 L${200 + s * 15},342`, p, 16) + rect(200 + s * 15 - 12, 324, 24, 18, 6, blanc, 5)).join(''),
    pieds: [-1, 1].map(s => soulier(200 + s * 18, 341, vernis, -s, 0, 1, ligne('M-20,4 q8,-4 14,-2', 3, '#fff', { opacity: .6 }) + ligne('M-12,-2 v6', 3))).join(''),
    visage: { yeux: 'joie', bouche: 'grand' }, chapeau: calotte + noeud(-1) + noeud(1),
    surVisage: rousseur(),
    objet: manche(164, 236, 136, 286, blanc, -.3, 15) + main(136, 286, p)
      + manche(236, 236, 290, 196, blanc, .4, 15) + crayon + main(290, 196, p) + eclat(328, 110, 7, '#fff', 3) + eclat(340, 150, 4.5, '#fff', 3) }); });

// ───────────────────────── L'ÉCOLIER ─────────────────────────
// Des cheveux noirs coupés tout ras, de grosses lunettes rondes bleues, un pull rayé rouge et marine, un short beige ;
// son cartable vert sur le dos, son cahier serré sous le bras, il lève le doigt bien haut : « Moi ! Moi ! Je sais ! »
ami('ecolier', () => { const p = PEAUX[4], noir = '#2E2226', nc = '#4A3A40', rouge = '#E5383B', rf = '#B5282E', marine = '#2F3E63', blanc = '#FDFBF7', beige = '#D9C08A', bgf = '#A8904E', bleu = '#3F7FD9',
    vert = '#3FA65A', vtf = '#2A7A40', vtc = '#8CDB9A', orange = '#F7962B', cahier = '#F27CA8', chf = '#C9507E', page = '#FBF3E4', jaune = '#FFD23F';
  const RAS = 'M124,146 C114,86 158,70 200,70 C242,70 286,86 276,146 C270,124 258,110 240,104 Q200,96 160,104 C142,110 130,124 124,146 Z';
  const ras = forme(RAS, noir, ligne('M150,96 q5,-5 10,-1 M176,86 q5,-5 10,-1 M206,84 q5,-5 10,-1 M234,90 q5,-5 10,-1 M160,110 q5,-5 10,-1 M246,106 q5,-5 10,-1', 3, nc))
    + path('M190,74 q2,-18 18,-20 q-6,8 -4,20 Z', noir, 4.5) + path('M206,74 q10,-14 24,-10 q-10,4 -12,14 Z', noir, 4.5);
  // le pull rayé, le col de chemise, le short
  const pull = forme(CORPS, rouge, [244, 262, 280].map(y => pave(140, y, 120, 9, 0, marine)).join('') + pave(140, 294, 120, 20, 0, rf) + ligne('M150,294 Q200,304 250,294', 3))
    + path('M180,214 L200,232 L220,214 L212,208 L200,222 L188,208 Z', blanc, 5);
  const cartable = forme('M130,216 Q130,198 148,198 H252 Q270,198 270,216 V296 Q270,308 256,308 H144 Q130,308 130,296 Z', vert, pave(120, 284, 160, 30, 0, vtf) + ligne('M138,212 q-2,30 0,64', 4, vtc))
    + rect(134, 246, 12, 28, 4, orange, 4) + rect(254, 246, 12, 28, 4, orange, 4);
  const bretelle = s => baton(`M${200 + s * 34},220 Q${200 + s * 40},250 ${200 + s * 36},292`, 9, orange, 4);
  const short = forme('M152,294 L248,294 L252,326 L204,326 L200,312 L196,326 L148,326 Z', beige, ligne('M200,296 V312 M160,302 q-2,10 -2,18', 3, bgf));
  // le cahier rose (des lignes sur l'étiquette, pas de mot), serré sous le bras
  const cahierS = g(rect(-26, -34, 52, 68, 5, cahier, 5) + rect(-16, -18, 32, 18, 3, page, 3) + ligne('M-12,-12 h24 M-12,-6 h18', 2.4, '#C9B8A6') + ligne('M-20,-34 v68', 3, chf) + ligne('M-18,-28 q0,24 2,52', 3, '#FBB8D2'), 'translate(126 276) rotate(-8)');
  return persoP({ peau: 4, cheveux: 'rien', penche: 6, ...SANS_BRAS,
    derriere: cartable,
    tenue: { corps: pull + short }, surCorps: bretelle(-1) + bretelle(1),
    bas: [-1, 1].map(s => jambe(`M${200 + s * 14},326 L${200 + s * 15},342`, p, 16) + rect(200 + s * 15 - 12, 326, 24, 16, 5, blanc, 5) + pave(200 + s * 15 - 10, 331, 20, 4, 0, rouge)).join(''),
    pieds: basket(182, 341, bleu) + basket(218, 341, bleu, -1),
    visage: { yeux: 'rond', bouche: 'grand', r: 9 }, chapeau: ras,
    surVisage: besicles(bleu, 19, 160, 31, 5.5) + sourcils(noir, 132, 31, 4.5),
    objet: manche(164, 236, 150, 296, rouge, .9, 15) + cahierS + main(148, 294, p)
      + manche(236, 236, 306, 114, rouge, -.35, 15) + bande(236, 236, 306, 114, marine, -.35, 15, 30, 9) + bande(236, 236, 306, 114, marine, -.35, 15, 54, 9) + doigt(306, 112, p, -86)
      + ligne('M330,92 l12,-8 M336,114 l16,-2 M282,84 l-10,-10', 4.5) + eclat(352, 60, 6, '#fff', 3) }); });

// ───────────────────────── LA CONDUCTRICE DE BUS ─────────────────────────
// Un carré blond qui dépasse de sa casquette d'uniforme (visière noire, insigne doré), veste bleu roi à épaulettes jaunes,
// chemise bleu ciel et foulard rouge rayé noué au cou ; elle tient à deux mains son grand volant et tourne en souriant.
ami('conductrice-de-bus', () => { const p = PEAUX[0], blond = '#F2C24B', blf = '#C9962A', blc = '#FBE29A', bleu = '#3F6FD9', bf = '#2B4FB0', bc = '#8DB0F5', ciel = '#BFE0FA', cif = '#8DBCE0', marine = '#2F3E63', or = '#F2C24B', orf = '#C9962A',
    noir = '#3A3540', nc = '#5E5868', gris = '#C9D2E0', gf = '#8A93A8', rouge = '#E0393E', rf = '#B5282E', blanc = '#FDFBF7', pant = '#2F3E63';
  const CARRE = 'M118,150 C108,74 160,64 200,64 C240,64 292,74 282,150 L286,200 C272,212 254,210 246,200 L154,200 C146,210 128,212 114,200 Z';
  const carre = forme(CARRE, blond, ligne('M122,160 q-2,20 4,36 M278,160 q2,20 -4,36', 3.5, blf));
  const meches = deux(() => path('M124,152 C120,132 126,122 138,116 C142,128 140,142 132,154 Z', blond, 4.5));
  // la casquette d'uniforme : le dessus, le bandeau tressé, la visière, l'insigne
  const casquette = forme('M118,112 C110,66 160,46 200,46 C240,46 290,66 282,112 Z', bleu, ligne('M140,66 Q162,50 190,48', 7, bc) + ligne('M200,48 V106', 3, bf))
    + forme('M118,98 Q200,84 282,98 L282,116 Q200,102 118,116 Z', marine, ligne('M120,107 Q200,93 280,107', 3.5, or, { 'stroke-dasharray': '7 5' }))
    + path('M126,116 Q200,102 274,116 Q290,132 264,134 Q200,120 136,134 Q110,132 126,116 Z', noir, 6) + ligne('M138,125 Q200,112 260,125', 3, nc)
    + path('M200,62 l12,8 l-4,14 h-16 l-4,-14 Z', or, 4) + rond(200, 74, 3, orf) + ligne('M184,72 q-8,-2 -14,4 M216,72 q8,-2 14,4', 3.5, or);
  // la veste bleu roi (les revers, les boutons dorés, les épaulettes), la chemise, le foulard rayé noué
  const PAN = s => s < 0 ? 'M156,224 Q176,214 190,218 L200,252 L196,306 Q168,308 148,304 Z' : 'M244,224 Q224,214 210,218 L200,252 L204,306 Q232,308 252,304 Z';
  const veste = forme(CORPS, ciel) + forme(PAN(-1), bleu, ligne('M166,240 q-4,24 -8,48', 3.5, bf) + ligne('M152,238 q4,-8 12,-10', 4, bc)) + forme(PAN(1), bleu, ligne('M234,240 q4,24 8,48', 3.5, bf))
    + path('M190,218 L200,252 L186,236 Z', bf, 4) + path('M210,218 L200,252 L214,236 Z', bf, 4)
    + [266, 288].map(y => circ(206, y, 4, or, 2.5)).join('') + pave(152, 226, 24, 8, 2, or) + pave(224, 226, 24, 8, 2, or) + ligne('M152,226 h24 M224,226 h24', 3);
  const RAYE = 'M178,214 Q200,232 222,214 L226,228 Q200,246 174,228 Z';
  const foulard = forme(RAYE, rouge, [178, 190, 202, 214].map(x => ligne(`M${x},212 l8,30`, 4, blanc)).join(''))
    + forme('M218,226 L242,248 L228,256 Z', rouge, ligne('M222,232 l14,16', 4, blanc)) + forme('M216,228 L224,256 L212,256 Z', rouge, ligne('M216,236 l2,14', 3.5, blanc)) + circ(217, 228, 6, rf, 4);
  // le grand volant (un peu tourné), tenu à deux mains
  const vx = 200, vy = 298, R = 40, a = -16;
  const pt = (deg, r = R) => [n(vx + r * Math.cos((deg + a) * Math.PI / 180)), n(vy + r * Math.sin((deg + a) * Math.PI / 180))];
  const volant = [90, 210, 330].map(d => { const [x, y] = pt(d, R - 4); return baton(`M${vx},${vy} L${x},${y}`, 8, gris, 4); }).join('')
    + circ(vx, vy, R, 'none', 20) + circ(vx, vy, R, 'none', 9, { stroke: noir }) + path(`M${pt(196, R).join(',')} A${R},${R} 0 0 1 ${pt(256, R).join(',')}`, 'none', 3, { stroke: '#8A8494' })
    + circ(vx, vy, 14, nc, 5) + circ(vx, vy, 6.5, rouge, 3.5) + ligne(`M${vx - 7},${vy - 6} q5,-5 11,-3`, 2.6, '#9A94A6');
  const [gx, gy] = pt(222), [dx, dy] = pt(318);
  return persoP({ peau: 0, cheveux: 'rien', penche: -7, ...SANS_BRAS,
    derriereTete: carre,
    tenue: { corps: veste }, surCorps: foulard, jambes: pant, chaussures: noir,
    pieds: deuxSouliers(noir, ligne('M-24,4 q8,-4 16,-2', 3, '#fff', { opacity: .5 })),
    visage: { yeux: 'rond', bouche: 'sourire' }, chapeau: meches + casquette,
    objet: manche(164, 236, +gx, +gy, bleu, -.4, 15) + bande(164, 236, +gx, +gy, or, -.4, 15, 54, 5) + manche(236, 236, +dx, +dy, bleu, .4, 15) + bande(236, 236, +dx, +dy, or, .4, 15, 52, 5)
      + volant + main(+gx, +gy, p) + main(+dx, +dy, p)
      + ligne('M124,262 q-10,22 0,44 M110,270 q-6,14 0,28 M280,246 q10,22 0,44 M294,254 q6,14 0,28', 4.5) + eclat(316, 186, 6, '#fff', 3) + eclat(98, 216, 4.5, '#fff', 3) }); });

// ───────────────────────── LE LIVREUR ─────────────────────────
// Casquette orange, gilet matelassé bleu marine sur un tee-shirt orange, bermuda et baskets ; il porte un gros colis en carton
// (le ruban adhésif, les deux flèches « ce côté en haut ») et, en équilibre dessus, un petit paquet rose à ruban qui vacille :
// il tire la langue de concentration.
ami('livreur', () => { const p = PEAUX[2], orange = '#F7802B', of = '#C95E14', oc = '#FFB070', marine = '#2F3E63', mf = '#1F2A47', mc = '#4A5C8E', carton = '#D9A45E', caf = '#A8743A', cac = '#EBC48A', scotch = '#F3DDA8',
    rose = '#F27CA8', rf = '#C9507E', jaune = '#FFD23F', noir = '#2E2226', short = '#5C6B8A', sf = '#46536E', blanc = '#FDFBF7';
  const casquette = path('M122,124 C112,66 160,50 200,50 C240,50 288,66 278,124 Q200,106 122,124 Z', orange) + ligne('M200,54 V110 M164,60 Q150,86 150,114 M236,60 Q250,86 250,114', 3.5, of)
    + circ(200, 52, 6, orange, 4) + ligne('M142,86 Q152,66 176,58', 7, oc)
    + path('M124,122 Q200,104 276,122 Q292,142 262,142 Q200,126 138,142 Q108,142 124,122 Z', of, 7);
  const cotes = deux(() => path('M124,150 C118,128 124,114 136,108 C142,122 140,138 132,152 Z', noir, 5));
  // le tee-shirt orange, le gilet matelassé (les coutures en travers), le bermuda
  const tee = forme(CORPS, orange) + path('M180,216 Q200,232 220,216', 'none', 5);
  const PAN = s => s < 0 ? 'M156,224 Q176,214 192,218 L194,306 Q168,308 148,304 Z' : 'M244,224 Q224,214 208,218 L206,306 Q232,308 252,304 Z';
  const gilet = forme(PAN(-1), marine, [246, 266, 286].map(y => ligne(`M140,${y} q30,4 56,0`, 3, mc)).join('')) + forme(PAN(1), marine, [246, 266, 286].map(y => ligne(`M204,${y} q30,4 56,0`, 3, mc)).join(''))
    + ligne('M194,222 V306 M206,222 V306', 4)
    + path('M166,224 Q200,240 234,224 L236,206 Q200,224 164,206 Z', marine, 5) + ligne('M168,216 Q200,232 232,216', 3, mc) + ligne('M200,224 V236', 3.5) + rect(196, 232, 8, 10, 2, '#C9D2E0', 3);
  const bermuda = forme('M152,294 L248,294 L252,326 L204,326 L200,312 L196,326 L148,326 Z', short, ligne('M200,296 V312 M160,302 q-2,10 -2,18', 3, sf));
  // le gros colis, et le petit paquet rose en équilibre (penché)
  const BOITE = 'M134,252 H266 V334 H134 Z';
  const colis = path('M134,252 L150,236 H282 L266,252 Z', cac, 5) + path('M266,252 L282,236 V318 L266,334 Z', caf, 5)
    + forme(BOITE, carton, pave(188, 250, 24, 90, 0, scotch) + ligne('M188,252 V334 M212,252 V334', 2.5, caf) + ligne('M140,300 q30,-4 40,24', 3, cac))
    + path('M190,252 L206,236 H226 L210,252 Z', scotch, 3)
    + [146, 166].map(x => path(`M${x},288 v-16 h-6 l10,-12 l10,12 h-6 v16 Z`, T, 0)).join('') + ligne('M142,294 h34', 4) + rect(222, 290, 36, 28, 3, blanc, 3.5) + ligne('M227,297 h22 M227,303 h16', 2.4, '#A3A8B6') + ligne('M228,309 v6 M231,309 v6 M235,309 v6 M237,309 v6 M241,309 v6 M244,309 v6 M248,309 v6 M250,309 v6', 1.6);
  const paquet = g(rect(-22, -16, 44, 32, 4, rose, 5) + pave(-4, -16, 8, 32, 0, jaune) + ligne('M-4,-16 v32 M4,-16 v32', 2.4) + path('M0,-16 q-16,-14 -16,-2 q4,6 16,2 Z', jaune, 3.5) + path('M0,-16 q16,-14 16,-2 q-4,6 -16,2 Z', jaune, 3.5) + ligne('M-18,-10 q6,-3 12,-3', 3, '#FBC3D8'), 'translate(244 220) rotate(12)');
  return persoP({ peau: 2, cheveux: 'rien', penche: -6, ...SANS_BRAS,
    tenue: { corps: tee + gilet + bermuda },
    bas: [-1, 1].map(s => jambe(`M${200 + s * 14},326 L${200 + s * 15},342`, p, 16) + rect(200 + s * 15 - 12, 330, 24, 12, 5, blanc, 5)).join(''),
    pieds: basket(182, 341, orange) + basket(218, 341, orange, -1),
    sansVisage: true, chapeau: cotes + casquette,
    surVisage: sansBouche({ yeux: 'rond' }) + langue(200, 182, 1),
    objet: manche(164, 236, 134, 306, orange, -.2, 15) + manche(236, 236, 268, 306, orange, .2, 15) + colis + main(136, 308, p) + main(266, 308, p) + paquet
      + ligne('M216,190 q-8,-6 -6,-16 M276,196 q8,-6 6,-16', 4) + ligne('M280,224 q10,-2 14,4 M206,226 q-10,-2 -14,4', 3.5) + eclat(312, 214, 6, '#fff', 3) }); });

// ───────────────────────── LE JOURNALISTE ─────────────────────────
// Cheveux châtains en houppette, chemise blanche aux manches retroussées, gilet sans manches bleu canard à losanges,
// une carte de presse (sans rien d'écrit) pendue au cou ; il nous tend son micro à grosse bonnette rouge, son carnet à spirale
// ouvert dans l'autre main, et un crayon derrière l'oreille.
ami('journaliste', () => { const p = PEAUX[1], chat = '#8A5230', chf = '#5E3418', chc = '#B57A4A', blanc = '#FDFBF7', bl = '#D5DCE8', canard = '#2F8FA8', caf = '#1F6A80', cac = '#6CC0D6', rouge = '#E5383B', rf = '#B5282E', rc = '#FF8A7A',
    noir = '#3A3540', nc = '#5E5868', page = '#FBF3E4', pgf = '#C9B8A6', jaune = '#FFD23F', pant = '#4A4658', bleu = '#5C8DF0';
  const coiffure = path('M122,148 C112,88 156,70 198,70 C244,70 290,88 278,148 C272,124 258,110 238,106 C220,110 196,108 178,98 C164,108 140,116 122,148 Z', chat)
    + path('M168,98 C160,70 192,48 226,58 C246,64 254,80 250,96 C236,84 214,82 196,96 Z', chat, 6) + ligne('M184,84 Q204,64 236,68 M200,92 q14,-12 34,-10', 3.5, chf) + ligne('M188,70 Q204,60 222,60', 5, chc);
  const crayon = tourne(rect(90, 142, 50, 10, 3, jaune, 3.5) + rect(86, 142, 9, 10, 3, '#F27CA8', 3.5) + path('M140,142 l10,5 l-10,5 Z', '#F2C890', 3), 14, 114, 147);
  // la chemise blanche, le gilet à losanges, la carte de presse
  const chemise = forme(CORPS, blanc, ligne('M200,232 V304', 3, bl)) + path('M180,214 L200,234 L220,214 L212,208 L200,224 L188,208 Z', blanc, 5);
  const losanges = [...Array(5)].map((_, i) => [...Array(6)].map((_, j) => path(`M${142 + i * 26 + (j % 2) * 13},${226 + j * 16} l7,8 l-7,8 l-7,-8 Z`, j % 2 ? cac : caf, 0)).join('')).join('');
  const GIL = 'M156,226 Q176,216 186,220 L200,262 L214,220 Q224,216 244,226 L250,304 Q200,316 150,304 Z';
  const gilet = forme(GIL, canard, losanges + pave(140, 292, 120, 20, 0, caf) + ligne('M150,292 Q200,304 250,292', 3));
  const carte = baton('M184,222 L194,262 M216,222 L206,262', 2.5, rouge, 2.5) + rect(186, 258, 28, 34, 4, blanc, 4) + rect(192, 264, 16, 12, 2, bleu, 0) + ligne('M192,282 h16 M192,287 h10', 2.4, bl);
  // le micro à grosse bonnette rouge, tendu vers nous (la bonnette ronde en avant, le cube de couleur sur le manche)
  const micro = baton('M288,260 L296,236', 10, noir, 4) + rect(278, 238, 30, 22, 4, jaune, 4.5) + rect(282, 242, 22, 14, 3, clair(jaune, .5), 0)
    + circ(300, 208, 30, rouge, 6) + [[-14, -12], [0, -16], [14, -10], [-18, 2], [-4, -2], [12, 4], [-10, 14], [6, 16], [20, 18]].map(([x, y]) => rond(300 + x, 208 + y, 2.2, rf)).join('') + ligne('M282,196 q6,-12 20,-14', 5, rc);
  // le carnet à spirale ouvert vers lui (la page couverte de lignes)
  const carnet = g(rect(-28, -36, 56, 72, 5, page, 5) + ligne('M-18,-14 h36 M-18,-4 h30 M-18,6 h36 M-18,16 h24 M-18,26 h32', 3, pgf) + [-20, -10, 0, 10, 20].map(x => circ(x, -38, 4, 'none', 3)).join('') + pave(-28, -36, 56, 10, 3, '#E0483E') + ligne('M-28,-26 h56', 3), 'translate(104 262) rotate(-10)');
  return persoP({ peau: 1, cheveux: 'rien', penche: 5, ...SANS_BRAS,
    oreilles: crayon,
    tenue: { corps: chemise + gilet }, surCorps: carte, jambes: pant,
    bas: jambage(-1, pant) + jambage(1, pant),
    pieds: deuxSouliers('#8A5A34', ligne('M-24,4 q8,-4 16,-2', 3, '#fff', { opacity: .5 })),
    visage: { yeux: 'rond', bouche: 'grand' }, chapeau: coiffure,
    surVisage: ligne('M154,136 q12,-10 26,-4 M222,128 q12,-6 24,2', 4.5, chf),
    objet: brasNu(164, 236, 112, 276, blanc, p, -.4, .55, 14, bl) + carnet + main(112, 280, p)
      + brasNu(236, 236, 290, 262, blanc, p, .3, .55, 14, bl) + micro + main(290, 264, p)
      + ligne('M340,186 q8,12 4,26 M352,174 q12,18 6,40', 4) + eclat(336, 150, 6, '#fff', 3) }); });

// ───────────────────────── LA NOUNOU ─────────────────────────
// Un foulard orange à pois noué sur la tête, une robe verte à petites fleurs, un lange rayé posé sur l'épaule ;
// elle berce au creux de son bras un bébé tout emmitouflé qui dort, et tient de l'autre main son doudou lapin.
ami('nounou', () => { const p = PEAUX[3], orange = '#F7802B', of = '#C95E14', oc = '#FFB070', vert = '#3FA65A', vtf = '#2A7A40', vtc = '#8CDB9A', blanc = '#FDFBF7', bl = '#D5DCE8', ciel = '#9AD8FF', cif = '#5AA8E0',
    jaune = '#FFE47A', jf = '#E5C04A', jc = '#FFF3C4', rose = '#F7B8C8', rsf = '#E58AA3', gris = '#D5D8E0', gf = '#A3A8B6', noir = '#2E2226', bebe = PEAUX[1];
  // le foulard noué (les deux pans du nœud en haut), à pois blancs
  const FOUL = 'M118,148 C104,76 158,52 200,52 C242,52 296,76 282,148 C272,124 248,108 200,108 C152,108 128,124 118,148 Z';
  const pois = d => decoupe(d, [[150, 72], [180, 62], [214, 60], [246, 70], [136, 100], [166, 88], [198, 80], [230, 86], [262, 98], [148, 118], [256, 120], [290, 40], [274, 30], [306, 56], [286, 18]].map(([x, y]) => rond(x, y, 4.2, blanc)).join(''));
  const PAN1 = 'M252,68 C254,44 270,26 296,26 C298,46 286,64 262,76 Z', PAN2 = 'M258,76 C276,58 300,54 314,66 C302,82 282,86 262,82 Z';
  const foulard = tache(PAN1, orange) + pois(PAN1) + path(PAN1) + tache(PAN2, orange) + pois(PAN2) + path(PAN2)
    + tache(FOUL, orange) + pois(FOUL) + path(FOUL) + ligne('M134,128 Q160,106 200,104', 3.5, of) + ligne('M150,70 Q172,58 196,58', 6, oc) + circ(258, 78, 10, orange, 5);
  const meches = path('M124,150 C122,126 136,112 156,108 C150,122 140,136 132,152 Z', noir, 4.5) + path('M276,150 C278,126 264,112 244,108 C250,122 260,136 268,152 Z', noir, 4.5);
  // la robe verte à petites fleurs, le lange rayé sur l'épaule
  const ROBE = 'M160,226 Q200,210 240,226 L268,322 Q200,340 132,322 Z';
  const fleurette = (x, y) => [0, 72, 144, 216, 288].map(a => rond(x + 4.5 * Math.cos(a * Math.PI / 180), y + 4.5 * Math.sin(a * Math.PI / 180), 3.2, blanc)).join('') + rond(x, y, 2.4, jaune);
  const robe = forme(ROBE, vert, [[178, 250], [222, 258], [196, 284], [240, 300], [160, 304], [212, 316]].map(([x, y]) => fleurette(x, y)).join('') + ligne('M140,312 Q200,330 260,312', 4, vtf, { 'stroke-dasharray': '6 6' }))
    + path('M180,218 Q200,236 220,218', 'none', 5);
  const LANGE = 'M210,216 Q236,204 258,220 Q266,250 264,282 L250,290 L244,276 L236,292 L228,276 Q232,246 210,216 Z';
  const lange = forme(LANGE, blanc, [226, 240, 254, 268, 282].map(y => ligne(`M206,${y} H272`, 4, ciel)).join('') + ligne('M222,222 q14,-6 28,4', 3, '#fff'));
  // le bébé tout emmitouflé (endormi), dans le creux du bras
  const bebeD = g(path('M-46,10 C-52,-24 -20,-44 10,-40 C40,-36 56,-10 50,16 C44,42 10,52 -16,46 C-38,40 -42,28 -46,10 Z', jaune, 6)
      + path('M-36,-8 C-30,-30 -6,-36 12,-32 C2,-20 -14,-12 -36,-8 Z', jc, 0) + ligne('M-30,24 q20,10 46,4 M-36,34 q16,8 34,6', 3.5, jf)
      + circ(-6, -8, 24, bebe, 5) + path('M-28,-14 C-28,-36 14,-40 16,-18 C4,-24 -14,-24 -28,-14 Z', jc, 4.5) + circ(-6, -36, 6, jc, 4)
      + yeux(-6, -6, 9, 4.5, 'dodo') + ovale(-20, 2, 5, 3.2, '#F48FA0', { opacity: .9 }) + ovale(8, 2, 5, 3.2, '#F48FA0', { opacity: .9 }) + ligne('M-10,6 q4,3 8,0', 2.6)
      + path('M26,-30 q4,-6 10,-4 M32,-40 q6,-4 10,0', 'none', 3), 'translate(130 268) rotate(-16)');
  const dodo = path('M78,206 a14,14 0 1 0 14,20 a11,11 0 1 1 -14,-20 Z', '#FFE47A', 4) + etoile(100, 190, 7, '#FFE47A', 3);
  // le doudou lapin (gris, les oreilles roses), tenu par une patte
  const doudou = g(path('M-10,-30 C-20,-58 -12,-66 -6,-64 C2,-60 0,-42 -2,-30 Z', gris, 4) + path('M6,-30 C10,-58 22,-62 26,-56 C28,-48 18,-38 12,-28 Z', gris, 4)
      + ligne('M-8,-36 C-12,-52 -10,-58 -7,-58 M10,-36 C14,-50 20,-54 22,-52', 4, rose)
      + ell(2, 6, 16, 18, gris, 4.5) + circ(2, -16, 17, gris, 4.5) + rond(-5, -18, 2.6, T) + rond(9, -18, 2.6, T) + path('M0,-12 h4 l-2,3 Z', rsf, 2) + ovale(-9, -11, 3.5, 2.4, rose) + ovale(13, -11, 3.5, 2.4, rose)
      + ovale(2, 10, 9, 10, blanc) + ell(-12, 20, 7, 6, gris, 4) + ell(16, 20, 7, 6, gris, 4), 'translate(292 228) rotate(10)');
  return persoP({ peau: 3, cheveux: 'rien', penche: -7, ...SANS_BRAS,
    tenue: { robe: true, corps: robe },
    bas: jambe('M186,326 L185,342', p, 16) + jambe('M214,326 L215,342', p, 16),
    pieds: soulier(182, 341, orange, 1, 0, 1, ligne('M-20,4 q8,-4 14,-2', 3, '#fff', { opacity: .6 })) + soulier(218, 341, orange, -1, 0, 1, ligne('M-20,4 q8,-4 14,-2', 3, '#fff', { opacity: .6 })),
    visage: { yeux: 'joie', bouche: 'sourire' }, chapeau: meches + foulard,
    objet: manche(164, 236, 176, 290, vert, .9, 15) + bebeD + main(176, 290, p) + dodo
      + manche(236, 236, 286, 256, vert, .4, 15) + lange + doudou + main(286, 256, p) + coeur(330, 180, 8, '#F0483E', 4) + coeur(318, 152, 5.5, '#F0483E', 3) }); });

module.exports = L;

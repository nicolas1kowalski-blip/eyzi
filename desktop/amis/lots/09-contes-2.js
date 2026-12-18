// LOT 09 (suite) — LES HÉROS DES CONTES
// Le prince, la Belle au bois dormant, Raiponce, le pharaon, la petite poule rousse, le vilain petit canard,
// les trois petits cochons, Jack et le haricot magique, le géant, l'ange.
// (Le début du lot est dans lots/09-contes.js : Cendrillon, le Petit Poucet, Boucle d'or, Guignol.)
const A = require('../atelier.js');
const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, TETE, bras, perso,
  CH, OB, lunettes, moustache, barbe, cape, masque, CORPS_BETE, bete, pm, nez, tuyau, oeil, joue, OEUF, oiseau, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (un manche, une tige, un ruban)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// une petite fleur à cinq pétales
const fleur = (x, y, r, c, cc = '#FFD23F', w = 3) => [0, 72, 144, 216, 288].map(a => circ(x + r * Math.sin(a * Math.PI / 180), y - r * Math.cos(a * Math.PI / 180), r * .68, c, w)).join('') + circ(x, y, r * .56, cc, w);
// un arc de cercle (de l'angle a0 à l'angle a1, en degrés, dans le sens des aiguilles d'une montre)
const arc = (cx, cy, r, a0, a1) => { const p = a => [n(cx + r * Math.cos(a * Math.PI / 180)), n(cy + r * Math.sin(a * Math.PI / 180))], [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0},${y0} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1},${y1}`; };
// un nœud de ruban (deux coques et le cœur du nœud)
const noeud = (x, y, l, h, c, w = 5) => path(`M${x},${y} l${-l},${-h} q${-l * .3},${h} 0,${2 * h} Z`, c, w) + path(`M${x},${y} l${l},${-h} q${l * .3},${h} 0,${2 * h} Z`, c, w) + circ(x, y, h * .5, c, w - 1);
// une feuille en amande, de (x,y) vers l'angle a (0 = vers la droite), longue de l, avec sa nervure
const feuille = (x, y, l, a, c, w = 5, k = .34) => place(path(`M0,0 C${n(l * .3)},${n(-l * k)} ${n(l * .75)},${n(-l * k)} ${l},0 C${n(l * .75)},${n(l * k)} ${n(l * .3)},${n(l * k)} 0,0 Z`, c, w) + ligne(`M${n(l * .12)},0 H${n(l * .8)}`, w * .6, fonce(c, .72)), x, y, 1, a);
// des points à pas réguliers le long d'une courbe faite de morceaux de Bézier [[p0,p1,p2,p3], …] : { x, y, a } (a = la direction, en degrés)
const cub = ([a, b, c, d], t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
function suit(segs, pas) { const pts = []; let reste = pas, prev = null;
  for (const s of segs) for (let i = 0; i <= 120; i++) { const q = cub(s, i / 120);
    if (prev) { reste += Math.hypot(q[0] - prev[0], q[1] - prev[1]); if (reste >= pas) { pts.push({ x: q[0], y: q[1], a: Math.atan2(q[1] - prev[1], q[0] - prev[0]) * 180 / Math.PI }); reste = 0; } }
    prev = q; }
  return pts; }

// Le même petit personnage que perso() (voir kit.js), mais sa tête peut pencher : « penche » est l'angle, autour du cou.
function persoP(o = {}) {
  const peau = o.peauC || PEAUX[o.peau ?? 0], cheveu = CHEVEUX[o.couleur || 'brun'] || o.couleur;
  const co = (COIFFURES[o.cheveux || 'court'] || COIFFURES.court)(cheveu);
  const tenue = o.tenue || TENUES.haut('#5C8DF0');
  const manche = o.manche === 'peau' ? peau : (o.manche || '#5C8DF0');
  const ch = o.chaussures || '#6B4A3A', jambe = o.jambes === 'peau' ? peau : (o.jambes || '#3F4A6B');
  const mg = o.mainG || [128, 286], md = o.mainD || [272, 286], main = o.gants || peau;
  const brasG = bras(164, 236, mg[0], mg[1], manche, main, mg[3] ?? -.25), brasD = bras(236, 236, md[0], md[1], manche, main, md[3] ?? .25);
  const hautJ = tenue.robe ? (tenue.court ? 296 : 316) : 296;
  const soulier = 'M163,341 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z';
  const jambes = o.sansJambes ? '' : (o.bas !== undefined ? o.bas : [-1, 1].map(s => rect(200 + (s < 0 ? -32 : 8), hautJ, 24, 346 - hautJ + 6, 8, jambe)).join(''))
    + (o.bottes ? [-1, 1].map(s => rect(200 + (s < 0 ? -34 : 6), 318, 28, 30, 6, ch)).join('') : '')
    + (o.pieds !== undefined ? o.pieds : (path(soulier, ch) + miroir(path(soulier, ch))));
  const pen = d => (o.penche ? tourne(d, o.penche, 200, 216) : d);
  const tete = (o.sansOreilles ? '' : circ(TETE.x - 75, TETE.y + 8, 12, peau) + circ(TETE.x + 75, TETE.y + 8, 12, peau)) + (o.oreilles || '') + ell(TETE.x, TETE.y, TETE.rx, TETE.ry, peau);
  return (o.fond || '') + pen(co.derriere || '') + (o.derriere || '')
    + (mg[2] ? '' : brasG) + (md[2] ? '' : brasD) + (o.objetDerriere || '')
    + jambes + tenue.corps + (o.surCorps || '')
    + pen(tete + (o.sousVisage || '') + (o.sansVisage ? '' : visage(TETE.x, TETE.y + 8, o.visage || {})) + (o.surVisage || '') + (o.chapeauSeul ? '' : (co.devant || '')) + (o.chapeau || ''))
    + (mg[2] ? brasG : '') + (md[2] ? brasD : '') + (o.objet || '');
}
// une petite couronne dorée posée sur le haut de la tête (cx : son milieu ; y : sa base)
const couronne = (cx, y, l = 34, h = 40, or = '#FFD23F', pierre = '#E0483E') => { const x0 = cx - l, x1 = cx + l;
  return path(`M${x0},${y} L${x0 - 7},${y - h * .82} L${n(cx - l * .46)},${n(y - h * .46)} L${cx},${y - h} L${n(cx + l * .46)},${n(y - h * .46)} L${x1 + 7},${y - h * .82} L${x1},${y} Q${cx},${y - 9} ${x0},${y} Z`, or, 6)
    + ligne(`M${x0 + 3},${y - 9} Q${cx},${y - 18} ${x1 - 3},${y - 9}`, 3, '#E5A91C')
    + circ(x0 - 7, y - h * .82, 4.5, or, 3.5) + circ(cx, y - h, 5, or, 3.5) + circ(x1 + 7, y - h * .82, 4.5, or, 3.5)
    + circ(cx, y - h * .42, 5.5, pierre, 3.5) + rond(cx - 1.5, y - h * .42 - 1.5, 1.8, '#fff'); };

// ───────────────────────── LE PRINCE ─────────────────────────
ami('prince', () => { const p = PEAUX[4], rouge = '#D9342B', rougeF = '#B02620', or = '#FFD23F', orF = '#E5A91C', bleu = '#3F7FE0', violet = '#6C4BB8', creme = '#F6EFE2';
  const CAPE = 'M166,222 L234,222 L294,288 Q290,314 270,304 Q258,322 240,310 L160,310 Q140,324 124,308 Q102,316 90,294 Q82,272 96,252 Z';
  const epaulette = x => ligne(`M${x - 10},234 v8 M${x},236 v8 M${x + 10},234 v8`, 8, T) + ligne(`M${x - 10},234 v8 M${x},236 v8 M${x + 10},234 v8`, 3.5, orF)
    + ell(x, 228, 17, 8, or, 5) + ligne(`M${x - 8},226 q8,-4 16,0`, 2.5, '#fff', { opacity: .7 });
  return persoP({ peau: 4, cheveux: 'court', couleur: 'noir', manche: rouge, jambes: creme, chaussures: '#33272B', bottes: true, penche: 9,
    derriere: forme(CAPE, violet, tache('M176,236 L224,236 L262,300 L128,300 L112,262 Z', fonce(violet, .72)) + ligne('M108,270 Q104,286 108,300 M268,262 Q278,280 280,298', 4, fonce(violet, .72))),
    tenue: TENUES.haut(rouge, { motif: decoupe(CORPS, ligne('M250,216 L144,308', 28, T) + ligne('M250,216 L144,308', 19, bleu) + ligne('M243,213 L137,305', 3, clair(bleu, .5)))
        + [[181, 244], [179, 259], [221, 277]].map(([x, y]) => circ(x, y, 5, or, 3.5) + rond(x - 1.5, y - 1.5, 1.5, '#fff')).join('')
        + pave(152, 286, 96, 12, 0, or) + ligne('M152,286 h96 M151,298 h98', 4) + rect(190, 283, 20, 18, 4, orF, 4) + path(CORPS)
        + path('M180,220 Q200,238 220,220 L222,230 Q200,250 178,230 Z', or, 5) }),
    mainG: [98, 254, false, -.2], mainD: [214, 256, true, 1.9],
    visage: { yeux: 'joie', bouche: 'sourire' },
    chapeau: couronne(200, 84, 30, 40),
    objetDerriere: ligne('M117,241 l-5,12', 7, or),
    objet: epaulette(157) + epaulette(243)
      + ligne('M168,323 h24 M208,323 h24', 5, or)
      + eclat(254, 44, 9, '#fff', 3) + eclat(78, 222, 7, '#fff', 3) }); });

// ───────────────────────── LA BELLE AU BOIS DORMANT ─────────────────────────
ami('belle-au-bois-dormant', () => { const p = PEAUX[0], roux = '#E66F2A', rouxF = '#B9531C', rouxC = '#F59A55', vert = '#3FA66B', vertF = '#2B8552', or = '#F7C63B', orF = '#D9951A', rose = '#E0342B';
  const pen = 11;
  const JUPE = 'M172,256 C122,264 100,314 94,352 Q200,384 306,352 C300,314 278,264 228,256 Z';
  const CHUTE = 'M124,140 C104,190 92,244 102,300 C110,318 136,318 150,300 L250,300 C264,318 290,318 298,300 C308,244 296,190 284,150 Z';
  const CALOTTE = 'M116,152 C104,66 160,58 200,58 C240,58 296,66 284,152 L286,206 L114,206 Z';
  const laRose = (x, y, r) => circ(x, y, r, rose, 5.5) + ligne(arc(x, y, r * .55, -30, 250) + ' ' + arc(x + r * .08, y + r * .05, r * .2, 100, 380), 3.5, '#8F1D1D')
    + ligne(`M${n(x - r * .62)},${n(y - r * .5)} q${n(r * .3)},${n(-r * .4)} ${n(r * .7)},${n(-r * .36)}`, 3, '#F9A0A0');
  return persoP({ peau: 0, cheveux: 'meche', couleur: roux, manche: vert, sansJambes: true, penche: pen,
    derriere: path(CHUTE, 'none', 16) + tourne(path(CALOTTE, 'none', 16), pen, 200, 216) + tache(CHUTE, roux) + tourne(tache(CALOTTE, roux), pen, 200, 216)
      + ligne('M120,200 q-10,44 -4,92 M138,226 q-8,36 -2,72 M286,214 q8,40 0,82 M268,236 q6,34 2,62', 4, rouxF)
      + ligne('M110,246 q-2,24 4,44 M294,250 q2,22 -4,40', 4, rouxC),
    tenue: { robe: true, corps: ell(178, 370, 14, 8, or, 5) + ell(222, 370, 14, 8, or, 5)
      + forme(JUPE, vert, tache('M184,250 L216,250 L246,400 L154,400 Z', or) + ligne('M184,250 L160,372 M216,250 L240,372', 4.5)
          + ligne('M60,346 Q200,380 340,346', 16, or) + ligne('M92,336 Q200,368 308,336', 3.5)
          + ligne('M150,286 Q128,314 118,340 M250,286 Q272,314 282,340', 4, vertF)
          + feuille(200, 334, 12, 150, vert, 3) + feuille(200, 334, 12, 30, vert, 3) + circ(200, 332, 5.5, rose, 3)
          + [112, 136, 164, 236, 264, 288].map((x, i) => rond(x, 349 + [0, 7, 11, 11, 7, 0][i], 3.2, orF)).join(''))
      + path('M162,226 Q200,212 238,226 L232,262 Q200,272 168,262 Z', or) + ligne('M168,258 Q200,268 232,258', 6, vertF)
      + path('M180,220 Q200,240 220,220', p, 6) },
    surCorps: circ(160, 234, 14, vert, 6) + circ(240, 234, 14, vert, 6),
    mainG: [187, 302, true, -.25], mainD: [213, 302, true, .25],
    visage: { yeux: 'dodo', bouche: 'petit', db: 24 },
    surVisage: ligne('M160,160 l-7,5 M163,166 l-5,7 M240,160 l7,5 M237,166 l5,7', 3.5),
    chapeau: couronne(200, 80, 26, 34, '#FFD23F', '#F27CA8'),
    objet: baton('M200,318 V268', 4, '#3E9148', 3.5) + feuille(200, 286, 19, 16, '#5DBB63', 4) + feuille(200, 294, 17, 168, '#5DBB63', 4)
      + path('M183,264 q17,15 34,0 l-6,-13 h-22 Z', '#3E9148', 4) + laRose(200, 248, 19)
      + circ(188, 303, 11, p, 6) + circ(212, 303, 11, p, 6)
      + etoile(112, 92, 9, '#FFF3C4', 3.5) + etoile(92, 126, 6, '#FFF3C4', 3) }); });

// ───────────────────────── RAIPONCE ─────────────────────────
// La tresse : des maillons en forme de cœur, la pointe vers le bout, posés l'un sur l'autre le long d'une courbe. Elle rend
// ses maillons un par un ({ x, y, a, s }) pour qu'on puisse en glisser une partie derrière le corps et le reste devant.
function tresse(segs, w0, w1, c, f) { const pts = suit(segs, (w0 + w1) / 2 * .43), N = pts.length;
  return pts.map((q, i) => { const w = w0 + (w1 - w0) * i / (N - 1), h = w * .36;
    const d = `M${n(-h)},0 C${n(-h * 1.5)},${n(-w * .3)} ${n(-h * .5)},${n(-w * .6)} ${n(h * .3)},${n(-w * .42)} Q${n(h)},${n(-w * .2)} ${n(h)},0 Q${n(h)},${n(w * .2)} ${n(h * .3)},${n(w * .42)} C${n(-h * .5)},${n(w * .6)} ${n(-h * 1.5)},${n(w * .3)} ${n(-h)},0 Z`;
    return { x: q.x, y: q.y, a: q.a, w, s: place(path(d, c, 5) + ligne(`M${n(-h * .8)},0 H${n(h * .1)}`, 3, f), n(q.x), n(q.y), 1, n(q.a)) }; }); }
ami('raiponce', () => { const p = PEAUX[2], chat = '#A8642F', chatF = '#7A4520', turq = '#19B5B0', turqF = '#0E8F8C', turqC = '#9BE5DF', ruban = '#F27CA8';
  const ROBE = 'M162,226 Q200,210 238,226 L272,320 Q200,340 128,320 Z';
  const t = tresse([[[262, 112], [318, 132], [306, 196], [298, 246]], [[298, 246], [292, 296], [318, 330], [300, 358]], [[300, 358], [284, 388], [230, 374], [186, 378]], [[186, 378], [146, 382], [112, 388], [92, 362]]], 52, 36, chat, chatF);
  const der = t.filter(m => m.y < 352).reverse().map(m => m.s).join(''), dev = t.filter(m => m.y >= 352).reverse().map(m => m.s).join('');
  const bout = t[t.length - 1];
  const fl = [[2, '#F27CA8'], [6, '#FDFBF7'], [10, '#FFD23F'], [14, '#C9A9F2'], [18, '#F27CA8'], [22, '#FDFBF7'], [26, '#FFD23F']].filter(([i]) => t[i]).map(([i, c]) => fleur(n(t[i].x), n(t[i].y), 7.5, c, c === '#FFD23F' ? '#F08A2E' : '#FFD23F', 3)).join('');
  return perso({ peau: 2, cheveux: 'meche', couleur: chat, manche: turqC, jambes: 'peau', chaussures: '#F0705A',
    derriere: path('M118,150 C108,66 160,58 200,58 C240,58 292,66 282,150 C286,178 280,194 268,202 L132,202 C120,194 114,178 118,150 Z', chat) + der,
    tenue: { robe: true, corps: forme(ROBE, turq, ligne('M110,306 Q200,330 290,306', 15, turqC) + ligne('M134,297 Q200,316 266,297', 3.5, turqF)
          + [146, 173, 200, 227, 254].map((x, i) => rond(x, 309 + [0, 5, 7, 5, 0][i], 3.4, '#FFD23F')).join('')
          + ligne('M168,274 q-8,14 -12,28 M232,274 q8,14 12,28', 3.5, turqF))
      + path('M164,226 Q200,212 236,226 L232,268 Q200,278 168,268 Z', turqF, 6) + ligne('M190,238 l20,10 M210,238 l-20,10 M190,252 l20,10 M210,252 l-20,10', 3, '#FDFBF7')
      + path('M180,220 Q200,238 220,220', p, 6) },
    surCorps: circ(160, 234, 15, turqC, 6) + circ(240, 234, 15, turqC, 6),
    mainG: [112, 228, false, -.45], mainD: [286, 270, true, .5],
    visage: { yeux: 'cils', bouche: 'grand' },
    chapeau: fleur(144, 112, 9, '#F27CA8', '#FFD23F', 3.5),
    objet: place(forme('M0,-9 C16,-14 34,-8 44,0 C34,8 16,14 0,9 Z', chat, ligne('M6,-3 H30 M6,4 H28', 3, chatF), 5), n(bout.x), n(bout.y), 1, n(bout.a))
      + dev + fl
      + place(path('M0,0 q-4,-22 -22,-22 q-2,16 10,22 Z', ruban, 4.5) + path('M0,0 q-4,22 -22,22 q-2,-16 10,-22 Z', ruban, 4.5) + circ(0, 0, 6, ruban, 4), n(bout.x), n(bout.y), 1, n(bout.a) + 180)
      + circ(286, 270, 11, p, 6)
      + baton('M112,226 V206', 3.5, '#3E9148', 3) + fleur(112, 196, 9, '#FDFBF7', '#FFD23F', 3.5) + circ(112, 230, 11, p, 6) }); });

// ───────────────────────── LE PHARAON ─────────────────────────
ami('pharaon', () => { const p = PEAUX[3], or = '#FFD23F', orF = '#E5A91C', bleu = '#2F6FD0', turq = '#19B5B0', rouge = '#E0483E', blanc = '#FDFBF7';
  const AILES = 'M200,50 C142,50 112,84 108,128 L84,208 Q94,238 128,238 L272,238 Q306,238 316,208 L292,128 C288,84 258,50 200,50 Z';
  const DOME = 'M118,132 C110,72 160,50 200,50 C240,50 290,72 282,132 Q200,104 118,132 Z';
  const PAN = 'M147,216 Q142,244 146,264 Q160,278 174,264 Q178,244 175,220 Z';
  const COLLIER = 'M152,230 Q200,212 248,230 L250,252 Q200,290 150,252 Z';
  const PAGNE = 'M150,280 L250,280 L266,326 Q200,342 134,326 Z';
  const bracelet = (x, y, a) => place(ligne('M-4,0 h8', 15, or, { 'stroke-linecap': 'butt' }) + ligne('M-4.5,-8 v16 M4.5,-8 v16', 3), x, y, 1, a);
  const CROSSE = 'M282,318 V150 q0,-30 24,-30 q22,0 22,22 q0,14 -12,16';
  return perso({ peau: 3, cheveux: 'rien', manche: 'peau', jambes: 'peau', chaussures: orF,
    derriere: forme(AILES, or, [136, 158, 180, 202, 224].map(y => ligne(`M60,${y} H340`, 11, bleu)).join('')),
    tenue: { robe: true, corps: path(CORPS, p)
      + forme(PAGNE, blanc, ligne('M166,294 l-8,40 M232,294 l8,40 M150,300 l-6,30 M250,300 l6,30', 3.5, '#C9D0DC'))
      + forme('M184,286 L216,286 L222,336 Q200,344 178,336 Z', rouge, ligne('M170,306 H230 M170,322 H230', 5, or), 5)
      + pave(150, 275, 100, 13, 0, or) + ligne('M150,275 h100 M149,288 h102', 4) + rect(191, 272, 18, 19, 4, turq, 4) },
    surCorps: forme(COLLIER, turq, ligne('M148,238 Q200,270 252,238', 9, rouge) + ligne('M150,227 Q200,250 250,227', 9, or))
      + [[166, 261], [183, 270], [200, 273], [217, 270], [234, 261]].map(([x, y]) => rond(x, y, 3.2, or)).join('')
      + forme('M192,212 L189,246 Q200,255 211,246 L208,212 Z', or, ligne('M180,226 H220 M180,238 H220', 4, '#1F3F7A'), 5)
      + deux(() => forme(PAN, or, [228, 246, 264].map(y => ligne(`M130,${y} H190`, 8, bleu)).join(''))),
    mainG: [116, 268, true, -.2], mainD: [282, 258, true, .2],
    visage: { bouche: 'grand' },
    surVisage: ligne('M158,157 l-13,3 M242,157 l13,3', 4.5) + ligne('M158,140 q12,-7 24,-1 M218,139 q12,-6 24,1', 4.5),
    chapeau: forme(DOME, or, [-150, -125, -100, -80, -55, -30].map(a => ligne(`M200,150 L${n(200 + 200 * Math.cos(a * Math.PI / 180))},${n(150 + 200 * Math.sin(a * Math.PI / 180))}`, 11, bleu)).join(''))
      + path('M115,120 Q200,92 285,120 L284,138 Q200,110 116,138 Z', orF, 6)
      + path('M190,118 C176,98 188,72 200,70 C212,72 224,98 210,118 Z', or, 5) + ligne('M200,84 V112', 3, orF) + rond(195, 90, 2.4, T) + rond(205, 90, 2.4, T) + circ(200, 102, 4, rouge, 2.5),
    objet: tourne(baton('M116,300 V250', 6, or, 4) + baton('M100,262 H132', 6, or, 4) + ligne('M116,298 V252', 6, or) + path('M116,252 C100,238 102,214 116,214 C130,214 132,238 116,252 Z', 'none', 14) + path('M116,252 C100,238 102,214 116,214 C130,214 132,238 116,252 Z', 'none', 6, { stroke: or }), -8, 116, 268)
      + circ(116, 268, 11, p, 6) + bracelet(135, 257, 148)
      + tourne(ligne(CROSSE, 17, T) + ligne(CROSSE, 9, or) + ligne(CROSSE, 9, bleu, { 'stroke-dasharray': '11 13', 'stroke-linecap': 'butt', 'stroke-dashoffset': 4 }), 11, 282, 258)
      + circ(282, 258, 11, p, 6) + bracelet(262, 250, 24) }); });

// ───────────────────────── LA PETITE POULE ROUSSE ─────────────────────────
// un épi de blé : la tige part de (x,y) et monte dans la direction a ; les grains en chevrons, la barbe au bout
const epi = (x, y, a, l = 70, k = 1, c = '#F7C63B') => place(ligne(`M0,0 V${-l}`, 8, T) + ligne(`M0,0 V${-l}`, 3.5, '#D9A02A')
  + ligne(`M0,${-l - 46} v-15 M-7,${-l - 38} l-6,-13 M7,${-l - 38} l6,-13`, 3)
  + [0, 1, 2, 3].map(i => tourne(ell(-8, -l - 6 - i * 11, 9, 6, c, 3.5), -38, -8, -l - 6 - i * 11) + tourne(ell(8, -l - 6 - i * 11, 9, 6, c, 3.5), 38, 8, -l - 6 - i * 11)).join('')
  + ell(0, -l - 48, 6, 9, c, 3.5), x, y, k, a);
ami('petite-poule-rousse', () => { const c = '#D9662B', cF = '#B24E1C', cC = '#F3A45C', bec = '#FFB52E', rouge = '#E0342B', bleu = '#3F8FE0';
  const AILE = 'M108,214 C78,234 78,286 104,306 C122,294 126,252 124,220 Z';
  const TABLIER = 'M126,252 Q200,266 274,252 L290,322 Q200,352 110,322 Z';
  const aile = () => forme(AILE, cF, ligne('M92,262 q10,8 22,2 M90,282 q12,8 24,0', 3.5, '#8F3C14'));
  return path('M174,100 C162,66 186,56 196,76 C198,50 226,52 224,78 C238,62 256,80 240,104 Z', rouge)
    + deux(() => path('M172,336 l-16,28 h40 l-8,-28 Z', '#F08A2E', 6))
    + forme(OEUF, c, ovale(200, 262, 60, 44, cC)
        + tache(TABLIER, '#FDFBF7') + decoupe(TABLIER, [112, 138, 164, 190, 216, 242, 268].map(x => pave(x, 240, 13, 120, 0, rouge, { opacity: .5 })).join('') + [262, 288, 314, 340].map(y => pave(100, y, 200, 13, 0, rouge, { opacity: .5 })).join(''))
        + path(TABLIER, 'none', 6) + ligne('M122,254 Q200,268 278,254', 9, rouge)
        + tache('M80,60 H320 V156 Q200,112 80,156 Z', bleu) + ligne('M106,158 Q200,116 294,158', 5)
        + [[150, 124], [182, 108], [218, 108], [250, 124], [200, 128], [166, 142], [234, 142], [128, 150], [272, 150]].map(([x, y]) => rond(x, y, 4.5, '#fff')).join(''))
    + epi(158, 306, -46, 84, 1.2) + epi(156, 306, -22, 84, 1.2) + epi(156, 306, -34, 92, 1.2)
    + aile()
    + tourne(miroir(aile()), -30, 292, 222)
    + path('M286,150 q30,-12 44,6 q-18,10 -34,4 q12,14 6,32 q-20,-8 -22,-34 Z', bleu, 6) + circ(288, 152, 9, bleu, 5)
    + yeux(200, 182, 34, 11, 'cils') + joues(200, 206, 58, 13, 8)
    + path('M189,216 C184,232 193,244 200,244 C207,244 216,232 211,216 Z', rouge, 5)
    + path('M182,198 h36 l-18,24 Z', bec, 6) + ligne('M186,204 h28', 3, '#E08A1E'); });

// ───────────────────────── LE VILAIN PETIT CANARD ─────────────────────────
ami('vilain-petit-canard', () => { const c = '#A9AFBC', cF = '#878D9C', cC = '#DDE1E9', bec = '#F5A93B', becF = '#D9822A', patte = '#F08A2E';
  const pied = () => baton('M172,326 v18', 9, patte) + path('M166,338 C150,346 120,350 98,358 Q88,368 102,376 Q116,372 124,380 Q140,374 148,382 Q168,378 178,364 Q184,348 178,338 Z', patte, 6) + ligne('M164,348 L126,366 M170,352 L150,370', 3.5, becF);
  const TOUPET = 'M176,84 C172,62 162,50 150,42 C168,42 182,50 190,64 C190,46 194,30 206,18 C208,36 210,50 210,64 C220,52 234,44 250,42 C240,54 232,68 228,86 Z';
  const FAVORI = 'M118,164 C104,164 94,158 84,150 C88,166 96,176 104,182 C94,186 86,192 80,202 C94,206 106,206 118,202 Z';
  const TETE_ = dEll(200, 146, 96, 82);
  const AILE = 'M144,258 C112,256 84,270 66,292 C76,294 86,293 96,290 C88,300 84,308 82,320 C92,318 102,314 110,308 C110,316 108,324 104,332 C126,324 142,304 150,284 Z';
  const CORPS_ = dEll(200, 290, 72, 62);
  const QUEUE = 'M256,306 C276,304 292,296 304,284 C302,298 298,308 290,316 C298,320 306,322 314,322 C298,334 282,340 264,338 Z';
  const uni = (ds, k) => ds.map(d => path(d, 'none', 16)).join('') + ds.map(d => tache(d, k)).join('');
  const plume = place(path('M0,-40 C20,-26 22,12 6,34 L0,46 L-6,34 C-22,12 -20,-26 0,-40 Z', '#FDFBF7', 5) + ligne('M0,-28 V44', 3, '#C9D0DC') + ligne('M0,-10 l-10,-9 M0,4 l11,-9 M0,18 l-9,-8', 3, '#C9D0DC'), 344, 84, 1, 24);
  const tete = miroir(uni([FAVORI], c)) + uni([TOUPET, FAVORI, TETE_], c)
    + ligne('M190,64 q2,10 0,18 M210,64 q0,10 2,18', 3.5, cF) + ovale(200, 196, 62, 30, cC)
    + rond(160, 148, 19, '#fff') + rond(240, 148, 19, '#fff') + yeux(200, 150, 40, 14) + joues(200, 182, 68, 14, 9)
    + path('M158,188 C156,170 244,170 242,188 C248,208 224,218 200,218 C176,218 152,208 158,188 Z', bec, 6) + ligne('M166,196 Q200,212 234,196', 4, becF) + rond(190, 184, 2.6, T) + rond(210, 184, 2.6, T)
    + ligne('M178,178 q22,-8 44,0', 3, '#FFD98A');
  return deux(pied)
    + uni([QUEUE, CORPS_], c) + ovale(200, 302, 46, 44, cC) + ligne('M176,300 l8,8 l8,-8 M208,300 l8,8 l8,-8 M192,322 l8,8 l8,-8', 3.5, c)
    + deux(() => forme(AILE, cF, ligne('M96,290 L126,280 M110,308 L134,296', 3.5, c)))
    + tourne(tete, -6, 200, 226)
    + plume + ligne('M362,22 q10,10 6,24', 3.5); });

// ───────────────────────── LES TROIS PETITS COCHONS ─────────────────────────
// Un petit cochon debout, en salopette (dessiné comme perso(), dans le carré de 400 : les sabots sont à y = 364).
function cochon(o) { const r = '#F9B4C6', rF = '#F28FAA', sab = '#C4627E', c = o.c, cF = fonce(c, .78);
  const mg = o.mainG || [130, 286], md = o.mainD || [270, 286];
  const brasG = bras(166, 244, mg[0], mg[1], r, sab, mg[3] ?? -.25), brasD = bras(234, 244, md[0], md[1], r, sab, md[3] ?? .25);
  const oreille = () => path('M130,98 C108,72 108,36 124,20 C152,30 172,54 176,80 Z', r) + tache('M134,84 C120,66 120,46 128,36 C146,46 158,62 162,78 Z', rF);
  const sabot = x => rect(x, 340, 34, 24, 9, sab) + ligne(`M${x + 17},350 v12`, 3.5, '#8F3C58');
  return (o.fond || '') + baton('M246,300 q24,-2 24,-18 q0,-13 -12,-11 q-10,2 -6,12', 6, r, 5)
    + (mg[2] ? '' : brasG) + (md[2] ? '' : brasD)
    + rect(168, 296, 28, 54, 8, c) + rect(204, 296, 28, 54, 8, c) + sabot(165) + sabot(201)
    + path('M156,232 Q200,216 244,232 L254,304 Q200,320 146,304 Z', r) + path('M172,254 L228,254 L250,304 Q200,318 150,304 Z', c)
    + ligne('M176,254 L170,226 M224,254 L230,226', 11, T) + ligne('M176,254 L170,226 M224,254 L230,226', 5.5, c) + circ(178, 260, 5, '#FFD23F', 3) + circ(222, 260, 5, '#FFD23F', 3)
    + rect(188, 272, 24, 18, 5, cF, 4)
    + deux(oreille) + ell(200, 146, 92, 80, r)
    + yeux(200, 136, 44, 11, o.yeux) + joues(200, 166, 66, 13, 8, '#F2819C')
    + ell(200, 172, 31, 21, rF, 6) + ovale(190, 172, 4.5, 7.5, '#A8456A') + ovale(210, 172, 4.5, 7.5, '#A8456A') + ligne('M182,160 q18,-8 36,0', 3, '#FBD0DA')
    + bouche(200, 200, o.bouche || 'sourire', .9)
    + (mg[2] ? brasG : '') + (md[2] ? brasD : '') + (o.objet || ''); }
ami('trois-petits-cochons', () => { const sab = '#C4627E', paille = '#F7C63B', pailleF = '#D9A02A', bois = '#B5793E', boisF = '#8A5A2E', brique = '#D9643A';
  const pose = (d, x, k) => place(d, n(x - 200 * k), n(372 - 364 * k), k);
  const GERBE = 'M78,214 Q104,200 132,212 L118,262 L136,334 Q106,344 76,334 L94,262 Z';
  const buche = (y, a, x0 = 132, l = 136) => tourne(rect(x0, y - 9, l, 18, 9, bois, 5) + ligne(`M${x0 + 24},${y - 2} h30 M${x0 + 70},${y + 3} h26`, 3, boisF) + ell(x0 + l - 7, y, 6, 8, '#E8C08A', 3.5) + rond(x0 + l - 7, y, 2, boisF), a, 200, y);
  const un = cochon({ c: '#3F8FE0', yeux: 'joie', bouche: 'grand', mainG: [112, 268, true, -.3], mainD: [262, 290, false, .25],
    objet: forme(GERBE, paille, ligne('M92,214 L100,260 L88,334 M106,208 V336 M120,212 L112,260 L124,334', 3.5, pailleF))
      + ligne('M84,208 l-6,-14 M96,204 l-2,-16 M108,202 l2,-16 M120,206 l6,-14', 5, T) + ligne('M84,208 l-6,-14 M96,204 l-2,-16 M108,202 l2,-16 M120,206 l6,-14', 2, paille)
      + baton('M94,262 H118', 6, '#E0483E', 4) + circ(112, 268, 11, sab, 6) });
  const deuxieme = cochon({ c: '#4FB06A', bouche: 'grand', mainG: [150, 292, true, -.5], mainD: [250, 292, true, .5],
    objet: buche(268, -5) + buche(284, 3, 128, 144) + buche(300, -2, 136, 130) + baton('M200,258 V310', 5, '#F7E9C8', 4)
      + circ(150, 294, 11, sab, 6) + circ(250, 294, 11, sab, 6) });
  const trois = cochon({ c: '#E0483E', yeux: 'clin', mainG: [156, 288, true, -.4], mainD: [284, 216, false, .5],
    objet: rect(120, 266, 62, 34, 5, brique, 6) + ligne('M126,274 h50', 3, '#F0926A') + rond(138, 286, 4, '#A8442A') + rond(151, 286, 4, '#A8442A') + rond(164, 286, 4, '#A8442A')
      + circ(158, 296, 11, sab, 6)
      + tourne(rect(278, 186, 12, 32, 5, boisF, 5) + path('M284,190 l-24,-48 q24,-14 48,0 Z', '#C9CCD6', 6) + ligne('M272,150 l10,24', 3, '#fff'), 22, 284, 216) + circ(284, 216, 11, sab, 6) });
  return pose(un, 86, .64) + pose(trois, 314, .64) + pose(deuxieme, 200, .74); });

// ───────────────────────── JACK ET LE HARICOT MAGIQUE ─────────────────────────
ami('jack', () => { const p = PEAUX[1], vert = '#4CB050', vertF = '#2F8A3C', vertC = '#8ED36A', rouge = '#D9483B', jean = '#5C7FB8', cuir = '#8A5A2E', lin = '#F7F2E8';
  const TIGE = 'M280,398 C304,340 258,290 282,230 C302,176 262,120 284,60 C290,38 284,18 274,2';
  const gf = (x, y, l, a) => place(path(`M0,0 C${n(l * .2)},${n(-l * .5)} ${n(l * .8)},${n(-l * .44)} ${l},0 C${n(l * .8)},${n(l * .44)} ${n(l * .2)},${n(l * .5)} 0,0 Z`, vertC, 6)
    + ligne(`M${n(l * .08)},0 H${n(l * .86)} M${n(l * .3)},0 l${n(l * .12)},${n(-l * .2)} M${n(l * .3)},0 l${n(l * .12)},${n(l * .2)} M${n(l * .55)},0 l${n(l * .1)},${n(-l * .16)} M${n(l * .55)},0 l${n(l * .1)},${n(l * .16)}`, 3.5, vert), x, y, 1, a);
  const haricot = (x, y, a, c) => tourne(ell(x, y, 9.5, 14, c, 4) + ligne(`M${x - 4},${y - 6} q-3,6 0,12`, 2.5, '#fff', { opacity: .8 }), a, x, y);
  const soulier = 'M163,341 h29 q8,0 8,9 v5 q0,9 -9,9 h-30 q-14,0 -14,-11 q0,-12 16,-12 Z';
  const jack = perso({ peau: 1, cheveux: 'meche', couleur: 'blond', manche: lin, jambes: jean, chaussures: cuir,
    tenue: TENUES.haut(lin, { motif: path('M160,226 Q176,218 188,224 L186,306 Q166,306 152,302 Z', rouge, 6) + path('M240,226 Q224,218 212,224 L214,306 Q234,306 248,302 Z', rouge, 6)
      + rect(160, 270, 18, 16, 3, '#F2B53C', 3.5) + ligne('M164,274 h3 M171,282 h3', 2.5) + path('M184,218 L200,240 L216,218', p, 6) + rond(200, 262, 3.5, cuir) + rond(200, 282, 3.5, cuir) }),
    bas: tuyau('M186,298 L182,340', 19, jean) + tuyau('M216,300 Q256,290 288,312', 19, jean) + rect(170, 312, 17, 15, 3, '#F2B53C', 3.5),
    pieds: place(path(soulier, cuir), 4, 0) + tourne(ell(296, 320, 23, 14, cuir, 8) + ligne('M284,314 q10,-6 20,0', 3, '#B5793E'), 32, 296, 320),
    mainG: [106, 256, false, -.3], mainD: [317, 199, true, .3],
    visage: { bouche: 'grand' },
    surVisage: [[152, 172], [160, 180], [240, 180], [248, 172]].map(([x, y]) => rond(x, y, 2.2, '#C97B4A')).join(''),
    objet: haricot(90, 238, -28, '#F27CA8') + haricot(111, 230, 12, '#8E5BD0') + haricot(102, 251, 74, '#3FA7E0')
      + eclat(72, 210, 8, '#fff', 3) + eclat(132, 206, 6, '#fff', 3) });
  return path('M226,398 Q280,366 334,398 Z', '#9A6B3E', 6) + ligne('M246,390 q8,-6 16,0 M300,390 q8,-6 16,0', 3.5, '#7A5230')
    + gf(274, 66, 74, 228) + gf(290, 112, 78, -26) + gf(294, 214, 72, 16) + gf(272, 332, 76, 164) + gf(286, 322, 70, -14)
    + baton(TIGE, 26, vert, 6) + ligne('M286,380 C304,336 262,290 288,228 C306,176 268,120 288,64', 5, vertC, { opacity: .7 })
    + baton('M272,6 q-16,-2 -16,12 q0,10 10,8', 5, vert, 4)
    + baton('M296,160 q26,-4 24,12 q-2,12 -12,8', 4, vertC, 4)
    + place(jack, -30, -18); });

// ───────────────────────── LE GÉANT ─────────────────────────
ami('geant', () => { const p = PEAUX[1], poil = '#A8562A', poilF = '#7E3E1C', bleu = '#3F6FB5', bleuF = '#2F5590', creme = '#F7EBD0', brun = '#7A5236', botte = '#4A3428';
  const PULL = 'M130,214 Q200,194 270,214 L288,318 Q200,338 112,318 Z';
  const gros = (ex, ey, mx, my, courbe = 0) => { const qx = (ex + mx) / 2 + courbe * (my - ey) * .5, qy = (ey + my) / 2 - courbe * (mx - ex) * .5, d = `M${ex},${ey} Q${n(qx)},${n(qy)} ${mx},${my}`;
    return ligne(d, 46, T) + ligne(d, 33, bleu) + ligne(d, 33, creme, { 'stroke-dasharray': '12 14', 'stroke-linecap': 'butt', 'stroke-dashoffset': -10 }) + circ(mx, my, 18, p, 7); };
  const BOTTE = 'M150,338 h46 q8,0 8,12 v12 q0,14 -12,14 h-58 q-22,0 -22,-17 q0,-21 38,-21 Z';
  const uni = (ds, k, w = 10) => ds.map(d => path(d, 'none', w)).join('') + ds.map(d => tache(d, k)).join('');
  const maison = place(rect(-21, -32, 42, 32, 3, '#FDF3DC', 4.5) + rect(10, -60, 9, 16, 2, '#B5793E', 3.5) + path('M-29,-30 L0,-58 L29,-30 Z', '#E0483E', 4.5)
    + path('M-7,0 v-12 q0,-6 6,-6 q6,0 6,6 v12 Z', '#8A5A2E', 3) + rect(8, -24, 9, 9, 2, '#7FD0F5', 2.5) + rect(-17, -24, 9, 9, 2, '#7FD0F5', 2.5), 90, 378);
  const arbre = place(baton('M0,0 V-24', 6, '#8A5A2E', 4) + uni([dEll(0, -44, 17, 16), dEll(-13, -32, 12, 11), dEll(13, -32, 12, 11)], '#4CB050', 9)
    + rond(-8, -40, 3, '#E0483E') + rond(7, -46, 3, '#E0483E') + rond(10, -30, 3, '#E0483E'), 314, 378);
  const nuage = uni([dEll(248, 80, 17, 14), dEll(272, 68, 21, 19), dEll(296, 80, 16, 13), 'M246,74 h52 v20 h-52 Z'], '#FDFBF7', 10) + ligne('M250,90 h44', 3, '#C9D9EC');
  const oiseau_ = place(path('M-12,2 l-16,-8 l4,14 Z', '#3F8FD0', 4) + ell(0, 0, 15, 13, '#5CB8F0', 5) + ovale(2, 5, 8, 6, '#DDF3FB') + path('M13,-4 l11,3 l-11,4 Z', '#FFB52E', 3.5) + rond(6, -5, 2.6, T)
    + ligne('M-2,13 v6 M5,13 v6', 3), 328, 190);
  const tete = circ(125, 158, 13, p) + circ(275, 158, 13, p) + ell(200, 150, 76, 70, p)
    + path('M126,150 C116,214 150,256 200,262 C250,256 284,214 274,150 C266,172 250,182 234,180 Q216,170 200,178 Q184,170 166,180 C150,182 134,172 126,150 Z', poil)
    + ligne('M146,206 q8,12 20,8 M234,214 q12,4 20,-8 M184,238 q16,10 32,0', 4, poilF)
    + yeux(200, 150, 30, 9.5) + joues(200, 170, 48, 11, 7)
    + bouche(200, 192, 'grand', 1) + path('M200,184 Q182,170 162,182 Q172,200 200,192 Q228,200 238,182 Q218,170 200,184 Z', poil, 6)
    + ell(200, 172, 13, 11, '#F2A47C', 5) + rond(196, 168, 3, '#fff', { opacity: .7 })
    + ligne('M158,132 q14,-10 28,-2 M214,130 q14,-8 28,2', 8, poilF)
    + COIFFURES.court(poil).devant;
  return gros(142, 234, 96, 300, -.2) + gros(258, 234, 326, 222, .5)
    + rect(152, 300, 44, 56, 10, brun) + rect(204, 300, 44, 56, 10, brun)
    + path(BOTTE, botte) + miroir(path(BOTTE, botte)) + deux(() => ligne('M150,350 h30', 3.5, '#8A6A58'))
    + forme(PULL, bleu, [236, 264, 292].map(y => ligne(`M90,${y} Q200,${y + 16} 310,${y}`, 14, creme)).join('') + ligne('M100,318 Q200,338 300,318', 14, bleuF))
    + ligne('M150,212 Q200,232 250,212', 13, T) + ligne('M150,212 Q200,232 250,212', 6, bleuF)
    + place(tete, 0, -26)
    + nuage + oiseau_ + maison + arbre; });

// ───────────────────────── L'ANGE ─────────────────────────
ami('ange', () => { const p = PEAUX[4], blanc = '#FDFBF7', ombre = '#D5E1F0', or = '#FFD23F', orF = '#E5A91C', noir = '#33272B';
  const ROBE = 'M160,226 Q200,210 240,226 L280,352 Q200,372 120,352 Z';
  const aile = () => path('M164,244 C152,182 112,120 48,98 C36,124 46,152 64,164 C50,182 62,208 82,214 C76,232 96,250 118,246 C132,256 154,254 164,244 Z', blanc)
    + ligne('M70,126 q38,14 68,58 M86,178 q28,6 50,36 M116,218 q16,4 28,14', 4, '#C3D3E8');
  const ANNEAU = dEll(200, 30, 44, 11);
  return perso({ peau: 4, cheveux: 'rien', manche: blanc, sansJambes: true,
    fond: deux(aile),
    derriere: circ(136, 88, 33, noir) + circ(264, 88, 33, noir) + ligne(arc(136, 88, 17, 200, 320), 4, '#5A4A52') + ligne(arc(264, 88, 17, 220, 340), 4, '#5A4A52'),
    tenue: { robe: true, corps: ell(180, 362, 15, 9, p, 5) + ell(220, 362, 15, 9, p, 5)
      + forme(ROBE, blanc, ligne('M100,344 Q200,366 300,344', 13, or) + ligne('M124,336 Q200,356 276,336', 3, orF)
          + ligne('M176,300 q-6,18 -8,36 M224,300 q6,18 8,36 M200,310 v28', 4, ombre) + tache('M240,226 L290,360 L262,366 L236,262 Z', ombre, { opacity: .7 }))
      + path('M176,220 Q200,242 224,220 L228,232 Q200,256 172,232 Z', or, 5) },
    mainG: [170, 282, true, -.7], mainD: [230, 282, true, .7],
    visage: { yeux: 'joie', bouche: 'grand' },
    chapeau: path('M122,152 C112,84 160,68 200,68 C240,68 288,84 278,152 C272,134 262,122 250,116 L200,112 L150,116 C138,122 128,134 122,152 Z', noir) + ligne('M200,70 L200,112', 4, '#5A4A52')
      + circ(150, 108, 6, or, 3.5) + circ(250, 108, 6, or, 3.5)
      + path(ANNEAU, 'none', 15) + path(ANNEAU, 'none', 7, { stroke: or }) + ligne('M168,26 q14,-6 30,-6', 2.5, '#fff', { opacity: .8 }),
    objet: etoile(200, 264, 35, or, 6) + ligne('M186,254 l8,-12 l6,-2', 4, '#fff', { opacity: .7 })
      + circ(171, 283, 11, p, 6) + circ(229, 283, 11, p, 6)
      + eclat(258, 250, 8, '#fff', 3) + eclat(140, 262, 6, '#fff', 3) }); });

module.exports = L;

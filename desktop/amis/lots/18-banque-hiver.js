// LES ANCIENS AMIS REDESSINÉS, L'HIVER (lot 18) : le renne, le lutin, le prince grenouille, le pingouin, le phoque, le dauphin,
// l'otarie, la pieuvre, le hibou, le requin, la princesse, le chevalier, la grenouille, le magicien.
// (Ils existaient déjà sous la forme d'anciennes petites images de la banque : ce sont les mêmes amis, dans le style maison.)
const A = require('../atelier.js'); const { L, ami } = A.lot();
const { forme, dEll, decoupe, T, n, path, circ, ell, rect, tache, rond, ovale, pave, ligne, g, tourne, miroir, deux, echelle, place, etoile, coeur,
  clair, fonce, yeux, joues, bouche, visage, PEAUX, CHEVEUX, COIFFURES, TENUES, CORPS, TETE, bras, perso,
  CH, OB, lunettes, moustache, barbe, cape, masque, CORPS_BETE, bete, pm, nez, tuyau, oeil, joue, OEUF, oiseau, reflet } = A;

// ───────────────────────── LES PETITES AIDES DU LOT ─────────────────────────
// un trait épais bordé de sombre, à bouts ronds (un manche, une tige, une sangle)
const baton = (d, l, c, bord = 5) => ligne(d, l + 2 * bord, T) + ligne(d, l, c);
// une petite étincelle à quatre branches
const eclat = (x, y, r, c = '#fff', w = 3.5) => path(`M${x},${n(y - r)} Q${x},${y} ${n(x + r)},${y} Q${x},${y} ${x},${n(y + r)} Q${x},${y} ${n(x - r)},${y} Q${x},${y} ${x},${n(y - r)} Z`, c, w);
// un flocon de neige à six branches, avec ses petites fourches
const flocon = (x, y, r, c = '#fff') => { let d = '';
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, cx = Math.cos(a), sy = Math.sin(a), px = x + r * .58 * cx, py = y + r * .58 * sy;
    d += `M${x},${y} L${n(x + r * cx)},${n(y + r * sy)} `;
    for (const s of [-1, 1]) { const b = a + s * .75; d += `M${n(px)},${n(py)} L${n(px + r * .36 * Math.cos(b))},${n(py + r * .36 * Math.sin(b))} `; } }
  return ligne(d, 9, T) + ligne(d, 3.8, c) + rond(x, y, 3.4, c); };
// une goutte d'eau (la pointe en haut), tournée de a degrés
const goutte = (x, y, r, a = 0, c = '#7FD0F5') => tourne(path(`M${x},${n(y - r * 1.6)} q${n(r * 1.2)},${n(r * 1.4)} 0,${n(r * 2.4)} q${n(-r * 1.2)},${n(-r)} 0,${n(-r * 2.4)} Z`, c, 4) + rond(x - r * .3, y + r * .2, r * .28, '#fff', { opacity: .8 }), a, x, y);
// un grelot doré (x, y : son milieu), suspendu à sa petite attache
const grelot = (x, y, r = 9) => ligne(`M${x},${n(y - r - 5)} v5`, 4) + circ(x, y, r, '#FFD23F', 4.5) + ligne(`M${n(x - r * .62)},${n(y + r * .2)} H${n(x + r * .62)}`, 2.6)
  + rond(x, y + r * .48, r * .2, T) + rond(x - r * .36, y - r * .38, r * .24, '#fff', { opacity: .85 });

// Le petit personnage de kit.js (perso), mais sa tête peut pencher : « penche » est l'angle, autour du cou.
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
  return (o.fond || '') + pen((co.derriere || '') + (o.derriereTete || '')) + (o.derriere || '')
    + (mg[2] ? '' : brasG) + (md[2] ? '' : brasD) + (o.objetDerriere || '')
    + jambes + tenue.corps + (o.surCorps || '')
    + pen(tete + (o.sousVisage || '') + (o.sansVisage ? '' : visage(TETE.x, TETE.y + 8, o.visage || {})) + (o.surVisage || '') + (o.chapeauSeul ? '' : (co.devant || '')) + (o.chapeau || ''))
    + (mg[2] ? brasG : '') + (md[2] ? brasD : '') + (o.objet || '');
}

// ───────────────────────── LE RENNE ─────────────────────────
// De profil (il s'élance vers la gauche, une patte avant levée), la tête tournée vers nous, ses grands bois ramifiés,
// son harnais rouge à grelots ; le museau clair et la truffe sombre (pas rouge !).
ami('renne', () => { const c = '#A0693F', f = '#74472A', cl = '#EAD2AE', cr = '#F8EEDC', bo = '#E9CFA0', bof = '#C49A62', sab = '#4A3328', rouge = '#E0393E', or = '#FFD23F';
  const tx = 132, ty = 150;                                                                          // le milieu de la tête
  const sabot = (x, y, a = 0) => tourne(path(`M${x - 14},${y - 2} h28 l4,14 q-18,7 -36,0 Z`, sab, 5) + ligne(`M${x},${y + 1} v10`, 3, '#8A6A58'), a, x, y);
  const jambe = (d, k, x, y, a = 0) => tuyau(d, 22, k) + sabot(x, y, a);
  // les bois : un merrain qui monte en s'écartant, et ses andouillers tournés vers le haut et vers l'extérieur
  const bois = () => { const d = 'M114,100 C106,76 86,60 66,48 C50,40 40,28 36,8 M94,68 C96,52 102,40 112,30 M66,48 C68,32 74,20 84,10 M50,38 C36,36 24,28 16,14 M80,58 C64,60 50,66 38,76';
    return ligne(d, 27, T) + ligne(d, 15, bo) + ligne('M104,84 C94,70 80,60 66,50 M58,44 C48,36 44,26 42,14', 3.5, bof); };
  const oreille = () => path('M80,146 C56,126 26,128 14,146 C28,164 58,168 82,160 Z', c) + tache('M70,147 C54,137 36,138 28,147 C38,157 56,159 72,155 Z', '#F9B7CE');
  const CORPS_R = 'M156,236 C154,198 198,184 254,190 C310,196 350,216 348,254 C346,290 312,304 262,302 L214,300 C178,298 158,272 156,236 Z';
  const corps = forme(CORPS_R, c, tache('M150,262 C190,290 300,300 352,262 V320 H150 Z', cl) + tache('M200,180 C250,194 300,196 352,218 V180 H200 Z', f)
      + tache('M352,222 C330,226 318,244 322,266 C340,262 352,250 356,236 Z', cr)
      + ligne('M262,212 q30,0 52,10', 4, fonce(c, .82)) + ligne('M296,226 C318,236 326,258 318,282', 4.5, fonce(c, .82)) + ligne('M276,246 q8,6 18,6 M272,262 q8,6 16,6', 3.5, fonce(c, .86)))
    + path('M340,216 C352,198 372,198 374,214 C376,228 360,236 346,234 Z', cr) + ligne('M352,216 q8,-4 14,0', 3, '#D9C9A8');
  // le harnais : une sangle autour du ventre (à boucle dorée), le trait qui la relie au collier à grelots du cou
  const harnais = baton('M240,194 C246,232 248,270 244,302', 13, rouge, 4) + rect(234, 238, 22, 20, 4, or, 4) + rect(240, 244, 10, 8, 2, rouge, 2.5)
    + baton('M196,238 C212,242 228,246 244,248', 9, rouge, 4)
    + [[244, 214], [248, 278]].map(([x, y]) => rond(x, y, 3, or)).join('');
  const collier = baton('M122,222 C140,250 176,262 208,252', 15, rouge, 4) + [[134, 244], [158, 258], [184, 262]].map(([x, y]) => grelot(x, y + 9, 9.5)).join('')
    + [[146, 250], [172, 259], [198, 257]].map(([x, y]) => rond(x, y - 3, 2.6, or)).join('');
  // le cou, et la crinière claire qui pend sous le menton
  const cou = path('M112,186 C120,226 156,256 204,262 L240,206 C222,186 190,172 160,172 Z', c);
  const criniere = path('M100,194 C104,214 108,228 112,238 Q122,248 130,236 Q140,248 150,236 Q162,246 170,232 Q182,238 186,222 C182,206 172,196 160,190 Z', cr) + ligne('M124,214 q4,8 2,16 M148,212 q6,6 6,16', 3.5, '#D9C9A8');
  const tete = deux(bois, tx) + deux(oreille, tx)
    + forme(dEll(tx, ty, 70, 64), c, ovale(tx, ty + 46, 46, 32, cl) + tache(`M${tx - 13},94 Q${tx},90 ${tx + 13},94 L${tx + 9},${ty - 8} Q${tx},${ty - 2} ${tx - 9},${ty - 8} Z`, f))
    + yeux(tx, ty - 2, 30, 11) + joues(tx, ty + 22, 49, 13, 8)
    + ell(tx, ty + 30, 16, 11.5, '#3A2A26', 5) + rond(tx - 5, ty + 26, 4.2, '#fff', { opacity: .75 }) + ligne(`M${tx},${ty + 42} v6`, 4) + bouche(tx, ty + 49, 'grand', .86)
    + path(`M${tx - 22},94 C${tx - 26},78 ${tx - 8},72 ${tx},86 C${tx + 8},72 ${tx + 26},78 ${tx + 22},94 Q${tx},88 ${tx - 22},94 Z`, f, 6);
  return flocon(318, 150, 14) + flocon(44, 266, 11)
    // les pattes du fond (plus sombres)
    + jambe('M326,286 L342,348', f, 342, 356, 14) + jambe('M216,290 L200,348', f, 200, 356, -10)
    + corps + harnais
    // les pattes vers nous : l'arrière bien plantée, l'avant levée et pliée au genou
    + jambe('M300,288 L312,348', c, 312, 356, 8)
    + cou + tuyau('M206,270 L136,276 L118,312', 22, c) + sabot(116, 318, 24)
    + criniere + collier
    + tourne(tete, -6, 150, 200); });

// ───────────────────────── LE LUTIN ─────────────────────────
// Le lutin de l'atelier du Père Noël : bonnet vert pointu à grelot, oreilles pointues, tunique verte à col rouge dentelé,
// ceinture à boucle, collant rayé, chaussons recourbés ; il brandit son petit marteau et montre le cheval de bois qu'il vient de finir.
ami('lutin', () => { const p = PEAUX[2], vert = '#2FA55A', vf = '#1F7F43', vc = '#7DD69A', rouge = '#E0393E', rf = '#B52A30', or = '#FFD23F', bois = '#E0A660', boisF = '#B5793E', blanc = '#FDFBF7';
  const BONNET = 'M276,110 C282,64 266,24 230,4 C200,-12 160,-12 128,2 C104,14 88,30 76,50 L94,60 C108,44 124,34 142,30 C130,52 124,80 124,110 Z';
  const oreille = () => path('M130,150 C112,144 94,128 84,104 C106,104 124,116 138,134 Z', p) + ligne('M126,138 C114,132 104,122 98,112', 3.5, '#C9855A');
  const TUNIQUE = 'M158,226 Q200,210 242,226 L254,306 Q200,320 146,306 Z';
  const COL = 'M150,226 Q200,204 250,226 L252,240 L238,254 L228,240 L216,258 L206,242 L200,258 L194,242 L184,258 L172,240 L162,254 L148,240 Z';
  const chausson = () => path('M168,338 h28 q8,0 8,10 v6 q0,10 -10,10 h-40 C140,364 126,356 122,340 C120,330 126,324 132,330 C138,336 146,338 156,336 Z', vert) + ligne('M150,350 h34', 3.5, vf) + circ(122, 326, 7, or, 4);
  // le cheval de bois à roulettes
  const cheval = place(rect(-44, 24, 88, 12, 4, boisF, 5)
    + [-28, 28].map(x => circ(x, 40, 11, rouge, 5) + rond(x, 40, 3.5, or)).join('')
    + [-30, -16, 14, 28].map(x => rect(x - 5, -4, 10, 30, 4, bois, 4.5)).join('')
    + path('M-36,-16 C-50,-18 -58,-8 -56,8 C-46,4 -40,-4 -36,-8 Z', rouge, 4.5)
    + forme('M-38,-14 C-38,-30 -22,-34 -4,-34 L20,-34 C32,-34 38,-26 38,-14 C38,0 26,4 14,4 L-24,4 C-34,4 -38,-4 -38,-14 Z', bois, ligne('M-26,-22 q24,-6 50,0', 3, boisF))
    + forme('M14,-28 C12,-48 18,-62 30,-72 L36,-84 L42,-72 C54,-68 62,-56 66,-44 C68,-36 62,-30 54,-32 L42,-36 C38,-28 34,-22 30,-18 Z', bois, ovale(60, -40, 9, 7, '#C98B4A'))
    + path('M28,-74 C18,-66 12,-52 12,-36 L2,-36 C2,-54 10,-70 24,-80 Z', rouge, 4.5) + ligne('M20,-62 l-8,-2 M16,-50 l-9,-1', 3, rf)
    + rond(44, -54, 3.6, T) + rond(45, -55.5, 1.2, '#fff') + rond(60, -42, 2.2, T) + path('M-10,-34 h20 v14 h-20 Z', rouge, 4) + ligne('M-10,-27 h20', 2.5, or), 0, 0);
  const chevalRetourne = g(cheval, 'translate(104 252) scale(-.92 .92)');
  const marteau = tourne(baton('M0,0 V-66', 8, bois, 4) + rect(-22, -92, 44, 28, 7, boisF, 5) + ligne('M-12,-92 v28 M12,-92 v28', 3, fonce(boisF, .78)) + ligne('M-16,-86 h10', 3, '#fff', { opacity: .45 }), 22, 0, 0);
  return persoP({ peau: 2, cheveux: 'cotes', couleur: 'chatain', manche: vert, jambes: rouge, penche: -5, sansOreilles: true,
    oreilles: deux(oreille),
    tenue: { corps: forme(TUNIQUE, vert, ligne('M150,300 Q200,314 250,300', 12, blanc) + ligne('M172,240 q4,30 -2,56 M228,240 q-4,30 2,56', 4, vf))
      + pave(149, 272, 102, 13, 0, '#33272B') + ligne('M148,272 h104 M148,285 h104', 4) + rect(188, 268, 24, 21, 4, or, 4.5) + pave(195, 274, 10, 9, 2, '#33272B')
      + forme(COL, rouge, ligne('M150,236 Q200,222 250,236', 3.5, rf)) + [[162, 252], [184, 256], [216, 256], [238, 252]].map(([x, y]) => rond(x, y - 4, 3, or)).join('') },
    bas: [-1, 1].map(s => forme(`M${200 + (s < 0 ? -32 : 8)},300 h24 v46 h-24 Z`, blanc, [312, 328, 344].map(y => pave(200 + (s < 0 ? -34 : 6), y - 6, 28, 8, 0, rouge)).join(''))).join(''),
    pieds: chausson() + miroir(chausson()),
    mainG: [120, 262, true, -.2], mainD: [284, 200, false, .45], visage: { bouche: 'grand' },
    surVisage: [[160, 178], [168, 186], [176, 178], [224, 178], [232, 186], [240, 178]].map(([x, y]) => rond(x, y, 2.4, '#B5683E')).join(''),
    chapeau: forme(BONNET, vert, ligne('M150,64 C180,46 230,46 262,72 M140,90 C170,74 226,74 268,92', 4, vf) + ligne('M222,20 C244,32 258,50 264,72', 6, vc))
      + rect(112, 96, 176, 30, 14, rouge) + ligne('M126,104 h148', 3.5, rf) + [140, 170, 200, 230, 260].map(x => rond(x, 116, 3.4, or)).join('')
      + grelot(84, 70, 12),
    objet: chevalRetourne + circ(120, 262, 11, p, 6) + place(marteau, 290, 204) + circ(286, 200, 11, p, 6) + eclat(332, 196, 8, '#fff', 3) + eclat(330, 64, 6, '#fff', 3) }); });

// ───────────────────────── LE PRINCE GRENOUILLE ─────────────────────────
// Une grosse grenouille assise de face sur son nénuphar, une petite couronne entre ses deux yeux en bosse, un col d'hermine
// et une petite cape rouge de prince ; elle salue d'une main.
// une petite couronne dorée posée sur le haut de la tête (cx : son milieu ; y : sa base)
const couronne = (cx, y, l = 34, h = 40, or = '#FFD23F', pierre = '#E0483E') => { const x0 = cx - l, x1 = cx + l;
  return path(`M${x0},${y} L${x0 - 7},${n(y - h * .82)} L${n(cx - l * .46)},${n(y - h * .46)} L${cx},${y - h} L${n(cx + l * .46)},${n(y - h * .46)} L${x1 + 7},${n(y - h * .82)} L${x1},${y} Q${cx},${y - 9} ${x0},${y} Z`, or, 6)
    + ligne(`M${x0 + 3},${y - 9} Q${cx},${y - 18} ${x1 - 3},${y - 9}`, 3, '#E5A91C')
    + circ(x0 - 7, y - h * .82, 4.5, or, 3.5) + circ(cx, y - h, 5, or, 3.5) + circ(x1 + 7, y - h * .82, 4.5, or, 3.5)
    + circ(cx, y - h * .42, 5.5, pierre, 3.5) + rond(cx - 1.5, y - h * .42 - 1.5, 1.8, '#fff'); };
// le nénuphar : une grande feuille ronde fendue, ses nervures (cx, cy : son milieu)
const nenuphar = (cx, cy, rx, ry, c = '#2E9A6A', cf = '#1F7A52') => { const d = `M${cx},${cy} L${n(cx + rx * .34)},${n(cy + ry * .96)} A${rx},${ry} 0 1 1 ${n(cx + rx * .62)},${n(cy + ry * .8)} Z`;
  return forme(d, c, ligne([-150, -110, -70, -30, 10, 160].map(a => `M${cx},${cy} L${n(cx + rx * Math.cos(a * Math.PI / 180))},${n(cy + ry * Math.sin(a * Math.PI / 180))}`).join(' '), 3.5, cf)
    + ligne(`M${n(cx - rx * .7)},${n(cy - ry * .4)} Q${cx},${n(cy - ry * .9)} ${n(cx + rx * .5)},${n(cy - ry * .6)}`, 5, clair(c, .35), { opacity: .7 })); };
ami('crapaud', () => { const c = '#5DBB4C', f = '#3E9A3A', v = '#D8F0A0', rouge = '#E0393E', rf = '#B52A30', blanc = '#FDFBF7', or = '#FFD23F';
  const CORPS_G = 'M200,196 C266,196 304,240 306,290 C308,334 266,352 200,352 C134,352 92,334 94,290 C96,240 134,196 200,196 Z';
  const TETE_G = 'M200,96 C262,96 320,126 320,176 C320,220 266,240 200,240 C134,240 80,220 80,176 C80,126 138,96 200,96 Z';
  const cuisse = () => forme('M150,272 C112,262 74,276 70,308 C68,334 96,346 128,340 C150,336 164,318 162,298 Z', c, ovale(104, 296, 14, 10, f) + ovale(130, 318, 8, 6, f));
  const pied = () => path('M118,336 L74,330 C64,330 62,342 70,346 L62,352 C56,358 64,366 72,362 L84,358 C86,368 100,368 102,358 L120,352 Z', c, 6) + rond(66, 344, 5, v) + rond(66, 360, 5, v) + rond(93, 364, 5, v);
  const bosse = x => circ(x, 112, 38, c) + rond(x, 112, 24, blanc) + rond(x + 2, 114, 13, T) + rond(x + 7, 109, 5, '#fff') + rond(x - 2, 119, 2.4, '#fff');
  const doigts = (x, y, a) => tourne([-16, -5, 6, 17].map((dx, i) => circ(x + dx, y - [6, 12, 12, 6][i], 7.5, c, 5)).join('') + circ(x, y, 15, c, 6), a, x, y);
  const lys = (x, y) => [-64, -32, 0, 32, 64].map(a => tourne(path(`M${x},${y} C${x - 11},${y - 14} ${x - 8},${y - 30} ${x},${y - 38} C${x + 8},${y - 30} ${x + 11},${y - 14} ${x},${y} Z`, a % 64 ? '#F7A1C4' : '#FBC6DA', 4.5), a, x, y)).join('')
    + ligne(`M${x - 6},${y - 22} q6,-8 12,0`, 0) + circ(x, y - 6, 7, or, 4);
  return nenuphar(200, 352, 178, 36) + lys(344, 344)
    + cuisse() + miroir(cuisse())
    + forme(CORPS_G, c, ovale(200, 300, 70, 54, v) + ligne('M168,282 q32,10 64,0 M172,306 q28,8 56,0', 3.5, '#B9D97A'))
    + pied() + miroir(pied())
    // le bras de gauche posé devant, celui de droite qui salue
    + tuyau('M146,250 C130,280 136,316 154,336', 22, c) + doigts(156, 340, 0)
    + tuyau('M268,262 C312,262 344,234 350,190', 22, c) + doigts(350, 182, 14)
    // le col d'hermine
    + path('M114,226 Q200,268 286,226 C292,236 292,246 284,252 Q200,292 116,252 C108,246 108,236 114,226 Z', blanc) + [[136, 250], [168, 264], [200, 268], [232, 264], [264, 250]].map(([x, y]) => ovale(x, y, 3, 4.5, T) + ligne(`M${x},${y + 3} v5`, 2.2)).join('')
    + bosse(150) + bosse(250)
    + forme(TETE_G, c, [[112, 150, 10], [286, 146, 12], [300, 176, 7], [100, 182, 7]].map(([x, y, r]) => rond(x, y, r, f)).join('') + ligne('M116,124 Q132,110 150,106', 0))
    + rond(150, 112, 24, blanc) + rond(250, 112, 24, blanc) + circ(150, 112, 38, 'none') + circ(250, 112, 38, 'none')
    + rond(152, 114, 13, T) + rond(157, 109, 5, '#fff') + rond(148, 119, 2.4, '#fff') + rond(252, 114, 13, T) + rond(257, 109, 5, '#fff') + rond(248, 119, 2.4, '#fff')
    + rond(188, 166, 3.6, T) + rond(212, 166, 3.6, T)
    + path('M138,190 Q200,240 262,190 Q254,224 200,228 Q146,224 138,190 Z', '#8F2437', 5) + ovale(200, 216, 22, 8, '#F77E93')
    + joues(200, 196, 84, 15, 9)
    + tourne(couronne(200, 94, 30, 40), -8, 200, 94)
    + eclat(98, 60, 8, '#fff', 3) + eclat(304, 50, 6, '#fff', 3); });

// ───────────────────────── LE PINGOUIN ─────────────────────────
// Il glisse à plat ventre sur un bloc de glace, les ailes écartées (l'une levée de joie), les pattes en l'air,
// la tête tournée vers nous ; son écharpe vole derrière lui, des traits de vitesse et de la neige qui gicle.
ami('pingouin', () => { const nr = '#2F2C3C', nc = '#4A4658', b = '#FDFBF7', bl = '#E3E7F0', o = '#F7962B', of = '#D9741A', gl = '#DDF3FB', glF = '#8FD0EE', glT = '#5FB4DE', rouge = '#E0393E', rf = '#B52A30';
  const CORPS_P = 'M84,232 C84,184 132,152 190,160 C240,168 302,190 338,214 C356,226 356,248 338,256 C300,274 232,294 172,294 C116,294 84,276 84,232 Z';
  const palme = (x, y, a) => tourne(path(`M${x},${y} C${x + 10},${y - 14} ${x + 30},${y - 22} ${x + 46},${y - 18} L${x + 40},${y - 6} L${x + 50},${y + 2} L${x + 38},${y + 8} L${x + 44},${y + 18} C${x + 28},${y + 20} ${x + 12},${y + 14} ${x},${y + 8} Z`, o, 6) + ligne(`M${x + 12},${y - 2} L${x + 36},${y - 8} M${x + 12},${y + 6} L${x + 34},${y + 10}`, 3, of), a, x, y);
  // l'écharpe : le pan qui vole derrière la tête, avec ses franges
  const pan = path('M150,196 C164,170 170,146 196,132 C214,122 230,124 244,112 C246,130 236,146 218,152 C200,158 188,172 176,206 Z', rouge, 6)
    + ligne('M166,170 l16,8 M182,146 l14,12 M206,136 l8,14', 5, '#fff') + ligne('M244,112 l12,-6 M242,124 l14,-2 M238,136 l13,3', 4.5);
  return ligne('M312,108 h30 M318,132 h36 M326,156 h22', 6)
    // le bloc de glace
    + path('M22,304 L378,292 L372,340 Q200,352 28,346 Z', glF) + path('M22,304 L46,286 L360,276 L378,292 Z', gl, 6)
    + ligne('M120,310 l14,18 l-6,12 M290,300 l-10,16 l8,14', 3.5, glT) + ligne('M60,296 h50 M300,286 h30', 4, '#fff', { opacity: .9 })
    // l'aile du fond, levée de joie ; les pattes en l'air ; le pan d'écharpe
    + forme('M230,206 C230,156 246,112 278,86 C296,76 308,92 300,114 C290,148 280,180 272,210 Z', nr, tache('M248,196 C248,158 260,124 282,102 C290,96 296,104 292,116 C284,146 274,172 266,200 Z', b))
    + palme(334, 236, -24) + palme(338, 216, -48)
    + pan
    + forme(CORPS_P, nr, tache('M64,222 C130,262 260,260 362,218 V320 H64 Z', b) + tache('M90,262 C150,290 250,290 340,250 V320 H90 Z', bl) + ligne('M196,174 q46,6 92,24', 5, nc)
      + ligne('M160,262 q14,8 28,0 M220,264 q14,8 28,0 M276,252 q12,8 24,0', 3.5, '#C9D0DE'))
    // l'aile de devant, tendue vers l'avant sur la glace
    + path('M170,236 C140,256 104,274 60,282 C78,300 128,300 188,266 Z', nr) + ligne('M150,260 q-30,14 -64,20', 3.5, nc)
    // la tête, tournée vers nous, et le tour de cou de l'écharpe
    + circ(118, 162, 66, nr)
    + path('M118,132 C100,112 66,116 60,142 C54,176 76,208 118,214 C160,208 182,176 176,142 C170,116 136,112 118,132 Z', b)
    + path('M92,212 C112,230 150,236 178,222 L168,200 C150,210 124,212 98,202 Z', rouge, 5) + ligne('M118,214 l4,18 M146,212 l4,18', 4.5, '#fff')
    + yeux(118, 158, 24, 10.5) + joues(118, 182, 42, 12, 8)
    + path('M100,176 h36 l-18,13 Z', o, 5) + path('M105,190 h26 l-13,11 Z', of, 4) + ligne('M76,118 q14,-16 34,-18', 5, nc)
    + [[40, 282, 7], [22, 268, 5], [50, 262, 4.5], [28, 296, 4]].map(([x, y, r]) => circ(x, y, r, '#fff', 3.5)).join('')
    + eclat(206, 96, 8, '#fff', 3); });

// ───────────────────────── LE PHOQUE ─────────────────────────
// Allongé sur son rocher, la tête relevée vers nous, ses grands yeux, son museau à moustaches, les nageoires arrière en éventail.
ami('phoque', () => { const c = '#BAC4D0', f = '#8E9BAB', v = '#E8EDF3', roc = '#A39A92', rocC = '#BDB5AC', rocF = '#7E746C', eau = '#7FD0F5', algue = '#4FA86A';
  const CORPS_PH = 'M104,226 C112,184 166,170 218,192 C256,208 290,224 326,218 C344,215 352,228 346,244 C334,276 292,296 242,298 L144,298 C110,298 96,262 104,226 Z';
  const nageoire = (a, k) => tourne(forme('M330,236 C338,208 354,188 380,180 C376,196 384,210 396,216 C382,228 366,240 346,250 Z', k, ligne('M346,232 L378,192 M350,240 L388,212', 3.5, fonce(k, .8))), a, 336, 240);
  return path('M40,340 C40,306 92,288 168,288 L252,288 C322,288 362,304 364,336 C366,360 330,372 200,372 C72,372 40,362 40,340 Z', roc)
    + tache('M64,316 C80,300 130,294 180,296 C150,304 110,312 64,316 Z', rocC) + ligne('M276,300 q20,8 36,6 M120,334 l16,10 l-4,14 M300,340 l-10,14', 4, rocF)
    + ligne('M58,346 C50,330 62,320 56,304 M70,348 C68,330 80,322 78,306 M84,350 C86,336 96,332 98,318', 11, T) + ligne('M58,346 C50,330 62,320 56,304 M70,348 C68,330 80,322 78,306 M84,350 C86,336 96,332 98,318', 5, algue)
    + path('M20,366 Q44,352 68,366 T116,366 L120,376 Q70,388 18,378 Z', eau, 5) + path('M286,370 Q310,356 334,370 T382,370 L384,380 Q334,390 284,382 Z', eau, 5)
    + nageoire(-18, f) + nageoire(10, c)
    + forme(CORPS_PH, c, tache('M96,262 C150,286 250,290 352,244 V320 H96 Z', v) + [[214, 206, 9, 6], [250, 222, 7, 5], [286, 228, 6, 4], [190, 230, 6, 4], [236, 246, 5, 3.5], [300, 250, 5, 3.5]].map(([x, y, rx, ry]) => ovale(x, y, rx, ry, f)).join(''))
    + path('M160,262 C150,288 132,306 108,316 C124,326 156,322 176,296 Z', c) + ligne('M146,296 l-12,10 M156,300 l-10,12', 3, f)
    + forme(dEll(140, 158, 70, 62), c, ovale(140, 204, 50, 22, v) + [[92, 120, 6, 4], [184, 116, 7, 5], [196, 140, 5, 3.5], [116, 104, 5, 3.5]].map(([x, y, rx, ry]) => ovale(x, y, rx, ry, f)).join(''))
    + yeux(140, 150, 30, 12.5) + joues(140, 174, 50, 12, 8)
    + ell(124, 190, 19, 14, v, 5) + ell(156, 190, 19, 14, v, 5) + [[116, 186], [126, 192], [118, 196], [164, 186], [154, 192], [162, 196]].map(([x, y]) => rond(x, y, 2.3, f)).join('')
    + ell(140, 177, 11, 8, T, 0) + rond(137, 174, 3, '#fff', { opacity: .7 }) + ligne('M130,204 q10,8 20,0', 4.5)
    + ligne('M108,186 L58,176 M108,194 L54,196 M110,202 L60,216 M172,186 L222,176 M172,194 L226,196 M170,202 L220,216', 3); });

// ───────────────────────── LE DAUPHIN ─────────────────────────
// Il saute hors de l'eau en arc de cercle : le corps suit un arc (construit point par point, plus épais au milieu),
// la tête au bout, le long bec qui sourit ; le ventre clair, l'aileron, la queue qui sort de l'eau dans les éclaboussures.
ami('dauphin', () => { const c = '#4C9FE3', f = '#2F7FC8', v = '#E3F3FD', eau = '#7FD0F5', eauF = '#4FB0E0';
  const cx = 196, cy = 272, r = 150, a0 = 174, a1 = 300, rad = a => a * Math.PI / 180;
  const ep = t => 12 + 25 * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2);           // la demi-épaisseur : fine à la queue, pleine vers la tête
  const pt = (a, rr) => [cx + rr * Math.cos(rad(a)), cy + rr * Math.sin(rad(a))];
  const bord = (k, sens) => { const L = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = a0 + (a1 - a0) * t; L.push(pt(a, r + sens * ep(t) * k)); } return L; };
  const ext = bord(1, 1), int = bord(1, -1), h1 = ep(1);
  // le repère de la tête : l'origine au bout de l'arc, x vers l'avant, y vers l'intérieur (le ventre)
  const [ox, oy] = pt(a1, r), ux = -Math.sin(rad(a1)), uy = Math.cos(rad(a1)), vx = -Math.cos(rad(a1)), vy = -Math.sin(rad(a1));
  const P = (x, y) => `${n(ox + x * ux + y * vx)},${n(oy + x * uy + y * vy)}`;
  const angle = Math.atan2(uy, ux) * 180 / Math.PI;
  const D = 'M' + ext.map(([x, y]) => `${n(x)},${n(y)}`).join(' L')
    + ` C${P(34, -h1 - 14)} ${P(68, -h1 - 2)} ${P(72, -6)} C${P(78, 2)} ${P(90, 4)} ${P(106, 6)} C${P(115, 8)} ${P(115, 21)} ${P(104, 22)} C${P(86, 26)} ${P(66, 32)} ${P(48, 34)} C${P(30, h1 + 2)} ${P(12, h1)} ${P(0, h1)}`
    + ' L' + int.slice().reverse().map(([x, y]) => `${n(x)},${n(y)}`).join(' L') + ' Z';
  const ventre = 'M' + bord(.15, -1).map(([x, y]) => `${n(x)},${n(y)}`).join(' L') + ` L${P(0, 4)} C${P(30, 6)} ${P(60, 12)} ${P(110, 14)} L${P(110, 60)} L${P(-10, 60)} L` + int.slice().reverse().map(([x, y]) => `${n(x)},${n(y)}`).join(' L') + ' Z';
  const loc = (d, t, sens) => { const a = a0 + (a1 - a0) * t, [x, y] = pt(a, r + sens * ep(t)); return place(d, n(x), n(y), 1, n(a + 90)); };
  const [qx, qy] = pt(a0, r);
  return path('M18,344 Q44,326 70,344 T122,344 T174,344 T226,344 T278,344 T330,344 L336,350 V364 Q176,384 14,364 V350 Z', eau, 6) + ligne('M60,358 q14,-8 28,0 M168,362 q14,-8 28,0 M262,356 q12,-6 24,0', 4, '#fff')
    // les éclaboussures où la queue sort de l'eau
    + path('M14,346 C6,326 20,312 36,318 C38,298 64,294 74,312 C88,302 106,312 102,330 C114,334 112,350 100,350 L26,350 C14,350 10,346 14,346 Z', '#DDF3FB', 5)
    // l'aileron sur le dos (derrière le corps)
    + loc(path('M30,6 C14,-22 -4,-42 -36,-54 C-32,-30 -32,-10 -30,6 Z', f), .52, 1)
    // la queue : deux lobes au bout fin du corps
    + place(path('M2,-8 C-4,-28 -28,-44 -56,-42 C-46,-24 -32,-10 -8,8 Z', f) + path('M2,8 C-4,28 -28,44 -56,42 C-46,24 -32,10 -8,-8 Z', f) + ligne('M-12,-12 C-22,-22 -34,-30 -46,-34 M-12,12 C-22,22 -34,30 -46,34', 3, '#7FB8EA'), n(qx), n(qy), 1, n(a0 + 90))
    + forme(D, c, tache(ventre, v) + ligne('M' + bord(.45, 1).slice(6, 50).map(([x, y]) => `${n(x)},${n(y)}`).join(' L'), 7, '#fff', { opacity: .35 }))
    // la nageoire de côté
    + loc(path('M-6,0 C-14,18 -30,32 -52,36 C-48,18 -36,4 -22,-6 Z', f), .82, -1)
    + place(oeil(40, -14, 12.5) + joue(42, 12) + path('M56,12 C68,28 92,26 106,14 C94,18 74,20 56,12 Z', '#8F2437', 4) + ligne('M56,12 q-5,-3 -6,-10', 4) + ligne('M24,-34 q12,-7 26,-4', 4, f), n(ox), n(oy), 1, n(angle))
    + [[84, 290, 8, 10], [16, 300, 7, -40], [104, 306, 5, 30], [62, 270, 5.5, -10], [128, 330, 4.5, 40]].map(([x, y, rr, a]) => goutte(x, y, rr, a)).join(''); });

// ───────────────────────── L'OTARIE ─────────────────────────
// Redressée sur ses nageoires avant, la tête levée, elle tient en équilibre un ballon de plage sur le bout du museau.
// (de petites oreilles, des moustaches : c'est ce qui la distingue du phoque, couché sur son rocher)
// un ballon de plage : des quartiers de couleur autour d'un petit rond blanc
const ballonPlage = (x, y, r, couleurs = ['#E0393E', '#FFFFFF', '#3F8FE0', '#FFD23F', '#FFFFFF', '#3FB56A']) => {
  const q = couleurs.map((k, i) => { const a = (i * 60 - 90) * Math.PI / 180, b = ((i + 1) * 60 - 90) * Math.PI / 180;
    return path(`M${x},${y} L${n(x + r * Math.cos(a))},${n(y + r * Math.sin(a))} A${r},${r} 0 0 1 ${n(x + r * Math.cos(b))},${n(y + r * Math.sin(b))} Z`, k, 0); }).join('');
  return tourne(q, -20, x, y) + tourne(ligne([0, 60, 120, 180, 240, 300].map(d => { const a = (d - 90) * Math.PI / 180; return `M${x},${y} L${n(x + r * Math.cos(a))},${n(y + r * Math.sin(a))}`; }).join(' '), 3.5), -20, x, y)
    + circ(x, y, r, 'none') + circ(x, y, r * .2, '#fff', 4) + ligne(`M${n(x - r * .66)},${n(y - r * .3)} Q${n(x - r * .5)},${n(y - r * .66)} ${n(x - r * .12)},${n(y - r * .76)}`, 6, '#fff', { opacity: .7 }); };
ami('otarie', () => { const c = '#9A6640', f = '#6E4428', v = '#D3A577', mz = '#E3C29A';
  const CORPS_O = 'M100,352 C94,306 112,262 144,226 C162,206 170,192 176,170 L250,168 C266,198 274,236 266,274 C260,308 246,336 226,352 Z';
  const nageoireAv = (dx, k) => place(path('M224,300 C234,330 254,346 292,352 C300,356 298,366 286,368 L226,368 C212,366 210,338 216,308 Z', k) + ligne('M254,356 l10,8 M268,352 l10,10', 3.5, fonce(k, .75)), dx, 0);
  const tete = place(path('M-52,0 C-52,-34 -20,-54 12,-52 C40,-50 56,-36 66,-22 C80,-18 98,-14 102,-2 C106,12 92,24 72,24 C52,30 22,48 -10,46 C-36,44 -52,26 -52,0 Z', c, 6)
      + tache('M40,0 C52,-8 80,-12 96,-6 C104,4 96,20 74,22 C58,24 44,14 40,0 Z', mz)
      + path('M-34,-26 C-46,-30 -52,-22 -46,-14 C-40,-12 -36,-16 -34,-20 Z', c, 4.5)
      + oeil(12, -20, 9) + oeil(42, -27, 7.2) + joue(12, 4) + ligne('M0,-36 q8,-7 18,-5', 3.5, f)
      + ell(98, -6, 8, 6, T, 0) + rond(96, -8, 2.2, '#fff', { opacity: .7 }) + ligne('M60,18 C72,26 88,24 98,14', 4)
      + [[68, 4], [78, 8], [70, 12], [84, 2]].map(([x, y]) => rond(x, y, 1.8, f)).join('') + ligne('M70,16 L76,44 M78,16 L94,42 M86,14 L108,36', 2.2), 202, 150, 1.36, -30);
  return nageoireAv(-26, f)
    + path('M112,336 C92,344 68,348 46,342 C48,356 64,366 90,368 L120,366 Z', f) + ligne('M68,352 l18,4 M62,344 l20,8', 3, '#4A2E1A')
    + forme(CORPS_O, c, tache('M186,176 C224,204 238,252 228,306 C222,332 212,350 200,360 L300,362 L300,150 Z', v) + ligne('M222,222 q16,6 30,0 M226,258 q16,6 30,0 M222,294 q14,6 26,0', 3.5, '#B98A5E')
      + ligne('M128,266 q-4,30 8,58', 4, f))
    + path('M128,340 C104,350 80,356 58,352 C62,364 80,370 104,370 L132,368 Z', c) + ligne('M78,360 l20,2 M72,352 l22,6', 3, f)
    + nageoireAv(0, c)
    + tete
    + ballonPlage(318, 38, 34) + ligne('M294,76 q-6,6 -12,4 M342,76 q6,6 12,4', 4)
    + eclat(98, 170, 8, '#fff', 3) + eclat(368, 112, 6, '#fff', 3); });

// ───────────────────────── LA PIEUVRE ─────────────────────────
// Une grosse tête ronde, HUIT bras bien séparés (trois de chaque côté, et deux devant qui serrent un cœur contre elle),
// des ventouses claires sur les bras, des taches sur la tête.
// un point d'une courbe de Bézier [p0, p1, p2, p3] (t entre 0 et 1), et sa direction
const bez = ([a, b, c, d], t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
// un bras effilé qui suit une suite de courbes de Bézier : large de w0 au départ, de w1 au bout (arrondi) ;
// « cote » : le côté des ventouses (1 ou -1), « nv » : leur nombre
function tentacule(segs, w0, w1, c, cv, cote = 1, nv = 6) {
  const pts = []; segs.forEach((sg, k) => { for (let i = k ? 1 : 0; i <= 24; i++) pts.push(bez(sg, i / 24)); });
  const N = pts.length - 1, G = [], D = [], nor = [];
  pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / N) / 2;
    nor.push([-dy / l, dx / l, w]); G.push([q[0] - dy / l * w, q[1] + dx / l * w]); D.push([q[0] + dy / l * w, q[1] - dx / l * w]); });
  const f = ([x, y]) => `${n(x)},${n(y)}`;
  const d = 'M' + G.map(f).join(' L') + ` A${n(w1 / 2)},${n(w1 / 2)} 0 0 1 ` + f(D[N]) + ' L' + D.slice().reverse().map(f).join(' L') + ' Z';
  let v = ''; for (let j = 1; j <= nv; j++) { const i = Math.round(N * (.3 + .62 * j / nv)), [nx, ny, w] = nor[i], q = pts[i], r = Math.max(2.6, w * .42);
    v += circ(q[0] + cote * nx * w * .42, q[1] + cote * ny * w * .42, r, cv, 2.6); }
  return path(d, c) + v;
}
ami('pieuvre', () => { const c = '#A46BDB', f = '#7E4CC0', cl = '#C9A2EE', cv = '#F3E3FF';
  const TETE_P = 'M200,34 C270,34 316,88 316,150 C316,208 266,240 200,240 C134,240 84,208 84,150 C84,88 130,34 200,34 Z';
  const bra = (segs, w0, w1, cote, nv) => tentacule(segs, w0, w1, c, cv, cote, nv);
  // les six bras des côtés, le bout recourbé en crochet
  const cotes = bra([[[128, 196], [90, 198], [52, 210], [38, 186]], [[38, 186], [30, 170], [44, 152], [62, 158]]], 40, 16, -1, 4)
    + bra([[[140, 220], [98, 240], [66, 268], [60, 302]], [[60, 302], [58, 322], [76, 336], [92, 326]]], 40, 16, 1, 4)
    + bra([[[166, 232], [150, 276], [128, 312], [124, 340]], [[124, 340], [124, 360], [144, 370], [158, 358]]], 38, 16, 1, 4)
    + bra([[[272, 196], [310, 198], [348, 210], [362, 186]], [[362, 186], [370, 170], [356, 152], [338, 158]]], 40, 16, 1, 4)
    + bra([[[260, 220], [302, 240], [334, 268], [340, 302]], [[340, 302], [342, 322], [324, 336], [308, 326]]], 40, 16, -1, 4)
    + bra([[[234, 232], [250, 276], [272, 312], [276, 340]], [[276, 340], [276, 360], [256, 370], [242, 358]]], 38, 16, -1, 4);
  // les deux bras de devant tiennent le cœur par les côtés
  const devant = bra([[[160, 226], [132, 250], [120, 286], [140, 302]], [[140, 302], [154, 312], [172, 300], [168, 284]]], 34, 15, 1, 4)
    + bra([[[240, 226], [268, 250], [280, 286], [260, 302]], [[260, 302], [246, 312], [228, 300], [232, 284]]], 34, 15, -1, 4);
  return cotes
    + coeur(200, 268, 38, '#F0483E', 6) + ligne('M196,250 q-12,-6 -22,4', 5, '#fff', { opacity: .6 })
    + devant
    + forme(TETE_P, c, [[140, 82, 14], [176, 60, 9], [252, 70, 12], [282, 108, 8], [118, 122, 8], [230, 48, 6]].map(([x, y, r]) => rond(x, y, r, cl)).join('')
      + ligne('M120,96 C134,70 160,54 186,50', 9, '#fff', { opacity: .35 }))
    + yeux(200, 158, 38, 13) + joues(200, 184, 64, 15, 9) + bouche(200, 188, 'grand', 1.1)
    + eclat(72, 70, 9, '#fff', 3) + eclat(334, 70, 7, '#fff', 3); });

// ───────────────────────── LE HIBOU ─────────────────────────
// Brun, ses deux aigrettes de plumes sur la tête (c'est ce qui le distingue de la chouette), de très grands yeux ronds jaunes,
// perché sur sa branche ; il salue d'une aile, un croissant de lune et une étoile tout près.
ami('hibou', () => { const c = '#8E5B36', f = '#6A4026', disque = '#E8C596', v = '#F4E3C3', chev = '#B9875A', j = '#FFC928', o = '#F2A93C', bois = '#7A4E2E';
  const CORPS_H = 'M200,96 C268,96 306,150 306,226 C306,296 262,338 200,338 C138,338 94,296 94,226 C94,150 132,96 200,96 Z';
  const aigrette = () => forme('M130,140 C122,116 110,96 90,74 C104,76 116,82 124,90 C120,76 114,62 104,48 C130,58 154,82 170,110 Z', c, ligne('M128,124 C122,108 112,94 100,82 M136,112 C130,94 122,78 112,64', 4, f));
  const plumes = (x0, y0, nb, l) => { let d = ''; for (let i = 0; i < nb; i++) d += `M${x0},${y0 + i * 16} q${l / 2},10 ${l},0 `; return d; };
  const aile = forme('M110,206 C80,224 72,280 98,320 C118,312 132,270 130,222 Z', f, ligne(plumes(84, 236, 5, 40), 4, '#A77A52'));
  const leve = forme('M296,214 C326,196 352,164 360,128 C340,132 322,146 312,160 C318,140 316,124 308,112 C290,134 282,168 286,206 Z', f, ligne('M300,200 q16,-30 46,-58 M294,184 q6,-30 12,-56', 4, '#A77A52'));
  const serres = x => [-12, 0, 12].map(d => path(`M${x + d - 5},326 q0,18 5,24 q5,-6 5,-24 Z`, o, 4)).join('');
  return path('M74,62 a40,40 0 1 0 38,58 a30,30 0 1 1 -38,-58 Z', '#FFE07A', 6) + etoile(332, 66, 15, '#FFE07A', 5) + eclat(306, 36, 6, '#fff', 3)
    + baton('M46,348 C120,340 260,340 356,350', 18, bois, 5) + ligne('M60,344 q30,-3 60,-2 M250,342 q30,0 60,4', 3, '#A9713C')
    + path('M322,348 C334,330 354,322 372,330 C360,344 344,350 322,348 Z', '#5DBB63', 5) + path('M84,344 C72,326 52,320 36,330 C48,344 66,348 84,344 Z', '#5DBB63', 5)
    + deux(aigrette)
    + forme(CORPS_H, c, ovale(200, 280, 74, 62, v) + ligne('M150,254 l10,8 l10,-8 M184,254 l10,8 l10,-8 M218,254 l10,8 l10,-8 M166,280 l10,8 l10,-8 M200,280 l10,8 l10,-8 M234,282 l8,6 l8,-6 M150,306 l10,8 l10,-8 M184,306 l10,8 l10,-8 M218,306 l10,8 l10,-8', 4, chev)
      + path('M200,148 C176,118 116,122 108,170 C102,212 136,236 168,232 C184,230 194,222 200,214 C206,222 216,230 232,232 C264,236 298,212 292,170 C284,122 224,118 200,148 Z', disque)
      + ligne('M126,126 q30,-14 60,-4 M214,122 q30,-10 60,4', 4, f))
    + aile + leve
    + serres(176) + serres(224)
    + circ(160, 178, 37, j, 7) + circ(240, 178, 37, j, 7) + rond(163, 180, 20, T) + rond(243, 180, 20, T)
    + rond(171, 171, 7.5, '#fff') + rond(251, 171, 7.5, '#fff') + rond(157, 188, 3.4, '#fff') + rond(237, 188, 3.4, '#fff')
    + ligne('M130,132 q30,-12 56,0 M214,132 q26,-12 56,0', 4.5, '#C99A64')
    + joues(200, 226, 70, 13, 8)
    + path('M186,206 h28 l-14,24 Z', o, 5) + ligne('M192,214 h16', 2.5, '#C97A1A'); });

// ───────────────────────── LE REQUIN ─────────────────────────
// De profil, bleu-gris au ventre blanc, l'aileron sur le dos ; un grand sourire plein de petites dents mais l'œil rieur
// et les joues roses : il est tout gentil. Un petit poisson jaune nage avec lui.
ami('requin', () => { const c = '#7D9BB8', f = '#5C7C9C', b = '#FDFBF7', bl = '#DDE6EF', jaune = '#FFD23F', or = '#F59A2B';
  const CORPS_R = 'M30,210 C34,170 88,142 168,144 C240,146 298,166 334,188 L338,212 C302,240 246,266 172,268 C100,270 46,258 32,234 Z';
  const poisson = place(path('M24,0 L42,-14 C38,-4 38,4 42,14 Z', or, 5) + forme('M-30,0 C-22,-18 6,-20 26,0 C6,20 -22,18 -30,0 Z', jaune, ligne('M-6,-16 v32 M8,-14 v28', 6, '#5CA8E8'), 5)
    + path('M-2,-16 l10,-10 l6,12 Z', or, 4) + rond(-17, -3, 4, T) + rond(-15.5, -4.5, 1.4, '#fff') + ligne('M-27,5 q4,4 9,2', 3) + ovale(-12, 6, 4, 2.6, '#F48FA0', { opacity: .85 }), 112, 92, 1.3, -8);
  return path('M326,196 C346,166 362,140 384,116 C390,150 380,182 362,206 C374,226 384,250 386,272 C362,256 342,236 326,214 Z', c)
    + path('M138,154 C160,128 180,100 212,80 C210,108 214,132 226,154 Z', c) + ligne('M168,140 q16,-24 36,-46', 4, f)
    + forme(CORPS_R, c, tache('M18,222 C80,252 210,262 350,204 V300 H18 Z', b) + tache('M60,250 C120,268 220,268 330,224 V300 H60 Z', bl)
      + ligne('M150,166 q60,-4 120,18', 6, '#A9C0D6') + ligne('M140,186 q-8,20 -2,40 M156,186 q-8,20 -2,40 M172,188 q-8,20 -2,38', 4.5, f))
    + path('M156,246 C164,274 180,294 208,306 C210,282 202,262 192,248 Z', c) + ligne('M168,256 q8,18 24,32', 3.5, f)
    + path('M42,224 C66,242 102,246 132,232 C118,264 70,266 42,224 Z', '#8F2437', 5) + ovale(88, 250, 20, 7, '#F77E93')
    + [54, 65, 76, 87, 98, 109, 120].map((x, i) => { const y = 229 + [0, 3.5, 6, 7, 7, 6, 4][i]; return path(`M${x - 5},${n(y - 1)} h10 l-5,8.5 Z`, '#fff', 2.5); }).join('')
    + [70, 82, 94, 106].map((x, i) => { const y = 255 + [-1, 1, 1, -2][i]; return path(`M${x - 4.5},${y} h9 l-4.5,-7.5 Z`, '#fff', 2.5); }).join('')
    + ligne('M132,232 q8,-4 10,-14', 5)
    + oeil(92, 192, 12.5) + ligne('M78,170 q16,-12 32,-4', 5) + joue(116, 220) + rond(46, 198, 3, T)
    + poisson + circ(176, 60, 7, '#DDF3FB', 4, { 'fill-opacity': .7 }) + circ(194, 38, 5, '#DDF3FB', 3.5, { 'fill-opacity': .7 }) + circ(60, 120, 6, '#DDF3FB', 3.5, { 'fill-opacity': .7 }); });

// ───────────────────────── LA PRINCESSE ─────────────────────────
// Elle danse : elle tourne sur la pointe d'un pied, sa robe corail vole d'un côté, ses longs cheveux de l'autre,
// un bras levé au-dessus de la tête ; un diadème doré, des manches bouffantes, des étoiles d'or sur la jupe.
ami('princesse', () => { const p = PEAUX[4], ch = '#4A2A1C', chF = '#2E1A12', robe = '#FF7A66', robeF = '#E2574A', peche = '#FFC4A8', or = '#FFD23F', orF = '#E5A91C', rose = '#F27CA8';
  const CHEVEUX_P = 'M116,150 C104,66 160,58 200,58 C240,58 296,66 284,150 C290,186 284,214 270,232 C258,222 252,212 250,204 L150,204 C140,226 124,246 100,258 C80,268 58,266 42,254 C62,248 76,236 84,224 C66,228 50,224 38,212 C62,206 82,190 94,172 C104,160 110,154 116,150 Z';
  const JUPE = 'M170,262 C142,282 114,316 98,346 Q114,354 130,347 Q146,362 166,354 Q186,368 206,358 Q228,368 250,350 Q274,352 292,330 Q318,326 342,298 C306,294 270,282 232,262 Z';
  const JUPON = 'M150,300 C128,320 108,340 90,354 Q110,362 128,354 Q148,366 168,356 L170,300 Z';
  const diademe = path('M148,96 Q200,72 252,96 L248,106 Q200,84 152,106 Z', or, 5)
    + path('M182,86 L200,46 L218,86 Q200,80 182,86 Z', or, 5) + path('M156,98 L160,72 L176,90 Z', or, 4.5) + path('M224,90 L240,72 L244,98 Z', or, 4.5)
    + circ(200, 70, 7, rose, 4) + rond(198, 68, 2.2, '#fff') + circ(162, 84, 4, '#7FD0F5', 3) + circ(238, 84, 4, '#7FD0F5', 3);
  const tourbillon = ligne('M76,300 C58,316 62,340 92,356 M60,276 C48,290 48,306 54,318 M350,312 C364,330 352,350 322,360 M364,284 C374,296 374,308 368,318', 5);
  return persoP({ peau: 4, cheveux: 'meche', couleur: ch, manche: 'peau', penche: 8, sansJambes: true,
    derriereTete: path(CHEVEUX_P, ch) + ligne('M120,220 C104,236 84,246 62,250 M108,190 C94,202 76,210 58,212', 4, chF),
    fond: tourbillon,
    tenue: { robe: true, corps: path(JUPON, peche) + ligne('M104,350 q14,4 26,-2', 3.5, '#E89A80')
      + forme(JUPE, robe, ligne('M94,340 Q114,350 130,342 Q146,356 166,348 Q186,362 206,352 Q228,362 250,344 Q274,346 292,324 Q318,320 340,292', 12, or)
        + ligne('M182,280 C168,300 150,322 138,340 M212,280 C222,302 232,324 244,346 M244,272 C266,286 290,298 318,306', 4, robeF)
        + [[150, 314], [194, 302], [234, 316], [282, 300], [176, 336], [218, 338], [306, 296]].map(([x, y]) => etoile(x, y, 7, or, 0)).join(''))
      + forme('M164,226 Q200,212 236,226 L238,272 Q200,284 162,272 Z', robe, ligne('M160,264 Q200,276 240,264', 9, or) + rond(200, 248, 6, rose))
      + path('M176,224 Q188,236 200,228 Q212,236 224,224', 'none', 4.5) },
    surCorps: circ(162, 234, 17, peche, 6) + circ(238, 234, 17, peche, 6) + ligne('M154,228 q8,10 16,0 M230,228 q8,10 16,0', 3, '#E89A80')
      + path('M198,354 C194,364 194,372 200,380 C206,372 206,364 202,354 Z', p, 5) + path('M190,368 C186,380 192,392 200,392 C208,392 214,380 210,368 Z', robe, 5),
    mainG: [102, 82, false, .55], mainD: [314, 208, false, .3],
    visage: { yeux: 'cils', bouche: 'grand' },
    chapeau: diademe,
    objet: eclat(56, 150, 9, '#fff', 3) + eclat(336, 140, 8, '#fff', 3) + eclat(352, 268, 6, '#fff', 3) }); });

// ───────────────────────── LE CHEVALIER ─────────────────────────
// En armure gris-bleu, le casque à plumet rouge, la visière relevée (on voit son visage souriant) ; il lève son épée
// à bout rond (pour saluer, pas pour menacer) et tient devant lui un bouclier bleu à la tour dorée (pas de croix).
ami('chevalier', () => { const p = PEAUX[3], acier = '#B4C1D6', acierF = '#8394B0', acierC = '#E3EAF4', rouge = '#E0393E', rf = '#B52A30', or = '#FFD23F', orF = '#E5A91C', bleu = '#3F7FD9', cuir = '#8A5A2E';
  const CASQUE = 'M116,164 C106,82 152,50 200,50 C248,50 294,82 284,164 L286,214 Q244,232 200,232 Q156,232 114,214 Z M140,130 Q200,114 260,130 L262,196 Q200,224 138,196 Z';
  const visiere = path('M126,128 Q200,98 274,128 L270,100 Q200,74 130,100 Z', acier, 6) + ligne('M150,108 Q200,92 250,108 M156,118 Q200,104 244,118', 3.5, acierF) + circ(128, 128, 7, acierC, 4) + circ(272, 128, 7, acierC, 4);
  const plumet = path('M196,54 C176,22 140,6 104,14 C88,18 80,30 82,44 C96,34 112,34 124,40 C112,48 108,62 112,74 C128,58 150,52 170,58 C180,58 190,58 196,54 Z', rouge)
    + ligne('M180,40 C160,26 130,22 108,26 M170,52 C150,44 130,46 118,56', 4, rf) + rect(188, 40, 24, 18, 5, or, 5);
  const epaule = () => forme('M150,222 C124,218 104,236 108,262 C120,268 140,262 158,250 Z', acier, ligne('M114,248 q16,4 34,-6', 3.5, acierF) + ligne('M118,232 q10,-8 24,-8', 4, acierC));
  const TOUR = 'M-18,26 V-14 h-6 v-14 h10 v8 h8 v-8 h12 v8 h8 v-8 h10 v14 h-6 V26 Z';
  const bouclier = place(forme('M-50,-58 H50 V-6 C50,34 24,58 0,70 C-24,58 -50,34 -50,-6 Z', bleu,
      ligne('M-40,-48 Q-40,10 0,58', 8, '#6FA2EC', { opacity: .55 }))
    + path('M-50,-58 H50 V-6 C50,34 24,58 0,70 C-24,58 -50,34 -50,-6 Z', 'none', 8) + path('M-42,-50 H42 V-8 C42,28 20,48 0,60 C-20,48 -42,28 -42,-8 Z', 'none', 4, { stroke: or })
    + place(path(TOUR, or, 4.5) + path('M-7,26 v-12 a7,7 0 0 1 14,0 v12 Z', '#33272B', 3) + rect(-4, -6, 8, 10, 3, '#33272B', 0), 0, 4, 1.15), 120, 286, 1, -6);
  const epee = baton('M296,214 V68', 14, '#DDE4EE', 4) + ligne('M292,200 V80', 3.5, '#fff') + circ(296, 64, 7, '#DDE4EE', 0)
    + path('M289,70 A7,7 0 0 1 303,70', 'none', 0) + rect(268, 214, 56, 12, 6, or, 5) + rect(289, 226, 14, 22, 4, cuir, 4.5) + circ(296, 254, 8, or, 4.5);
  return persoP({ peau: 3, cheveux: 'rien', manche: acier, gants: acierF, jambes: acier, chaussures: acierF, sansOreilles: true, penche: -4,
    tenue: { corps: path('M146,284 L254,284 L262,318 Q200,330 138,318 Z', acier) + ligne('M150,300 h100', 3.5, acierF) + ligne('M200,284 v40', 3.5, acierF)
      + forme('M158,226 Q200,210 242,226 L248,292 Q200,304 152,292 Z', acier, ligne('M200,222 V296', 4, acierF) + ligne('M172,236 q-8,24 -4,48', 7, acierC) + circ(200, 252, 11, or, 4))
      + pave(150, 280, 100, 12, 0, cuir) + ligne('M150,280 h100 M150,292 h100', 4) + rect(190, 277, 20, 18, 4, or, 4) },
    surCorps: epaule() + miroir(epaule()),
    bas: [-1, 1].map(s => rect(200 + (s < 0 ? -33 : 7), 318, 26, 32, 7, acier) + circ(200 + (s < 0 ? -20 : 20), 322, 9, acierC, 4.5)).join(''),
    pieds: deux(() => path('M163,342 h32 q6,0 6,8 v6 q0,8 -8,8 h-34 C146,364 136,358 134,352 C140,348 150,344 163,342 Z', acierF) + ligne('M150,350 h40', 3, acier)),
    mainG: [150, 288, true, -.4], mainD: [296, 236, true, .25],
    visage: { bouche: 'grand', db: 20 },
    chapeau: plumet + path(CASQUE, acier, 8, { 'fill-rule': 'evenodd' }) + ligne('M148,74 Q170,60 196,58', 7, acierC) + ligne('M200,52 V112', 4, acierF)
      + [[124, 180], [276, 180], [130, 206], [270, 206]].map(([x, y]) => rond(x, y, 3.4, acierF)).join('') + visiere,
    objet: bouclier + epee + circ(296, 238, 12, acierF, 6) }); });

// ───────────────────────── LA GRENOUILLE ─────────────────────────
// En plein saut au-dessus de son nénuphar : les bras en l'air, les longues pattes arrière tendues vers le bas,
// un grand sourire ; des gouttes qui sautent avec elle. (Pas de couronne : c'est le prince grenouille qui en a une.)
ami('grenouille', () => { const c = '#7ED957', f = '#58B23A', v = '#F2F7A8';
  const TETE_G = 'M200,66 C258,66 302,92 302,132 C302,170 258,194 200,194 C142,194 98,170 98,132 C98,92 142,66 200,66 Z';
  const CORPS_J = 'M200,160 C242,160 266,190 264,228 C262,264 234,284 200,284 C166,284 136,264 134,228 C132,190 158,160 200,160 Z';
  const doigts = (x, y, a) => tourne([-15, -5, 5, 15].map((dx, i) => circ(x + dx, y - [8, 14, 14, 8][i], 7, c, 4.5)).join('') + circ(x, y, 14, c, 6), a, x, y);
  const pied = (x, y, a) => tourne(path(`M${x - 8},${y - 6} L${x - 26},${y + 24} Q${x - 30},${y + 34} ${x - 18},${y + 30} L${x - 8},${y + 22} L${x - 6},${y + 38} Q${x},${y + 46} ${x + 6},${y + 38} L${x + 8},${y + 22} L${x + 18},${y + 30} Q${x + 30},${y + 34} ${x + 26},${y + 24} L${x + 8},${y - 6} Z`, c, 6)
    + rond(x - 21, y + 28, 4.5, v) + rond(x, y + 40, 4.5, v) + rond(x + 21, y + 28, 4.5, v), a, x, y);
  const oeilB = x => rond(x, 80, 21, '#fff') + circ(x, 80, 32, 'none') + rond(x + 2, 82, 11.5, T) + rond(x + 6.5, 77.5, 4.5, '#fff') + rond(x - 2, 87, 2.2, '#fff');
  const saut = tuyau('M172,266 C158,286 146,298 132,310', 24, c) + pied(130, 310, 26) + tuyau('M228,266 C242,286 254,298 268,310', 24, c) + pied(270, 310, -26)
    + forme(CORPS_J, c, ovale(200, 238, 44, 40, v) + ligne('M178,224 q22,8 44,0 M182,246 q18,6 36,0', 3.5, '#D8E37A') + rond(150, 204, 7, f) + rond(252, 208, 6, f))
    // les bras levés de joie, bien écartés
    + tuyau('M150,196 C114,190 84,160 72,124', 22, c) + doigts(70, 114, -24)
    + tuyau('M250,196 C286,190 316,160 328,124', 22, c) + doigts(330, 114, 24)
    + circ(156, 80, 32, c) + circ(244, 80, 32, c)
    + forme(TETE_G, c, [[122, 128, 8], [280, 124, 9], [290, 152, 5.5]].map(([x, y, r]) => rond(x, y, r, f)).join(''))
    + oeilB(156) + oeilB(244)
    + rond(189, 118, 3.2, T) + rond(211, 118, 3.2, T)
    + path('M148,142 Q200,186 252,142 Q244,174 200,178 Q156,174 148,142 Z', '#8F2437', 5) + ovale(200, 167, 18, 6.5, '#F77E93')
    + joues(200, 148, 74, 13, 8);
  return nenuphar(200, 378, 136, 20)
    + [[84, 356, 7, -40], [316, 356, 7, 40], [114, 340, 5.5, -20], [286, 340, 5.5, 20]].map(([x, y, r, a]) => goutte(x, y, r, a)).join('')
    + ligne('M182,318 v14 M200,322 v18 M218,318 v14', 4.5)
    + place(saut, 0, -26)
    + eclat(110, 14, 8, '#fff', 3) + eclat(296, 10, 7, '#fff', 3); });

// ───────────────────────── LE MAGICIEN ─────────────────────────
// Un vieil enchanteur : un grand chapeau pointu bleu nuit semé d'étoiles et de lune, une longue barbe blanche, une robe bleue
// aux larges manches ; il lève sa baguette, d'où s'échappent des étincelles et des étoiles.
// une manche évasée : de l'épaule (x0, y0), large de w0, au poignet (x1, y1), large de w1 ; on voit l'intérieur de l'ouverture
const manchePagode = (x0, y0, x1, y1, w0, w1, c, dedans, bord) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
  const P = (x, y, w, s) => `${n(x + s * nx * w / 2)},${n(y + s * ny * w / 2)}`;
  const a = Math.atan2(dy, dx) * 180 / Math.PI;
  const Q = (t, w, s) => P(x0 + dx * t, y0 + dy * t, w, s);
  // les deux bords s'arrondissent (le dessous pend un peu, comme une étoffe lourde), avec un pli au milieu
  return path(`M${P(x0, y0, w0, 1)} Q${Q(.58, (w0 + w1) / 2 + 30, 1)} ${P(x1, y1, w1, 1)} L${P(x1, y1, w1, -1)} Q${Q(.5, (w0 + w1) / 2 + 6, -1)} ${P(x0, y0, w0, -1)} Z`, c)
    + ligne(`M${Q(.22, 4, 1)} Q${Q(.62, w1 * .22, 1)} ${Q(.94, w1 * .42, 1)}`, 4, dedans)
    + place(ell(0, 0, 9, w1 / 2, dedans, 6) + (bord ? ligne(`M-4,${n(-w1 / 2 + 2)} Q4,0 -4,${n(w1 / 2 - 2)}`, 6, bord) : ''), n(x1), n(y1), 1, n(a)); };
ami('magicien', () => { const p = PEAUX[0], nuit = '#2B3A86', nuitC = '#4456A8', robe = '#3F6FD8', robeF = '#2D55B5', blanc = '#F7F8FC', gris = '#D5DAE6', or = '#FFD23F', bois = '#6B4A3A';
  const CHAPEAU = 'M126,110 C146,66 168,22 214,-6 C236,-20 262,-18 268,-4 C252,-6 240,0 236,14 C246,46 262,80 276,110 Z';
  const BARBE = 'M126,164 C120,224 140,268 162,296 C170,310 184,318 196,330 C198,318 204,312 212,318 C214,306 226,300 238,296 C262,266 282,224 274,164 C264,184 248,194 232,192 Q216,182 200,188 Q184,182 168,192 C152,194 136,184 126,164 Z';
  const ROBE = 'M160,224 Q200,210 240,224 L274,330 Q200,348 126,330 Z';
  const chausson = () => path('M178,336 h18 q6,0 6,8 v8 q0,10 -10,10 h-32 C150,362 140,356 136,346 C132,338 138,332 144,338 C150,342 158,344 166,342 Z', '#7E57C2') + circ(137, 334, 5, or, 3.5);
  const etincelles = etoile(338, 80, 14, or, 5) + etoile(362, 132, 8, or, 4) + etoile(314, 40, 7, '#fff', 3.5) + eclat(372, 92, 8, '#fff', 3) + eclat(348, 168, 6, '#fff', 3)
    + ligne('M310,120 C318,104 326,94 338,82', 4, '#fff', { 'stroke-dasharray': '2 10' }) + [[352, 58, 4], [366, 112, 3.5], [330, 150, 3], [374, 150, 3]].map(([x, y, r]) => rond(x, y, r, '#fff')).join('');
  return persoP({ peau: 0, cheveux: 'cotes', couleur: 'blanc', sansJambes: true, ...{ mainG: [186, 262], mainD: [214, 262] },
    derriere: place(chausson(), -9, 3) + miroir(place(chausson(), -9, 3)) + manchePagode(166, 238, 112, 262, 26, 54, robe, robeF, or),
    tenue: { robe: true, corps: forme(ROBE, robe, ligne('M120,324 Q200,344 280,324', 14, or) + ligne('M176,236 q-8,50 -20,100 M224,236 q8,50 20,100', 4, robeF)
        + [[160, 300], [236, 284], [196, 318], [178, 262]].map(([x, y]) => etoile(x, y, 6.5, or, 0)).join(''))
      + pave(156, 268, 88, 12, 0, or) + ligne('M156,268 h88 M156,280 h88', 4) },
    visage: { yeux: 'joie', bouche: 'grand', db: 22 },
    surVisage: path(BARBE, blanc) + ligne('M158,232 q12,22 26,34 M244,232 q-12,22 -26,34 M200,250 v40', 4, gris)
      + path('M200,182 Q182,168 158,178 Q164,196 184,194 Q194,192 200,186 Q206,192 216,194 Q236,196 242,178 Q218,168 200,182 Z', blanc, 6)
      + path('M184,192 Q200,220 216,192 Q208,202 200,202 Q192,202 184,192 Z', '#8F2437', 4)
      + path('M146,140 q16,-14 36,-6 q-14,2 -18,10 Z', blanc, 5) + path('M254,140 q-16,-14 -36,-6 q14,2 18,10 Z', blanc, 5),
    chapeau: forme(CHAPEAU, nuit, ligne('M150,80 C170,46 190,22 214,6', 7, nuitC) + etoile(178, 76, 10, or, 3.5) + etoile(214, 28, 7, or, 3) + etoile(194, 50, 5.5, or, 3)
        + path('M232,46 a14,14 0 1 0 10,24 a11,11 0 1 1 -10,-24 Z', '#E3EAF4', 3))
      + circ(270, -4, 9, or, 5) + ell(200, 110, 122, 22, nuit) + ligne('M96,110 Q200,128 304,110', 4, nuitC) + path('M130,102 Q200,90 270,102 L272,116 Q200,104 128,116 Z', or, 5),
    objet: manchePagode(236, 238, 286, 188, 26, 56, robe, robeF, or) + circ(298, 176, 12, p, 6)
      + baton('M290,190 L336,96', 8, bois, 4) + circ(338, 90, 6, '#fff', 4) + circ(298, 176, 12, p, 0) + ligne('M290,170 q8,-4 14,2', 0)
      + etincelles + circ(104, 266, 12, p, 6) + circ(94, 256, 5.5, p, 4.5) + eclat(80, 230, 7, '#fff', 3) + eclat(110, 214, 5, '#fff', 3) }); });

module.exports = L;

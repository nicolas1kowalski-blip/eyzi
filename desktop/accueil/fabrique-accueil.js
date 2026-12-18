// Fabrique les images de la page d'accueil « La mosaïque du jour », rangées dans ../MesPremiersJeux/Images/accueil (fonds transparents) :
//   tuile-livre.png       564 × 750   le livre violet fermé de « L'histoire », SANS héros, dessiné à l'échelle 3 : le livre (164 × 226 unités)
//                                     commence à (12, 12) unités. La page pose le héros par-dessus, dans le rond crème (centre (86, 84) du livre, rayon 50).
//   tuile-cadeau.png      640 × 640   le cadeau du calendrier, et
//   tuile-enveloppe.png   640 × 640   l'enveloppe de « La lettre » : refaits à l'identique des images de la maquette (dessins et filtre recopiés plus bas).
//   jeu-<Clé>.png         384 × 384   un autocollant par jeu du jour : l'image de la banque (Images/<image>.png), rognée au plus juste et agrandie
//                                     (Lanczos) pour tenir dans 300 × 300, centrée un peu au-dessus du milieu (la place de l'ombre). Affiché en 160 × 160 unités.
//   chanson-<image>.png   384 × 384   la même chose pour les images des chansons, sauf la lune, dessinée ici (LUNE) ; la vache et le mouton,
//                                     déjà des autocollants dans la banque, perdent d'abord leur propre liseré (sansLisere).
//   humeur-<clé>.png      … × 372     Eyzi seul (sans le décor, ni la ligne de sol, ni son ombre au sol ; les accessoires qu'il porte ou tient restent),
//                                     rendu depuis les scènes de ../humeurs à l'instant de leur vignette. Largeur selon la pose (520 au plus), les pieds
//                                     toujours à la même hauteur. Affiché contenu dans 160 × 124 unités (3 pixels par unité).
// Toutes, sauf le cadeau et l'enveloppe (qui ont leur propre filtre), deviennent des « autocollants » : un liseré blanc qui suit la silhouette
// (une vraie dilatation ronde, calculée ici au pixel : régulière, sans trou, sans frange) et une ombre douce dessous (#2A1C4E à 28 %, décalée de
// 5 unités vers le bas, flou gaussien d'écart type 2 unités). L'ombre est entière : une bande de 2 pixels reste transparente tout autour.
// (Le « drop-shadow(0 5px 4px) » de la maquette est lu ici comme un rayon de flou de 4, c'est-à-dire un écart type de 2, comme pour box-shadow ;
//  Chromium, lui, en fait un écart type de 4, et l'ombre du livre ne tiendrait alors pas dans ses 750 pixels.)
// Où est le dessin, pour la page : livre : rond crème de centre (294, 288) px et de rayon 150 px, héros dans le carré (120, 108)–(468, 456) px
// (soit (40, 36) unités, 116 × 116) ; jeu et chanson : dans le carré (42, 36)–(342, 336) px, centré en (192, 186) ; humeur : le dessin va de
// y = 11 à y = 331 px (les pieds), avec 26 px de chaque côté (si la largeur devait dépasser 520, il rapetisse, pieds toujours à 331).
//
//   node fabrique-accueil.js                         tout refaire, alléger avec pngquant, puis contrôler (tailles, transparence, bords)
//   node fabrique-accueil.js livre jeux …            seulement ces familles : livre, cadeau, enveloppe, jeux, chansons, humeurs
//   node fabrique-accueil.js --controle              seulement le contrôle des images livrées
//   node fabrique-accueil.js --planches <dossier>    des planches de contrôle : les images livrées sur la couleur de leur tuile
// Il faut Node avec Playwright (Chromium) et pngquant. Les PNG sont lus et écrits ici même (zlib), sans autre module.
// Le script lit la banque d'images (../MesPremiersJeux/Images) et les scènes des humeurs (../humeurs, sans les modifier) ; il n'écrit que dans Images/accueil.
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const ICI = __dirname, BANQUE = path.join(ICI, '..', 'MesPremiersJeux', 'Images'), SORTIE = path.join(BANQUE, 'accueil'), SCENES = path.join(ICI, '..', 'humeurs');
const ENCRE = '#2A1C4E';

// ───────── Ce qu'on fabrique ─────────
// Les jeux du jour : la clé du jeu et son image dans la banque (le code de la page a les mêmes en repli).
const JEUX = { BalloonsGame: 'ballon', SameGame: 'chat', FishingGame: 'poisson', MagicGame: 'baguette-magique', PuzzleGame: 'puzzle', WaterJetGame: 'pistolet-a-eau',
  ColorsGame: 'palette', BirdSongGame: 'oiseau-bleu', ChambouleGame: 'ballon-foot', ShadowGame: 'lapin', FireworksGame: 'etoile-filante', CountGame: 'cubes',
  PieFaceGame: 'visage-1', SeekFindGame: 'loupe', MagicWindowGame: 'eponge', ShapesGame: 'jeu-de-formes', PotatoGame: 'pomme-de-terre' };
const CHANSONS = ['lune', 'cloche', 'reveil', 'etoile', 'note-musique', 'vache', 'nuage-musique', 'etoile-bleue', 'ours-peluche', 'pont', 'mouton', 'bateau', 'trompette'];
// Les humeurs joyeuses ou tendres. « garder » : ce que la scène pose hors du personnage mais qu'il tient (le micro, la langue de belle-mère, le grand cœur) ;
// tout le reste du devant (notes, étoiles, confettis, mots) et tout le fond (rayons, ballons, boule à facettes) s'en vont. Ce qu'il porte
// (lunettes, chapeau, médaille, nounours serré contre lui) est dans le personnage et reste. jetaime est une scène écrite à part (jetaime.js).
const HUMEURS = { tropcool: {}, youpi: {}, rigole: {}, bravo: {}, super: {}, danse: {}, chante: { garder: ['S.objets.micro'] }, fete: { garder: ['S.objets.sansgene'] },
  fier: {}, coucou: {}, bisou: {}, calin: {}, jetaime: { fichier: 'jetaime.js', garder: ['grandG'] } };

// Les réglages de l'autocollant, en pixels de l'image (liseré, décalage et écart type de l'ombre) :
const LIVRE_AC = { lisere: 7.5, dy: 15, sigma: 6 };                   // échelle 3 : 2,5 · 5 · 2 unités
const VIGNETTE = { cote: 384, place: 300, centreY: 186, lisere: 7, dy: 12, sigma: 4.8 };   // affichée en 160 unités (2,4 pixels par unité)
const HUMEUR = { hauteur: 372, largeurMax: 520, lisere: 7.5, dy: 15, sigma: 6, echelle: 2, vue: [100, -160, 1000, 900] };   // 3 pixels par unité ; la scène est
// photographiée à 2 pixels par unité sur la zone « vue » (x, y, largeur, hauteur en unités de la scène), puis réduite (Lanczos) à la bonne taille.

// ───────── Les PNG, lus et écrits ici (zlib suffit) ─────────
function lirePNG(buf) {
  if (buf.readUInt32BE(0) !== 0x89504E47) throw new Error('pas un PNG');
  let pos = 8, l, h, prof, type, entrelace, palette = null, trns = null; const idat = [];
  while (pos < buf.length) {
    const n = buf.readUInt32BE(pos), nom = buf.toString('latin1', pos + 4, pos + 8), d = buf.subarray(pos + 8, pos + 8 + n); pos += 12 + n;
    if (nom === 'IHDR') { l = d.readUInt32BE(0); h = d.readUInt32BE(4); prof = d[8]; type = d[9]; entrelace = d[12]; }
    else if (nom === 'PLTE') palette = d; else if (nom === 'tRNS') trns = d; else if (nom === 'IDAT') idat.push(d); else if (nom === 'IEND') break;
  }
  if (entrelace) throw new Error('PNG entrelacé : non pris en charge');
  const canaux = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], bpp = Math.max(1, canaux * prof / 8), ligne = Math.ceil(l * canaux * prof / 8);
  const brut = zlib.inflateSync(Buffer.concat(idat)), px = new Uint8Array(l * h * 4);
  let prec = new Uint8Array(ligne), cour = new Uint8Array(ligne);
  const ech = i => prof === 8 ? cour[i] : prof === 16 ? cour[2 * i] : (cour[(i * prof) >> 3] >> (8 - prof - ((i * prof) & 7))) & ((1 << prof) - 1);
  for (let y = 0; y < h; y++) {
    const f = brut[y * (ligne + 1)], src = brut.subarray(y * (ligne + 1) + 1, (y + 1) * (ligne + 1));
    for (let i = 0; i < ligne; i++) {
      const a = i >= bpp ? cour[i - bpp] : 0, b = prec[i], c = i >= bpp ? prec[i - bpp] : 0; let v = src[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cour[i] = v & 255;
    }
    for (let x = 0; x < l; x++) {
      const o = (y * l + x) * 4;
      if (type === 3) { const k = ech(x); px[o] = palette[3 * k]; px[o + 1] = palette[3 * k + 1]; px[o + 2] = palette[3 * k + 2]; px[o + 3] = trns && k < trns.length ? trns[k] : 255; }
      else if (type === 6) for (let c = 0; c < 4; c++) px[o + c] = ech(4 * x + c);
      else if (type === 2) { for (let c = 0; c < 3; c++) px[o + c] = ech(3 * x + c); px[o + 3] = 255; }
      else if (type === 4) { px[o] = px[o + 1] = px[o + 2] = ech(2 * x); px[o + 3] = ech(2 * x + 1); }
      else { px[o] = px[o + 1] = px[o + 2] = prof < 8 ? Math.round(ech(x) * 255 / ((1 << prof) - 1)) : ech(x); px[o + 3] = 255; }
    }
    [prec, cour] = [cour, prec];
  }
  return { l, h, px };
}
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function ecrirePNG({ l, h, px }) {      // RGBA 8 bits ; chaque ligne prend le filtre qui la rend la plus petite (pngquant repasse ensuite)
  const ligne = l * 4, brut = Buffer.alloc((ligne + 1) * h), essai = Buffer.alloc(ligne);
  for (let y = 0; y < h; y++) {
    let meilleur = Infinity, choix = 0;
    for (let f = 0; f < 5; f++) {
      let somme = 0;
      for (let i = 0; i < ligne; i++) {
        const o = y * ligne + i, x = px[o], a = i >= 4 ? px[o - 4] : 0, b = y ? px[o - ligne] : 0, c = i >= 4 && y ? px[o - ligne - 4] : 0;
        let v = x;
        if (f === 1) v = x - a; else if (f === 2) v = x - b; else if (f === 3) v = x - ((a + b) >> 1);
        else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = x - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
        essai[i] = v & 255; somme += essai[i] < 128 ? essai[i] : 256 - essai[i];
      }
      if (somme < meilleur) { meilleur = somme; choix = f; essai.copy(brut, y * (ligne + 1) + 1); }
    }
    brut[y * (ligne + 1)] = choix;
  }
  const morceau = (nom, d) => { const t = Buffer.alloc(4), c = Buffer.alloc(4), nd = Buffer.concat([Buffer.from(nom, 'latin1'), d]); t.writeUInt32BE(d.length); c.writeUInt32BE(crc32(nd)); return Buffer.concat([t, nd, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(l, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), morceau('IHDR', ihdr), morceau('IDAT', zlib.deflateSync(brut, { level: 9 })), morceau('IEND', Buffer.alloc(0))]);
}

// ───────── Les images en calcul : des flottants de 0 à 1, couleurs prémultipliées par l'alpha ─────────
const borne = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const image = (l, h) => ({ l, h, d: new Float32Array(l * h * 4) });
function versImage({ l, h, px }) { const im = image(l, h); for (let i = 0; i < l * h; i++) { const a = px[4 * i + 3] / 255; for (let c = 0; c < 3; c++) im.d[4 * i + c] = px[4 * i + c] / 255 * a; im.d[4 * i + 3] = a; } return im; }
function versPixels({ l, h, d }) {
  const px = new Uint8Array(l * h * 4);
  for (let i = 0; i < l * h; i++) { const a = d[4 * i + 3], A = Math.round(borne(a) * 255); if (!A) continue; for (let c = 0; c < 3; c++) px[4 * i + c] = Math.round(borne(d[4 * i + c] / a) * 255); px[4 * i + 3] = A; }
  return { l, h, px };
}
function boite({ l, h, d }, seuil = 0) {       // [x0, y0, x1, y1] (bords de pixels) de ce qui n'est pas transparent
  let x0 = l, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) if (d[(y * l + x) * 4 + 3] > seuil) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : [x0, y0, x1 + 1, y1 + 1];
}
// Le rééchantillonnage de Lanczos (a = 3), en deux passes : la zone [sx0, sy0, sx1, sy1] de la source va exactement sur la zone [dx0, dy0, dx1, dy1]
// (des bords de pixels, au besoin fractionnaires) d'une image l × h. Hors de la source, tout est transparent. Prémultiplié : pas de frange sombre.
const sinc = x => x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
const L3 = x => Math.abs(x) < 3 ? sinc(x) * sinc(x / 3) : 0;
function poidsAxe(nArr, nSrc, s0, s1, d0, d1) {
  const k = (s1 - s0) / (d1 - d0), f = Math.max(1, k), sup = 3 * f, ax = [];
  for (let X = 0; X < nArr; X++) {
    const u = s0 + (X + .5 - d0) * k - .5, i0 = Math.ceil(u - sup), i1 = Math.floor(u + sup), idx = [], w = []; let somme = 0;
    for (let i = i0; i <= i1; i++) { const p = L3((i - u) / f); somme += p; if (p && i >= 0 && i < nSrc) { idx.push(i); w.push(p); } }
    ax.push({ idx, w: w.map(p => p / somme) });
  }
  return ax;
}
function lanczos(src, [sx0, sy0, sx1, sy1], l, h, [dx0, dy0, dx1, dy1]) {
  const ax = poidsAxe(l, src.l, sx0, sx1, dx0, dx1), ay = poidsAxe(h, src.h, sy0, sy1, dy0, dy1), utiles = new Uint8Array(src.h), t = new Float32Array(src.h * l * 4), S = src.d;
  for (const { idx } of ay) for (const i of idx) utiles[i] = 1;
  for (let y = 0; y < src.h; y++) {
    if (!utiles[y]) continue;
    for (let X = 0; X < l; X++) {
      const { idx, w } = ax[X]; let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < idx.length; j++) { const o = (y * src.l + idx[j]) * 4, p = w[j]; r += p * S[o]; g += p * S[o + 1]; b += p * S[o + 2]; a += p * S[o + 3]; }
      const o = (y * l + X) * 4; t[o] = r; t[o + 1] = g; t[o + 2] = b; t[o + 3] = a;
    }
  }
  const im = image(l, h);
  for (let Y = 0; Y < h; Y++) {
    const { idx, w } = ay[Y];
    for (let X = 0; X < l; X++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < idx.length; j++) { const o = (idx[j] * l + X) * 4, p = w[j]; r += p * t[o]; g += p * t[o + 1]; b += p * t[o + 2]; a += p * t[o + 3]; }
      a = borne(a); const o = (Y * l + X) * 4; im.d[o] = borne(r, 0, a); im.d[o + 1] = borne(g, 0, a); im.d[o + 2] = borne(b, 0, a); im.d[o + 3] = a;
    }
  }
  return im;
}
// La distance euclidienne exacte de chaque pixel au pixel « dedans » le plus proche (Felzenszwalb et Huttenlocher : une passe par colonne, une par ligne).
function distances(dedans, l, h) {
  const INF = 1e20, n = Math.max(l, h), f = new Float64Array(n), dd = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), D = new Float64Array(l * h);
  for (let i = 0; i < l * h; i++) D[i] = dedans[i] ? 0 : INF;
  const passe = m => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < m; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    for (let q = 0, j = 0; q < m; q++) { while (z[j + 1] < q) j++; dd[q] = (q - v[j]) * (q - v[j]) + f[v[j]]; }
  };
  for (let x = 0; x < l; x++) { for (let y = 0; y < h; y++) f[y] = D[y * l + x]; passe(h); for (let y = 0; y < h; y++) D[y * l + x] = dd[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < l; x++) f[x] = D[y * l + x]; passe(l); for (let x = 0; x < l; x++) D[y * l + x] = Math.sqrt(dd[x]); }
  return D;
}
function flou(v, l, h, sigma) {          // flou gaussien (noyau vrai, coupé à 3 écarts types), en deux passes
  const r = Math.ceil(3 * sigma), k = new Float64Array(2 * r + 1); let s = 0;
  for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp(-i * i / (2 * sigma * sigma));
  for (let i = 0; i <= 2 * r; i++) k[i] /= s;
  const t = new Float32Array(l * h), o = new Float32Array(l * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { let a = 0; for (let i = Math.max(-r, -x), j = Math.min(r, l - 1 - x); i <= j; i++) a += k[i + r] * v[y * l + x + i]; t[y * l + x] = a; }
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { let a = 0; for (let i = Math.max(-r, -y), j = Math.min(r, h - 1 - y); i <= j; i++) a += k[i + r] * t[(y + i) * l + x]; o[y * l + x] = a; }
  return o;
}
// L'autocollant : sous l'image, un liseré blanc à « lisere » pixels de la silhouette (tout ce qui dépasse 10 % d'opacité), aux bords adoucis ;
// sous le tout, l'ombre de la silhouette (image + liseré) descendue de dy, floutée (écart type sigma), #2A1C4E à 28 %.
function autocollant(im, { lisere, dy, sigma, opacite = .28, seuil = .1 }) {
  const { l, h } = im, n = l * h, A = new Float32Array(n), dedans = new Uint8Array(n), blanc = new Float32Array(n), sil = new Float32Array(n);
  for (let i = 0; i < n; i++) { A[i] = im.d[4 * i + 3]; dedans[i] = A[i] >= seuil ? 1 : 0; }
  const D = distances(dedans, l, h);
  for (let i = 0; i < n; i++) blanc[i] = borne(lisere + .5 - D[i]);
  for (let y = dy; y < h; y++) for (let x = 0; x < l; x++) { const i = (y - dy) * l + x; sil[y * l + x] = A[i] + blanc[i] * (1 - A[i]); }
  const ombre = flou(sil, l, h, sigma), [cr, cg, cb] = [1, 3, 5].map(k => parseInt(ENCRE.slice(k, k + 2), 16) / 255), out = image(l, h);
  for (let i = 0; i < n; i++) {
    const s = ombre[i] * opacite * (1 - blanc[i]), w = blanc[i], a = A[i], o = 4 * i;      // dessous l'ombre, puis le blanc, puis l'image
    out.d[o] = im.d[o] + (w + cr * s) * (1 - a); out.d[o + 1] = im.d[o + 1] + (w + cg * s) * (1 - a); out.d[o + 2] = im.d[o + 2] + (w + cb * s) * (1 - a); out.d[o + 3] = a + (w + s) * (1 - a);
  }
  return out;
}
// Les marges qu'il faut autour d'un dessin pour que son liseré et son ombre tiennent, avec la bande transparente de 2 pixels (et 1 de sûreté).
const marges = ({ lisere, dy, sigma }) => ({ haut: Math.ceil(lisere + Math.max(0, 2.5 * sigma - dy)) + 3, bas: Math.ceil(lisere + dy + 2.5 * sigma) + 3, cote: Math.ceil(lisere + 2.5 * sigma) + 3 });

// ───────── Le navigateur : une page HTML photographiée sur fond transparent ─────────
async function photo(nav, html, l, h, avant) {
  const p = await nav.newPage({ viewport: { width: l, height: h } }), erreurs = [];
  p.on('pageerror', e => erreurs.push(e.message));
  try {
    await p.setContent(html); const extra = avant ? await avant(p) : null;
    const buf = await p.screenshot({ omitBackground: true });
    if (erreurs.length) throw new Error('erreur JavaScript dans la page : ' + erreurs.slice(0, 3).join(' | '));
    return { buf, extra };
  } finally { await p.close(); }
}
const PAGE = (corps, style = '') => `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:transparent;overflow:hidden}svg{display:block}${style}</style></head><body>${corps}</body></html>`;

// ───────── 1. Le livre de « L'histoire » (recopié de la maquette, SVG LIVRE ; sans le héros) ─────────
const etoile = (cx, cy, R, r = R * .46) => Array.from({ length: 10 }, (_, i) => { const a = (-90 + i * 36) * Math.PI / 180, q = i % 2 ? r : R; return (cx + q * Math.cos(a)).toFixed(1) + ',' + (cy + q * Math.sin(a)).toFixed(1); }).join(' ');
const LIVRE = `
  <path d="M110,196 V222 L119,214 L128,222 V196 Z" fill="#F26B8A" stroke="${ENCRE}" stroke-width="4" stroke-linejoin="round"/>
  <rect x="13" y="13" width="146" height="190" rx="13" fill="#FFF3D4" stroke="${ENCRE}" stroke-width="4.5"/>
  <path d="M151,26 V190 M28,195 H146" stroke="#DCC9A0" stroke-width="2.5" stroke-linecap="round" fill="none"/>
  <rect x="3" y="3" width="142" height="188" rx="13" fill="#8C66F5"/>
  <path d="M16,3 H27 V191 H16 A13,13 0 0 1 3,178 V16 A13,13 0 0 1 16,3 Z" fill="#6B43DC"/>
  <path d="M27,5 V189" stroke="${ENCRE}" stroke-width="3" opacity=".5"/>
  <rect x="3" y="3" width="142" height="188" rx="13" fill="none" stroke="${ENCRE}" stroke-width="4.5"/>
  <circle cx="86" cy="84" r="50" fill="#FFF1C2"/>
  <polygon points="${etoile(86, 162, 14)}" fill="#FFC53D" stroke="${ENCRE}" stroke-width="3.2" stroke-linejoin="round"/>`;
async function livre(nav) {        // 188 × 250 unités à l'échelle 3 : le livre (164 × 226) à 12 unités du bord
  const { buf } = await photo(nav, PAGE(`<svg xmlns="http://www.w3.org/2000/svg" width="564" height="750" viewBox="-12 -12 188 250">${LIVRE}</svg>`), 564, 750);
  return autocollant(versImage(lirePNG(buf)), LIVRE_AC);
}

// ───────── 2. Le cadeau et l'enveloppe : dessins des portes de l'accueil (portes.js) et filtre « autocollant » de leur rendu (rendu.js), recopiés ─────────
const N = ENCRE;
const coeurD = (x, y, k) => `M${x},${y + 9 * k} C${x - 22 * k},${y - 6 * k} ${x - 10 * k},${y - 20 * k} ${x},${y - 9 * k} C${x + 10 * k},${y - 20 * k} ${x + 22 * k},${y - 6 * k} ${x},${y + 9 * k} Z`;
const T = (d, f, w = 7) => `<path d="${d}" fill="${f}" stroke="${N}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const O = (cx, cy, r, f, w = 7) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" stroke="${N}" stroke-width="${w}"/>`;
const reflet = (d, w = 6, op = .75) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
const CADEAU = `${T('M-72,-36 L72,-36 L66,62 Q66,68 60,68 L-60,68 Q-66,68 -66,62 Z', '#F0483E', 8)}${T('M-15,-36 L15,-36 L14,68 L-14,68 Z', '#FFE066', 6)}
  ${T('M-80,-62 L80,-62 Q86,-62 86,-56 L86,-40 Q86,-34 80,-34 L-80,-34 Q-86,-34 -86,-40 L-86,-56 Q-86,-62 -80,-62 Z', '#FF6B5E', 8)}${T('M-16,-62 L16,-62 L16,-34 L-16,-34 Z', '#FFE066', 6)}
  ${T('M0,-64 C-14,-104 -62,-104 -56,-76 C-52,-60 -22,-60 0,-64 Z', '#FFE066', 7)}${T('M0,-64 C14,-104 62,-104 56,-76 C52,-60 22,-60 0,-64 Z', '#FFE066', 7)}${O(0, -66, 11, '#FFC83D', 6)}${reflet('M-56,-16 L-56,30', 6, .4)}`;
const ENVELOPPE = `${T('M-84,-54 L84,-54 Q94,-54 94,-44 L94,46 Q94,56 84,56 L-84,56 Q-94,56 -94,46 L-94,-44 Q-94,-54 -84,-54 Z', '#FFF4E2', 8)}<path d="M-90,-48 L0,10 L90,-48" fill="none" stroke="${N}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${coeurD(0, 18, 1.5)}" fill="#F0483E" stroke="${N}" stroke-width="6" stroke-linejoin="round"/>`;
// [dessin, x, y (depuis le point (600, 400) de la scène), angle, taille] ; la scène est vue sur 272 × 272 unités autour de ce point, rendue en 640 × 640.
const OBJETS = { cadeau: [CADEAU, 0, 8, -4, 1.12], enveloppe: [ENVELOPPE, 0, 2, 5, 1.1] };
const FILTRE_OBJET = `<filter id="autocollant" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="8" result="f"/><feComponentTransfer in="f" result="g"><feFuncA type="linear" slope="14" intercept="-1.1"/></feComponentTransfer>
<feFlood flood-color="#fff"/><feComposite in2="g" operator="in" result="blanc"/><feGaussianBlur in="g" stdDeviation="5" result="o1"/><feOffset in="o1" dy="9" result="o2"/><feComponentTransfer in="o2" result="ombre"><feFuncA type="linear" slope=".28"/></feComponentTransfer>
<feFlood flood-color="#2A1C4E"/><feComposite in2="ombre" operator="in" result="ombreC"/><feMerge><feMergeNode in="ombreC"/><feMergeNode in="blanc"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
async function objet(nav, cle) {
  const [dessin, x, y, rot, k] = OBJETS[cle];
  const svg = `<div id="titre" style="display:none"></div><svg id="s" width="640" height="640" viewBox="464 264 272 272"><defs>${FILTRE_OBJET}</defs><g filter="url(#autocollant)"><g id="fond"></g><g id="persoG"></g>`
    + `<g id="devant"><g opacity="1" transform="translate(${600 + x},${400 + y}) rotate(${rot}) scale(${k},${k})">${dessin}</g></g></g></svg>`;
  return (await photo(nav, PAGE(svg), 640, 640)).buf;           // le filtre fait déjà le liseré et l'ombre : la photo est l'image livrée
}

// ───────── 3. Les jeux et les chansons : les images de la banque en autocollants ─────────
function enVignette(src) {
  const [x0, y0, x1, y1] = boite(src);
  const k = VIGNETTE.place / Math.max(x1 - x0, y1 - y0), l = (x1 - x0) * k, h = (y1 - y0) * k, cx = VIGNETTE.cote / 2, cy = VIGNETTE.centreY;
  return autocollant(lanczos(src, [x0, y0, x1, y1], VIGNETTE.cote, VIGNETTE.cote, [cx - l / 2, cy - h / 2, cx + l / 2, cy + h / 2]), VIGNETTE);
}
const autocollantBanque = nom => {
  const src = versImage(lirePNG(fs.readFileSync(path.join(BANQUE, nom + '.png'))));
  return enVignette(DEJA_AUTOCOLLANTS.has(nom) ? sansLisere(src) : src);
};
// Ces images de la banque sont déjà des autocollants (un trait sombre fin, puis un liseré blanc d'environ 5 pixels, autour du dessin) :
// notre liseré par-dessus ferait un double contour. On leur ôte donc le leur : depuis le bord de l'image, on avance dans le transparent, dans
// le trait extérieur (à 4 pixels au plus du transparent) et dans le blanc ou le gris pâle sans couleur, jusqu'au trait sombre du dessin, qui
// arrête tout ; puis on ôte les miettes restées détachées du dessin (moins de 2 % du plus grand morceau). Vérifié à l'œil sur ces deux-là :
// rien n'entre dans le dessin (la laine du mouton, le blanc de la vache).
const DEJA_AUTOCOLLANTS = new Set(['vache', 'mouton']);
function sansLisere(im) {
  const { l, h, d } = im, n = l * h, A = i => d[4 * i + 3], file = new Int32Array(n);
  const voisins = (i, f) => { const x = i % l; if (x > 0) f(i - 1); if (x < l - 1) f(i + 1); if (i >= l) f(i - l); if (i < n - l) f(i + l); };
  const dist = new Int32Array(n).fill(1 << 30); let t = 0, q = 0;
  for (let i = 0; i < n; i++) if (A(i) < .04) { dist[i] = 0; file[t++] = i; }
  while (q < t) { const i = file[q++]; voisins(i, j => { if (dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; file[t++] = j; } }); }
  const passe = i => {
    const a = A(i); if (a < .75 || dist[i] <= 4) return true;
    const r = d[4 * i] / a * 255, g = d[4 * i + 1] / a * 255, b = d[4 * i + 2] / a * 255;
    return Math.max(r, g, b) - Math.min(r, g, b) <= 30 && (r + g + b) / 3 > 120;
  };
  const vu = new Uint8Array(n), pousse = j => { if (!vu[j] && passe(j)) { vu[j] = 1; file[t++] = j; } };
  t = q = 0;
  for (let x = 0; x < l; x++) { pousse(x); pousse(n - l + x); }
  for (let y = 0; y < h; y++) { pousse(y * l); pousse(y * l + l - 1); }
  while (q < t) voisins(file[q++], pousse);
  for (let i = 0; i < n; i++) if (vu[i]) d.fill(0, 4 * i, 4 * i + 4);
  const morceau = new Int32Array(n).fill(-1), tailles = [];
  for (let s = 0; s < n; s++) {
    if (morceau[s] >= 0 || A(s) < .04) continue;
    const c = tailles.length; t = q = 0; file[t++] = s; morceau[s] = c;
    while (q < t) voisins(file[q++], j => { if (morceau[j] < 0 && A(j) >= .04) { morceau[j] = c; file[t++] = j; } });
    tailles.push(t);
  }
  const seuil = Math.max(...tailles) * .02;
  for (let i = 0; i < n; i++) if (morceau[i] >= 0 && tailles[morceau[i]] < seuil) d.fill(0, 4 * i, 4 * i + 4);
  return im;
}

// Les chansons dont l'image de la banque ne tient pas à cette taille sont redessinées ici, en vecteurs (carré de 400 unités, rendu en 800 pixels,
// puis la même vignette que les autres). La lune : celle de la banque n'a que 160 pixels (floue une fois agrandie) et son disque bleu est
// coupé net à droite. Celle-ci dort, un bonnet de nuit sur la tête, avec ses étoiles (pas de « Zzz » : pas de lettres dans les images).
const LUNE = (() => {
  const C = 'M240.3,55.5 A150,150 0 1 0 324.6,283.6 A122,122 0 0 1 240.3,55.5 Z';           // le croissant : le disque (200, 200) r 150 moins (292, 166) r 122
  const st = (cx, cy, R, rot = 0) => `<polygon points="${etoile(0, 0, R, R * .5)}" transform="translate(${cx},${cy}) rotate(${rot})" fill="#FFD54A" stroke="${N}" stroke-width="7" stroke-linejoin="round"/>`
    + `<circle cx="${cx - R * .18}" cy="${cy - R * .2}" r="${R * .13}" fill="#fff" opacity=".85"/>`;
  return `<defs><clipPath id="croissant"><path d="${C}"/></clipPath></defs>
  ${st(252, 172, 34, 8)}${st(300, 104, 18, -12)}${st(300, 240, 14, 20)}
  <path d="${C}" fill="#F2AE2E"/>
  <g clip-path="url(#croissant)">
    <circle cx="216" cy="192" r="146" fill="#FFD85A"/>
    <circle cx="82" cy="246" r="13" fill="#F4C043"/><circle cx="80" cy="243" r="13" fill="none" stroke="#E8A632" stroke-width="4"/>
    <circle cx="124" cy="284" r="8" fill="#F4C043"/><circle cx="123" cy="282" r="8" fill="none" stroke="#E8A632" stroke-width="3.5"/>
    <circle cx="60" cy="196" r="7" fill="#F4C043"/>
    <path d="M150,312 Q180,330 222,334" fill="none" stroke="#E8A632" stroke-width="5" stroke-linecap="round" opacity=".7"/>
  </g>
  ${reflet('M74,150 Q84,112 112,88', 7, .8)}
  <path d="${C}" fill="none" stroke="${N}" stroke-width="8" stroke-linejoin="round"/>
  <path d="M98,150 Q115,166 132,150" fill="none" stroke="${N}" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M101,160 l-6,7 M115,164 l0,9 M129,160 l6,7" stroke="${N}" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="102" cy="192" rx="19" ry="12" fill="#FF8FA6" opacity=".75"/>
  <path d="M126,196 Q139,210 152,196" fill="none" stroke="${N}" stroke-width="6" stroke-linecap="round"/>
  <g transform="translate(118,52) rotate(-24)">
    ${T('M-54,22 Q-50,-30 6,-46 Q52,-56 86,-18 Q66,-34 40,-22 Q20,-10 34,22 Z', '#5B7CFA', 7)}
    <path d="M-30,-12 l5,-5 M2,-28 l5,-4 M18,0 l5,-4 M-12,10 l5,-4" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>
    ${T('M-62,16 Q-12,34 42,16 Q46,26 42,36 Q-12,52 -62,36 Q-66,26 -62,16 Z', '#FFF6E0', 7)}
    ${O(90, -14, 15, '#FFF6E0', 7)}
  </g>`;
})();
const DESSINS_CHANSONS = { lune: LUNE };
async function autocollantDessin(nav, svg) {
  const { buf } = await photo(nav, PAGE(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 400 400">${svg}</svg>`), 800, 800);
  return enVignette(versImage(lirePNG(buf)));
}

// ───────── 4. Les humeurs : la scène d'origine (rig.js + scene.js + scenes*.js, ou sa scène à part), Eyzi seul à l'instant de la vignette ─────────
const lire = f => fs.readFileSync(path.join(SCENES, f), 'utf8');
function instantJetaime() {      // l'instant de la vignette des scènes écrites à part n'est écrit que dans fabrique.js (LIBRES)
  const m = lire('fabrique.js').match(/cle:'jetaime'[^}]*vignette:([\d.]+)/);
  if (!m) throw new Error("l'instant de la vignette de jetaime n'est plus dans humeurs/fabrique.js");
  return +m[1];
}
async function humeur(nav, cle, o, moteur) {
  const E = HUMEUR.echelle, V = HUMEUR.vue, L = V[2] * E, H = V[3] * E;
  const corps = o.fichier ? lire(o.fichier) + '\nwindow.rendu=rendu;' : moteur + `\ndemarrer(${JSON.stringify(cle)}); window.rendu=rendu;`;
  const html = PAGE(`<div id="titre" style="display:none"></div><svg id="s" xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="${V.join(' ')}"><g id="fond"></g><g id="persoG"></g><g id="devant"></g></svg>`
    + `<script>${lire('rig.js')}</script><script>${corps}</script>`);
  const t = o.fichier ? instantJetaime() : null;
  const { buf, extra } = await photo(nav, html, L, H, p => p.evaluate(([cle, t, garder]) => {
    const instant = t ?? SCENES[cle].vignette; window.rendu(instant);
    const gardes = garder.map(e => (0, eval)(e)), manque = garder.filter((e, i) => !gardes[i]);
    // on ne laisse que le personnage (sans son ombre au sol) et ce qu'il tient
    for (const e of [...document.getElementById('s').children]) if (e.id !== 'persoG' && e.id !== 'devant' && e.tagName !== 'defs') e.setAttribute('display', 'none');
    for (const e of [...document.getElementById('devant').children]) if (!gardes.includes(e)) e.setAttribute('display', 'none');
    P.ombre.setAttribute('display', 'none');
    return { instant, manque };
  }, [cle, t, o.garder || []]));
  if (extra.manque.length) throw new Error('introuvable dans la scène : ' + extra.manque.join(', '));
  const src = versImage(lirePNG(buf)), b = boite(src);
  if (!b) throw new Error('rien à l\'image');
  if (b[0] === 0 || b[1] === 0 || b[2] === L || b[3] === H) throw new Error('le personnage touche le bord de la photo : agrandir HUMEUR.vue');
  const m = marges(HUMEUR), [x0, y0, x1, y1] = b; let k = (HUMEUR.hauteur - m.haut - m.bas) / (y1 - y0), l = Math.round((x1 - x0) * k + 2 * m.cote);
  if (l > HUMEUR.largeurMax) { k = (HUMEUR.largeurMax - 2 * m.cote) / (x1 - x0); l = HUMEUR.largeurMax; }
  const lc = (x1 - x0) * k, hc = (y1 - y0) * k, sol = HUMEUR.hauteur - m.bas;      // les pieds (le bas du dessin) toujours à la même hauteur
  return { im: autocollant(lanczos(src, b, l, HUMEUR.hauteur, [(l - lc) / 2, sol - hc, (l + lc) / 2, sol]), HUMEUR), instant: extra.instant };
}

// ───────── Le contrôle : tailles exactes, coins transparents, bande de 2 pixels transparente tout autour ─────────
function attendus() {
  const a = [['tuile-livre.png', 564, 750], ['tuile-cadeau.png', 640, 640], ['tuile-enveloppe.png', 640, 640]];
  for (const c of Object.keys(JEUX)) a.push([`jeu-${c}.png`, 384, 384]);
  for (const c of CHANSONS) a.push([`chanson-${c}.png`, 384, 384]);
  for (const c of Object.keys(HUMEURS)) a.push([`humeur-${c}.png`, null, HUMEUR.hauteur]);
  return a;
}
function controle(nom, l, h) {
  const f = path.join(SORTIE, nom); if (!fs.existsSync(f)) return ['absent'];
  const im = lirePNG(fs.readFileSync(f)), pb = [], A = (x, y) => im.px[(y * im.l + x) * 4 + 3];
  if (h && im.h !== h) pb.push(`hauteur ${im.h} au lieu de ${h}`);
  if (l ? im.l !== l : im.l > HUMEUR.largeurMax) pb.push(`largeur ${im.l}` + (l ? ` au lieu de ${l}` : ` > ${HUMEUR.largeurMax}`));
  if (A(0, 0) || A(im.l - 1, 0) || A(0, im.h - 1) || A(im.l - 1, im.h - 1)) pb.push('un coin n\'est pas transparent');
  let bord = 0;
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.l; x++) if ((x < 2 || y < 2 || x >= im.l - 2 || y >= im.h - 2) && A(x, y)) bord++;
  if (bord) pb.push(`${bord} pixel(s) non transparents dans la bande de 2 pixels du bord`);
  let plein = 0; for (let i = 3; i < im.px.length; i += 4) if (im.px[i]) plein++;
  if (!plein) pb.push('image vide');
  return pb;
}
function controleTout(noms) {
  let ok = true, poids = 0, n = 0;
  for (const [nom, l, h] of attendus()) {
    if (noms && !noms.includes(nom)) continue;
    const pb = controle(nom, l, h), f = path.join(SORTIE, nom), t = fs.existsSync(f) ? lirePNG(fs.readFileSync(f)) : null;
    if (t) { poids += fs.statSync(f).size; n++; }
    console.log(pb.length ? '✗' : '✓', nom.padEnd(30), t ? `${t.l} × ${t.h}`.padEnd(10) : '', t ? (fs.statSync(f).size / 1024).toFixed(1) + ' Ko' : '', pb.join(' ; '));
    if (pb.length) ok = false;
  }
  console.log(`${n} image(s), ${(poids / 1024).toFixed(0)} Ko en tout`, ok ? '— contrôle réussi' : '— ⚠ CONTRÔLE EN ÉCHEC');
  return ok;
}

// ───────── Les planches de contrôle : chaque image sur la couleur de sa tuile ─────────
async function planches(nav, dossier) {
  fs.mkdirSync(dossier, { recursive: true });
  const src = f => 'data:image/png;base64,' + fs.readFileSync(path.join(SORTIE, f)).toString('base64');
  const carte = (f, fond, legende) => fs.existsSync(path.join(SORTIE, f)) ? `<div class="c" style="background:${fond}"><img src="${src(f)}"><div>${legende}</div></div>` : '';
  const style = '.p{display:flex;flex-wrap:wrap;gap:6px;padding:6px;background:#fff;width:max-content;max-width:VAR}.c{display:flex;flex-direction:column;align-items:center;padding:10px 10px 6px;border-radius:14px}.c img{display:block}.c div{font:600 20px sans-serif;color:#2A1C4E;margin-top:4px}';
  const faire = async (nom, cartes, largeur) => {
    const html = PAGE(`<div class="p" id="p">${cartes.join('')}</div>`, style.replace('VAR', largeur + 'px'));
    const p = await nav.newPage({ viewport: { width: largeur + 40, height: 400 } }); await p.setContent(html);
    await p.locator('#p').screenshot({ path: path.join(dossier, nom) }); await p.close(); console.log('planche', path.join(dossier, nom));
  };
  await faire('tuiles.png', [carte('tuile-livre.png', '#2EB88A', 'tuile-livre (vert)'), carte('tuile-cadeau.png', '#EF5350', 'tuile-cadeau (rouge)'),
    carte('tuile-cadeau.png', '#FF7A59', 'tuile-cadeau (corail)'), carte('tuile-enveloppe.png', '#E0A56A', 'tuile-enveloppe (kraft)')], 2700);
  await faire('jeux.png', Object.entries(JEUX).map(([c, i]) => carte(`jeu-${c}.png`, '#FF9F43', `${c} · ${i}`)), 2420);
  await faire('chansons.png', CHANSONS.map(c => carte(`chanson-${c}.png`, '#F26B8A', c)), 2420);
  await faire('humeurs.png', Object.keys(HUMEURS).map(c => carte(`humeur-${c}.png`, '#49B6F2', c)), 2400);
}

// ───────── En route ─────────
(async () => {
  const args = process.argv.slice(2);
  if (args[0] === '--controle') { process.exitCode = controleTout() ? 0 : 1; return; }
  if (args[0] === '--planches') {
    if (!args[1]) { console.log('il faut le dossier des planches : node fabrique-accueil.js --planches <dossier>'); process.exitCode = 1; return; }
    const nav = await chromium.launch(); await planches(nav, path.resolve(args[1])); await nav.close(); return;
  }
  const FAMILLES = ['livre', 'cadeau', 'enveloppe', 'jeux', 'chansons', 'humeurs'], familles = args.length ? args : FAMILLES;
  const inconnues = familles.filter(f => !FAMILLES.includes(f));
  if (inconnues.length) { console.log('familles inconnues :', inconnues.join(', '), '— au choix :', FAMILLES.join(', ')); process.exitCode = 1; return; }
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch(), faits = [], erreurs = [];
  const ecrire = (nom, contenu, note = '') => { const f = path.join(SORTIE, nom); fs.writeFileSync(f, Buffer.isBuffer(contenu) ? contenu : ecrirePNG(versPixels(contenu))); faits.push(nom); console.log('fabriqué', nom, note); };
  if (familles.includes('livre')) ecrire('tuile-livre.png', await livre(nav));
  for (const c of ['cadeau', 'enveloppe']) if (familles.includes(c)) ecrire(`tuile-${c}.png`, await objet(nav, c));
  if (familles.includes('jeux')) for (const [c, i] of Object.entries(JEUX)) ecrire(`jeu-${c}.png`, autocollantBanque(i), `(${i})`);
  if (familles.includes('chansons')) for (const c of CHANSONS)
    ecrire(`chanson-${c}.png`, DESSINS_CHANSONS[c] ? await autocollantDessin(nav, DESSINS_CHANSONS[c]) : autocollantBanque(c), DESSINS_CHANSONS[c] ? '(dessinée ici)' : '');
  if (familles.includes('humeurs')) {
    const moteur = ['scene.js', 'scenes.js', 'scenes2.js', 'scenes3.js'].filter(f => fs.existsSync(path.join(SCENES, f))).map(lire).join('\n');
    for (const [c, o] of Object.entries(HUMEURS)) {
      try { const { im, instant } = await humeur(nav, c, o, moteur); ecrire(`humeur-${c}.png`, im, `(instant ${instant} s)`); }
      catch (e) { erreurs.push(c); console.log('⚠ humeur', c, 'non faite :', e.message); }
    }
  }
  await nav.close();
  // pngquant, image par image (une image qu'il ne sait pas alléger à la qualité demandée reste telle quelle)
  for (const nom of faits) {
    try { execFileSync('pngquant', ['--quality=85-100', '--speed', '1', '--force', '--ext', '.png', '--', path.join(SORTIE, nom)], { stdio: 'pipe' }); }
    catch (e) { console.log('⚠ pngquant n\'a pas allégé', nom, ':', e.status === 99 ? 'qualité 85 non atteinte' : String(e.message).split('\n')[0]); }
  }
  const ok = controleTout(faits);
  if (erreurs.length || !ok) process.exitCode = 1;
})();

// 🧶 L'ATELIER DES DOUDOUS : de quoi construire une peluche brin par brin (le pelage, la chair, le crochet), en morceaux qui
// s'articulent. Sert seulement à fabriquer les fichiers de doudous (voir fabrique.js) ; l'application et le site les lisent.
export function atelier(THREE, { brins = 1, graine = 7 } = {}) {
  let g = graine; const R = () => { g |= 0; g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const H = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const bruit = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = x - i, b = y - j, c = z - k, f = (t) => t * t * (3 - 2 * t), u = f(a), v = f(b), w = f(c); let r = 0; for (let q = 0; q < 8; q++) { const X = q & 1, Y = (q >> 1) & 1, Z = q >> 2; r += H(i + X, j + Y, k + Z) * (X ? u : 1 - u) * (Y ? v : 1 - v) * (Z ? w : 1 - w); } return r * 2 - 1; };
  const un = (l) => l[(R() * l.length) | 0], couleur = (h) => new THREE.Color(h);

  // ---------- les volumes : ellipsoïdes et boudins
  const ell = (c, r, q) => ({ t: 'e', c, r, q, qi: q ? q.clone().invert() : null }), boudin = (a, b, ra, rb) => ({ t: 'b', a, b, ra, rb });
  const t1 = V(), t2 = V();
  function dist(p, o) {
    if (o.t === 'e') { t1.copy(p).sub(o.c); if (o.qi) t1.applyQuaternion(o.qi); const k0 = t2.copy(t1).divide(o.r).length(), k1 = t2.copy(t1).divide(o.r).divide(o.r).length(); return k1 < 1e-6 ? -Math.min(o.r.x, o.r.y, o.r.z) : (k0 * (k0 - 1)) / k1; }
    t1.copy(p).sub(o.a); t2.copy(o.b).sub(o.a); const h = Math.min(1, Math.max(0, t1.dot(t2) / t2.lengthSq())); return t1.addScaledVector(t2, -h).length() - mix(o.ra, o.rb, h);
  }
  const union = (p, l, k = 0.3) => { let d = 1e9; for (const o of l) { const e = dist(p, o), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } return d; };
  const pente = (p, l) => { const e = 0.02, q = V(), f = (x, y, z) => union(q.set(p.x + x, p.y + y, p.z + z), l); return V(f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)).normalize(); };
  const poser = (p, l, h = 0) => { for (let i = 0; i < 5; i++) p.addScaledVector(pente(p, l), h - union(p, l)); return p; };

  // ---------- les morceaux : { nom, parent, pivot, bout (vers où il pend), brins: [forme, pos, quat, largeur, longueur, couleur], formes }
  const pieces = [];
  const piece = (nom, pivot, { parent = '', bout = null, fin = null } = {}) => { const p = { nom, parent, pivot, bout, fin, brins: [], solides: [] };      // fin : le bout du membre (le poignet, la cheville), pour le poser où l'on veut
     pieces.push(p); return p; };
  const solide = (p, geo, matrice, mat) => p.solides.push({ geo, matrice, mat });
  function chair(p, volumes, teinte) { for (const o of volumes) { const M = new THREE.Matrix4(); if (o.t === 'e') { M.compose(o.c, o.q || new THREE.Quaternion(), o.r.clone().multiplyScalar(0.985)); solide(p, { s: 1 }, M, { c: teinte, r: 1 }); } else { const L = o.a.distanceTo(o.b); M.compose(o.a.clone().add(o.b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), o.b.clone().sub(o.a).normalize()), V(1, 1, 1)); solide(p, { c: [(o.ra + o.rb) / 2 - 0.02, L] }, M, { c: teinte, r: 1 }); } } }

  /** Le pelage. choisir(point, normale) → { sens, long, large, teintes, leve } ou null ; voisins : ce qui le cache, et jusqu'où. */
  function pelage(p, volumes, voisins, choisir, { cache = -0.1, densite = 300 } = {}) {
    for (const o of volumes) {
      const aire = o.t === 'e' ? 4 * Math.PI * Math.pow((Math.pow(o.r.x * o.r.y, 1.6) + Math.pow(o.r.x * o.r.z, 1.6) + Math.pow(o.r.y * o.r.z, 1.6)) / 3, 1 / 1.6) : Math.PI * (o.ra + o.rb) * (o.a.distanceTo(o.b) + o.ra + o.rb);
      const n = Math.round(aire * densite * brins), autres = volumes.filter((x) => x !== o);
      for (let i = 0; i < n; i++) {
        const z = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - z * z), d = V(s * Math.cos(a), s * Math.sin(a), z), q = V();
        if (o.t === 'e') { q.copy(d).multiply(o.r); if (o.q) q.applyQuaternion(o.q); q.add(o.c); } else { const L = o.a.distanceTo(o.b), h = R() * (L + o.ra + o.rb) - o.ra, axe = o.b.clone().sub(o.a).divideScalar(L); if (h > 0 && h < L) { d.addScaledVector(axe, -d.dot(axe)).normalize(); q.copy(o.a).addScaledVector(axe, h).addScaledVector(d, mix(o.ra, o.rb, h / L)); } else { if (d.dot(axe) * (h <= 0 ? -1 : 1) < 0) d.negate(); q.copy(h <= 0 ? o.a : o.b).addScaledVector(d, h <= 0 ? o.ra : o.rb); } }
        if ((autres.length && union(q, autres) < -0.08) || (voisins.length && union(q, voisins) < cache)) continue;
        const N = pente(q, volumes), c = choisir(q, N); if (!c) continue;
        const m = V(bruit(q.x * 1.7, q.y * 1.7, q.z * 1.7 + 9), bruit(q.x * 1.7 + 31, q.y * 1.7, q.z * 1.7), bruit(q.x * 1.7, q.y * 1.7 + 57, q.z * 1.7)), fin = V(R() - 0.5, R() - 0.5, R() - 0.5);
        const D = c.sens.clone().addScaledVector(m, 1.3).addScaledVector(fin, 0.55); D.addScaledVector(N, -D.dot(N)).multiplyScalar(0.8).addScaledVector(N, c.leve ?? 0.46).normalize();
        if (c.pasEpi && D.y > 0.8) continue;
        const B = V(0, -1, 0).addScaledVector(fin, 1.6); B.addScaledVector(D, -B.dot(D)).normalize();
        const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(B, D.clone().cross(B), D));
        const K = un(c.teintes).clone().multiplyScalar(mix(0.9, 1.08, R()) * (1 + 0.07 * bruit(q.x * 0.8, q.y * 0.8, q.z * 0.8)));
        p.brins.push([R() < 0.5 ? 0 : 1, q.addScaledVector(N, -0.05), Q, c.large * mix(0.85, 1.2, R()), c.long * mix(0.78, 1.22, R()), K]);
      }
    }
  }

  // ---------- la laine au crochet : des petits boudins de fil
  function maille(p, a, b, r, K) { const d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return; d.divideScalar(L); const x = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), B = x.cross(d).normalize(); const Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(B, d.clone().cross(B), d)); p.brins.push([2, a.clone().add(b).multiplyScalar(0.5), Q, r * 2, L / 1.55, K.clone().multiplyScalar(mix(0.88, 1.1, R()))]); }
  function cordon(p, pts, r, fil, fleche) { const c = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), n = Math.round(c.getLength() / 0.15); for (let i = 0; i < n; i++) { const a0 = c.getPointAt(i / n), b0 = c.getPointAt(Math.min(1, (i + 1.9) / n)), d = b0.clone().sub(a0).normalize(), x = V(0.3, 0.2, 1).cross(d).normalize(), s = i % 2 ? 1 : -1, a = a0.clone().addScaledVector(x, s * r * 0.5), b = b0.clone().addScaledVector(x, -s * r * 0.3); maille(p, a, b, r, un(fil)); if (R() < 0.6) { const h = x.clone().cross(d).multiplyScalar(r * (R() < 0.5 ? 1 : -1)); maille(p, a.clone().add(h), b.clone().add(h), r * 0.3, un(fleche)); } } }
  /** Un nœud de fil. */
  function pelote(p, c, r, fil) { for (let i = 0; i < 9; i++) { const a = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(r); maille(p, c.clone().add(a), c.clone().add(V(-a.y, a.z, a.x)), r * 0.7, un(fil)); } }
  /** Une étoffe au crochet : forme(u, v) donne le point ; des rangs de mailles en V des deux côtés, et le fond. */
  // Le tissu est vivant : on garde sa trame (17 × 10 nœuds), et la place de chaque maille dessus. Le moteur le simule et y repose les mailles.
  function etoffe(p, forme, largeur, { rangs, fil, fleche, fond, pas = 0.225 }) {
    const repere = (u, v) => { const e = 0.004, q = forme(u, v), a = forme(u + e, v).sub(forme(u - e, v)).normalize(), b = forme(u, v + e).sub(forme(u, v - e)).normalize(); return { p: q, a, b, n: a.clone().cross(b).normalize() }; };
    for (let i = 0; i < rangs; i++) { const v = (i + 0.5) / rangs, n = Math.round(largeur(v) / pas), h = 0.165; for (let j = 0; j < n; j++) { const u = -1 + (2 * (j + 0.5)) / n, { p: q, a, b, n: N } = repere(u, v); for (const f of [1, -1]) { const o = q.clone().addScaledVector(N, f * 0.075), pied = o.clone().addScaledVector(b, h); for (const s of [-1, 1]) { const t = o.clone().addScaledVector(b, -h).addScaledVector(a, s * 0.14).addScaledVector(N, f * 0.05); maille(p, t, pied, 0.082, un(fil)); if (R() < 0.5) { const d = N.clone().multiplyScalar(f * 0.075).addScaledVector(a, (R() - 0.5) * 0.06); maille(p, t.clone().add(d), pied.clone().add(d).lerp(t, 0.35), 0.024, un(fleche)); } } } } }
    const n = 48, m = 20, pos = [], idx = []; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const q = forme(-1 + (2 * j) / n, i / m); pos.push(q.x, q.y, q.z); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j; idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    solide(p, { m: { pos, idx }, trame: [n + 1, m + 1] }, new THREE.Matrix4(), { c: fond, r: 1, d: 1 });
    p.trame = { nu: 17, nv: 10, pts: [] }; for (let j = 0; j < 10; j++) for (let i = 0; i < 17; i++) { const q = forme(-1 + i / 8, j / 9); p.trame.pts.push(q.x, q.y, q.z); }
    p.forme = forme;
  }
  /** À la fin : où tombe chaque maille sur la trame. */
  function lier(p) { const f = p.forme, G = []; for (let j = 0; j <= 40; j++) for (let i = 0; i <= 90; i++) { const u = -1 + i / 45, v = j / 40, q = f(u, v); G.push([q.x, q.y, q.z, u, v]); } for (const b of p.brins) { const c = b[1]; let m = 1e9, k = null; for (const x of G) { const d = (x[0] - c.x) ** 2 + (x[1] - c.y) ** 2 + (x[2] - c.z) ** 2; if (d < m) { m = d; k = x; } } b[6] = [k[3], k[4]]; } delete p.forme; }
  return { R, V, mix, lisse, bruit, un, couleur, ell, boudin, union, pente, poser, piece, solide, chair, pelage, maille, cordon, pelote, etoffe, lier, pieces };
}

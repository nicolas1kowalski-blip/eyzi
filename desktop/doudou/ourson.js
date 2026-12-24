// 🧸 L'ourson d'Eyzi : le doudou de tout le monde, tant que la famille n'a pas le sien.
import { atelier } from './laine.js';
export function modele(THREE, options) {
  const A = atelier(THREE, options), { V, mix, lisse, ell, boudin } = A, pal = (l) => l.map(A.couleur);
  const BRUN = pal(['#B98A5E', '#AD7E53', '#C5976A', '#B28458', '#A3764C', '#CDA277']), CREME = pal(['#F2E3C8', '#EAD8B8', '#F7EBD5']), bas = V(0, -1, 0);
  const torse = [ell(V(0, 6.9, 0.1), V(2.75, 2.8, 2.2)), ell(V(0, 9.1, 0), V(1.8, 2.0, 1.5))], tete = [ell(V(0, 12.9, 0), V(2.4, 2.15, 2.15)), ell(V(0, 12.4, 1.7), V(1.05, 0.85, 0.75))];
  const membre = (s) => ({ bras: [boudin(V(s * 1.3, 10.0, 0), V(s * 2.9, 8.4, 0.35), 0.72, 0.7), boudin(V(s * 2.9, 8.4, 0.35), V(s * 3.9, 6.9, 0.8), 0.7, 0.78)], jambe: [boudin(V(s * 1.5, 5.3, 0.2), V(s * 1.95, 3.3, 0.45), 1.08, 1.05), boudin(V(s * 1.95, 3.3, 0.45), V(s * 1.95, 1.5, 0.35), 1.05, 1.05), ell(V(s * 1.95, 1.2, 0.95), V(1.12, 1.12, 1.5))] });
  const G = membre(-1), D = membre(1), tout = [...torse, ...tete, ...G.bras, ...D.bras, ...G.jambe, ...D.jambe], sauf = (l) => tout.filter((x) => !l.includes(x));
  const poil = (teintes, plus = {}) => ({ long: 0.3, large: 0.078, teintes, ...plus });
  const c = A.piece('corps', V(0, 7, 0)); A.chair(c, torse, '#8A6540'); A.pelage(c, torse, sauf(torse), (p) => poil(p.z > 0.9 && Math.pow(p.x / 1.5, 2) + Math.pow((p.y - 6.9) / 1.75, 2) < 1 ? CREME : BRUN, { sens: bas.clone().addScaledVector(V(p.x, 0, 0).normalize(), 0.25) }));
  const morceau = (nom, parent, l, piv, bout, fin) => { const p = A.piece(nom, piv, { parent, bout, fin }); A.chair(p, l, '#8A6540'); A.pelage(p, l, sauf(l), () => poil(BRUN, { sens: bas }), { cache: -0.5 }); };
  for (const [c0, s, m] of [['G', -1, G], ['D', 1, D]]) {
    const [h, a] = m.bras, [k, z, pied] = m.jambe;
    morceau('bras' + c0, 'corps', [h], h.a, h.b.clone().sub(h.a), h.b); morceau('avant' + c0, 'bras' + c0, [a], a.a, a.b.clone().sub(a.a), a.b);
    morceau('jambe' + c0, 'corps', [k], k.a, V(0, -1, 0.1), k.b); morceau('mollet' + c0, 'jambe' + c0, [z], z.a, V(0, -1, 0), z.b); morceau('pied' + c0, 'mollet' + c0, [pied], z.b, V(0, -0.3, 1), pied.c);
  }
  const t = A.piece('tete', V(0, 11, 0), { bout: V(0, 1, 0) }), NEZ = V(0, 12.72, 2.42), YEUX = [-1, 1].map((s) => A.poser(V(s * 0.95, 13.35, 1.9), tete));
  A.chair(t, tete, '#8A6540'); A.pelage(t, tete, sauf(tete), (p) => { if (p.distanceTo(NEZ) < 0.36 || YEUX.some((y) => p.distanceTo(y) < 0.2)) return null; const m = p.z > 1.2 && Math.pow(p.x / 1.02, 2) + Math.pow((p.y - 12.4) / 0.85, 2) < 1; return poil(m ? CREME : BRUN, { long: m ? 0.22 : 0.3, sens: V(p.x, p.y - 12.7, (p.z - 2.2) * 0.6).normalize().addScaledVector(bas, 0.35) }); });
  const boule = (c0, r, mat) => A.solide(t, { s: 1 }, new THREE.Matrix4().compose(c0, new THREE.Quaternion(), r), mat);
  boule(NEZ, V(0.42, 0.3, 0.28), { c: '#2B1B14', r: 0.6 }); YEUX.forEach((y, i) => { const o = y.clone().addScaledVector(A.pente(y, tete), 0.08), q = A.piece(i ? 'oeilD' : 'oeilG', o, { parent: 'tete' }); A.solide(q, { s: 1 }, new THREE.Matrix4().compose(o, new THREE.Quaternion(), V(0.19, 0.22, 0.17)), { c: '#120C0A', r: 0.18, v: 1 }); });
  for (const s of [-1, 1]) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.05, s * 0.25, -s * 0.5, 'YXZ')), o = ell(V(s * 1.85, 14.65, -0.1), V(0.85, 0.85, 0.36), q), p = A.piece(s < 0 ? 'oreilleG' : 'oreilleD', V(s * 1.35, 14.0, -0.1), { parent: 'tete', bout: V(s * 0.6, 0.8, 0) }); A.chair(p, [o], '#8A6540'); A.pelage(p, [o], tete, (x) => { const l = x.clone().sub(o.c).applyQuaternion(o.qi), clair = l.z > 0.05 && Math.hypot(l.x, l.y) < 0.55; return poil(clair ? CREME : BRUN, { long: 0.26, sens: V(l.x, l.y, 0).applyQuaternion(q).addScaledVector(bas, 0.3), pasEpi: true }); }, { cache: -0.3 }); }
  // une écharpe bleue
  const BLEU = pal(['#4F86C6', '#6A9BD4', '#3F74B4', '#7FACDD']), BLANC = pal(['#EEF4FB', '#DCE8F5']), devant = [...torse, ...tete];
  for (const [r, y] of [[0.17, 10.75], [0.17, 10.45]]) { const pts = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push(A.poser(V(Math.sin(a) * 1.9, y, Math.cos(a) * 1.7), devant, 0.36)); } A.cordon(c, pts, r, BLEU, BLANC); }
  const n = A.poser(V(0.55, 10.5, 1.9), devant, 0.5); A.pelote(c, n, 0.24, BLEU); const pan = A.piece('echarpe', n, { parent: 'corps', bout: V(0.05, -1, 0) }); for (const [dx, dy] of [[-0.25, -1.9], [0.45, -1.6]]) A.cordon(pan, [n, A.poser(V(0.55 + dx * 0.6, 10.5 + dy * 0.5, 2.2), devant, 0.42), A.poser(V(0.55 + dx, 10.5 + dy, 2.4), devant, 0.42)], 0.17, BLEU, BLANC);
  return { nom: 'Ourson', pays: 'foret', aime: 'miel', pieces: A.pieces };
}

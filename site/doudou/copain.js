// 🦘 LE COPAIN : un kangourou en peluche (kangourou.bin) qui traverse la plaine en bondissant, saute avec le doudou, lui fait un
// bisou sur le nez et s'en va. Ses bonds : il se ramasse, pousse, s'allonge, ramène les pattes ; la queue et les oreilles suivent.
import { THREE } from './three-lib.js';
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); }, { sin, cos, PI, floor, max } = Math, k = (t, ...c) => { if (t <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (t < c[i][0]) return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * doux((t - c[i - 1][0]) / (c[i][0] - c[i - 1][0])); return c[c.length - 1][1]; };
/** Une suite de bonds : [début, durée d'un bond, combien, hauteur, x de départ, x d'arrivée, z de départ, z d'arrivée]. */
const BONDS = [[0, 0.52, 5, 3.0, -21, -6.2, -1.5, -0.2], [3.3, 0.85, 3, 4.2, -6.2, -6.2, -0.2, -0.2], [7.7, 0.46, 6, 3.2, -6.0, 21, -0.2, -7]];
export class Copain {
  constructor(K, scene) { this.K = K; this.g = new THREE.Group(); this.g.add(K.racine, K.monde); scene.add(this.g); this.g.visible = false; this.r = new Map(); this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); }
  /** Un ressort par morceau mou : but, raideur, frein. */
  mou(nom, but, kk, f, dt) { const s = this.r.get(nom) || { a: but, v: 0 }; this.r.set(nom, s); s.v += ((but - s.a) * kk - s.v * f) * dt; s.a += s.v * dt; return s.a; }
  tourner(nom, x, y = 0, z = 0) { const b = this.K.os.get(nom); if (b) b.g.rotation.set(x, y, z); }
  maj(w, t, temps, dt) {
    this.g.visible = w > 0.01; if (!this.g.visible) { this.r.clear(); return; }
    let x = -6.2, z = -0.2, h = 0, p = -1, vite = 0, sol = 0; for (const [t0, T, n, H, xa, xb, za, zb] of BONDS) { if (t < t0) break; const u = (t - t0) / T, i = Math.min(n, floor(u)), e = u - i; if (i >= n) { x = xb; z = zb; continue; } const a = 0.2, v = e < a ? -1 : (e - a) / (1 - a), f = (i + (v < 0 ? 0 : v)) / n; x = xa + (xb - xa) * f; z = za + (zb - za) * Math.min(1, f * 2.6); h = v < 0 ? 0 : 4 * v * (1 - v) * H; p = v; sol = v < 0 ? sin((PI * e) / a) : 0; vite = Math.abs(xb - xa) / (n * T) / 9; }
    const bisou = k(t, [5.9, 0], [6.5, 1], [6.95, 1], [7.4, 0]), regard = k(t, [2.5, 0], [3.0, 1], [5.7, 1], [6.1, 0]), yaw = 1.45 - 0.95 * regard + 0.16 * k(t, [7.3, 0], [7.8, 1]), voyage = borne(vite), air = p >= 0 ? sin(PI * p) : 0, monte = p >= 0 ? cos(PI * p) : 0; x += 1.05 * bisou;
    const pli = this.mou('pli', 0.55 * sol + 0.35 * k(t, [2.7, 0], [3.2, 1], [3.35, 0]) * 0.5, 260, 22, dt), penche = 0.34 * voyage * (0.7 + 0.5 * air) + 0.18 * bisou - 0.16 * monte * voyage;
    this.g.position.set(x, 0, z); this.g.rotation.y = yaw; this.g.scale.setScalar(w); const R = this.K.racine; R.position.set(0, h - 1.5 * pli, 0); R.scale.set(1 + 0.05 * pli, 1 - 0.09 * pli + 0.05 * air, 1 + 0.05 * pli);
    this.tourner('corps', penche + 0.2 * pli); const jambe = p < 0 ? -0.75 * pli : k(p, [0, 0.1], [0.18, 0.75], [0.5, -0.35], [0.85, -0.55], [1, -0.1]) * (0.5 + 0.5 * voyage), patte = p < 0 ? 0.55 * pli - penche : k(p, [0, 0.5], [0.2, 0.9], [0.55, 0.3], [1, -0.1]) - penche * 0.6; for (const s of ['G', 'D']) { this.tourner('cuisse' + s, jambe - penche * 0.5); this.tourner('patte' + s, patte - jambe * 0.35); }
    const bras = this.mou('bras', 0.3 * air - 0.25 * sol, 120, 9, dt), ap = k(t, [3.1, 0], [3.4, 1], [5.6, 1], [6, 0]) * air; for (const [s, c] of [['G', -1], ['D', 1]]) { this.tourner('bras' + s, -0.5 * bras - 1.1 * ap, 0, c * 0.5 * ap); this.tourner('avant' + s, 0.45 * sin(temps * 9) * ap - 0.3 * bras); }
    const queue = this.mou('queue', (p >= 0 ? -0.42 * monte + 0.12 : 0.12 * pli) - penche * 0.75, 70, 7, dt), oreille = this.mou('oreille', -0.5 * monte * (p >= 0 ? 1 : 0), 130, 7.5, dt); this.tourner('queue1', queue * 0.8, 0.12 * sin(temps * 1.7)); this.tourner('queue2', queue * 0.55, 0.16 * sin(temps * 1.7 - 0.6)); this.tourner('queue3', queue * 0.45, 0.2 * sin(temps * 1.7 - 1.2)); const cil = temps % 3.3 < 0.13 ? 0.1 : 1, ferme = 1 - 0.9 * bisou;
    this.tourner('oreilleG', oreille, 0, 0.06 * sin(temps * 5)); this.tourner('oreilleD', oreille, 0, -0.08 * sin(temps * 4.3 + 1)); this.tourner('tete', -penche * 0.8 + 0.1 * bisou + 0.06 * sin(temps * 2.1), 0.45 * regard * (0.55 + 0.45 * sin(temps * 1.2)), 0.12 * bisou); this.tourner('petit', 0.12 * sin(temps * 6) * (0.3 + air) - 0.08, 0.5 * regard, 0.12 * sin(temps * 3)); this.tourner('petiteG', oreille * 0.7); this.tourner('petiteD', oreille * 0.7);
    for (const n of ['oeilG', 'oeilD', 'petitoeilG', 'petitoeilD']) { const b = this.K.os.get(n); if (b) b.g.scale.y = max(0.08, cil * (n[0] === 'o' ? ferme : 1)); }
    const v = this.p.set(0, h - (this.h0 ?? h), 0).divideScalar(max(dt, 1e-3)); this.h0 = h; v.z = 9 * vite; for (const b of this.K.os.values()) { b.u.uV.value.lerp(v, 0.25); }
  }
}

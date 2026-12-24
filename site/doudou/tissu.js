// 🧵 LE TISSU VIVANT : la cape est un vrai morceau de tissu, simulé. Une trame de 17 × 10 nœuds tenus entre eux par des fils,
// accrochée au cou ; elle pèse, prend l'air, glisse sur le corps sans le traverser. Les mailles au crochet sont posées dessus
// et la suivent, chacune à sa place.
import { THREE } from './three-lib.js';
const NU2 = 49, NV2 = 28;

export class Tissu {
  constructor(trame) {
    Object.assign(this, { nu: trame.nu, nv: trame.nv, r: new Float32Array(trame.pts) }); const N = this.nu * this.nv; this.N = N;
    this.x = new Float32Array(this.r); this.p = new Float32Array(this.r); this.f = new Float32Array(N * 3); this.reste = 0; this.agite = 1;
    const c = [], lie = (a, b, k) => { const d = Math.hypot(this.r[a * 3] - this.r[b * 3], this.r[a * 3 + 1] - this.r[b * 3 + 1], this.r[a * 3 + 2] - this.r[b * 3 + 2]); c.push([a, b, d, k]); }, id = (i, j) => j * this.nu + i;
    for (let j = 0; j < this.nv; j++) for (let i = 0; i < this.nu; i++) { if (i + 1 < this.nu) lie(id(i, j), id(i + 1, j), 1); if (j + 1 < this.nv) lie(id(i, j), id(i, j + 1), 1); if (i + 1 < this.nu && j + 1 < this.nv) { lie(id(i, j), id(i + 1, j + 1), 0.35); lie(id(i + 1, j), id(i, j + 1), 0.35); } if (i + 2 < this.nu) lie(id(i, j), id(i + 2, j), 0.1); if (j + 2 < this.nv) lie(id(i, j), id(i, j + 2), 0.16); }
    this.c = c;
    // pour lisser la trame : les poids d'une courbe qui passe par les nœuds
    const poids = (n, m) => Array.from({ length: m }, (_, k) => { const s = (k / (m - 1)) * (n - 1), i = Math.min(n - 2, Math.floor(s)), t = s - i, t2 = t * t, t3 = t2 * t, w = [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2], q = [i - 1, i, i + 1, i + 2]; if (q[0] < 0) { w[1] += 2 * w[0]; w[2] -= w[0]; w[0] = 0; q[0] = 0; } if (q[3] > n - 1) { w[2] += 2 * w[3]; w[1] -= w[3]; w[3] = 0; q[3] = n - 1; } return { q, w }; });
    this.pu = poids(this.nu, NU2); this.pv = poids(this.nv, NV2); this.t = new Float32Array(NU2 * this.nv * 3); this.P = new Float32Array(NU2 * NV2 * 3); this.A = new Float32Array(NU2 * NV2 * 3); this.B = new Float32Array(NU2 * NV2 * 3); this.k = new Float32Array(9 + 3);
  }

  long(i) { const r = this.r, a = i * 3, b = a - this.nu * 3; this.lg ??= new Float32Array(this.N); return this.lg[i] ||= Math.hypot(r[a] - r[b], r[a + 1] - r[b + 1], r[a + 2] - r[b + 2]); }
  /** Remise en place, comme cousue (au début, ou après un trou dans le temps). */
  poser(M) { const e = M.elements; for (let i = 0; i < this.N; i++) { const a = this.r[i * 3], b = this.r[i * 3 + 1], c = this.r[i * 3 + 2]; for (let k = 0; k < 3; k++) this.x[i * 3 + k] = this.p[i * 3 + k] = e[k] * a + e[4 + k] * b + e[8 + k] * c + e[12 + k]; } }

  /** Un pas de temps. M : où est le corps ; corps : les volumes à ne pas traverser ; vent(x, y, z) → [vx, vy, vz]. */
  pas(h, M, corps, vent, pose = false, g = 40) {
    const { x, p, f, N, nu, nv, r, c } = this, e = M.elements, rap = this.h ? Math.min(2, h / this.h) : 1, frein = Math.pow(pose ? 0.86 : 0.988, h * 60) * rap; this.h = h; f.fill(0);
    // l'air : il pousse chaque carreau selon la façon dont il lui fait face
    for (let j = 0; j + 1 < nv; j++) for (let i = 0; i + 1 < nu; i++) {
      const a = (j * nu + i) * 3, b = a + 3, d = a + nu * 3, q = d + 3, ux = x[q] - x[a], uy = x[q + 1] - x[a + 1], uz = x[q + 2] - x[a + 2], vx = x[d] - x[b], vy = x[d + 1] - x[b + 1], vz = x[d + 2] - x[b + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const S = Math.hypot(nx, ny, nz) || 1e-6; nx /= S; ny /= S; nz /= S;
      const w = vent(x[a], x[a + 1], x[a + 2]); let s = 0; for (const m of [a, b, d, q]) s += (w[0] - (x[m] - p[m]) / h) * nx + (w[1] - (x[m + 1] - p[m + 1]) / h) * ny + (w[2] - (x[m + 2] - p[m + 2]) / h) * nz;
      s = Math.max(-60, Math.min(60, s * 0.25)) * 2.6; for (const m of [a, b, d, q]) { f[m] += nx * s * 0.5; f[m + 1] += ny * s * 0.5; f[m + 2] += nz * s * 0.5; }
    }
    let v2 = 0;
    for (let i = nu; i < N; i++) { const o = i * 3, A = r[o], B = r[o + 1], C = r[o + 2], mx = e[0] * A + e[4] * B + e[8] * C + e[12] - x[o], my = e[1] * A + e[5] * B + e[9] * C + e[13] - x[o + 1], mz = e[2] * A + e[6] * B + e[10] * C + e[14] - x[o + 2], raide = Math.min(46, 42 / (Math.hypot(mx, my, mz) || 1)); for (let k = 0; k < 3; k++) { const v = (x[o + k] - p[o + k]) * frein, a = f[o + k] - (k === 1 ? g : 0) + raide * (k === 0 ? mx : k === 1 ? my : mz); p[o + k] = x[o + k]; x[o + k] += v + a * h * h; v2 += v * v; } }      // un peu de mémoire de sa forme : le crochet se tient
    for (let i = 0; i < nu; i++) { const o = i * 3, a = r[o], b = r[o + 1], d = r[o + 2]; for (let k = 0; k < 3; k++) { p[o + k] = x[o + k]; x[o + k] = e[k] * a + e[4 + k] * b + e[8 + k] * d + e[12 + k]; } }
    const tours = this.agite > 25 ? 12 : 6; for (let n = 0; n < tours; n++) {
      for (let q = 0; q < c.length; q++) { const [i, j, d, k] = c[q], a = i * 3, b = j * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6; let s = ((l - d) / l) * k; const fa = i < nu, fb = j < nu; if (fa && fb) continue; if (!fa && !fb) s *= 0.5; if (!fa) { x[a] += dx * s; x[a + 1] += dy * s; x[a + 2] += dz * s; } if (!fb) { x[b] -= dx * s; x[b + 1] -= dy * s; x[b + 2] -= dz * s; } }
      if (n % 2) this.sortir(corps);
    }
    // le fil ne s'étire pas : chaque nœud reste à portée de celui du dessus
    for (let i = nu; i < N; i++) { const a = i * 3, b = a - nu * 3, dx = x[a] - x[b], dy = x[a + 1] - x[b + 1], dz = x[a + 2] - x[b + 2], l = Math.hypot(dx, dy, dz), m = this.long(i) * 1.12; if (l > m) { const s = m / l; x[a] = x[b] + dx * s; x[a + 1] = x[b + 1] + dy * s; x[a + 2] = x[b + 2] + dz * s; } }
    this.agite = this.agite * 0.9 + (v2 / (h * h * N)) * 0.1;
  }

  sortir(corps) {
    const { x, p, N, nu } = this;
    for (let i = nu; i < N; i++) { const o = i * 3; let X = x[o], Y = x[o + 1], Z = x[o + 2], touche = false;
      for (const b of corps) {
        if (b.i) { const m = b.i, lx = m[0] * X + m[4] * Y + m[8] * Z + m[12], ly = m[1] * X + m[5] * Y + m[9] * Z + m[13], lz = m[2] * X + m[6] * Y + m[10] * Z + m[14], l = lx * lx + ly * ly + lz * lz; if (l < 1 && l > 1e-6) { const s = 1 / Math.sqrt(l), w = b.m, a = lx * s, q = ly * s, c = lz * s; X = w[0] * a + w[4] * q + w[8] * c + w[12]; Y = w[1] * a + w[5] * q + w[9] * c + w[13]; Z = w[2] * a + w[6] * q + w[10] * c + w[14]; touche = true; } }
        else { const dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], dz = b.b[2] - b.a[2], t = Math.max(0, Math.min(1, ((X - b.a[0]) * dx + (Y - b.a[1]) * dy + (Z - b.a[2]) * dz) / b.l2)), vx = X - b.a[0] - dx * t, vy = Y - b.a[1] - dy * t, vz = Z - b.a[2] - dz * t, l = Math.hypot(vx, vy, vz); if (l < b.r && l > 1e-5) { const s = b.r / l; X = b.a[0] + dx * t + vx * s; Y = b.a[1] + dy * t + vy * s; Z = b.a[2] + dz * t + vz * s; touche = true; } }
      }
      if (Y < 0.15) { Y = 0.15; touche = true; }
      if (touche) { p[o] += (X - x[o]) * 0.55 + (x[o] - p[o]) * 0.12; p[o + 1] += (Y - x[o + 1]) * 0.55 + (x[o + 1] - p[o + 1]) * 0.12; p[o + 2] += (Z - x[o + 2]) * 0.55 + (x[o + 2] - p[o + 2]) * 0.12; x[o] = X; x[o + 1] = Y; x[o + 2] = Z; }
    }
  }

  /** La trame lissée, et comment elle est tournée en chaque point. */
  lisser(src = this.x) {
    const { nu, nv, t, P, A, B } = this;
    for (let j = 0; j < nv; j++) for (let i = 0; i < NU2; i++) { const { q, w } = this.pu[i], o = (j * NU2 + i) * 3; for (let k = 0; k < 3; k++) t[o + k] = src[(j * nu + q[0]) * 3 + k] * w[0] + src[(j * nu + q[1]) * 3 + k] * w[1] + src[(j * nu + q[2]) * 3 + k] * w[2] + src[(j * nu + q[3]) * 3 + k] * w[3]; }
    for (let j = 0; j < NV2; j++) { const { q, w } = this.pv[j]; for (let i = 0; i < NU2; i++) { const o = (j * NU2 + i) * 3; for (let k = 0; k < 3; k++) P[o + k] = t[(q[0] * NU2 + i) * 3 + k] * w[0] + t[(q[1] * NU2 + i) * 3 + k] * w[1] + t[(q[2] * NU2 + i) * 3 + k] * w[2] + t[(q[3] * NU2 + i) * 3 + k] * w[3]; } }
    for (let j = 0; j < NV2; j++) for (let i = 0; i < NU2; i++) { const o = (j * NU2 + i) * 3, i0 = Math.max(0, i - 1), i1 = Math.min(NU2 - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(NV2 - 1, j + 1); for (let k = 0; k < 3; k++) { A[o + k] = P[(j * NU2 + i1) * 3 + k] - P[(j * NU2 + i0) * 3 + k]; B[o + k] = P[(j1 * NU2 + i) * 3 + k] - P[(j0 * NU2 + i) * 3 + k]; } }
  }
  /** Le repère au point (u, v) : trois axes, puis la position. */
  repere(u, v) {
    const { P, A, B, k } = this, s = ((u + 1) / 2) * (NU2 - 1), i = Math.max(0, Math.min(NU2 - 2, Math.floor(s))), a = s - i, y = v * (NV2 - 1), j = Math.max(0, Math.min(NV2 - 2, Math.floor(y))), b = y - j, o = (j * NU2 + i) * 3, o2 = o + NU2 * 3, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b;
    const L = (T, c) => T[o + c] * w0 + T[o + 3 + c] * w1 + T[o2 + c] * w2 + T[o2 + 3 + c] * w3;
    let ax = L(A, 0), ay = L(A, 1), az = L(A, 2), l = Math.hypot(ax, ay, az) || 1e-6; ax /= l; ay /= l; az /= l; const bx = L(B, 0), by = L(B, 1), bz = L(B, 2);
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; l = Math.hypot(nx, ny, nz) || 1e-6; nx /= l; ny /= l; nz /= l;
    k[0] = ax; k[1] = ay; k[2] = az; k[3] = ny * az - nz * ay; k[4] = nz * ax - nx * az; k[5] = nx * ay - ny * ax; k[6] = nx; k[7] = ny; k[8] = nz; k[9] = L(P, 0); k[10] = L(P, 1); k[11] = L(P, 2); return k;
  }
}

/** Les mailles posées sur le tissu : on note leur place au départ, puis on les y remet à chaque image. */
export class Mailles {
  constructor(tissu, mesh, uv) { Object.assign(this, { tissu, mesh, uv, n: mesh.count }); mesh.updateMatrixWorld(); const m = mesh.instanceMatrix.array, L = this.L = new Float32Array(this.n * 12);
    for (let i = 0; i < this.n; i++) { const k = tissu.repere(uv[i * 2] / 32767, uv[i * 2 + 1] / 32767), o = i * 16; for (let c = 0; c < 4; c++) { const x = m[o + c * 4] - (c === 3 ? k[9] : 0), y = m[o + c * 4 + 1] - (c === 3 ? k[10] : 0), z = m[o + c * 4 + 2] - (c === 3 ? k[11] : 0); L[i * 12 + c * 3] = k[0] * x + k[1] * y + k[2] * z; L[i * 12 + c * 3 + 1] = k[3] * x + k[4] * y + k[5] * z; L[i * 12 + c * 3 + 2] = k[6] * x + k[7] * y + k[8] * z; } }
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
  suivre() { const { tissu, mesh, uv, L } = this, m = mesh.instanceMatrix.array; for (let i = 0; i < this.n; i++) { const k = tissu.repere(uv[i * 2] / 32767, uv[i * 2 + 1] / 32767), o = i * 16, l = i * 12; for (let c = 0; c < 4; c++) { const x = L[l + c * 3], y = L[l + c * 3 + 1], z = L[l + c * 3 + 2]; m[o + c * 4] = k[0] * x + k[3] * y + k[6] * z + (c === 3 ? k[9] : 0); m[o + c * 4 + 1] = k[1] * x + k[4] * y + k[7] * z + (c === 3 ? k[10] : 0); m[o + c * 4 + 2] = k[2] * x + k[5] * y + k[8] * z + (c === 3 ? k[11] : 0); } } mesh.instanceMatrix.needsUpdate = true; }
}
export class Fond {
  constructor(tissu, mesh, [a, b]) { Object.assign(this, { tissu, mesh, a, b }); }
  suivre() { const p = this.mesh.geometry.attributes.position; for (let j = 0; j < this.b; j++) for (let i = 0; i < this.a; i++) { const k = this.tissu.repere(-1 + (2 * i) / (this.a - 1), j / (this.b - 1)), o = (j * this.a + i) * 3; p.array[o] = k[9]; p.array[o + 1] = k[10]; p.array[o + 2] = k[11]; } p.needsUpdate = true; this.mesh.geometry.computeVertexNormals(); }
}

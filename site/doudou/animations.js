// 🎬 CE QUE SAIT FAIRE LE DOUDOU. Chaque animation dit, à l'instant t, où vont les mains, la tête, les pieds et le corps ; le
// moteur s'occupe du reste (les coudes, l'élan, la cape, le poil). Les positions sont celles du doudou debout : le sol à 0, le
// ventre vers 7, la bouche vers 12, le haut de la tête vers 15 ; x vers la droite de l'écran, z vers nous.
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); }, { sin, cos, abs, PI, max, min, floor } = Math;
/** Passe en douceur d'une valeur à l'autre : k(t, [0, 0], [0.5, 1], [2, 1], [2.5, 0]). */
export const k = (t, ...c) => { if (t <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (t < c[i][0]) return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * doux((t - c[i - 1][0]) / (c[i][0] - c[i - 1][0])); return c[c.length - 1][1]; };
const bosse = (t, a, b) => (t > a && t < b ? sin((PI * (t - a)) / (b - a)) : 0), vol = (t, a, b) => { const x = (t - a) / (b - a); return x > 0 && x < 1 ? 4 * x * (1 - x) : 0; };

/** Il était ramassé de c ; il pousse sur ses pieds entre a et b, de plus en plus vite, et décolle. */
const pousse = (t, a, b, c) => { const x = borne((t - a) / (b - a)); return c * (1 - x * x); };

/** Un trajet dans l'air : où l'on est à u (0 → 1) sur une courbe qui passe par ces points. */
const courbe = (u, ...p) => { const s = borne(u) * (p.length - 1), i = min(p.length - 2, floor(s)), f = s - i, a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)]; return b.map((x, n) => 0.5 * (2 * x + (c[n] - a[n]) * f + (2 * a[n] - 5 * x + 4 * c[n] - d[n]) * f * f + (3 * x - a[n] - 3 * c[n] + d[n]) * f * f * f)); };
/** Comme k, pour un point : k3(t, [0, [x, y, z]], …). */
const k3 = (t, ...c) => [0, 1, 2].map((i) => k(t, ...c.map(([a, p]) => [a, p[i]])));
const unite = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

export const ANIMATIONS = {
  coucou: { d: 3.4, f(t, P) {
    const w = k(t, [0, 0], [0.35, 1], [2.8, 1], [3.3, 0]), a = sin(t * 10.5) * k(t, [0.35, 0], [0.6, 1], [2.6, 1], [2.9, 0]);
    P.main('D', 4.1 + 0.85 * a, 13.3 - 0.25 * abs(a), 1.5, w); P.tete(0.02, 0.1 * w, -0.14 * w + 0.04 * a); P.corps(0, 0, 0.05 * w + 0.015 * a); P.bond(0.9 * vol(t, 0.05, 0.42)); P.accroupi(0.45 * bosse(t, 0.42, 0.75)); P.rire(k(t, [0.5, 0], [0.8, 0.5], [2.6, 0.5], [3, 0]));
  } },
  bisou: { d: 5, f(t, P) {
    for (const [c, s, t0] of [['D', 1, 0.1], ['G', -1, 2.1]]) { const u = t - t0; if (u < 0 || u > 2.3) continue;
      const w = k(u, [0, 0], [0.4, 1], [1.9, 1], [2.3, 0]), v = k(u, [0.72, 0], [1.12, 1]); P.main(c, s * (0.7 + 2.0 * v), 11.75 + 0.9 * sin(PI * v) - 0.5 * v, 3.35 + 2.6 * v, w);
      P.tete(0.1 * w - 0.16 * v * w, -s * 0.1 * w + s * 0.18 * v * w, s * 0.17 * v * w); P.corps(0.05 * w + 0.07 * v * w, s * 0.09 * v * w, 0); P.ecrase(-0.03 * bosse(u, 0.45, 0.8)); P.yeux(1 - 0.92 * k(u, [0.35, 0], [0.5, 1], [0.8, 1], [0.95, 0]));
      if (P.passe(u, 0.95, c)) P.eclat('coeur', 10, [s * 3, 12, 5], [3.5, 5, 6, s * 5, 3]); }
  } },
  saute: { d: 3.6, f(t, P) {
    // trois bonds : il se ramasse, pousse, vole, amortit ; entre deux bonds, il reste ramassé
    const C = 1.35, T = 0.95, a = 0.25, n = floor((t - a) / T), u = t - a - n * T; let b = 0.3;
    if (n < 0) P.accroupi(C * doux(t / a)); else if (n > 2) P.accroupi(C * (1 - doux((t - a - 3 * T) / 0.4)));
    else { const l = vol(u, 0.24, 0.82); P.accroupi(u < 0.24 ? pousse(u, 0.05, 0.24, C) : u > 0.82 ? C * sin((PI / 2) * (u - 0.82) / 0.13) : 0); P.bond((n === 1 ? 3.6 : 2.7) * l); P.replie(1.1 * l); P.ecrase(0.05 * l); b = k(u, [0, 0.3], [0.35, 1], [0.7, 1], [0.95, 0.3]); P.tete(-0.14 * l, 0, 0.09 * sin(u * 6.6)); if (P.passe(u, 0.5, n)) P.eclat('confetti', 16, [0, 15, 1], [7, 7, 4]); }
    const w = k(t, [0, 0], [0.3, 1], [3.05, 1], [3.55, 0]); P.main('D', 3.6 + 0.8 * b, 8.2 + 5.6 * b, 1.1, w); P.main('G', -3.6 - 0.8 * b, 8.2 + 5.6 * b, 1.1, w); P.rire(w); P.recule(k(t, [0, 0], [0.5, 0.5], [2.8, 0.5], [3.4, 0]));
  } },
  danse: { d: 7, f(t, P) {
    const w = k(t, [0, 0], [0.4, 1], [6.3, 1], [6.9, 0]), b = t * 2.1 * PI, s = sin(b), c = floor((t * 2.1) / 8) % 2; // quatre temps d'un côté, quatre de l'autre
    P.accroupi((0.3 + 0.45 * abs(sin(b))) * w); P.pas(1.0 * s * w, 0); P.corps(0.03 * sin(2 * b) * w, 0.32 * sin(b / 2) * w, -0.13 * s * w);
    const m = k(t, [2.4, 0], [2.9, 1], [4.1, 1], [4.6, 0]), n = 1 - m, h = 0.5 + 0.5 * s;      // les bras en l'air chacun leur tour, puis le moulinet devant le ventre
    P.main('D', 3.9 * n + (1.9 + 0.8 * cos(b)) * m, (8.4 + 5.4 * h) * n + (9.4 + 1.1 * s) * m, 1.6 * n + 3.4 * m, w); P.main('G', -3.9 * n + (-1.9 + 0.8 * cos(b)) * m, (13.8 - 5.4 * h) * n + (9.4 + 1.1 * s) * m, 1.6 * n + 3.4 * m, w); P.tete(0.06 * sin(2 * b) * w * n, 0.15 * sin(b / 2) * w, 0.16 * s * w);
    P.tourne(2 * PI * k(t, [4.6, 0], [5.6, 1])); P.rire(0.6 * w); if (P.chaque(t, 0.48) && t < 6.3) P.eclat('note', 2, [(c ? 1 : -1) * 3.5, 12, 1], [3, 6, 2]);
  } },
  calin: { d: 5.4, f(t, P) {
    const o = k(t, [0, 0], [0.5, 1], [1.2, 1], [1.7, 0]), f = k(t, [1.2, 0], [1.75, 1], [4.3, 1], [4.9, 0]), b = sin((t - 1.7) * 2.6) * f, w = k(t, [0, 0], [0.5, 1], [4.3, 1], [4.9, 0]), a = k(t, [1.1, 1], [1.75, 0]);
    P.main('D', 4.8 * a + (1 - a) * 0.75, 10.8 * a + (1 - a) * 9.3, 2.4 * a + (1 - a) * 3.9, w); P.main('G', -4.8 * a - (1 - a) * 0.75, 10.8 * a + (1 - a) * 8.6, 2.4 * a + (1 - a) * 3.5, w);
    P.avance(6.5 * k(t, [0.35, 0], [1.3, 1], [4.4, 1], [5.2, 0])); P.marche(t * 9, 0.5 * (k(t, [0.35, 0], [0.5, 1], [1.2, 1], [1.35, 0]) + k(t, [4.4, 0], [4.6, 1], [5, 1], [5.2, 0]))); P.corps(0.12 * f, 0.03 * b, 0.07 * b); P.tete(0.13 * f - 0.08 * o, 0, 0.24 * f + 0.05 * b); P.ecrase(-0.045 * bosse(t, 1.7, 2.3) - 0.035 * bosse(t, 2.9, 3.5)); P.yeux(1 - 0.93 * k(t, [1.7, 0], [1.95, 1], [4.2, 1], [4.45, 0]));
    if (P.chaque(t, 0.42) && t > 1.8 && t < 4.2) { const c = sin(t * 7.5) > 0 ? 1 : -1; P.eclat('coeur', 2, [c * 3.6, 11, 3], [2, 5, 2, c * 2.5, 0]); };
  } },
  super: { d: 6.8, f(t, P) {
    // il plie les genoux, décolle, fait un tour en l'air, la cape derrière lui, et se pose les mains sur les hanches
    const v = k(t, [0.75, 0], [1.25, 1], [4.6, 1], [5.05, 0]), a = 2 * PI * k(t, [1.05, 0], [2.9, 0.5], [4.75, 1]), R = 5.6;
    P.accroupi(1.5 * bosse(t, 0.05, 0.75) + 1.35 * bosse(t, 5.02, 5.5)); P.ecrase(0.07 * v - 0.1 * bosse(t, 5.05, 5.4));
    P.vole(v, [R * sin(a), 3.9 + 1.2 * sin(a * 2), -2.4 * (1 - cos(a))], [cos(a), 0.15 * cos(a * 2) + 0.4 * k(t, [0.9, 1], [1.5, 0]), -0.42 * sin(a)], -0.4 * k(t, [1.2, 0], [1.7, 1], [4.2, 1], [4.6, 0]));
    const p = k(t, [0.55, 0], [0.9, 1], [4.8, 1], [5.2, 0]), h = k(t, [5.1, 0], [5.5, 1], [6.3, 1], [6.8, 0]);
    if (h > 0) { P.main('D', 2.5, 7.5, 0.7, h, [1, 0, -0.4]); P.main('G', -2.5, 7.5, 0.7, h, [-1, 0, -0.4]); P.tete(-0.1 * h, 0, 0); P.corps(-0.05 * h, 0, 0); } else { P.main('D', 2.1, 14.9, 2.3, p); P.main('G', -2.2, 6.9, 0.2, p); }
    P.tete(-0.75 * v, 0, 0); P.recule(k(t, [0.6, 0], [1.4, 0.6], [4.6, 0.6], [5.4, 0])); if (P.passe(t, 5.12)) P.eclat('etoile', 14, [0, 1, 2], [9, 7, 5]); if (P.chaque(t, 0.16) && v > 0.9) P.eclat('etoile', 1, null, [1.5, 1.5, 1.5]);
  } },
  tourne: { d: 4.4, f(t, P) {
    const w = k(t, [0, 0], [0.4, 1], [2.7, 1], [3.1, 0]), e = k(t, [2.6, 0], [3, 1], [3.7, 1], [4.3, 0]), x = borne((t - 0.45) / 2.2), g = x * x * (3 - 2 * x);
    P.tourne(-0.35 * bosse(t, 0.05, 0.5) + 6 * PI * g); P.main('D', 4.6, 10.6, 0.6, w); P.main('G', -4.6, 10.6, 0.6, w); P.accroupi(0.5 * bosse(t, 0.05, 0.5)); P.pointe(0.5 * bosse(t, 0.4, 2.7)); P.corps(0.05 * sin(t * 9) * e, 0, 0.13 * sin(t * 6.5) * e); P.tete(0.16 * sin(t * 6.5) * e, 0, 0.18 * cos(t * 6.5) * e);
    if (P.passe(t, 2.75)) P.eclat('etoile', 10, [0, 15.5, 0], [6, 4, 6]);
  } },
  bravo: { d: 4, f(t, P) {
    const w = k(t, [0, 0], [0.3, 1], [3.5, 1], [3.95, 0]), b = t * 3.4, x = b - floor(b), o = 0.3 + 2.5 * (x < 0.35 ? 1 - doux(x / 0.35) : doux((x - 0.35) / 0.65));
    P.main('D', o, 10.4 + 0.3 * o, 3.4, w); P.main('G', -o, 10.4 + 0.3 * o, 3.4, w); P.bond(0.5 * abs(sin(b * PI)) * w); P.tete(-0.06 * w, 0.1 * sin(t * 3) * w, 0.12 * sin(b * PI) * w); P.corps(0, 0, 0.03 * sin(b * PI) * w); P.rire(0.8 * w); if (P.passe(x, 0.35, floor(b)) && t < 3.5) for (const c of [-1, 1]) P.eclat('etoile', 2, [c * 3, 11.5, 3], [2, 6, 2, c * 5, 0]);
  } },
  cache: { d: 5.5, f(t, P) {
    for (const [t0, fin, h] of [[0, 2.1, 1.3], [2.98, 4.5, 2.1]]) { const u = t - t0, F = fin - t0; if (u < 0 || u > F + 0.85) continue;
      const c = k(u, [0, 0], [0.35, 1], [F - 0.12, 1], [F + 0.1, 0]), o = k(u, [F - 0.12, 0], [F + 0.1, 1], [F + 0.45, 1], [F + 0.85, 0]), m = k(u, [F - 0.12, 0], [F + 0.14, 1]), n = 1 - m, w = k(u, [0, 0], [0.35, 1], [F + 0.45, 1], [F + 0.85, 0]);
      P.main('D', 1.35 * n + 4.3 * m, 13.25, 3.1 * n + 2.2 * m, w, [0.8, -0.6, 0.2]); P.main('G', -1.35 * n - 4.3 * m, 13.25, 3.1 * n + 2.2 * m, w, [-0.8, -0.6, 0.2]);
      P.tete(0.16 * c - 0.1 * o, 0.05 * sin(u * 7) * c, 0.05 * sin(u * 5) * c); P.accroupi(0.55 * c + 0.4 * bosse(u, F + 0.45, F + 0.7)); P.bond(h * vol(u, F - 0.05, F + 0.48)); P.replie(0.5 * vol(u, F - 0.05, F + 0.48)); P.yeux(1 + 0.45 * o); if (P.passe(u, F + 0.05, t0)) P.eclat('etoile', 10, [0, 13.5, 3], [8, 5, 4]); }
  } },
  galipette: { d: 4, f(t, P) {
    // un vrai saut périlleux : il prend son élan, tourne en boule, retombe et salue
    const r = k(t, [0.62, 0], [1.5, 1]), g = k(t, [0.5, 0], [0.75, 1], [1.3, 1], [1.6, 0]), w = k(t, [1.75, 0], [2.1, 1], [3.3, 1], [3.8, 0]), e = k(t, [0, 0], [0.4, 1], [0.8, 1], [1, 0]);
    P.accroupi((t < 0.5 ? pousse(t, 0.34, 0.5, 1.8 * doux((t - 0.02) / 0.3)) : 0) + 1.7 * bosse(t, 1.56, 2.05)); P.ecrase(0.07 * vol(t, 0.5, 0.9) - 0.12 * bosse(t, 1.52, 1.85)); P.bond(6.4 * vol(t, 0.5, 1.58)); P.replie(1.25 * g); P.roule(2 * PI * r); P.recule(k(t, [0.1, 0], [0.6, 0.55], [1.6, 0.55], [2.4, 0])); P.tete(0.4 * g, 0, 0);
    if (w > 0) { P.main('D', 4.5, 13.9, 1, w); P.main('G', -4.5, 13.9, 1, w); P.tete(-0.1 * w, 0, 0.1 * sin(t * 8) * w); } else { const m = k(t, [0.42, 0], [0.75, 1]), n = 1 - m, x = 3.6 * n + 1.7 * m + 1.3 * sin(PI * m), y = 7 * n + 7.4 * m, z = -1.6 * n + 3.6 * m, v = max(e, g, m * k(t, [1.3, 1], [1.7, 0])); P.main('D', x, y, z, v, [1, 0.7 * n - 0.4 * m, 0.2 * n - 0.4 * m]); P.main('G', -x, y, z, v, [-1, 0.7 * n - 0.4 * m, 0.2 * n - 0.4 * m]); }
    P.bond(0.9 * vol(t, 2.0, 2.4)); if (P.passe(t, 1.6)) P.eclat('confetti', 30, [0, 9, 2], [10, 11, 5]); P.rire(w);
  } },
  rigole: { d: 4.2, f(t, P) {
    const w = k(t, [0, 0], [0.4, 1], [3.5, 1], [4.1, 0]), h = sin(t * 17) * w * (0.6 + 0.4 * sin(t * 2.3)), p = k(t, [0.5, 0], [1.2, 1], [2, 0.3], [2.8, 1], [3.5, 0]);
    P.main('D', 1.35, 7.5 + 0.12 * h, 3, w, [1, -0.2, -0.1]); P.main('G', -1.35, 7.1 - 0.12 * h, 3, w, [-1, -0.2, -0.1]); P.bond(0.3 * abs(h)); P.accroupi(0.35 * w + 0.5 * (w - p)); P.corps(-0.17 * p + 0.2 * (w - p) + 0.025 * h, 0, 0.09 * sin(t * 4) * w); P.tete(-0.34 * p + 0.15 * (w - p) + 0.07 * h, 0, 0.2 * sin(t * 4) * w); P.ecrase(0.03 * h); P.rire(w);
  } },
  dodo: { d: 1e9, f(t, P) {
    // il bâille, s'étire, s'assied, et sa tête tombe doucement
    const y = k(t, [0.1, 0], [0.7, 1], [1.5, 1], [2, 0]), e = k(t, [1.6, 0], [2.2, 1], [2.7, 1], [3.3, 0]), a = k(t, [3, 0], [4.1, 1]), d = k(t, [3.9, 0], [6.2, 1]), s = sin(t * 1.5) * d;
    const m = k(t, [1.45, 0], [2.2, 1]), n = 1 - m; P.main('D', 0.6 * n + 4.4 * m + 1.2 * sin(PI * m), 12 * n + 14 * m, 3.5 * n + 0.6 * m + 0.8 * sin(PI * m), k(t, [0.1, 0], [0.7, 1], [2.7, 1], [3.3, 0])); P.main('G', -4.4, 14, 0.6, e); P.tete(-0.24 * y - 0.12 * e + (0.46 + 0.025 * s) * d, 0.08 * d, 0.05 * y + 0.24 * d); P.yeux(1 - 0.94 * max(k(t, [0.4, 0], [0.8, 1], [1.4, 1], [1.8, 0]), k(t, [3, 0], [3.6, 0.45], [4.6, 0.45], [5.2, 1]))); P.assis(a); P.corps(0.05 * s * 0.4 - 0.05 * a, 0, 0.05 * d); P.souffle(s); P.nuit(k(t, [2.6, 0], [6.4, 1])); if (P.chaque(t, 1.9) && t > 5) P.eclat('z', 1, [2.2, 13, 1.5], [0.6, 3.2, 0.3]);
  } },
  reveil: { d: 2.4, f(t, P) { P.nuit(1 - k(t, [0, 0], [1.6, 1])); const e = k(t, [0.2, 0], [0.9, 1], [1.4, 1], [2.2, 0]); P.assis(1 - k(t, [0, 0], [0.7, 1])); P.main('D', 4.4, 14, 0.6, e); P.main('G', -4.4, 14, 0.6, e); P.tete(-0.16 * e + 0.4 * (1 - k(t, [0, 0], [0.5, 1])), 0, 0.1 * sin(t * 5) * e); P.yeux(k(t, [0, 0.06], [0.5, 0.5], [0.8, 1])); P.ecrase(0.04 * e); } },
  tombe: { d: 3.6, f(t, P) { const e = k(t, [2.5, 0], [2.9, 1], [3.2, 1], [3.6, 0]); P.chute(k(t, [0, 0], [0.4, 1], [2.1, 1], [2.7, 0])); P.yeux(1 - 0.9 * k(t, [0.2, 0], [0.4, 1], [1.4, 1], [1.7, 0])); if (P.passe(t, 0.5)) P.eclat('etoile', 9, [0, 4, 6], [7, 6, 5]); P.tete(0, 0.35 * sin(t * 16) * e, 0); } },
};
Object.assign(ANIMATIONS, {
  // il cueille une branche d'eucalyptus (ou prend du miel), la mange feuille par feuille, en propose, et finit
  mange: { d: 12.6, f(t, P) {
    const eu = P.aime === 'eucalyptus', A = eu ? [4.0, 12.8, 1.7] : [4.45, 7.7, 1.7], L = eu ? 3.9 : 3.0, m = k(t, [0, 0], [1, 1], [11.2, 1], [12.4, 0]), bouche = [0.15, 11.45, 3.15];
    const e = k(t, [3.35, 0], [3.5, 0.13], [3.95, 0.13], [4.1, 0.27], [4.55, 0.27], [4.7, 0.4], [9.25, 0.4], [9.4, 0.58], [9.85, 0.58], [10, 0.78], [10.4, 0.78], [10.6, 1]), reste = eu ? L * (1 - 0.9 * e) + 0.35 : L, B = [bouche[0] + 0.86 * reste, bouche[1] - 0.46 * reste, bouche[2] + 0.12 * reste];
    const main = k3(t, [0.9, [3.9, 7.5, 1]], [1.8, A], [2.15, A], [2.5, eu ? [4.3, 10.6, 2.4] : [4.2, 9.6, 2.4]], [3.2, B], [4.9, B], [5.5, [3.7, 8.6, 3]], [6.9, [3.7, 8.6, 3]], [7.5, [2.3, 9.6, 4.5]], [8.5, [2.3, 9.6, 4.5]], [9.15, B], [10.7, B], [11.3, [3.6, 8.4, 2]]);
    const vers = unite(k3(t, [2.0, eu ? [0.15, -1, 0.1] : [0.5, -1, -0.15]], [2.6, eu ? [0.3, 0.6, 0.6] : [0.1, 0.9, 0.2]], [3.2, [-0.86, 0.46, -0.12]], [4.9, [-0.86, 0.46, -0.12]], [5.5, [0.25, 0.95, 0.25]], [6.9, [0.25, 0.95, 0.25]], [7.5, [-0.05, 0.75, 0.62]], [8.5, [-0.05, 0.75, 0.62]], [9.15, [-0.86, 0.46, -0.12]])), w = k(t, [0.9, 0], [1.6, 1], [10.9, 1], [11.6, 0]), pied = eu ? k(t, [1.1, 0], [1.7, 1], [2.1, 1], [2.4, 0]) : 0;
    P.monde(m, eu ? k(t, [1.85, 0], [2.1, 1], [2.14, 0]) : 0); P.gouter(k(t, [2.0, 0], [2.08, 1], [10.55, 1], [10.75, 0]), vers, e); P.main('D', ...main, w, [1, -0.7, -0.2]); P.recule(0.5 * m); P.cadre(1.6 * m); P.pointe(0.85 * pied); P.bond(0.35 * pied);
    const lui = k(t, [0.3, 0], [0.8, 1], [2.2, 1], [2.7, 0]), mord = [3.35, 3.95, 4.55, 9.25, 9.85, 10.4].reduce((a, x) => a + bosse(t, x - 0.12, x + 0.22), 0), mm = k(t, [4.9, 0], [5.4, 1], [6.8, 1], [7.2, 0]), offre = k(t, [7, 0], [7.5, 1], [8.5, 1], [9, 0]);
    P.tete((eu ? -0.3 : 0.22) * lui + 0.12 * mord - 0.06 * mm + 0.05 * offre, 0.5 * lui - 0.12 * offre, 0.1 * mm * sin(t * 3) - 0.16 * offre); P.corps(0.05 * mord + 0.12 * offre, 0.1 * lui, 0.05 * mm * sin(t * 3)); P.ecrase(-0.025 * mord); P.mache(k(t, [3.5, 0], [3.7, 1], [6.6, 1], [6.9, 0], [9.4, 0], [9.6, 1], [11.6, 1], [12, 0])); P.yeux(1 - 0.92 * mm); P.rire(0.5 * k(t, [3.3, 0], [3.6, 1], [11, 1], [11.6, 0]) + 0.5 * offre);
    P.main('G', -0.5 + 0.75 * cos(t * 5), 7.6 + 0.65 * sin(t * 5), 3.2, max(mm, k(t, [10.7, 0], [11.1, 1], [11.9, 1], [12.4, 0])), [-1, -0.2, -0.1]); P.avance(1.6 * offre);
    [3.4, 4, 4.6, 9.3, 9.9, 10.5].forEach((x, i) => { if (P.passe(t, x, i)) P.eclat(eu ? 'feuille' : 'goutte', 5, [0.8, 11.2, 4], [2.2, 2.5, 1.5]); }); if (eu && P.passe(t, 2.12)) P.eclat('feuille', 14, [4.3, 13.6, 1.7], [3.5, 1.5, 3]); if (P.chaque(t, 0.55) && mm > 0.7) { const c = sin(t * 9) > 0 ? 1 : -1; P.eclat('coeur', 1, [c * 3.4, 12, 2], [1, 5, 1, c * 1.5, 0]); } if (P.passe(t, 11.1)) P.eclat('coeur', 8, [0, 15, 1], [6, 5, 3]);
  } },
  // la mer monte, la vague le soulève : il descend, remonte la vague, s'envole avec sa planche, et salue
  surf: { d: 13, f(t, P) {
    const m = k(t, [0.5, 0], [1.9, 1], [11.4, 1], [12.8, 0]), v = k(t, [1.7, 0], [3.4, 1], [9.8, 1], [11.4, 0]), w = k(t, [0.7, 0], [1.2, 1], [12, 1], [12.6, 0]), z = k(t, [1.7, 0], [3.2, -0.3], [4.7, -2.9], [5.6, -0.7], [6.7, -3.0], [7.8, -0.9], [9.6, -1.6], [11.4, 0]), x = 1.3 * sin(t * 0.7 - 1) * v;
    const a = vol(t, 6.75, 7.8), H = P.houle(x, z, v), pente = (P.houle(x, z - 0.5, v) - P.houle(x, z + 0.5, v)), g = w * min(1, m * 1.4), monte = k(t, [3.8, 0], [4.3, 1], [4.8, 0], [6.1, 0], [6.6, 1], [7, 0]), des = k(t, [4.8, 0], [5.2, 1], [5.7, 0]);
    P.mer(m, v); P.surf(w, g * (H + 0.45) + 4.0 * a, g * Math.atan(max(0, pente)) * 0.55 * (1 - 0.7 * a), g * (0.09 * sin(t * 2.1) + 0.05 + 0.2 * monte - 0.12 * des)); P.avance(z * g); P.cote(x * g); P.tourne(2 * PI * k(t, [6.8, 0], [7.72, 1])); P.recule(0.55 * m + 0.45 * k(t, [6, 0], [7, 1], [7.4, 1], [8.6, 0])); P.cadre(-0.3 * m);
    const s = k(t, [1, 0], [1.5, 1], [11.4, 1], [12.2, 0]), joie = k(t, [8.2, 0], [8.7, 1], [10.2, 1], [10.8, 0]); P.lunettes(k(t, [0.35, 0], [0.5, 1], [12.1, 1], [12.2, 0]));
    { const b = 0.7 * sin(t * 2.7) + 0.4 * sin(t * 4.3), q = t < 6 ? k(t, [0.7, 1], [1.35, 0]) : k(t, [11.5, 0], [12.05, 1]), n = 1 - q, w1 = k(t, [0.05, 0], [0.4, 1], [12.3, 1], [12.75, 0]); P.main('D', 4.5 * n + 2.6 * q, (10.7 + b + 3.1 * joie) * n + 13.1 * q, (1.7 - 0.6 * joie) * n + 2.9 * q, w1); P.main('G', -4.4 * n - 2.6 * q, (10.9 - b + 2.9 * joie - 3 * monte) * n + 13.1 * q, (1.4 - 0.4 * joie - 2.4 * monte) * n + 2.9 * q, w1); }      // les mains aux lunettes, puis en balancier
    P.ecart(1.15 * s); P.accroupi(s * (1.0 + 0.55 * monte + 0.35 * des + 0.12 * sin(t * 5) - 0.45 * joie) + 0.5 * bosse(t, 7.75, 8.2) - 0.3 * a); P.corps(-0.05 * s - 0.1 * monte, 0.22 * s * (1 - joie), -0.07 * s * sin(t * 2.1) - 0.12 * monte); P.tete(-0.05 * joie, 0.32 * s * (1 - joie), 0.08 * sin(t * 2.4) * s + 0.1 * joie * sin(t * 7)); P.rire(joie);
    if (P.chaque(t, 0.055) && v > 0.35 && m > 0.6 && a < 0.05) P.eclat('eau', 2, [-5.2, -0.1, 0.3], [2.5, 7 + 5 * (monte + des), 2, -8, 1.5]); if (P.passe(t, 7.8)) P.eclat('eau', 34, [0, -0.2, 0.8], [11, 11, 5]); if (P.passe(t, 6.75)) P.eclat('eau', 14, [-3, -0.3, 0], [5, 9, 3]); if (P.passe(t, 8.6)) P.eclat('etoile', 10, [0, 15, 0], [8, 5, 3]);
  } },
  // il arme, il lance, il suit des yeux… et il le rattrape
  boomerang: { d: 9.4, f(t, P) {
    const T0 = 1.72, T1 = 6.1, u = (t - T0) / (T1 - T0), M0 = [1.4, 12.2, 4.6], M1 = [0.2, 11.4, 4.9], p = courbe(u, M0, [13, 14.5, -1], [15, 18, -17], [2, 19.5, -28], [-14, 17.5, -18], [-14.5, 14.5, -2], M1), l = t < T0 ? 0 : k(t, [T0, 0], [T0 + 0.1, 1], [T1 - 0.06, 1], [T1 + 0.05, 0]);
    const w = k(t, [0.1, 0], [0.5, 1], [8.7, 1], [9.2, 0]), arme = k(t, [0.7, 0], [1.35, 1], [1.5, 1], [1.72, 0]), lance = k(t, [1.5, 0], [1.74, 1], [2.1, 1], [2.6, 0]), vise = k(t, [2.4, 0], [2.9, 1], [5, 1], [5.4, 0]), tend = k(t, [5.2, 0], [5.7, 1], [6.5, 1], [6.9, 0]), joie = k(t, [6.6, 0], [7, 1], [8.3, 1], [8.8, 0]);
    P.boomerang(k(t, [0.1, 0], [0.4, 1], [8.8, 1], [9.2, 0]), l, p, t < T0 ? 0.4 : -21 * (min(t, T1) - T0), -0.5 - 0.7 * sin(PI * borne(u)));
    P.main('D', ...k3(t, [0.1, [3.4, 9.6, 3]], [0.7, [2.7, 10.4, 3.6]], [1.35, [4.0, 12.6, -2.4]], [1.5, [4.0, 12.6, -2.4]], [1.74, M0], [2.1, [0.4, 9.6, 4.4]], [2.8, [4, 8, 1]], [5.2, [4, 8, 1]], [5.7, [1.5, 11.2, 4.4]], [6.15, M1], [6.5, [1, 10.2, 3.9]], [7, [3.9, 14.2, 1]], [8.3, [3.9, 14.2, 1]], [8.9, [3.6, 9, 2]]), w * (1 - 0.6 * k(t, [2.3, 0], [2.8, 1], [5.1, 1], [5.5, 0])), k(t, [0.7, 0], [1.3, 1], [1.5, 1], [1.8, 0]) > 0.5 ? [1, 0.4, -0.4] : undefined);
    P.main('G', ...k3(t, [1, [-3.9, 9.6, 2.4]], [1.75, [-3.9, 8, -1]], [2.4, [-3.6, 9, 2]], [2.9, [-1.6, 14.0, 2.9]], [5, [-1.6, 14.0, 2.9]], [5.6, [-1.3, 11.2, 4.5]], [6.5, [-1, 10.2, 3.9]], [7, [-3.9, 14, 1]], [8.3, [-3.9, 14, 1]]), k(t, [0.8, 0], [1.2, 1], [8.3, 1], [8.8, 0]), [-1, -0.5, 0.1]);
    const s = borne(u), suit = k(t, [1.74, 0], [2, 1], [5.9, 1], [6.3, 0]); P.tete(-0.12 * suit * sin(PI * s) + 0.04 * suit, (0.75 * cos(PI * min(1, s * 1.05))) * suit, 0.06 * suit - 0.1 * arme); P.corps(-0.12 * arme + 0.24 * lance + 0.05 * tend, 0.6 * arme - 0.55 * lance + 0.2 * cos(PI * s) * vise, 0.08 * arme - 0.08 * lance); P.accroupi(0.8 * arme * (1 - lance) + 0.35 * lance + 0.75 * bosse(t, 5.95, 6.5) + 0.25 * abs(sin(t * 6.5)) * k(t, [3.8, 0], [4.2, 1], [5.2, 1], [5.6, 0])); P.pas(-0.35 * arme + 0.4 * lance, -0.3 * arme + 0.5 * lance - 0.5 * bosse(t, 6.05, 6.6));
    P.bond(1.7 * vol(t, 6.95, 7.4) + 1.4 * vol(t, 7.5, 7.92)); P.rire(joie); P.recule(k(t, [0.3, 0], [1.6, 0.55], [6, 0.55], [7.2, 0.15], [9, 0])); if (P.passe(t, 6.12)) P.eclat('etoile', 9, [0.4, 11.6, 5], [8, 5, 3]); if (P.passe(t, 7.1)) P.eclat('confetti', 20, [0, 15, 1], [8, 7, 4]);
  } },
  // un ami arrive en bondissant : on se dit bonjour, on saute ensemble, un bisou sur le nez, et au revoir
  copain: { d: 11, f(t, P) {
    const la = k(t, [0.2, 0], [1.4, 1], [9.2, 1], [10.6, 0]), hop = [3.3, 4.15, 5.0], bi = k(t, [5.9, 0], [6.5, 1], [6.95, 1], [7.4, 0]), av = k(t, [8.1, 0], [8.4, 1], [9.7, 1], [10.1, 0]), g = k(t, [0.6, 0], [1, 1], [2.6, 1], [3, 0]), x = borne((t - 7.6) / 2.6);
    P.copain(k(t, [0, 0], [0.05, 1], [10.6, 1], [10.75, 0]), t); P.cote(2.5 * la - 0.5 * bi); P.marche(t * 10, 0.45 * (k(t, [0.2, 0], [0.4, 1], [1.2, 1], [1.4, 0]) + k(t, [9.2, 0], [9.4, 1], [10.4, 1], [10.6, 0]))); P.cadre(-1.3 * k(t, [0.2, 0], [1.4, 1], [7.8, 1], [9, 0])); P.recule(0.62 * k(t, [0, 0], [1.2, 1], [9.4, 1], [10.8, 0]));
    let b = 0; hop.forEach((h, i) => { const u = t - h; if (u < 0 || u >= 0.85) return; const l = vol(u, 0.17, 0.75); P.bond(2.9 * l); P.replie(0.9 * l); P.ecrase(0.05 * l); P.accroupi(u < 0.17 ? pousse(u, 0.03, 0.17, 1.2) : u > 0.75 ? 1.2 * sin((PI / 2) * (u - 0.75) / 0.1) : 0); b = l; if (P.passe(u, 0.45, i)) P.eclat('confetti', 14, [-3.5, 15, 1], [9, 7, 4]); }); P.accroupi(1.2 * (t < 3.3 ? doux((t - 3.05) / 0.25) : t > 5.85 ? 1 - doux((t - 5.85) / 0.4) : 0));
    const y = sin(t * 10.5), s = k(t, [3, 0], [3.3, 1], [5.8, 1], [6.1, 0]); P.main('G', ...(t < 3 ? [-4.2 - 0.8 * y, 13.3, 1.5] : [-3.7, 8.6 + 5.4 * b, 1.1]), max(g, s)); P.main('D', ...(t > 7 ? [4.2 + 0.8 * y, 13.3, 1.5] : [3.7, 8.6 + 5.4 * b, 1.1]), max(av, s));
    P.tete(0.05 * bi, -0.62 * k(t, [0.3, 0], [0.8, 1], [2.9, 1], [3.2, 0.45], [5.8, 0.45], [6.2, 1], [7.6, 1], [8.6, 0]) + 0.75 * x * k(t, [8.2, 0], [8.8, 1], [9.9, 1], [10.5, 0]), 0.1 * g + 0.12 * bi); P.corps(0.03 * bi, -0.32 * bi, 0.13 * bi); P.rire(max(s, av)); P.yeux(1 - 0.92 * bi); if (P.passe(t, 6.6)) P.eclat('coeur', 9, [-3.4, 13.2, 3], [4, 6, 2]);
  } },
  // il ajuste ce qu'il vient de mettre, et prend la pose
  style: { d: 3.6, f(t, P) {
    const m = k(t, [0, 0], [0.35, 1], [0.95, 1], [1.35, 0]), h = k(t, [1.05, 0], [1.5, 1], [3, 1], [3.5, 0]), n = 1 - k(t, [1.0, 0], [1.4, 1]); P.main('D', 2.9 * n + 2.6 * (1 - n), 13.5 * n + 7.5 * (1 - n), 2.3 * n + 0.7 * (1 - n), max(m, h), [1, -0.5 * n, -0.3]); P.main('G', -2.9 * n - 2.6 * (1 - n), 13.5 * n + 7.5 * (1 - n), 2.3 * n + 0.7 * (1 - n), max(m, h), [-1, -0.5 * n, -0.3]);
    P.tete(0.08 * m - 0.05 * h + 0.09 * h * max(0, sin((t - 1.5) * 6)), 0.32 * h * sin((t - 1.4) * 2.6), 0.12 * h * sin((t - 1.4) * 1.9)); P.corps(0, 0.12 * h * sin((t - 1.4) * 2.2), 0); P.accroupi(0.25 * bosse(t, 0.3, 0.7)); if (P.passe(t, 1.6)) { P.eclat('etoile', 3, [3.2, 14.6, 2.4], [2, 3, 1, 2, 0]); P.eclat('etoile', 3, [-3.2, 14.6, 2.4], [2, 3, 1, -2, 0]); }
  } },
});
/** Ce qu'il peut porter : on le met, on l'enlève. */
export const HABITS = [['lunettes', '🕶️', 'Lunettes'], ['casquette', '🧢', 'Casquette'], ['chapeau', '🤠', 'Chapeau']];
/** Par familles, quatre dans chacune : ce qu'on choisit d'abord. La même liste que Views/DoudouView.cs. */
export const FAMILLES = [['Tendresse', 'calin', ['coucou', 'bisou', 'calin', 'dodo']], ['Aventure', 'surf', ['mange', 'surf', 'boomerang', 'copain']], ['Il bouge', 'danse', ['danse', 'tourne', 'galipette', 'super']], ['Il rigole', 'saute', ['saute', 'bravo', 'cache', 'rigole']], ["Il s'habille", 'lunettes', ['lunettes', 'casquette', 'chapeau', 'tout']]];
/** Dans l'ordre du spectacle. */
export const LISTE = [['coucou', '👋', 'Coucou'], ['bisou', '😘', 'Bisou'], ['mange', '😋', 'Miam'], ['calin', '🤗', 'Câlin'], ['surf', '🏄', 'Surf'], ['boomerang', '🪃', 'Boomerang'], ['copain', '🦘', 'Le copain'], ['super', '🦸', 'Super-doudou'], ['saute', '🤸', 'Youpi'], ['danse', '🎵', 'Danse'], ['tourne', '🌀', 'Tourne'], ['bravo', '👏', 'Bravo'], ['cache', '🙈', 'Coucou-caché'], ['galipette', '🎪', 'Galipette'], ['rigole', '😂', 'Rigole'], ['dodo', '😴', 'Dodo']];

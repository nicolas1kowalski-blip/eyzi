// 🎬 CE QUE SAIT FAIRE LE DOUDOU. Chaque animation dit, à l'instant t, où vont les mains, la tête, les pieds et le corps ; le
// moteur s'occupe du reste (les coudes, l'élan, la cape, le poil). Les positions sont celles du doudou debout : le sol à 0, le
// ventre vers 7, la bouche vers 12, le haut de la tête vers 15 ; x vers la droite de l'écran, z vers nous.
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (x) => { x = borne(x); return x * x * (3 - 2 * x); }, { sin, cos, abs, PI, max, min, floor } = Math;
/** Passe en douceur d'une valeur à l'autre : k(t, [0, 0], [0.5, 1], [2, 1], [2.5, 0]). */
export const k = (t, ...c) => { if (t <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (t < c[i][0]) return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * doux((t - c[i - 1][0]) / (c[i][0] - c[i - 1][0])); return c[c.length - 1][1]; };
const bosse = (t, a, b) => (t > a && t < b ? sin((PI * (t - a)) / (b - a)) : 0), vol = (t, a, b) => { const x = (t - a) / (b - a); return x > 0 && x < 1 ? 4 * x * (1 - x) : 0; };

/** Il était ramassé de c ; il pousse sur ses pieds entre a et b, de plus en plus vite, et décolle. */
const pousse = (t, a, b, c) => { const x = borne((t - a) / (b - a)); return c * (1 - x * x); };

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
    const m = k(t, [1.45, 0], [2.2, 1]), n = 1 - m; P.main('D', 0.6 * n + 4.4 * m + 1.2 * sin(PI * m), 12 * n + 14 * m, 3.5 * n + 0.6 * m + 0.8 * sin(PI * m), k(t, [0.1, 0], [0.7, 1], [2.7, 1], [3.3, 0])); P.main('G', -4.4, 14, 0.6, e); P.tete(-0.24 * y - 0.12 * e + (0.46 + 0.025 * s) * d, 0.08 * d, 0.05 * y + 0.24 * d); P.yeux(1 - 0.94 * max(k(t, [0.4, 0], [0.8, 1], [1.4, 1], [1.8, 0]), k(t, [3, 0], [3.6, 0.45], [4.6, 0.45], [5.2, 1]))); P.assis(a); P.corps(0.05 * s * 0.4 - 0.05 * a, 0, 0.05 * d); P.souffle(s); if (P.chaque(t, 1.9) && t > 5) P.eclat('z', 1, [2.2, 13, 1.5], [0.6, 3.2, 0.3]);
  } },
  reveil: { d: 2.4, f(t, P) { const e = k(t, [0.2, 0], [0.9, 1], [1.4, 1], [2.2, 0]); P.assis(1 - k(t, [0, 0], [0.7, 1])); P.main('D', 4.4, 14, 0.6, e); P.main('G', -4.4, 14, 0.6, e); P.tete(-0.16 * e + 0.4 * (1 - k(t, [0, 0], [0.5, 1])), 0, 0.1 * sin(t * 5) * e); P.yeux(k(t, [0, 0.06], [0.5, 0.5], [0.8, 1])); P.ecrase(0.04 * e); } },
  tombe: { d: 3.6, f(t, P) { const e = k(t, [2.5, 0], [2.9, 1], [3.2, 1], [3.6, 0]); P.chute(k(t, [0, 0], [0.4, 1], [2.1, 1], [2.7, 0])); P.yeux(1 - 0.9 * k(t, [0.2, 0], [0.4, 1], [1.4, 1], [1.7, 0])); if (P.passe(t, 0.5)) P.eclat('etoile', 9, [0, 4, 6], [7, 6, 5]); P.tete(0, 0.35 * sin(t * 16) * e, 0); } },
};
/** Dans l'ordre où on les propose. */
export const LISTE = [['coucou', '👋', 'Coucou'], ['bisou', '😘', 'Bisou'], ['saute', '🤸', 'Youpi'], ['danse', '🎵', 'Danse'], ['calin', '🤗', 'Câlin'], ['super', '🦸', 'Super-doudou'], ['tourne', '🌀', 'Tourne'], ['bravo', '👏', 'Bravo'], ['cache', '🙈', 'Coucou-caché'], ['galipette', '🎪', 'Galipette'], ['rigole', '😂', 'Rigole'], ['dodo', '😴', 'Dodo']];

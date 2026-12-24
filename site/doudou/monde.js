// 🌏 SON MONDE : le pays derrière lui, la mer quand il surfe, la nuit quand il dort, et ce qu'il aime manger. Chaque doudou dit
// dans son fichier d'où il vient (« pays ») et ce qu'il aime (« aime ») : l'Australie et l'eucalyptus, qu'il cueille sur l'arbre
// et mange feuille par feuille ; ou la forêt et le miel, pris dans un pot, sous l'œil d'une abeille.
// Le lointain est peint, flou comme derrière un vrai jouet qu'on photographie : c'est lui qu'on regarde.
import { THREE } from './three-lib.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); }, HAUT = V(0, 1, 0);
const hasard = (g) => () => { g |= 0; g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Où il va le chercher, et ce qu'il tient : la main monte à la branche, ou descend au pot. */
export const GOUTERS = { eucalyptus: { prise: [4.0, 12.8, 1.7], long: 3.9, fond: true, miettes: 'feuille' }, miel: { prise: [4.45, 8.0, 1.7], long: 3.0, fond: false, miettes: 'goutte' } };

const toile = (l, h, dessine) => { const c = document.createElement('canvas'); c.width = l; c.height = h; dessine(c.getContext('2d'), l, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
/** Un tube qui suit une courbe et s'affine. */
function tube(pts, r0, r1, seg = 24, cotes = 10) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), f = c.computeFrenetFrames(seg, false), pos = [], uv = [], idx = [], nor = [];
  for (let i = 0; i <= seg; i++) { const p = c.getPointAt(i / seg), r = r0 + (r1 - r0) * Math.pow(i / seg, 0.8); for (let j = 0; j <= cotes; j++) { const a = (j / cotes) * Math.PI * 2, n = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a)); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(j / cotes, (i / seg) * c.getLength() / 7); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < cotes; j++) { const a = i * (cotes + 1) + j, b = a + cotes + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); return { G, c };
}
/** La feuille d'eucalyptus : longue, pointue, en faucille, pliée sur sa nervure. */
function feuille() {
  const pos = [], col = [], idx = [], N = 9; for (let i = 0; i <= N; i++) { const t = i / N, w = 0.135 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.85), x = 0.2 * t * t - 0.03 * t, z = -0.13 * t * t; for (const [s, k, c] of [[-1, 0.035, 0.9], [0, 0, 1.22], [1, 0.035, 0.98]]) { pos.push(x + s * w, t, z + k * Math.min(1, w * 9)); const o = c * (0.86 + 0.2 * t); col.push(o, o, o); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.computeVertexNormals(); return G;
}
const VERTS = ['#7FA58C', '#8FB49B', '#6F9A80', '#A6C4AD', '#7C9F78', '#94B58A', '#B4CDB9'].map((c) => new THREE.Color(c)), JEUNE = new THREE.Color('#C08F78');

// ---------------------------------------------------------------- le lointain, peint : 236 unités de large, de y = -6 à y = 46
const L = 2048, H = 512, px = (x) => ((x + 118) / 236) * L, py = (y) => ((46 - y) / 52) * H;
/** Le flou d'un objectif, sans filtre (Safari n'en a pas) : on réduit, puis on agrandit. */
function flou(c, k) { const a = document.createElement('canvas'); a.width = c.width / k; a.height = c.height / k; const g = a.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, a.width, a.height); const b = document.createElement('canvas'); b.width = c.width; b.height = c.height; const h = b.getContext('2d'); h.imageSmoothingQuality = 'high'; h.drawImage(a, 0, 0, c.width, c.height); return b; }
const degrade = (g, y0, y1, l) => { const d = g.createLinearGradient(0, py(y0), 0, py(y1)); l.forEach(([t, c]) => d.addColorStop(t, c)); return d; };
const nuages = (g, R, n, y0, y1, c) => { for (let i = 0; i < n; i++) { const x = R() * L, y = py(y0 + (y1 - y0) * R()), w = 60 + 130 * R(); g.fillStyle = c; for (let k = 0; k < 9; k++) { g.globalAlpha = 0.16; g.beginPath(); g.ellipse(x + (R() - 0.5) * w * 1.5, y - R() * 12, w * (0.25 + 0.3 * R()), 7 + 11 * R(), 0, 0, 7); g.fill(); } } g.globalAlpha = 1; };
const PEINDRE = {
  australie(g, R) {
    g.fillStyle = degrade(g, 46, 9, [[0, '#4FA3DE'], [0.45, '#9CD0EC'], [0.8, '#E9E6D6'], [1, '#FBDDB4']]); g.fillRect(0, 0, L, py(8.6)); nuages(g, R, 9, 20, 34, '#FFFFFF');
    // des collines, puis le grand rocher rouge, avec ses rides
    g.fillStyle = '#C99C86'; g.beginPath(); g.moveTo(0, py(9)); for (let x = -118; x <= 118; x += 4) g.lineTo(px(x), py(10.2 + 1.1 * Math.sin(x * 0.09) + 0.7 * Math.sin(x * 0.23 + 1))); g.lineTo(L, py(8)); g.lineTo(0, py(8)); g.fill();
    const roc = [[-20, 8.8], [-17.5, 13], [-15, 16.4], [-11, 17.9], [-3, 18.6], [6, 18.3], [13, 17.2], [18, 14.6], [21, 11.2], [24, 8.8]], ox = 14, chemin = () => { g.beginPath(); g.moveTo(px(ox + roc[0][0]), py(roc[0][1])); for (let i = 1; i < roc.length; i++) { const a = roc[i - 1], b = roc[i]; g.quadraticCurveTo(px(ox + a[0]), py(a[1]), px(ox + (a[0] + b[0]) / 2), py((a[1] + b[1]) / 2)); } g.lineTo(px(ox + 24), py(8.8)); g.closePath(); };
    g.fillStyle = degrade(g, 18.5, 8.8, [[0, '#E5794A'], [0.5, '#CF5B36'], [1, '#A8452D']]); chemin(); g.fill(); g.save(); chemin(); g.clip(); for (let i = 0; i < 60; i++) { const x = px(ox - 20 + 44 * R()); g.strokeStyle = R() < 0.6 ? '#8E3522' : '#F19A6C'; g.globalAlpha = 0.28; g.lineWidth = 2 + 5 * R(); g.beginPath(); g.moveTo(x, py(18.5)); g.bezierCurveTo(x + 5, py(15), x - 8, py(12), x + 4, py(8.8)); g.stroke(); } g.restore(); g.globalAlpha = 1;
    // la plaine, ses buissons ronds et quelques arbres au loin
    g.fillStyle = degrade(g, 9, 0, [[0, '#E2AE7C'], [0.35, '#D98C5B'], [1, '#CB7347']]); g.fillRect(0, py(9), L, H); g.fillStyle = '#CB7347'; g.fillRect(0, py(0), L, H);
    for (let i = 0; i < 190; i++) { const y = 8.7 - 8 * Math.pow(R(), 1.8), k = 1 + (8.7 - y) * 0.55; g.fillStyle = ['#8E9560', '#7C8A57', '#A8A468', '#6F7F52'][(R() * 4) | 0]; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(R() * L, py(y), 9 * k, 4.2 * k, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
    for (let i = 0; i < 15; i++) { const x = R() * L, h = 22 + 26 * R(); g.strokeStyle = '#8B6B55'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, py(8.4)); g.lineTo(x + 3, py(8.4) - h); g.stroke(); g.fillStyle = '#6E8259'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + (R() - 0.5) * h, py(8.4) - h * (0.8 + 0.4 * R()), h * 0.28, h * 0.16, 0, 0, 7); g.fill(); } }
  },
  foret(g, R) {
    g.fillStyle = degrade(g, 46, 9, [[0, '#7DBCE4'], [0.6, '#C9E4EC'], [1, '#F6EFD8']]); g.fillRect(0, 0, L, py(8)); nuages(g, R, 8, 22, 34, '#FFFFFF');
    for (const [c, b, a, f] of [['#A9C3C9', 15, 4.5, 0.05], ['#8DB2A2', 12, 2.6, 0.08]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, py(8)); for (let x = -118; x <= 118; x += 3) g.lineTo(px(x), py(b + a * Math.sin(x * f + a) + 0.5 * a * Math.sin(x * f * 2.7))); g.lineTo(L, py(8)); g.fill(); }
    for (let i = 0; i < 130; i++) { const x = R() * L, h = 26 + 44 * R(), y = py(8.6 - 1.5 * R()); g.fillStyle = ['#5E8C6A', '#6F9C72', '#4F7D5E'][(R() * 3) | 0]; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y - h * (0.55 + 0.25 * k)); g.lineTo(x - h * (0.26 - 0.06 * k), y - h * 0.24 * k); g.lineTo(x + h * (0.26 - 0.06 * k), y - h * 0.24 * k); g.fill(); } }
    g.fillStyle = degrade(g, 8.4, 0, [[0, '#A9C486'], [1, '#8FB06C']]); g.fillRect(0, py(8.4), L, H); g.fillStyle = '#8FB06C'; g.fillRect(0, py(0), L, H);
  },
  mer(g, R) {
    g.fillStyle = degrade(g, 46, 9, [[0, '#3E9BE0'], [0.55, '#96D2F0'], [1, '#EAF5F1']]); g.fillRect(0, 0, L, py(8)); nuages(g, R, 11, 17, 33, '#FFFFFF');
    g.fillStyle = '#8FB59B'; g.beginPath(); g.moveTo(px(-118), py(9)); for (let x = -118; x <= -20; x += 4) g.lineTo(px(x), py(9 + 5 * Math.pow(Math.sin(((x + 118) / 98) * Math.PI), 0.7) + 0.6 * Math.sin(x * 0.4))); g.lineTo(px(-20), py(9)); g.fill(); g.fillStyle = '#F3E2B8'; g.beginPath(); g.ellipse(px(-66), py(9), px(44) - px(0), 7, 0, 0, 7); g.fill();
    g.fillStyle = degrade(g, 9, 0, [[0, '#3C9FBE'], [1, '#1F88A8']]); g.fillRect(0, py(9), L, H); g.fillStyle = '#FFFFFF'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.3; g.beginPath(); g.ellipse(R() * L, py(8.6 - 8 * R()), 14 + 26 * R(), 1.6, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  },
  nuit(g, R, bas) {
    g.fillStyle = degrade(g, 46, 9, [[0, '#101B45'], [0.6, '#263A73'], [1, '#5B5F94']]); g.fillRect(0, 0, L, py(8)); g.fillStyle = '#3A3E68'; g.beginPath(); g.moveTo(0, py(8)); for (let x = -118; x <= 118; x += 4) g.lineTo(px(x), py(10.4 + 1.2 * Math.sin(x * 0.09))); g.lineTo(L, py(8)); g.fill(); g.fillStyle = '#433B5E'; g.beginPath(); g.ellipse(px(16), py(8.6), px(21) - px(0), py(0) - py(9.6), 0, Math.PI, 0); g.fill(); g.fillStyle = degrade(g, 9, 0, [[0, '#4A4668'], [1, bas]]); g.fillRect(0, py(9), L, H);
  },
};
const ETOILES = (g, R) => { for (let i = 0; i < 260; i++) { const m = R(); g.globalAlpha = 0.35 + 0.6 * R(); g.fillStyle = m < 0.8 ? '#FFFFFF' : '#FFE9B8'; g.beginPath(); g.arc(R() * L, py(12 + 34 * R()), 0.8 + 1.6 * R() * m, 0, 7); g.fill(); } g.globalAlpha = 1; for (const [x, y, r] of [[-14, 27, 4], [-14, 20, 4.4], [-10.6, 24.4, 3.6], [-17.2, 23.6, 3.4], [-12.4, 22.4, 2.2]]) { g.fillStyle = '#FFFFFF'; const d = g.createRadialGradient(px(x), py(y), 0, px(x), py(y), r * 4); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.25, 'rgba(220,235,255,.5)'); d.addColorStop(1, 'rgba(220,235,255,0)'); g.fillStyle = d; g.fillRect(px(x) - 20, py(y) - 20, 40, 40); }      // la Croix du Sud
  const d = g.createRadialGradient(px(30), py(23), 0, px(30), py(23), 60); d.addColorStop(0, 'rgba(255,246,214,.9)'); d.addColorStop(0.36, 'rgba(255,246,214,.85)'); d.addColorStop(0.4, 'rgba(255,240,200,.25)'); d.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = d; g.fillRect(px(30) - 60, py(23) - 60, 120, 120); };
const SOLS = { australie: ['#CB7347', '#E3A57E', ['#B85F38', '#E39A6E', '#A9532F']], foret: ['#8FB06C', '#B4C78C', ['#7A9C59', '#A9C67F', '#6E8F50']] };

// ---------------------------------------------------------------- la mer : la même houle ici (où est la planche) et dans la carte graphique
export const houle = (x, z, t, v) => { const a = 0.55 - 0.45 * Math.tanh((x - 5) / 8), d = z + 5.2, s = d > 0 ? 3.7 : 8; return 0.32 * Math.sin(x * 0.35 + t * 1.3) + 0.26 * Math.sin(z * 0.5 - x * 0.15 + t * 1.7) + v * (9.5 * a + 1.5) * Math.exp(-((d / s) ** 2)); };
const EAU_V = `uniform float uT, uV; varying vec3 vP; varying vec3 vN; varying float vA;
float houle(vec2 p) { float a = 0.55 - 0.45 * tanh((p.x - 5.0) / 8.0), d = p.y + 5.2, s = d > 0.0 ? 3.7 : 8.0; return 0.32 * sin(p.x * 0.35 + uT * 1.3) + 0.26 * sin(p.y * 0.5 - p.x * 0.15 + uT * 1.7) + 0.1 * sin(p.x * 1.4 + p.y * 1.1 + uT * 3.1) + uV * (9.5 * a + 1.5) * exp(-(d / s) * (d / s)); }
vec3 eau(vec2 p) { float h = houle(p), a = 0.55 - 0.45 * tanh((p.x - 5.0) / 8.0), k = uV * smoothstep(3.0, 9.5, h) * a; return vec3(p.x + 0.8 * k, h - 1.1 * k * k * smoothstep(-5.6, -3.0, p.y), p.y + 4.6 * k * k); }
void main() { vec2 p = position.xy; vec3 q = eau(p), dx = eau(p + vec2(0.12, 0.0)) - q, dz = eau(p + vec2(0.0, 0.12)) - q; vN = normalize(cross(dz, dx)); vA = 0.55 - 0.45 * tanh((p.x - 5.0) / 8.0); vP = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`;
const EAU_F = `uniform float uT, uV, uO; uniform vec3 uB; varying vec3 vP; varying vec3 vN; varying float vA;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float br(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); } float fb(vec2 p) { return 0.5 * br(p) + 0.3 * br(p * 2.1 + 7.0) + 0.2 * br(p * 4.3 + 3.0); }
void main() { vec3 N = normalize(vN), E = normalize(cameraPosition - vP); if (dot(N, E) < 0.0) N = -N; vec2 f = vec2(vP.x + uT * 15.0 * uV, vP.z); N = normalize(N + 0.16 * vec3(br(f * vec2(0.9, 2.2)) - 0.5, 0.0, br(f * vec2(1.1, 2.6) + 9.0) - 0.5));
  float ht = smoothstep(0.0, 10.0, vP.y), fr = pow(1.0 - max(0.0, dot(N, E)), 3.0); vec3 c = mix(vec3(0.05, 0.42, 0.55), vec3(0.16, 0.74, 0.72), ht * 0.95 + 0.12 * fb(f * 0.3)); c += vec3(0.10, 0.20, 0.16) * smoothstep(0.35, 0.95, ht); c = mix(c, vec3(0.80, 0.93, 0.97), 0.55 * fr);
  c += vec3(1.0, 0.95, 0.8) * pow(max(0.0, dot(normalize(normalize(vec3(-9.0, 22.0, 15.0)) + E), N)), 90.0) * 0.8;
  float rides = fb(vec2(f.x * 0.22, vP.y * 1.5 + vP.z * 0.6)), m = smoothstep(0.62, 0.74, rides) * 0.4 * uV * smoothstep(1.0, 4.0, vP.y); m += uV * smoothstep(0.75, 1.0, vP.y / (9.5 * vA + 1.5) + 0.42 * (fb(f * 0.75) - 0.5)); m += uV * smoothstep(0.5, 0.75, fb(f * vec2(0.5, 0.9) + 3.0)) * exp(-pow((vP.z - 1.8) / 1.5, 2.0)) * smoothstep(12.0, -16.0, vP.x) * 0.8;
  float s = vP.x - uB.x, w = exp(-pow((vP.z - uB.z) / (0.55 + 0.05 * max(0.0, -s)), 2.0)); m += w * smoothstep(1.0, -2.0, s) * smoothstep(-26.0, -4.0, s) * (0.35 + 0.9 * fb(f * 1.6)) * uB.y; float o = length((vP.xz - uB.xz) * vec2(0.19, 0.55)); c *= 1.0 - 0.35 * uB.y * smoothstep(1.1, 0.3, o);
  c = mix(c, vec3(0.97, 0.99, 1.0), clamp(m, 0.0, 1.0)); gl_FragColor = vec4(c, uO * smoothstep(74.0, 40.0, length(vP.xz)));
#include <colorspace_fragment>
}`;

export class Monde {
  /** commun : l'heure et le vent du moteur ; brin : la forme d'un brin, la même que celle du pelage ; pays : '' = fond uni. */
  constructor(scene, { aime, pays, commun, brin, face }) {
    this.aime = GOUTERS[aime] ? aime : 'miel'; Object.assign(this, GOUTERS[this.aime]); this.pays = PEINDRE[pays] ? pays : ''; this.g = new THREE.Group(); scene.add(this.g); this.scene = scene; this.face = face; this.tenu = new THREE.Group(); this.tenu.visible = false; scene.add(this.tenu); this.R = hasard(11); this.q = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.elan = 0; this.vit = 0; this.commun = commun; this.brin = brin;
    this.vent = (M, force) => { M.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uT: commun.uT, uVent: commun.uVent }); s.vertexShader = 'uniform float uT, uVent;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ float f = instanceMatrix[3].x * 1.3 + instanceMatrix[3].y * 0.8 + instanceMatrix[3].z, b = ${force}; transformed.x += b * (0.4 + uVent) * sin(uT * 2.1 + f); transformed.${/position\.z/.test(force) ? 'y' : 'z'} += b * (0.4 + uVent) * sin(uT * 1.5 + f * 1.7); }\n#endif`); }; M.customProgramCacheKey = () => 'vent' + force; return M; };
    this.toiles = {}; if (this.pays) { this.lointain(this.pays).material.opacity = 1; this.sol(); this.touffes(); } if (this.aime === 'eucalyptus') this.eucalyptus(); else this.miel();
  }

  /** Une toile peinte tout autour, centrée derrière lui. */
  lointain(nom) {
    if (this.toiles[nom]) return this.toiles[nom]; const R = hasard(nom.length * 7 + 3), a = document.createElement('canvas'); a.width = L; a.height = H; PEINDRE[nom](a.getContext('2d'), R, '#' + new THREE.Color().setRGB(...['r', 'g', 'b'].map((x, i) => new THREE.Color(SOLS[this.pays]?.[0] || '#CB7347')[x] * [0.38, 0.42, 0.7][i])).getHexString()); const c = flou(a, nom === 'nuit' ? 3 : 5); if (nom === 'nuit') ETOILES(c.getContext('2d'), R);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.x = 2; t.offset.x = 0.5 - 2 * ((180 + this.face) / 360); const n = Object.keys(this.toiles).length, m = new THREE.Mesh(new THREE.CylinderGeometry(75 - n, 75 - n, 52, 72, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.position.y = 20; m.renderOrder = -10 + n; m.visible = n === 0; this.scene.add(m); return (this.toiles[nom] = m);
  }
  sol() {
    const [c0, c1, T] = SOLS[this.pays], R = this.R, t = toile(1024, 1024, (g, l) => { const d = g.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2); d.addColorStop(0, c1); d.addColorStop(0.16, c1); d.addColorStop(0.5, c0); d.addColorStop(1, c0); g.fillStyle = d; g.fillRect(0, 0, l, l); for (let i = 0; i < 5200; i++) { const a = R() * 6.28, r = (l / 2) * Math.pow(R(), 0.75) * 0.9; g.globalAlpha = 0.16 * (1 - r / (l / 2)); g.fillStyle = T[(R() * 3) | 0]; g.beginPath(); g.ellipse(l / 2 + r * Math.cos(a), l / 2 + r * Math.sin(a), 1 + 7 * R(), 0.8 + 2.4 * R(), R() * 0.6 - 0.3, 0, 7); g.fill(); } g.globalAlpha = 1; });
    const m = this.terre = new THREE.Mesh(new THREE.CircleGeometry(74.8, 72), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true })); m.rotation.x = -Math.PI / 2; m.position.y = -0.02; m.renderOrder = -5; this.scene.add(m);
  }
  /** Des touffes d'herbe en laine, et des pierres ; jamais devant lui. */
  touffes() {
    const R = this.R, aus = this.pays === 'australie', T = (aus ? ['#C2B066', '#A7A35C', '#D9C67E', '#97965A'] : ['#7F9C5E', '#8FAF6C', '#6F8D53', '#A2BE7E']).map((c) => new THREE.Color(c)), l = []; for (let i = 0; i < (aus ? 34 : 60); i++) { let x, z; do { const a = R() * 6.28, r = 7 + 24 * Math.pow(R(), 0.8); x = r * Math.sin(a); z = r * Math.cos(a) - 2; } while (z > 3 && Math.abs(x) < 11 || Math.hypot(x, z) < 6.5); const k = 0.7 + 0.8 * R(); for (let j = 0; j < 58; j++) l.push([x + (R() - 0.5) * k, z + (R() - 0.5) * k, k]); }
    const n = l.length, I = new THREE.InstancedMesh(this.brin, this.vent(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), '0.16 * position.z * position.z'), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), K = new THREE.Color(); for (let i = n - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; }
    l.forEach(([x, z, k], i) => { q.setFromUnitVectors(V(0, 0, 1), V((R() - 0.5) * 1.7, 1, (R() - 0.5) * 1.7).normalize()); I.setMatrixAt(i, M.compose(V(x, -0.05, z), q, V(0.13, 0.13, k * (1 + 0.9 * R())))); I.setColorAt(i, K.copy(T[(R() * T.length) | 0]).multiplyScalar(0.85 + 0.3 * R())); }); I.receiveShadow = I.castShadow = true; I.frustumCulled = false; this.g.add(I); this.brins = I; this.n = n;
    const roche = new THREE.MeshStandardMaterial({ color: aus ? '#B9603C' : '#9BA097', roughness: 0.95, flatShading: false }); for (const [x, z, r] of [[-11, -6, 1.5], [-13, -4.6, 0.8], [15, -12, 2.2], [-7.6, 5.6, 0.5], [12.6, 2, 0.7], [-17, -14, 2.6], [8.6, 5.2, 0.42]]) { const G = new THREE.SphereGeometry(1, 28, 18), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const v = V().fromBufferAttribute(P, i), k = 1 + 0.13 * Math.sin(v.x * 4 + x) * Math.cos(v.y * 3 + z) + 0.08 * Math.sin(v.z * 7 + r * 9); P.setXYZ(i, v.x * k, v.y * k, v.z * k); } G.computeVertexNormals(); const m = new THREE.Mesh(G, roche); m.position.set(x, r * 0.3, z); m.scale.set(r * 1.25, r * 0.75, r); m.rotation.y = x; m.castShadow = m.receiveShadow = true; this.g.add(m); }
  }
  /** La mer et sa vague ; faite seulement s'il surfe. */
  mer() {
    if (this.eau) return this.eau; this.lointain('mer'); const G = new THREE.PlaneGeometry(150, 110, 210, 170), P = G.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 75, z = P.getY(i) / 55; P.setXY(i, 75 * Math.sign(x) * Math.pow(Math.abs(x), 1.45), 62 * Math.sign(z) * Math.pow(Math.abs(z), 1.75) - 3); }      // serré là où est la vague
    const m = this.eau = new THREE.Mesh(G, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uV: { value: 0 }, uO: { value: 0 }, uB: { value: V() } }, vertexShader: EAU_V, fragmentShader: EAU_F, transparent: true, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = -4; m.visible = false; this.scene.add(m); return m;
  }
  nuit() { return this.lointain('nuit'); }
  qualite(q) { if (this.brins) this.brins.count = Math.round(this.n * borne(q, 0.25, 1)); if (this.feuilles) this.feuilles.count = Math.round(this.feuilles.userData.n * borne(q * 1.6, 0.45, 1)); }

  feuillage(places) {
    const I = new THREE.InstancedMesh(this.G ??= feuille(), this.mf ??= this.vent(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, side: THREE.DoubleSide }), '0.13 * position.y * position.y'), places.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), t = new THREE.Quaternion(), R = this.R, K = new THREE.Color();
    places.forEach(([p, d, l, jeune], i) => { q.setFromUnitVectors(HAUT, d.clone().normalize()).multiply(t.setFromAxisAngle(HAUT, R() * Math.PI * 2)); M.compose(p, q, V(l * 1.05, l, l)); I.setMatrixAt(i, M); I.setColorAt(i, K.copy(jeune ? JEUNE : VERTS[(R() * VERTS.length) | 0]).multiplyScalar(0.9 + 0.22 * R())); });
    I.castShadow = I.receiveShadow = true; I.frustumCulled = false; I.userData.n = places.length; return I;
  }

  eucalyptus() {
    const R = this.R, ecorce = new THREE.MeshStandardMaterial({ roughness: 0.82, map: toile(256, 512, (x, l, h) => { x.fillStyle = '#DCD2C3'; x.fillRect(0, 0, l, h); const T = ['#BDB2A6', '#EDE6DA', '#C9A78F', '#A89E95', '#D8C1AC', '#F3EDE3']; for (let i = 0; i < 70; i++) { x.fillStyle = T[(R() * T.length) | 0]; x.globalAlpha = 0.35 + 0.4 * R(); x.beginPath(); x.ellipse(R() * l, R() * h, 6 + 18 * R(), 26 + 70 * R(), (R() - 0.5) * 0.3, 0, 7); x.fill(); } x.globalAlpha = 0.25; x.strokeStyle = '#8D8279'; for (let i = 0; i < 40; i++) { const a = R() * l, b = R() * h; x.lineWidth = 1 + R(); x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(a + 5, b + 20, a - 5, b + 40, a + 3, b + 60 + 40 * R()); x.stroke(); } }) });
    const arbre = this.arbre = new THREE.Group(), pied = V(10.4, 0, -8.6); arbre.position.copy(pied); this.g.add(arbre); const bois = (pts, r0, r1, seg, ou = arbre, o = pied) => { const { G, c } = tube(pts.map((p) => [p[0] - o.x, p[1] - o.y, p[2] - o.z]), r0, r1, seg), m = new THREE.Mesh(G, ecorce); m.castShadow = m.receiveShadow = true; ou.add(m); return c; };
    bois([[10.6, -0.4, -8.6], [9.9, 4.5, -9], [10.8, 10, -8.5], [10, 15, -8.8], [11, 22, -9.4]], 1.15, 0.45, 34);
    const rameaux = [[[[10.3, 13.4, -8.8], [6.6, 17.4, -9.8], [1.6, 18.8, -9.6], [-3.2, 17.6, -9]], 0.36, 28], [[[10.6, 11, -8.6], [13, 14.8, -7.6], [15.2, 15.4, -6.8], [16.6, 13.6, -6.4]], 0.32, 20], [[[10.5, 16.8, -9], [13, 19.4, -10], [15.6, 19.8, -10.4]], 0.3, 14], [[[10.2, 15.6, -8.8], [8.2, 19.2, -7.4], [5.2, 20.6, -6.8]], 0.28, 17]], l = [];
    const garnir = (c, n, o, sortie, debut = 0.28) => { for (let i = 0; i < n; i++) { const p = c.getPointAt(debut + (1 - debut) * Math.pow(i / (n - 1), 0.9)); for (let j = 0; j < 4; j++) sortie.push([p.clone().add(V((R() - 0.5) * 0.9, -0.25 * R(), (R() - 0.5) * 0.9)), V((R() - 0.5) * 1.5, -1 - 0.5 * R() + (R() < 0.18 ? 1.5 : 0), (R() - 0.5) * 1.5), 1.35 + 1.0 * R(), R() < 0.05]); } };
    for (const [pts, r, n] of rameaux) garnir(bois(pts, r, 0.07, 18), n, pied, l);
    // la branche qui descend jusqu'à lui quand il a faim : elle plie quand il tire, et rebondit
    const b0 = V(10.4, 12.4, -8.6), br = this.branche = new THREE.Group(); br.position.copy(b0).sub(pied); arbre.add(br); const lb = []; garnir(bois([[10.4, 12.4, -8.6], [12.6, 16.2, -5], [9.8, 17.0, -0.4], [6.4, 15.8, 1.2], [4.1, 13.6, 1.7]], 0.33, 0.07, 26, br, b0), 14, b0, lb, 0.35); br.add(this.feuillage(lb.filter((x) => x[0].clone().add(b0).distanceTo(V(4.0, 12.9, 1.6)) > 1.2)));
    // tout le reste, d'un seul bloc ; puis quelques feuilles tombées par terre
    for (let i = 0; i < 24; i++) { const a = R() * 6.28, r = 2 + 6 * R(); l.push([V(r * Math.cos(a) - 1, 0.08, r * Math.sin(a) + 1), V(Math.cos(a * 3), 0.05, Math.sin(a * 3)), 1.2 + 0.5 * R(), R() < 0.3]); }
    for (let i = l.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } arbre.add(this.feuilles = this.feuillage(l)); if (!this.pays) arbre.visible = false;
    // la brindille qu'il tient : la queue dans la main, la pointe devant ; il la mange par la pointe
    const T = tube([[0, -0.5, 0], [0.12, 1.1, 0.05], [-0.08, 2.4, -0.05], [0.1, 3.7, 0]], 0.085, 0.035, 30, 7); this.tigeM = new THREE.Mesh(T.G, new THREE.MeshStandardMaterial({ color: '#A9795F', roughness: 0.7 })); this.tigeM.castShadow = true; this.tenu.add(this.tigeM); this.tigeN = T.G.index.count;
    this.lf = []; const n = 17; for (let i = 0; i < n; i++) { const s = 0.24 + 0.76 * (i / (n - 1)), p = T.c.getPointAt(s), a = i * 2.4, bout = i > n - 3; this.lf.push({ s, p, d: V(Math.cos(a) * (bout ? 0.4 : 1), bout ? 1.3 : 0.55, Math.sin(a) * (bout ? 0.4 : 1)).normalize(), l: 1.85 + 0.4 * R() - 0.45 * s, a: R() * 6.28, j: i === n - 1 }); } this.If = this.feuillage(this.lf.map((f) => [f.p, f.d, f.l, f.j])); this.tenu.add(this.If);
  }

  miel() {
    const R = this.R, x = 5.7, z = 0.3, ou = this.souche = new THREE.Group(); ou.position.set(x, 0, z); this.g.add(ou);
    const bois = new THREE.MeshStandardMaterial({ roughness: 0.9, map: toile(256, 128, (c, l, h) => { c.fillStyle = '#8A6748'; c.fillRect(0, 0, l, h); for (let i = 0; i < 90; i++) { c.strokeStyle = ['#6F5038', '#A37D5A', '#5E432F'][(R() * 3) | 0]; c.globalAlpha = 0.5; c.lineWidth = 1 + 3 * R(); const a = R() * l; c.beginPath(); c.moveTo(a, 0); c.bezierCurveTo(a + 6, h / 3, a - 6, h / 1.5, a + 3, h); c.stroke(); } }) }), coupe = new THREE.MeshStandardMaterial({ roughness: 0.85, map: toile(256, 256, (c, l) => { c.fillStyle = '#E2C196'; c.fillRect(0, 0, l, l); for (let r = 8; r < 128; r += 9 + 5 * R()) { c.strokeStyle = '#B98F62'; c.globalAlpha = 0.6; c.lineWidth = 2; c.beginPath(); c.ellipse(l / 2, l / 2, r, r * 0.96, 0, 0, 7); c.stroke(); } }) });
    const so = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.4, 3.1, 40), [bois, coupe, coupe]); so.position.y = 1.55; so.castShadow = so.receiveShadow = true; ou.add(so);
    const pot = new THREE.Group(); pot.position.y = 3.1; ou.add(pot); const P = [[0, 0], [1.15, 0], [1.45, 0.25], [1.62, 1.1], [1.5, 2.0], [1.18, 2.45], [1.12, 2.62], [1.3, 2.8], [1.28, 2.95], [1.08, 2.95], [0.98, 2.7]].map((p) => new THREE.Vector2(...p));
    const terre = new THREE.Mesh(new THREE.LatheGeometry(P, 48), new THREE.MeshPhysicalMaterial({ color: '#F3E3C3', roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide })); terre.castShadow = terre.receiveShadow = true; pot.add(terre);
    const ambre = new THREE.MeshPhysicalMaterial({ color: '#F0A21E', roughness: 0.12, clearcoat: 1, emissive: '#7A3E00', emissiveIntensity: 0.25 }), dessus = new THREE.Mesh(new THREE.SphereGeometry(1.06, 32, 12, 0, 7, 0, Math.PI / 2), ambre); dessus.scale.y = 0.28; dessus.position.y = 2.72; pot.add(dessus);
    for (const [a, l] of [[0.5, 1.0], [1.25, 0.6], [-0.35, 0.75], [2.4, 0.9]]) { const r = 1.33, g = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, l, 6, 14), ambre); g.position.set(Math.sin(a) * (r + 0.14), 2.75 - l / 2, Math.cos(a) * (r + 0.14)); g.rotation.set(-Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2); g.castShadow = true; pot.add(g); }
    const mot = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.62, 0.85, 24, 1, true, -0.62, 1.24), new THREE.MeshStandardMaterial({ roughness: 0.7, map: toile(256, 128, (c, l, h) => { c.fillStyle = '#FFFDF6'; c.fillRect(0, 0, l, h); c.strokeStyle = '#D98A1C'; c.lineWidth = 8; c.strokeRect(8, 8, l - 16, h - 16); c.fillStyle = '#7A4A12'; c.font = '700 66px Fredoka, "Fredoka One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MIEL', l / 2, h / 2 + 5); }) })); mot.position.y = 1.15; mot.rotation.y = -0.25; pot.add(mot);
    // la cuillère à miel, et ce qui coule dessus
    const clair = new THREE.MeshStandardMaterial({ color: '#C99A62', roughness: 0.7 }), manche = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.0, 12), clair); manche.position.y = 0.9; this.tenu.add(manche); for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.33 * Math.sin(0.6 + i * 0.48), 0.1, 8, 24), clair); a.rotation.x = Math.PI / 2; a.position.y = 2.35 + i * 0.2; this.tenu.add(a); }
    this.goutte = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20), ambre); this.goutte.position.y = 2.75; this.tenu.add(this.goutte); this.tenu.traverse((m) => { m.castShadow = true; });
    // l'abeille
    const ab = this.abeille = new THREE.Group(), jaune = new THREE.MeshStandardMaterial({ color: '#F6B92B', roughness: 0.8 }), noir = new THREE.MeshStandardMaterial({ color: '#33241B', roughness: 0.8 }); const co = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), jaune); co.scale.set(1.35, 1, 1); ab.add(co); for (const a of [-0.2, 0.12, 0.42]) { const t = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(1 - (a / 0.57) ** 2) * 0.415, 0.055, 8, 28), noir); t.rotation.y = Math.PI / 2; t.position.x = -a; ab.add(t); } const te = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 14), noir); te.position.x = 0.62; ab.add(te);
    this.ailes = [-1, 1].map((s) => { const a = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10), new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6, roughness: 0.3 })); a.scale.set(0.62, 0.06, 1); const g = new THREE.Group(); a.position.z = s * 0.42; g.position.set(0, 0.34, s * 0.08); g.add(a); ab.add(g); return g; }); ab.traverse((m) => { m.castShadow = true; }); this.g.add(ab);
  }

  /** c : ce que demande l'animation ; main : où est sa main (dans la scène) ; orient : comment il est tourné. Rend ce qui change la lumière. */
  maj(c, main, orient, t, dt) {
    const m = c.monde, mer = this.pays ? c.mer : 0, nuit = this.pays ? c.nuit : 0; this.tenu.visible = c.tient > 0.01;
    if (mer > 0) { const e = this.mer(), u = e.material.uniforms; e.visible = true; u.uT.value = t; u.uV.value = c.vague; u.uO.value = doux(0.1, 0.8, mer); e.position.y = -2.2 * (1 - doux(0, 0.9, mer)); this.toiles.mer.visible = true; this.toiles.mer.material.opacity = doux(0, 0.8, mer); } else if (this.eau) this.eau.visible = this.toiles.mer.visible = false;
    if (nuit > 0) { const n = this.nuit(); n.visible = true; n.material.opacity = nuit; } else if (this.toiles.nuit) this.toiles.nuit.visible = false;
    if (this.terre) { this.terre.material.color.setRGB(1 - 0.62 * nuit, 1 - 0.58 * nuit, 1 - 0.3 * nuit); this.terre.visible = mer < 0.85; } this.g.visible = mer < 0.98; this.g.position.y = -22 * doux(0.05, 1, mer);
    const e = m < 1 ? m * (1 + 0.55 * Math.sin(Math.PI * m) * m) : 1;
    if (this.arbre) { if (!this.pays) { this.arbre.visible = m > 0.004; this.arbre.scale.setScalar(Math.max(0.01, e)); } this.arbre.rotation.z = 0.01 * Math.sin(t * 0.9) * this.commun.uVent.value; this.vit += (-(this.elan - 0.12 * c.tire) * 260 - this.vit * 5.5) * dt; this.elan += this.vit * dt; const h = 1 - doux(0, 1, m); this.branche.rotation.set(0.5 * this.elan - 0.75 * h, -0.5 * h, this.elan - 0.35 * h + 0.012 * Math.sin(t * 1.7) * m); }
    else { this.souche.visible = this.abeille.visible = m > 0.004; this.souche.scale.setScalar(Math.max(0.01, e)); const a = this.abeille, p = (u) => V(3.2 * Math.sin(u * 1.1) + 3.4 * Math.sin(u * 0.47 + 1), 11.8 + 2.2 * Math.sin(u * 0.83) + 0.35 * Math.sin(u * 5.2), 3.2 + 2.2 * Math.cos(u * 1.1)), k = doux(0.5, 1, m); a.position.copy(p(t)).add(V(0, 9 * (1 - k), 0)); a.scale.setScalar(Math.max(0.01, k)); const v = p(t + 0.05).sub(p(t)); a.rotation.set(0, Math.atan2(-v.z, v.x), borne(v.y * 1.2, -0.5, 0.5)); for (const [i, s] of [[0, -1], [1, 1]]) this.ailes[i].rotation.x = s * (0.35 + 0.6 * Math.sin(t * 74)); }
    if (!this.tenu.visible) return;
    this.q.setFromUnitVectors(HAUT, V(c.ox, c.oy, c.oz).normalize().applyQuaternion(orient)); this.tenu.quaternion.copy(this.q); this.tenu.position.copy(main); this.tenu.scale.setScalar(c.tient * (this.If ? 1.12 : 1));
    if (this.If) { const M = new THREE.Matrix4(), r = 1 - c.mange; this.tigeM.geometry.setDrawRange(0, Math.floor((this.tigeN * (0.12 + 0.88 * r)) / 42) * 42); this.lf.forEach((f, i) => { const k = doux(f.s - 0.1, f.s + 0.02, r + 0.03) * (r < 0.04 ? 0 : 1), b = 0.12 * Math.sin(t * 2.6 + i); this.q2.setFromUnitVectors(HAUT, f.d.clone().add(V(b, b * 0.5, -b)).normalize()).multiply(this.q.setFromAxisAngle(HAUT, f.a)); this.If.setMatrixAt(i, M.compose(f.p, this.q2, V(1, 1, 1).multiplyScalar(Math.max(1e-3, f.l * k)))); }); this.If.instanceMatrix.needsUpdate = true; }
    else { const r = 1 - c.mange; this.goutte.scale.set(0.72 + 0.28 * r, 0.55 + 0.6 * r, 0.72 + 0.28 * r).multiplyScalar(Math.max(1e-3, doux(0, 0.12, r))); this.goutte.position.y = 2.75 - 0.18 * r; }
  }
}

// 🧸 LE DOUDOU VIVANT : il lit un fichier de doudou (fabriqué par desktop/doudou), le dessine brin par brin, et le fait
// bouger comme le vrai. Deux sources : le capteur glissé dans la peluche (« pose » : où est le haut, « geste » : secoué,
// tombé, bercé…) et l'enfant, avec ses yeux ou son doigt (coucou, bisou, danse… : animations.js). Sa cape est un vrai tissu
// (tissu.js), son poil prend le vent. Quand personne ne s'occupe de lui, tout se pose et rien n'est redessiné.
import { THREE, OrbitControls } from './three-lib.js';
import { Tissu, Mailles, Fond } from './tissu.js';
import { ANIMATIONS, LISTE, HABITS, FAMILLES } from './animations.js';
import { Monde, houle } from './monde.js';
import { crane, lunettes, casquette, chapeau, bonnet, pendre, planche, boomerang, ukulele, livre, coco } from './habits.js';
import { Copain } from './copain.js';
import { Sons } from './sons.js';
export { LISTE, HABITS, FAMILLES };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (x, a, b) => Math.min(b, Math.max(a, x)), doux = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- le fichier
const demi = (h) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * f * 2 ** -24 : s * (1 + f / 1024) * 2 ** (e - 15); };
/** « EYZD1 », la taille du sommaire, le sommaire en JSON, puis les nombres. */
export function lireDoudou(buffer) {
  const o = new Uint8Array(buffer), td = new TextDecoder();
  if (td.decode(o.slice(0, 5)) !== 'EYZD1') throw new Error("Ce n'est pas un fichier de doudou.");
  const n = new DataView(buffer).getUint32(8, true), tete = JSON.parse(td.decode(o.slice(12, 12 + n)));
  const base = (12 + n + 3) & ~3; return { ...tete, base, buffer, image: (nom) => { const p = tete.portraits?.[nom]; return p ? URL.createObjectURL(new Blob([new Uint8Array(buffer, base + p[0], p[1])], { type: 'image/png' })) : ''; } };
}

function formeBrin(cotes, tranches, courbe) {
  const pos = [], nor = [], col = [], idx = [], larg = (t) => (t < 0.8 ? 0.46 + 0.08 * t : 0.52 - 0.1 * ((t - 0.8) / 0.2));
  for (let i = 0; i <= tranches; i++) { const t = i / tranches, x = courbe * t * t, o = 0.42 + 0.63 * Math.pow(t, 0.55); for (let j = 0; j < cotes; j++) { const a = (j / cotes) * Math.PI * 2; pos.push(x + Math.cos(a) * larg(t), Math.sin(a) * larg(t), t); nor.push(Math.cos(a), Math.sin(a), 0.7); col.push(o, o, o); } }
  pos.push(courbe, 0, 1.03); nor.push(0, 0, 1); col.push(1.04, 1.04, 1.04);
  for (let i = 0; i < tranches; i++) for (let j = 0; j < cotes; j++) { const a = i * cotes + j, b = i * cotes + ((j + 1) % cotes); idx.push(a, b, a + cotes, b, b + cotes, a + cotes); }
  const f = tranches * cotes; for (let j = 0; j < cotes; j++) idx.push(f + j, f + ((j + 1) % cotes), f + cotes);
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); return G;
}
function formeFil() { const f = new THREE.CapsuleGeometry(0.5, 1, 2, 7); f.rotateX(Math.PI / 2); f.setAttribute('color', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 3).fill(1), 3)); return f; }

// Le poil vit : il se couche contre le mouvement (chaque brin selon sa vitesse à lui), et une risée le parcourt. Quand il file,
// un vrai poil devient flou : ici, plus un brin va vite, moins il est contrasté. Sans cela, des milliers de points scintillent.
const POIL_T = 'uniform float uLarge, uVent, uT; uniform vec3 uV, uW, uC;\n', POIL_N = `#include <beginnormal_vertex>
#ifdef USE_INSTANCING
{ vec3 vn = uV + cross(uW, instanceMatrix[3].xyz - uC); float fn = smoothstep(0.6, 7.0, length(vn)); objectNormal = normalize(mix(objectNormal, vec3(0.0, 0.0, 1.0), 0.22 + 0.5 * fn)); }
#endif`, POIL = `#include <begin_vertex>
transformed.xy *= uLarge;
#ifdef USE_INSTANCING
{ vec3 q0 = instanceMatrix[3].xyz, v0 = uV + cross(uW, q0 - uC), e0 = -0.0125 * v0; float l0 = length(e0), f0 = smoothstep(0.6, 7.0, l0 / 0.0125); if (l0 > 0.2) e0 *= 0.2 / l0;
  float s0 = sin(q0.x * 0.75 + q0.y * 0.9 - uT * 2.9), s1 = sin(q0.y * 1.7 - q0.z * 1.3 + uT * 2.1), r0 = s0 * 0.65 + s1 * 0.35; e0 += uVent * vec3(0.05 * r0, 0.015 * s1, 0.035 * s0);
  float h0 = position.z * position.z; vec3 a0 = instanceMatrix[0].xyz, a1 = instanceMatrix[1].xyz, a2 = instanceMatrix[2].xyz; transformed += h0 * vec3(dot(a0, e0) / dot(a0, a0), dot(a1, e0) / dot(a1, a1), dot(a2, e0) / dot(a2, a2) - 0.35 * dot(e0, e0) / dot(a2, a2));
  vColor.rgb *= 1.0 + 0.09 * uVent * r0 * position.z; vColor.rgb = mix(vColor.rgb, vColor.rgb * 0.84 / max(color.r, 0.2), 0.12 + 0.68 * f0); }
#endif`;

/** Le doudou en morceaux articulés : { racine, monde (ce qui ne suit pas le squelette : la cape), os, appuis, reglerQualite }. */
export function monter(d) {
  const formes = [formeBrin(3, 3, 1.5), formeBrin(3, 3, 3.2), formeFil()], commun = { uLarge: { value: 1 }, uVent: { value: 0 }, uT: { value: 0 } }, lots = [];
  const pelage = (u) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, commun, u); s.vertexShader = POIL_T + s.vertexShader.replace('#include <beginnormal_vertex>', POIL_N).replace('#include <begin_vertex>', POIL); }; m.customProgramCacheKey = () => 'poil'; return m; };
  const fil = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const os = new Map(), racine = new THREE.Group(), monde = new THREE.Group(), points = [], volumes = []; let tissu = null; const suiveurs = [];
  for (const p of d.pieces) {
    const parent = p.parent ? os.get(p.parent) : p.nom === 'corps' ? null : os.get('corps'), pivot = V(...p.pivot), g = new THREE.Group(), dedans = new THREE.Group();
    dedans.position.copy(pivot).negate(); g.add(dedans); g.position.copy(pivot); if (parent) { g.position.sub(parent.pivot); parent.g.add(g); } else racine.add(g);
    const u = { uV: { value: V() }, uW: { value: V() }, uC: { value: pivot } }, laine = pelage(u), T = p.trame ? new Tissu(p.trame) : null; if (T) { tissu = T; T.lisser(T.r); }
    for (const s of p.solides) {
      let G; if (s.s) G = new THREE.SphereGeometry(1, 36, 24); else if (s.c) G = new THREE.CapsuleGeometry(s.c[0], s.c[1], 6, 20); else { G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(d.buffer.slice(d.base + s.m[0], d.base + s.m[0] + s.m[1] * 12)), 3)); G.setIndex(new THREE.BufferAttribute(new Uint16Array(d.buffer, d.base + s.m[2], s.m[3]), 1)); G.computeVertexNormals(); }
      const t = s.mat, M = t.v || t.sh ? new THREE.MeshPhysicalMaterial({ color: t.c, roughness: t.r, clearcoat: t.v || 0, sheen: t.sh ? 0.6 : 0, sheenColor: new THREE.Color(t.sh || '#000'), sheenRoughness: 0.5 }) : new THREE.MeshStandardMaterial({ color: t.c, roughness: t.r, side: t.d ? THREE.DoubleSide : THREE.FrontSide });
      const m = new THREE.Mesh(G, M), K = new THREE.Matrix4().fromArray(s.M); m.applyMatrix4(K); m.castShadow = m.receiveShadow = true;
      if (T && s.trame) { m.frustumCulled = false; monde.add(m); suiveurs.push(new Fond(T, m, s.trame)); } else dedans.add(m);
      if ((s.s || s.c) && !/^(oeil|cape|echarpe)/.test(p.nom) && !t.v) volumes.push({ ou: dedans, M: K, c: s.c, marge: /^(bras|avant)/.test(p.nom) ? 0.3 : 0.4 });
    }
    for (const b of p.brins) {
      const n = b.n, P = new Uint16Array(d.buffer, d.base + b.o, n * 5), Q = new Int16Array(d.buffer, d.base + b.o + n * 10, n * 4), C = new Uint8Array(d.buffer, d.base + b.o + n * 18, n * 3);
      const I = new THREE.InstancedMesh(formes[b.f], b.f === 2 ? fil : laine, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = V(), ech = V(), K = new THREE.Color();
      for (let i = 0; i < n; i++) { pos.set(demi(P[i * 5]), demi(P[i * 5 + 1]), demi(P[i * 5 + 2])); const w = demi(P[i * 5 + 3]); ech.set(w, w, demi(P[i * 5 + 4])); q.set(Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]).normalize(); I.setMatrixAt(i, M.compose(pos, q, ech)); K.setRGB(C[i * 3] / 255, C[i * 3 + 1] / 255, C[i * 3 + 2] / 255); I.setColorAt(i, K); if (i % 7 === 0 && !T) points.push(pos.clone()); }
      I.castShadow = I.receiveShadow = true; I.frustumCulled = false; if (T && b.uv !== undefined) { monde.add(I); suiveurs.push(new Mailles(T, I, new Int16Array(d.buffer, d.base + b.uv, n * 2))); } else dedans.add(I); if (b.f < 2) lots.push([I, n]);
    }
    os.set(p.nom, { nom: p.nom, g, dedans, pivot, parent, u, bout: p.bout ? V(...p.bout).normalize() : null, fin: p.fin ? V(...p.fin) : null, a: V(), v: V(), but: V(), ici: V(), vit: V(), acc: V(), qm: new THREE.Quaternion(), pv: V(), pw: V(), neuf: true });
  }
  // les points qui peuvent toucher le sol : l'enveloppe, dans une vingtaine de directions
  const centre = os.get('corps').pivot, appuis = []; for (let i = 0; i < 60; i++) { const y = 1 - (2 * (i + 0.5)) / 60, r = Math.sqrt(1 - y * y), a = i * 2.39996, n = V(r * Math.cos(a), y, r * Math.sin(a)); let m = -1e9, k = null; for (const p of points) { const x = p.dot(n); if (x > m) { m = x; k = p; } } if (k) appuis.push(k.clone().sub(centre).addScaledVector(n, 0.12)); }
  const reglerQualite = (q) => { commun.uLarge.value = Math.pow(q, -0.42); for (const [I, n] of lots) I.count = Math.round(n * q); };
  const ombrePoil = (oui) => { for (const [I] of lots) I.castShadow = oui; };
  // ce que la cape ne traverse pas, là où c'est maintenant
  const K = new THREE.Matrix4(), S = new THREE.Matrix4(), x = V(), y = V(), corps = volumes.map((v) => (v.c ? { a: [0, 0, 0], b: [0, 0, 0], r: v.c[0] + v.marge, l2: 1 } : { i: null, m: null }));
  const obstacles = () => { volumes.forEach((v, n) => { K.multiplyMatrices(v.ou.matrixWorld, v.M); const o = corps[n]; if (v.c) { x.set(0, v.c[1] / 2, 0).applyMatrix4(K).toArray(o.a); y.set(0, -v.c[1] / 2, 0).applyMatrix4(K).toArray(o.b); o.l2 = Math.max(1e-4, x.distanceToSquared(y)); } else { x.setFromMatrixScale(K); S.makeScale(1 + v.marge / x.x, 1 + v.marge / x.y, 1 + v.marge / x.z); K.multiply(S); o.m = K.elements.slice(); o.i = K.invert().elements.slice(); } }); return corps; };
  return { formes, racine, monde, os, appuis, reglerQualite, ombrePoil, centre, commun, tissu, suiveurs, obstacles };
}

// ---------------------------------------------------------------- comme il est mou : raideur, frein, souplesse vers le bas, angle au plus, élan
const MOLLESSE = [[/^tete/, [105, 11, 0.28, 0.6, 0.004]], [/^bras/, [46, 5.5, 0.75, 1.2, 0.022]], [/^avant/, [60, 6, 0.6, 0.9, 0.02]], [/^jambe/, [60, 7, 0.45, 0.7, 0.012]], [/^mollet/, [70, 7, 0.3, 0.6, 0.01]], [/^pied/, [90, 8, 0.15, 0.4, 0.006]], [/^oreille/, [120, 6.5, 0.25, 0.55, 0.03]], [/^echarpe/, [34, 3.4, 0.85, 1.3, 0.04]], [/^cape/, [26, 4, 0.75, 1.15, 0.03]]];
const HAUT = V(0, 1, 0), BAS = V(0, -1, 0), X = V(1, 0, 0), Q4 = () => new THREE.Quaternion(), TOUR = Math.PI * 2;
/** Un membre en deux morceaux : comment les tourner pour que son bout aille en « but » (s, e, w : épaule, coude, poignet au repos). */
function plier(s, e, w, but, pole, q1, q2, garde, vite) {
  const l1 = e.distanceTo(s), l2 = w.distanceTo(e), u = but.clone().sub(s), d = borne(u.length(), Math.abs(l1 - l2) + 0.05, (l1 + l2) * 0.998); u.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), p = pole.clone().addScaledVector(u, -pole.dot(u)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
  if (garde) { if (garde.lengthSq() > 0.1) { garde.addScaledVector(u, -garde.dot(u)); if (garde.lengthSq() > 1e-3) { garde.normalize(); if (garde.dot(p) < -0.95) garde.addScaledVector(V(0, 0, 1).cross(u), 0.4); p.lerpVectors(garde, p.clone(), vite).normalize(); } } garde.copy(p); }      // le coude ne saute pas d'un côté à l'autre
 
  const coude = u.clone().multiplyScalar(a).addScaledVector(p, h), main = u.multiplyScalar(d).sub(coude);
  q1.setFromUnitVectors(e.clone().sub(s).normalize(), coude.normalize()); q2.setFromUnitVectors(w.clone().sub(e).normalize(), main.applyQuaternion(q1.clone().invert()).normalize());
}

// ---------------------------------------------------------------- les petites choses qui volent autour de lui : cœurs, étoiles, notes, confettis
const TEINTES = { coeur: ['#F0507E', '#FF7FA3', '#E23A6B'], etoile: ['#FFC93C', '#FFB01F', '#FFE07A'], note: ['#7C5CE0', '#3FA7D6', '#F0507E'], confetti: ['#F0507E', '#FFC93C', '#3FA7D6', '#5BC98B', '#7C5CE0'], z: ['#7A5A66', '#B9BCE6'], feuille: ['#7FA58C', '#8FB49B', '#94B58A'], goutte: ['#F0A21E', '#F7B93E'], eau: ['#FFFFFF', '#E3F6FB', '#CDEEF6'], flocon: ['#FFFFFF'] };
function dessin(type, teinte) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); g.fillStyle = teinte; g.strokeStyle = teinte; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  if (type === 'coeur') { g.moveTo(0, 46); g.bezierCurveTo(-62, 2, -50, -48, -22, -46); g.bezierCurveTo(-8, -45, 0, -34, 0, -24); g.bezierCurveTo(0, -34, 8, -45, 22, -46); g.bezierCurveTo(50, -48, 62, 2, 0, 46); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-22, -24, 9, 6, -0.7, 0, TOUR); g.fill(); }
  else if (type === 'etoile') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 24 : 50; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineWidth = 10; g.stroke(); g.fill(); }
  else if (type === 'note') { g.ellipse(-20, 34, 19, 14, -0.35, 0, TOUR); g.fill(); g.lineWidth = 9; g.beginPath(); g.moveTo(-3, 32); g.lineTo(-3, -44); g.bezierCurveTo(6, -22, 34, -24, 26, 8); g.stroke(); }
  else if (type === 'confetti') g.fillRect(-30, -18, 60, 36); else if (type === 'eau' || type === 'flocon') { const d = g.createRadialGradient(0, 0, 0, 0, 0, 58); d.addColorStop(0, teinte); d.addColorStop(0.45, teinte); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(-60, -60, 120, 120); } else if (type === 'goutte') { g.arc(0, 8, 26, 0, TOUR); g.fill(); } else if (type === 'feuille') { g.moveTo(0, -56); g.quadraticCurveTo(30, 0, 0, 56); g.quadraticCurveTo(-24, 0, 0, -56); g.fill(); }
  else { g.lineWidth = 15; g.moveTo(-30, -34); g.lineTo(30, -34); g.lineTo(-30, 34); g.lineTo(30, 34); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
class Eclats {
  constructor(scene) { this.g = new THREE.Group(); scene.add(this.g); this.l = []; this.mats = {}; }
  lancer(type, n, ou, v) { this.mats[type] ??= TEINTES[type].map((c) => dessin(type, c)); for (let i = 0; i < n && this.l.length < 190; i++) { const h = () => Math.random() * 2 - 1, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.mats[type][(Math.random() * this.mats[type].length) | 0], transparent: true, depthWrite: false, toneMapped: false })); m.position.copy(ou).add(type === 'flocon' ? V(h() * v[0], h() * 2, h() * v[2]) : V(h(), h(), h()).multiplyScalar(0.5)); this.g.add(m); this.l.push({ m, type, t: 0, d: ({ z: 3, confetti: 2.2, eau: 0.85, flocon: 6 }[type] || 1.5) * (0.8 + Math.random() * 0.5), v: type === 'flocon' ? V(h(), -2, h()) : V(h() * v[0] + (v[3] || 0), v[1] * (0.45 + 0.6 * Math.random()), h() * v[2] + (v[4] || 0)), r: h() * 3, a: type === 'z' || type === 'note' ? h() * 0.25 : h() * 0.6, s: ({ confetti: 0.75, z: 1.2, coeur: 1.65, etoile: 1.2, note: 1.5, feuille: 0.7, goutte: 0.4, eau: 0.75, flocon: 0.5 }[type]) * (0.7 + 0.6 * Math.random()) }); } }
  pas(dt) { this.l = this.l.filter((e) => { e.t += dt; if (e.t > e.d) { this.g.remove(e.m); e.m.material.dispose(); return false; } const k = e.t / e.d; e.v.y -= dt * { coeur: -0.6, etoile: 9, note: -0.4, confetti: 11, z: 0, feuille: 7, goutte: 14, eau: 21, flocon: 4.4 }[e.type]; e.v.multiplyScalar(Math.exp(-dt * (e.type === 'etoile' ? 0.8 : 1.5))); e.m.position.addScaledVector(e.v, dt); if (e.type === 'coeur' || e.type === 'z' || e.type === 'flocon') e.m.position.x += Math.sin(e.t * 4 + e.r) * dt * 0.9; if (e.type !== 'eau' && e.m.position.y < 0.3) { e.m.position.y = 0.3; e.v.multiplyScalar(0.5); } if (e.type === 'etoile' || e.type === 'confetti' || e.type === 'feuille') e.a += e.r * dt; e.m.material.rotation = e.a; const s = e.s * doux(0, 0.18, k) * (e.type === 'z' ? 0.6 + k * 1.1 : 1); e.m.scale.set(s, s * (e.type === 'confetti' ? 0.25 + 0.75 * Math.abs(Math.cos(e.t * 7 + e.r)) : 1), 1); e.m.material.opacity = 1 - doux(0.65, 1, k); return true; }); }
}

// ---------------------------------------------------------------- ce qu'une animation peut demander au doudou
const VIDE = () => ({ tx: 0, ty: 0, tz: 0, cx: 0, cy: 0, cz: 0, bond: 0, bas: 0, ecrase: 0, yeux: 1, rire: 0, replie: 0, px: 0, pz: 0, tourne: 0, avance: 0, ma: 0, recule: 0, vole: 0, vx: 0, vy: 0, vz: 0, dx: 0, dy: 1, dz: 0, vr: 0, pointe: 0, roule: 0, assis: 0, souffle: 0, chute: 0, lat: 0, pan: 0, monde: 0, tient: 0, mange: 0, ox: 0, oy: 1, oz: 0, tire: 0, mache: 0, mer: 0, vague: 0, surf: 0, gh: 0, gx: 0, gz: 0, ecart: 0, nuit: 0, lun: 0, boom: 0, libre: 0, bx: 0, by: 0, bz: 0, bt: 0, bi: 0, copain: 0, kt: 0, brise: 0, bonnet: 0, page: 0, ukulele: 0, livre: 0, coco: 0 });
class Demandes {
  constructor(eclat, sonner) { this.eclat = (type, n, ou, v) => eclat(type, n, ou, v); this.son = sonner; this.B = {}; this.vider(); this.commencer(); }
  commencer() { this.fait = new Set(); this.rythme = new Map(); }
  /** Un son qui dure tant qu'on le demande : g, son volume ; f, sa force ; pan, son côté. */
  boucle(nom, g, f = 0, pan = 0) { this.B[nom] = { g, f, pan }; }
  vider() { this.B = {}; this.c = VIDE(); this.mp = 0; this.m = { D: { p: V(), w: 0, c: V(1, -0.55, -0.45) }, G: { p: V(), w: 0, c: V(-1, -0.55, -0.45) } }; }
  main(k, x, y, z, w, coude) { const m = this.m[k]; m.p.set(x, y, z); m.w = borne(w, 0, 1); if (coude) m.c.set(...coude); }
  tete(x, y, z) { this.c.tx += x; this.c.ty += y; this.c.tz += z; } corps(x, y, z) { this.c.cx += x; this.c.cy += y; this.c.cz += z; }
  bond(h) { this.c.bond += h; } accroupi(h) { this.c.bas += h; } ecrase(e) { this.c.ecrase += e; } yeux(f) { this.c.yeux *= f; } rire(w) { this.c.rire = Math.max(this.c.rire, w); } replie(a) { this.c.replie += a; } pas(x, z) { this.c.px += x; this.c.pz += z; }
  tourne(a) { this.c.tourne += a; } avance(z) { this.c.avance += z; } marche(phase, a) { this.mp = phase; this.c.ma = Math.max(this.c.ma, a); } recule(k) { this.c.recule = Math.max(this.c.recule, k); } pointe(h) { this.c.pointe += h; } roule(a) { this.c.roule += a; } assis(a) { this.c.assis = a; } souffle(s) { this.c.souffle += s; } chute(k) { this.c.chute = k; }
  vole(v, p, d, r) { Object.assign(this.c, { vole: v, vx: p[0], vy: p[1], vz: p[2], dx: d[0], dy: d[1], dz: d[2], vr: r }); }
  /** Ce qu'il prend dans les mains ; la page qui tourne ; le vent dans sa cape ; son bonnet ; ce qui s'écrit dans sa bulle. */
  objet(nom, w, page = 0) { this.c[nom] = w; if (nom === 'livre') this.c.page = page; } brise(w) { this.c.brise = w; } bonnet(w) { this.c.bonnet = w; } bulle(t) { this.dire?.(t); }
  /** Il va de côté ; la caméra regarde de côté. */
  cote(x) { this.c.lat += x; } cadre(x) { this.c.pan += x; } mache(a) { this.c.mache = a; } nuit(n) { this.c.nuit = n; } lunettes(k) { this.c.lun = k; } ecart(e) { this.c.ecart += e; }
  /** Son arbre lui tend sa branche (ou le pot de miel arrive) ; ce qu'il tient à la main, vers où c'est pointé, et ce qu'il en a déjà mangé. */
  monde(m, tire = 0) { this.c.monde = m; this.c.tire = tire; } gouter(w, [x, y, z], mange) { Object.assign(this.c, { tient: w, ox: x, oy: y, oz: z, mange }); }
  /** La mer et sa vague ; la planche : hauteur, et comment elle penche. */
  mer(m, vague) { this.c.mer = m; this.c.vague = vague; } houle(x, z, v) { return houle(x, z, this.temps, v); } surf(w, h, gx, gz) { Object.assign(this.c, { surf: w, gh: h, gx, gz }); }
  boomerang(w, libre, [x, y, z], tour, incl) { Object.assign(this.c, { boom: w, libre, bx: x, by: y, bz: z, bt: tour, bi: incl }); } copain(w, t) { this.c.copain = w; this.c.kt = t; }
  /** Vrai une seule fois, quand t passe le seuil. */
  passe(t, seuil, cle = '') { const k = seuil + '/' + cle; if (t < seuil || t > seuil + 0.6 || this.fait.has(k)) return false; this.fait.add(k); return true; }
  /** Vrai une fois par période. */
  chaque(t, periode) { const n = Math.floor(t / periode), a = this.rythme.get(periode); this.rythme.set(periode, n); return a !== undefined && a !== n; }
}

/** Met le doudou dans la page. options : { q: finesse du pelage (0 à 1), tourner: l'adulte peut tourner autour, fond, toujours: il vit sans arrêt, sinon seulement quand on s'occupe de lui } */
export function creer(boite, d, { q = 0.8, tourner = true, fond = '#EBD8CD', quandGeste = () => {}, quandFini = () => {}, photo = false, toujours = false, decor = true, sons: avecSons = true } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: !fond, powerPreference: 'high-performance', preserveDrawingBuffer: photo });
  const FIN = Math.min(devicePixelRatio || 1, Math.min(screen.width, screen.height) < 820 ? 2 : 1.6); r.setPixelRatio(FIN); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.18; boite.prepend(r.domElement); r.domElement.style.display = 'block';
  const s = new THREE.Scene(); s.background = fond ? new THREE.Color(fond) : null; const ciel = new THREE.HemisphereLight('#FFF6EE', '#B79E94', 1.6); s.add(ciel);
  const cle = new THREE.DirectionalLight('#FFF3E4', 2.6); cle.position.set(-9, 22, 15); cle.target.position.set(0, 6, 0); cle.castShadow = true; cle.shadow.mapSize.set(1536, 1536); Object.assign(cle.shadow.camera, { left: -15, right: 15, top: 16, bottom: -13, near: 1, far: 60 }); cle.shadow.bias = -0.0006; cle.shadow.normalBias = 0.03; s.add(cle, cle.target);
  const dos = new THREE.DirectionalLight('#E4EAFF', 1.1); dos.position.set(11, 9, -12); s.add(dos);
  const sol = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.ShadowMaterial({ opacity: 0.2 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; s.add(sol);
  // l'ombre simple des appareils modestes : une tache douce sous lui
  const tc = document.createElement('canvas'); tc.width = tc.height = 128; { const g = tc.getContext('2d'), a = g.createRadialGradient(64, 64, 4, 64, 64, 62); a.addColorStop(0, 'rgba(70,45,45,.42)'); a.addColorStop(1, 'rgba(70,45,45,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); }
  const tache = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tc), transparent: true, depthWrite: false })); tache.rotation.x = -Math.PI / 2; tache.position.y = 0.02; tache.scale.set(13, 9, 1); tache.visible = false; s.add(tache);
  const pays = fond && decor ? d.pays || '' : '';
  const D = monter(d), O = (n) => D.os.get(n); s.add(D.racine, D.monde); D.reglerQualite(q); D.ombrePoil(photo);
  let M = null, planch = null, boome = null, copain = null, venir = null, plaque = 1;

  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 300), viseur = V(0, 6.7, 0), o = new OrbitControls(cam, r.domElement); o.enabled = tourner; o.enablePan = false; o.enableDamping = true; o.minDistance = 10; o.maxDistance = 80; o.maxPolarAngle = Math.PI * 0.55; o.minPolarAngle = 0.2;
  const recul = () => Math.max(pays ? 41 : 39, (pays ? 30 : 29) / Math.max(0.35, cam.aspect)); let trajet = null, sale = 3, loin = 0; const FACE = -17, PLONGE = pays ? 0.085 : 0.15;      // un peu de côté : on voit sa cape
  const place = (a, k = 1, y = pays ? 7.3 : 6.7) => { const t = (a * Math.PI) / 180, D0 = recul() * k; return { p: V(Math.sin(t) * D0, y + D0 * PLONGE, Math.cos(t) * D0), c: V(0, y, 0) }; };
  const taille = () => { const w = boite.clientWidth || innerWidth, h = boite.clientHeight || innerHeight; cam.aspect = w / h; cam.updateProjectionMatrix(); r.setSize(w, h); if (!tourne) { const v = place(FACE); cam.position.copy(v.p); o.target.copy(v.c); } sale = 3; }; let tourne = false; o.addEventListener('start', () => { tourne = true; trajet = null; });
  new ResizeObserver(taille).observe(boite); taille(); { const v = place(FACE); cam.position.copy(v.p); o.target.copy(v.c); o.update(); }
  M = new Monde(s, { aime: d.aime, pays, commun: D.commun, brin: D.formes[0], face: FACE }); if (!fond) M.g.visible = false; M.nu = !fond;

  // ---------- l'état
  const haut = HAUT.clone(), hautBut = HAUT.clone(), solV = V(), eclats = new Eclats(s), ici = V(), qIci = Q4(), P = new Demandes((type, n, ou, v) => { if (geste === 'dodo' && vie < 0.05) return; const c = ou ? V(...ou) : V(0, 7, 0).sub(D.centre).applyQuaternion(qIci); if (ou) c.applyAxisAngle(HAUT, dern.c?.tourne || 0).add(V(ici.x, (dern.c?.bond || 0) + (dern.c?.gh || 0), ici.z)); else c.add(ici); eclats.lancer(type, n, c, v); }, (nom, o) => { journal.push(nom); sons?.jouer(nom, o); }), dern = {}, journal = [], sons = photo || !avecSons ? null : new Sons();
  const ambiance = { monde: 0, mer: 0, vague: 0, nuit: 0 }; let pan = 0, voix = -1, tient = -1, parle = 0, finit = -1, apres = '', attendu = false, remous = 0, pause = 0, capteur = 0, agitation = -9, dernierePose = V(0, 1, 0), geste = '', tg = 0, avantC = null, hauteur = 7, temps = 0, fige = false, vie = toujours ? 1 : 0, vifJusque = 0, cligne = 2.5, regardX = 0, regardY = 0, regarde = -9, rx = 0, ry = 0;
  // ses habits : taillés sur sa tête à la première fois, puis portés ou non
  const TAILLES = { lunettes, casquette, chapeau, bonnet }, porte = {}; let tour = null;
  const habit = (nom) => { if (porte[nom]) return porte[nom]; tour ??= crane(D, d); const g = TAILLES[nom](tour), dehors = new THREE.Group(), c = tour.C.clone().add(V(0, nom === 'lunettes' ? 0.4 : 1.6, nom === 'lunettes' ? 1.8 : 0)); g.position.copy(c).negate(); dehors.position.copy(c); dehors.add(g); dehors.visible = false; tour.T.dedans.add(dehors); return (porte[nom] = { g, dehors, c, oui: false, k: 0, v: 0 }); };
  // ce qu'il tient devant lui : [comment c'est fait, où, tourné comment, quelle taille]
  const TENUS = { ukulele: [ukulele, [-0.75, 8.1, 3.15], [0.06, -0.12, 0.27], 0.92], livre: [livre, [0, 8.35, 4.6], [-0.62, 0, 0], 0.95], coco: [coco, [0, 9.0, 4.5], [0.1, 0, 0], 0.95] }, tenus = {};
  const mains = { D: { p: V(), v: V(), e: V(), on: false }, G: { p: V(), v: V(), e: V(), on: false } }, secousse = V();
  const vif = (n = 8) => { vifJusque = Math.max(vifJusque, temps + n); fige = false; sale = 3; };
  /** Ce que sent le capteur, dans le repère du doudou (x : sa gauche→droite, y : le haut de sa tête, z : devant), en g. */
  function pose(x, y, z) { const n = Math.hypot(x, y, z); if (n < 0.05) return; capteur = temps; if (Math.abs(n - 1) > 0.35) agitation = temps; const a = V(x, y, z), bouge = a.distanceTo(dernierePose); if (fige && bouge < 0.06 && a.clone().divideScalar(n).distanceTo(haut) < 0.05) return;      // le capteur parle sans arrêt : posé, il ne le réveille pas
    secousse.addScaledVector(a.clone().sub(dernierePose), 1); dernierePose.lerp(a, 0.5); if (n > 0.6 && n < 1.5) { a.divideScalar(n); if (a.distanceTo(hautBut) > 0.045) hautBut.copy(a); } else hautBut.lerp(a.divideScalar(n), 0.15).normalize(); if (hautBut.y > 0.985) hautBut.copy(HAUT); if (bouge > 0.05) vif(5); fige = false; sale = 3; }
  const AUTREMENT = { calme: 'dodo', bercer: 'calin' };
  function porter(nom, oui) { if (!TAILLES[nom]) return false; const h = habit(nom); h.oui = oui ?? !h.oui; if (h.oui) for (const x of ['casquette', 'chapeau']) if (nom !== 'lunettes' && x !== nom && porte[x]) porte[x].oui = false; vif(8); return h.oui; }
  /** Le kangourou n'est cherché que si on l'appelle. */
  const appeler = () => (venir ??= fetch(new URL('./kangourou.bin', import.meta.url)).then((x) => { if (!x.ok) throw new Error('kangourou'); return x.arrayBuffer(); }).then((b) => { const K = monter(lireDoudou(b)); K.reglerQualite(Math.min(1, 0.35 + q * 0.7) * plaque * 0.85); K.ombrePoil(false); K.commun.uVent = D.commun.uVent; copain = new Copain(K, s); }));
  function faire(nom) { nom = AUTREMENT[nom] || nom; if (nom === 'copain' && !copain) { attendu = true; appeler().then(() => { attendu = false; faire(nom); }).catch(() => { attendu = false; faire('saute'); }); return; } if (TAILLES[nom] && nom !== 'bonnet') { const o = porter(nom); if (o) nom = 'style'; else return quandGeste(nom); } if (nom === 'reveil' && geste !== 'dodo') return quandGeste(nom); tient = -1; if (!ANIMATIONS[nom] || (nom === 'dodo' && geste === 'dodo')) return; if (dern.c) { avantC = { mp: P.mp, kt: dern.c.kt, c: { ...dern.c }, m: { D: { ...dern.m.D, p: dern.m.D.p.clone(), c: dern.m.D.c.clone() }, G: { ...dern.m.G, p: dern.m.G.p.clone(), c: dern.m.G.c.clone() } } }; for (const k of ['tourne', 'roule']) avantC.c[k] -= Math.round(avantC.c[k] / TOUR) * TOUR; } geste = nom; tg = 0; finit = -1; P.commencer(); vif(Math.min(ANIMATIONS[nom].d, 14) + 6); quandGeste(nom); }
  /** Il finit toujours ce qu'il fait. Une demande faite entre-temps attend son tour (une seule : la dernière). Rend « fait », « apres », « mis » (un habit) ou « deja ». */
  const occupe = () => attendu || (geste !== '' && geste !== 'dodo' && geste !== 'style' && geste !== 'ecoute');
  function demander(nom) {
    nom = AUTREMENT[nom] || nom; if (TAILLES[nom]) { if (occupe() || geste === 'dodo') porter(nom); else faire(nom); return 'mis'; } if (!ANIMATIONS[nom]) return ''; if (nom === geste) { apres = ''; return 'deja'; }
    if (geste === 'dodo') { faire('reveil'); apres = nom === 'reveil' ? '' : nom; return 'apres'; } if (occupe()) { apres = nom; return 'apres'; } faire(nom); return 'fait';
  }
  /** Il parle pendant n secondes (0 : il a fini) ; on l'arrête tout de suite. */
  const parler = (n) => { voix = n > 0 ? temps + n : temps; vif(n + 6); }, arreter = () => { apres = ''; voix = tient = temps; faire('stop'); },
    /** Il écoute, la main à l'oreille, au plus n secondes. */
    ecouter = (n) => { if (geste === 'dodo') { faire('reveil'); apres = 'ecoute'; } else if (geste !== 'ecoute') faire('ecoute'); tient = temps + n; };
  const regard = (x, y) => { regardX = borne(x, -1, 1); regardY = borne(y, -1, 1); regarde = temps; vif(5); };
  const vent = (x, y, z) => { const t = temps, c = dern.c, a = 0.55 + 0.45 * Math.sin(t * 0.62), f = c?.vole || 0; const w = [vie * (a * (17 * Math.sin(t * 0.71 + z * 0.1) + 6 * Math.sin(t * 2.6 - y * 0.6 + x * 0.3)) + 5), vie * a * (7 + 7 * Math.sin(t * 2.2 + x * 0.5)), vie * a * (-13 + 9 * Math.sin(t * 1.6 + x * 0.45 + y * 0.25))]; if (c?.brise) { w[2] -= 26 * c.brise; w[1] += (9 + 7 * Math.sin(t * 7 + x * 0.8)) * c.brise; w[0] += 9 * Math.sin(t * 5.2 + y * 0.5) * c.brise; } const sf = c?.surf || 0; if (sf > 0) { w[0] -= 24 * sf; w[1] += (7 + 7 * Math.sin(t * 8 + x * 0.7)) * sf; w[2] += 5 * Math.sin(t * 6.3 + y * 0.6) * sf; } if (f > 0) { const n = 36 * f, u = Math.sin(t * 9 + x * 0.8 + z * 0.8) * 7 * f; w[0] -= c.dx * n; w[1] -= c.dy * n - 26 * f - u; w[2] -= c.dz * n; } return w; };

  const qC = Q4(), qB = Q4(), qT = Q4(), qY = Q4(), qV = Q4(), qG = Q4(), Q = Q4(), a1 = Q4(), a2 = Q4(), a3 = Q4(), E = new THREE.Euler(), C = V(), Pm = V(), tmp = V(), tmp2 = V(), hVit = { v: 0 }, basis = new THREE.Matrix4(), hInv = Q4();
  function avancer(dt) {
    if (fige) return false;
    temps += dt; const cible = toujours || temps < vifJusque ? 1 : 0; vie += (cible - vie) * (1 - Math.exp(-dt * 1.3)); if (!cible && vie < 0.012) vie = 0;
    // 1) ce qu'on lui demande
    P.vider(); P.temps = temps; const V0 = ANIMATIONS[geste]?.libre; if (V0) { if (finit < 0 && tg > V0 && temps > Math.max(voix, tient)) finit = tg; P.env = doux(0, 0.4, tg) * (finit < 0 ? 1 : 1 - doux(0, 0.45, tg - finit)); } P.aime = M.aime; const A = geste && ANIMATIONS[geste]; if (A) { tg += dt; if (tg >= A.d || (A.libre && finit >= 0 && tg - finit > 0.5)) { const g = geste; geste = ''; setTimeout(() => { const n = apres; apres = ''; if (n && !geste) faire(n); else if (!n) quandFini(g); }); } else A.f(tg, P); }
    const c = P.c; parle += ((temps < voix ? 1 : 0) - parle) * (1 - Math.exp(-dt * 9)); if (parle > 0.01) { const y = 0.5 + 0.5 * Math.sin(temps * 3.7), z = Math.sin(temps * 15); c.mache = Math.max(c.mache, parle * (0.5 + 0.5 * y)); c.tx += 0.035 * parle * Math.sin(temps * 7.3) + 0.018 * parle * z * y; c.tz += 0.03 * parle * Math.sin(temps * 3.1); c.ecrase += 0.007 * parle * z * y; } if (!A) { c.souffle += vie * Math.sin(temps * 1.9); c.px += 0.1 * vie * Math.sin(temps * 0.7); c.cz += 0.012 * vie * Math.sin(temps * 0.7 + 0.4); c.tz += 0.035 * vie * Math.sin(temps * 0.55); c.ty += 0.05 * vie * Math.sin(temps * 0.41); }
    if (avantC) { const e = doux(0, 0.32, tg); if (e >= 1 || !A) avantC = null; else { if (!c.ma) P.mp = avantC.mp; const garde = !c.copain, lance = !c.boom ? ['bx', 'by', 'bz', 'bt', 'bi', 'libre'].map((n) => [n, avantC.c[n]]) : []; for (const k in c) c[k] = avantC.c[k] + (c[k] - avantC.c[k]) * e; for (const k of ['D', 'G']) { const n = P.m[k], a = avantC.m[k]; if (a.w > 0.02) { if (n.w > 0.02) { n.p.lerpVectors(a.p, n.p.clone(), e); n.c.lerpVectors(a.c, n.c.clone(), e); } else { n.p.copy(a.p); n.c.copy(a.c); } n.w = a.w + (n.w - a.w) * e; } if (garde) c.kt = avantC.kt; for (const [n, v] of lance) c[n] = v; } } }
    dern.c = c; dern.m = P.m;
    const vu = temps - regarde < 2.5 && geste !== 'dodo' ? 1 : 0; rx += (regardX * vu - rx) * (1 - Math.exp(-dt * 4)); ry += (regardY * vu - ry) * (1 - Math.exp(-dt * 4)); c.ty += 0.42 * rx; c.tx += 0.22 * ry;
    // 2) où est le haut : le vrai doudou, ou la chute jouée
    const vise = hautBut.clone(), sansCapteur = temps - capteur > 4 || !capteur; if (c.chute > 0 && sansCapteur) vise.lerp(tmp.set(0.12, 0.05, -1), c.chute).normalize();
    if (geste === 'danse' && temps - agitation < 1.2) vise.copy(HAUT);      // secoué, il danse : debout, même si le capteur ne sait plus où est le haut
    haut.lerp(vise, 1 - Math.exp(-dt * 9)).normalize(); if (haut.distanceToSquared(vise) < 1e-6) haut.copy(vise); const droit = doux(0.9, 0.985, haut.y);
    // 3) le corps entier
    qB.setFromUnitVectors(haut, HAUT); qT.setFromEuler(E.set(c.cx, c.cy, c.cz)); a1.setFromAxisAngle(X, c.roule); qC.copy(a1).multiply(qT).multiply(qB); qY.setFromAxisAngle(HAUT, c.tourne); Q.copy(qY).multiply(qC);
    let bas = 1e9; for (const p of D.appuis) bas = Math.min(bas, solV.copy(p).applyQuaternion(qB).y); hauteur = Math.max(-bas - 0.1, hauteur + (-bas - hauteur) * (1 - Math.exp(-dt * 14)));      // jamais sous le sol
    const plat = Math.abs(-bas - hauteur);
    const sy = 1 + c.ecrase + 0.006 * c.souffle, sx = 1 - c.ecrase * 0.55 + 0.008 * c.souffle; C.set(c.px, hauteur - (c.bas + 4.0 * c.assis) * droit, c.pz).add(tmp.set(0, -2, 0)).sub(tmp.applyQuaternion(qT));
    Pm.copy(C).applyQuaternion(qY); Pm.y = C.y * sy + c.bond; Pm.z += c.avance; Pm.x += c.lat;
    if (c.vole > 0) { const y = V(c.dx, c.dy, c.dz).normalize(), z = V(0, -1, 0).addScaledVector(y, y.y).normalize(), x = y.clone().cross(z); qV.setFromRotationMatrix(basis.makeBasis(x, y, z)); qV.premultiply(a1.setFromAxisAngle(y, c.vr)); Q.slerp(qV, c.vole); Pm.addScaledVector(tmp.set(c.vx, c.vy, c.vz), c.vole); }
    if (c.surf > 0) { qG.setFromEuler(E.set(c.gx, 0, c.gz)); tmp.set(c.lat, 0, c.avance); Pm.sub(tmp).applyQuaternion(qG).add(tmp); Pm.y += c.gh; Q.premultiply(qG); }
    ici.copy(Pm); qIci.copy(Q); D.racine.quaternion.copy(Q); D.racine.scale.set(sx, sy, sx + 0.012 * c.souffle); D.racine.position.copy(Pm).sub(tmp.copy(D.centre).multiply(D.racine.scale).applyQuaternion(Q));
    // 4) ce qui est mou : la pesanteur, l'élan, les secousses
    const monde = new Map(); let agite = plat + haut.distanceToSquared(vise) * 10; hInv.copy(Q).invert(); const se = secousse; for (const b of D.os.values()) b.but.set(0, 0, 0); const tb = O('tete'); if (tb) tb.but.set(c.tx, c.ty, c.tz);
    for (const b of D.os.values()) {
      const qp = b.parent ? monde.get(b.parent.nom) : Q; if (!b.bout) { monde.set(b.nom, qp.clone().multiply(b.g.quaternion)); continue; }
      const [k, f, souple, max, elan] = (MOLLESSE.find((m) => m[0].test(b.nom)) || [0, [60, 7, 0.3, 0.5, 0.01]])[1]; a1.copy(qp).invert(); const g = tmp.copy(BAS).applyQuaternion(a1);
      b.but.addScaledVector(b.bout.clone().cross(g).sub(b.bout.clone().cross(BAS)), souple); b.v.addScaledVector(b.bout.clone().cross(tmp2.copy(b.acc).applyQuaternion(a1)), -elan * dt * 60 * 0.09).addScaledVector(b.bout.clone().cross(se), -3.2 * souple - 0.6);
      b.v.addScaledVector(b.but.clone().sub(b.a).multiplyScalar(k).addScaledVector(b.v, -f), dt); b.a.addScaledVector(b.v, dt); const l = b.a.length(), lim = max + 0.5; if (l > lim) { b.a.multiplyScalar(lim / l); b.v.multiplyScalar(0.6); }
      agite += b.v.lengthSq() * 0.2 + (b.appui > 0 ? 0 : b.but.distanceToSquared(b.a)); if (b.appui > 0) b.appui -= dt; b.g.quaternion.setFromAxisAngle(l > 1e-5 ? tmp.copy(b.a).normalize() : HAUT, Math.min(l, lim)); monde.set(b.nom, qp.clone().multiply(b.g.quaternion));
    }
    se.multiplyScalar(Math.exp(-dt * 16));
    // 5) les mains vont où on leur dit, avec un peu d'élan ; les pieds restent par terre
    for (const [k, sg] of [['D', 1], ['G', -1]]) {
      const b = O('bras' + k), f = O('avant' + k), n = P.m[k], h = mains[k]; if (n.w > 0.001) { if (!h.on) { h.p.copy(n.p); h.v.set(0, 0, 0); h.on = true; } h.v.addScaledVector(tmp.copy(n.p).sub(h.p), 420 * dt).multiplyScalar(Math.exp(-dt * 27)); h.p.addScaledVector(h.v, dt); if (f && f.fin) { plier(b.pivot, f.pivot, f.fin, h.p, n.c, a1, a2, h.e, 1 - Math.exp(-dt * 16)); b.g.quaternion.slerp(a1, n.w); f.g.quaternion.slerp(a2, n.w); } else { a1.setFromUnitVectors(b.bout, tmp.copy(h.p).sub(b.pivot).normalize()); b.g.quaternion.slerp(a1, n.w); } } else { h.on = false; h.e.set(0, 0, 0); }
      const j = O('jambe' + k), m = O('mollet' + k), p = O('pied' + k); if (!p || droit <= 0) continue; const A0 = p.pivot, pas = Math.sin(P.mp + (sg > 0 ? 0 : Math.PI)), leve = c.ma * Math.max(0, pas), rr = Math.abs(c.roule % TOUR), enl = Math.max(c.vole, doux(0, 0.5, Math.min(rr, TOUR - rr)));
      const T = V(A0.x + sg * c.ecart, A0.y + leve + 0.55 * c.pointe + 1.5 * c.replie, A0.z + 0.9 * c.ma * Math.cos(P.mp + (sg > 0 ? 0 : Math.PI)) + 0.8 * c.replie); if (c.assis) T.lerp(tmp.set(sg * 2.45, 1.25, 4.15 + c.pz), c.assis);
      T.sub(C).applyQuaternion(a3.copy(qC).invert()).add(D.centre); if (enl > 0) T.lerp(tmp.set(A0.x + 0.15 * Math.sin(temps * 7 + sg) * c.vole, A0.y + 1.7 * c.replie, A0.z + 1.0 * c.replie - 0.3 * c.vole + 0.35 * Math.sin(temps * 8 + sg * 1.5) * c.vole), enl);
      plier(j.pivot, m.pivot, A0, T, tmp2.set(sg * 0.4, 0, 1), a1, a2); j.g.quaternion.slerp(a1, droit); m.g.quaternion.slerp(a2, droit); a3.multiply(a1.setFromAxisAngle(X, 0.55 * c.pointe - 1.2 * c.assis + 0.45 * c.replie + 0.35 * leve)); if (enl > 0) a3.slerp(a1.setFromAxisAngle(X, 0.5), enl); a2.copy(j.g.quaternion).multiply(m.g.quaternion).invert().multiply(a3); p.g.quaternion.slerp(a2, droit);
    }
    // couché, un membre mou ne passe pas à travers le sol
    if (droit < 0.5) { D.racine.updateMatrixWorld(true); for (const [h, b, r] of [['jambeD', 'molletD', 1], ['jambeG', 'molletG', 1], ['brasD', 'avantD', 0.68], ['brasG', 'avantG', 0.68]]) { const H = O(h), B = O(b); if (!B || !B.fin) continue; const haute = () => tmp.copy(B.fin).applyMatrix4(B.dedans.matrixWorld).y; if (haute() >= r) continue; const q1 = H.g.quaternion.clone(), q2 = B.g.quaternion.clone(); let x = 0, y = 1; H.g.quaternion.identity(); B.g.quaternion.identity(); H.g.updateMatrixWorld(true); const l = Math.min(r, haute() - 0.02); a1.identity(); for (let i = 0; i < 7; i++) { const m = (x + y) / 2; H.g.quaternion.slerpQuaternions(q1, a1, m); B.g.quaternion.slerpQuaternions(q2, a1, m); H.g.updateMatrixWorld(true); if (haute() < l) x = m; else y = m; } H.g.quaternion.slerpQuaternions(q1, a1, y); B.g.quaternion.slerpQuaternions(q2, a1, y); H.g.updateMatrixWorld(true); for (const m of [H, B]) { m.a.multiplyScalar(1 - y); m.v.multiplyScalar(y > 0.002 ? 0.3 : 1); m.appui = 0.4; } } }
    // les yeux : il cligne, il rit, il dort
    cligne -= dt * (vie > 0 || geste ? 1 : 0); if (cligne < -0.16) cligne = 2 + Math.random() * 3.5; const cil = cligne < 0 ? 1 - Math.sin((Math.PI * -cligne) / 0.16) : 1, oeil = Math.max(0.07, Math.min(1.5, c.yeux * cil * (1 - 0.42 * c.rire))); for (const n of ['oeilG', 'oeilD']) { const b = O(n); if (b) b.g.scale.set(1 + 0.12 * Math.max(0, 1 - oeil) + 0.3 * Math.max(0, oeil - 1), oeil, 1); }
    if (c.mache) { const m = c.mache * Math.sin(temps * 15); tb.g.scale.set(1 + 0.014 * m, 1 - 0.03 * m, 1 + 0.014 * m); } else if (tb) tb.g.scale.set(1, 1, 1);
    // 6) ce que sent chaque morceau : sa vitesse couche le poil, son accélération fait suivre les oreilles et l'écharpe
    D.racine.updateMatrixWorld(true);
    for (const b of D.os.values()) { tmp.setFromMatrixPosition(b.g.matrixWorld); b.g.getWorldQuaternion(a1); if (b.neuf) { b.neuf = false; b.ici.copy(tmp); b.qm.copy(a1); } tmp2.copy(tmp).sub(b.ici).divideScalar(dt); b.acc.lerp(V().copy(tmp2).sub(b.vit).divideScalar(dt).clampLength(0, 260), 0.45); b.vit.copy(tmp2); b.ici.copy(tmp); a2.copy(b.qm).invert(); a2.premultiply(a1); if (a2.w < 0) a2.set(-a2.x, -a2.y, -a2.z, -a2.w); const w = V(a2.x, a2.y, a2.z).multiplyScalar(2 / dt); b.qm.copy(a1); a1.invert(); tmp2.applyQuaternion(a1); w.applyQuaternion(a1); const kv = 1 - Math.exp(-dt * 60); for (const [u, v, x] of [[b.u.uV.value, b.pv, tmp2], [b.u.uW.value, b.pw, w]]) { v.addScaledVector(x.clone().sub(u), 170 * dt).multiplyScalar(Math.exp(-dt * 13)); u.addScaledVector(v, dt * kv * 1.0 / Math.max(kv, 1e-3)); } agite += b.u.uV.value.lengthSq() * 0.002; }
    D.commun.uVent.value = vie * (0.55 + 0.45 * Math.sin(temps * 0.62)); D.commun.uT.value = temps;
    // 7) la cape
    if (D.tissu) { const M = O('corps').dedans.matrixWorld; if (!D.tissu.pose) { D.tissu.poser(M); D.tissu.pose = true; } D.tissu.pas(dt, M, D.obstacles(), vent, vie === 0 && !(geste && geste !== 'dodo')); agite += D.tissu.agite * 0.02; }
    // 8) son monde, ce qu'il tient, ce qu'il porte, qui vient le voir
    const rampe = (n, x, v) => (ambiance[n] += borne(x - ambiance[n], -v * dt, v * dt)); const av = O('avantD'), main = av?.fin ? tmp.copy(av.fin).addScaledVector(tmp2.copy(av.fin).sub(av.pivot).normalize(), 0.3).applyMatrix4(av.dedans.matrixWorld).clone() : ici.clone();
    M.maj({ ...c, monde: rampe('monde', c.monde, 1.8), mer: rampe('mer', c.mer, 1.4), vague: rampe('vague', c.vague, 1.4), nuit: rampe('nuit', c.nuit, 0.9) }, main, Q, temps, dt); if (M.nu) M.g.visible = sol.visible = false; if (M.eau) M.eau.material.uniforms.uB.value.set(c.lat, c.surf * doux(3.5, 0.8, c.gh - houle(c.lat, c.avance, temps, c.vague)), c.avance);
    { const n = M.pays ? ambiance.nuit : 0; ciel.intensity = 1.6 - 1.02 * n; cle.intensity = 2.6 - 1.9 * n; cle.color.setRGB(1 - 0.45 * n, 0.9 - 0.2 * n, 0.78 + 0.22 * n); dos.intensity = 1.1 + 0.9 * n; } sol.visible = r.shadowMap.enabled && ambiance.mer < 0.4 && !M.sansOmbre; tache.visible = !r.shadowMap.enabled && ambiance.mer < 0.4;
    if (c.surf > 0.01) { if (!planch) { planch = planche(); s.add(planch); } planch.visible = true; planch.scale.setScalar(doux(0, 1, c.surf)); planch.position.set(c.lat, c.gh, c.avance); planch.quaternion.copy(qG).multiply(qY); } else if (planch) planch.visible = false;
    if (c.boom > 0.01) { if (!boome) { boome = boomerang(); s.add(boome); } boome.visible = true; boome.scale.setScalar(c.boom); boome.position.copy(main).lerp(tmp.set(c.bx, c.by, c.bz), c.libre); boome.quaternion.setFromEuler(E.set(c.bi, 0, 0)).multiply(a1.setFromAxisAngle(tmp2.set(0, 0, 1), c.bt)); if (c.libre < 1) boome.quaternion.slerp(a2.copy(Q).multiply(a1.setFromAxisAngle(tmp2.set(0, 0, 1), c.bt)), 1 - c.libre); } else if (boome) boome.visible = false;
    if (copain) copain.maj(c.copain, c.kt, temps, dt); if (c.lun > 0 && !porte.lunettes) habit('lunettes'); if (c.bonnet > 0 && !porte.bonnet) habit('bonnet');
    for (const n in TENUS) { if (c[n] < 0.01) { if (tenus[n]) tenus[n].visible = false; continue; } if (!tenus[n]) { const [fait, p, rot, e] = TENUS[n]; tenus[n] = fait(); tenus[n].position.set(...p); tenus[n].rotation.set(...rot); tenus[n].userData.e = e; O('corps').dedans.add(tenus[n]); } const g = tenus[n]; g.visible = true; g.scale.setScalar(g.userData.e * c[n]); if (g.userData.page) { g.userData.page.rotation.y = -Math.PI * c.page * 0.96; g.userData.page.visible = c.page > 0.01; } }
    for (const n in porte) { const h = porte[n], b = (h.oui && !(c.bonnet > 0.5 && (n === 'chapeau' || n === 'casquette'))) || (n === 'lunettes' && c.lun > 0.5) || (n === 'bonnet' && c.bonnet > 0.5) ? 1 : 0; h.v += ((b - h.k) * 190 - h.v * 19) * dt; h.k += h.v * dt; if (!b && h.k < 0.03) { h.k = 0; h.v = 0; } h.dehors.visible = h.k > 0.02; h.dehors.scale.setScalar(Math.max(0.01, h.k)); h.dehors.position.copy(h.c).add(tmp.set(0, 2.6 * Math.max(0, 1 - h.k), 0)); agite += Math.abs(b - h.k) + Math.abs(h.v) * 0.1; if (n === 'chapeau') { h.g.updateWorldMatrix(true, false); pendre(h.g, s, dt, h.k > 0.6); } }
    eclats.pas(dt); pan += (c.pan - pan) * (1 - Math.exp(-dt * 3)); loin += (c.recule - loin) * (1 - Math.exp(-dt * 3.5)); if (loin < 1e-3) loin = 0;
    tache.position.set(Pm.x, 0.02, Pm.z); { const e = borne(1 - 0.07 * (c.bond + c.vole * c.vy), 0.45, 1); tache.scale.set(13 * e, 9 * e, 1); }
    // personne ne s'en occupe : tout se pose, puis plus rien n'est calculé (couché sur sa cape, elle frémirait sans fin : on n'attend pas plus de 4 s)
    remous = agite; if (cible === 0 && vie === 0 && (!geste || geste === 'ecoute' || (geste === 'dodo' && tg > 9)) && !eclats.l.length && ambiance.mer === 0 && ambiance.monde === 0) { pause += dt; if (agite < 0.05 || pause > 4) fige = true; } else pause = 0;
    return true;
  }
  const poserTissu = () => { if (D.tissu) { D.tissu.lisser(); for (const x of D.suiveurs) x.suivre(); } };
  // le flou de mouvement : chaque image garde un peu de la précédente
  let trace = null, traceOk = false; const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uI: { value: null }, uA: { value: 0 } }, vertexShader: 'varying vec2 vP; void main() { vP = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D uI; uniform float uA; varying vec2 vP; void main() { gl_FragColor = vec4(texture2D(uI, vP).rgb, uA); }', transparent: true, depthTest: false, depthWrite: false })), scene2 = new THREE.Scene(); quad.frustumCulled = false; scene2.add(quad); const zero = new THREE.Vector2(), taille2 = new THREE.Vector2();
  const filer = (part) => { if (!fond) return; r.getDrawingBufferSize(taille2); if (!trace || trace.image.width !== taille2.x || trace.image.height !== taille2.y) { trace?.dispose(); trace = new THREE.FramebufferTexture(taille2.x, taille2.y); trace.minFilter = trace.magFilter = THREE.LinearFilter; quad.material.uniforms.uI.value = trace; traceOk = false; } if (traceOk && part > 0.02) { quad.material.uniforms.uA.value = part; const a = r.autoClear, o = r.shadowMap.needsUpdate; r.autoClear = false; r.shadowMap.needsUpdate = false; r.render(scene2, cam); r.autoClear = a; r.shadowMap.needsUpdate = o; } r.copyFramebufferToTexture(trace, zero); traceOk = true; };
  // Ce qui arrivera plus tard (la mer, le copain…) passe une première fois à l'image, minuscule : la carte graphique l'a déjà quand il apparaît, et rien ne saccade.
  const tiede = [], rechauffer = (o) => { if (o) { tiede.push(o); sale = 3; } };
  const rendre = () => { const chauds = tiede.splice(0).map((o) => { const v = [o, o.visible, o.scale.clone(), o.material?.opacity]; o.visible = true; if (o.material?.opacity !== undefined && !o.material.uniforms) o.material.opacity = 0.004; else if (!o.material?.uniforms) o.scale.setScalar(1e-4); o.updateMatrixWorld(true); return v; }); rendreVraiment(); for (const [o, v, e, op] of chauds) { o.visible = v; o.scale.copy(e); if (op !== undefined) o.material.opacity = op; } };
  const rendreVraiment = () => { const p = cam.position.clone(); if (Math.abs(pan) > 1e-3) { cam.updateMatrixWorld(); cam.position.addScaledVector(V().setFromMatrixColumn(cam.matrixWorld, 0), pan); } if (loin) { cam.position.addScaledVector(p.clone().sub(o.target), 0.5 * loin); cam.position.y += 1.6 * loin; } r.render(s, cam); cam.position.copy(p); };

  // ---------- la boucle : on ne dessine que ce qui change ; un appareil lent perd d'abord les ombres, puis de la finesse
  let t0 = performance.now(), niveau = 0, vivant = true, images = 0, moyenne = 16, change = 0, avantMoy = 0, vain = 0;
  // [finesse de l'image, part des brins, les brins font de l'ombre, il y a des ombres] : du moins visible au plus visible. Seul le passage sans ombre se remarque.
  const NIVEAUX = [[1, 1, false, true], [0.9, 0.8, false, true], [0.8, 0.62, false, true], [0.7, 0.5, false, true], [0.6, 0.4, false, false], [0.5, 0.28, false, false]];
  const regler = (n) => { const [f, b, poil, ombre] = NIVEAUX[(niveau = n)]; r.setPixelRatio(Math.max(FIN * f, 0.75)); plaque = b; D.reglerQualite(q * b); D.ombrePoil(poil); M.qualite(b); if (copain) copain.K.reglerQualite(Math.min(1, 0.35 + q * 0.7) * b * 0.85); if (r.shadowMap.enabled !== ombre) { r.shadowMap.enabled = cle.castShadow = ombre; s.traverse((x) => { if (x.material) x.material.needsUpdate = true; }); } sale = 3; };
  const alleger = () => { if (niveau < NIVEAUX.length - 1) regler(niveau + 1); };
  // Sans carte graphique, tout est dessiné par le processeur : on part tout de suite au plus léger, et à huit images par seconde.
  let sansCarte = false; try { const gl = r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); sansCarte = /swiftshader|llvmpipe|basic render|software/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); } catch { /* inconnu */ }
  const CLE = 'eyzi-doudou-niveau'; if (sansCarte && !photo) regler(5); else if (!photo) { try { const [n, d] = (localStorage.getItem(CLE) || '').split('@').map(Number); if (n > 0 && n < 6 && Date.now() - d < 7 * 864e5) regler(n); } catch { /* rien de gardé */ } }
  function image(t) {
    if (!vivant) return; requestAnimationFrame(image); if (photo) return;
    if (sansCarte && t - t0 < 120) return;
    const reel = t - t0; t0 = t; if (document.hidden) return;
    let dt = Math.min(0.5, reel / 1000), bouge = false;       // une image lente rattrape le temps passé : il ne prend pas de retard sur le vrai
    const pas = Math.max(1, Math.ceil(dt / 0.0175)); for (let i = 0; i < pas; i++) bouge = avancer(dt / pas) || bouge; if (bouge) poserTissu(); sons?.tenir(bouge ? P.B : {});
    if (trajet) { trajet.t = Math.min(1, trajet.t + dt / 0.9); const e = 1 - Math.pow(1 - trajet.t, 3), A = new THREE.Spherical().setFromVector3(trajet.p0.clone().sub(trajet.c0)), B = new THREE.Spherical().setFromVector3(trajet.p.clone().sub(trajet.c)); let x = B.theta - A.theta; x = Math.atan2(Math.sin(x), Math.cos(x)); o.target.copy(trajet.c0).lerp(trajet.c, e); cam.position.setFromSpherical(new THREE.Spherical(A.radius + (B.radius - A.radius) * e, A.phi + (B.phi - A.phi) * e, A.theta + x * e)).add(o.target); if (trajet.t >= 1) trajet = null; sale = 2; }
    const tourneur = o.update();
    if (bouge) { sale = 9; if (images++ > 12 && reel < 400) { moyenne += (reel - moyenne) * 0.05;
      // moins de quarante images par seconde pendant une seconde et demie : on allège d'un cran. Si deux crans n'y font rien, la lenteur vient d'ailleurs : on arrête
      if (moyenne > 25 && t - change > 1500 && niveau < 5 && vain < 2) { vain = avantMoy && moyenne > avantMoy * 0.93 ? vain + 1 : 0; avantMoy = moyenne; change = t; moyenne = 20; alleger(); try { localStorage.setItem(CLE, niveau + '@' + Date.now()); } catch { /* tant pis */ } } } } else images = 0;
    if (sale || tourneur) { if (r.shadowMap.enabled && (bouge || sale)) r.shadowMap.needsUpdate = true; rendre(); filer(sale > 1 ? 0.38 * Math.pow(0.6, Math.max(0, reel / 16.7 - 1)) : 0); if (sale) sale--; }
  }
  const cache = () => sons?.taire(document.hidden); document.addEventListener('visibilitychange', cache); requestAnimationFrame(image);
  // la mer, la nuit, la planche, le copain : préparés un par un, tout de suite après son arrivée
  if (!photo && !sansCarte) { const etapes = [() => pays && M.mer(), () => pays && M.toiles.mer, () => pays && M.nuit(), () => { if (!planch) { planch = planche(); planch.visible = false; s.add(planch); } return planch; }, () => { if (!boome) { boome = boomerang(); boome.visible = false; s.add(boome); } return boome; }, () => habit('lunettes').dehors, () => M.tenu, () => appeler().then(() => { copain.g.visible = false; regler(niveau); return copain.g; })];
    (async () => { for (const e of etapes) { await new Promise((ok) => setTimeout(ok, 260)); if (!vivant) return; try { const o = await e(); if (!o?.isObject3D) continue; await r.compileAsync(s, cam); rechauffer(o); } catch { venir = copain ? venir : null; } } })(); }
  return { pose, faire, demander, parler, arreter, ecouter, tenir: (n) => { tient = n > 0 ? temps + n : -1; }, bulle: (f) => { P.dire = f; }, get parle() { return temps < voix; }, get occupe() { return occupe(); }, get apres() { return apres; }, porter, get porte() { return Object.keys(porte).filter((n) => porte[n].oui); }, appeler, regard, vif, alleger, liste: LISTE, vue: (a, k, y) => { tourne = true; const v = place(a, k, y); if (photo) { cam.position.copy(v.p); o.target.copy(v.c); o.update(); } else trajet = { t: 0, p0: cam.position.clone(), c0: o.target.clone(), ...v }; }, get niveau() { return niveau; }, get dort() { return geste === 'dodo'; },
    get etat() { return { haut: haut.toArray(), geste, bras: O('brasD')?.g.quaternion.toArray(), hauteur, triangles: r.info.render.triangles, niveau, vie, fige, remous, cape: D.tissu ? D.tissu.agite : -1 }; },
    taire: (oui) => sons?.taire(oui), detruire() { vivant = false; sons?.taire(true); sons?.c?.close?.(); document.removeEventListener('visibilitychange', cache); r.dispose(); r.domElement.remove(); }, _avancer: (n, voir = true) => { for (let i = 0; i < Math.round(n * 60); i++) avancer(1 / 60); if (!voir) return; poserTissu(); r.shadowMap.needsUpdate = true; rendre(); }, _film: (dt, ombre = true, part = 0.38) => { const n = Math.ceil(dt * 60); for (let i = 0; i < n; i++) avancer(dt / n); poserTissu(); r.shadowMap.needsUpdate = ombre; rendre(); filer(part); }, _regler: (n) => regler(n), _journal: journal, _pretCopain: () => !!copain && !tiede.length, _D: D, _sol: sol, _M: M };
}

// ---------------------------------------------------------------- les gestes, d'après un accéléromètre (les règles de DoudouMoteur.cs)
export class Gestes {
  constructor(quand) { this.quand = quand; this.p = null; this.sec = []; this.pet = []; this.mvt = -99; this.choc = -99; this.repos = -1; this.dit = {}; this.bouge = false; }
  dire(n, t, delai) { if (t - (this.dit[n] ?? -99) < delai) return; this.dit[n] = t; this.quand(n); }
  /** Il penche d'un côté puis de l'autre, lentement, plusieurs fois, sans être soulevé comme quand on marche. */
  berce(x, y, z, n, t) {
    this.pet.push([t, x / n, y / n, z / n, n]); this.pet = this.pet.filter((v) => t - v[0] < 6.5); const l = this.pet; if (l.length < 12 || t - l[0][0] < 5.8 || l.some((v) => Math.abs(v[4] - 1) > 0.22)) return false;
    const m = [1, 2, 3].map((i) => l.reduce((a, v) => a + v[i], 0) / l.length); let A = 0, axe = [0, 0, 0]; for (const v of l) { const d = m.map((c, i) => v[i + 1] - c), k = Math.hypot(...d); if (k > A) { A = k; axe = d.map((c) => c / k); } } if (A < 0.05 || A > 0.6) return false;
    let cote = 0, r = 0; for (const v of l) { const s = m.reduce((a, c, i) => a + (v[i + 1] - c) * axe[i], 0), c = s > 0.35 * A ? 1 : s < -0.35 * A ? -1 : 0; if (c && c !== cote) { if (cote) r++; cote = c; } } return r >= 3;
  }
  /** x, y, z en g ; t en secondes, dix fois par seconde environ. */
  lire(x, y, z, t) {
    const n = Math.hypot(x, y, z); if (!this.p) { this.p = [x, y, z]; return; }
    const e = Math.hypot(x - this.p[0], y - this.p[1], z - this.p[2]); this.p = [x, y, z];
    if (e < 0.08) { if (this.repos < 0) this.repos = t; } else this.repos = -1; if (n > 2.2 || n < 0.4) this.choc = t;
    if (this.choc > -9 && this.repos >= this.choc && t - this.repos >= 1.2) { const joue = this.choc - (this.dit.danse ?? -99) < 1.5; this.choc = -99; if (!joue) { this.mvt = t; this.dire('tombe', t, 4); } }
    if (e > 0.8) this.sec.push(t); this.sec = this.sec.filter((v) => t - v < 3); if (this.sec.length >= 5 && t - this.sec[0] >= 1.5 && e > 0.8) { this.mvt = t; this.bouge = true; this.dire('danse', t, 6); }
    if (this.berce(x, y, z, n, t)) { this.mvt = t; this.dire('calin', t, 20); }
    if (e > 0.12) { if (!this.bouge) { this.bouge = true; this.quand('reveil'); } this.mvt = t; } else if (this.bouge && t - this.mvt > 25) { this.bouge = false; this.quand('dodo'); }
  }
}

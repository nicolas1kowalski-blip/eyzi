// 🧸 LE DOUDOU VIVANT : il lit un fichier de doudou (fabriqué par desktop/doudou), le dessine brin par brin, et le fait
// bouger comme le vrai. Deux sources : le capteur glissé dans la peluche (« pose » : où est le haut, « geste » : secoué,
// tombé, bercé…) et l'enfant, avec ses yeux ou son doigt (coucou, danse, câlin, dodo). Au repos, rien ne bouge et rien n'est redessiné.
import { THREE, OrbitControls } from './three-lib.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), borne = (x, a, b) => Math.min(b, Math.max(a, x)), doux = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- le fichier
const demi = (h) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return e === 0 ? s * f * 2 ** -24 : s * (1 + f / 1024) * 2 ** (e - 15); };
/** « EYZD1 », la taille du sommaire, le sommaire en JSON, puis les nombres. */
export function lireDoudou(buffer) {
  const o = new Uint8Array(buffer), td = new TextDecoder();
  if (td.decode(o.slice(0, 5)) !== 'EYZD1') throw new Error("Ce n'est pas un fichier de doudou.");
  const n = new DataView(buffer).getUint32(8, true), tete = JSON.parse(td.decode(o.slice(12, 12 + n)));
  return { ...tete, base: (12 + n + 3) & ~3, buffer };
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

/** Le doudou en morceaux articulés : { racine, os, appuis, reglerQualite }. */
export function monter(d) {
  const formes = [formeBrin(3, 3, 1.5), formeBrin(3, 3, 3.2), formeFil()], large = { value: 1 }, lots = [];
  const laine = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  laine.onBeforeCompile = (s) => { s.uniforms.uLarge = large; s.vertexShader = 'uniform float uLarge;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xy *= uLarge;'); };
  const fil = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const os = new Map(), racine = new THREE.Group(), points = [];
  for (const p of d.pieces) {
    const parent = p.parent ? os.get(p.parent) : p.nom === 'corps' ? null : os.get('corps'), pivot = V(...p.pivot), g = new THREE.Group(), dedans = new THREE.Group();
    dedans.position.copy(pivot).negate(); g.add(dedans); g.position.copy(pivot); if (parent) { g.position.sub(parent.pivot); parent.g.add(g); } else racine.add(g);
    for (const s of p.solides) {
      let G; if (s.s) G = new THREE.SphereGeometry(1, 36, 24); else if (s.c) G = new THREE.CapsuleGeometry(s.c[0], s.c[1], 6, 20); else { G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(d.buffer, d.base + s.m[0], s.m[1] * 3), 3)); G.setIndex(new THREE.BufferAttribute(new Uint16Array(d.buffer, d.base + s.m[2], s.m[3]), 1)); G.computeVertexNormals(); }
      const t = s.mat, M = t.v || t.sh ? new THREE.MeshPhysicalMaterial({ color: t.c, roughness: t.r, clearcoat: t.v || 0, sheen: t.sh ? 0.6 : 0, sheenColor: new THREE.Color(t.sh || '#000'), sheenRoughness: 0.5 }) : new THREE.MeshStandardMaterial({ color: t.c, roughness: t.r, side: t.d ? THREE.DoubleSide : THREE.FrontSide });
      const m = new THREE.Mesh(G, M); m.applyMatrix4(new THREE.Matrix4().fromArray(s.M)); m.castShadow = m.receiveShadow = true; dedans.add(m);
    }
    for (const b of p.brins) {
      const n = b.n, P = new Uint16Array(d.buffer, d.base + b.o, n * 5), Q = new Int16Array(d.buffer, d.base + b.o + n * 10, n * 4), C = new Uint8Array(d.buffer, d.base + b.o + n * 18, n * 3);
      const I = new THREE.InstancedMesh(formes[b.f], b.f === 2 ? fil : laine, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = V(), ech = V(), K = new THREE.Color();
      let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < n; i++) { pos.set(demi(P[i * 5]), demi(P[i * 5 + 1]), demi(P[i * 5 + 2])); const w = demi(P[i * 5 + 3]); ech.set(w, w, demi(P[i * 5 + 4])); q.set(Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]).normalize(); I.setMatrixAt(i, M.compose(pos, q, ech)); K.setRGB(C[i * 3] / 255, C[i * 3 + 1] / 255, C[i * 3 + 2] / 255); I.setColorAt(i, K); if (i % 7 === 0) { points.push(pos.clone()); } }
      I.castShadow = I.receiveShadow = true; I.frustumCulled = false; dedans.add(I); if (b.f < 2) lots.push([I, n]);
    }
    os.set(p.nom, { nom: p.nom, g, pivot, bout: p.bout ? V(...p.bout).normalize() : null, a: V(), v: V(), but: V() });
  }
  // les points qui peuvent toucher le sol : l'enveloppe, dans une vingtaine de directions
  const centre = os.get('corps').pivot, appuis = []; for (let i = 0; i < 60; i++) { const y = 1 - (2 * (i + 0.5)) / 60, r = Math.sqrt(1 - y * y), a = i * 2.39996, n = V(r * Math.cos(a), y, r * Math.sin(a)); let m = -1e9, k = null; for (const p of points) { const x = p.dot(n); if (x > m) { m = x; k = p; } } if (k) appuis.push(k.clone().sub(centre).addScaledVector(n, 0.12)); }
  const reglerQualite = (q) => { large.value = Math.pow(q, -0.42); for (const [I, n] of lots) I.count = Math.round(n * q); };
  return { racine, os, appuis, reglerQualite, centre };
}

// ---------------------------------------------------------------- comme il est mou : raideur, frein, souplesse vers le bas, angle au plus
const MOLLESSE = { tete: [70, 8, 0.28, 0.55], brasG: [42, 5, 0.75, 1.2], brasD: [42, 5, 0.75, 1.2], jambeG: [55, 6, 0.45, 0.7], jambeD: [55, 6, 0.45, 0.7], oreilleG: [95, 6, 0.25, 0.45], oreilleD: [95, 6, 0.25, 0.45], cape: [26, 4, 0.75, 1.15] };
const HAUT = V(0, 1, 0), BAS = V(0, -1, 0);
export const DUREES = { coucou: 3, danse: 5, calin: 4, tombe: 3.4, saute: 1.2, bercer: 6 };

/** Met le doudou dans la page. options : { q: finesse du pelage (0 à 1), tourner: l'adulte peut tourner autour, fond } */
export function creer(boite, d, { q = 0.8, tourner = true, fond = '#EBD8CD', quandGeste = () => {}, photo = false } = {}) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: !fond, powerPreference: 'high-performance', preserveDrawingBuffer: photo });
  let dpr = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(dpr); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.18; boite.prepend(r.domElement); r.domElement.style.display = 'block';
  const s = new THREE.Scene(); s.background = fond ? new THREE.Color(fond) : null; s.add(new THREE.HemisphereLight('#FFF6EE', '#B79E94', 1.6));
  const cle = new THREE.DirectionalLight('#FFF3E4', 2.6); cle.position.set(-9, 22, 15); cle.target.position.set(0, 6, 0); cle.castShadow = true; cle.shadow.mapSize.set(1536, 1536); Object.assign(cle.shadow.camera, { left: -13, right: 13, top: 13, bottom: -12, near: 4, far: 55 }); cle.shadow.bias = -0.0006; cle.shadow.normalBias = 0.03; s.add(cle, cle.target);
  const dos = new THREE.DirectionalLight('#E4EAFF', 1.1); dos.position.set(11, 9, -12); s.add(dos);
  const sol = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.ShadowMaterial({ opacity: 0.2 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; s.add(sol);
  // l'ombre simple des appareils modestes : une tache douce sous lui
  const tc = document.createElement('canvas'); tc.width = tc.height = 128; { const g = tc.getContext('2d'), a = g.createRadialGradient(64, 64, 4, 64, 64, 62); a.addColorStop(0, 'rgba(70,45,45,.42)'); a.addColorStop(1, 'rgba(70,45,45,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); }
  const tache = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tc), transparent: true, depthWrite: false })); tache.rotation.x = -Math.PI / 2; tache.position.y = 0.02; tache.scale.set(13, 9, 1); tache.visible = false; s.add(tache);
  const D = monter(d); s.add(D.racine); D.reglerQualite(q);

  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 300), viseur = V(0, 6.7, 0), o = new OrbitControls(cam, r.domElement); o.enabled = tourner; o.enablePan = false; o.enableDamping = true; o.minDistance = 10; o.maxDistance = 80; o.maxPolarAngle = Math.PI * 0.55; o.minPolarAngle = 0.2;
  const recul = () => Math.max(39, 29 / Math.max(0.35, cam.aspect)); let trajet = null, sale = 3;
  const place = (a, k = 1, y = 6.7) => { const t = (a * Math.PI) / 180, D0 = recul() * k; return { p: V(Math.sin(t) * D0, y + D0 * 0.15, Math.cos(t) * D0), c: V(0, y, 0) }; };
  const taille = () => { const w = boite.clientWidth || innerWidth, h = boite.clientHeight || innerHeight; cam.aspect = w / h; cam.updateProjectionMatrix(); r.setSize(w, h); if (!tourne) { const v = place(0); cam.position.copy(v.p); o.target.copy(v.c); } sale = 3; }; let tourne = false; o.addEventListener('start', () => { tourne = true; trajet = null; });
  new ResizeObserver(taille).observe(boite); taille(); { const v = place(-8); cam.position.copy(v.p); o.target.copy(v.c); o.update(); }

  // ---------- l'état
  const haut = HAUT.clone(), hautBut = HAUT.clone(), orient = new THREE.Quaternion(), avant = new THREE.Quaternion(), vit = V(), vitAvant = V(), secousse = V(), pos = V(0, 0, 0), solV = V();
  let capteur = 0, dernierePose = V(0, 1, 0), geste = '', tg = 0, dort = 0, dodo = false, hauteur = 0, temps = 0;
  /** Ce que sent le capteur, dans le repère du doudou (x : sa gauche→droite, y : le haut de sa tête, z : devant), en g. */
  function pose(x, y, z) { const n = Math.hypot(x, y, z); if (n < 0.05) return; capteur = temps; const a = V(x, y, z); secousse.addScaledVector(a.clone().sub(dernierePose), 0.9); dernierePose.lerp(a, 0.5); if (n > 0.6 && n < 1.5) hautBut.copy(a).divideScalar(n); else hautBut.lerp(a.divideScalar(n), 0.15).normalize(); if (hautBut.y > 0.985) hautBut.copy(HAUT); sale = 3; }
  function faire(nom) { if (nom === 'dodo') { dodo = true; geste = ''; } else if (nom === 'calme') { dodo = true; geste = ''; } else if (nom === 'reveil') { dodo = false; } else if (DUREES[nom]) { dodo = false; geste = nom; tg = 0; } sale = 3; quandGeste(nom); }
  const but = (n, x, y, z) => { const b = D.os.get(n); if (b) b.but.add(V(x, y, z)); };

  function avancer(dt) {
    temps += dt;
    // 1) où est le haut : le vrai doudou, ou la chute jouée
    const vise = hautBut.clone(); let bond = 0, avance = 0, roulis = 0, tangage = 0; const sansCapteur = temps - capteur > 4 || !capteur;
    if (geste) { tg += dt; if (tg >= DUREES[geste]) geste = ''; }
    const env = geste ? doux(0, 0.35, tg) * doux(0, 0.45, DUREES[geste] - tg) : 0;
    if (geste === 'tombe' && sansCapteur && tg < 2.4) vise.set(0.12, 0.05, -1).normalize();
    haut.lerp(vise, 1 - Math.exp(-dt * (geste === 'tombe' ? 9 : 8))).normalize(); if (haut.distanceToSquared(vise) < 1e-6) haut.copy(vise);
    for (const b of D.os.values()) b.but.set(0, 0, 0);
    // 2) ce qu'on lui demande
    if (geste === 'coucou') { but('brasD', 0, 0.15 * env, (1.25 + 0.3 * Math.sin(tg * 9)) * env); but('tete', 0, 0, 0.1 * Math.sin(tg * 4.5) * env); }
    if (geste === 'danse' ) { const p = tg * 6.6; roulis = 0.17 * Math.sin(p) * env; bond = 0.75 * Math.abs(Math.sin(p)) * env; but('brasD', 0, 0, (0.75 + 0.5 * Math.sin(p)) * env); but('brasG', 0, 0, (-0.75 + 0.5 * Math.sin(p)) * env); but('tete', 0, 0.12 * Math.sin(p) * env, -0.16 * Math.sin(p) * env); but('jambeD', 0, 0, 0.12 * Math.max(0, Math.sin(p)) * env); but('jambeG', 0, 0, 0.12 * Math.min(0, Math.sin(p)) * env); but('cape', 0.35 * env, 0, 0.2 * Math.sin(p) * env); }
    if (geste === 'calin') { const p = Math.sin(tg * 2.4); but('brasD', -0.35 * env, (-0.95 - 0.08 * p) * env, 0.35 * env); but('brasG', -0.35 * env, (0.95 + 0.08 * p) * env, -0.35 * env); but('tete', 0.16 * env, 0, 0.17 * env); tangage = 0.1 * env; roulis = 0.05 * p * env; avance = 5 * env; }
    if (geste === 'bercer') { roulis = 0.09 * Math.sin(tg * 2.2) * env; but('tete', 0.1 * env, 0, 0.1 * Math.sin(tg * 2.2) * env); }
    if (geste === 'saute') bond = 1.6 * Math.sin(Math.PI * borne(tg / 0.7, 0, 1));
    dort += ((dodo ? 1 : 0) - dort) * (1 - Math.exp(-dt * 2.2)); if (dort < 0.002) dort = 0; const souffle = dort * Math.sin(temps * 1.5);
    if (dort) { but('tete', 0.46 * dort + 0.02 * souffle, 0, 0.26 * dort); but('brasD', 0, 0, (-0.12 + 0.02 * souffle) * dort); but('brasG', 0, 0, (0.12 - 0.02 * souffle) * dort); }
    // 3) le corps entier
    const base = new THREE.Quaternion().setFromUnitVectors(haut, HAUT); base.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tangage, 0, roulis))); orient.copy(base);
    const dq = orient.clone().multiply(avant.clone().invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); vit.set(dq.x, dq.y, dq.z).multiplyScalar(2 / Math.max(dt, 1e-3)); const inv = orient.clone().invert(); vit.applyQuaternion(inv); const saccade = vitAvant.clone().sub(vit); vitAvant.copy(vit); avant.copy(orient);
    let bas = 1e9; for (const p of D.appuis) bas = Math.min(bas, solV.copy(p).applyQuaternion(orient).y); hauteur += (-bas - hauteur) * (1 - Math.exp(-dt * 14)); pos.set(0, hauteur + bond, avance);
    // 4) ce qui est mou : la pesanteur, l'élan, les secousses
    const g = BAS.clone().applyQuaternion(inv), se = secousse; let agite = 0;
    for (const b of D.os.values()) { if (!b.bout) continue; const [k, c, souple, max] = MOLLESSE[b.nom] || [60, 7, 0.3, 0.5];
      b.but.addScaledVector(b.bout.clone().cross(g).sub(b.bout.clone().cross(BAS)), souple); b.v.addScaledVector(saccade, 0.35).addScaledVector(b.bout.clone().cross(se), -3.2 * souple - 0.6);
      const f = b.but.clone().sub(b.a).multiplyScalar(k).addScaledVector(b.v, -c); b.v.addScaledVector(f, dt); b.a.addScaledVector(b.v, dt); const l = b.a.length(); if (l > max + 0.5) { b.a.multiplyScalar((max + 0.5) / l); b.v.multiplyScalar(0.6); }
      agite += b.v.lengthSq() + b.but.distanceToSquared(b.a); const an = b.a.length(); b.g.quaternion.setFromAxisAngle(an > 1e-5 ? b.a.clone().divideScalar(an) : HAUT, an); }
    se.multiplyScalar(Math.exp(-dt * 16));
    D.racine.quaternion.copy(orient); D.racine.position.copy(pos).sub(D.centre.clone().applyQuaternion(orient)).add(V(0, 0, 0)); D.os.get('corps').g.scale.set(1 + 0.012 * souffle, 1 + 0.006 * souffle, 1 + 0.02 * souffle);
    tache.position.set(0, 0.02, avance); { const e = 1 - 0.12 * bond; tache.scale.set(13 * e, 9 * e, 1); }
    return geste !== '' || dort > 0 || agite > 0.0006 || Math.abs(-bas - hauteur) > 0.004 || haut.distanceToSquared(vise) > 0;
  }

  // ---------- la boucle : on ne dessine que ce qui change ; un appareil lent perd d'abord les ombres, puis de la finesse
  let t0 = performance.now(), lent = 0, niveau = 0, vivant = true, images = 0, pair = 0;
  const alleger = () => { niveau++; if (niveau === 1) { r.shadowMap.enabled = false; cle.castShadow = false; sol.visible = false; tache.visible = true; s.traverse((x) => { if (x.material) x.material.needsUpdate = true; }); } else if (niveau === 2) { dpr = Math.min(dpr, 1); r.setPixelRatio(dpr); D.reglerQualite(q * 0.7); } else if (niveau === 3) D.reglerQualite(q * 0.42); else if (niveau === 4) { r.setPixelRatio(0.75); D.reglerQualite(q * 0.28); } sale = 3; };
  // Sans carte graphique, tout est dessiné par le processeur : on part tout de suite au plus léger, et à huit images par seconde.
  let sansCarte = false; try { const gl = r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); sansCarte = /swiftshader|llvmpipe|basic render|software/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); } catch { /* inconnu */ }
  if (sansCarte && !photo) for (let i = 0; i < 4; i++) alleger();
  function image(t) {
    if (!vivant) return; requestAnimationFrame(image);
    if (sansCarte && !photo && t - t0 < 120) return;
    const reel = t - t0; t0 = t; if (document.hidden) return;
    let dt = Math.min(0.5, reel / 1000), bouge = false;       // une image lente rattrape le temps passé : il ne prend pas de retard sur le vrai
    const pas = Math.max(1, Math.ceil(dt / 0.017)); for (let i = 0; i < pas; i++) bouge = avancer(dt / pas) || bouge;
    if (trajet) { trajet.t = Math.min(1, trajet.t + dt / 0.9); const e = 1 - Math.pow(1 - trajet.t, 3), A = new THREE.Spherical().setFromVector3(trajet.p0.clone().sub(trajet.c0)), B = new THREE.Spherical().setFromVector3(trajet.p.clone().sub(trajet.c)); let x = B.theta - A.theta; x = Math.atan2(Math.sin(x), Math.cos(x)); o.target.copy(trajet.c0).lerp(trajet.c, e); cam.position.setFromSpherical(new THREE.Spherical(A.radius + (B.radius - A.radius) * e, A.phi + (B.phi - A.phi) * e, A.theta + x * e)).add(o.target); if (trajet.t >= 1) trajet = null; sale = 2; }
    const tourneur = o.update();
    if (bouge) { sale = 2; if (images++ > 4 && !photo) { lent = reel > 180 ? lent + 4 : reel > 58 ? lent + 1 : Math.max(0, lent - 0.5); if (lent > 9 && niveau < 4) { lent = 0; alleger(); } } } else images = 0;
    if (sale || tourneur) { if (r.shadowMap.enabled && (bouge || sale)) r.shadowMap.needsUpdate = !bouge || (pair ^= 1) === 0 || photo; r.render(s, cam); if (sale) sale--; }
  }
  requestAnimationFrame(image);
  return { pose, faire, alleger, vue: (a, k, y) => { tourne = true; const v = place(a, k, y); trajet = { t: 0, p0: cam.position.clone(), c0: o.target.clone(), ...v }; }, get niveau() { return niveau; }, get dort() { return dodo; }, get etat() { return { haut: haut.toArray(), geste, bras: D.os.get('brasD')?.a.toArray(), hauteur, triangles: r.info.render.triangles, niveau }; }, detruire() { vivant = false; r.dispose(); r.domElement.remove(); }, _avancer: (n) => { for (let i = 0; i < n * 60; i++) avancer(1 / 60); r.shadowMap.needsUpdate = true; r.render(s, cam); } };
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

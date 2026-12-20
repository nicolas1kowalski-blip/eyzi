// Les petits chevaux en 3D (three.js), rendus UNE FOIS en images par rendre.js :
// le plateau (sans pions), un pion par couleur, et les faces du dé.
// Repère : le plateau est dans le plan XZ, Y vers le haut ; la caméra est
// devant (+Z), en surplomb. Le joueur 0 (Rouge, l'enfant) part du côté proche.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const COULEURS = ['#E8433A', '#2E7FE8', '#2FA34D', '#F2B90F'];
const R = 6, PAS = 12 / 14;
const HAUT_CASE = 0.14;                       // dessus des cases de la piste
export const HAUT_MARCHE = k => 0.12 + k * 0.06;
const HAUT_PODIUM = 0.56;
const START = [7, 21, 35, 49];

// ─── géométrie de la partie (mêmes règles que HorseGame.cs) ───
export function piste(abs) {
  const s = Math.floor(abs / 14), k = abs % 14;
  switch (s) {
    case 0: return [R - k * PAS, R];          // côté proche : de droite à gauche
    case 1: return [-R, R - k * PAS];         // côté gauche : vers le fond
    case 2: return [-R + k * PAS, -R];        // côté du fond : de gauche à droite
    default: return [R, -R + k * PAS];        // côté droit : vers nous
  }
}
const dirJoueur = p => { const [x, z] = piste(START[p]); const l = Math.hypot(x, z); return [x / l, z / l]; };
export function marche(p, k) { const [ux, uz] = dirJoueur(p); const d = 5.1 - (k - 1) * 0.7; return [ux * d, uz * d]; }
const CENTRE_ECURIE = [[3.2, 3.2], [-3.2, 3.2], [-3.2, -3.2], [3.2, -3.2]];
export function ecurie(p, h) { const [cx, cz] = CENTRE_ECURIE[p]; return [cx + ((h % 2) ? 0.56 : -0.56), cz + (h < 2 ? -0.5 : 0.5)]; }
export function arrivee(p, h) {
  // un petit carré de 2 × 2 dans le quart du podium qui fait face à son escalier
  const [ux, uz] = dirJoueur(p); const px = -uz, pz = ux, o = (h % 2) ? 0.27 : -0.27, d = h < 2 ? 0.86 : 0.4;
  return [ux * d + px * o, uz * d + pz * o];
}

// ─── petites aides ───
const col = c => new THREE.Color(c);
const fonce = (c, t) => col(c).lerp(new THREE.Color('#1B1030'), t);
const clair = (c, t) => col(c).lerp(new THREE.Color('#FFFFFF'), t);
function texte(w, h, dessin) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  dessin(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function decal(tex, taille, x, y, z, angle = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(taille, taille),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = angle; m.position.set(x, y + 0.003, z);
  m.receiveShadow = true;
  return m;
}
function rondRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// Une forme plate (dans XZ) extrudée vers le haut, de y0 à y0 + ep.
function dalle(forme, ep, mat, y0, biseau = 0.02) {
  const g = new THREE.ExtrudeGeometry(forme, { depth: ep, bevelEnabled: biseau > 0, bevelThickness: biseau, bevelSize: biseau, bevelSegments: 3, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
  return m;
}
const plastique = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: col(c), roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.18, ...o });

// ─── la lumière, la même pour le plateau et pour les pions ───
export function lumieres(scene) {
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#C9B38A', 1.15));
  const sol = new THREE.DirectionalLight('#FFF4E2', 2.3);
  sol.position.set(-7, 16, 9); sol.target.position.set(0, 0, 0);
  sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
  Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 50 });
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02; sol.shadow.radius = 6; sol.shadow.blurSamples = 16;
  scene.add(sol, sol.target);
  const contre = new THREE.DirectionalLight('#DDE8FF', 0.55); contre.position.set(8, 6, -6); scene.add(contre);
}

export function camera(aspect) {
  const c = new THREE.PerspectiveCamera(27, aspect, 1, 100);
  c.position.set(0, 22.2, 18.6); c.lookAt(0, 0, 0.9);
  c.updateMatrixWorld(true);
  return c;
}

// Les pions sont vus un peu plus DE FACE que le plateau (30° au lieu de 50°) :
// on voit bien le profil du cheval, comme dans les jeux de plateau dessinés.
export function cameraPion(aspect, haut = 30) {
  const c = new THREE.PerspectiveCamera(27, aspect, 1, 100), D = 28.6, a = haut * Math.PI / 180;
  c.position.set(0, 0.42 + D * Math.sin(a), D * Math.cos(a)); c.lookAt(0, 0.42, 0);
  c.updateMatrixWorld(true);
  return c;
}

// ═════════════ LE PION : un petit cheval sculpté sur son socle ═════════════
export function pion(couleur) {
  const g = new THREE.Group();
  const corps = plastique(couleur), criniere = plastique(fonce(couleur, 0.42)), blanc = plastique('#FFFFFF');

  // le socle tourné, avec son anneau blanc
  const profil = [[0, 0], [0.37, 0], [0.41, 0.02], [0.42, 0.06], [0.39, 0.09], [0.34, 0.11], [0.31, 0.14], [0.33, 0.17], [0.32, 0.2], [0.26, 0.22], [0, 0.22]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const socle = new THREE.Mesh(new THREE.LatheGeometry(profil, 72), corps);
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.022, 12, 72), blanc);
  anneau.rotation.x = Math.PI / 2; anneau.position.y = 0.165;
  g.add(socle, anneau);

  // la tête et l'encolure : un profil de cheval (tourné vers +X), extrudé et arrondi
  const s = new THREE.Shape();
  s.moveTo(-0.24, 0.2);
  s.bezierCurveTo(-0.30, 0.42, -0.25, 0.64, -0.15, 0.81);   // dos de l'encolure
  s.bezierCurveTo(-0.09, 0.91, -0.01, 0.98, 0.07, 0.97);    // la nuque
  s.bezierCurveTo(0.17, 0.96, 0.24, 0.87, 0.30, 0.75);      // le front
  s.bezierCurveTo(0.35, 0.67, 0.43, 0.61, 0.43, 0.53);      // le chanfrein, le bout du nez
  s.bezierCurveTo(0.43, 0.45, 0.36, 0.42, 0.29, 0.44);      // le dessous du museau
  s.bezierCurveTo(0.20, 0.46, 0.13, 0.51, 0.09, 0.53);      // la ganache
  s.bezierCurveTo(0.06, 0.44, 0.16, 0.34, 0.22, 0.27);      // la gorge, le poitrail
  s.bezierCurveTo(0.25, 0.23, 0.26, 0.21, 0.25, 0.2);
  s.lineTo(-0.24, 0.2);
  const tg = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.075, bevelSize: 0.06, bevelSegments: 6, curveSegments: 32 });
  tg.translate(0, 0, -0.1); tg.computeVertexNormals();
  const tete = new THREE.Mesh(tg, corps);
  g.add(tete);

  // la crinière : une rangée de mèches arrondies le long du dos de l'encolure
  const dos = new THREE.CubicBezierCurve(new THREE.Vector2(-0.24, 0.26), new THREE.Vector2(-0.31, 0.46), new THREE.Vector2(-0.24, 0.68), new THREE.Vector2(-0.12, 0.85));
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, p = dos.getPoint(t), d = dos.getTangent(t);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), criniere);
    m.scale.set(0.085, 0.075, 0.085 - Math.abs(t - 0.5) * 0.02);
    m.position.set(p.x - d.y * 0.03, p.y + d.x * 0.03, 0);
    m.rotation.z = Math.atan2(d.y, d.x);
    m.castShadow = true;
    g.add(m);
  }
  // la mèche du front
  const meche = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), criniere);
  meche.scale.set(0.09, 0.06, 0.09); meche.position.set(0.12, 0.95, 0); meche.rotation.z = -0.5; g.add(meche);

  // les oreilles
  for (const z of [-0.075, 0.075]) {
    const o = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 24), corps);
    o.position.set(-0.01, 1.04, z * 1.25); o.rotation.set(z * 1.6, 0, 0.28); o.castShadow = true; g.add(o);
    const dedans = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 16), plastique('#FFB3C6'));
    dedans.position.set(0.012, 1.03, z * 1.25 + Math.sign(z) * 0.02); dedans.rotation.set(z * 1.6, 0, 0.28); g.add(dedans);
  }
  // les yeux (blanc, pupille, reflet), des deux côtés
  for (const sz of [-1, 1]) {
    const oeil = new THREE.Mesh(new THREE.SphereGeometry(0.068, 24, 16), blanc);
    oeil.scale.z = 0.55; oeil.position.set(0.165, 0.79, sz * 0.172); g.add(oeil);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.044, 20, 14), plastique('#1E1433'));
    pup.scale.z = 0.5; pup.position.set(0.18, 0.785, sz * 0.195); g.add(pup);
    const ref = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
    ref.position.set(0.166, 0.805, sz * 0.217); g.add(ref);
    // la joue rose et le sourire
    const joue = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshStandardMaterial({ color: col('#FF8FB1'), transparent: true, opacity: 0.75, roughness: 0.6 }));
    joue.scale.set(1, 0.7, 0.25); joue.position.set(0.25, 0.63, sz * 0.178); g.add(joue);
    const bouche = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 20, Math.PI * 0.75), plastique('#1E1433'));
    bouche.position.set(0.345, 0.5, sz * 0.165); bouche.rotation.set(0, 0, Math.PI * 1.2); g.add(bouche);
    const nar = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), plastique(fonce(couleur, 0.6)));
    nar.scale.z = 0.6; nar.position.set(0.39, 0.53, sz * 0.12); g.add(nar);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.scale.setScalar(0.86);
  return g;
}

// ═════════════ LE PLATEAU ═════════════
export function plateau() {
  const g = new THREE.Group();

  // le bois du plateau (veinage dessiné)
  const veines = texte(1024, 1024, (c, w, h) => {
    c.fillStyle = '#C98A52'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const y = (i * 37) % h, a = 0.05 + (i % 5) * 0.02;
      c.strokeStyle = `rgba(110,62,28,${a})`; c.lineWidth = 2 + (i % 3) * 2;
      c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 64) c.lineTo(x, y + Math.sin(x / 140 + i) * 7); c.stroke();
    }
  });
  const bois = new THREE.MeshStandardMaterial({ map: veines, roughness: 0.55 });
  const socle = new THREE.Mesh(new RoundedBoxGeometry(15.4, 0.55, 15.4, 6, 0.22), bois);
  socle.position.y = -0.27; socle.receiveShadow = true; socle.castShadow = true; g.add(socle);
  // le rebord
  const bord = rondRect(15.4, 15.4, 0.7); bord.holes.push(rondRect(14.5, 14.5, 0.45));
  const veines2 = veines.clone(); veines2.wrapS = veines2.wrapT = THREE.RepeatWrapping; veines2.repeat.set(0.12, 0.12); veines2.needsUpdate = true;
  g.add(dalle(bord, 0.12, new THREE.MeshStandardMaterial({ map: veines2, roughness: 0.55 }), 0, 0.04));

  // la prairie
  // (texture qui se répète : les UV des formes extrudées sont en unités du monde)
  const herbe = texte(1024, 1024, (c, w, h) => {
    c.fillStyle = '#A8DC80'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const x = (i * 97.13) % w, y = (i * 57.71 + (i % 7) * 13) % h;
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(40,110,30,0.07)';
      c.beginPath(); c.ellipse(x, y, 3, 7, (i % 9) / 3, 0, 7); c.fill();
    }
  });
  herbe.wrapS = herbe.wrapT = THREE.RepeatWrapping; herbe.repeat.set(0.25, 0.25);
  g.add(dalle(rondRect(14.5, 14.5, 0.45), 0.01, new THREE.MeshStandardMaterial({ map: herbe, roughness: 0.9 }), 0.006, 0));

  // la route de sable sous la piste
  const route = rondRect(13.3, 13.3, 0.75); route.holes.push(rondRect(10.7, 10.7, 0.35));
  g.add(dalle(route, 0.012, new THREE.MeshStandardMaterial({ color: col('#F1DCAE'), roughness: 0.85 }), 0.018, 0.012));

  // les 56 cases (les départs sont à la couleur du joueur, avec une flèche)
  const fleche = texte(256, 256, (c, w) => {
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(70, 88); c.lineTo(150, 88); c.lineTo(150, 52); c.lineTo(212, 128); c.lineTo(150, 204); c.lineTo(150, 168); c.lineTo(70, 168); c.closePath(); c.fill();
  });
  for (let i = 0; i < 56; i++) {
    const [x, z] = piste(i), j = START.indexOf(i);
    const c = j >= 0 ? COULEURS[j] : '#FFFDF5';
    const caseM = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.12, 48), j >= 0 ? plastique(c) : new THREE.MeshPhysicalMaterial({ color: col(c), roughness: 0.4, clearcoat: 0.4 }));
    caseM.position.set(x, 0.02 + 0.06, z); caseM.castShadow = true; caseM.receiveShadow = true; g.add(caseM);
    if (j >= 0) {
      const [nx, nz] = piste((i + 1) % 56);
      g.add(decal(fleche, 0.56, x, HAUT_CASE, z, Math.atan2(-(nz - z), nx - x)));
    }
  }

  // les écuries : un enclos à la couleur du joueur, et son drapeau
  for (let p = 0; p < 4; p++) {
    const [cx, cz] = CENTRE_ECURIE[p], c = COULEURS[p];
    const pad = dalle(rondRect(2.5, 2.4, 0.3), 0.02, new THREE.MeshStandardMaterial({ color: clair(c, 0.38), roughness: 0.8 }), 0.018, 0.02);
    pad.position.x = cx; pad.position.z = cz; g.add(pad);
    const barre = plastique('#FFFFFF'), poteau = plastique(c);
    const coins = [[-1.25, -1.2], [1.25, -1.2], [1.25, 1.2], [-1.25, 1.2]];
    for (let k = 0; k < 4; k++) {
      const [ax, az] = coins[k], [bx, bz] = coins[(k + 1) % 4];
      for (let t = 0; t <= 2; t++) {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.3, 16), poteau);
        m.position.set(cx + ax + (bx - ax) * t / 2, 0.15, cz + az + (bz - az) * t / 2); g.add(m);
      }
      const l = Math.hypot(bx - ax, bz - az);
      for (const y of [0.13, 0.25]) {
        const b = new THREE.Mesh(new RoundedBoxGeometry(l, 0.05, 0.05, 2, 0.02), barre);
        b.position.set(cx + (ax + bx) / 2, y, cz + (az + bz) / 2); b.rotation.y = -Math.atan2(bz - az, bx - ax); g.add(b);
      }
    }
    // le drapeau, au coin du fond de l'enclos (côté extérieur)
    const fx = cx + Math.sign(cx) * 1.25, fz = cz - 1.2;
    const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 12), plastique('#FFFFFF'));
    mat.position.set(fx, 0.5, fz); g.add(mat);
    const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(0.5, -0.15); fs.lineTo(0, -0.3); fs.closePath();
    const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.02, bevelEnabled: false }); fg.translate(0.02, 0.98, -0.01);
    const drap = new THREE.Mesh(fg, plastique(c)); drap.position.set(fx, 0, fz); drap.rotation.y = Math.sign(cx) > 0 ? Math.PI : 0; g.add(drap);
  }

  // les escaliers : six marches qui montent vers le podium, numérotées
  for (let p = 0; p < 4; p++) {
    const c = COULEURS[p];
    for (let k = 1; k <= 6; k++) {
      const [x, z] = marche(p, k), y = HAUT_MARCHE(k);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, y, 48), plastique(clair(c, 0.08)));
      m.position.set(x, y / 2, z); m.castShadow = true; m.receiveShadow = true; g.add(m);
      const num = texte(256, 256, (cx) => {
        cx.strokeStyle = 'rgba(255,255,255,0.9)'; cx.lineWidth = 14; cx.beginPath(); cx.arc(128, 128, 104, 0, 7); cx.stroke();
        cx.fillStyle = '#FFFFFF'; cx.font = 'bold 150px Arial, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(String(k), 128, 138);
      });
      g.add(decal(num, 0.62, x, y, z));
    }
  }

  // le podium du centre, son anneau doré et son étoile
  const or = new THREE.MeshPhysicalMaterial({ color: col('#F2C14E'), metalness: 0.6, roughness: 0.3, clearcoat: 0.5 });
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.32, HAUT_PODIUM, 64), plastique('#FFFDF7'));
  pod.position.y = HAUT_PODIUM / 2; pod.castShadow = true; pod.receiveShadow = true; g.add(pod);
  const cerc = new THREE.Mesh(new THREE.TorusGeometry(1.29, 0.045, 12, 96), or); cerc.rotation.x = Math.PI / 2; cerc.position.y = HAUT_PODIUM * 0.62; g.add(cerc);
  const etoile = texte(512, 512, (c) => {
    c.fillStyle = 'rgba(242,193,78,0.95)'; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 80 : 190; c.lineTo(256 + r * Math.cos(a), 256 + r * Math.sin(a)); }
    c.closePath(); c.fill();
  });
  g.add(decal(etoile, 1.9, 0, HAUT_PODIUM, 0));

  // quelques buissons et fleurs aux quatre coins (hors de la piste)
  const feuille = new THREE.MeshStandardMaterial({ color: col('#5DB552'), roughness: 0.7 });
  for (const [x, z] of [[-6.75, -6.75], [6.75, -6.75], [-6.75, 6.75], [6.75, 6.75]]) {
    for (const [dx, dz, r] of [[0, 0, 0.32], [0.24, 0.1, 0.22], [-0.12, 0.24, 0.2]]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), feuille); b.position.set(x + dx, r * 0.8, z + dz); b.castShadow = true; g.add(b);
    }
  }
  g.traverse(o => { if (o.isMesh && o.receiveShadow !== false) o.receiveShadow = true; });
  return g;
}

// ═════════════ LE DÉ ═════════════
export function de() {
  const blanc = new THREE.MeshPhysicalMaterial({ color: col('#FFFCF4'), roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  const g = new THREE.Group();
  const cube = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 8, 0.16), blanc); cube.castShadow = true; g.add(cube);
  const point = new THREE.MeshPhysicalMaterial({ color: col('#2A1C4E'), roughness: 0.25, clearcoat: 0.6 });
  const rouge = new THREE.MeshPhysicalMaterial({ color: col('#E23B52'), roughness: 0.25, clearcoat: 0.6 });
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  // faces : 1 en haut (+Y), 6 en bas, 2 devant (+Z), 5 derrière, 3 à droite (+X), 4 à gauche
  const faces = [[1, [0, 1, 0]], [6, [0, -1, 0]], [2, [0, 0, 1]], [5, [0, 0, -1]], [3, [1, 0, 0]], [4, [-1, 0, 0]]];
  for (const [n, nrm] of faces) {
    const N = new THREE.Vector3(...nrm);
    const U = Math.abs(N.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const V = new THREE.Vector3().crossVectors(N, U);
    for (const [a, b] of P[n]) {
      // pastille bien visible : ellipsoïde aplati posé dans le plan de la face
      const m = new THREE.Mesh(new THREE.SphereGeometry(n === 1 ? 0.15 : 0.098, 24, 16), n === 1 ? rouge : point);
      const pos = N.clone().multiplyScalar(0.488).addScaledVector(U, a * 0.245).addScaledVector(V, b * 0.245);
      m.position.copy(pos);
      m.lookAt(pos.clone().add(N));
      m.scale.z = 0.26;
      g.add(m);
    }
  }
  return g;
}
// Orientation du dé pour que la face n soit EN HAUT (vers la caméra en surplomb).
export const FACE_EN_HAUT = {
  1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2],
};

export { THREE };

// 💾 CE QUE LA FAMILLE RÈGLE, gardé sur cet appareil seulement : les réglages,
// les pages déjà demandées (la même question redonne la même page, avec ce que
// l'enfant y choisit le plus en premier), « Mes mots », « Je veux dire… », les
// thèmes modifiés et le planning de la semaine. Les photos sont dans IndexedDB.
// Rien ne part sur un serveur.

const CLE = 'eyzi-web-v1';

export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export const MOMENTS = [
  { cle: 'matin', nom: 'Le matin', dire: 'Ce matin', demain: 'Demain matin', emoji: '🌅' },
  { cle: 'midi', nom: 'À midi', dire: 'À midi', demain: 'Demain midi', emoji: '🍽️' },
  { cle: 'apres-midi', nom: "L'après-midi", dire: 'Cet après-midi', demain: 'Demain après-midi', emoji: '☀️' },
  { cle: 'soir', nom: 'Le soir', dire: 'Ce soir', demain: 'Demain soir', emoji: '🌙' },
];

function vide() {
  const planning = {};
  JOURS.forEach((j) => { planning[j] = {}; MOMENTS.forEach((m) => { planning[j][m.cle] = []; }); });
  return {
    reglages: {
      prenom: '', age: '', genre: 'fille', cases: 6, mode: 'toucher', modeChoisi: false, essaiSouris: false, fixation: 900, decouverte: 2000, rangee: true, lireQuestion: false, voix: '', lieu: 'maison',
      // l'IA (facultative) : la licence de la famille et ce navigateur, enregistré comme un appareil de la licence
      licence: '', licenceOk: false, famille: '', machine: '', iaModule: false, ia: false, iaReste: null, iaQuota: null, iaMois: '', iaPlein: '', iaTexte: 0, iaToujours: false, cleClaude: '',
    },
    lien: null,     // le nuage de la famille (QR code de la tablette, ou licence + mot de passe famille)
    profil: null,   // ce que la tablette a envoyé : { prenom, genre, age, profil, habitudes, mots, preferees, azure }
    pages: {},      // question normalisée → { q, cases: [...], choix: { texte: n }, vu }
    recentes: [],   // les dernières questions posées
    mesMots: null,  // null : les mots de départ
    jeVeux: null,   // null : la liste selon le lieu et l'heure
    themes: {},     // clé du thème → cases modifiées
    planning,
    proches: [],    // les appels vidéo : { id, nom, photo, secret } (le secret fait le lien donné au proche)
  };
}

let etat = null;
export function lire() {
  if (etat) return etat;
  etat = vide();
  try {
    const s = JSON.parse(localStorage.getItem(CLE) || 'null');
    if (s && typeof s === 'object') {
      etat = { ...etat, ...s, reglages: { ...etat.reglages, ...(s.reglages || {}) }, planning: { ...etat.planning, ...(s.planning || {}) } };
    }
  } catch { /* stockage indisponible : on garde l'état vide */ }
  return etat;
}

export function ecrire() {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); return true; } catch { return false; }
}

export function cleQuestion(q) {
  return String(q || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function retenirQuestion(q) {
  const e = lire();
  const k = cleQuestion(q);
  e.recentes = [q, ...e.recentes.filter((x) => cleQuestion(x) !== k)].slice(0, 8);
  ecrire();
}

// ---------- Les photos (IndexedDB)
let base = null;
function ouvrir() {
  if (base) return base;
  base = new Promise((ok, ko) => {
    const r = indexedDB.open('eyzi-web', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  return base;
}
async function magasin(mode) { const db = await ouvrir(); return db.transaction('photos', mode).objectStore('photos'); }

/** Une photo réduite à 600 px (JPEG), gardée sur l'appareil ; renvoie sa clé. */
export async function garderPhoto(fichier) {
  const img = await createImageBitmap(fichier);
  const k = Math.min(1, 600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
  const cle = 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const s = await magasin('readwrite');
  await new Promise((ok, ko) => { const r = s.put(blob, cle); r.onsuccess = ok; r.onerror = () => ko(r.error); });
  return cle;
}

const urls = new Map();
export async function urlPhoto(cle) {
  if (!cle) return '';
  if (urls.has(cle)) return urls.get(cle);
  try {
    const s = await magasin('readonly');
    const blob = await new Promise((ok) => { const r = s.get(cle); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
    if (!blob) return '';
    const u = URL.createObjectURL(blob);
    urls.set(cle, u);
    return u;
  } catch { return ''; }
}

async function toutesLesPhotos() {
  const s = await magasin('readonly');
  return new Promise((ok) => {
    const res = {};
    const r = s.openCursor();
    r.onsuccess = async () => {
      const c = r.result;
      if (!c) { ok(res); return; }
      res[c.key] = c.value; c.continue();
    };
    r.onerror = () => ok(res);
  });
}

const enTexte = (blob) => new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(blob); });

/** La sauvegarde complète (réglages, pages, mots, planning, photos) dans un fichier. */
export async function exporter() {
  const photos = {};
  try { const p = await toutesLesPhotos(); for (const k in p) photos[k] = await enTexte(p[k]); } catch { /* sans photos */ }
  const { lien, profil, ...reste } = lire(); // ni le mot de passe famille ni les clés (Azure, Claude) dans un fichier qui circule
  reste.reglages = { ...reste.reglages, cleClaude: '' };
  return new Blob([JSON.stringify({ eyzi: 'web', version: 1, date: new Date().toISOString(), etat: reste, photos })], { type: 'application/json' });
}

export async function importer(fichier) {
  const d = JSON.parse(await fichier.text());
  if (!d || d.eyzi !== 'web' || !d.etat) throw new Error("Ce fichier n'est pas une sauvegarde d'Eyzi.");
  const blobs = {};
  for (const k in d.photos || {}) blobs[k] = await (await fetch(d.photos[k])).blob();
  const s = await magasin('readwrite');  // une transaction IndexedDB se ferme dès qu'on attend autre chose : tout d'un coup
  for (const k in blobs) s.put(blobs[k], k);
  Object.assign(etat, { ...vide(), lien: etat.lien, profil: etat.profil, ...d.etat, reglages: { ...vide().reglages, ...(d.etat.reglages || {}), cleClaude: etat.reglages.cleClaude } }); // le même objet : tous les écrans le partagent
  ecrire();
}

export async function toutEffacer() {
  etat = vide();
  ecrire();
  try { const s = await magasin('readwrite'); s.clear(); } catch { /* rien */ }
  urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear();
}

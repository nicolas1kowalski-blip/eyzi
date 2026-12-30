// 👨‍👩‍👧 LE LIEN AVEC LA TABLETTE : Eyzi web reprend ce que la famille a déjà réglé dans l'application Windows (le prénom,
// l'âge, le profil de l'enfant, ses habitudes, la clé Azure), pour ne rien ressaisir. La tablette dépose un petit paquet
// « profil.enc » dans le nuage de la famille, CHIFFRÉ avec le mot de passe famille (AES-256 + HMAC, comme le reste) :
// le serveur et l'éditeur ne peuvent pas le lire. Ici, on le télécharge et on l'ouvre dans le navigateur.
import { SUPABASE, ANON, activer } from './ia.js';

const te = new TextEncoder(), td = new TextDecoder();

/** Le lien du QR code de la tablette (tout est après le « # » : jamais envoyé au serveur). null s'il n'y en a pas. */
export function lienDeLAdresse() {
  const h = location.hash.replace(/^#/, '');
  if (!h) return null;
  const p = new URLSearchParams(h);
  const l = { licence: p.get('k'), machine: p.get('m'), email: p.get('e'), secret: p.get('s'), passe: p.get('p'), famille: p.get('f') };
  if (!Object.values(l).every(Boolean)) return null;
  history.replaceState(null, '', location.pathname + location.search);
  return l;
}

/** Sans QR code (ordinateur) : le numéro de licence et le mot de passe famille. */
export async function lienParCode(cle, passe, machine) {
  const j = await activer(cle, machine);
  if (!j.ok) throw new Error(j.message);
  if (!j.email || !j.secret) throw new Error("Cette licence n'a pas encore de nuage de famille.");
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(j.cle)));
  return { licence: j.cle, machine, email: j.email, secret: j.secret, passe, famille: Array.from(h, (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32), nom: j.famille, parler: j.parler };
}

let session = null; // { email, jeton, id, fin }
async function connexion(l) {
  if (session && session.email === l.email && Date.now() < session.fin) return session;
  const r = await fetch(`${SUPABASE}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: l.email, password: l.secret }),
  });
  if (!r.ok) throw new Error(`Connexion au nuage de la famille refusée (${r.status}).`);
  const t = await r.json();
  session = { email: l.email, jeton: t.access_token, id: t.user.id, fin: Date.now() + 40 * 60000 };
  return session;
}
const entetes = (c) => ({ apikey: ANON, Authorization: 'Bearer ' + c.jeton });

let trousseau = null; // les clés tirées du mot de passe famille (le calcul est lent exprès : on ne le refait pas)
async function cles(l) {
  const qui = l.famille + '|' + l.passe;
  if (trousseau && trousseau.qui === qui) return trousseau;
  const base = await crypto.subtle.importKey('raw', te.encode(l.passe), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-1', salt: te.encode('MPJ-famille:' + l.famille), iterations: 150000 }, base, 512));
  trousseau = {
    qui, aes: await crypto.subtle.importKey('raw', bits.slice(0, 32), { name: 'AES-CBC' }, false, ['encrypt', 'decrypt']),
    mac: await crypto.subtle.importKey('raw', bits.slice(32, 64), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']),
  };
  return trousseau;
}

async function ouvrir(octets, l) {
  const k = await cles(l);
  if (octets.length < 52 || td.decode(octets.slice(0, 4)) !== 'MPJ1') throw new Error('Paquet illisible.');
  const corps = octets.slice(0, octets.length - 32);
  if (!(await crypto.subtle.verify('HMAC', k.mac, octets.slice(octets.length - 32), corps))) throw new Error("Le mot de passe famille n'est pas le bon.");
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-CBC', iv: corps.slice(4, 20) }, k.aes, corps.slice(20)));
}
async function fermer(clair, l) {
  const k = await cles(l), iv = crypto.getRandomValues(new Uint8Array(16)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, k.aes, clair));
  const corps = new Uint8Array(20 + ct.length); corps.set(te.encode('MPJ1'), 0); corps.set(iv, 4); corps.set(ct, 20);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k.mac, corps)), tout = new Uint8Array(corps.length + 32);
  tout.set(corps); tout.set(mac, corps.length);
  return tout;
}

/** Un paquet du nuage, ouvert ; null s'il n'existe pas. */
async function lirePaquet(l, chemin) {
  const c = await connexion(l);
  const r = await fetch(`${SUPABASE}/storage/v1/object/familles/${c.id}/${chemin}`, { headers: entetes(c), cache: 'no-store' });
  if (!r.ok) {
    const t = await r.text();
    if (r.status === 404 || /not_found|not found/i.test(t)) return null;
    throw new Error(`Le nuage de la famille ne répond pas (${r.status}).`);
  }
  return JSON.parse(td.decode(await ouvrir(new Uint8Array(await r.arrayBuffer()), l)));
}

// ---------------------------------------------------------------- un dossier du nuage (le passeport s'en sert)
/** Les noms des fichiers d'un dossier. */
export async function lister(l, dossier) {
  const c = await connexion(l), noms = [];
  for (let debut = 0; debut < 5000; debut += 500) {
    const r = await fetch(`${SUPABASE}/storage/v1/object/list/familles`, { method: 'POST', headers: { ...entetes(c), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix: `${c.id}/${dossier}`, limit: 500, offset: debut, sortBy: { column: 'name', order: 'asc' } }) });
    if (!r.ok) throw new Error(`Le nuage de la famille ne répond pas (${r.status}).`);
    const l2 = (await r.json()).map((x) => x.name); noms.push(...l2); if (l2.length < 500) break;
  }
  return noms;
}
/** Un paquet : ouvert, et tel qu'il est rangé (chiffré). `deja` : les octets chiffrés, s'ils sont déjà sur l'appareil. */
export async function lireOctets(l, chemin, deja = null) {
  let chiffre = deja;
  if (!chiffre) { const c = await connexion(l), r = await fetch(`${SUPABASE}/storage/v1/object/familles/${c.id}/${chemin}`, { headers: entetes(c), cache: 'no-store' }); if (!r.ok) throw new Error(`lecture refusée (${r.status})`); chiffre = new Uint8Array(await r.arrayBuffer()); }
  return { clair: await ouvrir(chiffre, l), chiffre };
}
export async function deposerOctets(l, chemin, clair, chiffrer = true) {
  const c = await connexion(l), corps = chiffrer ? await fermer(clair, l) : clair;
  const r = await fetch(`${SUPABASE}/storage/v1/object/familles/${c.id}/${chemin}`, { method: 'POST', headers: { ...entetes(c), 'x-upsert': 'true', 'Content-Type': 'application/octet-stream' }, body: corps });
  if (!r.ok) throw new Error(`Le nuage de la famille n'a pas voulu ranger la fiche (${r.status}).`);
}
export async function effacerPaquet(l, chemin) {
  const c = await connexion(l), r = await fetch(`${SUPABASE}/storage/v1/object/familles/${c.id}/${chemin}`, { method: 'DELETE', headers: entetes(c) });
  if (!r.ok) throw new Error(`effacement refusé (${r.status})`);
}

/** Le profil déposé par la tablette ; null si elle n'en a pas encore envoyé. */
export const lireProfil = (l) => lirePaquet(l, 'profil.enc');

// ---------------------------------------------------------------- 📱 l'accès famille (eyzi.fr/famille)
// Un seul QR code pour tout. La page « famille » range le lien sur l'appareil ; Communiquer, Appeler et Cahier de vie le
// reprennent, puisqu'elles sont sur le même site. On y note aussi QUI se sert de l'appareil : l'enfant, ou un parent.

const lireLocal = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
/** { role: 'enfant' | 'parent', moi: { id, nom, secret } } ; {} si l'accès famille n'a jamais servi ici. */
export const appareil = () => lireLocal('eyzi-famille') || {};
export const garderAppareil = (a) => { try { localStorage.setItem('eyzi-famille', JSON.stringify(a)); } catch { /* navigation privée */ } };
/** Le lien rangé par l'accès famille ou par le cahier de vie, dans la forme dont se sert la version web. */
export const enLien = (c) => (c && c.k && c.m && c.e && c.s && c.p && c.f ? { licence: c.k, machine: c.m, email: c.e, secret: c.s, passe: c.p, famille: c.f } : null);
export const accesRange = () => lireLocal('eyzi-vie');
export function lienDeLaFamille() { return appareil().role ? enLien(accesRange()) : null; }

/** Un parent s'ajoute aux appels vidéo depuis son téléphone : la tablette le trouve dans le nuage et l'inscrit dans son carnet. */
export async function deposerProche(l, p) {
  const c = await connexion(l), corps = await fermer(te.encode(JSON.stringify({ id: p.id, nom: p.nom, secret: p.secret })), l);
  const r = await fetch(`${SUPABASE}/storage/v1/object/familles/${c.id}/appels/${p.id}.enc`, { method: 'POST', headers: { ...entetes(c), 'x-upsert': 'true', 'Content-Type': 'application/octet-stream' }, body: corps });
  if (!r.ok) throw new Error(`Le nuage de la famille n'a pas voulu vous inscrire (${r.status}).`);
}
export async function prochesDuNuage(l) {
  const c = await connexion(l);
  const r = await fetch(`${SUPABASE}/storage/v1/object/list/familles`, { method: 'POST', headers: { ...entetes(c), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix: `${c.id}/appels`, limit: 20, offset: 0 }) });
  if (!r.ok) return [];
  const noms = (await r.json()).map((x) => x.name).filter((n) => /^[A-Za-z0-9_-]{4,20}\.enc$/.test(n));
  return (await Promise.all(noms.map((n) => lirePaquet(l, 'appels/' + n).catch(() => null)))).filter((p) => p && p.id && p.nom && p.secret);
}
/** Le profil, avec le carnet des appels au complet : celui de la tablette et les parents inscrits depuis leur téléphone. */
export async function lireTout(l) {
  const [profil, nuage] = await Promise.all([lireProfil(l), prochesDuNuage(l).catch(() => [])]);
  if (profil) profil.proches = [...(profil.proches || []), ...nuage.filter((n) => !(profil.proches || []).some((x) => x.id === n.id))];
  return profil;
}

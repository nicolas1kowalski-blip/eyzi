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

async function connexion(l) {
  const r = await fetch(`${SUPABASE}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: l.email, password: l.secret }),
  });
  if (!r.ok) throw new Error(`Connexion au nuage de la famille refusée (${r.status}).`);
  const t = await r.json();
  return { jeton: t.access_token, id: t.user.id };
}

async function ouvrir(octets, l) {
  const base = await crypto.subtle.importKey('raw', te.encode(l.passe), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-1', salt: te.encode('MPJ-famille:' + l.famille), iterations: 150000 }, base, 512));
  const mac = await crypto.subtle.importKey('raw', bits.slice(32, 64), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  if (octets.length < 52 || td.decode(octets.slice(0, 4)) !== 'MPJ1') throw new Error('Profil illisible.');
  const corps = octets.slice(0, octets.length - 32);
  if (!(await crypto.subtle.verify('HMAC', mac, octets.slice(octets.length - 32), corps))) throw new Error("Le mot de passe famille n'est pas le bon.");
  const aes = await crypto.subtle.importKey('raw', bits.slice(0, 32), { name: 'AES-CBC' }, false, ['decrypt']);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-CBC', iv: corps.slice(4, 20) }, aes, corps.slice(20)));
}

/** Le profil déposé par la tablette ; null si elle n'en a pas encore envoyé. */
export async function lireProfil(l) {
  const c = await connexion(l);
  const r = await fetch(`${SUPABASE}/storage/v1/object/familles/${c.id}/profil.enc`, { headers: { apikey: ANON, Authorization: 'Bearer ' + c.jeton }, cache: 'no-store' });
  if (!r.ok) {
    const t = await r.text();
    if (r.status === 404 || /not_found|not found/i.test(t)) return null;
    throw new Error(`Le nuage de la famille ne répond pas (${r.status}).`);
  }
  return JSON.parse(td.decode(await ouvrir(new Uint8Array(await r.arrayBuffer()), l)));
}

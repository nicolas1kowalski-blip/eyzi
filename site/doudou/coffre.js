// 🔒 Le doudou d'une famille n'est qu'à elle : son fichier est chiffré sur eyzi.fr, et s'ouvre avec le code qu'elle a reçu.
// Ni le code ni ce qu'il ouvre ne sont écrits dans le site. Même format que Lib/Doudou3D.cs.
const te = new TextEncoder(), hexa = (u) => Array.from(u, (x) => x.toString(16).padStart(2, '0')).join('');
export const normaliser = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export async function nomDuFichier(code) { return hexa(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode('eyzi-doudou:' + normaliser(code))))).slice(0, 20); }
export async function cles(code, sel) {
  const base = await crypto.subtle.importKey('raw', te.encode(normaliser(code)), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: 200000 }, base, 512));
  return { aes: await crypto.subtle.importKey('raw', b.slice(0, 32), 'AES-CBC', false, ['encrypt', 'decrypt']), mac: await crypto.subtle.importKey('raw', b.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']) };
}
const assembler = (...l) => { const t = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of l) { t.set(x, o); o += x.length; } return t; };
/** « EYZC1 », le sel (16), le vecteur (16), le sceau (32), puis le contenu chiffré. */
export async function fermer(clair, code) { const sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(16)), k = await cles(code, sel), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, k.aes, clair)), m = new Uint8Array(await crypto.subtle.sign('HMAC', k.mac, assembler(sel, iv, c))); return assembler(te.encode('EYZC1'), sel, iv, m, c); }
export async function ouvrir(tout, code) {
  if (tout.length < 85 || String.fromCharCode(...tout.slice(0, 5)) !== 'EYZC1') throw new Error('Fichier illisible.');
  const sel = tout.slice(5, 21), iv = tout.slice(21, 37), m = tout.slice(37, 69), c = tout.slice(69), k = await cles(code, sel);
  if (!(await crypto.subtle.verify('HMAC', k.mac, m, assembler(sel, iv, c)))) throw new Error("Ce code n'est pas le bon.");
  return crypto.subtle.decrypt({ name: 'AES-CBC', iv }, k.aes, c);
}
/** Le doudou d'un code, prêt à lire. */
export async function doudouDuCode(code, racine = '') {
  if (normaliser(code).length < 12) throw new Error('Le code est plus long que ça.');
  const r = await fetch(`${racine}/doudous/${await nomDuFichier(code)}.bin`); if (r.status === 404) { const autre = normaliser(code).replace(/0/g, 'O').replace(/1/g, 'I'); if (autre !== normaliser(code)) return doudouDuCode(autre, racine); throw new Error("Ce code n'est pas connu. Vérifiez chaque lettre."); } if (!r.ok) throw new Error('Le site ne répond pas. Réessayez.');
  return ouvrir(new Uint8Array(await r.arrayBuffer()), code);
}

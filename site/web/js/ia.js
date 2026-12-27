// ✨ L'IA D'EYZI, comme dans l'application Windows : la famille entre son numéro
// de licence (EYZ-…), le navigateur s'enregistre comme un appareil de la licence,
// puis chaque NOUVELLE question part sur eyzi.fr/api/parler, qui propose les
// cases. 200 questions par mois et par licence (toutes les tablettes ensemble) ;
// au-delà, ou sans réseau, Eyzi garde ses réponses devinées.
// Ce qui part : la licence et le nom de cet appareil, la question, le prénom, l'âge,
// son profil et ses habitudes (reçus de la tablette), ses mots, le jour, l'heure, le
// lieu, les réponses souvent choisies et le fil des dernières questions du jour. Ni photo, ni planning. (Les réglages le disent à la famille :
// si cette liste change, changer aussi le texte de sectionIa dans app.js.)

// Le serveur des licences (clé « publishable » : publique par conception).
export const SUPABASE = 'https://qtdyasvrvijesyfiktcc.supabase.co';
export const ANON = 'sb_publishable_M3IQlASfAbLHdRN2kbf7rA_1CEitiqv';
// Sur eyzi.fr, la même adresse ; ailleurs (essais), le serveur d'eyzi.fr.
export const API = /(^|\.)eyzi\.fr$/.test(location.hostname) ? '' : 'https://eyzi.fr';
export const VERSION = 'web-1';
const ATTENTE_MS = 25000; // l'écran, lui, n'attend jamais aussi longtemps (voir questionEnDirect)

async function rpc(fonction, corps) {
  const r = await fetch(`${SUPABASE}/rest/v1/rpc/${fonction}`, {
    method: 'POST',
    headers: { apikey: ANON, 'Content-Type': 'application/json' },
    body: JSON.stringify(corps),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`Le serveur des licences ne répond pas (${r.status}).`);
  try { return JSON.parse(t); } catch { throw new Error('Réponse illisible du serveur des licences.'); }
}

/** Le nom de cet appareil dans la licence : « Web-iPad-7K3F ». Gardé dans les réglages. */
export function nomAppareil() {
  const ua = navigator.userAgent || '';
  const quoi = /iPad|Macintosh.*Mobile/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad'
    : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : 'PC';
  const lettres = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const n = crypto.getRandomValues(new Uint8Array(4));
  return `Web-${quoi}-${Array.from(n, (x) => lettres[x % lettres.length]).join('')}`;
}

export function normaliserCle(cle) {
  return String(cle || '').toUpperCase().replace(/\s+/g, '').replace(/^MPJ-/, 'EYZ-');
}

/** Enregistre ce navigateur sur la licence. Renvoie { ok, message, famille, parler }. */
export async function activer(cle, machine) {
  cle = normaliserCle(cle);
  if (!/^EYZ-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(cle)) return { ok: false, message: 'Le numéro ressemble à EYZ-XXXX-XXXX-XXXX-XXXX.' };
  const j = await rpc('activate_licence', { p_key: cle, p_machine: machine, p_version: VERSION });
  if (!j || j.ok !== true) return { ok: false, message: (j && j.message) || 'Licence refusée.' };
  const modules = String(j.modules || '').toLowerCase().trim();
  return { ok: true, cle, famille: j.family || '', message: j.message || 'Licence activée.', parler: !modules || modules.split(/[,; ]+/).includes('parler'), email: j.cloud_email || '', secret: j.cloud_secret || '' };
}

/** L'accès Azure prêté par Eyzi à certaines licences (un jeton de dix minutes) ; null si cette licence n'y a pas droit. */
export async function jetonAzure(cle, machine) {
  try {
    const r = await fetch(`${API}/api/azure`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: cle, machine }) });
    const j = await r.json();
    return r.ok && j.ok ? { jeton: j.token, region: j.region, jusqua: Date.now() + (j.expiresIn - 60) * 1000 } : null;
  } catch { return null; }
}

/** Essaie la clé Claude d'une famille, sans poser de question (gratuit). Lève une erreur en clair si elle est refusée. */
export async function essayerCle(cle, machine, cleClaude) {
  let r, j;
  try {
    r = await fetch(`${API}/api/parler`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ testCle: true, key: cle, machine, cleClaude }) });
    j = await r.json();
  } catch { throw new Error('eyzi.fr ne répond pas (réseau).'); }
  if (!r.ok || !j.ok) throw new Error(j.message || `Essai impossible (${r.status}).`);
}

let reveilleA = 0;
/** Réveille le serveur et ouvre la connexion pendant que l'adulte prépare sa question : la réponse vient plus vite. */
export function reveiller(cle, machine) {
  if (Date.now() - reveilleA < 180000) return;
  reveilleA = Date.now();
  fetch(`${API}/api/parler`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ping: 1, key: cle, machine }) }).catch(() => { reveilleA = 0; });
}

/** Les serveurs qui aident deux appareils à se joindre pour un appel vidéo ; null si eyzi.fr ne répond pas. */
export async function serveursVisio(cle, machine) {
  try {
    const r = await fetch(`${API}/api/visio`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: cle || '', machine: machine || '' }) });
    const j = await r.json();
    return r.ok && j.ok && Array.isArray(j.iceServers) && j.iceServers.length ? j.iceServers : null;
  } catch { return null; }
}

/** Rend la place de ce navigateur sur la licence (une autre tablette pourra la prendre). */
export async function liberer(cle, machine) {
  const j = await rpc('release_activation', { p_key: normaliserCle(cle), p_machine: machine });
  return { ok: !!(j && j.ok), message: (j && j.message) || '' };
}

/**
 * Demande les cases à l'IA. Le serveur répond en flux (une ligne JSON par case) :
 * {"type","simple"} puis {"reponse":{…}}… puis {"fin":true, "reste", "quota"}.
 * quandCase est appelé pour chaque case, dès qu'elle arrive.
 * Renvoie { type, reponses:[{texte, mot, emoji}], reste, quota, ms } ou lève une erreur
 * { message, quota } (quota : les questions du mois sont utilisées).
 */
export async function demander(corps, quandCase = () => {}) {
  const ctrl = new AbortController();
  const minuterie = setTimeout(() => ctrl.abort(), ATTENTE_MS);
  try {
    const r = await fetch(`${API}/api/parler`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...corps, court: true, dit: true }),
      signal: ctrl.signal,
    });
    if (!r.ok) {
      let j = null;
      try { j = await r.json(); } catch { /* pas de JSON */ }
      const e = new Error((j && j.message) || `l'IA n'a pas répondu (${r.status}).`);
      e.quota = !!(j && j.quota);
      e.statut = r.status;
      throw e;
    }
    const sortie = { type: '', reponses: [], reste: null, quota: null };
    const lecteur = r.body.getReader();
    const dec = new TextDecoder();
    let tampon = '';
    const ligne = (l) => {
      if (!l.trim()) return;
      let o;
      try { o = JSON.parse(l); } catch { return; }
      if (o.erreur) throw new Error(o.erreur);
      if (o.type) sortie.type = o.type;
      if (o.reponse && o.reponse.texte) { const c = { texte: o.reponse.texte, mot: o.reponse.mot || '', emoji: o.reponse.emoji || '', ...(o.reponse.dit ? { phrase: o.reponse.dit } : {}) }; sortie.reponses.push(c); quandCase(c, sortie); }
      if (o.fin) { sortie.fini = true; sortie.ms = o.ms || null; if (typeof o.reste === 'number') sortie.reste = o.reste; if (typeof o.quota === 'number') sortie.quota = o.quota; }
    };
    while (!sortie.fini) {
      const { value, done } = await lecteur.read();
      if (done) break;
      tampon += dec.decode(value, { stream: true });
      let i;
      while ((i = tampon.indexOf('\n')) >= 0) { ligne(tampon.slice(0, i)); tampon = tampon.slice(i + 1); }
    }
    ligne(tampon);
    if (!sortie.reponses.length) throw new Error("l'IA n'a proposé aucune case.");
    return sortie;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error("l'IA a mis trop de temps à répondre.");
    if (e instanceof TypeError) throw new Error("l'IA n'est pas joignable (réseau).");
    throw e;
  } finally {
    clearTimeout(minuterie);
  }
}

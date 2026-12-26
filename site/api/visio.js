// LES APPELS VIDÉO : la liste des serveurs qui aident deux appareils à se joindre.
//
// L'image et le son vont directement d'un appareil à l'autre. Un serveur STUN (gratuit, sans compte) leur dit leur
// adresse sur Internet ; cela suffit dans la plupart des maisons. Derrière certains réseaux (4G, école, hôpital), il faut
// un RELAIS (TURN), par lequel l'image passe chiffrée, sans pouvoir être regardée. Il est facultatif : sans les variables
// CLOUDFLARE_TURN_ID et CLOUDFLARE_TURN_TOKEN (une clé TURN de Cloudflare Realtime, dans Vercel), seul le STUN est donné.
//
// Les accès au relais sont payants au-delà d'un volume gratuit : ils ne sont donnés qu'à une licence active dont
// l'appareil est enregistré, et valent trois heures. L'appareil de l'enfant les transmet au proche, dans le salon chiffré.
import { supabaseAdmin } from '../lib/licences.js';

const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }];
const MAX_PER_DAY = 60;
const counters = new Map(); // machine → { day, n }
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

function tooMany(machine) {
  const day = new Date().toISOString().slice(0, 10);
  const c = counters.get(machine) || { day, n: 0 };
  if (c.day !== day) { c.day = day; c.n = 0; }
  c.n++;
  counters.set(machine, c);
  return c.n > MAX_PER_DAY;
}

/** Les adresses du port 53 sont refusées par les navigateurs (et ralentissent la connexion) : on les retire. */
export function nettoyer(reponse) {
  const l = [].concat(reponse?.iceServers || []);
  return l.map((s) => ({ ...s, urls: [].concat(s.urls || []).filter((u) => !/:53(\?|$)/.test(u)) })).filter((s) => s.urls.length);
}

const demander = (id, token, ttl) => fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, {
  method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl }),
});

/** Le relais est-il branché, et Cloudflare accepte-t-il la clé ? Oui ou non seulement : jamais la clé ni un accès. Gardé dix minutes. */
let vu = null; // { quand, etat }
async function etatDuRelais(id, token) {
  if (vu && Date.now() - vu.quand < 600000) return vu.etat;
  // (un nom voisin : une variable qui parle de TURN, mais écrite autrement ; ni son nom ni sa valeur ne sont dits)
  const voisin = Object.keys(process.env).some((n) => /turn|cloudflare/i.test(n) && n !== 'CLOUDFLARE_TURN_ID' && n !== 'CLOUDFLARE_TURN_TOKEN');
  const etat = { ok: true, regle: !!(id && token), identifiant: !!id, jeton: !!token, voisin, marche: false, code: 0, version: String(process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7), ou: process.env.VERCEL_ENV || '' };
  if (etat.regle && /^[A-Za-z0-9_-]+$/.test(id)) {
    try { const r = await demander(id, token, 60); etat.code = r.status; etat.marche = r.ok && nettoyer(await r.json()).some((s) => s.urls.some((u) => /^turns?:/.test(u))); } catch { etat.marche = false; }
  }
  vu = { quand: Date.now(), etat };
  return etat;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ ok: false, message: 'Méthode non autorisée.' }); return; }
  let body = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch { body = {}; }
  const key = clean(body.key, 40).toUpperCase(), machine = clean(body.machine, 80);
  const id = String(process.env.CLOUDFLARE_TURN_ID || '').trim(), token = String(process.env.CLOUDFLARE_TURN_TOKEN || '').trim();
  if (body.etat === true) { res.status(200).json(await etatDuRelais(id, token)); return; }
  const sansRelais = () => res.status(200).json({ ok: true, relais: false, iceServers: STUN });
  if (!id || !token || !/^EYZ-[A-Z0-9-]{10,}$/.test(key) || !machine || !/^[A-Za-z0-9_-]+$/.test(id)) { sansRelais(); return; }
  try {
    const supabase = supabaseAdmin();
    if (!supabase || tooMany(machine)) { sansRelais(); return; }
    const { data: lic } = await supabase.from('licences').select('enabled, expires_at').eq('key', key).maybeSingle();
    const { data: act } = await supabase.from('activations').select('enabled').eq('licence_key', key).eq('machine', machine).maybeSingle();
    if (!lic || !lic.enabled || (lic.expires_at && new Date(lic.expires_at) < new Date()) || !act || act.enabled === false) { sansRelais(); return; }
    const r = await demander(id, token, 3 * 3600);
    if (!r.ok) { console.error('visio relais refusé', r.status); sansRelais(); return; }
    const l = nettoyer(await r.json());
    if (!l.length) { sansRelais(); return; }
    res.status(200).json({ ok: true, relais: true, iceServers: l });
  } catch (e) { console.error('visio', String(e?.message || e).slice(0, 200)); sansRelais(); }
}

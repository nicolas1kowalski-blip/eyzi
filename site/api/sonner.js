// FAIRE SONNER LE TÉLÉPHONE D'UN PROCHE, même en veille et page fermée (les « notifications push » des navigateurs).
//
// Le proche touche « Faire sonner ce téléphone » sur sa page (eyzi.fr/visio.html). Son navigateur donne alors une adresse
// d'envoi, propre à ce téléphone, chez Google, Apple, Mozilla ou Microsoft. Elle est chiffrée DANS la page, avec le secret
// du lien, avant d'être gardée ici : ce serveur ne garde qu'un paquet illisible, dans une boîte dont le nom ne dit rien.
// Quand l'enfant appelle, son appareil reprend le paquet, le déchiffre, et demande ici l'envoi. Rien d'autre n'est noté,
// et le message envoyé ne contient aucun nom : c'est le téléphone qui sait à qui correspond la boîte.
//
//   GET                                       → { cle }                 la clé publique d'envoi
//   POST { faire: 'garder', boite, id, c }    → { ok }                  range l'adresse chiffrée d'un téléphone
//   POST { faire: 'oublier', boite, id }      → { ok }
//   POST { faire: 'lire', boite }             → { ok, l: [{ id, c }] }
//   POST { faire: 'sonner', boite, t, abos }  → { ok, envoyes }         t : appel | manque | essai
//
// Aucun réglage à faire dans Vercel : la clé d'envoi est tirée du secret que le serveur a déjà.
import crypto from 'node:crypto';
import webpush from 'web-push';
import { supabaseAdmin } from '../lib/licences.js';

const SEAU = 'appels', PAR_BOITE = 5;
const BOITE = /^[0-9a-f]{32}$/, ID = /^[0-9a-f]{16}$/, B64 = /^[A-Za-z0-9+/=_-]+$/;
// On n'envoie qu'aux serveurs de notifications des navigateurs, jamais à une adresse quelconque.
const SERVEURS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

/** La paire de clés d'envoi, toujours la même tant que le secret du serveur ne change pas. */
export function clesEnvoi(secret) {
  if (!secret) return null;
  for (let i = 0; i < 4; i++) {
    const d = Buffer.from(crypto.hkdfSync('sha256', Buffer.from(secret), Buffer.from('eyzi.fr'), Buffer.from('notifications-' + i), 32));
    try { const e = crypto.createECDH('prime256v1'); e.setPrivateKey(d); return { publique: e.getPublicKey().toString('base64url'), privee: d.toString('base64url') }; } catch { /* hors de la courbe : la suivante */ }
  }
  return null;
}

const compteurs = new Map(); // clé → [instants]
function trop(cle, max, duree) {
  const t = Date.now(), l = (compteurs.get(cle) || []).filter((x) => t - x < duree);
  l.push(t); compteurs.set(cle, l);
  if (compteurs.size > 5000) compteurs.clear();
  return l.length > max;
}

export function adresseValide(a) {
  try {
    const u = new URL(a.endpoint);
    return u.protocol === 'https:' && !u.port && SERVEURS.test(u.hostname) && a.endpoint.length < 1200 && B64.test(a.p256dh) && a.p256dh.length < 120 && B64.test(a.auth) && a.auth.length < 40;
  } catch { return false; }
}

async function ranger(s, chemin, texte) {
  const essai = () => s.storage.from(SEAU).upload(chemin, texte, { upsert: true, contentType: 'text/plain' });
  let { error } = await essai();
  if (error && /not found/i.test(error.message || '')) { await s.storage.createBucket(SEAU, { public: false }); ({ error } = await essai()); }
  if (error) throw error;
}

export default async function handler(req, res) {
  // La page des appels de l'application Windows n'est pas servie par eyzi.fr : elle a le droit d'appeler ici (aucun cookie en jeu).
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  const cles = clesEnvoi(String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim());
  if (!cles) { res.status(503).json({ ok: false, message: 'Les notifications ne sont pas réglées sur le serveur.' }); return; }
  if (req.method === 'GET') { res.status(200).json({ ok: true, cle: cles.publique }); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  let b = {};
  try { b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch { b = {}; }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || '?';
  if (!BOITE.test(b.boite || '')) { res.status(400).json({ ok: false, message: 'Boîte illisible.' }); return; }
  try {
    const s = supabaseAdmin(), seau = s && s.storage.from(SEAU);
    if (!s) { res.status(503).json({ ok: false }); return; }

    if (b.faire === 'garder') {
      if (!ID.test(b.id || '') || typeof b.c !== 'string' || b.c.length > 3000 || !B64.test(b.c.replace('.', ''))) { res.status(400).json({ ok: false, message: 'Paquet illisible.' }); return; }
      if (trop('g' + ip, 40, 3600e3)) { res.status(429).json({ ok: false, message: 'Trop de demandes, réessayez plus tard.' }); return; }
      await ranger(s, `${b.boite}/${b.id}`, b.c);
      const { data } = await seau.list(b.boite, { limit: 20, sortBy: { column: 'updated_at', order: 'desc' } });
      const vieux = (data || []).slice(PAR_BOITE).map((x) => `${b.boite}/${x.name}`);     // cinq téléphones au plus par lien
      if (vieux.length) await seau.remove(vieux);
      res.status(200).json({ ok: true }); return;
    }
    if (b.faire === 'oublier') {
      if (!ID.test(b.id || '')) { res.status(400).json({ ok: false }); return; }
      await seau.remove([`${b.boite}/${b.id}`]);
      res.status(200).json({ ok: true }); return;
    }
    if (b.faire === 'lire') {
      if (trop('l' + ip, 400, 3600e3)) { res.status(429).json({ ok: false }); return; }
      const { data } = await seau.list(b.boite, { limit: PAR_BOITE });
      const l = await Promise.all((data || []).filter((x) => ID.test(x.name)).map(async (x) => { const { data: f } = await seau.download(`${b.boite}/${x.name}`); return f ? { id: x.name, c: await f.text() } : null; }));
      res.status(200).json({ ok: true, l: l.filter(Boolean) }); return;
    }
    if (b.faire === 'sonner') {
      const t = ['appel', 'manque', 'essai'].includes(b.t) ? b.t : '', abos = (Array.isArray(b.abos) ? b.abos : []).slice(0, PAR_BOITE).filter(adresseValide);
      if (!t || !abos.length) { res.status(400).json({ ok: false, message: 'Rien à faire sonner.' }); return; }
      if (abos.some((a) => trop('s' + a.endpoint, 30, 600e3))) { res.status(429).json({ ok: false }); return; }
      if (t === 'essai') await new Promise((ok) => setTimeout(ok, Math.min(8, Math.max(0, +b.dans || 0)) * 1000));   // le temps de verrouiller le téléphone
      const mot = JSON.stringify({ t, b: b.boite, h: Date.now() });
      const r = await Promise.all(abos.map(async (a) => {
        try {
          await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, mot, {
            vapidDetails: { subject: 'https://eyzi.fr', publicKey: cles.publique, privateKey: cles.privee }, TTL: t === 'appel' ? 30 : 3600, urgency: 'high', timeout: 6000,
          });
          return 1;
        } catch (e) {
          // 404 ou 410 : ce téléphone ne veut plus être prévenu (page effacée, notifications coupées). On oublie son adresse.
          if ((e.statusCode === 404 || e.statusCode === 410) && ID.test(a.id || '')) await seau.remove([`${b.boite}/${a.id}`]);
          else console.error('sonner', e.statusCode || '', String(e.body || e.message).slice(0, 120));
          return 0;
        }
      }));
      res.status(200).json({ ok: true, envoyes: r.reduce((x, y) => x + y, 0) }); return;
    }
    res.status(400).json({ ok: false });
  } catch (e) { console.error('sonner', String(e?.message || e).slice(0, 200)); res.status(500).json({ ok: false, message: 'Le serveur ne répond pas. Réessayez.' }); }
}

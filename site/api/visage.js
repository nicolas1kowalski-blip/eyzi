// LE VISAGE D'UN PROCHE : sa photo, à la place du bonhomme jaune, dans « Qui veux-tu appeler ? ».
//
// Le proche la met lui-même, depuis son lien (eyzi.fr/visio.html, « Ma photo ») ; un parent peut aussi la mettre. Elle est
// chiffrée DANS la page, avec le secret du lien, avant d'être gardée ici : ce serveur ne garde qu'un paquet illisible, dans
// une boîte dont le nom ne dit rien. Seuls les appareils qui ont ce lien (le proche, la famille, la tablette) l'ouvrent.
//
//   POST { faire: 'poser', boite, c }   → { ok, v }            range la photo chiffrée (une seule par lien) ; v : sa version
//   POST { faire: 'voir', boites }      → { ok, l: ['boite:v'] }  lesquelles ont une photo, et leur version (rien d'autre)
//   POST { faire: 'lire', boite }       → { ok, v, c }          v vide : pas de photo
//   POST { faire: 'oter', boite }       → { ok }
import { supabaseAdmin } from '../lib/licences.js';

const SEAU = 'visages', BOITE = /^[0-9a-f]{32}$/, VERSION = /^\d{13}$/, B64 = /^[A-Za-z0-9+/]+={0,2}$/, TROP_GROS = 280000;

const compteurs = new Map(); // clé → [instants]
function trop(cle, max, duree = 3600e3) {
  const t = Date.now(), l = (compteurs.get(cle) || []).filter((x) => t - x < duree);
  l.push(t); compteurs.set(cle, l);
  if (compteurs.size > 5000) compteurs.clear();
  return l.length > max;
}

const versions = async (seau, boite) => ((await seau.list(boite, { limit: 10 })).data || []).map((x) => x.name).filter((n) => VERSION.test(n)).sort().reverse();

async function ranger(s, chemin, texte) {
  const essai = () => s.storage.from(SEAU).upload(chemin, texte, { upsert: true, contentType: 'text/plain' });
  let { error } = await essai();
  if (error && /not found/i.test(error.message || '')) { await s.storage.createBucket(SEAU, { public: false }); ({ error } = await essai()); }
  if (error) throw error;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');           // aucun cookie en jeu ; le paquet ne se lit qu'avec le lien
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }
  let b = {};
  try { b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch { b = {}; }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || '?', non = (code, message) => res.status(code).json({ ok: false, message });
  try {
    const s = supabaseAdmin(), seau = s && s.storage.from(SEAU);
    if (!s) { non(503, 'Le serveur ne répond pas.'); return; }
    if (b.faire === 'voir') {
      const boites = (Array.isArray(b.boites) ? b.boites : []).filter((x) => BOITE.test(x)).slice(0, 20);
      if (trop('v' + ip, 400)) { non(429, 'Trop de demandes, réessayez plus tard.'); return; }
      const l = await Promise.all(boites.map(async (x) => { const v = (await versions(seau, x))[0]; return v ? `${x}:${v}` : ''; }));
      res.status(200).json({ ok: true, l: l.filter(Boolean) }); return;
    }
    if (!BOITE.test(b.boite || '')) { non(400, 'Boîte illisible.'); return; }
    if (b.faire === 'poser') {
      if (typeof b.c !== 'string' || b.c.length < 200 || !B64.test(b.c)) { non(400, 'Photo illisible.'); return; }
      if (b.c.length > TROP_GROS) { non(413, 'Cette photo est trop lourde.'); return; }
      if (trop('p' + ip, 30) || trop('b' + b.boite, 15)) { non(429, 'Trop de photos envoyées, réessayez plus tard.'); return; }
      const v = String(Date.now());
      await ranger(s, `${b.boite}/${v}`, b.c);
      const vieilles = (await versions(seau, b.boite)).filter((x) => x !== v).map((x) => `${b.boite}/${x}`);
      if (vieilles.length) await seau.remove(vieilles);
      res.status(200).json({ ok: true, v }); return;
    }
    if (b.faire === 'lire') {
      if (trop('l' + ip, 300)) { non(429, 'Trop de demandes, réessayez plus tard.'); return; }
      const v = (await versions(seau, b.boite))[0];
      const { data } = v ? await seau.download(`${b.boite}/${v}`) : {};
      res.status(200).json({ ok: true, v: data ? v : '', c: data ? await data.text() : '' }); return;
    }
    if (b.faire === 'oter') {
      if (trop('o' + ip, 60)) { non(429, 'Trop de demandes, réessayez plus tard.'); return; }
      const l = (await versions(seau, b.boite)).map((x) => `${b.boite}/${x}`);
      if (l.length) await seau.remove(l);
      res.status(200).json({ ok: true }); return;
    }
    non(400, '');
  } catch (e) { console.error('visage', String(e?.message || e).slice(0, 200)); non(500, 'Le serveur ne répond pas. Réessayez.'); }
}

// LA VOIX ET L'ÉCOUTE AZURE PRÊTÉES PAR EYZI : une tablette qui n'a pas de clé Azure à elle (page Voix
// vide) demande ici un JETON Azure Speech, valable dix minutes, pour la voix naturelle en ligne et
// l'écoute du monde Parler. La clé reste ici (AZURE_SPEECH_KEY, et AZURE_SPEECH_REGION, francecentral
// par défaut) : la tablette ne reçoit jamais que le jeton, et un jeton périmé ne sert plus à rien.
//
// Qui y a droit, comme pour les réponses de Claude : les licences du canal « test » (celles de
// l'éditeur), les numéros de PARLER_LICENCES (l'écoute va avec les réponses proposées), et ceux de
// AZURE_LICENCES (la voix et l'écoute seules, sans Claude) — numéros séparés par des virgules, dans
// les variables Vercel. Les autres reçoivent un refus poli ; la tablette garde sa voix hors ligne et
// ne redemande pas avant plusieurs heures. Une clé saisie par la famille passe toujours avant.
//
// Garde-fous : licence active, tablette enregistrée pour elle (table activations), 400 jetons par
// tablette et par jour (compteur en mémoire, indicatif ; la tablette en demande un toutes les neuf
// minutes au plus quand elle s'en sert). Chaque jeton prêté est compté dans la table usage
// (activité « ia:azure ») pour le tableau de bord. Les refus ne sont pas comptés : chaque famille sans
// clé en reçoit un au démarrage de sa tablette, c'est normal.
import { supabaseAdmin } from '../lib/licences.js';

const MAX_PER_DAY = 400;
const counters = new Map(); // machine → { day, n }
const checked = new Map();  // key|machine → instant de la dernière vérification réussie (10 min)
let cache = { token: '', region: '', until: 0 }; // un jeton Azure sert à toutes les tablettes autorisées

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const liste = (v) => String(v || '').toUpperCase().split(',').map((k) => k.trim()).filter(Boolean);

function tooMany(machine) {
  const day = new Date().toISOString().slice(0, 10);
  const c = counters.get(machine) || { day, n: 0 };
  if (c.day !== day) { c.day = day; c.n = 0; }
  c.n++;
  counters.set(machine, c);
  return c.n > MAX_PER_DAY;
}

const LABELS = { 'ia:azure': 'Azure · jetons prêtés' };
async function compter(supabase, key, machine, activity) {
  try {
    const day = new Date().toISOString().slice(0, 10);
    const { data: cur } = await supabase.from('usage').select('launches').eq('licence_key', key).eq('machine', machine).eq('day', day).eq('activity', activity).maybeSingle();
    await supabase.from('usage').upsert({
      licence_key: key, machine, day, activity, label: LABELS[activity] || activity,
      launches: (cur?.launches || 0) + 1, seconds: 0, successes: 0, updated_at: new Date().toISOString(),
    }, { onConflict: 'licence_key,machine,day,activity' });
  } catch (e) { console.warn('azure compteur', String(e?.message || e).slice(0, 120)); }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ ok: false, message: 'Méthode non autorisée.' }); return; }
  let body = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch { body = {}; }
  const key = clean(body.key, 40).toUpperCase();
  const machine = clean(body.machine, 80);
  if (!/^EYZ-[A-Z0-9-]{10,}$/.test(key) || !machine) { res.status(400).json({ ok: false, message: 'Demande incomplète.' }); return; }

  const azureKey = String(process.env.AZURE_SPEECH_KEY || '').trim();
  const region = (String(process.env.AZURE_SPEECH_REGION || '').trim() || 'francecentral').toLowerCase();
  if (!azureKey) { res.status(503).json({ ok: false, message: "L'accès Azure d'Eyzi n'est pas configuré (AZURE_SPEECH_KEY)." }); return; }
  if (!/^[a-z0-9]+$/.test(region)) { res.status(503).json({ ok: false, message: 'Région Azure mal écrite (AZURE_SPEECH_REGION).' }); return; }
  const supabase = supabaseAdmin();
  if (!supabase) { res.status(503).json({ ok: false, message: 'Serveur non configuré.' }); return; }

  try {
    // La licence existe, est active, a droit à l'accès prêté, et cette tablette y est enregistrée (vérifié au plus une fois par 10 minutes).
    const ck = key + '|' + machine;
    if (!(checked.get(ck) > Date.now() - 10 * 60 * 1000)) {
      const { data: lic } = await supabase.from('licences').select('key, enabled, expires_at, channel').eq('key', key).maybeSingle();
      if (!lic || !lic.enabled || (lic.expires_at && new Date(lic.expires_at) < new Date())) { res.status(403).json({ ok: false, message: 'Licence inconnue ou terminée.' }); return; }
      const ouvertes = [...liste(process.env.PARLER_LICENCES), ...liste(process.env.AZURE_LICENCES)];
      if (lic.channel !== 'test' && !ouvertes.includes(key)) {
        res.status(403).json({ ok: false, message: "L'accès Azure d'Eyzi n'est pas ouvert pour cette licence : saisissez votre propre clé dans la page Voix." }); return;
      }
      const { data: act } = await supabase.from('activations').select('machine, enabled').eq('licence_key', key).eq('machine', machine).maybeSingle();
      if (!act || act.enabled === false) { res.status(403).json({ ok: false, message: 'Tablette inconnue pour cette licence.' }); return; }
      checked.set(ck, Date.now());
    }
    if (tooMany(machine)) { res.status(429).json({ ok: false, message: "Trop de demandes aujourd'hui." }); return; }

    // Un jeton Azure vaut dix minutes : on le garde 9 min 30 et on le redonne tant qu'il reste au moins 2 minutes.
    if (!(cache.token && cache.region === region && cache.until > Date.now() + 120 * 1000)) {
      const r = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
        method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': azureKey, 'Content-Length': '0' },
      });
      if (!r.ok) {
        console.error('azure jeton refusé', r.status, 'région', region);
        res.status(502).json({ ok: false, message: `Azure a refusé le jeton (${r.status}) : clé ou région du serveur à vérifier, ou quota épuisé.` }); return;
      }
      cache = { token: (await r.text()).trim(), region, until: Date.now() + 570 * 1000 };
    }
    await compter(supabase, key, machine, 'ia:azure');
    res.status(200).json({ ok: true, token: cache.token, region, expiresIn: Math.max(60, Math.floor((cache.until - Date.now()) / 1000)) });
  } catch (e) {
    console.error('azure', e);
    res.status(500).json({ ok: false, message: String(e?.message || e).slice(0, 200) });
  }
}

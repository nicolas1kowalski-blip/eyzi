// Page privée de l'éditeur (eyzi.fr/admin.html) : voir les demandes, valider
// (créer la licence et l'envoyer), refuser, renvoyer un numéro.
// Protégée par ADMIN_TOKEN (variable Vercel : une longue phrase secrète),
// envoyé par le navigateur dans l'en-tête x-admin-token.
import { supabaseAdmin, issueLicence, places, modulesText } from '../lib/licences.js';
import { mailConfigured, sendLicence, refuse, licenceMail, refuseMail } from '../lib/mail.js';
import catalogue from '../lib/activities.js';

function authorized(req) {
  const want = String(process.env.ADMIN_TOKEN || '');
  const got = String(req.headers['x-admin-token'] || '');
  if (want.length < 12 || got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

// Contre la devinette du jeton (personne ou robot) : après 5 échecs depuis une
// même adresse, 15 minutes de blocage ; chaque échec attend une seconde avant de
// répondre ; tout est journalisé (adresse, navigateur). Mémoire de l'instance :
// Vercel peut en avoir plusieurs, c'est un filet, pas un coffre — le vrai coffre
// est la longueur du jeton (mettez une longue phrase).
const attempts = new Map(); // ip → { fails, until }
const MAX_FAILS = 5, LOCK_MS = 15 * 60 * 1000;

function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '');
  return (fwd.split(',')[0] || req.socket?.remoteAddress || '?').trim();
}

function isBot(req) {
  const ua = String(req.headers['user-agent'] || '');
  return !ua || /bot|crawl|spider|scrap|python|curl|wget|java\/|go-http|libwww|httpclient|gptbot|claudebot|ccbot|anthropic|perplexity|bytespider/i.test(ua);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (!process.env.ADMIN_TOKEN || String(process.env.ADMIN_TOKEN).length < 12) {
    res.status(503).json({ ok: false, message: "ADMIN_TOKEN n'est pas réglé dans Vercel (12 caractères minimum)." });
    return;
  }
  const ip = clientIp(req);
  if (isBot(req)) {
    console.warn('[admin] robot refusé', ip, String(req.headers['user-agent'] || '').slice(0, 120));
    res.status(404).end();
    return;
  }
  const a = attempts.get(ip) || { fails: 0, until: 0 };
  if (a.until > Date.now()) {
    const min = Math.ceil((a.until - Date.now()) / 60000);
    res.status(429).json({ ok: false, message: `Trop d'essais. Réessayez dans ${min} min.` });
    return;
  }
  if (!authorized(req)) {
    a.fails += 1;
    if (a.fails >= MAX_FAILS) { a.until = Date.now() + LOCK_MS; a.fails = 0; }
    attempts.set(ip, a);
    console.warn('[admin] jeton incorrect', ip, String(req.headers['user-agent'] || '').slice(0, 120), a.until ? 'BLOQUÉ 15 min' : `${a.fails}/${MAX_FAILS}`);
    await sleep(1000);
    res.status(401).json({ ok: false, message: a.until ? "Trop d'essais : accès bloqué 15 minutes." : 'Jeton incorrect.' });
    return;
  }
  if (a.fails || a.until) attempts.delete(ip);
  const supabase = supabaseAdmin();
  if (!supabase) { res.status(503).json({ ok: false, message: 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY manquants.' }); return; }

  try {
    if (req.method === 'GET' && req.query.view === 'stats') {
      // Statistiques d'usage (ce que les familles utilisent, pas plus) : les
      // vues SQL de supabase.sql, plus le catalogue des activités de l'app
      // pour repérer ce qui n'est jamais ouvert.
      const TRIAL = 'EYZ-ESSAI-0000-0000-0000'; // pseudo-licence des essais de 10 jours (usage anonyme)
      const [resume, total, trente, lic, act, trialUse, iaUse, ecUse] = await Promise.all([
        supabase.from('usage_resume').select('*'),
        supabase.from('usage_par_famille').select('*'),
        supabase.from('usage_30_jours').select('*'),
        supabase.from('licences').select('key, family, channel, max_tablets, enabled, expires_at, created_at, modules'),
        supabase.from('activations').select('licence_key, machine, app_version, first_seen, last_seen, enabled'),
        supabase.from('usage').select('machine, activity, label, launches, seconds, day').eq('licence_key', TRIAL).order('day', { ascending: false }).limit(5000),
        supabase.from('usage').select('licence_key, machine, day, activity, launches, seconds').like('activity', 'ia:%').order('day', { ascending: false }).limit(5000),
        supabase.from('usage').select('licence_key, machine, day, activity, launches').like('activity', 'ecoute:%').order('day', { ascending: false }).limit(10000),
      ]);
      const err = resume.error || total.error || trente.error || lic.error || act.error || trialUse.error || iaUse.error || ecUse.error;
      if (err) throw err;
      // L'IA (Parler) : par licence, 30 jours et total — questions, photos, « je veux dire », refus.
      const j30 = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
      const ia = {};
      (iaUse.data || []).forEach(u => {
        const e = ia[u.licence_key] = ia[u.licence_key] || { total: {}, trente: {}, secondes: 0, dernier: null, tablettes: new Set() };
        const k = u.activity.slice(3);
        e.total[k] = (e.total[k] || 0) + (u.launches || 0);
        if (u.day >= j30) e.trente[k] = (e.trente[k] || 0) + (u.launches || 0);
        e.secondes += u.seconds || 0; e.tablettes.add(u.machine);
        if (!e.dernier || u.day > e.dernier) e.dernier = u.day;
      });
      // L'écoute, comptée sur la tablette : la clé Azure réglée (jours), les questions entendues, les réponses
      // choisies, celles venues de l'IA et celles devinées sans elle — par licence, 30 jours et total.
      const ecoute = {};
      (ecUse.data || []).forEach(u => {
        const e = ecoute[u.licence_key] = ecoute[u.licence_key] || { total: {}, trente: {}, azure_jours: new Set(), azure_30: new Set(), dernier: null, tablettes: new Set() };
        const k = u.activity.slice(7);
        if (k === 'azure') { e.azure_jours.add(u.day); if (u.day >= j30) e.azure_30.add(u.day); }
        else { e.total[k] = (e.total[k] || 0) + (u.launches || 0); if (u.day >= j30) e.trente[k] = (e.trente[k] || 0) + (u.launches || 0); }
        e.tablettes.add(u.machine);
        if (k !== 'azure' && (u.launches || 0) > 0 && (!e.dernier || u.day > e.dernier)) e.dernier = u.day;
      });
      // Les lignes « ia:… » et « ecoute:… » ne sont pas des activités de l'enfant : hors des classements.
      total.data = (total.data || []).filter(r => !/^(ia|ecoute):/.test(String(r.activite || '')));
      trente.data = (trente.data || []).filter(r => !/^(ia|ecoute):/.test(String(r.activite || '')));
      // Essais sans licence : une ligne par tablette (identifiant haché), avec ses activités.
      const trialName = ((lic.data || []).find(l => l.key === TRIAL) || {}).family || 'Essais sans licence';
      const perMachine = {};
      (act.data || []).filter(a => a.licence_key === TRIAL).forEach(a => {
        perMachine[a.machine] = { machine: a.machine, version: a.app_version, depuis: a.first_seen, vue: a.last_seen, minutes: 0, jours: new Set(), activites: {} };
      });
      (trialUse.data || []).forEach(u => {
        const m = perMachine[u.machine] = perMachine[u.machine] || { machine: u.machine, version: null, depuis: null, vue: null, minutes: 0, jours: new Set(), activites: {} };
        m.minutes += (u.seconds || 0) / 60; m.jours.add(u.day);
        const a = m.activites[u.activity] = m.activites[u.activity] || { nom: u.label || u.activity, minutes: 0, ouvertures: 0 };
        a.minutes += (u.seconds || 0) / 60; a.ouvertures += u.launches || 0;
      });
      const essais = Object.values(perMachine).map(m => ({
        machine: m.machine, version: m.version, depuis: m.depuis, vue: m.vue, minutes: Math.round(m.minutes), jours: m.jours.size,
        top: Object.values(m.activites).sort((a, b) => b.minutes - a.minutes).slice(0, 5).map(a => ({ nom: a.nom, minutes: Math.round(a.minutes), ouvertures: a.ouvertures })),
      })).sort((a, b) => String(b.vue || '').localeCompare(String(a.vue || '')));
      lic.data = (lic.data || []).filter(l => l.key !== TRIAL);
      resume.data = (resume.data || []).filter(r => r.licence !== TRIAL);
      total.data = (total.data || []).filter(r => r.famille !== trialName);
      trente.data = (trente.data || []).filter(r => r.famille !== trialName);
      // Installée ou pas : une activation = l'application a été installée et la licence saisie.
      const tablets = {};
      (act.data || []).forEach(a => { (tablets[a.licence_key] = tablets[a.licence_key] || []).push(a); });
      const familles = (lic.data || []).map(l => {
        const t = (tablets[l.key] || []).sort((a, b) => String(b.last_seen).localeCompare(String(a.last_seen)));
        return {
          famille: l.family, licence: l.key, canal: l.channel, max_tablettes: l.max_tablets, active: l.enabled, mondes: l.modules || '',
          expire: l.expires_at, creee: l.created_at,
          installee: t.length > 0,
          premiere_installation: t.length ? t.map(x => x.first_seen).sort()[0] : null,
          derniere_ouverture: t.length ? t[0].last_seen : null,
          version: t.length ? t[0].app_version : null,
          tablettes: t.map(x => ({ machine: x.machine, version: x.app_version, depuis: x.first_seen, vue: x.last_seen, active: x.enabled })),
          ia: ia[l.key] ? { total: ia[l.key].total, trente: ia[l.key].trente, secondes: ia[l.key].secondes, dernier: ia[l.key].dernier, tablettes: ia[l.key].tablettes.size } : null,
          ecoute: ecoute[l.key] ? { total: ecoute[l.key].total, trente: ecoute[l.key].trente, azure_jours: ecoute[l.key].azure_jours.size, azure_30: ecoute[l.key].azure_30.size, dernier: ecoute[l.key].dernier, tablettes: ecoute[l.key].tablettes.size } : null,
        };
      });
      const iaListe = String(process.env.PARLER_LICENCES || '').toUpperCase().split(',').map(k => k.trim()).filter(Boolean);
      familles.forEach(f => { f.ia_ouverte = f.canal === 'test' || iaListe.includes(String(f.licence).toUpperCase()); });
      res.status(200).json({ ok: true, resume: resume.data || [], total: total.data || [], trente: trente.data || [], familles, essais, catalogue, ia_liste: iaListe.length });
      return;
    }
    if (req.method === 'GET') {
      const status = ['new', 'done', 'refused'].includes(req.query.status) ? req.query.status : 'new';
      const { data, error } = await supabase.from('licence_requests')
        .select('id, created_at, topic, name, email, kind, org, child, gear, tablets, message, recontact, status, licence_key, note')
        .eq('status', status).order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      // Les mondes de chaque licence attribuée, pour les afficher et les changer.
      const keys = (data || []).map((r) => r.licence_key).filter(Boolean);
      const mods = {};
      if (keys.length) {
        const { data: lics } = await supabase.from('licences').select('key, modules').in('key', keys);
        for (const l of lics || []) mods[l.key] = l.modules;
      }
      for (const r of data || []) r.modules = r.licence_key ? (mods[r.licence_key] || 'jouer,apprendre,parler') : null;
      const p = await places(supabase);
      res.status(200).json({ ok: true, requests: data || [], places: p, mail: mailConfigured() });
      return;
    }
    if (req.method !== 'POST') { res.status(405).json({ ok: false, message: 'Méthode non autorisée.' }); return; }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const id = parseInt(body.id, 10);
    const action = String(body.action || '');
    if (action === 'sansfin') {
      // Eyzi reste gratuite : les licences données avec une date de fin n'en ont plus. Celles déjà terminées ne sont pas rouvertes.
      const { data: l, error: fErr } = await supabase.from('licences').update({ expires_at: null }).gte('expires_at', new Date().toISOString().slice(0, 10)).select('key');
      if (fErr) throw fErr;
      res.status(200).json({ ok: true, nombre: (l || []).length });
      return;
    }
    if (!id) { res.status(400).json({ ok: false, message: 'Demande inconnue.' }); return; }
    const { data: reqRow, error: rErr } = await supabase.from('licence_requests').select('*').eq('id', id).single();
    if (rErr || !reqRow) { res.status(404).json({ ok: false, message: 'Demande introuvable.' }); return; }
    const r = { ...reqRow, licenceKey: reqRow.licence_key || '', resent: false, placesLeft: null };

    if (action === 'preview') {
      // Le mail tel qu'il partira, pour le relire et le corriger avant l'envoi.
      const kind = String(body.kind || 'licence');
      const mail = kind === 'refuse' ? refuseMail(r, String(body.note || '').slice(0, 500)) : licenceMail(r);
      res.status(200).json({ ok: true, to: r.email || '', subject: mail.subject, text: mail.text, configured: mailConfigured() });
      return;
    }
    if (action === 'approve') {
      if (r.topic !== 'licence') { res.status(400).json({ ok: false, message: "Ce n'est pas une demande de licence." }); return; }
      await issueLicence(supabase, r, id, { force: true, modules: body.modules });
      let mailed = false;
      if (body.send !== false && mailConfigured() && r.email) { try { await sendLicence(r, body.mail); mailed = true; } catch (e) { console.error('mail licence', e?.message || e); } }
      res.status(200).json({ ok: true, licence: r.licenceKey, mailed, resent: r.resent });
      return;
    }
    if (action === 'modules') {
      // Changer les mondes d'une licence déjà attribuée.
      if (!r.licenceKey) { res.status(400).json({ ok: false, message: 'Pas de licence attribuée.' }); return; }
      const m = modulesText(body.modules);
      const { error: mErr } = await supabase.from('licences').update({ modules: m }).eq('key', r.licenceKey);
      if (mErr) throw mErr;
      res.status(200).json({ ok: true, modules: m });
      return;
    }
    if (action === 'resend') {
      if (!r.licenceKey) { res.status(400).json({ ok: false, message: 'Pas de numéro à renvoyer.' }); return; }
      let mailed = false;
      if (mailConfigured() && r.email) { try { await sendLicence(r, body.mail); mailed = true; } catch (e) { console.error('mail licence', e?.message || e); } }
      res.status(200).json({ ok: true, licence: r.licenceKey, mailed });
      return;
    }
    if (action === 'refuse') {
      const note = String(body.note || '').slice(0, 500);
      await supabase.from('licence_requests').update({ status: 'refused', note: note || 'refusée depuis la page admin' }).eq('id', id);
      let mailed = false;
      if (body.notify && mailConfigured() && r.email && r.topic === 'licence') {
        try { await refuse(r, note, body.mail); mailed = true; } catch (e) { console.error('mail refus', e?.message || e); }
      }
      res.status(200).json({ ok: true, mailed });
      return;
    }
    if (action === 'reopen') {
      await supabase.from('licence_requests').update({ status: 'new' }).eq('id', id);
      res.status(200).json({ ok: true });
      return;
    }
    res.status(400).json({ ok: false, message: 'Action inconnue.' });
  } catch (e) {
    console.error('admin', e);
    res.status(500).json({ ok: false, message: String(e?.message || e).slice(0, 300) });
  }
}

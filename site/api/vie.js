// LE CAHIER DE VIE : le téléphone d'un parent envoie les photos d'un moment vécu
// (et, s'il veut, une phrase pour le raconter). Claude REGARDE les photos et
// écrit un petit livre à la première personne de l'enfant : une phrase courte
// par photo, ce que l'enfant pourra « dire » sur chaque page, et des questions
// de fin dont la réponse se voit sur les photos. Le téléphone montre le livre
// au parent, qui corrige, puis l'envoie chiffré à la tablette (le serveur ne
// voit jamais le livre final ni le mot de passe famille).
//
// Les photos (JPEG réduits, 1024 px) passent par ici le temps de l'appel : elles
// ne sont ni gardées ni journalisées.
//
// Garde-fous : licence active et tablette connue (table activations, comme
// parler.js), réservé aux licences où l'éditeur a ouvert l'IA sans limite et aux
// familles qui ont mis leur clé Claude (lib/acces.js), 20 livres par licence et par jour (compteur en
// mémoire, indicatif), 10 photos au plus. La clé Anthropic reste ici.
// Le modèle et l'effort se règlent dans Vercel : VIE_MODEL, VIE_EFFORT.
import Anthropic from '@anthropic-ai/sdk';
import { supabaseAdmin } from '../lib/licences.js';
import { acces, cleFamille, erreurCle, CLE_MAL_ECRITE } from '../lib/acces.js';

export const maxDuration = 60;

const MAX_PER_DAY = 20;
const MAX_PHOTOS = 10;
const counters = new Map(); // licence → { day, n }

function clean(v, max) {
  return String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

function tooMany(key) {
  const day = new Date().toISOString().slice(0, 10);
  const c = counters.get(key) || { day, n: 0 };
  if (c.day !== day) { c.day = day; c.n = 0; }
  c.n += 1;
  counters.set(key, c);
  return c.n > MAX_PER_DAY;
}

async function compter(supabase, key, machine, activity, label, ms) {
  try {
    const day = new Date().toISOString().slice(0, 10);
    const { data: cur } = await supabase.from('usage').select('launches, seconds').eq('licence_key', key).eq('machine', machine).eq('day', day).eq('activity', activity).maybeSingle();
    await supabase.from('usage').upsert({
      licence_key: key, machine, day, activity, label,
      launches: (cur?.launches || 0) + 1, seconds: (cur?.seconds || 0) + Math.round((ms || 0) / 1000), successes: 0, updated_at: new Date().toISOString(),
    }, { onConflict: 'licence_key,machine,day,activity' });
  } catch (e) { console.warn('vie compteur', String(e?.message || e).slice(0, 120)); }
}

const DIRE = {
  type: 'object', additionalProperties: false,
  properties: { texte: { type: 'string' }, mot: { type: 'string' }, emoji: { type: 'string' } },
  required: ['texte', 'mot', 'emoji'],
};
const SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    titre: { type: 'string' },
    emoji: { type: 'string' },
    resume: { type: 'string' },
    pages: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: { photo: { type: 'integer' }, texte: { type: 'string' }, mot: { type: 'string' }, je_dis: { type: 'array', items: DIRE } },
        required: ['photo', 'texte', 'mot', 'je_dis'],
      },
    },
    questions: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          type: { type: 'string', enum: ['photo', 'choix'] },
          question: { type: 'string' },
          photo: { type: 'integer' },
          choix: { type: 'array', items: DIRE },
          bonne: { type: 'integer' },
        },
        required: ['type', 'question', 'photo', 'choix', 'bonne'],
      },
    },
  },
  required: ['titre', 'emoji', 'resume', 'pages', 'questions'],
};

function systemText(prenom, fille, age) {
  const accord = fille ? `${prenom} est une fille : accorde au féminin (« je suis allée », « je suis contente »).` : `${prenom} est un garçon : accorde au masculin (« je suis allé », « je suis content »).`;
  return `Tu écris une page du CAHIER DE VIE de ${prenom}, ${age} ans. ${prenom} ne parle pas : elle ou il communique avec ses yeux sur une tablette. Un parent t'envoie les photos d'un moment vécu, numérotées, et parfois une phrase pour le raconter. Tu en fais un petit livre que ${prenom} regardera et pourra RACONTER aux autres (à l'école, à sa famille) : la tablette lit chaque page à voix haute, à la PREMIÈRE PERSONNE, comme si c'était ${prenom} qui parlait. ${accord}

ÉCRITURE
- « Je », à la première personne de ${prenom}. Phrases très courtes et simples (4 à 12 mots), les mots de tous les jours d'un enfant de cet âge, au passé composé pour ce qui s'est passé (« J'ai fait un gâteau. »). Une ou deux phrases par page, pas plus.
- SEULEMENT CE QUI EST VRAI : ce que la photo montre clairement, et ce que le parent a écrit. N'invente ni prénom, ni lieu, ni personne, ni événement. Les personnes que le parent nomme gardent ce nom (« Mamie », « Papa », « Inès ») ; une personne qu'il ne nomme pas devient « on » (« On a joué dehors. ») ou reste hors du texte. Ne décris JAMAIS le visage, l'apparence, l'âge ou les vêtements d'une personne. Si tu n'es pas sûr de ce qu'on voit, reste simple et général.
- Pas de ressenti imposé dans le récit (« j'ai adoré », « j'avais peur ») sauf si le parent le dit : c'est ${prenom} qui donnera son avis avec « je dis ».
- Le moment : si le parent le dit, ou si les dates des photos le donnent, situe-le simplement par rapport à aujourd'hui (« Aujourd'hui », « Hier », « Samedi », « Pendant les vacances »).
- L'ordre : les pages suivent le déroulé du moment (les dates des photos quand elles existent, sinon l'ordre reçu). Une page par photo ; si deux photos sont presque identiques, garde la plus nette. La première page pose le décor (quand, où, avec qui si le parent l'a dit) ; la dernière conclut simplement.
- "photo" : le numéro de la photo de la page (0 pour la première photo reçue).
- "mot" : le mot FRANÇAIS de la chose principale de la page, pour trouver un pictogramme ARASAAC : 1 à 3 mots, au singulier, sans article (« gâteau », « piscine », « grand-mère », « parc »).
- "je_dis" : 3 phrases courtes (1 à 6 mots) que ${prenom} pourrait vouloir DIRE en montrant cette page à quelqu'un : un avis POSITIF (« C'était trop bon ! »), un AUTRE avis ou un ressenti différent (« Je n'ai pas aimé », « C'était long », « J'avais un peu peur ») pour qu'elle ou il puisse vraiment choisir, et une précision ou une demande liée à la photo (« C'est mon gâteau », « Je veux y retourner », « On recommence ? »). Varie d'une page à l'autre. "mot" : le mot français à dessiner ; "emoji" : un seul emoji.

TITRE, EMOJI, RÉSUMÉ
- "titre" : 2 à 5 mots, simple et parlant (« Le gâteau chez Mamie », « Samedi à la piscine »). "emoji" : un seul emoji qui illustre le moment. "resume" : une phrase à la première personne qui dit le moment (« Samedi, j'ai fait un gâteau chez Mamie. »).

QUESTIONS DE FIN (2 ou 3), pour se souvenir en jouant, dont la réponse est SÛRE :
- type "photo" : ${prenom} montre la bonne photo du souvenir (« Montre-moi le gâteau ! », « Où est le toboggan ? »). "photo" = le numéro de la bonne photo : la chose doit être nettement visible sur cette photo et sur aucune autre photo du livre. "choix" = [] et "bonne" = 0. Jamais de question « photo » s'il n'y a qu'une seule photo.
- type "choix" : 2 ou 3 réponses courtes (« Où j'étais ? » → « Chez Mamie », « À l'école », « À la piscine ») ; "bonne" = la position de la bonne réponse (0, 1 ou 2) ; les autres réponses sont plausibles mais clairement fausses. "photo" = -1. Chaque réponse a son "mot" (français, à dessiner) et son "emoji".
- Au moins une question de chaque type quand c'est possible. Les questions parlent du moment vécu, jamais des personnes elles-mêmes (pas de « qui porte un pull rouge ? »).`;
}

function dateFr(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return d.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// Le livre tel que l'IA l'a écrit, nettoyé : numéros de photo valides, une photo par page, questions cohérentes.
function nettoyer(livre, n) {
  const dire = (a) => (Array.isArray(a) ? a : []).slice(0, 3).map((d) => ({ texte: clean(d?.texte, 60), mot: clean(d?.mot, 40), emoji: clean(d?.emoji, 8) })).filter((d) => d.texte);
  const vues = new Set();
  const pages = (Array.isArray(livre?.pages) ? livre.pages : []).map((p) => ({
    photo: Number.isInteger(p?.photo) ? p.photo : -1, texte: clean(p?.texte, 220), mot: clean(p?.mot, 40), je_dis: dire(p?.je_dis),
  })).filter((p) => p.photo >= 0 && p.photo < n && p.texte && !vues.has(p.photo) && vues.add(p.photo)).slice(0, 12);
  const questions = (Array.isArray(livre?.questions) ? livre.questions : []).map((q) => {
    const type = q?.type === 'photo' ? 'photo' : 'choix';
    const out = { type, question: clean(q?.question, 120), photo: -1, choix: [], bonne: 0 };
    if (type === 'photo') out.photo = Number.isInteger(q?.photo) ? q.photo : -1;
    else { out.choix = dire(q?.choix); out.bonne = Number.isInteger(q?.bonne) ? q.bonne : -1; }
    return out;
  }).filter((q) => q.question && (q.type === 'photo'
    ? (q.photo >= 0 && q.photo < n && vues.has(q.photo) && vues.size > 1)
    : (q.choix.length >= 2 && q.bonne >= 0 && q.bonne < q.choix.length))).slice(0, 3);
  return { titre: clean(livre?.titre, 60) || 'Mon souvenir', emoji: clean(livre?.emoji, 8) || '📷', resume: clean(livre?.resume, 200), pages, questions };
}

export default async function handler(req, res) {
  const tStart = Date.now();
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ ok: false, message: 'Méthode non autorisée.' }); return; }
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); }
  catch { res.status(400).json({ ok: false, message: 'Demande illisible.' }); return; }
  if (body.ping) { res.status(200).json({ ok: true, pong: true }); return; }

  const key = clean(body.key, 40).toUpperCase();
  const machine = clean(body.machine, 80);
  const prenom = clean(body.prenom, 30) || "l'enfant";
  const fille = body.genre !== 'm';
  const age = Math.max(1, Math.min(29, parseInt(body.age, 10) || 4));
  const phrase = clean(body.phrase, 600);
  const aujourdhui = dateFr(body.maintenant) || dateFr(new Date().toISOString());
  const photos = (Array.isArray(body.photos) ? body.photos : []).slice(0, MAX_PHOTOS).map((p) => ({
    data: typeof p?.data === 'string' ? p.data.replace(/^data:image\/\w+;base64,/, '').replace(/\s+/g, '') : '',
    date: clean(p?.date, 40),
  })).filter((p) => p.data.length > 100 && p.data.length < 600000 && /^[A-Za-z0-9+/]+=*$/.test(p.data));
  if (!/^EYZ-[A-Z0-9-]{10,}$/.test(key) || !machine) { res.status(400).json({ ok: false, message: 'Téléphone mal relié : scanne à nouveau le QR code de la tablette.' }); return; }
  if (!photos.length) { res.status(400).json({ ok: false, message: 'Aucune photo lisible.' }); return; }

  const perso = cleFamille(body.cleClaude);
  if (perso === null) { res.status(402).json({ ok: false, cle: true, message: CLE_MAL_ECRITE }); return; }
  const apiKey = perso || String(process.env.ANTHROPIC_API_KEY || '').trim();
  if (!apiKey) { res.status(503).json({ ok: false, message: "L'écriture du souvenir n'est pas configurée (ANTHROPIC_API_KEY)." }); return; }
  const supabase = supabaseAdmin();
  if (!supabase) { res.status(503).json({ ok: false, message: 'Serveur non configuré.' }); return; }

  try {
    const { data: lic } = await supabase.from('licences').select('key, enabled, expires_at, channel, modules').eq('key', key).maybeSingle();
    if (!lic || !lic.enabled || (lic.expires_at && new Date(lic.expires_at) < new Date())) { res.status(403).json({ ok: false, message: 'Licence inconnue ou terminée.' }); return; }
    if (!perso && !acces(lic).libre) {
      await compter(supabase, key, machine, 'ia:refus', 'IA · refus (licence prod)', 0);
      res.status(403).json({ ok: false, message: "L'aide de l'IA pour écrire le cahier de vie n'est pas ouverte pour cette licence. Vous pouvez l'écrire vous-même, ou mettre votre propre clé Claude dans les réglages de la tablette." }); return;
    }
    const { data: act } = await supabase.from('activations').select('machine, enabled').eq('licence_key', key).eq('machine', machine).maybeSingle();
    if (!act || act.enabled === false) { res.status(403).json({ ok: false, message: 'Tablette inconnue pour cette licence : scanne à nouveau le QR code.' }); return; }
    if (tooMany(key)) { res.status(429).json({ ok: false, message: "Beaucoup de souvenirs aujourd'hui : réessaie demain." }); return; }

    const workspace = perso ? '' : String(process.env.ANTHROPIC_WORKSPACE_ID || '').trim();
    const client = new Anthropic({ apiKey, ...(workspace ? { defaultHeaders: { 'anthropic-workspace-id': workspace } } : {}) });
    const content = [];
    photos.forEach((p, i) => {
      const quand = p.date ? dateFr(p.date) : '';
      content.push({ type: 'text', text: `Photo ${i}${quand ? ` (prise le ${quand})` : ''} :` });
      content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: p.data } });
    });
    content.push({ type: 'text', text: `Nous sommes le ${aujourdhui}.\n` + (phrase
      ? `Le parent raconte : « ${phrase} »`
      : `Le parent n'a rien écrit : raconte seulement d'après les photos.`) + `\nÉcris le cahier de vie de ${prenom} avec ces ${photos.length} photo${photos.length > 1 ? 's' : ''}.` });

    const model = String(process.env.VIE_MODEL || 'claude-opus-5-5').trim();
    const effort = ['low', 'medium', 'high'].includes(process.env.VIE_EFFORT) ? process.env.VIE_EFFORT : 'low';
    const t0 = Date.now();
    const stream = client.beta.messages.stream({
      model,
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort, format: { type: 'json_schema', schema: SCHEMA } },
      system: systemText(prenom, fille, age),
      messages: [{ role: 'user', content }],
    });
    const final = await stream.finalMessage();
    const msIa = Date.now() - t0;
    if (final.stop_reason === 'refusal') {
      console.log('vie refus IA', final.stop_details?.category || '?', 'licence …' + key.slice(-6));
      res.status(422).json({ ok: false, message: "L'IA n'a pas voulu écrire ce souvenir. Essaie avec d'autres photos." }); return;
    }
    const text = final.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    let livre;
    try { livre = nettoyer(JSON.parse(text), photos.length); } catch { livre = null; }
    if (!livre || !livre.pages.length) {
      console.log('vie illisible', final.stop_reason, text.length, 'licence …' + key.slice(-6));
      res.status(502).json({ ok: false, message: "Le livre n'a pas pu être écrit. Réessaie." }); return;
    }
    console.log('vie', photos.length, 'photos', msIa, 'ms', final.model, final.stop_reason, 'pages', livre.pages.length, 'questions', livre.questions.length,
      'jetons', final.usage?.input_tokens, '/', final.usage?.output_tokens, 'licence …' + key.slice(-6));
    await compter(supabase, key, machine, perso ? 'ia:perso' : 'ia:vie', perso ? 'IA · avec la clé de la famille' : 'IA · cahier de vie', msIa);
    res.status(200).json({ ok: true, livre, ms: { ia: msIa, total: Date.now() - tStart } });
  } catch (e) {
    const deLaCle = perso ? erreurCle(e) : '';
    if (deLaCle) { res.status(402).json({ ok: false, cle: true, message: deLaCle }); return; }
    console.error('vie', e?.status || '', String(e?.message || e).slice(0, 300)); // jamais l'objet entier : il pourrait porter une clé
    res.status(500).json({ ok: false, message: 'Erreur du serveur : ' + String(e?.message || e).slice(0, 200) });
  }
}

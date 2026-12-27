// 📹 LES APPELS VIDÉO, entre Eyzi (l'enfant) et la page d'un proche (eyzi.fr/visio.html).
//
// L'image et le son vont DIRECTEMENT d'un appareil à l'autre (WebRTC, chiffrés par le navigateur) : ils ne passent pas
// par eyzi.fr et rien n'est enregistré. Pour se trouver, les deux appareils s'échangent quelques petits messages par le
// canal temps réel de Supabase. Chaque proche a son lien, qui contient un secret tiré au hasard : le nom du salon et la
// clé de chiffrement en sont tirés, donc ni Supabase ni eyzi.fr ne peuvent lire ces messages, ni savoir qui appelle qui.
import { SUPABASE, ANON, API } from './ia.js';

const te = new TextEncoder(), td = new TextDecoder();
const enB64 = (u) => btoa(String.fromCharCode(...u));
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const alea = (n) => enB64(crypto.getRandomValues(new Uint8Array(n))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const nouveauSecret = () => alea(16);
export const secretValide = (s) => /^[A-Za-z0-9_-]{20,30}$/.test(s || '');
export const lienDuProche = (secret, enfant, proche) => 'https://eyzi.fr/visio.html#' + new URLSearchParams({ s: secret, n: enfant || '', q: proche || '' });
export const visioPossible = () => !!(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && crypto.subtle);

async function clesDuSalon(secret) {
  const h = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(t + secret)));
  return {
    salon: 'visio-' + Array.from(await h('salon:'), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32),
    cle: await crypto.subtle.importKey('raw', await h('cle:'), 'AES-GCM', false, ['encrypt', 'decrypt']),
  };
}

// ---------------------------------------------------------------- la ligne : une connexion temps réel, un salon par proche

export class Ligne {
  constructor() { this.salons = new Map(); this.ws = null; this.ref = 0; this.essais = 0; this.voulue = false; this.quandEtat = () => {}; }

  async ajouter(secret, recevoir) {
    const s = { secret, recevoir, ...(await clesDuSalon(secret)), dedans: false, attente: [], quandDedans: () => {} };
    this.salons.set(s.salon, s);
    this.voulue = true;
    if (this.ws && this.ws.readyState === 1) this.entrer(s); else this.ouvrir();
    return s;
  }

  retirer(s) {
    this.brut('realtime:' + s.salon, 'phx_leave', {});
    this.salons.delete(s.salon);
    if (!this.salons.size) this.fermer();
  }

  ouvrir() {
    if (this.ws || !this.voulue) return;
    const ws = this.ws = new WebSocket(`${SUPABASE.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(ANON)}&vsn=1.0.0`);
    ws.onopen = () => { this.essais = 0; this.quandEtat(true); this.salons.forEach((s) => this.entrer(s)); this.pouls = setInterval(() => this.battre(6000), 20000); };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } this.lire(m); };
    ws.onclose = () => {
      if (this.ws !== ws) return;            // déjà remplacée
      clearInterval(this.pouls); clearTimeout(this.garde);
      this.ws = null;
      this.salons.forEach((s) => { s.dedans = false; });
      this.quandEtat(false);
      if (this.voulue) this.reprise = setTimeout(() => this.ouvrir(), Math.min(30000, 1000 * 2 ** this.essais++));
    };
    ws.onerror = () => { try { ws.close(); } catch { /* déjà fermée */ } };
  }

  /** Un battement, et sa réponse : sans réponse, la ligne est morte même si le navigateur la croit ouverte. On en prend une neuve. */
  battre(delai) {
    const ws = this.ws;
    if (!ws || ws.readyState !== 1) return;
    this.battement = this.brut('phoenix', 'heartbeat', {});
    clearTimeout(this.garde);
    this.garde = setTimeout(() => { if (this.ws !== ws) return; const f = ws.onclose; ws.onclose = null; this.essais = 0; f(); try { ws.close(); } catch { /* rien */ } }, delai);
  }

  /** L'appareil se réveille ou change de réseau : on vérifie la ligne tout de suite. */
  reveiller() {
    if (!this.voulue) return;
    if (this.ws) { this.battre(2500); return; }
    clearTimeout(this.reprise); this.essais = 0; this.ouvrir();
  }

  fermer() { this.voulue = false; clearTimeout(this.reprise); clearTimeout(this.garde); clearInterval(this.pouls); const w = this.ws; this.ws = null; try { w && w.close(1000); } catch { /* rien */ } }

  brut(topic, event, payload, join) {
    if (!this.ws || this.ws.readyState !== 1) return '';
    const ref = String(++this.ref);
    this.ws.send(JSON.stringify({ topic, event, payload, ref, join_ref: join === undefined ? ref : join }));
    return ref;
  }

  entrer(s) {
    s.dedans = false;
    s.join = this.brut('realtime:' + s.salon, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '', enabled: false }, postgres_changes: [], private: false } });
  }

  async lire(m) {
    if (m.topic === 'phoenix') { if (m.ref === this.battement) clearTimeout(this.garde); return; }
    const s = this.salons.get(String(m.topic || '').replace(/^realtime:/, ''));
    if (!s) return;
    if (m.event === 'phx_reply' && m.ref === s.join) {
      if (m.payload && m.payload.status === 'ok') { s.dedans = true; s.attente.splice(0).forEach((x) => this.envoyer(s, x)); s.quandDedans(); }
      else { console.warn('visio : salon refusé', JSON.stringify(m.payload).slice(0, 200)); this.refus = true; }
    } else if (m.event === 'phx_error' || m.event === 'phx_close') { if (this.ws) setTimeout(() => this.salons.get(s.salon) === s && this.entrer(s), 2000); }
    else if (m.event === 'broadcast' && m.payload && m.payload.event === 'm') {
      try {
        const { i, c } = m.payload.payload;
        s.recevoir(JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(i) }, s.cle, deB64(c)))));
      } catch { /* pas pour nous, ou abîmé */ }
    }
  }

  async envoyer(s, objet) {
    if (!s.dedans) { if (objet.type !== 'la') s.attente.push(objet); return; }
    const parti = this.brut('realtime:' + s.salon, 'broadcast', await this.chiffrer(s, objet), s.join);
    if (!parti && objet.type !== 'la') s.attente.push(objet);
  }

  async chiffrer(s, objet) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, s.cle, te.encode(JSON.stringify(objet))));
    let bin = ''; c.forEach((x) => { bin += String.fromCharCode(x); });
    return { type: 'broadcast', event: 'm', payload: { i: enB64(iv), c: btoa(bin) } };
  }
}

// ---------------------------------------------------------------- 🔔 le téléphone du proche, même en veille
// L'adresse d'envoi du téléphone est chiffrée ici, avec le secret du lien, avant d'être confiée au serveur (site/api/sonner.js).
// Elle n'a ni le même nom de boîte ni la même clé que le salon : connaître l'un n'apprend rien de l'autre.

async function coffre(secret) {
  const h = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(t + secret)));
  return { boite: Array.from(await h('sonnerie:'), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32), cle: await crypto.subtle.importKey('raw', await h('cle-sonnerie:'), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
export const boiteDe = async (secret) => (await coffre(secret)).boite;
async function demander(corps) {
  const r = await fetch(`${API}/api/sonner`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.message || `Le serveur ne répond pas (${r.status}).`);
  return j;
}
const idDe = async (endpoint) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(endpoint))), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
export async function abonnementDe(sub) { const j = sub.toJSON(); return { id: await idDe(j.endpoint), endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }; }

export async function garderTelephone(secret, abo) {
  const { boite, cle } = await coffre(secret), iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, te.encode(JSON.stringify(abo))));
  await demander({ faire: 'garder', boite, id: abo.id, c: enB64(iv) + '.' + enB64(c) });
}
export async function oublierTelephone(secret, id) { await demander({ faire: 'oublier', boite: await boiteDe(secret), id }); }
export async function telephonesDe(secret) {
  const { boite, cle } = await coffre(secret), l = [];
  for (const x of (await demander({ faire: 'lire', boite })).l) {
    try { const [iv, c] = x.c.split('.').map(deB64); l.push(JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, cle, c)))); } catch { /* pas pour ce lien */ }
  }
  return l;
}
/** Fait sonner ces téléphones ; rend combien ont été joints. */
export async function sonnerTelephones(secret, abos, t, dans = 0) { return abos.length ? (await demander({ faire: 'sonner', boite: await boiteDe(secret), t, abos, dans })).envoyes : 0; }

// ---------------------------------------------------------------- la caméra et le micro

export async function ouvrirMedias() {
  const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  const video = { width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 24, max: 30 }, facingMode: 'user' };
  try { return await navigator.mediaDevices.getUserMedia({ audio, video }); }
  catch (e) {
    if (e.name === 'NotAllowedError') throw new Error("La caméra et le micro sont bloqués. Touchez le cadenas (ou « aA » sur iPad) à côté de l'adresse, puis autorisez-les.");
    try { return await navigator.mediaDevices.getUserMedia({ audio }); }   // pas de caméra : au moins la voix
    catch { throw new Error("La caméra et le micro n'ont pas pu s'ouvrir. Une autre application les utilise peut-être."); }
  }
}

export const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }];

// ---------------------------------------------------------------- un contact : sa présence et ses appels

// Le canal qui met les deux appareils en relation peut perdre un message : chaque étape est redite jusqu'à ce que l'autre
// y ait répondu. Redire ne gêne pas, un message déjà vu est reconnu.
const SONNERIE_MAX = 90000, SONNER_ENCORE = 9000, RAPPEL = 2000, CONNEXION_MAX = 30000, COUPURE_MAX = 30000, REDITE = 1300;
const marque = (sdp) => (/a=ice-ufrag:(\S+)/.exec((sdp && sdp.sdp) || '') || [])[1] || '';

/**
 * role : « enfant » (Eyzi, qui propose toujours la connexion) ou « proche ». q : { quandPresence(oui), quandEtat(etat, raison),
 * quandFlux(flux), quandMot(objet), quandTelephones(n), quandVisage(), relais() → serveurs ICE }. États : libre, appelle, sonne, connecte, en-ligne, coupe.
 */
export class Contact {
  constructor(ligne, secret, role, q) {
    Object.assign(this, { ligne, secret, role, q, moi: alea(6), etat: 'libre', appel: '', present: false, pc: null, flux: null, medias: null });
    this.pret = ligne.ajouter(secret, (m) => this.recevoir(m)).then((s) => {
      this.salon = s;
      s.quandDedans = () => this.dire('la', { rep: true });
      if (s.dedans) s.quandDedans();
      this.battement = setInterval(() => { this.dire('la'); this.voir(); }, 45000);
    });
    // La page se ferme : le temps de chiffrer, il serait trop tard. L'adieu est donc toujours prêt d'avance.
    this.auDepart = () => { if (this.salon && this.adieu) this.ligne.brut('realtime:' + this.salon.salon, 'broadcast', this.adieu, this.salon.join); };
    this.pret.then(() => this.preparerAdieu());
    addEventListener('pagehide', this.auDepart);
  }

  oublier() { removeEventListener('pagehide', this.auDepart); this.terminer(''); clearInterval(this.battement); this.dire('parti'); setTimeout(() => this.ligne.retirer(this.salon), 300); }

  dire(type, plus = {}) { if (this.salon) this.ligne.envoyer(this.salon, { type, de: this.role, moi: this.moi, appel: this.appel, ...plus }); }
  preparerAdieu() { if (this.salon) this.ligne.chiffrer(this.salon, { type: 'raccroche', de: this.role, moi: this.moi, appel: this.appel, parti: true }).then((x) => { this.adieu = x; }); }
  /** De l'autre côté, il peut y avoir plusieurs appareils (la tablette et l'iPad) : « là » veut dire au moins un. */
  sessions = new Map();
  voir(moi, la) {
    if (moi) { if (la) this.sessions.set(moi, Date.now()); else this.sessions.delete(moi); }
    this.sessions.forEach((t, k) => { if (Date.now() - t > 100000) this.sessions.delete(k); });
    const oui = this.sessions.size > 0;
    if (oui !== this.present) { this.present = oui; this.q.quandPresence?.(oui); }
  }
  passer(etat, raison = '') { if (this.etat !== etat) { this.etat = etat; this.preparerAdieu(); this.q.quandEtat?.(etat, raison, this.detail || ''); } }

  // ---------- appeler, répondre, raccrocher
  async appeler() {
    if (this.etat !== 'libre') return;
    this.appel = alea(6);
    this.passer('appelle');
    this.preparerServeurs();
    const a = this.appel;
    try { await this.prendreMedias(); } catch (e) { this.terminer(e.message); return; }
    if (this.appel !== a || this.etat !== 'appelle') { if (this.etat === 'libre') this.lacherMedias(); return; }
    this.dire('appel');
    this.rappel = setInterval(() => this.dire('appel'), RAPPEL);
    this.minuterie(SONNERIE_MAX, () => { this.dire('raccroche'); this.terminer('sans-reponse'); });
    if (this.role === 'enfant') this.sonnerAuTelephone(a).catch((e) => console.warn('visio : sonnerie,', e.message));
  }

  /** Le proche n'a pas sa page sous les yeux : son téléphone sonne, et sonne encore, tant qu'il n'a pas répondu. */
  async sonnerAuTelephone(a) {
    const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms)), encore = () => this.appel === a && this.etat === 'appelle';
    const [l] = await Promise.all([telephonesDe(this.secret), this.present ? attendre(4000) : null]);   // page ouverte : on lui laisse le temps de répondre
    if (!encore()) return;
    if (!l.length) { this.q.quandTelephones?.(0); return; }
    for (let i = 0; i < 8 && encore(); i++) {
      const n = await sonnerTelephones(this.secret, l, 'appel');
      if (i === 0) { this.prevenus = n ? l : null; if (encore()) this.q.quandTelephones?.(n); }
      if (!n) return;
      await attendre(SONNER_ENCORE);
    }
  }

  async accepter() {
    if (this.etat !== 'sonne') return;
    const a = this.appel;
    this.passer('connecte');
    try { await this.prendreMedias(); } catch (e) { this.dire('refuse'); this.terminer(e.message); return; }
    if (this.appel !== a || this.etat !== 'connecte') { if (this.etat === 'libre') this.lacherMedias(); return; }
    this.dire('accepte');
    this.seConnecter();
  }

  refuser() { this.adieux('refuse'); this.terminer('refuse'); }
  raccrocher() { this.adieux('raccroche'); this.terminer(''); }
  /** « Je raccroche », dit trois fois : si un message se perd, l'autre ne reste pas seul devant une image figée. */
  adieux(type) {
    const m = { type, de: this.role, moi: this.moi, appel: this.appel }, s = this.salon;
    if (s && m.appel) [0, 700, 2000].forEach((d) => setTimeout(() => this.ligne.envoyer(s, m), d));
  }
  /** Les serveurs se demandent dès la sonnerie : au moment de répondre, on ne les attend plus. */
  preparerServeurs() { if (this.role === 'enfant' && this.q.relais) this.serveursPrets = Promise.race([this.q.relais().catch(() => null), new Promise((r) => setTimeout(r, 5000, null))]); }

  minuterie(ms, f) { clearTimeout(this.garde); this.garde = ms ? setTimeout(f, ms) : 0; }

  terminer(raison) {
    // Il n'a pas répondu : la sonnerie de son téléphone devient « Appel manqué ».
    if (this.prevenus && this.etat === 'appelle') sonnerTelephones(this.secret, this.prevenus, 'manque').catch(() => {});
    this.prevenus = null;
    clearInterval(this.rappel); clearInterval(this.redite); clearTimeout(this.reparer); this.minuterie(0);
    this.detail = this.diagnostic();
    this.canal = null;
    if (this.pc) { this.pc.onconnectionstatechange = this.pc.onicecandidate = this.pc.ontrack = null; this.pc.close(); this.pc = null; }
    this.flux = null; this.candidats = []; this.locaux = []; this.recus = new Set(); this.relie = false; this.traitee = ''; this.appel = ''; this.autre = '';
    this.lacherMedias();
    this.verrou?.release?.().catch(() => {}); this.verrou = null;
    this.passer('libre', raison);
  }

  async prendreMedias() { if (!this.medias) this.medias = await ouvrirMedias(); }
  lacherMedias() { this.medias?.getTracks().forEach((t) => t.stop()); this.medias = null; }
  /** Couper ou remettre le micro (« audio ») ou la caméra (« video ») ; rend le nouvel état. */
  basculer(genre) { const t = (this.medias?.getTracks() || []).filter((x) => x.kind === genre); const oui = !t.some((x) => x.enabled); t.forEach((x) => { x.enabled = oui; }); return oui; }

  // ---------- les messages du salon
  async recevoir(m) {
    if (!m) return;
    const pareil = m.appel && m.appel === this.appel;
    if (m.de === this.role) {     // un autre appareil du même côté (l'iPad à côté de la tablette) a répondu : ici, on ne sonne plus
      if (m.moi !== this.moi && pareil && this.etat === 'sonne' && (m.type === 'accepte' || m.type === 'refuse')) this.terminer('ailleurs');
      return;
    }
    this.voir(m.moi, !(m.type === 'parti' || m.parti));
    // une fois l'appel pris, seul l'appareil qui l'a pris a son mot à dire
    const lui = pareil && (this.etat === 'appelle' || m.moi === this.autre);
    switch (m.type) {
      case 'la': if (m.rep) this.dire('la'); break;
      case 'visage': this.q.quandVisage?.(); break;      // une nouvelle photo l'attend (web/js/visage.js)
      case 'appel':
        if (this.etat === 'appelle') {              // les deux s'appellent en même temps : l'enfant garde la main
          if (this.role === 'proche') { clearInterval(this.rappel); this.appel = m.appel; this.autre = m.moi; this.etat = 'sonne'; this.accepter(); }
          break;
        }
        if (this.etat !== 'libre' && this.autre !== m.moi) {
          // un deuxième appareil appelle pendant l'appel : non merci. Sinon, sa page a été rechargée : on repart de zéro.
          if (this.pc && this.pc.connectionState === 'connected') { this.dire('refuse', { appel: m.appel }); break; }
          this.terminer('');
        }
        if (this.etat === 'libre') { this.appel = m.appel; this.autre = m.moi; this.preparerServeurs(); this.passer('sonne'); }
        if (this.etat === 'sonne') this.minuterie(5 * RAPPEL, () => this.terminer('manque'));
        break;
      case 'accepte': if (pareil && this.etat === 'appelle') { this.autre = m.moi; clearInterval(this.rappel); this.passer('connecte'); this.seConnecter(); } break;
      case 'refuse': if (lui) this.terminer('refuse'); break;
      case 'raccroche': if (lui || (m.parti && m.moi === this.autre)) { if (this.etat !== 'libre') this.terminer(this.etat === 'sonne' ? 'manque' : 'fini'); } break;
      case 'offre': if (lui) await this.recevoirOffre(m); break;
      case 'reponse':
        if (!lui || !this.pc) break;
        if (this.pc.signalingState === 'have-local-offer' && (!m.pour || m.pour === marque(this.pc.localDescription))) await this.pc.setRemoteDescription(m.sdp).catch((e) => console.warn('visio :', e.message));
        this.prendreCandidats(m.l);
        break;
      case 'ice': if (lui) this.prendreCandidats([m.c]); break;
      case 'ices': if (lui) this.prendreCandidats(m.l); break;
      default:
    }
  }
  candidats = []; locaux = []; recus = new Set(); relie = false;
  prendreCandidats(l) {
    (l || []).forEach((c) => { const k = c && c.candidate + '|' + c.sdpMid + '|' + c.usernameFragment; if (c && !this.recus.has(k)) { this.recus.add(k); this.candidats.push(c); } });
    this.viderCandidats();
  }

  /** Tant que l'image n'est pas là, on redit où l'on en est. */
  redire() {
    const pc = this.pc;
    if (pc && pc.connectionState === 'connected') return;
    if (this.role === 'enfant') {
      if (pc && pc.signalingState === 'have-local-offer') this.dire('offre', { sdp: pc.localDescription.toJSON(), ice: this.serveurs, l: this.locaux });
      else if (pc && this.locaux.length) this.dire('ices', { l: this.locaux });
    } else if (!pc || !pc.remoteDescription) this.dire('accepte');
    else if (this.locaux.length) this.dire('ices', { l: this.locaux });
  }
  suivre() { clearInterval(this.redite); this.redite = setInterval(() => this.redire(), REDITE); }

  /** Pour savoir pourquoi un appel n'a pas abouti : quelles sortes d'adresses chaque côté a trouvées, sans les adresses. */
  diagnostic() {
    const sortes = (l) => [...new Set([...l].map((c) => (/ typ (\w+)/.exec(typeof c === 'string' ? c : c.candidate || '') || [])[1]).filter(Boolean))].map((t) => ({ host: 'locale', srflx: 'internet', prflx: 'internet', relay: 'relais' }[t] || t)).join('+') || 'aucune';
    return `ici ${sortes(this.locaux)} · en face ${sortes(this.recus)} · ligne ${this.ligne.ws && this.ligne.ws.readyState === 1 ? 'ouverte' : 'coupée'}${this.pc ? ' · ' + this.pc.iceConnectionState : ''}`;
  }
  async viderCandidats() { while (this.pc && this.pc.remoteDescription && this.candidats.length) await this.pc.addIceCandidate(this.candidats.shift()).catch(() => {}); }

  // ---------- la connexion directe
  async seConnecter() {
    this.minuterie(CONNEXION_MAX, () => { const vu = this.pc && this.pc.remoteDescription; this.adieux('raccroche'); this.terminer(vu ? 'impossible' : 'silence'); });
    this.suivre();
    navigator.wakeLock?.request('screen').then((v) => { this.verrou = v; }).catch(() => {});
    if (this.role !== 'enfant') return;                 // le proche attend la proposition
    if (!this.serveursPrets) this.preparerServeurs();
    const a = this.appel, serveurs = (await this.serveursPrets) || STUN;
    this.serveursPrets = null;
    if (this.appel !== a) return;
    this.creer(serveurs);
    this.brancherCanal(this.pc.createDataChannel('mots'));
    await this.proposer();
  }

  creer(serveurs) {
    this.serveurs = serveurs;
    const pc = this.pc = new RTCPeerConnection({ iceServers: serveurs });
    this.medias.getTracks().forEach((t) => {
      const e = pc.addTrack(t, this.medias);
      if (t.kind === 'video') { const p = e.getParameters(); (p.encodings?.length ? p.encodings : (p.encodings = [{}])).forEach((x) => { x.maxBitrate = 900000; }); e.setParameters(p).catch(() => {}); }
    });
    pc.onicecandidate = (e) => { if (e.candidate && e.candidate.candidate) { const c = e.candidate.toJSON(); this.locaux.push(c); this.dire('ice', { c }); } };
    pc.ondatachannel = (e) => this.brancherCanal(e.channel);
    pc.ontrack = (e) => { this.flux = e.streams[0]; this.q.quandFlux?.(this.flux); };
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      clearTimeout(this.reparer);
      if (s === 'connected') { this.minuterie(0); clearInterval(this.redite); this.relie = true; this.passer('en-ligne'); }
      else if (s === 'disconnected' || s === 'failed') {
        this.ligne.reveiller();              // la ligne est peut-être tombée avec le reste
        if (this.relie && this.etat !== 'coupe') this.minuterie(COUPURE_MAX, () => { this.adieux('raccroche'); this.terminer('coupe'); });
        if (this.relie) this.passer('coupe');
        this.suivre();
        // Une petite coupure se répare seule ; sinon l'enfant propose un nouveau chemin, et recommence.
        const refaire = () => { if (this.pc !== pc || pc.connectionState === 'connected') return; this.proposer(true).catch(() => {}); this.reparer = setTimeout(refaire, 6000); };
        if (this.role === 'enfant') this.reparer = setTimeout(refaire, s === 'failed' ? 0 : 2500);
      }
    };
  }

  async proposer(reprise = false) {
    const pc = this.pc;
    if (reprise) this.locaux = [];
    await pc.setLocalDescription(await pc.createOffer({ iceRestart: reprise }));
    if (this.pc === pc) this.dire('offre', { sdp: pc.localDescription.toJSON(), ice: this.serveurs });
  }

  async recevoirOffre(m) {
    if (this.role !== 'proche' || !this.medias) return;
    if (this.etat === 'appelle') { this.autre = m.moi; clearInterval(this.rappel); this.passer('connecte'); this.seConnecter(); }
    if (!this.pc) this.creer(Array.isArray(m.ice) && m.ice.length ? m.ice : STUN);
    const pc = this.pc, pour = marque(m.sdp);
    if (pour && pour === this.traitee) {    // la même proposition, redite : notre réponse s'est perdue, on la redit
      this.prendreCandidats(m.l);
      if (pc.signalingState === 'stable' && pc.localDescription) this.dire('reponse', { sdp: pc.localDescription.toJSON(), pour, l: this.locaux });
      return;
    }
    if (this.traitee) this.locaux = [];
    this.traitee = pour;
    await pc.setRemoteDescription(m.sdp);
    this.prendreCandidats(m.l);
    await pc.setLocalDescription(await pc.createAnswer());
    if (this.pc === pc) this.dire('reponse', { sdp: pc.localDescription.toJSON(), pour, l: this.locaux });
  }

  brancherCanal(c) {
    this.canal = c;
    // L'autre a raccroché et son message s'est perdu : son canal se ferme, on ne reste pas devant une image figée.
    c.onclose = () => { if (this.canal === c && this.relie) setTimeout(() => { if (this.canal === c) this.terminer('fini'); }, 1500); };
    c.onmessage = (e) => { try { this.q.quandMot?.(JSON.parse(e.data)); } catch { /* illisible */ } };
  }
  /** Une question du proche, une réponse de l'enfant. */
  mot(objet) { if (this.canal && this.canal.readyState === 'open') { this.canal.send(JSON.stringify(objet)); return true; } return false; }
}

/** Ce qu'on dit à l'adulte quand un appel s'arrête. */
export function raisonDite(raison, nom) {
  return { 'sans-reponse': `${nom} ne répond pas.`, refuse: `${nom} ne peut pas répondre maintenant.`, manque: `${nom} a appelé.`, fini: 'L’appel est terminé.',
    impossible: "Un des deux réseaux bloque l'appel. Essayez avec les deux appareils en Wi-Fi, ou avec un autre réseau.",
    silence: `${nom} a répondu, mais la connexion est trop lente. Réessayez.`, coupe: 'La connexion a été perdue.', ailleurs: 'Un autre appareil a répondu.' }[raison] || raison || '';
}

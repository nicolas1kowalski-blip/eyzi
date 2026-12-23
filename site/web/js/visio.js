// 📹 LES APPELS VIDÉO, entre Eyzi (l'enfant) et la page d'un proche (eyzi.fr/visio.html).
//
// L'image et le son vont DIRECTEMENT d'un appareil à l'autre (WebRTC, chiffrés par le navigateur) : ils ne passent pas
// par eyzi.fr et rien n'est enregistré. Pour se trouver, les deux appareils s'échangent quelques petits messages par le
// canal temps réel de Supabase. Chaque proche a son lien, qui contient un secret tiré au hasard : le nom du salon et la
// clé de chiffrement en sont tirés, donc ni Supabase ni eyzi.fr ne peuvent lire ces messages, ni savoir qui appelle qui.
import { SUPABASE, ANON } from './ia.js';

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
    ws.onopen = () => { this.essais = 0; this.quandEtat(true); this.salons.forEach((s) => this.entrer(s)); this.pouls = setInterval(() => this.brut('phoenix', 'heartbeat', {}), 25000); };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } this.lire(m); };
    ws.onclose = () => {
      clearInterval(this.pouls);
      if (this.ws === ws) this.ws = null;
      this.salons.forEach((s) => { s.dedans = false; });
      this.quandEtat(false);
      if (this.voulue) this.reprise = setTimeout(() => this.ouvrir(), Math.min(30000, 1000 * 2 ** this.essais++));
    };
    ws.onerror = () => { try { ws.close(); } catch { /* déjà fermée */ } };
  }

  /** L'appareil se réveille ou retrouve le réseau : on n'attend pas la prochaine tentative. */
  reveiller() { if (this.voulue && !this.ws) { clearTimeout(this.reprise); this.essais = 0; this.ouvrir(); } }

  fermer() { this.voulue = false; clearTimeout(this.reprise); clearInterval(this.pouls); const w = this.ws; this.ws = null; try { w && w.close(1000); } catch { /* rien */ } }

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
    this.brut('realtime:' + s.salon, 'broadcast', await this.chiffrer(s, objet), s.join);
  }

  async chiffrer(s, objet) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, s.cle, te.encode(JSON.stringify(objet))));
    let bin = ''; c.forEach((x) => { bin += String.fromCharCode(x); });
    return { type: 'broadcast', event: 'm', payload: { i: enB64(iv), c: btoa(bin) } };
  }
}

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

const SONNERIE_MAX = 60000, RAPPEL = 2000, CONNEXION_MAX = 30000, COUPURE_MAX = 20000;

/**
 * role : « enfant » (Eyzi, qui propose toujours la connexion) ou « proche ». q : { quandPresence(oui), quandEtat(etat, raison),
 * quandFlux(flux), quandMot(objet), relais() → serveurs ICE }. États : libre, appelle, sonne, connecte, en-ligne, coupe.
 */
export class Contact {
  constructor(ligne, secret, role, q) {
    Object.assign(this, { ligne, role, q, moi: alea(6), etat: 'libre', appel: '', present: false, pc: null, flux: null, medias: null });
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
  passer(etat, raison = '') { if (this.etat !== etat) { this.etat = etat; this.preparerAdieu(); this.q.quandEtat?.(etat, raison); } }

  // ---------- appeler, répondre, raccrocher
  async appeler() {
    if (this.etat !== 'libre') return;
    this.appel = alea(6);
    this.passer('appelle');
    const a = this.appel;
    try { await this.prendreMedias(); } catch (e) { this.terminer(e.message); return; }
    if (this.appel !== a || this.etat !== 'appelle') { if (this.etat === 'libre') this.lacherMedias(); return; }
    this.dire('appel');
    this.rappel = setInterval(() => this.dire('appel'), RAPPEL);
    this.minuterie(SONNERIE_MAX, () => { this.dire('raccroche'); this.terminer('sans-reponse'); });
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

  refuser() { this.dire('refuse'); this.terminer('refuse'); }
  raccrocher() { this.dire('raccroche'); this.terminer(''); }

  minuterie(ms, f) { clearTimeout(this.garde); this.garde = ms ? setTimeout(f, ms) : 0; }

  terminer(raison) {
    clearInterval(this.rappel); this.minuterie(0);
    if (this.pc) { this.pc.onconnectionstatechange = this.pc.onicecandidate = this.pc.ontrack = null; this.pc.close(); this.pc = null; }
    this.canal = null; this.flux = null; this.candidats = []; this.reprises = 0; this.appel = ''; this.autre = '';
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
        if (this.etat === 'libre') { this.appel = m.appel; this.autre = m.moi; this.passer('sonne'); }
        if (this.etat === 'sonne') this.minuterie(3 * RAPPEL + 1000, () => this.terminer('manque'));
        break;
      case 'accepte': if (pareil && this.etat === 'appelle') { this.autre = m.moi; clearInterval(this.rappel); this.passer('connecte'); this.seConnecter(); } break;
      case 'refuse': if (lui) this.terminer('refuse'); break;
      case 'raccroche': if (lui || (m.parti && m.moi === this.autre)) { if (this.etat !== 'libre') this.terminer(this.etat === 'sonne' ? 'manque' : 'fini'); } break;
      case 'offre': if (lui) await this.recevoirOffre(m); break;
      case 'reponse': if (lui && this.pc) { await this.pc.setRemoteDescription(m.sdp).catch((e) => console.warn('visio :', e.message)); this.viderCandidats(); } break;
      case 'ice': if (lui) { this.candidats.push(m.c); this.viderCandidats(); } break;
      default:
    }
  }
  candidats = [];
  async viderCandidats() { while (this.pc && this.pc.remoteDescription && this.candidats.length) await this.pc.addIceCandidate(this.candidats.shift()).catch(() => {}); }

  // ---------- la connexion directe
  async seConnecter() {
    this.minuterie(CONNEXION_MAX, () => { this.dire('raccroche'); this.terminer('impossible'); });
    navigator.wakeLock?.request('screen').then((v) => { this.verrou = v; }).catch(() => {});
    if (this.role !== 'enfant') return;                 // le proche attend la proposition
    const a = this.appel, serveurs = (await this.q.relais?.().catch(() => null)) || STUN;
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
    pc.onicecandidate = (e) => { if (e.candidate) this.dire('ice', { c: e.candidate.toJSON() }); };
    pc.ondatachannel = (e) => this.brancherCanal(e.channel);
    pc.ontrack = (e) => { this.flux = e.streams[0]; this.q.quandFlux?.(this.flux); };
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === 'connected') { this.minuterie(0); this.reprises = 0; this.passer('en-ligne'); }
      else if (s === 'disconnected' || s === 'failed') {
        if (this.etat !== 'coupe') this.minuterie(COUPURE_MAX, () => { this.dire('raccroche'); this.terminer('coupe'); });
        this.passer('coupe');
        if (s === 'failed' && this.role === 'enfant' && (this.reprises = (this.reprises || 0) + 1) <= 3) this.proposer(true);
      }
    };
  }

  async proposer(reprise = false) {
    const pc = this.pc;
    await pc.setLocalDescription(await pc.createOffer({ iceRestart: reprise }));
    this.dire('offre', { sdp: pc.localDescription.toJSON(), ice: this.serveurs });
  }

  async recevoirOffre(m) {
    if (this.role !== 'proche' || !this.medias) return;
    if (this.etat === 'appelle') { this.autre = m.moi; clearInterval(this.rappel); this.passer('connecte'); this.seConnecter(); }
    if (!this.pc) this.creer(Array.isArray(m.ice) && m.ice.length ? m.ice : STUN);
    const pc = this.pc;
    await pc.setRemoteDescription(m.sdp);
    this.viderCandidats();
    await pc.setLocalDescription(await pc.createAnswer());
    this.dire('reponse', { sdp: pc.localDescription.toJSON() });
  }

  brancherCanal(c) { this.canal = c; c.onmessage = (e) => { try { this.q.quandMot?.(JSON.parse(e.data)); } catch { /* illisible */ } }; }
  /** Une question du proche, une réponse de l'enfant. */
  mot(objet) { if (this.canal && this.canal.readyState === 'open') { this.canal.send(JSON.stringify(objet)); return true; } return false; }
}

/** Ce qu'on dit à l'adulte quand un appel s'arrête. */
export function raisonDite(raison, nom) {
  return { 'sans-reponse': `${nom} ne répond pas.`, refuse: `${nom} ne peut pas répondre maintenant.`, manque: `${nom} a appelé.`, fini: 'L’appel est terminé.',
    impossible: "Les deux appareils n'arrivent pas à se joindre. Essayez en Wi-Fi, ou depuis un autre réseau.", coupe: 'La connexion a été perdue.', ailleurs: 'Un autre appareil a répondu.' }[raison] || raison || '';
}

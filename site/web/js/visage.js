// 📷 LE VISAGE D'UN PROCHE, à la place du bonhomme jaune : l'enfant reconnaît qui il appelle, et qui l'appelle.
//
// Le proche met sa photo lui-même, depuis son lien. Elle est cadrée et chiffrée ici, avec le secret du lien (AES-CBC et un
// sceau HMAC : la tablette sait les ouvrir aussi, voir desktop/…/Lib/Visages.cs), puis gardée par eyzi.fr, qui ne peut pas la lire.
import { API } from './ia.js';
import { Ligne } from './visio.js';

const te = new TextEncoder(), COTE = 480;
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const enB64 = (u) => { let b = ''; for (let i = 0; i < u.length; i += 8192) b += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(b); };

async function coffre(secret) {
  const h = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(t + secret)));
  return {
    boite: Array.from(await h('visage:'), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32),
    aes: await crypto.subtle.importKey('raw', await h('visage-cle:'), { name: 'AES-CBC' }, false, ['encrypt', 'decrypt']),
    mac: await crypto.subtle.importKey('raw', await h('visage-sceau:'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']),
  };
}
async function demander(corps) {
  let r; try { r = await fetch(`${API}/api/visage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }); } catch { throw new Error('Pas de connexion à Internet.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.message || `Le serveur ne répond pas (${r.status}).`);
  return j;
}

/** Range la photo (data:image/jpeg) pour ce lien ; elle remplace la précédente. Rend sa version. */
export async function poserVisage(secret, dataUrl) {
  const k = await coffre(secret), clair = deB64(dataUrl.split(',')[1]), iv = crypto.getRandomValues(new Uint8Array(16));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, k.aes, clair)), corps = new Uint8Array(16 + ct.length);
  corps.set(iv); corps.set(ct, 16);
  const sceau = new Uint8Array(await crypto.subtle.sign('HMAC', k.mac, corps)), tout = new Uint8Array(corps.length + 32);
  tout.set(corps); tout.set(sceau, corps.length);
  return (await demander({ faire: 'poser', boite: k.boite, c: enB64(tout) })).v;
}

/** La photo de ce lien, en data:image/jpeg ; vide s'il n'y en a pas. */
export async function lireVisage(secret) {
  const k = await coffre(secret), { v, c } = await demander({ faire: 'lire', boite: k.boite });
  if (!v || !c) return { v: '', photo: '' };
  const tout = deB64(c), corps = tout.slice(0, tout.length - 32);
  if (tout.length < 100 || !(await crypto.subtle.verify('HMAC', k.mac, tout.slice(tout.length - 32), corps))) throw new Error('Photo illisible.');
  return { v, photo: 'data:image/jpeg;base64,' + enB64(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-CBC', iv: corps.slice(0, 16) }, k.aes, corps.slice(16)))) };
}
export async function oterVisage(secret) { await demander({ faire: 'oter', boite: (await coffre(secret)).boite }); }

/** Quelles photos sont nouvelles : [{ secret, v }]. Une seule demande pour toute la liste. */
export async function versionsVisages(secrets) {
  const boites = await Promise.all(secrets.map(async (s) => (await coffre(s)).boite)), { l } = await demander({ faire: 'voir', boites });
  return l.map((x) => x.split(':')).map(([b, v]) => ({ secret: secrets[boites.indexOf(b)], v })).filter((x) => x.secret);
}

/** Dit à la tablette, si elle est allumée, qu'une nouvelle photo l'attend (sinon elle la trouvera toute seule). Un parent n'est pas « là » pour autant. */
export async function prevenirVisage(secret) {
  const ligne = new Ligne();
  try {
    const s = await ligne.ajouter(secret, () => {}), m = { type: 'visage', de: 'proche', moi: 'photo', parti: true };
    for (const d of [0, 1500, 3000]) { await new Promise((ok) => setTimeout(ok, d ? 1500 : 0)); await ligne.envoyer(s, m); }
    await new Promise((ok) => setTimeout(ok, 1500));
  } catch { /* la tablette la trouvera à sa prochaine visite */ } finally { ligne.fermer(); }
}

// ---------------------------------------------------------------- choisir et cadrer

const STYLE = `.vs-fond{position:fixed;inset:0;z-index:50;background:rgba(34,22,63,.72);display:grid;place-items:center;padding:16px}
.vs-carte{background:#fff;color:#1D1736;border-radius:26px;padding:20px;width:min(100%,400px);max-height:100%;overflow:auto;display:grid;gap:14px;justify-items:center;text-align:center}
.vs-carte h2{margin:0;font-size:24px;font-weight:600}.vs-carte p{margin:0;color:#6A6585;font-size:16px}
.vs-cadre{width:min(100%,320px,46vh);aspect-ratio:1;border-radius:36px;touch-action:none;cursor:grab;background:#EDE8FA;box-shadow:0 0 0 5px #5B3FD0}
.vs-carte input[type=range]{width:min(100%,300px);height:36px;accent-color:#5B3FD0}
.vs-boutons{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}.vs-boutons button{border:0;border-radius:999px;padding:14px 24px;font:inherit;font-weight:600;background:#EDE8FA;color:#1D1736;cursor:pointer}.vs-boutons .vs-oui{background:#5B3FD0;color:#fff}`;
function poserStyle() { if (!document.getElementById('vs-style')) { const s = document.createElement('style'); s.id = 'vs-style'; s.textContent = STYLE; document.head.append(s); } }

/** Ouvre l'appareil photo ou les photos du téléphone ; rend le fichier, ou null. */
export const choisirFichier = () => new Promise((ok) => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; i.id = 'vs-fichier';
  i.addEventListener('change', () => { ok(i.files[0] || null); i.remove(); }); i.addEventListener('cancel', () => { ok(null); i.remove(); });
  document.getElementById('vs-fichier')?.remove(); document.body.append(i); i.click();
});

/** Le visage bien au milieu : on fait glisser la photo, on pince ou on règle le zoom. Rend un carré en data:image/jpeg, ou null. */
export async function cadrer(fichier, titre = 'Votre visage bien au milieu') {
  poserStyle();
  const img = new Image(), url = URL.createObjectURL(fichier);
  img.src = url;
  try { await img.decode(); } catch { URL.revokeObjectURL(url); throw new Error("Cette image ne s'ouvre pas. Essayez-en une autre."); }
  const W = img.naturalWidth, H = img.naturalHeight, fond = document.createElement('div'), cv = document.createElement('canvas');
  fond.className = 'vs-fond'; cv.width = cv.height = COTE; cv.className = 'vs-cadre';
  fond.innerHTML = '<div class="vs-carte" role="dialog" aria-modal="true"><h2></h2><p>Faites glisser la photo, et réglez le zoom.</p><input type="range" min="0" max="100" value="0" aria-label="Zoom"><div class="vs-boutons"><button type="button" class="vs-non">Annuler</button><button type="button" class="vs-oui">C’est bien</button></div></div>';
  fond.querySelector('h2').textContent = titre; fond.querySelector('p').after(cv);
  const base = COTE / Math.min(W, H), zoom = fond.querySelector('input'), ctx = cv.getContext('2d');
  let k = 1, x = W / 2, y = H > W ? Math.max(W / 2, H * 0.42) : H / 2;      // en pied ou en buste, le visage est plutôt en haut
  const dessiner = () => {
    const demi = COTE / 2 / (base * k); x = Math.min(W - demi, Math.max(demi, x)); y = Math.min(H - demi, Math.max(demi, y));
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, COTE, COTE); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, x - demi, y - demi, 2 * demi, 2 * demi, 0, 0, COTE, COTE);
  };
  const doigts = new Map(); let ecart = 0;
  const zoomer = (v) => { k = Math.min(5, Math.max(1, v)); zoom.value = String(Math.log(k) / Math.log(5) * 100); dessiner(); };
  zoom.oninput = () => { k = 5 ** (zoom.value / 100); dessiner(); };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); ecart = 0; });
  cv.addEventListener('pointermove', (e) => {
    const a = doigts.get(e.pointerId); if (!a) return;
    const f = COTE / cv.clientWidth / (base * k) / doigts.size;
    x -= (e.clientX - a[0]) * f; y -= (e.clientY - a[1]) * f; doigts.set(e.pointerId, [e.clientX, e.clientY]);
    if (doigts.size === 2) { const [p, q] = [...doigts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (ecart) zoomer(k * d / ecart); ecart = d; }
    dessiner();
  });
  ['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, (e) => { doigts.delete(e.pointerId); ecart = 0; }));
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoomer(k * (e.deltaY < 0 ? 1.08 : 0.93)); }, { passive: false });
  document.body.append(fond); dessiner(); fond.querySelector('.vs-oui').focus();
  return new Promise((ok) => {
    const finir = (v) => { removeEventListener('keydown', echap); URL.revokeObjectURL(url); fond.remove(); ok(v); }, echap = (e) => { if (e.key === 'Escape') finir(null); };
    addEventListener('keydown', echap);
    fond.querySelector('.vs-non').onclick = () => finir(null); fond.querySelector('.vs-oui').onclick = () => finir(cv.toDataURL('image/jpeg', 0.85));
  });
}

// ---------------------------------------------------------------- la carte « Ma photo », sur la page d'un proche ou d'un parent

const STYLE_CARTE = `.vs-visage{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 16px;align-items:center;text-align:left}
.vs-rond{width:84px;height:84px;border-radius:50%;background:#FFF0C9;display:grid;place-items:center;font-size:50px;line-height:1;overflow:hidden}.vs-rond img{width:100%;height:100%;object-fit:cover;display:block}
.vs-visage p{margin:0;font-size:17px}.vs-actions{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.vs-actions button{border:0;border-radius:999px;padding:13px 22px;font:inherit;font-weight:600;cursor:pointer;background:#5B3FD0;color:#fff}.vs-actions button.vs-leger{background:#EDE8FA;color:#1D1736}.vs-actions button:disabled{opacity:.6}`;

/**
 * Le visage que voit l'enfant, et de quoi le mettre, le changer ou le retirer. textes : { sans, avec, envoye, titre } ;
 * prevenir() : dire à la tablette qu'une photo l'attend (par défaut, une ligne ouverte le temps de le dire).
 */
export function carteVisage(secret, textes, prevenir = () => prevenirVisage(secret)) {
  poserStyle();
  if (!document.getElementById('vs-style-carte')) { const s = document.createElement('style'); s.id = 'vs-style-carte'; s.textContent = STYLE_CARTE; document.head.append(s); }
  const boite = document.createElement('div'), rond = document.createElement('span'), mot = document.createElement('p'), actions = document.createElement('div');
  boite.className = 'vs-visage'; rond.className = 'vs-rond'; mot.setAttribute('role', 'status'); actions.className = 'vs-actions'; boite.append(rond, mot, actions);
  let photo = '';
  const b = (texte, classe, faire) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = texte; x.className = classe; x.onclick = faire; return x; };
  const montrer = (dit) => {
    rond.textContent = photo ? '' : '🙂';
    if (photo) { const i = new Image(); i.src = photo; i.alt = 'La photo'; rond.append(i); }
    mot.textContent = dit || (photo ? textes.avec : textes.sans);
    actions.replaceChildren(...(photo ? [b('Changer', 'vs-leger', mettre), b('Retirer', 'vs-leger', retirer)] : [b(textes.bouton || '📷 Ajouter ma photo', '', mettre)]));
  };
  const occupe = (dit) => { mot.textContent = dit; actions.querySelectorAll('button').forEach((x) => { x.disabled = true; }); };
  async function mettre() {
    try {
      const f = await choisirFichier(); if (!f) return;
      const carre = await cadrer(f, textes.titre); if (!carre) return;
      occupe("J'envoie la photo…");
      await poserVisage(secret, carre);
      photo = carre; montrer(textes.envoye); Promise.resolve(prevenir()).catch(() => {});
    } catch (e) { montrer(e.message); }
  }
  async function retirer() {
    try { occupe('Un instant…'); await oterVisage(secret); photo = ''; montrer(); Promise.resolve(prevenir()).catch(() => {}); } catch (e) { montrer(e.message); }
  }
  montrer();
  lireVisage(secret).then((x) => { if (x.photo && !photo) { photo = x.photo; montrer(); } }).catch((e) => console.warn('visage :', e.message));
  return boite;
}

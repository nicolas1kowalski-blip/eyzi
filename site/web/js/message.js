// 📨 ENVOYER UN LIEN PAR MESSAGE. Eyzi n'envoie rien lui-même : il ouvre l'application de messages du téléphone (SMS,
// WhatsApp, ou une autre) avec le texte déjà écrit. Le numéro, s'il est donné, ne quitte pas l'appareil.
const de = (n) => (/^[aeiouyhàâéèêëîïôöùûü]/i.test(n) ? "d'" + n : 'de ' + n);
export const leLien = (secret, enfant, proche) => 'https://eyzi.fr/visio.html#' + new URLSearchParams({ s: secret, n: enfant || '', q: proche || '' });
export const lePetitMot = (enfant, proche) => `Bonjour ${proche} ! Voici le lien pour appeler ${enfant || "l'enfant"} en vidéo, sans rien installer : il suffit de l'ouvrir sur un téléphone et de toucher "Appeler". Vous pouvez aussi y mettre votre photo, pour que ${enfant || "l'enfant"} vous reconnaisse. Il est personnel et marche à chaque fois, gardez-le bien.`;
export const titreLien = (proche) => `Le lien ${de(proche)}`;
const chiffres = (n) => (n || '').replace(/[^\d+]/g, '').replace(/^00/, '+');
/** « ?& » : la seule écriture que comprennent à la fois l'iPhone et Android. */
export const adresseSms = (texte, numero = '') => `sms:${chiffres(numero)}?&body=${encodeURIComponent(texte)}`;
/** WhatsApp veut le numéro avec l'indicatif du pays, sans « + » ; un 06 français devient 336. */
export const adresseWhatsApp = (texte, numero = '') => { let n = chiffres(numero); n = n.startsWith('+') ? n.slice(1) : n.startsWith('0') && n.length === 10 ? '33' + n.slice(1) : ''; return `https://wa.me/${n}?text=${encodeURIComponent(texte)}`; };

/** Les boutons : SMS, WhatsApp, une autre application, copier. dire(texte) : ce qui s'affiche après. */
export function boutonsMessage({ texte, url, dire = () => {}, titre = 'Eyzi' }) {
  const tout = () => `${texte}\n${url}`, boite = document.createElement('div'); boite.className = 'message-boutons';
  const num = document.createElement('input'); num.type = 'tel'; num.placeholder = 'Son numéro (facultatif)'; num.autocomplete = 'off'; num.maxLength = 20; num.setAttribute('aria-label', 'Son numéro de téléphone, facultatif');
  const lien = (nom, classe, adresse) => { const a = document.createElement('a'); a.className = 'btn ' + classe; a.textContent = nom; a.href = adresse(''); a.addEventListener('click', () => { a.href = adresse(num.value); dire('Choisissez la personne si besoin, puis touchez Envoyer.'); }); return a; };
  const sms = lien('💬 Par SMS', 'principal', (n) => adresseSms(tout(), n)), wa = lien('🟢 Par WhatsApp', '', (n) => adresseWhatsApp(tout(), n)); wa.target = '_blank'; wa.rel = 'noopener noreferrer';
  boite.append(num, sms, wa);
  if (navigator.share) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = '📤 Autre application'; b.onclick = async () => { try { await navigator.share({ title: titre, text: texte, url }); } catch (e) { if (e.name !== 'AbortError') dire("Ça n'a pas marché : copiez plutôt le message."); } }; boite.append(b); }
  const c = document.createElement('button'); c.type = 'button'; c.className = 'btn'; c.textContent = '📋 Copier le message'; c.onclick = async () => { try { await navigator.clipboard.writeText(tout()); dire('Le message est copié : collez-le où vous voulez.'); } catch { prompt('Copiez ce message :', tout()); } }; boite.append(c);
  return boite;
}
export const STYLE_MESSAGE = '.message-boutons{display:grid;gap:10px}.message-boutons .btn{display:block;width:100%;text-align:center;text-decoration:none;color:inherit;font-size:19px;padding:14px 18px}.message-boutons .btn.principal{color:#fff}.apercu-message{background:#E9F8EC;border-radius:20px 20px 20px 6px;padding:14px 16px;font-size:16px;line-height:1.4;overflow-wrap:anywhere}';

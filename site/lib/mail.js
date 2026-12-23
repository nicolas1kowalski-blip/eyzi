// Envoi d'e-mails depuis contact@eyzi.fr via le serveur SMTP de la boîte (OVH).
// Variables d'environnement (Vercel → Settings → Environment Variables) :
//   SMTP_USER  = contact@eyzi.fr            (identifiant de la boîte)
//   SMTP_PASS  = mot de passe de la boîte   (secret, uniquement dans Vercel)
//   SMTP_HOST  = ssl0.ovh.net (défaut)      SMTP_PORT = 465 (défaut)
//   NOTIFY_TO  = adresse qui reçoit les demandes (défaut : SMTP_USER)
//   MAIL_COPY  = adresse qui reçoit en copie cachée les mails de licence et de refus (défaut : SMTP_USER)
// Sans SMTP_USER/SMTP_PASS, aucun e-mail n'est envoyé (la demande reste
// enregistrée dans Supabase, et la réponse du formulaire le signale).
import nodemailer from 'nodemailer';

export function mailConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function transport() {
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'ssl0.ovh.net',
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  });
}

// Un envoi par SMTP ne laisse AUCUNE trace dans le dossier « Envoyés » de la boîte : seul un
// logiciel de messagerie y range ses copies. Pour garder la preuve de ce qui est parti aux
// familles (numéro de licence, refus), chaque mail est envoyé en copie cachée à la boîte
// elle-même (ou à MAIL_COPY si la variable est réglée ; MAIL_COPY=non pour ne rien copier).
function copyTo() {
  const c = String(process.env.MAIL_COPY || '').trim();
  if (/^(non|no|0|off)$/i.test(c)) return undefined;
  return c || process.env.SMTP_USER;
}

const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/// Prévient l'éditeur d'une nouvelle demande (licence ou retour).
export async function notifyEditor(r) {
  const to = process.env.NOTIFY_TO || process.env.SMTP_USER;
  const isLic = r.topic === 'licence';
  const subject = isLic
    ? `[Eyzi] Demande de licence — ${r.name} (${r.kind}, ${r.tablets} tablette${r.tablets > 1 ? 's' : ''})`
    : `[Eyzi] Retour d'utilisateur — ${r.name || 'anonyme'}`;
  const rows = [
    ['Type', isLic ? 'Demande de licence' : "Retour d'utilisateur"],
    ['Nom', r.name], ['E-mail', r.email || '—'], ['Profil', r.kind], ['Établissement', r.org || '—'],
    ['Enfant', r.child || '—'], ['Commande oculaire', r.gear || '—'], ['Tablettes', String(r.tablets)],
    ['Recontact pour avis', r.recontact ? 'oui' : 'non'], ['Message', r.message || '—'],
  ];
  const admin = 'https://eyzi.fr/admin.html';
  if (isLic) {
    rows.push(['Licence', r.licenceKey
      ? (r.resent ? `${r.licenceKey} (déjà attribuée à cette adresse, renvoyée)` : `${r.licenceKey} — créée et envoyée automatiquement`)
      : 'EN ATTENTE de votre validation']);
    if (r.placesLeft != null) rows.push(['Places restantes', String(r.placesLeft)]);
  }
  const text = rows.map(([k, v]) => `${k} : ${v}`).join('\n') +
    (isLic && !r.licenceKey ? `\n\nValider ou refuser : ${admin}\n(« Valider » crée la licence et l'envoie à la famille.)\n` : '') +
    `\nPour répondre à ${r.email || '(pas d\'adresse)'} : répondez simplement à cet e-mail.`;
  const html = `<h2 style="font-family:sans-serif">${esc(subject)}</h2>` +
    `<table style="font-family:sans-serif;border-collapse:collapse">` +
    rows.map(([k, v]) => `<tr><td style="padding:4px 10px 4px 0;color:#555"><b>${esc(k)}</b></td><td style="padding:4px 0;white-space:pre-wrap">${esc(v)}</td></tr>`).join('') +
    `</table>` +
    (isLic && !r.licenceKey ? `<p style="font-family:sans-serif"><a href="${admin}" style="display:inline-block;background:#1F5EFF;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:bold">Valider ou refuser la demande</a><br><small>« Valider » crée la licence et l'envoie à la famille.</small></p>` : '') +
    (r.email ? `<p style="font-family:sans-serif">Répondre : <a href="mailto:${esc(r.email)}">${esc(r.email)}</a></p>` : '');
  await transport().sendMail({
    from: `"Eyzi — site" <${process.env.SMTP_USER}>`, to, subject, text, html,
    replyTo: r.email || undefined,
  });
}

/// Accusé de réception à la famille (demande de licence seulement).
export async function acknowledge(r) {
  if (!r.email) return;
  const first = (r.name || '').trim().split(/\s+/)[0] || '';
  const text =
`Bonjour${first ? ' ' + first : ''},

Nous avons bien reçu votre demande de licence pour Eyzi${r.child ? ' (pour ' + r.child + ')' : ''}.

Eyzi est gratuite. Nous donnons les licences par petits groupes, pour pouvoir aider chaque famille. Vous recevrez votre numéro (EYZ-…) par e-mail, en général sous quelques jours. S'il n'y a plus de place pour le moment, nous vous le dirons et nous garderons votre demande.

En attendant, vous pouvez déjà installer l'application et l'essayer 10 jours sans licence : https://eyzi.fr
Le guide : https://eyzi.fr/guide.html

Une question ? Répondez simplement à ce message.

L'équipe Eyzi
contact@eyzi.fr`;
  await transport().sendMail({
    from: `"Eyzi" <${process.env.SMTP_USER}>`, to: r.email, subject: 'Votre demande de licence Eyzi est bien reçue', text,
  });
}

export const KEY_PLACEHOLDER = 'EYZ-XXXX-XXXX-XXXX-XXXX';

/// Le texte du mail de licence (relu et modifiable dans la page admin avant l'envoi).
export function licenceMail(r) {
  const first = (r.name || '').trim().split(/\s+/)[0] || '';
  const key = r.licenceKey || KEY_PLACEHOLDER;
  const text =
`Bonjour${first ? ' ' + first : ''},

Bienvenue dans Eyzi ! Voici votre numéro de licence :

    ${key}

Pour l'installer :
1. Téléchargez l'application sur https://eyzi.fr (bouton « Télécharger ») et installez-la sur la tablette de l'enfant.
2. Au premier démarrage, entrez ce numéro, puis choisissez un mot de passe famille : il protège vos photos et vos voix, et il doit être le même sur chaque tablette (${r.tablets > 1 ? r.tablets + ' tablettes' : '1 tablette'} avec cette licence).
3. Le guide pas à pas : https://eyzi.fr/guide.html

L'application est gratuite, et elle le restera.

Il y a aussi l'écoute : vous posez une question à voix haute, et la tablette propose des réponses que votre enfant regarde. Pour qu'elle entende votre voix, il faut une clé Azure, un service de Microsoft. Chaque famille crée la sienne en une dizaine de minutes. Le niveau gratuit suffit en général, mais Microsoft demande une carte bancaire pour vérifier votre identité. Tout est expliqué ici : https://eyzi.fr/guide.html#crer-sa-cl-azure-en-dix-minutes

Les réponses sont proposées par une intelligence artificielle, si vous l'activez dans les réglages. Nous vous offrons 200 questions par mois pour le moment. C'est un service qui nous coûte, donc cela pourra changer un jour ; nous vous préviendrons avant.

Vous pouvez très bien vous passer des deux. Les jeux, les leçons, les histoires et le tableau de communication marchent sans elles.

Un problème, une idée ? Répondez simplement à ce message, ou passez par https://eyzi.fr/retours.html. Vos retours font l'application.

L'équipe Eyzi
contact@eyzi.fr`;
  return { subject: 'Votre licence Eyzi : ' + key, text };
}

/// La famille reçoit son numéro de licence et la marche à suivre. « mail » = le texte relu dans la page admin (le numéro provisoire y est remplacé).
export async function sendLicence(r, mail) {
  if (!r.email || !r.licenceKey) return;
  const m = mail && mail.text ? { subject: String(mail.subject || ''), text: String(mail.text) } : licenceMail(r);
  m.subject = (m.subject || 'Votre licence Eyzi : ' + r.licenceKey).split(KEY_PLACEHOLDER).join(r.licenceKey);
  m.text = m.text.split(KEY_PLACEHOLDER).join(r.licenceKey);
  await transport().sendMail({ from: `"Eyzi" <${process.env.SMTP_USER}>`, to: r.email, bcc: copyTo(), subject: m.subject, text: m.text });
}

/// Le texte du refus poli (relu et modifiable dans la page admin).
export function refuseMail(r, note) {
  const first = (r.name || '').trim().split(/\s+/)[0] || '';
  const text =
`Bonjour${first ? ' ' + first : ''},

Merci pour votre demande de licence Eyzi. Nous ne pouvons malheureusement pas vous attribuer de licence pour le moment : nous avançons avec un petit nombre de familles, pour pouvoir aider chacune.
${note ? '\n' + note.trim() + '\n' : ''}
Vous pouvez toujours installer l'application et l'essayer 10 jours sans licence : https://eyzi.fr
Dès qu'une place se libère, nous vous recontacterons à cette adresse.

L'équipe Eyzi
contact@eyzi.fr`;
  return { subject: 'Votre demande de licence Eyzi', text };
}

/// Réponse polie quand l'éditeur refuse (ou n'a pas de place). « mail » = le texte relu dans la page admin.
export async function refuse(r, note, mail) {
  if (!r.email) return;
  const m = mail && mail.text ? { subject: String(mail.subject || 'Votre demande de licence Eyzi'), text: String(mail.text) } : refuseMail(r, note);
  await transport().sendMail({ from: `"Eyzi" <${process.env.SMTP_USER}>`, to: r.email, bcc: copyTo(), subject: m.subject, text: m.text });
}

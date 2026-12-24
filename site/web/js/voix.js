// 🔊 LA VOIX : seulement des voix de FEMME en français, prises dans les voix de
// l'appareil (Windows, iPad, Android, Mac). Les navigateurs ne disent pas si
// une voix est une femme ou un homme : on ne garde que les voix dont le nom
// est connu comme féminin. Sans voix de femme, Eyzi affiche la phrase et ne
// parle pas (les réglages le disent).

const FEMMES = ['amélie', 'amelie', 'audrey', 'aurélie', 'aurelie', 'marie', 'virginie', 'julie', 'hortense', 'denise', 'eloise', 'éloïse',
  'vivienne', 'brigitte', 'coralie', 'jacqueline', 'josephine', 'joséphine', 'ariane', 'charline', 'sylvie', 'yvette', 'céleste', 'celeste',
  'chantal', 'sabine', 'google français', 'google francais', 'microsoft denise', 'microsoft eloise'];
const HOMMES = ['thomas', 'daniel', 'henri', 'paul', 'claude', 'jacques', 'guillaume', 'antoine', 'jérôme', 'jerome', 'alain', 'rémy', 'remy',
  'nicolas', 'fabrice', 'gérard', 'gerard', 'maxime', 'jean', 'yves', 'alexandre', 'louis', 'grégoire', 'fabien', 'mathieu', 'xavier'];

let voixChoisie = null;
let nomVoulu = '';

export function voixDeFemme() {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().filter((v) => {
    if (!/^fr/i.test(v.lang)) return false;
    const n = v.name.toLowerCase();
    if (HOMMES.some((h) => n.includes(h))) return false;
    return FEMMES.some((f) => n.includes(f));
  }).sort((a, b) => (/^fr-fr/i.test(b.lang) - /^fr-fr/i.test(a.lang)) || (b.localService - a.localService));
}

function choisir() {
  const l = voixDeFemme();
  voixChoisie = l.find((v) => v.name === nomVoulu) || l[0] || null;
  return voixChoisie;
}

export function reglerVoix(nom) { nomVoulu = nom || ''; choisir(); }
export const voixActuelle = () => voixChoisie || choisir();

if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', choisir);

/** Dire une phrase. Renvoie une promesse résolue quand c'est dit (ou tout de suite sans voix). */
export function dire(texte, { hauteur = 1.05, debit = 0.95 } = {}) {
  return new Promise((ok) => {
    const v = voixActuelle();
    if (!v || !texte) { ok(false); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texte);
    u.voice = v; u.lang = v.lang; u.rate = debit; u.pitch = hauteur;
    u.onend = () => ok(true); u.onerror = () => ok(false);
    speechSynthesis.speak(u);
    setTimeout(() => ok(true), 12000);
  });
}

let ctx = null;
/** Le petit carillon de « Je veux dire… » : deux notes douces, pour que l'adulte tourne la tête. */
export function carillon() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ctx.currentTime + 0.02;
    [[784, 0], [1047, 0.18]].forEach(([f, d]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t0 + d);
      g.gain.linearRampToValueAtTime(0.22, t0 + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + d + 0.7);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + d); o.stop(t0 + d + 0.75);
    });
  } catch { /* pas de son : tant pis */ }
}

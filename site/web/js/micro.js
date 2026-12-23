// 🎤 L'ÉCOUTE : la voix de l'adulte devient du texte.
//
// 1) Avec la clé Azure de la famille (reçue de la tablette) ou l'accès prêté par Eyzi : le même service que
//    l'application Windows, nettement meilleur que la dictée du navigateur, et qui marche partout (iPad compris).
// 2) Sinon, la dictée du navigateur. Beaucoup de navigateurs s'arrêtent SANS jamais dire « c'est fini » : on garde
//    alors ce qui a été entendu, au lieu de le perdre (c'était la cause des questions qui ne partaient pas).
//
// Dans les deux cas on ouvre le micro nous-mêmes, avec la réduction de bruit, et on montre le niveau du son :
// l'adulte voit tout de suite si la tablette l'entend.

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const APPLE = /iPad|iPhone|Macintosh/.test(navigator.userAgent);
const DEBUT_MAX = 8000;    // silence toléré avant le premier mot
const TOTAL_MAX = 20000;   // une question ne dure pas plus

export const dicteeNavigateur = !!SR;

let sdk = null;
function chargerSdk() {
  if (window.SpeechSDK) return Promise.resolve(window.SpeechSDK);
  sdk = sdk || new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'lib/azure-parole.min.js';
    s.onload = () => (window.SpeechSDK ? ok(window.SpeechSDK) : ko(new Error('service de parole illisible')));
    s.onerror = () => { sdk = null; ko(new Error('service de parole non chargé (réseau)')); };
    document.head.append(s);
  });
  return sdk;
}
/** À l'avance, pour que le premier appui réponde tout de suite. */
export function preparer() { chargerSdk().catch(() => {}); }

function expliquer(e) {
  const n = (e && (e.name || e.error)) || '';
  if (/NotAllowed|not-allowed|service-not-allowed|Permission/i.test(n)) return "Le micro est bloqué. Touchez le cadenas (ou « aA » sur iPad) à côté de l'adresse, puis autorisez le micro.";
  if (/NotFound|audio-capture/i.test(n)) return "Aucun micro trouvé sur cet appareil.";
  if (/NotReadable/i.test(n)) return "Le micro est déjà utilisé par une autre application.";
  if (/network/i.test(n)) return "Pas de réseau pour comprendre la voix.";
  return (e && e.message) || "Le micro n'a pas pu s'ouvrir.";
}

async function ouvrirMicro() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("Ce navigateur ne donne pas accès au micro.");
  return navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
}

/** Le niveau du son, de 0 à 1, une vingtaine de fois par seconde. */
function mesurer(flux, quand) {
  let ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume?.();
    const a = ctx.createAnalyser(); a.fftSize = 512;
    ctx.createMediaStreamSource(flux).connect(a);
    const t = new Uint8Array(a.fftSize);
    const id = setInterval(() => {
      a.getByteTimeDomainData(t);
      let s = 0; for (const v of t) s += (v - 128) ** 2;
      quand(Math.min(1, Math.sqrt(s / t.length) / 32));
    }, 50);
    return () => { clearInterval(id); ctx.close?.(); };
  } catch { return () => {}; }
}

/**
 * Écoute une question, au micro ou dans le son d'un appel (source). acces : { cle, region } ou { jeton, region } ou null (dictée du navigateur).
 * Rend { fini: Promise<texte>, arreter(garder) }. Le texte est vide si rien n'a été entendu ; une erreur porte un
 * message prêt à être montré.
 */
export function ecouter({ acces = null, source = null, mots = [], partiel = () => {}, niveau = () => {}, pret = () => {} } = {}) {
  let entendu = '', fermer = () => {}, finir, echouer, clos = false;
  const fini = new Promise((ok, ko) => { finir = ok; echouer = ko; });
  const clore = (texte, erreur) => {
    if (clos) return;
    clos = true; clearTimeout(garde);
    try { fermer(); } catch { /* déjà fermé */ }
    if (erreur) echouer(new Error(expliquer(erreur))); else finir(String(texte || '').trim());
  };
  const garde = setTimeout(() => clore(entendu), TOTAL_MAX);
  const note = (t) => { entendu = t || entendu; partiel(entendu); };

  (async () => {
    // iPad, iPhone, Mac : la dictée du navigateur veut le micro pour elle seule, et tout de suite après l'appui.
    if (!acces && SR && APPLE) { parNavigateur(); return; }
    const flux = source ? new MediaStream(source.getAudioTracks().map((t) => t.clone())) : await ouvrirMicro();
    if (clos) { flux.getTracks().forEach((x) => x.stop()); return; }
    const cesser = mesurer(flux, niveau);
    fermer = () => { cesser(); flux.getTracks().forEach((x) => x.stop()); };
    if (acces) {
      try { await parAzure(acces, flux, mots); return; }
      catch (e) { if (!SR || clos || source) throw e; console.warn('Azure :', e.message); } // clé refusée, quota… : la dictée du navigateur prend le relais
    }
    if (!SR) throw new Error("Ce navigateur ne sait pas écrire la voix. Reliez Eyzi à la tablette (Réglages) : l'écoute passera par la clé Azure de la famille.");
    parNavigateur();
  })().catch((e) => clore('', e));

  function parAzure(a, flux, liste) {
    return chargerSdk().then((S) => new Promise((ok, ko) => {
      if (clos) { ok(); return; }
      const c = a.cle ? S.SpeechConfig.fromSubscription(a.cle, a.region) : S.SpeechConfig.fromAuthorizationToken(a.jeton, a.region);
      c.speechRecognitionLanguage = 'fr-FR';
      c.setProperty(S.PropertyId.SpeechServiceConnection_InitialSilenceTimeoutMs, String(DEBUT_MAX));
      c.setProperty(S.PropertyId.SpeechServiceConnection_EndSilenceTimeoutMs, '900');
      c.setProperty(S.PropertyId.Speech_SegmentationSilenceTimeoutMs, '900');
      const r = new S.SpeechRecognizer(c, S.AudioConfig.fromStreamInput(flux));
      // Les mots de la maison (prénoms, doudou, plats…) : mieux reconnus quand on les annonce.
      const p = S.PhraseListGrammar.fromRecognizer(r);
      liste.slice(0, 120).forEach((m) => { if (m && m.length > 1) p.addPhrase(m); });
      const avant = fermer;
      fermer = () => { avant(); try { r.close(); } catch { /* déjà fermé */ } };
      r.recognizing = (_, e) => note(e.result.text);
      r.canceled = (_, e) => { if (!clos && e.reason === S.CancellationReason.Error) { fermer = avant; try { r.close(); } catch { /* rien */ } ko(new Error(e.errorDetails || 'Azure a coupé')); } };
      r.sessionStarted = () => pret();
      r.recognizeOnceAsync((res) => { if (res.reason === S.ResultReason.Canceled) return; ok(); clore(res.text || entendu); }, (err) => { fermer = avant; ko(new Error(String(err))); });
    }));
  }

  function parNavigateur() {
    let essais = 0;
    // Deux prises du micro en même temps gênent certains navigateurs (iPad) : la mesure s'arrête, la dictée le reprend.
    if (APPLE) { fermer(); fermer = () => {}; }
    const lancer = () => {
      if (clos) return;
      const r = new SR();
      r.lang = 'fr-FR'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false;
      const avant = fermer;
      fermer = () => { avant(); r.onend = r.onerror = r.onresult = null; try { r.abort(); } catch { /* déjà fini */ } };
      r.onstart = () => pret();
      r.onresult = (e) => {
        const t = Array.from(e.results, (x) => x[0].transcript).join(' ').replace(/\s+/g, ' ');
        note(t);
        if (e.results[e.results.length - 1].isFinal) clore(t);
      };
      r.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') clore('', e); };
      r.onend = () => {
        if (entendu) { clore(entendu); return; }        // arrêté sans « final » : ce qu'on a entendu compte
        fermer = avant;
        if (essais++ < 2) setTimeout(lancer, 150); else clore('');
      };
      try { r.start(); } catch (e) { clore('', e); }
    };
    lancer();
  }

  return { fini, arreter: (garder = true) => clore(garder ? entendu : '') };
}

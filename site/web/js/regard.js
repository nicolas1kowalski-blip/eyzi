// 👁 LE REGARD, version web : la commande oculaire (Windows, iPad) déplace le
// curseur, et Eyzi choisit la case quand le curseur y reste. Les règles de
// l'application Windows (Gaze/DwellController.cs) :
//  - temps de fixation réglable (900 ms par défaut), cercle qui se remplit au
//    centre de la case ;
//  - un écart bref (0,35 s) ne remet pas la progression à zéro, et une case
//    quittée garde un moment ce qui a été fixé (1,6 s, qui s'efface) ;
//  - un regard proche d'une case (80 px) est attiré dessus ;
//  - après un choix, il FAUT s'éloigner de 95 px pour en choisir un autre, et
//    rien ne se choisit pendant 0,5 s ;
//  - le temps de découverte : quand une page apparaît, ses cases sont pâles et
//    le regard ne peut pas les choisir (le doigt, lui, peut toujours) ;
//  - un curseur figé (la commande oculaire a perdu les yeux) ne choisit rien ;
//  - seules les cases marquées data-regard réagissent : les boutons de
//    l'adulte (ligne grise du bas) ne se déclenchent jamais au regard ;
//  - rien ne bouge tant qu'on ne regarde pas : aucune boucle quand le
//    curseur ne bouge pas.

const SNAP = 80, STICKY = 30, REARM = 95, COOLDOWN = 500, GRACE = 350, MEM_WINDOW = 1600, MEM_DECAY = 0.9, FIGE = 400,
  DOUBLE = 250; // au doigt : juste de quoi ignorer un double appui

export function creerRegard({ racine = document, quandChoisi }) {
  // mode : « regard » (le curseur suit les yeux, une case fixée se choisit) ou « toucher » (doigt, souris : il faut
  // toucher ou cliquer, rien ne se choisit tout seul). essai : en mode regard, la souris immobile compte comme un regard.
  const reglages = { mode: 'toucher', essai: false, fixation: 900, decouverte: 2000 };
  let cible = null, progres = 0, dernierT = 0, horsDepuis = 0;
  let point = null, dernierMouvement = 0, raf = 0;
  let rearme = null;        // { x, y } : le point du dernier choix ; tant qu'on n'en est pas sorti, rien ne se choisit
  let calmeJusqua = 0;      // fin de la pause après un choix
  let eveilA = 0;           // fin du temps de découverte de la page
  let pageNo = 0;           // le numéro de la page affichée (pour la jauge de découverte)
  const memoire = new Map(); // case → { p, t }
  let anneau = null;

  function creerAnneau() {
    anneau = document.createElement('div');
    anneau.className = 'anneau';
    anneau.innerHTML = '<svg viewBox="0 0 90 90" aria-hidden="true"><circle class="fond" cx="45" cy="45" r="37"/><circle class="plein" cx="45" cy="45" r="37" pathLength="100"/></svg>';
    document.body.appendChild(anneau);
  }

  function cibles() {
    return [...racine.querySelectorAll('[data-regard]')].filter((el) => el.offsetParent !== null && !el.closest('[hidden]') && !el.classList.contains('endormi'));
  }

  function sousLePoint(x, y) {
    const els = cibles();
    if (!els.length) return null;
    // la case actuelle garde la main tant qu'on reste près d'elle (hystérésis)
    if (cible && els.includes(cible)) {
      const r = cible.getBoundingClientRect();
      if (x >= r.left - STICKY && x <= r.right + STICKY && y >= r.top - STICKY && y <= r.bottom + STICKY) return cible;
    }
    let mieux = null, dMin = Infinity;
    for (const el of els) {
      const r = el.getBoundingClientRect();
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      const d = Math.hypot(dx, dy);
      if (d === 0) return el;
      if (d < dMin) { dMin = d; mieux = el; }
    }
    return dMin <= SNAP ? mieux : null;
  }

  function montrer(el, p) {
    if (!anneau) creerAnneau();
    if (!el || p <= 0) { anneau.style.display = 'none'; return; }
    const r = el.getBoundingClientRect();
    const d = Math.max(56, Math.min(110, Math.min(r.width, r.height) * 0.42));
    anneau.style.display = 'block';
    anneau.style.width = anneau.style.height = d + 'px';
    anneau.style.left = (r.left + r.width / 2 - d / 2) + 'px';
    anneau.style.top = (r.top + r.height / 2 - d / 2) + 'px';
    anneau.querySelector('.plein').style.strokeDashoffset = String(100 - Math.min(100, p * 100));
  }

  function poser(el) {
    if (cible === el) return;
    if (cible) {
      cible.classList.remove('regardee');
      if (progres > 0) memoire.set(cible, { p: progres, t: performance.now() });
    }
    cible = el;
    progres = 0;
    if (el) {
      el.classList.add('regardee');
      const m = memoire.get(el);
      if (m) {
        const dt = (performance.now() - m.t) / 1000;
        if (dt * 1000 < MEM_WINDOW) progres = m.p * Math.max(0, 1 - MEM_DECAY * dt);
        memoire.delete(el);
      }
    }
  }

  function boucle(t) {
    raf = 0;
    if (!point || reglages.mode === 'toucher') { montrer(null, 0); return; }
    const dt = dernierT ? Math.min(100, t - dernierT) : 16;
    dernierT = t;
    const maintenant = performance.now();
    if (rearme && Math.hypot(point.x - rearme.x, point.y - rearme.y) >= REARM) rearme = null;
    const fige = !reglages.essai && maintenant - dernierMouvement > FIGE;
    const actif = !rearme && maintenant >= calmeJusqua && maintenant >= eveilA && !fige;
    const sous = actif ? sousLePoint(point.x, point.y) : null;
    if (sous) { horsDepuis = 0; poser(sous); }
    else if (cible) {
      if (!horsDepuis) horsDepuis = maintenant;
      if (maintenant - horsDepuis > GRACE || rearme) poser(null);
    }
    if (cible && sous === cible) {
      progres += dt / reglages.fixation;
      if (progres >= 1) {
        const el = cible;
        poser(null);
        montrer(null, 0);
        choisi(el, point);
        el.click();
        return;
      }
    }
    montrer(cible, progres);
    // la boucle ne tourne que tant qu'il se passe quelque chose
    if (cible || (point && maintenant - dernierMouvement < 1500)) raf = requestAnimationFrame(boucle);
  }

  function relancer() { if (!raf) { dernierT = 0; raf = requestAnimationFrame(boucle); } }

  function choisi(el, p) {
    calmeJusqua = performance.now() + COOLDOWN;
    if (p) rearme = { x: p.x, y: p.y };
    memoire.clear();
    el.dataset.parRegard = '1';
    setTimeout(() => { delete el.dataset.parRegard; }, 0);
  }

  // Le curseur : souris, stylet, commande oculaire. Le doigt choisit directement (clic).
  racine.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const p = { x: e.clientX, y: e.clientY };
    if (!point || Math.hypot(p.x - point.x, p.y - point.y) > 0.5) dernierMouvement = performance.now();
    point = p;
    relancer();
  }, { passive: true });
  racine.addEventListener('pointerleave', () => { point = null; poser(null); montrer(null, 0); });

  // Un clic (doigt, souris, ou le clic de la commande oculaire de l'iPad) : la même pause après le choix.
  racine.addEventListener('click', (e) => {
    const el = e.target.closest('[data-regard]');
    if (!el) return;
    if (!el.dataset.parRegard && performance.now() < calmeJusqua) { e.stopPropagation(); e.preventDefault(); return; }
    if (!el.dataset.parRegard) {
      calmeJusqua = performance.now() + (reglages.mode === 'toucher' ? DOUBLE : COOLDOWN);
      if (e.clientX || e.clientY) rearme = { x: e.clientX, y: e.clientY };
      poser(null); montrer(null, 0);
    }
  }, true);

  return {
    reglages,
    regler(r) { Object.assign(reglages, r); if (reglages.mode === 'toucher') { poser(null); montrer(null, 0); } },
    /** Les cases ont été remplacées sur place : on oublie l'ancienne et on continue. */
    reprendre() { if (cible && !cible.isConnected) { poser(null); montrer(null, 0); } relancer(); },
    /** Une nouvelle page : le temps de découverte commence. */
    nouvellePage(conteneur) {
      poser(null); montrer(null, 0); memoire.clear();
      const d = reglages.mode === 'toucher' ? 0 : reglages.decouverte;
      eveilA = performance.now() + d;
      const els = conteneur ? [...conteneur.querySelectorAll('[data-regard]')] : [];
      const jauge = conteneur && conteneur.querySelector('.jauge-decouverte');
      const moi = ++pageNo;  // une page remplacée avant la fin de sa découverte ne touche plus à la suivante
      if (jauge) jauge.hidden = true;
      if (d > 0 && els.length) {  // une page sans case à regarder (l'attente de l'IA) n'a pas de jauge
        els.forEach((el) => el.classList.add('endormi'));
        if (jauge) { jauge.hidden = false; jauge.style.setProperty('--duree', d + 'ms'); jauge.classList.remove('va'); void jauge.offsetWidth; jauge.classList.add('va'); }
        setTimeout(() => { els.forEach((el) => el.classList.remove('endormi')); if (jauge && moi === pageNo) jauge.hidden = true; relancer(); }, d);
      }
    },
    /** Pour les essais : simuler le curseur. */
    _point(x, y) { point = { x, y }; dernierMouvement = performance.now(); relancer(); },
  };
}

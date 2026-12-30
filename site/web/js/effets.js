// ✨ PENDANT UN APPEL : ce que l'enfant choisit se voit aussi dans l'image. « Je t'aime », des cœurs ; « Des étoiles pour toi »,
// des étoiles ; « Une chanson », des notes… Chez l'enfant et chez le proche. Quatre secondes, une seule fois, et seulement
// parce que l'enfant l'a choisi. C'est la phrase qui décide : une tablette et un téléphone de versions différentes s'entendent.
const COULEURS = ['#6C3FF2', '#E2568B', '#1FA37A', '#F2811D', '#2E8BE0', '#FFC83D'];
// [ce que dit la phrase, comment ça bouge, ce qui bouge] ; la première qui convient l'emporte.
const EFFETS = [
  [/feux? d'?.?artifice/, 'artifice', []],
  [/confetti|on fait la fete/, 'pluie', []],
  [/etoile/, 'monte', ['⭐', '🌟', '✨']],
  [/bulle/, 'monte', ['bulle']],
  [/ballon/, 'monte', ['🎈']],
  [/fleur|bouquet/, 'monte', ['🌸', '🌼', '🌷']],
  [/anniversaire|bonne fete/, 'monte', ['🎂', '🎈', '🎉']],
  [/bisou/, 'monte', ['😘', '❤️', '💗']],
  [/coeur|calin|je t'?.?aime|tu me manques/, 'monte', ['❤️', '💗']],
  [/chanson|chante|musique|on danse/, 'monte', ['♫', '♪']],
  [/drole|rigolo/, 'monte', ['😂', '🤣']],
  [/grimace/, 'monte', ['😜', '🤪']],
  [/animal/, 'monte', ['🐶', '🐱', '🐮']],
  [/bravo|fiere?\b/, 'monte', ['👏', '⭐']],
  [/coucou|au revoir/, 'monte', ['👋']],
];
const simple = (t) => (t || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Ce que la phrase déclenche : { genre, signes }, ou rien. « Pas de bisou » ne fait rien. */
export function effetDe(texte) {
  const t = simple(texte);
  if (/\b(pas|plus|non|sans)\b/.test(t)) return null;
  const e = EFFETS.find(([r]) => r.test(t));
  return e ? { genre: e[1], signes: e[2] } : null;
}
const n2 = (i, k, m) => (i * k) % m;                                       // toujours pareil : rien au hasard, rien qui surprenne par sa force

/** Le montre dans la boîte (en position relative), devant l'image. */
export function effet(texte, boite) {
  const quoi = effetDe(texte); if (!quoi || !boite || !boite.animate) return false;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, h = boite.clientHeight || 400, l = boite.clientWidth || 400, couche = document.createElement('div');
  boite.querySelectorAll(':scope > .effet').forEach((x) => x.remove());                     // une surprise à la fois : la nouvelle remplace l'ancienne
  couche.className = 'effet'; couche.setAttribute('aria-hidden', 'true'); couche.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3'; boite.append(couche);
  const poser = (css, texte2 = '') => { const e = document.createElement('span'); e.textContent = texte2; e.style.cssText = 'position:absolute;opacity:0;' + css; couche.append(e); return e; };

  if (quoi.genre === 'artifice') {
    // cinq bouquets, l'un après l'autre ; pas d'éclair, rien ne clignote
    for (let b = 0; b < (calme ? 2 : 5); b++) {
      const x = [50, 24, 76, 36, 64][b], y = [36, 46, 42, 26, 28][b], r = Math.min(h, l) * [.36, .27, .29, .25, .27][b], branches = calme ? 8 : 14;
      for (let i = 0; i < branches * 3; i++) {
        const rang = i % 3, a = (Math.floor(i / 3) + rang * .5) * 2 * Math.PI / branches, loin = r * [1, .68, .36][rang], d = Math.round(r * [.17, .14, .11][rang]), dx = Math.cos(a) * loin, dy = Math.sin(a) * loin;
        poser(`left:${x}%;top:${y}%;width:${d}px;height:${d}px;margin:${-d / 2}px;border-radius:50%;background:${COULEURS[(b * 2 + rang) % COULEURS.length]};border:2px solid #fff;box-sizing:border-box`)
          .animate([{ transform: 'translate(0,0) scale(.3)', opacity: 0 }, { transform: `translate(${dx * .7}px,${dy * .7}px) scale(1)`, opacity: 1, offset: .3 }, { transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 1, offset: .72 }, { transform: `translate(${dx}px,${dy + r * .35}px) scale(.4)`, opacity: 0 }], { duration: 2200, delay: b * 480, easing: 'ease-out', fill: 'both' });
      }
    }
  } else if (quoi.genre === 'pluie') {
    for (let i = 0; i < (calme ? 10 : 46); i++) {
      const w = Math.round(h * .026), x = (n2(i, 7, 6) - 3) * 12;
      poser(`left:${2 + n2(i, 41, 96)}%;top:-6%;width:${w}px;height:${Math.round(w * 1.7)}px;border-radius:3px;background:${COULEURS[i % COULEURS.length]}`)
        .animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 0 }, { transform: `translate(${x}px,${h * .2}px) rotate(120deg)`, opacity: 1, offset: .15 }, { transform: `translate(${-x}px,${h * .8}px) rotate(420deg)`, opacity: 1, offset: .8 }, { transform: `translate(${x}px,${h * 1.12}px) rotate(560deg)`, opacity: 0 }], { duration: 2600, delay: n2(i, 13, 24) * 60, easing: 'linear', fill: 'both' });
    }
  } else {
    const s = quoi.signes, n = calme ? 4 : 16;
    for (let i = 0; i < n; i++) {
      const signe = s[i % s.length], t = Math.round(h * (.11 + .05 * n2(i, 7, 3))), x = (i % 2 ? 1 : -1) * (14 + n2(i, 5, 22)), ou = `left:${6 + n2(i, 37, 86)}%;bottom:-14%;`;
      const e = signe === 'bulle'
        ? poser(`${ou}width:${t}px;height:${t}px;border-radius:50%;box-sizing:border-box;border:${Math.max(2, Math.round(t * .035))}px solid rgba(255,255,255,.95);background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95) 0 9%,rgba(255,255,255,.25) 16%,${COULEURS[i % 5]}33 62%,${COULEURS[(i + 1) % 5]}77 100%)`)
        : poser(`${ou}font:700 ${t}px/1 Fredoka,"Segoe UI Emoji","Segoe UI",sans-serif;color:${COULEURS[i % 4]};text-shadow:0 2px 0 #fff,0 0 10px rgba(255,255,255,.9);${signe === '🎈' ? `filter:hue-rotate(${n2(i, 67, 360)}deg);` : ''}`, signe);
      e.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 0 }, { transform: `translate(${x}px,${-h * .35}px) rotate(${x / 2}deg)`, opacity: 1, offset: .25 }, { transform: `translate(${-x}px,${-h * .8}px) rotate(${-x / 2}deg)`, opacity: 1, offset: .7 }, { transform: `translate(${x}px,${-h * 1.15}px) rotate(0deg)`, opacity: 0 }], { duration: 2600, delay: i * 100, easing: 'ease-out', fill: 'both' });
    }
  }
  setTimeout(() => couche.remove(), 4700);
  return true;
}

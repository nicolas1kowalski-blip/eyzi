// 🎵 PENDANT UN APPEL : l'enfant choisit « Une chanson », des notes montent dans l'image ; « Un bisou », « Je t'aime »,
// des cœurs. Chez l'enfant et chez le proche. Quatre secondes, une seule fois, et seulement parce que l'enfant l'a choisi.
const COULEURS = ['#6C3FF2', '#E2568B', '#1FA37A', '#F2811D'];
/** Ce que la phrase fait monter : ['♪', '♫'], ['❤️', …], ou rien. « Pas de bisou » ne fait rien. */
export function signesDe(texte) {
  const t = (texte || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/\b(pas|plus|non|sans)\b/.test(t)) return null;
  if (/chanson|chante|musique/.test(t)) return ['♫', '♪'];
  if (/bisou|calin|je t'?.?aime|bonne fete|anniversaire/.test(t)) return ['❤️', '💗'];
  return null;
}
/** Les fait monter dans la boîte (en position relative), devant l'image. */
export function effet(texte, boite) {
  const s = signesDe(texte); if (!s || !boite || !boite.animate) return false;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, couche = document.createElement('div');
  couche.className = 'effet'; couche.setAttribute('aria-hidden', 'true'); couche.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3'; boite.append(couche);
  const h = boite.clientHeight || 400, n = calme ? 4 : 14;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('span'); e.textContent = s[i % s.length];
    e.style.cssText = `position:absolute;left:${8 + ((i * 37) % 84)}%;bottom:-14%;font:700 ${Math.round(h * (0.11 + 0.05 * ((i * 7) % 3)))}px/1 Fredoka,"Segoe UI",sans-serif;color:${COULEURS[i % COULEURS.length]};text-shadow:0 2px 0 #fff,0 0 10px rgba(255,255,255,.9);opacity:0`;
    couche.append(e); const x = (i % 2 ? 1 : -1) * (14 + (i * 5) % 22);
    e.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 0 }, { transform: `translate(${x}px,${-h * 0.35}px) rotate(${x / 2}deg)`, opacity: 1, offset: 0.25 }, { transform: `translate(${-x}px,${-h * 0.8}px) rotate(${-x / 2}deg)`, opacity: 1, offset: 0.7 }, { transform: `translate(${x}px,${-h * 1.15}px) rotate(0deg)`, opacity: 0 }], { duration: 2600, delay: i * 110, easing: 'ease-out', fill: 'both' });
  }
  setTimeout(() => couche.remove(), 4600);
  return true;
}

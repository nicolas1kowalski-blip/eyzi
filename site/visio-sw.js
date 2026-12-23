// 🔔 Le petit programme qui reste sur le téléphone du proche et le fait sonner quand l'enfant appelle, même page fermée.
// Il ne fait rien d'autre : pas de cache de pages, pas de suivi. Le prénom et le lien sont gardés sur ce téléphone seulement.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const infos = async (boite) => { try { const r = await (await caches.open('eyzi-visio')).match('/visio-lien/' + boite); return r ? await r.json() : {}; } catch { return {}; } };

self.addEventListener('push', (e) => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json(); } catch { /* vide */ }
  const { nom = 'Eyzi', lien = '' } = await infos(d.b || '');
  const base = { tag: 'eyzi-' + (d.b || ''), icon: '/web/img/icone-192.png', badge: '/web/img/favicon-32.png', lang: 'fr', data: { lien, t: d.t } };
  if (d.t === 'manque') {
    const h = new Date(d.h || Date.now()).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return self.registration.showNotification(`Appel manqué de ${nom}`, { ...base, body: `À ${h}. Touchez pour rappeler.`, renotify: false, silent: true });
  }
  if (d.t === 'essai') return self.registration.showNotification('🔔 Ça marche !', { ...base, body: `Ce téléphone sonnera quand ${nom} vous appelle.`, renotify: true, vibrate: [400, 200, 400] });
  return self.registration.showNotification(`📹 ${nom} vous appelle !`, { ...base, body: 'Touchez pour répondre.', renotify: true, requireInteraction: true, vibrate: [600, 300, 600, 300, 600, 300, 600] });
})()));

self.addEventListener('notificationclick', (e) => {
  const { lien = '', t } = e.notification.data || {};
  e.notification.close();
  e.waitUntil((async () => {
    const ouvertes = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((c) => new URL(c.url).pathname.startsWith('/visio'));
    const bonne = ouvertes.find((c) => lien && c.url.endsWith(lien)) || (lien ? null : ouvertes[0]);
    if (bonne) { bonne.postMessage({ t: 'notif', repondre: t === 'appel' }); return bonne.focus(); }
    return self.clients.openWindow('/visio.html' + (t === 'appel' ? '?r=1' : '') + lien);
  })());
});

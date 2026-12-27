// Guarda la página en el celular para que abra sin internet. Los datos de las jornadas no pasan por aquí.
const CAJA = 'app-viaje-2';
const BASE = ['./', 'app.webmanifest', 'icono-v2-180.png', 'icono-v2-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), propia = u.origin === location.origin, letra = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (e.request.method !== 'GET' || !(propia || letra)) return;
  const red = fetch(e.request).then(r => { if (r.ok) { const copia = r.clone(); caches.open(CAJA).then(c => c.put(e.request, copia)); } return r; });
  // La página: primero internet (para traer mejoras) con 3 segundos de espera; lo demás: primero lo guardado
  const guardado = () => caches.match(e.request, { ignoreSearch: propia });
  if (e.request.mode === 'navigate') {
    const espera = new Promise(ok => setTimeout(ok, 3000)).then(guardado);
    e.respondWith(Promise.race([red.catch(guardado), espera.then(r => r || red)]).then(r => r || Response.error()));
  } else { red.catch(() => {}); e.respondWith(guardado().then(r => r || red)); }
});
// Avisos de cambios. En iOS 18.4 o posterior el sistema los muestra solo; aquí se cubren las versiones anteriores y Android
self.addEventListener('push', e => {
  if (e.notification) return;
  let n = {}; try { n = e.data.json().notification || {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(n.title || 'App Viaje', { body: n.body || 'Hay cambios en un partido.', icon: 'icono-v2-192.png', lang: 'es-MX', data: n.navigate || './' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const u = new URL(e.notification.data || './', self.registration.scope), j = Number((u.hash.match(/j=(\d+)/) || [])[1] || 0);
  if (u.origin !== location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(cs => cs.length ? cs[0].focus().then(c => c.postMessage({ j })) : self.clients.openWindow(u.href)));
});

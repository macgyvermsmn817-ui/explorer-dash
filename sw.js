// Offline-Cache: App funktioniert auch ohne Netz (z. B. Tiefgarage)
const CACHE = 'explorer-dash-v56';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('explorer-dash-')).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Nur eigene GET-Anfragen cachen – Kartenabrufe (POST an Overpass) gehen direkt ins Netz
self.addEventListener('fetch', e => { if (e.request.method!=='GET' || new URL(e.request.url).origin!==location.origin) return; e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request))); });

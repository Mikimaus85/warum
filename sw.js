/* Offline-Speicher. Bei jeder neuen Version die Nummer erhöhen. */
const VERSION = 'warum-1.1.0';
const CORE = ['./', 'index.html', 'style.css', 'schrift.woff2', 'themen-basis.js', 'themen-mathe.js', 'themen-physik.js', 'themen-chemie.js', 'themen-9-10.js', 'themen-oberstufe.js', 'themen-studium.js', 'grafiken.js', 'grafiken-9-10.js', 'grafiken-ober.js', 'elemente.js', 'speicher.js', 'abgleich.js', 'ki.js', 'pdf.js', 'pdf-schrift.js', 'jspdf.umd.min.js', 'tests.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'favicon-32.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
/* Nur eigene alte Speicher löschen: Auf derselben Adresse liegen auch andere Apps. */
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('warum-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => (await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});

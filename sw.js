// Tiene il programma sul dispositivo: si apre anche senza internet. I dati stanno in IndexedDB (copia.js).
const CACHE = 'programma-13';
const FILE = ['./', './index.html', './stile.css', './app.js', './dati.js', './drive.js', './copia.js', './testi.js', './esempio.js', './manifest.webmanifest', './icona-192.png', './icona-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('programma-') && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
// Risponde subito dalla copia e intanto la rinnova: una versione nuova si vede alla seconda apertura.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Google non passa mai da qui
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const vecchia = await c.match(e.request, { ignoreSearch: true });
    const nuova = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) c.put(url.origin + url.pathname, r.clone()); return r; });
    if (!vecchia) return nuova;
    e.waitUntil(nuova.catch(() => {}));
    return vecchia;
  }));
});

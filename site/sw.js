// Einkauf: startet ohne Netz. Zuerst frisch aus dem Netz, sonst (oder nach 3 Sekunden) der gespeicherte Stand.
// Unter derselben Adresse liegen weitere Apps: nur eigene Zwischenspeicher anfassen.
const VORSATZ = 'einkauf-';
const CACHE = `${VORSATZ}1`;
const DATEIEN = ['./', 'index.html', 'app.css', 'app.js', 'logic.js', 'katalog.js', 'laeden.js', 'speicher.js', 'beispiel.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'favicon.png'];
const WARTEN_MS = 3000;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(VORSATZ) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(hole(e.request));
});

async function hole(req) {
  const cache = await caches.open(CACHE);
  const alt = () => cache.match(req, { ignoreSearch: true });
  const netz = fetch(req, { cache: 'no-cache' }).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; });
  const langsam = new Promise((ok) => setTimeout(ok, WARTEN_MS)).then(async () => (await alt()) || netz);
  try { return await Promise.race([netz, langsam]); } catch { return (await alt()) || Response.error(); }
}

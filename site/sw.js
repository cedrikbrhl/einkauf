// Kauyo: startet sofort und ohne Netz. Alle Dateien kommen aus einem gemeinsamen Zwischenspeicher;
// eine neue Fassung wird erst ganz geladen und löst die alte dann als Ganzes ab.
// Unter derselben Adresse liegen weitere Apps: nur eigene Zwischenspeicher anfassen.
const VORSATZ = 'einkauf-';
const CACHE = `${VORSATZ}__FASSUNG__`; // setzt die Veröffentlichung ein
const DATEIEN = ['./', 'index.html', 'check.html', 'app.css', 'app.js', 'logic.js', 'katalog.js', 'bilder.js', 'laeden.js', 'haushalt.js', 'speicher.js', 'beispiel.js', 'abgleich.js', 'gleiten.js', 'antrieb.js', 'fassung.js', 'ziehen.js', 'wischen.js', 'protokoll.js', 'woerter.js', 'neues.js', 'rollen.js', 'verbindung.js', 'leitung.js', 'zugang.js', 'logo.js', 'passwort.html', 'passwort.js', 'firebase/firebase-app.js', 'firebase/firebase-auth.js', 'firebase/firebase-firestore.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'favicon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(VORSATZ) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((alt) => alt || fetch(e.request)));
});

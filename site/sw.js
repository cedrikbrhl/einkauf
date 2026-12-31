// Kauyo: startet sofort und ohne Netz. Alle Dateien kommen aus einem gemeinsamen Zwischenspeicher;
// eine neue Fassung wird erst ganz geladen und löst die alte dann als Ganzes ab.
// Unter derselben Adresse liegen weitere Apps: nur eigene Zwischenspeicher anfassen.
const VORSATZ = 'einkauf-';
const BILDER = `${VORSATZ}bilder`; // bleibt über Fassungen hinweg, damit nur geänderte Bilder neu geladen werden
const CACHE = `${VORSATZ}__FASSUNG__`; // setzt die Veröffentlichung ein
const DATEIEN = ['./', 'index.html', 'check.html', 'app.css', 'app.js', 'logic.js', 'katalog.js', 'finden.js', 'zweck.js', 'mehrwoerter.js', 'auffrischen.js', 'bilder.js', 'bilderliste.js', 'laeden.js', 'haushalt.js', 'speicher.js', 'beispiel.js', 'abgleich.js', 'gleiten.js', 'antrieb.js', 'fassung.js', 'ziehen.js', 'wischen.js', 'protokoll.js', 'nutzung.js', 'nutzungsbild.js', 'woerter.js', 'neues.js', 'rueckmeldung.js', 'rollen.js', 'verbindung.js', 'leitung.js', 'zugang.js', 'briefkasten.js', 'logo.js', 'auge.js', 'alle.js', 'passwort.html', 'datenschutz.html', 'impressum.html', 'passwort.js', 'firebase/firebase-app.js', 'firebase/firebase-auth.js', 'firebase/firebase-firestore.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'favicon.png', 'favicon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(VORSATZ) && k !== CACHE && k !== BILDER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
const istBild = (url) => url.origin === self.location.origin && /\/bilder\/[\w-]+\.webp$/.test(url.pathname);
/** Aus dem Speicher, sonst aus dem Netz und dann behalten. Die Kennung hinter dem Fragezeichen gehört zur Adresse. */
const bildVon = async (anfrage) => {
  const c = await caches.open(BILDER), da = await c.match(anfrage); if (da) return da;
  const r = await fetch(anfrage); if (r.ok) await c.put(anfrage, r.clone()).catch(() => {}); return r;
};
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('.shortcut')) return;
  e.respondWith(istBild(url) ? bildVon(e.request) : caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((alt) => alt || fetch(e.request)));
});
// Die App schickt die Adressen aller Bilder: fehlende in Ruhe laden, überholte löschen. Danach gehen alle Bilder auch ohne Netz.
self.addEventListener('message', (e) => {
  if (!Array.isArray(e.data?.bilder)) return;
  const soll = new Set(e.data.bilder.map((b) => new URL(b, self.registration.scope).href).filter((b) => istBild(new URL(b))));
  e.waitUntil((async () => {
    const c = await caches.open(BILDER), da = new Set((await c.keys()).map((r) => r.url)), offen = [...soll].filter((b) => !da.has(b));
    const lade = async () => { for (let b; (b = offen.shift());) { try { await bildVon(b); } catch { return; } } }; // ohne Netz: beim nächsten Start weiter
    await Promise.all([lade(), lade(), lade(), lade()]);
    if (soll.size) await Promise.all([...da].filter((b) => !soll.has(b)).map((b) => c.delete(b)));
  })());
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const quelle = readFileSync(new URL('../site/sw.js', import.meta.url), 'utf8');

/** Startet den Service Worker mit nachgebautem Browser-Speicher. */
function starte({ vorrat = {}, netz }) {
  const speicher = new Map(Object.entries(vorrat).map(([k, v]) => [k, new Map(Object.entries(v))]));
  const horcher = {};
  const url = (r) => new URL(typeof r === 'string' ? r : r.url, 'https://x.test/einkauf/'), pfad = (r) => (/\.webp$/.test(url(r).pathname) ? url(r).href : url(r).pathname);
  const open = async (n) => {
    if (!speicher.has(n)) speicher.set(n, new Map());
    const m = speicher.get(n);
    return { match: async (r) => m.get(pfad(r)), addAll: async (rs) => { for (const r of rs) m.set(pfad(r), await netz(r)); }, put: async (r, a) => { m.set(pfad(r), a); }, keys: async () => [...m.keys()].map((u) => ({ url: u })), delete: async (r) => m.delete(pfad(r)) };
  };
  const self = { registration: { scope: 'https://x.test/einkauf/' }, location: { origin: 'https://x.test' }, addEventListener: (a, f) => { horcher[a] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  class Request { constructor(u) { this.url = new URL(u, 'https://x.test/einkauf/').href; this.method = 'GET'; } }
  vm.runInNewContext(quelle, { self, caches: { open, keys: async () => [...speicher.keys()], delete: async (k) => speicher.delete(k) }, fetch: netz, URL, Request, Promise, setTimeout });
  const ruf = (art, eig = {}) => { let p; horcher[art]({ ...eig, waitUntil: (x) => { p = x; }, respondWith: (x) => { p = x; } }); return p; };
  return { speicher, ruf, hole: (u) => ruf('fetch', { request: new Request(u) }) };
}

test('alle Dateien der App sind für den Start ohne Netz vorgemerkt', () => {
  for (const f of readdirSync(new URL('../site/', import.meta.url), { recursive: true })) {
    if (/\.(js|css|png|webmanifest)$/.test(f) && f !== 'sw.js') assert.ok(quelle.includes(`'${f}'`), f);
  }
});

test('gespeicherte Dateien kommen sofort, auch wenn das Netz hängt', async () => {
  let haengt = false;
  const sw = starte({ netz: (r) => (haengt ? new Promise(() => {}) : Promise.resolve(`neu ${r.url}`)) });
  await sw.ruf('install');
  haengt = true;
  const start = Date.now();
  assert.match(await sw.hole('app.js'), /neu .*app\.js$/);
  assert.ok(Date.now() - start < 500, 'zu langsam');
});

test('beim Aktualisieren verschwinden nur eigene alte Zwischenspeicher', async () => {
  const sw = starte({ vorrat: { 'turm-training-v2': {}, 'einkauf-alt': {} }, netz: async () => 'ok' });
  await sw.ruf('install'); await sw.ruf('activate');
  assert.ok(sw.speicher.has('turm-training-v2'));
  assert.ok(!sw.speicher.has('einkauf-alt'));
});

const antwort = (r) => ({ ok: true, url: typeof r === 'string' ? r : r.url, clone() { return this; } });
test('Bilder: einmal geladen, dann ohne Netz da, auch nach einer neuen Fassung', async () => {
  let netzAn = true, geladen = 0;
  const sw = starte({ vorrat: { 'einkauf-bilder': {} }, netz: async (r) => { if (!netzAn) throw new Error('kein Netz'); geladen++; return antwort(r); } });
  await sw.hole('bilder/hack.webp?aaaaaaaa'); await sw.hole('bilder/hack.webp?aaaaaaaa');
  assert.equal(geladen, 1);
  await sw.ruf('activate'); netzAn = false;
  assert.match((await sw.hole('bilder/hack.webp?aaaaaaaa')).url, /hack/);
  await assert.rejects(sw.hole('bilder/hack.webp?bbbbbbbb'), /kein Netz/); // anders gezeichnet: nie das alte Bild zeigen
});

test('Bilder: Vorladen holt nur Fehlendes, räumt Überholtes weg und übersteht ein Funkloch', async () => {
  let rest = 1; const geholt = [];
  const sw = starte({ netz: async (r) => { if (rest-- <= 0) throw new Error('kein Netz'); geholt.push(typeof r === 'string' ? r : r.url); return antwort(r); } });
  await sw.hole('bilder/alt.webp?11111111');
  rest = 2; const bilder = ['a', 'b', 'c', 'd'].map((n) => `bilder/${n}.webp?22222222`);
  await sw.ruf('message', { data: { bilder } });
  rest = 99; await sw.ruf('message', { data: { bilder: [...bilder, 'https://fremd.test/bilder/x.webp'] } });
  assert.deepEqual([...sw.speicher.get('einkauf-bilder').keys()].sort(), bilder.map((b) => `https://x.test/einkauf/${b}`));
  assert.equal(geholt.length, 5);
  await sw.ruf('message', { data: 'anderes' });
});
test('den Kurzbefehl lädt das iPhone selbst, der Speicher mischt sich nicht ein', () => {
  const { hole } = starte({ netz: async () => 'netz' }); assert.equal(hole('Auf%20die%20Einkaufsliste.shortcut'), undefined);
});

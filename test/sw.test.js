import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const quelle = readFileSync(new URL('../site/sw.js', import.meta.url), 'utf8');

/** Startet den Service Worker mit nachgebautem Browser-Speicher. */
function starte({ vorrat = {}, netz }) {
  const speicher = new Map(Object.entries(vorrat).map(([k, v]) => [k, new Map(Object.entries(v))]));
  const horcher = {};
  const pfad = (r) => new URL(typeof r === 'string' ? r : r.url, 'https://x.test/einkauf/').pathname;
  const open = async (n) => {
    if (!speicher.has(n)) speicher.set(n, new Map());
    const m = speicher.get(n);
    return { match: async (r) => m.get(pfad(r)), addAll: async (rs) => { for (const r of rs) m.set(pfad(r), await netz(r)); } };
  };
  const self = { location: { origin: 'https://x.test' }, addEventListener: (a, f) => { horcher[a] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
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

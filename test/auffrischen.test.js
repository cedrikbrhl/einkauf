import test from 'node:test';
import assert from 'node:assert/strict';
import { frischeAuf, nachgabe, SCHWELLE } from '../site/auffrischen.js';

const schnell = { frist: 60, nachlauf: 20, takt: 5 };
const sync = (mehr = {}, lage = {}) => { const s = { gestoert: false, fehler: null, verbunden: true, ...lage }; return { status: () => s, gesichert: () => true, verbinde() { s.fehler = null; }, wecke: async () => {}, probe: async () => {}, ...mehr }; };

test('Aktualisieren: Antwortet der Server, ist alles aktuell', async () => {
  let geweckt = 0;
  assert.equal(await frischeAuf({ sync: sync({ wecke: async () => { geweckt++; } }), suche: async () => 'aktuell', ...schnell }), 'aktuell');
  assert.equal(geweckt, 1);
});
test('Aktualisieren: Eine neue Version wird gleich geladen, eine langsame hält nicht auf', async () => {
  assert.equal(await frischeAuf({ sync: sync(), suche: async () => 'neu', ...schnell }), 'neuladen');
  assert.equal(await frischeAuf({ sync: sync(), suche: () => new Promise(() => {}), ...schnell }), 'aktuell');
});
test('Aktualisieren: Hängt die Leitung trotz Netz, lädt die App neu, aber nie, wenn dabei etwas verloren ginge', async () => {
  for (const kaputt of [{ probe: () => new Promise(() => {}) }, { probe: async () => { throw new Error('weg'); } }, { wecke: () => new Promise(() => {}) }]) {
    assert.equal(await frischeAuf({ sync: sync(kaputt), ...schnell }), 'neuladen');
    assert.equal(await frischeAuf({ sync: sync({ ...kaputt, gesichert: () => false }), ...schnell }), 'offline');
    assert.equal(await frischeAuf({ sync: sync(kaputt), online: () => false, ...schnell }), 'offline');
  }
  assert.equal(await frischeAuf({ sync: sync({}, { gestoert: true }), ...schnell }), 'neuladen');
});
test('Aktualisieren: Kommt die Verbindung erst nach ein paar Versuchen, zählt das', async () => {
  let n = 0;
  assert.equal(await frischeAuf({ sync: sync({ probe: async () => { if (++n < 3) throw new Error('noch nicht'); } }), ...schnell }), 'aktuell');
});
test('Herunterziehen gibt erst leicht nach und dann immer weniger', () => {
  assert.equal(nachgabe(-20), 0); assert.equal(nachgabe(SCHWELLE * 2), SCHWELLE);
  assert.ok(nachgabe(400) > SCHWELLE && nachgabe(5000) < SCHWELLE + 60);
});

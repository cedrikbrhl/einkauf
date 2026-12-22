import test from 'node:test';
import assert from 'node:assert/strict';
import { lokalerSpeicher } from '../site/speicher.js';
import { beispiel } from '../site/beispiel.js';
import { kacheln } from '../site/logic.js';

const ablage = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const start = () => ({ artikel: { a: { name: 'A' } }, liste: {}, kaeufe: {} });
const op = [{ typ: 'set', sammlung: 'liste', id: 'e1', daten: { artikel: 'a' } }];

test('geschrieben, neu geöffnet, gleicher Stand', () => {
  const ab = ablage();
  const s = lokalerSpeicher({ ablage: ab, start });
  let gerufen = 0;
  s.beiAenderung(() => gerufen++);
  s.schreibe(op);
  assert.equal(gerufen, 1);
  assert.deepEqual(lokalerSpeicher({ ablage: ab, start }).stand().liste, { e1: { artikel: 'a' } });
});

test('kaputter Speicher: Start-Stand statt Absturz', () => {
  for (const wert of ['{kaputt', 'null', '[]', '{"artikel":1}']) {
    assert.deepEqual(lokalerSpeicher({ ablage: ablage({ 'einkauf-stand': wert }), start }).stand(), { listen: {}, ...start() }, wert);
  }
});

test('gesperrter oder voller Speicher: läuft im Arbeitsspeicher weiter', () => {
  const wirft = () => { throw new Error('QuotaExceededError'); };
  const s = lokalerSpeicher({ ablage: { getItem: wirft, setItem: wirft, removeItem: wirft }, start });
  s.schreibe(op);
  assert.deepEqual(s.stand().liste, { e1: { artikel: 'a' } });
});

test('leeren setzt auf den Start-Stand', () => {
  const s = lokalerSpeicher({ ablage: ablage(), start });
  s.schreibe(op); s.leeren();
  assert.deepEqual(s.stand(), start());
});

test('Beispieldaten sind stimmig', () => {
  const jetzt = Date.UTC(2026, 11, 22), b = beispiel(jetzt);
  assert.ok(kacheln(b, jetzt).length >= 8);
  for (const e of [...Object.values(b.liste), ...Object.values(b.kaeufe)]) assert.ok(b.artikel[e.artikel], e.artikel);
  for (const k of Object.values(b.kaeufe)) assert.ok(k.am < jetzt);
});

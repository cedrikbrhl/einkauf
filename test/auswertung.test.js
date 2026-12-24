import test from 'node:test';
import assert from 'node:assert/strict';
import { bericht, echteKaeufe, einkaeufe } from '../tools/auswertung.mjs';

const T = Date.parse('2026-12-23T16:00:00+01:00'), M = 60e3;
const kauf = (artikel, min, mehr = {}) => ({ artikel, laden: 'lidl', liste: 'zuhause', von: 'laura', sicher: false, am: T + min * M, ...mehr });
const daten = (mehr = {}) => ({ am: T + 864e5, artikel: {}, listen: {}, liste: { x: { artikel: 'ordner', seit: T - 2 * 864e5 } },
  kaeufe: Object.fromEntries([kauf('milch', -4000), kauf('brot', 0), kauf('milch', 1), kauf('milch', 3), kauf('eier', 5), kauf('butter', 9, { sicher: true }), kauf('pfand wegbringen', 10), kauf('milch', 1400, { von: 'cedrik' })].map((k, i) => [i, k])), ...mehr });

test('Auswertung: ohne Übernahme, Erinnerungen und Ausprobiertes', () => {
  const r = echteKaeufe(daten()); assert.deepEqual(r.echt.map((k) => k.artikel), ['brot', 'milch', 'eier', 'butter', 'milch']); assert.equal(r.doppelt, 1); assert.equal(r.erinnerungen, 1);
  assert.deepEqual(einkaeufe(r.echt).map((e) => e.length), [4]);
});
test('Auswertung: Bericht mit und ohne Protokoll', () => {
  const ohne = bericht(daten({ fehlt: ['protokoll: permission-denied'] })); assert.match(ohne, /Milch \(2 Tage\)/); assert.match(ohne, /1 von 5/); assert.match(ohne, /Noch keine Aufzeichnung/); assert.match(ohne, /Ordner, seit 21\.12\./);
  const mit = bericht(daten({ protokoll: { a: { tag: '2026-12-24', geraet: 'g', wer: 'laura', zahlen: { geoeffnet: 2, 'haken-alle': 5, 'ohne-netz': 1 }, ereignisse: [{ was: 'laden', artikel: 'Brot', von: 'lidl', nach: 'rewe' }, { was: 'ohne-netz', sekunden: 12, laut: 'online' }] } } }));
  assert.match(mit, /Abhaken in „Alle“ \| 5/); assert.match(mit, /Brot \(Lidl → REWE\) 1/); assert.match(mit, /Nie benutzt:\*\* .*Tipps/); assert.match(mit, /im Schnitt 12 s, davon 1-mal/);
});

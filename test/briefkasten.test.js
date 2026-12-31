import test from 'node:test';
import assert from 'node:assert/strict';
import { neuerZugang, opsAus, starteBriefkasten } from '../site/briefkasten.js';
import { anwenden, eintragen, kacheln, neueListe, ZUHAUSE } from '../site/logic.js';

const JETZT = Date.parse('2026-12-31T12:00:00+01:00'), Z = '2026-12-31T10:00:00+01:00', leer = () => ({ artikel: {}, liste: {}, kaeufe: {}, listen: {}, eigen: { artikel: {}, liste: {}, kaeufe: {}, listen: {} } });
let nr = 0; const neueId = () => `id${String(++nr).padStart(3, '0')}`, aus = (stand, text, zeit = Z) => opsAus({ text, zeit }, { stand, von: 'laura', jetzt: JETZT, neueId });
const liste = (s) => Object.values(s.liste).map((e) => [e.artikel, e.notiz, e.von, e.liste]);

test('Der Zugang ist lang und jedes Mal anders', () => { const a = neuerZugang(), b = neuerZugang(); assert.match(a, /^[a-z2-9]{40}$/); assert.notEqual(a, b); });
test('Ein Satz wird zu mehreren Artikeln mit Menge, auf „Zuhause“, im Namen dessen, der ihn geschickt hat', () => {
  assert.deepEqual(liste(anwenden(leer(), aus(leer(), 'Milch, 2 Gurken und Brot'))), [['milch', '', 'laura', ZUHAUSE], ['gurken', '2', 'laura', ZUHAUSE], ['brot', '', 'laura', ZUHAUSE]].map((x, i) => (i === 1 ? [liste(anwenden(leer(), aus(leer(), 'Gurken')))[0][0], ...x.slice(1)] : x)));
});
test('Eingetragen gilt ab dem Aufschreiben. Unsinnige Zeiten zählen nicht', () => {
  const seit = (zeit) => Object.values(anwenden(leer(), aus(leer(), 'Milch', zeit)).liste)[0].seit;
  assert.equal(seit(Z), Date.parse(Z)); for (const z of ['gestern', '', null, '2031-01-01T00:00:00Z', '1990-01-01T00:00:00Z']) assert.equal(seit(z), JETZT, String(z));
});
test('Was schon draufsteht, kommt nicht doppelt, die Menge zieht nach', () => {
  const s = anwenden(leer(), aus(leer(), 'Milch')), t = anwenden(s, aus(s, '3 Milch')); assert.deepEqual(aus(s, 'Milch'), []); assert.deepEqual(liste(t).map((x) => x.slice(0, 2)), [['milch', '3']]);
  assert.equal(Object.keys(anwenden(leer(), aus(leer(), 'Milch, Milch')).liste).length, 1);
});
test('Steht es nur auf einer anderen Liste, kommt es trotzdem auf „Zuhause“', () => {
  const l = neueListe(leer(), 'Urlaub', { jetzt: JETZT, neueId }), s0 = anwenden(leer(), l.ops), s = anwenden(s0, eintragen(s0, 'Milch', { jetzt: JETZT, ich: 'cedrik', neueId, liste: l.id }).ops);
  assert.deepEqual(liste(anwenden(s, aus(s, 'Milch'))).map((x) => x[3]).sort(), [l.id, ZUHAUSE].sort());
});
test('Private Listen bleiben unberührt und ungelesen', () => {
  const l = neueListe(leer(), 'Geschenke', { jetzt: JETZT, neueId, privat: true }), s0 = anwenden(leer(), l.ops); s0.eigen.artikel.geheim = { name: 'Geheim' };
  const ops = aus(s0, 'Milch, Geheim'); assert.ok(ops.length && ops.every((o) => !o.eigen)); assert.deepEqual(anwenden(s0, ops).eigen, s0.eigen);
});
test('Leeres, Zeichen und Kaputtes ergeben nichts, zu viel wird gekappt', () => {
  for (const t of ['', '  ', ',,;', '12', '🎉', undefined, 5]) assert.deepEqual(aus(leer(), t), [], String(t));
  assert.ok(Object.keys(anwenden(leer(), aus(leer(), Array.from({ length: 200 }, (_, i) => `ding${String.fromCharCode(97 + i % 26, 97 + Math.floor(i / 26))}`).join(','))).liste).length <= 40);
});
test('Die Kachel sieht aus wie von Hand eingetragen', () => { const s = anwenden(leer(), aus(leer(), 'Milch')), h = anwenden(leer(), eintragen(leer(), 'Milch', { jetzt: Date.parse(Z), ich: 'laura', neueId, liste: ZUHAUSE, ansicht: 'alle' }).ops); const k = (x) => kacheln(x, JETZT).map(({ laden, name, notiz }) => ({ laden, name, notiz })); assert.deepEqual(k(s), k(h)); });

/** Ein Haushalt mit Datenbank im Kleinen. */
function haus(briefe, { kaputt = () => false, traege = 0, kaesten = [{ zugang: 'zc', uid: 'uc', von: 'cedrik' }, { zugang: 'zl', uid: 'ul', von: 'laura' }] } = {}) {
  const h = { da: new Map(briefe.map((b) => [b.id, { zugang: 'zc', zeit: Z, ...b }])), stand: leer(), zu: 0, melde: null, fehler: null, versuche: 0 };
  h.fach = {
    lausche(m, f) { h.melde = m; h.fehler = f; m({ kaesten, briefe: [...h.da.values()].map(({ zugang, id, zeit }) => ({ zugang, id, zeit })) }); return () => { h.zu++; }; },
    async nimm(zugang, id, mache) { h.versuche++; if (kaputt()) throw new Error('weg'); const b = h.da.get(id); if (!b) return []; const ops = mache(b); h.da.delete(id); setTimeout(() => { h.stand = anwenden(h.stand, ops); }, traege); return ops; },
    richteEin: async (zugang) => { h.neu = zugang; }, schliesse: async (z) => { h.weg = z; },
  };
  h.starte = (mehr = {}) => starteBriefkasten({ fach: h.fach, ich: 'uc', stand: () => h.stand, bereit: () => true, neueId, nochmal: 5, sichtbar: 200, ...mehr });
  return h;
}
const ruhe = (ms = 40) => new Promise((r) => setTimeout(r, ms)), namen = (h) => Object.values(h.stand.liste).map((e) => e.artikel);
test('Leert der Reihe nach, das Ältere zuerst, jeder Brief im Namen seines Kastens', async () => {
  const h = haus([{ id: 'b', text: 'Brot', zeit: '2026-12-31T11:00:00+01:00', zugang: 'zl' }, { id: 'a', text: 'Milch' }]), k = h.starte(); await ruhe(300);
  assert.deepEqual(Object.values(h.stand.liste).map((e) => [e.artikel, e.von]), [['milch', 'cedrik'], ['brot', 'laura']]); assert.equal(h.da.size, 0); k.beende(); assert.equal(h.zu, 1);
});
test('Zweimal dasselbe kurz hintereinander gibt einen Eintrag, auch wenn der erste erst spät zu sehen ist', async () => { const h = haus([{ id: 'a', text: 'Milch' }, { id: 'b', text: '2 Milch', zeit: '2026-12-31T10:01:00+01:00' }], { traege: 60 }), k = h.starte(); await ruhe(400); assert.deepEqual(Object.values(h.stand.liste).map((e) => [e.artikel, e.notiz]), [['milch', '2']]); k.beende(); });
test('Rührt nichts an, solange der Stand vom Server fehlt', async () => { let da = false; const h = haus([{ id: 'a', text: 'Milch' }]), k = h.starte({ bereit: () => da }); await ruhe(); assert.equal(h.versuche, 0); da = true; k.wecke(); await ruhe(); assert.deepEqual(namen(h), ['milch']); k.beende(); });
test('Klappt es nicht, versucht er es noch einmal', async () => { let n = 0; const h = haus([{ id: 'a', text: 'Milch' }], { kaputt: () => n++ < 2 }), k = h.starte(); await ruhe(150); assert.deepEqual(namen(h), ['milch']); k.beende(); });
test('Kennt nur den eigenen Zugang als seinen', async () => { const h = haus([]), k = h.starte(); assert.equal(k.zugang, 'zc'); await k.schliesse(); assert.deepEqual(h.weg, ['zc']); await k.richteEin('cedrik'); assert.match(h.neu, /^[a-z2-9]{40}$/); k.beende(); });
test('Vor der ersten Antwort weiß er nichts, danach, dass es keinen gibt', () => { const h = haus([], { kaesten: [] }); const l = h.fach.lausche; h.fach.lausche = (m, f) => { h.los = () => l(m, f); return () => {}; }; const k = h.starte(); assert.equal(k.zugang, undefined); h.los(); assert.equal(k.zugang, null); k.beende(); });
test('Nach dem Ende passiert nichts mehr', async () => { const h = haus([]), k = h.starte(); k.beende(); h.da.set('a', { id: 'a', zugang: 'zc', text: 'Milch', zeit: Z }); h.melde({ briefe: [{ zugang: 'zc', id: 'a', zeit: Z }] }); await ruhe(); assert.equal(h.versuche, 0); });

import test from 'node:test';
import assert from 'node:assert/strict';
import { protokollbuch, versand, knopfName, tagVon, grenze } from '../site/protokoll.js';

const T = new Date(2026, 11, 24, 13, 0).getTime(), TAG = 864e5;
const ablage = (start = {}) => { const m = new Map(Object.entries(start)); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const tage = (b) => b.offen().filter((o) => o.daten.tag), monate = (b) => b.offen().filter((o) => o.daten.monat);
const buch = (a = ablage(), uhr = { jetzt: T }, ich = 'laura') => protokollbuch({ ablage: a, wer: () => ich, art: 'app', neueId: () => 'g1', jetzt: () => uhr.jetzt });

test('Protokoll: zählt je Tag, mit Angaben auch einzeln', () => {
  const b = buch(); b.notiere('gruppen'); b.notiere('gruppen'); b.notiere('laden', { artikel: 'Brot', von: 'lidl', nach: 'rewe' });
  const [o] = tage(b);
  assert.equal(o.id, '2026-12-24_g1');
  assert.deepEqual(o.daten, { tag: '2026-12-24', geraet: 'g1', wer: 'laura', art: 'app', zahlen: { gruppen: 2, laden: 1 }, ereignisse: [{ was: 'laden', am: T, artikel: 'Brot', von: 'lidl', nach: 'rewe' }] });
});
test('Protokoll: überlebt das Schließen und geht nur einmal hinaus', () => {
  const a = ablage(), b = buch(a); b.notiere('wisch'); b.sichere();
  const neu = buch(a), [o, m] = neu.offen(); assert.equal(o.daten.zahlen.wisch, 1); assert.deepEqual([m.id, m.daten.monat, m.daten.zahlen, m.daten.tag, m.daten.ereignisse], ['2026-12_g1', '2026-12', { wisch: 1 }, undefined, undefined]);
  neu.notiere('wisch'); neu.gesendet(o); assert.equal(neu.offen()[0].daten.zahlen.wisch, 2); // kam während des Sendens dazu
  for (const x of neu.offen()) neu.gesendet(x);
  assert.deepEqual(neu.offen(), []);
});
test('Protokoll: ausgeschaltet schreibt es nichts und wirft Liegendes weg', () => {
  const a = ablage(), b = buch(a); b.notiere('wisch'); b.sichere(); b.schalte(false); b.notiere('wisch');
  assert.deepEqual(b.offen(), []); assert.ok(!a.m.get('einkauf-protokoll').includes('wisch'));
  const neu = buch(a); assert.equal(neu.an(), false); neu.schalte(true); neu.notiere('wisch'); assert.equal(neu.offen()[0].daten.zahlen.wisch, 1);
});
test('Protokoll: ohne „Wer bist du?“ nichts, kaputte Ablage stört nicht', () => {
  const b = buch(ablage(), { jetzt: T }, null); b.notiere('wisch'); assert.deepEqual(b.offen(), []);
  const k = buch({ getItem() { throw new Error('zu'); }, setItem() { throw new Error('zu'); } }); k.notiere('wisch'); k.sichere(); assert.equal(k.offen().length, 2);
  buch(ablage({ 'einkauf-protokoll': '{kaputt' })).notiere('wisch');
});
test('Protokoll: Gesendetes und sehr Altes verschwindet vom Gerät, die Menge bleibt klein', () => {
  const uhr = { jetzt: T }, b = buch(ablage(), uhr); b.notiere('wisch'); uhr.jetzt = T + TAG; b.notiere('wisch');
  assert.deepEqual(tage(b).map((o) => o.daten.tag), ['2026-12-24', '2026-12-25']);
  uhr.jetzt = T + 20 * TAG; b.notiere('wisch'); assert.deepEqual(tage(b).map((o) => o.daten.tag), ['2027-01-13']);
  for (let i = 0; i < 500; i++) { b.notiere('fehler', { text: 'x' }); b.notiere('zurueck', { von: 'y' }); }
  const { zahlen, ereignisse } = b.offen()[0].daten; assert.equal(zahlen.fehler, 500); assert.equal(ereignisse.filter((e) => e.was === 'fehler').length, 10); assert.equal(ereignisse.length, 300);
});
test('Protokoll: Versand wartet auf Netz und gibt bei fehlender Regel Ruhe', async () => {
  const b = buch(); b.notiere('wisch'); let da = false, rufe = 0;
  const s = versand({ buch: b, bereit: () => da, tor: { schreibe: async () => { rufe++; } } });
  await s(); assert.equal(rufe, 0); da = true; await s(); await s(); assert.equal(rufe, 2); // Tag und Monat, je einmal
  const c = buch(); c.notiere('wisch'); let n = 0;
  const v = versand({ buch: c, bereit: () => true, tor: { schreibe: async () => { n++; throw Object.assign(new Error('x'), { code: 'permission-denied' }); } } });
  await v(); await v(); assert.equal(n, 1); assert.equal(c.offen().length, 2);
});
test('Protokoll: Knöpfe und Tage', () => {
  assert.deepEqual(['dringend', 'laden-lidl', 'app', 'app-payback', 'menge-2', 'gleich-3', 'gleich-Bio', 'gleich-merk', 'ab-2026-12-28', 'ab-jetzt', 'zurueck', undefined].map(knopfName),
    ['dringend', 'laden-leiste', 'haendler-app', 'haendler-app', 'menge', 'menge', 'detail', 'merk', 'angebot-tag', null, null, null]);
  assert.equal(tagVon(T), '2026-12-24'); assert.equal(grenze(T), '2026-09-25');
});
test('Protokoll: Monatssummen laufen über Tage weiter, auch wenn die Tage schon gesendet sind', () => {
  const uhr = { jetzt: T }, b = buch(ablage(), uhr); b.notiere('zurueck', { von: 'x' }); for (const x of b.offen()) b.gesendet(x);
  uhr.jetzt = T + TAG; b.notiere('zurueck'); assert.deepEqual(monate(b).map((o) => [o.id, o.daten.zahlen.zurueck]), [['2026-12_g1', 2]]); for (const x of b.offen()) b.gesendet(x);
  uhr.jetzt = T + 10 * TAG; b.notiere('wisch'); assert.deepEqual(monate(b).map((o) => [o.daten.monat, o.daten.zahlen]), [['2027-01', { wisch: 1 }]]);
});
test('Protokoll: aus und wieder an beginnt mit neuer Kennung, die alte Summe bleibt stehen', () => {
  let n = 0; const b = protokollbuch({ ablage: ablage(), wer: () => 'laura', art: 'app', neueId: () => `g${++n}`, jetzt: () => T });
  b.notiere('wisch'); const alt = b.offen(); b.schalte(false); b.schalte(true); b.notiere('wisch'); for (const x of alt) b.gesendet(x);
  assert.deepEqual(b.offen().map((o) => o.id), ['2026-12-24_g2', '2026-12_g2']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wortFuer, sammelbuch, wortversand } from '../site/woerter.js';
import { NEUES, NEUESTE, gibtNeues } from '../site/neues.js';
import { BILDER } from '../site/bilder.js';

const ablage = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('gemeldet wird nur ein Warenwort, nichts Persönliches', () => {
  assert.equal(wortFuer('  Yuzu  Saft '), 'yuzu saft'); assert.equal(wortFuer('Süßlupinen-Schrot'), 'süßlupinen-schrot');
  for (const w of ['Geschenk für Oma', 'Kuchen von Mama', 'Ruf 0171 an', 'a@b.de', 'Bitte noch schnell zur Post', 'ab', 'x'.repeat(41), 'a/b', '', '…']) assert.equal(wortFuer(w), null, w);
});

test('ohne Erlaubnis bleibt nichts liegen, und gefragt wird höchstens dreimal', () => {
  const a = ablage(), b = sammelbuch({ ablage: a });
  b.merke('yuzu'); assert.deepEqual(b.offen(), []);
  for (let i = 0; i < 3; i++) { assert.ok(b.darfFragen()); b.gefragt(); }
  assert.ok(!sammelbuch({ ablage: a }).darfFragen());
  b.schalte(false); b.merke('yuzu'); assert.deepEqual(b.offen(), []);
});

test('jedes Wort geht je Gerät einmal hinaus, Abschalten leert die Liste', async () => {
  const a = ablage(), b = sammelbuch({ ablage: a }), raus = [];
  b.schalte(true); b.merke('yuzu'); b.merke('yuzu'); b.merke('quinoa'); b.merke(null);
  const sende = wortversand({ buch: b, melde: async (w, tag) => raus.push([w, tag]), bereit: () => true, jetzt: () => new Date(2026, 11, 25, 12).getTime() });
  await sende(); assert.deepEqual(raus, [['yuzu', '2026-12-25'], ['quinoa', '2026-12-25']]);
  b.merke('yuzu'); await sende(); assert.equal(raus.length, 2);
  const c = sammelbuch({ ablage: a }); assert.ok(c.an()); c.merke('teff'); c.schalte(false); assert.deepEqual(c.offen(), []);
});

test('ohne Netz oder ohne Regel bleibt das Wort liegen und nichts stürzt ab', async () => {
  const b = sammelbuch({ ablage: ablage() }); b.schalte(true); b.merke('yuzu');
  let n = 0, fehler = { code: 'unavailable' };
  const sende = wortversand({ buch: b, melde: async () => { n++; throw fehler; }, bereit: () => true });
  await sende(); await sende(); assert.equal(n, 2); fehler = { code: 'permission-denied' }; await sende(); await sende(); assert.equal(n, 3);
  assert.deepEqual(b.offen(), ['yuzu']);
});

test('gesperrter oder kaputter Speicher stört nicht', () => {
  const zu = { getItem() { throw new Error(); }, setItem() { throw new Error(); }, removeItem() { throw new Error(); } };
  const b = sammelbuch({ ablage: zu }); b.schalte(true); b.merke('yuzu'); assert.deepEqual(b.offen(), ['yuzu']); b.vergiss(); assert.ok(!b.an());
  const k = ablage(); k.setItem('einkauf-woerter', '{"offen":3}'); assert.deepEqual(sammelbuch({ ablage: k }).offen(), []);
});

test('Was ist neu: neueste zuerst, jede Nummer einmal, alle Bilder vorhanden', () => {
  assert.deepEqual(NEUES.map((n) => n.nr), [...NEUES.map((n) => n.nr)].sort((a, b) => b - a)); assert.equal(new Set(NEUES.map((n) => n.nr)).size, NEUES.length);
  for (const n of NEUES) { assert.match(n.am, /^20\d\d-\d\d-\d\d$/); for (const [bild, titel, text] of n.punkte) { assert.ok(!bild.startsWith('bild:') || BILDER.includes(bild), bild); assert.ok(titel && text.length < 180, titel); } }
  assert.ok(gibtNeues(null) && gibtNeues('1') && !gibtNeues(String(NEUESTE)) && !gibtNeues(String(NEUESTE + 1)));
});

test('die Regel zu den Wörtern lässt nichts außer Zahl und Tag zu', () => {
  assert.match(readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), /match \/fehlende\/\{wort\}[\s\S]*hasOnly\(\['zahl', 'zuletzt'\]\)/);
});

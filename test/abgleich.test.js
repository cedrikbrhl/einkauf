import test from 'node:test';
import assert from 'node:assert/strict';
import { abgleichSpeicher } from '../site/abgleich.js';
import { anwenden } from '../site/logic.js';

const ablage = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };
const leer = () => ({ artikel: {}, liste: {}, kaeufe: {}, listen: {} });
const setze = (id, daten = { artikel: 'a' }) => ({ typ: 'set', sammlung: 'liste', id, daten });
const ruhe = () => new Promise((r) => setTimeout(r, 5));

/** Nachgebaute Datenbank: hält Schreibaufträge an, bis der Test sie freigibt. */
function datenbank(server = leer()) {
  const horcher = {}, auftraege = [];
  let aus = 0;
  return {
    auftraege, horcher, get aus() { return aus; }, get server() { return server; },
    tor: {
      lausche(sammlung, melde, fehler) { horcher[sammlung] = { melde, fehler }; return () => { aus++; }; },
      schreibe(ops) { return new Promise((fertig) => auftraege.push({ ops, fertig })); },
    },
    schicke(sammlung, eig = {}) { horcher[sammlung].melde({ daten: server[sammlung], vomServer: true, offen: false, ...eig }); },
    alles(eig) { for (const s of Object.keys(server)) this.schicke(s, eig); },
    fremd(ops) { server = anwenden(server, ops); },
    async gibFrei() { for (const a of auftraege.splice(0)) { server = anwenden(server, a.ops); for (const s of new Set(a.ops.map((o) => o.sammlung))) this.schicke(s); a.fertig(); } await ruhe(); },
  };
}

test('eigene Änderung ist sofort da und bleibt, bis die Datenbank sie kennt', async () => {
  const db = datenbank(), s = abgleichSpeicher({ ablage: ablage() });
  s.verbinde(db.tor); db.alles();
  s.schreibe([setze('e1')]);
  assert.ok(s.stand().liste.e1);
  // Dazwischen kommt eine Änderung vom anderen Handy, die unsere noch nicht enthält.
  db.fremd([setze('e2')]); db.schicke('liste');
  assert.deepEqual(Object.keys(s.stand().liste).sort(), ['e1', 'e2']);
  await db.gibFrei();
  assert.deepEqual(Object.keys(s.stand().liste).sort(), ['e1', 'e2']);
  db.fremd([{ typ: 'delete', sammlung: 'liste', id: 'e1' }]); db.schicke('liste');
  assert.deepEqual(Object.keys(s.stand().liste), ['e2'], 'fremdes Abhaken wirkt danach');
});

test('neu geöffnet: der letzte Stand ist sofort da, noch vor der Verbindung', async () => {
  const ab = ablage(), db = datenbank(anwenden(leer(), [setze('e1')]));
  const s = abgleichSpeicher({ ablage: ab });
  assert.equal(s.status().geladen, false);
  s.verbinde(db.tor); db.alles(); s.sichere();
  const neu = abgleichSpeicher({ ablage: ab });
  assert.ok(neu.stand().liste.e1);
  assert.equal(neu.status().geladen, true);
});

test('vor der Verbindung geschrieben und App geschlossen: wird beim nächsten Start nachgeholt', async () => {
  const ab = ablage();
  abgleichSpeicher({ ablage: ab }).schreibe([setze('e1')]);
  const db = datenbank(), s = abgleichSpeicher({ ablage: ab });
  assert.ok(s.stand().liste.e1);
  s.verbinde(db.tor); db.alles();
  assert.equal(db.auftraege.length, 1);
  await db.gibFrei();
  assert.ok(db.server.liste.e1);
  const db2 = datenbank(), s2 = abgleichSpeicher({ ablage: ab });
  s2.verbinde(db2.tor);
  assert.equal(db2.auftraege.length, 0, 'nicht doppelt senden');
});

test('Reihenfolge der wartenden Änderungen bleibt', () => {
  const s = abgleichSpeicher({ ablage: ablage() }), db = datenbank();
  s.schreibe([setze('e1')]); s.schreibe([{ typ: 'update', sammlung: 'liste', id: 'e1', daten: { notiz: '2' } }]);
  s.verbinde(db.tor);
  assert.deepEqual(db.auftraege.map((a) => a.ops[0].typ), ['set', 'update']);
});

test('geladen erst, wenn alle vier Sammlungen vom Server kamen', () => {
  const db = datenbank(), s = abgleichSpeicher({ ablage: ablage() });
  s.verbinde(db.tor); db.alles({ vomServer: false });
  assert.equal(s.status().geladen, false);
  for (const k of ['artikel', 'liste', 'kaeufe']) db.schicke(k);
  assert.equal(s.status().geladen, false);
  db.schicke('listen');
  assert.equal(s.status().geladen, true);
});

test('leerer Gerätespeicher der Datenbank löscht den gezeigten Stand nicht', () => {
  const ab = ablage(), voll = datenbank(anwenden(leer(), [setze('e1')])), a = abgleichSpeicher({ ablage: ab });
  a.verbinde(voll.tor); voll.alles(); a.sichere();
  const db = datenbank(), s = abgleichSpeicher({ ablage: ab });
  s.verbinde(db.tor); db.schicke('liste', { vomServer: false });
  assert.ok(s.stand().liste.e1);
  db.schicke('liste');
  assert.deepEqual(s.stand().liste, {});
});

test('Status: verbunden, offene Änderungen, Fehler; neu verbinden hebt den Fehler auf', () => {
  const db = datenbank(), s = abgleichSpeicher({ ablage: ablage() });
  let gerufen = 0; s.beiStatus(() => gerufen++);
  s.verbinde(db.tor); db.alles();
  assert.deepEqual([s.status().verbunden, s.status().offen], [true, false]);
  db.schicke('liste', { vomServer: false, offen: true });
  assert.deepEqual([s.status().verbunden, s.status().offen], [false, true]);
  db.horcher.liste.fehler('permission-denied');
  assert.equal(s.status().fehler, 'permission-denied');
  assert.ok(gerufen >= 3);
  s.trenne(); assert.equal(db.aus, 4);
  s.verbinde(db.tor); db.alles();
  assert.equal(s.status().fehler, null);
});

test('abmelden räumt alles vom Gerät', () => {
  const ab = ablage(), db = datenbank(anwenden(leer(), [setze('e1')])), s = abgleichSpeicher({ ablage: ab });
  s.verbinde(db.tor); db.alles(); s.schreibe([setze('e2')]); s.leeren();
  assert.equal(ab.m.size, 0);
  assert.deepEqual(s.stand(), leer());
});

test('gesperrter Browser-Speicher: läuft trotzdem', async () => {
  const wirft = () => { throw new Error('QuotaExceededError'); };
  const db = datenbank(), s = abgleichSpeicher({ ablage: { getItem: wirft, setItem: wirft, removeItem: wirft } });
  s.verbinde(db.tor); db.alles(); s.schreibe([setze('e1')]); await db.gibFrei();
  assert.ok(s.stand().liste.e1);
});

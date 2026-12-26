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
  s.trenne(); assert.equal(db.aus, 8, 'vier Sammlungen des Haushalts, vier eigene');
  s.verbinde(db.tor); db.alles();
  assert.equal(s.status().fehler, null);
});

test('abmelden räumt alles vom Gerät', () => {
  const ab = ablage(), db = datenbank(anwenden(leer(), [setze('e1')])), s = abgleichSpeicher({ ablage: ab });
  s.verbinde(db.tor); db.alles(); s.schreibe([setze('e2')]); s.leeren();
  assert.equal(ab.m.size, 0);
  assert.deepEqual(s.stand(), { ...leer(), eigen: leer() });
});

test('gesperrter Browser-Speicher: läuft trotzdem', async () => {
  const wirft = () => { throw new Error('QuotaExceededError'); };
  const db = datenbank(), s = abgleichSpeicher({ ablage: { getItem: wirft, setItem: wirft, removeItem: wirft } });
  s.verbinde(db.tor); db.alles(); s.schreibe([setze('e1')]); await db.gibFrei();
  assert.ok(s.stand().liste.e1);
});

/** Tor, dessen Gerätespeicher gerade nicht schreiben kann. */
function gestoertesTor(db, wieOft) {
  const versuche = [];
  return { versuche, tor: { ...db.tor, schreibe: (ops) => { versuche.push(ops); return versuche.length <= wieOft ? Promise.reject(Object.assign(new Error('put'), { geraet: true })) : db.tor.schreibe(ops); } } };
}

test('Gerät konnte nicht speichern: Änderung bleibt in der Warteschlange und wird wiederholt', async () => {
  const ab = ablage(), db = datenbank(), g = gestoertesTor(db, 1), s = abgleichSpeicher({ ablage: ab, pause: 5 });
  s.verbinde(g.tor); db.alles(); s.schreibe([setze('e1')]); await ruhe(); await ruhe(); await db.gibFrei();
  assert.ok(db.server.liste.e1);
  assert.equal(s.status().gestoert, false);
  assert.equal(ab.m.get('einkauf-wartend'), '[]');
});

test('Gerät speichert dauerhaft nicht: nichts verschwindet, Hinweis, nach dem Neustart geht alles der Reihe nach raus', async () => {
  const ab = ablage(), db = datenbank(), g = gestoertesTor(db, 99), s = abgleichSpeicher({ ablage: ab, pause: 5 });
  s.verbinde(g.tor); db.alles(); s.schreibe([setze('e1')]); await new Promise((r) => setTimeout(r, 40));
  assert.equal(s.status().gestoert, true); assert.equal(s.gesichert(), true);
  const bisher = g.versuche.length;
  s.schreibe([setze('e2')]);
  assert.equal(g.versuche.length, bisher, 'überholt die erste nicht');
  assert.deepEqual(Object.keys(s.stand().liste), ['e1', 'e2']);
  const db2 = datenbank(), neu = abgleichSpeicher({ ablage: ab });
  neu.verbinde(db2.tor); db2.alles();
  assert.deepEqual(db2.auftraege.map((a) => a.ops[0].id), ['e1', 'e2']);
});

test('nimmt die Datenbank eine Änderung nicht an, bleibt sie nicht ewig liegen', async () => {
  const ab = ablage(), db = datenbank(), s = abgleichSpeicher({ ablage: ab, pause: 5 });
  s.verbinde({ ...db.tor, schreibe: () => Promise.reject(new Error('ungültig')) }); db.alles(); s.schreibe([setze('e1')]); await ruhe();
  assert.equal(ab.m.get('einkauf-wartend'), '[]'); assert.equal(s.status().gestoert, false);
});

test('Gerätespeicher hängt: Hinweis kommt, Späteres wartet; löst es sich, geht alles weiter', async () => {
  const ab = ablage(), db = datenbank(), s = abgleichSpeicher({ ablage: ab, pause: 5 });
  s.verbinde(db.tor); db.alles(); s.schreibe([setze('e1')]); await new Promise((r) => setTimeout(r, 60));
  assert.equal(s.status().gestoert, true);
  s.schreibe([setze('e2')]); assert.equal(db.auftraege.length, 1);
  await db.gibFrei(); assert.equal(s.status().gestoert, false);
  await db.gibFrei(); assert.deepEqual(Object.keys(db.server.liste), ['e1', 'e2']); assert.equal(ab.m.get('einkauf-wartend'), '[]');
});

test('privater Bereich: kommt für sich an, stört den Haushalt nicht und bleibt auf dem Gerät', () => {
  const ab = ablage(), db = datenbank(), s = abgleichSpeicher({ ablage: ab });
  s.verbinde(db.tor);
  for (const x of ['artikel', 'liste', 'kaeufe', 'listen']) db.horcher[`eigen/${x}`].fehler('permission-denied');
  assert.deepEqual([s.status().privat, s.status().fehler], [false, null], 'ohne die Regel läuft alles andere');
  db.alles(); assert.equal(s.status().verbunden, true);
  s.verbinde(db.tor); db.alles();
  const eigen = { artikel: {}, liste: { g1: { liste: 'g', artikel: 'kette' } }, kaeufe: {}, listen: { g: { name: 'Geschenke' } } };
  for (const x of Object.keys(eigen)) db.horcher[`eigen/${x}`].melde({ daten: eigen[x], vomServer: true, offen: false });
  assert.equal(s.status().privat, true);
  assert.deepEqual(s.stand().eigen, eigen); assert.deepEqual(s.stand().liste, {}); assert.deepEqual(s.stand().listen, {});
  s.sichere();
  assert.deepEqual(abgleichSpeicher({ ablage: ab }).stand().eigen, eigen);
});

test('privat eingetragen: sofort da und geht markiert in die Warteschlange', async () => {
  const ab = ablage(), db = datenbank(), s = abgleichSpeicher({ ablage: ab });
  s.schreibe([{ ...setze('e1', { liste: 'g', artikel: 'kette' }), eigen: true }]);
  assert.ok(s.stand().eigen.liste.e1); assert.deepEqual(s.stand().liste, {});
  const neu = abgleichSpeicher({ ablage: ab }); neu.verbinde(db.tor);
  assert.equal(db.auftraege[0].ops[0].eigen, true, 'auch nach dem Neustart nur an den eigenen Ort');
});

test('Stand von einer älteren Fassung ohne privaten Bereich bleibt gültig', () => {
  const s = abgleichSpeicher({ ablage: ablage({ 'einkauf-abgleich': JSON.stringify(anwenden(leer(), [setze('e1')])) }) });
  assert.ok(s.stand().liste.e1); assert.deepEqual(s.stand().eigen, leer());
});

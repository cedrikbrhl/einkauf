import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../site/logic.js';

const T0 = Date.parse('2026-12-24T12:00:00');
const leer = { artikel: {}, liste: {}, kaeufe: {}, listen: {} };
const tue = (s, ops) => L.anwenden(s, ops);
let nr = 0;
const mit = (s, ...namen) => namen.reduce((x, n) => tue(x, L.eintragen(x, n, { ich: 'Mia', jetzt: T0, neueId: () => `e${++nr}` }).ops), s);
const wo = (s) => Object.fromEntries(L.kacheln(s, T0).map((k) => [k.name, k.laden]));

test('Ohne eigene Wahl bleibt alles wie bisher', () => {
  assert.deepEqual(L.laeden(leer), ['lidl', 'rewe', 'dm', 'rossmann', 'aldi', 'asia', 'baumarkt', 'elektronik', 'andere', 'egal']);
  assert.equal(L.hauptladen(leer, 'lebensmittel'), 'lidl');
  assert.equal(L.hauptladen(leer, 'drogerie'), 'dm');
  assert.ok(L.alleLaeden(leer).includes('edeka'));
});

test('Startfragen: Edeka und Müller übernehmen, was sonst bei Lidl, REWE und dm stünde', () => {
  const s = mit(tue(leer, L.beginne(leer, { lebensmittel: ['edeka', 'penny'], drogerie: ['mueller'] })), 'Milch', 'Burger Buns', 'Zahnpasta', 'Schrauben');
  assert.deepEqual(L.laeden(s), ['edeka', 'penny', 'mueller', 'baumarkt', 'elektronik', 'andere', 'egal']);
  assert.deepEqual(wo(s), { Milch: 'edeka', 'Burger Buns': 'edeka', Zahnpasta: 'mueller', Schrauben: 'baumarkt' });
  assert.equal(L.gibtsNicht(s, 'milch', { ansicht: 'edeka', jetzt: T0 }).ziel, 'penny');
  assert.ok(L.artikelIn(s, 'Kühlregal').every((a) => a.stammladen === 'edeka'));
});

test('Ohne Drogerie kommt Zahnpasta aus dem Supermarkt', () => {
  const s = mit(tue(leer, L.beginne(leer, { lebensmittel: ['kaufland'], drogerie: [] })), 'Zahnpasta');
  assert.deepEqual(wo(s), { Zahnpasta: 'kaufland' });
});

test('Laden ausschalten: Seine Artikel gehen in den nächsten, beim Einschalten kommen sie zurück', () => {
  let s = tue(leer, L.setzeLaden(leer, 'milch', 'rewe', false, T0)); s = mit(s, 'Milch', 'Butter');
  assert.deepEqual(wo(s), { Milch: 'rewe', Butter: 'lidl' });
  s = tue(s, L.schalteLaden(s, 'rewe', false));
  assert.deepEqual(wo(s), { Milch: 'lidl', Butter: 'lidl' });
  assert.ok(!L.laeden(s).includes('rewe'));
  assert.deepEqual(L.schalteLaden(s, 'rewe', false), []);
  s = tue(s, L.schalteLaden(s, 'rewe', true));
  assert.deepEqual(wo(s), { Milch: 'rewe', Butter: 'lidl' });
});

test('Alle Läden aus: Es bleibt „Anderer Markt“', () => {
  let s = mit(leer, 'Milch', 'Zahnpasta');
  for (const l of L.laeden(s)) if (l !== 'andere' && l !== 'egal') s = tue(s, L.schalteLaden(s, l, false));
  assert.deepEqual(L.laeden(s), ['andere', 'egal']);
  assert.deepEqual(wo(s), { Milch: 'andere', Zahnpasta: 'andere' });
});

test('Edeka dazuschalten schickt niemanden dorthin, zeigt aber, was es dort auch gibt', () => {
  let s = mit(leer, 'Milch'); s = tue(s, L.schalteLaden(s, 'edeka', true));
  assert.deepEqual(wo(s), { Milch: 'lidl' });
  assert.deepEqual(L.ansicht(s, 'edeka', T0).vielleicht.map((k) => k.id), ['milch']);
});

test('Hauptladen wechseln und zurück: Die Aufteilung der Artikelliste ist wieder da', () => {
  let s = mit(leer, 'Milch', 'Burger Buns');
  s = tue(s, L.schalteLaden(s, 'edeka', true)); s = tue(s, L.setzeHauptladen(s, 'lebensmittel', 'edeka'));
  assert.deepEqual(wo(s), { Milch: 'edeka', 'Burger Buns': 'edeka' });
  s = tue(s, L.setzeHauptladen(s, 'lebensmittel', 'lidl'));
  assert.deepEqual(wo(s), { Milch: 'lidl', 'Burger Buns': 'rewe' });
  assert.deepEqual(L.setzeHauptladen(s, 'lebensmittel', 'lidl'), []);
});

test('Eigener Laden: anlegen, umbenennen, einkaufen, löschen', () => {
  let s = mit(leer, 'Milch');
  assert.equal(L.setzeEigenenLaden(s, 'x1', { name: ' lidl ', ton: 40 }), null);
  assert.equal(L.setzeEigenenLaden(s, 'x1', { name: '  ', ton: 40 }), null);
  s = tue(s, L.setzeEigenenLaden(s, 'x1', { name: ' Hofladen  Maier ', ton: 40, art: 'lebensmittel' }));
  assert.equal(L.ladenwahl(s).alle.x1.name, 'Hofladen Maier');
  assert.deepEqual(L.laeden(s).slice(-3), ['x1', 'andere', 'egal']);
  s = tue(s, L.setzeEigenenLaden(s, 'x1', { name: 'Hofladen', ton: 60, art: 'lebensmittel' }));
  assert.deepEqual([L.ladenwahl(s).alle.x1.name, L.ladenwahl(s).alle.x1.ton, L.laeden(s).filter((l) => l === 'x1').length], ['Hofladen', 60, 1]);
  s = tue(s, L.setzeLaden(s, 'milch', 'x1', false, T0));
  assert.deepEqual(wo(s), { Milch: 'x1' });
  s = tue(s, L.abhaken(s, 'milch', { ansicht: 'x1', jetzt: T0, ich: 'Mia' }).ops);
  s = tue(s, L.loescheLaden(s, 'x1')); s = mit(s, 'Milch');
  assert.deepEqual(wo(s), { Milch: 'lidl' });
  assert.ok(!L.alleLaeden(s).includes('x1'));
  assert.equal(L.ladenwahl(s).alle.x1.name, 'Hofladen'); // für alte Käufe
  assert.ok(L.setzeEigenenLaden(s, 'x2', { name: 'Hofladen', ton: 60 }));
});

test('Reihenfolge bleibt beim Ein- und Ausschalten erhalten, die Karten folgen', () => {
  let s = tue(leer, L.ordneLaeden(leer, ['dm', 'rewe', 'lidl']));
  s = tue(s, L.schalteLaden(s, 'rewe', false));
  assert.deepEqual(L.laeden(s).slice(0, 2), ['dm', 'lidl']);
  assert.ok(!L.alleKarten(s).includes('rewe'));
  s = tue(s, L.schalteLaden(s, 'rewe', true));
  assert.deepEqual(L.laeden(s).slice(0, 3), ['dm', 'rewe', 'lidl']);
});

test('Startfragen nur für einen ganz leeren Haushalt', () => {
  assert.equal(L.brauchtStart(leer), true);
  assert.equal(L.brauchtStart(mit(leer, 'Milch')), false);
  assert.equal(L.brauchtStart(tue(leer, L.beginne(leer, {}))), false);
});

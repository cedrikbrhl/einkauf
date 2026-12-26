import test from 'node:test';
import assert from 'node:assert/strict';
import { nutzbuch, nutzversand, geraeteArt, montag, tageBis, plusTage, FUNKTIONEN } from '../site/nutzung.js';
import { bericht, zeitraum, nachbar, berichtText, dauerText } from '../site/nutzungsbild.js';

const lager = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const um = (tag, uhr = 9, min = 0, sek = 0) => { const [j, m, t] = tag.split('-').map(Number); return new Date(j, m - 1, t, uhr, min, sek).getTime(); };
function neu(mehr = {}) {
  const uhr = { am: um('2026-12-21') }, ablage = lager(); // ein Montag
  const buch = nutzbuch({ ablage, art: 'iphone', wo: 'app', fassung: () => 'e73ea64d609a', jetzt: () => uhr.am, ...mehr });
  return { uhr, ablage, buch, offen: () => Object.fromEntries(buch.offen()) };
}

test('Nutzung: Ohne Erlaubnis wird nichts gezählt und nichts abgelegt', () => {
  const { buch, ablage, offen } = neu();
  buch.komm(); buch.regung(); buch.zaehle('details');
  assert.deepEqual(offen(), {}); assert.equal(ablage.m.size, 0);
  buch.schalte(false); buch.komm(); buch.zaehle('details');
  assert.deepEqual(offen(), {}); assert.equal(buch.darfFragen(), false);
});
test('Nutzung: Gefragt wird höchstens dreimal und nie zweimal am Tag', () => {
  const { buch, uhr } = neu(); let mal = 0;
  for (let t = 0; t < 6; t++) { for (let i = 0; i < 2; i++) if (buch.darfFragen()) { buch.gefragt(); mal++; } uhr.am += 864e5; }
  assert.equal(mal, 3); assert.equal(neu({ gilt: false }).buch.darfFragen(), false);
});
test('Nutzung: Ein Gerät zählt je Tag, Woche, Monat und überhaupt einmal', () => {
  const { buch, uhr, offen } = neu(); buch.schalte(true); buch.komm(); buch.komm();
  for (const z of ['t', 'w', 'm', 'e']) for (const w of ['geraete', 'iphone', 'app']) assert.equal(offen()['2026-12-21'][`${z}-${w}`], 1);
  uhr.am = um('2026-12-22'); buch.komm(); const z = offen()['2026-12-22'];
  assert.equal(z['t-geraete'], 1); assert.ok(!z['w-geraete'] && !z['m-geraete'] && !z['e-geraete']);
  uhr.am = um('2027-01-01'); buch.komm(); assert.equal(offen()['2027-01-01']['w-geraete'], 1); assert.equal(offen()['2027-01-01']['m-geraete'], 1);
  uhr.am = um('2026-12-30'); buch.komm(); assert.equal(offen()['2026-12-30']?.['t-geraete'], undefined, 'Uhr zurückgestellt');
});
test('Nutzung: Die Dauer wächst, landet in genau einem Fach und zählt Herumliegen kaum', () => {
  const { buch, uhr, offen } = neu(); buch.schalte(true); const tag = () => offen()['2026-12-21'];
  assert.equal(tag()['d-10s'], 1);
  for (let i = 0; i < 9; i++) { uhr.am += 10e3; buch.regung(); }
  assert.equal(tag().sek, 90); assert.equal(tag()['d-3m'], 1); assert.ok(!tag()['d-10s'] && !tag()['d-1m']);
  uhr.am += 20 * 60e3; buch.regung(); assert.equal(tag().sek, 150); assert.equal(tag().auf, 1);
  uhr.am += 2 * 60e3; buch.komm(); assert.equal(tag().auf, 1, 'kurze Pause'); assert.equal(tag().sek, 150);
  uhr.am += 6 * 60e3; buch.komm(); assert.equal(tag().auf, 2); assert.equal(tag()['d-10s'], 1); assert.equal(tag()['v-e73ea64-auf'], 2);
});
test('Nutzung: Hinaus gehen nur bekannte Namen und Zahlen, Probleme je Fassung und höchstens zwanzig', () => {
  const { buch, offen } = neu(); buch.schalte(true);
  buch.zaehle('details', { artikel: 'Geschenk' }); buch.zaehle('Geheim für Oma'); buch.zaehle('toString'); buch.zaehle('unbekannt', { artikel: 'x' });
  for (let i = 0; i < 40; i++) buch.zaehle('fehler', { text: 'geheim' });
  buch.zaehle('ohne-netz', { laut: 'offline' });
  const z = offen()['2026-12-21']; assert.equal(z['k-details'], 1); assert.equal(z['v-e73ea64-fehler'], 20); assert.equal(z['v-e73ea64-abriss'], undefined);
  for (const [k, n] of Object.entries(z)) { assert.match(k, /^[a-z0-9-]{2,24}$/); assert.ok(Number.isInteger(n)); }
  assert.ok(!Object.keys(z).some((k) => /unbekannt|geheim|toString/i.test(k)));
  for (const f of Object.keys(FUNKTIONEN)) assert.match(`k-${f}`, /^[a-z0-9-]{2,24}$/);
});
test('Nutzung: Einstieg und Wiederkommen zählen beim ersten Tag, je Gerät einmal', () => {
  const { buch, uhr, offen } = neu(); buch.schalte(true); const erster = () => offen()['2026-12-21'];
  uhr.am = um('2026-12-23'); buch.komm(); buch.zaehle('eingetragen'); buch.zaehle('eingetragen-liste'); assert.equal(erster().eingetragen, 1); assert.equal(erster().wieder, undefined);
  uhr.am = um('2026-12-28'); buch.komm(); uhr.am = um('2026-12-29'); buch.komm(); assert.equal(erster().wieder, 1);
  const b = neu(); b.buch.schalte(true, true); assert.equal(b.offen()['2026-12-21'].eingetragen, 1);
  b.uhr.am = um('2027-01-04'); b.buch.komm(); assert.equal(b.offen()['2026-12-21'].wieder, undefined, 'erst in der dritten Woche');
});
test('Nutzung: Was während des Sendens dazukommt, bleibt; Verbotenes hört auf; Abschalten wirft alles weg', async () => {
  const { buch, offen } = neu(); buch.schalte(true); const da = {};
  const sende = nutzversand({ buch, bereit: () => true, melde: async (tag, z) => { buch.zaehle('details'); for (const [k, n] of Object.entries(z)) da[k] = (da[k] || 0) + n; } });
  await sende(); assert.deepEqual(offen(), { '2026-12-21': { 'k-details': 1 } }); assert.equal(da.auf, 1);
  let mal = 0; const nein = nutzversand({ buch, bereit: () => true, melde: async () => { mal++; throw { code: 'permission-denied' }; } }); await nein(); await nein(); assert.equal(mal, 1); assert.equal(offen()['2026-12-21']['k-details'], 1);
  buch.schalte(false); assert.deepEqual(offen(), {});
});
test('Nutzung: Sehr alte Tage gehen nicht mehr hinaus', () => { const { buch, uhr, offen } = neu(); buch.schalte(true); uhr.am = um('2027-03-01'); buch.komm(); assert.deepEqual(Object.keys(offen()), ['2027-03-01']); });
test('Nutzung: Tage rechnen, auch über die Zeitumstellung', () => {
  assert.equal(montag('2026-12-27'), '2026-12-21'); assert.equal(montag('2026-12-21'), '2026-12-21'); assert.equal(tageBis('2026-03-28', '2026-03-30'), 2); assert.equal(plusTage('2026-10-24', 2), '2026-10-26');
  assert.equal(geraeteArt('Macintosh', 5), 'ipad'); assert.equal(geraeteArt('Macintosh', 0), 'mac'); assert.equal(geraeteArt(''), 'anderes');
});

const TAGE = {
  '2026-12-01': { auf: 4, 'e-geraete': 3, 'm-geraete': 3, 'w-geraete': 3, wieder: 2, eingetragen: 3 },
  '2026-12-21': { auf: 6, sek: 600, 'w-geraete': 2, 'w-iphone': 2, 'w-app': 2, 'k-details': 5, 'd-1m': 6, 'v-e73ea64-auf': 6, 'v-e73ea64-fehler': 1 },
  '2026-12-23': { auf: 4, sek: 200, 'w-geraete': 1, 'w-android': 1, 'w-browser': 1, 'e-geraete': 1, 'm-geraete': 1, 'k-details': 1, 'k-menge': 9, 'v-aaaaaaa-auf': 4, 'd-3m': 4, kaputt: 'x', 'k-laden': -3 },
};
test('Nutzungsbild: Die Woche', () => {
  const b = bericht(TAGE, 'woche', '2026-12-26', '2026-12-26');
  assert.equal(b.name, '21. bis 27. Dezember'); assert.equal(b.auf, 10); assert.equal(b.geraete, 3); assert.equal(b.neu, 1); assert.equal(b.schnitt, 80);
  assert.deepEqual(b.verlauf.map((v) => v.wert), [6, 0, 4, 0, 0, 0, 0]); assert.equal(b.verlauf[6].spaeter, true);
  assert.deepEqual(b.arten, [{ name: 'iPhone', wert: 2 }, { name: 'Android', wert: 1 }]); assert.deepEqual(b.funktionen.map((f) => [f.name, f.wert]), [['Menge geändert', 9], ['Details geöffnet', 6]]); assert.ok(b.nie.includes('Laden geändert'));
  assert.deepEqual(b.probleme.map((p) => [p.fassung, p.auf, p.fehler]), [['aaaaaaa', 4, 0], ['e73ea64', 6, 1]]); assert.deepEqual(b.einstieg, { neu: 1, eingetragen: 0 }); assert.deepEqual(b.wieder, { von: 3, da: 2 });
  assert.match(berichtText(b), /Geöffnet: 10, Geräte: 3 \(neu: 1\), im Schnitt 1,3 Min\./);
});
test('Nutzungsbild: Monat, Alles und Blättern', () => {
  const m = bericht(TAGE, 'monat', '2026-12-26', '2026-12-26'); assert.equal(m.auf, 14); assert.equal(m.geraete, 4); assert.equal(m.verlauf.length, 31); assert.equal(m.name, 'Dezember 2026');
  const a = bericht(TAGE, 'alles', '2027-02-02', '2027-02-02'); assert.deepEqual(a.verlauf.map((v) => v.wert), [14, 0, 0]); assert.equal(a.geraete, 4);
  assert.equal(nachbar('woche', '2026-12-26', 1, TAGE, '2026-12-26'), null); assert.equal(nachbar('woche', '2026-12-26', -1, TAGE, '2026-12-26'), '2026-12-14'); assert.equal(nachbar('monat', '2026-12-26', -1, TAGE, '2026-12-26'), null); assert.equal(nachbar('monat', '2027-01-31', -1, TAGE, '2027-01-31'), '2026-12-01');
  assert.equal(zeitraum('woche', '2027-01-01').name, '28. Dez. bis 3. Jan.'); assert.equal(bericht({}, 'alles', '2026-12-26', '2026-12-26').auf, 0);
  assert.deepEqual([dauerText(12), dauerText(80), dauerText(900)], ['12 Sek.', '1,3 Min.', '15 Min.']);
});

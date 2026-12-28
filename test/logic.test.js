import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../site/logic.js';

const MIN = 60e3, TAG = 864e5, T0 = Date.UTC(2026, 11, 22, 10);
const leer = () => ({ artikel: {}, liste: {}, kaeufe: {}, listen: {} });
let n = 0;
const neueId = () => `e${String(++n).padStart(4, '0')}`;
const rein = (stand, name, extra = {}) => {
  const r = L.eintragen(stand, name, { jetzt: T0, ich: 'cedrik', neueId, ...extra });
  return L.anwenden(stand, r.ops);
};
const mit = (...namen) => namen.reduce((s, x) => rein(s, x), leer());
const kachel = (s, id, jetzt = T0) => L.kacheln(s, jetzt).find((k) => k.id === id);
const planer = (s, id, jetzt = T0) => kachel(s, id, jetzt)?.laden;
const weg = (s, id, ansicht, jetzt = T0) => { const r = L.gibtsNicht(s, id, { ansicht, jetzt }); return r ? L.anwenden(s, r.ops) : null; };
const kaufe = (s, name, ansicht, jetzt, ich = 'cedrik') => {
  const mitEintrag = rein(s, name, { jetzt });
  return L.anwenden(mitEintrag, L.abhaken(mitEintrag, L.kacheln(mitEintrag, jetzt).find((k) => k.name === name).id, { ansicht, jetzt, ich }).ops);
};

test('Reihenfolge wie in der Tabelle: Hummus, Zahnpasta, Datteln', () => {
  const s = mit('Hummus', 'Zahnpasta', 'Datteln');
  const r = (id) => L.reihenfolge(s, L.artikelVon(s, id), {});
  assert.deepEqual(r('hummus'), ['lidl', 'rewe', 'andere']);
  assert.deepEqual(r('zahnpasta'), ['dm', 'rossmann', 'andere']);
  assert.deepEqual(r('datteln'), ['dm', 'lidl', 'rewe', 'andere']);
});

test('„Gibt\'s hier nicht“ wandert die Reihenfolge entlang und endet beim anderen Markt', () => {
  let s = mit('Hummus');
  const r = L.gibtsNicht(s, 'hummus', { ansicht: 'lidl', jetzt: T0 });
  assert.equal(r.ziel, 'rewe');
  s = L.anwenden(s, r.ops);
  assert.equal(planer(s, 'hummus'), 'rewe');
  assert.equal(L.artikelVon(s, 'hummus').stammladen, 'lidl');
  s = weg(s, 'hummus', 'rewe');
  assert.equal(planer(s, 'hummus'), 'andere');
  assert.equal(L.gibtsNicht(s, 'hummus', { ansicht: 'andere', jetzt: T0 }), null);
  assert.equal(L.gibtsNicht(s, 'hummus', { ansicht: 'alle', jetzt: T0 }), null);
});

test('„Gibt\'s hier nicht“ in der Gesamtansicht meint den geplanten Laden', () => {
  assert.equal(planer(weg(mit('Hummus'), 'hummus', 'alle'), 'hummus'), 'rewe');
});

test('bei REWE gedrückt, bevor man bei Lidl war: bleibt bei Lidl, verschwindet bei REWE', () => {
  const s = weg(mit('Hummus'), 'hummus', 'rewe');
  assert.equal(planer(s, 'hummus'), 'lidl');
  assert.deepEqual(L.ansicht(s, 'rewe', T0).vielleicht, []);
});

test('Rückgängig stellt „Gibt\'s hier nicht“ genau zurück', () => {
  const s = mit('Hummus');
  const r = L.gibtsNicht(s, 'hummus', { ansicht: 'lidl', jetzt: T0 });
  assert.deepEqual(L.kacheln(L.anwenden(L.anwenden(s, r.ops), r.zurueck), T0), L.kacheln(s, T0));
});

test('der Vermerk gilt drei Tage', () => {
  const s = weg(mit('Hummus'), 'hummus', 'lidl');
  assert.equal(planer(s, 'hummus', T0 + 3 * TAG - 1), 'rewe');
  assert.equal(planer(s, 'hummus', T0 + 3 * TAG), 'lidl');
});

test('Laden von Hand: dauerhaft oder nur diesmal', () => {
  let s = mit('Hummus');
  s = L.anwenden(s, L.setzeLaden(s, 'hummus', 'dm', true, T0));
  assert.equal(planer(s, 'hummus'), 'dm');
  assert.equal(L.artikelVon(s, 'hummus').stammladen, 'lidl');
  s = weg(s, 'hummus', 'dm');
  assert.equal(planer(s, 'hummus'), 'lidl');
  s = L.anwenden(s, L.setzeLaden(s, 'hummus', 'rewe', false, T0));
  assert.equal(planer(s, 'hummus'), 'rewe');
  assert.equal(L.artikelVon(s, 'hummus').stammladen, 'rewe');
  assert.equal(L.reihenfolge(s, L.artikelVon(s, 'hummus'), {}).join(), 'rewe,lidl,andere');
});

test('ein von Hand gewählter Laden gilt auch, wenn der Artikel dort als fehlend vermerkt war', () => {
  let s = weg(mit('Hummus'), 'hummus', 'lidl');
  s = L.anwenden(s, L.setzeLaden(s, 'hummus', 'lidl', false, T0 + 1));
  assert.equal(planer(s, 'hummus'), 'lidl');
});

test('Stammladen „Anderer Laden“ und „Egal wo“', () => {
  let s = mit('Hummus', 'Udon');
  s = L.anwenden(s, L.setzeLaden(s, 'hummus', 'andere', false, T0));
  s = L.anwenden(s, L.setzeLaden(s, 'udon', 'egal', false, T0));
  assert.deepEqual(L.reihenfolge(s, L.artikelVon(s, 'hummus'), {}), ['andere']);
  assert.equal(L.gibtsNicht(s, 'udon', { ansicht: 'lidl', jetzt: T0 }), null);
  for (const laden of ['lidl', 'dm', 'andere']) {
    assert.ok(L.ansicht(s, laden, T0).gruppen.some((g) => g.laden === 'egal' && g.kacheln[0].id === 'udon'), laden);
  }
});

test('unbekannter Artikel bei dm bekommt danach Rossmann', () => {
  let s = mit('Zauberbalsam');
  assert.equal(planer(s, 'zauberbalsam'), 'lidl');
  s = L.anwenden(s, L.setzeLaden(s, 'zauberbalsam', 'dm', false, T0));
  assert.equal(planer(weg(s, 'zauberbalsam', 'dm'), 'zauberbalsam'), 'rossmann');
});

test('Ansicht im Laden: eigene Artikel, darunter „Vielleicht auch hier“', () => {
  const s = mit('Hummus', 'Zahnpasta', 'Datteln', 'Reis');
  const ids = (l) => L.ansicht(s, l, T0).vielleicht.map((k) => k.id).sort();
  assert.deepEqual(ids('rewe'), ['datteln', 'hummus', 'reis']);
  assert.deepEqual(ids('rossmann'), ['zahnpasta']);
  assert.deepEqual(ids('lidl'), ['datteln']);
  assert.deepEqual(L.ansicht(s, 'alle', T0).gruppen.map((g) => g.laden), ['lidl', 'dm']);
  assert.deepEqual(L.zaehler(s, T0), { alle: 4, lidl: 2, rewe: 0, dm: 2, rossmann: 0, aldi: 0, asia: 0, baumarkt: 0, elektronik: 0, andere: 0, egal: 0 });
});

test('innerhalb des Ladens: Dringend zuerst, dann nach Kategorie', () => {
  let s = mit('Reis', 'Hummus', 'Gurke', 'Bier');
  s = L.anwenden(s, L.bearbeite(s, 'bier', { dringend: true }));
  assert.deepEqual(L.ansicht(s, 'lidl', T0).gruppen[0].kacheln.map((k) => k.id), ['bier', 'gurke', 'hummus', 'reis']);
});

test('Eintragen: leer geht nicht, doppelt auch nicht, Schreibweise egal', () => {
  const opt = { jetzt: T0, ich: 'laura', neueId };
  assert.equal(L.eintragen(leer(), '', opt), null);
  assert.equal(L.eintragen(leer(), '   ', opt), null);
  const s = mit('Müsli');
  const r = L.eintragen(s, 'muesli ', opt);
  assert.deepEqual({ schonDa: r.schonDa, ops: r.ops, id: r.id }, { schonDa: true, ops: [], id: 'muesli' });
  assert.equal(L.eintragen(leer(), '  rote   Paprika ', opt).ops[0].daten.name, 'rote Paprika');
});

test('Eintragen ändert den gelernten Stammladen nicht', () => {
  let s = mit('Hummus');
  s = L.anwenden(s, L.setzeLaden(s, 'hummus', 'rewe', false, T0));
  s = L.anwenden(s, L.vonDerListe(s, 'hummus'));
  s = rein(s, 'Hummus');
  assert.equal(planer(s, 'hummus'), 'rewe');
});

test('Listeneintrag ohne Artikel: Kachel mit Kennung, kein Absturz', () => {
  const s = { ...leer(), liste: { x: { artikel: 'geheimzutat', seit: T0 } } };
  const k = kachel(s, 'geheimzutat');
  assert.equal(k.name, 'geheimzutat');
  assert.equal(k.laden, 'lidl');
  assert.ok(L.abhaken(s, 'geheimzutat', { ansicht: 'lidl', jetzt: T0, ich: 'laura' }).ops.length);
});

test('Abhaken und Rückgängig', () => {
  const s = mit('Hummus');
  const r = L.abhaken(s, 'hummus', { ansicht: 'alle', jetzt: T0, ich: 'laura' });
  const danach = L.anwenden(s, r.ops);
  assert.deepEqual(L.kacheln(danach, T0), []);
  const [kauf] = Object.values(danach.kaeufe);
  assert.deepEqual(kauf, { liste: 'zuhause', artikel: 'hummus', laden: 'lidl', sicher: false, am: T0, von: 'laura' });
  assert.deepEqual(L.anwenden(danach, r.zurueck), s);
});

test('gleichzeitig: beide haken ab, ein Kauf', () => {
  const s = mit('Hummus');
  const a = L.abhaken(s, 'hummus', { ansicht: 'lidl', jetzt: T0, ich: 'cedrik' });
  const b = L.abhaken(s, 'hummus', { ansicht: 'lidl', jetzt: T0 + 5, ich: 'laura' });
  const e = L.anwenden(L.anwenden(s, a.ops), b.ops);
  assert.equal(Object.keys(e.kaeufe).length, 1);
  assert.deepEqual(e.liste, {});
});

test('gleichzeitig: spätes Abhaken ohne Netz löscht keinen neuen Eintrag', () => {
  const s = mit('Hummus');
  const spaet = L.abhaken(s, 'hummus', { ansicht: 'lidl', jetzt: T0, ich: 'cedrik' });
  let server = L.anwenden(s, L.abhaken(s, 'hummus', { ansicht: 'lidl', jetzt: T0, ich: 'laura' }).ops);
  server = rein(server, 'Hummus');
  server = L.anwenden(server, spaet.ops);
  assert.ok(kachel(server, 'hummus'));
});

test('gleichzeitig: zwei Einträge desselben Artikels sind eine Kachel und ein Kauf', () => {
  const s = mit('Hummus');
  const eins = Object.values(s.liste)[0];
  const doppelt = { ...s, liste: { b: { ...eins, notiz: '2' }, a: { ...eins, notiz: 'Paprika', dringend: true } } };
  const k = L.kacheln(doppelt, T0);
  assert.equal(k.length, 1);
  assert.deepEqual(k[0].eintragIds, ['a', 'b']);
  assert.equal(k[0].notiz, 'Paprika, 2');
  assert.equal(k[0].dringend, true);
  const danach = L.anwenden(doppelt, L.abhaken(doppelt, 'hummus', { ansicht: 'lidl', jetzt: T0, ich: 'laura' }).ops);
  assert.deepEqual(Object.keys(danach.kaeufe), ['a']);
  assert.deepEqual(danach.liste, {});
});

test('gleichzeitig: Bearbeiten legt Abgehaktes nicht wieder an', () => {
  const s = mit('Hummus');
  const spaet = L.bearbeite(s, 'hummus', { notiz: '2' });
  const e = L.anwenden(L.anwenden(s, L.abhaken(s, 'hummus', { ansicht: 'lidl', jetzt: T0, ich: 'laura' }).ops), spaet);
  assert.deepEqual(e.liste, {});
});

test('Lernen: nach zwei Käufen im selben anderen Laden wird gefragt', () => {
  let s = kaufe(leer(), 'Hummus', 'rewe', T0);
  assert.equal(L.lernfrage(s, 'hummus'), null);
  s = kaufe(s, 'Hummus', 'rewe', T0 + TAG);
  assert.equal(L.lernfrage(s, 'hummus'), 'rewe');
  const ja = L.anwenden(s, L.lernantwort(s, 'hummus', 'rewe', true, T0 + TAG));
  assert.equal(L.artikelVon(ja, 'hummus').stammladen, 'rewe');
  assert.equal(L.lernfrage(ja, 'hummus'), null);
  let nein = L.anwenden(s, L.lernantwort(s, 'hummus', 'rewe', false, T0 + TAG));
  assert.equal(L.artikelVon(nein, 'hummus').stammladen, 'lidl');
  nein = kaufe(nein, 'Hummus', 'rewe', T0 + 2 * TAG);
  assert.equal(L.lernfrage(nein, 'hummus'), null);
  assert.equal(L.lernfrage(kaufe(nein, 'Hummus', 'rewe', T0 + 3 * TAG), 'hummus'), 'rewe');
});

test('Lernen: Stammladen setzt zurück, „Alle“ zählt nicht, verschiedene Läden zählen nicht', () => {
  let s = kaufe(kaufe(kaufe(leer(), 'Hummus', 'rewe', T0), 'Hummus', 'lidl', T0 + 1), 'Hummus', 'rewe', T0 + 2);
  assert.equal(L.lernfrage(s, 'hummus'), null);
  s = kaufe(kaufe(kaufe(leer(), 'Hummus', 'rewe', T0), 'Hummus', 'alle', T0 + 1), 'Hummus', 'rewe', T0 + 2);
  assert.equal(L.lernfrage(s, 'hummus'), 'rewe');
  s = kaufe(kaufe(leer(), 'Hummus', 'rewe', T0), 'Hummus', 'dm', T0 + 1);
  assert.equal(L.lernfrage(s, 'hummus'), null);
});

test('Lernen: „Egal wo“ lernt nichts', () => {
  let s = mit('Udon');
  s = L.anwenden(s, L.setzeLaden(s, 'udon', 'egal', false, T0 - 1));
  s = L.anwenden(s, L.vonDerListe(s, 'udon'));
  s = kaufe(kaufe(s, 'Udon', 'rewe', T0), 'Udon', 'rewe', T0 + 1);
  assert.equal(L.lernfrage(s, 'udon'), null);
});

test('erkannter Laden: nur meine Käufe, 45 Minuten, nicht „Egal wo“', () => {
  let s = kaufe(leer(), 'Hummus', 'alle', T0, 'cedrik');
  assert.equal(L.standort(s, 'cedrik', T0 + 44 * MIN), 'lidl');
  assert.equal(L.standort(s, 'cedrik', T0 + 45 * MIN), null);
  assert.equal(L.standort(s, 'laura', T0), null);
  s = kaufe(s, 'Zahnpasta', 'alle', T0 + 5 * MIN, 'laura');
  assert.equal(L.standort(s, 'cedrik', T0 + 6 * MIN), 'lidl');
  assert.equal(L.standort(s, 'laura', T0 + 6 * MIN), 'dm');
  s = kaufe(s, 'Quatsch', 'andere', T0 + 7 * MIN, 'cedrik');
  assert.equal(L.standort(s, 'cedrik', T0 + 8 * MIN), 'lidl');
});

test('Händler-App von Hand gewählt: gilt bis zum nächsten eigenen Abhaken, höchstens 45 Minuten', () => {
  const kauf = (id, von, laden, am) => ({ [id]: { artikel: 'brot', von, laden, am } });
  const s = { ...leer(), kaeufe: { ...kauf('a', 'cedrik', 'dm', T0), ...kauf('b', 'laura', 'lidl', T0 + 3 * MIN) } };
  const wahl = { laden: 'rossmann', am: T0 + 2 * MIN };
  assert.equal(L.appLaden(s, 'cedrik', T0 + 1 * MIN, null), 'dm');
  assert.equal(L.appLaden(s, 'cedrik', T0 + 4 * MIN, wahl), 'rossmann'); // Lauras Kauf danach zählt nicht
  assert.equal(L.appLaden(s, 'cedrik', T0 + 46 * MIN, wahl), 'rossmann');
  assert.equal(L.appLaden(s, 'cedrik', T0 + 47 * MIN, wahl), null);
  const danach = { ...s, kaeufe: { ...s.kaeufe, ...kauf('c', 'cedrik', 'rewe', T0 + 5 * MIN) } };
  assert.equal(L.appLaden(danach, 'cedrik', T0 + 6 * MIN, wahl), 'rewe');
});

test('Vorschläge: fällig nach üblichem Abstand, dann häufig, nie was auf der Liste steht oder gerade gekauft ist', () => {
  let s = leer();
  for (const t of [0, 7, 14]) s = kaufe(s, 'Hummus', 'lidl', T0 + t * TAG);
  for (const t of [0, 1, 2, 3, 4]) s = kaufe(s, 'Bier', 'lidl', T0 + (t * 30) * TAG / 10);
  const am = (t) => L.vorschlaege(s, T0 + t * TAG).map((v) => v.name);
  assert.equal(am(21)[0], 'Bier');
  assert.ok(am(21).includes('Hummus'));
  assert.ok(!am(15).includes('Hummus'));
  assert.ok(!L.vorschlaege(rein(s, 'Hummus'), T0 + 21 * TAG).some((v) => v.name === 'Hummus'));
  assert.ok(L.vorschlaege(s, T0 + 21 * TAG).length <= 8);
  assert.equal(L.vorschlaege(leer(), T0).length, 8);
});

test('Suche: eigene Artikel zuerst, Wortanfang vor Wortmitte, ohne Doppelte', () => {
  const s = mit('Tomatenbrot');
  const namen = L.suche(s, 'toma').map((t) => t.name);
  assert.equal(namen[0], 'Tomatenbrot');
  assert.ok(namen.indexOf('Tomaten') < namen.indexOf('Passierte Tomaten'));
  assert.equal(new Set(namen).size, namen.length);
  assert.ok(namen.length <= 8);
  assert.deepEqual(L.suche(s, '  '), []);
  assert.equal(L.suche(s, 'müs')[0].name, 'Müsli');
});

test('Zuletzt gekauft: neueste zuerst, jeder Artikel einmal, nicht was wieder auf der Liste steht', () => {
  let s = kaufe(kaufe(kaufe(leer(), 'Hummus', 'lidl', T0), 'Udon', 'lidl', T0 + 1), 'Hummus', 'lidl', T0 + 2);
  assert.deepEqual(L.zuletzt(s).map((k) => k.id), ['hummus', 'udon']);
  assert.deepEqual(L.zuletzt(rein(s, 'Udon')).map((k) => k.id), ['hummus']);
});

test('Artikel löschen, Kategorie ändern', () => {
  let s = mit('Zauberbalsam');
  s = L.anwenden(s, L.setzeKategorie(s, 'zauberbalsam', 'Drogerie'));
  assert.equal(kachel(s, 'zauberbalsam').kategorie, 'Drogerie');
  s = L.anwenden(s, L.loescheArtikel(s, 'zauberbalsam'));
  assert.deepEqual(s, leer());
});

test('anwenden verändert den alten Stand nicht', () => {
  const s = mit('Hummus'), kopie = structuredClone(s);
  L.anwenden(s, L.abhaken(s, 'hummus', { ansicht: 'lidl', jetzt: T0, ich: 'laura' }).ops);
  assert.deepEqual(s, kopie);
});

test('Unbekanntes in einer Laden-Ansicht eingetragen gehört in diesen Laden, Bekanntes nicht', () => {
  let s = rein(leer(), 'Zauberbalsam', { ansicht: 'dm' });
  assert.equal(planer(s, 'zauberbalsam'), 'dm');
  s = rein(s, 'Hummus', { ansicht: 'dm' });
  assert.equal(planer(s, 'hummus'), 'lidl');
  assert.equal(planer(rein(leer(), 'Zauberbalsam', { ansicht: 'alle' }), 'zauberbalsam'), 'lidl');
});

test('Menge in der Notiz: setzen, ersetzen, wegnehmen, Text bleibt', () => {
  assert.equal(L.mitMenge('', 2), '2');
  assert.equal(L.mitMenge('2', 3), '3');
  assert.equal(L.mitMenge('2', 2), '');
  assert.equal(L.mitMenge('Paprika', 2), '2 Paprika');
  assert.equal(L.mitMenge('2 Paprika', 1), '1 Paprika');
  assert.equal(L.mitMenge('2 Paprika', 2), 'Paprika');
  assert.equal(L.mitMenge('500 g', 2), '2 × 500 g');
});

test('gleichzeitig: zwei „Gibt\'s hier nicht“ in verschiedenen Läden bleiben beide erhalten', () => {
  const s = mit('Hummus');
  const a = L.gibtsNicht(s, 'hummus', { ansicht: 'lidl', jetzt: T0 }), b = L.gibtsNicht(s, 'hummus', { ansicht: 'rewe', jetzt: T0 });
  assert.equal(planer(L.anwenden(L.anwenden(s, a.ops), b.ops), 'hummus'), 'andere');
});

test('gleichzeitig: spätes Anlegen überschreibt den schon geänderten Artikel nicht', () => {
  const spaet = L.eintragen(leer(), 'Zauberbalsam', { jetzt: T0, ich: 'laura', neueId, ansicht: 'alle' });
  let s = mit('Zauberbalsam');
  s = L.anwenden(s, L.setzeLaden(s, 'zauberbalsam', 'dm', false, T0));
  assert.equal(planer(L.anwenden(s, spaet.ops), 'zauberbalsam'), 'dm');
});

test('Laden wählen wirkt auch, wenn der Artikel noch nicht angekommen ist', () => {
  const s = { ...leer(), liste: { x: { artikel: 'geheimzutat', seit: T0 } } };
  assert.equal(planer(L.anwenden(s, L.setzeLaden(s, 'geheimzutat', 'dm', false, T0)), 'geheimzutat'), 'dm');
});

test('Artikel gehen einzeln durch: „merge“ legt an, „update“ nur an Vorhandenem', () => {
  const s = mit('Hummus');
  for (const op of [...L.setzeLaden(s, 'hummus', 'dm', false, T0), ...L.lernantwort(s, 'hummus', 'dm', true, T0), ...L.setzeKategorie(s, 'hummus', 'Vorrat')]) {
    assert.equal(op.typ, op.sammlung === 'artikel' ? 'merge' : 'update');
    if (op.typ === 'merge') assert.equal(op.daten.name, 'Hummus');
  }
});

test('„Nur diesmal“ nachträglich: der alte Stammladen kommt zurück', () => {
  let s = mit('Hummus');
  const vorher = L.artikelVon(s, 'hummus').stammladen;
  s = L.anwenden(s, L.setzeLaden(s, 'hummus', 'dm', false, T0));
  s = L.anwenden(s, L.schalteNurDiesmal(s, 'hummus', true, vorher, T0));
  assert.equal(L.artikelVon(s, 'hummus').stammladen, 'lidl');
  assert.equal(planer(s, 'hummus'), 'dm');
  s = L.anwenden(s, L.schalteNurDiesmal(s, 'hummus', false, vorher, T0));
  assert.equal(L.artikelVon(s, 'hummus').stammladen, 'dm');
  assert.equal(kachel(s, 'hummus').nurDiesmal, null);
  assert.deepEqual(L.schalteNurDiesmal(mit('Hummus'), 'hummus', true, 'lidl', T0), []);
});

test('Menge: „2x“ und Wörter mit Umlaut', () => {
  assert.equal(L.mitMenge('2x', 3), '3');
  assert.equal(L.mitMenge('2 Möhren', 3), '3 Möhren');
  assert.equal(L.mitMenge('2x Möhren', 3), '3 Möhren');
  assert.equal(L.mitMenge('500  g', 2), '2 × 500 g');
  assert.equal(L.mitMenge('2 × 500 g', 3), '3 × 500 g');
  assert.equal(L.mengeVon('2 Paprika'), 2);
  assert.equal(L.mengeVon('500 g'), null);
  assert.equal(L.mengeVon(''), null);
});

test('Listen: Urlaub und Zuhause bleiben getrennt', () => {
  let s = mit('Hummus');
  const neu = L.neueListe(s, ' Urlaub ', { jetzt: T0, neueId });
  s = L.anwenden(s, neu.ops);
  s = L.anwenden(s, L.eintragen(L.nurListe(s, neu.id), 'Sonnencreme', { jetzt: T0, ich: 'laura', neueId, ansicht: 'alle', liste: neu.id }).ops);
  s = L.anwenden(s, L.eintragen(L.nurListe(s, neu.id), 'Hummus', { jetzt: T0, ich: 'laura', neueId, ansicht: 'alle', liste: neu.id }).ops);
  assert.deepEqual(L.listen(s).map((l) => [l.id, l.name, l.anzahl]), [['zuhause', 'Zuhause', 1], [neu.id, 'Urlaub', 2]]);
  const urlaub = L.nurListe(s, neu.id);
  s = L.anwenden(s, L.abhaken(urlaub, 'hummus', { ansicht: 'alle', jetzt: T0, ich: 'laura' }).ops);
  assert.deepEqual(L.kacheln(L.nurListe(s, 'zuhause'), T0).map((k) => k.id), ['hummus']);
  assert.deepEqual(L.zuletzt(L.nurListe(s, 'zuhause')), []);
  assert.deepEqual(L.zuletzt(L.nurListe(s, neu.id)).map((a) => a.id), ['hummus']);
  assert.equal(L.standort(L.nurListe(s, 'zuhause'), 'laura', T0), null);
});

test('Listen: gleicher Name öffnet die vorhandene, leerer Name nichts, Löschen räumt auf', () => {
  let s = mit('Hummus');
  assert.equal(L.neueListe(s, '  ', { jetzt: T0, neueId }), null);
  assert.deepEqual(L.neueListe(s, 'zuhause', { jetzt: T0, neueId }), { ops: [], id: 'zuhause' });
  const neu = L.neueListe(s, 'Urlaub', { jetzt: T0, neueId });
  s = L.anwenden(s, neu.ops);
  assert.deepEqual(L.neueListe(s, 'urlaub', { jetzt: T0, neueId }), { ops: [], id: neu.id });
  s = L.anwenden(s, L.eintragen(L.nurListe(s, neu.id), 'Reisepass', { jetzt: T0, ich: 'laura', neueId, liste: neu.id }).ops);
  s = L.anwenden(s, L.loescheListe(s, neu.id));
  assert.deepEqual(L.listen(s).map((l) => l.id), ['zuhause']);
  assert.equal(Object.keys(s.liste).length, 1);
  assert.deepEqual(L.loescheListe(s, 'zuhause'), []);
});

test('Listen: außerhalb von Zuhause nach Kategorie geordnet, ohne Lebensmittel-Vorschläge', () => {
  const s = mit('Reisepass', 'Gurke', 'Sonnencreme');
  assert.deepEqual(L.nachKategorie(s, T0).map((g) => g.kategorie), ['Obst und Gemüse', 'Drogerie', 'Reise']);
  assert.deepEqual(L.vorschlaege(leer(), T0, { anfang: false }), []);
});

test('Baumarkt: fehlt dort etwas, geht es nicht zu Lidl', () => {
  const s = mit('Dübel');
  assert.equal(planer(s, 'duebel'), 'baumarkt');
  assert.equal(planer(weg(s, 'duebel', 'baumarkt'), 'duebel'), 'andere');
  assert.deepEqual(kachel(s, 'duebel').auchIn, ['andere']);
});

test('„Angebot“ und „Wenn’s passt“ stehen auf der Kachel', () => {
  let s = mit('Hummus');
  assert.equal(kachel(s, 'hummus').angebot, false);
  s = L.anwenden(s, L.bearbeite(s, 'hummus', { angebot: true, wennspasst: true }));
  assert.equal(kachel(s, 'hummus').angebot, true);
  assert.equal(kachel(s, 'hummus').wennspasst, true);
});

test('„Wenn’s passt“ steht am Ende, „Dringend“ vorn', () => {
  let s = mit('Gurke', 'Hummus', 'Reis');
  const lidl = () => L.ansicht(s, 'lidl', T0).gruppen[0].kacheln.map((k) => k.id), setze = (id, d) => { s = L.anwenden(s, L.bearbeite(s, id, d)); };
  const vorher = lidl(), [erste, zweite, letzte] = vorher;
  setze(erste, { wennspasst: true });
  assert.deepEqual(lidl(), [zweite, letzte, erste]);
  assert.equal(L.ohneGruppen(s, T0).at(-1).id, erste);
  setze(erste, { dringend: true }); // Beides zugleich widerspricht sich: Das Neue gilt
  assert.deepEqual(lidl(), vorher);
  assert.equal(kachel(s, erste).wennspasst, false);
  setze(erste, { wennspasst: true });
  assert.equal(kachel(s, erste).dringend, false);
  assert.deepEqual(lidl(), [zweite, letzte, erste]);
  setze(erste, { wennspasst: false });
  assert.deepEqual(lidl(), vorher);
});

test('„Wenn’s passt“ von Hand nach vorn gezogen bleibt dort, bis man es neu wählt', () => {
  let s = mit('Gurke', 'Hummus', 'Reis');
  const lidl = () => L.ansicht(s, 'lidl', T0).gruppen[0].kacheln.map((k) => k.id);
  const [a, b, c] = lidl();
  s = L.anwenden(s, L.bearbeite(s, a, { wennspasst: true }));
  const r = L.verschiebe(s, a, { reihe: [b, a, c], laden: 'lidl', jetzt: T0 }), davor = s;
  s = L.anwenden(s, r.ops);
  assert.deepEqual(lidl(), [b, a, c]);
  assert.deepEqual(L.ansicht(L.anwenden(s, r.zurueck), 'lidl', T0).gruppen[0].kacheln.map((k) => k.id), [b, c, a]);
  s = L.anwenden(s, L.bearbeite(s, a, { wennspasst: true }));
  assert.deepEqual(lidl(), [b, c, a]);
  // Ganz hinten abgelegt gehört es weiter ans Ende: Neues kommt davor.
  s = L.anwenden(davor, L.verschiebe(davor, a, { reihe: [b, c, a], laden: 'lidl', jetzt: T0 }).ops);
  assert.equal(Object.values(s.liste).some((e) => e.platziert), false);
  assert.deepEqual(lidl(), [b, c, a]);
});

test('Details an- und abwählen, die Menge bleibt', () => {
  assert.equal(L.mitDetail('', 'alkoholfrei'), 'alkoholfrei');
  assert.equal(L.mitDetail('2', 'alkoholfrei'), '2 alkoholfrei');
  assert.equal(L.mitDetail('2 alkoholfrei', 'Kasten'), '2 alkoholfrei, Kasten');
  assert.equal(L.mitDetail('2 alkoholfrei, Kasten', 'alkoholfrei'), '2 Kasten');
  assert.equal(L.mitDetail('2 Kasten', 'Kasten'), '2');
  assert.equal(L.mitDetail('2', '500 g'), '2 × 500 g');
  assert.equal(L.mitDetail('2 × 500 g', '500 g'), '2');
  assert.equal(L.hatDetail('2 alkoholfrei, Kasten', 'Kasten'), true);
  assert.equal(L.hatDetail('2 alkoholfrei', 'Kasten'), false);
});

test('Stöbern: eigene Artikel stehen mit in ihrer Kategorie', () => {
  let s = mit('Zauberbalsam');
  s = L.anwenden(s, L.setzeKategorie(s, 'zauberbalsam', 'Drogerie'));
  const ids = L.artikelIn(s, 'Drogerie').map((a) => a.id);
  assert.ok(ids.includes('zauberbalsam') && ids.includes('zahnpasta'));
  assert.equal(new Set(ids).size, ids.length);
});

test('Zuletzt verwendet: nur der Artikel, ohne die Angaben vom letzten Mal. Rückgängig bringt sie zurück', () => {
  let s = mit('Linsen');
  s = L.anwenden(s, L.bearbeite(s, 'linsen', { notiz: 'rote' }));
  const r = L.abhaken(s, 'linsen', { ansicht: 'alle', jetzt: T0, ich: 'laura' });
  s = L.anwenden(s, r.ops);
  assert.ok(Object.values(s.kaeufe).every((k) => !('notiz' in k)));
  assert.equal(kachel(L.anwenden(s, r.zurueck), 'linsen').notiz, 'rote');
  // Käufe von früher tragen die Notiz noch. Auch die zählt nicht mehr.
  s = L.anwenden(s, [{ typ: 'update', sammlung: 'kaeufe', id: Object.keys(s.kaeufe)[0], daten: { notiz: 'rote' } }]);
  const [a] = L.zuletzt(s);
  assert.equal(a.notiz, undefined);
  s = L.anwenden(s, L.eintragen(s, a.name, { jetzt: T0, ich: 'laura', neueId, ansicht: 'alle' }).ops);
  assert.equal(kachel(s, 'linsen').notiz, '');
});

test('Eintragen: Einzahl, Mehrzahl und andere Namen ergeben eine Kachel', () => {
  const s = mit('Gurken', 'Gurke', 'Apfel', 'Äpfel', 'Karotten', 'Möhre', 'Mundkuss', 'Mundküsse');
  assert.deepEqual(L.kacheln(s, T0).map((k) => k.name).sort(), ['Gurke', 'Mundkuss', 'Möhren', 'Äpfel'].sort());
});

test('Symbol von Hand bleibt am Artikel, auch beim nächsten Eintragen', () => {
  let s = mit('Mundkuss');
  s = L.anwenden(s, L.setzeSymbol(s, 'mundkuss', '🧁'));
  s = L.anwenden(s, L.abhaken(s, 'mundkuss', { ansicht: 'lidl', jetzt: T0, ich: 'cedrik' }).ops);
  s = rein(s, 'mundkuss');
  assert.equal(kachel(s, 'mundkuss').symbol, '🧁');
  s = L.anwenden(s, L.setzeSymbol(s, 'mundkuss', ''));
  assert.equal(kachel(s, 'mundkuss').symbol, '');
});

const benenne = (s, id, name) => { const r = L.benenneUm(s, id, name); return [L.anwenden(s, r.ops), r.id]; };

test('Umbenennen: eigener Artikel zieht mit Symbol, Laden, Notiz und Käufen um, in allen Listen', () => {
  let s = kaufe(leer(), 'Munkuss', 'rewe', T0 - TAG);
  s = rein(rein(s, 'Munkuss', { notiz: '2' }), 'Munkuss', { liste: 'urlaub' });
  s = rein(L.nurListe(s, 'urlaub'), 'Munkuss', { liste: 'urlaub' }) && { ...s, liste: { ...s.liste, x: { ...Object.values(s.liste)[0], liste: 'urlaub' } } };
  s = L.anwenden(s, [...L.setzeSymbol(s, 'munkuss', '🧁'), ...L.setzeLaden(s, 'munkuss', 'rewe', false, T0)]);
  const [t, id] = benenne(s, 'munkuss', ' Mundkuss ');
  assert.equal(id, 'mundkuss');
  assert.equal(t.artikel.munkuss, undefined);
  assert.ok(Object.values(t.liste).every((e) => e.artikel === 'mundkuss') && Object.keys(t.liste).length === 2);
  assert.ok(Object.values(t.kaeufe).every((k) => k.artikel === 'mundkuss'));
  assert.deepEqual([kachel(t, id).name, kachel(t, id).symbol, kachel(t, id).stammladen, kachel(t, id).notiz], ['Mundkuss', '🧁', 'rewe', '2']);
});

test('Umbenennen: derselbe Artikel bekommt nur eine andere Aufschrift und wird weiter gefunden', () => {
  const [s, id] = benenne(mit('Möhren'), 'moehren', 'Karotten');
  assert.equal(id, 'moehren');
  assert.equal(kachel(s, id).name, 'Karotten');
  for (const n of ['Karotten', 'Möhren', 'Möhre']) assert.equal(L.eintragen(s, n, { jetzt: T0, ich: 'laura', neueId }).schonDa, true, n);
});

test('Umbenennen: ein Artikel der Liste bleibt daneben bestehen', () => {
  const [s, id] = benenne(mit('Hummus'), 'hummus', 'Lieblingsdip');
  assert.equal(id, 'lieblingsdip');
  assert.deepEqual([kachel(s, id).symbol, kachel(s, id).kategorie], ['bild:hummus', 'Kühlregal']);
  assert.equal(L.artikelVon(s, 'hummus').name, 'Hummus');
  assert.ok(L.artikelIn(s, 'Kühlregal').some((a) => a.id === 'hummus'));
});

test('Umbenennen auf einen vorhandenen Artikel legt beide zusammen', () => {
  let s = mit('Gurkke', 'Gurke');
  s = L.anwenden(s, L.setzeSymbol(s, 'gurke', '🥗'));
  const [t] = benenne(s, 'gurkke', 'Gurken');
  assert.deepEqual(L.kacheln(t, T0).map((k) => [k.name, k.symbol]), [['Gurke', '🥗']]);
});

test('Umbenennen: leer oder unverändert tut nichts', () => {
  const s = mit('Hummus');
  for (const n of ['', '  ', 'Hummus', '🍞']) assert.deepEqual(L.benenneUm(s, 'hummus', n), { ops: [], id: 'hummus' }, n);
});

test('Suche findet andere Namen und zeigt, warum', () => {
  assert.deepEqual([L.suche(leer(), 'Karot')[0].name, L.suche(leer(), 'Karot')[0].auch], ['Möhren', 'Karotten']);
  assert.deepEqual([L.suche(leer(), 'Gurken')[0].name, L.suche(leer(), 'Gurken')[0].auch], ['Gurke', undefined]);
});

const reiheVon = (s, laden) => L.ansicht(s, laden, T0).gruppen.find((g) => g.laden === laden)?.kacheln.map((k) => k.id) || [];
const ziehe = (s, id, laden, vor) => {
  const reihe = reiheVon(s, laden).filter((x) => x !== id);
  reihe.splice(vor === null ? reihe.length : reihe.indexOf(vor), 0, id);
  const r = L.verschiebe(s, id, { reihe, laden, jetzt: T0 });
  return { neu: L.anwenden(s, r.ops), zurueck: (x) => L.anwenden(x, r.zurueck), reihe };
};

test('Verschieben: jede Kachel landet an jeder Stelle genau da, wo sie abgelegt wird', () => {
  const s = mit('Gurke', 'Gurkensalat', 'Hummus', 'Reis', 'Eis', 'Bier');
  for (const id of reiheVon(s, 'lidl')) for (const vor of [...reiheVon(s, 'lidl').filter((x) => x !== id), null]) {
    const { neu, reihe, zurueck } = ziehe(s, id, 'lidl', vor);
    assert.deepEqual(reiheVon(neu, 'lidl'), reihe, `${id} vor ${vor}`);
    assert.deepEqual(reiheVon(zurueck(neu), 'lidl'), reiheVon(s, 'lidl'));
  }
});

test('Verschieben: hundertmal an dieselbe Stelle bleibt genau', () => {
  let s = mit('Gurke', 'Hummus', 'Reis');
  for (let i = 0; i < 100; i++) { const id = i % 2 ? 'hummus' : 'gurke', r = ziehe(s, id, 'lidl', 'reis'); s = r.neu; assert.deepEqual(reiheVon(s, 'lidl'), r.reihe, String(i)); }
});

test('Verschieben: der Platz gilt auch beim nächsten Einkauf', () => {
  let s = ziehe(mit('Gurke', 'Hummus', 'Reis'), 'reis', 'lidl', 'gurke').neu;
  s = rein(L.anwenden(s, L.abhaken(s, 'reis', { ansicht: 'lidl', jetzt: T0, ich: 'laura' }).ops), 'Reis');
  assert.deepEqual(reiheVon(s, 'lidl'), ['reis', 'gurke', 'hummus']);
});

test('Verschieben in einen anderen Laden: Stammladen, Platz und alles wieder zurück', () => {
  const s = weg(mit('Hummus', 'Udon', 'Tempeh'), 'hummus', 'rewe') || mit('Hummus', 'Udon', 'Tempeh');
  const { neu, zurueck, reihe } = ziehe(s, 'hummus', 'rewe', 'udon');
  assert.deepEqual(reiheVon(neu, 'rewe'), reihe);
  assert.equal(L.artikelVon(neu, 'hummus').stammladen, 'rewe');
  assert.deepEqual([planer(zurueck(neu), 'hummus'), L.artikelVon(zurueck(neu), 'hummus').stammladen], ['lidl', 'lidl']);
  // auf den Namen des Ladens gezogen: ohne bestimmte Stelle
  assert.equal(planer(L.anwenden(s, L.verschiebe(s, 'hummus', { laden: 'baumarkt', jetzt: T0 }).ops), 'hummus'), 'baumarkt');
});

test('Verschieben: Dringendes bleibt vorn, bis man es selbst nach hinten zieht', () => {
  let s = mit('Gurke', 'Hummus', 'Reis');
  s = L.anwenden(s, L.bearbeite(s, 'reis', { dringend: true }));
  assert.deepEqual(reiheVon(s, 'lidl'), ['reis', 'gurke', 'hummus']);
  s = ziehe(s, 'reis', 'lidl', 'hummus').neu;
  assert.deepEqual(reiheVon(s, 'lidl'), ['gurke', 'reis', 'hummus']);
  s = L.anwenden(L.anwenden(s, L.bearbeite(s, 'reis', { dringend: false })), L.bearbeite(s, 'reis', { dringend: true }));
  assert.deepEqual(reiheVon(s, 'lidl'), ['reis', 'gurke', 'hummus']);
});

test('Ohne Gruppen: alles nach Kategorie, Dringendes vorn, Ziehen ändert weder Laden noch die Reihenfolge im Laden', () => {
  let s = mit('Hummus', 'Zahnpasta', 'Gurke', 'Reis');
  const alle = (x) => L.ohneGruppen(x, T0).map((k) => k.id);
  assert.deepEqual(alle(s), ['gurke', 'hummus', 'reis', 'zahnpasta']);
  const r = L.verschiebe(s, 'zahnpasta', { reihe: ['gurke', 'zahnpasta', 'hummus', 'reis'], jetzt: T0 }), neu = L.anwenden(s, r.ops);
  assert.deepEqual(alle(neu), ['gurke', 'zahnpasta', 'hummus', 'reis']);
  assert.equal(planer(neu, 'zahnpasta'), 'dm');
  assert.deepEqual(reiheVon(neu, 'lidl'), reiheVon(s, 'lidl'));
  assert.deepEqual(alle(L.anwenden(s, L.bearbeite(s, 'reis', { dringend: true }))), ['reis', 'gurke', 'hummus', 'zahnpasta']);
});

test('Verschieben in Listen ohne Läden wechselt die Kategorie', () => {
  let s = L.nurListe(rein(rein(leer(), 'Dübel', { liste: 'bau' }), 'Klebefix', { liste: 'bau' }), 'bau');
  const r = L.verschiebe(s, 'klebefix', { reihe: ['klebefix', 'duebel'], kategorie: 'Baumarkt', liste: 'bau', jetzt: T0 });
  assert.deepEqual(L.nachKategorie(L.anwenden(s, r.ops), T0, 'bau').map((g) => [g.kategorie, g.kacheln.map((k) => k.id)]), [['Baumarkt', ['klebefix', 'duebel']]]);
  assert.equal(kachel(L.anwenden(L.anwenden(s, r.ops), r.zurueck), 'klebefix').kategorie, 'Sonstiges');
});

test('verschachtelt: Punkte werden zu Unterfeldern, wie Firestore sie beim Zusammenführen braucht', () => {
  assert.deepEqual(L.verschachtelt({ name: 'Reis', 'platz.lidl': 3, 'platz.rewe': null }), { name: 'Reis', platz: { lidl: 3, rewe: null } });
});

test('zerlege: Mengen vorn, hinten, mit Einheit, als Wort, mehrere mit Komma', () => {
  const z = (t, s = leer()) => L.zerlege(s, t).map((x) => (x.notiz ? `${x.name}|${x.notiz}` : x.name));
  const soll = {
    '2 Gurken': ['Gurken|2'], '3x Hafermilch': ['Hafermilch|3'], '3 x Hafermilch': ['Hafermilch|3'], 'Gurken 2': ['Gurken|2'], 'Hafermilch 2x': ['Hafermilch|2'], '500 g Hackfleisch': ['Hackfleisch|500 g'], '500g Mehl': ['Mehl|500 g'], 'Mehl 500 g': ['Mehl|500 g'],
    '1,5 l Milch': ['Milch|1,5 l'], '2 x 500 g Nudeln': ['Nudeln|2 × 500 g'], 'zwei Bananen': ['Bananen|2'], 'Eine Gurke': ['Gurke'], '2 Packungen Tofu': ['Tofu|2 Packungen'], '2 große Gläser': ['große Gläser|2'],
    'Brot, Butter, Eier': ['Brot', 'Butter', 'Eier'], 'Brot,2 Gurken; 500 g Mehl,': ['Brot', 'Gurken|2', 'Mehl|500 g'],
    'Vitamin B12': ['Vitamin B12'], 'Milch 1,5%': ['Milch 1,5%'], '7up': ['7up'], 'Typ 405': ['Typ 405'], 'Eintopf': ['Eintopf'], 'Glasreiniger': ['Glasreiniger'], '2 Liter Wasser': ['Wasser|2 Liter'], '3 Lauch': ['Lauch|3'], '2 Grüntee': ['Grüntee|2'], '': [], ' , ': [],
  };
  for (const [t, erwartet] of Object.entries(soll)) assert.deepEqual(z(t), erwartet, t);
  assert.deepEqual(z('3 Wetter Taft', { ...leer(), artikel: { '3-wetter-taft': { name: '3 Wetter Taft' } } }), ['3 Wetter Taft']);
});

test('Eintragen mit Menge: neu als Notiz, schon da ändert nur die Menge', () => {
  let s = leer();
  const r = L.eintragen(s, 'Gurken', { jetzt: T0, ich: 'laura', neueId, notiz: '2' });
  s = L.anwenden(s, r.ops); assert.equal(kachel(s, 'gurke').notiz, '2');
  const trage = (notiz) => { const x = L.eintragen(s, 'Gurke', { jetzt: T0, ich: 'laura', neueId, notiz }); s = L.anwenden(s, x.ops); return [x.schonDa, kachel(s, 'gurke').notiz]; };
  assert.deepEqual(trage('3'), [true, '3']); assert.deepEqual(trage('3'), [true, '3']); assert.deepEqual(trage(''), [true, '3']); assert.deepEqual(trage('1 kg'), [true, '1 kg']);
  s = L.anwenden(s, L.bearbeite(s, 'gurke', { notiz: 'klein' })); assert.deepEqual(trage('2'), [true, '2 klein']);
});

test('Suche verzeiht einen Tippfehler, aber nur dann', () => {
  const namen = (t) => L.suche(leer(), t).map((a) => a.name);
  for (const [t, n] of [['Brokoli', 'Brokkoli'], ['Zuchini', 'Zucchini'], ['Avokado', 'Avocado'], ['Spagetti', 'Spaghetti'], ['Jogurt', 'Joghurt'], ['Toliettenpapier', 'Toilettenpapier']]) assert.ok(namen(t).includes(n), t);
  assert.deepEqual(namen('Quatschding'), []);
  assert.equal(namen('Reis')[0], 'Reis');
});

test('Listen bearbeiten: Farbe, Name und Reihenfolge, auch für „Zuhause“', () => {
  let s = { artikel: {}, liste: {}, kaeufe: {}, listen: { u: { name: 'Urlaub', farbe: 1, seit: 5 }, b: { name: 'Baumarkt', farbe: 2, seit: 6 } } };
  const tue = (ops) => { s = L.anwenden(s, ops); };
  tue(L.aendereListe(s, 'u', { farbe: 4 })); tue(L.aendereListe(s, 'zuhause', { farbe: 3 }));
  assert.deepEqual(L.listen(s).map((l) => [l.id, l.name, l.farbe]), [['zuhause', 'Zuhause', 3], ['u', 'Urlaub', 4], ['b', 'Baumarkt', 2]]);
  assert.equal(L.listen(s)[1].symbol, undefined); tue(L.aendereListe(s, 'u', { symbol: '⛺' })); tue(L.aendereListe(s, 'zuhause', { symbol: '' }));
  assert.deepEqual(L.listen(s).map((l) => l.symbol), ['', '⛺', undefined]);
  tue(L.ordneListen(s, ['b', 'zuhause', 'u']));
  assert.deepEqual(L.listen(s).map((l) => l.id), ['b', 'zuhause', 'u']);
  assert.deepEqual(L.ordneListen(s, ['b', 'zuhause', 'u']), []);
  tue(L.neueListe(s, 'Japan', { jetzt: 1, neueId: () => 'j' }).ops);
  assert.deepEqual(L.listen(s).map((l) => l.id), ['b', 'zuhause', 'u', 'j']);
  tue(L.benenneListe(s, 'u', '  Urlaub   2027 ')); tue(L.benenneListe(s, 'zuhause', 'Daheim'));
  assert.deepEqual(L.listen(s).map((l) => [l.name, l.farbe]), [['Baumarkt', 2], ['Daheim', 3], ['Urlaub 2027', 4], ['Japan', 3]]);
  assert.equal(L.benenneListe(s, 'u', 'japan'), null); assert.equal(L.benenneListe(s, 'u', ' '), null); assert.deepEqual(L.benenneListe(s, 'u', 'Urlaub 2027'), []);
  assert.deepEqual(L.anwenden(s, L.aendereListe(s, 'inzwischen-geloescht', { farbe: 2 })).listen, s.listen);
});

test('Aldi und Asia Markt: von selbst landet dort nichts, aber wer dort ist, sieht, was es auch gibt', () => {
  const dort = (st, laden) => L.ansicht(st, laden, T0).vielleicht.map((k) => k.id).sort();
  let s = mit('Hummus', 'Udon', 'Misopaste', 'Zahnpasta');
  assert.deepEqual([planer(s, 'hummus'), planer(s, 'udon')], ['lidl', 'rewe']);
  assert.deepEqual(dort(s, 'aldi'), ['hummus', 'misopaste', 'udon']);
  assert.deepEqual(dort(s, 'asia'), ['misopaste', 'udon']);
  assert.deepEqual(L.reihenfolge(s, L.artikelVon(s, 'hummus'), {}), ['lidl', 'rewe', 'andere']);
  s = L.anwenden(s, L.setzeLaden(s, 'udon', 'asia', false, T0));
  assert.equal(planer(s, 'udon'), 'asia');
  assert.deepEqual(dort(s, 'rewe').includes('udon'), true);
  s = L.anwenden(s, L.gibtsNicht(s, 'udon', { ansicht: 'asia', jetzt: T0 }).ops);
  assert.equal(planer(s, 'udon'), 'rewe'); // Besonderes gibt es eher bei REWE als bei Lidl
  s = L.anwenden(s, L.gibtsNicht(s, 'hummus', { ansicht: 'aldi', jetzt: T0 }).ops);
  assert.equal(dort(s, 'aldi').includes('hummus'), false);
  assert.equal(planer(s, 'hummus'), 'lidl');
  s = L.anwenden(s, L.setzeLaden(s, 'misopaste', 'egal', false, T0));
  assert.equal(dort(s, 'asia').includes('misopaste'), false);
});

test('Ein Laden, den diese Version noch nicht kennt, lässt nichts verschwinden', () => {
  let s = L.anwenden(mit('Hummus', 'Udon'), [{ typ: 'merge', sammlung: 'artikel', id: 'hummus', daten: { stammladen: 'neuerladen' } }]);
  const udon = kachel(s, 'udon').eintragIds[0];
  s = L.anwenden(s, [{ typ: 'update', sammlung: 'liste', id: udon, daten: { nurDiesmal: 'neuerladen' } }]);
  assert.equal(planer(s, 'hummus'), 'andere');
  assert.equal(planer(s, 'udon'), 'rewe');
  assert.equal(L.ansicht(s, 'alle', T0).gruppen.flatMap((g) => g.kacheln).length, 2);
  assert.equal(L.zaehler(s, T0).alle, 2);
  const kauf = (am) => ({ artikel: 'hummus', laden: 'neuerladen', am, von: 'cedrik', sicher: true });
  s = { ...s, kaeufe: { a: kauf(T0 - 2), b: kauf(T0 - 1) } };
  assert.equal(L.standort(s, 'cedrik', T0), null);
  assert.equal(L.lernfrage(s, 'hummus'), null);
});

test('„Milch und Eier“ sind zwei Artikel, wenn beide bekannt sind und das Ganze nicht', () => {
  const z = (t, s = leer()) => L.zerlege(s, t).map((x) => (x.notiz ? `${x.name}|${x.notiz}` : x.name));
  assert.deepEqual(z('Milch und Eier'), ['Milch', 'Eier']);
  assert.deepEqual(z('2 Gurken und 500 g Mehl, Brot & Butter'), ['Gurken|2', 'Mehl|500 g', 'Brot', 'Butter']);
  assert.deepEqual(z('Salz und Pfeffer und Reis'), ['Salz', 'Pfeffer', 'Reis']);
  for (const t of ['Tücher und Lappen für Bad', 'Holunder', 'Milch und', 'Kinder und Eltern']) assert.deepEqual(z(t), [t]);
  assert.deepEqual(z('Salz und Pfeffer', { ...leer(), artikel: { 'salz-und-pfeffer': { name: 'Salz und Pfeffer' } } }), ['Salz und Pfeffer']);
});

test('Namen in anderer Schrift bekommen eine eigene Kennung', () => {
  let s = rein(rein(leer(), '김치'), '味噌');
  assert.deepEqual(L.kacheln(s, T0).map((k) => k.name).sort(), ['味噌', '김치'].sort());
  s = rein(s, '김치'); assert.equal(L.kacheln(s, T0).length, 2);
  assert.deepEqual(L.zerlege(leer(), '味噌').map((x) => x.name), ['味噌']);
  assert.equal(L.ansicht(rein(s, 'Brot'), 'lidl', T0).gruppen[0].kacheln[0].name, 'Brot', 'steht hinter den bekannten Kategorien');
});

test('Haushalt gibt es vielleicht auch bei Lidl, REWE und Aldi, Drogerie nicht', () => {
  const s = mit('Toilettenpapier', 'Shampoo');
  for (const l of ['lidl', 'rewe', 'aldi']) assert.deepEqual(L.ansicht(s, l, T0).vielleicht.map((k) => k.id), ['toilettenpapier'], l);
  assert.equal(planer(s, 'toilettenpapier'), 'dm');
  assert.deepEqual(L.reihenfolge(s, L.artikelVon(s, 'toilettenpapier'), {}), ['dm', 'rossmann', 'andere']);
});

test('Einträge einer gelöschten Liste kommen nach Hause', () => {
  let s = { ...leer(), listen: { urlaub: { name: 'Urlaub', seit: 1 } } };
  s = rein(rein(rein(s, 'Reisepass', { liste: 'weg' }), 'Buch', { liste: 'urlaub' }), 'Brot');
  const r = L.holeHeim(s);
  assert.deepEqual(r.namen, ['Reisepass']);
  s = L.anwenden(s, r.ops);
  assert.deepEqual(L.kacheln(L.nurListe(s, L.ZUHAUSE), T0).map((k) => k.id).sort(), ['brot', 'reisepass']);
  assert.deepEqual(L.holeHeim(s), { ops: [], namen: [] });
});

test('neu vom anderen: nur fremde Einträge, die dieses Gerät noch nicht gezeigt hat', () => {
  let s = rein(rein(rein(leer(), 'Brot', { ich: 'laura' }), 'Reis', { ich: 'laura' }), 'Tofu', { ich: 'cedrik' });
  const id = (a) => Object.entries(s.liste).find(([, e]) => e.artikel === a)[0];
  const neu = (ich, ...gesehen) => [...L.neuVomAnderen(s, ich, new Set(gesehen))].sort();
  assert.deepEqual(neu('cedrik'), ['brot', 'reis']);
  assert.deepEqual(neu('cedrik', id('brot')), ['reis']);
  assert.deepEqual(neu('laura'), ['tofu']);
  // Beide tragen dasselbe ein: eine Kachel, die ich schon kenne.
  s = L.anwenden(s, [{ typ: 'set', sammlung: 'liste', id: 'doppelt', daten: { artikel: 'tofu', von: 'laura', seit: T0 } }]);
  assert.deepEqual(neu('cedrik', id('brot'), id('reis')), []);
});

test('Läden sortieren: gilt für Leiste und „Alle“, Fehlendes kommt dahinter, „Egal wo“ bleibt am Ende', () => {
  const s = mit('Hummus', 'Zahnpasta');
  assert.deepEqual(L.ansicht(s, 'alle', T0).gruppen.map((g) => g.laden), ['lidl', 'dm']);
  const ops = L.ordneLaeden(s, ['dm', 'lidl', 'gibtsnicht']);
  assert.equal(ops[0].typ, 'merge');
  const t = L.anwenden(s, ops);
  assert.deepEqual(L.laeden(t), ['dm', 'lidl', 'rewe', 'rossmann', 'aldi', 'asia', 'baumarkt', 'elektronik', 'andere', 'egal']);
  assert.deepEqual(L.ansicht(t, 'alle', T0).gruppen.map((g) => g.laden), ['dm', 'lidl']);
  assert.equal(L.listen(t)[0].name, 'Zuhause');
  assert.deepEqual(L.ordneLaeden(t, ['dm', 'lidl']), []);
  assert.deepEqual(L.laeden({ listen: { zuhause: { laeden: 'kaputt' } } }), L.laeden(leer()));
});

test('Leiste: Läden mit etwas auf der Liste stehen vorn, beide Gruppen in der eigenen Reihenfolge', () => {
  const s = mit('Hummus', 'Zahnpasta'), voll = new Set(['dm', 'lidl']);
  assert.deepEqual(L.leiste(s, voll), ['lidl', 'dm', 'rewe', 'rossmann', 'aldi', 'asia', 'baumarkt', 'elektronik', 'andere']);
  assert.deepEqual(L.leiste(s, new Set()), L.laeden(s).slice(0, -1));
  // In der Leiste umsortiert: Nur die Plätze innerhalb der Gruppe ändern sich, die leeren bleiben für später, wo sie waren.
  const t = L.anwenden(s, L.ordneLaeden(s, ['dm', 'lidl', 'rewe', 'rossmann', 'aldi', 'asia', 'baumarkt', 'elektronik', 'andere'], voll));
  assert.deepEqual(L.laeden(t), ['dm', 'rewe', 'lidl', 'rossmann', 'aldi', 'asia', 'baumarkt', 'elektronik', 'andere', 'egal']);
  assert.deepEqual(L.leiste(t, voll).slice(0, 3), ['dm', 'lidl', 'rewe']);
  const u = L.anwenden(s, L.ordneLaeden(s, ['lidl', 'dm', 'rossmann', 'rewe', 'aldi', 'asia', 'baumarkt', 'elektronik', 'andere'], voll));
  assert.deepEqual(L.laeden(u).slice(0, 4), ['lidl', 'rossmann', 'dm', 'rewe']);
  assert.deepEqual(L.ordneLaeden(s, L.leiste(s, voll), voll), []); // nur losgelassen
});

test('Eintragen lässt sich zurücknehmen, auch mit späteren Details', () => {
  const opt = { jetzt: T0, ich: 'laura', neueId }, vorher = leer();
  let r = L.eintragen(vorher, 'Zauberwürfel', opt), s = L.anwenden(vorher, r.ops);
  s = L.anwenden(s, L.bearbeite(s, r.id, { notiz: '2, bunt' }));
  assert.deepEqual(L.anwenden(s, r.zurueck), vorher, 'Artikel und Eintrag sind wieder weg');
  const erst = L.eintragen(vorher, 'Gurke', { ...opt, notiz: '2' }); s = L.anwenden(vorher, erst.ops);
  r = L.eintragen(s, 'Gurke', { ...opt, notiz: '5' }); const mehr = L.anwenden(s, r.ops);
  assert.equal(kachel(mehr, 'gurke').notiz, '5');
  assert.equal(kachel(L.anwenden(mehr, r.zurueck), 'gurke').notiz, '2', 'nur die Menge geht zurück');
  assert.deepEqual(L.eintragen(s, 'Gurke', opt).zurueck, [], 'nichts geändert, nichts zurückzunehmen');
});

test('Plus an einem Abschnitt: Der Artikel landet dort, gemerkt wird das nur bei Unbekanntem', () => {
  const opt = { jetzt: T0, ich: 'laura', neueId, fuer: 'dm' };
  const mit = (s, name) => L.anwenden(s, L.eintragen(s, name, opt).ops), k = (s, id) => L.kacheln(s, T0).find((x) => x.id === id);
  const banane = mit(leer(), 'Bananen');
  assert.equal(k(banane, 'bananen').laden, 'dm');
  assert.equal(k(banane, 'bananen').nurDiesmal, 'dm');
  assert.equal(L.artikelVon(banane, 'bananen').stammladen, 'lidl');
  const duschgel = mit(leer(), 'Duschgel');
  assert.equal(k(duschgel, 'duschgel').laden, 'dm');
  assert.equal(k(duschgel, 'duschgel').nurDiesmal, null);
  const neu = mit(leer(), 'Zauberbalsam');
  assert.equal(L.artikelVon(neu, 'zauberbalsam').stammladen, 'dm');
  assert.equal(k(neu, 'zauberbalsam').nurDiesmal, null);
  // Steht er schon woanders, kommt er für diesen Einkauf hierher, und Rückgängig stellt ihn zurück.
  const da = L.anwenden(leer(), L.eintragen(leer(), 'Bananen', { ...opt, fuer: undefined }).ops);
  const um = L.eintragen(da, 'Bananen', opt), dort = L.anwenden(da, um.ops);
  assert.equal(um.hierher, true);
  assert.equal(k(dort, 'bananen').laden, 'dm');
  assert.equal(L.artikelVon(dort, 'bananen').stammladen, 'lidl');
  assert.equal(k(L.anwenden(dort, um.zurueck), 'bananen').laden, 'lidl');
  assert.deepEqual(L.eintragen(dort, 'Bananen', opt).ops, []);
  // Rückgängig räumt alles weg.
  const r = L.eintragen(leer(), 'Bananen', opt);
  assert.deepEqual(L.anwenden(L.anwenden(leer(), r.ops), r.zurueck), leer());
});

test('Vorschläge für einen Laden: nur, was es dort gibt', () => {
  assert.deepEqual(L.vorschlaege(leer(), T0, { laden: 'dm' }).map((v) => v.name), ['Toilettenpapier']);
  assert.ok(L.vorschlaege(leer(), T0, { laden: 'lidl' }).length > 5);
  assert.deepEqual(L.vorschlaege(leer(), T0, { laden: 'rossmann' }), []);
  // Auch, was erst gestern gekauft wurde: Bei einem Laden allein gibt es sonst oft nichts zu zeigen.
  const s = kaufe(kaufe(leer(), 'Duschgel', 'dm', T0), 'Hummus', 'lidl', T0);
  assert.deepEqual(L.vorschlaege(s, T0 + TAG, { laden: 'dm' }).map((v) => v.name), ['Duschgel', 'Toilettenpapier']);
});

test('Erinnerungen: am Namen erkannt, stehen für sich und gelten überall, bis sie einen Laden haben', () => {
  for (const n of ['Pfand wegbringen', 'Altbatterien zurückgeben', 'Altbatterien', 'Pfand', 'neue CO2 Kartusche für den Sodastream', 'CO₂-Zylinder tauschen', 'Leergut', 'Paket abholen', 'Retoure']) assert.equal(L.istMerk(n), true, n);
  for (const n of ['Pfannkuchen', 'Pfanne', 'Batterien', 'Brot', 'Altbier', 'Gebäck', 'Holzkohle', 'Kakao', 'Nudeln', 'Papier', 'Milch']) assert.equal(L.istMerk(n), false, n);
  let s = mit('Hummus', 'Pfand wegbringen');
  assert.equal(planer(s, 'pfand-wegbringen'), 'egal'); assert.equal(L.artikelVon(s, 'pfand-wegbringen').symbol, 'bild:pfandflaschen');
  assert.deepEqual(L.merkzettel(s, 'alle', T0).map((k) => k.id), ['pfand-wegbringen']);
  assert.equal(L.merkzettel(s, 'dm', T0).length, 1);
  assert.deepEqual(L.ansicht(s, 'alle', T0).gruppen.map((g) => g.laden), ['lidl']);
  assert.deepEqual(L.ansicht(s, 'rewe', T0).vielleicht.map((k) => k.id), ['hummus']);
  assert.deepEqual(L.ohneGruppen(s, T0).map((k) => k.id), ['hummus']);
  s = L.anwenden(s, L.setzeLaden(s, 'pfand-wegbringen', 'lidl', false, T0));
  assert.equal(L.merkzettel(s, 'dm', T0).length, 0);
  assert.equal(L.merkzettel(s, 'lidl', T0).length, 1);
  assert.equal(L.zaehler(s, T0).lidl, 2);
  // Mit dem Plus an einem Laden gehört sie gleich dorthin.
  const p = rein(leer(), 'Pakete abholen', { fuer: 'rewe' });
  assert.equal(planer(p, 'pakete-abholen'), 'rewe');
});

test('Erinnerung von Hand an und aus, erledigt kommt sie unter „Zuletzt verwendet“ wieder', () => {
  let s = mit('Schuhe vom Schuster', 'Pfand');
  assert.equal(kachel(s, 'schuhe-vom-schuster').merk, false);
  s = L.anwenden(s, L.setzeMerk(s, 'schuhe-vom-schuster', true));
  assert.equal(kachel(s, 'schuhe-vom-schuster').laden, 'egal');
  assert.equal(L.merkzettel(s, 'alle', T0).length, 2);
  s = L.anwenden(s, L.setzeMerk(s, 'pfand', false));
  assert.deepEqual(L.merkzettel(s, 'alle', T0).map((k) => k.id), ['schuhe-vom-schuster']);
  const { id } = L.benenneUm(s, 'schuhe-vom-schuster', 'Schuhe Schuster'); s = L.anwenden(s, L.benenneUm(s, 'schuhe-vom-schuster', 'Schuhe Schuster').ops);
  assert.equal(kachel(s, id).merk, true);
  s = L.anwenden(s, L.abhaken(s, id, { ansicht: 'alle', jetzt: T0, ich: 'cedrik' }).ops);
  assert.deepEqual(L.zuletzt(s).map((a) => a.id), [id]);
});

test('Angebot ab einem Tag: wartet, steht am ersten Tag vorn, danach normal', () => {
  const tag = (n) => new Date(2026, 11, 24 + n, 9).getTime();
  assert.equal(L.tagVon(tag(0)), '2026-12-24');
  assert.equal(L.naechster(1, tag(0)), '2026-12-28');
  assert.equal(L.naechster(4, tag(0)), '2026-12-31'); // heute ist Donnerstag: erst der nächste
  let s = mit('Bananen', 'Hummus', 'Kaffee');
  s = L.anwenden(s, L.bearbeite(s, 'kaffee', { angebot: true })); s = L.anwenden(s, L.bearbeite(s, 'kaffee', { angebotAb: '2026-12-28' }));
  const lidl = (n) => L.ansicht(s, 'alle', tag(n)).gruppen.find((g) => g.laden === 'lidl');
  assert.ok(!lidl(0).kacheln.some((k) => k.id === 'kaffee'));
  assert.deepEqual(lidl(3).bald.map((k) => k.id), ['kaffee']);
  assert.equal(L.zaehler(s, tag(0)).alle, 2);
  assert.equal(L.ohneGruppen(s, tag(0)).length, 2);
  assert.equal(lidl(4).kacheln[0].id, 'kaffee'); assert.equal(lidl(4).kacheln[0].abHeute, true); assert.equal(lidl(4).bald.length, 0);
  assert.equal(kachel(s, 'kaffee', tag(5)).rand, 0); assert.equal(kachel(s, 'kaffee', tag(5)).angebot, true);
  s = L.anwenden(s, L.bearbeite(s, 'kaffee', { angebot: false }));
  assert.equal(kachel(s, 'kaffee', tag(0)).wartet, false);
  assert.equal(kachel(s, 'kaffee', tag(0)).ab, null);
});

test('Kundenkarten: REWE ist anfangs aus, die Wahl gilt für beide und folgt der Ladenreihe', () => {
  const s = { artikel: {}, liste: {}, kaeufe: {}, listen: {} };
  assert.deepEqual(L.karten(s), ['lidl', 'dm', 'rossmann', 'payback']); assert.deepEqual(L.alleKarten(s), ['lidl', 'rewe', 'dm', 'rossmann', 'payback']);
  const [op] = L.setzeKarte(s, 'rewe', true); assert.deepEqual([op.typ, op.id, op.daten.name, op.daten.ohneKarte], ['merge', 'zuhause', 'Zuhause', []]);
  const t = { ...s, listen: { zuhause: { name: 'Zuhause', laeden: ['dm', 'rewe'], ohneKarte: [] } } };
  assert.deepEqual(L.karten(t), ['dm', 'rewe', 'lidl', 'rossmann', 'payback']);
  assert.deepEqual(L.setzeKarte(t, 'payback', false)[0].daten, { ohneKarte: ['payback'] }); assert.deepEqual(L.setzeKarte(t, 'dm', true), []);
});

test('Stöbern: erst jedes Bild einmal, Häufiges und Bekanntes, auf Wunsch alles', () => {
  const s = mit('Schwarze Bohnen', 'Tortiglioni'), kurz = L.zumStoebern(s, 'Vorrat'), ganz = L.zumStoebern(s, 'Vorrat', true), hat = (n) => kurz.artikel.some((a) => a.name === n);
  assert.equal(kurz.artikel.length + kurz.weitere, ganz.artikel.length);
  assert.equal(ganz.weitere, 0);
  assert.ok(kurz.weitere > 50, String(kurz.weitere));
  assert.ok(hat('Spaghetti') && hat('Tortiglioni') && !hat('Makkaroni'));
  assert.deepEqual(new Set(kurz.artikel.map((a) => a.symbol)), new Set(ganz.artikel.map((a) => a.symbol)));
  for (const k of ['Vorrat', 'Obst und Gemüse', 'Drogerie']) for (const alles of [false, true]) { const n = L.zumStoebern(s, k, alles).artikel.map((a) => a.name); assert.ok(n.length > 5); assert.deepEqual(n, [...n].sort((a, b) => a.localeCompare(b, 'de', { numeric: true })), k); }
  const n = L.zumStoebern(s, 'Obst und Gemüse', true).artikel.map((a) => a.name); assert.ok(n.indexOf('Äpfel') < n.indexOf('Bananen'), 'Umlaute stehen beim Grundbuchstaben');
});

test('Füllwörter fallen beim Eintragen weg, wenn genau ein Artikel übrig bleibt', () => {
  const z = (t) => L.zerlege(leer(), t).map((x) => (x.notiz ? `${x.name}: ${x.notiz}` : x.name));
  for (const [ein, aus] of [['wir brauchen noch Milch', ['Milch']], ['Eier mitbringen', ['Eier']], ['bitte Brot, Butter nicht vergessen', ['Brot', 'Butter']], ['noch 2 Gurken', ['Gurken: 2']], ['Klopapier ist alle!', ['Klopapier']], ['setz Äpfel auf die Liste', ['Äpfel']]]) assert.deepEqual(z(ein), aus, ein);
  for (const t of ['Paket holen', 'Pfand mitnehmen', 'laktosefreie Milch', 'Rezept holen', 'Geschenk für Oma', 'Der kleine Bio-Laden', 'Mein Schatz']) assert.deepEqual(z(t), [t]);
});

test('Suche: vertippt, nach Gehör, umgedreht und umschrieben', () => {
  const erste = (t) => L.suche(leer(), t)[0]?.name;
  for (const [ein, aus] of [['Mozarela', 'Mozzarella'], ['Slaz', 'Salz'], ['Brlt', 'Brot'], ['Tofo', 'Tofu'], ['Spühlmaschienentaps', 'Spülmaschinentabs'], ['Schampinjons', 'Champignons'], ['Tsatsiki', 'Zaziki'], ['Schpageti', 'Spaghetti'],
    ['Saft Orange', 'Orangensaft'], ['Öl Olive', 'Olivenöl'], ['Platten für Lasagne', 'Lasagneplatten'], ['laktosefreie Milch', 'Laktosefreie Milch'], ['griechischer Joghurt 10%', 'Griechischer Joghurt'], ['bring mir eine Tafel Schokolade mit', 'Schokolade']]) assert.ok([erste(ein), L.suche(leer(), ein)[1]?.name].includes(aus), `${ein}: ${erste(ein)}`);
  assert.equal(erste('mil'), 'Milch'); // halb Getipptes bleibt, wie es war
  assert.deepEqual(L.suche(leer(), 'Xyzqwv'), []);
});

test('Gelöschte Liste kommt mit Rückgängig vollständig zurück, die Liste selbst zuerst', () => {
  let s = leer(); const neu = L.neueListe(s, 'Urlaub', { jetzt: T0, neueId }); s = L.anwenden(s, neu.ops);
  for (const n of ['Reisepass', 'Buch']) s = L.anwenden(s, L.eintragen(L.nurListe(s, neu.id), n, { jetzt: T0, ich: 'laura', neueId, liste: neu.id }).ops);
  s = L.anwenden(s, L.abhaken(L.nurListe(s, neu.id), 'buch', { ansicht: 'alle', jetzt: T0, ich: 'laura' }).ops);
  const weg = L.anwenden(s, L.loescheListe(s, neu.id)), zurueck = L.holeListe(s, neu.id);
  assert.equal(weg.listen[neu.id], undefined);
  assert.equal(zurueck[0].sammlung, 'listen');
  assert.deepEqual(L.anwenden(weg, zurueck), s);
});

test('Laden in den Details geändert: lässt sich ganz zurücknehmen', () => {
  let s = leer(); s = L.anwenden(s, L.eintragen(s, 'Bananen', { jetzt: T0, ich: 'laura', neueId }).ops);
  const laden = (x) => L.kacheln(x, T0)[0].laden, war = laden(s);
  for (const diesmal of [false, true]) {
    const neu = L.anwenden(s, L.setzeLaden(s, 'bananen', 'rewe', diesmal, T0));
    assert.equal(laden(neu), 'rewe');
    const alt = L.anwenden(neu, L.ladenWieVorher(s, neu, 'bananen'));
    assert.equal(laden(alt), war); assert.equal(L.kacheln(alt, T0)[0].nurDiesmal, null); assert.equal(L.artikelVon(alt, 'bananen').stammladen, 'lidl');
  }
});

test('„2 Pfund Mehl“ und „1 Laib Brot“ sind Mengen', () => {
  assert.deepEqual(L.zerlege(leer(), '2 Pfund Mehl, 1 Laib Brot').map((t) => [t.name, t.notiz]), [['Mehl', '2 Pfund'], ['Brot', '1 Laib']]);
});

test('Anzeigename: liegt neben der festen Kennung, alte Einkäufe bleiben zugeordnet', () => {
  const s = { artikel: {}, liste: {}, kaeufe: {}, listen: { zuhause: { name: 'Zuhause', namen: { laura: 'Laura' } } } };
  assert.deepEqual(L.anzeigenamen({ listen: {} }), {}); assert.deepEqual(L.setzeAnzeigename(s, 'laura', 'Laura'), []);
  const [op] = L.setzeAnzeigename(s, 'cedrik', 'Ceddi'); assert.deepEqual([op.id, op.daten], ['zuhause', { 'namen.cedrik': 'Ceddi' }]);
});

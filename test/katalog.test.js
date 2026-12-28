import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BILDER, bildAdresse, istBild } from '../site/bilder.js';
import * as zeichnungen from '../zeichnungen/bilder.js';
import { kennung } from '../tools/backe-bilder.mjs';
import { LAEDEN, LADEN_IDS, ANFANGS_AN, KETTEN, APPS } from '../site/laeden.js';
import { KATEGORIEN, KATALOG, normalisiere, imKatalog, artVon, detailsVon, katalogArtikel, gleichesWort, emojiAus, SYMBOLE } from '../site/katalog.js';

test('Läden und Ketten passen zusammen', () => {
  assert.deepEqual(ANFANGS_AN, ['lidl', 'rewe', 'dm', 'rossmann', 'aldi', 'asia', 'baumarkt', 'elektronik']);
  assert.deepEqual(LADEN_IDS.slice(0, 8), ANFANGS_AN);
  assert.deepEqual(LADEN_IDS.slice(-2), ['andere', 'egal']);
  assert.deepEqual(KETTEN.lebensmittel, ['lidl', 'rewe']);
  assert.deepEqual(KETTEN.drogerie, ['dm', 'rossmann']);
  for (const id of ['lidl', 'rewe', 'dm', 'rossmann']) assert.match(LAEDEN[id].app.store, /^https:\/\/apps\.apple\.com\/de\/app\/id\d+$/);
  assert.equal(LAEDEN.andere.app, undefined);
  assert.equal(LAEDEN.egal.app, undefined);
});

test('Karten-Knopf: fünf Läden und PAYBACK, das kein Laden ist', () => {
  assert.deepEqual(Object.keys(APPS), ['lidl', 'rewe', 'dm', 'rossmann', 'edeka', 'payback']); assert.match(APPS.edeka.link, /^https:\/\/apps\.apple\.com\/de\/app\/id1272688648$/);
  assert.equal(APPS.dm, LAEDEN.dm.app);
  assert.equal(APPS.payback.link, 'pbmobil://feed');
  assert.ok(!LADEN_IDS.includes('payback'));
});

test('Artikel landen im richtigen Laden', () => {
  const laden = (n) => imKatalog(n).stammladen;
  assert.equal(laden('Datteln'), 'dm');
  assert.equal(laden('Zahnpasta'), 'dm');
  assert.equal(laden('Müllbeutel'), 'dm');
  assert.equal(laden('Hummus'), 'lidl');
  assert.equal(laden('Kokos-Shampoo'), 'dm');
  assert.equal(imKatalog('Kokos-Shampoo').kategorie, 'Drogerie');
  assert.deepEqual(imKatalog('Quatschding'), { kategorie: 'Sonstiges', symbol: '', stammladen: 'lidl' });
});

test('enthaltenes Wort: ganze Wörter und Wortende, längster Treffer gewinnt', () => {
  assert.equal(imKatalog('rote Paprika').kategorie, 'Obst und Gemüse');
  assert.equal(imKatalog('Vollkornbrot').kategorie, 'Brot');
  assert.equal(imKatalog('Eistee Pfirsich').kategorie, 'Getränke');
  assert.equal(imKatalog('Reiniger Bad').kategorie, 'Haushalt');
  // kurze Namen dürfen nicht mitten im Wort treffen
  assert.equal(imKatalog('Preiselbeerdings').kategorie, 'Sonstiges');
});

test('Artikelliste ist groß genug und sauber', () => {
  assert.ok(KATALOG.length >= 230, `nur ${KATALOG.length}`);
  const ids = KATALOG.map((a) => normalisiere(a.name));
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  for (const a of KATALOG) assert.ok(KATEGORIEN.includes(a.kategorie), a.name);
});

test('Schreibweisen ergeben denselben Artikel', () => {
  assert.equal(normalisiere('Müsli'), normalisiere('müsli '));
  assert.equal(normalisiere('Müsli'), normalisiere('Muesli'));
  assert.equal(normalisiere('Süß  &  Salzig'), 'suess-salzig');
  assert.equal(normalisiere('   '), '');
  assert.equal(normalisiere('🍞'), '');
});

test('Art folgt der Kategorie, bei Sonstiges der Art des Ladens', () => {
  assert.equal(artVon('Drogerie', 'lebensmittel'), 'drogerie');
  assert.equal(artVon('Haushalt', 'drogerie'), 'drogerie');
  assert.equal(artVon('Vorrat', 'drogerie'), 'lebensmittel');
  assert.equal(artVon('Sonstiges', 'drogerie'), 'drogerie');
  assert.equal(artVon('Sonstiges', 'lebensmittel'), 'lebensmittel');
  assert.equal(artVon('Sonstiges', undefined), 'lebensmittel');
});

test('Einzahl und Mehrzahl landen im selben Laden', () => {
  for (const n of ['Zahnbürste', 'Tampon', 'Rasierklinge', 'Taschentuch', 'neue Zahnbürste']) assert.equal(imKatalog(n).stammladen, 'dm', n);
  for (const n of ['Banane', 'Kartoffel', 'Zwiebel', 'rote Zwiebel', 'Zitrone']) assert.equal(imKatalog(n).kategorie, 'Obst und Gemüse', n);
});

test('Baumarkt und Elektronik landen in „Zuhause“ nie bei Lidl', () => {
  for (const n of ['Schrauben', 'Wandfarbe', 'Blumenerde', 'Glühbirne', 'Dübel']) assert.deepEqual([imKatalog(n).kategorie, imKatalog(n).stammladen], ['Baumarkt', 'baumarkt'], n);
  for (const n of ['Ladekabel', 'Kopfhörer', 'Druckerpatronen', 'USB-Stick']) assert.deepEqual([imKatalog(n).kategorie, imKatalog(n).stammladen], ['Elektronik', 'elektronik'], n);
  for (const n of ['Haarcreme', 'Haarspray', 'Ariel Pods', 'Brita Filter']) assert.equal(imKatalog(n).stammladen, 'dm', n);
  for (const n of ['Laugengebäck', 'Schnitzel']) assert.equal(imKatalog(n).stammladen, 'lidl', n);
  assert.equal(imKatalog('Nagellack').stammladen, 'dm');
});

test('Details zum Antippen passen zum Artikel', () => {
  assert.ok(detailsVon('Bier').includes('alkoholfrei'));
  assert.ok(detailsVon('Batterien').includes('AA'));
  assert.ok(detailsVon('rote Paprika').includes('Bio'));
  assert.ok(detailsVon('Quatschding').length > 0);
});

test('kein Artikel steht zweimal in der Liste, auch nicht als Einzahl oder unter anderem Namen', () => {
  const namen = KATALOG.flatMap((a) => [a.name, ...a.auch].map((n) => [normalisiere(n), a]));
  const doppelt = namen.flatMap(([id, a], i) => namen.slice(i + 1).filter(([id2, b]) => a !== b && (id === id2 || gleichesWort(id, id2))).map(([id2]) => `${id} / ${id2}`));
  assert.deepEqual(doppelt, []);
});

test('Einzahl, Mehrzahl und andere Namen führen zum selben Artikel', () => {
  const name = (n) => katalogArtikel(n)?.name;
  for (const [n, soll] of [['Apfel', 'Äpfel'], ['Gurken', 'Gurke'], ['Banane', 'Bananen'], ['Karotte', 'Möhren'], ['Klopapier', 'Toilettenpapier'], ['Taschentuch', 'Taschentücher'], ['Ei', 'Eier'], ['Eis', 'Eis']]) assert.equal(name(n), soll, n);
  for (const n of ['Schrauber', 'rote Paprika', 'Mundkuss', '']) assert.equal(name(n), undefined, n);
});

test('Symbole: aus der Eingabe kommt genau ein Emoji', () => {
  assert.equal(emojiAus('abc🧁🍩'), '🧁');
  assert.equal(emojiAus('👨‍👩‍👧 x'), '👨‍👩‍👧');
  assert.equal(emojiAus('🇯🇵'), '🇯🇵');
  assert.equal(emojiAus('abc 12'), '');
  for (const [k, s] of Object.entries(SYMBOLE)) for (const e of s) if (!istBild(e)) assert.equal(emojiAus(e), e, `${k} ${e}`);
});

test('eigene Bilder: jedes genannte gibt es, jedes gezeichnete wird gebraucht', () => {
  const genannt = new Set(KATALOG.map((a) => a.symbol).filter(istBild));
  assert.deepEqual([...genannt].sort(), [...BILDER].sort());
  for (const b of BILDER) assert.match(bildAdresse(b), /^bilder\/[\w-]+\.webp\?[0-9a-f]{8}$/);
  assert.equal(bildAdresse('bild:gibtsnicht'), null); assert.equal(bildAdresse('🍎'), null); assert.equal(bildAdresse('bild:constructor'), null);
  assert.equal(imKatalog('Frühlingszwiebel').symbol, 'bild:fruehlingszwiebel');
  assert.equal(imKatalog('Zwiebel').symbol, '🧅');
});

test('häufig Vermisstes ist da', () => {
  for (const n of ['Sriracha', 'Currypaste', 'Reispapier', 'Kimchi', 'Gochujang', 'Mirin', 'Sambal Oelek', 'Panko', 'Falafel', 'Kokosöl', 'Apfelmus', 'Radieschen', 'Oregano', 'Kala Namak', 'Kondome', 'Abschminktücher']) assert.equal(katalogArtikel(n)?.name, n);
  assert.equal(imKatalog('Kondome').stammladen, 'dm');
});

test('Voreinstellung: Grundbedarf bei Lidl, Besonderes bei REWE, Datteln und Hefeflocken bei dm', () => {
  const soll = { lidl: ['Brot', 'Hafermilch', 'Nudeln', 'Bananen'], rewe: ['Burger Buns', 'Burgerbrötchen', 'Tempeh', 'Udon', 'Pak Choi'], dm: ['Zahnpasta', 'Datteln', 'Hefeflocken', 'Müllbeutel'], baumarkt: ['Schrauben'], elektronik: ['Ladekabel'] };
  for (const [laden, namen] of Object.entries(soll)) for (const n of namen) assert.equal(imKatalog(n).stammladen, laden, n);
  for (const a of KATALOG) assert.ok(LADEN_IDS.includes(a.stammladen), a.name);
});

test('auch andere Haushalte finden ihre Artikel mit passendem Bild', () => {
  const symbol = (n) => imKatalog(n).symbol, kategorie = (n) => imKatalog(n).kategorie;
  for (const n of ['Hackfleisch', 'Bratwurst', 'Lachs', 'Quark', 'Windeln', 'Hundefutter', 'Katzenstreu', 'Ibuprofen', 'Grillkohle', 'Lebkuchen', 'Rhabarber', 'Donuts', 'Zwetschgen', 'Regenschirm', 'Briefmarken']) assert.ok(symbol(n), n);
  assert.deepEqual(['Hackfleisch', 'Leberkäse', 'Forelle', 'Salami'].map(kategorie), Array(4).fill('Fleisch und Fisch'));
  assert.deepEqual(['Windeln', 'Katzenfutter'].map((n) => [kategorie(n), imKatalog(n).stammladen]), Array(2).fill(['Baby und Tier', 'dm']));
  assert.equal(artVon('Baby und Tier', 'lebensmittel'), 'drogerie');
});

test('Bilder zeigen den Artikel und nicht einen, der nur ähnlich heißt', () => {
  for (const [n, nicht] of [['Granatapfel', 'Apfel'], ['Leberkäse', 'Käse'], ['Hustensaft', 'Saft'], ['Scheuermilch', 'Milch'], ['Crème fraîche', 'Creme'], ['Lebkuchen', 'Kuchen'], ['Milchreis', 'Reis'], ['Hackfleisch', 'Veganes Hack']]) assert.notEqual(imKatalog(n).symbol, imKatalog(nicht).symbol, n);
  assert.equal(imKatalog('Medikamente').symbol, '💊'); assert.equal(imKatalog('Dokumente').symbol, '');
  assert.equal(imKatalog('gebratene Ente').symbol, 'bild:gans');
});

test('eigene Bilder: jede Zeichnung ist gebacken und die Datei ist auf dem neuesten Stand', () => {
  const ordner = new URL('../site/bilder/', import.meta.url);
  assert.deepEqual([...BILDER].sort(), [...zeichnungen.BILDER].sort());
  assert.deepEqual(readdirSync(ordner).filter((f) => !f.startsWith('.')).sort(), BILDER.map((b) => `${b.slice(5)}.webp`).sort());
  for (const b of BILDER) {
    assert.equal(bildAdresse(b).split('?')[1], kennung(b), `${b}: node tools/backe-bilder.mjs aufrufen`);
    const datei = readFileSync(new URL(`${b.slice(5)}.webp`, ordner));
    assert.equal(datei.toString('latin1', 8, 12), 'WEBP', b); assert.ok(datei.length < 30000, `${b}: ${datei.length}`);
  }
});

test('Vertipptes bekommt das richtige Bild, fremde Wörter keins', () => {
  for (const [ein, aus] of [['Mozarela', 'Mozzarella'], ['Erdnusbutter', 'Erdnussbutter'], ['Toaletten Papier', 'Toilettenpapier'], ['Süskartoffel', 'Süßkartoffeln']]) assert.equal(imKatalog(ein).symbol, imKatalog(aus).symbol, ein);
  for (const n of ['Kasse', 'Feder', 'Lampion', 'Tapete', 'Pavillon', 'Krawatte']) assert.equal(imKatalog(n).symbol, '', n);
});

test('Tiefkühl: Bohnen und Rosenkohl im Beutel, frische bleiben beim Gemüse', () => {
  for (const [bild, worte] of [['bild:tkbohnen', ['TK-Bohnen', 'tk bohnen', 'Tiefkühlbohnen', 'TK grüne Bohnen', 'Bohnen TK', 'gefrorene Bohnen']], ['bild:tkrosenkohl', ['TK-Rosenkohl', 'Tiefkühl-Rosenkohl', 'Rosenkohl TK', 'gefrorener Rosenkohl']]])
    for (const w of worte) assert.deepEqual([imKatalog(w).symbol, imKatalog(w).kategorie], [bild, 'Tiefkühl'], w);
  assert.equal(imKatalog('Bohnen').symbol, 'bild:bohnen'); assert.equal(imKatalog('Rosenkohl').kategorie, 'Obst und Gemüse');
});

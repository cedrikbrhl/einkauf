// Private Listen: Nichts davon darf je im Haushalt landen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../site/logic.js';

let n = 0;
const opt = (mehr = {}) => ({ jetzt: 1e12 + n, neueId: () => `x${++n}`, ich: 'mia', ...mehr });
const leer = () => ({ artikel: {}, liste: {}, kaeufe: {}, listen: {} });
const tue = (s, ops) => L.anwenden(s, ops);
const trageEin = (s, name, liste) => { const r = L.eintragen(L.nurListe(s, liste), name, opt({ liste })); return [tue(s, r.ops), r]; };
/** Haushalt mit „Zuhause“, einer geteilten Liste u und einer privaten g. */
function start() {
  let s = { ...leer(), eigen: leer() };
  s = tue(s, [{ typ: 'set', sammlung: 'listen', id: 'u', daten: { name: 'Urlaub', farbe: 1, seit: 1 } }, { typ: 'set', sammlung: 'listen', id: 'g', daten: { name: 'Geschenke', farbe: 2, seit: 2 }, eigen: true }]);
  [s] = trageEin(s, 'Milch', L.ZUHAUSE); [s] = trageEin(s, 'Zelt Kuba', 'u'); [s] = trageEin(s, 'Kette für Ben', 'g'); [s] = trageEin(s, 'Milch', 'g');
  return s;
}
const haushalt = ({ eigen, ...rest }) => rest;
const text = (s) => JSON.stringify(haushalt(s));

test('Eintragen auf einer privaten Liste lässt den Haushalt unberührt', () => {
  const s = start();
  assert.doesNotMatch(text(s), /kette|geschenke/i);
  assert.deepEqual(L.kacheln(L.nurListe(s, 'g'), 1e12).map((k) => k.name).sort(), ['Kette für Ben', 'Milch']);
  assert.deepEqual(L.kacheln(L.nurListe(s, L.ZUHAUSE), 1e12).map((k) => k.name), ['Milch']);
  assert.deepEqual(L.listen(s).map((l) => [l.name, l.anzahl, !!l.privat]), [['Zuhause', 1, false], ['Urlaub', 1, false], ['Geschenke', 2, true]]);
  assert.ok(!L.artikelIn(L.nurListe(s, L.ZUHAUSE), 'Sonstiges').some((a) => /für Ben/.test(a.name)), 'auch nicht unter „Alle Artikel“');
});

test('jede Änderung auf einer privaten Liste bleibt dort, „Rückgängig“ auch', () => {
  const s = start(), da = L.nurListe(s, 'g'), id = L.artikelId(da, 'Kette für Ben'), jetzt = 1e12;
  const reihe = L.kacheln(da, jetzt).map((k) => k.id).reverse();
  const alles = {
    eintragen: L.eintragen(da, 'Ohrringe', opt({ liste: 'g' })), menge: L.eintragen(da, 'Milch', opt({ liste: 'g', notiz: '3' })), abhaken: L.abhaken(da, id, { ansicht: 'alle', jetzt, ich: 'mia' }),
    laden: L.setzeLaden(da, id, 'dm', false, jetzt), diesmal: L.setzeLaden(da, 'milch', 'dm', true, jetzt), verschiebe: L.verschiebe(da, id, { reihe, liste: 'g', kategorie: 'Getränke', jetzt }), bearbeite: L.bearbeite(da, id, { notiz: 'gold' }),
    symbol: L.setzeSymbol(da, id, '💍'), kategorie: L.setzeKategorie(da, id, 'Haushalt'), merk: L.setzeMerk(da, id, true), herunter: L.vonDerListe(da, id), wieder: L.wiederDrauf(da, id), loeschen: L.loescheArtikel(da, id),
    umbenennen: L.benenneUm(L.welt(s, 'g'), id, 'Kette aus Silber'), lernen: L.lernantwort(da, id, 'dm', true, jetzt), gibtsNicht: L.gibtsNicht(da, 'milch', { ansicht: 'alle', jetzt }), wieVorher: L.ladenWieVorher(da, da, id), schalte: L.schalteNurDiesmal(tueLaden(da), 'milch', false, 'lidl', jetzt),
    name: L.benenneListe(s, 'g', 'Weihnachten'), farbe: L.aendereListe(s, 'g', { farbe: 3 }), weg: L.loescheListe(s, 'g'), zurueck: L.holeListe(s, 'g'),
  };
  for (const [was, r] of Object.entries(alles)) {
    const ops = Array.isArray(r) ? r : [...r.ops, ...(r.zurueck || [])];
    assert.ok(ops.length, `${was}: tut etwas`);
    assert.ok(ops.every((o) => o.eigen), `${was}: nur im eigenen Bereich`);
    assert.deepEqual(haushalt(tue(s, ops)), haushalt(s), was);
  }
  function tueLaden(stand) { return { ...stand, liste: Object.fromEntries(Object.entries(stand.liste).map(([k, e]) => [k, { ...e, nurDiesmal: 'dm' }])) }; }
});

test('jede Funktion, die Befehle baut, ist an ihren Ort gebunden', () => {
  // Kommt eine neue dazu und vergisst imOrt, schriebe sie Privates in den Haushalt.
  const quelle = readFileSync(new URL('../site/logic.js', import.meta.url), 'utf8');
  const frei = [...quelle.matchAll(/^export (?:const|function) (\w+)[^\n]*(?:\n(?!export |\/\*\*|const |function )[^\n]*)*/gm)].filter(([block]) => /sammlung: '|merkeArtikel\(|eintraegeVon\(/.test(block) && !/= imOrt\(/.test(block)).map((m) => m[1]);
  // Diese kennen die Liste selbst oder betreffen nur den Haushalt (Zuhause, Läden, Verwaistes).
  assert.deepEqual(frei.filter((f) => !['neueListe', 'aendereListe', 'teileListe', 'holeHeim', 'loescheListe', 'zieheNach', 'kacheln'].includes(f)), []);
});

test('geteilt wird privat: alles zieht um, auch der Name des Artikels', () => {
  let s = start(); [s] = trageEin(s, 'Sonnencreme', 'u');
  const r = L.abhaken(L.nurListe(s, 'u'), L.artikelId(s, 'Zelt Kuba'), { ansicht: 'alle', jetzt: 1e12, ich: 'mia' }); s = tue(s, r.ops); [s] = trageEin(s, 'Zelt Kuba', 'u');
  const ops = L.teileListe(s, 'u', true), neu = tue(s, ops);
  assert.doesNotMatch(text(neu), /zelt|urlaub/i);
  assert.ok(!Object.values(neu.liste).some((e) => e.liste === 'u') && !Object.values(neu.kaeufe).some((k) => k.liste === 'u'));
  assert.equal(L.kacheln(L.nurListe(neu, 'u'), 1e12).length, 2); assert.equal(Object.keys(L.nurListe(neu, 'u').kaeufe).length, 1);
  assert.equal(L.kacheln(L.nurListe(neu, L.ZUHAUSE), 1e12).length, 1, 'Zuhause bleibt');
  assert.ok(ops.findIndex((o) => o.typ === 'delete') > ops.findLastIndex((o) => o.typ === 'set'), 'erst anlegen, dann löschen');
  assert.ok(ops.every((o) => o.typ !== 'update' && o.typ !== 'merge'), 'nur was in einen Schreibvorgang passt');
});

test('privat und wieder geteilt: genau wie vorher', () => {
  let s = start(); s = tue(s, L.setzeSymbol(L.nurListe(s, 'u'), L.artikelId(s, 'Zelt Kuba'), '⛺'));
  const hin = tue(s, L.teileListe(s, 'u', true)), her = tue(hin, L.teileListe(hin, 'u', false));
  assert.deepEqual(her, s);
});

test('Artikel, den der Haushalt noch anderswo braucht, bleibt dort', () => {
  let s = start(); [s] = trageEin(s, 'Zelt Kuba', L.ZUHAUSE);
  const neu = tue(s, L.teileListe(s, 'u', true)), id = L.artikelId(s, 'Zelt Kuba');
  assert.ok(neu.artikel[id]); assert.equal(L.kacheln(L.nurListe(neu, 'u'), 1e12)[0].name, 'Zelt Kuba');
});

test('Teilen einer privaten Liste nimmt nur ihre Artikel mit', () => {
  let s = start(); s = tue(s, [{ typ: 'set', sammlung: 'listen', id: 'h', daten: { name: 'Geheim' }, eigen: true }]); [s] = trageEin(s, 'Ring für Ben', 'h');
  const neu = tue(s, L.teileListe(s, 'g', false));
  assert.match(text(neu), /Kette für Ben/); assert.doesNotMatch(text(neu), /Ring|Geheim/);
  assert.equal(L.kacheln(L.nurListe(neu, 'h'), 1e12)[0].name, 'Ring für Ben');
});

test('„Zuhause“ bleibt geteilt, gleiche Namen stoßen nicht zusammen', () => {
  const s = start();
  assert.deepEqual(L.teileListe(s, L.ZUHAUSE, true), []); assert.deepEqual(L.teileListe(s, 'g', true), []); assert.deepEqual(L.teileListe(s, 'weg', true), []);
  const privat = L.neueListe(s, 'urlaub', opt({ privat: true })); assert.notEqual(privat.id, 'u'); assert.ok(privat.ops[0].eigen, 'öffnet nicht aus Versehen die geteilte');
  assert.equal(L.neueListe(s, 'Urlaub', opt()).id, 'u'); assert.equal(L.neueListe(s, 'geschenke', opt({ privat: true })).id, 'g');
  assert.equal(L.teileListe(tue(s, privat.ops), 'u', true), null, 'dort heißt schon eine so');
});

test('Sortieren: Private sitzen dazwischen, bei den anderen entsteht keine Lücke', () => {
  const s = start(), neu = tue(s, L.ordneListen(s, ['g', 'u', L.ZUHAUSE]));
  assert.deepEqual(L.listen(neu).map((l) => l.id), ['g', 'u', L.ZUHAUSE]);
  assert.deepEqual([neu.listen.u.platz, neu.listen[L.ZUHAUSE].platz], [0, 1]);
  const mitte = tue(neu, L.ordneListen(neu, ['u', 'g', L.ZUHAUSE])); assert.deepEqual(L.listen(mitte).map((l) => l.id), ['u', 'g', L.ZUHAUSE]);
  assert.deepEqual(haushalt(mitte), haushalt(neu), 'nur die private hat sich bewegt');
});

test('Verwaistes: Privates rutscht nie nach Hause, nachgereichtes Geteiltes schon', () => {
  let s = start(); s = tue(s, [{ typ: 'delete', sammlung: 'listen', id: 'g', eigen: true }]);
  assert.deepEqual(L.holeHeim(s).ops, []);
  let t = start(); t = tue(t, L.teileListe(t, 'u', true));
  t = tue(t, [{ typ: 'set', sammlung: 'liste', id: 'spaet', daten: { liste: 'u', artikel: 'brot', von: 'ben', seit: 1e12 } }]); // Ben war ohne Netz und hat noch etwas eingetragen
  assert.deepEqual(L.zieheNach(t, 'mia'), []); assert.deepEqual(L.holeHeim(t, { ich: 'mia', jetzt: 1e12 + 1e6 }).ops, [], 'Mia rührt es erst einmal nicht an');
  assert.equal(L.holeHeim(t, { ich: 'mia', jetzt: 1e12 + 4 * 864e5 }).ops.length, 1, 'nach Tagen schon');
  assert.deepEqual(L.holeHeim({ ...haushalt(t), eigen: undefined }, { ich: 'ben', jetzt: 1e12 }).ops, [{ typ: 'update', sammlung: 'liste', id: 'spaet', daten: { liste: L.ZUHAUSE } }]);
  assert.ok(!L.kacheln(L.nurListe(t, 'u'), 1e12).some((k) => k.id === 'brot'));
});

test('Zweites eigenes Gerät mit altem Stand: Eigenes zieht der privaten Liste nach', () => {
  let s = start(); [s] = trageEin(s, 'Zelt Oma', 'u'); const alt = s, id = L.artikelId(s, 'Zelt Kuba');
  s = tue(s, L.teileListe(s, 'u', true));
  const [, r] = trageEin(alt, 'Ring für Ben', 'u'), h = L.abhaken(L.nurListe(alt, 'u'), id, { ansicht: 'alle', jetzt: 1e12, ich: 'mia' });
  s = tue(s, [...r.ops, ...h.ops]); assert.match(text(s), /Ring für/);
  assert.deepEqual(L.holeHeim(s, { ich: 'mia', jetzt: 1e12 + 1 }).ops, []); assert.deepEqual(L.holeHeim({ ...s, eigen: undefined }, { ich: 'ben', jetzt: 1e12 + 1 }).ops, [], 'auch Bens Gerät holt nichts nach Hause');
  const neu = tue(s, L.zieheNach(s, 'mia'));
  assert.doesNotMatch(text(neu), /Ring für|zelt/i); assert.deepEqual(L.kacheln(L.nurListe(neu, 'u'), 1e12).map((k) => k.name).sort(), ['Ring für Ben', 'Zelt Oma'], 'abgehakt ist abgehakt');
  assert.equal(Object.values(neu.eigen.kaeufe).length, 1); assert.deepEqual(L.zieheNach(neu, 'mia'), []);
});

test('Ohne Netz privat eingetragen, inzwischen geteilt oder gelöscht: nichts wird unsichtbar', () => {
  const s = start(), [, r] = trageEin(s, 'Ohrringe', 'g');
  let t = tue(tue(s, L.teileListe(s, 'g', false)), r.ops); t = tue(t, L.zieheNach(t, 'mia'));
  assert.ok(L.kacheln(L.nurListe(t, 'g'), 1e12).some((k) => k.name === 'Ohrringe')); assert.deepEqual(t.eigen.liste, {});
  let w = tue(tue(s, L.loescheListe(s, 'g')), r.ops); w = tue(w, L.zieheNach(w, 'mia'));
  const fund = L.listen(w).find((l) => l.name === 'Wiedergefunden'); assert.ok(fund.privat); assert.equal(fund.anzahl, 1); assert.deepEqual(haushalt(w), haushalt(s)); assert.deepEqual(L.zieheNach(w, 'mia'), []);
});

test('Selbst angelegter Artikel des Haushalts: Die private Liste behält Namen und Bild', () => {
  let s = start(); [s] = trageEin(s, 'Omas Kuchen', L.ZUHAUSE); const id = L.artikelId(s, 'Omas Kuchen'); s = tue(s, L.setzeSymbol(L.nurListe(s, L.ZUHAUSE), id, '🍰'));
  const [mit, r] = trageEin(s, 'Omas Kuchen', 'g'); assert.ok(r.ops.every((o) => o.eigen));
  const ohne = tue(mit, L.loescheArtikel(L.nurListe(mit, L.ZUHAUSE), id)), k = L.kacheln(L.nurListe(ohne, 'g'), 1e12).find((x) => x.id === id);
  assert.deepEqual([k.name, k.symbol], ['Omas Kuchen', '🍰']); assert.deepEqual(tue(mit, r.zurueck), s, '„Rückgängig“ lässt nichts zurück');
});

test('Beim Teilen verrät nichts die anderen privaten Listen', () => {
  let s = start(); s = tue(s, [{ typ: 'set', sammlung: 'listen', id: 'geheim', daten: { name: 'Geheim' }, eigen: true }, { typ: 'merge', sammlung: 'artikel', id: L.artikelId(L.welt(s, 'g'), 'Kette für Ben'), daten: { 'platz.geheim': 1, 'platz.g': 0 }, eigen: true }]);
  const neu = tue(s, L.teileListe(s, 'g', false)); assert.doesNotMatch(text(neu), /geheim/i); assert.match(text(neu), /"platz":\{"g":0\}/);
  assert.equal(L.neueListe(s, 'Neu', opt()).ops[0].daten.farbe, 2, 'die Farbe zählt nur Geteilte');
  assert.equal(L.neueListe(s, 'Geschenke', opt()).id, 'g', 'ohne Haken getippt öffnet die eigene');
});

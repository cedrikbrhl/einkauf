import test from 'node:test';
import assert from 'node:assert/strict';
import { neuerCode, codeText, liesCode, mitgliederVon, ersteMitglieder, nachfolge, namenVon, anleitung, wurzel, ERSTER, fehlerText } from '../site/haushalt.js';

test('Codes: acht Zeichen, gut lesbar, passen zu den Regeln, wiederholen sich nicht', () => {
  const alle = new Set(Array.from({ length: 5000 }, () => neuerCode()));
  assert.equal(alle.size, 5000);
  for (const c of alle) assert.match(c, /^[A-HJKMNP-Z2-9]{8}$/);
});
test('Code lesen: klein, mit Strich, mit Leerzeichen, aus der ganzen Nachricht', () => {
  for (const t of ['ABCD2345', 'abcd-2345', ' ABCD 2345 ', 'abcd–2345', anleitung('https://example.test/einkauf/', 'ABCD2345', 'einladung'), anleitung('https://example.test/', 'ABCD2345', 'gruendung')]) assert.equal(liesCode(t), 'ABCD2345', t);
  for (const t of ['', 'ABCD', 'ABCD-23456', 'Hallo Mia, wie geht es dir']) assert.equal(liesCode(t), null, t);
  assert.equal(liesCode(codeText('WXYZ6789')), 'WXYZ6789');
});
const h = { gruender: 'm', mitglieder: { b: { name: 'Ben', seit: 5 }, m: { name: 'Mia', seit: 1 }, z: { name: 'Zoe', seit: 9 } } };
test('Mitglieder nach Beitritt sortiert, Nachfolge ist, wer am längsten dabei ist', () => {
  assert.deepEqual(mitgliederVon(h).map((m) => [m.name, m.gruender]), [['Mia', true], ['Ben', false], ['Zoe', false]]);
  assert.equal(nachfolge(h, 'm'), 'b'); assert.equal(nachfolge(h, 'b'), 'm');
  assert.equal(nachfolge({ mitglieder: { m: { name: 'Mia', seit: 1 } } }, 'm'), null);
  assert.deepEqual(mitgliederVon(null), []); assert.equal(namenVon(mitgliederVon(h), 'z'), 'Zoe, Mia, Ben');
});
test('Der erste Haushalt bleibt an seinem Platz', () => { assert.equal(wurzel(ERSTER), ''); assert.equal(wurzel('x1'), 'haushalte/x1/'); });
test('Fehler werden erklärt, unbekannte mit Kennung', () => { assert.match(fehlerText({ code: 'unavailable' }), /Netz/); assert.match(fehlerText({ code: 'auth/neu' }), /auth\/neu/); assert.match(fehlerText(null), /unbekannt/); });
test('Wer zu jemandem dazu will, erfährt, woher der Code kommt', () => {
  const weg = /Einstellungen → Haushalt → „Jemanden einladen“/;
  assert.match(fehlerText({ code: 'code-verbraucht' }), weg); // Gründungscode ein zweites Mal eingegeben
  assert.match(fehlerText({ code: 'code-unbekannt' }), weg); // Einladungen sind nach dem Einlösen weg
  assert.match(anleitung('https://example.test/', 'ABCD2345', 'gruendung'), weg);
  assert.doesNotMatch(anleitung('https://example.test/', 'ABCD2345', 'einladung'), weg);
});

test('Erster Haushalt: feste Personen, frei gewählte Namen', () => {
  assert.deepEqual(ersteMitglieder({}, 'laura').map((m) => [m.uid, m.name, m.gruender]), [['cedrik', 'Cedrik', false], ['laura', 'Laura', false]]);
  assert.equal(namenVon(ersteMitglieder({ cedrik: 'Ceddi' }, 'laura'), 'laura'), 'Laura, Ceddi');
  assert.deepEqual(ersteMitglieder({}, null), []);
});

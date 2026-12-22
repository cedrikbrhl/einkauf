import test from 'node:test';
import assert from 'node:assert/strict';
import { wege } from '../site/gleiten.js';
const ort = (x, y, b = 100, h = 100, zeile = 0) => ({ x, y, b, h, zeile });

test('Nachrücken: jede Kachel startet an ihrem alten Platz, Unbewegtes bleibt still', () => {
  const vorher = new Map([['a', ort(0, 0)], ['b', ort(110, 0)], ['c', ort(0, 110)], ['fest', ort(5, 5)]]);
  const nachher = new Map([['b', ort(0, 0)], ['c', ort(110, 0)], ['fest', ort(5, 5)]]);
  assert.deepEqual(wege(vorher, nachher, 800), [{ schluessel: 'b', dx: 110, dy: 0, mass: 1 }, { schluessel: 'c', dx: -110, dy: 110, mass: 1 }]);
});

test('Neues erscheint, Zugeklapptes und Unsichtbares bewegt sich nicht', () => {
  const vorher = new Map([['zu', ort(0, 0, 0, 0)], ['tief', ort(0, 5000)]]);
  const nachher = new Map([['zu', ort(0, 300)], ['tief', ort(0, 4000)], ['neu', ort(0, 100)], ['neutief', ort(0, 3000)]]);
  assert.deepEqual(wege(vorher, nachher, 800), [{ schluessel: 'neu', neu: true }]);
});

test('Zeilenwechsel: die Kachel fliegt nicht quer, sondern blendet um. Rutscht der ganze Abschnitt, gleitet sie', () => {
  const vorher = new Map([['hoch', ort(0, 110, 100, 100, 110)], ['runter', ort(110, 0)], ['abschnitt', ort(0, 330)]]);
  const nachher = new Map([['hoch', ort(110, 0)], ['runter', ort(0, 110, 100, 100, 110)], ['abschnitt', ort(110, 220)]]);
  assert.deepEqual(wege(vorher, nachher, 800), [{ schluessel: 'hoch', umbruch: 1, dy: 0 }, { schluessel: 'runter', umbruch: -1, dy: 0 }, { schluessel: 'abschnitt', dx: -110, dy: 110, mass: 1 }]);
});

test('Zeilenwechsel in einem Abschnitt, der selbst nach oben rutscht: die Kachel macht dessen Weg mit', () => {
  const vorher = new Map([['a', ort(0, 610, 100, 100, 110)]]), nachher = new Map([['a', ort(220, 390)]]);
  assert.deepEqual(wege(vorher, nachher, 800), [{ schluessel: 'a', umbruch: 1, dy: 110 }]);
});

test('„weitere“: Ein Block, der nur anwächst, wird nicht gezoomt', () => {
  const block = (h) => ({ ...ort(0, 100, 400, h), starr: true });
  assert.deepEqual(wege(new Map([['s', block(100)]]), new Map([['s', block(300)]]), 800), []);
});

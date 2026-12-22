import test from 'node:test';
import assert from 'node:assert/strict';
import { stelle } from '../site/ziehen.js';

// drei Spalten, 100 breit, 10 Abstand; fünf Kacheln
const orte = [0, 1, 2, 3, 4].map((i) => ({ x: (i % 3) * 110, y: Math.floor(i / 3) * 110, b: 100, h: 100 }));
const mitte = (i) => ({ x: orte[i].x + 50, y: orte[i].y + 50 });

test('Lücke rückt hinter eine spätere und vor eine frühere Kachel', () => {
  assert.equal(stelle(mitte(3), orte, 1), 4);
  assert.equal(stelle(mitte(0), orte, 1), 0);
  assert.equal(stelle(mitte(1), orte, 1), null);
});

test('aus einem anderen Abschnitt, an den Schluss, zwischen den Kacheln', () => {
  assert.equal(stelle(mitte(2), orte, -1), 2);
  assert.equal(stelle({ x: 300, y: 160 }, orte, 0), 5);
  assert.equal(stelle({ x: 300, y: 160 }, orte, 4), null);
  assert.equal(stelle({ x: 105, y: 50 }, orte, 2), null);
  assert.equal(stelle({ x: 5, y: 5 }, [], -1), 0);
});

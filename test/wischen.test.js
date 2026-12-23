import test from 'node:test';
import assert from 'node:assert/strict';
import { baufolge, stelleVon, steht } from '../site/wischen.js';
import { platzIn } from '../site/ziehen.js';

test('Offene Seite: die, von der mehr zu sehen ist, auch beim Überziehen am Rand', () => {
  assert.equal(stelleVon(0, 400, 3), 0);
  assert.equal(stelleVon(190, 400, 3), 0);
  assert.equal(stelleVon(210, 400, 3), 1);
  assert.equal(stelleVon(-60, 400, 3), 0);
  assert.equal(stelleVon(870, 400, 3), 2);
  assert.equal(stelleVon(0, 0, 1), 0); // noch nicht zu sehen
});

test('Steht: nur genau auf einer Seite', () => {
  assert.equal(steht(400, 400), true);
  assert.equal(steht(400.7, 400), true); // halbe Pixel
  assert.equal(steht(380, 400), false);
  assert.equal(steht(-20, 400), false);
});

test('Vorbereiten: erst die Seiten direkt daneben, dann die weiter weg', () => {
  assert.deepEqual(baufolge(5, 2), [3, 1, 4, 0]);
  assert.deepEqual(baufolge(3, 0), [1, 2]);
  assert.deepEqual(baufolge(1, 0), []);
});

test('Laden in der Leiste: nächster freier Platz, auch bei verschiedenen Breiten', () => {
  assert.equal(platzIn([60, 100], 80, 40, 6), 0);
  assert.equal(platzIn([60, 100], 80, 106, 6), 1);
  assert.equal(platzIn([60, 100], 80, 400, 6), 2);
  assert.equal(platzIn([60, 100], 80, -50, 6), 0);
});

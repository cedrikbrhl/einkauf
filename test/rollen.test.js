import test from 'node:test';
import assert from 'node:assert/strict';
import { tempo, nachschwung } from '../site/rollen.js';

test('Tempo: nur die letzten Punkte zählen', () => {
  assert.equal(tempo([[0, 0], [10, 10], [20, 20], [30, 30]], 30), 1);
  assert.equal(tempo([[0, 0], [10, 100]], 200), 0, 'vor dem Loslassen stillgehalten');
  assert.equal(tempo([[0, 0]], 0), 0);
  assert.equal(tempo([[0, 0], [10, -900]], 10), -4, 'gedeckelt');
});
test('Nachschwung: beginnt mit dem Tempo des Fingers und läuft aus', () => {
  assert.equal(nachschwung(1, 0), 0);
  assert.ok(Math.abs(nachschwung(1, 1) - 1) < .01);
  assert.ok(nachschwung(1, 400) - nachschwung(1, 300) < nachschwung(1, 100));
  assert.ok(Math.abs(nachschwung(2, 1e5) - 960) < .01);
});

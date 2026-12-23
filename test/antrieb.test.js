import test from 'node:test';
import assert from 'node:assert/strict';
import { bezier, etappen } from '../site/antrieb.js';

const feder = bezier('cubic-bezier(.24, .23, .16, 1)');
/** So rollt das iPhone: immer 300 ms, sanft an und sanft aus. */
const rollt = (ms) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, ms / 300)))) / 2;
function wert(stufen, p) {
  const i = Math.max(1, stufen.findIndex(([o]) => o >= p)), [a, x] = stufen[i - 1], [b, y] = stufen[i];
  return x + (y - x) * (p - a) / (b - a);
}
const weg = (teile, ms, verzug = 0) => teile.reduce((s, { ab, stufen }, i) => s + wert(stufen, rollt(ms - ab - (i ? verzug : 0))), 0);

test('bezier rechnet wie die CSS', () => {
  assert.equal(feder(0), 0); assert.equal(feder(1), 1);
  assert.ok(Math.abs(bezier('cubic-bezier(.42,0,.58,1)')(.5) - .5) < 1e-6);
});
test('alle Rollbereiche zusammen ergeben die gewünschte Kurve', () => {
  for (const dauer of [460, 480, 500, 560]) {
    const teile = etappen(feder, dauer);
    for (let ms = 0; ms <= dauer + 20; ms += 4) assert.ok(Math.abs(weg(teile, ms) - feder(Math.min(1, ms / dauer))) < .006, `${dauer} bei ${ms}`);
  }
});
test('Stufen laufen von 0 bis 1 und nie rückwärts', () => {
  for (const { stufen } of etappen(feder, 560)) {
    assert.equal(stufen[0][0], 0); assert.equal(stufen.at(-1)[0], 1); assert.equal(stufen[0][1], 0);
    for (let i = 1; i < stufen.length; i++) { assert.ok(stufen[i][0] > stufen[i - 1][0]); assert.ok(stufen[i][1] >= stufen[i - 1][1] - 1e-9); }
  }
});
test('nach dem Anlauf wird es nur noch langsamer, auch wenn die Übergabe zwei Bilder zu spät kommt', () => {
  for (const dauer of [460, 480, 500, 560]) for (const verzug of [0, 16, 32]) {
    const teile = etappen(feder, dauer), tempo = (ms) => weg(teile, ms + 8, verzug) - weg(teile, ms, verzug);
    for (let ms = 120; ms < dauer; ms += 8) assert.ok(tempo(ms + 8) <= tempo(ms) + .0006, `${dauer}/${verzug} bei ${ms}`);
  }
});
test('startet ein weiterer Rollbereich etwas zu spät, springt nichts', () => {
  for (const dauer of [460, 560]) {
    const teile = etappen(feder, dauer);
    for (let ms = 0; ms < dauer + 40; ms += 8) assert.ok(weg(teile, ms + 8, 24) >= weg(teile, ms, 24) - 1e-9);
    for (let ms = 0; ms < dauer + 40; ms += 8) assert.ok(Math.abs(weg(teile, ms, 24) - feder(Math.min(1, ms / dauer))) < .05, `${dauer} bei ${ms}`);
  }
});

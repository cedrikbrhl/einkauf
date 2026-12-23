import test from 'node:test';
import assert from 'node:assert/strict';
import { ausklang, blaettert, richtung, schwung } from '../site/wischen.js';
import { platzIn } from '../site/ziehen.js';

test('Wischen: weit genug oder mit Schwung, nie gegen die Bewegung', () => {
  assert.equal(blaettert(-200, 0, 400), true);
  assert.equal(blaettert(-60, 0, 400), false);
  assert.equal(blaettert(-60, -.8, 400), true);
  assert.equal(blaettert(-72, -.3, 400), true); // kurzer, gemütlicher Schwung
  assert.equal(blaettert(-72, -.1, 400), false);
  assert.equal(blaettert(-60, .8, 400), false);
  assert.equal(blaettert(-200, .8, 400), false); // im letzten Moment zurückgezogen
  assert.equal(blaettert(10, 2, 400), false);
});

test('Schwung: ein Stocken macht einen flotten Wisch nicht langsam', () => {
  assert.equal(schwung(0, -120, 380) < -.3, true);
  assert.equal(schwung(-.8, -120, 300), -.8);
  assert.equal(schwung(.5, -120, 300), .5); // zurückgezogen bleibt zurückgezogen
  assert.equal(schwung(0, -120, 900), 0); // langsam geschoben und gehalten
});

test('Wischen oder rollen: erst nach 10 px, schräg rollt', () => {
  assert.equal(richtung(6, 3), null);
  assert.equal(richtung(14, 4), true);
  assert.equal(richtung(12, 11), false);
  assert.equal(richtung(2, -20), false);
});

test('Laden in der Leiste: nächster freier Platz, auch bei verschiedenen Breiten', () => {
  assert.equal(platzIn([60, 100], 80, 40, 6), 0);
  assert.equal(platzIn([60, 100], 80, 106, 6), 1);
  assert.equal(platzIn([60, 100], 80, 400, 6), 2);
  assert.equal(platzIn([60, 100], 80, -50, 6), 0);
});

test('Ausklang: Die Seite läuft so schnell weiter, wie der Finger war', () => {
  const anfang = ({ duration, easing }, weg) => { const [x, y] = easing.match(/[\d.]+/g).map(Number); return (y / x) * weg / duration; };
  for (const [weg, tempo] of [[250, 1.2], [300, .9], [120, 1.5], [350, 3]]) assert.ok(Math.abs(anfang(ausklang(weg, tempo), weg) / tempo - 1) < .08, `${weg} px bei ${tempo}`);
  assert.equal(ausklang(250, 0).duration, 420); // langsam geschoben: ruhig zu Ende
  assert.equal(ausklang(250, -2).duration, 420); // Finger ging andersherum
  assert.ok(ausklang(40, 6).duration >= 160); // nie ein Sprung
});

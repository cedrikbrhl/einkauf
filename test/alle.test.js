import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALLE } from '../site/alle.js';
import { BILDER, istBild } from '../site/bilder.js';

test('Startseite: Jedes Wort passt zu „ist alle“ und hat ein Bild, das es gibt', () => {
  assert.equal(ALLE[0][0], 'Der Kaffee', 'Mit dem Kaffee fängt es an, und so wird es vorgelesen');
  for (const [wort, symbol] of ALLE) { assert.match(wort, /^(Der|Die|Das) \p{Lu}\p{Ll}+$/u); assert.ok(wort.length <= 14, `${wort}: zu lang für eine Zeile`); assert.ok(!istBild(symbol) || BILDER.includes(symbol), symbol); }
  assert.equal(new Set(ALLE.map(([w]) => w)).size, ALLE.length);
  assert.ok(readFileSync(new URL('../site/sw.js', import.meta.url), 'utf8').includes("'alle.js'"));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Am 26.12.2026 hat eine neue Regel für „.zahl“ die Zahlen in der Leiste, bei den Erinnerungen und beim Einladungscode verunstaltet:
   Der Name war dort schon vergeben, aber immer nur als „.laden .zahl“. Wer hier hängen bleibt, nimmt besser einen eigenen Namen. */
const GEWOLLT = new Set(`baldreihe blattkopf chip dazu ebenkopf einladen fahne fehler feld kachel kacheln karte kartentext klein laden laeden lage leise listenplatz meldung merk merkkopf merkzettel neuestand plus regal ring rund rundvoll satz schalter schnell spalte stift text treffer ueber wahl woher zeile`.split(' '));
export function doppelte(css) {
  const wahlen = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].replace(/:has\([^()]*\)/g, '').split(/,(?![^(]*\))/)).map((s) => s.trim());
  const allein = new Set(wahlen.map((s) => s.match(/^\.([\w-]+)$/)?.[1]).filter(Boolean)), drin = new Set(wahlen.map((s) => s.match(/^.*[\s>+~]\.([\w-]+)[^\s>+~]*$/)?.[1]).filter(Boolean));
  return [...allein].filter((n) => drin.has(n)).sort();
}
test('Aussehen: Kein neuer Name gestaltet nebenbei andere Stellen um', () => {
  assert.deepEqual(doppelte('.laden .zahl { color: red } .zahl { padding: 9px }'), ['zahl']);
  assert.deepEqual(doppelte(readFileSync(new URL('../site/app.css', import.meta.url), 'utf8')).filter((n) => !GEWOLLT.has(n)), []);
});

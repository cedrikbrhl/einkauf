import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const lies = (d) => readFileSync(new URL(`../site/${d}`, import.meta.url), 'utf8'), app = lies('app.js');
const seiten = { impressum: lies('impressum.html'), datenschutz: lies('datenschutz.html') };

test('Impressum und Datenschutz nennen, wer Kauyo betreibt, und verweisen aufeinander', () => {
  for (const [name, t] of Object.entries(seiten)) {
    for (const angabe of ['Cedrik Bruehl', 'Bonner Wall 102', '50677 Köln', 'mailto:info@cedrikbruehl.de', 'tel:+491773091572']) assert.ok(t.includes(angabe), `${name}: ${angabe}`);
    assert.match(t, /<div class="recht">/); assert.ok(!/<script/.test(t), 'geht ohne JavaScript');
  }
  assert.match(seiten.impressum, /href="datenschutz\.html"/); assert.match(seiten.datenschutz, /href="impressum\.html"/);
});
test('Beide Seiten gehen ohne Netz und sind ohne Konto erreichbar', () => {
  for (const d of ['datenschutz.html', 'impressum.html']) { assert.ok(lies('sw.js').includes(`'${d}'`), d); for (const wo of ['index.html', 'passwort.html']) assert.ok(lies(wo).includes(`href="${d}"`), `${wo}: ${d}`); }
  assert.match(app, /rechtliches\(\)\)\);/);
});
test('Die Wege, die in der Datenschutzerklärung stehen, gibt es in der App', () => {
  for (const wort of ['Konto löschen', 'Über Kauyo', 'Mithelfen', 'Ohne Namen mitzählen', 'Neue Bilder wünschen', 'Rückmeldung geben', 'Nur für mich']) { assert.ok(seiten.datenschutz.includes(wort), `Text: ${wort}`); assert.ok(app.includes(wort), `App: ${wort}`); }
});

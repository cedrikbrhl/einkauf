import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARTEN, LAENGE, geraetText, liesEntwurf, alsText } from '../site/rueckmeldung.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Mobile/15E148 Safari/604.1';
test('Rückmeldung: Das Gerät steht in Worten da', () => {
  assert.equal(geraetText({ ua: IPHONE, finger: 5, alsApp: true, breite: 402, hoehe: 874, fassung: 'e3ca42824ab0' }), 'iPhone, Safari 27.3, vom Home-Bildschirm, Fenster 402\u00a0×\u00a0874, Kauyo-Version e3ca428');
  assert.equal(geraetText({ ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' }), 'Mac, Chrome 143.0, im Browser');
  assert.match(geraetText({ ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15', finger: 5 }), /^iPad, Safari 27\.0/);
  assert.match(geraetText({ ua: 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.1' }), /^Windows-Computer, Edge 143\.0/);
  assert.match(geraetText({ ua: 'Mozilla/5.0 (Linux; Android 16; Pixel) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' }), /^Android-Gerät, Chrome/);
  assert.equal(geraetText({}), 'Anderes Gerät, im Browser');
  assert.ok(geraetText({ ua: `Version/${'9'.repeat(400)} Safari` }).length <= 200);
});
test('Rückmeldung: Ein kaputter Entwurf zählt als leer', () => {
  for (const roh of [null, '', '{', 'null', '7', '{"art":"toString","text":5}']) assert.deepEqual(liesEntwurf(roh), { art: 'idee', text: '' });
  assert.deepEqual(liesEntwurf('{"art":"fehler","text":"Hallo"}'), { art: 'fehler', text: 'Hallo' });
  assert.equal(liesEntwurf(JSON.stringify({ art: 'idee', text: 'x'.repeat(5000) })).text.length, LAENGE);
});
test('Rückmeldung: Zum Kopieren steht alles beieinander', () => {
  assert.equal(alsText([{ art: 'fehler', name: 'Mia', am: new Date(2026, 11, 26, 9, 5).getTime(), text: 'Geht nicht', geraet: 'iPhone' }, { art: 'idee', name: 'Ben', am: new Date(2026, 11, 25, 18, 0).getTime(), text: 'Mehr Farben' }]),
    'Etwas klappt nicht von Mia, 26.12.2026, 09:05\nGeht nicht\n(iPhone)\n\nIdee von Ben, 25.12.2026, 18:00\nMehr Farben');
});
test('Rückmeldung: Länge und Arten stimmen mit der Regel überein', () => {
  const regel = /match \/rueckmeldungen\/[\s\S]*/.exec(readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'))[0];
  assert.match(regel, new RegExp(`text\\.size\\(\\) <= ${LAENGE}\\b`));
  for (const a of Object.keys(ARTEN)) assert.ok(regel.includes(`'${a}'`));
});

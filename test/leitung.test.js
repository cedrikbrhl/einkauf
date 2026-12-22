import test from 'node:test';
import assert from 'node:assert/strict';
import { leitungswache } from '../site/leitung.js';

function bau({ verbunden = true, probe = () => Promise.resolve() } = {}) {
  const b = { t: 0, geweckt: 0, gefragt: 0 };
  b.w = leitungswache({ verbunden: () => verbunden, probe: () => { b.gefragt++; return probe(); }, aufwecken: async () => { b.geweckt++; }, jetzt: () => b.t, alle: 100, frist: 10 });
  return b;
}

test('lebende Leitung: fragt höchstens alle paar Sekunden und weckt nicht', async () => {
  const b = bau();
  await b.w.pruefe(); assert.equal(b.gefragt, 0);
  b.t = 100; await b.w.pruefe(); await b.w.pruefe();
  assert.deepEqual([b.gefragt, b.geweckt], [1, 0]);
  b.t = 150; await b.w.pruefe(40); assert.equal(b.gefragt, 2, 'beim Antippen darf es öfter sein');
});

test('keine Antwort oder ein Fehler: neu verbinden, und nie zwei Fragen zugleich', async () => {
  for (const probe of [() => new Promise(() => {}), () => Promise.reject(new Error('weg'))]) {
    const b = bau({ probe }); b.t = 100;
    const lauf = b.w.pruefe(); b.t = 300; b.w.pruefe(); await lauf;
    assert.deepEqual([b.gefragt, b.geweckt], [1, 1]);
  }
});

test('schon getrennt: gleich neu verbinden, statt immer länger zu warten', async () => {
  const b = bau({ verbunden: false }); b.t = 100; await b.w.pruefe();
  assert.deepEqual([b.gefragt, b.geweckt], [0, 1]);
  await b.w.pruefe(); assert.equal(b.geweckt, 1);
});

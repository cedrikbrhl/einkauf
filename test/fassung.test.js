import test from 'node:test';
import assert from 'node:assert/strict';
import { wacheFassung } from '../site/fassung.js';

function umgebung({ controller = {}, installing = null, update = async () => {} } = {}) {
  const horcher = [], reg = { installing, waiting: null, update };
  let zeit = 0, neu = 0, gesucht = 0;
  reg.update = async () => { gesucht++; await update(); };
  const f = wacheFassung({ dienst: { controller, register: async () => reg, addEventListener: (_, fn) => horcher.push(fn) }, neu: () => neu++, jetzt: () => zeit });
  return { f, wechsel: () => horcher.forEach((fn) => fn()), neu: () => neu, gesucht: () => gesucht, vergeht: (ms) => { zeit += ms; } };
}

test('die erste Einrichtung ist keine neue Fassung, die nächste schon', () => {
  const u = umgebung({ controller: null });
  u.wechsel(); assert.equal(u.neu(), 0);
  u.wechsel(); assert.equal(u.neu(), 1);
});

test('Suche: aktuell, ohne Netz, neu erst wenn ganz geladen', async () => {
  assert.equal(await umgebung().f.suche(), 'aktuell');
  assert.equal(await umgebung({ update: async () => { throw new Error('kein Netz'); } }).f.suche(), 'fehler');
  let melde; const kommt = { state: 'installing', addEventListener: (_, fn) => { melde = fn; } };
  let fertig = null; umgebung({ installing: kommt }).f.suche().then((r) => { fertig = r; });
  await new Promise((r) => setTimeout(r, 5)); assert.equal(fertig, null);
  kommt.state = 'activated'; melde(); await null; await null; assert.equal(fertig, 'neu');
});

test('von selbst wird höchstens einmal je Minute gesucht', async () => {
  const u = umgebung();
  u.f.sucheBald(); u.vergeht(61e3); u.f.sucheBald(); u.f.sucheBald();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(u.gesucht(), 1);
});

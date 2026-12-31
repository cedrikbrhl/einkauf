// Zwei echte Chrome-Fenster mit getrennten Profilen gegen die Test-Datenbank: das Gerüst für pruefe-abgleich.mjs und pruefe-kurzbefehl.mjs.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { setTimeout as warte } from 'node:timers/promises';
import { KONTEN, WORT, DB } from './pruefe-regeln.mjs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ARTEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
export const web = createServer((q, a) => {
  const pfad = new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html');
  try { const inhalt = readFileSync(new URL(`../site${pfad}`, import.meta.url)); a.writeHead(200, { 'content-type': ARTEN[extname(pfad)] || 'text/plain', 'cache-control': 'no-store' }); a.end(inhalt); } catch { a.writeHead(404); a.end(); }
});
await new Promise((r) => web.listen(0, '127.0.0.1', r));
const SEITE = `http://127.0.0.1:${web.address().port}/?emulator`;
let naechsterPort = 9500 + Math.floor(Math.random() * 300), fehler = 0;
export const fehlerZahl = () => fehler, zaehleFehler = () => { fehler++; };
export const pruefe = (text, ok, mehr = '') => { if (!ok) fehler++; console.log(`${ok ? 'ok    ' : 'FEHLER'} ${text}${mehr !== '' ? ` (${mehr})` : ''}`); };
export const server = async (s) => ((await (await fetch(`${DB}/${s}?pageSize=300`, { headers: { authorization: 'Bearer owner' } })).json()).documents || []).map((d) => ({ id: d.name.split('/').pop(), ...d.fields }));

export async function geraet(name, profil = mkdtempSync(join(tmpdir(), 'einkauf-')), gesperrt = false) {
  const port = ++naechsterPort; // jedes Gerät sein eigener Browser
  const p = spawn(CHROME, ['--headless=new', '--no-first-run', '--window-size=390,844', `--user-data-dir=${profil}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
  let ziel;
  for (let i = 0; i < 60 && !ziel; i++) { await warte(100); try { ziel = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { /* startet noch */ } }
  const ws = new WebSocket(ziel.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let nr = 0; const offen = new Map(), meldungen = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) offen.get(d.id)?.(d);
    if (d.method === 'Runtime.exceptionThrown') meldungen.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) meldungen.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
  };
  const s = (method, params = {}) => new Promise((r) => { offen.set(++nr, r); ws.send(JSON.stringify({ id: nr, method, params })); });
  const js = async (expression) => { const r = (await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(`${name}: ${r.exceptionDetails.exception?.description}`); return r.result.value; };
  const g = {
    name, profil, meldungen, js,
    bis: async (expression, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await js(expression)) return Date.now() - t; await warte(40); } return null; },
    tippe: async (wahl) => {
      const o = await js(`(()=>{const e=${wahl};if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
      if (!o) throw new Error(`${name}: nicht gefunden: ${wahl}`);
      for (const type of ['mousePressed', 'mouseReleased']) await s('Input.dispatchMouseEvent', { type, ...o, button: 'left', clickCount: 1 });
    },
    /** Mit der Maus ziehen; `mitte` läuft, während die Kachel in der Luft ist. */
    ziehe: async (von, nach, mitte) => {
      await js(`scrollTo(0,0)`);
      const ort = (wahl) => js(`(()=>{const r=(${wahl}).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
      const v = await ort(von), n = await ort(nach), maus = (type, o) => s('Input.dispatchMouseEvent', { type, ...o, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
      await maus('mousePressed', v);
      for (let i = 1; i <= 8; i++) { await maus('mouseMoved', { x: v.x + (n.x - v.x) * i / 8, y: v.y + (n.y - v.y) * i / 8 }); await warte(20); }
      await mitte?.();
      await maus('mouseReleased', n); await warte(300);
    },
    /** Mit dem Finger halten und dann zur Seite ziehen, wie beim Sortieren der Läden. */
    halteUndZiehe: async (von, nach) => {
      const [v, n] = await js(`[${von},${nach}].map(e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})`), finger = (type, o) => s('Input.dispatchTouchEvent', { type, touchPoints: o ? [o] : [] });
      await finger('touchStart', v); await warte(550);
      for (let i = 1; i <= 10; i++) { await finger('touchMove', { x: v.x + (n.x - 14 - v.x) * i / 10, y: v.y }); await warte(20); }
      await warte(150); await finger('touchEnd'); await warte(600);
    },
    schreibe: (text) => s('Input.insertText', { text }),
    bild: async () => (await s('Page.captureScreenshot', { format: 'png' })).result.data,
    netz: (an) => s('Network.emulateNetworkConditions', { offline: !an, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }),
    sperre: (an) => s('Network.setBlockedURLs', { urls: an ? ['*:8080/*', '*:9099/*'] : [] }),
    lade: () => s('Page.navigate', { url: SEITE }),
    kachel: (id) => `document.querySelector('.gruppe [data-kachel="${id}"]')`,
    knopf: (text) => `[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)})`,
    async anmelden(wer, wort = WORT) {
      await g.bis(`document.querySelector('[data-anmeldung=nein]')`, 20000);
      if (!await js(`!!document.querySelector('[data-anmeldung=nein] input')`)) await g.tippe(`document.querySelector('[data-anmeldung=nein] .chip.voll')`);
      await g.bis(`document.querySelector('[data-anmeldung=nein] input')`);
      await js(`document.querySelectorAll('.anmeldung input').forEach(i=>i.value='')`);
      await g.tippe(`document.querySelector('input[type=email]')`); await g.schreibe(KONTEN[wer]);
      await g.tippe(`document.querySelector('input[type=password]')`); await g.schreibe(wort);
      await g.tippe(`document.querySelector('.anmeldung button:not(.auge)')`);
    },
    async eintragen(text) {
      await g.tippe(`document.querySelector('[data-f=brauche]')`); await g.bis(`document.querySelector('#eingabe[open] input')`);
      await js(`document.querySelector('#eingabe input').focus()`); await g.schreibe(text);
      await js(`document.querySelector('#eingabe form').requestSubmit()`); await js(`document.querySelector('#eingabe').close()`); await warte(500);
    },
    abhaken: (id) => g.tippe(`${g.kachel(id)}.querySelector('.haupt')`),
    async ende(hart) { if (hart) p.kill('SIGKILL'); else await Promise.race([s('Browser.close'), warte(1500)]); ws.close(); if (p.exitCode === null && !p.signalCode) await Promise.race([new Promise((r) => p.once('exit', r)), warte(4000)]); },
  };
  for (const d of ['Runtime', 'Page', 'Network']) await s(`${d}.enable`);
  if (gesperrt) await g.sperre(true);
  await g.lade();
  return g;
}

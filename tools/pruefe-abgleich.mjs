// Zwei echte Chrome-Fenster mit getrennten Profilen gegen die Test-Datenbank (Firebase-Emulator) (Ports 8080 und 9099).
// Aufruf: node tools/pruefe-abgleich.mjs
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { setTimeout as warte } from 'node:timers/promises';
import { frisch, KONTEN, WORT, DB } from './pruefe-regeln.mjs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ARTEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const web = createServer((q, a) => {
  const pfad = new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html');
  try { const inhalt = readFileSync(new URL(`../site${pfad}`, import.meta.url)); a.writeHead(200, { 'content-type': ARTEN[extname(pfad)] || 'text/plain', 'cache-control': 'no-store' }); a.end(inhalt); } catch { a.writeHead(404); a.end(); }
});
await new Promise((r) => web.listen(0, '127.0.0.1', r));
const SEITE = `http://127.0.0.1:${web.address().port}/?emulator`;
let naechsterPort = 9500 + Math.floor(Math.random() * 300), fehler = 0;
const pruefe = (text, ok, mehr = '') => { if (!ok) fehler++; console.log(`${ok ? 'ok    ' : 'FEHLER'} ${text}${mehr !== '' ? ` (${mehr})` : ''}`); };
const server = async (s) => ((await (await fetch(`${DB}/${s}?pageSize=300`, { headers: { authorization: 'Bearer owner' } })).json()).documents || []).map((d) => ({ id: d.name.split('/').pop(), ...d.fields }));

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

await frisch();
let [a, b, f] = await Promise.all([geraet('Cedrik'), geraet('Laura'), geraet('Fremd')]);
const alle = [a, b, f];
try {
  await a.anmelden('cedrik', 'falsch-falsch');
  pruefe('falsches Passwort: verständlicher Hinweis', await a.bis(`/stimmt nicht/.test(document.querySelector('.fehler')?.textContent)`) !== null);
  await Promise.all([a.anmelden('cedrik'), b.anmelden('laura'), f.anmelden('fremd')]);
  for (const [g, n] of [[a, 'Cedrik'], [b, 'Laura']]) { await g.bis(`document.querySelector('[name=vorname]')`); await g.tippe(`document.querySelector('[name=vorname]')`); await g.schreibe(n); await g.tippe(`document.querySelector('.anmeldung button:not(.auge)')`); }
  pruefe('angemeldet, leere Liste ohne Beispieldaten', (await Promise.all([a, b].map((g) => g.bis(`document.querySelector('[data-f=brauche]') && !document.querySelector('.gruppe') && !/wird geladen/.test(document.body.textContent)`)))).every((x) => x !== null));
  pruefe('fremder Zugang: Seite für den Code statt Liste', await f.bis(`!!document.querySelector('[data-anmeldung=haushalt]')`) !== null);

  await a.eintragen('Hafermilch');
  const t1 = await b.bis(b.kachel('hafermilch')); pruefe('Eintrag erscheint beim anderen', t1 !== null, `${t1} ms`);
  const laden = (l) => `document.querySelector('.dock [data-ziel=${l}]')`, reihe = `[...document.querySelectorAll('.dock [data-ziel]')].slice(0,3).map(k=>k.dataset.ziel).join()`;
  await a.halteUndZiehe(laden('dm'), laden('lidl'));
  const tl = await b.bis(`${reihe}==='lidl,dm,rewe'`, 20000); pruefe('Läden sortiert, volle zuerst: gilt auch beim anderen', tl !== null && await a.js(reihe) === 'lidl,dm,rewe', `${tl} ms, ${await b.js(reihe)}`);
  await a.js(`window.zurueck=0;window.weg=false;new MutationObserver(()=>{const da=!!${a.kachel('hafermilch')};if(!da)window.weg=true;else if(window.weg)window.zurueck++}).observe(document.querySelector('main'),{childList:true,subtree:true})`);
  await b.js(`document.title`); await a.abhaken('hafermilch');
  const t2 = await b.bis(`!${b.kachel('hafermilch')}`); pruefe('Abhaken wirkt beim anderen', t2 !== null, `${t2} ms`);
  await a.bis('window.weg', 8000); await warte(800); pruefe('beim Abhaken springt nichts zurück', await a.js('window.weg && window.zurueck===0'), await a.js('window.zurueck'));
  await a.tippe(`document.querySelector('[data-f=zurueck]')`);
  pruefe('„Rückgängig“ wirkt beim anderen', await b.bis(b.kachel('hafermilch')) !== null);
  pruefe('„Rückgängig“ löscht auch den Kauf', (await server('kaeufe')).length === 0);

  await a.netz(false);
  await a.eintragen('Brot'); await b.eintragen('Gurke');
  pruefe('ohne Netz eingetragen: sofort da, beim anderen noch nicht', await a.js(`!!${a.kachel('brot')}`) && !(await b.js(`!!${b.kachel('brot')}`)));
  await a.abhaken('hafermilch'); await b.abhaken('hafermilch');
  pruefe('Hinweis „Ohne Netz“ erscheint', await a.bis(`/Ohne Netz/.test(document.querySelector('.lage')?.textContent)`, 25000) !== null);
  await a.netz(true); await a.js(`window.dispatchEvent(new Event('online'))`);
  const t3 = await b.bis(b.kachel('brot'), 30000), t4 = await a.bis(a.kachel('gurke'), 30000);
  pruefe('wieder Netz: beide Listen gleich', t3 !== null && t4 !== null, `${t3} / ${t4} ms`);
  pruefe('Hinweis verschwindet', await a.bis(`!document.querySelector('.lage')`, 10000) !== null);
  await warte(500); pruefe('beide haken dasselbe ab: ein Kauf, nicht zwei', (await server('kaeufe')).length === 1, (await server('kaeufe')).length);

  await a.netz(false);
  await a.js(`${a.kachel('gurke')}.querySelector('.haupt').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))`); await a.bis(`document.querySelector('#blatt[open] [data-f=dringend]')`); await a.tippe(`document.querySelector('[data-f=dringend]')`); await a.js(`document.querySelector('#blatt').close()`);
  await b.abhaken('gurke'); await b.bis(`!${b.kachel('gurke')}`);
  await a.netz(true); await a.js(`window.dispatchEvent(new Event('online'))`);
  pruefe('ändern, was der andere abgehakt hat: bleibt abgehakt', await a.bis(`!${a.kachel('gurke')}`, 30000) !== null);
  await warte(800); pruefe('… und kommt nicht zurück', !(await b.js(`!!${b.kachel('gurke')}`)) && !(await a.js(`!!${a.kachel('gurke')}`)) && !(await server('liste')).some((e) => e.artikel?.stringValue === 'gurke'));

  await a.eintragen('Munkuss'); await b.bis(b.kachel('munkuss'));
  await a.js(`${a.kachel('munkuss')}.querySelector('.haupt').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))`); await a.bis(`document.querySelector('#blatt[open] [data-f=benennen]')`); await a.js(`document.querySelector('[data-f=benennen]').click()`);
  await a.bis(`document.querySelector('[data-symbol="🧁"]')`); // die hinteren Symbole kommen erst nach dem Aufgleiten
  await a.js(`document.querySelector('.benennen input').value='Mundkuss';document.querySelector('[data-symbol="🧁"]').click();document.querySelector('#blatt').close()`);
  pruefe('neuer Name und neues Symbol kommen beim anderen an', await b.bis(`/🧁/.test(${b.kachel('mundkuss')}?.innerText) && !${b.kachel('munkuss')}`) !== null);
  await b.abhaken('mundkuss'); await a.bis(`!${a.kachel('mundkuss')}`); await warte(1200); await a.eintragen('mundküsse');
  pruefe('die App merkt sich das Symbol', await b.bis(`/🧁/.test(${b.kachel('mundkuss')}?.innerText)`) !== null);
  await b.abhaken('mundkuss'); await a.bis(`!${a.kachel('mundkuss')}`);

  await a.eintragen('Linsen'); await a.eintragen('Reis'); await b.bis(b.kachel('reis'));
  const folge = (x, y, laden = 'lidl') => `(()=>{const r=[...document.querySelectorAll('.gruppe[data-abschnitt="${laden}"] [data-kachel]')].map(e=>e.dataset.kachel);return r.includes('${x}')&&r.indexOf('${x}')<r.indexOf('${y}')})()`;
  pruefe('vorher: Linsen vor Reis', await b.js(folge('linsen', 'reis')));
  let still = null;
  await a.ziehe(a.kachel('reis'), a.kachel('linsen'), async () => { await b.eintragen('Mehl'); await warte(600); still = await a.js(`!!document.querySelector('.fliegt') && !${a.kachel('mehl')}`); });
  pruefe('Eintrag vom anderen stört das Ziehen nicht', still === true);
  pruefe('… und ist nach dem Loslassen da', await a.bis(a.kachel('mehl')) !== null);
  pruefe('Verschieben kommt beim anderen an', await a.js(folge('reis', 'linsen')) && await b.bis(folge('reis', 'linsen')) !== null);
  const reis = (await server('artikel')).find((x) => x.id === 'reis');
  pruefe('der Platz steht richtig in der Datenbank', !!reis.platz?.mapValue?.fields?.lidl && !Object.keys(reis).some((k) => k.includes('.')), Object.keys(reis).join(' '));
  await a.ziehe(a.kachel('linsen'), `document.querySelector('[data-ziel=rewe]')`);
  pruefe('auf REWE gezogen: beim anderen auch bei REWE', await b.bis(`!!document.querySelector('.gruppe[data-abschnitt=rewe] [data-kachel=linsen]')`) !== null);
  await warte(700); await a.tippe(a.knopf('Rückgängig')); // die Meldung nimmt anfangs eine halbe Sekunde keine Tipps an
  pruefe('„Rückgängig“ bringt sie beim anderen zurück zu Lidl', await b.bis(folge('reis', 'linsen')) !== null);
  for (const x of ['linsen', 'reis', 'mehl']) { await b.abhaken(x); await a.bis(`!${a.kachel(x)}`); await warte(500); }

  await a.js(`document.querySelector('[data-f=listen]').click()`); await a.bis(`document.querySelector('[data-f=liste-zuhause]')`); await a.js(`document.querySelector('[data-f=liste-zuhause]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))`); await a.bis(`document.querySelector('[data-f=farbe-3]')`); await a.js(`document.querySelector('[data-f=farbe-3]').click();document.querySelector('#blatt .fertig').click()`);
  pruefe('neue Farbe von „Zuhause“ kommt beim anderen an', await b.bis(`document.documentElement.style.getPropertyValue('--ton')==='305'`) !== null); await warte(600);

  await a.netz(false); await a.eintragen('Tomaten'); await warte(700); await a.ende(true);
  a = await geraet('Cedrik', a.profil, true); alle.push(a);
  const t5 = await a.bis(a.kachel('tomaten'), 8000);
  pruefe('hart beendet, ohne Datenbank neu geöffnet: Liste samt neuem Eintrag da', t5 !== null && await a.js(`!!${a.kachel('brot')}`), `${t5} ms`);
  await a.sperre(false);
  const t6 = await b.bis(b.kachel('tomaten'), 40000); pruefe('wieder verbunden: Eintrag kommt beim anderen an', t6 !== null, `${t6} ms`);
  await warte(300); pruefe('… genau einmal', (await server('liste')).filter((e) => e.artikel?.stringValue === 'tomaten').length === 1);

  const einstellungen = async () => { await b.tippe(`document.querySelector('[data-f=einst]')`); await b.bis(`document.querySelector('#blatt[open] [data-f=konto]')`); await warte(600); await b.tippe(`document.querySelector('[data-f=konto]')`); await b.bis(b.knopf('Auf diesem Gerät abmelden')); await warte(600); await b.tippe(b.knopf('Auf diesem Gerät abmelden')); };
  await einstellungen(); await b.bis(b.knopf('Wirklich abmelden?')); await b.js(`document.querySelector('dialog[open]').close()`); await warte(500);
  await einstellungen(); pruefe('Abmelden fragt jedes Mal nach', await b.bis(b.knopf('Wirklich abmelden?')) !== null);
  await b.bis(b.knopf('Wirklich abmelden?')); await b.tippe(b.knopf('Wirklich abmelden?'));
  pruefe('abgemeldet: Anmeldeseite, keine Liste mehr auf dem Gerät', await b.bis(`document.querySelector('[data-anmeldung=nein]')`, 10000) !== null && await b.js(`!localStorage.getItem('einkauf-abgleich') && !localStorage.getItem('einkauf-wartend')`));
  pruefe('… die Liste auf dem Server bleibt', (await server('liste')).length === 2, (await server('liste')).length);
} catch (e) {
  fehler++; console.log('ABBRUCH', e.message);
  for (const g of [a, b, f]) console.log(`  ${g.name} zeigt:`, JSON.stringify(await Promise.race([g.js(`document.body.innerText.slice(0,200)+' | '+[...document.querySelectorAll('.anmeldung input')].map(i=>i.type+':'+i.value.length+':'+i.validity.valid)`), warte(1500, 'keine Antwort')]).catch((x) => x.message)));
}
for (const g of new Set([...alle, a])) for (const m of new Set(g.meldungen.filter((x) => !/transport errored|Could not reach Cloud Firestore/.test(x)))) console.log(`Meldung ${g.name}:`, String(m).slice(0, 220));
await Promise.all([a, b, f].map((g) => g.ende()));
for (const g of [a, b, f]) rmSync(g.profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
console.log(fehler ? `${fehler} Fehler` : 'Abgleich in Ordnung');
process.exit(fehler ? 1 : 0);

// Der Kurzbefehl „Auf die Einkaufsliste“ mit drei Geräten: Cedrik und Laura aus dem ersten Haushalt, „fremd“ aus einem anderen.
// Braucht den Firebase-Emulator (8080, 9099) mit firestore.rules, wie pruefe-abgleich.mjs. Aufruf: node tools/pruefe-kurzbefehl.mjs
import { rmSync, writeFileSync } from 'node:fs';
import { setTimeout as warte } from 'node:timers/promises';
import { frisch, DB } from './pruefe-regeln.mjs';
import { fehlerZahl, geraet, pruefe, server, zaehleFehler } from './geraet.mjs';

await frisch();
// Der fremde Haushalt ist schon gegründet
const lege = (pfad, fields) => fetch(`${DB}/${pfad}`, { method: 'PATCH', headers: { 'content-type': 'application/json', authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
await lege('haushalte/h2', { gruender: { stringValue: 'fremd' }, seit: { integerValue: '1' }, code: { stringValue: 'AAAAAAA1' }, mitglieder: { mapValue: { fields: { fremd: { mapValue: { fields: { name: { stringValue: 'Fremd' }, seit: { integerValue: '1' } } } } } } } });
await lege('nutzer/fremd', { haushalt: { stringValue: 'h2' } });
/** So wirft der Kurzbefehl ein: ohne Anmeldung, nur mit dem Zugang. */
const wirf = async (zugang, text, zeit = new Date().toISOString()) => (await fetch(`${DB}/briefkasten/${zugang}/post`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields: { text: { stringValue: text }, zeit: { stringValue: zeit } } }) })).status;
const bisServer = async (fn, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await warte(100)) if (await fn()) return true; return false; };
const zeilen = async () => (await server('liste')).map((e) => [e.artikel.stringValue, e.von.stringValue, e.notiz.stringValue]), leer = async (z) => !(await server(`briefkasten/${z}/post`)).length;
const auf = async (g, f) => { await g.js(`document.querySelector('[data-f=einst]').click()`); await g.bis(`document.querySelector('#blatt[open] [data-f=konto]')`); if (f) { await g.js(`document.querySelector('#blatt [data-f=${f}]').click()`); await g.bis(`document.querySelector('#blatt [data-f=kurzbefehl-an], #blatt [data-f=kurzbefehl-zugang]')`); } };
const zu = async (g) => { await g.js(`document.querySelector('#blatt .fertig').click()`); await g.bis(`!document.querySelector('#blatt').open`); }, zugangVon = (g) => g.js(`document.querySelector('#blatt [data-f=kurzbefehl-zugang]')?.value`);

let [a, b, f] = await Promise.all([geraet('Cedrik'), geraet('Laura'), geraet('Fremd')]); const alle = [a, b, f];
try {
  await Promise.all([a.anmelden('cedrik'), b.anmelden('laura'), f.anmelden('fremd')]);
  for (const [g, n] of [[a, 'Cedrik'], [b, 'Laura']]) { await g.bis(`document.querySelector('[name=vorname]')`); await g.tippe(`document.querySelector('[name=vorname]')`); await g.schreibe(n); await g.tippe(`document.querySelector('.anmeldung button:not(.auge)')`); }
  await Promise.all([a, b].map((g) => g.bis(`document.querySelector('[data-f=brauche]')`)));
  await f.bis(`document.querySelector('[data-f=start-lidl]')`, 10000); await f.js(`document.querySelector('[data-f=start-lidl]').click()`);
  for (let i = 0; i < 3 && !(await f.js(`!!document.querySelector('[data-f=einst]')`)); i++) { await f.js(`document.querySelector('[data-f=start-weiter]')?.click()`); await f.bis(`document.querySelector('[data-f=einst]')`, 1000); } // die Startfragen
  await auf(a, 'kurzbefehl'); pruefe('noch nicht eingerichtet: nur ein Knopf', await a.js(`!!document.querySelector('#blatt [data-f=kurzbefehl-an]')`));
  await a.js(`document.querySelector('[data-f=kurzbefehl-an]').click()`); await a.bis(`document.querySelector('#blatt [data-f=kurzbefehl-zugang]')`);
  const za = await zugangVon(a); pruefe('Zugang erscheint', /^[a-z2-9]{40}$/.test(za || '')); pruefe('Link zum Kurzbefehl', (await a.js(`document.querySelector('[data-f=kurzbefehl-laden]').href`)).endsWith('/Auf%20die%20Einkaufsliste.shortcut'));
  if (process.env.BILD) { await warte(600); writeFileSync(process.env.BILD, Buffer.from(await a.bild(), 'base64')); }
  await zu(a);
  await auf(b, 'kurzbefehl'); pruefe('Laura sieht Cedriks Zugang nicht, nur den Knopf', !(await zugangVon(b)) && !(await b.js(`document.body.innerText`)).includes(za));
  await b.js(`document.querySelector('[data-f=kurzbefehl-an]').click()`); await b.bis(`document.querySelector('#blatt [data-f=kurzbefehl-zugang]')`); const zb = await zugangVon(b); pruefe('Laura bekommt einen eigenen', /^[a-z2-9]{40}$/.test(zb || '') && zb !== za); await zu(b);

  pruefe('einwerfen geht ohne Anmeldung', await wirf(za, 'Milch, 2 Gurken und Brot') === 200);
  pruefe('kommt bei beiden an', (await Promise.all([a, b].map((g) => g.bis(`document.querySelector('.gruppe [data-kachel="milch"]') && document.querySelector('.gruppe [data-kachel="brot"]')`)))).every((x) => x !== null));
  const drei = await zeilen(); pruefe('drei Artikel, von Cedrik, mit Menge', drei.length === 3 && drei.every((x) => x[1] === 'cedrik') && drei.some((x) => /^gurke/.test(x[0]) && x[2] === '2'), JSON.stringify(drei)); pruefe('der Briefkasten ist leer', await bisServer(() => leer(za)));
  await wirf(zb, 'Hafermilch'); pruefe('Lauras Eintrag trägt ihren Namen', await bisServer(async () => (await zeilen()).some((x) => x[0] === 'hafermilch' && x[1] === 'laura')));
  const acht = ['Butter', 'Käse', 'Milch', 'Butter', 'Nudeln', 'Reis', 'Tomaten', 'Butter']; await Promise.all(acht.map((t, i) => wirf(i % 2 ? za : zb, t))); await bisServer(async () => await leer(za) && await leer(zb)); await warte(500);
  const jetzt = (await zeilen()).map((x) => x[0]), sichtbar = await a.js(`[...document.querySelectorAll('.gruppe [data-kachel]')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.left>=0&&r.left<innerWidth}).map(e=>e.dataset.kachel)`); pruefe('acht auf einmal, zwei Geräte räumen um die Wette: alles da, nichts doppelt zu sehen', ['butter', 'kaese', 'nudeln', 'reis', 'tomaten'].every((x) => jetzt.includes(x)) && new Set(jetzt).size === 9 && new Set(sichtbar).size === sichtbar.length && sichtbar.length === 9, JSON.stringify([jetzt, sichtbar]));

  await Promise.all(Array.from({ length: 6 }, (_, i) => wirf(i % 2 ? za : zb, i > 3 ? `${i} Honig` : 'Honig'))); await bisServer(async () => await leer(za) && await leer(zb)); await warte(300);
  pruefe('sechsmal dasselbe: eine Kachel', await a.js(`document.querySelectorAll('.seite:not([inert]) .gruppe [data-kachel=honig]').length`) === 1);

  await a.sperre(true); await a.js(`location.reload()`).catch(() => {}); await wirf(za, 'Zahnpasta'); pruefe('Cedriks Handy ist aus: Lauras trägt es ein, in seinem Namen', await b.bis(b.kachel('zahnpasta')) !== null && (await zeilen()).some((x) => x[0] === 'zahnpasta' && x[1] === 'cedrik'));
  await a.sperre(false); pruefe('und bei ihm steht es, sobald er wieder da ist', await a.bis(a.kachel('zahnpasta'), 45000) !== null);
  await Promise.all([a, b].map((g) => g.ende())); await wirf(zb, 'Eier'); await warte(500); pruefe('niemand hat Kauyo offen: Der Brief wartet', !(await leer(zb)));
  b = await geraet('Laura', b.profil); alle.push(b); pruefe('beim Öffnen steht er auf der Liste', await b.bis(b.kachel('eier'), 10000) !== null); pruefe('und der Briefkasten ist leer', await bisServer(() => leer(zb)));

  await auf(f); pruefe('Der andere Haushalt sieht nichts vom Kurzbefehl', !(await f.js(`!!document.querySelector('[data-f=kurzbefehl]')`)));
  pruefe('und bekommt nichts ab', !(await server('haushalte/h2/liste')).length && !(await f.js(`document.body.innerText`)).includes('Zahnpasta'));

  await auf(b, 'kurzbefehl'); const aus = `document.querySelector('[data-f=kurzbefehl-aus]')`; await b.js(`${aus}.click()`); pruefe('Ausschalten fragt nach', /Wirklich/.test(await b.js(`${aus}.textContent`))); await warte(900); // so lange ist das Bestätigen gegen Doppeltippen gesperrt
  if (process.env.BILD) writeFileSync(process.env.BILD.replace('.png', '-aus.png'), Buffer.from(await b.bild(), 'base64'));
  await b.js(`${aus}.click()`);
  pruefe('danach steht wieder nur der Knopf da', await b.bis(`document.querySelector('[data-f=kurzbefehl-an]')`) !== null); pruefe('Lauras alter Zugang gilt nicht mehr', await wirf(zb, 'Bier') === 403); pruefe('Cedriks gilt weiter', await wirf(za, 'Senf') === 200); await zu(b); pruefe('und kommt an', await b.bis(b.kachel('senf')) !== null);
} catch (e) { zaehleFehler(); console.log('ABBRUCH', e.message, e.stack.split('\n').slice(1, 4).join('\n')); }
for (const g of new Set([...alle, a])) for (const m of new Set(g.meldungen.filter((x) => !/transport errored|Could not reach Cloud Firestore|'Commit'.*failed-precondition/.test(x)))) { zaehleFehler(); console.log(`Meldung ${g.name}:`, String(m).slice(0, 200)); } // „failed-precondition“ heißt: Das andere Gerät war schneller, Firestore versucht es noch einmal
await Promise.all([a, b, f].map((g) => g.ende())); for (const g of [a, b, f]) rmSync(g.profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
console.log(fehlerZahl() ? `${fehlerZahl()} Fehler` : 'Kurzbefehl in Ordnung'); process.exit(fehlerZahl() ? 1 : 0);

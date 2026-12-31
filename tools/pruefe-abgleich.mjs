// Zwei echte Chrome-Fenster mit getrennten Profilen gegen die Test-Datenbank (Firebase-Emulator) (Ports 8080 und 9099).
// Aufruf: node tools/pruefe-abgleich.mjs
import { rmSync } from 'node:fs';
import { setTimeout as warte } from 'node:timers/promises';
import { frisch } from './pruefe-regeln.mjs';
import { fehlerZahl, geraet, pruefe, server, zaehleFehler } from './geraet.mjs';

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
  zaehleFehler(); console.log('ABBRUCH', e.message);
  for (const g of [a, b, f]) console.log(`  ${g.name} zeigt:`, JSON.stringify(await Promise.race([g.js(`document.body.innerText.slice(0,200)+' | '+[...document.querySelectorAll('.anmeldung input')].map(i=>i.type+':'+i.value.length+':'+i.validity.valid)`), warte(1500, 'keine Antwort')]).catch((x) => x.message)));
}
for (const g of new Set([...alle, a])) for (const m of new Set(g.meldungen.filter((x) => !/transport errored|Could not reach Cloud Firestore/.test(x)))) console.log(`Meldung ${g.name}:`, String(m).slice(0, 220));
await Promise.all([a, b, f].map((g) => g.ende()));
for (const g of [a, b, f]) rmSync(g.profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
const fehler = fehlerZahl();
console.log(fehler ? `${fehler} Fehler` : 'Abgleich in Ordnung');
process.exit(fehler ? 1 : 0);

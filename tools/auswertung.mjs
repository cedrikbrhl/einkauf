// Macht aus Käufen und Nutzungsprotokoll einen lesbaren Bericht. Läuft nur auf diesem Rechner, Daten und Bericht liegen in docs/ und kommen nie ins Repository.
//   node tools/auswertung.mjs hole [Zielordner]   wartet auf die Daten aus der angemeldeten Ansicht (HOLEN dort ausführen) und schreibt daten.json und bericht.md
//   node tools/auswertung.mjs daten.json [ab]     Bericht aus einer Datei, „ab“ z. B. 2026-12-22
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { artikelVon } from '../site/logic.js';
import { LAEDEN } from '../site/laeden.js';

const VON = 'http://localhost:8772', PORT = 8775, AB = '2026-12-22'; // davor: Übernahme aus Bring, keine echten Käufe
/** In der Seite auszuführen. Liest nur, und schickt nur an diesen Rechner. */
export const HOLEN = `(async()=>{const f=await import('/firebase/firebase-firestore.js'),a=await import('/firebase/firebase-app.js'),db=f.getFirestore(a.getApp()),d={am:Date.now()};
for(const s of ['artikel','liste','kaeufe','listen','protokoll'])try{d[s]=Object.fromEntries((await f.getDocs(f.collection(db,s))).docs.map(x=>[x.id,x.data()]))}catch(e){d[s]={};(d.fehlt??=[]).push(s+': '+e.code)}
await fetch('http://127.0.0.1:${PORT}/',{method:'POST',body:JSON.stringify(d)});return Object.fromEntries(Object.entries(d).map(([k,v])=>[k,typeof v==='object'&&!Array.isArray(v)?Object.keys(v).length:v]))})()`;

const MIN = 60e3, TAG = 864e5;
const datum = (ms, mehr = {}) => new Date(ms).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', ...mehr }), uhrzeit = { hour: '2-digit', minute: '2-digit' };
const gross = (wer) => (wer ? wer[0].toUpperCase() + wer.slice(1) : '?'), ladenName = (l) => LAEDEN[l]?.name || l;
const zaehle = (liste, von) => { const m = new Map(); for (const x of liste) { const k = von(x); m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
const reihe = (paare) => paare.map(([k, n]) => `${k} ${n}`).join(', ') || 'keine';

/** Käufe ohne Übernahme, Erinnerungen und Ausprobiertes (derselbe Artikel von derselben Person binnen fünf Minuten). */
export function echteKaeufe(daten, ab = AB) {
  const start = Date.parse(`${ab}T00:00:00+01:00`), alle = Object.values(daten.kaeufe).filter((k) => k.am >= start).sort((a, b) => a.am - b.am).map((k) => ({ ...k, ...(({ name, merk }) => ({ name, merk }))(artikelVon(daten, k.artikel)) }));
  const kauf = alle.filter((k) => !k.merk), echt = kauf.filter((k, i) => !kauf.slice(0, i).some((v) => v.artikel === k.artikel && v.von === k.von && k.am - v.am < 5 * MIN));
  return { echt, erinnerungen: alle.length - kauf.length, doppelt: kauf.length - echt.length };
}
/** Ein Einkauf: mindestens vier Artikel einer Person, nie mehr als 45 Minuten Pause. */
export function einkaeufe(kaeufe) {
  const fertig = [], offen = {};
  for (const k of kaeufe) { const e = offen[k.von]; if (e && k.am - e.at(-1).am < 45 * MIN) e.push(k); else fertig.push(offen[k.von] = [k]); }
  return fertig.filter((e) => e.length >= 4);
}
const FUNKTIONEN = { 'haken-alle': 'Abhaken in „Alle“', 'haken-laden': 'Abhaken im Laden', 'haken-liste': 'Abhaken in anderen Listen', erledigt: 'Erinnerung erledigt', eingetragen: 'Eintragen übers Feld', 'eingetragen-liste': 'Eintragen aus „Zuletzt“ und „Alle Artikel“', 'plus-am-laden': 'Plus am Laden', heruntergenommen: 'Von der Liste nehmen',
  details: 'Details geöffnet', 'gleich-details': 'Details gleich nach dem Eintragen', menge: 'Menge', detail: 'Übliche Details', dringend: 'Dringend', angebot: 'Angebot', 'angebot-tag': 'Angebot ab einem Tag', wennspasst: 'Wenn’s passt', merk: 'Erinnerung umgeschaltet', nurdiesmal: 'Nur für diesen Einkauf', fehlt: 'Gibt’s hier nicht', benennen: 'Artikel bearbeiten',
  gezogen: 'Kachel gezogen', gewischt: 'Seitlich gewischt', 'laden-leiste': 'Laden in der Leiste', 'laeden-sortiert': 'Läden sortiert', gruppen: 'Mit oder ohne Läden', 'haendler-app': 'Händler-App', listen: 'Listenübersicht', 'liste-gewechselt': 'Andere Liste', merkkopf: '„Nicht vergessen“ aufgeklappt', einst: 'Einstellungen', tipps: 'Tipps' };

export function bericht(daten, ab = AB) {
  const { echt, erinnerungen, doppelt } = echteKaeufe(daten, ab), jetzt = daten.am || Date.now(), z = [], sage = (...t) => z.push(...t);
  sage(`# Auswertung der Einkaufs-App, ${datum(jetzt, { year: 'numeric' })}`, '', `Käufe seit ${ab}. Nicht gezählt: ${doppelt} Wiederholungen binnen fünf Minuten (Ausprobiertes), ${erinnerungen} Erinnerungen.`, '', '## Was ihr einkauft', '');
  const sicher = echt.filter((k) => k.sicher).length;
  sage(`- **Käufe:** ${echt.length}. Nach Person: ${reihe(zaehle(echt, (k) => gross(k.von)))}. Nach Laden: ${reihe(zaehle(echt, (k) => ladenName(k.laden)))}.`,
    `- **Laden sicher bekannt:** ${sicher} von ${echt.length}. Bei den anderen wurde in „Alle“ abgehakt, dort nimmt die App den geplanten Laden an.`);
  const tage = zaehle([...new Set(echt.map((k) => `${k.artikel}|${datum(k.am)}`))], (x) => x.split('|')[0]).filter(([, n]) => n > 1);
  sage(`- **An mehreren Tagen gekauft:** ${tage.map(([id, n]) => `${artikelVon(daten, id).name} (${n} Tage)`).join(', ') || 'noch nichts'}.`);
  sage('', '### Einkäufe', '');
  for (const e of einkaeufe(echt)) sage(`- ${datum(e[0].am, uhrzeit)} bis ${datum(e.at(-1).am, uhrzeit).split(', ').at(-1)}, ${gross(e[0].von)}: ${e.length} Artikel (${reihe(zaehle(e, (k) => ladenName(k.laden)))})`);
  const alt = Object.values(daten.liste).map((e) => ({ ...e, name: artikelVon(daten, e.artikel).name, tage: (jetzt - e.seit) / TAG })).filter((e) => e.tage >= 1.5).sort((a, b) => b.tage - a.tage);
  sage('', '### Steht schon länger auf der Liste', '', ...(alt.length ? alt.map((e) => `- ${e.name}, seit ${datum(e.seit)}${e.wennspasst ? ' (wenn’s passt)' : ''}${e.angebot ? ' (Angebot)' : ''}`) : ['- nichts']));

  const blaetter = Object.values(daten.protokoll || {}).filter((b) => b.tag).sort((a, b) => a.tag.localeCompare(b.tag));
  sage('', '## Wie ihr die App bedient', '');
  if (!blaetter.length) return [...z, `Noch keine Aufzeichnung${daten.fehlt ? ` (${daten.fehlt.join(', ')})` : ''}.`, ''].join('\n');
  const personen = [...new Set(blaetter.map((b) => b.wer))].sort(), summe = (was, wer) => blaetter.filter((b) => !wer || b.wer === wer).reduce((s, b) => s + (b.zahlen[was] || 0), 0);
  const alleE = blaetter.flatMap((b) => b.ereignisse.map((e) => ({ ...e, wer: b.wer }))), nur = (was) => alleE.filter((e) => e.was === was);
  sage(`${blaetter[0].tag} bis ${blaetter.at(-1).tag}, ${new Set(blaetter.map((b) => b.geraet)).size} Geräte.`, '', `| Funktion | ${personen.map(gross).join(' | ')} |`, `|---|${personen.map(() => '---:|').join('')}`);
  const benutzt = Object.keys(FUNKTIONEN).filter((f) => summe(f)).sort((a, b) => summe(b) - summe(a));
  for (const f of ['geoeffnet', ...benutzt]) sage(`| ${FUNKTIONEN[f] || 'App geöffnet'} | ${personen.map((p) => summe(f, p)).join(' | ')} |`);
  sage('', `**Nie benutzt:** ${Object.keys(FUNKTIONEN).filter((f) => !summe(f)).map((f) => FUNKTIONEN[f]).join(', ') || 'nichts'}.`, '', '### Korrekturen', '',
    `- **Rückgängig:** ${reihe(zaehle(nur('zurueck'), (e) => e.von))}`,
    `- **Laden geändert:** ${reihe(zaehle(nur('laden'), (e) => `${e.artikel} (${ladenName(e.von)} → ${ladenName(e.nach)})`))}`,
    `- **Frage „künftig gleich hier?“:** ${reihe(zaehle(nur('lernfrage'), (e) => (e.ja ? 'Ja' : 'Nein')))}`,
    `- **Unbekannte Artikel:** ${reihe(zaehle(nur('unbekannt'), (e) => e.artikel))}`,
    `- **Bild passte nicht:** ${reihe(zaehle(nur('symbol'), (e) => e.artikel))}`,
    `- **Umbenannt:** ${reihe(zaehle(nur('umbenannt'), (e) => `${e.von} → ${e.nach}`))}`, '', '### Technik', '');
  const netz = nur('ohne-netz');
  sage(`- **„Ohne Netz“:** ${summe('ohne-netz')}-mal${netz.length ? `, im Schnitt ${Math.round(netz.reduce((s, e) => s + e.sekunden, 0) / netz.length)} s, davon ${netz.filter((e) => e.laut === 'online').length}-mal laut Gerät mit Netz` : ''}`,
    `- **Abgleich gestört:** ${reihe(zaehle(nur('abgleich'), (e) => e.fehler))}`, `- **Fehler im Code:** ${reihe(zaehle(nur('fehler'), (e) => `„${e.text}“ ${e.wo}`))}`, '');
  return z.join('\n');
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const [was, zwei] = process.argv.slice(2);
  if (was !== 'hole') console.log(bericht(JSON.parse(readFileSync(was, 'utf8')), zwei || AB));
  else {
    const ordner = zwei || new URL(`../docs/auswertungen/${new Date().toLocaleDateString('sv-SE')}/`, import.meta.url).pathname;
    const web = createServer((q, a) => {
      if (q.headers.origin !== VON) { a.writeHead(403); return a.end(); }
      a.setHeader('access-control-allow-origin', VON);
      if (q.method !== 'POST') { a.writeHead(204, { 'access-control-allow-private-network': 'true' }); return a.end(); }
      const teile = []; q.on('data', (t) => teile.push(t)).on('end', () => {
        const daten = JSON.parse(Buffer.concat(teile).toString()); a.end('ok');
        mkdirSync(ordner, { recursive: true }); writeFileSync(join(ordner, 'daten.json'), JSON.stringify(daten)); writeFileSync(join(ordner, 'bericht.md'), bericht(daten));
        console.log(`Bericht: ${join(ordner, 'bericht.md')}`); web.close(); web.closeAllConnections(); clearTimeout(ende);
      });
    }).listen(PORT, '127.0.0.1', () => console.log(HOLEN));
    const ende = setTimeout(() => { console.log('Keine Daten gekommen'); process.exit(1); }, 5 * MIN);
  }
}

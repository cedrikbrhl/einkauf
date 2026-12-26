// Kauyo: Aus den Tagessummen (nutzung.js) wird die Seite „Nutzung“. Nur Rechnen, kein Zeichnen.
import { FUNKTIONEN, DAUER, GERAETE, plusTage, montag } from './nutzung.js';
import { tagVon } from './protokoll.js';
const datum = (tag, wie) => new Date(`${tag}T12:00`).toLocaleDateString('de-DE', wie);
const ersterIm = (tag) => `${tag.slice(0, 7)}-01`, monatWeiter = (tag, n) => { const [j, m] = tag.split('-').map(Number); return tagVon(new Date(j, m - 1 + n, 1, 12).getTime()); };
export const ZEITEN = { woche: 'Woche', monat: 'Monat', alles: 'Alles' };

/** Der Zeitraum, in dem `tag` liegt: {von, bis, name}. */
export function zeitraum(art, tag, tage) {
  if (art === 'alles') { const alle = Object.keys(tage).sort(), von = alle[0] || tag; return { von, bis: tag, name: `Seit ${datum(von, { day: 'numeric', month: 'long', year: 'numeric' })}` }; }
  if (art === 'monat') return { von: ersterIm(tag), bis: plusTage(monatWeiter(tag, 1), -1), name: datum(tag, { month: 'long', year: 'numeric' }) };
  const von = montag(tag), bis = plusTage(von, 6), gleich = von.slice(0, 7) === bis.slice(0, 7);
  return { von, bis, name: `${gleich ? `${Number(von.slice(8))}.` : datum(von, { day: 'numeric', month: 'short' })} bis ${datum(bis, { day: 'numeric', month: gleich ? 'long' : 'short' })}` };
}
/** Ein Tag im Zeitraum davor oder danach. null, wenn dort nichts sein kann. */
export function nachbar(art, tag, n, tage, heute) {
  if (art === 'alles') return null;
  const z = zeitraum(art, tag), neu = art === 'monat' ? monatWeiter(tag, n) : plusTage(z.von, 7 * n), erster = Object.keys(tage).sort()[0];
  return neu > heute || !erster || zeitraum(art, neu).bis < erster ? null : neu;
}
const sauber = (n) => (Number.isFinite(n) && n > 0 ? n : 0);

export function bericht(tage, art, tag, heute) {
  const z = zeitraum(art, tag, tage), summe = {}, wert = (t, was) => sauber(tage[t]?.[was]), s = (was) => summe[was] || 0;
  const da = Object.keys(tage).filter((t) => t >= z.von && t <= z.bis).sort();
  for (const t of da) for (const was of Object.keys(tage[t])) summe[was] = s(was) + wert(t, was);
  const kurz = { woche: 'w', monat: 'm', alles: 'e' }[art]; // so zählt jedes Gerät in jedem Zeitraum genau einmal
  const verlauf = [];
  if (art === 'alles') for (let m = ersterIm(z.von); m <= z.bis; m = monatWeiter(m, 1)) verlauf.push({ kurz: datum(m, { month: 'short' }), lang: datum(m, { month: 'long', year: 'numeric' }), wert: da.filter((t) => t.startsWith(m.slice(0, 7))).reduce((n, t) => n + wert(t, 'auf'), 0) });
  else for (let t = z.von; t <= z.bis; t = plusTage(t, 1)) verlauf.push({ kurz: art === 'woche' ? datum(t, { weekday: 'short' }) : String(Number(t.slice(8))), lang: datum(t, { weekday: 'short', day: 'numeric', month: 'short' }), wert: wert(t, 'auf'), spaeter: t > heute });
  const fassungen = {};
  for (const t of da) for (const was of Object.keys(tage[t])) { const [, f, w] = /^v-([0-9a-f]{7}|offen)-(auf|fehler|abriss|abgleich)$/.exec(was) || []; if (f) { const x = fassungen[f] ??= { fassung: f, auf: 0, fehler: 0, abriss: 0, abgleich: 0 }; x[w] += wert(t, was); x.zuletzt = t; } }
  const funktionen = Object.entries(FUNKTIONEN).map(([was, name]) => ({ name, wert: s(`k-${was}`) })).sort((a, b) => b.wert - a.wert);
  const reif = Object.keys(tage).filter((t) => t <= plusTage(heute, -14)), ueber = (was) => reif.reduce((n, t) => n + wert(t, was), 0);
  return {
    ...z, auf: s('auf'), geraete: s(`${kurz}-geraete`), neu: s('e-geraete'), schnitt: s('auf') ? s('sek') / s('auf') : 0, verlauf,
    dauer: DAUER.map(([was, , name]) => ({ name, wert: s(was) })),
    arten: Object.entries(GERAETE).map(([was, name]) => ({ name, wert: s(`${kurz}-${was}`) })).filter((x) => x.wert).sort((a, b) => b.wert - a.wert),
    app: s(`${kurz}-app`), browser: s(`${kurz}-browser`),
    funktionen: funktionen.filter((f) => f.wert), nie: funktionen.filter((f) => !f.wert).map((f) => f.name),
    einstieg: { neu: s('e-geraete'), eingetragen: Math.min(s('eingetragen'), s('e-geraete')) }, wieder: { von: ueber('e-geraete'), da: Math.min(ueber('wieder'), ueber('e-geraete')) },
    probleme: Object.values(fassungen).sort((a, b) => b.zuletzt.localeCompare(a.zuletzt) || b.auf - a.auf),
  };
}
export const dauerText = (sek) => (sek < 60 ? `${Math.round(sek)} Sek.` : sek < 600 ? `${(Math.round(sek / 6) / 10).toLocaleString('de-DE')} Min.` : `${Math.round(sek / 60)} Min.`);

/** Zum Weitergeben. */
export function berichtText(b) {
  const zeilen = (liste) => liste.filter((x) => x.wert).map((x) => `${x.name}: ${x.wert}`).join('\n') || 'nichts';
  return [`Kauyo, Nutzung: ${b.name}`, `Geöffnet: ${b.auf}, Geräte: ${b.geraete} (neu: ${b.neu}), im Schnitt ${dauerText(b.schnitt)}`, `Verlauf\n${zeilen(b.verlauf.map((v) => ({ name: v.lang, wert: v.wert })))}`, `Dauer\n${zeilen(b.dauer)}`, `Geräte\n${zeilen(b.arten)}\nVom Home-Bildschirm: ${b.app}, im Browser: ${b.browser}`,
    `Benutzt\n${zeilen(b.funktionen)}`, `Nicht benutzt: ${b.nie.join(', ') || 'nichts'}`, `Einstieg: ${b.einstieg.eingetragen} von ${b.einstieg.neu} neuen Geräten haben etwas eingetragen`, `Eine Woche später wieder da: ${b.wieder.da} von ${b.wieder.von}`,
    `Probleme\n${b.probleme.map((p) => `${p.fassung}: ${p.auf} Mal geöffnet, ${p.fehler} Fehler, ${p.abriss} Aussetzer, ${p.abgleich} Störungen beim Abgleich`).join('\n') || 'keine'}`].join('\n\n');
}

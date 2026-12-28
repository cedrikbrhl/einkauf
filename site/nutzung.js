// Kauyo: Wie wird die App benutzt? Gezählt wird nur mit Erlaubnis, und hinaus gehen nur Zahlen, die in der Datenbank sofort in der Tagessumme aller aufgehen.
// Kein Name, keine Kennung von Gerät oder Haushalt, keine Artikel, keine Listen, keine Uhrzeit. Was das Gerät schon gemeldet hat, weiß nur das Gerät selbst.
import { tagVon } from './protokoll.js';
const ORT = 'einkauf-nutzung', FRAGEN = 3, PAUSE = 5 * 60e3, STILL = 30 * 60e3, RUHE = 60e3, HOECHSTENS = 20, ZU_ALT = 45, EINSTIEG = 30;

/** Was gezählt wird, mit dem Namen auf der Seite „Nutzung“. Was hier nicht steht, geht nie hinaus. */
export const FUNKTIONEN = {
  eingetragen: 'Mit dem Plus eingetragen', 'eingetragen-liste': 'Vorschlag angetippt', 'plus-am-laden': 'Plus an einem Laden',
  'haken-alle': 'Abgehakt in „Alle“', 'haken-laden': 'Abgehakt im Laden', 'haken-liste': 'Abgehakt auf anderen Listen', erledigt: 'Erinnerung erledigt', zurueck: 'Rückgängig',
  details: 'Details geöffnet', menge: 'Menge geändert', dringend: '„Dringend“', angebot: '„Angebot“', wennspasst: '„Wenn’s passt“', laden: 'Laden geändert', fehlt: '„Gibt’s hier nicht“', gezogen: 'Kachel verschoben', umbenannt: 'Artikel umbenannt', symbol: 'Symbol geändert',
  'laden-leiste': 'Laden unten gewählt', gewischt: 'Zur Seite gewischt', gruppen: 'Mit oder ohne Läden', 'laeden-sortiert': 'Läden sortiert', 'haendler-app': 'Händler-App geöffnet',
  listen: 'Listen geöffnet', 'liste-gewechselt': 'Liste gewechselt', privat: '„Nur für mich“ eingeschaltet', einladen: 'Jemanden eingeladen', weitergeben: 'Kauyo weitergegeben',
  einst: 'Einstellungen geöffnet', tipps: 'Tipps gelesen', melden: 'Rückmeldung geschrieben', aktualisiert: 'Zum Aktualisieren gezogen',
};
export const DAUER = [['d-10s', 10, 'Unter 10 Sekunden'], ['d-1m', 60, '10 Sekunden bis 1 Minute'], ['d-3m', 180, '1 bis 3 Minuten'], ['d-10m', 600, '3 bis 10 Minuten'], ['d-lang', Infinity, 'Über 10 Minuten']];
export const GERAETE = { iphone: 'iPhone', ipad: 'iPad', android: 'Android', mac: 'Mac', windows: 'Windows', anderes: 'Anderes Gerät' };
export const geraeteArt = (ua = '', finger = 0) => (/iPhone/.test(ua) ? 'iphone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && finger > 1) ? 'ipad' : /Android/.test(ua) ? 'android' : /Macintosh/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'windows' : 'anderes');

const mittag = (tag) => { const [j, m, t] = tag.split('-').map(Number); return new Date(j, m - 1, t, 12); };
export const plusTage = (tag, n) => { const d = mittag(tag); d.setDate(d.getDate() + n); return tagVon(d.getTime()); };
export const tageBis = (von, bis) => Math.round((mittag(bis) - mittag(von)) / 864e5);
export const montag = (tag) => plusTage(tag, -((mittag(tag).getDay() + 6) % 7));

/** Liest und schreibt jedes Mal frisch: So überschreiben sich zwei offene Fenster nicht. `gilt`: Wird hier überhaupt gezählt? */
export function nutzbuch({ ablage, gilt = true, art = 'anderes', wo = 'browser', fassung = () => '', jetzt = Date.now }) {
  const leer = (ja = null) => ({ ja, gefragt: 0, offen: {} });
  let ersatz = leer();
  const lies = () => { try { const b = JSON.parse(ablage.getItem(ORT)); return b && typeof b.offen === 'object' && b.offen ? b : leer(); } catch { return ersatz; } };
  const lege = (b) => { ersatz = b; try { ablage.setItem(ORT, JSON.stringify(b)); } catch { /* voll oder gesperrt: gilt nur bis zum Schließen */ } };
  const heute = () => tagVon(jetzt());
  const plus = (b, tag, was, n = 1) => { const t = b.offen[tag] ??= {}; t[was] = (t[was] || 0) + n; if (!t[was]) delete t[was]; };
  const jeFassung = (b, tag, was) => plus(b, tag, `v-${/^[0-9a-f]{7}/.exec(fassung())?.[0] || 'offen'}-${was}`);
  const tue = (fn) => { const b = lies(); if (!gilt || b.ja !== true) return; fn(b); lege(b); };

  /** Zum ersten Mal an diesem Tag, in dieser Woche, in diesem Monat, überhaupt? So lassen sich Geräte zählen, ohne eines wiederzuerkennen. */
  function neuerTag(b) {
    const tag = heute(), alt = b.tag; if (alt && tag <= alt) return;
    const erste = !b.seit; b.seit ||= tag; b.tag = tag;
    const zeiten = ['t', ...(!alt || montag(alt) !== montag(tag) ? ['w'] : []), ...(alt?.slice(0, 7) !== tag.slice(0, 7) ? ['m'] : []), ...(erste ? ['e'] : [])];
    for (const z of zeiten) for (const was of ['geraete', art, wo]) plus(b, tag, `${z}-${was}`);
    const alter = tageBis(b.seit, tag); if (!b.wieder && alter >= 7 && alter < 14) { b.wieder = true; plus(b, b.seit, 'wieder'); }
  }
  function dauere(b, ms) {
    const v = b.besuch, vorher = Math.floor(v.ms / 1e3); v.ms += ms; v.zuletzt = jetzt();
    const dazu = Math.floor(v.ms / 1e3) - vorher; if (dazu) plus(b, v.tag, 'sek', dazu);
    const [dauer] = DAUER.find(([, bis]) => v.ms / 1e3 < bis); if (dauer === v.dauer) return;
    if (v.dauer) plus(b, v.tag, v.dauer, -1); plus(b, v.tag, dauer); v.dauer = dauer;
  }
  const beginne = (b) => { b.besuch = { tag: heute(), ms: 0, zuletzt: jetzt() }; plus(b, heute(), 'auf'); jeFassung(b, heute(), 'auf'); dauere(b, 0); };
  const hatEingetragen = (b) => { if (b.eingetragen || !b.seit) return; b.eingetragen = true; if (tageBis(b.seit, heute()) <= EINSTIEG) plus(b, b.seit, 'eingetragen'); };

  const buch = {
    gilt: () => gilt,
    an: () => gilt && lies().ja === true,
    /** Höchstens dreimal und nie zweimal am selben Tag. Wer nicht antwortet, will wohl nicht. */
    darfFragen() { const b = lies(); return gilt && b.ja === null && b.gefragt < FRAGEN && b.gefragtAm !== heute(); },
    gefragt() { const b = lies(); b.gefragt++; b.gefragtAm = heute(); lege(b); },
    /** `schon`: hat auf diesem Konto bereits etwas eingetragen. */
    schalte(ja, schon = false) { lege(leer(ja)); if (ja) { buch.komm(); if (schon) tue(hatEingetragen); } },
    /** Die App ist zu sehen: geöffnet oder nach kurzer Pause zurück. */
    komm: () => tue((b) => { neuerTag(b); const still = jetzt() - b.besuch?.zuletzt; if (still >= 0 && still <= PAUSE) b.besuch.zuletzt = jetzt(); else beginne(b); }),
    /** Jemand tut etwas oder geht. Liegt das Gerät nur offen herum, zählt davon höchstens eine Minute. */
    regung: () => tue((b) => { neuerTag(b); const still = jetzt() - b.besuch?.zuletzt; if (still >= 0 && still <= STILL) dauere(b, Math.min(still, RUHE)); else beginne(b); }),
    zaehle: (was, mehr) => tue((b) => {
      const tag = heute(), problem = was === 'fehler' || was === 'abgleich' ? was : was === 'ohne-netz' && mehr?.laut === 'online' ? 'abriss' : null;
      if (problem) { if (b.probleme?.tag !== tag) b.probleme = { tag, zahl: 0 }; if (b.probleme.zahl++ < HOECHSTENS) jeFassung(b, tag, problem); return; }
      if (!Object.hasOwn(FUNKTIONEN, was)) return;
      plus(b, tag, `k-${was}`); if (was.startsWith('eingetragen')) hatEingetragen(b);
    }),
    /** [[tag, {was: zahl}]] */
    offen() { const b = lies(), ab = plusTage(heute(), -ZU_ALT); return gilt && b.ja === true ? Object.entries(b.offen).filter(([tag, z]) => tag >= ab && Object.keys(z).length) : []; },
    gesendet: (tag, zahlen) => tue((b) => {
      for (const [was, n] of Object.entries(zahlen)) plus(b, tag, was, -n);
      const ab = plusTage(heute(), -ZU_ALT); for (const [t, z] of Object.entries(b.offen)) if (t < ab || !Object.keys(z).length) delete b.offen[t];
    }),
    vergiss() { ersatz = leer(); try { ablage.removeItem(ORT); } catch { /* gesperrt */ } },
  };
  return buch;
}

/** Schickt die Zahlen, während die App zu sehen ist. Beim Weglegen lieber nicht: Käme die Antwort nicht mehr an, zählte alles doppelt. `allein`: nur ein Fenster zugleich. */
export function nutzversand({ buch, melde, bereit, allein = (fn) => fn() }) {
  let unterwegs = false, verboten = false;
  return async () => {
    if (unterwegs || verboten || !bereit()) return;
    unterwegs = true;
    try { await allein(async () => { for (const [tag, zahlen] of buch.offen()) { if (!buch.an()) break; await melde(tag, zahlen); buch.gesendet(tag, zahlen); } }); } catch (e) { verboten = e?.code === 'permission-denied'; } finally { unterwegs = false; }
  };
}

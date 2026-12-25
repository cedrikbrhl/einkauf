// Kauyo: Für welche Artikel fehlt noch ein Bild? Wer es erlaubt, meldet das Wort, damit Bilder nachkommen können.
// Es geht nur das Wort selbst hinaus und je Gerät nur einmal. Kein Name, kein Haushalt, keine Uhrzeit.
import { tagVon } from './protokoll.js';
const ORT = 'einkauf-woerter', FRAGEN = 3, HOECHSTENS = 500;

/** Das Wort zum Melden oder null. Was nach etwas Persönlichem aussieht, bleibt auf dem Gerät: Zahlen, Adressen, „Geschenk für Oma“, ganze Sätze. */
export function wortFuer(name) {
  const wort = String(name).normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  if (wort.length < 3 || wort.length > 40 || !/^\p{L}[\p{L} \-]*$/u.test(wort)) return null;
  const teile = wort.split(' ');
  return teile.length > 3 || teile.some((t) => ['für', 'von', 'vom', 'bei', 'mama', 'papa', 'oma', 'opa'].includes(t)) ? null : wort;
}

export function sammelbuch({ ablage }) {
  let b = null;
  try { b = JSON.parse(ablage.getItem(ORT)); } catch { /* gesperrt oder kaputt: neu anfangen */ }
  const leer = () => ({ erlaubt: null, gefragt: 0, offen: [], fertig: [] });
  if (!Array.isArray(b?.offen) || !Array.isArray(b.fertig)) b = leer();
  const sichere = () => { try { ablage.setItem(ORT, JSON.stringify(b)); } catch { /* voll: gilt nur bis zum Schließen */ } };
  return {
    an: () => b.erlaubt === true,
    /** Gefragt wird höchstens dreimal. Wer nicht antwortet, will wohl nicht. */
    darfFragen: () => b.erlaubt === null && b.gefragt < FRAGEN,
    gefragt() { b.gefragt++; sichere(); },
    schalte(ja) { b.erlaubt = ja; if (!ja) b.offen = []; sichere(); },
    merke(wort) {
      if (b.erlaubt !== true || !wort || b.offen.includes(wort) || b.fertig.includes(wort) || b.offen.length >= HOECHSTENS) return;
      b.offen.push(wort); sichere();
    },
    offen: () => [...b.offen],
    gesendet(wort) { b.offen = b.offen.filter((w) => w !== wort); b.fertig = [...b.fertig, wort].slice(-HOECHSTENS); sichere(); },
    vergiss() { b = leer(); try { ablage.removeItem(ORT); } catch { /* gesperrt */ } },
  };
}

/** Schickt die Wörter in Ruhe ab. Klappt es nicht, bleiben sie liegen und niemand merkt etwas davon. */
export function wortversand({ buch, melde, bereit, jetzt = Date.now }) {
  let unterwegs = false, verboten = false;
  return async () => {
    if (unterwegs || verboten || !buch.an() || !bereit()) return;
    unterwegs = true;
    try { for (const w of buch.offen()) { if (!buch.an()) break; await melde(w, tagVon(jetzt())); buch.gesendet(w); } } catch (e) { verboten = e?.code === 'permission-denied'; } finally { unterwegs = false; }
  };
}

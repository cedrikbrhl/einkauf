// Einkauf: ein kleines Nutzungsprotokoll, nur für Cedrik und Laura. Es zählt, welche Funktionen benutzt werden, und hält fest, was korrigiert wird oder hakt.
// Was jemand kauft, steht schon in den Käufen und wird hier nicht noch einmal aufgeschrieben.
// Je Gerät und Tag ein Blatt, dazu je Monat eine Summe ohne Einzelheiten. Die Tage verschwinden nach 90 Tagen, die Summen bleiben für den Jahresrückblick. Alles liegt zuerst auf dem Gerät und geht gesammelt in die eigene Datenbank, nie an andere Dienste.
export const TAGE = 90; // so lange bleibt es liegen
const BUCH = 'einkauf-protokoll', AUS = 'einkauf-protokoll-aus', HOECHSTENS = 300, FEHLER = 10, BEHALTEN = 14;
const zwei = (n) => String(n).padStart(2, '0');
export const tagVon = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`; };
export const grenze = (jetzt) => tagVon(jetzt - TAGE * 864e5);

/** `vorgabe`: Wird mitgeschrieben, solange niemand den Schalter berührt hat? */
export function protokollbuch({ ablage, wer, art, neueId, vorgabe = () => true, jetzt = Date.now }) {
  const lies = (k) => { try { return ablage.getItem(k); } catch { return null; } };
  const lege = (k, v) => { try { ablage.setItem(k, v); } catch { /* voll oder gesperrt: nur im Arbeitsspeicher */ } };
  let buch = null, uhr = 0;
  try { buch = JSON.parse(lies(BUCH)); } catch { /* kaputt: neu anfangen */ }
  const leer = () => ({ geraet: neueId(), blaetter: {}, monate: {} }), neuesBlatt = () => ({ zahlen: {}, ereignisse: [], stand: 0, gesendet: 0 });
  if (!buch?.geraet || !buch.blaetter || !buch.monate) buch = leer();
  let aus = lies(AUS) ?? null;
  const an = () => (aus === null ? vorgabe() : !aus);

  const sichere = () => { clearTimeout(uhr); uhr = 0; if (an()) lege(BUCH, JSON.stringify(buch)); };
  const sichereBald = () => { if (!uhr) { uhr = setTimeout(sichere, 1000); uhr.unref?.(); } };
  function blattVonHeute() {
    const tag = tagVon(jetzt());
    if (!buch.blaetter[tag]) {
      const alt = tagVon(jetzt() - BEHALTEN * 864e5);
      for (const [t, b] of Object.entries(buch.blaetter)) if (b.gesendet === b.stand || t < alt) delete buch.blaetter[t];
      for (const [m, b] of Object.entries(buch.monate)) if (b.gesendet === b.stand && m < tag.slice(0, 7)) delete buch.monate[m];
      buch.blaetter[tag] = neuesBlatt();
    }
    return buch.blaetter[tag];
  }
  return {
    an,
    schalte(neu) {
      aus = neu ? '' : 'ja'; lege(AUS, aus);
      if (!neu) { buch = leer(); /* neue Kennung: Sonst überschriebe ein Neuanfang die alte Monatssumme */ clearTimeout(uhr); uhr = 0; lege(BUCH, JSON.stringify(buch)); }
    },
    /** Zählt `was`. Mit `mehr` steht es auch einzeln mit Uhrzeit da. */
    notiere(was, mehr) {
      if (!an() || !wer()) return;
      const b = blattVonHeute(), zahl = b.zahlen[was] = (b.zahlen[was] || 0) + 1;
      const m = buch.monate[tagVon(jetzt()).slice(0, 7)] ??= neuesBlatt(); m.zahlen[was] = (m.zahlen[was] || 0) + 1;
      for (const x of [b, m]) { x.wer = wer(); x.stand++; }
      if (mehr && b.ereignisse.length < HOECHSTENS && (was !== 'fehler' || zahl <= FEHLER)) b.ereignisse.push({ was, am: jetzt(), ...mehr });
      sichereBald();
    },
    sichere,
    /** Neue Person oder neuer Haushalt auf diesem Gerät: Das Alte gehört dort nicht hinein. */
    vergiss() { buch = leer(); clearTimeout(uhr); uhr = 0; try { ablage.removeItem(BUCH); } catch { /* gesperrt */ } },
    /** Was noch hinaus muss: [{id, stand, daten}]. */
    offen() {
      const hinaus = (blaetter, daten) => Object.entries(blaetter).filter(([, b]) => b.stand !== b.gesendet).map(([k, b]) => ({ id: `${k}_${buch.geraet}`, stand: b.stand, daten: { geraet: buch.geraet, wer: b.wer, art, zahlen: { ...b.zahlen }, ...daten(k, b) } }));
      return an() ? [...hinaus(buch.blaetter, (tag, b) => ({ tag, ereignisse: [...b.ereignisse] })), ...hinaus(buch.monate, (monat) => ({ monat }))] : [];
    },
    gesendet({ daten, stand }) { const b = daten.geraet === buch.geraet && (daten.tag ? buch.blaetter[daten.tag] : buch.monate[daten.monat]); if (b) { b.gesendet = stand; sichereBald(); } },
  };
}

/** Schickt das Protokoll in Ruhe ab. Klappt es nicht, stört das nie: Es bleibt liegen und geht beim nächsten Mal mit. */
export function versand({ buch, tor, bereit }) {
  let unterwegs = false, verboten = false;
  return async () => {
    if (unterwegs || verboten || !bereit()) return;
    unterwegs = true;
    try { for (const blatt of buch.offen()) { await tor.schreibe(blatt.id, blatt.daten); buch.gesendet(blatt); } } catch (e) { verboten = e?.code === 'permission-denied'; } finally { unterwegs = false; }
  };
}

/** Bedienung, die sich am Knopf erkennen lässt (`data-f`). So muss nicht jeder Knopf selbst mitschreiben. */
const KNOEPFE = [
  [/^(dringend|angebot|wennspasst|merk|nurdiesmal|benennen|einst|listen|brauche|merkkopf|fehlt)$/, (f) => f],
  [/^app(-|$)/, () => 'haendler-app'], [/^laden-/, () => 'laden-leiste'], [/^menge-/, () => 'menge'], [/^detail-/, () => 'detail'], [/^ab-\d/, () => 'angebot-tag'],
  [/^gleich-details$/, () => 'gleich-details'], [/^gleich-merk$/, () => 'merk'], [/^gleich-\d$/, () => 'menge'], [/^gleich-(?!zurueck)/, () => 'detail'],
];
export const knopfName = (f) => { const k = KNOEPFE.find(([muster]) => muster.test(f || '')); return k ? k[1](f) : null; };

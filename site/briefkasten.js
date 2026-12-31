// Kauyo: Briefkasten. Hier wirft der Kurzbefehl vom iPhone etwas ein, ohne dass Kauyo offen ist. Das nächste Gerät aus dem Haushalt trägt es auf „Zuhause“ ein.
// Kennt Firebase nicht, nur ein „Fach“:
//   lausche(melde({ kaesten: [{ zugang, uid, von }], briefe: [{ zugang, id, zeit }] }), fehler()) → beenden()
//   nimm(zugang, id, mache(brief) → ops) → Promise mit den ops. Nimmt den Brief heraus und trägt ein, in einem Schritt: nichts doppelt, nichts verloren.
import { anwenden, eintragen, nurListe, zerlege, ZUHAUSE } from './logic.js';

/** Der Zugang ist das ganze Geheimnis: 40 zufällige Zeichen, ohne Verwechselbares. */
export const neuerZugang = () => [...crypto.getRandomValues(new Uint8Array(40))].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const HOECHSTENS = 40, ALT = 60 * 864e5, warte = (ms) => new Promise((r) => setTimeout(r, ms));

/** Was ein Brief auf der Liste ändert, so als hätte `von` es dort eingetippt. Private Listen kennt er nicht. */
export function opsAus({ text, zeit }, { stand, von, jetzt, neueId }) {
  const am = Date.parse(zeit), seit = am <= jetzt && am > jetzt - ALT ? am : jetzt;
  let hier = nurListe(stand, ZUHAUSE); const ops = [];
  for (const t of zerlege(hier, typeof text === 'string' ? text : '').filter((x) => /\p{L}/u.test(x.name)).slice(0, HOECHSTENS)) {
    const r = eintragen(hier, t.name, { jetzt: seit, ich: von, neueId, ansicht: 'alle', liste: ZUHAUSE, notiz: t.notiz });
    if (r?.ops.length) { ops.push(...r.ops); hier = anwenden(hier, r.ops); }
  }
  return ops;
}

/** `ich`: das eigene Konto. `bereit()`: Ist der Stand vom Server da? Vorher wüsste er nicht, was schon auf der Liste steht. */
export function starteBriefkasten({ fach, ich, stand, bereit, neueId, beiStatus = () => {}, nochmal = 8000, sichtbar = 3000 }) {
  const wartend = new Map(); let kaesten = null, ende = false, laeuft = false, uhr = 0, hoerUhr = 0, versuche = 0, beenden = null;
  const meine = () => kaesten.filter((k) => k.uid === ich).map((k) => k.zugang), halte = (fn, ms) => { const u = setTimeout(fn, ms); u.unref?.(); return u; };
  async function leere() {
    if (laeuft || ende || !kaesten || !bereit()) return;
    laeuft = true; clearTimeout(uhr);
    while (wartend.size && !ende && bereit()) {
      const [k, b] = [...wartend].sort(([, x], [, y]) => (x.zeit < y.zeit ? -1 : 1))[0], von = kaesten.find((x) => x.zugang === b.zugang)?.von;
      if (!von) { wartend.delete(k); continue; } // der Kasten wurde gerade weggeräumt
      try {
        const ops = await fach.nimm(b.zugang, b.id, (brief) => opsAus(brief, { stand: stand(), von, jetzt: Date.now(), neueId }));
        wartend.delete(k); versuche = 0;
        // Der nächste Brief muss sehen, was dieser eingetragen hat. Sonst stünde „Milch“ zweimal da.
        const neu = ops.filter((o) => o.typ === 'set').map((o) => o.id);
        for (let i = 0; wartend.size && i < sichtbar / 25 && !ende && !neu.every((id) => stand().liste[id]); i++) await warte(25);
      } catch { uhr = halte(leere, nochmal * 2 ** Math.min(versuche++, 5)); break; }
    }
    laeuft = false;
  }
  function horche() {
    clearTimeout(hoerUhr); hoerUhr = 0; beenden?.(); if (ende) return;
    beenden = fach.lausche(({ kaesten: neu, briefe = [] }) => {
      if (ende) return;
      if (neu) { const vorher = JSON.stringify(kaesten); kaesten = neu; if (JSON.stringify(neu) !== vorher) beiStatus(); }
      for (const b of briefe) wartend.set(`${b.zugang}/${b.id}`, b);
      leere();
    }, () => { if (ende) return; clearTimeout(hoerUhr); hoerUhr = halte(horche, nochmal * 4); });
  }
  horche();
  return {
    /** undefined: Der Server hat noch nicht geantwortet. null: noch nicht eingerichtet. */
    get zugang() { return kaesten ? meine()[0] ?? null : undefined; },
    wecke() { if (hoerUhr) horche(); leere(); },
    richteEin: (von) => fach.richteEin(neuerZugang(), von),
    schliesse: () => fach.schliesse(meine()),
    beende() { ende = true; clearTimeout(uhr); clearTimeout(hoerUhr); beenden?.(); },
  };
}

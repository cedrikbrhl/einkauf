// Kauyo: herunterziehen und aktualisieren. Hilft, wenn der Abgleich einmal hängt.
// Verbindet neu, fragt den Server und sucht nebenbei nach einer neuen Version. Kommt trotz Netz keine Antwort, hilft neu laden, wie Schließen und Öffnen.
const warte = (ms) => new Promise((r) => setTimeout(r, ms, null));

/** 'aktuell', 'neuladen' oder 'offline'. `sync` fehlt in der Vorschau ohne Datenbank, `suche` ohne Service Worker. */
export async function frischeAuf({ sync, suche, online = () => true, frist = 7000, nachlauf = 1500, takt = 600 }) {
  const fassung = suche ? suche().catch(() => 'fehler') : Promise.resolve('aktuell');
  if (sync) {
    if (sync.status().gestoert) return sync.gesichert() ? 'neuladen' : 'offline';
    if (!await Promise.race([gleicheAb(sync, frist, takt), warte(frist)])) return online() && sync.gesichert() ? 'neuladen' : 'offline';
  }
  const f = await Promise.race([fassung, warte(nachlauf)]); // lädt sie noch, meldet sie sich später selbst
  return f === 'neu' ? 'neuladen' : !sync && f === 'fehler' ? 'offline' : 'aktuell';
}
async function gleicheAb({ status, verbinde, wecke, probe }, frist, takt) {
  const bis = Date.now() + frist;
  if (status().fehler) verbinde();
  await wecke();
  while (Date.now() < bis) {
    if (await probe().then(() => true, () => false) && status().verbunden) return true;
    await warte(takt);
  }
  return false;
}

export const SCHWELLE = 62;
/** So weit rückt die Seite, wenn der Finger `weg` px gezogen hat: erst halb so weit, dann immer zäher. */
export const nachgabe = (weg) => { const y = Math.max(0, weg) * .5; return y <= SCHWELLE ? y : SCHWELLE + 60 * (1 - 60 / (60 + y - SCHWELLE)); };

// Einkauf: merkt, wenn die Leitung zur Datenbank tot ist. Nach einem Funkwechsel (WLAN, Mobilfunk) oder einer Pause im Hintergrund
// hält das iPhone sie oft weiter für offen. Von selbst fiele das erst nach über einer halben Minute auf, und so lange fehlte, was der andere einträgt.
// probe() fragt den Server etwas Kleines, aufwecken() trennt und verbindet neu.
export function leitungswache({ verbunden, probe, aufwecken, jetzt = Date.now, alle = 15e3, frist = 4e3 }) {
  let zuletzt = jetzt(), laeuft = false;
  const wecke = () => { zuletzt = jetzt(); return aufwecken(); };
  /** Darf oft gerufen werden. Fragt höchstens alle `pause` Millisekunden nach und weckt nur, wenn keine Antwort kommt. */
  async function pruefe(pause = alle) {
    if (laeuft || jetzt() - zuletzt < pause) return;
    laeuft = true; zuletzt = jetzt();
    let uhr;
    const lebt = verbunden() && await Promise.race([probe().then(() => true, () => false), new Promise((r) => { uhr = setTimeout(r, frist, false); })]);
    clearTimeout(uhr);
    try { if (!lebt) await wecke(); } finally { laeuft = false; }
  }
  return { pruefe, wecke };
}

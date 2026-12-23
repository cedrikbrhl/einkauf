// Einkauf: rollen mit dem Finger, solange die Tastatur offen ist.
// Dann kann das iPhone die ganze Seite um die Höhe der Tastatur verschieben und gibt ihr jede Bewegung zuerst: Listen im Blatt darüber
// rollen nicht, das Blatt verrutscht. Darum ist die Bewegung dort abgeschaltet (touch-action in app.css), und das Rollen macht dieses Modul.

const WEIT = 7, TAU = 480, LANGSAM = .03, SCHNELL = 4;

/** Tempo beim Loslassen in px/ms, aus den letzten Punkten `[zeit, ort]`. Wer vor dem Loslassen stillhält, bekommt keinen Nachschwung. */
export function tempo(punkte, jetzt) {
  const p = punkte.filter(([t]) => jetzt - t <= 90);
  if (p.length < 2) return 0;
  const [t0, a] = p[0], [t1, b] = p.at(-1);
  return t1 - t0 < 8 ? 0 : Math.max(-SCHNELL, Math.min(SCHNELL, (b - a) / (t1 - t0)));
}
/** Weg des Nachschwungs nach `t` ms: wird stetig langsamer, wie beim iPhone. */
export const nachschwung = (v, t) => v * TAU * (1 - Math.exp(-t / TAU));

/** Beim Loslassen zu: weit genug gezogen oder mit Schwung nach unten. Wer zuletzt wieder nach oben schiebt, will es behalten. */
export const gehtZu = (weg, v) => v > -.15 && (weg > 110 || (weg > 24 && v > .5));

/** Wer die laufende Fingerbewegung bekommen hat: eine Liste zum Rollen oder das Blatt zum Herunterziehen. Nie beide. */
let hat = null;

/** `quer`: seitlich statt auf und ab. Zieht der Finger eine Liste, die schon ganz oben steht, weiter nach unten, bekommt das Blatt die Bewegung. */
export function rolleSelbst(el, quer = false) {
  const lage = quer ? 'scrollLeft' : 'scrollTop', ort = (e) => (quer ? e.clientX : e.clientY), neben = (e) => (quer ? e.clientY : e.clientX);
  let zug = null, bild = 0, schluckt = 0;
  const halt = () => { cancelAnimationFrame(bild); const lief = bild !== 0; bild = 0; return lief; };
  el.addEventListener('pointerdown', (e) => {
    const lief = halt();
    if (e.pointerType !== 'touch' || !e.isPrimary) return;
    hat = null;
    zug = { id: e.pointerId, von: ort(e), nebenVon: neben(e), ab: el[lage], rollt: false, punkte: [[e.timeStamp, ort(e)]] };
    if (lief) schluckt = Infinity; // Der Finger hält nur an, er meint keine Taste
    else schluckt = 0;
  });
  el.addEventListener('pointermove', (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const p = ort(e);
    if (!zug.rollt) {
      if (hat) { zug = null; return; }
      const weg = p - zug.von;
      if (Math.abs(weg) < WEIT) return;
      if (quer ? Math.abs(neben(e) - zug.nebenVon) > Math.abs(weg) : weg > 0 && zug.ab <= 0) return;
      hat = el; zug.rollt = true; zug.von = p; // ohne Sprung um die Schwelle
    }
    zug.punkte.push([e.timeStamp, p]);
    el[lage] = zug.ab + zug.von - p;
  });
  const los = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const { rollt, punkte } = zug;
    zug = null;
    if (rollt || schluckt) schluckt = e.timeStamp + 400;
    const v = rollt && e.type === 'pointerup' ? -tempo(punkte, e.timeStamp) : 0;
    if (Math.abs(v) < LANGSAM * 3) return;
    const ab = el[lage], start = performance.now();
    let zuletzt = ab;
    const weiter = (jetzt) => {
      bild = 0;
      if (Math.abs(el[lage] - zuletzt) > 1.5) return; // Inzwischen hat etwas anderes gerollt, etwa eine neue Suche
      const t = Math.max(0, jetzt - start), soll = ab + nachschwung(v, t);
      el[lage] = soll; zuletzt = el[lage];
      bild = Math.abs(el[lage] - soll) > 1.5 || Math.abs(v) * Math.exp(-t / TAU) < LANGSAM ? 0 : requestAnimationFrame(weiter);
    };
    bild = requestAnimationFrame(weiter);
  };
  for (const art of ['pointerup', 'pointercancel']) el.addEventListener(art, los);
  el.addEventListener('click', (e) => { if (e.timeStamp < schluckt) { e.preventDefault(); e.stopPropagation(); } schluckt = 0; }, true);
}

/** Ein Blatt nach unten wegziehen. `darf(e)`: ob die Bewegung hier beginnen kann. `folgt(weg)` beim Ziehen, `los(weg, zu)` beim Loslassen. */
export function zieheHerunter(el, { darf, folgt, los }) {
  let zug = null, schluckt = 0;
  el.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    hat = null; schluckt = 0; zug = null;
    if (e.button === 0 && darf(e)) zug = { id: e.pointerId, x: e.clientX, y: e.clientY, am: e.timeStamp, imFeld: e.target.matches('input, textarea'), zieht: false, weg: 0, punkte: [] };
  });
  document.addEventListener('pointermove', (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.zieht) {
      // Lange im Textfeld gehalten: Dann setzt der Finger den Schreibstrich.
      if (hat || (zug.imFeld && e.timeStamp - zug.am > 350)) { zug = null; return; }
      const runter = e.clientY - zug.y;
      if (runter < WEIT || runter <= Math.abs(e.clientX - zug.x)) return;
      hat = el; zug.zieht = true; zug.y = e.clientY; // ohne Sprung um die Schwelle
    }
    zug.punkte.push([e.timeStamp, e.clientY]);
    folgt(zug.weg = Math.max(0, e.clientY - zug.y));
  });
  const ende = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    const { zieht, weg, punkte } = zug;
    zug = null;
    if (!zieht) return;
    schluckt = e.timeStamp + 400;
    los(weg, e.type === 'pointerup' && gehtZu(weg, tempo(punkte, e.timeStamp)));
  };
  for (const art of ['pointerup', 'pointercancel']) document.addEventListener(art, ende);
  el.addEventListener('click', (e) => { if (e.timeStamp < schluckt) { e.preventDefault(); e.stopPropagation(); } schluckt = 0; }, true);
}

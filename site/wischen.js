// Einkauf: seitlich wischen, von „Alle“ zu Lidl, REWE und weiter. Die Seite folgt dem Finger, die nächste kommt gleich mit herein.
// Rollen und Wischen trennt der Browser: #liste erlaubt ihm mit touch-action nur die Senkrechte, alles Waagerechte landet hier.

const AB = 10, DAUER = 420;

/** Loslassen: weiter, wenn die Seite weit genug gezogen ist oder der Finger noch in dieselbe Richtung schwingt. `tempo` in px je ms. */
export function blaettert(weg, tempo, breite) {
  if (Math.abs(weg) > breite * .4) return Math.sign(weg) * tempo > -.2;
  return Math.abs(weg) > 24 && Math.sign(weg) * tempo > .25;
}
/** Tempo beim Loslassen in px je ms. Bei kurzen Gesten zählt auch der Schnitt über den ganzen Weg: Stockt das Handy, während die Nachbarseite entsteht, bleibt ein flotter Wisch trotzdem einer. */
export function schwung(zuletzt, weg, dauer) {
  const ganz = dauer < 500 ? weg / Math.max(1, dauer) : 0;
  return zuletzt * ganz >= 0 && Math.abs(ganz) > Math.abs(zuletzt) ? ganz : zuletzt;
}
/** Waagerecht (true), senkrecht (false) oder noch nicht zu sagen (null). */
export const richtung = (dx, dy) => (Math.max(Math.abs(dx), Math.abs(dy)) < AB ? null : Math.abs(dx) > Math.abs(dy) * 1.3);

/** Bewegung nach dem Loslassen: Sie beginnt mit dem Tempo des Fingers und läuft weich aus. `weg` (px) und `tempo` (px je ms) in Richtung des Ziels. */
export function ausklang(weg, tempo) {
  const steil = (dauer) => tempo * dauer / Math.max(1, weg), dauer = steil(DAUER) > 3.5 ? Math.max(160, 3.5 * weg / tempo) : DAUER;
  return { duration: dauer, easing: `cubic-bezier(.24, ${Math.min(.84, Math.max(.24, .24 * steil(dauer))).toFixed(3)}, .3, 1)` };
}

/** `darf()`: Darf hier ein Wisch beginnen? `nachbar(r)`: Inhalt der Seite davor (-1) oder danach (1), sonst null.
    `blaettere(r)`: Ab jetzt ist sie die offene Seite, Kopf und Leiste zeigen das sofort. `uebernimm(inhalt)`: Alles steht, ihr Inhalt gehört jetzt in die Liste.
    Getauscht wird erst am Schluss: Neues zu malen dauert auf dem Handy ein paar Bilder lang, mitten in der Bewegung sähe man das als Ruck. */
export function wacheWischen(liste, { darf, nachbar, blaettere, uebernimm }) {
  let zug = null, ende = null, unterwegs = false;
  const seite = document.documentElement, ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Baut die Nachbarseite, sobald sich eine Richtung andeutet, und legt sie neben den Bildschirm. */
  function hole(r) {
    if (r in zug.neben) return;
    const inhalt = nachbar(r), ort = liste.getBoundingClientRect(), el = inhalt && document.createElement('div');
    zug.neben[r] = el;
    if (!el) return;
    el.className = 'nebenan spalte'; el.inert = true; el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, { top: `${liste.offsetTop}px`, left: `${ort.left - (zug.weg || 0)}px`, width: `${ort.width}px`, transform: `translateX(${r * innerWidth}px)` });
    el.append(...inhalt); document.body.append(el); el.dispatchEvent(new Event('da', { bubbles: true }));
  }
  const raeume = (neben) => { for (const el of Object.values(neben)) el?.remove(); seite.classList.remove('wischt', 'blaettert'); };
  function lass() { if (zug && !zug.los) raeume(zug.neben); zug = null; }
  function beginne() {
    // Die Kachel unter dem Finger soll weder abhaken noch sich anheben. Danach gehört die Berührung der Liste.
    zug.ziel.dispatchEvent(new Event('wischt', { bubbles: true }));
    try { liste.setPointerCapture(zug.id); } catch { /* Finger schon weg */ }
    seite.classList.add('wischt'); zug.los = true; zug.x0 = zug.x;
  }
  function folge() {
    const dx = zug.x - zug.x0, r = dx < 0 ? 1 : -1;
    if (dx) hole(r);
    zug.r = r; zug.weg = zug.neben[r] ? dx : dx * .22; // am Ende gibt es nur noch etwas nach
    liste.style.transform = `translateX(${zug.weg}px)`;
    for (const s of [-1, 1]) if (zug.neben[s]) zug.neben[s].style.transform = `translateX(${s * innerWidth + zug.weg}px)`;
  }
  function los(weiter, tempo) {
    const { weg, neben, r } = zug, b = innerWidth, neu = neben[r], ziel = weiter ? -r * b : 0;
    zug = null; liste.style.transform = '';
    const zeit = { ...ausklang(Math.abs(ziel - weg), Math.sign(ziel - weg) * tempo), fill: 'forwards' };
    if (ruhig()) zeit.duration = 1;
    const a = liste.animate([{ transform: `translateX(${weg}px)` }, { transform: `translateX(${ziel}px)` }], zeit);
    neu?.animate([{ transform: `translateX(${r * b + weg}px)` }, { transform: `translateX(${r * b + ziel}px)` }], zeit);
    if (weiter) { unterwegs = true; seite.classList.add('blaettert'); blaettere(r); }
    ende = () => {
      ende = null; unterwegs = false; a.cancel();
      if (weiter) uebernimm([...neu.childNodes]);
      raeume(neben);
    };
    a.onfinish = () => ende?.();
  }
  document.addEventListener('pointerdown', (e) => {
    if (zug?.los) return; // ein zweiter Finger ändert nichts
    lass();
    // Mitten im Gleiten liegt unter dem Finger noch keine Kachel. Die Seite steht sofort, der nächste Wisch darf gleich beginnen.
    const mitten = !!ende && [seite, document.body].includes(e.target);
    ende?.();
    if (e.pointerType === 'touch' && e.isPrimary && (mitten || liste.contains(e.target)) && darf()) zug = { id: e.pointerId, ziel: e.target, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, am: e.timeStamp, spur: [], neben: {} };
  });
  document.addEventListener('pointermove', (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    zug.x = e.clientX; zug.spur.push({ x: e.clientX, am: e.timeStamp }); while (zug.spur.length > 2 && e.timeStamp - zug.spur[0].am > 90) zug.spur.shift();
    if (!zug.los) {
      const dx = e.clientX - zug.sx, dy = e.clientY - zug.sy, quer = richtung(dx, dy);
      if (quer === null) { if (Math.abs(dx) > 3 && Math.abs(dx) > Math.abs(dy) * 2 && darf()) { seite.classList.add('wischt'); hole(dx < 0 ? 1 : -1); } return; }
      if (!quer || !darf()) return lass(); // rollt, oder eine Kachel ist angehoben
      beginne();
    }
    folge();
  });
  const fertig = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.los || zug.weg === undefined) return lass();
    const a = zug.spur[0], zuletzt = a && e.timeStamp - zug.spur.at(-1).am < 80 ? (zug.x - a.x) / Math.max(1, e.timeStamp - a.am) : 0, tempo = schwung(zuletzt, zug.x - zug.sx, e.timeStamp - zug.am);
    los(e.type === 'pointerup' && !!zug.neben[zug.r] && blaettert(zug.weg, tempo, innerWidth), tempo);
  };
  for (const art of ['pointerup', 'pointercancel']) document.addEventListener(art, fertig);
  document.addEventListener('touchmove', (e) => { if (zug?.los && e.cancelable) e.preventDefault(); }, { passive: false });
  /** Gleitet gerade eine neue Seite herein? Dann wartet das Neuzeichnen, bis sie steht. */
  return { unterwegs: () => unterwegs };
}

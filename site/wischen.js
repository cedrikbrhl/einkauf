// Einkauf: seitlich wischen, von „Alle“ zu Lidl, REWE und weiter. Die Seite folgt dem Finger, die nächste kommt gleich mit herein.
// Rollen und Wischen trennt der Browser: #liste erlaubt ihm mit touch-action nur die Senkrechte, alles Waagerechte landet hier.
import { kurve } from './gleiten.js';

const AB = 10, DAUER = 460;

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

/** `darf(e)`: Darf hier ein Wisch beginnen? `nachbar(r)`: Inhalt der Seite davor (-1) oder danach (1), sonst null. `blaettere(r)`: Ab jetzt ist sie die offene Seite. */
export function wacheWischen(liste, { darf, nachbar, blaettere }) {
  let zug = null, ende = null;
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seite = (inhalt, oben) => {
    const r = liste.getBoundingClientRect(), el = document.createElement('div');
    el.className = 'nebenan spalte'; el.inert = true; el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, { top: `${oben}px`, left: `${r.left}px`, width: `${r.width}px` });
    el.append(...inhalt); return el;
  };
  function beginne() {
    ende?.();
    // Die Kachel unter dem Finger soll weder abhaken noch sich anheben. Danach gehört die Berührung der Liste.
    zug.ziel.dispatchEvent(new Event('wischt', { bubbles: true }));
    try { liste.setPointerCapture(zug.id); } catch { /* Finger schon weg */ }
    document.documentElement.classList.add('wischt');
    zug.neben = {}; zug.x0 = zug.x;
  }
  function folge() {
    const dx = zug.x - zug.x0, r = dx < 0 ? 1 : -1;
    if (dx && !(r in zug.neben)) {
      const inhalt = nachbar(r);
      zug.neben[r] = inhalt && seite(inhalt, liste.offsetTop);
      if (inhalt) { document.body.append(zug.neben[r]); zug.neben[r].dispatchEvent(new Event('da', { bubbles: true })); }
    }
    zug.r = r; zug.weg = zug.neben[r] ? dx : dx * .22; // am Ende gibt es nur noch etwas nach
    liste.style.transform = `translateX(${zug.weg}px)`;
    for (const s of [-1, 1]) if (zug.neben[s]) zug.neben[s].style.transform = `translateX(${s * innerWidth + zug.weg}px)`;
  }
  function los(weiter) {
    const { weg, neben, r } = zug, b = innerWidth;
    zug = null; liste.style.transform = '';
    let kommt = liste, geht = neben[r], von = weg, bis = r * b;
    if (weiter) {
      // Rollen tauschen: Die neue Seite steht jetzt wirklich in der Liste, die alte gleitet nur noch als Bild hinaus.
      const alt = seite(liste.childNodes, liste.getBoundingClientRect().top);
      for (const el of Object.values(neben)) el?.remove();
      blaettere(r); document.body.append(alt);
      geht = alt; von = r * b + weg; bis = -r * b;
    }
    const zeit = { duration: ruhig() ? 1 : DAUER, easing: kurve(), fill: 'forwards' };
    const a = kommt.animate([{ transform: `translateX(${von}px)` }, { transform: 'none' }], zeit);
    geht?.animate([{ transform: `translateX(${weiter ? weg : r * b + weg}px)` }, { transform: `translateX(${bis}px)` }], zeit);
    ende = () => { ende = null; a.cancel(); geht?.remove(); for (const el of Object.values(neben)) el?.remove(); document.documentElement.classList.remove('wischt'); };
    a.onfinish = ende;
  }
  document.addEventListener('pointerdown', (e) => {
    if (zug?.neben) return; // ein zweiter Finger ändert nichts
    zug = e.pointerType === 'touch' && e.isPrimary && darf(e) ? { id: e.pointerId, ziel: e.target, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, am: e.timeStamp, spur: [] } : null;
  });
  document.addEventListener('pointermove', (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    zug.x = e.clientX; zug.spur.push({ x: e.clientX, am: e.timeStamp }); while (zug.spur.length > 2 && e.timeStamp - zug.spur[0].am > 90) zug.spur.shift();
    if (!zug.neben) {
      const quer = richtung(e.clientX - zug.sx, e.clientY - zug.sy);
      if (quer === null) return;
      if (!quer || !darf(e)) { zug = null; return; } // rollt, oder eine Kachel ist angehoben
      beginne();
    }
    folge();
  });
  const fertig = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    if (!zug.neben || zug.weg === undefined) { zug = null; return; }
    const a = zug.spur[0], tempo = a && e.timeStamp - zug.spur.at(-1).am < 80 ? (zug.x - a.x) / Math.max(1, e.timeStamp - a.am) : 0;
    los(e.type === 'pointerup' && !!zug.neben[zug.r] && blaettert(zug.weg, schwung(tempo, zug.x - zug.sx, e.timeStamp - zug.am), innerWidth));
  };
  for (const art of ['pointerup', 'pointercancel']) document.addEventListener(art, fertig);
  document.addEventListener('touchmove', (e) => { if (zug?.neben && e.cancelable) e.preventDefault(); }, { passive: false });
}

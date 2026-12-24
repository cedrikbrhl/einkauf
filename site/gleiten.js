// Einkauf: Was sich verschiebt, gleitet. Vor dem Neuzeichnen merken, wo alles steht, danach jedes Teil von dort an seinen neuen Platz schieben.
const DAUER = 400, ORDNEN = 560, LUECKE = 9;

/** '--feder' oder '--schwung' aus app.css, damit sich alles gleich anfühlt. */
export const kurve = (name = '--feder') => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Wege aus zwei Aufnahmen { schluessel: {x, y, b, h, zeile, starr} }. `starr`: wächst nur an, wird also nie skaliert. Nur was sichtbar ist und sich bewegt; `neu` für alles, was dazukommt.
    `umbruch`: Die Kachel wechselt die Zeile, 1 nach oben (links hinaus, rechts herein), -1 nach unten. `dy` ist dann der Weg ihres Abschnitts. */
export function wege(vorher, nachher, hoehe) {
  const sichtbar = (r) => r.y + r.h > 0 && r.y < hoehe;
  const liste = [];
  for (const [schluessel, n] of nachher) {
    const v = vorher.get(schluessel);
    if (!n.b || (v && !v.b)) continue; // zugeklappt
    if (!v) { if (sichtbar(n)) liste.push({ schluessel, neu: true }); continue; }
    const dx = v.x - n.x, dy = v.y - n.y, mass = n.starr ? 1 : v.h / n.h;
    if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(mass - 1) < .01) continue;
    if (!sichtbar(v) && !sichtbar(n)) continue;
    if (v.zeile !== n.zeile && Math.abs(dx) >= .5) liste.push({ schluessel, umbruch: v.zeile > n.zeile ? 1 : -1, dy: dy - v.zeile + n.zeile });
    else liste.push({ schluessel, dx, dy, mass });
  }
  return liste;
}

const KURZE = '#liste .kurz > .haupt';
const TEILE = '#liste .kachel[data-kachel], #liste .merk, #liste .merkkopf, #liste .bald, #liste .schnell, #liste h2, #liste .falte > summary, #kopf .titel > *, #kopf .haendler';
const schluesselVon = (el) => (el.dataset.kachel ? `k-${el.dataset.kachel}` : `${el.parentElement.closest('[class]')?.classList[0]}-${el.classList[0] || el.localName}-${el.matches('h2, summary') ? [...el.childNodes].find((n) => n.nodeType === 3 || n.localName === 'span' && !n.className)?.textContent : ''}`);

export function aufnahme() {
  const teile = new Map(), orte = new Map();
  for (const el of document.querySelectorAll(TEILE)) {
    const s = schluesselVon(el);
    if (teile.has(s)) continue;
    const r = el.getBoundingClientRect();
    teile.set(s, el); orte.set(s, { x: r.left, y: r.top, b: r.width, h: r.height, zeile: el.dataset.kachel ? el.offsetTop : 0, starr: el.matches('.schnell') });
  }
  return { teile, orte, kurze: new Set([...document.querySelectorAll(KURZE)].map((el) => el.dataset.f)) };
}

/** `gerade`: Alles wurde neu geordnet. Dann nimmt jede Kachel den direkten Weg, auch in eine andere Zeile. */
export function gleite(vorher, gerade = false) {
  if (!vorher.orte.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { teile, orte } = aufnahme(), KURVE = kurve(), duration = gerade ? ORDNEN : DAUER;
  // „Zuletzt verwendet“: Was schon dastand, bleibt ruhig. Nur Neues erscheint.
  if (vorher.kurze.size) for (const el of document.querySelectorAll(KURZE)) if (!vorher.kurze.has(el.dataset.f)) el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: KURVE, fill: 'backwards' });
  if (gerade) for (const o of [...vorher.orte.values(), ...orte.values()]) o.zeile = 0;
  for (const w of wege(vorher.orte, orte, innerHeight)) {
    const el = teile.get(w.schluessel);
    if (w.neu) el.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 80, easing: KURVE, fill: 'backwards' });
    else if (w.umbruch) {
      // Wie auf einem Band: gleicher Weg und gleiches Tempo wie die Nachbarn in der Reihe, am Rand hinaus und am anderen herein.
      const schub = w.umbruch * (orte.get(w.schluessel).b + LUECKE);
      el.animate([{ transform: `translate(${schub}px, ${w.dy}px)` }, { transform: 'none' }], { duration, easing: KURVE, fill: 'backwards' });
      schiebeHinaus(vorher.teile.get(w.schluessel), vorher.orte.get(w.schluessel), el.parentElement, `translate(${-schub}px, ${-w.dy}px)`);
    } else {
      if (w.mass !== 1) el.style.transformOrigin = '0 0';
      el.animate([{ transform: `translate(${w.dx}px, ${w.dy}px)${w.mass === 1 ? '' : ` scale(${w.mass})`}` }, { transform: 'none' }], { duration, easing: KURVE, fill: 'backwards' });
    }
  }
}

/** Die alte Kachel läuft noch aus dem Bild. Sie ist nur noch Bild, nicht mehr antippbar. */
function schiebeHinaus(alt, ort, reihe, ziel) {
  const r = reihe.getBoundingClientRect();
  delete alt.dataset.kachel; alt.inert = true;
  Object.assign(alt.style, { position: 'absolute', left: `${ort.x - r.left}px`, top: `${ort.y - r.top}px`, width: `${ort.b}px`, height: `${ort.h}px`, pointerEvents: 'none' });
  reihe.append(alt);
  alt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DAUER * .45, easing: 'linear', fill: 'forwards' });
  alt.animate([{ transform: 'none' }, { transform: ziel }], { duration: DAUER, easing: kurve(), fill: 'forwards' }).onfinish = () => alt.remove();
}

// Kauyo: Kacheln verschieben. Lange drücken hebt eine Kachel an. Wer jetzt zieht, verschiebt sie. Wer still hält (oder loslässt), öffnet die Details.
// Im Blatt „Meine Listen“ sortiert dasselbe die Listen: Dort gibt es nur die eine Reihe und keine Leiste.
// Ziel ist eine Stelle in einem Abschnitt (.gruppe mit data-abschnitt) oder ein Laden in der Leiste ([data-ziel]).
// Die gedrückte Kachel bleibt bis zum Schluss im Dokument, nur unsichtbar: Verschwände sie, bräche das iPhone die Berührung ab.
import { kurve } from './gleiten.js';

const WEIT = 8, STILL_MS = 500, LANDE_MS = 420, PLATZ_MS = 440, RAND = 90, ZOEGERN_MS = 110;
let zug = null, reihe = null;

/** Solange gezogen wird, darf nichts neu gezeichnet werden. */
export const zieht = () => !!zug || !!reihe;

const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const kachelnIn = (ul) => [...ul.children].filter((el) => el !== zug?.li && (el.dataset.kachel || el === zug?.luecke));
/** Ort im Dokument ohne laufende Bewegungen: Sonst hielte eine gleitende Kachel den Finger zum Narren. */
function ortVon(el, ul) { const r = ul.getBoundingClientRect(); return { x: r.left + el.offsetLeft, y: r.top + el.offsetTop, b: el.offsetWidth, h: el.offsetHeight }; }
const drin = (p, r) => p.x >= r.x && p.x <= r.x + r.b && p.y >= r.y && p.y <= r.y + r.h;

/** Wohin gehört die Lücke? `orte` sind die Kacheln der Reihe nach, `luecke` ihre Stelle darin (-1: noch in einem anderen Abschnitt). Ergebnis: vor welche Stelle, oder null. */
export function stelle(punkt, orte, luecke) {
  const i = orte.findIndex((r) => drin(punkt, r));
  if (i === luecke && i >= 0) return null;
  if (i >= 0) return luecke >= 0 && luecke < i ? i + 1 : i;
  const letzter = orte.at(-1);
  if (!letzter) return 0;
  const dahinter = punkt.y > letzter.y + letzter.h || (punkt.y >= letzter.y && punkt.x > letzter.x + letzter.b);
  if (dahinter) return luecke === orte.length - 1 ? null : orte.length;
  return luecke < 0 ? orte.length : null;
}

/**
 * Hebt eine Kachel an. `jetzt`: Ereignis, bei dem die Maus schon zieht. Danach genau einer der Rückrufe:
 * antippen() nach STILL_MS ohne Bewegung oder beim Loslassen davor, ablegen({ laden } oder { abschnitt, reihe }), abbruch().
 */
export function hebeAn(li, e, { antippen, ablegen, abbruch, jetzt = null }) {
  if (zug) return;
  zug = { li, id: li.dataset.kachel, zeiger: e.pointerId, start: { x: e.clientX, y: e.clientY }, punkt: { x: e.clientX, y: e.clientY }, antippen, ablegen, abbruch, blatt: li.closest('dialog') };
  li.classList.add('gehoben');
  warteStill();
  if (jetzt) { zug.punkt = { x: jetzt.clientX, y: jetzt.clientY }; beginne(); }
}

/** Liegt der Finger still, öffnen sich die Details von selbst. Setzt er sich langsam in Bewegung, beginnt die Zeit neu. */
function warteStill() {
  clearTimeout(zug.uhr);
  zug.ruhe = zug.punkt;
  zug.uhr = setTimeout(tippe, STILL_MS);
}
function tippe() {
  const z = zug;
  clearTimeout(z.uhr);
  zug = null; z.li.classList.remove('gehoben'); z.antippen();
}

function beginne() {
  clearTimeout(zug.uhr);
  const { li } = zug, r = li.getBoundingClientRect(), ul = li.parentElement;
  const bild = li.cloneNode(true);
  bild.removeAttribute('data-kachel'); bild.className = `${li.classList[0]}${li.classList.contains('bunt') ? ' bunt' : ''} fliegt`; bild.inert = true;
  bild.dataset.laden = li.closest('[data-laden]').dataset.laden;
  zug.farbe = bild.dataset.laden;
  if (bild.dataset.laden === 'liste') bild.style.setProperty('--ton', getComputedStyle(li).getPropertyValue('--ton'));
  Object.assign(bild.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${li.offsetWidth}px`, height: `${li.offsetHeight}px` });
  const luecke = document.createElement('li'); luecke.className = 'luecke'; luecke.style.minHeight = `${li.offsetHeight}px`;
  Object.assign(zug, { bild, luecke, herkunft: ul, griff: { x: zug.start.x - r.left, y: zug.start.y - r.top } });
  // Das Bild übernimmt mitten im Anheben: gleiche Größe wie die Kachel in diesem Moment, und bis zum Finger holt es weich auf.
  const innen = bild.firstElementChild, gross = getComputedStyle(li.firstElementChild).transform, dx = zug.punkt.x - zug.start.x, dy = zug.punkt.y - zug.start.y;
  li.before(luecke); li.classList.remove('gehoben'); li.classList.add('versteckt');
  innen.style.transition = 'none'; innen.style.transform = gross;
  (zug.blatt || document.body).append(bild);
  // Das Blatt hat `will-change: transform`: Darin säße das Bild um den Abstand des Blatts zu tief. Als Popover gilt für es wieder der Bildschirm.
  if (zug.blatt && bild.showPopover) { bild.popover = 'manual'; bild.showPopover(); }
  void innen.offsetWidth; innen.style.transition = innen.style.transform = '';
  if (!ruhig()) innen.animate([{ translate: `${-dx}px ${-dy}px` }, { translate: '0px 0px' }], { duration: 260, easing: kurve() });
  document.documentElement.classList.add('zieht');
  zug.takt = requestAnimationFrame(rolle);
  bewege();
}

/** Verschiebt die Lücke. Alle anderen Kacheln und Überschriften gleiten an ihren neuen Platz. */
function setzeLuecke(ul, vor) {
  const teile = zug.blatt ? kachelnIn(ul).filter((el) => el !== zug.luecke) : [...document.querySelectorAll('#liste .gruppe > *:not(ul), #liste .gruppe [data-kachel]:not(.versteckt), #liste > :not(.gruppe)')];
  const alt = teile.map((el) => el.getBoundingClientRect());
  ul.insertBefore(zug.luecke, vor);
  if (ruhig()) return;
  const KURVE = kurve();
  teile.forEach((el, i) => {
    for (const a of el.getAnimations()) if (a.id === 'platz') a.cancel();
    const n = el.getBoundingClientRect(), dx = alt[i].left - n.left, dy = alt[i].top - n.top;
    if (Math.abs(dx) + Math.abs(dy) > .5) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: PLATZ_MS, easing: KURVE, id: 'platz' });
  });
}

/** Die anderen weichen erst aus, wenn der Finger kurz an einer Stelle bleibt. Beim schnellen Darüberziehen bleibt alles ruhig, wie auf dem Home-Bildschirm. */
function wuensche(ul, vor, reihe) {
  const w = zug.wunsch;
  if (vor === null) { clearTimeout(w?.uhr); zug.wunsch = null; return; }
  const ziel = reihe[vor] || null;
  if (w && w.ul === ul && w.ziel === ziel) return;
  clearTimeout(w?.uhr);
  zug.wunsch = { ul, ziel, uhr: setTimeout(erfuelle, ZOEGERN_MS) };
}
function erfuelle() {
  const w = zug?.wunsch;
  if (!w) return;
  clearTimeout(w.uhr); zug.wunsch = null;
  setzeLuecke(w.ul, w.ziel);
}
/** Über einem anderen Laden nimmt die Kachel gleich dessen Farbe an. */
function faerbe(laden) { if (zug.bild.dataset.laden === laden) return; zug.bild.dataset.laden = laden; zug.bild.classList.toggle('woanders', laden !== zug.farbe); }

function bewege() {
  const { punkt: p, bild, griff, blatt, farbe } = zug;
  bild.style.transform = `translate(${p.x - griff.x - parseFloat(bild.style.left)}px, ${p.y - griff.y - parseFloat(bild.style.top)}px)`;
  if (blatt) {
    // Eine Spalte: Nur die Höhe zählt, auch neben, über und unter der Reihe.
    const ul = zug.herkunft, reihe = kachelnIn(ul), orte = reihe.map((el) => ortVon(el, ul)), letzter = orte.at(-1);
    const vor = stelle({ x: orte[0].x + 1, y: Math.min(Math.max(p.y, orte[0].y), letzter.y + letzter.h) }, orte, reihe.indexOf(zug.luecke));
    return wuensche(ul, vor, reihe);
  }
  // Die Leiste liegt über der Liste: Dort zählen nur ihre Läden.
  const leiste = document.querySelector('.dock').getBoundingClientRect(), aufLeiste = p.y >= leiste.top;
  const knopf = aufLeiste ? [...document.querySelectorAll('.dock [data-ziel]')].find((k) => { const r = k.getBoundingClientRect(); return p.x >= r.left - 3 && p.x <= r.right + 3 && p.y >= r.top - 6; }) : null;
  if (zug.knopf !== knopf) { zug.knopf?.classList.remove('ziel'); knopf?.classList.add('ziel'); zug.knopf = knopf; bild.classList.toggle('klein', !!knopf); }
  zug.daneben = aufLeiste && !knopf;
  if (aufLeiste) { faerbe(knopf && farbe !== 'liste' ? knopf.dataset.ziel : farbe); return wuensche(null, null); }
  const gruppen = [...document.querySelectorAll('#liste .gruppe')].filter((g) => g.offsetHeight);
  const abstand = (g) => { const r = g.getBoundingClientRect(); return p.y < r.top ? r.top - p.y : p.y > r.bottom ? p.y - r.bottom : 0; };
  const gruppe = gruppen.reduce((a, b) => (abstand(b) < abstand(a) ? b : a));
  const ul = gruppe.querySelector('ul'), reihe = kachelnIn(ul), vor = stelle(p, reihe.map((el) => ortVon(el, ul)), reihe.indexOf(zug.luecke));
  faerbe(gruppe.dataset.laden === 'alle' ? farbe : gruppe.dataset.laden);
  wuensche(ul, vor, reihe);
}

/** Am oberen und unteren Rand rollt die Liste mit, in der Leiste die Reihe der Läden. */
function rolle() {
  if (!zug?.bild || zug.fertig) return;
  zug.takt = requestAnimationFrame(rolle);
  const { punkt: p, blatt } = zug;
  if (blatt) {
    const r = blatt.getBoundingClientRect(), dy = p.y > r.bottom - RAND ? 9 : p.y < r.top + RAND ? -9 : 0, vorher = blatt.scrollTop;
    if (dy) { blatt.scrollTop += dy; if (blatt.scrollTop !== vorher) bewege(); }
    return;
  }
  const leiste = document.querySelector('.dock').getBoundingClientRect(), oben = document.getElementById('kopf').getBoundingClientRect().bottom;
  const tempo = (naehe) => Math.min(1, naehe / RAND) * 11;
  if (p.y >= leiste.top) {
    const laeden = document.querySelector('.laeden');
    const r = laeden?.getBoundingClientRect(), dx = !r ? 0 : p.x > r.right - 50 ? 3 : p.x < r.left + 50 ? -3 : 0;
    if (dx) { laeden.scrollLeft += dx; bewege(); }
    return;
  }
  const dy = p.y > leiste.top - RAND ? tempo(p.y - leiste.top + RAND) : p.y < oben + RAND ? -tempo(oben + RAND - p.y) : 0;
  if (dy) { const vorher = scrollY; scrollBy(0, dy); if (scrollY !== vorher) bewege(); }
}

function raeumeAuf(z) {
  cancelAnimationFrame(z.takt); clearTimeout(z.wunsch?.uhr);
  z.knopf?.classList.remove('ziel');
  document.documentElement.classList.remove('zieht');
  z.luecke.remove(); z.bild.remove(); z.li.classList.remove('versteckt');
  zug = null;
}

async function lasseLos() {
  const z = zug;
  erfuelle(); // losgelassen, bevor die anderen ausgewichen sind
  z.fertig = true;
  // Auf der Leiste, aber auf keinem Laden: Da war kein Ziel gemeint, also zurück an den alten Platz.
  if (z.daneben) setzeLuecke(z.herkunft, z.li);
  const auf = z.knopf?.dataset.ziel, r = (auf ? z.knopf : z.luecke).getBoundingClientRect();
  const x = r.left - parseFloat(z.bild.style.left), y = r.top - parseFloat(z.bild.style.top);
  const ziel = auf ? { transform: `translate(${x + r.width / 2 - z.li.offsetWidth / 2}px, ${y + r.height / 2 - z.li.offsetHeight / 2}px) scale(.2)`, opacity: 0 } : { transform: `translate(${x}px, ${y}px)`, opacity: 1 };
  if (!ruhig()) {
    const zeit = { duration: LANDE_MS, easing: kurve(), fill: 'forwards' };
    // Der Schatten landet mit der Kachel. Blieb er bis zum Schluss stehen, verschwand er mit einem Ruck.
    if (!auf) z.bild.classList.add('landet');
    await z.bild.animate([{ transform: z.bild.style.transform + (auf ? ' scale(1)' : ''), opacity: 1 }, ziel], zeit).finished.catch(() => {});
  }
  if (zug !== z) return; // inzwischen abgebrochen
  const ul = z.luecke.parentElement, abschnitt = ul.closest('.gruppe')?.dataset.abschnitt;
  // Steht die Kachel schon an ihrem neuen Platz, gleitet beim Neuzeichnen nichts doppelt.
  if (z.daneben) { raeumeAuf(z); return z.abbruch(); }
  if (!auf) z.luecke.before(z.li);
  const reihe = [...ul.children].filter((el) => el.dataset.kachel).map((el) => el.dataset.kachel);
  raeumeAuf(z);
  z.ablegen(auf ? { laden: auf } : { abschnitt, reihe });
}

function brichAb() {
  const z = zug;
  clearTimeout(z.uhr);
  if (z.bild) raeumeAuf(z); else { z.li.classList.remove('gehoben'); zug = null; }
  z.abbruch();
}

/** Welche Stelle nimmt ein Knopf der Breite `b` ein, dessen Mitte bei `mitte` liegt? `breiten` sind die übrigen Knöpfe der Reihe nach, Orte zählen ab dem Anfang der Reihe. */
export function platzIn(breiten, b, mitte, luft) {
  let links = 0, beste = 0, naechste = Infinity;
  for (let i = 0; i <= breiten.length; i++) {
    const weg = Math.abs(links + b / 2 - mitte);
    if (weg < naechste) { naechste = weg; beste = i; }
    links += breiten[i] + luft;
  }
  return beste;
}

/** Läden in der Leiste sortieren: Der gehaltene Knopf folgt dem Finger, die anderen machen Platz. Alles nur verschoben, umgehängt wird erst beim Neuzeichnen. `fertig(reihe)` bekommt die neue Reihenfolge, oder null. */
export function sortiereReihe(knopf, e, fertig) {
  if (zug || reihe) return;
  const leiste = knopf.parentElement, alle = [...leiste.querySelectorAll('[data-ziel]')], von = alle.indexOf(knopf), andere = alle.filter((k) => k !== knopf);
  const breiten = andere.map((k) => k.offsetWidth), luft = parseFloat(getComputedStyle(leiste).columnGap) || 0, anfang = alle[0].offsetLeft;
  reihe = { knopf, leiste, alle, andere, breiten, luft, von, nach: von, b: knopf.offsetWidth, mitte: knopf.offsetLeft - anfang + knopf.offsetWidth / 2, x0: e.clientX, x: e.clientX, rollt: leiste.scrollLeft, zeiger: e.pointerId, fertig };
  knopf.classList.add('gehoben'); leiste.classList.add('sortiert');
  reihe.takt = requestAnimationFrame(rolleReihe);
}
function ordneReihe() {
  const z = reihe, dx = z.x - z.x0 + z.leiste.scrollLeft - z.rollt;
  z.knopf.style.transform = `translateX(${dx}px) scale(1.06)`;
  z.nach = platzIn(z.breiten, z.b, z.mitte + dx, z.luft);
  z.andere.forEach((k, i) => { const s = i >= z.nach && i < z.von ? 1 : i < z.nach && i >= z.von ? -1 : 0; k.style.transform = s ? `translateX(${s * (z.b + z.luft)}px)` : ''; });
}
function rolleReihe() {
  if (!reihe || reihe.landet) return;
  reihe.takt = requestAnimationFrame(rolleReihe);
  const r = reihe.leiste.getBoundingClientRect(), vorher = reihe.leiste.scrollLeft;
  if (reihe.x === reihe.x0) return; // erst wenn wirklich gezogen wird
  reihe.leiste.scrollLeft += reihe.x > r.right - 44 ? 6 : reihe.x < r.left + 44 ? -6 : 0;
  if (reihe.leiste.scrollLeft !== vorher) ordneReihe();
}
async function legeReihe(gilt) {
  const z = reihe;
  if (z.landet) return;
  z.landet = true; cancelAnimationFrame(z.takt);
  if (!gilt) { z.nach = z.von; for (const k of z.andere) k.style.transform = ''; }
  const summe = (n) => z.breiten.slice(0, n).reduce((a, b) => a + b + z.luft, 0), x = summe(z.nach) - summe(z.von);
  const jetzt = getComputedStyle(z.knopf).transform;
  z.knopf.classList.add('landet');
  if (!ruhig()) await z.knopf.animate([{ transform: jetzt }, { transform: `translateX(${x}px)` }], { duration: 300, easing: kurve(), fill: 'forwards' }).finished.catch(() => {});
  const neu = z.andere.map((k) => k.dataset.ziel); neu.splice(z.nach, 0, z.knopf.dataset.ziel);
  z.leiste.classList.remove('sortiert');
  for (const k of z.alle) { k.style.transform = ''; k.classList.remove('gehoben', 'landet'); for (const a of k.getAnimations()) a.cancel(); }
  reihe = null; z.fertig(z.nach === z.von ? null : neu);
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointermove', (e) => { if (reihe && !reihe.landet && e.pointerId === reihe.zeiger) { reihe.x = e.clientX; ordneReihe(); } });
  for (const art of ['pointerup', 'pointercancel']) document.addEventListener(art, (e) => { if (reihe && e.pointerId === reihe.zeiger) legeReihe(art === 'pointerup'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && reihe) legeReihe(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && reihe) legeReihe(false); });
  document.addEventListener('pointermove', (e) => {
    if (!zug || zug.fertig || e.pointerId !== zug.zeiger) return;
    zug.punkt = { x: e.clientX, y: e.clientY };
    if (zug.bild) bewege();
    else if (Math.hypot(e.clientX - zug.start.x, e.clientY - zug.start.y) > WEIT) beginne();
    else if (Math.hypot(e.clientX - zug.ruhe.x, e.clientY - zug.ruhe.y) > 3) warteStill();
  });
  document.addEventListener('pointerup', (e) => {
    if (!zug || zug.fertig || e.pointerId !== zug.zeiger) return;
    if (zug.bild) { zug.punkt = { x: e.clientX, y: e.clientY }; bewege(); return lasseLos(); }
    tippe();
  });
  document.addEventListener('pointercancel', (e) => { if (zug && !zug.fertig && e.pointerId === zug.zeiger) brichAb(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && zug && !zug.fertig) brichAb(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && zug && !zug.fertig) brichAb(); });
  // Sonst rollt das iPhone die Seite, statt die Kachel ziehen zu lassen.
  document.addEventListener('touchmove', (e) => { if ((zug || reihe) && e.cancelable) e.preventDefault(); }, { passive: false });
}

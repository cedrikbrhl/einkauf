// Bewegt ein Blatt so flüssig, wie das iPhone rollt. Normale Animationen zeigt Safari 27.3 nur mit 60 Bildern je Sekunde, gerollt wird mit bis zu 120.
// Darum rollt hier ein unsichtbarer Bereich, und das Blatt hängt an seiner Rollstelle (ScrollTimeline).

/** So lange rollt das iPhone bei `behavior: 'smooth'`, immer, sanft an und sanft aus. Gemessen in iOS 27.3. */
const ROLLT_MS = 300, WEG = 3000, STUFEN = 60;
export const kannTreiben = typeof window !== 'undefined' && 'ScrollTimeline' in window && 'onscrollend' in window && CSS.supports('-webkit-touch-callout', 'none');

/** `cubic-bezier(…)` aus der CSS als Funktion von 0..1. */
export function bezier(text) {
  const [x1, y1, x2, y2] = text.match(/-?[\d.]+/g).map(Number);
  const f = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let von = 0, bis = 1;
    for (let i = 0; i < 40; i++) { const m = (von + bis) / 2; if (f(x1, x2, m) < x) von = m; else bis = m; }
    return f(y1, y2, von);
  };
}
/** Eine längere Bewegung aus drei Rollbereichen, die sich überlappen und addieren. Jeder weitere beginnt aus dem Stand: Kommt er ein, zwei Bilder zu spät, sieht man das nicht.
    Bei nur zweien wurde das Blatt an der Übergabe sichtbar wieder schneller. Je Bereich: `ab` ms und Stufen [Rollstelle 0..1, Anteil am Weg]. */
export function etappen(kurve, dauer) {
  const ab = [0, .5, 1].map((x) => x * Math.max(0, dauer - ROLLT_MS));
  const blende = (i, ms) => {
    if (i === 0) return 1;
    const von = ab[i], bis = ab[i - 1] + ROLLT_MS;
    return ms <= von ? 0 : ms >= bis ? 1 : (1 - Math.cos(Math.PI * (ms - von) / (bis - von))) / 2;
  };
  const gewicht = (i, ms) => (i === 0 ? 1 : blende(1, ms)) * (i === 2 ? blende(2, ms) : 1 - blende(i + 1, ms));
  return ab.map((start, i) => {
    const stufen = [[0, 0]], takt = ROLLT_MS / STUFEN / 5;
    for (let n = 1, summe = 0; n <= STUFEN * 5; n++) {
      const bis = start + n * takt;
      summe += (kurve(bis / dauer) - kurve((bis - takt) / dauer)) * gewicht(i, bis - takt / 2);
      if (n % 5 === 0) stufen.push([n === STUFEN * 5 ? 1 : (1 - Math.cos(Math.PI * n / 5 / STUFEN)) / 2, summe]);
    }
    return { ab: start, stufen };
  });
}
/** Schiebt `el` senkrecht von `von` nach `nach` (px). Zu bedienen wie eine angehaltene Animation: play(), cancel(), onfinish.
    `stand()` rechnet aus, wo es gerade ist: Die Rollstelle selbst erfährt die Seite erst ein paar Bilder später. Und bis Neues zu sehen ist, läuft es noch etwa 25 ms weiter. */
export function treibe(el, von, nach, dauer, kurve) {
  const bogen = bezier(kurve), teile = etappen(bogen, dauer).map(({ ab, stufen }, i) => {
    const rolle = document.createElement('div');
    rolle.className = 'antrieb'; rolle.inert = true; rolle.append(document.createElement('i'));
    document.body.append(rolle);
    const bild = el.animate(stufen.map(([offset, anteil]) => ({ offset, transform: `translateY(${((i ? 0 : von) + anteil * (nach - von)).toFixed(3)}px)` })),
      { timeline: new ScrollTimeline({ source: rolle, axis: 'block' }), fill: 'both', composite: i ? 'add' : 'replace' });
    return { ab, rolle, bild };
  });
  let uhren = [], beginn = null;
  const lauf = {
    onfinish: null,
    pause() {},
    stand: () => von + (nach - von) * (beginn === null ? 0 : bogen((performance.now() - beginn + 25) / dauer)),
    play() {
      const fertig = () => { if (uhren.length) { uhren.forEach(clearTimeout); uhren = []; lauf.onfinish?.(); } };
      const los = ({ rolle }) => rolle.scrollTo({ top: WEG, behavior: 'smooth' });
      const [erst, ...dann] = teile;
      beginn = performance.now();
      dann.at(-1).rolle.addEventListener('scrollend', fertig, { once: true });
      uhren = [...dann.map((t) => setTimeout(los, t.ab, t)), setTimeout(fertig, dauer + 500)];
      los(erst);
    },
    cancel() { uhren.forEach(clearTimeout); uhren = []; for (const { bild, rolle } of teile) { bild.cancel(); rolle.remove(); } },
  };
  return lauf;
}

// Einkauf: seitlich wischen, von „Alle“ zu Lidl, REWE und weiter. Alle Seiten liegen fertig nebeneinander in #bahn.
// Bewegt werden sie vom iPhone selbst, wie beim Rollen: Das läuft im vollen Takt des Bildschirms, auch wenn die App gerade rechnet.
// Die offene Seite heißt immer #liste. Kommt eine andere an, wandert nur der Name. Es wird nichts umgebaut und nichts zurückgesetzt.

const RUHE = 80, LUFT = 300;

/** Welche Seite ist vorn? Die, von der mehr zu sehen ist. */
export const stelleVon = (links, breite, zahl) => Math.min(zahl - 1, Math.max(0, Math.round(links / Math.max(1, breite))));
/** Liegt genau eine Seite im Bild? */
export const steht = (links, breite) => links > -1 && Math.abs(links - Math.round(links / Math.max(1, breite)) * breite) < 1;
/** In dieser Reihenfolge werden die übrigen Seiten vorbereitet: die nächsten zuerst. */
export const baufolge = (zahl, offen) => [...Array(zahl).keys()].filter((i) => i !== offen).sort((a, b) => Math.abs(a - offen) - Math.abs(b - offen) || b - a);

/** `baue(name)`: Inhalt einer Seite, die noch nicht offen ist. `blaettere(name)`: Sie ist jetzt vorn, Kopf und Leiste zeigen das schon.
    `angekommen(neue, frisch)`: Alles steht. `neue`: Name der Seite, wenn es eine andere ist. `frisch`: Ihr Inhalt ist auf dem neuesten Stand. */
export function wacheWischen(bahn, { baue, blaettere, angekommen }) {
  let offen = bahn.querySelector('#liste'), vorn = offen, faehrt = false, uhr = 0, bauUhr = 0, breite = bahn.clientWidth;
  const alt = new WeakSet(), stelle = (el) => [...bahn.children].indexOf(el);

  function richte() {
    breite = bahn.clientWidth;
    const x = stelle(offen) * breite;
    if (Math.abs(bahn.scrollLeft - x) > .5) bahn.scrollTo({ left: x, behavior: 'instant' });
  }
  /** Ist die offene Seite gerollt, beginnt jede andere trotzdem oben, gleich unter dem Kopf. */
  function versetze() {
    const y = Math.max(0, window.scrollY), t = y ? `translateY(${y}px)` : '';
    for (const el of bahn.children) if (el !== offen && el.style.transform !== t) el.style.transform = t;
  }
  function oeffne(el) {
    for (const s of new Set([offen, vorn])) if (s !== el) { s.removeAttribute('id'); s.inert = true; }
    if (offen !== el) alt.add(offen);
    offen = vorn = el; el.id = 'liste'; el.inert = false; el.style.transform = '';
  }
  function fuelle(el) {
    alt.delete(el); el.replaceChildren(...baue(el.dataset.seite)); el.dispatchEvent(new Event('da', { bubbles: true }));
  }
  /** Bereitet die übrigen Seiten vor, eine nach der anderen und nur, wenn nichts anderes los ist. */
  function bereiteVor(warte = LUFT) {
    clearTimeout(bauUhr);
    bauUhr = setTimeout(() => {
      if (faehrt) return; // geht nach dem Ankommen weiter
      const el = baufolge(bahn.children.length, stelle(offen)).map((i) => bahn.children[i]).find((s) => alt.has(s));
      if (el) { fuelle(el); bereiteVor(30); }
    }, warte);
  }
  function ankommen() {
    clearTimeout(uhr);
    if (!faehrt || !steht(bahn.scrollLeft, breite)) return;
    faehrt = false;
    const gewechselt = vorn !== offen, frisch = !alt.has(vorn);
    if (gewechselt) { oeffne(vorn); window.scrollTo(0, 0); }
    versetze(); angekommen(gewechselt ? offen.dataset.seite : null, frisch); bereiteVor();
  }

  bahn.addEventListener('scroll', (e) => {
    if (e.target !== bahn) return;
    if (bahn.clientWidth !== breite) return richte(); // gedreht: Das ist kein Wischen
    const el = bahn.children[stelleVon(bahn.scrollLeft, breite, bahn.children.length)], ruht = steht(bahn.scrollLeft, breite);
    if (el !== vorn) { vorn.inert = true; el.inert = false; vorn = el; faehrt = true; blaettere(el.dataset.seite); }
    if (!ruht) faehrt = true;
    clearTimeout(uhr); if (ruht) uhr = setTimeout(ankommen, RUHE);
  }, { passive: true });
  bahn.addEventListener('scrollend', ankommen);
  window.addEventListener('resize', () => { if (!faehrt) richte(); });
  let rollUhr = 0;
  window.addEventListener('scroll', () => { clearTimeout(rollUhr); rollUhr = setTimeout(() => { if (!faehrt) versetze(); }, 120); }, { passive: true });
  document.addEventListener('pointerdown', () => {
    if (faehrt) return;
    versetze();
    for (const el of [offen.previousElementSibling, offen.nextElementSibling]) if (el && !el.firstChild) fuelle(el);
  }, true);

  return {
    /** Gleitet gerade eine Seite? Dann wartet das Neuzeichnen, bis sie steht. */
    unterwegs: () => faehrt,
    /** Welche Seiten gibt es, welche ist offen? Danach gelten alle anderen als veraltet und werden in Ruhe neu gebaut. Die offene bleibt dabei im Dokument, wo sie ist: Auf ihr liegt vielleicht ein Finger. */
    ordne(namen, name) {
      const da = new Map([...bahn.children].map((el) => [el.dataset.seite, el]));
      const seiten = namen.map((n) => {
        if (da.has(n)) return da.get(n);
        const el = document.createElement('div'); el.className = 'seite spalte'; el.dataset.seite = n; el.inert = true;
        return el;
      }), i = namen.indexOf(name), ziel = seiten[i];
      if (seiten.length !== da.size || seiten.some((el, j) => bahn.children[j] !== el)) {
        for (const el of da.values()) if (!seiten.includes(el)) el.remove();
        if (!ziel.isConnected) bahn.append(ziel);
        ziel.before(...seiten.slice(0, i)); ziel.after(...seiten.slice(i + 1));
      }
      if (ziel !== offen || ziel !== vorn) oeffne(ziel);
      for (const el of seiten) if (el !== offen) alt.add(el);
      richte(); versetze(); bereiteVor();
    },
  };
}

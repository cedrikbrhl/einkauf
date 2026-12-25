// Kauyo: Artikel finden, auch wenn sie falsch, nach Gehör oder umschrieben eingetippt sind. Nur Rechnen mit Wörtern, die Artikelliste steht in katalog.js.

/** Wie ein Wort klingt, aus seiner Kennung: „Tsatsiki“ und „Zaziki“, „Schampinjons“ und „Champignons“, „Zucka“ und „Zucker“ fallen zusammen. S steht für sch. */
export const klang = (id) => id.replaceAll('-', '').replace(/er(?=s?$)/, 'a')
  .replace(/^ch|t?sch|tch|sh/g, 'S').replace(/tS/g, 'S').replace(/^S(?=[pt])/, 's').replace(/chs|x/g, 'ks').replace(/ph/g, 'f').replace(/qu/g, 'kw').replace(/gn/g, 'ni').replace(/ck/g, 'k')
  .replace(/c(?=[eiy])/g, 's').replace(/ch/g, 'X').replace(/c/g, 'k').replace(/t?[sz]+/g, 's').replace(/dt|th|d/g, 't').replace(/[vw]/g, 'f').replace(/b/g, 'p').replace(/g/g, 'k').replace(/j/g, 'i')
  .replace(/aeu|eu|oi|oy/g, 'O').replace(/a[iy]|e[iy]/g, 'A').replace(/ou/g, 'u').replace(/ue|ie|y/g, 'i').replace(/ae|oe|ea/g, 'e')
  .replace(/(?<=.)h/g, '').replace(/(.)\1+/g, '$1');

const REIHEN = ['qwertzuiop', 'asdfghjkl', 'yxcvbnm'], VOKALE = 'aeiouAO';
/** Tasten, die auf der deutschen Tastatur nebeneinander oder übereinander liegen. */
const NACHBARN = new Set(REIHEN.flatMap((reihe, z) => [...reihe].flatMap((t, i) => [reihe[i + 1], REIHEN[z + 1]?.[i - 1], REIHEN[z + 1]?.[i]].filter(Boolean).flatMap((n) => [t + n, n + t]))));
const tausch = (a, b, laut) => (laut ? (VOKALE.includes(a) && VOKALE.includes(b) ? 0.5 : 1) : NACHBARN.has(a + b) ? 0.7 : 1);
const zeilen = [new Float64Array(80), new Float64Array(80), new Float64Array(80)], nur = { ganz: Infinity, anfang: Infinity };
/** Wie weit liegen zwei Wörter auseinander? Verdrehte, doppelte und Nachbartasten zählen weniger als ein ganz anderer Buchstabe. `anfang`: so weit wie der beste Anfang von `b`, für halb Getipptes. Über `grenze` hört es auf. */
export function abstand(a, b, grenze, laut = false) {
  const m = a.length, n = Math.min(b.length, 79);
  if (m - n > grenze * 1.5 + 1) return nur;
  let [vor, alt, neu] = zeilen;
  for (let j = 0; j <= n; j++) alt[j] = j;
  for (let i = 1; i <= m; i++) {
    const x = a[i - 1], davor = a[i - 2], weg = x === davor ? 0.4 : 1; let klein = neu[0] = i;
    for (let j = 1; j <= n; j++) {
      const y = b[j - 1];
      let w = x === y ? alt[j - 1] : alt[j - 1] + tausch(x, y, laut);
      const ohne = alt[j] + weg, mit = neu[j - 1] + (y === b[j - 2] ? 0.4 : laut && VOKALE.includes(y) ? 0.7 : 1);
      if (ohne < w) w = ohne;
      if (mit < w) w = mit;
      if (x !== y && i > 1 && j > 1 && x === b[j - 2] && davor === y && vor[j - 2] + 0.7 < w) w = vor[j - 2] + 0.7;
      neu[j] = w; if (w < klein) klein = w;
    }
    if (klein > grenze) return nur;
    [vor, alt, neu] = [alt, neu, vor];
  }
  let anfang = Infinity; for (let j = Math.max(1, m - 1); j <= Math.min(n, m + 1); j++) if (alt[j] < anfang) anfang = alt[j];
  return { ganz: alt[n], anfang };
}
/** Welche Buchstaben kommen vor? Fehlen zu viele, lohnt das genaue Vergleichen nicht. */
const buchstaben = (wort) => { let z = 0; for (let i = 0; i < wort.length; i++) z |= 1 << (wort.charCodeAt(i) % 32); return z; };
const zahl = (z) => { let n = 0; for (; z; z &= z - 1) n++; return n; };
/** Wie viel darf bei dieser Länge danebenliegen? Bei kurzen Wörtern liegt sonst alles nah beieinander. */
const erlaubt = (n) => (n <= 3 ? 0.7 : n <= 4 ? 1 : n <= 6 ? 1.4 : n <= 8 ? 1.8 : n <= 12 ? 2.4 : 3);
/** Ein Verzeichnis aus [Kennung, Ziel]. Es nennt zu einer Kennung ähnliche: [{ ziel, id, wert, halb }], das Nächste zuerst. `halb`: Nur der Anfang passt, es ist wohl noch nicht fertig getippt. */
export function verzeichnis(paare) {
  const alle = paare.map(([id, ziel]) => { const glatt = id.replaceAll('-', ''), laut = klang(id); return { id, ziel, glatt, laut, gb: buchstaben(glatt), lb: buchstaben(laut) }; }).filter((e) => e.glatt.length > 2);
  const gemerkt = new Map();
  const suche = (id) => {
    const q = id.replaceAll('-', '').slice(0, 60), laut = klang(q), g = erlaubt(q.length), beste = new Map(), gb = buchstaben(q), lb = buchstaben(laut);
    if (q.length < 3) return [];
    for (const e of alle) {
      const mehr = e.glatt.length - q.length;
      if (-mehr > g + 1 || mehr > g + 1 && q.length < 5) continue;
      const erster = laut[0] === e.laut[0] ? 0 : 0.3;
      let wert = Infinity, halb = Infinity;
      if (zahl(gb & ~e.gb) * 0.7 <= g) { const a = abstand(q, e.glatt, g); wert = a.ganz; halb = a.anfang; }
      if (laut === e.laut) wert = Math.min(wert, 0.25);
      else if (wert > 0.4 && laut.length > 2 && zahl(lb & ~e.lb) * 0.5 <= g) { const a = abstand(laut, e.laut, g, true); wert = Math.min(wert, a.ganz * (laut.length < 4 ? 1.4 : 1.15) + 0.25); if (laut.length > 3) halb = Math.min(halb, a.anfang * 1.15 + 0.25); }
      wert += erster; halb += erster + 0.3;
      const nurHalb = wert > g, gilt = nurHalb ? halb : wert;
      if (nurHalb && (q.length < 5 || halb > g * 0.75)) continue;
      const da = beste.get(e.ziel); if (!da || (nurHalb ? 9 : 0) + gilt < (da.halb ? 9 : 0) + da.wert) beste.set(e.ziel, { ziel: e.ziel, id: e.id, wert: gilt, halb: nurHalb });
    }
    return [...beste.values()].sort((a, b) => a.halb - b.halb || a.wert - b.wert);
  };
  return (id) => { if (!gemerkt.has(id)) { if (gemerkt.size > 300) gemerkt.clear(); gemerkt.set(id, suche(id)); } return gemerkt.get(id); };
}

/** Wörter ohne eigene Ware. „wir brauchen noch Milch“ ist Milch. */
const FLOSKELN = new Set(`der die das den dem des ein eine einen einer eines einem ich wir du ihr mir uns dir euch er sie es man mein meine meinen unser unsere unseren bitte noch auch mal schon wieder und dann nur doch ja also ach so hier heute morgen dringend unbedingt vielleicht evtl eventuell
 brauche brauch brauchen braucht brauchst braeuchte braeuchten benoetige benoetigen will wollen moechte moechten haette haetten gern gerne muss muessen musst soll sollen sollten kannst koennen koenntest kaufe kauf kaufen gekauft einkaufen nachkaufen besorg besorge besorgen hol hole holen mitbringen bring bringe bringst setz setze schreib schreibe pack packe tu nimm denk denke denken
 ist sind alle leer fast bald aus fehlt fehlen fehlte vergiss vergesst vergessen nicht auf liste einkaufsliste zettel an mit neu neue neuen neuer neues paar bisschen bissl etwas was irgendwas genug zuhause daheim`.split(/\s+/));
/** Beschreibt eine Ware nur näher. Beim Suchen zählt das Wort daneben. */
const EIGENSCHAFTEN = new Set(`bio klein kleine kleiner kleines kleinen gross grosse grosser grosses grossen dick dicke dicker dickes duenn duenne duenner frisch frische frischer frisches frischen gut gute guter gutes guten guenstig guenstige billig billige normal normale normaler normales extra stark starke starker starkes weich weiche weicher weiches hart harte harter
 packung pck pkg pack stueck dose glas flasche tuete beutel kiste kasten bund liter gramm kilo kg ml aus im in zum zur fuer fuers von vom ohne gegen beim bei am zu so ganz sehr halbe halber halbes ganze ganzer ganzes zeug sachen ding dinger dings mittel sorte marke groesse riesen mini xxl xl`.split(/\s+/));
export const ohneFloskeln = (id) => id.split('-').filter((w) => !FLOSKELN.has(w)).join('-');
export const kernwoerter = (id) => id.split('-').filter((w) => w.length > 2 && !FLOSKELN.has(w) && !EIGENSCHAFTEN.has(w) && !/^\d/.test(w));

/** „Saft Orange“, „Platten für Lasagne“, „Kohle zum Grillen“: Aus zwei Wörtern werden die Zusammensetzungen, die gemeint sein könnten. */
export function zusammensetzungen(woerter) {
  const aus = [];
  for (const [i, a] of woerter.entries()) for (const [j, b] of woerter.entries()) if (i !== j) {
    const stamm = b.replace(/(?:en|e|n|s|er)$/, '');
    for (const v of i < j ? [b, `${b}n`, `${b}s`, `${b}en`, `${b}er`, stamm, `${stamm}s`, `${stamm}e`, `${stamm}en`] : [b, `${b}n`, `${b}s`]) if (v.length > 2) aus.push(v + a);
  }
  return aus;
}

// Kauyo: die Überschrift der Startseite. „ist alle.“ bleibt stehen, darüber wechselt der Artikel samt Bild, einmal durch die Reihe und zurück zum Kaffee.
// Danach ist Ruhe: Wer länger hinsieht, wird nicht abgelenkt. Ein Tipp hält an oder startet neu. Wer weniger Bewegung eingestellt hat, sieht nur den Kaffee.
import { bildAdresse } from './bilder.js';
import { kurve } from './gleiten.js';

/** Nur Wörter, zu denen „ist alle“ passt. Alle haben ein eigenes Bild oder ein Emoji in derselben Machart. */
export const ALLE = [['Der Kaffee', 'bild:kaffeepackung'], ['Das Klopapier', '🧻'], ['Der Senf', 'bild:senf'], ['Das Müsli', 'bild:muesli'], ['Das Olivenöl', 'bild:olivenoel'], ['Die Seife', '🧼'], ['Das Brot', 'bild:brotlaib'], ['Der Ketchup', 'bild:ketchup']];
const RUHE = 1900, DAUER = 620;

const neu = (art, klasse, ...teile) => { const e = document.createElement(art); e.className = klasse; e.append(...teile); return e; };
function bildVon(symbol) {
  const adresse = bildAdresse(symbol); if (!adresse) return neu('span', 'alle-ding alle-emoji', symbol);
  const b = neu('img', 'alle-ding'); b.src = adresse; b.alt = ''; b.draggable = false; return b;
}

/** Vorgelesen wird immer nur der feste Satz. */
export function alleTitel() {
  const wort = neu('span', 'alle-wort', ALLE[0][0]), fenster = neu('span', 'alle-fenster', wort), platz = neu('span', 'alle-platz', bildVon(ALLE[0][1]));
  const h1 = neu('h1', 'alle', neu('span', 'alle-satz', fenster, neu('span', 'alle-rest', 'ist alle.')), platz);
  h1.tabIndex = -1; h1.setAttribute('aria-label', 'Der Kaffee ist alle.'); for (const e of h1.children) e.setAttribute('aria-hidden', 'true');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return h1;

  const bilder = ALLE.map(([, s]) => bildVon(s)), da = bilder.map((b) => (b.decode ? b.decode().then(() => true, () => false) : Promise.resolve(true)));
  let stelle = 0, uhr = 0, laeuft = true, unterwegs = false;
  const spaeter = (ms = RUHE) => { clearTimeout(uhr); uhr = setTimeout(weiter, ms); };
  async function weiter() {
    if (!h1.isConnected) return;
    if (document.hidden) return spaeter();
    const n = (stelle + 1) % ALLE.length;
    if (unterwegs || !await da[n] || unterwegs || !laeuft || !h1.isConnected) return; // ohne Netz bleibt es beim Kaffee
    stelle = n; unterwegs = true;
    const altW = fenster.lastChild, altB = platz.lastChild, neuW = neu('span', 'alle-wort', ALLE[n][0]), neuB = bilder[n], art = { duration: DAUER, easing: kurve('--feder'), fill: 'both' };
    fenster.append(neuW); platz.append(neuB);
    altW.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-105%)', opacity: 0 }], art);
    neuW.animate([{ transform: 'translateY(105%)', opacity: 0 }, { transform: 'none', opacity: 1 }], art);
    altB.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14px) scale(.7)', opacity: 0 }], { ...art, duration: DAUER * .6 });
    neuB.animate([{ transform: 'translateY(16px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ...art, easing: kurve('--schwung') }).finished.then((a) => {
      unterwegs = false; altW.remove(); altB.remove(); for (const x of [...neuW.getAnimations(), a]) x.cancel();
      if (stelle && laeuft) spaeter(); else laeuft = false;
    }, () => {});
  }
  h1.addEventListener('click', () => { laeuft = !laeuft; if (laeuft) spaeter(120); else clearTimeout(uhr); });
  spaeter(RUHE + 500);
  return h1;
}

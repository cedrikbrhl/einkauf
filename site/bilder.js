// Eigene Bilder der App: fertige Dateien aus site/bilder/, gezeichnet in zeichnungen/bilder.js, gebacken mit tools/backe-bilder.mjs.
import { BILDERLISTE } from './bilderliste.js';
const VORSATZ = 'bild:';
export const BILDER = Object.keys(BILDERLISTE).map((n) => VORSATZ + n);
/** Adresse eines eigenen Bildes oder null. Die Kennung hinten ändert sich mit der Zeichnung, damit nie ein altes Bild hängen bleibt. */
export function bildAdresse(symbol) {
  const name = String(symbol).startsWith(VORSATZ) ? String(symbol).slice(VORSATZ.length) : '';
  return Object.hasOwn(BILDERLISTE, name) ? `bilder/${name}.webp?${BILDERLISTE[name]}` : null;
}
export const istBild = (symbol) => String(symbol).startsWith(VORSATZ);

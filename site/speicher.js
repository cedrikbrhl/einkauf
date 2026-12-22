// Einkauf: Ablage auf diesem Gerät. Der Abgleich bekommt später dieselbe Schnittstelle.
import { anwenden } from './logic.js';

const SCHLUESSEL = 'einkauf-stand';
const istObjekt = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const gueltig = (s) => istObjekt(s) && ['artikel', 'liste', 'kaeufe'].every((k) => istObjekt(s[k]));

export function lokalerSpeicher({ ablage, start }) {
  const hoerer = new Set();
  let stand = null;
  try { stand = JSON.parse(ablage.getItem(SCHLUESSEL)); } catch { /* kaputt oder gesperrt: neu anfangen */ }
  if (!gueltig(stand)) stand = start();
  stand = { listen: {}, ...stand };
  const setze = (neu) => {
    stand = neu;
    try { ablage.setItem(SCHLUESSEL, JSON.stringify(stand)); } catch { /* voll oder gesperrt: nur im Arbeitsspeicher */ }
    for (const fn of hoerer) fn(stand);
  };
  return {
    stand: () => stand,
    schreibe: (ops) => { if (ops.length) setze(anwenden(stand, ops)); },
    beiAenderung: (fn) => { hoerer.add(fn); return () => hoerer.delete(fn); },
    leeren: () => setze(start()),
  };
}

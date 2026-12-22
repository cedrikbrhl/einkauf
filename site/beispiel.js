// Einkauf: erfundene Beispieldaten zum Ausprobieren, solange es keinen Abgleich gibt.
import { eintragen, abhaken, bearbeite, anwenden } from './logic.js';

const TAG = 864e5;

export function beispiel(jetzt) {
  let s = { artikel: {}, liste: {}, kaeufe: {} };
  let nr = 0;
  const auf = (name, ich, t) => { s = anwenden(s, eintragen(s, name, { jetzt: t, ich, neueId: () => `bsp${String(++nr).padStart(3, '0')}` }).ops); };
  const kauf = (name, wo, tage, ich = 'laura') => {
    const t = jetzt - tage * TAG;
    auf(name, ich, t);
    const id = Object.values(s.liste).at(-1).artikel;
    s = anwenden(s, abhaken(s, id, { ansicht: wo, jetzt: t, ich }).ops);
  };
  for (const t of [22, 15, 8]) { kauf('Hafermilch', 'lidl', t); kauf('Bananen', 'lidl', t, 'cedrik'); }
  for (const t of [20, 13, 7]) kauf('Haferflocken', 'lidl', t);
  kauf('Räuchertofu', 'rewe', 6, 'cedrik');
  kauf('Duschgel', 'dm', 5);
  kauf('Kichererbsen', 'lidl', 4, 'cedrik');
  for (const name of ['Hummus', 'Udon', 'Gurke', 'Süßkartoffeln', 'Kaffeepads', 'Räuchertofu', 'Getrocknete Tomaten', 'Zahnpasta', 'Datteln', 'Spülmaschinentabs']) auf(name, 'laura', jetzt);
  s = anwenden(s, bearbeite(s, 'gurke', { notiz: '2' }));
  s = anwenden(s, bearbeite(s, 'zahnpasta', { dringend: true }));
  s = anwenden(s, bearbeite(s, 'raeuchertofu', { notiz: '2 Packungen' }));
  return s;
}

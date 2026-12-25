// Kauyo: Was ist neu? Nur, was man beim Einkaufen wirklich merkt, in einfachen Sätzen. Das Neueste steht oben.
// `nr` zählt hoch. Solange jemand die neueste Nummer nicht gesehen hat, sitzt am Einstellungsknopf ein kleiner Punkt.
export const NEUES = [
  { nr: 2, am: '2026-12-25', punkte: [
    ['🥐', 'Alle Bilder neu', 'Rund 650 Bilder sind neu gezeichnet, viel echter als vorher. Auch die auf deiner Liste.'],
    ['bild:suppengruen', 'Kennt viel mehr', 'Kauyo kennt jetzt rund 1.500 Artikel, von Suppengrün bis Adventskalender. Tippe einfach los.'],
    ['bild:geschenkpapier', 'Fehlt noch ein Bild?', 'Dann fragt Kauyo einmal, ob es das Wort melden darf. So kann das Bild nachkommen.'],
  ] },
  { nr: 1, am: '2026-12-24', punkte: [
    ['💻', 'Auch in groß am Computer', 'Öffne kauyo.app am Computer: Listen, Einkauf und Vorrat stehen nebeneinander.'],
    ['🏪', 'Deine Läden', 'In den Einstellungen wählst du, wo du einkaufst, und legst eigene Läden an, etwa den Hofladen.'],
    ['🔔', 'Nicht vergessen', 'Trag „Pfand wegbringen“ ein. Es steht als Zeile ganz oben, bis es erledigt ist.'],
    ['🏷️', 'Angebot ab einem Tag', 'Wähle in den Details, ab wann ein Angebot gilt. Bis dahin wartet der Artikel klein unter seinem Laden.'],
  ] },
];
export const NEUESTE = NEUES[0].nr;
export const gibtNeues = (gesehen) => (Number(gesehen) || 0) < NEUESTE;

// Kauyo: Was ist neu? Nur, was man beim Einkaufen wirklich merkt, in einfachen Sätzen. Das Neueste steht oben.
// `nr` zählt hoch. Solange jemand die neueste Nummer nicht gesehen hat, sitzt am Einstellungsknopf ein kleiner Punkt.
export const NEUES = [
  { nr: 9, am: '2026-12-28', punkte: [
    ['🧹', 'Aufgeräumte Einstellungen', 'Vorn steht nur noch, was du öfter brauchst. Tipps und Rückmeldung findest du unter „Hilfe“, Neues und Datenschutz unter „Über Kauyo“.'],
  ] },
  { nr: 8, am: '2026-12-28', punkte: [
    ['🔗', 'Einladen mit einem Link', 'Wer deinen Link antippt, legt nur noch ein Konto an und ist dabei. Den Code muss niemand mehr abtippen.'],
    ['💌', 'Kauyo weitergeben', 'Freunde oder Familie möchten eigene Listen? In den Einstellungen verschickst du ihnen unter „Kauyo weitergeben“ einen Link.'],
    ['🔤', 'Alles von A bis Z', 'Unter „Alle Artikel“ steht jede Kategorie jetzt nach dem Alphabet.'],
  ] },
  { nr: 7, am: '2026-12-26', punkte: [
    ['💬', 'Sag, was dir auffällt', 'Hast du eine Idee, oder klappt etwas nicht? In den Einstellungen gibt es unter „Hilfe“ jetzt „Rückmeldung geben“.'],
  ] },
  { nr: 6, am: '2026-12-26', punkte: [
    ['🎁', 'Listen nur für dich', 'Teilst du deine Listen mit jemandem, kannst du einzelne für dich behalten, etwa für Geschenke. Halte die Liste gedrückt und schalte „Nur für mich“ ein. Du erkennst sie am Schloss.'],
  ] },
  { nr: 5, am: '2026-12-26', punkte: [
    ['🏡', 'Wer ist dabei?', 'In den Einstellungen siehst du unter „Haushalt“, mit wem du deine Listen teilst. Dort änderst du auch deinen Namen.'],
  ] },
  { nr: 4, am: '2026-12-26', punkte: [
    ['➕', 'Mehr Platz für deine Liste', 'Unten ist jetzt alles in einer Zeile: links die Läden, rechts das Plus zum Eintragen. Oben schweben nur noch der Listenname und die Einstellungen.'],
  ] },
  { nr: 3, am: '2026-12-25', punkte: [
    ['↩️', 'Mehr lässt sich zurücknehmen', '„Rückgängig“ gibt es jetzt auch, wenn du etwas antippst, einen Laden änderst oder eine Liste löschst.'],
    ['➕', 'Das Plus holt Artikel herüber', 'Steht etwas schon bei einem anderen Laden, kommt es mit dem Plus für diesen Einkauf hierher.'],
    ['✏️', 'Listen leichter bearbeiten', 'An der offenen Liste sitzt ein Stift für Name, Farbe und Symbol.'],
    ['📝', 'Nichts Getipptes geht verloren', 'Wechselst du mitten im Schreiben die App, steht es danach noch da.'],
  ] },
  { nr: 2, am: '2026-12-25', punkte: [
    ['🥐', 'Alle Bilder neu', 'Rund 650 Bilder sind neu gezeichnet, viel echter als vorher. Auch die auf deiner Liste.'],
    ['bild:suppengruen', 'Kennt und versteht mehr', 'Kauyo kennt viel mehr Artikel und findet sie auch vertippt oder umschrieben: „Schampinjons“, „Zeug gegen Kalk“, „noch Milch“.'],
    ['🏪', 'Volle Läden zuerst', 'Unten stehen die Läden vorn, bei denen etwas auf der Liste steht.'],
    ['🔄', 'Herunterziehen aktualisiert', 'Fehlt etwas auf der Liste? Zieh sie ganz oben herunter, dann gleicht Kauyo neu ab.'],
    ['👀', 'Leichter für alle', 'Kauyo richtet sich nach großer Schrift und mehr Kontrast und lässt sich besser vorlesen.'],
    ['bild:geschenkpapier', 'Fehlt noch ein Bild?', 'Dann fragt Kauyo einmal, ob du es dir wünschst. So kann es nachkommen.'],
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

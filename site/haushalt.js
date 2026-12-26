// Kauyo: Haushalte und Codes, ohne Datenbank und ohne Oberfläche.
// Der erste Haushalt liegt in den Sammlungen ganz oben und ist fest eingerichtet. Alle weiteren liegen unter haushalte/{id} (Regeln: firestore.rules).
export const ERSTER = 'erster';
export const wurzel = (haushalt) => (haushalt === ERSTER ? '' : `haushalte/${haushalt}/`);
/** So lange gilt eine Einladung. Die Regeln erlauben höchstens acht Tage. */
export const EINLADUNG_TAGE = 7;

/** Ohne 0/O, 1/I/L: Ein Code wird auch mal vorgelesen oder abgetippt. */
const ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LAENGE = 8;
export function neuerCode(zufall = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  let code = '';
  while (code.length < LAENGE) for (const x of zufall(LAENGE * 2)) if (x < 256 - (256 % ZEICHEN.length) && code.length < LAENGE) code += ZEICHEN[x % ZEICHEN.length]; // ohne Schlagseite
  return code;
}
export const codeText = (code) => `${code.slice(0, 4)}-${code.slice(4)}`;
/** Aus dem Getippten den Code, sonst null. Auch aus der ganzen eingefügten Nachricht: Dort steht er mit Strich. */
export function liesCode(text) {
  const t = String(text).toUpperCase(), glatt = t.replace(/[\s\-–—]/g, '');
  if (/^[A-Z0-9]{8}$/.test(glatt)) return glatt;
  const drin = t.match(/(?<![A-Z0-9])([A-Z0-9]{4})[-–—]([A-Z0-9]{4})(?![A-Z0-9])/);
  return drin ? drin[1] + drin[2] : null;
}

/** Mitglieder in der Reihenfolge, in der sie dazukamen: [{uid, name, gruender}]. */
export const mitgliederVon = (haushalt) => Object.entries(haushalt?.mitglieder || {}).sort(([a, x], [b, y]) => x.seit - y.seit || (a < b ? -1 : 1)).map(([uid, m]) => ({ uid, name: m.name, gruender: haushalt.gruender === uid }));
/** Der erste Haushalt hat kein Mitgliederverzeichnis: Die beiden stehen fest, `namen` sagt, wie sie heißen möchten. */
const ERSTE = ['cedrik', 'laura'];
export const ersteMitglieder = (namen, ich) => (ERSTE.includes(ich) ? ERSTE : [ich]).filter(Boolean).map((uid) => ({ uid, name: namen[uid] || uid[0].toUpperCase() + uid.slice(1), gruender: false }));
/** Wer übernimmt, wenn `uid` geht? Wer am längsten dabei ist. null: niemand mehr da. */
export const nachfolge = (haushalt, uid) => mitgliederVon(haushalt).find((m) => m.uid !== uid)?.uid || null;
/** „Mia, Ben“, der eigene Name zuerst. */
export const namenVon = (mitglieder, ich) => [...mitglieder].sort((a, b) => (b.uid === ich) - (a.uid === ich)).map((m) => m.name).join(', ');

export const anleitung = (adresse, code, art) => [
  art === 'einladung' ? 'Lass uns unsere Einkaufsliste mit Kauyo teilen:' : 'Hier ist Kauyo, eine Einkaufsliste, die nach Läden sortiert ist:',
  // Der Weg in Safari unter iOS 27.3, im Simulator nachgesehen am 25.12.2026. „Teilen“ steht nur bei anderer Adressleiste gleich da.
  `1. Öffne ${adresse} auf dem iPhone in Safari.`,
  '2. Tippe links in der Adressleiste auf die drei Striche, dann auf „Teilen“, „Mehr anzeigen“, „Zum Home-Bildschirm“ und „Hinzufügen“. Siehst du „Teilen“ (Quadrat mit Pfeil) sofort, fang damit an.',
  '3. Öffne Kauyo vom Home-Bildschirm und tippe auf „Ich habe einen Einladungscode“.',
  `4. Dein Code: ${codeText(code)}. Du kannst dort auch diese ganze Nachricht einfügen.`, // Der Punkt trennt den Code vom Rest, falls beim Einfügen die Umbrüche verschwinden
  art === 'einladung' ? `Der Code gilt ${EINLADUNG_TAGE} Tage und nur einmal.` : `Der Code gilt nur einmal. Alle anderen lädst du danach selbst ein: ${EINLADEWEG}.`,
].join('\n');

/** So kommt jemand in einen Haushalt, den es schon gibt. */
export const EINLADEWEG = 'Einstellungen → Haushalt → „Jemanden einladen“';

export const FEHLER = {
  'auth/invalid-credential': 'E-Mail oder Passwort stimmt nicht.', 'auth/wrong-password': 'E-Mail oder Passwort stimmt nicht.', 'auth/user-not-found': 'E-Mail oder Passwort stimmt nicht.',
  'auth/invalid-email': 'Diese E-Mail-Adresse ist nicht vollständig.', 'auth/missing-email': 'Gib deine E-Mail-Adresse ein.', 'auth/missing-password': 'Gib dein Passwort ein.',
  'auth/too-many-requests': 'Zu viele Versuche. Warte ein paar Minuten.', 'auth/network-request-failed': 'Keine Verbindung. Sobald du wieder Netz hast, versuche es noch einmal.', 'auth/user-disabled': 'Dieser Zugang ist gesperrt.',
  'auth/email-already-in-use': 'Zu dieser E-Mail gibt es schon ein Konto. Melde dich damit an.', 'auth/weak-password': 'Das Passwort ist zu einfach. Nimm mindestens 8 Zeichen.', 'auth/password-does-not-meet-requirements': 'Das Passwort ist zu einfach. Nimm ein längeres.',
  'auth/operation-not-allowed': 'Neue Konten sind gerade nicht freigeschaltet.', 'auth/admin-restricted-operation': 'Neue Konten sind gerade nicht freigeschaltet.',
  unavailable: 'Keine Verbindung. Sobald du wieder Netz hast, versuche es noch einmal.', 'deadline-exceeded': 'Keine Verbindung. Sobald du wieder Netz hast, versuche es noch einmal.',
  'code-unbekannt': `Diesen Code gibt es nicht. Vielleicht ist er vertippt oder schon benutzt. Wer dich einlädt, erstellt dir einen neuen unter ${EINLADEWEG}.`, 'code-abgelaufen': 'Dieser Code ist abgelaufen. Lass dir einen neuen schicken.', 'code-verbraucht': `Mit diesem Code gibt es schon einen Haushalt. Willst du dort mitmachen, brauchst du einen neuen Code. Wer schon dabei ist, erstellt ihn unter ${EINLADEWEG}.`,
  'inzwischen-allein': 'Inzwischen bist du allein im Haushalt. Beim Löschen sind alle Listen weg.', 'inzwischen-zusammen': 'Inzwischen ist noch jemand im Haushalt. Die Listen bleiben dort.',
  'permission-denied': 'Das hat nicht geklappt. Schließe Kauyo, öffne es neu und versuche es noch einmal.',
};
FEHLER['privat-offen'] = 'Deine privaten Listen sind noch nicht ganz gespeichert. Prüfe deine Verbindung und versuche es gleich noch einmal.';
export const fehlerText = (e) => FEHLER[e?.code] || `Das hat nicht geklappt. Versuche es gleich noch einmal. (Meldung: ${e?.code || 'unbekannt'})`;

// Prüft firestore.rules gegen die laufende Test-Datenbank (Firebase-Emulator, Projekt demo-einkauf).
// Die Regeln dort brauchen die Zugänge „cedrik“ und „laura“ statt der echten UIDs. Nur erfundene Testkonten.
export const P = 'demo-einkauf', AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1', DB = `http://127.0.0.1:8080/v1/projects/${P}/databases/(default)/documents`;
export const KONTEN = { cedrik: 'cedrik@example.test', laura: 'laura@example.test', fremd: 'fremd@example.test' }, WORT = 'nur-zum-testen';
const ruf = (url, body, kopf = {}, method = 'POST') => fetch(url, { method, headers: { 'content-type': 'application/json', ...kopf }, body: body && JSON.stringify(body) });

export async function frisch() {
  await ruf(`http://127.0.0.1:9099/emulator/v1/projects/${P}/accounts`, null, { authorization: 'Bearer owner' }, 'DELETE');
  await ruf(`http://127.0.0.1:8080/emulator/v1/projects/${P}/databases/(default)/documents`, null, {}, 'DELETE');
  for (const [localId, email] of Object.entries(KONTEN)) {
    const r = await ruf(`${AUTH}/projects/${P}/accounts`, { localId, email, password: WORT }, { authorization: 'Bearer owner' });
    if (!r.ok) throw new Error(await r.text());
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await frisch();
  const zugang = { niemand: {} };
  for (const [wer, email] of Object.entries(KONTEN)) {
    const { idToken } = await (await ruf(`${AUTH}/accounts:signInWithPassword?key=demo`, { email, password: WORT, returnSecureToken: true })).json();
    zugang[wer] = { authorization: `Bearer ${idToken}` };
  }
  let fehler = 0;
  const pruefe = async (wer, sammlung, darf) => {
    const url = `${DB}/${sammlung}/x`;
    const taten = { anlegen: await ruf(url, { fields: { name: { stringValue: 'x' } } }, zugang[wer], 'PATCH'), lesen: await ruf(url, null, zugang[wer], 'GET'), auflisten: await ruf(`${DB}/${sammlung}`, null, zugang[wer], 'GET'), loeschen: await ruf(url, null, zugang[wer], 'DELETE') };
    for (const [tat, r] of Object.entries(taten)) {
      const ok = darf ? r.ok : r.status === 403;
      if (!ok) fehler++;
      if (!ok) console.log('FEHLER', wer, tat, sammlung, r.status);
    }
  };
  for (const s of ['artikel', 'liste', 'kaeufe', 'listen', 'protokoll']) for (const wer of ['cedrik', 'laura', 'fremd', 'niemand']) await pruefe(wer, s, wer === 'cedrik' || wer === 'laura');
  for (const wer of ['cedrik', 'fremd', 'niemand']) { await pruefe(wer, 'anderes', false); await pruefe(wer, 'liste/x/unter', false); }
  console.log(fehler ? `${fehler} Fehler` : 'Regeln in Ordnung');
  process.exitCode = fehler ? 1 : 0;
}

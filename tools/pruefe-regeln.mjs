// Prüft firestore.rules gegen die laufende Test-Datenbank (Firebase-Emulator, Projekt demo-einkauf).
// Die Regeln dort brauchen die Zugänge „cedrik“ und „laura“ statt der echten UIDs. Nur erfundene Testkonten.
export const P = 'demo-einkauf', AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1', DB = `http://127.0.0.1:8080/v1/projects/${P}/databases/(default)/documents`;
export const KONTEN = { cedrik: 'cedrik@example.test', laura: 'laura@example.test', fremd: 'fremd@example.test', mia: 'mia@example.test', ben: 'ben@example.test' }, WORT = 'nur-zum-testen';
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

  // ---------- Weitere Haushalte: Mia gründet, Ben kommt dazu, „fremd“ versucht alles andere ----------
  const wert = (v) => (v instanceof Date ? { timestampValue: v.toISOString() } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'string' ? { stringValue: v } : { mapValue: { fields: felder(v) } });
  const felder = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, wert(v)]));
  const name = (pfad) => `projects/${P}/databases/(default)/documents/${pfad}`;
  const lege = (pfad, daten, maske) => ({ update: { name: name(pfad), fields: felder(daten) }, ...(maske && { updateMask: { fieldPaths: maske } }) }), weg = (pfad) => ({ delete: name(pfad) });
  const tue = async (wer, ...writes) => (await ruf(`${DB}:commit`, { writes }, zugang[wer])).status, lies = async (wer, pfad) => (await ruf(`${DB}/${pfad}`, null, zugang[wer], 'GET')).status;
  let gut = 0;
  const soll = async (text, status, erlaubt) => { const s = await status, ok = erlaubt ? s === 200 : s === 403; if (ok) gut++; else { fehler++; console.log('FEHLER', text, s); } };
  const ja = (text, s) => soll(text, s, true), nein = (text, s) => soll(text, s, false);
  const mensch = (n, seit = Date.now()) => ({ name: n, seit }), morgen = new Date(Date.now() + 864e5), gestern = new Date(Date.now() - 864e5);
  const gruende = (wer, h, code, daten = {}) => tue(wer, lege(`haushalte/${h}`, { gruender: wer, mitglieder: { [wer]: mensch(wer) }, seit: 1, code, ...daten }), lege(`gruendung/${code}`, { haushalt: h }, ['haushalt']));
  const trittBei = (wer, h, code, ...mehr) => tue(wer, lege(`haushalte/${h}`, { mitglieder: { [wer]: mensch(wer) }, code }, [`mitglieder.${wer}`, 'code']), weg(`einladungen/${code}`), ...mehr);
  const A = 'AAAAAAA1', B = 'BBBBBBB2', C = 'CCCCCCC3', D = 'DDDDDDD4', E = 'EEEEEEE5', F = 'FFFFFFF6', G = 'GGGGGGG7', H = 'HHHHHHH8';

  await nein('Laura gibt keinen Gründungscode aus', tue('laura', lege(`gruendung/${A}`, { seit: 1 })));
  await nein('Fremde auch nicht', tue('fremd', lege(`gruendung/${A}`, { seit: 1 })));
  for (const c of [A, B]) await ja('Cedrik gibt Code aus', tue('cedrik', lege(`gruendung/${c}`, { seit: 1 })));
  await nein('Codes auflisten', lies('mia', 'gruendung')); await ja('Cedrik listet sie auf', lies('cedrik', 'gruendung'));
  await nein('Gründen ohne echten Code', gruende('mia', 'h1', C));
  await nein('Gründen, ohne den Code abzustempeln', tue('mia', lege('haushalte/h1', { gruender: 'mia', mitglieder: { mia: mensch('mia') }, seit: 1, code: A })));
  await nein('Code abstempeln ohne Haushalt', tue('mia', lege(`gruendung/${A}`, { haushalt: 'h1' }, ['haushalt'])));
  await nein('Gründen auf fremden Namen', gruende('mia', 'h1', A, { gruender: 'ben' }));
  await nein('Beim Gründen andere eintragen', gruende('mia', 'h1', A, { mitglieder: { mia: mensch('mia'), ben: mensch('ben') } }));
  await nein('Ohne Anmeldung gründen', gruende('niemand', 'h1', A));
  await ja('Mia gründet', gruende('mia', 'h1', A));
  await nein('Derselbe Code ein zweites Mal', gruende('fremd', 'h2', A));
  await nein('Zwei Haushalte mit einem Code', tue('fremd', lege('haushalte/h8', { gruender: 'fremd', mitglieder: { fremd: mensch('f') }, seit: 1, code: B }), lege('haushalte/h9', { gruender: 'fremd', mitglieder: { fremd: mensch('f') }, seit: 1, code: B }), lege(`gruendung/${B}`, { haushalt: 'h8' }, ['haushalt'])));
  await ja('Fremd gründet eigenen Haushalt', gruende('fremd', 'h2', B));

  for (const s of ['artikel', 'liste', 'kaeufe', 'listen', 'protokoll']) {
    await ja(`Mia schreibt ${s}`, tue('mia', lege(`haushalte/h1/${s}/x`, { name: 'x' }))); await ja(`Mia liest ${s}`, lies('mia', `haushalte/h1/${s}`));
    for (const wer of ['fremd', 'ben', 'cedrik', 'laura', 'niemand']) { await nein(`${wer} liest ${s}`, lies(wer, `haushalte/h1/${s}`)); await nein(`${wer} liest ${s}/x`, lies(wer, `haushalte/h1/${s}/x`)); await nein(`${wer} schreibt ${s}`, tue(wer, lege(`haushalte/h1/${s}/y`, { name: 'y' }))); await nein(`${wer} löscht ${s}`, tue(wer, weg(`haushalte/h1/${s}/x`))); }
    await nein(`Mia liest euer ${s}`, lies('mia', s)); await nein(`Mia schreibt euer ${s}`, tue('mia', lege(`${s}/y`, { name: 'y' })));
  }
  await nein('Unbekannte Sammlung', tue('mia', lege('haushalte/h1/anderes/x', { name: 'x' })));
  for (const wer of ['fremd', 'cedrik', 'niemand']) { await nein(`${wer} liest den Haushalt`, lies(wer, 'haushalte/h1')); await nein(`${wer} listet Haushalte auf`, lies(wer, 'haushalte')); }

  await nein('Fremder trägt sich ohne Code ein', tue('fremd', lege('haushalte/h1', { mitglieder: { fremd: mensch('f') } }, ['mitglieder.fremd'])));
  await nein('Fremder lädt sich selbst ein', tue('fremd', lege(`einladungen/${C}`, { haushalt: 'h1', von: 'fremd', bis: morgen })));
  await nein('Einladung ohne Ende', tue('mia', lege(`einladungen/${C}`, { haushalt: 'h1', von: 'mia', bis: new Date(Date.now() + 30 * 864e5) })));
  await nein('Schwacher Code', tue('mia', lege('einladungen/ABC', { haushalt: 'h1', von: 'mia', bis: morgen })));
  await ja('Mia lädt ein', tue('mia', lege(`einladungen/${C}`, { haushalt: 'h1', von: 'mia', bis: morgen }))); await ja('Mia lädt noch einmal ein', tue('mia', lege(`einladungen/${E}`, { haushalt: 'h1', von: 'mia', bis: gestern })));
  await ja('Ben schlägt den Code nach', lies('ben', `einladungen/${C}`)); await nein('Ohne Anmeldung nicht', lies('niemand', `einladungen/${C}`)); await nein('Einladungen auflisten', lies('ben', 'einladungen'));
  await nein('Fremder löscht die Einladung', tue('fremd', weg(`einladungen/${C}`))); await nein('Fremder biegt sie um', tue('fremd', lege(`einladungen/${C}`, { haushalt: 'h2' }, ['haushalt'])));
  await nein('Beitritt in den falschen Haushalt', trittBei('ben', 'h2', C)); await nein('Beitritt mit abgelaufenem Code', trittBei('ben', 'h1', E));
  await nein('Beitritt, ohne den Code zu verbrauchen', tue('ben', lege('haushalte/h1', { mitglieder: { ben: mensch('ben') }, code: C }, ['mitglieder.ben', 'code'])));
  await nein('Beitritt und dabei Mia hinauswerfen', tue('ben', lege('haushalte/h1', { mitglieder: { ben: mensch('ben') }, code: C }, ['mitglieder', 'code']), weg(`einladungen/${C}`)));
  await nein('Beitritt und dabei Gründer werden', tue('ben', lege('haushalte/h1', { mitglieder: { ben: mensch('ben') }, code: C, gruender: 'ben' }, ['mitglieder.ben', 'code', 'gruender']), weg(`einladungen/${C}`)));
  await nein('Beitritt für jemand anderen', tue('ben', lege('haushalte/h1', { mitglieder: { fremd: mensch('f') }, code: C }, ['mitglieder.fremd', 'code']), weg(`einladungen/${C}`)));
  await nein('Sich beim Beitritt vordrängeln', tue('ben', lege('haushalte/h1', { mitglieder: { ben: mensch('ben', -9) }, code: C }, ['mitglieder.ben', 'code']), weg(`einladungen/${C}`)));
  await ja('Ben tritt bei', trittBei('ben', 'h1', C)); await nein('Derselbe Code noch einmal', trittBei('fremd', 'h1', C));
  await ja('Ben liest die Liste', lies('ben', 'haushalte/h1/liste')); await ja('Ben schreibt', tue('ben', lege('haushalte/h1/liste/z', { name: 'z' })));

  await ja('Ben ändert seinen Namen', tue('ben', lege('haushalte/h1', { mitglieder: { ben: { name: 'Benni' } } }, ['mitglieder.ben.name']))); await nein('Ben drängelt sich in der Nachfolge vor', tue('ben', lege('haushalte/h1', { mitglieder: { ben: mensch('Benni', -9) } }, ['mitglieder.ben']))); await nein('Ben schließt zu, obwohl Mia da ist', tue('ben', lege('haushalte/h1', { zu: true }, ['zu'])));
  await nein('Ben ändert Mias Namen', tue('ben', lege('haushalte/h1', { mitglieder: { mia: mensch('X') } }, ['mitglieder.mia']))); await nein('Leerer Name', tue('ben', lege('haushalte/h1', { mitglieder: { ben: { name: '' } } }, ['mitglieder.ben.name'])));
  await nein('Ben wirft Mia hinaus', tue('ben', lege('haushalte/h1', {}, ['mitglieder.mia']))); await nein('Ben macht sich zum Gründer', tue('ben', lege('haushalte/h1', { gruender: 'ben' }, ['gruender'])));
  await nein('Ben holt jemanden ohne Einladung', tue('ben', lege('haushalte/h1', { mitglieder: { fremd: mensch('f') } }, ['mitglieder.fremd']))); await nein('Ben löst den Haushalt auf', tue('ben', weg('haushalte/h1')));
  await nein('Mia geht, ohne zu übergeben', tue('mia', lege('haushalte/h1', {}, ['mitglieder.mia']))); await ja('Mia geht und übergibt an Ben', tue('mia', lege('haushalte/h1', { gruender: 'ben' }, ['mitglieder.mia', 'gruender'])));
  await nein('Mia sieht danach nichts mehr', lies('mia', 'haushalte/h1/liste')); await nein('Mia kommt nicht einfach zurück', tue('mia', lege('haushalte/h1', { mitglieder: { mia: mensch('mia') } }, ['mitglieder.mia'])));
  await ja('Ben lädt Mia wieder ein', tue('ben', lege(`einladungen/${D}`, { haushalt: 'h1', von: 'ben', bis: morgen }))); await ja('Mia ist wieder da', trittBei('mia', 'h1', D));
  await nein('Einladung auf fremden Namen', tue('mia', lege(`einladungen/${F}`, { haushalt: 'h1', von: 'ben', bis: morgen }))); await ja('Mia lädt vor dem Rauswurf ein', tue('mia', lege(`einladungen/${F}`, { haushalt: 'h1', von: 'mia', bis: morgen })));
  await ja('Ben entfernt Mia', tue('ben', lege('haushalte/h1', {}, ['mitglieder.mia'])));
  await nein('Mia kommt mit ihrem alten Code nicht zurück', trittBei('mia', 'h1', F)); await nein('Und auch sonst niemand', trittBei('fremd', 'h1', F));
  await nein('Auflösen, ohne vorher zuzuschließen', tue('ben', lege('haushalte/h1', { ende: 1 }))); await nein('Dokument ganz löschen', tue('ben', weg('haushalte/h1')));
  await ja('Ben lädt noch jemanden ein', tue('ben', lege(`einladungen/${G}`, { haushalt: 'h1', von: 'ben', bis: morgen }))); await ja('Ben schließt zu', tue('ben', lege('haushalte/h1', { zu: true }, ['zu']))); await nein('Beitritt beim Auflösen', trittBei('fremd', 'h1', G));
  await ja('Ben räumt aus, bis auf einen Rest', tue('ben', weg('haushalte/h1/liste/z'))); await ja('Ben löst auf', tue('ben', lege('haushalte/h1', { ende: 1 })));
  await ja('Cedrik gibt noch einen Code aus', tue('cedrik', lege(`gruendung/${H}`, { seit: 1 }))); await nein('Unter derselben Kennung neu gründen', gruende('mia', 'h1', H)); await nein('Rest lesen', lies('mia', 'haushalte/h1/liste')); await nein('Grabstein ändern', tue('ben', lege('haushalte/h1', { ende: 2 })));
  await nein('Danach ist alles zu', lies('ben', 'haushalte/h1/kaeufe'));

  await ja('Eigener Wegweiser', tue('fremd', lege('nutzer/fremd', { haushalt: 'h2' }))); await ja('lesen', lies('fremd', 'nutzer/fremd')); await nein('fremder Wegweiser', lies('ben', 'nutzer/fremd')); await nein('fremden ändern', tue('ben', lege('nutzer/fremd', { haushalt: 'h2' }))); await nein('Ballast im Wegweiser', tue('fremd', lege('nutzer/fremd', { haushalt: 'h2', x: 'y' }))); await ja('Wegweiser löschen', tue('fremd', weg('nutzer/fremd')));
  await nein('Wegweiser in einen fremden Haushalt', tue('mia', lege('nutzer/mia', { haushalt: 'h2' }))); await nein('Wegweiser ins Leere', tue('mia', lege('nutzer/mia', { haushalt: 'gibtsnicht' })));
  console.log(`${gut} Zugriffe auf Haushalte wie gewünscht`);
  // ---------- Wörter ohne Bild ----------
  const wort = (w, zahl, mehr = {}) => lege(`fehlende/${w}`, { zahl, zuletzt: '2026-12-25', ...mehr });
  await nein('Wer keinen Haushalt hat, meldet nichts', tue('fremd', wort('yuzu', 1))); await ja('Fremd trägt den eigenen Haushalt ein', tue('fremd', lege('nutzer/fremd', { haushalt: 'h2' })));
  await ja('Fremd (mit Haushalt) meldet ein Wort', tue('fremd', wort('süßlupinen schrot', 1))); await ja('Laura zählt es hoch', tue('laura', wort('süßlupinen schrot', 2)));
  await nein('Um mehr als eins', tue('fremd', wort('süßlupinen schrot', 9))); await nein('Gleich mit hundert anfangen', tue('fremd', wort('yuzu', 100))); await nein('Zurücksetzen', tue('fremd', wort('süßlupinen schrot', 1)));
  await nein('Mit Namen dazu', tue('fremd', wort('yuzu', 1, { von: 'fremd' }))); await nein('Zahlen im Wort', tue('fremd', wort('ruf 0171', 1))); await nein('Adresse', tue('fremd', wort('a@b', 1))); await nein('Zu lang', tue('fremd', wort('x'.repeat(41), 1)));
  await nein('Ohne Datum', tue('fremd', lege('fehlende/yuzu', { zahl: 1 }))); await nein('Ohne Anmeldung', tue('niemand', wort('yuzu', 1)));
  for (const wer of ['fremd', 'laura', 'niemand']) { await nein(`${wer} liest die Wörter`, lies(wer, 'fehlende')); await nein(`${wer} liest ein Wort`, lies(wer, 'fehlende/yuzu')); await nein(`${wer} löscht`, tue(wer, weg('fehlende/süßlupinen schrot'))); }
  await ja('Cedrik liest sie', lies('cedrik', 'fehlende')); await ja('Cedrik löscht eins', tue('cedrik', weg('fehlende/süßlupinen schrot')));

  // ---------- Rückmeldungen ----------
  const K = (z) => z.repeat(20), jetzt = { updateTransforms: [{ fieldPath: 'am', setToServerValue: 'REQUEST_TIME' }] };
  const melde = (wer, id, mehr = {}, zeit = jetzt) => ({ ...lege(`rueckmeldungen/${id}`, { art: 'idee', text: 'Mehr Farben', name: 'Mia', uid: wer, ...mehr }), ...zeit });
  await nein('Wer keinen Haushalt hat, schreibt nichts', tue('mia', melde('mia', K('m')))); await nein('Ohne Anmeldung schreibt niemand', tue('niemand', melde('niemand', K('n'))));
  await ja('Fremd schreibt eine Idee', tue('fremd', melde('fremd', K('f')))); await ja('Laura meldet einen Fehler', tue('laura', melde('laura', K('l'), { art: 'fehler', geraet: 'iPhone' }))); await ja('Cedrik auch', tue('cedrik', melde('cedrik', K('c'))));
  await ja('Genau 1000 Zeichen', tue('fremd', melde('fremd', K('g'), { text: 'ü'.repeat(1000) })));
  for (const [text, mehr] of Object.entries({ 'Zu lang': { text: 'x'.repeat(1001) }, Leer: { text: '' }, 'Kein Text': { text: 5 }, 'Unter fremder Kennung': { uid: 'laura' }, 'Unbekannte Art': { art: 'lob' }, 'Gerät bei einer Idee': { geraet: 'iPhone' }, 'Gerät zu lang': { art: 'fehler', geraet: 'x'.repeat(201) }, 'Gerät als Zahl': { art: 'fehler', geraet: 5 }, 'Name zu lang': { name: 'x'.repeat(31) }, 'Ohne Namen': { name: '' }, 'Etwas dazu': { liste: 'Brot' } })) await nein(text, tue('fremd', melde('fremd', K('x'), mehr)));
  await nein('Eigene Uhrzeit', tue('fremd', melde('fremd', K('x'), { am: new Date(0) }, {}))); await nein('Ohne Uhrzeit', tue('fremd', melde('fremd', K('x'), {}, {}))); await nein('Kurze Kennung', tue('fremd', melde('fremd', 'x')));
  await nein('Nachträglich ändern', tue('fremd', melde('fremd', K('f'), { text: 'Anders' }))); await nein('Auch Cedrik ändert nichts', tue('cedrik', melde('cedrik', K('f'))));
  const suche = async (wer, uid) => (await ruf(`${DB}:runQuery`, { structuredQuery: { from: [{ collectionId: 'rueckmeldungen' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } } } }, zugang[wer])).status;
  for (const wer of ['laura', 'mia', 'niemand']) { await nein(`${wer} liest alle Rückmeldungen`, lies(wer, 'rueckmeldungen')); await nein(`${wer} liest die von Fremd`, lies(wer, `rueckmeldungen/${K('f')}`)); await nein(`${wer} sucht nach denen von Fremd`, suche(wer, 'fremd')); await nein(`${wer} löscht sie`, tue(wer, weg(`rueckmeldungen/${K('f')}`))); }
  await ja('Fremd liest die eigene', lies('fremd', `rueckmeldungen/${K('f')}`)); await ja('und findet alle eigenen', suche('fremd', 'fremd')); await nein('aber nicht alle', lies('fremd', 'rueckmeldungen')); await ja('Fremd löscht die eigene', tue('fremd', weg(`rueckmeldungen/${K('f')}`)));
  await ja('Cedrik liest alle', lies('cedrik', 'rueckmeldungen')); await ja('Cedrik löscht Lauras', tue('cedrik', weg(`rueckmeldungen/${K('l')}`)));

  // ---------- Kauyo weitergeben: Wer einen Haushalt hat, lädt andere zu einem eigenen ein ----------
  const liste = (...c) => ({ arrayValue: { values: c.map((x) => ({ stringValue: x })) } }), wg = (wer, ...c) => ({ update: { name: name(`weitergegeben/${wer}`), fields: { codes: liste(...c) } } }), tage = (n) => new Date(Date.now() + n * 864e5), WC = Array.from({ length: 11 }, (_, i) => `WWWWWW${10 + i}`);
  const gib = (wer, code, codes, mehr = {}) => tue(wer, lege(`gruendung/${code}`, { seit: 1, von: wer, bis: tage(14), ...mehr }), wg(wer, ...codes));
  await nein('Ohne Haushalt gibt niemand weiter', gib('mia', WC[0], [WC[0]])); await nein('Ohne Anmeldung auch nicht', gib('niemand', WC[0], [WC[0]]));
  await nein('Ohne Mitzählen', tue('fremd', lege(`gruendung/${WC[0]}`, { seit: 1, von: 'fremd', bis: tage(14) }))); await nein('Unter fremdem Namen', gib('fremd', WC[0], [WC[0]], { von: 'mia' })); await nein('Zu lange gültig', gib('fremd', WC[0], [WC[0]], { bis: tage(30) })); await nein('Gleich mit Haushalt', gib('fremd', WC[0], [WC[0]], { haushalt: 'h1' }));
  await nein('Ohne Ablauf', tue('fremd', lege(`gruendung/${WC[0]}`, { seit: 1, von: 'fremd' }), wg('fremd', WC[0]))); await nein('Zwei auf einmal', tue('fremd', lege(`gruendung/${WC[0]}`, { seit: 1, von: 'fremd', bis: tage(14) }), lege(`gruendung/${WC[1]}`, { seit: 1, von: 'fremd', bis: tage(14) }), wg('fremd', WC[0], WC[1])));
  for (let i = 0; i < 10; i++) await ja(`Fremd gibt Link ${i + 1} weiter`, gib('fremd', WC[i], WC.slice(0, i + 1)));
  await nein('Der elfte geht nicht', gib('fremd', WC[10], WC)); await nein('Einen alten dafür herausnehmen', gib('fremd', WC[10], WC.slice(1))); await nein('Zählung löschen, solange der Haushalt da ist', tue('fremd', weg('weitergegeben/fremd'))); await nein('Fremde Zählung lesen', lies('mia', 'weitergegeben/fremd'));
  const wegeliste = async (wer, von) => (await ruf(`${DB}:runQuery`, { structuredQuery: { from: [{ collectionId: 'gruendung' }], ...(von && { where: { fieldFilter: { field: { fieldPath: 'von' }, op: 'EQUAL', value: { stringValue: von } } } }) } }, zugang[wer])).status;
  await ja('Fremd sieht die eigenen', wegeliste('fremd', 'fremd')); await nein('Mia sieht sie nicht', wegeliste('mia', 'fremd')); await nein('Alle auflisten', wegeliste('fremd')); await ja('Cedrik sieht alle', wegeliste('cedrik'));
  await nein('Mia löscht fremden Link', tue('mia', weg(`gruendung/${WC[9]}`))); await ja('Fremd löscht den eigenen', tue('fremd', weg(`gruendung/${WC[9]}`))); await nein('Gelöscht zählt trotzdem mit', gib('fremd', WC[10], [...WC.slice(0, 9), WC[10]]));
  await ja('Mia gründet damit', tue('mia', lege('haushalte/w1', { gruender: 'mia', mitglieder: { mia: mensch('Mia') }, seit: 1, code: WC[0] }), lege(`gruendung/${WC[0]}`, { haushalt: 'w1' }, ['haushalt']), lege('nutzer/mia', { haushalt: 'w1' })));
  await nein('Ein zweites Mal geht der Link nicht', gruende('ben', 'w2', WC[0])); await nein('Mia gibt nur mit eigener Zählung weiter', tue('mia', lege('gruendung/MMMMMMM1', { seit: 1, von: 'mia', bis: tage(14) }), wg('fremd', 'MMMMMMM1')));
  for (const wer of ['laura', 'fremd', 'mia']) { await nein(`${wer} stellt den Schalter`, tue(wer, lege('schalter/weitergeben', { an: true }))); await nein(`${wer} liest ihn`, lies(wer, 'schalter/weitergeben')); }
  await ja('Cedrik schaltet ab', tue('cedrik', lege('schalter/weitergeben', { an: false }))); await nein('Dann gibt Mia nichts weiter', gib('mia', 'MMMMMMM1', ['MMMMMMM1'])); await ja('Cedrik schon', tue('cedrik', lege('gruendung/CCCCCCC9', { seit: 1, von: 'cedrik' }))); await nein('Cedrik schreibt anderes in den Schalter', tue('cedrik', lege('schalter/weitergeben', { an: 'ja' })));
  await ja('Und wieder an', tue('cedrik', lege('schalter/weitergeben', { an: true }))); await ja('Mia gibt weiter, der Link ist morgen vorbei', gib('mia', 'MMMMMMM1', ['MMMMMMM1'], { bis: tage(1) })); await ja('Laura gibt weiter', gib('laura', 'LLLLLLL1', ['LLLLLLL1']));
  await ja('Mia lässt noch einen gleich ablaufen', gib('mia', 'MMMMMMM2', ['MMMMMMM1', 'MMMMMMM2'], { bis: gestern })); await nein('Mit abgelaufenem Link gründen', gruende('ben', 'w3', 'MMMMMMM2')); await ja('Mit gültigem schon', gruende('ben', 'w3', 'MMMMMMM1'));
  await ja('Mit dem Konto geht auch die Zählung', tue('mia', weg('nutzer/mia'), weg('weitergegeben/mia')));

  // ---------- Nutzung: nur Summen ----------
  const tagVor = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), T = tagVor(0);
  const zaehle = (wer, tag, z) => tue(wer, { ...lege(`nutzung/${tag}`, {}), updateMask: { fieldPaths: [] }, updateTransforms: Object.entries(z).map(([k, n]) => ({ fieldPath: `z.\`${k}\``, increment: { integerValue: String(n) } })) });
  await nein('Wer keinen Haushalt hat, zählt nicht mit', zaehle('mia', T, { auf: 1 })); await nein('Ohne Anmeldung zählt niemand', zaehle('niemand', T, { auf: 1 }));
  await ja('Fremd zählt', zaehle('fremd', T, { auf: 1, 'k-haken-alle': 3, 'v-e73ea64-auf': 1 })); await ja('Laura zählt drauf', zaehle('laura', T, { auf: 1, 'd-10s': 1 })); await ja('Cedrik auch, mit weniger', zaehle('cedrik', T, { 'd-10s': -1, 'd-1m': 1 }));
  await ja('Ein Tag von vor sechs Wochen', zaehle('fremd', tagVor(44), { wieder: 1 })); await ja('Morgen (Zeitzone)', zaehle('fremd', tagVor(-1), { auf: 1 }));
  for (const tag of [tagVor(70), tagVor(-5), 'heute', '2026-13-01', `${T}x`]) await nein(`Tag ${tag}`, zaehle('fremd', tag, { auf: 1 }));
  for (const [was, daten] of Object.entries({ 'Text statt Zahl': { z: { auf: 'Oma' } }, 'Freier Name': { z: { auf: 1, 'Geschenk für Oma': 1 } }, 'Name zu lang': { z: { [`k-${'a'.repeat(30)}`]: 1 } }, 'Ein Feld daneben': { z: { auf: 1 }, uid: 'fremd' }, 'Nichts drin': { z: {} }, 'Kein Fach': { z: 5 } })) await nein(was, tue('fremd', lege(`nutzung/${tagVor(1)}`, daten)));
  await ja('Mit Zahlen geht derselbe Weg', tue('fremd', lege(`nutzung/${tagVor(1)}`, { z: { auf: 1, 'k-laden': 2 } })));
  await nein('Die Summe durch eine andere ersetzen', tue('fremd', lege(`nutzung/${T}`, { z: { auf: 1 } })));
  for (const wer of ['laura', 'fremd', 'mia', 'niemand']) { await nein(`${wer} liest die Nutzung`, lies(wer, 'nutzung')); await nein(`${wer} liest einen Tag`, lies(wer, `nutzung/${T}`)); await nein(`${wer} löscht ihn`, tue(wer, weg(`nutzung/${T}`))); }
  await ja('Cedrik liest die Nutzung', lies('cedrik', 'nutzung')); await ja('Cedrik löscht einen Tag', tue('cedrik', weg(`nutzung/${T}`)));

  // ---------- Private Listen: nur das eigene Konto ----------
  for (const s of ['artikel', 'liste', 'kaeufe', 'listen']) for (const wer of ['laura', 'fremd']) {
    const hier = `privat/${wer}/${s}`;
    await ja(`${wer} schreibt privat ${s}`, tue(wer, lege(`${hier}/x`, { name: 'x' }))); await ja(`${wer} liest`, lies(wer, `${hier}/x`)); await ja(`${wer} listet auf`, lies(wer, hier)); await ja(`${wer} ändert`, tue(wer, lege(`${hier}/x`, { name: 'y' })));
    for (const andere of ['cedrik', 'laura', 'fremd', 'ben', 'mia', 'niemand'].filter((x) => x !== wer)) {
      await nein(`${andere} liest ${hier}`, lies(andere, `${hier}/x`)); await nein(`${andere} listet ${hier} auf`, lies(andere, hier));
      await nein(`${andere} schreibt in ${hier}`, tue(andere, lege(`${hier}/z`, { name: 'z' }))); await nein(`${andere} ändert ${hier}`, tue(andere, lege(`${hier}/x`, { name: 'z' }))); await nein(`${andere} löscht ${hier}`, tue(andere, weg(`${hier}/x`)));
    }
  }
  const quer = async (wer, sammlung) => (await ruf(`${DB}:runQuery`, { structuredQuery: { from: [{ collectionId: sammlung, allDescendants: true }] } }, zugang[wer])).status;
  for (const s of ['liste', 'listen', 'artikel', 'kaeufe']) for (const wer of ['cedrik', 'laura', 'fremd']) await nein(`${wer} sucht quer über alle „${s}“`, quer(wer, s));
  await nein('Andere Sammlung im privaten Bereich', tue('laura', lege('privat/laura/anderes/x', { name: 'x' }))); await nein('Dokument am Eingang', tue('laura', lege('privat/laura', { name: 'x' }))); await nein('Tiefer hinein', tue('laura', lege('privat/laura/liste/x/unter/y', { name: 'x' })));
  await nein('Wer die Bereiche auflisten will', lies('cedrik', 'privat'));
  await ja('Laura stellt eine Liste auf privat, in einem Zug', tue('laura', lege('privat/laura/listen/g', { name: 'Geschenke' }), weg('listen/g')));
  await nein('In einen fremden Bereich umziehen', tue('laura', lege('privat/cedrik/listen/g', { name: 'Geschenke' }), weg('listen/g')));
  await nein('Ohne Haushalt nichts anlegen', tue('mia', lege('privat/mia/liste/x', { name: 'x' }))); await ja('Eigenes lesen geht trotzdem', lies('mia', 'privat/mia/liste'));
  await ja('Fremd verlässt den Wegweiser', tue('fremd', weg('nutzer/fremd'))); await ja('und liest seine privaten weiter', lies('fremd', 'privat/fremd/liste/x')); await nein('schreibt aber nichts Neues', tue('fremd', lege('privat/fremd/liste/neu', { name: 'x' }))); await ja('und kann sie löschen', tue('fremd', weg('privat/fremd/liste/x')));
  // ---------- Briefkasten: Der Kurzbefehl wirft ohne Anmeldung ein. Nur für den ersten Haushalt, alle anderen kommen weder hinein noch heran ----------
  const z = (x) => x.repeat(40), brief = (kasten, id, daten = { text: 'Milch', zeit: '2026-12-31T10:00:00+01:00' }) => lege(`briefkasten/${kasten}/post/${id}`, daten), kasten = (wer, mehr = {}) => ({ uid: wer, von: wer, haushalt: 'erster', ...mehr });
  const frage = async (wer, sammlung, feld, wertVon, ueberall) => (await ruf(`${DB}:runQuery`, { structuredQuery: { from: [{ collectionId: sammlung, ...(ueberall && { allDescendants: true }) }], ...(feld && { where: { fieldFilter: { field: { fieldPath: feld }, op: 'EQUAL', value: wert(wertVon) } } }) } }, zugang[wer])).status;
  await ja('Fremd hat wieder einen eigenen Haushalt', tue('fremd', lege('nutzer/fremd', { haushalt: 'h2' })));
  await nein('Einwerfen, wo es keinen Briefkasten gibt', tue('niemand', brief(z('a'), 'x')));
  for (const wer of ['fremd', 'ben', 'mia', 'niemand']) {
    await nein(`${wer} stellt bei euch einen Briefkasten auf`, tue(wer, lege(`briefkasten/${z('f')}`, kasten(wer)))); await nein(`${wer} tut es in Cedriks Namen`, tue(wer, lege(`briefkasten/${z('f')}`, kasten('cedrik'))));
    await nein(`${wer} stellt einen für einen anderen Haushalt auf`, tue(wer, lege(`briefkasten/${z('f')}`, kasten(wer, { haushalt: 'h2' }))));
  }
  await ja('Cedrik stellt einen Briefkasten auf', tue('cedrik', lege(`briefkasten/${z('a')}`, kasten('cedrik')))); await ja('Laura auch', tue('laura', lege(`briefkasten/${z('b')}`, kasten('laura'))));
  await nein('Für jemand anderen', tue('cedrik', lege(`briefkasten/${z('c')}`, kasten('laura')))); await nein('Für einen fremden Haushalt', tue('cedrik', lege(`briefkasten/${z('c')}`, kasten('cedrik', { haushalt: 'h2' })))); await nein('Zu kurzer Zugang', tue('cedrik', lege('briefkasten/abc', kasten('cedrik')))); await nein('Mit Feldern zu viel', tue('cedrik', lege(`briefkasten/${z('c')}`, kasten('cedrik', { x: 1 })))); await nein('Ohne Haushalt', tue('cedrik', lege(`briefkasten/${z('c')}`, { uid: 'cedrik', von: 'cedrik' })));
  await nein('Cedrik übernimmt Lauras Briefkasten', tue('cedrik', lege(`briefkasten/${z('b')}`, kasten('cedrik')))); await nein('Cedrik ändert den eigenen', tue('cedrik', lege(`briefkasten/${z('a')}`, { haushalt: 'h2' }, ['haushalt']))); await nein('Cedrik räumt Lauras weg', tue('cedrik', weg(`briefkasten/${z('b')}`)));
  await ja('Der Kurzbefehl wirft ein', tue('niemand', brief(z('a'), 'x'))); await ja('Auch bei Laura', tue('niemand', brief(z('b'), 'x')));
  await nein('Einen Brief überschreiben', tue('niemand', brief(z('a'), 'x', { text: 'Bier', zeit: '' }))); await nein('Leer', tue('niemand', brief(z('a'), 'y', { text: '', zeit: '' }))); await nein('Zu lang', tue('niemand', brief(z('a'), 'y', { text: 'x'.repeat(501), zeit: '' }))); await nein('Zeit zu lang', tue('niemand', brief(z('a'), 'y', { text: 'x', zeit: 'x'.repeat(41) }))); await nein('Kein Text', tue('niemand', brief(z('a'), 'y', { text: 5, zeit: '' }))); await nein('Ohne Zeit', tue('niemand', brief(z('a'), 'y', { text: 'x' }))); await nein('Mit Feldern zu viel', tue('niemand', brief(z('a'), 'y', { text: 'x', zeit: '', liste: 'x' })));
  await nein('Mit dem Zugang woanders hin', tue('niemand', lege(`briefkasten/${z('a')}/anderes/x`, { text: 'x', zeit: '' }))); await nein('Mit dem Zugang gleich auf die Liste', tue('niemand', brief(z('a'), 'y'), lege('liste/y', { artikel: 'milch' })));
  for (const wer of ['niemand', 'fremd', 'ben', 'mia']) {
    for (const [was, pfad] of [['den Briefkasten', `briefkasten/${z('a')}`], ['alle Briefkästen', 'briefkasten'], ['die Post', `briefkasten/${z('a')}/post`], ['einen Brief', `briefkasten/${z('a')}/post/x`]]) await nein(`${wer} liest ${was}`, lies(wer, pfad));
    await nein(`${wer} sucht nach eurem Haushalt`, frage(wer, 'briefkasten', 'haushalt', 'erster')); await nein(`${wer} sucht nach Cedrik`, frage(wer, 'briefkasten', 'uid', 'cedrik')); await nein(`${wer} nimmt einen Brief weg`, tue(wer, weg(`briefkasten/${z('a')}/post/x`))); await nein(`${wer} räumt den Briefkasten weg`, tue(wer, weg(`briefkasten/${z('a')}`)));
  }
  await nein('Fremd holt einen Brief auf die eigene Liste', tue('fremd', weg(`briefkasten/${z('a')}/post/x`), lege('haushalte/h2/liste/y', { artikel: 'milch' })));
  for (const wer of ['cedrik', 'laura', 'fremd', 'niemand']) for (const s of ['post', 'briefkasten']) await nein(`${wer} sucht quer über alle „${s}“`, frage(wer, s, null, null, true));
  for (const wer of ['cedrik', 'laura']) { await ja(`${wer} findet eure Briefkästen`, frage(wer, 'briefkasten', 'haushalt', 'erster')); await nein(`${wer} listet alle auf`, lies(wer, 'briefkasten')); await nein(`${wer} sucht andere Haushalte`, frage(wer, 'briefkasten', 'haushalt', 'h2')); for (const k of ['a', 'b']) await ja(`${wer} liest die Post`, lies(wer, `briefkasten/${z(k)}/post`)); }
  await ja('Laura holt Cedriks Brief auf eure Liste, in einem Zug', tue('laura', weg(`briefkasten/${z('a')}/post/x`), lege('liste/y', { artikel: 'milch' })));
  await nein('Briefe ändern', tue('cedrik', lege(`briefkasten/${z('b')}/post/x`, { text: 'Bier' }, ['text'])));
  // Läge dort je der Briefkasten eines anderen Haushalts, bliebe er auch für euch zu.
  await ruf(`${DB}:commit`, { writes: [lege(`briefkasten/${z('h')}`, kasten('fremd', { haushalt: 'h2' })), brief(z('h'), 'x')] }, { authorization: 'Bearer owner' });
  for (const wer of ['cedrik', 'laura']) { await nein(`${wer} liest den Briefkasten eines anderen Haushalts`, lies(wer, `briefkasten/${z('h')}`)); await nein(`${wer} liest dessen Post`, lies(wer, `briefkasten/${z('h')}/post`)); await nein(`${wer} nimmt sie heraus`, tue(wer, weg(`briefkasten/${z('h')}/post/x`))); await nein(`${wer} räumt ihn weg`, tue(wer, weg(`briefkasten/${z('h')}`))); }
  await nein('Dort einwerfen geht vorerst auch nicht', tue('niemand', brief(z('h'), 'y')));
  await ja('Cedrik räumt seinen weg', tue('cedrik', weg(`briefkasten/${z('a')}`))); await nein('Der alte Zugang gilt nicht mehr', tue('niemand', brief(z('a'), 'z'))); await ja('Lauras gilt weiter', tue('niemand', brief(z('b'), 'z')));
  console.log(`${gut} Zugriffe insgesamt wie gewünscht`);

  console.log(fehler ? `${fehler} Fehler` : 'Regeln in Ordnung');
  process.exitCode = fehler ? 1 : 0;
}

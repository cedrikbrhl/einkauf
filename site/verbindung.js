// Einkauf: die Verbindung zu Firebase. Nur hier kommt die Bibliothek vor. Anmeldung plus das „Tor“ für abgleich.js.
import { initializeApp } from './firebase/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut, connectAuthEmulator } from './firebase/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator, collection, doc, query, where, onSnapshot, writeBatch, setDoc, updateDoc,
  getDocFromCache, enableNetwork, disableNetwork, waitForPendingWrites, terminate, clearIndexedDbPersistence,
} from './firebase/firebase-firestore.js';
import { verschachtelt } from './logic.js';

/** Käufe der letzten sechs Monate reichen für Vorschläge und „Zuletzt verwendet“ und halten den Verbrauch klein. */
const KAEUFE_DAUER = 180 * 864e5;
const STAPEL = 450; // Firestore erlaubt 500 Änderungen je Schreibvorgang

export function starteFirebase(config, emulator) {
  const app = initializeApp(config);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (emulator) {
    connectAuthEmulator(auth, `http://${emulator}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulator, 8080);
  }
  const ref = (o) => doc(db, o.sammlung, o.id);

  const tor = {
    lausche(sammlung, melde, fehler) {
      const quelle = collection(db, sammlung);
      let daten = null;
      return onSnapshot(sammlung === 'kaeufe' ? query(quelle, where('am', '>', Date.now() - KAEUFE_DAUER)) : quelle, { includeMetadataChanges: true }, (snap) => {
        if (!daten || snap.docChanges().length) daten = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
        melde({ daten, vomServer: !snap.metadata.fromCache, offen: snap.metadata.hasPendingWrites });
      }, (e) => fehler(e.code));
    },
    async schreibe(ops) {
      if (!ops.length) return;
      const server = [], ganze = ops.filter((o) => o.typ === 'set' || o.typ === 'delete');
      for (let i = 0; i < ganze.length; i += STAPEL) {
        const stapel = writeBatch(db);
        for (const o of ganze.slice(i, i + STAPEL)) if (o.typ === 'set') stapel.set(ref(o), o.daten); else stapel.delete(ref(o));
        server.push(stapel.commit());
      }
      for (const o of ops) {
        if (o.typ === 'merge') server.push(setDoc(ref(o), verschachtelt(o.daten), { merge: true }));
        if (o.typ === 'update') server.push(updateDoc(ref(o), o.daten));
      }
      // Auf den Server wird nicht gewartet: Ohne Netz käme die Antwort nie. „not-found“ heißt, der andere hat schon abgehakt.
      for (const p of server) p.catch((e) => { if (e.code !== 'not-found') console.warn('Nicht gespeichert:', e.code); });
      // Die Warteschlange auf dem Gerät arbeitet der Reihe nach: Antwortet diese Frage, ist die Änderung dort angekommen.
      await getDocFromCache(ref(ops[0])).catch(() => {});
      await new Promise((r) => setTimeout(r, 0)); // die Meldung an lausche() kommt einen Takt später
    },
  };

  return {
    tor,
    beiAnmeldung: (fn) => onAuthStateChanged(auth, (nutzer) => fn(!!nutzer)),
    anmelden: (mail, passwort) => signInWithEmailAndPassword(auth, mail, passwort),
    /** Nach langer Pause hält das iPhone tote Leitungen für offen. Einmal trennen und neu verbinden. */
    aufwecken: () => disableNetwork(db).then(() => enableNetwork(db)).catch(() => {}),
    allesGesendet: (ms) => Promise.race([waitForPendingWrites(db).then(() => true, () => false), new Promise((r) => setTimeout(r, ms, false))]),
    async abmelden() {
      await signOut(auth);
      await terminate(db);
      await clearIndexedDbPersistence(db).catch(() => {}); // zweites Fenster offen: bleibt gesperrt liegen
    },
  };
}

// Einkauf: die Verbindung zu Firebase. Nur hier kommt die Bibliothek vor. Anmeldung plus das „Tor“ für abgleich.js.
import { initializeApp } from './firebase/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut, connectAuthEmulator } from './firebase/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, persistentSingleTabManager, connectFirestoreEmulator, collection, doc, query, where, onSnapshot, writeBatch, setDoc, updateDoc,
  getDocFromCache, getDocFromServer, getDocs, deleteDoc, enableNetwork, disableNetwork, waitForPendingWrites, terminate, clearIndexedDbPersistence,
} from './firebase/firebase-firestore.js';
import { verschachtelt } from './logic.js';

/** Käufe der letzten sechs Monate reichen für Vorschläge und „Zuletzt verwendet“ und halten den Verbrauch klein. */
const KAEUFE_DAUER = 180 * 864e5;
/** Fester Monatsanfang statt „jetzt“: Bleibt die Frage gleich, schickt der Server beim Öffnen nur, was sich geändert hat. */
const kaeufeAb = () => { const d = new Date(Date.now() - KAEUFE_DAUER); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };
/** Antworten des Servers. Alles andere vor der Rückfrage heißt: Das Gerät konnte nicht speichern. */
const VOM_SERVER = ['not-found', 'permission-denied', 'unauthenticated', 'already-exists', 'invalid-argument', 'failed-precondition', 'resource-exhausted', 'out-of-range'];
const STAPEL = 450; // Firestore erlaubt 500 Änderungen je Schreibvorgang

export function starteFirebase(config, emulator) {
  const app = initializeApp(config);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  // Als App vom Home-Bildschirm gibt es nur ein Fenster. Es darf den Gerätespeicher sofort übernehmen, auch wenn das iPhone die App
  // vorher hart beendet hat. Mit mehreren Fenstern müsste es erst mehrere Sekunden warten, ob das alte noch lebt.
  const alsApp = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: persistentLocalCache({ tabManager: alsApp ? persistentSingleTabManager({ forceOwnership: true }) : persistentMultipleTabManager() }) });
  if (emulator) {
    connectAuthEmulator(auth, `http://${emulator}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulator, 8080);
  }
  const ref = (o) => doc(db, o.sammlung, o.id);

  const tor = {
    lausche(sammlung, melde, fehler) {
      const quelle = collection(db, sammlung);
      let daten = null;
      return onSnapshot(sammlung === 'kaeufe' ? query(quelle, where('am', '>=', kaeufeAb())) : quelle, { includeMetadataChanges: true }, (snap) => {
        if (!daten || snap.docChanges().length) daten = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
        melde({ daten, vomServer: !snap.metadata.fromCache, offen: snap.metadata.hasPendingWrites });
      }, (e) => fehler(e.code));
    },
    async schreibe(ops) {
      if (!ops.length) return;
      const server = [], ganze = ops.filter((o) => o.typ === 'set' || o.typ === 'delete'), nichtGelegt = [];
      try {
        for (let i = 0; i < ganze.length; i += STAPEL) {
          const stapel = writeBatch(db);
          for (const o of ganze.slice(i, i + STAPEL)) if (o.typ === 'set') stapel.set(ref(o), o.daten); else stapel.delete(ref(o));
          server.push(stapel.commit());
        }
        for (const o of ops) {
          if (o.typ === 'merge') server.push(setDoc(ref(o), verschachtelt(o.daten), { merge: true }));
          if (o.typ === 'update') server.push(updateDoc(ref(o), o.daten));
        }
      } catch (e) { nichtGelegt.push(e); }
      // Auf den Server wird nicht gewartet: Ohne Netz käme die Antwort nie. „not-found“ heißt, der andere hat schon abgehakt.
      for (const p of server) p.catch((e) => { nichtGelegt.push(e); if (e.code !== 'not-found') console.warn('Nicht gespeichert:', e.code); });
      // Die Warteschlange auf dem Gerät arbeitet der Reihe nach: Antwortet diese Frage, ist die Änderung dort angekommen. „unavailable“ heißt hier nur: Das Dokument gibt es nicht.
      await getDocFromCache(ref(ops[0])).catch((e) => { if (e.code !== 'unavailable') nichtGelegt.push(e); });
      await new Promise((r) => setTimeout(r, 0)); // die Meldung an lausche() kommt einen Takt später
      const schuld = nichtGelegt.find((e) => !VOM_SERVER.includes(e.code));
      if (schuld) throw Object.assign(new Error('Gerätespeicher', { cause: schuld }), { geraet: true });
    },
  };

  return {
    tor,
    /** Das Nutzungsprotokoll läuft neben dem Abgleich her: Scheitert es, merkt die Liste nichts davon. */
    protokoll: {
      schreibe: (id, daten) => setDoc(doc(db, 'protokoll', id), daten),
      raeume: async (ab) => { for (const d of (await getDocs(query(collection(db, 'protokoll'), where('tag', '<', ab)))).docs) await deleteDoc(d.ref); },
    },
    beiAnmeldung: (fn) => onAuthStateChanged(auth, (nutzer) => fn(!!nutzer)),
    anmelden: (mail, passwort) => signInWithEmailAndPassword(auth, mail, passwort),
    /** Nach langer Pause hält das iPhone tote Leitungen für offen. Einmal trennen und neu verbinden. */
    /** Kommt über dieselbe Leitung wie die Änderungen vom anderen. Eine Lesung. */
    probe: () => getDocFromServer(doc(db, 'listen', 'zuhause')),
    aufwecken: () => disableNetwork(db).then(() => enableNetwork(db)).catch(() => {}),
    allesGesendet: (ms) => Promise.race([waitForPendingWrites(db).then(() => true, () => false), new Promise((r) => setTimeout(r, ms, false))]),
    async abmelden() {
      await signOut(auth);
      await terminate(db);
      await clearIndexedDbPersistence(db).catch(() => {}); // zweites Fenster offen: bleibt gesperrt liegen
    },
  };
}

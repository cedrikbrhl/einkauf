// Kauyo: die Verbindung zu Firebase. Nur hier kommt die Bibliothek vor. Anmeldung plus das „Tor“ für abgleich.js.
import { initializeApp } from './firebase/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut, connectAuthEmulator,
  createUserWithEmailAndPassword, updateProfile, sendPasswordResetEmail, reauthenticateWithCredential, EmailAuthProvider, deleteUser,
} from './firebase/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, persistentSingleTabManager, connectFirestoreEmulator, collection, doc, query, where, orderBy, increment, onSnapshot, writeBatch, setDoc, updateDoc,
  getDocFromCache, getDocFromServer, getDocs, getDocsFromServer, deleteDoc, deleteField, serverTimestamp, runTransaction, limit, enableNetwork, disableNetwork, waitForPendingWrites, terminate, clearIndexedDbPersistence,
} from './firebase/firebase-firestore.js';
import { verschachtelt } from './logic.js';
import { ERSTER, wurzel, neuerCode, nachfolge, EINLADUNG_TAGE, WEITERGEBEN_TAGE, WEITERGEBEN_HOECHSTENS } from './haushalt.js';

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
  auth.languageCode = 'de'; // für die E-Mail „Passwort vergessen“
  /** Wo die Daten dieses Haushalts liegen. Leer: ganz oben, der erste Haushalt. */
  let ort = '';
  /** Wo die privaten Listen dieses Kontos liegen. Die Kennung kommt immer frisch von der Anmeldung, nie aus einem Merker. */
  const eigenerOrt = () => `privat/${auth.currentUser.uid}/`;
  const ref = (o) => doc(db, (o.eigen ? eigenerOrt() : ort) + o.sammlung, o.id);

  const tor = {
    lausche(sammlung, melde, fehler) {
      const eigen = sammlung.startsWith('eigen/'), name = eigen ? sammlung.slice(6) : sammlung, quelle = collection(db, (eigen ? eigenerOrt() : ort) + name);
      let daten = null;
      return onSnapshot(name === 'kaeufe' ? query(quelle, where('am', '>=', kaeufeAb())) : quelle, { includeMetadataChanges: true }, (snap) => {
        if (!daten || snap.docChanges().length) daten = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
        melde({ daten, vomServer: !snap.metadata.fromCache, offen: snap.metadata.hasPendingWrites });
      }, (e) => fehler(e.code));
    },
    async schreibe(ops) {
      if (!ops.length) return;
      const server = [], ganze = ops.filter((o) => o.typ === 'set' || o.typ === 'delete'), nichtGelegt = [];
      try {
        const schicke = (teil) => { const alle = []; for (let i = 0; i < teil.length; i += STAPEL) { const stapel = writeBatch(db); for (const o of teil.slice(i, i + STAPEL)) if (o.typ === 'set') stapel.set(ref(o), o.daten); else stapel.delete(ref(o)); alle.push(stapel.commit()); } return alle; };
        if (ganze.length > STAPEL && ganze.some((o) => o.eigen) && ganze.some((o) => !o.eigen)) {
          // Eine sehr große Liste zieht um und passt nicht in einen Schreibvorgang: erst löschen, wenn der Server alles am neuen Ort hat. Bis dahin bleibt die Änderung in der Warteschlange.
          const lege = schicke(ganze.filter((o) => o.typ === 'set')); server.push(...lege);
          if (await Promise.all(lege).then(() => true, () => false)) server.push(...schicke(ganze.filter((o) => o.typ === 'delete')));
        } else server.push(...schicke(ganze));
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

  /* ---------- Konto und Haushalt ---------- */
  // Alles hier braucht den Server und geht darum durch runTransaction: Ohne Netz scheitert es gleich, statt später heimlich nachzukommen.
  const FRIST = 15e3, PRIVATE = ['artikel', 'liste', 'kaeufe', 'listen'], SAMMLUNGEN = [...PRIVATE, 'protokoll'];
  const mitFrist = (p) => Promise.race([p, new Promise((_, nein) => setTimeout(nein, FRIST, { code: 'unavailable' }))]);
  const tue = (fn) => mitFrist(runTransaction(db, async (t) => fn(t)));
  const lies = async (...pfad) => { const d = await mitFrist(getDocFromServer(doc(db, ...pfad))); return d.exists() ? d.data() : null; };
  const abgelehnt = (e) => { if (e.code === 'permission-denied') return null; throw e; };
  const uid = () => auth.currentUser.uid, eintrag = (name) => ({ name: name.trim().slice(0, 30), seit: Date.now() });

  /** Der Briefkasten für den Kurzbefehl (briefkasten.js). Die Regeln lassen nur den ersten Haushalt heran, darum steht er auch in jeder Frage. */
  function fach() {
    const kaesten = collection(db, 'briefkasten'), ich = uid(), nurServer = { includeMetadataChanges: true };
    return {
      lausche(melde, fehler) {
        const innen = new Map(), aus = (z) => { innen.get(z)?.(); innen.delete(z); };
        const aussen = onSnapshot(query(kaesten, where('haushalt', '==', ERSTER)), nurServer, (s) => {
          if (s.metadata.fromCache) return;
          const da = s.docs.filter((d) => !d.metadata.hasPendingWrites).map((d) => ({ zugang: d.id, uid: d.data().uid, von: d.data().von }));
          for (const z of [...innen.keys()]) if (!da.some((k) => k.zugang === z)) aus(z);
          melde({ kaesten: da });
          for (const { zugang: z } of da) if (!innen.has(z)) innen.set(z, onSnapshot(collection(kaesten, z, 'post'), (p) => melde({ briefe: p.docChanges().filter((c) => c.type === 'added').map((c) => ({ zugang: z, id: c.doc.id, zeit: c.doc.data().zeit })) }), () => { if (innen.has(z)) fehler(); }));
        }, fehler);
        return () => { aussen(); for (const z of [...innen.keys()]) aus(z); };
      },
      nimm: (zugang, id, mache) => tue(async (t) => {
        const brief = doc(kaesten, zugang, 'post', id), b = await t.get(brief); if (!b.exists()) return []; // das andere Gerät war schneller
        const ops = mache(b.data()); t.delete(brief);
        for (const o of ops) { const ziel = doc(db, wurzel(ERSTER) + o.sammlung, o.id); if (o.typ === 'delete') t.delete(ziel); else if (o.typ === 'update') t.update(ziel, o.daten); else if (o.typ === 'merge') t.set(ziel, verschachtelt(o.daten), { merge: true }); else t.set(ziel, o.daten); }
        return ops;
      }),
      richteEin: (zugang, von) => tue((t) => { t.set(doc(kaesten, zugang), { uid: ich, von, haushalt: ERSTER }); }),
      /** Mit dem Kasten geht auch, was noch darin liegt. */
      async schliesse(zugaenge) {
        for (const z of zugaenge) { const { docs } = await mitFrist(getDocsFromServer(collection(kaesten, z, 'post'))); await tue((t) => { for (const d of docs.slice(0, STAPEL)) t.delete(d.ref); t.delete(doc(kaesten, z)); }); }
      },
    };
  }

  const konten = {
    mail: () => auth.currentUser?.email || '',
    name: () => auth.currentUser?.displayName || '',
    async registriere(mail, passwort, name) { const { user } = await createUserWithEmailAndPassword(auth, mail, passwort); await updateProfile(user, { displayName: name }); },
    setzeName: (name) => updateProfile(auth.currentUser, { displayName: name }),
    passwortVergessen: (mail) => sendPasswordResetEmail(auth, mail).catch((e) => { if (e.code !== 'auth/user-not-found') throw e; }),

    /** Zu welchem Haushalt gehört dieses Konto? null: noch zu keinem. Wirft, wenn der Server nicht antwortet. */
    async findeHaushalt() {
      const h = (await lies('nutzer', uid()).catch(abgelehnt))?.haushalt;
      if (h && await lies('haushalte', h).catch(abgelehnt)) return h;
      return lies('listen', 'zuhause').then(() => ERSTER, abgelehnt); // wen die Regeln ganz oben hineinlassen, der gehört zum ersten
    },
    /** Sicher nicht mehr dabei? Nur wenn die Regeln sonst antworten, sonst liegt es womöglich an ihnen. */
    async binDraussen(h) { await lies('nutzer', uid()); return !await lies('haushalte', h).catch(abgelehnt); },
    lauscheHaushalt: (h, melde, weg) => onSnapshot(doc(db, 'haushalte', h), (d) => { if (d.exists()) melde(d.data()); else if (!d.metadata.fromCache) weg(); }, (e) => { if (e.code === 'permission-denied') weg(); }),

    /** Ein Code, zwei Bedeutungen: Einladung in einen Haushalt oder Erlaubnis für einen neuen. Ergebnis: der Haushalt. */
    async loeseEin(code, name) {
      const einladung = await lies('einladungen', code), ich = uid();
      if (einladung) {
        if (einladung.bis.toMillis() < Date.now()) throw { code: 'code-abgelaufen' };
        const h = einladung.haushalt;
        await tue((t) => { t.update(doc(db, 'haushalte', h), { [`mitglieder.${ich}`]: eintrag(name), code }); t.delete(doc(db, 'einladungen', code)); t.set(doc(db, 'nutzer', ich), { haushalt: h }); });
        return h;
      }
      const gruendung = await lies('gruendung', code);
      if (!gruendung) throw { code: 'code-unbekannt' };
      if (gruendung.haushalt) throw { code: 'code-verbraucht' };
      if (gruendung.bis?.toMillis() < Date.now()) throw { code: 'code-abgelaufen' };
      const h = doc(collection(db, 'haushalte')).id;
      await tue((t) => { t.set(doc(db, 'haushalte', h), { gruender: ich, mitglieder: { [ich]: eintrag(name) }, seit: Date.now(), code }); t.update(doc(db, 'gruendung', code), { haushalt: h }); t.set(doc(db, 'nutzer', ich), { haushalt: h }); });
      return h;
    },
    async ladeEin(h) {
      // Ein abgebrochenes „Haushalt löschen“ kann ihn zugesperrt zurücklassen: Dann nähme er niemanden mehr auf.
      if ((await lies('haushalte', h))?.zu) await tue((t) => { t.update(doc(db, 'haushalte', h), { zu: false }); });
      const code = neuerCode(), bis = Date.now() + EINLADUNG_TAGE * 864e5;
      await tue((t) => { t.set(doc(db, 'einladungen', code), { haushalt: h, von: uid(), bis: new Date(bis) }); });
      return { code, bis };
    },
    benenne: (h, name) => tue((t) => { t.update(doc(db, 'haushalte', h), { [`mitglieder.${uid()}.name`]: name }); }).then(() => updateProfile(auth.currentUser, { displayName: name })),
    entferne: (h, wen) => tue((t) => { t.update(doc(db, 'haushalte', h), { [`mitglieder.${wen}`]: deleteField() }); }),
    giltEinladung: async (code) => !!await lies('einladungen', code),
    ziehZurueck: (code) => tue((t) => { t.delete(doc(db, 'einladungen', code)); }),
    /** Gehen. Wer als Letztes geht, nimmt alle Daten mit. `allein`: So stand es in der Nachfrage. Sieht es der Server anders, wird neu gefragt (`daten`). */
    async verlasse(h, allein) {
      const da = await lies('haushalte', h), ich = uid(), erbe = nachfolge(da, ich), hier = doc(db, 'haushalte', h);
      if (allein !== !erbe) throw { code: erbe ? 'inzwischen-zusammen' : 'inzwischen-allein', daten: da };
      if (erbe) return tue((t) => { t.update(hier, { [`mitglieder.${ich}`]: deleteField(), ...(da.gruender === ich && { gruender: erbe }) }); t.delete(doc(db, 'nutzer', ich)); });
      try {
        await tue((t) => { t.update(hier, { zu: true }); });
        for (const s of SAMMLUNGEN) {
          const { docs } = await mitFrist(getDocsFromServer(collection(db, wurzel(h) + s)));
          for (let i = 0; i < docs.length; i += STAPEL) await tue((t) => { for (const d of docs.slice(i, i + STAPEL)) t.delete(d.ref); });
        }
        await tue((t) => { t.set(hier, { ende: Date.now() }); t.delete(doc(db, 'nutzer', ich)); });
      } catch (e) { tue((t) => { t.update(hier, { zu: false }); }).catch(() => {}); throw e; }
    },
    pruefePasswort: (passwort) => reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, passwort)),
    async loescheKonto() {
      for (const s of PRIVATE) {
        const docs = (await mitFrist(getDocsFromServer(collection(db, eigenerOrt() + s))).catch(abgelehnt))?.docs || []; // abgelehnt: Die Regel gibt es noch nicht, dann ist dort auch nichts
        for (let i = 0; i < docs.length; i += STAPEL) await tue((t) => { for (const d of docs.slice(i, i + STAPEL)) t.delete(d.ref); });
      }
      const geschrieben = (await mitFrist(getDocsFromServer(query(collection(db, 'rueckmeldungen'), where('uid', '==', uid())))).catch(abgelehnt))?.docs || [];
      for (let i = 0; i < geschrieben.length; i += STAPEL) await tue((t) => { for (const d of geschrieben.slice(i, i + STAPEL)) t.delete(d.ref); });
      const verschickt = (await mitFrist(getDocsFromServer(query(collection(db, 'gruendung'), where('von', '==', uid())))).catch(abgelehnt))?.docs || [];
      if (verschickt.length) await tue((t) => { for (const d of verschickt) t.delete(d.ref); });
      await tue((t) => { t.delete(doc(db, 'nutzer', uid())); t.delete(doc(db, 'weitergegeben', uid())); }); await deleteUser(auth.currentUser);
    },

    /** Nur der Betreiber darf Codes für neue Haushalte sehen und ausgeben. */
    istBetreiber: () => getDocsFromServer(query(collection(db, 'gruendung'), limit(1))).then(() => true, (e) => { abgelehnt(e); return false; }),
    /** Links für neue Haushalte: der Betreiber sieht alle, alle anderen nur ihre eigenen. `eigen`: selbst verschickt. */
    gruendungen: async (alle) => (await mitFrist(getDocsFromServer(alle ? collection(db, 'gruendung') : query(collection(db, 'gruendung'), where('von', '==', uid()))))).docs.map((d) => ({ code: d.id, ...d.data(), bis: d.data().bis?.toMillis() || null, eigen: (d.data().von || uid()) === uid() })).sort((a, b) => b.seit - a.seit),
    /** Der Betreiber unbegrenzt, alle anderen zählen in `weitergegeben` mit: Die Regeln lassen einen Code nur zu, wenn er im selben Zug dort dazukommt. */
    async neueGruendung(betreiber) {
      const code = neuerCode(), ich = uid(), seit = Date.now();
      if (betreiber) { await tue((t) => { t.set(doc(db, 'gruendung', code), { seit, von: ich }); }); return code; }
      const codes = (await lies('weitergegeben', ich))?.codes || []; if (codes.length >= WEITERGEBEN_HOECHSTENS) throw { code: 'weitergeben-voll' };
      await tue((t) => { t.set(doc(db, 'gruendung', code), { seit, von: ich, bis: new Date(seit + WEITERGEBEN_TAGE * 864e5) }); t.set(doc(db, 'weitergegeben', ich), { codes: [...codes, code] }); }).catch((e) => { throw e.code === 'permission-denied' ? { code: 'weitergeben-pause' } : e; });
      return code;
    },
    weitergegeben: async () => ((await lies('weitergegeben', uid()))?.codes || []).length,
    /** Der Schalter des Betreibers. Ohne Eintrag ist er an. */
    darfWeitergeben: async () => (await lies('schalter', 'weitergeben'))?.an !== false,
    setzeWeitergeben: (an) => tue((t) => { t.set(doc(db, 'schalter', 'weitergeben'), { an }); }),
    /** Ein Wort ohne Bild: Der Zähler steigt um eins. Mehr steht dort nicht. */
    meldeWort: (wort, tag) => tue((t) => { t.set(doc(db, 'fehlende', wort), { zahl: increment(1), zuletzt: tag }, { merge: true }); }),
    /** Nur für den Betreiber: die häufigsten zuerst. */
    fehlendeWoerter: async () => (await mitFrist(getDocsFromServer(query(collection(db, 'fehlende'), orderBy('zahl', 'desc'), limit(300))))).docs.map((d) => ({ wort: d.id, ...d.data() })),
    loescheWort: (wort) => tue((t) => { t.delete(doc(db, 'fehlende', wort)); }),
    /** Eine Kennung je Text: Kam die Antwort des Servers nicht an und wird noch einmal geschickt, liegt trotzdem nur eine Rückmeldung da. */
    neueKennung: () => doc(collection(db, 'rueckmeldungen')).id,
    gibRueckmeldung: (id, was) => tue((t) => { t.set(doc(db, 'rueckmeldungen', id), { ...was, uid: uid(), am: serverTimestamp() }); })
      .catch(async (e) => { if (e.code !== 'permission-denied' || !await lies('rueckmeldungen', id).catch(() => null)) throw e; }),
    /** Nur für den Betreiber. */
    neueRueckmeldungen: async (seit) => (await mitFrist(getDocsFromServer(query(collection(db, 'rueckmeldungen'), where('am', '>', new Date(seit)), limit(50))))).size,
    rueckmeldungen: async () => (await mitFrist(getDocsFromServer(query(collection(db, 'rueckmeldungen'), orderBy('am', 'desc'), limit(200))))).docs.map((d) => ({ ...d.data(), id: d.id, am: Math.ceil(d.data().am.seconds * 1e3 + d.data().am.nanoseconds / 1e6) })), // aufgerundet: sonst zählte die letzte gelesene wieder als neu
    loescheRueckmeldung: (id) => tue((t) => { t.delete(doc(db, 'rueckmeldungen', id)); }),
    /** Zählt auf die Tagessumme aller drauf. Mehr als Zahlen steht dort nicht. */
    zaehleNutzung: (tag, zahlen) => tue((t) => { t.set(doc(db, 'nutzung', tag), { z: Object.fromEntries(Object.entries(zahlen).map(([was, n]) => [was, increment(n)])) }, { merge: true }); }),
    /** Nur für den Betreiber: {tag: {was: zahl}} */
    nutzung: async () => Object.fromEntries((await mitFrist(getDocsFromServer(collection(db, 'nutzung')))).docs.map((d) => [d.id, d.data().z || {}])),
    loescheGruendung: (code) => tue((t) => { t.delete(doc(db, 'gruendung', code)); }),
  };

  return {
    tor,
    /** Das Nutzungsprotokoll läuft neben dem Abgleich her: Scheitert es, merkt die Liste nichts davon. */
    protokoll: {
      schreibe: (id, daten) => setDoc(doc(db, `${ort}protokoll`, id), daten),
      raeume: async (ab) => { for (const d of (await getDocs(query(collection(db, `${ort}protokoll`), where('tag', '<', ab)))).docs) await deleteDoc(d.ref); },
    },
    beiAnmeldung: (fn) => onAuthStateChanged(auth, (nutzer) => fn(nutzer && { uid: nutzer.uid, name: nutzer.displayName || '' })),
    anmelden: (mail, passwort) => signInWithEmailAndPassword(auth, mail, passwort),
    ...konten,
    fach,
    waehle: (haushalt) => { ort = wurzel(haushalt); },
    /** Kommt über dieselbe Leitung wie die Änderungen vom anderen. Eine Lesung. */
    probe: () => getDocFromServer(doc(db, `${ort}listen`, 'zuhause')),
    /** Nach langer Pause hält das iPhone tote Leitungen für offen. Einmal trennen und neu verbinden. */
    aufwecken: () => disableNetwork(db).then(() => enableNetwork(db)).catch(() => {}),
    allesGesendet: (ms) => Promise.race([waitForPendingWrites(db).then(() => true, () => false), new Promise((r) => setTimeout(r, ms, false))]),
    async abmelden() { await signOut(auth); await this.raeumeGeraet(); },
    async raeumeGeraet() {
      await terminate(db);
      await clearIndexedDbPersistence(db).catch(() => {}); // zweites Fenster offen: bleibt gesperrt liegen
    },
  };
}

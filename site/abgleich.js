// Kauyo: Stand für den Abgleich zwischen den Handys. Kennt Firebase nicht, nur ein „Tor“ zur Datenbank:
//   lausche(sammlung, melde({daten, vomServer, offen}), fehler(code)) → beenden()   „eigen/liste“ ist die Sammlung im privaten Bereich des Kontos
//   schreibe(ops) → Promise, erfüllt, sobald die Datenbank auf diesem Gerät die Änderung kennt (nicht erst der Server).
//     Lehnt mit {geraet: true} ab, wenn das Gerät sie nicht speichern konnte. Dann bleibt sie in der Warteschlange.
// Gezeigt wird immer: zuletzt gemeldeter Stand plus eigene Änderungen, die dort noch fehlen. So springt nichts zurück.
// Beides liegt auch in der Ablage. Darum ist die Liste beim Öffnen sofort da, und nichts geht verloren,
// wenn die App schließt, bevor die Anmeldung steht.
import { anwenden } from './logic.js';

const STAND = 'einkauf-abgleich', WARTEND = 'einkauf-wartend', SAMMLUNGEN = ['artikel', 'liste', 'kaeufe', 'listen'];
/** Die privaten Listen dieses Kontos. Sie laufen in derselben Warteschlange, damit der Wechsel zwischen geteilt und privat ein einziger Schreibvorgang bleibt.
 *  Antwortet dort niemand, etwa weil die Regel noch fehlt, stört das den Haushalt nicht: Dann bleibt nur `status.privat` aus. */
const EIGENE = SAMMLUNGEN.map((s) => `eigen/${s}`);
const halte = (uhr) => { uhr.unref?.(); return uhr; }; // hält in Node den Prozess nicht offen
const bereich = () => ({ artikel: {}, liste: {}, kaeufe: {}, listen: {} }), leer = () => ({ ...bereich(), eigen: bereich() });
const istObjekt = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export function abgleichSpeicher({ ablage, pause = 1500 }) {
  const lies = (k) => { try { return JSON.parse(ablage.getItem(k)); } catch { return null; } };
  const lege = (k, v) => { try { ablage.setItem(k, JSON.stringify(v)); return true; } catch { return false; /* voll oder gesperrt: nur im Arbeitsspeicher */ } };
  const alt = lies(STAND), gueltig = istObjekt(alt) && SAMMLUNGEN.every((s) => istObjekt(alt[s]));
  let basis = gueltig ? { ...alt, eigen: SAMMLUNGEN.every((s) => istObjekt(alt.eigen?.[s])) ? alt.eigen : bereich() } : leer();
  let wartend = lies(WARTEND);
  if (!Array.isArray(wartend)) wartend = [];
  wartend = wartend.filter(Array.isArray).map((ops) => ({ ops }));
  let stand = null, tor = null, enden = [], uhr = 0, nochmal = 0, gescheitert = 0, gesichert = true;
  let status = { geladen: gueltig, verbunden: false, offen: false, fehler: null, gestoert: false, privat: null };
  const vomServer = new Set(), beiStand = new Set(), beiStatus = new Set(), quelle = {};

  const rechne = () => { stand = wartend.reduce((s, w) => anwenden(s, w.ops), basis); };
  const melde = () => { rechne(); for (const fn of beiStand) fn(stand); };
  const setzeStatus = (neu) => {
    const naechster = { ...status, ...neu };
    if (Object.keys(naechster).every((k) => naechster[k] === status[k])) return;
    status = naechster;
    for (const fn of beiStatus) fn(status);
  };
  const legeWartend = () => { gesichert = lege(WARTEND, wartend.map((w) => w.ops)); };
  const sichere = () => { clearTimeout(uhr); uhr = 0; if (status.geladen) lege(STAND, basis); };
  const sichereBald = () => { if (!uhr) { uhr = setTimeout(sichere, 400); uhr.unref?.(); } };

  function sende(w) {
    const hier = tor, gilt = () => tor === hier && wartend.includes(w);
    w.unterwegs = true;
    // Antwortet der Gerätespeicher gar nicht, hängt er. In kurzen Schritten gezählt, damit eine Pause im Hintergrund nicht als Wartezeit gilt.
    let schritte = 0;
    const zaehle = () => { if (!gilt()) return; if (++schritte > 4) setzeStatus({ gestoert: true }); else w.uhr = halte(setTimeout(zaehle, pause)); };
    w.uhr = halte(setTimeout(zaehle, pause));
    const fertig = () => {
      clearTimeout(w.uhr);
      if (!gilt()) return;
      gescheitert = 0; wartend = wartend.filter((x) => x !== w); legeWartend(); melde();
      if (status.gestoert) { setzeStatus({ gestoert: false }); sendeRest(); }
    };
    hier.schreibe(w.ops).then(fertig, (e) => { if (!e?.geraet) return fertig(); clearTimeout(w.uhr); w.unterwegs = false; if (gilt()) stocke(); });
  }
  const sendeRest = () => { for (const w of wartend) if (!w.unterwegs) sende(w); };
  /** Der Gerätespeicher der Datenbank streikt. Einmal noch versuchen, dann hilft nur neu laden. Bis dahin geht nichts mehr hinaus, sonst überholte Neues das Alte. */
  const stockt = () => !!nochmal || status.gestoert;
  function stocke() {
    if (stockt()) return;
    if (gescheitert++) return setzeStatus({ gestoert: true });
    nochmal = setTimeout(() => { nochmal = 0; sendeRest(); }, pause);
  }
  const istOffen = () => [...SAMMLUNGEN, ...EIGENE].some((x) => quelle[x]?.offen);
  function verbinde(neuesTor) {
    trenne();
    tor = neuesTor;
    setzeStatus({ fehler: null, gestoert: false });
    enden = SAMMLUNGEN.map((s) => neuesTor.lausche(s, (m) => {
      if (tor !== neuesTor) return;
      // Frisch angelegter Gerätespeicher der Datenbank ist leer: Das heißt noch nicht, dass die Liste leer ist.
      const nochNichts = !m.vomServer && !vomServer.has(s) && !Object.keys(m.daten).length;
      if (m.vomServer) vomServer.add(s);
      quelle[s] = m;
      const neu = !nochNichts && m.daten !== basis[s];
      if (neu) basis = { ...basis, [s]: m.daten };
      setzeStatus({ geladen: status.geladen || vomServer.size === SAMMLUNGEN.length, verbunden: SAMMLUNGEN.every((x) => quelle[x]?.vomServer), offen: istOffen() });
      if (neu) { sichereBald(); melde(); }
    }, (code) => { if (tor === neuesTor) setzeStatus({ fehler: code, verbunden: false }); }));
    enden.push(...lauscheEigen(neuesTor));
    for (const w of wartend) w.unterwegs = false;
    sendeRest();
  }
  function lauscheEigen(neuesTor) {
    return EIGENE.map((name) => neuesTor.lausche(name, (m) => {
      if (tor !== neuesTor) return;
      const s = name.slice(6), nochNichts = !m.vomServer && !vomServer.has(name) && !Object.keys(m.daten).length;
      if (m.vomServer) vomServer.add(name);
      quelle[name] = m;
      const neu = !nochNichts && m.daten !== basis.eigen[s];
      if (neu) basis = { ...basis, eigen: { ...basis.eigen, [s]: m.daten } };
      setzeStatus({ ...(EIGENE.every((x) => vomServer.has(x)) && { privat: true }), offen: istOffen() });
      if (neu) { sichereBald(); melde(); }
    }, () => { if (tor === neuesTor) setzeStatus({ privat: false }); }));
  }
  function trenne() {
    tor = null; clearTimeout(nochmal); nochmal = 0; gescheitert = 0;
    for (const ende of enden.splice(0)) ende();
    for (const s of [...SAMMLUNGEN, ...EIGENE]) delete quelle[s];
    vomServer.clear();
    setzeStatus({ verbunden: false });
  }

  rechne();
  return {
    stand: () => stand,
    status: () => status,
    /** Liegen alle wartenden Änderungen sicher auf dem Gerät? */
    gesichert: () => gesichert,
    schreibe(ops) {
      if (!ops.length) return;
      const w = { ops };
      wartend = [...wartend, w]; legeWartend();
      if (tor && !stockt()) sende(w);
      melde();
    },
    beiAenderung: (fn) => { beiStand.add(fn); return () => beiStand.delete(fn); },
    beiStatus: (fn) => { beiStatus.add(fn); return () => beiStatus.delete(fn); },
    verbinde, trenne, sichere,
    leeren() {
      trenne(); clearTimeout(uhr); uhr = 0; basis = leer(); wartend = [];
      for (const k of [STAND, WARTEND]) try { ablage.removeItem(k); } catch { /* gesperrt */ }
      setzeStatus({ geladen: false, offen: false, fehler: null, privat: null }); melde();
    },
  };
}

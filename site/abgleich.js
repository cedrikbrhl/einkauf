// Einkauf: Stand für den Abgleich zwischen den Handys. Kennt Firebase nicht, nur ein „Tor“ zur Datenbank:
//   lausche(sammlung, melde({daten, vomServer, offen}), fehler(code)) → beenden()
//   schreibe(ops) → Promise, erfüllt, sobald die Datenbank auf diesem Gerät die Änderung kennt (nicht erst der Server)
// Gezeigt wird immer: zuletzt gemeldeter Stand plus eigene Änderungen, die dort noch fehlen. So springt nichts zurück.
// Beides liegt auch in der Ablage. Darum ist die Liste beim Öffnen sofort da, und nichts geht verloren,
// wenn die App schließt, bevor die Anmeldung steht.
import { anwenden } from './logic.js';

const STAND = 'einkauf-abgleich', WARTEND = 'einkauf-wartend', SAMMLUNGEN = ['artikel', 'liste', 'kaeufe', 'listen'];
const leer = () => ({ artikel: {}, liste: {}, kaeufe: {}, listen: {} });
const istObjekt = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

export function abgleichSpeicher({ ablage }) {
  const lies = (k) => { try { return JSON.parse(ablage.getItem(k)); } catch { return null; } };
  const lege = (k, v) => { try { ablage.setItem(k, JSON.stringify(v)); } catch { /* voll oder gesperrt: nur im Arbeitsspeicher */ } };
  const alt = lies(STAND), gueltig = istObjekt(alt) && SAMMLUNGEN.every((s) => istObjekt(alt[s]));
  let basis = gueltig ? alt : leer();
  let wartend = lies(WARTEND);
  if (!Array.isArray(wartend)) wartend = [];
  wartend = wartend.filter(Array.isArray).map((ops) => ({ ops }));
  let stand = null, tor = null, enden = [], uhr = 0;
  let status = { geladen: gueltig, verbunden: false, offen: false, fehler: null };
  const vomServer = new Set(), beiStand = new Set(), beiStatus = new Set(), quelle = {};

  const rechne = () => { stand = wartend.reduce((s, w) => anwenden(s, w.ops), basis); };
  const melde = () => { rechne(); for (const fn of beiStand) fn(stand); };
  const setzeStatus = (neu) => {
    const naechster = { ...status, ...neu };
    if (Object.keys(naechster).every((k) => naechster[k] === status[k])) return;
    status = naechster;
    for (const fn of beiStatus) fn(status);
  };
  const legeWartend = () => lege(WARTEND, wartend.map((w) => w.ops));
  const sichere = () => { clearTimeout(uhr); uhr = 0; if (status.geladen) lege(STAND, basis); };
  const sichereBald = () => { if (!uhr) { uhr = setTimeout(sichere, 400); uhr.unref?.(); } };

  function sende(w) {
    const hier = tor;
    const fertig = () => { if (tor !== hier || !wartend.includes(w)) return; wartend = wartend.filter((x) => x !== w); legeWartend(); melde(); };
    hier.schreibe(w.ops).then(fertig, fertig);
  }
  function verbinde(neuesTor) {
    trenne();
    tor = neuesTor;
    setzeStatus({ fehler: null });
    enden = SAMMLUNGEN.map((s) => neuesTor.lausche(s, (m) => {
      if (tor !== neuesTor) return;
      // Frisch angelegter Gerätespeicher der Datenbank ist leer: Das heißt noch nicht, dass die Liste leer ist.
      const nochNichts = !m.vomServer && !vomServer.has(s) && !Object.keys(m.daten).length;
      if (m.vomServer) vomServer.add(s);
      quelle[s] = m;
      const neu = !nochNichts && m.daten !== basis[s];
      if (neu) basis = { ...basis, [s]: m.daten };
      setzeStatus({ geladen: status.geladen || vomServer.size === SAMMLUNGEN.length, verbunden: SAMMLUNGEN.every((x) => quelle[x]?.vomServer), offen: SAMMLUNGEN.some((x) => quelle[x]?.offen) });
      if (neu) { sichereBald(); melde(); }
    }, (code) => { if (tor === neuesTor) setzeStatus({ fehler: code, verbunden: false }); }));
    for (const w of wartend) sende(w);
  }
  function trenne() {
    tor = null;
    for (const ende of enden.splice(0)) ende();
    for (const s of SAMMLUNGEN) delete quelle[s];
    vomServer.clear();
    setzeStatus({ verbunden: false });
  }

  rechne();
  return {
    stand: () => stand,
    status: () => status,
    schreibe(ops) {
      if (!ops.length) return;
      const w = { ops };
      wartend = [...wartend, w]; legeWartend();
      if (tor) sende(w);
      melde();
    },
    beiAenderung: (fn) => { beiStand.add(fn); return () => beiStand.delete(fn); },
    beiStatus: (fn) => { beiStatus.add(fn); return () => beiStatus.delete(fn); },
    verbinde, trenne, sichere,
    leeren() {
      trenne(); clearTimeout(uhr); uhr = 0; basis = leer(); wartend = [];
      for (const k of [STAND, WARTEND]) try { ablage.removeItem(k); } catch { /* gesperrt */ }
      setzeStatus({ geladen: false, offen: false, fehler: null }); melde();
    },
  };
}

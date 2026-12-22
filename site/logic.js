// Einkauf: die Laden-Logik. Alles reine Funktionen über den Stand {artikel, liste, kaeufe}.
// Änderungen kommen als Schreibbefehle zurück: {typ, sammlung, id, daten?}.
//   set, delete  ganzes Dokument. Alle zusammen in einem Schreibvorgang.
//   merge        nur die genannten Felder, legt das Dokument bei Bedarf an. Für Artikel.
//   update       nur die genannten Felder, wirkungslos, wenn es das Dokument nicht mehr gibt. Für Listeneinträge.
//                Jedes update einzeln schreiben: In einem Firestore-Batch würde ein fehlendes Dokument alles verwerfen.
// Feldnamen mit Punkt („fehlt.lidl“) ändern nur dieses Unterfeld, damit zwei Handys sich nicht überschreiben.
// Artikel speichern nur, was von der mitgelieferten Liste abweicht; den Rest ergänzt artikelVon().
import { LADEN_IDS, KETTEN } from './laeden.js';
import { KATALOG, KATEGORIEN, normalisiere, imKatalog, artVon } from './katalog.js';

const TAG = 864e5;
export const FEHLT_DAUER = 3 * TAG;
export const STANDORT_DAUER = 45 * 60e3;
const VORSCHLAEGE = 8;
/** Vorschläge, solange es noch keine Käufe gibt. */
const ANFANG = ['Hafermilch', 'Gurke', 'Haferflocken', 'Möhren', 'Brokkoli', 'Kartoffeln', 'Bananen', 'Brot', 'Tomaten', 'Nudeln', 'Zwiebeln', 'Toilettenpapier'];

function mische(alt, daten) {
  const neu = { ...alt };
  for (const [k, v] of Object.entries(daten)) {
    const [feld, unter] = k.split('.');
    neu[feld] = unter ? { ...neu[feld], [unter]: v } : v;
  }
  return neu;
}

/** Führt Befehle auf einem Stand aus. */
export function anwenden(stand, ops) {
  const neu = { artikel: { ...stand.artikel }, liste: { ...stand.liste }, kaeufe: { ...stand.kaeufe } };
  for (const { typ, sammlung, id, daten } of ops) {
    if (typ === 'delete') delete neu[sammlung][id];
    else if (typ === 'set') neu[sammlung][id] = daten;
    else if (typ === 'merge' || neu[sammlung][id]) neu[sammlung][id] = mische(neu[sammlung][id], daten);
  }
  return neu;
}

export function artikelVon(stand, id) {
  const a = stand.artikel[id];
  const name = a?.name || id;
  return { ...imKatalog(name), lernenAb: 0, ...a, name };
}
const merkeArtikel = (stand, id, daten) => ({ typ: 'merge', sammlung: 'artikel', id, daten: { name: artikelVon(stand, id).name, ...daten } });
const eintraegeVon = (stand, id) => Object.entries(stand.liste).filter(([, e]) => e.artikel === id).sort(([a], [b]) => (a < b ? -1 : 1));

export function reihenfolge(artikel, eintrag) {
  if ((eintrag.nurDiesmal || artikel.stammladen) === 'egal') return ['egal'];
  const kette = artikel.stammladen === 'andere' ? [] : KETTEN[artVon(artikel.kategorie, artikel.stammladen)];
  const wege = [eintrag.nurDiesmal, artikel.stammladen, ...kette, 'andere'].filter((l) => l && l !== 'egal');
  const ohneEnde = [...new Set(wege)].filter((l) => l !== 'andere');
  // „Anderer Markt“ ist das Ende, außer er ist für diesmal ausdrücklich gewählt.
  return eintrag.nurDiesmal === 'andere' ? ['andere'] : [...ohneEnde, 'andere'];
}

const fehlt = (eintrag, laden, jetzt) => laden !== 'andere' && laden !== 'egal' && jetzt - (eintrag.fehlt?.[laden] || 0) < FEHLT_DAUER;

export function geplanterLaden(artikel, eintrag, jetzt) {
  return reihenfolge(artikel, eintrag).find((l) => !fehlt(eintrag, l, jetzt));
}

/** Ein Artikel = eine Kachel, auch wenn zwei Handys ihn gleichzeitig eingetragen haben. */
export function kacheln(stand, jetzt) {
  const ids = [...new Set(Object.values(stand.liste).map((e) => e.artikel))];
  return ids.map((id) => {
    const artikel = artikelVon(stand, id);
    const eintraege = eintraegeVon(stand, id);
    const e = zusammen(eintraege);
    const laden = geplanterLaden(artikel, e, jetzt);
    return {
      id, eintragIds: eintraege.map(([k]) => k), name: artikel.name, symbol: artikel.symbol, kategorie: artikel.kategorie,
      stammladen: artikel.stammladen, nurDiesmal: e.nurDiesmal || null, laden, notiz: e.notiz, dringend: e.dringend, von: e.von,
      auchIn: reihenfolge(artikel, e).filter((l) => l !== laden && !fehlt(e, l, jetzt)),
    };
  });
}

function zusammen(eintraege) {
  const alle = eintraege.map(([, e]) => e);
  const fehltAlle = {};
  for (const e of alle) for (const [l, t] of Object.entries(e.fehlt || {})) fehltAlle[l] = Math.max(t, fehltAlle[l] ?? 0);
  return {
    nurDiesmal: alle.find((e) => e.nurDiesmal)?.nurDiesmal, fehlt: fehltAlle, dringend: alle.some((e) => e.dringend),
    notiz: [...new Set(alle.map((e) => e.notiz).filter(Boolean))].join(', '), von: alle[0]?.von,
  };
}

const rang = (k) => { const i = KATEGORIEN.indexOf(k.kategorie); return i < 0 ? KATEGORIEN.length : i; };
const sortiert = (ks) => [...ks].sort((a, b) => b.dringend - a.dringend || rang(a) - rang(b) || a.name.localeCompare(b.name, 'de'));

export function ansicht(stand, laden, jetzt) {
  const alle = kacheln(stand, jetzt);
  const gruppe = (l) => ({ laden: l, kacheln: sortiert(alle.filter((k) => k.laden === l)) });
  const laeden = laden === 'alle' ? LADEN_IDS : [...new Set([laden, 'egal'])];
  return {
    gruppen: laeden.map(gruppe).filter((g) => g.kacheln.length),
    vielleicht: laden === 'alle' ? [] : sortiert(alle.filter((k) => k.laden !== laden && k.auchIn.includes(laden))),
  };
}

export function zaehler(stand, jetzt) {
  const z = Object.fromEntries(['alle', ...LADEN_IDS].map((l) => [l, 0]));
  for (const k of kacheln(stand, jetzt)) { z.alle++; z[k.laden]++; }
  return z;
}

export function eintragen(stand, eingabe, { jetzt, ich, neueId, ansicht: wo }) {
  const name = String(eingabe).trim().replace(/\s+/g, ' ').slice(0, 60);
  const id = normalisiere(name);
  if (!id) return null;
  if (eintraegeVon(stand, id).length) return { ops: [], id, schonDa: true };
  const ops = [];
  if (!stand.artikel[id]) {
    const daten = { name };
    // Kennt die Liste den Namen nicht, zählt der Laden, in dessen Ansicht er eingetragen wird.
    if (!imKatalog(name).symbol && wo && wo !== 'alle') daten.stammladen = wo;
    ops.push({ typ: 'merge', sammlung: 'artikel', id, daten });
  }
  ops.push({ typ: 'set', sammlung: 'liste', id: neueId(), daten: { artikel: id, nurDiesmal: null, fehlt: {}, notiz: '', dringend: false, von: ich, seit: jetzt } });
  return { ops, id, schonDa: false };
}

const loesche = (eintraege) => eintraege.map(([id]) => ({ typ: 'delete', sammlung: 'liste', id }));
const stelleHer = (eintraege) => eintraege.map(([id, daten]) => ({ typ: 'set', sammlung: 'liste', id, daten }));

export function abhaken(stand, id, { ansicht: wo, jetzt, ich }) {
  const eintraege = eintraegeVon(stand, id);
  if (!eintraege.length) return null;
  const sicher = wo !== 'alle';
  const laden = sicher ? wo : geplanterLaden(artikelVon(stand, id), zusammen(eintraege), jetzt);
  const kaufId = eintraege[0][0];
  return {
    ops: [...loesche(eintraege), { typ: 'set', sammlung: 'kaeufe', id: kaufId, daten: { artikel: id, laden, sicher, am: jetzt, von: ich } }],
    zurueck: [...stelleHer(eintraege), { typ: 'delete', sammlung: 'kaeufe', id: kaufId }],
  };
}

export function gibtsNicht(stand, id, { ansicht: wo, jetzt }) {
  const eintraege = eintraegeVon(stand, id);
  if (!eintraege.length) return null;
  const artikel = artikelVon(stand, id);
  const e = zusammen(eintraege);
  const geplant = geplanterLaden(artikel, e, jetzt);
  const hier = wo === 'alle' ? geplant : wo;
  if (geplant === 'egal' || hier === 'andere' || hier === 'egal') return null;
  const neu = { ...e.fehlt, [hier]: jetzt };
  return {
    ops: eintraege.map(([k]) => ({ typ: 'update', sammlung: 'liste', id: k, daten: { [`fehlt.${hier}`]: jetzt } })),
    zurueck: eintraege.map(([k, alt]) => ({ typ: 'update', sammlung: 'liste', id: k, daten: { [`fehlt.${hier}`]: alt.fehlt?.[hier] || 0 } })),
    ziel: geplanterLaden(artikel, { ...e, fehlt: neu }, jetzt),
  };
}

/** Laden von Hand. Hebt „fehlt“ für diesen Laden auf: Wer ihn wählt, meint ihn. */
export function setzeLaden(stand, id, laden, nurDiesmal, jetzt) {
  const ops = eintraegeVon(stand, id).map(([k]) => ({ typ: 'update', sammlung: 'liste', id: k, daten: { nurDiesmal: nurDiesmal ? laden : null, [`fehlt.${laden}`]: 0 } }));
  if (!nurDiesmal) ops.push(merkeArtikel(stand, id, { stammladen: laden, lernenAb: jetzt }));
  return ops;
}

/** Schalter „Nur diesmal“ nach der Wahl umgelegt: Der gewählte Laden bleibt, seine Geltung ändert sich. `vorher` ist der Stammladen beim Öffnen. */
export function schalteNurDiesmal(stand, id, an, vorher, jetzt) {
  const { stammladen } = artikelVon(stand, id);
  const nurJetzt = zusammen(eintraegeVon(stand, id)).nurDiesmal;
  if (!an) return nurJetzt ? setzeLaden(stand, id, nurJetzt, false, jetzt) : [];
  if (stammladen === vorher) return [];
  return [...setzeLaden(stand, id, stammladen, true, jetzt), merkeArtikel(stand, id, { stammladen: vorher })];
}

/** Notiz oder „Dringend“. Bei doppelten Einträgen bekommen alle denselben Wert. */
export function bearbeite(stand, id, daten) {
  return eintraegeVon(stand, id).map(([k]) => ({ typ: 'update', sammlung: 'liste', id: k, daten }));
}

const teileMenge = (notiz) => /^(\d+)(?:\s*[x×](?!\p{L})\s*|\s+|$)(?!(?:g|kg|ml|l|cm|m)(?!\p{L}))(.*)$/iu.exec(notiz.trim().replace(/\s+/g, ' '));
export const mengeVon = (notiz) => { const m = teileMenge(notiz); return m ? Number(m[1]) : null; };

/** Schnellknöpfe 1, 2, 3: Menge vor die Notiz setzen, tauschen oder wegnehmen. „500 g“ bleibt eine Angabe. */
export function mitMenge(notiz, zahl) {
  const m = teileMenge(notiz);
  const text = m ? m[2] : notiz.trim().replace(/\s+/g, ' ');
  if (m && Number(m[1]) === zahl) return text;
  return !text ? String(zahl) : /^\d/.test(text) ? `${zahl} × ${text}` : `${zahl} ${text}`;
}

export const setzeKategorie = (stand, id, kategorie) => [merkeArtikel(stand, id, { kategorie })];
export const vonDerListe = (stand, id) => loesche(eintraegeVon(stand, id));
export const loescheArtikel = (stand, id) => [...vonDerListe(stand, id), { typ: 'delete', sammlung: 'artikel', id }];

const neueste = (stand) => Object.values(stand.kaeufe).sort((a, b) => b.am - a.am);

/** Laden, nach dem gefragt werden soll: „künftig gleich bei …?“ */
export function lernfrage(stand, id) {
  const artikel = artikelVon(stand, id);
  if (artikel.stammladen === 'egal') return null;
  const [a, b] = neueste(stand).filter((k) => k.artikel === id && k.sicher && k.laden !== 'egal' && k.am > (artikel.lernenAb || 0));
  return a && b && a.laden === b.laden && a.laden !== artikel.stammladen ? a.laden : null;
}

export const lernantwort = (stand, id, laden, ja, jetzt) =>
  [merkeArtikel(stand, id, ja ? { stammladen: laden, lernenAb: jetzt } : { lernenAb: jetzt })];

/** Wo ich gerade einkaufe: der Laden meines letzten Abhakens, höchstens 45 Minuten her. */
export function standort(stand, ich, jetzt) {
  const k = neueste(stand).find((x) => x.von === ich && x.laden !== 'andere' && x.laden !== 'egal');
  return k && jetzt - k.am < STANDORT_DAUER ? k.laden : null;
}

export function zuletzt(stand, anzahl = 12) {
  const aufListe = new Set(Object.values(stand.liste).map((e) => e.artikel));
  const ids = [...new Set(neueste(stand).map((k) => k.artikel))].filter((id) => stand.artikel[id] && !aufListe.has(id));
  return ids.slice(0, anzahl).map((id) => ({ id, ...artikelVon(stand, id) }));
}

export function vorschlaege(stand, jetzt) {
  const aufListe = new Set(Object.values(stand.liste).map((e) => e.artikel));
  const zeiten = {};
  for (const k of neueste(stand)) (zeiten[k.artikel] ??= []).push(k.am);
  const kandidaten = Object.entries(zeiten).filter(([id]) => stand.artikel[id] && !aufListe.has(id)).map(([id, t]) => {
    const abstand = t.length >= 3 ? (t[0] - t.at(-1)) / (t.length - 1) : null;
    return { id, anzahl: t.length, her: jetzt - t[0], faellig: abstand !== null && jetzt - t[0] >= abstand, bekannt: abstand !== null };
  });
  // Wer einen bekannten Abstand hat und noch nicht dran ist, wird nicht vorgeschlagen; der Rest erst nach zwei Tagen.
  const passend = kandidaten.filter((k) => k.faellig || (!k.bekannt && k.her > 2 * TAG)).sort((a, b) => b.faellig - a.faellig || b.anzahl - a.anzahl || b.her - a.her);
  const aus = passend.slice(0, VORSCHLAEGE).map((k) => { const { name, symbol } = artikelVon(stand, k.id); return { id: k.id, name, symbol }; });
  for (const name of ANFANG) {
    const id = normalisiere(name);
    if (aus.length >= VORSCHLAEGE) break;
    if (!aufListe.has(id) && !zeiten[id]) aus.push({ id, name, symbol: imKatalog(name).symbol });
  }
  return aus;
}

export function suche(stand, text, anzahl = 8) {
  const q = normalisiere(text);
  if (!q) return [];
  const eigene = Object.keys(stand.artikel).map((id) => { const { name, symbol } = artikelVon(stand, id); return { id, name, symbol, eigen: true }; });
  const kennt = new Set(eigene.map((a) => a.id));
  const rest = KATALOG.map((a) => ({ id: normalisiere(a.name), name: a.name, symbol: a.symbol, eigen: false })).filter((a) => !kennt.has(a.id));
  const wert = (a) => (a.id.startsWith(q) ? 0 : a.id.includes(`-${q}`) ? 1 : a.id.includes(q) ? 2 : 9);
  return [...eigene, ...rest].filter((a) => wert(a) < 9)
    .sort((a, b) => (a.id !== q) - (b.id !== q) || b.eigen - a.eigen || wert(a) - wert(b) || a.name.length - b.name.length)
    .slice(0, anzahl);
}

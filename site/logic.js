// Kauyo: die Laden-Logik. Alles reine Funktionen über den Stand {artikel, liste, kaeufe, listen}.
// „Zuhause“ kennt Läden. Weitere Listen (Urlaub …) sind einfach nach Kategorie geordnet; nurListe() blendet die übrigen aus.
// Änderungen kommen als Schreibbefehle zurück: {typ, sammlung, id, daten?}.
//   set, delete  ganzes Dokument. Alle zusammen in einem Schreibvorgang.
//   merge        nur die genannten Felder, legt das Dokument bei Bedarf an. Für Artikel.
//   update       nur die genannten Felder, wirkungslos, wenn es das Dokument nicht mehr gibt. Für Listeneinträge.
//                Jedes update einzeln schreiben: In einem Firestore-Batch würde ein fehlendes Dokument alles verwerfen.
// Feldnamen mit Punkt („fehlt.lidl“) ändern nur dieses Unterfeld, damit zwei Handys sich nicht überschreiben.
// Private Listen („Nur für mich“) liegen in `stand.eigen`, mit eigenen Artikeln, und gehen niemanden sonst etwas an. welt() zeigt den Stand aus ihrer Sicht,
//   Befehle von dort tragen `eigen: true` (imOrt). Was so markiert ist, landet nie im Haushalt.
// Artikel speichern nur, was von der mitgelieferten Liste abweicht; den Rest ergänzt artikelVon().
import { LAEDEN, ANFANGS_AN, KETTEN, auchDort, APPS, OHNE_KARTE } from './laeden.js';
import { KATALOG, KATEGORIEN, normalisiere, imKatalog, katalogArtikel, aehnlicheArtikel, gemeinteArtikel, meintAnderes, gleichesWort, artVon } from './katalog.js';
import { ohneFloskeln } from './finden.js';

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

/** { 'platz.lidl': 3 } wird { platz: { lidl: 3 } }: Beim Zusammenführen nähme Firestore den Punkt sonst als Teil des Namens. */
export function verschachtelt(daten) {
  const neu = {};
  for (const [k, v] of Object.entries(daten)) { const [feld, unter] = k.split('.'); if (unter) (neu[feld] ??= {})[unter] = v; else neu[feld] = v; }
  return neu;
}

/** Führt Befehle auf einem Stand aus. */
export function anwenden(stand, ops) {
  const kopie = (s) => ({ artikel: { ...s?.artikel }, liste: { ...s?.liste }, kaeufe: { ...s?.kaeufe }, listen: { ...s?.listen } });
  const alles = { ...kopie(stand), ...(stand.eigen && { eigen: stand.eigen }) };
  if (ops.some((o) => o.eigen)) alles.eigen = kopie(stand.eigen);
  for (const { typ, sammlung, id, daten, eigen } of ops) {
    const neu = eigen ? alles.eigen : alles;
    if (typ === 'delete') delete neu[sammlung][id];
    else if (typ === 'set') neu[sammlung][id] = daten;
    else if (typ === 'merge' || neu[sammlung][id]) neu[sammlung][id] = mische(neu[sammlung][id], daten);
  }
  return alles;
}

export const ZUHAUSE = 'zuhause';
const gehoert = (x) => x.liste || ZUHAUSE;

/* ---------- Private Listen ---------- */
export const istPrivat = (stand, liste) => !!stand.eigen?.listen[liste];
/** Der Stand, in dem diese Liste lebt: der Haushalt oder der eigene Bereich. Dort gelten die Artikel des Haushalts mit, geändert werden nur die eigenen. */
export function welt(stand, liste) {
  if (!istPrivat(stand, liste)) return stand;
  const { eigen } = stand, artikel = { ...stand.artikel };
  for (const [id, a] of Object.entries(eigen.artikel)) artikel[id] = { ...artikel[id], ...a };
  return { artikel, liste: eigen.liste, kaeufe: eigen.kaeufe, listen: stand.listen, privat: true, eigene: eigen.artikel };
}
const markiere = (ops) => ops.map((o) => ({ ...o, eigen: true }));
/** Für alles, was Befehle zurückgibt: Kommt der Stand aus dem eigenen Bereich, gehen sie auch nur dorthin, samt „Rückgängig“. */
const imOrt = (fn) => (stand, ...rest) => {
  const r = fn(stand, ...rest);
  return !stand.privat || !r ? r : Array.isArray(r) ? markiere(r) : { ...r, ops: markiere(r.ops), ...(r.zurueck && { zurueck: markiere(r.zurueck) }) };
};
/** Einen selbst angelegten Artikel des Haushalts nimmt die private Liste beim ersten Benutzen als eigene Fassung mit. Löscht ihn dort jemand, stünde hier sonst nur noch „omas-kuchen“. */
const mitgift = (stand, id) => (stand.privat && stand.artikel[id] && !stand.eigene[id] && !katalogArtikel(id) ? Object.fromEntries(Object.entries(stand.artikel[id]).filter(([, v]) => v === null || typeof v !== 'object')) : null);
const inListe = (stand, sammlung, liste) => Object.entries(stand[sammlung]).filter(([, x]) => gehoert(x) === liste);

/** Der Stand, wie ihn eine einzelne Liste sieht. */
export function nurListe(alles, liste) {
  const stand = welt(alles, liste);
  const nur = (o) => Object.fromEntries(Object.entries(o).filter(([, x]) => gehoert(x) === liste));
  return { ...stand, liste: nur(stand.liste), kaeufe: nur(stand.kaeufe) };
}

/** `symbol` fehlt, solange keins gewählt ist: Dann folgt es dem Namen. Leer heißt Anfangsbuchstabe.
 *  Die Reihenfolge bestimmt `platz`, sobald einmal sortiert wurde. Neue Listen kommen ans Ende. „Zuhause“ steht anfangs vorn. */
export function listen(stand) {
  const anzahl = (id) => new Set(inListe(welt(stand, id), 'liste', id).map(([, e]) => e.artikel)).size;
  return Object.entries({ [ZUHAUSE]: { name: 'Zuhause', seit: 0 }, ...stand.listen, ...stand.eigen?.listen })
    .sort(([, a], [, b]) => (a.platz ?? 1e6) - (b.platz ?? 1e6) || (a.seit || 0) - (b.seit || 0))
    .map(([id, l]) => ({ id, name: l.name, farbe: l.farbe || 0, symbol: l.symbol, anzahl: anzahl(id), ...(istPrivat(stand, id) && { privat: true }) }));
}

const listenName = (eingabe) => String(eingabe).trim().replace(/\s+/g, ' ').slice(0, 30);

/** Eine private und eine geteilte Liste dürfen gleich heißen: Sonst öffnete „Geschenke, nur für mich“ einfach die geteilte. */
const heisstWie = (stand, name, privat) => listen(stand).find((l) => l.name.toLowerCase() === name.toLowerCase() && !!l.privat === !!privat);

/** Gibt es den Namen schon, wird die vorhandene Liste benutzt. `privat`: nur für mich. */
export function neueListe(stand, eingabe, { jetzt, neueId, privat = false }) {
  const name = listenName(eingabe);
  if (!name) return null;
  const da = heisstWie(stand, name, privat) || (!privat && heisstWie(stand, name, true)); // ohne Haken getippt: Gemeint ist die eigene, nicht eine zweite für alle
  if (da) return { ops: [], id: da.id };
  const id = neueId();
  return { ops: [{ typ: 'set', sammlung: 'listen', id, daten: { name, farbe: listen(stand).filter((l) => privat || !l.privat).length, seit: jetzt }, ...(privat && { eigen: true }) }], id };
}

/** Name, Farbe, Symbol oder Platz. „Zuhause“ gibt es auch ohne Dokument: Es entsteht erst hier, darum gleich mit Name und `seit`. */
export function aendereListe(stand, id, daten) {
  if (id !== ZUHAUSE) return [{ typ: 'update', sammlung: 'listen', id, daten, ...(istPrivat(stand, id) && { eigen: true }) }];
  return [{ typ: 'merge', sammlung: 'listen', id, daten: { ...(!stand.listen?.[ZUHAUSE] && { name: 'Zuhause', seit: 0 }), ...daten } }];
}

/** Neuer Name, oder null, wenn er leer ist oder schon einer anderen Liste gehört. */
export function benenneListe(stand, id, eingabe) {
  const name = listenName(eingabe), alle = listen(stand), da = heisstWie(stand, name, istPrivat(stand, id));
  if (!name || (da && da.id !== id)) return null;
  return alle.find((l) => l.id === id)?.name === name ? [] : aendereListe(stand, id, { name });
}

/** Private Listen zählen bei den geteilten nicht mit, sie sitzen dazwischen: So bleibt die Reihenfolge der anderen, wie sie ist, und nichts verrät eine Lücke. */
export function ordneListen(stand, reihe) {
  let geteilt = 0, dazwischen = 0;
  return reihe.flatMap((id) => {
    const privat = istPrivat(stand, id), platz = privat ? geteilt - 0.5 + dazwischen++ / 1000 : geteilt++;
    if (!privat) dazwischen = 0;
    return (privat ? stand.eigen : stand).listen?.[id]?.platz === platz ? [] : aendereListe(stand, id, { platz });
  });
}

/** Macht eine geteilte Liste privat oder umgekehrt, mit Einträgen, Einkäufen und Artikeln. Alles in einem Schreibvorgang: erst dort anlegen, dann hier löschen.
 *  Selbst Eingetragenes, das nur auf dieser Liste vorkam, verschwindet auch aus den Artikeln der anderen: Sonst stünde „Kette für Mia“ dort weiter unter „Alle Artikel“.
 *  null: Dort heißt schon eine Liste so. */
export function teileListe(stand, id, privat) {
  if (id === ZUHAUSE || istPrivat(stand, id) === privat) return [];
  const leer = { artikel: {}, liste: {}, kaeufe: {}, listen: {} }, von = privat ? stand : stand.eigen, nach = privat ? stand.eigen || leer : stand, liste = von.listen[id];
  if (!liste) return [];
  if (heisstWie(stand, liste.name, privat)) return null;
  const hin = [], weg = [], artikel = new Set(), sonst = new Set();
  // Der Artikel merkt sich seinen Platz je Liste. Von anderen privaten Listen geht nicht einmal die Kennung mit.
  const ohneFremde = (a) => (privat || !a.platz ? a : { ...a, platz: Object.fromEntries(Object.entries(a.platz).filter(([l]) => l === id || !stand.eigen.listen[l])) });
  const dort = (o) => hin.push(privat ? { ...o, eigen: true } : o), hier = (sammlung, k) => weg.push({ typ: 'delete', sammlung, id: k, ...(!privat && { eigen: true }) });
  dort({ typ: 'set', sammlung: 'listen', id, daten: liste });
  for (const sammlung of ['liste', 'kaeufe']) for (const [k, x] of Object.entries(von[sammlung])) {
    if (gehoert(x) !== id) { sonst.add(x.artikel); continue; }
    artikel.add(x.artikel); dort({ typ: 'set', sammlung, id: k, daten: x }); hier(sammlung, k);
  }
  for (const a of artikel) {
    const alt = von.artikel[a], da = nach.artikel[a];
    if (!alt) continue;
    // Kennt der Haushalt den Artikel schon, gilt dort seine Fassung. Nur der Platz auf dieser Liste kommt mit.
    if (privat || !da) dort({ typ: 'set', sammlung: 'artikel', id: a, daten: { ...ohneFremde(alt), ...da } });
    else if (alt.platz?.[id] != null) dort({ typ: 'merge', sammlung: 'artikel', id: a, daten: { [`platz.${id}`]: alt.platz[id] } });
    if (!sonst.has(a) && (!privat || !katalogArtikel(a))) hier('artikel', a);
  }
  hier('listen', id);
  return [...hin, ...weg];
}

/* ---------- Ladenwahl ---------- */
// Alles steht bei „Zuhause“ und gilt für den ganzen Haushalt:
//   laeden        Reihenfolge     ladenAn   welche benutzt werden (fehlt: ANFANGS_AN)
//   eigeneLaeden  {id: {name, ton, art, weg}}     start   {lebensmittel, drogerie}: die Hauptläden, sobald jemand sie wählt. `gefragt`: aus den Startfragen
const istText = (x) => typeof x === 'string' && !!x;
const gemerkt = new WeakMap(), OHNE_WAHL = {};
/** Die Läden dieses Haushalts, fertig zum Nachschlagen: `alle` auch abgeschaltete, `an` nur benutzte, `reihe` in eurer Reihenfolge. */
export function ladenwahl(stand) {
  const z = stand.listen?.[ZUHAUSE] || OHNE_WAHL, da = gemerkt.get(z);
  if (da) return da;
  const eigene = Object.fromEntries(Object.entries(z.eigeneLaeden || {}).filter(([id, l]) => !LAEDEN[id] && istText(l?.name)).map(([id, l]) => [id, { ...l, eigen: true }]));
  const alle = { ...LAEDEN, ...eigene }, fest = ['andere', 'egal'], wahl = (Array.isArray(z.ladenAn) ? z.ladenAn : ANFANGS_AN).filter((l) => alle[l] && !alle[l].weg);
  const an = new Set([...Object.keys(alle).filter((l) => wahl.includes(l)), ...fest]);
  const reihe = [...new Set([...(Array.isArray(z.laeden) ? z.laeden.filter((l) => an.has(l) && l !== 'egal') : []), ...[...an].filter((l) => !fest.includes(l)), ...fest])];
  const w = { alle, an, reihe, start: z.start || {} };
  gemerkt.set(z, w);
  return w;
}
/** Wohin es der Reihe nach geht, ohne „Anderer Laden“. Mit gewähltem Hauptladen zuerst dorthin, dann in eure übrigen Läden derselben Art. */
function kette(w, art) {
  const gleiche = w.reihe.filter((l) => w.alle[l].art === (art === 'asia' ? 'lebensmittel' : art)), start = w.start[art === 'asia' ? 'lebensmittel' : art];
  const fest = start ? [] : KETTEN[art].filter((l) => w.an.has(l));
  const wege = fest.length ? fest : [...new Set([...(w.an.has(start) ? [start] : []), ...gleiche])];
  return !wege.length && art === 'drogerie' ? kette(w, 'lebensmittel') : wege; // ohne Drogerie gibt es Zahnpasta im Supermarkt
}
const artDes = (w, kategorie, laden) => (w.alle[laden]?.art === 'asia' ? 'asia' : artVon(kategorie, w.alle[laden]?.art));
/** Ein Laden, den ihr benutzt. Ist er abgeschaltet, übernimmt der nächste passende. */
const benutzt = (w, laden, kategorie) => (w.an.has(laden) ? laden : !w.alle[laden] ? 'andere' : kette(w, artDes(w, kategorie, laden))[0] || 'andere');
/** Startladen laut Artikelliste. Sie ist auf Lidl, REWE und dm abgestimmt; mit eigenem Hauptladen zählt nur noch die Art. */
function vorgabe(w, { kategorie, stammladen }) {
  const art = artDes(w, kategorie, stammladen);
  return stammladen !== 'egal' && w.start[art] ? kette(w, art)[0] || 'andere' : stammladen;
}
export const hauptladen = (stand, art) => kette(ladenwahl(stand), art)[0] || null;
/** Zurück auf den Laden der Artikelliste heißt auch zurück zu ihrer Aufteilung (Besonderes bei REWE), außer der Haushalt hat mit den Startfragen begonnen. */
export const setzeHauptladen = (stand, art, laden) => (hauptladen(stand, art) === laden ? []
  : aendereListe(stand, ZUHAUSE, { [`start.${art}`]: laden === KETTEN[art][0] && !ladenwahl(stand).start.gefragt ? null : laden }));
/** Antworten auf die Startfragen: Nur diese Läden sind an, dazu Baumarkt und Elektronikmarkt. Der erste ist jeweils der Hauptladen. */
export const beginne = (stand, { lebensmittel = [], drogerie = [] }) => aendereListe(stand, ZUHAUSE, {
  ladenAn: [...lebensmittel, ...drogerie, 'baumarkt', 'elektronik'], laeden: [...lebensmittel, ...drogerie, 'baumarkt', 'elektronik', 'andere'],
  start: { lebensmittel: lebensmittel[0] || null, drogerie: drogerie[0] || null, gefragt: true } });
export const brauchtStart = (stand) => !stand.listen?.[ZUHAUSE] && !Object.keys(stand.liste).length && !Object.keys(stand.artikel).length && !Object.keys(stand.kaeufe).length;

/** Läden in eurer Reihenfolge: für die Leiste, die Abschnitte in „Alle“ und das Wischen. Was darin fehlt, etwa ein neuer Laden, kommt dahinter. „Egal wo“ steht immer am Ende. */
export const laeden = (stand) => ladenwahl(stand).reihe;
/** Die Leiste zeigt zuerst, wo etwas zu holen ist (`voll`), dahinter die leeren, beide in eurer Reihenfolge. */
export const leiste = (stand, voll) => { const da = laeden(stand).filter((l) => l !== 'egal'); return [...da.filter((l) => voll.has(l)), ...da.filter((l) => !voll.has(l))]; };
/** `voll`: In der Leiste umsortiert, dort stehen die leeren hinten. Das gilt nur für den Augenblick: Jede der beiden Gruppen tauscht nur unter sich die Plätze. */
export function ordneLaeden(stand, reihe, voll = null) {
  const da = laeden(stand), kennt = reihe.filter((l) => da.includes(l) && l !== 'egal'), gruppen = voll && [kennt.filter((l) => voll.has(l)), kennt.filter((l) => !voll.has(l))];
  const neu = voll ? da.filter((l) => l !== 'egal').map((l) => (kennt.includes(l) ? gruppen[voll.has(l) ? 0 : 1].shift() : l)) : [...new Set([...kennt, ...da.filter((l) => l !== 'egal')])];
  return neu.join() === da.slice(0, -1).join() ? [] : aendereListe(stand, ZUHAUSE, { laeden: neu });
}
/** Alle, die man an- und ausschalten kann: erst die benutzten in ihrer Reihenfolge, dann der Rest. */
export function alleLaeden(stand) {
  const { alle, reihe } = ladenwahl(stand);
  return [...new Set([...reihe, ...Object.keys(alle)])].filter((l) => l !== 'andere' && l !== 'egal' && !alle[l].weg);
}
export function schalteLaden(stand, laden, an) {
  const w = ladenwahl(stand), da = [...w.an].filter((l) => l !== 'andere' && l !== 'egal');
  if (w.an.has(laden) === an) return [];
  return aendereListe(stand, ZUHAUSE, { ladenAn: an ? [...da, laden] : da.filter((l) => l !== laden) });
}
const ladenName = (eingabe) => String(eingabe).trim().replace(/\s+/g, ' ').slice(0, 24);
/** Eigener Laden, neu oder geändert. null, wenn der Name leer ist oder schon einem anderen gehört. */
export function setzeEigenenLaden(stand, id, { name: eingabe, ton, art }) {
  const { alle } = ladenwahl(stand), name = ladenName(eingabe);
  if (!name || Object.entries(alle).some(([l, x]) => l !== id && !x.weg && x.name.toLowerCase() === name.toLowerCase())) return null;
  const an = alle[id] ? null : [...[...ladenwahl(stand).an].filter((l) => l !== 'andere' && l !== 'egal'), id];
  return aendereListe(stand, ZUHAUSE, { [`eigeneLaeden.${id}`]: { name, ton, art: art || null, weg: false }, ...(an && { ladenAn: an }) });
}
/** Der Name bleibt für alte Käufe gespeichert. Was dort geplant war, wandert zu „Anderer Laden“ oder in den nächsten passenden Laden. */
export function loescheLaden(stand, id) {
  const { name, ton, art } = ladenwahl(stand).alle[id];
  return [...schalteLaden(stand, id, false), ...aendereListe(stand, ZUHAUSE, { [`eigeneLaeden.${id}`]: { name, ton, art, weg: true } })];
}


/** Karten und Händler-Apps, die ihr benutzt, in der Reihenfolge eurer Läden. Gilt für beide, darum steht es bei „Zuhause“. */
const ohneKarte = (stand) => { const o = stand.listen?.[ZUHAUSE]?.ohneKarte; return Array.isArray(o) ? o : ladenwahl(stand).start.gefragt ? [] : OHNE_KARTE; };
export const alleKarten = (stand) => [...laeden(stand), 'payback'].filter((l) => APPS[l]);
export const karten = (stand) => alleKarten(stand).filter((l) => !ohneKarte(stand).includes(l));
export function setzeKarte(stand, laden, an) {
  if (an === !ohneKarte(stand).includes(laden)) return [];
  return aendereListe(stand, ZUHAUSE, { ohneKarte: an ? ohneKarte(stand).filter((l) => l !== laden) : [...ohneKarte(stand), laden] });
}

/** Nur im ersten Haushalt: Dort steht an jedem Eintrag ein fester Name statt der Kennung des Kontos. Wie jemand heißen möchte, steht daneben, dann bleiben alte Einkäufe zugeordnet. */
export const anzeigenamen = (stand) => stand.listen?.[ZUHAUSE]?.namen || {};
export const setzeAnzeigename = (stand, wer, name) => (anzeigenamen(stand)[wer] === name ? [] : aendereListe(stand, ZUHAUSE, { [`namen.${wer}`]: name }));

/** Ein zweites Gerät desselben Kontos war beim Umstellen ohne Netz und schrieb noch an den alten Ort. Eigenes zieht der Liste nach, in beide Richtungen.
 *  Was zu gar keiner Liste mehr gehört, liegt danach auf der privaten Liste „Wiedergefunden“: Unsichtbar bleibt nichts. */
export function zieheNach(stand, ich) {
  const { eigen } = stand, hin = [], weg = [];
  if (!eigen) return [];
  const meine = (x) => (x.von ?? ich) === ich, zumUmzug = new Set(), bleibt = new Set();
  for (const sammlung of ['liste', 'kaeufe']) for (const [id, x] of Object.entries(stand[sammlung])) {
    if (!eigen.listen[x.liste] || stand.listen[x.liste] || !meine(x)) { bleibt.add(x.artikel); continue; }
    zumUmzug.add(x.artikel); weg.push({ typ: 'delete', sammlung, id });
    if (sammlung === 'kaeufe' && eigen.liste[id]) weg.push({ typ: 'delete', sammlung: 'liste', id, eigen: true }); // dort abgehakt, hier noch offen
    hin.push({ typ: 'set', sammlung, id, daten: x, eigen: true });
  }
  for (const a of zumUmzug) {
    if (!stand.artikel[a]) continue;
    if (!eigen.artikel[a]) hin.push({ typ: 'set', sammlung: 'artikel', id: a, daten: stand.artikel[a], eigen: true });
    if (!bleibt.has(a) && !katalogArtikel(a)) weg.push({ typ: 'delete', sammlung: 'artikel', id: a });
  }
  let fund = Object.entries(eigen.listen).find(([, l]) => l.name === FUND)?.[0];
  for (const [id, e] of Object.entries(eigen.liste)) {
    if (eigen.listen[e.liste]) continue;
    if (stand.listen[e.liste]) { // inzwischen bewusst geteilt
      hin.push({ typ: 'set', sammlung: 'liste', id, daten: e }); weg.push({ typ: 'delete', sammlung: 'liste', id, eigen: true });
      const a = eigen.artikel[e.artikel]; if (a && !stand.artikel[e.artikel]) hin.push({ typ: 'set', sammlung: 'artikel', id: e.artikel, daten: { ...a, platz: {} } });
      continue;
    }
    if (!fund) { fund = e.liste; hin.push({ typ: 'set', sammlung: 'listen', id: fund, daten: { name: FUND, farbe: 0, seit: e.seit || 0 }, eigen: true }); }
    if (e.liste !== fund) hin.push({ typ: 'set', sammlung: 'liste', id, daten: { ...e, liste: fund }, eigen: true });
  }
  return [...hin, ...weg];
}
const FUND = 'Wiedergefunden', FREMD_MS = 3 * 864e5;

/** Einträge, deren Liste es nicht mehr gibt: Einer hat sie gelöscht, während der andere ohne Netz noch etwas eintrug.
 *  Darum kümmert sich, wer sie eingetragen hat. Ein anderer weiß nicht, ob sie zu einer privaten Liste gehören, und wartet einige Tage. */
export function holeHeim(stand, { ich, jetzt } = {}) {
  const dran = (e) => ((e.von ?? ich) === ich ? !stand.eigen?.listen[e.liste] /* sonst: zieheNach */ : ich === undefined || jetzt - (e.seit || 0) > FREMD_MS);
  const heimlos = Object.entries(stand.liste) /* nur Geteiltes: Privates darf nie nach Hause rutschen */.filter(([, e]) => gehoert(e) !== ZUHAUSE && !stand.listen[e.liste] && dran(e));
  return { ops: heimlos.map(([id]) => ({ typ: 'update', sammlung: 'liste', id, daten: { liste: ZUHAUSE } })), namen: [...new Set(heimlos.map(([, e]) => artikelVon(stand, e.artikel).name))] };
}

export function loescheListe(stand, id) {
  if (id === ZUHAUSE) return [];
  const da = welt(stand, id), weg = (sammlung) => inListe(da, sammlung, id).map(([k]) => ({ typ: 'delete', sammlung, id: k }));
  const ops = [...weg('liste'), ...weg('kaeufe'), { typ: 'delete', sammlung: 'listen', id }];
  return da.privat ? markiere(ops) : ops;
}
/** Macht `loescheListe` rückgängig: alles unter denselben Kennungen, die Liste zuerst, damit kein Artikel ohne Liste dasteht. `stand` ist der von vorher. */
export const holeListe = (stand, id) => loescheListe(stand, id).reverse().map(({ sammlung, id: k, eigen }) => ({ typ: 'set', sammlung, id: k, daten: (eigen ? stand.eigen : stand)[sammlung][k], ...(eigen && { eigen }) }));

/** Welcher Artikel ist gemeint? „Gurken“ führt zu „Gurke“, „Karotten“ zu „Möhren“, sonst entsteht ein eigener. */
export function artikelId(stand, name) {
  const id = normalisiere(name);
  if (!id || stand.artikel[id]) return id;
  const a = katalogArtikel(name);
  return a ? normalisiere(a.name) : Object.keys(stand.artikel).find((k) => gleichesWort(k, id)) || id;
}

/** Erinnerungen sind Artikel, die man nicht kauft, sondern erledigt: „Pfand wegbringen“. Am Namen erkannt oder von Hand gesetzt (`merk`). Ohne eigenen Laden gelten sie überall. */
const MERK = /(?:bringen|geben|holen|tauschen|einlösen|mitnehmen|entsorgen|reklamieren)$|^(?:alt(?:batterien?|glas|papier|kleider|öl)|leergut)(?!\p{L})|(?<!\p{L})(?:pfand|retouren?|co[2₂])(?!\p{L})|pfandflaschen/iu;
/** Dasselbe für alles, was man unterwegs erledigt: am Tun am Ende („Brief einwerfen“) oder am Ort allein („Bücherei“, „Tanken“). */
const TUN = /(?<!(?:^|\s)(?:zum|fürs))[\s-](?:abheben|überweisen|(?:be|ein)zahlen|einwerfen|(?:ab|ver|weg|ein|zurück|los)?schicken|gießen|nachmachen(?: lassen)?|verlängern|reparieren|waschen|putzen|saugen|schneiden|anrufen|ausleihen|abmelden|anmelden|wechseln|kürzen(?: lassen)?)$/iu;
const ORT = /^(?:(?:auto |voll)?tanken|tankstelle|fris(?:eur|eurin|ör)|(?:friseur|frisör|arzt|zahnarzt|impf|tüv)-?\s?termin|arzt|zahnarzt|tierarzt|apotheke|bücherei|bibliothek|bank|geldautomat|post|päckchen|pakete?|rezepte?|sperrmüll|wertstoffhof|recyclinghof|waschanlage|werkstatt|schuster|schlüsseldienst)(?:$|\s+(?:zum|zur|beim?|am|um)\s)/iu;
/** Diese stehen in der Artikelliste, sind aber nichts zum Kaufen. */
const NICHT_KAUFEN = new Set(['Pfandflaschen']);
export const istMerk = (name) => { const a = katalogArtikel(name), n = name.trim(); return a ? NICHT_KAUFEN.has(a.name) : MERK.test(n) || TUN.test(n) || ORT.test(n); };
/** Bilder für Erinnerungen: Das erste Stichwort im Namen gilt, erst danach das Bild eines Artikels („Kuchen abholen“) und zuletzt die Glocke. */
const MERKBILDER = [[/pfand|leergut|altglas|glascontainer|flaschen/, 'bild:pfandflaschen'], [/paket|päckchen|retoure|rücksendung|bestellung/, '📦'], [/rezept|medikament|apotheke|tabletten/, '💊'], [/altpapier|pappe/, '📰'], [/altkleider|kleiderspende/, '👕'], [/altbatterie|batterien/, '🔋'],
  [/müll|gelbe[rn]? sack|wertstoff|recycling/, 'bild:muellbeutel'], [/(?<!\p{L})(?:brief|post)(?!marke|karte)/u, '✉️'], [/bücher|bibliothek|(?<!\p{L})buch(?!\p{L})/u, '📚'], [/schlüssel/, '🔑'], [/blumen gießen|pflanzen gießen|gießen$/, 'bild:giesskanne'],
  [/tanken|tankstelle/, '⛽'], [/fris(?:eur|ör)|haare schneiden/, '💈'], [/geld|(?<!\p{L})bank(?!\p{L})|überweis|bezahlen|einzahlen/u, '💶'], [/reinigung|hemd|anzug|kürzen/, '👔'], [/zahnarzt/, '🦷'], [/(?<!\p{L})(?:tier)?arzt/u, '🩺'], [/(?<!\p{L})auto(?!\p{L})|werkstatt|waschanlage|tüv|reifen/u, '🚗'], [/fahrrad/, '🚲'], [/termin/, '📅']];
export const merkBild = (name) => { const n = name.toLowerCase(); return MERKBILDER.find(([muster]) => muster.test(n))?.[1] || imKatalog(name).symbol || '🔔'; };

/** Der Tag als „2026-12-28“, nach der Uhr des Handys. */
export const tagVon = (ms) => { const d = new Date(ms), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
/** Der nächste Montag (1), Donnerstag (4) …, frühestens morgen: Dann beginnen meist die Angebote. */
export function naechster(wochentag, jetzt) { const d = new Date(jetzt); d.setHours(12, 0, 0, 0); do d.setDate(d.getDate() + 1); while (d.getDay() !== wochentag); return tagVon(d.getTime()); }


export function artikelVon(stand, id) {
  const a = stand.artikel[id];
  const name = a?.name || katalogArtikel(id)?.name || id;
  // null heißt „wieder wie in der Artikelliste“, so nimmt „Rückgängig“ etwas zurück.
  const merk = a?.merk ?? istMerk(name);
  const w = ladenwahl(stand), katalog = imKatalog(name), liste = { ...katalog, stammladen: vorgabe(w, katalog) }, daten = { ...liste, ...(merk && { stammladen: 'egal', symbol: merkBild(name) }), lernenAb: 0, ...Object.fromEntries(Object.entries(a || {}).filter(([, v]) => v !== null)), name, merk };
  return { ...daten, stammladen: benutzt(w, daten.stammladen, daten.kategorie) };
}
const merkeArtikel = (stand, id, daten) => ({ typ: 'merge', sammlung: 'artikel', id, daten: { ...mitgift(stand, id), name: artikelVon(stand, id).name, ...daten } });
const eintraegeVon = (stand, id) => Object.entries(stand.liste).filter(([, e]) => e.artikel === id).sort(([a], [b]) => (a < b ? -1 : 1));

export function reihenfolge(stand, artikel, eintrag) {
  const w = ladenwahl(stand);
  if ((eintrag.nurDiesmal || artikel.stammladen) === 'egal') return ['egal'];
  const weiter = artikel.stammladen === 'andere' ? [] : kette(w, artDes(w, artikel.kategorie, artikel.stammladen));
  const wege = [eintrag.nurDiesmal, artikel.stammladen, ...weiter, 'andere'].filter((l) => w.an.has(l) && l !== 'egal');
  const ohneEnde = [...new Set(wege)].filter((l) => l !== 'andere');
  // „Anderer Laden“ ist das Ende, außer er ist für diesmal ausdrücklich gewählt.
  return eintrag.nurDiesmal === 'andere' ? ['andere'] : [...ohneEnde, 'andere'];
}

/** Die Reihenfolge und dazu eure übrigen Läden, wenn es den Artikel dort geben kann. Wer „Egal wo“ oder den anderen Markt gewählt hat, meint das so. */
function moeglich(stand, artikel, eintrag) {
  const wege = reihenfolge(stand, artikel, eintrag), { alle, reihe, start } = ladenwahl(stand), art = artVon(artikel.kategorie, alle[artikel.stammladen]?.art);
  const fest = start[art] ? [] : KETTEN[art]; // Wer aus deren Reihenfolge herausgenommen ist, soll dort nicht wieder auftauchen.
  return wege.length < 2 ? wege : [...new Set([...wege, ...reihe.filter((l) => !fest.includes(l) && auchDort(alle[l].art, artikel, art))])];
}

const fehlt = (eintrag, laden, jetzt) => laden !== 'andere' && laden !== 'egal' && jetzt - (eintrag.fehlt?.[laden] || 0) < FEHLT_DAUER;

export function geplanterLaden(stand, artikel, eintrag, jetzt) {
  return reihenfolge(stand, artikel, eintrag).find((l) => !fehlt(eintrag, l, jetzt));
}

/** Ein Artikel = eine Kachel, auch wenn zwei Handys ihn gleichzeitig eingetragen haben. */
export function kacheln(stand, jetzt) {
  const ids = [...new Set(Object.values(stand.liste).map((e) => e.artikel))];
  return ids.map((id) => {
    const artikel = artikelVon(stand, id);
    const eintraege = eintraegeVon(stand, id);
    const e = zusammen(eintraege);
    const laden = geplanterLaden(stand, artikel, e, jetzt), heute = tagVon(jetzt);
    return {
      id, eintragIds: eintraege.map(([k]) => k), name: artikel.name, symbol: artikel.symbol, kategorie: artikel.kategorie,
      stammladen: artikel.stammladen, nurDiesmal: e.nurDiesmal || null, laden, notiz: e.notiz, dringend: e.dringend, rand: e.rand, platz: artikel.platz, angebot: e.angebot, wennspasst: e.wennspasst, von: e.von,
      merk: artikel.merk, ab: e.ab, wartet: !artikel.merk && !!e.ab && e.ab > heute, abHeute: e.ab === heute, ...(e.ab === heute && e.rand === 0 && e.frei && { rand: -1 }), // Am ersten Tag des Angebots steht es vorn
      auchIn: moeglich(stand, artikel, e).filter((l) => l !== laden && !fehlt(e, l, jetzt)),
    };
  });
}

/** Artikel, die nur der andere eingetragen hat und die dieses Gerät noch nicht gezeigt hat. `gesehen` sind Kennungen von Einträgen. */
export function neuVomAnderen(stand, ich, gesehen) {
  const neu = new Set(), alt = new Set();
  for (const [id, e] of Object.entries(stand.liste)) (e.von === ich || gesehen.has(id) ? alt : neu).add(e.artikel);
  return new Set([...neu].filter((a) => !alt.has(a)));
}

function zusammen(eintraege) {
  const alle = eintraege.map(([, e]) => e);
  const angebote = alle.filter((e) => e.angebot), ab = angebote.map((e) => e.angebotAb || '').sort()[0] || null;
  const fehltAlle = {}, frei = (feld) => alle.some((e) => e[feld] && !e.platziert);
  for (const e of alle) for (const [l, t] of Object.entries(e.fehlt || {})) fehltAlle[l] = Math.max(t, fehltAlle[l] ?? 0);
  return {
    nurDiesmal: alle.find((e) => e.nurDiesmal)?.nurDiesmal, fehlt: fehltAlle, dringend: alle.some((e) => e.dringend),
    rand: frei('dringend') ? -1 : frei('wennspasst') ? 1 : 0, // Dringendes vorn, „Wenn’s passt“ hinten
    ab, frei: alle.some((e) => !e.platziert), angebot: angebote.length > 0, wennspasst: alle.some((e) => e.wennspasst),
    notiz: [...new Set(alle.map((e) => e.notiz).filter(Boolean))].join(', '), von: alle[0]?.von,
  };
}

const rang = (k) => { const i = KATEGORIEN.indexOf(k.kategorie); return i < 0 ? KATEGORIEN.length : i; };
/** Name als Zahl von 0 bis 1, damit sich Alphabet und eigene Plätze auf einer Skala vergleichen lassen. */
const nameZahl = (name) => [...normalisiere(name).slice(0, 8)].reduce((z, c, i) => z + ((c < 'a' ? 1 : Math.min(27, c.charCodeAt(0) - 95)) / 28) * 28 ** -i, 0);
/** Platz einer Kachel in einem Abschnitt. Ohne eigenen Platz zählen Kategorie und Alphabet. `ort` ist der Laden oder die Liste. */
const platzVon = (k, ort) => k.platz?.[ort] ?? rang(k) * 1000 + nameZahl(k.name);
const sortiert = (ks, ort) => [...ks].sort((a, b) => a.rand - b.rand || platzVon(a, ort) - platzVon(b, ort) || a.name.localeCompare(b.name, 'de'));

/** `bald`: Angebote, die erst noch beginnen. Sie stehen klein unter ihrem Laden. Erinnerungen stehen für sich (merkzettel). */
export function ansicht(stand, laden, jetzt) {
  const da = kacheln(stand, jetzt).filter((k) => !k.merk), alle = da.filter((k) => !k.wartet);
  const gruppe = (l) => ({ laden: l, kacheln: sortiert(alle.filter((k) => k.laden === l), l), bald: wartende(da).filter((k) => k.laden === l) });
  const reihe = laeden(stand), offen = laden === 'alle' ? reihe : [...new Set([laden, 'egal'])];
  return {
    gruppen: offen.map(gruppe).filter((g) => g.kacheln.length || g.bald.length),
    vielleicht: laden === 'alle' ? [] : reihe.flatMap((l) => sortiert(alle.filter((k) => k.laden === l && l !== laden && k.auchIn.includes(laden)), l)),
  };
}

/** „Alle“ ohne Überschriften: eine Reihe nach Kategorie, Dringendes vorn, „Wenn’s passt“ hinten. Sie hat eigene Plätze, die Reihenfolge in den Läden bleibt. */
export const ohneGruppen = (stand, jetzt) => sortiert(kacheln(stand, jetzt).filter((k) => !k.merk && !k.wartet), ZUHAUSE);
export const wartende = (ks) => ks.filter((k) => k.wartet).sort((a, b) => (a.ab < b.ab ? -1 : a.ab > b.ab ? 1 : a.name.localeCompare(b.name, 'de')));
/** Erinnerungen: in „Alle“ jede, im Laden nur, was dort oder überall zu erledigen ist. In der Reihenfolge der Läden. */
export function merkzettel(stand, laden, jetzt) {
  const reihe = laeden(stand);
  return kacheln(stand, jetzt).filter((k) => k.merk && (laden === 'alle' || k.laden === laden || k.laden === 'egal')).sort((a, b) => b.dringend - a.dringend || reihe.indexOf(a.laden) - reihe.indexOf(b.laden) || a.name.localeCompare(b.name, 'de'));
}

/** Ansicht für Listen ohne Läden. */
export function nachKategorie(stand, jetzt, liste) {
  const alle = kacheln(stand, jetzt).filter((k) => !k.merk), wartet = wartende(alle);
  return KATEGORIEN.map((kategorie) => ({ kategorie, kacheln: sortiert(alle.filter((k) => k.kategorie === kategorie && !k.wartet), liste), bald: wartet.filter((k) => k.kategorie === kategorie) })).filter((g) => g.kacheln.length || g.bald.length);
}

/** Alle bekannten Artikel einer Kategorie zum Stöbern: erst die der Artikelliste, dann eigene. */
const vorgabeVon = (stand, name) => { const w = ladenwahl(stand), k = imKatalog(name); return benutzt(w, vorgabe(w, k), k.kategorie); };
export function artikelIn(stand, kategorie) {
  const eigene = new Set(Object.keys(stand.artikel));
  const ausListe = KATALOG.filter((a) => a.symbol && !a.marke).map((a) => ({ id: normalisiere(a.name), name: a.name }));
  const ids = new Set(ausListe.map((a) => a.id));
  return [...ausListe, ...[...eigene].filter((id) => !ids.has(id)).map((id) => ({ id }))]
    .map(({ id, name }) => ({ id, ...(eigene.has(id) ? artikelVon(stand, id) : { name, ...imKatalog(name), stammladen: vorgabeVon(stand, name) }) }))
    .filter((a) => a.kategorie === kategorie);
}

/** Beim Stöbern steht jedes Bild erst einmal nur einmal da, dazu Häufiges und alles, was der Haushalt kennt. Der Rest kommt auf Wunsch. */
const ABC = new Intl.Collator('de', { numeric: true });
export function zumStoebern(stand, kategorie, alles = false) {
  const alle = artikelIn(stand, kategorie), bilder = new Set();
  const artikel = alle.filter((a) => { const neu = !bilder.has(a.symbol); bilder.add(a.symbol); return alles || neu || stand.artikel[a.id] || (SUCHTAFEL.get(a.id)?.rang ?? 999) < 999; });
  return { artikel: artikel.sort((a, b) => ABC.compare(a.name, b.name)), weitere: alle.length - artikel.length };
}

export function zaehler(stand, jetzt) {
  const z = Object.fromEntries(['alle', ...laeden(stand)].map((l) => [l, 0]));
  for (const k of kacheln(stand, jetzt)) if (!k.wartet) { z.alle++; z[k.laden]++; }
  return z;
}

const EINHEITEN = 'gramm|gr|g|kilo|kg|ml|cl|liter|l|packungen|packung|pack|pck|pkg|dosen|dose|flaschen|flasche|stück|stk|bund|gläser|glas|beutel|kästen|kasten|kisten|kiste|tüten|tüte|becher|tafeln|tafel|rollen|rolle|scheiben|netze|netz|tuben|tube|säcke|sack|pfund|pfd|laibe|laib';
const ZAHLWORT = { ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zwölf: 12 };
const VORN = new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*(?:(${EINHEITEN})\\.?|x|×|mal)?\\s+(.*\\p{L}.*)$`, 'iu');
const HINTEN = new RegExp(`^(.*\\p{L}.*?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(?:(${EINHEITEN})|x|×)?$`, 'iu');
const angabe = (zahl, einheit) => (einheit ? `${zahl} ${einheit}` : zahl);
/** „wir brauchen noch Milch“, „Eier mitbringen“: Bleibt ohne die Füllwörter genau ein Artikel zum Kaufen übrig, ist nur der gemeint. „Paket holen“ und „Pfand mitnehmen“ bleiben, wie sie sind. */
function ohneBeiwerk(text) {
  const woerter = text.replace(/[.!?]+$/, '').split(/\s+/), rest = woerter.filter((w) => ohneFloskeln(normalisiere(w)));
  if (!rest.length || rest.length === woerter.length || /^und$/i.test(woerter.at(-1))) return null;
  const kern = rest.join(' '), a = katalogArtikel(kern) || katalogArtikel(VORN.exec(kern)?.[3] || '');
  return a && !meintAnderes(text, a.name) && !NICHT_KAUFEN.has(a.name) && !(MERK.test(text) && ['Reise', 'Sonstiges', 'Elektronik'].includes(a.kategorie)) ? kern : null;
}
const kennt = (stand, t) => !!stand.artikel[artikelId(stand, t)] || !!katalogArtikel(t);
function mengeUndName(stand, text) {
  if (kennt(stand, text)) return { name: text, notiz: '' }; // „Vitamin B12“
  const kern = ohneBeiwerk(text); if (kern) return mengeUndName(stand, kern);
  const wort = /^(\p{L}+)\s+(.+)$/u.exec(text), zahl = wort && ZAHLWORT[wort[1].toLowerCase()];
  const vorn = VORN.exec(zahl ? `${zahl} ${wort[2]}` : text);
  if (vorn) {
    const rest = mengeUndName(stand, vorn[3]);
    if (zahl === 1 && !vorn[2]) return rest; // „eine Gurke“
    return { name: rest.name, notiz: !rest.notiz ? angabe(vorn[1], vorn[2]) : vorn[2] ? `${angabe(vorn[1], vorn[2])}, ${rest.notiz}` : mitMenge(rest.notiz, vorn[1]) };
  }
  // Hinten zählt eine Zahl nur bei bekannten Artikeln als Menge, sonst gehört sie wohl zum Namen.
  const hinten = HINTEN.exec(text);
  return hinten && kennt(stand, hinten[1]) ? { name: hinten[1], notiz: angabe(hinten[2], hinten[3]) } : { name: text, notiz: '' };
}
/** „2 Gurken, 500 g Mehl, Brot“ → drei Artikel, die Menge steht als Notiz dabei. Auch so, wie das iPhone Diktiertes schreibt. */
export const zerlege = (stand, eingabe) => String(eingabe).split(/,(?!\d)|(?<!\d),|;|\n/).map((t) => t.trim().replace(/\s+/g, ' ')).filter((t) => normalisiere(t)).flatMap((t) => {
  if (kennt(stand, t)) return mengeUndName(stand, t);
  // „Milch und Eier“: nur trennen, wenn jeder Teil für sich ein bekannter Artikel ist.
  const einzeln = t.split(/\s+(?:und|&|\+)\s+/i).map((x) => mengeUndName(stand, x));
  return einzeln.length > 1 && einzeln.every((x) => kennt(stand, x.name)) ? einzeln : mengeUndName(stand, t);
});

/** Neue Mengenangabe für etwas, das schon auf der Liste steht. */
function neueNotiz(alt, neu) {
  if (!neu || alt === neu) return alt;
  if (/^\d+$/.test(neu)) return mengeVon(alt) === Number(neu) ? alt : mitMenge(alt, Number(neu));
  return !alt || /^\d/.test(alt) ? neu : `${neu}, ${alt}`;
}

/** `zurueck` nimmt das Eintragen zurück, auch wenn danach noch Details dazukamen. */
/** `ansicht`: der offene Laden, zählt nur für Artikel, die niemand kennt. `fuer`: das Plus an einem Abschnitt, dort soll der Artikel landen. Gehört er sonst woandershin, gilt das nur diesmal; wird daraus eine Gewohnheit, fragt die App nach. */
export const eintragen = imOrt(function eintragen(stand, eingabe, { jetzt, ich, neueId, fuer = null, ansicht: wo = fuer, liste = ZUHAUSE, notiz = '' }) {
  const name = String(eingabe).trim().replace(/\s+/g, ' ').slice(0, 60);
  const id = artikelId(stand, name);
  if (!id) return null;
  const da = eintraegeVon(stand, id);
  if (da.length) {
    const alt = zusammen(da).notiz, neu = neueNotiz(alt, notiz);
    // Mit dem Plus an einem Laden eingetragen, steht aber woanders: Dann kommt er für diesen Einkauf hierher.
    const hierher = !!fuer && geplanterLaden(stand, artikelVon(stand, id), zusammen(da), jetzt) !== fuer;
    const ops = [...(hierher ? setzeLaden(stand, id, fuer, true, jetzt) : []), ...(neu === alt ? [] : bearbeite(stand, id, { notiz: neu }))];
    const vorher = (e) => ({ ...(hierher && { nurDiesmal: e.nurDiesmal ?? null, [`fehlt.${fuer}`]: e.fehlt?.[fuer] || 0 }), ...(neu !== alt && { notiz: e.notiz ?? '' }) });
    return { ops, zurueck: ops.length ? da.map(([k, e]) => ({ typ: 'update', sammlung: 'liste', id: k, daten: vorher(e) })) : [], id, schonDa: true, hierher };
  }
  const ops = [];
  if (!stand.artikel[id]) {
    const daten = { name: katalogArtikel(name)?.name || name };
    // Kennt die Liste den Namen nicht, zählt der Laden, in dessen Ansicht er eingetragen wird.
    if (!imKatalog(name).symbol && wo && wo !== 'alle') daten.stammladen = wo;
    ops.push({ typ: 'merge', sammlung: 'artikel', id, daten });
  } else if (mitgift(stand, id)) ops.push(merkeArtikel(stand, id, {}));
  const nurDiesmal = fuer && geplanterLaden(stand, artikelVon(anwenden(stand, ops), id), { fehlt: {} }, jetzt) !== fuer ? fuer : null;
  ops.push({ typ: 'set', sammlung: 'liste', id: neueId(), daten: { liste, artikel: id, nurDiesmal, fehlt: {}, notiz, dringend: false, angebot: false, wennspasst: false, von: ich, seit: jetzt } });
  return { ops, zurueck: ops.map((o) => ({ typ: 'delete', sammlung: o.sammlung, id: o.id })).reverse(), id, schonDa: false };
});

const loesche = (eintraege) => eintraege.map(([id]) => ({ typ: 'delete', sammlung: 'liste', id }));
const stelleHer = (eintraege) => eintraege.map(([id, daten]) => ({ typ: 'set', sammlung: 'liste', id, daten }));

export const abhaken = imOrt(function abhaken(stand, id, { ansicht: wo, jetzt, ich }) {
  const eintraege = eintraegeVon(stand, id);
  if (!eintraege.length) return null;
  const sicher = wo !== 'alle';
  const laden = sicher ? wo : geplanterLaden(stand, artikelVon(stand, id), zusammen(eintraege), jetzt);
  const kaufId = eintraege[0][0];
  return {
    ops: [...loesche(eintraege), { typ: 'set', sammlung: 'kaeufe', id: kaufId, daten: { liste: gehoert(eintraege[0][1]), artikel: id, laden, sicher, am: jetzt, von: ich } }],
    zurueck: [...stelleHer(eintraege), { typ: 'delete', sammlung: 'kaeufe', id: kaufId }],
  };
});

export const gibtsNicht = imOrt(function gibtsNicht(stand, id, { ansicht: wo, jetzt }) {
  const eintraege = eintraegeVon(stand, id);
  if (!eintraege.length) return null;
  const artikel = artikelVon(stand, id);
  const e = zusammen(eintraege);
  const geplant = geplanterLaden(stand, artikel, e, jetzt);
  const hier = wo === 'alle' ? geplant : wo;
  if (geplant === 'egal' || hier === 'andere' || hier === 'egal') return null;
  const neu = { ...e.fehlt, [hier]: jetzt };
  return {
    ops: eintraege.map(([k]) => ({ typ: 'update', sammlung: 'liste', id: k, daten: { [`fehlt.${hier}`]: jetzt } })),
    zurueck: eintraege.map(([k, alt]) => ({ typ: 'update', sammlung: 'liste', id: k, daten: { [`fehlt.${hier}`]: alt.fehlt?.[hier] || 0 } })),
    ziel: geplanterLaden(stand, artikel, { ...e, fehlt: neu }, jetzt),
  };
});

/** Laden von Hand. Hebt „fehlt“ für diesen Laden auf: Wer ihn wählt, meint ihn. */
export const setzeLaden = imOrt(function setzeLaden(stand, id, laden, nurDiesmal, jetzt) {
  const ops = eintraegeVon(stand, id).map(([k]) => ({ typ: 'update', sammlung: 'liste', id: k, daten: { nurDiesmal: nurDiesmal ? laden : null, [`fehlt.${laden}`]: 0 } }));
  if (!nurDiesmal) ops.push(merkeArtikel(stand, id, { stammladen: laden, lernenAb: jetzt }));
  return ops;
});

/** Stellt den Laden eines Artikels wieder so her, wie er in `vorher` stand. */
export const ladenWieVorher = imOrt(function ladenWieVorher(vorher, stand, id) {
  const a = vorher.artikel[id] || {};
  return [merkeArtikel(stand, id, { stammladen: a.stammladen ?? null, lernenAb: a.lernenAb ?? 0 }),
    ...eintraegeVon(stand, id).filter(([k]) => vorher.liste[k]).map(([k]) => ({ typ: 'update', sammlung: 'liste', id: k, daten: { nurDiesmal: vorher.liste[k].nurDiesmal ?? null, fehlt: vorher.liste[k].fehlt || {} } }))];
});

/** Schalter „Nur diesmal“ nach der Wahl umgelegt: Der gewählte Laden bleibt, seine Geltung ändert sich. `vorher` ist der Stammladen beim Öffnen. */
export const schalteNurDiesmal = imOrt(function schalteNurDiesmal(stand, id, an, vorher, jetzt) {
  const { stammladen } = artikelVon(stand, id);
  const nurJetzt = zusammen(eintraegeVon(stand, id)).nurDiesmal;
  if (!an) return nurJetzt ? setzeLaden(stand, id, nurJetzt, false, jetzt) : [];
  if (stammladen === vorher) return [];
  return [...setzeLaden(stand, id, stammladen, true, jetzt), merkeArtikel(stand, id, { stammladen: vorher })];
});

/**
 * Kachel von Hand verschoben. `reihe`: die Kennungen des Zielabschnitts in der neuen Reihenfolge, samt `id`. Der Platz hängt am Artikel
 * und gilt darum auch beim nächsten Einkauf. `laden` (Zuhause) oder `kategorie` (andere Listen) nennen den Zielabschnitt.
 */
export const verschiebe = imOrt(function verschiebe(stand, id, { reihe, laden, kategorie, liste = ZUHAUSE, jetzt }) {
  const nachId = new Map(kacheln(stand, jetzt).map((k) => [k.id, k])), k = nachId.get(id), ort = laden || liste;
  if (!k) return { ops: [], zurueck: [] };
  const alt = stand.artikel[id] || {}, eintraege = eintraegeVon(stand, id), ops = [], zurueck = [];
  if (laden && laden !== k.laden) {
    ops.push(...setzeLaden(stand, id, laden, false, jetzt));
    zurueck.push(merkeArtikel(stand, id, { stammladen: alt.stammladen ?? null, lernenAb: alt.lernenAb ?? 0 }),
      ...eintraege.map(([e, x]) => ({ typ: 'update', sammlung: 'liste', id: e, daten: { nurDiesmal: x.nurDiesmal ?? null, [`fehlt.${laden}`]: x.fehlt?.[laden] || 0 } })));
  }
  if (kategorie && kategorie !== k.kategorie) { ops.push(...setzeKategorie(stand, id, kategorie)); zurueck.push(merkeArtikel(stand, id, { kategorie: k.kategorie })); }
  // Dringendes steht vorn, „Wenn’s passt“ hinten. Zieht man es selbst woandershin, bleibt es dort.
  const da = (reihe || []).map((x) => nachId.get(x)).filter(Boolean), stelle = da.indexOf(k);
  if (stelle >= 0) {
    const seite = k.rand < 0 ? da.slice(0, stelle) : da.slice(stelle + 1), rand = seite.some((x) => x.rand !== k.rand) ? 0 : k.rand;
    if (k.rand !== rand) for (const [wohin, platziert] of [[ops, true], [zurueck, false]]) wohin.push(...eintraege.map(([e]) => ({ typ: 'update', sammlung: 'liste', id: e, daten: { platziert } })));
    const gleiche = da.filter((x) => x === k || x.rand === rand), i = gleiche.indexOf(k);
    const setze = (x, platz) => { ops.push(merkeArtikel(stand, x.id, { [`platz.${ort}`]: platz })); zurueck.push(merkeArtikel(stand, x.id, { [`platz.${ort}`]: x.platz?.[ort] ?? null })); };
    // Die Kategorie kann gerade gewechselt haben: Der eigene alte Platz zählt nicht, nur die Nachbarn.
    const davor = gleiche[i - 1] && platzVon(gleiche[i - 1], ort), danach = gleiche[i + 1] && platzVon(gleiche[i + 1], ort);
    const mitte = davor === undefined ? danach === undefined ? null : danach - 1 : danach === undefined ? davor + 1 : (davor + danach) / 2;
    if (mitte !== null && (davor === undefined || mitte > davor) && (danach === undefined || mitte < danach)) setze(k, mitte);
    else if (mitte !== null) gleiche.forEach((x, n) => setze(x, (davor ?? danach) + n)); // kein Platz mehr dazwischen: neu durchzählen
  }
  return { ops, zurueck };
});

/** Notiz, „Dringend“, „Angebot“ oder „Wenn's passt“. Bei doppelten Einträgen bekommen alle denselben Wert. */
export const bearbeite = imOrt(function bearbeite(stand, id, daten) {
  if (daten.angebot === false) daten = { ...daten, angebotAb: null };
  if (daten.angebotAb) daten = { ...daten, platziert: false };
  // Beides zugleich widerspricht sich: Das Neue gilt.
  if (daten.dringend) daten = { ...daten, wennspasst: false }; else if (daten.wennspasst) daten = { ...daten, dringend: false };
  // Neu dringend: wieder nach vorn. Neu „Wenn’s passt“: ans Ende.
  if (daten.dringend || daten.wennspasst) daten = { ...daten, platziert: false };
  return eintraegeVon(stand, id).map(([k]) => ({ typ: 'update', sammlung: 'liste', id: k, daten }));
});

const teileMenge = (notiz) => /^(\d+)(?:\s*[x×](?!\p{L})\s*|\s+|$)(?!(?:g|kg|ml|l|cm|m)(?!\p{L}))(.*)$/iu.exec(notiz.trim().replace(/\s+/g, ' '));
export const mengeVon = (notiz) => { const m = teileMenge(notiz); return m ? Number(m[1]) : null; };

const teile = (notiz) => { const m = teileMenge(notiz); return { menge: m ? Number(m[1]) : null, rest: (m ? m[2] : notiz.trim()).split(/,\s+/).filter(Boolean) }; };
export const hatDetail = (notiz, wort) => teile(notiz).rest.includes(wort);
/** Detail an- oder abwählen; die Menge vorn bleibt. */
export function mitDetail(notiz, wort) {
  const { menge, rest } = teile(notiz);
  const text = (rest.includes(wort) ? rest.filter((x) => x !== wort) : [...rest, wort]).join(', ');
  return menge === null ? text : text ? mitMenge(text, menge) : String(menge);
}

/** Schnellknöpfe 1, 2, 3: Menge vor die Notiz setzen, tauschen oder wegnehmen. „500 g“ bleibt eine Angabe. */
export function mitMenge(notiz, zahl) {
  const m = teileMenge(notiz);
  const text = m ? m[2] : notiz.trim().replace(/\s+/g, ' ');
  if (m && Number(m[1]) === zahl) return text;
  return !text ? String(zahl) : /^\d/.test(text) ? `${zahl} × ${text}` : `${zahl} ${text}`;
}

/** Symbol von Hand, '' zeigt den Anfangsbuchstaben. Hängt am Artikel und gilt darum auch beim nächsten Eintragen. */
export const setzeSymbol = imOrt((stand, id, symbol) => [merkeArtikel(stand, id, { symbol })]);

/**
 * Neuer Name, für alle Listen. Meint er denselben Artikel (Möhren, Karotten), ändert sich nur die Aufschrift.
 * Sonst ziehen die Einträge zum anderen Artikel um. Ein selbst angelegter (Tippfehler) verschwindet dabei samt seinem
 * Namen; einer aus der Artikelliste bleibt bestehen, damit „Milch“ nach „Barista-Milch“ noch Milch ist.
 */
export const benenneUm = imOrt(function benenneUm(stand, id, eingabe) {
  const name = String(eingabe).trim().replace(/\s+/g, ' ').slice(0, 60);
  const neu = artikelId(stand, name);
  if (!neu || name === artikelVon(stand, id).name) return { ops: [], id };
  if (neu === id) return { ops: [merkeArtikel(stand, id, { name })], id };
  const alt = stand.artikel[id] || {}, daten = { name };
  if (stand.artikel[neu]) daten.name = stand.artikel[neu].name;
  else {
    // Von Hand Eingestelltes zieht mit. Kennt die Liste den neuen Namen gar nicht, auch der Rest.
    const quelle = imKatalog(name).symbol ? alt : artikelVon(stand, id);
    for (const feld of ['symbol', 'kategorie', 'stammladen', 'lernenAb', 'platz']) if (quelle[feld]) daten[feld] = quelle[feld];
    if (alt.symbol === '') daten.symbol = '';
    if (typeof alt.merk === 'boolean') daten.merk = alt.merk;
  }
  const ops = [{ typ: 'merge', sammlung: 'artikel', id: neu, daten }];
  const ziehe = (sammlung) => Object.entries(stand[sammlung]).filter(([, x]) => x.artikel === id).map(([k]) => ({ typ: 'update', sammlung, id: k, daten: { artikel: neu } }));
  ops.push(...ziehe('liste'));
  if (!katalogArtikel(id)) ops.push(...ziehe('kaeufe'), { typ: 'delete', sammlung: 'artikel', id });
  return { ops, id: neu };
});

/** Erinnerung oder Einkauf. */
export const setzeMerk = imOrt((stand, id, merk) => [merkeArtikel(stand, id, { merk })]);
export const setzeKategorie = imOrt((stand, id, kategorie) => [merkeArtikel(stand, id, { kategorie })]);
export const vonDerListe = imOrt((stand, id) => loesche(eintraegeVon(stand, id)));
export const loescheArtikel = imOrt((stand, id) => [...vonDerListe(stand, id), { typ: 'delete', sammlung: 'artikel', id }]);

const neueste = (stand) => Object.values(stand.kaeufe).map((k) => (k.laden && !ladenwahl(stand).alle[k.laden] ? { ...k, laden: 'andere' } : k)).sort((a, b) => b.am - a.am);

/** Laden, nach dem gefragt werden soll: „künftig gleich bei …?“ */
export function lernfrage(stand, id) {
  const artikel = artikelVon(stand, id);
  if (artikel.stammladen === 'egal') return null;
  const [a, b] = neueste(stand).filter((k) => k.artikel === id && k.sicher && k.laden !== 'egal' && ladenwahl(stand).an.has(k.laden) && k.am > (artikel.lernenAb || 0));
  return a && b && a.laden === b.laden && a.laden !== artikel.stammladen ? a.laden : null;
}

export const lernantwort = imOrt((stand, id, laden, ja, jetzt) =>
  [merkeArtikel(stand, id, ja ? { stammladen: laden, lernenAb: jetzt } : { lernenAb: jetzt })]);
/** Was von diesem Artikel auf der Liste steht, zum Zurücklegen nach dem Herunternehmen. */
export const wiederDrauf = imOrt((stand, id) => stelleHer(eintraegeVon(stand, id)));

const letzterOrt = (stand, ich) => neueste(stand).find((x) => x.von === ich && x.laden !== 'andere' && x.laden !== 'egal');
/** Wo ich gerade einkaufe: der Laden meines letzten Abhakens, höchstens 45 Minuten her. */
export function standort(stand, ich, jetzt) {
  const k = letzterOrt(stand, ich);
  return k && jetzt - k.am < STANDORT_DAUER ? k.laden : null;
}
/** Welche Händler-App in „Alle“ oben steht: die von Hand gewählte (`wahl`: {laden, am}), bis ich danach etwas abhake oder die Zeit um ist. Sonst die des erkannten Ladens. */
export function appLaden(stand, ich, jetzt, wahl) {
  const gilt = wahl && jetzt - wahl.am < STANDORT_DAUER && !(letzterOrt(stand, ich)?.am > wahl.am);
  return gilt ? wahl.laden : standort(stand, ich, jetzt);
}

/** Nur die Artikel, ohne die Angaben vom letzten Mal: Die passen beim nächsten Einkauf meist nicht mehr. */
export function zuletzt(stand, anzahl = 24) {
  const aufListe = new Set(Object.values(stand.liste).map((e) => e.artikel));
  const letzte = new Map();
  for (const k of neueste(stand)) if (!letzte.has(k.artikel) && stand.artikel[k.artikel] && !aufListe.has(k.artikel)) letzte.set(k.artikel, k);
  return [...letzte].slice(0, anzahl).map(([id]) => ({ id, ...artikelVon(stand, id) }));
}

/** `laden`: nur, was dort geplant wäre. Dann zählt alles schon Gekaufte, auch wenn es noch nicht wieder fällig ist. */
export function vorschlaege(stand, jetzt, { anfang = true, laden = null } = {}) {
  const dort = (id) => !laden || artikelVon(stand, id).stammladen === laden;
  const aufListe = new Set(Object.values(stand.liste).map((e) => e.artikel));
  const zeiten = {};
  for (const k of neueste(stand)) (zeiten[k.artikel] ??= []).push(k.am);
  const kandidaten = Object.entries(zeiten).filter(([id]) => stand.artikel[id] && !aufListe.has(id) && dort(id)).map(([id, t]) => {
    const abstand = t.length >= 3 ? (t[0] - t.at(-1)) / (t.length - 1) : null;
    return { id, anzahl: t.length, her: jetzt - t[0], faellig: abstand !== null && jetzt - t[0] >= abstand, bekannt: abstand !== null };
  });
  // Wer einen bekannten Abstand hat und noch nicht dran ist, wird nicht vorgeschlagen; der Rest erst nach zwei Tagen.
  const passend = kandidaten.filter((k) => laden || k.faellig || (!k.bekannt && k.her > 2 * TAG)).sort((a, b) => b.faellig - a.faellig || b.anzahl - a.anzahl || b.her - a.her);
  const aus = passend.slice(0, VORSCHLAEGE).map((k) => { const { name, symbol } = artikelVon(stand, k.id); return { id: k.id, name, symbol }; });
  for (const name of anfang ? ANFANG : []) {
    const id = normalisiere(name);
    if (aus.length >= VORSCHLAEGE) break;
    if (!aufListe.has(id) && !zeiten[id] && dort(id)) aus.push({ id, name, symbol: imKatalog(name).symbol });
  }
  return aus;
}

/** Was in fast jedem Haushalt auf der Liste steht. Beim Tippen kommt es zuerst: „mil“ meint Milch, nicht Milka. */
const HAEUFIG = `Milch Brot Eier Butter Käse Joghurt Bananen Äpfel Tomaten Kartoffeln Zwiebeln Gurke Paprika Möhren Salat Nudeln Reis Mehl Zucker Salz Öl Kaffee Tee Wasser Bier Wein Saft Cola Hackfleisch Hähnchen Wurst Schinken Quark Sahne Toast Brötchen Toilettenpapier Küchenrolle Spülmittel Waschmittel Müllbeutel
  Zahnpasta Shampoo Duschgel Seife Deo Taschentücher Hafermilch Haferflocken Müsli Schokolade Chips Kekse Eis Pizza Pommes Spaghetti Zitronen Knoblauch Ingwer Avocado Brokkoli Zucchini Champignons Spinat Erdbeeren Trauben Orangen Birnen Mandarinen Beeren Tofu Hummus Feta Mozzarella Parmesan Frischkäse Margarine Aufschnitt Salami Lachs Fisch
  Honig Marmelade Ketchup Senf Mayo Essig Olivenöl Pfeffer Brühe Linsen Kichererbsen Mais Nüsse Mandeln Sekt Orangensaft Apfelsaft Windeln Batterien Backpapier Alufolie Frischhaltefolie Gefrierbeutel Spülmaschinentabs Weichspüler Schwämme Kerzen Zahnbürsten Pflaster Katzenfutter Hundefutter Blumen Gummibärchen Kokosmilch Tomatenmark Kakao Basilikum Petersilie
  Karotten Klopapier Obst Gemüse Suppe Soße Steak Speck Schnitzel Rucola Pesto Skyr Hefe Backpulver Zimt Cornflakes Rosinen Reiniger Creme Tampons Binden Rasierer Limo Döner Hack Pasta Mülltüten Weintrauben Mineralwasser Küchenpapier Glühbirnen Schnuller Geschenkpapier Socken`.split(/\s+/);
const SUCHLISTE = (() => {
  const rang = new Map(HAEUFIG.map((n, i) => [normalisiere(n), i])), wie = (n) => { const id = normalisiere(n); return id.endsWith('sosse') ? [id, id.replace(/sosse$/, 'sauce')] : [id]; };
  return KATALOG.map((a) => { const id = normalisiere(a.name); return { id, name: a.name, symbol: a.symbol, formen: wie(a.name), auch: a.auch.map((n) => ({ n, formen: wie(n), rang: rang.get(normalisiere(n)) ?? 999, selbst: gleichesWort(normalisiere(n), id) })), rang: rang.get(id) ?? 999 }; });
})();
const SUCHTAFEL = new Map(SUCHLISTE.map((a) => [a.id, a]));

export function suche(stand, text, anzahl = 8) {
  const q = normalisiere(text);
  if (!q) return [];
  const gemeint = artikelId(stand, text), kennt = new Set(Object.keys(stand.artikel));
  const passt = (formen) => Math.min(...formen.map((id) => (id === q ? -1 : id.startsWith(q) ? 0 : id.includes(`-${q}`) ? 1 : id.includes(q) ? 2 : 9)));
  // Trifft nur ein anderer Name („Karotten“), steht er dabei. Bei Einzahl und Mehrzahl versteht sich das von selbst.
  const bewerte = (id, name, eigen) => {
    const l = SUCHTAFEL.get(id), wert = Math.max(0, passt([id, ...(l?.formen || []), ...(eigen ? [normalisiere(name)] : [])]));
    if (wert < 9) return { id, name, eigen, wert, rang: l?.rang ?? 999 };
    const andere = (l?.auch || []).map((x) => ({ ...x, wert: passt(x.formen) })).filter((x) => x.wert < 9).sort((a, b) => a.wert - b.wert || a.rang - b.rang)[0];
    if (andere) return { id, name, eigen, wert: Math.max(0, andere.wert), rang: andere.rang, ...(!andere.selbst && { auch: andere.n }) };
    return id === gemeint ? { id, name, eigen, wert, rang: 0 } : eigen && !l && vertippt(q, id) ? { id, name, eigen, wert: 5, rang: 999 } : null; // „Omas Kuhcen“
  };
  const treffer = [...[...kennt].map((id) => bewerte(id, stand.artikel[id].name || katalogArtikel(id)?.name || id, true)), ...SUCHLISTE.filter((a) => !kennt.has(a.id)).map((a) => bewerte(a.id, a.name, false))];
  const sicher = treffer.filter(Boolean)
    .sort((a, b) => (a.id !== gemeint) - (b.id !== gemeint) || b.eigen - a.eigen || a.wert - b.wert || a.rang - b.rang || !!a.auch - !!b.auch || a.name.length - b.name.length);
  return (kennt.has(gemeint) || SUCHTAFEL.has(gemeint) ? sicher : mitGeratenem(sicher, q, text, kennt))
    .slice(0, anzahl).map(({ wert, rang, ...a }) => ({ ...a, symbol: a.eigen ? artikelVon(stand, a.id).symbol : SUCHTAFEL.get(a.id).symbol }));
}

/** So heißt nichts: Dann kommen Tippfehler dazu und was mit einer Umschreibung gemeint sein könnte. Was genau so anfängt, bleibt vorn. */
function mitGeratenem(sicher, q, text, kennt) {
  const als = (a) => { const id = normalisiere(a.name); return { id, name: a.name, eigen: kennt.has(id), rang: SUCHTAFEL.get(id)?.rang ?? 999 }; };
  const nah = aehnlicheArtikel(q).map((x) => ({ ...als(x.ziel), nah: x.wert, halb: x.halb })).map((x) => ({ ...x, nah: x.nah - (x.rang < 999 ? 0.25 : 0) - (x.eigen ? 0.25 : 0) })).sort((a, b) => a.halb - b.halb || a.nah - b.nah);
  const ganz = nah.filter((x) => !x.halb && x.nah <= nah[0].nah + 0.7).slice(0, 4), halb = nah.filter((x) => x.halb).slice(0, 3), fast = q.length >= 8 && ganz[0]?.nah <= 1 ? ganz : [];
  const vorn = sicher.filter((x) => x.wert < 2), gemeint = q.length > 3 ? gemeinteArtikel(text).map(als) : [];
  const reihe = [...vorn, ...fast, ...gemeint, ...ganz, ...sicher, ...(ganz.length ? [] : halb)], da = new Set();
  return reihe.filter((x) => !da.has(x.id) && da.add(x.id)).map(({ nah: _, halb: __, ...x }) => x);
}
/** Höchstens `grenze` Buchstaben falsch, zu viel, zu wenig oder mit dem Nachbarn vertauscht? */
function aehnlich(a, b, grenze) {
  if (Math.abs(a.length - b.length) > grenze) return false;
  const z = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) z[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    z[i][j] = Math.min(z[i - 1][j] + 1, z[i][j - 1] + 1, z[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) z[i][j] = Math.min(z[i][j], z[i - 2][j - 2] + 1);
  }
  return z[a.length][b.length] <= grenze;
}
const vertippt = (q, id) => q.length >= 5 && aehnlich(q, id, q.length >= 9 ? 2 : 1);

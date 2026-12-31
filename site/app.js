// Kauyo: Oberfläche. Zeichnet den Stand und schickt Änderungen an den Speicher. Texte immer als Text, nie als HTML.
import { APPS } from './laeden.js';
import { KATEGORIEN, KATEGORIEZEICHEN, SYMBOLE, symbolName, imKatalog, katalogArtikel, emojiAus, normalisiere, detailsVon, listenZeichen, LISTENSYMBOLE } from './katalog.js';
import { BILDER, bildAdresse, istBild } from './bilder.js';
import * as L from './logic.js';
import { lokalerSpeicher } from './speicher.js';
import { beispiel } from './beispiel.js';
import { abgleichSpeicher } from './abgleich.js';
import { FIREBASE, KURZBEFEHL } from './zugang.js';
import { starteBriefkasten } from './briefkasten.js';
import { logo } from './logo.js';
import { auge } from './auge.js';
import { ERSTER, codeText, liesCode, mitgliederVon, ersteMitglieder, namenVon, anleitung, einladungslink, codeAusLink, fehlerText, EINLADEWEG, WEITERGEBEN_HOECHSTENS } from './haushalt.js';
import { aufnahme, gleite, kurve } from './gleiten.js';
import { kannTreiben, treibe } from './antrieb.js';
import { wacheFassung } from './fassung.js';
import { frischeAuf, nachgabe, SCHWELLE } from './auffrischen.js';
import { leitungswache } from './leitung.js';
import { hebeAn, zieht, sortiereReihe } from './ziehen.js';
import { wacheWischen } from './wischen.js';
import { rolleSelbst, zieheHerunter, unterwegs } from './rollen.js';
import { sammelbuch, wortversand, wortFuer } from './woerter.js';
import { NEUES, NEUESTE, gibtNeues } from './neues.js';
import { alleTitel } from './alle.js';
import { ARTEN, LAENGE, geraetText, liesEntwurf, alsText } from './rueckmeldung.js';
import { nutzbuch, nutzversand, geraeteArt } from './nutzung.js';
import { ZEITEN, zeitraum, nachbar, bericht, berichtText, dauerText } from './nutzungsbild.js';
import { protokollbuch, versand, knopfName, grenze, tagVon } from './protokoll.js';

const RUECKGAENGIG_MS = 5000, FRAGE_MS = 20e3, LANG_MS = 430, RUHE_MS = 700, HAKEN_MS = 340, REAKTION_MS = 200, KLICK_MS = 120;
const $ = (id) => document.getElementById(id);
const merke = {
  lies(k) { try { return localStorage.getItem(`einkauf-${k}`); } catch { return null; } },
  setze(k, v) { try { localStorage.setItem(`einkauf-${k}`, v); } catch { /* gesperrt: gilt nur bis zum Schließen */ } },
  /** Alles von der letzten Person. Nur Eigenheiten des Geräts bleiben und wer das Mitschreiben ausgeschaltet hat. */
  vergiss() { try { for (const k of Object.keys(localStorage)) if (k.startsWith('einkauf-') && k !== 'einkauf-tastatur' && !(k === 'einkauf-protokoll-aus' && localStorage.getItem(k))) localStorage.removeItem(k); } catch { /* gesperrt */ } },
};
const gesperrt = { getItem() { throw new Error('kein Speicher'); }, setItem() { throw new Error('kein Speicher'); } };
let ablage = gesperrt;
try { ablage = window.localStorage; } catch { /* gesperrt */ }

// Nur zum Entwickeln: ?emulator auf diesem Rechner spricht mit einer Test-Datenbank statt mit der echten.
const emulator = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('emulator') ? location.hostname : null;
const zugang = emulator ? { apiKey: 'demo', projectId: 'demo-einkauf' } : FIREBASE;
/** Nur ohne Abgleich: ?neu beginnt wie ein neuer Haushalt, leer und allein. */
const probe = !zugang && new URLSearchParams(location.search).has('neu');
const speicher = zugang ? abgleichSpeicher({ ablage }) : lokalerSpeicher({ ablage, start: () => (probe ? { artikel: {}, liste: {}, kaeufe: {}, listen: {} } : beispiel(Date.now())) });
/** Wie viele hier zusammen einkaufen. Wer allein ist, wird geduzt; sobald jemand dazukommt, heißt es „ihr“. */
const personen = () => (!zugang ? (probe ? 1 : 2) : haushalt === ERSTER ? 2 : Math.max(1, mitglieder().length));
const jeNach = (ihr, du) => (personen() > 1 ? ihr : du), euchAlle = () => (personen() === 2 ? 'euch beide' : 'euch alle');
let ich = merke.lies('ich') || (zugang ? null : 'cedrik');
/** Der Haushalt dieses Geräts: ERSTER oder eine Kennung. Geräte von vor den Konten kennen den Merker gar nicht (null, nicht leer), sie gehören alle zum ersten. */
let haushalt = merke.lies('haushalt') || (zugang && merke.lies('haushalt') === null && ich ? ERSTER : null), haushaltDaten = null;
try { haushaltDaten = JSON.parse(merke.lies('mitglieder')); } catch { /* unlesbar: kommt gleich vom Server */ }
const mitglieder = () => (haushalt === ERSTER ? ersteMitglieder(L.anzeigenamen(speicher.stand()), ich) : mitgliederVon(haushaltDaten));
const meinName = () => mitglieder().find((m) => m.uid === ich)?.name || firebase.name();
/** 'ja', 'nein', 'offen' (Firebase hat noch nicht geantwortet), 'haushalt' (angemeldet, aber noch ohne) oder 'stoerung' (kein Netz beim ersten Mal). Wer schon angemeldet war, sieht die Liste sofort. */
let anmeldung = !zugang || (merke.lies('angemeldet') && haushalt) ? 'ja' : 'offen', firebase = null, ohneNetz = false, neuerName = '', frischAngemeldet = false;
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
/** Was wird benutzt, was korrigiert, was hakt? Nur für die eigene Auswertung (protokoll.js). */
const buch = protokollbuch({ ablage, wer: () => ich, neueId, vorgabe: () => !zugang || haushalt === ERSTER, art: navigator.standalone || matchMedia('(display-mode: standalone)').matches ? 'app' : 'browser' });
/** Auf privaten Listen steht im Protokoll nur, dass etwas benutzt wurde, nie was: Das Protokoll liegt im Haushalt, dort könnten es die anderen lesen. */
const GENANNT = ['zurueck', 'lernfrage', 'laden', 'unbekannt', 'symbol', 'umbenannt'], notiereAlles = buch.notiere;
/** Zählt für die Seite „Nutzung“ des Betreibers, nur mit Erlaubnis und nur Summen (nutzung.js). Beim Entwickeln mit der echten Datenbank nie. */
let meineFassung = '';
const nutzung = nutzbuch({ ablage, gilt: !!zugang && (!!emulator || location.protocol === 'https:'), art: geraeteArt(navigator.userAgent, navigator.maxTouchPoints), wo: navigator.standalone || matchMedia('(display-mode: standalone)').matches ? 'app' : 'browser', fassung: () => meineFassung });
(globalThis.caches?.keys() || Promise.resolve([])).then((alle) => { meineFassung = alle.map((k) => /^einkauf-([0-9a-f]{12})$/.exec(k)?.[1]).find(Boolean) || ''; }).catch(() => {}).then(() => { if (!document.hidden) nutzung.komm(); });
buch.notiere = (was, mehr) => { nutzung.zaehle(was, mehr); notiereAlles(was, privatHier() && GENANNT.includes(was) ? undefined : mehr); };
/** Wörter, für die ein Bild fehlt: gemeldet wird nur mit Erlaubnis (woerter.js). */
const fehlbuch = sammelbuch({ ablage });
// Wer Kauyo auf diesem Gerät gerade erst kennenlernt, für den ist nichts „neu“.
if (zugang ? !merke.lies('angemeldet') : probe) merke.setze('neues', String(NEUESTE));
let geregt = 0;
for (const art of ['pointerdown', 'keydown', 'scroll']) addEventListener(art, () => { if (Date.now() - geregt > 5e3) { geregt = Date.now(); nutzung.regung(); } }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) nutzung.regung(); else nutzung.komm(); });
document.addEventListener('click', (e) => { const n = knopfName(e.target.closest?.('[data-f]')?.dataset.f); if (n) buch.notiere(n); });
for (const art of ['error', 'unhandledrejection']) addEventListener(art, (e) => {
  const f = e.reason ?? e.error; if (!f && !e.message) return;
  buch.notiere('fehler', { text: String(f?.message || f || e.message).slice(0, 200), wo: String(f?.stack || `${e.filename}:${e.lineno}`).split('\n').find((z) => /\.js/.test(z))?.trim().slice(0, 160) || '' });
});
let laden = merke.lies('ansicht') || 'alle'; // Gibt es ihn nicht mehr, merkt das zeichne(), sobald die Liste da ist
let listeId = merke.lies('liste') || L.ZUHAUSE;
/** „Alle“ nach Läden gruppiert oder in einer Reihe. Gilt nur auf diesem Gerät. */
let gruppiert = merke.lies('gruppiert') !== 'nein';
/** Von Hand gewählte Händler-App für den Knopf in „Alle“: {laden, am}. */
let appWahl = null;
try { appWahl = JSON.parse(merke.lies('app')); } catch { /* unlesbar: nichts gewählt */ }
if (!APPS[appWahl?.laden]) appWahl = null;
/** Farbtöne für weitere Listen, der Reihe nach. */
/** Farben der Listen. Die Reihenfolge ist gespeichert (`farbe` ist die Stelle), darum nur hinten ergänzen. Der erste Ton gehört anfangs „Zuhause“. */
const TOENE = [160, 256, 85, 305, 200, 24, 125, 340], FARBNAMEN = ['Grün', 'Blau', 'Gold', 'Lila', 'Türkis', 'Rot', 'Hellgrün', 'Pink'];
const tonVon = (l) => TOENE[l.farbe % TOENE.length];
let falteOffen = false, anker = null, frage = null, meldungen = [], uhr = 0, blattId = null, blattVorher = null, blattRuht = false, blattSichere = null, nurDiesmal = false, benennt = false, blattOhne = false, alleLetzten = false, betreten = null, wortfrage = null, hattePlan = false, merkOffen = false;
// Mit „weitere“ sind es drei volle Reihen.
const LETZTE = 11,
  NEUANFANG_MS = 4 * 3600e3;

/* ---------- Schriftgröße des iPhones ---------- */
if ('standalone' in navigator && CSS.supports('font', '-apple-system-body')) {
  const probe = document.createElement('span'); probe.style.cssText = 'font: -apple-system-body; position: absolute; visibility: hidden';
  const messe = () => { document.body.append(probe); const f = parseFloat(getComputedStyle(probe).fontSize) / 17; probe.remove(); const g = Math.min(1.6, Math.max(1, f)), html = document.documentElement; html.style.setProperty('--lese', g.toFixed(3)); html.style.setProperty('--titelgroesse', (1 + (g - 1) * 0.4).toFixed(3)); html.classList.toggle('gross', g >= 1.25); };
  messe(); document.addEventListener('visibilitychange', () => { if (!document.hidden) messe(); });
}

/* ---------- Eindrücken ---------- */
// Mit dem Finger sinkt eine Taste erst ein, wenn er kurz liegen bleibt. Wer rollt oder wischt, berührt die Kacheln nur. Ein kurzer Tipp drückt sie beim Loslassen. Die Maus drückt sofort, das macht die CSS.
{
  const TASTE = '.haupt, .hierhin, .chip, .karte, .falte summary, .rund, .haendler, .laden, .plus, .rundvoll, .fehlt, .fertig, .unten button, .einst a, .zeile, .brauche, .merkkopf, .bald', DRUCK_MS = 110;
  let taste = null, uhrDruck = 0, von = null;
  const auf = () => { clearTimeout(uhrDruck); taste?.classList.remove('druck'); taste = null; };
  document.addEventListener('pointerdown', (e) => {
    auf();
    if (e.pointerType !== 'touch' || Date.now() - letzterScroll < 150) return;
    taste = e.target.closest?.(TASTE); von = e;
    if (taste) uhrDruck = setTimeout(() => taste?.classList.add('druck'), DRUCK_MS);
  }, true);
  document.addEventListener('pointermove', (e) => { if (taste && e.pointerId === von.pointerId && Math.hypot(e.clientX - von.clientX, e.clientY - von.clientY) > 8) auf(); }, true);
  document.addEventListener('pointerup', () => { if (!taste) return; clearTimeout(uhrDruck); taste.classList.add('druck'); uhrDruck = setTimeout(auf, 90); }, true);
  for (const art of ['pointercancel', 'scroll']) document.addEventListener(art, auf, true);
}

/* ---------- Ansage ---------- */
const ansage = document.createElement('p'); ansage.className = 'vl'; ansage.setAttribute('role', 'status');
let ansageUhr = 0;
function sage(text) {
  const wo = document.querySelector('dialog[open]') || document.body;
  if (ansage.parentNode !== wo) wo.append(ansage);
  ansage.textContent = ''; clearTimeout(ansageUhr);
  ansageUhr = setTimeout(() => { const da = document.querySelector('dialog[open]') || document.body; if (ansage.parentNode !== da) da.append(ansage); ansage.textContent = text; }, 120);
}
document.body.append(ansage);
// Die Rückfrage vor dem Löschen steht nur auf dem Knopf selbst: Auch sie wird vorgelesen.
document.addEventListener('click', (e) => { const k = e.target.closest?.('button'); if (k) setTimeout(() => { if (k.isConnected && /^Wirklich /.test(k.textContent)) sage(k.textContent); }); });

/* ---------- Bausteine ---------- */
function h(tag, eig = {}, ...kinder) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(eig)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'open') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kinder.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
const PFADE = {
  kreuz: 'M7 7l10 10M17 7L7 17',
  plus: 'M12 5v14M5 12h14', pfeil: 'M9 5l7 7-7 7', zu: 'M6 6l12 12M18 6L6 18',
  qr: 'M4.500 4.500h5.500v5.500h-5.500zM14 4.500h5.500v5.500h-5.500zM4.500 14h5.500v5.500h-5.500zM14 14v.010M19.500 14v.010M16.750 16.750v.010M14 19.500v.010M19.500 19.500v.010',
  hoch: 'M6 14.500l6-6 6 6', links: 'M14.500 6l-6 6 6 6', haken: 'M5.500 12.500l4.300 4.300 8.700-9.600', runter: 'M6 9.500l6 6 6-6', stift: 'M4.500 19.500l1-4.200L16.300 4.500l3.200 3.200L8.700 18.500zM13.800 7l3.200 3.200',
  schloss: 'M6.500 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11',
  regler: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
  dringend: 'M12 5.200v8.400M12 18.300v.1', angebot: 'M17.500 6.500l-11 11M9.900 8a1.900 1.900 0 1 1-3.800 0a1.900 1.900 0 1 1 3.800 0M17.900 16a1.900 1.900 0 1 1-3.800 0a1.900 1.900 0 1 1 3.800 0',
};
function zeichen(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  const p = document.createElementNS(svg.namespaceURI, 'path');
  p.setAttribute('d', PFADE[name]); svg.append(p);
  return svg;
}
/** Inhalt austauschen und den Fokus (Tastatur, VoiceOver) auf demselben Knopf lassen. */
function ersetze(el, ...teile) {
  const a = el.contains(document.activeElement) ? document.activeElement : null, alle = a ? [...el.querySelectorAll('[data-f]')] : [], i = alle.indexOf(a);
  const folge = i < 0 ? [] : [...alle.slice(i), ...alle.slice(0, i).reverse()].map((x) => x.dataset.f);
  el.replaceChildren(...teile.filter(Boolean));
  if (a) (folge.map((f) => el.querySelector(`[data-f="${CSS.escape(f)}"]`)).find(Boolean) || el.querySelector('h2[tabindex]'))?.focus({ preventScroll: true });
}
/** Emoji als Text oder ein eigenes Bild. Kennt diese Version ein Bild noch nicht, bleibt der Anfangsbuchstabe. */
const symbolTeil = (symbol) => { const adresse = bildAdresse(symbol); return adresse ? h('img', { src: adresse, alt: '', draggable: 'false' }) : istBild(symbol) ? '' : symbol; };
const bild = (a) => (symbolTeil(a.symbol || '') ? h('span', { class: 'bild', 'aria-hidden': 'true' }, symbolTeil(a.symbol)) : h('span', { class: 'bild buchstabe', 'aria-hidden': 'true' }, [...a.name][0].toUpperCase()));
/** Lange Wörter an der richtigen Stelle trennen: „Toiletten-papier“ statt „Toilettenpa-pier“. Nur für die Anzeige, und nur wenn der erste Teil in eine Zeile passt. */
const trenne = (name) => name.replace(/(?<=(?:^|[\s-])\p{L}{3,11})(?=(tabletten|papier|kartoffeln|zwiebeln|drink|adapter|melone|beeren|tomaten|erbsen|bohnen|schnetzel|soße|gurken|pulver|schoten|brühe|zucker|sellerie|seitlinge|creme|entferner|tücher|klingen|spülung|kümmel|stäbchen|raspeln|blumenöl|blumenkerne|dicksaft|platten)$)/u, '\u00AD');
const imPlatz = (a) => h('span', { class: 'platz' }, bild(a));
const nameVon = (name) => { const t = trenne(name); return h('span', { class: t === name ? 'name' : 'name getrennt' }, t); };
const zuhause = () => listeId === L.ZUHAUSE;
const privatHier = () => L.istPrivat(speicher.stand(), listeId);
/** Auf einer privaten Liste heißt es „ich“, auch wenn der Haushalt größer ist. */
const jeHier = (ihr, du) => (privatHier() ? du : jeNach(ihr, du));
/** Gibt es den privaten Bereich? Einmal vom Server bestätigt, gilt das auch ohne Netz. */
const kannPrivat = () => { if (!zugang) return true; const p = speicher.status().privat; if (p !== null) merke.setze('privat', p ? 'ja' : ''); return p ?? merke.lies('privat') === 'ja'; };
const hatPrivates = () => L.listen(speicher.stand()).some((l) => l.privat);
/** „Laura“ oder „Mia und Ben“: alle außer mir. */
const dieAnderen = () => { const n = mitglieder().filter((m) => m.uid !== ich).map((m) => m.name); return !zugang ? 'Laura' : n.length < 2 ? n[0] || '' : `${n.slice(0, -1).join(', ')} und ${n.at(-1)}`; };
/** Selbst Eingetragenes, das die Artikelliste nicht kennt. Nur dort lohnt die Frage, ob es ein Einkauf ist. */
const eigen = (k) => !katalogArtikel(k.name);
let verloren = null;
/** Der Stand, beschränkt auf die offene Liste. Löscht jemand sie, geht es zu Hause weiter. */
function sicht() {
  const gibt = (id) => id === L.ZUHAUSE || L.istPrivat(speicher.stand(), id) || !!speicher.stand().listen[id];
  if (!gibt(listeId)) {
    // Beim Umstellen auf einem anderen Gerät ist sie nur kurz weg: Taucht sie gleich wieder auf, geht es dort weiter.
    verloren = { id: listeId, bis: Date.now() + 6000 }; listeId = L.ZUHAUSE;
    // Was gerade getippt wird, gehörte zu ihr. Es darf nicht stattdessen zu Hause landen.
    blattSichere = null; benennt = false; frage = wortfrage = null; meldungen = []; ladenWechsel = null;
    queueMicrotask(() => { if ($('eingabe').open) { $('eingabe').close(); } if ($('blatt').open) schliesseBlatt(); });
  } else if (verloren && zuhause() && Date.now() < verloren.bis && gibt(verloren.id)) { listeId = verloren.id; verloren = null; }
  return L.nurListe(speicher.stand(), listeId);
}
/** Selbst gewählt, sonst passend zum Namen. */
const zeichenVon = (l) => l.symbol ?? listenZeichen(l.name);
const dieseListe = () => L.listen(speicher.stand()).find((l) => l.id === listeId);
const ladenVon = (l) => { const { alle } = L.ladenwahl(speicher.stand()); return alle[l] || alle.andere; }, ladenName = (l) => ladenVon(l).name;
const beiLaden = (l) => ladenVon(l).bei || `bei ${ladenVon(l).name}`;
/** Eigene Läden bringen ihren Farbton mit. Die festen stehen in app.css. */
let eigeneTon = '';
function faerbeLaeden() {
  const css = Object.entries(L.ladenwahl(speicher.stand()).alle).filter(([, l]) => l.eigen).map(([id, l]) => `[data-laden="${CSS.escape(id)}"]{--h:${Number(l.ton) || 0}}`).join('');
  if (css === eigeneTon) return;
  eigeneTon = css; ($('eigene-toene') || document.head.appendChild(h('style', { id: 'eigene-toene' }))).textContent = css;
}

/* ---------- Hauptansicht ---------- */
// Nichts darf unter dem Finger wegrutschen: Solange einer drückt, wird nicht neu gezeichnet. Nach dem Abhaken bleibt
// an der Stelle kurz eine Lücke, damit der nächste schnelle Tipp die Kachel trifft, die man gesehen hat.
const finger = new Set(), gedrueckt = new Set();
// Rückt gerade etwas nach, galt ein Tipp noch dem Bild davor: So schnell sieht niemand um. `gemeint` ist dann die Kachel, die eben noch dort
// stand, oder '' für die Lücke. Sonst null.
let gerutscht = null, gemeint = null;
const eben = (e) => { for (const [s, r] of gerutscht.orte) if (s.startsWith('k-') && e.clientX >= r.x && e.clientX <= r.x + r.b && e.clientY >= r.y && e.clientY <= r.y + r.h) return s.slice(2); return ''; };
let gezeigt = '', wartet = false, blattWartet = false, ruheBis = 0, ruheUhr = 0;
document.addEventListener('pointerdown', (e) => {
  if (e.isPrimary) { finger.clear(); gedrueckt.clear(); }
  finger.add(e.pointerId);
  gedrueckt.add(e.target.closest?.('[data-kachel]')?.dataset.kachel ?? '');
  gemeint = gerutscht && e.timeStamp < gerutscht.bis ? eben(e) : null;
}, true);
function losgelassen(id) {
  finger.delete(id);
  if (finger.size || zieht()) return;
  gedrueckt.clear(); gemeint = null;
  if (wartet) zeichne();
  if (blattWartet) zeichneBlatt();
}
for (const art of ['pointerup', 'pointercancel']) document.addEventListener(art, (e) => setTimeout(losgelassen, KLICK_MS, e.pointerId), true);
// Lange drücken öffnet ein Blatt unter dem Finger. Das Loslassen gehört noch zur Kachel (e.target) und darf im Blatt nichts treffen:
// Sonst springt bei Kacheln der ersten Reihe die Tastatur auf, weil dort das Textfeld erscheint.
// Auch weiterschieben darf der Finger dann nichts: Die Liste dahinter bleibt stehen.
for (const art of ['touchend', 'touchmove']) document.addEventListener(art, (e) => { if (e.cancelable && document.querySelector('dialog[open]') && (!e.target.closest?.('dialog') || e.target.closest('[hidden]'))) e.preventDefault(); }, { passive: false });
// Bei schnellen Tipps nacheinander meldet das iPhone keinen Klick, nur „Finger hoch“. Darum hakt bei Berührung schon das
// Loslassen ab. Kommt der Klick doch noch, wird er verschluckt: Er könnte sonst die neue Meldung an derselben Stelle treffen.
let letzterScroll = 0, erledigt = null, ruhtBis = 0; // ruhtBis: Während die Tastatur wegklappt, rutscht die Liste noch
const nah = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 12, nahe = (a, e) => Math.hypot(a.x - e.clientX, a.y - e.clientY) < 6;
document.addEventListener('scroll', (e) => { if (e.target.className !== 'antrieb') letzterScroll = Date.now(); }, { capture: true, passive: true });
document.addEventListener('click', (e) => {
  finger.clear();
  const doppelt = erledigt && Date.now() - erledigt.am < 500 && nah(erledigt, { x: e.clientX, y: e.clientY });
  erledigt = null;
  if (doppelt) { e.preventDefault(); e.stopPropagation(); }
}, true);
/** Gehört dieser Klick zu einer anderen Kachel als der, die gedrückt wurde? */
const danebengerutscht = (id) => gedrueckt.size > 0 && !gedrueckt.has(id);

/** Die Frist läuft erst, wenn das neue Bild wirklich zu sehen ist: Auf einem beschäftigten Gerät kommt es später. */
function merkeOrte(orte) {
  const g = gerutscht = { orte, bis: performance.now() + 1000 };
  requestAnimationFrame(() => requestAnimationFrame(() => { g.bis = performance.now() + REAKTION_MS; }));
}

function zeichne() {
  if (finger.size || zieht() || wischen.unterwegs()) { wartet = true; return; }
  wartet = false;
  if (anmeldung !== 'ja') return zeichneAnmeldung();
  if (!ich) return zeichneName();
  if ((zugang ? haushalt !== ERSTER && speicher.status().geladen : probe) && L.brauchtStart(speicher.stand())) { if (!$('liste').querySelector('.start.fragen')) zeichneStartfragen(); return; }
  for (const id of ['kopf', 'leiste', 'meldungen']) $(id).hidden = false;
  const stand = sicht(), jetzt = Date.now(), geladen = !zugang || speicher.status().geladen;
  if (geladen && laden !== 'alle' && !L.ladenwahl(stand).an.has(laden)) stelleUm('alle');
  faerbeLaeden();
  clearTimeout(ruheUhr);
  if (jetzt < ruheBis) ruheUhr = setTimeout(zeichne, ruheBis - jetzt);
  else {
    faerbe(zuhause() ? 'alle' : 'liste', tonVon(dieseListe()));
    // Ein anderer Laden oder eine andere Liste ist sofort da. Ändert sich nur der Inhalt, gleitet er an seinen Platz.
    wischen.ordne(seiten(stand, jetzt), laden);
    const ansicht = `${listeId} ${laden}`, vorher = ansicht === gezeigt ? aufnahme() : null;
    const warVoll = !!$('liste').querySelector('.gruppe');
    zeichneKopf(stand, jetzt); zeichneListe(stand, jetzt);
    if (vorher) { gleite(vorher); merkeOrte(vorher.orte); if (warVoll) feiere(); }
    gezeigt = ansicht;
  }
  zeichneLeiste(stand, jetzt); zeichneMeldungen(); zeichneDaneben(stand);
}
/** Am großen Bildschirm steht daneben, was auf dem Handy ein Blatt oder weiter unten ist: links die Listen, rechts der Vorrat. */
const breit = matchMedia('(min-width: 900px)');
function zeichneDaneben(stand) {
  $('links').hidden = $('rechts').hidden = !breit.matches;
  if (!breit.matches) return $('rechts').replaceChildren();
  if (!$('links').firstChild) $('links').append(h('h2', {}, 'Meine Listen'), h('div'), listenFeld('Neue Liste'));
  ersetze($('links').children[1], listenKarten((id) => { zeigeListe(id, true); oeffneBlatt(); }));
  const stelle = $('rechts').scrollTop; ersetze($('rechts'), ...vorrat(stand, true)); $('rechts').scrollTop = stelle;
}
breit.addEventListener('change', () => zeichne());
// Mit einer Tastatur tippt man einfach los: Der erste Buchstabe landet schon im Feld.
document.addEventListener('keydown', (e) => {
  if (!breit.matches || $('leiste').hidden || e.metaKey || e.ctrlKey || e.altKey || !/^[\p{L}\d]$/u.test(e.key) || document.querySelector('dialog[open]') || e.target.closest('input, select, textarea')) return;
  zeigeEingabe();
});

/** Die letzte Kachel ist gerade weg: Der Gruß federt herein. Nicht per CSS, sonst liefe es bei jedem Neuzeichnen. */
function feiere() {
  const el = $('liste').querySelector(':scope > .leer');
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.querySelector('.bild')?.animate([{ transform: 'scale(.3) rotate(-14deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: kurve('--schwung'), fill: 'backwards' });
  el.querySelector('.gross').animate([{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, delay: 140, easing: kurve(), fill: 'backwards' });
}

/** Kacheln sind quadratisch. Braucht der Name zwei Zeilen, bleibt für die Details nur eine. */
function messeNamen() {
  const namen = [...document.querySelectorAll('.seite .kachel .name:has(~ .notiz)')], hoch = namen.map((el) => el.offsetHeight > 28);
  namen.forEach((el, i) => el.classList.toggle('zweizeilig', hoch[i]));
}
window.addEventListener('resize', messeNamen); document.addEventListener('da', messeNamen); document.addEventListener('toggle', messeNamen, true);

/** Die Farbe der Liste färbt die ganze Seite, auch den Rand dahinter. */
const faerbe = (l, ton) => { document.documentElement.dataset.laden = l; document.body.dataset.laden = l; document.documentElement.style.setProperty('--ton', ton); };

function nurInhalt() {
  gezeigt = ''; wischen.ordne(['alle'], 'alle');
  faerbe('alle', TOENE[0]);
  for (const id of ['kopf', 'leiste', 'meldungen', 'links', 'rechts']) { $(id).replaceChildren(); $(id).hidden = true; }
}

/** Seite vor der Liste: Bild, Überschrift, Text, Formular. `los` wirft bei Fehlern, der Text steht dann über dem Knopf. */
function zeichneSeite(kennung, { titel, text, felder = [], knopf, waehrend, los, zweit, neben = [], klein, herkunft, fehler: gleich = '' }) {
  nurInhalt();
  const fehler = h('p', { class: 'fehler', role: 'alert', id: 'fehler' }, gleich), taste = knopf && h('button', { class: 'chip voll', 'data-f': 'weiter' }, knopf);
  const sende = async (e) => {
    e.preventDefault(); if (taste.ariaDisabled === 'true') return; const alle = felder.filter(Boolean);
    fehler.textContent = ''; for (const el of alle) { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
    taste.ariaDisabled = 'true'; taste.textContent = waehrend || 'Einen Moment …';
    try { await los(); } catch (f) { fehler.textContent = typeof f === 'string' ? f : fehlerText(f); const el = alle.find((x) => (/code/i.test(fehler.textContent) ? x.dataset.f === 'code' : /Passwort stimmt nicht|Passwort ist zu/.test(fehler.textContent) ? x.type === 'password' : /E-Mail/.test(fehler.textContent) ? x.type === 'email' : /Vorname/.test(fehler.textContent) && x.name === 'vorname')); if (el) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'fehler'); el.focus(); } }
    taste.ariaDisabled = null; taste.textContent = knopf;
  };
  $('liste').replaceChildren(h('div', { class: 'start konto', 'data-anmeldung': kennung }, logo(), herkunft && h('p', { class: 'herkunft' }, h('span', { class: 'japanisch', lang: 'ja' }, '買うよ'), h('span', {}, 'Japanisch für „Ich kauf’s“.', h('br'), 'Man spricht es Kau-jo.')), titel && (typeof titel === 'string' ? h('h1', { tabindex: -1 }, titel) : titel), h('p', {}, text),
    knopf && h('form', { class: 'anmeldung', onsubmit: sende }, felder.filter(Boolean).map(beschriftet), fehler, taste, zweit && h('button', { type: 'button', class: 'chip zweit', onclick: zweit[1] }, zweit[0])),
    neben.length > 0 && h('div', { class: 'neben' }, neben.map(([name, auf]) => h('button', { type: 'button', onclick: auf }, name))), klein && h('p', { class: 'klein' }, klein), kennung !== 'offen' && rechtliches()));
  window.scrollTo(0, 0);
}
const feld = (name, eig) => h('input', { class: 'text', type: 'text', placeholder: name, 'aria-label': name, required: true, ...eig });
const beschriftet = (el) => h('div', { class: 'beschriftet' }, el, h('span', { 'aria-hidden': 'true' }, el.placeholder), el.type === 'password' && auge(el));
const nameFeld = (value = '') => feld('Dein Vorname', { name: 'vorname', autocomplete: 'given-name', autocapitalize: 'words', maxlength: 30, value });
const wortFeld = (neu) => feld(neu ? 'Passwort, mindestens 8 Zeichen' : 'Passwort', { type: 'password', autocomplete: neu ? 'new-password' : 'current-password', minlength: neu ? 8 : null });

/** Über einen Einladungslink gekommen: Der Code steht schon fest. */
let linkCode = codeAusLink(location.hash);
const linkUnnoetig = () => { vergissLink(); melde('Du bist schon in einem Haushalt. Der Link bleibt unbenutzt'); };
const vergissLink = () => { if (!linkCode) return; linkCode = null; history.replaceState(null, '', location.pathname + location.search); };
addEventListener('hashchange', () => { const neu = codeAusLink(location.hash); if (!neu) return; linkCode = neu; if (anmeldung === 'nein') zeichneEingang(); else if (anmeldung === 'ja') linkUnnoetig(); else if (anmeldung !== 'offen' && firebase) findeHeim(); });
let raus = merke.lies('raus');
function zeichneAnmeldung(neu) {
  if (!neu && $('liste').querySelector(`[data-anmeldung="${anmeldung}"]`)) return; // Getipptes nicht wegwerfen
  if (anmeldung === 'offen') return zeichneSeite('offen', { text: 'Einen Moment …' });
  if (anmeldung === 'stoerung') return zeichneSeite('stoerung', { titel: 'Keine Verbindung', text: 'Beim ersten Mal braucht die App kurz Netz. Danach geht es auch ohne.', knopf: 'Nochmal versuchen', waehrend: 'Wird versucht …', los: () => findeHeim() });
  if (anmeldung === 'haushalt') return zeichneBeitritt();
  zeichneEingang(neu?.art, neu?.mail);
}
/** Erst die Wahl: schon ein Konto oder eine Einladung? So merkt niemand erst nach dem Anmelden, dass ein Code fehlt. Danach wandert die E-Mail beim Wechseln mit. */
function zeichneEingang(art = linkCode ? 'neu' : 'wahl', bisher = '') {
  const mail = feld('E-Mail', { type: 'email', autocomplete: 'username', autocapitalize: 'none', value: bisher }), wort = wortFeld(art === 'neu'), name = nameFeld();
  const zu = (ziel, titel) => [titel, () => { zeichneAnmeldung({ art: ziel, mail: mail.value.trim() }); $('liste').querySelector('h1').focus({ preventScroll: true }); }];
  if (art === 'wahl') return zeichneSeite('nein', { titel: alleTitel(), text: 'Schreib’s auf, bevor du es wieder vergisst. Kauyo sortiert deine Einkaufsliste nach Läden, und wenn du magst, schreiben andere mit.', knopf: 'Anmelden', los: zu('anmelden')[1], zweit: zu('neu', 'Ich habe einen Einladungscode'), herkunft: true });
  const einladung = einladungsFeld();
  if (art === 'neu') return zeichneSeite('nein', { titel: linkCode ? 'Du bist eingeladen' : 'Konto anlegen', text: linkCode ? 'Leg dir ein Konto an, dann geht es gleich los. Deine Einladung ist schon dabei.' : 'Den Einladungscode bekommst du von der Person, von der du Kauyo kennst. Ohne Code geht es gerade noch nicht.', felder: [!linkCode && einladung, name, mail, wort], knopf: 'Konto anlegen', waehrend: 'Wird angelegt …',
    los: async () => {
      const code = linkCode || einladungAus(einladung); neuerName = name.value.trim(); if (!neuerName) throw 'Gib deinen Vornamen ein.';
      mitgebracht.lege(code, neuerName);
      try { await firebase.registriere(mail.value.trim(), wort.value, neuerName); } catch (e) { mitgebracht.nimm(); throw e; }
    },
    neben: [zu('anmelden', 'Ich habe schon ein Konto')] });
  if (art === 'vergessen') return zeichneSeite('nein', { titel: 'Passwort vergessen?', text: 'Du bekommst eine E-Mail mit einem Link, um ein neues Passwort zu wählen.', felder: [mail], knopf: 'E-Mail schicken', waehrend: 'Wird geschickt …',
    los: async () => { const an = mail.value.trim(); await firebase.passwortVergessen(an); zeichneSeite('nein', { titel: 'Schau in deine E-Mails', text: `Wenn es zu ${an} ein Konto gibt, ist der Link unterwegs. Er landet manchmal im Spam-Ordner.`, neben: [['Zur Anmeldung', () => zeichneAnmeldung({ art: 'anmelden', mail: an })]] }); },
    neben: [zu('anmelden', 'Zurück zur Anmeldung')] });
  zeichneSeite('nein', { titel: 'Schön, dass du da bist', text: 'Melde dich einmal an. Danach bleibt dieses Gerät angemeldet.', felder: [mail, wort], knopf: 'Anmelden', waehrend: 'Anmelden …',
    los: () => firebase.anmelden(mail.value.trim(), wort.value),
    neben: [zu('vergessen', 'Passwort vergessen?'), zu('neu', 'Ich habe einen Einladungscode')] });
}
const einladungsFeld = (value = '') => feld('Einladungscode, z. B. ABCD-2345', { autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', 'data-f': 'code', value });
const einladungAus = (el) => liesCode(el.value) || (() => { throw 'Ein Einladungscode hat acht Zeichen, zum Beispiel ABCD-2345.'; })();
/** Code und Vorname von der Seite „Konto anlegen“. Eingelöst werden können sie erst nach der Anmeldung, vorher antwortet die Datenbank niemandem. */
const mitgebracht = {
  lege: (code, name) => merke.setze('einladung', JSON.stringify({ code, name })),
  /** Nur einmal: Klappt es nicht, fragt die Seite nach. */
  nimm() { let m = null; try { m = JSON.parse(merke.lies('einladung')); } catch { /* unlesbar */ } merke.setze('einladung', ''); return m; },
};
async function loeseEin(code, name) {
  // Vielleicht klappte es doch: Die Antwort kam zu spät, oder dasselbe Konto ist auf einem anderen Gerät schon eingetreten.
  const da = await firebase.loeseEin(code, name).catch(async (e) => await firebase.findeHaushalt().catch(() => null) || Promise.reject(e)); if (!firebase.name()) firebase.setzeName(name).catch(() => {});
  raus = null; merke.setze('raus', ''); vergissLink(); betrete(da);
}
/** Angemeldet, aber noch ohne Haushalt: Ein Code führt in einen bestehenden oder gründet einen neuen. `nochmal`: Der mitgebrachte Code ging nicht. */
function zeichneBeitritt(nochmal) {
  const bekannt = firebase.name() || neuerName, name = nameFeld(), code = einladungsFeld(nochmal ? codeText(nochmal.code) : ''); code.enterKeyHint = 'go';
  zeichneSeite('haushalt', { titel: bekannt ? `Hallo ${bekannt}!` : 'Fast fertig', text: raus ? 'Du gehörst gerade zu keinem Haushalt. Mit einem neuen Einladungscode geht es weiter.' : nochmal?.fehler ? 'Dein Konto ist angelegt. Nur die Einladung hat noch nicht geklappt.' : nochmal ? 'Sag noch kurz, wie du heißt. Deine Einladung ist schon eingetragen.' : 'Gib den Einladungscode ein, den du bekommen hast. Dann siehst du deine Einkaufsliste.', klein: `Jeder Code gilt nur einmal. Willst du zu jemandem dazu, brauchst du einen eigenen Code. Diese Person erstellt ihn unter ${EINLADEWEG}.`,
    felder: [!bekannt && name, code], knopf: 'Weiter', waehrend: 'Wird geprüft …', fehler: nochmal?.fehler && fehlerText(nochmal.fehler),
    los: async () => {
      const n = bekannt || name.value.trim(); if (!n) throw 'Gib deinen Vornamen ein.';
      await loeseEin(einladungAus(code), n);
    },
    neben: [['Abmelden', (e) => { e.currentTarget.disabled = true; verlasseGeraet(true); }], ['Konto löschen', () => zeigeKontoLoeschen()]] });
}

/** Eine Zeile unter dem Titel, nur wenn etwas nicht stimmt. */
function lage() {
  if (!zugang) return null;
  const { fehler, gestoert } = speicher.status();
  if (fehler === 'permission-denied') return 'Dieser Zugang ist nicht freigeschaltet. Es wird nichts abgeglichen.';
  if (gestoert) return `Bitte schließe die App und öffne sie neu.${speicher.gesichert() ? ' Deine Änderungen sind gespeichert.' : ''}`;
  if (fehler) return 'Die Verbindung ist unterbrochen. Kauyo versucht es weiter.';
  return !ohneNetz ? null : navigator.onLine === false ? 'Ohne Netz. Änderungen werden nachgeholt.' : 'Verbindung wird gesucht. Änderungen werden nachgeholt.';
}

/** Nur der erste Haushalt, und nur, wenn das Konto noch keinen Namen hat: Unter ihm stehen dort die alten Einkäufe. */
function zeichneName() {
  if ($('liste').querySelector('[data-anmeldung=name]')) return;
  const name = nameFeld();
  zeichneSeite('name', { titel: 'Wie heißt du?', text: 'So seht ihr, wer etwas auf die Liste gesetzt hat.', felder: [name], knopf: 'Weiter', los: async () => {
    const n = name.value.trim(); if (!n) throw 'Gib deinen Vornamen ein.';
    ich = n.toLowerCase(); merke.setze('ich', ich); firebase.setzeName(n).catch(() => {}); zeichne();
  } });
}

/** Neuer Haushalt: zwei Fragen, damit die Artikel gleich in den richtigen Läden stehen. */
const antwort = { lebensmittel: [], drogerie: [] };
function zeichneStartfragen(art = 'lebensmittel') {
  nurInhalt();
  const { alle } = L.ladenwahl(speicher.stand()), wahl = antwort[art], essen = art === 'lebensmittel';
  const weiter = h('button', { class: 'chip voll', 'data-f': 'start-weiter', onclick: () => { if (essen) { zeichneStartfragen('drogerie'); window.scrollTo(0, 0); } else { speicher.schreibe(L.beginne(speicher.stand(), antwort)); zeichne(); } } });
  const male = () => {
    for (const b of chips.children) { const n = wahl.indexOf(b.dataset.laden); b.setAttribute('aria-pressed', String(n >= 0)); b.replaceChildren(ladenName(b.dataset.laden), ...(n >= 0 && wahl.length > 1 ? [h('span', { class: 'stelle' }, String(n + 1))] : [])); }
    weiter.textContent = essen ? 'Weiter' : 'Los geht’s'; weiter.disabled = essen && !wahl.length;
  };
  const chips = h('div', { class: 'wahl' }, Object.keys(alle).filter((l) => alle[l].art === art).map((l) => h('button', { class: 'chip', 'data-laden': l, 'data-f': `start-${l}`, onclick: () => { const n = wahl.indexOf(l); if (n < 0) wahl.push(l); else wahl.splice(n, 1); male(); } })));
  $('liste').replaceChildren(h('div', { class: 'start konto fragen' }, logo(), h('p', { class: 'klein stufe' }, `Frage ${essen ? 1 : 2} von 2`),
    h('h1', { tabindex: -1 }, jeNach('Wo kauft ihr', 'Wo kaufst du') + (essen ? ' Lebensmittel?' : ' Drogerieartikel?')),
    h('p', {}, essen ? 'Tippe zuerst auf den Laden, in dem du am meisten kaufst, dann auf die anderen.' : 'Zum Beispiel Zahnpasta oder Duschgel. Ohne Auswahl stehen sie beim Supermarkt.'), chips,
    h('div', { class: 'schritt' }, !essen && h('button', { class: 'chip', onclick: () => zeichneStartfragen() }, 'Zurück'), weiter),
    h('p', { class: 'klein' }, 'Weitere und eigene Läden kannst du später in den Einstellungen dazunehmen.')));
  male(); $('liste').querySelector('h1').focus({ preventScroll: true });
}

let farbUhr = 0;
function zeichneKopf(stand, jetzt) {
  const hier = !zuhause() ? null : laden === 'alle' ? L.appLaden(stand, ich, jetzt, appWahl) : laden;
  const app = L.karten(stand).includes(hier) && APPS[hier];
  const titel = zuhause() && laden !== 'alle' ? h('h1', { 'data-laden': laden }, ladenName(laden))
    : h('h1', {}, h('button', { class: 'titel', 'data-f': 'listen', 'aria-label': `${dieseListe().name}. Andere Liste wählen`, onclick: zeigeListen }, h('span', {}, dieseListe().name), zeichen('runter')));
  ersetze($('kopf'), h('div', { class: 'spalte kopfzeile' }, titel,
    // Nur das Zeichen, der Listenname braucht den Platz. Die Farbe sagt, welcher Laden es ist; der Name steht für Vorleser und Maus dabei.
    app && h('a', { class: 'haendler', title: app.name, 'data-f': 'app', 'data-laden': hier, href: app.link, draggable: 'false', 'aria-label': `${app.name} öffnen`, ...(laden === 'alle' ? haltbar(() => zeigeApps(hier)) : {}) }, zeichen('qr')),
    h('button', { class: gibtNeues(merke.lies('neues')) || postNeu ? 'rund punkt' : 'rund', 'data-f': 'einst', 'aria-label': postNeu ? 'Einstellungen, neue Rückmeldungen' : gibtNeues(merke.lies('neues')) ? 'Einstellungen, es gibt Neues' : 'Einstellungen', onclick: () => zeigeEinstellungen() }, zeichen('regler'))),
  lage() && h('p', { class: 'spalte lage', role: 'status' }, lage()));
  // Die Raumfarbe wechselt weich: erst danach ablesen.
  clearTimeout(farbUhr); farbUhr = setTimeout(() => { document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).backgroundColor; }, 540);
}

/* Neu vom anderen: Was dieses Gerät zum ersten Mal zeigt, trägt kurz ein „Neu“. Es zählt, sobald die Kachel wirklich zu sehen ist, nicht schon beim Öffnen. */
const NEU_MS = 6000, neuSeit = new Map();
let gesehen = null, neu = new Set();
try { const alt = JSON.parse(merke.lies('gesehen')); if (Array.isArray(alt)) gesehen = new Set(alt); } catch { /* unlesbar: neu anfangen */ }
function merkeGesehen(ids) {
  const da = { ...speicher.stand().liste, ...speicher.stand().eigen?.liste };
  gesehen = new Set([...(gesehen || []), ...ids].filter((id) => da[id]));
  merke.setze('gesehen', JSON.stringify([...gesehen]));
}
const blick = new IntersectionObserver((stellen) => {
  if (document.hidden || document.querySelector('dialog[open]')) return;
  const lis = stellen.filter((s) => s.isIntersecting && s.target.isConnected).map((s) => s.target), jetzt = Date.now();
  lis.forEach((li, i) => {
    blick.unobserve(li); neuSeit.set(li.dataset.kachel, jetzt + i * 70); zeigeNeu(li);
    setTimeout(() => { neuSeit.delete(li.dataset.kachel); $('liste').querySelector(`:is(.kachel, .merk)[data-kachel="${CSS.escape(li.dataset.kachel)}"]`)?.classList.remove('neu'); }, NEU_MS + i * 70);
  });
  const ids = new Set(lis.map((li) => li.dataset.kachel));
  if (ids.size) merkeGesehen(Object.entries(sicht().liste).filter(([, e]) => ids.has(e.artikel)).map(([id]) => id));
}, { threshold: .6, rootMargin: '-70px 0px -140px' });
/** Nach dem Neuzeichnen läuft die Bewegung da weiter, wo sie war. */
function zeigeNeu(li) { delete li.dataset.neu; li.classList.add('neu'); li.style.setProperty('--ab', `${neuSeit.get(li.dataset.kachel) - Date.now()}ms`); }
function suchBlick() {
  blick.disconnect();
  for (const li of $('liste').querySelectorAll('[data-neu]')) blick.observe(li);
}

/** Baut die Seite, ohne sie zu zeigen. Die Nachbarseite beim Wischen entsteht genauso. */
function baueListe(stand, jetzt) {
  const teile = [merkzettel(stand, jetzt), ...(zuhause() ? teileLaeden(stand, jetzt) : teileFrei(stand, jetzt))].filter(Boolean);
  if (!breit.matches) teile.push(...vorrat(stand, laden === 'alle'));
  return teile;
}
/** Woraus man einträgt: unter der Liste, am großen Bildschirm rechts daneben. */
function vorrat(stand, auchAlle) {
  const teile = [];
  const letzte = L.zuletzt(stand), gezeigte = alleLetzten || letzte.length <= LETZTE + 1 ? letzte : letzte.slice(0, LETZTE);
  if (letzte.length) teile.push(h('section', { class: 'zuletzt', 'data-anker': 'zuletzt' }, h('h2', {}, 'Zuletzt verwendet'),
    h('ul', { class: 'schnell', lang: 'de' }, gezeigte.map((a) => vorratKachel(a, `z-${a.id}`, (li) => {
      li.classList.add('weg'); ruheBis = Date.now() + RUHE_MS; trageEin(a.name);
    }, false, 'kurz')), gezeigte.length < letzte.length && h('li', {}, h('button', { class: 'weitere', 'data-f': 'weitere', onclick: () => { alleLetzten = true; zeichne(); } }, h('span', { class: 'bild' }, zeichen('runter')), `${letzte.length - gezeigte.length} weitere`)))));
  if (!zuhause() || auchAlle) teile.push(stoebern(stand));
  return teile;
}

function zeichneListe(stand, jetzt, teile = null) {
  if (zugang && !speicher.status().geladen) return $('liste').replaceChildren(speicher.status().fehler === 'permission-denied' ? leer('Kein Zugriff auf die Liste', 'Melde dich in den Einstellungen ab und mit dem richtigen Zugang wieder an.') : leer(jeNach('Eure Liste wird geladen', 'Deine Liste wird geladen'), 'Beim ersten Mal braucht das kurz Netz.'));
  if (!gesehen) merkeGesehen(Object.keys({ ...speicher.stand().liste, ...speicher.stand().eigen?.liste })); // erster Start: Dann wäre alles neu
  neu = L.neuVomAnderen(stand, ich, gesehen);
  teile ||= baueListe(stand, jetzt);
  // Beim Eintragen wächst die Liste oben. Damit nichts wegrutscht, bleibt der angetippte Abschnitt an seinem Platz.
  const wo = () => anker && $('liste').querySelector(`[data-anker="${CSS.escape(anker)}"]`)?.getBoundingClientRect().top;
  const vorher = wo();
  ersetze($('liste'), ...teile); messeNamen(); suchBlick();
  const nachher = wo();
  if (vorher != null && nachher != null) window.scrollBy(0, nachher - vorher);
  anker = null;
}

const leer = (titel, text, symbol, ...mehr) => h('div', { class: 'leer' }, symbol && bild({ symbol }), h('p', { class: 'gross' }, titel), text && h('p', {}, text), mehr);
/** Auf dieser Liste wurde noch nie etwas abgehakt: Dann ist sie nicht „eingekauft“, sondern neu, und ein Satz hilft beim Anfangen. */
const nochNie = (stand) => !L.zuletzt(stand).length;
const nochLeer = (symbol, ...mehr) => leer('Noch nichts auf der Liste', `Tippe unten auf „${jeHier('Wir brauchen', 'Ich brauche')} …“ und schreib auf, was fehlt.`, symbol, ...mehr);
/** Solange jemand allein ist und noch nichts gekauft hat, liegt der Weg zum Einladen offen da. Danach steht er nur noch in den Einstellungen. */
const einladen = (stand) => zuhause() && laden === 'alle' && nochNie(stand) && (zugang ? firebase && haushalt && haushalt !== ERSTER && mitglieder().length === 1 : probe) && h('button', { class: 'chip einladen', 'data-f': 'einladen-vorn', onclick: () => zeigeEinstellungen('haushalt') }, 'Jemanden einladen');

function teileLaeden(stand, jetzt) {
  const { gruppen, vielleicht } = L.ansicht(stand, laden, jetzt);
  const nachLaden = L.laeden(stand).map((l) => ({ laden: l, kacheln: vielleicht.filter((k) => k.laden === l) })).filter((g) => g.kacheln.length);
  // Beim Betreten entscheidet sich, ob hier etwas geplant ist. Danach klappt nichts von selbst auf oder zu.
  const geplant = gruppen.some((g) => g.laden === laden && g.kacheln.length), voll = gruppen.some((g) => g.kacheln.length);
  if (betreten !== laden) { betreten = laden; hattePlan = geplant; falteOffen = !geplant; }
  hattePlan ||= geplant;
  const teile = [];
  if (laden !== 'alle' && !hattePlan && (voll || vielleicht.length)) teile.push(h('p', { class: 'ungeplant' }, `Nichts geplant ${beiLaden(laden)}`));
  else if (!voll && laden === 'alle' && nochNie(stand)) teile.push(nochLeer('🛒', einladen(stand)));
  else if (!voll) teile.push(leer(laden === 'alle' ? 'Alles eingekauft' : `${hattePlan ? 'Fertig' : 'Nichts geplant'} ${beiLaden(laden)}`, '', laden === 'alle' ? '🎉' : '👌'));
  if (laden === 'alle' && gruppen.length && !gruppiert) teile.push(reihe(L.ohneGruppen(stand, jetzt), gruppen.flatMap((g) => g.bald)));
  else for (const g of gruppen) teile.push(gruppe(g, laden === 'alle' || g.laden !== laden, undefined, laden === 'alle'));
  const dazu = voll && einladen(stand); if (dazu) teile.push(h('p', { class: 'mitte' }, dazu));
  if (vielleicht.length) teile.push(h('details', { class: 'falte', open: falteOffen, ontoggle: (e) => { if (e.currentTarget.closest('#liste')) falteOffen = e.currentTarget.open; } },
    h('summary', {}, bild({ symbol: '🔎' }), `Vielleicht auch hier (${vielleicht.length})`, zeichen('pfeil')),
    nachLaden.map((g) => gruppe(g, true, `Geplant ${beiLaden(g.laden)}`))));
  return teile;
}

function teileFrei(stand, jetzt) {
  const gruppen = L.nachKategorie(stand, jetzt, listeId);
  if (!gruppen.length) return [nochNie(stand) ? nochLeer(zeichenVon(dieseListe()) || '📝') : leer('Alles erledigt', '', '👌')];
  return gruppen.map((g) => h('section', { class: 'gruppe', 'data-laden': 'liste', 'data-abschnitt': g.kategorie }, h('h2', {}, g.kategorie), h('ul', { class: 'kacheln', lang: 'de' }, g.kacheln.map((k) => kachel(k))), wartezeile(g.bald)));
}

/** `plus`: Der Knopf am Titel trägt gleich in diesem Laden ein. */
const gruppe = (g, mitTitel, titel = ladenName(g.laden), plus = false) => h('section', { class: 'gruppe', 'data-laden': g.laden, 'data-abschnitt': g.laden },
  mitTitel && h('h2', {}, titel, g.kacheln.length > 0 && h('span', { class: 'anzahl' }, String(g.kacheln.length)), plus && h('button', { class: 'hierhin', 'data-f': `hierhin-${g.laden}`, 'aria-label': `Eintragen ${beiLaden(g.laden)}`, onclick: () => zeigeEingabe(g.laden) }, zeichen('plus'))), h('ul', { class: 'kacheln', lang: 'de' }, g.kacheln.map((k) => kachel(k))), g.bald && wartezeile(g.bald));

/** Alles in einer Reihe: Der Laden steckt nur noch in der Farbe der Kachel. */
const reihe = (kacheln, bald) => h('section', { class: 'gruppe', 'data-laden': 'alle', 'data-abschnitt': 'alle' },
  h('h2', {}, 'Alles', h('span', { class: 'anzahl' }, String(kacheln.length))), h('ul', { class: 'kacheln', lang: 'de' }, kacheln.map((k) => { const li = kachel(k, true); li.dataset.laden = k.laden; return li; })), wartezeile(bald));

const TAGE = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'], mittags = (tag) => new Date(`${tag}T12:00`), kurzesDatum = (tag) => `${mittags(tag).getDate()}.${mittags(tag).getMonth() + 1}.`;
/** In den nächsten sechs Tagen reicht der Wochentag. */
const abText = (tag) => (mittags(tag) - Date.now() < 6 * 864e5 ? `ab ${TAGE[mittags(tag).getDay()]}` : `ab ${kurzesDatum(tag)}`);
/** Angebote, die erst noch beginnen: klein unter den Kacheln. Antippen öffnet die Details, abhaken kann man sie noch nicht. */
const wartezeile = (bald) => (bald.length ? h('div', { class: 'baldreihe' }, bald.map((k) => h('button', { class: 'bald', 'data-f': `bald-${k.id}`, 'data-kachel': `b-${k.id}`, 'aria-label': `${k.name}, Angebot ${abText(k.ab)}: Details`, onclick: () => zeigeBlatt(k.id) }, bild(k), h('span', { class: 'name' }, k.name), h('span', { class: 'ab' }, abText(k.ab))))) : null);

/** Erinnerungen ohne Kauf, ganz oben: So sieht man vor dem Losgehen, was mitmuss. In „Alle“ sind mehrere zu einer Zeile zusammengeklappt, damit die Liste nicht wegrutscht. Im Laden stehen bis zu zwei offen da. */
function merkzettel(stand, jetzt) {
  const alle = L.merkzettel(stand, zuhause() ? laden : 'alle', jetzt), klappbar = alle.length > (zuhause() && laden !== 'alle' ? 2 : 1), auf = !klappbar || merkOffen;
  if (!alle.length) return null;
  const zeile = (k) => {
    const li = h('li', { class: 'merk', 'data-kachel': k.id, 'data-laden': k.laden, 'data-neu': neu.has(k.id) });
    li.append(h('button', { class: 'haupt', 'data-f': `kachel-${k.id}`, 'aria-label': `${k.name}${k.notiz ? `, ${k.notiz}` : ''}${k.dringend ? ', Dringend' : ''}${k.laden === 'egal' ? '' : `, ${ladenName(k.laden)}`}. Erledigt`, 'aria-keyshortcuts': 'Shift+Enter', ...tippbar(k.id, () => hakeAb(k, li), () => zeigeBlatt(k.id)) },
      h('span', { class: 'ring', 'aria-hidden': 'true' }, zeichen('haken')), h('span', { class: 'name' }, k.name, k.notiz && h('span', { class: 'notiz' }, ` ${k.notiz}`)), k.dringend && fahne('dringend'), zuhause() && laden === 'alle' && k.laden !== 'egal' && h('span', { class: 'wohin' }, ladenName(k.laden))), detailsKnopf(k.id, k.name, () => zeigeBlatt(k.id)));
    if (neuSeit.has(k.id)) zeigeNeu(li);
    return li;
  };
  return h('section', { class: 'merkzettel', 'data-laden': zuhause() ? 'alle' : 'liste', 'aria-label': 'Nicht vergessen' },
    klappbar && h('button', { class: 'merkkopf', 'data-f': 'merkkopf', 'aria-expanded': String(auf), onclick: klappeMerkzettel }, h('span', { class: 'was' }, 'Nicht vergessen'), h('span', { class: 'namen' }, auf ? '' : alle.map((k) => k.name).join(', ')), h('span', { class: 'zahl' }, String(alle.length)), zeichen('runter')),
    auf && h('ul', { lang: 'de' }, alle.map(zeile)));
}
/** Auf und zu: Die Karte wächst weich, die Liste darunter gleitet mit. */
function klappeMerkzettel() {
  const alt = $('liste').querySelector('.merkzettel').offsetHeight;
  merkOffen = !merkOffen; ruheBis = 0; zeichne();
  const el = $('liste').querySelector('.merkzettel'), mehr = el ? el.offsetHeight - alt : 0;
  if (mehr > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ clipPath: `inset(-20px -20px ${mehr}px -20px)` }, { clipPath: 'inset(-20px -20px -20px -20px)' }], { duration: 400, easing: kurve() });
}

/** „Alle“ gedrückt halten. Es ordnet sich schon unter dem Finger um: Darum bleibt die Leiste stehen, neu gezeichnet wird nur der Rest. Wie beim Tippen auf „Alle“ geht es nach oben. */
function schalteGruppen() {
  const stand = sicht(), jetzt = Date.now();
  if (!L.zaehler(stand, jetzt).alle) return;
  buch.notiere('gruppen');
  gruppiert = !gruppiert; merke.setze('gruppiert', gruppiert ? 'ja' : 'nein');
  const vorher = laden === 'alle' ? aufnahme() : null;
  if (!vorher) { laden = 'alle'; betreten = null; alleLetzten = false; merke.setze('ansicht', laden); markiere(); wischen.ordne(seiten(stand, jetzt), laden); }
  ruheBis = 0; gezeigt = `${listeId} ${laden}`;
  zeichneKopf(stand, jetzt); zeichneListe(stand, jetzt); window.scrollTo(0, 0);
  if (vorher) gleite(vorher, true);
}

/** Wartezeit für langes Drücken. Sie zählt nur, solange der Finger ruht: Wer langsam rollt, hebt nichts an. Leichtes Zittern stört nicht. */
function haltezeit(tue) {
  let uhrLang = 0, start = null, ruhe = null;
  const weit = (a, e) => Math.hypot(a.x - e.clientX, a.y - e.clientY), stopp = () => { clearTimeout(uhrLang); start = null; };
  const warte = (e) => { clearTimeout(uhrLang); ruhe = { x: e.clientX, y: e.clientY }; uhrLang = setTimeout(() => { start = null; tue(e); }, LANG_MS); };
  return { stopp, los: (e) => { warte(e); start = ruhe; }, bewegt: (e) => { if (!start) return; if (weit(start, e) > 6) stopp(); else if (weit(ruhe, e) > 2.5) warte(e); } };
}

/** Tippen und lange drücken, auch bei schnellen Tipps auf dem iPhone. `id` steht als data-kachel am Listenelement. */
function tippbar(id, tippen, lange, legeAb) {
  /** Anheben: Ziehen verschiebt, still halten öffnet die Details. Der Klick danach gehört noch dazu und tut nichts mehr. */
  const hebe = (li, e, jetzt) => hebeAn(li, e, { jetzt,
    antippen: () => { erledigt = { x: e.clientX, y: e.clientY, am: Date.now() }; lange(); },
    ablegen: (ziel) => { legeAb(ziel); zeichne(); }, abbruch: zeichne });
  let warLang = false, start = null, li = null;
  const { stopp, los: warte, bewegt } = haltezeit((e) => { warLang = true; if (wischen.unterwegs() || unterwegs()) return; if (legeAb) hebe(li, e); else lange(); });
  return {
    onpointerdown: (e) => {
      warLang = Date.now() < ruhtBis; // zählt wie „schon erledigt“: Dieser Tipp tut nichts
      if (warLang) return;
      start = e.pointerType === 'touch' && Date.now() - letzterScroll > 150 ? { x: e.clientX, y: e.clientY, am: Date.now() } : null; // rollt die Liste noch, hält der Finger sie nur an
      li = e.currentTarget.closest('[data-kachel]');
      if (lange && e.button === 0) warte(e);
      if (!legeAb || e.pointerType !== 'mouse' || e.button !== 0) return;
      // Mit der Maus geht es ohne Warten. Am Dokument, weil eine schnelle Maus die Kachel sofort verlässt.
      const ab = new AbortController(), opt = { signal: ab.signal };
      const los = (m) => {
        if (warLang || !(m.buttons & 1)) return ab.abort();
        if (nahe({ x: e.clientX, y: e.clientY }, m)) return;
        ab.abort(); stopp(); warLang = true; hebe(li, e, m);
      };
      document.addEventListener('pointermove', los, opt);
      for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, () => ab.abort(), opt);
    },
    onpointermove: bewegt,
    onpointerup: (e) => {
      stopp();
      const ort = { x: e.clientX, y: e.clientY };
      // Lange gedrückt und trotzdem nicht angehoben: Der Finger war langsam unterwegs. Das war kein Tipp.
      if (start && lange && Date.now() - start.am > LANG_MS + 40) warLang = true;
      if (start && !warLang && !unterwegs() && nah(start, ort)) { erledigt = { ...ort, am: Date.now() }; tippen(); }
      start = null;
    },
    onpointercancel: () => { stopp(); start = null; }, onpointerleave: stopp,
    oncontextmenu: (e) => { e.preventDefault(); stopp(); if (lange && !warLang) { warLang = true; lange(); } },
    onkeydown: (e) => { if (lange && e.key === 'Enter' && e.shiftKey) { e.preventDefault(); lange(); } }, // ohne Maus und Finger
    onclick: (e) => { stopp(); if (warLang) { warLang = false; return; } if (danebengerutscht(id)) return; e.currentTarget.focus({ preventScroll: true }); tippen(); },
  };
}

/** Lange drücken auf einem Knopf oder Link. Das Tippen bleibt beim Browser: Nur ein echter Klick darf eine andere App öffnen. */
function haltbar(lange, tippen) {
  let warLang = false;
  const los = (e) => { stopp(); if (!warLang) { warLang = true; lange(e); } }, { stopp, los: warte, bewegt } = haltezeit(los);
  return {
    onpointerdown: (e) => { stopp(); warLang = false; if (e.button === 0) warte(e); },
    onpointermove: bewegt,
    onpointerup: stopp, onpointercancel: stopp, onpointerleave: stopp,
    oncontextmenu: (e) => { e.preventDefault(); los(); },
    onkeydown: (e) => { if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); lange(); } }, // ohne Maus und Finger
    onclick: (e) => { stopp(); if (warLang) { warLang = false; e.preventDefault(); } else tippen?.(); },
  };
}

/** Kennzeichen in der Ecke statt Text, damit der Name immer an derselben Stelle steht. „Wenn’s passt“ hat keins: Dort ist die ganze Kachel blass. */
const fahne = (art) => h('span', { class: `fahne ${art}`, 'aria-hidden': 'true' }, art !== 'wennspasst' && zeichen(art));

/** Dasselbe wie Halten, für alle, die nicht halten können. Mit der Tastatur geht Umschalt+Enter, darum kein eigener Halt. */
const detailsKnopf = (id, name, tue) => h('button', { type: 'button', class: 'vl', 'data-f': `mehr-${id}`, tabindex: -1, 'aria-label': `${name}: Details`, onclick: tue });
const werIst = (wer) => mitglieder().find((m) => m.uid === wer)?.name || (/^(laura|cedrik)$/.test(wer) ? wer[0].toUpperCase() + wer.slice(1) : 'jemand anderem');
/** `mitLaden`: in der Reihe ohne Läden. Nur dort trägt das Bild einen Kreis in der Farbe seines Ladens, sonst sagt es die Überschrift. */
function kachel(k, mitLaden) {
  const li = h('li', { class: `kachel${mitLaden ? ' bunt' : ''}${k.wennspasst && !k.dringend ? ' blass' : ''}${k.abHeute ? ' heute' : ''}`, 'data-kachel': k.id, 'data-neu': neu.has(k.id) }), text = [/^\d+$/.test(k.notiz) ? `Menge ${k.notiz}` : k.notiz, k.dringend && 'dringend', k.angebot && (k.abHeute ? 'Angebot ab heute' : 'Angebot'), k.wennspasst && 'Wenn’s passt'].filter(Boolean).join(', ');
  li.append(h('button', { class: 'haupt', 'data-f': `kachel-${k.id}`, 'aria-label': `${k.name}${text ? `, ${text}` : ''}${mitLaden ? `, ${ladenName(k.laden)}` : ''}${neu.has(k.id) || neuSeit.has(k.id) ? `, neu von ${werIst(k.von)}` : ''}. Abhaken`, 'aria-keyshortcuts': 'Shift+Enter', ...tippbar(k.id, () => hakeAb(k, li), () => zeigeBlatt(k.id), (ziel) => verschiebe(k, ziel)) },
    imPlatz(k), nameVon(k.name), k.notiz && h('span', { class: 'notiz' }, k.notiz), mitLaden && h('span', { class: 'woher' }, ladenName(k.laden)), k.dringend && fahne('dringend'), k.angebot && fahne('angebot')), detailsKnopf(k.id, k.name, () => zeigeBlatt(k.id)));
  if (neuSeit.has(k.id)) zeigeNeu(li);
  return li;
}

/** Kachel außerhalb der Liste: Tippen setzt den Artikel drauf (oder nimmt ihn wieder herunter). */
function vorratKachel(a, schluessel, tippen, drauf = false, art = '') {
  const li = h('li', { class: art || `kachel${drauf ? ' drauf' : ''}`, 'data-kachel': schluessel, 'data-laden': drauf && zuhause() && a.laden });
  li.append(h('button', { class: 'haupt', 'data-f': schluessel, 'aria-pressed': String(drauf), 'aria-label': `${a.name}${a.wo ? `, ${a.wo}` : ''}, auf die Liste`,
    ...tippbar(schluessel, () => { if (li.classList.contains('weg')) return; anker = li.closest('[data-anker]').dataset.anker; tippen(li); }, () => zeigeBlatt(a.id)) },
  art ? bild(a) : imPlatz(a), nameVon(a.name), a.wo && h('span', { class: 'notiz' }, a.wo)));
  return li;
}

/** Offene Kategorien beim Stöbern. Auf Urlaubs- und Baumarktlisten steht das Besondere oben. */
const offen = new Set(), ganz = new Set(), BESONDERES = ['Reise', 'Baumarkt', 'Elektronik'];
function stoebern(stand) {
  const drauf = new Set(Object.values(stand.liste).map((e) => e.artikel)), laeden = new Map(L.kacheln(stand, Date.now()).map((k) => [k.id, k.laden]));
  const inhalt = (kategorie) => { const { artikel, weitere } = L.zumStoebern(stand, kategorie, ganz.has(kategorie)); return h('ul', { class: 'kacheln vorrat', lang: 'de' }, artikel.map((a) =>
    vorratKachel({ ...a, laden: laeden.get(a.id), wo: zuhause() && ladenName(laeden.get(a.id) || a.stammladen) }, `k-${a.id}`, () => (drauf.has(a.id) ? nimmHerunter(a.id, a.name) : trageEin(a.name)), drauf.has(a.id))),
  weitere > 0 && h('li', {}, h('button', { class: 'weitere', 'data-f': `weitere-${kategorie}`, onclick: () => { ganz.add(kategorie); zeichne(); } }, h('span', { class: 'bild' }, zeichen('runter')), `${weitere} weitere`))); };
  return h('section', { class: 'stoebern' }, h('h2', {}, 'Alle Artikel'),
    (zuhause() ? KATEGORIEN.filter((c) => c !== 'Reise') : [...BESONDERES, ...KATEGORIEN.filter((c) => !BESONDERES.includes(c))]).map((c) => {
      const el = h('details', { class: 'falte', 'data-anker': `kat-${c}`, open: offen.has(c), ontoggle: () => {
        if (el.open) { offen.add(c); if (!el.querySelector('ul')) el.append(inhalt(c)); } else { offen.delete(c); ganz.delete(c); }
      } }, h('summary', { 'data-f': `kat-${c}` }, bild({ symbol: KATEGORIEZEICHEN[c] || '🛒' }), c, zeichen('pfeil')), offen.has(c) && inhalt(c));
      return el;
    }));
}

function zeichneLeiste(stand, jetzt) {
  const z = L.zaehler(stand, jetzt);
  const reihe = $('leiste').querySelector('.laeden'), alt = reihe?.scrollLeft ?? 0, orte = new Map([...(reihe?.querySelectorAll('[data-ziel]') || [])].map((k) => [k.dataset.ziel, k.offsetLeft]));
  const knoepfe = ['alle', ...L.leiste(stand, volle(z))].map((l) => {
    const zahl = l === 'alle' ? z.alle : z[l];
    return h('button', { class: `laden${zahl ? '' : ' ohne'}`, 'data-laden': l, 'data-ziel': l !== 'alle' && l, 'data-f': `laden-${l}`, 'aria-pressed': String(l === laden), ...(l === 'alle' ? haltbar(schalteGruppen, () => wechsle(l)) : haltbar((e) => e && sortiereReihe($('leiste').querySelector(`[data-ziel="${l}"]`), e, ordneLaeden), () => wechsle(l))) },
      l === 'alle' ? 'Alle' : ladenName(l), zahl > 0 && h('span', { class: 'zahl' }, String(zahl)));
  });
  // Eine Zeile: links die Läden, rechts das Plus. Ohne Läden (andere Listen, leere Liste) steht dort der ganze Satz, dann weiß man gleich, wofür das Plus ist.
  const mitLaeden = zuhause() && (z.alle > 0 || laden !== 'alle');
  ersetze($('leiste'),
    h('div', { class: 'spalte' }, h('div', { class: 'dock' }, mitLaeden && h('div', { class: 'regal glas' }, h('div', { class: 'laeden' }, knoepfe)),
      h('button', { class: `brauche${mitLaeden ? '' : ' glas'}`, 'data-f': 'brauche', 'aria-label': mitLaeden && 'Artikel eintragen', onclick: () => zeigeEingabe() }, h('span', { class: 'satz' }, jeHier('Wir brauchen …', 'Ich brauche …')), h('span', { class: 'plus' }, zeichen('plus'))))));
  if (!mitLaeden) return;
  const neu = $('leiste').querySelector('.laeden'); neu.scrollLeft = alt;
  // Rückt ein Laden vor oder zurück, gleitet er dorthin. Der offene bleibt dabei im Blick.
  const gerueckt = [...neu.querySelectorAll('[data-ziel]')].map((k) => [k, (orte.get(k.dataset.ziel) ?? k.offsetLeft) - k.offsetLeft]);
  if (sortiert || orte.size !== gerueckt.length || !gerueckt.some(([, x]) => Math.abs(x) > 24)) { sortiert = false; return; }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (const [k, x] of gerueckt) if (x) k.animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  if (laden !== 'alle') zeigeKnopf('nearest');
}
/** Läden, bei denen etwas auf der Liste steht. Der offene bleibt, wo er beim Öffnen war, damit er beim letzten Haken nicht unter dem Finger wegrückt. */
let vorn = null, sortiert = false;
function volle(z) {
  const da = new Set(Object.keys(z).filter((l) => z[l] > 0));
  if (vorn?.laden !== laden) vorn = { laden, voll: da.has(laden) };
  vorn.voll ||= da.has(laden);
  return vorn.voll ? da.add(laden) : da;
}

function wechsle(l, inline = 'nearest') {
  stelleUm(l); zeichne(); window.scrollTo(0, 0); zeigeKnopf(inline);
}
function stelleUm(l) { ruheBis = 0; laden = l; betreten = null; alleLetzten = false; merke.setze('ansicht', l); }
// Zieht man die Seite oben über den Rand, hält Safari die seitlich rollende Ladenreihe für nicht mehr sichtbar und zeichnet sie nicht. So lange rollt sie nicht, dann bleibt sie stehen.
addEventListener('scroll', () => $('leiste').classList.toggle('gezogen', window.scrollY < 0), { passive: true });
const markiere = () => { for (const b of $('leiste').querySelectorAll('.laden')) b.setAttribute('aria-pressed', String(b.dataset.laden === laden)); };
function zeigeKnopf(inline) {
  $('leiste').querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
/** Die Reihenfolge der Läden gilt für euch beide, wie die der Listen. */
function ordneLaeden(reihe) {
  if (reihe) { sortiert = true; speicher.schreibe(L.ordneLaeden(speicher.stand(), reihe, volle(L.zaehler(sicht(), Date.now())))); buch.notiere('laeden-sortiert'); }
  finger.clear(); zeichne();
}

/* ---------- Wischen ---------- */
/** Gewischt wird durch „Alle“ und die Läden, bei denen etwas auf der Liste steht. Leere überspringt es, man erreicht sie über die Leiste. */
function seiten(stand, jetzt) {
  if (!zuhause()) return ['alle'];
  const z = L.zaehler(stand, jetzt);
  return ['alle', ...L.leiste(stand, volle(z)).filter((l) => l === laden || z[l])].concat(laden === 'egal' || !L.ladenwahl(stand).an.has(laden) && laden !== 'alle' ? laden : []);
}
const gebaut = {}; // je Seite, was sich beim Bauen entschieden hat
const zustand = () => [betreten, hattePlan, falteOffen, alleLetzten];
const wischen = wacheWischen($('bahn'), {
  baue: (l) => {
    const vorher = [laden, ...zustand()];
    try { laden = l; betreten = null; alleLetzten = false; const teile = baueListe(sicht(), Date.now()); gebaut[l] = zustand(); return teile.filter(Boolean); } finally { [laden, betreten, hattePlan, falteOffen, alleLetzten] = vorher; }
  },
  blaettere: (l) => {
    buch.notiere('gewischt');
    gebaut[laden] = zustand(); stelleUm(l);
    if (gebaut[l]) [betreten, hattePlan, falteOffen, alleLetzten] = gebaut[l];
    zeichneKopf(sicht(), Date.now()); markiere(); zeigeKnopf('center');
  },
  angekommen: (neue, frisch) => {
    if (neue && frisch && neue === laden) { gezeigt = `${listeId} ${laden}`; suchBlick(); }
    else if (neue || laden !== $('liste').dataset.seite) { gezeigt = ''; wartet = true; }
    if (wartet) zeichne(); // inzwischen hat sich etwas geändert
  },
});

/* ---------- Meldungen ---------- */
function melde(text, { knopf, tat: nimmZurueck, auf, laden: farbe, was } = {}) {
  const geheim = privatHier() || was === 'liste-loeschen'; // Der Name einer Liste kann privat sein
  const tat = nimmZurueck && (() => { buch.notiere('zurueck', { von: was, ...(!geheim && { text }) });
    nimmZurueck(); });
  // Rücknehmbares stapelt sich: Nach „Rückgängig“ erscheint der Schritt davor. Ein bloßer Hinweis beendet den Stapel.
  meldungen = tat ? [...meldungen.filter((m) => m.tat), { text, knopf, tat, auf, farbe }] : [{ text, auf, farbe }];
  zeigeMeldungen();
}
function zeigeMeldungen() {
  clearTimeout(uhr);
  const ab = () => { if ($('meldungen').querySelector(':focus-visible')) { uhr = setTimeout(ab, 1000); return; } meldungen = []; zeichneMeldungen(); };
  if (meldungen.length) uhr = setTimeout(ab, RUECKGAENGIG_MS);
  zeichneMeldungen();
}
/** Das Kreuz am Hinweis: Er geht sofort, samt allem, was darunter noch zum Zurücknehmen lag. Abgehakt bleibt abgehakt. */
function blendeHinweisAus() {
  const mitTastatur = $('meldungen').querySelector(':focus-visible');
  clearTimeout(uhr); meldungen = []; zeichneMeldungen();
  if (mitTastatur) $('liste').querySelector('.haupt')?.focus({ preventScroll: true });
}
let gesagt = '';
function zeichneMeldungen() {
  const teile = [];
  if (frage) {
    const f = frage;
    const antwort = (ja) => () => { buch.notiere('lernfrage', { artikel: L.artikelVon(sicht(), f.id).name, laden: f.laden, ja }); frage = null; ruheBis = 0; speicher.schreibe(L.lernantwort(sicht(), f.id, f.laden, ja, Date.now())); };
    teile.push(h('div', { class: 'meldung', 'data-art': 'frage', 'data-laden': f.laden }, h('p', {}, `${L.artikelVon(sicht(), f.id).name} ab jetzt immer ${beiLaden(f.laden)}?`),
      h('button', { 'data-f': 'nein', onclick: antwort(false) }, 'Nein'), h('button', { class: 'ja', 'data-f': 'ja', onclick: antwort(true) }, 'Ja')));
  }
  if (wortfrage && !frage) {
    const antwort = (ja) => () => { fehlbuch.schalte(ja); fehlbuch.merke(wortfrage.wort); wortfrage = null; zeichneMeldungen(); if (ja) melde('Danke! So kommen neue Bilder nach'); };
    teile.push(h('div', { class: 'meldung lang', 'data-art': 'wortfrage' }, h('p', {}, `Für „${wortfrage.name}“ fehlt noch ein Bild. Soll Kauyo fehlende Bilder ab jetzt melden?`, h('span', { class: 'leiser' }, 'Dieses und künftige Wörter ohne Bild gehen dann an Kauyo, ohne deinen Namen.')),
      h('button', { 'data-f': 'nein', onclick: antwort(false) }, 'Nein'), h('button', { class: 'ja', 'data-f': 'ja', onclick: antwort(true) }, 'Ja')));
  }
  if (heimfrage && !frage && !wortfrage) {
    const antwort = (ja) => () => { heimfrage = false; merke.setze('heim', '3 '); zeichneMeldungen(); if (ja) { verlasseBlatt(); delete $('blatt').dataset.laden; zeigeHeim(); oeffneBlatt(); } };
    teile.push(h('div', { class: 'meldung lang', 'data-art': 'heimfrage' }, h('p', {}, 'Kauyo auf den Home-Bildschirm legen?', h('span', { class: 'leiser' }, 'Dann öffnest du es wie jede andere App.')),
      h('button', { 'data-f': 'nein', onclick: antwort(false) }, 'Nein'), h('button', { class: 'ja', 'data-f': 'ja', onclick: antwort(true) }, 'Zeig mir wie')));
  }
  if (nutzfrage && !frage && !wortfrage) {
    const antwort = (ja) => () => { nutzfrage = false; nutzung.schalte(ja, hatEingetragen()); zeichneMeldungen(); if (ja) melde('Danke! Abschalten kannst du es unter „Über Kauyo“, „Mithelfen“'); };
    teile.push(h('div', { class: 'meldung lang', 'data-art': 'nutzfrage' }, h('p', {}, 'Darf Kauyo mitzählen, wie du es benutzt?', h('span', { class: 'leiser' }, 'Etwa wie oft und wie lange, was du antippst und auf was für einem Gerät. Nur Summen, ohne Namen und ohne deine Listen.')),
      h('button', { 'data-f': 'nein', onclick: antwort(false) }, 'Nein'), h('button', { class: 'ja', 'data-f': 'ja', onclick: antwort(true) }, 'Ja')));
  }
  const m = meldungen.at(-1);
  if (m) teile.push(h('div', { class: 'meldung', 'data-art': 'text', 'data-laden': m.farbe }, h('p', {}, m.text),
    m.auf && h('button', { 'data-f': 'details', onclick: () => { meldungen = meldungen.filter((x) => x !== m); ruheBis = 0; m.auf(); zeigeMeldungen(); } }, 'Details'),
    m.tat && h('button', { 'data-f': 'zurueck', onclick: () => { meldungen = meldungen.filter((x) => x !== m); ruheBis = 0; m.tat(); zeigeMeldungen(); sage(`Zurückgenommen: ${m.text}`); $('liste').querySelector('.haupt')?.focus({ preventScroll: true }); } }, m.knopf),
    h('button', { class: 'schliesser', 'data-f': 'ausblenden', 'aria-label': 'Hinweis ausblenden', onclick: blendeHinweisAus }, zeichen('zu'))));
  if (fassungDa && !spaeter && !teile.length) teile.push(h('div', { class: 'meldung', 'data-art': 'fassung' }, h('p', {}, 'Neue Version'),
    h('button', { 'data-f': 'spaeter', onclick: () => { spaeter = true; zeichneMeldungen(); } }, 'Später'), h('button', { class: 'ja', 'data-f': 'neuladen', onclick: ladeNeu }, 'Aktualisieren')));
  const text = teile.map((el) => `${el.querySelector('p').textContent}${el.querySelector('[data-f=zurueck]') ? '. Rückgängig steht über der Leiste.' : ''}`).join(' ');
  if (text !== gesagt) { gesagt = text; if (text) sage(text); }
  // Steht schon eine Meldung da, wechselt nur ihr Text. Nur eine neue kommt hereingefahren.
  const da = new Set([...$('meldungen').children].map((el) => el.dataset.art));
  for (const el of teile) if (da.has(el.dataset.art)) el.classList.add('steht');
  // Taucht eine Meldung unter einem schnellen Finger auf, gilt der Tipp noch der Kachel darunter.
  if (teile.length && !$('meldungen').childElementCount) {
    $('meldungen').classList.add('frisch');
    setTimeout(() => $('meldungen').classList.remove('frisch'), 500);
  }
  for (const el of $('meldungen').children) if (!teile.some((t) => t.dataset.art === el.dataset.art)) blendeAus(el);
  ersetze($('meldungen'), ...teile);
}

/** Eine Meldung ist erledigt: Nur ihr Bild sinkt noch weg. */
function blendeAus(el) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect(), bild = el.cloneNode(true);
  bild.inert = true; bild.classList.add('steht');
  Object.assign(bild.style, { position: 'fixed', zIndex: 6, left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, pointerEvents: 'none' });
  document.body.append(bild);
  bild.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(14px) scale(.97)', opacity: 0 }], { duration: 360, easing: kurve(), fill: 'forwards' }).onfinish = () => bild.remove();
}

/* ---------- Handlungen ---------- */
function hakeAb(k, li) {
  const statt = gemeint; gemeint = null;
  if (statt !== null && statt !== k.id) {
    li = [...$('liste').querySelectorAll('.gruppe .kachel, .merk')].find((el) => el.dataset.kachel === statt); k = L.kacheln(sicht(), Date.now()).find((x) => x.id === statt);
    if (!li || !k) return; // der Tipp galt der Lücke
  }
  if (li.classList.contains('weg')) return;
  const r = L.abhaken(sicht(), k.id, { ansicht: zuhause() ? laden : 'alle', jetzt: Date.now(), ich });
  if (!r) return zeichne();
  li.classList.add('weg');
  ruheBis = Date.now() + HAKEN_MS;
  speicher.schreibe(r.ops); buch.notiere(k.merk ? 'erledigt' : !zuhause() ? 'haken-liste' : laden === 'alle' ? 'haken-alle' : 'haken-laden');
  const neu = zuhause() && L.lernfrage(sicht(), k.id);
  if (neu) {
    // Wer nicht antwortet, wird beim nächsten Kauf wieder gefragt. Die Frage soll nicht ewig über der Liste liegen.
    const f = frage = { id: k.id, laden: neu };
    setTimeout(() => { if (frage === f) { frage = null; zeichneMeldungen(); } }, FRAGE_MS);
  }
  melde(`${k.name} ${zuhause() && !k.merk ? 'gekauft' : 'erledigt'}`, { was: 'abhaken', knopf: 'Rückgängig', tat: () => { if (frage?.id === k.id) frage = null; speicher.schreibe(r.zurueck); }, laden: zuhause() && (laden === 'alle' ? k.laden : laden) });
}

/** Abgelegt in einem Abschnitt oder auf einem Laden in der Leiste. */
function verschiebe(k, { laden: aufLaden, abschnitt, reihe }) {
  // Ohne Gruppen ändert Ziehen nur die Reihenfolge, nicht den Laden.
  buch.notiere('gezogen');
  if (!aufLaden && abschnitt === 'alle') return speicher.schreibe(L.verschiebe(sicht(), k.id, { reihe, jetzt: Date.now() }).ops);
  const wo = aufLaden || abschnitt, r = L.verschiebe(sicht(), k.id, { reihe, liste: listeId, jetzt: Date.now(), ...(zuhause() ? { laden: wo } : { kategorie: wo }) });
  speicher.schreibe(r.ops);
  if (wo === (zuhause() ? k.laden : k.kategorie)) return;
  if (frage?.id === k.id) frage = null;
  if (zuhause()) buch.notiere('laden', { artikel: k.name, von: k.laden, nach: wo, wie: 'gezogen' });
  melde(zuhause() ? `${k.name}: künftig ${beiLaden(wo)}` : `${k.name}: jetzt unter „${wo}“`, { was: 'verschieben', knopf: 'Rückgängig', tat: () => speicher.schreibe(r.zurueck), laden: zuhause() && wo });
}

/** Einträge einer gelöschten Liste nach Hause holen. Mit Bedacht: Eine ganz neue Liste vom anderen kommt vielleicht einen Moment nach ihren Artikeln an. */
let heimUhr = 0;
function holeHeimlose() {
  // Erst wenn auch die eigenen privaten Listen da sind: Sonst sähe Privates heimatlos aus.
  const bereit = () => { if (!zugang) return true; const s = speicher.status(); return s.verbunden && s.privat !== null; }, nach = () => (bereit() ? L.zieheNach(speicher.stand(), ich) : []);
  const heimlos = () => (bereit() ? L.holeHeim(speicher.stand(), { ich, jetzt: Date.now() }) : { ops: [], namen: [] });
  if (heimUhr || (!heimlos().ops.length && !nach().length)) return;
  heimUhr = setTimeout(() => {
    heimUhr = 0; speicher.schreibe(nach());
    const { ops, namen } = heimlos();
    if (!ops.length) return;
    speicher.schreibe(ops);
    melde(namen.length === 1 ? `${namen[0]}: Liste gelöscht, jetzt unter „Zuhause“` : `${namen.length} Artikel: Liste gelöscht, jetzt unter „Zuhause“`);
  }, 4000);
}

function trageEin(name, notiz = '', fuer = null) {
  const hier = listeId; sicht(); if (listeId !== hier) return null; // die Liste ist gerade verschwunden
  const r = L.eintragen(sicht(), name, { jetzt: Date.now(), ich, neueId, fuer, ansicht: fuer || (zuhause() ? laden : 'alle'), liste: listeId, notiz });
  if (!r) return null;
  const kannte = !!sicht().artikel[r.id] || !eigen({ name });
  speicher.schreibe(r.ops); buch.notiere($('eingabe').open ? 'eingetragen' : 'eingetragen-liste');
  if (!kannte) buch.notiere('unbekannt', { artikel: name });
  if (!r.schonDa && !privatHier()) fehltBild(r.id); // Privates wird auch nicht gezählt
  const k = L.kacheln(sicht(), Date.now()).find((x) => x.id === r.id);
  const wo = zuhause() ? beiLaden(k.laden) : `auf „${dieseListe().name}“`, was = notiz && k.notiz ? `${k.name} (${k.notiz})` : k.name;
  // Ohne „steht“: Das passt für „Brot“ und für „Bananen“.
  const text = !r.schonDa && k.merk ? `${was}: als Erinnerung${zuhause() && k.laden !== 'egal' ? ` ${beiLaden(k.laden)}` : ''}` : !r.schonDa ? `${was}: ${k.nurDiesmal ? 'diesmal' : 'jetzt'} ${wo}` : r.hierher ? `${was}: diesmal ${wo}` : r.ops.length ? `${was}: Menge geändert` : zuhause() ? `${was}: schon auf der Liste, ${wo}` : `${was}: schon ${wo}`;
  if (!$('eingabe').open) melde(text, { laden: zuhause() && k.laden, auf: () => zeigeBlatt(r.id), was: 'eintragen', ...(r.zurueck.length > 0 && { knopf: 'Rückgängig', tat: () => speicher.schreibe(r.zurueck) }) });
  return { text, id: r.id, name: k.name, neu: !r.schonDa, hierher: r.hierher, zurueck: r.zurueck };
}
/** Kein Bild dafür? Mit Erlaubnis merkt es sich die App. Sonst fragt sie einmal, sobald die Liste wieder frei zu sehen ist. */
let wortUhr = 0;
function fehltBild(id) {
  const a = L.artikelVon(sicht(), id), wort = !a.symbol && !L.kacheln(sicht(), Date.now()).find((k) => k.id === id)?.merk && wortFuer(a.name);
  if (!wort) return;
  if (!fehlbuch.darfFragen()) return fehlbuch.merke(wort);
  if (wortUhr) return;
  wortUhr = setInterval(() => {
    if (document.hidden || meldungen.length || frage || document.querySelector('dialog[open]')) return;
    clearInterval(wortUhr); wortUhr = 0; fehlbuch.gefragt();
    const f = wortfrage = { name: a.name, wort };
    setTimeout(() => { if (wortfrage === f) { wortfrage = null; zeichneMeldungen(); } }, FRAGE_MS);
    zeichneMeldungen();
  }, 700);
}
/** Ob mitgezählt werden darf, fragt Kauyo, wenn jemand eine Weile da ist und gerade nichts anderes ansteht. */
let nutzfrage = false, nutzUhr = 0;
const hatEingetragen = () => [...Object.values(sicht().liste), ...Object.values(sicht().kaeufe)].some((e) => e.von === ich);
function frageNutzung() {
  if (nutzUhr || !nutzung.darfFragen()) return;
  let ruhig = 0;
  nutzUhr = setInterval(() => {
    if (anmeldung !== 'ja' || !ich || document.hidden || meldungen.length || frage || wortfrage || heimfrage || wegUhr || document.querySelector('dialog[open], .start')) return;
    if (++ruhig < 15) return;
    clearInterval(nutzUhr); nutzUhr = 0; if (!nutzung.darfFragen()) return;
    nutzung.gefragt(); nutzfrage = true; zeichneMeldungen();
    setTimeout(() => { if (nutzfrage) { nutzfrage = false; zeichneMeldungen(); } }, 2 * FRAGE_MS);
  }, 1000);
}
/** Alles aus dem Eingabefeld, zurück kommen der Text für die Meldung und, bei genau einem Artikel, dessen Kennung. `statt` ist ein angetippter Vorschlag für den letzten Teil. */
function trageEinText(eingabe, statt, fuer) {
  const teile = L.zerlege(sicht(), eingabe).filter((t, i, alle) => /\p{L}/u.test(t.name) || (statt && i === alle.length - 1));
  if (statt) teile.splice(-1, 1, { notiz: teile.at(-1)?.notiz || '', name: statt });
  const neu = teile.map((t) => trageEin(t.name, t.notiz, fuer)).filter(Boolean);
  if (neu.length < 2) return neu[0] || null;
  const alt = neu.filter((t) => !t.neu).length, frisch = neu.length - alt;
  return { text: !alt ? `${frisch} Artikel eingetragen` : !frisch ? `Alle ${alt} standen schon auf der Liste` : `${frisch} eingetragen, ${alt} ${alt === 1 ? 'stand' : 'standen'} schon drauf`, neu: true, zurueck: neu.flatMap((t) => t.zurueck) };
}

const wiederDrauf = (id) => L.wiederDrauf(sicht(), id);
function nimmHerunter(id, name) {
  const weg = wiederDrauf(id);
  speicher.schreibe(L.vonDerListe(sicht(), id)); buch.notiere('heruntergenommen');
  melde(`${name} von der Liste genommen`, { was: 'herunternehmen', knopf: 'Rückgängig', tat: () => speicher.schreibe(weg) });
}

/* ---------- Eintragen ---------- */
// Die Tastatur liegt auf dem iPhone über der Seite, das Eingabefeld soll genau auf ihr sitzen. Läge es beim Antippen noch
// unter ihr, würde das iPhone die ganze Seite verschieben. Darum startet es gleich auf der zuletzt gemessenen Höhe.
const setzeUnten = (px, sicht) => { const st = document.documentElement.style; st.setProperty('--unten', `${px}px`); st.setProperty('--sicht', `${sicht}px`); };
function messeTastatur() {
  const v = window.visualViewport, hoehe = document.documentElement.clientHeight;
  if (!v) return;
  const unten = Math.max(0, Math.round(hoehe - v.height - v.offsetTop));
  const tastatur = Math.round(hoehe - v.height); // auch dann richtig, wenn die Seite gerade verschoben ist
  if (tastatur > 150) merke.setze('tastatur', String(tastatur));
  setzeUnten(unten, v.height);
}
for (const art of ['resize', 'scroll']) window.visualViewport?.addEventListener(art, () => { if ($('eingabe').open) messeTastatur(); });
function vorTastatur() {
  if (!window.visualViewport || !matchMedia('(hover: none)').matches) return setzeUnten(0, window.innerHeight);
  const hoehe = document.documentElement.clientHeight, unten = Math.min(Number(merke.lies('tastatur')) || Math.round(hoehe * .47), Math.round(hoehe * .6));
  setzeUnten(unten, hoehe - unten);
  setTimeout(() => { if ($('eingabe').open) messeTastatur(); }, 900); // keine Bildschirmtastatur: ganz nach unten
}
/** Getippt, aber nicht eingetragen: Wer das Blatt aus Versehen wegzieht, findet es beim nächsten Öffnen wieder. */
let entwurf = '', entwurfVon = ''; // `entwurfVon`: Auf einer privaten Liste Getipptes bleibt dort
/** Geht die App in den Hintergrund, kann das iPhone sie beenden. Getipptes überlebt das: der Entwurf vier Stunden, die Notiz im Blatt für immer. */
const ENTWURF_MS = 4 * 3600e3;
try { const e = JSON.parse(merke.lies('entwurf')); if (e?.text && Date.now() - e.am < ENTWURF_MS) { entwurf = e.text; entwurfVon = e.von || ''; } } catch { /* unlesbar */ }
function sichereGetipptes() {
  const text = $('eingabe').open ? $('eingabe').querySelector('input')?.value.trim() || '' : entwurf;
  if (text || merke.lies('entwurf')) merke.setze('entwurf', text && JSON.stringify({ text, am: Date.now(), von: $('eingabe').open ? (privatHier() ? listeId : '') : entwurfVon }));
  if (document.activeElement?.id === 'notiz') blattSichere?.();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) sichereGetipptes(); }); window.addEventListener('pagehide', sichereGetipptes);
/** `fuer`: der Laden, an dessen Abschnitt das Plus angetippt wurde. Er steht dann oben, und alles Eingetragene landet dort. */
function zeigeEingabe(fuer = null) {
  const feld = h('input', { class: 'text', type: 'text', placeholder: fuer ? jeHier('Was braucht ihr?', 'Was brauchst du?') : 'z. B. Brot, 2 Gurken', 'aria-label': jeHier('Was braucht ihr?', 'Was brauchst du?'), autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done', maxlength: 200 });
  const dazu = h('p', { class: 'dazu', 'aria-live': 'polite' }), treffer = h('div', { class: 'treffer' }), gleich = h('div', { class: 'gleich', hidden: true });
  const symbol = h('span', { class: 'ebenbild', hidden: true }), zurueck = h('button', { class: 'zurueck', 'data-f': 'gleich-zurueck', hidden: true }, 'Rückgängig');
  const eben = h('div', { class: 'eben' }, h('div', { class: 'ebenkopf' }, symbol, dazu, zurueck), gleich);
  if (fuer) buch.notiere('plus-am-laden');
  const nimm = (statt) => {
    const t = trageEinText(feld.value, statt, fuer);
    if (t) feld.value = '';
    ohneDetails(); male();
    if (t) zeigeEben(t.text, { id: t.id, tat: t.zurueck.length > 0 && (() => { buch.notiere('zurueck', { von: 'eintragen', text: t.text }); speicher.schreibe(t.zurueck); return t.neu ? (t.name ? `${t.name}: wieder entfernt` : 'Zurückgenommen') : t.hierher ? `${t.name}: wieder ${beiLaden(L.kacheln(sicht(), Date.now()).find((k) => k.id === t.id).laden)}` : `${t.name}: Menge wie vorher`; }) });
    feld.focus();
  };
  /** Wächst das Blatt, lässt das iPhone den Schreibstrich dort stehen, wo das Feld vorher war. Ein kurz gesetztes Zeichen holt ihn nach. */
  const setzeStrich = () => requestAnimationFrame(() => {
    if (feld.value) return;
    feld.value = ' '; requestAnimationFrame(() => { if (feld.value === ' ') feld.value = ''; });
  });
  const ohneDetails = () => { eben.classList.remove('da'); symbol.hidden = zurueck.hidden = gleich.hidden = true; $('eingabe').style.height = ''; };
  /** Was gerade passiert ist, steht in einem eigenen Feld in der Farbe des Ladens, mit „Rückgängig“. `tat` nimmt es zurück und sagt, was dann gilt.
      Das Blatt behält seine Höhe: Sonst rückten die Vorschläge unter dem Finger weg. */
  function zeigeEben(text, { id, tat }) {
    const a = id && L.artikelVon(sicht(), id), k = id && L.kacheln(sicht(), Date.now()).find((x) => x.id === id);
    $('eingabe').style.height = `${$('eingabe').offsetHeight}px`;
    eben.dataset.laden = zuhause() && k ? k.laden : 'liste';
    eben.classList.add('da'); dazu.textContent = text;
    symbol.hidden = !a; symbol.replaceChildren(...(a ? [bild(a)] : []));
    zurueck.hidden = !tat; zurueck.onclick = () => { const danach = tat(); ohneDetails(); male(); dazu.textContent = danach; feld.focus(); };
    if (k) mitDetails(id);
    if (treffer.clientHeight >= 120) return;
    $('eingabe').style.height = ''; // zu wenig Platz für die Vorschläge: Dann wächst es doch
    setzeStrich();
  }
  /** Gleich nach dem Eintragen: Menge und Übliches mit einem Tipp, alles Weitere hinter „Details“. Wer weitertippt, sieht es nicht mehr. */
  function mitDetails(id) {
    const k = L.kacheln(sicht(), Date.now()).find((x) => x.id === id);
    if (!k) return ohneDetails();
    const chip = (text, an, notiz) => h('button', { class: 'chip', 'data-f': `gleich-${text}`, 'aria-pressed': String(an), onclick: () => {
      speicher.schreibe(L.bearbeite(sicht(), id, { notiz })); dazu.textContent = `${k.name}${notiz ? ` (${notiz})` : ''}: ${zuhause() ? beiLaden(k.laden) : 'auf der Liste'}`; mitDetails(id); feld.focus();
    } }, text), rollt = gleich.dataset.id === id ? gleich.scrollLeft : 0;
    gleich.replaceChildren(
      h('button', { class: 'chip', 'data-f': 'gleich-details', 'aria-label': `Details zu ${k.name}`, onclick: () => { schliesse($('eingabe')); zeigeBlatt(id); } }, 'Details'),
      // Kein Schalter: Der Knopf sagt, was er tut. Was gerade gilt, steht schon in der Zeile darüber.
      ...(k.merk || eigen(k) ? [h('button', { class: 'chip', 'data-f': 'gleich-merk', onclick: () => {
        speicher.schreibe(L.setzeMerk(sicht(), id, !k.merk));
        const { laden: dort } = L.kacheln(sicht(), Date.now()).find((x) => x.id === id);
        dazu.textContent = `${k.name}: ${!k.merk ? 'als Erinnerung' : zuhause() ? `jetzt ${beiLaden(dort)}` : 'als Einkauf'}`;
        symbol.replaceChildren(bild(L.artikelVon(sicht(), id)));
        if (zuhause()) eben.dataset.laden = dort;
        mitDetails(id); feld.focus();
      } }, k.merk ? 'Doch ein Einkauf' : 'Als Erinnerung')] : []),
      ...k.merk ? [] : [...[1, 2, 3].map((n) => chip(String(n), L.mengeVon(k.notiz) === n, L.mitMenge(k.notiz, n))),
      ...detailsVon(k.name, k.kategorie).map((d) => chip(d, L.hatDetail(k.notiz, d), L.mitDetail(k.notiz, d)))]);
    gleich.dataset.id = id; gleich.hidden = false; gleich.scrollLeft = rollt;
  }
  // Getipptes geht mit diesem Knopf nie verloren: Steht etwas im Feld, trägt er es ein.
  const knopf = h('button', { class: 'fertig' }, 'Fertig');
  const zeile = (a, k) => h('li', {}, h('button', { class: 'zeile', onclick: () => nimm(a.alle ? undefined : a.name) }, a.neu ? h('span', { class: 'bild' }, zeichen('plus')) : bild(a), h('span', { class: 'name' }, a.text || a.name, a.auch && h('span', { class: 'auch' }, ` (${a.auch})`), a.menge && h('span', { class: 'auch' }, ` ${a.menge}`)),
    k && h('span', { class: 'wo', 'data-laden': zuhause() ? k.laden : 'liste' }, zuhause() ? `auf der Liste, ${ladenName(k.laden)}` : 'auf der Liste')));
  let zahlUhr = 0, vor = null; // Die Vorschläge stehen fest, solange das Feld offen ist. So trifft auch ein schneller zweiter Tipp.
  const vorschlag = (a, k) => h('li', {}, h('button', { class: 'chip vorschlag', 'data-laden': k && (zuhause() ? k.laden : 'liste'), 'aria-pressed': String(!!k), onclick: () => {
    if (!k) return nimm(a.name);
    const weg = wiederDrauf(a.id);
    speicher.schreibe(L.vonDerListe(sicht(), a.id)); ohneDetails(); male();
    zeigeEben(`${a.name}: von der Liste genommen`, { id: a.id, tat: () => { speicher.schreibe(weg); return `${a.name}: wieder auf der Liste`; } }); feld.focus();
  } }, k ? h('span', { class: 'bild', 'aria-hidden': 'true' }, zeichen('haken')) : bild(a), a.name));
  function male() {
    const stand = sicht(), teile = /[,;]\s*$/.test(feld.value) ? [] : L.zerlege(stand, feld.value), { name: text, notiz: menge } = teile.at(-1) || { name: '' }, id = normalisiere(text);
    knopf.textContent = /\p{L}/u.test(feld.value) ? 'Eintragen' : 'Fertig';
    const da = new Map(L.kacheln(stand, Date.now()).map((k) => [k.id, k]));
    if (!id) {
      vor ??= L.vorschlaege(stand, Date.now(), { anfang: zuhause(), laden: fuer });
      treffer.replaceChildren(...(vor.length ? [!fuer && h('h2', {}, jeHier('Braucht ihr vermutlich', 'Brauchst du vermutlich')), h('ul', { class: 'wahl' }, vor.map((a) => vorschlag(a, da.get(a.id))))].filter(Boolean) : []));
      return;
    }
    const liste = L.suche(stand, text);
    const neu = liste.some((a) => a.id === L.artikelId(stand, text)) ? [] : [{ name: text, text: `„${text}“ eintragen`, neu: true }];
    if (!/\p{L}/u.test(text)) neu.length = 0;
    if (teile.length > 1) neu.unshift({ alle: true, name: '+', symbol: '🛒', text: `Alle ${teile.length} eintragen` });
    clearTimeout(zahlUhr); zahlUhr = setTimeout(() => sage(liste.length > 1 ? `${liste.length} Vorschläge über dem Feld` : liste.length ? 'Ein Vorschlag über dem Feld' : 'Kein Vorschlag'), 900);
    treffer.replaceChildren(h('ul', {}, [...neu, ...liste].map((a) => zeile(a.alle ? a : { ...a, menge }, da.get(a.id)))));
  }
  feld.addEventListener('input', () => { dazu.textContent = ''; ohneDetails(); male(); treffer.scrollTop = 0; });
  $('eingabe').replaceChildren(
    h('form', { class: 'suchzeile', onsubmit: (e) => { e.preventDefault(); if (/\p{L}/u.test(feld.value)) nimm(); else schliesse($('eingabe')); } },
      feld, knopf));
  $('eingabe').prepend(...(fuer ? [h('h2', { class: 'fuer', 'data-laden': fuer }, `Eintragen ${beiLaden(fuer)}`)] : []), treffer, eben); rolleSelbst(treffer); rolleSelbst(gleich, true); $('eingabe').style.height = '';
  if (entwurfVon && entwurfVon !== listeId) entwurf = '';
  const hier = listeId, privat = privatHier();
  feld.value = entwurf; entwurf = entwurfVon = '';
  male();
  const stelle = window.scrollY, seite = document.documentElement;
  seite.classList.add('tippt'); document.body.scrollTop = stelle;
  $('eingabe').addEventListener('close', () => { entwurf = feld.value.trim(); entwurfVon = privat ? hier : ''; seite.classList.remove('tippt'); window.scrollTo(0, stelle); ruhtBis = Date.now() + 450; }, { once: true });
  // Ohne `preventScroll` rückt das iPhone das Feld bei jedem zweiten Öffnen in die Mitte und schiebt die Liste dahinter weg (im Simulator gemessen, 24.12.2026).
  vorTastatur(); oeffne($('eingabe')); feld.focus({ preventScroll: true });
}

/* ---------- Artikelblatt ---------- */
/** Vor dem Löschen einmal nachfragen: Beim ersten Tippen steht die Frage auf dem Knopf, erst das zweite gilt. Ein schneller Doppeltipp zählt als einer. */
const nachfrage = () => {
  let ab = 0;
  return (knopf, text) => {
    if (!ab) { ab = Date.now() + 800; knopf.textContent = text; knopf.classList.add('gleich-frei'); return false; }
    return Date.now() >= ab;
  };
};
/** Einen Platz nach vorn, ohne zu ziehen. null: steht schon vorn. */
const einsVor = (reihe, id) => { const i = reihe.indexOf(id); if (i < 1) return null; const r = [...reihe]; [r[i - 1], r[i]] = [r[i], r[i - 1]]; return r; };
function ruecke(k) {
  const ul = [...$('liste').querySelectorAll('.kacheln')].find((u) => [...u.children].some((x) => x.dataset.kachel === k.id)), reihe = ul && einsVor([...ul.children].map((x) => x.dataset.kachel), k.id);
  if (!reihe) return sage(`${k.name} steht schon ganz vorn`);
  const ort = ul.closest('.gruppe').dataset.abschnitt;
  speicher.schreibe(L.verschiebe(sicht(), k.id, { reihe, liste: listeId, jetzt: Date.now(), ...(ort === 'alle' ? {} : zuhause() ? { laden: ort } : { kategorie: ort }) }).ops); sage(`${k.name}: Platz ${reihe.indexOf(k.id) + 1} von ${reihe.length}`);
}
/** Getipptes sichern und das Blatt für den nächsten Inhalt frei machen. */
/** Wer den Laden in den Details ändert, sieht nach dem Schließen, was jetzt gilt, und kann es zurücknehmen. Bei mehreren Wechseln zählt der letzte. */
function meldeLaden() {
  const w = ladenWechsel; ladenWechsel = null;
  if (!w || blattId !== w.id || !zuhause()) return;
  const k = L.kacheln(sicht(), Date.now()).find((x) => x.id === w.id), a = L.artikelVon(sicht(), w.id), jetzt = k ? k.nurDiesmal || k.stammladen : a.stammladen;
  if ((w.drauf && !k) || (jetzt === w.laden && !!k?.nurDiesmal === w.diesmal)) return;
  melde(`${a.name}: ${k?.nurDiesmal ? 'diesmal' : 'künftig'} ${beiLaden(jetzt)}`, { was: 'laden', laden: jetzt, knopf: 'Rückgängig', tat: () => speicher.schreibe(L.ladenWieVorher(w.vorher, speicher.stand(), w.id)) });
}
let ladenWechsel = null;
function verlasseBlatt() { blattSichere?.(); blattSichere = null; blattId = null; benennt = false; }
function zeigeBlatt(id) {
  verlasseBlatt();
  blattId = id; benennt = false; blattOhne = !L.kacheln(sicht(), Date.now()).some((k) => k.id === id);
  blattVorher = L.artikelVon(sicht(), id).stammladen;
  nurDiesmal = !!L.kacheln(sicht(), Date.now()).find((k) => k.id === id)?.nurDiesmal;
  buch.notiere('details'); zeichneBlatt();
  if (blattId && !$('blatt').open) oeffneBlatt();
}
/* Blatt und Eingabe gehen weich auf und zu. Öffnen macht die CSS, schließen das hier. */
let abgang = null;
/** Bewegungen beginnen erst, wenn der neue Inhalt gemalt ist: Sonst fehlen am Anfang Bilder und es springt. */
function wennGemalt(lauf, gilt = () => true) {
  for (const a of lauf) a.pause();
  requestAnimationFrame(() => requestAnimationFrame(() => { if (gilt()) for (const a of lauf) a.play(); }));
}
/** Läuft gerade, wenn ein Blatt heraufkommt oder nach dem Ziehen zurückfedert. */
let fahrt = null;
function fahre(dialog, von, dauer) {
  fahrt?.cancel();
  const mein = fahrt = treibe(dialog, von, 0, dauer, kurve());
  mein.dialog = dialog;
  mein.onfinish = () => { mein.cancel(); if (fahrt === mein) fahrt = null; };
  return mein;
}
let ausloeser = null;
function oeffne(dialog) {
  if (!document.activeElement?.closest('dialog')) ausloeser = document.activeElement?.dataset?.f || null;
  if (!abgang || abgang.dialog === dialog) abgang?.(); // Geht gerade das andere hinaus, gleitet es darunter zu Ende
  dialog.showModal();
  let lauf = dialog.getAnimations({ subtree: true });
  const auf = kannTreiben && lauf.find((a) => a.animationName === 'herauf');
  if (auf) { auf.cancel(); lauf = [...lauf.filter((a) => a !== auf), fahre(dialog, dialog.offsetHeight, 560)]; }
  wennGemalt(lauf, () => dialog.open && (!auf || lauf.at(-1) === fahrt));
}
const oeffneBlatt = () => oeffne($('blatt'));
new MutationObserver(() => { const t = $('blatt').querySelector(':scope > :not([hidden], .geist) h2, h2')?.textContent; if (t) $('blatt').setAttribute('aria-label', t); }).observe($('blatt'), { childList: true });
const schliesseBlatt = () => schliesse($('blatt'));
/** Sofort zu und bedienbar, nur das Bild gleitet noch hinaus. Es startet da, wo es gerade steht: halb offen oder halb heruntergezogen. */
function schliesse(dialog) {
  if (!dialog.open) return;
  const { transform, opacity } = getComputedStyle(dialog), dunkel = getComputedStyle(dialog, '::backdrop').opacity;
  const mitte = dialog === $('blatt') && !matchMedia('(max-width: 699px)').matches;
  const steht = fahrt?.dialog === dialog ? fahrt.stand() : new DOMMatrix(transform).m42;
  dialog.close(); abgang?.(); fahrt?.cancel(); fahrt = null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const schleier = h('div', { class: 'schleier' }), zeit = { duration: mitte ? 340 : 460, easing: kurve(), fill: 'forwards' };
  document.body.append(schleier); dialog.classList.add('geht');
  // Die Eingabe steht über der Tastatur und muss auch deren Höhe noch hinunter.
  const bild = kannTreiben && !mitte ? treibe(dialog, steht, dialog.offsetHeight + (parseFloat(getComputedStyle(dialog).bottom) || 0), zeit.duration, zeit.easing) : dialog.animate([{ transform, opacity }, mitte ? { transform: 'scale(.95)', opacity: 0 } : { transform: `translateY(calc(100% + ${dialog.id === 'eingabe' ? 'var(--unten, 0px)' : '0px'}))`, opacity: 1 }], zeit);
  if (kannTreiben && opacity < 1) dialog.animate([{ opacity }, { opacity: 1 }], 160);
  schleier.animate([{ opacity: dunkel }, { opacity: 0 }], zeit);
  abgang = () => { abgang = null; dialog.classList.remove('geht'); bild.cancel(); schleier.remove(); };
  abgang.dialog = dialog; bild.onfinish = abgang;
  // Geschlossen wandert es in eine andere Ebene und wird neu gemalt. Liefe die Zeit da schon, fehlten die ersten Bilder.
  const mein = abgang; wennGemalt([bild, ...schleier.getAnimations()], () => abgang === mein);
}

function zeichneBlatt() {
  blattWartet = false;
  if (benennt) return; // Getipptes nicht wegwerfen
  const stand = sicht(), jetzt = Date.now(), id = blattId;
  // Aus „Alle Artikel“ geöffnet, steht er vielleicht nicht auf der Liste: Dann geht es nur um den Laden und, hinter dem Stift, um Name, Symbol und Kategorie.
  const drauf = L.kacheln(stand, jetzt).find((x) => x.id === id), a = blattOhne && id && L.artikelVon(stand, id);
  const k = drauf || (a && { ...a, id, laden: a.stammladen, notiz: '' });
  if (!k) { if ($('blatt').open) schliesseBlatt(); blattId = null; return; }
  /** Eine getippte Notiz geht nie verloren, egal welcher Knopf als Nächstes kommt. */
  const schreibe = (aendere) => { sichere(); gleitet?.(); const vorher = blattHoehe(); speicher.schreibe(aendere(sicht())); zeichneBlatt(); if (vorher !== null && $('blatt').open) gleiteBlatt(vorher); };
  $('blatt').dataset.laden = zuhause() ? k.laden : 'liste';
  const merkeWechsel = () => { if (ladenWechsel?.id !== id) ladenWechsel = { id, vorher: speicher.stand(), laden: k.nurDiesmal || k.stammladen, diesmal: !!k.nurDiesmal, drauf: !!drauf }; };
  // Beim Planen zu Hause stört der große Knopf. Er kommt, sobald man im Laden ist.
  const nichts = drauf && (laden !== 'alle' || L.standort(stand, ich, jetzt) === k.laden) && L.gibtsNicht(stand, id, { ansicht: laden, jetzt });
  const hier = laden === 'alle' ? k.laden : laden;
  const gewaehlt = k.nurDiesmal || k.stammladen;
  const notiz = h('input', { id: 'notiz', class: 'text', type: 'text', value: k.notiz, placeholder: 'Menge, Beschreibung …', 'aria-label': 'Menge und Beschreibung', autocomplete: 'off', enterkeyhint: 'done', maxlength: 80 });
  let gesichert = k.notiz;
  const sichere = () => {
    const text = notiz.value.trim();
    if (text === gesichert) return;
    gesichert = text; blattRuht = true;
    speicher.schreibe(L.bearbeite(sicht(), id, { notiz: text }));
    blattRuht = false;
  };
  blattSichere = sichere;
  // Hier nicht neu zeichnen: Der Tipp, der das Feld verlässt, soll seinen Knopf noch treffen.
  notiz.addEventListener('change', sichere);
  notiz.addEventListener('keydown', (e) => { if (e.key === 'Enter') { sichere(); schliesseBlatt(); } });
  const merkmal = (feld, text) => h('button', { class: 'chip', 'data-f': feld, 'aria-pressed': String(k[feld]), onclick: () => schreibe((s) => L.bearbeite(s, id, { [feld]: !k[feld] })) }, fahne(feld), text);
  /** Ab welchem Tag? Montag und Donnerstag beginnen die meisten Angebote, alles andere geht über den Kalender. */
  const abWann = () => {
    const jetztMs = Date.now(), tage = [L.naechster(1, jetztMs), L.naechster(4, jetztMs)].sort(), ab = k.ab > L.tagVon(jetztMs) ? k.ab : null, eigener = ab && !tage.includes(ab);
    const setze = (tag) => schreibe((s) => L.bearbeite(s, id, { angebotAb: tag })), text = h('span', {}, eigener ? `${TAGE[mittags(ab).getDay()]} ${kurzesDatum(ab)}` : 'Datum …');
    // Während der Kalender offen ist, bleibt das Blatt stehen: Ein neues Feld würde ihn schließen.
    const waehle = (e) => {
      const tag = e.currentTarget.value > L.tagVon(Date.now()) ? e.currentTarget.value : null;
      blattRuht = true; speicher.schreibe(L.bearbeite(sicht(), id, { angebotAb: tag })); blattRuht = false;
      text.textContent = tag ? `${TAGE[mittags(tag).getDay()]} ${kurzesDatum(tag)}` : 'Datum …';
      for (const b of $('blatt').querySelectorAll('.abwann .chip')) b.setAttribute('aria-pressed', String(tag ? b.dataset.f === 'ab-datum' : b.dataset.f === 'ab-jetzt'));
    };
    return h('div', { class: 'abwann' }, h('p', { class: 'ueber' }, 'Ab wann?'), h('div', { class: 'wahl' },
      h('button', { class: 'chip', 'data-f': 'ab-jetzt', 'aria-pressed': String(!ab), onclick: () => setze(null) }, 'Jetzt'),
      tage.map((tag) => h('button', { class: 'chip', 'data-f': `ab-${tag}`, 'aria-pressed': String(tag === ab), onclick: () => setze(tag) }, `${TAGE[mittags(tag).getDay()]} ${kurzesDatum(tag)}`)),
      h('label', { class: 'chip datum', 'data-f': 'ab-datum', 'aria-pressed': String(!!eigener) }, text, h('input', { type: 'date', 'aria-label': 'Angebot ab einem anderen Tag', min: L.naechster((new Date(jetztMs).getDay() + 1) % 7, jetztMs), value: eigener ? ab : '', onclick: (e) => { try { e.currentTarget.showPicker?.(); } catch { /* öffnet sich auch so */ } }, onchange: waehle }))));
  };
  ersetze($('blatt'),
    h('div', { class: 'blattkopf' }, bild(k), h('h2', { tabindex: -1, autofocus: true }, k.name),
      h('button', { class: 'rund', 'data-f': 'benennen', 'aria-label': 'Artikel bearbeiten: Name, Symbol, Kategorie', onclick: () => { sichere(); wandle(zeigeBenennen); } }, zeichen('stift')), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    drauf && h('div', { class: 'feld' }, h('div', { class: 'textzeile' }, notiz, h('button', { class: 'leeren', 'aria-label': 'Beschreibung leeren', onclick: () => { notiz.value = ''; schreibe(() => []); } }, zeichen('zu'))),
      !k.merk && h('div', { class: 'wahl notizzeile' }, [1, 2, 3].map((n) => h('button', { class: 'chip', 'data-f': `menge-${n}`, 'aria-label': `Menge ${n}`, 'aria-pressed': String(L.mengeVon(k.notiz) === n), onclick: () => { notiz.value = L.mitMenge(notiz.value, n); schreibe(() => []); } }, String(n))),
        detailsVon(k.name, k.kategorie).map((d) => h('button', { class: 'chip', 'data-f': `detail-${d}`, 'aria-pressed': String(L.hatDetail(k.notiz, d)), onclick: () => { notiz.value = L.mitDetail(notiz.value, d); schreibe(() => []); } }, d))),
      h('div', { class: 'wahl merkmale' }, merkmal('dringend', 'Dringend'), !k.merk && merkmal('angebot', 'Angebot'), !k.merk && merkmal('wennspasst', 'Wenn’s passt')), !k.merk && k.angebot && abWann(),
      (k.merk || eigen(k)) && h('label', { class: 'schalter' }, 'Erinnerung, kein Einkauf', h('input', { type: 'checkbox', 'data-f': 'merk', checked: k.merk, onchange: () => schreibe((s) => L.setzeMerk(s, id, !k.merk)) }))),
    zuhause() && h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Laden'),
      nichts && h('button', { class: 'fehlt', 'data-laden': hier, 'data-f': 'fehlt', onclick: () => {
        ladenWechsel = null; sichere(); speicher.schreibe(nichts.ops); schliesseBlatt(); buch.notiere('laden', { artikel: k.name, von: hier, nach: nichts.ziel, wie: 'gibts-nicht' });
        melde(nichts.ziel === k.laden ? `${k.name}: weiter ${beiLaden(nichts.ziel)}` : `${k.name}: jetzt ${beiLaden(nichts.ziel)}`, { was: 'gibts-nicht', knopf: 'Rückgängig', tat: () => speicher.schreibe(nichts.zurueck), laden: nichts.ziel });
      } }, `Gibt’s ${laden === 'alle' ? beiLaden(hier) : 'hier'} nicht`, h('span', {}, nichts.ziel === k.laden ? `Bleibt ${beiLaden(nichts.ziel)} auf der Liste` : `Dann weiter ${beiLaden(nichts.ziel)}`)),
      h('div', { class: 'wahl', role: 'group', 'aria-label': 'Laden' }, L.laeden(stand).map((l) => h('button', { class: 'chip', 'data-laden': l, 'data-f': `wahl-${l}`, 'aria-pressed': String(l === gewaehlt), onclick: () => { if (l !== gewaehlt) buch.notiere('laden', { artikel: k.name, von: gewaehlt, nach: l, wie: nurDiesmal ? 'nur-diesmal' : 'details' }); merkeWechsel(); schreibe((s) => L.setzeLaden(s, id, l, nurDiesmal, Date.now())); } }, ladenName(l)))),
      drauf && h('label', { class: 'schalter' }, 'Nur für diesen Einkauf', h('input', { type: 'checkbox', 'data-f': 'nurdiesmal', checked: nurDiesmal, onchange: (e) => {
        nurDiesmal = e.currentTarget.checked; merkeWechsel();
        schreibe((s) => L.schalteNurDiesmal(s, id, nurDiesmal, blattVorher, Date.now()));
      } })),
      k.laden !== gewaehlt && h('p', { class: 'klein' }, `Steht gerade ${beiLaden(k.laden)}, weil es ${beiLaden(gewaehlt)} nicht da war.`)),
    h('div', { class: 'unten' },
      drauf && h('button', { class: 'vl', tabindex: -1, 'data-f': 'nachvorn', onclick: () => ruecke(k) }, 'Weiter nach vorn'),
      drauf ? h('button', { onclick: () => { sichere(); blattOhne = false; nimmHerunter(id, k.name); } }, 'Von der Liste nehmen') : h('button', { onclick: () => { schliesseBlatt(); trageEin(k.name); } }, 'Auf die Liste setzen')));
}

/** Name, Symbol und Kategorie, im selben Blatt. Gespeichert wird einmal: bei „Fertig“ oder wenn das Blatt zugeht. */
function zeigeBenennen() {
  benennt = true;
  const hier = listeId, ort = () => L.welt(speicher.stand(), hier), id = blattId, a = L.artikelVon(ort(), id);
  let symbol = a.symbol; const loeschenSicher = nachfrage();
  const kategorie = h('select', { id: 'kategorie', 'data-f': 'kategorie' }, KATEGORIEN.map((c) => h('option', { value: c, selected: c === a.kategorie }, c)));
  const name = h('input', { class: 'text', type: 'text', value: a.name, 'aria-label': 'Name', autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done', maxlength: 60 });
  const eigenes = h('input', { class: 'text', type: 'text', placeholder: 'Anderes Emoji', 'aria-label': 'Anderes Emoji eintippen', autocomplete: 'off', enterkeyhint: 'done' });
  const vorschau = h('div', { class: 'vorschau' }), raster = h('div', { class: 'symbole', role: 'group', 'aria-label': 'Symbol' });
  const male = () => {
    vorschau.replaceChildren(bild({ name: name.value.trim() || a.name, symbol }));
    for (const el of raster.querySelectorAll('button')) el.setAttribute('aria-pressed', String(el.dataset.symbol === symbol));
  };
  const waehle = (s) => { symbol = s; male(); };
  // Zuerst das eigene und das passende, dann die eigene Kategorie, dann alle übrigen mit Überschrift. Jedes Symbol nur einmal.
  const gezeigt = new Set(), einmal = (liste) => liste.filter((s) => s && !gezeigt.has(s) && gezeigt.add(s));
  const gruppen = [['', ['', ...einmal([a.symbol, imKatalog(a.name).symbol])]], ...[a.kategorie, ...KATEGORIEN.filter((k) => k !== a.kategorie)].map((k) => [k, einmal(SYMBOLE[k] || [])])];
  // Rund 500 Bilder auf einmal würden stocken: erst füllen, was man sieht, den Rest danach in kleinen Portionen.
  const zeige = ([k, liste]) => raster.append(...(k ? [h('p', { class: 'ueber' }, k)] : []), ...liste.map((s) => h('button', { type: 'button', 'data-symbol': s, 'aria-pressed': String(s === symbol), 'aria-label': symbolName(s) || s || 'Anfangsbuchstabe', onclick: () => { eigenes.value = ''; waehle(s); } }, symbolTeil(s) || 'Aa')));
  const voll = gruppen.flatMap(([k, liste]) => Array.from({ length: Math.ceil(liste.length / 24) }, (_, i) => [i ? '' : k, liste.slice(i * 24, i * 24 + 24)]));
  while (voll.length && raster.childElementCount < 70) zeige(voll.shift());
  const rest = () => { if (!voll.length || !raster.isConnected) return; zeige(voll.shift()); setTimeout(rest, 40); };
  setTimeout(rest, 700);
  name.addEventListener('input', male);
  eigenes.addEventListener('input', () => { const e = emojiAus(eigenes.value); if (e) waehle(e); });
  blattSichere = () => {
    benennt = false; blattSichere = null;
    const r = L.benenneUm(ort(), id, name.value);
    if (frage?.id === id && r.id !== id) frage = null;
    if (blattId) { blattId = r.id; blattRuht = true; }
    speicher.schreibe(r.ops);
    if (symbol !== a.symbol) buch.notiere('symbol', { artikel: name.value.trim() || a.name }); // Das Bild passte nicht
    if (r.id !== id) buch.notiere('umbenannt', { von: a.name, nach: name.value.trim() });
    if (symbol !== a.symbol) speicher.schreibe(L.setzeSymbol(ort(), r.id, symbol));
    if (kategorie.value !== a.kategorie) speicher.schreibe(L.setzeKategorie(ort(), r.id, kategorie.value));
    blattRuht = false;
    blattVorher = L.artikelVon(ort(), r.id).stammladen;
  };
  const zurueck = (e) => { e.preventDefault(); blattSichere?.(); wandle(zeichneBlatt); $('blatt').scrollTop = 0; $('blatt').querySelector('h2')?.focus(); };
  $('blatt').replaceChildren(h('form', { onsubmit: zurueck },
    h('div', { class: 'blattkopf' }, h('h2', { tabindex: -1 }, 'Artikel bearbeiten'), h('button', { class: 'fertig' }, 'Fertig')),
    h('div', { class: 'feld benennen' }, vorschau, name),
    h('div', { class: 'feld symbolkopf' }, h('p', { class: 'ueber' }, 'Symbol'), eigenes), raster,
    h('div', { class: 'feld' }, h('label', { class: 'ueber', for: 'kategorie' }, 'Kategorie'), kategorie),
    (privatHier() ? speicher.stand().eigen : speicher.stand()).artikel[id] && h('div', { class: 'unten' }, h('button', { type: 'button', class: 'loeschen', onclick: (e) => {
      if (!loeschenSicher(e.currentTarget, 'Wirklich löschen? Name, Bild und Laden gehen verloren')) return;
      if (frage?.id === id) frage = null;
      benennt = false; blattOhne = false; blattSichere = null;
      speicher.schreibe(L.loescheArtikel(ort(), id)); schliesseBlatt();
    } }, 'Artikel löschen'))));
  male(); $('blatt').scrollTop = 0; $('blatt').querySelector('h2').focus();
}

/* ---------- Meine Listen ---------- */
function waehleListe(id) {
  if (id !== listeId) buch.notiere('liste-gewechselt');
  verloren = null;
  listeId = id; merke.setze('liste', id);
  // „Rückgängig“ gehört zur alten Liste: Nach deren Löschen würde es verwaiste Einträge zurückholen.
  frage = wortfrage = null; nutzfrage = heimfrage = false; meldungen = []; ruheBis = 0; offen.clear();
  if ($('blatt').open) schliesseBlatt();
  if (laden !== 'alle') wechsle('alle'); else { zeichne(); window.scrollTo(0, 0); }
}
function zeigeListen() {
  verlasseBlatt(); delete $('blatt').dataset.laden;
  zeichneListen();
  oeffneBlatt();
}
/** Ändert sich die Höhe des offenen Blatts, gleitet es an seinen neuen Platz. `vorher`: Höhe vor der Änderung.
    Auf dem Handy wird es dafür nur geschoben: Es hat gleich die größere der beiden Höhen, was zu viel ist, liegt unter dem Bildschirmrand. Eine wachsende Höhe müsste es in jedem Bild neu umbrechen, das ruckelt. */
let gleitet = null;
function gleiteBlatt(vorher, geist = null) {
  const blatt = $('blatt'), nachher = blatt.offsetHeight, weg = nachher - vorher, unten = matchMedia('(max-width: 699px)').matches;
  gleitet?.();
  if (Math.abs(weg) < 1 && !geist) return;
  blatt.classList.add('wandelt'); if (geist) blatt.append(geist);
  if (unten && weg < 0) blatt.style.height = `${vorher}px`;
  const hoch = (y) => ({ transform: `translateY(${y}px)` });
  const lauf = [unten && kannTreiben && Math.abs(weg) >= 1 ? treibe(blatt, Math.max(0, weg), Math.max(0, -weg), 480, kurve()) : blatt.animate(unten ? [hoch(Math.max(0, weg)), hoch(Math.max(0, -weg))] : [{ height: `${vorher}px` }, { height: `${nachher}px` }], { duration: 480, easing: kurve(), fill: 'forwards' })];
  if (geist) lauf.push(geist.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease-out', fill: 'forwards' }));
  const mein = gleitet = () => { gleitet = null; blatt.style.height = ''; for (const a of lauf) a.cancel(); geist?.remove(); blatt.classList.remove('wandelt'); };
  lauf[0].onfinish = mein;
  wennGemalt(lauf, () => gleitet === mein);
}
const blattHoehe = () => ($('blatt').open && !matchMedia('(prefers-reduced-motion: reduce)').matches ? $('blatt').getBoundingClientRect().height : null);
/** Wechselt den Inhalt des offenen Blatts weich: Das Alte liegt noch kurz darüber und blendet aus. Was gleich bleibt, etwa „Fertig“, steht dabei still. */
function wandle(tue) {
  gleitet?.();
  const blatt = $('blatt'), vorher = blattHoehe();
  if (vorher === null) return tue();
  const geist = h('div', { class: 'geist', inert: true, 'aria-hidden': 'true' }), oben = blatt.scrollTop;
  for (const el of blatt.children) if (!el.hidden) geist.append(el.cloneNode(true));
  // Wegfallen beim Kopieren nur ganze versteckte Teile. Ein einzeln verstecktes Feld ist mitkopiert und zählt darum hier wie dort.
  const felder = [...blatt.children].filter((el) => !el.hidden).flatMap((el) => [...(el.matches('input, select, textarea') ? [el] : []), ...el.querySelectorAll('input, select, textarea')]);
  geist.querySelectorAll('input, select, textarea').forEach((el, i) => { el.value = felder[i].value; el.checked = felder[i].checked; });
  for (const el of geist.querySelectorAll('[id]')) el.removeAttribute('id');
  geist.style.top = `${-oben}px`;
  tue();
  if (blatt.open) gleiteBlatt(vorher, geist);
}
/** Neuer Inhalt fürs offene Blatt. Liegt noch ein Finger darauf, bleibt der alte bis zum Loslassen unsichtbar im Dokument: Sonst bräche das iPhone die Berührung ab. */
function fuelleBlatt(...teile) {
  const blatt = $('blatt'), alt = finger.size ? [...blatt.children] : [];
  if (!alt.length) blatt.replaceChildren(...teile.filter(Boolean));
  else {
    for (const el of alt) el.hidden = true;
    blatt.append(...teile.filter(Boolean));
    const weg = () => { if (finger.size) return setTimeout(weg, 200); for (const el of alt) el.remove(); };
    setTimeout(weg, 200);
  }
  blatt.scrollTop = 0;
}
let neueListe = '', neuePrivat = false; // wie `entwurf`: Getipptes überlebt ein versehentliches Wegziehen
/** Die Karten der Listen: tippen öffnet, halten zeigt die Details, ziehen sortiert. */
function listenKarten(details) {
  const ordne = ({ reihe }) => { speicher.schreibe(L.ordneListen(speicher.stand(), reihe.map((x) => x.slice(2)))); };
  return h('ul', { class: 'listen' }, L.listen(speicher.stand()).map((l) => h('li', { class: 'listenplatz', 'data-kachel': `l-${l.id}` },
      h('button', { class: 'karte', 'data-laden': 'liste', 'data-f': `liste-${l.id}`, style: `--ton:${tonVon(l)}`, 'aria-current': l.id === listeId ? 'true' : null, ...tippbar(`l-${l.id}`, () => waehleListe(l.id), () => details(l.id), ordne) },
        h('span', { class: 'kartentext' }, h('span', { class: 'name' }, l.name), h('span', { class: 'notiz' }, l.privat && [zeichen('schloss'), h('span', { class: 'vl' }, 'Nur für dich, ')], l.anzahl === 0 ? 'leer' : `${l.anzahl} Artikel`)), bild({ name: l.name, symbol: zeichenVon(l) })), l.id === listeId ? h('button', { type: 'button', class: 'stift', 'data-f': `mehr-${l.id}`, 'aria-label': `${l.name} bearbeiten`, onclick: () => details(l.id) }, zeichen('stift')) : detailsKnopf(l.id, l.name, () => details(l.id)))));
}
const darfPrivat = () => personen() > 1 && kannPrivat();
function listenFeld(platzhalter = 'Neue Liste, z. B. Geburtstag') {
  const neu = h('input', { class: 'text', type: 'text', placeholder: platzhalter, 'aria-label': 'Neue Liste', autocomplete: 'off', enterkeyhint: 'done', maxlength: 30, value: neueListe, oninput: (e) => { neueListe = e.currentTarget.value; } });
  const lege = (e) => {
    e.preventDefault();
    const r = L.neueListe(speicher.stand(), neu.value, { jetzt: Date.now(), neueId, privat: haken.checked && !nurIch.hidden });
    if (!r) return neu.focus();
    if (neuePrivat) nutzung.zaehle('privat');
    neueListe = neu.value = ''; neuePrivat = haken.checked = false; nurIch.hidden = true; neu.blur(); speicher.schreibe(r.ops); waehleListe(r.id);
  };
  // Der Schalter kommt erst beim Tippen und nur, wenn es überhaupt jemanden gibt, der sonst mitläse.
  const haken = h('input', { type: 'checkbox', 'data-f': 'neu-privat', checked: neuePrivat, onchange: (e) => { neuePrivat = e.currentTarget.checked; } });
  const nurIch = h('label', { class: 'schalter', hidden: !neueListe || !darfPrivat() }, 'Nur für mich', haken);
  neu.addEventListener('focus', () => { if (nurIch.hidden && darfPrivat()) { const vorher = nurIch.closest('dialog') && blattHoehe(); nurIch.hidden = false; if (vorher) gleiteBlatt(vorher); } });
  return h('form', { class: 'neueliste', onsubmit: lege }, neu, h('button', { class: 'rundvoll', 'aria-label': 'Liste anlegen' }, zeichen('plus')), nurIch);
}
function zeichneListen() {
  blattSichere = null;
  fuelleBlatt(
    h('div', { class: 'blattkopf' }, h('h2', { tabindex: -1, autofocus: true }, 'Meine Listen'), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    listenKarten((id) => wandle(() => zeigeListe(id))), listenFeld());
}
/** Details einer Liste: Name, Farbe, Symbol, löschen. */
function zeigeListe(id, vonBreit = false) {
  const liste = () => L.listen(speicher.stand()).find((l) => l.id === id), l = liste();
  if (!l) return zeichneListen();
  const teilen = h('div', { class: 'feld teilen' });
  /** Privat wird sie sofort, außer andere haben etwas eingetragen: Denen nähme ein Tipp ihre Liste weg. Zurück fragt es immer nach, denn was die anderen einmal gesehen haben, lässt sich nicht zurücknehmen. */
  const vonAnderen = () => { const s = speicher.stand(); return ['liste', 'kaeufe'].some((x) => Object.values(s[x]).some((e) => e.liste === id && e.von && e.von !== ich)); };
  const stelleUm = (privat) => {
    sichere();
    const ops = L.teileListe(speicher.stand(), id, privat);
    if (!ops) { hinweis.textContent = `${privat ? 'Du hast schon eine private Liste' : 'Es gibt schon eine geteilte Liste'} mit diesem Namen. Gib dieser zuerst einen anderen.`; return maleTeilen(); }
    // Ein „Rückgängig“ von vorher schriebe noch an den alten Ort: Bei einer jetzt privaten Liste läsen es die anderen.
    meldungen = []; frage = wortfrage = null; clearInterval(wortUhr); wortUhr = 0; ladenWechsel = null; zeichneMeldungen();
    hinweis.textContent = ''; speicher.schreibe(ops); maleTeilen(); // Das Protokoll liegt im Haushalt: Dass jemand umstellt, steht dort nicht
    teilen.querySelector('input').focus({ preventScroll: true });
    if (privat) nutzung.zaehle('privat');
    sage(privat ? 'Nur noch für dich' : `Geteilt mit ${dieAnderen() || 'dem Haushalt'}`);
  };
  function maleTeilen(fragt = false) {
    const vorher = teilen.isConnected ? blattHoehe() : null, privat = !!liste()?.privat, wer = dieAnderen(), mehrere = mitglieder().length > 2;
    if (id === L.ZUHAUSE || !(privat || darfPrivat())) return;
    teilen.replaceChildren(
      h('label', { class: 'schalter' }, 'Nur für mich', h('input', { type: 'checkbox', 'data-f': 'privat', checked: privat, onchange: (e) => { if (!privat && !vonAnderen()) return stelleUm(true); e.currentTarget.checked = privat; maleTeilen(true); teilen.querySelector('.wahl button').focus({ preventScroll: true }); } })),
      ...(fragt && !privat ? [h('p', { class: 'klein', role: 'alert' }, `${wer} ${mehrere ? 'sehen' : 'sieht'} diese Liste dann nicht mehr, auch nicht die eigenen Einträge.`),
        h('div', { class: 'wahl' }, h('button', { type: 'button', class: 'chip', 'data-f': 'doch-privat', onclick: () => stelleUm(true) }, 'Privat machen'), h('button', { type: 'button', class: 'chip', 'data-f': 'geteilt-lassen', onclick: () => { maleTeilen(); teilen.querySelector('input').focus({ preventScroll: true }); } }, 'Geteilt lassen'))]
        : fragt ? [h('p', { class: 'klein', role: 'alert' }, wer ? `${wer} ${mehrere ? 'sehen' : 'sieht'} dann alles, was auf dieser Liste steht.` : 'Wen du einlädst, der sieht dann auch diese Liste.'),
        h('div', { class: 'wahl' }, h('button', { type: 'button', class: 'chip', 'data-f': 'doch-teilen', onclick: () => stelleUm(false) }, wer && !mehrere ? `Mit ${wer} teilen` : 'Mit allen teilen'), h('button', { type: 'button', class: 'chip', 'data-f': 'nicht-teilen', onclick: () => { maleTeilen(); teilen.querySelector('input').focus({ preventScroll: true }); } }, 'Privat lassen'))]
        : [h('p', { class: 'klein' }, privat ? 'In Kauyo siehst nur du diese Liste.' : `Gerade ${mehrere ? 'sehen' : 'sieht'} ${wer} sie auch.`)]));
    if (vorher !== null && $('blatt').open) gleiteBlatt(vorher);
  }
  let { symbol } = l; const sicher = nachfrage();
  const eigenes = h('input', { class: 'text', type: 'text', placeholder: 'Anderes Emoji', 'aria-label': 'Anderes Emoji eintippen', autocomplete: 'off', enterkeyhint: 'done' });
  const name = h('input', { class: 'text', type: 'text', value: l.name, 'aria-label': 'Name der Liste', autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done', maxlength: 30 });
  const hinweis = h('p', { class: 'fehler', role: 'alert' }), vorschau = h('div', { class: 'vorschau', 'data-laden': 'liste', style: `--ton:${tonVon(l)}` });
  const male = () => { const n = name.value.trim() || l.name; const s = zeichenVon({ name: n, symbol }); vorschau.replaceChildren(bild({ name: n, symbol: s })); for (const el of raster.children) el.setAttribute('aria-pressed', String(el.dataset.symbol === s)); };
  const waehle = (s) => { symbol = s; speicher.schreibe(L.aendereListe(speicher.stand(), id, { symbol })); male(); };
  const raster = h('div', { class: 'symbole', role: 'group', 'aria-label': 'Symbol' }, [...new Set([zeichenVon(l), ...LISTENSYMBOLE].filter(Boolean)), ''].map((s) => h('button', { type: 'button', 'data-symbol': s, 'aria-label': s || 'Anfangsbuchstabe', onclick: () => { eigenes.value = ''; waehle(s); } }, s || 'Aa')));
  eigenes.addEventListener('input', () => { const e = emojiAus(eigenes.value); if (e) waehle(e); });
  // Ein leerer oder schon vergebener Name wird nicht übernommen.
  const sichere = () => { const ops = liste() && L.benenneListe(speicher.stand(), id, name.value); if (ops?.length) speicher.schreibe(ops); };
  name.addEventListener('input', () => { male(); hinweis.textContent = name.value.trim() && !L.benenneListe(speicher.stand(), id, name.value) ? 'Diesen Namen hat schon eine andere Liste.' : ''; });
  name.addEventListener('change', sichere);
  const zurueck = (e) => { e?.preventDefault(); sichere(); if (vonBreit) return schliesseBlatt(); wandle(zeichneListen); $('blatt').querySelector('h2').focus(); };
  const farben = h('div', { class: 'farben', role: 'group', 'aria-label': 'Farbe' }, TOENE.map((ton, i) => h('button', { type: 'button', style: `--ton:${ton}`, 'data-f': `farbe-${i}`, 'aria-label': FARBNAMEN[i], 'aria-pressed': String(i === l.farbe % TOENE.length), onclick: () => {
    speicher.schreibe(L.aendereListe(speicher.stand(), id, { farbe: i }));
    [...farben.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    vorschau.style.setProperty('--ton', ton);
  } })));
  fuelleBlatt(h('form', { onsubmit: zurueck },
    h('div', { class: 'blattkopf' }, vonBreit ? null : pfeilZurueck(zurueck), h('h2', { tabindex: -1 }, 'Bearbeiten'), h('button', { type: 'button', class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    h('div', { class: 'feld benennen' }, vorschau, name), hinweis, teilen,
    h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Farbe'), farben),
    h('div', { class: 'feld symbolkopf' }, h('p', { class: 'ueber' }, 'Symbol'), eigenes), raster,
    h('div', { class: 'unten' }, h('button', { type: 'button', 'data-f': 'liste-hoch', onclick: () => { const r = einsVor(L.listen(speicher.stand()).map((x) => x.id), id); if (r) speicher.schreibe(L.ordneListen(speicher.stand(), r)); sage(r ? `${l.name}: Platz ${r.indexOf(id) + 1} von ${r.length}` : `${l.name} steht schon ganz oben`); } }, 'Weiter nach oben'), id !== L.ZUHAUSE && h('button', { type: 'button', class: 'loeschen', onclick: (e) => {
      const heisst = liste()?.name || l.name;
      if (!sicher(e.currentTarget, `Wirklich löschen? „${heisst}“ und alles darauf ${liste()?.privat ? 'sind dann weg' : jeNach(`sind dann weg, für ${euchAlle()}`, 'sind dann weg')}`)) return;
      const vorher = speicher.stand(), ops = L.loescheListe(vorher, id), offen = id === listeId;
      blattSichere = null;
      if (offen) waehleListe(L.ZUHAUSE);
      speicher.schreibe(ops);
      schliesseBlatt();
      melde(`„${heisst}“ gelöscht`, { was: 'liste-loeschen', knopf: 'Rückgängig', tat: () => { speicher.schreibe(L.holeListe(vorher, id)); if (offen) waehleListe(id); } });
    } }, 'Liste löschen'))));
  male(); maleTeilen(); blattSichere = sichere; $('blatt').querySelector('form h2').focus();
}

/* ---------- Händler-Apps ---------- */
/** Kennt die App den Laden noch nicht richtig, wählt man hier selbst. Der Knopf oben merkt sich die Wahl für diesen Einkauf. */
function zeigeApps(hier) {
  verlasseBlatt(); delete $('blatt').dataset.laden;
  const waehle = (l) => { appWahl = { laden: l, am: Date.now() }; merke.setze('app', JSON.stringify(appWahl)); schliesseBlatt(); zeichne(); };
  fuelleBlatt(
    h('div', { class: 'blattkopf' }, h('h2', { tabindex: -1, autofocus: true }, 'Welche App?'), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    h('ul', { class: 'listen apps' }, L.karten(speicher.stand()).map((l) => [l, APPS[l]]).map(([l, app]) => h('li', {},
      h('a', { class: 'karte', 'data-laden': l, 'data-f': `app-${l}`, href: app.link, draggable: 'false', 'aria-current': l === hier ? 'true' : null, onclick: () => waehle(l) },
        h('span', { class: 'name' }, app.name), zeichen('qr'))))));
  oeffneBlatt();
}

/* ---------- Kurzbefehl ---------- */
/** Vorerst nur für den ersten Haushalt: Auch die Regeln lassen niemanden sonst einen Briefkasten aufstellen. */
const kannKurzbefehl = () => (KURZBEFEHL || !!emulator) && haushalt === ERSTER;
const KURZBEFEHL_DATEI = 'Auf die Einkaufsliste.shortcut';
let briefkasten = null, briefkastenNeu = null; // `briefkastenNeu` malt die offene Seite neu
function starteKurzbefehl(uid) {
  briefkasten?.beende(); briefkasten = null; if (!kannKurzbefehl()) return;
  briefkasten = starteBriefkasten({ fach: firebase.fach(), ich: uid, stand: speicher.stand, bereit: () => speicher.status().verbunden, neueId, beiStatus: () => briefkastenNeu?.() });
}
function zeigeKurzbefehl(zurueck) {
  const inhalt = h('div', {});
  const male = () => {
    const zugang = briefkasten?.zugang;
    if (zugang === undefined) return inhalt.replaceChildren(h('p', { class: 'klein', role: 'status' }, 'Wird geladen … Dafür braucht Kauyo eine Verbindung.'));
    if (!zugang) return inhalt.replaceChildren(h('div', { class: 'feld' }, tatknopf({ text: 'Einrichten', klasse: 'chip voll', f: 'kurzbefehl-an', waehrend: 'Wird eingerichtet …', tue: () => briefkasten.richteEin(ich) })));
    const feld = h('input', { class: 'text', readonly: true, value: zugang, 'aria-label': 'Dein Zugang', 'data-f': 'kurzbefehl-zugang', onfocus: (e) => e.currentTarget.select() });
    const kopiere = async (e) => { const k = e.currentTarget; try { await navigator.clipboard.writeText(zugang); k.textContent = 'Zugang kopiert'; } catch { feld.focus(); feld.select(); k.textContent = 'Bitte von Hand kopieren'; } setTimeout(() => { k.textContent = 'Zugang kopieren'; }, 2500); };
    inhalt.replaceChildren(h('ol', { class: 'schritte' },
      h('li', {}, 'Kopiere deinen Zugang.', feld, h('button', { type: 'button', class: 'chip', 'data-f': 'kurzbefehl-kopieren', onclick: kopiere }, 'Zugang kopieren')),
      h('li', {}, 'Lade den Kurzbefehl auf dein iPhone und füge den Zugang dort ein.', h('a', { class: 'chip', href: encodeURIComponent(KURZBEFEHL_DATEI), download: KURZBEFEHL_DATEI, 'data-f': 'kurzbefehl-laden' }, 'Kurzbefehl laden')),
      h('li', {}, 'Lege ihn als Widget auf den Home-Bildschirm. Oder sag: „Hey Siri, Auf die Einkaufsliste“.')),
    h('p', { class: 'klein' }, 'Der Zugang gehört nur dir. Wer ihn hat, kann etwas eintragen, aber nichts lesen. iPhone verloren? Schalte ihn aus und richte ihn neu ein.'),
    h('div', { class: 'unten' }, tatknopf({ text: 'Ausschalten', klasse: 'loeschen', f: 'kurzbefehl-aus', waehrend: 'Wird ausgeschaltet …', frage: 'Wirklich ausschalten? Der Kurzbefehl geht dann nicht mehr', tue: () => briefkasten.schliesse() })));
  };
  male();
  unterseite('Vom iPhone eintragen', zurueck, h('p', {}, 'Tippe oder sag „Milch, 2 Gurken und Brot“, ohne Kauyo zu öffnen. Es steht dann unter „Zuhause“, für euch beide.'), inhalt);
  briefkastenNeu = () => { if (inhalt.isConnected) male(); else briefkastenNeu = null; };
}
/* ---------- Einstellungen ---------- */
/** Übersicht mit kurzen Zeilen, alles Weitere liegt eine Seite tiefer. `gleich`: sofort diese Unterseite, etwa „auswertung“. */
/** Vorn steht nur, was man öfter braucht. Hilfe, Rechtliches und die Seiten des Betreibers liegen je eine Ebene tiefer. */
function zeigeEinstellungen(gleich) {
  verlasseBlatt(); delete $('blatt').dataset.laden;
  const stand = () => speicher.stand(), da = zugang && firebase, betreibt = da && haushalt === ERSTER && merke.lies('betreiber');
  const heim = () => wandle(() => { male(); $('blatt').scrollTop = 0; $('blatt').querySelector('h2').focus({ preventScroll: true }); });
  const zeile = (ziel, name, wert, zurueck = heim) => h('button', { class: 'zeile', 'data-f': ziel, onclick: () => wandle(() => seiten[ziel](zurueck)) }, h('span', { class: 'name' }, name), wert && h('span', { class: 'wert' }, wert), zeichen('pfeil'));
  const block = (...zeilen) => zeilen.some(Boolean) && h('div', { class: 'zeilen' }, ...zeilen);
  const schild = (text) => h('span', { class: 'neupunkt' }, text), neues = () => gibtNeues(merke.lies('neues')) && schild('Neu'), post = () => postNeu > 0 && schild(postNeu === 1 ? '1 neue' : `${postNeu} neue`);
  /** Eine Seite, die selbst nur Zeilen hat. Von dort geht es zurück auf sie, nicht ganz nach vorn. */
  const ordner = (ziel, titel, teile) => (zurueck) => unterseite(titel, zurueck, ...teile((z, name, wert) => zeile(z, name, wert, () => wandle(() => seiten[ziel](zurueck)))).filter(Boolean));
  const seiten = { laeden: zeigeLaeden, karten: zeigeKarten, tipps: zeigeTipps, auswertung: zeigeAuswertung, haushalt: zeigeHaushalt, konto: zeigeKonto, gruendung: zeigeWeitergeben, heim: zeigeHeim, neues: zeigeNeues, kurzbefehl: zeigeKurzbefehl, fehlende: zeigeFehlende, melden: zeigeMelden, post: zeigePost, nutzung: zeigeNutzung,
    datenschutz: zeigeRecht('datenschutz'), impressum: zeigeRecht('impressum'),
    hilfe: ordner('hilfe', 'Hilfe', (z) => [block(z('tipps', 'Tipps zur Bedienung'), da && z('melden', 'Rückmeldung geben'), zugang && imIphoneBrowser() && z('heim', 'Auf den Home-Bildschirm')),
      fassung && block(h('button', { class: 'zeile', 'data-f': 'update', onclick: knopfAktualisieren }, 'Jetzt aktualisieren')), fassung && h('p', { class: 'klein fuss' }, 'Hilft, wenn der Abgleich hängt oder eine neue Version da ist.')]),
    ueber: ordner('ueber', 'Über Kauyo', (z) => [block(z('neues', 'Was ist neu', neues()), z('auswertung', 'Mithelfen')), block(z('datenschutz', 'Datenschutz'), z('impressum', 'Impressum')), meineFassung && h('p', { class: 'klein fuss' }, `Version ${meineFassung.slice(0, 7)}`)]),
    betrieb: ordner('betrieb', 'Betrieb', (z) => [h('p', { class: 'klein' }, 'Diese Seite siehst nur du.'), block(z('post', 'Rückmeldungen', post()), z('fehlende', 'Fehlende Bilder'), z('nutzung', 'Nutzung'))]) };
  const anzahl = () => { const n = L.karten(stand()).length; return n ? `${n} an` : 'Aus'; };
  const male = () => fuelleBlatt(h('div', { class: 'einst' },
    h('div', { class: 'blattkopf' }, h('h2', { tabindex: -1, autofocus: true }, 'Einstellungen'), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    block(da && zeile('haushalt', 'Haushalt', personen() > 1 ? namenVon(mitglieder(), ich) : 'Nur du'), da && zeile('konto', 'Konto', meinName())),
    block(zeile('laeden', 'Läden', laedenKurz()), zeile('karten', 'Kundenkarten', anzahl()), da && ich && kannKurzbefehl() && zeile('kurzbefehl', 'Vom iPhone eintragen')),
    block(da && zeile('gruendung', 'Kauyo weitergeben'), zeile('hilfe', 'Hilfe', da ? 'Tipps, Rückmeldung' : 'Tipps'), zeile('ueber', 'Über Kauyo', neues() || 'Datenschutz, Impressum')),
    block(betreibt && zeile('betrieb', 'Betrieb', post())),
    h('p', { class: 'klein fuss' }, zugang ? lage() || jeNach('Eure Handys gleichen sich ab.', 'Deine Geräte gleichen sich ab.') : 'Vorschau ohne Abgleich: Alles bleibt auf diesem Gerät. Die Artikel sind erfunden.'),
    !zugang && h('div', { class: 'unten' }, h('button', { onclick: () => { frage = null; listeId = L.ZUHAUSE; speicher.leeren(); schliesseBlatt(); melde('Beispieldaten zurückgesetzt'); } }, 'Beispieldaten zurücksetzen'))));
  // Gleich nach dem Start fehlt noch die Verbindung und mit ihr die Zeilen für Haushalt und Konto: Sie kommen nach.
  const neuePost = postNeu;
  haushaltNeu = () => { const b = $('blatt'); if (b.querySelector('[data-f=laeden]') && (!b.querySelector('[data-f=konto]') || postNeu !== neuePost)) male(); };
  if (seiten[gleich]) seiten[gleich](heim); else male();
  oeffneBlatt();
}
/** Impressum und Datenschutz sind eigene Seiten, damit man sie auch ohne Konto und ohne JavaScript lesen kann. Hier steht derselbe Text im Blatt. */
const zeigeRecht = (seite) => (zurueck) => {
  const inhalt = h('div', { class: 'recht' }, h('p', { class: 'klein', role: 'status' }, 'Wird geladen …'));
  unterseite(seite === 'impressum' ? 'Impressum' : 'Datenschutz', zurueck, inhalt);
  if (!zurueck) $('blatt').querySelector('[data-f=zurueck-seite]').remove();
  fetch(`${seite}.html`).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((t) => inhalt.replaceChildren(...new DOMParser().parseFromString(t, 'text/html').querySelector('.recht').childNodes))
    .catch(() => inhalt.replaceChildren(h('p', {}, 'Das ließ sich gerade nicht laden. '), h('p', {}, h('a', { href: `${seite}.html` }, 'Als eigene Seite öffnen'))));
};
/** Vor der Anmeldung: Was schon getippt ist, bleibt stehen, weil sich nur das Blatt darüberlegt. */
const rechtliches = () => h('p', { class: 'rechtliches' }, [['datenschutz', 'Datenschutz'], ['impressum', 'Impressum']].map(([seite, name]) => h('a', { href: `${seite}.html`, onclick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); verlasseBlatt(); delete $('blatt').dataset.laden; zeigeRecht(seite)(null); oeffneBlatt(); } }, name)));
const pfeilZurueck = (tue) => h('button', { type: 'button', class: 'rund', 'data-f': 'zurueck-seite', 'aria-label': 'Zurück', onclick: tue }, zeichen('links'));
const unterseite = (titel, zurueck, ...teile) => {
  fuelleBlatt(h('div', {}, h('div', { class: 'blattkopf' }, pfeilZurueck(zurueck), h('h2', { tabindex: -1 }, titel), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')), ...teile));
  $('blatt').querySelector('h2').focus({ preventScroll: true });
};
const LAEDEN_MIT_APP = Object.keys(APPS).filter((l) => l !== 'payback');
function zeigeKarten(zurueck) {
  unterseite('Kundenkarten', zurueck, h('p', { class: 'klein' }, `${jeNach('Eure', 'Deine')} Karten bleiben in den Apps der Läden. Im Laden öffnet ein Knopf oben die passende App.${giltFuer()}`), LAEDEN_MIT_APP.some((l) => !L.laeden(speicher.stand()).includes(l)) && h('p', { class: 'klein' }, `Fehlt eine? Schalte zuerst den Laden unter „Läden“ ein: ${LAEDEN_MIT_APP.filter((l) => !L.laeden(speicher.stand()).includes(l)).map((l) => L.ladenwahl(speicher.stand()).alle[l].name).join(', ')}.`),
    h('div', { class: 'schalterreihe' }, L.alleKarten(speicher.stand()).map((l) => h('label', { class: 'schalter' }, APPS[l].name, h('input', { type: 'checkbox', 'data-f': `karte-${l}`, checked: L.karten(speicher.stand()).includes(l), onchange: (e) => { speicher.schreibe(L.setzeKarte(speicher.stand(), l, e.currentTarget.checked)); zeichne(); } })))));
}
function zeigeAuswertung(zurueck) {
  // Das Protokoll liegt im eigenen Haushalt und nützt dort erst mit dem Jahresrückblick etwas. Bis dahin gibt es den Schalter nur im ersten Haushalt.
  const hier = !zugang || haushalt === ERSTER;
  unterseite('Mithelfen', zurueck,
    nutzung.gilt() && h('label', { class: 'schalter' }, 'Ohne Namen mitzählen', h('input', { type: 'checkbox', 'data-f': 'mitzaehlen', checked: nutzung.an(), onchange: (e) => { nutzfrage = false; nutzung.schalte(e.currentTarget.checked, hatEingetragen()); zeichneMeldungen(); } })),
    nutzung.gilt() && h('p', { class: 'klein' }, 'Kauyo zählt, wie oft und wie lange es offen ist, auf was für einem Gerät, welche Knöpfe benutzt werden und wo etwas hakt. Hinaus gehen nur Zahlen, die gleich in der Tagessumme aller aufgehen. Darum lassen sie sich später nicht mehr herauslösen. Dein Name, deine Artikel und deine Listen gehören nicht dazu.'),
    hier && h('label', { class: 'schalter' }, 'Im eigenen Haushalt merken', h('input', { type: 'checkbox', 'data-f': 'protokoll', checked: buch.an(), onchange: (e) => buch.schalte(e.currentTarget.checked) })),
    hier && h('p', { class: 'klein' }, `Kauyo merkt sich, welche Funktionen ${jeNach('ihr nutzt, was ihr ändert', 'du nutzt, was du änderst')} und wo etwas hakt. Das macht die App besser und einen Jahresrückblick möglich. Alles bleibt ${jeNach('in eurem Haushalt', 'bei dir')}, nach 90 Tagen sind nur noch Monatszahlen übrig. Der Schalter gilt für dieses Gerät.`),
    h('label', { class: 'schalter' }, 'Neue Bilder wünschen', h('input', { type: 'checkbox', 'data-f': 'woerter', checked: fehlbuch.an(), onchange: (e) => fehlbuch.schalte(e.currentTarget.checked) })),
    h('p', { class: 'klein' }, 'Hat ein Artikel noch kein Bild, geht sein Name an Kauyo und wird dort gezählt, damit das Bild nachkommen kann. Von wem der Wunsch ist, steht nicht dabei. Manches Persönliche, etwa „Geschenk für Oma“, hält Kauyo zurück, aber nicht alles.'));
}
function zeigeNeues(zurueck) {
  const gesehen = Number(merke.lies('neues')) || 0;
  merke.setze('neues', String(NEUESTE)); zeichne();
  unterseite('Was ist neu', zurueck, ...NEUES.flatMap((n) => [h('h3', { class: 'neuestand' }, new Date(`${n.am}T12:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }), n.nr > gesehen && h('span', { class: 'neupunkt' }, 'Neu')),
    h('ul', { class: 'tipps' }, n.punkte.map(([symbol, titel, text]) => h('li', {}, bild({ symbol, name: titel }), h('div', {}, h('h4', {}, titel), h('p', {}, text)))))]));
}

/* ---------- Konto und Haushalt ---------- */
/** Ein Knopf, der etwas am Server ändert. Mit `frage` erst beim zweiten Tippen. Fehler stehen darunter. */
function tatknopf({ text, frage, waehrend = 'Einen Moment …', tue, klasse, f }) {
  let sicher = nachfrage();
  const fehler = h('p', { class: 'fehler', role: 'alert' });
  const knopf = h('button', { type: 'button', class: klasse, 'data-f': f, onclick: async () => {
    if (frage && !sicher(knopf, frage)) return;
    fehler.textContent = ''; knopf.disabled = true; knopf.textContent = waehrend;
    try { await tue(knopf); } catch (e) { fehler.textContent = fehlerText(e); }
    knopf.disabled = false; knopf.textContent = text; sicher = nachfrage();
  } }, text);
  return [knopf, fehler];
}
/** Eine Einladung: Der Link bringt den Code gleich mit. Der Code darunter ist zum Vorlesen. */
function codeKarte(code, art, klein) {
  const hier = location.origin + location.pathname, link = einladungslink(hier, code);
  const kopiere = async (e) => { const knopf = e.currentTarget; try { await navigator.clipboard.writeText(link); knopf.textContent = 'Link kopiert'; setTimeout(() => { knopf.textContent = 'Link kopieren'; }, 2500); } catch { knopf.textContent = 'Bitte den Code abtippen'; } };
  return h('div', { class: 'code' }, navigator.share && h('button', { class: 'chip voll', 'data-f': 'teilen', onclick: () => navigator.share({ text: anleitung(hier, code, art) }).catch(() => {}) }, 'Link teilen'),
    h('button', { class: navigator.share ? 'kopieren' : 'chip voll', 'data-f': 'kopieren', onclick: kopiere }, 'Link kopieren'), klein && h('span', { class: 'klein' }, klein),
    h('span', { class: 'klein' }, 'Code zum Vorlesen: ', h('b', { class: 'zahl', 'aria-label': [...code].join(' ') }, codeText(code))));
}
const tagText = (ms) => new Date(ms).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
function zeigeHaushalt(zurueck) {
  const erster = haushalt === ERSTER; // dort stehen die zwei Konten fest in den Regeln: kein Einladen, kein Verlassen
  let einladung = null;
  try { einladung = JSON.parse(merke.lies('einladung')); } catch { /* unlesbar: neue */ }
  if (!(einladung?.bis > Date.now())) einladung = null;
  const chef = () => mitglieder().find((m) => m.uid === ich)?.gruender, wen = h('ul', { class: 'mitglieder' }), laden = h('div', {}), hinweis = h('p', { class: 'fehler', role: 'alert' }), unten = h('div', { class: 'unten' });
  const maleLaden = () => laden.replaceChildren(...(einladung ? [codeKarte(einladung.code, 'einladung', `Gilt bis ${tagText(einladung.bis)} und nur einmal.`), h('span', { class: 'tat mitte' }, tatknopf({ text: 'Link zurückziehen', f: 'zurueckziehen', tue: async () => { await firebase.ziehZurueck(einladung.code); vergissCode(); } }))]
    : tatknopf({ text: 'Jemanden einladen', klasse: 'chip voll', f: 'einladen', waehrend: 'Link wird erstellt …', tue: async () => { einladung = await firebase.ladeEin(haushalt); nutzung.zaehle('einladen'); merke.setze('einladung', JSON.stringify(einladung)); maleLaden(); } })));
  const vergissCode = () => { einladung = null; merke.setze('einladung', ''); maleLaden(); };
  /** Eingelöst ist er, sobald ihn der Server nicht mehr kennt. */
  const pruefeCode = () => { const c = einladung?.code; if (c) firebase.giltEinladung(c).then((ja) => { if (!ja && einladung?.code === c) vergissCode(); }, () => {}); };
  const male = () => {
    const alle = mitglieder(), allein = alle.length < 2;
    hinweis.textContent = ''; if (!erster) pruefeCode();
    wen.replaceChildren(...alle.map((m) => h('li', {}, h('span', { class: 'initiale', 'aria-hidden': 'true' }, [...m.name][0].toUpperCase()), h('span', { class: 'name' }, m.name, m.uid === ich && h('span', { class: 'leise' }, ' (du)')),
      m.uid === ich && h('button', { type: 'button', 'data-f': 'name-aendern', 'aria-label': 'Deinen Namen ändern', onclick: () => wandle(() => zeigeKonto(() => wandle(() => zeigeHaushalt(zurueck)))) }, 'Ändern'),
      chef() && m.uid !== ich && h('span', { class: 'tat' }, tatknopf({ text: 'Entfernen', frage: `${m.name} wirklich entfernen?`, f: `entferne-${m.uid}`, tue: () => firebase.entferne(haushalt, m.uid) })))));
    if (!erster) unten.replaceChildren(...tatknopf({ text: allein ? 'Haushalt löschen' : 'Haushalt verlassen', klasse: 'loeschen', f: 'verlassen', waehrend: allein ? 'Wird gelöscht …' : 'Einen Moment …',
      frage: allein ? `Wirklich löschen? ${hatPrivates() ? 'Alle Listen und Einkäufe sind dann weg, nur deine privaten nicht' : 'Alle Listen und Einkäufe sind dann weg'}` : `Wirklich verlassen? Die Listen bleiben bei den anderen${hatPrivates() ? ', deine privaten nimmst du in den nächsten Haushalt mit' : ''}`, tue: async () => {
        try { await verlasseHaushalt(allein); } catch (e) { if (!e?.daten) throw e; haushaltDaten = e.daten; male(); hinweis.textContent = fehlerText(e); return; }
        await verlasseGeraet(false, true);
      } }));
  };
  if (!erster) maleLaden(); male();
  unterseite('Haushalt', zurueck, h('div', { class: 'feld' }, wen, h('p', { class: 'klein' }, jeNach(`Ihr seht und ändert alle dieselben Listen.${kannPrivat() ? ' Ausgenommen sind die, die jemand auf „Nur für mich“ stellt.' : ''}`, 'Wen du einlädst, der sieht und ändert dieselben Listen wie du.'))),
    !erster && h('div', { class: 'feld' }, laden), hinweis, !erster && unten);
  haushaltNeu = () => { if (wen.isConnected) male(); };
}
/** Erst den Abgleich anhalten: Sonst sähe man beim Löschen zu, wie sich die Liste leert. */
async function verlasseHaushalt(allein) {
  // Danach wird dieses Gerät leer geräumt. Was auf einer privaten Liste noch nicht beim Server ist, wäre verloren.
  if (hatPrivates() && !await firebase.allesGesendet(5000)) throw { code: 'privat-offen' };
  gehtGerade = true; speicher.trenne();
  try { await firebase.verlasse(haushalt, allein); } catch (e) { gehtGerade = false; speicher.verbinde(firebase.tor); throw e; }
  const konto = merke.lies('konto');
  haushalt = null; speicher.leeren(); buch.vergiss(); fehlbuch.vergiss(); nutzung.vergiss(); merke.vergiss(); merke.setze('haushalt', ''); merke.setze('konto', konto); // bricht es danach ab, liegt hier nichts Altes mehr
}
function zeigeKonto(zurueck) {
  abmeldenSicher = false;
  const erster = haushalt === ERSTER, name = nameFeld(meinName()), gesichert = h('p', { class: 'klein', role: 'status' }), post = h('p', { class: 'klein' });
  const [sichern, hinweis] = tatknopf({ text: 'Namen speichern', klasse: 'chip voll', f: 'name-sichern', waehrend: 'Wird gespeichert …', tue: async () => {
    const n = name.value.trim();
    if (n && n !== meinName()) {
      if (erster) speicher.schreibe(L.setzeAnzeigename(speicher.stand(), ich, n)); else await firebase.benenne(haushalt, n);
      gesichert.textContent = 'Gespeichert.'; zeichne();
    }
    name.value = n || meinName(); sichern.hidden = true;
  } });
  sichern.hidden = true;
  name.addEventListener('input', () => { gesichert.textContent = hinweis.textContent = ''; sichern.hidden = !name.value.trim() || name.value.trim() === meinName(); });
  // Auch wer ohne den Knopf weitergeht oder das Blatt schließt, hat gespeichert. Das iPhone meldet dabei nicht immer „change“.
  const nimmMit = () => { if (!sichern.hidden) sichern.click(); };
  name.addEventListener('change', nimmMit); $('blatt').addEventListener('close', nimmMit, { once: true });
  unterseite('Konto', () => { nimmMit(); zurueck(); }, h('form', { class: 'feld name', onsubmit: (e) => { e.preventDefault(); name.blur(); } }, h('p', { class: 'ueber' }, 'Dein Name'), name, sichern, hinweis, gesichert, jeNach(h('p', { class: 'klein' }, 'So sehen dich die anderen im Haushalt.'), null)),
    h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Angemeldet mit'), h('p', { class: 'mail' }, firebase.mail())),
    h('div', { class: 'wahl' }, tatknopf({ text: 'Passwort ändern', klasse: 'chip', f: 'passwort', waehrend: 'Wird geschickt …', tue: async () => { await firebase.passwortVergessen(firebase.mail()); post.textContent = 'Du bekommst eine E-Mail mit einem Link. Er landet manchmal im Spam-Ordner.'; } })), post,
    h('div', { class: 'unten' }, h('button', { class: 'loeschen', 'data-f': 'abmelden', onclick: meldeAb }, 'Auf diesem Gerät abmelden'), !erster && h('button', { class: 'loeschen', 'data-f': 'konto-loeschen', onclick: () => wandle(() => zeigeKontoLoeschen(() => wandle(() => zeigeKonto(zurueck)))) }, 'Konto löschen')));
}
/** Aus den Einstellungen oder, ohne `zurueck`, von der Seite für den Code. */
function zeigeKontoLoeschen(zurueck, hinweis = '') {
  const wort = wortFeld(false), fehler = h('p', { class: 'fehler', role: 'alert' }, hinweis), knopf = h('button', { class: 'chip voll gefahr', 'data-f': 'endgueltig' }, 'Konto endgültig löschen'), allein = haushalt && mitglieder().length < 2;
  const los = async (e) => {
    e.preventDefault(); fehler.textContent = ''; knopf.disabled = true; knopf.textContent = 'Wird gelöscht …';
    try {
      await firebase.pruefePasswort(wort.value);
      const sonst = !haushalt && await firebase.findeHaushalt(); // auf einem anderen Gerät eingetreten: erst zeigen, was mitgelöscht würde
      if (sonst) { schliesseBlatt(); betrete(sonst); melde('Dein Konto gehört schon zu einem Haushalt. Löschen geht in den Einstellungen.'); return; }
      if (haushalt) await verlasseHaushalt(allein);
      try { await firebase.loescheKonto(); } catch (f) { if (gehtGerade) return await verlasseGeraet(false, true); throw f; } // schon ausgetreten: Auf der Seite für den Code geht es weiter
      await verlasseGeraet(true); return;
    } catch (f) {
      if (f?.daten) { haushaltDaten = f.daten; return zeigeKontoLoeschen(zurueck, fehlerText(f)); }
      fehler.textContent = f?.code === 'auth/invalid-credential' ? 'Das Passwort stimmt nicht.' : fehlerText(f); }
    knopf.disabled = false; knopf.textContent = 'Konto endgültig löschen';
  };
  const text = !haushalt ? 'Deine E-Mail-Adresse, dein Name und deine privaten Listen werden gelöscht.' : allein ? 'Dein Konto, alle Listen und alle Einkäufe werden gelöscht. Das lässt sich nicht zurücknehmen.' : `Dein Konto wird gelöscht${hatPrivates() ? ', auch deine privaten Listen' : ''}. Die ${hatPrivates() ? 'geteilten ' : ''}Listen bleiben bei den anderen im Haushalt. Das lässt sich nicht zurücknehmen.`;
  const zeige = () => unterseite('Konto löschen', zurueck || schliesseBlatt, h('p', {}, text), h('form', { class: 'anmeldung', onsubmit: los }, beschriftet(wort), fehler, knopf));
  if (zurueck) return zeige();
  verlasseBlatt(); delete $('blatt').dataset.laden; zeige(); oeffneBlatt();
}
/** Links, mit denen andere einen eigenen Haushalt gründen. Der Betreiber sieht dazu den Schalter und wie viele es schon sind. */
function zeigeWeitergeben(zurueck) {
  const chef = haushalt === ERSTER && !!merke.lies('betreiber'), offen = h('div', { class: 'codes' }), zahl = h('p', { class: 'klein' }, 'Wird geladen …'), neu = h('div', { class: 'wahl' }), schalter = h('div', {});
  const lade = async () => {
    try {
      const [alle, n] = await Promise.all([firebase.gruendungen(chef), chef ? 0 : firebase.weitergegeben()]), frei = alle.filter((g) => g.eigen && !g.haushalt && !(g.bis < Date.now() && g.bis)), rest = WEITERGEBEN_HOECHSTENS - n, benutzt = alle.filter((g) => g.haushalt), andere = benutzt.filter((g) => !g.eigen).length;
      offen.replaceChildren(...frei.map((g) => h('div', { class: 'feld' }, codeKarte(g.code, 'gruendung', g.bis ? `Gilt bis ${tagText(g.bis)} und nur einmal.` : `Erstellt am ${tagText(g.seit)}. Gilt nur einmal.`), h('span', { class: 'tat' }, tatknopf({ text: 'Link löschen', frage: 'Wirklich löschen?', f: 'code-weg', tue: async () => { await firebase.loescheGruendung(g.code); await lade(); } })))));
      neu.hidden = !chef && rest < 1;
      zahl.textContent = chef ? (benutzt.length ? `${benutzt.length === 1 ? 'Ein Haushalt ist' : `${benutzt.length} Haushalte sind`} so schon entstanden${andere ? `, ${andere} davon über andere` : ''}.` : 'Bisher ist noch kein Haushalt dazugekommen.') : rest < 1 ? `Du hast alle ${WEITERGEBEN_HOECHSTENS} Einladungen verschickt.` : `Du kannst noch ${rest === 1 ? 'einen Link' : `${rest} Links`} verschicken.`;
    } catch (e) { zahl.textContent = fehlerText(e); }
  };
  neu.append(...tatknopf({ text: 'Neuen Link erstellen', klasse: 'chip', f: 'neuer-code', waehrend: 'Wird erstellt …', tue: async () => { await firebase.neueGruendung(chef); nutzung.zaehle('weitergeben'); await lade(); } }));
  unterseite('Kauyo weitergeben', zurueck, h('p', { class: 'klein' }, `Für Freunde oder Familie, die eigene Listen möchten. Sie sehen ${jeNach('eure', 'deine')} Listen nicht. Jeder Link ist für eine Person, sie kann danach andere zu sich einladen.${haushalt === ERSTER ? '' : ` Soll jemand bei ${jeNach('euch', 'dir')} mitschreiben, lade unter „Haushalt“ ein.`}`), neu, offen, zahl, schalter);
  lade();
  if (chef) firebase.darfWeitergeben().then((an) => schalter.replaceChildren(h('label', { class: 'schalter' }, 'Alle dürfen weitergeben', h('input', { type: 'checkbox', 'data-f': 'weitergeben-an', checked: an, onchange: async (e) => { const b = e.currentTarget; try { await firebase.setzeWeitergeben(b.checked); } catch (f) { b.checked = !b.checked; melde(fehlerText(f)); } } })), h('p', { class: 'klein' }, `Jedes Konto kann dann bis zu ${WEITERGEBEN_HOECHSTENS} Links für neue Haushalte verschicken. Diesen Schalter siehst nur du.`)), () => {});
}
/** Der Weg in Safari unter iOS 27.3, im Simulator nachgesehen am 25.12.2026. „Teilen“ steht nur bei anderer Adressleiste gleich da. */
const imIphoneBrowser = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 && !(matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);
function zeigeHeim(zurueck) {
  unterseite('Auf den Home-Bildschirm', zurueck || schliesseBlatt, h('p', {}, 'Dann öffnest du Kauyo wie jede andere App, ohne Adressleiste.'), h('ol', { class: 'schritte' },
    h('li', {}, 'Tippe links in der Adressleiste auf die drei Striche und dann auf „Teilen“. Siehst du „Teilen“ (Quadrat mit Pfeil) sofort, fang damit an.'), h('li', {}, 'Tippe auf „Mehr anzeigen“, „Zum Home-Bildschirm“ und „Hinzufügen“.'), h('li', {}, 'Öffne Kauyo von dort und melde dich einmal mit deiner E-Mail und deinem Passwort an.')));
}
let heimfrage = false, wegUhr = 0;
function frageHeim() {
  const [mal, tag] = (merke.lies('heim') || '0 ').split(' '), heute = tagVon(Date.now()); if (wegUhr || !imIphoneBrowser() || Number(mal) >= 3 || tag === heute) return;
  let ruhig = 0;
  wegUhr = setInterval(() => {
    if (anmeldung !== 'ja' || !ich || document.hidden || meldungen.length || frage || wortfrage || nutzfrage || document.querySelector('dialog[open], .start')) return;
    if (++ruhig < 4) return;
    clearInterval(wegUhr); wegUhr = 0; merke.setze('heim', `${Number(mal) + 1} ${heute}`); heimfrage = true; zeichneMeldungen();
  }, 1000);
}
/** Nur für den Betreiber: Wörter ohne Bild, die häufigsten oben. Was inzwischen ein Bild hat, fällt von selbst heraus. */
function zeigeFehlende(zurueck) {
  const liste = h('ul', { class: 'woerter' }), stand = h('p', { class: 'klein' }, 'Wird geladen …'), taten = h('div', { class: 'wahl' });
  const lade = async () => {
    try {
      const alle = (await firebase.fehlendeWoerter()).filter((w) => !imKatalog(w.wort).symbol);
      liste.replaceChildren(...alle.map((w) => h('li', {}, h('span', { class: 'name' }, w.wort), h('span', { class: 'wert' }, `${w.zahl}×`),
        h('button', { class: 'weg', 'data-f': 'wort-weg', 'aria-label': `${w.wort} löschen`, onclick: async (e) => { e.currentTarget.disabled = true; try { await firebase.loescheWort(w.wort); } catch (f) { stand.textContent = fehlerText(f); return; } await lade(); } }, zeichen('kreuz')))));
      stand.textContent = alle.length ? 'Die Zahl sagt, auf wie vielen Geräten das Wort vorkam.' : 'Gerade fehlt kein Bild.';
      taten.replaceChildren(...(alle.length ? tatknopf({ text: 'Liste kopieren', klasse: 'chip', f: 'woerter-kopieren', tue: async () => { await navigator.clipboard.writeText(alle.map((w) => `${w.wort} (${w.zahl})`).join('\n')); melde('Liste kopiert'); } }) : []));
    } catch (e) { stand.textContent = e.code === 'permission-denied' ? 'Dafür fehlt noch die neue Regel in Firebase.' : fehlerText(e); }
  };
  unterseite('Fehlende Bilder', zurueck, stand, liste, taten);
  lade();
}

/* ---------- Rückmeldungen ---------- */
let postNeu = 0, postGesucht = 0;
/** Nur beim Betreiber: Ist etwas gekommen, seit er zuletzt nachgesehen hat? Höchstens alle fünf Minuten. */
function suchePost() {
  if (haushalt !== ERSTER || !merke.lies('betreiber') || Date.now() - postGesucht < 5 * 60e3) return;
  postGesucht = Date.now();
  firebase.neueRueckmeldungen(Number(merke.lies('post')) || 0).then((n) => { if (n !== postNeu) { postNeu = n; zeichne(); if ($('blatt').open) haushaltNeu?.(); } }, () => {});
}
/** Eine Idee oder ein Fehler, in eigenen Worten. Was mitgeht, steht vor dem Abschicken da. Getipptes bleibt, bis es angekommen ist. */
function zeigeMelden(zurueck) {
  let { art, text } = liesEntwurf(merke.lies('rueckmeldung')), kennung = null; const name = (meinName() || 'Ohne Namen').slice(0, 30);
  const dabei = geraetText({ ua: navigator.userAgent, finger: navigator.maxTouchPoints, alsApp: navigator.standalone || matchMedia('(display-mode: standalone)').matches, breite: innerWidth, hoehe: innerHeight, fassung: meineFassung });
  const feld = h('textarea', { class: 'text lang', rows: 5, maxlength: LAENGE, autocapitalize: 'sentences', value: text }), geht = h('p', { class: 'klein' }), fehler = h('p', { class: 'fehler', role: 'alert' });
  const arten = h('div', { class: 'wahl', role: 'group', 'aria-label': 'Worum geht es?' }, Object.entries(ARTEN).map(([a, heisst]) => h('button', { type: 'button', class: 'chip', 'data-f': `art-${a}`, onclick: () => { art = a; sichere(); male(); } }, heisst)));
  const sichere = () => { kennung = null; merke.setze('rueckmeldung', feld.value.trim() ? JSON.stringify({ art, text: feld.value }) : ''); };
  const male = () => {
    for (const b of arten.children) b.setAttribute('aria-pressed', String(b.dataset.f === `art-${art}`));
    feld.placeholder = art === 'idee' ? 'Was würdest du dir wünschen?' : 'Was wolltest du machen, und was ist passiert?';
    feld.setAttribute('aria-label', feld.placeholder);
    geht.textContent = art === 'idee' ? `Mit dabei: dein Name (${name}). Deine Listen nicht.` : `Mit dabei: dein Name (${name}) und womit du Kauyo nutzt (${dabei}). Deine Listen nicht.`;
  };
  const knopf = h('button', { class: 'chip voll', 'data-f': 'abschicken' }, 'Abschicken');
  const los = async (e) => {
    e.preventDefault(); if (knopf.ariaDisabled === 'true') return;
    fehler.textContent = '';
    if (!feld.value.trim()) { fehler.textContent = 'Schreib noch kurz, worum es geht.'; return feld.focus(); }
    knopf.ariaDisabled = 'true'; knopf.textContent = 'Wird geschickt …'; feld.readOnly = true; kennung ||= firebase.neueKennung();
    try {
      await firebase.gibRueckmeldung(kennung, { art, text: feld.value.trim(), name, ...(art === 'fehler' && { geraet: dabei }) });
      merke.setze('rueckmeldung', ''); nutzung.zaehle('melden');
      if (knopf.isConnected) wandle(() => unterseite('Danke!', zurueck, h('p', {}, art === 'idee' ? 'Deine Idee ist angekommen.' : 'Deine Meldung ist angekommen.')));
      else melde('Rückmeldung ist angekommen');
      return;
    } catch (f) { fehler.textContent = fehlerText(f); }
    knopf.ariaDisabled = null; knopf.textContent = 'Abschicken'; feld.readOnly = false;
  };
  feld.addEventListener('input', () => { fehler.textContent = ''; sichere(); });
  male();
  unterseite('Rückmeldung', zurueck, h('form', { class: 'melden', onsubmit: los }, arten, feld, geht, fehler, knopf));
  $('blatt').querySelector(':scope > :not([hidden]) .fertig').remove(); // sonst hielte man „Fertig“ für das Abschicken
}
/** Nur für den Betreiber: was geschrieben wurde, das Neueste oben. */
function zeigePost(zurueck) {
  const liste = h('ul', { class: 'post' }), stand = h('p', { class: 'klein' }, 'Wird geladen …'), taten = h('div', { class: 'wahl' }), gesehen = Number(merke.lies('post')) || 0;
  const lade = async () => {
    try {
      const alle = await firebase.rueckmeldungen();
      liste.replaceChildren(...alle.map((r) => h('li', {}, h('p', { class: 'wer' }, h('span', { class: 'name' }, r.name), r.am > gesehen && h('span', { class: 'neupunkt' }, 'Neu'), h('span', { class: 'leise' }, `${ARTEN[r.art]}, ${new Date(r.am).toLocaleString('de-DE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`)),
        h('p', { class: 'was' }, r.text), r.geraet && h('p', { class: 'klein' }, r.geraet), h('span', { class: 'tat' }, tatknopf({ text: 'Löschen', frage: 'Wirklich löschen?', f: 'post-weg', tue: async () => { await firebase.loescheRueckmeldung(r.id); await lade(); } })))));
      stand.textContent = alle.length ? '' : 'Noch hat niemand etwas geschrieben.'; stand.hidden = !!alle.length;
      taten.replaceChildren(...(alle.length ? tatknopf({ text: 'Alle kopieren', klasse: 'chip', f: 'post-kopieren', tue: async () => { await navigator.clipboard.writeText(alsText(alle)); melde('Rückmeldungen kopiert'); } }) : []));
      if (alle.length) merke.setze('post', String(alle[0].am));
      postNeu = 0; zeichne();
    } catch (e) { stand.hidden = false; stand.textContent = e.code === 'permission-denied' ? 'Dafür fehlt noch die neue Regel in Firebase.' : fehlerText(e); }
  };
  unterseite('Rückmeldungen', zurueck, stand, liste, taten);
  lade();
}

/* ---------- Nutzung ---------- */
/** Nur für den Betreiber: die Tagessummen aller, die zugestimmt haben. */
function zeigeNutzung(zurueck) {
  const heute = tagVon(Date.now()), inhalt = h('div', { class: 'nutzung' }), stand = h('p', { class: 'klein' }, 'Wird geladen …');
  let art = 'woche', tag = heute, tage = {}, alleFunktionen = false;
  const wahl = h('div', { class: 'wahl', role: 'group', 'aria-label': 'Zeitraum' }, Object.entries(ZEITEN).map(([a, name]) => h('button', { type: 'button', class: 'chip', 'data-f': `zeit-${a}`, onclick: () => { art = a; tag = heute; male(); } }, name)));
  const zahl = (wert, name, dazu) => h('div', { class: 'messwert' }, h('p', { class: 'gross' }, wert), h('p', {}, name), dazu && h('p', { class: 'leise' }, dazu));
  const balken = (liste) => { const hoechst = Math.max(1, ...liste.map((x) => x.wert)); return h('ul', { class: 'balken' }, liste.map((x) => h('li', {}, h('span', { class: 'name' }, x.name), h('span', { class: 'wert' }, String(x.wert)), h('span', { class: 'spur', style: `--b:${(x.wert / hoechst * 100).toFixed(1)}%` })))); };
  const teil = (titel, ...was) => h('section', {}, h('h3', {}, titel), ...was);
  /** Säulen je Tag oder Monat. Ein Finger oder die Maus darüber zeigt den Wert, vorgelesen werden alle. */
  const verlauf = (b) => {
    const hoechst = Math.max(1, ...b.verlauf.map((v) => v.wert)), sage = (v) => `${v.lang}: ${v.wert} Mal`, bester = b.verlauf.reduce((a, v) => (v.wert > a.wert ? v : a)), ruhe = `Am meisten: ${sage(bester)}`, wert = h('p', { class: 'klein' }, ruhe);
    const jede = b.verlauf.length > 12 ? 7 : 1, saeulen = b.verlauf.map((v, i) => h('span', { class: v.spaeter ? 'spaeter' : null, style: `--b:${(v.wert / hoechst * 100).toFixed(1)}%` }, h('i', {}), h('small', {}, i % jede ? '' : v.kurz)));
    const feld = h('div', { class: 'saeulen', role: 'img', 'aria-label': `Geöffnet. ${b.verlauf.filter((v) => !v.spaeter).map(sage).join(', ')}` }, saeulen);
    const zeige = (e) => { const r = feld.getBoundingClientRect(), i = Math.min(saeulen.length - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * saeulen.length))); saeulen.forEach((s, n) => s.classList.toggle('da', n === i)); wert.textContent = sage(b.verlauf[i]); };
    feld.addEventListener('pointerdown', zeige); feld.addEventListener('pointermove', zeige);
    feld.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse') return; saeulen.forEach((s) => s.classList.remove('da')); wert.textContent = ruhe; });
    return [wert, feld];
  };
  const male = () => {
    for (const b of wahl.children) b.setAttribute('aria-pressed', String(b.dataset.f === `zeit-${art}`));
    const b = bericht(tage, art, tag, heute), vor = nachbar(art, tag, -1, tage, heute), nach = nachbar(art, tag, 1, tage, heute), geraete = (n) => (n === 1 ? '1 Gerät' : `${n} Geräte`);
    const blaettere = (ziel, f, name) => h('button', { type: 'button', class: 'rund', 'data-f': f, 'aria-label': name, disabled: !ziel, onclick: () => { tag = ziel; male(); inhalt.querySelector(`[data-f=${f}]:not([disabled])`)?.focus({ preventScroll: true }); } }, zeichen(f === 'davor' ? 'links' : 'pfeil'));
    const mehr = b.funktionen.length > 8 && !alleFunktionen;
    inhalt.replaceChildren(
      h('div', { class: 'zeitraum' }, art !== 'alles' && blaettere(vor, 'davor', 'Davor'), h('p', { 'aria-live': 'polite' }, b.name), art !== 'alles' && blaettere(nach, 'danach', 'Danach')),
      ...(!b.auf ? [h('p', { class: 'klein' }, 'In dieser Zeit wurde nichts gezählt.')] : [
        h('div', { class: 'messwerte' }, zahl(String(b.auf), 'Mal geöffnet'), zahl(String(b.geraete), b.geraete === 1 ? 'Gerät' : 'Geräte', b.neu > 0 && b.neu < b.geraete && `${b.neu} neu`), zahl(dauerText(b.schnitt), 'im Schnitt')),
        teil(art === 'alles' ? 'Geöffnet je Monat' : 'Geöffnet je Tag', ...verlauf(b)),
        teil('Wie lange', balken(b.dauer)),
        teil('Womit', balken(b.arten), h('p', { class: 'klein' }, `${b.app} vom Home-Bildschirm, ${b.browser} im Browser. Wer beides nutzt, zählt als zwei Geräte.`)),
        teil('Was benutzt wird', balken(mehr ? b.funktionen.slice(0, 8) : b.funktionen), mehr && h('button', { type: 'button', class: 'chip', 'data-f': 'alle-funktionen', onclick: () => { alleFunktionen = true; male(); } }, `Alle ${b.funktionen.length} zeigen`), b.nie.length > 0 && h('p', { class: 'klein' }, `Nicht benutzt: ${b.nie.join(', ')}.`)),
        b.einstieg.neu > 0 && teil('Einstieg', h('p', {}, `${b.einstieg.eingetragen} von ${b.einstieg.neu} neuen ${b.einstieg.neu === 1 ? 'Gerät' : 'Geräten'} ${b.einstieg.eingetragen === 1 ? 'hat' : 'haben'} schon etwas eingetragen.`)),
        teil('Wo es hakt', h('ul', { class: 'fassungen' }, b.probleme.slice(0, 6).map((p) => h('li', {}, h('p', { class: 'name' }, p.fassung === 'offen' ? 'Version unbekannt' : `Version ${p.fassung}`), h('p', { class: 'klein' }, [`${p.auf} Mal geöffnet`, p.fehler && `${p.fehler} Fehler`, p.abriss && `${p.abriss} Aussetzer im Netz`, p.abgleich && `${p.abgleich} Störungen beim Abgleich`, !p.fehler && !p.abriss && !p.abgleich && 'keine Probleme'].filter(Boolean).join(', ')))))),
      ]),
      teil('Nach einer Woche wieder da', h('p', {}, b.wieder.von ? `${b.wieder.da} von ${geraete(b.wieder.von).replace(/e$/, 'en')}. Gezählt ist, wer vor mindestens zwei Wochen dazukam und in der zweiten Woche wieder da war.` : 'Dafür müssen die ersten Geräte zwei Wochen dabei sein.')),
      h('div', { class: 'wahl' }, tatknopf({ text: 'Zahlen kopieren', klasse: 'chip', f: 'nutzung-kopieren', tue: async () => { await navigator.clipboard.writeText(berichtText(b)); melde('Zahlen kopiert'); } })));
  };
  unterseite('Nutzung', zurueck, stand);
  firebase.nutzung().then((alle) => {
    if (!stand.isConnected) return;
    tage = alle;
    stand.textContent = Object.keys(tage).length ? 'Gezählt wird nur, wer zugestimmt hat. Wer dahintersteckt, steht hier nirgends.' : 'Noch ist nichts gezählt. Kauyo fragt alle beim Benutzen, ob es mitzählen darf.';
    if (Object.keys(tage).length) { stand.before(wahl, inhalt); male(); }
  }, (e) => { stand.textContent = e.code === 'permission-denied' ? 'Dafür fehlt noch die neue Regel in Firebase.' : fehlerText(e); });
}

const giltFuer = () => jeNach(` Gilt für ${euchAlle()}.`, '');
const tipps = () => [
  ['➕', 'Eintragen', `Tippe unten auf das Plus. Mengen und mehrere Artikel gehen in einem Rutsch: „2 Gurken, 500 g Mehl, Brot“. Mit dem Plus an einem Laden landet es gleich dort. Unter „Zuletzt verwendet“ und „Alle Artikel“ reicht ein Tipp. Gleich danach kannst du Menge und Details dazugeben oder es zurücknehmen.`],
  ['👆', 'Abhaken', 'Tippe auf eine Kachel. Mit „Rückgängig“ kommt sie zurück.'],
  ['✋', 'Details', 'Halte eine Kachel gedrückt, bis sich die Details öffnen: Menge, Laden und mehr. „Dringend“ (oranges Ausrufezeichen) rückt nach vorn, „Wenn’s passt“ (blasse Kachel) ans Ende. Das grüne Prozent heißt Angebot.'],
  ['✏️', 'Name, Symbol, Kategorie', 'Halte die Kachel gedrückt und tippe auf den Stift. Die App merkt sich alles für das nächste Mal.'],
  ['↕️', 'Verschieben', 'Halte eine Kachel gedrückt und zieh sie, sobald sie sich anhebt: an eine andere Stelle, in einen anderen Laden oder unten auf dessen Namen. Die App merkt sich beides.'],
  ['🔔', 'Nicht vergessen', `Trag ein, was ${jeNach('ihr nur erledigen müsst', 'du nur erledigen musst')}: „Pfand wegbringen“ oder „Altbatterien abgeben“. Es steht ganz oben als Zeile, bis ${jeNach('ihr es abhakt', 'du es abhakst')}. Erkennt die App es nicht, tippe nach dem Eintragen auf „Als Erinnerung“.`],
  ['🏷️', 'Angebot ab einem Tag', 'Tippe in den Details auf „Angebot“ und wähle, ab wann. Bis dahin wartet der Artikel klein unter seinem Laden, dann rückt er nach vorn.'],
  ['🎨', 'Mit oder ohne Läden', 'Halte unten „Alle“ gedrückt: Dann steht alles in einer Reihe, und den Laden erkennst du am farbigen Kreis. Noch einmal halten bringt die Läden zurück. Das gilt nur auf deinem Handy.'],
  ['🏪', 'Laden voreinstellen', 'Halte einen Artikel gedrückt, auch unter „Alle Artikel“, und wähle den Laden. Bist du dort, schickt „Gibt’s hier nicht“ ihn zum nächsten.'],
  ['🛒', jeNach('Eure Läden', 'Deine Läden'), `In den Einstellungen wählst du, welche Läden ${jeNach('ihr', 'du')} ${jeNach('benutzt', 'benutzt')} und wo die meisten Lebensmittel und Drogerieartikel stehen sollen. Dort legst du auch eigene an, etwa den Hofladen.${giltFuer()}`],
  ['🔎', 'Vielleicht auch hier', 'Im Laden steht ganz unten, was es dort außerdem geben könnte.'],
  ['↔️', 'Wischen und sortieren', `Wische in der Liste zur Seite: So kommst du von „Alle“ zum nächsten Laden, bei dem etwas ansteht. Halte unten einen Laden gedrückt und zieh ihn, um die Reihenfolge zu ändern.${giltFuer()}`],
  ['📝', jeNach('Eure Listen', 'Deine Listen'), `Tippe oben auf den Namen der Liste. Halte eine Liste gedrückt, um Name, Farbe und Symbol zu ändern oder sie zu löschen. Ziehst du sie dann, sortierst du die Listen.${jeNach(` Alles gilt für ${euchAlle()}${kannPrivat() ? ', außer bei privaten Listen' : ''}.`, '')}`],
  ...(darfPrivat() ? [['🎁', 'Nur für mich', `Etwa für Geschenke: Halte eine Liste gedrückt und schalte „Nur für mich“ ein, oder gleich beim Anlegen. In Kauyo sieht sie dann sonst niemand, auch nicht ${dieAnderen()}. Du erkennst sie am Schloss. „Zuhause“ ist immer geteilt.`]] : []),
  ['👀', 'Bedienhilfen', 'Kauyo folgt der Schriftgröße, dem Kontrast und „Bewegung reduzieren“ aus den Einstellungen deines iPhones. Mit VoiceOver kommt hinter jeder Kachel ein Knopf „Details“, am Computer gehen die Details mit Umschalt und Enter auf.'],
  ['💳', 'Händler-App', `Bist du in einem Laden, öffnet der Knopf mit dem QR-Zeichen dessen App. In „Alle“ kannst du ihn gedrückt halten und eine andere wählen, auch PAYBACK. Karten, die ${jeNach('ihr nicht habt', 'du nicht hast')}, schaltest du in den Einstellungen aus.`],
  ...(zugang && haushalt !== ERSTER ? [['🏡', 'Zusammen einkaufen', 'Unter Einstellungen → Haushalt lädst du jemanden ein. Alle im Haushalt sehen und ändern dieselben Listen, außer den privaten.']] : []),
  ['📶', 'Ohne Netz', 'Trag ein und hake ab wie immer. Der Rest wird nachgeholt.'],
];
/* ---------- Läden ---------- */
/** „Lidl, REWE +6“ */
function laedenKurz() {
  const namen = L.laeden(speicher.stand()).filter((l) => l !== 'andere' && l !== 'egal').map(ladenName);
  return !namen.length ? 'Alle aus' : namen.length > 3 ? `${namen.slice(0, 2).join(', ')} +${namen.length - 2}` : namen.join(', ');
}
function zeigeLaeden(zurueck, zeige) {
  const stand = () => speicher.stand(), schreibe = (ops) => { speicher.schreibe(ops); zeichne(); };
  const haupt = h('div', {});
  const maleHaupt = () => {
    const { alle, reihe } = L.ladenwahl(stand());
    haupt.replaceChildren(...[['lebensmittel', 'Lebensmittel meistens bei'], ['drogerie', 'Drogerie meistens bei']].map(([art, titel]) => [art, titel, reihe.filter((l) => alle[l].art === art)]).filter(([, , wahl]) => wahl.length > 1)
      .map(([art, titel, wahl]) => h('div', { class: 'feld' }, h('p', { class: 'ueber' }, titel), h('div', { class: 'wahl' }, wahl.map((l) => h('button', { class: 'chip', 'data-laden': l, 'data-f': `haupt-${art}-${l}`, 'aria-pressed': String(L.hauptladen(stand(), art) === l), onclick: () => {
        schreibe(L.setzeHauptladen(stand(), art, l)); for (const b of haupt.querySelectorAll(`[data-f^="haupt-${art}-"]`)) b.setAttribute('aria-pressed', String(b.dataset.laden === l)); } }, ladenName(l)))))));
  };
  const { alle, an } = L.ladenwahl(stand()), bearbeite = (id) => wandle(() => zeigeLaden(id, (z) => wandle(() => zeigeLaeden(zurueck, z))));
  // Wer hier umschaltet, behält die Zeile an ihrem Platz. Umsortiert wird erst beim nächsten Öffnen.
  const reihe = (ids) => h('div', { class: 'schalterreihe' }, ids.map((l) => h('label', { class: 'schalter', 'data-laden': l }, h('span', { class: 'name' }, alle[l].name),
    alle[l].eigen && h('button', { type: 'button', class: 'stift', 'data-f': `bearbeite-${l}`, 'aria-label': `${alle[l].name} bearbeiten`, onclick: () => bearbeite(l) }, zeichen('stift')),
    an.has(l) && h('button', { type: 'button', class: 'stift', 'data-f': `hoch-${l}`, 'aria-label': `${alle[l].name} weiter nach vorn`, onclick: () => { const r = einsVor(L.laeden(stand()).filter((x) => x !== 'egal'), l); if (!r) return sage(`${alle[l].name} steht schon ganz vorn`); schreibe(L.ordneLaeden(stand(), r)); zeigeLaeden(zurueck, l); $('blatt').querySelector(`[data-f="hoch-${CSS.escape(l)}"]`)?.focus(); sage(`${alle[l].name}: Platz ${r.indexOf(l) + 1} von ${r.length}`); } }, zeichen('hoch')),
    h('input', { type: 'checkbox', 'data-f': `an-${l}`, checked: an.has(l), onchange: (e) => { schreibe(L.schalteLaden(stand(), l, e.currentTarget.checked)); maleHaupt(); } }))));
  const da = L.alleLaeden(stand()), aus = da.filter((l) => !an.has(l));
  maleHaupt();
  unterseite('Läden', zurueck, haupt,
    h('div', { class: 'feld' }, h('p', { class: 'ueber' }, jeNach('Diese Läden benutzt ihr', 'Diese Läden benutzt du')), reihe(da.filter((l) => an.has(l)))),
    aus.length > 0 && h('details', { class: 'mehr', open: aus.includes(zeige) }, h('summary', { class: 'zeile', 'data-f': 'weitere-laeden' }, h('span', { class: 'name' }, 'Weitere Läden'), h('span', { class: 'wert' }, String(aus.length)), zeichen('pfeil')), reihe(aus)),
    h('label', { class: 'schalter' }, 'In „Alle“ nach Läden ordnen', h('input', { type: 'checkbox', 'data-f': 'ordnen', checked: gruppiert, onchange: schalteGruppen })),
    h('div', { class: 'wahl eigene' }, h('button', { class: 'chip', 'data-f': 'eigener', onclick: () => bearbeite(null) }, 'Eigenen Laden anlegen')),
    h('p', { class: 'klein' }, `Schaltest du einen Laden aus, gehen seine Artikel in den nächsten passenden.${giltFuer()}`));
  if (zeige) $('blatt').querySelector(`[data-f="an-${CSS.escape(zeige)}"]`)?.scrollIntoView({ block: 'center' });
}
/** Eigener Laden. `id` null: Er entsteht erst mit „Anlegen“. */
function zeigeLaden(id, zurueck) {
  const neu = !id, alt = neu ? { name: '', ton: TOENE[L.alleLaeden(speicher.stand()).length % TOENE.length], art: null } : ladenVon(id), d = { ton: alt.ton, art: alt.art || null };
  id ||= neueId(); const sicher = nachfrage();
  const name = h('input', { class: 'text', type: 'text', value: alt.name, placeholder: 'z. B. Hofladen', 'aria-label': 'Name des Ladens', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done', maxlength: 24 }), hinweis = h('p', { class: 'fehler', role: 'alert' });
  const ops = () => L.setzeEigenenLaden(speicher.stand(), id, { name: name.value, ...d });
  const pruefe = () => { const o = ops(); hinweis.textContent = o || !name.value.trim() ? '' : 'Diesen Laden gibt es schon.'; return o; };
  const sichere = () => { const o = !neu && pruefe(); if (o && (name.value.trim() !== alt.name || d.ton !== alt.ton || d.art !== (alt.art || null))) { speicher.schreibe(o); zeichne(); } };
  const waehle = (feld, reihe) => (wert, b) => { d[feld] = wert; for (const x of reihe.children) x.setAttribute('aria-pressed', String(x === b)); sichere(); };
  const farben = h('div', { class: 'farben', role: 'group', 'aria-label': 'Farbe' }), arten = h('div', { class: 'wahl' }), farbe = waehle('ton', farben), art = waehle('art', arten);
  farben.append(...TOENE.map((ton, i) => h('button', { type: 'button', style: `--ton:${ton}`, 'data-f': `farbe-${i}`, 'aria-label': FARBNAMEN[i], 'aria-pressed': String(ton === d.ton), onclick: (e) => farbe(ton, e.currentTarget) })));
  arten.append(...[['lebensmittel', 'Lebensmittel'], ['drogerie', 'Drogerie'], [null, 'Etwas anderes']].map(([a, text]) => h('button', { type: 'button', class: 'chip', 'data-f': `art-${a || 'keine'}`, 'aria-pressed': String(a === d.art), onclick: (e) => art(a, e.currentTarget) }, text)));
  const heim = () => { blattSichere = null; zurueck(id); };
  name.addEventListener('input', pruefe); name.addEventListener('change', sichere);
  fuelleBlatt(h('form', { onsubmit: (e) => { e.preventDefault(); const o = pruefe(); if (!o) { if (!name.value.trim()) hinweis.textContent = 'Gib dem Laden einen Namen.'; name.focus(); return; } if (neu) { speicher.schreibe(o); zeichne(); } else sichere(); heim(); } },
    h('div', { class: 'blattkopf' }, pfeilZurueck(() => { sichere(); heim(); }), h('h2', { tabindex: -1 }, neu ? 'Eigener Laden' : 'Bearbeiten'), neu ? h('button', { class: 'fertig', 'data-f': 'anlegen' }, 'Anlegen') : h('button', { type: 'button', class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    h('div', { class: 'feld' }, name), hinweis,
    h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Farbe'), farben),
    h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Was gibt es dort vor allem?'), arten),
    !neu && h('div', { class: 'unten' }, h('button', { type: 'button', class: 'loeschen', onclick: (e) => {
      if (!sicher(e.currentTarget, 'Wirklich löschen? Seine Artikel wandern in den nächsten passenden Laden')) return;
      speicher.schreibe(L.loescheLaden(speicher.stand(), id)); zeichne(); heim();
    } }, 'Laden löschen'))));
  blattSichere = neu ? null : sichere; $('blatt').querySelector('h2').focus();
}

function zeigeTipps(zurueck) {
  buch.notiere('tipps');
  $('blatt').replaceChildren(h('div', { class: 'blattkopf' }, pfeilZurueck(zurueck), h('h2', { tabindex: -1 }, 'Tipps'), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    h('ul', { class: 'tipps' }, tipps().map(([symbol, titel, text]) => h('li', {}, bild({ symbol }), h('div', {}, h('h3', {}, titel), h('p', {}, text))))));
  $('blatt').scrollTop = 0; $('blatt').querySelector('h2').focus();
}

/* ---------- Neue Fassung ---------- */
// Wer die App gerade erst geöffnet und noch nichts angefasst hat, bekommt die neue Fassung ohne Zutun. Sonst fragt eine Meldung.
let fassung = null, fassungDa = false, spaeter = false, sichtbarSeit = Date.now(), letzteTat = 0;
for (const art of ['pointerdown', 'keydown']) document.addEventListener(art, () => { letzteTat = Date.now(); }, true);
const ladeNeu = () => { speicher.sichere?.(); location.reload(); };
function neueFassung() {
  if (!fassungDa) return;
  const frisch = letzteTat < sichtbarSeit && Date.now() - sichtbarSeit < 15e3 && !document.hidden;
  if (frisch && !$('blatt').open && !$('eingabe').open) return ladeNeu();
  zeichneMeldungen();
}
/* ---------- Aktualisieren: herunterziehen oder in den Einstellungen antippen ---------- */
let leitung = null; // setzt verbinde()
async function aktualisiere() {
  const r = await frischeAuf({ sync: leitung, suche: fassung?.suche, online: () => navigator.onLine });
  buch.notiere('aktualisiert', { ergebnis: r });
  if (r === 'neuladen') ladeNeu();
  return r;
}
async function knopfAktualisieren(e) {
  const knopf = e.currentTarget;
  knopf.disabled = true; knopf.textContent = 'Einen Moment …';
  const r = await aktualisiere();
  if (r === 'neuladen') return;
  knopf.disabled = false; knopf.textContent = r === 'aktuell' ? 'Alles aktuell' : 'Keine Verbindung. Nochmal versuchen';
}
// Im Browser zieht Safari selbst die Seite neu. Als App vom Home-Bildschirm fehlt das, darum hier.
const alsApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
if (alsApp) {
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), text = h('span', { role: 'status' }), oben = h('div', { id: 'frische', hidden: true }, ring, text);
  ring.setAttribute('viewBox', '0 0 24 24'); ring.setAttribute('aria-hidden', 'true');
  for (const [k, d] of [['spur', 'M12 3a9 9 0 1 1-.01 0'], ['bogen', 'M12 3a9 9 0 1 1-.01 0'], ['haken', 'M7.5 12.4l3.1 3.1 6-6.6']]) { const p = document.createElementNS(ring.namespaceURI, 'path'); p.setAttribute('class', k); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); ring.append(p); }
  document.body.append(oben);
  let laeuft = false;
  const teile = [$('kopf'), $('bahn')];
  /** Rückt die Seite um `y` px. Am Ende bleibt kein `transform` stehen. */
  const ruecke = (y, weich) => {
    const zeit = weich && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 420 : 0;
    for (const el of [...teile, oben]) {
      const ziel = el === oben ? `translateY(${y / 2}px)` : y ? `translateY(${y}px)` : '', von = getComputedStyle(el).transform;
      el.style.transform = ziel;
      if (zeit) el.animate([{ transform: von }, { transform: ziel || 'none' }], { duration: zeit, easing: kurve() });
    }
  };
  const zu = () => { ruecke(0, true); oben.dataset.lage = 'weg'; setTimeout(() => { if (!laeuft && oben.dataset.lage === 'weg') { oben.hidden = true; text.textContent = ''; } }, 420); };
  // Wer währenddessen weitermacht, soll nicht warten: Die Seite steht wieder an ihrem Platz, bevor eine Kachel sich verschieben lässt.
  document.addEventListener('pointerdown', () => { if (laeuft && teile[0].style.transform) zu(); }, true);
  zieheHerunter(document.body, {
    darf: (e) => e.pointerType === 'touch' && !laeuft && anmeldung === 'ja' && !$('leiste').hidden && window.scrollY <= 0 && !document.querySelector('dialog[open]') && !!e.target.closest('#kopf, #bahn'),
    beginnt: () => { oben.hidden = false; oben.dataset.lage = 'zieht'; text.textContent = ''; return 0; },
    folgt: (weg) => { const y = nachgabe(weg); ruecke(y); ring.style.setProperty('--teil', Math.min(1, y / SCHWELLE)); oben.classList.toggle('reicht', y >= SCHWELLE); },
    async los(weg) {
      if (nachgabe(weg) < SCHWELLE) return zu();
      laeuft = true; oben.dataset.lage = 'laeuft'; text.textContent = 'Wird aktualisiert …'; ruecke(54, true);
      const [r] = await Promise.all([aktualisiere(), new Promise((f) => { setTimeout(f, 700); })]);
      if (r === 'neuladen') return;
      if (oben.dataset.lage === 'weg') { laeuft = false; return zu(); }
      oben.dataset.lage = r; text.textContent = r === 'aktuell' ? 'Alles aktuell' : 'Keine Verbindung';
      setTimeout(() => { laeuft = false; zu(); }, r === 'aktuell' ? 900 : 1900);
    },
  });
}

/** Das Nutzungsprotokoll soll niemanden überraschen: Beim ersten Mal sagt es die App auf jedem Gerät. */
function weiseHin() {
  if (merke.lies('protokoll-hinweis') || !buch.an()) return;
  const uhr = setInterval(() => {
    if (anmeldung !== 'ja' || !ich || document.hidden || meldungen.length || document.querySelector('dialog[open]')) return;
    clearInterval(uhr); merke.setze('protokoll-hinweis', 'ja');
    melde(jeNach('Kauyo merkt sich, welche Funktionen ihr nutzt, und wird so besser', 'Kauyo merkt sich, welche Funktionen du nutzt, und wird so besser'), { knopf: 'Ansehen', auf: () => zeigeEinstellungen('auswertung') });
  }, 1500);
}

/* ---------- Abgleich ---------- */
let abmeldenSicher = false, gehtGerade = false, raeumt = false, haushaltNeu = null, betrete = () => {}, findeHeim = async () => {};
async function meldeAb(e) {
  const knopf = e.currentTarget;
  if (!firebase) return;
  if (!abmeldenSicher) {
    knopf.textContent = 'Einen Moment …';
    const alles = await firebase.allesGesendet(3000);
    abmeldenSicher = true;
    knopf.textContent = alles ? 'Wirklich abmelden?' : 'Noch nicht alles gesendet. Trotzdem abmelden und diese Änderungen verlieren?';
    return;
  }
  verlasseGeraet(true);
}
/** Räumt dieses Gerät leer und beginnt neu. Mit `abmelden` auch ohne Konto, sonst bleibt es angemeldet. */
async function verlasseGeraet(abmelden, notiz) {
  const konto = merke.lies('konto');
  raeumt = true; briefkasten?.beende(); briefkasten = null; speicher.leeren(); buch.vergiss(); fehlbuch.vergiss(); nutzung.vergiss(); merke.vergiss();
  if (!abmelden && konto) merke.setze('konto', konto);
  if (notiz) merke.setze('raus', 'ja');
  try { await (abmelden ? firebase.abmelden() : firebase.raeumeGeraet()); } catch { /* der Rest gelingt beim Neuladen */ }
  location.reload();
}
async function verbinde() {
  let netzUhr = 0, wegSeit = 0, wache = null, ohneSeit = 0, letzterFehler = null;
  // Beim Öffnen und nach jeder Pause dauert die Verbindung kurz: erst nach einigen Sekunden vor den Augen davon reden.
  function zaehle() {
    clearTimeout(netzUhr);
    netzUhr = setTimeout(() => { ohneNetz = !document.hidden && !speicher.status().verbunden; if (ohneNetz) ohneSeit = Date.now(); zeichne(); }, 7000);
  }
  speicher.beiStatus((s) => {
    holeHeimlose();
    if (ohneSeit && s.verbunden) { buch.notiere('ohne-netz', { sekunden: Math.round((Date.now() - ohneSeit) / 1000) + 7, laut: navigator.onLine ? 'online' : 'offline' }); ohneSeit = 0; }
    const f = s.gestoert ? 'gestoert' : s.fehler; if (f && f !== letzterFehler) buch.notiere('abgleich', { fehler: f }); letzterFehler = f;
    if (s.verbunden) briefkasten?.wecke();
    if (s.verbunden) { clearTimeout(netzUhr); netzUhr = 0; ohneNetz = false; } else if (!netzUhr) zaehle();
    zeichne();
  });
  zaehle();
  // Reißt das Netz genau beim ersten Öffnen ab, fehlt diese Datei. Kommt sie wieder durch, öffnet sich Kauyo einmal neu; Eingetragenes liegt bis dahin auf dem Gerät.
  const { starteFirebase } = await import('./verbindung.js').catch(() => new Promise(() => {
    const nochmalLaden = async () => {
      const ruhig = () => !document.hidden && !$('blatt').open && !$('eingabe').open && speicher.gesichert();
      if (ruhig() && (await fetch('./verbindung.js', { cache: 'reload' }).catch(() => null))?.ok && ruhig()) ladeNeu();
    };
    window.addEventListener('online', nochmalLaden); setInterval(nochmalLaden, 8000);
  }));
  firebase = starteFirebase(zugang, emulator);
  const sende = versand({ buch, tor: firebase.protokoll, bereit: () => da && speicher.status().verbunden });
  const sendeWoerter = wortversand({ buch: fehlbuch, melde: (w, tag) => firebase.meldeWort(w, tag), bereit: () => da && speicher.status().verbunden });
  const sendeNutzung = nutzversand({ buch: nutzung, melde: (tag, zahlen) => firebase.zaehleNutzung(tag, zahlen), bereit: () => da && !document.hidden && speicher.status().verbunden,
    allein: (fn) => (navigator.locks ? navigator.locks.request('kauyo-nutzung', { ifAvailable: true }, (frei) => frei && fn()) : fn()) });
  setInterval(() => { if (!document.hidden) { raeumeProtokoll(); sende(); sendeWoerter(); sendeNutzung(); } }, 60e3);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { buch.sichere(); sende(); raeumeProtokoll(); } });
  let da = false;
  wache = leitungswache({ verbunden: () => speicher.status().verbunden, probe: firebase.probe, aufwecken: firebase.aufwecken });
  leitung = { status: speicher.status, gesichert: speicher.gesichert, verbinde: () => speicher.verbinde(firebase.tor), wecke: wache.wecke, probe: firebase.probe };
  const horche = (pause) => { if (da && !document.hidden && !speicher.status().fehler) wache.pruefe(pause); };
  setInterval(horche, 5000);
  document.addEventListener('pointerdown', () => horche(6000), true); // wer tippt, schaut gerade hin
  window.addEventListener('online', () => { if (da) wache.wecke(); });
  let horcheHaushalt = null;
  betrete = (neu) => {
    haushalt = neu; merke.setze('haushalt', neu); merke.setze('angemeldet', 'ja'); firebase.waehle(neu);
    if (neu !== ERSTER) ich = nutzer.uid;
    else if (ich) { if (!firebase.name()) firebase.setzeName(ich[0].toUpperCase() + ich.slice(1)).catch(() => {}); } // Geräte von vor den Konten: Der Name zieht einmal ins Konto um
    else ich = (firebase.name() || neuerName).trim().toLowerCase() || null;
    if (ich) merke.setze('ich', ich);
    horcheHaushalt?.(); horcheHaushalt = neu === ERSTER ? null : firebase.lauscheHaushalt(neu, (d) => {
      haushaltDaten = d; merke.setze('mitglieder', JSON.stringify({ gruender: d.gruender, mitglieder: d.mitglieder })); zeichne(); if ($('blatt').open) haushaltNeu?.();
    }, () => firebase.binDraussen(neu).then(async (ja) => { if (!ja || gehtGerade) return; if (hatPrivates()) await firebase.allesGesendet(5000); if (!gehtGerade) verlasseGeraet(false, true); }, () => {}));
    if (neu === ERSTER) firebase.istBetreiber().then((ja) => { merke.setze('betreiber', ja ? 'ja' : ''); suchePost(); }, () => {});
    if (!speicher.status().verbunden) { ohneNetz = false; ohneSeit = 0; zaehle(); } // die Zeit auf der Anmeldeseite zählt nicht als „ohne Netz“
    da = true; anmeldung = 'ja'; speicher.verbinde(firebase.tor); starteKurzbefehl(nutzer.uid); zeichne(); if ($('blatt').open) haushaltNeu?.();
    setTimeout(() => { raeumeProtokoll(); sende(); sendeWoerter(); sendeNutzung(); }, 5000);
    frageHeim(); frageNutzung();
  };
  let nutzer = null;
  findeHeim = async () => {
    let neu;
    try { neu = await firebase.findeHaushalt(); } catch { anmeldung = 'stoerung'; return zeichne(); }
    if (haushalt && neu !== haushalt) return verlasseGeraet(false); // was hier lag, gehört woandershin
    if (!haushalt) speicher.leeren(); // Reste ohne Haushalt gehören niemandem
    const vom = linkCode, dabei = mitgebracht.nimm() || (linkCode && { code: linkCode, name: firebase.name() || neuerName }); vergissLink();
    if (neu) { betrete(neu); if (vom) linkUnnoetig(); return; }
    let nochmal = null;
    if (dabei && !dabei.name) nochmal = { code: dabei.code };
    else if (dabei) try { return await loeseEin(dabei.code, dabei.name); } catch (fehler) { nochmal = { code: dabei.code, fehler }; }
    anmeldung = 'haushalt'; zeichne(); if (nochmal) zeichneBeitritt(nochmal);
  };
  firebase.beiAnmeldung((wer) => {
    const warDa = !!nutzer; nutzer = wer;
    if (!wer) {
      if (raeumt) return;
      if (warDa && !merke.lies('konto')) return verlasseGeraet(true); // in einem anderen Fenster abgemeldet: Dieses darf den alten Stand nicht zurückschreiben
      frischAngemeldet = true; // wer sich jetzt anmeldet, ist vielleicht jemand anderes: nicht dem Gedächtnis dieses Fensters trauen
      da = false; anmeldung = 'nein'; merke.setze('angemeldet', ''); horcheHaushalt?.(); horcheHaushalt = null; briefkasten?.beende(); briefkasten = null; speicher.trenne(); return zeichne(); }
    const vorher = merke.lies('konto'), frisch = frischAngemeldet; frischAngemeldet = false;
    merke.setze('konto', wer.uid);
    if (vorher && vorher !== wer.uid) return verlasseGeraet(false);
    if (haushalt && !frisch) { betrete(haushalt); if (linkCode) linkUnnoetig(); return; }
    anmeldung = 'offen'; zeichne(); findeHeim();
  });
  const nochmal = () => { if (da && speicher.status().fehler) speicher.verbinde(firebase.tor); };
  setInterval(() => { if (!document.hidden) nochmal(); }, 60e3);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && anmeldung === 'haushalt') firebase.findeHaushalt().then((h) => { if (h && anmeldung === 'haushalt') betrete(h); }, () => {}); // auf einem anderen Gerät eingetreten
    if (document.hidden) { wegSeit = Date.now(); ohneSeit = 0; clearTimeout(netzUhr); netzUhr = 0; speicher.sichere(); return; }
    if (!speicher.status().verbunden) { ohneNetz = false; zaehle(); }
    if (speicher.status().gestoert && speicher.gesichert()) return ladeNeu(); // hilft wie Schließen und Öffnen
    if (da && Date.now() - wegSeit > 2000) { wache.wecke(); suchePost(); }
    nochmal();
  });
  window.addEventListener('pagehide', () => speicher.sichere());
  /** Einmal am Tag verschwinden die Tage, die älter als 90 Tage sind. Monatssummen haben keinen `tag` und bleiben. Auch wenn dieses Gerät selbst nichts mitschreibt. */
  function raeumeProtokoll() {
    const ab = grenze(Date.now());
    if (merke.lies('protokoll-geraeumt') === ab || !speicher.status().verbunden) return;
    firebase.protokoll.raeume(ab).then(() => merke.setze('protokoll-geraeumt', ab), () => {}); // ohne die Regel in der Datenbank: später
  }
}

/* ---------- Start ---------- */
if (zugang) verbinde();
// Ein Klick daneben schließt, aber nur, wenn er auch daneben begann: Beim Halten einer Liste wird das Blatt unter dem Zeiger niedriger, und das Loslassen landet dann daneben.
for (const id of ['blatt', 'eingabe']) {
  const daneben = (e) => { const r = $(id).getBoundingClientRect(); return e.target === $(id) && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right); };
  let begann = false;
  document.addEventListener('pointerdown', (e) => { begann = daneben(e); }, true);
  $(id).addEventListener('click', (e) => { if (begann && daneben(e)) schliesse($(id)); });
}
for (const id of ['blatt', 'eingabe']) $(id).addEventListener('cancel', (e) => { if (e.target === $(id)) { e.preventDefault(); schliesse($(id)); } }); // Esc
// Herunterziehen schließt, überall im Blatt. Kurz gezogen federt es zurück. Ist der Inhalt gerollt, rollt er zuerst nach oben; am Kopf geht es immer. Die Maus zieht nur dort.
for (const [id, darf] of [
  ['blatt', (e) => matchMedia('(max-width: 699px)').matches && (e.pointerType === 'touch' ? $('blatt').scrollTop <= 0 || e.target.closest('.blattkopf') : e.target.closest('.blattkopf') && !e.target.closest('button'))],
  ['eingabe', (e) => e.pointerType === 'touch'],
]) {
  const dialog = $(id);
  zieheHerunter(dialog, {
    darf: (e) => e.clientY >= dialog.getBoundingClientRect().top && darf(e),
    beginnt() {
      if (dialog === $('blatt')) gleitet?.();
      const steht = fahrt?.dialog === dialog ? fahrt.stand() : new DOMMatrix(getComputedStyle(dialog).transform).m42;
      if (fahrt?.dialog === dialog) { fahrt.cancel(); fahrt = null; }
      for (const a of dialog.getAnimations()) if (a.animationName !== 'dunkler') a.cancel();
      return steht;
    },
    folgt(weg) {
      dialog.classList.add('zieht'); dialog.style.transition = 'none'; dialog.style.transform = `translateY(${weg}px)`;
    },
    los(weg, zu) {
      if (zu) schliesse(dialog);
      dialog.classList.remove('zieht'); dialog.style.transform = ''; void dialog.offsetWidth; dialog.style.transition = '';
      if (zu || !weg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!kannTreiben) { dialog.animate([{ transform: `translateY(${weg}px)` }, { transform: 'none' }], { duration: 500, easing: kurve() }); return; }
      const mein = fahre(dialog, weg, 500); wennGemalt([mein], () => fahrt === mein);
    },
  });
}
// Das Ereignis kommt verspätet. Ist dann schon das nächste Blatt offen, hat verlasseBlatt() bereits aufgeräumt.
$('blatt').addEventListener('close', () => { if (!$('blatt').open) { meldeLaden(); verlasseBlatt(); } });
for (const id of ['blatt', 'eingabe']) $(id).addEventListener('close', () => {
  suchBlick();
  const a = document.activeElement; // Der alte Auslöser ist weg: Dann bleibt der Fokus im geschlossenen Blatt hängen
  if (!ausloeser || document.querySelector('dialog[open]') || (a !== document.body && !a.closest('dialog'))) return;
  (document.querySelector(`:not(dialog *, [inert] *)[data-f="${CSS.escape(ausloeser)}"]`) || $('liste').querySelector('.haupt'))?.focus({ preventScroll: true });
});
speicher.beiAenderung(() => {
  zeichne(); holeHeimlose(); if (haushalt === ERSTER && $('blatt').open) haushaltNeu?.();
  if (!blattId || blattRuht || document.activeElement?.id === 'notiz' || document.activeElement?.type === 'date') return;
  if (finger.size) blattWartet = true; else zeichneBlatt();
});
document.addEventListener('visibilitychange', () => {
  finger.clear();
  if (document.hidden) return;
  if (Date.now() - Number(merke.lies('da')) > 5 * 60e3) buch.notiere('geoeffnet', {});
  sichtbarSeit = Date.now(); spaeter = false;
  neuAnfangen();
  zeichne(); neueFassung(); fassung?.sucheBald();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', zeichne);
setInterval(() => { if (!document.hidden && ich) zeichne(); }, 60e3);
// Wer die App Stunden später wieder öffnet, plant neu und sieht darum alles, nicht nur den Laden vom letzten Einkauf.
function neuAnfangen() {
  const zuletztDa = Number(merke.lies('da')); merke.setze('da', String(Date.now()));
  if (!zuletztDa || Date.now() - zuletztDa < NEUANFANG_MS || $('blatt').open || $('eingabe').open) return;
  laden = 'alle'; listeId = L.ZUHAUSE; merkOffen = false; merke.setze('ansicht', laden); merke.setze('liste', listeId);
  frage = wortfrage = null; nutzfrage = heimfrage = false; meldungen = []; alleLetzten = false; entwurf = neueListe = ''; window.scrollTo(0, 0);
}
for (const art of ['visibilitychange', 'pagehide']) (art === 'pagehide' ? window : document).addEventListener(art, () => { if (art === 'pagehide' || document.hidden) merke.setze('da', String(Date.now())); });
neuAnfangen(); buch.notiere('geoeffnet', {});
zeichne();
if (zugang) weiseHin();
// Auf diesem Rechner nur mit ?dienst, damit beim Entwickeln nie eine alte Fassung aus dem Zwischenspeicher kommt.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('dienst'))) {
  fassung = wacheFassung({ dienst: navigator.serviceWorker, neu: () => { fassungDa = true; neueFassung(); } });
  setInterval(() => { if (!document.hidden) fassung.sucheBald(); }, 15 * 60e3);
  // Erst wenn die App steht: alle Bilder in Ruhe holen, damit sie auch im Laden ohne Netz da sind.
  navigator.serviceWorker.ready.then((r) => setTimeout(() => r.active?.postMessage({ bilder: BILDER.map(bildAdresse) }), 5e3));
}

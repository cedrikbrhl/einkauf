// Einkauf: Oberfläche. Zeichnet den Stand und schickt Änderungen an den Speicher. Texte immer als Text, nie als HTML.
import { LAEDEN, LADEN_IDS } from './laeden.js';
import { KATEGORIEN, KATEGORIEZEICHEN, normalisiere, detailsVon, listenZeichen } from './katalog.js';
import * as L from './logic.js';
import { lokalerSpeicher } from './speicher.js';
import { beispiel } from './beispiel.js';
import { abgleichSpeicher } from './abgleich.js';
import { FIREBASE } from './zugang.js';
import { aufnahme, gleite } from './gleiten.js';

const RUECKGAENGIG_MS = 5000, LANG_MS = 430, RUHE_MS = 700, KLICK_MS = 120;
const $ = (id) => document.getElementById(id);
const merke = {
  lies(k) { try { return localStorage.getItem(`einkauf-${k}`); } catch { return null; } },
  setze(k, v) { try { localStorage.setItem(`einkauf-${k}`, v); } catch { /* gesperrt: gilt nur bis zum Schließen */ } },
};
const gesperrt = { getItem() { throw new Error('kein Speicher'); }, setItem() { throw new Error('kein Speicher'); } };
let ablage = gesperrt;
try { ablage = window.localStorage; } catch { /* gesperrt */ }

// Nur zum Entwickeln: ?emulator auf diesem Rechner spricht mit einer Test-Datenbank statt mit der echten.
const emulator = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('emulator') ? location.hostname : null;
const zugang = emulator ? { apiKey: 'demo', projectId: 'demo-einkauf' } : FIREBASE;
const speicher = zugang ? abgleichSpeicher({ ablage }) : lokalerSpeicher({ ablage, start: () => beispiel(Date.now()) });
/** 'ja', 'nein' oder 'offen' (Firebase hat noch nicht geantwortet). Wer schon angemeldet war, sieht die Liste sofort. */
let anmeldung = !zugang || merke.lies('angemeldet') ? 'ja' : 'offen', firebase = null, ohneNetz = false;
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
let ich = merke.lies('ich');
let laden = merke.lies('ansicht');
if (laden !== 'alle' && !LAEDEN[laden]) laden = 'alle';
let listeId = merke.lies('liste') || L.ZUHAUSE;
/** Farbtöne für weitere Listen, der Reihe nach. */
const TOENE = [256, 145, 85, 305, 200, 24, 175, 340];
let falteOffen = false, anker = null, frage = null, meldungen = [], uhr = 0, blattId = null, blattVorher = null, blattRuht = false, blattSichere = null, nurDiesmal = false;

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
  plus: 'M12 5v14M5 12h14', pfeil: 'M9 5l7 7-7 7', mehr: 'M6 12h.01M12 12h.01M18 12h.01', zu: 'M6 6l12 12M18 6L6 18',
  karte: 'M4 7.5A2.5 2.5 0 0 1 6.500 5h11A2.500 2.500 0 0 1 20 7.500v9a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 16.500zM8 9v6M11 9v6M13.500 9v6M16.500 9v6',
  runter: 'M6 9.500l6 6 6-6',
  regler: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
};
function zeichen(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': name === 'mehr' ? 3.4 : 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  const p = document.createElementNS(svg.namespaceURI, 'path');
  p.setAttribute('d', PFADE[name]); svg.append(p);
  return svg;
}
/** Inhalt austauschen und den Fokus (Tastatur, VoiceOver) auf demselben Knopf lassen. */
function ersetze(el, ...teile) {
  const f = el.contains(document.activeElement) ? document.activeElement.dataset.f : null;
  el.replaceChildren(...teile.filter(Boolean));
  if (f) el.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
}
const bild = (a) => (a.symbol ? h('span', { class: 'bild', 'aria-hidden': 'true' }, a.symbol) : h('span', { class: 'bild buchstabe', 'aria-hidden': 'true' }, [...a.name][0].toUpperCase()));
const zuhause = () => listeId === L.ZUHAUSE;
/** Der Stand, beschränkt auf die offene Liste. Löscht jemand sie, geht es zu Hause weiter. */
function sicht() {
  if (!zuhause() && !speicher.stand().listen[listeId]) listeId = L.ZUHAUSE;
  return L.nurListe(speicher.stand(), listeId);
}
const dieseListe = () => L.listen(speicher.stand()).find((l) => l.id === listeId);
const ladenName = (l) => LAEDEN[l].name;
const beiLaden = (l) => (l === 'egal' ? 'bei „Egal wo“' : l === 'andere' ? 'bei „Anderer Markt“' : `bei ${ladenName(l)}`);

/* ---------- Hauptansicht ---------- */
// Nichts darf unter dem Finger wegrutschen: Solange einer drückt, wird nicht neu gezeichnet. Nach dem Abhaken bleibt
// an der Stelle kurz eine Lücke, damit der nächste schnelle Tipp die Kachel trifft, die man gesehen hat.
const finger = new Set(), gedrueckt = new Set();
let gezeigt = '', wartet = false, blattWartet = false, ruheBis = 0, ruheUhr = 0;
document.addEventListener('pointerdown', (e) => {
  if (e.isPrimary) { finger.clear(); gedrueckt.clear(); }
  finger.add(e.pointerId);
  gedrueckt.add(e.target.closest?.('[data-kachel]')?.dataset.kachel ?? '');
}, true);
function losgelassen(id) {
  finger.delete(id);
  if (finger.size) return;
  gedrueckt.clear();
  if (wartet) zeichne();
  if (blattWartet) zeichneBlatt();
}
for (const art of ['pointerup', 'pointercancel']) document.addEventListener(art, (e) => setTimeout(losgelassen, KLICK_MS, e.pointerId), true);
// Bei schnellen Tipps nacheinander meldet das iPhone keinen Klick, nur „Finger hoch“. Darum hakt bei Berührung schon das
// Loslassen ab. Kommt der Klick doch noch, wird er verschluckt: Er könnte sonst die neue Meldung an derselben Stelle treffen.
let letzterScroll = 0, erledigt = null, ruhtBis = 0; // ruhtBis: Während die Tastatur wegklappt, rutscht die Liste noch
const nah = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 12;
document.addEventListener('scroll', () => { letzterScroll = Date.now(); }, { capture: true, passive: true });
document.addEventListener('click', (e) => {
  finger.clear();
  const doppelt = erledigt && Date.now() - erledigt.am < 500 && nah(erledigt, { x: e.clientX, y: e.clientY });
  erledigt = null;
  if (doppelt) { e.preventDefault(); e.stopPropagation(); }
}, true);
/** Gehört dieser Klick zu einer anderen Kachel als der, die gedrückt wurde? */
const danebengerutscht = (id) => gedrueckt.size > 0 && !gedrueckt.has(id);

function zeichne() {
  if (finger.size) { wartet = true; return; }
  wartet = false;
  if (anmeldung !== 'ja') return zeichneAnmeldung();
  if (!ich) return zeichneStart();
  for (const id of ['kopf', 'leiste', 'meldungen']) $(id).hidden = false;
  const stand = sicht(), jetzt = Date.now();
  clearTimeout(ruheUhr);
  if (jetzt < ruheBis) ruheUhr = setTimeout(zeichne, ruheBis - jetzt);
  else {
    faerbe(zuhause() ? laden : 'liste');
    document.documentElement.style.setProperty('--ton', TOENE[dieseListe().farbe % TOENE.length]);
    // Ein anderer Laden oder eine andere Liste ist sofort da. Ändert sich nur der Inhalt, gleitet er an seinen Platz.
    const ansicht = `${listeId} ${laden}`, vorher = ansicht === gezeigt ? aufnahme() : null;
    zeichneKopf(stand, jetzt); zeichneListe(stand, jetzt);
    if (vorher) gleite(vorher);
    gezeigt = ansicht;
  }
  zeichneLeiste(stand, jetzt); zeichneMeldungen();
}

/** Der Laden färbt den ganzen Raum, auch den Rand hinter der Seite. */
const faerbe = (l) => { document.documentElement.dataset.laden = l; document.body.dataset.laden = l; };

function nurInhalt() {
  gezeigt = '';
  faerbe('alle');
  for (const id of ['kopf', 'leiste', 'meldungen']) { $(id).replaceChildren(); $(id).hidden = true; }
}

const ANMELDEFEHLER = {
  'auth/invalid-credential': 'E-Mail oder Passwort stimmt nicht.', 'auth/wrong-password': 'E-Mail oder Passwort stimmt nicht.', 'auth/user-not-found': 'E-Mail oder Passwort stimmt nicht.', 'auth/invalid-email': 'Diese E-Mail-Adresse ist unvollständig.',
  'auth/too-many-requests': 'Zu viele Versuche. Warte ein paar Minuten.', 'auth/network-request-failed': 'Keine Verbindung. Zum Anmelden brauchst du einmal Netz.', 'auth/user-disabled': 'Dieser Zugang ist gesperrt.',
};
function zeichneAnmeldung() {
  if ($('liste').querySelector(`[data-anmeldung="${anmeldung}"]`)) return; // Getipptes nicht wegwerfen
  nurInhalt();
  if (anmeldung === 'offen') return $('liste').replaceChildren(h('div', { class: 'start', 'data-anmeldung': 'offen' }, h('p', {}, 'Einen Moment …')));
  const mail = h('input', { class: 'text', type: 'email', placeholder: 'E-Mail', 'aria-label': 'E-Mail', autocomplete: 'username', autocapitalize: 'none', required: true });
  const wort = h('input', { class: 'text', type: 'password', placeholder: 'Passwort', 'aria-label': 'Passwort', autocomplete: 'current-password', required: true });
  const fehler = h('p', { class: 'fehler', role: 'alert' }), knopf = h('button', { class: 'chip voll' }, 'Anmelden');
  const los = async (e) => {
    e.preventDefault(); fehler.textContent = ''; knopf.disabled = true; knopf.textContent = 'Anmelden …';
    try { await firebase.anmelden(mail.value.trim(), wort.value); } catch (f) { fehler.textContent = ANMELDEFEHLER[f.code] || `Das hat nicht geklappt (${f.code || 'unbekannt'}).`; }
    knopf.disabled = false; knopf.textContent = 'Anmelden';
  };
  $('liste').replaceChildren(h('div', { class: 'start', 'data-anmeldung': 'nein' }, bild({ symbol: '🛒' }), h('h1', {}, 'Einkauf'), h('p', {}, 'Melde dich einmal an. Danach bleibt dieses Gerät angemeldet.'), h('form', { class: 'anmeldung', onsubmit: los }, mail, wort, fehler, knopf)));
}

/** Eine Zeile unter dem Titel, nur wenn etwas nicht stimmt. */
function lage() {
  if (!zugang) return null;
  const { fehler } = speicher.status();
  if (fehler === 'permission-denied') return 'Dieser Zugang ist nicht freigeschaltet. Es wird nichts abgeglichen.';
  if (fehler) return 'Der Abgleich ist unterbrochen. Es wird weiter versucht.';
  return ohneNetz ? 'Ohne Netz. Änderungen werden nachgeholt.' : null;
}

function zeichneStart() {
  nurInhalt();
  $('liste').replaceChildren(h('div', { class: 'start' }, bild({ symbol: '👋' }),
    h('h1', {}, 'Wer kauft ein?'),
    h('p', {}, 'Die App merkt sich das auf diesem Gerät. So weiß sie, wer etwas eingetragen hat und in welchem Laden du gerade bist.'),
    h('div', { class: 'wahl' }, ['Cedrik', 'Laura'].map((n) => h('button', { class: 'chip', onclick: () => {
      ich = n.toLowerCase(); merke.setze('ich', ich); zeichne();
    } }, n)))));
}

function zeichneKopf(stand, jetzt) {
  const hier = !zuhause() ? null : laden === 'alle' ? L.standort(stand, ich, jetzt) : laden;
  const app = hier && LAEDEN[hier].app;
  const titel = zuhause() && laden !== 'alle' ? h('h1', {}, ladenName(laden))
    : h('h1', {}, h('button', { class: 'titel', 'data-f': 'listen', 'aria-label': `${dieseListe().name}. Andere Liste wählen`, onclick: zeigeListen }, bild({ name: dieseListe().name, symbol: listenZeichen(dieseListe().name) || '📝' }), h('span', {}, dieseListe().name), zeichen('runter')));
  ersetze($('kopf'), h('div', { class: 'spalte kopfzeile' }, titel,
    app && h('a', { class: 'haendler', 'data-f': 'app', 'data-laden': hier, href: app.link, 'aria-label': `${app.name} öffnen` }, zeichen('karte'), app.name),
    h('button', { class: 'rund', 'data-f': 'einst', 'aria-label': 'Einstellungen', onclick: zeigeEinstellungen }, zeichen('regler'))),
  lage() && h('p', { class: 'spalte lage', role: 'status' }, lage()));
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).backgroundColor;
}

function zeichneListe(stand, jetzt) {
  if (zugang && !speicher.status().geladen) return $('liste').replaceChildren(speicher.status().fehler === 'permission-denied' ? leer('Kein Zugriff auf die Liste', 'Melde dich in den Einstellungen ab und mit dem richtigen Zugang wieder an.') : leer('Eure Liste wird geladen', 'Beim ersten Mal braucht das kurz Netz.'));
  const teile = zuhause() ? teileLaeden(stand, jetzt) : teileFrei(stand, jetzt);
  const letzte = L.zuletzt(stand);
  if (letzte.length) teile.push(h('section', { class: 'zuletzt', 'data-anker': 'zuletzt' }, h('h2', {}, 'Zuletzt verwendet'),
    h('ul', { class: 'kacheln vorrat', lang: 'de' }, letzte.map((a) => vorratKachel(a, `z-${a.id}`, (li) => {
      li.classList.add('weg'); ruheBis = Date.now() + RUHE_MS; trageEin(a.name, a.notiz);
    })))));
  if (!zuhause() || laden === 'alle') teile.push(stoebern(stand));
  // Beim Eintragen wächst die Liste oben. Damit nichts wegrutscht, bleibt der angetippte Abschnitt an seinem Platz.
  const wo = () => anker && $('liste').querySelector(`[data-anker="${CSS.escape(anker)}"]`)?.getBoundingClientRect().top;
  const vorher = wo();
  ersetze($('liste'), ...teile);
  const nachher = wo();
  if (vorher != null && nachher != null) window.scrollBy(0, nachher - vorher);
  anker = null;
}

const leer = (titel, text, symbol) => h('div', { class: 'leer' }, symbol && bild({ symbol }), h('p', { class: 'gross' }, titel), h('p', {}, text));
const hinweis = (text) => h('p', { class: 'hinweis' }, text);

function teileLaeden(stand, jetzt) {
  const { gruppen, vielleicht } = L.ansicht(stand, laden, jetzt);
  const nachLaden = LADEN_IDS.map((l) => ({ laden: l, kacheln: vielleicht.filter((k) => k.laden === l) })).filter((g) => g.kacheln.length);
  const teile = [];
  if (!gruppen.length) teile.push(leer(laden === 'alle' ? 'Alles eingekauft' : `Nichts mehr ${beiLaden(laden)}`,
    laden !== 'alle' && vielleicht.length ? 'Unten steht, was es hier sonst noch geben könnte.' : 'Fehlt etwas? Tippe unten auf „Ich brauche“.', laden === 'alle' ? '🎉' : '👌'));
  for (const g of gruppen) teile.push(gruppe(g, laden === 'alle' || g.laden !== laden));
  if (vielleicht.length) teile.push(h('details', { class: 'falte', open: falteOffen, ontoggle: (e) => { falteOffen = e.currentTarget.open; } },
    h('summary', {}, bild({ symbol: '🔎' }), `Vielleicht auch hier (${vielleicht.length})`, zeichen('pfeil')),
    nachLaden.map((g) => gruppe(g, true, `Geplant ${beiLaden(g.laden)}`))));
  if (gruppen.length) teile.push(hinweis('Tippen: gekauft. Lange drücken: Details.'));
  return teile;
}

function teileFrei(stand, jetzt) {
  const gruppen = L.nachKategorie(stand, jetzt);
  if (!gruppen.length) return [leer('Noch nichts drauf', 'Tippe unten auf „Ich brauche“ oder stöbere hier.', listenZeichen(dieseListe().name) || '📝')];
  return [...gruppen.map((g) => h('section', { class: 'gruppe' }, h('h2', {}, g.kategorie), h('ul', { class: 'kacheln', lang: 'de' }, g.kacheln.map(kachel)))),
    hinweis('Tippen: erledigt. Lange drücken: Details.')];
}

const gruppe = (g, mitTitel, titel = ladenName(g.laden)) => h('section', { class: 'gruppe', 'data-laden': g.laden },
  mitTitel && h('h2', {}, titel, h('span', { class: 'anzahl' }, String(g.kacheln.length))), h('ul', { class: 'kacheln', lang: 'de' }, g.kacheln.map(kachel)));

/** Tippen und lange drücken, auch bei schnellen Tipps auf dem iPhone. `id` steht als data-kachel am Listenelement. */
function tippbar(id, tippen, lange) {
  let uhrLang = 0, warLang = false, start = null;
  const stopp = () => clearTimeout(uhrLang);
  return {
    onpointerdown: (e) => {
      warLang = Date.now() < ruhtBis; // zählt wie „schon erledigt“: Dieser Tipp tut nichts
      if (warLang) return;
      start = e.pointerType === 'touch' && Date.now() - letzterScroll > 150 ? { x: e.clientX, y: e.clientY } : null; // rollt die Liste noch, hält der Finger sie nur an
      if (lange && e.button === 0) uhrLang = setTimeout(() => { warLang = true; lange(); }, LANG_MS);
    },
    onpointerup: (e) => {
      stopp();
      const ort = { x: e.clientX, y: e.clientY };
      if (start && !warLang && nah(start, ort)) { erledigt = { ...ort, am: Date.now() }; tippen(); }
      start = null;
    },
    onpointercancel: () => { stopp(); start = null; }, onpointerleave: stopp,
    oncontextmenu: (e) => { e.preventDefault(); stopp(); if (lange && !warLang) { warLang = true; lange(); } },
    onclick: () => { stopp(); if (warLang) { warLang = false; return; } if (!danebengerutscht(id)) tippen(); },
  };
}

const zusatz = (k) => [k.dringend && 'Dringend', k.notiz, k.angebot && 'Angebot', k.wennspasst && 'Wenn’s passt'].filter(Boolean).join(', ');

function kachel(k) {
  const li = h('li', { class: `kachel${k.dringend ? ' dringend' : ''}`, 'data-kachel': k.id }), text = zusatz(k);
  li.append(h('button', { class: 'haupt', 'data-f': `kachel-${k.id}`, 'aria-label': `${k.name}${text ? `, ${text}` : ''}: ${zuhause() ? 'gekauft' : 'erledigt'}`, ...tippbar(k.id, () => hakeAb(k, li), () => zeigeBlatt(k.id)) },
    bild(k), h('span', { class: 'name' }, k.name), text && h('span', { class: 'notiz' }, text)),
  h('button', { class: 'mehr', 'data-f': `mehr-${k.id}`, 'aria-label': `${k.name} bearbeiten`, onclick: () => zeigeBlatt(k.id) }, zeichen('mehr')));
  return li;
}

/** Kachel außerhalb der Liste: Tippen setzt den Artikel drauf (oder nimmt ihn wieder herunter). */
function vorratKachel(a, schluessel, tippen, drauf = false) {
  const li = h('li', { class: `kachel${drauf ? ' drauf' : ''}`, 'data-kachel': schluessel });
  li.append(h('button', { class: 'haupt', 'data-f': schluessel, 'aria-pressed': String(drauf), 'aria-label': `${a.name}${a.notiz ? `, ${a.notiz}` : ''} auf die Liste`,
    ...tippbar(schluessel, () => { if (li.classList.contains('weg')) return; anker = li.closest('[data-anker]').dataset.anker; tippen(li); }, drauf && (() => zeigeBlatt(a.id))) },
  bild(a), h('span', { class: 'name' }, a.name), a.notiz && h('span', { class: 'notiz' }, a.notiz)));
  return li;
}

/** Offene Kategorien beim Stöbern. Auf Urlaubs- und Baumarktlisten steht das Besondere oben. */
const offen = new Set(), BESONDERES = ['Reise', 'Baumarkt', 'Elektronik'];
function stoebern(stand) {
  const drauf = new Set(Object.values(stand.liste).map((e) => e.artikel));
  const inhalt = (kategorie) => h('ul', { class: 'kacheln vorrat', lang: 'de' }, L.artikelIn(stand, kategorie).map((a) =>
    vorratKachel(a, `k-${a.id}`, () => (drauf.has(a.id) ? nimmHerunter(a.id, a.name) : trageEin(a.name)), drauf.has(a.id))));
  return h('section', { class: 'stoebern' }, h('h2', {}, 'Alle Artikel'),
    (zuhause() ? KATEGORIEN.filter((c) => c !== 'Reise') : [...BESONDERES, ...KATEGORIEN.filter((c) => !BESONDERES.includes(c))]).map((c) => {
      const el = h('details', { class: 'falte', 'data-anker': `kat-${c}`, open: offen.has(c), ontoggle: () => {
        if (el.open) { offen.add(c); if (!el.querySelector('ul')) el.append(inhalt(c)); } else offen.delete(c);
      } }, h('summary', { 'data-f': `kat-${c}` }, bild({ symbol: KATEGORIEZEICHEN[c] || '🛒' }), c, zeichen('pfeil')), offen.has(c) && inhalt(c));
      return el;
    }));
}

function zeichneLeiste(stand, jetzt) {
  const z = L.zaehler(stand, jetzt);
  const alt = $('leiste').querySelector('.laeden')?.scrollLeft ?? 0;
  const knoepfe = ['alle', ...LADEN_IDS.filter((l) => l !== 'egal')].map((l) => {
    const zahl = l === 'alle' ? z.alle : z[l];
    return h('button', { class: `laden${zahl ? '' : ' ohne'}`, 'data-laden': l, 'data-f': `laden-${l}`, 'aria-pressed': String(l === laden), onclick: () => wechsle(l) },
      l === 'alle' ? 'Alle' : ladenName(l), zahl > 0 && h('span', { class: 'zahl' }, String(zahl)));
  });
  ersetze($('leiste'),
    h('div', { class: 'spalte' }, h('div', { class: 'dock glas' }, h('button', { class: 'brauche', 'data-f': 'brauche', onclick: zeigeEingabe }, 'Ich brauche …', h('span', { class: 'plus' }, zeichen('plus'))),
    zuhause() && h('div', { class: 'laeden' }, knoepfe))));
  if (zuhause()) $('leiste').querySelector('.laeden').scrollLeft = alt;
}

function wechsle(l) {
  ruheBis = 0; laden = l; falteOffen = false; merke.setze('ansicht', l);
  zeichne(); window.scrollTo(0, 0);
  $('leiste').querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/* ---------- Meldungen ---------- */
function melde(text, knopf, tat) {
  // Rücknehmbares stapelt sich: Nach „Rückgängig“ erscheint der Schritt davor. Ein bloßer Hinweis beendet den Stapel.
  meldungen = tat ? [...meldungen.filter((m) => m.tat), { text, knopf, tat }] : [{ text }];
  zeigeMeldungen();
}
function zeigeMeldungen() {
  clearTimeout(uhr);
  if (meldungen.length) uhr = setTimeout(() => { meldungen = []; zeichneMeldungen(); }, RUECKGAENGIG_MS);
  zeichneMeldungen();
}
function zeichneMeldungen() {
  const teile = [];
  if (frage) {
    const f = frage;
    const antwort = (ja) => () => { frage = null; ruheBis = 0; speicher.schreibe(L.lernantwort(sicht(), f.id, f.laden, ja, Date.now())); };
    teile.push(h('div', { class: 'meldung', 'data-art': 'frage' }, h('p', {}, `${L.artikelVon(sicht(), f.id).name} künftig gleich ${beiLaden(f.laden)}?`),
      h('button', { 'data-f': 'nein', onclick: antwort(false) }, 'Nein'), h('button', { class: 'ja', 'data-f': 'ja', onclick: antwort(true) }, 'Ja')));
  }
  const m = meldungen.at(-1);
  if (m) teile.push(h('div', { class: 'meldung', 'data-art': 'text' }, h('p', {}, m.text),
    m.knopf && h('button', { 'data-f': 'zurueck', onclick: () => { meldungen = meldungen.filter((x) => x !== m); ruheBis = 0; m.tat(); zeigeMeldungen(); } }, m.knopf)));
  // Steht schon eine Meldung da, wechselt nur ihr Text. Nur eine neue kommt hereingefahren.
  const da = new Set([...$('meldungen').children].map((el) => el.dataset.art));
  for (const el of teile) if (da.has(el.dataset.art)) el.classList.add('steht');
  // Taucht eine Meldung unter einem schnellen Finger auf, gilt der Tipp noch der Kachel darunter.
  if (teile.length && !$('meldungen').childElementCount) {
    $('meldungen').classList.add('frisch');
    setTimeout(() => $('meldungen').classList.remove('frisch'), 500);
  }
  ersetze($('meldungen'), ...teile);
}

/* ---------- Handlungen ---------- */
function hakeAb(k, li) {
  if (li.classList.contains('weg')) return;
  const r = L.abhaken(sicht(), k.id, { ansicht: zuhause() ? laden : 'alle', jetzt: Date.now(), ich });
  if (!r) return zeichne();
  li.classList.add('weg');
  ruheBis = Date.now() + RUHE_MS;
  speicher.schreibe(r.ops);
  const neu = zuhause() && L.lernfrage(sicht(), k.id);
  if (neu) frage = { id: k.id, laden: neu };
  melde(`${k.name} ${zuhause() ? 'gekauft' : 'erledigt'}`, 'Rückgängig', () => { if (frage?.id === k.id) frage = null; speicher.schreibe(r.zurueck); });
}

function trageEin(name, notiz = '') {
  const r = L.eintragen(sicht(), name, { jetzt: Date.now(), ich, neueId, ansicht: zuhause() ? laden : 'alle', liste: listeId, notiz });
  if (!r) return null;
  speicher.schreibe(r.ops);
  const k = L.kacheln(sicht(), Date.now()).find((x) => x.id === r.id);
  const wo = zuhause() ? beiLaden(k.laden) : `auf „${dieseListe().name}“`;
  const text = !r.schonDa ? `${k.name} steht jetzt ${wo}` : zuhause() ? `${k.name} steht schon auf der Liste, ${wo}` : `${k.name} steht schon ${wo}`;
  if (!$('eingabe').open) melde(text);
  return text;
}

function nimmHerunter(id, name) {
  const weg = Object.entries(sicht().liste).filter(([, e]) => e.artikel === id).map(([k, daten]) => ({ typ: 'set', sammlung: 'liste', id: k, daten }));
  speicher.schreibe(L.vonDerListe(sicht(), id));
  melde(`${name} von der Liste genommen`, 'Rückgängig', () => speicher.schreibe(weg));
}

/* ---------- Eintragen ---------- */
// Die Tastatur liegt auf dem iPhone über der Seite, das Eingabefeld soll genau auf ihr sitzen. Läge es beim Antippen noch
// unter ihr, würde das iPhone die ganze Seite verschieben. Darum startet es gleich auf der zuletzt gemessenen Höhe.
const setzeUnten = (px, sicht) => { const st = document.documentElement.style; st.setProperty('--unten', `${px}px`); st.setProperty('--sicht', `${sicht}px`); };
function messeTastatur() {
  const v = window.visualViewport, hoehe = document.documentElement.clientHeight;
  if (!v) return;
  const unten = Math.max(0, Math.round(hoehe - v.height - v.offsetTop));
  if (unten > 150) merke.setze('tastatur', String(unten));
  setzeUnten(unten, v.height);
}
for (const art of ['resize', 'scroll']) window.visualViewport?.addEventListener(art, () => { if ($('eingabe').open) messeTastatur(); });
function vorTastatur() {
  if (!window.visualViewport || !matchMedia('(hover: none)').matches) return setzeUnten(0, window.innerHeight);
  const hoehe = document.documentElement.clientHeight, unten = Math.min(Number(merke.lies('tastatur')) || Math.round(hoehe * .47), Math.round(hoehe * .6));
  setzeUnten(unten, hoehe - unten);
  setTimeout(() => { if ($('eingabe').open) messeTastatur(); }, 900); // keine Bildschirmtastatur: ganz nach unten
}
function zeigeEingabe() {
  const feld = h('input', { class: 'text', type: 'text', placeholder: 'z. B. Brot', 'aria-label': 'Was braucht ihr?', autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done', maxlength: 60 });
  const dazu = h('p', { class: 'dazu', 'aria-live': 'polite' }), treffer = h('div', { class: 'treffer' });
  const nimm = (name) => { const t = trageEin(name); if (t) { dazu.textContent = t; feld.value = ''; } male(); feld.focus(); };
  const zeile = (a, k) => h('li', {}, h('button', { class: 'zeile', onclick: () => nimm(a.name) }, bild(a), h('span', { class: 'name' }, a.text || a.name),
    k && h('span', { class: 'wo', 'data-laden': zuhause() ? k.laden : 'liste' }, zuhause() ? `auf der Liste, ${ladenName(k.laden)}` : 'auf der Liste')));
  function male() {
    const stand = sicht(), text = feld.value.trim(), id = normalisiere(text);
    const da = new Map(L.kacheln(stand, Date.now()).map((k) => [k.id, k]));
    if (!id) {
      const vor = L.vorschlaege(stand, Date.now(), { anfang: zuhause() });
      treffer.replaceChildren(...(vor.length ? [h('h2', {}, 'Braucht ihr vermutlich'), h('ul', { class: 'wahl' }, vor.map((a) => h('li', {}, h('button', { class: 'chip vorschlag', onclick: () => nimm(a.name) }, bild(a), a.name))))] : []));
      return;
    }
    const liste = L.suche(stand, text);
    const neu = liste.some((a) => a.id === id) ? [] : [{ name: text, text: `„${text}“ eintragen`, symbol: '' }];
    treffer.replaceChildren(h('ul', {}, [...neu, ...liste].map((a) => zeile(a, da.get(a.id)))));
  }
  feld.addEventListener('input', () => { dazu.textContent = ''; male(); treffer.scrollTop = 0; });
  $('eingabe').replaceChildren(
    h('form', { class: 'suchzeile', onsubmit: (e) => { e.preventDefault(); if (normalisiere(feld.value)) nimm(feld.value); else $('eingabe').close(); } },
      feld, h('button', { type: 'button', class: 'fertig', onclick: () => $('eingabe').close() }, 'Fertig')));
  $('eingabe').prepend(treffer, dazu);
  male();
  const stelle = window.scrollY, seite = document.documentElement;
  seite.classList.add('tippt'); document.body.scrollTop = stelle;
  $('eingabe').addEventListener('close', () => { seite.classList.remove('tippt'); window.scrollTo(0, stelle); ruhtBis = Date.now() + 450; }, { once: true });
  vorTastatur(); $('eingabe').showModal(); feld.focus();
}

/* ---------- Artikelblatt ---------- */
function zeigeBlatt(id) {
  blattId = id;
  blattVorher = L.artikelVon(sicht(), id).stammladen;
  nurDiesmal = !!L.kacheln(sicht(), Date.now()).find((k) => k.id === id)?.nurDiesmal;
  zeichneBlatt();
  if (blattId && !$('blatt').open) $('blatt').showModal();
}
const schliesseBlatt = () => $('blatt').close();

function zeichneBlatt() {
  blattWartet = false;
  const stand = sicht(), jetzt = Date.now(), id = blattId;
  const k = L.kacheln(stand, jetzt).find((x) => x.id === id);
  if (!k) { if ($('blatt').open) schliesseBlatt(); blattId = null; return; }
  /** Eine getippte Notiz geht nie verloren, egal welcher Knopf als Nächstes kommt. */
  const schreibe = (aendere) => { sichere(); speicher.schreibe(aendere(sicht())); zeichneBlatt(); };
  const nichts = L.gibtsNicht(stand, id, { ansicht: laden, jetzt });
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
  let loeschenSicher = false;
  const merkmal = (feld, text) => h('button', { class: 'chip', 'data-f': feld, 'aria-pressed': String(k[feld]), onclick: () => schreibe((s) => L.bearbeite(s, id, { [feld]: !k[feld] })) }, text);
  ersetze($('blatt'),
    h('div', { class: 'blattkopf' }, bild(k), h('h2', { tabindex: -1, autofocus: true }, k.name), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    h('div', { class: 'feld' }, h('div', { class: 'textzeile' }, notiz, h('button', { class: 'leeren', 'aria-label': 'Beschreibung leeren', onclick: () => { notiz.value = ''; schreibe(() => []); } }, zeichen('zu'))),
      h('div', { class: 'wahl notizzeile' }, [1, 2, 3].map((n) => h('button', { class: 'chip', 'data-f': `menge-${n}`, 'aria-pressed': String(L.mengeVon(k.notiz) === n), onclick: () => { notiz.value = L.mitMenge(notiz.value, n); schreibe(() => []); } }, String(n))),
        detailsVon(k.name, k.kategorie).map((d) => h('button', { class: 'chip', 'data-f': `detail-${d}`, 'aria-pressed': String(L.hatDetail(k.notiz, d)), onclick: () => { notiz.value = L.mitDetail(notiz.value, d); schreibe(() => []); } }, d))),
      h('div', { class: 'wahl merkmale' }, merkmal('dringend', 'Dringend'), merkmal('angebot', 'Angebot'), merkmal('wennspasst', 'Wenn’s passt'))),
    zuhause() && h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Laden'),
      nichts && h('button', { class: 'fehlt', 'data-laden': hier, 'data-f': 'fehlt', onclick: () => {
        sichere(); speicher.schreibe(nichts.ops); schliesseBlatt();
        melde(nichts.ziel === k.laden ? `${k.name} bleibt ${beiLaden(nichts.ziel)}` : `${k.name} steht jetzt ${beiLaden(nichts.ziel)}`, 'Rückgängig', () => speicher.schreibe(nichts.zurueck));
      } }, `Gibt’s ${laden === 'alle' ? beiLaden(hier) : 'hier'} nicht`, h('span', {}, nichts.ziel === k.laden ? `Bleibt ${beiLaden(nichts.ziel)} auf der Liste` : `Dann weiter ${beiLaden(nichts.ziel)}`)),
      h('div', { class: 'wahl' }, LADEN_IDS.map((l) => h('button', { class: 'chip', 'data-laden': l, 'data-f': `wahl-${l}`, 'aria-pressed': String(l === gewaehlt), onclick: () => schreibe((s) => L.setzeLaden(s, id, l, nurDiesmal, Date.now())) }, ladenName(l)))),
      h('label', { class: 'schalter' }, 'Nur diesmal', h('input', { type: 'checkbox', 'data-f': 'nurdiesmal', checked: nurDiesmal, onchange: (e) => {
        nurDiesmal = e.currentTarget.checked;
        schreibe((s) => L.schalteNurDiesmal(s, id, nurDiesmal, blattVorher, Date.now()));
      } })),
      k.laden !== gewaehlt && h('p', { class: 'klein' }, `Steht gerade ${beiLaden(k.laden)}, weil es ${beiLaden(gewaehlt)} nicht da war.`)),
    h('div', { class: 'feld' }, h('label', { class: 'ueber', for: 'kategorie' }, 'Kategorie'),
      h('select', { id: 'kategorie', 'data-f': 'kategorie', onchange: (e) => { const c = e.currentTarget.value; schreibe((s) => L.setzeKategorie(s, id, c)); } }, KATEGORIEN.map((c) => h('option', { value: c, selected: c === k.kategorie }, c)))),
    h('div', { class: 'unten' },
      h('button', { onclick: () => { sichere(); nimmHerunter(id, k.name); } }, 'Von der Liste nehmen'),
      h('button', { class: 'loeschen', onclick: (e) => {
        if (!loeschenSicher) { loeschenSicher = true; e.currentTarget.textContent = 'Wirklich löschen? Laden und Kategorie gehen verloren'; return; }
        if (frage?.id === id) frage = null;
        speicher.schreibe(L.loescheArtikel(speicher.stand(), id));
      } }, 'Artikel löschen')));
}

/* ---------- Meine Listen ---------- */
function waehleListe(id) {
  listeId = id; merke.setze('liste', id);
  // „Rückgängig“ gehört zur alten Liste: Nach deren Löschen würde es verwaiste Einträge zurückholen.
  frage = null; meldungen = []; ruheBis = 0; offen.clear();
  if ($('blatt').open) schliesseBlatt();
  if (laden !== 'alle') wechsle('alle'); else { zeichne(); window.scrollTo(0, 0); }
}
function zeigeListen() {
  blattId = null; blattSichere = null;
  const neu = h('input', { class: 'text', type: 'text', placeholder: 'Neue Liste, z. B. Asia Markt', 'aria-label': 'Neue Liste', autocomplete: 'off', enterkeyhint: 'done', maxlength: 30 });
  const lege = (e) => {
    e.preventDefault();
    const r = L.neueListe(speicher.stand(), neu.value, { jetzt: Date.now(), neueId });
    if (!r) return neu.focus();
    speicher.schreibe(r.ops); waehleListe(r.id);
  };
  let sicher = false;
  const offene = dieseListe();
  ersetze($('blatt'),
    h('div', { class: 'blattkopf' }, h('h2', { tabindex: -1, autofocus: true }, 'Meine Listen'), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    h('ul', { class: 'listen' }, L.listen(speicher.stand()).map((l) => {
      const symbol = listenZeichen(l.name);
      return h('li', {}, h('button', { class: 'karte', 'data-laden': 'liste', style: `--ton:${TOENE[l.farbe % TOENE.length]}`, 'aria-current': l.id === listeId ? 'true' : null, onclick: () => waehleListe(l.id) },
        h('span', { class: 'kartentext' }, h('span', { class: 'name' }, l.name), h('span', { class: 'notiz' }, l.anzahl === 0 ? 'leer' : `${l.anzahl} Artikel`)), bild({ name: l.name, symbol })));
    })),
    h('form', { class: 'neueliste', onsubmit: lege }, neu, h('button', { class: 'rundvoll', 'aria-label': 'Liste anlegen' }, zeichen('plus'))),
    !zuhause() && h('div', { class: 'unten' }, h('button', { class: 'loeschen', onclick: (e) => {
      if (!sicher) { sicher = true; e.currentTarget.textContent = `Wirklich löschen? „${offene.name}“ verschwindet für euch beide`; return; }
      const ops = L.loescheListe(speicher.stand(), offene.id);
      waehleListe(L.ZUHAUSE); speicher.schreibe(ops); melde(`„${offene.name}“ gelöscht`);
    } }, `„${offene.name}“ löschen`)));
  $('blatt').showModal();
}

/* ---------- Einstellungen ---------- */
function zeigeEinstellungen() {
  abmeldenSicher = false;
  blattId = null; blattSichere = null;
  const male = () => $('blatt').replaceChildren(h('div', { class: 'einst' },
    h('div', { class: 'blattkopf' }, h('h2', { tabindex: -1, autofocus: true }, 'Einstellungen'), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Wer bist du?'),
      h('div', { class: 'wahl' }, ['Cedrik', 'Laura'].map((n) => h('button', { class: 'chip', 'aria-pressed': String(ich === n.toLowerCase()), onclick: () => { ich = n.toLowerCase(); merke.setze('ich', ich); male(); zeichne(); } }, n)))),
    h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Händler-Apps'), h('a', { href: 'check.html' }, 'Prüfen, ob sich die Apps öffnen')),
    zugang ? h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Abgleich'), h('p', { class: 'klein' }, lage() || 'Eure Handys gleichen sich ab.'), h('div', { class: 'unten' }, h('button', { class: 'loeschen', onclick: meldeAb }, 'Auf diesem Gerät abmelden'))) : h('div', { class: 'feld' }, h('p', { class: 'ueber' }, 'Vorschau'),
      h('p', { class: 'klein' }, 'Noch ohne Abgleich: Alles bleibt auf diesem Gerät. Die Artikel sind erfunden.'),
      h('div', { class: 'unten' }, h('button', { onclick: () => { frage = null; listeId = L.ZUHAUSE; speicher.leeren(); schliesseBlatt(); melde('Beispieldaten zurückgesetzt'); } }, 'Beispieldaten zurücksetzen')))));
  male(); $('blatt').showModal();
}

/* ---------- Abgleich ---------- */
let abmeldenSicher = false;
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
  merke.setze('angemeldet', ''); speicher.leeren();
  await firebase.abmelden();
  location.reload();
}
async function verbinde() {
  let netzUhr = 0, wegSeit = 0;
  speicher.beiStatus((s) => {
    clearTimeout(netzUhr);
    // Beim Öffnen dauert die Verbindung immer kurz: erst nach fünf Sekunden davon reden.
    if (s.verbunden) ohneNetz = false; else netzUhr = setTimeout(() => { ohneNetz = true; zeichne(); }, 5000);
    zeichne();
  });
  netzUhr = setTimeout(() => { ohneNetz = !speicher.status().verbunden; zeichne(); }, 5000);
  const { starteFirebase } = await import('./verbindung.js');
  firebase = starteFirebase(zugang, emulator);
  let da = false;
  firebase.beiAnmeldung((angemeldet) => {
    da = angemeldet; anmeldung = angemeldet ? 'ja' : 'nein';
    merke.setze('angemeldet', angemeldet ? 'ja' : '');
    if (angemeldet) speicher.verbinde(firebase.tor); else speicher.trenne();
    zeichne();
  });
  const nochmal = () => { if (da && speicher.status().fehler) speicher.verbinde(firebase.tor); };
  setInterval(() => { if (!document.hidden) nochmal(); }, 60e3);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { wegSeit = Date.now(); speicher.sichere(); return; }
    if (da && Date.now() - wegSeit > 30e3) firebase.aufwecken();
    nochmal();
  });
  window.addEventListener('pagehide', () => speicher.sichere());
}

/* ---------- Start ---------- */
if (zugang) verbinde();
for (const id of ['blatt', 'eingabe']) $(id).addEventListener('click', (e) => { if (e.target === $(id)) { const r = $(id).getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) $(id).close(); } });
$('blatt').addEventListener('close', () => { blattSichere?.(); blattSichere = null; blattId = null; });
speicher.beiAenderung(() => {
  zeichne();
  if (!blattId || blattRuht || document.activeElement?.id === 'notiz') return;
  if (finger.size) blattWartet = true; else zeichneBlatt();
});
document.addEventListener('visibilitychange', () => { finger.clear(); if (!document.hidden) zeichne(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', zeichne);
setInterval(() => { if (!document.hidden && ich) zeichne(); }, 60e3);
zeichne();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

// Einkauf: Oberfläche. Zeichnet den Stand und schickt Änderungen an den Speicher. Texte immer als Text, nie als HTML.
import { LAEDEN, LADEN_IDS } from './laeden.js';
import { KATEGORIEN, normalisiere } from './katalog.js';
import * as L from './logic.js';
import { lokalerSpeicher } from './speicher.js';
import { beispiel } from './beispiel.js';

const RUECKGAENGIG_MS = 5000, LANG_MS = 430, RUHE_MS = 900, KLICK_MS = 120;
const $ = (id) => document.getElementById(id);
const merke = {
  lies(k) { try { return localStorage.getItem(`einkauf-${k}`); } catch { return null; } },
  setze(k, v) { try { localStorage.setItem(`einkauf-${k}`, v); } catch { /* gesperrt: gilt nur bis zum Schließen */ } },
};
const gesperrt = { getItem() { throw new Error('kein Speicher'); }, setItem() { throw new Error('kein Speicher'); } };
let ablage = gesperrt;
try { ablage = window.localStorage; } catch { /* gesperrt */ }

const speicher = lokalerSpeicher({ ablage, start: () => beispiel(Date.now()) });
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
let ich = merke.lies('ich');
let laden = merke.lies('ansicht');
if (laden !== 'alle' && !LAEDEN[laden]) laden = 'alle';
let falteOffen = false, frage = null, meldungen = [], uhr = 0, blattId = null, blattVorher = null, blattRuht = false, blattSichere = null, nurDiesmal = false;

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
const ladenName = (l) => LAEDEN[l].name;
const beiLaden = (l) => (l === 'egal' ? 'bei „Egal wo“' : l === 'andere' ? 'bei „Anderer Markt“' : `bei ${ladenName(l)}`);

/* ---------- Hauptansicht ---------- */
// Nichts darf unter dem Finger wegrutschen: Solange einer drückt, wird nicht neu gezeichnet. Nach dem Abhaken bleibt
// an der Stelle kurz eine Lücke, damit der nächste schnelle Tipp die Kachel trifft, die man gesehen hat.
const finger = new Set(), gedrueckt = new Set();
let wartet = false, blattWartet = false, ruheBis = 0, ruheUhr = 0;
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
let letzterScroll = 0, erledigt = null;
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
  if (!ich) return zeichneStart();
  const stand = speicher.stand(), jetzt = Date.now();
  clearTimeout(ruheUhr);
  if (jetzt < ruheBis) ruheUhr = setTimeout(zeichne, ruheBis - jetzt);
  else {
    document.body.dataset.laden = laden;
    zeichneKopf(stand, jetzt); zeichneListe(stand, jetzt);
  }
  zeichneLeiste(stand, jetzt); zeichneMeldungen();
}

function zeichneStart() {
  document.body.dataset.laden = 'alle';
  for (const id of ['kopf', 'leiste', 'meldungen']) { $(id).replaceChildren(); $(id).hidden = true; }
  $('liste').replaceChildren(h('div', { class: 'start' },
    h('h1', { class: 'eng' }, 'Wer kauft ein?'),
    h('p', {}, 'Die App merkt sich das auf diesem Gerät. So weiß sie, wer etwas eingetragen hat und in welchem Laden du gerade bist.'),
    h('div', { class: 'wahl' }, ['Cedrik', 'Laura'].map((n) => h('button', { class: 'chip', onclick: () => {
      ich = n.toLowerCase(); merke.setze('ich', ich);
      for (const id of ['kopf', 'leiste', 'meldungen']) $(id).hidden = false;
      zeichne();
    } }, n)))));
}

function zeichneKopf(stand, jetzt) {
  const hier = laden === 'alle' ? L.standort(stand, ich, jetzt) : laden;
  const app = hier && LAEDEN[hier].app;
  ersetze($('kopf'), h('div', { class: 'spalte' },
    h('div', { class: 'kopfzeile' },
      h('h1', { class: 'eng' }, laden === 'alle' ? 'Einkauf' : ladenName(laden)),
      h('button', { class: 'rund', 'data-f': 'einst', 'aria-label': 'Einstellungen', onclick: zeigeEinstellungen }, zeichen('regler'))),
    app && h('a', { class: 'haendler', 'data-f': 'app', href: app.link, style: `--app: var(--${hier})` }, zeichen('karte'), `${app.name} öffnen`)));
  const farbe = getComputedStyle(document.body).getPropertyValue(laden === 'alle' ? '--grund' : `--${laden}`).trim();
  document.querySelector('meta[name="theme-color"]').content = farbe;
}

function zeichneListe(stand, jetzt) {
  const { gruppen, vielleicht } = L.ansicht(stand, laden, jetzt);
  const nachLaden = LADEN_IDS.map((l) => ({ laden: l, kacheln: vielleicht.filter((k) => k.laden === l) })).filter((g) => g.kacheln.length);
  const letzte = L.zuletzt(stand);
  const teile = [];
  if (!gruppen.length) teile.push(h('div', { class: 'leer' },
    h('p', { class: 'gross eng', style: 'color:inherit' }, laden === 'alle' ? 'Alles eingekauft' : `Nichts mehr ${beiLaden(laden)}`),
    h('p', {}, laden !== 'alle' && vielleicht.length ? 'Unten steht, was es hier sonst noch geben könnte.' : 'Fehlt etwas? Tippe unten auf „Ich brauche“.')));
  for (const g of gruppen) teile.push(gruppe(g, laden === 'alle' || g.laden !== laden));
  if (vielleicht.length) teile.push(h('details', { class: 'falte', open: falteOffen, ontoggle: (e) => { falteOffen = e.currentTarget.open; } },
    h('summary', {}, zeichen('pfeil'), `Vielleicht auch hier (${vielleicht.length})`),
    nachLaden.map((g) => gruppe(g, true, `Geplant ${beiLaden(g.laden)}`))));
  if (gruppen.length) teile.push(h('p', { class: 'hinweis' }, 'Tippen: gekauft. Lange drücken: Menge, Laden und mehr.'));
  if (letzte.length) teile.push(h('section', { class: 'zuletzt' }, h('h2', { class: 'eng' }, 'Zuletzt gekauft'),
    h('ul', { class: 'kacheln gekauft', lang: 'de' }, letzte.map((a) => h('li', { class: 'kachel' },
      h('button', { class: 'haupt', 'data-f': `zuletzt-${a.id}`, 'aria-label': `${a.name} wieder auf die Liste`, onclick: () => trageEin(a.name) }, bild(a), h('span', { class: 'name eng' }, a.name)))))));
  $('liste').className = 'spalte';
  ersetze($('liste'), ...teile);
}

const gruppe = (g, mitTitel, titel = ladenName(g.laden)) => h('section', { class: 'gruppe', 'data-laden': g.laden },
  mitTitel && h('h2', { class: 'eng' }, titel), h('ul', { class: 'kacheln', lang: 'de' }, g.kacheln.map(kachel)));

function kachel(k) {
  const li = h('li', { class: `kachel${k.dringend ? ' dringend' : ''}`, 'data-kachel': k.id });
  let lang = 0, warLang = false, start = null;
  const stopp = () => clearTimeout(lang);
  const haupt = h('button', { class: 'haupt', 'data-f': `kachel-${k.id}`, 'aria-label': `${k.name}${k.notiz ? `, ${k.notiz}` : ''}${k.dringend ? ', dringend' : ''}: gekauft`,
    onpointerdown: (e) => {
      warLang = false;
      start = e.pointerType === 'touch' && Date.now() - letzterScroll > 150 ? { x: e.clientX, y: e.clientY } : null; // rollt die Liste noch, hält der Finger sie nur an
      if (e.button === 0) lang = setTimeout(() => { warLang = true; zeigeBlatt(k.id); }, LANG_MS);
    },
    onpointerup: (e) => {
      stopp();
      const ort = { x: e.clientX, y: e.clientY };
      if (start && !warLang && nah(start, ort)) { erledigt = { ...ort, am: Date.now() }; hakeAb(k, li); }
      start = null;
    },
    onpointercancel: () => { stopp(); start = null; }, onpointerleave: stopp,
    oncontextmenu: (e) => { e.preventDefault(); stopp(); if (!warLang) { warLang = true; zeigeBlatt(k.id); } },
    onclick: () => { stopp(); if (warLang) { warLang = false; return; } if (!danebengerutscht(k.id)) hakeAb(k, li); } },
  bild(k), h('span', { class: 'name eng' }, k.name), k.notiz && h('span', { class: 'notiz' }, k.notiz));
  li.append(haupt, h('button', { class: 'mehr', 'data-f': `mehr-${k.id}`, 'aria-label': `${k.name} bearbeiten`, onclick: () => zeigeBlatt(k.id) }, zeichen('mehr')));
  return li;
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
    h('div', { class: 'spalte' }, h('button', { class: 'brauche', 'data-f': 'brauche', onclick: zeigeEingabe }, 'Ich brauche …', h('span', { class: 'plus' }, zeichen('plus')))),
    h('div', { class: 'laeden' }, knoepfe));
  $('leiste').querySelector('.laeden').scrollLeft = alt;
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
    const antwort = (ja) => () => { frage = null; ruheBis = 0; speicher.schreibe(L.lernantwort(speicher.stand(), f.id, f.laden, ja, Date.now())); };
    teile.push(h('div', { class: 'meldung' }, h('p', {}, `${L.artikelVon(speicher.stand(), f.id).name} künftig gleich ${beiLaden(f.laden)}?`),
      h('button', { 'data-f': 'nein', onclick: antwort(false) }, 'Nein'), h('button', { class: 'ja', 'data-f': 'ja', onclick: antwort(true) }, 'Ja')));
  }
  const m = meldungen.at(-1);
  if (m) teile.push(h('div', { class: 'meldung' }, h('p', {}, m.text),
    m.knopf && h('button', { 'data-f': 'zurueck', onclick: () => { meldungen = meldungen.filter((x) => x !== m); ruheBis = 0; m.tat(); zeigeMeldungen(); } }, m.knopf)));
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
  const r = L.abhaken(speicher.stand(), k.id, { ansicht: laden, jetzt: Date.now(), ich });
  if (!r) return zeichne();
  li.classList.add('weg');
  ruheBis = Date.now() + RUHE_MS;
  speicher.schreibe(r.ops);
  const neu = L.lernfrage(speicher.stand(), k.id);
  if (neu) frage = { id: k.id, laden: neu };
  melde(`${k.name} gekauft`, 'Rückgängig', () => { if (frage?.id === k.id) frage = null; speicher.schreibe(r.zurueck); });
}

function trageEin(name) {
  const r = L.eintragen(speicher.stand(), name, { jetzt: Date.now(), ich, neueId, ansicht: laden });
  if (!r) return null;
  speicher.schreibe(r.ops);
  const k = L.kacheln(speicher.stand(), Date.now()).find((x) => x.id === r.id);
  const text = r.schonDa ? `${k.name} steht schon auf der Liste, ${beiLaden(k.laden)}` : `${k.name} steht jetzt ${beiLaden(k.laden)}`;
  if (!$('eingabe').open) melde(text);
  return text;
}

/* ---------- Eintragen ---------- */
function zeigeEingabe() {
  const feld = h('input', { class: 'text', type: 'text', placeholder: 'z. B. Brot', 'aria-label': 'Was braucht ihr?', autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done', maxlength: 60 });
  const dazu = h('p', { class: 'dazu', 'aria-live': 'polite' }), treffer = h('div', { class: 'treffer' });
  const nimm = (name) => { const t = trageEin(name); if (t) { dazu.textContent = t; feld.value = ''; } male(); feld.focus(); };
  const zeile = (a, k) => h('li', {}, h('button', { class: 'zeile', onclick: () => nimm(a.name) }, bild(a), h('span', { class: 'name' }, a.text || a.name),
    k && h('span', { class: 'wo', 'data-laden': k.laden }, `auf der Liste, ${ladenName(k.laden)}`)));
  function male() {
    const stand = speicher.stand(), text = feld.value.trim(), id = normalisiere(text);
    const da = new Map(L.kacheln(stand, Date.now()).map((k) => [k.id, k]));
    if (!id) {
      treffer.replaceChildren(h('h2', { class: 'eng' }, 'Braucht ihr vermutlich'), h('ul', {}, L.vorschlaege(stand, Date.now()).map((a) => zeile(a))));
      return;
    }
    const liste = L.suche(stand, text);
    const neu = liste.some((a) => a.id === id) ? [] : [{ name: text, text: `„${text}“ eintragen`, symbol: '' }];
    treffer.replaceChildren(h('ul', {}, [...neu, ...liste].map((a) => zeile(a, da.get(a.id)))));
  }
  feld.addEventListener('input', () => { dazu.textContent = ''; male(); treffer.scrollTop = 0; });
  $('eingabe').replaceChildren(
    h('form', { class: 'suchzeile', onsubmit: (e) => { e.preventDefault(); if (normalisiere(feld.value)) nimm(feld.value); else $('eingabe').close(); } },
      feld, h('button', { type: 'button', class: 'fertig', onclick: () => $('eingabe').close() }, 'Fertig')), dazu, treffer);
  male();
  $('eingabe').showModal(); feld.focus();
}

/* ---------- Artikelblatt ---------- */
function zeigeBlatt(id) {
  blattId = id;
  blattVorher = L.artikelVon(speicher.stand(), id).stammladen;
  nurDiesmal = !!L.kacheln(speicher.stand(), Date.now()).find((k) => k.id === id)?.nurDiesmal;
  zeichneBlatt();
  if (blattId && !$('blatt').open) $('blatt').showModal();
}
const schliesseBlatt = () => $('blatt').close();

function zeichneBlatt() {
  blattWartet = false;
  const stand = speicher.stand(), jetzt = Date.now(), id = blattId;
  const k = L.kacheln(stand, jetzt).find((x) => x.id === id);
  if (!k) { if ($('blatt').open) schliesseBlatt(); blattId = null; return; }
  /** Eine getippte Notiz geht nie verloren, egal welcher Knopf als Nächstes kommt. */
  const schreibe = (aendere) => { sichere(); speicher.schreibe(aendere(speicher.stand())); zeichneBlatt(); };
  const nichts = L.gibtsNicht(stand, id, { ansicht: laden, jetzt });
  const hier = laden === 'alle' ? k.laden : laden;
  const gewaehlt = k.nurDiesmal || k.stammladen;
  const notiz = h('input', { id: 'notiz', class: 'text', type: 'text', value: k.notiz, placeholder: 'Menge, Sorte …', autocomplete: 'off', enterkeyhint: 'done', maxlength: 80 });
  let gesichert = k.notiz;
  const sichere = () => {
    const text = notiz.value.trim();
    if (text === gesichert) return;
    gesichert = text; blattRuht = true;
    speicher.schreibe(L.bearbeite(speicher.stand(), id, { notiz: text }));
    blattRuht = false;
  };
  blattSichere = sichere;
  // Hier nicht neu zeichnen: Der Tipp, der das Feld verlässt, soll seinen Knopf noch treffen.
  notiz.addEventListener('change', sichere);
  notiz.addEventListener('keydown', (e) => { if (e.key === 'Enter') { sichere(); schliesseBlatt(); } });
  let loeschenSicher = false;
  $('blatt').replaceChildren(
    h('div', { class: 'blattkopf' }, bild(k), h('h2', { class: 'eng', tabindex: -1, autofocus: true }, k.name), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    nichts && h('button', { class: 'fehlt', 'data-laden': hier, 'data-f': 'fehlt', onclick: () => {
      sichere(); speicher.schreibe(nichts.ops); schliesseBlatt();
      melde(nichts.ziel === k.laden ? `${k.name} bleibt ${beiLaden(nichts.ziel)}` : `${k.name} steht jetzt ${beiLaden(nichts.ziel)}`, 'Rückgängig', () => speicher.schreibe(nichts.zurueck));
    } }, `Gibt’s ${laden === 'alle' ? beiLaden(hier) : 'hier'} nicht`, h('span', {}, nichts.ziel === k.laden ? `Bleibt ${beiLaden(nichts.ziel)} auf der Liste` : `Dann weiter ${beiLaden(nichts.ziel)}`)),
    h('div', { class: 'feld' }, h('label', { for: 'notiz' }, 'Menge und Notiz'), notiz,
      h('div', { class: 'wahl notizzeile' }, [1, 2, 3].map((n) => h('button', { class: 'chip zahl', 'data-f': `menge-${n}`, 'aria-pressed': String(L.mengeVon(k.notiz) === n), onclick: () => { notiz.value = L.mitMenge(notiz.value, n); schreibe(() => []); } }, String(n))),
        h('button', { class: 'chip gelb', 'data-f': 'dringend', 'aria-pressed': String(k.dringend), onclick: () => schreibe((s) => L.bearbeite(s, id, { dringend: !k.dringend })) }, 'Dringend'))),
    h('div', { class: 'feld' }, h('p', { class: 'titel' }, 'Laden'),
      h('div', { class: 'wahl' }, LADEN_IDS.map((l) => h('button', { class: 'chip', 'data-laden': l, 'data-f': `wahl-${l}`, 'aria-pressed': String(l === gewaehlt), onclick: () => schreibe((s) => L.setzeLaden(s, id, l, nurDiesmal, Date.now())) }, ladenName(l)))),
      h('label', { class: 'schalter' }, 'Nur diesmal', h('input', { type: 'checkbox', 'data-f': 'nurdiesmal', checked: nurDiesmal, onchange: (e) => {
        nurDiesmal = e.currentTarget.checked;
        schreibe((s) => L.schalteNurDiesmal(s, id, nurDiesmal, blattVorher, Date.now()));
      } })),
      k.laden !== gewaehlt && h('p', { class: 'klein' }, `Steht gerade ${beiLaden(k.laden)}, weil es ${beiLaden(gewaehlt)} nicht da war.`)),
    h('div', { class: 'feld' }, h('label', { for: 'kategorie' }, 'Kategorie'),
      h('select', { id: 'kategorie', 'data-f': 'kategorie', onchange: (e) => { const c = e.currentTarget.value; schreibe((s) => L.setzeKategorie(s, id, c)); } }, KATEGORIEN.map((c) => h('option', { value: c, selected: c === k.kategorie }, c)))),
    h('div', { class: 'unten' },
      h('button', { onclick: () => {
        sichere();
        const vorher = speicher.stand(), weg = k.eintragIds.map((e) => ({ typ: 'set', sammlung: 'liste', id: e, daten: vorher.liste[e] }));
        speicher.schreibe(L.vonDerListe(vorher, id)); melde(`${k.name} von der Liste genommen`, 'Rückgängig', () => speicher.schreibe(weg));
      } }, 'Von der Liste nehmen'),
      h('button', { class: 'loeschen', onclick: (e) => {
        if (!loeschenSicher) { loeschenSicher = true; e.currentTarget.textContent = 'Wirklich löschen? Laden und Kategorie gehen verloren'; return; }
        if (frage?.id === id) frage = null;
        speicher.schreibe(L.loescheArtikel(speicher.stand(), id));
      } }, 'Artikel löschen')));
}

/* ---------- Einstellungen ---------- */
function zeigeEinstellungen() {
  blattId = null; blattSichere = null;
  const male = () => $('blatt').replaceChildren(h('div', { class: 'einst' },
    h('div', { class: 'blattkopf' }, h('h2', { class: 'eng', tabindex: -1, autofocus: true }, 'Einstellungen'), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    h('div', { class: 'feld' }, h('p', { class: 'titel' }, 'Wer bist du?'),
      h('div', { class: 'wahl' }, ['Cedrik', 'Laura'].map((n) => h('button', { class: 'chip zahl', 'aria-pressed': String(ich === n.toLowerCase()), onclick: () => { ich = n.toLowerCase(); merke.setze('ich', ich); male(); zeichne(); } }, n)))),
    h('div', { class: 'feld' }, h('p', { class: 'titel' }, 'Händler-Apps'), h('a', { href: 'check.html' }, 'Prüfen, ob sich die Apps öffnen')),
    h('div', { class: 'feld' }, h('p', { class: 'titel' }, 'Vorschau'),
      h('p', { class: 'klein' }, 'Noch ohne Abgleich: Alles bleibt auf diesem Gerät. Die Artikel sind erfunden.'),
      h('div', { class: 'unten' }, h('button', { onclick: () => { frage = null; speicher.leeren(); schliesseBlatt(); melde('Beispieldaten zurückgesetzt'); } }, 'Beispieldaten zurücksetzen')))));
  male(); $('blatt').showModal();
}

/* ---------- Start ---------- */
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

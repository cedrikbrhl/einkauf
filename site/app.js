// Einkauf: Oberfläche. Zeichnet den Stand und schickt Änderungen an den Speicher. Texte immer als Text, nie als HTML.
import { LAEDEN, LADEN_IDS } from './laeden.js';
import { KATEGORIEN, normalisiere } from './katalog.js';
import * as L from './logic.js';
import { lokalerSpeicher } from './speicher.js';
import { beispiel } from './beispiel.js';

const RUECKGAENGIG_MS = 5000, LANG_MS = 430;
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
let falteOffen = false, frage = null, meldung = null, uhr = 0, blattId = null, nurDiesmal = false;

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
const bild = (a) => (a.symbol ? h('span', { class: 'bild', 'aria-hidden': 'true' }, a.symbol) : h('span', { class: 'bild buchstabe', 'aria-hidden': 'true' }, [...a.name][0].toUpperCase()));
const ladenName = (l) => LAEDEN[l].name;
const beiLaden = (l) => (l === 'egal' ? 'bei „Egal wo“' : l === 'andere' ? 'bei „Anderer Markt“' : `bei ${ladenName(l)}`);

/* ---------- Hauptansicht ---------- */
let finger = false, wartet = false;
/** Solange ein Finger drückt, bleibt die Liste stehen: Sonst ginge der Tipp verloren, wenn gerade eine Änderung ankommt. */
document.addEventListener('pointerdown', () => { finger = true; }, true);
for (const art of ['pointerup', 'pointercancel']) document.addEventListener(art, () => setTimeout(() => { finger = false; if (wartet) zeichne(); }, 0), true);

function zeichne() {
  if (finger) { wartet = true; return; }
  wartet = false;
  if (!ich) return zeichneStart();
  const stand = speicher.stand(), jetzt = Date.now();
  document.body.dataset.laden = laden;
  zeichneKopf(stand, jetzt); zeichneListe(stand, jetzt); zeichneLeiste(stand, jetzt); zeichneMeldungen();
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
  $('kopf').replaceChildren(h('div', { class: 'spalte' },
    h('div', { class: 'kopfzeile' },
      h('h1', { class: 'eng' }, laden === 'alle' ? 'Einkauf' : ladenName(laden)),
      h('button', { class: 'rund', 'aria-label': 'Einstellungen', onclick: zeigeEinstellungen }, zeichen('regler'))),
    app && h('a', { class: 'haendler', href: app.link, style: `--app: var(--${hier})` }, zeichen('karte'), `${app.name} öffnen`)));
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
      h('button', { class: 'haupt', 'aria-label': `${a.name} wieder auf die Liste`, onclick: () => trageEin(a.name) }, bild(a), h('span', { class: 'name eng' }, a.name)))))));
  $('liste').className = 'spalte';
  $('liste').replaceChildren(...teile);
}

const gruppe = (g, mitTitel, titel = ladenName(g.laden)) => h('section', { class: 'gruppe', 'data-laden': g.laden },
  mitTitel && h('h2', { class: 'eng' }, titel), h('ul', { class: 'kacheln', lang: 'de' }, g.kacheln.map(kachel)));

function kachel(k) {
  const li = h('li', { class: `kachel${k.dringend ? ' dringend' : ''}` });
  let lang = 0, warLang = false;
  const stopp = () => clearTimeout(lang);
  const haupt = h('button', { class: 'haupt', 'aria-label': `${k.name}${k.notiz ? `, ${k.notiz}` : ''}${k.dringend ? ', dringend' : ''}: gekauft`,
    onpointerdown: (e) => { warLang = false; if (e.button === 0) lang = setTimeout(() => { warLang = true; zeigeBlatt(k.id); }, LANG_MS); },
    onpointerup: stopp, onpointercancel: stopp, onpointerleave: stopp,
    oncontextmenu: (e) => { e.preventDefault(); stopp(); if (!warLang) { warLang = true; zeigeBlatt(k.id); } },
    onclick: () => { stopp(); if (warLang) { warLang = false; return; } hakeAb(k, li); } },
  bild(k), h('span', { class: 'name eng' }, k.name), k.notiz && h('span', { class: 'notiz' }, k.notiz));
  li.append(haupt, h('button', { class: 'mehr', 'aria-label': `${k.name} bearbeiten`, onclick: () => zeigeBlatt(k.id) }, zeichen('mehr')));
  return li;
}

function zeichneLeiste(stand, jetzt) {
  const z = L.zaehler(stand, jetzt);
  const alt = $('leiste').querySelector('.laeden')?.scrollLeft ?? 0;
  const knoepfe = ['alle', ...LADEN_IDS.filter((l) => l !== 'egal')].map((l) => {
    const zahl = l === 'alle' ? z.alle : z[l];
    return h('button', { class: `laden${zahl ? '' : ' ohne'}`, 'data-laden': l, 'aria-pressed': String(l === laden), onclick: () => wechsle(l) },
      l === 'alle' ? 'Alle' : ladenName(l), zahl > 0 && h('span', { class: 'zahl' }, String(zahl)));
  });
  $('leiste').replaceChildren(
    h('div', { class: 'spalte' }, h('button', { class: 'brauche', onclick: zeigeEingabe }, 'Ich brauche …', h('span', { class: 'plus' }, zeichen('plus')))),
    h('div', { class: 'laeden' }, knoepfe));
  $('leiste').querySelector('.laeden').scrollLeft = alt;
}

function wechsle(l) {
  laden = l; falteOffen = false; merke.setze('ansicht', l);
  zeichne(); window.scrollTo(0, 0);
  $('leiste').querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/* ---------- Meldungen ---------- */
function melde(text, knopf, tat) {
  clearTimeout(uhr);
  meldung = { text, knopf, tat };
  uhr = setTimeout(() => { meldung = null; zeichneMeldungen(); }, RUECKGAENGIG_MS);
  zeichneMeldungen();
}
function zeichneMeldungen() {
  const teile = [];
  if (frage) {
    const a = speicher.stand().artikel[frage.id];
    if (!a) frage = null;
    else {
      const antwort = (ja) => () => { const f = frage; frage = null; speicher.schreibe(L.lernantwort(f.id, f.laden, ja, Date.now())); };
      teile.push(h('div', { class: 'meldung' }, h('p', {}, `${a.name} künftig gleich ${beiLaden(frage.laden)}?`),
        h('button', { onclick: antwort(false) }, 'Nein'), h('button', { class: 'ja', onclick: antwort(true) }, 'Ja')));
    }
  }
  if (meldung) teile.push(h('div', { class: 'meldung' }, h('p', {}, meldung.text),
    meldung.knopf && h('button', { onclick: () => { const t = meldung.tat; clearTimeout(uhr); meldung = null; t(); zeichneMeldungen(); } }, meldung.knopf)));
  $('meldungen').replaceChildren(...teile);
}

/* ---------- Handlungen ---------- */
function hakeAb(k, li) {
  if (li.classList.contains('weg')) return;
  li.classList.add('weg');
  const wo = laden;
  setTimeout(() => {
    const r = L.abhaken(speicher.stand(), k.id, { ansicht: wo, jetzt: Date.now(), ich });
    if (!r) return zeichne();
    speicher.schreibe(r.ops);
    const neu = L.lernfrage(speicher.stand(), k.id);
    if (neu) frage = { id: k.id, laden: neu };
    melde(`${k.name} gekauft`, 'Rückgängig', () => { if (frage?.id === k.id) frage = null; speicher.schreibe(r.zurueck); });
  }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 130);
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
  nurDiesmal = !!L.kacheln(speicher.stand(), Date.now()).find((k) => k.id === id)?.nurDiesmal;
  zeichneBlatt();
  if (blattId && !$('blatt').open) $('blatt').showModal();
}
const schliesseBlatt = () => $('blatt').close();

function zeichneBlatt() {
  const stand = speicher.stand(), jetzt = Date.now(), id = blattId;
  const k = L.kacheln(stand, jetzt).find((x) => x.id === id);
  if (!k) { if ($('blatt').open) schliesseBlatt(); blattId = null; return; }
  const schreibe = (ops) => { speicher.schreibe(ops); zeichneBlatt(); };
  const nichts = L.gibtsNicht(stand, id, { ansicht: laden, jetzt });
  const hier = laden === 'alle' ? k.laden : laden;
  const gewaehlt = k.nurDiesmal || k.stammladen;
  const notiz = h('input', { id: 'notiz', class: 'text', type: 'text', value: k.notiz, placeholder: 'Menge, Sorte …', autocomplete: 'off', enterkeyhint: 'done', maxlength: 80 });
  const sichere = () => { if (notiz.value.trim() !== k.notiz) speicher.schreibe(L.bearbeite(speicher.stand(), id, { notiz: notiz.value.trim() })); };
  notiz.addEventListener('change', () => { sichere(); zeichneBlatt(); });
  notiz.addEventListener('keydown', (e) => { if (e.key === 'Enter') { sichere(); schliesseBlatt(); } });
  let loeschenSicher = false;
  $('blatt').replaceChildren(
    h('div', { class: 'blattkopf' }, bild(k), h('h2', { class: 'eng', tabindex: -1, autofocus: true }, k.name), h('button', { class: 'fertig', onclick: schliesseBlatt }, 'Fertig')),
    nichts && h('button', { class: 'fehlt', 'data-laden': hier, onclick: () => {
      speicher.schreibe(nichts.ops); schliesseBlatt();
      melde(nichts.ziel === k.laden ? `${k.name} bleibt ${beiLaden(nichts.ziel)}` : `${k.name} steht jetzt ${beiLaden(nichts.ziel)}`, 'Rückgängig', () => speicher.schreibe(nichts.zurueck));
    } }, `Gibt’s ${laden === 'alle' ? beiLaden(hier) : 'hier'} nicht`, h('span', {}, nichts.ziel === k.laden ? `Bleibt ${beiLaden(nichts.ziel)} auf der Liste` : `Dann weiter ${beiLaden(nichts.ziel)}`)),
    h('div', { class: 'feld' }, h('label', { for: 'notiz' }, 'Menge und Notiz'), notiz,
      h('div', { class: 'wahl notizzeile' }, [1, 2, 3].map((n) => h('button', { class: 'chip zahl', 'aria-pressed': String(new RegExp(`^${n}( |$)`).test(k.notiz)), onclick: () => schreibe(L.bearbeite(stand, id, { notiz: L.mitMenge(notiz.value, n) })) }, String(n))),
        h('button', { class: 'chip gelb', 'aria-pressed': String(k.dringend), onclick: () => schreibe(L.bearbeite(stand, id, { dringend: !k.dringend })) }, 'Dringend'))),
    h('div', { class: 'feld' }, h('p', { class: 'titel' }, 'Laden'),
      h('div', { class: 'wahl' }, LADEN_IDS.map((l) => h('button', { class: 'chip', 'data-laden': l, 'aria-pressed': String(l === gewaehlt), onclick: () => schreibe(L.setzeLaden(stand, id, l, nurDiesmal, Date.now())) }, ladenName(l)))),
      h('label', { class: 'schalter' }, 'Nur diesmal', h('input', { type: 'checkbox', checked: nurDiesmal, onchange: (e) => {
        nurDiesmal = e.currentTarget.checked;
        if (!nurDiesmal && k.nurDiesmal) schreibe(L.setzeLaden(stand, id, k.stammladen, false, Date.now()));
      } })),
      k.laden !== gewaehlt && h('p', { class: 'klein' }, `Steht gerade ${beiLaden(k.laden)}, weil es ${beiLaden(gewaehlt)} nicht da war.`)),
    h('div', { class: 'feld' }, h('label', { for: 'kategorie' }, 'Kategorie'),
      h('select', { id: 'kategorie', onchange: (e) => schreibe(L.setzeKategorie(id, e.currentTarget.value)) }, KATEGORIEN.map((c) => h('option', { value: c, selected: c === k.kategorie }, c)))),
    h('div', { class: 'unten' },
      h('button', { onclick: () => {
        const vorher = speicher.stand(), weg = k.eintragIds.map((e) => ({ typ: 'set', sammlung: 'liste', id: e, daten: vorher.liste[e] }));
        speicher.schreibe(L.vonDerListe(vorher, id)); melde(`${k.name} von der Liste genommen`, 'Rückgängig', () => speicher.schreibe(weg));
      } }, 'Von der Liste nehmen'),
      h('button', { class: 'loeschen', onclick: (e) => {
        if (!loeschenSicher) { loeschenSicher = true; e.currentTarget.textContent = 'Wirklich löschen? Laden und Kategorie gehen verloren'; return; }
        speicher.schreibe(L.loescheArtikel(speicher.stand(), id));
      } }, 'Artikel löschen')));
}

/* ---------- Einstellungen ---------- */
function zeigeEinstellungen() {
  blattId = null;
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
$('blatt').addEventListener('close', () => { blattId = null; });
speicher.beiAenderung(() => { zeichne(); if (blattId && !$('blatt').contains(document.activeElement?.closest('#notiz'))) zeichneBlatt(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) zeichne(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', zeichne);
setInterval(() => { if (!document.hidden && ich) zeichne(); }, 60e3);
zeichne();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

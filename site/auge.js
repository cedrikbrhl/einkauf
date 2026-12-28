// Kauyo: Das Auge im Passwortfeld. Beim Absenden wird wieder verdeckt, sonst merkt sich der Passwort-Manager nichts.
const ZEICHEN = { zu: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>', auf: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>' };
export function auge(feld) {
  const knopf = document.createElement('button'); knopf.type = 'button'; knopf.className = 'auge'; knopf.dataset.f = 'auge';
  const zeige = (sichtbar) => {
    feld.type = sichtbar ? 'text' : 'password'; knopf.setAttribute('aria-label', sichtbar ? 'Passwort verbergen' : 'Passwort zeigen');
    knopf.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ZEICHEN[sichtbar ? 'auf' : 'zu']}</svg>`;
  };
  for (const [k, v] of Object.entries({ autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' })) feld.setAttribute(k, v); // gilt, solange es als Text dasteht
  knopf.addEventListener('pointerdown', (e) => e.preventDefault()); // die Tastatur bleibt offen
  knopf.addEventListener('click', () => {
    const [a, b] = [feld.selectionStart, feld.selectionEnd], drin = document.activeElement === feld; zeige(feld.type === 'password'); if (drin && a !== null) feld.setSelectionRange(a, b);
    feld.form?.addEventListener('submit', () => zeige(false), { once: true, capture: true });
  });
  zeige(false); return knopf;
}

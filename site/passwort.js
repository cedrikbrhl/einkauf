// Kauyo: Ziel des Links aus der E-Mail „Passwort vergessen“. Eine eigene kleine Seite: Wer auf diesem Gerät angemeldet ist, bleibt unberührt.
import { initializeApp } from './firebase/firebase-app.js';
import { initializeAuth, inMemoryPersistence, connectAuthEmulator, verifyPasswordResetCode, confirmPasswordReset } from './firebase/firebase-auth.js';
import { FIREBASE } from './zugang.js';
import { fehlerText } from './haushalt.js';
import { logo } from './logo.js';
import { auge } from './auge.js';

const angaben = new URLSearchParams(location.search), art = angaben.get('mode'), code = angaben.get('oobCode');
const h = (name, eig = {}, ...teile) => { const el = Object.assign(document.createElement(name), eig); el.append(...teile); return el; };
function zeichne(titel, text, ...teile) {
  const kopf = h('h1', { tabIndex: -1 }, titel);
  document.getElementById('inhalt').replaceChildren(logo(), kopf, h('p', {}, text), ...teile);
  kopf.focus({ preventScroll: true });
}
const taste = (text, onclick) => h('div', { className: 'anmeldung' }, h('button', { type: 'button', className: 'chip voll', onclick }, text)), zurApp = () => taste('Zu Kauyo', () => location.assign('./'));
const kaputt = (e) => ['auth/network-request-failed', 'auth/too-many-requests'].includes(e.code)
  ? zeichne('Das ging nicht', fehlerText(e), taste('Nochmal versuchen', () => location.reload()))
  : zeichne('Dieser Link geht nicht mehr', 'Er gilt nur einmal und nur für kurze Zeit. Tippe in Kauyo noch einmal auf „Passwort vergessen?“, dann bekommst du einen neuen.', zurApp());

async function neuesPasswort() {
  const auth = initializeAuth(initializeApp(FIREBASE), { persistence: inMemoryPersistence });
  if (location.hostname === '127.0.0.1' && angaben.has('emulator')) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  zeichne('Neues Passwort', 'Einen Moment …');
  const mail = await verifyPasswordResetCode(auth, code);
  const wort = h('input', { className: 'text', type: 'password', placeholder: 'Mindestens 8 Zeichen', ariaLabel: 'Neues Passwort, mindestens 8 Zeichen', autocomplete: 'new-password', minLength: 8, required: true });
  const fehler = h('p', { className: 'fehler', role: 'alert' }), knopf = h('button', { className: 'chip voll' }, 'Passwort speichern');
  const sende = async (e) => {
    e.preventDefault(); fehler.textContent = ''; knopf.disabled = true; knopf.textContent = 'Wird gespeichert …';
    try {
      await confirmPasswordReset(auth, code, wort.value);
      return zeichne('Passwort geändert', 'Öffne jetzt Kauyo und melde dich mit dem neuen Passwort an.', zurApp());
    } catch (f) {
      if (/action-code/.test(f.code)) return kaputt(f);
      fehler.textContent = fehlerText(f);
    }
    knopf.disabled = false; knopf.textContent = 'Passwort speichern';
  };
  // Das versteckte Feld sagt dem Passwort-Manager, zu welchem Konto das neue Passwort gehört.
  zeichne('Neues Passwort', h('span', {}, 'Für dein Konto ', h('b', { style: 'display: inline-block' }, mail)), h('form', { className: 'anmeldung', onsubmit: sende }, h('input', { type: 'email', value: mail, autocomplete: 'username', hidden: true, readOnly: true }), h('div', { className: 'beschriftet' }, wort, h('span', { ariaHidden: 'true' }, wort.placeholder), auge(wort)), fehler, knopf));
}

if (art === 'resetPassword' && code) neuesPasswort().catch(kaputt);
// Andere Links von Firebase, etwa eine E-Mail-Adresse bestätigen, macht weiter deren eigene Seite.
else if (art && code) location.replace(`https://${FIREBASE.authDomain}/__/auth/action${location.search}`);
else kaputt({});

// Kauyo: Rückmeldungen. Was jemand schreibt, geht an den Betreiber. Nur bei „Etwas klappt nicht“ kommt dazu, womit Kauyo läuft.
export const ARTEN = { idee: 'Idee', fehler: 'Etwas klappt nicht' };
export const LAENGE = 1000; // steht auch in firestore.rules

/** Womit läuft Kauyo? In Worten, denn genau dieser Satz steht vor dem Abschicken da. */
export function geraetText({ ua = '', finger = 0, alsApp = false, breite = 0, hoehe = 0, fassung = '' }) {
  const geraet = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && finger > 1) ? 'iPad' : /Android/.test(ua) ? 'Android-Gerät' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows-Computer' : 'Anderes Gerät';
  // Die Reihenfolge zählt: Edge und Chrome nennen sich zusätzlich „Safari“. Die iOS-Nummer friert Safari ein, seine eigene stimmt.
  const [, name, nummer] = [[/(?:Edg|EdgiOS|EdgA)\/([\d.]+)/, 'Edge'], [/(?:Firefox|FxiOS)\/([\d.]+)/, 'Firefox'], [/(?:Chrome|CriOS)\/([\d.]+)/, 'Chrome'], [/Version\/([\d.]+).*Safari/, 'Safari']]
    .map(([muster, wie]) => [muster, wie, muster.exec(ua)?.[1]]).find((x) => x[2]) || [];
  return [geraet, name && `${name} ${nummer.split('.').slice(0, 2).join('.')}`, alsApp ? 'vom Home-Bildschirm' : 'im Browser', breite && hoehe && `Fenster ${breite}\u00a0×\u00a0${hoehe}`, fassung && `Kauyo-Version ${fassung.slice(0, 7)}`].filter(Boolean).join(', ').slice(0, 200);
}

/** Der Entwurf aus dem Gerätespeicher. Unlesbares zählt als leer. */
export function liesEntwurf(roh) {
  let e = null; try { e = JSON.parse(roh); } catch { /* unlesbar */ }
  return { art: Object.hasOwn(ARTEN, e?.art) ? e.art : 'idee', text: typeof e?.text === 'string' ? e.text.slice(0, LAENGE) : '' };
}

/** Zum Weitergeben, die neueste zuerst. */
export const alsText = (alle) => alle.map((r) => `${ARTEN[r.art]} von ${r.name}, ${new Date(r.am).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })}\n${r.text}${r.geraet ? `\n(${r.geraet})` : ''}`).join('\n\n');

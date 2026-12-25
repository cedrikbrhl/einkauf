// Kauyo: Logo und Name, gezeichnet wie in tools/make_icon.py. Die vierte Kachel wechselt mit Hell und Dunkel, sonst verschwände sie im Dunkeln.
/** Ein Quadrat mit weich auslaufenden Ecken, dieselbe Kurve wie bei den Kacheln (`superellipse(1.5)` in app.css). Ausgerechnet, damit es jeder Browser gleich zeichnet. */
export function squircle(x, y, a, r, k = 2 ** 1.5) {
  const ecke = Array.from({ length: 17 }, (_, i) => { const w = (i / 16) * Math.PI / 2; return [r - r * Math.sin(w) ** (2 / k), r - r * Math.cos(w) ** (2 / k)]; }); // von oben (r, 0) nach links (0, r)
  const punkte = [...ecke, ...ecke.map(([p, q]) => [p, a - q]).reverse(), ...ecke.map(([p, q]) => [a - p, a - q]), ...ecke.map(([p, q]) => [a - p, q]).reverse()];
  return `M${punkte.map(([p, q]) => `${+(x + p).toFixed(1)} ${+(y + q).toFixed(1)}`).join('L')}Z`;
}
export function logo() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ class: 'logo', viewBox: '0 0 758 758', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  const teil = (art, eig) => { const e = document.createElementNS(svg.namespaceURI, art); for (const [k, v] of Object.entries(eig)) e.setAttribute(k, v); svg.append(e); };
  for (const [x, y] of [[0, 0], [396, 0], [0, 396], [396, 396]]) teil('path', { class: 'kachel', d: squircle(x, y, 362, 140) });
  teil('path', { class: 'haken', d: 'M488 582l66 64 110-132' });
  const marke = document.createElement('p'), name = document.createElement('span'); marke.className = 'marke'; name.textContent = 'Kauyo'; marke.append(svg, name);
  return marke;
}

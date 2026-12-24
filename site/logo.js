// Kauyo: das Logo, gezeichnet wie in tools/make_icon.py. Die vierte Kachel wechselt mit Hell und Dunkel, sonst verschwände sie im Dunkeln.
export function logo() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({ class: 'logo', viewBox: '0 0 758 758', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  const teil = (art, eig) => { const e = document.createElementNS(svg.namespaceURI, art); for (const [k, v] of Object.entries(eig)) e.setAttribute(k, v); svg.append(e); };
  for (const [x, y] of [[0, 0], [396, 0], [0, 396], [396, 396]]) teil('rect', { x, y, width: 362, height: 362, rx: 104 });
  teil('path', { d: 'M488 582l66 64 110-132' });
  return svg;
}

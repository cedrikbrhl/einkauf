// Kauyo: das Zeichen im Browser-Tab. Eigene Fassung für ganz klein: ohne weißen Grund, bis an den Rand, Kacheln genau auf dem Pixelraster, kräftigerer Haken. Die vierte Kachel wechselt mit Hell und Dunkel.
import { writeFileSync } from 'node:fs';
import { squircle } from '../site/logo.js';
const farben = ['#8fbcff', '#ff9f87', '#d3a4fb'], k = (x, y) => squircle(x, y, 15, 6);
writeFileSync(new URL('../site/favicon.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>.k{fill:#00542f}.h{fill:none;stroke:#fff;stroke-width:2.9;stroke-linecap:round;stroke-linejoin:round}@media (prefers-color-scheme:dark){.k{fill:#fff}.h{stroke:#1b1c1e}}</style>${[[0, 0], [17, 0], [0, 17]].map(([x, y], i) => `<path fill="${farben[i]}" d="${k(x, y)}"/>`).join('')}<path class="k" d="${k(17, 17)}"/><path class="h" d="M20.9 24.9l2.7 2.6 4.6-5.6"/></svg>\n`);

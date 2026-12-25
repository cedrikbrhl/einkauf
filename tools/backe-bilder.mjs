// Macht aus den Zeichnungen (zeichnungen/bilder.js) fertige Bilddateien für die App: site/bilder/<name>.webp und die Liste site/bilderliste.js.
// Fertige Dateien zeichnet das Handy viel schneller als die detailreichen Vorlagen. Nur Geändertes wird neu gebacken.
// Aufruf nach jedem neuen Bild: node tools/passe-bilder-ein.mjs && node tools/backe-bilder.mjs
import { createHash } from 'node:crypto'; import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { BILDER, bildAdresse } from '../zeichnungen/bilder.js';
export const KANTE = 240, GUETE = .88;
/** Kennung einer Zeichnung: ändert sich genau dann, wenn das Bild anders aussieht. */
/** Winkelfunktionen weichen je nach Rechner in der letzten Stelle ab: gerundet ist die Kennung überall gleich. */
const gerundet = (text) => text.replace(/-?\d*\.\d+(?:e-?\d+)?|-?\d+e-\d+/g, (z) => String(Number(Number(z).toFixed(4)) || 0));
export const kennung = (bild) => createHash('sha256').update(`${KANTE}/${GUETE}/${gerundet(bildAdresse(bild))}`).digest('hex').slice(0, 8);
if (process.argv[1]?.endsWith('backe-bilder.mjs')) {
  const ZIEL = new URL('../site/bilder/', import.meta.url).pathname, LISTE = new URL('../site/bilderliste.js', import.meta.url); mkdirSync(ZIEL, { recursive: true });
  const alt = existsSync(LISTE) ? (await import(LISTE)).BILDERLISTE : {}, neu = Object.fromEntries(BILDER.map((b) => [b.slice(5), kennung(b)]).sort(([a], [b]) => (a < b ? -1 : 1)));
  const offen = Object.keys(neu).filter((n) => alt[n] !== neu[n] || !existsSync(`${ZIEL}${n}.webp`));
  if (offen.length) {
    const ordner = mkdtempSync(join(tmpdir(), 'backen-')), seite = join(ordner, 's.html');
    writeFileSync(seite, `<meta charset=utf-8><pre id=x></pre><script>const B=${JSON.stringify(offen.map((n) => [n, bildAdresse('bild:' + n)]))};(async()=>{const o=[];for(const [n,a] of B){const i=new Image();i.src=a;await i.decode();const c=document.createElement('canvas');c.width=c.height=${KANTE};const t=c.getContext('2d');t.imageSmoothingQuality='high';t.drawImage(i,0,0,${KANTE},${KANTE});o.push(n+' '+c.toDataURL('image/webp',${GUETE}).split(',')[1])}document.scripts[0].remove();x.textContent=o.join('\\n')})()</script>`);
    const aus = execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${join(ordner, 'p')}`, '--virtual-time-budget=60000', '--dump-dom', `file://${seite}`], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 256e6 }).toString().match(/<pre id="x">([\s\S]*?)<\/pre>/)[1].trim().split('\n');
    rmSync(ordner, { recursive: true, force: true });
    if (aus.length !== offen.length) throw new Error(`nur ${aus.length} von ${offen.length} gebacken`);
    for (const z of aus) { const [n, daten] = z.split(' '), b = Buffer.from(daten, 'base64'); if (b.toString('latin1', 8, 12) !== 'WEBP') throw new Error(`${n}: kein WebP`); writeFileSync(`${ZIEL}${n}.webp`, b); }
  }
  const weg = readdirSync(ZIEL).filter((f) => f.endsWith('.webp') && !neu[f.slice(0, -5)]); for (const f of weg) rmSync(ZIEL + f);
  writeFileSync(LISTE, `// Erzeugt von tools/backe-bilder.mjs, nicht von Hand ändern: Bildname und Kennung der Zeichnung.\nexport const BILDERLISTE = {\n${Object.entries(neu).map(([n, k]) => `  '${n}': '${k}',`).join('\n')}\n};\n`);
  console.log(`${offen.length} gebacken, ${weg.length} entfernt, zusammen ${Object.keys(neu).length} Bilder, ${Math.round(Object.keys(neu).reduce((s, n) => s + statSync(`${ZIEL}${n}.webp`).size, 0) / 1024)} KB`);
}

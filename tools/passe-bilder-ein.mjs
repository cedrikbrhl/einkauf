// Misst jedes eigene Bild in Headless-Chrome aus und schreibt die Tabelle PASSEND in zeichnungen/bilder.js: Größe wie bei den Emojis (längste Seite rund 61 von 64), mittig, nichts abgeschnitten.
// Aufruf nach jedem neuen Bild: node tools/passe-bilder-ein.mjs   (nur prüfen: --pruefe)
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const DATEI = new URL('../zeichnungen/bilder.js', import.meta.url), quelle = readFileSync(DATEI, 'utf8'), nurPruefen = process.argv.includes('--pruefe');
const ordner = mkdtempSync(join(tmpdir(), 'bilder-')), kopie = join(ordner, 'b.mjs');
writeFileSync(kopie, nurPruefen ? quelle : quelle.replace(/const PASSEND = \{[\s\S]*?\};/, 'const PASSEND = {};'));
const { BILDER, bildAdresse } = await import(kopie), SEITE = join(ordner, 's.html');
const bilder = BILDER.map((b) => [b.slice(5), bildAdresse(b).replace(encodeURIComponent('viewBox="0 0 64 64"'), encodeURIComponent('viewBox="-32 -32 128 128" width="384" height="384"'))]);
writeFileSync(SEITE, `<meta charset=utf-8><pre id=x></pre><script>const B=${JSON.stringify(bilder)};(async()=>{const o=[],c=new OffscreenCanvas(384,384).getContext('2d',{willReadFrequently:true});for(const [n,u] of B){const i=new Image();i.src=u;await i.decode();c.clearRect(0,0,384,384);c.drawImage(i,0,0);const d=c.getImageData(0,0,384,384).data;let a=384,b=384,e=0,f=0;for(let y=0;y<384;y++)for(let x=0;x<384;x++)if(d[(y*384+x)*4+3]>70){if(x<a)a=x;if(x>e)e=x;if(y<b)b=y;if(y>f)f=y}o.push([n,a/3-32,b/3-32,(e+1)/3-32,(f+1)/3-32].join(' '))}document.scripts[0].remove();x.textContent=o.join('\\n')})()</script>`);
const aus = execFileSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${join(ordner, 'p')}`, '--virtual-time-budget=60000', '--dump-dom', `file://${SEITE}`], { stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64e6 }).toString().match(/<pre id="x">([\s\S]*?)<\/pre>/)[1];
rmSync(ordner, { recursive: true, force: true });
const maße = aus.trim().split('\n').map((z) => z.split(' ')).map(([n, ...m]) => [n, ...m.map(Number)]);
if (maße.length !== BILDER.length) throw new Error(`nur ${maße.length} von ${BILDER.length} gemessen`);
if (nurPruefen) {
  const raus = maße.filter(([, a, b, c, d]) => a < -.4 || b < -.4 || c > 64.4 || d > 64.4), klein = maße.filter(([, a, b, c, d]) => Math.max(c - a, d - b) < 52);
  console.log(`${maße.length} Bilder, abgeschnitten: ${raus.map((x) => x[0]).join(', ') || 'keins'}; zu klein: ${klein.map((x) => x[0]).join(', ') || 'keins'}`); process.exit(raus.length ? 1 : 0);
}
const zeilen = maße.map(([n, a, b, c, d]) => {
  const breit = c - a, hoch = d - b, voll = (breit * hoch) / 3721; // flache, volle Bilder wirken größer und bekommen etwas mehr Luft
  const s = Math.min(1.22, Math.max(.7, (voll > .85 ? 58 : 61) / Math.max(breit, hoch))), x = 32 - s * (a + c) / 2, y = 32 - s * (b + d) / 2;
  return `${/^\w+$/.test(n) && !/^\d/.test(n) ? n : `'${n}'`}: [${[s, x, y].map((q) => +q.toFixed(2)).join(', ')}]`;
});
const tabelle = []; for (let i = 0; i < zeilen.length; i += 8) tabelle.push(`  ${zeilen.slice(i, i + 8).join(', ')},`);
writeFileSync(DATEI, quelle.replace(/const PASSEND = \{[\s\S]*?\};/, `const PASSEND = {\n${tabelle.join('\n')}\n};`)); console.log(`${zeilen.length} Bilder eingepasst`);

// Einkauf: eigene kleine Bilder für Artikel, zu denen es kein passendes Emoji gibt. Selbst gezeichnet, 64 × 64.
// Im Artikel steht als Symbol „bild:zucchini“. Verläufe: v(Farbe hell, Farbe dunkel) liefert eine Füllung.
const VORSATZ = 'bild:';
const S = 'stroke-linecap="round" stroke-linejoin="round" fill="none"';

function zeichne(male) {
  const defs = [];
  const v = (hell, dunkel, art = 'schraeg') => {
    const id = `v${defs.length}`, stufen = `<stop offset="0" stop-color="${hell}"/><stop offset="1" stop-color="${dunkel}"/>`;
    defs.push(art === 'rund' ? `<radialGradient id="${id}" cx=".36" cy=".3" r=".8">${stufen}</radialGradient>` : `<linearGradient id="${id}" x1="${art === 'quer' ? 0 : .2}" y1="0" x2="${art === 'quer' ? 1 : .7}" y2="${art === 'quer' ? 0 : 1}">${stufen}</linearGradient>`);
    return `url(#${id})`;
  };
  const inhalt = male(v);
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>${defs.join('')}</defs>${inhalt}</svg>`)}`;
}

/** Beere aus kleinen Kugeln, nach unten schmaler. */
const beere = (hell, dunkel) => (v) => {
  const f = v(hell, dunkel, 'rund'), reihen = [[24, 32, 40], [19, 28, 36, 45], [23, 32, 41], [27.5, 36.5], [32]];
  return reihen.map((xs, r) => xs.map((x) => `<circle cx="${x}" cy="${23 + r * 7.6}" r="6.4" fill="${f}"/>`).join('')).join('')
    + `<path d="M32 19c-5-5-11-5-14-2 4 1 6 4 10 4-1 2 0 4 1 5 1-2 2-4 3-5 1 1 2 3 3 5 1-1 2-3 1-5 4 0 6-3 10-4-3-3-9-3-14 2z" fill="${v('#7CC653', '#3E8E34')}"/><path d="M32 19c0-4 1-7 4-10" stroke="#4E9A3C" stroke-width="3" ${S}/>`;
};
/** Kohlkopf: Außenblätter, Kopf, Adern. */
const kohl = (hell, dunkel, ader, blatt = dunkel) => (v) => `<g transform="translate(-5 -5.500) scale(1.15)"><path d="M8 40c-4-12 3-22 11-24 3-6 23-6 26 0 8 2 15 12 11 24-3 11-14 17-24 17S11 51 8 40z" fill="${v(dunkel, blatt)}"/><circle cx="32" cy="34" r="20" fill="${v(hell, dunkel, 'rund')}"/>
  <path d="M32 54V26M32 44c-7-1-11-6-12-13M32 44c7-1 11-6 12-13M32 34c-4-1-6-4-7-9M32 34c4-1 6-4 7-9" stroke="${ader}" stroke-width="2.4" ${S}/></g>`;
const flasche = (hell, dunkel, deckel, etikett) => (v) => `<path d="M26 14h12v6c0 4 8 6 8 14v20c0 4-3 6-6 6H24c-3 0-6-2-6-6V34c0-8 8-10 8-14z" fill="${v(hell, dunkel, 'quer')}"/><rect x="25" y="5" width="14" height="10" rx="3" fill="${deckel}"/>
  <rect x="18" y="36" width="28" height="15" fill="${etikett}"/><path d="M23 33c0-4 3-6 5-8" stroke="#fff" stroke-opacity=".6" stroke-width="3" ${S}/>`;
const quetsch = (hell, dunkel, deckel) => (v) => `<path d="M19 26c0-6 6-7 13-7s13 1 13 7l2 27c0 4-3 7-7 7H24c-4 0-7-3-7-7z" fill="${v(hell, dunkel, 'quer')}"/><path d="M24 20l5-14h6l5 14z" fill="${deckel}"/><path d="M23 30l-1 17" stroke="#fff" stroke-opacity=".55" stroke-width="3.4" ${S}/><ellipse cx="33" cy="41" rx="8" ry="9" fill="#fff" fill-opacity=".85"/>`;
const block = (oben, vorn, seite) => (v) => `<path d="M6 26l26-12 26 12-26 13z" fill="${v('#fff', oben)}"/><path d="M6 26l26 13v18L6 43z" fill="${v(oben, vorn)}"/><path d="M58 26L32 39v18l26-14z" fill="${v(vorn, seite)}"/>`;
const scheibe = (x, y, r, v, a, b, punkt) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${b}"/><circle cx="${x}" cy="${y}" r="${r - 2.2}" fill="${v(a, b, 'rund')}"/>${[[-7, -4], [3, -8], [7, 3], [-3, 5], [-9, 5], [2, 11]].map(([dx, dy]) => `<circle cx="${x + dx * r / 16}" cy="${y + dy * r / 16}" r="1.9" fill="${punkt}"/>`).join('')}`;

const MALEN = {
  himbeere: beere('#FF8FA6', '#D5264F'),
  brombeere: beere('#8A6BB8', '#33204F'),
  pflaume: (v) => `<path d="M33 16c14-4 24 6 23 20-1 13-11 22-24 22S8 49 8 36c0-14 12-24 25-20z" fill="${v('#A77BD0', '#4B2373', 'rund')}"/><path d="M33 17c-6 10-7 24-2 40" stroke="#3B1A5E" stroke-opacity=".55" stroke-width="2.6" ${S}/><path d="M33 17c0-4 1-7 3-10" stroke="#7A5230" stroke-width="3.4" ${S}/><path d="M36 11c5-7 13-7 18-4-4 6-11 8-18 4z" fill="${v('#8CD062', '#3F8F35')}"/><path d="M15 34c1-6 4-9 8-11" stroke="#fff" stroke-opacity=".5" stroke-width="3.4" ${S}/>`,
  zucchini: (v) => `<path d="M9 52c-5-6-2-13 5-18L41 11c5-4 11-3 13 1s1 8-3 12L28 51c-6 6-14 7-19 1z" fill="${v('#6DB14B', '#1F5F2C')}"/><path d="M17 49L48 17M11 46L43 14M24 50L52 22" stroke="#A9D77C" stroke-opacity=".75" stroke-width="1.9" stroke-dasharray="7 4" ${S}/><path d="M49 15l6-9 5 5-8 7z" fill="${v('#C5DD8C', '#7FA748')}"/>`,
  lauch: (v) => `<path d="M10 55c-3-3-2-7 1-10l22-22 9 9-22 22c-3 3-7 4-10 1z" fill="${v('#fff', '#DDE9C2')}"/><path d="M27 29l10-10 9 9-10 10z" fill="${v('#D3E8A2', '#93C45F')}"/><path d="M33 23C37 15 41 9 45 4c3 5 3 9 2 13 4-3 8-5 13-5-2 6-7 11-18 20z" fill="${v('#7CBF56', '#2C7A38')}"/><path d="M37 25l9-13M40 28l13-10" stroke="#B9DF90" stroke-width="1.8" ${S}/><path d="M10 54l-5 1M11 56l-3 4M9 51l-4-1" stroke="#C9B98F" stroke-width="2" ${S}/>`,
  fruehlingszwiebel: (v) => `<path d="M20 44C28 32 38 18 52 5M22 46C33 36 46 26 60 19M17 41C21 30 28 16 36 5" stroke="${v('#8ED163', '#2F8A3C')}" stroke-width="5.4" ${S}/><path d="M17 41l5-10M20 44l7-9M22 46l9-8" stroke="#E4F2C4" stroke-width="5.4" ${S}/><path d="M7 57c-3-5-1-12 5-15 4-2 9-1 11 3s0 9-4 11c-4 3-9 4-12 1z" fill="${v('#fff', '#DCE6CB', 'rund')}"/><path d="M12 44c-3 3-4 7-3 11M17 43c0 4-2 8-5 12" stroke="#C6D3AE" stroke-width="1.6" ${S}/><path d="M8 56l-5 2M9 58l-3 4M11 59l0 4" stroke="#BFAE84" stroke-width="1.8" ${S}/>`,
  spargel: (v) => { const st = (x, y, w) => `<g transform="rotate(${w} 32 60)"><path d="M${x - 4} 60V${y + 10}h8V60z" fill="${v('#B9DE86', '#6FA950', 'quer')}"/><path d="M${x - 5} ${y + 13}c-1-7 2-12 5-15 3 3 6 8 5 15z" fill="${v('#8FC463', '#4B7F3B')}"/><path d="M${x - 4} ${y + 12}l4-5 4 5M${x - 3} ${y + 6}l3-4 3 4M${x - 3} ${y + 25}l3-4 3 4" stroke="#3C6B31" stroke-width="1.5" ${S}/></g>`; return st(22, 8, -7) + st(42, 8, 7) + st(32, 2, 0) + `<path d="M17 41c9 4 21 4 30 0v7c-9 4-21 4-30 0z" fill="${v('#E8604F', '#B92F36')}"/>`; },
  blumenkohl: (v) => { const f = v('#fff', '#E9DDBB', 'rund'), b = v('#8FCB62', '#3D8B3A'); return `<path d="M6 34c-2 14 10 25 26 25s28-11 26-25c-7 0-10 3-13 8-3-4-23-4-26 0-3-5-6-8-13-8z" fill="${b}"/>${[[32, 16, 10], [20, 22, 10], [44, 22, 10], [14, 33, 8.500], [50, 33, 8.500], [25, 33, 10], [39, 33, 10], [32, 26, 10], [32, 40, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('')}<path d="M8 36c4 9 11 15 21 19M56 36c-4 9-11 15-21 19" stroke="#C8E8A2" stroke-width="2" ${S}/><path d="M9 35c1 10 8 20 20 23 2-7-6-18-20-23zM55 35c-1 10-8 20-20 23-2-7 6-18 20-23z" fill="${b}"/>`; },
  weisskohl: kohl('#EEF8CF', '#A9D27A', '#fff', '#6FAE4E'),
  rotkohl: kohl('#C98AD0', '#7A2F8C', '#F1D3F2', '#552068'),
  wirsing: kohl('#A5D46E', '#4C9440', '#E2F4BE', '#2C6B31'),
  rosenkohl: (v) => { const k = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r})"><circle r="16" fill="${v('#BFE487', '#4F9340', 'rund')}"/><path d="M-3 15C-14 8-14-6-5-13M3 15c11-7 11-21 2-28M0 15V-4" stroke="#E4F5C3" stroke-width="2.4" ${S}/></g>`; return k(20, 23, .95) + k(45, 25, .9) + k(32, 44, 1); },
  kohlrabi: (v) => `<path d="M26 26C20 18 12 13 8 6M32 24c0-8-1-13 0-20M38 26c5-8 12-12 18-17" stroke="${v('#A8D97A', '#5BA047')}" stroke-width="3.6" ${S}/><path d="M12 13C4 13 3 6 5 2c6 0 11 4 7 11zM32 13c-7-3-6-9 0-12 6 3 7 9 0 12zM51 15c-3-7 2-12 8-12 2 5 0 12-8 12z" fill="${v('#7CC455', '#2F7F39')}"/><path d="M32 24c14 0 22 7 22 17S44 60 32 60 10 51 10 41s8-17 22-17z" fill="${v('#E3F5BF', '#8CC163', 'rund')}"/><path d="M22 33c3-2 6-3 9-3M34 37c4 0 7 1 10 3" stroke="#fff" stroke-opacity=".8" stroke-width="2.6" ${S}/>`,
  fenchel: (v) => `<path d="M26 30C23 20 20 14 16 9M32 28V7M38 30c3-10 6-16 10-21" stroke="${v('#CDE8A2', '#86BD5E')}" stroke-width="5" ${S}/><path d="M16 10L10 6M16 10l-7 3M16 10l-1-7M32 8l-5-5M32 8l5-5M32 8V1M48 10l6-4M48 10l7 3M48 10l1-7" stroke="#4FA044" stroke-width="2.2" ${S}/><path d="M32 26c5 0 10 2 14 8 6 9 3 25-14 25S12 43 18 34c4-6 9-8 14-8z" fill="${v('#fff', '#CFE3AE')}"/><path d="M32 30c-4 8-5 19-1 28M25 32c-5 7-6 16-2 24M39 32c5 7 6 16 2 24" stroke="#A9CB82" stroke-width="2" ${S}/>`,
  stangensellerie: (v) => { const f = v('#C9EA97', '#6FB24E'), b = v('#76C152', '#2C7C38'); return `<path d="M22 60C18 44 17 32 15 20M32 60V16M42 60c4-16 5-28 7-40" stroke="${f}" stroke-width="9" ${S}/><path d="M22 58C19 44 18 34 16 24M32 58V22M42 58c3-14 4-24 6-34" stroke="#EAF8CF" stroke-width="1.8" ${S}/><path d="M15 22C5 21 3 13 8 9c1-6 9-7 11-2 5 2 5 11-4 15zM32 19c-9-2-10-10-5-13 2-5 8-5 10 0 5 3 4 11-5 13zM49 22c-9-4-9-13-4-15 2-5 10-4 11 2 5 4 3 12-7 13z" fill="${b}"/>`; },
  sellerie: (v) => `<path d="M26 22C22 15 19 11 14 8M32 20V6M38 22c4-7 7-11 12-14" stroke="#7DBB55" stroke-width="4.600" ${S}/><path d="M14 9C8 10 5 6 7 3c4-2 9 1 7 6zM32 8c-5-2-4-6 0-7 4 1 5 5 0 7zM50 9c-2-5 3-8 7-6 2 3-1 7-7 6z" fill="#3E9040"/><path d="M32 19c14-1 23 8 22 20-1 11-10 19-22 19S11 50 10 39c-1-12 8-19 22-20z" fill="${v('#F4E8C8', '#BF9F69', 'rund')}"/><path d="M19 37l5 1M30 31l5-1M40 40l5-2M25 47l5 1M36 50l5-1" stroke="#A5844F" stroke-width="2.2" ${S}/><path d="M20 55l-4 6M31 58v5M43 55l5 6" stroke="#B4945F" stroke-width="2.4" ${S}/>`,
  radieschen: (v) => `<path d="M28 26C20 22 11 16 10 5c10 0 17 7 20 18zM34 25c-1-9 4-18 15-22 3 10-3 19-12 24z" fill="${v('#7FC957', '#2F8439')}"/><path d="M29 24C24 18 19 13 14 9M35 24c3-7 7-12 11-17" stroke="#C5EBA0" stroke-width="1.8" ${S}/><path d="M32 23c12-1 20 6 19 16-1 8-9 14-17 17-1 3-2 5-4 7-1-3-1-5-1-7-8-3-16-9-16-17 0-10 8-15 19-16z" fill="${v('#FF7D97', '#C31B4B', 'rund')}"/><path d="M24 51c4 3 7 4 9 5-1 3-2 5-3 7-1-3-1-5-1-7-2-1-4-3-5-5z" fill="#FCE9EC"/><path d="M20 36c1-3 4-5 7-6" stroke="#fff" stroke-opacity=".7" stroke-width="3.2" ${S}/>`,
  kuerbis: (v) => `<ellipse cx="17" cy="38" rx="13" ry="18" fill="${v('#FF9D3C', '#D8620F')}"/><ellipse cx="47" cy="38" rx="13" ry="18" fill="${v('#F78F2E', '#C9540B')}"/><ellipse cx="25" cy="38" rx="12" ry="20" fill="${v('#FFAE4C', '#E1700F')}"/><ellipse cx="39" cy="38" rx="12" ry="20" fill="${v('#FFA43F', '#DB690E')}"/><ellipse cx="32" cy="38" rx="10" ry="21" fill="${v('#FFC065', '#EC7F16')}"/><path d="M30 20c0-6-2-9-6-12l6-3c5 3 6 8 6 15z" fill="${v('#8DBB55', '#4B7A31')}"/>`,
  bohnen: (v) => ['M8 22C22 40 40 44 57 34', 'M7 36c14 15 32 17 48 8', 'M14 11c10 17 27 22 44 13'].map((d, i) => `<path d="${d}" stroke="${v(['#8FD063', '#7CC254', '#A3DC78'][i], ['#3F9340', '#2F8237', '#4FA147'][i])}" stroke-width="7.500" ${S}/><path d="${d}" stroke="#D8F3B8" stroke-opacity=".7" stroke-width="1.6" stroke-dasharray="3 7" ${S}/>`).join(''),
  broetchen: (v) => `<path d="M5 41c0-15 12-25 27-25s27 10 27 25c0 9-8 12-27 12S5 50 5 41z" fill="${v('#F2B968', '#B8702A', 'rund')}"/><path d="M13 35c10-9 27-11 39-5-10 1-26 3-37 10-3 1-4-3-2-5z" fill="${v('#FFF0CC', '#F0CB8B')}"/><path d="M12 45c10 4 30 4 40 0" stroke="#9A5B20" stroke-opacity=".35" stroke-width="2.4" ${S}/>`,
  hummus: (v) => `<path d="M5 31h54c0 15-11 26-27 26S5 46 5 31z" fill="${v('#7FA9C9', '#3F6D94')}"/><ellipse cx="32" cy="31" rx="27" ry="12" fill="#A9C8DF"/><ellipse cx="32" cy="31" rx="23.500" ry="9.500" fill="${v('#F6E3B4', '#DDB974', 'rund')}"/><path d="M17 32c3-7 26-8 28-1 1 5-17 6-17 1 0-3 9-3 9 0" stroke="#C99C50" stroke-width="2.4" ${S}/><circle cx="37" cy="25" r="4" fill="${v('#F3D493', '#C6903F', 'rund')}"/><circle cx="44" cy="28" r="4" fill="${v('#F3D493', '#C6903F', 'rund')}"/><path d="M22 27c-1-6 3-9 7-10 1 5-2 9-7 10z" fill="#5DAE49"/>`,
  becher: (v) => `<path d="M11 19h42l-5 35c0 3-3 5-6 5H22c-3 0-6-2-6-5z" fill="${v('#fff', '#CFDDEC', 'quer')}"/><path d="M13 32h38l-2 15H15z" fill="${v('#8FC4F2', '#4B8FD6', 'quer')}"/><circle cx="32" cy="39.500" r="5" fill="#fff"/><path d="M8 14c0-2 2-4 4-4h40c2 0 4 2 4 4v3c0 2-2 4-4 4H12c-2 0-4-2-4-4z" fill="${v('#E9F1F8', '#A9BDD1')}"/><path d="M50 11c5-5 9-4 11-1-2 3-5 5-8 5z" fill="#C4D3E2"/>`,
  tofu: block('#F3EAD3', '#E2D3AE', '#C4B083'),
  raeuchertofu: block('#D9A566', '#B57A3C', '#8B5524'),
  aufschnitt: (v) => scheibe(23, 25, 18, v, '#FFB3AE', '#DB6C70', '#FFE3DF') + scheibe(41, 39, 18, v, '#FFA7A2', '#D05D63', '#FFE3DF'),
  salami: (v) => scheibe(23, 25, 18, v, '#D9524F', '#8E2029', '#FFD9CF') + scheibe(41, 39, 18, v, '#CC4644', '#7F1A24', '#FFD9CF'),
  oel: flasche('#F7DC6A', '#C99A1C', '#5B8A3A', '#FFF7DC'),
  essig: flasche('#A8563C', '#5A2417', '#2F2A2A', '#F6E9D8'),
  senf: quetsch('#FFD84A', '#D9A10B', '#B98408'),
  mayo: quetsch('#FFFBEA', '#E6D9AE', '#3E7FC1'),
  ketchup: quetsch('#F2574A', '#B01E22', '#7E1518'),
  scharf: flasche('#F4604C', '#B3201F', '#3F9A45', '#FFF3DF'),
  zucker: (v) => { const w = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 7l13-6 13 6-13 6z" fill="#fff" stroke="#D3DDE9" stroke-width=".8"/><path d="M0 7l13 6v15L0 21z" fill="${v('#E9EFF6', '#C3CFDE')}"/><path d="M26 7l-13 6v15l13-7z" fill="${v('#CFDAE7', '#9DADC2')}"/></g>`; return w(19, 5) + w(5, 29) + w(33, 29); },
  folie: (v) => `<path d="M16 24h36v30c-8 4-16-3-24 1-4 2-8 1-12-1z" fill="${v('#F3F6FA', '#AEBBC9')}"/><path d="M22 30v22M32 30v20M42 30v22" stroke="#fff" stroke-opacity=".8" stroke-width="2.4" ${S}/><rect x="8" y="10" width="46" height="18" rx="9" fill="${v('#E3EAF1', '#8C9CAE')}"/><ellipse cx="51" cy="19" rx="6" ry="9" fill="#C5D0DC"/><ellipse cx="51" cy="19" rx="3" ry="4.800" fill="#A9865B"/>`,
  klebeband: (v) => `<path d="M31 55h29v-9H42z" fill="${v('#F0CD84', '#D9A74A')}"/><circle cx="29" cy="31" r="25" fill="${v('#F6D791', '#D39B38')}"/><circle cx="29" cy="31" r="15" fill="#B8864B"/><circle cx="29" cy="31" r="11.500" fill="#fff" fill-opacity=".92"/><path d="M12 26c2-7 7-11 13-12" stroke="#fff" stroke-opacity=".65" stroke-width="3.400" ${S}/>`,
};

export const BILDER = Object.keys(MALEN).map((n) => VORSATZ + n);
const fertig = new Map();
/** Adresse des Bildes, oder null, wenn `symbol` keins ist oder diese Version es nicht kennt. */
export function bildAdresse(symbol) {
  const name = String(symbol).startsWith(VORSATZ) ? symbol.slice(VORSATZ.length) : '';
  if (!Object.hasOwn(MALEN, name)) return null;
  if (!fertig.has(name)) fertig.set(name, zeichne(MALEN[name]));
  return fertig.get(name);
}
export const istBild = (symbol) => String(symbol).startsWith(VORSATZ);

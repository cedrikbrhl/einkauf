import test from 'node:test';
import assert from 'node:assert/strict';
import { KATALOG, normalisiere, imKatalog, katalogArtikel } from '../site/katalog.js';
import * as L from '../site/logic.js';

const leer = () => ({ artikel: {}, liste: {}, kaeufe: {}, listen: {} });
const bild = (n) => imKatalog(n).symbol.replace('bild:', '');
/** „Eingabe>Bild“, je Zeile ein Bereich. Eigene Bilder ohne „bild:“. */
const pruefe = (tafel) => { const falsch = tafel.split(/[;\n]/).map((z) => z.trim()).filter(Boolean).map((z) => z.split('>')).filter(([n, soll]) => bild(n) !== soll).map(([n, soll]) => `${n}: ${bild(n) || 'nichts'} statt ${soll || 'nichts'}`); assert.deepEqual(falsch, []); };

test('typische Eingaben zeigen das richtige Bild', () => {
  pruefe(`Obst>obstmix; Gemüse>gemuesemix; Suppengrün>suppengruen; Suppengemüse>suppengruen; Maronen>maronen; Erdäpfel>🥔; Karotte>🥕; Broccoli>🥦; Kohl>weisskohl; Romana Salatherzen>🥬; Gemüsezwiebel>🧅; Rispentomaten>🍅; Prinzessbohnen>bohnen; Äpfel rot>🍎
    Milchbrötchen>milchbroetchen; Hot Dog Brötchen>hotdogbun; Zimtschnecke>zimtschnecke; Schrippen>broetchen; Vollkornbrot geschnitten>brotlaib; Torte>🍰; Geburtstagstorte>🎂; Aufbackbrötchen>broetchen
    Reibekäse>reibekaese; geriebener Käse>reibekaese; Scheibenkäse>kaesescheiben; Schmelzkäse>schmelzkaese; Gorgonzola>blauschimmel; Ziegenkäse>ziegenkaese; Kräuterbutter>kraeuterbutter; Saure Sahne>sauresahne; Sprühsahne>spruehsahne; Ayran>ayran; Protein Shake>proteinshake; Vanillesauce>vanillesosse
    Tzatziki>zaziki; Kartoffelsalat>kartoffelsalat; Fleischsalat>fleischsalat; Krautsalat>krautsalat; Pfannkuchen>pfannkuchen; Schupfnudeln>schupfnudeln; Börek>boerek; Veganes Hähnchen>veganhaehnchen; Fettarme Milch>🥛; Bio-Milch>🥛; Philadelphia>frischkaese; Erdbeerjoghurt>joghurt
    Kotelett>kotelett; Kassler>kassler; Geschnetzeltes>geschnetzeltes; Chicken Wings>chickenwings; Sucuk>sucuk; Parmaschinken>rohschinken; Lammfleisch>lamm; Döner>doener; Kabanossi>kabanossi; Weißwurst>weisswurst; Grillspieße>grillspiess; Speckwürfel>schinkenwuerfel; Hähnchenbrustfilet>haehnchenbrust; Lachsfilet>lachs; Zanderfilet>fischfilet; Schweinefilet>🥩; Wiener>wuerstchen
    Brauner Zucker>braunerzucker; Gelierzucker>gelierzucker; Süßstoff>suessstoff; Gemahlene Mandeln>gemahlenemandeln; Puddingpulver>puddingpulver; Backmischung>backmischung; Butterschmalz>butterschmalz; Ghee>butterschmalz; Knoblauchpulver>knoblauchpulver; Fixtüte>fixtuete; Bratensauce>bratensosse; Hollandaise>hollandaise; Salsa>salsa; Sweet Chili Sauce>sweetchili; Chiliöl>chilioel; Mango Chutney>mangochutney; Mangochutney>mangochutney
    Jalapenos>jalapenos; Taco Shells>tacoshells; Erbsen und Möhren>erbsenmoehren; Salatdressing>salatdressing; Tomatensauce>tomatensosse; Leinöl>oel; Bandnudeln>frischepasta; Rigatoni>penne; Sushi-Ingwer>sushiingwer; Weinblätter>weinblaetter; Tortenboden>tortenboden; Löffelbiskuits>loeffelbiskuits
    Butterkekse>butterkekse; Pralinen>pralinen; Schokolinsen>schokolinsen; Schokoküsse>schaumkuesse; Osterhase>schokohase; Ü-Eier>ueberraschungsei; Ostereier>ostereier; Adventskalender>adventskalender; Marshmallows>marshmallows; Milka>🍫; Snickers>schokoriegel; Haribo>gummibaerchen; Pringles>chips; Nutella>nougatcreme
    Wassereis>eisamstiel; Erdbeereis>🍨; Vanilleeis>🍨; Nusseis>🍨; Himbeereis>🍨; Lasagne>lasagne; Flammkuchen>flammkuchen; Wedges>kartoffelecken; Reibekuchen>kartoffelpuffer; Chicken Nuggets>nuggets; TK-Kräuter>tkkraeuter; Piroggen>🥟; Rahmspinat>tkspinat
    Kaffeekapseln>kaffeekapseln; Löslicher Kaffee>instantkaffee; Matcha>matcha; Rosé>rosewein; Schnaps>schnaps; Baileys>likoer; Kondensmilch>kondensmilch; Früchtetee>teebeutel; Kamillentee>kraeutertee; Brennnesseltee>teebeutel; Red Bull>energydrink; Sprite>limonade; Pepsi>cola; Capri-Sonne>🧃; Zitronensaft>🍋; Rhabarberschorle>apfelschorle; Rote-Bete-Saft>🧃
    Zahnbürstenköpfe>zahnbuerstenkoepfe; Zahncreme>zahnpasta; Badesalz>badezusatz; Kontaktlinsen>kontaktlinsen; Tageslinsen>kontaktlinsen; Aftershave>rasierwasser; Haarbürste>haarbuerste; Haarspangen>haarklammern; Mizellenwasser>mizellenwasser; Waschgel>gesichtsreinigung; Kajal>kajal; Lidschatten>lidschatten; Nagelfeile>nagelfeile; Pinzette>pinzette; Sonnenmilch>sonnencreme; Nivea>cremedose; Labello>lippenpflege; Tempo>taschentuecher
    Mullbinden>mullbinde; Verbandszeug>mullbinde; Wundsalbe>wundsalbe; Desinfektionsmittel>desinfektion; Mückenspray>mueckenspray; Fieberthermometer>fieberthermometer; Ohrenstöpsel>ohrstoepsel; Oropax>ohrstoepsel; Vitamin C>brausetabletten; Proteinpulver>proteinpulver; Medikamente>💊; Fiebersaft>hustensaft; Gebissreiniger>gebissreiniger
    Quetschies>quetschie; Wickelunterlagen>wickelunterlage; Pre-Milch>milchpulver; Pampers>windeln; Kinderzahnbürste>🪥; Hundekotbeutel>kotbeutel; Meisenknödel>meisenknoedel; Kaninchenfutter>nagerfutter; Hundekuchen>leckerlis
    WC-Ente>wcreiniger; WC-Steine>wcstein; Klobürste>klobuerste; Spülbürste>spuelbuerste; Topfreiniger>topfreiniger; Wischmopp>wischmopp; Handfeger>handfeger; Fusselrolle>fusselrolle; Zewa>kuechenrolle; Persil>waschmittel; Handtuch>handtuecher; Geschirrtuch>geschirrtuch; Bettwäsche>bettwaesche; Tupperdosen>frischhaltedose; Pappteller>pappteller; Pappbecher>pappbecher; Muffinförmchen>muffinfoermchen; Schaschlikspieße>holzspiesse; Pfanne>pfanne; Kochtopf>topf; Springform>backform; Raumspray>raumduft; Uhrenbatterie>knopfzellen; Geburtstagskerzen>geburtstagskerzen; Grabkerze>grablicht; Duftkerze>🕯️
    Schleifpapier>schleifpapier; Blumensamen>samentuete; Tomatensamen>samentuete; Gießkanne>giesskanne; Gartenschlauch>gartenschlauch; Fahrradschlauch>fahrradschlauch; Frostschutz>frostschutz; Eiskratzer>eiskratzer; Streusalz>streusalz; Tulpenzwiebeln>blumenzwiebel; Kombizange>zange; Steckdose>steckdose; Holzleim>sekundenkleber; Kakteenerde>blumenerde; Leuchtmittel>💡
    USB-C-Kabel>ladekabel; Papier>📄; SD-Karte>sdkarte; Mütze>muetze; Strumpfhose>strumpfhose; Kühltasche>kuehltasche; Kühlakku>kuehlakku; Luftmatratze>luftmatratze; Badehose>🩳; Tshirt>👕
    Bleistift>✏️; Filzstifte>filzstifte; Textmarker>textmarker; Radiergummi>radiergummi; Klebestift>klebestift; Post-its>haftnotizen; Collegeblock>📓; Paketband>paketband; Geschenktüte>geschenktuete; Gutschein>gutschein; Lichterkette>lichterkette; Christbaumkugeln>christbaumkugel; Wunderkerzen>wunderkerze; Tannenbaum>🎄; Glückwunschkarte>💌`);
});

test('frühere Fehltreffer: nichts zeigt mehr etwas Falsches', () => {
  // Hinter „>“ steht nichts, wo der Anfangsbuchstabe besser ist als ein fremdes Bild.
  pruefe(`Bratschlauch>; Brauseschlauch>; Toaster>; Schneebesen>; Kunstnägel>; Franzbranntwein>; Katzenminze>; Kolbenhirse>; SIM-Karte>; Speisekarte>; Preis>; Kreis>; Fahrpreis>; Schäler>; Buchweizen>; Primaten>; Krawatte>
    Reinigungsmilch>mizellenwasser; Körpermilch>🧴; Folgemilch>milchpulver; Mundwasser>mundspuelung; Rasierwasser>rasierwasser; Gesichtswasser>mizellenwasser; Scheibenwischwasser>frostschutz; Spülsalz>spuelsalz; Fleckensalz>fleckenentferner; Haarwaschmittel>shampoo; Abwaschmittel>spuelmittel; Haftcreme>zahngel; Balsamicocreme>balsamico
    Bodybutter>cremedose; EC-Karte>💳; Krankenkarte>🪪; Wäscheparfüm>weichspueler; Notizbuch>📓; Mandelstifte>mandeln; Zitronencreme>; Lachssteak>fischfilet; Reiswein>mirin; LED-Birnen>💡; Blumenzwiebeln>blumenzwiebel; Reißnägel>📌; Thunfischsalat>fleischsalat; Hustensirup>hustensaft`);
});

test('Gegenproben: ähnliches Wortende, andere Sache', () => {
  pruefe(`Heilerde>; Seidenpapier>; Bastelpapier>; Haarreifen>; Wachsstreifen>; Käsestreifen>; Topflappen>; Cuttermesser>; Skipass>; Mohnsamen>; Schokomaus>; Zuckerwatte>; Tiramisu>; Alkohol>; Bügeleisen>; Staubsauger>; Schneckenkorn>; Wasserkopf>; Aufkleber>; Dokumente>; Herde>; Beschwerde>; Quietscheente>; Fußleiste>; Fensterwischer>; Schlamm>; Bügelbrett>; Klobrille>
    Kaffee>kaffeepackung; Malzkaffee>kaffeepackung; Reis>🍚; Jasminreis>🍚; Milchreis>milchreis; Gelee>; Quittengelee>; Eistee>eistee; Glatteis>; Trockeneis>; Beweis>; Ausweis>🪪; Komitee>; Frottee>; Motoröl>; Tee>teebeutel; Eis>🍨; Öl>oel; Kokosöl>kokosoel; Hefe>hefe; Hering>hering; Brotmesser>🔪; Entkalkertabletten>entkalker`);
});

test('mit, ohne, zum, für: gemeint ist, was davor steht', () => pruefe('Eis mit Sahne>🍨; Nudeln ohne Ei>nudeln; Öl zum Braten>oel; Thunfisch im eigenen Saft>thunfisch; Blumen für Oma>💐'));

test('jeder Name der Liste führt zu seinem eigenen Artikel', () => {
  for (const a of KATALOG) for (const n of [a.name, ...a.auch]) { assert.equal(katalogArtikel(n), a, n); assert.equal(imKatalog(n).symbol, a.symbol, n); }
  // Eine andere Schreibweise ersetzt den getippten Namen. Marken und Sorten behalten ihren.
  for (const n of ['Snickers', 'Red Bull', 'Sprite', 'Pepsi', 'Milka', 'Haribo', 'Nivea', 'Tempo', 'Zewa', 'Persil', 'Philadelphia', 'Riesling', 'Rigatoni', 'Chorizo', 'Vanilleeis', 'Rosen']) assert.equal(katalogArtikel(n)?.name, n);
  for (const [n, soll] of [['Tomatensauce', 'Tomatensoße'], ['Protein Shake', 'Proteinshake'], ['Mangochutney', 'Mango-Chutney'], ['Zahncreme', 'Zahnpasta'], ['Kohle', 'Grillkohle'], ['Topfen', 'Quark']]) assert.equal(katalogArtikel(n)?.name, soll, n);
  for (const n of ['Toaster', 'Schäler', 'Kinderzahnbürste', 'Himbeereis']) assert.equal(katalogArtikel(n), null, n);
});

test('Erledigungen: erkannt und mit passendem Bild', () => {
  for (const [n, soll] of Object.entries({ 'Pfand wegbringen': 'bild:pfandflaschen', Pfandflaschen: 'bild:pfandflaschen', Leergut: 'bild:pfandflaschen', Altglas: 'bild:pfandflaschen', 'Paket abholen': '📦', Retoure: '📦', 'Rezept einlösen': '💊', 'Medikamente abholen': '💊', 'Müll rausbringen': 'bild:muellbeutel', Sperrmüll: 'bild:muellbeutel',
    'Brief einwerfen': '✉️', 'Brief zur Post bringen': '✉️', Bücherei: '📚', 'Bücher zurückgeben': '📚', 'Geld abheben': '💶', Tanken: '⛽', Friseur: '💈', 'Friseur um 10 Uhr': '💈', 'Blumen gießen': 'bild:giesskanne', 'Schlüssel nachmachen lassen': '🔑', 'Hemden aus der Reinigung holen': '👔', 'Auto waschen': '🚗', Zahnarzt: '🦷',
    Altkleider: '👕', Altpapier: '📰', Altbatterien: '🔋', 'Kuchen abholen': '🍰', 'CO₂-Zylinder tauschen': '🔔' })) {
    const s = L.anwenden(leer(), [{ typ: 'set', sammlung: 'artikel', id: 'x', daten: { name: n } }]), a = L.artikelVon(s, 'x');
    assert.deepEqual([a.merk, a.symbol, a.stammladen], [true, soll, 'egal'], n);
  }
  for (const n of ['Blumen', 'Briefmarken', 'Reinigung', 'Briefumschläge', 'Pfandbon', 'Batterien', 'Schlüssel', 'Paketband', 'Paket Nudeln', 'Geschenk', 'Postkarten', 'Geldbeutel', 'Bankkarte', 'Autobatterie', 'Tücher zum Putzen', 'Müllbeutel', 'Gießkanne', 'Buch']) assert.equal(L.istMerk(n), false, n);
});

test('Vorschläge beim Tippen: Häufiges zuerst, schon nach zwei, drei Buchstaben', () => {
  const erste = (q, n = 1) => L.suche(leer(), q).slice(0, n).map((a) => a.name);
  for (const [q, soll] of Object.entries({ mil: 'Milch', mi: 'Milch', bro: 'Brot', bu: 'Butter', kä: 'Käse', kar: 'Kartoffeln', to: 'Tomaten', was: 'Wasser', scho: 'Schokolade', ei: 'Eier', sa: 'Salat', zu: 'Zucker', wei: 'Wein', nu: 'Nudeln', re: 'Reis', zwi: 'Zwiebeln', toi: 'Toilettenpapier', zah: 'Zahnpasta', öl: 'Öl', pi: 'Pizza', spü: 'Spülmittel', kaf: 'Kaffee', su: 'Suppe', te: 'Tee' })) assert.deepEqual(erste(q), [soll], q);
  const namen = erste('mil', 8);
  assert.ok(namen.indexOf('Milch') < namen.indexOf('Milchbrötchen'));
  assert.deepEqual(erste('Milchbrötchen'), ['Milchbrötchen']);
  assert.deepEqual(L.suche(leer(), 'karo').map((a) => a.auch)[0], 'Karotten');
  // Was dieser Haushalt schon benutzt, geht allem vor.
  assert.equal(L.suche({ ...leer(), artikel: { milchreis: { name: 'Milchreis' } } }, 'mil')[0].name, 'Milchreis');
  for (const n of ['Tomatensau', 'Bratensauc']) assert.ok(L.suche(leer(), n).length, n);
});

test('Vorschläge bleiben schnell, auch mit vielen eigenen Artikeln', () => {
  const s = { ...leer(), artikel: Object.fromEntries(KATALOG.slice(0, 300).map((a) => [normalisiere(a.name), { name: a.name }])) };
  L.suche(s, 'warm');
  const start = performance.now(); for (let i = 0; i < 20; i++) for (const q of ['m', 'mi', 'mil', 'milch', 'brokoli']) L.suche(s, q);
  const je = (performance.now() - start) / 100;
  assert.ok(je < 15, `${je.toFixed(1)} ms je Tastendruck`); // gemessen unter 1 ms; die Grenze lässt langsamen Rechnern Luft
});

test('Marken behalten ihren Namen, verdrängen aber nie das eigentliche Produkt', () => {
  assert.equal(katalogArtikel('Pampers').name, 'Pampers'); assert.equal(imKatalog('Pampers').symbol, imKatalog('Windeln').symbol);
  for (const [ein, wie] of [['Barilla Pesto', 'Pesto'], ['Dr. Oetker Hefe', 'Hefe'], ['Langnese Honig', 'Honig'], ['Thomy Senf', 'Senf'], ['AAA Batterien', 'Batterien'], ['Patlıcan', 'Aubergine']]) assert.equal(imKatalog(ein).symbol, imKatalog(wie).symbol, ein);
});

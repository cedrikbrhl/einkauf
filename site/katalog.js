// Einkauf: mitgelieferte Artikelliste. Bestimmt Kategorie, Symbol und Startladen neuer Artikel.

const LISTE = {
  'Obst und Gemüse': `🍎 Äpfel, Apfel; 🍐 Birnen; 🍌 Bananen; 🍊 Orangen, Mandarinen, Clementinen; 🍋 Zitronen, Limetten; 🍇 Trauben, Weintrauben;
    🍓 Erdbeeren; 🫐 Heidelbeeren, Blaubeeren, Himbeeren, Brombeeren; 🍒 Kirschen; 🍑 Pfirsiche, Nektarinen, Aprikosen, Pflaumen; 🥝 Kiwi; 🥭 Mango; 🍍 Ananas; 🍈 Melone; 🍉 Wassermelone;
    🥑 Avocado; 🍅 Tomaten, Cherrytomaten; 🥒 Gurke, Gurken, Zucchini; 🫑 Paprika; 🌶️ Chili, Peperoni; 🥕 Möhren, Karotten; 🥔 Kartoffeln; 🍠 Süßkartoffeln, Rote Bete;
    🥦 Brokkoli, Blumenkohl; 🥬 Salat, Kopfsalat, Feldsalat, Rucola, Spinat, Mangold, Grünkohl, Weißkohl, Rotkohl, Spitzkohl, Wirsing, Chinakohl, Pak Choi, Rosenkohl, Kohlrabi, Lauch, Porree, Stangensellerie, Sellerie, Fenchel, Spargel;
    🧅 Zwiebeln, Rote Zwiebeln, Frühlingszwiebeln, Schalotten; 🧄 Knoblauch; 🫚 Ingwer; 🍆 Aubergine; 🎃 Kürbis, Hokkaido; 🍄 Champignons, Pilze, Kräuterseitlinge, Shiitake; 🌽 Mais, Maiskolben;
    🫛 Erbsen, Zuckerschoten, Grüne Bohnen, Edamame; 🌿 Basilikum, Petersilie, Schnittlauch, Koriander, Minze, Rosmarin, Thymian, Dill; 🌱 Sprossen, Kresse`,
  Brot: `🍞 Brot, Toast, Toastbrot, Knäckebrot, Pumpernickel; 🥖 Baguette; 🥯 Brötchen, Bagels, Burgerbrötchen, Laugengebäck; 🫓 Wraps, Fladenbrot, Naan, Pita; 🥐 Croissants; 🥨 Laugenbrezeln, Brezeln; 🍰 Kuchen`,
  Kühlregal: `🥛 Sojamilch, Hafermilch, Mandelmilch, Milch, Haferdrink, Sojadrink, Pflanzendrink; 🥣 Hummus, Sojajoghurt, Joghurt, Skyr, Aufstrich, Pudding, Guacamole; 🧈 Margarine, Butter; 🧀 Veganer Käse, Käse, Feta; 🍢 Räuchertofu, Tofu, Tempeh, Seidentofu;
    🌭 Vegane Würstchen, Würstchen; 🥩 Veganer Aufschnitt, Aufschnitt, Veganes Hack, Seitan, Salami, Schnitzel, Filet; 🍝 Gnocchi, Frische Pasta, Tortellini; 🥧 Blätterteig, Pizzateig, Flammkuchenteig; 🍦 Sojasahne, Hafersahne, Kochcreme, Sahne; 🥚 Eier`,
  Vorrat: `🍝 Nudeln, Spaghetti, Penne, Lasagneplatten; 🍜 Udon, Ramen, Reisnudeln, Mie-Nudeln, Glasnudeln; 🍚 Reis, Basmatireis, Risottoreis, Couscous, Bulgur, Quinoa, Hirse, Polenta;
    🥣 Haferflocken, Müsli, Granola, Cornflakes, Grieß; 🫘 Kichererbsen, Linsen, Rote Linsen, Kidneybohnen, Schwarze Bohnen, Weiße Bohnen, Sojaschnetzel;
    🥫 Passierte Tomaten, Gehackte Tomaten, Dosentomaten, Tomatenmark, Kokosmilch, Pesto, Tomatensoße, Dosenmais; 🍅 Getrocknete Tomaten, Ketchup; 🫒 Oliven, Olivenöl, Kapern; 🌻 Sonnenblumenöl, Rapsöl, Öl, Sonnenblumenkerne, Kürbiskerne; 🍶 Sojasoße, Essig, Balsamico, Misopaste, Sesamöl, Ketjap Manis;
    🥒 Gewürzgurken, Sauerkraut; 🧂 Salz, Pfeffer, Gewürze, Paprikapulver, Curry, Kreuzkümmel, Kurkuma, Zimt, Hefeflocken, Gemüsebrühe; 🌾 Mehl, Speisestärke, Paniermehl; 🧁 Zucker, Puderzucker, Backpulver, Hefe, Vanillezucker, Natron; 🍯 Agavendicksaft, Ahornsirup, Honig, Marmelade; 🌭 Senf, Mayo;
    🥜 Erdnussmus, Erdnussbutter, Mandelmus, Tahini, Nüsse, Cashews, Mandeln, Erdnüsse; 🌰 Walnüsse, Haselnüsse; 🍇 Rosinen, Trockenfrüchte; 🌴 Datteln@dm; 🌱 Chiasamen, Leinsamen, Sesam;
    🍫 Schokolade, Nussnougatcreme, Kakao; 🍪 Kekse, Müsliriegel, Zwieback; 🍬 Gummibärchen, Bonbons, Kaugummi; 🥔 Chips; 🥨 Salzstangen; 🍿 Popcorn; 🍘 Reiswaffeln, Cracker; 🧅 Röstzwiebeln; 🍙 Nori, Sushireis`,
  Tiefkühl: `🍨 Eis, Mangoeis, Eiscreme; 🍕 Pizza, Tiefkühlpizza; 🍟 Pommes; 🫛 TK-Erbsen, TK-Gemüse; 🥬 TK-Spinat; 🫐 TK-Beeren; 🧊 Eiswürfel; 🥟 Gyoza, Frühlingsrollen`,
  Getränke: `☕ Kaffee, Kaffeepads, Espresso, Kaffeebohnen; 🍵 Tee, Kräutertee, Grüntee; 💧 Wasser, Mineralwasser, Sprudel; 🧃 Saft, Orangensaft, Apfelsaft, Apfelschorle; 🥤 Cola, Limonade, Eistee, Spezi; 🍺 Bier, Alkoholfreies Bier, Radler; 🍷 Wein, Rotwein, Weißwein, Alkoholfreier Wein; 🥂 Sekt; 🥃 Rum, Gin`,
  Drogerie: `🪥 Zahnpasta, Zahnbürsten, Zahnseide, Mundspülung, Elmex Gelee, Interdentalbürsten; 🧴 Shampoo, Duschgel, Spülung, Bodylotion, Handcreme, Gesichtscreme, Sonnencreme, Creme, Haargel, Haarcreme, Haarspray, Kontaktlinsenmittel; 🧼 Seife, Handseife; 🌸 Deo, Parfüm; 🪒 Rasierklingen, Rasierer, Rasierschaum;
    🧻 Taschentücher; ☁️ Wattepads, Wattestäbchen; 🩸 Tampons, Binden, Slipeinlagen; 🩹 Pflaster; 💊 Vitamin B12, Vitamin D, Vitamine, Kopfschmerztabletten, Magnesium; 💄 Make-up, Mascara, Lippenstift; 💋 Lippenpflege; 💅 Nagellack, Nagellackentferner; ✂️ Nagelschere; 🫙 Haarkur`,
  Haushalt: `🧻 Toilettenpapier, Klopapier, Küchenrolle, Servietten; 🗑️ Müllbeutel, Biobeutel; 🧽 Schwämme, Putzlappen, Spültücher; 🧴 Spülmittel, Allzweckreiniger, Badreiniger, Glasreiniger, WC-Reiniger, Reiniger, Entkalker; 🧺 Waschmittel, Ariel Pods, Weichspüler, Fleckenentferner; 🍽️ Spülmaschinentabs, Klarspüler, Spülmaschinensalz;
    📄 Backpapier, Alufolie, Frischhaltefolie, Gefrierbeutel; 🕯️ Kerzen, Teelichter; 🔋 Batterien; ☕ Kaffeefilter; 💧 Brita Filter; 🧹 Staubsaugerbeutel; 🔥 Streichhölzer`,
  Baumarkt: `🔩 Schrauben, Dübel, Nägel, Haken; 🎨 Wandfarbe, Holzlack; 🖌️ Pinsel, Farbrolle, Malerkrepp, Abdeckfolie; 🪛 Schraubendreher, Bohrer; 🔨 Hammer; 🧱 Fliesenkleber, Silikon, Spachtelmasse; 🪵 Holzleiste, Holzplatte;
    💡 Glühbirnen, LED-Lampe; 🪴 Blumenerde, Blumentopf, Dünger; 📏 Zollstock; 🔒 Vorhängeschloss; 🩶 Klebeband, Sekundenkleber`,
  Elektronik: `🔌 Ladekabel, Netzteil, Verlängerungskabel, Mehrfachsteckdose, HDMI-Kabel; 🎧 Kopfhörer; 🖨️ Druckerpatronen, Druckerpapier; 💾 USB-Stick, Speicherkarte; 🖱️ Computermaus; ⌨️ Tastatur; 🔋 Akkus, Powerbank; 📱 Handyhülle, Displayschutz`,
  Reise: `📘 Reisepass; 🪪 Personalausweis; 🎫 Tickets; 👙 Badesachen; 🏖️ Strandtuch; 🕶️ Sonnenbrille; 🧢 Sonnenhut; 🔌 Ladegerät, Reiseadapter; 🧳 Koffer; 🎒 Rucksack; 👕 T-Shirts; 🧦 Socken, Unterwäsche; 🩳 Kurze Hosen; 🧥 Regenjacke; 🥾 Wanderschuhe; 🪥 Kulturbeutel; 💊 Reiseapotheke; 📖 Buch; 📷 Kamera`,
  Sonstiges: `💐 Blumen; 📁 Ordner; ✏️ Stifte; 📓 Schreibblock; 🎁 Geschenkpapier; 💌 Karte; 📰 Zeitung`,
};

/** Reihenfolge der Kategorien innerhalb eines Ladens. */
export const KATEGORIEN = Object.keys(LISTE);
export const KATEGORIEZEICHEN = { 'Obst und Gemüse': '🥕', Brot: '🥖', Kühlregal: '🧀', Vorrat: '🥫', Tiefkühl: '🧊', Getränke: '🧃', Drogerie: '🧴', Haushalt: '🧽', Baumarkt: '🔨', Elektronik: '🔌', Reise: '🧳', Sonstiges: '📦' };
const DROGERIE = ['Drogerie', 'Haushalt'];
const STARTLADEN = { Drogerie: 'dm', Haushalt: 'dm', Baumarkt: 'andere', Elektronik: 'andere', Reise: 'egal' };

/** Details zum Antippen im Artikelblatt. Schlüssel: Namen aus der Artikelliste oder eine Kategorie. */
const DETAILS = Object.entries({
  'Bier, Alkoholfreies Bier, Radler': 'alkoholfrei, 0,0, Pils, Kölsch, Weizen, Helles, naturtrüb, Sixpack, Kasten',
  'Wein, Rotwein, Weißwein, Alkoholfreier Wein, Sekt': 'alkoholfrei, rot, weiß, rosé, trocken, halbtrocken',
  'Wasser, Mineralwasser, Sprudel': 'still, medium, spritzig, Kasten, Sixpack',
  'Kaffee, Kaffeebohnen, Espresso, Kaffeepads': 'ganze Bohnen, gemahlen, entkoffeiniert, mild, kräftig',
  'Tee, Kräutertee, Grüntee': 'Pfefferminze, Kamille, Ingwer, Rooibos, lose, Beutel',
  'Saft, Orangensaft, Apfelsaft': 'Direktsaft, naturtrüb, ohne Fruchtfleisch',
  'Sojamilch, Hafermilch, Mandelmilch, Milch, Haferdrink, Sojadrink, Pflanzendrink': 'Bio, ungesüßt, Barista, Vanille, Calcium, Karton',
  'Joghurt, Sojajoghurt, Skyr': 'natur, Vanille, ungesüßt, großer Becher',
  'Hummus, Aufstrich': 'natur, Kräuter, scharf, Rote Bete',
  'Käse, Veganer Käse, Feta': 'Scheiben, gerieben, Block, Pizza',
  'Tofu, Räuchertofu, Tempeh': 'natur, Mandel-Nuss, Basilikum, Bio',
  'Brot, Toast, Toastbrot, Brötchen': 'Vollkorn, geschnitten, Dinkel, Roggen, zum Aufbacken',
  'Nudeln, Spaghetti, Penne': 'Vollkorn, Linsen, Dinkel, 500 g',
  'Reis, Basmatireis': 'Vollkorn, Basmati, Jasmin, Kochbeutel',
  'Kartoffeln': 'festkochend, mehlig, Drillinge, Bio, 2 kg',
  'Tomaten, Cherrytomaten': 'Rispen, Cherry, Bio',
  'Äpfel, Apfel': 'süß, säuerlich, Bio, 1 kg',
  'Paprika': 'rot, gelb, grün, Mix, Bio',
  'Schokolade': 'zartbitter, vegan, Nuss, zum Backen',
  'Haferflocken': 'zart, kernig, Bio',
  'Müsli, Granola': 'Schoko, Früchte, ohne Zucker',
  'Batterien, Akkus': 'AA, AAA, 9V, CR2032',
  'Müllbeutel, Biobeutel': '10 l, 20 l, 35 l, 60 l',
  'Waschmittel': 'Color, Vollwaschmittel, Feinwäsche, flüssig, Pulver',
  'Toilettenpapier, Klopapier, Küchenrolle, Taschentücher': 'Recycling, 3-lagig, 4-lagig, Großpackung',
  'Zahnpasta': 'mit Fluorid, sensitiv, Kinder',
  'Zahnbürsten': 'weich, mittel, Aufsteckbürsten, Bambus',
  'Shampoo, Duschgel, Spülung': 'fest, ohne Duft, Nachfüllpack',
  'Glühbirnen, LED-Lampe': 'E27, E14, GU10, warmweiß, dimmbar',
  'Ladekabel': 'USB-C, Lightning, 1 m, 2 m',
  'Wandfarbe': 'weiß, matt, 2,5 l, 10 l',
  'Obst und Gemüse': 'Bio, reif, 500 g, 1 kg', Kühlregal: 'Bio, klein, groß', Vorrat: 'Bio, klein, groß, Vorratspackung', Tiefkühl: 'vegan, klein, groß', Getränke: 'Flasche, Dose, Kasten',
  Drogerie: 'ohne Duft, Nachfüllpack, Großpackung', Haushalt: 'Nachfüllpack, Großpackung', Reise: 'Cedrik, Laura', '': 'klein, groß, Packung',
});

/** Kennung eines Artikels: Schreibweisen wie „Müsli“ und „Muesli “ fallen zusammen. */
export function normalisiere(name) {
  return String(name).toLowerCase().normalize('NFC')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const KATALOG = Object.entries(LISTE).flatMap(([kategorie, text]) =>
  text.split(';').flatMap((gruppe) => {
    const [, symbol, namen] = /^\s*(\S+)\s+([\s\S]+)$/.exec(gruppe);
    return namen.split(',').map((roh) => {
      const [name, laden] = roh.trim().split('@');
      return { name, kategorie, symbol, stammladen: laden || STARTLADEN[kategorie] || 'lidl' };
    });
  }));

const nachId = new Map(KATALOG.map((a) => [normalisiere(a.name), a]));
/** Einzahl und Mehrzahl auf einen Stamm bringen: Zahnbürste/Zahnbürsten, Taschentuch/Taschentücher. */
const stamm = (id) => id.replace(/(en|er|n|e|s)$/, '').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
const nachStamm = new Map([...nachId].reverse().map(([id, a]) => [stamm(id), a]).filter(([s]) => s.length >= 4));
const ausStamm = (id) => nachStamm.get(stamm(id)) || nachStamm.get(id);
const nachLaenge = [...nachId.entries()].sort((a, b) => b[0].length - a[0].length);

/** Erst der ganze Name (auch Einzahl), dann ein enthaltenes Wort. Mitten im Wort trifft nichts, damit „Preiselbeere“ kein „Eis“ wird. */
function treffer(name) {
  const id = normalisiere(name);
  let a = nachId.get(id) || ausStamm(id);
  if (!a && id) {
    const teil = nachLaenge.find(([k]) => `-${id}-`.includes(`-${k}-`)) || nachLaenge.find(([k]) => k.length >= 4 && id.endsWith(k));
    a = teil ? teil[1] : ausStamm(id.split('-').at(-1));
  }
  return a;
}

export function imKatalog(name) {
  const a = treffer(name);
  return a ? { kategorie: a.kategorie, symbol: a.symbol, stammladen: a.stammladen } : { kategorie: 'Sonstiges', symbol: '', stammladen: 'lidl' };
}

// „0,0“ und „2,5 l“ enthalten selbst ein Komma: getrennt wird nur an Komma plus Leerzeichen.
const DETAIL_TAFEL = new Map(DETAILS.flatMap(([namen, werte]) => namen.split(', ').map((n) => [n, werte.split(', ')])));
export function detailsVon(name, kategorie) {
  const a = treffer(name);
  return DETAIL_TAFEL.get(a?.name) || DETAIL_TAFEL.get(kategorie || a?.kategorie) || DETAIL_TAFEL.get('');
}

export function artVon(kategorie, stammladen) {
  if (DROGERIE.includes(kategorie)) return 'drogerie';
  if (kategorie === 'Sonstiges' && (stammladen === 'dm' || stammladen === 'rossmann')) return 'drogerie';
  return 'lebensmittel';
}

/** Zeichen für eine Liste, aus ihrem Namen geraten. */
const LISTENZEICHEN = [[/zuhause|daheim/i, '🏠'], [/baumarkt|werkzeug|garten/i, '🔨'], [/asia/i, '🥢'], [/ikea|möbel|wohnung/i, '🪑'], [/hochzeit|feier|party|geburtstag/i, '🎉'], [/stadt/i, '🛍️'],
  [/urlaub|strand|meer/i, '🏖️'], [/japan/i, '🗾'], [/reise|koffer|italien|spanien|frankreich|camping/i, '🧳'], [/technik|elektro/i, '🔌'], [/apotheke/i, '💊'], [/geschenk|weihnacht/i, '🎁']];
export const listenZeichen = (name) => LISTENZEICHEN.find(([muster]) => muster.test(name))?.[1] || '';

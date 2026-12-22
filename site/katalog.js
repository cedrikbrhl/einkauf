// Einkauf: mitgelieferte Artikelliste. Bestimmt Kategorie, Symbol und Startladen neuer Artikel.
// „Möhren|Karotten“: ein Artikel mit dem Namen „Möhren“, „Karotten“ führt auch dorthin. Einzahl und Mehrzahl
// (Banane, Bananen) erkennt katalogId() von selbst; „Apfel“ und „Gurken“ stehen nur dabei, damit auch „Apfel rot“ trifft.
// „Tempeh@rewe“: Startladen, wo er von dem der Kategorie abweicht. Lidl ist der Grundbedarf, REWE das Besondere.
// Das Zeichen soll den Artikel zeigen, nicht einen anderen: Fehlt ein passendes Emoji, steht „bild:…“ für ein eigenes aus bilder.js.
const LISTE = {
  'Obst und Gemüse': `🍎 Äpfel|Apfel; 🍐 Birnen; 🍌 Bananen; 🍊 Orangen, Mandarinen, Clementinen; 🍋 Zitronen; 🍋‍🟩 Limetten; 🍇 Trauben|Weintrauben;
    🍓 Erdbeeren; 🫐 Heidelbeeren|Blaubeeren; bild:himbeere Himbeeren; bild:brombeere Brombeeren; 🍒 Kirschen; 🍑 Pfirsiche, Nektarinen, Aprikosen; bild:pflaume Pflaumen; 🥝 Kiwi; 🥭 Mango; 🍍 Ananas; 🍈 Melone; 🍉 Wassermelone;
    🥑 Avocado; 🍅 Tomaten, Cherrytomaten; 🥒 Gurke|Gurken|Salatgurke; bild:zucchini Zucchini; 🫑 Paprika; 🌶️ Chili, Peperoni; 🥕 Möhren|Karotten|Mohrrüben; 🥔 Kartoffeln; 🍠 Süßkartoffeln; 🫜 Rote Bete|Rote Beete; bild:radieschen Radieschen;
    🥦 Brokkoli; bild:blumenkohl Blumenkohl; 🥬 Salat, Kopfsalat, Eisbergsalat, Feldsalat, Rucola, Spinat, Mangold@rewe, Grünkohl; bild:weisskohl Weißkohl; bild:rotkohl Rotkohl; bild:weisskohl Spitzkohl@rewe; bild:wirsing Wirsing@rewe; 🥬 Chinakohl@rewe, Pak Choi@rewe; bild:rosenkohl Rosenkohl@rewe; bild:kohlrabi Kohlrabi; bild:lauch Lauch|Porree; bild:stangensellerie Stangensellerie@rewe; bild:sellerie Sellerie|Knollensellerie; bild:fenchel Fenchel@rewe; bild:spargel Spargel;
    🧅 Zwiebeln, Rote Zwiebeln, Schalotten@rewe; bild:fruehlingszwiebel Frühlingszwiebeln|Lauchzwiebeln; 🧄 Knoblauch; 🫚 Ingwer; 🍆 Aubergine; bild:kuerbis Kürbis, Hokkaido@rewe; 🍄‍🟫 Champignons, Pilze, Kräuterseitlinge@rewe, Shiitake@rewe; 🌽 Mais|Maiskolben;
    🫛 Erbsen, Zuckerschoten@rewe, Edamame@rewe; bild:bohnen Grüne Bohnen; 🌿 Basilikum, Petersilie, Schnittlauch, Koriander@rewe, Minze@rewe, Rosmarin@rewe, Thymian@rewe, Dill@rewe; 🌾 Zitronengras@rewe; 🌱 Sprossen@rewe, Kresse@rewe`,
  Brot: `🍞 Brot, Toast|Toastbrot, Knäckebrot, Pumpernickel@rewe; 🥖 Baguette; bild:broetchen Brötchen|Semmeln; 🥯 Bagels@rewe; 🍔 Burger Buns|Burgerbrötchen|Hamburgerbrötchen@rewe; 🥨 Laugengebäck, Brezeln|Laugenbrezeln; 🫓 Wraps, Fladenbrot@rewe, Naan@rewe, Pita@rewe; 🥐 Croissants; 🍰 Kuchen`,
  Kühlregal: `🥛 Sojamilch|Sojadrink, Hafermilch|Haferdrink, Mandelmilch|Mandeldrink, Milch, Pflanzendrink|Pflanzenmilch; bild:hummus Hummus; bild:becher Sojajoghurt, Joghurt, Skyr, Frischkäse; 🫙 Aufstrich; 🍮 Pudding; 🥑 Guacamole; 🧆 Falafel; 🧈 Margarine, Butter; 🧀 Veganer Käse, Käse, Feta, Mozzarella, Parmesan; bild:raeuchertofu Räuchertofu; bild:tofu Tofu; bild:raeuchertofu Tempeh@rewe; bild:tofu Seidentofu@rewe; 🥬 Kimchi@rewe;
    🌭 Vegane Würstchen, Würstchen; bild:aufschnitt Veganer Aufschnitt, Aufschnitt; bild:salami Salami; 🍔 Burger Patties|Veggie Burger; 🥩 Veganes Hack, Seitan@rewe, Schnitzel, Filet; 🍝 Gnocchi, Frische Pasta, Tortellini; 🥧 Blätterteig; 🍕 Pizzateig, Flammkuchenteig@rewe; 🥛 Sojasahne, Hafersahne, Kochcreme@rewe, Sahne; 🥚 Eier|Ei`,
  Vorrat: `🍝 Nudeln, Spaghetti, Penne, Lasagneplatten; 🍜 Udon@rewe, Ramen@rewe, Reisnudeln@rewe, Mie-Nudeln@rewe, Glasnudeln@rewe; 🍚 Reis, Basmatireis, Risottoreis@rewe; 🌾 Couscous, Bulgur, Quinoa, Hirse@rewe; 🌽 Polenta@rewe; 🫓 Reispapier@rewe;
    🥣 Haferflocken, Müsli, Granola, Cornflakes, Grieß; 🫘 Kichererbsen, Linsen, Rote Linsen, Kidneybohnen, Schwarze Bohnen@rewe, Weiße Bohnen@rewe, Mungbohnen@rewe, Sojaschnetzel@rewe;
    🥫 Passierte Tomaten|Passata, Gehackte Tomaten|Dosentomaten|Stückige Tomaten, Tomatenmark, Tomatensoße; 🥥 Kokosmilch, Kokosöl, Kokosraspeln|Kokosflocken; 🌽 Dosenmais; 🫙 Pesto, Ajvar; 🍅 Getrocknete Tomaten; bild:ketchup Ketchup, Barbecuesoße; 🫒 Oliven, Olivenöl, Kapern@rewe; 🌻 Sonnenblumenöl, Sonnenblumenkerne; bild:oel Rapsöl, Öl, Sesamöl@rewe; bild:kuerbis Kürbiskerne; bild:essig Essig, Balsamico, Sojasoße, Ketjap Manis@rewe; 🍶 Reisessig@rewe, Mirin@rewe; 🫙 Misopaste@rewe; bild:scharf Sriracha@rewe; 🌶️ Sambal Oelek@rewe, Gochujang@rewe, Chiliflocken;
    🥒 Gewürzgurken|Essiggurken|Saure Gurken; bild:weisskohl Sauerkraut; 🧂 Salz, Pfeffer, Gewürze, Paprikapulver, Kreuzkümmel|Cumin@rewe, Kurkuma@rewe, Zimt, Kala Namak@rewe, Hefeflocken@dm; 🌿 Oregano; 🍛 Curry, Currypaste@rewe; 🍲 Gemüsebrühe; 🌾 Mehl, Speisestärke|Maisstärke; 🍞 Paniermehl|Semmelbrösel, Panko@rewe; bild:zucker Zucker, Puderzucker, Vanillezucker; 🧁 Backpulver, Hefe, Natron; 🍯 Agavendicksaft@rewe, Honig; 🍁 Ahornsirup; 🍓 Marmelade; 🍎 Apfelmus; bild:senf Senf; bild:mayo Mayo|Mayonnaise;
    🥜 Erdnussmus|Erdnussbutter, Mandelmus@rewe, Tahini@rewe, Nüsse, Cashews, Mandeln, Pistazien, Erdnüsse; 🌰 Walnüsse, Haselnüsse; 🍇 Rosinen, Trockenfrüchte; 🌴 Datteln@dm; 🌱 Chiasamen, Leinsamen, Sesam;
    🍫 Schokolade, Nussnougatcreme|Schokocreme|Nutella, Kakao, Müsliriegel; 🍪 Kekse; 🍞 Zwieback; 🍬 Gummibärchen, Bonbons, Kaugummi; 🥔 Chips|Kartoffelchips; 🌮 Nachos|Tortillachips; 🥨 Salzstangen; 🍿 Popcorn; 🍘 Reiswaffeln, Cracker; 🧅 Röstzwiebeln@rewe; 🍙 Nori@rewe; 🍣 Sushireis@rewe`,
  Tiefkühl: `🍨 Eis|Eiscreme|Speiseeis; 🥭 Mangoeis; 🍕 Pizza|Tiefkühlpizza; 🍟 Pommes; 🫛 TK-Erbsen|Tiefkühlerbsen; 🥦 TK-Gemüse|Tiefkühlgemüse; 🥬 TK-Spinat|Tiefkühlspinat; 🫐 TK-Beeren|Tiefkühlbeeren; 🧊 Eiswürfel; 🥟 Gyoza@rewe, Frühlingsrollen@rewe`,
  Getränke: `☕ Kaffee, Kaffeepads, Espresso, Kaffeebohnen; 🍵 Tee, Kräutertee, Grüntee; 💧 Wasser|Mineralwasser|Sprudel; 🧃 Saft, Orangensaft, Apfelsaft, Apfelschorle; 🥤 Cola, Limonade, Eistee, Spezi, Smoothie; 🧉 Mate|Club Mate; 🍺 Bier, Alkoholfreies Bier, Radler; 🍷 Wein, Rotwein; 🥂 Weißwein; 🍷 Alkoholfreier Wein@rewe; 🍾 Sekt; 🥃 Rum@rewe; 🍸 Gin@rewe`,
  Drogerie: `🪥 Zahnpasta, Zahnbürsten; 🦷 Zahnseide, Mundspülung, Elmex Gelee, Interdentalbürsten; 🧴 Shampoo, Duschgel, Spülung, Bodylotion, Handcreme, Gesichtscreme, Sonnencreme, Creme, Haargel, Haarcreme, Haarspray, Haarkur, Deo; 👁️ Kontaktlinsenmittel; 🧼 Seife|Handseife; 🌸 Parfüm; 🪒 Rasierklingen, Rasierer, Rasierschaum|Rasiergel;
    🧻 Taschentücher; ☁️ Wattepads, Wattestäbchen, Abschminktücher; 🩸 Tampons, Binden, Slipeinlagen; 🩹 Pflaster; 💊 Vitamin B12, Vitamin D, Vitamine, Kopfschmerztabletten, Magnesium; 🩷 Kondome; 💄 Make-up, Mascara, Lippenstift; 💋 Lippenpflege; 💅 Nagellack, Nagellackentferner; ✂️ Nagelschere`,
  Haushalt: `🧻 Toilettenpapier|Klopapier|WC-Papier, Küchenrolle|Küchenpapier, Servietten; 🗑️ Müllbeutel|Mülltüten, Biobeutel; 🧽 Schwämme, Putzlappen, Spültücher; 🧴 Spülmittel, Allzweckreiniger, Reiniger, Entkalker; 🛁 Badreiniger; 🪟 Glasreiniger; 🚽 WC-Reiniger; 🍋 Zitronensäure; 🧤 Gummihandschuhe|Putzhandschuhe; 🧺 Waschmittel, Ariel Pods, Weichspüler, Fleckenentferner; 🍽️ Spülmaschinentabs|Geschirrspültabs, Klarspüler, Spülmaschinensalz;
    bild:folie Backpapier, Alufolie, Frischhaltefolie; 🧊 Gefrierbeutel; 🕯️ Kerzen, Teelichter; 🔋 Batterien; ☕ Kaffeefilter; 💧 Brita Filter; 🧹 Staubsaugerbeutel; 🔥 Streichhölzer`,
  Baumarkt: `🔩 Schrauben, Dübel, Nägel; 🪝 Haken; 🎨 Wandfarbe, Holzlack; 🖌️ Pinsel, Farbrolle, Abdeckfolie; bild:klebeband Malerkrepp; 🪛 Schraubendreher, Bohrer; 🔨 Hammer; 🧱 Fliesenkleber, Silikon, Spachtelmasse; 🪵 Holzleiste, Holzplatte;
    💡 Glühbirnen|LED-Lampe|Glühlampen; 🪴 Blumenerde, Blumentopf, Dünger; 📏 Zollstock; 🔒 Vorhängeschloss; bild:klebeband Klebeband; 🧴 Sekundenkleber`,
  Elektronik: `🔌 Ladekabel, Netzteil, Verlängerungskabel, Mehrfachsteckdose, HDMI-Kabel; 🎧 Kopfhörer; 🖨️ Druckerpatronen; 📄 Druckerpapier; 💾 USB-Stick, Speicherkarte; 🖱️ Computermaus; ⌨️ Tastatur; 🔋 Akkus, Powerbank; 📱 Handyhülle, Displayschutz`,
  Reise: `🛂 Reisepass; 🪪 Personalausweis; 🎫 Tickets; 👙 Badesachen; 🏖️ Strandtuch; 🕶️ Sonnenbrille; 👒 Sonnenhut; 🔌 Ladegerät, Reiseadapter; 🧳 Koffer; 🎒 Rucksack; 👕 T-Shirts; 🧦 Socken; 🩲 Unterwäsche; 🩳 Kurze Hosen; 🧥 Regenjacke; 🥾 Wanderschuhe; 👝 Kulturbeutel; 💊 Reiseapotheke; 📖 Buch; 📷 Kamera`,
  Sonstiges: `💐 Blumen; 📁 Ordner@andere; ✏️ Stifte@andere; 📓 Schreibblock@andere; 🎁 Geschenkpapier@dm; 💌 Karte@dm; 📰 Zeitung@rewe`,
};

/** Reihenfolge der Kategorien innerhalb eines Ladens. */
export const KATEGORIEN = Object.keys(LISTE);
export const KATEGORIEZEICHEN = { 'Obst und Gemüse': '🥕', Brot: '🥖', Kühlregal: '🧀', Vorrat: '🥫', Tiefkühl: '🧊', Getränke: '🧃', Drogerie: '🧴', Haushalt: '🧽', Baumarkt: '🔨', Elektronik: '🔌', Reise: '🧳', Sonstiges: '📦' };
const DROGERIE = ['Drogerie', 'Haushalt'];
const STARTLADEN = { Drogerie: 'dm', Haushalt: 'dm', Baumarkt: 'baumarkt', Elektronik: 'elektronik', Reise: 'egal' };

/** Details zum Antippen im Artikelblatt. Schlüssel: Namen aus der Artikelliste oder eine Kategorie. */
const DETAILS = Object.entries({
  'Bier, Alkoholfreies Bier, Radler': 'alkoholfrei, 0,0, Pils, Kölsch, Weizen, Helles, naturtrüb, Sixpack, Kasten',
  'Wein, Rotwein, Weißwein, Alkoholfreier Wein, Sekt': 'alkoholfrei, rot, weiß, rosé, trocken, halbtrocken',
  'Wasser': 'still, medium, spritzig, Kasten, Sixpack',
  'Kaffee, Kaffeebohnen, Espresso, Kaffeepads': 'ganze Bohnen, gemahlen, entkoffeiniert, mild, kräftig',
  'Tee, Kräutertee, Grüntee': 'Pfefferminze, Kamille, Ingwer, Rooibos, lose, Beutel',
  'Saft, Orangensaft, Apfelsaft': 'Direktsaft, naturtrüb, ohne Fruchtfleisch',
  'Sojamilch, Hafermilch, Mandelmilch, Milch, Pflanzendrink': 'Bio, ungesüßt, Barista, Vanille, Calcium, Karton',
  'Joghurt, Sojajoghurt, Skyr': 'natur, Vanille, ungesüßt, großer Becher',
  'Hummus, Aufstrich': 'natur, Kräuter, scharf, Rote Bete',
  'Käse, Veganer Käse, Feta': 'Scheiben, gerieben, Block, Pizza',
  'Tofu, Räuchertofu, Tempeh': 'natur, Mandel-Nuss, Basilikum, Bio',
  'Brot, Toast, Brötchen': 'Vollkorn, geschnitten, Dinkel, Roggen, zum Aufbacken',
  'Nudeln, Spaghetti, Penne': 'Vollkorn, Linsen, Dinkel, 500 g',
  'Reis, Basmatireis': 'Vollkorn, Basmati, Jasmin, Kochbeutel',
  'Kartoffeln': 'festkochend, mehlig, Drillinge, Bio, 2 kg',
  'Tomaten, Cherrytomaten': 'Rispen, Cherry, Bio',
  'Äpfel': 'süß, säuerlich, Bio, 1 kg',
  'Paprika': 'rot, gelb, grün, Mix, Bio',
  'Schokolade': 'zartbitter, vegan, Nuss, zum Backen',
  'Haferflocken': 'zart, kernig, Bio',
  'Müsli, Granola': 'Schoko, Früchte, ohne Zucker',
  'Batterien, Akkus': 'AA, AAA, 9V, CR2032',
  'Müllbeutel, Biobeutel': '10 l, 20 l, 35 l, 60 l',
  'Waschmittel': 'Color, Vollwaschmittel, Feinwäsche, flüssig, Pulver',
  'Toilettenpapier, Küchenrolle, Taschentücher': 'Recycling, 3-lagig, 4-lagig, Großpackung',
  'Zahnpasta': 'mit Fluorid, sensitiv, Kinder',
  'Zahnbürsten': 'weich, mittel, Aufsteckbürsten, Bambus',
  'Shampoo, Duschgel, Spülung': 'fest, ohne Duft, Nachfüllpack',
  'Glühbirnen': 'E27, E14, GU10, warmweiß, dimmbar',
  'Ladekabel': 'USB-C, Lightning, 1 m, 2 m',
  'Wandfarbe': 'weiß, matt, 2,5 l, 10 l',
  'Obst und Gemüse': 'Bio, reif, 500 g, 1 kg', Kühlregal: 'Bio, klein, groß', Vorrat: 'Bio, klein, groß, Vorratspackung', Tiefkühl: 'vegan, klein, groß', Getränke: 'Flasche, Dose, Kasten',
  Drogerie: 'ohne Duft, Nachfüllpack, Großpackung', Haushalt: 'Nachfüllpack, Großpackung', Reise: 'Cedrik, Laura', '': 'klein, groß, Packung',
});

/** Kennung eines Artikels: Schreibweisen wie „Müsli“ und „Muesli “ fallen zusammen. */
export function normalisiere(name) {
  const text = String(name).toLowerCase().normalize('NFC');
  return kennung(text) || (text.match(/[\p{L}\p{N}]+/gu) || []).join('-'); // ganz in anderer Schrift: „김치“ bleibt, wie es ist
}
const kennung = (text) => text
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const KATALOG = Object.entries(LISTE).flatMap(([kategorie, text]) =>
  text.split(';').flatMap((gruppe) => {
    const [, symbol, namen] = /^\s*(\S+)\s+([\s\S]+)$/.exec(gruppe);
    return namen.split(',').map((roh) => {
      const [namenteil, laden] = roh.trim().split('@');
      const [name, ...auch] = namenteil.split('|');
      return { name, auch, kategorie, symbol, stammladen: laden || STARTLADEN[kategorie] || 'lidl' };
    });
  }));

const nachId = new Map(KATALOG.flatMap((a) => [a.name, ...a.auch].map((n) => [normalisiere(n), a])));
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

const ohneUmlaut = (id) => id.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
/** Nur Einzahl und Mehrzahl desselben Wortes: Banane/Bananen, Taschentuch/Taschentücher, aber nicht Schrauber/Schrauben oder Ei/Eis. */
export function gleichesWort(a, b) {
  const [kurz, lang] = [ohneUmlaut(a), ohneUmlaut(b)].sort((x, y) => x.length - y.length);
  return kurz.length >= 4 && lang.startsWith(kurz) && ['', 'n', 'en', 'e', 'er', 's'].includes(lang.slice(kurz.length));
}

/** Der Artikel der Liste, der genau so heißt: Hauptname, anderer Name oder Einzahl/Mehrzahl davon. Sonst null. */
export function katalogArtikel(name) {
  const id = normalisiere(name);
  return nachId.get(id) || [...nachId].find(([k]) => gleichesWort(k, id))?.[1] || null;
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
  if (kategorie === 'Baumarkt' || kategorie === 'Elektronik') return kategorie.toLowerCase();
  if (kategorie === 'Sonstiges' && (stammladen === 'dm' || stammladen === 'rossmann')) return 'drogerie';
  return 'lebensmittel';
}

/** Zeichen für eine Liste, aus ihrem Namen geraten. */
const LISTENZEICHEN = [[/zuhause|daheim/i, '🏠'], [/baumarkt|werkzeug|garten/i, '🔨'], [/asia/i, '🥢'], [/ikea|möbel|wohnung/i, '🪑'], [/hochzeit|feier|party|geburtstag/i, '🎉'], [/stadt/i, '🛍️'],
  [/urlaub|strand|meer/i, '🏖️'], [/japan/i, '🗾'], [/reise|koffer|italien|spanien|frankreich|camping/i, '🧳'], [/technik|elektro/i, '🔌'], [/apotheke/i, '💊'], [/geschenk|weihnacht/i, '🎁']];
/** Zur Auswahl für eine Liste: erst die, die auch von selbst kommen, dann ein paar für Feste, Reisen und zu Hause. */
export const LISTENSYMBOLE = [...new Set(['🏠', ...LISTENZEICHEN.map(([, z]) => z), ...'🛒 🎁 🎂 🎄 🐣 🎃 🍽️ 🥂 🍕 ⛺ 🏔️ ✈️ 🚗 🧳 🐶 🐱 👶 🌱 💊 📦 🎨 📷 ❤️ ⭐'.split(' ')])];
export const listenZeichen = (name) => LISTENZEICHEN.find(([muster]) => muster.test(name))?.[1] || '';

/** Symbole zur Auswahl, nach Kategorie: die der Artikelliste und ein paar, die dort fehlen. */
const WEITERE = { 'Obst und Gemüse': '🥗', Brot: '🧇 🥞 🧁 🍩', Kühlregal: '🐟 🦐 🍗 🥓 🍣 🥟', Vorrat: '🥘 🍲 🍛 🍮 🍭 🥫 🫙', Tiefkühl: '🍧', Getränke: '🍹 🍸 🍾 🧋', Drogerie: '🍼 👶 🧷 💈', Haushalt: '🪣 🧤 🐱 🐶 🐟', Baumarkt: '🔧 🪚 🪜 🧰', Elektronik: '💻 📺 ⏰', Reise: '✈️ 🚗 🏕️', Sonstiges: '🧸 🎈 🎉 🎂 🪑 🛏️ 🖼️ 👗 👟 ⚽ ✉️ 🛒 ❤️ ⭐' };
export const SYMBOLE = Object.fromEntries(KATEGORIEN.map((k) => [k, [...new Set([...KATALOG.filter((a) => a.kategorie === k).map((a) => a.symbol), ...WEITERE[k].split(' ')])]]));

/** Das erste Emoji aus einer Eingabe, sonst ''. */
export function emojiAus(text) {
  const teile = [...new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(String(text))].map((t) => t.segment);
  return teile.find((t) => /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|\u20e3/u.test(t)) || '';
}

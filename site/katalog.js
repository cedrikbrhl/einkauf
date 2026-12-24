// Einkauf: mitgelieferte Artikelliste. Bestimmt Kategorie, Symbol und Startladen neuer Artikel.
// „Möhren|Karotten“: ein Artikel mit dem Namen „Möhren“, „Karotten“ führt auch dorthin. Einzahl und Mehrzahl
// (Banane, Bananen) erkennt katalogId() von selbst; „Apfel“ und „Gurken“ stehen nur dabei, damit auch „Apfel rot“ trifft.
// „Tempeh@rewe“: Startladen, wo er von dem der Kategorie abweicht. Lidl ist der Grundbedarf, REWE das Besondere.
// Das Zeichen soll den Artikel zeigen, nicht einen anderen: Fehlt ein passendes Emoji, steht „bild:…“ für ein eigenes aus bilder.js.
const LISTE = {
  'Obst und Gemüse': `🍎 Äpfel|Apfel; 🍐 Birnen; 🍌 Bananen; bild:orangenhalb Orangen; bild:mandarine Mandarinen; bild:clementine Clementinen; 🍋 Zitronen; 🍋‍🟩 Limetten; 🍇 Trauben|Weintrauben; 🍓 Erdbeeren;
    🫐 Heidelbeeren|Blaubeeren; bild:himbeere Himbeeren; bild:brombeere Brombeeren; 🍒 Kirschen; 🍑 Pfirsiche; bild:nektarine Nektarinen; bild:aprikose Aprikosen; bild:pflaume Pflaumen; 🥝 Kiwi;
    🥭 Mango; 🍍 Ananas; 🍈 Melone; 🍉 Wassermelone; 🥑 Avocado; 🍅 Tomaten; bild:cherrytomaten Cherrytomaten; 🥒 Gurke|Gurken|Salatgurke; bild:zucchini Zucchini; 🫑 Paprika; 🌶️ Chili;
    bild:peperoni Peperoni; 🥕 Möhren|Karotten|Mohrrüben; 🥔 Kartoffeln; 🍠 Süßkartoffeln; bild:rotebete Rote Bete|Rote Beete; bild:radieschen Radieschen; 🥦 Brokkoli;
    bild:blumenkohl Blumenkohl; 🥬 Salat, Kopfsalat; bild:eisbergsalat Eisbergsalat; bild:feldsalat Feldsalat; bild:rucola Rucola; bild:spinat Spinat; bild:mangold Mangold@rewe;
    bild:gruenkohl Grünkohl; bild:weisskohl Weißkohl; bild:rotkohl Rotkohl; bild:spitzkohl Spitzkohl@rewe; bild:wirsing Wirsing@rewe; bild:chinakohl Chinakohl@rewe; bild:pakchoi Pak Choi@rewe;
    bild:rosenkohl Rosenkohl@rewe; bild:kohlrabi Kohlrabi; bild:lauch Lauch|Porree; bild:stangensellerie Stangensellerie@rewe; bild:sellerie Sellerie|Knollensellerie; bild:fenchel Fenchel@rewe;
    bild:spargel Spargel; 🧅 Zwiebeln; bild:rotezwiebel Rote Zwiebeln; bild:schalotte Schalotten@rewe; bild:fruehlingszwiebel Frühlingszwiebeln|Lauchzwiebeln; 🧄 Knoblauch; 🫚 Ingwer;
    🍆 Aubergine; bild:kuerbis Kürbis; bild:hokkaido Hokkaido@rewe; bild:champignon Champignons; bild:pilze Pilze; bild:kraeuterseitling Kräuterseitlinge@rewe; bild:shiitake Shiitake@rewe;
    🌽 Mais|Maiskolben; 🫛 Erbsen; bild:zuckerschoten Zuckerschoten@rewe; bild:edamame Edamame@rewe; bild:bohnen Grüne Bohnen; bild:basilikum Basilikum; bild:petersilie Petersilie;
    bild:schnittlauch Schnittlauch; bild:koriander Koriander@rewe; bild:minze Minze@rewe; bild:rosmarin Rosmarin@rewe; bild:thymian Thymian@rewe; bild:dill Dill@rewe;
    bild:zitronengras Zitronengras@rewe; bild:sprossen Sprossen@rewe; 🌱 Kresse@rewe`,
  Brot: `bild:brotlaib Brot; 🍞 Toast|Toastbrot; bild:knaeckebrot Knäckebrot; bild:pumpernickel Pumpernickel@rewe; 🥖 Baguette; bild:broetchen Brötchen|Semmeln; 🥯 Bagels@rewe;
    bild:buns Burger Buns|Burgerbrötchen|Hamburgerbrötchen@rewe; 🥨 Laugengebäck, Brezeln|Laugenbrezeln; bild:wraps Wraps; bild:fladenbrot Fladenbrot@rewe; bild:naan Naan@rewe;
    bild:pita Pita@rewe; 🥐 Croissants; 🍰 Kuchen`,
  Kühlregal: `bild:sojamilch Sojamilch|Sojadrink; bild:hafermilch Hafermilch|Haferdrink; bild:mandelmilch Mandelmilch|Mandeldrink; 🥛 Milch; bild:pflanzendrink Pflanzendrink|Pflanzenmilch;
    bild:hummus Hummus; bild:sojajoghurt Sojajoghurt; bild:joghurt Joghurt; bild:skyr Skyr; bild:frischkaese Frischkäse; bild:aufstrich Aufstrich; 🍮 Pudding; bild:guacamole Guacamole; 🧆 Falafel;
    bild:margarine Margarine; 🧈 Butter; bild:kaesevegan Veganer Käse; 🧀 Käse; bild:feta Feta; bild:mozzarella Mozzarella; bild:parmesan Parmesan; bild:raeuchertofu Räuchertofu; bild:tofu Tofu;
    bild:tempeh Tempeh@rewe; bild:seidentofu Seidentofu@rewe; bild:kimchi Kimchi@rewe; bild:wuerstchenvegan Vegane Würstchen; bild:wuerstchen Würstchen; bild:aufschnittvegan Veganer Aufschnitt;
    bild:aufschnitt Aufschnitt; bild:salami Salami; bild:patty Burger Patties|Veggie Burger; bild:hack Veganes Hack; bild:seitan Seitan@rewe; bild:schnitzel Schnitzel; 🥩 Filet;
    bild:gnocchi Gnocchi; bild:frischepasta Frische Pasta; bild:tortellini Tortellini; bild:blaetterteig Blätterteig; bild:pizzateig Pizzateig; bild:flammkuchenteig Flammkuchenteig@rewe;
    bild:sojasahne Sojasahne; bild:hafersahne Hafersahne; bild:kochcreme Kochcreme@rewe; bild:sahne Sahne; 🥚 Eier|Ei`,
  Vorrat: `bild:nudeln Nudeln; bild:spaghetti Spaghetti; bild:penne Penne; bild:lasagneplatten Lasagneplatten; bild:udon Udon@rewe; 🍜 Ramen@rewe; bild:reisnudeln Reisnudeln@rewe; bild:mienudeln Mie-Nudeln@rewe;
    bild:glasnudeln Glasnudeln@rewe; 🍚 Reis; bild:basmati Basmatireis; bild:risottoreis Risottoreis@rewe; bild:couscous Couscous; bild:bulgur Bulgur; bild:quinoa Quinoa; bild:hirse Hirse@rewe;
    bild:polenta Polenta@rewe; bild:reispapier Reispapier@rewe; bild:haferflocken Haferflocken; bild:muesli Müsli; bild:granola Granola; bild:cornflakes Cornflakes; bild:griess Grieß;
    bild:kichererbsen Kichererbsen; bild:linsen Linsen; bild:rotelinsen Rote Linsen; 🫘 Kidneybohnen; bild:schwarzebohnen Schwarze Bohnen@rewe; bild:weissebohnen Weiße Bohnen@rewe;
    bild:mungbohnen Mungbohnen@rewe; bild:sojaschnetzel Sojaschnetzel@rewe; bild:passata Passierte Tomaten|Passata; bild:gehacktetomaten Gehackte Tomaten|Dosentomaten|Stückige Tomaten;
    bild:tomatenmark Tomatenmark; bild:tomatensosse Tomatensoße; bild:kokosmilch Kokosmilch; bild:kokosoel Kokosöl; bild:kokosraspeln Kokosraspeln|Kokosflocken; bild:dosenmais Dosenmais;
    bild:pesto Pesto; bild:ajvar Ajvar; bild:trockentomaten Getrocknete Tomaten; bild:ketchup Ketchup; bild:bbq Barbecuesoße; 🫒 Oliven; bild:olivenoel Olivenöl; bild:kapern Kapern@rewe;
    bild:sonnenblumenoel Sonnenblumenöl; bild:sonnenblumenkerne Sonnenblumenkerne; bild:rapsoel Rapsöl; bild:oel Öl; bild:sesamoel Sesamöl@rewe; bild:kuerbiskerne Kürbiskerne; bild:essig Essig;
    bild:balsamico Balsamico; bild:sojasosse Sojasoße; bild:ketjap Ketjap Manis@rewe; bild:reisessig Reisessig@rewe; bild:mirin Mirin@rewe; bild:misopaste Misopaste@rewe;
    bild:scharf Sriracha@rewe; bild:sambal Sambal Oelek@rewe; bild:gochujang Gochujang@rewe; bild:chiliflocken Chiliflocken; bild:gewuerzgurken Gewürzgurken|Essiggurken|Saure Gurken;
    bild:sauerkraut Sauerkraut; 🧂 Salz; bild:pfeffer Pfeffer; bild:gewuerze Gewürze; bild:paprikapulver Paprikapulver; bild:kreuzkuemmel Kreuzkümmel|Cumin@rewe; bild:kurkuma Kurkuma@rewe;
    bild:zimt Zimt; bild:kalanamak Kala Namak@rewe; bild:hefeflocken Hefeflocken@dm; bild:oregano Oregano; bild:currypulver Curry; bild:currypaste Currypaste@rewe;
    bild:gemuesebruehe Gemüsebrühe; bild:mehl Mehl; bild:staerke Speisestärke|Maisstärke; bild:paniermehl Paniermehl|Semmelbrösel; bild:panko Panko@rewe; bild:zucker Zucker;
    bild:puderzucker Puderzucker; bild:vanillezucker Vanillezucker; bild:backpulver Backpulver; bild:hefe Hefe; bild:natron Natron; bild:agavendicksaft Agavendicksaft@rewe; 🍯 Honig;
    bild:ahornsirup Ahornsirup; bild:marmelade Marmelade; bild:apfelmus Apfelmus; bild:senf Senf; bild:mayo Mayo|Mayonnaise; bild:erdnussmus Erdnussmus|Erdnussbutter;
    bild:mandelmus Mandelmus@rewe; bild:tahini Tahini@rewe; bild:nuesse Nüsse; bild:cashews Cashews; bild:mandeln Mandeln; bild:pistazien Pistazien; 🥜 Erdnüsse; bild:walnuesse Walnüsse;
    bild:haselnuesse Haselnüsse; bild:rosinen Rosinen; bild:trockenfruechte Trockenfrüchte; bild:datteln Datteln@dm; bild:chiasamen Chiasamen; bild:leinsamen Leinsamen; bild:sesam Sesam;
    🍫 Schokolade; bild:nougatcreme Nussnougatcreme|Schokocreme|Nutella; bild:kakao Kakao; bild:muesliriegel Müsliriegel; 🍪 Kekse; bild:zwieback Zwieback; bild:gummibaerchen Gummibärchen;
    🍬 Bonbons; bild:kaugummi Kaugummi; bild:chips Chips|Kartoffelchips; bild:nachos Nachos|Tortillachips; bild:salzstangen Salzstangen; 🍿 Popcorn; bild:reiswaffeln Reiswaffeln;
    bild:cracker Cracker; bild:roestzwiebeln Röstzwiebeln@rewe; bild:nori Nori@rewe; bild:sushireis Sushireis@rewe`,
  Tiefkühl: `🍨 Eis|Eiscreme|Speiseeis; bild:mangoeis Mangoeis; 🍕 Pizza|Tiefkühlpizza; 🍟 Pommes; bild:tkerbsen TK-Erbsen|Tiefkühlerbsen; bild:tkgemuese TK-Gemüse|Tiefkühlgemüse;
    bild:tkspinat TK-Spinat|Tiefkühlspinat; bild:tkbeeren TK-Beeren|Tiefkühlbeeren; 🧊 Eiswürfel; 🥟 Gyoza@rewe; bild:fruehlingsrollen Frühlingsrollen@rewe`,
  Getränke: `bild:kaffeepackung Kaffee; bild:kaffeepads Kaffeepads; bild:espresso Espresso; bild:kaffeebohnen Kaffeebohnen; bild:teebeutel Tee; bild:kraeutertee Kräutertee; 🍵 Grüntee;
    bild:wasser Wasser|Mineralwasser|Sprudel; 🧃 Saft; bild:orangensaft Orangensaft; bild:apfelsaft Apfelsaft; bild:apfelschorle Apfelschorle; bild:cola Cola; bild:limonade Limonade;
    bild:eistee Eistee; bild:spezi Spezi; bild:smoothie Smoothie; 🧉 Mate|Club Mate; 🍺 Bier; bild:bierflasche Alkoholfreies Bier; bild:radler Radler; bild:wein Wein; bild:rotwein Rotwein; bild:weisswein Weißwein;
    bild:wein00 Alkoholfreier Wein@rewe; 🍾 Sekt; bild:rum Rum@rewe; bild:gin Gin@rewe`,
  Drogerie: `bild:zahnpasta Zahnpasta; 🪥 Zahnbürsten; bild:zahnseide Zahnseide; bild:mundspuelung Mundspülung; bild:zahngel Elmex Gelee; bild:interdental Interdentalbürsten; bild:shampoo Shampoo;
    bild:duschgel Duschgel; bild:spuelung Spülung; 🧴 Bodylotion; bild:handcreme Handcreme; bild:gesichtscreme Gesichtscreme; bild:sonnencreme Sonnencreme; bild:cremedose Creme;
    bild:haargel Haargel; bild:haarcreme Haarcreme; bild:haarspray Haarspray; bild:haarkur Haarkur; bild:deo Deo; bild:linsenmittel Kontaktlinsenmittel; 🧼 Seife|Handseife; bild:parfum Parfüm;
    bild:rasierklingen Rasierklingen; 🪒 Rasierer; bild:rasierschaum Rasierschaum|Rasiergel; bild:taschentuecher Taschentücher; bild:wattepads Wattepads; bild:wattestaebchen Wattestäbchen;
    bild:feuchttuecher Abschminktücher; bild:tampon Tampons; bild:binde Binden; bild:slipeinlage Slipeinlagen; 🩹 Pflaster; bild:b12 Vitamin B12; bild:vitamind Vitamin D; bild:vitamine Vitamine;
    bild:tabletten Kopfschmerztabletten; bild:magnesium Magnesium; bild:kondom Kondome; bild:puder Make-up; bild:mascara Mascara; 💄 Lippenstift; bild:lippenpflege Lippenpflege; 💅 Nagellack;
    bild:nagellackentferner Nagellackentferner; bild:nagelschere Nagelschere`,
  Haushalt: `🧻 Toilettenpapier|Klopapier|WC-Papier; bild:kuechenrolle Küchenrolle|Küchenpapier; bild:servietten Servietten; bild:muellbeutel Müllbeutel|Mülltüten; bild:biobeutel Biobeutel; 🧽 Schwämme;
    bild:putzlappen Putzlappen; bild:spueltuecher Spültücher; bild:spuelmittel Spülmittel; bild:allzweck Allzweckreiniger; bild:reiniger Reiniger; bild:entkalker Entkalker;
    bild:badreiniger Badreiniger; bild:glasreiniger Glasreiniger; bild:wcreiniger WC-Reiniger; bild:zitronensaeure Zitronensäure; 🧤 Gummihandschuhe|Putzhandschuhe; bild:waschmittel Waschmittel;
    bild:pods Ariel Pods; bild:weichspueler Weichspüler; bild:fleckenentferner Fleckenentferner; bild:spueltabs Spülmaschinentabs|Geschirrspültabs; bild:klarspueler Klarspüler;
    bild:spuelsalz Spülmaschinensalz; bild:backpapier Backpapier; bild:folie Alufolie; bild:frischhaltefolie Frischhaltefolie; bild:gefrierbeutel Gefrierbeutel; 🕯️ Kerzen;
    bild:teelichter Teelichter; 🔋 Batterien; bild:kaffeefilter Kaffeefilter; bild:wasserfilter Brita Filter; bild:staubbeutel Staubsaugerbeutel; bild:streichhoelzer Streichhölzer`,
  Baumarkt: `🔩 Schrauben; bild:duebel Dübel; bild:naegel Nägel; 🪝 Haken; bild:wandfarbe Wandfarbe; bild:holzlack Holzlack; 🖌️ Pinsel; bild:farbrolle Farbrolle; bild:abdeckfolie Abdeckfolie;
    bild:klebeband Malerkrepp; 🪛 Schraubendreher; bild:bohrer Bohrer; 🔨 Hammer; bild:fliesenkleber Fliesenkleber; bild:silikon Silikon; bild:spachtel Spachtelmasse; bild:leiste Holzleiste;
    bild:holzplatte Holzplatte; 💡 Glühbirnen|LED-Lampe|Glühlampen; bild:blumenerde Blumenerde; bild:blumentopf Blumentopf; bild:duenger Dünger; bild:zollstock Zollstock; 🔒 Vorhängeschloss;
    bild:klebeband2 Klebeband; bild:sekundenkleber Sekundenkleber`,
  Elektronik: `bild:ladekabel Ladekabel; bild:netzteil Netzteil; bild:verlaengerung Verlängerungskabel; bild:steckdosenleiste Mehrfachsteckdose; bild:hdmi HDMI-Kabel; 🎧 Kopfhörer;
    bild:patronen Druckerpatronen; 📄 Druckerpapier; bild:usbstick USB-Stick; bild:sdkarte Speicherkarte; 🖱️ Computermaus; ⌨️ Tastatur; 🔋 Akkus; bild:powerbank Powerbank;
    bild:handyhuelle Handyhülle; bild:displayschutz Displayschutz`,
  Reise: `🛂 Reisepass; 🪪 Personalausweis; 🎫 Tickets; 👙 Badesachen; bild:strandtuch Strandtuch; 🕶️ Sonnenbrille; 👒 Sonnenhut; bild:netzteil Ladegerät; bild:reiseadapter Reiseadapter; 🧳 Koffer;
    🎒 Rucksack; 👕 T-Shirts; 🧦 Socken; 🩲 Unterwäsche; 🩳 Kurze Hosen; bild:regenjacke Regenjacke; 🥾 Wanderschuhe; 👝 Kulturbeutel; bild:reiseapotheke Reiseapotheke; 📖 Buch; 📷 Kamera`,
  Sonstiges: `💐 Blumen; 📁 Ordner@andere; ✏️ Stifte@andere; 📓 Schreibblock@andere; bild:geschenkpapier Geschenkpapier@dm; 💌 Karte@dm; 📰 Zeitung@rewe`,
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

/** `ladenArt`: die Art des Ladens, bei dem er steht. Sie hilft bei Artikeln, die die Liste nicht kennt. */
export function artVon(kategorie, ladenArt) {
  if (DROGERIE.includes(kategorie)) return 'drogerie';
  if (kategorie === 'Baumarkt' || kategorie === 'Elektronik') return kategorie.toLowerCase();
  if (kategorie === 'Sonstiges' && ladenArt === 'drogerie') return 'drogerie';
  return 'lebensmittel';
}

/** Zeichen für eine Liste, aus ihrem Namen geraten. */
const LISTENZEICHEN = [[/zuhause|daheim/i, '🏠'], [/baumarkt|werkzeug|garten/i, '🔨'], [/asia/i, '🥢'], [/ikea|möbel|wohnung/i, '🪑'], [/hochzeit|feier|party|geburtstag/i, '🎉'], [/stadt/i, '🛍️'],
  [/urlaub|strand|meer/i, '🏖️'], [/japan/i, '🗾'], [/reise|koffer|italien|spanien|frankreich|camping/i, '🧳'], [/technik|elektro/i, '🔌'], [/apotheke/i, '💊'], [/geschenk|weihnacht/i, '🎁']];
/** Zur Auswahl für eine Liste: erst die, die auch von selbst kommen, dann ein paar für Feste, Reisen und zu Hause. */
export const LISTENSYMBOLE = [...new Set(['🏠', ...LISTENZEICHEN.map(([, z]) => z), ...'🛒 🎁 🎂 🎄 🐣 🎃 🍽️ 🥂 🍕 ⛺ 🏔️ ✈️ 🚗 🧳 🐶 🐱 👶 🌱 💊 📦 🎨 📷 ❤️ ⭐'.split(' ')])];
export const listenZeichen = (name) => LISTENZEICHEN.find(([muster]) => muster.test(name))?.[1] || '';

/** Symbole zur Auswahl, nach Kategorie: die der Artikelliste und ein paar, die dort fehlen. */
const WEITERE = { 'Obst und Gemüse': '🥗', Brot: '🧇 🥞 🧁 🍩', Kühlregal: '🐟 🦐 🍗 🥓 🍣 🥟', Vorrat: '🥘 🍲 🍛 🍮 🍭 🥫 🫙', Tiefkühl: '🍧', Getränke: '🍷 🍹 🍸 🍾 🧋', Drogerie: '🍼 👶 🧷 💈', Haushalt: '🪣 🧤 🐱 🐶 🐟', Baumarkt: '🔧 🪚 🪜 🧰', Elektronik: '💻 📺 ⏰', Reise: '✈️ 🚗 🏕️', Sonstiges: '🧸 🎈 🎉 🎂 🪑 🛏️ 🖼️ 👗 👟 ⚽ ✉️ 🛒 ❤️ ⭐' };
export const SYMBOLE = Object.fromEntries(KATEGORIEN.map((k) => [k, [...new Set([...KATALOG.filter((a) => a.kategorie === k).map((a) => a.symbol), ...WEITERE[k].split(' ')])]]));
const NAMEN = new Map(KATALOG.toReversed().map((a) => [a.symbol, a.name]));
/** Wie ein eigenes Bild heißt, für die Vorlesefunktion. Emojis kennt das Gerät selbst. */
export const symbolName = (symbol) => (symbol.startsWith('bild:') ? NAMEN.get(symbol) || '' : '');

/** Das erste Emoji aus einer Eingabe, sonst ''. */
export function emojiAus(text) {
  const teile = [...new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(String(text))].map((t) => t.segment);
  return teile.find((t) => /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|\u20e3/u.test(t)) || '';
}

// Kauyo: mitgelieferte Artikelliste. Bestimmt Kategorie, Symbol und Startladen neuer Artikel.
// „Möhren|Karotten“: ein Artikel mit dem Namen „Möhren“, „Karotten“ führt auch dorthin. Einzahl und Mehrzahl
// (Banane, Bananen) erkennt katalogId() von selbst; „Apfel“ und „Gurken“ stehen nur dabei, damit auch „Apfel rot“ trifft.
// „Tempeh@rewe“: Startladen, wo er von dem der Kategorie abweicht. Lidl ist der Grundbedarf, REWE das Besondere.
// Das Zeichen soll den Artikel zeigen, nicht einen anderen: Fehlt ein passendes Emoji, steht „bild:…“ für ein eigenes aus zeichnungen/bilder.js.
import { verzeichnis, ohneFloskeln, kernwoerter, zusammensetzungen } from './finden.js';
import { zweck } from './zweck.js';
import { WOERTER, MARKEN, WEITERE_ARTIKEL } from './mehrwoerter.js';

const LISTE = {
  'Obst und Gemüse': `🍎 Äpfel|Apfel; 🍐 Birnen; 🍌 Bananen; bild:orangenhalb Orangen; bild:mandarine Mandarinen; bild:clementine Clementinen; 🍋 Zitronen; 🍋‍🟩 Limetten; 🍇 Trauben|Weintrauben; 🍓 Erdbeeren;
    🫐 Heidelbeeren|Blaubeeren, Beeren; bild:himbeere Himbeeren; bild:brombeere Brombeeren; 🍒 Kirschen; 🍑 Pfirsiche; bild:nektarine Nektarinen; bild:aprikose Aprikosen|Marillen; bild:pflaume Pflaumen,
    Zwetschgen|Zwetschken; bild:johannisbeere Johannisbeeren|Ribisel|Träuble; bild:stachelbeere Stachelbeeren@rewe; 🥝 Kiwi; 🥭 Mango; 🍍 Ananas; bild:granatapfel Granatapfel|Granatäpfel; bild:kaki Kaki;
    bild:feige Feigen@rewe; bild:papaya Papaya@rewe; bild:maracuja Maracuja|Passionsfrucht@rewe; bild:litschi Litschis@rewe; 🥥 Kokosnuss@rewe; bild:maronen Maronen|Esskastanien|Maroni@rewe;
    bild:grapefruit Grapefruit; bild:pomelo Pomelo; bild:quitte Quitten@rewe; bild:rhabarber Rhabarber; 🍈 Melone; 🍉 Wassermelone; 🥑 Avocado|Avokado; 🍅 Tomaten|Paradeiser; bild:cherrytomaten Cherrytomaten;
    🥒 Gurke|Gurken|Salatgurke; bild:zucchini Zucchini|Zuchini|Zuccini; 🫑 Paprika, Paprikamix, Spitzpaprika; 🌶️ Chili|Chilischoten; bild:peperoni Peperoni, Pimientos|Bratpaprika|Pimientos de Padrón@rewe;
    🥕 Möhren|Karotten|Mohrrüben|Gelbe Rüben|Rüebli; 🥔 Kartoffeln|Erdäpfel|Grumbeeren, Drillinge; 🍠 Süßkartoffeln; bild:rotebete Rote Bete|Rote Beete; bild:radieschen Radieschen; bild:rettich Rettich|Daikon;
    bild:meerrettich Meerrettich|Kren; bild:pastinake Pastinaken@rewe; bild:petersilienwurzel Petersilienwurzel@rewe; bild:steckruebe Steckrüben@rewe; bild:topinambur Topinambur@rewe;
    bild:schwarzwurzel Schwarzwurzeln@rewe; 🥦 Brokkoli|Broccoli, Brokkolini|Bimi@rewe; bild:blumenkohl Blumenkohl|Karfiol|Blumkohl; 🥬 Salat, Kopfsalat, Romanasalat|Romana|Salatherzen, Salatmischung|Salatmix, Lollo Rosso;
    bild:eisbergsalat Eisbergsalat; bild:feldsalat Feldsalat|Ackersalat|Rapunzelsalat|Vogerlsalat; bild:rucola Rucola|Ruccola|Rukola; bild:chicoree Chicorée; bild:radicchio Radicchio@rewe;
    bild:endivie Endiviensalat|Endivie; bild:spinat Spinat, Bärlauch@rewe; bild:mangold Mangold@rewe; bild:gruenkohl Grünkohl; bild:weisskohl Weißkohl|Weißkraut, Kohl; bild:rotkohl Rotkohl|Rotkraut|Blaukraut;
    bild:spitzkohl Spitzkohl@rewe; bild:wirsing Wirsing@rewe; bild:chinakohl Chinakohl@rewe; bild:pakchoi Pak Choi@rewe; bild:rosenkohl Rosenkohl@rewe; bild:kohlrabi Kohlrabi; bild:lauch Lauch|Porree;
    bild:stangensellerie Stangensellerie|Staudensellerie@rewe; bild:sellerie Sellerie|Knollensellerie; bild:fenchel Fenchel@rewe; bild:artischocke Artischocken@rewe; bild:spargel Spargel; 🧅 Zwiebeln,
    Gemüsezwiebeln; bild:rotezwiebel Rote Zwiebeln; bild:schalotte Schalotten@rewe; bild:fruehlingszwiebel Frühlingszwiebeln|Lauchzwiebeln; 🧄 Knoblauch|Knobi|Knoblauchzehen; 🫚 Ingwer; 🍆 Aubergine;
    bild:kuerbis Kürbis; bild:hokkaido Hokkaido@rewe; bild:butternut Butternut|Butternusskürbis@rewe; bild:champignon Champignons; bild:pilze Pilze|Schwammerl; bild:pfifferling Pfifferlinge|Eierschwammerl@rewe;
    bild:kraeuterseitling Kräuterseitlinge@rewe; bild:shiitake Shiitake@rewe; 🌽 Mais|Maiskolben|Kukuruz; 🫛 Erbsen; bild:zuckerschoten Zuckerschoten|Zuckererbsen@rewe; bild:edamame Edamame@rewe;
    bild:bohnen Grüne Bohnen|Fisolen|Buschbohnen|Stangenbohnen, Bohnen, Prinzessbohnen, Wachsbohnen, Brechbohnen; bild:basilikum Basilikum; bild:petersilie Petersilie, Kräuter; bild:schnittlauch Schnittlauch;
    bild:koriander Koriander@rewe; bild:minze Minze@rewe; bild:rosmarin Rosmarin@rewe; bild:thymian Thymian@rewe; bild:salbei Salbei@rewe; bild:dill Dill@rewe; bild:zitronengras Zitronengras@rewe;
    bild:sprossen Sprossen@rewe; 🌱 Kresse@rewe; bild:obstmix Obst|Früchte, Obstsalat; bild:gemuesemix Gemüse, Ofengemüse|Grillgemüse; bild:suppengruen Suppengrün|Suppengemüse|Suppenbund|Wurzelgemüse|Wurzelwerk`,
  Brot: `bild:brotlaib Brot; 🍞 Toast|Toastbrot; bild:knaeckebrot Knäckebrot; bild:pumpernickel Pumpernickel@rewe; 🥖 Baguette|Baguett; bild:ciabatta Ciabatta;
    bild:broetchen Brötchen|Semmeln|Schrippen|Wecken|Weckle|Weckerl|Rundstücke; bild:milchbroetchen Milchbrötchen|Milchwecken, Rosinenbrötchen, Schokobrötchen; 🥯 Bagels@rewe;
    bild:buns Burger Buns|Burgerbrötchen|Hamburgerbrötchen@rewe; bild:hotdogbun Hot-Dog-Brötchen|Hot-Dog-Buns, Hot Dogs|Hot Dog; 🥨 Laugengebäck|Laugenstangen, Brezeln|Laugenbrezeln|Brezen|Brezn; bild:wraps Wraps,
    Tortillas, Dürüm, Lavash@rewe, Chapati|Roti@rewe; bild:fladenbrot Fladenbrot@rewe, Pide; bild:naan Naan@rewe; bild:pita Pita@rewe; 🥐 Croissants; 🍰 Kuchen, Torte; 🎂 Geburtstagstorte|Geburtstagskuchen;
    bild:hefezopf Hefezopf|Osterzopf|Zopf, Brioche, Rosinenstuten|Stuten; 🍩 Donuts; bild:berliner Berliner|Krapfen|Kreppel|Fastnachtsküchle; 🧁 Muffins; 🧇 Waffeln; bild:zimtschnecke Zimtschnecken, Franzbrötchen,
    Rosinenschnecken; 🥪 Sandwich`,
  Kühlregal: `bild:sojamilch Sojamilch|Sojadrink; bild:hafermilch Hafermilch|Haferdrink, Barista Hafer|Barista; bild:mandelmilch Mandelmilch|Mandeldrink; 🥛 Milch; bild:pflanzendrink Pflanzendrink|Pflanzenmilch,
    Reisdrink|Reismilch@dm, Kokosdrink@dm, Cashewdrink|Cashewmilch@dm, Erbsendrink|Erbsenmilch@dm, Dinkeldrink|Dinkelmilch@dm; bild:hummus Hummus; bild:sojajoghurt Sojajoghurt; bild:joghurt Joghurt|Jogurt|Yoghurt;
    bild:skyr Skyr; bild:quark Quark|Speisequark|Topfen, Magerquark; bild:schmand Schmand; bild:sauresahne Saure Sahne|Sauerrahm|Sour Cream|Smetana; bild:cremefraiche Crème fraîche; bild:kefir Kefir; bild:buttermilch Buttermilch;
    bild:trinkjoghurt Trinkjoghurt|Joghurtdrink, Actimel; bild:ayran Ayran; bild:proteinshake Proteinshake|Eiweißshake|Proteindrink; bild:milchreis Milchreis, Grießbrei|Grießpudding; bild:frischkaese Frischkäse,
    Philadelphia, Labneh@rewe; bild:aufstrich Aufstrich; 🍮 Pudding; bild:guacamole Guacamole; bild:zaziki Zaziki|Tzatziki|Tsatsiki|Zatziki; bild:kartoffelsalat Kartoffelsalat; bild:fleischsalat Fleischsalat,
    Eiersalat, Geflügelsalat, Heringssalat, Feinkostsalat; bild:krautsalat Krautsalat|Weißkrautsalat, Coleslaw; bild:nudeln Nudelsalat; bild:weinblaetter Weinblätter|Gefüllte Weinblätter|Dolma|Dolmades@rewe;
    🧆 Falafel; bild:margarine Margarine, Vegane Butter, Rama; 🧈 Butter; bild:kraeuterbutter Kräuterbutter, Knoblauchbutter; bild:kaesevegan Veganer Käse, Veganer Reibekäse,
    Vegane Käsescheiben|Veganer Scheibenkäse; 🧀 Käse, Emmentaler, Bergkäse, Tilsiter, Leerdammer, Maasdamer, Appenzeller@rewe, Gruyère@rewe, Harzer Käse|Harzer;
    bild:reibekaese Reibekäse|Geriebener Käse|Käse gerieben|Streukäse, Pizzakäse, Gratinkäse; bild:kaesescheiben Käsescheiben|Scheibenkäse, Toastkäse, Raclettekäse|Raclette, Cheddar;
    bild:schmelzkaese Schmelzkäse|Käseecken, Streichkäse; bild:gouda Gouda, Edamer, Butterkäse, Schnittkäse; bild:camembert Camembert, Brie; bild:blauschimmel Blauschimmelkäse|Blauschimmel, Gorgonzola,
    Roquefort@rewe; bild:ziegenkaese Ziegenkäse|Ziegenrolle, Ziegenfrischkäse; bild:halloumi Halloumi|Grillkäse; bild:ricotta Ricotta; bild:mascarpone Mascarpone;
    bild:huettenkaese Hüttenkäse|Körniger Frischkäse|Cottage Cheese; bild:feta Feta|Fetakäse, Hirtenkäse|Salzlakenkäse, Schafskäse|Beyaz Peynir; bild:mozzarella Mozzarella|Mozarella, Burrata@rewe;
    bild:parmesan Parmesan, Grana Padano, Pecorino@rewe, Manchego@rewe; bild:raeuchertofu Räuchertofu; bild:tofu Tofu, Paneer@rewe; bild:tempeh Tempeh@rewe; bild:seidentofu Seidentofu@rewe; bild:kimchi Kimchi@rewe;
    bild:wuerstchenvegan Vegane Würstchen|Veggie Würstchen|Vegetarische Würstchen, Vegane Bratwurst; bild:aufschnittvegan Veganer Aufschnitt, Vegane Wurst, Vegane Salami, Veganer Schinken;
    bild:patty Burger Patties|Veggie Burger|Burger Pattys, Burger|Hamburger, Gemüsebratlinge|Bratlinge|Gemüsepuffer; bild:hack Veganes Hack|Veganes Hackfleisch|Veggie Hack|Vegetarisches Hack|Sojahack;
    bild:veganhaehnchen Veganes Hähnchen|Veganes Geschnetzeltes|Vegane Hähnchenstreifen|Veggie Chicken|Veganes Chicken; bild:seitan Seitan@rewe; bild:schnitzel Schnitzel, Cordon Bleu; bild:maultaschen Maultaschen;
    bild:gnocchi Gnocchi|Gnochi; bild:schupfnudeln Schupfnudeln|Fingernudeln; bild:frischepasta Frische Pasta; bild:tortellini Tortellini; bild:blaetterteig Blätterteig, Yufkateig|Yufka|Filoteig@rewe, Strudelteig,
    Mürbeteig, Quicheteig|Tarteteig; bild:pizzateig Pizzateig, Hefeteig, Kloßteig|Knödelteig; bild:flammkuchenteig Flammkuchenteig@rewe; bild:pfannkuchen Pfannkuchen|Eierkuchen|Palatschinken, Pancakes, Crêpes;
    bild:boerek Börek|Burek; bild:sojasahne Sojasahne|Soja Cuisine; bild:hafersahne Hafersahne|Hafer Cuisine; bild:kochcreme Kochcreme@rewe; bild:sahne Sahne|Rahm|Schlagrahm|Schlagobers|Obers;
    bild:spruehsahne Sprühsahne; bild:vanillesosse Vanillesoße; 🥚 Eier|Ei`,
  'Fleisch und Fisch': `bild:hackfleisch Hackfleisch|Gehacktes|Hack|Gemischtes Hack|Faschiertes, Rinderhack, Mett|Hackepeter|Schweinemett, Tatar@rewe, Lammhack@rewe, Putenhack|Geflügelhack;
    bild:haehnchenbrust Hähnchenbrust|Hähnchenbrustfilet|Hähnchenfilet|Hühnerbrust|Hühnerbrustfilet|Hühnchenbrust, Putenbrust|Putenbrustfilet|Putenfilet, Putenfleisch|Pute, Putenschnitzel;
    🍗 Hähnchen|Hühnchen|Huhn|Hühnerfleisch|Hähnchenfleisch, Hähnchenschenkel|Hähnchenkeulen|Hähnchenunterschenkel|Hühnerbeine; bild:chickenwings Chicken Wings|Wings|Hähnchenflügel;
    bild:geschnetzeltes Geschnetzeltes, Hähnchengeschnetzeltes, Putengeschnetzeltes, Hähnchenstreifen; 🥩 Steak, Filet, Rindfleisch, Fleisch, Suppenfleisch, Grillfleisch, Entrecôte, Tafelspitz,
    Schweinebauch|Bauchfleisch, Kalbfleisch; bild:kotelett Kotelett|Schweinekotelett|Stielkotelett, Schweinefleisch|Schwein, Nackensteaks; bild:kassler Kassler|Kasseler|Kasslerbraten;
    bild:lamm Lammfleisch|Lamm@rewe, Lammkoteletts@rewe, Lammkeule@rewe; bild:gulasch Gulasch; bild:rouladen Rouladen; bild:braten Braten; bild:gans Gans, Ente, Brathähnchen|Grillhähnchen|Broiler|Hendl, Suppenhuhn;
    🍖 Rippchen|Spareribs, Eisbein|Schweinshaxe|Haxe@rewe; bild:grillspiess Grillspieße|Fleischspieße, Schaschlik; bild:doener Döner|Dönerfleisch|Kebab|Kebap, Gyros|Gyrosfleisch, Shawarma@rewe, Pulled Pork;
    bild:frikadellen Frikadellen|Buletten|Bouletten|Fleischpflanzerl|Fleischküchle|Klopse, Köfte, Cevapcici, Hackbällchen, Köttbullar; bild:leberkaese Leberkäse|Fleischkäse;
    bild:bratwurst Bratwurst|Bratwürste|Grillwurst|Rostbratwurst|Rostbratwürstchen, Krakauer, Nürnberger, Thüringer, Käsekrainer, Merguez@rewe, Salsiccia@rewe; bild:wuerstchen Würstchen,
    Wiener|Wienerle|Saitenwürstle, Bockwurst|Knackwurst, Frankfurter; bild:weisswurst Weißwurst|Münchner Weißwurst; bild:aufschnitt Aufschnitt, Wurst, Fleischwurst|Lyoner, Jagdwurst, Bierschinken, Gelbwurst,
    Kinderwurst; bild:salami Salami; bild:sucuk Sucuk|Knoblauchwurst, Chorizo; bild:kabanossi Kabanossi|Cabanossi|Kabanos, Landjäger, Minisalami, Bifi; bild:mortadella Mortadella; bild:schinken Schinken,
    Kochschinken; bild:rohschinken Rohschinken, Parmaschinken|Prosciutto@rewe, Serranoschinken|Serrano@rewe, Schwarzwälder Schinken; 🥓 Speck, Bacon; bild:schinkenwuerfel Schinkenwürfel, Speckwürfel, Pancetta@rewe;
    bild:leberwurst Leberwurst, Mettwurst|Teewurst, Blutwurst; 🐟 Fisch, Forelle, Makrele|Räuchermakrele, Dorade@rewe, Karpfen@rewe; bild:fischfilet Fischfilet, Kabeljau|Kabeljaufilet|Dorsch,
    Seelachs|Seelachsfilet, Rotbarsch, Pangasius, Zander@rewe, Scholle@rewe, Schlemmerfilet; bild:lachs Lachs|Lachsfilet; bild:raeucherlachs Räucherlachs|Graved Lachs|Gravad Lax; bild:thunfisch Thunfisch;
    bild:sardinen Sardinen, Sardellen|Anchovis@rewe; bild:hering Hering|Heringe, Matjes, Rollmops|Rollmöpse, Bismarckhering, Heringsfilets; 🦐 Garnelen|Shrimps|Scampi|Gambas, Krabben|Nordseekrabben@rewe;
    bild:muscheln Muscheln, Meeresfrüchte; 🦑 Tintenfisch|Calamari|Calamares, Oktopus|Pulpo@rewe; bild:surimi Surimi`,
  Vorrat: `bild:nudeln Nudeln|Pasta, Fusilli, Rote-Linsen-Nudeln|Linsennudeln; bild:frischepasta Tagliatelle, Bandnudeln, Linguine, Pappardelle@rewe; bild:spaetzle Spätzle; bild:spaghetti Spaghetti|Spagetti;
    bild:penne Penne, Rigatoni, Makkaroni|Maccaroni, Tortiglioni, Cannelloni@rewe; bild:lasagneplatten Lasagneplatten|Lasagneblätter; bild:udon Udon@rewe; 🍜 Ramen|Ramen Nudeln@rewe;
    bild:reisnudeln Reisnudeln|Reisbandnudeln@rewe; bild:mienudeln Mie-Nudeln@rewe, Instantnudeln|Instant Ramen|Yum Yum Nudeln; bild:glasnudeln Glasnudeln@rewe; 🍚 Reis, Klebreis|Klebereis@rewe, Gemüsereis;
    bild:basmati Basmatireis; bild:risottoreis Risottoreis@rewe; bild:couscous Couscous; bild:bulgur Bulgur; bild:quinoa Quinoa; bild:hirse Hirse@rewe; bild:polenta Polenta@rewe; bild:reispapier Reispapier@rewe,
    Backoblaten|Oblaten; bild:haferflocken Haferflocken, Porridge, Overnight Oats, Haferkleie@dm, Dinkelflocken@dm; bild:muesli Müsli; bild:granola Granola; bild:cornflakes Cornflakes; bild:griess Grieß;
    bild:kichererbsen Kichererbsen; bild:linsen Linsen; bild:rotelinsen Rote Linsen, Gelbe Linsen, Dal|Dhal@rewe; 🫘 Kidneybohnen, Baked Beans; bild:schwarzebohnen Schwarze Bohnen@rewe;
    bild:weissebohnen Weiße Bohnen@rewe, Dicke Bohnen|Ackerbohnen|Saubohnen@rewe, Riesenbohnen|Gigantes@rewe, Limabohnen@rewe; bild:mungbohnen Mungbohnen@rewe; bild:sojaschnetzel Sojaschnetzel@rewe;
    bild:passata Passierte Tomaten|Passata|Tomaten passiert; bild:gehacktetomaten Gehackte Tomaten|Dosentomaten|Stückige Tomaten|Tomaten stückig|Tomaten Dose, Pizzatomaten,
    Ganze Tomaten|Geschälte Tomaten|Schältomaten; bild:tomatenmark Tomatenmark; bild:tomatensosse Tomatensoße|Pastasoße|Nudelsoße, Bolognese|Bolognesesoße, Arrabbiata, Pizzasoße, Napoli;
    bild:bratensosse Bratensoße|Dunkle Soße, Soße, Rahmsoße, Jägersoße, Pfeffersoße, Soßenbinder, Soßenpulver; bild:hollandaise Sauce Hollandaise|Hollandaise|Spargelsoße; bild:kaesesosse Käsesoße|Käsedip;
    bild:kokosmilch Kokosmilch; bild:kokosoel Kokosöl, Kokosfett, Palmin; bild:kokosraspeln Kokosraspeln|Kokosflocken, Kokoschips@dm; bild:dosenmais Dosenmais;
    bild:erbsenmoehren Erbsen und Möhren|Erbsen und Karotten|Möhren und Erbsen|Erbsen Möhren, Leipziger Allerlei; bild:pesto Pesto; bild:ajvar Ajvar, Paprikamark|Biber Salcasi@rewe;
    bild:trockentomaten Getrocknete Tomaten; bild:ketchup Ketchup|Ketschup; bild:bbq Barbecuesoße|BBQ-Soße|BBQ, Grillsoße; bild:salsa Salsa|Salsa Dip|Tacosoße, Dip; bild:mangochutney Mango-Chutney|Chutney@rewe;
    bild:sweetchili Sweet-Chili-Soße|Sweet Chili|Süße Chilisoße, Süß-Sauer-Soße|Süßsaure Soße; 🫒 Oliven; bild:olivenoel Olivenöl; bild:kapern Kapern@rewe; bild:jalapenos Jalapeños;
    bild:artischocke Artischockenherzen@rewe; bild:sonnenblumenoel Sonnenblumenöl; bild:sonnenblumenkerne Sonnenblumenkerne; bild:rapsoel Rapsöl; bild:oel Öl|Speiseöl|Pflanzenöl, Bratöl, Frittieröl, Leinöl,
    Kürbiskernöl@rewe, Walnussöl@rewe, Erdnussöl@rewe; bild:butterschmalz Butterschmalz, Schmalz|Schweineschmalz|Griebenschmalz, Ghee@rewe, Bratfett; bild:sesamoel Sesamöl@rewe; bild:kuerbiskerne Kürbiskerne;
    bild:essig Essig; bild:balsamico Balsamico|Balsamicoessig|Aceto Balsamico, Balsamicocreme|Crema di Balsamico; bild:sojasosse Sojasoße, Tamari@rewe; bild:ketjap Ketjap Manis@rewe; bild:wuerzsosse Teriyakisoße|Teriyaki@rewe,
    Hoisinsoße|Hoisin@asia, Worcestersoße@rewe, Speisewürze, Maggi; bild:fischsauce Fischsauce|Fischsoße@rewe; bild:austernsauce Austernsauce|Austernsoße@rewe; bild:reisessig Reisessig@rewe; bild:mirin Mirin@rewe,
    Reiswein|Kochwein|Shaoxing@asia, Sake@rewe; bild:misopaste Misopaste|Miso@rewe; bild:scharf Sriracha@rewe, Chilisoße|Hot Sauce|Scharfe Soße, Tabasco; bild:sambal Sambal Oelek@rewe, Harissa@rewe;
    bild:gochujang Gochujang@rewe; bild:chiliflocken Chiliflocken, Pul Biber@rewe, Gochugaru@asia; bild:chilioel Chiliöl|Chili Oil@asia, Chili Crisp@asia;
    bild:gewuerzgurken Gewürzgurken|Essiggurken|Saure Gurken|Eingelegte Gurken, Cornichons, Salzgurken, Senfgurken; bild:sauerkraut Sauerkraut; 🍒 Sauerkirschen|Schattenmorellen; 🍑 Dosenpfirsiche|Pfirsiche Dose;
    🍍 Dosenananas|Ananas Dose; bild:sushiingwer Eingelegter Ingwer|Sushi-Ingwer|Gari@rewe; 🧂 Salz; bild:pfeffer Pfeffer|Pfefferkörner, Piment, Wacholderbeeren; bild:gewuerze Gewürze|Gewürz, Gewürzmischung,
    Garam Masala@rewe, Zwiebelpulver|Zwiebelgranulat, Ingwerpulver, Kardamom@rewe, Sternanis@rewe, Safran@rewe; bild:knoblauchpulver Knoblauchpulver|Knoblauchgranulat; bild:paprikapulver Paprikapulver, Chilipulver,
    Cayennepfeffer, Sumach@rewe; bild:kreuzkuemmel Kreuzkümmel|Cumin@rewe, Kümmel, Fenchelsamen, Koriandersamen@rewe, Anis@rewe; bild:kurkuma Kurkuma@rewe; bild:zimt Zimt; bild:kalanamak Kala Namak@rewe;
    bild:hefeflocken Hefeflocken@dm; bild:oregano Oregano, Italienische Kräuter, Kräuter der Provence, Bohnenkraut, Estragon, Zatar|Zaatar@rewe; bild:majoran Majoran; bild:muskat Muskat|Muskatnuss;
    bild:lorbeer Lorbeerblätter; bild:nelken Nelken; bild:currypulver Curry|Currypulver; bild:currypaste Currypaste@rewe; bild:gemuesebruehe Gemüsebrühe|Gemüsebrühpulver,
    Brühe|Brühwürfel|Brühpulver|Bouillon|Suppenwürfel, Gemüsefond|Fond@rewe; bild:fixtuete Fix-Tüte|Fixprodukt, Maggi Fix, Knorr Fix, Fix für Bolognese, Tütensoße; bild:mehl Mehl, Brotbackmischung;
    bild:staerke Speisestärke|Maisstärke|Stärke, Mondamin, Kartoffelstärke|Kartoffelmehl; bild:paniermehl Paniermehl|Semmelbrösel|Brösel|Weckmehl; bild:panko Panko@rewe; bild:zucker Zucker, Erythrit@dm,
    Xylit|Birkenzucker@dm; bild:braunerzucker Brauner Zucker, Rohrzucker|Rohrohrzucker, Kandis|Kandiszucker, Kokosblütenzucker@dm; bild:gelierzucker Gelierzucker|Einmachzucker; bild:suessstoff Süßstoff, Stevia@dm;
    bild:puderzucker Puderzucker; bild:vanillezucker Vanillezucker|Vanillinzucker, Vanilleschote, Vanillearoma|Vanilleextrakt; bild:puddingpulver Puddingpulver; bild:vanillesosse Vanillesoßenpulver; bild:backmischung Backmischung; bild:backpulver Backpulver; bild:hefe Hefe; bild:natron Natron; bild:kuvertuere Kuvertüre, Kuchenglasur|Schokoglasur, Backschokolade|Blockschokolade; bild:schokostreusel Schokostreusel|Streusel,
    Schokotropfen|Schokodrops; bild:streusel Bunte Streusel|Zuckerstreusel|Regenbogenstreusel; bild:lebensmittelfarbe Lebensmittelfarbe, Eierfarben|Ostereierfarbe; bild:gelatine Gelatine|Blattgelatine; bild:agaragar Agar-Agar; bild:tortenguss Tortenguss;
    bild:tortenboden Tortenboden|Biskuitboden|Obstboden|Wiener Boden; bild:loeffelbiskuits Löffelbiskuits; bild:marzipan Marzipan; bild:agavendicksaft Agavendicksaft@rewe; 🍯 Honig; bild:ahornsirup Ahornsirup;
    bild:marmelade Marmelade|Konfitüre, Pflaumenmus; bild:apfelmus Apfelmus; bild:senf Senf; bild:mayo Mayo|Mayonnaise|Majo, Aioli, Knoblauchsoße; bild:salatdressing Salatdressing|Dressing|Salatsoße,
    Caesar Dressing, Joghurtdressing, Burgersoße, Cocktailsoße; bild:remoulade Remoulade; bild:erdnussmus Erdnussmus|Erdnussbutter, Erdnusssoße|Satésoße@asia; bild:mandelmus Mandelmus@rewe, Cashewmus@dm,
    Nussmus@dm; bild:tahini Tahini|Tahin|Sesampaste|Sesammus@rewe; bild:nuesse Nüsse|Nussmischung|Nussmix, Macadamia@rewe, Paranüsse@rewe, Pekannüsse@rewe; bild:cashews Cashews|Cashewkerne; bild:mandeln Mandeln,
    Mandelblättchen|Gehobelte Mandeln, Mandelstifte; bild:gemahlenemandeln Gemahlene Mandeln|Mandeln gemahlen|Mandelmehl, Gemahlene Haselnüsse|Haselnüsse gemahlen, Gemahlene Nüsse; bild:pistazien Pistazien;
    🥜 Erdnüsse; bild:walnuesse Walnüsse; bild:haselnuesse Haselnüsse; bild:pinienkerne Pinienkerne@rewe; bild:studentenfutter Studentenfutter; bild:rosinen Rosinen|Sultaninen, Korinthen;
    bild:cranberrys Cranberrys|Cranberries, Preiselbeeren; bild:trockenfruechte Trockenfrüchte|Trockenobst|Dörrobst, Getrocknete Aprikosen|Trockenaprikosen, Trockenpflaumen|Backpflaumen, Getrocknete Mango,
    Bananenchips; bild:datteln Datteln@dm; bild:chiasamen Chiasamen; bild:leinsamen Leinsamen; bild:sesam Sesam; 🍫 Schokolade|Schoki|Schoko, Milka, Ritter Sport; bild:pralinen Pralinen|Konfekt, Schoko-Bons;
    bild:schokolinsen Schokolinsen, Smarties; bild:schaumkuesse Schaumküsse|Schokoküsse, Dickmann’s|Dickmanns; bild:ueberraschungsei Überraschungseier|Ü-Eier; bild:schokohase Schokohase|Osterhase|Schokoladenhase;
    🎅 Schokonikolaus|Schokoweihnachtsmann; bild:ostereier Ostereier, Schokoeier; bild:adventskalender Adventskalender|Weihnachtskalender; bild:marshmallows Marshmallows|Mäusespeck;
    bild:nougatcreme Nussnougatcreme|Schokocreme|Nutella, Haselnussmus@dm; bild:kakao Kakao|Kakaopulver|Trinkschokolade, Nesquik, Kaba; bild:muesliriegel Müsliriegel|Fitnessriegel; bild:schokoriegel Schokoriegel,
    Snickers, Twix, Mars, KitKat, Kinderriegel; bild:proteinriegel Proteinriegel|Eiweißriegel@dm; 🍪 Kekse, Cookies, Plätzchen|Weihnachtsplätzchen, Makronen|Kokosmakronen, Vanillekipferl;
    bild:butterkekse Butterkekse, Kinderkekse|Babykekse; bild:zwieback Zwieback; bild:gummibaerchen Gummibärchen|Gummibären, Haribo, Fruchtgummi|Weingummi|Gummitiere, Saure Schlangen; 🍬 Bonbons|Kamelle|Zuckerl,
    Süßigkeiten|Süßes|Süßkram|Naschzeug; 🍭 Lutscher|Lolli; bild:lakritz Lakritz; bild:kaugummi Kaugummi; bild:chips Chips|Kartoffelchips, Pringles|Stapelchips, Snacks|Knabberzeug|Knabbereien;
    bild:flips Flips|Erdnussflips|Erdnusslocken; bild:nachos Nachos|Tortillachips; bild:tacoshells Taco Shells|Tacos|Tacoschalen; bild:salzstangen Salzstangen; 🍿 Popcorn; bild:reiswaffeln Reiswaffeln, Maiswaffeln;
    bild:cracker Cracker, TUC; bild:roestzwiebeln Röstzwiebeln@rewe; bild:nori Nori|Noriblätter@rewe; bild:sushireis Sushireis@rewe; 🍲 Suppe|Tütensuppe|Dosensuppe, Eintopf; bild:ravioli Ravioli;
    bild:kartoffelpueree Kartoffelpüree|Kartoffelbrei|Kartoffelstampf|Püree; bild:knoedel Knödel|Klöße; bild:croutons Croutons; bild:lebkuchen Lebkuchen, Printen, Pfeffernüsse; bild:spekulatius Spekulatius;
    bild:dominosteine Dominosteine; bild:stollen Stollen|Christstollen`,
  Tiefkühl: `🍨 Eis|Eiscreme|Speiseeis, Vanilleeis, Schokoeis|Schokoladeneis, Erdbeereis, Sorbet@rewe; bild:eisamstiel Eis am Stiel|Stieleis, Wassereis, Magnum; bild:mangoeis Mangoeis; 🍕 Pizza|Tiefkühlpizza|Pizzen;
    bild:flammkuchen Flammkuchen; bild:lasagne Lasagne; 🍟 Pommes|Fritten|Pommes frites; bild:kartoffelecken Kartoffelecken|Kartoffelspalten|Wedges|Potato Wedges|Country Potatoes;
    bild:kartoffelpuffer Kartoffelpuffer|Reibekuchen|Reiberdatschi, Rösti; bild:kroketten Kroketten; bild:fischstaebchen Fischstäbchen, Backfisch; bild:nuggets Chicken Nuggets|Nuggets|Hähnchennuggets,
    Vegane Nuggets; bild:tkerbsen TK-Erbsen|Tiefkühlerbsen; bild:tkgemuese TK-Gemüse|Tiefkühlgemüse, Pfannengemüse|Gemüsepfanne, Wokgemüse, Buttergemüse, Kaisergemüse; bild:tkbohnen TK-Bohnen|Tiefkühlbohnen; bild:tkrosenkohl TK-Rosenkohl|Tiefkühlrosenkohl; bild:tkspinat TK-Spinat|Tiefkühlspinat,
    Rahmspinat; bild:tkbeeren TK-Beeren|Tiefkühlbeeren|Beerenmischung|Beerenmix; bild:tkkraeuter TK-Kräuter|Tiefkühlkräuter|8 Kräuter|Salatkräuter; 🧊 Eiswürfel, Crushed Ice; 🥟 Gyoza@rewe, Dumplings@rewe,
    Piroggen|Pierogi, Pelmeni, Wan Tan@rewe, Mandu@asia, Samosas@rewe; bild:fruehlingsrollen Frühlingsrollen@rewe`,
  Getränke: `bild:kaffeepackung Kaffee; bild:kaffeepads Kaffeepads; bild:kaffeekapseln Kaffeekapseln|Kapseln, Nespresso; bild:espresso Espresso; bild:kaffeebohnen Kaffeebohnen;
    bild:instantkaffee Löslicher Kaffee|Instantkaffee, Nescafé, Cappuccino|Cappuccinopulver; bild:kondensmilch Kondensmilch|Dosenmilch, Gezuckerte Kondensmilch|Milchmädchen, Kaffeesahne|Kaffeemilch, Kaffeeweißer;
    bild:teebeutel Tee, Schwarztee, Früchtetee, Rooibostee|Rooibos|Roibuschtee, Chai, Earl Grey; bild:kraeutertee Kräutertee, Pfefferminztee, Kamillentee, Fencheltee, Ingwertee, Salbeitee, Babytee|Kindertee@dm,
    Hustentee|Erkältungstee@dm, Stilltee@dm; 🍵 Grüntee, Jasmintee@rewe; bild:matcha Matcha|Matchapulver@dm; bild:wasser Wasser|Mineralwasser|Sprudel, Selters; 🧃 Saft, Trinkpäckchen|Safttüten,
    Capri-Sonne|Capri Sun, Durstlöscher; 🍋 Zitronensaft; bild:orangensaft Orangensaft; bild:apfelsaft Apfelsaft; bild:apfelschorle Apfelschorle; bild:cola Cola, Coca-Cola, Pepsi, Cola Zero, Cola Light, Fritz-Kola,
    Softdrinks; bild:limonade Limonade|Limo|Brause, Sprite, Ginger Ale, Bitter Lemon; bild:fanta Fanta; bild:eistee Eistee; bild:spezi Spezi; bild:energydrink Energydrink|Energy Drink|Energy, Red Bull,
    Monster Energy; bild:tonic Tonic Water|Tonic; bild:sirup Sirup, Grenadine; bild:smoothie Smoothie; 🧉 Mate|Club Mate; 🍺 Bier|Bierchen, Pils|Pilsner, Weizenbier|Weißbier|Hefeweizen|Weizen, Helles,
    Malzbier|Malztrunk, Bierkasten, Karamalz; bild:bierflasche Alkoholfreies Bier; bild:radler Radler|Alsterwasser|Alster; bild:wein Wein; bild:rotwein Rotwein, Merlot, Primitivo, Lambrusco;
    bild:weisswein Weißwein, Riesling, Grauburgunder, Chardonnay, Weinschorle; bild:rosewein Roséwein|Rosé; bild:wein00 Alkoholfreier Wein@rewe; 🍾 Sekt, Prosecco, Champagner@rewe, Crémant@rewe, Secco;
    bild:gluehwein Glühwein, Kinderpunsch|Punsch; bild:aperol Aperol, Campari@rewe; bild:rum Rum@rewe; bild:gin Gin@rewe; bild:wodka Wodka@rewe; bild:whisky Whisky|Whiskey@rewe; bild:schnaps Schnaps, Ouzo@rewe,
    Raki@rewe, Grappa@rewe, Tequila@rewe, Doppelkorn@rewe, Soju@asia, Korn@rewe; bild:likoer Likör, Kräuterlikör@rewe, Jägermeister@rewe, Sahnelikör@rewe, Baileys@rewe, Amaretto@rewe, Eierlikör@rewe,
    Limoncello@rewe, Pfefferminzlikör@rewe, Pfeffi@rewe`,
  Drogerie: `bild:zahnpasta Zahnpasta|Zahncreme; 🪥 Zahnbürsten; bild:zahnbuerstenkoepfe Zahnbürstenköpfe|Aufsteckbürsten|Bürstenköpfe; bild:zahnseide Zahnseide; bild:mundspuelung Mundspülung|Mundwasser, Odol;
    bild:zahngel Elmex Gelee, Haftcreme|Prothesenhaftcreme, Zahnungsgel; bild:gebissreiniger Gebissreiniger, Corega Tabs, Kukident; bild:interdental Interdentalbürsten;
    bild:shampoo Shampoo|Haarwaschmittel|Schampoo; bild:duschgel Duschgel, Duschöl; bild:badezusatz Badezusatz|Schaumbad|Badeschaum, Badesalz, Erkältungsbad, Badekugeln|Badebomben;
    bild:waschlappen Waschlappen|Waschhandschuhe; bild:spuelung Spülung|Conditioner; 🧴 Bodylotion|Körperlotion|Körpermilch, After Sun, Körperöl|Massageöl; bild:handcreme Handcreme;
    bild:gesichtscreme Gesichtscreme|Feuchtigkeitscreme, Tagescreme, Nachtcreme, Augencreme, Anti-Falten-Creme, Gesichtsmaske|Tuchmaske; bild:gesichtsreinigung Gesichtsreinigung|Waschgel|Reinigungsgel,
    Reinigungsschaum; bild:mizellenwasser Mizellenwasser, Gesichtswasser, Make-up-Entferner|Augen-Make-up-Entferner, Reinigungsmilch; bild:sonnencreme Sonnencreme|Sonnenmilch|Sonnenschutz|Sonnenlotion, Sonnenspray;
    bild:cremedose Creme, Nivea, Vaseline|Melkfett, Bodybutter|Körperbutter, Erkältungssalbe|Erkältungsbalsam, Wick Vaporub|Vaporub; bild:haargel Haargel; bild:haarcreme Haarcreme, Haarwachs|Haarpaste;
    bild:haarspray Haarspray, Trockenshampoo, Schaumfestiger|Haarschaum|Haarfestiger; bild:haarbuerste Haarbürste|Bürste; bild:haarklammern Haarklammern|Haarspangen, Haarnadeln; bild:haarkur Haarkur, Haarmaske;
    bild:deo Deo|Deospray|Deoroller; bild:linsenmittel Kontaktlinsenmittel|Kontaktlinsenflüssigkeit|Kontaktlinsenlösung|Linsenflüssigkeit|Aufbewahrungslösung, Kochsalzlösung; bild:kontaktlinsen Kontaktlinsen,
    Tageslinsen, Monatslinsen; 👓 Lesebrille, Brille; bild:haarfarbe Haarfarbe, Tönung|Intensivtönung, Blondierung; bild:haargummi Haargummis|Zopfgummis|Scrunchies; 🧼 Seife|Handseife; bild:parfum Parfüm;
    bild:rasierklingen Rasierklingen|Ersatzklingen|Klingen; 🪒 Rasierer|Rasierapparat; bild:rasierschaum Rasierschaum|Rasiergel|Rasiercreme; bild:rasierwasser Rasierwasser|Aftershave;
    bild:taschentuecher Taschentücher, Tempo, Kosmetiktücher|Taschentuchbox, Kleenex; bild:wattepads Wattepads|Abschminkpads, Watte; bild:wattestaebchen Wattestäbchen|Ohrenstäbchen|Q-Tips;
    bild:feuchttuecher Abschminktücher, Feuchttücher|Babytücher|Pflegetücher, Feuchtes Toilettenpapier|Feuchtes Klopapier|Klopapier feucht, Desinfektionstücher; bild:tampon Tampons, o.b.; bild:binde Binden;
    bild:slipeinlage Slipeinlagen, Inkontinenzeinlagen, Tena; 🩹 Pflaster; bild:mullbinde Mullbinden|Fixierbinden, Verbandszeug|Verband, Kompressen; bild:reiseapotheke Verbandskasten|Verbandkasten|Erste-Hilfe-Set,
    Hausapotheke; bild:wundsalbe Wundsalbe|Wund- und Heilsalbe|Heilsalbe|Wundcreme, Bepanthen, Salbe, Schmerzgel|Schmerzsalbe, Voltaren, Fenistil; bild:desinfektion Desinfektionsmittel, Desinfektionsspray,
    Handdesinfektion|Desinfektionsgel, Sagrotan; bild:mueckenspray Mückenspray|Mückenschutz|Insektenschutz|Insektenspray, Anti Brumm, Autan, Zeckenspray|Zeckenschutz;
    bild:fieberthermometer Fieberthermometer|Thermometer; bild:ohrstoepsel Ohrstöpsel|Oropax|Ohropax|Gehörschutz|Ohrenstöpsel; bild:b12 Vitamin B12; bild:vitamind Vitamin D;
    bild:vitamine Vitamine|Multivitamin|Vitamintabletten, Zink|Zinktabletten, Eisentabletten|Eisen, Calcium|Kalzium, Folsäure, Omega 3|Fischöl; bild:brausetabletten Brausetabletten, Vitamin C, Elektrolyte;
    bild:proteinpulver Proteinpulver|Eiweißpulver|Whey|Whey Protein, Kreatin|Creatin, Kollagen|Collagen, Erbsenprotein; bild:tabletten Kopfschmerztabletten|Schmerztabletten|Schmerzmittel, Ibuprofen|Ibu,
    Paracetamol, Aspirin, Tabletten, Allergietabletten|Heuschnupfenmittel|Cetirizin, Durchfalltabletten|Durchfallmittel, Kohletabletten, Laktasetabletten|Laktase, Lactrase; 💊 Medikamente|Arznei|Arzneimittel;
    bild:nasenspray Nasenspray, Nasentropfen, Meersalzspray; bild:hustensaft Hustensaft, Fiebersaft, Hustenlöser, Hustenstiller, Hustentropfen; bild:halsbonbons Halsbonbons|Hustenbonbons,
    Halstabletten|Lutschtabletten|Halsschmerztabletten; bild:taschenwaermer Taschenwärmer|Handwärmer; bild:waermflasche Wärmflasche; bild:magnesium Magnesium|Magnesiumtabletten; bild:kondom Kondome;
    bild:puder Make-up|Foundation, Puder, Rouge|Blush; bild:mascara Mascara|Wimperntusche; bild:kajal Kajal|Kajalstift, Eyeliner, Augenbrauenstift; bild:lidschatten Lidschatten; 💄 Lippenstift;
    bild:lippenpflege Lippenpflege|Lippenbalsam|Lippenpflegestift, Labello; 💅 Nagellack; bild:nagellackentferner Nagellackentferner; bild:nagelschere Nagelschere; bild:nagelfeile Nagelfeile|Feile;
    bild:pinzette Pinzette`,
  'Baby und Tier': `bild:windeln Windeln|Windelhosen|Windelpants|Pants, Pampers; bild:wickelunterlage Wickelunterlagen|Einmalunterlagen, Inkontinenzunterlagen; bild:babybrei Babybrei|Babynahrung|Babygläschen|Gläschen|Beikost,
    Milchbrei; bild:quetschie Quetschies|Quetschbeutel|Fruchtquetschies|Fruchtquetscher; bild:milchpulver Milchpulver|Pre-Milch|Pre-Nahrung|Anfangsmilch|Babymilch|Säuglingsmilch, Folgemilch;
    🍼 Fläschchen|Babyflasche|Babyfläschchen|Trinkfläschchen, Trinksauger|Sauger; bild:schnuller Schnuller|Nuckel|Schnulli; bild:cremedose Wundschutzcreme|Windelcreme, Penatencreme|Penaten, Babycreme;
    bild:badezusatz Babybad; 🧴 Babyöl; bild:wattepads Stilleinlagen; bild:hundefutter Hundefutter, Welpenfutter; bild:katzenfutter Katzenfutter, Katzenleckerli|Katzensnacks;
    bild:katzenstreu Katzenstreu|Klumpstreu; bild:leckerlis Leckerlis|Leckerchen, Hundeleckerli|Hundesnacks|Hundekekse|Hundekuchen|Kausnacks; 🦴 Kauknochen|Hundeknochen|Kaustangen|Knochen;
    bild:kotbeutel Kotbeutel|Hundekotbeutel|Hundebeutel|Hundetüten|Gassibeutel; bild:vogelfutter Vogelfutter, Wellensittichfutter|Sittichfutter; bild:meisenknoedel Meisenknödel|Fettknödel;
    bild:nagerfutter Nagerfutter|Kleintierfutter, Kaninchenfutter|Hasenfutter, Hamsterfutter, Meerschweinchenfutter, Heu; 🐠 Fischfutter`,
  Haushalt: `🧻 Toilettenpapier|Klopapier|WC-Papier|Klorollen; bild:kuechenrolle Küchenrolle|Küchenpapier|Küchentücher|Haushaltsrolle|Küchenkrepp, Zewa;
    bild:geschirrtuch Geschirrtücher|Geschirrhandtücher|Trockentücher|Küchenhandtücher; bild:handtuecher Handtücher|Duschhandtuch|Gästehandtücher, Duschtuch|Badetuch; bild:bettwaesche Bettwäsche,
    Spannbettlaken|Bettlaken|Laken, Kopfkissen|Kissen, Bettdecke; bild:servietten Servietten; bild:muellbeutel Müllbeutel|Mülltüten|Müllsäcke|Abfallbeutel;
    bild:biobeutel Biobeutel|Biomüllbeutel|Kompostbeutel|Biotüten; 🧽 Schwämme|Spülschwamm|Topfschwamm|Scheuerschwamm; bild:spuelbuerste Spülbürste|Abwaschbürste|Geschirrbürste;
    bild:topfreiniger Topfreiniger|Topfkratzer|Stahlschwamm, Stahlwolle; bild:putzlappen Putzlappen|Lappen|Putztücher|Wischlappen|Aufnehmer|Feudel|Scheuerlappen, Mikrofasertücher|Microfasertücher, Staubtücher,
    Bodentücher, Fensterleder; bild:spueltuecher Spültücher|Spüllappen|Schwammtücher|Abwaschlappen; bild:spuelmittel Spülmittel|Spüli|Abwaschmittel, Pril, Fairy;
    bild:allzweck Allzweckreiniger|Allesreiniger|Universalreiniger, Rohrreiniger|Abflussreiniger|Abflussfrei|Rohrfrei, Bodenreiniger; bild:reiniger Reiniger|Putzmittel, Backofenreiniger|Backofenspray,
    Schimmelentferner|Schimmelspray, Fettlöser; bild:entkalker Entkalker|Entkalkertabs|Entkalkertabletten|Entkalkungstabletten; bild:badreiniger Badreiniger; bild:glasreiniger Glasreiniger|Fensterreiniger;
    bild:wcreiniger WC-Reiniger|Kloreiniger|Toilettenreiniger, WC-Ente; bild:wcstein WC-Steine|Klosteine|Duftspüler; bild:klobuerste Klobürste|WC-Bürste|Toilettenbürste; bild:scheuermilch Scheuermilch;
    bild:essigessenz Essigessenz; 🧹 Besen, Schrubber; bild:handfeger Handfeger|Kehrset|Handbesen|Handfeger und Schaufel, Kehrblech|Kehrschaufel; bild:wischmopp Wischmopp|Wischmop|Mopp|Bodenwischer|Wischer,
    Wischbezug; 🪣 Putzeimer|Eimer|Wischeimer; bild:waescheklammern Wäscheklammern; bild:zitronensaeure Zitronensäure; 🧤 Gummihandschuhe|Putzhandschuhe, Einweghandschuhe|Einmalhandschuhe|Latexhandschuhe;
    bild:waschmittel Waschmittel|Waschpulver, Persil; 🧺 Wäschekorb; bild:fusselrolle Fusselrolle|Kleiderrolle|Flusenrolle; bild:pods Ariel Pods, Waschpods|Waschmittelpods|Pods; bild:weichspueler Weichspüler,
    Lenor, Hygienespüler|Wäschedesinfektion, Wäscheparfüm|Wäscheduft; bild:fleckenentferner Fleckenentferner|Fleckenspray|Fleckenmittel|Fleckensalz, Vanish;
    bild:spueltabs Spülmaschinentabs|Geschirrspültabs|Spültabs|Spülitabs|Tabs|Geschirrspültabletten|Spültabletten, Somat, Finish; bild:klarspueler Klarspüler|Glanzspüler;
    bild:spuelsalz Spülmaschinensalz|Spülsalz|Geschirrspülsalz|Regeneriersalz; bild:backpapier Backpapier; bild:folie Alufolie|Alupapier|Silberpapier; bild:frischhaltefolie Frischhaltefolie|Klarsichtfolie;
    bild:gefrierbeutel Gefrierbeutel|Gefriertüten, Zipperbeutel|Zip-Beutel, Allzweckbeutel, Frühstücksbeutel; bild:frischhaltedose Frischhaltedosen|Tupperdosen|Tupper|Tupperware|Vorratsdosen, Gefrierdosen,
    Brotdose|Brotbox|Lunchbox|Brotzeitbox; 🫙 Einmachgläser|Weckgläser|Marmeladengläser|Schraubgläser; bild:butterbrotpapier Butterbrotpapier|Brotpapier|Pausenbrotpapier, Butterbrottüten|Brottüten;
    bild:muffinfoermchen Muffinförmchen|Papierförmchen|Backförmchen|Muffinpapier; bild:backform Springform|Backform|Kuchenform; bild:pfanne Pfanne|Bratpfanne; bild:topf Kochtopf|Topf; 🔪 Küchenmesser|Messer;
    🍴 Besteck, Einwegbesteck|Plastikbesteck; bild:strohhalme Strohhalme|Trinkhalme; bild:pappbecher Pappbecher|Einwegbecher|Partybecher|Becher, Plastikbecher; bild:pappteller Pappteller|Einwegteller|Partyteller;
    bild:zahnstocher Zahnstocher; bild:holzspiesse Holzspieße|Schaschlikspieße|Spieße; 🕯️ Kerzen; bild:teelichter Teelichter; bild:geburtstagskerzen Geburtstagskerzen|Tortenkerzen|Kuchenkerzen, Zahlenkerzen;
    bild:grablicht Grablicht|Grabkerze; bild:raumduft Raumduft|Raumspray|Lufterfrischer|Raumerfrischer, Duftstäbchen, Febreze; 🔋 Batterien; bild:knopfzellen Knopfzellen|Uhrenbatterie, CR2032;
    bild:kaffeefilter Kaffeefilter|Filtertüten; bild:wasserfilter Brita Filter|Wasserfilter|Filterkartuschen; bild:staubbeutel Staubsaugerbeutel; bild:streichhoelzer Streichhölzer|Zündhölzer;
    bild:feuerzeug Feuerzeug; bild:grillkohle Grillkohle|Holzkohle|Kohle, Briketts|Grillbriketts@lidl; bild:grillanzuender Grillanzünder|Anzünder, Kaminanzünder@baumarkt; 🧵 Nähgarn|Garn|Nähzeug|Faden;
    🧷 Sicherheitsnadeln; 🖼️ Bilderrahmen`,
  Baumarkt: `🔩 Schrauben; bild:duebel Dübel; bild:naegel Nägel; 🪝 Haken; bild:wandfarbe Wandfarbe|Farbe; bild:holzlack Holzlack, Lasur|Holzlasur, Lack, Holzöl; 🖌️ Pinsel; bild:farbrolle Farbrolle;
    bild:schleifpapier Schleifpapier|Sandpapier|Schmirgelpapier; bild:abdeckfolie Abdeckfolie|Malerfolie, Malervlies; bild:klebeband Malerkrepp|Kreppband|Malerband|Abklebeband; 🪛 Schraubendreher|Schraubenzieher;
    bild:bohrer Bohrer; 🔧 Schraubenschlüssel; 🪚 Säge; bild:zange Zange|Kombizange|Rohrzange; 🧰 Werkzeugkasten|Werkzeugkoffer|Werkzeug; 🪜 Leiter|Trittleiter|Stehleiter|Haushaltsleiter|Klappleiter;
    🔦 Taschenlampe; 🥽 Schutzbrille; 🔨 Hammer; bild:fliesenkleber Fliesenkleber, Fugenmörtel; bild:silikon Silikon; bild:spachtel Spachtelmasse; bild:leiste Holzleiste, Kantholz; bild:holzplatte Holzplatte,
    Bretter|Brett, Spanplatte; 🪵 Brennholz|Kaminholz|Feuerholz; 💡 Glühbirnen|LED-Lampe|Glühlampen|Leuchtmittel|LED-Birnen, Lampe; bild:steckdose Steckdose|Wandsteckdose;
    bild:blumenerde Blumenerde|Erde|Pflanzenerde|Gartenerde|Pflanzerde, Anzuchterde, Hochbeeterde, Rasenerde, Rindenmulch|Mulch; bild:samentuete Blumensamen|Samen|Saatgut, Gemüsesamen, Rasensamen|Grassamen;
    bild:blumenzwiebel Blumenzwiebeln, Tulpenzwiebeln; 🪴 Zimmerpflanze|Topfpflanze, Pflanzen; bild:blumentopf Blumentopf, Übertopf, Pflanzkübel|Blumenkübel, Blumenkasten|Balkonkasten; bild:giesskanne Gießkanne;
    bild:gartenschlauch Gartenschlauch|Wasserschlauch|Schlauch; 🧤 Gartenhandschuhe, Arbeitshandschuhe; bild:duenger Dünger; bild:zollstock Zollstock|Meterstab; 🔒 Vorhängeschloss|Schloss, Fahrradschloss,
    Zahlenschloss; bild:fahrradschlauch Fahrradschlauch; 🛞 Winterreifen, Sommerreifen; bild:frostschutz Scheibenfrostschutz|Frostschutz|Frostschutzmittel, Scheibenwischwasser|Wischwasser;
    bild:eiskratzer Eiskratzer|Eisschaber; bild:streusalz Streusalz|Auftausalz|Winterstreu; bild:klebeband2 Klebeband|Tesafilm|Klebestreifen|Klebefilm, Tesa; bild:kabelbinder Kabelbinder;
    bild:sekundenkleber Sekundenkleber|Superkleber, Alleskleber|Kleber|Bastelkleber@andere, Uhu@andere, Holzleim|Leim, Montagekleber`,
  Elektronik: `bild:ladekabel Ladekabel|Handykabel|Aufladekabel, USB-C-Kabel, Lightning-Kabel|iPhone-Kabel, USB-Kabel; bild:netzteil Netzteil; bild:verlaengerung Verlängerungskabel|Verlängerung;
    bild:steckdosenleiste Mehrfachsteckdose|Steckdosenleiste|Steckerleiste|Dreifachstecker; bild:hdmi HDMI-Kabel; 🎧 Kopfhörer, Headset; bild:patronen Druckerpatronen|Druckertinte|Tinte, Toner; 🖨️ Drucker;
    📄 Druckerpapier|Kopierpapier|A4-Papier|Papier; bild:usbstick USB-Stick; bild:sdkarte Speicherkarte|SD-Karte|Micro-SD|Micro-SD-Karte; 🖱️ Computermaus|Maus; ⌨️ Tastatur; 💻 Laptop|Notebook; 🔋 Akkus;
    bild:powerbank Powerbank; 📱 Handy|Smartphone; ⏰ Wecker; bild:handyhuelle Handyhülle|Schutzhülle|Hülle; bild:displayschutz Displayschutz|Displayfolie|Schutzfolie|Panzerglas`,
  Reise: `bild:reisepass Reisepass|Pass; 🪪 Personalausweis|Ausweis|Perso, Führerschein, Krankenkarte|Gesundheitskarte; 💶 Bargeld; 💳 Kreditkarte, EC-Karte|Bankkarte|Girokarte; 🔑 Schlüssel|Hausschlüssel;
    🎫 Tickets|Fahrkarten|Eintrittskarten; 👙 Badesachen|Schwimmsachen, Bikini; 🩱 Badeanzug; 🩴 Flipflops, Badelatschen|Badeschuhe; 🥽 Schwimmbrille; 🤿 Taucherbrille, Schnorchel; bild:luftmatratze Luftmatratze;
    bild:strandtuch Strandtuch|Strandhandtuch|Badehandtuch; 🕶️ Sonnenbrille; 👒 Sonnenhut; ⛱️ Sonnenschirm@lidl; bild:kuehltasche Kühltasche; bild:kuehlakku Kühlakku|Kühlpack; ⛺ Zelt; bild:netzteil Ladegerät;
    bild:reiseadapter Reiseadapter; 🧳 Koffer; 🎒 Rucksack, Turnbeutel; 👕 T-Shirts|Shirts; 👔 Hemd; 👗 Kleid; 🧦 Socken, Strümpfe; bild:strumpfhose Strumpfhose|Feinstrumpfhose@dm; 🩲 Unterwäsche,
    Unterhosen|Slips|Schlüpfer, Boxershorts; 🩳 Kurze Hosen|Shorts, Badehose; 👖 Hose, Jeans; bild:regenjacke Regenjacke; 🧥 Jacke, Winterjacke, Mantel; 🥾 Wanderschuhe; 👟 Schuhe,
    Turnschuhe|Sneaker|Sportschuhe|Hallenschuhe; 👢 Stiefel, Gummistiefel, Winterstiefel; 🧤 Handschuhe; bild:muetze Mütze|Wollmütze|Wintermütze|Beanie; 🧣 Schal; 🧢 Kappe|Cap|Basecap; ☂️ Regenschirm;
    👝 Kulturbeutel; bild:reiseapotheke Reiseapotheke; 📖 Buch; 📷 Kamera`,
  Sonstiges: `💐 Blumen|Blumenstrauß|Schnittblumen; 🌷 Tulpen@lidl; 🌹 Rosen@lidl; 📁 Ordner@andere, Schnellhefter|Hefter@andere, Mappe|Sammelmappe@andere; ✏️ Stifte@andere, Bleistifte@andere, Buntstifte@andere;
    🖊️ Kugelschreiber|Kuli@andere, Fineliner@andere, Füller@andere, Tintenroller@andere; bild:filzstifte Filzstifte|Fasermaler@andere; bild:textmarker Textmarker@andere; 🖍️ Wachsmalstifte|Wachsmaler@andere;
    🎨 Wasserfarben|Farbkasten|Malkasten|Tuschkasten@andere, Acrylfarben@andere; bild:radiergummi Radiergummi|Radierer|Ratzefummel@andere; ✂️ Schere|Bastelschere@andere; bild:klebestift Klebestift@andere,
    Pritt|Pritt Stift|Prittstift@andere; 📏 Lineal@andere; 📓 Schreibblock|Notizblock|Block@andere, Heft|Schulheft@andere, Collegeblock@andere, Notizbuch@andere, Malblock|Zeichenblock@andere;
    bild:haftnotizen Haftnotizen|Post-its|Klebezettel|Haftzettel@andere; 📎 Büroklammern@andere; 📌 Pinnnadeln|Pinnadeln|Reißzwecken|Reißnägel@andere; 📅 Kalender|Terminkalender|Familienplaner@andere;
    🎒 Schulranzen|Ranzen@andere; bild:geschenkpapier Geschenkpapier@dm; 🎁 Geschenk@egal, Geburtstagsgeschenk@egal, Mitbringsel|Mitgebsel@egal; 🎀 Geschenkband|Schleifenband|Schleife@dm;
    bild:geschenktuete Geschenktüte|Geschenktasche@dm; 🏷️ Geschenkanhänger@dm; bild:gutschein Gutschein|Geschenkgutschein|Geschenkkarte|Gutscheinkarte@egal; 💌 Karte|Grußkarte|Glückwunschkarte@dm,
    Geburtstagskarte@dm, Weihnachtskarten@dm, Postkarten@andere, Einladungskarten@dm; 🎈 Luftballons|Ballons@dm; 🎉 Partydeko@dm, Konfetti@dm, Luftschlangen@dm, Girlande@dm; bild:wunderkerze Wunderkerzen@lidl;
    🧨 Böller|Knaller@lidl, Feuerwerk|Silvesterraketen|Raketen@lidl; 🎄 Weihnachtsbaum|Tannenbaum|Christbaum@baumarkt; bild:christbaumkugel Christbaumkugeln|Weihnachtskugeln|Baumkugeln@lidl,
    Christbaumschmuck|Weihnachtsschmuck|Baumschmuck@lidl; bild:lichterkette Lichterkette|Weihnachtsbeleuchtung@baumarkt; 🧸 Kuscheltier|Teddy|Stofftier|Teddybär@egal, Spielzeug@egal; 🧩 Puzzle@egal;
    🎲 Brettspiel|Gesellschaftsspiel@egal; ⚽ Fußball@egal; 🧶 Wolle|Strickwolle@andere; 📰 Zeitung@rewe, Zeitschrift|Illustrierte@rewe; bild:briefmarken Briefmarken@andere;
    ✉️ Briefumschläge|Umschläge|Kuverts@andere, Versandtaschen@andere; bild:paketband Paketband|Packband|Paketklebeband@andere; 📦 Umzugskartons|Karton@baumarkt; bild:pfandbon Pfandbon;
    bild:pfandflaschen Pfandflaschen@egal; 👔 Reinigung@egal; 🚬 Zigaretten|Kippen@rewe`,
};

/** Reihenfolge der Kategorien innerhalb eines Ladens. */
export const KATEGORIEN = Object.keys(LISTE);
export const KATEGORIEZEICHEN = { 'Obst und Gemüse': '🥕', Brot: '🥖', Kühlregal: '🧀', 'Fleisch und Fisch': '🍗', Vorrat: '🥫', Tiefkühl: '🧊', Getränke: '🧃', Drogerie: '🧴', 'Baby und Tier': '🍼', Haushalt: '🧽', Baumarkt: '🔨', Elektronik: '🔌', Reise: '🧳', Sonstiges: '📦' };
const DROGERIE = ['Drogerie', 'Baby und Tier', 'Haushalt'];
const STARTLADEN = { Drogerie: 'dm', 'Baby und Tier': 'dm', Haushalt: 'dm', Baumarkt: 'baumarkt', Elektronik: 'elektronik', Reise: 'egal' };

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
  'Hackfleisch, Rinderhack': 'gemischt, Rind, Bio, 500 g',
  'Windeln': 'Größe 3, Größe 4, Größe 5, Pants',
  'Hundefutter, Katzenfutter': 'nass, trocken, Rind, Huhn',
  'Obst und Gemüse': 'Bio, reif, 500 g, 1 kg', Kühlregal: 'Bio, klein, groß', 'Fleisch und Fisch': 'Bio, frisch, tiefgekühlt, 500 g', 'Baby und Tier': 'klein, groß, Großpackung', Vorrat: 'Bio, klein, groß, Vorratspackung', Tiefkühl: 'vegan, klein, groß', Getränke: 'Flasche, Dose, Kasten',
  Drogerie: 'ohne Duft, Nachfüllpack, Großpackung', Haushalt: 'Nachfüllpack, Großpackung', Reise: 'Handgepäck', '': 'klein, groß, Packung',
});

/** Kennung eines Artikels: Schreibweisen wie „Müsli“ und „Muesli “ fallen zusammen. */
export function normalisiere(name) {
  const text = String(name).toLowerCase().normalize('NFC');
  return kennung(text) || (text.match(/[\p{L}\p{N}]+/gu) || []).join('-'); // ganz in anderer Schrift: „김치“ bleibt, wie es ist
}
const kennung = (text) => text
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/ł/g, 'l')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const liesListe = (liste) => Object.entries(liste).flatMap(([kategorie, text]) =>
  text.split(';').flatMap((gruppe) => {
    const [, symbol, namen] = /^\s*(\S+)\s+([\s\S]+)$/.exec(gruppe);
    return namen.split(',').map((roh) => {
      const [namenteil, laden] = roh.trim().split('@');
      const [name, ...auch] = namenteil.split('|');
      return { name, auch, kategorie, symbol: symbol === '-' ? '' : symbol, stammladen: laden || STARTLADEN[kategorie] || 'lidl' };
    });
  }));
const ARTIKEL = [...liesListe(LISTE), ...liesListe(WEITERE_ARTIKEL)], nachName = new Map(ARTIKEL.map((a) => [a.name, a]));
const liesWoerter = (text) => text.trim().split(/;\s+/).map((z) => { const [name, woerter] = z.split('='); return [nachName.get(name), woerter.split('|')]; });
for (const [a, woerter] of liesWoerter(WOERTER)) a.auch.push(...woerter);
/** Marken behalten ihren Namen. `marke` sagt, was es ist. */
const MARKENARTIKEL = liesWoerter(MARKEN).flatMap(([a, namen]) => namen.map((name) => ({ ...a, name, auch: [], marke: a.name })));
export const KATALOG = [...ARTIKEL, ...MARKENARTIKEL];

const nachMarke = new Map(MARKENARTIKEL.map((a) => [normalisiere(a.name), a])), markeZusammen = new Map([...nachMarke].map(([k, a]) => [k.replaceAll('-', ''), a]));
const nachId = new Map(ARTIKEL.flatMap((a) => [a.name, ...a.auch].map((n) => [normalisiere(n), a])));
for (const [id, a] of [...nachId]) if (id.endsWith('sosse')) { const auch = id.replace(/sosse$/, 'sauce'); if (!nachId.has(auch)) nachId.set(auch, a); } // „Sauce“ schreibt man wie „Soße“
const ENDUNGEN = ['', 'n', 'en', 'e', 'er', 's'];
const ohneUmlaut = (id) => id.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
/** Sehen aus wie Einzahl und Mehrzahl, sind aber zweierlei. Ohne Umlaute, das kürzere zuerst. */
const VERSCHIEDEN = new Set(['kohl kohle', 'kohl kohlen', 'topf topfen', 'topf topfer', 'rose rosen', 'heft hefter', 'schal schaler', 'toast toaster', 'drucker drucken', 'schal schale', 'schal schalen', 'lack lacken', 'pass passe', 'maus mauser', 'schampu schampus']);
/** Nur Einzahl und Mehrzahl desselben Wortes: Banane/Bananen, Taschentuch/Taschentücher, aber nicht Schrauber/Schrauben oder Ei/Eis. */
export function gleichesWort(a, b) {
  const [kurz, lang] = [ohneUmlaut(a), ohneUmlaut(b)].sort((x, y) => x.length - y.length);
  return kurz.length >= 4 && lang.startsWith(kurz) && ENDUNGEN.includes(lang.slice(kurz.length)) && !VERSCHIEDEN.has(`${kurz} ${lang}`);
}

const ohneUmlaute = new Map([...nachId.keys()].reverse().map((k) => [ohneUmlaut(k), k]));
/** Getrennt oder zusammen, mit oder ohne Bindestrich: „Protein Shake“ und „Tshirts“ sind Proteinshake und T-Shirts. */
const nachZusammen = new Map([...nachId].reverse().map(([k, a]) => [k.replaceAll('-', ''), a]).filter(([k]) => k.length >= 4));

/** Einzahl und Mehrzahl auf einen Stamm bringen: Zahnbürste/Zahnbürsten, Taschentuch/Taschentücher. */
const stamm = (id) => ohneUmlaut(id.replace(/(en|er|n|e|s)$/, ''));
const nachStamm = new Map([...nachId].reverse().map(([id, a]) => [stamm(id), [id, a]]).filter(([s]) => s.length >= 4));
function ausStamm(id) {
  const [k, a] = nachStamm.get(stamm(id)) || nachStamm.get(id) || [];
  return a && !VERSCHIEDEN.has([ohneUmlaut(k), ohneUmlaut(id)].sort((x, y) => x.length - y.length).join(' ')) ? a : undefined;
}

/** Diese Namen treffen nur als eigenes Wort: „Medikamente“ ist keine „Ente“, „Alkohol“ kein „Kohl“, ein „Bratschlauch“ weder „Lauch“ noch „Gartenschlauch“. */
const NUR_GANZ = new Set(`wurzeln glaeser teller tassen kamm serum mohn tablet leber ente farbe lauch schlauch kohl kohle lamm papier lappen samen bohnen erde pass maus karte karten block lampe leiter garn wolle hemd schal kappe brille brett messer zange
 weizen mate watte pfanne topf eisen sauger korn knochen becher kapseln pants karton buerste puder eimer spiesse tabs pods huelle wischer helles besen salat minze hirse`.split(/\s+/));
/** Wortenden, die etwas anderes meinen, als sie sagen. Ohne Artikel dahinter: lieber kein Bild als ein falsches. Der erste Treffer gilt. */
const SONST = [
  [/(?:hecht|barsch|zander|schollen|dorsch|pangasius|makrelen|forellen|heilbutt|lachs|fisch)(?:filets?|steaks?)$/, 'Fischfilet'], [/(?:blatt|pflueck|schnitt|roemer|butter|batavia|fertig)salate?$/, 'Salat'], [/salate?$/, 'Feinkostsalat'],
  [/(?:foto|kopier|druck)papier$/, 'Druckerpapier'], [/(?:een|er|saat|topf|palmen|tomaten|gemuese|rosen|balkon)erde$/, 'Blumenerde'], [/(?:tomaten|salat|kraeuter|gurken|moehren|karotten|radieschen|kuerbis|paprika)samen$/, 'Blumensamen'],
  [/(?:kneif|spitz|flach|beiss|wasserpumpen)zange$/, 'Zange'], [/(?:brot|steak|koch|gemuese|taschen|fleisch|schael)messer$/, 'Küchenmesser'], [/(?:haehnchen|puten|gemuese|rinder|schweine|kaese)spiesse?$/, 'Grillspieße'],
  [/(?:dankes|hochzeits|oster|trauer|genesungs|tauf|muttertags|valentins|abschieds)karten?$/, 'Karte'], [/(?:brat|grill|wok|crepe)pfannen?$/, 'Pfanne'], [/(?:suppen|nudel|spargel|schmor)topf$/, 'Kochtopf'], [/funkmaus$/, 'Computermaus'], [/(?:wasser|farb)eimer$/, 'Putzeimer'], [/espressobohnen$/, 'Kaffeebohnen'], [/dampfnudeln?$/, 'Knödel'],
  [/hustensirup$/, 'Hustensaft'], [/haarlack$/, 'Haarspray'], [/kirschwasser$/, 'Schnaps'], [/riegel$/, 'Müsliriegel'], [/schorlen?$/, 'Apfelschorle'], [/beereis$/, 'Eis'],
  [/preis$|(?<!c)kreis$|(?:heil|un)erde$|schwimmnudeln?$|(?:saege|knochen)mehl$|(?:kunst|finger|fuss|reiss)naegel$|franzbranntwein$|(?:buegel|sprueh)staerke$|(?:zitronen|schokoladen|haselnuss|maronen|kokos|torten)creme$|zungenreiniger$|zuendkerzen?$|aufkleber$|nasenspuelung$|heckenschere$|(?:sim|payback|kunden|speicher|bonus|paypal)-karten?$/, null],
];
/** Kurze Namen, die trotzdem am Wortende gelten, mit den Wörtern, die nur so aussehen: Ausweis und Glatteis sind kein Eis. */
const KURZ = [[/(?<!^|frot|komi)tee$/, 'tee'], [/(?<!^|[rw]|gl|glatt|trocken)eis$/, 'eis'], [/(?<!^|alt|motor|maschinen|haar|duft|heiz|lampen|getriebe|ketten|moebel|holz)oel$/, 'oel']];
/** Die Wortenden der Zusammensetzungen, auch in Einzahl und Mehrzahl: „Zahnbürsten“ findet „Kinderzahnbürste“. Der echte Name geht vor. */
const nachEnde = new Map();
{
  const lang = [...nachId].filter(([k]) => k.length >= 4 && !NUR_GANZ.has(k)), merke = (v, a) => { if (!NUR_GANZ.has(v) && !nachEnde.has(v)) nachEnde.set(v, a); };
  for (const [k, a] of lang) merke(ohneUmlaut(k), a);
  for (const [k, a] of lang) {
    const o = ohneUmlaut(k), einzahl = /[elr]n$|[^aeious]s$|(?:stift|spiess|sack)e$/.test(o) ? o.slice(0, -1) : o.replace(/(?<=tuch|glas|blatt|band)er$/, '');
    for (const v of [einzahl, `${o}n`, `${o}en`, `${o}e`, `${o}s`]) if (v.length >= 5) merke(v, a);
  }
}
/** undefined: steht nicht in der Tafel. null: bewusst kein Bild. */
const sonst = (id) => { const s = SONST.find(([muster]) => muster.test(id)); return s && (s[1] ? nachId.get(normalisiere(s[1])) : null); };
function amEnde(wort) {
  const anders = sonst(wort);
  if (anders !== undefined) return anders;
  const o = ohneUmlaut(wort);
  for (let i = 1; o.length - i >= 4; i++) { const a = nachEnde.get(o.slice(i)); if (a) return a; }
  return nachId.get(KURZ.find(([muster]) => muster.test(wort))?.[1]);
}
const erstes = (liste, suche) => { for (const x of liste) { const a = suche(x); if (a !== undefined) return a; } };
/** „Zeug gegen Kalk“ bekommt das Bild vom Entkalker, nicht das vom ersten bekannten Wort. */
const UMSCHRIEBEN = /^(?:(?:so|ein|eine|das|die|der)-)*(?:et|irgend|irgendet)?(?:was|zeugs?|sachen?|dings?|dinger|mittel)-/;
function suchen(name) {
  const id = normalisiere(name), w = id.split('-'), haupt = /^(.+?)\s+(?:für|fürs|mit|ohne|zum|zur|aus|im|in|von|vom)\s/iu.exec(name); // „Öl zum Braten“ ist Öl, „Eis mit Sahne“ ist Eis
  if (!id) return;
  const stellen = w.flatMap((_, i) => w.slice(i).map((_, n) => w.slice(i, i + n + 1).join('-'))).sort((a, b) => b.length - a.length);
  // Mit Bindestrich zählt das letzte Glied: Rote-Bete-Saft ist ein Saft, eine SIM-Karte keine Grußkarte.
  const glied = /\p{L}-\p{L}+\s*$/u.test(name) && (sonst(id) !== undefined ? sonst(id) : nachId.get(w.at(-1)));
  return katalogArtikel(id) || (UMSCHRIEBEN.test(id) && katalogArtikel(zweck(id)[0] || '')) || (w.length === 2 && zusammensetzungen(w).map((v) => nachId.get(v) || nachZusammen.get(v)).find(Boolean)) || (haupt && suchen(haupt[1])) || ausStamm(id) || fastSo(id, 8) || (glied === null ? null : glied || erstes(stellen, (x) => nachId.get(x)) || erstes(stellen, (x) => katalogArtikel(x) || ausStamm(x)) || erstes(w.toReversed(), amEnde) || erstes(stellen, (x) => nachMarke.get(x)) || (sonst(id) === null ? null : fastSo(id, 4)));
}
/** Alle Namen mit ihren Artikeln, für Tippfehler und nach Gehör Geschriebenes. Erst gebaut, wenn es gebraucht wird. */
let aehnliche;
export const aehnlicheArtikel = (id) => (aehnliche ??= verzeichnis([...nachId, ...nachMarke]))(id);
/** Eigene Wörter, die nur klingen wie ein Artikel. */
const KLINGT_NUR_SO = new Set(['feder', 'federn']);
/** Nur ein Tippfehler, und nur ein Artikel kommt infrage: Dann stimmt auch das Bild. Bei kurzen Wörtern muss es gleich klingen. */
function fastSo(id, ab) {
  if (id.replaceAll('-', '').length < ab || KLINGT_NUR_SO.has(id)) return;
  const [a, b] = aehnlicheArtikel(id), n = id.length;
  if (!a || a.halb || a.wert > (n < 6 ? 0.45 : n < 8 ? 0.8 : n < 12 ? 1.05 : 1.5)) return;
  return !b || b.halb || b.ziel.symbol === a.ziel.symbol || b.wert - a.wert >= 0.3 ? a.ziel : undefined;
}
/** „Drucker ist leer“: Gemeint ist etwas anderes, als dasteht. */
export const meintAnderes = (name, artikel) => { const n = zweck(normalisiere(name)); return n.length > 0 && !n.includes(artikel); };
/** Was könnte mit einer Umschreibung gemeint sein? Das Wahrscheinlichste zuerst. */
export function gemeinteArtikel(name) {
  const id = normalisiere(name), blank = ohneFloskeln(id), kern = kernwoerter(id), aus = new Set(), dazu = (a) => { if (a) aus.add(a); };
  if (!id) return [];
  for (const v of zusammensetzungen(kern)) dazu(nachId.get(v) || nachZusammen.get(v));
  for (const n of zweck(id)) dazu(katalogArtikel(n)); // vor dem Weglassen: „Drucker ist leer“ meint Patronen
  if (blank && blank !== id) dazu(katalogArtikel(blank.replaceAll('-', ' ')));
  dazu(treffer(name)); if (blank) dazu(treffer(blank.replaceAll('-', ' ')));
  for (const w of kern) dazu(katalogArtikel(w));
  if (!aus.size) for (const w of [kern.join('-'), ...kern]) { const [a] = w.length > 3 ? aehnlicheArtikel(w) : []; if (a && !a.halb && a.wert <= 1.1) dazu(a.ziel); }
  return [...aus];
}
/** Erst der ganze Name (auch Einzahl), dann ein enthaltenes Wort, dann ein Wortende, immer das längste. Mitten im Wort trifft nichts, damit „Preiselbeere“ kein „Eis“ wird. */
const gemerkt = new Map();
function treffer(name) {
  if (!gemerkt.has(name)) { if (gemerkt.size > 5000) gemerkt.clear(); gemerkt.set(name, suchen(name) || undefined); }
  return gemerkt.get(name);
}

/** Der Artikel der Liste, der genau so heißt: Hauptname, anderer Name, Einzahl/Mehrzahl davon oder nur anders zusammengeschrieben. Sonst null. */
export function katalogArtikel(name) {
  const id = normalisiere(name);
  const o = ohneUmlaut(id), kandidaten = ENDUNGEN.flatMap((e) => [o + e, ...(o.endsWith(e) ? [o.slice(0, o.length - e.length)] : [])]);
  const k = kandidaten.map((x) => ohneUmlaute.get(x)).find((x) => x && gleichesWort(x, id));
  return nachId.get(id) || nachId.get(k) || nachZusammen.get(id.replaceAll('-', '')) || nachMarke.get(id) || markeZusammen.get(id.replaceAll('-', '')) || null;
}

export function imKatalog(name) {
  const a = treffer(name);
  return a ? { kategorie: a.kategorie, symbol: a.symbol, stammladen: a.stammladen } : { kategorie: 'Sonstiges', symbol: '', stammladen: 'lidl' };
}

// „0,0“ und „2,5 l“ enthalten selbst ein Komma: getrennt wird nur an Komma plus Leerzeichen.
const DETAIL_TAFEL = new Map(DETAILS.flatMap(([namen, werte]) => namen.split(', ').map((n) => [n, werte.split(', ')])));
export function detailsVon(name, kategorie) {
  const a = treffer(name);
  return DETAIL_TAFEL.get(a?.marke || a?.name) || DETAIL_TAFEL.get(kategorie || a?.kategorie) || DETAIL_TAFEL.get('');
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
const WEITERE = { 'Obst und Gemüse': '🥗', Brot: '🥞', Kühlregal: '🍣 🥟', 'Fleisch und Fisch': '🦀 🦞 🦪', Vorrat: '🥘 🍲 🍛 🍮 🍭 🥫 🫙', Tiefkühl: '🍧', Getränke: '🍷 🍹 🍸 🍾 🧋', Drogerie: '🧷 💈', 'Baby und Tier': '🍼 👶 🐱 🐶 🐟 🐹', Haushalt: '🪣 🧤', Baumarkt: '🔧 🪚 🪜 🧰', Elektronik: '💻 📺 ⏰', Reise: '✈️ 🚗 🏕️', Sonstiges: '🧸 🎈 🎉 🎂 🪑 🛏️ 🖼️ 👗 👟 ⚽ ✉️ 🛒 ❤️ ⭐' };
export const SYMBOLE = Object.fromEntries(KATEGORIEN.map((k) => [k, [...new Set([...KATALOG.filter((a) => a.kategorie === k).map((a) => a.symbol), ...WEITERE[k].split(' ')])]]));
const NAMEN = new Map(KATALOG.toReversed().map((a) => [a.symbol, a.name]));
/** Wie ein eigenes Bild heißt, für die Vorlesefunktion. Emojis kennt das Gerät selbst. */
export const symbolName = (symbol) => (symbol.startsWith('bild:') ? NAMEN.get(symbol) || '' : '');

/** Das erste Emoji aus einer Eingabe, sonst ''. */
export function emojiAus(text) {
  const teile = [...new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(String(text))].map((t) => t.segment);
  return teile.find((t) => /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|\u20e3/u.test(t)) || '';
}

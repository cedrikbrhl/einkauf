// Kauyo: wie man Artikel noch nennt. Ergänzt die Artikelliste in katalog.js.
/** Andere Namen: Artikel=Wort|Wort. */
export const WOERTER = `
  Orangen=Apfelsinen; Äpfel=Apples; Limetten=Limonen; Kaki=Sharonfrucht; Grapefruit=Pampelmuse; Tomaten=Pomodori; Cherrytomaten=Kirschtomaten|Cocktailtomaten;
  Zucchini=Zucchetti; Paprika=Paprikaschoten; Chili=Peperoncini; Möhren=Wurzeln; Kartoffeln=Grumbiere|Erdbirnen; Drillinge=Babykartoffeln; Süßkartoffeln=Bataten|Sweet Potato;
  Rote Bete=Rote Rüben|Randen; Steckrüben=Kohlrüben; Kopfsalat=Häuptelsalat; Romanasalat=Römersalat; Eisbergsalat=Eisberg; Feldsalat=Nüsslisalat; Rucola=Rauke;
  Grünkohl=Braunkohl|Federkohl; Weißkohl=Kabis; Wirsing=Wirz; Rosenkohl=Kohlsprossen; Kohlrabi=Oberrüben; Stangensellerie=Bleichsellerie|Selleriestangen;
  Sellerie=Sellerieknolle; Frühlingszwiebeln=Jungzwiebeln; Ingwer=Ingwerwurzel; Aubergine=Melanzani|Patlican; Hokkaido=Hokkaidokürbis; Champignons=Egerlinge;
  Zuckerschoten=Kefen; Petersilie=Peterli; Koriander=Cilantro|Koriandergrün; Minze=Nanaminze; Obstsalat=Fruchtsalat; Brot=Ekmek; Knäckebrot=Knäcke; Baguette=Stangenbrot|Stangenweißbrot;
  Laugengebäck=Laugenbrötchen|Laugensemmeln; Fladenbrot=Khubz|Dönerbrot; Naan=Naanbrot; Pita=Pitabrot; Croissants=Gipfeli|Kipferl|Hörnchen|Krosong|Kroasong; Hefezopf=Striezel|Züpfe;
  Rosinenstuten=Rosinenbrot; Berliner=Faschingskrapfen|Berliner Pfannkuchen; Zimtschnecken=Cinnamon Rolls; Schokobrötchen=Pain au Chocolat; Sandwich=Belegtes Brötchen;
  Sojamilch=Soy Milk; Hafermilch=Oat Milk|Hafergetränk; Mandelmilch=Almond Milk; Pflanzendrink=Vegane Milch|Pflanzliche Milch|Milchalternative; Milch=Milk;
  Proteinshake=Eiweißdrink; Quark=Twaróg; Magerquark=Magertopfen; Frischkäse=Cream Cheese; Philadelphia=Philly; Zaziki=Cacik; Guacamole=Avocadocreme; Kartoffelsalat=Erdäpfelsalat;
  Krautsalat=Kohlsalat; Weinblätter=Sarma; Vegane Butter=Pflanzenbutter|Pflanzliche Butter; Veganer Käse=Käseersatz|Pflanzlicher Käse; Käse=Cheese|Peynir;
  Gruyère=Greyerzer; Harzer Käse=Handkäse; Reibekäse=Raspelkäse; Toastkäse=Burgerkäse; Käsescheiben=Käseaufschnitt; Blauschimmelkäse=Edelpilzkäse; Halloumi=Hellim;
  Feta=Griechischer Käse; Schafskäse=Weißkäse|Weißer Käse; Parmesan=Parmigiano|Parmesankäse; Räuchertofu=Geräucherter Tofu; Vegane Würstchen=Tofuwürstchen|Sojawürstchen;
  Vegane Bratwurst=Veggie Bratwurst|Vegetarische Bratwurst; Vegane Wurst=Veggie Wurst|Vegetarische Wurst; Veganer Aufschnitt=Vegetarischer Aufschnitt; Burger Patties=Burgerfleisch;
  Gemüsebratlinge=Gemüsefrikadellen|Vegetarische Frikadellen|Vegane Frikadellen; Veganes Hähnchen=Vegan Chicken; Frische Pasta=Frische Nudeln; Hefeteig=Germteig;
  Pfannkuchen=Plinsen; Sprühsahne=Sahnespray|Dosensahne; Eier=Eggs; Hackfleisch=Kiyma; Rinderhack=Rinderhackfleisch|Ground Beef; Putenhack=Putenhackfleisch|Hähnchenhack;
  Hähnchenbrust=Chicken Breast|Pouletbrust|Hühnerfilet; Putenfleisch=Truthahn|Truthahnfleisch; Hähnchen=Chicken|Poulet|Pollo; Hähnchenschenkel=Hühnerkeulen|Hühnerschenkel|Drumsticks;
  Hähnchenstreifen=Chicken Strips; Rindfleisch=Beef; Entrecôte=Ribeye; Schweinebauch=Wammerl; Kotelett=Karbonade; Kassler=Geselchtes; Gulasch=Gulaschfleisch;
  Rippchen=Ripperl; Eisbein=Haxn; Frikadellen=Fleischlaberl|Faschierte Laibchen; Hackbällchen=Meatballs|Fleischbällchen|Hackfleischbällchen; Cevapcici=Cevapi;
  Bratwurst=Bratwürstchen|Grillwürstchen; Krakauer=Polnische Wurst; Würstchen=Würstel; Wiener=Wiener Würstchen; Wurst=Kielbasa; Fleischwurst=Extrawurst; Kinderwurst=Bärchenwurst;
  Kochschinken=Gekochter Schinken; Rohschinken=Roher Schinken|Geräucherter Schinken; Serranoschinken=Jamón; Speck=Salo|Boczek; Bacon=Frühstücksspeck|Speckstreifen;
  Speckwürfel=Würfelspeck; Blutwurst=Flönz|Blunzn; Kabeljau=Skrei; Lachs=Salmon; Räucherlachs=Geräucherter Lachs|Smoked Salmon; Thunfisch=Tuna|Thon; Sardellen=Sardellenfilets;
  Matjes=Matjesfilet; Garnelen=Crevetten|Prawns|Karides; Krabben=Krabbenfleisch; Meeresfrüchte=Seafood; Nudeln=Teigwaren|Makarna; Fusilli=Spirelli; Bandnudeln=Fettuccine|Breite Nudeln;
  Spätzle=Knöpfle; Lasagneplatten=Lasagnenudeln; Udon=Udonnudeln; Reisnudeln=Reisfadennudeln; Mie-Nudeln=Woknudeln|Asianudeln; Instantnudeln=Maggi Nudeln;
  Basmatireis=Basmati; Risottoreis=Risotto; Polenta=Maisgrieß; Porridge=Haferbrei|Haferschleim; Granola=Knuspermüsli; Grieß=Hartweizengrieß; Kichererbsen=Chickpeas|Nohut;
  Linsen=Tellerlinsen; Kidneybohnen=Rote Bohnen; Dicke Bohnen=Puffbohnen; Sojaschnetzel=Sojagranulat; Gehackte Tomaten=Polpa; Ganze Tomaten=Pelati; Tomatenmark=Tomatenpaste;
  Tomatensoße=Sugo|Spaghettisoße; Bolognese=Bolo|Hackfleischsoße; Bratensoße=Braune Soße; Kokosmilch=Coconut Milk|Kokosnussmilch; Kokosöl=Kokosnussöl; Dosenmais=Mais aus der Dose;
  Getrocknete Tomaten=Trockentomaten; Oliven=Zeytin; Olivenöl=Olio; Sonnenblumenkerne=Cekirdek; Frittieröl=Frittierfett; Kürbiskernöl=Kernöl; Butterschmalz=Bratbutter|Geklärte Butter;
  Balsamico=Balsamessig; Sojasoße=Soy Sauce; Ketjap Manis=Süße Sojasoße; Worcestersoße=Worcestershiresoße; Reisessig=Sushi-Essig; Sambal Oelek=Sambal; Gewürzgurken=Pickles|Spreewaldgurken|Gurken im Glas;
  Cornichons=Gürkchen; Sauerkirschen=Weichseln|Kirschen im Glas; Piment=Neugewürz; Gewürzmischung=Würzmischung; Paprikapulver=Paprika edelsüß|Paprikagewürz;
  Kreuzkümmel=Kimyon; Hefeflocken=Nährhefe; Italienische Kräuter=Pizzagewürz; Lorbeerblätter=Lorbeer; Curry=Currygewürz; Gemüsebrühe=Gekörnte Brühe; Speisestärke=Stärkemehl;
  Paniermehl=Semmelmehl|Panade; Süßstoff=Zuckerersatz|Süßungsmittel; Puderzucker=Staubzucker; Hefe=Germ|Lievito; Natron=Baking Soda|Speisesoda; Kuchenglasur=Schokoladenglasur;
  Backschokolade=Kochschokolade; Schokotropfen=Schokochips|Chocolate Chips; Bunte Streusel=Liebesperlen; Agar-Agar=Vegane Gelatine; Löffelbiskuits=Biskotten;
  Marzipan=Marzipanrohmasse; Agavendicksaft=Agavensirup; Ahornsirup=Maple Syrup; Marmelade=Konfi|Fruchtaufstrich|Gsälz; Pflaumenmus=Powidl|Zwetschgenmus;
  Apfelmus=Apfelmark|Apfelkompott; Senf=Mostrich; Knoblauchsoße=Dönersoße; Salatdressing=Vinaigrette; Remoulade=Sauce Tartare|Tartarsoße; Erdnussmus=Peanut Butter|Erdnusscreme;
  Cashews=Cashewnüsse; Gemahlene Mandeln=Geriebene Mandeln; Walnüsse=Baumnüsse; Rosinen=Weinbeeren; Trockenfrüchte=Getrocknete Früchte; Trockenpflaumen=Getrocknete Pflaumen;
  Chiasamen=Chia; Schokolade=Schoggi|Chocolate; Überraschungseier=Kinder Überraschung; Schokoeier=Schokoladeneier; Nussnougatcreme=Haselnusscreme|Schokoaufstrich;
  Kakao=Heiße Schokolade; Kekse=Guetzli; Plätzchen=Guatsle|Weihnachtsgebäck|Weihnachtskekse; Butterkekse=Petit Beurre; Bonbons=Zeltli; Süßigkeiten=Schleckzeug|Süßwaren|Naschkram;
  Lutscher=Lollipop; Lakritz=Bärendreck; Snacks=Knabbergebäck|Knabberkram|Salzgebäck; Nachos=Maischips; Suppe=Corba; Kartoffelpüree=Kartoffelstock|Stampfkartoffeln;
  Croutons=Brotwürfel; Lebkuchen=Honigkuchen; Eis=Glace|Gelato|Ice Cream; Kartoffelpuffer=Reibeplätzchen|Rievkooche|Latkes; Chicken Nuggets=Chicken McNuggets;
  TK-Gemüse=Gefriergemüse|Gefrorenes Gemüse; TK-Erbsen=Gefrorene Erbsen; TK-Bohnen=Gefrorene Bohnen|TK-Brechbohnen|TK-Prinzessbohnen|TK grüne Bohnen|Grüne Bohnen TK|Bohnen TK; TK-Rosenkohl=Gefrorener Rosenkohl|TK-Kohlsprossen|Rosenkohl TK; TK-Spinat=Gefrorener Spinat; Rahmspinat=Spinat mit Blubb; TK-Beeren=Gefrorene Beeren;
  Wokgemüse=Asiagemüse; Piroggen=Wareniki; Frühlingsrollen=Spring Rolls; Kaffee=Filterkaffee|Kaffeepulver; Kaffeekapseln=Nespressokapseln; Espresso=Espressopulver;
  Löslicher Kaffee=Pulverkaffee; Gezuckerte Kondensmilch=Condensed Milk; Kaffeesahne=Kaffeerahm|Kaffeeobers; Tee=Teebeutel|Cay; Schwarztee=Schwarzer Tee;
  Pfefferminztee=Minztee|Minzetee; Fencheltee=Fenchel-Anis-Kümmel-Tee; Grüntee=Grüner Tee; Wasser=Wasserkasten; Saft=Juice; Trinkpäckchen=Saftpäckchen; Orangensaft=O-Saft|Orange Juice|Apfelsinensaft;
  Cola=Coke; Cola Zero=Coke Zero; Cola Light=Diet Coke; Softdrinks=Erfrischungsgetränke|Süßgetränke; Limonade=Kracherl; Eistee=Ice Tea|Iced Tea; Spezi=Colamix;
  Mate=Matetee; Bier=Gerstensaft|Piwo|Bira; Bierkasten=Kiste Bier|Bierkiste; Alkoholfreies Bier=Bier alkoholfrei; Wein=Vino; Weinschorle=Gespritzter; Sekt=Schaumwein;
  Champagner=Schampus; Secco=Perlwein; Wodka=Vodka; Schnaps=Obstler|Spirituosen; Kräuterlikör=Magenbitter; Zahnpasta=Toothpaste; Zahnbürstenköpfe=Ersatzbürsten|Zahnbürstenaufsätze;
  Zahnseide=Zahnseidesticks; Mundspülung=Mouthwash; Interdentalbürsten=Zahnzwischenraumbürsten; Duschgel=Duschzeug|Duschbad|Duschcreme|Shower Gel; Bodylotion=Körpercreme|Bodymilk;
  Make-up-Entferner=Abschminkzeug; Sonnencreme=Sunscreen|Sunblocker|Sonnenschutzcreme|Sonnenöl; Creme=Hautcreme; Haarwachs=Haarpomade; Haarklammern=Haarclips; Deo=Deodorant|Deostick;
  Parfüm=Eau de Toilette|Eau de Parfum; Taschentücher=Schnupftücher|Nastücher|Sacktücher|Zellstofftücher; Wattestäbchen=Ohrenputzer; Feuchtes Toilettenpapier=Feuchttoilettenpapier|Feuchtes WC-Papier|Häuslpapier;
  Mullbinden=Elastische Binde; Verbandskasten=Erste-Hilfe-Kasten; Wundsalbe=Wundheilsalbe; Desinfektionsmittel=Desinfektion; Mückenspray=Gelsenspray|Mosquitospray; Vitamin B12=B12;
  Aspirin=ASS; Medikamente=Medizin; Fiebersaft=Ibusaft; Halsbonbons=Halspastillen|Salbeibonbons; Halstabletten=Halswehtabletten; Wärmflasche=Bettflasche;
  Kondome=Präservative; Make-up=Schminke; Babybrei=Obstbrei; Fläschchen=Nuckelflasche; Schnuller=Nuggi; Wundschutzcreme=Windelsalbe|Popocreme; Hundefutter=Hundetrockenfutter|Hundenassfutter;
  Katzenfutter=Katzentrockenfutter; Kotbeutel=Kacktüten; Toilettenpapier=Hygienepapier; Küchenrolle=Papiertücher|Haushaltspapier; Bettwäsche=Bettzeug|Bettbezug; Spannbettlaken=Leintuch|Betttuch|Spannbetttuch;
  Kopfkissen=Kopfpolster; Bettdecke=Federbett; Müllbeutel=Kehrichtsäcke; Biobeutel=Biomülltüten|Kompostierbare Müllbeutel; Schwämme=Putzschwamm; Topfreiniger=Drahtschwamm;
  Putzlappen=Bodenwischtuch; Staubtücher=Staublappen; Spültücher=Geschirrlappen; Spülmittel=Spülzeug; Allzweckreiniger=Haushaltsreiniger; Reiniger=Reinigungsmittel|Putzzeug;
  Entkalker=Antikalk; Badreiniger=Badezimmerreiniger; Glasreiniger=Fensterputzmittel; Scheuermilch=Scheuerpulver; Handfeger=Bartwisch; Kehrblech=Müllschippe;
  Putzeimer=Kübel; Wäscheklammern=Wäscheklupperl; Gummihandschuhe=Spülhandschuhe; Einweghandschuhe=Nitrilhandschuhe; Waschpods=Waschkapseln|Waschtabs; Wäscheparfüm=Duftperlen;
  Spülmaschinentabs=Geschirrtabs|Spülmaschinentabletten; Backpapier=Backtrennpapier; Alufolie=Aluminiumfolie; Frischhaltefolie=Lebensmittelfolie; Gefrierbeutel=Tiefkühlbeutel;
  Zipperbeutel=Ziplock|Druckverschlussbeutel; Frühstücksbeutel=Frühstückstüten|Sandwichbeutel; Frischhaltedosen=Aufbewahrungsdosen; Brotdose=Jausenbox|Vesperdose|Znünibox;
  Strohhalme=Röhrli; Pappteller=Plastikteller; Brita Filter=Brita; Streichhölzer=Zündhölzli; Bilderrahmen=Fotorahmen; Wandfarbe=Dispersionsfarbe; Farbrolle=Malerrolle;
  Abdeckfolie=Abdeckplane; Malerkrepp=Kreppklebeband|Krepp; Schraubenschlüssel=Maulschlüssel|Gabelschlüssel; Fugenmörtel=Fugenmasse; Glühbirnen=LED|Energiesparlampe;
  Zollstock=Gliedermaßstab; Streusalz=Tausalz; Klebeband=Tixo|Tape; Alleskleber=Klebstoff|Klebe; USB-C-Kabel=USB-C; Mehrfachsteckdose=Mehrfachstecker|Dreifachsteckdose;
  HDMI-Kabel=HDMI; Kopfhörer=Earbuds|In-Ears; Druckerpatronen=Tintenpatronen|Patronen; USB-Stick=Speicherstick; Akkus=Wiederaufladbare Batterien; Powerbank=Zusatzakku|Externer Akku;
  Handy=Mobiltelefon|Natel; Displayschutz=Schutzglas; Krankenkarte=Versichertenkarte; Bargeld=Geld; EC-Karte=Bankomatkarte; Tickets=Fahrscheine; Badelatschen=Schlappen;
  Kühltasche=Kühlbox; Ladegerät=Charger; Koffer=Trolley; Regenjacke=Regenmantel; Kappe=Käppi|Schirmmütze; Regenschirm=Schirm; Kulturbeutel=Waschbeutel|Kosmetiktasche;
  Kamera=Fotoapparat; Buntstifte=Farbstifte; Füller=Füllfederhalter; Filzstifte=Filzer; Textmarker=Leuchtstift; Notizbuch=Kladde; Schulranzen=Schultasche|Schulrucksack|Tornister;
  Geschenk=Präsent; Wunderkerzen=Sternspritzer; Böller=Kracher; Christbaumschmuck=Weihnachtsdeko; Kuscheltier=Plüschtier; Spielzeug=Spielsachen; Pfandbon=Leergutbon;
  Pfandflaschen=Leergut; Zigaretten=Tschick; Shampoo=Schampu; Pommes=Pommfritz; Batterien=Mignonzellen`;
/** Marken behalten ihren Namen, bekommen aber Bild und Laden vom Artikel. Sie zählen nur, wenn sonst nichts passt: „Barilla Pesto“ ist Pesto. */
export const MARKEN = `
  Knäckebrot=Wasa; Brötchen=Knack und Back; Sojamilch=Alpro; Hafermilch=Oatly; Milch=MinusL; Joghurt=Activia|Fruchtzwerge|Landliebe; Frischkäse=Exquisa|Bresso|Almette|Boursin;
  Pudding=Dany Sahne|Monte; Margarine=Lätta|Becel|Sanella; Vegane Butter=Alsan; Butter=Kerrygold; Kräuterbutter=Meggle; Veganer Käse=Simply V|Violife; Käse=Babybel;
  Camembert=Géramont; Blauschimmelkäse=Cambozola; Feta=Patros; Schafskäse=Salakis; Mozzarella=Galbani; Tofu=Taifun; Veganer Aufschnitt=Rügenwalder; Burger Patties=Beyond Meat;
  Veganes Hähnchen=Planted; Blätterteig=Tante Fanny; Kochcreme=Cremefine; Würstchen=Meica; Thunfisch=Saupiquet|Rio Mare; Nudeln=Barilla; Spaghetti=Miracoli;
  Instantnudeln=Indomie|Buldak|5-Minuten-Terrine; Reis=Uncle Ben's|Ben's Original; Haferflocken=Kölln; Cornflakes=Frosties|Cini Minis|Smacks|Kellogg's; Tomatenmark=Oro di Parma;
  Dosenmais=Bonduelle; Ketchup=Heinz|Hela; Olivenöl=Bertolli; Öl=Mazola; Bratfett=Biskin; Sojasoße=Kikkoman; Gewürzmischung=Fondor|Aromat|Vegeta|Ankerkraut;
  Gewürze=Ostmann; Fix-Tüte=Knorr; Speisestärke=Maizena; Xylit=Xucker; Marzipan=Niederegger; Marmelade=Zentis|Schwartau|Bonne Maman; Senf=Bautzner; Mayo=Miracel Whip|Hellmanns|Thomy;
  Nüsse=Seeberger; Erdnüsse=Ültje; Schokolade=Lindt|Toblerone|Tony's Chocolonely|Yogurette|Merci; Pralinen=Ferrero Rocher|Raffaello|Mon Chéri|Toffifee|After Eight;
  Schokolinsen=M&M's; Kakao=Ovomaltine; Müsliriegel=Corny; Schokoriegel=Duplo|Hanuta|Bounty|Knoppers|Kinder Bueno|Balisto|Lion|Kinder Country; Kekse=Oreo|Prinzenrolle|Biscoff|Choco Leibniz|Bahlsen;
  Butterkekse=Leibniz; Zwieback=Brandt; Fruchtgummi=Katjes; Bonbons=Nimm2|Werther's|Maoam|Mentos|Tic Tac; Lutscher=Chupa Chups; Kaugummi=Wrigley's|Orbit;
  Chips=Funny Frisch|Chio|Lay's|Pom-Bär; Nachos=Doritos; Kartoffelpüree=Pfanni; Eis=Ben & Jerry's|Häagen-Dazs|Mövenpick|Cornetto|Langnese; Wassereis=Calippo;
  Pizza=Dr. Oetker|Ristorante|Wagner|Gustavo Gusto; Pommes=McCain; Fischstäbchen=Iglo|Käpt'n Iglo; TK-Gemüse=Frosta; Kaffee=Jacobs|Dallmayr|Tchibo; Kaffeepads=Senseo;
  Kaffeekapseln=Tassimo|Dolce Gusto; Espresso=Lavazza|Illy; Tee=Teekanne; Kräutertee=Yogi Tee; Grüntee=Sencha; Wasser=Volvic|Evian|Gerolsteiner|Vittel|Apollinaris|San Pellegrino|Vilsa;
  Saft=Granini; Orangensaft=Hohes C; Limonade=Bionade|Sinalco|Almdudler|7up; Eistee=Lipton|Arizona; Spezi=Mezzo Mix; Energydrink=Rockstar; Tonic Water=Schweppes;
  Smoothie=Innocent|True Fruits; Bier=Beck's|Krombacher|Bitburger|Warsteiner|Heineken|Radeberger|Veltins|Astra; Weizenbier=Erdinger|Paulaner|Franziskaner;
  Helles=Augustiner|Tegernseer; Rotwein=Rioja|Spätburgunder; Weißwein=Pinot Grigio; Sekt=Rotkäppchen; Wodka=Gorbatschow|Absolut; Whisky=Bourbon|Jack Daniel's;
  Rum=Havana Club|Bacardi; Kräuterlikör=Ramazzotti; Zahnpasta=Colgate|Elmex|Meridol|Sensodyne|Blend-a-med|Odol-med3|Signal; Zahnbürsten=Oral-B|Dr. Best; Mundspülung=Listerine;
  Shampoo=Head & Shoulders|Pantene|Alpecin|Fructis; Duschgel=Dove|Palmolive; Badezusatz=Kneipp|Tetesept; Bodylotion=Eucerin; Handcreme=Neutrogena; Gesichtscreme=CeraVe;
  Sonnencreme=Ladival|Nivea Sun; Haarspray=Taft; Deo=Axe|Rexona|8x4|Old Spice; Rasierklingen=Gillette|Wilkinson; Rasierer=Venus; Feuchtes Toilettenpapier=Hakle Feucht;
  Tampons=Tampax; Binden=Always; Slipeinlagen=Carefree; Pflaster=Hansaplast|Compeed|Leukoplast; Wundsalbe=Panthenol; Desinfektionsspray=Octenisept; Vitamine=Centrum|Doppelherz;
  Elektrolyte=Elotrans; Proteinpulver=ESN; Kopfschmerztabletten=Thomapyrin; Ibuprofen=Nurofen; Tabletten=Rennie|Buscopan|Grippostad|Iberogast; Durchfalltabletten=Imodium;
  Nasenspray=Otriven; Hustensaft=Prospan|Wick MediNait; Hustenlöser=ACC|Mucosolvan; Halsbonbons=Ricola|Fisherman's Friend|Em-eukal; Halstabletten=Dobendan;
  Kondome=Durex; Windeln=Babylove|Huggies; Babybrei=Hipp|Alete; Milchpulver=Aptamil; Schnuller=Nuk; Hundefutter=Pedigree|Frolic|Chappi; Katzenfutter=Whiskas|Felix|Sheba;
  Katzenleckerli=Dreamies; Katzenstreu=Catsan|Biokat's; Kauknochen=Dentastix; Toilettenpapier=Hakle; Staubtücher=Swiffer; Allzweckreiniger=Meister Proper|Der General|Ajax|Frosch;
  Entkalker=Calgon; Badreiniger=Cillit Bang; Glasreiniger=Sidolin; WC-Reiniger=Domestos; WC-Steine=Bref; Scheuermilch=Ata|Viss|Cif; Wischmopp=Vileda; Waschmittel=Ariel|Spee|Perwoll|Weißer Riese;
  Weichspüler=Kuschelweich; Fleckenentferner=Dr. Beckmann; Spülmaschinentabs=Calgonit; Gefrierbeutel=Toppits; Raumduft=Air Wick|Glade; Batterien=AA|AAA|9V-Block|Duracell|Varta|Energizer|Mignon;
  Kaffeefilter=Melitta; Schrauben=Spax; Wandfarbe=Alpina; Spachtelmasse=Moltofill; Holzplatte=Sperrholz; Glühbirnen=E27|E14|Osram; Gartenschlauch=Gardena;
  Dünger=Compo; Alleskleber=Pattex; Holzleim=Ponal; Kopfhörer=AirPods; Laptop=MacBook; Handy=iPhone; Kreditkarte=Visa; Kugelschreiber=Bic; Filzstifte=Edding;
  Textmarker=Stabilo; Spielzeug=Lego|Playmobil|Tonies; Zigaretten=Marlboro; Geliermittel=Gelfix; Zuckerrübensirup=Grafschafter Goldsaft; Kräutersalz=Herbamare;
  Brausepulver=Ahoj-Brause; Weinbrand=Cognac; Wermut=Martini; Milchshake=Müllermilch; Chlorreiniger=DanKlorix; Klebestrips=Powerstrips; Kriechöl=WD-40|Caramba; Tablet=iPad; Nussnougatcreme=Nusspli`;
/** Weitere Artikel, geschrieben wie in katalog.js. „-“: noch ohne eigenes Bild, darum nicht unter „Alle Artikel“. */
export const WEITERE_ARTIKEL = {
  'Vorrat': `- Rosenwasser@rewe, Buchweizen|Gretschka|Kascha|Kasza@rewe, Wasabi|Wasabipaste@rewe, Wildreis@rewe, Graupen|Perlgraupen|Gerstengraupen@rewe, Kritharaki|Orzo|Risoni@rewe,
    Belugalinsen|Berglinsen@rewe, Würfelzucker|Zuckerwürfel|Stückzucker, Backaroma|Bittermandelaroma|Rumaroma|Zitronenaroma, Geliermittel|Pektin, Zuckerrübensirup|Rübenkraut|Rübensirup,
    Hühnerbrühe|Hühnerbouillon|Geflügelbrühe|Chicken Stock, Rinderbrühe|Fleischbrühe|Rinderbouillon|Beef Stock, Kräutersalz, Schwarzkümmel|Nigella@rewe, Mixed Pickles|Eingelegtes Gemüse|Tursu,
    Eingelegte Rote Bete|Rote Bete im Glas, Dosenobst|Obstkonserve|Fruchtcocktail, Béchamelsoße|Helle Soße|Weiße Soße, Flohsamenschalen|Flohsamen|Psyllium@dm,
    Hanfsamen@dm, Mohn|Blaumohn|Mohnsamen, Minimais|Babymais|Maiskölbchen, Lokum|Turkish Delight@rewe, Halva|Helva|Halwa@rewe, Baklava@rewe, Schokorosinen,
    Brausepulver, Götterspeise|Wackelpudding|Wackelpeter; 🍚 Jasminreis|Duftreis|Thaireis, Vollkornreis|Naturreis|Brauner Reis, Rundkornreis|Milchreis ungekocht;
    bild:nudeln Farfalle|Schmetterlingsnudeln, Suppennudeln|Fadennudeln|Buchstabennudeln|Sternchennudeln, Vollkornnudeln, Hörnchennudeln; bild:mehl Dinkelmehl,
    Vollkornmehl, Roggenmehl, Kichererbsenmehl|Besan|Gram Flour@rewe; bild:hefe Trockenhefe|Trockengerm|Instanthefe, Frischhefe|Würfelhefe|Hefewürfel|Frische Hefe;
    bild:kakao Backkakao; bild:kokosmilch Kokoscreme|Kokossahne|Coconut Cream@rewe; bild:essig Apfelessig, Weißweinessig; bild:zimt Zimtstangen|Zimtstange|Stangenzimt;
    bild:ketchup Curryketchup|Gewürzketchup; bild:senf Süßer Senf|Weißwurstsenf; bild:mayo Vegane Mayo|Vegane Mayonnaise|Veganaise; bild:knoedel Semmelknödel|Serviettenknödel`,
  'Getränke': `🥃 Weinbrand|Brandy@rewe; 🍸 Wermut|Vermouth@rewe; 🍾 Alkoholfreier Sekt|Sekt alkoholfrei|Kindersekt; 🍺 Kölsch; bild:wasser Stilles Wasser|Wasser ohne Kohlensäure|Stillwasser;
    bild:fanta Orangenlimonade|Orangenlimo; bild:limonade Zitronenlimonade|Zitronenlimo; 🧃 Multivitaminsaft|Multisaft, Traubensaft, Kirschsaft, Tomatensaft;
    🍋‍🟩 Limettensaft|Lime Juice; - Holunderblütensirup|Holundersirup, Eiskaffee|Kaffeedrink|Kalter Kaffee, Sportgetränk|Isogetränk|Isodrink; bild:kaffeepackung Entkoffeinierter Kaffee|Koffeinfreier Kaffee|Decaf,
    Mokka|Türkischer Kaffee|Türk Kahvesi@rewe`,
  'Haushalt': `- CO2-Zylinder|Sodastream Zylinder|Kohlensäurezylinder, Eiswürfelbeutel|Eiskugelbeutel, Alugrillschalen|Grillschalen|Aluschalen, Schmutzradierer|Zauberschwamm|Wunderschwamm,
    Waschsoda|Reine Soda, Spülmaschinenreiniger|Maschinenreiniger|Maschinenpfleger, Farbfangtücher|Schmutzfangtücher, Pömpel|Pümpel|Saugglocke@baumarkt, Wäscheständer@baumarkt,
    Räucherstäbchen, Trinkflasche|Wasserflasche, Thermoskanne|Thermosflasche|Isolierkanne, Auflaufform|Gratinform, Schneidebrett|Schneidbrett, Dosenöffner|Büchsenöffner,
    Sparschäler|Kartoffelschäler|Gemüseschäler, Korkenzieher|Flaschenöffner|Weinöffner, Gläser|Trinkgläser, Fliegenfalle|Fliegenfänger|Fliegenklatsche, Ameisenköder|Ameisengift|Ameisenfalle,
    Mottenpapier|Mottenfalle|Mottenkugeln; 🗑️ Mülleimer|Abfalleimer|Papierkorb; bild:muellbeutel Gelbe Säcke|Gelber Sack; 🧼 Gallseife; bild:reiniger Chlorreiniger|Bleichmittel,
    Küchenreiniger; 🕯️ Duftkerze|Duftkerzen; 🍽️ Teller; ☕ Tassen|Kaffeetassen|Kaffeebecher; 🪡 Nähnadeln|Nähnadel`,
  'Kühlregal': `🥛 H-Milch|Haltbare Milch, Laktosefreie Milch|Milch laktosefrei; 🥤 Milchshake|Milchmischgetränk; bild:joghurt Naturjoghurt|Joghurt natur, Griechischer Joghurt|Joghurt griechischer Art,
    Fruchtjoghurt|Erdbeerjoghurt; bild:sojajoghurt Veganer Joghurt|Pflanzenjoghurt|Joghurtalternative; bild:quark Kräuterquark|Tzatzikiquark, Fruchtquark|Früchtequark|Obstquark;
    bild:sojasahne Vegane Sahne|Pflanzensahne|Pflanzliche Sahne; bild:sahne Kochsahne|Kochrahm; bild:camembert Ofenkäse; - Backcamembert|Gebackener Camembert,
    Obatzda|Obatzter|Gerupfter, Wan-Tan-Blätter|Wonton-Blätter|Gyozablätter@asia; 🧀 Limburger|Romadur; bild:mozzarella Büffelmozzarella@rewe; bild:schnitzel Veganes Schnitzel|Veggie Schnitzel|Vegetarisches Schnitzel|Sojaschnitzel`,
  'Obst und Gemüse': `🍈 Honigmelone|Zuckermelone|Galiamelone|Cantaloupe; 🍅 Rispentomaten|Strauchtomaten; bild:cherrytomaten Datteltomaten|Snacktomaten; bild:spinat Babyspinat;
    🍄‍🟫 Braune Champignons|Steinchampignons, Steinpilze@rewe; - Austernpilze|Austernseitlinge@rewe, Kochbananen|Plantains@rewe, Okraschoten|Okra|Bamia@rewe,
    Drachenfrucht|Pitahaya@rewe, Mirabellen@rewe, Physalis@rewe; 🥬 Pflücksalat|Schnittsalat; bild:kuerbis Muskatkürbis@rewe; bild:sprossen Sojasprossen|Mungbohnensprossen|Mungosprossen`,
  'Brot': `bild:brotlaib Vollkornbrot|Körnerbrot, Mischbrot|Graubrot|Roggenmischbrot; 🍞 Weißbrot|Kastenweißbrot; bild:pumpernickel Schwarzbrot; bild:broetchen Aufbackbrötchen|Backbrötchen|Sonntagsbrötchen`,
  'Tiefkühl': `- Pizzabaguette|Bistro-Baguette, Zwiebelringe|Onion Rings, Bao Buns|Bao|Dampfbrötchen@asia; 🥖 Kräuterbaguette|Knoblauchbaguette; 🍟 Süßkartoffelpommes;
    🥟 Manti|Mantu|Türkische Teigtaschen@rewe`,
  'Fleisch und Fisch': `🥩 Rinderfilet|Filet Mignon, Schweinefilet|Schweinelende|Lungenbraten; bild:braten Schweinebraten|Krustenbraten|Schweinsbraten, Rinderbraten|Schmorbraten|Sauerbraten;
    - Leber|Kalbsleber|Rinderleber, Kaviar|Seehasenrogen@rewe; 🥓 Guanciale|Schweinebacke@rewe; bild:salami Cervelatwurst|Zervelatwurst; 🐟 Wolfsbarsch|Loup de Mer|Branzino|Levrek@rewe,
    Räucherforelle|Geräucherte Forelle; bild:hering Brathering|Bratheringe`,
  'Drogerie': `🪥 Elektrische Zahnbürste|Elektrozahnbürste; - Elektrorasierer|Barttrimmer|Bartschneider@elektronik, Haaröl, Gesichtsserum|Serum|Hyaluronserum, Peeling|Körperpeeling|Gesichtspeeling|Scrub,
    Concealer|Abdeckstift, Lipgloss, Nagelknipser|Nagelclipper|Nagelzange, Babypuder|Talkum, FFP2-Masken|Mundschutz|OP-Masken|Atemschutzmasken, Menstruationstasse|Menstruationscup,
    Schwangerschaftstest, Gleitgel|Gleitmittel, Erwachsenenwindeln|Inkontinenzwindeln; 🪮 Kamm|Haarkamm; bild:wundsalbe Insektenstichgel|Mückenstichgel|Stichgel|Juckreizgel,
    Zinksalbe|Zinkcreme; 🩹 Blasenpflaster; bild:tabletten Sodbrennentabletten|Magentabletten|Säureblocker`,
  'Baby und Tier': `bild:wickelunterlage Welpenunterlagen|Trainingspads; - Kleintierstreu|Einstreu|Hobelspäne`,
  'Baumarkt': `bild:klebeband2 Panzertape|Gewebeband|Gaffer Tape|Duct Tape|Panzerband, Isolierband|Isoband, Doppelseitiges Klebeband|Teppichklebeband; - Klebestrips|Klebenägel,
    Kriechöl|Multifunktionsöl|Kettenöl, Sprühfarbe|Sprühlack|Lackspray, Akkuschrauber|Bohrmaschine|Akkubohrer, Inbusschlüssel|Imbusschlüssel|Innensechskantschlüssel,
    Cuttermesser|Teppichmesser|Cutter, Fahrradflickzeug|Flickzeug|Fahrradflicken, Luftpumpe|Fahrradpumpe, Unkrautvernichter|Unkrautex|Unkrautmittel, Schneckenkorn,
    Gaskartusche|Campinggas; 📏 Maßband|Bandmaß|Rollmeter`,
  'Elektronik': `- LAN-Kabel|Netzwerkkabel|Ethernetkabel, Tablet; 🔊 Bluetooth-Lautsprecher|Lautsprecher|Bluetooth-Box; 📺 Fernseher|TV`,
  'Reise': `- Schlafsack@andere, Isomatte|Schlafmatte@andere, Schlafanzug|Pyjama|Nachthemd@andere; 🥿 Hausschuhe|Pantoffeln|Puschen|Finken@andere; 👡 Sandalen@andere;
    👛 Geldbeutel|Portemonnaie|Geldbörse|Brieftasche`,
  'Sonstiges': `bild:filzstifte Permanentmarker|Marker@andere; - Anspitzer|Spitzer|Bleistiftspitzer@andere, Tackernadeln|Heftklammern@andere, Tabak|Drehtabak@rewe, Zigarettenpapier|Blättchen|Longpapes@rewe;
    📐 Geodreieck@andere; 🃏 Kartenspiel|Spielkarten|Skatkarten@egal`,
};

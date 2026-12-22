// Einkauf: mitgelieferte Artikelliste. Bestimmt Kategorie, Symbol und Startladen neuer Artikel.

const LISTE = {
  'Obst und Gemüse': `🍎 Äpfel, Apfel; 🍐 Birnen; 🍌 Bananen; 🍊 Orangen, Mandarinen, Clementinen; 🍋 Zitronen, Limetten; 🍇 Trauben, Weintrauben;
    🍓 Erdbeeren; 🫐 Heidelbeeren, Blaubeeren, Himbeeren, Brombeeren; 🍒 Kirschen; 🍑 Pfirsiche, Nektarinen, Aprikosen, Pflaumen; 🥝 Kiwi; 🥭 Mango; 🍍 Ananas; 🍈 Melone; 🍉 Wassermelone;
    🥑 Avocado; 🍅 Tomaten, Cherrytomaten; 🥒 Gurke, Gurken, Zucchini; 🫑 Paprika; 🌶️ Chili, Peperoni; 🥕 Möhren, Karotten; 🥔 Kartoffeln; 🍠 Süßkartoffeln, Rote Bete;
    🥦 Brokkoli, Blumenkohl; 🥬 Salat, Kopfsalat, Feldsalat, Rucola, Spinat, Mangold, Grünkohl, Weißkohl, Rotkohl, Spitzkohl, Wirsing, Chinakohl, Pak Choi, Rosenkohl, Kohlrabi, Lauch, Porree, Stangensellerie, Sellerie, Fenchel, Spargel;
    🧅 Zwiebeln, Rote Zwiebeln, Frühlingszwiebeln, Schalotten; 🧄 Knoblauch; 🫚 Ingwer; 🍆 Aubergine; 🎃 Kürbis, Hokkaido; 🍄 Champignons, Pilze, Kräuterseitlinge, Shiitake; 🌽 Mais, Maiskolben;
    🫛 Erbsen, Zuckerschoten, Grüne Bohnen, Edamame; 🌿 Basilikum, Petersilie, Schnittlauch, Koriander, Minze, Rosmarin, Thymian, Dill; 🌱 Sprossen, Kresse`,
  Brot: `🍞 Brot, Toast, Toastbrot, Knäckebrot, Pumpernickel; 🥖 Baguette; 🥯 Brötchen, Bagels, Burgerbrötchen; 🫓 Wraps, Fladenbrot, Naan, Pita; 🥐 Croissants; 🥨 Laugenbrezeln, Brezeln; 🍰 Kuchen`,
  Kühlregal: `🥛 Sojamilch, Hafermilch, Mandelmilch, Milch, Haferdrink, Sojadrink, Pflanzendrink; 🥣 Hummus, Sojajoghurt, Joghurt, Skyr, Aufstrich, Pudding, Guacamole; 🧈 Margarine, Butter; 🧀 Veganer Käse, Käse, Feta; 🍢 Räuchertofu, Tofu, Tempeh, Seidentofu;
    🌭 Vegane Würstchen, Würstchen; 🥩 Veganer Aufschnitt, Aufschnitt, Veganes Hack, Seitan; 🍝 Gnocchi, Frische Pasta, Tortellini; 🥧 Blätterteig, Pizzateig, Flammkuchenteig; 🍦 Sojasahne, Hafersahne, Kochcreme, Sahne; 🥚 Eier`,
  Vorrat: `🍝 Nudeln, Spaghetti, Penne, Lasagneplatten; 🍜 Udon, Ramen, Reisnudeln, Mie-Nudeln, Glasnudeln; 🍚 Reis, Basmatireis, Risottoreis, Couscous, Bulgur, Quinoa, Hirse, Polenta;
    🥣 Haferflocken, Müsli, Granola, Cornflakes, Grieß; 🫘 Kichererbsen, Linsen, Rote Linsen, Kidneybohnen, Schwarze Bohnen, Weiße Bohnen, Sojaschnetzel;
    🥫 Passierte Tomaten, Gehackte Tomaten, Dosentomaten, Tomatenmark, Kokosmilch, Pesto, Tomatensoße, Dosenmais; 🍅 Getrocknete Tomaten, Ketchup; 🫒 Oliven, Olivenöl, Kapern; 🌻 Sonnenblumenöl, Rapsöl, Öl, Sonnenblumenkerne, Kürbiskerne; 🍶 Sojasoße, Essig, Balsamico, Misopaste, Sesamöl;
    🥒 Gewürzgurken, Sauerkraut; 🧂 Salz, Pfeffer, Gewürze, Paprikapulver, Curry, Kreuzkümmel, Kurkuma, Zimt, Hefeflocken, Gemüsebrühe; 🌾 Mehl, Speisestärke, Paniermehl; 🧁 Zucker, Puderzucker, Backpulver, Hefe, Vanillezucker, Natron; 🍯 Agavendicksaft, Ahornsirup, Honig, Marmelade; 🌭 Senf, Mayo;
    🥜 Erdnussmus, Erdnussbutter, Mandelmus, Tahini, Nüsse, Cashews, Mandeln, Erdnüsse; 🌰 Walnüsse, Haselnüsse; 🍇 Rosinen, Trockenfrüchte; 🌴 Datteln@dm; 🌱 Chiasamen, Leinsamen, Sesam;
    🍫 Schokolade, Nussnougatcreme, Kakao; 🍪 Kekse, Müsliriegel, Zwieback; 🍬 Gummibärchen, Bonbons, Kaugummi; 🥔 Chips; 🥨 Salzstangen; 🍿 Popcorn; 🍘 Reiswaffeln, Cracker; 🧅 Röstzwiebeln; 🍙 Nori, Sushireis`,
  Tiefkühl: `🍨 Eis, Mangoeis, Eiscreme; 🍕 Pizza, Tiefkühlpizza; 🍟 Pommes; 🫛 TK-Erbsen, TK-Gemüse; 🥬 TK-Spinat; 🫐 TK-Beeren; 🧊 Eiswürfel; 🥟 Gyoza, Frühlingsrollen`,
  Getränke: `☕ Kaffee, Kaffeepads, Espresso, Kaffeebohnen; 🍵 Tee, Kräutertee, Grüntee; 💧 Wasser, Mineralwasser, Sprudel; 🧃 Saft, Orangensaft, Apfelsaft, Apfelschorle; 🥤 Cola, Limonade, Eistee, Spezi; 🍺 Bier, Alkoholfreies Bier, Radler; 🍷 Wein, Rotwein, Weißwein, Alkoholfreier Wein; 🥂 Sekt; 🥃 Rum, Gin`,
  Drogerie: `🪥 Zahnpasta, Zahnbürsten, Zahnseide, Mundspülung, Elmex Gelee, Interdentalbürsten; 🧴 Shampoo, Duschgel, Spülung, Bodylotion, Handcreme, Gesichtscreme, Sonnencreme, Creme, Haargel, Kontaktlinsenmittel; 🧼 Seife, Handseife; 🌸 Deo, Parfüm; 🪒 Rasierklingen, Rasierer, Rasierschaum;
    🧻 Taschentücher; ☁️ Wattepads, Wattestäbchen; 🩸 Tampons, Binden, Slipeinlagen; 🩹 Pflaster; 💊 Vitamin B12, Vitamin D, Vitamine, Kopfschmerztabletten, Magnesium; 💄 Make-up, Mascara, Lippenstift; 💋 Lippenpflege; 💅 Nagellack, Nagellackentferner; ✂️ Nagelschere; 🫙 Haarkur`,
  Haushalt: `🧻 Toilettenpapier, Klopapier, Küchenrolle, Servietten; 🗑️ Müllbeutel, Biobeutel; 🧽 Schwämme, Putzlappen, Spültücher; 🧴 Spülmittel, Allzweckreiniger, Badreiniger, Glasreiniger, WC-Reiniger, Reiniger, Entkalker; 🧺 Waschmittel, Weichspüler, Fleckenentferner; 🍽️ Spülmaschinentabs, Klarspüler, Spülmaschinensalz;
    📄 Backpapier, Alufolie, Frischhaltefolie, Gefrierbeutel; 🕯️ Kerzen, Teelichter; 🔋 Batterien; 💡 Glühbirnen; ☕ Kaffeefilter; 🧹 Staubsaugerbeutel; 🔥 Streichhölzer`,
  Sonstiges: `💐 Blumen; 🪴 Blumenerde; 📁 Ordner; ✏️ Stifte; 📓 Schreibblock; 🎁 Geschenkpapier; 💌 Karte; 📰 Zeitung`,
};

/** Reihenfolge der Kategorien innerhalb eines Ladens. */
export const KATEGORIEN = Object.keys(LISTE);
const DROGERIE = ['Drogerie', 'Haushalt'];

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
      return { name, kategorie, symbol, stammladen: laden || (DROGERIE.includes(kategorie) ? 'dm' : 'lidl') };
    });
  }));

const nachId = new Map(KATALOG.map((a) => [normalisiere(a.name), a]));
/** Einzahl und Mehrzahl auf einen Stamm bringen: Zahnbürste/Zahnbürsten, Taschentuch/Taschentücher. */
const stamm = (id) => id.replace(/(en|er|n|e|s)$/, '').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
const nachStamm = new Map([...nachId].reverse().map(([id, a]) => [stamm(id), a]).filter(([s]) => s.length >= 4));
const ausStamm = (id) => nachStamm.get(stamm(id)) || nachStamm.get(id);
const nachLaenge = [...nachId.entries()].sort((a, b) => b[0].length - a[0].length);

/** Erst der ganze Name (auch Einzahl), dann ein enthaltenes Wort. Mitten im Wort trifft nichts, damit „Preiselbeere“ kein „Eis“ wird. */
export function imKatalog(name) {
  const id = normalisiere(name);
  let a = nachId.get(id) || ausStamm(id);
  if (!a && id) {
    const treffer = nachLaenge.find(([k]) => `-${id}-`.includes(`-${k}-`)) || nachLaenge.find(([k]) => k.length >= 4 && id.endsWith(k));
    a = treffer ? treffer[1] : ausStamm(id.split('-').at(-1));
  }
  return a ? { kategorie: a.kategorie, symbol: a.symbol, stammladen: a.stammladen } : { kategorie: 'Sonstiges', symbol: '', stammladen: 'lidl' };
}

export function artVon(kategorie, stammladen) {
  if (DROGERIE.includes(kategorie)) return 'drogerie';
  if (kategorie === 'Sonstiges' && (stammladen === 'dm' || stammladen === 'rossmann')) return 'drogerie';
  return 'lebensmittel';
}

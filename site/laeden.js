// Kauyo: Läden der Liste „Zuhause“, Reihenfolgen und die Adressen der Händler-Apps.
// Weitere Läden: hier ergänzen, Farbe in app.css. Eigene Läden eines Haushalts stehen im Stand (logic.js, ladenwahl).

const store = (id) => `https://apps.apple.com/de/app/id${id}`;

/** `art`: was es dort vor allem gibt. Danach richtet sich, wohin ein Artikel ausweicht. `bei`: wie man es sagt, sonst „bei …“. */
export const LAEDEN = {
  lidl: { name: 'Lidl', art: 'lebensmittel', app: { name: 'Lidl Plus', link: 'lidlplus://', store: store(1238611143) } },
  rewe: { name: 'REWE', art: 'lebensmittel', app: { name: 'REWE-App', link: 'https://www.rewe.de/bonus/einloesen', store: store(714121079) } },
  dm: { name: 'dm', art: 'drogerie', app: { name: 'Mein dm', link: 'https://www.dm.de/applink/payback', store: store(1186271926) } },
  rossmann: { name: 'Rossmann', art: 'drogerie', app: { name: 'Rossmann-App', link: 'rossmann://', store: store(1034309353) } },
  aldi: { name: 'Aldi', art: 'lebensmittel' },
  asia: { name: 'Asia Markt', bei: 'im Asia Markt', art: 'asia' },
  baumarkt: { name: 'Baumarkt', bei: 'im Baumarkt', art: 'baumarkt' },
  elektronik: { name: 'Elektronikmarkt', bei: 'im Elektronikmarkt', art: 'elektronik' },
  // EDEKA nennt keine Adresse, die ihre App direkt öffnet (geprüft am 28.12.2026). Darum die Seite im App Store: Dort steht „Öffnen“.
  edeka: { name: 'Edeka', art: 'lebensmittel', app: { name: 'EDEKA-App', link: store(1272688648), store: store(1272688648) } },
  kaufland: { name: 'Kaufland', art: 'lebensmittel' },
  penny: { name: 'Penny', art: 'lebensmittel' },
  netto: { name: 'Netto', art: 'lebensmittel' },
  norma: { name: 'Norma', art: 'lebensmittel' },
  globus: { name: 'Globus', art: 'lebensmittel' },
  alnatura: { name: 'Alnatura', art: 'lebensmittel' },
  denns: { name: 'denns', art: 'lebensmittel' },
  mueller: { name: 'Müller', art: 'drogerie' },
  getraenke: { name: 'Getränkemarkt', bei: 'im Getränkemarkt' },
  baecker: { name: 'Bäcker', bei: 'beim Bäcker' },
  metzger: { name: 'Metzger', bei: 'beim Metzger' },
  wochenmarkt: { name: 'Wochenmarkt', bei: 'auf dem Wochenmarkt' },
  apotheke: { name: 'Apotheke', bei: 'in der Apotheke' },
  andere: { name: 'Anderer Laden', bei: 'in einem anderen Laden' },
  egal: { name: 'Egal wo', bei: 'egal wo' },
};

export const LADEN_IDS = Object.keys(LAEDEN);
/** Ohne eigene Wahl an. Alle weiteren schaltet man in den Einstellungen dazu. */
export const ANFANGS_AN = ['lidl', 'rewe', 'dm', 'rossmann', 'aldi', 'asia', 'baumarkt', 'elektronik'];

/** Alles, was der Karten-Knopf öffnen kann: die Apps der Läden und Karten, die in vielen Läden gelten.
    PAYBACK: Diese Adresse benutzt payback.de selbst. Sie öffnet die Startseite der App, die Karte ist dort einen Tipp entfernt. */
export const APPS = {
  ...Object.fromEntries(LADEN_IDS.filter((l) => LAEDEN[l].app).map((l) => [l, LAEDEN[l].app])),
  payback: { name: 'PAYBACK', link: 'pbmobil://feed', store: store(363126964) },
};

/** Ohne eigene Wahl aus: Diese Karte habt ihr nicht. Umschalten geht in den Einstellungen. */
export const OHNE_KARTE = ['rewe'];

/** Wohin ein Artikel wandert, wenn es ihn in seinem Laden nicht gibt. Gilt, solange niemand einen Hauptladen gewählt hat; am Ende steht immer „Anderer Laden“. */
export const KETTEN = {
  lebensmittel: ['lidl', 'rewe'],
  asia: ['rewe', 'lidl'], // für Artikel, deren Laden der Asia Markt ist
  drogerie: ['dm', 'rossmann'],
  baumarkt: ['baumarkt'],
  elektronik: ['elektronik'],
};

/** Kann es den Artikel in einem Laden dieser Art auch geben? Nur für „Vielleicht auch hier“, geschickt wird dorthin niemand. */
export const auchDort = (ladenArt, artikel, art) => (ladenArt === 'asia' ? ASIATISCH.has(artikel.name) : !!ladenArt && (ladenArt === art || (ladenArt === 'lebensmittel' && artikel.kategorie === 'Haushalt')));
const ASIATISCH = new Set(`Udon, Ramen, Reisnudeln, Mie-Nudeln, Glasnudeln, Reis, Basmatireis, Sushireis, Nori, Misopaste, Sojasoße, Sesamöl, Ketjap Manis, Kokosmilch, Sesam, Curry, Currypaste, Sriracha, Sambal Oelek, Gochujang, Mirin, Fischsauce, Austernsauce, Reisessig, Reispapier, Panko, Kimchi, Mungbohnen, Zitronengras,
  Tofu, Räuchertofu, Seidentofu, Tempeh, Edamame, Sprossen, Pak Choi, Chinakohl, Shiitake, Kräuterseitlinge, Koriander, Ingwer, Chili, Limetten, Zuckerschoten, Gyoza, Frühlingsrollen, Röstzwiebeln, Cashews, Grüntee,
  Instantnudeln, Klebreis, Teriyakisoße, Worcestersoße, Tamari, Reiswein, Sake, Chilisoße, Sweet-Chili-Soße, Süß-Sauer-Soße, Eingelegter Ingwer, Mango-Chutney, Dumplings, Wan Tan, Samosas, Jasmintee, Matcha, Paneer, Ghee, Dal, Garam Masala, Kardamom, Sternanis, Koriandersamen, Erdnussöl`.split(/,\s*/));

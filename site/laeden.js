// Einkauf: Läden der Liste „Zuhause“, Reihenfolgen und die Adressen der Händler-Apps.
// Weitere Läden: hier ergänzen und bei Bedarf in eine Kette aufnehmen. Farben stehen in app.css.

const store = (id) => `https://apps.apple.com/de/app/id${id}`;

export const LAEDEN = {
  lidl: { name: 'Lidl', app: { name: 'Lidl Plus', link: 'lidlplus://', store: store(1238611143) } },
  rewe: { name: 'REWE', app: { name: 'REWE-App', link: 'https://www.rewe.de/bonus/einloesen', store: store(714121079) } },
  dm: { name: 'dm', app: { name: 'Mein dm', link: 'https://www.dm.de/applink/payback', store: store(1186271926) } },
  rossmann: { name: 'Rossmann', app: { name: 'Rossmann-App', link: 'rossmann://', store: store(1034309353) } },
  aldi: { name: 'Aldi' },
  asia: { name: 'Asia Markt' },
  baumarkt: { name: 'Baumarkt' },
  elektronik: { name: 'Elektronikmarkt' },
  andere: { name: 'Anderer Markt' },
  egal: { name: 'Egal wo' },
};

export const LADEN_IDS = Object.keys(LAEDEN);

/** Alles, was der Karten-Knopf öffnen kann: die Apps der Läden und Karten, die in vielen Läden gelten.
    PAYBACK: Diese Adresse benutzt payback.de selbst. Sie öffnet die Startseite der App, die Karte ist dort einen Tipp entfernt. */
export const APPS = {
  ...Object.fromEntries(LADEN_IDS.filter((l) => LAEDEN[l].app).map((l) => [l, LAEDEN[l].app])),
  payback: { name: 'PAYBACK', link: 'pbmobil://feed', store: store(363126964) },
};

/** Ohne eigene Wahl aus: Diese Karte habt ihr nicht. Umschalten geht in den Einstellungen. */
export const OHNE_KARTE = ['rewe'];

/** Wohin ein Artikel wandert, wenn es ihn im Stammladen nicht gibt. */
export const KETTEN = {
  lebensmittel: ['lidl', 'rewe', 'andere'],
  asia: ['rewe', 'lidl', 'andere'], // für Artikel, deren Laden der Asia Markt ist
  drogerie: ['dm', 'rossmann', 'andere'],
  baumarkt: ['baumarkt', 'andere'],
  elektronik: ['elektronik', 'andere'],
};

/** Läden, in die niemand geschickt wird, die ein Artikel aber auch haben kann: nur für „Vielleicht auch hier“. */
const haushalt = (artikel) => artikel.kategorie === 'Haushalt';
export const AUCH = {
  lidl: haushalt,
  rewe: haushalt,
  aldi: (artikel, art) => art === 'lebensmittel' || haushalt(artikel),
  asia: (artikel) => ASIATISCH.has(artikel.name),
};
const ASIATISCH = new Set(`Udon, Ramen, Reisnudeln, Mie-Nudeln, Glasnudeln, Reis, Basmatireis, Sushireis, Nori, Misopaste, Sojasoße, Sesamöl, Ketjap Manis, Kokosmilch, Sesam, Curry, Currypaste, Sriracha, Sambal Oelek, Gochujang, Mirin, Reisessig, Reispapier, Panko, Kimchi, Mungbohnen, Zitronengras,
  Tofu, Räuchertofu, Seidentofu, Tempeh, Edamame, Sprossen, Pak Choi, Chinakohl, Shiitake, Kräuterseitlinge, Koriander, Ingwer, Chili, Limetten, Zuckerschoten, Gyoza, Frühlingsrollen, Röstzwiebeln, Cashews, Grüntee`.split(/,\s*/));

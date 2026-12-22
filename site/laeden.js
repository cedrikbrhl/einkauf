// Einkauf: Läden der Liste „Zuhause“, Reihenfolgen und die Adressen der Händler-Apps.
// Weitere Läden: hier ergänzen und bei Bedarf in eine Kette aufnehmen. Farben stehen in app.css.

const store = (id) => `https://apps.apple.com/de/app/id${id}`;

export const LAEDEN = {
  lidl: { name: 'Lidl', app: { name: 'Lidl Plus', link: 'lidlplus://', store: store(1238611143) } },
  rewe: { name: 'REWE', app: { name: 'REWE-App', link: 'https://www.rewe.de/bonus/einloesen', store: store(714121079) } },
  dm: { name: 'dm', app: { name: 'Mein dm', link: 'https://www.dm.de/applink/payback', store: store(1186271926) } },
  rossmann: { name: 'Rossmann', app: { name: 'Rossmann-App', link: 'rossmann://', store: store(1034309353) } },
  baumarkt: { name: 'Baumarkt' },
  elektronik: { name: 'Elektronikmarkt' },
  andere: { name: 'Anderer Markt' },
  egal: { name: 'Egal wo' },
};

export const LADEN_IDS = Object.keys(LAEDEN);

/** Wohin ein Artikel wandert, wenn es ihn im Stammladen nicht gibt. */
export const KETTEN = {
  lebensmittel: ['lidl', 'rewe', 'andere'],
  drogerie: ['dm', 'rossmann', 'andere'],
  baumarkt: ['baumarkt', 'andere'],
  elektronik: ['elektronik', 'andere'],
};

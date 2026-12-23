// Invented example data for the design samples. No real person, product or brand.
import { eintragAus, type Eintrag, type Lebensmittel, type Mahlzeit } from './rechnen';

export const MAHLZEITEN: Mahlzeit[] = ['Frühstück', 'Mittag', 'Abend', 'Snacks'];

export const DATUM = 'Donnerstag, 14. Januar';

/** Assumed time of day when the samples are opened, in seconds since midnight (15:40:29). */
export const UHRZEIT = 15 * 3600 + 40 * 60 + 29;

export const ZIEL = { kcal: 2150, eiweiss: 120, kohlenhydrate: 260, fett: 70 };

/** Hours of the 14:10 plan. */
export const FENSTER = { von: 10, bis: 20 };

export const WASSERZIEL = 2;

export const GEWICHTE = [75.6, 75.3, 75.5, 75.1, 75.3, 74.9, 75.2, 75.0, 74.7, 74.9, 74.6, 74.8, 74.6];

export const LEBENSMITTEL: Lebensmittel[] = [
  {
    id: 'quark', name: 'Magerquark', einheit: 'g', menge: 250, listen: ['Zuletzt', 'Favoriten'],
    je: { kcal: 67, eiweiss: 12, kohlenhydrate: 4, fett: 0.3, zucker: 4, gesaettigt: 0.2, ballaststoffe: 0, salz: 0.1 },
  },
  {
    id: 'brot', name: 'Vollkornbrot', einheit: 'g', menge: 100, stueck: { name: 'Scheibe', mehrzahl: 'Scheiben', gramm: 50 }, listen: ['Zuletzt', 'Favoriten'],
    je: { kcal: 196, eiweiss: 7.3, kohlenhydrate: 39, fett: 1.2, zucker: null, gesaettigt: 0.2, ballaststoffe: 8, salz: 1.1 },
  },
  {
    id: 'banane', name: 'Banane', einheit: 'g', menge: 120, stueck: { name: 'Stück', mehrzahl: 'Stück', gramm: 120 }, listen: ['Zuletzt'],
    je: { kcal: 86, eiweiss: 1.1, kohlenhydrate: 20, fett: 0.2, zucker: 17, gesaettigt: 0.1, ballaststoffe: 2, salz: 0 },
  },
  {
    id: 'haferflocken', name: 'Haferflocken', einheit: 'g', menge: 60, listen: ['Zuletzt', 'Favoriten'],
    je: { kcal: 352, eiweiss: 13.5, kohlenhydrate: 58.7, fett: 7, zucker: 0.7, gesaettigt: 1.3, ballaststoffe: 10, salz: 0 },
  },
  {
    id: 'milch', name: 'Milch, 1,5 % Fett', einheit: 'ml', menge: 200, listen: ['Zuletzt'],
    je: { kcal: 47, eiweiss: 3.4, kohlenhydrate: 4.9, fett: 1.5, zucker: 4.9, gesaettigt: 1, ballaststoffe: 0, salz: 0.1 },
  },
  {
    id: 'haselnuesse', name: 'Haselnüsse', einheit: 'g', menge: 20, listen: ['Zuletzt', 'Favoriten'],
    je: { kcal: 660, eiweiss: 15, kohlenhydrate: 10.5, fett: 62, zucker: 4.3, gesaettigt: 4.5, ballaststoffe: 9.7, salz: 0 },
  },
  {
    id: 'apfel', name: 'Apfel', einheit: 'g', menge: 150, stueck: { name: 'Stück', mehrzahl: 'Stück', gramm: 150 }, listen: ['Favoriten'],
    je: { kcal: 54, eiweiss: 0.3, kohlenhydrate: 13, fett: 0.1, zucker: 10.5, gesaettigt: 0, ballaststoffe: 2, salz: 0 },
  },
  {
    id: 'reis', name: 'Reis, gekocht', einheit: 'g', menge: 180, listen: ['Zuletzt'],
    je: { kcal: 126, eiweiss: 2.7, kohlenhydrate: 28, fett: 0.3, zucker: 0.1, gesaettigt: 0.1, ballaststoffe: 0.4, salz: 0 },
  },
  {
    id: 'haehnchen', name: 'Hähnchenbrust, gebraten', einheit: 'g', menge: 160, listen: ['Favoriten'],
    je: { kcal: 146, eiweiss: 30, kohlenhydrate: 0, fett: 2.9, zucker: 0, gesaettigt: 0.8, ballaststoffe: 0, salz: 0.2 },
  },
  {
    id: 'dressing', name: 'Kräuterdressing, selbst gemacht', einheit: 'ml', menge: 30, listen: ['Eigene'],
    je: { kcal: 287, eiweiss: 1, kohlenhydrate: 6, fett: 28.8, zucker: 5, gesaettigt: 3.5, ballaststoffe: 0.3, salz: 1.2 },
  },
  {
    id: 'riegel', name: 'Müsliriegel vom Blech', einheit: 'g', menge: 45, stueck: { name: 'Stück', mehrzahl: 'Stück', gramm: 45 }, listen: ['Eigene'],
    je: { kcal: 424, eiweiss: 9, kohlenhydrate: 52, fett: 20, zucker: 19, gesaettigt: 3, ballaststoffe: 7, salz: 0.1 },
  },
  {
    id: 'bolognese', name: 'Linsen-Bolognese mit Nudeln', einheit: 'Portion', menge: 1, listen: ['Rezepte'],
    je: { kcal: 574, eiweiss: 34, kohlenhydrate: 78, fett: 14, zucker: 13, gesaettigt: 2.4, ballaststoffe: 17, salz: 1.8 },
  },
  {
    id: 'salat', name: 'Gemischter Salat mit Öl', einheit: 'Portion', menge: 1, listen: ['Rezepte'],
    je: { kcal: 122, eiweiss: 2, kohlenhydrate: 6, fett: 10, zucker: 5, gesaettigt: 1.4, ballaststoffe: 3, salz: 0.4 },
  },
  {
    id: 'suppe', name: 'Kartoffelsuppe', einheit: 'Portion', menge: 1, listen: ['Rezepte'],
    je: { kcal: 344, eiweiss: 11, kohlenhydrate: 48, fett: 12, zucker: 7, gesaettigt: 5, ballaststoffe: 7, salz: 2.1 },
  },
];

const nimm = (id: string, mahlzeit: Mahlzeit) => {
  const food = LEBENSMITTEL.find((f) => f.id === id)!;
  return eintragAus(food, food.menge, mahlzeit);
};

export const BEISPIELTAG: Eintrag[] = [
  nimm('haferflocken', 'Frühstück'),
  nimm('milch', 'Frühstück'),
  nimm('banane', 'Frühstück'),
  nimm('bolognese', 'Mittag'),
  nimm('salat', 'Mittag'),
  nimm('haselnuesse', 'Snacks'),
];

/** Decimal hours at which each meal was eaten. */
export const ESSENSZEITEN: Partial<Record<Mahlzeit, number>> = { Frühstück: 10.75, Mittag: 13 + 5 / 60, Snacks: 14.75 };

export const GESTERN_ABEND: Eintrag[] = [nimm('suppe', 'Abend'), nimm('brot', 'Abend')];

export type Satz = { wdh: number; kg: number | null; fertig: boolean };

export type Uebung = {
  figur: string;
  name: string;
  kurz: string;
  saetze: number;
  wdh: number;
  kg: number | null;
  pause: number;
  zuletzt: string;
  stufe?: { nummer: number; name: string; aufstieg: string };
};

export const KUGELN = [8, 12, 16, 20, 24];

export const EINHEIT: { name: string; minuten: number; uebungen: Uebung[] } = {
  name: 'Ganzkörper B',
  minuten: 30,
  uebungen: [
    { figur: 'kettlebell-swing', name: 'Kettlebell-Swing, beidhändig', kurz: 'Swing', saetze: 4, wdh: 15, kg: 16, pause: 90, zuletzt: '15, 15, 15, 14 mit 16 kg' },
    { figur: 'pushup-full', name: 'Liegestütz', kurz: 'Liegestütz', saetze: 3, wdh: 12, kg: null, pause: 90, zuletzt: '12, 11, 10', stufe: { nummer: 5, name: 'Voll', aufstieg: '3 × 15' } },
    { figur: 'pullup-full', name: 'Klimmzug', kurz: 'Klimmzug', saetze: 3, wdh: 6, kg: null, pause: 120, zuletzt: '6, 6, 5', stufe: { nummer: 5, name: 'Voll', aufstieg: '3 × 8' } },
    { figur: 'turkish-getup', name: 'Turkish Get-up', kurz: 'Get-up', saetze: 3, wdh: 2, kg: 12, pause: 90, zuletzt: '2, 2, 2 mit 12 kg' },
  ],
};

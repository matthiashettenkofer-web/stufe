export type Mahlzeit = 'Frühstück' | 'Mittag' | 'Abend' | 'Snacks';

export const NAEHRWERTE = [
  ['eiweiss', 'Eiweiß'],
  ['kohlenhydrate', 'Kohlenhydrate'],
  ['fett', 'Fett'],
  ['zucker', 'Zucker'],
  ['gesaettigt', 'Gesättigte Fette'],
  ['ballaststoffe', 'Ballaststoffe'],
  ['salz', 'Salz'],
] as const;

export type Naehrwert = (typeof NAEHRWERTE)[number][0];

/** `null` means the value is unknown. */
export type Werte = { kcal: number } & Record<Naehrwert, number | null>;

export type Liste = 'Zuletzt' | 'Favoriten' | 'Rezepte' | 'Eigene';

export type Lebensmittel = {
  id: string;
  name: string;
  einheit: 'g' | 'ml' | 'Portion';
  /** The amount used last. */
  menge: number;
  stueck?: { name: string; mehrzahl: string; gramm: number };
  listen: Liste[];
  /** Per 100 g or 100 ml, or per portion. */
  je: Werte;
};

export type Eintrag = {
  id: number;
  mahlzeit: Mahlzeit;
  name: string;
  /** Missing for an entry that only has calories. */
  lebensmittel?: Lebensmittel;
  menge?: number;
  werte: Werte;
};

export function werteFuer(food: Lebensmittel, menge: number): Werte {
  const factor = menge / (food.einheit === 'Portion' ? 1 : 100);
  const entries = NAEHRWERTE.map(([key]) => {
    const value = food.je[key];
    return [key, value === null ? null : value * factor];
  });
  return { kcal: Math.round(food.je.kcal * factor), ...(Object.fromEntries(entries) as Record<Naehrwert, number | null>) };
}

let nextId = 1;

export function eintragAus(food: Lebensmittel, menge: number, mahlzeit: Mahlzeit): Eintrag {
  return { id: nextId++, mahlzeit, name: food.name, lebensmittel: food, menge, werte: werteFuer(food, menge) };
}

export function nurKalorien(name: string, kcal: number, mahlzeit: Mahlzeit): Eintrag {
  const unknown = Object.fromEntries(NAEHRWERTE.map(([key]) => [key, null])) as Record<Naehrwert, null>;
  return { id: nextId++, mahlzeit, name: name || 'Nur Kalorien', werte: { kcal, ...unknown } };
}

/** `wert` is null when there are entries but none of them has the value. */
type Summe = { wert: number | null; ohneAngabe: number };

export function summe(entries: Eintrag[]): { kcal: number } & Record<Naehrwert, Summe> {
  const sums = NAEHRWERTE.map(([key]) => {
    const known = entries.flatMap((e) => e.werte[key] ?? []);
    const wert = entries.length > 0 && known.length === 0 ? null : known.reduce((a, b) => a + b, 0);
    return [key, { wert, ohneAngabe: entries.length - known.length }];
  });
  return {
    kcal: entries.reduce((sum, e) => sum + e.werte.kcal, 0),
    ...(Object.fromEntries(sums) as Record<Naehrwert, Summe>),
  };
}

/** Number of entries missing at least one of the three macros. */
export function ohneMakros(entries: Eintrag[]): number {
  return entries.filter(({ werte }) => [werte.eiweiss, werte.kohlenhydrate, werte.fett].includes(null)).length;
}

export const zahl = (value: number, digits = 0) => value.toLocaleString('de-DE', { maximumFractionDigits: digits });

export function mengeText(food: Lebensmittel, menge: number): string {
  if (food.einheit === 'Portion') return `${zahl(menge, 1)} ${menge === 1 ? 'Portion' : 'Portionen'}`;
  const amount = `${zahl(menge, 1)} ${food.einheit}`;
  const count = food.stueck && menge / food.stueck.gramm;
  if (!count || count % 0.5 !== 0) return amount;
  return `${zahl(count, 1)} ${count === 1 ? food.stueck!.name : food.stueck!.mehrzahl}, ${amount}`;
}

/** Hours, minutes and seconds, or minutes and seconds below one hour. */
export function dauer(seconds: number, withHours = seconds >= 3600): string {
  const s = Math.max(0, Math.floor(seconds));
  const two = (n: number) => String(n).padStart(2, '0');
  const minutes = Math.floor(s / 60);
  return withHours ? `${Math.floor(minutes / 60)}:${two(minutes % 60)}:${two(s % 60)}` : `${minutes}:${two(s % 60)}`;
}

export function uhrzeit(hours: number): string {
  const minutes = Math.round(hours * 60) % 1440;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

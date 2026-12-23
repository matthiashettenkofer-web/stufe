import { expect, test } from 'vitest';
import { BEISPIELTAG, GESTERN_ABEND, LEBENSMITTEL, ZIEL } from './beispiel';
import { eintragAus, nurKalorien, ohneMakros, summe } from './rechnen';

const energy = (n: { eiweiss: number; kohlenhydrate: number; fett: number }) =>
  4 * n.eiweiss + 4 * n.kohlenhydrate + 9 * n.fett;

test('calories of every food match its macros', () => {
  for (const food of LEBENSMITTEL) {
    const { kcal, eiweiss, kohlenhydrate, fett } = food.je;
    expect(Math.abs(kcal - energy({ eiweiss: eiweiss!, kohlenhydrate: kohlenhydrate!, fett: fett! })), food.name).toBeLessThanOrEqual(1);
  }
});

test('goal and day totals match their macros', () => {
  expect(energy(ZIEL)).toBe(ZIEL.kcal);
  const total = summe(BEISPIELTAG);
  expect(total.kcal).toBe(BEISPIELTAG.reduce((sum, e) => sum + e.werte.kcal, 0));
  expect(Math.abs(total.kcal - energy({ eiweiss: total.eiweiss.wert!, kohlenhydrate: total.kohlenhydrate.wert!, fett: total.fett.wert! }))).toBeLessThanOrEqual(5);
  expect(GESTERN_ABEND.every((e) => e.mahlzeit === 'Abend')).toBe(true);
});

test('a missing nutrient stays null and is counted, never added as 0', () => {
  const bread = LEBENSMITTEL.find((f) => f.je.zucker === null)!;
  const entry = eintragAus(bread, 100, 'Abend');
  expect(entry.werte.zucker).toBeNull();
  expect(summe([entry]).zucker).toEqual({ wert: null, ohneAngabe: 1 });
  const oats = eintragAus(LEBENSMITTEL.find((f) => f.id === 'haferflocken')!, 100, 'Abend');
  expect(summe([entry, oats]).zucker).toEqual({ wert: 0.7, ohneAngabe: 1 });
  expect(summe([]).zucker).toEqual({ wert: 0, ohneAngabe: 0 });
});

test('an entry missing any macro counts as incomplete', () => {
  const food = LEBENSMITTEL[0]!;
  const proteinOnly = { ...food, je: { ...food.je, kohlenhydrate: null, fett: null } };
  const entries = [eintragAus(food, 100, 'Abend'), eintragAus(proteinOnly, 100, 'Abend'), nurKalorien('', 300, 'Abend')];
  expect(ohneMakros(entries)).toBe(2);
});

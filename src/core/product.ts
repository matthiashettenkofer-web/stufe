/** Values per 100 g; null means the source does not say. */
export type Nutrients = Record<
  'kcal' | 'protein' | 'carbs' | 'fat' | 'sugar' | 'saturatedFat' | 'fiber' | 'salt',
  number | null
>;

export type Product = { barcode: string; name: string; brand: string | null; per100: Nutrients };

export type LookupResult =
  | { status: 'found'; product: Product }
  | { status: 'notFound' | 'offline' | 'rateLimited' | 'error' };

const KJ_PER_KCAL = 4.184;

function num(value: unknown): number | null {
  // Number('') and Number(null) are 0, so only numbers and non-blank text are converted.
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const text = (value: unknown) => (typeof value === 'string' && value.trim()) || null;

/** Turns the `product` object of an Open Food Facts answer into a Product. */
export function toProduct(barcode: string, source: Record<string, unknown>): Product {
  const n = (source.nutriments ?? {}) as Record<string, unknown>;
  const kj = num(n['energy-kj_100g']) ?? num(n.energy_100g);
  return {
    barcode,
    name: text(source.product_name_de) ?? text(source.product_name) ?? 'Ohne Namen',
    brand: text(source.brands),
    per100: {
      kcal: num(n['energy-kcal_100g']) ?? (kj === null ? null : kj / KJ_PER_KCAL),
      protein: num(n.proteins_100g),
      carbs: num(n.carbohydrates_100g),
      fat: num(n.fat_100g),
      sugar: num(n.sugars_100g),
      saturatedFat: num(n['saturated-fat_100g']),
      fiber: num(n.fiber_100g),
      salt: num(n.salt_100g),
    },
  };
}

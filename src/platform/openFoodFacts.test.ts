import { describe, expect, it } from 'vitest';
import { lookupProduct } from './openFoodFacts';

const code = '4006381333931';
const reply = (status: number, body: unknown) =>
  (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;
const found = (product: object) => reply(200, { status: 1, product });
const hit = (nutriments: object) => found({ product_name_de: 'Test', nutriments });

async function product(fetchFn: typeof fetch) {
  const r = await lookupProduct(code, fetchFn);
  if (r.status !== 'found') throw new Error(r.status);
  return r.product;
}
const kcal = async (n: object) => (await product(hit(n))).per100.kcal;
const status = async (fetchFn: typeof fetch) => (await lookupProduct(code, fetchFn)).status;

describe('lookupProduct', () => {
  it('fragt nur die nötigen Felder des Produkts ab', async () => {
    let asked = '';
    await lookupProduct(code, (async (url) => {
      asked = String(url);
      return new Response('{"status":0}', { status: 404 });
    }) as typeof fetch);
    expect(asked).toBe(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_de,brands,nutriments`,
    );
  });

  it('liest kcal, rechnet sonst aus Kilojoule um', async () => {
    expect(await kcal({ 'energy-kcal_100g': 250, energy_100g: 1 })).toBe(250);
    expect(await kcal({ energy_100g: 418.4 })).toBeCloseTo(100);
    expect(await kcal({ 'energy-kj_100g': 836.8 })).toBeCloseTo(200);
  });

  it('liest alle Nährwerte, auch als Zahlentext', async () => {
    const p = await product(
      hit({
        'energy-kcal_100g': '250',
        proteins_100g: 1,
        carbohydrates_100g: '2.5',
        fat_100g: 3,
        sugars_100g: 4,
        'saturated-fat_100g': 5,
        fiber_100g: 0,
        salt_100g: '0.03',
      }),
    );
    expect(p.per100).toEqual({
      kcal: 250, protein: 1, carbs: 2.5, fat: 3, sugar: 4, saturatedFat: 5, fiber: 0, salt: 0.03,
    });
  });

  it('meldet fehlende und unbrauchbare Werte als null, nie als 0', async () => {
    expect(await kcal({})).toBeNull();
    for (const bad of ['', '  ', 'viel', 'Infinity', null, true, [], {}]) {
      expect(await kcal({ 'energy-kcal_100g': bad, fat_100g: bad }), JSON.stringify(bad)).toBeNull();
    }
    const p = await product(found({}));
    expect(Object.values(p.per100)).toEqual(Array(8).fill(null));
  });

  it('nimmt den deutschen Namen, sonst den allgemeinen, sonst „Ohne Namen“', async () => {
    const name = async (p: object) => (await product(found(p))).name;
    expect(await name({ product_name_de: 'Hafer', product_name: 'Oats' })).toBe('Hafer');
    expect(await name({ product_name_de: ' ', product_name: 'Oats' })).toBe('Oats');
    expect(await name({})).toBe('Ohne Namen');
  });

  it('übernimmt Barcode und Marke', async () => {
    expect(await product(found({ brands: 'Beispielmarke' }))).toMatchObject({ barcode: code, brand: 'Beispielmarke' });
    expect((await product(found({ brands: '' }))).brand).toBeNull();
  });

  it('unterscheidet die Fehlerfälle', async () => {
    expect(await status(reply(404, { status: 0 }))).toBe('notFound');
    expect(await status(reply(200, { status: 0 }))).toBe('notFound');
    expect(await status(reply(429, {}))).toBe('rateLimited');
    expect(await status(reply(503, {}))).toBe('rateLimited');
    expect(await status(reply(500, {}))).toBe('error');
    expect(await status(reply(200, {}))).toBe('error');
    expect(await status(reply(200, null))).toBe('error');
    expect(await status((async () => new Response('<html>')) as typeof fetch)).toBe('error');
    expect(await status(async () => { throw new TypeError(); })).toBe('offline');
  });
});

import { toProduct, type LookupResult } from '../core/product';

const API = 'https://world.openfoodfacts.org/api/v2/product/';
const FIELDS = 'product_name,product_name_de,brands,nutriments';

export async function lookupProduct(barcode: string, fetchFn: typeof fetch = fetch): Promise<LookupResult> {
  let response: Response;
  try {
    // The time limit keeps a stalled mobile connection from waiting forever.
    response = await fetchFn(`${API}${encodeURIComponent(barcode)}.json?fields=${FIELDS}`, {
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { status: 'offline' };
  }
  if (response.status === 404) return { status: 'notFound' };
  if (response.status === 429 || response.status === 503) return { status: 'rateLimited' };
  if (!response.ok) return { status: 'error' };
  try {
    const body = await response.json();
    if (body.status === 0) return { status: 'notFound' };
    if (typeof body.product !== 'object' || !body.product) return { status: 'error' };
    return { status: 'found', product: toProduct(barcode, body.product) };
  } catch {
    return { status: 'error' };
  }
}

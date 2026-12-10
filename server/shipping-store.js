import { readPackingConfig } from './shipping-packages.js';

export function createShippingStore(env, fetchApi) {
  const url = new URL(env.SUPABASE_URL);
  const secret = env.SUPABASE_SECRET_KEY?.trim();
  const key = secret || env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key || url.protocol !== 'https:') throw new Error('Missing shipping database configuration');

  const endpoint = new URL('/rest/v1/rpc/get_shipping_packing', url).href;
  const headers = { apikey: key, 'Content-Type': 'application/json' };
  if (!secret) headers.Authorization = 'Bearer ' + key;

  return async productIds => {
    const response = await fetchApi(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ product_ids: [...productIds] }),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) throw new Error('Shipping database unavailable');
    return readPackingConfig(await response.json());
  };
}

import { cepPattern, readPackingConfig } from './shipping-packages.js';

const hosts = new Map([
  ['sandbox', 'https://sandbox.superfrete.com'],
  ['production', 'https://api.superfrete.com']
]);
const services = new Map([[1, 'PAC'], [2, 'SEDEX']]);

export function readSuperfreteConfig(env) {
  const environment = env.SUPERFRETE_ENVIRONMENT || 'sandbox';
  const host = hosts.get(environment);
  const originCep = env.SHIPPING_ORIGIN_CEP || '55200970';
  const token = env.SUPERFRETE_TOKEN;
  const contact = env.SHIPPING_CONTACT_EMAIL;
  if (!host || !cepPattern.test(originCep) || !token?.trim() ||
      !/^[^\s@()]+@[^\s@()]+\.[^\s@()]+$/.test(contact || '')) {
    throw new Error('Missing shipping configuration');
  }
  return {
    host, originCep, token, environment,
    userAgent: 'ArteXukuru/1.0 (' + contact + ')',
    packing: env.SHIPPING_PACKING_JSON ? readPackingConfig(env.SHIPPING_PACKING_JSON) : null
  };
}

function normalizeOptions(rows) {
  if (!Array.isArray(rows)) throw new Error('Invalid shipping response');
  const options = new Map();
  const seen = new Set();
  for (const row of rows) {
    if (!services.has(row?.id)) continue;
    if (seen.has(row.id)) throw new Error('Duplicate shipping service');
    seen.add(row.id);
    if (row.error || row.has_error) continue;
    const days = row.delivery_range?.max ?? row.delivery_time;
    const priceCents = Math.round(row.price * 100);
    if (typeof row.price !== 'number' || row.price < 0 || !Number.isSafeInteger(priceCents) ||
        !Number.isSafeInteger(days) || days < 0) throw new Error('Invalid shipping quote');
    options.set(row.id, { code: String(row.id), name: services.get(row.id), priceCents, days });
  }
  return options;
}

export function createSuperfreteClient(config, fetchApi = fetch) {
  return {
    async quote(cep, packages) {
      const signal = AbortSignal.timeout(10_000);
      const quotes = [];
      // A quotation describes one physical parcel. Limit concurrency to three requests.
      for (let offset = 0; offset < packages.length; offset += 3) {
        const batch = await Promise.all(packages.slice(offset, offset + 3).map(async box => {
          const [length, width, height] = box.sizeCm;
          const response = await fetchApi(config.host + '/api/v0/calculator', {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + config.token,
              'User-Agent': config.userAgent,
              'Content-Type': 'application/json',
              Accept: 'application/json'
            },
            body: JSON.stringify({
              from: { postal_code: config.originCep },
              to: { postal_code: cep },
              services: '1,2',
              package: { length, width, height, weight: box.weightG / 1000 }
            }),
            signal,
            redirect: 'error'
          });
          const body = await response.json();
          if (response.status === 400 && body?.errors?.['freight.calculator.no_result']) return new Map();
          if (!response.ok) throw new Error('Shipping unavailable');
          return normalizeOptions(body);
        }));
        quotes.push(...batch);
      }
      const options = [];
      for (const code of services.keys()) {
        if (!quotes.length || quotes.some(quote => !quote.has(code))) continue;
        const parts = quotes.map(quote => quote.get(code));
        const priceCents = parts.reduce((sum, part) => sum + part.priceCents, 0);
        if (!Number.isSafeInteger(priceCents)) throw new Error('Invalid shipping total');
        options.push({ ...parts[0], priceCents, days: Math.max(...parts.map(part => part.days)) });
      }
      return options.sort((a, b) => a.priceCents - b.priceCents || a.days - b.days);
    }
  };
}

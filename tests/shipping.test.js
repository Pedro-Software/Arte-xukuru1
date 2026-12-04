import { expect, it, vi } from 'vitest';
import { createSuperfreteClient, readSuperfreteConfig } from '../server/superfrete.js';
import { packItems, validateQuoteRequest } from '../server/shipping-packages.js';
import { createShippingHandler } from '../api/shipping-quote.js';
import { shippingDevPlugin } from '../server/shipping-dev.js';
import { createServer } from 'vite';

const id = '00000000-0000-4000-8000-000000000001';
const config = readSuperfreteConfig({
  SUPERFRETE_TOKEN: 'test-token',
  SHIPPING_CONTACT_EMAIL: 'test@example.com',
  SHIPPING_PACKING_JSON: JSON.stringify({
    products: { [id]: { sizeMm: [130, 110, 40], weightG: 300 } },
    boxes: [{ insideMm: [140, 120, 85], outsideMm: [155, 135, 95], tareG: 80, maxGrossG: 800 }]
  })
});
const box = { weightG: 680, sizeCm: [16, 14, 10] };
const env = {
  SUPERFRETE_TOKEN: 'test-token',
  SHIPPING_CONTACT_EMAIL: 'test@example.com'
};

it('bloqueia cotação de itens sem medidas antes de acessar a SuperFrete', async () => {
  const upstream = vi.fn();
  const handler = createShippingHandler(env, upstream);
  const request = new Request('http://localhost/api/shipping-quote', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cep: '01001001', items: [{ productId: id, quantity: 1 }] })
  });
  const response = await handler.fetch(request);
  expect(response.status).toBe(422);
  expect(await response.json()).toEqual({ error: 'items_unavailable' });
  expect(upstream).not.toHaveBeenCalled();
});

it('serve a rota de frete no Vite com erros JSON e validação de método', async () => {
  const server = await createServer({
    configFile: false, plugins: [shippingDevPlugin(env)],
    server: { host: '127.0.0.1', port: 0 }
  });
  try {
    await server.listen();
    const address = server.httpServer.address();
    const url = 'http://127.0.0.1:' + address.port + '/api/shipping-quote';
    expect((await fetch(url)).status).toBe(405);
    const response = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cep: '01001001', items: [{ productId: id, quantity: 1 }] })
    });
    expect(response.status).toBe(422);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ error: 'items_unavailable' });
    expect((await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'invalid'
    })).status).toBe(400);
  } finally {
    await server.close();
  }
});

it('consolida itens e inclui tara e dimensões externas de cada caixa', () => {
  const request = validateQuoteRequest({ cep: '01001001', items: [
    { productId: id, quantity: 2 }, { productId: id, quantity: 1 }
  ] });
  expect(packItems(request.quantities, config.packing)).toEqual([box, { weightG: 380, sizeCm: [16, 14, 10] }]);
  expect(packItems(new Map([['missing', 1]]), config.packing)).toBeNull();
  expect(validateQuoteRequest({ cep: '00000000', items: [{ productId: id, quantity: 1 }] })).toBeNull();
});

it('envia caixas em kg, soma os fretes e usa o maior prazo por serviço', async () => {
  const mockFetch = vi.fn(async (url, options) => {
    expect(url).toBe('https://sandbox.superfrete.com/api/v0/calculator');
    expect(options.headers.Authorization).toBe('Bearer test-token');
    const body = JSON.parse(options.body);
    expect(body.from.postal_code).toBe('55200970');
    expect(body.services).toBe('1,2');
    expect(body.package).toEqual({ length: 16, width: 14, height: 10, weight: 0.68 });
    return Response.json([
      { id: 1, price: 18.61, delivery_time: 3, delivery_range: { min: 3, max: 5 } },
      { id: 2, error: 'Indisponível' }
    ]);
  });
  expect(await createSuperfreteClient(config, mockFetch).quote('01001001', [box, box]))
    .toEqual([{ code: '1', name: 'PAC', priceCents: 3722, days: 5 }]);
  expect(mockFetch).toHaveBeenCalledTimes(2);
});

it('omite serviço indisponível para qualquer um dos volumes', async () => {
  const mockFetch = vi.fn()
    .mockResolvedValueOnce(Response.json([{ id: 1, price: 10, delivery_time: 2 }]))
    .mockResolvedValueOnce(Response.json({ errors: { 'freight.calculator.no_result': ['Indisponível'] } }, { status: 400 }));
  expect(await createSuperfreteClient(config, mockFetch).quote('01001001', [box, box])).toEqual([]);
});

it.each([401, 429, 503])('trata HTTP %s sem expor informações do provedor', async status => {
  const mockFetch = vi.fn(async () => Response.json({ error: 'private' }, { status }));
  await expect(createSuperfreteClient(config, mockFetch).quote('01001001', [box])).rejects.toThrow('Shipping unavailable');
});

it('rejeita preço incompleto e configuração ausente', async () => {
  expect(() => readSuperfreteConfig({})).toThrow();
  const mockFetch = vi.fn(async () => Response.json([{ id: 1, price: null, delivery_time: 3 }]));
  await expect(createSuperfreteClient(config, mockFetch).quote('01001001', [box])).rejects.toThrow('Invalid shipping quote');
});

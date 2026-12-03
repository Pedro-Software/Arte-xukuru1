import { createSuperfreteClient, readSuperfreteConfig } from '../server/superfrete.js';
import { packItems, validateQuoteRequest } from '../server/shipping-packages.js';

const maxBodyBytes = 8192;
const maxPackages = 10;
let integration;

function json(status, body, headers) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' }, { Allow: 'POST' });
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return json(415, { error: 'invalid_request' });
    }
    if (Number(request.headers.get('content-length')) > maxBodyBytes) return json(413, { error: 'invalid_request' });

    let quoteRequest;
    try {
      const body = await request.text();
      if (Buffer.byteLength(body) > maxBodyBytes) return json(413, { error: 'invalid_request' });
      quoteRequest = validateQuoteRequest(JSON.parse(body));
    } catch {
      return json(400, { error: 'invalid_request' });
    }
    if (!quoteRequest) return json(400, { error: 'invalid_request' });

    try {
      if (!integration) {
        const config = readSuperfreteConfig(process.env);
        integration = { config, client: createSuperfreteClient(config) };
      }
      const { config, client } = integration;
      const packages = packItems(quoteRequest.quantities, config.packing);
      if (!packages) return json(422, { error: 'items_unavailable' });
      if (packages.length > maxPackages) {
        return json(422, { error: 'too_many_packages' });
      }

      const options = await client.quote(quoteRequest.cep, packages);
      return json(200, { options, volumeCount: packages.length, sandbox: config.environment === 'sandbox' });
    } catch {
      return json(503, { error: 'shipping_unavailable' });
    }
  }
};

import { createShippingHandler } from '../api/shipping-quote.js';

export function shippingDevPlugin(env, fetchApi) {
  return {
    name: 'shipping-api',
    apply: 'serve',
    configureServer(server) {
      const handler = createShippingHandler(env, fetchApi);
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/api/shipping-quote') return next();
        try {
          const chunks = [];
          let size = 0;
          for await (const chunk of req) {
            size += chunk.length;
            if (size > 8192) {
              res.writeHead(413, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
              res.end(JSON.stringify({ error: 'invalid_request' }));
              return;
            }
            chunks.push(chunk);
          }
          const body = Buffer.concat(chunks);
          const request = new Request('http://localhost/api/shipping-quote', {
            method: req.method,
            headers: req.headers,
            body: ['GET', 'HEAD'].includes(req.method) ? undefined : body
          });
          const response = await handler.fetch(request);
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(await response.text());
        } catch {
          res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
          res.end(JSON.stringify({ error: 'shipping_unavailable' }));
        }
      });
    }
  };
}

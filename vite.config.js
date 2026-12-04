import { defineConfig, loadEnv } from 'vite';
import { shippingDevPlugin } from './server/shipping-dev.js';

export default defineConfig(({ mode }) => ({
  plugins: [shippingDevPlugin(loadEnv(mode, process.cwd(), ''))],
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  build: {
    rollupOptions: {
      input: {
        storefront: 'index.html',
        admin: 'admin.html'
      }
    }
  },
  test: { environment: 'node' }
}));

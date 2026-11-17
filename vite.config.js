import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { originalDesignPages } from './scripts/design-pages.js';

export default defineConfig({
  plugins: [
    originalDesignPages(),
    {
      name: 'admin-routes',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.split('?')[0] === '/06-booking-confirmed.html') req.url = '/booking-confirmed/index.html';
          if (/^\/admin\//.test(req.url) && !req.url.includes('.')) req.url = '/admin/index.html';
          next();
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.split('?')[0] === '/06-booking-confirmed.html') req.url = '/booking-confirmed/index.html';
          if (/^\/admin\//.test(req.url) && !req.url.includes('.')) req.url = '/admin/index.html';
          next();
        });
      },
    },
  ],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        [
          'index.html',
          'admin/index.html',
          'profile/index.html',
          'gallery/index.html',
          'my-gallery/index.html',
          'auth/index.html',
          'policies/index.html',
          'date-time/index.html',
          'customer-details/index.html',
          'review-booking/index.html',
          'booking-checking/index.html',
          'booking-confirmed/index.html',
          'scan-qr/index.html',
        ].map((path) => [path, resolve(path)]),
      ),
    },
  },
});

// @ts-check
import { defineConfig } from 'astro/config';
import { serviceWorker } from './scripts/service-worker.mjs';

export default defineConfig({
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  image: { service: { entrypoint: 'astro/assets/services/sharp' } },
  integrations: [serviceWorker()],
  devToolbar: { enabled: false },
});

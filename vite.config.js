import { defineConfig } from 'vite';

export default defineConfig({
  /* Relative paths, so the built game runs from any folder of any static host. */
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { host: '127.0.0.1' }
});

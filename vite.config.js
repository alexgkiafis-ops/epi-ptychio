import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { book } from './tools/book/vite.mjs';

/* A place says where its sounds are: new URL('./sounds.js', import.meta.url). Vite would copy that file next to the pictures as it is.
   But it is code, and the worker that makes the sounds has it already (src/audio/places.js). So only its name stays: 'courses/k25/class/sounds.js'. */
const SRC = fileURLToPath(new URL('./src', import.meta.url));
const sounds = {
  name: 'sounds-of-places', enforce: 'pre',
  transform(code, id) {
    if (!code.includes('sounds.js') || !code.includes('import.meta.url')) return;
    const from = dirname(id.split('?')[0]);
    return { code: code.replace(/new URL\(\s*(['"`])(\.[^'"`]*sounds\.js)\1\s*,\s*import\.meta\.url\s*\)/g, (_, q, file) => JSON.stringify(relative(SRC, resolve(from, file)).replaceAll('\\', '/'))), map: null };
  }
};

export default defineConfig({
  /* Relative paths, so the built game runs from any folder of any static host. */
  base: './',
  plugins: [sounds, book()],
  /* The worker downloads the sounds of a place when somebody goes there, and only modules can do that. */
  worker: { format: 'es' },
  /* Two doors: the game, and the book of the course on its own address, /vivlio/ (docs/book-format.md). */
  build: { target: 'es2022', chunkSizeWarningLimit: 900, rolldownOptions: { input: ['./index.html', './vivlio/index.html'].map(f => fileURLToPath(new URL(f, import.meta.url))) } },
  server: { host: '127.0.0.1' }
});

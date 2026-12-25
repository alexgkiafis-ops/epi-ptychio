import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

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
  base: './', cacheDir: '/tmp/claude-1000/-home-alexturing-study-project/c523763f-2494-45da-a08b-83846ce230f3/scratchpad/cable/vite',   /* only here, never committed: every copy shares one node_modules, and their caches throw each other out */
  plugins: [sounds],
  /* The worker downloads the sounds of a place when somebody goes there, and only modules can do that. */
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  server: { host: '127.0.0.1' }
});

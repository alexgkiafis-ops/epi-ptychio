/* Makes look/index.html and look/contents.html from their sources, and look/demo.js from demo-src.js.
     `…`      signs, written as everywhere in the project (src/ui/maths.js): `a^nb^n` `q_0` `⟨⟨M⟩⟩`
     [[…]]    a term where it is first said
   node look/work/build.mjs */
import { readFile, writeFile } from 'node:fs/promises';
import { maths } from '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/ui/maths.js';
import { rolldown } from '/home/alexturing/study_project/node_modules/rolldown/dist/index.mjs';

const here = new URL('.', import.meta.url).pathname, look = new URL('..', import.meta.url).pathname;
const slug = s => s.toLowerCase().replace(/[^a-zα-ωά-ώ0-9]+/g, '-');
for (const name of ['index', 'contents']) {
  const src = await readFile(`${here}${name}.src.html`, 'utf8').catch(() => null);
  if (src === null) continue;
  const html = src.replace(/`([^`]+)`/g, (_, s) => `<code>${maths(s)}</code>`).replace(/\[\[([^\]]+)\]\]/g, (_, s) => `<a class="term" href="contents.html#lexiko-${slug(s)}">${s}</a>`);
  await writeFile(`${look}${name}.html`, html);
  console.log(name, html.length);
}
const bundle = await rolldown({ input: `${here}demo-src.js`, logLevel: 'warn' });
await bundle.write({ file: `${look}demo.js`, format: 'iife' });
await bundle.close();

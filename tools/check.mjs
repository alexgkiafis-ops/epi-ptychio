/* npm run check: everything that needs a real browser. About two minutes.
   node tools/check.mjs music edges   only these parts */
import { spawn } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './browser.mjs';

const folder = join(ROOT, 'tools/checks'), all = (await readdir(folder)).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4));
const parts = process.argv.length > 2 ? process.argv.slice(2) : all, waiting = [...parts], began = Date.now();
let failed = 0;
const one = name => new Promise(done => {
  const child = spawn(process.execPath, [join(folder, name + '.mjs')], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  let text = '';
  child.stdout.on('data', d => { text += d; }); child.stderr.on('data', d => { text += d; });
  child.on('exit', code => { failed += code ? 1 : 0; console.log(`\n== ${name} ${code ? 'FAILED' : 'passed'} (${((Date.now() - began) / 1000).toFixed(0)} s)\n${text.trimEnd()}`); done(); });
});
/* Two at a time, each with its own Chrome of up to 1 GB: more would slow each other down, spoil the timing and fill the memory. */
await Promise.all(Array.from({ length: 2 }, async () => { while (waiting.length) await one(waiting.shift()); }));
console.log(`\n${parts.length - failed} of ${parts.length} parts passed, ${((Date.now() - began) / 1000).toFixed(0)} s`);
process.exitCode = failed ? 1 : 0;

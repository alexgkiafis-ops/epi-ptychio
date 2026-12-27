/* npm run check: everything that needs a real browser. About two minutes.
     node tools/check.mjs music edges      only these parts          node tools/check.mjs --all      also what is good, line by line
   Each part is a file in tools/checks and runs alone too: tools/turn.sh node tools/checks/edges.mjs. A part that fails says what it saw and where, and leaves pictures. «warn» is a fault in
   something that no player gets to see yet: it is said and fails nothing. */
import { spawn } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ROOT } from './browser.mjs';

const folder = join(ROOT, 'tools/checks'), files = (await readdir(folder)).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)), args = process.argv.slice(2), all = args.includes('--all'), only = args.filter(a => !a.startsWith('--'));
/* The longest first, so that none of them is left over at the end. A new part, which is not here, goes before all of them. demo is played on two screens, side by side. */
/* 27/12/2026. A shared computer can reserve just one browser for the whole check. */
const LONG = ['land', 'demo phone', 'edges', 'demo computer', 'places', 'music', 'sizes', 'keys', 'phone', 'steps', 'build', 'barriers'], SIDE = process.env.STUDY_CHECK_JOBS === '1' ? 1 : 3, LONGEST = 600;
const parts = (only.length ? only : files).flatMap(name => name === 'demo' ? ['demo phone', 'demo computer'] : name).sort((a, b) => LONG.indexOf(a) - LONG.indexOf(b)), waiting = [...parts], began = Date.now(), failed = [];
let warned = 0;
const one = name => new Promise(done => {
  const [file, ...options] = name.split(' '), from = Date.now(), child = spawn(process.execPath, [join(folder, file + '.mjs'), ...options], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  let text = '';
  child.stdout.on('data', d => { text += d; }); child.stderr.on('data', d => { text += d; });
  const late = setTimeout(() => { text += `FAIL  no end after ${LONGEST} s\n`; child.kill(); }, LONGEST * 1000);   /* one that hangs must not hold up the others for ever */
  child.on('exit', code => {
    clearTimeout(late); code ??= 1;
    const lines = text.trimEnd().split('\n'), good = lines.filter(l => l.startsWith('  ok ')).length;
    if (code) failed.push(name); warned += lines.filter(l => l.startsWith('warn ')).length;
    console.log(`\n== ${name} ${code ? 'FAILED' : 'passed'}: ${good} things are right (${((Date.now() - from) / 1000).toFixed(0)} s)`);
    const told = lines.filter(l => all || code || !l.startsWith('  ok ')).join('\n'); if (told.trim()) console.log(told);
    done();
  });
});
/* Three at a time, each with its own Chrome of up to 1 GB: more would slow each other down, spoil the timing and fill the memory. */
await Promise.all(Array.from({ length: SIDE }, async () => { while (waiting.length) await one(waiting.shift()); }));
console.log(`\n${parts.length - failed.length} of ${parts.length} parts passed, ${((Date.now() - began) / 1000).toFixed(0)} s.${failed.length ? ` FAILED: ${failed.join(', ')}.` : ''}${warned ? ` ${warned} warnings about places that are not open yet.` : ''}`);
process.exitCode = failed.length ? 1 : 0;

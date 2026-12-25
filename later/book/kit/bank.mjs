import { existsSync } from 'node:fs';
const B = '/home/alexturing/.claude/jobs/bdb68482/tmp/book/bank/', [what, ...names] = process.argv.slice(2);
const plain = v => JSON.stringify(v, (k, x) => typeof x === 'function' ? String(x) : x, 1);
for (const n of what === 'list' ? names : new Set(names.map(x => x.split('-')[0]))) {
  if (!existsSync(B + n + '.mjs')) { console.log(`${n}: not written yet`); continue; }
  const { PROBLEMS } = await import(B + n + '.mjs').catch(e => ({ PROBLEMS: (console.log(`${n}: being written (${e.message})`), []) }));
  for (const p of PROBLEMS) if (what === 'list') console.log(`${p.id} [${p.level}] ${p.title} · ${p.idea}`); else if (names.includes(p.id)) console.log(plain(p));
}

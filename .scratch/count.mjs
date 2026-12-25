/* Scratch, never committed: the two limits of docs/script.md, counted in docs/script-mountain.md. At most 14 words a line, at most 45 before he does something. */
import { readFileSync } from 'node:fs';

const DOC = readFileSync(new URL('../docs/script-mountain.md', import.meta.url), 'utf8');
const words = t => t.replace(/\*\([^*]*\)\*/g, '').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
const quotes = line => { const out = []; let deep = 0, from = 0; [...line].forEach((c, i) => { if (c === '«') { if (!deep++) from = i + 1; } else if (c === '»' && !--deep) out.push([...line].slice(from, i).join('')); }); return out; };
let run = 0, first = 0, bad = 0;
const close = n => { if (run > 45) { console.log(`TALK ${run} words, lines ${first}–${n - 1}`); bad++; } run = 0; };
DOC.split('\n').forEach((line, i) => {
  const n = i + 1;
  if (line.startsWith('> ')) {
    const bare = line.replace(/\*\([^*]*\)\*/g, ''), said = bare.slice(Math.max(0, bare.indexOf(': «'))), q = quotes(said)[0] ?? '', w = words(q);
    if (w > 14 && !q.startsWith('Πάμε μαζί: (a')) { console.log(`LINE ${w} words, line ${n}: ${q}`); bad++; }
    const plain = /^> (Γ|Π|Ο|Δ|Σ|Μ|Ε): «/.test(line);
    if (!plain) close(n);                       // a line with a condition before the speaker is said alone, or after another
    if (!run) first = n; run += w;
    if (!plain) close(n + 1);
  } else {
    close(n);
    if (line.startsWith('| `')) {
      const cells = line.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim()), says = cells.at(-1) === '' ? cells.at(-2) : cells.at(-1);
      for (const part of cells.slice(2).join(' · ').replace(/\*\([^*]*\)\*/g, '').split(/ \/ | \*ή\* | · /)) { const t = part.replace(/^\([^)]*\) /, '').replace(/^(Π|Μ|Γ): /, ''); if (/[.!;]$/.test(t.trim()) && words(t) > 14) { console.log(`CELL ${words(t)} words, line ${n}: ${t}`); bad++; } }
      void says;
    }
  }
});
const goals = DOC.split('\n\n').filter(b => b.startsWith('| Στόχος |')).flatMap(b => b.split('\n').slice(2));
console.log(`${DOC.split('\n').filter(l => l.startsWith('> ')).length} lines that are said, ${goals.length} rows of goals, ${DOC.split('\n').filter(l => l.startsWith('| `')).length} rows with a name. ${bad} over a limit.`);
for (const g of goals) { const c = g.split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim()); if (c.length !== 3 || c.some(x => !x)) console.log('GOAL without three cells:', g); }

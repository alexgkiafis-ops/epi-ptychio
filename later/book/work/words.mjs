/* words.mjs <chapter.md>…: how long a chapter is for the one who reads it. text: everything before the first problem, without check blocks, keys and answers. */
import { readFileSync } from 'node:fs';
const KEYS = /^(language|alphabet|right|wrong|in|out|answer|skills|length|upto|states|kind|run|place|show|word|cut|n|ask|lemma|like|same|differ|first|boxes|automaton|start|final|exam|part|short|needs|minutes)\s*:/;
for (const f of process.argv.slice(2)) {
  let t = readFileSync(f, 'utf8').replace(/^:::check[\s\S]*?^:::\s*$/gm, ''); const at = t.search(/^:::problem/m), [a, b] = at < 0 ? [t, ''] : [t.slice(0, at), t.slice(at)];
  const count = s => s.split('\n').filter(l => !KEYS.test(l.trim()) && !/^\s*[>(]/.test(l) && !/^:::/.test(l.trim())).join(' ').split(/\s+/).filter(w => /\p{L}{2,}/u.test(w)).length, n = (b.match(/^:::problem/gm) ?? []).length;
  console.log(`${f.split('/').pop()}: text ${count(a)} words, ${n} problems with ${count(b)} words (${n ? Math.round(count(b) / n) : 0} each)`);
}

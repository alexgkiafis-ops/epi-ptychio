/* Every board of two lines that he can write for the bridge (a, b, S, up to four signs each): on which shortest word it goes wrong. By the hand of check.js, before it was stopped.
     node notes/laptop/boards.mjs */
const root = new URL('../../', import.meta.url).href;
const { words, accepts, isEmpty, differ, union, parse, derivation, tree } = await import(root + 'src/theory/grammar.js');
const bodies = (signs, n) => { let out = [[]], last = [[]]; for (let i = 0; i < n; i++) { last = last.flatMap(b => signs.map(s => [...b, s])); out = out.concat(last); } return out; };
const has = w => { const m = /^(a*)(b*)$/.exec(w); return !!m && m[1].length === m[2].length; };
const B = bodies(['a', 'b', 'S'], 4);
const short = (a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);
const RIGHT = Array.from({ length: 5 }, (_, n) => 'a'.repeat(n) + 'b'.repeat(n));
const count = new Map(), sample = new Map();
let n = 0; const t0 = performance.now();
for (let i = 0; i < B.length; i++) for (let j = i; j < B.length; j++) {
  const g = { start: 'S', rules: [['S', B[i]], ['S', B[j]]] };
  n++;
  let key;
  if (isEmpty(g)) key = 'endless';
  else {
    const made = words(g, 9, { limit: 20000, alphabet: ['a', 'b'] }), extra = made.filter(w => !has(w)).sort(short)[0];
    const missing = extra === undefined ? RIGHT.filter(w => !accepts(g, w)).sort((a, b) => !a - !b || short(a, b))[0] : undefined;
    key = extra !== undefined ? '+' + extra : missing !== undefined ? '-' + (missing || 'ε') : 'right';
  }
  count.set(key, (count.get(key) ?? 0) + 1);
  if (!sample.has(key)) sample.set(key, []);
  if (sample.get(key).length < 4) sample.get(key).push(g.rules.map(r => r[1].join('') || 'ε').join('|'));
}
console.log(n, 'boards', (performance.now() - t0).toFixed(0), 'ms');
for (const [k, c] of [...count].sort((a, b) => b[1] - a[1])) console.log(k.padEnd(12), c, sample.get(k).join('   '));

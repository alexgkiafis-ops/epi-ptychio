/* Which entries of src/theory/languages.js the ten orders of hands.md are, and whether their sentences agree with them on every word up to 9 letters. */
const T = '/home/alexturing/study_project/src/theory/';
const { LANGUAGES } = await import(T + 'languages.js'), W = await import(T + 'words.js');
const AB = ['a', 'b'], count = (w, c) => [...w].filter(x => x === c).length;
const mine = {
  'order 1': w => w.includes('a') && w.includes('b'),
  'order 2': w => !/a(?!bb)/.test(w),
  'harbour': w => count(w, 'a') <= 2,
  'order 3': w => !w.includes('aa'),
  'order 4': w => /^a*b*$/.test(w) && w.length % 2 === 0,
  'order 5, 6': w => count(w, 'a') === count(w, 'b'),
  'order 7': w => w === W.reverse(w),
  'order 8': w => /^a*b*$/.test(w) && count(w, 'a') <= 2 * count(w, 'b'),
  'order 9': w => { let n = 0; for (const c of w) { n += c === 'a' ? 1 : -1; if (n < 0) return false; } return n === 0; }
};
const words = W.upTo(AB, 9);
for (const [name, has] of Object.entries(mine)) {
  const same = Object.entries(LANGUAGES).filter(([, L]) => L.alphabet.join('') === 'ab' && words.every(w => L.has(w) === has(w))).map(([id, L]) => `${id} [${L.kind}] ${L.asked?.join(', ') || 'no exam'} · ${L.regex ?? L.grammar ?? ''}`);
  console.log(`${name}: ${same.length ? same.join('\n          ') : 'not in languages.js'}`);
}

/* Languages of chapter 30 that need code: what small Turing machines leave on the tape, which words show in which
   round, the first decimals of √2, and the small examples of the solved questions. A pair «input, output» is
   written as one word with c in the middle: abcaba says «with ab the machine leaves aba». */
const ab = ['a', 'b'];
const abc = ['a', 'b', 'c'];
const digits = [...'0123456789'];

/* One step either writes or moves, as in the slides. The head starts on the blank before the word.
   Gives the output, or null if the machine is still running after `limit` steps. */
function output(moves, word, limit = 5000) {
  const tape = ['▷', '⊔', ...word];
  let head = 1;
  let state = 's';
  for (let step = 0; step <= limit; step++) {
    if (state === 'h') return tape.slice(2).join('').replace(/⊔+$/, '');
    const move = moves[`${state} ${tape[head] ?? '⊔'}`];
    if (!move) return null;
    const [next, act] = move;
    if (act === '→') head++;
    else if (act === '←') head--;
    else tape[head] = act;
    while (tape.length <= head) tape.push('⊔');
    state = next;
  }
  return null;
}

/* Figure «append»: writes one a after the word. */
const APPEND = {
  's ⊔': ['q', '→'],
  'q a': ['q', '→'],
  'q b': ['q', '→'],
  'q ⊔': ['r', 'a'],
  'r a': ['r', '←'],
  'r b': ['r', '←'],
  'r ⊔': ['h', '⊔']
};
/* The same with one line changed: on b it writes b and stays, for ever. */
const BROKEN = { ...APPEND, 'q b': ['q', 'b'] };
/* Problem «read-output»: every a becomes b. */
const FLIP = {
  's ⊔': ['q', '→'],
  'q a': ['q', 'b'],
  'q b': ['q', '→'],
  'q ⊔': ['r', '←'],
  'r b': ['r', '←'],
  'r ⊔': ['h', '⊔']
};

const onlyAb = w => /^[ab]*$/.test(w);
const pair = f => ({
  alphabet: abc,
  has: w => {
    const parts = w.split('c');
    return parts.length === 2 && onlyAb(parts[0]) && f(parts[0]) === parts[1];
  }
});

/* The place of a word in the order ε, a, b, aa, ab, …, counted from 1. */
function place(w) {
  let shorter = 0;
  for (let k = 0; k < w.length; k++) shorter += 2 ** k;
  let among = 0;
  for (const letter of w) among = among * 2 + (letter === 'b' ? 1 : 0);
  return shorter + among + 1;
}
/* steps: with which words M stops, and after how many steps. A word that is missing runs for ever. */
const firstRound = (steps, w) => (Object.hasOwn(steps, w) ? Math.max(place(w), steps[w]) : Infinity);
const seenIn = (steps, i) => ({ alphabet: ab, has: w => firstRound(steps, w) <= i });
const firstIn = (steps, i) => ({ alphabet: ab, has: w => firstRound(steps, w) === i });

const TEXT = { a: 3, aa: 1 };
const WARM = { '': 1, a: 4, b: 2 };
const LATE = { a: 6, b: 2, aa: 9, ab: 5, ba: 3, bb: 4 };
const SLOW = { a: 10, b: 3 };

/* The decimals of √2, exactly, from the whole square root of 2 · 10^(2 · count). */
function rootDecimals(count) {
  const n = 2n * 10n ** BigInt(2 * count);
  let x = n;
  let y = (x + 1n) / 2n;
  while (y < x) {
    x = y;
    y = (x + n / x) / 2n;
  }
  return String(x).slice(1);
}
const ROOT = rootDecimals(40);
const within = count => ({ alphabet: digits, has: w => ROOT.slice(0, count).includes(w) });

/* Solved «range»: E gives out b at step 3 and ab at step 7, and the ready word is ab. */
const ready = x => (x.length >= 7 ? 'ab' : x.length >= 3 ? 'b' : 'ab');

const letters = w => [...w].sort().join('');

export default {
  addsGraph: pair(x => output(APPEND, x)),
  brokenHalts: { alphabet: ab, has: w => output(BROKEN, w) !== null },
  flipGraph: pair(x => output(FLIP, x)),
  doubleGraph: pair(x => x + x),
  readyGraph: pair(ready),

  rootTwo18: within(18),
  rootTwo19: within(19),
  thirds: { alphabet: ['3', '8'], has: w => /^3*$/.test(w) },

  textRound2: seenIn(TEXT, 2),
  textRound3: seenIn(TEXT, 3),
  textRound4: seenIn(TEXT, 4),
  warmRound1: seenIn(WARM, 1),
  warmRound2: seenIn(WARM, 2),
  warmRound3: seenIn(WARM, 3),
  warmRound4: seenIn(WARM, 4),
  lateFirst6: firstIn(LATE, 6),
  lateRound6: seenIn(LATE, 6),
  slowRound3: seenIn(SLOW, 3),
  slowRound9: seenIn(SLOW, 9),
  slowRound10: seenIn(SLOW, 10),

  /* f(w) = ww on L = {a}: the image is {aa}. */
  imageDemo: { alphabet: ab, has: w => ['a'].some(u => u + u === w) },
  /* {w | ww ∈ L} for L = {aa}. */
  halfDemo: { alphabet: ab, has: w => ['aa'].includes(w + w) },
  /* L_perm for L = {ab}. */
  permDemo: { alphabet: ab, has: w => ['ab'].some(u => letters(u) === letters(w)) },
  /* range(f) for f(w) = ww. */
  doubles: { alphabet: ab, has: w => w.length % 2 === 0 && w.slice(0, w.length / 2) === w.slice(w.length / 2) }
};

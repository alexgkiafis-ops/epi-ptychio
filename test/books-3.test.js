/* The books of the Plateau and the Tower (turing, recursive, countable, halting, reductions): whatever they say about a machine, a list or a count is worked
   out again here. The proofs in words were checked against material/exams/solutions by hand. No page is needed: the pieces are looked at in a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { FED, inWords, lines, shots, verdict } from '../src/courses/k25/books/bench.js';
import { PAGES as COUNT, ROWS } from '../src/courses/k25/books/countable.js';
import { PAGES as HALT } from '../src/courses/k25/books/halting.js';
import { DECIDES, PAGES as RECURSIVE, SEMI } from '../src/courses/k25/books/recursive.js';
import { FIRST_A, helper, PAGES as REDUCE } from '../src/courses/k25/books/reductions.js';
import { bound, FORTH, PAGES as TURING, SWAP } from '../src/courses/k25/books/turing.js';
import { diagonal, integer } from '../src/theory/sets.js';
import { begin, isOutput, output, problems, run, step } from '../src/theory/turing.js';
import { shortlex, upTo } from '../src/theory/words.js';

const AB = ['a', 'b'], SHORT = upTo(AB, 5);
const text = page => page.html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ').trim();
const wrong = m => problems(m).filter(p => p.kind !== 'missing');

test('six pages each, one thing to try, short enough, every sign closed', () => {
  for (const [name, pages] of Object.entries({ TURING, RECURSIVE, COUNT, HALT, REDUCE })) {
    assert.equal(pages.length, 6, name);
    assert.equal(pages.filter(p => p.live).length, 1, name);
    for (const p of pages) {
      const words = text(p).split(' ').length;
      assert.equal((p.html.match(/class="live/g) ?? []).length, p.live ? 1 : 0, p.title);
      assert.ok(words < 190, `${name}, ${p.title}: ${words} words`);
      assert.doesNotMatch(text(p), /undefined|NaN|\[\[|\]\]|_|\^/, p.title);
      for (const tag of ['p', 'div', 'dl', 'ul', 'li']) assert.equal((p.html.match(new RegExp(`<${tag}[ >]`, 'g')) ?? []).length, (p.html.match(new RegExp(`</${tag}>`, 'g')) ?? []).length, `${p.title} ${tag}`);
    }
  }
});

test('the machine that swaps a and b', () => {
  assert.deepEqual(wrong(SWAP), []);
  for (const w of SHORT) { const r = run(SWAP, w); assert.equal(r.end, 'halted'); assert.ok(isOutput(r), w); assert.equal(output(r), [...w].map(l => l === 'a' ? 'b' : 'a').join(''), w); }
  assert.equal(output(run(SWAP, 'ab')), 'ba');
  assert.equal((shots(SWAP, 'a').match(/<span>/g) ?? []).length, run(SWAP, 'a').steps + 1);
  assert.equal(lines(SWAP.moves)[1], 'δ(q, a) = (r, b)');
  assert.equal(inWords(SWAP.moves[1]), 'Στην κατάσταση q διάβασε a. Έγραψε b και πέρασε στην κατάσταση r.');
});

test('the one that never halts: its third configuration is the first', () => {
  assert.deepEqual(wrong(FORTH), []);
  const c = begin(FORTH, 'a'), third = step(FORTH, step(FORTH, c));
  assert.deepEqual(third, c); assert.equal(run(FORTH, 'a').end, 'loop');
});

test('September 2019: if the head has not gone left within the bound, it never does', () => {
  /* All machines over {a} with one or two states that run, and a halting one: every δ on ⊔ and a. A thousand steps stand for «never». */
  const K = ['s', 'q'], S = ['⊔', 'a'], acts = ['→', '←', '⊔', 'a'];
  const to = ['s', 'q', 'h'].flatMap(p => acts.map(b => [p, b])), pairs = K.flatMap(q => S.map(a => [q, a]));
  let left = 0, never = 0;
  for (let n = 0; n < to.length ** pairs.length; n += 7) {
    let k = n;
    const moves = pairs.map(([q, a]) => { const [p, b] = to[k % to.length]; k = Math.floor(k / to.length); return [q, a, p, b]; });
    const m = { symbols: ['a'], states: ['s', 'q', 'h'], start: 's', halts: ['h'], moves };
    for (const w of ['', 'aa']) {
      let c = begin(m, w), at = null;
      for (let i = 1; i <= 300; i++) { const d = step(m, c); if (!d) break; if (d.head < c.head) { at = i; break; } c = d; }
      if (at === null) never++; else { left++; assert.ok(at <= bound(m, w), JSON.stringify(moves)); }
    }
  }
  assert.ok(left > 1000 && never > 1000);
});

test('two machines for the words that have a b: the same but for one move', () => {
  assert.deepEqual(wrong(DECIDES), []); assert.deepEqual(wrong(SEMI), []);
  assert.deepEqual(DECIDES.moves.slice(0, 3), SEMI.moves.slice(0, 3)); assert.notDeepEqual(DECIDES.moves[3], SEMI.moves[3]);
  for (const w of SHORT) {
    const a = run(DECIDES, w), b = run(SEMI, w), has = w.includes('b');
    assert.equal(a.end, 'halted'); assert.equal(a.state, has ? 'y' : 'n', w);
    assert.equal(b.end, has ? 'halted' : 'loop', w);
  }
});

test('July 2014: the machine of the answer, put together from real ones, halts exactly on the words of the language', () => {
  /* L1: has a b (semidecided). L2: begins with a (semidecided). L3: even length. L4: a^n b^n. N answers for L3 and not L4. */
  const l1 = w => w.includes('b'), l2 = w => w[0] === 'a', n = w => w.length % 2 === 0 && !/^(a*)(b*)$/.exec(w)?.slice(1).every((x, _, [y]) => x.length === y.length);
  const halts = (w, most = 200) => {
    if (n(w)) return true;
    const ms = [SEMI, FIRST_A], c = ms.map(m => begin(m, w)), done = i => ms[i].halts.includes(c[i].state);
    for (let i = 0; i < most; i++) { for (const k of [0, 1]) if (!done(k)) c[k] = step(ms[k], c[k]); if (done(0) && done(1)) return true; }
    return false;
  };
  for (const w of SHORT) assert.equal(halts(w), (l1(w) && l2(w)) || n(w), w);
  assert.ok(n('aa') && !n('ab') && !n('') && n('ba') && halts('ab') && !halts('b'));
});

test('the list of the words, the integers, and the language that is missing', () => {
  const first = []; for (const w of shortlex(AB)) { first.push(w || 'ε'); if (first.length === 8) break; }
  assert.ok(text(COUNT[0]).includes(first.join(', ')), first.join(', '));
  assert.ok(text(COUNT[2]).includes([0, 1, 2, 3, 4, 5, 6].map(n => String(integer(n)).replace('-', '−')).join(', ')));
  const { row } = diagonal(ROWS, '01');
  assert.equal(row, ROWS.map((r, i) => 1 - r[i]).join('')); assert.ok(ROWS.every((r, i) => r.length === ROWS.length && r[i] !== row[i]));
});

test('the machine D: only about itself is Q wrong, and then whatever it says', () => {
  for (const [, halts] of FED) for (const says of halts === null ? [true, false] : [halts]) {
    const v = verdict(halts, says);
    assert.equal(v.runs, says, 'D runs for ever when Q says that it halts');
    assert.equal(v.right, halts !== null);
    if (halts === null) assert.equal(!v.runs, !says, 'D halts exactly when Q said that it does not');
  }
});

test('June 2018: N finds a word that M accepts, in the round where both the word and the steps are enough', () => {
  const words = []; for (const w of shortlex(AB)) { words.push(w); if (words.length === 40) break; }
  const rounds = m => { for (let i = 1; i <= words.length; i++) for (const w of words.slice(0, i)) { const r = run(m, w, { limit: i }); if (r.end === 'halted' && r.state === 'y' && r.steps <= i) return i; } return null; };
  const j = words.indexOf('b') + 1, k = run(SEMI, 'b').steps;
  assert.equal(rounds(SEMI), Math.max(j, k));   /* ε and a make it run for ever, and it is found all the same */
  assert.equal(rounds({ ...FORTH, halts: ['y'] }), null);
});

test('the reduction: M_w takes every word if M halts on w, and none if it does not', () => {
  for (const w of upTo(AB, 3)) {
    const m = helper(FIRST_A, w), halts = run(FIRST_A, w).end === 'halted';
    assert.equal(halts, w.startsWith('a')); assert.deepEqual(wrong(m), [], w);
    for (const x of upTo(AB, 4)) { const r = run(m, x); assert.equal(r.end, halts ? 'halted' : 'loop', `${w} ${x}`); if (halts) assert.equal(r.state, 'y'); }
  }
  for (const w of ['ab', 'ba']) {   /* and before M begins, the tape has w and nothing else */
    const m = helper(FIRST_A, w);
    let c = begin(m, 'bbab'); while (c.state !== 's′') c = step(m, c);
    assert.equal(output(c), w); assert.equal(c.head, 1);
  }
  const m = helper(SEMI, 'ab'); assert.equal(run(m, 'a').state, 'y');
});

/* The silo of the Κάμπος without a picture (src/courses/k25/plain/silo-count.js, land/counter.js): there is a word that fools the machine, however many circles it has, and what is said at the end of
   a word is what one sees there. */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as L from '../src/courses/k25/plain/lines.js';
import { fooling, fools, hint, verdict } from '../src/courses/k25/plain/silo-count.js';
import { accepts } from '../src/theory/automata.js';

/* counter.js draws as well, and what it draws with asks for a canvas as soon as it is read */
const pen = new Proxy(function () {}, { get: (_, k) => k === 'measureText' ? () => ({ width: 1 }) : k === Symbol.toPrimitive ? () => 0 : pen, set: () => true, apply: () => pen });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => pen, style: {} }) };
const { chain, count } = await import('../src/courses/k25/land/counter.js');

const all = n => { const out = ['']; for (let i = 0; out.length < 2 ** (n + 1) - 1; i++) out.push(out[i] + 'a', out[i] + 'b'); return out; };
/** b does not open while there is no sack: those words nobody can walk. */
const walked = w => { let n = 0; for (const l of w) if ((n += l === 'a' ? 1 : -1) < 0) return false; return true; };

test('with two circles, with three, with four: there is always a word that fools it, in both ways', () => {
  for (const upto of [2, 3, 4]) {
    const words = all(upto * 2 + 2).filter(walked), wrong = words.filter(w => fools(count(w, upto))), shortest = Math.min(...wrong.map(w => w.length));
    const w = fooling(upto), r = count(w, upto); assert.ok(fools(r) && r.yes && r.real === 1, `${w}: ΝΑΙ, and one sack is left`); assert.equal(w.length, shortest); assert.equal(verdict(r), 'yesLeft');
    const other = count(`${w}b`, upto); assert.ok(fools(other) && !other.yes && other.real === 0, `${w}b: ΟΧΙ, and the ramp is empty`); assert.equal(verdict(other), 'noEmpty');
    for (const t of words) assert.equal(count(t, upto).yes, accepts(chain(upto), t), t);
    /* up to what it can count it is right */
    for (const t of words) { let n = 0, most = 0; for (const l of t) most = Math.max(most, n += l === 'a' ? 1 : -1); if (most <= upto) assert.ok(!fools(count(t, upto)), t); }
  }
});
test('the words that grandma names in the end do it', () => {
  const N = { τρία: 3, τέσσερα: 4, πέντε: 5, δύο: 2 }, word = t => { const [a, b] = t.match(/κατέβασε (\S+) σακιά, και μετά φόρτωσε μόνο τα (\S+?)\./).slice(1).map(k => N[k]); return 'a'.repeat(a) + 'b'.repeat(b); };
  assert.equal(word(L.SILO.more[1]), fooling(2)); for (const upto of [3, 4]) assert.equal(word(L.SILO.over[upto]), fooling(upto));
  assert.deepEqual([0, 1, 2, 3, 4].map(n => hint(n, 2, true)), [null, null, ['more', 0], ['more', 1], ['more', 1]]); assert.deepEqual([1, 2, 3].map(n => hint(n, 3, false)), [null, ['over', 3], ['over', 3]]);
  for (const n of [2, 3]) for (const [upto, first] of [[2, true], [3, false], [4, false]]) { const [k, i] = hint(n, upto, first); assert.ok(L.SILO[k][i], `${k} ${i}`); }
});
test('what is said at the end of a word is true: what the machine answers, and what is left on the ramp', () => {
  const says = { yesEmpty: [/λέει ΝΑΙ/, /μπήκαν όλα/, /δεν έκανε λάθος/], noLeft: [/^Καλά λέει ΟΧΙ/, /έχουμε ακόμα σακί/], yesLeft: [/^Μα τι ΝΑΙ μου λέει;/, /έχει μείνει σακί/], noEmpty: [/^Γιατί λέει ΟΧΙ;/, /τα βάλαμε όλα/, /δεν έμεινε τίποτα/] };
  assert.deepEqual(Object.keys(L.SILO.end).sort(), Object.keys(says).sort()); for (const [k, list] of Object.entries(says)) for (const r of list) assert.match(L.SILO.end[k], r);
});

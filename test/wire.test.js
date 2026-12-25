/* What is written at the telegraph of the Κάμπος, without a picture (src/courses/k25/plain/wire-text.js): what the Mountain answers, that every answer is true and has its words, and
   what lies there as rails while he is in the middle of writing. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createNet, room, spell } from '../src/courses/k25/land/track.js';
import * as L from '../src/courses/k25/plain/lines.js';
import { MOST, RULE, SHORT, SIGNS, half, may, next, reply, tidy } from '../src/courses/k25/plain/wire-text.js';
import { accepts } from '../src/theory/automata.js';
import { accepts as gives, parse } from '../src/theory/regex.js';

const all = n => { const out = ['']; for (let i = 0; out.length < 2 ** (n + 1) - 1; i++) out.push(out[i] + 'a', out[i] + 'b'); return out; };

test('the rule of the station: no b behind an a', () => { for (const w of all(7)) assert.equal(accepts(RULE, w), !w.includes('ab'), w); });
test('every case of the table in the script, and nothing else', () => {
  const T = { 'b*a*': ['right', null], '(b)*(a)*': ['right', null], 'b*(a ∪ a)*': ['right', null], '(a ∪ b)*': ['extra', 'ab'], 'a*b*': ['extra', 'ab'], '(ba)*': ['cargo', 'a'], 'ab': ['empty', ''], 'ba': ['empty', ''], 'b*a': ['empty', ''], 'b*': ['cargo', 'a'], 'a*': ['people', 'b'], 'b* ∪ a*': ['other', 'ba'],
    'b*(a': ['unread', 'open'], '(b*a*': ['unread', 'open'], '*': ['unread', 'star'], '(*a)': ['unread', 'star'], 'b ∪': ['unread', 'or'], '∪ b': ['unread', 'or'], 'b* ∪ ∪ a*': ['unread', 'or'] };
  for (const [t, [kind, word]] of Object.entries(T)) { const r = reply(t); assert.deepEqual([r.kind, r.word], [kind, word], t); }
  /* bba is the word when everything shorter is right */
  assert.deepEqual(reply('a* ∪ b* ∪ baa*'), { kind: 'bba', word: 'bba' });
});
test('what the Mountain says is true for whatever he can write, and somebody has words for it', () => {
  let n = 0;
  const go = (text, deep) => {
    if (text) {
      const r = reply(text); n++;
      if (r.kind === 'unread') assert.ok(L.WIRE.faults[r.word], text);
      else {
        const [tape, lena] = L.WIRE.replies[r.kind](r.word); assert.ok(tape && lena, r.kind); if (r.word) assert.ok(tape.includes(r.word), tape);
        const tree = parse(text, ['a', 'b']); if (r.kind === 'right') { for (const w of all(5)) assert.equal(gives(tree, w), accepts(RULE, w), text); } else { assert.notEqual(gives(tree, r.word), accepts(RULE, r.word), text); for (const w of all(r.word.length)) if (w.length < r.word.length) assert.equal(gives(tree, w), accepts(RULE, w), `${text}: ${w} is shorter`); }
      }
    }
    if (deep) for (const s of SIGNS) if (may(text, s)) go(text + s, deep - 1);
  };
  go('', 4); assert.ok(n > 700, `${n}`);
});
test('the only thing he cannot write is a bracket that closes nothing', () => {
  assert.equal(may('', ')'), false); assert.equal(may('(', ')'), false); assert.equal(may('(b', ')'), true); assert.equal(may('(b)', ')'), false); assert.equal(may('', '*'), true); assert.equal(may('b'.repeat(MOST), 'a'), false);
});
test('half a text lies there as far as it goes, and a whole one as what it is', () => {
  for (const t of ['b*a*', '(a ∪ b)*', 'b*(a ∪ ba)', '((ba)*a)*']) assert.equal(spell(half(t)).map(o => o.text).join(''), t);
  for (const t of ['b*a*', 'b*(a ∪ b)*a', '(ba ∪ a)*']) for (let i = 1; i <= t.length; i++) { const net = createNet(half(t.slice(0, i)), { fit: 17 }); assert.ok(net.edges.length, t.slice(0, i)); assert.equal(net.gaps.length > 0, /[(∪]\s*$/.test(t.slice(0, i)), `${t.slice(0, i)}: only what is missing is missing`); }
  assert.equal(createNet(half('')).gaps.length, 1, 'before he writes anything there is a place for it'); assert.equal(createNet(half('*')).discs.length, 1);
});
test('whatever he can write has room on the fifth line, or says that it has none', () => { for (const t of ['b*a*b*a*b*a*b*a*', '(a∪b)*(a∪b)*(a∪', '((((((a*)*)*)*)*', 'abababababababab']) { const net = createNet(half(t), { fit: 18, tall: 6.5 }); assert.ok(net.fits || room(half(t)).long > 36 || room(half(t)).down > 12, t); } });
test('the fourth time she does it with him, sign by sign', () => { let t = ''; for (let i = 0; i < 9 && next(t); i++) t = next(t) === 'back' ? t.slice(0, -1) : t + next(t); assert.equal(t, SHORT); assert.equal(next('ba'), 'back'); assert.equal(next('b*a*b'), 'back'); assert.equal(tidy('(b)*a*'), 'b*a*'); assert.equal(tidy('b* ∪'), SHORT); });

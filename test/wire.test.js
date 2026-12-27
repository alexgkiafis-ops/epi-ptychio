/* What is written at the telegraph of the Κάμπος, without a picture (src/courses/k25/plain/wire-text.js): what the Mountain answers, that every answer is true and has its words, and
   what lies there as rails while he is in the middle of writing. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createNet, room, spell } from '../src/courses/k25/land/track.js';
import * as L from '../src/courses/k25/plain/lines.js';
import { MOST, RULE, SHORT, SIGNS, half, hint, may, next, reply, tidy } from '../src/courses/k25/plain/wire-text.js';
import { accepts } from '../src/theory/automata.js';
import { accepts as gives, parse } from '../src/theory/regex.js';

const all = n => { const out = ['']; for (let i = 0; out.length < 2 ** (n + 1) - 1; i++) out.push(out[i] + 'a', out[i] + 'b'); return out; };

test('the rule of the station: no b behind an a', () => { for (const w of all(7)) assert.equal(accepts(RULE, w), !w.includes('ab'), w); });
test('every case of the table in the script, and nothing else', () => {
  const T = { 'b*a*': ['right', null], '(b)*(a)*': ['right', null], 'b*(a ∪ a)*': ['right', null],
    '(a ∪ b)*': ['extra', 'ab'], 'a*b*': ['extra', 'ab'], 'ab': ['extra', 'ab'], 'abb': ['extra', 'abb'], '(ba)*': ['extra', 'baba'],
    'ba': ['bba', 'bba'], 'b ∪ a': ['bba', 'bba'], 'b*': ['bba', 'bba'], 'a*': ['bba', 'bba'], 'b* ∪ a*': ['bba', 'bba'],
    'bba': ['cargo', 'a'], 'bb*aa*': ['cargo', 'a'], 'b*a': ['people', 'b'], 'b*aa*': ['people', 'b'], 'a* ∪ b* ∪ bba': ['other', 'ba'], 'bb*a* ∪ aa*': ['empty', ''],
    'b*(a': ['unread', 'open'], '(b*a*': ['unread', 'open'], '*': ['unread', 'star'], '(*a)': ['unread', 'star'], 'b ∪': ['unread', 'or'], '∪ b': ['unread', 'or'], 'b* ∪ ∪ a*': ['unread', 'or'] };
  for (const [t, [kind, word]] of Object.entries(T)) { const r = reply(t); assert.deepEqual([r.kind, r.word], [kind, word], t); }
  assert.deepEqual(Object.keys(L.WIRE.replies).sort(), [...new Set(Object.values(T).map(([k]) => k))].filter(k => k !== 'unread').sort());
});
test('what the Mountain says is true for whatever he can write, it names a train that he can picture, and somebody has words for it', () => {
  const near = all(6); let n = 0;
  const go = (text, deep) => {
    if (text) {
      const r = reply(text); n++;
      if (r.kind === 'unread') assert.ok(L.WIRE.faults[r.word], text);
      else {
        const [tape, lena] = L.WIRE.replies[r.kind](r.word); assert.ok(tape && lena, r.kind); if (r.word) assert.ok(tape.includes(r.word), tape);
        /* «Το δεχόμαστε!» of a train that is missing was heard as «that is right»: she says each time that it is missing from what he wrote */
        if (r.kind !== 'right') assert.match(lena, r.kind === 'extra' ? /^Όχι, αυτό το τρένο δεν μπορούμε να το δεχτούμε!/ : /κάτι λείπει ακόμα|ξεχάσαμε|δεν βγαίνει/);
        if (r.kind === 'other') assert.match(r.word, /^b+a+$/, 'passengers in front and cargo behind, as she says');
        const tree = parse(text, ['a', 'b']), extra = near.filter(w => gives(tree, w) && !accepts(RULE, w)), left = near.filter(w => !gives(tree, w) && accepts(RULE, w));
        if (r.kind === 'right') assert.ok(!extra.length && !left.length, text); else if (r.kind === 'extra') assert.equal(r.word, extra[0], text);
        else { assert.deepEqual(extra, [], text); assert.equal(r.word, left.includes('bba') ? 'bba' : left.find(w => w) ?? '', text); if (r.kind === 'empty') assert.deepEqual(left, ['']); }
      }
    }
    if (deep) for (const s of SIGNS) if (may(text, s)) go(text + s, deep - 1);
  };
  go('', 4); assert.ok(n > 700, `${n}`);
});
test('grandma asks for what is still missing, and not for the star that he has written', () => {
  assert.deepEqual([1, 2, 3, 4, 9].map(n => hint('bba', n)), [null, 0, 1, 2, 2]); assert.deepEqual([1, 2, 3, 4].map(n => hint('b*a', n)), [null, 1, 1, 2]);
  assert.match(L.WIRE.hints[0].join(' '), /όσους επιβάτες θέλει.*ποιο σημάδι σημαίνει «όσες φορές θέλεις»/); assert.match(L.WIRE.hints[1], /γράφονται b\*.*το φορτίο, ακριβώς δίπλα/); assert.equal(L.WIRE.hints[2].match(/[ab*]/g).join(''), SHORT);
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

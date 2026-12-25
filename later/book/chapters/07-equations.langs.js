/* Chapter 07, «Εξισώσεις με λέξεις»: every equation of the chapter as a language, so that the checker can try what the text says.
     eq-…     one unknown: the words x that solve it
     pal-…    the words x that make that side a palindrome
     pair-…   two names: the words «first#second» that solve it. The note beside each says which name is first
     bad-…    the words w for which a formula of the text fails. Each has to be empty */
const R = w => [...w].reverse().join('');
const one = f => ({ alphabet: ['a', 'b'], has: x => !x.includes('#') && !!f(x) });
const two = f => ({ alphabet: ['a', 'b', '#'], has: w => { const p = w.split('#'); return p.length === 2 && !!f(p[0], p[1]); } });
const few = [0, 1, 2, 3, 4];

export default {
  /* the steps */
  'eq-xab-abx': one(x => x + 'ab' === 'ab' + x),
  'eq-xx-x': one(x => x + x === x),
  'eq-axb-xbb': one(x => 'a' + x + 'b' === x + 'bb'),
  'eq-xaxb-bxbx': one(x => x + 'a' + x + 'b' === 'b' + x + 'b' + x),
  'eq-axb-bxa': one(x => 'a' + x + 'b' === 'b' + x + 'a'),
  'eq-xbaa-aabx': one(x => x + 'baa' === 'aab' + x),
  'eq-xab-bbx': one(x => x + 'ab' === 'bb' + x),
  'eq-bxa-xab': one(x => 'b' + x + 'a' === x + 'ab'),
  'eq-bax-xab': one(x => 'ba' + x === x + 'ab'),
  'eq-xbb-bbx': one(x => x + 'bb' === 'bb' + x),
  'eq-xx-abab': one(x => x + x === 'abab'),
  'eq-xba-bax': one(x => x + 'ba' === 'ba' + x),
  'eq-xba-abxr': one(x => x + 'ba' === 'ab' + R(x)),
  'pal-xba': one(x => x + 'ba' === R(x + 'ba')),
  'eq-xraab-aabx': one(x => R(x) + 'aab' === 'aab' + x),
  /* solved, mistakes */
  'eq-xaab-baax': one(x => x + 'aab' === 'baa' + x),
  'eq-xa-bx': one(x => x + 'a' === 'b' + x),
  'eq-axr-ax': one(x => 'a' + R(x) === 'a' + x),
  /* problems */
  'eq-xb-bx': one(x => x + 'b' === 'b' + x),
  'eq-xaa-bbx': one(x => x + 'aa' === 'bb' + x),
  'eq-xbx-bxb': one(x => x + 'b' + x === 'b' + x + 'b'),
  'eq-abx-xba': one(x => 'ab' + x === x + 'ba'),
  'eq-xaba-abax': one(x => x + 'aba' === 'aba' + x),
  'eq-xrba-abx': one(x => R(x) + 'ba' === 'ab' + x),
  'pal-abx': one(x => 'ab' + x === R('ab' + x)),
  'eq-xrab-bxa': one(x => R(x) + 'ab' === 'b' + x + 'a'),
  'eq-xabb-bbax': one(x => x + 'abb' === 'bba' + x),
  /* x#y */
  'pair-all': two(() => true),
  'pair-xay-ybx': two((x, y) => x + 'a' + y === y + 'b' + x),
  'pair-xy-yx': two((x, y) => x + y === y + x),
  'pair-xby-r': two((x, y) => R(x + 'b' + y) === R(y) + 'b' + R(x)),
  'pair-xxaby-yabbxx': two((x, y) => x + x + 'ab' + y === y + 'abb' + x + x),
  /* w#u: the given word first */
  'pair-uw-wu': two((w, u) => u + w === w + u),
  'pair-wu-urwr': two((w, u) => w + u === R(u) + R(w)),
  'pair-uw-wrur': two((w, u) => u + w === R(w) + R(u)),
  /* formulas that have to hold for every w */
  'bad-uw-wu': one(w => few.some(k => w.repeat(k) + w !== w + w.repeat(k))),
  'bad-wu-urwr': one(w => few.some(n => { const u = 'a'.repeat(n) + R(w); return w + u !== R(u) + R(w); })),
  'bad-uw-wrur': one(w => R(w) + w !== R(w) + R(R(w))),
  /* the next solution is what both sides give: must hold for every solution of xaab = baax */
  'bad-chain': one(x => x + 'aab' === 'baa' + x && (x + 'aab') + 'aab' !== 'baa' + (x + 'aab'))
};

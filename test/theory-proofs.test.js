import test from 'node:test';
import assert from 'node:assert/strict';
import { check, next, orders, problems } from '../src/theory/proofs.js';

const same = assert.deepEqual, list = n => Array.from({ length: n }, (_, i) => i);
/* Everything handed to the module is frozen, so a function that changes its input fails here. */
const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
/* 'a b:a c:ab' → steps a, b that needs a, c that needs both */
const steps = text => text.split(' ').filter(Boolean).map(t => { const [id, needs = ''] = t.split(':'); return { id, text: `βήμα ${id}`, needs: [...needs] }; });
const proof = (text, wrong) => freeze({ claim: 'ισχύει', steps: steps(text), ...wrong && { wrong } });

const pumping = freeze({
  claim: 'Η L = {aⁿbⁿ : n ≥ 0} δεν είναι κανονική',
  steps: [
    { id: 'suppose', text: 'Έστω ότι η L είναι κανονική' },
    { id: 'n', text: 'Τότε υπάρχει ο αριθμός n του θεωρήματος άντλησης', needs: ['suppose'] },
    { id: 'word', text: 'Διαλέγω w = aⁿbⁿ. Είναι στην L και |w| ≥ n', needs: ['n'] },
    { id: 'split', text: 'Μου δίνουν w = xyz με |xy| ≤ n και y ≠ ε', needs: ['word'] },
    { id: 'only-a', text: 'Άρα το y έχει μόνο a', needs: ['split'] },
    { id: 'pump', text: 'Η xy²z έχει περισσότερα a από b, άρα δεν είναι στην L', needs: ['only-a'] },
    { id: 'must', text: 'Το θεώρημα λέει ότι η xy²z είναι στην L', needs: ['split'] },
    { id: 'end', text: 'Άτοπο. Η L δεν είναι κανονική', needs: ['pump', 'must'] },
  ],
  wrong: [{ id: 'pick-y', text: 'Διαλέγω y = a', why: 'Το y δεν το διαλέγεις εσύ.' }],
});
const RIGHT = ['suppose', 'n', 'word', 'split', 'only-a', 'pump', 'must', 'end'];

test('a proof of the course, card by card', () => {
  same(problems(pumping), []);
  same(orders(pumping), 3);
  same(check(pumping, RIGHT), { ok: true });
  same(check(pumping, ['suppose', 'n', 'word', 'split', 'must', 'only-a', 'pump', 'end']), { ok: true });
  same(next(pumping, []), ['suppose']);
  same(next(pumping, RIGHT.slice(0, 4)), ['only-a', 'must']);
  same(next(pumping, RIGHT), []);
});

test('what is off, and where', () => {
  same(check(pumping, ['suppose', 'word']), { ok: false, at: 1, kind: 'early', needs: ['n'] });
  same(check(pumping, ['end']), { ok: false, at: 0, kind: 'early', needs: ['pump', 'must'] });
  same(check(pumping, ['suppose', 'n', 'word', 'pick-y']), { ok: false, at: 3, kind: 'wrong', why: 'Το y δεν το διαλέγεις εσύ.' });
  same(check(pumping, ['suppose', 'suppose']), { ok: false, at: 1, kind: 'twice' });
  same(check(pumping, ['suppose', 'toString']), { ok: false, at: 1, kind: 'unknown' });
  same(check(pumping, RIGHT.slice(0, 6)), { ok: false, at: 6, kind: 'missing', needs: ['must', 'end'] });
  same(check(pumping, []).needs, RIGHT);
  same(next(pumping, ['pick-y', 'nonsense']), ['suppose']);
  /* The first mistake counts, not the worst one. */
  same(check(pumping, ['n', 'pick-y']).kind, 'early');
});

const permutations = a => a.length ? a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])) : [[]];
const legal = (all, p) => p.every((id, i) => all.find(s => s.id === id).needs.every(n => p.slice(0, i).includes(n)));

test('random proofs agree with trying every order', () => {
  let seed = 25;
  const int = n => { seed = seed * 48271 % 2147483647; return seed % n; };
  for (let k = 0; k < 250; k++) {
    const ids = [...'abcde'].slice(0, 1 + int(5)), dense = int(90), loops = int(5) === 0;
    const p = freeze({ claim: '', steps: ids.map((id, i) => ({ id, text: id, needs: ids.filter((_, j) => (loops || j < i) && int(100) < dense) })).reverse() });
    const all = permutations(ids), good = all.filter(o => legal(p.steps, o));
    same(orders(p), good.length);
    same(problems(p).some(x => x.kind === 'cycle'), !good.length);
    for (const o of all.slice(0, 24)) {
      const got = check(p, o), done = o.slice(0, int(ids.length + 1));
      same(got.ok, legal(p.steps, o));
      if (!got.ok) same([got.kind, legal(p.steps, o.slice(0, got.at)), legal(p.steps, o.slice(0, got.at + 1))], ['early', true, false]);
      if (legal(p.steps, done)) same(next(p, done).sort(), ids.filter(id => !done.includes(id) && legal(p.steps, [...done, id])));
    }
  }
});

test('counting orders of long proofs', () => {
  const free = n => ({ steps: list(n).map(i => ({ id: 's' + i, text: 's' })) });
  same(orders(free(12)), 479001600);
  same(orders(free(18)), 6402373705728000);
  same(orders(free(19)), null);
  same(orders({ steps: list(30).map(i => ({ id: i, text: 's', needs: i ? [i - 1] : [] })) }), 1);
  /* Two chains of ten where the second always lags behind: a Catalan number. */
  same(orders({ steps: list(20).map(i => ({ id: i, text: 's', needs: [i % 10 ? i - 1 : -1, i - 10].filter(n => n >= 0) })) }), 16796);
});

test('mistakes of whoever wrote the proof', () => {
  const kinds = p => problems(p).map(x => [x.kind, x.id]);
  same(kinds(proof('a b:a c:b')), []);
  same(problems(proof('a:b b:a c:b')), [{ kind: 'cycle', id: 'a', ids: ['a', 'b'] }, { kind: 'stuck', id: 'c' }]);
  same(problems(proof('a:a'))[0], { kind: 'cycle', id: 'a', ids: ['a'] });
  same(problems(proof('a b:ax')), [{ kind: 'unknown', id: 'b', needs: 'x' }]);
  assert.ok(kinds(proof('a a b:a')).some(([kind, id]) => kind === 'twice' && id === 'a'));
  same(kinds(proof('a b c:a')), [['idle', 'b']]);
  same(kinds(proof('a b:a', [{ id: 'x', text: 'όχι' }, { id: 'b', text: 'όχι', why: 'γιατί' }])), [['twice', 'b'], ['silent', 'x']]);
  same(problems({ claim: '', steps: [] }), [{ kind: 'empty', id: null }]);
  same([orders(proof('a:b b:a')), orders(proof('a b:x'))], [0, 0]);
});

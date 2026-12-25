/* What happens on the Βουνό, without a picture (src/courses/k25/mountain/play.js, lines.js): whose turn it is in every state of the memory, a goal with its want, its why and a hint for each of them, how the
   place stands, that everybody has something to say, how long people talk before he does something, and the machines and the boards of the crane against src/theory.
   Every word against the script: test/script-mountain.test.js. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../src/courses/k25/mountain/lines.js';
import { BUILT, CARGO, FOLK, GOAL, HOIST, LADDER, RIGHT, STATIONS, STEPS, WAITS, WORD, after, before, board, lamps, lit, next, says, settle, stands, turn } from '../src/courses/k25/mountain/play.js';
import * as automata from '../src/theory/automata.js';
import * as grammar from '../src/theory/grammar.js';
import * as pushdown from '../src/theory/pushdown.js';
import { parse, toNFA } from '../src/theory/regex.js';
import { plain } from '../src/ui/maths.js';

const AB = ['a', 'b'], words = t => plain(t).split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
/** Every word over these letters with at most n of them. */
const upTo = (n, letters) => { let last = [''], out = ['']; for (let i = 0; i < n; i++) out.push(...last = last.flatMap(w => letters.map(l => w + l))); return out; };

test('the machines on the ground are the languages of their questions, and lie where the land has their circles', () => {
  const bare = m => ({ ...m, states: m.states.map(q => q.id) });
  for (const m of [HOIST, CARGO]) assert.deepEqual(pushdown.problems(bare(m)), [], m.id);
  for (const w of upTo(8, AB)) {
    const n = w.length / 2; assert.equal(pushdown.accepts(bare(HOIST), w), n > 0 && w === 'a'.repeat(n) + 'b'.repeat(n), `sacks: ${w}`); assert.equal(pushdown.accepts(bare(CARGO), w), w === 'b'.repeat(n) + 'a'.repeat(n), `rope: ${w}`);
    for (const works of [true, false]) assert.deepEqual(lamps(w, works), { balance: pushdown.accepts(bare(CARGO), w), stairs: works && automata.accepts(bare(LADDER), w) }, `the lamps for ${w}`);
  }
  assert.equal(automata.differ(bare(LADDER), toNFA(parse('(a ∪ b)*a(a ∪ b)(a ∪ b)', AB), AB)), null);
  const there = settle(HOIST, { discs: [[52, 11], [45, 11]], face: 0 }); assert.deepEqual(there.states.map(q => [q.name, q.x, q.y]), [[L.PILE.circles[0], 45, 11], [L.PILE.circles[1], 52, 11]]); assert.equal(there.face, 0);
});

/* What each board of the crane has to make: a^n b^n, a^n d^m b^n, a^i d^m b^{i+k} c^k */
const MAKES = [/^(a*)(b*)$/, /^(a*)d*(b*)$/, /^(a*)d*(b*)(c*)$/], letters = ['ab', 'abd', 'abcd'], fits = (step, w) => { const m = MAKES[step].exec(w); return !!m && m[2].length === m[1].length + (m[3]?.length ?? 0); };
test('the boards of the crane make exactly the bridges they should, and each begins with what stands there from before', () => {
  for (const [step, text] of RIGHT.entries()) {
    const g = grammar.parse(text), max = step === 2 ? 6 : 8;
    for (const w of upTo(max, [...letters[step]])) assert.equal(grammar.accepts(g, w), fits(step, w), `board ${step + 1}: ${w || 'ε'}`);
    assert.ok(fits(step, WORD[step]) && grammar.accepts(g, WORD[step]), WORD[step]);
    const { lines, letters: signs } = board(step), given = lines.filter(l => l.body && !l.open).map(l => `${l.left} → ${l.body.join('') || 'ε'}`);
    assert.equal(lines.length, text.split('\n').length); assert.ok(given.every(r => text.split('\n').includes(r)), `${given}`); assert.deepEqual(lines.map(l => l.left).sort(), text.split('\n').map(r => r[0]).sort());
    for (const l of new Set(text.replace(/→|\s/g, ''))) if (!given.join('').includes(l) || lines.some(x => x.open && x.left === l)) assert.ok(signs.includes(l), `there is a button for ${l} at board ${step + 1}`);
  }
  /* whoever wrote ε first finds his lines in his order */
  assert.deepEqual(board(1, 'S → ε\nS → aSb').lines.map(l => [l.left, l.body?.join('') ?? null, l.open]), [['S', '', true], ['S', 'aSb', false], ['D', null, true], ['D', null, true]]);
  /* the place where a pair is missing hangs in what stands before the first step, and every bridge grows out of the one before it */
  assert.ok(grammar.accepts(grammar.parse(RIGHT[0]), BUILT[0].replace('S', 'ab')));
});

test('the stations have their turn one after the other, and piece by piece one gets from the train to the cabin', () => {
  assert.deepEqual(STATIONS.map(s => turn(before(s))), STATIONS);
  let mem = {}; const way = []; for (let i = 0; i < 60 && !mem.gone; i++) { way.push(turn(mem)); const piece = next(mem); assert.ok(piece, JSON.stringify(mem)); mem = after(mem, piece); }
  assert.ok(mem.gone); assert.deepEqual([...new Set(way)], STATIONS); assert.deepEqual(way, [...way].sort((a, b) => STATIONS.indexOf(a) - STATIONS.indexOf(b)));
  for (const s of STATIONS) for (const [n] of STEPS[s].entries()) assert.equal(turn(before(s, n)), s, `${s}, ${n}`);
});

test('no paper holds anybody: put away or passed by, the way goes on, and nothing before it is skipped by that', () => {
  for (const [who, { after: when, station }] of Object.entries(WAITS)) {
    const then = STATIONS[STATIONS.indexOf(station) + 1], mem = before(then); delete mem.sheets[who];
    assert.equal(turn(mem), station); assert.equal(turn({ ...mem, over: { [who]: true } }), then); assert.equal(turn({ ...mem, over: { [who]: true }, [when]: undefined }), station);
  }
  assert.equal(turn({ ...before('leave'), sheets: {}, over: { stavros: true, eleftheria: true } }), 'leave');
});

test('the place stands as he left it, whatever he had done', () => {
  const at = (s, n) => stands(before(s, n));
  assert.deepEqual(at('arrive'), { cart: 'gate', sacks: { wagon: 3, pile: 0, cart: 4 }, bridge: 'aaSbb', open: false, hold: true, ground: null, closed: false, row: '', lamps: { balance: true, stairs: false } });
  assert.deepEqual(at('ground').sacks, { wagon: 0, pile: 0, cart: 7 }); assert.deepEqual(['pile', 'ground', 'crossing'].map(s => at(s).cart), ['gate', 'edge', 'over']);
  assert.deepEqual([0, 1, 2, 3].map(n => at('crane', n)).map(p => [p.bridge, p.open, p.hold]), BUILT.map((b, i) => [b, i > 2, !i])); assert.deepEqual(BUILT.at(-1), 'aaadddbbbbbcc');
  assert.deepEqual(at('leave').lamps, { balance: true, stairs: true }); assert.deepEqual([lit(before('crossing')), lit(before('crane')), lit(before('leave'))], [{ bridge: true }, {}, { bridge: true, cable: true }]);
});

/** What may hold at a moment, station by station: `now` of play.js. */
const each = (list, more = {}) => list.map(x => ({ ...x, ...more }));
const NOW = {
  arrive: [{}], pile: [{}, { here: true }, { here: true, ready: true }], ground: [{}, { far: true }, { carries: true }], crane: [{}, ...each([{ asks: 'rule' }, { asks: 'end' }]), { asks: 'rule', writes: true }, { builds: true }],
  crossing: [{}, { over: true }], rope: [{}, { far: true }, { balance: true }], rule: [{}, { writes: true }], both: [{}], leave: [{}, { sits: true }]
};
/** Every memory somebody can have: after each piece of the way. */
const STATES = STATIONS.flatMap(s => STEPS[s].map((_, n) => [s, n, before(s, n)]));
test('there is a goal in every state, with what is wanted, why, and what grandma says to it, and short enough for a phone', () => {
  const seen = new Map();
  for (const [s, n, mem] of STATES) for (const now of [...NOW[s], ...s === 'crane' && n === 2 ? [{ asks: 'whole' }] : []]) {
    const g = GOAL[turn(mem)](mem, now), what = JSON.stringify([s, n, now]); assert.ok(g?.text && g.want && g.why, what); assert.ok(!/undefined|null|NaN/.test(g.text + g.want + g.why), what); assert.ok('at' in g, what); assert.match(g.text, /^[Α-ΩΆΈΉΊΌΎΏ][^.]*$/);
    if (!now.builds) assert.ok(typeof g.hint === 'string', `grandma has nothing to say to «${g.text}», ${what}`); seen.set(g.text, g);
  }
  for (const t of seen.keys()) assert.ok(plain(t).length <= 62, `${plain(t).length}: ${t}`);
  /* every goal of the script is given in some state. «ride» is there while he is carried */
  (function walk(o, path) { if (typeof o === 'function') return; if (o.text) return void (/ride$/.test(path) || assert.ok(seen.has(o.text), `nobody ever gets the goal ${path}: ${o.text}`)); for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`); })(L.GOALS, '');
});

test('whoever can be seen has something to say, whatever has happened', () => {
  for (const [s, n, mem] of [...STATES, ['the end', 0, { ...before('leave', 1) }], ['no paper', 0, { ...before('leave'), sheets: {}, over: { stavros: true, eleftheria: true } }]]) for (const who of ['driver', 'despo', 'stavros', 'mitsos', 'eleftheria', ...FOLK]) assert.ok(says(who, mem)?.length, `${who}, ${s} ${n}`);
  assert.equal(says('nobody', {}), null);
});

/** What is said one after the other without a moment in which he does something: the names of the pieces, in this order. */
const BREATHS = [];
test('no line is long, and nobody talks for more than 45 words before he does something', () => {
  const groups = [], go = (o, path) => {
    if (o == null || typeof o === 'boolean' || typeof o === 'number') return;
    if (typeof o === 'function') return void (o.length < 2 && [1, '…'].forEach(x => go(o(x), path)));
    if (typeof o === 'string') return void groups.push([path, [o]]);
    if (Array.isArray(o) && o.every(x => typeof x === 'string' || Array.isArray(x) && x.length === 2)) return void groups.push([path, o.map(x => Array.isArray(x) ? x[1] : x)]);
    for (const [k, v] of Object.entries(o)) go(v, `${path}.${k}`);
  };
  const { GOALS, ...said } = L; go(said, ''); assert.ok(groups.length > 60, `${groups.length}`);
  const at = path => path.split('.').reduce((o, k) => o?.[k], L), list = path => [at(path)].flat().map(x => Array.isArray(x) ? x[1] : x); for (const b of BREATHS) { for (const path of b) assert.ok(at(path), `no such lines: ${path}`); groups.push([b.join(' + '), b.flatMap(list)]); }
  for (const [path, g] of groups) { if (!/^\.PEOPLE/.test(path)) { const n = g.reduce((n, t) => n + words(t), 0); assert.ok(n <= 45, `${path}: ${n} words`); } for (const t of g) { assert.ok(words(t) <= 14, `${path}, ${words(t)}: ${t}`); assert.ok(!/χάλασ|καμία μηχανή/i.test(t), `the country is stuck, not broken: ${t}`); } }
});

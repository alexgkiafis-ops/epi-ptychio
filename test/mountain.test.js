/* What happens on the Βουνό, without a picture (src/courses/k25/mountain/play.js, lines.js): whose turn it is in every state of the memory, a goal with its want, its why and a hint for each of them, how the
   place stands, that everybody has something to say, how long people talk before he does something, and the machines and the boards of the crane against src/theory.
   Every word against the script: test/script-mountain.test.js. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../src/courses/k25/mountain/lines.js';
import { ROWS, judge, rope, stairs } from '../src/courses/k25/mountain/check.js';
import { BUILT, CARGO, FOLK, GOAL, HOIST, LADDER, RIGHT, STAGE, STATIONS, STEPS, WAITS, after, barrier, before, board, despo, lit, next, says, settle, stands, turn } from '../src/courses/k25/mountain/play.js';
import * as automata from '../src/theory/automata.js';
import * as grammar from '../src/theory/grammar.js';
import * as pushdown from '../src/theory/pushdown.js';
import { parse, toNFA } from '../src/theory/regex.js';
import { plain } from '../src/ui/maths.js';

const AB = ['a', 'b'], words = t => t.split(/\s+/).filter(w => /[\p{L}\d]/u.test(w)).length;
/** Every word over these letters with at most n of them. */
const upTo = (n, letters) => { let last = [''], out = ['']; for (let i = 0; i < n; i++) out.push(...last = last.flatMap(w => letters.map(l => w + l))); return out; };

test('the machines on the ground are the languages of their questions, and lie where the land has their circles', () => {
  const bare = m => ({ ...m, states: m.states.map(q => q.id) });
  for (const m of [HOIST, CARGO]) assert.deepEqual(pushdown.problems(bare(m)), [], m.id);
  for (const w of upTo(8, AB)) {
    const n = w.length / 2; assert.equal(pushdown.accepts(bare(HOIST), w), w === 'a'.repeat(n) + 'b'.repeat(n), `sacks: ${w}`); assert.equal(pushdown.accepts(bare(CARGO), w), w === 'b'.repeat(n) + 'a'.repeat(n), `rope: ${w}`);
    for (const works of [true, false]) { const { balance, stairs } = rope(w, works); assert.deepEqual([balance, stairs], [pushdown.accepts(bare(CARGO), w), works && automata.accepts(bare(LADDER), w)], `the lamps for ${w}`); }
  }
  assert.equal(automata.differ(bare(LADDER), toNFA(parse('(a ∪ b)*a(a ∪ b)(a ∪ b)', AB), AB)), null);
  const there = settle(HOIST, { discs: [[52, 11], [45, 11]], face: 0 }); assert.deepEqual(there.states.map(q => [q.name, q.x, q.y]), [[L.PILE.circles[0], 45, 11], [L.PILE.circles[1], 52, 11]]); assert.equal(there.face, 0);
});

/* What each board of the crane has to make: a^n b^n, a^n d^m b^n, a^i d^m b^{i+k} c^k */
const MAKES = [/^(a*)(b*)$/, /^(a*)d*(b*)$/, /^(a*)d*(b*)(c*)$/], letters = ['ab', 'abd', 'abcd'], fits = (step, w) => { const m = MAKES[step].exec(w); return !!m && m[2].length === m[1].length + (m[3]?.length ?? 0); };
const rule = l => `${l.left} → ${l.body?.join('') || (l.body ? 'ε' : '…')}`;
test('the boards of the crane make exactly the bridges they should', () => {
  for (const [step, text] of RIGHT.entries()) {
    const g = grammar.parse(text);
    for (const w of upTo(step === 2 ? 6 : 8, [...letters[step]])) assert.equal(grammar.accepts(g, w), fits(step, w), `board ${step + 1}: ${w || 'ε'}`);
    assert.ok(fits(step, BUILT[step + 1]) && grammar.accepts(g, BUILT[step + 1]), BUILT[step + 1]);
  }
  assert.ok(grammar.accepts(grammar.parse(RIGHT[0]), BUILT[0].replace('S', 'ab')), 'where S hangs before the first step, a pair is missing');
});

test('each board begins with what he has written before, and keeps it at any moment', () => {
  const is = (step, text) => board(step, text).lines.map(l => rule(l) + (l.open ? '' : ' ·'));   /* a dot: it cannot be opened any more */
  assert.deepEqual(is(0, ''), ['S → …', 'S → …']); assert.deepEqual(is(0, 'S → ab'), ['S → ab', 'S → …']);
  assert.deepEqual(is(1, RIGHT[0]), ['S → aSb ·', 'S → ε', 'D → …', 'D → …']); assert.deepEqual(is(1, 'S → ε\nS → aSb'), ['S → ε', 'S → aSb ·', 'D → …', 'D → …']); assert.deepEqual(is(1, 'S → aSb\nS → D\nD → dd'), ['S → aSb ·', 'S → D', 'D → dd', 'D → …']);
  assert.deepEqual(is(2, RIGHT[1]), ['S → …', 'X → aXb ·', 'X → D ·', 'D → dD ·', 'D → ε ·']); assert.deepEqual(is(2, 'S → D\nS → aSb\nD → ε\nD → dD'), ['S → …', 'X → D ·', 'X → aXb ·', 'D → ε ·', 'D → dD ·']);
  const given = RIGHT[2].split('\n').slice(1, 5).join('\n'); assert.deepEqual(is(2, given), is(2, RIGHT[1])); assert.deepEqual(is(2, `S → X\n${given}\nY → bc`).filter(r => !r.endsWith('·')), ['S → X', 'Y → bc', 'Y → …']);
  for (const [step, text] of RIGHT.entries()) {
    const { lines, letters: signs } = board(step, text); assert.deepEqual(lines.map(rule).sort(), text.split('\n').sort(), 'the right one is whole'); assert.ok(lines.length <= 7);
    for (const l of new Set(lines.filter(l => l.open).flatMap(l => l.body.length ? l.body : ['ε']))) assert.ok(signs.includes(l), `there is a button for ${l} at board ${step + 1}`);
  }
});

test('Δέσπω and Μήτσος have an answer to everything he may write or hang, and it is the line of that name', () => {
  for (const stage of ['pairs', 'middle', 'pieces']) for (const row of ROWS[stage]) assert.ok(L.CRANE[stage][row], `${stage} ${row}`); for (const row of ROWS.stairs) assert.ok(L.RULE.wrong[row], row); for (const row of ROWS.rope) assert.ok(L.ROPE.sees[row], row);
  /* every body of up to three signs in one open line, and the longer ones of the script, with the other lines empty, right, or ε */
  const met = new Set(), bodies = signs => { let last = [[]]; const out = [null, []]; for (let i = 0; i < 3; i++) out.push(...last = last.flatMap(b => signs.map(s => [...b, s]))); return out; };
  for (const step of [0, 1, 2]) {
    const { lines, letters: signs } = board(step, RIGHT[step]), all = [...bodies(signs.filter(s => s !== 'ε')), ...['aaSbb', 'aaabbb', 'aaSb', 'bbYcc', 'bbcc', 'bbYc'].map(b => [...b]).filter(b => b.every(s => signs.includes(s)))];
    for (const [i, l] of lines.entries()) if (l.open) for (const body of all) for (const other of [null, 'right', []]) {
      const v = judge(lines.map((o, k) => ({ sign: o.left, body: k === i ? body : !o.open || other === 'right' ? o.body : other })), STAGE[step]); if (v.ok) continue;
      const said = despo(STAGE[step], v), what = `${STAGE[step]}: ${l.left} → ${body?.join('')} (${v.row})`; assert.ok(said.length && said.every(t => typeof t === 'string' && !/undefined|null|\[object/.test(t)), what); met.add(`${STAGE[step]} ${v.row}`);
      if (v.row !== 'other') assert.ok([L.CRANE[STAGE[step]][v.row]].flatMap(x => typeof x === 'string' ? [x] : Object.values(x)).includes(said[0]), what);
    }
  }
  for (const stage of ['pairs', 'middle', 'pieces']) for (const row of ROWS[stage]) assert.ok(met.has(`${stage} ${row}`), `nobody ever hears ${stage} ${row}`);
  assert.deepEqual(despo('pairs', judge([{ sign: 'S', body: ['S', 'b'] }, { sign: 'S', body: [] }], 'pairs')), [L.CRANE.pairs.noMate.b]); assert.deepEqual(['S', 'D'].map(sign => despo('middle', { row: 'noStop', sign })[0]), [L.CRANE.middle.noStop.S, L.CRANE.middle.noStop.D]);
  for (const text of ['', '*', 'a', '(a ∪ b)*a', 'b*a(a ∪ b)(a ∪ b)', '(a ∪ b)*b(a ∪ b)(a ∪ b)', 'aaa']) assert.ok(L.RULE.wrong[stairs(text).row], text); assert.ok(stairs('(a ∪ b)*a(a ∪ b)(a ∪ b)').ok);
  for (const w of upTo(6, AB)) for (const works of [true, false]) assert.ok(L.ROPE.sees[rope(w, works).row], w);
});

test('whatever is shut has its one thought, and what is open has none', () => {
  assert.deepEqual([0, 1, 2, 3].map(step => barrier('gap', { step })), ['gap.water', 'gap.middle', 'gap.pier', null]); assert.equal(barrier('ravine', {}), 'gap.water');
  assert.deepEqual(['', 'ba', 'bbaa', 'bbbaaa'].map(text => barrier('cabin', { row: { n: 1, text } })), ['cabin.empty', 'cabin.empty', 'cabin.weight', 'cabin.shut']); assert.equal(barrier('cabin', { both: true }), null); assert.equal(barrier('cabin', {}), 'cabin.empty');
  for (const name of ['wall', 'gate', 'lift', 'crank']) assert.ok(L.BARRIERS[barrier(name, {})], name); assert.equal(barrier('actor', {}), null);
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
  assert.deepEqual(at('ground').sacks, { wagon: 0, pile: 0, cart: 7 }); assert.deepEqual(['pile', 'ground', 'crossing'].map(s => at(s).cart), ['gate', 'edge', 'over']); assert.deepEqual([at('ground').ground, at('ground', 2).ground, at('crane').ground, at('crane').closed], [null, 1, 3, true]);
  assert.deepEqual(['crane', 'crossing'].flatMap(s => s === 'crane' ? [0, 1, 3].map(n => at(s, n)) : [at(s)]).map(p => [p.bridge, p.open, p.hold]), BUILT.map((b, i) => [b, i > 2, !i])); assert.deepEqual(BUILT.at(-1), 'aaadddbbbbbcc');
  assert.deepEqual(at('leave').lamps, { balance: true, stairs: true }); assert.deepEqual([lit(before('crossing')), lit(before('crane')), lit(before('leave'))], [{ bridge: true }, {}, { bridge: true, cable: true }]);
});

/** What may hold at a moment, station by station: `now` of play.js. */
const NOW = {
  arrive: [{}], pile: [{}, { here: true }], ground: [{}, { far: true }, { there: true }, { there: true, carries: true }], crane: [{}, { asks: 'rule' }, { asks: 'end' }, { asks: 'rule', away: true }, { builds: true }],
  crossing: [{}, { over: true }], rope: [{}, { far: true }], rule: [{}, { there: true }], both: [{}], leave: [{}, { sits: true }]
};
/** Every memory somebody can have: after each piece of the way. */
const STATES = STATIONS.flatMap(s => STEPS[s].map((_, n) => [s, n, before(s, n)]));
test('there is a goal in every state, with what is wanted, why, and what grandma says to it, and short enough for a phone', () => {
  const seen = new Map();
  for (const [s, n, mem] of STATES) for (const now of NOW[s]) {
    const g = GOAL[turn(mem)](mem, now), what = JSON.stringify([s, n, now]); assert.ok(g?.text && g.want && g.why, what); assert.ok(!/undefined|null|NaN/.test(g.text + g.want + g.why), what); assert.ok('at' in g, what); assert.match(g.text, /^[Α-ΩΆΈΉΊΌΎΏ][^.]*$/);
    assert.ok(typeof g.hint === 'string', `grandma has nothing to say to «${g.text}», ${what}`); seen.set(g.text, g);
  }
  for (const t of seen.keys()) assert.ok(plain(t).length <= 68, `${plain(t).length}: ${t}`);
  /* every goal of the script is given in some state. «ride» is there while he is carried */
  (function walk(o, path) { if (typeof o === 'function') return; if (o.text) return void (/ride$/.test(path) || assert.ok(seen.has(o.text), `nobody ever gets the goal ${path}: ${o.text}`)); for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`); })(L.GOALS, '');
});

test('whoever can be seen has something to say, whatever has happened', () => {
  for (const [s, n, mem] of [...STATES, ['the end', 0, { ...before('leave', 1) }], ['no paper', 0, { ...before('leave'), sheets: {}, over: { stavros: true, eleftheria: true } }]]) for (const who of ['driver', 'despo', 'stavros', 'mitsos', 'eleftheria', ...FOLK]) assert.ok(says(who, mem)?.length, `${who}, ${s} ${n}`);
  assert.equal(says('nobody', {}), null);
});

/** What is said one after the other without a moment in which he does something: the names of the pieces, in this order. */
const BREATHS = [
  ['PILE.wrong.allAtOnce', 'PILE.done'], ['GROUND.here'], ['CRANE.middle.done', 'CRANE.pieces.hello'], ['ROPE.down'], ['LEAVING.high', 'LEAVING.cold'], ['LEAVING.high', 'LEAVING.sleep'], ['BARRIERS.crank'], ['CRANE.pieces.done'], ['CROSSING.written', 'ROPE.up'], ['ROPE.sees.ready', 'ROPE.why'], ['ROPE.sees.both', 'BOTH.done'],
  ...['pairs', 'middle', 'pieces'].flatMap(s => Object.keys(L.CRANE[s]).filter(k => !['hello', 'chooses', 'board', 'second', 'help', 'done', 'atLeast', 'noMate', 'other'].includes(k) && typeof L.CRANE[s][k] === 'string').flatMap(k => [[...s === 'pairs' ? ['CRANE.alone', 'CRANE.dips.0'] : [], `CRANE.${s}.${k}`], ...['second', 'line', 'third'].map((h, i) => [...s === 'pairs' ? [`CRANE.dips.${i > 1 ? 2 : 1}`] : [], `CRANE.${s}.${k}`, `CRANE.${s}.help.${h}`])])),
  ...Object.keys(L.RULE.wrong).flatMap(k => ['second', 'third'].map(h => [`RULE.wrong.${k}`, `RULE.help.${h}`]))
];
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

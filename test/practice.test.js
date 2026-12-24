/* What the lanterns of the road ask (src/courses/k25/practice). Thousands of exercises are made and each is held to the promise of index.js, and the
   facts the makers stand on are held against src/theory. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as automata from '../src/theory/automata.js';
import * as regex from '../src/theory/regex.js';
import * as grammar from '../src/theory/grammar.js';
import * as stack from '../src/theory/pushdown.js';
import * as turing from '../src/theory/turing.js';
import { beats } from '../src/theory/pumping.js';
import { LANGUAGES } from '../src/theory/languages.js';
import { nth, upTo } from '../src/theory/words.js';
import { layout } from '../src/ui/drawing.js';
import { SKILLS } from '../src/courses/k25/skills/index.js';
import { REGIONS, levels, next, regionOf, skills } from '../src/courses/k25/practice/index.js';
import { dice } from '../src/courses/k25/practice/kit.js';
import { NONE } from '../src/courses/k25/practice/doing.js';
import { open } from '../src/ui/marking.js';
import { draw, picture } from '../src/courses/k25/practice/langs.js';
import { FREE, HARD, REGULAR, entry, fails } from '../src/courses/k25/practice/bank.js';
import { KINDS } from '../src/courses/k25/practice/grams.js';
import { AMBIGUOUS, CLEAR, STACKS } from '../src/courses/k25/practice/mountain.js';
import { PATTERNS, WORDS } from '../src/courses/k25/practice/pump.js';
import { SETS } from '../src/courses/k25/practice/plateau-says.js';
import { BOXES, GRAMMARS, HELPERS, LADDER, LIMITED, PROPS, TAKES } from '../src/courses/k25/practice/tower.js';

const ALL = Object.keys(REGIONS).flatMap(region => skills(region).flatMap(skill => Array.from({ length: levels(skill) }, (_, i) => ({ region, skill, level: i + 1 }))));
const SHOWS = ['machine', 'machines', 'words', 'language', 'regex', 'equation', 'grammar', 'cut', 'stack', 'tape', 'table', 'text'], short = upTo(['a', 'b'], 8);

/* One pass over everything, kept for the tests below: 6780 exercises. PER=300 node --test test/practice.test.js looks at a hundred thousand. */
const PER = Number(process.env.PER) || 20, made = ALL.map(at => ({ ...at, list: Array.from({ length: PER }, (_, seed) => next({ ...at, seed })) }));
const each = f => { for (const { skill, level, list } of made) list.forEach((x, seed) => f(x, `${skill} level ${level} seed ${seed}`)); };

/* The three skills of the amphitheatre, out of the syllabus: no road goes by them. */
const AFTER = ['fast-and-slow', 'p-and-np', 'np-complete'];
test('every skill of the map is practised in one region, on one to three levels', () => {
  const all = Object.keys(REGIONS).flatMap(skills), map = SKILLS.map(s => s.id).filter(s => !AFTER.includes(s));
  assert.equal(new Set(all).size, all.length, 'a skill is in two regions');
  assert.deepEqual([...all].sort(), [...map].sort());
  for (const s of all) assert.ok(levels(s) >= 1 && levels(s) <= 3 && regionOf(s), s);
  assert.equal(regionOf('no-such-skill'), undefined);
});

test('an exercise has what index.js promises', () => each((x, at) => {
  assert.ok(x, `${at}: nothing`);
  assert.ok(x.ask.length > 8 && /[;.»]$/.test(x.ask.trim()), `${at}: ${x.ask}`);
  assert.ok(x.show === null || SHOWS.includes(x.show.kind) && x.show.text?.length, `${at}: show ${x.show?.kind}`);
  assert.ok(['pick', 'arrow', 'word'].includes(x.wants) && [.5, 1].includes(x.hard), at);
  const all = [x.ask, x.show?.text ?? '', ...(x.answers ?? []), ...(x.answers ?? []).map(a => x.why(a))].join('\n');
  const odd = all.match(/.{0,30}(undefined|NaN|null|\[object|Infinity|function|=>|\$\{|  +\S).{0,30}/);
  assert.ok(!odd, `${at}: ${odd?.[0]}`);
}));

test('exactly one answer is right, they all read differently, and each has its own reason', () => each((x, at) => {
  assert.equal(x.check(x.best), true, `${at}: best`);
  if (!x.answers) { assert.equal(typeof x.why(x.best), 'string', at); return; }
  assert.ok(x.answers.length >= 2 && x.answers.length <= 3, `${at}: ${x.answers.length} answers`);
  assert.equal(new Set(x.answers).size, x.answers.length, `${at}: ${x.answers}`);
  assert.deepEqual(x.answers.filter(a => x.check(a)), [x.best], at);
  x.answers.forEach((a, i) => {
    assert.equal(x.check(i), a === x.best, `${at}: by place`);
    if (x.ids) assert.equal(x.check(x.ids[i]), a === x.best, `${at}: by id`);
    const why = x.why(a);
    assert.ok(why.length > 8 && /[.;)»…*]$/.test(why), `${at}: «${a}» → ${why}`);
  });
  assert.equal(x.check('κάτι άλλο'), false, at);
}));

/* What is done with the hands instead of chosen (doing.js). */
const DOES = { write: ['tiles', 'max'], arrow: ['machine', 'letter'], circles: ['machine'], link: ['machine'], walk: ['machine', 'word', 'path'], sort: ['items', 'boxes'], derive: ['grammar', 'word'], rules: ['part'], cut: ['word', 'names'], tape: ['tape', 'script', 'acts'] };
test('what is done with the hands: the best answer is right, something else is not, and both get their sentence', () => each((x, at) => {
  const h = x.hand; if (!h) return;
  assert.ok(DOES[h.kind], `${at}: ${h.kind}`); for (const k of DOES[h.kind]) assert.ok(h[k] !== undefined, `${at}: no ${k}`);
  assert.ok(h.ask.length > 8 && /[;.»]$/.test(h.ask.trim()) && !/undefined|null|NaN|  /.test(h.ask), `${at}: ${h.ask}`); assert.ok(!/^Ποια από αυτές|Ποια λέξη [^ε]/.test(h.ask) || /Ποια λέξη είναι|ποια λέξη είναι/.test(h.ask), `${at}: asks to choose: ${h.ask}`);
  if (h.kind === 'rules') { const m = open(h.part, { rows: Object.fromEntries(Object.entries(h.best).map(([a, t]) => [a, [...t]])) }); assert.equal(m.read().fail, null, at); return; }
  assert.equal(h.check(h.best), true, `${at}: ${JSON.stringify(h.best)}`); const why = h.why(h.best); assert.ok(why.length > 8 && !/undefined|null|NaN|\[object/.test(why), `${at}: ${why}`);
  const bad = { write: h.best === NONE ? 'a' : [...(h.tiles ?? []).filter(t => t !== ',' && t !== 'ε')].map(t => String(h.best) + t).concat('').find(t => { try { return !h.check(t); } catch { return false; } }), arrow: h.machine?.states?.find(q => q.id !== h.best)?.id, sort: h.best?.map?.(k => (k + 1) % (h.boxes?.length ?? 1)), cut: h.names && h.names.map(() => 0).slice(1) }[h.kind];
  if (bad !== undefined && !h.check(bad)) { const w = h.why(bad); assert.ok(typeof w === 'string' && w.length > 8 && !/undefined|NaN|\[object/.test(w), `${at}: «${JSON.stringify(bad)}» → ${w}`); }
  /* The tiles are enough for the best answer, and it fits. */
  if (h.kind === 'write' && h.best !== NONE) for (const c of h.best) assert.ok(h.tiles.includes(c), `${at}: no tile ${c} for ${h.best}`);
  if (h.kind === 'write' && h.best !== NONE) assert.ok(h.best.length <= h.max, `${at}: ${h.best} is longer than ${h.max}`);
}));
test('most of what the lanterns ask is done and not chosen', () => {
  const all = made.filter(m => m.region !== 'bag').flatMap(m => m.list), chosen = all.filter(x => !x.hand && !/Σωστό ή λάθος/.test(x.ask));
  assert.ok(chosen.length < all.length * .3, `${chosen.length} of ${all.length} are only chosen`);
});

test('never the same twice in a row, the same seed the same exercise, and `not` is kept', () => {
  for (const { region, skill, level, list } of made) {
    list.forEach((x, i) => i && assert.notEqual(x.key, list[i - 1].key, `${skill} ${level} seed ${i}`));
    assert.ok(new Set(list.map(x => x.key)).size >= 3, `${skill} ${level}: fewer than three`);
    const again = next({ region, skill, level, seed: 5 });
    assert.equal(again.key, list[5].key); assert.deepEqual(again.answers, list[5].answers);
    assert.notEqual(next({ skill, level, seed: 5, not: list[5].key }).key, list[5].key, `${skill} ${level}: not`);
  }
  assert.ok(next({ region: 'tower', seed: 3 }).region === 'tower' && next({ skill: 'remainder', level: 9 }).level === levels('remainder') && next().ask);
});

test('the form does not give the answer away', () => {
  let long = 0, all = 0;
  const first = new Map();
  for (const { skill, level, list } of made) {
    const picks = list.filter(x => x.answers), longest = picks.filter(x => x.answers.every(a => a === x.best || a.length < x.best.length)).length;
    long += longest; all += picks.length;
    /* With three or four sentences in a bank one of them can be the longest often: the bound is for those who would always press the longest. */
    assert.ok(longest <= picks.length * .87, `${skill} ${level}: the longest is right ${longest} of ${picks.length}`);
    for (const x of picks) if (x.answers.length === 3) { const i = x.answers.indexOf(x.best); first.set(i, (first.get(i) ?? 0) + 1); }
  }
  assert.ok(long < all * .42, `the longest is right ${long} of ${all}`);
  const n = [...first.values()].reduce((a, b) => a + b);
  for (const [i, k] of first) assert.ok(k > n * .25 && k < n * .42, `place ${i}: ${k} of ${n}`);
});

test('the random languages: sentence, smallest machine and expression say the same', () => {
  const seen = new Map(), r = dice('langs');
  for (let i = 0; i < 700; i++) { const L = draw(r, 1 + i % 3); seen.set(L.key, L); }
  assert.ok(seen.size > 60);
  for (const L of seen.values()) {
    const m = L.machine, tree = L.regex && regex.parse(L.regex, L.alphabet);
    assert.equal(automata.minimize(m).states.length, m.states.length, `${L.key} is not the smallest`);
    for (const w of short) assert.equal(automata.accepts(m, w), L.has(w), `${L.key}: ${w}`);
    if (tree) assert.equal(automata.differ(regex.toNFA(tree, L.alphabet), m), null, L.key);
    assert.deepEqual(Object.keys(L.means).sort(), [...m.states].sort(), L.key);
  }
});

test('a machine to look at is one that drawing.js can draw', () => {
  const r = dice('pictures');
  for (let i = 0; i < 12; i++) { const p = picture(draw(r, 1 + i % 3).machine), L = layout(p); assert.ok(L.box.w > 0 && L.states.length === p.states.length); for (const [a, , b] of p.moves) assert.ok(L.route(a, b).pts.length); }
  /* The layout is slow, so one machine of each skill is laid out and of the rest only the places are looked at. */
  each((x, at) => { for (const m of [x.show?.machine, ...x.show?.machines ?? []]) if (m?.states?.[0]?.id) { assert.ok(m.states.every(s => Number.isFinite(s.x) && Number.isFinite(s.y) && s.name), at); assert.ok(m.moves.every(([a, , b]) => m.states.some(s => s.id === a) && m.states.some(s => s.id === b)), at); if (at.endsWith('level 1 seed 0')) assert.equal(layout(m).states.length, m.states.length, at); } });
});

test('the languages of the exams are in the class the bank puts them in', () => {
  for (const [id] of REGULAR) { const L = entry(id); assert.ok(['regular', 'finite'].includes(LANGUAGES[id].kind), id); for (const w of upTo(L.alphabet, L.alphabet.length > 2 ? 5 : 8)) assert.equal(automata.accepts(L.machine, w), L.has(w), `${id}: ${w}`); assert.equal(fails(L.regex, L), null, id); }
  for (const [id, , loose] of FREE) { assert.equal(LANGUAGES[id].kind, 'context-free', id); assert.ok(fails(loose, entry(id)), `${id}: ${loose} is right`); }
  for (const [id] of HARD) assert.equal(LANGUAGES[id].kind, 'decidable', id);
});

test('the grammars make their languages, and the ambiguous ones have two trees', () => {
  for (const [kind, list] of Object.entries(KINDS)) for (const L of list) {
    const letters = [...L.letters], g = grammar.parse(L.g, letters), max = letters.length > 3 ? 5 : letters.length > 2 ? 6 : 7, out = new Set(grammar.words(g, max));
    for (const w of upTo(letters, max)) assert.equal(out.has(w), !!L.has(w), `${kind} ${L.text}: ${w || 'ε'}`);
  }
  for (const [t, w] of AMBIGUOUS) assert.ok(grammar.twoTrees(grammar.parse(t), w), `${t}: ${w}`);
  for (const t of CLEAR) { const g = grammar.parse(t); for (const w of grammar.words(g, 6)) assert.ok(!grammar.twoTrees(g, w), `${t}: ${w}`); }
  for (const [t, m, , has] of STACKS) for (const w of upTo(m.alphabet, m.alphabet.length > 2 ? 6 : 8)) assert.equal(stack.accepts(m, w), !!has(w), `${t}: ${w || 'ε'}`);
});

test('the words against the opponent: one wins for every length, the patterns are regular when they say so', () => {
  for (const { t, has, of } of WORDS) {
    for (const f of Object.values(of)) for (const p of [3, 4]) assert.ok(has(f(p)), t);
    assert.ok(Object.values(of).some(f => [3, 4, 5, 6].every(p => beats(has, f(p), p))), t);
  }
  assert.ok(Object.keys(PATTERNS).length > 2);
});

test('Turing machines: what is asked of a tape is what the machine does', () => {
  for (const skill of ['machine-run', 'tape-head', 'runs-forever']) for (let seed = 0; seed < 120; seed++) {
    const x = next({ skill, level: 1, seed }), { machine: m, word: w } = x.show, plain = c => turing.show(c).replace(/\(q(\d)/, '(q_$1');
    if (skill === 'runs-forever') assert.equal({ yes: 'Δέχεται', no: 'Απορρίπτει', loop: 'Τρέχει για πάντα' }[turing.answer(m, w)], x.best);
    else { let c = turing.begin(m, w); for (let k = skill === 'tape-head' ? 1 : 2; k--;) c = turing.step(m, c); assert.equal(plain(c), x.best); }
    for (const [q, a, , b] of m.moves) if (a === '▷') assert.equal(b, '→', `${q} leaves the end of the tape`);
  }
});

test('the tables of the plateau and the tower', () => {
  for (const [t, ok, , kind] of SETS) assert.equal(ok, kind === 'text', t);
  for (const [, ...of] of HELPERS) for (const k of of) assert.ok(TAKES[k], k);
  for (const [t, size, has] of Object.values(TAKES)) { const n = short.filter(has).length; assert.ok(size === Infinity ? n > 3 : n === size, t); }
  /* The helper takes at least as much when M halts, and what it takes is not the same. */
  for (const [t, yes, no] of HELPERS) { const [a, b] = [yes, no].map(k => short.filter(TAKES[k][2])); assert.ok(b.every(w => a.includes(w)) && a.length > b.length, t); }
  for (const [t, is] of PROPS) assert.equal(typeof is(TAKES.all), 'boolean', t);
  for (const list of [GRAMMARS, LIMITED]) for (const good of [0, 1]) assert.ok(list.filter(x => x[1] === good).length >= 3);
  for (const k of ['rec', 're', 'none']) assert.ok(BOXES.filter(x => x[1] === k).length >= 3);
  assert.deepEqual([...new Set(LADDER.map(x => x[1]))].sort(), [0, 1, 2, 3, 4]);
  for (let i = 0; i < 40; i++) assert.equal(typeof nth(['a', 'b'], i), 'string');
});

/* Worked out a second time, from the text of the question alone. */
const again = (skill, level, f, n = 80) => { for (let seed = 0; seed < n; seed++) { const x = next({ skill, level, seed }), v = f(x, [...(x.ask.match(/\d+/g) ?? [])].map(Number)); assert.equal(x.best, String(v), `${skill} ${level} ${seed}: ${x.ask}`); } };
test('the small numbers of the bag, counted again', () => {
  again('remainder', 1, (_, [n, m]) => n % m);
  again('binary', 1, x => parseInt(x.ask.match(/ο (\d+) στο/)[1], 2));
  again('binary', 2, (_, [n]) => n.toString(2));
  again('append-digit', 2, (x, [b, , , d]) => parseInt(x.ask.match(/γίνεται (\d+)/)[1], b));
  again('pigeonhole', 1, (_, [n]) => n + 1);
  again('prime', 2, (_, [n]) => Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0).length);
  again('coprime', 1, (x, [n]) => x.answers.map(Number).filter(k => { let [a, b] = [n, k]; while (b) [a, b] = [b, a % b]; return a === 1; }).join());
  again('set-of-sets', 2, (_, all) => 2 ** all.length);
  again('powers', 2, (_, all) => { const k = all.at(-1); let n = 0; while (2 * n + 1 <= k) n++; return n; });
});

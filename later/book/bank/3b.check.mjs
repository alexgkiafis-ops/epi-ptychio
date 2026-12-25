/* Holds everything in 3b.mjs that a machine can hold. What it cannot hold, the arguments, was proved twice by hand: 3b-notes/second.md.

     timeout 120 $REPO/tools/cap.sh 2G node 3b.check.mjs        REPO is the checkout that has src/theory

   No machine can check that a problem is undecidable. What it can check is the thing the proof stands on: that the machine which the reduction writes does what
   the solution says, for machines M that halt and for machines M that never do. So here the reductions are carried out: from the table of M and from w comes a real
   table (src/theory/turing.js), and it runs on every word up to a length. Decidable problems are held the other way: their algorithm runs on random machines and
   on many grammars, against brute force. Every wrong answer with a word fails on that word and on no shorter one. */
import { LISTS, PROBLEMS } from './3b.mjs';

const REPO = process.env.REPO ?? '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book', from = path => import(`${REPO}/src/${path}`);
const turing = await from('theory/turing.js'), { shortlex, upTo, show } = await from('theory/words.js'), automata = await from('theory/automata.js'), regex = await from('theory/regex.js');
const grammar = await from('theory/grammar.js'), proofs = await from('theory/proofs.js'), pumping = await from('theory/pumping.js'), { skill } = await from('courses/k25/skills/index.js'), { maths } = await from('ui/maths.js');

const AB = ['a', 'b'], BLANK = '⊔', EDGE = '▷', GO = '→', BACK = '←', ALL = '(a ∪ b)*';
const bad = [], tally = {}, held = new Set();
let at = '';
const part = name => { at = name; tally[at] ??= 0; };
const ok = (fine, what) => { tally[at]++; if (!fine) bad.push(`${at}: ${what}`); };
const P = id => PROBLEMS.find(p => p.id === id);
/** Mistake i of problem id has been held: it fails on its word. `first` is what the check found to be the shortest one. */
const fails = (id, i, first) => { const m = P(id).mistakes[i]; held.add(`${id}/${i}`); ok(first === m.word, `${id}, mistake ${i + 1}: says ${show(m.word ?? '—')}, the shortest is ${first === null ? 'none' : show(first)}`); };
/** The first word, shorter ones first, on which two answers differ. */
const differ = (right, wrong, letters = AB, max = 6) => { for (const w of shortlex(letters)) { if (w.length > max) return null; if (right(w) !== wrong(w)) return w; } return null; };

/* ---------- Turing machines: tables that say something for every state and symbol, as in the slides ---------- */
const lines = text => [...text.matchAll(/δ\(([^,]+), ([^)]+)\) = \(([^,]+), ([^)]+)\)/g)].map(m => m.slice(1, 5));
/** The lines that nobody wrote: stay there for ever, and on ▷ go right. */
function total(m) {
  const symbols = [...new Set([...AB, ...m.symbols])], seen = new Set(m.moves.map(([q, a]) => `${q} ${a}`)), more = [];
  for (const q of m.states) if (!m.halts.includes(q)) for (const a of [EDGE, BLANK, ...symbols]) if (!seen.has(`${q} ${a}`)) more.push([q, a, q, a === EDGE ? GO : a]);
  return { ...m, symbols, moves: [...m.moves, ...more] };
}
const table = (moves, start = 's', halts = null) => { const states = [...new Set([start, ...moves.flatMap(([q, , p]) => [q, p]), ...halts ?? []])], from = new Set(moves.map(m => m[0])); return total({ symbols: [...new Set(moves.flatMap(([, a, , b]) => [a, b]))].filter(s => ![BLANK, EDGE, GO, BACK].includes(s)), states, start, halts: halts ?? states.filter(q => !from.has(q)), moves }); };
const M = (text, start) => table(lines(text), start);
/** 'yes' when it halts, 'never' when it surely never does. Nothing else may come out. */
function ends(m, w, limit = 4000) {
  const r = turing.run(m, w, { limit });
  if (r.end !== 'halted' && r.end !== 'loop') throw new Error(`nobody knows whether this machine halts on ${show(w)}: ${r.end}`);
  return { halts: r.end === 'halted', steps: r.steps, state: r.state, tape: r.tape, head: r.head };
}
const halts = (m, w) => ends(m, w).halts;

/* Machines M that stand in for «any machine»: some halt at once, some late, some only on some words, some never, in every way there is not to halt. */
const TOYS = {
  stopNow: M('δ(s, ⊔) = (h, ⊔)'), stay: M('δ(s, ⊔) = (s, ⊔)'), right: M('δ(s, ⊔) = (s, →), δ(s, a) = (s, →), δ(s, b) = (s, →)'),
  toEnd: M('δ(s, ⊔) = (q, →), δ(q, a) = (q, →), δ(q, b) = (q, →), δ(q, ⊔) = (h, ⊔)'), firstB: M('δ(s, ⊔) = (q, →), δ(q, a) = (q, a), δ(q, b) = (h, b), δ(q, ⊔) = (q, ⊔)'),
  findB: M('δ(s, ⊔) = (q, →), δ(q, a) = (q, →), δ(q, b) = (h, b), δ(q, ⊔) = (q, →)'), hasBB: M('δ(s, ⊔) = (q, →), δ(q, a) = (q, →), δ(q, b) = (r, →), δ(q, ⊔) = (q, ⊔), δ(r, a) = (q, →), δ(r, b) = (h, b), δ(r, ⊔) = (r, ⊔)'),
  onlyA: M('δ(s, ⊔) = (q, →), δ(q, a) = (r, →), δ(q, b) = (q, b), δ(q, ⊔) = (q, ⊔), δ(r, ⊔) = (h, ⊔), δ(r, a) = (r, a), δ(r, b) = (r, b)'), notEmpty: M('δ(s, ⊔) = (q, →), δ(q, a) = (h, a), δ(q, b) = (h, b), δ(q, ⊔) = (q, ⊔)'),
  zigzag: M('δ(s, ⊔) = (q, →), δ(q, a) = (q, →), δ(q, b) = (q, →), δ(q, ⊔) = (r, ←), δ(r, a) = (r, ←), δ(r, b) = (r, ←), δ(r, ⊔) = (q, →)'),
  slow: M('δ(s, ⊔) = (q, →), δ(q, a) = (q, →), δ(q, b) = (q, →), δ(q, ⊔) = (e, ←), δ(e, a) = (f, ⊔), δ(e, b) = (f, ⊔), δ(e, ⊔) = (h, ⊔), δ(f, ⊔) = (g, ←), δ(g, a) = (g, ←), δ(g, b) = (g, ←), δ(g, ⊔) = (q, →)'),
  grow: M('δ(s, ⊔) = (q, →), δ(q, a) = (q, →), δ(q, b) = (q, →), δ(q, ⊔) = (r, a), δ(r, a) = (r, ←), δ(r, b) = (r, ←), δ(r, ⊔) = (q, →)')
};
const INPUTS = ['', 'a', 'b', 'ab', 'ba', 'aba', 'abba'];
const PAIRS = Object.entries(TOYS).flatMap(([name, m]) => INPUTS.map(w => ({ name, m, w, ...ends(m, w) }))).map(({ halts: h, steps, ...p }) => ({ ...p, halts: h, k: h ? steps : null }));
part('the machines M that stand in for all');
ok(PAIRS.some(p => p.halts) && PAIRS.some(p => !p.halts) && new Set(PAIRS.filter(p => p.halts).map(p => p.k)).size > 8, 'they halt and do not halt, after many different numbers of steps');
for (const [name, m] of Object.entries(TOYS)) ok(!turing.problems(m).length, `${name} is a legal machine with a whole table`);

/* ---------- The machine N that a reduction writes, as a table ---------- */
/** Whatever is on the tape after the blank where it began is rubbed out from its right end, w is written, M does its work, and where M would halt there is y. */
function tail(m, w, add, letters) {
  const own = q => m.halts.includes(q) ? 'y' : `M:${q}`;
  for (const a of letters) add('er', a, 'ew', BLANK);
  add('ew', BLANK, 'er', BACK);
  add('er', BLANK, ...w ? ['w0', GO] : [own(m.start), BLANK]);
  [...w].forEach((c, i) => { add(`w${i}`, BLANK, `v${i}`, c); add(`v${i}`, c, ...i + 1 < w.length ? [`w${i + 1}`, GO] : ['rt', BACK]); });
  for (const a of letters) add('rt', a, 'rt', BACK);
  add('rt', BLANK, own(m.start), BLANK);
  for (const [q, a, p, b] of m.moves) if (!m.halts.includes(q)) add(`M:${q}`, a, own(p), b);
}
function build(rows, m, w) {
  const moves = [], add = (...move) => moves.push(move), letters = [...new Set([...AB, ...m.symbols, ...w])], all = [BLANK, ...letters];
  for (const a of all) add('loop', a, 'loop', a);
  tail(m, w, add, letters);
  if (rows[0].x === 'a^nb^n') {
    /* It rubs out the first a and the last b, again and again. Whatever does not fit is rubbed out too, when the word has to wait for M. */
    const [yes, no] = rows.map(r => r.does);
    add('s', BLANK, 't1', GO);
    add('t1', BLANK, ...yes === 'yes' ? ['y', BLANK] : ['home', BACK]); add('t1', 'a', 't2', BLANK); add('t1', 'b', 'bad', 'b');
    add('t2', BLANK, 't3', GO); for (const a of AB) add('t3', a, 't3', GO); add('t3', BLANK, 't4', BACK);
    add('t4', 'b', 't5', BLANK); add('t4', 'a', 'bad', 'a'); add('t4', BLANK, 'bad', BLANK);
    add('t5', BLANK, 't6', BACK); for (const a of AB) add('t6', a, 't6', BACK); add('t6', BLANK, 't1', GO);
    if (no === 'never') for (const a of all) add('bad', a, 'loop', a);
    else { for (const a of AB) { add('bad', a, 'bad', GO); add('rub', a, 'rubbed', BLANK); } add('bad', BLANK, 'rub', BACK); add('rubbed', BLANK, 'rub', BACK); add('rub', BLANK, 'home', BACK); add('rub', EDGE, 'er', GO); }
    add('home', BLANK, 'home', BACK); add('home', EDGE, 'er', GO);
  } else {
    /* An automaton for each row reads x, all of them together, and the first that accepts says what happens. */
    const readers = rows.map(r => automata.determinize(regex.toNFA(regex.parse(r.x, AB), AB))), to = (d, q, a) => d.moves.find(e => e[0] === q && e[1] === a)?.[2] ?? null;
    const name = qs => `x:${qs.join('/')}`, first = readers.map(d => d.start), seen = new Map([[name(first), first]]);
    add('s', BLANK, name(first), GO);
    for (const [id, qs] of seen) {
      for (const a of AB) { const next = qs.map((q, i) => q === null ? null : to(readers[i], q, a)); if (!seen.has(name(next))) seen.set(name(next), next); add(id, a, name(next), GO); }
      const does = rows[qs.findIndex((q, i) => readers[i].finals.includes(q))]?.does ?? 'never';
      add(id, BLANK, ...{ yes: ['y', BLANK], never: ['loop', BLANK], M: ['er', BACK] }[does]);
    }
  }
  return table(moves, 's', ['y']);
}
const holds = (what, k) => LISTS[what] ? x => LISTS[what](x, k) : (t => x => regex.accepts(t, x))(regex.parse(what, AB));
/** What N accepts, as the helper of the problem says it is made: x → boolean, for one M and one w. */
function carried(helper, { m, w }) {
  const { does } = helper.rows[0];
  if (does === 'clock' || does === 'still') return x => (turing.run(m, w, { limit: x.length }).end === 'halted') === (does === 'clock');
  const N = build(helper.rows, m, w);
  return x => ends(N, x, 6000).halts;
}

/* The property that each problem asks about, read again from its statement: from what a machine accepts to yes or no. `far` is a length that is long enough here. */
const prime = n => n > 1 && Array.from({ length: n }, (_, i) => i).every(d => d < 2 || n % d);
const taken = (has, n = 5) => upTo(AB, n).filter(has);
const ASKED = {
  '3b-09': has => taken(has, 3).some(x => prime(x.length)),
  '3b-12': has => has(''),
  '3b-14': has => taken(has, 4).length <= 10,
  '3b-15': has => [1, 2, 3, 4, 5].every(n => { const all = upTo(AB, n).filter(x => x.length === n); return all.some(has) && !all.every(has); }),   /* in each length some in and some out: infinitely many of both */
  '3b-18': has => upTo(AB, 2).some(u => u && has(u) && has(u + u)),
  '3b-21': has => has('ab') && !has('ba'),
  '3b-22': (has, far) => upTo(['a'], far).filter(x => x.length % 2 === 0).every(has) && upTo(AB, 4).filter(x => x.length % 2 === 0).every(has),
  '3b-23': has => upTo(AB, 4).every(x => has(x) !== halts(M('δ(s, ⊔) = (s, ⊔)'), x)),
  '3b-24': (has, far) => upTo(['a'], far).some(has)
};
part('the machine that each reduction writes');
for (const p of PROBLEMS) for (const [name, helper] of [['helper', p.answers.helper], ['second', p.answers.second]]) if (helper) {
  const timed = ['clock', 'still'].includes(helper.rows[0].does);
  for (const pair of PAIRS) {
    const N = carried(helper, pair), says = holds(pair.halts ? helper.halts : helper.runs, pair.k), far = timed ? 2 * (pair.k ?? 5) + 2 : 5;
    const words = timed ? [...upTo(AB, 4), ...upTo(['a'], far)] : upTo(AB, 5), off = words.find(x => N(x) !== says(x));
    ok(off === undefined, `${p.id} ${name}: M = ${pair.name}, w = ${show(pair.w)}, x = ${show(off ?? '')}`);
    if (ASKED[p.id] && helper.in) ok(ASKED[p.id](N, far) === helper.in[pair.halts ? 'halts' : 'runs'], `${p.id} ${name}: M = ${pair.name}, w = ${show(pair.w)} is on the wrong side`);
  }
  if (helper.in) ok(helper.in.halts !== helper.in.runs, `${p.id} ${name}: the two cases must differ`);
  /* H is where M halts, H̅ is where it does not: the yes has to come on the side that the reduction starts from. `second` is for the complement. */
  if (helper.in && p.answers.from) ok(helper.in[p.answers.from === 'H' ? 'halts' : 'runs'] === (name === 'helper'), `${p.id} ${name}: yes comes on the other side`);
}
ok(['3b-09', '3b-12', '3b-14', '3b-15', '3b-18', '3b-20', '3b-21', '3b-22', '3b-23', '3b-24'].every(id => P(id).answers.helper?.in), 'every reduction to a property of what N accepts says on which side it falls');
{ /* 3b-20: «regular» cannot be read off a few words. {a, b}* has an expression, and a^nb^n loses every duel of the pumping lemma up to n = 7. */
  const { helper } = P('3b-20').answers, has = LISTS['a^nb^n'];
  ok(helper.halts === ALL && helper.runs === 'a^nb^n' && helper.in.halts && !helper.in.runs, '3b-20: which of the two languages is regular');
  for (let n = 1; n <= 7; n++) ok(pumping.regular.beats(has, 'a'.repeat(n) + 'b'.repeat(n), n) === true, `3b-20: a^nb^n is not regular, n = ${n}`);
  /* The box says «not even recursively enumerable». That takes one more machine: only the a^nb^n wait for M, and nothing else is ever accepted. */
  for (const pair of PAIRS) { const N = build([{ x: 'a^nb^n', does: 'M' }, { x: ALL, does: 'never' }], pair.m, pair.w); ok(upTo(AB, 5).every(x => ends(N, x, 6000).halts === (pair.halts && has(x))), `3b-20, second machine: ${pair.name}, ${show(pair.w)}`); }
}

/* ---------- Shape and voice ---------- */
part('shape');
ok(PROBLEMS.length === 30, `there are ${PROBLEMS.length}`);
PROBLEMS.forEach((p, i) => {
  ok(p.id === `3b-${String(i + 1).padStart(2, '0')}`, `${p.id} is in place ${i + 1}`);
  ok([1, 2, 3, 4].includes(p.level) && (!i || p.level >= PROBLEMS[i - 1].level), `${p.id}: level ${p.level}, easy ones first`);
  for (const key of ['title', 'idea', 'text', 'think', 'solution']) ok(typeof p[key] === 'string' && p[key].trim() === p[key] && p[key].length > 8, `${p.id}: ${key}`);
  ok(p.like === 'none' || /^\d{1,2}\/\d{4} \d/.test(p.like), `${p.id}: like`);
  ok(p.hints.length === 3 && p.hints.every(h => h.length > 20), `${p.id}: three hints`);
  const sum = p.points.reduce((s, [, n]) => s + n, 0); ok(sum === [5, 10, 15, 25][p.level - 1] && p.points.every(([t, n]) => t && n > 0), `${p.id}: points make ${sum}`);
  ok(p.mistakes.length >= 2 && p.mistakes.every(m => m.answer && m.why && (m.word === null || typeof m.word === 'string') && Object.keys(m).length === 3), `${p.id}: mistakes`);
  ok(p.skills.length >= 2 && new Set(p.skills).size === p.skills.length && p.skills.every(s => skill(s)), `${p.id}: skills ${p.skills.filter(s => !skill(s))}`);
  ok(Object.keys(p.answers).length > 0, `${p.id}: something to answer`);
});
ok(new Set(PROBLEMS.map(p => p.title)).size === 30 && new Set(PROBLEMS.map(p => p.idea)).size === 30, 'titles and ideas are all different');

part('voice and signs');
const texts = p => { const out = []; (function walk(v, path) { if (typeof v === 'string') out.push([path, v]); else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`)); else if (v && typeof v === 'object') for (const k in v) if (!['machines', 'language', 'skills', 'id', 'grammars', 'helper', 'second'].includes(k)) walk(v[k], `${path}.${k}`); })(p, p.id); return out; };
for (const p of PROBLEMS) for (const [path, t] of texts(p)) {
  ok(!/προφαν|απλώς|εύκολα βλέπ|τετριμμ|Rice|[—–!]|\.\.\.|  /i.test(t), `${path}: a word or a sign that does not belong here`);
  /* A Greek letter in the middle of a Latin name, or the other way round, looks right and is wrong. σA and σS are a letter and a nonterminal. */
  for (const run of t.normalize('NFC').match(/\p{L}+/gu) ?? []) ok(!(/\p{Script=Greek}/u.test(run) && /\p{Script=Latin}/u.test(run)) || /^σ[ASTE]$/.test(run), `${path}: two alphabets in «${run}»`);
  ok(!/[∈∉⊆=∪∩] ?[ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ](?!\p{L})|⟨⟨[Α-Ω]|[ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ] ?(=|∈|∉|⊆) /u.test(t), `${path}: a Greek capital where a Latin one is meant`);
  const html = maths(t); ok(!/[\^_¯]/.test(html.replace(/<[^>]*>/g, '')), `${path}: a raised or lowered sign that stayed as it was typed`);
  for (const [open, close] of ['()', '{}', '«»']) ok(t.split(open).length === t.split(close).length || /πρώτο κομμάτι/.test(t), `${path}: ${open}${close} do not match`);
}

/* ---------- Cards of proofs, and things to sort ---------- */
part('cards');
for (const p of PROBLEMS) {
  const { proof, sort } = p.answers;
  if (proof) {
    const order = proof.steps.map(s => s.id), faults = proofs.problems(proof);
    ok(!faults.length, `${p.id}: ${JSON.stringify(faults)}`); ok(proofs.check(proof, order).ok, `${p.id}: the order it is written in is right`); ok(proofs.orders(proof) >= 1, `${p.id}: some order is right`);
    for (const w of proof.wrong) ok(proofs.check(proof, [w.id]).kind === 'wrong', `${p.id}: ${w.id} is a wrong card`);
    for (let i = 1; i < order.length; i++) ok(!proofs.check(proof, [order[i]]).ok, `${p.id}: ${order[i]} cannot come first`);
  }
  if (sort) { ok(sort.items.every(([t, b, why]) => t && sort.boxes[b] && why), `${p.id}: cards`); ok(sort.boxes.every((_, b) => sort.items.some(i => i[1] === b)), `${p.id}: an empty box`); }
}

/* ---------- Tools for what comes next ---------- */
/** M on w, step by step: see(step, state, symbol, act, square) is asked before each one and stops it by saying true. */
function play(m, w, limit, see = () => false) {
  m.rule ??= new Map(m.moves.map(([q, a, p, b]) => [`${q} ${a}`, [p, b]]));
  const tape = [EDGE, BLANK, ...w];
  let q = m.start, head = 1;
  for (let n = 0; ; n++) {
    if (m.halts.includes(q)) return { halted: true, steps: n, q, head, tape };
    if (n === limit) return { halted: false, steps: n, q, head, tape };
    const a = tape[head] ?? BLANK, [p, b] = m.rule.get(`${q} ${a}`);
    if (see(n + 1, q, a, b, head)) return { halted: false, stopped: true, steps: n, q, head, tape };
    q = p; if (b === GO) head++; else if (b === BACK) head--; else tape[head] = b;
    while (tape.length <= head) tape.push(BLANK);
  }
}
part('the machines M that stand in for all');
for (const p of PAIRS) { const r = play(p.m, p.w, 3000); ok(r.halted === p.halts && (!p.halts || r.steps === p.k), `${p.name} on ${show(p.w)}: two ways of running it agree`); }

/* Random machines with three states and h, always the same ones. */
let seed = 20261225;
const random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, pick = list => list[Math.floor(random() * list.length)];
const anyMachine = (states = ['s', 'q', 'r'], acts = ['a', 'b', BLANK, GO, GO, BACK, BACK]) => table(states.flatMap(q => [[q, EDGE, pick(states), GO], ...['a', 'b', BLANK].map(a => [q, a, random() < .12 ? 'h' : pick(states), pick(acts)])]), 's', ['h']);

/** 3b-06 for any M and w: starts on an empty tape, writes w, goes back to the blank before it and does as M. */
function writer(m, w) {
  if (!w) return m;
  const n = w.length, p = i => `p_${i}`, moves = [[p(1), BLANK, p(2), GO]];
  [...w].forEach((c, i) => moves.push([p(2 * i + 2), BLANK, p(2 * i + 3), c], [p(2 * i + 3), c, ...i + 1 < n ? [p(2 * i + 4), GO] : [p(2 * n + 2), BACK]]));
  for (const c of new Set([...w].slice(0, -1))) moves.push([p(2 * n + 2), c, p(2 * n + 2), BACK]);
  return table([...moves, [p(2 * n + 2), BLANK, m.start, BLANK], ...m.moves], p(1), m.halts);
}

/* Programs as texts, so that one can be given to itself: a generator of its input, that halts by returning. */
const load = text => new Function('load', `return ${text}`)(load);
const finishes = (it, fuel = 4000) => { for (let i = 0; i < fuel; i++) { const r = it.next(); if (r.done) return { done: true, value: r.value }; } return { done: false }; };

/* Grammars. The start is the variable of the first rule. all: does it make every word of {a, b}*? */
const G = t => { const g = grammar.parse(t); return { ...g, start: g.rules[0][0] }; };
const GRAMMARS = [
  ['S → aS | bS | ε', true], ['S → SS | a | b | ε', true], ['S → E | O, E → XXE | ε, O → XE, X → a | b', true], ['S → aS | Sb | bS | Sa | ε', true], ['S → A | B, A → aA | bA | ε, B → aBb | ε', true],
  ['S → aS | ε', false], ['S → aSb | SS | ε', false], ['S → aSa | bSb | a | b | ε', false], ['S → aS | bS | a | b', false], ['S → ε | bT | aaT | abT, T → aT | bT | ε', false], ['S → aS', false], ['S → ε', false],
  ['S → AB, A → aA | ε, B → bB | ε', false], ['S → ε | X | XX | XXXXT, X → a | b, T → XT | ε', false], ['S → aS | a', false], ['S → Ba, B → b', false], ['S → aSa | ba', false], ['S → aS | bS | a', false], ['S → a | AB, A → a, B → bB', false]
].map(([text, all]) => ({ text, all, g: G(text) }));
const wordsOf = (g, n, alphabet = AB) => new Set(grammar.words(g, n, { alphabet }));
part('the grammars that stand in for all');
for (const { text, all, g } of GRAMMARS) { const made = wordsOf(g, 7), missing = upTo(AB, 7).find(w => !made.has(w)); ok(all ? missing === undefined : missing !== undefined && missing.length <= 3, `${text}: first missing ${show(missing ?? '—')}`); }
/** G with rules of ours in front, the first of them the new start. */
const added = (g, text) => { const more = grammar.parse(text); return { start: more.rules[0][0], rules: [...more.rules, ...g.rules] }; };
const sameWords = (a, b, n, letters = AB) => { const x = wordsOf(a, n, letters), y = wordsOf(b, n, letters); return x.size === y.size && [...x].every(w => y.has(w)); };

/* ---------- Problem by problem ---------- */
part('3b-01');
{
  const p = P('3b-01'), { machines, sort } = p.answers;
  for (const name of ['M_1', 'M_2', 'M_3']) {
    const row = p.text.split('\n').find(l => l.startsWith(`${name}: `)), m = M(row);
    ok(JSON.stringify(lines(row)) === JSON.stringify(machines[name].moves) && machines[name].halts.join() === 'h', `${name}: the text and the table`);
    ok(sort.items.find(i => i[0] === `⟨⟨${name}⟩⟩`)[1] === (halts(m, 'ab') && !halts(m, '') ? 0 : 1), `${name} is in the right box`);
  }
  ok(sort.items.find(i => i[0] === 'ab')[1] === 1, 'ab is no machine');
  const [m2, m3] = [M(M_LINE('M_2')), M(M_LINE('M_3'))];
  fails('3b-01', 0, halts(m2, 'ab') ? upTo(AB, 1).find(w => w === '' && halts(m2, w)) ?? null : null);
  fails('3b-01', 1, halts(m3, 'ab') ? null : 'ab'); fails('3b-01', 2, lines('ab').length ? null : 'ab');
  function M_LINE(name) { return p.text.split('\n').find(l => l.startsWith(`${name}: `)); }
}
part('3b-02');
{ /* the reduction from {a} to H of the solution: c is a machine that stops at once, with the word ε, and ε is no code of anything */
  const c = { m: TOYS.stopNow, w: '' }, inH = z => typeof z === 'object' && halts(z.m, z.w), τ = w => w === 'a' ? c : '';
  for (const w of upTo(AB, 5)) ok((w === 'a') === inH(τ(w)), `${show(w)} goes to the right side`);
  ok(ends(c.m, c.w).steps === 1, 'c stops in its first step');
}
part('3b-03');
{
  const { language: L, answers } = P('3b-03'), N = w => { const t = build([{ x: ALL, does: 'M' }], TOYS.hasBB, w); return x => ends(t, x).halts; }, first = N('abba'), second = N('aba');
  ok(upTo(AB, 7).every(w => halts(TOYS.hasBB, w) === L.has(w)), 'M halts exactly on the words with bb'); ok(L.words.yes.every(L.has) && !L.words.no.some(L.has), 'yes and no words');
  ok(answers.parts.α === ALL && upTo(AB, 5).every(first), '(α) all'); ok(answers.parts.β === '∅' && !upTo(AB, 5).some(second), '(β) none');
  ok(answers.verdicts.γ === false && upTo(AB, 4).every(w => { const list = upTo(AB, 3).map(N(w)); return list.every(v => v === L.has(w)); }), '(γ) for every w it is all or nothing');
  fails('3b-03', 0, differ(second, L.has)); fails('3b-03', 1, differ(first, L.has)); fails('3b-03', 2, differ(first, x => x === 'abba'));
}
part('3b-04');
{
  const { machines } = P('3b-04').answers, right = total(machines.P), over = total(machines.Q), first = total(machines.R), stay = TOYS.stay;
  /** After how many steps a configuration comes again, null when none does. */
  const again = (m, w, n) => { const seen = new Set(); let c = turing.begin(m, w); for (let i = 0; c && i <= n; i++, c = turing.step(m, c)) { const k = JSON.stringify(c); if (seen.has(k)) return i; seen.add(k); } return null; };
  const road = m => { const seen = new Set([m.start]); for (const q of seen) for (const [f, , t] of m.moves) if (f === q) seen.add(t); return m.halts.some(q => seen.has(q)); };
  ok(!halts(right, '') && again(right, '', 600) === null, '(α), (γ): P never halts and is never twice the same');
  ok(turing.run(over, 'a'.repeat(100)).steps === 102 && turing.run(over, 'a'.repeat(100), { limit: 100 }).end !== 'halted', '(β): 102 steps'); ok(turing.run(over, 'a'.repeat(1000)).steps === 1002, 'with 1000 letters 1002');
  ok(road(first) && !halts(first, 'a') && upTo(AB, 4).every(w => halts(first, w) === w.startsWith('b')), '(δ): there is a road to h, and a does not take it');
  fails('3b-04', 0, again(stay, '', 5) === 1 && !halts(stay, '') ? '' : null); fails('3b-04', 1, upTo(AB, 3).find(w => halts(first, w) === road(first)));
}
part('3b-05');
{
  const E = total(P('3b-05').answers.machines.E), does = (m, w) => { const r = ends(m, w); return !r.halts ? 'runs' : r.state === 'y' ? 'yes' : 'no'; };
  const DECIDERS = [E, 'δ(s, ⊔) = (q, →), δ(q, a) = (q, →), δ(q, b) = (y, b), δ(q, ⊔) = (n, ⊔)', 'δ(s, ⊔) = (q, →), δ(q, a) = (r, →), δ(q, b) = (n, b), δ(q, ⊔) = (y, ⊔), δ(r, a) = (r, a), δ(r, b) = (y, b), δ(r, ⊔) = (r, ⊔)', 'δ(s, ⊔) = (n, ⊔)', 'δ(s, ⊔) = (q, →), δ(q, a) = (n, a), δ(q, b) = (q, →), δ(q, ⊔) = (q, →)'].map(m => typeof m === 'string' ? table(lines(m), 's', ['y', 'n']) : m);
  const one = m => table(m.moves.map(([q, a, p, b]) => [q, a, p === 'n' ? 'y' : p, b]), m.start, ['y']), two = m => table(m.moves.map(([q, a, p, b]) => [q, a, p === 'n' ? 'r′' : p, b]), m.start, ['y']);
  ok(E.halts.join() === 'y,n' && upTo(AB, 4).every(w => does(E, w) === (w[0] === 'a' ? 'yes' : w[0] === 'b' ? 'no' : 'runs')), 'E does what the text says');
  for (const m of DECIDERS) for (const w of upTo(AB, 4)) { ok((does(one(m), w) === 'yes') === (does(m, w) !== 'runs'), `(α) on ${show(w)}`); ok(halts(two(m), w) === (does(m, w) === 'yes'), `(β) on ${show(w)}`); }
  fails('3b-05', 0, differ(w => halts(E, w), w => does(E, w) === 'yes')); fails('3b-05', 1, differ(w => does(E, w) === 'yes', w => halts(one(E), w))); fails('3b-05', 2, upTo(AB, 2).find(w => !halts(E, w)));
}
part('3b-06');
{
  const { machines, steps, verdicts } = P('3b-06').answers, m = total(machines.M), N = total(machines.N), sort = l => l.map(String).sort().join('\n');
  ok(!turing.problems(N).length && N.start === 'p_1' && N.halts.join() === 'h', 'N is a legal machine');
  ok(sort(machines.N.moves) === sort(lines(P('3b-06').solution.split('\n').slice(1, 4).join(' '))), 'the table in the solution is this one');
  ok(sort(total(machines.N).moves) === sort(writer(m, 'ab').moves), 'and it is made as for every w');
  const seventh = play(N, '', 7); ok(seventh.q === 's' && seventh.head === 1 && seventh.tape.join('').replace(/⊔+$/, '') === '▷⊔ab', '(α) after 7 steps it is where M begins');
  ok(ends(N, '').steps === steps && steps === 10 && verdicts.α, '(α) 10 steps'); ok(!halts(total(machines.N_aa), '') && !verdicts.β, '(β) with aa it never halts');
  const off = machines.N_aa.moves.filter(x => !machines.N.moves.some(y => String(x) === String(y))); ok(sort(off) === sort(lines(P('3b-06').solution.split('\n').find(l => l.startsWith('(β)')))), '(β) the two lines that change');
  for (const p of PAIRS) { const r = ends(writer(p.m, p.w), ''); ok(r.halts === p.halts && (!r.halts || r.steps === p.k + (p.w ? 3 * p.w.length + 1 : 0)), `for M = ${p.name}, w = ${show(p.w)}`); }
  /* All letters on one square, and M started where the last letter was written. */
  const pile = w => table([['c0', BLANK, 'c1', GO], ...[...w].map((c, i) => [`c${i + 1}`, i ? w[i - 1] : BLANK, `c${i + 2}`, c]), w ? [`c${w.length + 1}`, w.at(-1), 'rt', BACK] : ['c1', BLANK, 'rt', BACK], ['rt', BLANK, 's', BLANK], ...m.moves], 'c0', ['h']);
  const stays = w => { if (!w) return m; const t = writer(m, w), n = w.length; return table([...machines.M.moves, ...t.moves.filter(([q]) => q.startsWith('p_') && q !== `p_${2 * n + 1}` && q !== `p_${2 * n + 2}`).map(([q, a, p, b]) => [q, a, p === `p_${2 * n + 1}` ? 's' : p, b])], 'p_1', ['h']); };
  fails('3b-06', 0, differ(w => halts(m, w), w => halts(pile(w), ''))); fails('3b-06', 1, differ(w => halts(m, w), w => halts(stays(w), ''))); fails('3b-06', 2, upTo(AB, 2).find(w => !halts(m, w)));
}
part('3b-07');
{ /* Whoever says that he decides halting is wrong about the D that is made from him. K gets a program and an input, and answers after finitely many steps. */
  const tries = 'function*(t, x) { const it = load(t)(x); for (let i = 0; i < 40; i++) { yield; if (it.next().done) return true; } return false; }';
  for (const K of ['function*() { return true; }', 'function*() { return false; }', 'function*(t) { return t.length % 2 === 0; }', 'function*(t) { return !t.includes("for"); }', tries]) {
    const D = `function*(x) { if (yield* (${K})(x, x)) for (;;) yield; }`, says = finishes(load(K)(D, D)), does = finishes(load(D)(D));
    ok(says.done && does.done === !says.value, `D does the opposite of what is said about it: ${K.slice(0, 50)}`);
    const other = 'function*(x) { yield; }'; ok(finishes(load(D)(other)).done === !finishes(load(K)(other, other)).value, 'and so it does for any other machine');
  }
}
part('3b-08');
{
  const { T, K, G: one } = P('3b-08').answers.grammars, t = wordsOf(G(T), 6), k = wordsOf(G(K), 6);
  ok(t.size === upTo(AB, 6).length && k.size === 0, 'T makes everything, K nothing');
  for (const { text, all, g } of GRAMMARS) {
    const l = wordsOf(g, 6), W = upTo(AB, 6);
    ok(W.some(w => t.has(w) && !l.has(w)) === !all, `(α) ${text}`); ok(W.every(w => l.has(w) || k.has(w)) === all, `(β) ${text}`); ok(W.some(w => t.has(w) !== l.has(w)) === !all, `(γ) ${text}`);
    ok(!W.some(w => l.has(w) && !t.has(w)) && W.every(w => l.has(w) || t.has(w)), `the two wrong places always say the same: ${text}`);
  }
  const l = wordsOf(G(one), 6), missing = upTo(AB, 6).find(w => !l.has(w)); fails('3b-08', 0, missing); fails('3b-08', 1, missing);
}
part('3b-09');
{ /* M halts only on a. The wrong helper runs M on x, so it accepts only a, whatever w is. */
  const m = TOYS.onlyA, wrong = has => taken(has, 7).some(x => prime(x.length));
  ok(upTo(AB, 6).every(x => halts(m, x) === (x === 'a')), 'M halts only on a'); fails('3b-09', 0, differ(w => halts(m, w), () => wrong(x => halts(m, x))));
  ok([2, 3, 5, 7, 11].every(prime) && ![0, 1, 4, 6, 8, 9, 10].some(prime), 'the primes of the text');
}
part('3b-10');
{
  /** The machine of the solution. Without `rename` it is the one of the first mistake. */
  const dollar = (m, w, rename = true) => {
    const c = x => rename && x === '$' ? 'c' : x, base = writer(table(m.moves.map(([q, a, p, b]) => [q, c(a), p, c(b)]), m.start, m.halts), [...w].map(c).join(''));
    return table([...base.moves.map(([q, a, p, b]) => [q, a, base.halts.includes(p) ? 'last' : p, b]), ...[BLANK, ...base.symbols, '$'].filter((x, i, l) => l.indexOf(x) === i).map(x => ['last', x, 'h!', '$']), ['last', EDGE, 'last', GO]], base.start, ['h!']);
  };
  const writes = m => { let seen = false; play(m, '', 2500, (n, q, a, b) => seen ||= b === '$'); return seen; };
  const own = M('δ(s, ⊔) = (t, $), δ(t, $) = (t, $)'), more = { ...TOYS, own, ownThenStop: M('δ(s, ⊔) = (t, $), δ(t, $) = (h, $)'), needs$: M('δ(s, ⊔) = (q, →), δ(q, $) = (h, $), δ(q, a) = (q, a), δ(q, b) = (q, b), δ(q, ⊔) = (q, ⊔)') };
  for (const [name, m0] of Object.entries(more)) { const m = table(m0.moves, m0.start, m0.halts); for (const w of ['', 'a', 'b', 'ab', '$', 'a$', '$b']) { const M$ = total({ ...m, symbols: [...m.symbols, '$'] }); ok(writes(dollar(M$, w)) === halts(M$, w), `M = ${name}, w = ${show(w)}`); } }
  fails('3b-10', 0, differ(w => halts(total({ ...own, symbols: ['a', 'b', '$'] }), w), w => writes(dollar(total({ ...own, symbols: ['a', 'b', '$'] }), w, false))));
  const onA = M('δ(s, ⊔) = (q, →), δ(q, a) = (h, $), δ(q, b) = (q, b), δ(q, ⊔) = (q, ⊔)'); fails('3b-10', 1, onA.moves.some(m => m[3] === '$') && !writes(onA) ? '' : null);
}
part('3b-11');
for (const [name, m] of Object.entries(TOYS)) { const { halts: h, steps } = ends(m, ''); ok(Array.from({ length: 60 }, (_, n) => (turing.run(m, '', { limit: n }).end === 'halted') === (h && n >= steps)).every(Boolean), `(α) with M_0 = ${name} it is a ray or nothing`); }
fails('3b-11', 2, halts(TOYS.stay, '') ? null : '');
part('3b-12');
for (const [name, m] of [...Object.entries(TOYS), ...Array.from({ length: 300 }, (_, i) => [`random ${i}`, anyMachine()])]) {
  const spare = total({ ...m, states: [...m.states, 'spare'] }), go = (t, w) => { const r = play(t, w, 300); return `${r.halted} ${r.steps} ${r.q} ${r.head} ${r.tape.join('')}`; };
  ok(spare.states.length === m.states.length + 1 && upTo(AB, 3).every(w => go(m, w) === go(spare, w)), `L_1: ${name} with a state that nothing enters does the same`);
  const line = m.moves.find(([q, a]) => q === m.start && a === BLANK), at1 = upTo(AB, 3).filter(w => { const r = play(m, w, 1); return r.halted && r.steps === 1; });
  ok(at1.length === (m.halts.includes(line[2]) ? 15 : 0), `L_3: ${name}: the first step is the line for s and ⊔, with every word`);
  ok(new Set(m.moves.map(([q, a]) => `${q} ${a}`)).size === m.moves.length, `L_2: ${name}: one line for each state and symbol`);
}
fails('3b-12', 2, halts(TOYS.stay, '') ? null : '');
part('3b-13');
for (let i = 0; i < 300; i++) { const W = upTo(AB, 3), B = new Set(W.filter(() => random() < .5)), τ = new Map(W.map(w => [w, pick(W)])), A = new Set(W.filter(w => B.has(τ.get(w)))); ok(W.every(w => !A.has(w) === !B.has(τ.get(w))), '(β) the same τ for the complements'); }
{ const τ = w => w === 'a' ? 'b' : '', inA = w => w === 'a', inB = w => w === 'b'; ok(upTo(AB, 5).every(w => inA(w) === inB(τ(w))), 'the τ of the first mistake is a reduction'); fails('3b-13', 0, differ(inA, inB)); }
part('3b-14');
fails('3b-14', 0, !lines('').length && !ASKED['3b-14'](() => true) ? '' : null);
part('3b-15');
{ const right = build(P('3b-15').answers.helper.rows, TOYS.stopNow, ''), wrong = build([{ x: 'a', does: 'M' }, { x: ALL, does: 'never' }], TOYS.stopNow, ''); fails('3b-15', 0, differ(x => halts(right, x), x => halts(wrong, x))); }
part('3b-16');
{
  const notA = regex.toNFA(regex.parse('ε ∪ (a ∪ b)*b', AB), AB), { G: g0, made } = P('3b-16').answers.grammars;
  ok(upTo(AB, 6).every(w => automata.accepts(notA, w) === !w.endsWith('a')), 'R is what does not end in a');
  for (const { text, all, g } of GRAMMARS) {
    const l = wordsOf(g, 8); ok((grammar.intersect(g, notA).rules.length === 0) === [...l].every(w => w.endsWith('a')), `(α) ${text}`);
    const g1 = added(g, 'S′ → Sa'), l1 = wordsOf(g1, 7); ok(upTo(AB, 7).filter(w => w.endsWith('a')).every(w => l1.has(w)) === all, `(β) ${text}`); ok(upTo(AB, 6).every(u => l1.has(u + 'a') === l.has(u)) && [...l1].every(w => w.endsWith('a')), `(β) it makes the words ua: ${text}`);
  }
  ok(sameWords(G(made), added(G(g0), 'S′ → Sa'), 7), 'the example is made like all');
  const ba = G('S → Ba, B → b'); fails('3b-16', 0, ba.rules.some(([, r]) => r.at(-1) === 'b') ? [...wordsOf(ba, 6)].find(w => w.endsWith('a')) : null);
  const front = wordsOf(added(G('S → aS | bS | ε'), 'S′ → aS'), 6); fails('3b-16', 1, upTo(AB, 6).find(w => w.endsWith('a') && !front.has(w)));
}
part('3b-17');
{ /* With 50 there are too many words, with 2 to 6 they can all be tried. */
  let some = 0, none = 0;
  for (let i = 0; i < 700; i++) {
    const m = anyMachine();
    for (const t of [2, 3, 4, 5, 6]) {
      const stop = n => upTo(AB, n).filter(w => w.length === n).filter(w => play(m, w, t).halted).length, own = stop(t);
      ok([1, 2, 3].every(d => stop(t + d) === own * 2 ** d), `random ${i}, ${t} steps: longer words are only longer`); own ? some++ : none++;
    }
    const long = 'abbabaabab'; let far = 0; play(m, long, 6, (n, q, a, b, square) => { far = Math.max(far, square - 1 - (n - 1)); return false; }); ok(far <= 0, `random ${i}: in step t it reads at most letter t − 1`);
  }
  ok(some > 100 && none > 100, 'both answers come out');
  const m = total(P('3b-17').answers.machines.onlyEmpty); ok(ends(m, '').steps === 2 && upTo(AB, 7).filter(w => halts(m, w)).length === 1, 'the machine of the first mistake halts only on ε, in 2 steps'); fails('3b-17', 0, upTo(AB, 7).find(w => halts(m, w)));
}
part('3b-18');
{
  const list = upTo(AB, 4).slice(1), quick = (m, w, n) => play(m, w, n).halted, round = m => { for (let i = 1; i <= list.length; i++) if (list.slice(0, i).some(u => quick(m, u, i) && quick(m, u + u, i))) return i; return null; };
  const notA = M('δ(s, ⊔) = (q, →), δ(q, a) = (r, →), δ(q, b) = (h, b), δ(q, ⊔) = (h, ⊔), δ(r, ⊔) = (r, ⊔), δ(r, a) = (h, a), δ(r, b) = (h, b)'), aOrB = M('δ(s, ⊔) = (q, →), δ(q, b) = (h, b), δ(q, a) = (r, →), δ(q, ⊔) = (q, ⊔), δ(r, ⊔) = (h, ⊔), δ(r, a) = (r, a), δ(r, b) = (r, b)');
  for (const [name, m] of [...Object.entries(TOYS), ['all but a', notA], ['a and b…', aOrB]]) {
    const when = list.map((u, j) => halts(m, u) && halts(m, u + u) ? Math.max(j + 1, ends(m, u).steps, ends(m, u + u).steps) : Infinity), best = Math.min(...when);
    ok(round(m) === (best <= list.length ? best : null), `${name}: round ${round(m)}, as the solution says`);
  }
  ok(upTo(AB, 5).every(w => halts(notA, w) === (w !== 'a')) && upTo(AB, 5).every(w => halts(aOrB, w) === (w === 'a' || w[0] === 'b')), 'the two machines of the mistakes');
  fails('3b-18', 0, list.find(u => !halts(notA, u))); fails('3b-18', 1, (u => halts(aOrB, u + u) ? null : u + u)(list.find(u => halts(aOrB, u)))); ok(round(notA) !== null && round(aOrB) !== null, 'both are in L');
}
part('3b-19');
{ /* Whoever says that he semidecides R is wrong about the N that is made from him. */
  const tries = 'function*(u) { const it = load(u)(u + u); for (let i = 0; i < 40; i++) { yield; if (it.next().done) for (;;) yield; } }';
  for (const E of ['function*(u) {}', 'function*(u) { for (;;) yield; }', 'function*(u) { if (u.length % 2) for (;;) yield; }', tries]) {
    const N = `function*(z) { const u = z.slice(0, z.length / 2); if (z !== u + u || !u.startsWith("function*")) for (;;) yield; yield* (${E})(u); }`;
    ok(finishes(load(N)(N + N)).done === finishes(load(E)(N)).done, `N on its double does what E does on N: ${E.slice(0, 40)}`);
    ok(!finishes(load(N)(N)).done && !finishes(load(N)('abab')).done, 'on anything else it runs for ever');
  }
}
part('3b-20'); fails('3b-20', 0, !lines('').length && automata.isEmpty(regex.toNFA(regex.parse('∅', AB), AB)) ? '' : null);
part('3b-21');
{
  const swapped = [{ x: 'ba', does: 'yes' }, { x: 'ab', does: 'M' }, { x: ALL, does: 'never' }], cases = [TOYS.stopNow, TOYS.stay].map(m => { const N = build(swapped, m, ''); return x => halts(N, x); });
  ok(cases.every(has => !ASKED['3b-21'](has)), 'with ab and ba swapped it is outside both times'); fails('3b-21', 1, upTo(AB, 4).find(x => cases.every(has => has(x)))); fails('3b-21', 2, !lines('').length && !ASKED['3b-21'](() => false) ? '' : null);
}
part('3b-22'); fails('3b-22', 0, differ(carried(P('3b-22').answers.helper, { m: TOYS.stay, w: '' }), () => false));
part('3b-23');
{
  const twice = [TOYS.stopNow, TOYS.stay].map(m => { const N = build([{ x: ALL, does: 'M' }], m, ''); return upTo(AB, 3).find(x => halts(N, x) === halts(N, x)); }); ok(twice[0] === twice[1], 'M_w twice: no word is ever taken by exactly one'); fails('3b-23', 0, twice[0]);
  ok(!halts(total(P('3b-23').answers.machines.K), ''), 'K accepts nothing'); fails('3b-23', 1, !lines('').length && upTo(AB, 4).every(x => halts(TOYS.stopNow, x) !== halts(TOYS.stay, x)) ? '' : null);
}
part('3b-24'); { const N = build([{ x: ALL, does: 'M' }], TOYS.stay, ''); fails('3b-24', 0, upTo(AB, 3).find(x => !halts(N, x))); }
part('3b-25');
{
  /** Every state twice, for even and odd, and one step more when the last one would make them even. */
  const odd = p => { const moves = []; for (const [q, a, t, b] of p.moves) for (const i of [0, 1]) moves.push([`${q}|${i}`, a, p.halts.includes(t) ? i ? 'e' : 'h!' : `${t}|${1 - i}`, b]); for (const a of [BLANK, ...p.symbols]) moves.push(['e', a, 'h!', a]); return table([...moves, ['e', EDGE, 'h!', GO]], `${p.start}|0`, ['h!']); };
  for (const p of PAIRS) { const plain = ends(writer(p.m, p.w), ''), r = ends(odd(writer(p.m, p.w)), ''); ok(r.halts === p.halts && (!r.halts || r.steps % 2 === 1 && r.steps - plain.steps === (plain.steps % 2 ? 0 : 1)), `M = ${p.name}, w = ${show(p.w)}: ${r.steps} steps`); }
  ok(PAIRS.some(p => p.halts && ends(writer(p.m, p.w), '').steps % 2 === 0), 'without the change some come out even');
  const once = total(P('3b-25').answers.machines.once), first = differ(w => halts(once, w), w => ends(writer(once, w), '').steps % 2 === 1); ok(ends(writer(once, 'aa'), '').steps === 8, '7 and 1 make 8'); fails('3b-25', 0, first); fails('3b-25', 1, first);
}
part('3b-26');
{
  /** The algorithm of the solution. It says why it stopped: the number in the brackets. */
  const decide = (m, w) => { const k = m.states.length, last = w.length + 1, seen = new Set(); let why = 2; const r = play(m, w, 1e4, (n, q, a, b, square) => { if (square === last + k + 1) return why = 4; if (seen.has(`${q} ${square}`)) return why = 3; seen.add(`${q} ${square}`); return b !== GO && b !== BACK && b !== a && (why = 1); }); return { yes: why === 1, why, steps: r.steps }; };
  const met = [0, 0, 0, 0, 0], changed = (m, w, limit) => { let n = null; play(m, w, limit, (step, q, a, b) => b !== GO && b !== BACK && b !== a && (n = step)); return n; };
  /* Machines that write little, so that every way of ending comes up. */
  for (let i = 0; i < 2500; i++) { const m = anyMachine(['s', 'q', 'r'], [GO, GO, GO, BACK, BACK, pick(['a', 'b', BLANK])]); for (const w of ['', 'a', 'ab', 'bba']) { const d = decide(m, w), k = m.states.length; met[d.why]++; ok(d.yes === (changed(m, w, 400) !== null), `random ${i} on ${show(w)}: (${d.why})`); ok(d.steps <= k * (w.length + k + 2), `random ${i} on ${show(w)}: it stops in time`); } }
  ok(met.slice(1).every(n => n > 60), `all four ways of ending were met: ${met.slice(1)}`);
  const { late, right } = P('3b-26').answers.machines, m = total(late), r = total(right), k = late.states.length;
  ok(k === 4 && changed(m, 'aa', 50) === 7, 'it writes in step 7, with 4 states'); fails('3b-26', 0, differ(w => changed(m, w, 100) !== null, w => changed(m, w, w.length + k) !== null));
  { const seen = new Set(); let twice = false; play(r, '', 500, (n, q, a, b, square) => { twice ||= seen.has(`${q} ${square}`); seen.add(`${q} ${square}`); return false; }); fails('3b-26', 1, twice ? null : ''); }
}
part('3b-27');
{
  const stepped = (m, w, limit, enough = Infinity) => { const seen = new Set([1]); const r = play(m, w, limit, (n, q, a, b, square) => { seen.add(square); return seen.size > enough; }); seen.add(r.head); return { size: seen.size, halted: r.halted }; };
  /* (α) with 3 squares in place of 100: B = k · 4 · s⁴ steps are enough to know. */
  let yes = 0, no = 0, cycles = 0;
  for (let i = 0; i < 500; i++) { const m = anyMachine(['s', 'q'], ['a', 'b', BLANK, GO, BACK]), k = m.states.length, s = 4, B = k * 4 * s ** 4; for (const w of ['', 'a', 'ba']) { const r = stepped(m, w, B, 3), later = stepped(m, w, 4 * B, 3); ok((r.size > 3) === (later.size > 3), `random ${i} on ${show(w)}`); r.size > 3 ? yes++ : r.halted ? no++ : cycles++; } }
  ok(yes > 50 && no > 50 && cycles > 50, `all three ways of ending: ${yes}, ${no}, ${cycles}`);
  /** (β) After each step of M one more square gets a sign. A square holds the symbol of M, whether it has the sign, and whether the head of M is there. */
  const spread = m => {
    const all = [BLANK, ...m.symbols], sign = (c, mark, here) => mark || here ? String.fromCodePoint(0xE000 + 4 * all.indexOf(c) + mark + 2 * here) : c, moves = [], add = (...x) => moves.push(x), end = p => m.halts.includes(p);
    for (const [q, a, p, b] of m.moves) if (!end(q)) {
      if (a === EDGE) { add(`q:${q}`, EDGE, end(p) ? 'h!' : `A:${p}`, GO); add(`E:${q}`, EDGE, end(p) ? 'h!' : `A:${p}`, GO); continue; }
      for (const k of [0, 1]) add(`q:${q}`, sign(a, k, 0), end(p) ? 'h!' : `A:${p}`, b === GO || b === BACK ? b : sign(b, k, 0));
    }
    for (const p of m.states) if (!end(p)) {
      add(`A:${p}`, EDGE, `F:${p}`, GO);                                                        /* M stands on ▷, where no sign fits: the state remembers it */
      for (const c of all) {
        for (const k of [0, 1]) { add(`A:${p}`, sign(c, k, 0), `S:${p}`, sign(c, k, 1)); add(`B:${p}`, sign(c, k, 0), `B:${p}`, BACK); add(`B:${p}`, sign(c, k, 1), `q:${p}`, sign(c, k, 0)); add(`E:${p}`, sign(c, k, 0), `E:${p}`, BACK); }
        add(`S:${p}`, sign(c, 0, 1), `B:${p}`, sign(c, 1, 1)); add(`S:${p}`, sign(c, 1, 1), `T:${p}`, GO);
        add(`T:${p}`, sign(c, 1, 0), `T:${p}`, GO); add(`T:${p}`, sign(c, 0, 0), `B:${p}`, sign(c, 1, 0));
        add(`F:${p}`, sign(c, 1, 0), `F:${p}`, GO); add(`F:${p}`, sign(c, 0, 0), `E:${p}`, sign(c, 1, 0));
      }
    }
    return table(moves, `q:${m.start}`, ['h!']);
  };
  for (const { name, m, w, halts: h } of PAIRS) {
    const N = spread(m), short = stepped(N, w, 3000), long = stepped(N, w, 30000);
    ok(long.halted === h, `(β) ${name} on ${show(w)}: N halts exactly when M does`); if (!h) ok(long.size > short.size + 20 && short.size > 20, `(β) ${name} on ${show(w)}: it spreads for ever: ${short.size}, ${long.size}`);
    /* It does what M does, and has a sign for each step. */
    const steps = [], own = []; let marks = 0; play(m, w, 40, (n, q, a) => { own.push(`${q} ${a}`); return false; });
    play(N, w, 6000, (n, q, a, b) => { if (a.codePointAt(0) < 0xE000 && b.codePointAt(0) >= 0xE000 && (b.codePointAt(0) - 0xE000) % 4 === 1 || (a.codePointAt(0) >= 0xE000 && (a.codePointAt(0) - 0xE000) % 4 === 2 && (b.codePointAt(0) - 0xE000) % 4 === 3)) marks++; if (/^[qE]:/.test(q) && (q[0] === 'q' || a === EDGE)) { const c = a.codePointAt(0) >= 0xE000 ? [BLANK, ...m.symbols][Math.floor((a.codePointAt(0) - 0xE000) / 4)] : a; if (steps.length !== marks) steps.push('a sign is missing'); steps.push(`${q.slice(2)} ${c}`); } return steps.length >= 40; });
    ok(steps.length >= Math.min(own.length, 15) && steps.every((x, i) => x === own[i]), `(β) ${name} on ${show(w)}: the same steps as M, and as many signs`);
  }
  const { stay, slowRight } = P('3b-27').answers.machines, s = total(stay), r = total(slowRight);
  fails('3b-27', 0, !halts(s, '') && stepped(s, '', 1000).size === 1 ? '' : null); ok(stepped(r, '', 100).size === 51 && stepped(r, '', 1000).size > 100, '51 squares in 100 steps, and more than 100 later'); fails('3b-27', 1, stepped(r, '', 100).size <= 100 && stepped(r, '', 1000).size > 100 ? '' : null);
}
part('3b-28');
{
  const { G: g0, made, without } = P('3b-28').answers.grammars, ours = 'S′ → S | A_9, A_9 → aA_9 | bA_9 | ε', less = 'S′ → S, A_9 → aA_9 | bA_9 | ε', none = 'S′ → S | A_9, A_9 → aA_9 | bA_9';
  for (const { text, all, g } of GRAMMARS) { const w1 = wordsOf(added(g, ours), 6), w2 = wordsOf(added(g, less), 6), l = wordsOf(g, 6); ok(w1.size === upTo(AB, 6).length, `with the rule everything: ${text}`); ok(w2.size === l.size && [...l].every(w => w2.has(w)), `without it only L(G): ${text}`); ok((w1.size === w2.size) === all, `it is superfluous exactly when G makes everything: ${text}`); }
  ok(sameWords(G(made), added(G(g0), ours), 6) && sameWords(G(without), added(G(g0), less), 6), 'the example is made like all');
  const drop = (g, a, r) => ({ ...g, rules: g.rules.filter(([x, y]) => !(x === a && y.join('') === r)) }), aa = G('S → aS | a | aa'); ok(sameWords(aa, drop(aa, 'S', 'aa'), 9) && !sameWords(aa, drop(aa, 'S', 'a'), 9) && !sameWords(aa, drop(aa, 'S', 'aS'), 9), 'the example of the text: only S → aa is superfluous');
  const ab = G('S → a | A, A → b'), rest = wordsOf(drop(ab, 'S', 'A'), 5); fails('3b-28', 0, rest.size ? [...wordsOf(ab, 5)].find(w => !rest.has(w)) : null);
  const lame = wordsOf(added(G(g0), none), 5); fails('3b-28', 1, upTo(AB, 5).find(w => !lame.has(w))); ok(GRAMMARS.every(({ g }) => sameWords(added(g, none), added(g, 'S′ → S'), 5)), 'without A → ε the rule never does anything');
  fails('3b-28', 2, upTo(AB, 5).find(w => aa.rules.some(([x, y]) => x === 'S' && y.join('') === w && w === 'aa')) ?? null);
}
part('3b-29');
{
  const SIGNED = [...AB, '#'], has$ = regex.toNFA(regex.parse('(a ∪ b ∪ #)*#(a ∪ b ∪ #)*', SIGNED), SIGNED), marked = (g, A) => ({ ...g, rules: [...g.rules, [A, ['#', A]]] }), algorithm = (g, A) => grammar.intersect(marked(g, A), has$).rules.length > 0;
  /** The other road of `think`: nonterminals that end, rules with only such ones, and a road from S to A. */
  const road = (g, A) => { const v = new Set(grammar.variables(g)), ends = new Set(); for (let more = true; more;) { more = false; for (const [x, r] of g.rules) if (!ends.has(x) && r.every(s => !v.has(s) || ends.has(s))) { ends.add(x); more = true; } } if (!ends.has(g.start)) return false; const seen = new Set([g.start]); for (const x of seen) for (const [y, r] of g.rules) if (x === y && r.every(s => !v.has(s) || ends.has(s))) for (const s of r) if (v.has(s)) seen.add(s); return seen.has(A); };
  const { yes, no, marked: shown } = P('3b-29').answers.grammars; ok(algorithm(G(yes), 'A') && !algorithm(G(no), 'A'), 'the two examples of the text'); ok(sameWords(G(shown), marked(G(yes), 'A'), 6, SIGNED), 'the marked example');
  let on = 0, off = 0;
  const names = ['S', 'A', 'B', 'C'], anyGrammar = () => ({ start: 'S', rules: names.flatMap(x => Array.from({ length: 1 + Math.floor(random() * 2) }, () => [x, Array.from({ length: Math.floor(random() * 4) }, () => random() < .5 ? pick(AB) : pick(names))])) });
  for (const g of [...GRAMMARS.map(x => x.g), ...Array.from({ length: 600 }, anyGrammar)]) for (const A of grammar.variables(g)) { const a = algorithm(g, A); ok(a === road(g, A), `${grammar.print(g).replace(/\n/g, ', ')}: ${A}`); a ? on++ : off++; }
  ok(on > 200 && off > 200, 'both answers come out');
  for (const { text, g } of GRAMMARS) for (const A of grammar.variables(g)) { const l = wordsOf(g, 6), l1 = wordsOf(marked(g, A), 5, SIGNED); ok([...l1].every(w => l.has(w.replaceAll('#', ''))) && [...l].filter(w => w.length < 6).every(w => l1.has(w)), `without the signs they are words of G: ${text}, ${A}`); }
  const g = G(no); ok(!road(g, 'A') && g.rules.some(([x, r]) => x === 'S' && r.includes('A')), 'a road that does not count: B never ends'); fails('3b-29', 0, [...wordsOf(g, 6)][0]); ok(wordsOf(g, 8).size === 1, 'its only word');
}
part('3b-30');
{
  const FIVE = ['a', 'b', 'c', 'd', '#'], ours = 'S′ → E_9#T_9 | D_9#S, E_9 → cE_9d | ε, D_9 → cD_9 | dD_9 | ε, T_9 → aT_9 | bT_9 | ε', even = x => /^c*d*$/.test(x) && count(x, 'c') === count(x, 'd');
  function count(x, l) { return [...x].filter(c => c === l).length; }
  for (const { text, all, g } of GRAMMARS) {
    const g1 = added(g, ours), l = wordsOf(g, 5), l1 = wordsOf(g1, 5, FIVE), says = w => { const [x, y, z] = w.split('#'); return y !== undefined && z === undefined && /^[cd]*$/.test(x) && /^[ab]*$/.test(y) && (even(x) || l.has(y)); };
    ok(upTo(FIVE, 5).every(w => l1.has(w) === says(w)), `L′ has a grammar: ${text}`);
    if (all) ok(upTo(FIVE, 5).every(w => l1.has(w) === /^[cd]*#[ab]*$/.test(w)), `all is covered, and L′ is regular: ${text}`);
    else {
      const w = upTo(AB, 3).find(x => !l.has(x)); let fine = true; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) fine &&= grammar.accepts(g1, 'c'.repeat(i) + 'd'.repeat(j) + '#' + w) === (i === j); ok(fine, `behind ${show(w)} one sees c^nd^n: ${text}`);
      const K = x => x.endsWith('#' + w) && even(x.slice(0, -1 - w.length)); for (const n of [1, 2, 3, 4, 5]) ok(pumping.regular.beats(K, 'c'.repeat(n) + 'd'.repeat(n) + '#' + w, n) === true, `and that is not regular: ${text}, n = ${n}`);
    }
  }
  const { G: g0, made } = P('3b-30').answers.grammars; ok(sameWords(G(made), added(G(g0), ours), 5, FIVE), 'the example is made like all');
  const as = G('S → aSa | a | ε'); ok(!grammar.isRegularGrammar(as) && Array.from({ length: 12 }, (_, n) => grammar.accepts(as, 'a'.repeat(n))).every(Boolean), 'S → aSa | a | ε makes a*, and has not the form of a regular grammar');
}

/* ---------- Nothing left out ---------- */
part('mistakes'); for (const p of PROBLEMS) p.mistakes.forEach((m, i) => ok((m.word !== null) === held.has(`${p.id}/${i}`), `${p.id}, mistake ${i + 1}: ${m.word === null ? 'held although it has no word' : 'nobody has held it'}`));

const all = Object.values(tally).reduce((a, b) => a + b, 0);
if (process.argv.includes('-v')) for (const [name, n] of Object.entries(tally)) console.log(String(n).padStart(7), name);
for (const b of bad.slice(0, 60)) console.log('✗', b);
console.log(bad.length ? `${bad.length} of ${all} do not hold` : `${PROBLEMS.length} problems, ${held.size} wrong answers on their words, ${all} checks: all hold`);
process.exit(bad.length ? 1 : 0);

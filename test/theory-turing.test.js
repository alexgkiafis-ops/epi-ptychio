import test from 'node:test';
import assert from 'node:assert/strict';
import { reverse, upTo } from '../src/theory/words.js';
import * as T from '../src/theory/turing.js';

const same = assert.deepEqual, list = n => Array.from({ length: n }, (_, i) => i);
const freeze = o => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
const machine = (symbols, states, halts, moves) => freeze({ symbols: [...symbols], states: states.split(' '), start: states.split(' ')[0], halts: halts.split(' '), moves: moves.map(t => t.split(' ')) });
/* From any configuration until it halts. */
const from = (m, tape, head, most = 5000) => { let c = { state: m.start, tape, head }; while (most-- && !m.halts.includes(c.state)) c = T.step(m, c); return T.show(c); };

/* Slides 7, page 6: writes ⊔ over every a. Page 7: goes left to a blank. */
const ERASER = machine('a', 'q0 q1 h', 'h', ['q0 a q1 ⊔', 'q0 ⊔ h ⊔', 'q0 ▷ q0 →', 'q1 a q0 a', 'q1 ⊔ q0 →', 'q1 ▷ q1 →']);
const LEFTWARDS = machine('a', 'q0 h', 'h', ['q0 a q0 ←', 'q0 ⊔ h ⊔', 'q0 ▷ q0 →']);

test('the machines of the slides', () => {
  same([T.problems(ERASER), T.problems(LEFTWARDS)], [[], []]);
  assert.equal(from(ERASER, '▷aaa', 1), '(h, ▷⊔⊔⊔⊔̲)');
  assert.equal(from(LEFTWARDS, '▷⊔aaa', 4), '(h, ▷⊔̲aaa)');
  /* «Τι γίνεται αν δεν υπάρχει κανένα κενό τετράγωνο στα αριστερά;» Between ▷ and the first a for ever. */
  assert.equal(from(LEFTWARDS, '▷aaa', 3, 99), '(q0, ▷̲aaa)');
});

test('configurations look as in the slides', () => {
  same(T.begin(ERASER, 'aa'), { state: 'q0', tape: '▷⊔aa', head: 1 });
  assert.equal(T.show(T.begin(ERASER, 'aa')), '(q0, ▷⊔\u0332aa)');
  assert.equal(T.show({ state: 'q', tape: '▷a⊔⊔', head: 1 }), '(q, ▷a̲)');
  assert.equal(T.show({ state: 'q', tape: '▷a', head: 3 }), '(q, ▷a⊔⊔̲)');
  /* Page 10: a blank left behind at the end is not written, a symbol is. */
  const left = machine('a', 'q h', 'h', ['q a h ←', 'q ⊔ h ←']);
  same(T.step(left, { state: 'q', tape: '▷a⊔', head: 2 }), { state: 'h', tape: '▷a', head: 1 });
  same(T.step(left, { state: 'q', tape: '▷aa', head: 2 }), { state: 'h', tape: '▷aa', head: 1 });
  same(T.step(ERASER, { state: 'q1', tape: '▷⊔', head: 1 }), { state: 'q0', tape: '▷⊔⊔', head: 2 });
  same([T.step(ERASER, { state: 'h', tape: '▷a', head: 1 }), T.step(left, { state: 'q', tape: '▷', head: 0 })], [null, null]);
});

test('the word on the tape', () => {
  same(['▷⊔ab', '▷⊔', '▷', '▷⊔⊔a⊔b⊔', '▷ab'].map(tape => T.output({ tape, head: 1 })), ['ab', '', '', 'a⊔b', 'ab']);
  same([['▷⊔ab', 1], ['▷⊔', 1], ['▷⊔ab', 2], ['▷ab', 1], ['▷⊔a⊔b', 1], ['▷⊔ab⊔', 1]].map(([tape, head]) => T.isOutput({ tape, head })), [true, true, false, false, false, true]);
});

test('how a run ends', () => {
  const end = (m, w, o) => { const { end, steps } = T.run(m, w, o); return [end, steps]; };
  same(T.run(ERASER, 'aa'), { end: 'halted', state: 'h', tape: '▷⊔aa', head: 1, steps: 1 });
  same(end(machine('a', 'q h', 'h', ['q ⊔ q →']), 'aa'), ['stuck', 1]);
  assert.equal(end(machine('a', 'q h', 'h', ['q ⊔ q ⊔']), '')[0], 'loop');
  assert.equal(end(machine('a', 'q h', 'h', ['q ⊔ q →', 'q a q →']), 'aaa')[0], 'loop');
  /* Leaves a trail of a⊔ and looks back at it, so it never repeats itself in one place. */
  assert.equal(end(machine('a', 'q r s u v h', 'h', ['q ⊔ r a', 'r a s →', 's ⊔ u ←', 'u a v →', 'v ⊔ q →']), '')[0], 'loop');
  /* Goes back and forth over a word that grows: here only the missing way to a halt makes it certain. */
  const sweep = ['r ⊔ l a', 'r a r →', 'r ▷ r →', 'l a l ←', 'l ⊔ r →', 'l ▷ r →'];
  assert.equal(end(machine('a', 'r l h', 'h', sweep), 'a', { limit: 3000 })[0], 'loop');
  same(end(machine('ab', 'r l h', 'h', [...sweep, 'r b h b', 'l b h b']), 'a', { limit: 3000 }), ['limit', 3000]);
  same(T.run({ symbols: [], states: [], start: null, halts: [], moves: [] }, 'a').end, 'stuck');
});

test('trace', () => {
  const { trace, steps } = T.run(T.build('R_⊔'), 'ab', { trace: true });
  same(trace.map(T.show), ['(q0, ▷⊔̲ab)', '(q1, ▷⊔a̲b)', '(q1, ▷⊔ab̲)', '(q1, ▷⊔ab⊔̲)', '(h, ▷⊔ab⊔̲)']);
  assert.equal(steps, 4);
  const long = machine('ab', 'r l h', 'h', ['r ⊔ l a', 'r a r →', 'l a l ←', 'l ▷ r →', 'r b h b']);
  assert.equal(T.run(long, 'a', { trace: true }).trace.length, 1001);
});

/* δ followed in the plainest way: 'halted' or 'stuck' with the number of steps, or null if neither comes. */
function plain(m, word, most) {
  const tape = ['▷', '⊔', ...word];
  let q = m.start, head = 1;
  for (let n = 0; n <= most; n++) {
    if (q === 'h') return ['halted', n];
    const move = m.moves.find(([p, s]) => p === q && s === (tape[head] ?? '⊔'));
    if (!move) return ['stuck', n];
    q = move[2];
    if (move[3] === '→') head++; else if (move[3] === '←') head--; else { while (tape.length < head) tape.push('⊔'); tape[head] = move[3]; }
  }
  return null;
}

test('random machines: every verdict is true', () => {
  let seed = 7;
  const int = n => { seed = seed * 48271 % 2147483647; return seed % n; }, pick = l => l[int(l.length)], count = { halted: 0, stuck: 0, loop: 0, limit: 0 };
  for (let i = 0; i < 700; i++) {
    const states = [...list(1 + int(4)).map(n => 'q' + n), 'h'], live = states.slice(0, -1);
    const m = freeze({ symbols: ['a', 'b'], states, start: 'q0', halts: ['h'], moves: live.flatMap(q => ['a', 'b', '⊔', '▷'].filter(() => int(12)).map(s => [q, s, pick(int(4) ? live : states), s === '▷' ? '→' : pick(['→', '→', '←', '←', 'a', 'b', '⊔'])])) });
    const word = list(int(5)).map(() => pick(['a', 'b'])).join(''), r = T.run(m, word, { limit: 800, trace: i % 10 === 0 }), sure = plain(m, word, 1600);
    count[r.end]++;
    if (r.end === 'loop') assert.equal(sure, null, JSON.stringify([m, word]));
    else if (r.end !== 'limit') same([r.end, r.steps], sure);
    r.trace?.reduce((c, next) => { same(T.step(m, c), next); return next; });
  }
  assert.ok(count.halted > 50 && count.stuck > 50 && count.loop > 50 && count.limit < 10, JSON.stringify(count));
});

test('problems', () => {
  const m = freeze({ symbols: ['a'], states: ['q', 'h'], start: 's', halts: ['h', 'y'], moves: [['q', 'a', 'z', '→'], ['q', '▷', 'q', '←'], ['q', '⊔', 'q', '▷'], ['h', 'a', 'q', 'a'], ['q', 'c', 'q', 'a'], ['q', 'a', 'q', 'd']] });
  same(T.problems(m).map(({ message, ...rest }) => rest), [{ kind: 'no-start' }, { kind: 'unknown-state', state: 'y' }, { kind: 'unknown-state', move: 0, state: 'z' }, { kind: 'edge', move: 1, state: 'q', symbol: '▷' },
    { kind: 'writes-edge', move: 2, state: 'q', symbol: '⊔' }, { kind: 'from-halt', move: 3, state: 'h' }, { kind: 'unknown-symbol', move: 4, symbol: 'c' }, { kind: 'unknown-symbol', move: 5, symbol: 'd' }, { kind: 'double', move: 5, state: 'q', symbol: 'a' }]);
  same(T.problems(machine('a', 'q h', 'h', ['q a h a', 'q ▷ q →'])).map(p => [p.kind, p.state, p.symbol]), [['missing', 'q', '⊔']]);
  assert.ok(T.problems(m).every(p => /[α-ω]/.test(p.message)));
  /* Of two moves the first is made. */
  const two = machine('a', 'q h g', 'h g', ['q ⊔ h ⊔', 'q ⊔ g ⊔']);
  same([T.run(two, '').state, T.step(two, T.begin(two, '')).state], ['h', 'h']);
  /* On ▷ an illegal move is not made. */
  assert.equal(T.step(m, { state: 'q', tape: '▷', head: 0 }), null);
});

test('a move still being filled in is not made, and is reported once', () => {
  const move = ['q', '⊔', 'h', '→'], kinds = ['unknown-state', 'unknown-symbol', 'unknown-state', 'unknown-symbol'];
  for (const empty of [null, undefined]) kinds.forEach((kind, i) => {
    const m = freeze({ symbols: [], states: ['q', 'h'], start: 'q', halts: ['h'], moves: [move.with(i, empty), move.with(i, empty)] }), found = T.problems(m).filter(p => p.kind !== 'missing' && p.kind !== 'double');
    same(found.map(p => [p.kind, p.move]), [[kind, 0], [kind, 1]]); assert.match(found[0].message, /^Η κίνηση 1 δεν λέει /);
    assert.ok(T.problems(m).every(p => !/null|undefined/.test(p.message)));
    same([T.run(m, '').end, T.step(m, T.begin(m, ''))], ['stuck', null]);
  });
});

test('a diagram typed on a Greek keyboard', () => {
  const pairs = [['R —α→ yes', 'R —a→ yes'], ['αβ', 'ab'], ['Ρ', 'R'], ['ΡΛα', 'RLa'], ['Ρ_⊔²Λ_{≠α,β}', 'R_⊔²L_{≠a,b}'], ['ρ1: R —χ≠⊔→ ⊔RχL → @ρ1', 'k: R —x≠⊔→ ⊔RxL → @k'], ['R —ᾱ→ nο', 'R —ā→ no'], ['Α: R —ᾱ→ @A', 'A: R —ā→ @A'], ['ΧΥΖ', 'XYZ']];
  for (const [greek, clean] of pairs) same(T.build(greek), T.build(clean), greek);
  assert.equal(T.run(T.build('R —α→ yes'), 'a').state, 'yes');
  assert.equal(T.show(T.run(T.build('Ρ'), 'ab')), '(h, ▷⊔a̲b)');
  /* A symbol of the alphabet is itself first, and Ρ is P where there is a P. A letter that looks like no other stays. */
  same([T.build('αa', ['α']).symbols, T.build('R —ᾱ→ yes', ['α']).symbols, T.build('Ρ', ['P']), T.build('PΡ'), T.build('Λ', ['Λ']).symbols, T.build('σδ').symbols], [['α', 'a'], ['α'], T.build('P', ['P']), T.build('PP'), ['Λ'], ['a', 'b', 'σ', 'δ']]);
  /* What it says shows the name as it was typed. */
  const says = text => { try { T.build(text); } catch (e) { return [e.kind, e.at, e.message.match(/«(.*)»/)[1]]; } };
  same([says('R → @βρόχος'), says('βρόχος: R\nβρόχος: L')], [['name', 4, 'βρόχος'], ['name', 10, 'βρόχος']]);
});

test('a symbol that JS keeps in two places is one symbol', () => {
  const birds = ['a', '🐦'], m = machine(birds, 'q h', 'h', ['q ⊔ q →', 'q 🐦 q →', 'q a h 🐦', 'q ▷ q →']);
  same(T.problems(m), []);
  const { trace, ...end } = T.run(m, '🐦a', { trace: true });
  same(end, { end: 'halted', state: 'h', tape: '▷⊔🐦🐦', head: 3, steps: 3 });
  same(trace.map(T.show), ['(q, ▷⊔\u0332🐦a)', '(q, ▷⊔🐦\u0332a)', '(q, ▷⊔🐦a\u0332)', '(h, ▷⊔🐦🐦\u0332)']);
  trace.reduce((c, next) => { same(T.step(m, c), next); return next; });
  same([T.show({ state: 'q', tape: '▷🐦', head: 3 }), T.show({ state: 'q', tape: '▷🐦⊔⊔', head: 1 })], ['(q, ▷🐦⊔⊔\u0332)', '(q, ▷🐦\u0332)']);
  same([T.isOutput({ tape: '▷⊔🐦', head: 1 }), T.output({ tape: '▷⊔🐦', head: 1 })], [true, '🐦']);
  /* A diagram does with 🐦 what it does with b. */
  const swap = o => JSON.parse(JSON.stringify(o).replaceAll('"b"', '"🐦"'));
  for (const text of ['Rb', 'b', 'R —b→ L', 'R —a,b→ L', 'R —≠b→ L', 'R —b\u0304→ L', 'R_b', 'R_{a,b}L', 'R_a,bL', 'R_≠a,b', 'R_b\u0304', 'Rb²L', 'R —x≠⊔→ xLbRx'])
    same(T.build(text.replaceAll('b', '🐦'), birds), swap(T.build(text)), text);
  same(T.build('R🐦').symbols, ['a', 'b', '🐦']);
});

test('what cannot be a symbol', () => {
  const said = symbols => T.problems({ symbols, states: ['h'], start: 'h', halts: ['h'], moves: [] }).map(({ message, ...rest }) => { assert.match(message, /[α-ω]{3}/); assert.doesNotMatch(message, /null|undefined/); return rest; });
  same([['→'], ['a', '←'], ['ab'], ['🇬🇷'], [null], [''], ['a', '🐦', '⊔', '▷']].map(said), [...['→', '←', 'ab', '🇬🇷'].map(symbol => [{ kind: 'unknown-symbol', symbol }]), [{ kind: 'unknown-symbol' }], [{ kind: 'unknown-symbol' }], []]);
  /* A move that reads one is never taken. */
  const m = machine(['→'], 'q h', 'h', ['q → h →', 'q ⊔ q →', 'q ▷ q →']);
  same([T.run(m, '→').end, T.problems(m).map(p => [p.kind, p.move])], ['stuck', [['unknown-symbol', undefined], ['unknown-symbol', 0]]]);
  same(T.problems(T.build('R', ['a', 'bc', null])).map(p => p.kind), ['unknown-symbol', 'unknown-symbol']);
});

test('text pasted with invisible characters', () => {
  for (const c of ['\u200b', '\u200c', '\u200d', '\u00ad', '\u2060', '\u200e', '\ufe0e', '\ufe0f', '\ufeff', '\u0000']) {
    for (const text of ['Ra', 'R_⊔²L', 'R —a→ yes', 'k: R —x≠⊔→ ⊔RxL → @k', 'R¹²']) same(T.build([c, ...text, c].join(c)), T.build(text), JSON.stringify(c + text));
    /* The place of a mistake is the place in the text as it was given. */
    assert.throws(() => T.build(`${c}R${c}(`), { kind: 'piece', at: 3 });
    assert.throws(() => T.build(`R${c}→${c}`), { kind: 'arrow', at: 4 });
    assert.throws(() => T.build(c), { kind: 'empty' });
  }
  for (const nothing of [null, undefined]) assert.throws(() => T.build(nothing), { name: 'BuildError', kind: 'empty', at: 0 });
});

test('yes and no as a phone writes them', () => {
  for (const [typed, clean] of [['R —a→ Yes', 'R —a→ yes'], ['R —a→ YES', 'R —a→ yes'], ['R → No', 'R → no'], ['R → ΝΟ', 'R → no'], ['yes: R → Yes', 'yes: R → yes']]) same(T.build(typed), T.build(clean), typed);
  same(T.build('R —a→ Y').symbols, ['a', 'b', 'Y']);
});

test('every arrow to the right and every dash, and no arrow as a letter', () => {
  const plain = T.build('R → R'), when = T.build('R —a→ R'), error = (text, symbols) => { try { T.build(text, symbols); } catch (e) { return [e.kind, e.at]; } };
  for (const arrow of ['->', '=>', '−→', '⟶', '⇒', '⟹', '↦', '➝', '➔', '➡', '➡️', '—⟶', '−−>']) same(T.build(`R ${arrow} R`), plain, arrow);
  for (const [a, b] of [['−', '→'], ['−', '−→'], ['—', '⟶'], ['–', '⇒'], ['─', '─>'], ['‐', '‐>']]) same(T.build(`R ${a}a${b} R`), when, a + b);
  same(['R ← L', 'R ⇐ L', 'R ↓ L', 'R 🡒 L', 'R − L', 'ab ⟵'].map(t => error(t)), [...Array(5).fill(['piece', 2]), ['piece', 3]]);
  same([error('R_⇐'), error('R —⇐→ L')], [['condition', 1], ['condition', 2]]);
  /* Unless the alphabet has it, like any other sign. Emoji next to the arrows stay letters. */
  same([T.build('R−', ['a', '−']).symbols, T.build('R⇒', ['⇒']).symbols, T.build('R➰⭐', []).symbols], [['a', '−'], ['⇒'], ['➰', '⭐']]);
});

test('a diagram has one start', () => {
  assert.throws(() => T.build('> a: R → yes\n> b: L → no'), { name: 'BuildError', kind: 'start', at: 13 });
  assert.throws(() => T.build('R → @k\n  > k: L\n> @r\nr: a'), { kind: 'start', at: 16 });
  /* The same machine twice is still one start. */
  same(T.build('> s: R —a→ yes\n> @s —b→ no'), T.build('s: R —a→ yes\n@s —b→ no'));
});

test('the answer of a state, however it is typed', () => {
  const says = halts => halts.map(q => T.answer({ symbols: ['a'], states: ['q', ...halts], start: 'q', halts, moves: [['q', '⊔', q, '⊔']] }, 'a'));
  for (const halts of [['yes', 'no'], ['Yes', 'No'], ['YES', 'NO'], ['Y', 'N'], ['ναι', 'όχι'], ['Ναι', 'Όχι'], ['ΝΑΙ', 'ΟΧΙ'], ['nai', 'oxi'], ['yes', 'ΝΟ']]) same(says(halts), ['yes', 'no'], halts.join());
  same([says(['h', 'NO']), says(['h', 'node']), says(['Yes', 'h'])], [[null, 'no'], ['yes', 'yes'], ['yes', 'yes']]);
});

test('the names of machines', () => {
  const clean = T.build('M1: R\nM2: b\n@M1 —a→ @M2');
  for (const [one, two] of [['M_1', 'M_2'], ['M₁', 'M₂'], ['M_{1}', 'M_{2}'], ['M′', "M''"], ['βρόχος_α', 'Τέλος'], ['R_a', 'a_b']]) same(T.build(`${one}: R\n${two}: b\n@${one} —a→ @${two}`), clean, one);
  same([T.build('M_1: R\nM₂: b\n@M₁ —a→ @M2'), T.build('M1 : R\nM2: b\n@ M1 —a→ @ M2'), T.build('M’: R —a→ @M′'), T.build('R_a: R_a → R_a')], [clean, clean, T.build('M: R —a→ @M'), T.build('R_a → R_a')]);
  const error = text => { try { T.build(text); } catch (e) { assert.doesNotMatch(e.message, /Δεν ξέρω μηχανή/); return [e.kind, e.at]; } };
  same(['r: @s\ns: R', 'R@s', '@s: R', '@s R → L', 'r: R → @', 'M 1: R', 'M-1: R', 'M*: R', 'k: m: R', 'M_1: R\nM₁: L', 'R → M_1', 'R → @M_1', 'M_1: R → M_1'].map(error),
    [['name', 3], ['name', 1], ['name', 0], ['name', 0], ['name', 7], ['name', 0], ['name', 0], ['name', 0], ['name', 3], ['name', 7], ['piece', 5], ['name', 4], ['name', 9]]);
  assert.throws(() => T.build('R → @M₁'), /«M₁»/);
  /* A lowered digit is no letter, unless the alphabet has it. */
  same(error('R → M₁'), ['piece', 5]);
  same(T.build('R₁', ['₁']).symbols, ['₁']);
});

test('what would never be done is an error, not left out in silence', () => {
  const error = text => { try { T.build(text); } catch (e) { assert.match(e.message, /@s —b→ no/); return [e.kind, e.at]; } };
  same(['R —a→ yes\nR —b→ no', 'R —a→ yes —b→ no', 'R —a→ yes R', 'R yes no', 's: R —a→ @t\nt: yes\n@t → R', 'L\n> R', 'R\n  L → R'].map(error), [['alone', 10], ['alone', 10], ['alone', 10], ['alone', 6], ['alone', 22], ['alone', 0], ['alone', 4]]);
  const m = T.build('s: R —a→ yes\n@s —b→ no');
  same(['a', 'b', ''].map(w => T.answer(m, w)), ['yes', 'no', null]);
  /* The one it suggests works, and one with a name may still wait for its arrow. */
  let hint; try { T.build('R —a→ yes\nR —b→ no'); } catch (e) { hint = e.message.match(/(s: .*yes), .*(@s .*no)\./); }
  same(T.build(hint[1] + '\n' + hint[2]), m);
  same(T.build('R → L\nk: R —a→ yes'), T.build('R → L'));
});

test('where the head stops when a diagram ends on ▷', () => {
  same(['L', 'LLR', 'L → yes', 'L_≠b', 'L —b→ R', 'L —⊔→ R'].map(t => T.show(T.run(T.build(t), ''))), ['(h, ▷\u0332)', '(h, ▷⊔⊔\u0332)', '(yes, ▷\u0332)', ...Array(3).fill('(h, ▷⊔\u0332)')]);
});

test('simple machines and one after the other', () => {
  const L = T.build('L');
  same(L, { symbols: ['a', 'b'], states: ['q0', 'h'], start: 'q0', halts: ['h'], moves: [['q0', 'a', 'h', '←'], ['q0', 'b', 'h', '←'], ['q0', '⊔', 'h', '←'], ['q0', '▷', 'h', '→']] });
  const on = (text, tape = '▷⊔ab⊔b', head = 1, symbols) => from(T.build(text, symbols), tape, head);
  same(['R', 'RR', 'R^2', 'R²', 'R → R', 'R -> R', 'R⊔L', 'Rb^{2}'].map(t => on(t)), ['(h, ▷⊔a̲b⊔b)', ...Array(5).fill('(h, ▷⊔ab̲⊔b)'), '(h, ▷⊔̲⊔b⊔b)', '(h, ▷⊔b̲b⊔b)']);
  same(['R_⊔', 'R_⊔²', 'R²_⊔', 'R_b'].map(t => on(t)), ['(h, ▷⊔ab⊔̲b)', '(h, ▷⊔ab⊔b⊔̲)', '(h, ▷⊔ab⊔b⊔̲)', '(h, ▷⊔ab̲⊔b)']);
  assert.equal(T.answer(T.build('R_a^2'), 'ab'), 'loop');
  same(['R_⊔̄', 'R_{⊔̄}', 'R_≠⊔', 'R_{≠⊔}', 'R_{!⊔}'].map(t => on(t, '▷⊔⊔⊔b')), Array(5).fill('(h, ▷⊔⊔⊔b̲)'));
  same(['L_⊔', 'L_{b,⊔}', 'L_⊔̄'].map(t => on(t, '▷⊔ab', 3)), ['(h, ▷⊔̲ab)', '(h, ▷⊔̲ab)', '(h, ▷⊔a̲b)']);
  /* On ▷ even a machine that writes goes right. */
  same([on('a', '▷bb', 0), on('L', '▷bb', 0), on('L')], ['(h, ▷b̲b)', '(h, ▷b̲b)', '(h, ▷̲⊔ab⊔b)']);
});

test('the diagrams of the book', () => {
  const copy = T.build('> L_⊔ → loop: R —x≠⊔→ ⊔R_⊔²xL_⊔²x → @loop\n  @loop —⊔→ R_⊔');
  const shift = T.build('loop: L —a≠⊔→ ⊔RaL → @loop\n@loop —⊔→ R_⊔²');
  /* Quiz 28, the drawing that the book gives for moving a word to the right (Figure 4-9). It writes wwᴿ. */
  const twice = T.build('loop: L —a≠⊔→ ⊔R_⊔aL_⊔a → @loop\n@loop —⊔→ R_⊔', ['b', 'c']);
  assert.equal(from(twice, '▷⊔cbb⊔', 5), '(h, ▷⊔cbbbbc⊔̲)');
  for (const m of [copy, shift, twice]) same(T.problems(m), []);
  for (const w of upTo(['a', 'b'], 4)) {
    const at = w.length + 2;
    assert.equal(from(copy, `▷⊔${w}⊔`, at), `(h, ▷⊔${w}⊔${w}⊔̲)`);
    assert.equal(from(shift, `▷⊔${w}⊔`, at), `(h, ▷⊔⊔${w}⊔̲)`);
    assert.equal(from(T.build('loop: L —a≠⊔→ ⊔R_⊔aL_⊔a → @loop\n@loop —⊔→ R_⊔'), `▷⊔${w}⊔`, at), `(h, ▷⊔${w}${reverse(w)}⊔̲)`);
    /* Example 4.2.4: halts exactly when there is an a. */
    assert.equal(T.answer(T.build('r: R —ā→ @r'), w), w.includes('a') ? 'yes' : 'loop');
  }
});

test('a diagram that answers yes and no', () => {
  const same3 = T.build(`
    first: R —X→ @first
    @first —a→ X → second: R —a,Y→ @second
    @second —b→ Y → third: R —b,Z→ @third
    @third —c→ ZL_⊔ → @first
    @first —⊔→ yes
    @first —Y→ rest: R —Y,Z→ @rest
    @rest —⊔→ yes
    @rest —≠Y,Z,⊔→ no
    @first —b,c,Z→ no
    @second —≠a,b,Y→ no
    @third —≠b,c,Z→ no`, []);
  same([...same3.symbols].sort(), ['X', 'Y', 'Z', 'a', 'b', 'c']);
  for (const w of upTo(['a', 'b', 'c'], 6)) { const n = w.length / 3; assert.equal(T.answer(same3, w), Number.isInteger(n) && w === 'a'.repeat(n) + 'b'.repeat(n) + 'c'.repeat(n) ? 'yes' : 'no', w); }
  /* The book's own machine for aⁿbⁿcⁿ (Figure 4-11) uses one mark for all three, and is fooled by abcabc and aabcbc. */
  const book = T.build('r: R —d→ @r\n@r —a→ d → s: R —a,d→ @s\n@s —b→ d → t: R —b,d→ @t\n@t —c→ dL_⊔ → @r\n@r —⊔→ yes\n@r —b,c→ no\n@s —c,⊔→ no\n@t —a,⊔→ no');
  same(['', 'aabbcc', 'aabbc', 'cba', 'abcabc', 'aabcbc'].map(w => T.answer(book, w)), ['yes', 'yes', 'no', 'no', 'yes', 'yes']);
  same(['y', 'n', 'h'].map(q => T.answer({ ...ERASER, states: ['q', 'y', 'n', 'h'], start: q, halts: ['y', 'n', 'h'] }, '')), ['yes', 'no', null]);
});

test('names keep their value only where it is needed', () => {
  assert.equal(from(T.build('R —x≠⊔→ R —y≠⊔→ yLx'), '▷⊔ab', 1), '(h, ▷⊔a̲b)');
  assert.equal(from(T.build('R —x≠⊔→ R —y≠⊔→ xLy'), '▷⊔ab', 1), '(h, ▷⊔b̲a)');
  assert.equal(T.build('r: R —x≠⊔→ @r').states.length, 3);
  /* x may be ▷ when nobody writes it. */
  assert.equal(from(T.build('L —x≠⊔→ R²'), '▷⊔ab', 1), '(h, ▷⊔a̲b)');
  assert.equal(from(T.build('L —x≠⊔→ Rx'), '▷⊔ab', 1), '(h, ▷⊔̲ab)');
});

test('powers', () => {
  const steps = text => T.run(T.build(text), 'ab').head - 1;
  same(['R¹²', 'R^12', 'R⁴', 'R²⁰', 'R²^3', 'R^5^5', 'R^20^2', 'R^2^20', 'R_⊔¹²'].map(steps), [12, 12, 4, 20, 6, 25, 40, 40, 14]);
  const error = (text, symbols) => { try { T.build(text, symbols); } catch (e) { return [e.kind, e.at]; } };
  same(['R²³', 'R⁰', 'aR^21', 'R^5^21', 'aR^20^20^20^20^20^20^20', 'R ²'].map(t => error(t)), [['power', 1], ['power', 1], ['power', 2], ['power', 3], ['big', 1], ['piece', 2]]);
  assert.equal(T.run(T.build('R²', ['²']), '').tape, '▷⊔²');
});

test('an arrow for any symbol, as in slide 13 of 7', () => {
  const plain = T.build('R → R');
  for (const any of ['∀a∈Σ', '∀α ∈ Σ', '∀', 'Σ', '∑']) same(T.build(`R —${any}→ R`), plain, any);
  same(T.build('R —∀a∈Σ→ a'), T.build('Ra'));
  /* A sign is never a new letter, but it may be one of the alphabet. */
  const error = text => { try { T.build(text); } catch (e) { return [e.kind, e.at]; } };
  same(['R —ε→ L', 'R —a,Σ→ L', 'R —≠Σ→ L', 'R —Σ≠a→ L', 'R —x∈Σ→ L', 'R_ε', 'Rε', 'RΣ', 'R∀'].map(error), [...Array(5).fill(['condition', 2]), ['condition', 1], ...Array(3).fill(['piece', 1])]);
  same([T.run(T.build('R —Σ→ yes', ['a', 'Σ']), 'a').state, T.run(T.build('R —Σ→ yes', ['a', 'Σ']), 'Σ').state, T.build('ε', ['ε']).symbols], ['h', 'yes', ['ε']]);
});

test('R_ with many symbols, also as its own message writes them', () => {
  for (const [free, group] of [['R_a,b', 'R_{a,b}'], ['L_≠a,b', 'L_{≠a,b}'], ['R_a,⊔²L', 'R_{a,⊔}²L'], ['Ρ_α,β', 'R_{a, b}']]) same(T.build(free), T.build(group), free);
  for (const text of ['R_', 'L_']) try { T.build(text); assert.fail(); } catch (e) { for (const what of e.message.match(/όπως (\S+) ή (\S+)\./).slice(1)) T.build(text + what); }
  /* A comma between machines is a mistake, not a longer list. */
  for (const text of ['R_a,R', 'R_a,L_b', 'R_a, b', 'R_a,']) assert.throws(() => T.build(text), { kind: 'piece', at: 3 }, text);
});

test('the name of a machine without its @', () => {
  const error = text => { try { return T.build(text) && null; } catch (e) { return [e.kind, e.at, e.message.match(/Εννοείς @(.*);/)?.[1]]; } };
  same(['start: R —a→ loop\nloop: R —b→ yes', 'loop: R → m: loop', 'k: R —a→ k', 'ab: R → ab', 'βρόχος: R → βρόχος', 'R → τέλος\n> τέλος: L'].map(error),
    [['name', 13, 'loop'], ['name', 13, 'loop'], ['name', 9, 'k'], ['name', 8, 'ab'], ['name', 12, 'βρόχος'], ['name', 4, 'τέλος']]);
  /* These are machines, whatever else has their name. */
  same(['a: R —b→ a', 'Ra: Ra → Ra', 'RL: R → RL', 'yes: R → yes', 'X: R —X→ X', 'x: R —x≠⊔→ x'].map(error), Array(6).fill(null));
});

test('what a player gets wrong in a diagram', () => {
  const error = text => { try { T.build(text); } catch (e) { assert.equal(e.name, 'BuildError'); assert.match(e.message, /[α-ω]/); return [e.kind, e.at]; } return 'fine'; };
  same(['', ' \n ', 'R →', '→ R', 'R\n—a→ L', 'Ra▷', 'R(', 'R⊔̄', 'k:', 'R -> @k', '@k', 'k: R\nk: L', 'R —ab→ L', 'R —a,→ L', 'R —x≠→ L', 'R_', 'R_{ab}', 'R^0', 'R^', 'R_⊔^21', 'k: R —a→ L\n@k —≠⊔→ R', 'k: Rx —x≠⊔→ @k', 'R —a→ L'].map(error), [
    ['empty', 0], ['empty', 0], ['arrow', 3], ['arrow', 0], ['arrow', 2], ['piece', 2], ['piece', 1], ['piece', 1], ['piece', 0], ['name', 5], ['name', 0], ['name', 5], ['condition', 2], ['condition', 2], ['condition', 2],
    ['condition', 1], ['condition', 1], ['power', 1], ['power', 1], ['power', 3], ['double', 14], ['value', 4], 'fine']);
  same(error('R' + list(5).map(i => ` —${'xyzwv'[i]}≠⊔→ R^20`).join('') + 'xyzwv')[0], 'big');
});

/* The head of the crane (src/courses/k25/mountain/check.js) against the slow way: every board of the first step and many thousands of the other two. Each plan is carried out here once more, stone by
   stone, and whatever Δέσπω says by the name of its row has to be true of what stands there then. The words themselves: docs/script-mountain.md. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ROWS, STAGES, judge, rope, stairs } from '../src/courses/k25/mountain/check.js';
import { accepts, isEmpty, words } from '../src/theory/grammar.js';
import { LANGUAGES } from '../src/theory/languages.js';
import { accepts as reads, parse } from '../src/theory/regex.js';

/* MORE=20 node --test test/mountain-check.test.js: twenty times as many, and others */
const MORE = Number(process.env.MORE) || 1;

/* ---------- Boards ---------- */
/** Every row of up to n signs. */
const all = (signs, n) => { let last = [[]]; const out = [[]]; for (let i = 0; i < n; i++) { last = last.flatMap(b => signs.map(s => [...b, s])); out.push(...last); } return out; };
const X = 'X → aXb | D, D → dD | ε';
/** 'S → aSb | ε, D → dD | _' as slab.rules() gives it. _: nothing there yet. */
const board = text => text.split(',').flatMap(t => { const [sign, sides] = t.split('→').map(t => t.trim()); return sides.split('|').map(t => ({ sign, body: t.trim() === '_' ? null : [...t.trim()].filter(s => s !== 'ε') })); });
const show = rules => rules.map(r => `${r.sign} → ${r.body ? r.body.join('') || 'ε' : '_'}`).join(', '), grammar = (rules, start = 'S') => ({ start, rules: rules.map(r => [r.sign, r.body]) });
let seed = MORE; const dice = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; }, pick = list => list[dice(list.length)], some = (signs, n) => Array.from({ length: dice(n + 1) }, () => pick(signs));

/* ---------- The words, letter by letter ---------- */
const count = (w, c) => [...w].filter(x => x === c).length, inOrder = (w, order) => [...w].every((c, i) => order.includes(c) && (!i || order.indexOf(w[i - 1]) <= order.indexOf(c)));
const RIGHT = { pairs: w => inOrder(w, 'ab') && count(w, 'a') === count(w, 'b'), middle: w => inOrder(w, 'adb') && count(w, 'a') === count(w, 'b'), pieces: w => inOrder(w, 'adbc') && count(w, 'b') === count(w, 'a') + count(w, 'c') };

/* ---------- The bridge, once more ---------- */
/** Carries a plan out as the bridge does, and complains about every step that cannot be. What stands then: { near, far: the two openings, a dot where nothing is, hang: the boards }. */
function play(rules, v, name, say) {
  const { places } = STAGES[name], at = Array(places).fill('.'); let hang = [{ sign: 'S', space: [0, places] }], heap = 0;
  assert.ok(v.steps.length > 0 || v.row === 'empty' && v.sign === 'S', `${say}: the crane does nothing`); assert.ok(v.steps.length <= 22, `${say}: ${v.steps.length} steps`);
  v.steps.forEach((s, i) => {
    const h = hang.findIndex(b => b.sign === s.sign && b.space.join() === s.space.join()), rule = rules[s.line], came = [...s.boards.map(b => [...b.space, b.sign]), ...s.lay.map(l => [l.place, l.place + 1, l.letter])].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    assert.ok(h >= 0, `${say}: step ${i} takes a board away that does not hang there`); assert.equal(rule.sign, s.sign, say);
    for (const l of s.lay) assert.ok(Number.isInteger(l.place) && l.place >= 0 && l.place < places, `${say}: ${l.letter} at ${l.place}`);
    for (const [from, to] of s.boards.map(b => b.space)) assert.ok(from >= 0 && from <= to && to <= places, `${say}: a board over ${from} to ${to}`);
    hang.splice(h, 1, ...s.boards);
    if (s.over) { heap++; assert.deepEqual([...s.lay.map(l => l.letter), ...s.boards.map(b => b.sign)].sort(), rule.body.toSorted(), say); return; }
    assert.equal(heap, 0, `${say}: after more than fits something fits again`);
    assert.equal(came.map(c => c[2]).join(''), rule.body.join(''), `${say}: step ${i} is not what the line says`);
    came.forEach(([from, to], j) => { assert.ok(from >= s.space[0] && to <= s.space[1], `${say}: step ${i} is not where the board was`); if (j) assert.ok(came[j - 1][1] <= from, `${say}: step ${i} hangs a board over another thing`); });
    for (const l of s.lay) { assert.equal(at[l.place], '.', `${say}: two stones at ${l.place}`); at[l.place] = l.letter; }
  });
  assert.ok(heap <= 3, say);
  return { at, near: at.slice(0, 9).join(''), far: at.slice(9).join(''), hang, heap };
}
const letters = t => t.replaceAll('.', '');
/** Nothing in it falls: as many at one foot as at the other, from the edge on, and flat ones only beside them. */
const ARCH = [0, 1, 2, 3, 4].map(n => new RegExp(`^a{${n}}d*\\.*d*b{${n}}$`)), FAR = [0, 1, 2].map(n => new RegExp(`^b{${n}}\\.*c{${n}}$`)), firm = p => ARCH.some(r => r.test(p.near)) && (!p.far || FAR.some(r => r.test(p.far)));

/* ---------- What the rows say ----------
   p: what stands. s: the first step by the line to blame. l, r: the stones of the two feet where that sign builds. o: that opening. fell: the letters of those that fall. can(n): is there a bridge with n
   of what this step is about: pairs, flat stones, pairs of the second arch */
const FALLS = ['noMate', 'beside', 'lean', 'turned', 'copied', 'swapped', 'under'], HOW = { noMate: 'drop', beside: 'air', lean: 'lean', turned: 'turned', copied: 'turned', swapped: 'turned', under: 'drop' };
/** Is this stone in the first half of the space where its board hung? */
const first = (s, x) => x.place + .5 < (s.space[0] + s.space[1]) / 2;
const TRUE = {
  empty: ({ v, rules, p }) => !rules.some(r => r.sign === v.sign && r.body) && p.hang.some(b => b.sign === v.sign) && v.end.how === 'gap',
  noStop: ({ v, rules, p }) => isEmpty(grammar(rules, v.sign)) && rules.some(r => r.sign === v.sign && r.body) && v.end.how === 'pile' && (p.heap === 3 || !v.steps.slice(-3).some(s => s.lay.length)),
  noMate: ({ v, p, l, r, fell, o }) => fell.length > 1 && fell.every(c => c === v.letter) && [l, r].includes(v.letter) && v.end.places.every(i => p.at[o * 2 + (o ? 3 : 8) - i] !== (v.letter === l ? r : l)),
  beside: ({ s, l, r }) => { const at = s.lay.map(x => x.place), own = s.boards[0].space; return s.lay.some(x => x.letter === l) && s.lay.some(x => x.letter === r) && (at.every(i => i < own[0] || own[0] === own[1] && i < own[0]) || at.every(i => i >= own[1])); },
  one: ({ v, p, name, text, can }) => !can(2) && !p.hang.length && (name === 'middle' ? /^aaad\.\.bbb$/.test(p.near) : text === (v.sign === 'Y' ? 'b..c' : 'a.......b')),
  noPair: ({ v, p, text }) => !p.hang.length && !letters(v.sign === 'S' ? p.near + p.far : text),
  lean: ({ v, s, l, r, p }) => { const n = s.lay.filter(x => x.letter === l).length, own = s.space[0] < 9 ? p.near : p.far; return s.lay.length === 3 && (n === 1 || n === 2) && s.lay.every(x => x.letter === (first(s, x) ? l : r)) && v.end.places.length === letters(own).length; },
  turned: ({ s, l, r, fell }) => fell.length > 1 && s.lay.every(x => x.letter === (first(s, x) ? r : l)),
  copied: ({ p, fell }) => p.far.includes('a') && fell.includes('a'),
  swapped: ({ v, p }) => { const b = v.steps[0].boards, y = b.findIndex(b => b.sign === 'Y'); return y >= 0 && b[y].space[1] <= 9 && b.slice(y).some(b => b.sign === 'X') && (/c/.test(p.near) || /a/.test(p.far)); },
  under: ({ p, v, fell }) => (/^[^.]*d+a/.test(p.near) || /bd+[^.]*$/.test(p.near) || v.steps.some((s, i) => s.lay.some(x => x.letter === 'd') && v.steps.slice(i + 1).some(s => s.lay.some(x => x.letter === 'a')))) && fell.some(c => c !== 'd') && v.table === 'middle',
  kept: ({ p }) => p.near === 'aaa...bbb' && !p.hang.length,
  twoByTwo: ({ p, name, can }) => !can(1) && !can(3) && !p.hang.length && ({ pairs: 'aa.....bb', pieces: 'aaadddbbb' }[name] === p.near || name === 'middle' && letters(p.near) === 'aaaddbbb' || name === 'pieces') && (name !== 'pieces' || p.far === 'bbcc'),
  onlyHere: ({ v, name, can }) => v.end.how === 'stands' && !can(name === 'pieces' ? 3 : 5),
  onePiece: ({ p }) => !p.hang.length && (p.near === 'aaadddbbb' && p.far === '....' || p.near === '.........' && p.far === 'bbcc'),
  atLeast: ({ v, rules, name, can }) => { const next = judge(rules.with(v.fix.line, { sign: v.sign, body: v.fix.body }), name); return v.end.how === 'stands' && !can(0) && next.ok && v.line === v.fix.line && v.fix.body.length === 0; },
  other: ({ v, p }) => v.kind === 'missing' || p.heap > 0 || letters(p.near + p.far) === v.word
};

const N = { pairs: n => 'a'.repeat(n) + 'b'.repeat(n), middle: n => `ab${'d'.repeat(n)}`.replace(/b(d*)/, '$1b'), pieces: n => 'b'.repeat(n) + 'c'.repeat(n) };
/** The right words of each step up to seven letters, without the empty one. */
const GOOD = Object.fromEntries(Object.entries(STAGES).map(([name, s]) => [name, words(grammar(s.right), 7).filter(Boolean)]));
/** One board: judge() answers, and everything about its answer is true. */
function ask(rules, name) {
  const v = judge(rules, name), say = `${name}: ${show(rules)}: ${v.row} ${v.word ?? ''}`, g = grammar(rules), right = RIGHT[name], p = play(rules, v, name, say), ends = !isEmpty(g);
  assert.ok(v.ok ? v.row === null : ROWS[name].includes(v.row), say);
  /* The line: one of its sign, and one that he can write in. None, if there is none yet. */
  if (v.line === null) assert.ok(v.ok || v.row === 'empty' && !rules.some(r => r.sign === v.sign), say); else assert.ok(rules[v.line].sign === v.sign && !(name === 'middle' ? v.line === 0 : name === 'pieces' && 'XD'.includes(v.sign)), `${say}: line ${v.line}`);
  /* The word: it is as v.kind says, and there is no shorter one. */
  const made = ends ? words(g, 7, { limit: 3000, alphabet: ['a', 'b', 'c', 'd'] }) : [], bad = made.find(w => !right(w));
  if (v.ok) { assert.equal(bad, undefined, say); assert.equal(letters(p.at.join('')), STAGES[name].goal, say); assert.equal(v.end.how, 'stands', say); assert.ok(!p.hang.length, say); return v; }
  if (!ends) { assert.ok(['endless', 'empty'].includes(v.kind), say); assert.equal(v.word, null, say); } else assert.equal(v.kind, accepts(g, v.word) ? 'extra' : 'missing', say);
  if (v.kind === 'extra') assert.ok(!right(v.word) && (!bad || bad.length === v.word.length), `${say}: ${bad} is shorter`);
  if (v.kind === 'missing') {
    const lost = GOOD[name].find(w => (v.sign !== 'Y' || /^b+c+$/.test(w)) && !accepts(g, w)); assert.ok(right(v.word), say); assert.equal(lost?.length ?? 0, v.word.length > 7 ? 0 : v.word.length, `${say}: ${lost} is missing`);
    if (name !== 'pieces') assert.equal(bad, undefined, `${say}: and what about ${bad}?`);
  }
  /* The bridge: whoever hears that it falls sees it fall, and nobody else does. Only in S → aY the stones of one word stand in two openings: then the word that is missing is named, and nothing is said about them. */
  const torn = name === 'pieces' && v.row === 'other' && v.kind === 'missing' && v.line === 0 && !firm(p), falls = FALLS.includes(v.row) || v.row === 'other' && v.kind === 'extra' || torn, { how, places } = v.end;
  if (torn) assert.ok(rules[0].body.length > 1 && rules[0].body.some(s => 'abc'.includes(s)), say);
  if (v.row !== 'noStop') { assert.equal(falls, !firm(p) || v.kind === 'extra' && p.heap > 0, `${say}: ${p.near} ${p.far}`); assert.equal(places.length > 0, falls || p.heap > 0, say); assert.equal(how, HOW[v.row] ?? how, say); }
  assert.ok(falls ? ['drop', 'lean', 'air', 'turned', 'pile'].includes(how) : ['gap', 'stands', 'pile'].includes(how), `${say}: ${how}`);
  if (how === 'stands') assert.ok(firm(p) && letters(p.near + p.far) === STAGES[name].goal && !p.hang.length, say);
  if (!p.heap) for (const i of places) assert.notEqual(p.at[i], '.', `${say}: nothing is there to fall at ${i}`);
  /* What is said */
  const o = v.sign === 'Y' ? 9 : 0, [l, r] = o ? 'bc' : 'ab', s = v.steps.find(s => s.line === v.line), can = n => ends && accepts(g, N[name](n));
  assert.ok(TRUE[v.row]({ v, p, s, l, r, o, rules, name, can, text: o ? p.far : p.near, fell: places.map(i => p.at[i]) }), `${say}: not true of ${p.near} ${p.far}, ${how} ${places}`);
  return v;
}
/** One line of a board that is right, written in every other way: that line is to blame, and never one that is as it should be. */
function blames(rules, line, bodies, name) { for (const body of bodies) if (!rules.some((r, i) => i !== line && r.sign === rules[line].sign && r.body.join() === body?.join())) { const next = rules.with(line, { sign: rules[line].sign, body }), v = ask(next, name); assert.ok(v.ok || v.line === line, `${name}: ${show(next)}: ${v.row}, line ${v.line}`); } }

const A = '(a ∪ b)', met = { pairs: new Set(), middle: new Set(), pieces: new Set(), stairs: new Set(), rope: new Set() };
const meet = (rules, name) => { const v = ask(rules, name); met[name].add(v.row ?? 'ok'); return v; };

/* ---------- The boards of the script ---------- */
const BOARDS = {
  pairs: {
    empty: ['S → _ | _'], noStop: ['S → aSb | _', 'S → aSb | aSb', 'S → aS | _', 'S → aS | Sb', 'S → S | S', 'S → SS | aSb'], noMate: ['S → aS | ε', 'S → Sb | ε', 'S → ε | aS', 'S → aS | ab', 'S → aSb | aa'], beside: ['S → abS | ε', 'S → Sab | ε', 'S → abS | ab', 'S → aabbS | ε', 'S → aaabbbS | ε'],
    one: ['S → ab | ε', 'S → ab | _', 'S → ab | ab', 'S → ab | S'], noPair: ['S → ε | ε', 'S → ε | _', 'S → SS | ε'], lean: ['S → aaSb | ε', 'S → aSbb | ε', 'S → aSb | aab'], turned: ['S → bSa | ε', 'S → bS | ε', 'S → aSb | ba'], twoByTwo: ['S → aaSbb | ε', 'S → aabb | ε'],
    onlyHere: ['S → aaabbb | ε', 'S → aaaSbbb | ε', 'S → aaabbb | ab'], atLeast: ['S → aSb | ab', 'S → aSb | aabb', 'S → ab | aSb'], other: ['S → aSa | ε', 'S → SS | ab', 'S → aSb | a', 'S → aabb | ab', 'S → aaSbb | ab']
  },
  middle: {
    empty: ['S → aSb | D, D → _ | _'], kept: ['S → aSb | ε, D → dD | ε', 'S → aSb | ε, D → _ | _', 'S → aSb | ab, D → dD | ε'], noStop: ['S → aSb | D, D → dD | _', 'S → aSb | D, D → Dd | dD', 'S → aSb | _, D → _ | _', 'S → aSb | aS, D → dD | ε', 'S → aSb | D, D → S | _'], under: ['S → aSb | dS, D → dD | ε', 'S → aSb | Sd, D → _ | _', 'S → aSb | dSd, D → dD | ε', 'S → aSb | DS, D → dD | ε', 'S → aSb | D, D → dS | ε'],
    one: ['S → aSb | D, D → d | _', 'S → aSb | D, D → d | ε', 'S → aSb | d, D → _ | _'], twoByTwo: ['S → aSb | D, D → dd | _', 'S → aSb | D, D → dDd | ε', 'S → aSb | D, D → dd | ε'], onlyHere: ['S → aSb | D, D → ddd | ε', 'S → aSb | D, D → ddd | _'], atLeast: ['S → aSb | D, D → dD | d', 'S → aSb | D, D → Dd | d'], other: ['S → aSb | aD, D → dD | ε', 'S → aSb | D, D → DD | d', 'S → aSb | aDb, D → dD | ε', 'S → aSb | D, D → ε | _', 'S → aSb | D, D → dddd | ε']
  },
  pieces: {
    empty: [`S → _, ${X}`, `S → XY, ${X}`, `S → XY, ${X}, Y → _ | _`, `S → YX, ${X}, Y → _ | _`], swapped: [`S → YX, ${X}, Y → bYc | ε`, `S → YX, ${X}, Y → ε | ε`], onePiece: [`S → X, ${X}, Y → bYc | ε`, `S → X, ${X}`, `S → Y, ${X}, Y → bYc | ε`, `S → aXb, ${X}, Y → _ | _`], noStop: [`S → XY, ${X}, Y → bYc | _`, `S → S, ${X}`, `S → XS, ${X}, Y → bYc | ε`, `S → aSb, ${X}`],
    noMate: [`S → XY, ${X}, Y → bY | ε`, `S → XY, ${X}, Y → Yc | ε`], beside: [`S → XY, ${X}, Y → bcY | ε`, `S → XY, ${X}, Y → Ybc | ε`], one: [`S → XY, ${X}, Y → bc | ε`, `S → XY, ${X}, Y → bc | _`], noPair: [`S → XY, ${X}, Y → ε | _`, `S → ε, ${X}`], lean: [`S → XY, ${X}, Y → bbYc | ε`, `S → XY, ${X}, Y → bYcc | ε`], turned: [`S → XY, ${X}, Y → cYb | ε`, `S → XY, ${X}, Y → cY | ε`],
    copied: [`S → XY, ${X}, Y → aYb | ε`, `S → XY, ${X}, Y → ab | ε`], twoByTwo: [`S → XY, ${X}, Y → bbYcc | ε`], onlyHere: [`S → XY, ${X}, Y → bbcc | ε`, `S → XY, ${X}, Y → bbcc | bc`], atLeast: [`S → XY, ${X}, Y → bYc | bc`, `S → XY, ${X}, Y → bYc | bbcc`], other: [`S → XX, ${X}, Y → bYc | ε`, `S → aXbY, ${X}, Y → bYc | ε`, `S → XYX, ${X}, Y → bYc | ε`, `S → XY, ${X}, Y → bYYc | ε`, `S → XY, ${X}, Y → bbYcc | bc`, `S → XY, ${X}, Y → bbbYccc | ε`]
  }
};
test('every board of the script gets the row that it has there, and every right one is right', () => {
  for (const [name, rows] of Object.entries(BOARDS)) { assert.deepEqual(Object.keys(rows).sort(), ROWS[name].toSorted()); for (const [row, list] of Object.entries(rows)) for (const t of list) assert.equal(meet(board(t), name).row, row, t); }
  const right = { pairs: ['S → aSb | ε', 'S → ε | aSb'], middle: ['S → aSb | D, D → dD | ε', 'S → aSb | D, D → ε | Dd', 'S → aSb | D, D → DdD | ε', 'S → aSb | DD, D → dD | ε'], pieces: [`S → XY, ${X}, Y → bYc | ε`, `${X}, Y → ε | bYc, S → XY`] };
  for (const [name, list] of Object.entries(right)) for (const t of list) { const v = meet(board(t), name); assert.ok(v.ok && v.kind === null && v.line === null && v.fix === null, t); }
  /* The words that the script names, and whose fault it says it is */
  const of = (t, name) => { const v = judge(board(t), name); return [v.word, v.kind, v.sign, v.line, v.table]; };
  assert.deepEqual(of('S → aSa | ε', 'pairs'), ['aa', 'extra', 'S', 0, 'pairs']); assert.deepEqual(of('S → aaSbb | aaabbb', 'pairs'), ['ab', 'missing', 'S', 0, 'pairs']); assert.deepEqual(of('S → aSb | ab', 'pairs'), ['', 'missing', 'S', 1, 'pairs']);
  assert.deepEqual(of('S → aSb | D, D → DD | d', 'middle'), ['ab', 'missing', 'D', 2, 'middle']); assert.deepEqual(of('S → aSb | _, D → _ | _', 'middle'), [null, 'endless', 'S', 1, 'pairs']); assert.deepEqual(of('S → aSb | D, D → dD | _', 'middle'), [null, 'endless', 'D', 3, 'middle']);
  assert.deepEqual(of(`S → XX, ${X}, Y → bYc | ε`, 'pieces'), ['abd', 'extra', 'S', 0, 'pieces']); assert.deepEqual(of(`S → XY, ${X}, Y → bbbYccc | ε`, 'pieces'), ['bc', 'missing', 'Y', 5, 'pieces']); assert.deepEqual(of(`S → XY, ${X}`, 'pieces'), [null, 'empty', 'Y', null, 'pieces']);
  assert.deepEqual(['S → aS | ε', 'S → Sb | ε'].map(t => judge(board(t), 'pairs').letter), ['a', 'b']); assert.deepEqual([`S → XY, ${X}, Y → bY | ε`, `S → XY, ${X}, Y → Yc | ε`].map(t => judge(board(t), 'pieces').letter), ['b', 'c']);
});

test('what the crane builds is what the script describes', () => {
  const see = (t, name) => { const rules = board(t), v = judge(rules, name), p = play(rules, v, name, t); return [p.near + (p.far && ' ' + p.far), v.end.how, v.end.places.join(' ')]; };
  assert.deepEqual(see('S → aSb | _', 'pairs'), ['aaa...bbb', 'pile', '3 4 5']); assert.deepEqual(see('S → aS | ε', 'pairs'), ['aaa......', 'drop', '0 1 2']); assert.deepEqual(see('S → abS | ε', 'pairs'), ['abab.....', 'air', '0 1 2 3']); assert.deepEqual(see('S → aaSb | ε', 'pairs'), ['aa......b', 'lean', '0 1 8']);
  assert.deepEqual(see('S → bSa | ε', 'pairs'), ['bbb...aaa', 'turned', '0 1 2 6 7 8']); assert.deepEqual(see('S → aaSbb | ε', 'pairs'), ['aa.....bb', 'gap', '']); assert.deepEqual(see('S → ab | ε', 'pairs'), ['a.......b', 'gap', '']); assert.deepEqual(see('S → aaabbb | ε', 'pairs'), ['aaa...bbb', 'stands', '']);
  assert.deepEqual(see('S → aSb | dS, D → dD | ε', 'middle'), ['ada...bb.'.replace('bb.', '.bb'), 'drop', '2 7']); assert.deepEqual(see('S → aSb | D, D → dDd | ε', 'middle'), ['aaad.dbbb', 'gap', '']); assert.deepEqual(see('S → aSb | D, D → dD | _', 'middle'), ['aaadddbbb', 'pile', '5']);
  assert.deepEqual(see(`S → YX, ${X}, Y → bYc | ε`, 'pieces'), ['bb.....cc ....', 'turned', '0 1 7 8']); assert.deepEqual(see(`S → XY, ${X}, Y → cYb | ε`, 'pieces'), ['aaadddbbb ccbb', 'turned', '9 10 11 12']); assert.deepEqual(see(`S → XY, ${X}, Y → bbYc | ε`, 'pieces'), ['aaadddbbb bb.c', 'lean', '9 10 12']);
  /* The right one, stone by stone */
  const steps = judge(board(`S → XY, ${X}, Y → bYc | ε`), 'pieces').steps.map(s => `${s.sign} ${s.space.join('-')} ${s.lay.map(l => l.letter + l.place).join(' ')} ${s.boards.map(b => `${b.sign}[${b.space.join('-')}]`).join(' ')}`.trim());
  assert.deepEqual(steps, ['S 0-13  X[0-9] Y[9-13]', 'X 0-9 a0 b8 X[1-8]', 'X 1-8 a1 b7 X[2-7]', 'X 2-7 a2 b6 X[3-6]', 'X 3-6  D[3-6]', 'D 3-6 d3 D[4-6]', 'D 4-6 d4 D[5-6]', 'D 5-6 d5 D[6-6]', 'D 6-6', 'Y 9-13 b9 c12 Y[10-12]', 'Y 10-12 b10 c11 Y[11-11]', 'Y 11-11']);
});

test('the first step: every board of two lines with up to four signs, also half written', () => {
  const lines = [null, ...all(['a', 'b', 'S'], 4)], small = b => !b || b.length < 4, few = b => !b || count(b, 'S') < 2;
  for (let i = 0; i < lines.length; i++) for (let j = i; j < lines.length; j++) if (MORE > 1 || small(lines[i]) && small(lines[j]) || few(lines[i]) && few(lines[j])) meet([{ sign: 'S', body: lines[i] }, { sign: 'S', body: lines[j] }], 'pairs');
  for (let i = 0; i < 300 * MORE; i++) meet([{ sign: 'S', body: some(['a', 'b', 'S'], 7) }, { sign: 'S', body: some(['a', 'b', 'S'], 7) }], 'pairs');
  for (const [text, line] of [['S → aSb | ε', 0], ['S → aSb | ε', 1], ['S → ε | aSb', 0], ['S → ε | aSb', 1]]) blames(board(text), line, lines, 'pairs');
});

test('the second step: S → aSb stays, one line for S and two for D', () => {
  const signs = ['a', 'b', 'd', 'S', 'D'], two = [null, ...all(signs, 2)], good = board('S → aSb | D, D → dD | ε'), at = (...bodies) => meet([good[0], ...bodies.map((body, i) => ({ sign: i ? 'D' : 'S', body }))], 'middle');
  for (const i of [1, 2, 3]) blames(good, i, [null, ...all(signs, 3)], 'middle');
  for (const s of two) for (let i = 0; i < 15 * MORE; i++) at(s, pick(two), pick(two));
  for (let i = 0; i < 700 * MORE; i++) at(dice(2) ? ['D'] : some(signs, 7), some(signs, 7), some(signs, 4));
});

test('the third step: one line for S and two for Y, the others stay', () => {
  const signs = ['a', 'b', 'c', 'S', 'X', 'Y'], good = board(`S → XY, ${X}, Y → bYc | ε`), ys = [null, ...all(['b', 'c', 'Y'], 3), ...all(signs, 2)], at = (s, y, z) => meet([{ sign: 'S', body: s }, ...good.slice(1, 5), { sign: 'Y', body: y }, { sign: 'Y', body: z }], 'pieces');
  for (const i of [0, 5, 6]) blames(good, i, [null, ...all(signs, 2), ...all(['b', 'c', 'Y'], i ? 3 : 0)], 'pieces');
  for (let i = 0; i < 700 * MORE; i++) at(['X', 'Y'], pick(ys), pick(ys));
  for (let i = 0; i < 500 * MORE; i++) at(some(signs, 4), dice(3) ? ['b', 'Y', 'c'] : some(signs, 4), dice(3) ? [] : some(signs, 4));
  for (let i = 0; i < 300 * MORE; i++) at(some(signs, 7), some(signs, 7), some(signs, 7));
});

test('the ladder of the cable car: every expression of up to four signs, and many longer ones', () => {
  const right = LANGUAGES.thirdFromEndA.has, up = ['']; for (const w of up) if (w.length < 6) up.push(w + 'a', w + 'b');
  let last = ['']; const list = [''], add = e => ['a', 'b', A, ...e && !e.endsWith('*') ? ['*'] : []].map(s => e + s);
  for (let n = 1; n < 7; n++) { last = last.flatMap(add); list.push(...n < 5 ? last : last.filter((_, i) => i % (n < 6 ? 5 : 20) === 0)); }
  const ROW = {
    last: ({ w, made }) => made.includes(w) && made.every(w => w.at(-1) === 'a'), second: ({ w, made }) => made.includes(w) && made.every(w => w.at(-2) === 'a'), anywhere: ({ w, made }) => made.includes(w) && up.every(w => !right(w) || made.includes(w)) && made.some(w => w.at(-4) === 'a' && !right(w)),
    fromStart: ({ w, made }) => !made.includes(w) && w[2] === 'b' && made.every(w => w[2] === 'a'), three: ({ w, made }) => !made.includes(w) && w.length > 3 && made.every(w => w.length === 3), otherShort: ({ w, made }) => made.includes(w) && w.length < 3, otherWeight: ({ w, made }) => made.includes(w) && w.at(-3) === 'b', otherMissing: ({ w, made }) => !made.includes(w) && w.at(-3) === 'a'
  };
  for (const e of list.slice(1)) {
    const v = stairs(e), t = parse(e, ['a', 'b']), wrong = up.find(w => reads(t, w) !== right(w)); met.stairs.add(v.row ?? 'ok');
    assert.equal(v.ok, wrong === undefined, e); assert.equal(v.word, wrong ?? null, e); if (!v.ok) assert.ok(ROW[v.row]({ w: v.word, made: up.filter(w => reads(t, w)) }), `${e}: ${v.row} ${v.word}`);
  }
  const says = { [`${A}*a`]: ['last', 'a'], [`${A}*a${A}`]: ['second', 'aa'], [`${A}*a${A}*`]: ['anywhere', 'a'], [`${A}*a${A}${A}*`]: ['anywhere', 'aa'], [`${A}${A}a${A}*`]: ['fromStart', 'aab'], [`a${A}${A}`]: ['three', 'aaaa'], [`${A}*`]: ['otherShort', ''], [A + A + A]: ['otherWeight', 'baa'], [`${A}*a${A}${A}${A}`]: ['otherMissing', 'aaa'], [`${A}*aaa`]: ['otherMissing', 'aab'], '': ['blank', null], '*': ['unread', null], '*a': ['unread', null] };
  for (const [e, [row, w]] of Object.entries(says)) { const v = stairs(e); assert.deepEqual([v.ok, v.row, v.word], [false, row, w], e); met.stairs.add(row); }
  assert.deepEqual(stairs([A, '*', 'a', A, A]), { ok: true, row: null, word: null });
});

test('the rope: both lamps say what is so, and Μήτσος has a line for everything that can hang there', () => {
  const says = { nothing: [''], order: ['bab', 'aab', 'ab'], weights: ['b', 'bb', 'bbb', 'bba', 'bbbaa', 'bbbbaaa'], cabins: ['a', 'aa', 'baa'], onlyLadder: ['aaa', 'bbaaa'], short: ['ba'], weightAtLadder: ['bbaa'], both: ['bbbaaa', 'bbbbaaaa'] };
  for (const [row, list] of Object.entries(says)) for (const w of list) assert.equal(rope(w).row, row, w);
  assert.equal(rope('bbbaaa', false).row, 'ready'); assert.equal(rope('bbbaaa', false).stairs, false); met.rope.add('ready');
  const up = ['']; for (const w of up) if (w.length < 8) up.push(w + 'a', w + 'b');
  for (const w of up) {
    const v = rope(w), n = count(w, 'b'), k = count(w, 'a'), order = inOrder(w, 'ba'); met.rope.add(v.row);
    assert.deepEqual([v.order, v.balance, v.stairs], [order, order && n === k, LANGUAGES.thirdFromEndA.has(w)], w); assert.equal(v.row === 'both', v.balance && v.stairs, w); assert.equal(v.row === 'weights', order && n > k); assert.equal(['cabins', 'onlyLadder'].includes(v.row), order && k > n);
  }
});

test('the names are those of docs/script-mountain.md, and each of them was met', t => {
  for (const [name, rows] of Object.entries(ROWS)) assert.deepEqual(rows.filter(r => !met[name].has(r)), [], name);
  const heads = { 'Ο πίνακας': ['pairs', 'middle', 'pieces'], 'Τι κρέμεται': ['rope'], 'Τι έγραψε': ['stairs'] }, cells = l => l.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim()), said = {}; let now = null;
  for (const l of readFileSync(new URL('../docs/script-mountain.md', import.meta.url), 'utf8').split('\n')) { const [name, what] = cells(l); if (name === 'Όνομα') { now = heads[what]?.shift() ?? null; if (now) said[now] = []; } else if (!l.startsWith('|')) now = null; else if (now && name.startsWith('`')) said[now].push(name.slice(1, -1)); }
  if (!Object.keys(said).length) return t.skip('the script has no names yet');
  assert.deepEqual(said, ROWS);
});

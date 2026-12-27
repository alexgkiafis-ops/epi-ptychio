/* The pumping duel without a picture (src/trials/duel): the rules against every word there is up to a good length, the worked rounds letter by letter, and the course of a match, played well, played badly and played by dice.
   The theorem is asked again from the beginning here, with cuts and words made by hand and not by rules.js, so that a fault in there does not agree with itself. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, MOST, ROOM, against, breaks, cut, cuts, formula, has, hisWords, judge, looks, number, powered, proof, room, says, times, unroll } from '../src/trials/duel/rules.js';
import { createMatch } from '../src/trials/duel/match.js';
import { BEGINS, CALL, CHOICE, LOST, NO, PAPER, POWER, PROOF, REGULAR, SAME, TASK, THERE, UNSAID, WON, record } from '../src/trials/duel/words.js';

function* words(from, to, letters = 'ab') { for (let len = from; len <= to; len++) for (let k = 0; k < letters.length ** len; k++) yield k.toString(letters.length).padStart(len, '0').replace(/\d/g, d => letters[d]); }
const num = (w, l) => [...w].filter(c => c === l).length, abs = w => [...w].filter((c, i) => c === 'a' && w[i + 1] === 'b').length, bas = w => [...w].filter((c, i) => c === 'b' && w[i + 1] === 'a').length;
/* The four languages, said another way. */
const IN = { 1: w => /^a*b*$/.test(w) && num(w, 'a') * 2 === w.length, 2: w => num(w, 'a') * 2 === w.length, 3: w => /^a*b*$/.test(w) && num(w, 'a') * 2 > w.length, 4: w => abs(w) === bas(w) };
const all = (w, n) => { const l = []; for (let p = 0; p < n; p++) for (let q = p + 1; q <= Math.min(n, w.length); q++) l.push({ p, q }); return l; }, pumped = (w, { p, q }, i) => w.slice(0, p) + w.slice(p, q).repeat(i) + w.slice(q);
/** Does this cut hold for every i? By hand: far beyond what any of the four needs. */
const holds = (level, w, c, to = 2 * w.length + 4) => { for (let i = 0; i <= to; i++) if (!IN[level](pumped(w, c, i))) return false; return true; };

test('the languages are what the board says, and the fourth is «empty, or begins and ends with the same letter», which its expression says too', () => {
  for (const w of words(0, 12)) { for (const l of LEVELS) assert.equal(has(l, w), IN[l](w), `${l} ${w}`); assert.equal(has(4, w), !w || w[0] === w.at(-1), w); }
  const own = /^(|a|b|a[ab]*a|b[ab]*b)$/; for (const w of words(0, 10)) assert.equal(own.test(w), has(4, w), w);
  for (const [l, yes, no] of [[1, ['aabb'], ['aab', 'abab']], [2, ['abba', 'baab'], ['aab']], [3, ['aaab', 'aab'], ['aabb']], [4, ['abba', 'aba'], ['abab']]]) { for (const w of yes) assert.ok(has(l, w)); for (const w of no) assert.ok(!has(l, w)); }
});

test('his cut: always legal, the best there is, and what it says of the words that come out of it is so. Every word up to 8 letters, every number, every habit', () => {
  let seen = 0;
  for (const level of LEVELS) for (const w of words(1, 8)) if (has(level, w)) for (let n = 1; n <= w.length; n++) {
    const legal = all(w, n), safe = legal.filter(c => holds(level, w, c)); assert.equal(cuts(w, n).length, legal.length);
    for (const [h, t] of w.length < 7 ? [null, 0, 2, 3].flatMap(h => [0, 1, 2].map(t => [h, t])) : [[null, 0], [0, 1], [2, 2]]) {
      const c = cut(level, w, n, h, t), at = `${level} ${w} n=${n} h=${h} t=${t}`; seen++;
      assert.ok(c.p >= 0 && c.q > c.p && c.q <= n && c.q <= w.length, `legal: ${at}`);
      assert.equal(c.immune, safe.length > 0, `he is saved whenever he can be: ${at}`);
      if (c.immune) assert.ok(holds(level, w, c), at);
      else { assert.deepEqual(c.wins, [0, 2, 3].filter(i => !IN[level](pumped(w, c, i))), at); assert.ok(c.wins.includes(0) || c.wins.includes(2), `0 or 2 wins wherever anything does: ${at}`); if (c.aimed) assert.ok(!c.wins.includes(h), at); }
      if (h === null) assert.equal(c.aimed, false); assert.deepEqual(cut(level, w, n, h, t), c, 'the same question, the same answer');
      for (const l of looks(level, w, n, c)) assert.ok(l.q <= n && l.p < l.q);
    }
  }
  assert.ok(seen > 5000, `${seen}`);
});

test('who wins with which word: the four laws of the design, on every word up to 10 letters', () => {
  for (const w of words(1, 10)) for (let n = 1; n <= w.length; n++) {
    if (IN[1](w)) { assert.ok(!cut(1, w, n).immune); for (const c of all(w, n)) assert.ok(!IN[1](pumped(w, c, 2))); }
    if (IN[2](w)) { const c = cut(2, w, n), same = /^(a+|b+)$/.test(w.slice(0, n)); assert.equal(c.immune, !same, `${w} ${n}`); if (c.immune) assert.match(w.slice(c.p, c.q), /^(ab|ba)$/); else for (const d of all(w, n)) assert.ok([0, 2, 3].every(i => !IN[2](pumped(w, d, i)))); }
    if (IN[3](w)) { const c = cut(3, w, n), edge = num(w, 'a') === num(w, 'b') + 1; assert.equal(c.immune, !edge); if (edge) for (const d of all(w, n)) { const y = w.slice(d.p, d.q), a = num(y, 'a'), b = num(y, 'b'), win = [0, 2, 3].filter(i => !IN[3](pumped(w, d, i))); assert.deepEqual(win, !b ? [0] : b >= a ? [2, 3] : [0, 2, 3], `${w} ${y}`); } }
    if (IN[4](w)) { const c = cut(4, w, n); assert.equal(c.immune, n >= 2 || w.length === 1 || w[0] === w[1], `${w} ${n}`); }
  }
});

test('words with n in them: all 5460 of up to six pieces. What the frame lets through belongs for every n up to 40, what beats him beats every cut up to 24, and what loses, loses at the number he says', () => {
  const beat = { 1: 0, 2: 0, 3: [], 4: 0 }, passed = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const r of words(1, 6, 'abAB')) if (powered(r)) for (const level of LEVELS) {
    const j = judge(level, r), truth = (() => { for (let n = 1; n <= 40; n++) if (!IN[level](unroll(r, n))) return n; return null; })();
    assert.equal(j.in ? null : j.n, truth, `${level} ${r}`); if (!j.in) continue;
    passed[level]++;
    const { n, how } = number(level, r, null, 0), w = unroll(r, n); assert.ok(w.length <= 18, `${w.length} letters are the most he unfolds`);
    if (how === 'show') {
      if (level === 3) beat[3].push(r); else beat[level]++;
      assert.ok(w.length <= ROOM); for (let k = 1; k <= (r.length < 5 ? 24 : 9); k++) for (const c of all(unroll(r, k), k)) assert.ok([0, 2].some(i => !IN[level](pumped(unroll(r, k), c, i))), `${level} ${r} ${k}`);
      if (level === 3) for (const c of all(unroll(r, 6), 6)) assert.ok(!IN[3](pumped(unroll(r, 6), c, 0)) && IN[3](pumped(unroll(r, 6), c, 2)), 'only 0 beats them all');
      if (level === 2) assert.match(r, /^(a*A|b*B)/);
    } else { assert.equal(how, 'cut'); assert.ok(cut(level, w, n).immune); if (level !== 2) assert.ok(n <= 3); for (let k = 1; k < n; k++) assert.ok(!cut(level, unroll(r, k), k).immune, 'the smallest'); }
  }
  assert.equal(beat[1], passed[1], 'on the first level every one of them wins'); assert.equal(beat[3].length, 11); assert.ok(beat[3].includes('aAB') && beat[3].includes('AaB')); assert.equal(beat[4], 0); assert.ok(beat[2] > 0 && beat[2] < passed[2]);
});

test('his number: before the word one of the list, after it one that beats every word without n', () => {
  assert.deepEqual(LEVELS.map(l => [0, 1, 2, 3, 4].map(v => says(l, v))), [[3, 4, 2, 5, 3], [4, 3, 5, 2, 4], [4, 3, 5, 2, 4], [3, 2, 4, 5, 3]]);
  for (const w of words(1, 12)) for (const level of [1, 2, 3]) if (has(level, w)) { const { n, how } = number(level, w, null); assert.ok(n <= MOST); if (how === 'short') assert.equal(n, w.length + 1); else { assert.equal(how, 'cut'); assert.ok(cut(level, w, n).immune); } if (level === 1) assert.equal(how, 'short'); }
  assert.deepEqual([number(1, 'aaabbb', null).n, number(1, 'aaaabbbb', null).n, number(2, 'aaaabbbb', null).n, number(2, 'aaabbb', null).n, number(2, 'abab', null).n, number(3, 'aaabb', null).n, number(3, 'AAB', null).n, number(3, 'Aa', null).n, number(4, 'aBa', 3).n, number(4, 'A', 3).n], [7, 9, 5, 4, 2, 6, 2, 1, 2, 1]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(v => number(1, 'AB', null, v).n), [6, 5, 4, 3, 2, 6]); assert.equal(number(3, 'aAB', null).n, 5);
  /* His own number stays when the word beats him anyway, unless the word would run off the row with it. */
  assert.deepEqual(number(2, 'AB', 4), { n: 4, how: 'stands' }); assert.deepEqual(number(2, 'AABB', 5), { n: 3, how: 'show' });
  for (const r of words(1, 6, 'abAB')) if (powered(r) && room(r) <= ROOM) for (const l of [1, 2, 3]) if (judge(l, r).in) for (const st of [null, 2, 3, 4, 5]) { const { n, how } = number(l, r, st); if (how !== 'cut') assert.ok(unroll(r, n).length <= ROOM, `${r} ${n}`); }
});

test('the worked rounds of the design, letter by letter', () => {
  const round = (level, w, n, h, t, y, win) => { const c = cut(level, w, n, h, t); assert.deepEqual([w.slice(0, c.p), w.slice(c.p, c.q), w.slice(c.q)].join('|'), y, `${level} ${w}`); assert.deepEqual(c.wins, win, `${level} ${w} ${n}`); return [0, 2, 3].map(i => times(w, c, i)); };
  assert.deepEqual(round(1, 'aabb', 3, null, 0, 'a|ab|b', [2, 3]), ['ab', 'aababb', 'aabababb']); assert.deepEqual(round(1, 'aaabbb', 3, null, 0, '|aa|abbb', [0, 2, 3]), ['abbb', 'aaaaabbb', 'aaaaaaabbb']);
  round(1, 'aaabbb', 4, null, 0, 'aa|ab|bb', [2, 3]); assert.equal(round(1, 'ab', 2, null, 0, '|ab|', [2, 3])[0], ''); round(1, 'aaabbb', 5, null, 1, 'a|aabb|b', [2, 3]);
  assert.deepEqual(round(2, 'abab', 4, null, 0, '|ab|ab', []), ['ab', 'ababab', 'abababab']); round(2, 'aabb', 4, null, 0, 'a|ab|b', []); round(2, 'baab', 4, null, 0, '|ba|ab', []); round(2, 'aaabbb', 4, null, 0, 'aa|ab|bb', []); round(2, 'aaaabbbb', 4, 2, 1, '|aaa|abbbb', [0, 2, 3]);
  round(3, 'aaaab', 4, 2, 0, '|a|aaab', []); round(3, 'aaabb', 4, null, 0, '|aa|abb', [0]); round(3, 'aaabb', 4, 2, 0, '|aa|abb', [0]); assert.deepEqual(round(3, 'aaabb', 4, 0, 1, 'aa|ab|b', [2, 3]), ['aab', 'aaababb', 'aaabababb']);
  round(4, 'abba', 3, null, 0, 'a|b|ba', []); round(4, 'aba', 3, null, 0, 'a|b|a', []); round(4, 'aabaa', 3, null, 0, '|a|abaa', []); round(4, 'ababa', 3, null, 0, 'a|b|aba', []);
});

test('the other side: three different words, which cuts hold against them, and that only a cut that holds for every word comes through', () => {
  for (let n = 1; n <= 5; n++) {
    const good = new Set(all('x'.repeat(n), n).filter(c => [...words(n, 9)].every(w => !IN[4](w) || holds(4, w, c, 6))).map(c => `${c.p}${c.q}`));
    for (const t of [0, 1, 2]) {
      const his = hisWords(n, t); if (n > 1) assert.equal(new Set(his).size, 3, his.join()); assert.notEqual(his[0], hisWords(n, t + 1)[0]);
      for (const w of his) { assert.ok(has(4, w) && w.length >= n, w); for (const c of all(w, n)) { const i = breaks(4, w, c); assert.equal(i === null, holds(4, w, c), `${w} ${c.p} ${c.q}`); assert.ok(i === null || i === 0); } }
      for (const c of all('x'.repeat(n), n)) {
        const one = against(n, c); if (one) { assert.ok(has(4, one) && one.length >= n && !his.includes(one)); assert.equal(breaks(4, one, c), 0, `the one word against ${c.p}, ${c.q}`); }
        assert.equal([his[0], one ?? his[1], his[2]].every(w => breaks(4, w, c) === null), good.has(`${c.p}${c.q}`), `n=${n} (${c.p}, ${c.q})`);
      }
    }
    for (const c of all('x'.repeat(n), n)) assert.equal(good.has(`${c.p}${c.q}`), n > 1 && c.p >= 1 && (c.p === 1 || c.q < n), `n=${n} (${c.p}, ${c.q})`);
  }
});

test('on paper: the exponents it writes are the letters that are there, for every n and every piece', () => {
  const evaluate = (f, n, r) => f.replace(/([ab])(?:\^(?:\{([^}]+)\}|(\w)))?/g, (_, c, e, one) => { const t = e ?? one ?? '1'; let k = 0; for (const [, sign, num, v] of t.matchAll(/([+−]?)(\d*)([nr]?)/g)) if (num || v) k += (sign === '−' ? -1 : 1) * (num ? +num : 1) * ({ n, r }[v] ?? 1); return c.repeat(k); });
  for (const w of words(1, 6, 'abAB')) if (powered(w)) for (const level of [1, 2, 3]) if (judge(level, w).in && number(level, w, null).how === 'show') for (const i of level === 3 ? [0] : [0, 2, 3]) {
    const q = proof(level, w, i); assert.equal(formula(w), q.w); assert.match(q.w, /n/);
    for (const n of [4, 7]) { const u = unroll(w, n); assert.equal(evaluate(q.w, n), u, `${w} ${q.w}`); for (let r = 1; r <= n; r++) assert.equal(evaluate(q.out, n, r), pumped(u, { p: 0, q: r }, i), `${w} ${q.out}`); assert.equal([...u.slice(0, n)].every(c => c === q.letter), true); }
  }
  const { slabs, lines } = record(3, 'aAB', 0); assert.deepEqual(slabs, ['n', 'w = a^{n+1}b^n', 'y = a^r, r ≥ 1', 'i = 0 · a^{n+1−r}b^n ∉ L']);
  assert.deepEqual(lines.flat(), ['Έστω ότι η L είναι κανονική. Έχει άπειρες λέξεις, άρα ισχύει το Θεώρημα Άντλησης.', 'Έστω n ο αριθμός του.', 'Παίρνω w = a^{n+1}b^n. Ανήκει στην L, γιατί έχει n + 1 a και μετά n b. Και |w| = 2n + 1 ≥ n.', 'Τότε w = xyz με y ≠ ε, |xy| ≤ n, και xy^iz ∈ L για κάθε i ≥ 0. Τα πρώτα n γράμματα είναι a, άρα y = a^r με r ≥ 1.', 'Για i = 0: xz = a^{n+1−r}b^n. Τα a δεν είναι πια περισσότερα από τα b, άρα δεν ανήκει στην L.', 'Άτοπο, γιατί το θεώρημα λέει ότι ανήκει. Άρα η L δεν είναι κανονική.']);
  /* «άπειρη» is no surprise there: the theorem was told of such languages. And every sign that is new in a line has its half sentence under it. */
  assert.match(REGULAR(true)[1], /γλώσσα με άπειρες λέξεις/);
  for (const [level, r] of [[1, 'AB'], [2, 'BA'], [3, 'aAB']]) for (const i of level === 3 ? [0] : [0, 2, 3]) for (const p of [0, 1]) {
    const { lines: l, notes } = record(level, r, i, p); assert.deepEqual(notes.map(n => n.length > 0), [true, true, true, true]); const under = notes.map(n => n.join('\n'));
    for (const [k, signs] of [[0, ['n']], [1, ['w', '|w|']], [2, ['x', 'z', 'y ≠ ε', '|xy| ≤ n', 'xy^iz ∈ L', 'r']], [3, [{ 0: 'xz', 2: 'xyyz', 3: 'xyyyz' }[i]]]]) for (const s of signs) { assert.ok(l[k].join(' ').includes(s), `${s} stands in line ${k + 1}`); assert.ok(new RegExp(`(^|\\n)${s.replace(/[|^]/g, '\\$&')}: `).test(under[k]), `${s} is explained: ${under[k]}`); }
    assert.equal(/εδώ τίποτα/.test(under[2]), p === 0);
  }
  assert.match(record(1, 'AB', 2).lines[3][0], /^Για i = 2: xyyz = a\^\{n\+r\}b\^n\. Τα a είναι περισσότερα από τα b/); assert.match(record(2, 'BA', 0).lines[3][0], /b\^\{n−r\}a\^n\. Τα b είναι λιγότερα από τα a/);
});

/* ---------- The match ---------- */
const KEY = { a: 'left', b: 'right', '^': 'up' };
/** What waits for E: his lines and the steps of the proof. */
const windows = beats => beats.filter(b => b.do === 'line' || b.do === 'turn').length;
function player() {
  const m = createMatch(), heard = [], g = {
    m, heard, take(beats) { for (const b of beats) { if (b.text) heard.push(b.text); check(m, b); } g.last = beats; if (beats.length) assert.deepEqual(beats.at(-1).show, structuredClone(m.show), 'the last beat is the picture as it stands'); one(m); return beats.filter(b => b.text).map(b => b.text); },
    write(w) { const t = []; if (m.word) g.take(m.clear()); for (const c of w) t.push(...g.take(m.press(KEY[c]))); return t; }, give: w => { g.write(w); return g.take(m.go()); },
    say(i) { assert.equal(m.phase, 'times', `it is not his turn to say how often: ${heard.at(-1)}`); while (m.show.times !== i) g.take(m.press(m.show.times < i ? 'right' : 'left')); return g.take(m.go()); }, win() { const w = m.plain, i = [0, 2, 3].find(i => !has(m.level, times(w, m.cut, i))); assert.notEqual(i, undefined, `${w} could be won`); return g.say(i); }
  }; return g;
}
/** Exactly one thing is waited for, and it is written on the button. */
function one(m) {
  const v = m.move(); if (m.phase === 'idle') return void assert.equal(v.big, '');
  assert.ok(v.big, `${m.phase} has a move`); assert.equal(!!v.cross, m.phase !== 'over'); assert.ok(m.task().text && m.task(true).text); if (v.off) assert.ok(m.phase === 'times' || m.phase === 'cut');
}
/** What the picture shows is true. */
function check(m, { show, ...b }) {
  const plain = show.cells.filter(c => !c.pow).length === show.cells.length ? show.cells.map(c => c.c).join('') : null;
  assert.ok(show.cells.length <= 24, `never more than 24 letters: ${show.cells.length}`); assert.equal(new Set(show.cells.map(c => c.id)).size, show.cells.length, 'every tile is one'); assert.equal(show.slabs.length, 4);
  if (plain !== null && show.frame !== 'idle') { assert.equal(show.frame === 'in', IN[show.level](plain), `${show.level} «${plain}» is ${show.frame}`); assert.ok(show.note.startsWith(show.frame === 'in' ? 'ανήκει' : 'δεν ανήκει'), show.note); }
  /* What the player has said stays what he has said, until the row is his again. If the row shows another number, it is he who shows it, and he has just said which. */
  if (b.do === 'solid') m.told = m.side === 'south' ? { i: show.times, call: '' } : null; else if (['back', 'level', 'walk', 'write'].includes(b.do)) m.told = null;
  if (m.told) {
    if (b.do === 'call') m.told.call = b.text; assert.match(show.slabs[3], new RegExp(`^i = ${m.told.i}( |$)`), `he said ${m.told.i}, and his slab says ${show.slabs[3]}`);
    if (b.do === 'again') { assert.equal(show.had, show.times !== m.told.i, `i = ${show.times}, and he said ${m.told.i}`); if (show.had) assert.ok(m.told.call.startsWith(`Κι αν έλεγες ${show.times}`), m.told.call); }
    if (b.do === 'line') assert.deepEqual([show.times, show.had], [m.told.i, false], 'and while he says why, the row is that of the player');
  } else if (show.had) assert.ok(b.do !== 'line' || b.text === WON.trick);
  for (const w of [...(b.text ?? '').matchAll(/(?:Η|Στην|είναι η) ([ab]+)\b/g)].map(m => m[1])) if (/δεν ανήκει/.test(b.text)) assert.ok(!IN[show.level](w), b.text);
  for (const [, w, x, y] of (b.text ?? '').matchAll(/Η ([ab]+) έχει (\d+) a και (\d+) b/g)) assert.deepEqual([num(w, 'a'), num(w, 'b')], [+x, +y], b.text);
}
const level = (g, k) => { g.take(g.m.stand()); if (g.m.level !== k) g.take(g.m.choose(k)); };

test('from the first level to the last', () => {
  const g = player(), { m } = g;
  let t = g.take(m.stand()); assert.equal(t.length, 3); assert.equal(t.at(-1), CALL.say(3)); assert.match(m.task().text, /τουλάχιστον 3 γράμματα/); assert.equal(m.move().cross.up, '', 'no n yet'); assert.equal(m.move().swap, '', 'and nothing about squares');
  assert.deepEqual(g.give('ab'), [NO.short('ab', 3)]); assert.deepEqual(g.give('aab'), ['Η aab δεν ανήκει στη γλώσσα: έχει 2 a και 1 b. Η λέξη που δίνεις πρέπει να ανήκει.']); assert.deepEqual(g.give('abab'), ['Στην abab ένα a είναι μετά από b.']);
  /* aabb and 0: his. The word was good, so it stays. */
  g.give('aabb'); assert.equal(m.phase, 'times'); assert.deepEqual(g.take(m.go()), [NO.one]); t = g.say(0); assert.ok(t.includes(LOST.even('ab')) && t.includes(LOST.other)); assert.equal(t.at(-1), CALL.still(3)); assert.equal(m.word, 'aabb'); assert.equal(m.show.marks.him, 1); assert.ok(!m.can);
  g.take(m.go()); t = g.say(2); assert.deepEqual(t, [CALL.out, 'Στην aababb ένα a είναι μετά από b.', CALL.next(3)]); assert.equal(windows(g.last), 1); assert.equal(m.show.n, null); assert.equal(m.show.slabs[0], UNSAID); assert.equal(m.word, '', 'the old word would only lose now, so nobody gives it by accident'); assert.equal(m.move().cross.up, '', 'the n comes when he sees what it is for');
  t = g.give('aaabbb'); assert.deepEqual(t.slice(0, 1), [CALL.say(7)]); assert.ok(t.includes('Η λέξη σου έχει 6 γράμματα. Θέλω τουλάχιστον 7.') && t.includes(POWER)); assert.equal(m.move().cross.up, 'ⁿ'); assert.ok(m.show.power); t = g.give('aaaabbbb'); assert.equal(t[0], CALL.every(9)); assert.ok(t.some(l => /πάτα ⁿ/.test(l)));
  assert.match(g.give('a^bbb')[0], /Με n = 1 η λέξη σου είναι η abbb, και δεν ανήκει: έχει 1 a και 3 b/);
  g.give('a^b^'); assert.equal(m.plain, 'aaaaaabbbbbb'); t = g.say(3); assert.deepEqual(t, [CALL.out, WON.level[1], CALL.won[1]]); assert.equal(windows(g.last), 1); assert.equal(m.phase, 'over'); assert.equal(m.show.turned, 0, 'no proof before its words have been explained'); assert.ok(!t.some(l => /κανονική|Θεώρημα/.test(l))); assert.equal(m.show.lines.length, 0); assert.equal(m.move().big, 'Επίπεδο 2');
  /* Level 2. */
  t = g.take(m.go()); assert.match(t[2], /Στην προηγούμενη γλώσσα έχασα/); assert.equal(t.at(-1), CALL.say(4)); assert.equal(m.move().cross.up, '', 'he says a number, so the word is of letters');
  t = g.give('abab'); assert.ok(t.includes(CALL.held)); t = g.say(2); assert.deepEqual(t.slice(0, 4), [CALL.in, CALL.had(0), CALL.had(3), LOST.pair('ab')[0]]); assert.ok(t.includes(LOST.word)); assert.deepEqual(g.last.filter(b => b.do === 'again').map(b => [b.show.times, b.show.had, b.show.slabs[3]]), [[0, true, 'i = 2'], [3, true, 'i = 2'], [2, false, 'i = 2']], 'he shows the others, and it ends on what was said'); assert.equal(m.word, '', 'it cannot win'); t = g.give('abab'); assert.ok(t.includes(CALL.same)); t = g.say(0); assert.ok(t.includes(LOST.beside(4))); g.give('aaabbb'); t = g.say(0); assert.ok(t.includes(LOST.try2(4)));
  g.give('bbbbaaaa'); t = g.say(0); assert.ok(t.includes(WON.front(4, 'b')), 'nobody has said yet what «the same» would be'); assert.ok(!t.includes(WON.trick), 'he has met it himself'); assert.equal(t.at(-1), CALL.next(4)); assert.equal(windows(g.last), 1);
  t = g.give('aaaabbbb'); assert.equal(t[0], CALL.say(5)); t = g.say(3); assert.ok(t.includes(LOST.lead(4, 5))); t = g.give('aba^b^'); assert.equal(t[0], CALL.say(2)); t = g.say(0); assert.ok(t.includes(LOST.unlike(2)));
  g.give('b^a^'); t = g.win(); assert.deepEqual(t.slice(1), [WON.level[2], ...PROOF]); assert.equal(windows(g.last), 5); assert.equal(m.show.slabs[1], 'w = b^na^n'); assert.equal(m.show.turned, 4); assert.equal(m.show.lines.length, 6);
  /* The proof: the row is each time what the move had made of it. */
  const turns = g.last.filter(b => b.do === 'turn').map(b => [b.show.cells.map(c => c.c).join(''), b.show.frame, b.show.light, b.show.lines.length]), w = 'bbbbbbaaaaaa'; assert.deepEqual(turns.slice(0, 3), [['', 'idle', 1, 3], [w, 'in', 2, 1], [w, 'idle', 3, 1]], 'and beside it only the lines of this move'); assert.equal(g.last.find(b => b.do === 'turn').show.lines[0], PAPER); assert.ok(!m.show.lines.includes(PAPER), 'which is no line of the proof'); assert.deepEqual(turns[3].slice(1), ['out', 4, 2]); assert.ok(g.last.filter(b => b.do === 'turn').every(b => b.show.notes.length)); assert.equal(m.show.notes.length, 0);
  /* Level 3: nobody goes through the round with a number a third time. */
  t = g.take(m.go()); assert.deepEqual(t, [BEGINS[3], CALL.unsaid]); assert.equal(m.move().cross.up, 'ⁿ'); assert.match(g.give('a^b^')[0], /δεν ανήκει/); t = g.give('aaabb'); assert.equal(t[0], CALL.say(6)); t = g.give('a^a^b^'); assert.equal(t[0], CALL.say(2)); t = g.say(2); assert.ok(t.includes(LOST.spareAt('aaaabb', 2)));
  t = g.give('aa^b^'); assert.equal(m.plain, 'aaaaaabbbbb'); t = g.say(2); assert.ok(t.includes(LOST.added)); g.take(m.go()); t = g.say(0); assert.ok(!t.includes(CALL.more), 'he has seen that himself'); assert.equal(m.phase, 'over'); assert.equal(m.show.slabs[3], 'i = 0 · a^{n+1−r}b^n ∉ L');
  /* The second proof: only the lines that are other ones than in the first. */
  const same = g.last.filter(b => b.do === 'turn'), whole = record(3, 'aAB', 0).lines, rest = [whole[1][0], whole[2][0], whole[3][0]]; assert.deepEqual(same.map(b => [b.k, b.show.lines]), rest.map((l, i) => [i + 1, [SAME.head(3), l]]), 'the first was with b in front, so the piece is another too'); assert.deepEqual(m.show.lines, [SAME.head(3), ...rest]); assert.equal(m.show.turned, 4); assert.equal(t.at(-1), CALL.won[3]);
  /* Level 4: from his own square nothing wins, and nobody tells him so at once. */
  t = g.take(m.go()); assert.deepEqual(t, [BEGINS[4], CHOICE, CALL.say(3)]); assert.ok(m.can); assert.equal(m.move().swap, 'Πάρε τη θέση του'); g.give('abba'); t = g.say(0); assert.ok(t.includes(LOST.second('b'))); assert.match(m.task().text, /^Έχει δίκιο;/); g.give('aabaa'); t = g.say(2); assert.ok(t.includes(LOST.doubled('a')) && !t.includes(LOST.maybe)); t = g.give('a^ba^'); assert.ok(t.includes(WON.mine(2))); t = g.say(0); assert.ok(t.includes(LOST.maybe));
  t = g.take(m.swap()); assert.deepEqual(t, THERE.rules); assert.equal(m.phase, 'number'); assert.equal(m.move().swap, 'Γύρνα στη θέση σου'); while (m.move().middle !== '3') g.take(m.press('right')); g.take(m.go()); assert.equal(m.plain, 'abbba'); assert.deepEqual(g.take(m.go()), [NO.where], 'whoever only presses on has not cut'); g.take(m.press('up')); g.take(m.press('down')); t = g.take(m.go()); assert.ok(t.includes(THERE.front('bbba')));
  g.take(m.go()); assert.equal(m.plain, 'baaab'); assert.deepEqual(m.cut, { p: 0, q: 1 }, 'the bracket does not stay where it was'); g.take(m.press('right')); t = g.take(m.go()); assert.deepEqual(g.last.filter(b => b.do === 'write').map(b => b.w), ['abbba', 'babab']); assert.equal(g.last.filter(b => b.do === 'again').length, 9);
  assert.deepEqual(t.slice(-4), [...WON.found, CALL.won[4]]); assert.equal(windows(g.last), 3); assert.equal(g.last.find(b => b.text === WON.found[2]).show.board, 'over', 'the expression stands there when he speaks of it'); assert.equal(m.phase, 'over'); assert.equal(m.show.board, 'over'); assert.ok(m.all); assert.equal(m.move().big, 'Από την αρχή'); assert.doesNotMatch(Object.values(m.task()).join(), /επόμενη/);
  /* Up, and the floor is ready for the next time. */
  g.take(m.rise()); assert.deepEqual([m.side, m.show.side, m.show.cells.length, m.show.bar, m.show.frame], ['south', 'south', 0, null, 'idle']); assert.match(m.task().text, /από την αρχή/); g.take(m.stand());
  t = g.take(m.go()); assert.deepEqual([m.level, m.side, t.at(-1)], [1, 'south', CALL.say(4)], 'and at once again, with another number');
});

test('whoever repeats the word of the first level sees on the second what he has missed, and on the third that more does not help', () => {
  const g = player(), { m } = g; g.take(m.stand()); g.give('aabb'); g.say(2); g.give('ab'); g.give('a^b^'); g.say(0); g.take(m.go()); g.give('aaaabbbb'); let t = g.say(0); assert.ok(t.includes(CALL.what('abab')) && t.includes(WON.trick)); assert.deepEqual(g.last.filter(b => b.do === 'again').map(b => [b.show.cells.length, b.show.had, b.show.slabs[3]]), [2, 6, 8].map(k => [k, true, '4 · φορές i'])); assert.equal(m.show.marks.him, 0); assert.equal(windows(g.last), 2);
  g.give('a^b^'); t = g.say(0); assert.ok(!t.includes(WON.trick)); assert.equal(m.phase, 'over'); g.take(m.go()); g.give('aa^b^'); t = g.say(0); assert.ok(t.includes(CALL.more)); assert.equal(m.show.frame, 'out'); assert.equal(m.show.times, 0);
  const more = record(3, 'aAB', 0).lines; assert.deepEqual(g.last.filter(b => b.do === 'turn').map(b => [b.k, b.show.lines]), [[1, [SAME.head(2), more[1][0]]], [3, [SAME.head(2), more[3][0]]]], 'only the word and what becomes of it are other ones'); assert.equal(windows(g.last), 3); assert.deepEqual(m.show.lines, [SAME.head(2), more[1][0], more[3][0]]);
  g.take(m.choose(1)); g.give('aabb'); g.say(2); g.give('a^b^'); g.say(2); assert.equal(m.show.turned, 4, 'now its words are known, so the first level is written too'); assert.deepEqual(m.show.lines, [SAME.head(2), record(1, 'AB', 2).lines[1][0], record(1, 'AB', 2).lines[3][0]]);
  /* The very same again: there is nothing to press away. */
  g.take(m.choose(2)); g.give('aaabbb'); g.say(0); g.give('a^b^'); t = g.say(0); assert.equal(t.at(-1), SAME.all); assert.deepEqual([windows(g.last), m.show.lines.length], [1, 0]);
});

test('level 3 before the others: he cuts against the habit, and says so. On the right word with too few a the lines say what is so', () => {
  const g = player(), { m } = g; level(g, 3); g.give('aaaaabbbb'); g.say(2); g.give('aaabb'); g.say(0); /* he has a habit only from the last number that was said: 2, so 0 wins */
  const h = player(); level(h, 3); h.give('aaaab'); h.say(0); h.give('aaabb'); assert.equal(h.m.plain.slice(h.m.cut.p, h.m.cut.q), 'ab'); let t = h.say(0); assert.ok(t.includes(LOST.took('ab')) && t.includes(LOST.habit)); h.take(h.m.go()); t = h.say(0); assert.ok(t.includes(LOST.fill(4))); h.take(h.m.go()); t = h.say(2); assert.equal(t[0], CALL.saw); assert.equal(windows(h.last), 1);
});

test('whoever begins with the last level can finish it, and nobody is told more than he can take before his first word', () => {
  for (const k of [2, 3, 4]) { const g = player(), t = g.take(g.m.choose(k)); assert.equal(t.length, 3, 'how the game goes, and his number'); }
  const g = player(), { m } = g; g.take(m.choose(4)); assert.ok(!m.can); g.give('aba'); const t = g.say(0); assert.ok(t.some(l => /^Κανονική λέμε/.test(l)), 'what regular means comes before the second round'); assert.ok(t.includes(CHOICE)); assert.ok(m.can); g.take(m.swap());
  g.take(m.go()); g.take(m.press('right')); g.take(m.go()); assert.equal(m.phase, 'over'); assert.equal(m.move().big, 'Επίπεδο 1');
});

test('on his square: a cut that only looks good meets the one word that breaks it, n = 1 is no use, and one can go back', () => {
  const g = player(), { m } = g; level(g, 1); g.give('aabb'); g.say(2); assert.deepEqual(g.take(m.swap()), [], 'not on the first level'); g.take(m.choose(4)); g.take(m.swap()); g.take(m.go()); g.take(m.touch(2)); let t = g.take(m.go()); assert.equal(m.phase, 'number'); assert.ok(t.includes(CALL.other) && t.includes(THERE.back('ab')));
  g.take(m.press('left')); g.take(m.press('left')); g.take(m.go()); assert.equal(m.number, 1); g.take(m.touch(0)); t = g.take(m.go()); assert.ok(t.includes(THERE.one)); t = g.take(m.swap()); assert.equal(t[0], CALL.home); assert.deepEqual([m.phase, m.side, m.word], ['word', 'south', '']);
});

/** Through the levels before this one, as a player gets there. */
function through(g, k) {
  const { m } = g; g.take(m.stand());
  for (const [list, i] of [[['aabb', 'ab', 'a^b^'], 2], [['aaaabbbb', 'a^b^'], 0], [['aa^b^'], 0]].slice(0, k - 1)) { for (const w of list) { g.give(w); if (m.phase === 'times') g.say(i); } assert.equal(m.phase, 'over'); g.take(m.go()); }
  assert.equal(m.level, k);
}
/** From here on with nothing but what stands on the buttons: the shortest way to a big button that answers, as the keys to it, or null. make() → the same player at this point again. */
function way(make, deep = 2) {
  for (const keys of ['', ...words(1, deep, 'LRUD')]) {
    const g = make(), { m } = g; if ([...keys].every(k => { const at = { L: 'left', R: 'right', U: 'up', D: 'down' }[k]; if (!m.move().cross?.[at]) return false; g.take(m.press(at)); return true; }) && !m.move().off) return { g, keys };
  }
  return null;
}
test('with the keys alone one gets on everywhere: where only one thing is left to choose it is chosen, and no button is there that does nothing', () => {
  /* In his place, every number there is: with 1 only the first letter may be cut, and it lies there already. */
  for (const t of [0, 1]) for (let n = 1; n <= 5; n++) {
    const make = () => { const g = player(), { m } = g; level(g, 1); g.give('aabb'); g.say(2); g.take(m.choose(4)); g.take(m.swap()); if (t) { g.take(m.go()); g.take(m.press('up')); g.take(m.go()); assert.equal(m.phase, 'number'); } for (let i = 0; i < 9 && m.move().middle !== String(n); i++) g.take(m.press(+m.move().middle < n ? 'right' : 'left')); g.take(m.go()); assert.deepEqual([m.phase, m.number], ['cut', n]); return g; };
    const on = way(make); assert.ok(on, `n = ${n}: nothing one can press lets him cut`); assert.equal(on.keys, n === 1 ? '' : 'R', `n = ${n}`); assert.equal(on.g.m.move().big, 'Κόβω εδώ');
    const { m } = make(), { cross } = m.move(); if (n === 1) assert.deepEqual(Object.values(cross), ['', '', '', ''], 'nothing can be moved, so nothing says it could'); else assert.ok(Object.values(cross).every(Boolean));
    const said = on.g.take(on.g.m.go()); assert.notEqual(on.g.m.phase, 'cut'); assert.equal(said.includes(THERE.one), n === 1, 'and he says why a larger number is better');
  }
  /* On his own square, every level, with and without a number: how often is always his to choose, and there is always a word. */
  for (const [k, w] of [[1, 'ab'], [1, 'aabb'], [2, 'abab'], [2, 'aaaabbbb'], [3, 'aaaab'], [3, 'aaaaabbbb'], [4, 'aba'], [4, 'aabaa']]) {
    const make = () => { const g = player(); level(g, k); g.give(w.length < 4 && k === 1 ? 'aabb' : w); assert.equal(g.m.phase, 'times', `${k} ${w}`); return g; }, on = way(make); assert.ok(on && on.keys.length === 1, `${k} ${w}`); on.g.take(on.g.m.go()); assert.notEqual(on.g.m.phase, 'times');
  }
});

test('what he is shown goes before what is over: while the cut is tried on his other words nobody is asked to begin again', () => {
  const g = player(), { m } = g; through(g, 4); g.take(m.swap()); g.take(m.go()); g.take(m.press('right')); const before = m.task(true); g.take(m.go()); assert.deepEqual([m.phase, m.all], ['over', true]);
  assert.equal(before.text, TASK.holds); for (const touch of [false, true]) assert.deepEqual(m.task(true, touch), before, 'the whole box is what it was while he tries it'); assert.match(m.task(false).text, /από την αρχή/); assert.match(m.task(false, true).text, /«Από την αρχή»/);
});

test('a level is offered once the one before it is won, and while a round waits none is', () => {
  const g = player(), { m } = g, offers = () => [1, 2, 3, 4].filter(k => m.offers(k)); assert.deepEqual(offers(), [1]);
  g.take(m.stand()); assert.deepEqual(offers(), []); g.write('aab'); g.take(m.rise()); assert.deepEqual(offers(), [], 'up in the middle of a word'); assert.match(m.task().text, /ο γύρος περιμένει/); g.take(m.away()); assert.deepEqual(offers(), [], 'and gone from the place'); assert.match(m.task().text, /ο γύρος περιμένει/);
  g.take(m.stand()); g.give('aabb'); g.say(2); assert.deepEqual(offers(), []); g.give('ab'); g.give('a^b^'); g.say(2); assert.equal(m.phase, 'over'); assert.deepEqual(offers(), [1, 2]); g.take(m.rise()); assert.deepEqual(offers(), [1, 2]); assert.match(m.task().text, /επίπεδο 2/);
  g.take(m.stand()); g.take(m.go()); assert.deepEqual([m.level, offers()], [2, []]);
});

test('the theorem goes one way only: nobody is told that a language is regular because nothing beats him', () => {
  /* {a^k b^m c^m | k ≥ 1} ∪ {b^m c^k}: not regular, and still y = the first letter holds in every word of it, so nobody could ever win. */
  const odd = w => /^a+(b*)(c*)$/.test(w) && num(w, 'b') === num(w, 'c') || /^b*c*$/.test(w), holds1 = w => { for (let i = 0; i < 9; i++) if (!odd(w[0].repeat(i) + w.slice(1))) return false; return true; }; let seen = 0;
  for (const w of words(1, 8, 'abc')) if (odd(w)) { seen++; assert.ok(holds1(w), w); } assert.ok(seen > 40);
  /* So this is what he says, before the first word of the last level, when three words have lost, when none can win, and when a cut has held. */
  assert.match(CHOICE, /Αν βρεις λέξη που με νικάει με κάθε αριθμό, η γλώσσα δεν είναι κανονική\. Αν δεν βρεις, δεν έχεις δείξει ακόμα τίποτα\./); assert.match(TASK.last, /Αν δεν βρεις, δεν έχεις δείξει ακόμα τίποτα\.$/);
  assert.match(LOST.maybe, /δεν δείχνει ακόμα/); assert.match(LOST.none, /Ούτε αυτό δείχνει ότι είναι κανονική/); assert.match(WON.found[0], /δεν δείχνει ακόμα ότι η γλώσσα είναι κανονική/); assert.match(WON.found[2], /έκφραση ή με αυτόματο/);
  const g = player(), { m } = g; g.take(m.choose(4)); for (const w of ['aba', 'abba', 'aabaa', 'babab', 'aba', 'a^ba^']) { g.give(w); g.say(2); } for (const l of [LOST.maybe, LOST.none]) assert.ok(g.heard.includes(l), l); assert.ok(!g.heard.some(l => /νικάει/.test(l) && /άρα/.test(l)));
});

test('in the middle: off the square, on it, gone from the place, another level, the same again', () => {
  const g = player(), { m } = g; g.take(m.stand()); g.write('aab'); assert.deepEqual(g.take(m.rise()), [CALL.wait]); assert.match(m.task().text, /ο γύρος περιμένει/); assert.deepEqual(g.take(m.stand()), [CALL.on]); assert.equal(m.word, 'aab');
  g.give('aaabbb'); const c = m.cut; g.take(m.rise()); g.take(m.stand()); assert.equal(m.phase, 'times'); assert.deepEqual(m.cut, c);
  g.take(m.away()); assert.equal(m.phase, 'idle'); assert.deepEqual(m.show.marks, { you: 0, him: 0 }); assert.equal(m.word, 'aaabbb'); let t = g.take(m.stand()); assert.deepEqual(t, [CALL.on, CALL.say(3)]); assert.equal(m.phase, 'word');
  g.take(m.go()); g.take(m.choose(3)); assert.equal(m.word, ''); t = g.take(m.choose(3)); assert.equal(t[0], CALL.again(3)); assert.equal(t.at(-1), CALL.say(3));
  g.take(m.choose(4)); g.give('aba'); g.say(0); g.take(m.swap()); g.take(m.go()); assert.equal(g.take(m.swap())[0], CALL.drop); g.take(m.swap()); t = g.take(m.choose(2)); assert.ok(t.includes(CALL.home)); assert.equal(m.side, 'south');
  g.take(m.away()); g.take(m.away()); assert.equal(m.phase, 'idle');
});

test('the limits: thirteen letters, n on nothing, below 0, above 3, a cut beyond the line, a finger on the word', () => {
  const g = player(), { m } = g; g.take(m.stand()); assert.deepEqual(g.take(m.press('down')).length, 0); assert.equal(g.last[0].do, 'no'); g.write('aaaaaabbbbbb'); assert.deepEqual(g.take(m.press('left')), [NO.full]); g.give('aabb'); assert.deepEqual(g.take(m.press('up')), []); g.take(m.press('left')); assert.deepEqual(g.take(m.press('left')), [NO.under]); for (let i = 0; i < 3; i++) g.take(m.press('right')); assert.deepEqual(g.take(m.press('right')), [NO.over]); g.take(m.go()); assert.deepEqual(g.take(m.press('up')), []); g.give('ab');
  g.take(m.clear()); assert.deepEqual(g.take(m.press('up')), [NO.alone]); g.write('aaaaabbbbbb'.slice(0, 11)); g.take(m.press('up')); assert.equal(m.word, 'aaaaabbbbbB'); assert.deepEqual(g.take(m.press('left')), [NO.full]); g.take(m.press('up')); assert.equal(m.word, 'aaaaabbbbbb');
  g.take(m.choose(4)); g.give('aba'); g.say(0); g.take(m.swap()); g.take(m.go()); assert.equal(m.number, 3); g.take(m.touch(2)); assert.deepEqual(m.cut, { p: 2, q: 3 }); g.take(m.touch(1)); assert.deepEqual(m.cut, { p: 1, q: 3 }); g.take(m.touch(3)); assert.equal(g.last[0].do, 'no'); g.take(m.press('right')); assert.equal(g.last[0].do, 'no'); g.take(m.press('up')); assert.deepEqual(m.cut, { p: 0, q: 3 }); g.take(m.press('up')); assert.equal(g.last[0].do, 'no');
});

test('three hundred evenings by dice: it never throws, never waits for nothing, says nothing that is not so, and nobody wins the fourth level from his own square', () => {
  let seed = 5; const dice = n => { seed = seed * 16807 % 2147483647; return seed % n; }, GOOD = { 1: ['aabb', 'aaabbb', 'a^b^', 'aa^bb^', 'ab'], 2: ['abab', 'aaaabbbb', 'a^b^', 'b^a^', 'aba^b^', 'aaaaabbbbb'], 3: ['aaaab', 'aaabb', 'aaaaabbbb', 'aa^b^', 'a^a^b^', 'a^a', 'aab'], 4: ['abba', 'aba', 'aabaa', 'ab^a', 'a^', 'babab'] }, ends = new Set(), lost = new Set();
  for (let e = 0; e < 300; e++) {
    const g = player(), { m } = g; g.take(m.stand());
    for (let k = 0; k < 60; k++) {
      const x = dice(40), was = [m.level, m.side, m.phase].join(' ');
      if (x < 2) { g.take(m.rise()); g.take(m.stand()); } else if (x === 2) { g.take(m.away()); g.take(m.stand()); } else if (x === 3) g.take(m.choose(1 + dice(4))); else if (x < 7) g.take(m.swap()); else if (x < 9) g.take(m.clear()); else if (x === 9) g.take(m.touch(dice(14)));
      else if (m.phase === 'word' && x < 30) g.give(GOOD[m.level][dice(GOOD[m.level].length)]); else if (m.phase === 'times' && x < 30) g.say([0, 2, 3][dice(3)]); else if (m.phase === 'cut' && x < 26) { g.take(m.touch(Math.min(1, m.number - 1))); g.take(m.go()); } else if (x < 36) g.take(m.press(['left', 'right', 'up', 'down'][dice(4)])); else g.take(m.go());
      if (m.phase === 'over' && !was.endsWith('over')) { ends.add(m.level); if (m.level === 4) assert.equal(was, '4 north cut'); }
    }
    for (const l of g.heard) { assert.doesNotMatch(l, /undefined|null|NaN|\[object/); lost.add(l.replace(/\b[ab]+\b|\d+/g, '#')); }
  }
  assert.deepEqual([...ends].sort(), [1, 2, 3, 4]); assert.ok(lost.size > 70, `${lost.size} different things were said`);
});

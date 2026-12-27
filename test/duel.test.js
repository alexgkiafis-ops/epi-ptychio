/* Every word that fits on the floor, then the whole worked game. The independent checks below try even returns before n,
   and read the changed word on the actual arrows that were drawn. No second machine gets to choose a different answer. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOTH, EVEN, RIGHT, TIMES, boundary, middle, counts, cut, first, has, judge, machine, number, powered, proof, reads, room, times, tries, unroll } from '../src/trials/duel/rules.js';
import { createMatch } from '../src/trials/duel/match.js';
import { BANNER, BIG, CALL, KEYS, LINE, NO, TASK, pages, speaker, verdict } from '../src/trials/duel/words.js';

function* words(n, letters = 'ab', w = '') {
  yield w;
  for (const c of letters) if (room(c) <= n) yield* words(n - room(c), letters, w + c);
}
const mirror = w => [...w].reverse().join('');
const right = (l, w) => l === 6 ? !!w && 2 * w.replaceAll('b', '').length === w.length : l === 5 ? /^(b|ab*a)*$/.test(w) : l === 4 ? !w || w[0] === w.at(-1) : l === 3 ? !!w && w === mirror(w) :
  !!w && /^a*b*$/.test(w) && (l === 1 ? w === 'a'.repeat(w.length / 2) + 'b'.repeat(w.length / 2) : 2 * w.lastIndexOf('a') + 2 > w.length);
const change = (w, p, q, i) => w.slice(0, p - 1) + w.slice(p - 1, q).repeat(i) + w.slice(q);
const last = (m, w) => reads(m, w).run.at(-1);
function check(w, n, p, ks = TIMES) {
  const { arrows, run, loop } = machine(w, n, p);
  assert.equal(new Set(arrows.map(a => a.from + a.c)).size, arrows.length);
  assert.deepEqual(run.slice(0, n), Array.from({ length: Math.min(w.length + 1, n) }, (_, i) => i + 1));
  assert.deepEqual(loop, n > w.length ? null : { p, q: n });
  assert.equal(last(arrows, w), run.at(-1));
  if (loop) for (const k of ks) assert.equal(last(arrows, change(w, p, n, k)), run.at(-1));
}
test('every word through eight, number and return, including returns to the last circle itself', () => {
  let total = 0;
  for (const w of words(8)) for (let n = 1; n <= w.length; n++) for (let p = 1; p <= n; p++) { check(w, n, p); total++; }
  assert.equal(total, 14846);
  assert.throws(() => reads([], 'a'), /arrow/);
});
test('two circles from either square, five from the north, including the word with no letters', () => {
  let total = 0, repeated = 0;
  for (const w of words(14)) {
    const { run, loop, yes } = reads(RIGHT, w);
    assert.equal(yes, right(4, w)); assert.equal(yes, has(4, w)); assert.ok(reads(BOTH, w).yes);
    if (w.length <= 9 && loop) {
      repeated++;
      for (const k of [0, 2, 3, 4]) {
        const v = times(w, loop, k); assert.equal(last(RIGHT, v), run.at(-1)); assert.equal(right(4, v), yes);
      }
    }
    if (!yes || w.length > 12 || w.length < 2) continue;
    total++;
    const c = cut(4, w, 2); assert.equal(c.p, 2); assert.equal(c.q, 2);
    for (const k of counts(w, c)) assert.ok(right(4, times(w, c, k)));
  }
  assert.equal(total, 4094); assert.equal(repeated, 1018);
  assert.equal(new Set(['', 'a', 'ab', 'b', 'ba'].map(w => last(RIGHT, w))).size, 5);
  assert.deepEqual(first(reads(RIGHT, 'abba').run), { p: 3, q: 3 });
});
test('both tables, including the last letter alone on a crowded row', () => {
  for (const [l, r, n, p, lists] of [
    [1, 'AB', 4, 3, [[5, 6], [5, 6], [5, 6]]], [1, 'aABb', 3, 2, [[4, 5], [4, 5], [4, 5]]],
    [2, 'AaB', 3, 2, [[4]]], [2, 'aAB', 3, 2, [[4]]], [2, 'A', 2, 2], [2, 'AaaB', 1, 1],
    [3, 'aBa', 2, 2], [3, 'bAb', 2, 2], [3, 'A', 2, 2], [3, 'aaBaa', 3, 3], [3, 'abAba', 3, 3],
    [3, 'AbA', 3, 2, [[], [], []]], [3, 'BaB', 3, 2, [[], [], []]],
    [3, 'AbbA', 3, 2, [[], [], []]], [3, 'ABA', 2, 1, [[], [], []]]
  ]) {
    assert.equal(number(l, r).n, n, r); assert.equal(cut(l, unroll(r, n), n).p, p, r);
    lists?.forEach((list, i) => assert.deepEqual(tries(l, r, n, TIMES[i]).map(a => a.n), list, r));
    if (lists) for (let m = 1; m <= 6; m++) for (let j = 1; j <= m; j++) for (const k of TIMES)
      assert.equal(right(l, change(unroll(r, m), j, m, k)), l === 2 && k > 1, r);
  }
  assert.deepEqual(cut(1, 'aabb', 3), { p: 2, q: 3, immune: false, wins: [2, 3] });
  for (let n = 5; n <= 6; n++) assert.deepEqual(number(3, 'a'.repeat(n - 1) + 'B' + 'a'.repeat(n - 1)), { n, how: 'long' });
  assert.equal(verdict(1, 'Abb', judge(1, 'Abb')), '✗ π.χ. με 1 κύκλο: abb');
  assert.equal(verdict(3, 'AB', judge(3, 'AB')), '✗ ανάποδα: bⁿaⁿ');
});

/* For these words, before the line there are only a's on 1 and 2. On 3 removing a bracket already decides:
   xz and xyz both read backwards the same iff the two ends match up to the shorter one and the middle commutes with the repetition. */
function saving(l, w, n) {
  for (let q = 1; q <= n; q++) for (let p = 1; p <= q; p++) {
    if (p === 1 && q === w.length) continue;
    const v = change(w, p, q, 0);
    if (l === 3 ? v === mirror(v) : right(l, v)) return true;
  }
  return false;
}
test('all written words that fit, even the ones whose first saving number is too large to play', () => {
  const left = [0, 0];
  const result = {}, tally = [0, 0, 0, 0]; let fallback = 0;
  for (const r of words(12, 'abAB')) for (const l of [1, 2, 3]) {
    const j = judge(l, r);
    if (!j.in) { assert.ok(!right(l, j.w)); continue; }
    tally[l]++;
    const { n, how } = number(l, r), w = unroll(r, n);
    if (!powered(r)) { assert.equal(n, w.length + 1); check(w, n); continue; }
    if (l === 3 && r.length <= 7) {
      const first = middle(r).from, wins = boundary(r, n) <= first;
      assert.equal(wins, how === 'show', r);
      left[Number(wins)]++;
      if (wins) for (let m = 1; m <= 13; m++) assert.ok(boundary(r, m) <= first, r);
    }
    const key = l + how; result[key] = (result[key] ?? 0) + 1;
    if (how === 'show' || r.length <= 7) {
      for (let m = 1; m <= Math.min(24, how === 'show' ? 24 : n); m++) {
        const a = unroll(r, m);
        assert.equal(saving(l, a, m), how !== 'show' && n === m, l + r + m);
      }
    }
    if (how === 'long') { assert.ok(w.length > 12); continue; }
    const c = cut(l, w, n), ks = counts(w, c);
    assert.ok(w.length <= 12); assert.equal(c.immune, how === 'cut'); check(w, n, c.p, ks);
    if (!c.immune) {
      assert.ok(TIMES.every(k => ks.includes(k)));
      if (l === 3 && proof(l, r, 0).plain) fallback++;
    }
    for (const k of ks) {
      const v = change(w, c.p, c.q, k); assert.ok(v.length && v.length <= 12);
      if (right(l, v)) continue;
      assert.equal(how, 'show');
      for (const { n: m, p } of tries(l, r, n, k)) {
        const a = unroll(r, m), b = change(a, p, m, l === 1 ? 0 : k);
        assert.ok(m !== n && a.length <= 12 && b.length > 0 && b.length <= 12 && !right(l, b));
        const path = machine(a, m, p); assert.equal(last(path.arrows, b), path.run.at(-1));
      }
    }
  }
  assert.deepEqual(tally, [0, 108, 2275, 4168]); assert.deepEqual(left, [644, 496]);
  assert.deepEqual(result, { '1show': 102, '2show': 61, '2cut': 2172, '3show': 1614, '3cut': 1806, '3long': 496 });
  assert.equal(fallback, 404);
});

const script = readFileSync(new URL('../docs/script-duel.md', import.meta.url), 'utf8');
const press = (m, s) => [...s].flatMap(c => {
  const a = m.press(({ a: 'left', A: 'left', '-': 'left', b: 'right', B: 'right', '+': 'right', '^': 'up', ' ': 'down' })[c]);
  return /[AB]/.test(c) ? [...a, ...m.press('up')] : a;
});
const said = beats => beats.filter(b => ['no', 'call', 'line'].includes(b.do)).map(b => b.text);
test('the worked game, every circle, banner, tally, call and line, including the machines he tries himself', () => {
  const m = createMatch(), lines = [], waits = [], pauses = Array(6).fill(0);
  function see(list) {
    lines.push(...said(list));
    for (const b of list) {
      const s = b.show, a = s.machine;
      assert.equal(s.n, a.n); assert.equal(s.n ?? 0, a.circles.length);
      if (s.level === 4 && s.n === 2) {
        assert.deepEqual(a.arrows.map(({ from, to, c }) => ({ from, to, c })), BOTH.arrows);
        assert.ok(a.circles.every(c => c.says === 'yes'));
      }
      if (s.level <= 3) assert.ok(a.circles.every(c => c.says !== 'no'));
      if (b.do === 'line') { pauses[s.level - 1]++; assert.ok(!s.demo); }
      if (b.do === 'line' && s.level === 4) waits.push(b.text);
      if (b.do === 'step') assert.equal(a.at, b.to);
      if (b.do === 'banner') {
        const w = s.cells.filter(t => !t.empty).map(t => t.c).join(''), { run } = reads(a.real ? RIGHT : a.arrows, w);
        assert.equal(run.at(-1), a.at); assert.equal(s.frame, right(s.level, w) ? 'in' : 'out');
        assert.equal(a.banner.text === BANNER.lost, s.frame === 'out' && !a.real && s.level !== 5);
      }
    }
  }
  function play(r, n, path, text, tally) {
    see(press(m, r)); const b = m.go(); see(b);
    const own = b.slice(0, b.findIndex(t => t.do === 'banner') + 1), steps = own.filter(t => t.do === 'step' && !t.show.demo), end = b.find(t => t.do === 'banner');
    if (powered(r) && m.level !== 5) {
      assert.equal(b[0].show.n, null);
      assert.equal(b[0].show.line, m.level === 1 ? null : boundary(r, n));
      assert.ok(b.filter(t => t.do === 'unfold' || t.do === 'back').every(t => t.show.line === n));
    }
    assert.equal(steps.map(t => t.to).join(''), path); assert.equal(end.show.n, n);
    assert.equal(end.text, BANNER[text]); assert.equal(end.show.tally, tally);
    assert.equal(own.filter(t => t.do === 'back' && !t.show.demo).length, Number(!/[-+]/.test(r) && !!end.show.machine.loop));
    if (/[-+]/.test(r)) assert.ok(steps.every(t => !t.fresh));
    for (const [j, beat] of b.entries()) if (beat.do === 'grow') {
      const row = b[j - 1].show, expanded = b[j + 1].show;
      assert.equal(Math.abs(beat.n - row.n), 1); assert.equal(row.times, null);
      const written = row.cells.map(t => t.pow ? t.c.toUpperCase() : t.c).join('');
      assert.equal(written, m.sheet(row.level).r); assert.equal(row.bar, null); assert.equal(row.line, boundary(written, beat.n));
      assert.equal(expanded.cells.map(t => t.c).join(''), unroll(written, beat.n));
      assert.equal(Math.abs(expanded.cells.length - unroll(written, row.n).length), row.cells.filter(t => t.pow).length);
      assert.equal(b.slice(j).find(t => t.do === 'send').k, 0);
      assert.ok(b.slice(j).find(t => t.do === 'judge').lost);
    }
  }
  see(m.stand()); assert.equal(m.show.n, 3); assert.equal(m.sheet(1), undefined);
  play('aabb', 3, '2322', 'kept', 'a: 2 · b: 2'); assert.equal(m.move().middle, '1 βόλτα');
  play('+', 3, '232322', 'lost', 'ένα a μετά από b'); assert.deepEqual(m.won, []);
  play('aaabbb', 7, '234567', 'kept', 'a: 3 · b: 3'); assert.ok(m.show.power);
  play('AB', 4, '23433333', 'kept', 'a: 4 · b: 4'); play('-', 4, '233333', 'lost', 'a: 2 · b: 4');
  assert.equal(m.number, 5); play('-', 5, '23444444', 'lost', 'a: 3 · b: 5');
  assert.equal(m.number, 6); play('-', 6, '2345555555', 'lost', 'a: 4 · b: 6');
  assert.equal(m.sheet(1).picture.n, 4); assert.equal(m.show.n, null); assert.equal(m.move().swap, KEYS.sheet); see(m.go());
  play('AaB', 3, '2323333', 'kept', 'a: 4 · b: 3'); const a = structuredClone(m.show.machine);
  play('+', 3, '232323333', 'kept', 'a: 6 · b: 3'); assert.deepEqual(m.show.machine, a); assert.equal(m.task().text, TASK.again);
  play('-', 3, '23333', 'lost', 'a: 2 · b: 3'); see(m.go());
  assert.equal(m.word, 'abba'); assert.equal(m.number, 2);
  for (const char of 'ab^ ') assert.deepEqual(said(press(m, char)), [NO.first]);
  assert.deepEqual(said(m.clear()), [NO.first]);
  play('', 2, '2222', 'kept', 'ανάποδα: abba'); play('-', 2, '222', 'kept', 'ανάποδα: aba');
  play('aBa', 2, '2222', 'kept', 'ανάποδα: abba'); play('-++', 2, '22222', 'kept', 'ανάποδα: abbba');
  play('AbA', 3, '2322323', 'kept', 'ανάποδα: aaabaaa'); play('-', 3, '22323', 'lost', 'ανάποδα: aaaba'); see(m.go());
  assert.equal(m.move().swap, ''); assert.equal(m.move().cross.up, '');
  play('abba', 2, '2222', 'kept', 'ab: 1 · ba: 1'); play('+', 2, '22222', 'kept', 'ab: 1 · ba: 1');
  see(m.swap()); play('ab', 2, '22', 'lost', 'ab: 1 · ba: 0'); assert.equal(m.show.machine.arrows.length, 10);
  play('ab', 5, '21', 'no', 'ab: 1 · ba: 0'); play('abba', 5, '2112', 'kept', 'ab: 1 · ba: 1'); assert.equal(m.show.line, null);
  play('+', 5, '21112', 'kept', 'ab: 1 · ba: 1');
  assert.deepEqual(waits, [CALL.four, CALL.double('b'), ...LINE.change, ...LINE.unmask, CALL.real, ...LINE.seams, LINE.language, ...CALL.end]);
  assert.equal(m.move().big, BIG.level(5)); assert.deepEqual(m.won, [1, 2, 3, 4]);
  see(m.go()); const start = () => [m.task(), m.move(), m.show.power, m.number, m.side], fifth = start();
  play('aa', 2, '21', 'kept', 'a: 2 · b: 0'); play('-', 2, '', 'kept', 'a: 0 · b: 0');
  play('b', 2, '1', 'kept', 'a: 0 · b: 1'); play('+', 2, '11', 'kept', 'a: 0 · b: 2');
  see(m.swap()); play('ab', 2, '22', 'no', 'a: 1 · b: 1'); play('', 2, '', 'kept', 'a: 0 · b: 0');
  assert.equal(m.show.machine.arrows.length, 4); assert.equal(m.move().big, BIG.level(6));
  see(m.go()); assert.deepEqual(start(), fifth);
  play('abAB', 2, '212211', 'kept', 'a: 3 · b: 3'); play('-', 2, '2211', 'kept', 'a: 2 · b: 2');
  play('AB', 4, '23433333', 'kept', 'a: 4 · b: 4'); play('-', 4, '233333', 'lost', 'a: 2 · b: 4');
  assert.equal(m.move().big, BIG.again); assert.deepEqual(m.won, [1, 2, 3, 4, 5, 6]);
  assert.ok(pauses.every(count => count > 0));
  const hear = speaker();
  assert.deepEqual(lines.map(t => hear(t)).filter(Boolean), script.split('## 1 ·')[1].split('\n').filter(l => l.startsWith('> Δ: ')).map(l => l.slice(6, -1)));
  for (const level of m.won) {
    const list = m.sheet(level).pages; assert.equal(list.length, level === 4 || level === 5 ? 3 : level === 1 ? 8 : 4);
    for (const { line, notes } of list) for (const text of [line, ...notes]) assert.ok(script.includes(text), text);
  }
  m.go(); assert.equal(m.level, 1); assert.equal(m.number, 4);
});
test('refusals, repetition, overflow and alternate sheets', () => {
  const m = createMatch(); m.stand(); const refuse = text => assert.deepEqual(said(m.go()), [text]);
  refuse(NO.empty); press(m, 'aab'); assert.deepEqual(said(m.go()), [LINE.after]); assert.match(said(m.go())[0], /έχει 2 a και 1 b/);
  m.clear(); press(m, 'ab'); m.go(); assert.equal(m.task().text, TASK.longer); assert.ok(!m.show.bar);
  m.clear(); press(m, 'aaaaaabbbbbb'); assert.deepEqual(said(press(m, 'a')), [NO.full]); m.go(); refuse(NO.one);
  assert.deepEqual(said(press(m, '+')), [NO.over]); press(m, '-'); assert.deepEqual(said(press(m, '-')), [NO.under]);
  const saved = structuredClone(m.show); m.rise(); assert.ok(m.offers(1)); m.stand(); assert.deepEqual(m.show, saved);
  m.go(); press(m, 'ab'); m.go(); assert.deepEqual(said(press(m, '^')), [NO.alone]);
  for (const text of ['AB', 'aABb']) for (const k of [0, 2, 3, 4]) assert.ok(pages(1, text, k).at(-1).whole.includes(proof(1, text, k).out));
  assert.ok(pages(3, 'bAbAb', 2)[1].notes[0].includes('δική σου'));
  for (const l of [LINE, CALL, NO]) for (const s of Object.values(l).flat().filter(t => typeof t === 'string')) {
    assert.ok(script.includes(s), s);
  }
});

test('the bracket previews the answer before the word is given', () => {
  const m = createMatch(); m.stand(); press(m, 'aab'); assert.ok(!m.move().off);
  press(m, 'b'); m.go(); assert.equal(m.move().big, ''); assert.equal(m.task().text, TASK.dare);
  for (const [way, tone, task] of [['-', 'in', TASK.good], ['++', 'out', TASK.send]]) {
    press(m, way); assert.equal(m.show.frame, tone); assert.equal(m.show.machine.banner, null); assert.equal(m.task().text, task);
  }
  for (const text of Object.values(TASK).concat(Object.values(CALL), Object.values(LINE), Object.values(BANNER)).flat()) {
    if (typeof text === 'string' && /έχασε|χάσει|χάνει/i.test(text.toLowerCase())) assert.doesNotMatch(text, /έχασες|χάνεις/);
  }
});
test('even a, including zero, and every count on the actual return', () => {
  let total = 0, loops = 0;
  for (const w of words(14)) {
    const { run, loop, yes } = reads(EVEN, w); total++;
    assert.equal(yes, has(5, w)); assert.equal(yes, right(5, w));
    if (!loop || w.length > 10) continue;
    loops++;
    for (const k of [0, 2, 3, 4]) {
      const v = change(w, loop.p, loop.q, k);
      assert.equal(last(EVEN, v), run.at(-1)); assert.equal(has(5, v), yes);
    }
  }
  assert.deepEqual([total, loops], [32767, 2045]);
  assert.deepEqual(reads(EVEN, 'aab').run, [1, 2, 1, 1]);
});
test('equal numbers in any order, all the written words and all saving prefixes up to 24', () => {
  const stats = { cut: 0, long: 0, show: 0 };
  for (const r of words(12, 'abAB')) {
    if (!powered(r)) continue;
    const valid = right(6, unroll(r, 1)) && right(6, unroll(r, 2));
    assert.equal(judge(6, r).in, valid); if (!valid) continue;
    const { n, how } = number(6, r), w = unroll(r, n);
    stats[how]++;
    /* A balanced piece exists exactly when the prefix changes letter at least once. */
    for (let i = 1; i <= (how === 'show' ? 24 : n); i++)
      assert.equal(/ab|ba/.test(unroll(r, i).slice(0, i)), how !== 'show' && i === n);
    if (how === 'long') { assert.ok(w.length > 12); continue; }
    const c = cut(6, w, n); check(w, n, c.p);
    for (const k of TIMES) assert.equal(right(6, times(w, c, k)), how === 'cut');
    if (!c.immune) assert.ok(!proof(6, r, 0).plain);
  }
  assert.deepEqual(stats, { cut: 4294, long: 1552, show: 4506 });
});

test('the middle stays on the same tiles, and trying both signs can mean writing again', () => {
  const m = createMatch();
  m.stand();
  for (const word of ['aabb', '+', 'ab', 'AB', '-', '-', '-', '', 'AaB', '-', '']) { press(m, word); m.go(); }
  assert.equal(m.level, 3); assert.deepEqual(m.show.middle, { from: 1, to: 3 });
  m.go(); press(m, '-'); assert.equal(m.task().text, TASK.good); assert.deepEqual(m.show.middle, { from: 1, to: 3 });
  press(m, '++'); assert.equal(m.task().text, TASK.both); assert.deepEqual(m.show.middle, { from: 1, to: 4 });
  m.go(); press(m, 'aBa'); assert.equal(m.number, null); assert.equal(m.show.line, 2);
  assert.deepEqual(m.show.middle, { from: 1, to: 3 });
  press(m, 'b'); assert.equal(m.show.line, null); assert.equal(m.show.middle, null);
  m.clear(); press(m, 'aaaaBaaaa'); assert.equal(m.show.line, boundary(m.word, 5));
  assert.deepEqual(said(m.go()), [NO.long(5)]);
  m.clear(); press(m, 'aaabbBaaa'); m.go(); assert.deepEqual(said(press(m, '+')), [NO.over]);
  press(m, '-'); assert.equal(m.task().text, TASK.both); m.go(); assert.equal(m.word, '');
});

test('the maker counts every balanced bracket, including aabb in aaabbb', () => {
  for (const [visit, w, y] of [[0, 'aabb', 'ab'], [3, 'aaabbb', 'aabb']]) {
    const m = createMatch(visit); m.stand(); press(m, w); m.go();
    assert.equal(w.slice(m.cut.p - 1, m.cut.q), y);
    press(m, '+--'); assert.equal(m.task().text, TASK.good);
    assert.deepEqual(said(m.go()), [CALL.equal]);
  }
});
test('the script includes the directions and all the numbers', () => {
  const directions = [TASK.good, TASK.still, TASK.next(6), TASK.nextTouch(6), TASK.standNext(6), ...Object.values(TASK)];
  for (const s of directions) if (typeof s === 'string') {
    assert.ok(script.includes(s), s);
  }
  for (let n = 1; n <= 13; n++) {
    assert.ok(script.includes(CALL.say(n, n - 1)));
    assert.ok(script.includes(CALL.say(n)));
  }
});

test('the second time he remembers the first and says something else, the third he is quiet and a new party starts fresh', () => {
  const hear = speaker();
  for (const [full, short] of [
    [NO.empty, 'Πάτα a ή b.'], [NO.full, 'Δεν χωράει άλλο γράμμα.'], [CALL.tried, 'Δώσε της μια άλλη.'],
    [CALL.short('ab', 3), 'Έτσι δεν με πιάνεις!'], [NO.one, 'Πάλι ίδια την άφησες τη λέξη.'],
    [CALL.equal, 'Πάλι ίσα a και b έβγαλες, οπότε ίσα έμειναν.'], [CALL.other, ''], [CALL.say(4), 'Βάζω πάλι 4 κύκλους.'],
    [CALL.tries(true)[0], ''], [CALL.tries(true)[1], 'Κάτσε να βάλω άλλον έναν.'],
    [LINE.change[1], 'Έλα λίγο στη θέση μου.'], [CALL.wait, 'Πέρνα στη θέση μου.']
  ]) {
    assert.deepEqual([hear(full), hear(full), hear(full), hear(full)], [full, short, '', '']);
    assert.equal(speaker()(full), full);
    if (short) assert.ok(script.includes('«' + short + '»'), short);
  }
  for (const [, full, short] of script.matchAll(/^\| «(.+)» \| «(.+)» \|$/gm)) {
    assert.notEqual(full, short);
    const say = speaker(), level = full.startsWith('Η aab ') ? 1 : undefined;
    assert.deepEqual([say(full, level), say(full, level), say(full, level)], [full, short, '']);
  }
  const wrong = (level, word) => NO.not(level, word, judge(level, word));
  assert.equal(hear(wrong(1, 'a'), 1), wrong(1, 'a'));
  assert.equal(hear(wrong(1, 'aab'), 1), 'Η aab είναι λάθος, γιατί έχει 2 a και 1 b.');
  assert.equal(hear(wrong(1, 'aab'), 1), '');
  assert.equal(hear(wrong(2, 'ab'), 2), wrong(2, 'ab'));
});

/* The player's part between the bare machine and the paper. Re-read the actual drawing after each key, including a change of mind. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMatch } from '../src/trials/duel/match.js';
import { counts, has, judge, number, reads, room, unroll } from '../src/trials/duel/rules.js';
import { CALL, LINE, NO, STARTING, TASK, flag, pages, speaker } from '../src/trials/duel/words.js';

const row = s => s.cells.filter(t => !t.empty).map(t => t.c).join('');
const spoken = beats => beats.filter(t => t.do === 'call' || t.do === 'line').map(t => t.text);
function type(m, r) {
  for (const c of r) {
    m.press('aA-'.includes(c) ? 'left' : 'right');
    if (/[AB]/.test(c)) m.press('up');
  }
}
function begin(i = 0) { const m = createMatch(i); m.stand(); return m; }
function wiped() {
  const m = begin(); type(m, 'aabb'); m.go(); type(m, '+'); m.go();
  return m;
}
function power() {
  const m = wiped(); type(m, 'ab'); m.go();
  return m;
}
function checkLight(m, bare) {
  const { machine: a, line, caption, frame } = m.show, w = row(m.show);
  const at = reads(a.arrows, w).run.at(-1);
  assert.equal(at, a.at); assert.ok(a.circles[at - 1].lamp); assert.equal(a.circles[at - 1].says, 'yes');
  assert.equal(frame === 'in', has(1, w)); assert.equal(line, m.count === 1 ? m.number : null);
  assert.equal(caption, bare && m.count !== 1 ? STARTING.caption(true) : '');
}
function bracket(m, beats, bare) {
  const j = beats.findIndex(b => b.do === 'spring');
  assert.ok(j >= 0);
  assert.equal(beats.filter(b => b.do === 'spring').length, 1);
  assert.equal(beats[j].show.line, null); assert.equal(beats[j + 1].show.line, m.number);
  assert.equal(m.show.bar.text, '1 βόλτα');
  assert.equal(flag(m.show), m.number === 1 ? 'ως εδώ 1 γράμμα · 1 κύκλος' : 'ως εδώ '+m.number+' γράμματα · '+m.number+' κύκλοι');
  assert.deepEqual(spoken(m.go()), [], 'E at one can never paint or score');
  assert.equal(m.go()[0].text, NO.one); assert.equal(m.press('up')[0].text, NO.count);
  const marks = structuredClone(m.show.marks);
  for (const key of '-+') { type(m, key); checkLight(m, bare); }
  for (const k of counts(m.plain, m.cut).slice(1)) { type(m, '+'); assert.equal(m.count, k); checkLight(m, bare); }
  assert.equal(m.press('right')[0].text, NO.over);
  while (m.count > 1) { type(m, '-'); checkLight(m, bare); }
  assert.deepEqual(m.show.marks, marks);
}
test('all bare sizes and fitting changes, then one circle more than each ordinary word', () => {
  for (let k = 1; k <= 6; k++) {
    const w = 'a'.repeat(k)+'b'.repeat(k);
    for (let i = 0; i < 4; i++) {
      const m = begin(i); type(m, w); const beats = m.go();
      if (w.length < m.number) { assert.equal(m.phase, 'word'); continue; }
      bracket(m, beats, true);
      type(m, '-'); assert.equal(m.go().find(t => t.do === 'lamp').yes, true);
    }
    const m = wiped(); type(m, w); const beats = m.go();
    const walk = beats.find(t => t.do === 'banner').show;
    assert.equal(walk.n, w.length + 1); assert.equal(walk.machine.at, walk.n);
    assert.ok(!walk.cells.some(t => t.at));
    assert.ok(!beats.some(t => t.do === 'spring' || t.show.line || t.show.machine.loop || t.show.bar));
    assert.deepEqual(spoken(beats), [CALL.say(w.length + 1, w.length), LINE.gift[0]]);
    assert.ok(m.show.power && !m.word && !m.show.cells.length && !m.show.n);
    assert.equal(m.task().text, TASK.grow); assert.equal(m.show.cue, 'up');
  }
});
function checkExamples(m) {
  const { level, word, show } = m;
  if (!/[AB]/.test(word)) return assert.equal(show.samples, null);
  for (const [j, sample] of show.samples.entries()) {
    const w = unroll(word, j + 1);
    assert.deepEqual(sample, { word: w, good: has(level, w) });
  }
}
test('the first wrong power still gets its own example after three ordinary mistakes', () => {
  const m = power(), hear = speaker();
  function answer() { const [b] = m.go(); return hear(b.text, b.wrong); }
  type(m, 'a'); answer(); answer(); assert.equal(answer(), '');
  m.press('up'); type(m, 'b');
  assert.equal(answer(), NO.not(1, 'Ab', { n: 2, w: 'aab' }));
  assert.equal(answer(), 'Πρόσεξε, αν βάλω 2 κύκλους η λέξη σου γίνεται aab, που είναι λάθος.');
  assert.equal(answer(), '');
});
test('the samples follow typing, a failed submission and erasing', () => {
  const m = power();
  for (const way of ['up','left','up','up','right','up','down','right','down','down']) {
    m.press(way); checkExamples(m); assert.equal(m.show.line, null);
    if (m.move().off) { assert.equal(m.go()[0].do, 'no'); checkExamples(m); }
  }
});
test('all 102 spellings, one fresh choice per size, actual sizes and choices in the notes', () => {
  let total = 0;
  function check(r) {
    if (room(r) > 12) return;
    for (const c of /b/i.test(r) ? 'bB' : 'aAbB') check(r + c);
    if (!r.includes('A') || !judge(1, r).in) return;
    const m = power(); type(m, r); checkExamples(m); total++;
    const first = number(1, r).n; let n = first, beats = m.go();
    const growth = beats.filter(t => t.do === 'expand');
    assert.equal(growth.length, first);
    for (const [i, { show }] of growth.entries()) {
      assert.equal(show.machine.circles.length, i + 1); assert.equal(row(show), unroll(r, i + 1));
      assert.ok(!show.line && !show.samples);
    }
    assert.deepEqual(spoken(beats), [CALL.growth, CALL.stop(first)]);
    for (;; n++) {
      assert.equal(m.number, n); assert.equal(row(m.show), unroll(r, n));
      bracket(m, beats, false);
      const again = unroll(r, n + 1).length <= 12;
      type(m, n === first ? '+' : '-');
      const sent = m.go();
      assert.equal(sent.filter(b => b.do === 'judge' && b.lost).length, 1);
      assert.ok(!sent.some(b => ['press','send'].includes(b.do)));
      if (!again) { assert.deepEqual(spoken(sent).slice(-4), [LINE.more(n + 1), LINE.hundred, LINE.admit, CALL.paper]); break; }
      assert.equal(m.phase, 'times'); assert.equal(m.task().text, STARTING.turn(n + 1, true));
      beats = sent.slice(sent.findIndex(b => b.do === 'fold'));
    }
    const sheet = m.sheet(1);
    assert.equal(m.number, null); assert.equal(sheet.pages.length, 5);
    assert.equal(sheet.picture.n, first); assert.equal(sheet.picture.final.times, 2);
    assert.ok(sheet.pages[0].notes[2].startsWith('Και όταν'));
    assert.equal(sheet.pages[4].whole, sheet.pages.slice(1).map(p => p.line).join(' '));
    assert.equal(flag(m.show), r.startsWith('A') ? 'ως εδώ n γράμματα · n κύκλοι' : 'μέχρι εδώ το φως έχει κάνει σίγουρα βόλτα');
    for (let j = first; j <= n; j++) assert.ok(sheet.pages[1].notes[2].includes('με '+j));
  }
  check(''); assert.equal(total, 102);
});
test('the straight path, including the two separate calls at each challenge', () => {
  const m = begin(), lines = [];
  for (const r of ['aabb','+','aaabbb','AB','-','-','-']) {
    type(m, r); lines.push(...spoken(m.go()));
  }
  const texts = [LINE.after, CALL.dare, ...LINE.late, LINE.wipe, CALL.write, CALL.say(7,6), LINE.gift[0], CALL.growth, CALL.stop(4), ...CALL.add, CALL.another, LINE.more(7), LINE.hundred, LINE.admit, CALL.paper];
  assert.deepEqual(lines, texts);
  const hear = speaker(); assert.deepEqual(lines.map(t => hear(t)), texts);
  assert.equal(hear(CALL.write), 'Γράψε εσύ πρώτα.');
  const script = readFileSync(new URL('../docs/script-duel.md', import.meta.url), 'utf8');
  for (const rounds of [[0],[2],[0,2]]) {
    const list = pages(1,'AB',rounds[0],rounds.map((k,i) => ({n:4+i,k})));
    assert.ok(script.includes(list[0].notes[2]));
  }
});

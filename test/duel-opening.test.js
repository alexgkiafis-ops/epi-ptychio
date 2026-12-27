/* The first three machines play every possible word. Drive the same clock with rushed and patient hands. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FIXED, has, reads } from '../src/trials/duel/rules.js';
import { checkWord, createOpening, model, picture } from '../src/trials/duel/opening.js';
import { BANNER, CALL, LINE, NO, STARTING as S, plate } from '../src/trials/duel/words.js';

test('nothing on the table is used before he has said what it is', () => {
  /* What the user missed: «he started playing without having explained what I'm even looking at». For each thing, the line that names it, and that it is not needed before. */
  const line = w => S.intro.findIndex(l => l.includes(w)) + 1;
  const names = { machine: line('κύκλοι'), word: line('λέξη από a και b'), answers: line('ΝΑΙ αν'), right: line('Ποιες λέξεις είναι σωστές'), row: line('στη σειρά'), letters: line('δύο γράμματα'), light: line('κίτρινο φως'), arrows: line('πορτοκαλί βέλος'), green: line('πράσινο κύκλο'), red: line('κόκκινο κύκλο'), stake: line('κερδίζεις'), round: line('βόλτα'), loss: line('λάθος λέξη!') };
  assert.ok(Object.values(names).every(Boolean), JSON.stringify(names)); assert.ok(Math.max(names.machine, names.word, names.answers, names.right, names.stake, names.row, names.letters, names.light) <= 5, 'what one sees and how one wins, before the first letter (the user\'s notebook, page 42)');
  assert.ok(names.green > names.light && names.red > names.green && names.loss === S.intro.length);
});

test('the first words on the floor are the first words in the script', () => {
  const script = readFileSync(new URL('../docs/script-duel.md', import.meta.url), 'utf8');
  const first = [S.invite, ...S.intro, S.luck, S.chalk, S.check[6], S.check[8], ...LINE.erase, LINE.limit, LINE.after];
  assert.deepEqual(script.split('\n').filter(l => l.startsWith('> Δ: ')).slice(0, first.length).map(l => l.slice(6, -1)), first);
  const labels = [S.feet, S.watch, S.still, S.want, S.why, ...S.parts, ...S.hints, S.caption(false), S.caption(true)];
  for (const n of [4, 6, 8]) labels.push(plate(n), S.turn(n), S.hint(model(n)));
  for (const s of [...labels, ...Object.values(BANNER)]) assert.ok(script.includes(s), s);
});

test('the three tables, every loss, every reply', () => {
  const cases = ['', 'a', 'b', 'ab', 'aab', 'abb', 'aabb', 'aaab', 'aaabb', 'aabbb', 'aaabbb', 'aaaab', 'aaaabbbb', 'abab'];
  for (const [n, count, answers] of [[4,15,[3,4,7,11]], [6,13,[3,6,7]], [8,10,[3,6,10,11]]]) {
    const m = FIXED[n];
    cases.forEach((w, i) => assert.equal(reads(m, w).yes, answers.includes(i), n + ' ' + w));
    for (let from = 1; from <= n; from++) for (const c of 'ab')
      assert.equal(m.arrows.filter(a => a.from === from && a.c === c).length, 1);
    let total = 0;
    for (let i = 2; i < 8192; i++) {
      const w = i.toString(2).slice(1).replaceAll('0', 'a').replaceAll('1', 'b');
      const { run, loop, yes } = reads(m, w), { machine, lost, frame } = picture(n, w, true);
      assert.equal(machine.at, run.at(-1)); assert.equal(lost, yes !== has(1, w));
      assert.equal(frame === 'in', has(1, w)); assert.equal(machine.banner.tone, lost ? 'gold' : 'grey');
      if (!lost) continue;
      total++; assert.equal(run[loop.q], 2);
      if (n < 8) {
        const reply = checkWord(n + 2, w);
        assert.equal(reads(FIXED[n + 2], reply).yes, has(1, reply));
      }
    }
    assert.equal(total, count);
  }
});
function play() {
  const calls = [], noop = () => {};
  const o = createOpening({}, { draw: noop, call: t => calls.push(t), sound: noop, move: noop, flash: noop, pose: noop, blink: noop, cheer: noop, end: noop });
  o.arrive(); o.update(10); o.sit(); assert.equal(o.goal().want, undefined);
  /* What stands on the table while he says each line: his word, where the light is, and what the machine has answered. */
  const HEARD = [['', 1], ['', 1], ['', 1], ['', 1], ['', 1], ['a', 2], ['ab', 4, 'first'], ['abb', 3, 'shortNo'], ['abb', 3, 'shortNo'], ['aa', 2], ['aab', 4, 'lost']];
  assert.equal(HEARD.length, S.intro.length);
  HEARD.forEach(([word, light, answer], j) => {
    const i = j + 1, stands = () => [o.row.intro, o.row.cells.map(c => c.c).join(''), o.row.machine.at, o.row.machine.banner?.text];
    const seen = [i, word, light, answer && BANNER[answer]]; assert.deepEqual(stands(), seen, S.intro[j]);
    /* Nothing moves on while he speaks, whatever is pressed, and whoever gets up finds the same line. */
    o.press('left'); o.update(60); assert.deepEqual(stands(), seen); o.rise(); o.update(10); o.sit(); assert.deepEqual(stands(), seen);
    if (!answer && word) assert.deepEqual([o.row.frame, o.row.tally], ['idle', ''], 'no ✗ on a word that he is still writing');
    assert.equal(o.goal().text, S.watch); assert.equal(o.row.marks.you, 0);
    o.go(); if (o.scene === 'lesson') { assert.equal(o.goal().text, S.watch); if (i % 2) o.update(9); else { while (o.scene === 'lesson') { o.go(); o.update(.05); } } }
  });
  assert.equal(o.scene, 'turn'); assert.equal(calls.at(-1), S.luck); assert.equal(o.goal().want, S.want); assert.equal(o.row.cells.length, 0);
  return { o, calls };
}
test('queued hops, erasure, repeated words, hints and three strokes', () => {
  const { o, calls } = play();
  for (const n of [4,6,8]) {
    o.go(); assert.equal(calls.at(-1), NO.empty);
    for (let j = 0; j < 13; j++) o.press('left');
    for (let i = 1; i <= 12; i++) {
      assert.equal(o.row.machine.at, reads(FIXED[n], 'a'.repeat(i)).run.at(-1));
      assert.equal(o.row.caption, n === 4 ? S.caption(false) : '');
      assert.equal(o.row.cells.filter(x => x.at).length, Math.floor((i - 1) / (n / 2 - 1)) * (n / 2 - 1));
      o.update(.18);
    }
    assert.equal(calls.at(-1), NO.full);
    o.press('down'); o.update(.2); assert.equal(o.row.machine.at, reads(FIXED[n], 'a'.repeat(11)).run.at(-1));
    o.press('clear'); assert.equal(o.row.machine.at, 1); assert.equal(o.row.machine.loop, null);
    o.update(41); assert.equal(o.hint(), S.hints[0]);
    for (let i = 1; i <= 6; i++) {
      o.press('right'); o.go(); o.update(.2); assert.equal(o.row.machine.banner.text, BANNER.no);
      o.update(1.7); o.go(); assert.equal(calls.at(-1), CALL.tried); assert.equal(o.row.cells.length, i);
    }
    assert.equal(o.hint(), S.hint(model(n))); assert.notEqual(reads(FIXED[n], model(n)).yes, has(1, model(n)), 'what he is told in the end does beat it');
    o.press('clear');
    for (const c of 'a'.repeat(n / 2 + 1) + 'b'.repeat(n / 2 + 1)) o.press(c === 'a' ? 'left' : 'right');
    o.go(); for (let i = 0; i < n + 2; i++) o.update(.18); assert.equal(o.row.machine.banner.text, BANNER.missed);
    assert.equal(o.row.marks.you, n / 2 - 1); assert.ok(o.goal().parts.every(x => x.done));
    o.go();
    if (n < 8) { o.update(14); assert.equal(o.scene, 'turn'); }
  }
  assert.equal(o.scene, 'done');
});

test('all thirteen first wins on six skip eight, including a correct word the machine refuses', () => {
  let total = 0;
  for (let i = 2; i < 8192; i++) {
    const word = i.toString(2).slice(1).replaceAll('0', 'a').replaceAll('1', 'b');
    if (reads(FIXED[6], word).yes === has(1, word)) continue;
    total++;
    const { o, calls } = play();
    const give = w => {
      for (const c of w) { o.press(c === 'a' ? 'left' : 'right'); o.update(.18); }
      o.go();
    };
    /* The word he lost with himself is not a win, however often one gives it. */
    give('aab'); assert.equal(calls.at(-1), S.mine); assert.equal(o.scene, 'turn'); assert.equal(o.row.marks.you, 0); o.press('clear');
    const first = word === 'aaab' ? 'aaaaab' : 'aaab';
    give(first); o.update(12); assert.equal(o.scene, 'gold'); o.go(); o.update(12);
    assert.equal(o.scene, 'turn'); assert.equal(o.row.n, 6);
    give(first); assert.equal(calls.at(-1), S.used); assert.equal(o.row.marks.you, 1); o.press('clear');
    assert.notEqual(model(6, new Set([first])), first);
    o.go(); o.press('left'); o.update(.18); o.press('down'); o.update(41);
    give(word); assert.equal(o.scene, 'gold'); assert.equal(o.row.marks.you, 2);
    o.update(3); assert.equal(o.scene, 'gold'); o.go(); assert.equal(o.scene, 'done'); assert.ok(!calls.includes(S.check[8]));
  }
  assert.equal(total, 13);
});

/* Each visit starts with a different number. Check every possible first word, including one letter.
   The rejecting walk must be just as reproducible as the walks used for the proof. */
test('a fresh drawing for the first wrong word, and no new arrows for − or +', async () => {
  const { createMatch } = await import('../src/trials/duel/match.js');
  const { LINE, TASK } = await import('../src/trials/duel/words.js');
  for (let visit = 0; visit < 4; visit++) for (let i = 2; i < 128; i++) {
    const m = createMatch(visit); m.stand();
    const w = i.toString(2).slice(1).replaceAll('0', 'a').replaceAll('1', 'b');
    for (const c of w) m.press(c === 'a' ? 'left' : 'right');
    assert.equal(m.show.machine.at, 1); assert.equal(m.show.caption, S.still);
    const beats = m.go(), end = beats.find(b => b.do === 'banner').show, a = end.machine;
    const run = reads(a.arrows, w).run, correct = has(1, w);
    assert.deepEqual(beats.filter(b => b.do === 'step').map(b => b.to), run.slice(1));
    assert.equal(a.at, run.at(-1)); assert.equal(a.circles[a.at - 1].says, correct ? 'yes' : 'no');
    assert.equal(a.banner.text, correct ? BANNER.kept : BANNER.no);
    assert.equal(beats.filter(b => b.text === LINE.after).length, 1);
    assert.equal(beats.some(b => b.do === 'spring'), !!a.loop);
    assert.equal(m.show.marks.you, 3);
    if (!correct) {
      assert.equal(m.task().text, TASK.accepted); assert.ok(m.move().off);
      assert.equal(m.show.line, null); assert.equal(m.show.bar, null);
      assert.equal(m.show.marks.him, 0); assert.equal(m.go()[0].do, 'no');
    }
    if (m.phase === 'times') {
      m.press('left'); const again = m.go().find(b => b.do === 'banner').show;
      assert.deepEqual(again.machine.arrows, a.arrows);
    } else {
      m.press('right'); assert.equal(m.show.machine.at, 1);
      assert.ok(m.show.machine.circles.every(c => !c.says)); assert.equal(m.show.machine.arrows.length, 0);
    }
  }
});

test('a hint never sends the player back with an earlier winning word', () => {
  for (const n of [4, 6, 8]) {
    const used = new Set();
    for (let i = 0; i < n / 2 - 1; i++) {
      const w = model(n, used);
      assert.ok(w.length <= 12 && !used.has(w));
      assert.notEqual(reads(FIXED[n], w).yes, has(1, w));
      used.add(w);
    }
  }
});

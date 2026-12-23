/* What the player built in the head of the newcomer was question 1(α) of June (docs/places/opening.md, 8). Nobody has said so until this
   moment. Argyris unfolds the sheet, the rule of the door slides over the line of the exam, and the player writes the answer.
   Eight presses, and the only place where all the notes on the formula are together. Words: lines.js. The paper: src/ui/exam.js.

     reveal(game, { argyris, thodoros, first, helped, board }) → a promise, over when the player walks again
       first: where the desk is   helped: somebody else found the states for him, so that skill is not noted   board(): the blackboard changes now
   What the player puts in its place at the first try he has now shown twice, down there with his feet and here in the writing of the exam:
   that is what it takes to know something (shown() in plan.js). That the question is written is the award: the notebook counts it from there. */
import { createExam } from '../../../ui/exam.js';
import { SHEET, TEXT } from './lines.js';
import { asks, plan, shown } from './plan.js';

/* The paper has the left of a wide screen and the bottom of a tall one. So Argyris and the board behind him are kept in what is left of it.
   On a tall screen that is a band between the talk box and the paper, from a sixth to two fifths of the way down: the camera looks so far
   down that his whole head is in it, with air under his chin. */
const DESK = { from: { x: -2.9, y: 2.2, z: .9 }, at: { x: -3.25, y: 1.3, z: -4.4 }, across: 2.6 }, DESK_TALL = { from: { x: -2.6, y: 2.2, z: 1 }, at: { x: -1.7, y: -.95, z: -3 }, across: 1.9 };
const BOARD = { from: { x: .2, y: 1.7, z: -1.45 }, at: { x: .2, y: 1.6, z: -4.4 }, across: 5 }, BOARD_TALL = { from: { x: 1.3, y: 1.7, z: -1.2 }, at: { x: 1.58, y: 1.55, z: -4.4 }, across: 1.9 };

const tall = () => innerWidth < innerHeight;

export async function reveal(game, { argyris, thodoros, first, helped, board }) {
  const machine = plan(), right = asks(machine), hud = document.querySelector('#ui .hud'), root = document.getElementById('ui');
  const sound = (name, o) => game.sound(name, { ...first, far: 8, ...o }), hero = game.hero;
  const paper = createExam(SHEET, machine, { sound });
  const tidy = () => { paper.element.remove(); root.toggleAttribute('data-exam', false); game.keys(null); game.audio.layer('inside', null, 1.5); hero.freeze(false); game.quiet(false); };
  /* E is «next» while somebody talks, and «this one» while the sheet waits for something. */
  const take = l => () => paper.take(l), side = (d, l) => () => paper.asking === 'letter' ? l ? paper.take(l) : undefined : paper.move(d);
  const keys = { KeyA: side(-1, 'a'), ArrowLeft: side(-1), KeyD: side(1), ArrowRight: side(1), KeyB: take('b'), KeyE: take(), Enter: take(), Space: take() };
  return game.scene('reveal', async s => {
    const talk = (...lines) => lines.reduce((p, l) => p.then(() => s.say(argyris, l)), Promise.resolve());
    /** A press on the paper. It is asked for again and again, so that a scene that is cut meanwhile ends here, and tidies up. */
    const until = async press => { let got = null; press.then(v => { got = { v }; }); while (!got) await s.wait(.03); return got.v; };
    try {
      game.quiet(true); await s.walk(hero, first.x - .75, first.z + .95); hero.freeze('calm'); hero.face(first.x, first.z);
      root.toggleAttribute('data-exam', true); game.keys(keys);
      game.frame(tall() ? DESK_TALL : DESK, .7); hud.append(paper.element); paper.open();
      await s.wait(1.5);
      paper.mark(true); await s.wait(.5); paper.plaque(true);
      await s.wait(1);
      game.audio.layer('inside', 0, .4); await s.wait(.4);
      await talk(TEXT.exam); await s.wait(2);
      sound('reveal', { far: 30 }); await s.wait(.5);
      paper.plaque(false); paper.mark(false); paper.ask(); await s.wait(1.1);

      /* The player writes it. Whoever puts something elsewhere sees it slide to where he had put it down there. */
      paper.draw(); await s.wait(.7);
      const from = await until(paper.pick(SHEET.wake)), clean = { start: from === right.start, keys: true, letters: true };
      paper.start(right.start, from); await s.wait(from === right.start ? .5 : 1.3);
      paper.tag('start'); paper.note('L'); paper.note('w'); await s.wait(.5);
      const hung = [];
      for (let n = right.finals.length; n > 0; n--) {
        const id = await until(paper.pick(`${SHEET.keys} ${n > 1 ? `(${SHEET.left(n)})` : ''}`.trim()));
        /* The right one if he chose one that is still free, otherwise the first that is missing. */
        const to = right.finals.includes(id) && !hung.includes(id) ? id : right.finals.find(q => !hung.includes(q));
        hung.push(to); paper.key(to, id); sound('tick'); clean.keys &&= id === to; await s.wait(id === to ? .4 : 1.1);
        if (to === right.start) paper.tag('empty');
      }
      paper.tag('final'); paper.note('in'); await s.wait(.5);
      for (const [i, e] of right.letters.entries()) {
        const l = await until(paper.letter(SHEET.letter, i));
        paper.put(i, e.letter, l); clean.letters &&= l === e.letter; await s.wait(l === e.letter ? .4 : 1.1);
        if (!i) paper.tag('move');
      }
      paper.note('bar'); paper.note('set'); await s.wait(.6);

      paper.finish(); sound('pencil'); sound('pencil', { delay: .5 }); await s.wait(1);
      paper.tag('remembers'); paper.tag('state'); await s.wait(.5); paper.tag('whole'); await s.wait(.5);
      await talk(...TEXT.shape);
      await until(paper.press(SHEET.write));
      paper.answer(); await s.wait(1.4);
      await talk(...TEXT.points);
      await until(paper.press(SHEET.board));

      paper.close(); game.frame(tall() ? BOARD_TALL : BOARD, .6); await s.wait(.8);
      root.toggleAttribute('data-exam', false);
      board(); game.sound('board', { x: 1.6, z: -4.4, far: 8 }); game.sound('drum', { delay: .7 });
      const twice = shown(clean, helped);
      if (twice.length) game.won(twice, { hard: 1, quiet: true });
      for (const id of ['dfa-run', 'empty-word', ...helped ? [] : ['dfa-state-meaning']]) game.note(id);
      game.award('june-1a');
      await s.wait(1.2); await talk(TEXT.one); await s.wait(.3);
      game.sound('desk-down', { x: 5.5, z: -.6, far: 5, gain: .8, rate: .55 }); game.shake(.2); await s.wait(.6);
      if (thodoros) await s.say({ who: thodoros.door.name, voice: thodoros.door.voice }, TEXT.below);
      await talk(TEXT.last);
      game.frame(null, .8);
    } finally { tidy(); }
  }, { free: true });
}

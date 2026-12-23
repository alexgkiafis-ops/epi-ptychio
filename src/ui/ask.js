/* The answers of a conversation: the line stays in the talk box and two to four things the pigeon could say stand beside it.
   One is taken with a key (the game calls pick and confirm), with the mouse or with a finger. Style: play.css, «Answers».

   First the question, then the answers: they come in when the last letter of the line is written, or when a press shows
   the rest of it. Nobody answers what is not on the screen yet.

   createAsk(box, { speech, live, on, root, talk }) → {
     ask(line, answers) → Promise<index>   line: { who?, voice, text } or null. Resolves with −1 if it is taken away unanswered.
     asking                                true while it waits, from the first letter of the question
     pick(step)                            move the cursor: −1 up, 1 down, round the ends. The first move puts it on the first
                                           answer, or on the last
     confirm(i?) → true if that answered   the answer i, or the one under the cursor. While the line is still typing, either
                                           only shows the rest of it. Without i it needs the cursor, and the cursor comes by
                                           itself only after QUIET ms without such a press: whoever is pressing E to get through
                                           the talk does not answer a question he has not read. W, S or an arrow bring it at once.
     cancel()
   }
   An answer goes out through the promise and through on.pick(i). */
import { maths, plain } from './maths.js';

const READ = 350;    /* ms the answers stand before the mouse or a finger may take one */
const QUIET = 700;   /* ms without E before E may take one */

export function createAsk(box, { speech, live, on, root, talk }) {
  const buttons = [...box.querySelectorAll('button')];
  let now = null, pressed = -1, handled = 0, timer = 0;
  const show = () => buttons.forEach((b, i) => b.classList.toggle('at', i === now?.at));
  /* E may take the answer under the cursor once nobody has pressed it for a while. Every press too soon starts the wait again. */
  const settle = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (!now) return; now.ready = true; if (now.at < 0) { now.at = 0; show(); } }, QUIET);
  };
  /* The question is all there: the answers come in. */
  const come = () => {
    if (!now || now.since) return;
    now.since = performance.now();
    box.classList.add('on'); box.inert = false;
    settle();
  };
  const end = i => {
    const { done } = now;
    now = null; pressed = -1; clearTimeout(timer);
    buttons.forEach((b, k) => { b.classList.toggle('took', k === i); b.classList.remove('down', 'at'); });
    box.classList.remove('on'); box.inert = true;
    delete root.dataset.asking;
    speech.hush();
    done(i);
  };
  const api = {
    ask(line, answers) {
      if (now) end(-1);
      const list = [...answers ?? []].slice(0, buttons.length);
      buttons.forEach((b, i) => {
        b.hidden = i >= list.length; b.classList.remove('took', 'down', 'at');
        if (i < list.length) { b.lastChild.innerHTML = maths(list[i]); b.setAttribute('aria-label', `${i + 1}: ${plain(list[i])}`); }
      });
      const heard = list.map((a, i) => `${i + 1}: ${plain(a)}`).join('. ');
      let done;
      const answer = new Promise(to => { done = to; }), mine = now = { n: list.length, at: -1, ready: false, since: 0, done };
      box.classList.toggle('bare', !line);
      root.dataset.asking = list.length;
      if (line) speech.say(line, { wait: true, heard, then: () => { if (now === mine) come(); } }); else { live.textContent = heard; come(); }
      /* The answers stand on top of the talk box, so its height is read here, once: the whole line is already laid out. */
      box.style.setProperty('--talk', (line ? talk.offsetHeight : 0) + 'px');
      return answer;
    },
    get asking() { return !!now; },
    pick(step) {
      if (!now?.since || !step) return;
      now.at = now.at < 0 ? (step > 0 ? 0 : now.n - 1) : ((now.at + Math.sign(step)) % now.n + now.n) % now.n;
      now.ready = true; clearTimeout(timer);
      show(); on.sound('hover');
    },
    confirm(i) {
      if (!now) return false;
      if (!now.since) { if (speech.typing) speech.finish(); else come(); return false; }
      if (i === undefined || i === null) {
        if (!now.ready) { settle(); return false; }
        i = now.at;
      }
      if (!Number.isInteger(i) || i < 0 || i >= now.n) return false;
      on.sound('click');
      end(i);
      on.pick?.(i);
      return true;
    },
    cancel() { if (now) end(-1); }
  };

  /* A press counts when it is let go over the same answer. A finger gives no click here (the HUD stops them), and a mouse
     gives one a moment after this has already answered, so a click only counts when no press came before it: a screen reader's. */
  const inside = (b, e) => { const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  const stood = () => !!now?.since && performance.now() - now.since >= READ;
  buttons.forEach((b, i) => {
    b.addEventListener('pointerdown', e => {
      e.preventDefault();   /* the keys stay with the game: no answer takes the focus */
      if (e.button || !stood()) return;
      pressed = i; b.classList.add('down');
      if (now.at !== i) { now.at = i; show(); }
    });
    /* The mouse shows where it is, but that alone does not let E answer: an answer may have come in under a mouse that lay still. */
    b.addEventListener('pointerenter', e => { if (now?.since && e.pointerType === 'mouse' && now.at !== i) { now.at = i; show(); on.sound('hover'); } });
    b.addEventListener('click', () => { if (performance.now() - handled > 500 && stood()) api.confirm(i); });
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => {
    if (pressed < 0) return;
    const i = pressed, b = buttons[i];
    pressed = -1; b.classList.remove('down');
    handled = performance.now();
    if (type === 'pointerup' && now && inside(b, e)) api.confirm(i);
  });
  return api;
}

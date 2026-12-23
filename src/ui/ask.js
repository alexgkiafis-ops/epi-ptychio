/* The answers of a conversation: the line stays in the talk box and two to four things the pigeon could say stand beside it.
   One is taken with a key (the game calls pick and confirm), with the mouse or with a finger. Style: play.css, «Answers».

   createAsk(box, { speech, live, on, root, talk }) → {
     ask(line, answers) → Promise<index>   line: { who?, voice, text } or null. Resolves with −1 if it is taken away unanswered.
     asking                                true while it waits
     pick(step)                            move the cursor: −1 up, 1 down, round the ends
     confirm(i?) → true if that answered   the answer i, or the one under the cursor. Without i it first shows the rest of a line
                                           that is still typing, and it does nothing in the first moments: whoever was pressing E
                                           to get through the talk must not answer a question nobody has read.
     cancel()
   }
   An answer goes out through the promise and through on.pick(i). */
import { maths, plain } from './maths.js';

const READ = 350;   /* ms before E or a finger may answer */

export function createAsk(box, { speech, live, on, root, talk }) {
  const buttons = [...box.querySelectorAll('button')];
  let now = null, pressed = -1, handled = 0;
  const show = () => buttons.forEach((b, i) => b.classList.toggle('at', i === now?.at));
  const end = i => {
    const { done } = now;
    now = null; pressed = -1;
    buttons.forEach((b, k) => { b.classList.toggle('took', k === i); b.classList.remove('down'); });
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
        b.hidden = i >= list.length; b.classList.remove('took', 'down');
        if (i < list.length) { b.lastChild.innerHTML = maths(list[i]); b.setAttribute('aria-label', `${i + 1}: ${plain(list[i])}`); }
      });
      const heard = list.map((a, i) => `${i + 1}: ${plain(a)}`).join('. ');
      if (line) speech.say(line, { wait: true, heard }); else live.textContent = heard;
      /* The answers stand on top of the talk box, so its height is read here, once: the whole line is already laid out. */
      root.style.setProperty('--talk', (line ? talk.offsetHeight : 0) + 'px');
      root.dataset.asking = list.length;
      box.classList.toggle('bare', !line);
      box.classList.add('on'); box.inert = false;
      return new Promise(done => { now = { n: list.length, at: 0, done, since: performance.now() }; show(); });
    },
    get asking() { return !!now; },
    pick(step) {
      if (!now || !step) return;
      now.at = ((now.at + Math.sign(step)) % now.n + now.n) % now.n;
      show(); on.sound('hover');
    },
    confirm(i) {
      if (!now) return false;
      if (i === undefined || i === null) {
        if (speech.typing) { speech.finish(); return false; }
        if (performance.now() - now.since < READ) return false;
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
  buttons.forEach((b, i) => {
    b.addEventListener('pointerdown', e => {
      e.preventDefault();   /* the keys stay with the game: no answer takes the focus */
      if (!now || e.button || performance.now() - now.since < READ) return;
      pressed = i; b.classList.add('down');
      if (now.at !== i) { now.at = i; show(); }
    });
    b.addEventListener('pointerenter', e => { if (now && e.pointerType === 'mouse' && now.at !== i) { now.at = i; show(); on.sound('hover'); } });
    b.addEventListener('click', () => { if (now && performance.now() - handled > 500 && performance.now() - now.since >= READ) api.confirm(i); });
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

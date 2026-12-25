/* Small slips that tell you what just changed for good: a note in the notebook, an award, somebody back in class,
   a better grade. They come in at the top left, stay long enough to read, and go by themselves. The newest is on top,
   so nothing jumps when the oldest leaves. Where a talk box or a panel has the top, they come in under it. Style: play.css, «Toasts».

   createToasts(box, live) → { show({ kind, title, text }), hold(), go(), clear() }
     kind: 'note' | 'award' | 'rescue' | 'grade'. title: what it is, text: one more line, both optional and set as mathematics.
     hold() and go(): the game is paused and plays again. A slip does not use up its time while nobody can see it. */
import { pixels } from './keys.js';
import { maths, plain } from './maths.js';

const STAY = 3400, PER = 45;   /* ms on screen, and more for every letter */
/* How many at once: the rest wait their turn. A phone has room for two: on its side beside each other (play.css), and held upright three of them cover half of what he looks at.
   Whatever hangs in the box counts: the slip of a book comes by itself (books.js). */
const small = matchMedia('(max-height: 480px), (max-aspect-ratio: 1/1)'), most = () => small.matches ? 2 : 3;
const PAINT = { k: '#1c1208', c: '#fff2cf', y: '#ffc42b', r: '#e23a24' };
const KINDS = {
  note: { says: 'Γράφτηκε στο σκονάκι', pic: pixels(['......kk.', '.....kyyk', '....kyyyk', '...kyyyk.', '..kyyyk..', '.kcyyk...', '.kcck....', 'kkck.....', 'kkk......'], PAINT) },
  award: { says: 'Διάκριση', pic: pixels(['....k....', '...kyk...', '...kyk...', 'kkkkykkkk', 'kyyyyyyyk', '.kyyyyyk.', '..kyyyk..', '.kyykyyk.', '.kkk.kkk.'], PAINT) },
  rescue: { says: 'Ξύπνησε στην τάξη', pic: pixels(['kkkkkkkkk', 'kyyyyyyyk', 'kkkkkkkkk', '.kk...kk.', '.kk...kk.', '.kk...kk.', '.kk...kk.', '.kk...kk.'], PAINT) },
  grade: { says: 'Ο βαθμός ανέβηκε', pic: pixels(['....k....', '...kck...', '..kccck..', '.kccccck.', 'kkkccckkk', '..kccck..', '..kccck..', '..kccck..', '..kkkkk..'], PAINT) }
};

export function createToasts(box, live) {
  const waiting = [], shown = [];
  let held = false;
  const next = () => { while (!held && waiting.length && box.children.length < most()) put(waiting.shift()); };
  const drop = t => {
    clearTimeout(t.timer);
    const i = shown.indexOf(t);
    if (i < 0) return;
    shown.splice(i, 1);
    t.el.classList.add('out');
    setTimeout(() => { t.el.remove(); next(); }, 220);
  };
  const run = t => { t.since = performance.now(); t.timer = setTimeout(() => drop(t), t.left); };
  function put({ kind, title = '', text = '' }) {
    const k = KINDS[kind] ?? KINDS.note, el = document.createElement('div');
    el.className = `toast t-${KINDS[kind] ? kind : 'note'}`;
    el.innerHTML = `<i>${k.pic}</i><p><small>${k.says}</small>${title ? `<b>${maths(title)}</b>` : ''}${text ? `<span>${maths(text)}</span>` : ''}</p>`;
    box.prepend(el);
    live.textContent = [k.says, plain(title), plain(text)].filter(Boolean).join('. ');
    const t = { el, left: STAY + PER * (String(title).length + String(text).length), timer: 0, since: 0 };
    shown.push(t); run(t);
  }
  return {
    show(toast) { waiting.push(toast ?? {}); next(); },
    hold() { if (held) return; held = true; for (const t of shown) { clearTimeout(t.timer); t.left = Math.max(600, t.left - (performance.now() - t.since)); } },
    go() { if (held) { held = false; shown.forEach(run); } next(); },
    clear() { waiting.length = 0; [...shown].forEach(drop); }
  };
}

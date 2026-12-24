/* One line of talk at a time, letter by letter. The whole line is laid out at once and its letters only
   become visible, so the box has its final size from the start and nothing is measured while it types.
   Mathematics in a line is set as everywhere else (maths.js): q_0 types as a q and a small 0 below it. */
import { glued, glyph, plain, signs, WRAPS } from './maths.js';

const STEP = 36, GAP = 16;   /* ms for a letter, and for the space between words */
const REST = { ',': 130, ':': 190, '·': 190, '\u0387': 190, '—': 160, '.': 290, '!': 290, '?': 290, ';': 290, '…': 290 };
/* A line stays until the player has read it and says so (E, or a tap on the box), and .more shows that it waits. Only with the setting
   «Μόνοι τους», or in a scene that is on offer to be skipped (flows), does it leave by itself: READ + PER a letter once it is all there. */
const READ = 2600, PER = 38;

/** box: the .talk element. live: where screen readers hear the whole line, once.
    page: while a line is on the screen it carries data-talk, 'said' or 'thought', so that whatever shares the top of a phone
    with the talk box can step aside (play.css, «Toasts»).
    change(): called when a line comes onto the screen and when the last one leaves it, however it leaves. */
export function createSpeech(box, live, on, page = null, change = null) {
  const name = box.querySelector('.who'), text = box.querySelector('.text');
  let line = null, letters = [], chars = [], due = [], first = new Set(), shown = 0, began = 0, ends = 0, timer = 0, held = null, waits = false, rests = false, whole = null;

  const stay = () => waits || rests ? Infinity : READ + PER * letters.length;
  const leave = () => { const was = line; clearTimeout(timer); line = null; held = null; whole = null; rests = false; box.classList.remove('on', 'more'); if (page) delete page.dataset.talk; if (was) change?.(); };
  /* The last letter is on the page: whoever waited for that hears it, once. */
  const told = () => { const tell = whole; whole = null; box.classList.toggle('more', rests); tell?.(); };
  const tick = () => {
    const now = performance.now() - began;
    for (; shown < letters.length && due[shown] <= now; shown++) {
      letters[shown].className = 'on';
      if (first.has(shown)) on.letter(' ', line.voice); /* a new word: the voice starts from another pitch */
      on.letter(chars[shown], line.voice);
    }
    if (shown === letters.length) told();
    if (shown === letters.length && !ends) ends = now + stay();
    if (shown === letters.length && now >= ends) leave();
    else if (shown < letters.length || ends < Infinity) timer = setTimeout(tick, (shown < letters.length ? due[shown] : ends) - now);
  };

  return {
    /** wait: the line stays until hush() or the next line, for a question that waits for its answer.
        heard: more for the screen reader, after the line.
        then: called once when the whole line is on the page, typed to the end or shown by finish(). Never, if it is taken away first. */
    say(l, { wait = false, heard = '', then = null } = {}) {
      clearTimeout(timer);
      line = l; letters = []; chars = []; due = []; first = new Set(); shown = 0; held = null; waits = wait; whole = then;
      rests = !wait && !l.flows && on.settings?.talk !== 'auto'; box.classList.remove('more');
      /* A rest after punctuation only where a breath would be: before a space, not inside 3.141 or 11:05. */
      const all = signs(l.text), glue = glued(all), root = document.createDocumentFragment(), open = [], path = [root];
      const slow = l.slow ?? 1;   /* a voice that falls asleep: so many times slower */
      let t = 90, word = 0;
      all.forEach((sign, i) => {
        /* The same wrappers as maths(): a word that must stay on one line, a bar, below or above the line, the line under the head. */
        if (glue[i] !== word) {
          word = glue[i]; open.length = 0; path.length = 1;
          path[0] = word ? root.appendChild(Object.assign(document.createElement('span'), { className: 'm-w' })) : root;
        }
        const want = WRAPS.map(f => f(sign) || '');
        let same = 0;
        while (same < open.length && open[same] === want[same]) same++;
        open.length = same; path.length = same + 1;
        for (let k = same; k < want.length; k++) {
          const [tag, look] = want[k].split(/ class="|"/), el = tag ? path[k].appendChild(document.createElement(tag)) : path[k];
          if (look) el.className = look;
          open.push(want[k]); path.push(el);
        }
        const c = sign.c, into = path.at(-1);
        if (/\s/.test(c)) { into.append(c); t += GAP * slow; first.add(letters.length); return; }
        const s = document.createElement('span'), drawn = glyph(c);
        if (drawn) s.innerHTML = drawn; else s.textContent = c;
        into.append(s); letters.push(s); chars.push(c); due.push(t);
        /* «Έρχομαι.» rests after the closing mark, for as long as its full stop asks. */
        t += STEP * slow + (/\s/.test(all[i + 1]?.c ?? '') ? REST[/[»”’)]/.test(c) ? all[i - 1]?.c : c] ?? 0 : 0);
      });
      text.replaceChildren(root);
      text.classList.remove('all');
      name.textContent = l.who ?? ''; name.hidden = !l.who;
      box.classList.toggle('thought', !l.who);
      box.classList.add('on');
      if (page) page.dataset.talk = l.who ? 'said' : 'thought';
      live.textContent = (l.who ? l.who + ': ' : '') + plain(l.text) + (heard ? ' ' + heard : '');
      began = performance.now(); ends = 0;
      change?.();
      tick();
    },
    get typing() { return !!line && shown < letters.length; },
    get saying() { return !!line; },
    /** Will it stay until the player sends it away? */
    get waiting() { return !!line && rests; },
    /** Show the rest at once. */
    finish() {
      if (!line || shown === letters.length) return;
      shown = letters.length;
      text.classList.add('all');
      ends = (held ?? performance.now() - began) + stay();
      told();
      if (held === null) { clearTimeout(timer); tick(); }
    },
    hush: leave,
    /** The game is paused: the line waits. */
    hold() { if (line && held === null) { held = performance.now() - began; clearTimeout(timer); } },
    go() { if (line && held !== null) { began = performance.now() - held; held = null; tick(); } }
  };
}

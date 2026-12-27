/* One line of talk at a time, letter by letter. The whole line is laid out at once and its letters only
   become visible, so the box has its final size from the start and nothing is measured while it types.
   Mathematics in a line is set as everywhere else (maths.js): q_0 types as a q and a small 0 below it.

   The box can turn back. Every line belongs to a conversation (said.js), and while one is on the screen turn(-1) shows the
   line before it, whole and silent, and turn(1) the next one, up to the line that is being said. Meanwhile that line waits where
   it was: its letters, its clock and whoever waits for it know nothing of this. .prior on the box: there is a line to go back to.
   .back: an older one is shown, and .prev b says which, «2 από 5» (otherwise «πίσω»). A new line, or the end of this one, ends the looking back.
   Under a finger the box never gets lower within a conversation, so the ‹ stays where the thumb is, however short the line before was.
   A line is as long as whoever says it needs. Where it would take too much of a phone's picture the box gives way and not the words: smaller letters (.long, give()). */
import { glued, glyph, maths, plain, signs, WRAPS } from './maths.js';

const STEP = 36, GAP = 16;   /* ms for a letter, and for the space between words */
const REST = { ',': 130, ':': 190, '·': 190, '\u0387': 190, '—': 160, '.': 290, '!': 290, '?': 290, ';': 290, '…': 290 };
/* A line stays until the player has read it and says so (E, or a tap on the box), and .more shows that it waits. Only with the setting
   «Μόνοι τους», or in a scene that is on offer to be skipped (flows), does it leave by itself: READ + PER a letter once it is all there. */
const READ = 2600, PER = 38;
/* Of the height of a phone, held upright and on its side, by itself and over a machine: more than this only in smaller letters, or the box would lie over the pigeon's face, or over the lowest circles. */
const SHARE = { up: [.3, .16], side: [.31, .24] };

/** box: the .talk element. live: where screen readers hear the whole line, once.
    page: while a line is on the screen it carries data-talk, 'said' or 'thought', so that whatever shares the top of a phone
    with the talk box can step aside (play.css, «Toasts»).
    change(): called when a line comes onto the screen and when the last one leaves it, however it leaves.
    book(line) → { lines }: writes the line down and gives the conversation it is now the last line of (said.js), or nothing. */
/** Words that stand somewhere else, over his head on the test floor, and he says them all the same: «any time he speeks its just text without the sound of him speaking like real dialuges do» (the user, 27/12/2026).
    The same letters in the same time as in the box, and his mouth moves as long as he says them. letter: what the box calls for each. busy(): the box is speaking, and it goes before any call.
    say({ voice, text, mouth(on)? })   stop() */
export function calls(letter, busy) {
  let timer = 0, mouth = null;
  const stop = () => { clearTimeout(timer); mouth?.(false); mouth = null; };
  return { stop, say(l) {
    stop(); if (!l?.voice || !l.text || busy()) return;
    const all = [...l.text]; let i = 0; mouth = l.mouth ?? null; mouth?.(true);
    (function next() {
      if (i >= all.length) return stop();
      const c = all[i++], gap = /\s/.test(c); letter(c, l.voice);
      timer = setTimeout(next, gap ? GAP : STEP + (/\s/.test(all[i] ?? '') ? REST[c] ?? 0 : 0));
    })();
  } };
}
export function createSpeech(box, live, on, page = null, change = null, book = null) {
  const name = box.querySelector('.who b') ?? box.querySelector('.who'), tag = box.querySelector('.who'), text = box.querySelector('.text'), past = box.querySelector('.old'), where = box.querySelector('.prev b');
  let line = null, letters = [], chars = [], due = [], first = new Set(), shown = 0, began = 0, ends = 0, timer = 0, held = null, waits = false, rests = false, whole = null;
  let tall = 0;   /* how high the box has been in this conversation */
  let talk = null, mine = -1, at = -1;   /* the conversation, which of its lines is being said, and which older one is shown instead (−1: none) */
  const stops = new Set();   /* who holds the line: the menu, and whoever reads an older one */

  const stay = () => waits || rests ? Infinity : READ + PER * letters.length;
  /* who: the name on the box, or none for a thought. */
  const dress = who => { name.textContent = who ?? ''; tag.hidden = !who; box.classList.toggle('thought', !who); if (page) page.dataset.talk = who ? 'said' : 'thought'; };
  const show = i => {
    at = i;
    box.classList.toggle('back', i >= 0);
    if (where) where.textContent = i >= 0 ? `${i + 1} από ${mine + 1}` : mine > 0 ? 'πίσω' : '';
    if (i < 0) { dress(line.who); return give(); }
    const l = talk.lines[i];
    if (past) past.innerHTML = maths(l.text);
    dress(l.mine ? 'Εσύ' : l.who); give();
    live.textContent = `Πριν, ${i + 1} από ${mine + 1}. ${l.who ? l.who + ': ' : ''}${plain(l.text)}`;
  };
  const most = () => { const { innerWidth: w, innerHeight: h } = globalThis; return h * SHARE[h > w ? 'up' : 'side'][+('machine' in page.dataset)]; };
  /* How high would it be by itself, whatever it has been in this conversation? */
  const give = () => {
    const was = box.style.minHeight; box.classList.remove('long'); if (page?.dataset.hands !== 'touch') return;
    box.style.minHeight = ''; if (box.offsetHeight > most()) box.classList.add('long'); box.style.minHeight = was;
  };
  const steady = () => {
    const touch = page?.dataset.hands === 'touch', small = mine > 0 && box.classList.contains('long');   /* nor do its letters grow again */
    give(); if (small) box.classList.add('long'); tall = touch && mine > 0 ? Math.min(tall, most()) : 0;
    box.style.minHeight = tall ? `${tall}px` : '';
    if (touch) tall = Math.max(tall, box.offsetHeight || 0);
  };
  globalThis.addEventListener?.('resize', () => { tall = 0; box.style.minHeight = ''; if (line) give(); });
  const hold = why => { stops.add(why); if (line && held === null) { held = performance.now() - began; clearTimeout(timer); } };
  const go = why => { stops.delete(why); if (line && held !== null && !stops.size) { began = performance.now() - held; held = null; tick(); } };
  const leave = () => {
    const was = line;
    clearTimeout(timer); line = null; held = null; whole = null; rests = false; talk = null; mine = at = -1; stops.delete('back');
    box.classList.remove('on', 'more', 'back', 'prior'); if (page) delete page.dataset.talk; if (was) change?.();
  };
  /* The last letter is on the page: whoever waited for that hears it, once. */
  const told = () => { const tell = whole; whole = null; box.classList.toggle('more', rests); tell?.(); };
  function tick() {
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
  }

  const over = calls(on.letter, () => !!line);

  return {
    aloud: over.say,
    /** wait: the line stays until hush() or the next line, for a question that waits for its answer.
        heard: more for the screen reader, after the line.
        then: called once when the whole line is on the page, typed to the end or shown by finish(). Never, if it is taken away first. */
    say(l, { wait = false, heard = '', then = null } = {}) {
      clearTimeout(timer); over.stop();
      line = l; letters = []; chars = []; due = []; first = new Set(); shown = 0; held = null; waits = wait; whole = then;
      talk = book?.(l) ?? null; mine = talk ? talk.lines.length - 1 : -1; at = -1; stops.delete('back');
      box.classList.remove('back'); box.classList.toggle('prior', mine > 0); if (where) where.textContent = mine > 0 ? 'πίσω' : '';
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
      dress(l.who);
      box.classList.add('on'); steady();
      live.textContent = (l.who ? l.who + ': ' : '') + plain(l.text) + (heard ? ' ' + heard : '');
      began = performance.now(); ends = 0;
      change?.();
      if (stops.size) held = 0; else tick();
    },
    /** step −1: the line before the one that is shown. 1: the one after it, as far as the line that is being said.
        → true if another line is shown now. Nothing that happens in the game hears of it. */
    turn(step) {
      if (!line || !talk) return false;
      const now = at < 0 ? mine : at, to = Math.max(0, Math.min(mine, now + Math.sign(step)));
      if (to === now) return false;
      if (to === mine) { show(-1); go('back'); } else { hold('back'); show(to); }
      return true;
    },
    /** An older line is shown instead of the one that is being said. */
    get back() { return at >= 0; },
    /** Is there a line before the one that is shown? */
    get prior() { return !!line && (at < 0 ? mine : at) > 0; },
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
    hold: () => hold('menu'), go: () => go('menu')
  };
}

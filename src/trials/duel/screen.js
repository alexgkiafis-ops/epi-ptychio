/* What of the duel lies on the screen: the strip (the language, n, the word as cells with y under its piece, how often it stands there, and what the frame says; at the end of a level the lines of the exam) and
   the two hands: a cross of four buttons for the left thumb, the big button and two small ones for the right. What a button does is written on it, and it is the same for a key, a mouse and a finger. Style: duel.css.
   A sign comes when it is needed, with its half sentence: i beside the word («το y γράφεται 2 φορές: i = 2»), x and z and the rest in the proof, under the line they stand in.
   While he speaks the cross is there already, and what is pressed on it is kept until it is the player's turn (index.js).

     const h = createScreen({ press(way), lift(way), go(), rise(), swap(), touch(k) })
       strip                    the element for game.panel(). On a phone it says the language in words too: there the board behind him is too small to read
       up(yes)                  the hands are there       show(s, move, { busy, line, talks })   match.show, match.move(), he moves, something waits for E, and it is a line of his        blink(on)   on: the big button, he is not through yet. Else «Σήκω»: that key means nothing now
       remove() */
import { maths } from '../../ui/maths.js';
import { BOARD, BOX, KEYS, OFTEN } from './words.js';
import './duel.css';

const el = (tag, look, on) => { const e = document.createElement(tag); e.className = look; on?.append(e); return e; };
const WAYS = { up: 'W', left: 'A', right: 'D', down: 'S' };
/** No line ends inside a sum or a comparison, nor between a number and its letter: «n + 1 a» stays together. */
export const tie = text => text.replace(/ ([≥≤=≠∈∉+−]) /g, '\u00a0$1\u00a0').replace(/(^|\s)(n|\d+n?) ([ab])(?![\p{L}^_])/gu, '$1$2\u00a0$3');
const set = text => maths(tie(text)).replaceAll(BOX, '<i class="duel-box"></i>');

export function createScreen(on) {
  const strip = el('div', 'duel'), plain = el('div', 'duel-plain', strip), first = el('div', 'duel-row', strip), lang = el('span', 'duel-l', first), num = el('span', 'duel-n', first), says = el('span', 'duel-v', first), second = el('div', 'duel-row', strip), word = el('div', 'duel-word', second), times = el('span', 'duel-i', second), paper = el('div', 'duel-paper', strip);
  const hands = el('div', 'duel-hands'), cross = el('div', 'duel-cross', hands), middle = el('b', 'duel-mid', cross), right = el('div', 'duel-right', hands), small = el('div', 'duel-small', right);
  /* A finger answers when it comes down, and may stay: «Σβήσε ένα» held wipes all of it. */
  const button = (look, key, box, down, up) => { const b = el('button', `duel-key ${look}`, box), t = el('span', '', b), k = el('kbd', '', b); k.textContent = key; b.tabIndex = -1; b.dataset.key = `Key${key}`;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('held'); down(); }); for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, () => { if (b.classList.contains('held')) { b.classList.remove('held'); up?.(); } });
    b.click = () => { down(); up?.(); };
    let was = null; b.say = (text, off = false) => { if (was !== (was = `${text}${off}`)) { t.innerHTML = maths(text); b.classList.toggle('none', !text); b.classList.toggle('off', off); b.classList.toggle('long', [...text].length > 2); b.setAttribute('aria-label', text); } }; return b; };
  const ways = Object.fromEntries(Object.entries(WAYS).map(([way, key]) => [way, button(way, key, cross, () => on.press(way), () => on.lift(way))]));
  const swap = button('swap', 'C', small, on.swap), rise = button('rise', 'Q', small, on.rise), big = button('big', 'E', right, on.go); rise.say(KEYS.up);
  const root = document.getElementById('ui'), hud = root.querySelector('.hud') ?? root;
  let cells = [], told = '';
  word.addEventListener('pointerdown', e => { const b = e.target.closest?.('b'); if (b) { e.preventDefault(); e.stopPropagation(); on.touch(+b.dataset.k); } });

  return {
    strip, hands,
    up(yes) { if (yes) hud.append(hands); else hands.remove(); },
    blink(on = false) { const b = on ? big : rise; b.classList.remove('blink'); void b.offsetWidth; b.classList.add('blink'); },
    show(s, move, { busy = false, line = false, talks = false } = {}) {
      const c = busy && !talks ? null : move.cross;
      for (const way in ways) ways[way].say(c?.[way] ?? ''); cross.classList.toggle('none', !c); cross.classList.toggle('waits', talks); middle.innerHTML = maths(c ? move.middle : '');
      big.say(line ? KEYS.next : busy ? KEYS.faster : move.big, !busy && move.off); swap.say(busy ? '' : move.swap);
      const unsaid = s.slabs[0].endsWith(BOX), now = JSON.stringify([s.level, s.board, s.n, unsaid, s.frame, s.note, s.cells, s.times, s.had, s.lines, s.notes, s.locked]); if (now === told) return; told = now;
      plain.textContent = BOARD[s.board][0].replace(/^\d · /, ''); plain.classList.toggle('none', s.lines.length > 0); lang.innerHTML = maths(BOARD[s.board][1]); num.innerHTML = set(`n = ${s.n ?? BOX}`); num.classList.toggle('none', s.n === null && !unsaid);   /* the empty box is there from «γράψε εσύ πρώτα» until he says it, as on his slab */
      says.innerHTML = set(s.lines.length && !s.light ? '' : s.note); says.dataset.frame = s.frame;   /* the whole proof stands there alone */
      /* Only the cells that differ are written: eight presses are eight letters. */
      while (cells.length > s.cells.length) cells.pop().remove(); while (cells.length < s.cells.length) { const b = el('b', '', word); b.dataset.k = cells.length; cells.push(b); }
      s.cells.forEach((t, i) => { const b = cells[i], before = s.cells[i - 1], cut = before && before.at !== t.at && t.at ? ' cut' : '', look = `${t.c}${t.pow ? ' pow' : ''}${t.at ? ` ${t.at}` : ''}${t.ghost ? ' ghost' : ''}${cut}`; if (b.className !== look) b.className = look; b.dataset.part = t.at === 'y' && before?.at !== 'y' ? 'y' : ''; const text = t.pow ? `${t.c}^n` : t.c; if (b.dataset.t !== text) { b.dataset.t = text; b.innerHTML = `<span>${maths(text)}</span>`; } });
      word.classList.toggle('empty', !s.cells.length); word.classList.toggle('many', s.cells.length > 12);
      times.innerHTML = s.times === null ? '' : set(OFTEN(s.times, s.had));
      paper.innerHTML = s.lines.map(l => `<p${l.endsWith(':') ? ' class="head"' : ''}>${set(l)}</p>`).join('') + (s.notes.length ? `<p class="notes">${s.notes.map(l => `<span>${set(l)}</span>`).join('')}</p>` : ''); second.classList.toggle('none', s.lines.length > 0);
    },
    remove() { hands.remove(); }
  };
}

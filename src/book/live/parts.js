/* Small things that the living parts of the book are made of. Only on the page.
     el(tag, class, html)      button(html, class, act, label)      safe, maths: src/ui/maths.js
     active(el) → what has the focus, where el stands: in the open book of the game that is a tree of its own (held.js), and the document only knows the element round it
     strip(word, at) → the letters of a word in boxes: what is before `at` has been read, the one at `at` is lit. at = -1: nothing yet
     calm() → does this person want no movement?      sleep(ms)
     typed({ label, value, keys, rows, hold, number }) → { el, value, focus() }      a line (or lines) to write in, with keys below it for a phone: [['∪', 'ένωση'], 'a', …]
     player(fig, spec, tools) → { key(e), remove(), put(word) }      a word that runs through a machine: the tape, the keys, one step or all of them
          spec.alphabet  spec.word   spec.frames(word) → [{ says, … }…], the last one with yes: true | false | null      spec.show(frame, i, frames, move) → Promise, draws it. move: with movement
          spec.tape(word, frame) → HTML, when it is not the usual one      spec.beside: an element that stands beside the word */
import { maths, safe } from '../../ui/maths.js';
export { maths, safe };

export const el = (tag, name = '', html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
export function button(html, name, act, label = '') { const b = el('button', name, html); b.type = 'button'; if (act) b.onclick = act; if (label) b.setAttribute('aria-label', label); return b; }
export const active = el => el.getRootNode().activeElement ?? null;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, sleep = ms => new Promise(ok => setTimeout(ok, ms));
export const strip = (word, at = -1) => word ? [...word].map((l, i) => `<b class="${i === at ? 'at' : i < at ? 'read' : ''}">${maths(l)}</b>`).join('') : `<b class="none${at === 0 ? ' at' : ''}">ε</b>`;
export const verdict = (yes, words = ['ΝΑΙ', 'ΟΧΙ']) => `<b class="verdict ${yes ? 'yes' : 'no'}">${yes ? words[0] : words[1]}</b>`;

export function typed({ label, value = '', keys = [], rows = 1, hold = '', number = false }) {
  const box = el('div', 'field'), id = `w${Math.random().toString(36).slice(2, 8)}`, l = el('label', '', maths(label)); l.htmlFor = id;
  const input = el(rows > 1 ? 'textarea' : 'input'); input.id = id; if (rows > 1) input.rows = rows; else input.type = 'text';
  Object.assign(input, { autocomplete: 'off', spellcheck: false, value, placeholder: hold }); input.setAttribute('autocapitalize', 'off'); input.setAttribute('autocorrect', 'off');
  /* On a phone the keys below are enough, and its own keyboard would cover the question. */
  if (number) input.inputMode = 'decimal'; else if (keys.length && matchMedia('(pointer: coarse)').matches) input.inputMode = 'none';
  const put = t => { const a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a; input.setRangeText(t, a, b, 'end'); input.dispatchEvent(new Event('input', { bubbles: true })); };
  const cut = () => { const a = input.selectionStart ?? input.value.length, b = input.selectionEnd ?? a; if (a === b && !a) return; input.setRangeText('', a === b ? a - (input.value.codePointAt(a - 1) > 0xdbff && a > 1 ? 2 : 1) : a, b, 'end'); input.dispatchEvent(new Event('input', { bubbles: true })); };
  box.append(l, input);
  if (keys.length) {
    const row = el('div', 'keys');
    for (const k of keys) { const [t, name, text = t] = [k].flat(); const b = button(text === '\n' ? '↵' : maths(t), 'key', () => put(text), name ?? (t === ' ' ? 'κενό' : `γράψε ${t}`)); row.append(b); }
    row.append(button('⌫', 'key', cut, 'Σβήσε το τελευταίο'));
    /* A key takes no focus, so the place in the text stays where it was. */
    row.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    box.append(row);
  }
  return { el: box, input, get value() { return input.value; }, set value(v) { input.value = v; }, focus: () => input.focus({ preventScroll: true }) };
}

const MOST = 12;
export function player(fig, { alphabet, word = '', frames, show, tape = null, clear = () => {}, pace = 560, words, beside = null }, { sound = () => {} } = {}) {
  const box = el('div', 'run'), row = el('p', 'tape'), keys = el('div', 'keys'), said = el('p', 'said');
  let list = null, i = -1, turn = 0, busy = false, gone = false;
  box.tabIndex = 0; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Δοκίμασε μια λέξη'); said.setAttribute('aria-live', 'polite'); row.setAttribute('aria-label', 'Η λέξη σου');
  const paint = () => { row.innerHTML = tape && list ? tape(word, list[i]) : strip(word, i < 0 ? -1 : list?.[i]?.read ?? i); row.classList.toggle('turing', !!tape && !!list); row.classList.toggle('many', row.children.length > 8); };
  const say = f => { said.innerHTML = f.yes === undefined || f.yes === null ? maths(f.says) : `${verdict(f.yes, words)}${maths(f.says)}`; };
  function put(w, quiet) { turn++; busy = false; word = w; list = null; i = -1; clear(); paint(); go.querySelector('span').textContent = 'Διάβασε'; if (!quiet) said.innerHTML = maths(word ? 'Πάτα «Διάβασε», ή προχώρα ένα βήμα τη φορά.' : 'Η ε, η κενή λέξη. Διαβάζεται κι αυτή.'); }
  /** One step. false when there is none left. */
  async function step(mine) {
    list ??= frames(word); if (i >= list.length - 1) return false;
    i++; const f = list[i]; if (!f.quiet) sound('tick');
    paint(); await show(f, i, list, !calm()); if (gone || mine !== turn) return false;
    say(f); if (f.yes !== undefined && i === list.length - 1) sound(f.yes ? 'stamp' : 'back');
    return i < list.length - 1;
  }
  async function read() {
    if (busy) { turn++; busy = false; go.querySelector('span').textContent = 'Συνέχισε'; return; }
    if (list && i >= list.length - 1) put(word, true);
    const mine = ++turn; busy = true; go.querySelector('span').textContent = 'Σταμάτα';
    while (await step(mine)) { await sleep(calm() ? pace : list.length > 30 ? 120 : pace * .55); if (gone || mine !== turn) return; }
    if (mine === turn) { busy = false; go.querySelector('span').textContent = 'Ξανά'; }
  }
  const one = async () => { if (busy) { turn++; busy = false; } if (list && i >= list.length - 1) put(word, true); const mine = ++turn, more = await step(mine); if (mine === turn) go.querySelector('span').textContent = more ? 'Συνέχισε' : 'Ξανά'; };
  const add = l => { if ([...word].length < MOST) { put(word + l); sound('tick'); } }, cut = () => { if (word) { put([...word].slice(0, -1).join('')); sound('tick'); } };
  const go = button('<span>Διάβασε</span>', 'go', read);
  keys.append(...alphabet.map(l => button(maths(l), 'key', () => add(l), `γράψε ${l}`)), button('⌫', 'key', cut, 'Σβήσε το τελευταίο γράμμα'), button('Ένα βήμα', 'quiet', one), go);
  if (beside) { const both = el('div', 'both'); both.append(row, beside); box.append(both, keys, said); } else box.append(row, keys, said);
  fig.querySelector('figcaption') ? fig.querySelector('figcaption').before(box) : fig.append(box);
  put(word, true); said.innerHTML = maths('Γράψε δική σου λέξη, και πάτα «Διάβασε».');
  return {
    el: box, put,
    key(e) {
      const on = active(box); if (!box.contains(on)) return false;
      if (alphabet.includes(e.key)) { add(e.key); return true; }
      if (e.key === 'Backspace') { cut(); return true; }
      if (e.key === 'Enter' && !on.matches('button')) { read(); return true; }
      return false;
    },
    remove() { gone = true; turn++; }
  };
}

/* Ready pieces for game.panel(): the word being read, a tape with its head, a stack. Each function returns an element
   with a few methods of its own. Signs are set as mathematics (maths.js), so '▷', '⊔' and 'q_0' look as they should.
   Nothing here measures the page: where the marker stands is a number handed to play.css («Pieces»), which also decides
   how many cells fit on this screen and slides the rest. Changing a piece costs a few writes, so do it when something
   happens in the world, not in every frame.

     const w = word('abba', { name: 'Λέξη' });   game.panel(w);
     w.at(0)                 the marker is on the first letter. What is before it has been read. w.at(4): past the end. w.at(null): no marker
     w.set('ab', 0)          another word. '' shows as ε
     w.look('good')          'good', 'bad', 'hot' or '' for the whole piece: accepted, rejected, something is happening

     const t = tape('▷ab', { head: 1, state: 'q_0', name: 'Ταινία' });   cells: a string, one sign each, or an array of signs
     t.head(2, 'q_1')        the head moves, the tape slides under it. The state is optional
     t.write(2, '⊔')         one cell changes. Cells past the end are blank, as far as you like
     t.set('▷ba', 1)   t.look('bad')   t.cells → the signs now on it

     const s = stack(['Z'], { name: 'Στοίβα' });   from the bottom up
     s.push('a')   s.pop() → 'a'   s.set(['Z', 'a'])   s.look('hot')   s.items → from the bottom up
                             It shows the top six, the top one lit. On a screen that is low (a phone on its side) it lies down
                             and shows four, the top at the left, as the course writes a stack: the first sign of γ in (q, w, γ)

     const b = button('Από την αρχή', () => …, { key: 'KeyR' })   pressed with a finger, or with its key, which it shows. The game keeps
     b.set('Σβήσ’ το')       E, W A S D, the arrows, Space, Enter, Esc, P, M and N for itself. b.disabled = true: not now

     game.panel(row(w, s, b))   several side by side: on a narrow screen they stand one above the other.
                             A phone on its side is 390 pixels high: a word, a stack and two buttons are one row there, with a tape two.
                             While a panel is up on such a screen, what is said stands at the bottom between the thumbs (play.css) */
import { maths, plain } from './maths.js';

const BLANK = '⊔', SPARE = 16;   /* blank cells kept ready to the right of the head: more than any screen shows */
const low = matchMedia('(max-height: 480px)'), shown = () => low.matches ? 4 : 6;   /* the stack shows this many from the top */
const el = (tag, look, html) => { const e = document.createElement(tag); if (look) e.className = look; if (html !== undefined) e.innerHTML = html; return e; };
const list = cells => typeof cells === 'string' ? [...cells] : [...cells ?? []];

function piece(kind, name) {
  const box = el('div', `piece ${kind}`);
  if (name) box.append(el('span', 'tag', maths(name)));
  box.look = k => { box.dataset.look = k ?? ''; return box; };
  return box;
}

/** Cells in a window that slides to keep cell --i in sight. */
function strip(box) {
  const win = box.appendChild(el('div', 'window')), cells = win.appendChild(el('div', 'cells')), mark = cells.appendChild(el('i', 'mark'));
  return {
    cells, mark,
    /** Makes the row show exactly these signs, changing only the cells that differ. */
    fill(signs) {
      const have = cells.querySelectorAll('b');
      signs.forEach((c, i) => {
        const b = have[i] ?? cells.insertBefore(el('b'), mark);
        if (b.dataset.c !== c) { b.dataset.c = c; b.innerHTML = maths(c); }
      });
      for (let i = signs.length; i < have.length; i++) have[i].remove();
      box.style.setProperty('--n', signs.length);
    },
    at(i, read) {
      box.classList.toggle('none', i === null);
      if (i !== null) box.style.setProperty('--i', i);
      cells.querySelectorAll('b').forEach((b, k) => { b.className = i === null ? '' : k === i ? 'at' : read && k < i ? 'read' : ''; });
    }
  };
}

export function word(text = '', { at = null, name = '' } = {}) {
  const box = piece('word', name), s = strip(box);
  let now = '', where = null;
  const say = () => box.setAttribute('aria-label', `${name ? plain(name) + ': ' : ''}${now ? plain(now) : 'ε, η κενή λέξη'}${where === null || !now ? '' : where >= [...now].length ? '. Διαβάστηκε όλη.' : `. Γράμμα ${where + 1}: ${[...now][where]}`}`);
  box.setAttribute('role', 'img');
  box.set = (t, i = null) => { now = list(t).join(''); s.fill(now ? [...now] : ['ε']); box.classList.toggle('empty', !now); return box.at(i); };
  box.at = i => { where = i === null || i === undefined ? null : Math.max(0, Math.min([...now].length, i)); s.at(where, true); say(); return box; };
  return box.set(text, at);
}

export function tape(cells = '', { head = 0, state = '', name = '' } = {}) {
  const box = piece('tape', name), s = strip(box), chip = s.mark.appendChild(el('span', 'state'));
  let now = [], where = 0;
  const show = () => {
    /* Always blank cells ahead of the head, so the tape never looks as if it ends. */
    const n = Math.max(now.length, where + 1) + SPARE;
    s.fill(Array.from({ length: n }, (_, i) => now[i] ?? BLANK));
    s.at(where, false);
    box.setAttribute('aria-label', `${name ? plain(name) + ': ' : ''}${plain(now.join(' '))}. Η κεφαλή στο κελί ${where + 1}, πάνω στο ${plain(now[where] ?? BLANK)}${chip.textContent ? ', κατάσταση ' + plain(chip.dataset.c) : ''}`);
    return box;
  };
  box.setAttribute('role', 'img');
  box.set = (c, h = 0, q) => { now = list(c); return box.head(h, q); };
  box.head = (i, q) => {
    where = Math.max(0, i | 0);
    if (q !== undefined && q !== chip.dataset.c) { chip.dataset.c = q; chip.innerHTML = maths(q); chip.hidden = !q; }
    return show();
  };
  box.write = (i, c) => { while (now.length < i) now.push(BLANK); now[i] = c; return show(); };
  Object.defineProperty(box, 'cells', { get: () => [...now] });
  chip.hidden = true;
  return box.set(cells, head, state);
}

export function stack(items = [], { name = '' } = {}) {
  const box = piece('stack', name), pile = box.appendChild(el('div', 'pile')), more = box.appendChild(el('small', 'more'));
  let now = [];
  const tell = () => {
    more.textContent = now.length > shown() ? `+${now.length - shown()}` : '';
    box.classList.toggle('empty', !now.length);
    box.setAttribute('aria-label', `${name ? plain(name) + ': ' : ''}${now.length ? `από πάνω προς τα κάτω ${plain([...now].reverse().join(' '))}` : 'άδεια'}`);
    return box;
  };
  /* The pile lists the top first. Only the first few are laid out; one that leaves is taken away when it has faded. */
  const card = c => el('b', '', maths(c));
  const tidy = () => { const live = pile.querySelectorAll('b:not(.gone)'), n = shown(); live.forEach((b, i) => { b.hidden = i >= n; }); };
  box.setAttribute('role', 'img');
  box.set = all => { now = list(all); pile.replaceChildren(...[...now].reverse().map(card)); tidy(); return tell(); };
  box.push = c => { now.push(c); pile.prepend(card(c)); pile.firstChild.classList.add('new'); tidy(); return tell(); };
  box.pop = () => {
    if (!now.length) return undefined;
    const c = now.pop(), top = pile.querySelector('b:not(.gone)');
    top.classList.add('gone'); setTimeout(() => top.remove(), 160);
    tidy(); tell();
    return c;
  };
  Object.defineProperty(box, 'items', { get: () => [...now] });
  return box.set(items);
}

export function button(text, act, { key }) {
  const b = el('button', 'press'), sign = b.appendChild(el('kbd', '', key.replace(/^(Key|Digit)/, ''))), words = b.appendChild(el('span'));
  b.dataset.key = key; b.tabIndex = -1; b.onclick = () => act();
  sign.ariaHidden = 'true';
  b.set = t => { words.innerHTML = maths(t); return b; };
  return b.set(text);
}

/** Several pieces as one thing for the panel. */
export function row(...pieces) {
  const box = el('div', 'pieces');
  box.append(...pieces);
  return box;
}

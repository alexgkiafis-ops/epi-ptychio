/* Four pieces to try in a book, next to those of src/ui/pages.js: for live(element, tools) → { key(code) → true if it used it, remove() }. Style: reader.css, and
   what only these need is in here. Nothing touches the page before a piece is made, so the tests read the books in Node.

     circles(box, { sets, start, ask, tools })     two sets A and B as two circles with six numbers. A press on a number (or its key) moves it to the next part,
                 and the buttons show A ∪ B, A ∩ B, A − B, A̅ and whether A ⊆ B. sets: which of them, if not all
     expression(box, { choices, word, tools })     regular expressions, and a word of one's own: which sign of the expression gives each letter of it
     many(box, machine, { word, tools })           a nondeterministic machine reads a word: every state where it may be is lit
     flip(box, machine, { word, tools })           a deterministic machine, and one button that swaps its finals: what each of the two says to the same word

   Behind them, without a page, for the tests and the words of the books:
     OPS         { union: { sign, says, has(inA, inB) }, … }        parts(place) → { A, B }   place: { 1: 0…3 }, 1 is A and 2 is B
     about(op, place) → one sentence        follow(text, word) → { ok, at: [which letter of the expression, …], more }   more: it wanted another letter
     reach(m, word) → [[states] …]          way(m, word) → [states] of one path that accepts, or null
     neat(pages) → pages        short formulas stay on one line, and the paragraphs of an answer stand apart
     venn(a, b, tags) → HTML    two circles that only stand there. a, b: their names. tags: { 1: only in a, 2: only in b, 3: in both } what is written in a part, which is then coloured
     course(m, ids, word, yes) → HTML       such a path letter by letter, as trail() of pages.js draws it for a deterministic machine */
import { createDrawing } from '../../../ui/drawing.js';
import { maths } from '../../../ui/maths.js';
import { t } from '../../../ui/pages.js';
import { accepts, parse, toNFA } from '../../../theory/regex.js';
import { shortlex } from '../../../theory/words.js';

const MOST = 8, BEAT = 750;   /* letters of one's own word. ms for one letter */
const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
const button = (label, name, act) => { const b = el('button', name, label); b.type = 'button'; b.onclick = act; return b; };
const STYLE = `.bt{display:grid;justify-items:center;gap:.6rem}.bt>*{max-width:100%}.bt .keys-of{flex-wrap:wrap;justify-content:center}
.bt>svg:not(.dw){display:block;width:100%;max-width:27rem;height:auto}.bt .bt-n{cursor:pointer;outline:0}.bt .bt-n circle{fill:#fffaeb;stroke:#2a2018;stroke-width:1.6}
.bt .bt-n text{font:650 15px Commissioner,system-ui,sans-serif;fill:#2a2018;text-anchor:middle;pointer-events:none}.bt .bt-n:is(:hover,:focus-visible) circle{fill:#ffc42b}
.bt .bt-part{fill:transparent;transition:fill .2s}.bt .bt-part.on{fill:#ffd45e}.bt .bt-line{fill:none;stroke:#2a2018;stroke-width:2.2}.bt .bt-name{font:italic 650 20px Commissioner,system-ui,sans-serif;fill:#b2301f;text-anchor:middle}
#ui .reader .bt button[aria-pressed=true]{background:var(--yellow)}#ui .reader .bt .bt-few button{font-size:1.12rem;min-height:2.3rem}
.bt .bt-ex{display:flex;align-items:center;justify-content:center;gap:.06em;font-size:1.9rem;font-weight:600;line-height:1.3;white-space:pre}.bt .bt-ex b{padding:0 .16em;text-align:center;border-radius:.2em;font-weight:700}
.bt .bt-ex b.at{background:var(--yellow)}.bt .bt-ex i{font-style:normal}.bt .bt-ex b+i.up{margin-left:-.2em}.bt .bt-list{font-size:.95em;text-align:center}
@media(max-height:480px) and (min-width:561px){.bt{gap:.35rem 1.2rem}.bt .dw{max-height:38vh}.bt:has(>svg){grid-template-columns:minmax(0,1fr) auto;align-items:center}.bt>svg{grid-area:1/1/9/2}
.bt>svg~:not(svg){grid-column:2;max-width:18rem!important}.bt>svg:not(.dw){max-width:21rem}.bt .said{min-height:0;font-size:.94em;line-height:1.35}}`;
const begin = box => { box.classList.add('bt'); const s = document.createElement('style'); s.textContent = STYLE; box.append(s); };

export const neat = pages => pages.map(p => ({ ...p, html: p.html.replace(/ ([⇒−+·∈∉≠≤]) /g, '\u00a0$1\u00a0').replace(/<div class="answer">.*?<\/div>/gs, a => a.replace(/<\/p><p>/g, '</p><p style="margin-top:.45em">')) }));

/* ---------- Two sets ---------- */
export const OPS = {
  union: { sign: 'A ∪ B', says: 'όσα είναι στο A ή στο B, ή και στα δύο', has: (a, b) => a || b },
  both: { sign: 'A ∩ B', says: 'όσα είναι και στο A και στο B', has: (a, b) => a && b },
  minus: { sign: 'A − B', says: 'όσα είναι στο A και δεν είναι στο B', has: (a, b) => a && !b },
  not: { sign: 'A̅', says: 'όσα δεν είναι στο A', has: a => !a },
  within: { sign: 'A ⊆ B;', has: a => a }
};
export const parts = place => { const of = bit => Object.keys(place).map(Number).filter(n => place[n] & bit); return { A: of(1), B: of(2) }; };
const written = list => list.length ? `{${list.join(', ')}}` : '∅';
export function about(op, place) {
  const o = OPS[op], { A } = parts(place);
  if (op !== 'within') return `${o.sign} = ${written(Object.keys(place).map(Number).filter(n => o.has(!!(place[n] & 1), !!(place[n] & 2))))}: ${o.says}.`;
  const out = A.filter(n => !(place[n] & 2));
  if (!A.length) return 'Ναι. Το A είναι το ∅: δεν έχει κανένα στοιχείο που να λείπει από το B.';
  return out.length ? `Όχι. Το ${out[0]} είναι στο A και δεν είναι στο B. Φτάνει ένα τέτοιο.` : 'Ναι. Κάθε στοιχείο του A είναι και στο B.';
}
const PATHS = ['M4 4H356V186H4ZM180 31.6A75 75 0 1 0 180 158.4A75 75 0 1 0 180 31.6', 'M180 31.6A75 75 0 1 0 180 158.4A75 75 0 0 1 180 31.6', 'M180 31.6A75 75 0 1 1 180 158.4A75 75 0 0 0 180 31.6', 'M180 31.6A75 75 0 0 1 180 158.4A75 75 0 0 1 180 31.6'];
/* Where the numbers stand in each part: outside, only A, only B, both. */
const LEFT = [[95, 80], [95, 110], [125, 80], [125, 110], [110, 51], [110, 139]];
const SEATS = [[[28, 164], [332, 164], [28, 134], [332, 134], [60, 172], [300, 172]], LEFT, LEFT.map(([x, y]) => [360 - x, y]), [[164, 80], [196, 80], [164, 110], [196, 110], [180, 52], [180, 138]]];

export const venn = (a, b, tags = {}) => `<svg viewBox="0 0 360 190" role="img" aria-label="Δύο κύκλοι, ${a} και ${b}, με κοινό κομμάτι" style="display:block;width:100%;max-width:22rem;margin:0 auto .8rem">
  ${[1, 2, 3].filter(p => tags[p]).map(p => `<path fill="${p === 3 ? '#bfe0d3' : '#ffd98a'}" d="${PATHS[p]}"/>`).join('')}<g fill="none" stroke="#2a2018" stroke-width="2.2"><circle cx="140" cy="95" r="75"/><circle cx="220" cy="95" r="75"/></g>
  <g font-family="Commissioner,system-ui,sans-serif" text-anchor="middle"><g font-size="20" font-weight="650" font-style="italic" fill="#b2301f"><text x="58" y="42">${a}</text><text x="302" y="42">${b}</text></g>
  <g font-size="15" font-weight="600" fill="#2a2018">${[[1, 104], [3, 180], [2, 256]].filter(([p]) => tags[p]).map(([p, x]) => tags[p].split('\n').map((l, i, all) => `<text x="${x}" y="${100 + (i - (all.length - 1) / 2) * 19}">${l}</text>`).join('')).join('')}</g></g></svg>`;

export function circles(box, { sets = Object.keys(OPS), start = { 1: 1, 2: 1, 3: 3, 4: 3, 5: 2, 6: 0 }, ask = sets[0], tools: { sound = () => {} } = {} } = {}) {
  const place = { ...start }, names = Object.keys(place);
  let op = ask;
  begin(box);
  const pic = el('div'), row = el('div', 'keys-of bt-few'), said = el('p', 'said');
  pic.innerHTML = `<svg viewBox="0 0 360 190" role="group" aria-label="Δύο κύκλοι: τα σύνολα A και B">${PATHS.map((d, i) => `<path class="bt-part" data-p="${i}" fill-rule="evenodd" d="${d}"/>`).join('')}
    <rect class="bt-line" x="4" y="4" width="352" height="182"/><circle class="bt-line" cx="140" cy="95" r="75"/><circle class="bt-line" cx="220" cy="95" r="75"/><text class="bt-name" x="62" y="42">A</text><text class="bt-name" x="298" y="42">B</text>
    ${names.map(n => `<g class="bt-n" role="button" tabindex="0" data-n="${n}"><circle r="13"/><text y="5.5">${n}</text></g>`).join('')}</svg>`;
  const svg = pic.firstElementChild, move = n => { place[n] = { 0: 1, 1: 3, 3: 2, 2: 0 }[place[n]]; sound('tick'); paint(); };
  const paint = () => {
    const seen = [0, 0, 0, 0];
    for (const n of names) { const p = place[n], [x, y] = SEATS[p][seen[p]++]; const g = svg.querySelector(`[data-n="${n}"]`); g.setAttribute('transform', `translate(${x} ${y})`); g.setAttribute('aria-label', `Το ${n}: ${['έξω και από τα δύο', 'μόνο στο A', 'μόνο στο B', 'και στα δύο'][p]}. Πάτα για να το μετακινήσεις`); }
    svg.querySelectorAll('.bt-part').forEach(p => p.classList.toggle('on', !!OPS[op].has(!!(p.dataset.p & 1), !!(p.dataset.p & 2))));
    for (const b of row.children) b.setAttribute('aria-pressed', b.dataset.op === op);
    said.innerHTML = t(about(op, place));
  };
  svg.addEventListener('click', e => { const g = e.target.closest('.bt-n'); if (g) move(g.dataset.n); });
  row.append(...sets.map(k => { const b = button(maths(OPS[k].sign), '', () => { op = k; sound('tick'); paint(); }); b.dataset.op = k; return b; }));
  said.setAttribute('aria-live', 'polite');
  box.append(svg, row, said); paint();
  return { key(code) { const n = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1]; if (!(n in place)) return false; move(n); return true; }, remove() {} };
}

/* ---------- A word of one's own ---------- */
/** The tape, its keys, and what is said. read(word, still, beat) writes the answer itself. */
function writer(box, { alphabet, word, sound, read, extra = [] }) {
  const tape = el('p', 'tape-of'), row = el('div', 'keys-of'), said = el('p', 'said');
  let turn = 0, gone = false;
  const strip = (at = -1) => { tape.innerHTML = word ? [...word].map((l, i) => `<b class="${i === at ? 'at' : i < at ? 'read' : ''}">${l}</b>`).join('') : `<b class="none${at >= 0 ? ' at' : ''}">ε</b>`; };
  const say = (html, yes = null) => { said.className = `said${yes === null ? '' : yes ? ' yes' : ' no'}`; said.innerHTML = (yes === null ? '' : `<em>${yes ? 'ΝΑΙ' : 'ΟΧΙ'}</em> `) + t(html); };
  const put = w => { turn++; word = w; strip(); read(null); say(word ? 'Πάτα «Διάβασε».' : 'Η ε, η κενή λέξη. Διαβάζεται κι αυτή.'); };
  const add = l => { if (word.length < MOST) { put(word + l); sound('tick'); } }, cut = () => { if (word) { put(word.slice(0, -1)); sound('tick'); } };
  const go = () => { const mine = ++turn, still = () => !gone && mine === turn; read(word, still, ms => new Promise(ok => setTimeout(ok, ms ?? BEAT))); };
  const back = button('⌫', 'cut', cut);
  back.setAttribute('aria-label', 'Σβήσε το τελευταίο γράμμα');
  row.append(...alphabet.map(l => button(l, '', () => add(l))), back, button('<kbd>Enter</kbd><span>Διάβασε</span>', 'try', go), ...extra);
  tape.setAttribute('aria-label', 'Η λέξη σου'); said.setAttribute('aria-live', 'polite');
  box.append(tape, row, said); strip(); say('Γράψε μια λέξη και πάτα «Διάβασε».');
  return {
    strip, say, again: () => put(word), end: yes => sound(yes ? 'stamp' : 'back'),
    key(code) { const l = alphabet.find(l => code === 'Key' + l.toUpperCase()); if (l) add(l); else if (code === 'Backspace') cut(); else if (code === 'Enter' || code === 'Space') go(); else return false; return true; },
    remove() { gone = true; }
  };
}

/* ---------- A regular expression ---------- */
/* toNFA has one state for each letter as it is written, from the left: so a path through it says which letter of the expression was used. */
export function follow(text, word) {
  const m = toNFA(parse(text)), id = q => m.states.indexOf(q) - 1;
  let now = [[m.start]], far = now;
  for (const l of word) {
    const next = new Map();
    for (const p of now) for (const [from, x, to] of m.moves) if (from === p.at(-1) && x === l && !next.has(to)) next.set(to, [...p, to]);
    now = [...next.values()];
    if (!now.length) return { ok: false, at: far[0].slice(1).map(id), more: false };
    far = now;
  }
  const good = now.find(p => m.finals.includes(p.at(-1)));
  return { ok: !!good, at: (good ?? now[0]).slice(1).map(id), more: !good };
}
const first = (text, n) => { const tree = parse(text), out = []; let k = 0; for (const w of shortlex(['a', 'b'])) { if (accepts(tree, w)) out.push(w || 'ε'); if (out.length >= n || ++k > 600) break; } return out; };

export function expression(box, { choices, word = '', tools: { sound = () => {} } = {} } = {}) {
  let text = choices[0];
  begin(box);
  const row = el('div', 'keys-of bt-few'), big = el('p', 'bt-ex'), list = el('p', 'bt-list');
  const show = () => {
    big.innerHTML = [...text].map(c => /[ab]/.test(c) ? `<b>${c}</b>` : `<i${c === '*' ? ' class="up"' : ''}>${c === '∪' ? ' ∪ ' : c === ' ' ? '' : c}</i>`).join('');
    list.innerHTML = t(`Οι πρώτες λέξεις που βγάζει: ${first(text, 6).join(', ')}, …`);
    for (const b of row.children) b.setAttribute('aria-pressed', b.dataset.e === text);
  };
  const lit = i => big.querySelectorAll('b').forEach((b, k) => b.classList.toggle('at', k === i));
  row.append(...choices.map(c => { const b = button(maths(c), '', () => { text = c; sound('tick'); show(); w.again(); }); b.dataset.e = c; return b; }));
  box.append(row, big, list);
  const w = writer(box, {
    alphabet: ['a', 'b'], word, sound,
    async read(word, still, beat) {
      lit(-1);
      if (word === null) return;
      const { ok, at, more } = follow(text, word);
      for (const [i, k] of at.entries()) { w.strip(i); lit(k); w.say(`Το ${word[i]} βγαίνει από αυτό το ${word[i]} της έκφρασης.`); sound('tick'); await beat(); if (!still()) return; }
      w.strip(ok || more ? word.length : at.length); lit(-1); w.end(ok);
      if (ok) w.say(`Η ${text} βγάζει την ${word || 'ε'}.`, true);
      else if (more) w.say(word ? `Η λέξη τελείωσε, αλλά η ${text} θέλει κι άλλο γράμμα.` : `Η ${text} θέλει τουλάχιστον ένα γράμμα.`, false);
      else w.say(at.length ? `Μετά την ${word.slice(0, at.length)}, η ${text} δεν μπορεί να δώσει ${word[at.length]}.` : `Καμία λέξη της ${text} δεν αρχίζει με ${word[0]}.`, false);
    }
  });
  show();
  return { key: w.key, remove: w.remove };
}

/* ---------- Many places at once ---------- */
const go = (m, set, l) => m.states.map(s => s.id).filter(id => m.moves.some(([from, x, to]) => to === id && x === l && set.includes(from)));
export const reach = (m, word) => { const out = [[m.start]]; for (const l of word) out.push(go(m, out.at(-1), l)); return out; };
export function way(m, word) {
  const all = reach(m, word), end = all.at(-1).find(q => m.finals.includes(q));
  if (end === undefined) return null;
  const out = [end];
  for (let i = word.length - 1; i >= 0; i--) out.unshift(all[i].find(q => m.moves.some(x => x[0] === q && x[1] === word[i] && x[2] === out[0])));
  return out;
}
const called = (m, id) => m.states.find(s => s.id === id).name, or = (m, ids) => ids.map(q => called(m, q)).join(' ή στο ');
export const course = (m, ids, word, yes) => {
  const one = id => `<b${m.finals.includes(id) ? ' class="final"' : ''}><span>${maths(called(m, id))}</span></b>`;
  return `<p class="steps-of ${yes ? 'yes' : 'no'}"><span class="way" style="flex-wrap:wrap;row-gap:.4rem">${one(ids[0])}${ids.slice(1).map((q, i) => `<span class="hop"><i>${word[i]}</i>${one(q)}</span>`).join('')}</span><em>${yes ? 'ΝΑΙ' : 'ΟΧΙ'}</em></p>`;
};

const drawn = m => createDrawing({ states: m.states, alphabet: m.alphabet, may: m.moves.map(([from, , to]) => [from, to]), pad: .2 });
export function many(box, m, { word = '', tools: { sound = () => {} } = {} } = {}) {
  begin(box);
  const d = drawn(m);
  box.append(d.el); d.set(m);
  const w = writer(box, {
    alphabet: m.alphabet, word, sound,
    async read(word, still, beat) {
      if (word === null) return d.light(null);
      const all = reach(m, word);
      w.strip(0); d.light({ states: all[0] }); w.say(`Ξεκινάει από το ${called(m, m.start)}.`); await beat();
      for (const [i, l] of [...word].entries()) {
        if (!still()) return;
        w.strip(i); sound('tick'); d.light({ states: all[i], arrows: m.moves.filter(x => all[i].includes(x[0]) && x[1] === l) }); await beat(450);
        if (!still()) return;
        d.light({ states: all[i + 1] });
        w.say(all[i + 1].length ? `Διάβασε ${l}: μπορεί να είναι στο ${or(m, all[i + 1])}.` : `Διάβασε ${l}: δεν υπάρχει κανένας δρόμος πια.`); await beat(1100);
      }
      if (!still()) return;
      const good = way(m, word);
      w.strip(word.length); w.end(!!good);
      if (good) { d.light({ states: good, arrows: [...word].map((l, i) => [good[i], l]) }, 'good'); w.say(`Υπάρχει δρόμος που διαβάζει όλη τη λέξη και τελειώνει στο ${called(m, good.at(-1))}, που είναι τελική.`, true); }
      else w.say('Κανένας δρόμος δεν διαβάζει όλη τη λέξη και τελειώνει σε τελική.', false);
    }
  });
  return { key: w.key, remove() { w.remove(); d.remove(); } };
}

/* ---------- The complement ---------- */
export function flip(box, m, { word = '', tools: { sound = () => {} } = {} } = {}) {
  begin(box);
  const d = drawn(m), other = m.states.map(s => s.id).filter(q => !m.finals.includes(q));
  let swapped = false;
  const now = () => swapped ? other : m.finals, show = () => { d.set({ ...m, finals: now() }); swap.setAttribute('aria-pressed', swapped); };
  const swap = button('<span>Άλλαξε τις τελικές</span>', '', () => { swapped = !swapped; sound('stamp'); show(); w.again(); w.say(swapped ? 'Όσες καταστάσεις ήταν τελικές δεν είναι πια, και όσες δεν ήταν έγιναν. Τα βέλη έμειναν ίδια.' : 'Οι τελικές είναι πάλι όπως ήταν.'); });
  box.append(d.el);
  const w = writer(box, {
    alphabet: m.alphabet, word, sound,
    async read(word, still, beat) {
      if (word === null) return d.token(null);
      let at = m.start;
      d.token(at); w.strip(0); w.say(`Ξεκινάει από το ${called(m, at)}.`); await beat(450);
      for (const [i, l] of [...word].entries()) { if (!still()) return; w.strip(i); sound('tick'); at = await d.step(at, l); if (!still()) return; await beat(200); }
      if (!still()) return;
      const yes = now().includes(at);
      w.strip(word.length); w.end(yes);
      w.say(`Τελείωσε στο ${called(m, at)}, που ${yes ? '' : 'δεν '}είναι τελική. ${swapped ? 'Πριν αλλάξουν οι τελικές, ' : 'Αν αλλάξεις τις τελικές, '}${swapped ? `έπαιρνε ${yes ? 'ΟΧΙ' : 'ΝΑΙ'}` : `θα πάρει ${yes ? 'ΟΧΙ' : 'ΝΑΙ'}`}.`, yes);
    }
  });
  const under = el('div', 'keys-of bt-few'); under.append(swap); box.insertBefore(under, box.lastElementChild);
  show();
  return { key: w.key, remove() { w.remove(); d.remove(); } };
}

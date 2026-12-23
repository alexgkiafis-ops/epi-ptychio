/* What a page of a book is made of (src/courses/k25/books). A page is { title, html, live? }: html is made here from plain sentences, and live(element, tools)
   makes a piece of it work once it is on the screen. Nothing touches the page before that, so the tests read every book in Node. Style: reader.css.
   Mathematics is written as everywhere (maths.js), and [[words]] are the ones the page is about.

     t(text)                            one sentence as HTML
     say(...texts)                      paragraphs                     small(text)  a quiet line
     terms([[name, words]…])            a name, and what it is          signs([[sign, words]…])  each sign and how to read it
     cases([[true | false, claim, why, more]…])   what holds beside what does not, and why. more: HTML under it, such as a trail
     trail(machine, word)               the way of a word, circle by circle, and whether it is accepted. machine: from flat()
     wrongs([[claim, truth]…])          the usual mistakes: what one thinks, and what is so
     asked(when, text)   answer(...texts)   a question of an old exam, and what one writes under it
     chain(machine, word)               (q_0, ab) ⊢ (q_0, b) ⊢ (q_1, ε)

   For live(element, { sound }) → { key(code) → true if it used it, remove() }
     tryout(element, machine, { word, names, tools })   the drawing, and a word of one's own that a dot walks
     ribbons(element, { x, y, tools })                  two words, and what comes out when they are put together, both ways
     picture(element, machine)                          only the drawing */
import { createDrawing } from './drawing.js';
import { maths } from './maths.js';

/* An equation stays on one line. */
export const t = text => String(text).replace(/ = /g, '\u00a0=\u00a0').split(/\[\[|\]\]/).map((s, i) => i % 2 ? `<b class="term">${maths(s)}</b>` : maths(s)).join('');
export const say = (...texts) => texts.map(x => `<p>${t(x)}</p>`).join('');
export const small = text => `<p class="small">${t(text)}</p>`;
const list = (name, rows) => `<dl class="${name}">${rows.map(([a, b]) => `<div><dt>${t(a)}</dt><dd>${t(b)}</dd></div>`).join('')}</dl>`;
export const terms = rows => list('terms', rows);
export const signs = rows => list('signs-of', rows);
export const cases = rows => `<ul class="cases-of">${rows.map(([yes, claim, why, more = '']) => `<li class="${yes ? 'yes' : 'no'}"><i aria-hidden="true"></i><div><p><span class="sr">${yes ? 'Ναι: ' : 'Όχι: '}</span><strong>${t(claim)}</strong></p>${more}<p>${t(why)}</p></div></li>`).join('')}</ul>`;
export const wrongs = rows => `<ul class="wrongs">${rows.map(([claim, truth]) => `<li><i aria-hidden="true"></i><div><p class="claim"><span class="sr">Λάθος: </span>«${t(claim)}»</p><p>${t(truth)}</p></div></li>`).join('')}</ul>`;
export const asked = (when, text) => `<div class="asked-of"><small>${when}</small><p>${t(text)}</p></div>`;
export const answer = (...texts) => `<div class="answer"><small>Η απάντηση, όπως τη γράφεις</small>${say(...texts)}</div>`;

/** Where a word goes: [start, …], as many as it has letters and one more. */
export const path = (m, word) => { const out = [m.start]; for (const l of word) out.push(m.moves.find(x => x[0] === out.at(-1) && x[1] === l)[2]); return out; };
const called = (m, id) => m.states.find(s => s.id === id).name;
export function trail(m, word) {
  const way = path(m, word), yes = m.finals.includes(way.at(-1)), one = id => `<b${m.finals.includes(id) ? ' class="final"' : ''}><span>${maths(called(m, id))}</span></b>`;
  return `<p class="steps-of ${yes ? 'yes' : 'no'}"><span class="way">${one(way[0])}${[...word].map((l, i) => `<span class="hop"><i>${l}</i>${one(way[i + 1])}</span>`).join('')}</span><em>${yes ? 'ΝΑΙ' : 'ΟΧΙ'}</em></p>`;
}
export const chain = (m, word) => path(m, word).map((q, i) => `<span>${i ? '⊢ ' : ''}${maths(`(${called(m, q)}, ${word.slice(i) || 'ε'})`)}</span>`).join(' ');

/* ---------- What works ---------- */
const MOST = 8;   /* letters of one's own word */
const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
const strip = (word, at = -1) => word ? [...word].map((l, i) => `<b class="${i === at ? 'at' : i < at ? 'read' : ''}">${l}</b>`).join('') : `<b class="none${at === 0 ? ' at' : ''}">ε</b>`;
function button(label, name, act) { const b = el('button', name, label); b.type = 'button'; b.onclick = act; return b; }

export function picture(box, m) {
  const d = createDrawing({ states: m.states, alphabet: m.alphabet, may: m.may, pad: .3 });
  box.append(d.el); d.set({ start: m.start, finals: m.finals, moves: m.moves });
  return { key: () => false, remove: d.remove };
}

const SVG = 'http://www.w3.org/2000/svg';
/** Names beside the drawing: [{ text, x, y, to: [x, y], end }] in its own measures. A thin line leads from the words to the thing. */
function names(d, all, pad) {
  const g = document.createElementNS(SVG, 'g');
  g.setAttribute('class', 'names'); g.setAttribute('transform', 'scale(.01)');
  g.innerHTML = all.map(({ text, x, y, to, end = 'middle' }) => `<path d="M${to[0] * 100} ${to[1] * 100}L${(to[2] ?? x) * 100} ${(to[3] ?? y) * 100}"/>${text.split('\n').map((line, i) => `<text x="${x * 100}" y="${y * 100 + i * 62}" text-anchor="${end}">${line}</text>`).join('')}`).join('');
  d.el.append(g);
  const { x, y, w, h } = d.box;
  d.el.setAttribute('viewBox', `${x - pad.x} ${y - pad.top} ${w + 2 * pad.x} ${h + pad.top + pad.bottom}`);
}

export function tryout(box, m, { word = '', labels = [], room = { x: 0, top: 0, bottom: 0 }, tools: { sound = () => {} } = {} } = {}) {
  const d = createDrawing({ states: m.states, alphabet: m.alphabet, may: m.may, pad: .2 });
  const tape = el('p', 'tape-of'), said = el('p', 'said', t('Γράψε μια λέξη και πάτα «Διάβασε».')), row = el('div', 'keys-of');
  let turn = 0, gone = false;
  const sleep = ms => new Promise(ok => setTimeout(ok, ms));
  const put = w => { turn++; word = w; tape.innerHTML = strip(word); d.token(null); said.className = 'said'; said.innerHTML = t(word ? 'Πάτα «Διάβασε», και κοίτα την τελεία.' : 'Η ε, η κενή λέξη. Διαβάζεται κι αυτή.'); };
  const add = l => { if (word.length < MOST) { put(word + l); sound('tick'); } }, cut = () => { if (word) { put(word.slice(0, -1)); sound('tick'); } };
  async function read() {
    const mine = ++turn, still = () => gone || mine !== turn;
    said.className = 'said'; said.innerHTML = t(`Ξεκινάει από το ${called(m, m.start)}.`);
    d.token(m.start); tape.innerHTML = strip(word, 0); await sleep(450);
    let at = m.start;
    for (const [i, l] of [...word].entries()) {
      if (still()) return;
      tape.innerHTML = strip(word, i); sound('tick'); at = await d.step(at, l);
      if (still()) return;
      said.innerHTML = t(`Διάβασε ${l}: είναι στο ${called(m, at)}.`); await sleep(260);
    }
    if (still()) return;
    const yes = m.finals.includes(at);
    tape.innerHTML = strip(word, word.length || -1);
    said.className = `said ${yes ? 'yes' : 'no'}`; sound(yes ? 'stamp' : 'back');
    said.innerHTML = `<em>${yes ? 'ΝΑΙ' : 'ΟΧΙ'}</em> ${t(`Τελείωσε στο ${called(m, at)}, που ${yes ? '' : 'δεν '}είναι τελική. Η ${word || 'ε'} ${yes ? '' : 'δεν '}είναι αποδεκτή.`)}`;
  }
  const go = button('<kbd>Enter</kbd><span>Διάβασε</span>', 'try', read);
  row.append(...m.alphabet.map(l => button(l, '', () => add(l))), button('⌫', 'cut', cut), go);
  row.children[m.alphabet.length].setAttribute('aria-label', 'Σβήσε το τελευταίο γράμμα');
  tape.setAttribute('aria-label', 'Η λέξη σου'); said.setAttribute('aria-live', 'polite');
  box.append(d.el, tape, row, said);
  if (labels.length) names(d, labels, room);
  d.set({ start: m.start, finals: m.finals, moves: m.moves }); tape.innerHTML = strip(word);
  return {
    key(code) {
      const l = m.alphabet.find(l => code === 'Key' + l.toUpperCase());
      if (l) add(l); else if (code === 'Backspace') cut(); else if (code === 'Enter' || code === 'Space') read(); else return false;
      return true;
    },
    remove() { gone = true; d.remove(); }
  };
}

export function ribbons(box, { x = '', y = '', alphabet = ['a', 'b'], tools: { sound = () => {} } = {} } = {}) {
  const word = { x, y }, rows = {}, said = el('p', 'said');
  let at = 'x';
  const paint = () => {
    for (const k of ['x', 'y']) { rows[k].querySelector('.tape-of').innerHTML = strip(word[k]); rows[k].querySelector('.long').innerHTML = maths(`|${k}| = ${word[k].length}`); rows[k].classList.toggle('on', k === at); }
    for (const [k, l] of [['xy', 'yx'], ['yx', 'xy']]) {
      const part = c => [...word[c]].map(a => `<b class="${c}">${a}</b>`).join('');
      rows[k].querySelector('.tape-of').innerHTML = part(k[0]) + part(l[0]) || strip('');
      rows[k].querySelector('.long').innerHTML = maths(`|${k}| = ${word[k[0]].length} + ${word[l[0]].length} = ${(word.x + word.y).length}`);
    }
    const same = word.x + word.y === word.y + word.x, none = !word.x || !word.y;
    said.className = `said ${same ? 'yes' : 'no'}`;
    said.innerHTML = t(same ? none ? 'Με την ε κολλημένη από όποια μεριά, η λέξη δεν αλλάζει.' : 'Εδώ η xy και η yx βγαίνουν ίδιες. Συμβαίνει, αλλά όχι πάντα.' : 'Η xy και η yx είναι δύο διαφορετικές λέξεις.');
  };
  const add = (k, l) => { at = k; if (word[k].length < 4) { word[k] += l; sound('tick'); } paint(); }, cut = k => { at = k; if (word[k]) { word[k] = word[k].slice(0, -1); sound('tick'); } paint(); };
  for (const k of ['x', 'y', 'xy', 'yx']) {
    const row = rows[k] = el('div', `ribbon ${k.length > 1 ? 'both' : ''}`, `<span class="named">${k}</span><p class="tape-of"></p><span class="long"></span>`);
    if (k.length === 1) {
      const keys = el('div', 'keys-of'), c = button('⌫', 'cut', () => cut(k));
      c.setAttribute('aria-label', `Σβήσε από την ${k}`);
      keys.append(...alphabet.map(l => button(l, '', () => add(k, l))), c); row.append(keys);
    }
    box.append(row);
  }
  said.setAttribute('aria-live', 'polite'); box.append(said); paint();
  return {
    key(code) {
      const l = alphabet.find(l => code === 'Key' + l.toUpperCase());
      if (l) add(at, l); else if (code === 'Backspace') cut(at); else if (code === 'KeyX' || code === 'KeyY') { at = code === 'KeyX' ? 'x' : 'y'; paint(); } else return false;
      return true;
    },
    remove() {}
  };
}

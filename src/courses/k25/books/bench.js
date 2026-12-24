/* What one can try in the books about Turing machines, languages that are listed, the halting problem and reductions. Beside pages.js, and for its
   live(element, tools): each gives back { key(code) → true if it used it, remove() }. The machines are plain data of src/theory/turing.js and are run by
   it, so what one sees here is what the theory says. Style: bench.css, fetched with the first book that needs it.

     tapes(element, { machines | choices, word, tools })   a word of one's own, and one or more machines that run on it, each on its own tape
          machines   [{ name, m, delta, names, phase, halts, tell }]
                     delta   which moves are written under the tape: true for all, or the places in m.moves. The one that is taken lights up
                     names   the parts of the tape are named, in red          tell    each step in a sentence
                     phase   { state: what the machine is doing there, in words }, for states whose names say nothing          halts   { state: [look, 'ΝΑΙ', a sentence] }
          choices    [{ label, machines }] instead of machines: which of them, with a button for each
     square(element, { rows, tools })     languages over {a} as rows of 0 and 1, and the one that is missing: the opposite of the diagonal
     opposite(element, { tools })         the machine that does the opposite of the answer about itself
   For Node:
     shots(machine, word, n)   its first configurations as HTML, (s, ▷⊔̲a) ⊢ …      lines(moves)   the moves as the slides write them
     steps(...texts)           the answer of a whole question, its steps apart      inWords(move)             what one move does, as a sentence */
import { begin, show, step } from '../../../theory/turing.js';
import { maths } from '../../../ui/maths.js';
import { answer, t } from '../../../ui/pages.js';

const dressed = typeof document === 'undefined' ? null : import('./bench.css');
/** The reader shows an arrow while there is more to read below. It looks when the page is opened or moved, so it is told when a page has another height. */
const settle = box => dressed.then(() => box.closest('.page')?.dispatchEvent(new Event('scroll')));

const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
function button(html, name, act) { const b = el('button', name, html); b.type = 'button'; b.onclick = act; return b; }
/** Of the buttons in there, this one is the chosen one. */
const press = (box, on) => box.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === on); b.setAttribute('aria-pressed', i === on); });
const quiet = { sound: () => {} };

/** A long answer: a little air between its steps. */
export const steps = (...texts) => answer(...texts).replace('class="answer"', 'class="answer long-of"');
export const lines = moves => moves.map(([q, a, p, b]) => `δ(${q}, ${a}) = (${p}, ${b})`);
export const inWords = ([q, a, p, b]) => `Στην κατάσταση ${q} διάβασε ${a}. ${b === '→' ? 'Πήγε ένα τετράγωνο δεξιά' : b === '←' ? 'Πήγε ένα τετράγωνο αριστερά' : a === b ? 'Δεν άλλαξε τίποτα στην ταινία' : `Έγραψε ${b}`} και ${p === q ? 'έμεινε' : 'πέρασε'} στην κατάσταση ${p}.`;
export function shots(m, word, n = 99) {
  const all = [begin(m, word)];
  for (let c; all.length < n && (c = step(m, all.at(-1)));) all.push(c);
  return `<p class="chain">${all.map((c, i) => `<span>${i ? '⊢ ' : ''}${maths(show(c))}</span>`).join(' ')}</p>`;
}

/* ---------- Machines on their tapes ---------- */
const MOST = 4, CELLS = 9, MORE = 30, PACE = 300;   /* letters of one's own word, squares that are shown, steps in one go, ms a step */

function lane({ name, m, delta, names, phase = {}, halts = {}, tell }) {
  const box = el('section', 'lane'), head = el('p', 'lane-name', name ? t(name) : ''), strip = el('div', 'tape-tm'), said = el('p', 'said'), table = el('ul', 'delta');
  const state = el('span', 'reads'), cells = el('div', 'cells'), under = el('p', 'under', '<span>άκρη</span><span>κενό</span><span>η λέξη σου, και μετά όλο κενά</span>');
  strip.append(state, cells); if (names) strip.append(under);
  const kept = delta === true ? m.moves : (delta ?? []).map(i => m.moves[i]);
  table.innerHTML = lines(kept).map(x => `<li>${maths(x)}</li>`).join('');
  said.setAttribute('aria-live', 'polite');
  if (name) box.append(head);
  box.append(strip, said); if (kept.length) box.append(table);
  let c, steps = 0, last = null;
  const next = () => m.moves.find(x => x[0] === c.state && x[1] === [...c.tape][c.head]);
  function paint() {
    const tape = [...c.tape], from = Math.max(0, c.head - CELLS + 3);
    cells.innerHTML = Array.from({ length: CELLS }, (_, i) => { const s = tape[from + i] ?? '⊔'; return `<b class="${from + i === c.head ? 'at' : ''}${s === '⊔' ? ' blank' : ''}">${maths(s)}</b>`; }).join('');
    cells.classList.toggle('far', from > 0); under.hidden = steps > 0;
    state.style.setProperty('--at', c.head - from);
    state.innerHTML = `<i>${phase[c.state] && !halts[c.state] ? 'κεφαλή' : `${names && !steps ? 'κεφαλή, κατάσταση ' : ''}${maths(c.state)}`}</i>`;
    const on = kept.indexOf(last);
    [...table.children].forEach((li, i) => li.classList.toggle('on', i === on));
    const end = halts[c.state];
    said.className = `said ${end?.[0] ?? ''}`;
    said.innerHTML = end ? `<em>${end[1]}</em> ${t(`${end[2]} Έκανε ${steps} ${steps === 1 ? 'βήμα' : 'βήματα'}.`)}` : t(!steps ? 'Ξεκινάει στο κενό πριν από τη λέξη.' : tell ? inWords(last) : `Βήμα ${steps}. ${phase[c.state] ?? 'Τρέχει ακόμα.'}`);
    box.dataset.end = end?.[0] ?? '';
  }
  return {
    box, start(word) { c = begin(m, word); steps = 0; last = null; under.style.setProperty('--word', Math.max(1, [...word].length)); paint(); },
    done: () => !!halts[c.state], steps: () => steps,
    step() { const move = next(), to = step(m, c); if (!to) return false; last = move; c = to; steps++; paint(); return true; }
  };
}

export function tapes(box, { machines, choices = [{ machines }], word = '', alphabet = ['a', 'b'], pace = PACE, tools: { sound = () => {} } = quiet } = {}) {
  const pick = el('div', 'picks'), mine = el('div', 'own'), tape = el('p', 'tape-of'), keys = el('div', 'keys-of'), all = el('div', 'lanes'), note = el('p', 'small still');
  let lanes = [], turn = 0, running = false;
  const label = () => { go.querySelector('span').textContent = running ? 'Σταμάτα' : 'Τρέξε'; };
  const stop = () => { turn++; running = false; label(); };
  const put = w => { stop(); word = w; tape.innerHTML = w ? [...w].map(l => `<b>${l}</b>`).join('') : '<b class="none">ε</b>'; for (const l of lanes) l.start(w); note.innerHTML = ''; };
  function choose(i) {
    press(pick, i);
    lanes = choices[i].machines.map(lane); all.replaceChildren(...lanes.map(l => l.box)); put(word);
  }
  const over = () => lanes.every(l => l.done());
  /** One step in every machine that is still running. */
  function once() {
    if (over()) put(word);
    let moved = false;
    for (const l of lanes) if (!l.done()) moved = l.step() || moved;
    if (moved) sound('tick');
    if (over()) sound('stamp');
    return moved;
  }
  async function run() {
    if (running) return stop();
    const me = ++turn; running = true; label();
    if (over()) { put(word); turn = me; running = true; label(); }
    note.innerHTML = '';
    for (let i = 0; i < MORE && me === turn; i++) { if (!once() || over()) break; await new Promise(ok => setTimeout(ok, pace)); }
    if (me !== turn) return;
    if (!over()) note.innerHTML = t(`Μετά από ${Math.max(...lanes.map(l => l.steps()))} βήματα ${lanes.length > 1 ? 'μία από τις δύο' : ''} τρέχει ακόμα. Πάτα «Τρέξε» για άλλα ${MORE}.`);
    running = false; label(); settle(box);
  }
  const one = () => { stop(); note.innerHTML = ''; once(); };
  const add = l => { if (word.length < MOST) { put(word + l); sound('tick'); } }, cut = () => { if (word) { put(word.slice(0, -1)); sound('tick'); } };
  const go = button('<kbd>Enter</kbd><span>Τρέξε</span>', 'try', run), wipe = button('⌫', 'cut', cut);
  wipe.setAttribute('aria-label', 'Σβήσε το τελευταίο γράμμα'); tape.setAttribute('aria-label', 'Η λέξη σου');
  keys.append(...alphabet.map(l => button(l, '', () => add(l))), wipe, button('1 βήμα', 'one', one), go);
  if (choices.length > 1) { pick.append(...choices.map((c, i) => button(t(c.label), '', () => { choose(i); sound('tick'); }))); box.append(pick); }
  mine.append(tape, keys); box.append(mine, all, note); box.classList.add('bench');
  choose(0); settle(box);
  return {
    key(code) {
      const l = alphabet.find(l => code === 'Key' + l.toUpperCase());
      if (l) add(l); else if (code === 'Backspace') cut(); else if (code === 'Enter') run(); else if (code === 'Space') one(); else return false;
      return true;
    },
    remove: stop
  };
}

/* ---------- The one that is missing from the list ---------- */
const power = n => n === 1 ? 'a' : n < 4 ? 'a'.repeat(n) : `a^${n}`;
export function square(box, { rows, tools: { sound = () => {} } = quiet } = {}) {
  const has = rows.map(r => [...r].map(Number)), n = has.length, table = el('div', 'square'), said = el('p', 'said');
  table.style.setProperty('--n', n);
  const missing = i => 1 - has[i][i], differs = i => `Η aⁿ με n = ${i + 1}, δηλαδή η ${power(i + 1)}, ${has[i][i] ? `είναι στην L_${i + 1}, άρα δεν τη βάζω στην L` : `δεν είναι στην L_${i + 1}, άρα τη βάζω στην L`}. Οι δύο γλώσσες διαφέρουν.`;
  const say = text => { said.innerHTML = t(text); };
  function paint(row = -1, col = -1) {
    table.innerHTML = `<i></i>${has.map((_, j) => `<b>${maths(power(j + 1))}</b>`).join('')}${has.map((r, i) => `<b class="who">${maths(`L_${i + 1}`)}</b>${r.map((v, j) => `<button type="button" data-i="${i}" data-j="${j}" class="${i === j ? 'diag' : ''}${i === row && j === col ? ' new' : ''}" aria-label="Η L ${i + 1} ${v ? 'έχει' : 'δεν έχει'} τη λέξη με ${j + 1} a">${v}</button>`).join('')}`).join('')}<b class="who mine">L</b>${has.map((_, i) => `<b class="mine${i === row ? ' new' : ''}">${missing(i)}</b>`).join('')}`;
  }
  table.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i, j = +b.dataset.j;
    has[i][j] = 1 - has[i][j]; paint(i, j); sound('tick');
    say(i === j ? `Άλλαξες τη διαγώνιο, και άλλαξε και η L. ${differs(i)}` : `Η L_${i + 1} άλλαξε, αλλά όχι στη διαγώνιο. ${differs(i)}`);
    table.querySelector(`[data-i="${i}"][data-j="${j}"]`).focus({ preventScroll: true });
  };
  said.setAttribute('aria-live', 'polite'); box.append(table, said); box.classList.add('bench'); paint(); settle(box);
  say('Τα κίτρινα κουτιά είναι η διαγώνιος. Η L έχει παντού το αντίθετο από αυτά.');
  return { key: () => false, remove() {} };
}

/* ---------- The machine that does the opposite ---------- */
/** What is fed to it: [button, does it halt on its own code? (null: it does the opposite), its name] */
export const FED = [['Την A, που τερματίζει αμέσως', true, 'A'], ['Την B, που τρέχει για πάντα', false, 'B'], ['Την ίδια την D', null, 'D']];
/** What Q must say about it and what D then does. For D itself: what happens if Q says `says`. */
export const verdict = (halts, says = halts) => ({ says, runs: says, right: halts === null ? false : says === halts });
export function opposite(box, { tools: { sound = () => {} } = quiet } = {}) {
  const feed = el('div', 'picks tall'), flow = el('div', 'flow'), said = el('p', 'said'), ask = el('div', 'picks');
  const wire = (label, to, cls) => `<div class="${cls}"><span class="wire">${label}</span><b>${to}</b></div>`;
  let on = 0, says = null;
  function paint() {
    const [, halts, name] = FED[on], known = halts === null ? says : halts;
    press(feed, on); press(ask, says === null ? -1 : says ? 0 : 1); ask.hidden = halts !== null;
    flow.innerHTML = `<p class="in">${maths(`⟨⟨${name}⟩⟩`)}</p><div class="frame"><span class="tag">${maths('η μηχανή D')}</span><p class="ask-q"><strong>Q:</strong> ${maths(`τερματίζει η ${name} με είσοδο ⟨⟨${name}⟩⟩;`)}</p><div class="ways">${wire('ΝΑΙ', 'τρέχει για πάντα', known === true ? 'hot' : known === null ? '' : 'off')}${wire('ΟΧΙ', 'τερματίζει', known === false ? 'hot' : known === null ? '' : 'off')}</div></div>`;
    said.className = `said ${halts === null && says !== null ? 'no' : ''}`;
    said.innerHTML = halts !== null ? t(`Η Q λέει ${halts ? 'ΝΑΙ' : 'ΟΧΙ'}, και είναι σωστό. Η D ${halts ? 'τρέχει για πάντα' : 'τερματίζει'}. Κανένα πρόβλημα: η ερώτηση ήταν για την ${name}, όχι για την D.`)
      : says === null ? t('Τώρα η ερώτηση είναι για την ίδια την D. Τι θα πει η Q;')
        : t(says ? 'Η Q είπε ότι η D τερματίζει. Η D το άκουσε και τρέχει για πάντα. Άρα η Q είπε λάθος.' : 'Η Q είπε ότι η D δεν τερματίζει. Η D το άκουσε και τερματίζει. Άρα η Q είπε λάθος.');
  }
  feed.append(el('span', '', 'Δώσε στην D:'), ...FED.map(([label], i) => button(label, '', () => { on = i; says = null; paint(); settle(box); sound('tick'); })));
  ask.append(el('span', '', 'Η Q λέει:'), button('ΝΑΙ', '', () => { says = true; paint(); sound('back'); }), button('ΟΧΙ', '', () => { says = false; paint(); sound('back'); }));
  said.setAttribute('aria-live', 'polite'); box.append(feed, flow, ask, said); box.classList.add('bench'); paint(); settle(box);
  return { key: () => false, remove() {} };
}

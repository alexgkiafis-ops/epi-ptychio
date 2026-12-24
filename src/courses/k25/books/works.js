/* What one can try in the books on pumping, grammars, the stack machine and exam statements (pumping.js, classes.js, grammars.js, stack.js,
   truefalse.js). Each is made for live() of a page, as those of src/ui/pages.js: piece(element, { …, tools }) → { key(code), remove() }. Style: works.css.
   Everything that decides something is a plain function, and test/books-2.test.js holds it against src/theory.

     cutter(el, { word, loose, first, has, says })   a word cut in pieces. loose: [['y', at, length]…], the ones written i times: one of them (xyz)
                    or two (uvxyz). first: they stay inside so many letters. has(word) → is it in the language, says(word) → what one counts in it
     deriver(el, { rules, most })                    from S to a word, a rule at a time, with the syntax tree. rules: [['S', 'aSb'], ['S', '']]
     stacker(el, { machine, word })                  a stack machine that never has to choose, a move at a time, in the table of the slides
     twins(el, { left, right, name, found })         two words made from one's own u, letter against letter

     cut(word, loose) → [[name, text]…]   pump(word, loose, i)   forms(rules, steps, start) → ['S', 'aSb', …]
     go(machine, word) → { rows: [{ state, left, stack, move }…], ok, why: null | 'stuck' | 'state' | 'stack' }   machine: as in src/theory/pushdown.js
     moveText(move) → '((s, a, ε), (s, a))'     configs(machine, word) → (s, ab, ε) ⊢ …, as HTML      named([[sign, words]…])   a formula, each sign with
                    its name under it. A row without words is only a bracket */
import { maths } from '../../../ui/maths.js';
import { t } from '../../../ui/pages.js';
if (typeof document !== 'undefined') import('./works.css');

const e = w => w || 'ε', silent = () => {};
const el = (tag, name, html = '') => { const x = document.createElement(tag); if (name) x.className = name; x.innerHTML = html; return x; };
function button(label, name, act, told) { const b = el('button', name, label); b.type = 'button'; b.onclick = act; if (told) b.setAttribute('aria-label', told); return b; }

/* ---------- A word in pieces ---------- */
export function cut(word, loose) {
  const names = loose.length > 1 ? ['u', 'v', 'x', 'y', 'z'] : ['x', 'y', 'z'], out = [];
  let from = 0;
  for (const [i, [, at, long]] of loose.entries()) { out.push([names[2 * i], word.slice(from, at)], [names[2 * i + 1], word.slice(at, at + long)]); from = at + long; }
  return [...out, [names.at(-1), word.slice(from)]];
}
const times = (parts, loose, i) => parts.flatMap(([n, w]) => loose.some(l => l[0] === n) ? Array.from({ length: i }, () => [n, w]) : [[n, w]]);
export const pump = (word, loose, i) => times(cut(word, loose), loose, i).map(p => p[1]).join('');
export const signsFor = (loose, i) => (loose.length > 1 ? ['u', 'v', 'x', 'y', 'z'] : ['x', 'y', 'z']).map(n => loose.some(l => l[0] === n) ? `${n}^${i}` : n).join('');

export function cutter(box, { word, loose, first = word.length, has, says, tools: { sound = silent } = {} }) {
  let at = loose.map(l => [...l]), i = 2;
  const above = el('div', 'cut-of'), below = el('div', 'cut-of'), is = el('p', 'cut-is'), said = el('p', 'said'), rows = el('div', 'cut-keys');
  const tape = parts => parts.map(([n, w]) => w && `<span class="part ${n}"><span>${[...w].map(l => `<b>${l}</b>`).join('')}</span><i>${n}</i></span>`).join('');
  const may = next => next.every(([, a, l], k) => l >= 0 && a >= (k ? next[k - 1][1] + next[k - 1][2] : 0) && a + l <= first) && next.some(l => l[2]);
  const change = (k, da, dl) => { const next = at.map((l, j) => j === k ? [l[0], l[1] + da, l[2] + dl] : l); if (may(next)) { at = next; sound('tick'); paint(); } };
  const all = [], times_ = [];
  for (const [k, [n]] of at.entries()) {
    const row = el('div', 'keys-of', `<em class="${n}">${n}</em>`);
    for (const [label, told, da, dl] of [['‹', 'πιο αριστερά', -1, 0], ['›', 'πιο δεξιά', 1, 0], ['−', 'πιο μικρό', 0, -1], ['+', 'πιο μεγάλο', 0, 1]]) {
      const b = button(label, '', () => change(k, da, dl), `Το ${n} ${told}`);
      all.push([b, () => may(at.map((l, j) => j === k ? [l[0], l[1] + da, l[2] + dl] : l))]); row.append(b);
    }
    rows.append(row);
  }
  const row = el('div', 'keys-of', '<em>i =</em>'), set = v => { i = v; sound('tick'); paint(); };
  for (let v = 0; v < 4; v++) { const b = button(v, '', () => set(v), `i = ${v}`); times_.push(b); row.append(b); }
  rows.append(row);
  function paint() {
    const parts = cut(word, at), w = pump(word, at, i), yes = has(w);
    above.innerHTML = `<em>w</em>${tape(parts)}`;
    below.innerHTML = `<em>${maths(signsFor(at, i))}</em>${tape(times(parts, at, i)) || '<span class="part"><span><b>ε</b></span></span>'}`;
    is.innerHTML = parts.map(([n, p]) => `<span>${maths(`${n} = ${e(p)}`)}</span>`).join('');
    for (const [b, ok] of all) b.setAttribute('aria-disabled', !ok());
    times_.forEach((b, v) => b.setAttribute('aria-pressed', v === i));
    said.className = `said ${yes ? 'yes' : 'no'}`;
    said.innerHTML = `<em>${yes ? 'ΜΕΣΑ' : 'ΕΞΩ'}</em> ${t(says(w))} ${t(i === 1 ? 'Με i = 1 η λέξη είναι η ίδια.' : yes ? 'Ανήκει στη γλώσσα.' : 'Δεν ανήκει στη γλώσσα.')}`;
  }
  said.setAttribute('aria-live', 'polite'); box.append(above, is, rows, below, said); paint();
  return { key: code => { const d = /^(?:Digit|Numpad)([0-3])$/.exec(code); if (d) set(+d[1]); return !!d; }, remove() {} };
}

/* ---------- From S to a word ---------- */
const big = c => /[A-Z]/.test(c), first = form => [...form].findIndex(big);
export function forms(rules, steps, start = 'S') {
  const out = [start];
  for (const r of steps) { const f = out.at(-1), i = first(f); out.push(f.slice(0, i) + rules[r][1] + f.slice(i + 1)); }
  return out;
}
/** The syntax tree after these steps: { symbol, kids } */
export function growth(rules, steps, start = 'S') {
  const root = { symbol: start }, open = n => big(n.symbol) && !n.kids ? n : n.kids?.reduce((f, k) => f ?? open(k), null) ?? null;
  for (const r of steps) open(root).kids = [...rules[r][1] || 'ε'].map(symbol => ({ symbol }));
  return root;
}
export function deriver(box, { rules, most = 4, tools: { sound = silent } = {} }) {
  const steps = [], line = el('p', 'form-of'), tree = el('div', 'tree-of'), row = el('div', 'keys-of'), said = el('p', 'said');
  const back = button('⌫', 'cut', () => { if (steps.length) { steps.pop(); sound('tick'); paint(); } }, 'Ένα βήμα πίσω');
  const keys = rules.map((r, i) => button(`<kbd>${i + 1}</kbd><span>${maths(`${r[0]} → ${e(r[1])}`)}</span>`, 'rule', () => use(i)));
  const can = i => { const f = forms(rules, steps).at(-1), at = first(f); return at >= 0 && f[at] === rules[i][0] && (steps.length < most - 1 || !big(rules[i][1])  && ![...rules[i][1]].some(big)); };
  function use(i) { if (can(i)) { steps.push(i); sound('tick'); paint(); } }
  /* Every letter has a column of its own, and whoever stands above others stands over their middle. The sheet is as large as the largest tree. */
  function draw() {
    const marks = [], lines = [];
    let column = 0;
    const lay = (n, y) => {
      const at = n.kids?.map(k => lay(k, y + 1)), x = at ? (at[0] + at.at(-1)) / 2 : column++;
      at?.forEach(k => lines.push(`<path d="M${x} ${y + .3}L${k} ${y + .68}"/>`));
      marks.push(`<text x="${x}" y="${y + .16}" class="${big(n.symbol) ? 'big' : ''}">${n.symbol}</text>`);
      return x;
    };
    const wide = 2 * most - 1, root = lay(growth(rules, steps), 0), left = root - wide / 2 + .5;
    tree.innerHTML = `<svg viewBox="${left - .9} -.45 ${wide + .8} ${most + .85}" aria-hidden="true">${lines.join('')}${marks.join('')}<g class="names"><path d="M${root + .28} 0L${root + .85} 0"/><text x="${root + .95}" y=".09">αρχικό σύμβολο</text></g></svg>`;
  }
  function paint() {
    const all = forms(rules, steps), f = all.at(-1), done = first(f) < 0;
    line.innerHTML = '<em>Ως τώρα:</em> ' + all.map((w, i) => `<span>${i ? '⇒ ' : ''}${[...e(w)].map(c => big(c) ? `<b>${c}</b>` : c).join('')}</span>`).join(' ');
    draw();
    keys.forEach((b, i) => b.setAttribute('aria-disabled', !can(i))); back.setAttribute('aria-disabled', !steps.length);
    said.className = `said ${done ? 'yes' : ''}`;
    said.innerHTML = done ? `<em>ΕΤΟΙΜΗ</em> ${t(`Δεν έμεινε μη τερματικό. Η ${e(f)} ανήκει στη γλώσσα της γραμματικής.`)}`
      : t(!steps.length ? 'Ξεκινάς από το S. Διάλεξε έναν κανόνα.' : `Έχει ακόμα ένα ${f[first(f)]}, άρα δεν είναι λέξη. Διάλεξε με τι θα το αλλάξεις.`);
  }
  row.append(...keys, back); said.setAttribute('aria-live', 'polite'); box.append(tree, line, row, said); paint();
  return { key(code) { const d = /^(?:Digit|Numpad)(\d)$/.exec(code); if (d && keys[d[1] - 1]) use(d[1] - 1); else if (code === 'Backspace') back.click(); else return false; return true; }, remove() {} };
}

/* ---------- A stack machine ---------- */
export const moveText = ([p, u, off, q, on]) => `((${p}, ${e(u)}, ${e(off)}), (${q}, ${e(on)}))`;
export function go(m, word) {
  const rows = [{ state: m.start, left: word, stack: '', move: null }];
  for (;;) {
    const { state, left, stack } = rows.at(-1), i = left ? m.moves.findIndex(([p, u, off]) => p === state && u && left.startsWith(u) && stack.startsWith(off)) : -1;
    if (i < 0) { const why = left ? 'stuck' : !m.finals.includes(state) ? 'state' : stack ? 'stack' : null; return { rows, ok: !why, why }; }
    const [, u, off, q, on] = m.moves[i];
    rows.push({ state: q, left: left.slice(u.length), stack: on + stack.slice(off.length), move: i });
  }
}
export const configs = (m, word) => `<p class="chain">${go(m, word).rows.map((r, i) => `<span>${i ? '⊢ ' : ''}${maths(`(${r.state}, ${e(r.left)}, ${e(r.stack)})`)}</span>`).join(' ')}</p>`;
export const named = rows => `<div class="named-of">${rows.map(([sign, words]) => `<span${words ? '' : ' class="bracket"'}><b>${maths(sign)}</b>${words ? `<small>${words}</small>` : ''}</span>`).join('')}</div>`;

export function stacker(box, { machine: m, word = '', most = 6, tools: { sound = silent } = {} }) {
  let shown = 0, run = go(m, word);
  const list = el('ol', 'moves-of', m.moves.map(x => `<li>${maths(moveText(x))}</li>`).join('')), table = el('table', 'run-of'), pile = el('div', 'pile-of'), said = el('p', 'said'), row = el('div', 'keys-of'), top = el('div', 'stacker-of');
  const put = w => { word = w; shown = 0; run = go(m, word); sound('tick'); paint(); }, add = l => { if (word.length < most) put(word + l); }, less = () => { if (word) put(word.slice(0, -1)); };
  const next = () => { if (shown < run.rows.length - 1) shown++; else shown = 0; sound(shown === run.rows.length - 1 ? run.ok ? 'stamp' : 'back' : 'tick'); paint(); };
  const step = button('<kbd>Enter</kbd><span></span>', 'try', next);
  const told = i => { const [, u, off, , on] = m.moves[i]; return `Κίνηση ${i + 1}: διάβασε ${u}, ${off ? `έβγαλε ${off} από τη στοίβα` : 'δεν έβγαλε τίποτα'}${on ? `, έβαλε ${on} στη στοίβα` : off ? ', δεν έβαλε τίποτα' : ''}.`; };
  function paint() {
    const r = run.rows[shown], end = shown === run.rows.length - 1;
    table.innerHTML = `<thead><tr><th>Κατάσταση</th><th>Μένει</th><th>Στοίβα</th></tr></thead><tbody>${run.rows.slice(0, shown + 1).map((x, i) => `<tr${i === shown ? ' class="on"' : ''}><td>${x.state}</td><td>${e(x.left)}</td><td>${e(x.stack)}</td></tr>`).join('')}</tbody>`;
    pile.innerHTML = `<span>${[...r.stack].map(c => `<b>${c}</b>`).join('')}</span><small>${r.stack ? 'στοίβα' : 'άδεια στοίβα'}</small>`;
    [...list.children].forEach((li, i) => li.classList.toggle('on', i === r.move));
    step.lastChild.textContent = end ? 'Ξανά' : 'Μία κίνηση';
    said.className = `said ${end ? run.ok ? 'yes' : 'no' : ''}`;
    const why = { stuck: `Μένει να διαβαστεί η ${r.left}, και καμία κίνηση δεν ταιριάζει.`, state: `Η ${r.state} δεν είναι τελική.`, stack: 'Διάβασε όλη τη λέξη, αλλά η στοίβα δεν είναι άδεια.' }[run.why];
    said.innerHTML = end ? `<em>${run.ok ? 'ΝΑΙ' : 'ΟΧΙ'}</em> ${t(run.ok ? `Διάβασε όλη τη λέξη, είναι σε τελική κατάσταση και η στοίβα είναι άδεια.` : why)}`
      : t(shown ? told(r.move) : `Η λέξη είναι η ${e(word)}. Ξεκινάει από την ${r.state}, με άδεια στοίβα.`);
  }
  row.append(...m.alphabet.map(l => button(l, '', () => add(l))), button('⌫', 'cut', less, 'Σβήσε το τελευταίο γράμμα'), step);
  said.setAttribute('aria-live', 'polite'); top.append(list, pile, table); box.append(row, top, said); paint();
  return {
    key(code) { const l = m.alphabet.find(l => code === 'Key' + l.toUpperCase()); if (l) add(l); else if (code === 'Backspace') less(); else if (code === 'Enter') next(); else return false; return true; },
    remove() {}
  };
}

/* ---------- Two words from one ---------- */
export function twins(box, { left, right, name, found: tell, most = 6, alphabet = ['a', 'b'], tools: { sound = silent } = {} }) {
  let u = '';
  const got = new Set(), rows = el('div', 'twins-of'), said = el('p', 'said'), row = el('div', 'keys-of'), list = el('p', 'small');
  const put = w => { u = w; sound('tick'); paint(); }, add = l => { if (u.length < most) put(u + l); }, less = () => { if (u) put(u.slice(0, -1)); };
  function paint() {
    const l = left(u), r = right(u), same = l === r;
    if (same) got.add(e(u));
    const tape = (w, o) => [...w].map((c, i) => `<b class="${c === o[i] ? '' : 'off'}">${c}</b>`).join('');
    rows.innerHTML = `<em>u</em><span>${[...e(u)].map(c => `<b>${c}</b>`).join('')}</span><em>${name[0]}</em><span>${tape(l, r)}</span><em>${name[1]}</em><span>${tape(r, l)}</span>`;
    said.className = `said ${same ? 'yes' : 'no'}`;
    said.innerHTML = same ? `<em>ΙΔΙΕΣ</em> ${t(got.size > 2 ? tell : `Η u = ${e(u)} κάνει. Βρες κι άλλη.`)}` : `<em>ΟΧΙ</em> ${t('Διαφέρουν στα κόκκινα γράμματα.')}`;
    list.innerHTML = t(`Βρήκες ως τώρα: ${[...got].join(', ')}`);
  }
  row.append(...alphabet.map(l => button(l, '', () => add(l))), button('⌫', 'cut', less, 'Σβήσε το τελευταίο γράμμα της u'));
  said.setAttribute('aria-live', 'polite'); box.append(rows, row, said, list); paint();
  return { key(code) { const l = alphabet.find(l => code === 'Key' + l.toUpperCase()); if (l) add(l); else if (code === 'Backspace') less(); else return false; return true; }, remove() {} };
}

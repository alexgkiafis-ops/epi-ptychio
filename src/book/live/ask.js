/* Everything the reader can answer, and what he is told (docs/book-format.md, «Τι ρωτάμε»). What holds is said by judge.js, the same that has checked the chapter. Only on the page.

     ask(section, spec, tools) → { key(e), remove() }      section: the <section class="try | problem">, whole already as render.js wrote it. What stands in its .answer is
                                                                  set aside for the paper (.on-paper)
     tools: { sound, named, get(part) → text, put(part, text), solved() → 0 | 1 | 2, solve(how) }
   A kind of answer is (spec, api) → { el, value(), set?(v), whole?() → text of what is still missing | '', focus?, show?(word), own?: true when it checks itself }
     api: { changed(), check(), sound }
   What he writes is kept, right or wrong, so nothing is lost when he turns the page. */
import { judge } from '../judge.js';
import { brief, signOf, tell, unword } from '../names.js';
import { button, el, maths, safe, strip, typed } from './parts.js';

const radio = (name, html, type = 'radio') => { const l = el('label', 'option', `<input type="${type}" name="${name}"><i></i><span>${html}</span>`); return Object.assign(l, { input: l.firstElementChild }); };
let made = 0;
/** One of several, or a few of them. */
function options(list, { many = false, two = false, short = false, changed, label = 'Διάλεξε' }) {
  const box = el('fieldset', `options${two ? ' two' : ''}${short ? ' short' : ''}`, `<legend class="sr">${label}</legend>`), name = `o${++made}`, all = list.map(html => radio(name, html, many ? 'checkbox' : 'radio'));
  box.append(...all); box.addEventListener('change', () => { mark([]); changed(); });
  const mark = (bad, good = []) => all.forEach((o, i) => { o.classList.toggle('was-wrong', bad.includes(i)); o.classList.toggle('was-right', good.includes(i)); });
  return { el: box, picked: () => all.flatMap((o, i) => o.input.checked ? [i] : []), pick: l => all.forEach((o, i) => { o.input.checked = l.includes(i); }), mark };
}
const letterKeys = spec => spec.alphabet.map(l => l), field = (o, api) => { const f = typed(o); f.input.addEventListener('input', () => api.changed()); return f; };
const line = (f, value) => ({ el: f.el, value, set: v => { f.value = v; }, raw: () => f.value, focus: f.focus, whole: () => f.value.trim() ? '' : 'Δεν έγραψες τίποτα ακόμα.' });

const KINDS = {
  word: (s, api) => { const f = field({ label: 'Η λέξη σου', keys: [...letterKeys(s), 'ε'], hold: `μόνο ${s.alphabet.join(', ')}` }, api); return { ...line(f, () => unword(f.value)), whole: () => f.value.trim() ? '' : 'Γράψε μια λέξη. Για την κενή λέξη γράψε ε.' }; },
  words: (s, api) => { const f = field({ label: s.language ? 'Οι λέξεις, με κόμμα ανάμεσα' : 'Τα στοιχεία, με κόμμα ανάμεσα', keys: [...letterKeys(s), 'ε', [', ', 'κόμμα']] }, api); return line(f, () => /^\s*∅\s*$/.test(f.value) ? [] : f.value.replace(/[{}]/g, '').split(/[,\s]+/).filter(Boolean).map(unword)); },
  number: (s, api) => { const f = field({ label: 'Ο αριθμός', number: true }, api); return line(f, () => f.value.trim()); },
  regex: (s, api) => { const f = field({ label: 'Η έκφρασή σου', keys: [...letterKeys(s), [' ∪ ', 'ένωση', ' ∪ '], ['*', 'αστέρι'], '(', ')', 'ε', '∅'] }, api); return line(f, () => f.value); },
  grammar: (s, api) => { const f = field({ label: 'Οι κανόνες, έναν σε κάθε γραμμή', rows: 4, value: 'S → ', keys: [...letterKeys(s), 'S', 'A', 'B', [' → ', 'βέλος', ' → '], [' | ', 'ή', ' | '], 'ε', ['καινούργια γραμμή', 'καινούργια γραμμή', '\n']] }, api); return { ...line(f, () => f.value), whole: () => /→|->/.test(f.value) && f.value.replace(/^\s*S\s*(→|->)\s*$/, '').trim() ? '' : 'Γράψε τουλάχιστον έναν κανόνα.' }; },

  yesno: (s, api) => verdicts(s, api, ['Ναι', 'Όχι']), truth: (s, api) => verdicts(s, api, ['Σωστό', 'Λάθος']),
  choice(s, api) {
    const many = s.right[0].length > 1, o = options(s.options.map(x => x.html), { many, short: brief(s.options), changed: api.changed, label: many ? 'Διάλεξε όλα όσα ισχύουν' : 'Διάλεξε ένα' }), box = el('div', 'one-of');
    if (many) box.append(el('p', 'small', 'Διάλεξε όλα όσα ισχύουν.')); box.append(o.el);
    return { el: box, value: o.picked, set: v => o.pick(v ?? []), whole: () => o.picked().length ? '' : 'Διάλεξε πρώτα κάτι.', told: r => { const p = o.picked(); o.mark(p.filter(i => !s.options[i].ok), r.ok ? p : many ? p.filter(i => s.options[i].ok) : []); } };
  },

  automaton(s, api) {
    let ed = null, last = null; const box = el('div');
    const ready = import('./editor.js').then(({ editor }) => { ed = editor({ alphabet: s.alphabet, loose: s.kind === 'any', most: s.states ?? s.room ?? 5, value: last, changed: api.changed, sound: api.sound }); box.append(ed.el); });
    return { el: box, ready, value: () => ed.value(), set: v => { last = v; ed?.set(v); }, whole: () => ed?.value().moves.length || ed?.value().finals.length ? '' : 'Βάλε πρώτα μερικά βέλη.', show: w => ed.show(w), remove: () => ed?.remove() };
  },
  missing(s, api) {
    let ed = null, last = null; const box = el('div');
    const ready = import('./editor.js').then(({ holes }) => { ed = holes({ ...s, value: last, changed: api.changed, sound: api.sound }); box.append(ed.el); });
    return { el: box, ready, value: () => ed.value(), state: () => ed.state(), set: v => { last = v; }, whole: () => ed?.whole() ? '' : 'Κάτι λείπει ακόμα.', show: w => ed.show(w), remove: () => ed?.remove() };
  },
  pushdown(s, api) {
    const box = el('div', 'moves-in'), top = el('div', 'row'), list = el('ol', 'pd'), start = field({ label: 'Αρχική κατάσταση', value: 's' }, api), final = field({ label: 'Τελικές, με κόμμα', value: 'f' }, api), empty = t => { const v = t.trim(); return v === 'ε' || v === 'e' ? '' : v; };
    let rows = [];
    const names = ['από', 'διαβάζει', 'βγάζει', 'πάει', 'βάζει'];
    function add(v = ['', '', '', '', '']) {
      const li = el('li'), ins = v.map((x, i) => { const f = el('input'); f.type = 'text'; f.value = x; f.size = 2; f.setAttribute('aria-label', names[i]); f.placeholder = i === 0 || i === 3 ? 'q' : 'ε'; f.setAttribute('autocapitalize', 'off'); f.autocomplete = 'off'; f.spellcheck = false; f.addEventListener('input', api.changed); return f; });
      const cut = button('✕', 'quiet', () => { rows = rows.filter(r => r !== ins); li.remove(); api.changed(); }, 'Σβήσε την κίνηση'), t = x => document.createTextNode(x);
      li.append(t('(('), ins[0], t(', '), ins[1], t(', '), ins[2], t('), ('), ins[3], t(', '), ins[4], t('))'), cut); list.append(li); rows.push(ins);
    }
    add(); top.append(start.el, final.el); box.append(top, el('p', 'small', maths('Κάθε κίνηση: ((από, διαβάζει, βγάζει), (πάει, βάζει)). Ό,τι αφήσεις άδειο είναι ε.')), list, button('Κι άλλη κίνηση', 'quiet', () => { add(); api.changed(); rows.at(-1)[0].focus(); }));
    const value = () => { const moves = rows.map(r => r.map(f => f.value)).filter(r => r[0].trim() && r[3].trim()).map(([p, u, off, q, on]) => [p.trim(), empty(u), empty(off), q.trim(), empty(on)]), finals = final.value.split(/[\s,]+/).filter(Boolean), states = [...new Set([start.value.trim(), ...moves.flatMap(m => [m[0], m[3]]), ...finals])].filter(Boolean); return { alphabet: s.alphabet, stack: [...new Set(moves.flatMap(m => [...m[2] + m[4]]))], states, start: start.value.trim(), finals, moves }; };
    return { el: box, value, state: () => ({ start: start.value, final: final.value, rows: rows.map(r => r.map(f => f.value)) }), set: v => { if (!v?.rows) return; start.value = v.start; final.value = v.final; rows = []; list.replaceChildren(); for (const r of v.rows) add(r); }, whole: () => value().moves.length ? '' : 'Γράψε τουλάχιστον μία κίνηση, με τις δύο καταστάσεις της.' };
  },

  derivation(s, api) {
    let d = null, last = null; const box = el('div', 'derives');
    const ready = import('./run.js').then(({ deriver }) => { d = deriver(box, s.grammar, { sound: api.sound, start: last, done: () => api.check() }); box.addEventListener('derived', () => api.changed()); });
    return { el: box, ready, own: true, value: () => d.forms(), state: () => d.raw(), set: v => { last = v; }, whole: () => '' };
  },
  path(s, api) {
    const name = q => s.names?.[q] ?? signOf(q), box = el('div', 'path'), way = el('p', 'way'), keys = el('div', 'keys'); let at = [];
    const paint = () => { way.innerHTML = at.map((q, i) => `${i ? `<i>${safe([...s.word][i - 1] ?? '')}</i>` : ''}<b><span>${maths(name(q))}</span></b>`).join('') || `<span class="small">${maths(`Η λέξη είναι ${tell(s.word)}. Από πού ξεκινάει;`)}</span>`; back.disabled = !at.length; };
    const back = button('⌫', 'key', () => { at.pop(); paint(); api.changed(); }, 'Σβήσε την τελευταία'); keys.append(...s.given.states.map(q => button(maths(name(q)), 'key', () => { if (at.length > [...s.word].length) return; at.push(q); api.sound('tick'); paint(); api.changed(); })), back);
    box.append(way, keys); paint();
    return { el: box, value: () => at, set: v => { at = [...v ?? []]; paint(); }, whole: () => at.length ? '' : 'Πάτα τις καταστάσεις με τη σειρά.' };
  },

  pump: (s, api) => ({ word: pumpWord, i: pumpI, cut: pumpCut })[s.job](s, api),
  order, blanks, sort
};

function verdicts(s, api, names) {
  const box = el('div', 'verdicts'), v = options(names, { two: true, changed: () => { if (r) r.el.hidden = true; api.changed(); } }), r = s.reasons ? options(s.reasons.map(x => x.html), { changed: api.changed, label: 'Γιατί;' }) : null;
  box.append(v.el); if (r) { r.el.hidden = true; box.append(r.el); }
  const says = () => v.picked().length ? v.picked()[0] === 0 : null;
  return { el: box, value: () => ({ says: says(), why: r && !r.el.hidden ? r.picked()[0] ?? null : null }), set: x => { if (x?.says === true || x?.says === false) v.pick([x.says ? 0 : 1]); if (r && x?.why !== null && x?.why !== undefined) { r.el.hidden = false; r.pick([x.why]); } }, whole: () => says() === null ? 'Διάλεξε πρώτα ένα από τα δύο.' : '',
    /** The verdict is right: now he is asked why. */
    told(j) { const p = v.picked(); v.mark(j.at === 'says' ? p : [], j.at === 'says' ? [] : p); if (r) { const was = r.el.hidden; if (j.at !== 'says') { r.el.hidden = false; const q = r.picked(); r.mark(j.ok ? [] : was ? [] : q, j.ok ? q : []); } return was && j.at === 'why' ? 'asked' : null; } return null; } };
}

/* ---------- Pumping ---------- */
const NAMES = { 3: ['x', 'y', 'z'], 5: ['u', 'v', 'x', 'y', 'z'] }, cells = w => [...w].map(l => `<b>${maths(l)}</b>`).join('');
const pieces = (cut, i = 1) => { const n = NAMES[cut.length], loose = cut.length === 3 ? ['y'] : ['v', 'y']; return cut.map((w, k) => loose.includes(n[k]) ? i === 0 ? `<span class="part y" data-name="${n[k]}⁰"></span>` : Array.from({ length: i }, (_, j) => `<span class="part y${j ? ' again' : ''}" data-name="${n[k]}">${cells(w)}</span>`).join('') : `<span class="part" data-name="${n[k]}${w ? '' : ' = ε'}">${cells(w)}</span>`).join(''); };
function stepper(text, act) { const s = el('span', 'stepper'), out = el('output'); s.append(button('−', 'key', () => act(-1), `${text} λιγότερο`), out, button('+', 'key', () => act(1), `${text} περισσότερο`)); return { el: s, say: t => { out.innerHTML = maths(t); }, ends: (a, b) => { s.firstElementChild.disabled = a; s.lastElementChild.disabled = b; } }; }
function pumpWord(s, api) { const f = field({ label: `Η λέξη σου, για n = ${s.n}`, keys: letterKeys(s) }, api); return { ...line(f, () => ({ word: unword(f.value) })), set: v => { f.value = v?.word ?? ''; }, state: () => ({ word: f.value }) }; }
function pumpI(s, api) {
  let i = 1; const box = el('div', 'cutter'), tape = el('p', 'tape'), st = stepper('Το i', d => { i = Math.max(0, Math.min(6, i + d)); api.sound('tick'); paint(); api.changed(); }), paint = () => { tape.innerHTML = pieces(s.cut, i); st.say(`i = ${i}`); st.ends(i === 0, i === 6); };
  tape.setAttribute('aria-live', 'polite'); box.append(tape, st.el); paint();
  return { el: box, value: () => ({ i }), set: v => { if (Number.isInteger(v?.i)) { i = v.i; paint(); } }, whole: () => '' };
}
function pumpCut(s, api) {
  const n = s.lemma === 'contextFree' ? 5 : 3, w = [...s.word], names = NAMES[n]; let at = n === 3 ? [0, 1] : [0, 1, 1, 2], i = 1;   /* where each piece but the last ends */
  const box = el('div', 'cutter'), tape = el('p', 'tape'), rows = el('div', 'row'), cut = () => names.map((_, k) => w.slice(at[k - 1] ?? 0, k < n - 1 ? at[k] : w.length).join(''));
  const steps = at.map((_, k) => stepper(`Το μήκος του ${names[k]}`, d => { const long = at[k] - (at[k - 1] ?? 0) + d; if (long < 0 || at.at(-1) + d > w.length) return; at = at.map((p, j) => j >= k ? p + d : p); api.sound('tick'); paint(); api.changed(); }));
  const look = stepper('Το i', d => { i = Math.max(0, Math.min(4, i + d)); paint(); });
  const paint = () => { tape.innerHTML = pieces(cut(), i); steps.forEach((t, k) => { t.say(`|${names[k]}| = ${at[k] - (at[k - 1] ?? 0)}`); t.ends(at[k] === (at[k - 1] ?? 0), at.at(-1) >= w.length); }); look.say(`i = ${i}`); look.ends(i === 0, i === 4); };
  rows.append(...steps.map(t => t.el), look.el); box.append(tape, rows); paint();
  return { el: box, value: () => ({ cut: cut() }), state: () => at, set: v => { if (Array.isArray(v) && v.length === at.length) { at = v; paint(); } }, whole: () => '' };
}

/* ---------- Lines, holes, boxes ---------- */
function order(s, api) {
  const all = [...s.steps, ...s.cards], card = id => all.find(c => c.id === id), pool = mix(all).map(c => c.id), box = el('div', 'proof'), list = el('ol', 'order live'), rest = el('div', 'options pool'); let put = [], bad = -1;
  const act = (t, f, l, off) => { const b = button(t, 'key', () => { f(); bad = -1; api.sound('tick'); paint(); api.changed(); }, l); b.disabled = !!off; return b; }, swap = (i, j) => { [put[i], put[j]] = [put[j], put[i]]; };
  function paint() {
    list.replaceChildren(...put.map((id, i) => { const li = el('li', i === bad ? 'was-wrong' : '', `<span>${card(id).html}</span>`), k = el('span', 'keys'); k.append(act('↑', () => swap(i, i - 1), 'Πιο πάνω', !i), act('↓', () => swap(i, i + 1), 'Πιο κάτω', i === put.length - 1), act('✕', () => { put.splice(i, 1); }, 'Βγάλ’ το')); li.append(k); return li; }));
    const left = pool.filter(id => !put.includes(id)); rest.replaceChildren(...left.map(id => { const b = button(`<span>${card(id).html}</span>`, 'option pick', () => { put.push(id); bad = -1; api.sound('tick'); paint(); api.changed(); }); return b; }));
    head.innerHTML = put.length ? 'Πάτα αυτό που ακολουθεί.' : 'Πάτα αυτό που γράφεις πρώτο.'; head.hidden = !left.length; list.hidden = !put.length;
  }
  const head = el('p', 'small'); box.append(list, head, rest); paint();
  return { el: box, value: () => put, set: v => { put = (v ?? []).filter(card); paint(); }, whole: () => put.length ? '' : 'Διάλεξε πρώτα μια γραμμή.', told: r => { bad = r.ok ? -1 : r.at < put.length ? r.at : -1; paint(); } };
}
function blanks(s, api) {
  const box = el('div', 'holes'), text = el('div', 'blanks', s.html), row = el('div', 'options'), all = [...text.querySelectorAll('[data-hole]')]; let to = s.holes.map(() => null), at = 0, bad = -1;
  const holes = all.map((h, i) => { const b = button('', 'hole', () => { at = i; paint(); }); h.replaceWith(b); return b; }), mixes = s.holes.map(h => mix(h.map((o, i) => ({ ...o, i }))));
  function paint() {
    holes.forEach((b, i) => { b.innerHTML = to[i] === null ? `<span>${i + 1}</span>` : s.holes[i][to[i]].html; b.setAttribute('aria-pressed', i === at); b.classList.toggle('full', to[i] !== null); b.classList.toggle('was-wrong', i === bad); b.setAttribute('aria-label', `Κενό ${i + 1}${to[i] === null ? '' : `: ${b.textContent}`}`); });
    row.replaceChildren(...mixes[at].map(o => button(`<span>${o.html}</span>`, `option pick${to[at] === o.i ? ' on' : ''}`, () => { to[at] = o.i; bad = -1; const n = to.findIndex(v => v === null); api.sound('tick'); if (n >= 0) at = n; paint(); api.changed(); })));
    if (s.holes.length > 1) row.prepend(el('p', 'small', `Κενό ${at + 1}`));
  }
  box.append(text, row); paint();
  return { el: box, value: () => to, set: v => { if (Array.isArray(v) && v.length === to.length) { to = v; at = Math.max(0, to.findIndex(x => x === null)); paint(); } }, whole: () => to.some(v => v === null) ? 'Έχει ακόμα κενά.' : '', told: r => { bad = r.ok ? -1 : r.at; if (!r.ok) at = r.at; paint(); } };
}
function sort(s, api) {
  const box = el('ul', 'things'); let to = s.items.map(() => null);
  const rows = s.items.map((x, i) => { const li = el('li', '', `<p>${x.html}</p>`), o = options(s.boxHtml, { changed: () => { to[i] = o.picked()[0] ?? null; api.changed(); }, label: 'Πού ανήκει;' }); o.el.classList.add('boxes'); li.append(o.el); box.append(li); return o; });
  return { el: box, value: () => to, set: v => { if (Array.isArray(v) && v.length === to.length) { to = v; rows.forEach((o, i) => o.pick(v[i] === null ? [] : [v[i]])); } }, whole: () => to.some(v => v === null) ? 'Κάτι δεν έχει μπει ακόμα στη θέση του.' : '', told: r => rows.forEach((o, i) => o.mark(to[i] === s.items[i].box ? [] : [to[i]], to[i] === s.items[i].box && (r.ok || i < r.at) ? [to[i]] : [])) };
}
/** Always the same mix for the same cards (render.js mixes what is printed the same way). */
export function mix(list) {
  const hash = (text, seed) => { let h = 2166136261 ^ seed * 7919; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h ^ h >>> 15) >>> 0; };
  for (let seed = 1; ; seed++) { const out = [...list].sort((a, b) => hash(a.text, seed) - hash(b.text, seed)), at = out.map(x => list.indexOf(x)); if (seed > 60 || list.length < 3 && (seed > 2 || at[0]) || at[0] !== 0 && !at.some((n, i) => at[i + 1] === n + 1 && at[i + 2] === n + 2)) return out; }
}

/* ---------- The question as a whole ---------- */
export function ask(sec, spec, tools) {
  const form = sec.querySelector('.answer'), box = el('div', 'result'), solution = sec.querySelector('.solution'), hints = [...sec.querySelectorAll('.hint')]; let tries = 0, gone = false, k = null;
  box.setAttribute('role', 'status'); form.after(box); form.addEventListener('submit', e => { e.preventDefault(); check(); });
  const clear = () => { box.className = 'result'; delete sec.dataset.state; }, store = () => { try { tools.put('wrote', JSON.stringify(k.state ? k.state() : k.raw ? k.raw() : k.value())); } catch { /* it is only not kept */ } };
  const done = how => { tools.solve(how); if (how === 2) sec.setAttribute('data-done', ''); };
  solution?.addEventListener('toggle', () => { if (solution.open && tools.solved() < 2 && spec.ask !== 'paper') done(1); });
  corrected(sec, spec, tools, done);
  if (spec.ask === 'paper') return { key: () => false, remove() {} };

  const api = { sound: tools.sound, changed() { clear(); store(); }, check };
  const still = el('div', 'on-paper'); still.append(...form.childNodes); k = KINDS[spec.ask](spec, api); form.classList.add('live'); form.replaceChildren(still, k.el);
  if (!k.own) { const send = el('div', 'send'), go = button('Έλεγξε', 'go'); go.type = 'submit'; send.append(go); form.append(send); }
  const old = tools.get('wrote'); if (old) try { k.set?.(JSON.parse(old)); } catch { /* from another time */ }
  function tell_(ok, html) { box.className = `result on ${ok ? 'right' : 'wrong'}`; box.innerHTML = html; sec.dataset.state = ok ? 'right' : 'wrong'; }
  async function check() {
    if (gone) return; const less = k.whole?.() ?? '';
    if (less) return tell_(false, `<p>${maths(less)}</p>`);
    let r; try { r = judge(spec, k.value(), { named: tools.named }); } catch (e) { console.error(e); return tell_(false, `<p>${maths('Αυτό δεν διαβάζεται. Κοίτα το ξανά.')}</p>`); }
    const asked = k.told?.(r); store();
    if (asked === 'asked') { box.className = 'result on right'; box.innerHTML = `<p><b>Ναι.</b> ${maths('Τώρα πες και το γιατί.')}</p>`; delete sec.dataset.state; return; }
    if (r.ok) { tools.sound('stamp'); done(2); return tell_(true, `<p><b>Σωστό.</b> ${r.says === 'Σωστό.' ? '' : maths(r.says)}</p>${spec.because ?? ''}`); }
    tries++; tools.sound('wrong');
    const mine = { regex: 'Η έκφρασή σου', grammar: 'Η γραμματική σου', automaton: 'Το αυτόματό σου', missing: 'Το αυτόματο έτσι', pushdown: 'Το αυτόματό σου' }[spec.ask], yes = v => v ? 'ναι' : 'όχι';
    tell_(false, `<p><b>${r.unread ? 'Δεν διαβάζεται.' : 'Όχι ακόμα.'}</b> ${maths(r.says)}</p>${r.word !== undefined && mine && r.there !== undefined ? `<p class="tape small">${strip(r.word)}</p><dl class="differs"><dt>Η γλώσσα λέει</dt><dd>${yes(r.there)}</dd><dt>${mine} λέει</dt><dd>${yes(!r.there)}</dd></dl>` : ''}${r.why ? `<p>${r.why}</p>` : ''}`);
    if (k.show && r.word !== undefined) { const b = button(`Δες τι κάνει με την ${maths(tell(r.word))}`, 'quiet', () => k.show(r.word)); box.append(b); }
    if (tries > 1 && hints.some(h => !h.open)) box.append(el('p', 'small', 'Αν κόλλησες, άνοιξε μια υπόδειξη από κάτω.'));
  }
  return { key: () => false, remove() { gone = true; k.remove?.(); } };
}

/** What the corrector wants to see: the reader ticks what he had, and the sum stands below. All of it is as good as solved. */
function corrected(sec, spec, tools, done) {
  for (const c of sec.querySelectorAll('.corrector')) {
    const boxes = [...c.querySelectorAll('input')], out = c.querySelector('output'), worth = boxes.map(b => parseFloat((b.closest('.point').querySelector('.worth')?.textContent ?? '0').replace(',', '.')) || 0);
    const paint = () => { const n = boxes.reduce((s, b, i) => s + (b.checked ? worth[i] : 0), 0); if (out) out.textContent = String(n).replace('.', ','); };
    [...tools.get('ticks')].forEach((t, i) => { if (boxes[i]) boxes[i].checked = t === '1'; }); paint();
    c.addEventListener('change', () => { paint(); tools.sound('tick'); tools.put('ticks', boxes.map(b => b.checked ? '1' : '0').join('')); if (spec.ask === 'paper' && boxes.some(b => b.checked)) done(boxes.every(b => b.checked) ? 2 : 1); });
  }
}

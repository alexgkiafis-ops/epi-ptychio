/* Machines that run: a word of one's own goes through the drawing, letter by letter, and one sees where it ends. On top of what figure.js has drawn.
     automaton(fig, { machine, names, word }, tools)      deterministic: a dot goes along the arrows. Else every state where it may be is lit
     pushdown(…)      the move that is made is lit in the list, and the stack stands beside the word          turing(…)      the same with the tape and its head
     grammar(fig, { grammar }, tools)      from S to a word, one rule at a time
     each → { key(e) → did it take the key, remove() }
     walk(svg, machine, word, { names, sound, still }) → Promise of whether it was accepted: for whoever shows a word on a drawing that is not a figure (editor.js) */
import { accepts, isDeterministic, run as sets, split } from '../../theory/automata.js';
import { run as runP } from '../../theory/pushdown.js';
import { run as runT } from '../../theory/turing.js';
import { variables } from '../../theory/grammar.js';
import { raised, signOf, tell } from '../names.js';
import { button, calm, el, maths, player, safe, sleep, verdict } from './parts.js';

const STEP = 520, nameIn = names => q => names?.[q] ?? signOf(q), esc = CSS.escape;

/* ---------- An automaton ---------- */
/** Hands for a drawing: what can be lit in it, and the dot. */
export function hands(svg) {
  const state = q => svg.querySelector(`.state[data-q="${esc(q)}"]`), arrows = (p, l, q) => [...svg.querySelectorAll(`.arrow[data-from="${esc(p)}"]`)].filter(a => a.dataset.l.split(' ').includes(tell(l)) && (q === undefined || a.dataset.to === q)), token = svg.querySelector('.token');
  const at = q => { const m = state(q).transform.baseVal.consolidate().matrix; return { x: m.e, y: m.f - 54 }; }, put = p => token.setAttribute('transform', `translate(${p.x} ${p.y})`);
  let frame = 0;
  return {
    clear() { cancelAnimationFrame(frame); token.classList.remove('on'); for (const e of svg.querySelectorAll('.lit, .good, .bad')) e.classList.remove('lit', 'good', 'bad'); for (const t of svg.querySelectorAll('[data-on]')) t.removeAttribute('data-on'); },
    light(states, moves = [], look = 'lit') {
      for (const e of svg.querySelectorAll('.lit, .good, .bad')) e.classList.remove('lit', 'good', 'bad'); for (const t of svg.querySelectorAll('[data-on]')) t.removeAttribute('data-on');
      for (const q of states) state(q)?.classList.add(look);
      for (const [p, l, q] of moves) for (const a of arrows(p, l, q)) { a.classList.add('lit'); a.querySelector(`tspan[data-l="${esc(tell(l))}"]`)?.setAttribute('data-on', ''); }
    },
    token(q) { if (q === null || !state(q)) return token.classList.remove('on'); put(at(q)); token.classList.add('on'); },
    /** The dot goes from one state to the next, along the arrow. */
    slide(p, l, q, move = true) {
      const a = arrows(p, l, q)[0]; if (!a) return Promise.resolve();
      const line = a.querySelector('.line'), long = line.getTotalLength(), s = at(p), t = at(q), a0 = line.getPointAtLength(0), a1 = line.getPointAtLength(long), d0 = Math.hypot(a0.x - s.x, a0.y - s.y), d1 = Math.hypot(t.x - a1.x, t.y - a1.y), all = d0 + long + d1;
      const where = d => d < d0 ? { x: s.x + (a0.x - s.x) * d / d0, y: s.y + (a0.y - s.y) * d / d0 } : d < d0 + long ? line.getPointAtLength(d - d0) : { x: a1.x + (t.x - a1.x) * (d - d0 - long) / (d1 || 1), y: a1.y + (t.y - a1.y) * (d - d0 - long) / (d1 || 1) };
      token.classList.add('on');
      if (!move) { put(t); return Promise.resolve(); }
      return new Promise(ok => {
        const t0 = performance.now(), end = () => { put(t); ok(); }, safe_ = setTimeout(end, STEP + 250);   /* a page that is not looked at draws no frames */
        const tick = now => { const k = Math.min(1, (now - t0) / STEP), e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); put(where(e * all)); if (k < 1) frame = requestAnimationFrame(tick); else { clearTimeout(safe_); end(); } };
        frame = requestAnimationFrame(tick);
      });
    }
  };
}
const or = (list, name) => list.map(name).join(' ή στην ');
/** What a word does in an automaton, letter by letter. */
export function framesOf(m, name) {
  const one = isDeterministic(m), whole = one ? m : split(m), real = new Set(m.states);
  return word => {
    const all = sets(whole, word).map(s => s.at.filter(q => real.has(q))), letters = [...word], out = [{ at: all[0], read: 0, says: one ? `Ξεκινάει από την ${name(m.start)}.` : `Ξεκινάει. Μπορεί να είναι στην ${or(all[0], name)}.` }];
    for (const [i, l] of letters.entries()) {
      const at = all[i + 1] ?? [], moves = m.moves.filter(([p, x, q]) => all[i]?.includes(p) && (x === l || x === '') && at.includes(q)).map(([p, x, q]) => [p, x, q]);
      out.push({ at, moves, letter: l, read: i + 1, says: at.length ? one ? `Διάβασε ${l}: είναι στην ${name(at[0])}.` : `Διάβασε ${l}: μπορεί να είναι στην ${or(at, name)}.` : one ? `Από την ${name(all[i][0])} δεν φεύγει βέλος με ${l}.` : `Διάβασε ${l}: δεν μένει κανένας δρόμος.` });
      if (!at.length) break;
    }
    const yes = accepts(m, word), last = out.at(-1), on = last.at.filter(q => m.finals.includes(q));
    out.push({ at: yes ? on : last.at, end: true, quiet: true, read: last.read, yes, says: one && last.at.length ? `Η λέξη τελείωσε στην ${name(last.at[0])}, που ${yes ? '' : 'δεν '}είναι τελική.` : yes ? `Υπάρχει δρόμος που διαβάζει όλη τη λέξη και τελειώνει στην ${name(on[0])}, που είναι τελική.` : 'Κανένας δρόμος δεν διαβάζει όλη τη λέξη και τελειώνει σε τελική.' });
    return out;
  };
}
/** Draws one of those moments. */
const drawer = (h, m, one) => async (f, i, list, move) => {
  if (f.end) { h.light(f.at, [], f.yes ? 'good' : 'bad'); return; }
  if (one) { if (!i) { h.light([]); h.token(m.start); return; } const p = list[i - 1].at[0], q = f.at[0]; if (q === undefined) return; h.light([], [[p, f.letter, q]]); await h.slide(p, f.letter, q, move); return; }
  if (i && move) { h.light(list[i - 1].at, f.moves); await sleep(STEP * .7); }
  h.light(f.at);
};
export function automaton(fig, { machine: m, names, word = '' }, tools) {
  const svg = fig.querySelector('svg.machine'), h = svg && hands(svg), name = nameIn(names), one = isDeterministic(m), draw = h && drawer(h, m, one), rows = [...fig.querySelectorAll('table.moves tr[data-q]')];
  const mark = states => rows.forEach(r => r.classList.toggle('at', states.includes(r.dataset.q)));
  return player(fig, { alphabet: m.alphabet, word, frames: framesOf(m, name), async show(f, i, list, move) { mark(i ? list[i - 1].at : f.at); await draw?.(f, i, list, move); if (!f.end) mark(f.at); }, clear() { h?.clear(); mark([]); } }, tools);
}
export async function walk(svg, m, word, { names, sound = () => {}, still = () => true, say = () => {} } = {}) {
  const h = hands(svg), one = isDeterministic(m), list = framesOf(m, nameIn(names))(word), draw = drawer(h, m, one); h.clear();
  for (const [i, f] of list.entries()) { if (!still()) return h.clear(); if (!f.quiet) sound('tick'); say(f, i); await draw(f, i, list, !calm()); await sleep(f.end ? 0 : 200); }
  return list.at(-1).yes;
}

/* ---------- A stack ---------- */
export function pushdown(fig, { machine: m, names, word = '' }, tools) {
  const name = nameIn(names), rows = [...fig.querySelectorAll('tr[data-move]')], side = el('div', 'beside'), e = s => s === '' ? 'ε' : s;
  const frames = w => {
    const r = runP(m, w), out = r.trace.map((t, i) => {
      if (t.move === null) return { ...t, read: 0, says: `Ξεκινάει από την ${name(m.start)}, με άδεια στοίβα.` };
      const [, u, off, q, on] = m.moves[t.move], did = [u && `διαβάζει ${u}`, off && `βγάζει ${off}`, on && `βάζει ${on}`].filter(Boolean);
      return { ...t, read: [...w].length - [...t.left].length, says: `Κίνηση ${t.move + 1}: ${did.length ? did.join(', ') : 'δεν διαβάζει τίποτα'}${q !== r.trace[i - 1].state ? `, και πάει στην ${name(q)}` : ''}.` };
    }), last = out.at(-1);
    const why = r.ok ? 'Διάβασε όλη τη λέξη, είναι σε τελική κατάσταση και η στοίβα είναι άδεια.' : last.left ? `Κόλλησε: μένει η ${last.left}, και από εδώ δεν γίνεται καμία κίνηση που να βοηθάει.` : last.stack ? `Η λέξη τελείωσε, αλλά στη στοίβα έμεινε ${last.stack}.` : `Η λέξη τελείωσε στην ${name(last.state)}, που δεν είναι τελική.`;
    return [...out, { ...last, end: true, quiet: true, yes: !!r.ok, says: why }];
  };
  return player(fig, { alphabet: m.alphabet, word, pace: 900, frames, beside: side, async show(f) { rows.forEach((r, i) => r.classList.toggle('at', !f.end && i === f.move)); stand(f); }, clear() { rows.forEach(r => r.classList.remove('at')); stand({ state: m.start, stack: '' }); } }, tools);
  function stand(f) { side.innerHTML = `<ol class="stack" aria-label="Η στοίβα: ${safe(e(f.stack))}">${f.stack ? [...f.stack].map(c => `<li>${maths(c)}</li>`).join('') : '<li class="none">άδεια</li>'}</ol><span class="q${m.finals.includes(f.state) ? ' final' : ''}"><span>${maths(name(f.state))}</span></span>`; }
}

/* ---------- A tape ---------- */
export function turing(fig, { machine: m, names, word = '' }, tools) {
  const name = nameIn(names), rows = [...fig.querySelectorAll('tr[data-move]')], act = { '→': 'πάει ένα δεξιά', '←': 'πάει ένα αριστερά' };
  const frames = w => {
    const r = runT(m, w, { limit: 400, trace: true }), t = r.trace ?? [], out = t.map((c, i) => {
      const was = t[i - 1], at = was && m.moves.findIndex(x => x[0] === was.state && x[1] === [...was.tape][was.head]), move = at >= 0 ? m.moves[at] : null;
      return { ...c, move: move ? at : null, says: !i ? `Ξεκινάει στην ${name(m.start)}, με την κεφαλή στο ⊔ πριν από τη λέξη.` : `Στην ${name(was.state)} με ${[...was.tape][was.head] ?? '⊔'}: ${act[move?.[3]] ?? `γράφει ${move?.[3]}`}${move && move[2] !== was.state ? `, και γίνεται ${name(move[2])}` : ''}.` };
    }), last = out.at(-1), answers = m.halts.some(h => /^(no|n|όχι)$/i.test(h)), yes = r.end !== 'halted' ? null : /^(yes|y|ναι)$/i.test(r.state) ? true : answers ? false : null;
    return [...out, { ...last, end: true, quiet: true, yes, says: r.end === 'halted' ? `Σταμάτησε στην ${name(r.state)}.` : r.end === 'stuck' ? `Στην ${name(r.state)} δεν έχει κίνηση για αυτό το σύμβολο.` : 'Και έτσι συνεχίζει. Δεν σταματάει ποτέ.' }];
  };
  const tape = (w, f) => { const all = [...f.tape]; while (all.length < f.head + 2) all.push('⊔'); return all.map((c, i) => `<b class="${i === f.head ? 'at' : c === '⊔' ? 'blank' : ''}"${i === f.head ? ` data-q="${safe(raised(name(f.state)))}"` : ''}>${maths(c)}</b>`).join(''); };
  return player(fig, { alphabet: m.symbols.filter(c => /[a-z0-9#$]/.test(c)), word, pace: 700, tape, frames, async show(f) { rows.forEach((r, i) => r.classList.toggle('at', !f.end && i === f.move)); fig.querySelector('.run .tape .at')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }, clear() { rows.forEach(r => r.classList.remove('at')); } }, tools);
}

/* ---------- From S to a word ---------- */
/** Rule after rule, always on the first variable. done(word, forms): nothing is left to replace. */
export function deriver(box, g, { sound = () => {}, done = () => {}, start = null } = {}) {
  const vars = new Set(variables(g)), forms = start ?? [[g.start]], line = el('p', 'derivation'), keys = el('div', 'keys'), text = f => f.join('') || 'ε';
  const first = f => f.findIndex(s => vars.has(s)), rules = g.rules.map(([a, body], i) => button(maths(`${a} → ${body.join('') || 'ε'}`), 'key', () => use(i)));
  const back = button('⌫', 'key', () => { if (forms.length > 1) { forms.pop(); sound('tick'); paint(); } }, 'Ένα βήμα πίσω');
  function use(i) { const f = forms.at(-1), at = first(f); if (at < 0 || g.rules[i][0] !== f[at] || forms.length > 24) return; forms.push([...f.slice(0, at), ...g.rules[i][1], ...f.slice(at + 1)]); sound('tick'); paint(); if (first(forms.at(-1)) < 0) done(forms.at(-1).join(''), forms.map(text)); }
  function paint() { const f = forms.at(-1), at = first(f); line.innerHTML = forms.map((x, i) => { const v = i === forms.length - 1 ? at : first(x); return `<span>${i ? '⇒\u00a0' : ''}${x.length ? x.map((s, k) => k === v ? `<u>${maths(s)}</u>` : maths(s)).join('') : 'ε'}</span>`; }).join(''); rules.forEach((b, i) => { b.disabled = at < 0 || g.rules[i][0] !== f[at]; }); back.disabled = forms.length < 2; box.dispatchEvent(new Event('derived')); }
  keys.append(...rules, back); box.append(line, keys); paint();
  return { forms: () => forms.map(text), reset() { forms.length = 1; paint(); }, set(list) { forms.splice(0, forms.length, ...list); paint(); }, raw: () => forms };
}
export function grammar(fig, { grammar: g }, tools) {
  const box = el('div', 'run'), said = el('p', 'said', maths('Διάλεξε κανόνα. Αλλάζει πάντα το σημειωμένο γράμμα.')); said.setAttribute('aria-live', 'polite'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Βγάλε μια λέξη από το S');
  const d = deriver(box, g, { sound: tools.sound, done: w => { said.innerHTML = `${verdict(true, ['ΒΓΗΚΕ', ''])}${maths(`Η ${tell(w)} ανήκει στη γλώσσα της γραμματικής.`)}`; tools.sound('stamp'); again.hidden = false; } });
  const again = button('Από την αρχή', 'quiet', () => { d.reset(); again.hidden = true; }); again.hidden = true;
  box.addEventListener('derived', () => { if (d.forms().at(-1).split('').some(c => /[A-Z]/.test(c))) said.innerHTML = maths('Έχει ακόμα κεφαλαίο, άρα δεν είναι λέξη. Συνέχισε.'); });
  box.append(said, again); fig.querySelector('figcaption') ? fig.querySelector('figcaption').before(box) : fig.append(box);
  return { key: () => false, remove() {} };
}

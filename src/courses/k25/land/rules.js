/* What the hands do at a slab with rules and at its bench (slab.js): which rule stands in which line, which one is held or being written, and the word that is
   made step by step. No picture, and no opinion about what is right. test/land-mountain.test.js plays it in Node. A rule is ['S', ['a', 'S', 'b']], [] is ε.

     createRules({ grammar, lines, letters, vars, spare, yours }, { on }) → everything of slab.js that has no picture, by the same names, and
       options(at)   [{ line, rule }] for the stone at this place       isVar(sign)       pen   null or { line, left, body: [] | null } while he writes a rule
       choices()     the signs that may come next while he writes       sign('X') the next one: first the left side    unsign()  the last one goes
       sealed        the rule is whole and may be finished               finish()  it is put into its line               cancel()
       on: what slab.js tells, and changed(): anything at all is another now
     spell(rule) → 'S → aSb'    chain(forms) → 'S ⇒ aSb ⇒ ab' */
import { parse } from '../../../theory/grammar.js';

export const MOST = 14, BODY = 6;   /* stones on a bench, symbols on a right side */
export const bodyText = body => body.length ? body.join('') : 'ε', spell = ([left, body]) => `${left} → ${bodyText(body)}`;
export const chain = forms => forms.map(bodyText).join(' ⇒ ');
const same = (a, b) => !!a && !!b && spell(a) === spell(b);

export function createRules({ grammar = { start: 'S', rules: [] }, lines = 0, letters = null, vars = null, spare = [], yours = false } = {}, { on = {} } = {}) {
  const tell = (name, ...a) => on[name]?.(...a), start = grammar.start ?? 'S', every = [...grammar.rules, ...spare], capital = s => /^\p{Lu}/u.test(s);
  const V = [...new Set(vars ?? [start, ...every.map(r => r[0]), ...every.flatMap(r => r[1]).filter(capital)])], L = [...letters && !letters[Symbol.iterator] ? Object.keys(letters) : letters ?? new Set(every.flatMap(r => r[1]).filter(s => !capital(s)))];
  const rows = Array.from({ length: Math.max(lines, grammar.rules.length) }, (_, i) => ({ rule: grammar.rules[i] ?? null, mine: i >= grammar.rules.length }));
  const heap = spare.map(rule => ({ rule, there: true }));
  let held = null, pen = null, may = { bench: true, lines: true }, locked = false;
  let form = [start], trail = [{ form: [start], at: null, rule: null, line: null }], open = null, want = null, ghost = null;
  const isVar = s => V.includes(s) || capital(s), done = () => !form.some(isVar), changed = () => { tell('changed'); return true; };

  /* ---------- The bench ---------- */
  function clear(quiet) { form = [start]; trail = [{ form, at: null, rule: null, line: null }]; open = null; ghost = null; changed(); if (!quiet) tell('again'); return true; }
  const options = at => isVar(form[at]) ? rows.flatMap(({ rule }, line) => rule?.[0] === form[at] ? [{ line, rule }] : []) : [];
  function opened(at) {
    if (at === null) { open = null; return changed(); }
    if (locked || ghost !== null || form[at] === undefined) return false;
    if (!isVar(form[at])) { tell('letter', { at, sign: form[at] }); return false; }
    open = at; changed(); tell('open', { at, sign: form[at], rules: options(at) });
    return true;
  }
  /** The rule of this line on the stone that is open, or at `at`. */
  function use(line, at = open) {
    const rule = rows[line]?.rule;
    if (locked || ghost !== null || !rule || form[at] !== rule[0]) return false;
    const next = [...form.slice(0, at), ...rule[1], ...form.slice(at + 1)], was = form;
    if (want !== null && next.filter(s => !isVar(s)).length > [...want].length) { open = null; changed(); tell('over', { at, rule, line }); return false; }
    if (next.length > MOST) { open = null; changed(); tell('full', { at, rule, line }); return false; }
    form = next; open = null; trail.push({ form, at, rule, line });
    changed(); tell('rule', { at, line, rule, form: [...form], was });
    if (done()) tell('word', form.join(''));
    return true;
  }
  function back() {
    if (locked) return false;
    if (ghost !== null) { ghost = null; return changed(); }
    if (trail.length < 2) return false;
    trail.pop(); form = trail.at(-1).form; open = null; changed(); tell('undo', [...form]);
    return true;
  }
  /** A word that was made with a rule which is no longer there is no word of this slab. */
  function check() { ghost = null; open = null; if (trail.some(t => t.rule && !same(rows[t.line].rule, t.rule))) clear(true); }

  /* ---------- The lines ---------- */
  const free = () => rows.findIndex(r => r.mine && !r.rule), home = rule => { const h = heap.find(h => !h.there && same(h.rule, rule)); if (h) h.there = true; };
  const mine = line => !locked && !!rows[line]?.mine;
  function take(j) { if (locked || held || !heap[j]?.there) return false; heap[j].there = false; held = heap[j].rule; changed(); tell('take', { rule: held, from: null }); return true; }
  function lift(line) { if (held || pen || !mine(line) || !rows[line].rule || !heap.length) return false; held = rows[line].rule; rows[line].rule = null; check(); changed(); tell('take', { rule: held, from: line }); return true; }
  function lay(line = free()) {
    if (!held || !mine(line)) return false;
    const rule = held, was = rows[line].rule;
    if (was) home(was);
    rows[line].rule = rule; held = null; check(); changed(); tell('lay', { rule, line });
    return true;
  }
  function drop() { if (!held) return false; const rule = held; held = null; home(rule); changed(); tell('drop', { rule }); return true; }
  function put(line, rule) { if (!rows[line]?.mine) return false; rows[line].rule = rule; check(); return changed(); }

  /* ---------- Writing ---------- */
  function write(line = free()) {
    if (line === null) return cancel();
    if (!yours || held || !mine(line)) return false;
    const r = rows[line].rule;
    pen = { line, left: r?.[0] ?? null, body: r ? [...r[1]] : null };
    return changed();
  }
  const choices = () => !pen ? [] : pen.left === null ? V : pen.body?.length >= BODY ? [] : [...L, ...V, ...pen.body?.length ? [] : ['ε']];
  function sign(s) {
    if (!pen || !choices().includes(s)) return false;
    if (pen.left === null) pen.left = s; else if (s === 'ε') pen.body = []; else pen.body = [...pen.body ?? [], s];
    return changed();
  }
  function unsign() { if (!pen || pen.left === null) return false; if (pen.body === null) pen.left = null; else pen.body = pen.body.length > 1 ? pen.body.slice(0, -1) : null; return changed(); }
  function finish() {
    if (!pen || pen.left === null || pen.body === null) return false;
    const { line, left, body } = pen, was = rows[line].rule, rule = [left, body];
    pen = null; rows[line].rule = rule; check(); changed(); tell('write', { line, rule, was });
    return true;
  }
  function cancel() { if (!pen) return false; pen = null; return changed(); }
  function erase(line) { if (!mine(line) || !rows[line].rule) return false; const was = rows[line].rule; pen = null; home(was); rows[line].rule = null; check(); changed(); tell('erase', { line, was }); return true; }
  function wipe() { if (locked) return false; if (held) { home(held); held = null; } pen = null; for (const r of rows) if (r.mine && r.rule) { home(r.rule); r.rule = null; } check(); changed(); tell('clear'); return true; }

  const text = () => rows.filter(r => r.mine && r.rule).map(r => spell(r.rule)).join('\n');
  function load(words) {
    let rules = [];
    try { rules = String(words ?? '').trim() ? parse(words, L).rules : []; } catch { /* a text that was cut off is no text */ }
    held = pen = null; for (const h of heap) h.there = true;
    for (const r of rows) if (r.mine) r.rule = null;
    for (const [left, body] of rules) {
      const line = free(), rule = [left, body], h = heap.find(h => h.there && same(h.rule, rule));
      if (line < 0 || !V.includes(left) || body.some(s => !V.includes(s) && !L.includes(s)) || heap.length && !h) continue;
      if (h) h.there = false;
      rows[line].rule = rule;
    }
    clear(true);
  }

  return {
    start, vars: V, letters: L, yours, isVar, heap, choices, options, sign, unsign, finish, cancel, write, erase, wipe, put, take, lift, lay, drop, text, load, use, back, clear: () => locked ? false : clear(), opened,
    get lines() { return rows.map(r => ({ rule: r.rule, mine: r.mine })); }, get missing() { return rows.filter(r => !r.rule).length; }, free,
    get grammar() { return { start, rules: rows.filter(r => r.rule).map(r => r.rule) }; },
    get held() { return held; }, get pen() { return pen && { ...pen }; }, get sealed() { return !!pen && pen.left !== null && pen.body !== null; }, get busy() { return !!pen || open !== null; },
    get form() { return [...form]; }, get trail() { return trail.map(t => ({ ...t })); }, get open() { return open; }, get word() { return done() ? form.join('') : null; },
    derivation: () => chain(trail.map(t => t.form)),
    get want() { return want; }, set want(w) { want = w ?? null; }, get ghost() { return ghost; },
    haunt(w) { ghost = w ?? null; open = null; return changed(); },
    /** The bench as somebody else made it: derive() of slab.js. at: which stone, by which line. */
    force(line, at) { const rule = rows[line]?.rule; if (!rule || form[at] !== rule[0]) return false; form = [...form.slice(0, at), ...rule[1], ...form.slice(at + 1)]; trail.push({ form, at, rule, line }); return changed(); },
    fresh: () => clear(true),
    may(o) { may = { ...may, ...o }; changed(); }, get allowed() { return may; }, lock(yes = true) { locked = !!yes; open = null; pen = null; changed(); }, get locked() { return locked; }
  };
}

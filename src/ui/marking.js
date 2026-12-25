/* What is behind the written sheets of answer.js: the four ways of asking, and the examiner. No page and no sound, so test/answer.test.js plays it in Node.
   What a sheet looks like as data: the header of answer.js.

     open(part, state?) → a part being answered. state: plain data, what save() gave
       rows()        what stands on the paper, from top to bottom: [{ id, html, press?, move?, kind }]. kind: 'typed' | 'pencil' | 'slot' | 'rule'. move: { up, down } where it may go
       ask()         { q, key, note?, pieces: [{ id, html, kind?, off? }] }   what is asked now. key: changes when the question does. off: tried already
       press(kind, id) → true if something changed. kind: 'piece', 'row' (a line or a hole on the paper), or 'up' and 'down' (a line of a proof goes one place on)       undo()   the last thing back
       ready         may it be read?       count → [how many are before the one that is asked, of] or null
       read()        → { passed: [row ids], fail: null | { row, id, says, marks: [ids], skill, more?, mend? } }       marks: every row or hole that is underlined. more: a help beside it
                     mend: { ask, goal, kind } what he can do about it now, and which press does it: 'down', 'row', or 'other' (on another line)
       whole()       the lines for the finished paper: [{ html, kind: 'ink' | 'typed' }]      save()
     blank(part)     the state of the right answer, for a sheet that is only shown
     sheetProblems(sheet) → [text]    everything that a sheet promises and does not hold
     maths(text)     as in maths.js, with lines that end where they should
     ruled(rows, start) → a grammar of src/theory from tiles, { start, rules }       word(w) → ε for nothing */
import { derivation, differ, isEmpty, variables } from '../theory/grammar.js';
import { check, orders, problems } from '../theory/proofs.js';
import { maths as signs } from './maths.js';

/** As maths(), and a line never ends inside a short relation like r ≥ 1, or between «στην» and L. */
export const maths = text => signs(String(text ?? '').replace(/ (?=[=≥≤≠∈∉⊆+] )|(?<=[=≥≤≠∈∉⊆+]) /g, '\u00a0').replace(/(?<=\p{Script=Greek}) (?=[A-Za-z]′?(?:[.,;:]|$| ))/gu, '\u00a0'));

export const word = w => w === '' ? 'ε' : w;
const hash = (text, seed) => { let h = 2166136261 ^ seed * 7919; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h ^ h >>> 15) >>> 0; };
/** Always the same mix for the same cards, and never one where three of them already lie in the order they were written in. */
function mix(list) {
  for (let seed = 1; ; seed++) {
    const out = [...list].sort((a, b) => hash(a.id, seed) - hash(b.id, seed)), at = out.map(x => list.indexOf(x));
    if (seed > 60 || at[0] !== 0 && !at.some((n, i) => at[i + 1] === n + 1 && (list.length < 5 || at[i + 2] === n + 2))) return out;
  }
}
/** The answers to one question, always the same way round. The right one stands first, last and in between by turns, so that nobody gets by with its place. turn: how many questions came before this one */
export function deal(list, seed, turn) {
  const all = [...list].sort((a, b) => hash(a.text, 1) - hash(b.text, 1)), at = all.findIndex(c => c.ok), place = (hash(seed, 1) + turn) % 3;
  if (at >= 0) { const [right] = all.splice(at, 1); all.splice(place === 1 ? all.length : place && all.length >> 1, 0, right); }
  return all;
}
const numbered = (c, i) => ({ ...c, id: String(i) }), offered = (c, tried) => ({ id: c.id, html: maths(c.text), kind: 'choice', off: !!tried?.includes(+c.id) });
const ink = text => ({ html: maths(text), kind: 'ink' });
const fail = (row, id, says, marks = [id], skill) => ({ row, id, says, marks, skill });
/* What to do about a line of a proof: it came too soon, what it needs is not on the paper, or it does not belong. */
const MEND = {
  early: { kind: 'down', ask: 'Η σημειωμένη γραμμή μπήκε νωρίς. Κατέβασέ την με το ↓, ώσπου να περάσει κάτω από αυτή που χρειάζεται.', goal: 'Κατέβασε τη σημειωμένη γραμμή με το ↓' },
  lacks: { kind: 'other', ask: 'Κάποια άλλη γραμμή δεν ανήκει εδώ. Πάτα την για να φύγει, και βάλε στη θέση της αυτή που λείπει.', goal: 'Βγάλε μια γραμμή που δεν ανήκει στην απόδειξη' },
  wrong: { kind: 'row', ask: 'Η σημειωμένη γραμμή δεν ανήκει εδώ. Πάτα την για να φύγει, και βάλε άλλη.', goal: 'Βγάλε τη σημειωμένη γραμμή' }
};

/* ----- the lines of a proof ----- */
function order(part, state) {
  const cards = mix([...part.steps, ...part.wrong ?? []]), by = id => cards.find(c => c.id === id), N = part.steps.length;
  let put = [...state?.put ?? []], hole = state?.hole ?? put.length;
  const room = () => put.length < N;
  return {
    rows() {
      const rows = put.map((id, i) => ({ id, html: maths(by(id).text), press: true, move: { up: i > 0 || room() && !hole, down: i < put.length - 1 || room() && hole === put.length }, kind: 'pencil' }));
      if (put.length < N) rows.splice(hole, 0, { id: '', html: 'Εδώ μπαίνει η επόμενη πρόταση', kind: 'slot' });
      return rows;
    },
    ask: () => ({ q: put.length < N ? put.length ? 'Ποια πρόταση μπαίνει μετά;' : 'Ποια πρόταση μπαίνει πρώτη;' : '', key: 'order', note: put.length < N && hole < put.length ? 'Η πρόταση που θα διαλέξεις μπαίνει στην κίτρινη θέση.' : put.length > 1 ? 'Με το ↑ και το ↓ μια γραμμή αλλάζει θέση. Αν πατήσεις τη γραμμή, φεύγει.' : null, pieces: put.length < N ? cards.filter(c => !put.includes(c.id)).map(c => ({ id: c.id, html: maths(c.text), kind: 'card' })) : [] }),
    press(kind, id) {
      const at = put.indexOf(id);
      if (kind === 'row' && at >= 0) { hole = Math.min(put.length < N ? hole : N, at); put.splice(at, 1); return true; }
      if ((kind === 'up' || kind === 'down') && at >= 0) {
        /* The empty place is a row like the others: whoever stands beside it changes places with it. */
        const d = kind === 'up' ? -1 : 1, to = at + d;
        if (room() && (d < 0 ? hole === at : hole === at + 1)) { hole -= d; return true; }
        if (to < 0 || to >= put.length) return false;
        [put[at], put[to]] = [put[to], put[at]]; return true;
      }
      if (kind === 'piece' && at < 0 && put.length < N && by(id)) { put.splice(hole++, 0, id); if (hole > put.length) hole = put.length; return true; }
      return false;
    },
    undo() { return put.length ? this.press('row', put[Math.max(0, (put.length < N ? hole : N) - 1)]) : false; },
    get ready() { return put.length === N; },
    get count() { return [put.length, N]; },
    read() {
      const r = check(part, put), id = put[r.at], c = by(id);
      if (r.ok) return { passed: put, fail: null };
      if (r.kind === 'wrong') return { passed: put.slice(0, r.at), fail: { ...fail(id, id, r.why, [id], c.skill), mend: MEND.wrong } };
      const need = r.needs?.[0], below = put.includes(need);
      return { passed: put.slice(0, r.at), fail: { ...fail(id, id, c?.early ?? `Αυτή η γραμμή στηρίζεται σε κάτι που ${below ? 'γράφεις πιο κάτω' : 'δεν έχεις γράψει'}: «${by(need)?.text}»`, [id], c?.skill), mend: below ? MEND.early : MEND.lacks } };
    },
    whole: () => put.map(id => ink(by(id).text)),
    save: () => ({ put: [...put], hole })
  };
}

/* ----- a text with holes ----- */
const HOLE = /\[(\w+)\]/;
export const holes = line => [...line.matchAll(/\[(\w+)\]/g)].map(m => m[1]);
function gap(part, state) {
  const all = part.lines.flatMap(holes), fill = { ...state?.fill }, tried = structuredClone(state?.tried ?? {});
  let at = state?.at ?? null;
  const choice = id => part.gaps[id].choices[fill[id]], open = () => at ?? all.find(id => fill[id] === undefined) ?? null;
  const html = (line, how) => line.split(HOLE).map((t, i) => i % 2 ? how(t) : maths(t).replace(/^ | $/g, ' ')).join('');
  const rowOf = id => part.lines.findIndex(l => holes(l).includes(id));
  return {
    rows() {
      const now = open(), upTo = now === null ? part.lines.length : Math.max(rowOf(now), ...Object.keys(fill).map(rowOf));
      const rest = part.lines.findIndex((l, i) => i > upTo && holes(l).length);   /* lines without a hole come with the one before them */
      return part.lines.slice(0, now === null || rest < 0 ? now === null ? undefined : upTo + 1 : upTo + 1).map((l, i) => ({ id: `line-${i}`, kind: 'typed', html: html(l, id => {
        const c = fill[id] === undefined ? null : choice(id);
        return `<span class="hole${c ? ' full' : ''}${id === now ? ' cur' : ''}" data-row="${id}" role="button">${c ? maths(c.text) : '&nbsp;?&nbsp;'}</span>`;
      }) }));
    },
    ask() {
      const id = open();
      if (id === null) return { q: '', key: 'gap', pieces: [] };
      const g = part.gaps[id];
      return { q: g.ask, note: g.note, key: `gap-${id}`, pieces: deal(g.choices.map(numbered), part.tell, all.indexOf(id)).map(c => offered(c, tried[id])) };
    },
    press(kind, id) {
      if (kind === 'row' && all.includes(id) && fill[id] !== undefined && at !== id) { at = id; return true; }
      const now = open(), i = Number(id);
      if (kind !== 'piece' || now === null || !part.gaps[now].choices[i] || tried[now]?.includes(i)) return false;
      fill[now] = i; at = null; return true;
    },
    undo() { const last = all.filter(id => fill[id] !== undefined).at(-1); if (!last) return false; delete fill[last]; at = null; return true; },
    get ready() { return at === null && all.every(id => fill[id] !== undefined); },
    get count() { const n = open(); return all.length > 1 ? [n === null ? all.length : all.indexOf(n), all.length] : null; },
    read() {
      const passed = [];
      for (const [i, l] of part.lines.entries()) {
        const bad = holes(l).find(id => !choice(id).ok);
        if (bad) { (tried[bad] ??= []).push(fill[bad]); const c = choice(bad); at = bad; return { passed, fail: fail(`line-${i}`, bad, c.why, [bad], part.gaps[bad].skill) }; }
        passed.push(`line-${i}`);
      }
      return { passed, fail: null };
    },
    whole: () => part.lines.map(l => ({ html: html(l, id => maths(choice(id).text)), kind: 'ink' })),
    save: () => ({ fill: { ...fill }, tried: structuredClone(tried), at })
  };
}

/* ----- the rules of a grammar ----- */
export function ruled(rows, start) {
  const rules = [];
  for (const [a, tiles] of Object.entries(rows)) if (tiles.length) for (const body of tiles.join(' ').split('|')) { const b = body.trim().split(' ').filter(Boolean); if (b.length) rules.push([a, b.filter(t => t !== 'ε')]); }
  return { start, rules };
}
const tilesOf = text => [...text.replace(/\s/g, '')];
export const modelRows = part => Object.fromEntries(part.rows.map(a => [a, tilesOf(part.model[a] ?? '')]));
function grammar(part, state) {
  const rows = Object.fromEntries(part.rows.map(a => [a, [...(state?.rows ?? part.given)?.[a] ?? []]])), S = part.rows[0], max = part.upTo ?? 10, alphabet = [...part.alphabet];
  let at = state?.at ?? S; const fails = { ...state?.fails };   /* nonterminal → how often it was its rule */
  const keys = [...part.tiles, '|', 'ε'], against = (g, n = max) => { const d = differ(g, part.has, n, { alphabet }); return d?.word === null && n > 5 ? against(g, n - 2) : d; };
  const show = body => maths(body.join('').replaceAll('|', ' | '));
  function verdict() {
    for (const a of part.rows) { const t = rows[a]; if (t.some((x, i) => x === '|' && (i === 0 || i === t.length - 1 || t[i + 1] === '|'))) return fail(a, a, 'Δίπλα στο | δεν γράφει τίποτα. Αν εννοείς την κενή λέξη, βάλε ε.'); }
    const g = ruled(rows, S), d = against(g);
    if (!d) return null;
    const met = new Set([S]); for (const a of met) for (const [b, body] of g.rules) if (b === a) for (const t of body) if (part.rows.includes(t)) met.add(t);
    const used = part.rows.filter(a => met.has(a)), bare = used.find(a => !rows[a].length);
    if (bare) { const from = used.find(a => rows[a].includes(bare)); return fail(bare, bare, `Ο κανόνας του ${from ?? S} γράφει ${bare}, αλλά το ${bare} δεν έχει κανέναν κανόνα. Άρα δεν γίνεται ποτέ γράμματα.`, [bare], part.skill); }
    const endless = used.find(a => isEmpty({ start: a, rules: g.rules }) && !g.rules.some(([b, body]) => b === a && !body.includes(a) && body.some(t => part.rows.includes(t) && isEmpty({ start: t, rules: g.rules }))));
    if (endless) return fail(endless, endless, `Το ${endless} δεν τελειώνει ποτέ. Όποιον κανόνα του κι αν διαλέξεις, μένει πάλι ${rows[endless].includes(endless) ? endless : 'κεφαλαίο γράμμα'} μέσα στη λέξη. Θέλει και έναν κανόνα που σταματάει.`, [endless], part.skill);
    /* Whose rule is it? The one that makes everything right when it alone is written as in our answer. */
    const model = modelRows(part), one = part.rows.filter(a => !against(ruled({ ...rows, [a]: model[a] }, S)));
    const w = word(d.word), called = d.word === '' ? 'Η κενή λέξη ε' : `Η λέξη ${w}`, way = d.a ? derivation(g, d.word) : null, walked = way ? [...new Set(way.map(f => f.form[f.at]).filter(Boolean))] : [];
    const marks = one.length === 1 ? one : walked.length ? walked : [S], why = part.why(d.word);
    return fail(marks[0], marks[0], d.a ? `${called} βγαίνει από το ${S}, αλλά δεν ανήκει στην L. ${why}${way && way.length < 8 ? ` Βγαίνει έτσι: ${way.map(f => word(f.form.join(''))).join(' ⇒ ')}.` : ''}` : `${called} ανήκει στην L, αλλά δεν βγαίνει από το ${S}. ${why}`, marks, part.skill);
  }
  return {
    rows: () => part.rows.map(a => ({ id: a, press: true, kind: 'rule', now: a === at, html: `<kbd>${part.rows.indexOf(a) + 1}</kbd><b>${maths(a)}</b><i>→</i><span>${show(rows[a])}${a === at ? '<u class="caret"></u>' : ''}</span>` })),
    ask: () => ({ q: `Γράψε τι μπορεί να γίνει το ${at}.`, key: 'grammar', pieces: keys.map(t => ({ id: t, html: maths(t), kind: 'tile' })) }),
    press(kind, id) {
      if (kind === 'row' && id in rows) { if (id === at) return false; at = id; return true; }
      if (kind !== 'piece' || !keys.includes(id) || rows[at].length >= 24) return false;
      rows[at].push(id); return true;
    },
    undo() { return !!rows[at].length && !!rows[at].pop(); },
    get ready() { return rows[S].length > 0; },
    count: null,
    read() {
      const f = verdict();
      if (!f) return { passed: part.rows, fail: null };
      at = f.row; const help = (fails[at] = (fails[at] ?? 0) + 1) > 1 ? part.help?.[at] : null;
      return { passed: part.rows.slice(0, part.rows.indexOf(f.row)), fail: { ...f, more: help ?? null } };
    },
    whole() {
      const g = ruled(rows, S), holds = c => Object.entries(c.if ?? {}).every(([a, has]) => rows[a]?.length && !differ({ start: a, rules: g.rules }, has, 8, { alphabet }));
      const met = part.rows.filter(a => rows[a].length && (a === S || variables(g).includes(a)));
      return [...met.map(a => ({ html: `${maths(a)} → ${show(rows[a])}`, kind: 'ink' })), ...(part.says.find(holds)?.lines ?? []).map(ink)];
    },
    save: () => ({ rows: structuredClone(rows), at, fails: { ...fails } })
  };
}

/* ----- Σωστό or Λάθος ----- */
const SIGMA = says => says ? 'Σωστό' : 'Λάθος';
function truth(part, state) {
  const said = structuredClone(state?.said ?? {}), tried = structuredClone(state?.tried ?? {});   /* said: id → { says, why: index } */
  let at = state?.at ?? null;
  const items = part.items, item = id => items.find(i => i.id === id), full = id => said[id]?.why !== undefined, now = () => at ?? items.find(i => !full(i.id))?.id ?? null;
  const line = i => `<b>(${i.id})</b> ${maths(i.text)}`, answer = i => { const a = said[i.id]; return a ? `<em>${SIGMA(a.says)}${a.why === undefined ? '' : `. ${maths(i.reasons[a.why].text)}`}</em>` : ''; };
  return {
    rows() { const n = now(), last = n === null ? items.length - 1 : Math.max(items.findIndex(i => i.id === n), ...items.map((i, k) => full(i.id) ? k : -1)); return items.slice(0, last + 1).map(i => ({ id: i.id, press: full(i.id), kind: 'typed', now: i.id === n, html: line(i) + answer(i) })); },
    ask() {
      const n = now();
      if (n === null) return { q: '', key: 'truth', pieces: [] };
      const i = item(n), a = said[n];
      if (!a) return { q: `Η πρόταση (${n}) είναι σωστή ή λάθος;`, note: i.note, key: `truth-${n}`, pieces: [true, false].map(v => ({ id: String(v), html: SIGMA(v), kind: 'verdict' })) };
      return { q: `Γιατί είναι ${v(a.says)};`, note: i.note, key: `why-${n}-${a.says}`, pieces: [...deal(i.reasons.map(numbered).filter(r => r.says === a.says), part.tell, items.indexOf(i)).map(r => offered(r, tried[n])), { id: 'back', html: `Αλλάζω γνώμη: ${SIGMA(!a.says)}`, kind: 'back' }] };
    },
    press(kind, id) {
      if (kind === 'row') { if (!full(id)) return false; at = id; delete said[id]; return true; }
      const n = now(), a = said[n];
      if (n === null) return false;
      if (!a) { if (id !== 'true' && id !== 'false') return false; said[n] = { says: id === 'true' }; return true; }
      if (id === 'back') { said[n] = { says: !a.says }; return true; }
      const k = Number(id), r = item(n).reasons[k];
      if (!r || r.says !== a.says || tried[n]?.includes(k)) return false;
      a.why = k; at = null; return true;
    },
    undo() { const n = now(); if (n !== null && said[n]) { delete said[n]; return true; } const last = items.filter(i => full(i.id)).at(-1); return !!last && this.press('row', last.id); },
    get ready() { return now() === null; },
    get count() { const n = now(); return [n === null ? items.length : items.findIndex(i => i.id === n), items.length]; },
    read() {
      const passed = [];
      for (const i of items) {
        const k = said[i.id].why, r = i.reasons[k];
        if (r.ok) { passed.push(i.id); continue; }
        (tried[i.id] ??= []).push(k); at = i.id; delete said[i.id];
        return { passed, fail: fail(i.id, i.id, r.why, [i.id], i.skill) };
      }
      return { passed, fail: null };
    },
    whole: () => items.flatMap(i => [{ html: line(i), kind: 'typed' }, { html: `${SIGMA(said[i.id].says)}. ${maths(i.reasons[said[i.id].why].text)}`, kind: 'ink' }]),
    save: () => ({ said: structuredClone(said), tried: structuredClone(tried), at })
  };
}
const v = says => says ? 'σωστή' : 'λάθος';

const WAYS = { order, gap, grammar, truth };
export const open = (part, state) => WAYS[part.ask](part, state);

export function blank(part) {
  if (part.ask === 'order') {
    const put = []; while (put.length < part.steps.length) { const s = part.steps.find(s => !put.includes(s.id) && (s.needs ?? []).every(n => put.includes(n))); if (!s) break; put.push(s.id); }
    return { put };
  }
  if (part.ask === 'gap') return { fill: Object.fromEntries(Object.entries(part.gaps).map(([id, g]) => [id, g.choices.findIndex(c => c.ok)])) };
  if (part.ask === 'grammar') return { rows: modelRows(part) };
  return { said: Object.fromEntries(part.items.map(i => [i.id, { says: i.truth, why: i.reasons.findIndex(r => r.ok) }])) };
}

export function sheetProblems(sheet) {
  const out = [], bad = (where, what) => out.push(`${where}: ${what}`), need = (o, keys, where) => { for (const k of keys) if (o[k] === undefined || o[k] === '') bad(where, `no ${k}`); };
  need(sheet, ['head', 'title', 'points', 'stamp', 'given', 'asks', 'steps', 'parts'], 'sheet');
  const ids = [...sheet.formula ?? [], ...sheet.asks ?? []].map(p => p[0]).filter(Boolean), shown = (sheet.steps ?? []).flatMap(s => s.show);
  for (const id of shown) if (!ids.includes(id)) bad('steps', `shows ${id}, which is not printed`);
  for (const [n, p] of (sheet.parts ?? []).entries()) {
    const at = `part ${n} (${p.ask})`; need(p, ['ask', 'tell', 'goal'], at); if ((p.goal ?? '').length > 50) bad(at, 'the goal has more than 50 letters');
    if (p.ask === 'order') { for (const x of problems(p)) bad(at, `${x.kind} ${x.id}`); if (orders(p) === 0) bad(at, 'no order is right'); }
    else if (p.ask === 'gap') {
      const all = p.lines.flatMap(holes);
      for (const id of all) if (!p.gaps[id]) bad(at, `[${id}] has no choices`);
      for (const [id, g] of Object.entries(p.gaps)) { if (all.filter(x => x === id).length !== 1) bad(at, `${id} is not one hole`); need(g, ['ask', 'choices'], `${at} ${id}`); if (!g.choices.some(c => c.ok)) bad(at, `${id} has no right choice`); if (g.choices.length < 2) bad(at, `${id} has no choice`); for (const c of g.choices) if (!c.ok && !c.why) bad(at, `${id}: «${c.text}» has no why`); }
    } else if (p.ask === 'grammar') {
      need(p, ['rows', 'tiles', 'has', 'alphabet', 'why', 'model', 'says'], at);
      if (p.says.at(-1)?.if) bad(at, 'the last of says must have no if');
      const r = open(p, blank(p)).read(); if (r.fail) bad(at, `the model fails: ${r.fail.says}`);
      for (const t of Object.values(modelRows(p)).flat()) if (![...p.tiles, '|', 'ε'].includes(t)) bad(at, `no tile ${t}`);
    } else if (p.ask === 'truth') for (const i of p.items) {
      const w = `${at} ${i.id}`; need(i, ['text', 'truth', 'reasons'], w);
      for (const s of [true, false]) if (i.reasons.filter(r => r.says === s).length < 2) bad(w, `needs two reasons for ${SIGMA(s)}`);
      if (i.reasons.filter(r => r.ok).length < 1 || i.reasons.some(r => r.ok && r.says !== i.truth)) bad(w, 'the right reason is not one of the right verdict');
      for (const r of i.reasons) if (!r.ok && !r.why) bad(w, `«${r.text}» has no why`);
    } else bad(at, 'nobody knows this way of asking');
  }
  return out;
}

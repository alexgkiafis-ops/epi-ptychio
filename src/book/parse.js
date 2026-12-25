/* A chapter of the book as data. The text is docs/book-format.md: light like Markdown, with blocks between «:::name …» and «:::». Pure, no page, no theory.

     parse(text, file) → { file, number, id, head, nodes, complaints }
       number, id    from the name of the file: '05-dfa-design.md' → 5, 'dfa-design'
       head          the block of that name, or null. It is not in nodes
       nodes         what the chapter is made of, in order:
                       { type: 'h2' | 'h3', text, id }      { type: 'p', text }      { type: 'formula', lines: [text…] }
                       { type: 'ul' | 'ol', start, items: [{ text, line, kids: nodes }…] }      { type: 'table', head: [text…], rows: [[text…]…] }
                       a block: { type: 'block', name, title, id, kind?, level?, what?, body, raw, fields: [{ key, value, line, lines, nodes? }…] }
                         body    its text before the first key, as nodes. raw: the same as lines, for a drawing
                         fields  what follows its keys, in order. value: what stands beside the key. lines: what stands below it.
                                 nodes: both as text, where the key wants text
                     Every node knows its line in the file
       complaints    [{ line, what, fix }…]   only what is wrong with the writing itself. Whether it is true: check.js

     field(block, key) → the first of that name or undefined      fields(block, key) → all of them
     whole(field) → all its lines as one text, value first        parts(text) → what stands between « :: »
     inline(text) → the pieces of a sentence: [{ t: 'text', s } | { t: 'signs', s } | { t: 'strong', kids } | { t: 'term', shown, lemma, en } | { t: 'link', kids, to }…]
     words(text) → plain text without marks                       walk(nodes, fn)   fn(node, block it lies in) for each one, however deep
     items(lines) → [{ mark: '-' | '+' | 1…, after: [n…] | null, text, line }…]   the lines of a list, each with what follows it
     BLOCKS   name → { title, id, keys }   what each block may have: 'text' (sentences), 'line' (one line), 'raw' (a notation of its own) */

const T = 'text', L = 'line', R = 'raw';
const LANGUAGE = { language: R, alphabet: L }, WORDS = { ...LANGUAGE, in: L, out: L };
const ANSWER = {
  ...LANGUAGE, answer: L, right: R, wrong: R, why: T, hint: T, skills: L, upto: L, length: L, states: L, kind: L, automaton: R, grammar: R, pushdown: R,
  word: L, cut: L, n: L, ask: L, lemma: L, steps: R, boxes: L, items: R, options: R, reasons: R, text: R
};
export const DRAWS = {
  automaton: { ...WORDS, place: R, run: L, show: L }, pushdown: { ...WORDS, start: L, final: L, moves: R, stack: L, run: L }, turing: { ...WORDS, start: L, halt: L, moves: R, diagram: R, run: L },
  grammar: { ...WORDS }, derivation: { grammar: R, word: L, steps: R }, tree: { grammar: R, word: L, trees: L }, word: {}, tape: {}, stack: {}, sets: { show: L }, grid: { mark: L }, classes: {}, flow: {}
};
export const BLOCKS = {
  head: { keys: { part: L, title: L, short: L, about: L, lead: T, after: T, exam: L, needs: L, skills: L, minutes: L } },
  def: { title: true, keys: { ...WORDS, exam: T, signs: R } },
  example: { keys: WORDS }, counter: { keys: WORDS },
  draw: { keys: { caption: T } },
  recipe: { title: true, keys: { example: T } },
  solved: { title: true, keys: { look: T, attempt: T, trouble: T, write: T } },
  try: { id: true, keys: ANSWER },
  mistake: { keys: { ...LANGUAGE, wrong: R, why: T, instead: T } },
  paper: { keys: {} },
  problem: { title: true, id: true, keys: { ...ANSWER, solution: T, corrector: R, like: L } },
  game: { keys: {} },
  check: { keys: {} }
};

const KEY = /^([a-z][a-z-]*):(?:\s+(.*))?$/, OPEN = /^:::\s*([^\s:]+)\s*(.*)$/, SHUT = /^:::\s*$/, ITEM = /^( *)([-+]|\d+(?: after [\d, ]+)?\.)\s+(.*)$/, ID = /(?:^|\s)#([A-Za-z][\w-]*)$/;

export const field = (b, key) => b?.fields.find(f => f.key === key);
export const fields = (b, key) => b?.fields.filter(f => f.key === key) ?? [];
export const whole = f => f ? [f.value, ...f.lines.map(l => l.text)].filter(t => t.trim()).join('\n') : '';
export const parts = text => String(text).split(/(?:^|\s)::(?:\s|$)/).map(s => s.trim());

/** The nearest of a few names, for whoever mistyped one. */
export function nearest(name, all) {
  const far = (a, b) => { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; } return row[b.length]; };
  const best = [...all].map(n => [far(name.toLowerCase(), n.toLowerCase()), n]).sort((a, b) => a[0] - b[0])[0];
  return best && best[0] <= Math.max(2, name.length / 3) ? best[1] : null;
}

/** Lines without the room that all of them have in front. Four spaces are left where they mean a formula. */
function flush(lines) {
  const room = Math.min(...lines.filter(l => l.text.trim()).map(l => /^ */.exec(l.text)[0].length)), cut = room < 4 ? room : room - 4;
  return cut > 0 && Number.isFinite(cut) ? lines.map(l => ({ ...l, text: l.text.slice(Math.min(cut, /^ */.exec(l.text)[0].length)) })) : lines;
}

/** Cells of a row of a table. \| and what stands between `…` do not cut. */
const cells = row => {
  const out = ['']; let code = false;
  for (let i = 0; i < row.length; i++) { const c = row[i]; if (c === '\\' && row[i + 1] === '|') { out[out.length - 1] += '\\|'; i++; } else if (c === '|' && !code) out.push(''); else { if (c === '`') code = !code; out[out.length - 1] += c; } }
  return out.slice(1, out.at(-1).trim() ? undefined : -1).map(s => s.trim());
};

export function parse(source, file = '') {
  const complaints = [], base = file.split('/').pop().replace(/\.md$/, ''), named = /^(\d+)-(.+)$/.exec(base), ids = new Map();
  const complain = (line, what, fix = '') => complaints.push({ line, what, fix });
  const mine = (id, line) => { if (!id) return; if (!/^[a-z][a-z0-9-]*$/.test(id)) complain(line, `Το #${id} δεν κάνει για όνομα.`, 'Μικρά λατινικά γράμματα, αριθμοί και παύλες: #two-states'); if (ids.has(id)) complain(line, `Το #${id} υπάρχει ήδη στη γραμμή ${ids.get(id)}.`, 'Δώσε του άλλο όνομα.'); else ids.set(id, line); };
  const lines = String(source).replace(/\r/g, '').split('\n').map((text, i) => ({ text: text.replace(/\s+$/, '').replace(/\t/g, '    '), line: i + 1 }));

  function read(list, inside = null) {
    const out = [];
    for (let i = 0; i < list.length;) {
      const { text, line } = list[i];
      if (!text.trim()) { i++; continue; }
      if (SHUT.test(text)) { complain(line, 'Αυτό το ::: δεν κλείνει τίποτα.', 'Σβήσ’ το, ή γράψε πιο πάνω το :::όνομα που κλείνει.'); i++; continue; }
      if (text.startsWith(':::')) {
        let j = i + 1, deep = 1;
        for (; j < list.length; j++) { if (SHUT.test(list[j].text)) { if (!--deep) break; } else if (/^:::/.test(list[j].text)) deep++; }
        if (deep) complain(line, `Το «${text.slice(0, 30)}» δεν κλείνει.`, 'Βάλε μια γραμμή με σκέτο ::: εκεί που τελειώνει.');
        const b = block(text, line, list.slice(i + 1, j), inside);
        if (b) out.push(b);
        i = j + 1; continue;
      }
      const h = /^(#{1,6})\s+(.*)$/.exec(text);
      if (h) {
        const id = ID.exec(h[2])?.[1];
        if (h[1].length !== 2 && h[1].length !== 3) complain(line, 'Τίτλοι υπάρχουν μόνο ## και ###.', h[1].length === 1 ? 'Τον τίτλο του κεφαλαίου τον λέει το :::head, με title:' : 'Κάν’ τον ###, ή γράψε παράγραφο.');
        if (inside) complain(line, 'Μέσα σε κομμάτι δεν μπαίνει τίτλος.', 'Κλείσε πρώτα το κομμάτι με :::, ή γράψε τον με **…**.');
        mine(id, line);
        out.push({ type: h[1].length === 2 ? 'h2' : 'h3', text: h[2].replace(ID, '').trim(), id: id ?? null, line }); i++; continue;
      }
      if (/^ {4}/.test(text)) {
        const all = []; for (; i < list.length && /^ {4}/.test(list[i].text); i++) all.push(list[i].text.slice(4));
        out.push({ type: 'formula', lines: all, line }); continue;
      }
      if (text.startsWith('|')) {
        const all = []; for (; i < list.length && list[i].text.startsWith('|'); i++) all.push({ line: list[i].line, cells: cells(list[i].text) });
        const rule = all.findIndex(r => r.cells.every(c => /^:?-{2,}:?$/.test(c))), head = rule === 1 ? all[0].cells : null, rows = all.filter((_, k) => k !== rule && !(rule === 1 && k === 0));
        const wide = (head ?? rows[0]?.cells ?? []).length;
        for (const r of rows) if (r.cells.length !== wide) complain(r.line, `Η γραμμή του πίνακα έχει ${r.cells.length} κελιά και ο πίνακας ${wide}.`, 'Μέσα σε κελί το | γράφεται \\|, ή μπαίνει σε `…`.');
        out.push({ type: 'table', head, rows: rows.map(r => r.cells), line }); continue;
      }
      const it = ITEM.exec(text);
      if (it && it[2] !== '+' && !it[2].includes('after') && it[1].length < 2) {
        const many = /\d/.test(it[2]), all = [], same = l => { const m = ITEM.exec(l.text); return m && m[1].length < 2 && m[2] !== '+' && /\d/.test(m[2]) === many ? m : null; };
        while (i < list.length) {
          const m = same(list[i]);
          if (!m) break;
          const own = [], at = list[i].line; i++;
          for (; i < list.length; i++) { const l = list[i]; if (!l.text.trim()) { const n = list.slice(i).find(x => x.text.trim()); if (n && /^ {2}/.test(n.text) && !same(n)) { own.push(l); continue; } break; } if (!/^ {2}/.test(l.text) || SHUT.test(l.text)) break; own.push(l); }
          /* The first lines go on with the sentence, until something of its own begins. */
          let k = 0; const more = []; const flat = own.length ? flush(own) : [];
          for (; k < flat.length && flat[k].text.trim() && !ITEM.test(flat[k].text) && !/^(\||:::| {4})/.test(flat[k].text); k++) more.push(flat[k].text.trim());
          all.push({ text: [m[3], ...more].join(' '), line: at, kids: read(flat.slice(k), inside ?? 'list') });
          const n = list.slice(i).findIndex(x => x.text.trim());
          if (n > 0 && same(list[i + n])) i += n;
        }
        out.push({ type: many ? 'ol' : 'ul', start: many ? parseInt(it[2], 10) : null, items: all, line }); continue;
      }
      const all = [];
      for (; i < list.length; i++) { const t = list[i].text; if (!t.trim() || all.length && (/^(:::|#{1,6}\s|\||    )/.test(t) || /^ ?(-|\d+\.)\s/.test(t))) break; all.push(t.trim()); }
      out.push({ type: 'p', text: all.join(' '), line });
    }
    return out;
  }

  function block(text, line, inner, inside) {
    const m = OPEN.exec(text), name = m?.[1], spec = BLOCKS[name];
    if (!spec) { complain(line, `Δεν υπάρχει κομμάτι «${name ?? text}».`, `Υπάρχουν: ${Object.keys(BLOCKS).join(', ')}.${nearest(name ?? '', Object.keys(BLOCKS)) ? ` Μήπως εννοείς ${nearest(name, Object.keys(BLOCKS))};` : ''}`); return null; }
    let rest = m[2].trim(); const id = ID.exec(' ' + rest)?.[1] ?? null;
    rest = (' ' + rest).replace(ID, '').trim();
    const b = { type: 'block', name, title: '', id, line, fields: [], body: [], raw: [] };
    mine(id, line);
    let keys = spec.keys;
    const first = /^\S*/.exec(rest)[0];
    if (name === 'draw') {
      if (!DRAWS[first]) complain(line, first ? `Δεν υπάρχει σχέδιο «${first}».` : 'Τι σχέδιο είναι;', `Γράψε ένα από: ${Object.keys(DRAWS).join(', ')}.`);
      else { b.kind = first; rest = rest.slice(first.length).trim(); keys = { ...keys, ...DRAWS[first] }; }
    } else if (name === 'problem') {
      if (/^[1-4]$/.test(first)) { b.level = +first; rest = rest.slice(1).trim(); } else complain(line, 'Το πρόβλημα δεν λέει το επίπεδό του.', ':::problem 2 Τίτλος #id, με 1 για ζέσταμα ως 4 για εξέταση.');
    } else if (name === 'game') { b.what = first || null; rest = rest.slice(first.length).trim(); }
    b.title = rest;
    if (spec.title && !rest) complain(line, `Το :::${name} θέλει τίτλο.`, name === 'def' ? ':::def κατάσταση | state #state' : `:::${name} Ο τίτλος του`);
    if (spec.id && !id) complain(line, `Το :::${name} θέλει #όνομα στο τέλος της γραμμής.`, 'Με αυτό θυμάται το βιβλίο τι έχει λύσει ο αναγνώστης: #even-a');

    let deep = 0, now = { lines: b.raw };
    for (const l of inner) {
      if (SHUT.test(l.text)) deep--; else if (/^:::/.test(l.text)) deep++;
      else if (!deep && name !== 'check') {
        const k = KEY.exec(l.text);
        if (k && Object.hasOwn(keys, k[1])) { now = { key: k[1], value: (k[2] ?? '').trim(), line: l.line, lines: [] }; b.fields.push(now); continue; }
        if (k && k[1].length > 2) { const near = nearest(k[1], Object.keys(keys)); complain(l.line, `Το :::${name}${b.kind ? ` ${b.kind}` : ''} δεν έχει «${k[1]}:».`, `${near ? `Μήπως εννοείς ${near}:; ` : ''}Έχει: ${Object.keys(keys).join(', ') || 'κανένα'}.`); now = { key: k[1], value: '', line: l.line, lines: [] }; continue; }
      }
      now.lines.push(l);
    }
    for (const f of b.fields) {
      if (keys[f.key] === T) f.nodes = read([...f.value ? [{ text: f.value, line: f.line }] : [], ...flush(f.lines)], name);
      else if (keys[f.key] === L && f.lines.some(l => l.text.trim())) { const l = f.lines.find(l => l.text.trim()); complain(l.line, `Το «${f.key}:» πιάνει μόνο μία γραμμή.`, `Γράψ’ το όλο δίπλα στο ${f.key}:, ή βάλε το κείμενο πριν από τα κλειδιά.`); }
    }
    if (name !== 'draw' && name !== 'check') b.body = read(b.raw, name);
    return b;
  }

  const nodes = read(lines), heads = nodes.filter(n => n.name === 'head');
  return { file, number: named ? +named[1] : null, id: named?.[2] ?? base, head: heads[0] ?? null, nodes: nodes.filter(n => n.name !== 'head'), complaints, ids };
}

export function items(lines) {
  const out = [];
  for (const l of lines) {
    const m = ITEM.exec(l.text);
    if (m && (m[1].length < 4 || !out.length)) { const d = /^(\d+)(?: after ([\d, ]+))?\.$/.exec(m[2]); out.push({ mark: d ? +d[1] : m[2], after: d?.[2] ? d[2].split(/[\s,]+/).filter(Boolean).map(Number) : null, text: m[3], line: l.line }); }
    else if (l.text.trim() && out.length) out.at(-1).text += ' ' + l.text.trim();
    else if (l.text.trim()) out.push({ mark: '', after: null, text: l.text.trim(), line: l.line });
  }
  return out;
}

export function inline(text) {
  const s = String(text ?? ''), out = [];
  let plain = '';
  const flushed = () => { if (plain) out.push({ t: 'text', s: plain }); plain = ''; };
  for (let i = 0; i < s.length;) {
    const rest = s.slice(i);
    let m;
    if (s[i] === '\\' && /[\\|[\]*`/:]/.test(s[i + 1] ?? '')) { plain += s[i + 1]; i += 2; }
    else if (m = /^`([^`]+)`/.exec(rest)) { flushed(); out.push({ t: 'signs', s: m[1].replace(/\\\|/g, '|') }); i += m[0].length; }
    else if (m = /^\*\*(?=\S)(.+?)\*\*(?!\*)/.exec(rest)) { flushed(); out.push({ t: 'strong', kids: inline(m[1]) }); i += m[0].length; }
    else if (m = /^\[\[([^\]]+)\]\]/.exec(rest)) {
      flushed(); const p = m[1].split('|').map(x => x.trim()), latin = x => !!x && !/[Α-Ωα-ωά-ώ]/.test(x);
      const en = p.length > 2 ? p[2] : p.length === 2 && latin(p[1]) ? p[1] : '';
      out.push({ t: 'term', shown: p[0], lemma: p.length > 2 || p.length === 2 && !latin(p[1]) ? p[1] : p[0], en }); i += m[0].length;
    } else if (m = /^\[([^\]]*)\]\((\?[^()]+|[^()\s]+)\)/.exec(rest)) { flushed(); out.push({ t: 'link', kids: inline(m[1]), to: m[2] }); i += m[0].length; }
    else plain += s[i++];
  }
  flushed();
  return out;
}
export const words = text => inline(text).map(p => p.t === 'strong' || p.t === 'link' ? p.kids.map(k => k.s ?? k.shown ?? '').join('') : p.s ?? p.shown).join('');

export function walk(nodes, fn, inside = null) {
  for (const n of nodes ?? []) {
    fn(n, inside);
    for (const i of n.items ?? []) if (i.kids) walk(i.kids, fn, inside);
    if (n.type === 'block') { walk(n.body, fn, n); for (const f of n.fields) walk(f.nodes, fn, n); }
  }
}

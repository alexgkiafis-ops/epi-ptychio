/* A chapter as HTML: whole, readable and printable without any script. What can be tried comes alive on top of it (src/book/live). Runs while the site is built, and in Node.
   No page. The class of every piece is its name in docs/book-format.md, and what is inside it is called as the style sheet of the book calls it (book.css).

     render(chapter, { chapters, plan, named, href, solutions }) → { id, number, part, title, short, html, pieces, sections, problems, minutes, skills }
       chapters   all of the book, for the names of what a link points to            href(id, at) → the address of a chapter or of something in it ('#id/at' if not told)
       plan       [{ number, id, title }…] of what is not written yet: a link there leads to its line in the contents, href('', id)
       solutions  true: once more at the end, for a sheet of paper that nobody can press
       html       <article class="chapter" data-id="…">
       pieces     what works, as plain data for src/book/live: { 'ends-ab': { ask: 'regex', … }, 'live-3': { kind: 'automaton', … } }. The element carries data-live="…". Sentences in it are HTML already
       sections   [{ id, no, title }…] for the contents      problems   [{ id, kind: 'try' | 'problem', level, title, n, skills }…]
     numbers(chapter) → id or block → 'Σχήμα 5.2', 'Πρόβλημα 5.3', 'Δοκίμασε 5.1'
     glossary(chapters, { href }) → [{ lemma, slug, en, html, at: { chapter, id }, more: [{ chapter, id }…] }…]     every term once, in the order of the alphabet, where it is explained first
     signsOf(chapters) → [{ sign, html, chapter, id }…]            every sign of a definition, once          bare(chapters) → [{ id, … , text }…] what one can search in
     titleOf(chapter)  shortOf(chapter)  partOf(chapter)           mixed(cards) → always the same mix for the same cards */
import { maths, plain, safe } from '../ui/maths.js';
import { drawnAnswer, KINDS, specOf } from './answers.js';
import { machinesOf, termsOf } from './check.js';
import { chips, figure, moves, movesOfStack } from './figure.js';
import { brief, slug, tell as word } from './names.js';
import { field, fields, items, parts, walk, words } from './parse.js';
import { heading, PARTS } from './shell.js';
import { machine } from './strokes.js';
import { formula, html as sentence } from './text.js';

export const titleOf = c => field(c.head, 'title')?.value ?? c.id, shortOf = c => field(c.head, 'short')?.value ?? titleOf(c), partOf = c => field(c.head, 'part')?.value ?? '';
const GREEK = { try: 'Δοκίμασε', problem: 'Πρόβλημα', draw: 'Σχήμα' }, LEVEL = ['', 'ζέσταμα', 'βασικό', 'δύσκολο', 'επίπεδο εξέτασης'];
/* example and counter say nothing about truth: under a word like «ισχύει» a box that begins «4 ∉ A», or with a sentence that is about to be refuted, reads as its own opposite. */
const LABEL = { def: 'Ορισμός', example: 'Παράδειγμα', counter: 'Αντίθετα', recipe: 'Συνταγή', solved: 'Λυμένο', mistake: 'Λάθος που γίνεται', paper: 'Στο χαρτί', game: 'Στο παιχνίδι' };
const STEP = { look: 'Τι κοιτάω πρώτα', attempt: 'Τι δοκιμάζω', trouble: 'Τι πάει στραβά', write: 'Τι γράφω' };
const MONTHS = ['', 'Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
const where = (id, at) => `#${id}${at ? '/' + at : ''}`, label = (t, more = '') => `<p class="label">${t}${more}</p>`, list = f => (f?.value ?? '').split(/[\s,]+/).filter(Boolean);

/** What a chapter is worth, short enough for a stamp: «Θέμα 1α · 15 μονάδες». */
export function stampOf(exam) {
  const s = exam.replace(/\.$/, ''), m = /^(Θέμα \d[^\s,.:(]*), (\d+(?:,\d+)?(?: ως \d+)? μονάδες)/.exec(s) ?? /^(Θέμα \d[^\s,.:(]*|Θέματα \d[^.:(]{1,16}(?=\.|$))/.exec(s) ?? ([...s].length <= 26 ? [s, s] : null);
  return m && { text: m[2] ? `${m[1]} · ${m[2]}` : m[1], all: m[0] === s };
}
export function numbers(c) {
  if (c.numbers) return c.numbers;
  const out = new Map(), count = {};
  walk(c.nodes, b => { if (!GREEK[b.name] || b.name === 'draw' && !b.title && !b.id) return; count[b.name] = (count[b.name] ?? 0) + 1; const t = `${GREEK[b.name]} ${c.number}.${count[b.name]}`; out.set(b, t); if (b.id) out.set(b.id, t); });
  return c.numbers = out;
}

/** What a link without words calls a section, or a box that has no number: by its own title, and a box without one by its label. Quotation marks inside others are the small ones. */
export function titled(c, id) {
  let box = null; walk(c.nodes, n => { if (n.id === id) box ??= n; });
  const own = box && (box.name === 'def' ? box.title.split('|')[0].trim() : box.text ?? box.title), text = words(own ?? '') || LABEL[box?.name];
  return text ? `«${text.replace(/«/g, '“').replace(/»/g, '”')}»` : null;
}

export function render(c, { chapters = [c], plan = [], named, href = where, solutions = false } = {}) {
  const refs = machinesOf(c), of = numbers(c), pieces = {}, by = new Map(chapters.map(x => [x.id, x])), sections = [], problems = [], last = [];
  let count = 0;
  by.set(c.id, c);
  function to(target) {
    if (target[0] === '?') { const t = target.slice(1).trim(); return { href: href('lexiko', slug(t)), label: t }; }
    const [id, at] = target.split('#'), there = id ? by.get(id) : c;
    if (!there) { const p = plan.find(x => x.id === id); return p ? { href: href('', id), label: `κεφάλαιο ${p.number}, «${p.title}»` } : null; }
    const own = at && numbers(there).get(at), name = own ? null : at && titled(there, at), chapter = `κεφάλαιο ${there.number}, «${shortOf(there)}»`;
    return { href: href(there.id, at), label: own ?? (name ? there === c ? name : `${name}, ${chapter}` : chapter) };
  }
  const t = text => sentence(text, { to }), alive = data => { const key = `live-${++count}`; pieces[key] = data; return ` data-live="${key}"`; };

  const listed = (n, name = '') => { const tight = n.items.every(i => !i.kids.length); return `<${n.type}${name ? ` class="${name}"` : ''}${n.type === 'ol' && n.start > 1 ? ` start="${n.start}"` : ''}>${n.items.map(i => `<li>${tight ? t(i.text) : `<p>${t(i.text)}</p>${flow(i.kids)}`}</li>`).join('')}</${n.type}>`; };
  function node(n) {
    switch (n.type) {
      case 'p': return `<p>${t(n.text)}</p>`;
      case 'h3': return `<h3${n.id ? ` id="${n.id}"` : ''}>${t(n.text)}</h3>`;
      case 'formula': return `<div class="formula">${n.lines.map(l => `<span>${formula(l)}</span>`).join('')}</div>`;
      case 'ul': case 'ol': return listed(n);
      case 'table': return `<div class="table"><table>${n.head ? `<thead><tr>${n.head.map(x => `<th scope="col">${t(x)}</th>`).join('')}</tr></thead>` : ''}<tbody>${n.rows.map(r => `<tr>${r.map((x, i) => i || !n.head ? `<td>${t(x)}</td>` : `<th scope="row">${t(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      default: return block(n);
    }
  }
  /** Nodes one after the other. What holds and what does not, written next to each other, stand side by side. */
  function flow(nodes) {
    let out = '';
    for (let i = 0; i < nodes.length; i++) { const a = nodes[i], b = nodes[i + 1], two = ['example', 'counter']; if (two.includes(a.name) && two.includes(b?.name) && a.name !== b.name) { out += `<div class="pair">${node(a)}${node(b)}</div>`; i++; } else out += node(a); }
    return out;
  }
  const open = (b, more = '', name = b.name) => `<section class="${name}"${b.id ? ` id="${b.id}"` : ''}${more}>`, title = b => b.title ? `<h3>${t(b.title)}</h3>` : '';

  function block(b) {
    switch (b.name) {
      case 'draw': return figure(b, { refs, number: of.get(b) ?? '', text: t, alive });
      case 'def': {
        const [lemma, en] = b.title.split('|').map(s => s.trim()), signs = fields(b, 'signs').flatMap(f => items(f.lines));
        return `${open(b)}${label(LABEL.def)}<h3><a class="term" href="${safe(href('lexiko', slug(lemma)))}">${maths(lemma)}</a>${en ? ` <small lang="en">${safe(en)}</small>` : ''}</h3><div class="plain">${flow(b.body)}</div>${field(b, 'exam') ? `<div class="exam">${label('Στην εξέταση')}${flow(field(b, 'exam').nodes)}</div>` : ''}${signs.length ? `<dl class="signs-of">${signs.map(s => { const [sign, ...says] = parts(s.text); return `<div><dt>${t(sign)}</dt><dd>${t(says.join(' '))}</dd></div>`; }).join('')}</dl>` : ''}${chips(b, 'Μέσα', 'Έξω')}</section>`;
      }
      case 'example': case 'counter': return `${open(b)}${label(LABEL[b.name])}${b.title ? `<p class="claim">${t(b.title)}</p>` : ''}${flow(b.body)}${chips(b, 'Μέσα', 'Έξω')}</section>`;
      case 'recipe': { const e = field(b, 'example'), rest = e?.value ? e.nodes.slice(1) : e?.nodes ?? [], steps = nodes => nodes.map(n => n.type === 'ol' ? listed(n, 'steps') : node(n)).join(''); return `${open(b)}${label(LABEL.recipe)}${title(b)}${steps(b.body)}${e ? `<div class="applied">${label('Με τα ίδια βήματα')}${e.value ? `<h3>${t(e.value)}</h3>` : ''}${steps(rest)}</div>` : ''}</section>`; }
      case 'solved': return `${open(b)}${label(LABEL.solved)}${title(b)}<div class="ask">${flow(b.body)}</div><ol class="thinking">${b.fields.filter(f => STEP[f.key]).map(f => `<li class="${f.key}"><b>${STEP[f.key]}</b>${flow(f.nodes)}</li>`).join('')}</ol></section>`;
      case 'mistake': { const own = b.title ? `<p class="wrong">${t(b.title)}</p>${flow(b.body)}` : `<div class="wrong">${flow(b.body)}</div>`; return `${open(b)}${label(LABEL.mistake)}${own}${[['why', 'Γιατί γίνεται.'], ['instead', 'Το σωστό.']].filter(([k]) => field(b, k)).map(([k, s]) => { const all = field(b, k).nodes, first = all[0]?.type === 'p'; return `<div class="${k}">${first ? `<p><b>${s}</b> ${t(all[0].text)}</p>${flow(all.slice(1))}` : `<b>${s}</b>${flow(all)}`}</div>`; }).join('')}</section>`; }
      case 'paper': return `${open(b)}${label(b.title ? `${LABEL.paper}: <b>${t(b.title)}</b>` : LABEL.paper)}${flow(b.body)}</section>`;
      case 'game': return `<aside class="game waiting"${b.id ? ` id="${b.id}"` : ''} data-skills="${safe(`${b.what ?? ''} ${b.title}`.trim())}"><i class="ribbon" aria-hidden="true"></i>${label(LABEL.game)}${flow(b.body)}</aside>`;
      case 'try': case 'problem': return question(b);
      default: return '';
    }
  }

  function question(b) {
    const { spec } = specOf(b, { refs, named }), hard = b.name === 'problem', n = (of.get(b) ?? '').split(' ').pop(), hints = fields(b, 'hint'), solution = field(b, 'solution'), why = field(b, 'why');
    const marks = fields(b, 'corrector').flatMap(f => items([...f.value ? [{ text: f.value, line: f.line }] : [], ...f.lines])).map(i => parts(i.text)), sum = marks.reduce((s, p) => s + (p.length > 1 ? parseFloat(p[0].replace(',', '.')) || 0 : 0), 0);
    if (spec?.options) { spec.options = mixed(spec.options); spec.right = [spec.options.flatMap((o, i) => o.ok ? [i] : [])]; }
    if (spec?.reasons) { spec.reasons = mixed(spec.reasons); for (const r of spec.right) r.why = spec.reasons.findIndex(x => x.ok); }
    if (b.id) { problems.push({ id: b.id, kind: b.name, level: b.level ?? 0, title: words(b.title), n, skills: list(field(b, 'skills')) }); if (spec) pieces[b.id] = sent(spec, b, t); }
    const given = spec ? shown(spec, t) : '', like = field(b, 'like')?.value, [, year, month, q] = /^(\d{4})-(\d\d)\S*\s*(.*)$/.exec(like ?? '') ?? [];
    const answer = `${given}${why ? flow(why.nodes) : ''}${solution ? flow(solution.nodes) : ''}`;
    const corrector = marks.length ? `<div class="corrector">${label('Τι θέλει να δει ο διορθωτής')}${marks.map(p => `<label class="point"><input type="checkbox"><i class="box"></i><span>${t(p.at(-1))}</span>${p.length > 1 ? `<span class="worth">${safe(p[0])}</span>` : ''}</label>`).join('')}${sum ? `<p class="sum">Είχες <output>0</output> από ${String(sum).replace('.', ',')}</p>` : ''}</div>` : '';
    if (solutions && (hard || answer)) last.push(`<article><h3>${hard ? 'Πρόβλημα' : 'Δοκίμασε'} ${n}${b.title ? `. ${t(b.title)}` : ''}</h3>${hints.length ? `<ul class="hint-list">${hints.map(h => `<li>${h.nodes.map(x => x.text ? t(x.text) : flow([x])).join(' ')}</li>`).join('')}</ul>` : ''}${answer}${corrector}</article>`);
    const top = hard ? `<header>${label(`Πρόβλημα <b>${n}</b>`)}<span class="level"><i></i><i></i><i></i><i></i><span>${LEVEL[b.level]}</span></span>${year ? `<span class="from">σαν το ${q ? safe(q) : 'θέμα'} του ${MONTHS[+month]} ${year}</span>` : ''}<span class="done">λυμένο</span></header>` : label(`Δοκίμασε <b>${n}</b>`);
    return `${open(b, ` data-ask="${spec?.ask ?? ''}"${hard ? ` data-level="${b.level}"` : ''}${spec && b.id ? ` data-live="${b.id}"` : ''}`)}${top}${title(b)}<div class="ask">${flow(b.body)}</div><form class="answer${asks(spec) ? ' keep' : ''}">${spec ? still(spec, t) : ''}</form>${
      hints.length ? `<div class="hints">${hints.map((h, i) => `<details class="hint"><summary>${hints.length > 1 ? `Υπόδειξη ${i + 1}` : 'Υπόδειξη'}${hints.length > 1 && i < hints.length - 1 ? ` <small>από ${hints.length}</small>` : ''}</summary><div>${flow(h.nodes)}</div></details>`).join('')}</div>` : ''}<details class="solution"><summary>${hard ? 'Η λύση' : 'Η απάντηση'}</summary>${answer}${corrector}</details></section>`;
  }

  /* ----- the chapter ----- */
  const lead = c.nodes.findIndex(n => n.type === 'h2'), first = lead < 0 ? c.nodes : c.nodes.slice(0, lead), secs = [];
  for (const n of lead < 0 ? [] : c.nodes.slice(lead)) if (n.type === 'h2') { secs.push({ h: n, no: `${c.number}.${secs.length + 1}`, nodes: [] }); sections.push({ id: n.id, no: secs.at(-1).no, title: words(n.text) }); } else secs.at(-1).nodes.push(n);
  const body = flow(first) + secs.map(s => `<section${s.h.id ? ` id="${s.h.id}"` : ''}><h2><span class="no">${s.no}</span>${t(s.h.text)}</h2>${flow(s.nodes)}</section>`).join('');
  const h = c.head, after = field(h, 'after')?.nodes?.find(n => n.items), needs = list(field(h, 'needs')).map(id => to(id)).filter(Boolean), minutes = field(h, 'minutes')?.value, exam = field(h, 'exam')?.value, stamp = exam && stampOf(exam), about = PARTS.find(p => p[0] === partOf(c))?.[1];
  const facts = [stamp && `<span class="worth-stamp">${maths(stamp.text)}</span>`, exam && !stamp?.all && `<span>Στην εξέταση: ${t(exam)}</span>`, minutes && `<span>Διάβασμα: περίπου ${safe(minutes)} λεπτά</span>`, needs.length && `<span>Πριν από αυτό: ${needs.map(x => `<a href="${safe(x.href)}">${maths(x.label)}</a>`).join(', ')}</span>`].filter(Boolean);
  const top = `<header class="head"><p class="part"><b>${maths(partOf(c))}</b>${about ? ` ${about}` : ''}</p><span class="number">${c.number}</span><h1>${t(titleOf(c))}</h1>${field(h, 'lead') ? `<div class="lead">${flow(field(h, 'lead').nodes)}</div>` : ''}${after ? `<div class="after"><h2>Μετά από αυτό μπορείς</h2>${listed(after)}</div>` : ''}${facts.length ? `<div class="facts">${facts.join('')}</div>` : ''}</header>`;
  const inside = sections.length ? `<nav class="sections" aria-label="Σε αυτό το κεφάλαιο"><p>Σε αυτό το κεφάλαιο</p><ol>${sections.map(s => `<li><a href="${safe(href(c.id, s.id))}" data-at="${s.id}"><span class="no">${s.no}</span><span class="name">${heading(s.title)}</span></a></li>`).join('')}</ol></nav>` : '';
  return {
    id: c.id, number: c.number, part: partOf(c), title: titleOf(c), short: shortOf(c), minutes: +minutes || null, pieces, sections, problems, skills: list(field(h, 'skills')),
    html: `<article class="chapter" data-id="${c.id}">${top}${inside}${body}${last.length ? `<section class="solutions"><h2>Λύσεις</h2>${last.join('')}</section>` : ''}</article>`
  };
}

/* ---------- What is asked, before any script ---------- */
/** Kinds where the reader has something in front of him: it is printed too. */
const asks = spec => !!spec && (['choice', 'order', 'blanks', 'sort', 'missing'].includes(spec.ask) || !!spec.reasons);
const BY_HAND = { word: 'Γράψε τη λέξη.', words: 'Γράψε τις λέξεις.', number: 'Γράψε τον αριθμό.', regex: 'Γράψε την έκφραση.', grammar: 'Γράψε τους κανόνες.', automaton: 'Σχεδίασε το αυτόματο.', pushdown: 'Γράψε τις κινήσεις.', derivation: 'Γράψε την παραγωγή.', path: 'Γράψε τις καταστάσεις με τη σειρά.', pump: 'Γράψε την απάντηση.', yesno: 'Γράψε ναι ή όχι.', truth: 'Γράψε Σωστό ή Λάθος.', paper: 'Γράψε τη λύση στο χαρτί. Μετά άνοιξέ την εδώ και βάλε ✓ σε ό,τι είχες.' };
function still(spec, t) {
  const option = x => `<span class="option"><i></i><span>${t(x.text)}</span></span>`;
  if (spec.ask === 'choice') return `<div class="options${brief(spec.options) ? ' short' : ''}">${spec.options.map(option).join('')}</div>`;
  if (spec.reasons) return `<div class="options">${spec.reasons.map(option).join('')}</div>`;
  if (spec.ask === 'order') return `<ol class="order">${mixed([...spec.steps, ...spec.cards]).map(s => `<li><span>${t(s.text)}</span></li>`).join('')}</ol>`;
  if (spec.ask === 'blanks') return `<div class="blanks">${gaps(spec, t, (h, i) => `<span class="hole"><b>${i + 1}</b></span>`)}</div><ol class="choices">${spec.holes.map(h => `<li>${mixed(h).map(o => t(o.text)).join(' <i>ή</i> ')}</li>`).join('')}</ol>`;
  if (spec.ask === 'sort') return `<ul class="things">${spec.items.map(s => `<li>${t(s.text)}</li>`).join('')}</ul><p class="boxes">${spec.boxes.map(x => `<span>${t(x)}</span>`).join(' ή ')}</p>`;
  if (spec.ask === 'missing' && spec.given) return `<div class="stage">${machine({ machine: spec.given, names: spec.names, notes: spec.notes, seats: spec.seats, missing: spec.holes })}</div>`;
  return `<p class="by-hand">${BY_HAND[spec.ask] ?? ''}</p>`;
}
const HOLE = /(?<!\\)\[([^\[\]]+)\]/;
export function gaps(spec, t, how) { let i = 0; return spec.lines.map(l => `<p>${l.split(HOLE).map((s, k) => k % 2 ? how(spec.holes[i], i++) : s ? t(s) : '').join('')}</p>`).join(''); }

/** The answer as it is shown: on paper, and to whoever opens it. */
function shown(spec, t) {
  const a = spec.right?.[0], sign = x => `<div class="formula">${String(x ?? '').split('\n').map(l => `<span>${formula(l.trim())}</span>`).join('')}</div>`;
  switch (spec.ask) {
    case 'word': return a === undefined ? '' : `<p>${spec.language ? 'Για παράδειγμα' : 'Η λέξη'} ${maths(word(a))}.</p>`;
    case 'words': return a === undefined ? '' : `<p>${a.length ? maths(a.map(word).join(', ')) : 'Καμία: ∅'}</p>`;
    case 'yesno': case 'truth': return `<p><strong>${spec.ask === 'yesno' ? a?.says ? 'Ναι.' : 'Όχι.' : a?.says ? 'Σωστό.' : 'Λάθος.'}</strong>${spec.reasons ? ` ${t(spec.reasons.find(r => r.ok)?.text ?? '')}` : ''}</p>`;
    case 'choice': return `<ul>${spec.options.filter(o => o.ok).map(o => `<li>${t(o.text)}${o.why ? `. ${t(o.why)}` : ''}</li>`).join('')}</ul>`;
    case 'number': return `<p>${safe(String(a ?? '').replace('.', ','))}</p>`;
    case 'regex': case 'grammar': return sign(a);
    case 'automaton': return a ? `<figure class="draw" data-kind="automaton"><div class="stage">${machine(drawnAnswer(spec))}</div><div class="stage">${moves(a, spec.look?.names)}</div></figure>` : '';
    case 'missing': return a ? `<figure class="draw" data-kind="automaton"><div class="stage">${machine(drawnAnswer(spec))}</div></figure>` : '';
    case 'pushdown': return a ? `<figure class="draw" data-kind="pushdown"><div class="stage">${movesOfStack(drawnAnswer(spec))}</div></figure>` : '';
    case 'derivation': return `<p class="derivation">${(a ?? []).map((f, i) => `<span>${i ? '⇒\u00a0' : ''}${maths(word(f))}</span>`).join('')}</p>`;
    case 'path': return `<p>${maths((a ?? []).map(q => q.replace(/([A-Za-z])(\d+)/, '$1_$2')).join(', '))}</p>`;
    case 'pump': return a === undefined ? '' : `<p>${spec.job === 'word' ? `Για παράδειγμα ${maths(a.word)}.` : spec.job === 'i' ? `Για παράδειγμα i = ${a.i}.` : maths(`${(a.cut.length === 3 ? ['x', 'y', 'z'] : ['u', 'v', 'x', 'y', 'z']).map((n, i) => `${n} = ${word(a.cut[i])}`).join(', ')}.`)}</p>`;
    case 'order': return `<ol>${spec.steps.map(s => `<li>${t(s.text)}</li>`).join('')}</ol>`;
    case 'blanks': return gaps(spec, t, h => `<strong>${t(h[0].text)}</strong>`);
    case 'sort': return `<ul>${spec.items.map(i => `<li>${t(i.text)}: <strong>${t(spec.boxes[i.box] ?? '')}</strong>. ${t(i.why)}</li>`).join('')}</ul>`;
    default: return '';
  }
}

/** Always the same mix for the same cards, and never the order in which they were written. */
export function mixed(list) {
  const hash = (text, seed) => { let h = 2166136261 ^ seed * 7919; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h ^ h >>> 15) >>> 0; };
  for (let seed = 1; ; seed++) { const out = [...list].sort((a, b) => hash(a.text, seed) - hash(b.text, seed)), at = out.map(x => list.indexOf(x)); if (seed > 60 || list.length < 3 && (seed > 2 || at[0]) || at[0] !== 0 && !at.some((n, i) => at[i + 1] === n + 1 && at[i + 2] === n + 2)) return out; }
}

/** A question on its way to the page: its sentences are HTML by now, and what only the checker needs stays behind. */
function sent(spec, b, t) {
  const { lines_, exact, look, ...s } = structuredClone(spec), say = ({ line, ...o }) => ({ ...o, html: t(o.text), ...o.why && { why: t(o.why) } });
  for (const k of ['options', 'reasons', 'steps', 'cards', 'items']) if (s[k]) s[k] = s[k].map(say);
  if (s.ask === 'blanks') { s.html = gaps(s, t, (h, i) => `<span class="hole" data-hole="${i}"></span>`); s.holes = s.holes.map(h => h.map(say)); delete s.lines; }
  if (s.boxes) s.boxHtml = s.boxes.map(x => t(x));
  s.wrong = (s.wrong ?? []).filter(w => w.why).map(w => ({ answer: w.answer, why: t(w.why) }));
  if (field(b, 'why')) s.because = field(b, 'why').nodes.map(n => n.type === 'p' ? `<p>${t(n.text)}</p>` : '').join('');
  s.skills = list(field(b, 'skills')); s.of = b.name; if (b.level) s.level = b.level;
  /* How many circles he may draw: three more than are needed, eight at most, and never fewer than the author has drawn himself. */
  if (s.ask === 'automaton') { const own = Math.max(1, ...(s.right ?? []).map(m => m.states.length)); s.room = Math.max(own, Math.min(8, (s.states ?? own) + 3)); }
  /* The right answers stay out of the page where the code can judge without them. */
  if (KINDS[s.ask].tests) delete s.right;
  return JSON.parse(JSON.stringify(s));
}

/* ---------- The words of the book ---------- */
const sorted = chapters => [...chapters].sort((a, b) => a.number - b.number);
export function glossary(chapters) {
  const all = new Map();
  for (const c of sorted(chapters)) for (const x of termsOf(c)) {
    const key = slug(x.lemma), here = { chapter: c.id, id: x.at }, old = all.get(key), says = () => sentence(x.says).replace(/<span class="term">(.*?)<\/span>/g, '<strong>$1</strong>');
    if (!old) all.set(key, { lemma: x.lemma, slug: key, en: x.en, html: says(), at: here, def: x.def, more: [] });
    else { if (x.en && !old.en) old.en = x.en; if (x.def && !old.def && old.at.chapter === c.id) Object.assign(old, { html: says(), at: here, def: true }); else if (old.at.chapter !== c.id && !old.more.some(m => m.chapter === c.id)) old.more.push(here); }
  }
  return [...all.values()].sort((a, b) => a.slug.localeCompare(b.slug, 'el')).map(({ def, ...x }) => x);
}
export function signsOf(chapters) {
  const all = new Map();
  for (const c of sorted(chapters)) walk(c.nodes, n => { if (n.name === 'def') for (const s of fields(n, 'signs').flatMap(f => items(f.lines))) { const [sign, says = ''] = parts(s.text); if (!all.has(sign)) all.set(sign, { sign, html: sentence(says), chapter: c.id, id: n.id }); } });
  return [...all.values()];
}
export { plain, slug };

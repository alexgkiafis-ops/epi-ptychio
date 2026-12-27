/* The sheet of the exam on the screen: four pages, everything can be changed until it is handed in, no notes and no help. data-closed gives the menu her own reason. The same paper as src/ui/exam.css, with
   the same manners as src/ui/answer.js: W A S D or the arrows choose, E presses, mouse and finger press the thing itself. 1 to 4 are the pages, X takes the last tile
   back, Q stands up. What is written: write.js. What it is worth: mark.js.

     createSheet(game, paper, { kept, result, clock, changed, leave, read, note }) → { element, goal, blank, remove() }
       kept        what is written, changed in place          changed()   after every change, to keep it
       clock()     seconds on this sheet                      leave()     Q, or the button: he stands up, or folds the read sheet
       result      what mark() gave: then the sheet is read, corrected in red, one part with each E, and at the end the box with the points. Nothing can be changed
       note        a line for the box at the end, like 'Αν έγραφες μόνο ΔΕΝ ΓΝΩΡΙΖΩ, θα έπαιρνες 5 μονάδες.' (a list)       read(step)   a new page of the correction
       blank       is nothing white left?                     goal        what the goal line has to say
     No scene is needed, but the pigeon stands still while it is open. Call remove() in the stop() of the place too. */
import { CLOSED } from '../lines.js';
import '../../../../ui/exam.css';
import './sheet.css';
import { createDrawing } from '../../../../ui/drawing.js';
import { maths } from '../../../../ui/marking.js';
import { partsOf } from './list.js';
import { num, PASS } from './mark.js';
import { where } from './where.js';
import { act, cardOf, choices, CIRCLES, filled, ROWS, shelf, signsOf, stampOf, tiles, touched, waiting } from './write.js';

const GUARD = 350;   /* ms: no press counts in the first moment */
const STEPS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const time = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const sign = c => c === '' ? 'ε' : c;
/* Where the circles stand: the first on the left, then two and two, one above and one below. So a new one never moves the others. */
const seat = i => i === 0 ? { x: 0, y: 0, loop: 0 } : { x: Math.ceil(i / 2) * 6.6, y: i % 2 ? -3.7 : 3.7, loop: i % 2 ? 0 : 180 };
const picture = (m, only, places = null) => {
  const spot = q => places?.[q] ? { x: places[q][0], y: places[q][1], loop: places[q][2] ?? 0 } : seat(+q.slice(2));
  const d = createDrawing({ alphabet: ['a', 'b', 'ε'], states: m.states.map(q => ({ id: q, name: q, ...spot(q) })), ...only && { may: m.moves.map(t => [t[0], t[2]]) } });
  d.set({ start: m.start, finals: m.finals, moves: m.moves.map(([a, u, b]) => [a, sign(u), b]) }); return d;
};

export function createSheet(game, paper, { kept, result = null, clock = () => 0, changed = () => {}, leave = () => {}, read = () => {}, note = [] }) {
  const root = document.getElementById('ui'), parts = partsOf(paper), born = performance.now(), touch = () => root.dataset.hands === 'touch';
  const element = document.createElement('section'); element.className = 'exam-sheet hall-sheet'; element.dataset.mode = result ? 'read' : 'write'; element.setAttribute('role', 'group'); element.setAttribute('aria-label', `Φύλλο ${paper.of}`);
  element.innerHTML = `<i class="crease"></i><header><b>${paper.name}</b><nav></nav><div class="which part"></div><span class="clock"></span><span class="out"></span></header><div class="page"></div>`;
  const $ = q => element.querySelector(q), page = $('.page'), nav = $('nav');
  /* view: what only the screen knows. at: which part. pick: the circle in hand, letter: the arrow that waits for its end. row, spot: where the next tile goes. gap: the hole that is open */
  const view = { at: result ? 0 : Math.max(0, parts.findIndex(p => waiting(paper, kept, +p.id[0]))), use: null, pick: null, letter: null, row: 'S', spot: {}, gap: null };
  let doing = new Map(), at = null, gone = false, drawing = null, drawn = '', scrolls = {}, told = '';

  /* ---------- Little pieces of page ---------- */
  const b = (key, html, fn, cls = '', off = false) => { doing.set(key, fn); return `<button type="button" tabindex="-1" class="${cls}" data-do="${key}"${off ? ' disabled' : ''}>${html}</button>`; };
  const p = (text, cls = '') => text ? `<p${cls ? ` class="${cls}"` : ''}>${maths(text)}</p>` : '';
  const change = (id, ...how) => { const ok = act(paper, kept, id, ...how); game.sound(ok ? 'note' : 'locked', { gain: ok ? .4 : .3 }); if (ok) changed(); return ok; };
  const tile = t => `<b>${t === '|' ? '|' : maths(t)}</b>`;
  const questionOf = part => paper.questions.find(q => q.parts.includes(part));

  /* ---------- Writing ---------- */
  const verdict = x => `<div class="verdict">${x.options.map((o, i) => b(`${x.id}:${i}`, `<i class="box">${kept[x.id] === i ? '✕' : ''}</i>${o}`, () => change(x.id, 'say', i), kept[x.id] === i ? 'on' : '')).join('')}</div>`;

  function strip(x, row, list, put, cut) {
    const spot = Math.min(view.spot[row] ?? list.length, list.length), here = view.row === row, caret = here ? '<i class="caret"></i>' : '';
    return `<div class="strip${here ? " nowrow" : ""}">${b(`${row}:row`, row === 'regex' ? maths('L =') : `${maths(row)} →`, () => { view.row = row; view.spot[row] = 0; }, 'name')}<span class="tiles">${list.map((t, i) => (i === spot ? caret : '') + b(`${row}:${i}`, tile(t), () => { view.row = row; view.spot[row] = i + 1; }, 'set')).join('')}${spot === list.length ? caret : ''}</span></div>`;
  }
  const spotOf = (row, list) => Math.min(view.spot[row] ?? list.length, list.length);
  const rack = (x, row, list, extra) => `<div class="rack">${tiles[x.kind](x).map(t => b(`tile:${t}`, tile(t), () => { const n = spotOf(row, list); if (change(x.id, 'tile', ...extra, n, t)) view.spot[row] = n + 1; }, 'tile')).join('')}
    ${b('untile', '<kbd>X</kbd>Σβήσε', () => { const n = spotOf(row, list); if (n && change(x.id, 'untile', ...extra, n - 1)) view.spot[row] = n - 1; }, 'quiet', !list.length)}</div>`;

  const WAYS = {
    language(x) {
      const k = kept[x.id], m = k.machine; view.use ??= k.regex.length && !m.states.length ? 'regex' : 'machine';
      const which = `<div class="which">${b('use:machine', 'Αυτόματο', () => { view.use = 'machine'; }, view.use === 'machine' ? 'on' : '')}${b('use:regex', 'Κανονική έκφραση', () => { view.use = 'regex'; view.row = 'regex'; }, view.use === 'regex' ? 'on' : '')}</div>`;
      if (view.use === 'regex') { view.row = 'regex'; return { tools: `${which}${p('Πάτα πλακίδια για να γράψεις την έκφραση. Φτάνει η έκφραση ή το αυτόματο, όχι και τα δύο.', 'how')}${rack(x, 'regex', k.regex, [])}`, mine: strip(x, 'regex', k.regex) }; }
      if (!m.states.includes(view.pick)) view.pick = view.letter = null;
      const q = view.pick, name = q && maths(q), how = view.letter !== null ? `Πάτα τον κύκλο όπου πάει το βέλος ${sign(view.letter)} από τον ${q}. Μπορεί να είναι και ο ίδιος.` : q ? `Διάλεξε τι θα κάνεις με τον κύκλο ${q}.` : m.states.length ? 'Πάτα έναν κύκλο για να του βάλεις βέλη, το σημάδι > ή διπλό κύκλο.' : 'Βάλε έναν κύκλο για κάθε κατάσταση. Μετά πάτα έναν κύκλο για να του βάλεις βέλη.';
      const arrow = u => b(`arrow:${u}`, `Βέλος με <b>${sign(u)}</b>`, () => { view.letter = view.letter === u ? null : u; }, view.letter === u ? 'on' : '');
      return {
        tools: `${which}${p(how, 'how')}<div class="rack">${b('circle', `Βάλε κύκλο`, () => { if (change(x.id, 'circle')) view.pick = view.letter = null; }, '', m.states.length >= CIRCLES)}</div>
          ${q ? `<div class="rack for"><span>Κύκλος ${name}</span>${[...x.alphabet, ''].map(arrow).join('')}${b('start', 'Αρχική <b>&gt;</b>', () => change(x.id, 'start', q), m.start === q ? 'on' : '')}${b('final', 'Διπλός κύκλος', () => change(x.id, 'final', q), m.finals.includes(q) ? 'on' : '')}${b('uncircle', 'Σβήσε τον κύκλο', () => { change(x.id, 'uncircle', q); view.pick = view.letter = null; }, 'quiet')}</div>
          ${m.moves.some(t => t[0] === q) ? `<div class="rack for"><span>Σβήσε βέλος</span>${m.moves.filter(t => t[0] === q).map(([a, u, c]) => b(`gone:${a}:${u}:${c}`, `<span>${name} <b>${sign(u)}</b> → ${maths(c)}</span>`, () => change(x.id, 'arrow', a, u, c), 'quiet')).join('')}</div>` : ''}` : ''}`,
        mine: `<div class="plan">${m.states.length ? '' : '<p class="empty">Το αυτόματό σου θα φαίνεται εδώ.</p>'}</div>`,
        after() {
          if (!m.states.length) return;
          const plan = $('.plan'), key = m.states.join();
          if (!drawing || drawn !== key) { drawing?.remove(); drawing = picture(m); drawn = key; } else drawing.set({ start: m.start, finals: m.finals, moves: m.moves.map(([a, u, c]) => [a, sign(u), c]) });
          plan.append(drawing.el); drawing.light(q ? { states: [q], arrows: [] } : null);
          const { x: X, y: Y, w, h } = drawing.box, frame = document.createElement('div'); frame.className = 'over'; frame.style.setProperty('--shape', w / h); frame.style.aspectRatio = `${w} / ${h}`;
          frame.innerHTML = m.states.map(s => { const c = seat(+s.slice(2)); return b(`q:${s}`, `<span class="unseen">Κύκλος ${s}</span>`, () => {
            if (view.letter !== null) { change(x.id, 'arrow', view.pick, view.letter, s); view.letter = null; } else view.pick = view.pick === s ? null : s;
          }, `spot${view.pick === s ? ' on' : ''}${view.letter !== null ? ' wants' : ''}`).replace('<button ', `<button style="left:${(c.x - 1.9 - X) / w * 100}%;top:${(c.y - 1.9 - Y) / h * 100}%;width:${3.8 / w * 100}%;height:${3.8 / h * 100}%" `); }).join('');
          plan.append(frame);
        }
      };
    },
    grammar(x) {
      const k = kept[x.id]; if (!ROWS.includes(view.row)) view.row = 'S';
      return { tools: `${p('Γράψε κανόνες για το S με πλακίδια. Τα A και B τα χρησιμοποιείς μόνο αν τα χρειάζεσαι.', 'how')}${p('Το σημάδι | χωρίζει δύο κανόνες, όπως στο S → aS | ε. Διάλεξε γραμμή πατώντας το γράμμα της.', 'how')}${rack(x, view.row, k[view.row], [view.row])}${p('Εδώ απαντάς με γραμματική. Στην εξέταση δεκτό είναι και το αυτόματο στοίβας.', 'small')}`, mine: ROWS.map(a => strip(x, a, k[a])).join('') };
    },
    proof(x) {
      const k = kept[x.id], n = x.steps.length, on = new Set(k.map(c => c.id)), full = k.length >= n;
      const text = (card, gap, fill) => maths(card.text).replace('[hole]', () => fill ?? (gap == null ? '<u class="hole">κενό</u>' : `<u class="hole full">${maths(card.hole.choices[gap].text)}</u>`));
      const lines = k.map(({ id, gap }, i) => {
        const card = cardOf(x, id), open = card.hole && (gap == null || view.gap === id);
        return `<li><p>${text(card, gap)}</p>${open ? `<div class="gaps"><span>${maths(card.hole.ask)}</span>${choices(x, card, kept.mix).map(c => b(`gap:${id}:${c.n}`, maths(c.text), () => { change(x.id, 'fill', id, c.n); view.gap = null; }, gap === c.n ? 'on' : '')).join('')}</div>` : ''}
          <span class="moves">${card.hole && !open ? b(`open:${id}`, 'Άλλαξε το κενό', () => { view.gap = id; }, 'quiet') : ''}${b(`up:${id}`, '↑', () => change(x.id, 'up', id), 'quiet', i === 0)}${b(`down:${id}`, '↓', () => change(x.id, 'down', id), 'quiet', i === k.length - 1)}${b(`drop:${id}`, 'Βγάλε', () => change(x.id, 'drop', id), 'quiet')}</span></li>`;
      }).join('');
      return { mine: `<h4>Η απόδειξή σου: ${k.length} από ${n} γραμμές</h4><ol class="lines">${lines}${full ? '' : `<li class="slot">${k.length ? 'Η επόμενη γραμμή μπαίνει εδώ.' : 'Η πρώτη γραμμή μπαίνει εδώ.'}</li>`}</ol>`,
        tools: `${p(full ? 'Έβαλες όσες γραμμές χωράνε. Για να βάλεις άλλη, βγάλε πρώτα μία.' : `Γράψε την απόδειξη: πάτα τις προτάσεις με τη σωστή σειρά. Χρειάζονται ${n}, και κάποιες εδώ δεν ανήκουν σε αυτήν.`, 'how')}<div class="offers">${shelf(x, kept.mix).filter(c => !on.has(c.id)).map(c => b(`put:${c.id}`, `<span>${text(c, null)}</span>`, () => change(x.id, 'put', c.id), 'card', full)).join('')}</div>` };
    },
    truth(x) {
      const k = kept[x.id], said = Object.values(k), yes = said.filter(Boolean).length;
      return { wide: `<p class="how">Έγραψες ${yes} Σ και ${said.length - yes} Λ.</p><ol class="truths">${x.items.map(i => `<li><b>(${i.id})</b><p>${maths(i.text)}</p><span>${[true, false].map(v => b(`${i.id}:${v}`, v ? 'Σ' : 'Λ', () => change(x.id, 'say', i.id, v), k[i.id] === v ? 'on' : '')).join('')}</span></li>`).join('')}</ol>` };
    }
  };

  function writing(part) {
    const q = questionOf(part), id = stampOf(q.n), stamped = !!kept[id], v = part.pieces.find(x => x.kind === 'verdict'), main = part.pieces.find(x => x !== v), w = stamped ? { mine: '' } : WAYS[main.kind](main);
    const print = part.print.map(t => p(t)).join(''), white = q.parts.every(y => y.pieces.every(x => !touched(x, kept)));
    const stamp = q.stamp ? `<div class="none">${b(id, stamped ? 'Βγάλε το «ΔΕΝ ΓΝΩΡΙΖΩ»' : 'Γράψε μόνο «ΔΕΝ ΓΝΩΡΙΖΩ»', () => change(id, 'say'), 'quiet', !stamped && !white)}${!stamped && !white ? p('Για να το γράψεις, το θέμα πρέπει να είναι λευκό.', 'small') : ''}</div>` : '';
    const html = w.wide ? `<div class="all"><div class="print">${print}</div>${w.wide}</div>` : `<div class="asked-side"><div class="print">${print}</div>${stamped ? '' : `<h4>Η απάντησή σου</h4>${verdict(v)}${w.tools}`}${stamp}</div><div class="mine">${stamped ? '<p class="dont">ΔΕΝ ΓΝΩΡΙΖΩ</p>' : w.mine}</div>`;
    return [html, w.after];
  }

  /* ---------- The same, corrected ---------- */
  const NAMES = { verdict: 'Απάντηση', language: 'Αυτόματο ή έκφραση', grammar: 'Γραμματική', proof: 'Απόδειξη' };
  const red = (m, extra = '') => `<div class="red${m.got === m.of ? ' good' : ''}"><b>${NAMES[m.kind]}: ${num(m.got)} από ${num(m.of)}</b>${m.says.map(t => p(t)).join('')}${extra}</div>`;
  const rowsOf = r => ROWS.filter(a => r[a]?.length).map(a => `<p class="rule">${maths(a)} → ${maths((Array.isArray(r[a]) ? r[a] : signsOf(r[a])).join('').replaceAll('|', ' | '))}</p>`).join('');
  const pencil = skill => { const w = where(skill); return w ? `<p class="pencil">Μαθαίνεται εδώ: ${maths(w.text)}</p>` : ''; };
  const proofLine = s => maths(s.text).replace('[hole]', () => `<u class="hole full">${maths(s.hole.choices.find(c => c.ok).text)}</u>`);
  const DONE = {
    language(x, m) {
      const k = kept[x.id], full = m.got === m.of;
      return { mine: `${k.machine.states.length ? '<div class="plan small" data-plan="his"></div>' : ''}${k.regex.length ? `<p class="rule">${maths(k.regex.join('').replaceAll('∪', ' ∪ '))}</p>` : ''}`, ours: `<div class="plan small" data-plan="ours"></div><p class="rule">${maths(x.regex)}</p>${full ? '' : pencil(m.skill)}`, reason: x.reason,
        after() { for (const [name, y, at] of [['his', k.machine], ['ours', x.machine, x.places]]) { const e = $(`[data-plan=${name}]`); if (e) e.append(picture(y, true, at).el); } } };
    },
    grammar: (x, m) => ({ mine: rowsOf(kept[x.id]), ours: `${rowsOf(x.model)}${m.got === m.of ? '' : pencil(m.skill)}`, reason: x.reason }),
    proof: (x, m) => ({ mine: `<ol class="lines">${(m.rows ?? []).map((r, i) => { const c = cardOf(x, r.id), g = kept[x.id][i].gap; return `<li class="${r.ok ? 'ok' : 'bad'}"><p>${maths(c.text).replace('[hole]', () => `<u class="hole full">${g == null ? 'κενό' : maths(c.hole.choices[g].text)}</u>`)}</p>${r.says ? `<p class="because">${maths(r.says)}</p>` : ''}</li>`; }).join('')}</ol>`,
      ours: `<ol class="lines ours">${x.steps.map(s => `<li class="${m.gone?.includes(s.id) ? 'gone' : ''}"><p>${proofLine(s)}</p></li>`).join('')}</ol>${m.got === m.of ? '' : (m.missed?.length ? m.missed : [m.skill]).map(pencil).join('')}`, reason: null })
  };
  function corrected(part) {
    const r = result.parts[parts.indexOf(part)], print = `<div class="print">${part.print.map(t => p(t)).join('')}</div>`, points = `<p class="points">${num(r.got)}<small> από ${r.of}</small></p>`;
    if (r.stamped) { const main = part.pieces.at(-1); return [`<div class="asked-side">${print}${points}<p class="dont">ΔΕΝ ΓΝΩΡΙΖΩ</p>${pencil(main.skill)}</div><div class="mine"><h4>Σωστή απάντηση</h4>${p(part.pieces[0].says)}<ol class="lines ours">${main.steps.map(s => `<li><p>${proofLine(s)}</p></li>`).join('')}</ol></div>`]; }
    if (part.pieces[0].kind === 'truth') {
      const x = part.pieces[0], m = r.pieces[0];
      return [`<div class="all">${points}${m.says.map(t => p(t, 'sum')).join('')}${m.got === 0 && m.says[1] ? p('Χωρίς τον κανόνα θα έπαιρνες ' + num(m.rows.filter(y => y.ok).length * 2.5) + '.', 'because') : ''}<ol class="truths">${x.items.map((i, n) => { const y = m.rows[n]; return `<li class="${y.ok ? 'ok' : 'bad'}"><b>(${i.id})</b><div><p>${maths(i.text)}</p><p class="because">${y.ok ? '' : `Σωστή απάντηση: ${i.truth ? 'Σ' : 'Λ'}. `}${maths(i.why)}</p>${y.ok ? '' : pencil(i.skill)}</div><span><b class="${y.ok ? 'on' : 'off'}">${y.said === null ? '–' : y.said ? 'Σ' : 'Λ'}</b></span></li>`; }).join('')}</ol></div>`];
    }
    const [v, main] = part.pieces, [mv, mm] = r.pieces, w = DONE[main.kind](main, mm);
    return [`<div class="asked-side">${print}${points}<div class="verdict">${v.options.map((o, i) => `<span class="${kept[v.id] === i ? 'on' : ''}"><i class="box">${kept[v.id] === i ? '✕' : ''}</i>${o}</span>`).join('')}</div>${red(mv)}${red(mm)}${mm.blank ? '' : `<h4>Τι έγραψες</h4>${w.mine}`}</div>
      <div class="mine"><h4>Σωστή απάντηση</h4>${p(v.says)}${w.ours}${w.reason ? `<h4>Η αιτιολόγηση, όπως γράφεται στην εξέταση</h4>${w.reason.map(t => p(t)).join('')}${p('Εδώ δεν τη ζητήσαμε, άρα δεν έκοψε μονάδες.', 'small')}` : ''}</div>`, w.after];
  }
  const total = () => `<div class="all total"><p class="points">${num(result.points)}<small> από 100</small></p><p class="pass">Η βάση είναι ${PASS}. ${result.pass ? 'Αυτό το φύλλο το περνάς.' : `Σου λείπουν ${num(PASS - result.points)} μονάδες.`}</p>
    <ul class="sums">${result.parts.map(r => `<li><b>${r.label}</b><span>${num(r.got)} από ${r.of}</span></li>`).join('')}</ul>
    ${result.lost.length ? `<h4>Εδώ έχασες τις περισσότερες</h4><ul class="losses">${result.lost.map(l => `<li><b>Θέμα ${l.label}: ${num(l.points)} ${l.points === 1 ? 'μονάδα' : 'μονάδες'}</b>${pencil(l.skill)}</li>`).join('')}</ul>` : p('Δεν έχασες καμία μονάδα.')}
    ${note.map(t => p(t)).join('')}${p('Τα τέσσερα θέματα των 25 μονάδων και η βάση είναι του μαθήματος. Πώς μοιράζονται οι μονάδες μέσα σε κάθε θέμα είναι δική μας εκτίμηση.', 'small')}</div>`;

  /* ---------- The page ---------- */
  function turn(n) { scrolls = {}; view.at = n; view.pick = view.letter = view.use = view.gap = null; view.row = 'S'; view.spot = {}; drawing?.remove(); drawing = null; drawn = ''; page.scrollTop = 0; game.sound('page', { gain: .5 }); if (result) read(n); }
  const next = () => view.at < parts.length ? turn(view.at + 1) : leave();
  function draw(keep = null) {
    if (gone) return;
    for (const e of element.querySelectorAll('.page :is(.asked-side,.mine,.all)')) scrolls[e.className] = e.scrollTop;
    doing = new Map();
    const last = result && view.at >= parts.length, part = parts[view.at], q = part && questionOf(part);
    nav.innerHTML = paper.questions.map(x => { const first = parts.indexOf(x.parts[0]), white = !result && waiting(paper, kept, x.n); return b(`page:${x.n}`, `<kbd>${x.n}</kbd>Θέμα ${x.n}${white ? '<i class="dot" title="Κάτι μένει λευκό"></i>' : ''}`, () => { if (q !== x) turn(first); }, q === x ? 'on' : ''); }).join('') + (result ? b('sum', 'Βαθμός', () => { if (!last) turn(parts.length); }, last ? 'on' : '') : '');
    $('.out').innerHTML = result ? b('next', `<kbd>E</kbd>${last ? 'Δίπλωσέ το' : 'Επόμενο'}`, next, 'main') : b('leave', '<kbd>Q</kbd>Σήκω', leave, 'main');
    const [html, after] = last ? [total()] : result ? corrected(part) : writing(part), many = q?.parts.length > 1;
    $('.part').innerHTML = part ? many ? q.parts.map(x => b(`part:${x.id}`, `${x.label}<small>${x.points} μονάδες</small>`, () => { if (part !== x) turn(parts.indexOf(x)); }, part === x ? 'on' : '')).join('') : `<span>Θέμα ${q.n}, ${q.points} μονάδες</span>` : '';
    page.innerHTML = html;
    page.dataset.kind = last ? 'total' : part.pieces.at(-1).kind; after?.();
    for (const e of element.querySelectorAll('.page :is(.asked-side,.mine,.all)')) e.scrollTop = scrolls[e.className] ?? 0;
    const all = things(); ring((keep && all.find(e => e.dataset.do === keep)) || (result ? $('[data-do=next]') : page.querySelector('.verdict [data-do],.truths [data-do],.none [data-do]')));
    told = result ? last ? touch() ? 'Δίπλωσε το διορθωμένο φύλλο' : 'Δίπλωσε το φύλλο: E' : touch() ? 'Διάβασε τη διόρθωση και πάτα «Επόμενο»' : 'Διάβασε τη διόρθωση: E για το επόμενο'
      : filled(paper, kept) ? 'Σήκω (Q) και παράδωσε το φύλλο στην έδρα' : touch() ? 'Γράψε το φύλλο. Με το «Σήκω» σηκώνεσαι' : 'Γράψε το φύλλο. Q: σηκώνεσαι';
    if (touch() && !result && filled(paper, kept)) told = 'Σήκω και παράδωσε το φύλλο στην έδρα';
  }
  /** Has every part something on it? */

  /* ---------- Hands ---------- */
  const things = () => [...element.querySelectorAll('[data-do]:not([disabled])')];
  const ring = e => { for (const x of element.querySelectorAll('.at')) x.classList.remove('at'); at = e ?? null; at?.classList.add('at'); };
  function seen(e) {
    const box = e?.closest('.asked-side,.mine,.all') ?? null, outer = box && getComputedStyle(box).overflowY === 'auto' ? box : e?.closest('.page'); if (!outer) return;
    const a = outer.getBoundingClientRect(), c = e.getBoundingClientRect(); if (c.top < a.top + 8) outer.scrollTop += c.top - a.top - 8; else if (c.bottom > a.bottom - 8) outer.scrollTop += c.bottom - a.bottom + 8;
  }
  function press(e) {
    if (gone || !e || e.disabled || performance.now() - born < GUARD) return;
    const key = e.dataset.do, before = things().indexOf(e), top = () => $('.offers')?.getBoundingClientRect().top ?? 0, was = top(); doing.get(key)?.(); if (gone) return;
    draw(key);
    if (at?.dataset.do !== key && !result) {
      /* The thing he pressed is gone: a card that went over, a circle that waits for an arrow. The ring goes to what stands in its place. */
      const all = things(); if (/^(put|gap|gone):/.test(key)) ring(all[Math.min(before, all.length - 1)]);
    }
    /* A line that went over is shown, and a hole in it is the next thing to fill. */
    if (/^put:/.test(key)) { const m = $('.page .mine'), g = m.querySelector('li:nth-last-child(-n+2) .gaps [data-do]'); m.scrollTop = m.scrollHeight;
      if (upright()) page.scrollTop += g ? g.closest('li').getBoundingClientRect().top - page.getBoundingClientRect().top - 60 : top() - was;
      if (g) ring(g); }
    if (/^arrow:/.test(key) && view.letter !== null && !touch()) ring(element.querySelector('.over .on'));
    if (!touch()) seen(at);
  }
  /** On a phone held upright the whole page moves, and the cards lie under what he wrote: they stay where his finger is. */
  const upright = () => getComputedStyle(page).overflowY === 'auto';
  const busy = () => game.ui?.saying;
  function step(dx, dy) {
    if (busy()) return false;
    const box = result && $('.page .mine') || $('.page .all');
    if (result) { for (const e of [box, $('.page .asked-side')]) e?.scrollBy({ top: dy * e.clientHeight * .5, behavior: 'smooth' }); return; }
    if (!at?.isConnected) return ring(things()[0]);
    const a = at.getBoundingClientRect(); let best = null, least = Infinity;
    for (const e of things()) if (e !== at) {
      const c = e.getBoundingClientRect(), on = dx ? (dx > 0 ? c.left - a.right : a.left - c.right) : dy > 0 ? c.top - a.bottom : a.top - c.bottom; if (on < -4) continue;
      const side = dx ? Math.max(0, c.top - a.bottom, a.top - c.bottom) : Math.max(0, c.left - a.right, a.left - c.right), cross = dx ? Math.abs(c.top + c.height / 2 - a.top - a.height / 2) : Math.abs(c.left + c.width / 2 - a.left - a.width / 2);
      const far = on + 3 * side + .3 * cross; if (far < least) { least = far; best = e; }
    }
    if (best) { ring(best); seen(best); game.sound('click', { gain: .4 }); }
  }
  for (const t of ['pointerdown', 'touchstart']) element.addEventListener(t, e => e.stopPropagation(), { passive: true });
  element.addEventListener('click', e => { e.stopPropagation(); const t = e.target.closest('[data-do]'); if (t) press(t); });
  const enter = () => busy() ? false : press(result ? $('[data-do=next]') : at?.isConnected ? at : things()[0]), quick = id => () => busy() ? false : press($(`[data-do="${id}"]`));
  const keys = { KeyE: enter, Enter: enter, Space: enter, KeyQ: () => busy() ? false : performance.now() - born < GUARD ? undefined : leave(), KeyX: quick('untile'), Backspace: quick('untile') };
  for (const [k, d] of Object.entries(STEPS)) keys[k] = () => step(...d);
  for (let i = 1; i <= 4; i++) keys[`Digit${i}`] = quick(`page:${i}`);

  /* ---------- It comes and goes ---------- */
  game.quiet(true); game.keys(keys); game.hero.freeze('calm');
  root.setAttribute('data-closed', CLOSED); root.setAttribute('data-exam', result ? 'read' : 'write'); root.setAttribute('data-answer', ''); root.querySelector('.hud').append(element);
  draw(); game.sound('page'); requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add('on')));
  const watch = $('.clock'), tick = () => { const t = time(clock()); if (watch.textContent !== t) watch.textContent = t; }; tick();
  const beat = result ? null : setInterval(tick, 500);
  return {
    element, view,
    get goal() { return told; },
    get blank() { return paper.questions.some(q => waiting(paper, kept, q.n)); },
    remove() {
      if (gone) return;
      gone = true; clearInterval(beat); drawing?.remove(); element.classList.add('away'); setTimeout(() => element.remove(), 400);
      root.removeAttribute('data-closed'); root.removeAttribute('data-exam'); root.removeAttribute('data-answer'); game.keys(null); game.quiet(false); game.hero.freeze(false);
    }
  };
}

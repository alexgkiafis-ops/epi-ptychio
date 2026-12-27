/* The sheet of an exam question whose answer is written and not drawn: a proof, a grammar, a reduction, Σωστό or Λάθος. The same paper as exam.js
   (which is for an automaton), with the same manners. Style: exam.css and answer.css. For play:

     import { createAnswer } from '../../../ui/answer.js';
     import { SEP19_1B } from '../sheets/pumping.js';
     const got = await game.scene('sheet', async s => {
       paper = createAnswer(game, SEP19_1B, { reader: 'Η γιαγιά', keep, written });  written(kept) when the finished page appears.      reader: who reads it like an examiner. Without one it is «Ο διορθωτής»
                                    keep(kept): after everything he puts down, so that nothing is lost when he leaves by the menu: kept => { mem.draft = kept; game.keep(); }
       try { return await paper.write(s, mem.draft); } finally { paper.remove(); paper = null; }
     }, { free: true });
     paper.write(s, kept?)   all of it: the sheet comes in with the whole question, what its signs mean is written beside it by itself (E: all of it at once), it is answered part by part, read by the
                             examiner line by line until every line holds, stands there whole in ink (E goes down while something is still hidden), and folds away.
                             → { done: true, first, wrong, kept }       first: no line failed at the first reading. wrong: [{ part, id, skill }], each once: for game.lost
                             → { done: false, first, wrong, kept }      he pressed «Αργότερα» (Q). Remember kept and hand it back: he goes on from there
     paper.show(s, kept)     the finished sheet once more, to be read. For a thing in the world: «Ξαναδιάβασε: το χαρτί». Without kept: the answer of the sheet itself
                                    beside: true, on a wide screen the paper has the left half, as that of exam.js, and the machine it speaks of stays in sight on the right. sheet.id identifies papers that keep it on a phone too
     paper.goal              what the goal line has to say now (null: only before and after). Read it in update()
     paper.remove()          gives everything back: keys, pigeon, screen. Call it in the stop() of the place too: a scene that is left never comes to its finally
     finished(sheet) → { element, remove }   the same sheet when it has been written, to be read again on «Πρόοδος»: the question, all that was explained, the answer in ink
   kept is plain data for mem. The paper takes nearly the whole screen: no floor, and the camera does not matter. The pigeon stands still meanwhile.
   Keys: W S A D or the arrows choose, E puts, 1 to 9 are the pieces (in a grammar the lines), X takes the last one back, R to the examiner, Q later. Mouse and finger: press the thing itself. No press counts in the first moment.
   In a question nothing is chosen beforehand: the E of whoever only wants to go on writes nothing, and the numbers of the pieces blink.
   A line of a proof has ↑ and ↓ beside it, which move it one place. Where a box holds more than it shows, a yellow slip says how much, and a press on it goes there.

   A SHEET is plain data (src/courses/k25/sheets/, checked by sheetProblems() of marking.js, which is all of this without the page). All texts go through maths.js: a^n, L_1, ⟨⟨M⟩⟩.
     head title points stamp     as in exam.js: 'Θεωρία Υπολογισμού', 'Θέμα 1(β)', '15 μονάδες', 'ΣΕΠ 2019'
     given                       what is printed before the line: 'Έστω η γλώσσα'
     formula [[id, text]…]       the line itself in pieces, or null         asks [[id | null, text]…]   the question that follows it, or []
     steps [{ show: [id…], note: [sign, words] }…]                          one after the other these pieces light up and this pencil note is written. Few and short: what is needed to understand the
                                 question. What only one hole needs is its `note`. ids of formula and of asks
     parts [part…]               the answer, one part after the other. What a part wrote stays on the paper above the next
   A PART has ask, the way it asks. All have
     given                       optional, for a grammar: { S: ['X', 'Y'] } tiles that lie there already when he sits down
     tell                        what he does now and why, one or two plain sentences, shown before it begins: that of the first part under the question
     goal                        up to 50 letters, with a verb: 'Βάλε την επόμενη πρόταση της απόδειξης'
     before [text…]              optional: what stands in ink above its lines, like 'Όχι, η L δεν είναι κανονική.'
     rough true                  optional: this part is on the draft. It is not in the finished answer

   ask: 'order'    the lines of a proof lie there mixed and are put in order. Same data as src/theory/proofs.js:
     steps [{ id, text, needs: [id…], early?, skill? }…]     needs: what must stand above it. Whatever the needs allow is right, so there may be many orders
                                 early: what the examiner says when it comes too soon. Without it he names the line that has to come first
     wrong [{ id, text, why, skill? }…]                      lines that do not belong. why: what the examiner says to them
   ask: 'gap'      a text with holes. Each is filled from a few pieces
     lines ['Διαλέγουμε τη λέξη w = [word].'…]               [id] is a hole. A line may have several, or none
     gaps  { word: { ask, note?, choices: [{ text, ok?: true, why? }…], skill? } }      ask: the question of the hole in whole words. note: a help under it. One choice is ok, or more. why for all others
   ask: 'grammar'  the rules of a grammar from tiles
     rows ['S', 'A', 'B']        the nonterminals, one line each, the first is the start         tiles ['a', 'b', 'c', 'A', 'B', 'S']   | and ε are always there
     has  word => boolean        the language, and alphabet 'abc'. src/theory finds the shortest word on which the two differ, up to `upTo` letters (10)
     why  word => text           why this word is or is not in the language, a whole sentence: 'Έχει 1 a, 2 b και 0 c, και το 2 δεν είναι 1 + 0.'
     help { A: text… }            what this nonterminal has to do, when its rule fails for the second time       model { S: 'AB', A: 'aAb|ε', B: 'bBc|ε' }   one right answer
     says [{ if?: { A: word => boolean }, lines: [text…] }…]     the reasoning under his grammar: the first whose nonterminals really make what it says. The last has no if
   ask: 'truth'    Σωστό or Λάθος, and why
     items [{ id, text, truth: true | false, note?, reasons: [{ says: true | false, text, ok?: true, why? }…], skill? }…]
                                 note: what a sign in it means. After Σ he is shown the reasons with says: true, after Λ the others, so both need two or more.
                                 why for every reason that is not ok: also what is wrong with the verdict, if that is wrong */
import './exam.css';
import './answer.css';
import { blank, maths, open } from './marking.js';
import { STEPS, into, nextTo } from './ring.js';

const GUARD = .45, AGAIN = .12, TICK = .03, READS = .42;   /* seconds: before a new question can be answered, between two presses, the clock, on each line that is read */
/** One piece of a printed line. Those with a name light up when they are explained. */
const span = ([id, t]) => `<span${id ? ` data-id="${id}"` : ''}>${maths(t).replace(/^ | $/g, '&nbsp;')}</span>${id === 'bar' ? '<wbr>' : ''}`;
const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };

export function createAnswer(game, sheet, { reader = 'Ο διορθωτής', beside = false, keep: hold = () => {}, written } = {}) {
  const root = document.getElementById('ui'), who = reader.charAt(0).toLowerCase() + reader.slice(1);
  const element = el('section', 'exam-sheet answer-sheet', `<i class="crease"></i>
    <header><span>${sheet.head}</span><b>${sheet.title}</b><span>${sheet.points}</span><i class="stamp">${sheet.stamp}</i></header>
    <div class="words"><p class="given">${maths(sheet.given)}</p>${sheet.formula ? `<p class="formula">${sheet.formula.map(span).join('')}</p>` : ''}
      <p class="asks"${sheet.asks.length ? '' : ' hidden'}>${sheet.asks.map(([id, t]) => id ? `<u data-id="${id}">${maths(t)}</u>` : maths(t)).join('')}</p><ul class="notes"></ul></div>
    <ol class="lines"></ol><button type="button" tabindex="-1" class="under" data-of="lines" hidden></button>
    <div class="do"><p class="why" role="status"></p><p class="tell"></p><p class="asked"></p><p class="hint"></p><div class="bits"></div><button type="button" tabindex="-1" class="under" data-of="bits" hidden></button><div class="now"></div></div>`);
  if (sheet.id) element.dataset.sheet = sheet.id;   /* a sheet whose drawing must stay in the picture, even on a phone */
  element.dataset.phase = 'read'; element.classList.toggle('beside', beside); element.classList.toggle('bare', !sheet.formula && !sheet.asks.length); element.setAttribute('role', 'group'); element.setAttribute('aria-label', `${sheet.title}, ${sheet.head}`);
  const $ = q => element.querySelector(q), notes = $('.notes'), lines = $('.lines'), pieces = $('.bits'), row = $('.now');
  const sound = (n, o) => game.sound(n, o), touch = () => root.dataset.hands === 'touch';
  let s = null, goal = null, asking = false, live = false, got, gone = false, at = null, hurry = false, scrolls = null;   /* at: the thing that E presses. hurry: E while it is being read. scrolls: the box that the arrows move */
  const write = (q, text) => { const p = $(q); p.innerHTML = maths(text ?? ''); p.hidden = !text; };

  /* ----- what can be pressed: every element with data-do ----- */
  const things = () => [...element.querySelectorAll('[data-do]:not([disabled])')], ring = e => { for (const x of element.querySelectorAll('.at')) x.classList.remove('at'); at = e ?? null; at?.classList.add('at'); };
  /** Into view, inside its own box only: scrollIntoView would move the whole screen too. */
  const seen = e => into(e, e?.closest('.lines, .bits, .words'));
  /** What lies below the edge of a box is counted on a slip there. A press on the slip brings it up. */
  const slips = [lines, pieces].map(box => {
    const slip = $(`.under[data-of=${box === lines ? 'lines' : 'bits'}]`);
    const count = () => {
      const unit = box === lines ? ['γραμμή', 'γραμμές'] : element.dataset.ask === 'order' ? ['πρόταση', 'προτάσεις'] : ['απάντηση', 'απαντήσεις'];
      const end = box.getBoundingClientRect().bottom, n = box.clientHeight && box.scrollTop + box.clientHeight < box.scrollHeight - 8 && element.dataset.phase !== 'said' ? [...box.children].filter(c => c.getBoundingClientRect().bottom > end + 6).length : 0;
      slip.hidden = !n; if (n) slip.textContent = `▼ ${n === 1 ? `Έχει ακόμα μία ${unit[0]}` : `Έχει ακόμα ${n} ${unit[1]}`} πιο κάτω`;
    };
    slip.addEventListener('click', e => { e.stopPropagation(); box.scrollBy({ top: box.clientHeight * .7, behavior: 'smooth' }); });
    box.addEventListener('scroll', count, { passive: true });
    return count;
  });
  const sized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { for (const f of slips) f(); }); for (const box of [lines, pieces]) sized?.observe(box);
  const button = (id, label, key, name = '') => `<button type="button" tabindex="-1" class="${name}" data-do="${id}">${key ? `<kbd>${key}</kbd>` : ''}<b>${label}</b></button>`;
  const press = e => { if (live && e && !e.disabled) got = e.dataset.do; };
  for (const t of ['pointerdown', 'touchstart']) element.addEventListener(t, e => e.stopPropagation(), { passive: true });   /* the .hud stops every touch, and with it the scrolling and the clicks */
  element.addEventListener('click', e => { e.stopPropagation(); const t = e.target.closest('[data-do]'); if (hurry === null) hurry = true; else if (t) press(t); else if (element.dataset.ask === 'next' && touch() && !scrolls) press($('[data-do=next]')); });

  /** Waits until something is pressed, and says what. fresh: a question he has not seen, so a press does not count at once. */
  async function answer(fresh) {
    asking = true; live = false; got = undefined;
    await s.wait(fresh ? GUARD : AGAIN);
    live = true; element.classList.add('live');
    while (got === undefined) await s.wait(TICK);
    live = asking = false; element.classList.remove('live');
    return got;
  }
  const offer = (label, g) => { goal = touch() ? g.replace(/: E$/, '') : g; row.innerHTML = button('next', label, 'E', 'main'); ring($('[data-do=next]')); };
  async function next(label, g) {
    element.dataset.ask = 'next'; offer(label, g);
    await answer(true); delete element.dataset.ask;
  }
  /** While something of this box is still hidden below, E brings it up: nobody puts away what he has not seen. Whoever scrolls down himself gets the last button at once. */
  async function through(box, ...last) {
    const under = () => box.scrollTop + box.clientHeight < box.scrollHeight - 8;
    let more = false, turned = -Infinity; const reached = () => { if (more && !under() && element.dataset.ask === 'next') { more = false; turned = performance.now(); offer(...last); } };
    scrolls = box; box.addEventListener('scroll', reached);
    for (;;) {
      more = under(); await next(...more ? ['Παρακάτω', 'Διάβασε και το υπόλοιπο: E'] : last);
      if (!more && performance.now() - turned > GUARD * 1000) break;   /* otherwise the button changed under his finger, and that press was for the old one */
      const from = box.scrollTop, way = more ? box.clientHeight * .8 : 0; more = false;
      for (let i = 1; way && i <= 10; i++) { box.scrollTop = from + way * (1 - (1 - i / 10) ** 2); await s.wait(.03); }
    }
    scrolls = null; box.removeEventListener('scroll', reached);
  }

  /* false: this key means what it always does. Whoever is still talking hears it first. */
  const busy = () => game.ui?.saying;
  const enter = () => {
    if (busy()) return false;
    if (hurry === null) return void (hurry = true);
    if (!asking) return;
    const e = at?.isConnected ? at : $('[data-do=next]'); if (e) return press(e);
    pieces.classList.remove('which'); void pieces.offsetWidth; pieces.classList.add('which');   /* he has not chosen yet */
  };
  function step(dx, dy) {
    if (busy()) return false;
    if (scrolls) { scrolls.scrollBy({ top: dy * scrolls.clientHeight * .5, behavior: 'smooth' }); return; }
    if (!live) return;
    if (!at?.isConnected) { ring($('.bits [data-do]:not([disabled])') ?? things()[0]); seen(at); return sound('click', { gain: .4 }); }
    /* The arrows beside a line lie inside it: to the right of its words, one after the other. */
    const own = at.closest('li')?.querySelectorAll('.move [data-do]:not([disabled])') ?? [], i = [...own].indexOf(at), to = !own.length ? null : i < 0 ? dx > 0 && own[0] : dx ? own[i + dx] ?? (dx < 0 && at.closest('li')) : null;
    if (to) { ring(to); return sound('click', { gain: .4 }); }
    const best = nextTo(at, things().filter(e => !e.closest('.move')), dx, dy);
    if (best) { ring(best); seen(best); sound('click', { gain: .4 }); }
  }
  const digit = i => () => busy() ? false : press((element.dataset.ask === 'grammar' ? lines.querySelectorAll('.rule') : pieces.children)[i]);
  const quick = id => () => busy() ? false : press($(`[data-do=${id}]`));
  const keys = { KeyE: enter, Enter: enter, Space: enter, KeyQ: quick('later'), KeyX: quick('undo'), Backspace: quick('undo'), KeyR: quick('read') };
  for (const [k, d] of Object.entries(STEPS)) keys[k] = () => step(...d);
  for (let i = 0; i < 9; i++) keys[`Digit${i + 1}`] = digit(i);

  /* ----- the paper ----- */
  const li = (html, name, more = '') => `<li class="${name}" ${more}>${html}</li>`;
  const arrows = r => r.move ? `<span class="move">${[['up', '↑', 'Πιο πάνω'], ['down', '↓', 'Πιο κάτω']].map(([d, sign, says]) => `<button type="button" tabindex="-1" data-do="${d}:${r.id}" aria-label="${says}"${r.move[d] ? '' : ' disabled'}>${sign}</button>`).join('')}</span>` : '';
  const inked = (part, m) => [...(part.before ?? []).map(t => li(maths(t), 'ink')), ...m.whole().map(l => li(l.html, l.kind))].join('');
  const heading = part => part.rough ? li('Πρόχειρο', 'head') : '';
  /** parts that are done, the one in hand, and what the examiner has to say to it: { ok: [ids], bad: [ids] } */
  function lay(done, part, m, mark = {}, fresh = null, still = false) {
    const { ok = [], bad = [] } = mark, sign = id => bad.includes(id) ? ' bad' : ok.includes(id) ? ' ok' : '';
    lines.innerHTML = done.map(([p, x]) => p.rough ? '' : inked(p, x)).join('') + (part ? heading(part) + (part.before ?? []).map(t => li(maths(t), 'ink')).join('') + m.rows().map(r => li(r.html + (still ? '' : arrows(r)), `${r.kind}${r.move && !still ? ' moves' : ''}${sign(r.id)}${r.now ? ' cur' : ''}${r.id === fresh ? ' new' : ''}`, `data-row="${r.id}"${r.press ? ` data-do="row:${r.id}"` : ''}`)).join('') : '');
    for (const h of lines.querySelectorAll('.hole')) { if (h.classList.contains('full')) h.dataset.do = `row:${h.dataset.row}`; if (bad.includes(h.dataset.row)) h.classList.add('bad'); }
    slips[0]();
  }

  async function read(part, m, done) {
    const r = m.read(); let ok = [];
    lay(done, part, m, {}, null, true); pieces.replaceChildren(); slips[1](); row.replaceChildren(); write('.asked', `${reader} διαβάζει…`); write('.hint'); write('.tell'); write('.why'); goal = `Περίμενε: ${who} διαβάζει`; ring(null); hurry = null;
    for (const id of [...r.passed, ...r.fail ? [r.fail.row] : []]) {
      const e = lines.querySelector(`li[data-row="${id}"]`); e?.classList.add('eyes'); seen(e);
      for (let t = 0; t < READS && hurry === null; t += TICK) await s.wait(TICK);
      e?.classList.remove('eyes'); if (r.passed.includes(id)) { e?.classList.add('ok'); if (hurry === null) sound('tock', { gain: .5 }); ok.push(id); }
    }
    hurry = false;
    return { ...r, ok };
  }

  /** What the signs of the question mean, one after the other, each with the piece it speaks of. E: all of them at once. Then what he has to do. */
  async function explain() {
    let fast = false; element.dataset.ask = 'next'; offer('Συνέχεια', 'Διάβασε το χαρτί: E');
    for (const [i, { show, note: [sign, words] }] of sheet.steps.entries()) {
      for (const p of element.querySelectorAll('.words [data-id]')) p.classList.toggle('lit', show.includes(p.dataset.id));
      for (const n of notes.children) n.className = ''; notes.append(el('li', 'new', `<b>${maths(sign)}</b><span>${maths(words)}</span>`));
      if (fast) continue;
      seen(notes.lastElementChild); sound('note', { gain: .5 }); if (i === sheet.steps.length - 1) break;
      await s.wait(GUARD); hurry = null; for (let t = 0; t < .6 + (sign + words).length * .03 && !hurry; t += TICK) await s.wait(TICK);
      fast = hurry; hurry = false;
    }
    write('.tell', sheet.parts[0].tell); await through($('.words'), 'Γράψε την απάντηση', 'Διάβασε το χαρτί: E');
    for (const p of element.querySelectorAll('.lit')) p.classList.remove('lit');
  }

  /** One part, from its first words until every line holds. told: he has just read what to do. false: he will go on later. */
  async function work(part, m, done, told, tally, save) {
    lay(done, part, m, {}, null, true); lines.lastElementChild && seen(lines.lastElementChild);
    write('.tell', part.tell); write('.why'); write('.asked'); write('.hint'); pieces.replaceChildren(); slips[1]();
    if (!told) { element.classList.add('told'); sound('note', { gain: .5 }); await next('Συνέχεια', 'Διάβασε τι θα κάνεις τώρα: E'); element.classList.remove('told'); }
    let mark = {}, key = null, fresh = null, keep = null, tidy = true, mend = null;   /* mend: what the examiner's red line asks him to do */
    for (;;) {
      const a = m.ask(), c = m.count, ready = m.ready, full = !a.pieces.length, redo = tidy && !!mark.bad;   /* redo: something is marked, and he has not touched it yet */
      lay(done, part, m, mark, fresh); element.dataset.ask = part.ask;
      write('.asked', !full ? a.q : redo ? mend?.ask ?? 'Βγάλε τη σημειωμένη γραμμή και βάλε άλλη στη θέση της.' : 'Η απάντησή σου είναι έτοιμη για έλεγχο.'); write('.hint', a.note);
      const was = pieces.scrollTop;
      pieces.innerHTML = a.pieces.map((p, i) => `<button type="button" tabindex="-1" class="${p.kind}${p.off ? ' off' : ''}" data-do="piece:${p.id}"${p.off ? ' disabled' : ''}>${i < 9 && p.kind !== 'back' && p.kind !== 'tile' ? `<kbd>${i + 1}</kbd>` : ''}<span>${p.html}</span></button>`).join('');
      pieces.scrollTop = key === a.key ? was : 0;
      row.innerHTML = button('later', 'Αργότερα', 'Q', 'quiet') + (part.ask === 'grammar' ? button('undo', 'Σβήσε', 'X', 'quiet') : '') + (ready && !redo ? button('read', 'Δώσ’ το για έλεγχο', 'R', 'main') : '');
      goal = redo ? mend?.goal ?? 'Διόρθωσε τη γραμμή που είναι σημειωμένη' : full ? `Δώσε την απάντηση για έλεγχο${touch() ? '' : ': R'}` : `${part.goal}${c && `${part.goal} (${c[0] + 1} από ${c[1]})`.length <= 50 ? ` (${Math.min(c[0] + 1, c[1])} από ${c[1]})` : ''}`;
      ring((redo && ((mend?.kind === 'down' && lines.querySelector('li.bad [data-do^="down:"]:not([disabled])')) || (mend?.kind === 'other' && lines.querySelector('li[data-do]:not(.bad):not(.ok)')) || lines.querySelector('li.bad[data-do]'))) || (keep && (things().find(e => e.dataset.do === keep) ?? things().find(e => e.closest('.move') && e.dataset.do.slice(e.dataset.do.indexOf(':')) === keep.slice(keep.indexOf(':'))))) || (full ? $('[data-do=read]') : null));
      seen((!redo && at?.closest('.lines li')) || (lines.querySelector(redo ? '.bad' : '.slot, .hole.cur, li.cur') ?? lines.lastElementChild)); for (const f of slips) f();
      const x = await answer(key !== a.key || redo); key = a.key; fresh = keep = null;
      if (x === 'later') return false;
      if (x === 'read') {
        const r = await read(part, m, done);
        if (!r.fail) { mark = {}; break; }
        sound('wrong', { gain: .7 }); mark = { ok: r.ok, bad: r.fail.marks }; mend = r.fail.mend ?? null; tidy = true; key = null; tally(r.fail); save();
        write('.why', r.fail.says); if (r.fail.more) $('.why').append(el('span', 'more', maths(r.fail.more))); continue;
      }
      const cut = x.indexOf(':'), kind = cut < 0 ? x : x.slice(0, cut), id = x.slice(cut + 1);
      if (x === 'undo' ? !m.undo() : !m.press(kind, id)) { sound('locked', { gain: .3 }); keep = x; continue; }
      save();
      sound(kind === 'piece' ? 'note' : 'wipe', { gain: .45 }); tidy = false; write('.tell');
      const moved = kind === 'up' || kind === 'down';
      mark = { ok: [], bad: mark.bad?.filter(b => moved || b !== id) }; if (!mark.bad?.length || kind === 'piece') mark = {};
      if (!mark.bad && part.ask !== 'grammar') write('.why');   /* what was said of an answer goes with it. In a grammar one repair takes many presses, and the word he needs stands there */
      fresh = kind === 'piece' && part.ask === 'order' ? id : null; if (part.ask === 'grammar' || moved) keep = x;
    }
    delete element.dataset.ask; return true;
  }

  /** The answer as it gets full marks. */
  async function finish(done, kept, first = true) {
    element.dataset.phase = 'said'; lay(done); lines.scrollTop = 0; for (const e of lines.querySelectorAll('.ink')) e.classList.add('ok');
    for (const q of ['.why', '.asked', '.hint', '.tell']) write(q); pieces.replaceChildren(); if (first) { written?.(kept); sound('right'); }
    scrolls = lines; await s.wait(.5); await through(lines, 'Δίπλωσέ το', 'Δίπλωσε το χαρτί: E');
    element.classList.add('away'); sound('page'); await s.wait(.5);
  }
  async function begin(scene) {
    s = scene; goal = 'Διάβασε το χαρτί'; game.quiet(true); game.keys(keys); game.hero.freeze('calm');
    root.setAttribute('data-exam', ''); root.setAttribute('data-answer', ''); root.querySelector('.hud').append(element);
    for (const q of ['.why', '.asked', '.hint', '.tell']) write(q);
    sound('page'); requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add('on'))); await s.wait(.6);
  }
  function remove() {
    if (gone) return;
    gone = true; goal = null; sized?.disconnect(); element.remove(); root.removeAttribute('data-exam'); root.removeAttribute('data-answer');
    game.keys(null); game.quiet(false); game.hero.freeze(false);
  }

  return {
    element, remove,
    get goal() { return goal; },
    async write(scene, before = null) {
      const old = before?.of === `${sheet.title} ${sheet.stamp}` && before.parts?.length <= sheet.parts.length ? before : null, saved = structuredClone(old?.parts ?? []), wrong = [...old?.wrong ?? []], done = [];
      const keep = more => ({ of: `${sheet.title} ${sheet.stamp}`, at: done.length, parts: more, wrong });
      await begin(scene);
      if (!old) await explain();
      element.dataset.phase = 'write';
      for (const [n, part] of sheet.parts.entries()) {
        const m = open(part, saved[n]);
        if (old && n < old.at) { done.push([part, m]); continue; }
        const go = await work(part, m, done, !old && !n, f => { const id = f.id; if (!wrong.some(w => w.part === n && w.id === id)) wrong.push({ part: n, id, ...f.skill && { skill: f.skill } }); }, () => { saved[n] = m.save(); hold(keep(saved.slice(0, n + 1))); });
        saved[n] = m.save();
        if (!go) { element.classList.add('away'); sound('page'); await s.wait(.4); const kept = keep(saved.slice(0, n + 1)); remove(); return { done: false, first: !wrong.length, wrong, kept }; }
        done.push([part, m]);
      }
      const kept = keep(saved); await finish(done, kept); remove();
      return { done: true, first: !wrong.length, wrong, kept };
    },
    async show(scene, kept = null) {
      await begin(scene);
      const own = kept?.of === `${sheet.title} ${sheet.stamp}` && kept.at === sheet.parts.length;
      await finish(sheet.parts.map((p, i) => [p, open(p, own ? kept.parts[i] : blank(p))]), kept, false); remove();
    }
  };
}

export function finished(sheet) {
  const note = ([sign, words]) => `<li><b>${maths(sign)}</b><span>${maths(words)}</span></li>`, line = (html, name) => `<li class="${name}">${html}</li>`;
  const answer = sheet.parts.filter(p => !p.rough).flatMap(p => [...(p.before ?? []).map(t => maths(t)), ...open(p, blank(p)).whole().map(l => l.html)]);
  const element = el('article', 'exam-sheet answer-sheet written on', `<i class="crease"></i>
    <header><span>${sheet.head}</span><b>${sheet.title}</b><span>${sheet.points}</span><i class="stamp">${sheet.stamp}</i></header>
    <div class="words"><p class="given">${maths(sheet.given)}</p>${sheet.formula ? `<p class="formula">${sheet.formula.map(span).join('')}</p>` : ''}<p class="asks">${sheet.asks.map(([id, t]) => id ? `<u>${maths(t)}</u>` : maths(t)).join('')}</p></div>
    <ol class="lines">${answer.map(t => line(t, 'ink')).join('')}</ol><ul class="notes">${sheet.steps.map(s => note(s.note)).join('')}</ul>`);
  element.dataset.phase = 'read';
  return { element, remove: () => element.remove() };
}

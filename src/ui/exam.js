/* The sheet of an exam question, written by the player on a machine he has already built (docs/places/coast.md, 6, moment 10). Style: exam.css. For play:

     written() runs as soon as the answer is on the sheet, before he folds it.
     import { createExam } from '../../../ui/exam.js';
     import { JUNE_1A } from '../sheets/june.js';                 what is printed on the sheet, and what each mistake gets to hear
     const got = await game.scene('sheet', async s => {
       paper = createExam(game, JUNE_1A, TOLLS, { floor });       TOLLS: { states: [{ id, name, x, y, loop }], alphabet, start, finals, moves, face }
       try { return await paper.write(s); } finally { paper.remove(); paper = null; }
     }, { free: true });
     paper.write(s)     all of moment 10: the sheet comes in and is read, piece by piece, asks for the start, the finals and where
                        some arrows lead, is answered, and folds away. → { start, finals, arrows }: true where the first try was right. null: he has put it away
     paper.leave()      put it away now: he has walked off. What he has written stays in game.mem.papers, and the next sheet begins there
     paper.goal         what the goal line has to say at this moment (null: only before and after). Read it in update()
     paper.remove()     gives everything back: keys, pigeon, screen. After write() too
     floor              createFloor() of land/floor.js, the machine finished on it. Its arrows, its > and its double circles go away while the sheet asks for
                        them, so that nobody copies, and each comes back as it is written. The player walks: E on a circle answers. I look at floor.over
                        myself. Nothing else is needed, only that no spot of yours answers E meanwhile. A finger, or a free mouse, answers on the sheet itself
                        Without a floor the pigeon stands still and keys choose on the sheet: A D and E
     light(what)        if you want to light more: { start: id } { final: id } { arrow: [from, letter] }, or null when the sheet goes
   Three pages are read, and then it is written. Q, or «πίσω» on the paper, turns back to what was explained, also in the middle of the writing, and E comes
   forward to where he was. On the first page Q is «Άφησέ το»: the sheet is put away. What does not fit scrolls (.words), its button stands below it, and a swipe never turns the page. While there is more to read
   below, E shows that first. Every explanation is in «Τι ειπώθηκε» too (ui.wrote).
   Whoever leaves in the middle finds what he has written: { page, start, finals, moves, tries, clean } is in game.mem.papers under the id of the sheet.
   The same mistake gets more help each time: a word that goes wrong and why, then the rule in other words, then the circle itself (help in the sheet).
   A SHEET THAT `finds` its circles, as an exam wants it (sheets/abb.js): only the start is there. He is asked for one arrow after the other, does it change anything for what comes next, and answers with a
   circle that is there or with the empty place beside them. A new circle comes with its name, with what it remembers and, where a word may end, with its second ring; one that is not needed is told so.
   The sheet has the left half of a wide screen and the lower part of a tall one. The camera is yours (game.frame): the floor belongs
   in what is left. It takes E and Q and keeps messages waiting by itself. No press counts in the first moment after a question appears.

     finished(sheet, machine) → { element, remove }   the same sheet when it has been written, to be read again: the question, all that was explained, and the answer in ink */
import './exam.css';
import { createDrawing } from './drawing.js';
import { flat, tells } from './flat.js';
import { maths } from './maths.js';

const GUARD = .55;   /* seconds a question stands there before it can be answered: nobody answers what he has not seen */
const TICK = .03, BACK = Symbol('back'), AWAY = Symbol('away');
const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
/** What the office has printed. Each piece of the line is a box of its own. */
function printed(sheet) {
  const cut = sheet.over ? sheet.formula.findIndex(([id]) => id === sheet.over) : sheet.formula.length, span = ([id, t]) => `<span${id ? ` data-id="${id}"` : ''}>${maths(t).replace(/^ | $/g, '&nbsp;')}</span>${id === 'bar' ? '<wbr>' : ''}`;
  return `<i class="crease"></i>
    <header><span>${sheet.head}</span><b>${sheet.title}</b><span>${sheet.points}</span><i class="stamp">${sheet.stamp}</i></header>
    <div class="words"><p class="given">${sheet.given}</p><p class="formula">${sheet.formula.slice(0, cut).map(span).join('')}${sheet.over ? `<span class="tail">${sheet.formula.slice(cut).map(span).join('')}<i class="plaque">${maths(sheet.plaque)}</i></span>` : ''}</p>
      <p class="asks" hidden>${sheet.asks.map(([id, t]) => id ? `<u data-id="${id}">${maths(t)}</u>` : maths(t)).join('')}</p><ul class="notes"></ul></div>`;
}
/** A note in pencil: the sign, and what it says. */
const noted = ([sign, words], look = '') => el('li', look, `<b>${maths(sign)}</b><span>${maths(words)}</span>`);

export function createExam(game, sheet, machine, { floor = null, light = () => {}, written: onWritten } = {}) {
  const root = document.getElementById('ui'), M = flat(machine, { names: sheet.names }), name = id => M.states.find(q => q.id === id).name, { finds } = sheet, PAGES = sheet.over ? 3 : 1;
  /* reads: the sheet of the village (coast/village.css) hides the questions of every sheet without this name. */
  const element = el('section', 'exam-sheet reads', `${printed(sheet)}<i class="below" aria-hidden="true"></i>
    <p class="yes" hidden>${sheet.answer}</p>
    <div class="plan"><p class="run" hidden></p></div>
    <div class="do"><p class="why"></p><div class="now"><b></b><p class="term" hidden></p><span></span><button type="button" class="back" tabindex="-1" hidden><kbd>Q</kbd><i></i><b>πίσω</b></button></div></div>`);
  element.dataset.phase = 'read'; element.classList.toggle('walks', !!floor); element.setAttribute('role', 'group'); element.setAttribute('aria-label', `${sheet.title}, ${sheet.head}`);
  /* Whoever finds them: M.states is the order in which they come. While the i-th arrow is asked for he sees so many of them, the empty place too. */
  const met = i => 2 + Math.max(0, ...finds.slice(0, i).map(([from, l]) => M.states.findIndex(q => q.id === M.moves.find(m => m[0] === from && m[1] === l)[2])));
  const $ = q => element.querySelector(q), words = $('.words'), notes = $('.notes'), why = $('.why'), row = $('.do .now'), [asks, term, does, turns] = row.children, run = $('.run');
  const drawing = createDrawing({ states: M.states, alphabet: M.alphabet, may: [...M.may, ...finds ? finds.flatMap(([from], i) => M.states.slice(0, met(i)).map(q => [from, q.id])) : sheet.blank.flatMap(([from]) => M.states.map(q => [from, q.id]))], pad: .35, tall: sheet.tall });
  drawing.el.setAttribute('aria-label', 'Το αυτόματο που γράφεις'); $('.plan').prepend(drawing.el);

  /* What stands on the sheet, how often he was wrong at each question, and at which his first try was right. What was wrong is taken off again, so only what is right is kept. */
  const mine = { start: null, finals: [], moves: [] }, tries = {}, clean = { start: true, finals: true, arrows: true };
  let page = 0, at = 0;   /* page: the first he has not read. PAGES: he writes. at: the one that lies there */
  function store() {
    if (!sheet.id) return;
    const all = game.mem.papers ??= {}, text = JSON.stringify({ page, ...mine, tries, clean }), was = all[sheet.id];
    if (was?.text !== text) { all[sheet.id] = { n: (was?.n ?? 0) + 1, text }; game.keep(); }
  }
  function load() {
    let t = null;
    try { t = JSON.parse(game.mem?.papers?.[sheet.id]?.text); } catch { /* the first time */ }
    if (!t) return;
    page = Math.max(0, Math.min(PAGES, t.page | 0)); Object.assign(tries, t.tries); Object.assign(clean, t.clean);
    if (t.start === M.start) mine.start = t.start;
    mine.finals = M.finals.filter(q => t.finals?.includes(q)); mine.moves = M.moves.filter(m => t.moves?.some?.(o => o.join() === m.join()));
  }
  /* The circles that are there, all of them or those he has found, and the empty place for the next one. */
  const there = q => !finds || q === M.start || mine.moves.some(m => m[2] === q), place = () => finds ? M.states.find(q => !there(q.id))?.id ?? null : null, seen = () => M.states.map(q => q.id).filter(q => there(q) || q === place());
  const put = o => drawing.set({ ...finds && { circles: M.states.map(q => q.id).filter(there), place: place() }, ...o, finals: finds ? M.finals.filter(there) : o.finals });
  const draw = (more = []) => put({ ...mine, moves: [...mine.moves, ...more] });
  const sound = (n, o) => game.sound(n, o), touch = () => root.dataset.hands === 'touch', written = new Set(), told = text => { if (written.has(text)) return; written.add(text); game.ui?.wrote?.({ who: 'Χαρτί', text }); };
  let s = null, goal = null, ask = null, live = false, back = false, got, gone = false;   /* ask: what is being asked: 'next', 'beat' or 'circle'. live: it may be answered. back: there is something to turn back to */
  const say = (text, look = '') => { why.innerHTML = maths(text ?? ''); why.className = `why${text ? ' on' : ''} ${look}`; };
  const phase = to => { element.dataset.phase = to; more(); };
  /** Is there more to read below the edge? The arrow at the edge says so, and E brings it up. */
  const under = () => element.dataset.phase === 'read' && words.scrollHeight - words.clientHeight - words.scrollTop > 8, more = () => element.classList.toggle('more', under());
  words.addEventListener('scroll', more, { passive: true });

  /* ----- a question, and whoever may answer it: a key, a finger, or the feet on the floor ----- */
  let over = null, aims = false;   /* aims: without a floor, he has moved the ring or his mouse to a circle. Before that E chooses nothing */
  const ring = first => { element.classList.toggle('nobody', floor ? !first : !aims); drawing.pick({ among: seen(), first }).then(id => { if (id && live) got = id; }); };
  const aim = () => { if (aims || floor || ask !== 'circle') return false; aims = true; element.classList.remove('nobody'); offers(); return true; };
  /* «E αυτός» stands there only when there is one: before he has gone to a circle E does nothing (a player, 27/12/2026). */
  const which = el('small'), offers = () => { which.innerHTML = floor ? '<kbd>E</kbd> στον κύκλο που στέκεσαι' : aims ? '<kbd>A</kbd><kbd>D</kbd> άλλος κύκλος <kbd>E</kbd> αυτός' : '<kbd>A</kbd><kbd>D</kbd> διάλεξε κύκλο'; };
  element.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && e.target.closest('.dw-can')) aim(); });
  function look() { const now = floor.over ?? null; if (now !== over) { over = now; ring(over); if (over) sound('tick'); } }
  /** A button with the key that does the same: a click is a tap, and never a swipe that began there. */
  const key = label => { const b = el('button', '', `<kbd>E</kbd><b>${maths(label)}</b>`); b.type = 'button'; b.tabIndex = -1; b.onclick = e => { e.stopPropagation(); enter(); }; return b; };
  /** The button of Q: to the page before, or on the first page away with it. */
  let left = false;
  function turner() { turns.hidden = !back; turns.classList.toggle('drops', back === 'away'); turns.lastElementChild.textContent = back === 'away' ? 'Άφησέ το' : 'πίσω'; }
  /** goals: [with the feet, with a finger, with the keys]. choice: a button with this on it instead of circles. what: what the exam calls the circle that is asked for. */
  async function hear(kind, caption, goals, { choice = null, what = '', turn = true, first } = {}) {
    if (left) throw AWAY;
    ask = kind; live = aims = false; got = undefined; back = turn;
    element.dataset.ask = kind; element.classList.remove('live');
    asks.innerHTML = maths(caption ?? ''); term.hidden = !what; term.innerHTML = maths(what); turner();
    offers(); does.replaceChildren(...kind === 'circle' ? [which] : []);
    if (choice) does.append(key(choice));
    const says = () => { goal = goals[touch() ? 1 : floor ? 0 : 2]; };
    says(); more();
    await s.wait(kind === 'next' ? GUARD * .6 : GUARD);
    live = true; element.classList.add('live');
    if (kind === 'circle') { over = floor ? floor.over ?? null : null; ring(floor ? over : first); }
    while (got === undefined) { if (floor && ask === 'circle') look(); says(); await s.wait(TICK); }
    ask = null; live = back = false; drawing.cancel(); delete element.dataset.ask; element.classList.remove('live', 'nobody');
    if (got === AWAY) throw AWAY;
    return got;
  }
  /** The same, but whoever turns back meanwhile reads, comes forward again, and is asked anew. */
  async function wait(...o) {
    for (;;) {
      const r = await hear(...o);
      if (r !== BACK) return r;
      const was = element.dataset.phase, { innerHTML: text, className: look } = why;
      await read(PAGES - 1); phase(was); why.innerHTML = text; why.className = look;
    }
  }
  const GO = 'Συνέχεια', READ = ['Διάβασε το χαρτί: E για το επόμενο', 'Διάβασε το χαρτί', 'Διάβασε το χαρτί: E για το επόμενο'];

  /** What comes next on the paper comes by itself after so many seconds, and at once for whoever presses. Nothing goes away meanwhile. */
  async function beat(secs) {
    if (left) throw AWAY;
    ask = 'beat'; live = false; back = !at && 'away'; got = undefined; goal = READ[touch() ? 1 : 0]; asks.innerHTML = ''; term.hidden = true; turner();
    if (!does.querySelector('button')) does.replaceChildren(key(GO)); element.classList.add('live');
    for (let t = 0; t < secs && got === undefined; t += TICK) { live = t > GUARD * .6; await s.wait(TICK); }
    ask = null; live = back = false; if (got === AWAY) throw AWAY;
  }

  /* false: this key means what it always does. Whoever is still talking hears it first. */
  const busy = () => !ask || game.ui?.saying, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onward = () => { if (ask === 'next' && at === page && under()) words.scrollBy({ top: words.clientHeight * .8, behavior: calm() ? 'auto' : 'smooth' }); else got = true; };
  const enter = () => {
    if (busy()) return false;
    if (!live) return;
    if (ask === 'beat') got = true; else if (ask === 'next') onward();
    else if (!floor) { if (aims) drawing.choose(); else { does.classList.remove('which'); void does.offsetWidth; does.classList.add('which'); } }
    else if (over) got = over; else say('Στάσου πάνω σε έναν κύκλο και μετά πάτα E.');
  };
  const before = () => { if (busy()) return false; if (live && back) { got = back === 'away' ? AWAY : BACK; sound('page'); } };
  const side = d => () => busy() ? false : void (live && ask === 'circle' && (aim() || drawing.move(d)) && sound('tick'));
  const keys = { KeyE: enter, Enter: enter, KeyQ: before, ...!floor && { Space: enter, KeyA: side(-1), ArrowLeft: side(-1), KeyD: side(1), ArrowRight: side(1) } };
  /* The .hud stops every touch, and with it the scrolling and the clicks. A click is a tap and never a swipe. On the paper itself it only hurries what is still coming. */
  element.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
  element.addEventListener('click', () => { if (ask === 'beat' && live) got = true; });
  turns.onclick = e => { e.stopPropagation(); before(); };   /* a tap on the paper itself hurries it on */

  /* ----- three pages to read: the line, sign by sign, the notice of the machine over it, and the question ----- */
  async function lay(i, whole) {
    at = i; phase('read'); say(); notes.replaceChildren(); words.scrollTop = 0;
    element.classList.toggle('same', i === 1); $('.asks').hidden = i < PAGES - 1;
    if (i || whole || PAGES < 2) for (const p of element.querySelectorAll('.formula [data-id]')) { p.classList.add('on'); p.classList.remove('lit'); }
    const note = (o, fresh) => { for (const li of notes.children) li.className = ''; notes.append(noted(o, fresh ? 'new' : '')); more(); if (fresh) words.scrollTop = words.scrollHeight; if (!whole) told(`«${o[0]}»: ${o[1]}`); };
    if (i === 1) { say(sheet.same); if (!whole) { sound('stamp', { delay: .5 }); told(sheet.same); } }
    if (i === 2) { for (const n of sheet.asked) note(n); sound('note', { gain: .5 }); }
    if (!i) for (const [k, step] of sheet.steps.entries()) {
      if (whole) { note(step.note); continue; }
      /* The pieces of the line come one after the other, each with its note, and stay: one E when he has read them all. */
      for (const p of words.querySelectorAll('[data-id]')) p.classList.toggle('lit', step.show.includes(p.dataset.id));
      for (const p of element.querySelectorAll('.formula .lit')) p.classList.add('on');
      note(step.note, true); sound('note', { gain: .5 }); if (k < sheet.steps.length - 1) await beat(1 + step.note.join('').length * .03);
    }
    more();
  }
  /** From this page on to the last. What he has read before stands there whole. */
  async function read(i) {
    while (i < PAGES) {
      await lay(i, i < page);
      if (await hear('next', '', READ, { choice: GO, turn: i > 0 || 'away' }) === BACK) { i--; continue; }
      if (++i > page) { page = i; store(); }
    }
    for (const p of words.querySelectorAll('[data-id]')) { p.classList.add('on'); p.classList.remove('lit'); }
    element.classList.remove('same');
  }

  /* ----- what a mistake would do: the dot reads the word that shows it ----- */
  async function show(word, { start = M.start, finals = M.finals, moves = M.moves, drawn = mine.finals } = {}) {
    const path = []; let q = start;
    for (const l of word) { const m = moves.find(m => m[0] === q && m[1] === l); path.push(m); q = m[2]; }
    put({ start, finals: drawn, moves: [...mine.moves.filter(m => !path.some(p => p[0] === m[0] && p[1] === m[1])), ...path] });
    run.hidden = false; run.className = 'run';
    const cells = i => { run.innerHTML = `${word ? [...word].map((l, k) => `<b class="${k === i ? 'at' : k < i ? 'read' : ''}">${l}</b>`).join('') : '<b class="read">ε</b>'}<i></i>`; };
    cells(0); drawing.token(start); await s.wait(.7);
    q = start;
    for (const [i, l] of [...word].entries()) { cells(i); sound(l); q = await drawing.step(q, l) ?? q; await s.wait(.15); }
    const yes = finals.includes(q);
    cells(word.length); run.lastElementChild.textContent = yes ? 'ΝΑΙ' : 'ΟΧΙ'; run.classList.add(yes ? 'yes' : 'no'); sound(yes ? 'yes' : 'no');
    await s.wait(.5);
  }
  const wipe = () => { say(); run.hidden = true; drawing.token(null); drawing.light(null); };
  /** The same mistake once more: what goes wrong and why, then the rule in other words, then the circle. From the third time on that circle is lit. */
  function wrong(key, first) { const [rule, circle] = sheet.help?.[key] ?? [], n = tries[key] = (tries[key] ?? 0) + 1, text = n > 2 && circle || n > 1 && rule || first; store(); say(text, 'bad'); told(text); }
  const shine = (key, ids) => { const yes = tries[key] > 2; if (yes) drawing.light({ states: ids }, 'good'); floor?.hint?.(yes ? { state: ids[0] } : null); };

  /* ----- the three questions ----- */
  async function askStart() {
    while (!mine.start) {
      shine('start', [M.start]);
      const id = await wait('circle', 'Ποια είναι η αρχική;', ['Στάσου στην αρχική κατάσταση: E', 'Άγγιξε την αρχική κατάσταση στο χαρτί', 'Διάλεξε την αρχική κατάσταση: E'], { what: sheet.terms?.start });
      wipe(); mine.start = id; draw(); sound('mark');
      if (id === M.start) { store(); light({ start: id }); floor?.show?.({ start: true }); floor?.hint?.(null); await s.wait(.6); return; }
      clean.start = false; drawing.light({ states: [id] }, 'bad'); sound('blame');
      const w = sheet.wrong?.start?.[id] ?? tells(M, { start: id }, sheet.verdict); await s.wait(.5); if (w) await show(w.word, { start: id });
      mine.start = null; wrong('start', w?.says ?? `Η μηχανή στο δάπεδο ξεκινάει από το ${name(M.start)}.`); draw();
    }
  }
  async function askFinals() {
    for (;;) {
      const left = M.finals.filter(q => !mine.finals.includes(q)), count = ['', 'μία', 'δύο', 'τρεις', 'τέσσερις'][left.length] ?? left.length;
      if (!left.length) { floor?.show?.({ finals: true }); floor?.hint?.(null); return; }
      shine('finals', left);
      const id = await wait('circle', `Ποιες είναι οι τελικές; ${mine.finals.length ? left.length > 1 ? 'Άλλες' : 'Άλλη' : 'Είναι'} ${count}.`, ['Στάσου σε τελική κατάσταση: E', 'Άγγιξε μια τελική κατάσταση στο χαρτί', 'Διάλεξε μια τελική κατάσταση: E'], { what: sheet.terms?.finals });
      wipe();
      if (mine.finals.includes(id)) { say(`Το ${name(id)} έχει ήδη διπλό κύκλο.`); continue; }
      mine.finals.push(id); draw(); sound('mark');
      if (M.finals.includes(id)) { store(); light({ final: id }); await s.wait(.5); continue; }
      clean.finals = false; drawing.light({ states: [id] }, 'bad'); sound('blame');
      const w = sheet.wrong?.final?.[id] ?? tells(M, { finals: [...M.finals, id] }, sheet.verdict); await s.wait(.5); if (w) await show(w.word, { finals: [...M.finals, id] });
      mine.finals = mine.finals.filter(q => q !== id); wrong('finals', w?.says ?? `Στο ${name(id)} η μηχανή λέει ΟΧΙ.`); draw(); drawing.token(null);
    }
  }
  /** Where does this arrow lead? He goes to the circle, or touches it. What he says is drawn, and a word shows whether it can be so. */
  async function askArrow([from, l, to]) {
    const what = machine.words?.[l], where = `το βέλος ${l} από το ${name(from)}`, key = `${from} ${l}`;
    for (;;) {
      drawing.light(null); shine(key, [to]); drawing.stub(from, l); drawing.token(from);
      const id = await wait('circle', `Είσαι στο ${name(from)} και ${finds ? 'έρχεται' : 'διαβάζεις'} ${l}${what ? `, δηλαδή ${what}` : ''}. ${finds ? 'Αλλάζει κάτι από εδώ και πέρα;' : 'Σε ποια κατάσταση πρέπει να πας;'}`, [`Στάσου εκεί που πάει ${where}: E`, `Άγγιξε εκεί που πάει ${where}`, `Διάλεξε πού πάει ${where}: E`], { what: finds && sheet.terms.arrow, first: from });
      wipe(); drawing.stub(null); const fresh = id === place();
      if (id === to) {
        mine.moves.push([from, l, to]); store(); draw(); sound('mark'); if (fresh) { say(sheet.comes[to], 'good'); told(sheet.comes[to]); } drawing.light({ arrows: [[from, l]] }, 'good'); light({ arrow: [from, l] }); floor?.hint?.(null);
        await s.wait(.7); drawing.light(null); return;
      }
      clean.arrows = false; sound('blame'); draw([[from, l, id]]); drawing.light({ arrows: [[from, l]] }, 'bad'); await s.wait(.6);
      const moves = M.moves.map(m => m[0] === from && m[1] === l ? [from, l, id] : m), w = fresh ? null : tells(M, { moves }, sheet.verdict);
      if (w) await show(w.word, { moves });
      wrong(key, w ? w.says : fresh ? sheet.needless : `Αυτό το βέλος δεν πάει στο ${name(id)}.`); draw();
    }
  }

  function remove() {
    if (gone) return;
    gone = true; goal = null; light(null); floor?.show?.({ start: true, finals: true, rails: true, sockets: true }); floor?.hint?.(null);
    drawing.remove(); element.remove(); root.removeAttribute('data-exam');
    game.keys(null); game.quiet(false); if (!floor) game.hero.freeze(false);
  }

  return {
    element, remove,
    get goal() { return goal; },
    leave() { if (left || gone) return; left = true; if (ask) got = AWAY; },
    async write(scene) {
      try { return await fill(scene); } catch (e) { if (e !== AWAY) throw e; }
      element.classList.add('away'); light(null); sound('page'); await s.wait(.5); remove();
      return null;
    }
  };
  async function fill(scene) {
    s = scene; load();
    goal = 'Διάβασε το χαρτί'; game.quiet(true); game.keys(keys, { free: !floor }); floor?.may?.({ arrows: false, centre: null }); if (!floor) game.hero.freeze('calm');
    root.setAttribute('data-exam', ''); root.querySelector('.hud').append(element);
    sound('page'); requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add('on')));
    const again = page >= PAGES;   /* he was writing already */
    if (again) { for (const p of element.querySelectorAll('.formula [data-id]')) p.classList.add('on'); phase('draw'); draw(); }
    await s.wait(.7);
    await read(page);

    /* The circles, in pencil. */
    phase('draw'); floor?.show?.({ start: !!mine.start, finals: mine.finals.length === M.finals.length, rails: false, sockets: false }); await s.wait(.25); draw();
    const begins = finds ? !mine.moves.length : !mine.start; if (finds) { mine.start = M.start; draw(); }
    if (begins) { say(sheet.named, finds ? 'good' : ''); if (!again) { told(sheet.named); for (const t of Object.values(sheet.terms ?? {})) told(t); } }   /* it stands there while the first question is asked */
    const has = m => mine.moves.some(o => o.join() === m.join()), given = async asked => { for (const m of M.moves.filter(m => there(m[0]) && !asked(m) && !has(m))) { mine.moves.push(m); draw(); sound('note', { gain: .4 }); light({ arrow: [m[0], m[1]] }); await s.wait(.55); } store(); };
    if (finds) {
      const asked = ([from, l]) => finds.some(f => f[0] === from && f[1] === l);
      for (const [from, l] of finds) { const m = M.moves.find(m => m[0] === from && m[1] === l); if (!has(m)) await askArrow(m); await given(asked); }
      await s.wait(.6); wipe();
    } else {
      await askStart(); await askFinals();
      const asked = ([from, , to]) => sheet.blank.some(b => b[0] === from && b[1] === to); await given(asked);
      for (const m of sheet.blank.flatMap(([from, to]) => M.moves.filter(m => m[0] === from && m[2] === to))) if (!has(m)) await askArrow(m);
      floor?.show?.({ rails: true });
      await wait('next', '', ['Γράψε την απάντηση: E', 'Γράψε την απάντηση', 'Γράψε την απάντηση: E'], { choice: 'Γράψε την απάντηση' });
    }
    onWritten?.(); phase('said'); $('.yes').hidden = false; drawing.el.setAttribute('aria-label', $('.yes').textContent); sound('stamp', { delay: .3 });
    await s.wait(1); await wait('next', '', ['Δίπλωσε το χαρτί: E', 'Δίπλωσε το χαρτί', 'Δίπλωσε το χαρτί: E'], { choice: 'Δίπλωσέ το' });
    element.classList.add('away'); light(null); sound('page'); await s.wait(.5); remove();
    return { ...clean };
  }
}

export function finished(sheet, machine) {
  const M = flat(machine, { names: sheet.names }), element = el('article', 'exam-sheet written on', `${printed(sheet)}<p class="yes">${sheet.answer}</p><div class="plan"></div>`), $ = q => element.querySelector(q);
  const drawing = createDrawing({ states: M.states, alphabet: M.alphabet, may: M.may, pad: .35, tall: sheet.tall });
  element.dataset.phase = 'read'; $('.asks').hidden = false; $('.plan').append(drawing.el); $('.notes').append(...[...sheet.steps.map(s => s.note), ...sheet.asked ?? []].map(n => noted(n))); element.append($('.notes'));
  drawing.el.setAttribute('aria-label', `${sheet.answer} ${sheet.title}`); drawing.set(M);
  return { element, remove() { drawing.remove(); element.remove(); } };
}

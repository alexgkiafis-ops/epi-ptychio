/* The sheet of an exam question, written by the player on a machine he has already built (docs/places/coast.md, 6, moment 10). Style: exam.css. For play:

     import { createExam } from '../../../ui/exam.js';
     import { JUNE_1A } from '../sheets/june.js';                 what is printed on the sheet, and what each mistake gets to hear
     const got = await game.scene('sheet', async s => {
       paper = createExam(game, JUNE_1A, TOLLS, { floor });       TOLLS: { states: [{ id, name, x, y, loop }], alphabet, start, finals, moves, face }
       try { return await paper.write(s); } finally { paper.remove(); paper = null; }
     }, { free: true });
     paper.write(s)     all of moment 10: the sheet comes in and is read, piece by piece, asks for the start, the finals and where
                        some arrows lead, is answered, and folds away. → { start, finals, arrows }: true where the first try was right
     paper.goal         what the goal line has to say at this moment (null: only before and after). Read it in update()
     paper.remove()     gives everything back: keys, pigeon, screen. After write() too
     floor              createFloor() of land/floor.js, the machine finished on it. Its arrows, its > and its double circles go away while the sheet asks for
                        them, so that nobody copies, and each comes back as it is written. The player walks: E on a circle answers. I look at floor.over
                        myself. Nothing else is needed, only that no spot of yours answers E meanwhile. A finger answers on the sheet itself
                        Without a floor the pigeon stands still and keys choose on the sheet: A D and E
     light(what)        if you want to light more: { start: id } { final: id } { arrow: [from, letter] }, or null when the sheet goes
   The sheet has the left half of a wide screen and the lower three fifths of a tall one. The camera is yours (game.frame): the floor belongs
   in what is left. It takes E and keeps messages waiting by itself. No press counts in the first moment after a question appears. */
import './exam.css';
import { createDrawing } from './drawing.js';
import { flat, tells } from './flat.js';
import { maths } from './maths.js';

const GUARD = .55;   /* seconds a question stands there before it can be answered: nobody answers what he has not seen */
const TICK = .03;
const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };

export function createExam(game, sheet, machine, { floor = null, light = () => {} } = {}) {
  const root = document.getElementById('ui'), M = flat(machine, { names: sheet.names }), name = id => M.states.find(q => q.id === id).name;
  const cut = sheet.formula.findIndex(([id]) => id === sheet.over), span = ([id, t]) => `<span${id ? ` data-id="${id}"` : ''}>${maths(t).replace(/^ | $/g, '&nbsp;')}</span>${id === 'bar' ? '<wbr>' : ''}`;
  /* reads: the sheet of the village (coast/village.css) hides the questions of every sheet without this name. */
  const element = el('section', 'exam-sheet reads', `<i class="crease"></i>
    <header><span>${sheet.head}</span><b>${sheet.title}</b><span>${sheet.points}</span><i class="stamp">${sheet.stamp}</i></header>
    <div class="words"><p class="given">${sheet.given}</p><p class="formula">${sheet.formula.slice(0, cut).map(span).join('')}<span class="tail">${sheet.formula.slice(cut).map(span).join('')}<i class="plaque">${maths(sheet.plaque)}</i></span></p>
      <p class="asks" hidden>${sheet.asks.map(([id, t]) => id ? `<u>${t}</u>` : t).join('')}</p><ul class="notes"></ul></div>
    <p class="yes" hidden>${sheet.answer}</p>
    <div class="plan"><p class="run" hidden></p></div>
    <div class="do"><p class="why"></p><div class="now"><b></b><span></span></div></div>`);
  element.dataset.phase = 'read'; element.classList.toggle('walks', !!floor); element.setAttribute('role', 'group'); element.setAttribute('aria-label', `${sheet.title}, ${sheet.head}`);
  const $ = q => element.querySelector(q), notes = $('.notes'), why = $('.why'), row = $('.do .now'), run = $('.run');
  const drawing = createDrawing({ states: M.states, alphabet: M.alphabet, may: [...M.may, ...sheet.blank.flatMap(([from]) => M.states.map(q => [from, q.id]))], pad: .35 });
  drawing.el.setAttribute('aria-label', 'Το αυτόματο που γράφεις'); $('.plan').prepend(drawing.el);

  const mine = { start: null, finals: [], moves: [] };   /* what stands on the sheet */
  const draw = (more = []) => drawing.set({ ...mine, moves: [...mine.moves, ...more] });
  const sound = (n, o) => game.sound(n, o), touch = () => root.dataset.hands === 'touch';
  let s = null, goal = null, ask = null, live = false, got, gone = false;   /* ask: what is being asked: 'next' or 'circle'. live: it may be answered */
  const say = text => { why.innerHTML = maths(text ?? ''); why.classList.toggle('on', !!text); };

  /* ----- a question, and whoever may answer it: a key, a finger, or the feet on the floor ----- */
  let over = null;
  const ring = first => { element.classList.toggle('nobody', !!floor && !first); drawing.pick({ first }).then(id => { if (id && live) got = id; }); };
  function look() { const now = floor.over ?? null; if (now !== over) { over = now; ring(over); if (over) sound('tick'); } }
  /** goals: [with the feet, with a finger, with the keys]. choices: [[label, value]…] buttons instead of circles. */
  async function wait(kind, caption, goals, choices = null) {
    const how = kind === 'circle' ? [el('small', '', floor ? '<kbd>E</kbd> στον κύκλο που στέκεσαι' : '<kbd>A</kbd><kbd>D</kbd> άλλος κύκλος <kbd>E</kbd> αυτός')] : [];
    ask = kind; live = false; got = undefined;
    element.dataset.ask = kind; element.classList.remove('live');
    row.firstElementChild.innerHTML = maths(caption ?? ''); row.lastElementChild.replaceChildren(...how, ...(choices ?? []).map(([label, value, key]) => {
      const b = el('button', '', `${key ? `<kbd>${key}</kbd>` : ''}<b>${maths(label)}</b>`);
      b.tabIndex = -1; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (live) got = value; };
      return b;
    }));
    const say = () => { goal = goals[touch() ? 1 : floor ? 0 : 2]; };
    say();
    await s.wait(kind === 'next' ? GUARD * .6 : GUARD);
    live = true; element.classList.add('live');
    if (kind === 'circle') { over = floor ? floor.over ?? null : null; ring(floor ? over : undefined); }
    while (got === undefined) { if (floor && ask === 'circle') look(); say(); await s.wait(TICK); }
    ask = null; live = false; drawing.cancel(); delete element.dataset.ask; element.classList.remove('live', 'nobody');
    return got;
  }
  const next = (label = 'Συνέχεια', g = 'Διάβασε το χαρτί: E για το επόμενο') => wait('next', '', [g, g.replace(/: E.*/, ''), g], [[label, true, 'E']]);

  /** What comes next on the paper comes by itself after so many seconds, and at once for whoever presses. Nothing goes away meanwhile. */
  async function beat(secs) {
    ask = 'next'; live = false; got = undefined; goal = 'Διάβασε το χαρτί'; row.firstElementChild.innerHTML = ''; row.lastElementChild.replaceChildren();
    for (let t = 0; t < secs && got === undefined; t += TICK) { live = t > GUARD * .6; await s.wait(TICK); }
    ask = null; live = false;
  }

  /* false: this key means what it always does. Whoever is still talking hears it first. */
  const busy = () => !ask || game.ui?.saying;
  const enter = () => {
    if (busy()) return false;
    if (!live) return;
    if (ask === 'next') got = true;
    else if (ask === 'circle') { if (!floor) drawing.choose(); else if (over) got = over; else say('Στάσου πάνω σε έναν κύκλο, και μετά E.'); }
  };
  const side = d => () => busy() ? false : void (live && ask === 'circle' && drawing.move(d) && sound('tick'));
  const keys = floor ? { KeyE: enter, Enter: enter } : { KeyE: enter, Enter: enter, Space: enter, KeyA: side(-1), ArrowLeft: side(-1), KeyD: side(1), ArrowRight: side(1) };
  element.addEventListener('pointerdown', e => { if (live && ask === 'next' && e.pointerType !== 'mouse') got = true; });

  /* ----- what a mistake would do: the dot reads the word that shows it ----- */
  async function show(word, { start = M.start, finals = M.finals, moves = M.moves, drawn = mine.finals } = {}) {
    const path = []; let at = start;
    for (const l of word) { const m = moves.find(m => m[0] === at && m[1] === l); path.push(m); at = m[2]; }
    drawing.set({ start, finals: drawn, moves: [...mine.moves.filter(m => !path.some(p => p[0] === m[0] && p[1] === m[1])), ...path] });
    run.hidden = false; run.className = 'run';
    const cells = i => { run.innerHTML = `${word ? [...word].map((l, k) => `<b class="${k === i ? 'at' : k < i ? 'read' : ''}">${l}</b>`).join('') : '<b class="read">ε</b>'}<i></i>`; };
    cells(0); drawing.token(start); await s.wait(.7);
    at = start;
    for (const [i, l] of [...word].entries()) { cells(i); sound(l); at = await drawing.step(at, l) ?? at; await s.wait(.15); }
    const yes = finals.includes(at);
    cells(word.length); run.lastElementChild.textContent = yes ? 'ΝΑΙ' : 'ΟΧΙ'; run.classList.add(yes ? 'yes' : 'no'); sound(yes ? 'yes' : 'no');
    await s.wait(.5);
  }
  const clean = () => { say(); run.hidden = true; drawing.token(null); drawing.light(null); };

  /* ----- the three questions ----- */
  async function askStart() {
    let first = true;
    for (;;) {
      const id = await wait('circle', 'Ποια είναι η αρχική;', ['Στάσου στην αρχική κατάσταση: E', 'Άγγιξε την αρχική κατάσταση στο χαρτί', 'Διάλεξε την αρχική κατάσταση: E']);
      clean(); mine.start = id; draw(); sound('mark');
      if (id === M.start) { light({ start: id }); floor?.show?.({ start: true }); await s.wait(.6); return first; }
      first = false; drawing.light({ states: [id] }, 'bad'); sound('blame');
      const w = sheet.wrong?.start?.[id] ?? tells(M, { start: id }); await s.wait(.5); if (w) await show(w.word, { start: id }); say(w?.says ?? `Η μηχανή στο δάπεδο ξεκινάει από το ${name(M.start)}.`); mine.start = null; draw();
    }
  }
  async function askFinals() {
    let first = true;
    for (;;) {
      const bad = mine.finals.find(q => !M.finals.includes(q)), left = M.finals.filter(q => !mine.finals.includes(q)).length;
      if (!bad && !left) { floor?.show?.({ finals: true }); return first; }
      const count = n => ['', 'μία', 'δύο', 'τρεις', 'τέσσερις'][n] ?? n, lift = bad && `Ξαναπάτα το ${name(bad)}: δεν είναι τελική`;
      const id = await wait('circle', lift || `Ποιες είναι οι τελικές; ${mine.finals.length ? left > 1 ? 'Άλλες' : 'Άλλη' : 'Είναι'} ${count(left)}.`,
        lift ? [`Πάτα ξανά E στο ${name(bad)}: δεν είναι τελική`, `Άγγιξε ξανά το ${name(bad)}: δεν είναι τελική`, `Πάτα ξανά E στο ${name(bad)}: δεν είναι τελική`] : ['Στάσου σε τελική κατάσταση: E', 'Άγγιξε μια τελική κατάσταση στο χαρτί', 'Διάλεξε μια τελική κατάσταση: E']);
      clean();
      if (id === bad) { mine.finals = mine.finals.filter(q => q !== id); draw(); sound('unmark'); await s.wait(.3); continue; }
      if (mine.finals.includes(id)) { say(`Το ${name(id)} έχει ήδη διπλό κύκλο.`); if (bad) drawing.light({ states: [bad] }, 'bad'); continue; }
      mine.finals.push(id); draw(); sound('mark');
      if (M.finals.includes(id)) { light({ final: id }); await s.wait(.5); if (bad) drawing.light({ states: [bad] }, 'bad'); continue; }
      first = false; drawing.light({ states: [id] }, 'bad'); sound('blame');
      const w = sheet.wrong?.final?.[id] ?? tells(M, { finals: [...M.finals, id] }); await s.wait(.5); if (w) await show(w.word, { finals: [...M.finals, id] }); say(w?.says ?? `Στο ${name(id)} η μηχανή λέει ΟΧΙ.`); draw(); drawing.token(null); drawing.light({ states: [id] }, 'bad');
    }
  }
  /** Where does this arrow lead? He goes to the circle, or touches it. What he says is drawn, and a word shows whether it can be so. */
  async function askArrow([from, l]) {
    const to = M.moves.find(m => m[0] === from && m[1] === l)[2], what = machine.words?.[l], where = `το βέλος ${l} από το ${name(from)}`;
    let first = true;
    for (;;) {
      drawing.light(null); drawing.stub(from, l); drawing.token(from);
      const id = await wait('circle', `Είσαι στο ${name(from)} και έρχεται ${l}${what ? `, δηλαδή ${what}` : ''}. Πού πας;`, [`Στάσου εκεί που πάει ${where}: E`, `Άγγιξε εκεί που πάει ${where}`, `Διάλεξε πού πάει ${where}: E`]);
      clean(); drawing.stub(null);
      if (id === to) {
        mine.moves = [...mine.moves, [from, l, to]]; draw(); sound('mark'); drawing.light({ arrows: [[from, l]] }, 'good'); light({ arrow: [from, l] });
        await s.wait(.7); drawing.light(null); return first;
      }
      first = false; sound('blame'); draw([[from, l, id]]); drawing.light({ arrows: [[from, l]] }, 'bad'); await s.wait(.6);
      const moves = M.moves.map(m => m[0] === from && m[1] === l ? [from, l, id] : m), w = tells(M, { moves });
      if (w) await show(w.word, { moves });
      say(w ? `Έτσι, ${w.says[0].toLowerCase()}${w.says.slice(1)}` : `Αυτό το βέλος δεν πάει στο ${name(id)}.`); draw();
    }
  }

  function remove() {
    if (gone) return;
    gone = true; goal = null; light(null); floor?.show?.({ start: true, finals: true, rails: true, sockets: true });
    drawing.remove(); element.remove(); root.removeAttribute('data-exam');
    game.keys(null); game.quiet(false); if (!floor) game.hero.freeze(false);
  }

  return {
    element, remove,
    get goal() { return goal; },
    async write(scene) {
      s = scene;
      const note = ([sign, words]) => { for (const li of notes.children) li.className = ''; notes.append(el('li', 'new', `<b>${maths(sign)}</b><span>${maths(words)}</span>`)); };
      goal = 'Διάβασε το χαρτί'; game.quiet(true); game.keys(keys, { free: !floor }); floor?.may?.({ arrows: false, centre: null }); if (!floor) game.hero.freeze('calm');
      root.setAttribute('data-exam', ''); root.querySelector('.hud').append(element);
      sound('page'); requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add('on')));
      await s.wait(.7);

      /* 1. It is read. The pieces of the line come one after the other, each with its note, and stay: one E when he has read them all. */
      for (const [i, step] of sheet.steps.entries()) {
        for (const p of element.querySelectorAll('.formula [data-id]')) p.classList.toggle('lit', step.show.includes(p.dataset.id));
        for (const p of element.querySelectorAll('.formula .lit')) p.classList.add('on');
        note(step.note); sound('note', { gain: .5 }); await (i < sheet.steps.length - 1 ? beat(1.2 + step.note.join('').length * .035) : next());
      }
      for (const p of element.querySelectorAll('.formula .lit')) p.classList.remove('lit');
      /* 2. The notice of the machine slides over it. */
      element.classList.add('same'); sound('stamp', { delay: .5 }); await s.wait(.6); say(sheet.same); await next(); element.classList.remove('same'); say();
      /* 3. The question. */
      notes.replaceChildren(); $('.asks').hidden = false; for (const n of sheet.asked) note(n); for (const li of notes.children) li.className = ''; sound('note', { gain: .5 }); await next();
      /* 4. The circles, in pencil. */
      element.dataset.phase = 'draw'; floor?.show?.({ start: false, finals: false, rails: false, sockets: false }); await s.wait(.25); draw(); say(sheet.named);   /* it stands there while the first question is asked */

      const start = await askStart(), finals = await askFinals();
      const asked = ([from, , to]) => sheet.blank.some(b => b[0] === from && b[1] === to);
      for (const m of M.moves.filter(m => !asked(m))) { mine.moves.push(m); draw(); sound('note', { gain: .4 }); light({ arrow: [m[0], m[1]] }); await s.wait(.55); }
      let arrows = true;
      for (const m of sheet.blank.flatMap(([from, to]) => M.moves.filter(m => m[0] === from && m[2] === to))) arrows = await askArrow(m) && arrows;
      floor?.show?.({ rails: true });

      await wait('next', '', ['Γράψε την απάντηση: E', 'Γράψε την απάντηση', 'Γράψε την απάντηση: E'], [['Γράψε την απάντηση', true, 'E']]);
      element.dataset.phase = 'said'; $('.yes').hidden = false; drawing.el.setAttribute('aria-label', $('.yes').textContent); sound('stamp', { delay: .3 });
      await s.wait(1); await next('Δίπλωσέ το', 'Δίπλωσε το χαρτί: E');
      element.classList.add('away'); light(null); sound('page'); await s.wait(.5); remove();
      return { start, finals, arrows };
    }
  };
}

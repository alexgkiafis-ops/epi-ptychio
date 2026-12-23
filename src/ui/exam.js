/* The sheet of an exam question, written by the player on a machine he has already built (docs/places/coast.md, 6, moment 10). Style: exam.css. For play:

     import { createExam } from '../../../ui/exam.js';
     import { JUNE_1A } from '../sheets/june.js';                 what is printed on the sheet, and what each mistake gets to hear
     const got = await game.scene('sheet', async s => {
       paper = createExam(game, JUNE_1A, TOLLS, { floor });       TOLLS: { states: [{ id, name, x, y, loop }], alphabet, start, finals, moves, face }
       try { return await paper.write(s); } finally { paper.remove(); paper = null; }
     }, { free: true });
     paper.write(s)     all of moment 10: the sheet comes in, is read piece by piece with E, asks for the start, the finals and three
                        letters, is answered, and folds away. → { start, finals, letters }: true where the first try was right
     paper.goal         what the goal line has to say at this moment (null: only before and after). Read it in update()
     paper.remove()     gives everything back: keys, pigeon, screen. After write() too
     floor              createFloor() of land/floor.js, the machine finished on it. The player walks: E on a disc answers, and so does a step on the plate of
                        a rail. I look at floor.over and floor.where({ plate }) myself, and run floor.shine() along what is being written. Nothing else is
                        needed, only that no spot of yours answers E meanwhile. A finger answers on the sheet itself
                        Without a floor the pigeon stands still and keys choose on the sheet: A D and E, and 1 2 3 for the letters.
                        1 2 3 answer with a floor too, and the letters stand on the sheet if a plate is missing there
     light(what)        if you want to light more: { start: id } { final: id } { arrow: [from, letter] }, or null when the sheet goes
   The sheet has the left half of a wide screen and the lower three fifths of a tall one. The camera is yours (game.frame): the floor belongs
   in what is left. It takes E and keeps messages waiting by itself. No press counts in the first moment after a question appears. */
import './exam.css';
import { createDrawing, merge } from './drawing.js';
import { flat, tells } from './flat.js';
import { maths } from './maths.js';

const GUARD = .55;   /* seconds a question stands there before it can be answered: nobody answers what he has not seen */
const TICK = .03, PLATE = .85, STAND = .9;   /* metres from the middle of a plate. Seconds on it that make it an answer when he was there before the question */
const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));

export function createExam(game, sheet, machine, { floor = null, light = () => {} } = {}) {
  const root = document.getElementById('ui'), M = flat(machine, { names: sheet.names }), arrows = merge(M.moves, M.alphabet), name = id => M.states.find(q => q.id === id).name;
  const cut = sheet.formula.findIndex(([id]) => id === sheet.over), span = ([id, t]) => `<span${id ? ` data-id="${id}"` : ''}>${maths(t).replace(/^ | $/g, '&nbsp;')}</span>${id === 'bar' ? '<wbr>' : ''}`;
  const element = el('section', 'exam-sheet', `<i class="crease"></i>
    <header><span>${sheet.head}</span><b>${sheet.title}</b><span>${sheet.points}</span><i class="stamp">${sheet.stamp}</i></header>
    <div class="words"><p class="given">${sheet.given}</p><p class="formula">${sheet.formula.slice(0, cut).map(span).join('')}<span class="tail">${sheet.formula.slice(cut).map(span).join('')}<i class="plaque">${maths(sheet.plaque)}</i></span></p>
      <p class="asks" hidden>${sheet.asks.map(([id, t]) => id ? `<u>${t}</u>` : t).join('')}</p><ul class="notes"></ul></div>
    <p class="yes" hidden>${sheet.answer}</p>
    <div class="plan"><p class="run" hidden></p></div>
    <div class="do"><p class="why"></p><div class="now"><b></b><span></span></div></div>`);
  element.dataset.phase = 'read'; element.classList.toggle('walks', !!floor); element.setAttribute('role', 'group'); element.setAttribute('aria-label', `${sheet.title}, ${sheet.head}`);
  const $ = q => element.querySelector(q), notes = $('.notes'), why = $('.why'), row = $('.do .now'), run = $('.run');
  const drawing = createDrawing({ states: M.states, alphabet: M.alphabet, may: M.may, pad: .35 });
  drawing.el.setAttribute('aria-label', 'Το αυτόματο που γράφεις'); $('.plan').prepend(drawing.el);

  const mine = { start: null, finals: [], moves: [] };   /* what stands on the sheet */
  const draw = (more = []) => drawing.set({ ...mine, moves: [...mine.moves, ...more] });
  const sound = (n, o) => game.sound(n, o), touch = () => root.dataset.hands === 'touch';
  let s = null, goal = null, ask = null, live = false, got, gone = false;   /* ask: what is being asked: 'next', 'circle' or 'letter'. live: it may be answered */
  const say = text => { why.innerHTML = maths(text ?? ''); why.classList.toggle('on', !!text); };

  /* ----- a question, and whoever may answer it: a key, a finger, or the feet on the floor ----- */
  let over = null, trod = null, last = null, stood = 0;
  const ring = first => { element.classList.toggle('nobody', !!floor && !first); drawing.pick({ first }).then(id => { if (id && live) got = id; }); };
  /** Has the floor a plate for every arrow? Without one of them the letters are chosen on the sheet: nobody may be left with a question he cannot answer. */
  const plates = () => !!floor && M.moves.every(m => floor.where({ plate: [m[0], m[1]] }));
  /** The arrow of the plate he stands on, or null. */
  function plate() {
    let best = null, near = PLATE;
    for (const a of arrows) for (const l of a.letters) { const p = floor.where({ plate: [a.from, l] }), d = p ? Math.hypot(p.x - game.hero.x, p.z - game.hero.z) : Infinity; if (d < near) { near = d; best = a; } }
    return best;
  }
  function look() {
    if (ask === 'circle') { const now = floor.over ?? null; if (now !== over) { over = now; ring(over); if (over) sound('tick'); } }
    if (ask === 'letter') { const now = plate(); stood = now === trod ? stood + TICK : 0; if (now && (now !== trod || now !== last && stood > STAND)) got = last = now; trod = now; }
  }
  /** goals: [with the feet, with a finger, with the keys]. choices: [[label, value]…] buttons instead of circles. */
  async function wait(kind, caption, goals, choices = null) {
    const how = kind === 'circle' && [el('small', '', floor ? '<kbd>E</kbd> στον κύκλο που στέκεσαι' : '<kbd>A</kbd><kbd>D</kbd> άλλος κύκλος <kbd>E</kbd> αυτός')] || kind === 'letter' && plates() && [el('small', '', 'Πάτα την ίδια ράγα στο δάπεδο')] || [];
    ask = kind; live = false; got = undefined; element.classList.toggle('walks', plates());
    element.dataset.ask = kind; element.classList.remove('live');
    row.firstElementChild.innerHTML = maths(caption ?? ''); row.lastElementChild.replaceChildren(...how, ...(choices ?? []).map(([label, value, key]) => {
      const b = el('button', '', `${key ? `<kbd>${key}</kbd>` : ''}<b>${maths(label)}</b>`);
      b.tabIndex = -1; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (live) got = value; };
      return b;
    }));
    const say = () => { goal = goals[(kind === 'letter' ? element.classList.contains('walks') : floor) && !touch() ? 0 : touch() ? 1 : 2]; };
    say();
    await s.wait(kind === 'next' ? GUARD * .6 : GUARD);
    live = true; element.classList.add('live');
    if (kind === 'circle') { over = floor ? floor.over ?? null : null; ring(floor ? over : undefined); }
    if (floor && kind === 'letter') { trod = plate(); stood = 0; }   /* where he stands already is no answer, unless he stays there: he may have run ahead */
    while (got === undefined) { if (floor) look(); say(); await s.wait(TICK); }
    ask = null; live = false; drawing.cancel(); delete element.dataset.ask; element.classList.remove('live', 'nobody');
    return got;
  }
  const next = (label = 'Συνέχεια', g = 'Διάβασε το χαρτί: E για το επόμενο') => wait('next', '', [g, g.replace(/: E.*/, ''), g], [[label, true, 'E']]);

  /* false: this key means what it always does. Whoever is still talking hears it first. */
  const busy = () => !ask || game.ui?.saying;
  const enter = () => {
    if (busy()) return false;
    if (!live) return;
    if (ask === 'next') got = true;
    else if (ask === 'circle') { if (!floor) drawing.choose(); else if (over) got = over; else say('Στάσου πάνω σε έναν κύκλο, και μετά E.'); }
  };
  const side = d => () => busy() ? false : void (live && ask === 'circle' && drawing.move(d) && sound('tick'));
  const digit = i => () => busy() ? false : void (live && ask === 'letter' && choices[i] && (got = choices[i][1]));
  const digits = { Digit1: digit(0), Digit2: digit(1), Digit3: digit(2), Digit4: digit(3) };
  const keys = floor ? { KeyE: enter, Enter: enter, ...digits } : { KeyE: enter, Enter: enter, Space: enter, KeyA: side(-1), ArrowLeft: side(-1), KeyD: side(1), ArrowRight: side(1), ...digits };
  element.addEventListener('pointerdown', e => { if (live && ask === 'next' && e.pointerType !== 'mouse') got = true; });

  /* What may stand on an arrow: each letter by itself, and those that go together somewhere in this machine. */
  const choices = [...M.alphabet.map(l => [l]), ...arrows.map(a => a.letters).filter(l => l.length > 1)].filter((l, i, all) => all.findIndex(o => same(o, l)) === i).slice(0, 4).map((l, i) => [l.join(', '), { letters: l }, i + 1]);

  /* ----- what a mistake would do: the dot reads the word that shows it ----- */
  async function show(word, { start = M.start, finals = M.finals, drawn = mine.finals } = {}) {
    const path = []; let at = start;
    for (const l of word) { const m = M.moves.find(m => m[0] === at && m[1] === l); path.push(m); at = m[2]; }
    drawing.set({ start, finals: drawn, moves: [...mine.moves, ...path] });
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
      if (id === M.start) { light({ start: id }); await s.wait(.6); return first; }
      first = false; drawing.light({ states: [id] }, 'bad'); sound('blame');
      const w = sheet.wrong?.start?.[id] ?? tells(M, { start: id }); await s.wait(.5); if (w) await show(w.word, { start: id }); say(w?.says ?? `Η μηχανή στο δάπεδο ξεκινάει από το ${name(M.start)}.`); mine.start = null; draw();
    }
  }
  async function askFinals() {
    let first = true;
    for (;;) {
      const bad = mine.finals.find(q => !M.finals.includes(q)), left = M.finals.filter(q => !mine.finals.includes(q)).length;
      if (!bad && !left) return first;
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
  const goes = (from, to) => from === to ? `γυρίζει στο ${name(to)}` : `πάει από το ${name(from)} στο ${name(to)}`;
  async function askLetters([from, to]) {
    const a = arrows.find(a => a.from === from && a.to === to), g = 'Πάτα τη ράγα του βέλους με το «?»';
    let first = true;
    for (;;) {
      drawing.light({ arrows: [[from, '?']] });
      const x = await wait('letter', 'Τι γράφει το βέλος με το «?»;', [g, 'Διάλεξε τι γράφει το βέλος με το «?»', 'Διάλεξε τι γράφει το βέλος με το «?»'], choices);
      clean();
      if (x === a || !x.key && same(x.letters, a.letters)) {
        mine.moves = [...mine.moves.filter(m => !(m[0] === from && m[2] === to)), ...a.letters.map(l => [from, l, to])];
        draw(); sound('mark'); drawing.light({ arrows: a.letters.map(l => [from, l]) }, 'good');
        for (const l of a.letters) { floor?.shine?.(from, l); light({ arrow: [from, l] }); }
        await s.wait(.7); drawing.light(null); return first;
      }
      first = false; sound('blame');
      if (x.key) { drawing.light({ arrows: x.letters.map(l => [x.from, l]).concat([[x.from, '?']].filter(() => mine.moves.some(m => m[0] === x.from && m[1] === '?' && m[2] === x.to))) }, 'bad'); say(`Αυτή η ράγα ${goes(x.from, x.to)}. Το «?» ${goes(from, to)}.`); await s.wait(1); continue; }
      const extra = x.letters.find(l => !a.letters.includes(l)), l = extra ?? a.letters.find(l => !x.letters.includes(l)), end = M.moves.find(m => m[0] === from && m[1] === l)[2];
      if (extra && mine.moves.some(m => m[0] === from && m[1] === l)) { drawing.token(from); sound(l); await drawing.step(from, l); await s.wait(.4); drawing.token(null); }
      say(extra ? `Από το ${name(from)}, το ${l} ${from === end ? 'γυρίζει' : 'πάει'} στο ${name(end)}.` : `Και το ${l} από το ${name(from)} ${from === end ? 'γυρίζει' : 'πάει'} στο ${name(end)}. Θέλει κι αυτό το γράμμα του.`);
    }
  }

  function remove() {
    if (gone) return;
    gone = true; goal = null; light(null);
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

      /* 1. It is read, one piece with each E. */
      for (const step of sheet.steps) {
        for (const p of element.querySelectorAll('.formula [data-id]')) p.classList.toggle('lit', step.show.includes(p.dataset.id));
        for (const p of element.querySelectorAll('.formula .lit')) p.classList.add('on');
        note(step.note); sound('note', { gain: .5 }); await next();
      }
      for (const p of element.querySelectorAll('.formula .lit')) p.classList.remove('lit');
      /* 2. The notice of the machine slides over it. */
      element.classList.add('same'); sound('stamp', { delay: .5 }); await s.wait(.6); say(sheet.same); await next(); element.classList.remove('same'); say();
      /* 3. The question. */
      notes.replaceChildren(); $('.asks').hidden = false; for (const n of sheet.asked) note(n); for (const li of notes.children) li.className = ''; sound('note', { gain: .5 }); await next();
      /* 4. The circles, in pencil. */
      element.dataset.phase = 'draw'; await s.wait(.25); draw(); say(sheet.named); await next();
      clean();

      const start = await askStart(), finals = await askFinals();
      const asked = ([from, , to]) => sheet.blank.some(b => b[0] === from && b[1] === to);
      for (const m of M.moves.filter(m => !asked(m))) { mine.moves.push(m); draw(); sound('note', { gain: .4 }); floor?.shine?.(m[0], m[1]); light({ arrow: [m[0], m[1]] }); await s.wait(.55); }
      for (const [from, to] of sheet.blank) mine.moves.push([from, '?', to]);
      draw(); await s.wait(.5);
      let letters = true;
      for (const b of sheet.blank) letters = await askLetters(b) && letters;

      await wait('next', '', ['Γράψε την απάντηση: E', 'Γράψε την απάντηση', 'Γράψε την απάντηση: E'], [['Γράψε την απάντηση', true, 'E']]);
      element.dataset.phase = 'said'; $('.yes').hidden = false; drawing.el.setAttribute('aria-label', $('.yes').textContent); sound('stamp', { delay: .3 });
      await s.wait(1); await next('Δίπλωσέ το', 'Δίπλωσε το χαρτί: E');
      element.classList.add('away'); light(null); sound('page'); await s.wait(.5); remove();
      return { start, finals, letters };
    }
  };
}

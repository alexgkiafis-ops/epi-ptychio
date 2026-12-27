/* The maker shows his table: he says what a thing is, and only then does it move («he started … without having explained what I'm even looking at», the user, 27/12/2026). Then the player plays.
   Between two lines a queue of timed gestures lets E stop on each actual answer.
   The player uses exactly the same hop and answer, even when erasing, typing ahead or returning on foot. */
import { FIXED, ROOM, has, reads } from './rules.js';
import { BANNER, BIG, CALL, KEYS, NO, STARTING as S, TASK, verdict } from './words.js';

export function checkWord(n, previous) {
  return reads(FIXED[n], previous).yes === has(1, previous) ? previous : n === 6 ? 'aabb' : 'aaabbb';
}
/* Another lap on the orange arrows gets a fresh example even if two earlier winners work here too. */
export function model(n, won = new Set()) {
  for (let i = Math.max(3, n / 2); i < ROOM; i += n / 2 - 1) {
    const w = 'a'.repeat(i) + 'b';
    if (!won.has(w)) return w;
  }
}
export function picture(n, word, answer = false, brief = false) {
  const machine = FIXED[n], { run, loop, yes } = reads(machine, word), at = run.at(-1), good = has(1, word), lost = yes !== good;
  const cells = [...word].map((c, i) => ({ c, id: 'w' + i }));
  if (loop) {
    const y = word.slice(loop.p - 1, loop.q);
    loop.circle = run[loop.q];
    for (let j = loop.p - 1; word.startsWith(y, j); j += y.length)
      for (let i = j; i < j + y.length; i++) cells[i].at = 'y';
  }
  const circles = Array.from({ length: n }, (_, j) => ({ says: machine.yes.includes(j + 1) ? 'yes' : 'no', lamp: answer && at === j + 1 }));
  const key = lost ? yes ? 'lost' : 'missed' : brief ? yes ? 'first' : 'shortNo' : yes ? 'kept' : 'no';
  const banner = answer ? { text: BANNER[key], tone: lost ? 'gold' : 'grey' } : null;
  return { cells, machine: { fixed: true, n, circles, arrows: machine.arrows, loop, at, banner },
    tally: word ? verdict(1, word) : '', frame: !word ? 'idle' : good ? 'in' : 'out', yes, lost };
}
export function card(parts, done, skipped = false) {
  return parts ? { want: S.want, why: S.why, parts: S.parts.slice(0, parts).map((text, i) => ({ text, done: i < done })).filter((_, i) => !skipped || i !== 2) } : {};
}

export function createOpening(base, { draw, move, sound, call, pose, flash, cheer, blink, end, walk = () => {}, ready = () => true }) {
  let n = 4, word = '', scene = 'invite', wins = 0, parts = 0, misses = 0, idle = 0, touched = false;
  let pending = [], queue = [], time = 0, current = null, heard = 0, step = -1, answered = {}, started = false, seated = false, row, tried = new Set();
  const won = new Set(), showing = () => scene === 'intro' || scene === 'lesson';
  const playing = () => scene === 'turn' || scene === 'grey';
  const show = (options = {}) => {
    const { ask, brief, key, paint = 1 } = options, p = picture(n, word, ask, brief), m = p.machine;
    if (paint < 1) {
      /* Old columns keep their paint. Only the return from the former last column has to go. */
      const old = i => i % (n / 2) !== 0;
      m.circles.forEach((c, j) => { if (!old(j + 1) && paint < .18) c.says = null; });
      const keep = a => old(a.from) && old(a.to);
      const add = m.arrows.filter(a => !keep(a));
      m.arrows = m.arrows.filter(keep).concat(add.slice(0, Math.max(0, Math.floor((paint - .18) / .82 * add.length))));
    }
    const mine = playing();
    /* While he is still writing, his word is neither right nor wrong. The ✓ and the ✗ come with the answer, and he says what they mean. */
    if (showing() && word && !ask) { p.frame = 'idle'; p.tally = ''; }
    row = { ...base, ...p, n, marks: { you: wins, him: 0 }, opening: scene, key, locked: !!ask,
      intro: scene === 'intro' ? heard + 1 : 0,
      caption: n === 4 && mine && word && !ask ? S.caption(p.yes) : '', pulse: mine && !touched };
    draw(row);
  };
  const after = (seconds, action, stop = false) => queue.push({ seconds, action, stop });
  /* The next frame can already belong to a different hop. Land on the centre even then. */
  function next() { current?.each?.(1); current = queue.shift(); current?.action(); }
  /* Even a hurried check waits for his hands. There is no clock running against him on the way there. */
  const walking = () => (scene === 'check' || scene === 'return') && !ready();
  function tick(dt) {
    if (scene === 'turn' && (idle += dt) >= 40) misses = Math.max(2, misses);
    if (walking() && scene === 'check') return;
    time += dt;
    if (walking()) { time = Math.min(time, current.seconds); return; }
    while (current && time + 1e-8 >= current.seconds) { time = Math.max(0, time - current.seconds); next(); if (walking()) { time = 0; return; } }
    if (!current) {
      time = 0;
      while (!current && pending.length) pending.shift()();
    }
    else current.each?.(time / current.seconds);
  }
  function start() { time = 0; next(); tick(0); }
  function reset() { pending = []; queue = []; current = null; time = 0; }
  function paint() {
    word = '';
    after(.4, () => { show({ paint: 0 }); sound('pop'); }, true);
    const steps = 6;
    for (let i = 1; i <= steps; i++) after(1.2 / steps, () => { show({ paint: i / steps }); sound('brush'); });
  }
  function hop(c, seconds) {
    after(seconds, () => {
      const undo = c === '-', before = row.machine, was = before.at;
      const letter = undo ? word.at(-1) : c;
      word = undo ? word.slice(0, -1) : word + c; answered = {};
      show({ key: undo ? 'down' : c === 'a' ? 'left' : 'right' });
      const { at, loop } = row.machine;
      const edge = { from: undo ? at : was, to: undo ? was : at, c: letter };
      sound(undo ? 'wipe' : 'tile-' + c);
      current.each = f => { const u = Math.min(1, f * seconds / .18); move(edge, undo ? 1 - u : u); };
      current.each(0);
      if (!before.loop && loop) sound('again', { delay: .18 });
    });
  }
  function answer(seconds, brief = false) {
    after(seconds, () => {
      const mine = scene === 'turn', { lost } = picture(n, word);
      if (mine) {
        if (lost) { pending = []; scene = 'gold'; wins++; won.add(word); sound('chalk'); }
        else { scene = 'grey'; misses++; tried.add(word); }
      }
      if (lost) call(mine && wins === 1 ? S.chalk : '');
      answered = { ask: true, brief }; show({ ...answered, key: mine ? null : 'big' });
      sound('stamp'); sound(lost ? 'lost' : 'kept');
      if (scene !== 'check') pose(lost ? 'sad' : 'cheer');
      if (lost) { cheer(); flash('loss'); }
    }, true);
  }
  function turn(text) {
    scene = 'turn'; idle = 0; pose('think'); parts = n / 2 - 1; show(); if (text) call(text);
  }
  const wipe = () => { word = ''; answered = {}; sound('wipe'); show(); };
  /* His lines, and between them what he does. The next line waits for his hands, and his hands wait for the line to be read. */
  const LESSON = ['say', 'say', 'say', 'say', 'say', () => hop('a', .7), 'say', () => { hop('b', .7); answer(.9, true); }, 'say', () => { hop('b', .7); answer(.9, true); }, 'say', 'say',
    () => { after(.4, wipe); hop('a', .7); hop('a', .8); }, 'say', () => { hop('b', .7); answer(1.2); }, 'say'];
  function onward() {
    const next = LESSON[++step];
    if (!next) { reset(); word = ''; answered = {}; sound('wipe'); return turn(S.luck); }
    if (next === 'say') { scene = 'intro'; show(answered); return; }
    scene = 'lesson'; reset(); show(answered); next(); after(0, onward); start();
  }
  function grow() {
    /* Only a submitted word counts, never waiting long enough for a hint or tapping an empty row. */
    if (n === 8 || n === 6 && !tried.size) { scene = 'done'; return end(wins); }
    const test = checkWord(n + 2, word);
    scene = 'paint'; n += 2; parts++; misses = 0; touched = false; tried.clear(); paint();
    walk();
    after(.36, () => { scene = 'check'; pose('push'); show(); }, true);
    for (const c of test) hop(c, .46);
    /* His answer remains lit for the whole walk home, at least as long as the one that beat him. */
    answer(.32); after(.48, () => pose('cheer'));
    after(1.5, () => { scene = 'return'; pose('idle'); show({ ask: true }); walk(); });
    after(0, () => { word = ''; turn(S.check[n]); });
  }
  function sit() {
    seated = started = true; call('');
    if (step < 0) return onward();
    draw(row); if (scene === 'check' && !row.locked) pose('push');
  }
  function go() {
    /* Only a dismissed line counts. Getting up while he speaks leaves that line for the return. */
    if (scene === 'intro') {
      if (seated) { heard++; onward(); }
      return;
    }
    if (scene === 'gold') {
      call(''); reset(); grow();
      if (scene !== 'done') start();
      return;
    }
    if (!playing()) {
      if (!current || walking()) { sound('tock'); return blink('big'); }
      do { next(); } while (current && !current.stop && !walking());
      time = 0; return;
    }
    if (scene === 'grey') { reset(); turn(); }
    if (current) { pending.push(go); return; }
    touched = true; idle = 0; call('');
    if (!word) { sound('tock'); show(); return call(NO.empty); }
    if (n === 4 && word === S.own) { misses++; sound('tock'); return call(S.mine); }
    if (won.has(word)) { misses++; sound('tock'); return call(S.used); }
    if (tried.has(word)) { sound('tock'); return call(CALL.tried); }
    const lost = row.lost;
    /* A win waits for Continue. A rejected copy is not an attempt against the new machine. */
    answer(lost ? Infinity : 1.6); if (!lost) after(0, () => turn()); start();
  }
  function press(way) {
    if (!playing() || way === 'up') { sound('tock'); return blink(way); }
    if (scene === 'grey') { reset(); turn(); }
    touched = true; idle = 0; call('');
    if (current) { pending.push(() => press(way)); return; }
    if (way === 'clear') { word = ''; sound('wipe'); show(); return; }
    if (way === 'down' && !word) { sound('tock'); return blink(way); }
    if (way !== 'down' && word.length === ROOM) { sound('tock'); return call(NO.full); }
    hop(way === 'down' ? '-' : way === 'left' ? 'a' : 'b', .18);
    after(0, () => show()); start();
  }
  /* The table is already visible on the way over. Put the four circles there before he calls. */
  show();
  return {
    arrive() { if (!started) call(S.invite); }, sit, go, press, rise() { seated = false; },
    update(dt) { if (seated && scene !== 'intro') tick(dt); },
    get checking() { return scene === 'paint' || scene === 'check'; },
    get scene() { return scene; }, get started() { return started; }, get busy() { return !!current || seated && scene === 'intro'; }, get row() { return row; },
    goal() { return { ...card(parts, wins), text: !started ? S.feet : !seated ? TASK.back : showing() ? S.watch : scene === 'gold' ? S.score(wins) : playing() ? S.turn(n) : TASK.wait }; },
    hint() { return !playing() || misses < 2 ? '' : misses >= 6 ? S.hint(model(n, won)) : S.hints[+(misses >= 4)]; },
    move() { return { big: !started ? '' : scene === 'gold' || scene === 'intro' ? KEYS.go : playing() || scene === 'lesson' && row?.key === 'big' ? BIG.give : KEYS.faster,
      cross: scene === 'gold' ? null : { left: KEYS.a, right: KEYS.b, down: showing() || !started ? '' : KEYS.wipe }, middle: '', swap: '' }; }
  };
}

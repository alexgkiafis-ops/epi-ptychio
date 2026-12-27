/* The maker goes first. A queue of timed gestures lets E stop on each actual answer.
   The player uses exactly the same hop and answer, even when erasing, typing ahead or returning on foot. */
import { FIXED, ROOM, has, reads } from './rules.js';
import { BANNER, BIG, CALL, KEYS, NO, STARTING as S, TASK, verdict } from './words.js';

export function checkWord(n, previous) {
  return reads(FIXED[n], previous).yes === has(1, previous) ? previous : n === 6 ? 'aabb' : 'aaabbb';
}
export function picture(n, word, answer = false, brief = false) {
  const model = FIXED[n], { run, loop, yes } = reads(model, word), at = run.at(-1), good = has(1, word), lost = yes !== good;
  const cells = [...word].map((c, i) => ({ c, id: 'w' + i }));
  if (loop) {
    const y = word.slice(loop.p - 1, loop.q);
    loop.circle = run[loop.q];
    for (let j = loop.p - 1; word.startsWith(y, j); j += y.length)
      for (let i = j; i < j + y.length; i++) cells[i].at = 'y';
  }
  const circles = Array.from({ length: n }, (_, j) => ({ says: model.yes.includes(j + 1) ? 'yes' : 'no', lamp: answer && at === j + 1 }));
  const key = lost ? yes ? 'lost' : 'missed' : brief ? yes ? 'first' : 'shortNo' : yes ? 'kept' : 'no';
  const banner = answer ? { text: BANNER[key], tone: lost ? 'gold' : 'grey' } : null;
  return { cells, machine: { fixed: true, n, circles, arrows: model.arrows, loop, at, banner },
    tally: word ? verdict(1, word) : '', frame: !word ? 'idle' : good ? 'in' : 'out', yes, lost };
}
export function card(parts, done, skipped = false) {
  return parts ? { want: S.want, why: S.why, parts: S.parts.slice(0, parts).map((text, i) => ({ text, done: i < done })).filter((_, i) => !skipped || i !== 2) } : {};
}

export function createOpening(base, { draw, move, sound, call, pose, flash, cheer, blink, end, walk = () => {}, ready = () => true }) {
  let n = 4, word = '', scene = 'outside', wins = 0, parts = 0, misses = 0, idle = 0, touched = false;
  let pending = [], queue = [], time = 0, current = null, started = false, seated = false, row, tried = new Set();
  const playing = () => scene === 'turn' || scene === 'grey';
  const show = (options = {}) => {
    const { ask, brief, key, paint = 1 } = options, p = picture(n, word, ask, brief), m = p.machine;
    if (paint < 1) {
      /* Old columns keep their paint. Only the return from the former last column has to go. */
      const old = i => n > 4 && i % (n / 2) !== 0;
      m.circles.forEach((c, j) => { if (!old(j + 1) && paint < .18) c.says = null; });
      const keep = a => old(a.from) && old(a.to);
      const add = m.arrows.filter(a => !keep(a));
      m.arrows = m.arrows.filter(keep).concat(add.slice(0, Math.max(0, Math.floor((paint - .18) / .82 * add.length))));
    }
    const mine = playing();
    row = { ...base, ...p, n, marks: { you: wins, him: 0 }, opening: scene, key, locked: !!ask,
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
    after(.4, () => { show({ paint: 0 }); sound('pop'); }, n > 4);
    const steps = n === 4 ? 9 : 6;
    for (let i = 1; i <= steps; i++) after(1.2 / steps, () => { show({ paint: i / steps }); sound('brush'); });
  }
  function hop(c, seconds, quiet = false) {
    after(seconds, () => {
      const undo = c === '-', before = row.machine, was = before.at;
      const letter = undo ? word.at(-1) : c;
      word = undo ? word.slice(0, -1) : word + c;
      show({ key: undo ? 'down' : c === 'a' ? 'left' : 'right' });
      const { at, loop } = row.machine;
      const edge = { from: undo ? at : was, to: undo ? was : at, c: letter };
      sound(undo ? 'wipe' : 'tile-' + c, { gain: quiet ? .4 : 1 });
      current.each = f => { const u = Math.min(1, f * seconds / .18); move(edge, undo ? 1 - u : u); };
      current.each(0);
      if (!before.loop && loop) sound('again', { delay: .18 });
      if (scene === 'lesson' && word === 'ab') flash('board');
    });
  }
  function answer(seconds, brief = false) {
    after(seconds, () => {
      const mine = scene === 'turn', { lost } = picture(n, word);
      if (mine) {
        if (lost) { pending = []; scene = 'gold'; wins++; sound('chalk'); }
        else { scene = 'grey'; misses++; tried.add(word); }
      }
      if (lost) call('');
      show({ ask: true, brief, key: mine ? null : 'big' });
      sound('stamp'); sound(lost ? 'lost' : 'kept');
      if (scene !== 'check') pose(lost ? 'sad' : 'cheer');
      if (lost) { cheer(); flash('loss'); }
    }, true);
  }
  function turn(text) {
    scene = 'turn'; idle = 0; pose('think'); parts = n / 2 - 1; show(); if (text) call(text);
  }
  function lesson() {
    scene = 'lesson'; word = ''; show();
    hop('a', .35); hop('b', .85); answer(1.7, true); hop('b', .9); answer(1.7, true);
    after(.5, () => { pose('point'); flash('mine'); call(S.boast); });
    after(.6, () => show({ key: 'down' }));
    after(0, () => { word = ''; sound('wipe'); show(); });
    hop('a', .4); hop('a', .55); hop('b', .95); answer(2.3);
    after(0, () => { word = ''; sound('wipe'); turn(S.luck); });
    start();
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
  function arrive() {
    if (started) return;
    scene = 'invite'; call(S.invite); paint();
    after(6, () => pose('wave'));
    const alone = () => {
      hop('a', .45, true); hop('b', .75, true);
      after(1.6, () => { show({ ask: true }); sound('stamp', { gain: .4 }); });
      after(3.2, () => { word = ''; show(); }); after(0, alone);
    };
    alone(); start();
  }
  function sit() {
    seated = started = true; call('');
    if (!parts) { reset(); lesson(); } else { draw(row); if (scene === 'check' && !row.locked) pose('push'); }
  }
  function go() {
    if (!playing()) {
      if (!current || walking()) { sound('tock'); return blink('big'); }
      do { next(); } while (current && !current.stop && !walking());
      time = 0; return;
    }
    if (scene === 'grey') { reset(); turn(); }
    if (current) { pending.push(go); return; }
    touched = true; idle = 0; call('');
    if (!word) { sound('tock'); show(); return call(NO.empty); }
    if (tried.has(word)) { sound('tock'); return call(CALL.tried); }
    const lost = row.lost;
    answer(lost ? 2.25 : 1.6); after(0, lost ? grow : () => turn()); start();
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
  return {
    arrive, sit, go, press, rise() { seated = false; if (!started) reset(); },
    update(dt) { if (seated || !started && ready()) tick(dt); },
    get checking() { return scene === 'paint' || scene === 'check'; },
    get scene() { return scene; }, get started() { return started; }, get busy() { return !!current; }, get row() { return row; },
    goal() { return { ...card(parts, wins), text: !started ? S.feet : !seated ? TASK.back : scene === 'lesson' ? S.watch : playing() || scene === 'gold' ? S.turn(n) : TASK.wait }; },
    hint() { return !playing() || misses < 2 ? '' : misses >= 6 ? S.hint('a'.repeat(n / 2) + 'b') : S.hints[+(misses >= 4)]; },
    move() { return { big: scene === 'gold' ? KEYS.go : playing() || scene === 'lesson' && row?.key === 'big' ? BIG.give : KEYS.faster,
      cross: { left: KEYS.a, right: KEYS.b, down: KEYS.wipe }, middle: '', swap: '' }; }
  };
}

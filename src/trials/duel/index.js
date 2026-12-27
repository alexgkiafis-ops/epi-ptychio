/* The first test: the pumping lemma as a duel against the maker. rules.js knows the game, match.js its course and words.js what is said. Here all of it gets a floor (floor.js), a screen (screen.js), keys, feet and time:
   the match gives beats, and they are played one after the other. Whoever does not wait ends them: E goes to the next line or verdict at once, and the picture is then what it would have been.
   A letter that is pressed while he speaks does the same, and is not lost: it comes onto the row when it is the player's turn (kept).
   Nothing is stored. Off the square the round waits; gone from the place it is dropped, and the level and the word stay. */
import { box } from '../../engine/physics.js';
import { hurry } from '../hurry.js';
import { createFloor, POSTS, PLACES, round } from './floor.js';
import { createOpening, card } from './opening.js';
import { createMatch } from './match.js';
import { createScreen } from './screen.js';
import { BESIDE, BIG, CALL, KEYS as BUTTONS, LINE, MENU, PAPERS, SPOTS, STARTING, TASK, speaker } from './words.js';

const HOLD = .6, GAP = .09, WALK = 9;
export async function createTrial({ game, group, at, maker, rest }) {
  const floor = await createFloor({ game, group, rest }), root = document.getElementById('ui'), sound = (name, o) => game.sound(name, o), { hero } = game;
  let opening, skipped = false, said = speaker();
  let match = createMatch(), seated = false, near = false, motor = game.motor, queue = [], cur = null, play = {}, t = 0, held = null, shown = match.show;
  let walks = null, steps = 0, kept = [], due = 0, still = 0, rose = false, paused = false, book = null, page = 0, bubble = '', refusal = false, bound = false;

  /* A call belongs to the maker. On the near square the tail points down to his feet, leaving the row clear. */
  const label = game.label({ text: '', at: o => {
    const back = maker.z > where(PLACES.south).z - 1.5;
    o.x = maker.x; o.y = back ? .1 : (maker.y ?? 0) + maker.model.tall + .25; o.z = maker.z + (back ? .7 : 0); return o;
  }, look: 'speech', far: 60, when: () => near && seated && shown.side === 'north' && !!bubble && !book && innerWidth >= innerHeight });
  const reading = text => 1 + .06 * [...text].length;
  let left = 0;
  function call(raw, wrong = false, level) {
    const text = raw && said(raw, level);
    if (bubble && !text) game.ui.wrote?.({ text: '' });
    refusal = wrong; left = raw === CALL.write ? Infinity : reading(text); bubble = text; screen.call(text, !seated, wrong);
    if (text) { label.set?.(text); game.ui.wrote?.({ who: maker.name, voice: maker.voice, mouth: maker.calls, text }); }
    else if (raw && seated && (wrong || opening)) screen.blink();
  }
  const note = (c, delay = 0, rate = 1, gain = 1) => sound('tile-' + c, { delay, rate, gain });
  const tune = (w, gap, gain) => [...w].forEach((c, i) => note(c, i * gap, 1, gain));
  const line = () => cur?.do === 'line';
  const display = (s, snap = false) => { shown = s; floor.show(s, snap); refresh(); };
  const pace = b => b.pace === 'teach' ? .45 : b.pace === 'slow' ? .28 : .14;
  function move(a, k) { floor.move(a, k); screen.move(a, k); }
  function announce(text) {
    call(text);
    if (text === CALL.paper) floor.flash('sheet');
  }
  /* The green answer stays where it was. Run the new word over it, pausing at the seam
     if the loop is missing and after each return if there are two copies. */
  function trace({ show, trace: { word, run, start, length, k } }) {
    const steps = [];
    for (let j = 0; j <= word.length; j++) {
      if (j === start || k && j > start && j <= start + k * length && (j - start) % length === 0)
        steps.push({ index: j, pause: true });
      if (j < word.length) steps.push({ index: j + 1, from: run[j], to: run[j + 1], c: word[j] });
    }
    let last;
    return { during(seconds) {
      const progress = seconds / .42, step = steps[Math.floor(progress)];
      if (!step) { if (shown !== show) display(show); return; }
      if (step !== last) {
        last = step;
        display({ ...show, read: step.index, machine: { ...show.machine, at: run[step.index], tracing: true } });
        if (step.pause) { floor.flash('loop'); screen.pulse(!k); }
        else note(step.c, 0, 1, .6);
      }
      if (!step.pause) move(step, progress % 1);
    } };
  }
  const PLAY = {
    call(b) {
      announce(b.text);
      /* A call can stay over the next move. Only leave reading time before other words replace it. */
      return { secs: bubble && ['line', 'call', 'unmask'].includes(queue[0]?.do) ? left : 0 };
    },
    line(b) {
      call('');
      if (b.seams) floor.flash();
      if ([...CALL.next, CALL.board, CALL.last, ...CALL.intro, CALL.four].includes(b.text)) floor.flash('board');
      if (b.text === CALL.end[1] && floor.unlock()) sound('pop');
      /* Count speech only when we reach it. Standing up and returning resumes these same words. */
      b.spoken = said(b.text);
      if (b.spoken) game.say({ who: maker, text: b.spoken });
      if (b.trace) return trace(b);
      let blink = b.text === LINE.unmask[0];
      return { during: elapsed => {
        if (blink && (elapsed >= 1.6 || !game.ui.typing)) { blink = false; floor.flash('feet'); }
      } };
    },
    no(b) {
      if (b.text) { call(b.text, true, b.wrong); if (b.wrong) floor.reject(); }
      else screen.blink();
      sound('tock');
    },
    tries() { maker.pose('point'); },
    grow() { sound('pop'); return { secs: .4 }; },
    press(b) { tune(b.y, .09, .65); return { secs: .65 }; },
    send() { sound('stamp'); return { secs: .55 }; },
    lay(b) { note(b.c); maker.pose('point'); return { secs: .32 }; },
    circles({ n }) {
      if (!n) return { secs: .12 };
      let popped = 0; const secs = n * .06 + .15;
      return { secs, each(f) { while (popped < n && popped * .06 <= secs * f) sound('pop', { rate: 1 + popped++ * .085 }); } };
    },
    erase() { sound('wipe'); return { secs: .5 }; },
    spring(b) { sound('tock'); return { secs: .25, each: k => move({ ...b, spring: true }, k) }; },
    lock() { call(''); sound('stamp'); return { secs: .18 }; },
    solid() { call(''); sound('stamp'); return { secs: .18 }; },
    unfold(b) { tune(b.show.cells.map(c => c.c).join(''), .04, .5); return { secs: b.show.demo ? .4 : .45 }; },
    power() { sound('pop'); },
    expand(b) { sound('pop', { rate: 1 + b.n * .085 }); return { secs: .3 }; },
    fold() { sound('wipe'); return { secs: .5 }; },
    count(b) { call(''); sound('again'); tune(b.y, .09, .65); floor.flash('loop'); screen.pulse(); },
    tune() { return { secs: .15 }; },
    step(b) { note(b.c, 0, 1, b.pace === 'fast' ? .6 : .82); return { secs: pace(b), each: k => move(b, k) }; },
    back(b) { sound('again'); if (b.show.line) sound('plank'); return { secs: b.pace === 'fast' ? .25 : .5 }; },
    lamp(b) { if (queue[0]?.tone !== 'gold') sound(b.yes ? 'yes' : 'no'); },
    banner() { return { secs: .12 }; },
    judge(b) {
      if (b.show.demo) call('');
      if (b.lost) { floor.flash('loss'); sound('lost'); hero.act('cheer'); maker.pose('sad'); }
      else if (!b.real) { sound('kept'); maker.pose('cheer'); }
      return { secs: 2.25 };
    },
    same() { return { secs: .25 }; },
    mark() { sound('chalk'); },
    type(b) { if (b.pop) for (let j = 0; j < 3; j++) sound('pop', { delay: j * .15, rate: 1 + j * .1 }); const c = b.c.toLowerCase(); if (b.c === c) note(c); else for (let i = 0; i < 4; i++) note(c, i * .05, 1 + i * .15, .6); },
    wipe() { sound('wipe', { gain: .5 }); },
    unmask() { sound('brush'); return { secs: .6 }; },
    real(b) {
      let count = 0;
      return { secs: 1.2, each(f) {
        const n = Math.min(10, Math.floor(f * 10) + 1);
        if (count === n) return;
        count = n; sound('brush'); display({ ...b.show, machine: { ...b.show.machine, arrows: b.show.machine.arrows.slice(0, n) } });
      } };
    },
    sheet() { sound('paper'); },
    won() { ['a', 'a', 'b', 'b'].forEach((c, i) => note(c, i * .11, [1, 1.26, 1, 1.335][i])); hero.act('cheer'); return { secs: .45 }; },
    level() { call(''); sound('gate'); maker.pose('idle'); return { secs: .45 }; },
    walk() { call(''); change(); return { secs: WALK }; }, set() {}
  };
  function start(b) {
    cur = b;
    if (refusal && b.do !== 'no') call('');
    if (b.do !== 'real') display(b.show, b.do === 'tune' && shown.growing);
    play = PLAY[b.do](b) ?? {};
  }
  function finish() {
    if (cur.do === 'walk') settle();
    if (shown !== cur.show) display(cur.show);
    cur = null;
  }
  function next() {
    if (queue.length) return start(queue.shift());
    t = 0; if (seated) maker.pose(match.phase === 'word' ? 'think' : 'idle'); refresh();
  }
  function run(beats) { queue.push(...beats); if (!cur) { next(); flows(0); } }
  function flows(dt) {
    /* Thinking time belongs to the player. It must not swallow a pop or even a whole walk on the next key. */
    if (!cur || !seated || paused || book) return;
    t += dt;
    while (cur) {
      if (line()) { play.during?.(t); if (game.ui.saying) return; t = 0; }
      else {
        const { secs = 0 } = play; play.each?.(secs ? Math.min(1, t / secs) : 1);
        if (t + 1e-8 < secs) return;
        t = Math.max(0, t - secs);
      }
      finish(); next();
    }
  }
  /* A verdict, a line and the last picture of a demonstration are stops. Never rush through an answer into another move. */
  function hasten() {
    if (cur.do === 'walk') return nothing();
    finish(); t = 0;
    while (queue.length && !['line', 'judge', 'walk', 'tries'].includes(queue[0].do)) {
      /* Even when E hurries the drawing, each half of a new challenge gets its own turn. */
      if (queue[0].do === 'call' && queue[1]?.do === 'call') break;
      const b = queue.shift(); shown = b.show; if (b.do === 'call') announce(b.text);
    }
    display(shown, true); next(); flows(0);
  }

  /* ---------- Feet ---------- */
  let now = false;   /* now: E while somebody is still on his way to his square */
  const mine = () => PLACES[match.side], his = () => PLACES[match.side === 'south' ? 'north' : 'south'], where = p => at(p.x, p.z);
  /** The pigeon goes this way by itself, on its own feet. led(null): the feet are the player's again. */
  function led(points) {
    const { world } = game.place; if (!points) { delete world.beforeDrive; return; }
    points = [...points]; hero.freeze(false);
    world.beforeDrive = (m, want) => {
      while (points.length) { const [p] = points, dx = p.x - m.body.x, dz = p.z - m.body.z, d = Math.hypot(dx, dz); if (d < (points.length > 1 ? .4 : Math.max(.08, m.speed ** 2 / 90))) { points.shift(); continue; } return { ...want, x: dx / d, z: dz / d, jump: false, walking: true }; }
      return { ...want, x: 0, z: 0, jump: false };
    };
  }
  /** Everybody on his square, and the pigeon stays there. */
  function settle() {
    walks = null; const a = where(mine()), b = where(his()); if (seated) { led(null); hero.place(a.x, a.z, mine().yaw); hero.freeze('calm'); }
    if (Math.hypot(maker.x - b.x, maker.z - b.z) > .05 || Math.abs(maker.yaw - his().yaw) > .05) maker.place(b.x, b.z, his().yaw); maker.look('hero');
  }
  const there = (who, p, near = .4) => Math.hypot(who.x - p.x, who.z - p.z) < near;
  let arrived = false;
  async function comes() {
    arrived = false;
    const desk = opening?.checking, place = desk ? PLACES.keys : his();
    const b = where(place), me = ++steps, centre = at(0, 0), north = his() === PLACES.north;
    /* He may be returning from home or already halfway along the side. Never cut across the tiles to catch up. */
    const side = round(maker.x < centre.x ? -1 : 1).map(where);
    if (!north) side.reverse();
    const ahead = p => (maker.z - p.z) * (north ? 1 : -1) > .1;
    /* Keep his feet behind the drawing, even when it takes four columns. */
    const keys = where(PLACES.keys);
    if (north && maker.z < centre.z - 1 && (desk || there(maker, keys))) {
      await maker.walk(keys.x, where(PLACES.north).z, { run: true });
      if (me !== steps) return;
    } else for (const p of side.slice(1, 3)) {
      if (ahead(p)) await maker.walk(p.x, p.z, { run: true });
      if (me !== steps) return;
    }
    await maker.walk(b.x, b.z, { yaw: place.yaw, run: true });
    if (me !== steps) return;
    if (!there(maker, b, .12)) {
      if (!seated) return;
      await maker.walk(b.x, b.z, { yaw: place.yaw, run: true, through: true });
      if (me !== steps) return;
    }
    maker.look(desk ? { x: b.x, y: .9, z: b.z + .7 } : 'hero');
    await waits(() => steps !== me || Math.cos(maker.yaw - place.yaw) > .99);
    if (steps === me) arrived = true;
  }
  const hurries = () => hurry({ view: game.view, maker, to: where(his()), beside: [[8.6, 3], [-8.6, 3], [8.6, 6], [-8.6, 6]].map(([x, z]) => at(x, z)) });
  /** Round the row, each by his own end. */
  async function change() {
    const me = walks = {}, down = match.side === 'south', way = d => { const p = round(d).map(where); return down === (d < 0) ? p.reverse() : p; }; steps++;
    if (seated) led([...way(-1), where(mine())]);
    for (const p of [...way(1), where(his())]) { if (walks !== me) return; await maker.walk(p.x, p.z, { run: true }); }
    await waits(() => walks !== me || !seated || there(hero, where(mine()), .12)); if (walks === me && cur?.do === 'walk') t = WALK;
  }
  /** Onto his square, and then what follows. */
  async function sit(then) {
    if (seated) return; call(''); rose = false; seated = true; paused = true; now = false; const me = walks = {}, a = where(mine()), b = where(his()), from = game.time, late = secs => game.time - from > secs;
    take(); game.panel(screen.strip); screen.up(true); refresh();
    if (!there(hero, a, .12)) { led([a]); await waits(() => walks !== me || there(hero, a, .12) || late(2)); }
    if (walks !== me) return; led(null); hero.place(a.x, a.z, mine().yaw); hero.freeze('calm');
    if (opening) {
      if (!there(maker, where(opening.checking ? PLACES.keys : his()), .12)) comes();
      await waits(() => walks !== me || arrived);
    } else {
      if (!there(maker, b)) comes();
      await waits(() => walks !== me || there(maker, b, now ? 4 : 2) || late(7));
    }
    /* Even on a return from his side, let the camera finish turning before he points. */
    if (opening && (!opening.started || shown.intro)) await waits(() => walks !== me || late(1.05));
    if (walks !== me) return; walks = null; paused = false;
    if (opening) { opening.sit(); if (now && opening.scene === 'lesson') opening.go(); return; }
    const beats = then();
    if (cur) {
      display(shown, true);
      if (line() && cur.spoken) game.say({ who: maker, text: cur.spoken });
      if (cur.do === 'walk') { settle(); t = WALK; }
    } else run(beats);
  }
  const pending = [], waits = when => when() ? Promise.resolve() : new Promise(done => pending.push({ when, done }));
  /* A sheet opened on foot borrows the keys once. A late close, after leaving, owns nothing. */
  function take() { if (!bound) { game.keys(KEYS); bound = true; } }
  function release() { if (bound) { bound = false; game.keys(null); } }
  function rise() {
    if (book) return close();
    if (!seated) return;
    opening?.rise(); screen.hint('');
    if (line() || shown.intro && !paused) game.ui.hush();
    if (shown.intro) { highlight(0); maker.look('hero'); }
    if (shown.won.includes(4)) floor.unlock();
    /* Standing up halfway round gives the feet back right here. He can finish his own walk. */
    if (cur?.do === 'walk') { walks = null; t = WALK; comes(); }
    walks = null; paused = false; led(null); match.rise(!!cur); seated = false; held = null; rose = true; still = 0;
    call(''); screen.up(false); release(); game.panel(null); hero.freeze(false); maker.pose('idle');
  }

  /* ---------- Hands ---------- */
  const watching = () => ['step', 'spring', 'back', 'tries', 'grow', 'expand', 'fold', 'unfold', 'lay', 'press', 'same'].includes(cur?.do) || cur?.do === 'circles' && cur.n;
  /* During consecutive calls the hands already belong to the next move. */
  const available = () => cur?.do === 'call' && queue.every(b => ['call', 'wipe', 'same', 'set', 'circles'].includes(b.do));
  function interrupt() {
    if (!available()) return;
    if (queue.some(b => b.text === CALL.end[1]) && floor.unlock()) sound('pop');
    queue = []; cur = null; t = 0; display(match.show, true);
  }
  function go() {
    if (book) { if (page + 1 === book.pages.length) return close(); page++; sound('paper'); refresh(); return; }
    if (!seated) return;
    if (paused) { now = true; return; }
    if (line() || shown.intro) {
      const { ui } = game;
      if (ui.back) ui.turn(1); else if (ui.typing) ui.finish(); else { ui.hush(); if (opening) opening.go(); else flows(0); }
      return;
    }
    if (opening) return opening.go();
    interrupt();
    if (cur) return hasten();
    if (kept.length) brings(true);
    if (!cur) run(match.go());
  }
  const nothing = () => { sound('tock'); screen.blink(!!cur || !!walks); };
  function brings(all = false) {
    while (kept.length && !cur && seated && !book && !paused && (all || due <= 0)) { due = GAP; run(match.press(kept.shift())); }
  }
  function press(way) {
    if (book || paused || cur?.do === 'walk') return nothing();
    if (opening) {
      if (way === 'down' && ['turn', 'grey'].includes(opening.scene)) held = 0;
      return opening.press(way);
    }
    interrupt();
    /* The next bracket belongs to the player. A letter pressed as he draws must never become a choice. */
    if ((cur && match.adding) || (shown.demo && !line())) return nothing();
    if (cur && !line() && !queue.some(b => ['line', 'judge', 'walk', 'tries'].includes(b.do))) hasten();
    if (kept.length || cur) {
      if (!match.move().cross?.[way] || kept.length >= 24) return nothing();
      kept.push(way); if (cur) go(); return;
    }
    if (match.phase !== 'times' && way === 'down' && match.word.length > 1 && !match.move().intro) held = 0;
    run(match.press(way));
  }
  function lift(way) { if (way === 'down') held = null; }
  function open(level) {
    if (!near || !shown.won.includes(level)) return;
    if (!seated) call('');
    book = match.sheet(level); page = 0; held = null;
    if (!book) return nothing();
    if (!seated) { take(); screen.up(true); }
    sound('paper'); refresh();
  }
  function close() { if (!book) return; book = null; sound('paper'); if (!seated) { release(); screen.up(false); } else refresh(); }
  function swap() {
    if (book) return close();
    if (opening) return nothing();
    if (paused || cur?.do === 'walk') return nothing();
    interrupt();
    if (match.phase === 'over' && shown.won.includes(match.level) && !queue.some(b => b.do === 'line')) return open(match.level);
    if (cur || !match.can) return nothing();
    kept = []; run(match.swap());
  }
  const screen = createScreen({ press, lift, go, rise, swap });
  /* The floor and its drawing share a clock. Repeat the sweep from the row to the two letters
     so even someone who looks up after reading can follow it. */
  let elapsed = 0;
  /* For each of his first lines: what lights up, and how he stands. */
  const ABOUT = [['', 'idle'], ['circles', 'point'], ['board', 'teach'], ['circles', 'show'], ['row', 'point'], ['light', 'talk'], ['light', 'point'], ['light', 'show'], ['light', 'show'], ['', 'cheer'], ['light', 'point'], ['', 'sad']];
  function highlight(line, dt) {
    elapsed = dt === undefined ? 0 : elapsed + dt;
    const [about] = ABOUT[line], topic = about === 'row' && elapsed % 2.4 >= 1.2 ? 'keys' : about;
    const strength = .65 - .35 * Math.cos(elapsed * Math.PI / .6);
    floor.highlight(topic, strength); screen.highlight(topic, strength);
  }
  function first() {
    function draw(s) {
      if (s.intro || shown.intro) {
        highlight(s.intro);
        maker.look(s.intro === 1 || s.intro > 4 && ABOUT[s.intro][0] === 'light' ? { ...at(0, -1.65), y: 0 } : 'hero');
        if (s.intro) maker.pose(ABOUT[s.intro][1]);
        if (s.intro) game.say({ who: maker, text: STARTING.intro[s.intro - 1] });
      }
      if (s.opening === 'check' && s.key) {
        const key = s.key === 'left' ? -1 : s.key === 'right' ? 0 : 1;
        maker.face(maker.x + key * PLACES.keys.step, maker.z + PLACES.keys.reach);
      }
      display(s, s.opening === 'invite');
    }
    return createOpening(match.show, { draw, move, sound, call, walk: comes, ready: () => arrived, pose: p => maker.pose(p), flash: floor.flash,
      cheer: () => hero.act('cheer'), blink: screen.miss, end(wins) {
        skipped = wins === 2;
        match = createMatch(0, wins);
        opening = null; held = null; screen.hint(''); call('');
        const loss = { ...shown, opening: null, stage: 3, done: 3 };
        const empty = { ...match.show, stage: 3, done: 3, marks: loss.marks };
        run([...LINE.erase.map(text => ({ do: 'line', text, show: loss })), { do: 'erase', show: empty }, ...match.stand()]);
      } });
  }
  opening = first(); await rest();
  const way = w => ({ down: () => press(w), up: () => lift(w) });
  const KEYS = { KeyA: way('left'), KeyD: way('right'), KeyW: way('up'), KeyS: way('down'), Backspace: way('down'), KeyB: () => match.phase === 'times' ? nothing() : press('right'), KeyE: go, Enter: go, NumpadEnter: go, Space: go, KeyQ: rise, KeyC: swap };
  function refresh() {
    if (seated || book) screen.show(shown, opening?.move() ?? match.move(), { busy: !available() && (!!cur || !!walks || paused), beat: cur, walking: watching(), line: line(), book, page });
  }

  /* ---------- What the floor asks ---------- */
  function visit() {
    if (motor === game.motor) return;
    leave(); motor = game.motor; queue = []; kept = []; cur = book = held = walks = null; seated = paused = rose = false; t = still = 0;
    if (opening) return;
    screen.up(false); call(''); match.away(); shown = match.show; floor.show(shown, true);
  }
  let chatting = false;
  function leave() {
    if (chatting && game.ui.saying) game.ui.hush();
    chatting = false;
    close(); rise(); walks = null; steps++; near = false; rose = false; still = 0;
    opening?.rise(); screen.hint(''); release(); screen.up(false); call(''); floor.prompt(null);
  }
  const resume = {
    id: 'duel-resume', get x() { return where(mine()).x; }, get z() { return where(mine()).z; },
    reach: 1.3, verb: BUTTONS.go, get title() { return BIG.level(match.level); },
    when: () => near && rose && !seated && !book, do: () => { if (resume.when()) void sit(() => match.stand()); }
  };
  const levels = PLACES.levels.map((p, i) => {
    const k = i + 1, active = () => match.begun && match.phase !== 'over';
    const when = () => near && !seated && !book && shown.won.includes(1) && (k <= 4 || floor.extra);
    return { id: 'duel-level-' + k, ...at(p.x, p.z), reach: .95, when,
      get verb() {
        const { you, him } = shown.marks;
        return !match.offers(k) ? SPOTS.closed : active() && (shown.cells.length || you || him) ? SPOTS.wipe : SPOTS.play;
      },
      get title() { return active() && k === match.level ? SPOTS.reset(k) : BIG.level(k); },
      do() {
        if (!when()) return;
        if (!match.offers(k)) { sound('tock'); return call(CALL.closed(match.won.length + 1)); }
        queue = []; kept = []; cur = null; t = 0; call('');
        queue = match.choose(k).filter(b => b.do !== 'walk'); comes(); void sit(() => []);
      }
    };
  });
  const talk = maker.spot({ id: 'duel-maker', when: () => near && !seated && !book && !there(hero, where(mine()), 1.3), do: () => {
    call('');
    const text = said(opening?.started ? BESIDE.round : match.all && match.phase === 'over' ? BESIDE.all : match.begun && match.phase !== 'over' && match.phase !== 'idle' ? BESIDE.round : BESIDE.idle);
    if (text) { chatting = true; game.say({ who: maker, text }); }
    else { sound('tock'); maker.pose('wave'); }
  } });
  const view = (across, z = -1, pitch = .672) => { const p = at(0, z); return { yaw: Math.PI, pitch, reach: 9.96, across, up: .4, about: { x: p.x, z: p.z, k: 1 } }; };
  const VIEW = view(11.9), TALL = view(12.5, -1.35, .76);
  /* On a short phone the drawing takes the right third. Keep the whole row to its left. */
  const WIDE = view(12.5, -1.15, .75);
  WIDE.about.x += 1.15; WIDE.reach = 12.35;
  return {
    spots: [talk, resume, ...levels], solids: POSTS.map(u => {
      const { x, z } = at(u, -4.97);
      return box(x - .07, x + .07, z - .05, z + .05, 0, 3.8, { cam: false });
    }),
    view: (w, h) => seated ? w < h ? TALL : h <= 500 ? WIDE : VIEW : null,
    goal() {
      const p = where(mine()), g = match.task(false, root.dataset.hands === 'touch');
      const at = seated ? null : { x: p.x, y: 1.4, z: p.z };
      if (opening && paused && (!opening.started || shown.intro)) return { text: STARTING.watch };
      if (opening) return { ...opening.goal(), at, ...(rose && there(hero, p, 1.3) && { text: root.dataset.hands === 'touch' ? TASK.resumeTouch : TASK.resume }) };
      return { ...card(shown.stage, shown.done, skipped), ...(shown.level === 1 && shown.bar && !shown.compare && { why: TASK.reason }), text: !seated ? rose && there(hero, p, 1.3) ? root.dataset.hands === 'touch' ? TASK.resumeTouch : TASK.resume : there(hero, p, 1.3) ? TASK.settle : g.text
        : line() ? TASK.hear : cur?.do === 'walk' ? TASK.walks
        : shown.stage === 3 && ['lock', 'tune', 'step', 'spring', 'back', 'lamp', 'banner', 'judge'].includes(cur?.do) ? TASK.paint
        : watching() ? shown.demo || cur.do !== 'step' ? TASK.wait : TASK.look
        : cur && !available() ? TASK.hear : paused ? TASK.settle : g.text, at: seated ? null : { x: p.x, y: 1.4, z: p.z } };
    },
    enter() { visit(); near = true; hurries(); comes(); opening?.arrive(); },
    leave,
    update(dt) {
      visit(); if (!game.ui.saying) chatting = false;
      if (book) return;
      if (bubble && (left -= dt) <= 0) call('');
      for (let i = pending.length; i--;) if (pending[i].when()) pending.splice(i, 1)[0].done();
      if (near) floor.prompt(seated ? null : match.side, game.time);
      if (near && !seated) {
        const close = there(hero, where(mine()), 1.3);
        if (!close) rose = false;
        still = close && !rose && !game.ui.saying && game.motor.speed < .12 ? still + dt : 0;
        if (still >= .4) { still = 0; sound('stamp', { rate: .7 }); void sit(() => match.stand()); }
      }
      if (opening && near && !paused && !chatting) {
        if (seated && shown.intro) {
          if (!there(hero, where(mine()), 1.3)) return rise();
          if (!game.ui.saying) opening.go();
          else highlight(shown.intro, dt);
        }
        floor.update(dt); opening.update(dt);
        if (opening && seated) {
          screen.hint(opening.hint());
          if (held !== null && (held += dt) > HOLD) { held = null; opening.press('clear'); }
        }
        return;
      }
      if (!seated) { if (near) floor.update(dt); return; }
      due -= dt; brings();
      if (held !== null && (held += dt) > HOLD) { held = null; if (!cur) run(match.clear()); }
      if (!walks && cur?.do !== 'walk') { const a = where(mine()); if (!there(hero, a, .03)) hero.place(a.x, a.z, mine().yaw); }
      floor.update(dt); flows(dt); screen.place(floor);
    },
    begun: () => match.begun || opening?.started ? MENU : null,
    papers: () => !near ? [] : shown.won.map(level => ({ name: PAPERS, sub: BIG.level(level), open: () => open(level) })),
    won: () => [1, 2, 3, 4].map(k => shown.won.includes(k)),
    restart() { leave(); queue = []; kept = []; cur = null; t = 0; skipped = false; said = speaker(); match = createMatch(); opening = first(); },
    probe: { get match() { return match; }, get seated() { return seated; }, get opening() { return opening; }, get busy() { return paused || !!opening?.busy || !!cur || !!queue.length; }, get beat() { return cur?.do ?? null; }, get bubble() { return bubble; }, get page() { return book ? page + 1 : 0; }, keys: KEYS, floor }
  };
}

/* The first test: the pumping lemma as a duel against the maker. rules.js knows the game, match.js its course and words.js what is said. Here all of it gets a floor (floor.js), a screen (screen.js), keys, feet and time:
   the match gives beats, and they are played one after the other. Whoever does not wait ends them: E goes to the next line or verdict at once, and the picture is then what it would have been.
   A letter that is pressed while he speaks does the same, and is not lost: it comes onto the row when it is the player's turn (kept).
   Nothing is stored. Off the square the round waits; gone from the place it is dropped, and the level and the word stay. */
import { Vector3 } from 'three';
import { box } from '../../engine/physics.js';
import { createFloor, POSTS, PLACES, round } from './floor.js';
import { createMatch } from './match.js';
import { createScreen } from './screen.js';
import { BESIDE, BIG, MENU, PAPERS, SPOTS, TASK } from './words.js';

const HOLD = .6, GAP = .09, WALK = 9;
export async function createTrial({ game, group, at, maker, rest }) {
  const floor = await createFloor({ game, group, rest }), root = document.getElementById('ui'), sound = (name, o) => game.sound(name, o), { hero } = game;
  let match = createMatch(), seated = false, near = false, motor = game.motor, queue = [], cur = null, play = {}, t = 0, held = null, shown = match.show;
  let walks = null, steps = 0, kept = [], due = 0, still = 0, rose = false, paused = false, book = null, page = 0, bubble = '', before = '', left = 0;
  floor.show(shown, true); await rest();

  /* A call belongs to the maker. On the near square the tail points down to his feet, leaving the row clear. */
  const label = game.label({ text: '', at: o => {
    const back = maker.z > where(PLACES.south).z - 1.5;
    o.x = maker.x; o.y = back ? .1 : (maker.y ?? 0) + (maker.tall ?? 1.7) + .25; o.z = maker.z + (back ? .7 : 0); return o;
  }, look: 'speech', far: 60, when: () => near && !!bubble && !book && (!seated || innerWidth >= innerHeight) });
  function call(text, write = true) { bubble = text; screen.call(text); if (text) { label.set?.(text); if (write) game.ui.wrote?.({ who: maker.name, voice: maker.voice, text }); } }
  const note = (c, delay = 0, rate = 1, gain = 1) => sound('tile-' + c, { delay, rate, gain });
  const tune = (w, gap, gain) => [...w].forEach((c, i) => note(c, i * gap, 1, gain));
  const line = () => cur?.do === 'line';
  const display = (s, snap = false) => { shown = s; floor.show(s, snap); refresh(); };
  const pace = b => b.pace === 'slow' ? .28 : .14;
  /* Demonstrations are timed by the same clock as the hands. A slow frame can pass more than one stop.
     His first try walks both words, later ones show all arrows first and sweep only the changed word. */
  function move(a, k) { floor.move(a, k); screen.move(a, k); }
  function tries(b) {
    const slow = b.show.level === 1, list = b.list, first = list[0], split = first.w.length * .07 + .15, duration = slow ? split + first.v.length * .07 + .85 : 1.2;
    let last = '', previous = -1;
    return { secs: duration * list.length, each(f) {
      const elapsed = f * duration * list.length, index = Math.min(list.length - 1, Math.floor(elapsed / duration)), a = elapsed - index * duration;
      const ex = list[index], { n, w, v, original, counted, final } = ex;
      if (previous !== index) {
        for (const pitch of slow ? [1] : [1, 1.25, 1.5]) sound('pop', { rate: pitch * 2 ** (index / 6), gain: slow ? 1 : .55 });
        previous = index;
      }
      const start = slow ? split + .25 : .45, end = slow ? start + .07 * v.length : .8, changing = a >= (slow ? split : .25);
      const old = slow && !changing, word = old ? w : v, path = old ? ex.first : ex.run;
      const d = old ? (a - (a > .07 * n ? Math.min(.15, a - .07 * n) : 0)) / .07 : (a - start) / (end - start) * v.length;
      const j = Math.min(word.length - 1, Math.floor(d)), done = a >= end, runs = old || a >= start && !done;
      const key = [index, changing, runs ? j : -1, done].join();
      if (key !== last) {
        last = key;
        const s = structuredClone(done ? final : changing ? counted : original), m = s.machine;
        if (runs) {
          m.at = path[j + 1]; s.read = j + 1;
          if (!j && !old) tune(v, slow ? .07 : .025, .4);
          if (old) {
            m.arrows = m.arrows.filter(edge => [...word.slice(0, j + 1)].some((c, k) => path[k] === edge.from && c === edge.c));
            if (j + 1 < n) { m.loop = s.bar = s.line = s.times = null; for (const e of m.arrows) delete e.edge; for (const t of s.cells) t.at = ''; }
            if (j + 1 === n) sound('again'); note(word[j], 0, 1, .4);
          }
        }
        if (done) sound('lost');
        display(s, !changing && !j || !slow && !changing);
      }
      if (runs) move({ from: path[j], to: path[j + 1], c: word[j] }, Math.min(1, d - j));
    } };
  }
  const PLAY = {
    call(b) { call(b.text); return { secs: queue[0]?.do === 'call' ? (b.show.won.includes(b.show.level) ? 3.5 : 1.7) : ['line', 'wipe', 'same', 'set'].includes(queue[0]?.do) ? 1.55 : .12 }; },
    line(b) { call(''); if (b.seams) floor.flash(); game.say({ who: maker, text: b.text }); return { secs: Infinity }; },
    no(b) { if (b.text) { if (!left) before = bubble; left = 3.5; call(b.text); } else screen.blink(); sound('tock'); },
    circles({ n }) {
      if (!n) return { secs: .12 };
      let popped = 0; const secs = n * .06 + .15;
      return { secs, each(f) { while (popped < n && popped * .06 <= secs * f) sound('pop', { rate: 1 + popped++ * .085 }); } };
    },
    mine() { maker.pose('point'); floor.mine(); },
    lock() { call(''); sound('stamp'); return { secs: .18 }; },
    solid() { call(''); sound('stamp'); return { secs: .18 }; },
    unfold(b) { tune(b.show.cells.map(c => c.c).join(''), .04, .5); return { secs: .45 }; },
    count(b) { tune(b.y, .09, .65); },
    tune() { return { secs: .15 }; },
    step(b) { note(b.c, 0, 1, b.pace === 'fast' ? .6 : .82); return { secs: pace(b), each: k => move(b, k) }; },
    back(b) { sound('again'); return { secs: b.pace === 'slow' ? .5 : .25 }; },
    lamp(b) { if (queue[0]?.tone !== 'gold') sound(b.yes ? 'yes' : 'no'); },
    banner() { return { secs: .12 }; },
    judge(b) {
      if (b.lost) { sound('lost'); hero.act('cheer'); maker.pose('sad'); }
      else if (!b.real) { sound('kept'); maker.pose('cheer'); }
      return { secs: .95 };
    },
    same() { return { secs: .25 }; }, tries,
    mark() { sound('chalk'); return { secs: .18 }; },
    type(b) { const c = b.c.toLowerCase(); if (b.c === c) note(c); else for (let i = 0; i < 4; i++) note(c, i * .05, 1 + i * .15, .6); },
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
    if (left && b.do !== 'no') { call(before, false); left = 0; }
    if (b.do !== 'tries' && b.do !== 'real') display(b.show);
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
    if (!seated || paused || book) return;
    t += dt;
    while (cur) {
      if (line()) { if (game.ui.saying) return; t = 0; }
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
    const trying = cur.do === 'tries';
    finish(); t = 0;
    while (!trying && queue.length && !['line', 'judge', 'walk', 'tries'].includes(queue[0].do)) {
      const b = queue.shift(); shown = b.show; if (b.do === 'call') call(b.text);
    }
    display(shown, true); next(); flows(0);
  }

  /* ---------- Feet ---------- */
  const eye = new Vector3(); let now = false;   /* now: E while somebody is still on his way to his square */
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
  async function comes() {
    const b = where(his()), me = ++steps, centre = at(0, 0), north = his() === PLACES.north;
    /* He may be returning from home or already halfway along the side. Never cut across the tiles to catch up. */
    const side = round(maker.x < centre.x ? -1 : 1).map(where);
    if (!north) side.reverse();
    const ahead = p => (maker.z - p.z) * (north ? 1 : -1) > .1;
    for (const p of side.slice(1, 3)) {
      if (ahead(p)) await maker.walk(p.x, p.z, { run: true });
      if (me !== steps) return;
    }
    await maker.walk(b.x, b.z, { yaw: his().yaw, run: true });
    if (me === steps) maker.look('hero');
  }
  /** He is told of it when the player steps onto the ground, and by then the player has overtaken him. So if nobody sees him, he sets out from beside it. */
  function hurries() {
    const b = where(his()), far = Math.hypot(maker.x - b.x, maker.z - b.z), seen = o => { const v = eye.set(o.x, 1, o.z).project(game.view.camera); return Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.3 && v.z < 1; }; if (far < 11 || seen(maker)) return;
    const from = [[8.6, 3], [-8.6, 3], [8.6, 6], [-8.6, 6]].map(([x, z]) => at(x, z)).find(o => !seen(o)); if (from) maker.place(from.x, from.z, Math.PI);
  }
  /** Round the row, each by his own end. */
  async function change() {
    const me = walks = {}, down = match.side === 'south', way = d => { const p = round(d).map(where); return down === (d < 0) ? p.reverse() : p; }; steps++;
    if (seated) led([...way(-1), where(mine())]);
    for (const p of [...way(1), where(his())]) { if (walks !== me) return; await maker.walk(p.x, p.z, { run: true }); }
    await waits(() => walks !== me || !seated || there(hero, where(mine()), .12)); if (walks === me && cur?.do === 'walk') t = WALK;
  }
  /** Onto his square, and then what follows. */
  async function sit(then) {
    if (seated) return; seated = true; paused = true; now = false; const me = walks = {}, a = where(mine()), b = where(his()), from = game.time, late = secs => game.time - from > secs;
    game.keys(KEYS); game.panel(screen.strip); screen.up(true); refresh();
    if (!there(hero, a, .12)) { led([a]); await waits(() => walks !== me || there(hero, a, .12) || late(2)); }
    if (walks !== me) return; led(null); hero.place(a.x, a.z, mine().yaw); hero.freeze('calm');
    if (!there(maker, b)) comes();
    /* The rings come up while he takes his last few steps. */
    await waits(() => walks !== me || there(maker, b, now ? 4 : 2) || late(7));
    if (walks !== me) return; walks = null; paused = false;
    const beats = then();
    if (cur) {
      display(shown, true);
      if (line()) game.say({ who: maker, text: cur.text });
      if (cur.do === 'walk') { settle(); t = WALK; }
    } else run(beats);
  }
  const pending = [], waits = when => when() ? Promise.resolve() : new Promise(done => pending.push({ when, done }));
  function rise() {
    if (book) return close();
    if (!seated) return;
    if (line()) game.ui.hush();
    /* Standing up halfway round gives the feet back right here. He can finish his own walk. */
    if (cur?.do === 'walk') { walks = null; t = WALK; comes(); }
    walks = null; paused = false; led(null); match.rise(); seated = false; held = null; rose = true; still = 0;
    screen.up(false); game.keys(null); game.panel(null); hero.freeze(false); maker.pose('idle');
  }

  /* ---------- Hands ---------- */
  function go() {
    if (book) { if (page + 1 === book.pages.length) return close(); page++; sound('paper'); refresh(); return; }
    if (paused) { now = true; return; }
    if (line()) {
      const { ui } = game;
      if (ui.back) ui.turn(1); else if (ui.typing) ui.finish(); else { ui.hush(); flows(0); }
      return;
    }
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
    if (cur && !line() && !queue.some(b => ['line', 'judge', 'walk', 'tries'].includes(b.do))) hasten();
    if (kept.length || cur) {
      if (!match.move().cross?.[way] || kept.length >= 24) return nothing();
      kept.push(way); if (cur) go(); return;
    }
    if (match.phase !== 'times' && way === 'down') held = 0;
    run(match.press(way));
  }
  function lift(way) { if (way === 'down') held = null; }
  function open(level) {
    book = match.sheet(level); page = 0; held = null;
    if (!book) return nothing();
    if (!seated) { game.keys(KEYS); screen.up(true); }
    sound('paper'); refresh();
    screen.hands.style?.setProperty?.('--sheet-top', Math.max(60, seated ? screen.strip.getBoundingClientRect().bottom + 6 : 60) + 'px');
  }
  function close() { book = null; sound('paper'); if (!seated) { game.keys(null); screen.up(false); } else refresh(); }
  function swap() {
    if (book) return close();
    if (paused || cur?.do === 'walk') return nothing();
    if (match.phase === 'over' && shown.won.includes(match.level) && !queue.some(b => b.do === 'line')) return open(match.level);
    if (cur || !match.can) return nothing();
    kept = []; run(match.swap());
  }
  const screen = createScreen({ press, lift, go, rise, swap });
  const way = w => ({ down: () => press(w), up: () => lift(w) });
  const KEYS = { KeyA: way('left'), KeyD: way('right'), KeyW: way('up'), KeyS: way('down'), Backspace: way('down'), KeyB: () => match.phase === 'times' ? nothing() : press('right'), KeyE: go, Enter: go, NumpadEnter: go, Space: go, KeyQ: rise, KeyC: swap };
  function refresh() {
    if (seated || book) screen.show(shown, match.move(), { busy: !!cur || !!walks || paused, line: line(), book, page });
  }

  /* ---------- What the floor asks ---------- */
  function visit() {
    if (motor === game.motor) return;
    motor = game.motor; queue = []; kept = []; cur = book = held = walks = null; seated = paused = rose = false; t = still = left = 0;
    screen.up(false); call(''); match.away(); shown = match.show; floor.show(shown, true);
  }
  const levels = PLACES.levels.map((p, i) => {
    const k = i + 1;
    return { id: 'duel-level-' + k, ...at(p.x, p.z), reach: .95, verb: SPOTS.level(k)[0], title: SPOTS.level(k)[1], when: () => !seated && !cur && match.offers(k), do: () => {
      const beats = match.choose(k).filter(b => b.do !== 'walk'); comes(); void sit(() => beats);
    } };
  });
  const talk = maker.spot({ id: 'duel-maker', when: () => !seated && !there(hero, where(mine()), 1.3), do: () => { call(''); game.say({ who: maker, text: match.all && match.phase === 'over' ? BESIDE.all : match.begun && match.phase !== 'over' && match.phase !== 'idle' ? BESIDE.round : BESIDE.idle }); } });
  const view = (across, z = -1, pitch = .672) => { const p = at(0, z); return { yaw: Math.PI, pitch, reach: 9.96, across, up: .4, about: { x: p.x, z: p.z, k: 1 } }; };
  const VIEW = view(11.9), TALL = view(12.5, 1.7, .76);
  return {
    spots: [talk, ...levels], solids: POSTS.map(u => {
      const { x, z } = at(u, -4.97);
      return box(x - .07, x + .07, z - .05, z + .05, 0, 3.8, { cam: false });
    }),
    view: (w, h) => seated ? w < h ? TALL : VIEW : null,
    goal() {
      const p = where(mine()), g = match.task(seated && (!!cur || paused), root.dataset.hands === 'touch');
      return { text: !seated ? g.text : line() ? TASK.hear : cur?.do === 'walk' ? TASK.walks : g.text, at: seated ? null : { x: p.x, y: 1.4, z: p.z } };
    },
    enter() { visit(); near = true; hurries(); comes(); },
    leave() { if (book) close(); rise(); walks = null; steps++; near = false; call(''); },
    update(dt) {
      visit(); if (book) return;
      for (let i = pending.length; i--;) if (pending[i].when()) pending.splice(i, 1)[0].done();
      if (near && !seated) {
        const close = there(hero, where(mine()), .9);
        if (!close) rose = false;
        still = close && !rose && !game.ui.saying && game.motor.speed < .12 ? still + dt : 0;
        if (still >= .4) { still = 0; sound('stamp', { rate: .7 }); void sit(() => match.stand()); }
      }
      if (!seated) return;
      if (left > 0 && (left -= dt) <= 0) { left = 0; call(before, false); }
      due -= dt; brings();
      if (held !== null && (held += dt) > HOLD) { held = null; if (!cur) run(match.clear()); }
      if (!walks && cur?.do !== 'walk') { const a = where(mine()); if (!there(hero, a, .03)) hero.place(a.x, a.z, mine().yaw); }
      floor.update(dt); flows(dt);
    },
    begun: () => match.begun ? MENU : null,
    papers: () => shown.won.map(level => ({ name: PAPERS, sub: BIG.level(level), open: () => open(level) })),
    won: () => [1, 2, 3, 4].map(k => shown.won.includes(k)),
    restart() { queue = []; kept = []; cur = book = null; call(''); match = createMatch(1); shown = match.show; floor.show(shown, true); },
    probe: { get match() { return match; }, get seated() { return seated; }, get busy() { return paused || !!cur || !!queue.length; }, get beat() { return cur?.do ?? null; }, get bubble() { return bubble; }, get page() { return book ? page + 1 : 0; }, keys: KEYS, floor }
  };
}

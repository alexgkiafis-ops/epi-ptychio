/* The first test: the pumping lemma as a duel against the maker. rules.js knows the game, match.js its course and words.js what is said. Here all of it gets a floor (floor.js), a screen (screen.js), keys, feet and time:
   the match gives beats, and they are played one after the other. Whoever does not wait ends them: E goes to the next line or verdict at once, and the picture is then what it would have been.
   Skipping the walk cuts to a wider view of both new squares. A letter that is pressed while he speaks does the same, and is not lost: it comes onto the row when it is the player's turn (kept).
   Nothing is stored. Off the square the round waits; gone from the place it is dropped, and the level and the word stay. */
import { Vector3 } from 'three';
import { box } from '../../engine/physics.js';
import { createFloor, POSTS, PLACES, round } from './floor.js';
import { createMatch } from './match.js';
import { createScreen } from './screen.js';
import { BESIDE, MENU, SPOTS, TASK } from './words.js';

const HOLD = .6;       /* seconds «Σβήσε ένα» is held until all of it goes */
const BREATH = .35;    /* after his last word E is not yet the next move: whoever hurried through the lines must not give the old word by it */
const STOPS = ['line', 'judge', 'turn'];   /* what nobody jumps over */
const SHOWS = 1.6;     /* seconds the row shows what would have been with another number: long enough to read what he says of it */
const GAP = .09;       /* from one kept letter to the next, as they come onto the row: one hears each of them */
const WALK = 9;        /* seconds they have to change squares. After that they are there */

export async function createTrial({ game, group, at, maker, rest }) {
  const floor = await createFloor({ game, group, rest }), root = document.getElementById('ui'), sound = (name, o) => game.sound(name, o), { hero } = game;
  let match = createMatch(), seated = false, motor = game.motor, queue = [], cur = null, t = 0, quiet = 0, look = false, held = null, told = null, shown = match.show, walks = null, steps = 0, ticked = -1, hurried = false, kept = [], due = 0;   /* kept: what has been pressed while he spoke */
  floor.show(shown, true); await rest();

  /* ---------- His calls ---------- */
  const south = at(PLACES.south.x, PLACES.south.z), over = { text: '', /* On a low screen the strip lies over his head, so his words hang beside him, under it. With his back to us he stands before the row: there they lie on his back. And while the proof stands on a low screen, beside the ground at the right, as high as its lines let them: these cover him, and there no slab lies.
       Held upright they hang over him, unless the lines of the proof reach down there: then under the ground, where otherwise the talk box is. */
    at: o => { const back = maker.z > south.z - 1.5, low = !back && seated && globalThis.innerHeight <= 480; o.x = maker.x + (low ? 3.8 : 0); o.y = back ? .1 : low ? .6 : (maker.y ?? 0) + (maker.tall ?? 1.7) + .3; o.z = maker.z + (back ? .7 : 0); const to = low && paper ? [-.9, .3, 1.3, 2.3].map(z => at(8, z)).find((p, i) => i === 3 || down({ ...p, y: .1 }) > paper + tall()) : paper && down(o) < paper + tall() ? at(0, 7.6) : null; if (to) { o.x = to.x; o.y = .1; o.z = to.z; } return o; }, look: 'speech', far: 60, when: () => near && !!bubble };
  const tall = () => 18 + 19 * Math.ceil(bubble.length / 26), down = p => (1 - eye.set(p.x, p.y, p.z).project(game.view.camera).y) / 2 * innerHeight;   /* tall: how high his bubble is on a phone, in pixels, by its words. down: how far down the screen a point is */
  let bubble = '', near = false, paper = 0, refused = null;   /* paper: how far down the proof reaches on a phone, in pixels, else 0. refused: what he had said before he refused something. It hangs there again as soon as the word is another, so nothing old is said of it */
  const label = game.label(over);
  function call(text, write = true) { bubble = text; if (text) { label.set?.(text); if (write) game.ui.wrote?.({ who: maker.name, voice: maker.voice, text }); } }

  function holds() { if (refused !== null) { const was = refused; refused = null; call(was, false); } }

  /* ---------- Notes ---------- */
  const note = (c, delay = 0, rate = 1, gain = 1) => sound(`tile-${c}`, { delay, rate, gain }), tune = (w, long = .6, gain = 1) => { const gap = Math.min(.1, long / Math.max(1, w.length)); [...w].forEach((c, i) => note(c, i * gap, 1, gain)); return w.length * gap; };

  /* ---------- Beats ---------- */
  /** How each is played: its seconds, what it begins with, and what it does with k from 0 to 1. */
  const PLAY = {
    call: b => { refused = null; call(b.text); return { secs: queue[0]?.do === 'call' ? 1.1 : .12 }; },
    line: b => { refused = null; call(''); if (b.seams) floor.flash(); game.say({ who: maker, text: b.text }); return { secs: Infinity }; },
    no: b => { if (b.text) { refused ??= bubble; call(b.text); } else screen.blink(); sound('tock'); return {}; },
    number: b => ({ secs: .12 * b.to + .12, each: k => { const c = Math.min(b.to, k * (b.to * .12 + .12) / .12); floor.line(c); if (Math.floor(c) > ticked) { ticked = Math.floor(c); if (ticked) sound('tick', { rate: 1 + ticked * .07 }); } }, end: () => sound('switch') }),
    lock: () => { sound('stamp'); return { secs: .25 }; }, solid: () => { sound('stamp'); return { secs: .25 }; },
    unfold: b => { for (let i = 0; i < b.n; i++) note(b.show.cells[0]?.c ?? 'a', i * .4 / b.n, 1 + i * .12, .7); return { secs: .45 }; },
    looks: b => { const list = b.twice ? [...b.list, ...b.list] : b.list, secs = list.length * (b.twice ? .17 : .22) + .05; maker.pose('point'); return { secs, each: k => { const i = Math.min(list.length - 1, Math.floor(k * list.length)); if (i < 0) return; floor.bracket(list[i]); if (i !== ticked) { ticked = i; sound('tick'); } } }; },
    cut: () => { sound('plank'); sound('plank', { delay: .13, rate: .9 }); return { secs: .4 }; },
    count: b => { holds(); if (b.d > 0) tune(b.y); else tune([...b.y].reverse().join(''), .6, .5); if (!b.y) sound('tick', { rate: 1 + b.d * .1 }); return {}; },
    tune: b => ({ secs: tune(b.w) + .5 }),
    judge: b => { if (b.good) { sound('right'); game.shake(.25); hero.act('cheer'); maker.pose('sad'); } else { sound('wrong'); maker.pose('cheer'); } return { secs: .8 }; },
    again: b => { sound('tick'); return { secs: b.show.had ? SHOWS : .5 }; }, mark: () => { sound('chalk'); return { secs: .3 }; }, back: () => { maker.pose('idle'); return { secs: .2 }; },
    type: b => { holds(); if (b.c === b.c.toLowerCase()) note(b.c); else for (let i = 0; i < 4; i++) note(b.c.toLowerCase(), i * .05, 1 + i * .15, .6); if (b.show.frame === 'out' && shown.frame !== 'out') sound('tick', { gain: .35, delay: .06 }); return {}; }, wipe: () => { holds(); sound('wipe'); return {}; },
    write: b => ({ secs: tune(b.w) + .1 }), bar: () => { sound('tick'); return {}; },
    turn: () => { sound('stamp'); return { secs: Infinity }; }, won: () => { ['a', 'a', 'b', 'b'].forEach((c, i) => note(c, i * .11, [1, 1.26, 1, 1.335][i])); hero.act('cheer'); return { secs: .5 }; },
    level: () => { sound('gate'); maker.pose('idle'); return { secs: .5 }; }, express: () => { sound('stamp'); return { secs: 1.6 }; },
    walk: () => { call(''); change(); return { secs: WALK }; },
    set: b => { if (b.sound) sound(b.sound); return {}; }
  };
  let play = {};
  function start(b) {
    cur = b; t = 0; ticked = -1; if (b.do === 'mark') { look = false; told = b.who; }
    play = PLAY[b.do](b); shown = b.show; floor.show(shown); refresh();
  }
  /** done: it was seen to its end. told: whose round it was, while he says why. */
  function finish(b, done) { if (b.do === 'mark') told = b.who; else if (b.do === 'back' || b.do === 'won') told = null; if (done) play.end?.(); shown = b.show; floor.show(shown); if (b.do === 'walk') settle(); if (!done && b.do === 'call') call(b.text); if (!done && b.do === 'set' && b.sound) sound(b.sound); }
  function next() { cur = queue.shift() ?? null; if (cur) start(cur); else rests(); }
  function rests() { look = false; told = null; if (hurried) quiet = BREATH; hurried = false; if (seated) { if (match.phase === 'word' || match.phase === 'cut') maker.pose('think'); else maker.pose('idle'); } refresh(); }
  function run(beats) { if (beats.some(b => b.do === (match.side === 'south' ? 'looks' : 'solid') || match.side === 'north' && b.do === 'again')) look = true; queue.push(...beats); if (!cur) { next(); flows(0); } }
  /** Time goes by. What takes none is over in the same frame. */
  function flows(dt) {
    t += dt;
    while (cur) {
      if (cur.do === 'line') { if (game.ui.saying) return; } else { const { secs = 0 } = play; play.each?.(secs ? Math.min(1, t / secs) : 1); if (t < secs) return; }
      const b = cur; t = 0; finish(b, true); next();
    }
  }
  /** On to the next line or verdict, or to the end. */
  function hasten() { if (!cur) return; let b = cur; do { finish(b, false); b = queue.shift() ?? null; } while (b && !STOPS.includes(b.do)); cur = null; if (b) start(b); else rests(); }
  /** All of it is over at once: he gets up, or is gone. */
  function flush() { if (!cur) return; if (cur.do === 'line') game.ui.hush(); finish(cur, false); for (const b of queue.splice(0)) finish(b, false); cur = null; rests(); }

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
  let wideUntil = 0;
  function settle() {
    if (seated && (!there(maker, where(his())) || !there(hero, where(mine())))) wideUntil = game.time + .5;
    walks = null; const a = where(mine()), b = where(his()); if (seated) { led(null); hero.place(a.x, a.z, mine().yaw); hero.freeze('calm'); }
    if (Math.hypot(maker.x - b.x, maker.z - b.z) > .05 || Math.abs(maker.yaw - his().yaw) > .05) maker.place(b.x, b.z, his().yaw); maker.look('hero');
  }
  const there = (who, p, near = .4) => Math.hypot(who.x - p.x, who.z - p.z) < near;
  async function comes() { const b = where(his()), me = ++steps; await maker.walk(b.x, b.z, { yaw: his().yaw, run: true }); if (me === steps) maker.look('hero'); }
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
    await waits(() => walks !== me || !seated || there(hero, where(mine()))); if (walks === me && cur?.do === 'walk') t = WALK;
  }
  /** Onto his square, and then what follows. */
  async function sit(then) {
    if (seated) return; seated = true; now = false; const me = walks = {}, a = where(mine()), b = where(his()), from = game.time, late = secs => game.time - from > secs;
    game.keys(KEYS); game.panel(screen.strip); screen.up(true); refresh();
    if (!there(hero, a, .12)) { led([a]); await waits(() => walks !== me || there(hero, a, .12) || now || late(2)); }
    if (walks !== me) return; led(null); hero.place(a.x, a.z, mine().yaw); hero.freeze('calm');
    if (!there(maker, b)) comes();
    /* He may say his first words while he comes up. */
    await waits(() => walks !== me || there(maker, b, 6) || now || late(5));
    if (walks !== me) return; if (there(maker, b, 6) && !now) walks = null; else settle(); run(then());
  }
  const pending = [], waits = when => when() ? Promise.resolve() : new Promise(done => pending.push({ when, done }));
  function rise(call = true) {
    if (!seated) return; kept = []; flush(); walks = null; led(null); const { side } = match, said = match.rise(); if (call) run(said); seated = false; held = null;
    screen.up(false); game.keys(null); game.panel(null); hero.freeze(false); maker.pose('idle'); if (call && match.side !== side) homes();
  }
  /** The last level ended with him on the player's square: he goes round the row to his own, as soon as the player has left it. */
  async function homes() {
    const me = walks = {}, on = () => walks === me; steps++;
    for (const p of round(1).map(where)) { await maker.walk(p.x, p.z, { run: true }); if (!on()) return; }
    await waits(() => !on() || !there(hero, where(his()), 1.3)); if (!on()) return; await comes(); if (on()) walks = null;
  }

  /* ---------- Hands ---------- */
  const line = () => cur?.do === 'line';
  function go() {
    hurried = !!cur;
    if (walks && !cur) { now = true; return; }
    if (line()) { const { ui } = game; if (ui.back) ui.turn(1); else if (ui.typing) ui.finish(); else { ui.hush(); flows(0); } return; }
    if (cur) return hasten(); if (kept.length) return brings(true); if (quiet > 0) return;
    run(match.go());
  }
  /** What he does with a hand while something is still under way: if only his last step is left, it is over, and the hand means what it says. */
  const free = () => { if (walks && !cur) return false; if (cur && !line() && !queue.some(b => STOPS.includes(b.do) || b.do === 'walk') && cur.do !== 'judge' && cur.do !== 'walk' && cur.do !== 'turn') hasten(); return !cur; };
  /** While he talks or moves, the button that goes on is what is waited for, and it says so. */
  const nothing = () => { sound('tock'); screen.blink(!!cur || !!walks); };
  /** Pressed while he speaks: it sends him on, as E does, and comes onto the row when it is the player's turn. Whatever has no meaning then either only blinks. */
  function keeps(way) {
    if (walks && !cur || cur?.do === 'walk' || !match.move().cross?.[way] || kept.length > 11) return nothing();
    kept.push(way); if (match.phase === 'word' && way !== 'down') note(way === 'left' ? 'a' : 'b', 0, 1, .45); if (cur) go();
  }
  /** What was kept comes now, one after the other. all: at once, before something else is done. */
  function brings(all = false) { while (kept.length && !cur && (all || due <= 0)) { due = GAP; const way = kept.shift(); if (way !== 'down' || match.phase !== 'word' || match.word) run(match.press(way)); } }
  function press(way) { if (kept.length || !free()) return keeps(way); if (match.phase === 'word' && way === 'down') held = 0; run(match.press(way)); }
  function lift(way) { if (way === 'down') held = null; }
  function letter() { if (match.phase !== 'word') return nothing(); press('right'); }
  function swap() { if (cur?.do === 'walk') return hasten(); if (walks && !cur) return nothing(); if (!match.can) return nothing(); kept = []; flush(); run(match.swap()); }
  const screen = createScreen({ press, lift, go, rise: () => rise(), swap, touch: k => { if (free()) run(match.touch(k)); } });
  const way = w => ({ down: () => press(w), up: () => lift(w) });
  /* Not the arrows: they turn the camera here as everywhere (the user, 27/12/2026). */
  const KEYS = { KeyA: way('left'), KeyD: way('right'), KeyW: way('up'), KeyS: way('down'), Backspace: way('down'), KeyB: letter, KeyE: go, Enter: go, NumpadEnter: go, Space: go, KeyQ: () => rise(), KeyC: swap };
  const refresh = () => {
    if (!seated) return; screen.show(shown, match.move(), { busy: !!cur || !!queue.length || !!walks, line: line() || cur?.do === 'turn', talks: line() });
    paper = shown.lines.length && (innerWidth < innerHeight || innerHeight <= 480) ? screen.strip.getBoundingClientRect().bottom : 0;
  };

  /* ---------- What the floor asks ---------- */
  /** Another motor is another visit: he had left the place in the meantime, or taken «Ξεκίνα» of the menu. */
  function visit() { if (motor === game.motor) return; motor = game.motor; queue = []; kept = []; cur = null; seated = false; walks = null; held = null; screen.up(false); call(''); match.away(); shown = match.show; floor.show(shown, true); }
  const place = { verb: SPOTS.stand[0], title: SPOTS.stand[1], do: () => sit(() => match.stand()) }, stand = { id: 'duel-stand', get x() { return where(mine()).x; }, get z() { return where(mine()).z; }, reach: 1.15, when: () => !seated, ...place };
  /* One walks over the slabs of the levels on the way to the footprints. So a level is offered there only when it may be played now, and otherwise what the task line asks for: his place, which on this side of the row is the southern one.
     Whoever pressed E on that way had else skipped the first level, or thrown away the round that waited (27/12/2026).
     If they had changed squares, he goes back to his while the player steps onto the southern one, beside which these slabs lie. */
  const levels = PLACES.levels.flatMap((p, i) => { const k = i + 1, slab = { ...at(p.x, p.z), reach: .95 }; return [
    { id: `duel-level-${k}`, ...slab, verb: SPOTS.level(k)[0], title: SPOTS.level(k)[1], when: () => !seated && match.offers(k), do: () => { const beats = match.choose(k).filter(b => b.do !== 'walk'); return void sit(() => beats); } },
    { id: 'duel-stand', ...slab, when: () => !seated && !match.offers(k) && match.side === 'south', ...place }
  ]; });
  /* On his way to his own square he runs past this one. Whoever stands at it means the square. */
  const talk = maker.spot({ id: 'duel-maker', when: () => !seated && !there(hero, where(mine()), 1.3), do: () => { call(''); game.say({ who: maker, text: match.all && match.phase === 'over' ? BESIDE.all : match.begun && match.phase !== 'over' && match.phase !== 'idle' ? BESIDE.round : BESIDE.idle }); } });
  let parts = null, done = -1, task = null; const listed = k => { if (k !== done) { done = k; parts = k === null ? undefined : TASK.parts.map((text, i) => ({ text, done: i < k })); } return parts; };
  /* On a phone held upright there is room above and below, and none beside: so all of the ground is to be seen there, and high enough that his words have room between the near slabs and the cross (duel.css).
     From so far south it looks down a little more steeply: otherwise the pigeon's head stands before the row. */
  const view = (across, z = -1, pitch = .672) => { const p = at(0, z); return { yaw: Math.PI, pitch, reach: 9.96, across, up: .4, about: { x: p.x, z: p.z, k: 1 } }; }, BOTH = { from: { ...at(0, 8), y: 13 }, at: { ...at(0, 0), y: .4 }, across: 14, cut: true }, VIEW = view(10.4), TALL = view(11.8, 1.7, .76), WRITES = { ...VIEW, about: { ...VIEW.about, x: VIEW.about.x + 1.5 } };   /* WRITES: beside the lines of the proof, so that they do not lie on the slab they speak of */

  return {
    spots: [talk, stand, ...levels], solids: POSTS.map(u => {
      const { x, z } = at(u, -4.97);
      return box(x - .07, x + .07, z - .05, z + .05, 0, 3.8, { cam: false });
    }),
    view: (w, h) => seated ? game.time < wideUntil ? BOTH : w < h ? TALL : shown.lines.length ? WRITES : VIEW : null,
    goal() {
      /* Until the frame has spoken nothing new is asked of him, and while he is told something he has nothing to do but listen. */
      const on = cur ? [cur, ...queue] : [], waits = !look && task && on.some(b => b.do === 'judge'), g = waits ? task : match.task(look && !!cur, root.dataset.hands === 'touch'), hears = !waits && !look && on.some(b => b.do === 'line'), p = where(mine()); task = g;
      return { text: told ? TASK.see[told] : cur?.do === 'walk' ? TASK.walks : hears ? TASK.hear : g.text, want: g.want, why: g.why, parts: listed(g.done), at: seated ? null : { x: p.x, y: 1.4, z: p.z } };
    },
    enter() { visit(); near = true; hurries(); comes(); },
    leave() { rise(false); walks = null; steps++; near = false; call(''); },
    update(dt) {
      visit(); quiet = Math.max(0, quiet - dt); due = Math.max(0, due - dt); brings();
      for (let i = pending.length; i--;) if (pending[i].when()) pending.splice(i, 1)[0].done();
      if (held !== null && (held += dt) > HOLD) { held = null; if (!cur) run(match.clear()); }
      /* Whoever walks past, the maker too on his way across, does not push him off his square. */
      if (seated && !walks && cur?.do !== 'walk') { const a = where(mine()); if (!there(hero, a, .03)) hero.place(a.x, a.z, mine().yaw); }
      const was = cur; flows(dt); if (was && !cur) refresh();
      floor.update(dt);
    },
    begun: () => match.begun ? MENU : null, won: () => [1, 2, 3, 4].map(k => match.won.includes(k)),
    restart() { queue = []; kept = []; cur = null; call(''); match = createMatch(); shown = match.show; floor.show(shown, true); },
    probe: { get match() { return match; }, get seated() { return seated; }, get busy() { return !!cur || !!queue.length; }, get beat() { return cur?.do ?? null; }, get bubble() { return bubble; }, keys: KEYS, floor }
  };
}

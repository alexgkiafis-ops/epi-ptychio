/* The test floor, «Δοκιμές»: an empty place where an idea for a puzzle is played before anything is built round it. One sheet of the maker's squared paper (look.js), he with his easel in the home corner,
   and the tests of list.js, each in a frame of its own of 13 × 13 m with its sign beside the opening. It belongs to no course: nothing here counts, and whoever closes the game here is in the yard the
   next time. The floor points to a test if there is one. Stepping onto a square ends the greeting. On its square the test can leave the goal blank. Why there is such a place and what the user said about each test: docs/trials.md.
   Three ways lead back to the yard, always all three: the maker, the drawing on his easel, and the menu. None of them asks anything of the test he is on, and nothing is lost by it: what a test keeps of a broken-off game is its own affair.

   A TEST is one line in list.js and one folder with index.js:

     export async function createTrial(ctx) → { spots, solids, update, goal, enter, leave, begun, restart, view, won }
       It is asked for once, when somebody comes nearer than NEAR metres to its square, while he walks. So it is built in small steps: `await ctx.rest()` between two of them (docs/engine.md, «Περάσματα»).
       Everything but spots and solids may be left out. All its metres are those of the place, x east and z south, as in docs/engine.md: ctx.at() gives them. Only what lies in ctx.group counts from the middle.
       spots                  only on this square: what E does there (docs/engine.md, «Σημεία που χρησιμοποιείς»)
       solids                 what one bumps into (engine/physics.js). Both lists may change at any time, or be other lists: the place looks in every frame. No world.solids, no world.grid
       update(dt, time, who)  every frame while he is near, also when he only looks on from beside the square
       goal() → { text, at, want, why, parts } or null     what to do now (docs/engine.md, «Η δουλειά»), asked every frame while he is on the square
       enter()                he steps onto the square, from whichever side, or is on it when the test has just arrived
       leave()                also called for every loaded test when the floor closes. Safe to repeat. He is off it: a metre outside, on another square, or gone from the place. In the middle of a scene and of a level too. Clocks end here. Afterwards the place itself takes back the
                              keys, the panel, the frame and the word on the jump button, stops the maker talking and sends him home at a run (he is one of the ways out), so nothing of a test hangs on whoever has walked away
       begun() → { name, sub }, true or null               is there anything that the menu could begin again? The words of its row, or true for the usual ones
       papers()               optional rows in the pause menu, each with a name, sub and open()
       restart()              it forgets what was done on it. Comes by the row of the menu, after leave(): then he stands on the front edge of the square, inside, and enter()
                              follows. That spot stays free of solids
       won() → [true, false…]  which of its levels he has won, asked every frame while he is near. The place remembers it for this visit, whatever restart() forgets: the little squares on the sign
       view(w, h) → what game.frame() takes, or null       how he sees the square while he is on it, for a window of w × h. Asked every frame, and the camera moves when something in it has changed: so a level
                              may have a view of its own. cut changes the view at once. Without view() the test may call game.frame() itself
     ctx = {
       game       as every place gets it (docs/engine.md): game.keys, game.panel, game.scene, game.say, game.actor, game.writing … Scenes are named after the test, 'empty-hello': the floor is one place
       group      THREE.Group in the middle of the square, y 0, for all one sees of it. In the picture as soon as createTrial is over. game.writing({ on: group }) writes there, in its metres
       size       [w, d] of the square, 13 × 13   at(x, z) → { x, z }     a point of the square, from its middle, in the metres of the place
       maker      the actor who stands for the maker. While somebody is on the square he is the test's: walk(), pose(), game.say({ who: maker, … }), and maker.spot({ … }) among its spots, which then goes before
                  his usual one. Nobody else moves him meanwhile.
                  He starts from home: beyond 9 m nobody knows who talks, so bring him there first (s.walk in a scene, or place())
       home       { x, z, yaw }, where he stands when nobody needs him
       rest       () => Promise, see above
     What lies on the bare paper keeps to COLOURS of look.js: ink, blue pencil, red, and yellow for what is active. A floor of its own, which fills the frame, has the colours it needs. What is drawn onto the sheet comes with the sound `pencil`, what is taken off with `wipe` at gain .5.
     }
   A test that does not arrive, or throws while it is built, says so in the console, and is asked for again after a while. The others do not notice.
   test/trials.test.js plays the floor in Node, with tests of its own given to createPlace(game, { trials }). */
import * as THREE from 'three';
import { MAKER as WORDS } from '../content/talk.js';
import { costume } from '../engine/paint.js';
import { circle } from '../engine/physics.js';
import { LIGHT } from '../engine/view.js';
import { slices } from '../game/next.js';
import { role } from '../people/cast.js';
import { easel } from '../world/easel.js';
import { follows } from '../world/maker.js';
import { AGAIN, AREA, BACK, EDGE, EMPTY, GOAL, LATE, LEAVE } from './lines.js';
import { TRIALS } from './list.js';
import { COLOURS, SIZE, bounds, lay, rows, sheet, sign } from './look.js';
import { cover, turn } from './page.js';

const SAYS = WORDS.floor;
const NEAR = 26;                 /* metres from a square at which its test is fetched, and from which on it lives */
const IN = .2, OUT = 1;          /* so far inside one is on it, and so far outside off it again: whoever walks along the edge does not go in and out */
const AGAIN_IN = 4;              /* seconds until a test that did not arrive is asked for again */
const HEARD = 9;                 /* metres from which on nobody knows who talks */
const START = { x: 7, z: 2, yaw: Math.PI }, HOME = { x: 5.26, z: -1.44, yaw: .7 }, EASEL = { x: 4.5, z: -1.3, yaw: .73 };
/** Before the drawing. He stands right beside it, so whoever looks at him gets him, and whoever looks at the board gets the board. */
const BOARD = { x: EASEL.x + .5 * Math.sin(EASEL.yaw), z: EASEL.z + .5 * Math.cos(EASEL.yaw), w: 1, d: .5, reach: 1.1 };

/** How far a point is outside a square. Inside, how far from its edge, below zero. */
export function outside({ x, z, size: [w, d] }, px, pz) {
  const a = Math.abs(px - x) - w / 2, b = Math.abs(pz - z) - d / 2;
  return a > 0 || b > 0 ? Math.hypot(Math.max(a, 0), Math.max(b, 0)) : Math.max(a, b);
}
/** What of this test is in the list of the place is what the test has now. had: what it had the last time → what it has. The same array, if nothing is different. */
function mirror(list, had, now) {
  if (had.length === now.length && had.every((o, i) => o === now[i])) return had;
  for (const o of had) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); }
  list.push(...now); return [...now];
}

export async function createPlace(game, { trials = TRIALS } = {}) {
  const scene = new THREE.Scene(), rest = slices(game.breathe), paper = sheet(trials.length), solids = [...paper.solids], world = { solids, surface: () => 'paper' }, sun = new THREE.DirectionalLight('#ffffff', .5 * LIGHT);
  /* The sheet has its own colours. The lamps are for whoever stands on it. */
  scene.background = new THREE.Color(COLOURS.yellow); sun.position.set(-.5, 1, .7);
  scene.add(new THREE.AmbientLight('#fff6e4', .6 * LIGHT), sun, paper.group);
  await rest();

  /* ---------- The maker, his drawing, and the way back ---------- */
  const stand = await costume(rest, () => easel(EASEL)); scene.add(stand); solids.push(circle(EASEL.x, EASEL.z, .55, 0, 1.9, { tag: 'easel', cam: false }));
  const maker = game.actor({ ...await costume(rest, () => role('maker')), ...HOME }), home = Object.freeze({ ...HOME }), back = () => turn(game, false, () => game.travel('yard'));
  let on = null, last = null, front = null, busy = false, framed = '', asking = null, visits = 0, told = false;   /* on: he is on the square of this one. last: the one he was on when he left the place. front: he begins again at the front edge of this one. asking: he talks with the maker, and this is what the task line says meanwhile. told: he knows that a faint frame is empty */
  /* The pause menu can lend the keys to a paper from another square. Its last page gives them back to the player. */
  let recent, reading, empty, live = false;
  function borrow(t) {
    const active = () => live && t === on, owns = () => reading ? reading === t : active();
    const ui = Object.create(game.ui);
    for (const k of ['wrote','hush']) Object.defineProperty(ui,k,{ value: (...args) => { if (owns()) game.ui[k]?.(...args); } });
    const local = Object.create(game, {
      ui: { value:ui },
      keys: { value(keys) {
        if (reading === t && !keys) { reading = null; game.keys(on?.keys ?? null); }
        else if (owns()) { if (!reading) t.keys = keys; game.keys(keys); }
      } },
      label: { value: ({ when, ...o }) => game.label({ ...o, when: () => active() && !reading && (!when || when()) }) }
    });
    for (const k of ['say','scene','sound','frame','panel','jumpLabel','goal']) Object.defineProperty(local,k,{ value: (...args) => {
      if (owns()) return game[k](...args);
    } });
    return local;
  }
  function papers(t) {
    return (t.trial?.papers?.() ?? []).map(p => ({ ...p, open() {
      if (!live || reading) return;
      if (t !== on) reading = t;
      return p.open();
    } }));
  }
  async function leaves() {
    asking = WORDS.goals.hear; maker.look(null);
    const yes = await game.scene('maker', async s => {
      try {
        if (!on) { stand.close(true); s.look(maker, { dist: 3.5, height: 1.68 }); }
        s.pose(maker, 'idle'); asking = WORDS.goals.answer;
        return await s.ask(maker, SAYS.ask, SAYS.answers) === 0;
      } finally { asking = null; if (!on) maker.pose('think'); }
    }, { always: true, free: true });
    if (yes === undefined) { stand.close(false); return; }
    if (yes) { if (!await back()) stand.close(false); return; } stand.close(false); game.say({ who: maker, text: SAYS.no });   /* his board stays whole until the sheet lies over it */
  }
  /** What he says as one arrives, while one walks. Nobody is told twice, and nobody who has gone on to a test. He says it to whoever came: turned to him, with his hands, and not past him with his chin
      in his hand. Afterwards he thinks again, unless a test has him by then. */
  const hello = lines => game.scene('hello', async s => {
    try { for (const line of lines) { if (on || asking || Math.hypot(maker.x - game.hero.x, maker.z - game.hero.z) > HEARD) return; maker.pose('talk'); await s.say(maker, line); } }
    finally { if (!on && !asking && maker.posed === 'talk') maker.pose('think'); }
  }, { free: true, always: true });
  /* Where a test has something to say with him, that goes before this, also while it has him say nothing. */
  const lent = () => !!on && (reading || on.trial.spots.some(s => s.who === maker)), faces = p => { const x = p.x - game.hero.x, z = p.z - game.hero.z; return (x * Math.sin(game.hero.yaw) + z * Math.cos(game.hero.yaw)) / (Math.hypot(x, z) || 1); };
  const spots = [maker.spot({ when: () => !asking && !lent(), do: leaves }), { id: 'back', ...BOARD, ...BACK, when: () => faces(EASEL) > faces(maker), do: back }];

  /* ---------- The tests ---------- */
  const all = trials.map((t, i) => { const line = { ...t, ...lay(i) }, s = sign(game, i, t); scene.add(s.group); solids.push(s.solid); return { line, sign: s, trial: null, spots: [], solids: [], won: Array(t.levels ?? 0).fill(false), again: -Infinity, told: false }; });
  const faint = Array.from({ length: rows(all.length) * 3 - all.length }, (_, i) => lay(all.length + i));
  async function fetch(t) {
    busy = true;
    try {
      const { line } = t, group = new THREE.Group(); group.position.set(line.x, 0, line.z);
      const { createTrial } = await line.load(), trial = await createTrial({ game: borrow(t), group, size: [...line.size], at: (x, z) => ({ x: line.x + x, z: line.z + z }), maker, home, rest });
      trial.spots ??= []; trial.solids ??= [];
      scene.add(group); t.trial = trial; look(t); if (!live) trial.leave?.();
    } catch (e) { console.error(`The test «${t.line.id}» did not arrive`, e); t.again = game.time + AGAIN_IN; t.failed = true; }
    busy = false;
  }
  /** What one can use of it and what is solid of it, as it is now, and which of its levels are won. */
  function look(t) {
    const was = t.solids;
    t.spots = mirror(spots, t.spots, t === on && !reading ? t.trial.spots : []); t.solids = mirror(solids, was, t.trial.solids);
    if (t.solids !== was) world.grid = null;
    const won = t.trial.won?.(); if (won?.some((v, i) => v && !t.won[i])) { t.won = Array.from({ length: Math.max(won.length, t.won.length) }, (_, i) => !!(won[i] || t.won[i])); t.sign.won(t.won); }
  }
  function enter(t) { if (game.ui.saying) game.ui.hush(); on = t; framed = ''; t.trial.enter?.(); }
  /** gone: he has left the place, and nobody sees how the maker gets home. */
  function off(gone = false) {
    const t = on;
    if (reading) { const paper = reading; reading = null; paper.trial.leave?.(); game.keys(null); }
    if (!t) return;
    if (!done(t) && t.trial.begun?.()) recent = t;
    t.spots = mirror(spots,t.spots,[]); t.keys = on = null; stand.visible = t.sign.group.visible = true;
    try { t.trial.leave?.(); } finally {
      if (game.ui.saying) game.ui.hush();
      delete world.beforeDrive; game.keys(null); game.panel(null); game.frame(null); game.jumpLabel?.(null);
      maker.talk(false); maker.pose('think'); maker.seat(null); maker.look(null);
      if (gone) maker.place(HOME.x, HOME.z, HOME.yaw); else if (Math.hypot(maker.x - HOME.x, maker.z - HOME.z) > .3) maker.walk(HOME.x, HOME.z, { yaw: HOME.yaw, run: true }); else maker.face(HOME.x + Math.sin(HOME.yaw), HOME.z + Math.cos(HOME.yaw));
    }
  }
  /** The one to bring next: the nearest that is not here, one at a time. */
  function next({ x, z }) {
    if (busy) return;
    let best = null, min = NEAR;
    for (const t of all) if (!t.trial && game.time >= t.again) { const d = outside(t.line, x, z); if (d < min) { min = d; best = t; } }
    if (best) fetch(best);
  }
  const done = t => t.won.length > 0 && t.won.every(Boolean);
  function outsideTask(who) {
    const distance = t => outside(t.line,who.x,who.z);
    const near = all.slice().sort((a,b) => distance(a) - distance(b));
    const t = near.find(t => distance(t) <= 2) ?? (recent && !done(recent) ? recent : near.find(t => !done(t))) ?? near[0];
    const { text, ...rest } = GOAL;
    if (t) game.goal(text(t.line), { ...rest, at:t.sign.top }); else game.goal(null);
  }
  maker.pose('think');

  return {
    scene, world, spots, mood: 'silence', sounds: new URL('./sounds.js', import.meta.url), lightAt: () => 1, leave: { to: 'yard', sub: LEAVE, over: () => cover(game, false) },
    task: () => on?.line.id ?? 'easel',
    get goalOptional() { return !asking && (!!on || !all.length); },
    probe: { maker, home, all, bounds: bounds(all.length), get on() { return on?.line.id ?? null; } },
    spawn: () => front ? { x: front.x, z: front.z + SIZE / 2 - .8, yaw: Math.PI } : START,
    start() {
      live = true; empty = false;
      if (!front) { game.ui.area?.(AREA); hello(SAYS.comes[visits++] ?? []); }
      front = last = asking = null; told = false; stand.close(false); next(game.hero);
    },
    stop() {
      last = on; const sheet = reading;
      off(true); live = false;
      for (const t of all) if (t !== last && t !== sheet) t.trial?.leave?.();
      game.keys(null); game.panel(null);
    },
    papers: () => all.flatMap(papers),
    begun() { const words = on?.trial.restart && on.trial.begun?.(); return !words ? null : words === true ? AGAIN : words; },
    restart() { if (!last) return; last.trial.restart?.(); front = last.line; },
    update(dt, time, who) {
      next(who);
      const bare = !on && faint.some(f => outside(f, who.x, who.z) < -IN);
      if (empty && !bare) { if (game.ui.saying) game.ui.hush(); empty = false; }
      if (on && outside(on.line, who.x, who.z) > OUT) off();
      for (const t of all) {
        const d = outside(t.line, who.x, who.z);
        if (!t.trial) { if (d < 0 && t.failed && !t.told) { t.told = true; game.say({ text: LATE }); } continue; }
        if (t !== on && d < -IN) { off(); enter(t); }
        if (d < NEAR || t === on) { if (!reading) t.trial.update?.(dt, time, who); look(t); }
      }
      if (on?.trial.view) {
        const f = on.trial.view(globalThis.innerWidth, globalThis.innerHeight) ?? null, now = JSON.stringify(f);
        if (now !== framed) { framed = now; game.frame(f, f?.cut ? 0 : undefined); stand.visible = on.sign.group.visible = !f; }   /* from high above, on a phone held upright, the sign and the easel would stand under his thumbs */
      }
      if (!on && !asking && !maker.walking) { if (game.ui.saying) maker.look(null); else follows(maker, who, 'ahead'); }
      if (bare && !on && !told && !game.ui.saying) { empty = told = true; game.say({ text: EMPTY }); }
      if (asking) game.goal(asking.text, asking);
      else if (on) { const g = on.trial.goal?.(); if (g) game.goal(g.text, g); else game.goal(null); }
      else outsideTask(who);
    },
    on: { insist(e) { if (e.barrier === 'edge' && !game.ui.saying) game.say({ text: EDGE }); } }
  };
}

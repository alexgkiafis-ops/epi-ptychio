/* The test floor, «Δοκιμές»: an empty place where an idea for a puzzle is played before anything is built round it. A flat floor of 60 × 60 m, the sky, the maker, the way back to the yard, and the tests
   of list.js, each on a square of its own. It belongs to no course: nothing here counts, and whoever closes the game here is in the yard the next time.

   A TEST is one line in list.js and one folder with index.js:

     export async function createTrial(ctx) → { spots, solids, update, goal, enter, leave, begun, restart, view }
       It is asked for once, when somebody comes nearer than NEAR metres to its square, while he walks. So it is built in small steps: `await ctx.rest()` between two of them (docs/engine.md, «Περάσματα»).
       Everything but spots and solids may be left out. All its metres are those of the place, x east and z south, as in docs/engine.md: ctx.at() gives them. Only what lies in ctx.group counts from the middle.
       spots                  what E does there (docs/engine.md, «Σημεία που χρησιμοποιείς»)
       solids                 what one bumps into (engine/physics.js). Both lists may change at any time, or be other lists: the place looks in every frame. No world.solids, no world.grid
       update(dt, time, who)  every frame while he is near, also when he only looks on from beside the square
       goal() → { text, at, want, why, parts } or null     what to do now (docs/engine.md, «Η δουλειά»), asked every frame while he is on the square
       enter()                he steps onto the square, from whichever side, or is on it when the test has just arrived
       leave()                he is off it: a metre outside, on another square, or gone from the place. In the middle of a scene and of a level too. Clocks end here. Afterwards the place itself takes back the
                              keys, the panel, the frame and the word on the jump button, stops the maker talking and sends him home, so nothing of a test hangs on whoever has walked away
       begun() → { name, sub }, true or null               is there anything that the menu could begin again? The words of its row, or true for the usual ones
       restart()              it forgets what was done on it. Comes after leave(), and then he stands on the front edge of the square, inside, and enter() follows. That spot stays free of solids
       view(w, h) → what game.frame() takes, or null       how he sees the square while he is on it, for a window of w × h. Asked every frame, and the camera moves when something in it has changed: so a level
                              may have a view of its own. Without view() the test may call game.frame() itself
     ctx = {
       game       as every place gets it (docs/engine.md): game.keys, game.panel, game.scene, game.say, game.actor, game.writing … Scenes are named after the test, 'empty-hello': the floor is one place
       group      THREE.Group in the middle of the square, y 0, for all one sees of it. In the picture as soon as createTrial is over. game.writing({ on: group }) writes there, in its metres
       size       [w, d] of the square            at(x, z) → { x, z }     a point of the square, from its middle, in the metres of the place
       maker      the actor who stands for the maker. While somebody is on the square he is the test's: walk(), pose(), game.say({ who: maker, … }), and maker.spot({ … }) among its spots, which then goes before
                  his usual one. Nobody else moves him meanwhile.
                  He starts from home: beyond 9 m nobody knows who talks, so bring him there first (s.walk in a scene, or place())
       home       { x, z, yaw }, where he stands when nobody needs him
       rest       () => Promise, see above
     }
   A test that does not arrive, or throws while it is built, says so in the console, and is asked for again after a while. The others do not notice.
   test/trials.test.js plays the floor in Node, with tests of its own given to createPlace(game, { trials }). */
import * as THREE from 'three';
import { batch, flat } from '../engine/batch.js';
import { fill, texture } from '../engine/paint.js';
import { box } from '../engine/physics.js';
import { block } from '../engine/shapes.js';
import { slices } from '../game/next.js';
import { role } from '../people/cast.js';
import { paint, tones } from '../world/kit.js';
import { lamps } from '../world/light.js';
import { AGAIN, BACK, EDGE, GOAL, LATE, MAKER } from './lines.js';
import { TRIALS } from './list.js';

export const HALF = 30;          /* metres from the middle to the wall */
const NEAR = 26;                 /* metres from a square at which its test is fetched, and from which on it lives */
const IN = .2, OUT = 1;          /* so far inside one is on it, and so far outside off it again: whoever walks along the edge does not go in and out */
const AGAIN_IN = 4;              /* seconds until a test that did not arrive is asked for again */
const START = { x: 0, z: 22, yaw: Math.PI }, HOME = { x: 3, z: 18.5, yaw: -.75 }, DOOR = { x: -4, z: 26 };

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
  const scene = new THREE.Scene(), rest = slices(game.breathe), solids = [], world = { solids, surface: () => 'tile' };
  scene.background = new THREE.Color('#a9d3ea'); lamps(scene);

  /* ---------- What stands still ---------- */
  const b = batch(([, ny]) => { const v = .78 + .2 * ny; return [v, v, v]; }), F = tones('#cfc8b8', .93, 1), plain = flat();
  const tile = flat(texture(paint(32, 32, F, (g, w, t) => { fill(g, w, t, F[1], F[1]); g.fillStyle = F[0]; g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16); })));
  b.add(block(-HALF, HALF, -.4, 0, -HALF, HALF, { size: 4, skip: 'y' }), tile);
  for (const { x, z, size: [w, d] } of trials) for (const [x0, x1, z0, z1] of [[-w / 2, w / 2, -d / 2, -d / 2 + .12], [-w / 2, w / 2, d / 2 - .12, d / 2], [-w / 2, -w / 2 + .12, -d / 2 + .12, d / 2 - .12], [w / 2 - .12, w / 2, -d / 2 + .12, d / 2 - .12]])
    b.add(block(x + x0, x + x1, 0, .02, z + z0, z + z1, { size: 0, skip: 'y' }), plain, { tint: '#5a5048' });
  for (const [x0, x1, y0, y1] of [[-.8, -.62, 0, 2.2], [.62, .8, 0, 2.2], [-.8, .8, 2.2, 2.4]]) b.add(block(DOOR.x + x0, DOOR.x + x1, y0, y1, DOOR.z - .09, DOOR.z + .09, { size: 0 }), plain, { tint: '#8a4b2c', line: true });
  scene.add(b.build());
  /* Nobody sees the wall. It stops the feet, not the lens, and whoever pushes against it hears why. */
  const H = HALF - .3, edge = { tag: 'edge', barrier: 'edge', cam: false, air: true };
  solids.push(box(-HALF, HALF, -HALF - 2, -H, 0, 30, edge), box(-HALF, HALF, H, HALF + 2, 0, 30, edge), box(-HALF - 2, -H, -HALF, HALF, 0, 30, edge), box(H, HALF + 2, -HALF, HALF, 0, 30, edge),
    ...[-.71, .71].map(x => box(DOOR.x + x - .09, DOOR.x + x + .09, DOOR.z - .09, DOOR.z + .09, 0, 2.2, { cam: false })));
  await rest();

  /* ---------- The maker, and the way back ---------- */
  /* Somebody of the cast until he has a body of his own. */
  const maker = game.actor({ ...role('technician'), ...HOME }), back = () => game.travel('yard'), home = Object.freeze({ ...HOME });
  const leaves = async () => { if (await game.scene('maker', s => s.ask(maker, MAKER.ask, [MAKER.yes, MAKER.no])) === 0) back(); };
  /* Where a test has something to say with him, that goes before this. */
  const lent = () => !!on?.trial.spots.some(s => s.who === maker && (!s.when || s.when()));
  const spots = [maker.spot({ when: () => !lent(), do: leaves }), { id: 'back', x: DOOR.x, z: DOOR.z, w: 1.6, d: .2, reach: 1.6, ...BACK, do: back }];

  /* ---------- The tests ---------- */
  const all = trials.map(line => ({ line, trial: null, spots: [], solids: [], again: -Infinity, told: false }));
  let on = null, last = null, front = null, busy = false, framed = '';   /* on: he is on the square of this one. last: the one he was on when he left the place, for restart(). front: he begins again at the front edge of this one */
  async function fetch(t) {
    busy = true;
    try {
      const { line } = t, group = new THREE.Group(); group.position.set(line.x, 0, line.z);
      const { createTrial } = await line.load(), trial = await createTrial({ game, group, size: [...line.size], at: (x, z) => ({ x: line.x + x, z: line.z + z }), maker, home, rest });
      trial.spots ??= []; trial.solids ??= [];
      scene.add(group); t.trial = trial; look(t);
    } catch (e) { console.error(`The test «${t.line.id}» did not arrive`, e); t.again = game.time + AGAIN_IN; t.failed = true; }
    busy = false;
  }
  /** What one can use of it and what is solid of it, as it is now. */
  function look(t) {
    const was = t.solids;
    t.spots = mirror(spots, t.spots, t.trial.spots); t.solids = mirror(solids, was, t.trial.solids);
    if (t.solids !== was) world.grid = null;
  }
  function enter(t) { on = t; framed = ''; t.trial.enter?.(); }
  /** gone: he has left the place, and nobody sees how the maker gets home. */
  function off(gone = false) {
    const t = on; if (!t) return; on = null;
    try { t.trial.leave?.(); } finally {
      game.keys(null); game.panel(null); game.frame(null); game.jumpLabel?.(null);
      maker.talk(false); maker.pose('idle'); maker.seat(null); maker.look(null);
      if (gone) maker.place(HOME.x, HOME.z, HOME.yaw); else if (Math.hypot(maker.x - HOME.x, maker.z - HOME.z) > .3) maker.walk(HOME.x, HOME.z, { yaw: HOME.yaw }); else maker.face(HOME.x + Math.sin(HOME.yaw), HOME.z + Math.cos(HOME.yaw));
    }
  }
  /** The one to bring next: the nearest that is not here, one at a time. */
  function next({ x, z }) {
    if (busy) return;
    let best = null, min = NEAR;
    for (const t of all) if (!t.trial && game.time >= t.again) { const d = outside(t.line, x, z); if (d < min) { min = d; best = t; } }
    if (best) fetch(best);
  }
  /** The nearest square, for the arrow of the goal. */
  const nearest = ({ x, z }) => all.reduce((a, t) => !a || outside(t.line, x, z) < outside(a.line, x, z) ? t : a, null)?.line;

  return {
    scene, world, spots, mood: 'inside', sounds: new URL('./sounds.js', import.meta.url), lightAt: () => 1, leave: { to: 'yard' },
    probe: { maker, home, all, get on() { return on?.line.id ?? null; } },
    spawn: () => front ? { x: front.x, z: front.z + front.size[1] / 2 - .8, yaw: Math.PI } : START,
    start() { front = last = null; next(game.hero); },
    stop() { last = on; off(true); },
    begun() { const words = on?.trial.restart && on.trial.begun?.(); return !words ? null : words === true ? AGAIN : words; },
    restart() { if (!last) return; last.trial.restart?.(); front = last.line; },
    update(dt, time, who) {
      next(who);
      if (on && outside(on.line, who.x, who.z) > OUT) off();
      for (const t of all) {
        const d = outside(t.line, who.x, who.z);
        if (!t.trial) { if (d < 0 && t.failed && !t.told) { t.told = true; game.say({ text: LATE }); } continue; }
        if (t !== on && d < -IN) { off(); enter(t); }
        if (d < NEAR || t === on) { t.trial.update?.(dt, time, who); look(t); }
      }
      if (on?.trial.view) {
        const f = on.trial.view(globalThis.innerWidth, globalThis.innerHeight) ?? null, now = JSON.stringify(f);
        if (now !== framed) { framed = now; game.frame(f); }
      }
      if (on) { const g = on.trial.goal?.(); if (g) game.goal(g.text, g); else game.goal(null); }
      else { const t = nearest(who); if (t) game.goal(GOAL.text, { ...GOAL, at: { x: t.x, y: 1.5, z: t.z } }); else game.goal(null); }
    },
    on: { insist(e) { if (e.barrier === 'edge' && !game.ui.saying) game.say({ text: EDGE }); } }
  };
}

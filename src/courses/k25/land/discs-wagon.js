/* The small line at the far edge of a drawing on the ground, and what rolls on it (discs.js): wagons of the yard (rails.js), as large as such things are. Whoever reads the drawing sees them go to the left, as the train does.

     createPass(game, plan, { silent })   → { group, passes(letter), train, goes, blames, lights, update(dt), hurry() }
       plan     of plan.js: the track lies at plan.track, beyond the far edge of its box, from side to side

     One wagon alone: what the arrow that is asked for now is about
       await passes('b')     it comes in on the right, rolls past and is gone. The promise is kept when it has passed the middle and he has seen which one it is.
                             A second one that is called meanwhile couples on behind the first: passes('b'); passes('b'); passes('a') is a whole train

     A small train with its engine before it, one at a time: for whoever is the signal himself (plain/signal.js). fast: () => true: it is there at once
       await train('bba', { fast })              it comes in on the right and stands in the middle of the line. '': the engine alone. If it is there already it comes back to the middle
       await train('bab', { slow: true, each })   it stops in the middle after showing each wagon, ready to go either way
       await train('bab', { eye, each, fast })   it goes past a point of the world without a stop, slowly, and its wagons so far apart that whoever looks from close by sees one at a time.
                                                 each(letter | null, i): this one is before that point now (null: the engine, −1), and each(null, n) when the last has gone by. Then the line is empty
       await goes(yes, { far, fast })            away with it: to the left, or back to where it came from. far: false: only a few metres, and there it stands
       train(null)                               there is none any more, at once
       blames(i)   lights(i)                     this wagon is red, or bright, until told otherwise. null: none */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { block } from '../../../engine/shapes.js';
import { wagon } from './rails.js';

const shade = ([, ny, nz]) => { const k = .74 + .26 * Math.max(0, ny) + .08 * nz; return [k, k * .98, k * 1.02]; };
const SIZE = 1.5, SPEED = 5.4, HURRY = 7.4, GAP = 1.46;   /* SIZE: larger than behind the lines of the yard, because here one looks down on it from far above. HURRY: a small train that comes or goes. GAP: from one to the next, before that */
const APART = 4.8, CREEP = 2.9, NEAR = 1.3, ASIDE = 5.2, ASTERN = 1.1, STEP = 3;   /* going past an eye: metres between two of them, how quickly, how near is «before it», where it begins and ends on both sides of it. ASTERN: so far beyond the middle it stands, clear of the board of the post. STEP: metres it goes when it only shows what he has said */
const TINTS = { red: [1.5, .34, .26], bright: [1.5, 1.36, .84] };
export function createPass(game, plan, { silent = false } = {}) {
  const { box, track: y } = plan, half = box.w / 2 + .6, group = new THREE.Group(), pool = [], going = [];
  group.position.y = plan.y; group.rotation.y = plan.face - Math.PI; group.name = 'pass';
  /* The track: two rails on sleepers, thin, so that nobody takes it for an arrow. */
  const ties = batch(shade), m = flat(), lay = (x0, x1, y0, y1, z0, z1, tint) => ties.add(block(x0, x1, y0, y1, y + z0, y + z1, { size: 0 }), m, { tint });
  for (let x = box.x - half; x <= box.x + half + .01; x += .62) lay(x - .11, x + .11, 0, .035, -.62, .62, '#6d4326');
  for (const z of [-.45, .45]) lay(box.x - half - .2, box.x + half + .2, .03, .085, z - .045, z + .045, '#8e97b8');
  group.add(ties.build());
  function make(kind) { const g = wagon(game, kind), o = { kind, g, on: false, tint: null }; g.visible = false; group.add(g); pool.push(o); return o; }
  const free = kind => pool.find(w => w.kind === kind && !w.on) ?? make(kind), over = o => { paint(o, null); o.on = false; o.g.visible = false; o.done?.(); o.done = null; }, noise = (what, x, gain = .7) => { if (!silent) { const w = plan.world(x, y); game.sound?.(what, { x: w.x, z: w.z, gain }); } };
  /** Red or bright from end to end: every surface of it gets a colour of its own over what it is painted with. */
  function paint(o, tint) {
    if (o.tint === tint) return;
    o.tint = tint; o.g.traverse(q => { if (!q.isMesh || !q.material?.color || Array.isArray(q.material)) return; const own = q.userData.own ??= q.material, dyed = q.userData.dyed ??= {}; q.material = tint ? dyed[tint] ??= Object.assign(own.clone(), { name: own.name, color: own.color.clone().multiply(new THREE.Color(...TINTS[tint])) }) : own; });
  }
  /** At x of the page. It comes out of nothing at one end of the line and goes into nothing at the other. */
  const place = (o, x, run) => { const edge = Math.min(1, Math.max(0, Math.min(box.x + half + 1 - x, x - box.x + half + 1) / .9)); o.g.visible = edge > .01; o.g.position.set(x, .06 + Math.abs(Math.sin(run * 5)) * .025, y); o.g.scale.setScalar(SIZE * Math.max(.01, edge)); };

  /* ---------- A small train ---------- */
  let small = null;   /* { word, cars, x: its engine, gap, run, v, to: where it goes, pace, creeps: it does not brake, past: how many have been before the eye, eye, each, fast, gone: nothing is left of it when it is there, done } */
  const home = n => box.x - n * GAP * SIZE / 2 - ASTERN, ends = n => ({ left: box.x - half - 1 - n * GAP * SIZE, right: box.x + half + 1 });
  function clear() { const s = small; small = null; if (!s) return; for (const o of s.cars) over(o); s.done?.(); }
  const move = (to, o) => { small.done?.(); return new Promise(done => { Object.assign(small, { to, v: 0, pace: HURRY, creeps: false, each: null, eye: null, gone: false, fast: null, done, ...o }); }); };
  function train(word, { slow = false, eye = null, each = null, fast = null } = {}) {
    if (word === null) return void clear();
    if (!eye && small?.word === word && small.gap === GAP * SIZE) return small.x === home(word.length) ? Promise.resolve() : move(home(word.length), { fast });   /* one that stands there already has nowhere to go, and would never arrive */
    clear(); small = { word, cars: ['engine', ...word].map(k => Object.assign(free(k), { on: true })), gap: eye ? APART : GAP * SIZE, run: 0, past: 0 };
    if (slow) {
      small.x = ends(word.length).right;
      return move(home(word.length), { eye: home(word.length) + word.length * small.gap, each, pace: small.gap / 1.65, creeps: true });   /* even the longest arrow takes 1.5 s */
    }
    if (!eye) { small.x = ends(word.length).right; return move(home(word.length), { fast }); }
    const at = plan.page(eye.x, eye.z).x; small.x = at + ASIDE; return move(at - ASIDE - word.length * APART, { fast, eye: at, each, pace: CREEP, creeps: true, gone: true });
  }
  function goes(yes, { far = true, fast = null } = {}) {
    if (!small) return Promise.resolve();
    const { left, right } = ends(small.word.length), to = far ? yes ? left : right : small.x + (yes ? -STEP : STEP);
    noise(yes ? 'whistle' : 'rest', small.x, .5); return move(to, { fast, gone: far });
  }
  function rolls(dt) {
    const s = small, d = s.to - s.x, dir = Math.sign(d); if (!d) return void s.cars.forEach((o, i) => place(o, s.x + i * s.gap, 0));
    if (s.fast?.()) s.x = s.to; else { s.v = Math.min(s.creeps ? s.pace : Math.min(s.pace, .5 + Math.sqrt(9 * Math.abs(d))), s.v + dt * (s.creeps ? 9 : 7)); s.x += dir * Math.min(Math.abs(d), s.v * dt); }
    s.run += s.v * dt; s.cars.forEach((o, i) => place(o, s.x + i * s.gap, s.run));
    while (s.eye !== null && s.past < s.cars.length && s.x + s.past * s.gap < s.eye + NEAR) { const i = s.past++ - 1; if (i >= 0) noise(s.word[i], s.eye); s.each?.(i < 0 ? null : s.word[i], i); }
    if (s.x !== s.to) return;
    s.each?.(null, s.word.length); if (s.each === null && !s.gone) noise('couple', s.x, .5);
    if (s.gone) return clear();
    const { done } = s; s.done = null; done?.();
  }
  const dye = (i, tint) => { small?.cars.forEach((o, k) => { if (o.tint === tint || k === i + 1) paint(o, i !== null && k === i + 1 ? tint : null); }); };

  return {
    group, train, goes, blames: i => { if (i !== null && small) noise('blame', small.x); dye(i, 'red'); }, lights: i => dye(i, 'bright'), get small() { return small?.word ?? null; },
    passes(letter) {
      const o = free(letter), last = going.at(-1), s = last ? Math.min(-.2, last.s - GAP * SIZE) : -.2;
      return new Promise(done => { Object.assign(o, { on: true, s, done, heard: false }); going.push(o); });
    },
    update(dt) {
      if (small) rolls(dt);
      for (const o of [...going]) {
        o.s += dt * SPEED;
        const x = box.x + half + 1 - o.s;
        place(o, x, o.s);
        if (!o.heard && o.s > half * .55) { o.heard = true; noise(o.kind, x); }
        if (o.done && o.s > half + 1.6) { o.done(); o.done = null; }
        if (o.s > 2 * half + 2) { over(o); going.splice(going.indexOf(o), 1); }
      }
    },
    hurry() { for (const o of going.splice(0)) over(o); if (small) small.fast = () => true; }
  };
}

/* A small wagon of the yard (rails.js) that rolls past the far edge of a drawing on the ground, on a track of its own (discs.js): what the arrow that is asked for now is about.

     createPass(game, plan, { silent })   → { group, passes(letter), update(dt), hurry() }
       plan     of plan.js: the track lies at plan.track, beyond the far edge of its box, from side to side. Whoever reads the drawing sees the wagon go to the left, as the train does
       await passes('b')     it comes in on the right, rolls past and is gone. The promise is kept when it has passed the middle and he has seen which one it is.
                             A second one that is called meanwhile couples on behind the first: passes('b'); passes('b'); passes('a') is a whole train */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { block } from '../../../engine/shapes.js';
import { wagon } from './rails.js';

const shade = ([, ny, nz]) => { const k = .74 + .26 * Math.max(0, ny) + .08 * nz; return [k, k * .98, k * 1.02]; };
const SIZE = 1.5, SPEED = 5.4, GAP = 1.46;   /* SIZE: larger than behind the lines of the yard, because here one looks down on it from far above. GAP: from one to the next, before that */
export function createPass(game, plan, { silent = false } = {}) {
  const { box, track: y } = plan, half = box.w / 2 + .6, group = new THREE.Group(), pool = [], going = [];
  group.position.y = plan.y; group.rotation.y = plan.face - Math.PI; group.name = 'pass';
  /* The track: two rails on sleepers, thin, so that nobody takes it for an arrow. */
  const ties = batch(shade), m = flat(), lay = (x0, x1, y0, y1, z0, z1, tint) => ties.add(block(x0, x1, y0, y1, y + z0, y + z1, { size: 0 }), m, { tint });
  for (let x = box.x - half; x <= box.x + half + .01; x += .62) lay(x - .11, x + .11, 0, .035, -.62, .62, '#6d4326');
  for (const z of [-.45, .45]) lay(box.x - half - .2, box.x + half + .2, .03, .085, z - .045, z + .045, '#8e97b8');
  group.add(ties.build());
  function make(kind) { const g = wagon(game, kind), o = { kind, g, on: false }; g.visible = false; group.add(g); pool.push(o); return o; }
  const over = o => { o.on = false; o.g.visible = false; o.done?.(); o.done = null; };
  return {
    group,
    passes(letter) {
      const o = pool.find(w => w.kind === letter && !w.on) ?? make(letter), last = going.at(-1), s = last ? Math.min(-.2, last.s - GAP * SIZE) : -.2;
      return new Promise(done => { Object.assign(o, { on: true, s, done, heard: false }); going.push(o); });
    },
    update(dt) {
      for (const o of [...going]) {
        o.s += dt * SPEED;
        const x = box.x + half + 1 - o.s, edge = Math.min(1, Math.max(.01, Math.min(o.s, 2 * half + 2 - o.s) / .9));   /* it comes out of nothing at one end and goes into nothing at the other */
        o.g.visible = o.s > 0; o.g.position.set(x, .06 + Math.abs(Math.sin(o.s * 5)) * .025, y); o.g.scale.setScalar(SIZE * edge);
        if (!o.heard && o.s > half * .55) { o.heard = true; if (!silent) { const w = plan.world(x, y); game.sound?.(o.kind, { x: w.x, z: w.z, gain: .7 }); } }
        if (o.done && o.s > half + 1.6) { o.done(); o.done = null; }
        if (o.s > 2 * half + 2) { over(o); going.splice(going.indexOf(o), 1); }
      }
    },
    hurry() { for (const o of going.splice(0)) over(o); }
  };
}

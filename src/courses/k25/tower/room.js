/* The land of the tower (docs/places/tower.md, 2 and 3): the gate of the plateau, the neck of the cape with all the wires of the country, the yard,
   the tower with the stairs that go one and a half times round it, the hall at its top with the balcony of the lamps, and the little pier. Ground
   with true heights, what is solid, and everything that stands there except the machines (land/punch.js, reel.js, bench.js, twin.js, lever.js) and
   the people. How it looks: look.js. The small things: props.js. The measures: plan.js. x east, z south, y up. Sea −46, yard 2, gate 6, landing of the office 13, top 20.
   The sun is due west, behind the tower for whoever arrives.

     const room = createRoom(game)        index.js: { scene: room.scene, world: room.world, lightAt: room.lightAt, spawn: room.spawn, … }
       room.scene  room.world { solids, surface, floor }  room.lightAt(x, z)
       room.update(dt, time, who)         in every frame: whatever moves here moves by itself, to where the calls below send it
       room.spawn  { x, y, z, yaw, look, pitch }  through the gate, looking west at the tower before the sun.  room.spawns: { gate, pier, punch, landing, top }
       room.exit   { x, z, w, d }                 the gate back to the plateau: index.js says where to. Until then room.gate(false) shuts it (barrier 'gate')
       room.stairs(deg) → { x, y, z }             the middle of the stairs at this angle: 20 at their foot (east, a little south), 180 the first landing
                                                  (west), 360 the landing of the office (east), 560 where they come out at the top. r: another radius (6 to 8.5)

   WHERE THINGS ARE   room.points, each { x, y, z } with y the floor there, and yaw (somebody who stands there looks that way) or face (a machine
                      that stands there looks that way: 0 south, π/2 east)
       gate telescope                                     where one arrives. telescope: where one stands to look through it, on the neck
       dafni dafniUp dafniTop  miller fisher mirror lefteris fisherPier       the people. miller: he sits on a step (seat .2 lower in front of him)
       granny { stairs, punch, top, balcony, landing, pier }
       punch punchLever pipe                              the punch house: the floor under the middle of the desk (6 m free, face 0), its lever, the
                                                          mouth of the tube over the desk (where the ribbon goes: { x, y, z } in the air)
       reelBig { …, bend: 7.5, up: 2.1 }  reelTest  benchD  leverYes leverNo      the hall. reelBig: the middle of the round north wall, 18 m of it are free
       benchTwo twin trial                                the office on the landing: the counter, the board on the wall of the tower, the lever beside it
       cover crate hook unknown                           the tarpaulin (= benchD), the box of the third lamp, where one stands under its hook, and the
                                                          lamp itself up there ({ x, y, z } of its middle)
       bookHalting bookReductions boat seat               the two books (where they lie), where one steps into the boat, the bench of the first landing
       lanterns [22] { x, y, z, face, red }               nos. 1 to 22 of the design, 0 first. y: the floor at its foot. face: it looks at whoever lights it
       cliff                                              where one goes down out of the yard, to the stairs in the rock
       plateau mountain plain coast lighthouse            far away, at their true place, to look at from the telescope
     room.sights   [{ from, at }…] three pictures for s.look({ from, at }) on arriving: the tower before the sun, the lamps, the queue on the stairs

   WHAT MOVES   each call starts a movement that update() finishes. With { now: true } as the last argument it is there at once. Nothing here plays
                a sound or remembers anything.
       room.lamp('yes' | 'no' | 'unknown', on)   the three great lamps over the balcony. unknown is only seen once it hangs
       room.crate(full)              the third lamp lies in its box (true), or the box is empty
       room.hang(there)              the third lamp goes up to its hook, dark until lamp('unknown', true)        room.lampModel() → a small one to carry
       room.cover(there)             the tarpaulin over the bench of D. true: it lies over it and is solid. false: it is pulled off and lies beside it
       room.night(k)                 0: the red sun stands still, half in the sea. 1: it is down, the sky is dark, stars. Between: it sinks. (No
                                     movement of its own: play counts the twenty seconds.) Lanterns and lamps that burn stay as they are
       room.lantern(i, on)           one of the 22
       room.book('halting' | 'reductions', there)      false when it has been taken
       room.gate(open)               the gate to the plateau       room.sail(k)  the boat: 0 it lies at the pier, 1 it is gone
       room.country                  what is far, land/country.js: country.point('village')

   NOT AS docs/places/tower.md HAS IT
       The trial tape stands at (1.6, −4.2) under the great tape and looks south like it, and the bench of D at (−3.4, 0.4) looks east: at (0, 0) and
       (−3.5, 0) they would stand in each other. Lefteris is at (−3.4, −4.6), beside the trial tape.
       The lever of the office is beside the board on the wall, at (6.5, 2.95), not on the counter: the counter is full from end to end.
       The landing of the office is 7.2 m long (z −3.6 to 3.6) so that counter and shelf fit. The opening to the balcony begins at z −2.7, where the round
       wall with the great tape ends.
       The stairs in the rock begin at (19.3, 12.6), not at (10, 12): so each of the three runs is 23 m long and not steeper than 35 degrees. Under them a
       quay leads along the rock to the pier. For the feet a run is one slope (world.ground, cliffY of plan.js), its steps are only seen.
       The three great lamps hang where all the country sees them (SHAPES.tower of country.js): z −8.3, 0 and 8.3, 26 to 30 m over the yard. The levers
       and the place where one hangs the third stay on the balcony.
       The poles stand on the south side of the neck, where the line of the plateau comes in, and its six lanterns on the north side. */
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { box, circle, poly } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { course, createCountry, toRegion } from '../land/country.js';
import { C, bake, createLook } from './look.js';
import { CLIFF, FLIGHTS, NECK, OFFICE, PIER, R0, R1, REST, RISE, SEA, TOP, YARD, cliffY, neckY, stairY } from './plan.js';
import { boatModel } from '../land/ride.js';
import { createProps } from './props.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
export { FLIGHTS, NECK, PIER, stairY };
const at = (deg, r) => [Math.cos(deg * RAD) * r, Math.sin(deg * RAD) * r], sector = (r0, r1, a0, a1) => [at(a0, r0), at(a0, r1), at(a1, r1), at(a1, r0)];
/** yaw of somebody at this angle who looks at the tower, away from it, or along the stairs upwards. */
const inward = deg => Math.atan2(-Math.cos(deg * RAD), -Math.sin(deg * RAD)), outward = deg => inward(deg) + Math.PI, upstairs = deg => Math.atan2(-Math.sin(deg * RAD), Math.cos(deg * RAD));

/* ---------- Shapes ---------- */
/** A column over a footprint of [x, z] points: top, sides and, if asked, its underside. size: metres that the picture covers. */
function prism(points, y0, y1, { size = 2, top = true, sides = true, under = false, skip = [] } = {}) {
  let area = 0; points.forEach(([x, z], i) => { const [a, b] = points[(i + 1) % points.length]; area += x * b - a * z; });
  const p = area > 0 ? [...points].reverse() : points, n = p.length, cx = p.reduce((s, q) => s + q[0], 0) / n, cz = p.reduce((s, q) => s + q[1], 0) / n, k = size || 1;
  return shape(tri => {
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (top) tri([cx, y1, cz, cx / k, cz / k], [a[0], y1, a[1], a[0] / k, a[1] / k], [b[0], y1, b[1], b[0] / k, b[1] / k]);
      if (under) tri([cx, y0, cz, cx / k, cz / k], [b[0], y0, b[1], b[0] / k, b[1] / k], [a[0], y0, a[1], a[0] / k, a[1] / k]);
      if (sides && !skip.includes(area > 0 ? (2 * n - 2 - i) % n : i)) { const A = [a[0], y0, a[1], 0, y0 / k], B = [b[0], y0, b[1], l / k, y0 / k], Cc = [b[0], y1, b[1], l / k, y1 / k], D = [a[0], y1, a[1], 0, y1 / k]; tri(A, B, Cc); tri(A, Cc, D); }
    }
  }, { flat: true });
}
/** Rock that falls from an edge down into the sea: band under band, each leans out further. `edge` is a line of [x, y, z], and the sea is on its left
    (so a closed outline goes against the clock as seen from above). from: whatever it leans away from. levels: [how deep, how far out]. */
const FALL = [[0, 0], [5, 1.2], [17, 2.8], [31, 4.6], [49.5, 8]];
function cliff(edge, from, { levels = FALL, seed = 3, size = 7 } = {}) {
  const r = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233 + seed) * 43758.5453; return v - Math.floor(v); };
  const rows = levels.map(([d, o], k) => edge.map(([x, y, z], i) => { const [cx, cz] = from(x, z), l = Math.hypot(x - cx, z - cz) || 1, w = o * (k ? .65 + .8 * r(i, k) : 1), low = y - d - (k && k < levels.length - 1 ? 3 * r(i + 7, k) : 0); return [x + (x - cx) / l * w, Math.max(SEA - 1.5, low), z + (z - cz) / l * w]; }));
  return shape(tri => {
    for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i + 1 < edge.length; i++) {
      const [a, b, c, d] = [rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i]].map(p => [...p, (p[0] + p[2]) / size, p[1] / size]);
      if (i + k & 1) { tri(d, c, b); tri(d, b, a); } else { tri(d, c, a); tri(c, b, a); }
    }
  }, { flat: true });
}
const tiled = (s, u, v = u) => ({ ...s, uv: s.uv.map((t, i) => t * (i % 2 ? v : u)) });

export function createRoom(game) {
  const scene = new THREE.Scene(), look = createLook(), { mat } = look, T = createProps();
  /* Sky, sun, sea, the two lamps for whoever walks, and all the country east of here, each thing at its true place. */
  const far = createCountry('k25/tower', { scene, lit: () => game.shared?.lit });

  const b = batch(bake), solids = [], hide = { cam: false };
  const put = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1) => { const m = pose(x, y, z, turn, size); for (const p of parts) b.add(p.s, mat[p.m ?? 'plain'], { at: m, tint: p.tint, line: p.line ?? true, lit: p.lit }); };
  const add = (s, m = 'plain', tint = C.stone, line = true) => b.add(s, mat[m], { tint, line });
  /** A low wall from a to b on ground of height y: seen, solid for the feet, nothing for the lens, and nobody jumps over it. */
  const wall = (a, c, y, { h = .85, t = .3, tint = C.dark, unseen = 3.2 } = {}) => {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / l * t / 2, nz = (c[0] - a[0]) / l * t / 2, q = [[a[0] + nx, a[1] + nz], [c[0] + nx, c[1] + nz], [c[0] - nx, c[1] - nz], [a[0] - nx, a[1] - nz]];
    if (h) add(prism(q, y - .3, y + h, { size: 2 }), 'wall', tint);
    solids.push(poly(q, y - .3, y + h + unseen, hide));
  };
  const walls = (pts, y, o) => pts.slice(1).forEach((p, i) => wall(pts[i], p, y, o));

  /* ---------- The cape: rock, yard, neck ---------- */
  const DEEP = SEA - 4, S0 = CLIFF.z[0], tip = [[24.6, -12.6], [6, -12.6], [1, -11.4], ...[255, 235, 215, 195, 175, 155, 135, 115].map(a => at(a, 10.8)), [1, 11.4], [6, 12.6], [24.6, 12.6]];
  add(prism(tip, 0, YARD, { size: 2, sides: false }), 'flag', C.flag, false);
  const mid = (x, z) => [Math.max(-1, Math.min(18, x)), 0], edgeAt = pts => pts.map(([x, z, y = YARD]) => [x, y, z]);
  /* North and west one long fall. In the south the stairs are cut into it (below), with a ledge beside them where the yard ends round. */
  add(cliff(edgeAt([[24.6, -4], [24.6, -9], [24.6, -12.6], [18, -12.6], [12, -12.6], [6, -12.6], [1, -11.4], ...[255, 235, 215, 195, 175, 155, 135].map(a => at(a, 10.8)), [CLIFF.x0 - .6, 9.4], [CLIFF.x0 - .5, S0, .2]]), mid, { seed: 5 }), 'rock', C.rock, false);
  add(cliff(edgeAt([[CLIFF.x1 + .4, S0], [24.6, S0], [24.6, 8], [24.6, 4]]), mid, { seed: 9 }), 'rock', C.rock, false);
  add(prism([[CLIFF.x0 - .6, 9], [-4.4, 9.9], [1, 11.2], [6, 12.5], [6, S0 + .05], [CLIFF.x0 - .6, S0 + .05]], -1, YARD - .5, { size: 4 }), 'rock', C.rock);
  solids.push(circle(0, 0, 10.8, DEEP, YARD), box(1, 24.6, -12.6, S0, DEEP, YARD), box(CLIFF.x0 - 4, 1, 4, S0, DEEP, YARD - .5));
  const DOOR = { x0: CLIFF.x1 - CLIFF.land + .1, x1: CLIFF.x1 };   /* where one goes down out of the yard */
  walls([[24.45, -3.6], [24.45, -12.45], [6, -12.45], [1, -11.25], ...[255, 235, 215, 195, 175, 155, 135, 115].map(a => at(a, 10.65)), [1, 11.25], [6, 12.45], [DOOR.x0 - .15, 12.45]], YARD);
  walls([[DOOR.x1 + .15, 12.45], [24.45, 12.45], [24.45, 3.6]], YARD);
  /* The neck climbs four metres to the gate. It looks like a ramp, and under the feet it is forty low slabs. */
  const N = NECK, ramp = shape(tri => {
    const q = (x, z, y) => [x, y, z, x / 2, z / 2];
    tri(q(N.x0, N.z, N.y0), q(N.x1, N.z, N.y1), q(N.x1, -N.z, N.y1)); tri(q(N.x0, N.z, N.y0), q(N.x1, -N.z, N.y1), q(N.x0, -N.z, N.y0));
  }, { flat: true });
  add(ramp, 'flag', C.flag, false);
  for (const s of [-1, 1]) {
    const along = [23.6, 30, 37, 44, 51, 58, 65, 72].map(x => [x, N.y0 + Math.max(0, Math.min(1, (x - N.x0) / (N.x1 - N.x0))) * (N.y1 - N.y0) + .02, s * N.z]);
    add(cliff(s > 0 ? along : along.reverse(), x => [x, 0], { seed: 11 + s, levels: FALL.map(([d, o]) => [d + .05, o * 1.25]) }), 'rock', C.rock, false);
    /* its parapet follows the slope */
    add(shape(tri => {
      const z0 = s * (N.z - .3), z1 = s * N.z, P = (x, z, dy) => [x, neckLine(x) + dy, z, x / 2, dy], neckLine = x => N.y0 + (x - N.x0) / (N.x1 - N.x0) * (N.y1 - N.y0);
      const f = (a, c, d, e) => (s > 0 ? (tri(a, c, d), tri(a, d, e)) : (tri(c, a, e), tri(c, e, d)));
      f(P(N.x0, z1, -.2), P(N.x1, z1, -.2), P(N.x1, z1, .85), P(N.x0, z1, .85)); f(P(N.x1, z0, 0), P(N.x0, z0, 0), P(N.x0, z0, .85), P(N.x1, z0, .85)); f(P(N.x0, z1, .85), P(N.x1, z1, .85), P(N.x1, z0, .85), P(N.x0, z0, .85));
    }, { flat: true }), 'wall', C.dark);
  }
  for (const s of [-1, 1]) { const z = s * (N.z - .12); add(block(N.x0 - .35, N.x0 + .2, YARD - .3, YARD + 1.15, z - .3, z + .3, { size: 2, skip: 'y' }), 'wall', C.dark); solids.push(box(N.x0 - .35, N.x0 + .2, z - .3, z + .3, YARD - .3, YARD + 4, hide)); }
  for (let i = 0; i < 40; i++) { const x0 = N.x0 + i * (N.x1 - N.x0) / 40, x1 = x0 + (N.x1 - N.x0) / 40, y = YARD + (i + 1) / 10; solids.push(box(x0, x1, -N.z, N.z, DEEP, y), box(x0, x1, -N.z, -N.z + .3, y, y + 4.2, hide), box(x0, x1, N.z - .3, N.z, y, y + 4.2, hide)); }
  /* Rocks in the water under the neck and round the tip. */
  for (const [x, z, r, h] of [[30, -17, 2.6, 2.6], [41, 16.5, 2.2, 1.7], [52, -16, 3, 3], [60, 17, 2.4, 2], [-22, 8, 2.8, 2.4], [-21, -11, 2.2, 1.6], [-11.5, 23, 1.7, 1], [20, -25, 2.6, 1.9], [31, 22, 2.3, 2.2]])
    add(placed(loft([[-1.4, r * 1.2, r], [h * .6, r * .8, r * .7], [h, r * .3, r * .25]], 6, true), pose(x, SEA, z, x)), 'rock', C.rock);

  /* ---------- The gate: the same portal, landing and steps as the inner door of k25/plateau has (INNER there is 57.6 west, 70.4 here) ---------- */
  const GATE = { x: 70.4, w: 3.4, h: 6.2, steps: 74.4 }, gy = N.y1, LOW = 4;
  add(prism([[69.9, -5.6], [GATE.steps, -5.6], [GATE.steps, 5.6], [69.9, 5.6]], LOW - 2, gy, { size: 2 }), 'flag', C.flag, false); solids.push(box(69.9, GATE.steps, -5.6, 5.6, DEEP, gy));
  for (let i = 0; i < 10; i++) { const x = GATE.steps + i * .3, y = gy - (i + 1) * .2; add(block(x, x + .3, LOW - 1, y, -5, 5, { size: 1.5, skip: 'yzZ' }), 'flag', i % 2 ? C.flag : '#bdb7d4', false); solids.push(box(x, x + .3, -5, 5, DEEP, y)); }
  add(block(77.4, 82, LOW - 1, LOW, -5, 5, { size: 2, skip: 'y' }), 'flag', C.flag, false); solids.push(box(77.4, 84, -5, 5, DEEP, LOW), box(79, 84, -6, 6, LOW, 16, hide));
  for (const s of [-1, 1]) {
    const side = (x0, x1, z0, z1, y0, y1, m = 'wall', tint = C.stone) => { const a = Math.min(s * z0, s * z1), c = Math.max(s * z0, s * z1); add(block(x0, x1, y0, y1, a, c, { size: 2, skip: 'y' }), m, tint); solids.push(box(x0, x1, a, c, DEEP, y1)); };
    side(GATE.x - 1.2, GATE.x + 1.2, GATE.w, 5.6, LOW - 2, gy + GATE.h + 2.6); side(GATE.x + 1.2, 78, 5, 5.6, LOW - 1, LOW + 7.4);
    add(placed(block(0, .16, 0, GATE.h - .2, 0, GATE.w - .1, { size: 0 }), pose(GATE.x + 1.05, gy, s * GATE.w, Math.PI / 2 - s * .22)), 'plain', C.bronze);
  }
  add(block(GATE.x - 1.2, GATE.x + 1.2, gy + GATE.h, gy + GATE.h + 2.6, -GATE.w, GATE.w, { size: 2 }), 'wall', C.stone); solids.push(box(GATE.x - 1.2, GATE.x + 1.2, -GATE.w, GATE.w, gy + GATE.h, gy + 9));
  add(block(GATE.x - 1.4, GATE.x + 1.4, gy + GATE.h + 2.6, gy + GATE.h + 3.1, -6, 6, { size: 0 }), 'plain', C.dark);
  const shut = box(72.8, 73.2, -5, 5, gy, gy + 8, { barrier: 'gate', cam: false });
  solids.push(shut);

  /* ---------- The stairs in the rock, and the quay at its foot ---------- */
  {
    const { x0, x1, land, z: Z, y: Y } = CLIFF, W0 = x0 + land, E0 = x1 - land, NS = 53, TREAD = [C.flag, '#a9a3c4'], wob = (i, k) => { const v = Math.sin(i * 41.3 + k * 17.7) * 9571.3; return v - Math.floor(v); };
    const line = (run, x) => cliffY(x, (Z[run] + Z[run + 1]) / 2);
    /** The face of rock between two strips: from `lo` up to `hi` along the plane z, facing south. It is rough, but never comes out over the strip under it. */
    const face = (z, xa, xb, lo, hi, tint = C.rock) => add(shape(tri => {
      const n = Math.max(2, Math.round((xb - xa) / 2.6)), m = 4, p = (i, k) => { const x = xa + (xb - xa) * i / n, a = lo(x), c = Math.max(a, hi(x)), inner = k > 0 && k < m; return [x + (inner && i > 0 && i < n ? (wob(i, k) - .5) * 1.1 : 0), a + (c - a) * k / m, z - (inner ? wob(k, i) * .75 * Math.min(1, (c - a) / 5) : 0)]; };
      for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const [a, b, c, d] = [p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)].map(q => [...q, q[0] / 5, q[1] / 5]); if (i + k & 1) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); } }
    }, { flat: true }), 'rock', tint, false);
    for (let run = 0; run < 3; run++) {
      const west = run % 2 === 0, za = Z[run], zb = Z[run + 1], a = west ? E0 : W0, b = west ? W0 : E0, d = (b - a) / NS, h = (Y[run + 1] - Y[run]) / NS;
      add(shape(tri => {
        const q = (x, y, z) => [x, y, z, x / 1.5, (z + y) / 1.5], flat = (xa, xb, y) => { const l = Math.min(xa, xb), r = Math.max(xa, xb); tri(q(l, y, zb), q(r, y, zb), q(r, y, za)); tri(q(l, y, zb), q(r, y, za), q(l, y, za)); };
        for (let i = 0; i < NS; i++) { const x = a + i * d, y = Y[run] + (i + .5) * h; flat(x, x + d, y); const y1 = y, y0 = i === NS - 1 ? Y[run + 1] : y + h, e = x + d; if (d > 0) { tri(q(e, y0, zb), q(e, y0, za), q(e, y1, za)); tri(q(e, y0, zb), q(e, y1, za), q(e, y1, zb)); } else { tri(q(e, y0, za), q(e, y0, zb), q(e, y1, zb)); tri(q(e, y0, za), q(e, y1, zb), q(e, y1, za)); } }
        flat(west ? E0 : x0, west ? x1 : W0, Y[run]); flat(west ? x0 : E0, west ? W0 : x1, Y[run + 1]);
      }, { flat: true }), 'flag', TREAD[0], false);
      /* its own rock down to the strip below, and on the edge a low parapet that follows it, open where one turns */
      const below = x => run < 2 ? line(run + 1, x) : PIER.y - (x > PIER.x1 ? 2.5 : 0), open = west ? [W0, x1] : [x0, E0];
      face(zb, x0, x1, below, x => line(run, x));
      add(shape(tri => {
        const n = 9, P = (i, z, up) => { const x = open[0] + (open[1] - open[0]) * i / n; return [x, line(run, x) + up, z, x / 2, up / 2]; }, f = (p, q, r, t) => { tri(p, q, r); tri(p, r, t); };
        const cut = [...new Set([open[0], a, b, open[1]])].sort((p, q) => p - q);
        for (let i = 0; i + 1 < cut.length; i++) { const V = (x, z, up) => [x, line(run, x) + up, z, x / 2, up / 2], l = cut[i], r = cut[i + 1], i0 = zb - .28, o0 = zb; f(V(l, o0, -.4), V(r, o0, -.4), V(r, o0, .85), V(l, o0, .85)); f(V(r, i0, -.1), V(l, i0, -.1), V(l, i0, .85), V(r, i0, .85)); f(V(l, o0, .85), V(r, o0, .85), V(r, i0, .85), V(l, i0, .85)); if (!i) f(V(l, i0, -.4), V(l, o0, -.4), V(l, o0, .85), V(l, i0, .85)); if (i === cut.length - 2) f(V(r, o0, -.4), V(r, i0, -.4), V(r, i0, .85), V(r, o0, .85)); }
      }, { flat: true }), 'wall', C.dark);
      solids.push(box(open[0], open[1], zb - .28, zb, DEEP, 14, hide));
      if (run) solids.push(box(west ? x0 : W0, west ? E0 : x1, za - .05, za, DEEP, 14, hide));
    }
    /* The rock itself, for the lens and for whoever does not walk there: coarse, just under the steps. The landings, the quay and the pier are exact. */
    for (let run = 0; run < 3; run++) {
      const n = 8, west = run % 2 === 0; for (let i = 0; i < n; i++) { const p = W0 + (E0 - W0) * i / n, q = W0 + (E0 - W0) * (i + 1) / n; solids.push(box(p, q, Z[run], Z[run + 1], DEEP, Math.min(line(run, p), line(run, q)) - .25)); }
      solids.push(box(x0, W0, Z[run], Z[run + 1], DEEP, west ? Y[run + 1] : Y[run]), box(E0, x1, Z[run], Z[run + 1], DEEP, west ? Y[run] : Y[run + 1]));
    }
    solids.push(box(x0, PIER.x1, Z[3], Z[4], DEEP, PIER.y), box(PIER.x0, PIER.x1, Z[4], PIER.z1, DEEP, PIER.y));
    /* the wall of rock over the first run, and what closes the strips at both ends */
    face(S0 + .02, x0, DOOR.x0 + .1, x => line(0, x), x => x < 1 ? YARD - .5 : YARD);
    for (const [x, s] of [[x0, -1], [x1, 1]]) {
      const n = [0, 1, 2]; for (const run of n) add(shape(tri => { const y = line(run, x), q = (z, v) => [x, v, z, z / 5, v / 5], a = q(Z[run], SEA - 1.5), b = q(Z[run + 1], SEA - 1.5), c = q(Z[run + 1], y), d = q(Z[run], y); if (s > 0) { tri(b, a, d); tri(b, d, c); } else { tri(a, b, c); tri(a, c, d); } }, { flat: true }), 'rock', C.rock, false);
      for (const run of n) { const y = line(run, x); if (run === 0 && s > 0 || run === 1 || run === 2) add(block(s > 0 ? x - .28 : x, s > 0 ? x : x + .28, y - .1, y + .85, Z[run], Z[run + 1], { size: 2, skip: 'y' }), 'wall', C.dark); }
      solids.push(box(s > 0 ? x : x - .3, s > 0 ? x + .3 : x, S0, Z[4], DEEP, 14, hide));
    }
    solids.push(box(x0, DOOR.x0, S0, S0 + .05, DEEP, 14, hide));
    /* the quay */
    add(block(x0, PIER.x1, SEA - 1, PIER.y, Z[3], Z[4], { size: 2, skip: 'yz' }), 'flag', C.flag); add(block(PIER.x0, PIER.x1, SEA - 1, PIER.y, Z[4], PIER.z1, { size: 2, skip: 'yz' }), 'flag', C.flag);
    walls([[x0 + .15, Z[3]], [x0 + .15, Z[4] - .15], [PIER.x0, Z[4] - .15]], PIER.y, { h: 0 }); solids.push(box(PIER.x1 - .2, PIER.x1, Z[3], PIER.z1, DEEP, PIER.y + 5, hide), box(PIER.x0, PIER.x0 + .2, Z[4], PIER.z1, DEEP, PIER.y + 5, hide), box(PIER.x0, PIER.x1, PIER.z1 - .2, PIER.z1, DEEP, PIER.y + 5, hide));
    for (const [x, z] of [[PIER.x0 + .3, 22.6], [PIER.x1 - .3, 26.2], [PIER.x0 + .3, 27], [PIER.x1 - .3, 22], [1.4, Z[4] - .35], [-4, Z[4] - .35]]) put(T.bollard(), x, PIER.y, z);
  }

  /* ---------- The tower ---------- */
  add(tiled(loft([[1, 6.15], [YARD, 6.12], [YARD + .5, R0], [TOP - .03, R0]], 20), 12, 9), 'wall', C.stone);
  solids.push(circle(0, 0, R0, -3, TOP));
  const panes = [];
  /* Narrow windows beside the stairs and over the yard: somebody has always kept a light in there. */
  for (const [deg, y] of [...[62, 108, 152, 212, 262, 318, 418, 462, 506].map(d => [d, stairY(d) + 1.7]), [352, 4.6], [8, 4.6], [340, 8.8], [0, 8.8]]) {
    const [x, z] = at(deg, R0 - .04), m = pose(x, y, z, outward(deg)), stone = (x0, x1, y0, y1, d) => add(placed(block(x0, x1, y0, y1, 0, d, { size: 0, skip: 'z' }), m), 'plain', C.dark, false);
    stone(-.42, .42, -.2, -.06, .22); stone(-.36, -.22, -.06, 1.24, .14); stone(.22, .36, -.06, 1.24, .14); stone(-.42, .42, 1.24, 1.42, .2);
    panes.push(...placed(block(-.22, .22, -.06, 1.24, 0, .08, { size: 0, skip: 'zxXyY' }), m).pos); stone(-.025, .025, -.06, 1.24, .1); stone(-.22, .22, .6, .66, .1);
  }
  /* The stairs. The first two flights stand on masonry down to the rock, the third hangs on the wall over the first. Outside, a parapet. */
  const stepTint = [C.flag, '#bdb7d4'];
  FLIGHTS.forEach((f, fi) => {
    const d = (f.a1 - f.a0) / f.n, hung = fi === 2;
    for (let k = 0; k < f.n; k++) {
      const a0 = f.a0 + k * d, a1 = a0 + d, y = f.y0 + (k + 1) * RISE, foot = hung ? y - .45 : YARD - .2, tread = sector(R0, R1, a0, a1), rail = sector(R1, R1 + .3, a0, a1);
      add(prism(tread, y - RISE, y, { size: 1.5, skip: [1, 2, 3] }), 'flag', stepTint[k % 2], false);
      add(prism(rail, foot, y + .9, { size: 2, skip: [0, 2] }), 'wall', C.dark, false);
      if (hung) add(prism(sector(R0, R1 + .3, a0, a1), foot, foot + .02, { top: false, sides: false, under: true }), 'plain', '#6f6a94', false);
      solids.push(poly(tread, hung ? foot : -3, y), poly(rail, foot, y + .9 + 3, hide));
    }
    if (hung) for (let a = f.a0 + 8; a < f.a1; a += 17) { const y = stairY(a) - .45, [x, z] = at(a, R0), [ox, oz] = at(a, R1); add(shape(tri => { tri([x, y - 1.7, z, 0, 0], [ox, y, oz, 1, 1], [x, y, z, 0, 1]); tri([x, y - 1.7, z, 0, 0], [x, y, z, 0, 1], [ox, y, oz, 1, 1]); }, { flat: true }), 'plain', C.dark); }
  });
  /* The first landing, west: a bench against the wall, and the sun in front of it. */
  { const s = sector(R0, R1, 172, 188), r = sector(R1, R1 + .3, 172, 188); add(prism(s, YARD - .2, REST, { size: 1.5, skip: [1, 2, 3] }), 'flag', C.flag, false); add(prism(r, YARD - .2, REST + .9, { skip: [0, 2] }), 'wall', C.dark, false); solids.push(poly(s, -3, REST), poly(r, 0, REST + 4, hide)); }
  put(T.bench(1.9), -6.32, REST, 0, Math.PI / 2); solids.push(box(-6.6, -6.05, -.95, .95, REST, REST + .47, hide));
  /* The landing of the office, east, over the foot of the stairs: it stands on two pillars in the yard. */
  const L = { x0: 5.6, x1: 12, z: 3.6 };
  add(block(L.x0, L.x1, OFFICE - .45, OFFICE, -L.z, L.z, { size: 1.5 }), 'flag', C.flag);
  for (const z of [-3.1, 3.1]) { add(block(11.3, 11.9, YARD, OFFICE - .45, z - .3, z + .3, { size: 2, skip: 'yY' }), 'wall', C.stone); solids.push(box(11.3, 11.9, z - .3, z + .3, YARD, OFFICE)); add(shape(tri => { tri([6, OFFICE - 3, z, 0, 0], [11.3, OFFICE - .45, z, 1, 1], [6, OFFICE - .45, z, 0, 1]); tri([6, OFFICE - 3, z, 0, 0], [6, OFFICE - .45, z, 0, 1], [11.3, OFFICE - .45, z, 1, 1]); }, { flat: true }), 'plain', C.dark); }
  solids.push(box(L.x0, L.x1, -L.z, L.z, OFFICE - .45, OFFICE));
  const office = (a, c) => { add(block(Math.min(a[0], c[0]) - .15, Math.max(a[0], c[0]) + .15, OFFICE - .45, OFFICE + .9, Math.min(a[1], c[1]) - .15, Math.max(a[1], c[1]) + .15, { size: 2, skip: 'y' }), 'wall', C.dark); wall(a, c, OFFICE, { h: 0, unseen: 4 }); };
  office([7.75, -L.z + .15], [L.x1 - .15, -L.z + .15]); office([L.x1 - .15, -L.z + .15], [L.x1 - .15, L.z - .15]); office([L.x1 - .15, L.z - .15], [7.75, L.z - .15]);
  /* the two corners where its parapet meets the one of the stairs */
  for (const k of [-1, 1]) { const q = [[7.3, 4.2 * k], [7.5, 4.45 * k], [7.95, 3.65 * k], [7.7, 3.5 * k]]; add(prism(q, OFFICE - .45, OFFICE + .9, { size: 2 }), 'wall', C.dark); solids.push(poly(q, OFFICE - .4, OFFICE + 3, hide)); }
  add(prism(sector(R0, R1 + .3, 329, 330), YARD, OFFICE - .45, { size: 2 }), 'wall', C.stone);

  /* ---------- The hall at the top ---------- */
  const OPEN = [200, 455], CUT = [95, 200], WALL = [200.5, 339.5];
  add(prism(Array.from({ length: 20 }, (_, i) => at(i * 18, R0 + .02)), TOP - .02, TOP, { size: 1.5, sides: false }), 'flag', C.flag, false);
  for (let a = OPEN[0]; a < OPEN[1]; a += 15) { const q = sector(R0 - .2, 8, a, Math.min(OPEN[1], a + 15)); solids.push(poly(q, TOP - .45, TOP)); add(prism(sector(R0, 8, a, Math.min(OPEN[1], a + 15)), TOP - .45, TOP, { size: 1.5, under: true, skip: a > OPEN[0] && a + 15 < OPEN[1] ? [0, 2, 3] : [3] }), 'flag', C.flag, false); }
  /* The round wall of the north, with the great tape on its inner side, and the roof on it and on five pillars. */
  const arc = (r0, r1, a0, a1, y0, y1, step, m, tint, line = true) => { for (let a = a0; a < a1 - .01; a += step) { const q = sector(r0, r1, a, Math.min(a1, a + step)); add(prism(q, y0, y1, { size: 2, skip: a > a0 && a + step < a1 ? [0, 2] : [] }), m, tint, line); } };
  arc(7.5, 8, WALL[0], WALL[1], TOP, TOP + 4, 13.9, 'wall', C.stone, false);
  for (let a = WALL[0]; a < WALL[1] - .01; a += 13.9) solids.push(poly(sector(7.5, 8, a, Math.min(WALL[1], a + 13.9)), TOP, TOP + 4));
  const PILLARS = [[32, 7.72], [63, 7.72], [93, 7.72], [126, 5.72], [149, 5.72]];
  for (const [a, r] of PILLARS) { const [x, z] = at(a, r); add(placed(loft([[0, .3], [.25, .22], [3.75, .22], [4, .3]], 6), pose(x, TOP, z)), 'plain', C.stone); solids.push(circle(x, z, .24, TOP, TOP + 4, hide)); }
  add(loft([[TOP + 4, 8.5], [TOP + 4.35, 8.7], [TOP + 4.6, 8.2], [TOP + 6.4, 6.4]], 20), 'plain', '#7d7aa6');
  /* From here up it is the tower that one sees from the hill of the village: SHAPES.tower of land/country.js, with its foot at the yard. */
  add(tiled(loft([[TOP + 6.4, 6.4], [TOP + 7.6, 7.5], [TOP + 10, 7.5], [TOP + 11.4, 6.6], [YARD + 46, 5.7], [YARD + 47, 6.5], [YARD + 49, 6.4], [YARD + 50, 5.4], [YARD + 66, 4.4], [YARD + 68, 7.4], [YARD + 72, 7.4], [YARD + 74, 3.4], [YARD + 98, 1.5]], 12), 8, 24), 'wall', C.stone);
  add(loft([[YARD + 98, .8], [YARD + 118, .2]], 4), 'plain', C.dark);
  solids.push(circle(0, 0, 8.6, TOP + 4, TOP + 4.6));
  /* Parapets: south-east on the edge, then along the well of the stairs, and a piece between the stairs and the wall. */
  for (let a = 30; a < 94; a += 16) wall(at(a, 7.85), at(Math.min(95, a + 16), 7.85), TOP);
  wall(at(95, 8), at(95, 5.85), TOP); for (let a = 95; a < 188; a += 15.5) wall(at(a, 5.85), at(Math.min(188, a + 15.5), 5.85), TOP);
  /* The balcony of the lamps, east: a floor on brackets, a parapet, and over it the beam with three hooks. */
  const B = { x0: 7, x1: 10.2, z: 4 };
  add(block(B.x0, B.x1, TOP - .45, TOP, -B.z, B.z, { size: 1.5 }), 'flag', C.flag); solids.push(box(B.x0, B.x1, -B.z, B.z, TOP - .45, TOP));
  walls([[B.x0 + .4, -B.z + .15], [B.x1 - .15, -B.z + .15], [B.x1 - .15, B.z - .15], [B.x0 + .4, B.z - .15]], TOP);
  for (const z of [-3.6, 3.6]) add(shape(tri => { tri([6, TOP - 3, z, 0, 0], [B.x1, TOP - .45, z, 1, 1], [6, TOP - .45, z, 0, 1]); tri([6, TOP - 3, z, 0, 0], [6, TOP - .45, z, 0, 1], [B.x1, TOP - .45, z, 1, 1]); }, { flat: true }), 'plain', C.dark);
  /* The beam of the three great lamps, high over the balcony, as all the country sees it. */
  const HOOK = { x: 9, y: YARD + 28.6, z: [-8.3, 0, 8.3] };
  add(block(6, 9.8, HOOK.y, HOOK.y + 1.8, -11.5, 11.5, { size: 2 }), 'wall', C.stone); add(block(8.7, 9.3, HOOK.y + 1.8, HOOK.y + 4.4, -.3, .3, { size: 0 }), 'plain', C.bronze);

  /* ---------- The punch house: a roof on a back wall and two posts. The machine in it is land/punch.js ---------- */
  const PUNCH = { x: 16, z: -9 };
  add(block(12.8, 19.2, YARD, YARD + 3.3, -10.5, -10.15, { size: 2, skip: 'y' }), 'wall', C.stone); solids.push(box(12.8, 19.2, -10.5, -10.15, YARD, YARD + 3.6));
  for (const x of [12.95, 19.05]) { add(block(x - .12, x + .12, YARD, YARD + 3.1, -7.75, -7.5, { size: 0, skip: 'yY' }), 'plain', C.dark); solids.push(circle(x, -7.62, .14, YARD, YARD + 3.1, hide)); }
  add(shape(tri => { const q = (x, y, z) => [x, y, z, x / 2, z / 2]; for (const [y, flip] of [[0, false], [-.14, true]]) { const a = q(12.5, YARD + 3.75 + y, -10.9), c = q(19.5, YARD + 3.75 + y, -10.9), d = q(19.5, YARD + 3.1 + y, -7.2), e = q(12.5, YARD + 3.1 + y, -7.2); flip ? (tri(a, c, d), tri(a, d, e)) : (tri(c, a, e), tri(c, e, d)); } }, { flat: true }), 'plain', '#7d7aa6');
  put(T.clock(), 19.05, YARD + 2.2, -7.45);
  /* The tube: from over the desk up to the roof, then one long line through the air to the wall of the tower and up it to the hall. */
  const MOUTH = { x: 19.9, y: YARD + 2.3, z: -9.75 }, tube = [[MOUTH.x, MOUTH.y, MOUTH.z], [MOUTH.x, YARD + 4.6, MOUTH.z], [19.3, YARD + 5.1, -9.4], [5.4, 16.6, -3.5], [4.95, 17.4, -3.5], [4.95, TOP + .6, -3.5]];
  add(T.tube(tube), 'plain', C.bronze);

  /* ---------- Poles with all the wires of the country, the telescope, the gull that waits ---------- */
  const poleAt = i => { const x = 67.4 - i * 3.72; return [x, neckY(x), N.z + .3]; }, wires = [];
  for (let i = 0; i < 12; i++) { const [x, y, z] = poleAt(i); put(T.pole(), x, y - 2.4, z); }
  const sag = (a, c, drop = .5, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; });
  for (const dz of [-.62, -.22, .22, .62]) {
    for (let i = 0; i < 11; i++) { const p = poleAt(i), q = poleAt(i + 1); wires.push(sag([p[0], p[1] + T.POLE - 2.4 - .56, p[2] + dz], [q[0], q[1] + T.POLE - 2.4 - .56, q[2] + dz])); }
    const first = poleAt(0), last = poleAt(11); const [tx, tz] = at(52 - dz * 14, 6.05); wires.push(sag([first[0], first[1] + T.POLE - 2.96, first[2] + dz], [70, gy + 5.4 + (dz > 0 ? .5 : 0), 4], .1, 2), sag([last[0], last[1] + T.POLE - 2.96, last[2] + dz], [tx, TOP - 1.4, tz], 1.6, 8));
  }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires.flatMap(w => w.slice(1).flatMap((p, i) => [...w[i], ...p])), 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: C.ink, fog: false })); m.name = 'wires'; m.matrixAutoUpdate = false; scene.add(m); }
  put(T.telescope(), 46.9, neckY(46.9), N.z - .55, -Math.PI / 2 + .5); solids.push(circle(46.9, N.z - .55, .2, neckY(46), neckY(46) + 1.4, hide));
  put(T.gull(), 37.2, neckY(37.2) + .85, N.z - .15, 2.4);

  /* Two stones of the Mountain, as at every way of the country: its name, and what lies where in true metres. The one at the pier has a boat on it. */
  for (const [x, y, z, face, rows] of [[66.2, neckY(66.2), -N.z + .75, .5, [['ΠΥΡΓΟΣ', 70, -1], ['ΟΡΟΠΕΔΙΟ', 130, 1]]], [PIER.x0 - 1.2, PIER.y, CLIFF.z[4] - .55, Math.PI, [['ΑΚΤΗ', 860, 1]]]]) {
    put([{ s: block(-.46, .46, 0, 1.16, -.13, .13, { size: 0, skip: 'y' }), tint: '#efe9f6' }, { s: block(-.52, .52, 1.16, 1.28, -.18, .18, { size: 0 }), tint: '#d8d0e6' }], x, y, z, face); solids.push(circle(x, z, .35, y, y + 1.3, hide));
    game.writing?.({ at: { x: x + Math.sin(face) * .145, y: y + .64, z: z + Math.cos(face) * .145 }, face, w: .8, h: .9, ground: '#f4ece0', ink: '#2f5fa8', draw(pen) {
      pen.text('ΝΑΙΟΧΙ', .37, .13, { size: .17 }); pen.line([[.08, .25], [.66, .25]], { line: .012 });
      rows.forEach(([name, far, way], i) => { const v = .4 + i * .2; pen.arrow([[.11 - way * .055, v], [.11 + way * .055, v]], { line: .022, tip: .06 }); pen.text(name, .2, v, { size: .11, align: 'left' }); pen.text(String(far), .7, v, { size: .11, align: 'right' }); });
      if (rows.length === 1) { pen.line([[.2, .62], [.27, .74], [.5, .74], [.58, .62], [.2, .62]], { line: .02 }); pen.line([[.38, .62], [.38, .5]], { line: .02 }); }
    } });
  }

  /* ---------- Lanterns: 22 of them, dark until somebody lights them ---------- */
  const onStairs = (deg, red = false) => { const [x, z] = at(deg, R1 + .15), y = stairY(deg); return { x, y, z, face: inward(deg), foot: y + .9, red }; };
  const lanterns = [
    ...[63, 56, 49, 42, 35, 28].map(x => ({ x, y: neckY(x), z: -N.z + .15, face: 0, foot: neckY(x) + .85 })),
    { x: 22.6, y: YARD, z: -11.6, face: 0 }, { x: 23.6, y: YARD, z: 8, face: -Math.PI / 2 }, { x: 14.5, y: YARD, z: 11.6, face: Math.PI }, { x: 10.2, y: YARD, z: -11.6, face: 0 },
    onStairs(525), onStairs(478), onStairs(428), onStairs(316), onStairs(268), onStairs(226), onStairs(180), onStairs(104),
    { x: 9.85, y: TOP, z: -3.7, face: -Math.PI / 2, foot: TOP + .85, red: true }, { x: 9.85, y: TOP, z: 3.7, face: -Math.PI / 2, foot: TOP + .85, red: true },
    { x: 4.6, y: PIER.y, z: CLIFF.z[4] - .3, face: Math.PI, red: true }, { x: PIER.x0 + .3, y: PIER.y, z: 24.4, face: Math.PI / 2, red: true }
  ];
  for (const l of lanterns) { put(T.lantern(l.foot ? 1.5 : 2.5), l.x, l.foot ?? l.y, l.z); l.top = (l.foot ?? l.y) + (l.foot ? 1.5 : 2.5); if (!l.foot) solids.push(circle(l.x, l.z, .12, l.y, l.y + 2.6, hide)); }

  /* Lanterns that light themselves when it gets dark, where one goes down the rock: nobody looks for a step in the night. */
  const BURNS = [[DOOR.x1 + .3, YARD + .85, 12.45], [CLIFF.x0 + .14, CLIFF.y[1] + .85, 14.6], [CLIFF.x1 - .14, CLIFF.y[2] + .85, 16.7], [CLIFF.x0 + .3, PIER.y, CLIFF.z[4] - .4, 2.4], [PIER.x0 + .3, PIER.y, 21.5, 2.4], [PIER.x1 - .3, PIER.y, 27, 2.4]].map(([x, y, z, h = 1.4]) => { put(T.lantern(h), x, y, z); return [x, y + h - .25, z]; });

  /* ---------- Still things are one picture ---------- */
  const still = b.build(); scene.add(still);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(panes, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffc56a', fog: false })); m.name = 'windows'; m.matrixAutoUpdate = false; scene.add(m); }

  /* ---------- What moves ---------- */
  const thing = (parts, x = 0, y = 0, z = 0, turn = 0) => { const k = batch(bake), g = new THREE.Group(); for (const p of parts) k.add(p.s, mat[p.m ?? 'plain'], { tint: p.tint, line: p.line ?? true, lit: p.lit }); g.add(k.build()); g.position.set(x, y, z); g.rotation.y = turn; scene.add(g); return g; };
  const haloMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.name = 'halo'; return t; })();
  const halo = (x, y, z, size, colour, on = scene) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color: colour, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); s.visible = false; on.add(s); return s; };

  /* The three great lamps: a bronze cage with dark glass, and its word on both sides. Lit, the glass is its colour and the word is dark. */
  const LAMP = { w: 4.4, d: 2.3, h: 3.5, drop: .5 }, WORDS = { yes: 'ΝΑΙ', no: 'ΟΧΙ', unknown: 'ΔΕΝ\nΓΝΩΡΙΖΩ' }, GLASS = new THREE.Color('#2b3160');
  const lamps = Object.fromEntries(['yes', 'no', 'unknown'].map((id, i) => {
    const g = thing(T.cage(LAMP), HOOK.x, HOOK.y, HOOK.z[i]);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(LAMP.d - .12, LAMP.h - .25, LAMP.w - .12), new THREE.MeshBasicMaterial({ color: GLASS, fog: false })); glass.position.y = -LAMP.drop - LAMP.h / 2 - .05; glass.name = `lamp ${id}`; g.add(glass);
    const words = [Math.PI / 2, -Math.PI / 2].map(face => game.writing?.({ on: g, at: { x: Math.sin(face) * (LAMP.d / 2 - .04), y: glass.position.y, z: 0 }, face, w: LAMP.w - .3, h: LAMP.h - .6, text: WORDS[id], ink: '#ffffff', lift: .02 }));
    for (const w of words) w?.tint('#8a93c8');
    return [id, { g, glass, words, halo: halo(0, glass.position.y, 0, 13, C[id], g), on: false, colour: new THREE.Color(C[id]) }];
  }));
  lamps.unknown.g.visible = false;
  const lamp = (id, on) => { const l = lamps[id]; if (!l) return; l.on = !!on; l.glass.material.color.copy(on ? l.colour : GLASS); l.halo.visible = !!on; for (const w of l.words) w?.tint(on ? '#3a1c10' : '#8a93c8'); };
  /* Its box on the balcony, and the lamp in it before it is hung. */
  const CRATE = { x: 8, z: 3.2 };
  put(T.box(1.5, .95, 1.1), CRATE.x, TOP, CRATE.z, .12); solids.push(box(CRATE.x - .8, CRATE.x + .8, CRATE.z - .6, CRATE.z + .6, TOP, TOP + .95, hide));
  const spare = thing(T.cage({ w: 1.2, d: .7, h: .75, drop: 0, chain: false }), CRATE.x, TOP + 1.72, CRATE.z, .12 + Math.PI / 2); spare.visible = false;
  { const glass = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, 1.1), new THREE.MeshBasicMaterial({ color: GLASS, fog: false })); glass.position.y = -.4; spare.add(glass); }
  /* Grandma has written on it what it says. */
  const signs = (on, y) => { for (const face of [Math.PI / 2, -Math.PI / 2]) game.writing?.({ on, at: { x: Math.sin(face) * .31, y, z: 0 }, face, w: 1.04, h: .5, ground: '#ffe28a', ink: '#3a1c10', text: WORDS.unknown }); };
  signs(spare, -.4);
  let rise = 1, rising = false;
  const hang = (there, { now = false } = {}) => { const g = lamps.unknown.g; g.visible = !!there; if (there && !now) { rise = 0; rising = true; } else { rise = 1; rising = false; } g.position.y = HOOK.y - (1 - rise) * 7; };
  const lampModel = () => { const k = batch(bake), g = new THREE.Group(); for (const p of T.cage({ w: 1.2, d: .7, h: .75, drop: 0, chain: false })) k.add(p.s, mat.plain, { tint: p.tint }); const m = k.build(); m.position.y = .85; m.matrixAutoUpdate = true; m.updateMatrix(); g.add(m); const glass = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, 1.1), new THREE.MeshBasicMaterial({ color: GLASS, fog: false })); glass.position.y = .45; g.add(glass); g.scale.setScalar(.5); signs(g, .45); return g; };

  /* The tarpaulin over the bench of D. */
  const COVER = { x: -3.4, z: .4, w: 1.8, l: 5.4, h: 2.05 }, tarp = thing(T.tarp(COVER.w, COVER.h, COVER.l), COVER.x, TOP, COVER.z), heap = thing(T.tarp(1.3, .28, 1.5), COVER.x - .2, TOP, COVER.z + 3.6, .5);
  const tarpSolid = box(COVER.x - COVER.w / 2, COVER.x + COVER.w / 2, COVER.z - COVER.l / 2, COVER.z + COVER.l / 2, TOP, TOP + COVER.h, hide);
  let covered = null, slide = 1;
  const cover = (there, { now = false } = {}) => { if (there === covered) return; covered = !!there; const i = solids.indexOf(tarpSolid); if (covered && i < 0) solids.push(tarpSolid); if (!covered && i >= 0) solids.splice(i, 1); world.grid = null; slide = now || covered ? 1 : 0; tarp.visible = covered || !now; tarp.scale.set(1, 1, 1); tarp.position.z = COVER.z; heap.visible = !covered && now; };

  const flames = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: C.glow, fog: false })); flames.name = 'night lanterns'; flames.visible = false; scene.add(flames);
  flames.geometry.setAttribute('position', new THREE.Float32BufferAttribute(BURNS.flatMap(([x, y, z]) => block(x - .15, x + .15, y - .18, y + .18, z - .15, z + .15, { size: 0 }).pos), 3));
  /* Lanterns that burn: a bright glass and a glow, made when the first is lit. */
  const lit = new Map();
  const lantern = (i, on) => {
    const l = lanterns[i]; if (!l) return;
    if (!lit.has(i)) { if (!on) return; const colour = l.red ? '#ff7a5a' : C.glow, m = new THREE.Mesh(new THREE.BoxGeometry(.3, .36, .3), new THREE.MeshBasicMaterial({ color: colour, fog: false })); m.position.set(l.x, l.top - .25, l.z); m.name = `lantern ${i}`; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); lit.set(i, [m, halo(l.x, l.top - .25, l.z, 2.6, colour)]); }
    for (const m of lit.get(i)) m.visible = !!on;
  };

  /* Books, the boat, the gate. */
  const books = { halting: thing(T.book(true), ...Object.values(stairsAt(309.5, 6.5)), .6), reductions: thing(T.book(), 8.2, OFFICE + .9, -L.z + .15, 0) };
  const book = (id, there) => { if (books[id]) books[id].visible = !!there; };
  /* The boat lies where the crossing begins (land/ride.js), and is the same one. */
  const BOAT = toRegion('k25/tower', course('crossing').at(0)), yawOut = course('crossing').at(0).yaw, boat = boatModel(); boat.position.set(BOAT.x, BOAT.y, BOAT.z); boat.rotation.y = yawOut; scene.add(boat);
  let away = false;
  const sail = k => { away = k > 0; boat.visible = !away; };
  const gate = open => { const i = solids.indexOf(shut); if (open && i >= 0) solids.splice(i, 1); else if (!open && i < 0) solids.push(shut); else return; world.grid = null; };

  /* Night. What burns then without anybody having lit it: a lantern at each turn of the stairs in the rock and two at the pier. */
  const glows = BURNS.map(([x, y, z]) => halo(x, y, z, 2.8, C.glow));
  let dark = 0;
  const night = k => { dark = Math.max(0, Math.min(1, k)); const late = Math.max(0, dark * 1.6 - .6); far.sun(dark); look.night(late); for (const h of glows) { h.visible = late > 0; h.material.opacity = late; } flames.visible = late > 0; };

  function stairsAt(deg, r = (R0 + R1) / 2) { const [x, z] = at(deg, r); return { x, y: stairY(deg), z }; }
  const P = (x, y, z, more = {}) => ({ x, y, z, ...more }), W = -Math.PI / 2, E = Math.PI / 2, off = (id, up) => far.point(id, up);
  const points = {
    gate: P(68, neckY(68), 0, { yaw: W }), telescope: P(46.3, neckY(46.3), N.z - 1.5, { yaw: .9 }),
    dafni: P(10.6, YARD, 4.6, { yaw: E }), dafniUp: P(8.95, OFFICE, -2.75, { yaw: -.9 }), dafniTop: P(6.6, TOP, 1.4, { yaw: E }),
    station: { ...stairsAt(234.5, 6.5), yaw: outward(234.5) }, miller: { ...stairsAt(303.7, 7), yaw: outward(303.7), seat: .2 }, fisher: P(10.95, OFFICE, 2.75, { yaw: W }), mirror: P(10.95, OFFICE, 1.3, { yaw: W }), lefteris: P(-3.4, TOP, -4.6, { yaw: Math.PI }), fisherPier: P(PIER.x1 - .75, PIER.y, 22.4, { yaw: W }),
    granny: { stairs: P(11.4, YARD, 6.6, { yaw: E }), punch: P(12.2, YARD, -7.9, { yaw: .9 }), top: P(4.4, TOP, -1.2, { yaw: W }), balcony: P(7.4, TOP, -1.4, { yaw: E }), landing: P(6.75, OFFICE, -1.7, { yaw: .9 }), pier: P(PIER.x1 - .75, PIER.y, 19.6, { yaw: W }) },
    cliff: P((DOOR.x0 + DOOR.x1) / 2, YARD, 11.6, { yaw: 0 }),
    punch: P(PUNCH.x, YARD, PUNCH.z, { face: 0 }), punchLever: P(20.25, YARD, -8.2, { face: 0 }), pipe: P(MOUTH.x, MOUTH.y, MOUTH.z),
    reelBig: P(0, TOP, -7.5, { face: 0, bend: 7.5, up: 2.1, cells: 36 }), reelTest: P(1.6, TOP, -4.2, { face: 0 }), benchD: P(COVER.x, TOP, COVER.z, { face: E }), leverYes: P(9.55, TOP, -2.5, { face: W }), leverNo: P(9.55, TOP, 0, { face: W }),
    benchTwo: P(9.7, OFFICE, 0, { face: W }), twin: P(6.08, OFFICE, 0, { face: E }), trial: P(6.65, OFFICE, 1.65, { face: E }),
    cover: P(COVER.x + 1.2, TOP, COVER.z, { yaw: W }), crate: P(CRATE.x - .1, TOP, CRATE.z - 1.1, { yaw: 0 }), hook: P(8.1, TOP, 2.2, { yaw: E }), unknown: P(HOOK.x, HOOK.y - LAMP.drop - LAMP.h / 2, HOOK.z[2]),
    bookHalting: stairsAt(309.5, 6.5), bookReductions: P(8.2, OFFICE + .9, -L.z + .15), boat: P(PIER.x1 - .55, PIER.y, BOAT.z, { yaw: E }), seat: P(-6.32, REST, 0, { yaw: W, seat: .45 }),
    lanterns: lanterns.map(({ x, y, z, face, red, top }) => ({ x, y, z, face, red: !!red, top })),
    plateau: off('archive', 3), mountain: off('peak', 90), plain: off('silo', 9), coast: off('village', 6), lighthouse: off('lighthouse', 12)
  };
  const spawns = {
    gate: { x: 67.6, y: neckY(67.6), z: 0, yaw: W, look: W, pitch: .02 }, pier: { x: 9.6, y: PIER.y, z: 23.6, yaw: Math.PI, look: Math.PI, pitch: .05 }, punch: { x: 16, y: YARD, z: -6.4, yaw: Math.PI, look: Math.PI },
    landing: { x: 7.7, y: OFFICE, z: 2.2, yaw: 2.6, look: 2.6, pitch: .16 }, top: { x: 1.2, y: TOP, z: 3.2, yaw: Math.PI + .4, look: Math.PI + .4, pitch: .1 }
  };
  const sights = [{ from: { x: 66.5, y: gy + 2.4, z: 1 }, at: { x: 0, y: 11, z: 0 } }, { from: { x: 30, y: 10, z: 2.4 }, at: { x: 9, y: YARD + 26, z: 0 } }, { from: { x: 21, y: 7, z: 10 }, at: { x: 5, y: 9, z: 5 } }];

  /* The slopes of the rock for the feet and for the lens. Three runs lie side by side with a high wall between them, so only the strip counts on
     which he is himself: the lens of somebody on the quay is stopped by the rock behind him, and does not climb over it. */
  const strip = z => CLIFF.z.findIndex((v, i) => z < (CLIFF.z[i + 1] ?? 1e9)), ground = (x, z) => { if (z < CLIFF.z[0]) return undefined; const me = game.hero.z; return strip(z) === strip(me) || x < CLIFF.x0 + CLIFF.land || x > CLIFF.x1 - CLIFF.land ? cliffY(x, z) : undefined; };
  const world = { solids, floor: SEA - .9, ground, surface: floor => floor?.surface ?? 'stone' };
  cover(true, { now: true }); night(0); spare.visible = true;
  const me = {
    scene, world, points, spawn: spawns.gate, spawns, sights, exit: { x: 72.4, z: 0, w: 1, d: 2 * GATE.w }, lightAt: () => .86,
    stairs: (deg, r) => stairsAt(deg, r), stairY, country: far,
    lamp, hang, lampModel, cover, night, lantern, book, gate, sail, crate: full => { spare.visible = !!full; }, 
    update(dt, time) {
      far.tick(time);
      if (rising) { rise = Math.min(1, rise + dt / 2); lamps.unknown.g.position.y = HOOK.y - (1 - rise) ** 2 * 7; if (rise >= 1) rising = false; }
      if (!covered && slide < 1 && tarp.visible) { slide = Math.min(1, slide + dt / .7); tarp.scale.set(1, 1 - slide * .8, 1); tarp.position.z = COVER.z + slide * 3.4; if (slide >= 1) { tarp.visible = false; tarp.position.z = COVER.z; heap.visible = true; } }
      if (!away) boat.position.y = BOAT.y + Math.sin(time * 1.3) * .05;
    }
  };
  if (import.meta.env?.DEV) { globalThis.towerRoom = me; me.mine = [...scene.children]; }   /* for the tools: tools/play.mjs --do="… towerRoom.night(1) …" */
  return me;
}

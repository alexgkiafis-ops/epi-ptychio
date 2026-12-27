/* The train of the Κάμπος, its ways and its people (docs/places/plain.md, 1 and 3). A train is a word: every wagon has its letter painted on both sides, a for goods, b for
   passengers. It looks east: the engine in front, a coach, an open coach with benches, a wagon for goods, 24 m. So from the north side of the line one reads bba, from the
   south side abb. room.js makes one and gives it to the place as room.train.

     room.train.at                     where it stands, or goes to: 'wait' 'platform' 'red' 'switch' 'stop' 'away' (STANDS: the x of its middle), and 'west', where it only goes to      .moving
     room.train.put(where)             it is there at once, and whoever still waits for a go() gets false
     await room.train.go(where, { pass, fast })   it goes, and has come to rest: true. pass(letter, i): this wagon begins to pass the signal, i counts them as one reads the
                                       word that goes by. fast(): true, and it is three times as quick, or how many times. 'away': it is gone at once (land/ride.js has it then).
                                       'west': out over the ditch and on towards the Mountain with whoever sits in it, half a minute, and then it is away
     room.train.reading()              what the lens must clear when the train stands still and he reads in the open coach
     room.train.seat(i)                { x, y, z, yaw } of a place on the bench that looks west, over the wagon of goods: 0 the player, 1 his grandmother beside him. y: the top of
                                       the bench, for hero.act('seat') and granny.aboard(). The same object every time, and it goes with the train. look: where the
                                       picture should look from there, past the coach that stands behind him
     room.train.door()                 { x, y, z, yaw } where he gets off the open coach and on again, on the south side: a platform or the ground
     room.train.coaches()              the same train for createRide(): along +z, the way it goes to the Mountain, with the place of the player over its middle.
                                       userData of it: seat { x, y, pose }, trail { y, z } and look, which land/ride.js asks for
     room.train.people(n)              so many are behind the windows, 0 to 8: six while it waits, four after off()     room.train.doors(open)   by themselves they open at the platform and shut when it goes
                                       Four more sit in the open coach as long as it waits (GUESTS), so that one sees in both of them what the b says. Nobody speaks to them: whoever wants to get on hears the driver
     await room.train.off(first, { now })   they get off and stay on the platform: first an actor of the place, if there is one (Μαρίνα), then the two of room.train.riders: { man, lady }. The lady settles back onto the bench. Those of the open coach hop
                                       down as well, and go away through the station. From then on its benches are empty.
                                       He stands beside the train, she sits down on the bench. Kept when the last one is on the platform. now: they are there already
     await room.train.board()          three others come, one after the other, and get on, and are behind the windows from then on: that is what it waits for while a paper is written, at the light from the
                                       station, at the stop from the shelter. About half a minute. Once for each place. If it goes meanwhile, whoever has not come yet stays behind
     room.train.riders                 { man, lady }, actors whose spots are for the place. As long as the train waits outside the station he leans out of a window towards the road, and can be spoken to
                                       from there (room.points.window). She is not to be seen before she gets off
     room.train.driver                 the actor at the window of the engine, a tortoise with a cap. He goes with it. Who talks to him stands at room.points.driver
     room.train.whistle()              steam from the whistle. He has already heard most of the hiss before the wheels turn

   HOW IT GOES   It is heavy: first steam, then it moves, slowly, and the wagons take up the slack of their couplings one after the other. It brakes long before it stands.
   At the red light it brakes hard: all of them bump into each other and nod. createRun() and createChain() are that without a picture (test/near-plain.test.js).
   Whoever stands on the rails before it is pushed aside.
   Nothing here plays a sound. room.heard(what, { x, y, z }) is told: 'steam' 'chuff' 'clank' 'brakes' 'jolt' 'rest' 'doors' 'step' and the letter of each wagon that passes. */
import { costume } from '../../../engine/paint.js';
import { LINED } from '../../../engine/rig.js';
import { pixel } from '../../../engine/ink.js';
import * as THREE from 'three';
import { createEye, sieve } from '../../../engine/sieve.js';
import { batch } from '../../../engine/batch.js';
import { sampleBatch } from '../../../engine/samples.js';
import { box, poly } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { person } from '../../../people/people.js';
import { card, crate, part, wear } from '../../../world/kit.js';
import { RIDERS, T, bake, createSteam } from './look.js';

const TAU = Math.PI * 2, RAIL = 1.06, LINE = 4;
/** Metres. Further from the lens than INKED the outline of somebody is thinner than a dot (room.js takes it away), and further than INSIDE that of who sits in the train cannot be told from the dark round him. Further than FACES whoever is on
   the train is painted on its windows. */
export const INKED = LINED, INSIDE = 30;
const FACES = 46;

/* ---------- Its ways, as numbers ---------- */
/** The x of its middle where it stands (docs/places/plain.md, 3). red: a little further than there, or the mast of the signal would stand right before the letter of the open coach. LONG: from the middle of one wagon to the next. SPOT: the middle of each, from the middle of the train. */
export const STANDS = { wait: 10, platform: 40, red: 27.2, switch: -30, stop: -71 }, LONG = 6, SPOT = [9, 3, -3, -9], LETTERS = [null, 'b', 'b', 'a'], MAST = 25.5;
/* top: metres a second. up, down: how quickly it gets there and brakes. In the station slowly: the lantern on the drawing takes a step for every wagon meanwhile. */
const WAYS = { 'wait platform': { top: 3.1, up: .42, down: .5 }, 'platform red': { breath: .65, top: 2.7, up: .45, down: 1.35 }, 'red switch': { breath: .25, top: 6.2, up: .5, down: .7 }, 'switch stop': { top: 4.1, up: .42, down: .55 }, 'stop west': { breath: .25, top: 11, up: .62, down: 2 } }, WEST = -330;

/** The word that goes by at the signal, from here to there: [{ car, letter, i, at }]. at: after so many metres. */
export function passing(from, to) {
  const dir = Math.sign(to - from) || 1, long = Math.abs(to - from);
  return (dir > 0 ? [1, 2, 3] : [3, 2, 1]).map((car, i) => ({ car, letter: LETTERS[car], i, at: dir * (MAST - from - SPOT[car]) - LONG / 2 })).filter(o => o.at > 0 && o.at <= long);
}
/** One way: { x, v, a, done, tick(dt, rate) → the wagons that began to pass }. breath: seconds of steam before it moves. */
export function createRun(from, to, { top = 4.5, up = .45, down = .6, breath = 1 } = {}) {
  const dir = Math.sign(to - from) || 1, long = Math.abs(to - from), word = passing(from, to);
  let s = 0, v = 0, t = 0, k = 1;
  const run = {
    dir, x: from, v: 0, a: 0, braking: false, done: long < .01,
    tick(dt, rate = 1) {
      const out = [];
      for (let left = Math.min(dt, .25); left > 1e-9 && !run.done; left -= 1 / 90) {
        const h = Math.min(left, 1 / 90); t += h * k; k += (rate - k) * Math.min(1, h * 5);
        if (t < breath) continue;
        const was = v, want = Math.min(top * k, Math.sqrt(2 * down * k * k * (long - s)));
        v = v < want ? Math.min(want, v + up * k * k * Math.min(1, .3 + (t - breath) / 2.4) * h) : Math.max(want, v - down * k * k * 1.4 * h);
        v = Math.max(v, .03); run.braking = v < was - 1e-9; run.a = dir * (v - was) / h; s = Math.min(long, s + v * h);
        while (word.length && s >= word[0].at) out.push(word.shift());
        if (long - s < .002) { s = long; run.a = -dir * v / h; v = 0; run.done = true; }
      }
      run.x = from + dir * s; run.v = dir * v;
      return out;
    }
  };
  return run;
}
/** The four of them on their couplings, which have SLACK metres of play each way: x, v, nod (radians) of every one. step(dt, x, v, braking) → [{ car, hard }]: who bumped. */
export const SLACK = .08;
export function createChain(x) {
  const c = { x: SPOT.map(s => x + s), v: [0, 0, 0, 0], nod: [0, 0, 0, 0], turn: [0, 0, 0, 0] };
  c.put = at => { SPOT.forEach((s, i) => { c.x[i] = at + s; c.v[i] = c.nod[i] = c.turn[i] = 0; }); };
  c.step = (dt, at, v, braking = 0) => {
    const hits = [];
    for (let left = Math.min(dt, .25); left > 1e-9; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90), was = [...c.v];
      c.x[0] = at + SPOT[0]; c.v[0] = v;
      for (let i = 1; i < 4; i++) {
        const drag = (.1 + braking * .8) * h; c.v[i] -= Math.sign(c.v[i]) * Math.min(Math.abs(c.v[i]), drag); c.x[i] += c.v[i] * h;
        const gap = c.x[i] - c.x[i - 1] + LONG, side = Math.sign(gap), d = c.v[i] - c.v[i - 1];
        if (Math.abs(gap) > SLACK) { c.x[i] = c.x[i - 1] - LONG + side * SLACK; if (d * side > 0) { if (Math.abs(d) > .1) hits.push({ car: i, hard: Math.abs(d) }); c.v[i] = c.v[i - 1] - d * .22; } }
        /* At rest the springs of the buffers bring each to its place. */
        if (Math.abs(v) < .001 && Math.abs(c.v[i]) < .05) { c.v[i] = 0; c.x[i] -= gap * Math.min(1, h * 1.8); }
      }
      for (let i = 0; i < 4; i++) { const a = Math.max(-14, Math.min(14, (c.v[i] - was[i]) / h)); c.turn[i] += (a * .3 - c.nod[i] * 46 - c.turn[i] * 3.6) * h; c.nod[i] += c.turn[i] * h; }
    }
    return hits;
  };
  return c;
}

/* ---------- What it is made of. Metres over the rail, each wagon round its own middle, +x: the engine ---------- */
const bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip }), turned = ([u0, v0, u1, v1]) => [u1, v0, u0, v1];
const lying = (s, x, y, z) => placed(s, pose(x, y, z, 0, 1, 0, -Math.PI / 2));   /* a loft along +x */
/** A roof that is an arch: pts [z, y] from the south edge over the top to the north one. */
const arch = (x0, x1, pts, [u0, v0, u1, v1]) => shape(tri => {
  const n = pts.length - 1, q = (a, b, c, d, [e, f, g, h]) => { tri([...a, e, f], [...b, g, f], [...c, g, h]); tri([...a, e, f], [...c, g, h], [...d, e, h]); };
  pts.slice(1).forEach(([z, y], i) => { const [b, a] = pts[i], v = k => v0 + (v1 - v0) * k / n; q([x0, a, b], [x1, a, b], [x1, y, z], [x0, y, z], [u0, v(i), u1, v(i + 1)]); });
  for (let i = n; i > 1; i--) { const [p, r, s] = [pts[0], pts[i], pts[i - 1]]; for (const [x, f] of [[x1, 1], [x0, 0]]) { const t = [p, r, s].map(([z, y]) => [x, y, z, u0 + (u1 - u0) * .1, v0 + (v1 - v0) * .5]); f ? tri(t[0], t[1], t[2]) : tri(t[0], t[2], t[1]); } }
}, { flat: true });
const FLOOR = .98, ROOF = [[1.46, 3.28], [1.2, 3.6], [.62, 3.82], [0, 3.88], [-.62, 3.82], [-1.2, 3.6], [-1.46, 3.28]], WINDOWS = [-2.025, -.97, .085, 1.14], DOOR = { x: 2.17, w: .82, y0: 1.02, y1: 3.14 }, BENCH = [-1.2, .1, 1.4], SEAT = 1.46;
export const PLATE = { size: 1.06, y: 1.53, z: 1.34 };   /* where the letter is on every wagon: at one height, as a word is written on one line */
const DRIVE = { r: .68, x: [-1.62, -.1], pin: .27 }, WHEELS = [[...DRIVE.x.map(x => [x, DRIVE.r]), [1.72, .42]], ...[1, 2, 3].map(() => [[-1.65, .46], [1.65, .46]])];

function createShapes(on, small = false) {
  const P = (s, tint, line = false, o = {}) => ({ s: wear(s, on.white), tint, line, ...o }), S = (s, line = false, tint = '#ffffff', o = {}) => ({ s, tint, line, ...o });
  /** A picture on a side: s 1 looks south, −1 north. x from its left end to its right as one sees it from the south, so on the north side it is turned round. */
  const hung = (s, x0, x1, y0, y1, z, skin) => s > 0 ? card([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], skin) : card([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z], turned(skin));
  /** A bar on both sides, from z0 to z1 out of the middle.   A bar at both ends, from x0 to x1. */
  const sides = (x0, x1, y0, y1, z0, z1, tint, line) => [1, -1].map(s => P(bar(x0, x1, y0, y1, Math.min(s * z0, s * z1), Math.max(s * z0, s * z1)), tint, line));
  const ends = (x0, x1, y0, y1, z0, z1, tint, line) => [1, -1].map(e => P(bar(Math.min(e * x0, e * x1), Math.max(e * x0, e * x1), y0, y1, z0, z1), tint, line));
  const stub = (rings, sides_, x) => P(placed(loft(rings, sides_), pose(x, 0, 0)), T.black), pads = (x, r) => [1, -1].flatMap(e => [-.82, .82].map(z => P(placed(loft([[0, .1], [.13, .1], [.13, r], [.19, r]], 5), pose(e * x, .9, z, 0, 1, 0, -e * Math.PI / 2)), T.black)));
  /** Frame, springs, buffers and hooks: what is the same under all of them. */
  const frame = () => [P(bar(-2.72, 2.72, .6, FLOOR, -1.14, 1.14), T.black), P(bar(-3, 3, .72, .96, -.95, .95), T.black), ...[1, -1].map(s => S(hung(s, -2.7, 2.7, .3, .94, 1.15, on.gear)))];
  const under = () => small ? frame() : [P(bar(-2.72, 2.72, .74, FLOOR, -1.18, 1.18), T.black), ...[1, -1].map(s => S(hung(s, -2.7, 2.7, .3, .94, 1.12, on.gear))), ...ends(2.72, 2.79, .72, 1.04, -1.28, 1.28, T.red, true), ...pads(2.78, .2), ...ends(2.72, 2.98, .82, .92, -.06, .06, '#5a5462')];
  const step = (x0, x1) => small ? [] : [...sides(x0, x1, .62, .68, 1.2, 1.46, '#6a4a34'), ...sides(x0, x1, .3, .36, 1.2, 1.52, '#6a4a34')], rail = (x, y0, y1) => small ? [] : sides(x - .025, x + .025, y0, y1, 1.34, 1.39, T.brass);

  const coach = () => [...under(), S(crate(-2.7, 2.7, FLOOR, 3.32, -1.3, 1.3, { Z: on.coach, z: turned(on.coach), X: on.end, x: on.end }), true), S(arch(-2.84, 2.84, ROOF, on.roof), true),
    ...sides(-2.84, 2.84, 3.2, 3.3, 1.4, 1.47, T.cream), ...(small ? [] : [-1.8, 0, 1.8]).map(x => stub([[3.84, .1], [4.05, .1], [4.05, .2], [4.13, .05]], 6, x)),
    ...step(1.7, 2.62), ...rail(1.7, 1.4, 2.6),
    /* what one sees in the door when it is open: a lamp burns in there */
    ...[1, -1].map(s => S(hung(s, DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2, DOOR.y0, DOOR.y1, 1.306, on.inside), false, '#ffffff', { lit: false }))];
  /** Benches under the sky. The side is as high as an elbow, with a gap at its west end where one gets in; between them one looks out to all sides. */
  const open = () => [...under(), S(crate(-2.7, 2.7, FLOOR, FLOOR + .06, -1.3, 1.3, { Y: on.wood })),
    ...[1, -1].flatMap(s => [S(hung(s, -1.72, 2.7, FLOOR, 2.06, 1.3, part(on.low, .18, 0, 1, 1))), S(hung(-s, -1.72, 2.7, FLOOR, 2.06, -1.24, part(on.wood, 0, 0, 1, .7)))]), ...sides(-1.76, 2.7, 2.04, 2.12, 1.2, 1.35, '#a8683f', true), ...sides(-1.76, -1.68, FLOOR, 2.12, 1.2, 1.33, T.green),
    /* its ends: the one in the west is low, so that one looks over it to where it goes, the one in the east has a board that bows, and a lamp on it */
    S(crate(-2.72, -2.62, FLOOR, 1.86, -1.3, 1.3, { all: part(on.end, 0, .3, 1, 1), y: null })), P(bar(-2.76, -2.58, 1.84, 1.92, -1.34, 1.34), '#a8683f', true),
    S(crate(2.62, 2.72, FLOOR, 2.5, -1.3, 1.3, { all: on.end, y: null })), P(shape(tri => { const top = [[1.34, 2.5], [.9, 2.78], [.4, 2.9], [-.4, 2.9], [-.9, 2.78], [-1.34, 2.5]]; for (let i = 5; i > 1; i--) for (const [x, f] of [[2.74, 1], [2.6, 0]]) { const t = [top[0], top[i], top[i - 1]].map(([z, y]) => [x, y, z, .5, .5]); f ? tri(...t) : tri(t[0], t[2], t[1]); } top.slice(1).forEach(([z, y], i) => { const [b, a] = top[i]; tri([2.6, a, b, 0, 0], [2.74, a, b, 1, 0], [2.74, y, z, 1, 1]); tri([2.6, a, b, 0, 0], [2.74, y, z, 1, 1], [2.6, y, z, 0, 1]); }); }, { flat: true }), T.green, true),
    ...BENCH.flatMap(x => small ? [P(bar(x - .27, x + .31, FLOOR, SEAT, -1.16, 1.16), '#b9794a'), P(bar(x + .25, x + .31, SEAT, 2.16, -1.16, 1.16), '#a8683f')] : [P(bar(x - .27, x + .25, SEAT - .07, SEAT, -1.16, 1.16), '#b9794a', true), P(bar(x + .25, x + .31, SEAT + .1, 2.16, -1.16, 1.16), '#a8683f', true), ...[-1, 0, 1].map(z => P(bar(x - .2, x + .28, FLOOR + .06, SEAT - .07, z - .04, z + .04, 'yY'), T.black))]),
    P(bar(2.5, 2.62, 2.42, 2.52, -.1, .1), T.black), P(loft([[2.5, .11, .11, 2.5, 0], [2.6, .17, .17, 2.5, 0], [2.86, .17, .17, 2.5, 0], [2.98, .03, .03, 2.5, 0]], 6), T.lit, false, { lit: false }), P(loft([[2.86, .2, .2, 2.5, 0], [3, .03, .03, 2.5, 0]], 6), T.black),
    ...step(-2.56, -1.78), ...rail(-1.72, 1.2, 2.1), ...rail(-2.62, 1.2, 1.9)];
  /** Four walls and no lid: stone goes in from above, and sacks through the flap at its east end on the south side (flap: a thing of its own, that opens). */
  const goods = () => [...under(), S(crate(-2.6, 2.6, FLOOR + .02, FLOOR + .06, -1.2, 1.2, { Y: on.wood })), S(hung(1, -2.7, 1.3, FLOOR, 2.28, 1.3, part(on.goods, 0, 0, 4 / 5.4, 1))), S(hung(1, 2.46, 2.7, FLOOR, 2.28, 1.3, part(on.goods, .955, 0, 1, 1))), S(hung(-1, -2.7, 2.7, FLOOR, 2.28, 1.3, on.goods)),
    S(hung(-1, -2.62, 1.3, FLOOR, 2.28, -1.2, on.wood)), S(hung(1, -2.62, 2.62, FLOOR, 2.28, -1.2, on.wood)), ...[1, -1].map(e => S(e > 0 ? card([2.7, FLOOR, 1.3], [2.7, FLOOR, -1.3], [2.7, 2.28, -1.3], [2.7, 2.28, 1.3], part(on.goods, .03, 0, .5, 1)) : card([-2.7, FLOOR, -1.3], [-2.7, FLOOR, 1.3], [-2.7, 2.28, 1.3], [-2.7, 2.28, -1.3], part(on.goods, .03, 0, .5, 1)))), ...[1, -1].map(e => S(e > 0 ? card([2.6, FLOOR, -1.2], [2.6, FLOOR, 1.2], [2.6, 2.28, 1.2], [2.6, 2.28, -1.2], on.wood) : card([-2.6, FLOOR, 1.2], [-2.6, FLOOR, -1.2], [-2.6, 2.28, -1.2], [-2.6, 2.28, 1.2], on.wood))),
    P(bar(-2.74, 2.74, 2.26, 2.34, -1.34, -1.18), T.black, true), P(bar(-2.74, 1.34, 2.26, 2.34, 1.18, 1.34), T.black, true), P(bar(2.42, 2.74, 2.26, 2.34, 1.18, 1.34), T.black), P(bar(-2.74, -2.58, 2.26, 2.34, -1.18, 1.18), T.black), P(bar(2.58, 2.74, 2.26, 2.34, -1.18, 1.18), T.black), ...rail(-2.5, 1.2, 2.1), ...step(-2.6, -2.1)];
  /** Somebody of the open coach, cheap: a coat down to his feet, a head with what his kind has on it, and the face that is painted in the windows. He stands on y 0 and looks along +z. */
  const guest = (kind, coat, fur) => {
    /* What lies flat at one of these heights nobody ever sees: a sole, a neck, the root of an ear. */
    const T_ = (rings, sides_, tint, line, ...hid) => { const s = loft(rings, sides_), out = { pos: [], uv: [], nor: [], soft: [] }; for (let i = 0; i < s.pos.length; i += 9) if (!hid.some(y => [1, 4, 7].every(k => Math.abs(s.pos[i + k] - y) < 1e-6))) for (const [k, n] of [['pos', 9], ['uv', 6], ['nor', 9], ['soft', 9]]) out[k].push(...s[k].slice(i / 9 * n, (i / 9 + 1) * n)); return P(out, tint, line); };
    const two = f => [-1, 1].map(f), top = {
      rabbit: () => two(s => T_([[1.52, .05, .04, s * .09], [1.8, .065, .035, s * .11, -.02], [2, .01, .01, s * .12, -.05]], 3, fur, true, 1.52)), bear: () => two(s => T_([[1.48, .03, .02, s * .16], [1.58, .085, .05, s * .19], [1.68, .02, .02, s * .19]], 4, fur, true, 1.48)),
      goat: () => two(s => T_([[1.52, .05, .05, s * .1], [1.72, .035, .035, s * .13, -.08], [1.84, .01, .01, s * .15, -.17]], 3, '#f0e2c4', true, 1.52)), hat: () => [T_([[1.5, .37], [1.54, .36]], 8, '#e3c27a', true), T_([[1.53, .21], [1.72, .16]], 6, '#e3c27a', true, 1.53)]
    }[kind]();
    return [T_([[0, .31, .27], [1.06, .28, .22], [1.2, .13, .12]], 6, coat, true, 0, 1.2), ...two(s => T_([[.62, .06, .08, s * .36, .06], [1.08, .08, .09, s * .27]], 3, coat, false, .62)), T_([[1.14, .11, .11, 0, .02], [1.23, .22, .21, 0, .03], [1.43, .23, .22, 0, .03], [1.6, .1, .1, 0, .01]], 6, fur, true, 1.14, ...kind === 'hat' ? [1.6] : []),
      S(card([-.14, 1.22, .25], [.14, 1.22, .25], [.14, 1.46, .26], [-.14, 1.46, .26], part(on[`${kind}0`], 4.6 / 18, 9.2 / 21, 11 / 18, 14.4 / 21))), ...top];
  };
  const flap = () => [S(card([0, 0, .1], [1.12, 0, .1], [1.12, 1.28, .1], [0, 1.28, .1], part(on.goods, .3, 0, .5, 1))), S(card([1.12, 0, 0], [0, 0, 0], [0, 1.28, 0], [1.12, 1.28, 0], on.wood)), P(bar(0, 1.12, 1.26, 1.36, -.03, .13), T.black, true), P(bar(-.02, .05, 0, 1.3, 0, .13), T.black), P(bar(1.07, 1.14, 0, 1.3, 0, .13), T.black)];

  /** The engine: water in two tanks beside the boiler, a cabin with a window on each side that has no pane, coal behind it. */
  const W = { x0: -1.98, x1: -1.02, y0: 1.92, y1: 2.98 };
  /* Across the yard the brass rails are hairlines. Keep the same painted panels, chimney, lamps and moving gear. */
  const engine = () => small ? [...frame(), ...ends(2.72, 2.86, .66, 1.2, -1.3, 1.3, T.red),
    S(lying(wear(loft([[-.78, .9], [2.65, .9]], 8), on.boiler), 0, 2.3, 0), true), S(faced(.93, 2.665, 2.3, on.face)),
    S(crate(-.78, 1.5, 1, 2.62, -1.34, 1.34, { Z: on.tank, z: turned(on.tank), all: part(on.tank, .1, .4, .6, .8) }), true),
    S(crate(-2.8, -.78, .98, 1.92, -1.3, 1.3, { Z: on.cabin, z: turned(on.cabin), all: on.end }), true),
    ...[-2.8, -.92].map(x => P(bar(x, x + .14, 1.92, 3.52, -1.3, 1.3), T.green)), P(bar(-2.8, -.78, 2.98, 3.52, -1.3, 1.3), T.green),
    S(arch(-3, -.6, [[1.5, 3.46], [.9, 3.9], [0, 4.06], [-.9, 3.9], [-1.5, 3.46]], on.roof), true, '#b4a48e'),
    stub([[3, .3], [4.12, .38]], 6, 2.3), P(loft([[3, .36, .36, .42], [3.7, .26, .26, .42]], 6), T.brass),
    P(bar(2.46, 2.9, 3.13, 3.63, -.25, .25), T.lit, false, { lit: false }), ...sides(1.28, 2.32, .58, 1.12, 1, 1.4, T.black)] : [P(bar(-2.78, 2.78, .72, 1.06, -1.05, 1.05), T.black), ...ends(2.74, 2.88, .66, 1.2, -1.3, 1.3, T.red, true), ...pads(2.88, .22),
    S(lying(wear(loft([[-.78, .88], [2.1, .88]], 12), on.boiler), 0, 2.3, 0), true),
    P(lying(loft([[2.02, .93], [2.66, .93]], 12), 0, 2.3, 0), T.black, true), S(faced(.93, 2.665, 2.3, on.face)), P(bar(2.05, 2.62, 1.06, 1.6, -.7, .7), T.black),
    /* chimney with its rim, a dome of brass, a box for sand, the whistle */
    P(loft([[3.1, .34, .34, 2.3, 0], [3.22, .24, .24, 2.3, 0], [3.95, .27, .27, 2.3, 0], [3.95, .38, .38, 2.3, 0], [4.12, .4, .4, 2.3, 0], [4.14, .26, .26, 2.3, 0]], 9), T.black, true), P(loft([[4, .41, .41, 2.3, 0], [4.08, .41, .41, 2.3, 0]], 9), T.brass),
    P(loft([[3.06, .42, .42, .42, 0], [3.2, .34, .34, .42, 0], [3.5, .32, .32, .42, 0], [3.68, .18, .18, .42, 0], [3.74, .02, .02, .42, 0]], 9), T.brass, true), P(loft([[3.08, .3, .3, 1.36, 0], [3.4, .28, .28, 1.36, 0], [3.52, .04, .04, 1.36, 0]], 8), T.green, true), P(loft([[3.1, .05, .05, -.45, .2], [3.42, .05, .05, -.45, .2], [3.42, .1, .1, -.45, .2], [3.56, .08, .08, -.45, .2]], 5), T.brass),
    ...[1, -1].flatMap(s => { const a = s > 0 ? .74 : -1.34, b = s > 0 ? 1.34 : -.74; return [S(crate(-.78, 1.5, 1.24, 2.62, a, b, { [s > 0 ? 'Z' : 'z']: s > 0 ? on.tank : turned(on.tank), X: part(on.cabin, 0, 0, .5, 1), Y: part(on.tank, .1, .4, .6, .8) }), true), P(loft([[2.6, .12, .12, .9, s * 1.04], [2.72, .12, .12, .9, s * 1.04]], 6), T.black), P(bar(1.5, 2.78, 1.2, 1.27, a, b), T.black, true)]; }),
    /* the two cylinders that push it, and a rail of brass along the boiler */
    ...sides(1.28, 2.32, .58, 1.12, 1.02, 1.4, '#3a3542', true), ...sides(1.25, 1.3, .6, 1.1, 1.02, 1.42, T.brass), ...sides(-.7, 2.62, 2.96, 3.01, .74, .79, T.brass),
    /* the cabin: walls with the window cut out of them, dark inside, the fire behind his back */
    ...[1, -1].flatMap(s => { const z = [Math.min(s * 1.26, s * 1.32), Math.max(s * 1.26, s * 1.32)], w = (x0, x1, y0, y1, line) => S(crate(x0, x1, y0, y1, ...z, { all: part(on.wood, 0, 0, .5, .5), [s > 0 ? 'Z' : 'z']: y1 < W.y0 + .1 ? (s > 0 ? on.cabin : turned(on.cabin)) : part(on.cabin, .4, .4, .6, .6) }), line); return [w(-2.76, -.78, 1.02, W.y0, true), w(-2.76, W.x0, W.y0, 3.52), w(W.x1, -.78, W.y0, 3.52), w(W.x0, W.x1, W.y1, 3.52)]; }), ...sides(W.x0 - .06, W.x1 + .06, W.y0 - .04, W.y0 + .04, 1.24, 1.42, '#a8683f', true),
    S(crate(-.86, -.78, 1.02, 3.52, -1.26, 1.26, { X: on.cabin, x: part(on.end, .1, .1, .5, .6) })), S(crate(-2.8, -2.72, 1.02, 3.52, -1.26, 1.26, { x: on.end, X: part(on.end, .1, .1, .5, .6) }), true), P(bar(-2.72, -.86, 1.02, 1.08, -1.26, 1.26, 'xXyzZ'), '#4a3a34'),
    P(card([-.87, 1.5, -.34], [-.87, 1.5, .34], [-.87, 2.1, .34], [-.87, 2.1, -.34], [0, 0, 1, 1]), '#ffb04a', false, { lit: false }),
    S(arch(-3, -.6, [[1.5, 3.46], [1.2, 3.8], [.6, 4], [0, 4.06], [-.6, 4], [-1.2, 3.8], [-1.5, 3.46]], on.roof), true, '#b4a48e'), ...sides(-3, -.6, 3.38, 3.48, 1.44, 1.51, T.red),
    ...step(-2.66, -2.1), ...rail(-2.7, 1.3, 2.6),
    /* its lamps burn: one large one over the door of the boiler, two small ones on the beam */
    P(lying(loft([[2.5, .24], [2.86, .27]], 9), 0, 3.42, 0), T.brass, true), P(lying(loft([[2.862, .22], [2.89, .2]], 9), 0, 3.42, 0), '#fff3c4', false, { lit: false }), ...[-1, 1].flatMap(s => [P(bar(2.7, 2.94, 1.22, 1.5, s * .98 - .13, s * .98 + .13), T.black), P(bar(2.94, 2.96, 1.27, 1.45, s * .98 - .09, s * .98 + .09), '#fff3c4', false, { lit: false })])];
  return { engine, coach, open, goods, flap, guest };
}
/** A round picture of radius r that looks along +x.   A wheel of radius 1 that looks along z: nobody ever sees its other side. */
const faced = (r, x, y, [u0, v0, u1, v1]) => shape(tri => { const n = 12, p = i => { const a = i / n * TAU; return [x, y + Math.cos(a) * r, Math.sin(a) * r, (u0 + u1) / 2 - Math.sin(a) * (u1 - u0) / 2, (v0 + v1) / 2 + Math.cos(a) * (v1 - v0) / 2]; }; for (let i = 1; i + 1 < n; i++) tri(p(0), p(i), p(i + 1)); }, { flat: true });
const spokes = ([u0, v0, u1, v1]) => shape(tri => { const n = 10, p = (i, z) => { const a = i / n * TAU; return [Math.sin(a), Math.cos(a), z, (u0 + u1) / 2 + Math.sin(a) * (u1 - u0) / 2, (v0 + v1) / 2 + Math.cos(a) * (v1 - v0) / 2]; }; for (let i = 1; i + 1 < n; i++) tri(p(0, .075), p(i + 1, .075), p(i, .075)); }, { flat: true });
/** The tyre of such a wheel, without its two sides. */
const hoop = (z0, z1, n = 10) => shape(tri => { const p = (i, z) => { const a = i / n * TAU; return [Math.sin(a), Math.cos(a), z, 0, 0]; }; for (let i = 0; i < n; i++) { tri(p(i, z0), p(i, z1), p(i + 1, z1)); tri(p(i, z0), p(i + 1, z1), p(i + 1, z0)); } }, { flat: true });

/* ---------- Who is with it ---------- */
const DRIVER = { species: 'tortoise', build: ['short', { tall: 1.36, round: .85, legs: .27 }], top: ['vest', '#3d4f7a', '#e8d6b0'], bottom: ['trousers', '#3a3542'], shoes: ['boots', '#2a2430'], extras: ['cap', 'moustache'], hat: '#26364f', hat2: '#f2c230', hair: '#d8cdbc', face: { lids: .3 } };
const LOOKS = {
  man: { name: 'Επιβάτης', voice: { like: 'office', pitch: .96 }, look: { species: 'dog', build: { tall: 1.64, round: .55 }, top: ['blazer', '#6a4a3a', '#e8d6b0'], bottom: ['trousers', '#4a4a5a'], shoes: ['loafers', '#3a2a22', '#f2c230'], extras: ['tie', 'moustache'], tie: '#b9342a', hair: '#5a4a44', face: { lids: .4 } } },
  lady: { name: 'Επιβάτισσα', voice: { like: 'crow', pitch: 1.12 }, look: { species: 'cat', pattern: 'plain', build: { tall: 1.52, round: .55 }, fur: '#c9a27e', alt: '#f6ead8', top: ['coat', '#3a7a6a', '#f2c230'], bottom: ['skirt', '#4a3a5a'], shoes: ['loafers', '#8a2238', '#f2c230'], extras: ['scarf', 'glasses'], scarf: '#e8b43a', scarf2: '#d8674a', frames: '#8a2238', face: { lids: .3 } } }
};
/** Who gets on: nobody speaks to them, for they are on their way. */
const TRAVELLERS = [{ species: 'hedgehog', build: ['short', { tall: 1 }], top: ['sweater', '#e8b43a', '#d8674a'], bottom: ['shorts', '#3d4f7a'], shoes: ['sneakers', '#f1ede2', '#d8321f'], extras: ['backpack'], pack: '#5f8fc8' },
  { species: 'mouse', build: 'thin', top: ['coat', '#8a4a5a', '#f2c230'], bottom: ['trousers', '#4a4a5a'], shoes: ['loafers', '#3a2a22', '#f2c230'], extras: ['scarf'], scarf: '#e8b43a', scarf2: '#3a7a6a' },
  { species: 'goat', build: 'broad', top: ['vest', '#3f6350', '#e8d6b0'], bottom: ['trousers', '#6a5a4a'], shoes: ['boots', '#5a3a22'], extras: ['cap'], hat: '#8a5a3a', hat2: '#e8d6b0' }];
/** Where they come from: out of the way through the station, and from behind the shelter at the stop. */
const FROM = { red: [40, 9.9, 1.2], stop: [-88.7, 10.7, 1] };
/** Where they are afterwards, on the platform: x, z, yaw. seat: how high she sits. */
const POSTS = { first: [45.2, 7.2, .4], man: [43, 8.7, Math.PI + .5], lady: [44.85, 9.72, Math.PI, .47] };
/** Who sits on the open benches while it waits: his kind and the fur it has in the windows (look.js), his coat, the bench, how far across it (−: towards the drawing, +: towards the road), and where he looks: 0 west, as the benches
    do, − towards the drawing, + towards the road. Loud coats: from the road each of them is a few dots. On the third bench lies a book. */
const GUESTS = [['rabbit', '#a8683f', '#d8674a', 0, -.62, -.75], ['hat', '#c79a6a', '#5f8fc8', 0, .66, .8], ['bear', '#7d4a34', '#e8b43a', 1, -.4, -.5], ['goat', '#c79a6a', '#5f9a7a', 2, -.66, -1.1]];
/** Where they go from the platform: through the station, and round the corner of its wing, where nobody sees them any more. */
const HOME = [[39.6, 9], [39.9, 12.4], [39.6, 16.2], [35, 17.2]];
/** Which window he leans out of, and how: his feet over the rail and out of the middle, how far he bends. */
const SILL = { bay: 2, y: 1.5, z: .74, lean: .55 };
/** Without his legs: they are behind the wall of the engine all his life. */
function bust(model) { const hidden = Object.keys(model.joints).flatMap((n, i) => /^(leg|shin|foot)/.test(n) ? [i] : []); for (const { geometry: g } of [model.body, model.line]) { const list = g.index.array, of = g.attributes.skinIndex.array, keep = []; for (let i = 0; i < list.length; i += 3) if (!hidden.includes(of[list[i] * 4])) keep.push(list[i], list[i + 1], list[i + 2]); g.setIndex(keep); } return model; }

export async function createTrain({ rest, game, scene, look, solids, world, heard = () => {}, hides = () => false }) {
  const { mat, on } = look, shapes = createShapes(on), root = new THREE.Group(); root.name = 'train'; scene.add(root);
  const built = (parts, line) => { const k = batch(bake); for (const p of parts) if (p?.s) k.add(p.s, mat.train, { tint: p.tint, line: p.line, lit: p.lit ?? true }); return sampleBatch(k.build(line)); };
  const cars = [];
  for (const [i, name] of ['engine', 'coach', 'open', 'goods'].entries()) {
    const g = new THREE.Group(); g.name = ['engine', 'coach', 'open coach', 'goods wagon'][i];
    g.add(built(shapes[name]())); root.add(g); cars.push(g); await rest();
  }
  /* Change a whole body at once, keeping the load, wheels and letters on the same wagon. The separate copy for a ride always gets the full shape. */
  const simple = createShapes(on, true), local = new THREE.Camera(), bodies = [];
  for (const [i, car] of cars.entries()) {
    const group = car.children[0], full = group.children.map(m => m.geometry), light = built(simple[['engine', 'coach', 'open', 'goods'][i]]());
    /* Ask the same question as for the station walls, in the metres of each rocking wagon. */
    const versions = [group, light].map(g => {
      const eye = createEye(), sift = g.children.map(m => sieve(m, m.material.side === THREE.BackSide ? { rim: .01 } : {})), geometry = g.children.map(m => m.geometry);
      return (camera, whole) => {
        local.projectionMatrix.copy(camera.projectionMatrix);
        local.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, car.matrixWorld);
        local.matrixWorld.copy(local.matrixWorldInverse).invert(); eye.whole = whole; eye.look(local);
        group.children.forEach((m, j) => { m.geometry = geometry[j]; m.layers.mask = sift[j](eye) ? 1 : 0; });
      };
    });
    bodies.push({ full, versions }); await rest();
  }
  const lookAt = (camera, whole) => {
    if (!root.visible) return;
    const small = !whole && Math.hypot(camera.position.x - middle, camera.position.z - LINE) > INSIDE * pixel.further;
    for (const body of bodies) body.versions[+small](camera, whole);
  };
  /* The letters: the same plate as on the arrows of the drawings, so that whoever sees the one knows the other. At the stop of the silo, as soon as the flap is open, they are turned away: there a and b
     are what Tasos writes down for his sacks. */
  const plate = letter => pen => { const s = PLATE.size; pen.box(.04, .04, s - .08, s - .08, { line: .05, ink: '#2a1420' }); pen.text(letter, s / 2, s / 2 - .02, { size: s * 1.06, ink: '#2a1420' }); };
  const letters = LETTERS.flatMap((l, i) => !l ? [] : [0, Math.PI].map(face => game.writing({ on: cars[i], at: { x: 0, y: PLATE.y, z: face ? -PLATE.z : PLATE.z }, face, w: PLATE.size, h: PLATE.size, ground: '#f6ead2', fine: 90, same: `wagon ${l}`, draw: plate(l) })));

  /* ---------- Wheels: one thing to draw for all of them ---------- */
  const wheel = (() => { const k = batch(() => [.92, .86, .84]); k.add(spokes(on.wheel), mat.train, {}); k.add(wear(hoop(-.07, .07), on.white), mat.train, { tint: '#4a4452' }); return k.build().children[0].geometry; })();
  const spots = WHEELS.flatMap((list, car) => list.flatMap(([x, r]) => [1, -1].map(s => ({ car, x, r, z: s * .98 })))), wheels = new THREE.InstancedMesh(wheel, mat.train, spots.length); wheels.name = 'wheels'; root.add(wheels);
  const steel = '#b8b0a4', thing = (parts, to) => { const g = new THREE.Group(); g.add(built(parts)); to.add(g); return g; }, plain = (s, tint, line = false) => ({ s: wear(s, on.white), tint, line });
  const rods = thing([1, -1].flatMap(s => { const z = [Math.min(s * 1.1, s * 1.18), Math.max(s * 1.1, s * 1.18)]; return [plain(bar(DRIVE.x[0] - .1, DRIVE.x[1] + .1, -.06, .06, ...z), steel, true), ...DRIVE.x.map(x => plain(bar(x - .1, x + .1, -.1, .1, Math.min(s * .98, s * 1.22), Math.max(s * .98, s * 1.22)), '#8a8290'))]; }), cars[0]);
  const reach = 1.62, main = thing([1, -1].map(s => plain(bar(0, reach, -.05, .05, Math.min(s * 1.2, s * 1.27), Math.max(s * 1.2, s * 1.27)), steel, true)), cars[0]);
  /* The door towards the platform, and the flap through which sacks go in. */
  await rest();
  const leaf = new THREE.Group(); leaf.position.set(DOOR.x + DOOR.w / 2, 0, 1.33); cars[1].add(leaf); leaf.add(built([{ s: card([-DOOR.w, DOOR.y0, 0], [0, DOOR.y0, 0], [0, DOOR.y1, 0], [-DOOR.w, DOOR.y1, 0], on.door, true) }])); thing([{ s: card([DOOR.x + DOOR.w / 2, DOOR.y0, -1.33], [DOOR.x - DOOR.w / 2, DOOR.y0, -1.33], [DOOR.x - DOOR.w / 2, DOOR.y1, -1.33], [DOOR.x + DOOR.w / 2, DOOR.y1, -1.33], turned(on.door)) }], cars[1]);
  const flap = thing(shapes.flap(), cars[3]); flap.position.set(1.32, FLOOR + .02, 1.2);

  /* ---------- Behind the windows ---------- */
  const panes = (() => {
    const g = new THREE.BufferGeometry(), pos = [], n = WINDOWS.length * 2, uv = new Float32Array(n * 12), W = .726, y0 = 2.185, y1 = 3.012;
    for (const s of [1, -1]) for (const x of WINDOWS) { const a = [x - s * W / 2, x + s * W / 2], z = s * 1.312; pos.push(a[0], y0, z, a[1], y0, z, a[1], y1, z, a[0], y0, z, a[1], y1, z, a[0], y1, z); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 18).fill(1), 3));
    const m = new THREE.Mesh(g, mat.train); m.name = 'windows'; cars[1].add(m);
    return { set(i, [u0, v0, u1, v1]) { for (const k of [i, i + WINDOWS.length]) { const [a, b] = k < WINDOWS.length ? [u0, u1] : [u1, u0]; uv.set([a, v0, b, v0, b, v1, a, v0, b, v1, a, v1], k * 12); } g.attributes.uv.needsUpdate = true; } };
  })();
  /* Two on a bench: one at a time looks out of the window, and they change places. leans: at one of them somebody of flesh and blood leans out. */
  const bays = WINDOWS.map((_, i) => ({ i, who: [], now: 0, turned: 0, next: 1 + i * .7 })), show = b => panes.set(b.i, b.who.length ? on[`${b.who[b.now % b.who.length]}${b.turned}`] : on.rider0);
  let many = 6;
  function people(n) { many = Math.max(0, Math.min(8, Math.round(n))); const free = [1, 0, 3, 2].filter(i => i !== SILL.bay || !leans); for (const b of bays) { b.who = []; b.now = b.turned = 0; } for (let i = 0; i < many; i++) bays[free[i % free.length]].who.push(RIDERS[i % RIDERS.length]); bays.forEach(show); return many; }

  /* ---------- On the open benches ---------- */
  /* They look about while it waits. At the platform one after the other hops over the side, as the pigeon and his grandmother do, and goes home. at: where he is on that way, in metres of the place; null: he sits */
  await rest();
  const guests = GUESTS.map(([kind, fur, coat, bench, z, yaw], i) => { const g = new THREE.Group(); g.add(built(shapes.guest(kind, coat, fur).map(p => ({ ...p, s: placed(p.s, pose(0, 0, 0, -Math.PI / 2 + yaw)) })), { gone: INSIDE })); g.name = 'guest'; return { g, i, x: BENCH[bench] - .02, z, yaw, at: null, wait: 0, line: g.children[0].children.find(m => m.material.isShaderMaterial) }; });
  function sits(yes) { for (const o of guests) { o.at = null; o.g.visible = yes; if (yes) { cars[2].add(o.g); o.g.position.set(o.x, FLOOR + .06, o.z); o.g.rotation.set(0, 0, 0); } } }
  function hop() { for (const o of guests) if (o.g.visible && !o.at) { const { x } = cars[2].position; scene.add(o.g); o.at = { from: [x + o.x, RAIL + FLOOR + .06, LINE + o.z], k: 0, way: [[x + o.x, LINE + 2.9 + .3 * (o.i % 2)], ...HOME] }; o.wait = .5 + [1, 0, 2, 3][o.i] * 1.1; } }
  function guest(o, dt, time) {
    const { g, at } = o;
    if (!at) { const to = Math.sin(Math.floor(time * .4 + o.i * 1.7) * 2.3) * .4; g.rotation.y += (to - g.rotation.y) * (1 - Math.exp(-dt * 5)); return; }
    if ((o.wait -= dt) > 0) return;
    if (at.k < 1) { const [x, y, z] = at.from, k = at.k = Math.min(1, at.k + dt / .75); g.position.set(x, y + (1.2 - y) * k + 6.6 * k * (1 - k), z + (at.way[0][1] - z) * k); if (k === 1) { heard('step', { x, y: 1.2, z: at.way[0][1] }); at.way.shift(); } return; }
    const [to] = at.way; if (!to) return void (g.visible = false);
    const dx = to[0] - g.position.x, dz = to[1] - g.position.z, d = Math.hypot(dx, dz), by = dt * 1.7, turn = Math.atan2(dx, dz) + Math.PI / 2 - o.yaw - g.rotation.y;
    if (d <= by) { at.way.shift(); return; }
    g.position.x += dx / d * by; g.position.z += dz / d * by; g.position.y = (g.position.z < 10.2 ? 1.2 : 1) + Math.abs(Math.sin(time * 9 + o.i)) * .05; g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 8); g.rotation.z = Math.sin(time * 9 + o.i) * .06;
  }

  /* ---------- Steam and smoke: round puffs that rise, grow and go away dot by dot, in steps ---------- */
  const PUFFS = 44, cloud = createSteam(PUFFS), puffs = Array.from({ length: PUFFS }, () => ({ t: 9, long: 1 })); scene.add(cloud.mesh);
  let turn = 0;
  /** One puff: from where, how it is thrown (metres a second), how fast it rises by itself, how long it lasts, how large it gets, and how light it is. */
  function puff(x, y, z, { vx = 0, vy = 1.5, vz = 0, up = 1.5, long = 2.4, size = 1, light = 1 } = {}) { Object.assign(puffs[turn], { x, y, z, vx, vy, vz, up, long, size, light, t: 0 }); turn = (turn + 1) % PUFFS; }

  /* ---------- Where it is ---------- */
  const chain = createChain(STANDS.wait), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3();
  let at = 'wait', middle = STANDS.wait, rolled = 0, going = null, whistling = 0, idle = 0, doorTo = 0, doorAt = 0, flapAt = 0, chuffed = 0, clouded = true, leans = true, spun = null, body = null, wedge = null, flapBody = null, clock = 0;
  const seats = [{ x: 0, y: RAIL + SEAT, z: LINE - .56, yaw: -Math.PI / 2 }, { x: 0, y: RAIL + SEAT, z: LINE + .5, yaw: -Math.PI / 2 }], step = { x: 0, y: 1, z: LINE + 2.75, yaw: Math.PI }, desk = { ride: true, x: 0, y: RAIL + 1.08, z: LINE + .68, yaw: 0, lean: .1 }, sill = { ride: true, x: 0, y: RAIL + SILL.y, z: LINE + SILL.z, yaw: 0, lean: SILL.lean, ground: RAIL + FLOOR };
  for (const s of seats) s.look = -Math.PI / 2 + .62;
  /** Solid as far as it reaches. While it goes it has a wedge before it, which pushes aside whoever stands on the rails, and the picture goes through it. */
  function fence() {
    for (const s of [body, wedge, flapBody]) { const i = solids.indexOf(s); if (i >= 0) solids.splice(i, 1); }
    body = wedge = flapBody = null; world.grid = null;
    if (at === 'away') return;
    const x0 = middle - 12.05, x1 = middle + 12.05; body = box(x0, x1, LINE - 1.42, LINE + 1.42, 1, 4.9, going ? { cam: false, tag: 'train' } : { tag: 'train' }); solids.push(body);
    if (at === 'stop' && !going && flapAt > .8) {
      const x = chain.x[3] + 1.32;
      flapBody = box(x, x + 1.12, LINE + 1.2, LINE + 2.47, RAIL + FLOOR - .19, RAIL + FLOOR + .02, { cam: false });
      solids.push(flapBody);
    }
    if (going?.run.v) { const x = going.run.dir > 0 ? x1 : x0; wedge = poly([[x, LINE - 1.42], [x + going.run.dir * 1.6, LINE + .1], [x, LINE + 1.42]], 1, 4, { cam: false, tag: 'train' }); solids.push(wedge); }
  }
  function place() {
    cars.forEach((g, i) => { g.position.set(chain.x[i], RAIL, LINE); g.rotation.set(going ? Math.sin(clock * 5.3 + i * 1.9) * .0035 * Math.min(1, Math.abs(chain.v[i])) : 0, 0, chain.nod[i]); });
    if (spun !== rolled + chain.x[3] * 1e-3) { spun = rolled + chain.x[3] * 1e-3; spots.forEach((w, i) => { m4.compose(p4.set(chain.x[w.car] + w.x, RAIL + w.r, LINE + w.z), q4.setFromEuler(e4.set(0, w.z < 0 ? Math.PI : 0, w.z < 0 ? rolled / w.r + .4 : -rolled / w.r)), s4.set(w.r, w.r, 1)); wheels.setMatrixAt(i, m4); }); wheels.instanceMatrix.needsUpdate = true; wheels.computeBoundingSphere(); }
    const a = -rolled / DRIVE.r, px = Math.cos(a) * DRIVE.pin, py = Math.sin(a) * DRIVE.pin; rods.position.set(px, DRIVE.r + py, 0); main.position.set(DRIVE.x[1] + px, DRIVE.r + py, 0); main.rotation.z = Math.asin((.84 - DRIVE.r - py) / reach);
    for (const [i, s] of seats.entries()) { s.x = chain.x[2] + BENCH[0] - .02; s.y = RAIL + SEAT; s.z = LINE + (i ? .5 : -.56); }
    const b = chain.x[2] - 2.16; step.x = b; step.y = b > 26 && b < 54 || b > -88 && b < -72 ? 1.2 : 1; step.z = LINE + 2.7;
    desk.x = chain.x[0] - 1.5; sill.x = chain.x[1] + WINDOWS[SILL.bay];
    leaf.rotation.y = doorAt * 1.9; flap.rotation.x = flapAt * 1.72; for (const l of letters) l.show(flapAt < .5);
  }
  function finish(yes) { const g = going; going = null; g?.done(yes); }
  function put(where) {
    finish(false); at = where; root.visible = where !== 'away'; driver.model.root.visible = root.visible;
    if (where in STANDS) { middle = STANDS[where]; chain.put(middle); }
    doorTo = doorAt = where === 'platform' ? 1 : 0; flapAt = where === 'stop' ? 1 : 0; for (const p of puffs) p.t = 9;
    clouded = true; sits(where === 'wait'); place(); fence(); aboard();
    return me;
  }
  function go(where, { pass = null, fast = null } = {}) {
    if (!(where in STANDS) && where !== 'west') { put(where); return Promise.resolve(true); }
    if (at === 'away') put('stop');
    finish(false); for (const a of queue?.splice(0) ?? []) a.remove(); const way = WAYS[`${at} ${where}`] ?? {}, run = createRun(middle, STANDS[where] ?? WEST, way); at = where;
    return new Promise(done => { going = { run, pass, fast, done, hard: way.down > 1, steamed: 0 }; doorTo = 0; fence(); });
  }

  /* ---------- People ---------- */
  const none = { ride: true, x: 0, y: -60, z: 0, yaw: 0 }, away = n => ({ x: -30 - n * 2, z: -36 });   /* away: in an open field, side by side. When a place opens, everybody is put on its floor once (src/main.js), so they go aboard in the first frame after that */
  const driver = game.actor({ id: 'driver', name: 'Μηχανοδηγός', voice: { like: 'argyris', pitch: .82, rough: .3 }, model: bust(await costume(rest, () => person(DRIVER))), ...away(0), give: 0 });
  let opened = false, out = []; const aboard = () => { if (opened) driver.aboard(at === 'away' ? none : desk); };
  const riders = {};
  for (const [i, [id, { look: l, ...o }]] of Object.entries(LOOKS).entries()) riders[id] = game.actor({ id, ...o, model: await costume(rest, () => person(l)), ...away(i + 1), give: .2 });
  /** He leans out of his window, or draws his head in: then somebody is painted on it as on the others. */
  function lean(yes) { leans = yes; if (opened) riders.man.aboard(yes ? sill : none); people(many); }
  const waits = [], later = (secs, each) => new Promise(done => waits.push({ t: 0, secs, each, done }));
  async function off(first = null, { now = false } = {}) {
    const all = [['first', first], ...Object.entries(riders)].filter(([, a]) => a), down = id => { const [x, z, yaw, seat] = POSTS[id]; if (seat) { const a = riders[id]; a.seat(seat); a.pose('sit'); a.aboard({ ride: true, x, y: 1.2, z, yaw, ground: 1.2 }); } };
    out = all.map(([, a]) => a); many = Math.min(many, 4); lean(false);
    if (now) { sits(false); for (const [id, a] of all) { const [x, z, yaw, seat] = POSTS[id]; if (seat) down(id); else a.place(x, z, yaw, 1.2); } return true; }
    /* She can walk up to the bench. The last step back onto it is visible too. */
    function sit(id, a) {
      const [x, z, yaw] = POSTS[id], from = { x: a.x, z: a.z }, deck = { ...from, y: 1.2, yaw, ride: true };
      a.aboard(deck);
      later(.32, k => { deck.x = from.x + k * (x - from.x); deck.z = from.z + k * (z - from.z); }).then(() => down(id));
    }
    hop(); doorTo = 1; heard('doors', { x: chain.x[1] + DOOR.x, y: 2.6, z: LINE + 1.4 }); await later(.7);
    const x = chain.x[1] + DOOR.x;
    for (const [n, [id, a]] of all.entries()) {
      /* Through the door, down two steps, and he is on the platform: from there on he walks by himself. */
      const deck = { x, y: RAIL + FLOOR + .06, z: LINE + .3, yaw: 0, ground: RAIL + FLOOR }, [to, z, yaw, seat] = POSTS[id];
      if (seat) { a.seat(null); a.pose('idle'); }   /* a second arrival may find her still seated on the platform */
      a.aboard(deck, { now: true });
      const way = later(1.15, k => { const u = Math.min(1, k * 1.05); deck.z = LINE + .3 + u * 2.55; deck.y = u < .42 ? RAIL + FLOOR + .06 : u < .62 ? RAIL + .68 : u < .8 ? RAIL + .36 : 1.2; deck.ground = u < .5 ? RAIL + FLOOR : 1.2; }).then(() => { heard('step', { x, y: 1.2, z: LINE + 2.8 }); a.aboard(null); a.walk(to, seat ? z - .75 : z, { yaw }).then(ok => { if (seat) sit(id, a); else if (!ok) a.place(to, z, yaw, 1.2); }); });
      if (n === all.length - 1) await way; else await later(1.35);
    }
    return true;
  }

  let queue = null; const boarded = new Set();   /* queue: who is on his way to the door */
  async function board() {
    const where = at, from = FROM[where]; if (!from || going || queue || boarded.has(where)) return false;
    boarded.add(where); doorTo = 1; queue = [];
    const x = chain.x[1] + DOOR.x, floor = x > 26 && x < 54 ? 1.2 : 1, here = () => at === where && !going, all = [];
    /** Is he still on his way? Then he is gone now. (go() has taken away whoever was, and nobody may be taken away twice.) */
    const gone = a => { const i = queue.indexOf(a); if (i < 0) return false; queue.splice(i, 1); a.remove(); return true; };
    for (const [i, look] of TRAVELLERS.entries()) {
      if (!here()) break;
      const a = game.actor({ id: `traveller ${i}`, name: 'Επιβάτης', voice: 'thought', model: person(look), x: from[0], z: from[1], y: from[2], give: .2 }); queue.push(a);
      all.push((async () => {
        await a.walk(x, LINE + 2.85, { yaw: Math.PI }); if (!here()) return void gone(a);
        /* the same two steps as down, the other way */
        const deck = { x, y: floor, z: LINE + 2.85, yaw: Math.PI, ground: floor }; a.aboard(deck);
        await later(1.15, k => { const u = 1 - Math.min(1, k * 1.05); deck.z = LINE + .3 + u * 2.55; deck.y = u < .42 ? RAIL + FLOOR + .06 : u < .62 ? RAIL + .68 : u < .8 ? RAIL + .36 : floor; deck.ground = u < .5 ? RAIL + FLOOR : floor; });
        if (gone(a)) { heard('step', { x, y: 2, z: LINE + 1 }); people(many + 1); }
      })());
      await later(5.5);
    }
    await Promise.all(all); queue = null; return true;
  }

  /* ---------- Every frame ---------- */
  function update(dt, time, who) {
    clock = time; if (!opened) { opened = true; aboard(); if (!out.includes(riders.lady)) riders.lady.aboard(none); if (!out.includes(riders.man)) lean(false); }
    for (const w of [...waits]) { w.t += dt; const k = Math.min(1, w.t / w.secs); w.each?.(k); if (k >= 1) { waits.splice(waits.indexOf(w), 1); w.done(true); } }
    const g = going, near = !who || Math.hypot(who.x - middle, who.z - LINE) < 95 * pixel.reach, front = { x: chain.x[0] + 2.3, y: RAIL + 4.1, z: LINE };
    let moved = 0;
    if (g) {
      const rate = g.fast?.(), was = g.run.x, passed = g.run.tick(dt, rate === true ? 3 : +rate || 1); moved = g.run.x - was; middle = g.run.x; rolled += moved;
      /* before it moves, steam from both cylinders */
      if (!g.run.v && !g.run.done && (g.steamed -= dt) < 0) { if (!g.hissed) heard('steam', front); g.hissed = true; g.steamed = .2; for (const s of [-1, 1]) puff(chain.x[0] + 2.5, RAIL + .5, LINE + s * 1.4, { vx: .5, vy: .4, vz: s * 2, up: .5, long: 1.5, size: .9 }); }
      for (const p of passed) { heard(p.letter, { x: MAST, y: 2, z: LINE }); g.pass?.(p.letter, p.i); }
      if (g.run.braking && !g.braked) { g.braked = true; heard(g.hard ? 'brakes' : 'brake', front); }
      if (g.hard && g.braked && Math.floor(time * 9) !== chuffed && !g.run.done) { chuffed = Math.floor(time * 9); for (const i of [1, 2]) puff(chain.x[i] + (chuffed % 2 ? 1.6 : -1.6), RAIL + .2, LINE + (chuffed % 3 ? 1.2 : -1.2), { vx: g.run.dir * .8, vy: .5, up: .3, long: .8, size: .45, light: .82 }); }
    }
    const resting = !g && chain.v.every(v => v === 0) && chain.nod.every(n => Math.abs(n) < 2e-4) && SPOT.every((s, i) => Math.abs(chain.x[i] - middle - s) < 1e-3);
    if (!resting) { for (const h of chain.step(dt, middle, g ? g.run.v : 0, g?.run.braking ? (g.hard ? 1.35 : .5) : 0)) { heard('clank', { x: chain.x[h.car] + 3, y: 2, z: LINE }); if (h.hard > .5) heard('jolt', { x: chain.x[h.car] + 3, y: 2, z: LINE }); } place(); }
    if (g) {
      /* every quarter turn of the large wheels one breath out of the chimney: thick while it pulls, thin while it rolls */
      const q = Math.floor(rolled / (DRIVE.r * TAU / 4)); if (q !== g.q && g.run.v) { g.q = q; const pull = !g.run.braking; heard('chuff', front); if (pull || q % 2) puff(front.x, front.y, front.z, { vx: .3 + g.run.v * .25, vy: pull ? 3 : 1.8, long: pull ? 3.4 : 1.8, size: pull ? 1.5 : .9, light: pull ? .86 : .97 }); }
      if (g.run.v || g.run.done) fence();
      if (g.run.done) { const { hard } = g; heard('rest', front); if (hard) heard('jolt', front); finish(true); if (at === 'west') put('away'); else fence(); if (at === 'platform') { doorTo = 1; heard('doors', { x: chain.x[1] + DOOR.x, y: 2.6, z: LINE + 1.4 }); } }
    } else if (near && root.visible && (idle -= dt) < 0) { idle = .4; puff(front.x, front.y, front.z, { vx: .1, vy: .9, long: 3.4, size: .62 + (turn * 7 % 5) * .07, light: .97 }); }   /* its fire burns while it stands */
    if (whistling > 0) { whistling -= dt; if (Math.floor(whistling * 12) !== Math.floor((whistling + dt) * 12)) puff(chain.x[0] - .45, RAIL + 3.6, LINE + .2, { vy: 10, vx: .3, vz: 4.5, long: 1, size: .9 }); }
    if (doorAt !== doorTo || flapAt !== (at === 'stop' && !going ? 1 : 0)) { doorAt += Math.sign(doorTo - doorAt) * Math.min(Math.abs(doorTo - doorAt), dt * 1.8); const f = at === 'stop' && !going ? 1 : 0; flapAt += Math.sign(f - flapAt) * Math.min(Math.abs(f - flapAt), dt * 1.4); place(); }
    if (at === 'stop' && !going && flapAt > .8 && !flapBody) fence();
    /* the puffs go up in steps, twelve a second */
    if (Math.floor(time * 12) !== Math.floor((time - dt) * 12) || clouded) {
      let any = false;
      puffs.forEach((p, i) => { if (p.t > p.long) { if (p.size) { p.size = 0; cloud.set(i, 0, 0, 0, 0, 1); } return; } any = true; const k = p.t / p.long; cloud.set(i, p.x + p.vx * p.t + p.t * p.t * .1, p.y + p.vy * (1 - Math.exp(-p.t * 1.6)) / 1.6 + p.t * p.up, p.z + p.vz * (1 - Math.exp(-p.t * 3)) / 3, (.4 + Math.sqrt(k) * 1.15) * p.size, k, p.light); });
      cloud.mesh.visible = any && root.visible; clouded = false;
    }
    for (const p of puffs) if (p.t <= p.long) p.t += dt;
    /* behind the windows somebody turns his head now and then */
    if (near) for (const b of bays) if (b.who.length && (b.next -= dt) < 0) { b.next = 1.6 + (b.i * 37 % 11) / 5; if (b.turned) b.now++; b.turned ^= 1; show(b); }
    /* The open coach can be a whole carriage away from the middle of the train.
       Ask at the bench, or at the passenger himself once he has got off. */
    const eye = game.view?.camera.position ?? who; for (const o of guests) if (o.g.visible) { o.line.visible = !eye || Math.hypot(eye.x - (o.at ? 0 : chain.x[2]) - o.g.position.x, eye.z - (o.at ? 0 : LINE) - o.g.position.z) < INSIDE * pixel.reach; o.g.children[0].visible = !o.at || !game.view || !hides(o.g.position, 2); guest(o, dt, time); }
    const close = !who || Math.hypot(who.x - chain.x[0], who.z - LINE) < FACES * pixel.reach; driver.model.root.visible = root.visible && close;
    if (opened && !out.includes(riders.man) && leans !== (at === 'wait' && close && (!eye || eye.z > LINE))) lean(!leans);   /* from the other side of the train he is one of those on the windows */
  }

  /* ---------- For a ride to the Mountain ---------- */
  /** That way it is pushed: the wagon of goods goes first, towards +z, the engine is at −z, and the bench of the player stands over the middle. */
  function coaches() {
    const g = new THREE.Group(), round = new THREE.Group(), all = new THREE.Group(), bench = SPOT[2] + BENCH[0];
    cars.forEach((car, i) => { const copy = car.clone(); copy.children[0].children.forEach((m, j) => { m.geometry = bodies[i].full[j]; m.layers.enable(0); }); all.add(copy); });
    all.add(wheels.clone());
    all.position.set(-middle - bench, .06 - RAIL, -LINE); round.rotation.y = Math.PI / 2; round.add(all); g.add(round);
    g.userData = { seat: { x: -.56, y: .06 + SEAT, pose: 'seat' }, trail: { y: 4.4, z: bench - SPOT[0] - 2.3 }, look: .62 };
    return g;
  }

  const me = {
    STANDS, cars, root, lookAt, get at() { return at; }, get moving() { return !!going; }, get x() { return middle; }, chain, put, go, seat: (i = 0) => seats[i] ?? seats[0], door: () => step, coaches, people, off, board, driver, riders, get window() { return sill; },
    /* 27/12/2026. A walker sees a single long wall. From the seat the lens sees between the boards and over them.
       Use the same heights as open(), especially the two low sides and the backs of the three benches. */
    reading() {
      const x = chain.x[2], wall = (a, b, low, high, z0 = -1.3, z1 = 1.3) => box(x + a, x + b, LINE + z0, LINE + z1, RAIL + low, RAIL + high);
      const car = (i, top) => wall(chain.x[i] - x - 2.7, chain.x[i] - x + 2.7, 0, top);
      return { ground: world.ground, solids: solids.filter(o => o.tag !== 'train').concat(car(1, 3.88), car(3, 2.42),
        wall(-2.7, 2.7, 0, FLOOR + .06), wall(-2.76, -2.58, FLOOR, 1.92), wall(2.62, 2.74, FLOOR, 2.9),
        wall(-1.76, 2.7, FLOOR, 2.12, -1.35, -1.2), wall(-1.76, 2.7, FLOOR, 2.12, 1.2, 1.35),
        BENCH.map(u => wall(u + .25, u + .31, SEAT, 2.16, -1.16, 1.16))) };
    },
    doors(yes) { doorTo = yes ? 1 : 0; return me; }, whistle() { whistling = 1.1; }, flap: () => flapAt, update,
    /** Of one of its wagons, in the metres of the place: for whatever lies in it (room.js). */
    spot: (car, x, y, z = 0) => ({ x: chain.x[car] + x, y: RAIL + y, z: LINE + z })
  };
  people(6); sits(true); place(); fence();
  return me;
}

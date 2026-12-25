/* The yard of the station (contract of the Mountain, chapters 1 and 3): the dry stone wall with its one opening, the sacks that come off the train onto a pile and go from the pile into the
   wagonette, the wagonette all the way to the foot of the cliff, the swept ground of the drawing and the blue board. A stack, seen before anybody calls it so: the derrick has one hook,
   and its hook reaches only the sack on top. Nothing here plays a sound or says a word: kit.heard('whistle' | 'roll' | 'rest' | 'sack' | 'hook' | 'stuck', { x, y, z }).

     createYard(kit) → { api, points, update(dt, time, who) }, hung into the room by room.js
     room.pile      the stack, for createStacker(…, { pile: room.pile }): push(sign, { back }) pop({ back }) set(list) items top full blink(yes) shake() hint(yes) show(yes) hurry() where topAt
                    update() group solids, as land/pile.js has them. It holds six sacks. items is right as soon as a call is over. What one sees follows: the derrick does one thing after the
                    other, quicker the more is waiting, and hurry() puts everything where it belongs at once
                    push: THE SACK COMES OFF THE TRAIN BY THIS CALL (so the flow calls either the machine or sacks.down(), never both for one sack). It is lifted off the wagon, swung over, let
                          down, and falls the last bit: the ones below give. back: it comes up the wire again, out of the wagonette
                    pop:  the hook lifts the top one to the head of the wire, it runs down to the opening and drops into the wagonette. back: it is swung back onto the train
     room.sacks     put({ wagon, pile, cart })   so many lie there, at once (what is left out stays). At first 3, 0, 4       .wagon .cart   how many, as they will be when all is at rest
                    await down({ fast })  = pile.push('a') and wait until it lies → false if the pile is full        await load({ fast })  = pile.pop() and wait → false if there was none
     room.cart      at   'gate' | 'edge' | 'over': where it stands, or is going       put(where)   at once, and whoever waits for a go() gets false       moving
                    await go(where, { fast })   it whistles, shakes, rolls, and has come to rest: true. Called again on the way it only goes somewhere else. Sacks in the air are put down first.
                    Over the bridge it asks room.bridge.height(x), and without a bridge it takes the heights of the contract: its wheels turn and it tips with the slope
     room.gate      { shut }   barrier 'gate' fills the opening as long as the wagonette stands in it. Wall and piers: barrier 'wall'. At 'edge' and 'over' the wagonette is solid, on the way it is not
     room.board.yard(null | true | false)   «Μπήκαν όλα;»: nothing, ΝΑΙ with a warm lamp, ΟΧΙ with a red one
     room.floors.hoist   { x, z, y, discs, pile, post: null, poles, frame }   the board stands where the post would: give the stacker post: null and tell the board what it said
     points         gate  drawing  granny { station, gate, pile }  driver { platform, gate, pile }

   DECIDED HERE
     The opening is 2.3 m wide (z −1.15 to 1.15): a wagonette fills it, and one walks through when it has gone.
     Bridge and yard were both given x 40 to 46, z −8 to −4. The wall goes round it: z −7.6 from the platform to x 46.6, south to z −3.6, west to the opening. So the ground of Δέσπω has a wall at its back.
     The wagon of goods is expected at x 58.3 to 63.7, z ±1.3, its rim at 2.28 (plain/train.js): the three sacks lie on its load, which is drawn here.
     The drawing lies at z 6.4, close under the rails, and the board leans back: so the picture of the stack machine itself (its frame) holds the wagon, the pile, the wagonette and the board.
     The wagonette waits at x 32.6, a little before the edge, so that one can stand in front of it, and ends at x −0.1, before the buffer of the land.
     The rails are the land's (kit.TRACK), and there are none over the bridge: they would lie on the letters, so the wheels roll on the stones. Only the stop at their end in the yard is made here.
     Nobody is pushed aside by the wagonette. */
import * as THREE from 'three';
import { flat } from '../../../engine/batch.js';
import { dice, texture } from '../../../engine/paint.js';
import { box, circle } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { paint } from '../../../world/kit.js';
import { C } from './look.js';
import { P, bar, strut } from './props.js';

const W = -Math.PI / 2, E = Math.PI / 2, N = Math.PI, mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k), near = (v, to, step) => Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step;
/* ---------- Measures ---------- */
const TALL = 1.6, GATE = { x: 40.35, half: 1.15 }, RUNS = [[[60, -7.62], [46.62, -7.62], [46.62, -3.62], [40.35, -3.62], [40.35, -2.05]], [[40.35, 2.05], [40.35, 19.62], [59.62, 19.62], [59.62, 1.62]]];
const STOPS = { gate: 40.9, edge: 32.6, over: -.1 }, CART = { long: 2.6, wide: 1.4, wheel: .3, base: 1.3, deck: .62 };
const MAST = { x: 58, z: 2.5, tall: 6.4, jib: 5.7 }, R = 2.7, SPOTS = [.25, .52, .79], AP = -2.19, RIM = 2.3, CARRY = 3.75;
const round = (a, y, yaw = 0) => [MAST.x + R * Math.sin(a), y, MAST.z - R * Math.cos(a), yaw];   /* a point under the hook: a is the angle of the jib, 0 north, clockwise seen from above */
const PILE = { x: round(AP)[0], z: round(AP)[2], foot: .42, most: 6 }, SACK = { long: 1.06, wide: .7, high: .44, lies: .4 }, HEAD = 5.1, ARM = { x: 41.2, z: 1.6, y: 3.5 }, HANG = .66, DROP = 3.2, ROD = 3.05;
const FLOOR = { x: 49.25, z: 6.4, y: 0, discs: [[46, 6.4], [52.5, 6.4]] }, SWEPT = [43.5, 54.9, 4.2, 10.9], BOARD = { x: 49.25, z: 3.5, up: 2.25, w: 4.6, h: 1.7, lean: .3 };
const OUT = [Math.sin(AP), -Math.cos(AP)];   /* from the derrick to the pile, and on: behind the pile stands the mast of the wire. The sacks lie across that, a rod at each end */
const seat = i => PILE.foot + i * SACK.lies, yawOn = i => Math.atan2(-OUT[1], OUT[0]) + (i % 2 ? N + .12 : -.1);
/** How high the road of the bridge is at x as the contract has it (chapter 0, 4 and 5), for as long as there is no bridge to ask: aaadddbbb, the pier, bbcc. */
const hump = x => x >= 29 || x <= 10 ? 0 : x > 17.75 ? .4 * Math.max(0, Math.min((29 - x) / 1.25, 3, 9 - (29 - x) / 1.25)) : x >= 15 ? 0 : .4 * Math.min((15 - x) / 1.25, 4 - (15 - x) / 1.25);

/** Dry stone as it is laid without mortar, 1.6 m of it: stones a hand to two hands high and no two alike, half of them the violet rock that was in the way, the others cream offcuts of
    the saw, and dark where one looks into the wall. Every stone has light on its upper edge, shade under it and a corner knocked off. The top course stands on edge. */
function dryStone() {
  const rnd = dice(23), GAP = '#4b3766', KINDS = [[C.rock, '#a084c2', C.rockDark], ['#a084c2', C.rockLight, '#7d62a0'], [C.rockLight, '#cdb7e2', '#9478b4'], ['#cdb1a8', '#e2cfc0', '#b9a0a8'], ['#e2cfc0', '#f3e4d6', '#cdb1a8'], [C.rose, '#f3d0c2', '#c9948a']], ROWS = [9, 10, 8, 11, 9, 8, 9];
  return paint(64, 64, [GAP, ...KINDS.flat()], (g, w) => {
    g.fillStyle = GAP; g.fillRect(0, 0, w, 64);
    const stone = (x, y, l, h) => {
      const k = rnd(), [body, light, dark] = KINDS[k < .3 ? 0 : k < .48 ? 1 : k < .6 ? 2 : k < .78 ? 3 : k < .95 ? 4 : 5], chip = rnd() < .5;
      for (const at of [x, x + w]) { g.fillStyle = body; g.fillRect(at + 1, y + 1, l - 1, h - 1); g.fillStyle = light; g.fillRect(at + 2, y + 1, l - 3, 1); g.fillStyle = dark; g.fillRect(at + 1, y + h - 1, l - 2, 1); g.fillStyle = GAP; g.fillRect(chip ? at + 1 : at + l - 1, y + 1, 1, 1); g.fillRect(chip ? at + l - 1 : at + 1, y + h - 1, 1, 1); }
    };
    let y = 0;
    for (const [r, h] of ROWS.entries()) { for (let x = -Math.floor(rnd() * 8); x < w;) { const l = r ? 9 + Math.floor(rnd() * 14) : 4 + Math.floor(rnd() * 4); stone(x, y, l, h); x += l; } y += h; }
  }, { grain: 4 });
}

export function createYard(kit) {
  const { scene, mat, M, b, shade, put, thinly, thing, paved, solids, solid, halo, bright, heard } = kit, IRON = M.IRON, WOOD = M.WOOD, GAUGE = 2 * (kit.TRACK?.half ?? .45), TOP = kit.TRACK?.top ?? .07;
  const dry = flat(texture(dryStone())); dry.name = 'mountain dry stone';
  const STONE = [C.rock, '#a084c2', '#7d62a0', C.rockLight, '#cdb1a8', C.rock, '#9478b4', '#e2cfc0'], rnd = dice(41), sun = false;   /* sun: the light things of the yard are made in */

  /* ---------- The wall: a body that leans in, the stones that still lie loose on it, great blocks at corners, ends and at the opening ---------- */
  /** A piece of wall from a to b: wide at the foot, narrow at the top. Its picture runs on along the wall (u0 metres have gone before). */
  const course = ([ax, az], [bx, bz], h, foot, top, u0) => shape(tri => {
    const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, at = (k, side, y) => { const w = (y ? top : foot) / 2 * side; return [mix(ax, bx, k) + nx * w, y, mix(az, bz, k) + nz * w, (u0 + k * l) / TALL, y / TALL]; };
    for (const s of [1, -1]) { const q = [at(0, s, 0), at(1, s, 0), at(1, s, h), at(0, s, h)]; if (s < 0) q.reverse(); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
    tri(at(0, 1, h), at(1, 1, h), at(1, -1, h)); tri(at(0, 1, h), at(1, -1, h), at(0, -1, h));
  }, { flat: true });
  const quoin = (x, z, w, h, turn = 0, tint = '#ffffff') => { b.add(block(-w / 2, w / 2, 0, h * .56, -w / 2, w / 2, { size: 0, skip: 'y' }), mat.block, { at: pose(x, 0, z, turn), tint, line: true }); b.add(block(-w * .45, w * .45, h * .56, h, -w * .44, w * .44, { size: 0, skip: 'y' }), mat.block, { at: pose(x, 0, z, turn + .07), tint: '#f6dfd2', line: true }); };
  let gone = 0;
  for (const run of RUNS) for (let i = 0; i + 1 < run.length; i++) {
    const [a, c] = [run[i], run[i + 1]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(l / 4.4)), dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l;
    for (let k = 0; k < n; k++) {   /* a hundred years: no two pieces are as high, and where it has sunk somebody has laid a stone more */
      const p = [mix(a[0], c[0], k / n), mix(a[1], c[1], k / n)], q = [mix(a[0], c[0], (k + 1) / n), mix(a[1], c[1], (k + 1) / n)], h = TALL - .14 + .12 * rnd(), foot = .8 + .08 * rnd();
      b.add(course(p, q, h, foot, .56, gone), dry, { line: true }); gone += l / n;
      for (let s = .1 + .5 * rnd(), m = l / n; s < m - .7;) {   /* what still lies on top: heavy stones laid across, each as it came, and a gap where one has gone */
        const long = Math.min(m - s - .1, .6 + .8 * rnd()), thick = .16 + .2 * rnd(), wide = .27 + .08 * rnd(), off = 7 * rnd(), mid = s + long / 2;
        b.add(placed(block(off - long / 2, off + long / 2, -.03, thick, -wide, wide, { size: TALL, skip: 'y' }), pose(-off)), dry, { at: pose(p[0] + dx * mid, h, p[1] + dz * mid, Math.atan2(-dz, dx) + (rnd() - .5) * .12, 1, (rnd() - .5) * .1, (rnd() - .5) * .08), line: true });
        s += long + (rnd() < .45 ? .25 + .7 * rnd() : .04);
      }
    }
    const x0 = Math.min(a[0], c[0]) - .4, x1 = Math.max(a[0], c[0]) + .4, z0 = Math.min(a[1], c[1]) - .4, z1 = Math.max(a[1], c[1]) + .4;
    solids.push(box(x0, x1, z0, z1, 0, TALL + .15, { barrier: 'wall' }), box(x0, x1, z0, z1, TALL + .15, 3.4, { barrier: 'wall', cam: false, air: true })); shade.box(x0 + .1, x1 - .1, z0 + .1, z1 - .1, 0, TALL);
    if (i) quoin(a[0], a[1], 1, TALL + .12, .04 * i);
  }
  quoin(59.62, 1.62, 1.05, TALL + .2, .03, '#f6dfd2'); quoin(59.9, -7.62, 1, TALL + .15);
  /* The opening: two blocks on each side that no goat and no wagonette moves, and a cap that has lain there since. */
  for (const s of [-1, 1]) {
    const z = s * (GATE.half + .62);
    b.add(block(-.7, .7, 0, 1.06, -.62, .62, { size: 0, skip: 'y' }), mat.block, { at: pose(GATE.x, 0, z, .03 * s), tint: '#f1d2c4', line: true }); b.add(block(-.6, .6, 1.06, 1.9, -.54, .54, { size: 0, skip: 'y' }), mat.block, { at: pose(GATE.x + .04 * s, 0, z + .03 * s, -.06 * s), line: true });
    b.add(block(-.74, .74, 1.9, 2.12, -.66, .66, { size: 0, skip: 'y' }), mat.plain, { at: pose(GATE.x, 0, z, .05), tint: C.rock, line: true });
    solids.push(box(GATE.x - .7, GATE.x + .7, z - .62, z + .62, 0, 3.4, { barrier: 'wall' })); shade.box(GATE.x - .62, GATE.x + .62, z - .56, z + .56, 0, 2.1);
  }
  /* What has fallen off it lies at its foot. */
  for (const [x, z, s, t] of [[41.5, 13.3, .34, .5], [41.3, 13.9, .22, 2], [47.5, 18.8, .3, 1.1], [58.8, 12.6, .36, .3]]) b.add(block(-s, s, 0, s * 1.1, -s * .7, s * .7, { size: 0, skip: 'y' }), mat.plain, { at: pose(x, 0, z, t), tint: STONE[Math.floor(t * 3) % 5], line: true, small: true });

  /* ---------- Where the rails of the wagonette end in the yard (the rails are the land's: TRACK), and the ground that is kept swept for the drawing ---------- */
  put([P(bar(-.1, .12, 0, .62, -.62, -.42, 'y'), WOOD[0]), P(bar(-.1, .12, 0, .62, .42, .62, 'y'), WOOD[0]), P(bar(-.16, .02, .34, .58, -.72, .72), C.red)], 57.12, 0, 0); solids.push(box(56.92, 57.32, -.72, .72, 0, .62));
  paved(SWEPT, 0);

  /* ---------- A sack: fat, with a tied mouth. It lies along z, its mouth to +z, its belly on y 0 ---------- */
  const lying = (rings, sides) => placed(loft(rings, sides), pose(0, SACK.high / 2, 0, 0, [SACK.wide / .62, SACK.long / .96, SACK.high / .38], Math.PI / 2));
  const sackParts = (cloth, k = 1) => [P(lying([[-.47, .05, .04], [-.41, .24, .14], [-.06, .31, .19], [.29, .23, .15], [.39, .07, .065]].map(([y, rx, rz]) => [y, rx * k, rz]), 6), cloth), P(lying([[.38, .06, .055], [.49, .13, .1]], 5), cloth)];
  const CLOTH = ['#f0cf8a', '#fff6e4', '#e2bd7c', '#f8ecd2'];   /* wheat in jute, flour in white linen */
  const blinking = mat.plain.clone(); blinking.color = new THREE.Color('#ff8f7a'); blinking.name = 'mountain sack that should not be there';
  const pool = [];
  function sack() {
    const free = pool.find(o => !o.where); if (free) return free;
    const g = thing(sackParts(CLOTH[pool.length % CLOTH.length], 1 + .06 * (pool.length % 3)), 0, 0, 0, 0, scene, sun), o = { g, body: g.children[0].children[0], sign: 'a', where: null, slot: 0, give: 0, v: 0, y: 0 };
    g.visible = false; pool.push(o); return o;
  }
  const lay = (o, [x, y, z, yaw = o.g.rotation.y]) => { o.g.position.set(x, y, z); o.g.rotation.set(0, yaw, 0); o.y = y; }, show = (o, where, slot, parent = scene) => { o.where = where; o.slot = slot; o.g.visible = !!where; if (o.g.parent !== parent) parent.add(o.g); o.give = o.v = 0; o.g.scale.set(1, 1, 1); };

  /* ---------- The wagon of goods: its load, and the three that lie on top of it ---------- */
  b.add(loft([[RIM - .4, 2.5, 1.02], [RIM - .08, 2.3, .9], [RIM + .02, 1.2, .5]], 8), mat.plain, { at: pose(61, 0, 0), tint: '#cdb894', line: true });
  const onWagon = i => round(SPOTS[i % 3], RIM + Math.floor(i / 3) * SACK.lies, N - SPOTS[i % 3]);

  /* ---------- The pile: a round block of cut stone, two iron rods and the mast of the wire, so that they stand one on the other as on a needle ---------- */
  b.add(loft([[0, .86], [.3, .86], [PILE.foot, .78]], 12), mat.cut, { at: pose(PILE.x, 0, PILE.z), tint: '#f6e6da', line: true }); solids.push(circle(PILE.x, PILE.z, .86, 0, ROD)); shade.box(PILE.x - .7, PILE.x + .7, PILE.z - .7, PILE.z + .7, 0, 1.5);
  const out = OUT, guide = thing([-1, 1].flatMap(s => { const x = s * -out[1] * .58, z = s * out[0] * .58; return [P(bar(x - .035, x + .035, PILE.foot - .05, ROD, z - .035, z + .035, 'y'), IRON[0]), P(placed(loft([[ROD, .07], [ROD + .1, .02]], 6), pose(x, 0, z)), IRON[1], false)]; }), PILE.x, 0, PILE.z, 0, scene, sun);
  guide.name = 'pile yard';
  const pole = [PILE.x + out[0] * .62, PILE.z + out[1] * .62], head = [PILE.x, HEAD, PILE.z], tip = [ARM.x, ARM.y, 0];
  thinly([P(bar(-.07, .07, 0, HEAD + .5, -.07, .07, 'y'), IRON[1]), P(strut([0, HEAD + .32, 0], [-out[0] * .7, HEAD + .1, -out[1] * .7], .08), IRON[0]), P(strut([0, HEAD - .9, 0], [-out[0] * .55, HEAD + .1, -out[1] * .55], .06), IRON[0], false)], pole[0], 0, pole[1]);
  /* The wire: from the head over the pile down to the arm over the opening. It hangs a little. */
  const wire = k => [mix(head[0], tip[0], k), mix(head[1], tip[1], k) - .22 * 4 * k * (1 - k), mix(head[2], tip[2], k)];
  thinly([0, 1, 2, 3].map(i => P(strut(wire(i / 4), wire((i + 1) / 4), .035), C.iron, false)), 0, 0, 0); shade.beam([pole[0], 0, pole[1]], [pole[0], HEAD, pole[1]], .14);
  thinly([P(bar(-.08, .08, 0, ARM.y + .25, -.08, .08, 'y'), IRON[1]), P(bar(-.06, .06, ARM.y - .06, ARM.y + .06, -ARM.z - .25, 0), IRON[1]), P(strut([0, ARM.y - .9, 0], [0, ARM.y, -.9], .06), IRON[0], false)], ARM.x, 0, ARM.z); shade.beam([ARM.x, 0, ARM.z], [ARM.x, ARM.y, ARM.z], .16);
  solids.push(circle(pole[0], pole[1], .12, 0, 3, { cam: false }), circle(ARM.x, ARM.z, .14, 0, 3, { cam: false }));

  /* ---------- The derrick: a mast of wood with two stays, and a jib that goes round with one rope and one hook ---------- */
  put([P(bar(-.15, .15, 0, MAST.tall, -.15, .15, 'y'), WOOD[1]), P(bar(-.55, .55, 0, .18, -.2, .2), WOOD[0]), P(bar(-.2, .2, 0, .18, -.55, .55), WOOD[0]), P(bar(-.19, .19, MAST.jib - .22, MAST.jib - .08, -.19, .19), IRON[0])], MAST.x, 0, MAST.z, .3);
  thinly([[1.35, 1.5], [2.7, 1.5]].map(([a, r]) => P(strut([Math.sin(a) * r, 0, -Math.cos(a) * r], [0, MAST.tall - .5, 0], .09), WOOD[0], false)), MAST.x, 0, MAST.z);
  solids.push(circle(MAST.x, MAST.z, .3, 0, 3)); shade.beam([MAST.x, 0, MAST.z], [MAST.x, MAST.tall, MAST.z], .3);
  const jib = thing([P(strut([0, MAST.jib, .5], [0, MAST.jib, -R - .2], .16), WOOD[1]), P(strut([0, MAST.tall - .1, 0], [0, MAST.jib + .06, -R], .05), C.iron, false), P(placed(loft([[-.07, .13], [.07, .13]], 8), pose(0, MAST.jib - .12, -R, 0, 1, 0, Math.PI / 2)), IRON[0], false)], MAST.x, 0, MAST.z, 0, scene, sun);
  const rope = thing([P(bar(-.018, .018, -1, 0, -.018, .018, 'yY'), C.ink, false)], 0, MAST.jib - .2, -R, 0, jib, sun), hook = thing([P(bar(-.07, .07, 0, .16, -.05, .05), IRON[0], false), P(bar(-.02, .02, -.14, 0, -.02, .02), C.iron, false)], 0, 0, -R, 0, jib, sun);
  const hand = { a: AP, len: 1.4 };   /* where the jib points, and how much rope is out */
  const reach = (o, dt, at_once) => {   /* the hook goes to this sack, or holds it: true when it is there */
    const a = Math.atan2(o.g.position.x - MAST.x, MAST.z - o.g.position.z), len = MAST.jib - .2 - (o.y + SACK.high + .12), turn = Math.atan2(Math.sin(a - hand.a), Math.cos(a - hand.a));
    if (at_once) { hand.a += turn; hand.len = len; return true; }
    hand.a += Math.sign(turn) * Math.min(Math.abs(turn), 4.2 * dt); hand.len = near(hand.len, len, 5 * dt); return Math.abs(turn) < .01 && hand.len === len;
  };

  /* ---------- The wagonette: an iron frame on four wheels, a deck of planks with low sides, a brake to stand at ---------- */
  const cartParts = [
    ...[-1, 1].map(s => P(bar(-CART.long / 2, CART.long / 2, .36, .52, s * .3 - .05, s * .3 + .05), IRON[0])), ...[-1, 1].map(s => P(bar(s * (CART.long / 2 + .02) - .05, s * (CART.long / 2 + .02) + .05, .34, .54, -.6, .6), IRON[1])),
    ...[-1, 1].map(s => P(bar(s * (CART.long / 2 + .16) - .1, s * (CART.long / 2 + .16) + .1, .38, .5, -.09, .09), IRON[0], false)),
    P(bar(-CART.long / 2, CART.long / 2, .52, CART.deck, -CART.wide / 2, CART.wide / 2), '#ffffff', true, 'plank'),
    ...[-1, 1].map(s => P(bar(-CART.long / 2 + .04, CART.long / 2 - .04, CART.deck + .1, CART.deck + .3, s * (CART.wide / 2 - .03) - .03, s * (CART.wide / 2 - .03) + .03), WOOD[1], true, 'plank')),
    ...[-1, 1].flatMap(s => [-1, 0, 1].map(e => P(bar(e * (CART.long / 2 - .08) - .035, e * (CART.long / 2 - .08) + .035, .44, CART.deck + .46, s * (CART.wide / 2 + .02) - .035, s * (CART.wide / 2 + .02) + .035), IRON[1], false))),
    P(bar(CART.long / 2 - .1, CART.long / 2 - .02, CART.deck, CART.deck + .62, -.04, .04), IRON[1], false), P(placed(loft([[-.03, .2], [.03, .2]], 8), pose(CART.long / 2 - .06, CART.deck + .66, 0, 0, 1, 0, Math.PI / 2 - .5)), C.red)
  ];
  const cartG = thing(cartParts, STOPS.gate, 0, 0, 0, scene, sun); cartG.name = 'wagonette';
  const wheel = () => [P(placed(loft([[-.05, CART.wheel], [.05, CART.wheel]], 8), pose(0, 0, 0, 0, 1, Math.PI / 2)), IRON[0], false), ...[0, Math.PI / 2].map(a => P(placed(block(-.04, .04, -CART.wheel + .05, CART.wheel - .05, -.07, .07, { size: 0, skip: 'yY' }), pose(0, 0, 0, 0, 1, 0, a)), IRON[2], false))];
  const axles = [-1, 1].map(s => thing([...[-1, 1].flatMap(z => wheel().map(p => ({ ...p, s: placed(p.s, pose(0, 0, z * GAUGE / 2)) }))), P(bar(-.035, .035, -.035, .035, -GAUGE / 2, GAUGE / 2), C.iron, false)], s * CART.base / 2, CART.wheel + TOP, 0, 0, cartG, sun));
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#4a3a8c', transparent: true, opacity: .42, depthWrite: false, fog: false })); shadow.rotation.x = -Math.PI / 2; shadow.scale.set(CART.long + 1.7, CART.wide, 1); shadow.position.set(.85, .03, 0); shadow.renderOrder = 1; cartG.add(shadow);
  /** Where the n-th sack lies on its deck: four across it, three on top of them, and whatever comes after that on top of those. */
  const inCart = n => n < 4 ? [-.93 + n * .62, CART.deck, 0, n % 2 ? N : 0] : n < 7 ? [-.62 + (n - 4) * .62, CART.deck + .36, 0, n % 2 ? N : 0] : [-.31 + (n - 7) % 2 * .62, CART.deck + .72 + Math.floor((n - 7) / 2) * .36, 0, 0];
  const four = thing([0, 1, 2, 3].flatMap(n => sackParts(CLOTH[(n + 1) % CLOTH.length]).map(p => ({ ...p, s: placed(p.s, pose(...inCart(n).slice(0, 3), inCart(n)[3])) }))), 0, 0, 0, 0, cartG, sun);
  const cart = { at: 'gate', x: STOPS.gate, v: 0, shake: 0, dip: 0, dv: 0, waiting: [], fast: false, rests: true };
  const gateBox = box(GATE.x - .45, STOPS.gate + CART.long / 2 + .05, -GATE.half, GATE.half, 0, 2.6, { barrier: 'gate' }), parked = { gate: gateBox, edge: box(STOPS.edge - 1.2, STOPS.edge + 1.2, -.7, .7, 0, 1.5), over: box(STOPS.over - 1.2, STOPS.over + 1.2, -.7, .7, 0, 1.5) };
  const road = x => { const h = kit.room?.bridge?.height; return x >= 29 || x <= 10 ? 0 : h ? (h(x - .3) + h(x) + h(x + .3)) / 3 : hump(x); };
  function drawCart() {
    const a = road(cart.x - CART.base / 2), c = road(cart.x + CART.base / 2), wob = cart.shake > 0 ? Math.sin(cart.shake * 46) * .012 * Math.min(1, cart.shake * 3) : 0;
    cartG.position.set(cart.x, (a + c) / 2 - cart.dip - TOP * Math.max(0, Math.min(1, 29 - cart.x, cart.x - 10)), 0);   /* off the rails it stands a rail lower */
    cartG.rotation.set(wob * 1.6, 0, -Math.atan2(a - c, CART.base) + wob); for (const ax of axles) ax.rotation.z = -cart.x / CART.wheel; shadow.visible = a + c < .02;
  }
  const park = () => { for (const [name, s] of Object.entries(parked)) solid(s, cart.rests && cart.at === name); }, arrive = ok => { for (const done of cart.waiting.splice(0)) done(ok); };

  /* ---------- The sacks: how many lie where, and the one thing after the other that the derrick does ---------- */
  const heap = [], jobs = []; let onTrain = 3, loaded = 4, blink = false, hint = false, shake = 0, seen = true;
  const cartSpot = n => { const [x, y, z, yaw] = inCart(n); return [cartG.position.x + x, cartG.position.y + y, z, yaw]; };
  /** Everything lies where the numbers say, at once. */
  function arrange(pile = heap.map(o => o.sign)) {
    for (const j of jobs.splice(0)) j.done(true);
    for (const o of pool) show(o, null, 0); heap.length = 0; four.visible = loaded >= 4;
    for (let i = 0; i < onTrain; i++) { const o = sack(); show(o, 'wagon', i); lay(o, onWagon(i)); }
    pile.slice(0, PILE.most).forEach((sign, i) => { const o = sack(); o.sign = sign; show(o, 'pile', i); lay(o, [PILE.x, seat(i), PILE.z, yawOn(i)]); heap.push(o); });
    for (let n = loaded >= 4 ? 4 : 0; n < loaded; n++) { const o = sack(); show(o, 'cart', n, cartG); lay(o, inCart(n)); }
    hand.len = 1.4;
  }
  const last = where => pool.filter(o => o.where === where).sort((p, q) => q.slot - p.slot)[0];
  const thud = (o, at) => { heard('sack', { x: at[0], y: at[1], z: at[2] }); o.v = 1.8; }, spring = (o, dt) => { o.v += (-190 * o.give - 17 * o.v) * dt; o.give = Math.max(-.05, Math.min(.3, o.give + o.v * dt)); if (Math.abs(o.give) + Math.abs(o.v) < .002) o.give = o.v = 0; };
  /** The steps of one sack, each { secs, at(k) → [x, y, z, yaw], held, begin, end }: held, it hangs on the hook. Without at it lies still while the hook comes. */
  function job(o, steps, fast) { return new Promise(done => jobs.push({ o, steps, i: 0, t: 0, fast, done })); }
  const lift = (a, y0, y1, yaw) => ({ secs: .25 + Math.abs(y1 - y0) * .18, held: true, at: k => round(a, mix(y0, y1, smooth(k)), yaw) }), swing = (a0, a1, yaw0, yaw1) => ({ secs: .3 + Math.abs(a1 - a0) * .26, held: true, at: k => round(mix(a0, a1, smooth(k)), CARRY, mix(yaw0, yaw1, k)) });
  const fall = (from, to, yaw, end) => ({ secs: .14 + Math.sqrt(Math.max(0, from[1] - to[1])) * .2, at: k => [mix(from[0], to[0], k), mix(from[1], to[1], k * k), mix(from[2], to[2], k), yaw], end });
  const ride = (k0, k1, yaw) => ({ secs: Math.abs(k1 - k0) * (k1 > k0 ? 1.7 : .9), at: k => { const p = wire(mix(k0, k1, k1 > k0 ? k ** 1.6 : smooth(k))); return [p[0], p[1] - HANG, p[2], yaw]; } });
  const settle = (o, i) => () => { thud(o, [PILE.x, seat(i), PILE.z]); for (const below of heap) if (below !== o && below.where === 'pile') below.v += 1; };
  function down(sign, back, fast) {
    if (heap.length >= PILE.most) { pile.shake(); return null; }
    const i = heap.length, yaw = yawOn(i), top = [PILE.x, DROP, PILE.z]; let o, steps;
    if (back && loaded > 0) {   /* out of the wagonette and up the wire again: nobody does that, so it is quick */
      if (four.visible && !last('cart')) { four.visible = false; for (let n = 0; n < 4; n++) { const s = sack(); show(s, 'cart', n, cartG); lay(s, inCart(n)); } }
      o = last('cart') ?? sack(); const n = --loaded, end = wire(1);
      steps = [{ secs: .2, begin: () => { const p = cartSpot(n); show(o, 'air', 0); lay(o, p); }, at: k => { const p = cartSpot(n); return [mix(p[0], end[0], k), mix(p[1], end[1] - HANG, k), mix(p[2], end[2], k), E]; } }, ride(1, 0, yaw), fall([head[0], head[1] - HANG, head[2]], [PILE.x, seat(i), PILE.z], yaw, null)];
    } else {
      const from = onTrain > 0 ? onWagon(--onTrain) : round(SPOTS[0], RIM - .5, N - SPOTS[0]), a = Math.atan2(from[0] - MAST.x, MAST.z - from[2]); o = (from[1] >= RIM && last('wagon')) || sack();
      steps = [{ begin: () => { show(o, 'air', 0); lay(o, from); heard('hook', { x: from[0], y: from[1], z: from[2] }); } }, lift(a, from[1], CARRY, from[3]), swing(a, AP, from[3], yaw), lift(AP, CARRY, DROP, yaw), fall(top, [PILE.x, seat(i), PILE.z], yaw, null)];
    }
    o.where = 'air'; o.sign = sign; heap.push(o); steps.at(-1).end = () => { show(o, 'pile', i); o.g.visible = seen; lay(o, [PILE.x, seat(i), PILE.z, yaw]); settle(o, i)(); };
    return job(o, steps, fast);
  }
  function up(back, fast) {
    const o = heap.pop(); if (!o) { pile.shake(); return null; }
    const i = heap.length, yaw = yawOn(i); let steps;
    if (back) {   /* back onto the train */
      const n = onTrain++, to = onWagon(n), a = SPOTS[n % 3];
      steps = [{ begin: () => heard('hook', { x: PILE.x, y: seat(i), z: PILE.z }) }, lift(AP, seat(i), CARRY, yaw), swing(AP, a, yaw, to[3]), { ...lift(a, CARRY, to[1], to[3]), end: () => { show(o, 'wagon', n); lay(o, to); } }];
    } else {
      const n = loaded++;
      steps = [{ begin: () => heard('hook', { x: PILE.x, y: seat(i), z: PILE.z }) }, lift(AP, seat(i), HEAD - HANG, yaw), ride(0, 1, E),
        { secs: .3, at: k => { const p = wire(1), q = cartSpot(n); return [mix(p[0], q[0], k), mix(p[1] - HANG, q[1], k * k), mix(p[2], q[2], k), mix(E, q[3], k)]; }, end: () => { show(o, 'cart', n, cartG); lay(o, inCart(n)); thud(o, cartSpot(n)); cart.dv = .5; } }];
    }
    steps[0].begin = (first => () => { o.where = 'air'; first(); })(steps[0].begin);
    return { sign: o.sign, done: job(o, steps, fast) };
  }
  function work(dt) {
    let hooked = false;
    const j = jobs[0];
    if (j) {
      const s = j.steps[j.i], speed = (j.fast ? 4 : 1) * (1 + .8 * (jobs.length - 1)); if (!j.t) s.begin?.();
      j.t += dt * speed; let over;
      if (s.at) { const k = Math.min(1, j.t / s.secs); lay(j.o, s.at(k)); if (s.held) hooked = reach(j.o, dt, true); over = k >= 1; } else { hooked = true; over = reach(j.o, dt * speed) || j.t > 1.4; j.t = Math.max(j.t, 1e-6); }
      if (over) { s.end?.(); j.t = 0; if (++j.i >= j.steps.length) { jobs.shift(); j.done(true); } }
    }
    if (!hooked) hand.len = near(hand.len, 1.4, 3 * dt);
    jib.rotation.y = -hand.a; rope.scale.y = hand.len; hook.position.y = MAST.jib - .2 - hand.len - .16;
  }
  const hurry = () => { for (const j of jobs.splice(0)) { for (let i = j.i; i < j.steps.length; i++) { const s = j.steps[i]; if (i > j.i || !j.t) s.begin?.(); if (s.at) lay(j.o, s.at(1)); s.end?.(); } j.done(true); } for (const o of pool) o.give = o.v = 0; };

  const pile = {
    group: guide, solids: [], get items() { return heap.map(o => o.sign); }, get top() { return heap.at(-1)?.sign ?? null; }, get full() { return heap.length >= PILE.most; },
    push(sign = 'a', { back = false, fast = false } = {}) { return !!down(sign, back, fast); }, pop({ back = false, fast = false } = {}) { return up(back, fast)?.sign ?? null; },
    set(list) { arrange([...list]); return pile; }, blink(yes = true) { blink = !!yes; return pile; }, hint(yes = true) { hint = !!yes; return pile; }, shake() { shake = 1; heard('stuck', pile.where); return pile; },
    show(yes = true) { seen = !!yes; guide.visible = seen; for (const o of heap) o.g.visible = seen && o.where !== null; return pile; }, hurry() { hurry(); return pile; },
    where: { x: PILE.x, y: 3.3, z: PILE.z }, get topAt() { return { x: PILE.x, y: seat(Math.max(0, heap.length - 1)) + SACK.high / 2, z: PILE.z }; }, update() {}
  };
  const glow = halo(PILE.x, 1.6, PILE.z, 3.4);

  /* ---------- The blue board, and its lamp. It leans back, for whoever reads it from above while he walks the drawing ---------- */
  const onBoard = (v, out = 0) => [BOARD.x, BOARD.up + v * Math.cos(BOARD.lean) + out * Math.sin(BOARD.lean), BOARD.z - v * Math.sin(BOARD.lean) + out * Math.cos(BOARD.lean)], top = BOARD.h / 2 + .08;
  put([P(placed(bar(-BOARD.w / 2 - .1, BOARD.w / 2 + .1, -top, top, -.08, -.01), pose(0, BOARD.up, 0, 0, 1, -BOARD.lean)), C.blue), P(placed(loft([[0, .11], [.1, .17], [.24, .17], [.34, .1]], 8), pose(0, onBoard(top)[1], onBoard(top, -.05)[2] - BOARD.z)), C.lampOff)], BOARD.x, 0, BOARD.z);
  thinly([-1, 1].map(s => P(bar(s * (BOARD.w / 2 - .3) - .06, s * (BOARD.w / 2 - .3) + .06, 0, BOARD.up + .2, -.2, -.1, 'y'), IRON[1], false)), BOARD.x, 0, BOARD.z);
  shade.box(BOARD.x - BOARD.w / 2, BOARD.x + BOARD.w / 2, BOARD.z - .3, BOARD.z + .1, BOARD.up - BOARD.h / 2, BOARD.up + BOARD.h / 2); solids.push(box(BOARD.x - BOARD.w / 2 - .15, BOARD.x + BOARD.w / 2 + .15, BOARD.z - .4, BOARD.z + .32, 0, 3.4));
  const write = (text, v, w, h) => { const [x, y, z] = onBoard(v, .012); return kit.game.writing({ at: { x, y, z }, face: 0, tilt: BOARD.lean, w, h, text, ink: C.white }); };
  write('Μπήκαν όλα;', .36, BOARD.w - .4, .74);
  const answer = write('ΝΑΙ', -.42, 2, .66); answer.show(false);
  const lampAt = [BOARD.x, onBoard(top)[1] + .17, onBoard(top, -.05)[2]], lamps = { true: C.glow, false: C.red }, lit = {};
  for (const [k, colour] of Object.entries(lamps)) lit[k] = [bright(loft([[-.17, .1], [-.07, .18], [.07, .18], [.17, .1]], 8), colour, ...lampAt), halo(...lampAt, 2.6, colour)];
  const board = { yard(says = null) { for (const [k, things] of Object.entries(lit)) for (const t of things) t.visible = String(says) === k; answer.show(says !== null); if (says !== null) answer.set(says ? 'ΝΑΙ' : 'ΟΧΙ'); return board; } };

  /* ---------- What a small goods station has besides: a truck for sacks, the scale they are weighed on, two empty barrels ---------- */
  put([...[-1, 1].map(s => P(strut([s * .24, .16, 0], [s * .2, 1.25, .5], .06), WOOD[1])), P(bar(-.3, .3, .1, .14, -.34, .02), IRON[0]), P(bar(-.26, .26, .55, .61, .16, .22), WOOD[0], false), P(bar(-.26, .26, .95, 1.01, .34, .4), WOOD[0], false), ...[-1, 1].map(s => P(placed(loft([[-.03, .16], [.03, .16]], 8), pose(s * .33, .16, .04, 0, 1, 0, Math.PI / 2)), IRON[0]))], 58.72, 0, 7.4, E, 1, { small: true });
  put([P(bar(-.55, .55, 0, .14, -.42, .42), WOOD[0], true, 'plank'), P(bar(-.5, .5, .14, .18, -.38, .38), IRON[0], false), P(bar(-.07, .07, 0, 1.15, -.56, -.44), IRON[1]), P(bar(-.42, .3, 1.15, 1.21, -.53, -.47), IRON[1], false), P(placed(loft([[0, .12], [.04, .12]], 8), pose(-.36, .96, -.5)), C.bronze, false), P(bar(-.365, -.355, 1, 1.15, -.505, -.495), C.ink, false)], 56.6, 0, -3.4, .5, 1, { small: true });
  solids.push(box(56.05, 57.15, -3.95, -2.85, 0, .9, { cam: false })); shade.box(56.1, 57.1, -3.9, -2.9, 0, .5);
  const barrel = [P(loft([[0, .27], [.3, .34], [.62, .34], [.92, .27]], 8), WOOD[1])];
  for (const [x, z] of [[50.2, -6.7], [50.95, -6.5]]) { put(barrel, x, 0, z, x, 1, { small: true }); solids.push(circle(x, z, .34, 0, .92, { cam: false })); } shade.box(50, 51.2, -7, -6.2, 0, .9);

  arrange([]); drawCart(); park();
  const api = {
    pile, board, floors: { hoist: { ...FLOOR, pile: { x: PILE.x, z: PILE.z, y: 0, face: 0 }, post: null, poles: {}, frame: { yaw: N }, see: [{ x: STOPS.gate, z: 0, up: 1.5 }, { x: 59.9, z: .5, up: RIM + .6 }] } },
    sacks: {
      get wagon() { return onTrain; }, get cart() { return loaded; },
      put({ wagon = onTrain, pile: n, cart: c = loaded } = {}) { onTrain = Math.max(0, wagon); loaded = Math.max(0, c); arrange(n === undefined ? undefined : Array(n).fill('a')); return api.sacks; },
      down: ({ fast = false } = {}) => down('a', false, fast) ?? Promise.resolve(false), load: ({ fast = false } = {}) => up(false, fast)?.done ?? Promise.resolve(false)
    },
    cart: {
      get at() { return cart.at; }, get moving() { return !cart.rests; }, get x() { return cart.x; },
      put(where) { if (!(where in STOPS)) return api.cart; hurry(); cart.at = where; cart.x = STOPS[where]; cart.v = cart.shake = cart.dip = cart.dv = 0; cart.rests = true; drawCart(); park(); arrive(false); return api.cart; },
      go(where, { fast = false } = {}) {
        if (!(where in STOPS)) return Promise.resolve(false);
        hurry(); cart.fast = fast; const p = new Promise(done => cart.waiting.push(done));
        if (cart.rests && cart.x !== STOPS[where]) { cart.shake = .7; heard('whistle', { x: cart.x, y: 1, z: 0 }); }
        cart.at = where; cart.rests = false; park(); return p;
      }
    },
    gate: { get shut() { return cart.rests && cart.at === 'gate'; }, solid: gateBox }
  };
  const points = {
    gate: { x: 43.4, y: 0, z: 0, yaw: W }, drawing: { x: FLOOR.x, y: 0, z: 12.4, yaw: N },
    granny: { station: { x: 57.2, y: 0, z: -4.6, yaw: W }, gate: { x: 43.6, y: 0, z: -1.9, yaw: W + .5 }, pile: { x: 54.2, y: 0, z: 2.2, yaw: E - .7 } },
    driver: { platform: { x: 61.4, y: .5, z: -2.5, yaw: .5 }, gate: { x: 42.9, y: 0, z: 2.3, yaw: W - .7 }, pile: { x: 57, y: 0, z: 5.5, yaw: W - .7 } }
  };

  function update(dt, time) {
    work(dt);
    /* the sacks give under what falls on them, and those above go down with them */
    let y = PILE.foot;
    for (const o of heap) if (o.where === 'pile') { spring(o, dt); o.g.scale.set(1 + o.give * .5, 1 - o.give, 1 + o.give * .3); o.g.position.y = y; y += SACK.lies * (1 - o.give); }
    for (const o of pool) if (o.where === 'cart' && (o.give || o.v)) { spring(o, dt); o.g.scale.set(1, 1 - o.give, 1); }
    const red = blink && time % .5 < .25; for (const o of pool) { const m = red && o.where === 'pile' ? blinking : mat.plain; if (o.body.material !== m) o.body.material = m; }
    shake = Math.max(0, shake - dt * 1.8); guide.rotation.z = Math.sin(shake * 24) * .03 * shake; glow.visible = hint && seen; if (hint) glow.scale.setScalar(3 + .5 * Math.sin(time * 5));
    /* the wagonette: it shakes before it goes, is slow to start and slow uphill, and brakes before it stands */
    cart.dv += (-140 * cart.dip - 14 * cart.dv) * dt; cart.dip += cart.dv * dt;
    if (!cart.rests) {
      const step = dt * (cart.fast ? 4 : 1);
      if (cart.shake > 0) { cart.shake -= step; if (cart.shake <= 0) heard('roll', { x: cart.x, y: .4, z: 0 }); }
      else {
        const to = STOPS[cart.at], d = to - cart.x, steep = Math.abs(road(cart.x - .8) - road(cart.x + .8)) / 1.6, most = Math.min(steep > .1 ? 1.9 : 3.4, Math.sqrt(2 * 1.1 * Math.abs(d)) + .12);
        cart.v = near(cart.v, Math.sign(d) * most, 1.5 * step); cart.x += cart.v * step;
        if (Math.abs(to - cart.x) < .02 || (to - cart.x) * d < 0) { cart.x = to; cart.v = 0; cart.rests = true; cart.dv = .3; park(); heard('rest', { x: cart.x, y: .4, z: 0 }); arrive(true); }
      }
      drawCart();
    } else if (cart.dip || cart.dv) { if (Math.abs(cart.dip) + Math.abs(cart.dv) < .001) cart.dip = cart.dv = 0; drawCart(); }
  }
  return { api, points, update };
}

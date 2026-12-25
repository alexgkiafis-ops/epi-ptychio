/* The yard of the station (contract of the Mountain, chapters 1 and 3): the dry stone wall with its one opening, the sacks that come off the train onto a pile and go from the pile into the
   wagonette, the wagonette all the way to the foot of the cliff, the swept ground of the drawing and the blue board. A stack, seen before anybody calls it so: the derrick has one hook,
   and its hook reaches only the sack on top. Nothing here plays a sound or says a word: kit.heard('whistle' | 'roll' | 'rest' | 'sack' | 'hook' | 'stuck', { x, y, z }).

     createYard(kit) → { api, points, update(dt, time, who) }, hung into the room by room.js
     room.pile      the stack, for createStacker(…, { pile: room.pile }): push(sign, { back }) pop({ back }) set(list) items top full blink(yes) shake() hint(yes) show(yes) hurry() where topAt
                    update() group solids, as land/pile.js has them. It holds four sacks. items is right as soon as a call is over. What one sees follows: the derrick does one thing after the
                    other, quicker the more is waiting, and hurry() puts everything where it belongs at once. still: nothing is on its way.  await rest(): until then
                    push: THE SACK COMES OFF THE TRAIN BY THIS CALL (so the flow calls either the machine or sacks.down(), never both for one sack). It is lifted off the wagon, swung over, let
                          down between the two rods, and falls the last bit: the ones below give. back: it comes up the wire again, out of the wagonette
                    pop:  the hook lifts the top one and hangs it on the wire, it runs down over the road and drops into the wagonette. back: it is swung back onto the train
                    set:  there are seven sacks. What the pile gets comes from the train, or if that is empty out of the wagonette, and what it loses goes into the wagonette once the train is empty
     room.sacks     put({ wagon, pile, cart })   so many lie there, at once (what is left out stays). At first 3, 0, 4       .wagon .cart   how many, as they will be when all is at rest
                    await down({ fast })  = pile.push('a') and wait until it lies → false if the pile is full        await load({ fast })  = pile.pop() and wait → false if there was none
     room.cart      at   'gate' | 'edge' | 'over': where it stands, or is going       put(where)   at once, and whoever waits for a go() gets false       moving  x
                    await go(where, { fast })   it whistles, shakes, rolls, and has come to rest: true. Called again on the way it only goes somewhere else. Sacks in the air are put down first.
                    Over the bridge it asks room.bridge.height(x): its wheels turn and it tips with the slope. As long as a stone is missing there it goes no further than the edge: false
     room.gate      { shut }   barrier 'gate' fills the opening as long as the wagonette stands in it. Wall and piers: barrier 'wall'. At 'edge' and 'over' the wagonette is solid, on the way it is not
     room.board.yard(null | true | false)   «Μπήκαν όλα;»: nothing, ΝΑΙ in green, ΟΧΙ in red, the two lamps of every machine of this country
     room.floors.hoist   { x, z, y, discs, pile, post: null, poles, frame, see }   the board stands where the post would: give the stacker post: null, and see: it wants the wagon and the
                    wagonette in its picture too
     points         gate  drawing  granny { station, gate, pile }  driver { platform, gate, pile }

   DECIDED HERE
     The picture of the stack machine decides where things stand. It looks north and steeply down: the goal is written over its upper left corner, the word and the stack hang over the middle of its
     upper edge, whoever speaks takes the lower edge. So the drawing lies close under the rails (z 4.6), left of it the board, right of it the pile with nothing before it, over it on the left the
     wagonette and on the right the wagon with its sacks. The derrick stands behind the pile, and when it has nothing to do its jib waits over the wire, out of the picture.
     The opening is 2.3 m wide (z −1.15 to 1.15) and the wagonette 1.9 m: it fills it, and one walks through when it has gone.
     Bridge and yard were both given x 40 to 46, z −8 to −4. The wall goes round it: z −7.6 from the platform to x 46.6, south to z −3.6, west to the opening. So the ground of Δέσπω has a wall at its back.
     The wagon of goods is that of plain/train.js, and one does not see into it from the ground. So boards lie across its walls, and on them the three sacks. They belong to the wagon and go with it.
     The wagonette waits at x 32.6, a little before the edge, so that one can stand in front of it, and ends at x .2, before the buffer of the land.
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

const W = -Math.PI / 2, E = Math.PI / 2, N = Math.PI, TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, near = (v, to, step) => Math.abs(to - v) <= step ? to : v + Math.sign(to - v) * step;
/* ---------- Measures ---------- */
const TALL = 1.6, GATE = { x: 40.35, half: 1.15 }, RUNS = [[[60, -7.62], [46.62, -7.62], [46.62, -3.62], [40.35, -3.62], [40.35, -2.05]], [[40.35, 2.05], [40.35, 19.62], [59.62, 19.62], [59.62, 1.62]]];
const STOPS = { gate: 40.9, edge: 32.6, over: .2 }, CART = { long: 3, wide: 1.9, wheel: .31, base: 1.5, deck: .84 };
const MAST = { x: 56.4, z: 1.7, tall: 5.6, jib: 5 }, R = 3.4, SPOTS = [.9, 1.13, 1.36], RIM = 2.36, CARRY = 3.2;   /* R: so far out hangs the hook. RIM: the boards on the wagon, above the rails of the train */
const round = (a, y, yaw = 0) => [MAST.x + R * Math.sin(a), y, MAST.z - R * Math.cos(a), yaw];   /* a point under the hook: a is the angle of the jib, 0 north, clockwise seen from above */
const TIP = [41.2, 2.95, 0], HIGH = 4.4, HANG = .74, HOME = Math.atan2(TIP[0] - MAST.x, MAST.z - TIP[2]) + TAU, K0 = R / Math.hypot(TIP[0] - MAST.x, TIP[2] - MAST.z), REST = .45;   /* the wire from the mast to the beam over the opening. Over it the jib waits */
const wire = k => [mix(MAST.x, TIP[0], k), mix(HIGH, TIP[1], k) - .3 * 4 * k * (1 - k), mix(MAST.z, TIP[2], k)];
const AP = 2.994, PILE = { x: round(AP)[0], z: round(AP)[2], foot: .42, rod: 2.45, most: 4 }, SACK = { long: 1.1, wide: .76, high: .46, lies: .42 }, DROP = .55;
const FLOOR = { x: 49.25, z: 4.6, y: 0, discs: [[46, 4.6], [52.5, 4.6]] }, SWEPT = [43.6, 54.8, 2.35, 10.3], BOARD = { x: 42.25, z: 4.3, up: 1.66, w: 2.35, h: 2.1, lean: .6 };
const seat = i => PILE.foot + i * SACK.lies, yawOn = i => i % 2 ? 3 * E + .1 : E - .08;   /* they lie from rod to rod, a mouth to the left, a mouth to the right */
/** Dry stone as it is laid without mortar. The picture is 3.2 m long and 2.4 m high. Below, 1.6 m of the wall: stones a hand to two hands high and no two alike, half of them the violet rock that
    was in the way, the others cream offcuts of the saw, dark where one looks into the wall. Every stone has light on its upper edge, shade under it and a corner knocked off. Above, the
    slabs that lie across the top, as one sees them from above. */
const WIDE = 3.2, HIGHER = 2.4;
function dryStone() {
  const rnd = dice(23), GAP = '#4b3766', KINDS = [[C.rock, '#a084c2', C.rockDark], ['#a084c2', C.rockLight, '#7d62a0'], [C.rockLight, '#cdb7e2', '#9478b4'], ['#cdb1a8', '#e2cfc0', '#b9a0a8'], ['#e2cfc0', '#f3e4d6', '#cdb1a8'], [C.rose, '#f3d0c2', '#c9948a']], ROWS = [9, 10, 8, 11, 9, 8, 9], SLABS = [[37, 1], [26, 3], [36, 2], [29, 0]];
  return paint(128, 96, [GAP, ...KINDS.flat()], (g, w) => {
    g.fillStyle = GAP; g.fillRect(0, 0, w, 96);
    let x = 0; for (const [l, k] of SLABS) {
      const [body, light, dark] = KINDS[k]; g.fillStyle = body; g.fillRect(x + 1, 0, l - 2, 32); g.fillStyle = light; g.fillRect(x + 1, 0, 1, 32); g.fillRect(x + 3 + rnd() * 8, 3, 8 + rnd() * 9, 2); g.fillRect(x + 5 + rnd() * 9, 20, 6 + rnd() * 8, 1);
      g.fillStyle = dark; g.fillRect(x + l - 2, 0, 1, 32); g.fillRect(x + 4 + rnd() * 10, 11, 6 + rnd() * 10, 1); g.fillRect(x + 6 + rnd() * 12, 26, 5 + rnd() * 6, 2); g.fillStyle = GAP; g.fillRect(x + 1, 0, 2, 2); g.fillRect(x + l - 4, 29, 3, 3); x += l;
    }
    const stone = (x, y, l, h) => {
      const k = rnd(), [body, light, dark] = KINDS[k < .3 ? 0 : k < .48 ? 1 : k < .6 ? 2 : k < .78 ? 3 : k < .95 ? 4 : 5], chip = rnd() < .5;
      for (const at of [x, x + w]) { g.fillStyle = body; g.fillRect(at + 1, y + 1, l - 1, h - 1); g.fillStyle = light; g.fillRect(at + 2, y + 1, l - 3, 1); g.fillStyle = dark; g.fillRect(at + 1, y + h - 1, l - 2, 1); g.fillStyle = GAP; g.fillRect(chip ? at + 1 : at + l - 1, y + 1, 1, 1); g.fillRect(chip ? at + l - 1 : at + 1, y + h - 1, 1, 1); }
    };
    let y = 32;
    for (const h of ROWS) { for (let x = -Math.floor(rnd() * 8); x < w - 5;) { const l = Math.min(9 + Math.floor(rnd() * 14), w - x); stone(x, y, l, h); x += l; } y += h; }
  }, { grain: 4 });
}

export function createYard(kit) {
  const { scene, mat, M, b, shade, put, thinly, thing, paved, solids, solid, halo, heard } = kit, IRON = M.IRON, WOOD = M.WOOD, GAUGE = 2 * (kit.TRACK?.half ?? .45), TOP = kit.TRACK?.top ?? .07, rim = (kit.TRAIN?.rail ?? .36) + RIM;
  const dry = flat(texture(dryStone())); dry.name = 'mountain dry stone';
  const STONE = [C.rock, '#a084c2', C.rockLight, '#cdb1a8', '#9478b4', '#e2cfc0'], rnd = dice(41), sun = false;   /* sun: the light things of the yard are made in */
  const quad = (tri, a, b, c, d) => { tri(a, b, c); tri(a, c, d); };

  /* ---------- The wall: a body that leans in, slabs across its top, a loose stone here and there, great blocks at corners, ends and at the opening ---------- */
  /** A point of a wall from a to c: k of the way, so high, w metres to its side. u, v: where that is on the picture, in metres. */
  const course = ([ax, az], [cx, cz]) => { const l = Math.hypot(cx - ax, cz - az), nx = -(cz - az) / l, nz = (cx - ax) / l; return { l, dx: nz, dz: -nx, at: (k, y, w, u, v) => [mix(ax, cx, k) + nx * w, y, mix(az, cz, k) + nz * w, (u + k * l) / WIDE, v / HIGHER] }; };
  const body = ({ at }, h, foot, top, u) => shape(tri => { for (const s of [1, -1]) { const q = [at(0, 0, s * foot, u, 0), at(1, 0, s * foot, u, 0), at(1, h, s * top, u, h), at(0, h, s * top, u, h)]; if (s < 0) q.reverse(); quad(tri, ...q); } }, { flat: true });
  const slabs = ({ at }, y0, y1, w, off, u) => shape(tri => {
    const v = 1.66, p = (k, y, s, t) => at(k, y, off + s * w, u, t), up = v + y1 - y0;
    quad(tri, p(0, y1, 1, v), p(1, y1, 1, v), p(1, y1, -1, 2.36), p(0, y1, -1, 2.36)); quad(tri, p(0, y0, 1, v), p(1, y0, 1, v), p(1, y1, 1, up), p(0, y1, 1, up)); quad(tri, p(1, y0, -1, v), p(0, y0, -1, v), p(0, y1, -1, up), p(1, y1, -1, up));
    quad(tri, p(1, y0, 1, v), p(1, y0, -1, v), p(1, y1, -1, up), p(1, y1, 1, up)); quad(tri, p(0, y0, -1, v), p(0, y0, 1, v), p(0, y1, 1, up), p(0, y1, -1, up));
  }, { flat: true });
  /** One rough stone, l × t × w: none of its corners is square. */
  const rough = (l, t, w) => {
    const ring = (y, k) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, c]) => [a * l / 2 * k * (.86 + .28 * rnd()), y && y + (rnd() - .5) * t * .4, c * w / 2 * k * (.86 + .28 * rnd())]), A = ring(0, 1), B = ring(t, .86), uv = (p, u, v) => [...p, u, v];
    return shape(tri => { for (let i = 0; i < 4; i++) quad(tri, uv(A[i], 0, 0), uv(A[(i + 1) % 4], 1, 0), uv(B[(i + 1) % 4], 1, 1), uv(B[i], 0, 1)); quad(tri, uv(B[0], 0, 0), uv(B[1], 1, 0), uv(B[2], 1, 1), uv(B[3], 0, 1)); }, { flat: true });
  };
  const loose = (x, y, z, l, t, w, turn, more) => b.add(rough(l, t, w), mat.block, { at: pose(x, y, z, turn), tint: STONE[Math.floor(rnd() * STONE.length)], line: true, ...more });
  const cutBlock = (x0, x1, y0, y1, w, x, z, turn, tint) => b.add(block(x0, x1, y0, y1, -w, w, { size: 0, skip: 'y' }), mat.block, { at: pose(x, 0, z, turn), tint, line: true });
  const quoin = (x, z, w, h, turn = 0, tint = '#ffffff') => { cutBlock(-w / 2, w / 2, 0, h * .56, w / 2, x, z, turn, tint); cutBlock(-w * .45, w * .45, h * .56, h, w * .44, x, z, turn + .07, '#f6dfd2'); };
  /** A wall for the feet up to where nobody jumps, for the lens only as high as it is. */
  const bars = (x0, x1, z0, z1, h) => solids.push(box(x0, x1, z0, z1, 0, h, { barrier: 'wall' }), box(x0, x1, z0, z1, h, 3.4, { barrier: 'wall', cam: false, air: true }));
  let gone = 0;
  for (const run of RUNS) for (let i = 0; i + 1 < run.length; i++) {
    const [a, c] = [run[i], run[i + 1]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(l / 2.4)), on = k => [mix(a[0], c[0], k / n), mix(a[1], c[1], k / n)];
    for (let k = 0; k < n; k++) {   /* a hundred years: no two pieces are as high, and where it has sunk somebody has laid a stone more */
      const p = course(on(k), on(k + 1)), h = TALL - .3 + .1 * rnd(), thick = .15 + .07 * rnd();
      b.add(body(p, h, .4 + .04 * rnd(), .29, gone), dry); b.add(slabs(p, h, h + thick, .34 + .03 * rnd(), (rnd() - .5) * .07, gone), dry, { line: true });
      if (k % 3 === 1) { const [x, , z] = p.at(.2 + .6 * rnd(), 0, 0, 0, 0); loose(x, h + thick - .02, z, .62 + .3 * rnd(), .17 + .1 * rnd(), .5, Math.atan2(-p.dz, p.dx) + (rnd() - .5) * .5); }
      gone += p.l;
    }
    const x0 = Math.min(a[0], c[0]) - .4, x1 = Math.max(a[0], c[0]) + .4, z0 = Math.min(a[1], c[1]) - .4, z1 = Math.max(a[1], c[1]) + .4;
    bars(x0, x1, z0, z1, TALL + .1); shade.box(x0 + .1, x1 - .1, z0 + .1, z1 - .1, 0, TALL);
    if (i) quoin(a[0], a[1], 1, TALL + .12, .04 * i);
  }
  quoin(59.62, 1.62, 1.05, TALL + .2, .03, '#f6dfd2'); quoin(59.9, -7.62, 1, TALL + .15);
  /* The opening: two blocks on each side that no goat and no wagonette moves, and a rough slab that has lain on them since. */
  for (const s of [-1, 1]) {
    const z = s * (GATE.half + .62);
    cutBlock(-.7, .7, 0, 1.06, .62, GATE.x, z, .03 * s, '#f1d2c4'); cutBlock(-.6, .6, 1.06, 1.9, .54, GATE.x + .04 * s, z + .03 * s, -.06 * s); b.add(rough(1.5, .24, 1.34), mat.block, { at: pose(GATE.x, 1.89, z, .05), tint: C.rockLight, line: true });
    bars(GATE.x - .7, GATE.x + .7, z - .62, z + .62, 2.1); shade.box(GATE.x - .62, GATE.x + .62, z - .56, z + .56, 0, 2.1);
  }
  /* What has fallen off it lies at its foot. */
  for (const [x, z, l, turn] of [[41.6, 13.3, .74, .5], [41.4, 14.1, .46, 2], [47.5, 18.7, .6, 1.1], [58.7, 13.4, .7, .3]]) loose(x, 0, z, l, l * .5, l * .8, turn, { small: true });

  /* ---------- Where the rails of the wagonette end in the yard (the rails are the land's: TRACK), and the ground that is kept swept for the drawing ---------- */
  put([P(bar(-.1, .12, 0, .62, -.62, -.42, 'y'), WOOD[0]), P(bar(-.1, .12, 0, .62, .42, .62, 'y'), WOOD[0]), P(bar(-.16, .02, .34, .58, -.72, .72), C.red)], 57.12, 0, 0); solids.push(box(56.92, 57.32, -.72, .72, 0, .62));
  paved(SWEPT, 0);

  /* ---------- A sack: fat, with a tied mouth and the stripe of the mill round its belly. It lies along z, its mouth to +z, its belly on y 0 ---------- */
  const SIDES = 6, RINGS = [[-.5, .1, .08], [-.42, .27, .15], [-.13, .335, .2], [.11, .335, .2], [.33, .22, .15], [.405, .08, .07], [.44, .08, .07], [.52, .14, .11]], piece = (s, from, to) => ({ pos: s.pos.slice(from * 9, to * 9), uv: s.uv.slice(from * 6, to * 6), nor: s.nor.slice(from * 9, to * 9), soft: s.soft.slice(from * 9, to * 9) });
  const CLOTH = [['#e6bd74', '#b5523a'], ['#fff6e4', '#4470b4'], ['#dcb066', '#b5523a'], ['#f6ead2', '#4470b4']];   /* wheat in jute, flour in white linen */
  const sackParts = ([cloth, stripe], k = 1) => {
    const s = placed(loft(RINGS.map(([y, rx, rz]) => [y, rx * k, rz]), SIDES), pose(0, SACK.high / 2, 0, 0, [SACK.wide / .67, SACK.long / 1.02, SACK.high / .4], Math.PI / 2)), band = 2 * SIDES, all = s.pos.length / 9;
    return [[0, 2, cloth], [2, 3, stripe], [3, 5, cloth], [5, 6, '#7a4a34'], [6, all / band, cloth]].map(([from, to, tint]) => P(piece(s, from * band, to * band), tint));
  };
  const blinking = mat.plain.clone(); blinking.color = new THREE.Color('#ff8f7a'); blinking.name = 'mountain sack that should not be there';
  const pool = [];
  function sack() {
    const free = pool.find(o => !o.where); if (free) return free;
    const g = thing(sackParts(CLOTH[pool.length % CLOTH.length], 1 + .05 * (pool.length % 3)), 0, 0, 0, 0, scene, sun), o = { g, body: g.children[0].children[0], sign: 'a', where: null, slot: 0, give: 0, v: 0, y: 0 };
    g.rotation.order = 'YXZ'; g.visible = false; pool.push(o); return o;
  }
  const lay = (o, [x, y, z, yaw = o.g.rotation.y], sway = 0) => { o.g.position.set(x, y, z); o.g.rotation.set(sway, yaw, 0); o.y = y; }, show = (o, where, slot, parent = scene) => { o.where = where; o.slot = slot; o.g.visible = !!where; if (o.g.parent !== parent) parent.add(o.g); o.give = o.v = 0; o.g.scale.set(1, 1, 1); };

  /* ---------- The wagon of goods: boards from wall to wall of it, and on them the three that are still to come down. The boards are its own: they go away with it ---------- */
  const boards = thing([P(bar(-1.06, 1.06, -.08, 0, -1.42, 1.42), '#ffffff', true, 'plank')], 59.5, rim, 0, 0, scene, sun); boards.name = 'boards on the wagon';
  const onWagon = i => round(SPOTS[i % 3], rim + Math.floor(i / 3) * SACK.lies, N - SPOTS[i % 3] + (i % 2 ? N : 0));

  /* ---------- The pile: a block of cut stone and two iron rods, so that they lie one on the other as on a needle ---------- */
  put([P(bar(-1, 1, 0, .24, -.72, .72, 'y'), '#f1d8cc', true, 'block'), P(bar(-.88, .88, .24, PILE.foot, -.6, .6, 'y'), '#fff1e4', true, 'block')], PILE.x, 0, PILE.z); solids.push(box(PILE.x - 1, PILE.x + 1, PILE.z - .72, PILE.z + .72, 0, PILE.rod, { cam: false })); shade.box(PILE.x - .9, PILE.x + .9, PILE.z - .6, PILE.z + .6, 0, 1);
  const guide = thing([-1, 1].flatMap(s => [P(bar(s * .69 - .04, s * .69 + .04, PILE.foot - .02, PILE.rod, -.04, .04, 'y'), IRON[0]), P(placed(loft([[PILE.rod, .1], [PILE.rod + .08, .1], [PILE.rod + .16, .03]], 6), pose(s * .69)), C.red, false)]), PILE.x, 0, PILE.z, 0, scene, sun);
  guide.name = 'pile yard';

  /* ---------- The derrick: a mast on a cross of beams, a jib with a stone at its short end, one rope and one hook. From its mast a wire runs down to the beam over the opening ---------- */
  const foot = [0, 1, 2, 3].map(i => i * E + E / 2);
  put([P(bar(-1.05, 1.05, 0, .2, -.15, .15), WOOD[0]), P(bar(-.15, .15, 0, .2, -1.05, 1.05), WOOD[0])], MAST.x, 0, MAST.z, E / 2);
  thinly([P(bar(-.16, .16, .1, MAST.tall, -.16, .16, 'y'), WOOD[1]), ...foot.map(a => P(strut([Math.sin(a) * .86, .16, Math.cos(a) * .86], [Math.sin(a) * .1, 1.3, Math.cos(a) * .1], .12), WOOD[0])), ...[HIGH, MAST.jib - .17].map(y => P(bar(-.2, .2, y - .06, y + .06, -.2, .2), IRON[0])), P(placed(loft([[0, .22], [.2, .02]], 4), pose(0, MAST.tall)), IRON[0])], MAST.x, 0, MAST.z);
  thinly([P(placed(loft([[-.24, .13], [.24, .13]], 8), pose(.3, 1.62, 0, 0, 1, E)), C.rope), P(bar(.17, .42, 1.46, 1.78, -.3, -.24), IRON[1]), P(bar(.17, .42, 1.46, 1.78, .24, .3), IRON[1]), P(bar(.28, .32, 1.6, 1.98, .36, .4), IRON[0], false)], MAST.x, 0, MAST.z, N);   /* the winch */
  solids.push(circle(MAST.x, MAST.z, .8, 0, 1, { cam: false }), circle(MAST.x, MAST.z, .3, 1, 3, { cam: false })); shade.beam([MAST.x, 0, MAST.z], [MAST.x, MAST.tall, MAST.z], .32); shade.round(MAST.x, MAST.z, .8, 0, .3);
  const jib = thing([P(bar(-.1, .1, MAST.jib - .11, MAST.jib + .11, -R - .3, 1.15), WOOD[1]), P(strut([0, MAST.tall - .08, 0], [0, MAST.jib + .1, -R + .3], .05), C.iron, false), P(strut([0, MAST.tall - .08, 0], [0, MAST.jib + .1, .95], .05), C.iron, false),
    P(bar(-.27, .27, MAST.jib - .72, MAST.jib - .13, .68, 1.2), '#e2cfc0'), P(placed(loft([[-.06, .14], [.06, .14]], 8), pose(0, MAST.jib - .15, -R, 0, 1, 0, Math.PI / 2)), IRON[0], false)], MAST.x, 0, MAST.z, 0, scene, sun); jib.name = 'jib';
  const LOW = MAST.jib - .2, rope = thing([P(bar(-.02, .02, -1, 0, -.02, .02, 'yY'), C.ink, false)], 0, LOW, -R, 0, jib, sun), hook = thing([P(bar(-.08, .08, 0, .18, -.06, .06), C.red), P(bar(-.025, .025, -.12, 0, -.025, .025), C.iron, false)], 0, 0, -R, 0, jib, sun);
  thinly([0, 1, 2, 3].map(i => P(strut(wire(i / 4), wire((i + 1) / 4), .035), C.iron, false)), 0, 0, 0);
  thinly([...[-1, 1].flatMap(s => [P(bar(-.09, .09, 0, TIP[1] + .3, s * 1.36 - .09, s * 1.36 + .09, 'y'), WOOD[1]), P(strut([0, TIP[1] - .5, s * 1.36], [0, TIP[1] + .1, s * .76], .1), WOOD[0], false)]), P(bar(-.11, .11, TIP[1] + .06, TIP[1] + .28, -1.8, 1.8), WOOD[1]), P(bar(-.04, .04, TIP[1] - .04, TIP[1] + .06, -.04, .04), C.iron, false)], TIP[0], 0, TIP[2]);
  for (const s of [-1, 1]) solids.push(circle(TIP[0], TIP[2] + s * 1.36, .13, 0, 3, { cam: false })); shade.beam([TIP[0], TIP[1] + .17, -1.8], [TIP[0], TIP[1] + .17, 1.8], .22).beam([TIP[0], 0, -1.36], [TIP[0], TIP[1], -1.36], .18).beam([TIP[0], 0, 1.36], [TIP[0], TIP[1], 1.36], .18);
  /* What runs down the wire with the sack, and comes back up for the next one. */
  const runner = thing([P(placed(loft([[-.04, .13], [.04, .13]], 8), pose(0, .08, 0, 0, 1, Math.PI / 2)), IRON[0]), P(bar(-.03, .03, -.3, .1, .04, .07), C.iron, false)], 0, 0, 0, Math.atan2(-(TIP[2] - MAST.z), TIP[0] - MAST.x), scene, sun), run = { k: K0, busy: false };
  runner.name = 'runner';

  const arm = { a: HOME, len: REST, home: null, t: 0 }, held = o => ({ a: Math.atan2(o.g.position.x - MAST.x, MAST.z - o.g.position.z), len: LOW - (o.y + SACK.high + .12) });
  /** The jib goes there by itself: the hook up, round, and the hook down. A heavy thing is slow to start and slow to stop. */
  function travel({ a, len }) {
    const a0 = arm.a, l0 = arm.len, turn = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)), up = Math.min(l0, len, .7), swings = Math.abs(turn) > .02;
    return { secs: .2 + Math.abs(turn) * .3 + (l0 - up + len - up) * .16, at(k) { arm.a = a0 + turn * smooth((k - .12) / .7); arm.len = !swings ? mix(l0, len, smooth(k)) : k < .3 ? mix(l0, up, smooth(k / .3)) : k > .7 ? mix(up, len, smooth((k - .7) / .3)) : up; } };
  }

  /* ---------- The wagonette: an iron frame on four wheels, a deck of planks between low sides, a red wheel for its brake ---------- */
  const HL = CART.long / 2, HW = CART.wide / 2, cartParts = [
    ...[-1, 1].map(s => P(bar(-HL, HL, .54, .74, s * .3 - .06, s * .3 + .06), IRON[0], false)), ...[-1, 1].map(s => P(bar(s * HL - .08, s * HL + .08, .46, .78, -HW, HW), WOOD[0])), ...[-1, 1].map(s => P(bar(s * (HL + .17) - .1, s * (HL + .17) + .1, .54, .7, -.13, .13), IRON[0])),
    P(bar(-HL, HL, .74, CART.deck, -HW, HW), '#ffffff', true, 'plank'), ...[-1, 1].map(s => P(bar(-HL + .02, HL - .02, CART.deck + .06, CART.deck + .38, s * (HW - .04) - .04, s * (HW - .04) + .04), '#ffffff', true, 'plank')), ...[-1, 1].map(s => P(bar(s * (HL - .04) - .04, s * (HL - .04) + .04, CART.deck + .06, CART.deck + .38, -HW + .08, HW - .08), '#ffffff', true, 'plank')),
    ...[-1, 1].flatMap(s => [-1, 0, 1].map(e => P(bar(e * (HL - .1) - .045, e * (HL - .1) + .045, .6, CART.deck + .46, s * (HW + .03) - .03, s * (HW + .03) + .03), IRON[1], false))),
    P(bar(HL + .06, HL + .14, .7, 1.62, -.62, -.54), IRON[1], false), P(placed(loft([[0, .25], [.05, .25]], 8), pose(HL + .1, 1.6, -.58)), C.red)
  ];
  const cartG = thing(cartParts, STOPS.gate, 0, 0, 0, scene, sun); cartG.name = 'wagonette';
  const wheel = z => [P(placed(loft([[-.05, CART.wheel], [.05, CART.wheel]], 10), pose(0, 0, z, 0, 1, Math.PI / 2)), IRON[0], false), ...[0, Math.PI / 2].map(a => P(placed(block(-.045, .045, -CART.wheel + .05, CART.wheel - .05, -.07, .07, { size: 0, skip: 'yY' }), pose(0, 0, z, 0, 1, 0, a)), IRON[2], false))];
  const axles = [-1, 1].map(s => thing([...[-1, 1].flatMap(z => wheel(z * GAUGE / 2)), P(bar(-.04, .04, -.04, .04, -GAUGE / 2, GAUGE / 2), C.iron, false)], s * CART.base / 2, CART.wheel + TOP, 0, 0, cartG, sun));
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#4a3a8c', transparent: true, opacity: .42, depthWrite: false, fog: false })); shadow.rotation.x = -Math.PI / 2; shadow.scale.set(CART.long + 1.6, CART.wide, 1); shadow.position.set(.8, .03, 0); shadow.renderOrder = 1; cartG.add(shadow);
  /** Where the n-th sack lies on its deck: four along it, two and two, three across them, and whatever comes after that on top of those. */
  const inCart = n => n < 4 ? [n % 2 ? .57 : -.57, CART.deck, n < 2 ? -.42 : .42, n % 2 ? E : 3 * E] : [((n - 4) % 3 - 1) * .74, CART.deck + SACK.lies * Math.floor((n - 1) / 3), 0, n % 2 ? N : 0];
  const four = thing([0, 1, 2, 3].flatMap(n => sackParts(CLOTH[(n + 1) % CLOTH.length]).map(p => ({ ...p, s: placed(p.s, pose(...inCart(n))) }))), 0, 0, 0, 0, cartG, sun);
  const cart = { at: 'gate', x: STOPS.gate, v: 0, shake: 0, dip: 0, dv: 0, waiting: [], fast: false, rests: true };
  const gateBox = box(GATE.x - .5, STOPS.gate + HL + .3, -GATE.half, GATE.half, 0, 2.6, { barrier: 'gate' }), parked = { gate: gateBox, edge: box(STOPS.edge - HL - .2, STOPS.edge + HL + .2, -HW, HW, 0, 1.7), over: box(STOPS.over - HL - .2, STOPS.over + HL + .2, -HW, HW, 0, 1.7) };
  /** How high the road is under a wheel: the mean of a tread's width before it and behind it, so that it rolls up the treads and does not jump. carries: no stone is missing on the way. */
  const tread = x => x >= 29 || x <= 10 ? 0 : kit.room?.bridge?.height?.(x) ?? 0, road = x => { if (x > 29.7 || x < 9.3) return 0; let sum = 0; for (let i = 0; i < 12; i++) sum += tread(x + (i - 5.5) * .104); return sum / 12; };
  const carries = () => { const h = kit.room?.bridge?.height; for (let x = 10.3; h && x < 29; x += .6) if (h(x) === null) return false; return true; };
  function drawCart() {
    const a = road(cart.x - CART.base / 2), c = road(cart.x + CART.base / 2), wob = cart.shake > 0 ? Math.sin(cart.shake * 46) * .012 * Math.min(1, cart.shake * 3) : 0;
    cartG.position.set(cart.x, (a + c) / 2 - cart.dip - TOP * Math.max(0, Math.min(1, 29 - cart.x, cart.x - 10)), 0);   /* off the rails it stands a rail lower */
    cartG.rotation.set(wob * 1.6, 0, -Math.atan2(a - c, CART.base) + wob); for (const ax of axles) ax.rotation.z = -cart.x / CART.wheel; shadow.visible = a + c < .02;
  }
  const park = () => { for (const [name, s] of Object.entries(parked)) solid(s, cart.rests && cart.at === name); }, arrive = ok => { for (const done of cart.waiting.splice(0)) done(ok); };

  /* ---------- The sacks: how many lie where, and the one thing after the other that the derrick does ---------- */
  const heap = [], jobs = [], still = []; let onTrain = 3, loaded = 4, blink = false, hint = false, shake = 0, seen = true, hushed = false;
  const tell = (what, [x, y, z]) => { if (!hushed) heard(what, { x, y, z }); };
  const cartSpot = n => { const [x, y, z, yaw] = inCart(n); return [cartG.position.x + x, cartG.position.y + y, z, yaw]; }, turned = (yaw, to) => to + TAU * Math.round((yaw - to) / TAU);   /* turned: the same way as `to`, the short way round from yaw */
  const home = () => { Object.assign(arm, { a: HOME, len: REST, home: null }); Object.assign(run, { k: K0, busy: false }); };
  /** Everything lies where the numbers say, at once. */
  function arrange(pile = heap.map(o => o.sign)) {
    const over = jobs.splice(0);
    for (const o of pool) show(o, null, 0); heap.length = 0; four.visible = loaded >= 4; home();
    for (let i = 0; i < onTrain; i++) { const o = sack(); show(o, 'wagon', i); lay(o, onWagon(i)); }
    pile.slice(0, PILE.most).forEach((sign, i) => { const o = sack(); o.sign = sign; show(o, 'pile', i); o.g.visible = seen; lay(o, [PILE.x, seat(i), PILE.z, yawOn(i)]); heap.push(o); });
    for (let n = loaded >= 4 ? 4 : 0; n < loaded; n++) { const o = sack(); show(o, 'cart', n, cartG); lay(o, inCart(n)); }
    for (const j of over) j.done(true);
  }
  const last = where => pool.filter(o => o.where === where).sort((p, q) => q.slot - p.slot)[0];
  const spring = (o, dt) => { o.v += (-190 * o.give - 17 * o.v) * dt; o.give = Math.max(-.05, Math.min(.3, o.give + o.v * dt)); if (Math.abs(o.give) + Math.abs(o.v) < .002) o.give = o.v = 0; };
  /* The steps of one sack, each { secs, at(k) → [x, y, z, yaw], held, ride, begin, end }. held: it hangs on the hook. ride: it hangs on the wire, k of the way. come: it lies still while the hook goes to it. */
  const come = { come: true }, job = (o, steps, fast) => new Promise(done => jobs.push({ o, steps, i: 0, t: 0, on: false, path: null, fast, done }));
  const lift = (a, y0, y1, yaw) => ({ secs: .3 + Math.abs(y1 - y0) * .2, held: true, at: k => round(a, mix(y0, y1, smooth(k)), yaw) }), swing = (a0, a1, y, yaw0, yaw1) => ({ secs: .35 + Math.abs(a1 - a0) * .3, held: true, at: k => round(mix(a0, a1, smooth(k)), y, mix(yaw0, yaw1, smooth(k))) });
  const fall = (from, to, end) => ({ secs: .1 + Math.sqrt(Math.max(0, from[1] - to[1]) / 5), at: k => [mix(from[0], to[0], k), mix(from[1], to[1], k * k), mix(from[2], to[2], k), mix(from[3], to[3], k)], end });
  const UNDER = wire(K0)[1] - HANG, under = (k, yaw) => { const p = wire(k); return [p[0], p[1] - HANG, p[2], yaw]; }, ride = (k0, k1, yaw0, yaw1) => { const along = k => mix(k0, k1, k1 > k0 ? smooth(k) * .3 + k ** 1.5 * .7 : smooth(k)); return { secs: k1 > k0 ? 1.9 : .9, ride: along, at: k => under(along(k), mix(yaw0, yaw1, smooth(k))) }; };
  const landed = (o, i, yaw) => () => { show(o, 'pile', i); o.g.visible = seen; const at = [PILE.x, seat(i), PILE.z, yaw]; lay(o, at); tell('sack', at); o.v = 1.9; for (const below of heap) if (below !== o && below.where === 'pile') below.v += 1.1; };
  const down = (i, yaw) => [lift(AP, CARRY, seat(i) + DROP, yaw), fall([PILE.x, seat(i) + DROP, PILE.z, yaw], [PILE.x, seat(i), PILE.z, yaw])];
  const single = () => { if (four.visible && !last('cart')) { four.visible = false; for (let n = 0; n < 4; n++) { const s = sack(); show(s, 'cart', n, cartG); lay(s, inCart(n)); } } };   /* the four that were one thing */
  function push(sign, back, fast) {
    if (heap.length >= PILE.most) { pile.shake(); return null; }
    const i = heap.length, yaw = yawOn(i); let o, steps;
    if (back && loaded > 0) {   /* out of the wagonette and up the wire again: nobody does that, so it is quick */
      single(); const n = --loaded; o = last('cart') ?? sack(); const way = turned(inCart(n)[3], yaw), was = yaw + inCart(n)[3] - way;
      steps = [{ secs: .3, begin: () => { show(o, 'air', 0); lay(o, cartSpot(n)); }, at: k => { const p = cartSpot(n), q = under(1); return [mix(p[0], q[0], k), mix(p[1], q[1], smooth(k)), mix(p[2], q[2], k), was]; } }, ride(1, K0, was, yaw), come, swing(HOME, AP, UNDER, yaw, yaw), lift(AP, UNDER, CARRY, yaw), ...down(i, yaw)];
    } else {
      const from = onTrain > 0 ? onWagon(--onTrain) : round(SPOTS[1], rim - 1, N - SPOTS[1]), a = Math.atan2(from[0] - MAST.x, MAST.z - from[2]), was = turned(from[3], yaw) === yaw ? from[3] : from[3] + yaw - turned(from[3], yaw); o = (from[1] >= rim && last('wagon')) || sack();
      steps = [{ ...come, begin: () => { show(o, 'air', 0); lay(o, from); } }, { ...lift(a, from[1], CARRY, was), begin: () => tell('hook', from) }, swing(a, AP, CARRY, was, yaw), ...down(i, yaw)];
    }
    o.where = 'air'; o.sign = sign; heap.push(o); steps.at(-1).end = landed(o, i, yaw);
    return job(o, steps, fast);
  }
  function pop(back, fast) {
    const o = heap.pop(); if (!o) { pile.shake(); return null; }
    const i = heap.length, yaw = yawOn(i), on = [PILE.x, seat(i), PILE.z]; let steps;
    if (back) {   /* back onto the train */
      const n = onTrain++, to = onWagon(n), a = SPOTS[n % 3];
      steps = [{ ...come }, { ...lift(AP, seat(i), CARRY, yaw), begin: () => tell('hook', on) }, swing(AP, a, CARRY, yaw, turned(yaw, to[3])), { ...lift(a, CARRY, to[1], to[3]), end: () => { show(o, 'wagon', n); lay(o, to); } }];
    } else {
      const n = loaded++, way = turned(yaw, inCart(n)[3]);
      steps = [{ ...come }, { ...lift(AP, seat(i), UNDER, yaw), begin: () => tell('hook', on) }, swing(AP, HOME, UNDER, yaw, yaw), ride(K0, 1, yaw, way),
        { secs: .42, at: k => { const p = under(1), q = cart.at === 'gate' ? cartSpot(n) : p; return [mix(p[0], q[0], k), mix(p[1], q[1], k * k), mix(p[2], q[2], k), way]; }, end: () => { show(o, 'cart', n, cartG); lay(o, inCart(n)); tell('sack', cartSpot(n)); o.v = 1.9; cart.dv = .6; } }];
    }
    const { begin } = steps[0]; steps[0].begin = () => { o.where = 'air'; begin?.(); };
    return { sign: o.sign, done: job(o, steps, fast) };
  }
  function work(dt, time) {
    const j = jobs[0]; run.busy = false;
    if (j) {
      const s = j.steps[j.i];
      if (!j.on) { j.on = true; j.t = 0; s.begin?.(); j.path = s.come ? travel(held(j.o)) : null; arm.home = null; }
      j.t += dt * (j.fast ? 4 : 1) * (1 + .8 * (jobs.length - 1)); const k = Math.min(1, j.t / (j.path ?? s).secs);
      if (j.path) j.path.at(k); else { lay(j.o, s.at(k), s.held || s.ride ? .07 * Math.sin(time * 5) : 0); if (s.held) Object.assign(arm, held(j.o)); if (s.ride) { run.k = s.ride(k); run.busy = true; } }
      if (k >= 1) { j.on = false; if (++j.i >= j.steps.length) jobs.shift(); s.end?.(); if (!j.steps[j.i]) j.done(true); }
    } else if (arm.home || Math.abs(Math.sin((arm.a - HOME) / 2)) + Math.abs(arm.len - REST) > .001) {   /* nothing to do: the jib goes back over the wire, out of the way of whoever looks */
      if (!arm.home) { arm.home = travel({ a: HOME, len: REST }); arm.t = 0; }
      arm.t += dt; arm.home.at(Math.min(1, arm.t / arm.home.secs)); if (arm.t >= arm.home.secs) arm.home = null;
    }
    if (!run.busy) run.k = near(run.k, K0, dt * .9);
    jib.rotation.y = -arm.a; rope.scale.y = arm.len; hook.position.y = LOW - arm.len - .18; runner.position.set(...wire(run.k));
    if (!jobs.length && still.length) for (const done of still.splice(0)) done(true);
  }
  function hurry() {
    if (!jobs.length) return;
    hushed = true; const over = jobs.splice(0);
    for (const j of over) for (let i = j.i; i < j.steps.length; i++) { const s = j.steps[i]; if (i > j.i || !j.on) s.begin?.(); if (s.at) lay(j.o, s.at(1)); s.end?.(); }
    hushed = false; for (const o of pool) o.give = o.v = 0; home(); tell('sack', [PILE.x, PILE.foot, PILE.z]); for (const j of over) j.done(true);
  }

  const pile = {
    group: guide, solids: [], get items() { return heap.map(o => o.sign); }, get top() { return heap.at(-1)?.sign ?? null; }, get full() { return heap.length >= PILE.most; }, get still() { return !jobs.length; },
    push(sign = 'a', { back = false, fast = false } = {}) { return !!push(sign, back, fast); }, pop({ back = false, fast = false } = {}) { return pop(back, fast)?.sign ?? null; }, rest: () => jobs.length ? new Promise(done => still.push(done)) : Promise.resolve(true),
    set(list) {   /* no sack comes from nowhere: what is too few comes from the train, or else out of the wagonette, and what is too many goes back there */
      const all = [...list].slice(0, PILE.most); let n = all.length - heap.length;
      while (n > 0) { n--; if (onTrain > 0) onTrain--; else if (loaded > 0) loaded--; } while (n < 0) { n++; if (onTrain > 0 || loaded >= 7) onTrain++; else loaded++; }
      arrange(all); return pile;
    },
    blink(yes = true) { blink = !!yes; return pile; }, hint(yes = true) { hint = !!yes; return pile; }, shake() { shake = 1; tell('stuck', [PILE.x, 1.4, PILE.z]); return pile; },
    show(yes = true) { seen = !!yes; guide.visible = seen; for (const o of heap) o.g.visible = seen && o.where !== null; return pile; }, hurry() { hurry(); return pile; },
    where: { x: PILE.x, y: PILE.rod + .45, z: PILE.z }, get topAt() { return { x: PILE.x, y: seat(Math.max(0, heap.length - 1)) + SACK.high / 2, z: PILE.z }; }, update() {}
  };
  const glow = halo(PILE.x, 1.3, PILE.z, 3.6);

  /* ---------- The blue board. It leans back, for whoever reads it from above while he walks the drawing. Its two lamps are those of every machine: ΝΑΙ green, ΟΧΙ red ---------- */
  const onBoard = (u, v, out = 0) => [BOARD.x + u, BOARD.up + v * Math.cos(BOARD.lean) + out * Math.sin(BOARD.lean), BOARD.z - v * Math.sin(BOARD.lean) + out * Math.cos(BOARD.lean)], leaning = (s, tint, m) => P(placed(s, pose(BOARD.x, BOARD.up, BOARD.z, 0, 1, -BOARD.lean)), tint, true, m), bw = BOARD.w / 2, bh = BOARD.h / 2;
  thinly([leaning(bar(-bw - .07, bw + .07, -bh - .07, bh + .07, -.09, -.01), C.blue), ...[-1, 1].map(s => leaning(bar(-bw - .02, bw + .02, s * .62 - .09, s * .62 + .09, -.18, -.09), WOOD[1])),
    ...[-1, 1].flatMap(s => { const x = s * (bw - .22), back = onBoard(x, bh - .1, -.24), front = onBoard(x, -bh + .22, -.24); return [P(strut([x + BOARD.x, 0, back[2]], back, .15), WOOD[0]), P(strut([x + BOARD.x, 0, front[2]], front, .15), WOOD[0]), P(strut([x + BOARD.x, .34, back[2]], [x + BOARD.x, .34, front[2]], .1), WOOD[1], false)]; })], 0, 0, 0);
  shade.box(BOARD.x - bw, BOARD.x + bw, BOARD.z - .5, BOARD.z + .5, .7, 2.4); solids.push(box(BOARD.x - bw - .1, BOARD.x + bw + .1, onBoard(0, bh)[2] - .3, onBoard(0, -bh)[2] + .1, 0, 3.4, { cam: false }));
  const LAMP = [['ΝΑΙ', '#24402f', '#8dff9a', '#6f9c7c'], ['ΟΧΙ', '#4b2230', '#ff7a5c', '#a8707a']], says = lit => p => {
    p.box(.07, .07, BOARD.w - .14, BOARD.h - .14, { line: .035, ink: C.white }); p.text('Μπήκαν', bw, .47, { size: .68, ink: C.white, wide: BOARD.w - .3 }); p.text('όλα;', bw, 1.04, { size: .68, ink: C.white });
    LAMP.forEach(([word, off, on, dull], i) => { const x = .16 + i * (bw - .1), w = bw - .22, y = 1.42, h = .52; p.box(x, y, w, h, { line: .03, ink: '#1c1208', fill: lit === i ? on : off }); p.text(word, x + w / 2, y + h / 2, { size: .5, ink: lit === i ? '#1c1208' : dull }); });
  };
  const [bx, by, bz] = onBoard(0, 0, 0), face = kit.game.writing({ at: { x: bx, y: by, z: bz }, face: 0, tilt: BOARD.lean, w: BOARD.w, h: BOARD.h, ground: '#2d5aa0', draw: says(null) }), lights = LAMP.map(([, , on], i) => halo(...onBoard((i ? 1 : -1) * (bw / 2 + .02), -bh + .42, .12), 2.3, on));
  const board = { says: null, yard(yes = null) { const lit = yes === null || yes === undefined ? null : yes ? 0 : 1; if (lit !== board.says) { board.says = lit; face.draw(says(lit)); lights.forEach((l, i) => { l.visible = i === lit; }); } return board; } };

  /* ---------- What a small goods station has besides: a truck for sacks against the wall, the scale they are weighed on, two empty barrels ---------- */
  put([...[-1, 1].map(s => P(strut([s * .24, .16, 0], [s * .2, 1.25, .5], .06), WOOD[1])), P(bar(-.3, .3, .1, .14, -.34, .02), IRON[0]), P(bar(-.26, .26, .55, .61, .16, .22), WOOD[0], false), P(bar(-.26, .26, .95, 1.01, .34, .4), WOOD[0], false), ...[-1, 1].map(s => P(placed(loft([[-.03, .16], [.03, .16]], 8), pose(s * .33, .16, .04, 0, 1, 0, Math.PI / 2)), IRON[0]))], 58.72, 0, 9.2, E, 1, { small: true });
  put([P(bar(-.55, .55, 0, .12, -.5, .5), IRON[0]), P(bar(-.47, .47, .12, .15, -.42, .42), '#ffffff', false, 'plank'), P(bar(-.12, .12, 0, 1.3, -.62, -.44), IRON[1]), P(placed(loft([[-.07, .33], [.07, .33]], 10), pose(0, 1.56, -.53, 0, 1, Math.PI / 2)), C.white), P(bar(-.02, .02, 1.56, 1.82, -.46, -.45), C.red, false)], 58.5, 0, 11.1, W, 1, { small: true });
  solids.push(box(57.95, 59.2, 10.5, 11.7, 0, 1.6, { cam: false })); shade.box(58.1, 59, 10.6, 11.6, 0, .3).box(58.9, 59.1, 10.8, 11.4, .3, 1.8);
  const barrel = [P(loft([[0, .27], [.3, .34], [.62, .34], [.92, .27]], 8), WOOD[1])];
  for (const [x, z] of [[50.2, -6.7], [50.95, -6.5]]) { put(barrel, x, 0, z, x, 1, { small: true }); solids.push(circle(x, z, .34, 0, .92, { cam: false })); } shade.box(50, 51.2, -7, -6.2, 0, .9);

  arrange([]); drawCart(); park();
  const api = {
    pile, board, floors: { hoist: { ...FLOOR, pile: { x: PILE.x, z: PILE.z, y: 0, face: 0 }, post: null, poles: {}, frame: { yaw: N }, see: [{ x: STOPS.gate, z: 0, up: 1.8 }, { x: 60.2, z: .4, up: rim + .5 }] } },
    sacks: {
      get wagon() { return onTrain; }, get cart() { return loaded; },
      put({ wagon = onTrain, pile: n, cart: c = loaded } = {}) { onTrain = Math.max(0, wagon); loaded = Math.max(0, c); arrange(n === undefined ? undefined : Array(Math.max(0, n)).fill('a')); return api.sacks; },
      down: ({ fast = false } = {}) => push('a', false, fast) ?? Promise.resolve(false), load: ({ fast = false } = {}) => pop(false, fast)?.done ?? Promise.resolve(false)
    },
    cart: {
      get at() { return cart.at; }, get moving() { return !cart.rests; }, get x() { return cart.x; },
      put(where) { if (!(where in STOPS)) return api.cart; hurry(); cart.at = where; cart.x = STOPS[where]; cart.v = cart.shake = cart.dip = cart.dv = 0; cart.rests = true; drawCart(); park(); arrive(false); return api.cart; },
      go(where, { fast = false } = {}) {
        if (!(where in STOPS)) return Promise.resolve(false);
        if (where === 'over' && cart.x > 10 && !carries()) return api.cart.go('edge', { fast }).then(() => false);
        hurry(); cart.fast = fast; const p = new Promise(done => cart.waiting.push(done));
        if (cart.rests && cart.x !== STOPS[where]) { cart.shake = .7; heard('whistle', { x: cart.x, y: 1, z: 0 }); }
        cart.at = where; cart.rests = false; park(); return p;
      }
    },
    gate: { get shut() { return cart.rests && cart.at === 'gate'; }, solid: gateBox }
  };
  const points = {
    gate: { x: 43.6, y: 0, z: 0, yaw: W }, drawing: { x: FLOOR.x, y: 0, z: 11.3, yaw: N },
    granny: { station: { x: 57.2, y: 0, z: -4.6, yaw: W }, gate: { x: 44, y: 0, z: -2.5, yaw: W + .5 }, pile: { x: 54.9, y: 0, z: 1, yaw: W + .8 } },
    driver: { platform: { x: 61.4, y: .5, z: -2.5, yaw: .5 }, gate: { x: 42.9, y: 0, z: 2.4, yaw: E + .6 }, pile: { x: 57.6, y: 0, z: 8, yaw: W - .3 } }
  };

  function update(dt, time) {
    if (boards.parent === scene) kit.room?.train?.cars?.[3]?.attach(boards);
    work(dt, time);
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

/* The deck of the cable car (the contract of 25/12/2026, chapters 0, 1 and 3): planks on the second cliff, y 24. An endless rope runs from the great wheel on its tower, level over the
   deck, under the pylon beyond the west edge and up to the wheel of the upper station. What hangs on it is a word: weights (b, black iron) and cabins (a, red and cream, for two), and each
   carries its letter on top, all in one line under the rope. From its shelf a thing rolls on the flat cart to place 1, and the rope lets down a hook for it. The others go one place on,
   west, towards the plateau. The rope is as high over a cabin's floor as everywhere in the country (CABLE.hang, 6.6 m), so a thing hangs on a long line and stands on its shelf without one.
   The wheel lies flat on a tower of four legs, and the shaft under it ends in a capstan: that is the «crank» Μήτσος walked round, and he sits beside it. The ladder stands at place 3 and
   nowhere else. A row that does not balance pulls the rope down where there is too much of it, a good metre, so that a cabin stands on the planks there, and the wheel creaks and holds. Nothing here plays a sound or says a word: kit.heard(what, at).

   Seen from the south it is one picture (room.rope.frame), from top to bottom: the two lamps with their names, the rope, the row from left (far) to right (place 1), the three numbers on the
   planks, the stack machine (floors.cargo), the ladder machine (floors.stairs) and beside it the leaning board of the ladder. On the right the two shelves: he hangs from points.stand,
   between them, with a handle on either side and the lever in front of him.

     createDeck(kit) → { api, points, update }        room.js lays api into room and points into room.points
     room.rope.row                  the word that hangs there, 'bbbaaa': the first letter is the farthest away, the last one hangs at place 1. It is this at once, the picture follows
     room.rope.busy                 something is on its way
     room.rope.put(row)             at once, and down here again if the row had left. Whatever was on its way is there, and every promise of it is kept
     await room.rope.hang('a' | 'b', { now, fast })   from its shelf to place 1, the others one place on. → false and nothing happens if MOST (8) hang there already, or the row has left
     await room.rope.off({ now, fast })               the last one goes back to its shelf, the others come one place back. → false if nothing hangs, or the row has left
     room.rope.at(n)                the n-th place from the end, 1 … 8: { x, y, z }, the middle of what hangs there
     room.rope.balances             what the rope shows: as many cabins as weights, and all weights first. (What is said about it is check.js's.)
     await room.rope.leave(k, { now, secs = 20, fast })   the whole row goes up the rope: 0 as it hangs, 1 when the cabin of the ladder stands at the upper station (−108.6, y 46).
                                    Back with leave(0) or put(). What comes to the upper wheel is taken off there. room.rope.gone: where it is now, 0 … 1
     room.rope.seat  seat2          { x, y, z, yaw, look }: the two places on the bench of the cabin at the ladder, they look back east. look: the yaw for his camera, a little to the
                                    south, because uphill, right behind him, hang the weights. They go with it, in every frame, and are always the same objects
     room.rope.floor                { x, y, z }: the middle of its floor now, for somebody who stands
     room.rope.door(open)           the small gate on top of the ladder, which is the door of the cabin that hangs there. It opens only while a cabin hangs still at place 3 and
                                    the rope is level, and shuts by itself when the row moves. Shut: barrier 'cabin'
     room.rope.vehicle()            a cabin with its line, floor at y 0, looking along +z: for ride('cable', { vehicle }) of land/ride.js. room.rope.away(yes): ours is hidden meanwhile
     room.rope.frame                { from, at, across } for game.frame(): the one picture, for the screen as it is now (wide, a phone on its side, a phone held upright). Ask again when it turns
     room.lamp('balance' | 'stairs', on)   the two lamps over the rope, «ΙΣΟΡΡΟΠΕΙ» and «ΣΚΑΛΑ», and their names light up with them
     room.bell()                    the bell in the cabin at the ladder swings
     room.rule                      { x, y, z, face, tilt, w, h } for game.writing(): the blue board of the ladder, low and leaning like a desk, at the near edge of its drawing. Over it
                                    one sees the three places
     room.floors.cargo  .stairs     where the two drawings lie: { x, z, y, r, discs: [[x, z]…] from west to east, pile, post }, both read looking north. r belongs to it: larger ones would
                                    lie on each other. post: null, neither has one: what the machine says is the lamp with its name, which is painted beside each drawing too
     points   stand  shelfA shelfB (the handles beside him)  unhook (the lever before him)  mitsos (he sits: y is his crate, on: 'sit', foot)  crank  rule  ladder  bell
              bench (Ελευθερία sits, y the planks, the seat .47 higher)  bookWhich  places (the numbers)  lampDark  up (where the rope leaves)  granny { deck, rule, ladder }
     what kit.heard is told   'cart' 'hook' (it hangs) 'unhook' 'creak' (the wheel, whenever the row has moved and does not balance) 'taut' (when it does again) 'gate' 'bell' 'start' 'arrive'
     solid with a name   'crank' the capstan · 'cabin' the gate of the ladder
   Exported for whoever builds beside it: PLACE(n), STEP, MOST, BENCH. In Node, with the real pigeon: test/mountain-deck.test.js.

   Decided here: the wheel lies flat and the returning strand runs 2.6 m north of the row (z −2.6), as the wheel of the upper station lies. The row is level over the whole deck, the
   pylon that holds the rope down stands at x −77 on the bare ground, place 8 hangs beyond the planks. The rope goes straight from there to the upper wheel, not along the bow of
   land/ride.js. The shelves stand so far south that they hide none of the numbers. The south of the east edge is free: there one looks back over the whole quarry. */
import * as THREE from 'three';
import { box, circle } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { C, LIT, LONG, SHADE, levelAt, tones } from './look.js';

const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = t => t * t * (3 - 2 * t);
export const MOST = 8, STEP = 2.6, X1 = -58.4;
/** Where the n-th place from the end is, along the rope: 1 is the one beside the wheel. */
export const PLACE = n => X1 - (n - 1) * STEP;
export const BENCH = { x: -66.4, z: 2.6, long: 1.9, yaw: Math.PI / 2 };
/* Metres over the planks: a cabin's floor (three steps), and how low a weight hangs, so that all letters stand in one line. HOME: where the cart waits between the shelves, so far south that
   the shelves hide none of the three numbers. PLATE: the letter on top of each thing, over the foot of it, as wide as high */
const FLOOR = .6, SAG = 1.2, WHEEL = { x: -54.6, z: -1.3, r: 1.3 }, BACK = -2.6, HOME = 8, CART = .45, LADDER = { w: 1, z0: .9, tread: .4 }, CAB = { x: 1, z: .85, door: .4, tall: 2.3 }, PLATE = { a: 2.55, b: 1.4, size: .96 }, IRON_LOW = FLOOR + PLATE.a - PLATE.b;
/** As low as each can come over the planks: where the rope hangs that deep a cabin stands on them. */
const LEAST = { a: .15, b: .4 };
const SHELF = { a: { x: X1 + 2.33, stock: [X1 + 4.6], w: 2.1 }, b: { x: X1 - 1.75, stock: [X1 - 2.95], w: 1.1 } };
/** What throws the shadow of each: half as wide as it is, and from how low to how high over its foot. */
const SHADOW = { a: { half: CAB.x, low: -.14, high: CAB.tall + .2 }, b: { half: .5, low: 0, high: 1.14 } };
/** The two letters as strips of paint, [x0, x1, y0, y1] in metres from the middle of their plate. */
const LETTER = { a: [[-.2, .16, .18, .3], [.13, .25, -.3, .2], [-.19, .13, -.05, .06], [-.25, -.13, -.21, -.02], [-.19, .13, -.3, -.19]], b: [[-.24, -.12, -.35, .35], [-.12, .16, .02, .14], [.12, .24, -.27, .06], [-.12, .16, -.35, -.23]] };

export function createDeck(kit) {
  const { game, scene, world, solids, hide, mat, T, M, b, shade, put, thinly, thing, fence, glide, solid, halo, bright, word, Y2: Y, Y3, DECK: D, CABLE, STAIRS2 } = kit, { P, bar, strut } = M;
  const HANG = CABLE.hang, ROPE = Y + FLOOR + HANG, BEND = CABLE.a[0], TOP = CABLE.b[0], X3 = PLACE(3), heard = kit.heard;
  const IRON = tones(C.rust, .7, 1, 1.22), WOOD = tones(C.wood, .68, 1, 1.16), BLACK = tones('#3a3040', .72, 1, 1.5), CREAM = '#fbe7c8', DARK = '#a82a26';

  /* ---------- The way of a cabin's floor: level from the wheel to the pylon, then straight up to the upper station. s: metres along it from place 1 ---------- */
  const way = (() => {
    const p = [[WHEEL.x, Y + FLOOR], [BEND, Y + FLOOR], [TOP, Y3]], far = [0, WHEEL.x - BEND, WHEEL.x - BEND + Math.hypot(BEND - TOP, Y3 - Y - FLOOR)], off = WHEEL.x - X1;
    return { length: far[2] - off, slope: (Y3 - Y - FLOOR) / (BEND - TOP), at(s) { const d = Math.max(0, s + off), i = d < far[1] ? 0 : 1, t = (d - far[i]) / (far[i + 1] - far[i]); return { x: lerp(p[i][0], p[i + 1][0], t), y: lerp(p[i][1], p[i + 1][1], t) }; } };
  })();
  const RIDE = way.length - 2 * STEP;   /* how far the cabin of the ladder goes */

  /* ---------- The planks, their rails, and the way in from the stairs ---------- */
  b.add(block(D.x0, D.x1, Y - .15, Y, D.z0, D.z1, { size: 2, skip: 'y' }), mat.plank, { tint: '#f1e2d6', line: true, light: 'sun' }); solids.push(box(D.x0, D.x1, D.z0, D.z1, Y - .3, Y, { surface: 'wood' }));
  for (const z of [D.z0 + .14, D.z1 - .14]) b.add(bar(D.x0, D.x1, Y, Y + .07, z - .14, z + .14, 'y'), mat.plain, { tint: WOOD[0], light: 'sun' });
  for (const x of [D.x0 + .14, D.x1 - .14]) b.add(bar(x - .14, x + .14, Y, Y + .07, D.z0 + .28, D.z1 - .28, 'y'), mat.plain, { tint: WOOD[0], light: 'sun' });
  fence(D.x0, D.z0, D.x1, D.z0, Y); fence(D.x0, D.z1, D.x1, D.z1, Y); fence(D.x0, D.z0, D.x0, BACK - 1.15, Y); fence(D.x0, 1.15, D.x0, D.z1, Y);
  fence(D.x1, D.z0, D.x1, -1.5, Y); fence(D.x1, 1.5, D.x1, STAIRS2.z0, Y); fence(D.x1, STAIRS2.z1, D.x1, D.z1, Y);
  /* where the row leaves the planks: a beam that the feet do not pass and the things hang over */
  b.add(bar(D.x0 - .08, D.x0 + .2, Y, Y + .3, BACK - 1.15, 1.15, 'y'), mat.plain, { tint: WOOD[0], line: true, light: 'sun' }); solids.push(box(D.x0 - .1, D.x0 + .2, BACK - 1.15, 1.15, Y, Y + 1.3, hide));

  /* ---------- The tower of the great wheel: four legs that lean together, and the bearing on top ---------- */
  const TW = { half: 2, top: .55, tall: ROPE - Y - .75 }, legAt = h => TW.half - (TW.half - TW.top) * h / TW.tall;
  { const { x, z } = WHEEL, parts = [], ring = h => { const k = legAt(h); for (const [a, c, e, f] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) parts.push(P(strut([a * k, h, c * k], [e * k, h, f * k], .2), WOOD[0], false)); };
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { parts.push(P(strut([a * TW.half, 0, c * TW.half], [a * TW.top, TW.tall, c * TW.top], .32), WOOD[1])); parts.push(P(bar(a * TW.half - .3, a * TW.half + .3, 0, .16, c * TW.half - .3, c * TW.half + .3, 'y'), IRON[0], false)); solids.push(circle(x + a * (TW.half - .1), z + c * (TW.half - .1), .26, Y, Y + 2.4, hide)); }
    ring(3.3); ring(TW.tall - .12);
    for (const s of [-1, 1]) { const k = legAt(3.3); parts.push(P(strut([-k, 3.3, s * k], [legAt(TW.tall - .2), TW.tall - .2, s * legAt(TW.tall - .2)], .14), WOOD[0], false), P(strut([s * k, 3.3, -k], [s * legAt(TW.tall - .2), TW.tall - .2, legAt(TW.tall - .2)], .14), WOOD[0], false)); }
    parts.push(P(bar(-TW.top - .25, TW.top + .25, TW.tall, TW.tall + .22, -TW.top - .25, TW.top + .25), IRON[1]));
    put(parts, x, Y, z); shade.box(x - 1.2, x + 1.2, z - 1.2, z + 1.2, Y, Y + TW.tall); }
  /* The crate on which Μήτσος sits, beside the capstan that he cannot turn any more */
  const CRATE = { x: WHEEL.x - 1.3, z: WHEEL.z + 2.8, r: .31, tall: .47 };
  { const { x, z, r, tall } = CRATE; put([P(block(-r, r, .06, tall - .06, -r, r, { size: 1, skip: 'yY' }), WOOD[2], false, 'plank'), P(bar(-r - .03, r + .03, tall - .06, tall, -r - .03, r + .03), WOOD[2]), P(bar(-r - .03, r + .03, 0, .06, -r - .03, r + .03, 'y'), WOOD[0], false)], x, Y, z, .35); solids.push(circle(x, z, r, Y, Y + tall, hide)); shade.box(x - r, x + r, z - r, z + r, Y, Y + tall); }
  /* The reel with the spare rope, in the corner behind the wheel: far from the word, whose background stays empty */
  { const x = -53.7, z = -8.4, r = 1.05, turn = .35, side = (at, parts) => parts.map(p => ({ ...p, s: placed(p.s, pose(at, r, 0, 0, 1, 0, Math.PI / 2)) })), disc = [P(loft([[-.07, r], [.07, r]], 12), WOOD[1]), P(loft([[-.12, .3], [.12, .3]], 6), IRON[1], false)];
    put([...side(-.62, disc), ...side(.62, disc), ...side(0, [P(loft([[-.55, .68], [.55, .68]], 12), C.rope, false)]), ...[-1, 1].map(s => P(bar(-.8, .8, 0, .2, s * .62 - .12, s * .62 + .12, 'y'), WOOD[0], false))], x, Y, z, turn);
    solids.push(circle(x, z, 1.05, Y, Y + 2 * r)); shade.box(x - .75, x + .75, z - .8, z + .8, Y, Y + 1.9); }

  /* ---------- The wheel, its shaft and the capstan: one thing that turns ---------- */
  const flatRing = (r0, r1, y0, y1, n) => shape(tri => { for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, v = (r, t, y) => [Math.sin(t) * r, y, Math.cos(t) * r, 0, 0];
    tri(v(r1, a, y0), v(r1, c, y0), v(r1, c, y1)); tri(v(r1, a, y0), v(r1, c, y1), v(r1, a, y1)); tri(v(r0, c, y0), v(r0, a, y0), v(r0, a, y1)); tri(v(r0, c, y0), v(r0, a, y1), v(r0, c, y1));
    tri(v(r0, a, y1), v(r1, a, y1), v(r1, c, y1)); tri(v(r0, a, y1), v(r1, c, y1), v(r0, c, y1)); tri(v(r1, a, y0), v(r0, a, y0), v(r0, c, y0)); tri(v(r1, a, y0), v(r0, c, y0), v(r1, c, y0)); } }, { flat: true });
  const wheel = (() => { const h = ROPE - Y, r = WHEEL.r, parts = [P(flatRing(r - .26, r, h - .13, h + .13, 14), C.yellow), P(flatRing(r - .05, r + .08, h + .13, h + .2, 14), C.yellowDark, false), P(flatRing(r - .05, r + .08, h - .2, h - .13, 14), C.yellowDark, false)];
    for (let i = 0; i < 3; i++) parts.push(P(placed(bar(-r + .2, r - .2, h - .08, h + .08, -.09, .09, 'xX'), pose(0, 0, 0, i * Math.PI / 3)), C.yellowDark, false));
    parts.push(P(loft([[h - .3, .3], [h + .3, .3]], 8), IRON[1]), P(loft([[.2, .13], [h - .3, .13]], 6), IRON[0], false), P(loft([[.2, .46], [.34, .5], [1.2, .44], [1.34, .5]], 8), WOOD[1]), P(loft([[1.34, .5], [1.42, .2]], 8), IRON[1], false));
    for (let i = 0; i < 2; i++) parts.push(P(placed(bar(-1.6, 1.6, .98, 1.1, -.055, .055), pose(0, 0, 0, i * Math.PI / 2 + .5)), WOOD[2], false));
    return thing(parts, WHEEL.x, Y, WHEEL.z, 0, scene, false); })();
  solids.push(circle(WHEEL.x, WHEEL.z, 1.7, Y, Y + 1.5, { cam: false, barrier: 'crank' }));

  /* ---------- The pylon beyond the west edge, which holds both strands down before they climb, and the strands that never move ---------- */
  { const g = levelAt(BEND), tall = ROPE - g + .95, parts = [];
    for (const z of [1.9, BACK - 1.9]) { parts.push(P(bar(-.16, .16, 0, tall, z - .16, z + .16, 'y'), IRON[1]), P(strut([0, tall - 1.5, z - Math.sign(z + 1) * 1.4], [0, tall - .1, z], .12), IRON[0], false)); solids.push(circle(BEND, z, .2, g, g + 6, hide)); shade.box(BEND - .15, BEND + .15, z - .15, z + .15, g, g + tall); }
    parts.push(P(bar(-.18, .18, tall, tall + .28, BACK - 2.2, 2.2), IRON[1]));
    for (const z of [0, BACK]) parts.push(P(placed(loft([[-.07, .4], [.07, .4]], 10), pose(0, ROPE - g + .44, z, 0, 1, Math.PI / 2)), C.yellow), P(bar(-.05, .05, ROPE - g + .44, tall, z - .16, z - .1, 'yY'), IRON[0], false), P(bar(-.05, .05, ROPE - g + .44, tall, z + .1, z + .16, 'yY'), IRON[0], false));
    thinly(parts, BEND, g, 0); }
  const HIGH = -111.8, topY = x => ROPE + (BEND - x) * way.slope, INK = C.ink;
  b.add(strut([BEND, ROPE, 0], [HIGH, topY(HIGH), 0], .08), mat.plain, { tint: INK, light: 'sun' }); b.add(strut([BEND, ROPE, BACK], [HIGH, topY(HIGH), -1.15], .08), mat.plain, { tint: INK, light: 'sun' });
  b.add(strut([WHEEL.x, ROPE, BACK], [BEND, ROPE, BACK], .08), mat.plain, { tint: INK, light: 'sun' });

  /* ---------- The two lamps over the rope, each beside its name, right above the strand that carries the row, so that no rope runs across them from wherever one looks. A bridge of iron
     between the two strands holds them out. The one for the ladder hangs over the ladder ---------- */
  const SIGN = { z: -1.55, low: ROPE - Y + .16, h: 1.25, x0: -74.5, x1: -60.6 }, LAMPS = { balance: { text: 'ΙΣΟΡΡΟΠΕΙ', x: -69.35, w: 5.7 }, stairs: { text: 'ΣΚΑΛΑ', x: X3 + .5, w: 3.4 } }, DIM = '#9aa0c4';
  { const { z, low, h, x0, x1 } = SIGN, parts = [];
    for (const x of [x0, x1]) { const s = x === x0 ? 1 : -1; parts.push(P(bar(x - .16, x + .16, 0, low + h - .1, -.16, .16, 'y'), IRON[1]), P(strut([x + s * 1.4, low - .06, 0], [x, low - 1.6, 0], .13), IRON[0], false), P(bar(x - .34, x + .34, 0, .14, -.34, .34, 'y'), IRON[0], false)); solids.push(circle(x, z, .22, Y, Y + 6, hide)); shade.box(x - .16, x + .16, z - .16, z + .16, Y, Y + low + h); }
    for (const y of [low - .1, low + h - .3]) parts.push(P(bar(x0, x1, y, y + .2, -.11, .11, 'xX'), IRON[1], false));
    for (const { x, w } of Object.values(LAMPS)) for (const a of [x - w / 2, x + w / 2 - .4]) parts.push(P(bar(a - .07, a + .07, low + h - .27, low + h - .13, .11, -z - .12, 'zZ'), IRON[0], false));
    thinly(parts, 0, Y, z);
    for (const l of Object.values(LAMPS)) { const x = l.x - l.w / 2 - h / 2, y = Y + low + h / 2;
      put([P(bar(-l.w / 2, l.w / 2, -h / 2, h / 2, -.12, 0), C.blue), P(bar(-l.w / 2 - h, -l.w / 2, -h / 2, h / 2, -.2, .06), BLACK[0]), P(placed(loft([[-.05, .52], [.05, .52]], 14), pose(x - l.x, 0, .08, 0, 1, Math.PI / 2)), C.glass, false)], l.x, y, 0);
      l.word = word(l.text, l.x, y, .02, 0, l.w - .4, h - .1);
      l.glass = bright(placed(loft([[-.04, .47], [.04, .47]], 14), pose(0, 0, 0, 0, 1, Math.PI / 2)), C.glow, x, y, .15); l.halo = halo(x, y, .4, 4.2); } }

  /* ---------- The rails of the cart, the two shelves with what stands on them, the handles and the lever ---------- */
  const RED = C.red, WHITE = '#fffaf0', shelf = { a: { ...SHELF.a }, b: { ...SHELF.b } };   /* what stands ready on each, and its handle, belong to this room */
  /** The blue plate with its letter that every thing carries on top, so that the row is a word also from far away, and the ring over it that the rope takes hold of. y: its lower edge. */
  const plate = (kind, y) => { const r = PLATE.size / 2, paint = shape(tri => { for (const [x0, x1, y0, y1] of LETTER[kind]) { const v = (x, h) => [x, y + r + h, .065, 0, 0]; tri(v(x0, y0), v(x1, y0), v(x1, y1)); tri(v(x0, y0), v(x1, y1), v(x0, y1)); } });
    for (let i = 0; i < paint.nor.length; i += 3) { paint.nor[i] = -.81; paint.nor[i + 1] = .58; paint.nor[i + 2] = 0; }   /* as bright as if it looked into the sun */
    return [P(bar(-r, r, y, y + 2 * r, 0, .06), C.blue), P(paint, WHITE, false), P(placed(loft([[-.05, .16], [.05, .16]], 8), pose(0, y + 2 * r + .1, 0, 0, 1, Math.PI / 2)), IRON[1], false)]; };
  const cabin = () => {
    const { x, z, door: d, tall } = CAB, t = .06, h = 1, parts = [P(bar(-x, x, -.14, 0, -z, z), DARK), P(bar(-x, x, 0, h, -z, -z + t, 'y'), RED), P(bar(-x, -x + t, 0, h, -z + t, z - t, 'yzZ'), RED), P(bar(x - t, x, 0, h, -z + t, z - t, 'yzZ'), RED), P(bar(-x, -d, 0, h, z - t, z, 'y'), RED), P(bar(d, x, 0, h, z - t, z, 'y'), RED)];
    /* its walls: a rail of cream all round on top, and a band of cream round its waist */
    for (const [x0, x1, z0, z1, inner] of [[-x, x, -z, -z + t, 'Z'], [-x, -x + t, -z, z, 'X'], [x - t, x, -z, z, 'x'], [-x, -d, z - t, z, 'z'], [d, x, z - t, z, 'z']]) parts.push(P(bar(x0 - .03, x1 + .03, h, h + .1, z0 - .03, z1 + .03), CREAM, false), P(bar(x0 - .015, x1 + .015, .42, .56, z0 - .015, z1 + .015, `yY${inner}`), CREAM, false));
    for (const [a, c] of [[-x + .04, -z + .04], [x - .04, -z + .04], [-x + .04, z - .04], [x - .04, z - .04], [-d - .04, z - .04], [d + .04, z - .04]]) parts.push(P(bar(a - .04, a + .04, h + .1, tall, c - .04, c + .04, 'yY'), DARK, false));
    parts.push(P(bar(-x - .12, x + .12, tall, tall + .14, -z - .12, z + .12), CREAM), P(bar(-x + .2, x - .2, tall + .14, tall + .27, -z + .18, z - .18, 'y'), RED), ...plate('a', PLATE.a));
    parts.push(P(bar(-x + t, -x + .5, .4, .47, -z + t, z - t, 'x'), WOOD[2], false), P(bar(-x + .42, -x + .5, 0, .4, -z + t, z - t, 'xyY'), WOOD[0], false));
    return parts; };
  const weight = () => [P(loft([[0, .5], [.14, .56], [1.02, .42], [1.14, .26]], 8, true), BLACK[1]), P(loft([[.3, .548], [.42, .532]], 8, true), C.ochre, false), P(bar(-.07, .07, 1.1, PLATE.b + .1, -.07, .07, 'yY'), BLACK[2], false), ...plate('b', PLATE.b)];
  { const z0 = -.9, z1 = HOME + 1.1;
    for (const s of [-1, 1]) { b.add(bar(X1 + s * .7 - .05, X1 + s * .7 + .05, Y, Y + .09, z0, z1), mat.plain, { tint: IRON[0], light: 'sun' }); }
    for (const z of [z0, z1]) put([P(bar(-.95, .95, 0, .34, -.14, .14, 'y'), WOOD[0]), P(bar(-.8, -.6, .34, .62, -.12, .12, 'y'), IRON[1], false), P(bar(.6, .8, .34, .62, -.12, .12, 'y'), IRON[1], false)], X1, Y, z);
    solids.push(box(X1 - 1.1, X1 + 1.1, HOME - .9, z1 + .16, Y, Y + .7, hide), box(X1 - .95, X1 + .95, z0 - .14, z0 + .14, Y, Y + .5, hide));   /* where the cart waits, as far as the lever, and the other end of the rails */
    for (const [k, sh] of Object.entries(shelf)) { const out = Math.sign(sh.x - X1), x0 = sh.x - out * (sh.w / 2 + .15), x1 = sh.stock.at(-1) + out * (sh.w / 2 + .2), d = k === 'a' ? 1.05 : .7, [a, c] = [Math.min(x0, x1), Math.max(x0, x1)];
      b.add(block(a, c, Y + CART - .1, Y + CART, HOME - d, HOME + d, { size: 2 }), mat.plank, { tint: '#e9d2c0', line: true, light: 'sun' });
      for (const z of [HOME - d + .14, HOME + d - .14]) b.add(bar(a + .05, c - .05, Y, Y + CART - .1, z - .12, z + .12, 'yY'), mat.plain, { tint: WOOD[0], line: true });
      solids.push(box(a, c, HOME - d, HOME + d, Y, Y + (k === 'a' ? 2.6 : 1.7), hide)); shade.box(a, c, HOME - d, HOME + d, Y, Y + (k === 'a' ? 3 : 1.6));
      for (const x of sh.stock) put(k === 'a' ? cabin() : weight(), x, Y + CART, HOME);
      /* the handle that lets the next one go */
      sh.handle = { x: X1 + out * 1.25, y: Y + 1.05, z: HOME + 1.45 };
      put([P(bar(-.08, .08, 0, 1, -.08, .08, 'y'), IRON[1]), P(bar(-.24, .24, .98, 1.12, -.07, .07), C.yellow), P(bar(-.17, .17, 0, .1, -.17, .17, 'y'), IRON[0], false)], sh.handle.x, Y, sh.handle.z); solids.push(circle(sh.handle.x, sh.handle.z, .16, Y, Y + 1.1, hide)); } }
  const LEVER = { x: X1, z: HOME + 1.1 };
  put(T.leverStand(), LEVER.x, Y + .3, LEVER.z); const leverArm = thing(T.leverArm(), LEVER.x, Y + 1.14, LEVER.z, 0, scene, false), pull = glide(0, 3, v => { leverArm.rotation.z = -.55 + 1.1 * Math.sin(Math.PI * v); });
  const cart = (() => { const parts = [P(bar(-1.08, 1.08, CART - .08, CART, -.86, .86), WOOD[1], false), P(bar(-.9, .9, .26, CART - .08, -.78, -.66, 'yY'), IRON[0], false), P(bar(-.9, .9, .26, CART - .08, .66, .78, 'yY'), IRON[0], false)];
    for (const x of [-.7, .7]) for (const z of [-.5, .5]) parts.push(P(placed(loft([[-.05, .15], [.05, .15]], 8), pose(x, .24, z, 0, 1, 0, Math.PI / 2)), IRON[1], false));
    const g = thing(parts, X1, Y, HOME, 0, scene, false); return { g, z: HOME, to: HOME, set(z) { cart.z = z; g.position.z = z; } }; })();

  /* ---------- The ladder at place 3, its gate, the bench beside it, and what is painted on the planks ---------- */
  const gateBox = box(X3 - .5, X3 + .5, LADDER.z0 - .05, LADDER.z0 + .07, Y, Y + FLOOR + 1.2, { cam: false, barrier: 'cabin' });
  { const { w, z0, tread } = LADDER, parts = [];
    for (let i = 0; i < 3; i++) { const z = z0 + (2 - i) * tread, h = (i + 1) * .2; parts.push(P(bar(-w / 2, w / 2, h - .06, h, z, z + tread + .03), WOOD[2]), P(bar(-w / 2 + .04, w / 2 - .04, 0, h - .06, z + .02, z + .08, 'yY'), WOOD[0], false)); solids.push(box(X3 - w / 2, X3 + w / 2, z0, z + tread, Y, Y + h, { surface: 'wood' })); }
    for (const s of [-1, 1]) { const x = s * (w / 2 + .05); parts.push(P(strut([x, 0, z0 + 3 * tread], [x, FLOOR, z0 + tread - .1], .1), WOOD[0], false), P(bar(x - .05, x + .05, FLOOR - .2, FLOOR + 1.05, z0 - .05, z0 + .05, 'y'), IRON[1], false), P(bar(x - .05, x + .05, 0, 1, z0 + 3 * tread - .05, z0 + 3 * tread + .05, 'y'), IRON[1], false), P(strut([x, 1, z0 + 3 * tread], [x, FLOOR + 1.05, z0], .07), IRON[2], false));
      solids.push(box(X3 + x - .06, X3 + x + .06, z0, z0 + 3 * tread, Y, Y + 1.5, hide)); }
    put(parts, X3, Y, 0); shade.box(X3 - w / 2, X3 + w / 2, z0, z0 + 3 * tread, Y, Y + .5); solids.push(gateBox); }
  const gate = thing([P(bar(0, LADDER.w - .12, .08, .95, -.03, .03), RED, false), P(bar(0, LADDER.w - .12, .95, 1.03, -.045, .045), CREAM, false)], X3 - LADDER.w / 2 + .06, Y + FLOOR, LADDER.z0, 0, scene, false), swing = glide(0, 2.6, v => { gate.rotation.y = -1.5 * ease(v); });
  { const { x, z, long } = BENCH; put([P(bar(-.24, .24, .4, .47, -long / 2, long / 2), WOOD[2]), P(bar(-.3, -.22, .47, .98, -long / 2, long / 2), WOOD[1]), ...[-1, 1].flatMap(s => [P(bar(-.28, .22, 0, .4, s * (long / 2 - .12) - .05, s * (long / 2 - .12) + .05, 'y'), IRON[1], false)])], x, Y, z); solids.push(box(x - .3, x + .24, z - long / 2, z + long / 2, Y, Y + .5, hide)); shade.box(x - .3, x + .24, z - long / 2, z + long / 2, Y, Y + .8); }
  const paint = (x0, x1, z0, z1, draw) => game.writing({ at: { x: (x0 + x1) / 2, y: Y + .02, z: (z0 + z1) / 2 }, face: 'up', look: Math.PI, w: x1 - x0, h: z1 - z0, worn: .2, draw });
  { const x0 = PLACE(3) - 1.3, z0 = -.3, foot = 3.2;
    paint(x0, PLACE(1) + 1.3, z0, 4.4, pen => {
      for (let n = 1; n <= 3; n++) { const x = PLACE(n) - x0; pen.text(String(n), x, foot - z0, { size: 2.7, ink: C.white }); pen.line([[x, (n === 3 ? LADDER.z0 + 1.3 : 0) - z0], [x, foot - 1.1 - z0]], { line: .15, ink: C.white }); if (n < 3) pen.line([[x - .85, -z0], [x + .85, -z0]], { line: .15, ink: C.white }); }
    }); }
  /* each drawing has the name of the lamp that it lights */
  for (const [text, x, z, w] of [[LAMPS.balance.text, -67.7, 8.9, 3.3], [LAMPS.stairs.text, -69.9, 13.6, 2.2]]) paint(x - w / 2, x + w / 2, z - .45, z + .45, pen => pen.text(text, w / 2, .45, { size: 1, wide: w - .1, ink: C.white }));
  /* the board of the ladder leans like a desk beside its drawing, so low that one sees the three places over it */
  const RULE = { x: -65, y: Y + .82, z: 14.95, face: 0, w: 4, h: 1, tilt: .88 };
  { const { x, y, z, w, h, tilt } = RULE, up = y - Y, lean = pose(0, up, 0, 0, 1, -tilt), flat = (...a) => placed(bar(...a), lean);
    put([P(flat(-w / 2 - .1, w / 2 + .1, -h / 2 - .1, h / 2 + .1, -.1, -.01), C.blue), P(flat(-w / 2 - .14, w / 2 + .14, -h / 2 - .16, -h / 2 - .1, -.12, .06), WOOD[2], false),
      ...[-1, 1].flatMap(s => { const a = s * (w / 2 - .45); return [P(bar(a - .07, a + .07, 0, up - .02, -.2, -.06, 'yY'), IRON[1]), P(bar(a - .08, a + .08, 0, .08, -.5, .3, 'y'), IRON[0], false), P(strut([a, .06, .22], [a, up - .3, -.02], .09), IRON[0], false)]; })], x, Y, z);
    solids.push(box(x - w / 2 - .1, x + w / 2 + .1, z - .45, z + .4, Y, Y + 1.15, hide)); shade.box(x - w / 2, x + w / 2, z - .4, z + .4, Y, Y + 1); }

  /* ---------- What hangs: every cabin is one shape and every weight another, so they cost their triangles once ---------- */
  const first = {}, spare = { a: [], b: [] }, FEET = { a: FLOOR, b: IRON_LOW }, HEAD = { a: PLATE.a + PLATE.size + .2, b: PLATE.b + PLATE.size + .2 };
  const make = kind => { const g = first[kind] ? first[kind].clone() : (first[kind] = thing(kind === 'a' ? cabin() : weight(), 0, Y, 0, 0, scene, false)); g.name = `rope ${kind}`; scene.add(g); return { kind, g, s: 0, x: 0 }; };
  const take = kind => { const t = spare[kind].pop() ?? make(kind); t.g.visible = true; return t; }, free = t => { t.g.visible = false; spare[t.kind].push(t); };
  const stand = (t, x, z, up = 0) => { t.x = x; t.over = 0; t.g.position.set(x, Y + CART + up, z); t.line = null; };
  let hung = [], row = '', gone = 0, to = 0, sag = { d: 0, p: .5 }, turned = 0, wobble = 0, away = false, jobs = [], lines = [], carried = null;
  const span = WHEEL.x - BEND, hump = (u, p) => { const v = u < p ? u / p : (1 - u) / (1 - p); return v * (2 - v); }, sagAt = x => x > BEND && x < WHEEL.x ? sag.d * hump((WHEEL.x - x) / span, sag.p) : 0;
  /* where the rope is over x, and the foot of what hangs from it there. y: the way of a cabin's floor */
  const gripY = (x, y) => y + HANG - sagAt(x), footY = (kind, x, y) => { const at = y - sagAt(x) + FEET[kind] - FLOOR; return x > D.x0 ? Math.max(at, Y + LEAST[kind]) : at; };
  /** It hangs s metres along the rope from place 1. over: so much higher it still is, because it has just been on the cart. */
  const hangAt = (t, s) => { const q = way.at(s), foot = footY(t.kind, q.x, q.y) + (t.over ?? 0); t.s = s; t.x = q.x; t.g.position.set(q.x, foot, 0); t.g.visible = s < way.length + .4 && !(away && t === atLadder()); t.line = t.g.visible ? [q.x, foot + HEAD[t.kind], gripY(q.x, q.y)] : null; };
  const restS = i => (hung.length - 1 - i) * STEP + gone * RIDE, atLadder = () => { const t = hung[hung.length - 3]; return t?.kind === 'a' ? t : null; };

  /* the rope over the deck and every line that hangs from it are one mesh, drawn anew whenever something of it moves */
  const N = 24, BOXES = N + 2 * (MOST + 1), buf = new Float32Array(BOXES * 72), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(buf, 3)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(-82, 36, 0), 44);
  const ropes = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: INK })); ropes.name = 'rope'; ropes.matrixAutoUpdate = false; scene.add(ropes);
  let dirty = true, n = 0;
  /** A square bar from a to c: wide along z, and along y if it lies or along x if it stands. */
  const stick = (ax, ay, az, cx, cy, t, lies) => { const o = n * 72, dx = lies ? 0 : t, dy = lies ? t : 0, q = [[-dx, -dy, -t], [dx, dy, -t], [dx, dy, t], [-dx, -dy, t]]; let k = o;
    for (let i = 0; i < 4; i++) { const [e, f] = [q[i], q[(i + 1) % 4]]; for (const [px, py, pz] of [[ax + e[0], ay + e[1], az + e[2]], [ax + f[0], ay + f[1], az + f[2]], [cx + f[0], cy + f[1], az + f[2]], [ax + e[0], ay + e[1], az + e[2]], [cx + f[0], cy + f[1], az + f[2]], [cx + e[0], cy + e[1], az + e[2]]]) { buf[k++] = px; buf[k++] = py; buf[k++] = pz; } } n++; };
  function draw() {
    dirty = false; n = 0;
    for (let i = 0; i < N; i++) { const a = WHEEL.x - span * i / N, c = WHEEL.x - span * (i + 1) / N; stick(a, ROPE - sagAt(a), 0, c, ROPE - sagAt(c), .045, true); }
    for (const l of lines) if (l) { stick(l[0], l[1], 0, l[0], l[2], .035, false); stick(l[0] - .26, l[2], 0, l[0] + .26, l[2], .1, true); }
    geo.setDrawRange(0, n * 24); geo.attributes.position.needsUpdate = true;
  }

  /* What hangs, or rolls on the cart, throws its shadow to the east as everything here does: strips on the planks, joined, so that none is dark twice */
  const joined = list => list.sort((a, c) => a[0] - c[0]).reduce((o, [x0, x1]) => { const e = o.at(-1); if (e && x0 <= e[1]) e[1] = Math.max(e[1], x1); else o.push([x0, x1]); return o; }, []), without = (list, cuts) => cuts.reduce((rest, [a, c]) => rest.flatMap(([x0, x1]) => [[x0, Math.min(x1, a)], [Math.max(x0, c), x1]].filter(([p, q]) => q - p > .02)), list);
  const strips = new Float32Array(2 * (MOST + 2) * 18), flat = new THREE.BufferGeometry(); flat.setAttribute('position', new THREE.BufferAttribute(strips, 3)); flat.boundingSphere = new THREE.Sphere(new THREE.Vector3(-64, Y, 3), 16);
  const shadows = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...LIT.map((v, i) => SHADE[i] / v)), transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  shadows.name = 'shadows of the rope'; shadows.renderOrder = 1; shadows.matrixAutoUpdate = false; scene.add(shadows);
  function darken() {
    let k = 0; const lay = (list, z, half) => { for (const [a, c] of list) { const x0 = Math.max(D.x0, a), x1 = Math.min(D.x1, c); if (x1 > x0 && k < strips.length) for (const [x, w] of [[x0, half], [x1, half], [x1, -half], [x0, half], [x1, -half], [x0, -half]]) { strips[k++] = x; strips[k++] = Y + .035; strips[k++] = z + w; } } };
    const falls = t => { const { half, low, high } = SHADOW[t.kind], up = t.g.position.y - Y; return [t.x - half + LONG * (up + low), t.x + half + LONG * (up + high)]; }, of = kind => hung.filter(t => t.kind === kind && t.g.visible && t.x > BEND - .5).map(falls);
    const wide = joined(of('a')); lay(wide, 0, CAB.z); lay(without(joined(of('b')), wide), 0, .5); if (carried?.g.visible) lay([falls(carried)], carried.g.position.z, SHADOW[carried.kind].half);
    flat.setDrawRange(0, k / 3); flat.attributes.position.needsUpdate = true;
  }

  /* ---------- What is solid under the rope: a thing that hangs still over the planks, and the cabin at the ladder, into which one walks ---------- */
  const under = Array.from({ length: 7 }, (_, i) => ({ a: box(PLACE(i + 1) - CAB.x, PLACE(i + 1) + CAB.x, -CAB.z, CAB.z, Y + .1, Y + 3.2, hide), b: box(PLACE(i + 1) - .55, PLACE(i + 1) + .55, -.55, .55, Y + .3, Y + 4, hide), on: null }));
  const walls = [[-CAB.x, CAB.x, -CAB.z, CAB.z, -.14, 0, { surface: 'wood' }], [-CAB.x, CAB.x, -CAB.z - .04, -CAB.z + .06, 0, 2, hide], [-CAB.x - .04, -CAB.x + .06, -CAB.z, CAB.z, 0, 2, hide], [CAB.x - .06, CAB.x + .04, -CAB.z, CAB.z, 0, 2, hide], [-CAB.x, -CAB.door, CAB.z - .06, CAB.z + .04, 0, 2, hide], [CAB.door, CAB.x, CAB.z - .06, CAB.z + .04, 0, 2, hide], [-CAB.x + .06, -CAB.x + .5, -CAB.z, CAB.z, 0, .47, hide]].map(w => ({ w, s: box(0, 1, 0, 1, 0, 1, w[6]) }));
  let inside = false, cabAt = {};
  const seat = { x: 0, y: 0, z: -.38, yaw: Math.PI / 2, look: 1.14 }, seat2 = { ...seat, z: .38 }, floor = { x: 0, y: 0, z: 0 };
  function cabinAt(x, y) { cabAt = { x, y }; for (const { w, s } of walls) Object.assign(s, box(x + w[0], x + w[1], w[2], w[3], y + w[4], y + w[5], w[6])); world.grid = null; }
  const bell = thing([P(loft([[-.34, .17], [-.26, .15], [-.1, .06], [-.06, .06]], 8), C.bronze, false), P(bar(-.012, .012, -1, -.3, -.012, .012, 'yY'), C.rope, false), P(bar(-.03, .03, -.06, 0, -.03, .03), IRON[0], false)], X3, Y, 0, 0, scene, false); let ring = 9;
  /** Where the cabin of the ladder is, and with it its seats, its bell and what is solid of it. */
  function ladder() {
    const t = atLadder(), q = way.at(2 * STEP + gone * RIDE), y = t && t.line ? t.g.position.y : footY('a', q.x, q.y);
    for (const p of [seat, seat2]) { p.x = q.x - CAB.x + .3; p.y = y + .47; } Object.assign(floor, { x: q.x, y });
    bell.visible = !!t && t.g.visible; bell.position.set(q.x + .66, y + CAB.tall, 0);
    const still = !!t && !jobs.length;   /* whoever rides in it is carried by game.board() */
    if (still && (cabAt.x !== q.x || cabAt.y !== y)) cabinAt(q.x, y);
    if (still !== inside) { inside = still; for (const { s } of walls) solid(s, still); }
  }
  /** After everything that moved: what is solid, how the rope hangs, and whether the wheel creaks. */
  function settle(quiet) {
    hung.forEach((t, i) => hangAt(t, restS(i)));
    const n = hung.length, bs = hung.filter(t => t.kind === 'b').length, ok = row === 'b'.repeat(bs) + 'a'.repeat(bs);
    /* it gives way in the middle of whatever is too much there, or of the whole row if only the order is wrong */
    const many = hung.map((t, i) => [t.kind, WHEEL.x - PLACE(n - i)]).filter(([kind]) => bs * 2 === n || kind === (bs * 2 > n ? 'b' : 'a')), mid = many.reduce((sum, [, x]) => sum + x, 0) / (many.length || 1) / span;
    if (!ok) hangs.p.set(clamp(mid, .12, .88), quiet || sag.d < .02); hangs.d.set(ok || gone ? 0 : SAG, quiet);
    if (!quiet && (!ok || !rope.balances)) heard(ok ? 'taut' : 'creak', { x: WHEEL.x, y: ROPE, z: WHEEL.z }); if (!quiet && !ok) wobble = 1;
    rope.balances = ok; dirty = true;
  }
  const hangs = { d: glide(0, 2.4, v => { sag.d = v; dirty = true; }), p: glide(.5, .8, v => { sag.p = v; dirty = true; }) };
  /** Where the feet may not go: checked in every frame, so that nobody is shut into a thing that came to hang where he stood. */
  function shut(who) {
    const idle = !jobs.length && gone === 0;
    under.forEach((u, i) => { const t = idle ? hung[hung.length - 1 - i] : null, want = !t || i === 2 && t.kind === 'a' ? null : t.kind;
      if (u.on === want) return; if (want && who && Math.abs(who.x - PLACE(i + 1)) < CAB.x + .5 && Math.abs(who.z) < CAB.z + .5) return;
      if (u.on) solid(u[u.on], false); if (want) solid(u[want], true); u.on = want; });
  }

  /* ---------- What moves, one after the other: each is begun, shown from 0 to 1, and ended. A second call waits for the first, and hurries it ---------- */
  const hangY = k => Math.max(0, footY(k, X1, Y + FLOOR) - Y - CART);   /* from the cart up to where it hangs */
  const refill = k => { const t = take(k); stand(t, shelf[k].stock[0], HOME); shelf[k].ready = t; };
  const JOBS = {
    hang: kind => { let t, from, z0, turn0, x0; return { secs: 1.8,
      begin() { carried = t = shelf[kind].ready; x0 = t.x; refill(kind); from = hung.map(h => h.s); z0 = cart.z; turn0 = turned; heard('cart', { x: X1, y: Y, z: HOME }); },
      show(k) { const on = ease(seg(k, 0, .2)), run = ease(seg(k, .2, .84)), push = ease(seg(k, .22, .8)), up = ease(seg(k, .84, 1)), z = k < .2 ? lerp(z0, HOME, on) : lerp(HOME, 0, run);
        cart.set(z); stand(t, lerp(x0, X1, on), k < .2 ? HOME : z, hangY(kind) * up); if (k > .7) t.line = [X1, lerp(gripY(X1, Y + FLOOR), t.g.position.y + HEAD[kind], seg(k, .7, .84)), gripY(X1, Y + FLOOR)];
        hung.forEach((h, i) => hangAt(h, from[i] + STEP * push)); turned = turn0 + STEP * push; },
      end() { const { y } = t.g.position; carried = null; hung.push(t); hangAt(t, 0); t.over = Math.max(0, y - t.g.position.y); cart.to = HOME; heard('hook', { x: X1, y: Y + 2, z: 0 }); } }; },
    off: () => { let t, from, z0, y0, turn0, old, kind; return { secs: 2,
      begin() { carried = t = hung.pop(); kind = t.kind; old = shelf[kind].ready; shelf[kind].ready = t; from = hung.map(h => h.s); z0 = cart.z; y0 = t.g.position.y - Y - CART; turn0 = turned; pull.set(1, true); pull.set(0); heard('unhook', { x: X1, y: Y + 2, z: 0 }); },
      show(k) { const come = ease(seg(k, 0, .3)), down = ease(seg(k, .3, .42)), back = ease(seg(k, .36, .8)), run = ease(seg(k, .42, .86)), offIt = ease(seg(k, .86, 1)), z = k < .42 ? lerp(z0, 0, come) : lerp(0, HOME, run);
        cart.set(z); stand(t, lerp(X1, shelf[kind].x, offIt), k < .42 ? 0 : z, y0 * (1 - (y0 < 0 ? come : down))); if (k < .5) t.line = [X1, lerp(t.g.position.y + HEAD[kind], gripY(X1, Y + FLOOR), seg(k, .42, .5)), gripY(X1, Y + FLOOR)];
        if (old) stand(old, lerp(shelf[kind].x, shelf[kind].stock[0], offIt), HOME);
        hung.forEach((h, i) => hangAt(h, from[i] - STEP * back)); turned = turn0 - STEP * back; },
      end() { carried = null; if (old) free(old); stand(t, shelf[kind].x, HOME); cart.set(HOME); cart.to = HOME; } }; },
    leave: (end, secs) => { let from, turn0; const ramp = .16, soft = k => k < ramp ? k * k / (2 * ramp * (1 - ramp)) : k > 1 - ramp ? 1 - (1 - k) * (1 - k) / (2 * ramp * (1 - ramp)) : (k - ramp / 2) / (1 - ramp); return { ride: true, secs: 1,
      begin() { from = gone; turn0 = turned; this.secs = Math.max(.01, Math.abs(end - from) * secs); if (end !== from) heard('start', { x: X3, y: Y + 2, z: 0 }); },
      show(k) { gone = lerp(from, end, soft(k)); turned = turn0 + (gone - from) * RIDE; hung.forEach((t, i) => hangAt(t, restS(i))); },
      end() { gone = end; if (end === 1 && from !== 1) heard('arrive', { x: TOP, y: Y3, z: 0 }); } }; }
  };
  const queue = (job, { now, fast } = {}) => new Promise(done => { jobs.push(Object.assign(job, { done, fast })); if (now) flush(); });
  /** Everything that waits is there at once. */
  function flush() { for (const j of jobs.splice(0)) { if (!j.begun) j.begin(); j.show(1); j.end(); j.done(true); } swing.set(swing.to, true); cart.set(HOME); for (const k of 'ab') stand(shelf[k].ready, shelf[k].x, HOME); for (const t of hung) t.over = 0; settle(true); ladder(); }

  /* The one picture for a wide screen, for a phone on its side (lower: the goal takes more of it) and for one that is held upright */
  const seen = (x, z, pitch, far, across) => ({ from: { x, y: Y + 1 + far * Math.sin(pitch), z: z + far * Math.cos(pitch) }, at: { x, y: Y + 1, z }, ...across && { across } }), VIEWS = { wide: seen(-65.5, 4, .63, 21.4), low: seen(-65.5, 3.5, .63, 22.8), upright: seen(-66.9, 2.6, .8, 24, 22) };
  const rope = {
    get row() { return row; }, get gone() { return gone; }, balances: true, seat, seat2, floor,
    get busy() { return jobs.length > 0; },
    put(word = '') { flush(); gone = to = 0; for (const t of hung) free(t); row = [...String(word)].filter(c => c === 'a' || c === 'b').slice(-MOST).join(''); hung = [...row].map(take); flush(); return rope; },
    hang(kind, o) { if (kind !== 'a' && kind !== 'b' || row.length >= MOST || to) return Promise.resolve(false); row += kind; return queue(JOBS.hang(kind), o); },
    off(o) { if (!row || to) return Promise.resolve(false); row = row.slice(0, -1); return queue(JOBS.off(), o); },
    at: n => ({ x: PLACE(n), y: Y + 1.7, z: 0 }),
    leave(k, { now, secs = 20, fast } = {}) { to = clamp(k); return queue(JOBS.leave(to, secs), { now, fast }); },
    door(open) { rope.open = !!open; return rope; }, open: false,
    vehicle() { const g = new THREE.Group(), t = take('a'), body = t.g.clone(), m = new THREE.Mesh(new THREE.BoxGeometry(.07, HANG - HEAD.a, .07), ropes.material); m.position.y = (HANG + HEAD.a) / 2; body.position.set(0, 0, 0); body.rotation.y = Math.PI / 2; body.add(m); g.add(body); free(t); return g; },
    away(yes) { away = !!yes; settle(true); ladder(); return rope; },
    get frame() { const { aspect = 16 / 9 } = game.view?.camera ?? {}; return aspect < 1 ? VIEWS.upright : aspect > 1.95 ? VIEWS.low : VIEWS.wide; }
  };
  for (const k of 'ab') refill(k);
  flush();

  /* No post with ΝΑΙ and ΟΧΙ: what each of them says is the lamp over the rope with the same name. */
  const floors = {
    cargo: { x: -67.7, z: 5.9, y: Y, r: 1.5, discs: [[-70.6, 5.9], [-64.8, 5.9]], pile: { x: -74.3, z: 5.9, y: Y, face: 0 }, post: null },
    stairs: { x: -67.7, z: 11.2, y: Y, r: 1.2, discs: [[-74, 11.2], [-69.8, 11.2], [-65.6, 11.2], [-61.4, 11.2]], pile: null, post: null }
  };
  const N_ = Math.PI, points = {
    stand: { x: X1, y: Y, z: HOME + 2.1, yaw: N_ }, shelfA: shelf.a.handle, shelfB: shelf.b.handle, unhook: { x: LEVER.x, y: Y + 1.5, z: LEVER.z },
    mitsos: { x: CRATE.x, y: Y + CRATE.tall, z: CRATE.z, yaw: -.35, on: 'sit', foot: { x: CRATE.x, y: Y, z: CRATE.z + .75, yaw: -.35 } }, crank: { x: WHEEL.x - 1.2, y: Y + 1.04, z: WHEEL.z + 1 }, rule: { x: RULE.x, y: Y, z: RULE.z + 1.35, yaw: N_ },
    ladder: { x: X3, y: Y, z: LADDER.z0 + 3 * LADDER.tread + .7, yaw: N_ }, bell: { x: X3 + .66, y: Y + FLOOR + 1.2, z: 0 }, bench: { x: BENCH.x, y: Y, z: BENCH.z - .35, yaw: BENCH.yaw }, bookWhich: { x: BENCH.x, y: Y + .47, z: BENCH.z + .55 },
    places: { x: PLACE(2), y: Y, z: 3.2 }, lampDark: { x: SIGN.x1, y: Y, z: -.4 }, up: { x: D.x0 + .7, y: Y, z: 1.7 },
    granny: { deck: { x: X1 + 2.6, y: Y, z: HOME + 3.2, yaw: N_ + .5 }, rule: { x: RULE.x - 2.9, y: Y, z: RULE.z + 1.2, yaw: N_ - .5 }, ladder: { x: X3 + 1.5, y: Y, z: 3.4, yaw: N_ + .5 } }
  };
  const api = { rope, floors, rule: RULE, lamp(name, on) { const l = LAMPS[name]; if (l) { l.glass.visible = l.halo.visible = !!on; l.word.tint?.(on ? C.glow : DIM); } return kit.room; },
    bell() { ring = 0; heard('bell', points.bell); return kit.room; } };
  for (const name in LAMPS) api.lamp(name, false);

  function update(dt, time, who) {
    const j = jobs[0];
    if (j) {
      if (!j.begun) { j.begun = true; j.k = 0; j.begin(); }
      j.k = Math.min(1, j.k + dt / (j.secs * (j.ride ? j.fast ? .25 : 1 : j.fast || jobs.length > 1 ? .4 : 1))); j.show(j.k); dirty = true;
      if (j.k >= 1) { jobs.shift(); j.end(); j.done(true); settle(); }
    } else if (cart.z !== cart.to) cart.set(cart.z + clamp(cart.to - cart.z, -12 * dt, 12 * dt));
    for (const k of 'ab') { const t = shelf[k].ready; if (t && t !== carried && t.x !== shelf[k].x) stand(t, t.x + clamp(shelf[k].x - t.x, -5 * dt, 5 * dt), HOME); }
    const open = rope.open && !jobs.length && gone === 0 && !!atLadder() && sag.d < .02 && !away; if (open !== (swing.to === 1)) { swing.set(open ? 1 : 0); solid(gateBox, !open); heard('gate', points.ladder); }
    if (wobble > 0) wobble = Math.max(0, wobble - dt * 1.6); wheel.rotation.y = -turned / WHEEL.r + Math.sin(wobble * 19) * wobble * .1;
    if (ring < 3) { ring += dt; bell.rotation.z = Math.sin(ring * 9) * .5 * Math.exp(-ring * 1.3); }
    for (const t of hung) if (t.over > 0) { t.over = Math.max(0, t.over - 1.6 * dt); dirty = true; }
    if (dirty) { if (!jobs.length) hung.forEach((t, i) => hangAt(t, restS(i))); ladder(); lines = [...hung, carried].map(t => t?.line); draw(); darken(); }
    shut(who);
  }
  return { api, points, update };
}

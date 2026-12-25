/* The people of the quarry who break and carry stone with their hands, because a hand asks nobody (yesterday every machine got stuck asking the Tower), and what lives
   around them: the fire with the pot from which all eat, the table under a cloth against the sun, the washing, the tools, the donkey. notes/mountain/contract.md, 1 and 3.

     createLife(kit) → { api: { folk }, points: {}, update(dt, time, who) }
       room.folk                 [{ id, actor, spot }…]   hammer barrow carrier donkey cauldron rope. spot: actor.spot() without a `do`: the flow gives the words,
                                 spots.push({ ...f.spot, do: () => tell(f.actor, room.folk.say(f.id)) }). The names over their heads are NAMES below: actor.name and spot.title
       room.folk.say             the flow's own: id => lines. Nothing here reads it, nobody here says a word
       room.folk.after(yes, { now })   the bridge stands: the donkey goes over it to the far bank with its two stones and comes back without, the heap at our end of the road
                                 gets small and one grows over there, and everybody rests less. Without it: as game.shared.lit.bridge says when the place is made.
                                 now: everybody is at once where that work begins. Otherwise the donkey walks over from where it is. Safe twice and in the middle of anything
       room.folk.donkey          { x, y, z } of the animal, kept up to date
       room.folk.heed            true. false: nobody stops for him, for the seconds in which the camera is not his
     kit.heard(what, at)         'hammer' as the sledge meets the wedge, 'thud' a stone is put down, 'drag' the block on its sledge moves, 'bray' the donkey says no

   WHO DOES WHAT, each in a rhythm with a rest in it. Whoever the player comes near lets go, turns to him and waits until he has gone (MEET, LEAVE): so nobody walks into
   him or pushes him, and whoever blocks a way has stopped and can be walked round.
     hammer    a vixen at a block beside the road: three blows on the wedges in its split, chips fly, she leans on the sledge and wipes her brow
     barrow    a frog with flat stones (the d of the road): loads at the stack in the south, pushes up his lane, unloads at the stack by the road, comes back empty
     donkey    a tom cat who leads a small donkey with a stone at each side of its saddle. It stops when it wants: he pulls, gives up, and then it goes by itself
     cauldron  a sow who stirs the pot over the fire, and looks up
     rope      a bulldog on the far bank, a block on a sledge behind him and the rope over his shoulder: three heaves, a breath. When he is there he sits on it,
               and begins again only while nobody is within AWAY to see the block go back
     carrier   a mouse on the terrace with a stone as big as himself: lifts, staggers, puts it down, pants, lifts again, lays it on the heap and walks back for the next
   WHAT IT COSTS. A person is one skinned shape and its outline, 2 draw calls, 420 to 640 triangles (measured: tools/… --info). The donkey is a rig of its own: 2 calls.
   All ropes are one shape, all smoke, flames and chips one, all shadows of what moves one. Everything that stands still is in the batches of the land and costs no call.
   Beyond FAR (40 m) somebody goes on to the next rest of his work and then stands as he is: he is not asked anything any more, 16 times a second, until one comes near.
   Beyond GONE he is not drawn. Where everybody stands is AT: change it there. */
import * as THREE from 'three';
import { box, circle } from '../../../engine/physics.js';
import { paint } from '../../../engine/paint.js';
import { rig } from '../../../engine/rig.js';
import { loft, placed, pose, shape } from '../../../engine/shapes.js';
import { person } from '../../../people/people.js';
import { POSE } from '../../../people/poses.js';
import { C, levelAt } from './look.js';
import { P, bar, moved, strut } from './props.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180, N = Math.PI, W = -Math.PI / 2, FAR = 40, GONE = 115, AWAY = 60, MEET = 3.1, LEAVE = 4.3;
const ease = k => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

/* ---------- Where everybody stands (x, z). Our bank south of the road, the far bank south of the stairs, the terrace ---------- */
const AT = {
  block: [35.6, 6.3], hammer: [35.6, 8.02], rubble: [35.3, 4.5], depot: [38.3, 5.6], rack: [39.3, 12.6],
  lane: 32.3, slabsN: [31.15, 8.4], slabsS: [31.15, 22.9],
  loop: [[33.8, 22.4], [33.8, 11.2], [34.35, 10.65], [34.9, 11.2], [34.9, 22.4], [34.35, 22.95]],
  /* from the heap by the road over the bridge along its south side, round on the far bank where the stones come off (UNLOAD), and back */
  over: [[37.9, 8], [36.6, 9.7], [34.2, 9.7], [33.7, 6.4], [31.2, 3], [29.6, 1.15], [9.4, 1.15], [7.9, 3], [6.6, 5.6], [5.6, 5], [7.4, 2.4], [9.4, 1.15], [29.6, 1.15], [31.5, 3.3], [33.9, 6.6], [34.4, 10.3], [36.8, 10.4], [38.3, 9.2]],
  heap: [6.2, 7.2], fire: [36.9, 16.6], table: [37.7, 22], wash: [32.9, 38.5, 26.4], jug: [36.35, 23.5],
  rope: [[-.5, 18.6], [7.2, 18.6]], carrier: [[-27, 15.6], [-13.5, 15.6]]
}, UNLOAD = 8;
const NAMES = { hammer: 'Ρήνα', barrow: 'Θανάσης', carrier: 'Φώτης', donkey: 'Παντελής', cauldron: 'Κούλα', rope: 'Γιάννος' };
/* Animals of this world, no two alike and none like Δέσπω (goat), Σταύρος (hedgehog), Μήτσος (bear), Ελευθερία (donkey) or the driver (tortoise). */
const LOOKS = {
  hammer: { voice: { like: 'dog', pitch: 1.25 }, look: { species: 'fox', build: ['student', { tall: 1.7, round: .38, arms: 1.08 }], fur: '#d9783c', alt: '#fbeede', top: ['vest', '#5d7fa3', '#f3e2c8'], bottom: ['skirt', '#6a4a7a'], shoes: ['boots', '#4a3a30'], extras: ['bun', 'scarf'], scarf: '#e0a82e', scarf2: '#c8322a', hair: '#a8502a', face: { lids: .22, frown: .2 } } },
  barrow: { voice: 'frog', look: { species: 'frog', build: ['short', { tall: 1.3, round: .85, arms: 1.1 }], fur: '#7aa85a', alt: '#e6e8a8', top: ['tee', '#c9785f'], bottom: ['shorts', '#5a4a3a'], extras: ['cap'], hat: '#f3e2c8', hat2: '#b2603c', face: { lids: .3 } } },
  carrier: { voice: { like: 'mouse', pitch: 1.1 }, look: { species: 'mouse', build: ['short', { tall: 1.08, round: .45, head: .4 }], fur: '#b9a89a', alt: '#f6e6da', top: ['tee', '#6f8fc8'], bottom: ['trousers', '#7a5a3a'], shoes: ['boots', '#4a3a30'], extras: ['beanie'], hat: '#c8322a', hat2: '#f3e2c8', face: { lids: .12, frown: -.3 } } },
  donkey: { voice: { like: 'grandpa', pitch: 1.1 }, look: { species: 'cat', build: ['thin', { tall: 1.72 }], fur: '#e2b06a', alt: '#fff3e0', top: ['shirt', '#f3e8da'], bottom: ['trousers', '#5a6a7a'], shoes: ['boots', '#5a3a22'], extras: ['cap', 'moustache'], hat: '#e8c887', hat2: '#8a5a3a', hair: '#f3e8da', face: { lids: .42, frown: -.15 } } },
  cauldron: { voice: 'pig', look: { species: 'pig', build: ['round', { tall: 1.52 }], fur: '#f0b2a6', alt: '#fbd9d0', top: ['apron', '#f3e8da', '#c8322a'], bottom: ['skirt', '#7a5a8a'], shoes: ['boots', '#4a3a30'], extras: ['shawl'], shawl: '#5d7fa3', shawl2: '#f3e2c8', face: { lids: .3, frown: -.1 } } },
  rope: { voice: { like: 'bear', pitch: 1.1 }, look: { species: 'bulldog', build: ['broad', { tall: 1.78, round: .82 }], fur: '#c9b08a', alt: '#f6ead6', top: ['tee', '#f3e8da'], bottom: ['trousers', '#4a4a62'], shoes: ['boots', '#2a2430'], extras: ['lanyard'], lanyard: '#c8322a', face: { lids: .4, frown: .3 } } }
};

/* ---------- How they hold themselves at work. An arm is turned against the chest: whoever leans forwards by 30 and wants it level before him raises it by 120.
    One pose for all, 'quarry': it hands over to what its owner does now (look.style.job, the same object its worker holds).
   Whoever walks moves his legs by the metres he has gone (job.walked), so that the feet of the slowest do not skate ---------- */
const arms = (q, l, r = l) => { for (let i = 0; i < 4; i++) { q.aL[i] = l[i]; q.aR[i] = r[i]; } };
const walks = (q, t, S, j) => j.moving ? POSE.walk(q, j.walked / j.pace * 1.0, S) : POSE.idle(q, t, S);
const DO = {
  /* k: one blow. Up over the head, a breath, down on the wedge at HIT, and a moment with the head of the sledge on it */
  swing(q, t, S, j) { POSE.idle(q, t, S); const k = j.k, up = k < .42 ? ease(k / .42) : k < .58 ? 1 : k < HIT ? 1 - ((k - .58) / (HIT - .58)) ** 2 : 0, a = 94 + 86 * up, bend = 40 * Math.sin(Math.PI * up);
    arms(q, [a - 5, -15, 16 + bend, 24], [a, -5, 10 + bend, 24]); q.lean = 27 - 36 * up; q.hy = .915 + .06 * up; q.pelvis[0] = 5 - 8 * up; q.fL[2] = .24; q.fR[2] = -.17; q.fL[0] = q.fR[0] = .07; q.head[0] = 10 - 16 * up; q.brow = k > HIT && k < HIT + .1 ? .6 : 0; },
  /* the head of the sledge on the ground before her, a hand to her brow */
  lean(q, t, S, j) { POSE.idle(q, t, S); const wipe = Math.sin(Math.PI * clamp(j.k * 2.2)); arms(q, [18 + 62 * wipe, 12 + 16 * wipe, 14 + 136 * wipe, 30], [34, 3, 6, 0]); q.head[0] = 6 * wipe; q.head[2] = -5 * wipe; q.lean = 5; },
  push(q, t, S, j) { walks(q, t, S, j); arms(q, [27, 12, 8, 0]); q.lean = j.moving ? 15 : 7; q.head[0] = -5; },
  /* k: how deep. For whoever lifts, lays down, loads */
  bend(q, t, S, j) { POSE.idle(q, t, S); const k = j.k; q.lean = 6 + 60 * k; q.hy = .975 - .2 * k; q.pelvis[0] = 9 * k; arms(q, [30 + 42 * k, 6, 14, 6]); q.head[0] = 8 * k; },
  pant(q, t, S) { POSE.idle(q, t, S); const b = Math.sin(t * 5.2); q.lean = 33 + 3 * b; q.hy = .9; arms(q, [37, 9, 5, 0]); q.squash = 1 + .05 * b; q.mouth = .5 + .3 * b; q.head[0] = 12; },
  lug(q, t, S, j) { walks(q, t, S, j); q.lean = -10; q.hy -= .065; q.roll += 5 * Math.sin(j.walked * 5); q.brow = -.5; q.mouth = .4; },
  lead(q, t, S, j) { walks(q, t, S, j); if (j.moving) { for (let i = 0; i < 4; i++) q.aR[i] = [-36, 10, 8, 0][i]; q.twist -= 9; } },
  /* k: one heave. Feet apart, leaning away from what will not come */
  tug(q, t, S, j) { POSE.idle(q, t, S); const k = Math.sin(Math.PI * j.k) ** 2; q.lean = -13 - 13 * k; arms(q, [60 - 9 * k, -9, 18 + 34 * k, 10]); q.fL[2] = .26; q.fR[2] = -.2; q.hy = .93 - .05 * k; q.brow = .4 * k; q.frown = .6; },
  walk: (q, t, S, j) => walks(q, t, S, j),
  sad(q, t, S) { POSE.sad(q, t, S); },
  /* k: rounds of the ladle */
  stir(q, t, S, j) { POSE.idle(q, t, S); const a = j.k * TAU, c = Math.cos(a), s = Math.sin(a); arms(q, [58 + 5 * c, -8, 40, 30], [65 + 7 * c, 4 + 11 * s, 18 - 7 * c, 20]); q.lean = 15; q.twist = 7 * s; q.head[0] = 13; },
  taste(q, t, S, j) { POSE.idle(q, t, S); const wipe = Math.sin(Math.PI * clamp(j.k * 1.6)); arms(q, [18 + 60 * wipe, 12 + 14 * wipe, 14 + 136 * wipe, 30], [59, 4, 18, 20]); q.lean = 9; q.head[0] = -6; },
  /* k: one heave of three */
  haul(q, t, S, j) { walks(q, t, S, j); const k = Math.sin(Math.PI * j.k) ** 2; q.lean = 34 + 8 * k; q.hy -= .09; arms(q, [66, -30, 146, 30], [74, -6, 150, 30]); q.head[0] = 12; q.brow = .5 * k; },
  sit(q, t, S) { POSE.sit(q, t, S); },
  idle(q, t, S) { POSE.idle(q, t, S); }
}, HIT = .68;
POSE.quarry = (q, t, S) => { const j = S.job; (DO[j?.pose] ?? POSE.idle)(q, t, S, j); };

/* ---------- The donkey: a true small one on four legs, a metre at the shoulder. It looks along +z. load: the two stones at its saddle ---------- */
function donkey() {
  const coat = paint(16, 16, ['#8a7670', '#9d8a80', '#b3a092'], (g, w, h) => { g.fillStyle = '#9d8a80'; g.fillRect(0, 0, w, h); }, { grain: 5 }), pale = paint(8, 8, ['#efe2d0', '#dccdb8'], (g, w, h) => { g.fillStyle = '#efe2d0'; g.fillRect(0, 0, w, h); }, { grain: 3 });
  const dark = paint(8, 8, ['#3f3038', '#54424a'], (g, w, h) => { g.fillStyle = '#3f3038'; g.fillRect(0, 0, w, h); }, { grain: 3 }), wood = paint(8, 8, ['#a8683f', '#8a5230'], (g, w, h) => { g.fillStyle = '#a8683f'; g.fillRect(0, 0, w, h); }, { grain: 3 });
  const cloth = paint(16, 16, ['#c8322a', '#f2b530', '#f3e2c8'], (g, w, h) => { g.fillStyle = '#c8322a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b530'; g.fillRect(0, 3, w, 2); g.fillRect(0, 11, w, 2); g.fillStyle = '#f3e2c8'; g.fillRect(0, 7.4, w, 1.2); }, { grain: 20 });
  const stone = paint(16, 16, ['#fff4ea', '#f2decd', '#e2c8b8'], (g, w, h) => { g.fillStyle = '#f2decd'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff4ea'; g.fillRect(0, 0, w, 3); }, { grain: 5 });
  const along = (rx = 90) => pose(0, 0, 0, 0, 1, rx * RAD), leg = loft([[-.56, .04, .046], [-.5, .036, .04], [-.3, .04, .044], [0, .072, .085]], 5), hoof = loft([[-.6, .05, .058], [-.52, .042, .048]], 5), ear = loft([[0, .034, .02], [.13, .05, .022], [.31, .01, .008]], 4);
  const joints = { body: [null, 0, .62, 0], neck: ['body', 0, .13, .4], head: ['neck', 0, .3, .24], earL: ['head', .075, .1, -.04], earR: ['head', -.075, .1, -.04], tail: ['body', 0, .12, -.52], load: ['body', 0, 0, 0] }, parts = [];
  for (const [n, x, z] of [['FL', .13, .34], ['FR', -.13, .34], ['BL', .14, -.38], ['BR', -.14, -.38]]) { joints['leg' + n] = ['body', x, -.02, z]; parts.push(['leg' + n, leg, coat], ['leg' + n, hoof, dark]); }
  parts.push(['body', loft([[-.54, .1, .12, 0, .02], [-.42, .2, .22], [-.05, .225, .25, 0, -.02], [.3, .2, .23], [.5, .13, .16, 0, .05]], 8), coat, along()], ['body', bar(-.035, .035, .21, .25, -.5, .44), dark],
    ['neck', loft([[-.08, .12, .15], [.2, .085, .11], [.4, .08, .095]], 6), coat, along(40)], ['neck', bar(-.025, .025, -.02, .38, -.16, -.09), dark, along(40)],
    ['head', loft([[-.12, .085, .1], [.02, .1, .115], [.2, .072, .085]], 6), coat, along(112)], ['head', loft([[.2, .072, .085], [.31, .062, .07], [.35, .045, .05]], 6), pale, along(112)],
    ['head', bar(.088, .108, .02, .08, -.06, -.01), dark, along(112)], ['head', bar(-.108, -.088, .02, .08, -.06, -.01), dark, along(112)],
    ['earL', ear, coat, pose(0, 0, 0, 0, 1, -8 * RAD, -14 * RAD)], ['earR', ear, coat, pose(0, 0, 0, 0, 1, -8 * RAD, 14 * RAD)],
    ['tail', loft([[-.4, .03, .03], [-.3, .014, .014], [0, .024, .024]], 4), coat, along(12)], ['tail', loft([[-.52, .012, .012], [-.44, .04, .04], [-.38, .028, .028]], 4), dark, along(12)],
    ['body', loft([[-.2, .235, .262, 0, -.02], [.18, .228, .258, 0, -.01]], 8), cloth, along()], ['body', bar(-.03, .03, .2, .38, -.2, -.14), wood], ['body', bar(-.03, .03, .2, .38, .12, .18), wood], ['body', bar(-.2, .2, .29, .34, -.19, -.15), wood], ['body', bar(-.2, .2, .29, .34, .13, .17), wood]);
  for (const s of [-1, 1]) parts.push(['load', bar(s * .26 - .11, s * .26 + .11, -.1, .2, -.2, .18), stone, pose(0, 0, 0, 0, 1, 0, s * -.12)], ['load', bar(s * .26 - .125, s * .26 + .125, .03, .07, -.21, .19), dark, pose(0, 0, 0, 0, 1, 0, s * -.12)]);
  const r = rig(joints, parts, { line: .018, tall: 1.3 }), j = r.joints;
  /* mode: 'walk' (u: steps gone), 'stand', 'balk' (it will not: braced against the rope). t: seconds */
  r.strike = (mode, t, u = 0) => {
    const s = Math.sin(u * TAU), walk = mode === 'walk', balk = mode === 'balk', flick = (t * .37 % 1) < .08, swish = Math.sin(t * 7) * (((t * .23) % 1) < .3 ? 1 : .15);
    j.legFL.rotation.x = j.legBR.rotation.x = walk ? .42 * s : balk ? -.32 : 0; j.legFR.rotation.x = j.legBL.rotation.x = walk ? -.42 * s : balk ? -.32 : 0; if (balk) j.legBL.rotation.x = j.legBR.rotation.x = -.5;
    j.body.position.y = .62 + (walk ? .012 * Math.cos(u * 2 * TAU) : 0) - (balk ? .05 : 0); j.body.rotation.x = balk ? -.16 : 0;
    j.neck.rotation.x = walk ? .1 + .07 * Math.sin(u * 2 * TAU) : balk ? .62 : .04 + .05 * Math.sin(t * .6); j.head.rotation.x = balk ? -.5 : 0; j.head.rotation.y = walk || balk ? 0 : .35 * Math.sin(t * .31);
    j.earL.rotation.x = j.earR.rotation.x = balk ? -1.25 : flick ? -.5 : 0; j.earL.rotation.z = flick ? .3 : 0; j.tail.rotation.z = swish * .5; j.tail.rotation.x = balk ? -.5 : .1 * swish;
  };
  r.load = on => j.load.scale.setScalar(on ? 1 : .001);
  r.strike('stand', 0);
  return r;
}

export function createLife(kit) {
  const { game, scene, solids, mat, M, shade, put, thinly, thing, heard } = kit, world = kit.world, WOOD = M.WOOD, IRON = M.IRON, CUT = M.CUT, small = { small: true };
  const ground = (x, z) => stood && x > 10 && x < 29 && Math.abs(z) < 1.75 ? kit.room?.bridge?.height?.(x) ?? 0 : levelAt(x);
  let stood = !!game.shared?.lit?.bridge, tempo = stood ? .55 : 1, began = false, tick = -1, clock = 0;

  /* ---------- What stands still: into the batches of the land, with its shadow and its place for the feet ---------- */
  const block = (w, h, d, tint = '#ffffff') => P(bar(-w / 2, w / 2, 0, h, -d / 2, d / 2, 'y'), tint, true, 'block'), stoneAt = (x, z, w, h, d, turned = 0, tint) => { put(moved([block(w, h, d, tint)], pose(0, 0, 0, turned)), x, levelAt(x), z); solids.push(box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, levelAt(x), levelAt(x) + h)); shade.box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, h); };
  const cloth = (a, c, e, f, tint) => P(shape(tri => { const q = (p, r, s, u) => { tri([...p, 0, 0], [...r, 1, 0], [...s, 1, 1]); tri([...p, 0, 0], [...s, 1, 1], [...u, 0, 1]); }; q(a, c, e, f); q(f, e, c, a); }, { flat: true }), tint, false);
  /* the block she splits: a row of iron wedges in the cut, and the two halves a finger apart */
  { const [x, z] = AT.block, y = levelAt(x);
    put([P(bar(-1, -.02, 0, 1.08, -.55, .55, 'y'), '#ffffff', true, 'block'), P(bar(.02, 1, 0, 1.05, -.55, .55, 'y'), '#fff4ea', true, 'block'), P(bar(-.02, .02, 0, .98, -.52, .52, 'yY'), C.seam, false), ...[-.34, 0, .34].map(w => P(bar(-.045, .045, .93, 1.2, w - .05, w + .05), IRON[0], false))], x, y, z);
    solids.push(box(x - 1, x + 1, z - .55, z + .55, y, y + 1.05)); shade.box(x - 1, x + 1, z - .55, z + .55, 0, 1.05);
    const [rx, rz] = AT.rubble; put(M.heap(.95, .45, 2), rx, y, rz); put(M.heap(.55, .28, 1), rx + 1.5, y, rz - .2); shade.round(rx, rz, .75, 0, .3); }
  /* the tools, leaning on a rail between two posts: two picks, a crowbar, a spare sledge */
  { const [x, z] = AT.rack, y = levelAt(x), lean = (dz, long, head) => [P(strut([-.5, 0, dz], [.03, long, dz], .05), WOOD[1], false), ...head.map(([c, e, f, t]) => P(strut([.03, long + c, dz - e], [.03, long + f, dz + e], t), IRON[0], false))];
    put([P(bar(-.05, .05, 0, 1.2, -1.05, -.95, 'y'), WOOD[0], true), P(bar(-.05, .05, 0, 1.2, .95, 1.05, 'y'), WOOD[0], true), P(bar(-.04, .04, 1.06, 1.14, -1.15, 1.15), WOOD[1], true),
      ...lean(-.62, 1.42, [[-.03, .3, -.1, .07], [-.1, .3, -.03, .07]]), ...lean(-.2, 1.38, [[-.03, .28, -.1, .07], [-.1, .28, -.03, .07]]), ...lean(.25, 1.6, []), ...lean(.65, 1.3, [[-.02, .13, -.02, .15]])], x, y, z, 0, 1, small); shade.box(x - .5, x + .05, z - 1.05, z + 1.05, 0, 1.1); }
  /* the flat stones of the road, two stacks, and what waits at our end of the road for the bridge */
  const slabs = (n, seed = 0) => Array.from({ length: n }, (_, i) => { const dx = ((i * 7 + seed) % 5 - 2) * .025, dz = ((i * 3 + seed) % 4 - 1.5) * .03; return P(bar(-.52 + dx, .52 + dx, i * .1, i * .1 + .09, -.34 + dz, .34 + dz, i ? 'y' : 'y'), i % 3 === 1 ? '#fbe6dc' : '#ffffff', true, 'block'); });
  for (const [[x, z], n] of [[AT.slabsN, 5], [AT.slabsS, 9]]) { const y = levelAt(x); put(slabs(n, n), x, y, z); put(slabs(n - 3, n + 2), x, y, z + (n > 6 ? -1 : 1) * .95, .08); solids.push(box(x - .55, x + .55, z - (n > 6 ? 1.35 : .4), z + (n > 6 ? .4 : 1.35), y, y + n * .1)); shade.box(x - .52, x + .52, z - .4, z + .4, 0, n * .1); }
  /* the fire: stones round it, three logs, a tripod of poles, and the pot on its chain */
  { const [x, z] = AT.fire, y = levelAt(x), top = [0, 2.05, 0];
    put([...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU + .2; return P(placed(bar(-.14, .14, 0, .17 + (i % 3) * .03, -.1, .1, 'y'), pose(Math.sin(a) * .56, 0, Math.cos(a) * .56, a)), i % 2 ? '#e8d5cc' : '#d9c2bd', false, 'block'); }),
      ...[0, 1, 2].map(i => P(strut([Math.sin(i * 2.1) * .34, .05, Math.cos(i * 2.1) * .34], [-Math.sin(i * 2.1) * .3, .12, -Math.cos(i * 2.1) * .3], .1), i ? WOOD[0] : '#3a2c34', false)),
      ...[0, 1, 2].map(i => P(strut([Math.sin(i * TAU / 3 + .5) * .95, 0, Math.cos(i * TAU / 3 + .5) * .95], top, .075), WOOD[0], false)), P(bar(-.015, .015, .86, 2.02, -.015, .015, 'yY'), C.iron, false),
      P(loft([[.3, .22, .22], [.4, .37, .37], [.7, .41, .41], [.78, .38, .38]], 8), '#4a3c48', true), P(loft([[.775, .33, .33], [.8, .33, .33]], 8), '#d9884a', false), P(bar(-.42, .42, .84, .87, -.015, .015), C.iron, false)], x, y, z);
    solids.push(circle(x, z, .62, y, y + .9)); shade.round(x, z, .5, 0, .8); }
  /* the table under its cloth: four poles, the low sun kept out by the side that hangs down in the west; two benches, bowls, bread, the jug in the shade */
  { const [x, z] = AT.table, y = levelAt(x), w = 1.75, d = 1.95, hi = 2.65, lo = 2.25, sag = .16, strips = 5;
    const roof = Array.from({ length: strips }, (_, i) => { const z0 = -d + i * 2 * d / strips, z1 = z0 + 2 * d / strips, h = u => hi - (hi - lo) * (u + d) / (2 * d), tint = i % 2 ? '#c8322a' : '#f6e6c8';
      return [cloth([-w, h(z0), z0], [0, h(z0) - sag, z0], [0, h(z1) - sag, z1], [-w, h(z1), z1], tint), cloth([0, h(z0) - sag, z0], [w, h(z0), z0], [w, h(z1), z1], [0, h(z1) - sag, z1], tint)]; }).flat();
    put([...roof, cloth([-w, hi, -d], [-w, lo, d], [-w - .12, 1.25, d], [-w - .12, 1.4, -d], '#f6e6c8'), cloth([-w - .04, 1.9, -d], [-w - .04, 1.72, d], [-w - .1, 1.5, d], [-w - .1, 1.66, -d], '#c8322a')], x, y, z);
    thinly([...[[-w, -d, hi], [w, -d, hi], [-w, d, lo], [w, d, lo]].flatMap(([a, c, h]) => [P(bar(a - .05, a + .05, 0, h + .12, c - .05, c + .05, 'y'), WOOD[0], false), P(strut([a, h, c], [a + Math.sign(a) * 1.1, 0, c + Math.sign(c) * .9], .03), C.rope, false)])], x, y, z);
    put([P(bar(-1.2, 1.2, .76, .82, -.42, .42), '#ffffff', true, 'plank'), ...[-.85, .85].flatMap(a => [P(strut([a, 0, -.36], [a, .76, .2], .07), WOOD[0], false), P(strut([a, 0, .36], [a, .76, -.2], .07), WOOD[0], false)]),
      ...[-.78, .78].flatMap(c => [P(bar(-1.1, 1.1, .42, .48, c - .15, c + .15), '#f3e0c8', true, 'plank'), P(bar(-.95, -.7, 0, .42, c - .13, c + .13, 'y'), '#e8d5cc', false, 'block'), P(bar(.7, .95, 0, .42, c - .13, c + .13, 'y'), '#e8d5cc', false, 'block')])], x, y, z);
    put([...[[-.8, -.2], [-.25, .2], [.35, -.22], [.85, .18]].map(([a, c]) => P(loft([[.82, .06, .06, a, c], [.89, .12, .12, a, c]], 6), a > .5 ? '#6f8fc8' : C.white, false)), P(loft([[.82, .1, .16, .1, -.05], [.92, .13, .2, .1, -.05], [.96, .06, .1, .1, -.05]], 6), '#d9a05a', false),
      P(loft([[.82, .07, .07, -.55, .15], [.98, .1, .1, -.55, .15], [1.1, .05, .05, -.55, .15]], 6), C.brick, false)], x, y, z, 0, 1, small);
    const [jx, jz] = AT.jug; put([P(loft([[0, .1, .1], [.16, .22, .22], [.46, .24, .24], [.64, .09, .09], [.74, .12, .12]], 7), C.brick, true), P(loft([[0, .17, .17, .55, .1], [.34, .2, .2, .55, .1]], 7), WOOD[1], true), P(loft([[.3, .17, .17, .55, .1], [.33, .17, .17, .55, .1]], 7), '#6f8fc8', false)], jx, y, jz, 0, 1, small);
    solids.push(box(x - 1.2, x + 1.2, z - .95, z + .95, y, y + .8)); shade.box(x - 1.2, x + 1.2, z - .42, z + .42, .7, .82); shade.cast([[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]], lo - .1, hi); shade.round(jx, jz, .2, 0, .6); }
  /* the washing between two poles, at the south end where the bay is behind it */
  { const [x0, x1, z] = AT.wash, y = levelAt(x0), top = 2.3, dip = u => top - .22 * Math.sin(Math.PI * u), at = u => [x0 + (x1 - x0) * u, dip(u), z], hang = (u, w, h, tint, more = []) => { const [x, t] = at(u); return [cloth([x - w / 2, t - h, z], [x + w / 2, t - h, z], [x + w / 2, t + .02, z], [x - w / 2, t + .02, z], tint), ...more.map(([a, c, e, f]) => cloth([x + a, t - e, z], [x + c, t - e, z], [x + c, t - f, z], [x + a, t - f, z], tint))]; };
    thinly([P(bar(x0 - .05, x0 + .05, 0, top + .1, z - .05, z + .05, 'y'), WOOD[0], false), P(bar(x1 - .05, x1 + .05, 0, top + .1, z - .05, z + .05, 'y'), WOOD[0], false), ...Array.from({ length: 6 }, (_, i) => P(strut(at(i / 6), at((i + 1) / 6), .025), C.rope, false))], 0, y, 0);
    put([...hang(.13, .62, .78, C.white, [[-.56, -.31, .34, .02], [.31, .56, .34, .02]]), ...hang(.3, .5, .34, '#6f8fc8', [[-.25, -.03, 1.05, .34], [.03, .25, 1.05, .34]]), ...hang(.52, 1.35, 1.25, '#f6e6c8'), ...hang(.74, .62, .78, '#d9725a', [[-.56, -.31, .34, .02], [.31, .56, .34, .02]]), ...hang(.89, .45, .5, '#f2b530')], 0, y, 0, 0, 1, small);
    shade.box(x0 + .3, x1 - .3, z - .03, z + .03, 1.1, 2.2); }
  /* what waits for the sledge on the far bank, and the two heaps of the terrace */
  { const [[ax, az], [bx, bz]] = AT.rope; stoneAt(ax - 1.9, az - 1.5, 1.2, .8, .9, .2); stoneAt(ax - 2, az + .3, 1.1, .7, .9, -.1, '#fff4ea'); stoneAt(bx + .6, bz + 1.6, 1.2, .8, .9, .05, '#fff4ea');
    const [[cx, cz], [dx, dz]] = AT.carrier, y = levelAt(cx); put(M.heap(1.5, .7, 1), cx - 1.6, y, cz); put(M.heap(1.2, .55, 2), dx + 1.5, y, dz); shade.round(cx - 1.6, cz, 1.1, 0, .45); shade.round(dx + 1.5, dz, .9, 0, .4);
    for (const [x, z, t] of [[cx - .9, cz + .9, .3], [cx - 1.2, cz - 1, 1.1], [dx + 1, dz - .9, .7]]) put(moved([block(.42, .3, .34, '#f6e6da')], pose(0, 0, 0, t)), x, y, z); }

  /* ---------- What moves but is no person ---------- */
  /* ropes: one shape for all of them, each piece a cross of two bands from a to b */
  const cords = (() => { const n = 5, pos = new Float32Array(n * 36), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#b89468', side: THREE.DoubleSide, fog: false })); mesh.name = 'ropes'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
    return { lay(i, a, b, t = .022) { const o = i * 36, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * t, nz = dx / l * t; let k = o;
      for (const [ux, uy, uz] of [[0, t, 0], [nx, 0, nz]]) for (const [p, s] of [[a, 1], [b, 1], [b, -1], [a, 1], [b, -1], [a, -1]]) { pos[k++] = p.x + ux * s; pos[k++] = p.y + uy * s; pos[k++] = p.z + uz * s; } geo.attributes.position.needsUpdate = true; }, hide(i) { pos.fill(0, i * 36, i * 36 + 36); geo.attributes.position.needsUpdate = true; } }; })();
  /* smoke, flames, chips and dust: boxes in one shape, as the air of the land has them */
  const air = (() => { const n = 20, pos = new Float32Array(n * 108), col = new Float32Array(n * 108), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); mesh.name = 'smoke and chips'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
    const BOX = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], QUADS = [[4, 5, 6, 7, .92], [1, 0, 3, 2, .8], [5, 1, 2, 6, .74], [0, 4, 7, 3, 1], [7, 6, 2, 3, 1.06], [0, 1, 5, 4, .7]];
    return { set(i, x, y, z, s, c, spin = 0) { let k = i * 108; const cs = Math.cos(spin) * s, sn = Math.sin(spin) * s; for (const [a, b, e, f, lit] of QUADS) for (const v of [a, b, e, a, e, f]) { const [bx, by, bz] = BOX[v]; pos[k] = x + bx * cs + bz * sn; pos[k + 1] = y + by * s; pos[k + 2] = z - bx * sn + bz * cs; col[k] = c[0] * lit; col[k + 1] = c[1] * lit; col[k + 2] = c[2] * lit; k += 3; } },
      done() { geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; } }; })();
  const SMOKE = [0, 5], FLAME = [5, 3], STEAM = [8, 2], CHIP = [10, 8], DUST = [18, 2], chips = Array.from({ length: 10 }, () => ({ t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  for (let i = 0; i < 20; i++) air.set(i, 0, -50, 0, 0, [1, 1, 1]); air.done();
  /* the shadows of what moves and is no person */
  const blots = (() => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), r = g.createRadialGradient(8, 8, 2, 8, 8, 8); r.addColorStop(0, 'rgba(38,20,20,.6)'); r.addColorStop(.6, 'rgba(38,20,20,.4)'); r.addColorStop(1, 'rgba(38,20,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 16, 16);
    const map = new THREE.CanvasTexture(c); map.magFilter = THREE.NearestFilter; const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 3);
    mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'shadows of the quarry'; scene.add(mesh); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    return (i, x, y, z, w, d = w, yaw = 0) => { mesh.setMatrixAt(i, m.compose(p.set(x, y + .02, z), q.setFromAxisAngle(up, yaw), s.set(w, 1, d))); mesh.instanceMatrix.needsUpdate = true; }; })();
  /* something round that is in the way of feet and moves: the donkey, the barrow, the block on its sledge */
  const lump = (r, tall) => { const s = circle(0, -99, r, 0, tall, { cam: false }); let cells = -1; solids.push(s); return (x, y, z) => { s.x = x; s.z = z; s.x0 = x - r; s.x1 = x + r; s.z0 = z - r; s.z1 = z + r; s.y0 = y; s.y1 = y + tall; const sq = v => Math.floor(v / 2) + 512, now = sq(s.x0 - .7) + sq(s.x1 + .7) * 1024 + sq(s.z0 - .7) * 1048576 + sq(s.z1 + .7) * 1073741824; if (now !== cells) { cells = now; world.grid = null; } }; };
  const hand = new THREE.Vector3(), tip = new THREE.Vector3(), held = (w, side = 'R') => w.m.joints['prop' + side].getWorldPosition(hand);

  /* ---------- The people ---------- */
  const folk = [], W_ = {};
  function worker(id, x, z, yaw) {
    const job = { pose: 'idle', k: 0, walked: 0, moving: false, pace: 1 }, { voice, look } = LOOKS[id], m = person({ ...look, seed: folk.length * 3 + 2, style: { ...look.style, job } });
    m.poses = [...m.poses, 'quarry']; job.pace = m.gait.speed.walk;
    const a = game.actor({ id, name: NAMES[id], voice, model: m, x, z, yaw, y: levelAt(x), give: .1 }), w = { id, a, m, job, deck: { x, y: levelAt(x), z, yaw, ground: levelAt(x) }, heading: yaw, d: 0, met: false, still: false, rest: false, run: null };
    a.pose('quarry'); const live = a.update; a.update = (dt, time, who) => { if (!w.still) live(dt, time, who); };
    folk.push({ id, actor: a, spot: a.spot({ id, when: () => m.root.visible }) }); return W_[id] = w;
  }
  /* What somebody does, step after step and round again. A step: { t: seconds | to: () => [x, z] with v: metres a second | until: () => done }, pose, yaw: where he looks, rest: he may be
     left so when nobody is near, begin(), run(k, dt): k from 0 to 1, end(). He turns first and then begins. */
  function rounds(w, steps) {
    let i = 0, t = 0, from = [0, 0], s = null;
    const begin = () => { s = steps[i]; t = 0; from = [w.deck.x, w.deck.z]; if (s.to) { s.at = s.to(); s.len = Math.hypot(s.at[0] - from[0], s.at[1] - from[1]); if (s.len > .01) w.heading = Math.atan2(s.at[0] - from[0], s.at[1] - from[1]); } else if (s.yaw !== undefined) w.heading = typeof s.yaw === 'function' ? s.yaw() : s.yaw;
      w.job.pose = s.pose ?? 'idle'; w.job.k = 0; w.rest = !!s.rest; s.begin?.(); };
    return { get step() { return s; }, get i() { return i; }, reset(n = 0) { i = n; begin(); }, tick(dt) {
      if (!s) begin();
      const d = turn(w.deck.yaw, w.heading); w.deck.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * 2.6); w.job.moving = false; if (Math.abs(d) > .25) return;
      let k = 1;
      if (s.to) { const v = s.v() * dt; t += v; k = s.len > .01 ? Math.min(1, t / s.len) : 1; w.deck.x = from[0] + (s.at[0] - from[0]) * k; w.deck.z = from[1] + (s.at[1] - from[1]) * k; w.job.walked += v; w.job.moving = v > 0; }
      else if (s.until) k = s.until() ? 1 : 0; else { t += dt; k = Math.min(1, t / (s.t * (s.rest ? tempo : 1))); }
      s.run?.(k, dt); if (k >= 1) { const was = s; s.end?.(); if (s === was) { i = (i + 1) % steps.length; begin(); } } } };
  }

  /* hammer: the sledge is in her right hand, its head .82 from it. Three blows, a rest */
  { const [x, z] = AT.hammer, w = worker('hammer', x, z, N), at = { x: AT.block[0], y: levelAt(x) + 1.2, z: AT.block[1] }; let struck = false;
    thing([P(bar(-.028, .028, -.84, .14, -.028, .028), WOOD[1], false), P(bar(-.085, .085, -1, -.82, -.17, .17), C.iron, false)], 0, 0, 0, 0, w.m.joints.propR, false);
    w.run = rounds(w, [{ t: 4.8, pose: 'swing', yaw: N, begin() { struck = false; }, run(k) { const u = k * 3 % 1; w.job.k = k >= 1 ? .99 : u; if (u < HIT) struck = false; else if (!struck) { struck = true; heard('hammer', at);
      chips.forEach((c, i) => { const a = i * 2.4 + clock; c.t = 0; c.x = at.x + (i % 3 - 1) * .08; c.y = at.y; c.z = at.z; c.vx = Math.sin(a) * (1 + i % 3 * .5); c.vz = Math.cos(a) * (1 + i % 2 * .7); c.vy = 1.6 + (i % 4) * .5; }); } } },
      { t: 4.2, pose: 'lean', rest: true, run(k) { w.job.k = k; } }]); }
  /* cauldron: the ladle is in her right hand and reaches into the pot */
  { const [fx, fz] = AT.fire, w = worker('cauldron', fx + .72, fz + .68, Math.atan2(-.72, -.68));
    thing([P(bar(-.022, .022, -.6, .1, -.022, .022), WOOD[1], false), P(loft([[-.7, .06, .06], [-.6, .09, .09]], 5), '#55505e', false)], 0, 0, 0, 0, w.m.joints.propR, false);
    w.run = rounds(w, [{ t: 7.5, pose: 'stir', yaw: w.heading, run(k) { w.job.k = k * 5; } }, { t: 3.4, pose: 'taste', rest: true, run(k) { w.job.k = k; } }]); }
  /* barrow: two of them, full and empty, and only one is there. Its wheel is its middle, its handles are at 1.87 behind that */
  { const x = AT.lane, [, zn] = AT.slabsN, [, zs] = AT.slabsS, w = worker('barrow', x, zs, N), y = levelAt(x), g = new THREE.Group(), tilt = new THREE.Group(), load = slabs(6, 1).map(p => ({ ...p, m: 'plain', tint: '#f6e6da', s: placed(p.s, pose(-.08, .36, 0, 0, .78)) })), place = lump(.42, .8);
    g.add(tilt); scene.add(g); const empty = thing(moved(M.barrow(), pose(.62, 0, 0)), 0, 0, 0, 0, tilt, false), full = thing(moved([...M.barrow(), ...load], pose(.62, 0, 0)), 0, 0, 0, 0, tilt, false); let loaded = false, parked = true;
    const show = () => { full.visible = loaded; empty.visible = !loaded; }, follow = met => { if (!parked && !met) { const d = w.deck, f = 1.5; g.position.set(d.x + Math.sin(d.yaw) * (f + .62), d.y, d.z + Math.cos(d.yaw) * (f + .62)); g.rotation.y = d.yaw + Math.PI / 2; } tilt.rotation.z = parked || met ? 0 : .1; place(g.position.x - Math.sin(g.rotation.y - Math.PI / 2) * .5, g.position.y, g.position.z - Math.cos(g.rotation.y - Math.PI / 2) * .5); blots(0, g.position.x - Math.sin(g.rotation.y - Math.PI / 2) * .55, g.position.y, g.position.z - Math.cos(g.rotation.y - Math.PI / 2) * .55, 1.5, 1.1, g.rotation.y); };
    const bends = at => ({ t: 4.2, pose: 'bend', yaw: W, begin() { parked = true; }, run(k) { w.job.k = Math.abs(Math.sin(k * 3 * Math.PI)); if (k > .5 && loaded !== at) { loaded = at; show(); heard('thud', g.position); } } }), goes = (z, v) => ({ to: () => [x, z], v: () => v, pose: 'push', begin() { parked = false; } });
    w.run = rounds(w, [bends(true), goes(zn, .95), bends(false), { t: 3, rest: true }, goes(zs, 1.25), { t: 2.4, rest: true }]); w.each = follow; w.firm = true;
    w.put = () => { loaded = false; parked = false; w.deck.x = x; w.deck.z = zs; w.deck.yaw = w.heading = 0; show(); follow(); parked = true; follow(); w.run.reset(0); }; }
  /* rope: the block on its sledge is 2.3 behind him, and stays where it is when he lets go */
  { const [[ax, az], [bx, bz]] = AT.rope, w = worker('rope', ax, az, Math.PI / 2), y = levelAt(ax), place = lump(.62, .9), at = { x: 0, y: 0, z: 0 }, ring = { x: 0, y: 0, z: 0 };
    const sledge = thing([block(1.15, .78, .86), P(bar(-.75, .75, 0, .1, -.4, -.28), WOOD[1], true), P(bar(-.75, .75, 0, .1, .28, .4), WOOD[1], true), P(bar(-.6, -.48, .1, .16, -.45, .45), WOOD[0], false), P(bar(.48, .6, .1, .16, -.45, .45), WOOD[0], false), P(bar(-.6, .6, .1, .92, -.03, .03), '#b89468', false)].map((p, i) => i ? p : { ...p, s: placed(p.s, pose(0, .14, 0)) }), ax - 2.3, y, az, 0, scene, false);
    const drag = () => { const d = w.deck; sledge.position.set(d.x - Math.sin(d.yaw) * 2.3, d.y, d.z - Math.cos(d.yaw) * 2.3); sledge.rotation.y = d.yaw - Math.PI / 2; park(); }, park = () => { const p = sledge.position, a = sledge.rotation.y + Math.PI / 2; place(p.x, p.y, p.z); blots(1, p.x, p.y, p.z, 1.9, 1.5, sledge.rotation.y); ring.x = p.x + Math.sin(a) * .74; ring.y = p.y + .12; ring.z = p.z + Math.cos(a) * .74; };
    const legs = Math.round((bx - ax) / 1.3), steps = []; let said = -1;
    for (let i = 1; i <= legs; i++) steps.push({ to: () => [ax + (bx - ax) * i / legs, az + (bz - az) * i / legs], v: () => .14 + .5 * Math.sin(Math.PI * w.job.k) ** 2, pose: 'haul', run(k, dt) { const n = Math.floor(k * 3); w.job.k = k * 3 % 1; if (n !== said && k < 1) { said = n; heard('drag', sledge.position); } drag(); }, end() { said = -1; } }, { t: 5.5, rest: true, pose: 'pant' });
    steps.push({ until: () => w.d > AWAY, rest: true, pose: 'sit', yaw: Math.PI / 2, begin() { const p = sledge.position; w.deck.x = p.x + .16; w.deck.z = p.z; w.a.seat(.92); }, end() { w.a.seat(null); w.put(); } });
    w.run = rounds(w, steps); w.rope = () => { const h = held(w); cords.lay(0, h, ring); };
    w.put = () => { w.a.seat(null); w.deck.x = ax; w.deck.z = az; w.deck.yaw = w.heading = Math.PI / 2; drag(); w.run.reset(0); }; }
  /* carrier: one stone, in his arms, on the ground before him, or on the heap where it goes */
  { const [[ax, az], [bx, bz]] = AT.carrier, w = worker('carrier', ax, az, W), y = levelAt(ax), stone = thing([block(.5, .4, .4, '#f6e6da')], bx + .78, y + .3, bz, .4, scene, false), mid = [(ax + bx) / 2, (az + bz) / 2];
    const lift = (take, onto) => ({ t: 1.7, pose: 'bend', run(k) { w.job.k = Math.sin(Math.PI * k); if (k > .5 && take !== !!stone.userData.held) { stone.userData.held = take; if (take) { stone.position.set(0, -.12, .05); stone.rotation.set(0, 0, 0); w.a.carry(stone); } else { w.a.carry(null); const d = w.deck; scene.add(stone); if (onto) stone.position.set(...onto); else stone.position.set(d.x + Math.sin(d.yaw) * .52, d.y, d.z + Math.cos(d.yaw) * .52); stone.rotation.set(0, d.yaw + (onto ? .4 : 0), onto ? -.3 : 0); heard('thud', stone.position); } } } });
    const lug = to => ({ to: () => to, v: () => .5, pose: 'lug' });
    const home = [bx + .78, y + .3, bz];
    w.run = rounds(w, [{ ...lift(true), yaw: W }, lug(mid), lift(false), { t: 4.2, rest: true, pose: 'pant' }, lift(true), lug([bx, bz]), lift(false, home), { t: 3, rest: true }, { to: () => [ax, az], v: () => w.job.pace, pose: 'walk' }]);
    w.put = () => { w.a.carry(null); scene.add(stone); stone.userData.held = false; stone.position.set(...home); stone.rotation.set(0, Math.PI / 2 + .4, -.3); w.deck.x = ax; w.deck.z = az; w.deck.yaw = w.heading = W; w.run.reset(0); }; }
  /* donkey: it goes round its way, he is LEAD ahead of it with the rope in his hand. way: the points of a closed way, s: metres along it. Before the bridge it stops when it wants */
  const beast = donkey(), LEAD = 1.55;
  { scene.add(beast.root); const w = worker('donkey', AT.loop[0][0], AT.loop[0][1] - LEAD, N), place = lump(.4, 1.1), D = { x: 0, y: 0, z: 0, yaw: 0 }; folk.donkey = D;
    const heaps = [5, 2].map((n, i) => thing(Array.from({ length: n }, (_, k) => ({ ...block(.86, .56, .6, k % 2 ? '#fff4ea' : '#ffffff'), s: placed(block(.86, .56, .6).s, pose((k % 3 - 1) * .95 + (k > 2 ? .45 : 0), k > 2 ? .56 : 0, (k % 2) * .06, (k * 37 % 7 - 3) * .03)) })), AT.depot[0], levelAt(AT.depot[0]), AT.depot[1], 0, scene, false));
    const over = thing(Array.from({ length: 4 }, (_, k) => ({ ...block(.86, .56, .6, k % 2 ? '#fff4ea' : '#ffffff'), s: placed(block(.86, .56, .6).s, pose((k % 3 - 1) * .95 + (k > 2 ? .45 : 0), k > 2 ? .56 : 0, 0, (k * 37 % 7 - 3) * .04)) })), AT.heap[0], levelAt(AT.heap[0]), AT.heap[1], .3, scene, false);
    solids.push(box(AT.depot[0] - 1.4, AT.depot[0] + 1.4, AT.depot[1] - .32, AT.depot[1] + .32, levelAt(AT.depot[0]), levelAt(AT.depot[0]) + .56));
    let way = null, s = 0, link = null, mode = 'walk', left = 3, u = 0, t = 0, loaded = true, lead = LEAD, off = 0;
    const route = pts => { const len = pts.map((p, i) => Math.hypot(pts[(i + 1) % pts.length][0] - p[0], pts[(i + 1) % pts.length][1] - p[1])), total = len.reduce((a, c) => a + c, 0); return { pts, len, total }; }, ROUTES = { loop: route(AT.loop), over: route(AT.over) };
    /* where the way is at s. Below 0: on the straight piece that brings it there from where it was */
    const at = (v, o) => { if (v < 0 && link) { const k = clamp(1 + v / link.len), p0 = way.pts[0]; o.x = link.x + (p0[0] - link.x) * k; o.z = link.z + (p0[1] - link.z) * k; o.yaw = Math.atan2(p0[0] - link.x, p0[1] - link.z); return o; }
      v = (v % way.total + way.total) % way.total; let i = 0; while (v > way.len[i]) v -= way.len[i++]; const a = way.pts[i], b = way.pts[(i + 1) % way.pts.length], k = v / (way.len[i] || 1); o.x = a[0] + (b[0] - a[0]) * k; o.z = a[1] + (b[1] - a[1]) * k; o.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return o; };
    const P0 = { x: 0, z: 0, yaw: 0 }, show = dt => { at(s, P0); const y = ground(P0.x, P0.z); D.x = P0.x; D.z = P0.z; D.y += clamp(dt * 9) * (y - D.y); D.yaw += clamp(dt * 3.2) * turn(D.yaw, P0.yaw); beast.root.position.set(D.x, D.y, D.z); beast.root.rotation.y = D.yaw; place(D.x, D.y, D.z); blots(2, D.x, D.y, D.z, 1.1, 1.7, D.yaw); };
    /* the ends of the way over the bridge, where the stones go on and off */
    const stops = () => stood ? [[.05, true], [ROUTES.over.len.slice(0, UNLOAD).reduce((a, c) => a + c, 0), false]] : [];
    w.party = dt => {
      t += dt; const balk = mode === 'balk' || mode === 'tug' || mode === 'sorry';
      if (mode === 'walk') { const v = (stood ? 1 : .8) * dt, before = s; s += v; u += v / .62; left -= v; w.job.walked += v;
        for (const [at_, on] of stops()) { const a = (before % way.total + way.total) % way.total, b = a + v; if (before >= 0 && a <= at_ && b > at_ && loaded !== on) { mode = 'load'; t = 0; left = on ? 1 : 0; } }
        if (!stood && left < 0 && mode === 'walk') { mode = 'balk'; t = 0; heard('bray', D); } }
      else if (mode === 'balk' && t > 1.1) { mode = 'tug'; t = 0; } else if (mode === 'tug' && t > 5.4) { mode = 'sorry'; t = 0; } else if (mode === 'sorry' && t > 3.2 * tempo + .4) { mode = 'walk'; left = 2.6 + (clock * 7 % 4); }
      else if (mode === 'load' && t > 3.4) { loaded = !!left; beast.load(loaded); heard('thud', D); mode = 'walk'; left = 9; }
      show(dt);
      /* he: ahead of it and looking where they go, or turned to it with the rope in both hands, or beside its saddle */
      const d = w.deck, side = mode === 'load', want = side ? .1 : LEAD + (balk ? .25 : 0), by = clamp(want - lead, -dt * 1.3, dt * 1.3), across = clamp((side ? .62 : 0) - off, -dt, dt); lead += by; off += across;
      at(s + lead, P0); d.x = P0.x + Math.cos(P0.yaw) * off; d.z = P0.z - Math.sin(P0.yaw) * off;
      const shifts = Math.abs(by) + Math.abs(across) > 1e-4, back = by < 0 ? Math.PI : 0; w.heading = shifts ? P0.yaw + back : mode === 'walk' || mode === 'balk' ? P0.yaw : Math.atan2(D.x - d.x, D.z - d.z);
      d.yaw += Math.sign(turn(d.yaw, w.heading)) * Math.min(Math.abs(turn(d.yaw, w.heading)), dt * 4); w.job.moving = mode === 'walk' || shifts; if (shifts) w.job.walked += Math.abs(by) + Math.abs(across);
      w.job.pose = mode === 'walk' ? 'lead' : shifts ? 'walk' : mode === 'tug' ? 'tug' : mode === 'sorry' ? 'sad' : mode === 'load' ? 'bend' : 'idle'; w.job.k = mode === 'tug' ? t / 1.8 % 1 : mode === 'load' ? Math.abs(Math.sin(t / 3.4 * 2 * Math.PI)) : 0; w.rest = mode === 'sorry' || mode === 'load';
      beast.mode = mode === 'walk' ? 'walk' : balk && mode !== 'sorry' ? 'balk' : 'stand'; beast.u = u;
    };
    w.rope = () => { const h = held(w), j = beast.joints.head.getWorldPosition(tip); tip.y -= .1; const mid = { x: (h.x + j.x) / 2, y: Math.min(h.y, j.y) - (mode === 'tug' || mode === 'balk' ? .02 : .22), z: (h.z + j.z) / 2 }; cords.lay(1, h, mid); cords.lay(2, mid, j); };
    w.stand = () => { beast.mode = 'stand'; show(0); };
    w.put = now => { const from = { x: D.x, z: D.z }; way = stood ? ROUTES.over : ROUTES.loop; mode = 'walk'; left = 3; t = 0; loaded = true; lead = LEAD; off = 0; beast.load(true); heaps[0].visible = !stood; heaps[1].visible = stood; over.visible = stood;
      if (now || !began) { link = null; s = 0; at(0, P0); D.x = P0.x; D.z = P0.z; D.yaw = P0.yaw; D.y = ground(D.x, D.z); at(LEAD, P0); w.deck.x = P0.x; w.deck.z = P0.z; w.deck.yaw = P0.yaw; }
      else { const len = Math.hypot(way.pts[0][0] - from.x, way.pts[0][1] - from.z); link = { ...from, len: Math.max(.1, len) }; s = -link.len; }
      show(1); }; }

  /* ---------- Every frame ---------- */
  const all = Object.values(W_), reset = now => { tempo = stood ? .55 : 1; for (const w of all) { if (w.put && (now || w.id === 'donkey')) w.put(now); if (now) { w.met = false; w.a.look(null); } } };
  folk.heed = true;
  folk.after = (yes, { now = false } = {}) => { if (!!yes === stood && !now) return folk; stood = !!yes; reset(now); return folk; };
  const aboard = () => { for (const w of all) w.a.aboard(w.deck); };
  for (const w of all) w.put?.(true); W_.donkey.put(true);

  function update(dt, time, who) {
    if (!began) { began = true; aboard(); }
    clock = time;
    for (const w of all) {
      const d = w.deck, dx = who ? who.x - d.x : 20, dz = who ? who.z - d.z : 0; w.d = Math.hypot(dx, dz);
      const meets = folk.heed && !!who && Math.abs((who.y ?? 0) - d.y) < 2.2 && w.d < (w.met ? LEAVE : MEET); w.m.root.visible = w.d < GONE; if (w.id === 'donkey') beast.root.visible = w.d < GONE;
      if (meets !== w.met) { w.met = meets; w.a.look(meets ? 'hero' : null); if (meets && w.job.pose !== 'sit') w.was = w.job.pose; }
      if (w.met) { w.still = false; w.job.moving = false; if (w.job.pose !== 'sit') { w.job.pose = w.firm && w.was === 'push' ? 'push' : 'idle'; if (!w.firm) { const by = turn(d.yaw, Math.atan2(dx, dz)); d.yaw += Math.sign(by) * Math.min(Math.abs(by), dt * 3.4); } } if (w.id === 'donkey') w.stand(); }
      else { if (w.was) { w.job.pose = w.was; w.was = null; }
        w.still = w.d > FAR && w.rest; if (!w.still || w.run?.step?.until) { if (w.party) w.party(dt); else w.run.tick(dt); } }
      w.each?.(w.met);
      const y = ground(d.x, d.z); d.y += clamp(dt * 9) * (y - d.y); d.ground = y;
    }
    /* sixteen times a second: the donkey, the ropes, and what the air carries */
    const n = Math.floor(time * 16); if (n === tick) return; const step = Math.min(.2, (n - tick) / 16); tick = n;
    const dk = W_.donkey; if (dk.d < FAR + 20) { beast.strike(beast.mode ?? 'stand', time, beast.u ?? 0); dk.rope(); } if (W_.rope.d < FAR + 20) W_.rope.rope();
    const [fx, fz] = AT.fire, fy = levelAt(fx);
    for (let i = 0; i < SMOKE[1]; i++) { const k = (time / 6 + i / SMOKE[1]) % 1, g = .66 + .3 * k; air.set(SMOKE[0] + i, fx + .1 + k * 1.7 + .12 * Math.sin(k * 9 + i), fy + 1 + k * 3.8, fz + .2 * Math.sin(k * 6 + i * 2), (.07 + .17 * k) * (k > .75 ? (1 - k) * 4 : 1), [g, g * .9, g * .98], k * 3 + i); }
    for (let i = 0; i < FLAME[1]; i++) { const f = .5 + .5 * Math.sin(n * 2.4 + i * 2.1); air.set(FLAME[0] + i, fx + Math.sin(i * 2.1) * .14, fy + .14 + .1 * f, fz + Math.cos(i * 2.1) * .14, .07 + .06 * f, i ? [1, .62 + .2 * f, .18] : [1, .86, .4], n + i); }
    for (let i = 0; i < STEAM[1]; i++) { const k = (time / 2.6 + i / 2) % 1; air.set(STEAM[0] + i, fx + .12 * Math.sin(i * 3 + k * 4), fy + .86 + k * .5, fz + .1 * Math.cos(i * 3), .02 + .035 * k * (1 - k) * 4, [1, .97, .92], k * 2); }
    chips.forEach((c, i) => { if (c.t > 1.2) return void air.set(CHIP[0] + i, 0, -50, 0, 0, [1, 1, 1]); c.t += step; c.vy -= 9 * step; c.x += c.vx * step; c.y = Math.max(levelAt(c.x) + .03, c.y + c.vy * step); c.z += c.vz * step; if (c.y < levelAt(c.x) + .04) c.vx = c.vz = 0;
      const dust = i >= 8; air.set(CHIP[0] + i, dust ? AT.block[0] + (i - 8.5) * .3 * c.t : c.x, dust ? levelAt(AT.block[0]) + 1.2 + c.t * .5 : c.y, dust ? AT.block[1] : c.z, dust ? (.06 + .2 * c.t) * (c.t < .9 ? 1 : 0) : .035 + (i % 3) * .012, dust ? [.98, .93, .88] : [1, .97, .9], c.t * 9 + i); });
    air.done();
  }
  return { api: { folk }, points: {}, update };
}

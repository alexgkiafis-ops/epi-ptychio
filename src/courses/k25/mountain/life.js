/* The people of the quarry who break and carry stone with their hands, because a hand asks nobody (yesterday every machine got stuck asking the Tower), and what lives
   around them: the fire with the pot from which all will eat at eight, the table laid under a cloth against the sun, the washing, the tools, the donkey. Contract of the Mountain, 1 and 3.
   What each of them does is what he says he does (docs/script-mountain.md, «Όποιος φαίνεται, απαντάει»), before the bridge stands and after it. test/mountain-life.test.js.

     createLife(kit) → { api: { folk }, points: {}, update(dt, time, who) }
       room.folk                 [{ id, actor, spot, job }…]   hammer barrow carrier donkey cauldron rope. spot: actor.spot() without a `do`: the flow gives the words,
                                 spots.push({ ...f.spot, do: () => tell(f.actor, room.folk.say(f.id)) }). The names over their heads are NAMES below: actor.name and spot.title.
                                 job: { pose, k… } what he does now
       room.folk.say             the flow's own: id => lines. Nothing here reads it, nobody here says a word
       room.folk.after(yes, { now })   the bridge stands. By itself it happens when game.shared.lit.bridge turns true. now: everybody is at once where his new work begins. Otherwise he
                                 finishes what he has in his hands and goes there on his feet. Safe twice, backwards and in the middle of anything
       room.folk.donkey          { x, y, z } of the animal, kept up to date
       room.folk.heed            true. false: nobody stops for him, for the seconds in which the camera is not his
     kit.heard(what, at)         'hammer' as the sledge meets the wedge, 'thud' a stone is put down or taken up, 'bray' the donkey says no, 'rope' the rope of the crane is let go

   WHO DOES WHAT, each in a rhythm with a rest in it. Whoever the player comes near stops, turns to him and waits until he has gone (MEET, LEAVE): so nobody walks into him. Who has something
   in his hands that he cannot let go of stays as he is and turns only his head.
     hammer    a vixen at a block beside the road: three blows on the wedges in its split, chips fly, she leans on the sledge and wipes her brow
     barrow    a frog with the flat stones, the d of the road: he loads in the south, pushes them up his lane, lays them on the stack by the road and draws the barrow back. After: those that
               are left go back
     carrier   a mouse who takes a stone as big as himself onto his back, from one like it on a ledge, carries it to the heap by the road where the crane should fetch it, with a halt on the way,
               and lays it on one like it. After: he goes over the bridge and up the stairs, sits at the edge of the terrace and looks
     donkey    a cat who leads a small donkey with a stone at each side of its saddle. It stops when it wants: she pulls, gives up, and then it goes by itself. After: it goes over the bridge,
               its stones stay on the far bank and it comes back for more. The heap here gets small and one grows over there
     cauldron  a boar who stirs the pot, and wipes his brow
     rope      a bulldog who holds a rope of the crane with his whole weight, since yesterday. Now and then it draws him a hand's width over the ground. After: he lets go, the rope swings to the
               mast, nothing falls, and he sits down on a stone and shakes his hands out
   WHAT IT COSTS, measured: a person is one skinned shape of 570 to 660 triangles in one call, and as much again for his black rim, which goes away from RIM (13 m) on, where it is thinner than a
   dot. The donkey is a rig of its own. All ropes are one shape, all smoke, flames and chips one, all shadows of what moves one. What stands still is in the batches of the land.
   Beyond FAR (40 m) somebody goes on to the next rest of his work and then stands as he is, until one comes near. Beyond GONE he is not drawn. Where everybody stands is AT: change it there. */
import * as THREE from 'three';
import { box, circle } from '../../../engine/physics.js';
import { paint } from '../../../engine/paint.js';
import { rig } from '../../../engine/rig.js';
import { loft, placed, pose, shape } from '../../../engine/shapes.js';
import { person } from '../../../people/people.js';
import { POSE } from '../../../people/poses.js';
import { C, levelAt } from './look.js';
import { P, bar, moved, strut } from './props.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180, N = Math.PI, W = -Math.PI / 2, E = Math.PI / 2, RIM = 13, FAR = 40, GONE = 115, MEET = 3.1, LEAVE = 4.3;
const ease = k => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

/* ---------- Where everybody stands (x, z). Our bank south of the road, the far bank south of the stairs, the terrace ---------- */
export const AT = {
  block: [35.6, 6.3], hammer: [35.6, 8.17], rubble: [35.3, 4.5], depot: [38.3, 5.6], rack: [39.3, 12.6],
  lane: 32.3, slabsN: [31.15, 10.6], slabsS: [31.15, 21.6],
  loop: [[33.8, 22.4], [33.8, 11.2], [34.35, 10.65], [34.9, 11.2], [34.9, 22.4], [34.35, 22.95]],
  /* from the heap by the road over the bridge along its south side, round on the far bank where the stones come off (UNLOAD), and back */
  over: [[38.4, 7.7], [37.65, 7.1], [36.95, 7.7], [36.6, 9.4], [34.4, 9.9], [33.8, 6.4], [33, 2.7], [30.4, 1.1], [8.9, 1.15], [7.7, 3], [6.6, 5.6], [5.6, 5], [6.9, 2.4], [8.9, 1.15], [30.4, 1.1], [33.2, 2.9], [34, 6.6], [34.3, 10.5], [36.4, 10.6], [38.4, 9.4]],
  heap: [6.2, 7.2], fire: [36.9, 16.6], table: [37.4, 22.2], jug: [36.05, 23.7], wash: [32.9, 38.5, 26.4],
  /* the head of the mast of the crane (bridge.js, MAST), who holds its rope, and the stone on which he sits when he has let go */
  mast: [33.5, 10.55, -3.25], hold: [31.9, 5.4], stool: [31.5, 7.1],
  /* the stone on whose edge the next one waits, the end of the heap by the road where it goes, and the seat on the terrace with the way there */
  ledge: [38.3, 15.35], off: [37.35, 5.6], seat: [-7.3, 15.3], up: [[37.2, 9.7], [33.9, 9.6], [33.5, 3.1], [29.6, 1.15], [8.7, 1.15], [8.9, 8.4], [8.7, 12.2], [-6.4, 12.2], [-7.7, 14.6]]
}, UNLOAD = 10;
/* how high the heads of the wedges are; how high a stone lies that goes onto a back, how far behind his middle, where it is on his back, how much nearer to him than the middle of what it lies on, and how large it is; which way somebody on the stool looks: to the bridge */
export const WEDGE = .8, REST = .36, BACK = .35, ONBACK = [0, .055, -BACK], EDGE = .09, LOAD = [.58, .44, .42], SEES = Math.atan2(24 - AT.stool[0], -AT.stool[1]);
const NAMES = { hammer: 'Ρήνα', barrow: 'Θανάσης', carrier: 'Φώτης', donkey: 'Λίτσα', cauldron: 'Μπάμπης', rope: 'Γιάννος' };
/* Animals of this world, no two alike and none like Δέσπω (goat), Σταύρος (hedgehog), Μήτσος (bear), Ελευθερία (donkey) or the driver (tortoise). */
const LOOKS = {
  hammer: { voice: { like: 'dog', pitch: 1.25 }, look: { species: 'fox', build: ['student', { tall: 1.7, round: .38, arms: 1.08 }], fur: '#d9783c', alt: '#fbeede', top: ['vest', '#5d7fa3', '#f3e2c8'], bottom: ['skirt', '#6a4a7a'], shoes: ['boots', '#4a3a30'], extras: ['bun', 'scarf'], scarf: '#e0a82e', scarf2: '#c8322a', hair: '#a8502a', face: { lids: .22, frown: .2 } } },
  barrow: { voice: 'frog', look: { species: 'frog', build: ['short', { tall: 1.3, round: .85, arms: 1.1 }], fur: '#7aa85a', alt: '#e6e8a8', top: ['tee', '#c9785f'], bottom: ['shorts', '#5a4a3a'], extras: ['cap'], hat: '#f3e2c8', hat2: '#b2603c', face: { lids: .3 } } },
  carrier: { voice: { like: 'mouse', pitch: 1.1 }, look: { species: 'mouse', build: ['short', { tall: 1.08, round: .45, head: .4 }], fur: '#b9a89a', alt: '#f6e6da', top: ['tee', '#6f8fc8'], bottom: ['trousers', '#7a5a3a'], shoes: ['boots', '#4a3a30'], extras: ['beanie'], hat: '#c8322a', hat2: '#f3e2c8', face: { lids: .12, frown: -.3 } } },
  donkey: { voice: { like: 'thought', pitch: .94 }, look: { species: 'cat', build: ['student', { tall: 1.62, round: .4 }], fur: '#e2b06a', alt: '#fff3e0', top: ['shirt', '#7a9a6a'], bottom: ['skirt', '#5a6a7a'], shoes: ['boots', '#5a3a22'], extras: ['cap', 'scarf'], hat: '#e8c887', hat2: '#8a5a3a', scarf: '#c8322a', scarf2: '#f3e2c8', face: { lids: .38, frown: -.15 } } },
  cauldron: { voice: 'pig', look: { species: 'pig', build: ['round', { tall: 1.56 }], fur: '#f0b2a6', alt: '#fbd9d0', top: ['apron', '#f3e8da', '#c8322a'], bottom: ['trousers', '#5a4a6a'], shoes: ['boots', '#4a3a30'], extras: ['beanie', 'moustache'], hat: '#f6f0e6', hat2: '#e2d6c8', hair: '#7a4a3a', face: { lids: .3, frown: -.1 } } },
  rope: { voice: { like: 'bear', pitch: 1.1 }, look: { species: 'bulldog', build: ['broad', { tall: 1.78, round: .82 }], fur: '#c9b08a', alt: '#f6ead6', top: ['tee', '#f3e8da'], bottom: ['trousers', '#4a4a62'], shoes: ['boots', '#2a2430'], extras: ['lanyard'], lanyard: '#c8322a', face: { lids: .4, frown: .3 } } }
};

/* ---------- How they hold themselves at work. An arm is turned against the chest: whoever leans forwards by 30 and wants it level before him raises it by 120.
    One pose for all, 'quarry': it hands over to what its owner does now (look.style.job, the same object its worker holds).
   Whoever walks moves his legs by the metres he has gone (job.walked), so that the feet of the slowest do not skate ---------- */
const arms = (q, l, r = l) => { for (let i = 0; i < 4; i++) { q.aL[i] = l[i]; q.aR[i] = r[i]; } };
const walks = (q, t, S, j) => j.moving ? POSE.walk(q, j.walked / j.pace * 1.0, S) : POSE.idle(q, t, S);
const DO = {
  /* k: one blow. Up over the head, a breath, down on the wedge at HIT, and a moment with the head of the sledge on it. Both hands on the handle: see tool() for where that points */
  swing(q, t, S, j) { POSE.idle(q, t, S); const u = raised(j.k), m = (a, c) => a + (c - a) * u; arms(q, BLOW.hit[0].map((a, i) => m(a, BLOW.top[0][i])), BLOW.hit[1].map((a, i) => m(a, BLOW.top[1][i]))); q.lean = m(26, -10); q.hy = m(.9, .975); q.pelvis[0] = m(6, -4); q.fL[2] = .26; q.fR[2] = -.2; q.head[0] = m(8, -8); q.brow = j.k > HIT && j.k < HIT + .1 ? .6 : 0; },
  /* the head of the sledge on the ground before her, a hand to her brow */
  lean(q, t, S, j) { POSE.idle(q, t, S); const wipe = Math.sin(Math.PI * clamp(j.k * 2.2)); arms(q, [18 + 69 * wipe, 12 - 39 * wipe, 14 + 81 * wipe, 30], [8, 9, 123, -10]); q.head[0] = 6 * wipe; q.head[2] = -5 * wipe; q.lean = 5; },
  push(q, t, S, j) { walks(q, t, S, j); arms(q, [2, 19, 122, -10], [0, 11, 129, -10]); q.lean = 14; q.hy -= .035; q.head[0] = -5; },
  /* between the handles with his back to them */
  pull(q, t, S, j) { walks(q, t, S, j); arms(q, [-58, 12, 126, -10], [-58, 4, 128, -10]); q.lean = 9; q.hy -= .035; },
  /* k: how deep. For whoever lifts, lays down, loads */
  bend(q, t, S, j) { POSE.idle(q, t, S); const k = j.k; q.lean = 6 + 60 * k; q.hy = .975 - .2 * k; q.pelvis[0] = 9 * k; arms(q, [30 + 42 * k, 6, 14, 6]); q.head[0] = 8 * k; },
  /* a stone on his back that is heavier than he is. k from 0, upright with bent knees and the stone still on what stands behind him, to 1, under it */
  heave(q, t, S, j) { POSE.idle(q, t, S); load(q, j.k); },
  lug(q, t, S, j) { walks(q, t, S, j); const hy = q.hy; load(q, 1); q.hy += hy - .975; q.roll += 5 * Math.sin(j.walked * 5); q.brow = -.4; q.mouth = .4; },
  burden(q, t, S) { POSE.idle(q, t, S); load(q, 1); const b = Math.sin(t * 5.2); q.hy -= .03 + .012 * b; q.lean += 1.5 * b; q.mouth = .5 + .3 * b; q.brow = .3; q.roll += 1.6 * Math.sin(t * 2.3); },
  pant(q, t, S) { POSE.idle(q, t, S); const b = Math.sin(t * 5.2); q.lean = 33 + 3 * b; q.hy = .9; arms(q, [37, 9, 5, 0]); q.squash = 1 + .05 * b; q.mouth = .5 + .3 * b; q.head[0] = 12; },
  lead(q, t, S, j) { walks(q, t, S, j); if (j.moving) { for (let i = 0; i < 4; i++) q.aR[i] = [-36, 10, 8, 0][i]; q.twist -= 9; } },
  /* k: one heave. Feet apart, leaning away from what will not come */
  tug(q, t, S, j) { POSE.idle(q, t, S); const k = Math.sin(Math.PI * j.k) ** 2; q.lean = -13 - 13 * k; arms(q, [60 - 9 * k, -9, 18 + 34 * k, 10]); q.fL[2] = .26; q.fR[2] = -.2; q.hy = .93 - .05 * k; q.brow = .4 * k; q.frown = .6; },
  /* on a rope that goes up before him, with his whole weight and his heels in the ground. k: how far it has him */
  hold(q, t, S, j) { POSE.idle(q, t, S); const k = j.k, b = Math.sin(t * 2.1); arms(q, ...ROPE); q.lean = -4 + b; q.hy = .9; q.pelvis[0] = -4; q.fL[2] = .3; q.fR[2] = -.05; q.head[0] = 6; q.brow = .25 + .5 * k; q.frown = .5; q.mouth = .15 + .3 * k; },
  /* k: his hands open, his arms go up, and he looks what will fall */
  letgo(q, t, S, j) { POSE.idle(q, t, S); const k = ease(clamp(j.k * 3)) * (1 - ease(clamp(j.k * 3 - 2))); arms(q, [104 + 30 * k, 14 + 26 * k, 22, 0]); q.lean = -8 * k; q.head[0] = -14; q.brow = -1; q.mouth = .5 * k; },
  walk: (q, t, S, j) => walks(q, t, S, j),
  sad(q, t, S) { POSE.sad(q, t, S); },
  /* k: rounds of the ladle: the hand goes round over the pot, tool() keeps the ladle in it */
  stir(q, t, S, j) { POSE.idle(q, t, S); const a = j.k * TAU, c = Math.cos(a), s = Math.sin(a); arms(q, STIR[0], STIR[1].map((v, i) => v + STIR[2][i] * c + STIR[3][i] * s)); q.lean = 14 + 2 * c; q.twist = 5 * s; q.head[0] = 13; },
  /* the ladle rests on the rim, a sleeve goes over the brow */
  taste(q, t, S, j) { POSE.idle(q, t, S); const wipe = Math.sin(Math.PI * clamp(j.k * 1.6)); arms(q, [18 + 60 * wipe, 12 + 14 * wipe, 14 + 136 * wipe, 30], STIR[1]); q.lean = 9; q.head[0] = -6; },
  /* the ladle upright in the hand */
  ladle(q, t, S) { POSE.idle(q, t, S); arms(q, [2, 9, 16, 12], [20, 8, 74, 10]); },
  /* on a stone, and every now and then the hands that have held on since yesterday are shaken out */
  sit(q, t, S, j) { POSE.sit(q, t, S); if (j.tired && t * .11 % 1 < .3) { const f = 16 * Math.sin(t * 17); arms(q, [44, 16, 46 + f, 10], [44, 16, 46 - f, 10]); q.head[0] = 8; } },
  idle(q, t, S) { POSE.idle(q, t, S); }
}, HIT = .68, raised = k => k < .42 ? ease(k / .42) : k < .58 ? 1 : k < HIT ? 1 - ((k - .58) / (HIT - .58)) ** 2 : 0;
/* Found by trying: with these angles the hands are where the work is ([left], [right]) */
const BLOW = { hit: [[17, -26, 92, 33], [53, -22, 74, 4]], top: [[145, -25, 1, 6], [163, -7, 0, -3]] }, LEVEL = 8, STIR = [[14, 24, 62, 40], [103, -15, 36, 8], [9, 0, -22, -6], [14, -13, -27, 0]], ROPE = [[22, -29, 70, 27], [81, -33, 1, 0]];
function load(q, k) { const m = (a, c) => a + (c - a) * ease(k); q.lean = m(0, 44); q.hy = m(.94, .93); q.pelvis[0] = m(0, 12); q.fL[0] = q.fR[0] = .06; q.head[0] = m(0, -14); arms(q, [m(-60, -68), 19, m(34, 55), -8], [m(-72, -77), 11, m(54, 70), -7]); }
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
  const { game, scene, solids, mat, M, shade, put, thinly, thing, stone, heard } = kit, world = kit.world, WOOD = M.WOOD, IRON = M.IRON, CUT = M.CUT, small = { small: true };
  const up = kit.STAIRS, tread = (up.x1 - up.x0) / up.n;
  const ground = (x, z) => stood && x > 10 && x < 29 && Math.abs(z) < 1.75 ? kit.room?.bridge?.height?.(x) ?? 0 : x > up.x0 && x < up.x1 && z > up.z0 && z < up.z1 ? up.rise * Math.ceil((up.x1 - x) / tread) : levelAt(x, z);
  const lit = () => !!game.shared?.lit?.bridge;
  let was = lit(), stood = was, tempo = stood ? .55 : 1, began = false, tick = -1, clock = 0;

  /* ---------- What stands still: into the batches of the land, with its shadow and its place for the feet ---------- */
  const block = (w, h, d, tint = '#ffffff') => P(bar(-w / 2, w / 2, 0, h, -d / 2, d / 2, 'y'), tint, true, 'block');
  const cloth = (a, c, e, f, tint) => P(shape(tri => { const q = (p, r, s, u) => { tri([...p, 0, 0], [...r, 1, 0], [...s, 1, 1]); tri([...p, 0, 0], [...s, 1, 1], [...u, 0, 1]); }; q(a, c, e, f); q(f, e, c, a); }, { flat: true }), tint, false);
  /* the block she splits: a row of iron wedges in the cut, and the two halves a finger apart */
  { const [x, z] = AT.block, y = levelAt(x), h = WEDGE - .14;
    put([P(bar(-1, -.02, 0, h, -.55, .55, 'y'), '#ffffff', true, 'block'), P(bar(.02, 1, 0, h - .03, -.55, .55, 'y'), '#fff4ea', true, 'block'), P(bar(-.02, .02, 0, h - .1, -.52, .52, 'yY'), C.seam, false), ...[-.34, 0, .34].map(w => P(bar(-.045, .045, h - .15, WEDGE, w - .05, w + .05), IRON[0], false))], x, y, z);
    solids.push(box(x - 1, x + 1, z - .55, z + .55, y, y + h)); shade.box(x - 1, x + 1, z - .55, z + .55, 0, h);
    const [rx, rz] = AT.rubble; put(M.heap(.95, .45, 2), rx, y, rz); put(M.heap(.55, .28, 1), rx + 1.5, y, rz - .2); shade.round(rx, rz, .75, 0, .3); }
  /* the tools, leaning on a rail between two posts: two picks, a crowbar, a spare sledge */
  { const [x, z] = AT.rack, y = levelAt(x), lean = (dz, long, head) => [P(strut([-.5, 0, dz], [.03, long, dz], .05), WOOD[1], false), ...head.map(([c, e, f, t]) => P(strut([.03, long + c, dz - e], [.03, long + f, dz + e], t), IRON[0], false))];
    put([P(bar(-.05, .05, 0, 1.2, -1.05, -.95, 'y'), WOOD[0], false), P(bar(-.05, .05, 0, 1.2, .95, 1.05, 'y'), WOOD[0], false), P(bar(-.04, .04, 1.06, 1.14, -1.15, 1.15), WOOD[1], false),
      ...lean(-.62, 1.42, [[-.03, .3, -.1, .07], [-.1, .3, -.03, .07]]), ...lean(-.2, 1.38, [[-.03, .28, -.1, .07], [-.1, .28, -.03, .07]]), ...lean(.25, 1.6, []), ...lean(.65, 1.3, [[-.02, .13, -.02, .15]])], x, y, z, 0, 1, small); shade.box(x - .5, x + .05, z - 1.05, z + 1.05, 0, 1.1); }
  /* the flat stones of the road, two stacks, and what waits at our end of the road for the bridge */
  const slabs = (n, seed = 0) => Array.from({ length: n }, (_, i) => { const dx = ((i * 7 + seed) % 5 - 2) * .025, dz = ((i * 3 + seed) % 4 - 1.5) * .03; return P(bar(-.52 + dx, .52 + dx, i * .1, i * .1 + .09, -.34 + dz, .34 + dz, 'y'), i % 3 === 1 ? '#fbe6dc' : '#ffffff', i % 2 === (n - 1) % 2, 'block'); });
  for (const [[x, z], n] of [[AT.slabsN, 4], [AT.slabsS, 7]]) { const y = levelAt(x); put(slabs(n, n), x, y, z); put(slabs(n - 3, n + 2), x, y, z + (n > 6 ? -1 : 1) * .95, .08); solids.push(box(x - .55, x + .55, z - (n > 6 ? 1.35 : .4), z + (n > 6 ? .4 : 1.35), y, y + n * .1)); shade.box(x - .52, x + .52, z - .4, z + .4, 0, n * .1); }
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
    thinly([...[[-w, -d, hi], [w, -d, hi], [-w, d, lo], [w, d, lo]].flatMap(([a, c, h]) => [P(bar(a - .05, a + .05, 0, h + .12, c - .05, c + .05, 'y'), WOOD[0], false), P(strut([a, h, c], [a + Math.sign(a) * .15, 0, c + Math.sign(c) * 1.15], .03), C.rope, false)])], x, y, z);
    put([P(bar(-1.2, 1.2, .76, .82, -.42, .42), '#ffffff', true, 'plank'), ...[-.85, .85].flatMap(a => [P(strut([a, 0, -.36], [a, .76, .2], .07), WOOD[0], false), P(strut([a, 0, .36], [a, .76, -.2], .07), WOOD[0], false)]),
      ...[-.78, .78].flatMap(c => [P(bar(-1.1, 1.1, .42, .48, c - .15, c + .15), '#f3e0c8', true, 'plank'), P(bar(-.95, -.7, 0, .42, c - .13, c + .13, 'y'), '#e8d5cc', false, 'block'), P(bar(.7, .95, 0, .42, c - .13, c + .13, 'y'), '#e8d5cc', false, 'block')])], x, y, z);
    put([...[[-.8, -.2], [-.25, .2], [.35, -.22], [.85, .18]].map(([a, c]) => P(loft([[.82, .06, .06, a, c], [.89, .12, .12, a, c]], 5), a > .5 ? '#6f8fc8' : C.white, false)), P(loft([[.82, .1, .16, .1, -.05], [.92, .13, .2, .1, -.05], [.96, .06, .1, .1, -.05]], 6), '#d9a05a', false),
      P(loft([[.82, .07, .07, -.55, .15], [.98, .1, .1, -.55, .15], [1.1, .05, .05, -.55, .15]], 6), C.brick, false)], x, y, z, 0, 1, small);
    const [jx, jz] = AT.jug; put([P(loft([[0, .1, .1], [.16, .22, .22], [.46, .24, .24], [.64, .09, .09], [.74, .12, .12]], 6), C.brick, false), P(loft([[0, .17, .17, .55, .1], [.34, .2, .2, .55, .1]], 6), WOOD[1], false), P(loft([[.3, .17, .17, .55, .1], [.35, .17, .17, .55, .1]], 6), '#6f8fc8', false)], jx, y, jz, 0, 1, small);
    solids.push(box(x - 1.2, x + 1.2, z - .95, z + .95, y, y + .8)); shade.box(x - 1.2, x + 1.2, z - .42, z + .42, .7, .82); shade.cast([[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]], lo - .1, hi); shade.round(jx, jz, .2, 0, .6); }
  /* the washing between two poles, at the south end where the bay is behind it */
  { const [x0, x1, z] = AT.wash, y = levelAt(x0), top = 2.3, dip = u => top - .22 * Math.sin(Math.PI * u), at = u => [x0 + (x1 - x0) * u, dip(u), z], hang = (u, w, h, tint, more = []) => { const [x, t] = at(u); return [cloth([x - w / 2, t - h, z], [x + w / 2, t - h, z], [x + w / 2, t + .02, z], [x - w / 2, t + .02, z], tint), ...more.map(([a, c, e, f]) => cloth([x + a, t - e, z], [x + c, t - e, z], [x + c, t - f, z], [x + a, t - f, z], tint))]; };
    thinly([P(bar(x0 - .05, x0 + .05, 0, top + .1, z - .05, z + .05, 'y'), WOOD[0], false), P(bar(x1 - .05, x1 + .05, 0, top + .1, z - .05, z + .05, 'y'), WOOD[0], false), ...Array.from({ length: 6 }, (_, i) => P(strut(at(i / 6), at((i + 1) / 6), .025), C.rope, false))], 0, y, 0);
    put([...hang(.13, .62, .78, C.white, [[-.56, -.31, .34, .02], [.31, .56, .34, .02]]), ...hang(.3, .5, .34, '#6f8fc8', [[-.25, -.03, 1.05, .34], [.03, .25, 1.05, .34]]), ...hang(.52, 1.35, 1.25, '#f6e6c8'), ...hang(.74, .62, .78, '#d9725a', [[-.56, -.31, .34, .02], [.31, .56, .34, .02]]), ...hang(.89, .45, .5, '#f2b530')], 0, y, 0, 0, 1, small);
    shade.box(x0 + .3, x1 - .3, z - .03, z + .03, 1.1, 2.2); }
  /* the stone where he sits when he has let go of the rope, the one from whose edge the small one takes his load, and the seat at the edge of the terrace, with the whole quarry before it */
  stone(...AT.stool, .92, .46, .64, SEES, 0, '#fff4ea'); stone(...AT.ledge, .95, REST, .6, .04); put(moved([block(...LOAD, '#f6e6da')], pose(0, REST, -EDGE)), AT.ledge[0], 0, AT.ledge[1], 0, 1, small); stone(...AT.seat, .95, .46, .66, E, levelAt(...AT.seat), '#fff4ea');

  /* ---------- What moves but is no person ---------- */
  /* ropes: one shape for all of them, each piece a cross of two bands from a to b */
  const cords = (() => { const n = 5, pos = new Float32Array(n * 36), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#b89468', side: THREE.DoubleSide, fog: false })); mesh.name = 'ropes'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
    return { lay(i, a, b, t = .022) { const o = i * 36, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * t, nz = dx / l * t; let k = o;
      for (const [ux, uy, uz] of [[0, t, 0], [nx, 0, nz]]) for (const [p, s] of [[a, 1], [b, 1], [b, -1], [a, 1], [b, -1], [a, -1]]) { pos[k++] = p.x + ux * s; pos[k++] = p.y + uy * s; pos[k++] = p.z + uz * s; } geo.attributes.position.needsUpdate = true; }, hide(i) { pos.fill(0, i * 36, i * 36 + 36); geo.attributes.position.needsUpdate = true; } }; })();
  /* smoke, flames, chips and dust: boxes in one shape, as the air of the land has them */
  const air = (() => { const n = 21, pos = new Float32Array(n * 108), col = new Float32Array(n * 108), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); mesh.name = 'smoke and chips'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
    const BOX = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], QUADS = [[4, 5, 6, 7, .92], [1, 0, 3, 2, .8], [5, 1, 2, 6, .74], [0, 4, 7, 3, 1], [7, 6, 2, 3, 1.06], [0, 1, 5, 4, .7]];
    return { set(i, x, y, z, s, c, spin = 0) { let k = i * 108; const cs = Math.cos(spin) * s, sn = Math.sin(spin) * s; for (const [a, b, e, f, lit] of QUADS) for (const v of [a, b, e, a, e, f]) { const [bx, by, bz] = BOX[v]; pos[k] = x + bx * cs + bz * sn; pos[k + 1] = y + by * s; pos[k + 2] = z - bx * sn + bz * cs; col[k] = c[0] * lit; col[k + 1] = c[1] * lit; col[k + 2] = c[2] * lit; k += 3; } },
      done() { geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; } }; })();
  const SMOKE = [0, 6], FLAME = [6, 3], STEAM = [9, 2], CHIP = [11, 10], chips = Array.from({ length: 10 }, () => ({ t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  for (let i = 0; i < 21; i++) air.set(i, 0, -50, 0, 0, [1, 1, 1]); air.done();
  /* the shadows of what moves and is no person */
  const blots = (() => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), r = g.createRadialGradient(8, 8, 2, 8, 8, 8); r.addColorStop(0, 'rgba(38,20,20,.6)'); r.addColorStop(.6, 'rgba(38,20,20,.4)'); r.addColorStop(1, 'rgba(38,20,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 16, 16);
    const map = new THREE.CanvasTexture(c); map.magFilter = THREE.NearestFilter; const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 3);
    mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'shadows of the quarry'; scene.add(mesh); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    return (i, x, y, z, w, d = w, yaw = 0) => { mesh.setMatrixAt(i, m.compose(p.set(x, y + .02, z), q.setFromAxisAngle(up, yaw), s.set(w, 1, d))); mesh.instanceMatrix.needsUpdate = true; }; })();
  /* something round that is in the way of feet and moves: the donkey, the barrow, the block on its sledge */
  const lump = (r, tall) => { const s = circle(0, -99, r, 0, tall, { cam: false }); let cells = -1; solids.push(s); return (x, y, z) => { s.x = x; s.z = z; s.x0 = x - r; s.x1 = x + r; s.z0 = z - r; s.z1 = z + r; s.y0 = y; s.y1 = y + tall; const sq = v => Math.floor(v / 2) + 512, now = sq(s.x0 - .7) + sq(s.x1 + .7) * 1024 + sq(s.z0 - .7) * 1048576 + sq(s.z1 + .7) * 1073741824; if (now !== cells) { cells = now; world.grid = null; } }; };
  const DOWN = new THREE.Vector3(0, -1, 0), hand = new THREE.Vector3(), tip = new THREE.Vector3(), held = (w, side = 'R') => w.m.joints['prop' + side].getWorldPosition(hand);

  /* ---------- The people ---------- */
  const folk = [], W_ = {};
  function worker(id, x, z, yaw) {
    const job = { pose: 'idle', k: 0, walked: 0, moving: false, pace: 1 }, { voice, look } = LOOKS[id], m = person({ ...look, seed: folk.length * 3 + 2, style: { ...look.style, job } });
    m.poses = [...m.poses, 'quarry']; job.pace = m.gait.speed.walk;
    const a = game.actor({ id, name: NAMES[id], voice, model: m, x, z, yaw, y: levelAt(x), give: .1 }), w = { id, a, m, job, deck: { x, y: levelAt(x), z, yaw, ground: levelAt(x) }, heading: yaw, d: 0, met: false, still: false, rest: false, fresh: 1, run: null };
    a.pose('quarry'); const live = a.update; a.update = (dt, time, who) => { if (!w.still || w.fresh > 0) { live(dt, time, who); if (w.d < FAR + 20) { w.tool?.(); w.rope?.(); } } w.fresh -= dt; };
    folk.push({ id, actor: a, job, spot: a.spot({ id, when: () => m.root.visible }) }); return W_[id] = w;
  }
  /* What somebody does, step after step and round again. A step: { t: seconds | to: () => [x, z] with v: metres a second | until: () => done }, pose, yaw: where he looks, rest: he may be
     left so when nobody is near, begin(), run(k, dt): k from 0 to 1, end(). He turns first and then begins. */
  function rounds(w, steps) {
    let i = 0, t = 0, from = [0, 0], s = null;
    const begin = () => { s = steps[i]; t = 0; from = [w.deck.x, w.deck.z]; if (s.to) { s.at = s.to(); s.len = Math.hypot(s.at[0] - from[0], s.at[1] - from[1]); if (s.len > .01) w.heading = Math.atan2(s.at[0] - from[0], s.at[1] - from[1]); } else if (s.yaw !== undefined) w.heading = typeof s.yaw === 'function' ? s.yaw() : s.yaw;
      w.job.pose = s.pose ?? 'idle'; w.job.k = 0; w.rest = !!s.rest; s.begin?.(); };
    const me = { get step() { return s; }, reset(n = 0) { i = n; begin(); }, tick(dt) {
      if (!s) begin();
      const d = turn(w.deck.yaw, w.heading); w.deck.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * 2.6); w.job.moving = false; if (Math.abs(d) > .25) return;
      let k = 1;
      if (s.to) { const v = s.v() * dt; t += v; k = s.len > .01 ? Math.min(1, t / s.len) : 1; w.deck.x = from[0] + (s.at[0] - from[0]) * k; w.deck.z = from[1] + (s.at[1] - from[1]) * k; w.job.walked += v; w.job.moving = v > 0; }
      else if (s.until) k = s.until() ? 1 : 0; else { t += dt; k = Math.min(1, t / (s.t * (s.rest ? tempo : 1))); }
      s.run?.(k, dt); if (k >= 1) { s.end?.(); if (w.run === me) { i = (i + 1) % steps.length; begin(); } } } };
    return me;
  }

  /** What somebody has in the right hand points the way it has to, whatever the hand does: from the hand to a place, or up from level ahead by an angle (degrees). */
  const aims = (w, tool, x, y, z) => { const j = w.m.joints.propR; j.updateWorldMatrix(true, false); tool.quaternion.setFromUnitVectors(DOWN, j.worldToLocal(tip.set(x, y, z)).normalize()); };
  const angled = (w, tool, a) => { const h = held(w), r = w.m.root.rotation.y, c = Math.cos(a * RAD); aims(w, tool, h.x + Math.sin(r) * c, h.y + Math.sin(a * RAD), h.z + Math.cos(r) * c); };
  /* on the front edge of a stone .46 high, so that the shins are before it and not in it */
  const sits = (w, [x, z], yaw, by) => { w.a.seat(.46); w.deck.x = x + Math.sin(yaw) * by; w.deck.z = z + Math.cos(yaw) * by; };
  /* hammer: three blows, a rest. The head of the sledge is .91 from her right hand */
  { const [x, z] = AT.hammer, w = worker('hammer', x, z, N), at = { x: AT.block[0], y: levelAt(x) + WEDGE, z: AT.block[1] }; let struck = false;
    const sledge = thing([P(bar(-.028, .028, -.84, .3, -.028, .028), WOOD[1], false), P(bar(-.085, .085, -1, -.82, -.17, .17), C.iron, false)], 0, 0, 0, 0, w.m.joints.propR, false);
    w.tool = () => w.job.pose === 'swing' ? angled(w, sledge, LEVEL + 147 * raised(w.job.k)) : angled(w, sledge, -88); w.meet = 'lean';
    w.run = rounds(w, [{ t: 4.8, pose: 'swing', yaw: N, begin() { struck = false; }, run(k) { const u = k * 3 % 1; w.job.k = k >= 1 ? .99 : u; if (u < HIT) struck = false; else if (!struck) { struck = true; heard('hammer', at);
      chips.forEach((c, i) => { const a = i * 2.4 + clock; c.t = 0; c.x = at.x + (i % 3 - 1) * .08; c.y = at.y; c.z = at.z; c.vx = Math.sin(a) * (1 + i % 3 * .5); c.vz = Math.cos(a) * (1 + i % 2 * .7); c.vy = 1.6 + (i % 4) * .5; }); } } },
      { t: 4.2, pose: 'lean', rest: true, run(k) { w.job.k = k; } }]); }
  /* cauldron: the ladle goes round in the pot. Whoever speaks to him sees it upright in his hand */
  { const [fx, fz] = AT.fire, w = worker('cauldron', fx + .72, fz + .68, Math.atan2(-.72, -.68)), y = levelAt(fx) + .7;
    const ladle = thing([P(bar(-.022, .022, -.62, .14, -.022, .022), WOOD[1], false), P(loft([[-.72, .06, .06], [-.62, .09, .09]], 5), '#55505e', false)], 0, 0, 0, 0, w.m.joints.propR, false);
    w.tool = () => { const a = w.job.pose === 'stir' ? w.job.k * TAU : 0; if (w.job.pose === 'ladle' || w.job.pose === 'idle') angled(w, ladle, 75); else aims(w, ladle, fx + .2 * Math.cos(a), y, fz + .2 * Math.sin(a)); }; w.meet = 'ladle';
    w.run = rounds(w, [{ t: 7.5, pose: 'stir', yaw: w.heading, run(k) { w.job.k = k * 5; } }, { t: 3.4, pose: 'taste', yaw: w.heading, rest: true, run(k) { w.job.k = k; } }]); }
  /* barrow: its wheel is always to the north. He pushes it up and draws it back: then he stands between its handles, GRIP nearer to it. Two of them, full and empty, and only one is there. Before the bridge the flat
     stones go to the road, after it those that are left go back */
  { const x = AT.lane, zn = AT.slabsN[1], zs = AT.slabsS[1], w = worker('barrow', x, zs, N), y = levelAt(x), g = new THREE.Group(), tilt = new THREE.Group(), stones = slabs(6, 1).map(p => ({ ...p, m: 'plain', tint: '#f6e6da', s: placed(p.s, pose(-.08, .36, 0, 0, .78)) })), place = lump(.42, .8);
    g.add(tilt); g.rotation.y = -E; scene.add(g); const empty = thing(moved(M.barrow(), pose(.62 * .86, 0, 0, 0, .86)), 0, 0, 0, 0, tilt, false), full = thing(moved([...M.barrow(), ...stones], pose(.62 * .86, 0, 0, 0, .86)), 0, 0, 0, 0, tilt, false), LONG = 1.86, GRIP = .3; let wheel = zs - LONG;
    const fill = on => { full.visible = on; empty.visible = !on; }, follow = () => { const pose = w.job.pose; if (pose === 'push') wheel = w.deck.z - LONG; else if (pose === 'pull') wheel = w.deck.z - LONG + GRIP; g.position.set(x, y, wheel); tilt.rotation.z = pose === 'push' || pose === 'pull' ? .065 : 0; place(x, y, wheel + .5); blots(0, x, y, wheel + .5, 1.3, .95, g.rotation.y); };
    const bends = here => ({ t: 4.2, pose: 'bend', yaw: W, run(k) { w.job.k = Math.abs(Math.sin(k * 3 * Math.PI)); if (k > .5 && full.visible !== here()) { fill(here()); heard('thud', g.position); } } }), goes = (z, v, pose) => ({ to: () => [x, z], v: () => v, pose });
    w.run = rounds(w, [bends(() => !stood), goes(zn, .95, 'push'), bends(() => stood), { t: 3, rest: true, yaw: W }, goes(zn - GRIP, .8, 'walk'), goes(zs - GRIP, 1.05, 'pull'), goes(zs, .8, 'walk'), { t: 2.4, rest: true, yaw: W }]); w.each = follow; w.firm = ['push', 'pull'];
    w.put = () => { fill(stood); w.deck.x = x; w.deck.z = zs; w.deck.yaw = N; wheel = zs - LONG; w.run.reset(0); follow(); }; }
  /* rope: every now and then it draws him a hand's width over the ground, and he takes that back. When the bridge stands he lets go: it swings to the mast, nothing falls, and he sits down */
  { const [x, z] = AT.hold, [mx, my, mz] = AT.mast, yaw = Math.atan2(mx - x, mz - z), sx = Math.sin(yaw), cz = Math.cos(yaw), w = worker('rope', x, z, yaw), top = { x: mx, y: my, z: mz }, end = { x: 0, y: 0, z: 0 }, [qx, qz] = AT.stool; let loose = 0, long = 1, wide = 0;
    const holds = rounds(w, [{ t: 7, pose: 'hold', yaw, run(k) { const a = clamp((k - .5) / .07), c = ease(clamp((k - .66) / .3)); w.job.k = a - c; w.deck.lean = -.3 + .13 * (a - c); w.deck.x = x + sx * .24 * (a - c); w.deck.z = z + cz * .24 * (a - c); } }, { t: 4.5, pose: 'hold', yaw, rest: true }]);
    const free = rounds(w, [{ t: 2.6, pose: 'letgo', yaw, begin() { const h = held(w); wide = Math.hypot(h.x - mx, h.z - mz); long = Math.hypot(wide, my - h.y); wide = Math.asin(wide / long); heard('rope', w.deck); }, run(k) { w.job.k = k; w.deck.lean = -.3 * (1 - clamp(k * 5)); loose = ease(clamp(k * 1.7)); } },
      { to: () => [qx + Math.sin(SEES) * .6, qz + Math.cos(SEES) * .6], v: () => 1, pose: 'walk' }, { until: () => false, pose: 'sit', yaw: SEES, rest: true, begin() { sits(w, AT.stool, SEES, .11); } }]);
    w.firm = ['hold', 'sit']; w.job.tired = true;
    w.rope = () => { if (loose) { const a = wide * (1 - loose), l = long + (my - .75 - long) * loose; end.x = mx - sx * Math.sin(a) * l; end.y = my - Math.cos(a) * l; end.z = mz - cz * Math.sin(a) * l; cords.lay(0, top, end, .03); cords.hide(3); return; }
      const h = held(w, 'L'); cords.lay(0, top, h, .03); end.x = h.x - sx * .5; end.y = levelAt(x) + .03; end.z = h.z - cz * .5; cords.lay(3, h, end, .03); };
    w.put = now => { w.a.seat(null); if (stood) { w.run = free; loose = now ? 1 : 0; long = my; if (now) { w.deck.lean = 0; w.deck.yaw = SEES; free.reset(2); } else free.reset(0); } else { w.run = holds; loose = 0; w.deck.lean = -.3; w.deck.x = x; w.deck.z = z; w.deck.yaw = yaw; holds.reset(0); } }; }
  /* carrier: he takes a stone onto his back from the edge of the ledge and lays it down on the end of the heap, both times where one like it lies already: so nobody sees it come or go.
     When the bridge stands he carries that one there, goes over it and up the stairs, and sits */
  { const A = [AT.ledge[0], AT.ledge[1] - EDGE - BACK], B = [AT.off[0], AT.off[1] + EDGE + BACK], w = worker('carrier', ...A, N), mine = thing([block(...LOAD, '#f6e6da')], 0, 0, 0, 0, w.m.joints.chest, false);
    mine.position.set(...ONBACK); mine.visible = false; const has = on => { if (mine.visible !== on) { mine.visible = on; heard('thud', w.deck); } }, lug = to => ({ to: () => to, v: () => .46, pose: 'lug' }), then = { end() { if (stood) { w.run = goes; goes.reset(0); } } };
    const carries = rounds(w, [{ t: 2.8, pose: 'heave', yaw: N, run(k) { w.job.k = clamp(k * 1.8 - .8); if (k > .44) has(true); } }, lug([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]), { t: 4.4, rest: true, pose: 'burden' }, lug(B),
      { t: 2.6, pose: 'heave', yaw: 0, run(k) { w.job.k = clamp(1 - k * 1.8); if (k > .56) has(false); }, ...then }, { t: 3.4, rest: true, pose: 'pant', ...then }, { to: () => A, v: () => w.job.pace, pose: 'walk', ...then }]);
    const goes = rounds(w, [...AT.up.map(p => ({ to: () => p, v: () => w.job.pace * 1.15, pose: 'walk' })), { until: () => false, pose: 'sit', yaw: E, rest: true, begin() { sits(w, AT.seat, E, .23); } }]); w.firm = ['heave', 'lug', 'burden', 'sit'];
    w.put = now => { if (stood && !now) return; w.a.seat(null); mine.visible = false; if (stood) { w.run = goes; w.deck.yaw = E; goes.reset(AT.up.length); w.deck.y = levelAt(...AT.seat); } else { w.run = carries; [w.deck.x, w.deck.z] = A; w.deck.y = 0; w.deck.yaw = N; carries.reset(0); } }; }
  /* donkey: it goes round its way, he is LEAD ahead of it with the rope in his hand. way: the points of a closed way, s: metres along it. Before the bridge it stops when it wants */
  const beast = donkey(), LEAD = 1.55;
  { scene.add(beast.root); const w = worker('donkey', AT.loop[0][0], AT.loop[0][1] - LEAD, N), place = lump(.4, 1.1), D = { x: 0, y: 0, z: 0, yaw: 0 }; folk.donkey = D;
    const cut = (dx, up, i) => ({ ...block(.86, .56, .6, i % 2 ? '#fff4ea' : '#ffffff'), s: placed(block(.86, .56, .6).s, pose(dx, up * .56, (i % 2) * .05, (i * 37 % 7 - 3) * .03)) }), low = AT.off[0] - AT.depot[0], end = [{ ...block(.8, REST, .6), s: placed(block(.8, REST, .6).s, pose(low, 0, 0)) }, { ...block(...LOAD, '#f6e6da'), s: placed(block(...LOAD).s, pose(low, REST, EDGE)) }];
    const [dx, dz] = AT.depot, heaps = [[[0, 0], [.95, 0], [.5, 1]], [[0, 0]]].map(list => thing([...end, ...list.map((p, i) => cut(...p, i))], dx, levelAt(dx), dz, 0, scene, false)), over = thing([[-.95, 0], [0, 0], [.95, 0], [-.45, 1]].map((p, i) => cut(...p, i)), AT.heap[0], levelAt(AT.heap[0]), AT.heap[1], .3, scene, false);
    solids.push(box(dx - 1.4, dx + 1.4, dz - .32, dz + .32, levelAt(dx), levelAt(dx) + .56));
    let way = null, s = 0, link = null, mode = 'walk', left = 3, u = 0, t = 0, loaded = true, lead = LEAD, off = 0, soon = false;   /* soon: it goes over as soon as it is at the north end of its round and the small one is on the bridge before it */
    const route = pts => { const len = pts.map((p, i) => Math.hypot(pts[(i + 1) % pts.length][0] - p[0], pts[(i + 1) % pts.length][1] - p[1])), total = len.reduce((a, c) => a + c, 0); return { pts, len, total }; }, ROUTES = { loop: route(AT.loop), over: route(AT.over) }, NORTH = ROUTES.loop.len[0] + ROUTES.loop.len[1];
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
        if (soon && W_.carrier.deck.x < 30 && (before % way.total + way.total) % way.total <= NORTH && (before % way.total + way.total) % way.total + v > NORTH) return over_(false);
        if (!stood && left < 0 && mode === 'walk') { mode = 'balk'; t = 0; heard('bray', D); } }
      else if (mode === 'balk' && t > 1.1) { mode = 'tug'; t = 0; } else if (mode === 'tug' && t > 5.4) { mode = 'sorry'; t = 0; } else if (mode === 'sorry' && t > 3.2 * tempo + .4) { mode = 'walk'; left = 2.6 + (clock * 7 % 4); }
      else if (mode === 'load' && t > 3.4) { loaded = !!left; beast.load(loaded); heard('thud', D); mode = 'walk'; left = 9; }
      show(dt);
      /* he: ahead of it and looking where they go, or turned to it with the rope in both hands, or beside its saddle */
      const d = w.deck, side = mode === 'load', want = side ? .1 : LEAD + (balk ? .25 : 0), by = clamp(want - lead, -dt * 1.3, dt * 1.3), across = clamp((side ? (left ? -.62 : .62) : 0) - off, -dt, dt);   /* between it and the heap */ lead += by; off += across;
      at(s + lead, P0); d.x = P0.x + Math.cos(P0.yaw) * off; d.z = P0.z - Math.sin(P0.yaw) * off;
      const shifts = Math.abs(by) + Math.abs(across) > 1e-4, back = by < 0 ? Math.PI : 0; w.heading = shifts ? P0.yaw + back : mode === 'walk' || mode === 'balk' ? P0.yaw : Math.atan2(D.x - d.x, D.z - d.z);
      d.yaw += Math.sign(turn(d.yaw, w.heading)) * Math.min(Math.abs(turn(d.yaw, w.heading)), dt * 4); w.job.moving = mode === 'walk' || shifts; if (shifts) w.job.walked += Math.abs(by) + Math.abs(across);
      w.job.pose = mode === 'walk' ? 'lead' : shifts ? 'walk' : mode === 'tug' ? 'tug' : mode === 'sorry' ? 'sad' : mode === 'load' ? 'bend' : 'idle'; w.job.k = mode === 'tug' ? t / 1.8 % 1 : mode === 'load' ? Math.abs(Math.sin(t / 3.4 * 2 * Math.PI)) : 0; w.rest = mode === 'sorry' || mode === 'load';
      beast.mode = mode === 'walk' ? 'walk' : balk && mode !== 'sorry' ? 'balk' : 'stand'; beast.u = u;
    };
    w.rope = () => { const h = held(w), j = beast.joints.head.getWorldPosition(tip); tip.y -= .1; const mid = { x: (h.x + j.x) / 2, y: Math.min(h.y, j.y) - (mode === 'tug' || mode === 'balk' ? .02 : .22), z: (h.z + j.z) / 2 }; cords.lay(1, h, mid); cords.lay(2, mid, j); };
    w.stand = () => { beast.mode = 'stand'; show(0); };
    w.put = now => { if (stood && !now && began && way === ROUTES.loop) { soon = true; mode = 'walk'; } else over_(now); };
    const over_ = now => { const from = { x: D.x, z: D.z }; soon = false; way = stood ? ROUTES.over : ROUTES.loop; mode = 'walk'; left = 3; t = 0; loaded = true; lead = LEAD; off = 0; beast.load(true); heaps[0].visible = !stood; heaps[1].visible = stood; over.visible = stood;
      if (now || !began) { link = null; s = 0; at(0, P0); D.x = P0.x; D.z = P0.z; D.yaw = P0.yaw; D.y = ground(D.x, D.z); at(LEAD, P0); w.deck.x = P0.x; w.deck.z = P0.z; w.deck.yaw = P0.yaw; }
      else { const len = Math.hypot(way.pts[0][0] - from.x, way.pts[0][1] - from.z); link = { ...from, len: Math.max(.1, len) }; s = -link.len; }
      show(1); }; w.put(true); }

  /* ---------- Every frame ---------- */
  const all = Object.values(W_), reset = now => { tempo = stood ? .55 : 1; for (const w of all) { w.fresh = .3; w.rest = false; if (w.put && (now || w.id !== 'barrow')) w.put(now); if (now) { w.met = false; w.was = null; w.a.look(null); } } };
  folk.heed = true;
  folk.after = (yes, { now = false } = {}) => { if (!!yes === stood && !now) return folk; stood = !!yes; reset(now || !stood); return folk; };
  const aboard = () => { for (const w of all) w.a.aboard(w.deck); };
  reset(true);

  function update(dt, time, who) {
    if (!began) { began = true; aboard(); }
    clock = time; if (lit() !== was) { was = !was; if (was) folk.after(true); }
    for (const w of all) {
      const d = w.deck, dx = who ? who.x - d.x : 20, dz = who ? who.z - d.z : 0; w.d = Math.hypot(dx, dz);
      const meets = folk.heed && !!who && Math.abs((who.y ?? 0) - d.y) < 2.2 && w.d < (w.met ? LEAVE : MEET); for (const m of w.id === 'donkey' ? [w.m, beast] : [w.m]) { m.root.visible = w.d < GONE; m.line.visible = w.d < (m.line.visible ? RIM + 1 : RIM - 1); }
      if (meets !== w.met) { w.met = meets; w.a.look(meets ? 'hero' : null); if (meets) w.was = w.job.pose; else { w.job.pose = w.was; w.was = null; } }
      /* he is spoken to: whoever has something in his hands that he cannot let go of stays as he is and turns only his head */
      if (w.met) { w.still = w.job.moving = false; if (!w.firm?.includes(w.was)) { w.job.pose = w.meet ?? 'idle'; const by = turn(d.yaw, Math.atan2(dx, dz)); d.yaw += Math.sign(by) * Math.min(Math.abs(by), dt * 3.4); } w.stand?.(); }
      else { w.still = w.d > FAR && w.rest; if (!w.still || w.run?.step?.until) { if (w.party) w.party(dt); else w.run.tick(dt); } }
      w.each?.();
      const y = ground(d.x, d.z); d.y += clamp(dt * 9) * (y - d.y); d.ground = y;
    }
    /* sixteen times a second: the donkey, the ropes, and what the air carries */
    const n = Math.floor(time * 16); if (n === tick) return; const step = Math.min(.2, (n - tick) / 16); tick = n;
    const dk = W_.donkey; if (dk.d < FAR + 20) beast.strike(beast.mode ?? 'stand', time, beast.u ?? 0);
    const [fx, fz] = AT.fire, fy = levelAt(fx);
    for (let i = 0; i < SMOKE[1]; i++) { const k = (time / 5.4 + i / SMOKE[1]) % 1, g = .7 + .24 * k; air.set(SMOKE[0] + i, fx + .12 + k * k * 1.2 + .05 * Math.sin(k * 9), fy + .92 + k * 2.5, fz + .1 * Math.sin(k * 6), (.09 + .15 * k) * (k < .1 ? k * 10 : k > .7 ? (1 - k) * 3.3 : 1), [g, g * .9, g * .98], k * 2 + i * .4); }
    for (let i = 0; i < FLAME[1]; i++) { const f = .5 + .5 * Math.sin(n * 2.4 + i * 2.1); air.set(FLAME[0] + i, fx + Math.sin(i * 2.1) * .14, fy + .14 + .1 * f, fz + Math.cos(i * 2.1) * .14, .07 + .06 * f, i ? [1, .62 + .2 * f, .18] : [1, .86, .4], n + i); }
    for (let i = 0; i < STEAM[1]; i++) { const k = (time / 2.6 + i / 2) % 1; air.set(STEAM[0] + i, fx + .12 * Math.sin(i * 3 + k * 4), fy + .86 + k * .5, fz + .1 * Math.cos(i * 3), .02 + .035 * k * (1 - k) * 4, [1, .97, .92], k * 2); }
    chips.forEach((c, i) => { if (c.t > 1.2) return void air.set(CHIP[0] + i, 0, -50, 0, 0, [1, 1, 1]); c.t += step; c.vy -= 9 * step; c.x += c.vx * step; c.y = Math.max(levelAt(c.x) + .03, c.y + c.vy * step); c.z += c.vz * step; if (c.y < levelAt(c.x) + .04) c.vx = c.vz = 0;
      const dust = i >= 8; air.set(CHIP[0] + i, dust ? AT.block[0] + (i - 8.5) * .3 * c.t : c.x, dust ? levelAt(AT.block[0]) + 1.2 + c.t * .5 : c.y, dust ? AT.block[1] : c.z, dust ? (.06 + .2 * c.t) * (c.t < .9 ? 1 : 0) : .035 + (i % 3) * .012, dust ? [.98, .93, .88] : [1, .97, .9], c.t * 9 + i); });
    air.done();
  }
  return { api: { folk }, points: {}, update };
}

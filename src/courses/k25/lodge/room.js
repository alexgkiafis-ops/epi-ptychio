/* The lodge of the doorkeepers, basement −1 (docs/places/opening.md 2.4): how it looks, what you bump into, and where things are.
   One colour, the petrol oil paint of a public service, haze of the same, yellow light from bare bulbs. Nothing here knows the
   story: lodge/index.js puts the doors (doors/door.js), the words and the people where LODGE says.
   x east, z south. You come in on the upper landing, go down 18 risers to Voula, through her into the hall, through the new one
   into the reading room.

     LODGE                       the numbers of 2.4
       top stairs landing hall study     { x0, x1, z0, z1, y (floor), ceil }; stairs also { treads 17, run .30, rise .18 }
       wall                      .4: how thick the walls with a door in them are (Voula's back is at x 12.0)
       in                        { x .8, y 3.24, z 0, yaw π/2 }  where you arrive from the classroom
       doors                     { thodoros (his back, x 0), voula (x 11.6), neos (x 22.0) }: { x, z, face } for createDoor
       mats                      { voula: [10.8, -.8], neos: [21.2, -.8] }
       queue                     { z .95, front 11.0, gap .35 }: the words wait along the south wall, heading east
       beam                      the sign of the union where the ceiling drops: { x 7.3, y0 3.4, y1 4.68 }. Its words are painted on it, in letters
                                 of 17 cm: at the 4.0 of the design they could not be read from the stairs
       slot                      { x 12, y 1.2, z 2.5 } «ΕΙΣΕΡΧΟΜΕΝΑ»: where words fall into the hall
       gates                     { x0 16, x1 18, z 4 } «ΠΥΛΕΣ»      desk { x 24.2, z 0 } in the reading room
       lamps                     [[x, z] × 7], the last but one flickers
       cams                      stairs: { from, at } of 2.4
     lodgeRoom() → {
       scene, world              world: { solids, surface } with the holes of the three doors open: a shut door is door.js's solid
       lightAt(x, z)             1 under a bulb (1.8 m), .25 elsewhere
       floorAt(x, z)             the height of the floor there: for words that stand on the stairs
       gates(k)                  «ΠΥΛΕΣ»: 0 shut, 1 open
       back(k)                   Thodoros from behind, on the upper landing: 0 shut, 1 swung in. It is open when you come down
       rattle()                  the slot «ΕΙΣΕΡΧΟΜΕΝΑ» shakes
       update(dt, time, who)     the bulb over the new one, the snow on the television, the steam of the coffee pot
     } */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { fill, sheet } from '../../../engine/paint.js';
import { box } from '../../../engine/physics.js';
import { loft, pose } from '../../../engine/shapes.js';
import { TAU, card, crate, mix, pack, paint, part, pipe, tones, wear, write } from '../../../world/kit.js';
import { C } from '../../../world/palette.js';
import { puppet } from '../doors/look.js';

export const LODGE = {
  top: { x0: 0, x1: 2.2, z0: -1.3, z1: 1.3, y: 3.24, ceil: 6.7 },
  stairs: { x0: 2.2, x1: 7.3, z0: -1.3, z1: 1.3, treads: 17, run: .3, rise: .18, ceil: 6.7 },
  landing: { x0: 7.3, x1: 11.6, z0: -1.3, z1: 1.3, y: 0, ceil: 3.4 },
  hall: { x0: 12, x1: 22, z0: -4, z1: 4, y: 0, ceil: 3.6 },
  study: { x0: 22.4, x1: 26.4, z0: -2, z1: 2, y: 0, ceil: 2.8 },
  wall: .4,
  in: { x: .8, y: 3.24, z: 0, yaw: Math.PI / 2 },
  doors: { thodoros: { x: 0, z: 0, face: Math.PI / 2 }, voula: { x: 11.6, z: 0, face: -Math.PI / 2 }, neos: { x: 22, z: 0, face: -Math.PI / 2 } },
  mats: { voula: [10.8, -.8], neos: [21.2, -.8] },
  queue: { z: .95, front: 11, gap: .35 },
  beam: { x: 7.3, y0: 3.4, y1: 4.68 },
  slot: { x: 12, y: 1.2, z: 2.5 }, gates: { x0: 16, x1: 18, z: 4 }, desk: { x: 24.2, z: 0 },
  lamps: [[1, 0], [5, 0], [9.5, 0], [14, 0], [19, 0], [21.2, 0], [24.2, 0]],
  cams: { stairs: { from: { x: .3, y: 5.6, z: 0 }, at: { x: 7.3, y: 1.5, z: 0 } } }
};

const { top: TOP, stairs: ST, landing: LA, hall: HA, study: SU, wall: THICK } = LODGE, DOOR = { w: .6, h: 2.6 }, FLICKER = 5, WALL_H = 3.6;
const PETROL = '#2c6a74', stepY = k => TOP.y - (k + 1) * ST.rise;
/** How high the floor is at x: the upper landing, each tread, the basement. */
const floorAt = x => x < ST.x0 ? TOP.y : x < ST.x1 ? stepY(Math.min(ST.treads - 1, Math.floor((x - ST.x0) / ST.run + 1e-6))) : 0;
const ceilAt = x => x < ST.x1 ? ST.ceil : x < HA.x0 ? LA.ceil : x < SU.x0 ? HA.ceil : SU.ceil;
/* Over the stairs the bulbs hang high, so that none of them stands between the top step and the motto. */
const BULBS = LODGE.lamps.map(([x, z]) => [x, x < ST.x0 ? ST.ceil - .6 : x < ST.x1 ? ST.ceil - 1.4 : Math.min(ceilAt(x) - .6, floorAt(x) + 2.9), z]);

/* What the union has hung over the stairs (docs/places/opening.md 2.4), broken as it stands on the board. */
const MOTTO = ['Ο ΘΥΡΩΡΟΣ', 'ΔΕΝ ΘΥΜΑΤΑΙ', 'ΤΙ ΤΟΥ ΧΤΥΠΗΣΕΣ.', 'ΘΥΜΑΤΑΙ ΜΟΝΟ', 'ΠΩΣ ΝΙΩΘΕΙ.', 'ΣΩΜΑΤΕΙΟ ΘΥΡΩΡΩΝ ΥΠΟΓΕΙΟΥ,', 'ΚΑΤΑΣΤΑΤΙΚΟ, ΑΡΘΡΟ 1'];
/* Σ comes out torn at this size, so it is drawn by hand. */
const sigma = (g, x, y, c) => { g.fillStyle = c; ['####', '#...', '.#..', '..#.', '.#..', '#...', '####'].forEach((row, j) => [...row].forEach((d, i) => { if (d === '#') g.fillRect(x + i, y + j, 1, 1); })); return 4; };
function small(g, text, x, y, c, dry = false) {
  let w = 0;
  text.split('Σ').forEach((bit, i) => { if (i) { if (!dry) sigma(g, x + w, y, c); w += 5; } if (bit) w += write(g, bit, x + w, y, c, { dry }) + 1; });
  return w - 1;
}
const mid = (g, text, x, y, c) => small(g, text, Math.round(x - small(g, text, 0, 0, c, true) / 2), y, c);

function pictures() {
  const rnd = (seed => () => (seed = seed * 16807 % 2147483647) / 2147483647)(41), P = {};
  const D = tones(PETROL, .5, .72, .9, 1.06, 1.2), Uw = tones(mix(PETROL, '#9fc4bc', .5), .6, .8, .94, 1.06), F = tones('#5d7f7c', .55, .78, 1, 1.14), cream = '#e8dcb8';
  /* a wall from the floor to 3.6 m: skirting, oil paint to shoulder height with a line on top, distemper above */
  P.wall = paint(64, 128, [...D, ...Uw, '#16323a'], (g, w, h) => {
    fill(g, w, h, Uw[2], Uw[3], Uw[3], Uw[2]);
    g.fillStyle = Uw[1]; g.globalAlpha = .6; for (let i = 0; i < 5; i++) { const x = rnd() * w, y = 6 + rnd() * 52; for (const dx of [-w, 0, w]) { g.beginPath(); g.ellipse(x + dx, y, 5 + rnd() * 9, 2 + rnd() * 4, 0, 0, TAU); g.fill(); } } g.globalAlpha = 1;
    g.fillStyle = D[2]; g.fillRect(0, 74, w, h); g.fillStyle = D[3]; g.fillRect(0, 76, w, 10); g.fillStyle = D[1]; g.fillRect(0, 106, w, 22);
    g.fillStyle = D[0]; g.fillRect(0, 72, w, 2.2); g.fillStyle = D[4]; g.fillRect(0, 74.2, w, 1); g.fillStyle = '#16323a'; g.fillRect(0, h - 6, w, 6);
    g.fillStyle = D[1]; for (let i = 0; i < 12; i++) g.fillRect(rnd() * w, 88 + rnd() * 30, 2 + rnd() * 6, 1); g.fillStyle = D[4]; for (let i = 0; i < 5; i++) g.fillRect(rnd() * w, 80 + rnd() * 20, 1, 3 + rnd() * 5);
  }, { grain: 9 });
  P.upper = paint(32, 32, Uw, (g, w, h) => { fill(g, w, h, Uw[2], Uw[3]); g.fillStyle = Uw[1]; for (let i = 0; i < 4; i++) g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 8, 1); }, { grain: 9 });
  P.ceil = paint(32, 32, [...D, '#16323a'], (g, w, h) => { g.fillStyle = D[1]; g.fillRect(0, 0, w, h); g.fillStyle = D[0]; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillStyle = D[2]; for (let i = 0; i < 30; i++) g.fillRect(rnd() * w, rnd() * h, 1, 1); }, { grain: 6 });
  /* linoleum squares, one metre a picture */
  P.floor = paint(32, 32, [...F, cream, '#3a5456'], (g, w, h) => {
    g.fillStyle = F[2]; g.fillRect(0, 0, w, h); g.fillStyle = F[1]; g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16);
    for (let i = 0; i < 46; i++) { g.fillStyle = [cream, F[3], '#3a5456', F[0]][Math.floor(rnd() * 4)]; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
    g.fillStyle = F[0]; g.fillRect(0, 0, w, .8); g.fillRect(0, 0, .8, h); g.fillRect(16, 0, .6, h); g.fillRect(0, 16, w, .6);
  }, { grain: 8 });
  P.tread = paint(16, 16, [...F, '#c9a03c', '#8a6a24'], (g, w, h) => { fill(g, w, h, F[3], F[2]); g.fillStyle = '#c9a03c'; g.fillRect(0, 0, w, 3); g.fillStyle = '#8a6a24'; g.fillRect(0, 3, w, 1); g.fillStyle = F[1]; for (let i = 0; i < 8; i++) g.fillRect(rnd() * w, 5 + rnd() * 10, 2, 1); }, { grain: 7 });
  P.riser = paint(8, 8, [D[0], D[1], '#16323a'], (g, w, h) => fill(g, w, h, D[1], D[0], '#16323a'), { grain: 5 });
  P.dark = paint(8, 8, ['#0e1c20', '#16323a'], (g, w, h) => fill(g, w, h, '#16323a', '#0e1c20'), { grain: 3 });
  P.pipe = paint(8, 16, [D[0], D[2], D[4], '#16323a'], (g, w, h) => { fill(g, w, h, D[4], D[2], D[0]); g.fillStyle = '#16323a'; g.fillRect(0, 0, 1, h); }, { grain: 5 });
  const wood = tones('#8a6a42', .55, .78, 1, 1.16);
  P.wood = paint(16, 16, wood, (g, w, h) => { fill(g, w, h, wood[3], wood[2]); g.fillStyle = wood[1]; g.fillRect(0, 5, w, 1); g.fillRect(0, 11, w, 1); g.fillStyle = wood[0]; g.fillRect(0, h - 1, w, 1); }, { grain: 8 });
  P.bulb = paint(8, 8, ['#fff6c8', '#ffd76a'], (g, w, h) => fill(g, w, h, '#fff6c8', '#ffd76a'), { grain: 3 });
  /* the motto of the union, in enamel, where nobody can come down without reading it */
  const enamel = half => paint(128, 128, [cream, '#cfc29a', C.ink, '#16323a', C.red, '#5a4a38'], (g, w, h) => {
    fill(g, w, h, cream, cream, '#cfc29a'); g.fillStyle = '#16323a'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(half ? w - 3 : 0, 0, 3, h);
    g.fillStyle = C.red; g.fillRect(half ? 0 : 10, 100, half ? w - 10 : w, 1.6);
    const x = half ? 0 : 128;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = C.ink; g.font = '800 20px Commissioner, sans-serif';
    /* not the pixel letters of the other signs: at this size their Δ closes up and their ΤΙ runs together */
    MOTTO.slice(0, 5).forEach((line, i) => g.fillText(line, x, 20 + i * 19));
    g.fillStyle = '#5a4a38'; g.font = '800 11px Commissioner, sans-serif'; MOTTO.slice(5).forEach((line, i) => g.fillText(line, x, 112 + i * 11.5));
  }, { grain: 3, over: 6 });
  P.motto0 = enamel(0); P.motto1 = enamel(1);
  const plate = (text, w, c = C.ink, back = cream) => paint(w, 12, [back, mix(back, '#000000', .2), c, '#16323a'], (g, pw, h) => { fill(g, pw, h, back, mix(back, '#000000', .2)); g.fillStyle = '#16323a'; g.fillRect(0, 0, pw, 1); g.fillRect(0, h - 1, pw, 1); g.fillRect(0, 0, 1, h); g.fillRect(pw - 1, 0, 1, h); }, { grain: 3, after: (g, pw) => mid(g, text, pw / 2, 3, c) });
  P.incoming = plate('ΕΙΣΕΡΧΟΜΕΝΑ', 60); P.gatesSign = plate('ΠΥΛΕΣ', 36, '#f6e9b8', '#16323a'); P.quiet = plate('ΗΣΥΧΙΑ', 40, C.red);
  const B = tones('#c9a03c', .45, .72, 1, 1.25), copper = tones('#b8683a', .5, .75, 1, 1.2);
  P.brass = paint(16, 16, B, (g, w, h) => { fill(g, w, h, B[3], B[2], B[1]); g.fillStyle = B[0]; g.fillRect(2, 7, w - 4, 2); }, { grain: 6 });
  /* the great double door to the rest of the floor: copper, studs, and a bar across */
  P.gate = paint(32, 80, [...copper, ...B, '#16323a'], (g, w, h) => {
    fill(g, w, h, copper[3], copper[2], copper[1]); g.fillStyle = copper[1]; g.fillRect(0, 0, 1.4, h); g.fillRect(w - 1.4, 0, 1.4, h);
    for (const [y, ph] of [[5, 30], [42, 30]]) { g.fillStyle = copper[1]; g.fillRect(5, y, w - 10, ph); g.fillStyle = copper[3]; g.fillRect(5, y + ph - 1.4, w - 10, 1.4); g.fillStyle = copper[0]; g.fillRect(5, y, w - 10, 1.4); }
    g.fillStyle = B[2]; for (let y = 3; y < h; y += 7) { g.fillRect(2, y, 2, 2); g.fillRect(w - 4, y, 2, 2); } g.fillStyle = B[1]; g.fillRect(0, 37, w, 4); g.fillStyle = B[3]; g.fillRect(0, 37, w, 1);
  }, { grain: 8 });
  P.beyond = paint(16, 32, ['#0e1c20', '#16323a', '#ffd76a', '#8a6a24'], (g, w, h) => { fill(g, w, h, '#0e1c20', '#16323a', '#8a6a24', '#ffd76a'); }, { grain: 6 });
  /* the classroom, seen from below through Thodoros: far too bright */
  P.class = paint(48, 104, ['#fff2c0', '#ffd070', '#e7d0a9', '#b9a888', '#574a59', '#2f5d48', '#8a6a42', '#ffb14a'], (g, w, h) => {
    fill(g, w, h, '#ffd070', '#fff2c0', '#e7d0a9'); g.fillStyle = '#b9a888'; g.fillRect(0, 66, w, 3); g.fillStyle = '#e7d0a9'; g.fillRect(0, 69, w, h);
    g.fillStyle = '#8a6a42'; g.fillRect(4, 26, 30, 22); g.fillStyle = '#2f5d48'; g.fillRect(6, 28, 26, 18); g.fillStyle = '#ffb14a'; g.fillRect(38, 20, 10, 34); g.fillStyle = '#fff2c0'; g.fillRect(40, 22, 8, 14);
    g.fillStyle = '#574a59'; g.fillRect(0, 86, w, h); g.fillStyle = '#ffd070'; g.beginPath(); g.moveTo(48, 88); g.lineTo(14, 104); g.lineTo(48, 104); g.fill();
  }, { grain: 5 });
  const green = tones(C.green, .55, .78, 1, 1.16);
  P.leafBack = paint(48, 104, green, (g, w, h) => { fill(g, w, h, green[2], green[2], green[1]); g.fillStyle = green[1]; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); g.fillStyle = green[0]; g.fillRect(0, 16, w, 3); g.fillRect(0, 80, w, 3); g.fillStyle = green[3]; g.fillRect(0, 15, w, 1); g.fillRect(0, 79, w, 1); g.fillStyle = green[0]; for (let i = 0; i < 14; i++) g.fillRect(rnd() * w, rnd() * h, 1, 2 + rnd() * 4); }, { grain: 8 });
  /* the counter and what stands on it */
  const form = tones('#9a8a6a', .55, .78, 1, 1.14);
  P.counter = paint(32, 32, [...form, '#16323a'], (g, w, h) => { fill(g, w, h, form[2], form[2], form[1]); g.fillStyle = form[1]; g.fillRect(2, 4, w - 4, h - 8); g.fillStyle = form[3]; g.fillRect(2, 4, w - 4, 1); g.fillStyle = form[0]; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 3, w, 3); }, { grain: 8 });
  P.formica = paint(16, 16, form, (g, w, h) => { fill(g, w, h, form[3], form[2]); g.fillStyle = form[1]; for (let i = 0; i < 9; i++) g.fillRect(rnd() * w, rnd() * h, 2, 1); }, { grain: 9 });
  P.tv = paint(16, 16, ['#3a3342', '#22222a', '#6a6470', C.red], (g, w, h) => { fill(g, w, h, '#3a3342', '#22222a'); g.fillStyle = '#6a6470'; g.fillRect(0, 0, w, 1); g.fillStyle = C.red; g.fillRect(12, 13, 2, 2); }, { grain: 5 });
  for (let i = 0; i < 3; i++) P['snow' + i] = paint(20, 16, ['#e8e4f0', '#8a8694', '#2a2630', '#b8b4c4'], (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = ['#e8e4f0', '#8a8694', '#2a2630', '#b8b4c4'][Math.floor(rnd() * 4)]; g.fillRect(x, y, 1, 1); } g.fillStyle = '#e8e4f0'; g.fillRect(0, (i * 5 + 2) % 16, w, 1); }, { grain: 0, over: 1 });
  P.keys = paint(40, 28, [wood[1], wood[2], wood[3], '#c9a03c', '#8a6a24', C.red, cream], (g, w, h) => {
    fill(g, w, h, wood[2], wood[1]); g.fillStyle = wood[3]; g.fillRect(0, 0, w, 1);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const x = 4 + k * 6, y = 4 + r * 8; g.fillStyle = '#8a6a24'; g.fillRect(x, y, 1, 1); if ((r * 6 + k) % 5 === 3) continue; g.fillStyle = '#c9a03c'; g.fillRect(x, y + 1, 1, 4); g.fillRect(x - 1, y + 4, 3, 2); g.fillStyle = (r + k) % 4 ? cream : C.red; g.fillRect(x - 1, y + 6, 3, 1); }
  }, { grain: 5 });
  P.rack = paint(48, 36, [wood[0], wood[1], wood[2], wood[3], cream, '#16323a', '#9fd0e6', '#e3b24c'], (g, w, h) => {
    g.fillStyle = wood[2]; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const x = 1 + k * 12, y = 1 + r * 12; g.fillStyle = '#16323a'; g.fillRect(x, y, 10, 10); g.fillStyle = wood[0]; g.fillRect(x, y, 10, 2); const n = (r * 4 + k) * 7 % 4; for (let i = 0; i < n; i++) { g.fillStyle = [cream, '#9fd0e6', '#e3b24c'][(i + k) % 3]; g.fillRect(x + 1 + i * 2, y + 4 + (i % 2), 2, 6 - (i % 2)); } }
    g.fillStyle = wood[3]; g.fillRect(0, 0, w, 1);
  }, { grain: 5 });
  P.steel = paint(16, 8, ['#a9a4b0', '#6a6470', '#dedae6', '#16323a'], (g, w, h) => { fill(g, w, h, '#dedae6', '#a9a4b0', '#6a6470'); g.fillStyle = '#16323a'; g.fillRect(2, 3, w - 4, 2); }, { grain: 4 });
  P.pot = paint(16, 16, [...copper, '#16323a'], (g, w, h) => { fill(g, w, h, copper[3], copper[2], copper[1]); g.fillStyle = copper[0]; g.fillRect(0, h - 2, w, 2); }, { grain: 6 });
  P.steam = paint(16, 16, ['#e8f0ea', '#a9c4bc'], (g, w, h) => { g.fillStyle = '#a9c4bc'; g.beginPath(); g.arc(8, 9, 6, 0, TAU); g.fill(); g.fillStyle = '#e8f0ea'; g.beginPath(); g.arc(7, 8, 5, 0, TAU); g.fill(); }, { grain: 0, clear: true });
  P.clay = paint(16, 16, ['#b8623a', '#8a4428', '#d88458'], (g, w, h) => { fill(g, w, h, '#d88458', '#b8623a', '#8a4428'); g.fillStyle = '#8a4428'; g.fillRect(0, 3, w, 1.4); }, { grain: 6 });
  P.ficus = paint(40, 56, ['#2f6a3c', '#1f4a2c', '#4f8a4a', '#5a4030'], (g, w, h) => {
    g.strokeStyle = '#5a4030'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(20, 56); g.quadraticCurveTo(17, 36, 21, 22); g.stroke();
    for (let i = 0; i < 26; i++) { const a = rnd() * TAU, r = 4 + rnd() * 14, x = 20 + Math.cos(a) * r, y = 20 + Math.sin(a) * r * .9; g.fillStyle = ['#2f6a3c', '#1f4a2c', '#4f8a4a'][i % 3]; g.beginPath(); g.ellipse(x, y, 5, 2.6, a, 0, TAU); g.fill(); }
  }, { grain: 4, clear: true });
  /* shelves of binders that nobody has opened since they were filed */
  P.binders = paint(48, 48, ['#16323a', wood[1], wood[2], '#3f5f8a', '#8a3a3a', '#5a7a4a', '#3a3342', cream], (g, w, h) => {
    g.fillStyle = '#16323a'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 3; r++) { let x = 1; while (x < w - 4) { const bw = 3 + Math.floor(rnd() * 3), tall = 11 + Math.floor(rnd() * 3), lean = rnd() < .12; g.fillStyle = ['#3f5f8a', '#8a3a3a', '#5a7a4a', '#3a3342'][Math.floor(rnd() * 4)]; g.fillRect(x, r * 16 + 15 - tall, bw, tall); g.fillStyle = cream; g.fillRect(x + 1, r * 16 + 18 - tall, bw - 2, 3); x += bw + (lean ? 3 : 1); } g.fillStyle = wood[2]; g.fillRect(0, r * 16 + 15, w, 1.4); }
    g.fillStyle = wood[1]; g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h);
  }, { grain: 4 });
  const coir = tones('#9a6a3a', .6, .82, 1, 1.15);
  P.mat = paint(24, 16, coir, (g, w, h) => { g.fillStyle = coir[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.fillStyle = coir[Math.floor(rnd() * 4)]; g.fillRect(rnd() * w, rnd() * h, 1, 2); } g.fillStyle = coir[0]; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); }, { grain: 8 });
  return P;
}

export function lodgeRoom() {
  const scene = new THREE.Scene(), S = pack(pictures(), 256), at = S.at, m = flat(S.map), cut = flat(S.map, { alphaTest: .5 });
  m.name = 'building lodge';
  scene.background = new THREE.Color('#17363d');
  /* Light, worked out once: petrol dusk everywhere, and yellow from each bare bulb, strongest on what faces it. */
  const b = batch(([nx, ny, nz], [x, y, z]) => {
    let w = 0;
    BULBS.forEach(([lx, ly, lz], i) => { const dx = lx - x, dy = ly - y, dz = lz - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1; w += (i === FLICKER ? .45 : lx < ST.x1 ? 2.2 : 1) / (1 + d2 / 2.6) * (.4 + .6 * Math.max(0, (nx * dx + ny * dy + nz * dz) / d)); });
    const k = .5 + .12 * ny;
    return [k * .82 + w * 1.25, k * .98 + w * 1.02, k * 1.06 + w * .5];
  });
  const add = (s, o) => b.add(s, m, o);

  /* a wall seen from in front, from its left end to its right, in columns of a metre */
  const run = (ax, az, bx, bz, y0, y1, base = 0) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len)), rows = [y0, ...[base + 1.5, base + WALL_H, base + 5.2].filter(y => y > y0 + .2 && y < y1 - .2), y1];
    for (let i = 0; i < n; i++) for (let r = 0; r + 1 < rows.length; r++) {
      const p = i / n, q = (i + 1) / n, P = [ax + (bx - ax) * p, az + (bz - az) * p], Q = [ax + (bx - ax) * q, az + (bz - az) * q], lo = rows[r], hi = rows[r + 1], u0 = (i % 2) * .5, u1 = u0 + .5 * Math.min(1, len / n);
      const skin = lo - base >= WALL_H - .01 ? at.upper : part(at.wall, u0, 1 - (hi - base) / WALL_H, u1, 1 - (lo - base) / WALL_H);
      add(card([P[0], lo, P[1]], [Q[0], lo, Q[1]], [Q[0], hi, Q[1]], [P[0], hi, P[1]], skin));
    }
  };
  const floor = (x0, x1, z0, z1, y, pic = at.floor) => { for (let x = x0; x < x1 - .01; x += 1) for (let z = z0; z < z1 - .01; z += 1) { const a = Math.min(x + 1, x1), c = Math.min(z + 1, z1); add(card([x, y, c], [a, y, c], [a, y, z], [x, y, z], part(pic, 0, 0, a - x, c - z))); } };
  const ceil = (x0, x1, z0, z1, y) => { for (let x = x0; x < x1 - .01; x += 2) for (let z = z0; z < z1 - .01; z += 2) { const a = Math.min(x + 2, x1), c = Math.min(z + 2, z1); add(card([x, y, z], [a, y, z], [a, y, c], [x, y, c], at.ceil)); } };
  /* ----- the upper landing and the stairs ----- */
  floor(TOP.x0, TOP.x1, TOP.z0, TOP.z1, TOP.y);
  for (let k = 0; k < ST.treads; k++) {
    const x = ST.x0 + k * ST.run, y = stepY(k);
    add(card([x, y, ST.z0], [x, y, ST.z1], [x + ST.run, y, ST.z1], [x + ST.run, y, ST.z0], at.tread));
    add(card([x, y, ST.z1], [x, y, ST.z0], [x, y + ST.rise, ST.z0], [x, y + ST.rise, ST.z1], at.riser));
  }
  add(card([ST.x1, 0, ST.z1], [ST.x1, 0, ST.z0], [ST.x1, ST.rise, ST.z0], [ST.x1, ST.rise, ST.z1], at.riser));
  /* the side walls follow the steps down: above the floor line they are wall, under it nothing is ever seen */
  for (const [z, s] of [[TOP.z0, 1], [TOP.z1, -1]]) {
    for (let x = 0; x < ST.x1 - .01; x += 1) {
      const x1 = Math.min(x + 1, ST.x1), y0 = Math.min(floorAt(x), floorAt(x1 - .01)) - .2, a = s > 0 ? x : x1, c = s > 0 ? x1 : x, u = (Math.floor(x) % 2) * .5;
      const cuts = [y0, y0 + 1.7]; while (cuts[cuts.length - 1] < ST.ceil - 1.7) cuts.push(cuts[cuts.length - 1] + 1.2); cuts.push(ST.ceil);
      for (let r = 0; r + 1 < cuts.length; r++) add(card([a, cuts[r], z], [c, cuts[r], z], [c, cuts[r + 1], z], [a, cuts[r + 1], z], r ? at.upper : part(at.wall, u, 1 - 1.7 / WALL_H, u + .5, 1)));
    }
  }
  ceil(TOP.x0, ST.x1, TOP.z0, TOP.z1, ST.ceil);
  /* the west end: Thodoros from behind. His leaf swings in here, and the classroom shines through */
  run(0, TOP.z1, 0, DOOR.w, TOP.y, ST.ceil, TOP.y); run(0, -DOOR.w, 0, TOP.z0, TOP.y, ST.ceil, TOP.y); run(0, DOOR.w, 0, -DOOR.w, TOP.y + DOOR.h, ST.ceil, TOP.y);
  add(card([-THICK, TOP.y, DOOR.w], [-THICK, TOP.y, -DOOR.w], [-THICK, TOP.y + DOOR.h, -DOOR.w], [-THICK, TOP.y + DOOR.h, DOOR.w], at.class), { lit: false });
  add(card([-THICK, TOP.y, -DOOR.w], [0, TOP.y, -DOOR.w], [0, TOP.y + DOOR.h, -DOOR.w], [-THICK, TOP.y + DOOR.h, -DOOR.w], at.riser), { lit: false, tint: '#d8c890' });
  add(card([0, TOP.y, DOOR.w], [-THICK, TOP.y, DOOR.w], [-THICK, TOP.y + DOOR.h, DOOR.w], [0, TOP.y + DOOR.h, DOOR.w], at.riser), { lit: false, tint: '#d8c890' });
  add(card([-THICK, TOP.y, DOOR.w], [0, TOP.y, DOOR.w], [0, TOP.y, -DOOR.w], [-THICK, TOP.y, -DOOR.w], part(at.floor, 0, 0, .4, 1)), { lit: false, tint: '#e8d8a0' });
  for (const [a, c, y0, y1] of [[-DOOR.w - .09, -DOOR.w, 0, DOOR.h + .09], [DOOR.w, DOOR.w + .09, 0, DOOR.h + .09], [-DOOR.w, DOOR.w, DOOR.h, DOOR.h + .09]]) add(crate(0, .05, TOP.y + y0, TOP.y + y1, a, c, at.wood), { line: true });
  /* where the ceiling drops, the union has hung its first article */
  run(ST.x1, LA.z0, ST.x1, LA.z1, LA.ceil, ST.ceil);
  const BM = LODGE.beam;
  add(card([BM.x - .03, BM.y0, 0], [BM.x - .03, BM.y0, 1.28], [BM.x - .03, BM.y1, 1.28], [BM.x - .03, BM.y1, 0], at.motto1), { lit: false, tint: '#e8e0c8' });
  add(card([BM.x - .03, BM.y0, -1.28], [BM.x - .03, BM.y0, 0], [BM.x - .03, BM.y1, 0], [BM.x - .03, BM.y1, -1.28], at.motto0), { lit: false, tint: '#e8e0c8' });

  /* ----- Voula's landing ----- */
  floor(LA.x0, LA.x1, LA.z0, LA.z1, 0);
  run(LA.x0, LA.z0, LA.x1, LA.z0, 0, LA.ceil); run(LA.x1, LA.z1, LA.x0, LA.z1, 0, LA.ceil);
  ceil(LA.x0, LA.x1, LA.z0, LA.z1, LA.ceil);
  /* her wall: on this side as wide as the landing, on the other as wide as the hall */
  run(LA.x1, LA.z0, LA.x1, -DOOR.w, 0, LA.ceil); run(LA.x1, DOOR.w, LA.x1, LA.z1, 0, LA.ceil); run(LA.x1, -DOOR.w, LA.x1, DOOR.w, DOOR.h, LA.ceil);
  const tunnel = x => {
    add(card([x, 0, -DOOR.w], [x + THICK, 0, -DOOR.w], [x + THICK, DOOR.h, -DOOR.w], [x, DOOR.h, -DOOR.w], at.riser)); add(card([x + THICK, 0, DOOR.w], [x, 0, DOOR.w], [x, DOOR.h, DOOR.w], [x + THICK, DOOR.h, DOOR.w], at.riser));
    add(card([x, DOOR.h, -DOOR.w], [x + THICK, DOOR.h, -DOOR.w], [x + THICK, DOOR.h, DOOR.w], [x, DOOR.h, DOOR.w], at.riser));
    add(card([x, 0, DOOR.w], [x + THICK, 0, DOOR.w], [x + THICK, 0, -DOOR.w], [x, 0, -DOOR.w], part(at.floor, 0, 0, .4, 1)));
    for (const [a, c, y0, y1] of [[-DOOR.w - .09, -DOOR.w, 0, DOOR.h + .09], [DOOR.w, DOOR.w + .09, 0, DOOR.h + .09], [-DOOR.w, DOOR.w, DOOR.h, DOOR.h + .09]]) add(crate(x + THICK, x + THICK + .05, y0, y1, a, c, at.wood), { line: true });
  };
  tunnel(LA.x1);

  /* ----- the hall ----- */
  floor(HA.x0, HA.x1, HA.z0, HA.z1, 0); ceil(HA.x0, HA.x1, HA.z0, HA.z1, HA.ceil);
  run(HA.x0, HA.z0, HA.x1, HA.z0, 0, HA.ceil);
  const GA = LODGE.gates;
  run(HA.x1, HA.z1, GA.x1, HA.z1, 0, HA.ceil); run(GA.x0, HA.z1, HA.x0, HA.z1, 0, HA.ceil); run(GA.x1, HA.z1, GA.x0, HA.z1, DOOR.h, HA.ceil);
  run(HA.x0, HA.z1, HA.x0, DOOR.w, 0, HA.ceil); run(HA.x0, -DOOR.w, HA.x0, HA.z0, 0, HA.ceil); run(HA.x0, DOOR.w, HA.x0, -DOOR.w, DOOR.h, HA.ceil);
  run(HA.x1, HA.z0, HA.x1, -DOOR.w, 0, HA.ceil); run(HA.x1, DOOR.w, HA.x1, HA.z1, 0, HA.ceil); run(HA.x1, -DOOR.w, HA.x1, DOOR.w, DOOR.h, HA.ceil);
  tunnel(HA.x1);
  /* «ΠΥΛΕΣ»: what is behind them is not built yet, so it is dark with a light at the far end */
  add(card([GA.x1, 0, HA.z1 + .5], [GA.x0, 0, HA.z1 + .5], [GA.x0, DOOR.h, HA.z1 + .5], [GA.x1, DOOR.h, HA.z1 + .5], at.beyond), { lit: false });
  for (const [a, c, y0, y1] of [[GA.x0 - .14, GA.x0, 0, DOOR.h + .14], [GA.x1, GA.x1 + .14, 0, DOOR.h + .14], [GA.x0, GA.x1, DOOR.h, DOOR.h + .14]]) add(crate(a, c, y0, y1, HA.z1 - .08, HA.z1 + .5, at.brass), { line: true });
  add(crate(17 - .45, 17 + .45, DOOR.h + .2, DOOR.h + .5, HA.z1 - .05, HA.z1, { z: at.gatesSign, all: at.dark }), { lit: false, tint: '#f0e8d0', line: true });
  /* pipes along the ceiling, from the stairs to the far wall */
  for (const [z, r, y] of [[-3.2, .09, HA.ceil - .2], [-2.9, .05, HA.ceil - .14], [3.4, .07, HA.ceil - .18]]) add(pipe([[HA.x0, y, z, r], [HA.x1, y, z, r]], 5, at.pipe, { ends: [null, null] }));
  add(pipe([[LA.x0, LA.ceil - .15, -1.1, .07], [LA.x1, LA.ceil - .15, -1.1, .07]], 5, at.pipe, { ends: [null, null] }));
  /* the counter, with a television that shows snow, a board of keys behind it, and coffee on the gas */
  add(crate(12.9, 15.1, 0, 1.05, -3.6, -2.8, { all: at.counter, Y: at.formica }), { line: true });
  add(crate(12.9, 13, 1.05, 2.3, -2.86, -2.8, at.wood), { line: true }); add(crate(15, 15.1, 1.05, 2.3, -2.86, -2.8, at.wood), { line: true }); add(crate(12.9, 15.1, 2.3, 2.42, -2.9, -2.76, at.wood), { line: true });
  add(crate(13.75, 14.3, 1.05, 1.5, -3.55, -3.05, { all: at.tv }), { line: true });
  add(card([15.3, 1.3, HA.z0 + .02], [16.5, 1.3, HA.z0 + .02], [16.5, 2.14, HA.z0 + .02], [15.3, 2.14, HA.z0 + .02], at.keys)); add(crate(15.26, 16.54, 1.26, 2.18, HA.z0, HA.z0 + .015, at.wood), { line: true });
  add(crate(13.1, 13.4, 1.05, 1.12, -3.4, -3.1, at.steel), { line: true });
  add(wear(loft([[0, .06], [.02, .075], [.13, .05], [.14, .06], [.14, 0]], 6), at.pot), { at: pose(13.25, 1.12, -3.25), line: true });
  /* the ficus that every public service has */
  add(wear(loft([[0, .16], [.34, .21], [.34, 0]], 6), at.clay), { at: pose(21.2, 0, 3.3), line: true });
  for (const turn of [.4, 1.97]) b.add(card([-.6, 0, 0], [.6, 0, 0], [.6, 1.7, 0], [-.6, 1.7, 0], at.ficus, true), cut, { at: pose(21.2, .3, 3.3, turn) });
  /* the west wall: twelve pigeonholes, and the slot where the post comes in */
  add(crate(HA.x0, HA.x0 + .22, .9, 1.98, -3.5, -2.06, { X: at.rack, all: at.wood }), { line: true });
  const SL = LODGE.slot;
  add(crate(HA.x0, HA.x0 + .05, SL.y - .16, SL.y + .16, SL.z - .42, SL.z + .42, { X: at.brass, all: at.brass }), { line: true });
  add(card([HA.x0 + .052, SL.y - .07, SL.z + .34], [HA.x0 + .052, SL.y - .07, SL.z - .34], [HA.x0 + .052, SL.y + .07, SL.z - .34], [HA.x0 + .052, SL.y + .07, SL.z + .34], at.dark), { lit: false });
  add(card([HA.x0 + .02, SL.y + .26, SL.z + .7], [HA.x0 + .02, SL.y + .26, SL.z - .7], [HA.x0 + .02, SL.y + .54, SL.z - .7], [HA.x0 + .02, SL.y + .54, SL.z + .7], at.incoming), { lit: false, tint: '#e8e0c8' });
  /* mats, where a pigeon stands to knock */
  for (const [x, z] of Object.values(LODGE.mats)) add(card([x - .4, .012, z + .6], [x + .4, .012, z + .6], [x + .4, .012, z - .6], [x - .4, .012, z - .6], [at.mat[0], at.mat[1], at.mat[2], at.mat[3]]));

  /* ----- the reading room ----- */
  floor(SU.x0, SU.x1, SU.z0, SU.z1, 0); ceil(SU.x0, SU.x1, SU.z0, SU.z1, SU.ceil);
  run(SU.x0, SU.z0, SU.x1, SU.z0, 0, SU.ceil); run(SU.x1, SU.z1, SU.x0, SU.z1, 0, SU.ceil); run(SU.x1, SU.z0, SU.x1, SU.z1, 0, SU.ceil);
  run(SU.x0, SU.z1, SU.x0, DOOR.w, 0, SU.ceil); run(SU.x0, -DOOR.w, SU.x0, SU.z0, 0, SU.ceil); run(SU.x0, DOOR.w, SU.x0, -DOOR.w, DOOR.h, SU.ceil);
  add(crate(SU.x0 + .5, SU.x1 - .3, 0, 2.2, SU.z0, SU.z0 + .3, { Z: at.binders, all: at.wood }), { line: true });
  add(crate(SU.x0 + .9, SU.x1 - .3, 0, 2.2, SU.z1 - .3, SU.z1, { z: at.binders, all: at.wood }), { line: true });
  add(crate(SU.x1 - .04, SU.x1, 1.75, 2.05, -.5, .5, { x: at.quiet, all: at.dark }), { lit: false, tint: '#f0e8d0', line: true });

  /* ----- bare bulbs on their cords ----- */
  BULBS.forEach(([x, y, z], i) => {
    if (i === FLICKER) return;
    add(crate(x - .008, x + .008, y + .1, ceilAt(x), z - .008, z + .008, at.dark));
    add(crate(x - .03, x + .03, y + .04, y + .12, z - .03, z + .03, at.steel));
    add(wear(loft([[-.07, .02], [-.03, .06], [.02, .06], [.05, .02]], 6), at.bulb), { at: pose(x, y, z), lit: false });
  });
  scene.add(b.build());

  /* ----- what moves: gates, Thodoros' leaf, the television, steam, the slot, the bulb that cannot make up its mind ----- */
  const P = puppet(S.map), leafT = P.add(crate(0, 1.2, 0, DOOR.h, -.04, .04, { Z: at.leafBack, z: at.leafBack, all: at.riser }), { line: true });
  const gate = [0, 1].map(i => P.add(crate(0, 1, 0, DOOR.h, -.04, .04, { z: at.gate, Z: at.gate, all: at.brass }), { line: true }));
  const screen = P.add(card([-.2, -.15, 0], [.2, -.15, 0], [.2, .15, 0], [-.2, .15, 0], [0, 0, 1, 1]), { skin: at.snow0 }).put(14.02, 1.29, -3.045);
  const steam = [0, 1, 2].map(() => P.add(card([-.07, -.07, 0], [.07, -.07, 0], [.07, .07, 0], [-.07, .07, 0], [0, 0, 1, 1], true), { skin: at.steam }));
  const flap = P.add(crate(-.02, 0, -.08, .08, -.36, .36, { X: at.brass, all: at.brass }), { line: true });
  const [fx, fy, fz] = BULBS[FLICKER];
  P.add(crate(-.008, .008, .1, ceilAt(fx) - fy, -.008, .008, at.dark)).put(fx, fy, fz); P.add(crate(-.03, .03, .04, .12, -.03, .03, at.steel)).put(fx, fy, fz);
  const bulb = P.add(loft([[-.07, .02], [-.03, .06], [.02, .06], [.05, .02]], 6), { skin: at.bulb }).put(fx, fy, fz);
  scene.add(P.build());
  /* the glow round every bulb and what it throws on the floor: two objects, drawn over the rest */
  const halo = sheet(16, 16), hg = halo.getContext('2d'), hr = hg.createRadialGradient(8, 8, 1, 8, 8, 8);
  hr.addColorStop(0, '#fff'); hr.addColorStop(.4, '#666'); hr.addColorStop(1, '#000'); hg.fillStyle = hr; hg.fillRect(0, 0, 16, 16);
  const haloMap = new THREE.CanvasTexture(halo);
  const glowOf = lamps => {
    const pos = [], uv = [], quad = (a, c, d, e) => { for (const [p, u, w] of [[a, 0, 0], [c, 1, 0], [d, 1, 1], [a, 0, 0], [d, 1, 1], [e, 0, 1]]) { pos.push(...p); uv.push(u, w); } };
    for (const [x, y, z] of lamps) {
      const f = floorAt(x) + .02, r = 1.9;
      quad([x - r, f, z + r], [x + r, f, z + r], [x + r, f, z - r], [x - r, f, z - r]);
      for (const [ax, az] of [[1, 0], [0, 1]]) { quad([x - ax * .45, y - .45, z - az * .45], [x + ax * .45, y - .45, z + az * .45], [x + ax * .45, y + .45, z + az * .45], [x - ax * .45, y + .45, z - az * .45]); quad([x + ax * .45, y - .45, z + az * .45], [x - ax * .45, y - .45, z - az * .45], [x - ax * .45, y + .45, z - az * .45], [x + ax * .45, y + .45, z + az * .45]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: haloMap, color: '#7a5a1e', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    mesh.renderOrder = 1; scene.add(mesh);
    return mesh;
  };
  glowOf(BULBS.filter((_, i) => i !== FLICKER));
  const unsure = glowOf([BULBS[FLICKER]]);
  /* For the pigeon, the words and whoever else has no light of its own. */
  scene.add(new THREE.AmbientLight('#a8d0d0', .5 * Math.PI));
  const lamp = new THREE.DirectionalLight('#ffd98a', .5 * Math.PI); lamp.position.set(.2, 1, .3); scene.add(lamp);

  /* ----- what is solid ----- */
  const tall = (x0, x1, z0, z1, y0 = 0, y1 = 8, extra) => box(x0, x1, z0, z1, y0, y1, { tag: 'wall', ...extra });
  const holed = (x, z0, z1) => [tall(x, x + THICK, z0, -DOOR.w), tall(x, x + THICK, DOOR.w, z1), tall(x, x + THICK, -DOOR.w, DOOR.w, DOOR.h)];
  const solids = [
    box(TOP.x0 - 1, TOP.x1, TOP.z0, TOP.z1, -1, TOP.y, { tag: 'landing', cam: false }),
    ...Array.from({ length: ST.treads }, (_, k) => box(ST.x0 + k * ST.run, ST.x0 + (k + 1) * ST.run, ST.z0, ST.z1, -1, stepY(k), { tag: 'step', cam: false })),
    tall(-1, ST.x1 + .001, TOP.z0 - 1, TOP.z0), tall(-1, ST.x1 + .001, TOP.z1, TOP.z1 + 1), tall(-1.4, -THICK, -DOOR.w, DOOR.w), tall(-1, 0, TOP.z0, -DOOR.w), tall(-1, 0, DOOR.w, TOP.z1), tall(-1, 0, -DOOR.w, DOOR.w, TOP.y + DOOR.h),
    tall(TOP.x0, ST.x1, TOP.z0, TOP.z1, ST.ceil, ST.ceil + 1), tall(ST.x1 - .1, ST.x1 + .1, LA.z0, LA.z1, LA.ceil, ST.ceil, { cam: false, hides: true }),
    tall(LA.x0, LA.x1, LA.z0 - 1, LA.z0), tall(LA.x0, LA.x1, LA.z1, LA.z1 + 1), tall(LA.x0, LA.x1, LA.z0, LA.z1, LA.ceil, LA.ceil + 1),
    ...holed(LA.x1, HA.z0, HA.z1),
    tall(HA.x0, HA.x1, HA.z0 - 1, HA.z0), tall(HA.x0, HA.x1, HA.z1, HA.z1 + 1), tall(HA.x0, HA.x1, HA.z0, HA.z1, HA.ceil, HA.ceil + 1),
    ...holed(HA.x1, HA.z0, HA.z1),
    tall(SU.x0, SU.x1, SU.z0 - 1, SU.z0), tall(SU.x0, SU.x1, SU.z1, SU.z1 + 1), tall(SU.x1, SU.x1 + 1, SU.z0, SU.z1), tall(SU.x0, SU.x1, SU.z0, SU.z1, SU.ceil, SU.ceil + 1),
    box(12.9, 15.1, -3.6, -2.8, 0, 1.05, { tag: 'counter', cam: false }), box(HA.x0, HA.x0 + .22, -3.5, -2.06, .9, 1.98, { tag: 'rack', cam: false }),
    box(21, 21.4, 3.1, 3.5, 0, 1.9, { tag: 'ficus', cam: false }),
    box(SU.x0 + .5, SU.x1 - .3, SU.z0, SU.z0 + .3, 0, 2.2, { tag: 'shelf', cam: false }), box(SU.x0 + .9, SU.x1 - .3, SU.z1 - .3, SU.z1, 0, 2.2, { tag: 'shelf', cam: false })
  ];
  const world = { solids, surface: (f, x) => x < ST.x1 ? 'stone' : 'tile' };

  let open = 0, back = 1, shake = 0, tick = -1;
  const pose3 = () => {
    leafT.put(-.05, TOP.y, -DOOR.w + .04, 0, -(1 - back) * Math.PI / 2);
    gate[0].put(GA.x0, 0, HA.z1 - .04, 0, -open * 1.4); gate[1].put(GA.x1, 0, HA.z1 - .04, 0, Math.PI + open * 1.4);
  };
  pose3(); P.flush();

  return {
    scene, world, floorAt: x => floorAt(x),
    lightAt(x, z) { let k = .25; for (const [lx, , lz] of BULBS) { const d = Math.hypot(lx - x, lz - z); if (d < 1.8) k = Math.max(k, .25 + .75 * (1 - (d / 1.8) ** 2)); } return k; },
    gates(k) { open = Math.max(0, Math.min(1, k)); pose3(); },
    back(k) { back = Math.max(0, Math.min(1, k)); pose3(); },
    rattle() { shake = 1; },
    update(dt, time) {
      const t = Math.floor(time * 16);
      if (t === tick) return;
      tick = t;
      screen.wear(at['snow' + t % 3]);
      steam.forEach((p, i) => { const life = (time * .45 + i / 3) % 1; p.put(13.25 + Math.sin(life * 6 + i) * .04, 1.3 + life * .7, -3.25, 0, .6, 0, .5 + life * 1.4).show(life < .85); });
      shake *= .82; if (shake < .02) shake = 0;
      flap.put(HA.x0 + .075, LODGE.slot.y, LODGE.slot.z, 0, 0, shake ? -.5 * shake * Math.abs(Math.sin(time * 40)) - .1 * shake : 0);
      /* the bulb over the new one: mostly on, never for long */
      const on = !((t * 7919) % 97 < 11 || (t % 96 > 80 && (t * 31) % 5 < 2));
      bulb.hue(on ? 1.3 : .35, on ? 1.25 : .33, on ? 1 : .3); unsure.visible = on;
      P.flush();
    }
  };
}

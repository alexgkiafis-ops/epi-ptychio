/* All that moves at the bakery of Ρολογάδες, and its cuckoo clock: the first errand of the town is told with these («ο κούκος του φούρνου», docs/places/town.md 7).
   What stands still of it is built into the town with everything else (fixtures(), called by workshops.js): the carved case with its roof, its wreath of leaves, its cog and its dial at 7:12,
   the pendulum that hangs straight, the cloth in the basket, the desk on the counter. What moves or changes is ONE thing to draw, with one black line: door, bird, the two chains, the pile
   of old exam papers, the trays that lie, the buns in the basket. Its corners are written anew only while something moves, so a bakery that nobody touches costs two drawings and nothing else.
   No shader of its own: the pictures' (batch.js lean) and the line's (ink.js, with the carousel's numbers). One picture of its own, 64 dots: a page of an exam, a chain, and white.

     createOven({ sound, rest }) → Promise of {          sound(name, { x, y, z, far, gain, delay }): game.sound of the place.   rest: slices() of game/next.js, it is built in steps
       group                 to be added to the scene. Metres of the town. room.js has done so: room.oven
       cuckoo({ silent })    the door springs open and swings right round, the bird comes out on its arm, bows and spreads its wings to each of its two notes, goes in, the door shuts: after
                             OUT seconds (1.6) it is as before, and it never stays outside. Called while it is out it begins again from where it is, without a jump, and OUT counts from then.
                             It plays 'flap' (the door), 'cuckoo' (the first note NOTE seconds after the call, the second CALL later) and 'flap' again by itself, when the picture is there.
                             silent: true: nothing is heard. → the oven, as every call here that changes something
       chain({ silent })     one pull: the red knob goes down a hand's breadth (lowest after .1 s) and comes up, the pine cone on the other chain goes up and settles: still again after PULL
                             seconds. It plays 'clack' by itself unless silent. The door stays shut: whoever wants the bird calls cuckoo() too
       tools                 { raw, gold, pale, black }: a tray with three buns for actor.carry(), the form of the baker's own (life.js prop): its foot is its origin, z away from whoever holds it.
                             raw: dough on a floured tray. gold: baked. pale: taken out too early, white and slumped. black: coal. Each is made when it is first asked for, once
       parcel                buns in a page of an old exam, for carry(): the stamp «ΙΟΥΝ 2015» is on the side that looks away from whoever holds it (+z).     bun   one black bun in a twist of that paper: its origin is in its middle
       put(where, state)     a tray lies there: where 'mouth' (on the hearth before the black of the oven, between its two fires, lit by them) or 'counter'. state 'raw' | 'gold' | 'pale' | 'black',
                             or null: nothing lies there
       basket(state)         'black' | 'gold': the buns in the basket at the door
       smoke(on)             dark, out of the mouth of the oven and along under the roof of the shop. It begins and ends puff by puff.      steam(on)   thin and white, over the tray on the counter
                             A thread of smoke rises by itself from a black tray, wherever it lies or is carried, while that is in a picture.
                             Through the lens `clockface` neither is seen, or they would tell what the oven does
       update(dt)            every frame.      look(eye)   before every picture: nothing of it is drawn from beyond FAR metres (45), or behind a house (createEye of sieve.js), its own too. room.js calls both
       lens(name, w, h)      'bakery' | 'clockface' | 'design' → LENSES[name](w, h): { from, at, across } for game.frame() and a scene's look(), for a screen of w × h (the window, if not said)
       busy                  the bird is out, or the door not yet shut         state   { door, out, pull, mouth, counter, basket, smoke, steam }: what one sees now. door and out 0 to 1, pull metres
       count()               { objects, triangles }: what all of it costs at most near by, with what stands still and one thing of each kind in somebody's hands
       probe                 for the tests }
     fixtures(t, q)          what stands still, for bakery() of workshops.js.      AT   where its things are in the metres of the town      SEE   what the drawing on the ground has to hold too */
import * as THREE from 'three';
import { lean } from '../../../engine/batch.js';
import { ink } from '../../../engine/ink.js';
import { costume, texture } from '../../../engine/paint.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { paint, part, tones, wear } from '../../../world/kit.js';
import { C, createSteam } from '../plain/look.js';
import { BLUE, CLOSE, GOLD, GREEN, INK, MILK, OAK, PALE, RED, WALL, face, quad } from './kit.js';
import { light } from './sun.js';

/* ---------- Where everything is. Metres of the shop: x east, y up from the street, z south from its wall ---------- */
export const SHOP = [7.65, 3, 19.3];
/** The middle of the clock on the wall. Its pull hangs where the spot of the town is (4.87 · 19.62), the pine cone as far to the other side. */
const CX = -2.97, HANG = .19, OUT_Z = .32, DEEP = .5;
const HOLE = { y: 2.11, w: .42, h: .42 }, PERCH = { y: 2.15, z: .245 }, REACH = .56, BIG = 1.2;   /* the little door's hole · where the bird sits inside · how far it comes out · how large it is, times bird() */
/* The door hangs on its east side and swings right round, until it lies nearly flat on the case beside its hole: nobody has it between himself and the bird, the wings have room, and
   where there was a red square there is a dark one with a pale one beside it. Radians when open. */
const HINGE = CX + HOLE.w / 2, DOOR = DEEP + .05, SWING = 2.8;
const HAND = .11;   /* a hand's breadth: one pull */
const COUNTER = [1.13, .91, -.28], MOUTH = [0, .97, -2.36], BASKET = [1.43, .75, .54], STAND = [.43, .91, -.3];
/** Seconds: the whole of one call of the cuckoo, and of one pull of its chain. Metres: from further away nothing of it is drawn. */
export const OUT = 1.6, PULL = .6, FAR = 45;
/** Where its things are, in the metres of the town: the middle of the clock's dial and of its little door, the knob one pulls,
    the trays that lie, the basket, the papers. And where people stand, on the paving. under: whoever listens under the clock, a step west of its chains, or in `bakery` he is before the pull,
    and it is pulled behind his back. pulls: whoever pulls. shows: where she holds up a tray for him at the drawing: further south or east than that the roof of the house opposite, or the awning, is before her. */
export const AT = { dial: [SHOP[0] + CX, SHOP[1] + 1.76, SHOP[2] + DEEP], door: [SHOP[0] + CX, SHOP[1] + HOLE.y + HOLE.h / 2, SHOP[2] + DEEP], pull: [SHOP[0] + CX + HANG, SHOP[1] + .95, SHOP[2] + OUT_Z], under: [4.35, SHOP[1], 20.6], pulls: [5.6, SHOP[1], 20], shows: [5, SHOP[1], 20.5],
  counter: [SHOP[0] + COUNTER[0], SHOP[1] + COUNTER[1], SHOP[2] + COUNTER[2]], mouth: [SHOP[0] + MOUTH[0], SHOP[1] + MOUTH[1], SHOP[2] + MOUTH[2]], basket: [SHOP[0] + BASKET[0], SHOP[1] + BASKET[1], SHOP[2] + BASKET[2]], papers: [SHOP[0] + STAND[0], SHOP[1] + STAND[1], SHOP[2] + STAND[2]] };
/** Points of the town that belong into the picture of the drawing on the ground (land/plan.js `see`): the ridge of the clock, its pull, and the tray she shows beside the corner of the awning (AT.shows). */
export const SEE = [{ x: SHOP[0] + CX, z: SHOP[2] + .3, up: 3.25 }, { x: SHOP[0] + CX + HANG, z: SHOP[2] + OUT_Z, up: .85 }, { x: 5.45, z: 20.5, up: 1.3 }];

/* ---------- Its own small sheet: a page of an old exam, a chain, and white for whatever has only a colour ---------- */
const PX = 64, PAGE = [0, 0, 48 / PX, 1], LINKS = [50 / PX, 54 / PX], BLANK = [60 / PX, .5], PAPER = '#fbf4e2';
/* ΙΟΥΝ 2015, dot by dot: so small the letters of the game make a V of the Υ and a hook of the 2, and it is the one thing on the page that is read. [where it begins, its eight rows] */
const O = ['.##.', '#..#', '#..#', '#..#', '#..#', '#..#', '#..#', '.##.'], STAMP = [[5, Array(8).fill('#')], [7, O], [12, ['#...#', '#...#', '.#.#.', '.#.#.', '..#..', '..#..', '..#..', '..#..']], [18, ['#..#', '##.#', '##.#', '#.##', '#.##', '#..#', '#..#', '#..#']],
  [25, ['.##.', '#..#', '...#', '...#', '..#.', '.#..', '#...', '####']], [30, O], [35, ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '.#.', '###']], [39, ['####', '#...', '#...', '###.', '...#', '...#', '#..#', '.##.']]];
function sheet() {
  const P = [PAPER, '#e9dfc6'], G = ['#544c5e', '#a59ca6'], B = tones(GOLD, .5, .75, 1, 1.25), R = C.red;
  const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, ring = (g, x, y, r, c) => { g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
  return paint(PX, PX, [...P, ...G, ...B, R, INK, '#ffffff'], g => {
    /* Printed, so that nobody has to read it: a heading with the seal of the school, three lines, the drawing of a machine with three circles, two more lines, and the stamp. */
    box(g, 0, 0, 48, 64, P[0]); box(g, 47, 0, 1, 64, P[1]); box(g, 0, 63, 48, 1, P[1]);
    box(g, 4, 3, 24, 2, G[0]); box(g, 4, 7, 15, 1, G[1]); ring(g, 40.5, 6.5, 3.5, G[1]); box(g, 3, 11, 42, 1, G[1]);
    for (const [y, l] of [[14, 40], [17, 37], [20, 27], [40, 38], [43, 25]]) box(g, 4, y, l, 1, G[1]);
    for (const x of [11.5, 24.5, 37.5]) ring(g, x, 30.5, 4, G[0]);
    ring(g, 37.5, 30.5, 2, G[0]); box(g, 3, 30, 4, 1, G[0]); box(g, 16, 30, 4, 1, G[0]); box(g, 29, 30, 4, 1, G[0]);
    g.strokeStyle = G[0]; g.beginPath(); g.moveTo(35.5, 35); g.quadraticCurveTo(31, 38.5, 26.5, 35); g.stroke();
    for (const [x, y, w, h] of [[3, 47, 42, 1], [3, 60, 42, 1], [3, 47, 1, 14], [44, 47, 1, 14]]) box(g, x, y, w, h, R);
    /* The town's own chain (paint.js), so that this one is of the same links as those of the shop with the weights. */
    for (let j = 0; j < PX; j += 4) { box(g, 50, j, 4, 3, B[2]); box(g, 51, j + 1, 2, 1, INK); box(g, 51, j + 3, 2, 1, B[1]); }
    box(g, 56, 0, 8, 64, '#ffffff');
    for (const [x, rows] of STAMP) for (const [j, row] of rows.entries()) for (const [i, dot] of [...row].entries()) if (dot === '#') box(g, x + i, 50 + j, 1, 1, R);
  }, { grain: 0, over: 2, clear: true });
}

/* ---------- Shapes ---------- */
const TAU = Math.PI * 2, clamp = k => Math.min(1, Math.max(0, k)), soft = k => (k = clamp(k), k * k * (3 - 2 * k)), mix = (a, b, k) => a + (b - a) * k;   /* mix: for the chain, which finds its way back to its script as the door does */
const flatly = list => shape(tri => { for (const t of list) tri(...t.map(p => [...p, 0, 0])); }, { flat: true });
/** Something round that stands on a flat ground and has no underside: rings [[y, rx, rz = rx, dx = 0]…] from its foot up, n corners, and a lid. wob: every second corner so much further out, as coal is. */
function mound(x, z, rings, n, wob = 0, flat = false) {
  const P = rings.map(([y, rx, rz = rx, dx = 0]) => Array.from({ length: n + 1 }, (_, i) => { const a = i % n / n * TAU, k = 1 + wob * (i % 2 ? 1 : -1); return [x + dx - Math.sin(a) * rx * k, y, z - Math.cos(a) * rz * k, 0, 0]; }));
  const top = rings[rings.length - 1];
  return shape(tri => {
    for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < n; i++) { tri(P[j][i], P[j][i + 1], P[j + 1][i + 1]); tri(P[j][i], P[j + 1][i + 1], P[j + 1][i]); }
    for (let i = 0; i < n; i++) tri(P[P.length - 1][i], P[P.length - 1][i + 1], [x + (top[3] ?? 0), top[0] + top[1] * .18, z, 0, 0]);
  }, { flat });
}
/** A carved leaf that lies in its own x and y, tip along x: two slopes down from a rib. back: it has an underside too, as something that hangs free. */
function leaf(len, wide, rib = .05, back = false) {
  const B = [0, 0, 0], T = [len, 0, .012], L = [len * .42, wide / 2, 0], R = [len * .42, -wide / 2, 0], M = [len * .45, 0, rib];
  return flatly([[B, R, M], [R, T, M], [T, L, M], [L, B, M], ...back ? [[B, L, T], [B, T, R]] : []]);
}
/** The same leaf flat, a finger larger all round: laid under it, it is its black edge. A wreath of thirteen has then half the corners of thirteen things with a line each. */
function rim(len, wide, by = .022) {
  const B = [-by * 1.6, 0, 0], T = [len + by * 1.8, 0, 0], L = [len * .42, wide / 2 + by * 1.25, 0], R = [len * .42, -wide / 2 - by * 1.25, 0];
  return flatly([[B, R, T], [B, T, L]]);
}
/** What a colour is at a corner: one for all of it, or (p, n) → colour. */
const hue = (tint, p, n) => typeof tint === 'function' ? tint(p, n) : tint;

/* ---------- The four trays ---------- */
/* Nobody mixes them up at ten metres: raw is a white tray (flour) with flat cream rounds, the other three are a black tray with three risen buns of one colour each: honey, chalk, coal.
   The pale ones have slumped to one side, the black ones have shrunk and have corners. tones: foot, belly, crown. */
const BUNS = {
  raw: { rings: [[0, .1], [.03, .102], [.046, .064]], tones: ['#d3b46c', '#ead08a', '#f3dfa6'], top: '#f8f2e6' },
  gold: { rings: [[0, .1], [.058, .124], [.128, .068]], tones: ['#b25f1c', '#eba338', '#ffd36c'], top: '#3d3542' },
  pale: { rings: [[0, .126], [.04, .132], [.082, .078, .078, .022]], tones: ['#c9bfb4', '#f1eadc', '#fdf9ef'], top: '#3d3542' },
  black: { rings: [[0, .092], [.046, .104], [.102, .052]], tones: ['#6a2a1e', '#2b2027', '#40343b'], top: '#3d3542', wob: .13 }
};
/** tris, lined: how many triangles a tray with its three buns is, and how many of them have the black line: every tray, so that one can lie where another lay. */
const TRAY = { w: .78, d: .42, h: .045, tris: 100, lined: 10 }, crust = ({ rings, tones }) => ([, y]) => tones[y < rings[1][0] / 2 ? 0 : y < (rings[1][0] + rings[2][0]) / 2 ? 1 : 2];
function tray(state) {
  const b = BUNS[state], sides = state === 'raw' ? '#4a3f4c' : INK;
  return [{ s: block(-TRAY.w / 2, TRAY.w / 2, 0, TRAY.h, -TRAY.d / 2, TRAY.d / 2, { skip: 'y' }), tint: (p, n) => n[1] > .5 ? b.top : sides, line: true },
    ...[-.25, 0, .25].map((x, i) => ({ s: mound(0, 0, b.rings, 6, b.wob), at: pose(x, TRAY.h, i === 1 ? -.02 : .03, i * 2.1), tint: crust(b) }))];
}
function heap(state) {
  const b = BUNS[state], rings = [[0, .15], [.07, .165], [.15, .09]].map(([y, r]) => [y, r * (state === 'black' ? .92 : 1)]);
  /* Five round the rim and one on top of them. */
  return [[.02, .01, .1, 0], ...Array.from({ length: 5 }, (_, i) => [Math.sin(i * TAU / 5 + .4) * .255, Math.cos(i * TAU / 5 + .4) * .255, -.02 + .025 * (i % 2), i + 1])].map(([x, z, y, i]) =>
    ({ s: mound(0, 0, rings, 5, b.wob ?? 0), at: pose(x, y, z, i * 1.3), tint: crust({ rings, tones: b.tones }) }));
}

/* ---------- Light ---------- */
const sun = (n, p) => light(n, [p[0] + SHOP[0], p[1] + SHOP[1], p[2] + SHOP[2]]);
/** What lies in the mouth has the two fires to its left and right and the dark of the oven behind it: a warm edge on each side, so that coal too is seen before the black. */
const FIRES = [[-.66, 1.3, -2.38], [.66, 1.3, -2.38]];
function fire(n, p) {
  let k = 0; for (const f of FIRES) { const d = [f[0] - p[0], f[1] - p[1], f[2] - p[2]], l = Math.hypot(...d); k += Math.max(0, (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l) * .62 / (.35 + l * l); }
  const up = Math.max(0, n[1]) * .2 + Math.max(0, n[2]) * .16;
  /* The last three are added, whatever the colour is: coal has none of its own to be lit, and glows where it looks at a fire. */
  return [.5 + up + 1.5 * k, .46 + up + .78 * k, .62 + up * .8 + .16 * k, .2 * k, .055 * k, .008 * k];
}
/** What somebody carries is lit as at the height of his hands under the awning, wherever he goes: it has no place of its own. */
const held = n => light(n, [SHOP[0], SHOP[1] + 1.2, SHOP[2] + 1]);

/* ---------- Corners: pieces → the lists a mesh is made of ---------- */
/* pieces: [{ s, tint, line, skin, at }]. line: true, it has a black line too. 'only': it is nothing but that line, round pieces that are open by themselves. home: where their own metres are in those of the shop. lit(n, p): the light there. skin: the shape's own uv are places on the sheet.
   at: where this piece is among the others. Its colours are asked in its own metres, before that: a bun knows how high a corner is in it wherever it lies. */
function cast(pieces, home, lit) {
  const pos = [], uv = [], col = [], rest = [], lrest = [], lway = [], v = new THREE.Vector3(), w = new THREE.Vector3(), turn = new THREE.Matrix3().getNormalMatrix(home), c = new THREE.Color();
  for (const { s: own, tint, line = false, skin = false, at = null } of pieces) {
    const s = at ? placed(own, at) : own;
    for (let i = 0; i < s.pos.length; i += 3) {
      c.set(hue(tint, [own.pos[i], own.pos[i + 1], own.pos[i + 2]], [own.nor[i], own.nor[i + 1], own.nor[i + 2]]));
      v.fromArray(s.pos, i); w.fromArray(s.nor, i); rest.push(v.x, v.y, v.z);
      v.applyMatrix4(home); w.applyMatrix3(turn).normalize(); const k = lit([w.x, w.y, w.z], [v.x, v.y, v.z]);
      if (line !== 'only') { pos.push(v.x, v.y, v.z); col.push(c.r * k[0] + (k[3] ?? 0), c.g * k[1] + (k[4] ?? 0), c.b * k[2] + (k[5] ?? 0)); if (skin) uv.push(s.uv[i / 3 * 2], s.uv[i / 3 * 2 + 1]); else uv.push(...BLANK); }
    }
    if (line) { lrest.push(...s.pos); lway.push(...s.out ?? s.soft); }
  }
  return { pos, uv, col, rest, lrest, lway };
}
const put = new THREE.Vector3(), way = new THREE.Vector3(), turned = new THREE.Matrix3();
/** One thing to draw of many parts, each of which goes where its own matrix says. */
function forge(material) {
  const all = { pos: [], uv: [], col: [], lpos: [], lway: [] }, parts = {};
  let geo, edge;
  const f = {
    parts,
    /** A part: what moves as one. Its pieces are in its own metres. */
    part(name, home, pieces, lit = sun) {
      const c = cast(pieces, home, lit), p = parts[name] = { name, home, from: all.pos.length / 3, n: c.rest.length / 3, lfrom: all.lpos.length / 3, ln: c.lrest.length / 3, rest: c.rest, lrest: c.lrest, lway: c.lway, at: home.clone() };
      all.pos.push(...c.pos); all.uv.push(...c.uv); all.col.push(...c.col);
      for (let i = 0; i < c.lrest.length; i += 3) { all.lpos.push(0, 0, 0); all.lway.push(0, 0, 0); }
      return p;
    },
    /** Room for a part that is not there yet: so many triangles, so many of them with a black line. fill() puts something into it. */
    room(name, home, tris, lined) {
      const zeros = n => new Array(n).fill(0), p = parts[name] = { name, home, from: all.pos.length / 3, n: tris * 3, lfrom: all.lpos.length / 3, ln: lined * 3, rest: zeros(tris * 9), lrest: zeros(lined * 9), lway: zeros(lined * 9), at: home.clone() };
      for (let i = 0; i < tris * 3; i++) { all.pos.push(0, 0, 0); all.uv.push(...BLANK); all.col.push(0, 0, 0); }
      for (let i = 0; i < lined * 9; i++) { all.lpos.push(0); all.lway.push(0); }
      return p;
    },
    build() {
      const dyn = (list, n) => { const a = new THREE.BufferAttribute(new Float32Array(list), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
      geo = new THREE.BufferGeometry(); geo.setAttribute('position', dyn(all.pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(all.uv), 2)); geo.setAttribute('color', dyn(all.col, 3));
      edge = new THREE.BufferGeometry(); edge.setAttribute('position', dyn(all.lpos, 3)); edge.setAttribute('normal', dyn(all.lway, 3));
      const mesh = new THREE.Mesh(geo, material), line = new THREE.Mesh(edge, ink({ line: .02, gone: FAR }));   /* the very line of the carousel (fair.js), which is the other thing here that moves */
      mesh.name = 'oven'; line.name = 'oven lines'; line.renderOrder = .5;
      for (const o of [mesh, line]) { o.matrixAutoUpdate = false; o.userData.moves = true; }
      for (const p of Object.values(parts)) f.move(p.name, p.home);
      return { mesh, line };
    },
    /** The part stands where this matrix says, its black line with it. */
    move(name, m) {
      const p = parts[name], a = geo.attributes.position, b = edge.attributes.position, c = edge.attributes.normal; p.at.copy(m);
      for (let i = 0; i < p.n; i++) { put.fromArray(p.rest, i * 3).applyMatrix4(m); a.setXYZ(p.from + i, put.x, put.y, put.z); }
      if (p.n) a.needsUpdate = true;
      if (!p.ln) return;
      turned.setFromMatrix4(m);   /* its parts turn and slide, and one is stretched along itself: the way out of a corner turns with it and keeps its length */
      for (let i = 0; i < p.ln; i++) { put.fromArray(p.lrest, i * 3).applyMatrix4(m); b.setXYZ(p.lfrom + i, put.x, put.y, put.z); const l = Math.hypot(p.lway[i * 3], p.lway[i * 3 + 1], p.lway[i * 3 + 2]); way.fromArray(p.lway, i * 3).applyMatrix3(turned).setLength(l); c.setXYZ(p.lfrom + i, way.x, way.y, way.z); }
      b.needsUpdate = c.needsUpdate = true;
    },
    /** Other pieces in the place of a part, as many corners as it has: another tray, other buns. null: nothing is there, and nothing of it is drawn. */
    fill(name, pieces, lit = sun) {
      const p = parts[name], a = geo.attributes.position, k = geo.attributes.color;
      if (!pieces) { for (let i = 0; i < p.n; i++) a.setXYZ(p.from + i, 0, 0, 0); for (let i = 0; i < p.ln; i++) edge.attributes.position.setXYZ(p.lfrom + i, 0, 0, 0); a.needsUpdate = edge.attributes.position.needsUpdate = true; return; }
      const c = pieces.cast ??= {}, made = c[name] ??= cast(pieces, p.home, lit);
      if (made.rest.length !== p.n * 3 || made.lrest.length !== p.ln * 3) throw new Error(`«${name}» has ${p.n} corners, and what should lie there ${made.rest.length / 3}`);
      p.rest = made.rest; p.lrest = made.lrest; p.lway = made.lway; k.array.set(made.col, p.from * 3); k.needsUpdate = true; f.move(name, p.at);
    }
  };
  return f;
}

/* ---------- The clock: what of it moves ---------- */
const BIRD = { back: BLUE, breast: MILK, beak: '#f28c1c', wing: '#4f86c6' };
/* The bird in its own metres: it stands on the end of its arm at 0 · 0 · 0 and looks along z, out of the wall. Carved, so its faces are flat. BIG times this it is still shorter than the case is deep. */
function bird() {
  const lying = pose(0, .115, -.02, 0, 1, Math.PI / 2), coat = ([, y, z]) => y > .135 + .1 * z ? BIRD.back : BIRD.breast;
  const body = placed(loft([[-.13, .022, .022], [-.05, .088, .082], [.05, .102, .096], [.12, .058, .06]], 5, true), lying), head = loft([[.15, .05, .05, 0, .075], [.195, .078, .078, 0, .08], [.255, .072, .07, 0, .08], [.292, .03, .03, 0, .075]], 5, true);
  const tail = flatly([[[-.05, .12, -.12], [.05, .12, -.12], [0, .205, -.2]], [[.05, .12, -.12], [-.05, .12, -.12], [0, .205, -.2]], [[-.05, .12, -.12], [0, .1, -.195], [.05, .12, -.12]], [[0, .1, -.195], [-.05, .12, -.12], [0, .205, -.2]], [[.05, .12, -.12], [0, .1, -.195], [0, .205, -.2]]]);
  /* An eye lies on the facet of the head that looks forward and aside, a finger before it. */
  const eye = s => { const a = [s * .059, .256, .108], b = [s * .0647, .222, .0917], c = [s * .0533, .222, .1243]; return flatly([s > 0 ? [a, c, b] : [a, b, c]]); };
  return [{ s: body, tint: coat, line: true }, { s: head, tint: ([, y]) => y > .236 ? BIRD.back : BIRD.breast, line: true }, { s: tail, tint: BIRD.back }, { s: eye(1), tint: INK }, { s: eye(-1), tint: INK }];
}
/** A mandible: a wedge from the face to its tip, in the metres of its own hinge at the corner of the mouth. up: 1 the upper, -1 the lower. */
function bill(up) { const A = [-.034, 0, 0], B = [.034, 0, 0], T = [0, 0, .06], R = [0, up * .034, .004]; return flatly([[A, B, T], [B, A, R], [A, T, R], [B, R, T]].map(t => up > 0 ? t : [t[1], t[0], t[2]])); }
/** A wing in the metres of its shoulder: folded it lies back along the body. Its outer half is cream: from the drawing, high over the street, one sees the bird from above, blue on dark, and knows it by its two pale wings. s: 1 the one on its left (east), -1 the other. */
function wing(s) {
  const o = s * .006, t = s * .026, A = [[o, .02, .04], [o, -.1, .01], [o, -.04, -.2], [o, .012, -.12]], B = A.map(([, y, z]) => [t, y, z]), list = [[A[0], A[2], A[1]], [A[0], A[3], A[2]], [B[0], B[1], B[2]], [B[0], B[2], B[3]]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; list.push([A[i], A[j], B[j]], [A[i], B[j], B[i]]); }
  return flatly(s > 0 ? list : list.map(([a, b, c]) => [b, a, c]));
}
const SHOULDER = [.094, .165, .005], MOUTH_OF_BIRD = [0, .212, .148];

/* ---------- What stands still, built into the town ---------- */
const LINE = 30;   /* the black line of the clock holds as far as the lens of the drawing stands from it (16 m on a phone held upright), not only for whoever is before it */
/* A wreath of carved leaves round the case, as every cuckoo clock of the mountains has: [from the middle, height, which way in degrees, long, wide]. Each begins behind the case. */
const LEAVES = [...[[2.46, 38, .4], [2.22, 19, .37], [1.98, 0, .38], [1.75, -19, .37], [1.53, -40, .4]].flatMap(([y, a, l], i) => [[.3, y, a, l, .23, i % 2], [-.3, y, 180 - a, l, .23, 1 - i % 2]]), [-.25, 1.5, 250, .36, .22, 0], [0, 1.52, 270, .3, .2, 1], [.25, 1.5, 290, .36, .22, 0]];
const BODY = { y: 1.42, top: 2.58, w: .8 }, ROOF = { top: 3.12, out: .62, drop: .6, thick: .07, deep: DEEP + .09 };
/** t: the tools of the town for what stands in the street, q: for what stands inside the shop (kit.js). → how many triangles that was. */
export function fixtures(t, q) {
  const before = t.stats.n, D = Math.PI / 180, greens = [C.leafDark, GREEN];
  /* Leaves first, flat on the wall: the case stands before them. */
  for (const [u, y, a, len, wide, k] of LEAVES) { const at = t.move(pose(CX + u, y, .04, 0, 1, 0, a * D)); at.put(rim(len, wide), INK); at.move(pose(0, 0, .012)).put(leaf(len, wide), greens[k]); }
  t.rect(CX, BODY.y, DEEP / 2, BODY.w, BODY.top - BODY.y, DEEP, OAK, 'plank', false, undefined, 'z');
  /* It hangs as high as his head, and he is told to stand under it: without a body of its own it was over his ears (the user, 27/12/2026). */
  t.solid(CX, BODY.y, DEEP / 2, BODY.w, ROOF.top - BODY.y, DEEP, { cam: false });
  /* The gable, up to the underside of the two slopes of the roof. */
  const slope = Math.atan2(ROOF.drop, ROOF.out), long = Math.hypot(ROOF.out, ROOF.drop), under = ROOF.thick / Math.cos(slope) + .004, half = BODY.w / 2, eave = ROOF.top - under - half * Math.tan(slope);
  const G = [[-half, BODY.top], [half, BODY.top], [half, eave], [0, ROOF.top - under], [-half, eave]].map(([u, y]) => [CX + u, y, DEEP, u / WALL, y / WALL]);
  t.put(shape(tri => { for (let i = 1; i < 4; i++) tri(G[0], G[i], G[i + 1]); }, { flat: true }), OAK, 'plank');
  /* One black line round box and gable together: the box's own ran across the foot of the gable as a row of dashes. */
  const H = [[-half, BODY.y], [half, BODY.y], [half, eave], [0, ROOF.top - under], [-half, eave]], F = H.map(([u, y]) => [CX + u, y, DEEP]), K = H.map(([u, y]) => [CX + u, y, 0]);
  t.put(flatly([...[1, 2, 3].flatMap(i => [[F[0], F[i], F[i + 1]], [K[0], K[i + 1], K[i]]]), ...H.flatMap((_, i) => { const j = (i + 1) % 5; return [[F[i], K[i], K[j]], [F[i], K[j], F[j]]]; })]), '#ffffff', 'none', LINE);
  for (const s of [-1, 1]) t.move(pose(CX, ROOF.top, 0, 0, 1, 0, -s * slope)).rect(s * (long / 2 - .03), -ROOF.thick, ROOF.deep / 2, long, ROOF.thick, ROOF.deep, GREEN, 'plain');
  /* And one round both slopes: with one each, the two crossed at the ridge, and from above, where the drawing is seen from, two rows of dashes ran along it. */
  const sin = Math.sin(slope), cos = Math.cos(slope), out = long - .03, ex = cos * out, ey = ROOF.top - sin * out, R = [[0, ROOF.top], [-ex, ey], [-ex + sin * ROOF.thick, ey - cos * ROOF.thick], [0, ROOF.top - ROOF.thick / cos], [ex - sin * ROOF.thick, ey - cos * ROOF.thick], [ex, ey]], V = z => R.map(([u, y]) => [CX + u, y, z]), front = V(ROOF.deep), back = V(0);
  t.put(flatly([...[[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]].map(c => c.map(i => front[i])), ...R.flatMap((_, i) => { const j = (i + 1) % 6; return [[front[i], back[i], back[j]], [front[i], back[j], front[j]]]; })]), '#ffffff', 'none', LINE);
  t.pic('cog', CX, BODY.top + .02, DEEP + .012, .3, .3, GOLD);
  t.pic('clock', CX, 1.47, DEEP + .01, .58, .58, MILK);
  /* The hole of the little door: pale wood round it, and the dark inside. The bird waits behind that, and comes through it. */
  t.put(face(CX, HOLE.y - .04, DEEP + .006, HOLE.w + .08, HOLE.h + .08), PALE);
  t.put(face(CX, HOLE.y, DEEP + .012, HOLE.w, HOLE.h), INK);
  /* Nobody winds the clocks: its pendulum hangs straight, and shorter than the pull, which is the one thing here to take hold of. A leaf of brass, as on every such clock. */
  t.rect(CX, 1.26, .14, .03, .18, .02, GOLD, 'plain', false, undefined, 'yY');
  t.move(pose(CX, 1.29, .13, 0, 1, 0, -Math.PI / 2)).put(leaf(.21, .15, .03, true), GOLD, 'plain', LINE);
  /* A cloth over the rim of the basket at the door, so that one sees at once what lies on it. */
  t.put(mound(BASKET[0], BASKET[2], [[BASKET[1] - .11, .5], [BASKET[1] + .01, .468]], 8), MILK);
  /* On her counter: a little desk with the old exam papers she wraps her buns in. It leans to the street, so that whoever passes sees the page and its stamp. */
  const [x, y, z] = STAND, h = DESK.deep * Math.tan(DESK.lean), w = DESK.wide / 2, d = DESK.deep / 2, A = s => [[x + s * w, y, z - d], [x + s * w, y, z + d], [x + s * w, y + h, z - d]];
  const [a, b, c] = A(-1), [e, f, g] = A(1);
  q.solid(x, y, z - d / 2, 2 * w, h + .07, d, { cam: false });
  q.solid(x, y, z + d / 2, 2 * w, h / 2 + .07, d, { cam: false });
  q.put(flatly([[a, b, c], [e, g, f], [a, c, g], [a, g, e], [c, b, f], [c, f, g], [a, e, f], [a, f, b]]), OAK, 'plain', CLOSE);
  q.move(desk()).rect(0, 0, -.015, DESK.wide, .1, .03, OAK, 'plain', false, undefined, 'y');   /* the ledge the pages stand on */
  return STILL.triangles = t.stats.n - before;
}
/* How wide and deep the desk is, and how far it leans, radians. desk(): the metres of its slope, from its foot: y out of it, z down it. */
const DESK = { wide: .4, deep: .36, lean: .62 }, desk = () => pose(STAND[0], STAND[1], STAND[2] + DESK.deep / 2, 0, 1, DESK.lean);
/** What fixtures() added to the town, for count(). */
const STILL = { triangles: 0 };

/* ---------- The lenses ---------- */
const P = (x, y, z) => ({ x, y, z });
/** Half of what a screen of that shape shows up and down for every metre of distance: a tall narrow one opens its lens (engine/view.js). */
const tall = (w, h) => Math.max(Math.tan(27.5 * Math.PI / 180), Math.min(1, .62 * h / w));
/** Three pictures of the errand, for a screen of w × h: { from, at, across } as game.frame() and a scene's look() take it. None of them ever stands back from where it is: behind each is a wall
    or the ground, and from inside a house the lens sees the black of its lines. So `across` is always less than the screen shows. */
export const LENSES = {
  /* Low, from the south edge of the street: clock, chain, mouth, counter and basket under the lip of the awning, and room for three who stand there: under the clock (AT.under), at the mouth,
     beside the basket (10.15 · 20.6). The row is 6.6 m long and the street 5.3 m wide: a screen that is not half as wide again as it is high sees it from the east end of that edge,
     along the row, with the basket near and the clock far. */
  bakery: (w, h) => w < h * 1.5 ? { from: P(11.2, 4.5, 24.45), at: P(7.36, 4.45, 19.3), across: 5 } : { from: P(7.55, 4.45, 24.45), at: P(7.5, 4.42, 19.3), across: 6.8 },
  /* The clock and its chains, from the ground and from the west, as whoever stands under it looks up: the wall of the shop is before its oven from here, and its counter is under the picture.
     Nothing tells whether a tray is in: smoke and steam, which rise into it, are not drawn for a lens that stands there (look). On a wide screen whoever stands under the clock is in it on the right, and does not hide the pull. One held upright sees twice as much up and down,
     so it stands nearer and looks up more steeply, until the counter is under its picture too. */
  clockface: (w, h) => w < h ? { from: P(3.5, 3.28, 20.3), at: P(4.6, 3.28 + 1.304 * Math.tan(.21 + Math.atan(tall(w, h))), 19.6), across: 1.4 } : { from: P(2.93, 3.28, 20.5), at: P(4.55, 4.75, 19.55), across: 1.4 },
  /* Over the drawing on the ground, seen from the south: the stair, the clock with its chains and the corner of the awning above it. The roof of the house opposite hides the street under the awning up to z 21. It is the very picture that land/plan.js gives
     the three places when it is told SEE: 12.9 m away on a wide screen, 15.6 m and steeper on one held upright. */
  design: (w, h) => w < h ? { from: P(-.45, 17.88, 30.83), at: P(-.45, 4, 26.37), across: 11.8 } : { from: P(.25, 14.27, 31), at: P(.25, 4, 25.25), across: 8.4 }
};

/** Is the lens behind the front of its house, and all of the bakery behind that? The sieve knows a shop only by its back half, for its front is open (room.js), and from the square, where the whole plain
    is in the picture and every triangle counts, it had all of this drawn for nobody. What stands out of the wall is in a box from the wall to OUTER: it is hidden if each of its far corners is seen through the front. */
const FRONT = [3.4, 11.9, 8.4], OUTER = [3.9, 9.7, 3.3, 6.2, 20.5];
function behind({ x, y, z }) {
  const k = SHOP[2] - z; if (k <= .05 || k < 4.2 && Math.abs(x - SHOP[0]) < 2 && y < SHOP[1] + 3.4) return false;   /* before it, or in the shop */
  for (let i = 0; i < 4; i++) { const t = k / (OUTER[4] - z), u = x + (OUTER[i & 1] - x) * t, v = y + (OUTER[2 + (i >> 1)] - y) * t; if (u < FRONT[0] || u > FRONT[1] || v > FRONT[2]) return false; }
  return true;
}

export async function createOven({ sound = () => {}, rest = async () => {} } = {}) {
  /* Its picture is painted in a slice of its own, as every picture of the town is (engine/paint.js): on a weak computer that is the longest thing here, some milliseconds. */
  const map = texture(await costume(rest, sheet), { repeat: false }), paper = lean(map, { alphaTest: .5 }); paper.name = 'oven';
  await rest();
  const at = pose(...SHOP), group = new THREE.Group(); group.name = 'bakery'; group.matrixAutoUpdate = false; group.matrix.copy(at); group.matrixWorldNeedsUpdate = true;
  const f = forge(paper), T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), still = T(0, 0, 0);

  /* The little door, in the metres of its hinge, which is on its outer face: swung right round, all of its wood is before the case. Red outside as the awning is, pale inside, a brass knob. */
  f.part('door', T(HINGE, 0, DOOR), [
    { s: block(-HOLE.w, 0, HOLE.y, HOLE.y + HOLE.h, -.03, 0, { size: 0 }), tint: (p, n) => n[2] > .5 ? RED : n[2] < -.5 ? MILK : tones(RED, .7)[0], line: true },
    { s: flatly([[[-.3, 2.32, .004], [-.21, 2.225, .004], [-.12, 2.32, .004]], [[-.3, 2.32, .004], [-.12, 2.32, .004], [-.21, 2.415, .004]]]), tint: MILK },
    { s: block(-.395, -.355, 2.3, 2.34, 0, .025, { size: 0, skip: 'z' }), tint: GOLD }]);
  f.part('arm', still, [{ s: block(-.028, .028, -.034, 0, 0, 1, { size: 0, skip: 'z' }), tint: (p, n) => n[1] > .5 ? C.plank : OAK }]);
  await rest();
  f.part('bird', still, bird());
  await rest();
  f.part('bill', still, [{ s: bill(1), tint: BIRD.beak }]); f.part('jaw', still, [{ s: bill(-1), tint: tones(BIRD.beak, .8)[0] }]);
  for (const s of [1, -1]) f.part(s > 0 ? 'wingL' : 'wingR', still, [{ s: wing(s), tint: ([, , z]) => z < -.1 ? MILK : BIRD.wing, line: true }]);
  await rest();
  /* The two chains hang out of the case near its front. Each is seen from the street and from either side, and goes up into the case further than a pull takes it out. */
  const links = (x, y0, y1) => { const v = y => 1 - (1.62 - y) / (PX * .02), uv = [LINKS[0], v(y0), LINKS[1], v(y1)], w = .04, z = OUT_Z;
    return [face(x, y0, z, 2 * w, y1 - y0, uv), quad([x, y0, z - w], [x, y0, z + w], [x, y1, z + w], [x, y1, z - w], uv), quad([x, y0, z + w], [x, y0, z - w], [x, y1, z - w], [x, y1, z + w], uv)].map(s => ({ s, tint: '#ffffff', skin: true })); };
  f.part('pull', still, [...links(CX + HANG, 1.04, 1.6), { s: placed(loft([[.86, .018], [.91, .062], [.99, .066], [1.04, .03]], 5), T(CX + HANG, 0, OUT_Z)), tint: RED, line: true }]);
  await rest();
  /* A pine cone of brass: three rows of scales, each wider than the one under it begins. */
  f.part('cone', still, [...links(CX - HANG, .74, 1.44), { s: placed(loft([[.38, .016], [.46, .08], [.535, .058], [.61, .085], [.74, .03]], 5, true), T(CX - HANG, 0, OUT_Z)), tint: ([, y]) => y < .42 || y > .5 && y < .57 ? tones(GOLD, .72)[0] : GOLD, line: true }]);
  await rest();
  /* The old exam papers on their desk: the page on top is read from the street, and a thumb of pages under it.
     The edges of the pile wear three printed lines of the page: so many sheets, seen from the side. */
  const sheets = wear(block(-.16, .16, 0, .09, -.44, -.03, { size: 0, skip: 'yY' }), part(PAGE, .08, .2, .9, .36)), top = quad([-.16, .09, -.03], [.16, .09, -.03], [.16, .09, -.44], [-.16, .09, -.44], PAGE);
  f.part('papers', desk(), [{ s: sheets, tint: '#e2d6bd', skin: true, line: true }, { s: top, tint: '#ffffff', skin: true }]);
  /* Where a tray may lie there is room for one, and nothing in it: a tray is made when somebody first puts it there. */
  f.room('counter', T(...COUNTER), TRAY.tris, TRAY.lined); f.room('mouth', T(...MOUTH), TRAY.tris, TRAY.lined);
  await rest();
  f.part('basket', T(...BASKET), heap('black'));
  await rest();
  const { mesh, line } = f.build();
  /* One ball round all of it, wherever its parts are: nobody measures it again while they move. */
  for (const o of [mesh, line]) o.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(-.85, 1.7, -.9), 3.9);
  group.add(mesh, line);
  const puffs = createSteam(SMOKE + STEAM + THREAD); puffs.mesh.name = 'oven smoke'; puffs.mesh.visible = false;
  const whole = new THREE.Group(); whole.name = 'oven'; whole.add(group, puffs.mesh);

  /* ---------- What lies where ---------- */
  const kinds = {}, kind = (make, state) => (kinds[make.name] ??= {})[state] ??= make(state);
  const lying = { mouth: null, counter: null }, show = { basket: 'black', smoke: false, steam: false };
  /* ---------- What somebody carries ---------- */
  const carried = (name, pieces, lit = held) => {
    const c = cast(pieces, still, lit), g = new THREE.BufferGeometry(), o = new THREE.Group();
    g.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c.col, 3)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, paper); m.name = o.name = name; m.matrixAutoUpdate = false; o.add(m);
    /* Paper is as pale as an apron or a paving stone: it has the black line that everything near here has. A tray has its own dark rim. */
    if (c.lrest.length) { const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(c.lrest, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(c.lway, 3)); const l = new THREE.Mesh(e, line.material); l.name = name + ' line'; l.renderOrder = .5; l.matrixAutoUpdate = false; o.add(l); }
    return o;
  };
  const made = {}, lazy = (to, name, make) => Object.defineProperty(to, name, { enumerable: true, get: () => made[name] ??= make() });
  const tools = {}; for (const state of Object.keys(BUNS)) lazy(tools, state, () => carried('tray ' + state, tray(state).map(p => ({ ...p, line: false }))));

  /* ---------- The cuckoo ---------- */
  /* Seconds from the call. The door has to be out of the way before the bird is in the hole, and the bird inside before the door comes back across it:
     it begins to shut while the bird still goes in, for it has a long way round, and is before the hole only in its last third. */
  const S = { comes: .1, notes: [[NOTE, .3], [NOTE + CALL, .36]], goes: [1.08, 1.32], shuts: [1.2, 1.54], end: 1.56 };
  /* A spring that is let go: at rest when it begins, a little too far, and back. So nothing is at its fastest in its first frame. */
  const spring = (t, slow, beats) => t <= 0 ? 0 : 1 - Math.exp(-t / slow) * (Math.cos(beats * t) + Math.sin(beats * t) / (slow * beats)), bump = (u, from, len) => u < from || u > from + len ? 0 : Math.sin(Math.PI * (u - from) / len) ** 2;
  const script = u => {
    const note = S.notes.reduce((s, [from, len]) => s + bump(u, from, len), 0);
    return { door: u >= S.end ? 0 : spring(u, .16, 6.5) * (1 - soft((u - S.shuts[0]) / (S.shuts[1] - S.shuts[0]))),
      out: u >= S.goes[1] ? 0 : spring(u - S.comes, .1, 10) * (1 - soft((u - S.goes[0]) / (S.goes[1] - S.goes[0]))),
      bow: note, beak: Math.min(1, note * 2.4), wing: S.notes.reduce((s, [from, len]) => s + bump(u, from - .03, len * .92), 0) };
  };
  const KEYS = ['door', 'out', 'bow', 'beak', 'wing'], BLEND = .14;
  let u = Infinity, from = 0, off = null, now = script(Infinity), dirty = true, mute = false, sung = true, shut = true;
  /* ---------- The chain ---------- */
  const down = v => v < .1 ? HAND * (1 - (1 - v / .1) ** 2) : v < .16 ? HAND : v < .44 ? HAND * (1 - soft((v - .16) / .28)) - .014 * Math.sin(Math.PI * clamp((v - .3) / .28)) : -.014 * Math.sin(Math.PI * clamp((v - .3) / .28));
  const rise = v => down(v - .02) + (v > .44 ? .018 * Math.exp(-(v - .44) / .16) * Math.sin(TAU * (v - .44) / .2) : 0), sway = v => .05 * Math.exp(-v / .45) * Math.sin(TAU * v / .52);
  let v = Infinity, pulled = 0, lifted = 0, swung = 0, held0 = null;
  const m = new THREE.Matrix4(), a = new THREE.Matrix4();
  function arrange() {
    const { door, out, bow, beak, wing } = now, z = PERCH.z + out * REACH;
    f.move('door', m.makeTranslation(HINGE, 0, DOOR).multiply(a.makeRotationY(door * SWING)));
    /* Its arm is as long as the bird is out of the case, and begins inside it. */
    f.move('arm', m.makeTranslation(CX, PERCH.y, .08).multiply(a.makeScale(1, 1, z + .07 * BIG - .08)));
    const body = new THREE.Matrix4().makeTranslation(CX, PERCH.y, z).multiply(a.makeRotationX(bow * .56)).multiply(a.makeScale(BIG, BIG, BIG));
    f.move('bird', body);
    f.move('bill', m.copy(body).multiply(a.makeTranslation(...MOUTH_OF_BIRD)).multiply(a.makeRotationX(-beak * .16)));
    f.move('jaw', m.copy(body).multiply(a.makeTranslation(...MOUTH_OF_BIRD)).multiply(a.makeRotationX(.12 + beak * .5)));
    for (const s of [1, -1]) f.move(s > 0 ? 'wingL' : 'wingR', m.copy(body).multiply(a.makeTranslation(s * SHOULDER[0], SHOULDER[1], SHOULDER[2])).multiply(a.makeRotationZ(s * wing * .5)).multiply(a.makeRotationY(-s * wing * 1.5)));
    f.move('pull', m.makeTranslation(0, -pulled, 0));
    /* The cone swings a little about where its chain leaves the case. */
    f.move('cone', m.makeTranslation(CX - HANG, 1.42 + lifted, OUT_Z).multiply(a.makeRotationZ(swung)).multiply(a.makeTranslation(-(CX - HANG), -1.42, -OUT_Z)));
  }
  arrange();

  /* ---------- Smoke and steam ---------- */
  const air = Array.from({ length: SMOKE + STEAM + THREAD }, () => ({ on: false, t: 0, x: 0, y: 0, z: 0 }));
  let clock = 0, near = true, seen = true, ear = null, deaf = false;   /* deaf to all but the chain: through the lens `clockface`, where nothing may tell what the oven does, no smoke and no steam is seen */
  /** Where a black tray is now, in the metres of the town: one that lies, or one in somebody's hands that is in a picture. */
  const coal = new THREE.Vector3();
  function burns() {
    for (const [where, p] of [['counter', COUNTER], ['mouth', MOUTH]]) if (lying[where] === 'black') return coal.set(SHOP[0] + p[0], SHOP[1] + p[1] + .14, SHOP[2] + p[2]);
    const o = made.black; if (!o?.parent) return null;
    for (let p = o; p; p = p.parent) if (!p.visible) return null; else if (!p.parent && !p.isScene) return null;
    return coal.setFromMatrixPosition(o.children[0].matrixWorld).setY(coal.y + .14);
  }
  function breathe() {
    let any = false; const src = burns();
    for (const [i, p] of air.entries()) {
      const smoke = i < SMOKE, steam = !smoke && i < SMOKE + STEAM, thread = !smoke && !steam;
      {
        /* Each puff is born when its turn in the round comes, where its source is then, and lives its life out wherever that goes meanwhile. */
        const n = smoke ? SMOKE : steam ? STEAM : THREAD, j = smoke ? i : steam ? i - SMOKE : i - SMOKE - STEAM, life = smoke ? 2.6 : steam ? 1.9 : 1.5, k = (clock / life + j / n) % 1, born = k < p.t; p.t = k;
        if (born) { p.on = smoke ? show.smoke : steam ? show.steam : !!src; if (thread && src) { p.x = src.x; p.y = src.y; p.z = src.z; } }
        if (!p.on) { if (p.shown) { puffs.set(i, 0, 0, 0, 0, 1); p.shown = false; } continue; }
        any = p.shown = true; const w = Math.sin(j * 2.4), q = Math.cos(j * 1.7);
        /* Round and whole for most of its life, and gone in dots at its end: a puff that is thin from the start is a grey disc one looks through. */
        if (smoke) puffs.set(i, SHOP[0] + w * .44 * (1 - k * .3), SHOP[1] + 1.78 + 1.12 * k ** .6 + .08 * q, SHOP[2] - 2.44 + 1.7 * k ** 1.5 + .2 * k, .2 + .46 * k, k * k, .27 + .05 * q);
        else if (steam) puffs.set(i, SHOP[0] + COUNTER[0] + w * .27 + .05 * Math.sin(k * 6 + j), SHOP[1] + COUNTER[1] + .17 + .62 * k, SHOP[2] + COUNTER[2] + q * .1 + .08 * k, .07 + .12 * k, .62 + .38 * k, 1);   /* thin from the first: it is the breath of warm bread, not a cloud */
        else puffs.set(i, p.x + .05 * Math.sin(k * 7 + j), p.y + .62 * k, p.z + .03 * q, .06 + .09 * k, k ** 1.4, .3);
      }
    }
    puffs.mesh.visible = any && near && seen && !deaf;
  }

  const oven = {
    group: whole, tools, probe: { forge: f, mesh, line, puffs, script: S, air },
    get busy() { return u < S.end; },
    get state() { return { door: now.door, out: now.out, pull: pulled, ...lying, ...show }; },
    cuckoo({ silent = false } = {}) {
      /* From where it is: it goes on at the moment of the script at which the bird is as far out as it is now, and whatever else is not as the script has it there
         (a door half shut, a bow, a wing) finds its way to it in a blink. Called at rest nothing differs, and it is the script itself. */
      from = 0; if (u < S.end && now.out > .001) while (from < NOTE - .04 && script(from).out < Math.min(now.out, .98)) from += .01;
      const to = script(from); off = Object.fromEntries(KEYS.map(k => [k, now[k] - to[k]])); if (KEYS.every(k => Math.abs(off[k]) < 1e-9)) off = null;
      /* A door that was shut is heard to spring open. The two notes and the door that shuts are played when the picture comes to them (update). */
      if (now.door < .5 && !silent) sound('flap', ears());
      u = from; dirty = true; mute = silent; sung = shut = false;
      return oven;
    },
    chain({ silent = false } = {}) {
      held0 = { pulled, lifted, swung }; v = 0; dirty = true;
      if (!silent) sound('clack', { x: SHOP[0] + CX + HANG, y: SHOP[1] + 1, z: SHOP[2] + OUT_Z, far: 7 });
      return oven;
    },
    put(where, state = null) {
      if (!(where in lying)) throw new Error(`A tray lies in the «mouth» or on the «counter», not «${where}»`);
      if (state && !BUNS[state]) throw new Error(`There is no tray «${state}»: raw, gold, pale, black`);
      lying[where] = state; f.fill(where, state && kind(tray, state), where === 'mouth' ? fire : sun); return oven;
    },
    basket(state) { if (state !== 'black' && state !== 'gold') throw new Error(`The basket has «black» buns or «gold» ones, not «${state}»`); show.basket = state; f.fill('basket', kind(heap, state)); return oven; },
    smoke(on = true) { show.smoke = !!on; return oven; }, steam(on = true) { show.steam = !!on; return oven; },
    update(dt) {
      clock += dt;
      if (u < S.end || dirty) {
        u += dt; const q = script(u), left = off ? 1 - soft((u - from) / BLEND) : 0;
        for (const key of KEYS) now[key] = left > 0 ? q[key] + off[key] * left : q[key];
        if (left <= 0) off = null;
        /* What is heard begins a blink before the picture is there, to the moment: a frame may be long. */
        const comes = t => u >= t - LEAD && !mute && { ...ears(), delay: Math.max(0, t - u) }, last = S.shuts[1] - .03;
        if (!sung && u >= NOTE - LEAD) { sung = true; if (comes(NOTE)) sound('cuckoo', comes(NOTE)); }
        if (!shut && u >= last - LEAD) { shut = true; if (comes(last)) sound('flap', comes(last)); }
      }
      if (v < 1.6 || dirty) {
        v += dt; const k = held0 ? soft(v / .08) : 1, to = [down(v), rise(v), v < 1.6 ? sway(v) : 0];
        pulled = held0 && k < 1 ? mix(held0.pulled, to[0], k) : to[0]; lifted = held0 && k < 1 ? mix(held0.lifted, to[1], k) : to[1]; swung = held0 && k < 1 ? mix(held0.swung, to[2], k) : to[2];
        if (v >= 1.6) { pulled = lifted = swung = 0; held0 = null; }
      }
      if (u < S.end + dt || v < 1.6 + dt || dirty) { arrange(); dirty = false; }
      breathe();
    },
    /** eye: createEye() of sieve.js, as the town has it, or anything with x, y, z. */
    look(eye) {
      ear = eye; const d = Math.hypot(eye.x - SHOP[0] - CX, eye.y - SHOP[1] - 2, eye.z - SHOP[2]);
      near = d < FAR; seen = eye.whole || !behind(eye) && !eye.hides?.(SHOP[0] - 3.7, SHOP[1], SHOP[2] - 2.7, SHOP[0] + 2, SHOP[1] + 3.2, SHOP[2] + 1.1);
      deaf = eye.y < SHOP[1] + .9 && Math.hypot(eye.x - 3.2, eye.z - 20.4) < .6;
      group.visible = near && seen; if (!group.visible || deaf) puffs.mesh.visible = false;
    },
    lens(name, w = globalThis.document?.documentElement?.clientWidth ?? 16, h = globalThis.document?.documentElement?.clientHeight ?? 9) { if (!LENSES[name]) throw new Error(`There is no lens «${name}»: bakery, clockface, design`); return LENSES[name](w, h); },
    count() {
      const tris = o => { let n = 0; o.traverse(c => { if (c.isMesh) n += c.geometry.attributes.position.count / 3; }); return n; }, hand = Math.max(...Object.keys(BUNS).map(s => tris(oven.tools[s])));
      return { objects: 2 + 1 + 1 + 2 + 2, triangles: STILL.triangles + tris(group) + hand + tris(oven.parcel) + tris(oven.bun) };
    }
  };
  /* Up to 30 m it is heard, half as loud at 12: all along the lower street and up the stair. From further away nobody hears it at all. */
  const ears = () => { const p = { x: SHOP[0] + CX, y: SHOP[1] + 2.3, z: SHOP[2] + .4, far: 12 }, d = ear ? Math.hypot(ear.x - p.x, ear.z - p.z) : 0; return { ...p, gain: clamp((36 - d) / 6) }; };

  /* Buns in a page of an old exam: its stamp is on the side that looks away from whoever holds it, the print on the others, and three buns look out at the top. */
  lazy(oven, 'parcel', () => {
    const A = [[-.2, 0, .125], [.2, 0, .125], [.2, 0, -.115], [-.2, 0, -.115]], B = [[-.212, .2, .112], [.212, .2, .112], [.212, .2, -.112], [-.212, .2, -.112]], text = part(PAGE, 0, .2, 1, .48), stamp = part(PAGE, .02, .7, .98, .98), blank = part(PAGE, .1, .56, .9, .6);
    const side = (i, uv) => { const j = (i + 1) % 4; return { s: quad(A[i], A[j], B[j], B[i], uv), tint: '#ffffff', skin: true }; }, tooth = (a, b, up) => { const mid = a.map((v, k) => (v + b[k]) / 2); mid[1] += up; return [[a, b, mid], [b, a, mid]]; };
    const edge = flatly([...tooth(B[0], [0, .2, .112], .07), ...tooth([0, .2, .112], B[1], .055), ...tooth(B[2], [0, .2, -.112], .08), ...tooth([0, .2, -.112], B[3], .06)]);
    return carried('parcel', [side(0, stamp), side(1, text), side(2, text), side(3, text), { s: quad(A[3], A[2], A[1], A[0], blank), tint: '#ffffff', skin: true }, { s: edge, tint: PAPER },
      { s: flatly([[A[3], A[2], A[1]], [A[3], A[1], A[0]], [B[0], B[1], B[2]], [B[0], B[2], B[3]], ...[0, 1, 2, 3].flatMap(i => { const j = (i + 1) % 4; return [[A[i], A[j], B[j]], [A[i], B[j], B[i]]]; })]), line: 'only' },
      ...[-.112, 0, .112].map((x, i) => ({ s: mound(x, i === 1 ? .01 : -.01, [[.16, .088], [.245, .052]], 5), tint: ([, y]) => BUNS.gold.tones[y < .2 ? 1 : 2] }))]);
  });
  /* One black bun in a twist of the same paper, whose one corner stands up behind it. One, and not one at either side: with two it was the head of a cat. */
  lazy(oven, 'bun', () => {
    const twist = wear(loft([[0, .014], [.06, .04], [.23, .14]], 5, true), part(PAGE, 0, .2, 1, .62)), b = BUNS.black, K = 1.24, L = [-.13, .225, -.03], R = [.13, .225, -.03], back = [0, .225, -.14], top = [.045, .42, -.15], grip = T(0, -.13, 0);   /* its origin is where a hand is round it: standing on her hands it was before her face, as a large black nose */
    return carried('bun', [{ s: twist, tint: '#ffffff', skin: true, line: true }, { s: flatly([[L, R, top], [R, back, top], [back, L, top]]), tint: PAPER, line: true },
      { s: mound(0, .025, b.rings.map(([y, r]) => [y * K + .2, r * K]), 6, b.wob), tint: ([, y]) => crust(b)([0, (y - .2) / K]) }].map(q => ({ ...q, at: grip })));
  });
  return oven;
}
const SMOKE = 10, STEAM = 5, THREAD = 4;
/** Seconds from the call to its first note, and from that to the second: the tape of 'cuckoo' (sounds.js) has the same CALL between its two, and test/oven.test.js holds them together. */
export const NOTE = .42, CALL = .38;
const LEAD = .07;

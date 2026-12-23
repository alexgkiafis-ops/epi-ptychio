/* How a door with a face looks (docs/places/opening.md 2.3): the leaf is the face. Portholes for eyes with half-blinds for lids,
   slats for brows, the knob for a nose, two knockers, and a letter slot for a mouth that bends as a mouth does. Only the look:
   no solids, no spots, no words. door.js asks for it, and head/room.js for the same faces drawn flat.
   Everything of one door is 5 objects and about 1,100 triangles, half of them the black outline: what moves is rewritten 16 times
   a second, as every pose in the game.

   Its space: the origin is on the floor, on the axis, in the plane of the wall. +z comes out of the wall, +x is to the right of
   whoever stands before it. So group.rotation.y is the yaw the door looks towards.

     FACE                        the numbers of 2.3 in metres: leaf eye brow nose ring mouth bell chain slate sign stand cam
     createFace(door, { sign = true }) → {      door: an entry of data.js. Its `wood` picks the paint: green, plum, bare
       group
       face(f)                   the look of a mood: 'hurt' (stone, the same on every door), the numbers of data.js
                                 { lids, brows, lift, mouth, pupil, look, wood }, or null: nobody is in. It jumps there by itself:
                                 blinds fly up fast, come down slowly, and slam for 'hurt'
       gap(on)                   snow in both windows, no pupils
       knock(letter)             the ring of that letter swings, the face jolts        bell()   the bell is pressed, the eyes go up
       look(x, y, z)             a point in the space of group that the eyes follow. look(null): straight ahead
       talk(on)                  the flap chatters        flap(on)   it stays open and glows
       leaf(k, now)              0 shut, .12 as far as the chain lets it, 1 wide open: it swings into the wall, round its left edge
       chain(on)                 the chain is there
       cap(on)                   a nightcap lies over the bell. cap(false) after cap(true): it slides off and stays on the floor
       whole(on)                 bare wood only: the pencil face gets its colours
       snore(on | null)          breathing and clouds of z. null (as it starts): by itself, whenever both blinds are nearly down
       sign(how)                 the notice left of the frame: 'front', 'back' (its face to the wall), null (none)
       tint(colour)              the light of the room it stands in, '#rrggbb'
       update(dt, time)   dispose()
     }
     portrait(f, wood, whole = true) → canvas 64 × 64: the same face from the same numbers, flat, for the top of a disc
     puppet(map)                 rigid and soft parts in one mesh and one outline. letters.js and head/room.js use it too */
import * as THREE from 'three';
import { ink } from '../../../engine/ink.js';
import { fill, sheet } from '../../../engine/paint.js';
import { loft, shape } from '../../../engine/shapes.js';
import { TAU, card, crate, mix, pack, paint, pipe, tones, write } from '../../../world/kit.js';
import { C } from '../../../world/palette.js';

const OUT = .12, DEG = Math.PI / 180, POSES = 16, AJAR = .12;   /* leaf(AJAR): a hand's breadth, 24°, as far as the chain goes */
export const FACE = {
  leaf: { w: 1.2, h: 2.6, out: OUT, thick: .08 }, eye: { r: .16, x: .26, y: 1.75 }, brow: { w: .3, y: 1.98 }, nose: { y: 1.42 },
  ring: { r: .1, x: .36, y: 1.12 }, mouth: { w: .56, h: .14, y: .85 }, bell: { x: .85, y: 1 }, chain: { x: .6, y: 1.3 },
  slate: { w: 1.3, y0: 2.72, y1: 3.04 }, sign: { x: -1, y: 1.5, w: .7, h: .45 }, stand: { x: -.8, z: OUT + .75 }, cam: { x: .9, y: 1.7, z: OUT + 3.65, at: 1.75 },
  says: { x: .95, y: 1.9 }, open: Math.PI / 2
};
const E = FACE.eye, M = FACE.mouth, R = FACE.ring;

/* ---------- Parts that move, in one mesh ---------- */

const shade = (nx, ny, nz) => .8 + .2 * Math.max(0, nz) + .1 * ny - .06 * Math.abs(nx);
const v = new THREE.Vector3(), n3 = new THREE.Matrix3(), e = new THREE.Euler(), q = new THREE.Quaternion(), s3 = new THREE.Vector3();

/** puppet(map) → { add(shape, o), soft(count, write, o), build(), flush() }.
    add: a rigid part. shape has its uv inside 0 … 1, or inside the sheet already if no skin is given.
      o: { skin: [u0, v0, u1, v1], line: true for an outline, draw: false for the outline alone }
      → { put(x, y, z, rx, ry, rz, scale), wear(skin), hue(r, g, b), show(on) }
    soft: a part of `count` triangles whose corners are written by write(pos, uv) whenever part.touch() was called. No outline. */
export function puppet(map, { line = .02, alphaTest = .5 } = {}) {
  const parts = [], material = new THREE.MeshBasicMaterial({ map, vertexColors: true, alphaTest, fog: false });
  let pos, uv, col, lpos, lnor, mesh, outline;
  const part = p => {
    parts.push(p);
    return Object.assign(p, {
      m: new THREE.Matrix4(), c: [1, 1, 1], on: true, dirty: 7,
      put(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = 1) { p.m.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), Array.isArray(k) ? s3.set(...k) : s3.setScalar(k)); p.dirty |= 1; return p; },
      wear(skin) { if (skin && skin !== p.skin) { p.skin = skin; p.dirty |= 2; } return p; },
      hue(r, g = r, b = r) { if (p.c[0] !== r || p.c[1] !== g || p.c[2] !== b) { p.c = [r, g, b]; p.dirty |= 4; } return p; },
      show(on) { if (p.on !== !!on) { p.on = !!on; p.dirty |= 1; } return p; },
      touch() { p.dirty |= 1; return p; }
    });
  };
  const P = {
    material, parts,
    add: (s, { skin = null, line = false, draw = true } = {}) => part({ s, n: s.pos.length / 3, skin, line, draw }),
    soft: (count, write, { skin = null } = {}) => part({ n: count * 3, write, skin, line: false, draw: true }),
    build() {
      let n = 0, l = 0;
      for (const p of parts) { if (p.draw) { p.at = n; n += p.n; } if (p.line) { p.lat = l; l += p.n; } }
      pos = new Float32Array(n * 3); uv = new Float32Array(n * 2); col = new Float32Array(n * 3).fill(1); lpos = new Float32Array(l * 3); lnor = new Float32Array(l * 3);
      const g = new THREE.BufferGeometry(), root = new THREE.Group();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false; root.add(mesh);
      if (l) {
        const k = new THREE.BufferGeometry();
        k.setAttribute('position', new THREE.BufferAttribute(lpos, 3)); k.setAttribute('normal', new THREE.BufferAttribute(lnor, 3));
        outline = new THREE.Mesh(k, ink({ line })); outline.frustumCulled = false; root.add(outline);
      }
      P.root = root; P.triangles = n / 3 + l / 3;
      return root;
    },
    flush() {
      let moved = false, lined = false, dressed = false, hued = false;
      for (const p of parts) {
        if (!p.dirty) continue;
        const d = p.dirty; p.dirty = 0;
        if (p.write) { if (p.on) p.write(pos.subarray(p.at * 3, (p.at + p.n) * 3), uv.subarray(p.at * 2, (p.at + p.n) * 2), p); else pos.fill(0, p.at * 3, (p.at + p.n) * 3); moved = dressed = true; }
        else {
          const { s } = p;
          if (d & 1) {
            n3.getNormalMatrix(p.m);
            for (let i = 0; i < p.n; i++) {
              if (p.on) v.fromArray(s.pos, i * 3).applyMatrix4(p.m); else v.set(0, 0, 0);
              if (p.draw) v.toArray(pos, (p.at + i) * 3);
              if (p.line) { v.toArray(lpos, (p.lat + i) * 3); v.fromArray(s.soft, i * 3).applyMatrix3(n3).normalize().toArray(lnor, (p.lat + i) * 3); }
            }
            moved = true; lined ||= p.line;
          }
          if (p.draw && (d & 2 || !p.dressed)) {
            p.dressed = true; dressed = true;
            const k = p.skin;
            for (let i = 0; i < p.n; i++) { uv[(p.at + i) * 2] = k ? k[0] + (k[2] - k[0]) * s.uv[i * 2] : s.uv[i * 2]; uv[(p.at + i) * 2 + 1] = k ? k[1] + (k[3] - k[1]) * s.uv[i * 2 + 1] : s.uv[i * 2 + 1]; }
          }
        }
        if (p.draw && (d & 5)) {
          hued = true;
          for (let i = 0; i < p.n; i++) {
            let k = 1;
            if (p.s) { v.fromArray(p.s.nor, i * 3).applyMatrix3(n3.getNormalMatrix(p.m)).normalize(); k = shade(v.x, v.y, v.z); }
            col[(p.at + i) * 3] = p.c[0] * k; col[(p.at + i) * 3 + 1] = p.c[1] * k; col[(p.at + i) * 3 + 2] = p.c[2] * k;
          }
        }
      }
      const a = mesh.geometry.attributes;
      if (moved) a.position.needsUpdate = true;
      if (dressed) a.uv.needsUpdate = true;
      if (hued) a.color.needsUpdate = true;
      if (lined && outline) { outline.geometry.attributes.position.needsUpdate = true; outline.geometry.attributes.normal.needsUpdate = true; }
    },
    dispose() { mesh.geometry.dispose(); material.dispose(); outline?.geometry.dispose(); outline?.material.dispose(); }
  };
  return P;
}

/** A flat disc that looks along +z, its picture a circle inside its rectangle. */
export const disc = (r, sides = 10, z = 0) => shape(tri => {
  for (let i = 0; i < sides; i++) {
    const a = i / sides * TAU, b = (i + 1) / sides * TAU;
    tri([0, 0, z, .5, .5], [Math.cos(a) * r, Math.sin(a) * r, z, .5 + Math.cos(a) / 2, .5 + Math.sin(a) / 2], [Math.cos(b) * r, Math.sin(b) * r, z, .5 + Math.cos(b) / 2, .5 + Math.sin(b) / 2]);
  }
}, { flat: true });
/** The brass round a porthole: a ring that stands out of the wall by `deep`, open in the middle. */
const rim = (r0, r1, deep, sides = 8) => shape(tri => {
  const at = (i, r, z) => { const a = i / sides * TAU; return [Math.cos(a) * r, Math.sin(a) * r, z, i / sides, r === r0 ? 0 : 1]; };
  for (let i = 0; i < sides; i++) for (const [a, za, b, zb] of [[r1, 0, r1, deep], [r1, deep, r0, deep], [r0, deep, r0, 0]]) { tri(at(i, a, za), at(i + 1, a, za), at(i + 1, b, zb)); tri(at(i, a, za), at(i + 1, b, zb), at(i, b, zb)); }
});
/** A shape turned so that what was up comes out of the wall. */
const forward = s => { const out = { pos: [], uv: s.uv, nor: [], soft: [] }; for (const k of ['pos', 'nor', 'soft']) for (let i = 0; i < s[k].length; i += 3) out[k].push(s[k][i], -s[k][i + 2], s[k][i + 1]); return out; };
const U = [0, 0, 1, 1];

/* ---------- Paint ---------- */

const BRASS = '#c9a03c', STONE = '#8f8c98', PAPER = '#efe7cf', GRAPHITE = '#5a5560';
export const WOODS = {
  green: { paint: C.green, frame: C.greenDark, glow: '#ffd76a', worn: true },
  plum: { paint: '#8a2444', frame: '#5c1830', glow: '#ffc9a0', gloss: true, lace: true },
  bare: { paint: '#d8b684', frame: '#b8925c', glow: '#ffe08a', whole: '#e2572c', bare: true }
};
const sheets = new Map();

/** The front of a leaf, 1.2 × 2.6 m on 60 × 128: two panels, a broad rail for the knockers, a kick plate. */
function front(base, o = {}) {
  const T = tones(base, .5, .7, .86, 1, 1.16), B = tones(BRASS, .5, .75, 1, 1.25), stone = o.stone, extra = o.bare ? [GRAPHITE, '#f6f1e4', C.red] : o.sticker ? ['#f6f1e4', C.red] : [];
  return paint(60, 128, [...T, ...(stone ? [] : B), ...extra], (g, w, h) => {
    fill(g, w, h, T[3], T[3], T[2]);
    const panel = (x, y, pw, ph) => {
      g.fillStyle = T[2]; g.fillRect(x, y, pw, ph); g.fillStyle = T[1]; g.fillRect(x, y, pw, 1.4); g.fillRect(x, y, 1.4, ph);
      g.fillStyle = T[4]; g.fillRect(x, y + ph - 1.2, pw, 1.2); g.fillRect(x + pw - 1.2, y, 1.2, ph);
    };
    panel(5, 6, 50, 44); panel(5, 96, 50, 18);
    g.fillStyle = T[1]; g.fillRect(0, 0, 1.2, h); g.fillRect(w - 1.2, 0, 1.2, h); g.fillRect(0, 0, w, 1.2);
    if (o.gloss) { g.fillStyle = T[4]; g.globalAlpha = .55; g.fillRect(9, 9, 3, 38); g.fillRect(14, 9, 1, 30); g.fillRect(9, 99, 3, 12); g.fillRect(2, 54, 1.4, 36); g.globalAlpha = 1; }
    if (o.worn) { g.fillStyle = T[4]; for (const [x, y, a, b] of [[1, 70, 2, 9], [56, 60, 3, 7], [20, 51, 9, 1], [30, 94, 14, 1], [3, 118, 4, 3], [50, 4, 5, 1]]) g.fillRect(x, y, a, b); g.fillStyle = T[0]; for (const [x, y] of [[8, 80], [49, 88], [27, 76], [40, 58]]) g.fillRect(x, y, 2, 1); }
    if (o.bare) {
      g.strokeStyle = T[2]; g.lineWidth = .7; for (let x = 3; x < w; x += 7) { g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 2, 40, x - 2, 90, x + 1, h); g.stroke(); }
      g.fillStyle = T[1]; for (const [x, y] of [[44, 70], [12, 104]]) { g.beginPath(); g.ellipse(x, y, 2.2, 3, 0, 0, TAU); g.fill(); }
      /* the joiner's pencil: how wide, where the hardware goes */
      g.strokeStyle = GRAPHITE; g.lineWidth = .8; g.beginPath(); g.moveTo(6, 122); g.lineTo(54, 122); g.moveTo(6, 120); g.lineTo(6, 124); g.moveTo(54, 120); g.lineTo(54, 124); g.moveTo(26, 52); g.lineTo(34, 60); g.moveTo(34, 52); g.lineTo(26, 60); g.stroke();
    }
    if (stone) {
      g.fillStyle = T[2]; for (const [x, y, a, b] of [[10, 20, 16, 9], [34, 60, 20, 12], [6, 84, 14, 8], [30, 104, 22, 10], [38, 10, 14, 8]]) { g.beginPath(); g.ellipse(x, y, a, b, .4, 0, TAU); g.fill(); }
      g.strokeStyle = T[0]; g.lineWidth = .9; g.beginPath(); g.moveTo(60, 14); g.lineTo(50, 22); g.lineTo(53, 30); g.lineTo(44, 36); g.moveTo(0, 96); g.lineTo(9, 101); g.lineTo(7, 110); g.lineTo(15, 118); g.lineTo(12, 128); g.moveTo(22, 0); g.lineTo(25, 7); g.stroke();
      return;
    }
    /* the plates of the two knockers, their staples, and brass where shoes kick */
    for (const x of [12, 48]) { g.fillStyle = B[1]; g.fillRect(x - 5, 54, 10, 12); g.fillStyle = B[2]; g.fillRect(x - 4.4, 54.6, 8.8, 10.8); g.fillStyle = B[3]; g.fillRect(x - 4.4, 54.6, 8.8, 1); g.fillStyle = B[1]; g.fillRect(x - 1.5, 66, 3, 2.4); }
    g.fillStyle = B[1]; g.fillRect(2, 117, 56, 9.6); g.fillStyle = B[2]; g.fillRect(2.6, 117.6, 54.8, 8); g.fillStyle = B[3]; g.fillRect(2.6, 117.6, 54.8, 1); g.fillStyle = B[1]; for (const [x, y, a] of [[8, 121, 9], [30, 123, 14], [44, 120, 6]]) g.fillRect(x, y, a, .8);
  }, { grain: stone ? 16 : o.bare ? 8 : 9, after: g => {
    if (stone) return;
    const dark = tones(BRASS, .32)[0];
    write(g, 'a', 10, 56, dark); write(g, 'b', 46, 56, dark);
    if (o.bare || o.sticker) { g.fillStyle = '#f6f1e4'; g.fillRect(33, 8, 21, 10); g.fillStyle = C.red; g.fillRect(33, 8, 21, 1); g.fillRect(33, 17, 21, 1); const wide = write(g, 'ΝΕΟ', 35, 10, C.red); g.fillStyle = C.red; ['####', '#...', '.#..', '..#.', '.#..', '#...', '####'].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') g.fillRect(36 + wide + i, 10 + j, 1, 1); })); }
  } });
}

function pictures(wood) {
  const W = WOODS[wood], B = tones(BRASS, .45, .72, 1, 1.28), T = tones(W.paint, .5, .7, .86, 1, 1.16), F = tones(W.frame, .6, .8, 1, 1.18), S = tones(STONE, .5, .72, .9, 1.08), P = {};
  P.front = front(W.paint, W); P.stone = front(STONE, { stone: true });
  if (W.whole) P.whole = front(W.whole, { gloss: true, sticker: true });
  /* the back: boards, and what a doorkeeper does with her hair */
  P.back = paint(60, 128, T, (g, w, h) => { fill(g, w, h, T[2], T[2], T[1]); g.fillStyle = T[1]; for (let x = 0; x < w; x += 10) g.fillRect(x, 0, 1, h); g.fillStyle = T[0]; g.fillRect(0, 20, w, 3); g.fillRect(0, 100, w, 3); g.fillStyle = T[3]; g.fillRect(0, 19, w, 1); g.fillRect(0, 99, w, 1); }, { grain: 9 });
  P.edge = paint(8, 8, T, (g, w, h) => fill(g, w, h, T[2], T[1]), { grain: 6 });
  P.frame = paint(16, 32, F, (g, w, h) => { fill(g, w, h, F[2], F[2], F[1]); g.fillStyle = F[3]; g.fillRect(0, 0, 2, h); g.fillStyle = F[0]; g.fillRect(w - 2, 0, 2, h); }, { grain: 8 });
  P.brass = paint(16, 16, B, (g, w, h) => { fill(g, w, h, B[3], B[2], B[2], B[1]); g.fillStyle = B[3]; g.fillRect(2, 2, 5, 1.6); }, { grain: 7 });
  P.knob = paint(16, 16, [...B, '#fff6d8'], (g, w, h) => { fill(g, w, h, B[3], B[3], B[2]); g.fillStyle = '#fff6d8'; g.fillRect(3, 3, 6, 3); }, { grain: 5 });
  P.dark = paint(8, 8, ['#150d14', '#241824'], (g, w, h) => fill(g, w, h, '#150d14', '#241824'), { grain: 3 });
  const glow = tones(W.glow, .62, .82, 1, 1.4);
  P.glowing = paint(8, 8, [glow[2], glow[3]], (g, w, h) => fill(g, w, h, glow[3], glow[2]), { grain: 4 });
  /* a porthole with a lamp on behind it */
  P.glass = paint(32, 32, [...glow, '#fffbe8', '#f6f1e4', '#cfc7b4'], (g, w, h) => {
    const r = g.createRadialGradient(15, 17, 1, 16, 16, 17); r.addColorStop(0, '#fffbe8'); r.addColorStop(.45, glow[3]); r.addColorStop(.8, glow[2]); r.addColorStop(1, glow[0]); g.fillStyle = r; g.fillRect(0, 0, w, h);
    if (W.lace) { g.fillStyle = '#f6f1e4'; for (let x = 2; x < w; x += 7) { g.beginPath(); g.arc(x + 1.5, 4, 4.6, 0, Math.PI); g.fill(); } g.fillRect(0, 0, w, 4.4); g.fillStyle = '#cfc7b4'; for (let x = 2; x < w; x += 7) g.fillRect(x + 1, 5, 1.2, 1.2); g.fillRect(0, 3, w, .8); }
  }, { grain: 5 });
  P.pupil = paint(16, 16, [C.ink, '#3a2c24', '#fff6d8'], (g, w, h) => { g.fillStyle = C.ink; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2c24'; g.beginPath(); g.arc(8, 9, 4, 0, TAU); g.fill(); g.fillStyle = '#fff6d8'; g.fillRect(9.5, 3, 3.4, 3.4); }, { grain: 0 });
  const L = tones(mix(W.paint, '#e9dcc0', W.bare ? .25 : .62), .55, .78, 1, 1.12);
  P.lid = paint(32, 32, L, (g, w, h) => { g.fillStyle = L[2]; g.fillRect(0, 0, w, h); for (let y = 2; y < h; y += 5) { g.fillStyle = L[0]; g.fillRect(0, y, w, 1.2); g.fillStyle = L[3]; g.fillRect(0, y + 1.2, w, 1); } g.fillStyle = L[1]; g.fillRect(0, h - 4, w, 4); g.fillStyle = L[0]; g.fillRect(0, h - 1.4, w, 1.4); }, { grain: 5 });
  const D = tones(mix(W.frame, C.ink, W.bare ? .2 : .5), .7, 1, 1.4);
  P.brow = paint(32, 8, D, (g, w, h) => { fill(g, w, h, D[2], D[1], D[0]); g.fillStyle = D[0]; g.fillRect(6, 3, 9, 1); g.fillRect(19, 5, 8, 1); }, { grain: 5 });
  P.rock = paint(32, 32, S, (g, w, h) => { fill(g, w, h, S[3], S[2]); g.fillStyle = S[1]; for (const [x, y, a] of [[6, 8, 5], [22, 20, 7], [12, 26, 4]]) { g.beginPath(); g.ellipse(x, y, a, a * .6, .5, 0, TAU); g.fill(); } g.fillStyle = S[0]; g.fillRect(0, h - 2, w, 2); }, { grain: 14 });
  P.rockDark = paint(8, 8, [S[0], tones(STONE, .34)[0]], (g, w, h) => fill(g, w, h, S[0], tones(STONE, .34)[0]), { grain: 6 });
  P.rockMid = paint(16, 16, [S[0], S[1], S[2]], (g, w, h) => { fill(g, w, h, S[2], S[1], S[1], S[0]); }, { grain: 10 });
  P.rockLid = paint(32, 32, [...S, tones(STONE, .34)[0]], (g, w, h) => { fill(g, w, h, S[3], S[2]); g.fillStyle = S[1]; for (let y = 4; y < h - 6; y += 7) g.fillRect(0, y, w, 1); g.fillStyle = tones(STONE, .34)[0]; g.fillRect(0, h - 5, w, 5); }, { grain: 8 });
  /* pencil on bare wood: paper, a line, a hatched blind */
  const PW = tones(W.paint, .86, 1, 1.12);
  P.pencil = paint(16, 16, [...PW, GRAPHITE], (g, w, h) => { g.fillStyle = PW[2]; g.fillRect(0, 0, w, h); g.fillStyle = GRAPHITE; g.fillRect(0, 0, w, 1.4); g.fillRect(0, h - 1.4, w, 1.4); g.fillRect(0, 0, 1.4, h); g.fillRect(w - 1.4, 0, 1.4, h); }, { grain: 4 });
  P.lead = paint(8, 8, [GRAPHITE, '#77717c'], (g, w, h) => fill(g, w, h, GRAPHITE, '#77717c'), { grain: 8 });
  P.sketch = paint(32, 32, [...PW, GRAPHITE], (g, w, h) => { g.fillStyle = PW[2]; g.fillRect(0, 0, w, h); g.strokeStyle = GRAPHITE; g.lineWidth = 1.1; for (let i = -32; i < 32; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 32); g.stroke(); } g.fillStyle = GRAPHITE; g.fillRect(0, h - 2, w, 2); }, { grain: 4 });
  P.ring = paint(32, 32, [...PW, GRAPHITE], (g, w, h) => { g.fillStyle = PW[2]; g.fillRect(0, 0, w, h); g.strokeStyle = GRAPHITE; g.lineWidth = 2.6; g.beginPath(); g.arc(16, 16, 14, 0, TAU); g.stroke(); }, { grain: 4 });
  P.dot = paint(16, 16, [PW[2], GRAPHITE], (g, w, h) => { g.fillStyle = GRAPHITE; g.fillRect(0, 0, w, h); g.fillStyle = PW[2]; g.beginPath(); g.arc(8, 8, 4.6, 0, TAU); g.fill(); }, { grain: 0 });
  /* the slate over the frame, wiped a thousand times */
  const G = tones('#2c3a36', .7, 1, 1.25, 1.6);
  P.slate = paint(64, 16, [...G, '#8a6a42', '#5e4426'], (g, w, h) => { g.fillStyle = '#8a6a42'; g.fillRect(0, 0, w, h); g.fillStyle = '#5e4426'; g.fillRect(0, h - 1.4, w, 1.4); g.fillRect(w - 1.2, 0, 1.2, h); g.fillStyle = G[1]; g.fillRect(2, 2, w - 4, h - 4); g.fillStyle = G[2]; g.globalAlpha = .6; g.beginPath(); g.ellipse(22, 8, 16, 4, -.1, 0, TAU); g.fill(); g.beginPath(); g.ellipse(48, 9, 10, 3, .1, 0, TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = G[0]; g.fillRect(2, 2, w - 4, 1); }, { grain: 8 });
  P.shelf = paint(16, 8, F, (g, w, h) => { fill(g, w, h, F[3], F[2]); g.fillStyle = F[0]; g.fillRect(0, h - 1.4, w, 1.4); }, { grain: 6 });
  /* the notice: a rule nobody reads from here, and underneath the pencil of somebody who did */
  P.sign = paint(48, 32, [PAPER, '#d9cfb0', C.ink, GRAPHITE, '#8a6a42', C.red], (g, w, h) => {
    g.fillStyle = '#8a6a42'; g.fillRect(0, 0, w, h); fill(g, w, h, PAPER, PAPER, '#d9cfb0'); g.fillStyle = '#8a6a42'; g.fillRect(0, 0, w, 1.6); g.fillRect(0, h - 1.6, w, 1.6); g.fillRect(0, 0, 1.6, h); g.fillRect(w - 1.6, 0, 1.6, h);
    g.fillStyle = C.ink; for (const [x, y, a] of [[5, 6, 30], [5, 10, 37], [5, 14, 22]]) g.fillRect(x, y, a, 1.5);
    g.fillStyle = C.red; g.fillRect(5, 19, 38, .8);
    g.fillStyle = C.ink; for (const [x, a] of [[5, 4], [11, 3], [16, 9], [27, 2], [31, 12]]) g.fillRect(x, 22, a, 1.2);
  }, { grain: 4, after: g => { if (W.bare) return; g.fillStyle = GRAPHITE; for (const [x, y, a] of [[5, 25, 3], [9, 26, 2], [16, 25, 6], [17, 27, 4], [27, 25, 1], [31, 26, 7], [33, 28, 5]]) g.fillRect(x, y, a, 1); } });
  P.board = paint(16, 16, ['#8a6a42', '#5e4426', '#a8845a'], (g, w, h) => { fill(g, w, h, '#a8845a', '#8a6a42'); g.fillStyle = '#5e4426'; g.fillRect(0, 4, w, 2); g.fillRect(0, 11, w, 2); }, { grain: 7 });
  P.cap = paint(16, 32, [C.red, '#a82418', '#f6f1e4', '#cfc7b4'], (g, w, h) => { for (let y = 0; y < h; y += 8) { g.fillStyle = C.red; g.fillRect(0, y, w, 4); g.fillStyle = '#f6f1e4'; g.fillRect(0, y + 4, w, 4); } g.fillStyle = '#a82418'; g.fillRect(w - 3, 0, 3, h); g.fillStyle = '#cfc7b4'; for (let y = 4; y < h; y += 8) g.fillRect(w - 3, y, 3, 4); }, { grain: 5 });
  P.wool = paint(8, 8, ['#f6f1e4', '#cfc7b4'], (g, w, h) => fill(g, w, h, '#f6f1e4', '#cfc7b4'), { grain: 10 });
  P.pot = paint(16, 16, ['#b8623a', '#8a4428', '#d88458', '#4a3020'], (g, w, h) => { fill(g, w, h, '#d88458', '#b8623a', '#8a4428'); g.fillStyle = '#8a4428'; g.fillRect(0, 3, w, 1.4); }, { grain: 6 });
  P.geranium = paint(24, 24, ['#3f7a3a', '#2c5a2c', C.red, '#f0604a', '#70a050'], (g, w, h) => {
    g.strokeStyle = '#2c5a2c'; g.lineWidth = 1.6; for (const [x, y] of [[6, 8], [18, 6], [12, 4], [4, 14], [20, 14]]) { g.beginPath(); g.moveTo(12, 24); g.quadraticCurveTo(12, 14, x, y); g.stroke(); }
    for (const [x, y, c] of [[5, 15, '#3f7a3a'], [19, 15, '#3f7a3a'], [12, 13, '#70a050'], [8, 19, '#2c5a2c'], [16, 19, '#3f7a3a']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
    for (const [x, y] of [[6, 7], [18, 5], [12, 3]]) { g.fillStyle = C.red; g.beginPath(); g.arc(x, y, 3.6, 0, TAU); g.fill(); g.fillStyle = '#f0604a'; g.fillRect(x - 2, y - 2, 2, 2); }
  }, { grain: 4, clear: true });
  P.puff = paint(16, 16, ['#fffbe8', '#d8d0e0', C.ink], (g, w, h) => { g.fillStyle = '#d8d0e0'; for (const [x, y, r] of [[6, 9, 5], [10, 7, 5], [9, 11, 4.4]]) { g.beginPath(); g.arc(x, y + .8, r, 0, TAU); g.fill(); } g.fillStyle = '#fffbe8'; for (const [x, y, r] of [[6, 9, 4.6], [10, 7, 4.6], [9, 11, 4]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }, { grain: 0, clear: true, after: g => write(g, 'z', 6, 5, C.ink) });
  const rnd = (seed => () => (seed = seed * 16807 % 2147483647) / 2147483647)(7 + wood.length);
  for (let i = 0; i < 3; i++) P['snow' + i] = paint(16, 16, ['#e8e4f0', '#8a8694', '#2a2630', '#b8b4c4'], (g, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = ['#e8e4f0', '#8a8694', '#2a2630', '#b8b4c4'][Math.floor(rnd() * 4)]; g.fillRect(x, y, 1, 1); } g.fillStyle = '#2a2630'; g.fillRect(0, (i * 5 + 3) % 16, w, 1.4); }, { grain: 0, over: 1 });
  P.steel = paint(8, 8, ['#a9a4b0', '#6a6470', '#dedae6'], (g, w, h) => fill(g, w, h, '#dedae6', '#a9a4b0'), { grain: 4 });
  P.hair = paint(16, 16, ['#6a4a3a', '#3a2620', '#9a765a'], (g, w, h) => { fill(g, w, h, '#9a765a', '#6a4a3a', '#3a2620'); g.strokeStyle = '#3a2620'; g.lineWidth = 1; for (let y = 2; y < h; y += 3) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(8, y + 3, 16, y); g.stroke(); } }, { grain: 6 });
  return P;
}
function sheetOf(wood) {
  if (!sheets.has(wood)) sheets.set(wood, pack(pictures(wood), 256));
  return sheets.get(wood);
}

/* ---------- Faces ---------- */

const HURT = { lids: [1, 1], brows: [-6, -6], lift: [1.5, 1.5], mouth: -.55, pupil: .8, look: [0, 0], wood: 1, nose: 1, stone: 1 };
const NOBODY = { lids: [.04, .04], brows: [0, 0], lift: [.5, .5], mouth: .14, pupil: .55, look: [0, .05], wood: 1, nose: 0, stone: 0 };
const pair = (x, d) => Array.isArray(x) ? [x[0] ?? d, x[1] ?? d] : [x ?? d, x ?? d];
/** A mood's face from data.js as the same numbers every time: pairs are [left, right] as you see them. */
export function pose(f) {
  if (f === 'hurt') return HURT;
  if (!f) return NOBODY;
  return { lids: pair(f.lids, .1), brows: pair(f.brows, 0), lift: pair(f.lift, .4), mouth: f.mouth ?? .1, pupil: f.pupil ?? 1, look: f.look ?? null, wood: f.wood ?? 1, nose: f.nose ?? 0, stone: 0 };
}
/** The line of a mouth: how far its ends rise over its middle (metres), and how far it is open (0 … 1). */
const lips = m => m < 0 ? { bend: m * .075, open: .16 } : { bend: .05 * Math.sin(Math.min(1, m / .3) * Math.PI / 2) * (1 - .5 * Math.max(0, m - .4)), open: Math.max(.16, m) };

export function createFace(door = {}, { sign: notice = true } = {}) {
  const kind = WOODS[door.wood] ? door.wood : 'green', W = WOODS[kind], S = sheetOf(kind), at = S.at, group = new THREE.Group(), swing = new THREE.Group();
  const HW = FACE.leaf.w / 2, H = FACE.leaf.h;
  group.add(swing); swing.position.x = -HW;

  /* ----- what hangs on the wall ----- */
  const wall = puppet(S.map);
  for (const [x0, x1, y0, y1] of [[-HW - .09, -HW, 0, H + .09], [HW, HW + .09, 0, H + .09], [-HW, HW, H, H + .09]]) wall.add(crate(x0, x1, y0, y1, -.02, .15, at.frame), { line: true });
  wall.add(crate(-FACE.slate.w / 2, FACE.slate.w / 2, FACE.slate.y0, FACE.slate.y1, 0, .05, { Z: at.slate, all: at.shelf }), { line: true });
  const B = FACE.bell;
  wall.add(crate(B.x - .15, B.x + .2, B.y - .04, B.y, 0, .2, at.shelf), { line: true });
  wall.add(crate(B.x - .02, B.x + .02, B.y - .2, B.y - .04, 0, .14, at.frame));
  const dome = wall.add(loft([[0, .09], [.03, .088], [.066, .05], [.08, .012]], 6), { skin: at.brass, line: true }).put(B.x, B.y, .1);
  const button = wall.add(loft([[0, .014], [.03, .014], [.034, 0]], 5), { skin: at.knob }).put(B.x, B.y + .078, .1);
  let pot = null;
  if (W.lace) {
    pot = wall.add(loft([[0, .04], [.085, .058]], 5), { skin: at.pot, line: true }).put(B.x + .13, B.y, .1);
    wall.add(card([-.11, 0, 0], [.11, 0, 0], [.11, .22, 0], [-.11, .22, 0], U, true), { skin: at.geranium }).put(B.x + .13, B.y + .07, .1, 0, .5);
    wall.add(card([-.11, 0, 0], [.11, 0, 0], [.11, .22, 0], [-.11, .22, 0], U, true), { skin: at.geranium }).put(B.x + .13, B.y + .07, .1, 0, -1.1);
  }
  /* a nightcap: it keeps the bell warm until somebody has knocked enough */
  const cap = wall.add(loft([[0, .12], [.11, .09, .09, .015], [.22, .05, .05, .07], [.3, .012, .012, .14]], 6), { skin: at.cap, line: true });
  const bobble = wall.add(loft([[-.035, .012], [0, .036], [.035, .012]], 5), { skin: at.wool });
  /* the notice hangs from a nail by a string, a little crooked */
  const G = FACE.sign, board = wall.add(crate(-G.w / 2, G.w / 2, -G.h / 2, G.h / 2, 0, .025, { Z: at.sign, z: at.board, all: at.board }), { line: true });
  const string = wall.add(shape(tri => { for (const s of [-1, 1]) { const a = [s * G.w * .36, G.h / 2, .012, 0, 0], b = [0, G.h / 2 + .16, .012, 1, 1]; tri(a, [a[0] + .012, a[1], .012, 1, 0], b); tri(b, [a[0] + .012, a[1], .012, 1, 0], [.012, b[1], .012, 0, 1]); } }, { flat: true }), { skin: at.dark });
  /* the chain: a thin square bar through three points, slack when the leaf is shut */
  const links = { a: [HW - .012, FACE.chain.y, .165], b: [HW - .06, FACE.chain.y, OUT + .01], on: false };
  const chain = wall.soft(16, (pos, uv, part) => {
    for (let i = 0; i < uv.length; i += 2) { uv[i] = (part.skin[0] + part.skin[2]) / 2; uv[i + 1] = (part.skin[1] + part.skin[3]) / 2; }
    const [ax, ay, az] = links.a, [bx, by, bz] = links.b, d = Math.hypot(bx - ax, bz - az), sag = Math.sqrt(Math.max(0, .26 ** 2 - (d / 2) ** 2)), mid = [(ax + bx) / 2, ay - sag, (az + bz) / 2 + .02], r = .017;
    let k = 0;
    for (const [p, q2] of [[links.a, mid], [mid, links.b]]) for (const [ox, oy, px, py] of [[-r, 0, 0, r], [0, r, r, 0], [r, 0, 0, -r], [0, -r, -r, 0]]) {
      const tri = (...c) => { for (const [x, y, z] of c) { pos[k++] = x; pos[k++] = y; pos[k++] = z; } };
      const A = [p[0] + ox, p[1] + oy, p[2]], Bq = [p[0] + px, p[1] + py, p[2]], Cq = [q2[0] + px, q2[1] + py, q2[2]], Dq = [q2[0] + ox, q2[1] + oy, q2[2]];
      tri(A, Bq, Cq); tri(A, Cq, Dq);
    }
  }, { skin: at.steel });
  /* what comes through when it stands ajar on its chain: the lamp of whoever lives behind it */
  const leak = wall.soft(2, (pos, uv, part) => {
    const [ex, , ez] = links.b, k = part.skin;
    pos.set([ex, 0, ez, HW, 0, ez, HW, H, ez, ex, 0, ez, HW, H, ez, ex, H, ez]);
    for (let i = 0; i < 12; i += 2) { uv[i] = (k[0] + k[2]) / 2; uv[i + 1] = (k[1] + k[3]) / 2; }
  }, { skin: at.glowing });
  const eyelet = wall.add(crate(-.03, .03, -.045, .045, 0, .04, at.steel), { line: true }).put(HW + .045, links.a[1], .125);
  /* three clouds of z */
  const puffs = [0, 1, 2].map(() => wall.add(card([-.1, -.1, 0], [.1, -.1, 0], [.1, .1, 0], [-.1, .1, 0], U), { skin: at.puff }).show(false));
  group.add(wall.build());

  /* ----- the leaf, which is the face ----- */
  const face = puppet(S.map), T = FACE.leaf.thick, z0 = OUT - T;
  const skins = [];   /* [part, live, stone, pencil] */
  const dressed = (part, live, stone, pencil = live) => { skins.push([part, live, stone, pencil]); return part; }, dull = W.worn ? [.84, .8, .7] : [1, 1, 1];
  const leaf = dressed(face.add(card([-HW, 0, OUT], [HW, 0, OUT], [HW, H, OUT], [-HW, H, OUT], U)), at.front, at.stone, at.front);
  face.add(crate(-HW, HW, 0, H, z0, OUT, { z: at.back, x: at.edge, X: at.edge, Y: at.edge }));
  face.add(crate(-HW, HW, 0, H, z0, OUT, U), { line: true, draw: false });
  /* her hair is up, as it has been since the morning: a bun, and two pins through it */
  if (W.lace) { face.add(forward(loft([[0, .3, .27], [.1, .27, .24], [.19, .14, .12]], 8)), { skin: at.hair, line: true }).put(0, 1.92, z0, 0, Math.PI); for (const turn of [.7, -.7]) face.add(crate(-.34, .34, -.012, .012, -.012, .012, at.brass)).put(0, 1.92, z0 - .12, 0, 0, turn); }
  const eyes = [-1, 1].map(side => {
    const x = side * E.x, y = E.y, o = { side, x, y, lid: 0, tilt: 0 };
    o.rim = dressed(face.add(rim(E.r, E.r + .05, .04, 10), { line: true }), at.brass, at.rockMid, at.pencil).put(x, y, OUT);
    o.glass = dressed(face.add(disc(E.r + .004, 10)), at.glass, at.rockDark, at.ring).put(x, y, OUT + .013);
    o.pupil = dressed(face.add(disc(.075, 8)), at.pupil, at.rockDark, at.dot);
    /* the blind: the part of a circle over a chord that comes down, with its slats hanging from the chord */
    o.blind = dressed(face.soft(6, (pos, uv, p) => {
      const r = E.r + .012, t = Math.max(0, Math.min(1, o.lid)), yc = r - 2 * r * t, a0 = Math.asin(Math.max(-1, Math.min(1, 1 - 2 * t))), c = Math.cos(o.tilt), s = Math.sin(o.tilt), k = p.skin;
      let i = 0, j = 0;
      const put = (px, py) => { pos[i++] = x + px * c - py * s; pos[i++] = y + px * s + py * c; pos[i++] = OUT + .03; uv[j++] = k[0] + (k[2] - k[0]) * (.5 + px / (2 * r)); uv[j++] = k[1] + (k[3] - k[1]) * Math.min(1, (py - yc) / (2 * r)); };
      for (let n = 0; n < 6; n++) { const a = a0 + (Math.PI - 2 * a0) * n / 6, b = a0 + (Math.PI - 2 * a0) * (n + 1) / 6; put(0, yc); put(Math.cos(a) * r, Math.sin(a) * r); put(Math.cos(b) * r, Math.sin(b) * r); }
    }), at.lid, at.rockLid, at.sketch);
    o.brow = dressed(face.add(crate(-FACE.brow.w / 2, FACE.brow.w / 2, -.035, .035, 0, .04, U), { line: true }), at.brow, at.rockDark, at.lead);
    return o;
  });
  const nose = dressed(face.add(forward(loft([[0, .034], [.06, .042], [.1, .082], [.15, .05]], 6)), { line: true }), at.knob, at.rock, at.pencil);
  const rings = Object.fromEntries([['a', -1], ['b', 1]].map(([letter, side]) => {
    const pts = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * TAU; return [Math.sin(a) * R.r, -R.r + Math.cos(a) * R.r, 0, .02]; });
    return [letter, { part: dressed(face.add(pipe(pts, 3, U, { ends: [null, null], smooth: false }), { line: true }), at.brass, at.rockMid, at.lead), x: side * R.x, a: 0, v: 0 }];
  }));
  /* the mouth: a letter slot that bends. Brass round it, the dark inside, and a flap that comes down from above */
  const mouth = { m: .1, open: .16, glow: false }, COLS = 6;
  const slot = face.soft(COLS * 8, (pos, uv) => {
    const { bend, open } = lips(mouth.m), o = Math.max(open, mouth.open), f = .026, hw = M.w / 2, stone = now.stone > .5, pencil = !whole;
    const skin = stone ? [at.rockDark, at.rock, at.rockDark] : pencil ? [at.lead, at.pencil, mouth.glow ? at.glowing : at.lead] : [at.brass, at.knob, mouth.glow ? at.glowing : at.dark];
    let i = 0, j = 0;
    const xs = [-hw - f, ...Array.from({ length: COLS - 1 }, (_, n) => -hw + M.w * n / (COLS - 2)), hw + f], lift = x => bend * ((2 * Math.max(-hw, Math.min(hw, x)) / M.w) ** 2 - .5);
    for (let n = 0; n < COLS; n++) {
      const xa = xs[n], xb = xs[n + 1], end = n === 0 || n === COLS - 1, ya = M.y + lift(xa), yb = M.y + lift(xb);
      const rows = [M.h / 2 + f, M.h / 2, M.h / 2 - (1 - o) * M.h, -M.h / 2, -M.h / 2 - f];
      for (let r = 0; r < 4; r++) {
        const k = end ? skin[0] : skin[[0, 1, 2, 0][r]], z = OUT + (r === 2 && !end ? .012 : .018), ua = (xa + hw) / M.w, ub = (xb + hw) / M.w;
        const quad = [[xa, ya + rows[r + 1], ua, 0], [xb, yb + rows[r + 1], ub, 0], [xb, yb + rows[r], ub, 1], [xa, ya + rows[r + 1], ua, 0], [xb, yb + rows[r], ub, 1], [xa, ya + rows[r], ua, 1]];
        for (const [px, py, u, w] of quad) { pos[i++] = px; pos[i++] = py; pos[i++] = z; uv[j++] = k[0] + (k[2] - k[0]) * Math.max(0, Math.min(1, u)); uv[j++] = k[1] + (k[3] - k[1]) * w; }
      }
    }
  });
  const leafMesh = face.build();
  leafMesh.position.x = HW;
  swing.add(leafMesh);

  /* ----- the lamp behind the portholes: light on the wood round them, and on the floor ----- */
  const halo = sheet(16, 16), hg = halo.getContext('2d'), hr = hg.createRadialGradient(8, 8, 1, 8, 8, 8);
  hr.addColorStop(0, '#fff'); hr.addColorStop(.45, '#555'); hr.addColorStop(1, '#000'); hg.fillStyle = hr; hg.fillRect(0, 0, 16, 16);
  const lit = new THREE.BufferGeometry(), lp = [], lu = [];
  const pane = (a, b, c, d) => { for (const [p, u, w] of [[a, 0, 0], [b, 1, 0], [c, 1, 1], [a, 0, 0], [c, 1, 1], [d, 0, 1]]) { lp.push(...p); lu.push(u, w); } };
  for (const s of [-1, 1]) pane([HW + s * E.x - .5, E.y - .5, OUT + .004], [HW + s * E.x + .5, E.y - .5, OUT + .004], [HW + s * E.x + .5, E.y + .5, OUT + .004], [HW + s * E.x - .5, E.y + .5, OUT + .004]);
  lit.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lit.setAttribute('uv', new THREE.Float32BufferAttribute(lu, 2));
  const haloMap = new THREE.CanvasTexture(halo), shine = new THREE.Mesh(lit, new THREE.MeshBasicMaterial({ map: haloMap, color: W.glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  shine.renderOrder = 1; swing.add(shine);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.5).rotateX(-Math.PI / 2).translate(0, .02, OUT + .75), shine.material.clone());
  pool.renderOrder = 1; group.add(pool);

  /* ----- what it does ----- */
  const now = { lids: [0, 0], brows: [0, 0], lift: [.4, .4], mouth: .1, pupil: 1, gaze: [0, 0], wood: 1, nose: 0, stone: 0 };
  let want = pose(null), asked = 'null', whole = !W.bare, snow = false, talking = false, inviting = false, snoring = null, watch = null, tick = -1, clock = 0;
  let jolt = 0, glance = 0, press = 0, blink = 0, nextBlink = 40, angle = 0, angleTo = 0, capped = 0, fall = -1, where = notice ? 'front' : null, sway = 0, breath = 0, stoneNow = -1;
  const lerp = (a, b, k) => a + (b - a) * k;

  function dress() {
    const stone = now.stone > .5, col = stone ? 1 : whole ? 2 : 3;
    for (const p of skins) p[0].wear(p[col === 3 ? 3 : col === 1 ? 2 : 1]);
    for (const p of [eyes[0].rim, eyes[1].rim, rings.a.part, rings.b.part]) p.hue(...(stone ? [1, 1, 1] : dull));
    if (!stone && whole && W.whole) leaf.wear(at.whole);
    for (const o of eyes) { o.blind.touch(); if (snow && !stone) o.glass.wear(at['snow' + (tick % 3 + 3) % 3]); }
    slot.touch();
  }
  function step() {
    const dt = 1 / POSES, f = want, hurt = f.stone > .5;
    clock += dt;
    /* blinds fly up, sink down, and slam shut for good */
    for (const i of [0, 1]) {
      const to = f.lids[i], d = to - now.lids[i];
      now.lids[i] = hurt || Math.abs(d) < .02 ? to : d < 0 ? lerp(now.lids[i], to, .7) : now.lids[i] + Math.min(d, Math.max(.05, d * .22));
      now.brows[i] = lerp(now.brows[i], f.brows[i], .6); now.lift[i] = lerp(now.lift[i], f.lift[i], .6);
    }
    now.mouth = hurt ? f.mouth : lerp(now.mouth, f.mouth, .6); now.pupil = lerp(now.pupil, f.pupil, .6); now.wood = lerp(now.wood, f.wood, .5); now.nose = lerp(now.nose, f.nose, .7); now.stone = f.stone;
    const asleep = !hurt && !snow && Math.min(f.lids[0], f.lids[1]) > .72, snore = snoring ?? asleep;
    /* a blink now and then, for whoever has the eyes open */
    let shut = 0;
    if (!hurt && !asleep && !snow && --nextBlink <= 0) { blink = 2; nextBlink = 34 + Math.floor((Math.sin(clock * 7.3) + 1) * 30); }
    if (blink > 0) { blink--; shut = 1; }
    breath = snore ? (breath + dt / 2.6) % 1 : 0;
    const out = snore ? Math.max(0, Math.sin(breath * TAU)) : 0;
    /* where the eyes look */
    let gx = 0, gy = 0;
    if (glance > 0) { glance--; gx = .55; gy = .75; }
    else if (f.look) [gx, gy] = f.look;
    else if (watch) { const d = Math.max(.6, watch.z); gx = Math.max(-1, Math.min(1, watch.x / d * 1.6)); gy = Math.max(-1, Math.min(1, (watch.y - E.y) / d * 1.6)); }
    now.gaze[0] = lerp(now.gaze[0], gx, .55); now.gaze[1] = lerp(now.gaze[1], gy, .55);
    jolt *= .5; if (jolt < .03) jolt = 0;
    leafMesh.position.y = jolt * .028;

    const stone = now.stone > .5;
    if ((stone ? 1 : 0) !== stoneNow) { stoneNow = stone ? 1 : 0; dress(); }
    const dim = stone ? 1 : now.wood, tone = stone ? [1, 1, 1] : [dim, dim * (.985 + .015 * dim), dim * (1.02 - .02 * dim)];
    leaf.hue(...tone);
    let light = 0;
    eyes.forEach((o, i) => {
      const lid = Math.max(shut, Math.min(1, now.lids[i] + (snore ? .05 * Math.sin(breath * TAU) : 0) - jolt * .25)), sign = o.side, lift = now.lift[i] + jolt * .6, turn = now.brows[i] * DEG * sign;
      if (lid !== o.lid || turn * .45 !== o.tilt) { o.lid = lid; o.tilt = turn * .45; o.blind.touch(); }
      o.brow.put(o.x, FACE.brow.y - .06 + lift * .1, OUT + .012, 0, 0, turn);
      const r = .075 * Math.max(.35, Math.min(1.5, now.pupil - jolt * .3)), reach = E.r - r - .012;
      o.pupil.show(!stone && !snow && lid < .97).put(o.x + now.gaze[0] * reach, o.y + now.gaze[1] * reach, OUT + .02, 0, 0, 0, r / .075);
      if (snow && !stone) o.glass.wear(at['snow' + (tick % 3 + 3) % 3]);
      light += (1 - lid) / 2;
    });
    nose.put(0, FACE.nose.y + now.nose * .05, OUT, -now.nose * .7);
    for (const k of ['a', 'b']) {
      const r = rings[k];
      r.v += (-70 * r.a - 3 * r.v) * dt; r.a += r.v * dt;
      if (r.a < 0) { r.a = 0; r.v = Math.abs(r.v) * .35; }
      if (snore && k === 'a' && breath > .26 && breath < .34) r.v = Math.max(r.v, 2.2);
      r.part.put(r.x, R.y + R.r, OUT + .03, -r.a);
    }
    const open = inviting ? 1 : talking ? (tick % 4 < 2 ? .75 : .25) : snore ? .16 + .5 * out : 0, m = hurt ? f.mouth : now.mouth;
    if (open !== mouth.open || m !== mouth.m || mouth.glow !== inviting) { mouth.open = open; mouth.m = m; mouth.glow = inviting; slot.touch(); }
    const glow = stone || !whole ? 0 : snow ? .35 : .25 + .75 * light;
    shine.material.color.set(W.glow).multiplyScalar(glow * .5); pool.material.color.set(W.glow).multiplyScalar(glow * .22);

    /* on the wall: the bell, the cap, the chain, the notice, the clouds */
    if (press > 0) press--;
    button.put(B.x, B.y + .078 - (press > 1 ? .02 : 0), .1); dome.put(B.x, B.y, .1, 0, 0, 0, press > 1 ? 1.12 : 1);
    if (fall >= 0 && fall < 1) fall = Math.min(1, fall + dt / .55);
    const on = capped && fall < 0, k = Math.max(0, fall), cx = B.x + k * .28, cy = on || fall < 0 ? B.y + .02 : (B.y + .02) * (1 - k * k) + .06 * k * k, cz = .1 + k * .34, roll = k * 1.9;
    cap.show(capped > 0).put(cx, cy, cz, 0, 0, -roll);
    bobble.show(capped > 0).put(cx + Math.cos(roll) * .14 + Math.sin(roll) * .3, cy + Math.cos(roll) * .3 - Math.sin(roll) * .14, cz, 0, 0, 0);
    const hinge = angle, ex = -HW + Math.cos(hinge) * (2 * HW - .06) + Math.sin(hinge) * OUT, ez = -Math.sin(hinge) * (2 * HW - .06) + Math.cos(hinge) * OUT;
    links.b = [ex, FACE.chain.y, ez + .01];
    chain.show(links.on).touch(); eyelet.show(links.on); leak.show(links.on && angle > .03 && angle < .7).touch();
    sway *= .8;
    board.show(!!where).put(G.x, G.y, .03, 0, where === 'back' ? Math.PI : 0, -.045 + Math.sin(clock * 9) * sway * .08, 1);
    string.show(!!where).put(G.x, G.y, .03, 0, 0, -.045);
    puffs.forEach((p, i) => {
      const life = (breath + i / 3) % 1, up = life * life;
      p.show(snore && life > .06 && life < .94).put(.3 + .26 * Math.min(1, life * 4) + life * .16 + Math.sin(life * 9 + i) * .03, M.y + .02 + life * 1.5, OUT + .12, 0, 0, Math.sin(life * 7 + i) * .2, .45 + life * 1.2 + up * .3);
    });
    face.flush(); wall.flush();
  }

  const api = {
    group,
    face(f) {
      const key = JSON.stringify(f ?? null);
      if (key === asked) return api;
      asked = key; want = pose(f); jolt = Math.max(jolt, .6);
      return api;
    },
    gap(on) { if (snow !== !!on) { snow = !!on; if (!snow) for (const o of eyes) o.glass.dirty |= 2; dress(); } return api; },
    knock(letter) { const r = rings[letter] ?? rings.a; r.v = 7.5; jolt = 1; sway = 1; return api; },
    bell() { press = 4; glance = 6; return api; },
    look(x, y, z) { watch = x == null ? null : typeof x === 'object' ? x : { x, y, z }; return api; },
    talk(on) { talking = !!on; return api; },
    flap(on) { inviting = !!on; return api; },
    leaf(k, instant = false) { k = Math.max(0, Math.min(1, k)); angleTo = FACE.open * (k < AJAR ? k / AJAR * .27 : .27 + (k - AJAR) / (1 - AJAR) * .73); if (instant) { angle = angleTo; swing.rotation.y = angle; } return api; },
    chain(on) { links.on = !!on; return api; },
    cap(on) { if (on) { capped = 1; fall = -1; } else if (capped && fall < 0) fall = 0; return api; },
    whole(on) { if (W.bare && whole !== !!on) { whole = !!on; dress(); } return api; },
    snore(on) { snoring = on; return api; },
    sign(how) { where = how || null; return api; },
    tint(colour) { face.material.color.set(colour); wall.material.color.set(colour); return api; },
    get triangles() { return face.triangles + wall.triangles + 6; },
    update(dt, time) {
      if (angle !== angleTo) { angle += (angleTo - angle) * (1 - Math.exp(-dt * 9)); if (Math.abs(angleTo - angle) < .002) angle = angleTo; swing.rotation.y = angle; }
      const t = Math.floor(time * POSES);
      if (t !== tick) { tick = t; step(); }
    },
    dispose() { face.dispose(); wall.dispose(); lit.dispose(); shine.material.dispose(); pool.geometry.dispose(); pool.material.dispose(); haloMap.dispose(); }
  };
  dress(); step();
  return api;
}

/* ---------- The same face, flat ---------- */

/** f: a face of data.js. → canvas 64 × 64, for the top of the disc of that mood: a square piece of the leaf with its eyes, brows,
    nose and mouth where the numbers put them. whole: false for the pencil of somebody who has no mind yet. */
export function portrait(f, wood = 'green', whole = true) {
  const W = WOODS[wood] ?? WOODS.green, p = pose(f), stone = p.stone > .5, pencil = W.bare && !whole && !stone, base = stone ? STONE : W.bare && whole ? W.whole : W.paint;
  const T = tones(base, .55, .78, 1, 1.16), B = tones(BRASS, .5, 1, 1.25), glow = tones(W.glow, .8, 1, 1.4), L = tones(mix(W.paint, '#e9dcc0', W.bare ? .25 : .62), .6, 1), S = tones(STONE, .5, .75, 1.08);
  const line = pencil ? GRAPHITE : stone ? S[0] : C.ink, metal = pencil ? T[2] : stone ? S[1] : B[1];
  return paint(64, 64, [...T, ...B, ...glow, ...L, ...S, C.ink, GRAPHITE, '#fffbe8', '#150d14'], (g, w, h) => {
    const k = Math.min(1.15, Math.max(.8, p.wood));
    fill(g, w, h, T[k > 1.05 ? 3 : 2], T[k < .9 ? 1 : 2]);
    g.fillStyle = T[1]; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); g.fillStyle = T[k > 1.05 ? 3 : 2]; g.fillRect(4, 4, w - 8, 1.4);
    [-1, 1].forEach((side, i) => {
      const x = 32 + side * 13, y = 24, r = 9.5, lid = p.lids[i], turn = p.brows[i] * DEG * side;
      g.fillStyle = line; g.beginPath(); g.arc(x, y, r + 2.6, 0, TAU); g.fill();
      g.fillStyle = metal; g.beginPath(); g.arc(x, y, r + 1.6, 0, TAU); g.fill();
      g.fillStyle = pencil ? T[2] : stone ? S[0] : glow[lid > .9 ? 0 : 2]; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      if (!stone && lid < .95) { const look = p.look ?? [0, 0], pr = 4.2 * Math.min(1.4, Math.max(.5, p.pupil)); g.fillStyle = line; g.beginPath(); g.arc(x + look[0] * (r - pr - 1), y - look[1] * (r - pr - 1), pr, 0, TAU); g.fill(); }
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.translate(x, y); g.rotate(-turn * .45);
      g.fillStyle = pencil ? T[3] : stone ? S[2] : L[1]; g.fillRect(-r - 2, -r - 2, 2 * r + 4, 2 + 2 * r * lid);
      g.fillStyle = pencil ? GRAPHITE : stone ? S[0] : L[0]; g.fillRect(-r - 2, -r + 2 * r * lid - 1.6, 2 * r + 4, 1.6); g.restore();
      g.save(); g.translate(x, y - 15.5 - p.lift[i] * 4.5); g.rotate(-turn); g.fillStyle = line; g.fillRect(-9, -2.4, 18, 4.8); g.restore();
    });
    g.fillStyle = line; g.beginPath(); g.arc(32, 38 - p.nose * 3, 4.6, 0, TAU); g.fill(); g.fillStyle = metal; g.beginPath(); g.arc(32, 38 - p.nose * 3, 3.4, 0, TAU); g.fill();
    const { bend, open } = lips(p.mouth), b = bend / .075 * 5, o = 2 + open * 6;
    g.strokeStyle = line; g.lineCap = 'round'; g.lineWidth = o + 2.4; g.beginPath(); g.moveTo(17, 51 - b); g.quadraticCurveTo(32, 51 + b * 1.6, 47, 51 - b); g.stroke();
    g.strokeStyle = pencil ? T[2] : stone ? S[0] : '#150d14'; g.lineWidth = o; g.beginPath(); g.moveTo(17, 51 - b); g.quadraticCurveTo(32, 51 + b * 1.6, 47, 51 - b); g.stroke();
  }, { grain: stone ? 12 : 6 });
}

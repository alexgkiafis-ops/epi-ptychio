/* The bridge of the mountain: two arches on one pier over the ravine, the crane that builds them, and the ground of Δέσπω. Its order: notes of the mountain, contract 0, 1 and 3.
   A stone bridge is a word that is built from both banks towards the middle. 13 places of 1.25 m along z 0, 3.4 m wide: 0 to 8 from our bank (x 29) to the pier (x 17.75 to 15), 9 to 12 from the
   pier to the far bank (x 10). A stone of a pair is a wedge that rises .4 m away from its own foot in two treads (a: its foot is our bank, c: the far bank, b: the pier, on both of its shoulders),
   a d is a flat slab. How high a stone lies is what its neighbour on the side of its foot says, so the height under one's feet is what a stack would hold, and a wrong bridge looks wrong.
   The belly of each arch is half an ellipse, and small stones stand upright on both edges, as on the old bridges of Epirus. It is made to be read from the north: there the letters are, and a hangs left.
   The stones are cut as they are needed: what lies on the heap are blanks, and the heap never gets smaller (a quarry has stone).

     createBridge(kit) → { api: { bridge, crane, ground, slabAt }, points, update(dt, time, who) }                         kit: room.js, «The pieces of the place»
     Every call that moves something → a promise. { fast: true | () => true } makes it eight times quicker, also from the middle on. A call in the middle of another one of the same thing
     (bridge and crane are one thing, the ground is another) puts everything where the first one would have ended, and begins. Nothing here waits for the player.

   room.bridge
     put(form, { over })           at once. 'S' · 'aaSbb' · 'aaabbb' (the gap stays) · 'aaadddbbb' · 'aaadddbbbbbcc' · 'aaSbbbbXc'. What stands before a capital lies from our bank on, what stands after
                                   the last one ends at the pier, or at the far bank if a c is in it, the form is longer than 9, or over is 'both'. A capital is a board over every place that is
                                   empty there. Between two capitals: as many stones as there are a before the first end at the pier (east of it), the others begin west of it. Without a capital
                                   and shorter than the opening: the first half from our bank, the second half ends at the pier
     word      the letters that stand, as one walks from our bank: 'aaadddbbb'        boards      the boards that hang: [{ sign, space: [from, to] }…]
     clear({ fast, over })         the crane takes every stone back to the heap, and one S comes down over the opening. over: 'one' (places 0 to 8, if nobody says) or 'both' (0 to 12)
     step(step, { fast, spare })   one replacement, as check.js gives it: { sign, space: [from, to], lay: [{ letter, place }…], boards: [{ sign, space }…] }. The board of this sign over this
                                   space goes up, the crane sets the stones one by one, the new boards come down. A stone whose place is taken lies on top of what is there, as it came, and one
                                   that has no place at all comes on the middle of the space. spare: the a of place 2 is not set, it is left for the stone on the stuck hook (crane.down)
     fall({ how, places })         how a wrong bridge ends. 'drop' these stones have no mate: each tips over and falls into the water, the one furthest out first · 'lean' these lean as one, slowly,
                                   and go · 'air' these sag and drop as one piece · 'turned' these hang on the wrong end and slide off · 'pile' whatever was heaped up slides off to both sides,
                                   with these · 'gap' 'stands' nothing falls. Without places: every stone that stands. What fell is gone. 1 to 3 seconds
     light(place, on)              this stone and its letters glow     under(x) → the place whose stone somebody at this x stands on, or null      at(place) → { x, y, z } the middle of its top
     height(x) → the y of the road at this x between the banks: a tread, the pier (0), or null where nothing lies        open(yes)   shut, both ends are solid: barrier 'gap'. A place
                                   without a stone is always solid, with the same name: nobody steps into a hole
   room.crane                      an old derrick: a mast on two legs beside the road, on it a long arm that turns, with a carriage that runs along it (the hook that works), and below it the old arm
                                   with the hook that is stuck. At its foot a winch that turns whenever it works, and from it a rod along the ground to the lever beside the board
     hold(yes)                     at once: the a on which Σταύρος sits hangs on the stuck hook, beside the board, where whoever writes sees him over the opening. false: the hook is empty
     seat { x, y, z, yaw }         the same object always: where he sits on that stone, wherever it is. It swings a little in the wind
     dip()                         the old arm swings over the opening, he comes down to where the third a would lie, finds no hold (or one that lies there already), and goes up again. 5 s
     down()                        the old arm turns over place 2 and his stone is laid as the third a. If a stone lies there the other hook takes it away first. After it the stone belongs to the
                                   bridge and the hook is empty: he can get off
     lever(pulled)                 true, false: it stays. Without anything: one pull that comes back
     view                          { from, at, across } for game.frame() or s.look(): the whole crane, him and the opening. For the first time it works, and whenever he comes down
   room.ground                     the row of Δέσπω: six places on a bed of timber with the steps of an arch, a from the left of whoever stands before it, b from the right, and the plank S on its two ropes
                                   between them. It looks south-west: over its stones and under its beam one sees the true bridge
     put(n)                        at once: n pairs lie, 0 to 3. 3: S is a thin plate. null: nothing lies there, and no plank hangs. Each heap has as many less
     take(letter) → Object3D       one stone from this heap, to carry (hero.carry). Without it the heap loses one when it is laid
     lay('a') lay('b')             S goes up if it hangs, the stone is laid at its end of the empty places. When as many b as a lie, the shorter S comes down          close()   S goes up and stays up
     frame                         for game.frame(): higher and further back, so that row, heaps and the true bridge are in the picture, and he does not stand before the S
   room.slabAt { x, z, y, face, beside }   where the board of the crane (land/slab.js) stands and looks, and what is to be seen beside it: the opening

   points   edge  board (before the slab, looking at it)  lever  heapA heapB  layA  signS  pier  far   granny, despo { ravine, ground, board, far }   stavros { down, bank, step }
   Sounds, all through kit.heard(what, { x, y, z }): 'crane' an arm begins to turn or its carriage to run · 'pick' a stone leaves the heap · 'stone' one is set · 'board' a board goes up or comes
   down · 'creak' an arch leans or sags · 'slide' a stone lets go · 'splash' · 'rumble' the heap slides off · 'chain' the stuck hook runs · 'empty' it finds no hold · 'lever' · 'lay' a stone on the
   ground. test/mountain-bridge.test.js plays all of it. */
import * as THREE from 'three';
import { flat } from '../../../engine/batch.js';
import { ink } from '../../../engine/ink.js';
import { sheet, texture } from '../../../engine/paint.js';
import { box, circle, turned } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { C, bake, force, tones } from './look.js';

/* The crane stands beside the road, so that nothing of it is before the opening for whoever looks from the board or from the ground of Δέσπω. YONDER: the mast on the far bank that holds the other end of its cable. */
const MAST = { x: 33.5, z: -3.6, top: 10.8, arm: 8.5 }, YONDER = { x: 6, z: -2.9, top: 10.4 };
const TAU = Math.PI * 2, DEG = Math.PI / 180, W = 1.25, HALF = 1.7, RISE = .4, BANK = 29, PIER = [15, 17.75], FAR = 10, PLACES = 13;
/* The two openings: their first place, how many, after how many pairs the road is level, and the belly: where it springs and how high its crown is. */
const ARCH = [{ first: 0, n: 9, levels: 3, spring: -2.4, crown: .3 }, { first: 9, n: 4, levels: 2, spring: -1.9, crown: -.12 }];
const east = p => p < 9 ? BANK - W * p : PIER[0] - W * (p - 9), mid = p => east(p) - W / 2, archOf = p => ARCH[p < 9 ? 0 : 1], last = A => A.first + A.n - 1;
/** How high the belly of an arch is, s metres from either of its feet: half an ellipse, round from below. */
const belly = (A, s) => A.spring + (A.crown - A.spring) * Math.sqrt(Math.max(0, 1 - (1 - s / (A.n * W / 2)) ** 2));
/** The foot of a stone: 1 east of it (it rises to the west), −1 west of it, 0 it is flat. b belongs to the pier, whichever side of it. */
const footOf = (letter, p) => letter === 'a' ? 1 : letter === 'c' ? -1 : letter === 'b' ? (p < 9 ? -1 : 1) : 0;
const STONE = { a: '#fff6e2', b: '#f6c3b0', c: '#eccb8e', d: '#efe6f4' }, GLYPH = 'abcdSDXY', CARVED = '#4d335c', LIP = '#fffdf2', GLOW = '#fff2a8', SIGN = '#ffd9b0', BLUE = '#8fd2ff', CHALK = '#fffbe8';
const ease = k => k * k * (3 - 2 * k), sink = k => k * k, slow = k => 1 - (1 - k) * (1 - k), clamp = (v, a, c) => Math.max(a, Math.min(c, v));

/** Four corners as two triangles that look the way of n, whatever order they come in. */
function quad(tri, P, n, UV = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
  const e = [0, 1, 2].map(k => P[1][k] - P[0][k]), f = [0, 1, 2].map(k => P[3][k] - P[0][k]), back = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] < 0, v = i => [...P[i], ...UV[i]];
  if (back) { tri(v(0), v(2), v(1)); tri(v(0), v(3), v(2)); } else { tri(v(0), v(1), v(2)); tri(v(0), v(2), v(3)); }
}
/** As on the old bridges of Epirus a small stone stands upright on both edges of every stone: whoever walks there sees where the road ends. */
const KERB = { tall: .27, wide: .19 };
/** A stone as it is cut for its place. dir: where its foot is (footOf). e: how high the edge at its foot lies. Its own measures: x from the middle of its place, y and z those of the world.
    loose: it belongs to no arch, its belly runs as its top does. nth: a flat one is the so many-th of its arch, and where it belongs its belly is that of the arch.
    On the ground of Δέσπω (base) it is the same stone, smaller, and it stands on the ground. → { s, lo, hi (its two treads), min, max, size (of its letter), y (the middle of that) } */
function cutStone(A, dir, e, { w = W, half = HALF, rise = RISE, base = null, nth = null, loose = false } = {}) {
  const L = loose ? A.n : Math.round(e / rise), T = A.levels * RISE - A.crown, side = dir < 0 ? -1 : 1, crown = !dir && nth !== null && L === A.levels;
  const top = u => dir ? e + (u < w / 2 ? rise / 2 : rise) : e, low = u => base !== null ? base : crown ? belly(A, nth * W + u) : !dir ? e - T : L >= 0 && L < A.levels ? belly(A, L * W + u) + e - L * RISE : e - T + rise * u / w;
  const X = u => side * (w / 2 - u), U = dir ? [0, w / 4, w / 2, w * 3 / 4, w] : crown ? [0, w / 2, w] : [0, w], min = Math.min(...U.map(low)), max = top(w), V = y => (y - min) / (max - min);
  const s = shape(tri => {
    for (let i = 0; i + 1 < U.length; i++) {
      const a = U[i], c = U[i + 1], t = top((a + c) / 2), ua = a / w, uc = c / w;
      for (const z of [-half, half]) quad(tri, [[X(a), low(a), z], [X(c), low(c), z], [X(c), t, z], [X(a), t, z]], [0, 0, z], [[ua, V(low(a))], [uc, V(low(c))], [uc, V(t)], [ua, V(t)]]);
      quad(tri, [[X(a), low(a), -half], [X(c), low(c), -half], [X(c), low(c), half], [X(a), low(a), half]], [0, -1, 0], [[ua, 0], [uc, 0], [uc, 1], [ua, 1]]);
    }
    for (const [a, c] of dir ? [[0, w / 2], [w / 2, w]] : [[0, w]]) { const t = top((a + c) / 2); quad(tri, [[X(a), t, -half], [X(c), t, -half], [X(c), t, half], [X(a), t, half]], [0, 1, 0]); }
    if (dir) quad(tri, [[X(w / 2), e + rise / 2, -half], [X(w / 2), e + rise / 2, half], [X(w / 2), e + rise, half], [X(w / 2), e + rise, -half]], [side, 0, 0]);
    if (base === null) { const [a, c] = (dir ? [X(w * .61), X(w * .9)] : [-w * .15, w * .15]).sort((p, q) => p - q), y = max + KERB.tall; for (const s of [-1, 1]) { const [z0, z1] = [s * (half - KERB.wide), s * half].sort((p, q) => p - q); quad(tri, [[a, y, z0], [c, y, z0], [c, y, z1], [a, y, z1]], [0, 1, 0]); for (const z of [z0, z1]) quad(tri, [[a, max, z], [c, max, z], [c, y, z], [a, y, z]], [0, 0, z === z0 ? -1 : 1]); for (const x of [a, c]) quad(tri, [[x, max, z0], [x, max, z1], [x, y, z1], [x, y, z0]], [x === a ? -1 : 1, 0, 0]); } }
    quad(tri, [[X(0), low(0), -half], [X(0), low(0), half], [X(0), top(0), half], [X(0), top(0), -half]], [side, 0, 0]);
    quad(tri, [[X(w), low(w), -half], [X(w), low(w), half], [X(w), top(w), half], [X(w), top(w), -half]], [-side, 0, 0]);
  }, { flat: true });
  /* its letter stands in the middle of the face, under the lower tread, as large as the stone is thick there */
  let size = w * .62; for (let i = 0; i < 4; i++) size = clamp(top(0) - .13 - Math.max(low(w / 2 - size * .43), low(w / 2 + size * .43)), .3, size);
  return { s, lo: top(0), hi: max, min, max, size, y: top(0) - .07 - size / 2, half, dir, e };
}
/** A board of wood that lies: its grain runs along x. */
const plank = (x0, x1, y0, y1, z0, z1) => { const s = block(x0, x1, y0, y1, z0, z1, { size: 1.4 }); for (let i = 0; i < s.uv.length; i += 2) [s.uv[i], s.uv[i + 1]] = [s.uv[i + 1], s.uv[i]]; return s; };
/** One letter of the picture below, w wide and h high round c, on a face that looks the way of n. */
function glyph(letter, c, right, up, w, h, n) {
  const i = GLYPH.indexOf(letter), u0 = (i % 4) / 4 + .004, u1 = (i % 4 + 1) / 4 - .004, v1 = 1 - Math.floor(i / 4) / 2 - .008, v0 = 1 - (Math.floor(i / 4) + 1) / 2 + .008, at = (a, d) => c.map((v, k) => v + right[k] * a * w / 2 + up[k] * d * h / 2);
  return shape(tri => quad(tri, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], n, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), { flat: true });
}
/** The eight signs, white and thick, drawn with a chisel and not with a font: they are there before any font is. */
function glyphs() {
  const c = sheet(256, 128), g = c.getContext('2d'), draw = {
    a: () => { g.arc(27, 39, 16, 0, TAU); g.moveTo(45, 22); g.lineTo(45, 57); }, b: () => { g.moveTo(19, 7); g.lineTo(19, 57); g.moveTo(53, 39); g.arc(37, 39, 16, 0, TAU); }, c: () => g.arc(34, 39, 17, .8, TAU - .8),
    d: () => { g.moveTo(45, 7); g.lineTo(45, 57); g.moveTo(43, 39); g.arc(27, 39, 16, 0, TAU); }, S: () => { g.moveTo(47, 18); g.bezierCurveTo(41, 3, 15, 5, 17, 22); g.bezierCurveTo(19, 37, 47, 29, 47, 44); g.bezierCurveTo(47, 61, 20, 61, 15, 46); },
    D: () => { g.moveTo(18, 8); g.lineTo(18, 56); g.lineTo(27, 56); g.bezierCurveTo(56, 56, 56, 8, 27, 8); g.closePath(); }, X: () => { g.moveTo(15, 8); g.lineTo(49, 56); g.moveTo(49, 8); g.lineTo(15, 56); }, Y: () => { g.moveTo(14, 8); g.lineTo(32, 32); g.lineTo(50, 8); g.moveTo(32, 32); g.lineTo(32, 57); }
  };
  g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.lineCap = g.lineJoin = 'round';
  [...GLYPH].forEach((l, i) => { g.save(); g.translate(i % 4 * 64, Math.floor(i / 4) * 64); g.beginPath(); draw[l](); g.stroke(); g.restore(); });
  return texture(c, { repeat: false, mips: false });
}

/** Whatever moves here is a few meshes: each part writes its corners into one of them, where they are now and lit as they lie now. So thirteen stones cost what one does.
    layer(material, corners, { edge }) → part(corners) → { fill([{ s, tint, lit, gain }…]), move(matrix), show(yes) }. lit: how much the light of the place counts, 0 to 1. gain: brighter than that.
    flush() once a frame. */
function createLive(group) {
  const layers = [], v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  const layer = (material, cap, { edge = false, order = 0 } = {}) => {
    const l = { pos: new Float32Array(cap * 3), uv: new Float32Array(cap * 2), col: new Float32Array(cap * 3), nor: edge ? new Float32Array(cap * 3) : null, used: 0, parts: [], dirty: false };
    const position = new THREE.BufferAttribute(l.pos, 3).setUsage(THREE.DynamicDrawUsage), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', position); geo.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(l.col, 3).setUsage(THREE.DynamicDrawUsage));
    l.geos = [geo]; const mesh = new THREE.Mesh(geo, material); mesh.name = `bridge ${material.name || 'signs'}`; mesh.renderOrder = order; l.meshes = [mesh];
    if (edge) { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', position); g2.setAttribute('normal', new THREE.BufferAttribute(l.nor, 3).setUsage(THREE.DynamicDrawUsage)); const m2 = new THREE.Mesh(g2, ink()); m2.name = 'bridge edges'; m2.renderOrder = .5; l.geos.push(g2); l.meshes.push(m2); }
    for (const m of l.meshes) { m.matrixAutoUpdate = false; m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(27, 2, -4), 34); group.add(m); }
    layers.push(l);
    l.part = room => { const p = { l, at: l.used, cap: room, list: [], m: new THREE.Matrix4(), shown: true, dirty: true, fill(list) { p.list = list; p.dirty = l.dirty = true; return p; }, move(m) { p.m.copy(m); p.dirty = l.dirty = true; return p; }, show(yes) { if (p.shown !== !!yes) { p.shown = !!yes; p.dirty = l.dirty = true; } return p; } }; l.used += room; if (l.used > cap) throw new Error('bridge.js: a layer is full'); l.parts.push(p); return p; };
    return l;
  };
  const write = p => {
    const l = p.l; let i = p.at;
    if (p.shown) for (const { s, tint = '#ffffff', lit = 1, gain = 1 } of p.list) {
      c.set(tint);
      for (let k = 0; k < s.pos.length; k += 3, i++) {
        if (i >= p.at + p.cap) throw new Error('bridge.js: a part is larger than its room');
        v.set(s.pos[k], s.pos[k + 1], s.pos[k + 2]).applyMatrix4(p.m); n.set(s.nor[k], s.nor[k + 1], s.nor[k + 2]).transformDirection(p.m);
        const light = lit ? bake([n.x, n.y, n.z], [v.x, v.y]).map(k => (1 + (k - 1) * lit) * gain) : [1, 1, 1];
        l.pos[i * 3] = v.x; l.pos[i * 3 + 1] = v.y; l.pos[i * 3 + 2] = v.z; l.col[i * 3] = c.r * light[0]; l.col[i * 3 + 1] = c.g * light[1]; l.col[i * 3 + 2] = c.b * light[2]; l.uv[i * 2] = s.uv[k / 3 * 2]; l.uv[i * 2 + 1] = s.uv[k / 3 * 2 + 1];
        if (l.nor) { n.set(s.soft[k], s.soft[k + 1], s.soft[k + 2]).transformDirection(p.m); l.nor[i * 3] = n.x; l.nor[i * 3 + 1] = n.y; l.nor[i * 3 + 2] = n.z; }
      }
    }
    l.pos.fill(0, i * 3, (p.at + p.cap) * 3); p.dirty = false;
  };
  /** Only what has changed is written, and only that piece of each buffer goes to the graphics card. */
  const flush = () => {
    for (const l of layers) if (l.dirty) {
      let from = Infinity, to = 0; force(false); for (const p of l.parts) if (p.dirty) { write(p); from = Math.min(from, p.at); to = Math.max(to, p.at + p.cap); } force(null); l.dirty = false;
      const end = l.parts.reduce((m, p) => p.shown && p.list.length ? Math.max(m, p.at + p.cap) : m, 0);
      for (const g of l.geos) { g.setDrawRange(0, end); for (const a of Object.values(g.attributes)) { const [was] = a.updateRanges, n = a.itemSize, x0 = Math.min(from * n, was?.start ?? Infinity), x1 = Math.max(to * n, was ? was.start + was.count : 0); a.clearUpdateRanges(); a.addUpdateRange(x0, x1 - x0); a.needsUpdate = true; } }
    }
  };
  return { layer, flush };
}

export function createBridge(kit) {
  const { scene, mat, T, M, b, put, thinly, thing, solids, solid, shade, paved, flatTop, SEA } = kit, { P, bar, strut } = M, WOOD = M.WOOD ?? tones(C.wood, .7, 1, 1.15), IRON = M.IRON ?? tones(C.rust, .7, 1, 1.22);
  const group = new THREE.Group(); group.name = 'bridge'; scene.add(group);
  const live = createLive(group), signs = new THREE.MeshBasicMaterial({ map: glyphs(), vertexColors: true, alphaTest: .5, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const LB = live.layer(mat.block, 4992, { edge: true }), LW = live.layer(mat.plank, 972), LP = live.layer(mat.plain, 1200), LS = live.layer(signs, 1500, { order: 1 });
  const heard = (what, at) => kit.heard(what, at), I = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);

  /* ---------- Time: every movement is a number that goes from 0 to 1 ---------- */
  const stage = () => ({ turn: 0, tweens: new Set() }), work = stage(), yard = stage(), quickly = fast => typeof fast === 'function' ? fast : () => !!fast;
  /** show(k) in every frame until k is 1. On a stage whose turn has passed it is over at once. */
  const tween = (st, secs, show, quick) => new Promise(done => { const t = { k: 0, secs: Math.max(.001, secs), show, quick, done }; show(0); st.tweens.add(t); });
  const wait = (st, secs, quick) => tween(st, secs, () => {}, quick);
  /** Whatever was on its way on this stage is dropped: snap() then shows what the state says. */
  const begin = (st, snap) => { st.turn++; const old = [...st.tweens]; st.tweens.clear(); snap(); for (const t of old) t.done(); return st.turn; };
  const run = (st, dt) => { for (const t of [...st.tweens]) { if (!st.tweens.has(t)) continue; t.k = Math.min(1, t.k + dt / t.secs * (t.quick?.() ? 8 : 1)); t.show(t.k); if (t.k >= 1) { st.tweens.delete(t); t.done(); } } };

  /* ---------- Dust and water: a handful of square dots ---------- */
  const DOTS = 180, dots = { pos: new Float32Array(DOTS * 3).fill(-999), col: new Float32Array(DOTS * 3), list: Array.from({ length: DOTS }, () => ({ life: 0 })), next: 0, live: 0 };
  { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(dots.pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(dots.col, 3).setUsage(THREE.DynamicDrawUsage)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(27, 0, -4), 34);
    dots.mesh = new THREE.Points(geo, new THREE.PointsMaterial({ size: .34, vertexColors: true, fog: false })); dots.mesh.name = 'bridge dust'; dots.mesh.visible = false; group.add(dots.mesh); dots.geo = geo; }
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  /** n dots from a point: out sideways by `out`, up by `up`, and down again with `weigh`. */
  const puff = (x, y, z, n, colour, out = 1.2, up = 1, weigh = 3, wide = .5, deep = .5) => { const c = new THREE.Color(colour); for (let i = 0; i < n; i++) { const d = dots.list[dots.next], a = rnd() * TAU, k = .5 + rnd() * .5, sh = .78 + rnd() * .22; dots.next = (dots.next + 1) % DOTS; Object.assign(d, { x: x + (rnd() - .5) * wide * 2, y, z: z + (rnd() - .5) * deep * 2, vx: Math.cos(a) * out * k, vy: up * (.5 + rnd()), vz: Math.sin(a) * out * k, life: .5 + rnd() * .5, weigh, r: c.r * sh, g: c.g * sh, b: c.b * sh }); } dots.mesh.visible = true; };
  const dustAt = (x, y, z, wide = .5, n = 9) => puff(x, y + .1, z, n, C.dust, 1.5, .7, 1.6, wide, 1.5), splashAt = (x, z) => { puff(x, SEA + .1, z, 13, '#f8fdff', .9, 6.4, 11, .4, 1.3); puff(x, SEA + .1, z, 8, '#bfe3ee', 3.4, 2, 7, .6, 1.5); heard('splash', { x, y: SEA, z }); };

  /* ---------- The stones ---------- */
  /** The carved letters of a stone: on its north face, and on its higher tread for whoever walks west over it. Each twice: the cut, and beside it the edge that lies in the shadow or in the last sun. */
  const carve = ({ size: h, y, hi, half, dir, w = W, small = 1 }, letter, glow) => {
    const th = (dir ? .58 : .84) * small, out = [], d = h * .045, twice = (c, right, up, a, b, n, ink, lip) => out.push({ s: glyph(letter, c.map((v, k) => v + right[k] * d - up[k] * d + n[k] * .008), right, up, a, b, n), tint: lip, lit: 0 }, { s: glyph(letter, c.map((v, k) => v + n[k] * .016), right, up, a, b, n), tint: ink, lit: 0 });
    twice([0, y, -half], [-1, 0, 0], [0, 1, 0], h * .86, h, [0, 0, -1], glow ? GLOW : CHALK, CARVED); twice([dir ? -Math.sign(dir) * w / 4 : 0, hi, 0], [0, 0, -1], [-1, 0, 0], th * .86, th, [0, 1, 0], glow ? GLOW : CARVED, glow ? CARVED : LIP);
    return out;
  };
  const shine = (letter, on) => ({ tint: STONE[letter], gain: on ? 1.5 : 1 });
  const gslots = Array.from({ length: 6 }, () => ({ body: LB.part(108), marks: LS.part(24), at: new THREE.Vector3(), turn: new THREE.Euler(), used: false })), tops = Array.from({ length: 6 }, () => ({ body: LB.part(108), marks: LS.part(24) }));
  const slots = Array.from({ length: 22 }, (_, i) => ({ i, body: LB.part(168), marks: LS.part(24), used: false, seen: false, lit: false, at: new THREE.Vector3(), turn: new THREE.Euler() }));
  /** A stone is cut: letter, foot, height. It is not seen until something shows it. */
  const cutFor = (letter, dir, A, e, x, loose = false) => {
    const st = slots.find(s => !s.used); if (!st) return null;
    const nth = (A.first < 9 ? BANK - x : PIER[0] - x) / W - .5, cut = cutStone(A, dir, e, { nth, loose }); Object.assign(st, { used: true, seen: false, lit: false, his: false, rest: new THREE.Euler(), letter, cut, x, home: new THREE.Vector3(x, (cut.min + cut.max) / 2, 0), place: null });
    st.body.fill([{ s: cut.s, ...shine(letter) }]); st.marks.fill(carve(cut, letter, false)); st.at.copy(st.home); st.turn.set(0, 0, 0); return st;
  };
  const free = st => { if (!st) return; st.used = st.seen = false; st.body.show(false); st.marks.show(false); };
  /** Where a stone is now: its middle at st.at, turned by st.turn round it. */
  const pose1 = st => { const m = I.clone().compose(st.at, q.setFromEuler(st.turn), one).multiply(new THREE.Matrix4().makeTranslation(0, -st.home.y, 0)); st.body.show(st.seen).move(m); st.marks.show(st.seen).move(m); };
  const home = st => { st.at.copy(st.home); st.turn.copy(st.rest); st.seen = true; pose1(st); };

  /* ---------- What stands (the state: it is true at once, and what one sees follows) ---------- */
  const stand = Array(PLACES).fill(null), heaped = [], boards = [], treads = Array(PLACES).fill(null);
  const holes = Array.from({ length: PLACES }, (_, p) => box(east(p) - W, east(p), -HALF, HALF, -8, 3, { air: true, cam: false, barrier: 'gap' })), mouths = [box(BANK - .08, BANK + .1, -HALF - .5, HALF + .5, -1, 3, { air: true, cam: false, barrier: 'gap' }), box(FAR - .1, FAR + .08, -HALF - .5, HALF + .5, -1, 3, { air: true, cam: false, barrier: 'gap' })];
  for (const h of holes) solids.push(h); for (const m of mouths) solids.push(m);
  for (const z of [-HALF - .06, HALF]) solids.push(box(FAR, BANK, z, z + .06, -8, 4, { air: true, cam: false, barrier: 'gap' }));
  const edgeE = st => st.cut.dir < 0 ? st.cut.e + RISE : st.cut.e, edgeW = st => st.cut.dir > 0 ? st.cut.e + RISE : st.cut.e;
  /** How high the foot of a new stone lies at this place: what the neighbour, or the bank, on the side of its foot says. If nobody is there, the other side, and then what a true bridge has. */
  const footAt = (p, dir) => {
    const A = archOf(p), E = p === A.first ? 0 : stand[p - 1] ? edgeW(stand[p - 1]) : null, Wd = p === last(A) ? 0 : stand[p + 1] ? edgeE(stand[p + 1]) : null, k = Math.min(p - A.first, last(A) - p, A.levels) * RISE;
    return dir > 0 ? E ?? (Wd !== null ? Wd - RISE : RISE * Math.min(p - A.first, A.levels)) : dir < 0 ? Wd ?? (E !== null ? E - RISE : RISE * Math.min(last(A) - p, A.levels)) : E ?? Wd ?? k;
  };
  const walkable = (p, on) => { for (const s of treads[p] ?? []) solid(s, false); treads[p] = null; solid(holes[p], !on); if (!on) return; const { cut } = stand[p], x1 = east(p), xm = x1 - W / 2, hiE = cut.dir < 0; treads[p] = cut.dir ? [box(xm, x1, -HALF, HALF, cut.min, hiE ? cut.hi : cut.lo), box(x1 - W, xm, -HALF, HALF, cut.min, hiE ? cut.lo : cut.hi)] : [box(x1 - W, x1, -HALF, HALF, cut.min, cut.hi)]; for (const s of treads[p]) solid(s, true); };
  /** A stone for this place, in the state. */
  const setStone = (letter, p) => { const dir = footOf(letter, p), st = cutFor(letter, dir, archOf(p), footAt(p, dir), mid(p)); if (!st) return null; st.place = p; stand[p] = st; walkable(p, true); return st; };
  const takeStone = p => { const st = stand[p]; if (!st) return null; stand[p] = null; walkable(p, false); return st; };
  /** One more where one stands already: it lies on whatever is highest there, as it came. */
  const heapStone = (letter, p) => {
    const A = archOf(p), dir = footOf(letter, p), n = heaped.length, under = Math.max(0, stand[p]?.cut.hi ?? 0, ...heaped.filter(h => h.over === p).map(h => h.cut.max)), st = cutFor(letter, dir, A, under + A.levels * RISE - A.crown + .03, mid(p), true); if (!st) return null;
    st.over = p; st.home.x += (n % 3 - 1) * .14; st.home.z = (n % 2 ? .3 : -.24); st.rest.set(0, (n * 2 % 5 - 2) * .06, (n % 2 ? -1 : 1) * .045); heaped.push(st); return st;
  };

  /* ---------- The boards S D X Y: a plank on two ropes, as wide as the places that are empty, in the plane of the north face. They hang on a cable that goes from the mast of the crane to a mast on
     the far bank. The row of Δέσπω has its own line, in its own frame ---------- */
  const LINE = { z: -HALF - .12, low: .06, tall: 1.06, up: 8.3, east, w: W, m: I, over: x => { const k = (MAST.x - x) / (MAST.x - YONDER.x); return { y: 10.2 - 1.6 * k * (1 - k), z: MAST.z + (YONDER.z - MAST.z) * k }; } };
  const plankSlots = Array.from({ length: 9 }, () => ({ wood: LW.part(108), ropes: LP.part(48), mark: LS.part(24), used: false }));
  const hang = (line, sign, from, to) => {
    const sl = plankSlots.find(s => !s.used); if (!sl) return null;
    const x1 = line.east(from), x0 = line.east(to - 1) - line.w + (to > from ? 0 : line.w), thin = to <= from, wide = thin ? .34 : x1 - x0 - .1, xm = thin ? x1 : (x0 + x1) / 2, t = line.tall, r = Math.min(wide * .38, wide / 2 - .08);
    Object.assign(sl, { used: true, seen: false, line, sign, from, to, xm, low: line.low + (line.lift ?? 0) * from, up: line.up - (line.lift ?? 0) * from });
    sl.wood.fill([{ s: plank(-wide / 2, wide / 2, 0, t, -.05, .05), tint: SIGN, lit: .6 }, ...(thin ? [] : [-r, r].map(x => ({ s: bar(x - .08, x + .08, -.05, t + .05, -.085, .085), tint: '#d8b48c', lit: .55 })))]);
    sl.ropes.fill([-r, r].map(x => ({ s: bar(x - .025, x + .025, 0, 1, -.025, .025, 'yY'), tint: C.rope })));
    const h = Math.min(t * .88, wide * 1.1), w = h * .86, d = h * .04; sl.mark.fill([-1, 1].flatMap(s => [{ s: glyph(sign, [s * d, t / 2 - d, s * .055], [s, 0, 0], [0, 1, 0], w, h, [0, 0, s]), tint: '#3b2734', lit: 0 }, { s: glyph(sign, [0, t / 2, s * .065], [s, 0, 0], [0, 1, 0], w, h, [0, 0, s]), tint: BLUE, lit: 0 }]));
    return sl;
  };
  /** The board so high over where it hangs (0 to 1). On the last piece of its way up it turns flat, as whoever pulls it up would stow it. */
  const plankAt = (sl, k = 0, seen = true) => {
    const { line, low, up, xm } = sl, t = line.tall, y = low + up * k + t, over = line.over(xm), m = new THREE.Matrix4().makeTranslation(xm, y, line.z).multiply(new THREE.Matrix4().makeRotationX(-clamp((k - .86) / .14, 0, 1) * 1.45)).multiply(new THREE.Matrix4().makeTranslation(0, -t, 0)).premultiply(line.m);
    sl.seen = seen; sl.wood.show(seen).move(m); sl.mark.show(seen).move(m);
    sl.ropes.show(seen).move(new THREE.Matrix4().makeBasis(v3.set(1, 0, 0), new THREE.Vector3(0, Math.max(.01, over.y - y), over.z - line.z), new THREE.Vector3(0, 0, 1)).setPosition(xm, y, line.z).premultiply(line.m));
  };
  const unhang = sl => { sl.used = sl.seen = false; sl.wood.show(false); sl.mark.show(false); sl.ropes.show(false); };
  const plankGo = (st, sl, down, quick, at) => { heard('board', at ?? { x: sl.xm, y: 2, z: sl.line.z }); return tween(st, .45, k => plankAt(sl, down ? 1 - slow(k) : sink(k), down || k < 1), quick); };

  /* ---------- The crane ---------- */
  const LEVER = { x: 31.9, z: -15.9, face: 175 * DEG, t: 0, held: false };
  const REACH = 24.6, BENCH = -3.1, HEAP = { x: 27.55, z: -5.6, w: 2.5, d: 3.5, y: BENCH + 2.5 }, PARK = { th: -12 * DEG, r: 12.5, y: 7.6 };
  const OLD = { r: Math.hypot(MAST.x - mid(2), MAST.z), rest: -50 * DEG, over: Math.atan2(-MAST.z, MAST.x - mid(2)), high: 4.7 };
  const polar = (x, z) => ({ th: Math.atan2(z - MAST.z, MAST.x - x), r: Math.hypot(MAST.x - x, z - MAST.z) }), spot = (th, r) => ({ x: MAST.x - Math.cos(th) * r, z: MAST.z + Math.sin(th) * r });
  Object.assign(HEAP, polar(HEAP.x, HEAP.z)); const cr = { ...PARK, sway: 0, load: null }, old = { th: OLD.rest, y: OLD.high, stone: null, x: 0, z: 0, twist: 0, wind: 1, tick: 0 }, seat = { x: 0, y: 0, z: 0, yaw: Math.PI };
  let held = false, opened = false;
  /* what stands still of it: a foot of stone, the mast, two legs of timber behind it, the heap. The timber gives way before the lens, as poles do */
  put([P(bar(-.95, .95, 0, .7, -.95, .95, 'y'), '#ffffff', true, 'block')], MAST.x, 0, MAST.z);
  thinly([P(bar(-.24, .24, .7, MAST.top + .2, -.24, .24, 'y'), WOOD[1]), P(bar(-.34, .34, MAST.arm - .5, MAST.arm + .28, -.34, .34), IRON[0], false), P(bar(-.34, .34, MAST.top - .5, MAST.top + .22, -.34, .34), IRON[0], false)], MAST.x, 0, MAST.z);
  solids.push(box(MAST.x - .95, MAST.x + .95, MAST.z - .95, MAST.z + .95, 0, 3, kit.hide)); shade.box(MAST.x - .95, MAST.x + .95, MAST.z - .95, MAST.z + .95, 0, .7).box(MAST.x - .24, MAST.x + .24, MAST.z - .24, MAST.z + .24, 0, MAST.top);
  for (const [x, z] of [[37.8, -3.35], [31.9, -9.2]]) { thinly([P(strut([MAST.x, 9.4, MAST.z], [x, .5, z], .28), WOOD[0])], 0, 0, 0); put([P(bar(x - .5, x + .5, 0, .62, z - .5, z + .5, 'y'), '#f6dfd2', true, 'block')]); solids.push(box(x - .5, x + .5, z - .5, z + .5, 0, 1.4, kit.hide)); shade.box(x - .5, x + .5, z - .5, z + .5, 0, .62).beam([MAST.x, 9.4, MAST.z], [x, .5, z], .28); }
  { /* the heap: three courses of long blanks and the one that is next */
    const parts = [], bw = HEAP.w / 2 - .04, lies = (x, y, turn, tint) => parts.push(P(placed(bar(-bw / 2, bw / 2, 0, .6, -HEAP.d / 2, HEAP.d / 2, 'y'), pose(x, y, 0, turn)), tint, true, 'block'));
    for (let r = 0; r < 3; r++) for (const s of [-1, 1]) lies(s * (bw / 2 + .04) + (r % 2 ? .05 : -.04), r * .63, s * (r - 1) * .025, ['#ffffff', '#fbe6dc', '#f3e8ef'][(r * 2 + (s > 0)) % 3]); lies(.06, 1.89, .06, '#ffffff');
    put(parts, HEAP.x, BENCH, HEAP.z);
    /* the bench of rock they lie on: what the quarry left standing against the wall of the ravine, north of the bridge */
    const r = [HEAP.x - HEAP.w / 2 - .35, BANK + .02, HEAP.z - HEAP.d / 2 - .4, HEAP.z + HEAP.d / 2 + .3]; b.add(block(r[0], r[1], SEA - 1.4, BENCH, r[2], r[3], { size: 3, skip: 'yYX' }), mat.sawn, { tint: '#e9d9e6' }); b.add(block(r[0], r[1], BENCH - .02, BENCH, r[2], r[3], { size: 2, skip: 'yxXzZ' }), mat.cut, { tint: '#dccbd6' });
    solids.push(box(r[0], BANK, r[2], r[3], SEA - 1.4, BENCH)); }
  /* the arm that turns: a beam with its king post and rods, the stone that balances it, the wheel at its end. And the old arm below it: a gibbet with a brace */
  const wheelZ = (r, wide = .12) => placed(loft([[-wide / 2, r], [wide / 2, r]], 8), pose(0, 0, 0, 0, 1, Math.PI / 2));
  const jib = thing([P(bar(-REACH, 6.8, -.26, .26, -.17, .17), WOOD[1]), P(bar(-REACH + .3, -1.6, -.33, -.26, -.07, .07), IRON[0], false), P(bar(-.2, .2, .26, 3.9, -.2, .2), WOOD[1]),
    P(strut([0, 3.8, 0], [-REACH + .5, .3, 0], .07), IRON[0], false), P(strut([0, 3.8, 0], [-REACH * .5, .3, 0], .07), IRON[0], false), P(strut([0, 3.8, 0], [6.5, .3, 0], .07), IRON[0], false),
    P(bar(4.5, 6.3, -2.5, -.9, -.85, .85), '#f3d2c2', true, 'block'), P(bar(4.75, 4.85, -.95, -.2, -.05, .05), IRON[0], false), P(bar(5.95, 6.05, -.95, -.2, -.05, .05), IRON[0], false), P(placed(wheelZ(.34), pose(-REACH + .15, 0, 0)), IRON[1], false)], MAST.x, MAST.top + .5, MAST.z, 0, group, false);
  const arm = thing([P(bar(-OLD.r - .35, .3, -.2, .2, -.15, .15), WOOD[0]), P(strut([-.25, -3.6, 0], [-5.4, -.1, 0], .22), WOOD[0]), P(placed(wheelZ(.3), pose(-OLD.r, -.1, 0)), IRON[1], false), P(bar(-OLD.r - .1, -OLD.r + .1, -.4, .32, -.2, -.14), IRON[0], false), P(bar(-OLD.r - .1, -OLD.r + .1, -.4, .32, .14, .2), IRON[0], false)], MAST.x, MAST.arm, MAST.z, 0, group, false);
  /* the winch at the foot of the mast: its wheel turns whenever a chain runs. The lever pulls it by a rod that lies on the ground, as at the points of a railway */
  put([...[-.56, .5].map(x => P(bar(x, x + .1, .7, 1.62, -.16, .16, 'y'), WOOD[0])), P(strut([0, 1.7, .1], [0, MAST.top + .3, .28], .05), IRON[0], false)], MAST.x, 0, MAST.z - .62);
  const winch = thing([P(placed(loft([[-.44, .24], [.44, .24]], 8), pose(0, 0, 0, 0, 1, 0, Math.PI / 2)), WOOD[2]), P(placed(loft([[-.05, .62], [.05, .62]], 8), pose(.7, 0, 0, 0, 1, 0, Math.PI / 2)), IRON[1]), P(bar(.74, 1, .36, .44, -.04, .04), IRON[0], false)], MAST.x, 1.42, MAST.z - .62, 0, group, false);
  { const a = [LEVER.x + .1, .03, LEVER.z + .3], c = [MAST.x - .3, .03, MAST.z - .9]; b.add(strut(a, c, .07), mat.plain, { tint: IRON[0], small: true }); }
  /* what runs and hangs: the carriage, the two chains, the two hooks */
  const rig = { cart: LP.part(108), chain: LP.part(24), hook: LP.part(144), chain2: LP.part(24), hook2: LP.part(144) }, link = bar(-.035, .035, 0, 1, -.035, .035, 'yY');
  rig.cart.fill([{ s: bar(-.42, .42, -.5, -.22, -.3, .3), tint: IRON[1] }, { s: bar(-.3, .3, -.22, .05, -.24, -.18), tint: IRON[0] }, { s: bar(-.3, .3, -.22, .05, .18, .24), tint: IRON[0] }]);
  const claw = [{ s: bar(-.16, .16, .12, .46, -.16, .16), tint: C.yellow }, { s: bar(-.05, .05, 0, .14, -.9, .9), tint: IRON[0] }, { s: bar(-.05, .05, -.22, 0, -.9, -.8), tint: IRON[0] }, { s: bar(-.05, .05, -.22, 0, .8, .9), tint: IRON[0] }];
  rig.chain.fill([{ s: link, tint: IRON[0] }]); rig.chain2.fill([{ s: link, tint: C.rustDark }]); rig.hook.fill(claw); rig.hook2.fill(claw.map((p, i) => i ? p : { ...p, tint: C.rust }));
  const rope = (part, a, c) => { const d = v3.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]), l = d.length(); part.move(new THREE.Matrix4().compose(new THREE.Vector3(...a), q.setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, l, 1))); };
  /** Everything of the crane, where its numbers say. A stone on a hook hangs with its top at the hook. */
  const showCrane = () => {
    jib.rotation.y = cr.th; arm.rotation.y = old.th; winch.rotation.x = cr.y * 1.6 + cr.r + cr.th * 5 + old.y * 1.6 + old.th * 5;
    const t = spot(cr.th, cr.r), h = spot(cr.th, cr.r + cr.sway), y0 = MAST.top + .5;
    rig.cart.move(new THREE.Matrix4().compose(v3.set(t.x, y0, t.z), q.setFromAxisAngle(UP, cr.th), one)); rope(rig.chain, [t.x, y0 - .5, t.z], [h.x, cr.y + .4, h.z]); rig.hook.move(new THREE.Matrix4().makeTranslation(h.x, cr.y, h.z));
    if (cr.load) { const st = cr.load; st.at.set(h.x, cr.y - (st.cut.max - st.home.y), h.z); st.turn.set(0, 0, 0); pose1(st); }
    showOld();
  };
  /** The old arm with its hook, and the stone on it with whoever sits there: they swing a little in the wind. */
  const showOld = () => {
    const o = spot(old.th, OLD.r), x = o.x + old.x * old.wind, z = o.z + old.z * old.wind, a = old.twist * old.wind; rope(rig.chain2, [o.x, MAST.arm - .35, o.z], [x, old.y + .4, z]); rig.hook2.move(new THREE.Matrix4().makeRotationY(a).setPosition(x, old.y, z));
    if (old.stone) { const st = old.stone, dx = W / 4, dz = .4 - HALF; st.at.set(x, old.y - (st.cut.max - st.home.y), z); st.turn.set(0, a, 0); pose1(st); Object.assign(seat, { x: x + dx * Math.cos(a) + dz * Math.sin(a), y: old.y - (st.cut.max - st.cut.lo), z: z - dx * Math.sin(a) + dz * Math.cos(a), yaw: Math.PI + a }); }
  };
  /** The hook that works goes there: the arm turns, the carriage runs, the chain runs, all at once. The load swings behind. */
  const reach = (to, secs, quick, curve = ease) => { const from = { th: cr.th, r: cr.r, y: cr.y }, far = Math.abs((to.th ?? cr.th) - cr.th) * Math.max(cr.r, to.r ?? cr.r) + Math.abs((to.r ?? cr.r) - cr.r); if (far > 1.5) heard('crane', { x: MAST.x, y: MAST.top, z: MAST.z }); return tween(work, secs, k => { const e = curve(k); cr.th = from.th + ((to.th ?? from.th) - from.th) * e; cr.r = from.r + ((to.r ?? from.r) - from.r) * e; cr.y = from.y + ((to.y ?? from.y) - from.y) * e; cr.sway = cr.load ? -Math.min(.4, far * .03) * Math.sin(Math.PI * k) * Math.sign((to.r ?? from.r) - from.r || 1) : 0; showCrane(); }, quick); };
  /** One stone from the heap to where it belongs: it is drawn up out of the heap, swings in under the arm, hangs a moment, comes down, dust. 1.2 s. */
  async function fetch(st, me, quick) {
    const to = polar(st.home.x, st.home.z), tall = st.cut.max - st.cut.min, carry = Math.max(2.9, ...heaped.map(h => h.home.y + 1.4)) + tall;
    await reach({ th: HEAP.th, r: HEAP.r, y: HEAP.y + .3 }, .34, quick); if (me !== work.turn) return;
    cr.load = st; st.seen = true; const p = spot(cr.th, cr.r); dustAt(p.x, HEAP.y, p.z, .5, 5); heard('pick', { x: p.x, y: HEAP.y, z: p.z });
    await reach({ y: carry }, .14, quick, slow); if (me !== work.turn) return;
    await reach({ th: to.th, r: to.r }, .38, quick); if (me !== work.turn) return;
    await tween(work, .1, k => { cr.sway = .16 * (1 - k) * Math.cos(k * 5); showCrane(); }, quick); if (me !== work.turn) return;
    await reach({ y: st.cut.max }, .22, quick, sink); if (me !== work.turn) return;
    cr.load = null; home(st); dustAt(st.home.x, st.cut.lo, 0, .5); heard('stone', { x: st.home.x, y: st.cut.lo, z: 0 });
  }
  /** And back: the hook comes, takes it off, and it goes into the heap. */
  async function unfetch(st, me, quick) {
    const at = polar(st.home.x, st.home.z), tall = st.cut.max - st.cut.min;
    await reach({ th: at.th, r: at.r, y: st.cut.max }, .16, quick); if (me !== work.turn) return;
    cr.load = st; await reach({ y: 2.9 + tall }, .07, quick, slow); if (me !== work.turn) return;
    await reach({ th: HEAP.th, r: HEAP.r }, .16, quick); if (me !== work.turn) return;
    await reach({ y: HEAP.y + .3 }, .07, quick, sink); if (me !== work.turn) return;
    cr.load = null; free(st); const p = spot(cr.th, cr.r); dustAt(p.x, HEAP.y, p.z, .5, 4); heard('stone', { x: p.x, y: HEAP.y, z: p.z });
  }

  /** What one sees, as the state has it: every stone at home, every board hung, the hooks at rest. */
  const snap = () => {
    for (const st of slots) if (st.used) { if (st === old.stone) continue; if (stand.includes(st) || heaped.includes(st)) home(st); else free(st); }
    for (const sl of plankSlots) if (sl.used && sl.line === LINE) { if (boards.includes(sl)) plankAt(sl); else unhang(sl); }
    if (!held && old.stone) { free(old.stone); old.stone = null; }
    Object.assign(cr, PARK, { sway: 0, load: null }); Object.assign(old, { y: OLD.high, th: OLD.rest, wind: 1 }); showCrane();
  };
  const hookStone = () => { if (old.stone) return; const st = cutFor('a', 1, ARCH[0], 2 * RISE, mid(2)); if (st) { st.seen = true; old.stone = st; } };

  /* ---------- room.bridge ---------- */
  const bridge = {
    get word() { return stand.map(st => st?.letter ?? '').join(''); },
    get boards() { return boards.map(({ sign, from, to }) => ({ sign, space: [from, to] })); },
    put(form, { over } = {}) {
      begin(work, () => {});
      for (let p = 0; p < PLACES; p++) free(takeStone(p)); for (const st of heaped.splice(0)) free(st); for (const sl of boards.splice(0)) unhang(sl);
      const parts = String(form ?? '').split(/([A-Z])/), end = over === 'both' || /c/.test(form) || form.replace(/[A-Z]/g, '').length > 9 ? 12 : 8, near = p => p < 9 ? Math.min(p, 8 - p) : Math.min(p - 9, 12 - p), caps = parts.filter(t => /[A-Z]/.test(t)).length, as = (parts[0].match(/a/g) ?? []).length, lay = [];
      if (!caps) { const all = parts[0], n = all.length >= end + 1 ? all.length : Math.ceil(all.length / 2); [...all].forEach((l, i) => lay.push([l, i < n ? i : end - (all.length - 1 - i)])); }
      else parts.forEach((t, i) => { if (i % 2) return; const first = i === 0, final = i === parts.length - 1; [...t].forEach((l, k) => lay.push([l, first ? k : final ? end - (t.length - 1 - k) : k < as ? 8 - (Math.min(as, t.length) - 1 - k) : 9 + k - as])); });
      /* from both ends towards the middle, so that each finds its neighbour */
      for (const [l, p] of lay.filter(([, p]) => p >= 0 && p < PLACES).sort((a, c) => near(a[1]) - near(c[1]))) if (!stand[p] && 'abcd'.includes(l)) setStone(l, p);
      let cap = 0; parts.forEach((t, i) => { if (!(i % 2)) return; cap++; const lo = cap === 1 ? 0 : 9, hi = cap === caps ? end : 8; let from = lo, to = hi + 1; while (from <= hi && stand[from]) from++; while (to > from && stand[to - 1]) to--; const sl = hang(LINE, t, from, to); if (sl) boards.push(sl); });
      snap(); return bridge;
    },
    async clear({ fast, over = 'one' } = {}) {
      const quick = quickly(fast), me = begin(work, snap), going = [], up = boards.splice(0), end = over === 'both' ? PLACES : 9;
      for (let p = 0; p < PLACES; p++) { const st = takeStone(p); if (st) going.push(st); } going.push(...heaped.splice(0));
      const sl = hang(LINE, 'S', 0, end); if (sl) boards.push(sl);
      await Promise.all(up.map(s => plankGo(work, s, false, quick))); if (me !== work.turn) return; up.forEach(unhang);
      /* from the middle outwards, as nobody would build it */
      for (const st of going.sort((a, c) => Math.abs(a.home.x - 19.5) - Math.abs(c.home.x - 19.5) || c.home.y - a.home.y)) { await unfetch(st, me, quick); if (me !== work.turn) return; }
      if (going.length) { await reach(PARK, .3, quick); if (me !== work.turn) return; }
      if (sl) await plankGo(work, sl, true, quick);
    },
    async step({ sign, space = [0, 9], lay = [], boards: next = [] } = {}, { fast, spare } = {}) {
      const quick = quickly(fast), me = begin(work, snap), up = boards.filter(s => s.sign === sign && s.from === space[0] && s.to === space[1]).slice(0, 1), set = [], down = [];
      if (!up.length && sign) { const any = boards.find(s => s.sign === sign); if (any) up.push(any); }
      for (const s of up) boards.splice(boards.indexOf(s), 1);
      for (const { letter, place } of lay) {
        if (!'abcd'.includes(letter)) continue; const p = Number.isInteger(place) && place >= 0 && place < PLACES ? place : clamp(Math.floor((space[0] + space[1]) / 2), 0, PLACES - 1);
        if (spare && p === 2 && letter === 'a' && old.stone && !stand[2]) continue; const st = stand[p] ? heapStone(letter, p) : setStone(letter, p); if (st) set.push(st);
      }
      for (const { sign: s, space: [from, to] } of next) { const sl = hang(LINE, s, from, to); if (sl) { boards.push(sl); down.push(sl); } }
      await Promise.all(up.map(s => plankGo(work, s, false, quick))); if (me !== work.turn) return; up.forEach(unhang);
      for (const st of set) { await fetch(st, me, quick); if (me !== work.turn) return; }
      if (set.length) { await reach({ y: Math.max(cr.y, 6.4) }, .12, quick, slow); if (me !== work.turn) return; }
      await Promise.all(down.map(s => plankGo(work, s, true, quick)));
    },
    async fall({ how = 'stands', places } = {}, { fast } = {}) {
      const quick = quickly(fast), me = begin(work, snap), list = (places ?? (how === 'pile' ? [] : stand.map((_, p) => p))).map(p => stand[p]).filter(Boolean), pile = how === 'pile' ? heaped.splice(0) : [];
      if (how === 'gap' || how === 'stands' || !(list.length + pile.length)) { if (how === 'gap') for (let p = 1; p < PLACES; p++) if (!stand[p] !== !stand[p - 1] && archOf(p) === archOf(p - 1)) dustAt(east(p), .2, 0, .2, 4); return wait(work, .5, quick); }
      const g = 13, wet = new Set(), drop = (st, t, vx = 0, vz = 0, spin = [0, 0]) => { const y = st.y0 - g * t * t / 2; st.at.set(st.x0 + vx * t, y, st.z0 + vz * t); st.turn.set(st.r0[0] + spin[0] * t, st.r0[1], st.r0[2] + spin[1] * t); if (y < SEA + .3 && !wet.has(st)) { wet.add(st); splashAt(st.at.x, st.at.z); } st.seen = y > SEA - 1.6; pose1(st); };
      const mark = st => { st.x0 = st.at.x; st.y0 = st.at.y; st.z0 = st.at.z; st.r0 = [st.turn.x, st.turn.y, st.turn.z]; }, keeps = p => stand[p] && !list.includes(stand[p]), free1 = st => st.place > 8 ? (keeps(st.place + 1) || st.place === 12 ? 1 : -1) : keeps(st.place - 1) || st.place === 0 ? -1 : keeps(st.place + 1) || st.place === 8 ? 1 : st.place < 4.5 ? -1 : 1, ways = new Map(list.map(st => [st, free1(st)]));
      for (const st of list) takeStone(st.place);
      /* about a point of the picture x–y: a stone turned by `a` round (px, py) */
      const about = (st, px, py, a) => { const dx = st.home.x - px, dy = st.home.y - py; st.at.set(px + dx * Math.cos(a) - dy * Math.sin(a), py + dx * Math.sin(a) + dy * Math.cos(a), 0); st.turn.set(0, 0, a); pose1(st); };
      const t1 = Math.sqrt(2 * 7 / g) + .1;
      if (how === 'drop' || how === 'turned') {
        /* each by itself, one after the other, from the one that stands furthest out: its free end sinks, and then all of it */
        const ends = st => { const A = archOf(st.place); return Math.min(st.place - A.first, last(A) - st.place); };
        list.sort((a, c) => ends(c) - ends(a));
        await Promise.all(list.map((st, i) => (async () => {
          await wait(work, i * .3, quick); if (me !== work.turn) return;
          const way = how === 'turned' ? st.cut.dir || ways.get(st) : ways.get(st), px = st.home.x - way * W / 2, py = how === 'turned' ? st.cut.hi : st.cut.min; heard('slide', { x: st.home.x, y: st.home.y, z: 0 });
          await tween(work, how === 'turned' ? .3 : .42, k => about(st, px, py, -way * sink(k) * (how === 'turned' ? .5 : .42)), quick); if (me !== work.turn) return;
          mark(st); await tween(work, t1, k => drop(st, k * t1, way * 1.1, 0, [0, -way * 1.6]), quick);
        })()));
      } else if (how === 'lean') {
        /* as one piece, slowly, round the foot of the side that has more: the other side sinks. And then it goes */
        const xs = list.map(st => st.home.x), x0 = Math.min(...xs), x1 = Math.max(...xs), mass = list.reduce((s, st) => s + st.home.x - (x0 + x1) / 2, 0), way = mass > 0 ? -1 : 1, px = way < 0 ? x1 + W / 2 : x0 - W / 2, py = Math.min(...list.map(st => st.cut.min));
        heard('creak', { x: (x0 + x1) / 2, y: 0, z: 0 });
        await tween(work, 1.5, k => { for (const st of list) about(st, px, py, -way * .1 * k * k); }, quick); if (me !== work.turn) return;
        list.forEach(mark); heard('slide', { x: (x0 + x1) / 2, y: 0, z: 0 });
        await tween(work, t1 + .3, k => list.forEach((st, i) => { const t = Math.max(0, k * (t1 + .3) - Math.abs(st.home.x - (way < 0 ? x0 : x1)) * .03); drop(st, t, way * .5, (i % 2 - .5) * .8, [(i % 3 - 1) * .5, -way * (.5 + i % 2)]); }), quick);
      } else if (how === 'air') {
        /* it hangs there for a moment, as in the old cartoons, sags at the end that nobody holds, and is gone in one piece */
        const xs = list.map(st => st.home.x), x0 = Math.min(...xs) - W / 2, x1 = Math.max(...xs) + W / 2, way = keeps(Math.max(...list.map(st => st.place)) + 1) || x0 < PIER[1] + .1 && x0 > PIER[1] - .1 || x0 < FAR + .1 ? -1 : 1, px = way > 0 ? x1 : x0;
        heard('creak', { x: (x0 + x1) / 2, y: 0, z: 0 });
        await tween(work, .7, k => { for (const st of list) about(st, px, 0, way * (.05 * sink(k) + .012 * Math.sin(k * TAU * 2.5))); }, quick); if (me !== work.turn) return;
        list.forEach(mark); heard('slide', { x: (x0 + x1) / 2, y: 0, z: 0 });
        await tween(work, t1, k => list.forEach(st => drop(st, k * t1, 0, 0, [0, way * .16])), quick);
      } else {
        /* the heap lets go: one to the north, one to the south, from the top down, and what stood under it goes with it */
        const all = [...pile.reverse(), ...list]; all.forEach(mark); heard('rumble', { x: all[0].home.x, y: 2, z: 0 });
        await tween(work, t1 + .9, k => all.forEach((st, i) => { const t = Math.max(0, k * (t1 + .9) - i * .07), s = i % 2 ? 1 : -1, out = Math.min(1, t / .5); st.at.set(st.x0, st.y0, st.z0 + s * 2.6 * out * out); st.turn.set(s * .9 * out * out, st.r0[1], st.r0[2]); if (t > .5) { const u = t - .5, y = st.y0 - g * u * u / 2; st.at.set(st.x0, y, st.z0 + s * (2.6 + 3.2 * u)); st.turn.x = s * (.9 + 2 * u); if (y < SEA + .3 && !wet.has(st)) { wet.add(st); splashAt(st.at.x, st.at.z); } st.seen = y > SEA - 1.6; } pose1(st); }), quick);
      }
      if (me !== work.turn) return; for (const st of [...list, ...pile]) free(st);
    },
    light(place, on) { const st = stand[place]; if (st && st.lit !== !!on) { st.lit = !!on; st.body.fill([{ s: st.cut.s, ...shine(st.letter, st.lit) }]); st.marks.fill(carve(st.cut, st.letter, st.lit)); pose1(st); } return bridge; },
    under(x) { for (let p = 0; p < PLACES; p++) if (stand[p] && x <= east(p) && x > east(p) - W) return p; return null; },
    at(place) { const st = stand[place]; return { x: mid(place), y: st ? (st.cut.lo + st.cut.hi) / 2 : 0, z: 0 }; },
    height(x) { if (x >= BANK || x <= FAR || (x >= PIER[0] && x <= PIER[1])) return 0; const p = x > PIER[1] ? Math.min(8, Math.floor((BANK - x) / W)) : 9 + Math.min(3, Math.floor((PIER[0] - x) / W)), st = stand[p]; return st ? (mid(p) - x) * (st.cut.dir < 0 ? -1 : 1) < 0 ? st.cut.lo : st.cut.hi : null; },
    open(yes) { opened = !!yes; for (const m of mouths) solid(m, !opened); return bridge; }
  };

  /* ---------- room.crane ---------- */
  thing([...T.leverStand(), P(bar(-.5, .5, -.02, .05, -.5, .5, 'y'), '#f6dfd2', false, 'cut')], LEVER.x, 0, LEVER.z, LEVER.face, group, false); LEVER.arm = thing(T.leverArm(), LEVER.x, .84, LEVER.z, LEVER.face, group, false); LEVER.arm.rotation.z = -.55;
  solids.push(circle(LEVER.x, LEVER.z, .32, 0, 1, kit.hide));
  const crane = {
    seat, view: { from: { x: 16, y: 6, z: -17 }, at: { x: 26, y: 2.6, z: -2 }, across: 19 },
    hold(yes) { begin(work, () => {}); if (stand[2]?.his && yes) free(takeStone(2)); if (yes) hookStone(); else if (old.stone) { free(old.stone); old.stone = null; } held = !!yes; snap(); return crane; },
    async dip({ fast } = {}) {
      const quick = quickly(fast), me = begin(work, snap), st = old.stone, there = stand[2]; if (!st) return;
      /* the old arm swings over the opening and lets him down to where a third a would lie. Nothing holds it, or one lies there already */
      const low = there ? there.cut.max + st.cut.max - st.cut.min + .3 : 3 * RISE - .3, from = { th: old.th, y: old.y }, o = spot(OLD.over, OLD.r), part = (k, a, b) => ease(clamp((k - a) / (b - a), 0, 1));
      heard('crane', { x: MAST.x, y: MAST.arm, z: MAST.z });
      await tween(work, 2, k => { old.th = from.th + (OLD.over - from.th) * part(k, 0, .72); old.y = from.y + (low + .9 - from.y) * part(k, .5, 1); showCrane(); }, quick); if (me !== work.turn) return;
      heard('chain', { x: o.x, y: 3, z: o.z });
      await tween(work, .5, k => { old.y = low + .9 * (1 - slow(k)); showCrane(); }, quick); if (me !== work.turn) return;
      heard('empty', { x: o.x, y: 1.5, z: o.z });
      await tween(work, .9, k => { old.y = low + .2 * Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k); old.th = OLD.over + .02 * Math.sin(k * TAU * 1.5) * (1 - k); showCrane(); }, quick); if (me !== work.turn) return;
      heard('chain', { x: o.x, y: 3, z: o.z });
      await tween(work, 2, k => { old.y = low + (OLD.high - low) * part(k, 0, .6); old.th = OLD.over + (OLD.rest - OLD.over) * part(k, .3, 1); showCrane(); }, quick);
    },
    async down({ fast } = {}) {
      const quick = quickly(fast), me = begin(work, snap), st = old.stone, there = stand[2]; if (!st) return;
      /* in the state he is down at once: the stone is the third a */
      if (there) takeStone(2); old.stone = null; held = false; free(st); const mine = setStone('a', 2); if (!mine) return; mine.his = true; mine.seen = false; pose1(mine);
      /* and what one sees: the other hook clears the place, the old arm turns over it and lets the stone down */
      const ghost = cutFor('a', 1, ARCH[0], mine.cut.e, mid(2)); if (!ghost) { home(mine); return; } ghost.seen = true; old.stone = ghost; showCrane();
      const done = () => { free(ghost); if (old.stone === ghost) old.stone = null; };
      if (there) { there.seen = true; pose1(there); await unfetch(there, me, quick); if (me !== work.turn) return done(); await reach(PARK, .3, quick); if (me !== work.turn) return done(); }
      heard('crane', { x: MAST.x, y: MAST.arm, z: MAST.z });
      const high = mine.cut.max + 1.6;
      await tween(work, 1.7, k => { old.th = OLD.rest + (OLD.over - OLD.rest) * ease(k); old.y = OLD.high + (high - OLD.high) * ease(k); showCrane(); }, quick); if (me !== work.turn) return done();
      await wait(work, .25, quick); if (me !== work.turn) return done();
      heard('chain', { x: mid(2), y: 4, z: 0 });
      await tween(work, 1.1, k => { old.wind = 1 - ease(k); old.y = high + (mine.cut.max - high) * (k < .75 ? ease(k / .75) * .9 : .9 + .1 * sink((k - .75) / .25)); showCrane(); }, quick); if (me !== work.turn) return done();
      done(); home(mine); dustAt(mid(2), mine.cut.lo, 0, .5, 12); heard('stone', { x: mid(2), y: mine.cut.lo, z: 0 });
      await tween(work, .6, k => { old.y = mine.cut.max + (OLD.high - mine.cut.max) * ease(k); showCrane(); }, quick); if (me !== work.turn) return;
      tween(work, 2.4, k => { old.th = OLD.over + (OLD.rest - OLD.over) * ease(k); showCrane(); }, quick);   /* he can get off already: the empty arm goes home by itself */
    },
    lever(pulled) { if (pulled === undefined) { LEVER.held = false; LEVER.t = 1e-6; } else { LEVER.held = !!pulled; LEVER.t = LEVER.held ? Math.max(LEVER.t, 1e-6) : LEVER.t; } heard('lever', { x: LEVER.x, y: 1.2, z: LEVER.z }); return crane; }
  };

  /* ---------- What stands still of the bridge: the pier, the two heads, the line of the boards, and what is left of the footbridge ---------- */
  const prow = (x0, x1, z0, z1, y0, y1) => shape(tri => { const xm = (x0 + x1) / 2, s = Math.sign(z1 - z0); quad(tri, [[x0, y0, z0], [xm, y0, z1], [xm, y1, z1], [x0, y1, z0]], [-1, 0, s], [[0, 0], [1, 0], [1, 1], [0, 1]]); quad(tri, [[xm, y0, z1], [x1, y0, z0], [x1, y1, z0], [xm, y1, z1]], [1, 0, s]); quad(tri, [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -s]); tri(...(s > 0 ? [[x0, y1, z0, 0, 0], [xm, y1, z1, .5, 1], [x1, y1, z0, 1, 0]] : [[x0, y1, z0, 0, 0], [x1, y1, z0, 1, 0], [xm, y1, z1, .5, 1]])); }, { flat: true });
  { const [x0, x1] = PIER, low = SEA - 1.4, A1 = ARCH[0], A2 = ARCH[1], bz = HALF + .3;
    b.add(block(x0, x1, low, -.16, -bz, bz, { size: 2, skip: 'yY' }), mat.wall); b.add(block(x0 - .12, x1 + .12, -.16, 0, -bz - .12, bz + .12, { size: 2, skip: 'y' }), mat.cut, { tint: '#f3e3d6', line: true });
    b.add(block(x1, x1 + .5, low, A1.spring, -bz, bz, { size: 2, skip: 'yx' }), mat.wall, { tint: '#f1dccb' }); b.add(block(x0 - .5, x0, low, A2.spring, -bz, bz, { size: 2, skip: 'yX' }), mat.wall, { tint: '#f1dccb' });
    for (const s of [-1, 1]) { b.add(prow(x0 - .5, x1 + .5, s * bz, s * (bz + 1.9), low, -1.5), mat.wall, { tint: '#ecd6c8', line: true }); b.add(prow(x0 - .1, x1 + .1, s * bz, s * (bz + 1.1), -1.5, -.9), mat.cut, { tint: '#e2cdbf' }); }
    solids.push(box(x0, x1, -HALF, HALF, low, 0), box(x0 - .5, x1 + .5, -bz, bz, low, A1.spring));
    for (const x of [x0 + .5, x0 + 1.375, x1 - .5]) for (const z of [-bz, bz]) b.add(block(x - .18, x + .18, 0, KERB.tall, z - KERB.wide / 2, z + KERB.wide / 2, { size: 0, skip: 'y' }), mat.block, { line: true, small: true });
    /* its two shoulders, each with the b of the stones that rest on it, on the north face over the cutwater */
    LS.part(24).fill([x1 - .5, x0 + .5].flatMap(x => [{ s: glyph('b', [x - .024, -.544, -bz - .008], [-1, 0, 0], [0, 1, 0], .5, .58, [0, 0, -1]), tint: CARVED, lit: 0 }, { s: glyph('b', [x, -.52, -bz - .016], [-1, 0, 0], [0, 1, 0], .5, .58, [0, 0, -1]), tint: CHALK, lit: 0 }])); }
  /* the two heads: low wings of cut stone beside the springer (they leave the letter of the first stone free), the ledge it stands on, a sill across the road with the letter of this bank */
  { const head = (x, s, A, letter) => { const w0 = Math.min(x, x + s * .6), w1 = Math.max(x, x + s * .6);
      for (const zs of [-1, 1]) { b.add(block(w0, w1, SEA - 1.4, A.spring + .75, zs > 0 ? HALF + .04 : -HALF - .94, zs > 0 ? HALF + .94 : -HALF - .04, { size: 2, skip: 'y' }), mat.wall, { tint: '#f1dccb', line: true }); }
      b.add(block(w0, w1, A.spring - .7, A.spring, -HALF - .04, HALF + .04, { size: 2, skip: 'y' }), mat.cut, { tint: '#e6d2c4' });
      const sx = x - s * .62; b.add(block(Math.min(x, x - s * 1.24), Math.max(x, x - s * 1.24), -.2, .022, -HALF - .9, HALF + .9, { size: 2, skip: 'y' }), mat.cut, { tint: '#f3e3d6' });
      const mk = LS.part(12); mk.fill([{ s: glyph(letter, [sx + .02, .03, -.02], [0, 0, -1], [-1, 0, 0], .78, .9, [0, 1, 0]), tint: LIP, lit: 0 }, { s: glyph(letter, [sx, .038, 0], [0, 0, -1], [-1, 0, 0], .78, .9, [0, 1, 0]), tint: CARVED, lit: 0 }]); };
    head(BANK, -1, ARCH[0], 'a'); head(FAR, 1, ARCH[1], 'c'); }
  { const { x, z, top } = YONDER; put([P(bar(-.34, .34, 0, .5, -.34, .34, 'y'), '#f6dfd2', true, 'block')], x, 0, z); thinly([P(bar(-.14, .14, .5, top, -.14, .14, 'y'), WOOD[0])], x, 0, z); solids.push(circle(x, z, .36, 0, 2.5, kit.hide)); shade.box(x - .14, x + .14, z - .14, z + .14, 0, top);
    const n = 6, at = i => { const px = MAST.x + (x - MAST.x) * i / n, o = LINE.over(px); return [px, o.y, o.z]; }; thinly([...Array.from({ length: n }, (_, i) => P(strut(at(i), at(i + 1), .05), C.rope, false)), P(strut([x, top - .3, z], [x - 4.4, .1, z - 1.6], .05), C.rope, false)], 0, 0, 0); }
  for (const [x, z, turn, tilt, long] of [[24.6, -3.4, .5, .08, 2.6], [22.9, 2.9, -.9, -.1, 2.2], [20.3, -2.7, 1.3, .12, 1.8], [18.9, 3.3, .2, .05, 2.4], [13.1, -2.6, -.4, -.09, 2], [26.4, 3.6, 1.9, .1, 1.5]]) b.add(block(-long / 2, long / 2, -.05, .05, -.17, .17, { size: 1 }), mat.plank, { at: pose(x, SEA + .04, z, turn, 1, 0, tilt), tint: '#cdb7a6', small: true, light: 'shade' });

  /* ---------- The ground of Δέσπω, in a frame of its own (x to the left of whoever stands before it, z away from him): a swept floor, on it a row of six on a bed of timber that has the steps of the
     arch, the plank on its line under a beam, two heaps. It is turned so that one looks over the stones and under the beam at the true bridge. Her bench and what she has carved stand beside it ---------- */
  const LAID = { x: 41, z: -9.2, turn: -45 * DEG }, GM = pose(LAID.x, 0, LAID.z, LAID.turn), ground3 = (x, z, y = 0) => { v3.set(x, y, z).applyMatrix4(GM); return { x: v3.x, y: v3.y, z: v3.z }; };
  const ROW = { x1: 2.7, w: .9, half: .5, rise: .3, n: 6 }, G = { stones: Array(6).fill(null), plank: null, a: 0, b: 0, took: 0 }, gEast = i => ROW.x1 - ROW.w * i, stage3 = i => Math.min(i, ROW.n - 1 - i);
  const GLINE = { z: -ROW.half - .22, low: .1, lift: .2, tall: .62, up: 2.2, east: gEast, w: ROW.w, m: GM, over: () => ({ y: 3, z: GLINE.z }) }, plankSound = sl => ground3(sl.xm, GLINE.z, 1);
  /* all her stones are alike: what makes the arch is the bed they lie on */
  const SMALL = Object.fromEntries([['a', 1], ['b', -1]].map(([l, dir]) => { const cut = { ...cutStone(ARCH[0], dir, .35, { w: ROW.w - .03, half: ROW.half, rise: ROW.rise, base: 0 }), w: ROW.w - .03, small: .62 }; return [l, { cut, marks: carve(cut, l, false) }]; }));
  const smallOne = (sl, letter) => { sl.letter = letter; sl.body.fill([{ s: SMALL[letter].cut.s, tint: STONE[letter] }]); sl.marks.fill(SMALL[letter].marks); return sl; };
  const gPose = sl => { const m = GM.clone().multiply(new THREE.Matrix4().compose(sl.at, q.setFromEuler(sl.turn), one)); sl.body.show(sl.used).move(m); sl.marks.show(sl.used).move(m); };
  const gSet = (letter, i) => { const sl = smallOne(gslots.find(s => !s.used), letter); Object.assign(sl, { used: true, home: new THREE.Vector3(gEast(i) - ROW.w / 2, stage3(i) * ROW.rise, 0) }); sl.at.copy(sl.home); sl.turn.set(0, 0, 0); G.stones[i] = sl; return sl; };
  /* a heap: four that stay, and on them the three that he or she takes, the highest first. Each [x, y, z, turn] */
  const LIE = [[0, 0, 0, .12], [1.05, 0, .16, -.2], [.12, 0, 1.12, -.35], [1.2, 0, 1.24, .25]], TOP = [[.42, .66, .1, -.12], [.72, .66, 1.12, .4], [.5, 1.32, .5, .2]], HEAPS = { a: [3.75, -1.1, 1], b: [-3.75, -1.1, -1] };
  const inHeap = (letter, [x, y, z, turn]) => { const [hx, hz, s] = HEAPS[letter]; return GM.clone().multiply(pose(hx + s * x, y, hz + z, s * turn)); };
  const heapTops = ['a', 'b'].flatMap((letter, i) => TOP.map((at, k) => { const sl = smallOne(tops[i * 3 + k], letter), m = inHeap(letter, at); sl.body.move(m); sl.marks.move(m); return { letter, k, show: yes => { sl.body.show(yes); sl.marks.show(yes); } }; }));
  const heapsNow = () => { for (const h of heapTops) h.show(h.k < 3 - (h.letter === 'a' ? Math.max(G.a, G.took) : G.b)); };
  const gSnap = () => { for (const sl of gslots) { if (sl.used && !G.stones.includes(sl)) sl.used = false; if (sl.used) { sl.at.copy(sl.home); sl.turn.set(0, 0, 0); } gPose(sl); } for (const sl of plankSlots) if (sl.used && sl.line === GLINE) { if (sl === G.plank) plankAt(sl); else unhang(sl); } heapsNow(); };
  const gPlank = () => (G.plank = hang(GLINE, 'S', G.a, ROW.n - G.b));
  const ground = {
    frame: { yaw: LAID.turn, pitch: .34, reach: 7.6, across: 9.6, about: { x: LAID.x, z: LAID.z, k: .7 } },
    put(n) { begin(yard, () => {}); G.stones.fill(null); for (const sl of gslots) sl.used = false; if (G.plank) unhang(G.plank); G.plank = null; G.a = G.b = G.took = clamp(n ?? 0, 0, 3);
      for (let i = 0; i < G.a; i++) { gSet('a', i); gSet('b', ROW.n - 1 - i); } if (n !== null && n !== undefined) gPlank(); gSnap(); return ground; },
    take(letter = 'a') { if (letter === 'a') { G.took = Math.min(3, Math.max(G.took, G.a + 1)); heapsNow(); } const { cut, marks } = SMALL[letter], g = thing([P(cut.s, STONE[letter], true, 'block')], 0, 0, 0, 0, group, false); group.remove(g);
      const geo = new THREE.BufferGeometry(), col = new THREE.Color(); geo.setAttribute('position', new THREE.Float32BufferAttribute(marks.flatMap(p => p.s.pos), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(marks.flatMap(p => p.s.uv), 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(marks.flatMap(p => { col.set(p.tint); return p.s.pos.map((_, i) => [col.r, col.g, col.b][i % 3]); }), 3));
      g.add(new THREE.Mesh(geo, signs)); g.name = `stone ${letter}`; return g; },
    async lay(letter, { fast } = {}) {
      const quick = quickly(fast), me = begin(yard, gSnap), up = G.plank, a = letter === 'a'; if (a ? G.a >= 3 : G.b >= 3) return;
      const sl = gSet(letter, a ? G.a : ROW.n - 1 - G.b); if (a) G.a++; else G.b++; G.plank = null; heapsNow();
      const down = G.a === G.b ? gPlank() : null; sl.used = false; gPose(sl); sl.used = true;
      if (up) { await plankGo(yard, up, false, quick, plankSound(up)); if (me !== yard.turn) return; unhang(up); }
      /* out of the hands of whoever stands before the row: a short way through the air, and down */
      await tween(yard, .45, k => { sl.at.set(sl.home.x, sl.home.y + .8 * (1 - sink(k)), -1.2 * (1 - ease(Math.min(1, k * 1.5)))); sl.turn.set(-.25 * (1 - k), 0, 0); gPose(sl); }, quick); if (me !== yard.turn) return;
      const at = ground3(sl.home.x, 0, sl.home.y); dustAt(at.x, at.y, at.z, .3, 6); heard('lay', at);
      if (down) await plankGo(yard, down, true, quick, plankSound(down));
    },
    async close({ fast } = {}) { const quick = quickly(fast), me = begin(yard, gSnap), up = G.plank; G.plank = null; if (!up) return; await plankGo(yard, up, false, quick, plankSound(up)); if (me !== yard.turn) return; unhang(up); }
  };
  { const { x1, w, half, rise } = ROW, turn = LAID.turn, there = { at: GM }, zl = GLINE.z, e = x1 + .42, slab3 = (x, z, wide, deep, y0, y1, more) => { const p = ground3(x, z); solids.push(turned(p.x, p.z, wide, deep, turn, y0, y1, more)); }, dark = (x, z, r, h) => { const p = ground3(x, z); shade.round(p.x, p.z, r, 0, h); };
    b.add(flatTop([-4, 4, -3.5, 1.5], .012, 3.2), mat.pale, { ...there, light: 'sun' }); b.add(flatTop([-4.16, 4.16, -3.66, 1.66], .006, 2), mat.cut, { ...there, tint: '#c9a9b6', light: 'sun' });
    /* the bed: two steps of sleepers under the four in the middle, and a sill of cut stone under all of it */
    b.add(block(-x1 - .1, x1 + .1, 0, .04, -half - .1, half + .1, { size: 2, skip: 'y' }), mat.cut, { ...there, tint: '#f6e6da' });
    for (const [k, n] of [[1, 2], [2, 1]]) b.add(block(-w * n, w * n, rise * (k - 1) + .02, rise * k, -half + .02, half - .02, { size: 1.5, skip: 'y' }), mat.plank, { ...there, tint: '#f3dcc6', line: true });
    thinly([P(bar(-e - .1, -e + .1, 0, 3.1, zl - .22, zl - .02, 'y'), WOOD[1]), P(bar(e - .1, e + .1, 0, 3.1, zl - .22, zl - .02, 'y'), WOOD[1]), P(bar(-e - .35, e + .35, 3.02, 3.22, zl - .16, zl + .06), WOOD[0]), P(strut([-e, 2.2, zl - .12], [-e + .85, 3.05, zl - .12], .1), WOOD[0], false), P(strut([e, 2.2, zl - .12], [e - .85, 3.05, zl - .12], .1), WOOD[0], false)], LAID.x, 0, LAID.z, turn);
    for (const s of [-1, 1]) { const p = ground3(s * e, zl - .12); solids.push(circle(p.x, p.z, .15, 0, 3, kit.hide)); shade.round(p.x, p.z, .14, 0, 3); } { const p = ground3(-e, zl), c = ground3(e, zl); shade.beam([p.x, 3.1, p.z], [c.x, 3.1, c.z], .22); }
    slab3(0, 0, x1 * 2 + .1, half * 2 + .1, 0, .7, { cam: false }); dark(0, 0, .95, .6); dark(1.6, 0, .8, .4); dark(-1.6, 0, .8, .4);
    const marks = []; for (const letter of ['a', 'b']) { const [hx, hz, s] = HEAPS[letter]; for (const at of LIE) { const m = inHeap(letter, at); b.add(SMALL[letter].cut.s, mat.block, { at: m, tint: STONE[letter], line: true }); for (const p of SMALL[letter].marks) marks.push({ ...p, s: placed(p.s, m) }); } slab3(hx + s * .6, hz + .6, 2.3, 2.3, 0, 1.1); dark(hx + s * .6, hz + .6, 1.1, 1); }
    LS.part(192).fill(marks);
    /* her bench under a roof, a stone in work on it, the chisels, and three milestones she has finished */
    const B = ground3(-5.4, -6.4); put(M.shelter(3.4, 2.4, 2.6), B.x, 0, B.z, turn); put([P(bar(-1.25, 1.25, .74, .88, -.45, .45), WOOD[1]), P(bar(-1.12, -.94, 0, .74, -.38, .38, 'y'), WOOD[0], false), P(bar(.94, 1.12, 0, .74, -.38, .38, 'y'), WOOD[0], false), P(bar(-.95, -.15, .88, 1.3, -.3, .3), '#fff6e2', true, 'block'), P(bar(.1, .6, .88, .93, -.2, -.14), IRON[0], false), P(bar(.2, .74, .88, .93, -.02, .04), IRON[0], false), P(bar(.84, 1.06, .88, 1.04, -.12, .14), WOOD[0], false), P(bar(.92, .98, 1.04, 1.36, -.02, .04), IRON[1], false)], B.x, 0, B.z, turn);
    slab3(-5.4, -6.4, 2.5, .95, 0, 1); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = ground3(-5.4 + a * 1.55, -6.4 + c * 1.05); solids.push(circle(p.x, p.z, .13, 0, 2.6, kit.hide)); } dark(-5.4, -6.4, 2, 2.6);
    for (const [x, z, t] of [[41.6, -4.7, .07], [42.7, -4.6, -.06], [43.8, -4.72, .1]]) { put(M.milestone(), x, 0, z, t, 1, { small: true }); solids.push(circle(x, z, .34, 0, 1.2)); shade.box(x - .4, x + .4, z - .14, z + .14, 0, 1.2); } }

  /* ---------- Where things are ---------- */
  const SLAB = { x: 35.6, z: -14.6, y: 0, face: 183 * DEG, beside: { x: 22.6, z: 0 } }, W_ = -Math.PI / 2, towards = (x, z, tx, tz) => Math.atan2(tx - x, tz - z), ahead = LAID.turn, on = (x, z, yaw) => ({ ...ground3(x, z), yaw });
  paved([SLAB.x - 5.2, SLAB.x + 2.9, SLAB.z - 4.6, SLAB.z + 1.4], 0, 'pale');
  const points = {
    edge: { x: BANK + 1.3, y: 0, z: 0, yaw: W_ }, board: { x: 34.9, y: 0, z: -17.2, yaw: towards(34.9, -17.2, SLAB.x, SLAB.z) }, lever: { x: LEVER.x, y: 1.2, z: LEVER.z },
    heapA: on(3.1, -2.6, towards(3.1, -2.6, 4.3, -.6) + ahead), heapB: on(-3.1, -2.6, towards(-3.1, -2.6, -4.3, -.6) + ahead), layA: on(1.5, -1.9, ahead), signS: { ...ground3(0, GLINE.z, .5) },
    pier: { x: (PIER[0] + PIER[1]) / 2, y: 0, z: 0, yaw: W_ }, far: { x: FAR - 1.4, y: 0, z: 0, yaw: W_ },
    granny: { ravine: { x: BANK + 2.2, y: 0, z: 1.5, yaw: W_ }, ground: on(3.5, 1.1, ahead + Math.PI - .5), board: { x: 32.4, y: 0, z: -17.6, yaw: towards(32.4, -17.6, 34.9, -17) }, far: { x: FAR - 2.2, y: 0, z: -1.6, yaw: Math.PI / 2 } },
    despo: { ravine: { x: BANK + 1.6, y: 0, z: -2.3, yaw: towards(BANK + 1.6, -2.3, 33, 0) }, ground: on(-2.9, -2, towards(-2.9, -2, 1, -2) + ahead), board: { x: 37.6, y: 0, z: -17.4, yaw: towards(37.6, -17.4, 34.9, -17) }, far: { x: FAR - 1.8, y: 0, z: 1.7, yaw: Math.PI / 2 } },
    stavros: { down: { x: mid(2), y: 3 * RISE, z: 0, yaw: Math.PI / 2 }, bank: { x: BANK + 2.6, y: 0, z: -1.2, yaw: W_ }, step: { x: 8.5, y: .2, z: 11, yaw: Math.PI / 2 } }
  };

  bridge.put('S'); ground.put(null); bridge.open(false); showCrane();
  return {
    api: { bridge, crane, ground, slabAt: SLAB }, points,
    update(dt, time, who) {
      run(work, dt); run(yard, dt);
      group.visible = !who || who.x > -64; if (!group.visible) return;
      if (LEVER.t > 0 && !(LEVER.held && LEVER.t >= .5)) { LEVER.t += dt / .7; if (LEVER.t >= 1) LEVER.t = 0; } LEVER.arm.rotation.z = -.55 + 1.1 * Math.sin(Math.PI * Math.min(1, LEVER.t));
      if (dots.mesh.visible) { let any = false; dots.list.forEach((d, i) => { if (d.life > 0) { d.life -= dt; d.vy -= d.weigh * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; any = true; } const on = d.life > 0; dots.pos[i * 3] = on ? d.x : 0; dots.pos[i * 3 + 1] = on ? d.y : -999; dots.pos[i * 3 + 2] = on ? d.z : 0; dots.col[i * 3] = d.r ?? 0; dots.col[i * 3 + 1] = d.g ?? 0; dots.col[i * 3 + 2] = d.b ?? 0; }); dots.geo.attributes.position.needsUpdate = dots.geo.attributes.color.needsUpdate = true; dots.mesh.visible = any; }
      /* sixteen times a second, as people move */
      if (old.stone && (old.tick += dt) > .06) { old.tick = 0; old.x = .07 * Math.sin(time * 1.15); old.z = .05 * Math.sin(time * .83 + 1); old.twist = .035 * Math.sin(time * .57); if (!work.tweens.size) showOld(); }
      live.flush();
    }
  };
}

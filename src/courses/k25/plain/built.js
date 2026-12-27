/* How the Κάμπος builds (docs/world.md: brick and wood, red tiles; docs/rules.md: «Πότε ένας τόπος μοιάζει φτηνός»). A house here has a foot of cut
   stone, walls with thickness (every door and window is a hole with sides, the leaf sits back in it), stone at its corners, a roof that is a slab with
   an underside and reaches out over the wall, and small things that only somebody near can see: sills, shutters, gutters, a step at the door.

     const B = createBuilder({ mat, at })
       B.house(K, spec)      K = { far, near }: two sinks with add(shape, material, { tint, line, lit }). far: seen from everywhere. near: only from close by
       K.step(x0, x1, y0, y1, z0, z1) if present gets each stone doorstep, in metres
       spec = { x0, x1, z0, z1, y: its ground, h: up to the eaves, top: up to the ridge, ridge: 'x' | 'z' | null (no roof: something stands on it),
                wall: 'brick' | 'plaster' | 'plank' | 'stone', tint, foot: how high the stone goes (.7), footTint, over: how far the roof reaches out (.55),
                roof: 'tile' | 'plank', roofTint, corners: true, band: [heights of a white course], hull: false for none (somebody else draws its outline),
                faces: 'SNEW' which walls there are, gables: false leaves the two walls under the roof ends out,
                f: { S: [...], N, E, W }   what each wall has: [kind, where (x or z of its middle), y of its foot, w, h, { … }]
                   door   two blue leaves set back, a step, a stone over it        gate   the wide door of a store, of boards
                   win    a window set back: a sill, { shut: true } closes its shutters, { bare: true } has none
                   panes  a band of glass, as a cabin has                          way    a hole right through, { deep } metres
                   dark   a hole into the dark: a hatch, a vent                    pic    any picture flat on the wall: { skin }
       → { top, casts: what throws its shadow }
       B.roof(K, …)  B.lean(K, …)  B.post(K, …)  B.steps(K, …)  B.chimney(K, …)      the pieces, for what is not a house
   Everything is in the metres of the place. Heights in a spec are over its own ground (y).

     const still = createStill({ bake, cell = 8 })     all that never moves, as one thing to draw for each material and one for all outlines. Of each only what one can see from where one is (engine/sieve.js)
       still.add(shape, material, { at, tint, line, lit, mix, whole })     as batch().add. How far away a shape is still drawn follows from how large it is (seen()): what would be a few dots is not there
                                                                      any more, and its outline dissolves before it. line: so many metres instead of true: its outline goes no further than that (one of STEPS). whole: how large the thing is of which it is a part, whole(parts): then it goes with that,
                                                                      and not before. mix(x, z): how light it is at that point, so that no ground is the same everywhere
       still.take(mesh, { reach, … })     something else that stays where it is, asked in the same way: the wheat, the shadows. …: options of sieve()
       still.build() → group     still.look(eye)   before every picture, as soon as the eye has looked: createEye() of engine/sieve.js, in the metres of the place */
import { samples } from '../../../engine/samples.js';
import { steps } from '../../../engine/steps.js';
import * as THREE from 'three';
import { ink } from '../../../engine/ink.js';
import { share } from '../../../engine/share.js';
import { block, placed, shape } from '../../../engine/shapes.js';
import { sieve, sift } from '../../../engine/sieve.js';
import { card, crate, part } from '../../../world/kit.js';
import { C, tones } from './look.js';

/** How large a shape is, by its two longest sides: so a long thin bar counts for more than a knob. */
export function large(pos) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < pos.length; i++) { const k = i % 3; if (pos[i] < lo[k]) lo[k] = pos[i]; if (pos[i] > hi[k]) hi[k] = pos[i]; }
  const [a, b] = hi.map((v, k) => v - lo[k]).sort((p, q) => q - p); return Math.sqrt(a * Math.max(b, .02));
}
/** The same for all the parts of one thing together. */
export function whole(parts) {
  const box = []; for (const { s: { pos } } of parts) { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < pos.length; i++) { const k = i % 3; if (pos[i] < lo[k]) lo[k] = pos[i]; if (pos[i] > hi[k]) hi[k] = pos[i]; } box.push(...lo, ...hi); }
  return large(box);
}
/** How far it is seen, and its outline, in steps, so that the cells of the sieve stay few. 0: always. It goes when it is a few dots large, and it goes as a whole: what belongs to something larger stays as long as
    that does, or the rungs of a ladder went before its sides, and the pole of a lamp before its light («their poles are invinsible, their top is visible, so its stuff flying», the user, 26/12/2026). Only knobs go alone. */
const STEPS = [16, 22, 30, 40, 54, 72, 96], stepped = d => STEPS.find(s => s >= d) ?? 0, KNOB = .1;
function seen({ pos }, whole = 0) {
  const own = large(pos), size = own < KNOB ? own : Math.max(own, whole * .8);
  return { thing: stepped(size * 74), ink: stepped(12 + own * 30) };
}
export function createStill({ bake, cell = 8 }) {
  const piles = new Map(), lines = { pos: [], nor: [], gone: [], reach: [] }, sifts = [], colour = new THREE.Color();
  const still = {
    look(eye) { for (const sift of sifts) sift(eye); },
    take(mesh, { reach = 0, ...more } = {}) { mesh.geometry.userData.reach = reach; sifts.push(sieve(mesh, { cell, ...more })); return mesh; },
    add(s, material, { at, tint = '#ffffff', line = false, lit = true, mix = null, whole = 0 } = {}) {
      if (material === undefined) throw new Error('A shape without a picture: nobody would ever see it');   /* null and { visible: false } are meant so */
      if (at) s = placed(s, at);
      const far = seen(s, whole), drawn = material && material.visible !== false;
      if (drawn) {
        if (!piles.has(material)) piles.set(material, { pos: [], uv: [], col: [], reach: [] });
        const p = piles.get(material), n = s.pos.length, d = far.thing; colour.set(tint);
        for (let i = 0; i < n; i += 3) { const k = lit ? bake([s.nor[i], s.nor[i + 1], s.nor[i + 2]], [s.pos[i], s.pos[i + 1], s.pos[i + 2]]) : [1, 1, 1], m = mix ? mix(s.pos[i], s.pos[i + 2]) : 1; p.pos.push(s.pos[i], s.pos[i + 1], s.pos[i + 2]); p.col.push(colour.r * k[0] * m, colour.g * k[1] * m, colour.b * k[2] * m); }
        for (const v of s.uv) p.uv.push(v); for (let i = 0; i < n; i += 9) p.reach.push(d);
      }
      if (line) { const d = line === true ? far.ink : Math.min(far.ink || line, line); for (const v of s.pos) lines.pos.push(v); for (const v of s.soft) lines.nor.push(v); for (let i = 0; i < s.pos.length; i += 3) lines.gone.push(d); for (let i = 0; i < s.pos.length; i += 9) lines.reach.push(d); }
      return this;
    },
    build(rest) { return steps(still.pieces(), rest); },
    *pieces() {
      const group = new THREE.Group(), put = function* (shape_, material, reach, order, more) { const m = new THREE.Mesh(share(shape_), material); m.name = material.name; m.renderOrder = order; m.matrixAutoUpdate = false; m.geometry.userData.reach = reach; sifts.push(yield* sift(m, { cell, ...more })); group.add(m); if (m.geometry.index.count > 300) samples(m, { line: !!more?.rim }); };
      for (const [material, p] of piles) { yield* put({ position: [p.pos, 3], uv: [p.uv, 2], color: [p.col, 3] }, material, p.reach, material.userData.order ?? 0); }
      yield;
      const line = ink({ line: .02, gone: true }); line.name = 'plain outlines'; yield* put({ position: [lines.pos, 3], normal: [lines.nor, 3], gone: [lines.gone, 1] }, line, lines.reach, .5, { rim: .01 });   /* after what it surrounds, for nearly all of it lies behind that, and before the ground */
      group.matrixAutoUpdate = false; group.name = 'still'; return group;
    }
  };
  return still;
}

/* COURSE: one row of tiles in the picture of a roof, of which 1.6 m are four. */
const WALL = 1.6, COURSE = .25, DEEP = { door: .24, gate: .16, win: .14, panes: .08, dark: .5, way: 0, pic: 0 };
/** A wall as its own little world: u runs from left to right as one sees it from outside, d is metres out of it. */
const FRAMES = {
  S: (x0, x1, z0, z1) => ({ o: [x0, z1], U: [1, 0], n: [0, 1], len: x1 - x0, u: x => x - x0, out: 'Z' }),
  N: (x0, x1, z0, z1) => ({ o: [x1, z0], U: [-1, 0], n: [0, -1], len: x1 - x0, u: x => x1 - x, out: 'z' }),
  E: (x0, x1, z0, z1) => ({ o: [x1, z1], U: [0, -1], n: [1, 0], len: z1 - z0, u: z => z1 - z, out: 'X' }),
  W: (x0, x1, z0, z1) => ({ o: [x0, z0], U: [0, 1], n: [-1, 0], len: z1 - z0, u: z => z - z0, out: 'x' })
};

export function createBuilder({ mat, at }) {
  const W = tones(C.wood, .62, .8, 1, 1.15), STONE = C.stone, DARK = '#3a2f3a';
  const frame = (side, x0, x1, z0, z1, y) => {
    const f = FRAMES[side](x0, x1, z0, z1), p = (u, h, d = 0) => [f.o[0] + f.U[0] * u + f.n[0] * d, y + h, f.o[1] + f.U[1] * u + f.n[1] * d];
    /** A flat piece of it, with a picture that repeats every `size` metres, or one rectangle of the sheet. */
    f.quad = (u0, u1, h0, h1, d = 0, skin = null, size = WALL) => shape(tri => {
      const [a, b, c, e] = skin ? [[skin[0], skin[1]], [skin[2], skin[1]], [skin[2], skin[3]], [skin[0], skin[3]]] : [[u0 / size, h0 / size], [u1 / size, h0 / size], [u1 / size, h1 / size], [u0 / size, h1 / size]];
      tri([...p(u0, h0, d), ...a], [...p(u1, h0, d), ...b], [...p(u1, h1, d), ...c]); tri([...p(u0, h0, d), ...a], [...p(u1, h1, d), ...c], [...p(u0, h1, d), ...e]);
    }, { flat: true });
    /** The sides of a hole that goes r deep: left, right, over it, and below unless the ground or the doorstep already fills it. */
    f.sides = (u0, u1, h0, h1, r, floor, size = WALL) => shape(tri => {
      const q = (a, b, c, e, w, t) => { tri([...a, 0, 0], [...b, w / size, 0], [...c, w / size, t / size]); tri([...a, 0, 0], [...c, w / size, t / size], [...e, 0, t / size]); };
      q(p(u0, h0, 0), p(u0, h0, -r), p(u0, h1, -r), p(u0, h1, 0), r, h1 - h0); q(p(u1, h0, -r), p(u1, h0, 0), p(u1, h1, 0), p(u1, h1, -r), r, h1 - h0);
      q(p(u0, h1, 0), p(u0, h1, -r), p(u1, h1, -r), p(u1, h1, 0), r, u1 - u0); if (floor && h0 > .05) q(p(u0, h0, 0), p(u1, h0, 0), p(u1, h0, -r), p(u0, h0, -r), u1 - u0, r);
    }, { flat: true });
    /** A box on it, as numbers for block() and crate(). */
    f.box = (u0, u1, h0, h1, d0, d1) => { const a = p(u0, h0, d0), b = p(u1, h1, d1); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1], Math.min(a[2], b[2]), Math.max(a[2], b[2])]; };
    f.back = { Z: 'z', z: 'Z', X: 'x', x: 'X' }[f.out]; f.p = p;
    return f;
  };
  /** A wall with holes: the pieces of it that are left. holes: [{ u0, u1, h0, h1 }], none over another's side. */
  const pierced = (f, u0, u1, h0, h1, holes, size = WALL) => {
    const cuts = [...new Set([h0, h1, ...holes.flatMap(o => [o.h0, o.h1])])].filter(v => v >= h0 && v <= h1).sort((a, b) => a - b), out = [];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const a = cuts[i], b = cuts[i + 1], in_ = holes.filter(o => o.h0 <= a + 1e-6 && o.h1 >= b - 1e-6).sort((p, q) => p.u0 - q.u0);
      let from = u0;
      for (const o of [...in_, { u0: u1, u1 }]) { if (o.u0 - from > .01) out.push(f.quad(from, o.u0, a, b, 0, null, size)); from = Math.max(from, o.u1); }
    }
    return out;
  };

  /** A roof with two slopes as slabs with an underside. ridge 'x': the ridge runs east to west. h: the top of the wall, top: the ridge. → what it adds to K
      Whoever stands at the wall and looks up sees nothing of the tiles, only the slab from below and its edge: so its underside is boards, and its edges are a whole course of tiles each,
      however thin it is. Under tiles alone a house had a red sheet for a roof («the roof appears invinsible from that angle cause we look from under it», the user, 26/12/2026). under: the colour of the boards. */
  function roof(K, { x0, x1, z0, z1, y = 0, h, top, ridge = 'x', over = .55, ends = .4, kind = 'tile', tint = '#ffffff', thick = .16, line = true, gutter = true, under = kind === 'tile' ? W[2] : tint }) {
    const along = ridge === 'x', a0 = along ? x0 - ends : z0 - ends, a1 = along ? x1 + ends : z1 + ends, c0 = along ? z0 : x0, c1 = along ? z1 : x1, mid = (c0 + c1) / 2, s = (top - h) / (mid - c0), low = h - over * s;
    const P = (a, c, up) => along ? [a, y + up, c] : [c, y + up, a], size = 1.6, slope = Math.hypot(mid - c0 + over, top - low) / size;
    for (const dir of [-1, 1]) {
      const e = dir < 0 ? c0 - over : c1 + over, t = thick;
      const q = tri => (p0, p1, p2, p3, w, v) => { tri([...p0, 0, 0], [...p1, w, 0], [...p2, w, v]); tri([...p0, 0, 0], [...p2, w, v], [...p3, 0, v]); };
      const E0 = P(a0, e, low), E1 = P(a1, e, low), R0 = P(a0, mid, top), R1 = P(a1, mid, top), F0 = P(a0, e, low + t), F1 = P(a1, e, low + t), T0 = P(a0, mid, top + t), T1 = P(a1, mid, top + t), w = (a1 - a0) / size;
      /* seen from above with the eaves towards oneself, the left end is a0 when the slope looks south or west */
      const flip = along ? dir < 0 : dir > 0, A = flip ? [F1, F0, T0, T1] : [F0, F1, T1, T0], U = flip ? [E0, E1, R1, R0] : [E1, E0, R0, R1];
      const [fa, fb] = flip ? [F1, F0] : [F0, F1], [ea, eb] = flip ? [E1, E0] : [E0, E1], [ta, tb] = flip ? [T1, T0] : [T0, T1], [ra, rb] = flip ? [R1, R0] : [R0, R1];
      const upper = tri => {
        q(tri)(...A, w, slope);                                                                   /* the tiles */
        q(tri)(ea, eb, fb, fa, w, COURSE);                                                        /* the edge over the wall: the ends of the lowest course */
        q(tri)(eb, rb, tb, fb, slope, COURSE); q(tri)(ra, ea, fa, ta, slope, COURSE);             /* the two ends */
      }, below = tri => q(tri)(...U, w, slope), cut = tri => q(tri)(rb, ra, ta, tb, w, COURSE);   /* the boards under them, and the cut at the ridge, which nobody sees but the outline needs */
      K.far.add(shape(upper, { flat: true }), mat[kind === 'tile' ? 'tile' : 'plank'], { tint }); K.far.add(shape(below, { flat: true }), mat.plank, { tint: under });
      if (line) K.far.add(shape(tri => { upper(tri); below(tri); cut(tri); }, { flat: true }), mat.none, { line });
      if (gutter) K.near.add(block(...(along ? [a0 - .05, a1 + .05, y + low - .02, y + low + .1, Math.min(e, e + dir * .16), Math.max(e, e + dir * .16)] : [Math.min(e, e + dir * .16), Math.max(e, e + dir * .16), y + low - .02, y + low + .1, a0 - .05, a1 + .05]), { size: 0, skip: 'Y' }), mat.plain, { tint: C.zinc });
    }
    /* A row of round tiles along the ridge. */
    K.far.add(block(...(along ? [a0 - .04, a1 + .04, y + top + thick - .04, y + top + thick + .12, mid - .16, mid + .16] : [mid - .16, mid + .16, y + top + thick - .04, y + top + thick + .12, a0 - .04, a1 + .04]), { size: 0, skip: 'y' }), mat.plain, { tint: kind === 'tile' ? '#a8391f' : W[0] });
    return { low, s };
  }

  /** A roof with one slope against a wall: `side` is where the wall looks. u0 … u1 along it, `deep` metres out, from h at the wall down to h − drop. posts: where they stand along it. */
  function lean(K, { side, x0, x1, z0, z1, y = 0, u0, u1, deep, h, drop = .4, kind = 'tile', tint = '#ffffff', posts = [], postTint = C.green, thick = .12, brackets = true }) {
    const f = frame(side, x0, x1, z0, z1, y), e = h - drop, size = 1.6, l = Math.hypot(deep, drop) / size, w = (u1 - u0) / size;
    K.far.add(shape(tri => {
      const q = (a, b, c, d, uw, v) => { tri([...a, 0, 0], [...b, uw, 0], [...c, uw, v]); tri([...a, 0, 0], [...c, uw, v], [...d, 0, v]); };
      const E0 = f.p(u0, e, deep), E1 = f.p(u1, e, deep), R0 = f.p(u0, h, 0), R1 = f.p(u1, h, 0), F0 = f.p(u0, e + thick, deep), F1 = f.p(u1, e + thick, deep), T0 = f.p(u0, h + thick, 0), T1 = f.p(u1, h + thick, 0);
      q(F0, F1, T1, T0, w, l); q(E1, E0, R0, R1, w, l); q(E0, E1, F1, F0, w, thick / size); q(E1, R1, T1, F1, l, thick / size); q(R0, E0, F0, T0, l, thick / size); q(R1, R0, T0, T1, w, thick / size);
    }, { flat: true }), mat[kind === 'tile' ? 'tile' : 'plank'], { tint, line: true });
    for (const u of posts) {
      K.far.add(block(...f.box(u - .08, u + .08, 0, e, deep - .3, deep - .14), { size: 0, skip: 'yY' }), mat.plain, { tint: postTint, line: true });
      K.near.add(block(...f.box(u - .13, u + .13, 0, .3, deep - .35, deep - .09), { size: 0, skip: 'y' }), mat.plain, { tint: DARK });
      if (brackets) for (const s of [-1, 1]) K.near.add(shape(tri => { const a = f.p(u, e - .7, deep - .22), b = f.p(u + s * .7, e, deep - .22), c = f.p(u, e, deep - .22); tri([...a, 0, 0], [...b, 1, 0], [...c, 1, 1]); tri([...a, 0, 0], [...c, 1, 1], [...b, 1, 0]); }, { flat: true }), mat.plain, { tint: postTint });
    }
    /* The beam that the posts carry. */
    K.far.add(block(...f.box(u0 + .1, u1 - .1, e - .16, e, deep - .3, deep - .14), { size: 0, skip: '' }), mat.plain, { tint: postTint });
    return f;
  }

  /** A post of wood or iron, square. */
  const post = (K, x, z, y0, y1, r = .08, tint = W[0], line = true) => K.far.add(block(x - r, x + r, y0, y1, z - r, z + r, { size: 0, skip: 'y' }), mat.plain, { tint, line });

  /** Steps up along +u of a frame: n of them, each `rise` high and `run` deep, w wide. For a stair on the outside of a house. */
  function steps(K, { x, z, y = 0, dir = [1, 0], n, rise = .2, run = .3, w = 1, tint = STONE, material = 'stone', rail = null }) {
    const [dx, dz] = dir, px = -dz, pz = dx;
    for (let i = 0; i < n; i++) {
      const a = [x + dx * run * i, z + dz * run * i], b = [x + dx * run * (i + 1), z + dz * run * (i + 1)], c = [a[0] + px * w, a[1] + pz * w], e = [b[0] + px * w, b[1] + pz * w];
      const xs = [a[0], b[0], c[0], e[0]], zs = [a[1], b[1], c[1], e[1]];
      K.far.add(block(Math.min(...xs), Math.max(...xs), y + (material === 'plank' ? rise * (i + 1) - .06 : 0), y + rise * (i + 1), Math.min(...zs), Math.max(...zs), { size: WALL, skip: 'y' }), mat[material], { tint, line: i === n - 1 && material !== 'plank' });
    }
    if (rail) for (const s of [0, 1]) {
      const ox = x + px * w * s, oz = z + pz * w * s, ex = ox + dx * run * n, ez = oz + dz * run * n;
      K.near.add(shape(tri => { const q = (h0, h1) => { const A = [ox, y + h0, oz], Bq = [ex, y + rise * n + h0, ez], Cq = [ex, y + rise * n + h1, ez], D = [ox, y + h1, oz]; tri([...A, 0, 0], [...Bq, 1, 0], [...Cq, 1, 1]); tri([...A, 0, 0], [...Cq, 1, 1], [...D, 0, 1]); tri([...Bq, 0, 0], [...A, 1, 0], [...D, 1, 1]); tri([...Bq, 0, 0], [...D, 1, 1], [...Cq, 0, 1]); }; q(rail - .08, rail); if (material === 'plank') q(-.02, .2); }, { flat: true }), mat.plain, { tint: W[0] });
    }
  }

  /** A chimney of brick with a stone on it and two pots. */
  function chimney(K, x, z, y0, y1, tint = C.brick) {
    K.far.add(block(x - .32, x + .32, y0, y1, z - .32, z + .32, { size: WALL, skip: 'yY' }), mat.brick, { tint, line: true });
    K.far.add(block(x - .4, x + .4, y1, y1 + .14, z - .4, z + .4, { size: 0 }), mat.plain, { tint: STONE });
    K.near.add(block(x - .22, x - .04, y1 + .14, y1 + .46, z - .1, z + .1, { size: 0, skip: 'y' }), mat.plain, { tint: '#b9583a' }); K.near.add(block(x + .04, x + .22, y1 + .14, y1 + .4, z - .1, z + .1, { size: 0, skip: 'y' }), mat.plain, { tint: '#b9583a' });
  }

  /** What one wall has, cut into it. → the holes, for the stone at its foot. */
  function wall(K, f, spec, len, h, list, { wallMat, tint, darker }) {
    const holes = [];
    for (const [kind, where, y0, w, hh, o = {}] of list) {
      const u = f.u(where), u0 = u - w / 2, u1 = u + w / 2, h0 = y0, h1 = y0 + hh, r = o.deep ?? DEEP[kind];
      if (kind === 'pic') { K.far.add(f.quad(u0, u1, h0, h1, o.out ?? .03, o.skin), mat.sheet, { tint: o.tint ?? '#ffffff', lit: o.lit ?? true }); continue; }
      holes.push({ u0, u1, h0, h1, kind });
      if (r > 0) K.far.add(f.sides(u0, u1, h0, h1, r, kind !== 'door'), mat[wallMat], { tint: darker });
      if (kind === 'door') {
        K.far.add(f.quad(u0, u1, h0, h1, -r, at.door), mat.sheet, {});
        K.near.add(block(...f.box(u0 - .18, u1 + .18, h1, h1 + .3, 0, .07), { size: WALL, skip: f.back }), mat.stone, { tint: STONE });
        const step = f.box(u0 - .2, u1 + .2, h0 - .02, h0 + .16, -r, .42);
        K.far.add(block(...step, { size: WALL, skip: 'y' }), mat.stone, { tint: STONE });
        K.step?.(...step);
      } else if (kind === 'gate') {
        K.far.add(f.quad(u0, u1, h0, h1, -r, at.gate), mat.sheet, { tint: o.tint ?? '#ffffff' });
        K.near.add(block(...f.box(u0 - .25, u1 + .25, h1, h1 + .36, 0, .08), { size: WALL, skip: f.back }), mat.stone, { tint: STONE });
        K.near.add(block(...f.box(u0 - .3, u1 + .3, h1 + .5, h1 + .58, .06, .12), { size: 0, skip: '' }), mat.plain, { tint: C.iron });
      } else if (kind === 'win') {
        K.far.add(f.quad(u0, u1, h0, h1, -r, at.window), mat.sheet, {});
        K.near.add(block(...f.box(u0 - .12, u1 + .12, h0 - .12, h0, 0, .1), { size: WALL, skip: 'y' + f.back }), mat.stone, { tint: STONE });
        K.near.add(block(...f.box(u0 - .1, u1 + .1, h1, h1 + .2, 0, .05), { size: WALL, skip: f.back }), mat.stone, { tint: STONE });
        if (!o.bare) {
          if (o.shut) K.far.add(f.quad(u0, u1, h0, h1, -.04, part(at.shutter, 0, 0, 1, 1)), mat.sheet, {});
          else for (const s of [-1, 1]) { const a = s < 0 ? u0 - w / 2 - .02 : u1 + .02, bx = f.box(a, a + w / 2, h0, h1, .0, .05); K.far.add(f.quad(a, a + w / 2, h0, h1, .055, at.shutter), mat.sheet, { whole: w * 2 }); K.near.add(block(...bx, { size: 0, skip: f.out + f.back }), mat.plain, { tint: tones(C.blue, .7)[0], whole: w * 2 }); }
        }
      } else if (kind === 'panes') K.far.add(f.quad(u0, u1, h0, h1, -r, [at.panes[0], at.panes[1], at.panes[0] + (at.panes[2] - at.panes[0]) * Math.min(1, w / 4.8), at.panes[3]]), mat.sheet, {});
      else if (kind === 'dark') K.far.add(f.quad(u0, u1, h0, h1, -r), mat.plain, { tint: '#2a1a22', lit: false });
      else if (kind === 'way') {
        /* Right through: its two walls and what is over one's head are the sides of the hole. Stone round it. */
        K.near.add(block(...f.box(u0 - .3, u0, h1 - .1, h1 + .34, 0, .08), { size: WALL, skip: f.back }), mat.stone, { tint: STONE }); K.near.add(block(...f.box(u1, u1 + .3, h1 - .1, h1 + .34, 0, .08), { size: WALL, skip: f.back }), mat.stone, { tint: STONE });
        K.near.add(block(...f.box(u0, u1, h1 + .02, h1 + .34, 0, .08), { size: WALL, skip: f.back }), mat.stone, { tint: STONE });
      }
    }
    for (const s of pierced(f, 0, len, spec.from ?? 0, h, holes)) K.far.add(s, mat[wallMat], { tint });
    return holes;
  }

  function house(K, spec) {
    const { x0, x1, z0, z1, y = 0, h, top = h, ridge = 'x', wall: wallMat = 'brick', tint = C.brick, foot = .7, footTint = STONE, over = .55, roof: roofKind = 'tile', roofTint = '#ffffff', corners = true, band = [], hull = true, faces = 'SNEW', gables = true, f: openings = {}, from = 0 } = spec;
    const darker = tones(tint, .8)[0];
    /* Where a wall is left out another house stands: there is no corner to go round, and nothing sticks out into the other one. Two stones in one place flicker into each other (the user, at the station). */
    const open = side => faces.includes(side), ends = { S: 'WE', N: 'EW', E: 'SN', W: 'NS' };
    for (const side of faces) {
      const out = [...ends[side]].map(e => open(e) ? 1 : -1);
      const f = frame(side, x0, x1, z0, z1, y), len = f.len, holes = wall(K, f, spec, len, h, openings[side] ?? [], { wallMat, tint, darker });
      /* The foot of stone stands out of the wall, and stops at every door. */
      if (foot > from) {
        const gaps = holes.filter(o => o.h0 < foot - .05).sort((a, b) => a.u0 - b.u0); /* The long sides own the two corners. Stop the returns at their inside edges. */
        const start = o => o < 0 ? .07 : f.U[0] ? -.07 : 0;
        const [left, right] = f.U[1] > 0 ? 'zZ' : 'Zz';
        let a = start(out[0]);
        for (const o of [...gaps, { u0: len - start(out[1]) }]) {
          const skip = 'y' + f.back + (a === 0 ? left : '') + (o.u0 === len ? right : '');
          if (o.u0 - a > .05) K.far.add(block(...f.box(a, o.u0, from, foot, 0, .07), { size: WALL, skip }), mat.stone, { tint: footTint });
          a = o.u1;
        }
      }
      for (const b of band) K.far.add(block(...f.box(f.U[0] ? -.06 * out[0] : .02, len - (f.U[0] ? -.06 * out[1] : .02), b, b + .22, -.02, .06), { size: WALL, skip: '' }), mat.stone, { tint: '#fff8ea' });
      /* The wall under the end of the roof. */
      if (gables && ridge && top > h && (ridge === 'x' ? 'EW' : 'SN').includes(side)) K.far.add(shape(tri => tri([...f.p(0, h), 0, h / WALL], [...f.p(len, h), len / WALL, h / WALL], [...f.p(len / 2, top), len / 2 / WALL, top / WALL]), { flat: true }), mat[wallMat], { tint });
    }
    /* Stone at the corners: long and short, as masons set it. */
    if (corners) for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) if (open(cx === x0 ? 'W' : 'E') && open(cz === z0 ? 'N' : 'S')) K.far.add(block(cx === x0 ? x0 - .05 : x1 - .42, cx === x0 ? x0 + .42 : x1 + .05, y + Math.max(foot, from), y + h, cz === z0 ? z0 - .05 : z1 - .42, cz === z0 ? z0 + .42 : z1 + .05, { size: WALL, skip: 'yY' }), mat.stone, { tint: '#f6ead8' });
    if (hull) K.far.add(block(x0, x1, y + from, y + h, z0, z1, { size: 0 }), mat.none, { line: true });
    if (ridge && top > h) roof(K, { x0, x1, z0, z1, y, h, top, ridge, over, kind: roofKind, tint: roofTint });
    return { top, casts: [{ box: [x0, x1, z0, z1], h, top, ridge }] };
  }

  return { house, roof, lean, post, steps, chimney, frame, pierced, card, crate };
}

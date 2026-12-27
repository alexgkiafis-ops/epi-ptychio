/* Growth that stands as high as one's breast and answers whoever walks through it: wheat, tall grass, reeds. From far it is the place's own business, a sheet with a picture on it
   or rows of cards. Here is what stands round whoever the lens follows: real heads on real stalks, on a grid of the world, so that none of them moves when he does. In front of him
   they lean away, at his sides they part, behind him they come up again, swing over and close. A landing sends a ring out, whoever lies there leaves a hollow, a sprint throws up
   chaff, and now and then something that lived in there jumps or flies off.

     createTufts({ map, grows, light, y, tall, head, lid, far, floor, row, pace, wide, stem, shade, wind, chaff, hopper, bird, levels, on }) → tufts
       map      { picture, across, up }: heads with nothing between them (alphaTest), its top row their top. across, up: the metres all of it covers. Only the heads are a
                picture, the upper `head` metres of it: the stalks below are thin triangles of one colour (stem), which cost a weak computer far less
       grows    (x, z) → 0 to 1, asked once for every spot that comes near. 1: it stands there, under the place's sheet if there is one. From .5 to .9: it stands there in the
                open, as at the edge of a field, and only near the middle (the place's own cards do the rest). Below .5: nothing. Spots are `spot` metres wide (.4)
       light    (x, z) → 0 shade to 1 sun, the place's lightAt         y, tall: the ground, and how high it stands over it        row, pace: metres between rows, and along one
       lid      metres over the ground of the sheet that stands for it from far, 0 if there is none: the tufts sink into it towards the rim, so that none ever appears.
                far: [r, g, b], the colour of that sheet: they take it on as they sink, and lose their own light and dark
       floor    { dark, light }: [r, g, b] of the ground between the stalks, where that sheet is open: as one sees it from beside, and from above (tufts.steep). null: the
                place's own ground is what one sees there
       wind     { a: [kx, kz, speed], b: […], to: [x, z], lean, tilt }: two trains of gusts, as the place paints them on its sheet (GUSTS below is the same in GLSL). Where both
                are over a tuft it leans that way
       levels   { sharp, normal, low }: { reach, full, hole, keep, stalks, near, every, wide } for every step of engine/pace.js. reach: metres round the middle that have
                tufts. full: as far as that they stand at their whole height, then they sink into the sheet. hole: metres in which the sheet is open for him who is in it, with the stalks and
                the ground between them (0: it stays whole, and only heads stand out of it). keep: how many of them stand (1: all). stalks: for each, 0 to 3. near: so many
                metres before the lens they go into the ground. every: 2: only every second one is there at all, and wide: so much wider
       on       { land({ x, z, hard, far }), flush({ x, y, z }), brush({ x, z, speed, far, first }) }: somebody came down in it, far metres from the middle · a bird starts up ·
                somebody has gone half a metre through it, that fast, or an eighth of a second if he is slower (first: the one in the middle): for a rustle that belongs to his
                speed and is gone when he stands
     tufts.group             three things to draw, and none while it sleeps: heads, stalks with the ground between them, and what flies. Add it to the scene
     tufts.update(dt, time, crowd, camera, reading)   every frame. reading opens the wheat around a seated reader. crowd: [{ x, y, z, lying }…] in the metres of the place, the same objects every time; the first is the one in the
                             middle. Nobody near anything that grows, and nothing that still swings: it sleeps, and costs nine questions to grows()
     tufts.spook()           what lives in there starts up at his next step: for a tool that wants to see it
     tufts.see(camera)       for a tool that looks through a lens of its own, after update() and before it draws
     tufts.hole  tufts.gust  uniforms for the place's own shaders: vec3 x, z, 1 / metres of the hole now · vec2 where the two gusts are
     tufts.opens(material, { inner, squares })   a material of the place (flat(), lean() or its own shader with «void main() {», corners in the metres of the place) is not
                             drawn in the hole, and goes in squares at its rim. squares: false: at one line, which costs every dot of it less
     tufts.awake             is anything of it drawn         tufts.steep   0 to 1: how steeply the lens looks down on the middle, from half a radian on (floor)
     tufts.field             the numbers (createField): for tests, and for whoever wants to know how far down it is somewhere
   The ground has one height. Growth on a slope is not done yet. */
import * as THREE from 'three';
import { pixel } from './ink.js';
import { detail } from './pace.js';

const FAST = 4.6, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));   /* m/s of somebody who runs (player/motor.js) */

/* ---------- The numbers ---------- */
/** A square of n × n spots, each `cell` metres, round a middle that moves: what leaves it at one side comes in at the other, so nothing is ever copied. A spot knows how far the growth
    leans there and which way (a vector no longer than 1: flat), how fast that changes, where it is held and for how long. Held, it follows stiffly. Let go, it is a weak spring with
    little friction: up, over to the other side, back, and still.

      field.move(x, z)                           the middle. New spots are asked what grows there (grows, light)
      field.walk(x, z, vx, vz, deep, lying)      somebody is there and goes that fast. deep: how much of him is in it, 0 when he is over it. lying: he was knocked over
      field.ring(x, z, power)                    somebody came down: a ring that runs outwards for most of a second
      field.step(dt) → was anything worked out   field.awake: spots that are not at rest, and rings     field.changed: the bytes are not what they were. Whoever sends them on says false
      field.lean(x, z)  field.grown(x, z)        how far it leans there, 0 to 1 (way(x, z) → [x, z]: and which way) · what grows there, as the picture card reads it between spots
      field.bytes                                n × n × 4 for a texture: lean x, lean z (128: upright), light, growth */
export function createField({ n = 64, cell = .4, grows = () => 1, light = () => 1 } = {}) {
  const N = n * n, [lx, lz, vx, vz, tx, tz, hold, dice] = Array.from({ length: 8 }, () => new Float32Array(N)), live = new Uint8Array(N), bytes = new Uint8Array(N * 4), rings = [];
  let ox = NaN, oz = NaN, awake = 0, seed = 7;
  for (let k = 0; k < N; k++) dice[k] = (seed = seed * 16807 % 2147483647) / 2147483647;
  const changed = () => { f.changed = true; }, wrap = i => ((i % n) + n) % n, slot = (i, j) => wrap(j) * n + wrap(i), inside = (i, j) => i >= ox && i < ox + n && j >= oz && j < oz + n;
  const rest = k => { if (live[k]) { live[k] = 0; awake--; } lx[k] = lz[k] = vx[k] = vz[k] = tx[k] = tz[k] = hold[k] = 0; if (bytes[k * 4] !== 128 || bytes[k * 4 + 1] !== 128) { bytes[k * 4] = bytes[k * 4 + 1] = 128; changed(); } };
  const fresh = (i, j) => { const k = slot(i, j), x = (i + .5) * cell, z = (j + .5) * cell; rest(k); bytes[k * 4 + 2] = Math.round(255 * clamp(light(x, z))); bytes[k * 4 + 3] = Math.round(255 * clamp(grows(x, z))); };
  const wake = k => { if (!live[k]) { live[k] = 1; awake++; } };
  /** What the card reads at a point that lies between four spots. */
  const read = (x, z, of) => { const u = x / cell - .5, v = z / cell - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (of(slot(i, j)) * (1 - a) + of(slot(i + 1, j)) * a) * (1 - b) + (of(slot(i, j + 1)) * (1 - a) + of(slot(i + 1, j + 1)) * a) * b; };
  const LAST = .8, SPEED = 3.4, WIDE = .5;   /* a ring: seconds, m/s outwards, metres from its crest to where it is nothing */
  function one(h) {
    for (let r = rings.length; r--;) {
      const g = rings[r]; g.age += h; if (g.age > LAST) { rings.splice(r, 1); continue; }
      const far = .3 + g.age * SPEED, push = g.power * (1 - (g.age / LAST) ** 2) * 30 * h, i0 = Math.floor((g.x - far - WIDE) / cell), i1 = Math.floor((g.x + far + WIDE) / cell), j0 = Math.floor((g.z - far - WIDE) / cell), j1 = Math.floor((g.z + far + WIDE) / cell);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (!inside(i, j)) continue;
        const k = slot(i, j), px = (i + .5) * cell - g.x, pz = (j + .5) * cell - g.z, d = Math.hypot(px, pz), off = Math.abs(d - far); if (off >= WIDE || d < .05 || bytes[k * 4 + 3] < 64) continue;
        vx[k] += px / d * push * (1 - off / WIDE); vz[k] += pz / d * push * (1 - off / WIDE); wake(k);
      }
    }
    const fade = Math.exp(-h * 5);
    for (let k = 0; k < N; k++) {
      if (!live[k]) continue;
      const held = hold[k] > 0, K = held ? 190 : 42, C = held ? 24 : 3.6;
      if (held) hold[k] -= h; else { tx[k] *= fade; tz[k] *= fade; }
      vx[k] += ((tx[k] - lx[k]) * K - vx[k] * C) * h; vz[k] += ((tz[k] - lz[k]) * K - vz[k] * C) * h; lx[k] += vx[k] * h; lz[k] += vz[k] * h;
      const l = Math.hypot(lx[k], lz[k]); if (l > 1) { lx[k] /= l; lz[k] /= l; vx[k] *= .5; vz[k] *= .5; }
      if (!held && Math.abs(lx[k]) + Math.abs(lz[k]) < .004 && Math.abs(vx[k]) + Math.abs(vz[k]) < .02 && Math.abs(tx[k]) + Math.abs(tz[k]) < .004) rest(k);
    }
  }
  const f = {
    n, cell, bytes, changed: true,
    get awake() { return awake + rings.length; },
    move(x, z) {
      const nx = Math.round(x / cell) - n / 2, nz = Math.round(z / cell) - n / 2; if (nx === ox && nz === oz) return;
      const all = !(Math.abs(nx - ox) < n && Math.abs(nz - oz) < n);
      for (let i = nx; i < nx + n; i++) { const column = all || i < ox || i >= ox + n; for (let j = nz; j < nz + n; j++) if (column || j < oz || j >= oz + n) fresh(i, j); }
      ox = nx; oz = nz; f.changed = true;
    },
    walk(x, z, wx = 0, wz = 0, deep = 1, lying = false) {
      if (deep <= 0) return;
      const s = Math.hypot(wx, wz), run = Math.min(1, s / FAST), sprint = clamp((s - FAST) / FAST * 2), fx = s > .3 ? wx / s : 0, fz = s > .3 ? wz / s : 0;
      /* Inside r0 all the way down, nothing beyond r1. It reaches ahead of him: they lean away just before he touches them. Slow steps part them gently, and they are up again as he
         has passed. A run leaves a lane for some seconds, a sprint a longer one, and whoever lies there a hollow. */
      const r0 = lying ? .8 : .3 + .06 * run + .08 * sprint, r1 = lying ? 1.45 : r0 + .52 + .14 * run + .14 * sprint, most = (lying ? .97 : .5 + .36 * run + .08 * sprint) * deep, keep = lying ? 5 : .12 + (2.1 + 1.4 * sprint) * run * run;
      const ahead = Math.min(.6, s * .085), cx = x + fx * ahead, cz = z + fz * ahead, i0 = Math.floor((cx - r1) / cell), i1 = Math.floor((cx + r1) / cell), j0 = Math.floor((cz - r1) / cell), j1 = Math.floor((cz + r1) / cell);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (!inside(i, j)) continue;
        const k = slot(i, j); if (bytes[k * 4 + 3] < 64) continue;
        const px = (i + .5) * cell - cx, pz = (j + .5) * cell - cz, d = Math.hypot(px, pz); if (d >= r1) continue;
        const q = d <= r0 ? 1 : 1 - (d - r0) / (r1 - r0), m = most * q * q * (3 - 2 * q), was = Math.hypot(tx[k], tz[k]);
        if (m < was * .9 && hold[k] > 0) continue;   /* something stronger holds it down */
        if (m >= was || hold[k] <= 0) {
          /* Away from him, and where he goes fast, with him: what is under his way lies along it, what is beside it lies outwards and along it. */
          let ux = d > .01 ? px / d : fx, uz = d > .01 ? pz / d : fz;
          if (run > 0) { const on = ux * fx + uz * fz; ux = ux * (1 - run) + (ux - fx * on + fx * .9) * run; uz = uz * (1 - run) + (uz - fz * on + fz * .9) * run; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; }
          tx[k] = ux * m; tz[k] = uz * m;
        }
        hold[k] = Math.max(hold[k], keep * (.55 + .9 * dice[k]) * (lying ? 1 : q)); wake(k);
      }
    },
    ring(x, z, power = 1) {
      if (rings.length < 6) rings.push({ x, z, power, age: 0 });
      /* Where he comes down they are flat for a moment, away from him on all sides. */
      const r = .75, i0 = Math.floor((x - r) / cell), i1 = Math.floor((x + r) / cell), j0 = Math.floor((z - r) / cell), j1 = Math.floor((z + r) / cell);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (!inside(i, j)) continue;
        const k = slot(i, j), px = (i + .5) * cell - x, pz = (j + .5) * cell - z, d = Math.hypot(px, pz); if (d >= r || d < .01 || bytes[k * 4 + 3] < 64) continue;
        const m = Math.min(.9, power) * (1 - d / r) ** .5; if (m < Math.hypot(tx[k], tz[k])) continue;
        tx[k] = px / d * m; tz[k] = pz / d * m; hold[k] = Math.max(hold[k], .22); wake(k);
      }
    },
    step(dt) {
      if (!awake && !rings.length) return false;
      for (let left = Math.min(dt, .1); left > 1e-6;) { const h = Math.min(left, 1 / 45); left -= h; one(h); }
      /* Only what has really moved is news: round somebody who stands, the spots are held and not at rest, but nothing has to be sent to the graphics card. */
      for (let k = 0; k < N; k++) if (live[k]) { const a = 128 + Math.round(lx[k] * 127), b = 128 + Math.round(lz[k] * 127); if (a !== bytes[k * 4] || b !== bytes[k * 4 + 1]) { bytes[k * 4] = a; bytes[k * 4 + 1] = b; f.changed = true; } }
      return true;
    },
    lean: (x, z) => read(x, z, k => Math.hypot(lx[k], lz[k])), way: (x, z) => [read(x, z, k => lx[k]), read(x, z, k => lz[k])], grown: (x, z) => read(x, z, k => bytes[k * 4 + 3] / 255),
    /** All of it stands upright again, at once. */
    calm() { for (let k = 0; k < N; k++) if (live[k]) rest(k); rings.length = 0; f.changed = true; }
  };
  return f;
}

/* ---------- What is drawn ---------- */
/* Without a graphics card every dot of a card costs, also the clear ones between the ears, and so does every triangle and every corner that is asked where it stands (25/12/2026: at
   360 lines all of it, as dense as at «sharp», was a fifth of the whole picture, and half of it with a hole round him was a bald spot). So the coarse picture keeps the place's sheet
   whole: he wades in it as he always did, and out of it stand the heads of the tufts round him, less far out. They lean, part and close as the others do, and where they lie flat
   the bare sheet is the lane. «normal» is as good as «sharp» near him, and this is as near as it gets. */
const FULL = { reach: 9, full: 5, hole: 5, keep: 1, stalks: 3, near: 1.5, every: 1, wide: 1.3 }, LEVELS = { sharp: FULL, normal: FULL, low: { reach: 4.4, full: 2.6, hole: 0, keep: 1, stalks: 0, near: 1.5, every: 1, wide: 1 } };
export const WIND = { a: [.031, .011, .11], b: [.009, -.044, .021], to: [.94, .34], lean: .3, tilt: .07 };
/** The gusts as a place paints them: at a point `at` (x, z in metres), with `gust` where they are now (tufts.gust). Both parts go from 0 to 1 and round again. A gust is over the
    point while the first is below .16 and the second below .6. */
export const GUSTS = (w = WIND) => `fract(vec2(dot(at, vec2(${w.a[0]}, ${w.a[1]})), dot(at, vec2(${w.b[0]}, ${w.b[1]}))) - gust)`;
const NOBODY = { position: new THREE.Vector3(0, 99, 0), matrixWorld: new THREE.Matrix4() };   /* no lens: a test */
const INNER = .52, SPECKS = 56, HOPPERS = 6, PATCH = 2, f = v => Number(v).toFixed(4);
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

export function createTufts({ map, grows, light = () => 1, y = 0, tall = 1.05, head = .34, lid = 0, far = [.8, .6, .2], floor = null, row = .4, pace = .56, wide = .58, spot = .4, stem = '#c9922e', shade = { times: [.64, .64, .64], plus: [.07, .06, .17] },
  wind = WIND, chaff = ['#fff3c8', '#f4cf5a', '#e2b13c'], hopper = '#6f7f3a', bird = { back: '#a8855c', wing: '#7a5c44', belly: '#f0e2c0' }, levels = LEVELS, on = {} }) {
  const field = createField({ cell: spot, grows, light }), across = field.n * spot;
  const numbers = new THREE.DataTexture(field.bytes, field.n, field.n, THREE.RGBAFormat, THREE.UnsignedByteType); numbers.magFilter = numbers.minFilter = THREE.LinearFilter; numbers.wrapS = numbers.wrapT = THREE.RepeatWrapping; numbers.needsUpdate = true;
  const hole = { value: new THREE.Vector3(0, 0, 1e3) }, gust = { value: new THREE.Vector2() };
  const U = { uField: { value: numbers }, uMid: { value: new THREE.Vector4() }, uGrid: { value: new THREE.Vector4(0, 0, 1 / across, 1 / across) }, uAir: { value: new THREE.Vector4(0, 0, 0, 1) }, uRing: { value: new THREE.Vector4(9, 1, .003, 0) },
    uNear: { value: new THREE.Vector4(1.5, 0, 1, 5) }, uFloor: { value: new THREE.Vector3() }, map: { value: map.picture } };

  /* Every tuft is where its cell of the world is, and what it looks like comes from the number of that cell: so the mesh may be laid anywhere, and the same ones stand there. Each is a
     card that stands some way across its row, and all of them lean with the wind a little. */
  const COMMON = `
    uniform sampler2D uField; uniform vec4 uMid, uGrid, uAir, uRing, uNear;
    vec2 dice, root, along; float high, away;
    vec2 hash(vec2 c) { vec3 p = fract(c.xyx * vec3(.1031, .103, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.xx + p.yz) * p.zy); }
    void tuft() {
      vec2 cell = uGrid.xy + position.xz; dice = hash(cell);
      root = (cell + .5 + (dice - .5) * vec2(.3, .5)) * vec2(${f(row)}, ${f(pace)});
      float turn = (dice.y - .5) * 2.4 + (mod(cell.x + cell.y, 2.) - .5) * .7;
      along = vec2(sin(turn), cos(turn)); high = ${f(tall)} * (.86 + .28 * dice.x); away = distance(root, uMid.xy);
    }
    /* How far it leans at a point of the ground: pressed by whoever walks (numbers), else with the gusts. */
    vec2 leans(vec2 base, vec4 n) {
      vec2 pressed = (n.xy * 255. - 128.) / 127., at = root, gust = uAir.xy, g = ${GUSTS(wind)};
      float blows = max(1. - clamp(g.x * 10. - 1., 0., 1.), clamp(g.x * 3.33 - 2.33, 0., 1.)) * clamp(g.y * 12.5, 0., 1.) * (1. - clamp(g.y * 12.5 - 6.5, 0., 1.)), sway = sin(uAir.z * 2.3 + root.x * .9 + root.y * 1.3);
      vec2 l = pressed + (vec2(${f(wind.to[0])}, ${f(wind.to[1])}) * (${f(wind.tilt)} + ${f(wind.lean)} * blows) + (dice.yx - .5) * .16 + vec2(sway, sway * .4) * (.03 + .05 * blows)) * (1. - min(1., length(pressed) * 1.4));
      return l * min(1., .97 / max(.001, length(l)));
    }
    /* A point s of the way up a stalk that leans by l: it bends more the higher up. */
    vec3 up(vec2 base, vec2 l, float s) { return vec3(base.x + l.x * high * s * s, ${f(y)} + high * s * mix(1., sqrt(1. - dot(l, l)), s), base.y + l.y * high * s * s); }
    /* Is it there at all, and how far has it sunk into the sheet: all of it in the hole, less and less towards the rim, so that none is ever seen to come or go. At the edge of a field
       nothing covers it: there each one is simply there or not, each from its own distance on, where the place's own cards go at the same time. */
    float sunk(vec4 n) {
      float under = step(.9, n.a), rim = clamp((away - uNear.w) * uRing.y, 0., 1.), lid = ${f(lid)};
      if (dice.y > uAir.w || away > uRing.x || under < .5 && away > uMid.z * (.74 + .26 * dice.x)) return -1.;
      /* And right before a lens that stands in it, it goes into the ground: nobody looks at the world through one stalk. */
      float near = 1. - smoothstep(uNear.x - .8, uNear.x, distance(vec3(root.x, ${f(y)} + high * .6, root.y), cameraPosition));
      return max(near * high, under * (high - lid + .03) * (1. - uMid.w * (1. - rim)) * step(.001, lid) + (1. - step(.001, lid)) * high * rim);
    }
    vec3 lit(vec4 n, float tone, out vec3 plus) { plus = vec3(${shade.plus.map(f)}) * (1. - n.z); return tone * mix(vec3(${shade.times.map(f)}), vec3(1.), n.z); }`;
  const GONE = 'gl_Position = vec4(0., 0., 2., 1.); return;', V0 = 1 - head / map.up;
  /* The heads: one colour for a whole card, handed on by its corners as it is (flat): a dot of it is then a look into the picture, one product and one sum. */
  const heads = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide, name: 'tufts heads',
    vertexShader: `${COMMON}
      varying vec2 vUv; flat varying vec3 vTint, vPlus;
      void main() {
        tuft();
        /* What it is and how it leans is asked where it stands, once for all of a card: all of it is there or none of it. */
        vec2 base = root + along * (uv.x * ${f(wide / 2)} * uNear.z); vec4 r = texture2D(uField, root * uGrid.zw), n = r; float down = sunk(r);
        if (down < 0. || r.a < .5) { ${GONE} }
        float s0 = 1. - ${f(head)} / high; vec2 l = leans(base, n);
        vec3 top = up(base, l, 1.), foot = up(base, l, s0); float cut = 0.;
        /* Ripe ears hang over, each its own way: so whoever looks down on them sees ears, and not the thin edges of cards. */
        top.xz += vec2(-along.y, along.x) * (step(.5, dice.x) * 2. - 1.) * (.1 + .16 * dice.y) * (1. - min(1., length(l) * 1.2));
        vec3 p = position.y > .5 ? top : foot;
        /* Under the sheet nobody sees it: what is not in the hole begins at the sheet, unless the lens is so low that it looks in under it. */
        if (position.y < .5 && r.a > .9 && away > uMid.z + .4) cut = clamp((${f(y + lid - .05)} + down - foot.y) / max(.001, top.y - foot.y), 0., 1.) * (1. - uRing.w);
        p = mix(p, top, cut); p.y -= down;
        vUv = vec2(dice.x * 7. + (uv.x * .5 + .5) * ${f(wide / map.across)} * uNear.z, mix(${f(V0)}, 1., max(position.y, cut)));
        /* Towards the rim it takes on the colour of the sheet it sinks into, and loses its own light and dark. */
        float fades = clamp((away - uNear.w) * uRing.y * 1.5, 0., 1.) * step(.9, r.a) * .8;
        vTint = lit(r, (.9 + .2 * dice.y) * (1. - .25 * length(r.xy * 2. - 1.)), vPlus) * (1. - fades); vPlus = vPlus * (1. - fades) + vec3(${far.map(f)}) * fades * mix(vec3(${shade.times.map(f)}), vec3(1.), r.z) + vec3(${shade.plus.map(f)}) * (1. - r.z) * fades;
        gl_Position = projectionMatrix * (viewMatrix * vec4(p, 1.));
      }`,
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; flat varying vec3 vTint, vPlus;\nvoid main() { vec4 c = texture2D(map, vUv); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb * vTint + vPlus, 1.); }'
  });
  /* The stalks, and the ground between them: colour only, no picture and nothing see-through, so a dot that something nearer has painted is not asked for again. A stalk is one
     thin triangle that stands on its point. The ground is a few squares of the world, there where something grows and as far as the sheet is open: the place's own ground under
     its sheet would be painted in every picture, seen or not. */
  const stalks = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide, name: 'tufts stalks',
    vertexShader: `${COMMON}
      uniform vec3 uFloor; varying vec3 vTint;
      void main() {
        vec3 plus;
        if (position.y > 1.5) {
          vec2 cell = floor(uMid.xy / ${f(PATCH)}) + position.xz, mid = (cell + .5) * ${f(PATCH)}; vec4 n = texture2D(uField, mid * uGrid.zw);
          if (n.a < .9 || distance(mid, uMid.xy) > uMid.z + ${f(PATCH * .75)}) { ${GONE} }
          vTint = lit(n, 1., plus) * uFloor + plus * .5; gl_Position = projectionMatrix * (viewMatrix * vec4((cell.x + uv.x) * ${f(PATCH)}, ${f(y + .003)}, (cell.y + uv.y) * ${f(PATCH)}, 1.)); return;
        }
        tuft();
        vec2 base = root + along * (uv.y * ${f(wide * .36)} * uNear.z + (dice.y - .5) * .1); vec4 n = texture2D(uField, base * uGrid.zw); float down = sunk(n);
        /* Only where one sees down between them: in the hole, or all round a lens that stands in it. */
        if (down < 0. || n.a < .5 || away > uMid.z + .5 && uRing.w < .5) { ${GONE} }
        float s = position.y * (1. - ${f(head * .6)} / high); vec3 p = up(base, leans(base, n), s); p.y -= down * position.y;
        /* It faces the lens, and is never thinner than a dot. */
        vec2 see = cameraPosition.xz - p.xz; p.xz += normalize(vec2(-see.y, see.x) + 1e-5) * uv.x * max(.018, uRing.z * distance(cameraPosition, p) * .65);
        vTint = lit(n, (.5 + .5 * position.y) * (.8 + .4 * fract(dice.x * 7. + uv.y * .37)), plus) * vec3(${rgb(stem).map(f)}) + plus;
        gl_Position = projectionMatrix * (viewMatrix * vec4(p, 1.));
      }`,
    fragmentShader: 'varying vec3 vTint;\nvoid main() { gl_FragColor = vec4(vTint, 1.); }'
  });

  /* The cells round the middle, from the nearest outwards: a weaker picture draws the first of them. */
  const most = Math.max(...Object.values(levels).map(l => l.reach)) + 1.2, cells = [];
  for (let j = -Math.ceil(most / pace) - 1; j <= Math.ceil(most / pace); j++) for (let i = -Math.ceil(most / row) - 1; i <= Math.ceil(most / row); i++) { const x = (i + .5) * row, z = (j + .5) * pace, r = Math.hypot(x, z); if (r < most) cells.push({ i, j, x, z, r }); }
  cells.sort((a, b) => a.r - b.r);
  const within = r => { const k = cells.findIndex(c => c.r > r); return k < 0 ? cells.length : k; }, QUAD = [0, 1, 2, 0, 2, 3];
  /** corners: [what goes into position.y, uv.x, uv.y] for each corner of one tuft. each(level): its triangles. first: corners that come before all tufts, with their triangles.
      Every step of the picture has a list of its own: what it does not draw is not even asked where it stands. */
  function build(material, corners, each, reach, name, order, first = { pos: [], uv: [], index: [] }) {
    const n = within(Math.max(...Object.values(levels).map(reach))), per = corners.length, from = first.pos.length / 3, pos = new Float32Array((from + n * per) * 3), uv = new Float32Array((from + n * per) * 2), index = [], lists = {};
    pos.set(first.pos); uv.set(first.uv);
    cells.slice(0, n).forEach((c, t) => corners.forEach(([up_, u, v], q) => { pos.set([c.i, up_, c.j], (from + t * per + q) * 3); uv.set([u, v], (from + t * per + q) * 2); }));
    /* every: 2: the black squares of a chessboard, or the white ones, whichever the world has under the middle now. */
    for (const [step, l] of Object.entries(levels)) { const list = odd => { const start = index.length, mine = each(l); index.push(...first.index); for (let t = 0, m = within(reach(l)); t < m; t++) if (odd < 0 || (cells[t].i + cells[t].j & 1) === odd) for (const q of mine) index.push(from + t * per + q); return [start, index.length - start]; }; lists[step] = (l.every ?? 1) < 2 ? Array(2).fill(list(-1)) : [list(0), list(1)]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(pos.length / 3 < 65536 ? Uint16Array.from(index) : Uint32Array.from(index), 1));
    const m = new THREE.Mesh(g, material); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.userData.lists = lists;
    return m;
  }
  const headsMesh = build(heads, [[0, -1, 0], [0, 1, 0], [1, 1, 0], [1, -1, 0]], () => QUAD, l => l.reach + .8, 'tufts heads', 1.2);
  /* The ground first, so that it is under what stands on it also for the card. Then up to three stalks for each tuft: its point, and the two corners of its top. */
  const ground = { pos: [], uv: [], index: [] }, wide_ = Math.ceil((Math.max(...Object.values(levels).map(l => l.hole)) + PATCH) / PATCH);
  if (floor) for (let j = -wide_; j <= wide_; j++) for (let i = -wide_; i <= wide_; i++) { const k = ground.pos.length / 3; ground.pos.push(i, 2, j, i, 2, j, i, 2, j, i, 2, j); ground.uv.push(0, 1, 1, 1, 1, 0, 0, 0); ground.index.push(...QUAD.map(q => k + q)); }
  const stalksMesh = build(stalks, [0, -1, 1].flatMap(k => [[0, 0, k], [1, -1, k], [1, 1, k]]), l => [0, 1, 2, 3, 4, 5, 6, 7, 8].slice(0, 3 * l.stalks), l => l.hole && l.stalks ? l.hole + 1.1 : 0, 'tufts stalks', 1.21, ground);

  /* ---------- What flies ---------- */
  /* Chaff and seeds, a few grasshoppers, one bird: small squares that face the lens, and six triangles. One thing to draw, and its corners are written only while something is in the air. */
  const SMALL = SPECKS + HOPPERS, corners = SMALL * 4 + 10, at = new Float32Array(corners * 3).fill(-9), tint = new Float32Array(corners * 3), S = new Float32Array(SMALL * 8), air = new THREE.BufferGeometry();   /* x y z vx vy vz age life */
  { const ix = []; for (let i = 0; i < SMALL; i++) ix.push(...QUAD.map(q => i * 4 + q)); const b = SMALL * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 4, b + 5, b + 6, b + 7, b + 8, b + 9);
    air.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)); air.setAttribute('color', new THREE.BufferAttribute(tint, 3).setUsage(THREE.DynamicDrawUsage)); air.setIndex(ix); }
  const flying = new THREE.Mesh(air, new THREE.ShaderMaterial({ side: THREE.DoubleSide, name: 'tufts flying', vertexShader: 'attribute vec3 color; varying vec3 vTint;\nvoid main() { vTint = color; gl_Position = projectionMatrix * (viewMatrix * vec4(position, 1.)); }', fragmentShader: 'varying vec3 vTint;\nvoid main() { gl_FragColor = vec4(vTint, 1.); }' }));
  flying.name = 'tufts flying'; flying.frustumCulled = false; flying.matrixAutoUpdate = false; flying.renderOrder = 1.25;
  const CHAFF = chaff.map(rgb), HOP = rgb(hopper), BIRD = { back: rgb(bird.back), wing: rgb(bird.wing), belly: rgb(bird.belly) }, lark = { on: false, t: 0, x: 0, y: 0, z: 0, vx: 0, vz: 0, k: 0 };
  let luck = 12345, inAir = 0, next = 0;
  const rnd = () => (luck = luck * 16807 % 2147483647) / 2147483647;
  /** One speck from there, that fast. kind 0: chaff, 1: something that jumps. */
  function speck(kind, x, y_, z, sx, sy, sz, life) {
    let i = -1; if (kind) { for (let k = SPECKS; k < SMALL; k++) if (S[k * 8 + 7] <= 0) { i = k; break; } } else { i = next; next = (next + 1) % SPECKS; }
    if (i < 0) return; if (S[i * 8 + 7] <= 0) inAir++;
    const o = i * 8; S[o] = x; S[o + 1] = y_; S[o + 2] = z; S[o + 3] = sx; S[o + 4] = sy; S[o + 5] = sz; S[o + 6] = 0; S[o + 7] = life;
  }
  const burst = (x, z, n, power, wx = 0, wz = 0) => { for (let k = 0; k < n; k++) { const a = rnd() * 6.283, r = rnd(); speck(0, x + Math.cos(a) * r * .4, y + tall * (.5 + .5 * rnd()), z + Math.sin(a) * r * .4, wx * .35 + Math.cos(a) * power * (.4 + r), power * (1 + 1.6 * rnd()), wz * .35 + Math.sin(a) * power * (.4 + r), .9 + rnd() * 1.1); } };
  /** A corner of the bird: so far ahead of its middle, so far to its side, so high, in its own lengths. */
  const P = (j, a, s, h) => { const b = SMALL * 12 + j * 3, k = lark.k; at[b] = lark.x + (lark.vx * a - lark.vz * s) * k; at[b + 1] = lark.y + h * k; at[b + 2] = lark.z + (lark.vz * a + lark.vx * s) * k; };
  function fly(dt, time, camera) {
    if (!inAir && !lark.on) { flying.visible = false; return; }
    const e = camera.matrixWorld.elements, eye = camera.position, beat = Math.floor(time * 10); flying.visible = true;
    for (let i = 0; i < SMALL; i++) {
      const o = i * 8, c = i * 12; if (S[o + 7] <= 0) continue;
      const hops = i >= SPECKS; S[o + 6] += dt;
      if (S[o + 6] >= S[o + 7] || S[o + 1] < y + .05) { S[o + 7] = 0; inAir--; at.fill(-9, c, c + 12); continue; }
      /* Chaff is light: it sinks slowly, the air holds it, and the wind takes it along. Whatever jumps is a stone that was thrown. */
      const drag = hops ? 0 : Math.min(1, dt * 2.2); S[o + 3] += (wind.to[0] * .7 - S[o + 3]) * drag; S[o + 5] += (wind.to[1] * .7 - S[o + 5]) * drag; S[o + 4] -= (hops ? 9 : 2.4 + S[o + 4] * 1.5) * dt;
      S[o] += S[o + 3] * dt; S[o + 1] += S[o + 4] * dt; S[o + 2] += S[o + 5] * dt;
      const px = S[o], py = S[o + 1], pz = S[o + 2], half = Math.max(.012, pixel.value * Math.hypot(px - eye.x, py - eye.y, pz - eye.z) * (hops ? 1.1 : (i % 3 ? .55 : 1.05)));
      const rx = e[0] * half, ry = e[1] * half, rz = e[2] * half, ux = e[4] * half, uy = e[5] * half, uz = e[6] * half;
      at[c] = px - rx - ux; at[c + 1] = py - ry - uy; at[c + 2] = pz - rz - uz; at[c + 3] = px + rx - ux; at[c + 4] = py + ry - uy; at[c + 5] = pz + rz - uz; at[c + 6] = px + rx + ux; at[c + 7] = py + ry + uy; at[c + 8] = pz + rz + uz; at[c + 9] = px - rx + ux; at[c + 10] = py - ry + uy; at[c + 11] = pz - rz + uz;
      const t = hops ? HOP : CHAFF[(i + beat) % 3 ? 1 + i % (CHAFF.length - 1) : 0]; for (let k = 0; k < 4; k++) tint.set(t, c + k * 3);   /* it turns in the air, and shines when the sun is on its flat side */
    }
    const b = SMALL * 12;
    if (lark.on) {
      /* Up out of the ears and away, low over them: two wings that beat, a body, a tail. */
      lark.t += dt; const rise = lark.t < .5 ? 2.2 : .35, pace_ = Math.min(8, 2.5 + lark.t * 5); lark.x += lark.vx * pace_ * dt; lark.z += lark.vz * pace_ * dt; lark.y += rise * dt;
      if (lark.t > 4.2) { lark.on = false; at.fill(-9, b, b + 30); } else {
        const flap = Math.floor(lark.t * 16) % 2 ? .75 : -.45; lark.k = Math.min(1, (4.2 - lark.t) * 2) * .12;
        P(0, 1, 0, .1); P(1, -.1, .32, 0); P(2, -1.3, 0, -.05); P(3, -.1, -.32, 0); P(4, .45, .2, .05); P(5, -.4, .2, .05); P(6, -.05, 1.25, flap); P(7, .45, -.2, .05); P(8, -.4, -.2, .05); P(9, -.05, -1.25, flap);
      }
    }
    air.attributes.position.needsUpdate = air.attributes.color.needsUpdate = true;
  }
  { const b = SMALL * 12; for (let j = 0; j < 10; j++) tint.set(j < 4 ? (j === 2 ? BIRD.wing : j ? BIRD.back : BIRD.belly) : BIRD.wing, b + j * 3); }

  /* ---------- Who walks ---------- */
  const group = new THREE.Group(), known = new Map(), PROBES = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)])];
  group.name = 'tufts'; group.matrixAutoUpdate = false; group.add(headsMesh, stalksMesh, flying); group.visible = false;
  /** Does anything grow within r metres of there? Asked of the place itself, so that it can be asked while the numbers sleep. */
  const close = (x, z, r) => { for (let k = 0; k < PROBES.length; k++) if (grows(x + PROBES[k][0] * r, z + PROBES[k][1] * r) >= .5 || k && grows(x + PROBES[k][0] * r / 2, z + PROBES[k][1] * r / 2) >= .5) return true; return false; };
  const STRIDE = .5, OFTEN = .13, BRUSH = { x: 0, z: 0, speed: 0, far: 0, first: false };   /* metres through it between two sounds of it, and never more seconds than that while he moves · what on.brush is told, the same object every time */
  let wake = 0, amid = 0, linger = 0, frame = 0, hops = 14 + rnd() * 20, flush = 40 + rnd() * 40;
  const t = {
    group, field, hole, gust, awake: false, steep: 0, levels,
    opens(material, { inner = INNER, squares = true } = {}) {
      const was = material.onBeforeCompile, key = material.customProgramCacheKey?.() ?? '';
      material.onBeforeCompile = function (s, r) {
        was?.call(this, s, r); s.uniforms.uHole = hole;
        s.vertexShader = `uniform vec3 uHole; varying vec2 vHole;\n${s.vertexShader.replace('void main() {', 'void main() {\nvHole = (position.xz - uHole.xy) * uHole.z;')}`;
        s.fragmentShader = `varying vec2 vHole;\n${s.fragmentShader.replace('void main() {', squares ? `void main() {\n{ vec2 q = mod(floor(gl_FragCoord.xy), 2.); if (dot(vHole, vHole) < ${f(inner)} + ${f((1 - inner) / 4)} * (2. * q.x + 3. * q.y - 4. * q.x * q.y + .5)) discard; }` : `void main() {\nif (dot(vHole, vHole) < ${f(inner)}) discard;`)}`;
      };
      material.customProgramCacheKey = () => `${key} opens ${inner} ${squares}`; material.needsUpdate = true;
      return material;
    },
    update(dt, time, crowd, camera = NOBODY, reading = false) {
      const mid = crowd[0], level = levels[detail.step] ?? levels.sharp; frame++;
      /* Is anybody in it, or about to be? He in the middle from two steps away, so that it stands there before he is in it; the others when they touch it, as far as the numbers reach. */
      let wanted = !!mid && close(mid.x, mid.z, 2.2);
      if (mid && !wanted) for (let i = 1; i < crowd.length && !wanted; i++) { const w = crowd[i]; wanted = Math.abs(w.x - mid.x) < across / 2 - 2 && Math.abs(w.z - mid.z) < across / 2 - 2 && close(w.x, w.z, .5); }
      linger = wanted ? .7 : Math.max(0, linger - dt);
      wake = clamp(wake + (wanted ? dt / .3 : linger > 0 ? 0 : -dt / .6));
      /* The sheet opens for him who is in it. Whoever goes along the edge of a field sees it as thick as it is from everywhere else: open, it was a few stalks before bare ground. */
      amid = clamp(amid + (mid && close(mid.x, mid.z, .45) ? dt / .22 : -dt / .5));
      if (!mid || !wake && !field.awake && !inAir && !lark.on) { if (t.awake) { t.awake = group.visible = false; hole.value.z = 1e3; known.clear(); } return; }
      t.awake = group.visible = true; field.move(mid.x, mid.z);
      for (let i = 0; i < crowd.length; i++) {
        const w = crowd[i]; let k = known.get(w); if (!k) known.set(w, k = { x: w.x, z: w.z, vx: 0, vz: 0, peak: 0, air: false, lay: false, seen: 0, sown: 0, gone: 0, since: 0 });
        const jx = w.x - k.x, jz = w.z - k.z, jumped = Math.hypot(jx, jz) > 2.5 || k.seen !== frame - 1, mix = Math.min(1, dt * 14);   /* put there: he did not go all that way */
        if (jumped || dt <= 0) k.vx = k.vz = 0; else { k.vx += (jx / dt - k.vx) * mix; k.vz += (jz / dt - k.vz) * mix; }
        k.x = w.x; k.z = w.z; k.seen = frame;
        const up_ = Math.max(0, (w.y ?? y) - y), deep = clamp(1 - up_ / (tall * .85)), far = Math.hypot(w.x - mid.x, w.z - mid.z), s = Math.hypot(k.vx, k.vz), here = far < across / 2 - 2 && grows(w.x, w.z) >= .5;
        if (far < across / 2 - 2) field.walk(w.x, w.z, k.vx, k.vz, deep, !!w.lying);
        if (up_ > .22) { k.air = true; k.peak = Math.max(k.peak, up_); } else if (k.air && up_ < .05) {
          if (here && !jumped) { const hard = clamp(k.peak / .6, .4, 1.6); field.ring(w.x, w.z, hard); burst(w.x, w.z, Math.round(5 * hard), 1.1, k.vx, k.vz); on.land?.({ x: w.x, z: w.z, hard, far }); }
          k.air = false; k.peak = 0;
        }
        if (!here || deep < .3) continue;
        if (w.lying && !k.lay) burst(w.x, w.z, 12, 1.5); k.lay = !!w.lying;
        /* A run shakes a little out of them, a sprint ploughs. */
        k.gone += s * dt; k.since += dt; if (s > .35 && (k.gone > STRIDE || k.since > OFTEN)) { k.gone = k.since = 0; BRUSH.x = w.x; BRUSH.z = w.z; BRUSH.speed = s; BRUSH.far = far; BRUSH.first = !i; on.brush?.(BRUSH); }
        k.sown += (Math.max(0, s - 3.6) * 1.6 + Math.max(0, s - 5.6) * 9) * dt;
        while (k.sown > 1) { k.sown--; speck(0, w.x + (rnd() - .5) * .7, y + tall * (.55 + .4 * rnd()), w.z + (rnd() - .5) * .7, k.vx * (.15 + .3 * rnd()) + (rnd() - .5) * 1.6, .9 + rnd() * 2.1, k.vz * (.15 + .3 * rnd()) + (rnd() - .5) * 1.6, 1 + rnd() * 1.2); }
        if (i || s < 2.5) continue;
        /* What lived in there, before him: now and then a few grasshoppers, and seldom a bird. */
        const fx = k.vx / s, fz = k.vz / s; hops -= s * dt; flush -= s * dt;
        if (hops < 0) { hops = 22 + rnd() * 38; for (let n = 2 + Math.floor(rnd() * 3); n--;) { const side = (rnd() - .5) * 2.6, a = 1.2 + rnd() * 1.4; speck(1, w.x + fx * a - fz * side, y + tall * .8, w.z + fz * a + fx * side, fx * (1.4 + rnd() * 1.6) - fz * side * .9, 2.6 + rnd() * 1.4, fz * (1.4 + rnd() * 1.6) + fx * side * .9, 2); } }
        if (flush < 0 && !lark.on) { flush = 150 + rnd() * 190; const side = rnd() < .5 ? -1 : 1, a = Math.atan2(fx, fz) + side * (.5 + rnd() * .5); Object.assign(lark, { on: true, t: 0, x: w.x + fx * 2.6 - fz * side * 1.2, y: y + tall * .7, z: w.z + fz * 2.6 + fx * side * 1.2, vx: Math.sin(a), vz: Math.cos(a) }); on.flush?.({ x: lark.x, y: lark.y, z: lark.z }); }
      }
      if (known.size > crowd.length) for (const [w, k] of known) if (k.seen !== frame) known.delete(w);
      field.step(dt); if (field.changed) { field.changed = false; numbers.needsUpdate = true; }
      /* What the cards are told. The hole opens as it wakes, and the wind goes in steps, as the place's own. */
      const eased = wake * wake * (3 - 2 * wake), full = level.full * eased;
      /* 27/12/2026. On a weak machine the sheet stays whole. Sitting down he could see its underside
         through the book. Open it for his wings too and lay down the stalks between him and the lens. */
      const open = Math.max(reading ? 4.5 : 0, level.hole * Math.min(eased, amid * amid * (3 - 2 * amid)));
      /* The middle of what is open lies a step from him towards the lens: so its rim is behind the lens, also on a screen that is held upright and sees the ground at its own feet. */
      const ex = camera.position.x - mid.x, ez = camera.position.z - mid.z, el = Math.hypot(ex, ez), step = el > .001 ? Math.min(1.2, el * .22) / el : 0, mx = mid.x + ex * step, mz = mid.z + ez * step;
      hole.value.set(mx, mz, 1 / Math.max(.01, open)); gust.value.set(Math.floor(time * 6) / 6 * wind.a[2], Math.floor(time * 6) / 6 * wind.b[2]);
      U.uMid.value.set(mx, mz, open, wake); U.uGrid.value.set(Math.floor(mid.x / row), Math.floor(mid.z / pace), 1 / across, 1 / across);
      U.uAir.value.set(gust.value.x, gust.value.y, Math.floor(time * 8) / 8, level.keep); U.uRing.value.set(level.reach, 1 / Math.max(.5, level.reach - full), pixel.value, 1); U.uNear.value.set(reading ? Math.max(level.near, Math.min(6, el + 2.2)) : level.near, 0, level.wide ?? 1, full);
      t.see(camera); fly(dt, time, camera);
    },
    /** What lives in there starts up before him now: for a tool that wants to see it, and not to wait a hundred metres for it. */
    spook() { hops = flush = -1; },
    /** What depends on where the lens stands: is it so low that it looks in under the sheet, and from which side the cards are drawn. update() says it; a tool that looks through a lens of its own says it again. */
    see(camera) {
      const eye = camera.position, mid = U.uMid.value, step = levels[detail.step] ? detail.step : 'sharp', level = levels[step];
      { const odd = U.uGrid.value.x + U.uGrid.value.y & 1, h = headsMesh.userData.lists[step][odd], k = stalksMesh.userData.lists[step][odd]; headsMesh.geometry.setDrawRange(h[0], h[1]); stalksMesh.geometry.setDrawRange(k[0], k[1]); }
      U.uRing.value.w = lid ? clamp((y + lid + .5 - eye.y) / .4) : 1; U.uRing.value.z = pixel.value; stalksMesh.visible = level.hole > 0;
      t.steep = clamp((Math.atan2(eye.y - y - tall / 2, Math.hypot(eye.x - mid.x, eye.z - mid.y)) - .5) / .5);
      /* From above one sees more of the ground between the stalks than there would be of real ground under real growth: it is lighter then, or the hole in the sheet is a dark disc. */
      if (floor) U.uFloor.value.set(floor.dark[0] + (floor.light[0] - floor.dark[0]) * t.steep, floor.dark[1] + (floor.light[1] - floor.dark[1]) * t.steep, floor.dark[2] + (floor.light[2] - floor.dark[2]) * t.steep);
    }
  };
  return t;
}

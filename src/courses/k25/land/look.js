/* How an automaton on the ground looks (floor.js). It is one thing that somebody built into the ground, of four materials: dark iron that holds
   everything, pale stone for the discs, brass for the arrows, and enamel for whatever carries a letter. A plate sits in an iron frame in its arrow,
   goes down a little under a foot and comes up again, and never lower than its frame. All of it is drawn in the measures of plan.js, on the page,
   and the group is turned once to lie in the world. From above it is the drawing of the exam.

   What it costs: the discs with their short names are one thing to draw, all arrows with the > one, everything that carries writing (plates, the
   plates with the names, sockets, the «?») one. With the lantern and the post a machine is at most twelve. Every letter and name is on one small
   sheet (createAtlas).

     createLook(game, plan) → { group, near, discs, arms, past, rails, plates, sockets, dents, set(list, now, whole), move, plate(from, letter), socket(from, letter), reel, lantern, post,
                                sand(k), awake, update(dt, time, far), now() }
     buildLook(game, plan) yields between pieces for a place being made next door.
     Every piece has fields that say how it wants to be, and update() brings it there. floor.js only sets them:
       post.colour(word, red) lights a slip where it hangs, or turns it red. null clears that colour
       disc    on named twice glow much gold words (then paint())   trod: somebody stands on it, it gives and a ring of light runs outwards
               lift spin hide: for discs.js, which brings them up out of the ground and turns them over
               A name of four letters or more is on an enamel plate at the rim (plan.label), where no foot and no lantern covers it, and is as
               large as the letters on the arrows. A short one (q_0) stands in the disc, and then the plate keeps the long one
               up: false: it is not there, only its place (plan.down). raise(): it comes up as something heavy that a spring lets go, sink(): it goes down again
       dents   for each of those places: on much. A round hollow in the ground with a dashed ring, dull. much 0…1: it can be used now, and the ring turns
       rail    on dim glow much   flow 0…1: light runs along its groove   light: metres from its tail where a lamp is now, or null   shine = -1: once along it
       plate   on side ('none' 'word' 'letter') word down glow dim   shake = 1: it does not count, it rattles in its frame and stays up
               g: a group that is where the plate is, for whoever writes on it himself. g.children[0].scale: how large it is beside size.plate
       socket  on empty to glow dim lit    to: its arrow lies somewhere, and the tile is gone, as on paper
       arms    the >: on id glow much      past: the same, only half there: where it was before
     move(w, v, { secs, high, done })   one arrow, of plan.rails, is lifted (high: so many metres), turned and set down as another one. Meanwhile neither of them is in set()
     awake     false: nobody is at work on it, and it lies there dull. true: its brass shines
     stroke(pts, width, { long, wide, edge, upto }) → a strip along points as a geometry (position, at, ink), for rails.js */
import { detail } from '../../../engine/pace.js';
import * as THREE from 'three';
import { steps } from '../../../engine/steps.js';
import { batch, fades, flat } from '../../../engine/batch.js';
import { sampleBatch, samples } from '../../../engine/samples.js';
import { steady } from '../../../engine/steady.js';
import { INK } from '../../../engine/ink.js';
import { dice, sheet, texture } from '../../../engine/paint.js';
import { block, loft, placed, pose } from '../../../engine/shapes.js';
import { lay as spell } from '../../../engine/writing.js';
import { along } from '../../../ui/drawing.js';
import { paint, pipe } from '../../../world/kit.js';
import { RISE, SLIP, lampWidth, short } from './plan.js';

export const TINT = { brass: '#eaae2c', stone: '#f1deb4', cream: '#fff0c8', hot: '#ffd21f', bad: '#f0412a', good: '#3fae58', sand: '#edb98a' };
/* PLATE: how high a plate stands, SINK: how far it goes down, BED: how high its frame is, RIM: how far the frame reaches round it. */
const DEEP = -.12;   /* where a disc is that is down: just under the ground */
const NOTCH = .26, PLATE = .1, SINK = .034, BED = .05, RIM = .075, FINE = 120, NONE = new THREE.Vector4(0, 0, 0, 0);
/** How high the plate with a name is, and the tile of a socket: floor.js makes steps of them, so that nobody's shoes sink in. */
export const TAG = BED + .035, TILE = .13;
const MOST = 32, DISCS = 24, CAPS = 160, PX = 64, FONT = 'Zero, Handjet, Commissioner, sans-serif';
const colour = c => new THREE.Color(c), ease = (now, to, dt, speed) => { const v = now + (to - now) * (1 - Math.exp(-dt * speed)); return Math.abs(v - to) < .002 ? to : v; };
const clock = { value: 0 };   /* one for every floor there is */
const vec4s = n => Array.from({ length: n }, () => new THREE.Vector4());
const known = new Map(), rgb = c => { if (!known.has(c)) known.set(c, colour(c)); return known.get(c); };
/** Something heavy on a spring: it goes to `to`, a little too far, and settles. o: { h, v } */
const spring = (o, to, dt, stiff = 520, damp = 24) => { const t = Math.min(dt, .03); o.v += ((to - o.h) * stiff - o.v * damp) * t; o.h += o.v * t; return o.h; };

/* ---------- Lines that lie on the ground ---------- */

/** A strip along points, with a black edge, and a point at its end if long > 0. upto: only the first so many metres of it. */
export function stroke(pts, width, { long = 0, wide = 0, edge = .07, upto = Infinity } = {}) {
  const gaps = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), whole = gaps.reduce((a, b) => a + b, 0), end = Math.max(.02, Math.min(whole, upto));
  if (long > end * .7) { wide *= end * .7 / long; long = end * .7; }
  const stop = end - long * .8, line = [pts[0]];
  let s = 0;
  for (let i = 0; i < gaps.length; i++) { s += gaps[i]; if (s >= stop - .01) break; line.push(pts[i + 1]); }
  const q = along(pts, stop); line.push([q.x, q.y]);
  const pos = [], at = [], ink = [];
  const put = (x, y, s, t, i) => { pos.push(x, 0, y); at.push(s, t); ink.push(i); };
  const side = (i, half) => {
    const a = line[Math.max(0, i - 1)], b = line[i], c = line[Math.min(line.length - 1, i + 1)], u = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    const d = i ? u(a, b) : u(b, c), e = i < line.length - 1 ? u(b, c) : d, mx = d[0] + e[0], my = d[1] + e[1], l = Math.hypot(mx, my) || 1, k = half / Math.max(.4, (mx * d[0] + my * d[1]) / l);
    return [-my / l * k, mx / l * k];
  };
  const body = (half, i, back) => {
    let s = 0, last = null;
    line.forEach((p, j) => {
      const [nx, ny] = side(j, half), far = j ? 0 : back, d = j ? null : side(0, 1);
      if (j) s += Math.hypot(p[0] - line[j - 1][0], p[1] - line[j - 1][1]);
      const x = p[0] - (d ? d[1] * far : 0), y = p[1] + (d ? d[0] * far : 0), now = [[x + nx, y + ny, s - far, half], [x - nx, y - ny, s - far, -half]];
      if (last) for (const v of [last[0], now[1], last[1], last[0], now[0], now[1]]) put(...v, i);
      last = now;
    });
  };
  const t = along(pts, end), b = along(pts, Math.max(0, end - long * .8)), l = Math.hypot(t.x - b.x, t.y - b.y) || 1, dx = long ? (t.x - b.x) / l : t.dx, dy = long ? (t.y - b.y) / l : t.dy;
  const tip = (grow, i) => {
    const half = wide / 2, slope = Math.hypot(half, long), front = grow * slope / half, base = long + grow, w = half * (long + front + grow) / long;
    const X = t.x + dx * front, Y = t.y + dy * front, x = t.x - dx * base, y = t.y - dy * base;
    /* Its back is cut in, so that from any side it is an arrow and not only a triangle. */
    const cut = base - NOTCH * long - (i ? grow * 1.6 : 0), cx = t.x - dx * cut, cy = t.y - dy * cut;
    put(x - dy * w, y + dx * w, end - long, w, i); put(X, Y, end, 0, i); put(cx, cy, end - cut, 0, i);
    put(cx, cy, end - cut, 0, i); put(X, Y, end, 0, i); put(x + dy * w, y - dx * w, end - long, -w, i);
  };
  /* The point is drawn a little shorter, so that with its edge it still ends where the line ends. */
  if (long) { const e = edge * Math.hypot(wide / 2, long) / (wide / 2); t.x -= dx * e; t.y -= dy * e; }
  body(width / 2 + edge, 1, edge); if (long) tip(edge, 1);
  body(width / 2, 0, 0); if (long) tip(0, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(at, 2)); g.setAttribute('ink', new THREE.Float32BufferAttribute(ink, 1));
  return g;
}

/** The same strip as two layers of corners: the brass, and the iron it lies in. */
function strip(pts, width, o = {}) {
  const out = [[], []], g = stroke(pts, width, { ...o, edge: o.edge ?? .085 }), p = g.attributes.position.array, a = g.attributes.at.array, k = g.attributes.ink.array;
  for (let i = 0; i < k.length; i++) out[k[i]].push(p[i * 3], p[i * 3 + 2], a[i * 2], a[i * 2 + 1]);
  g.dispose();
  return out;
}
/** Strips [{ layers, slot, length }] as one geometry. length 0: a plain line without a groove, like the >. */
function woven(list, heights = [.022, .014]) {
  const pos = [], at = [], of = [];
  for (const layer of [1, 0]) for (const o of list) { const v = o.layers[layer]; for (let i = 0; i < v.length; i += 4) { pos.push(v[i], heights[layer], v[i + 1]); at.push(v[i + 2], v[i + 3], o.length); of.push(layer, o.slot); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('of', new THREE.Float32BufferAttribute(of, 2));
  return g;
}

/** Brass in iron. For each strip, by its slot: A alpha, dim, flow · B the colour of its glow and how much · C where a lamp is on it, in metres. */
const brass = (half = .25, long = 1.25) => steady(new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  uniforms: { time: clock, sleep: { value: 0 }, wide: { value: half }, tip: { value: long }, tint: { value: colour(TINT.brass) }, deep: { value: colour('#a8691a') }, dark: { value: colour(INK) }, dull: { value: colour('#bd8f62') }, A: { value: vec4s(MOST) }, B: { value: vec4s(MOST) }, C: { value: vec4s(MOST) } },
  vertexShader: `attribute vec3 at; attribute vec2 of; uniform vec4 A[${MOST}], B[${MOST}], C[${MOST}]; varying vec3 p; varying float layer; flat varying vec4 a, b, c;
    void main() { p = at; layer = of.x; int i = int(of.y + .5); a = A[i]; b = B[i]; c = C[i]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float time, sleep, wide, tip; uniform vec3 tint, deep, dark, dull; varying vec3 p; varying float layer; flat varying vec4 a, b, c;
    void main() {
      if (a.x < .01) discard;
      /* A bar of brass: a groove down its middle, one shoulder in the light from the top left of the picture and the other in its own shade. */
      float t = abs(p.y), e = fwidth(p.y), body = step(.001, p.z) * step(p.x, p.z - tip * .8), groove = (1. - smoothstep(wide * .3 - e, wide * .3 + e, t)) * step(.001, p.z);
      vec2 across = vec2(dFdx(p.y), dFdy(p.y)); float lit = dot(across / (length(across) + 1e-6), vec2(-.55, .83)) * sign(p.y), shoulder = smoothstep(wide * .62 - e, wide * .62 + e, t) * body;
      vec3 k = mix(tint, b.rgb, b.a * .8);
      k = mix(k, lit > 0. ? mix(k, vec3(1., .98, .8), .6) : k * vec3(.74, .66, .6), shoulder * min(1., abs(lit) * 2.5));
      k = mix(k, k * vec3(.7, .58, .42), groove * .85);
      float s = p.x / .5 - time * 3., w = fwidth(s), f = fract(s), dash = smoothstep(0., w, f) * (1. - smoothstep(.45, .45 + w, f)) * (1. - smoothstep(.5, 1.2, w));
      k = mix(k, vec3(1., .98, .82), groove * dash * a.z);
      k = mix(k, vec3(1., .99, .88), exp(-pow((p.x - c.x) * 1.4, 2.)) * .9);
      k = mix(k, dull, max(a.y * .85, sleep * .5));
      if (layer > .5) k = mix(dark, dull * .6, a.y * .75);
      gl_FragColor = vec4(k, a.x);
    }`
}));

/* ---------- Every letter and name of one machine, on one sheet ---------- */

/** Words round x, y on a canvas, as game.writing writes them: k pixels are a metre, size is the height of a line, never wider than most.
    gap: so much of the size between two letters, for what is read from far above: there the letters of a word run into each other. */
function scribe(g, k, text, x, y, size, most = 0, gap = 0) {
  const wide = (t, s) => { g.font = `700 64px ${FONT}`; return g.measureText(t).width * s / 64; }, measure = (t, s) => wide(t, s) + gap * s * [...t].length, rows = String(text).split('\n');
  let lines = rows.map(t => spell(t, size, measure)), w = Math.max(...lines.map(l => l.w));
  if (most && w > most) { size *= most / w; lines = rows.map(t => spell(t, size, measure)); }
  g.textBaseline = 'alphabetic'; g.lineCap = 'butt';
  lines.forEach((l, n) => {
    const x0 = x - l.w / 2, base = y - (lines.length - 1) * size * 1.08 / 2 + size * .35 + n * size * 1.08;
    for (const b of l.bits) {
      const X = (x0 + b.x) * k, Y = (base - b.up) * k;
      if (b.sign) { const u = .051 * b.size * k; g.save(); g.translate(X + u / 2, Y - 16.3 * u); g.scale(u, u); g.lineWidth = Math.max(2.1, 1.1 / u); g.stroke(new Path2D(b.sign.d)); g.restore(); }
      else { let u = X + gap * b.size * k / 2; const em = b.size; for (const c of gap ? b.t : [b.t]) { const w = wide(c, em); g.font = `700 ${em * k}px ${FONT}`; g.fillText(c, u, Y); u += (w + gap * em) * k; } }
      if (b.bar) g.fillRect(X, Y - .87 * b.size * k, b.w * k, .075 * b.size * k);
      if (b.head) g.fillRect(X, Y + .1 * b.size * k, b.w * k, .075 * b.size * k);
    }
  });
}
/** cell(key, w, h, draw) → where a picture of w × h metres is on the sheet, a Vector4 that stays true. draw(g, k): red is ink, green is yellow paint. */
function createAtlas() {
  const W = 512, cells = new Map(), canvas = sheet(W, 16), map = new THREE.CanvasTexture(canvas);
  map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.name = 'floor letters';   /* read from the side as well, where it lies nearly flat before the eye */
  map.format = THREE.RGFormat;   /* ink and paint is all there is on it: half the memory, and a region has several of them */
  let x = 2, y = 2, row = 0, H = 16, dirty = false, grew = false;
  function cell(key, w, h, draw) {
    if (cells.has(key)) return cells.get(key).rect;
    const pw = Math.min(W - 4, Math.ceil(w * PX)), ph = Math.ceil(h * PX);
    if (x + pw + 2 > W) { x = 2; y += row + 4; row = 0; }
    const c = { x, y, w: pw, h: ph, k: pw / w, draw, rect: new THREE.Vector4() };
    cells.set(key, c); x += pw + 4; row = Math.max(row, ph);
    if (y + row + 2 > H) { H = Math.ceil((y + row + 2) / 16) * 16; grew = true; }
    for (const o of cells.values()) o.rect.set(o.x / W, 1 - o.y / H, (o.x + o.w) / W, 1 - (o.y + o.h) / H);
    dirty = true;
    return c.rect;
  }
  /** Whatever is new, or only one more cell of it → true: that was all. The floor itself paints only while one is near it, but all its letters at once are a moment one feels on a weak
      computer: so while the place is made ready they are painted one by one (game/next.js). */
  let left = null; const paint = map.userData.paint = one => {
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (dirty) { dirty = false; if (canvas.height !== H) { canvas.height = H; map.dispose(); } g.fillStyle = '#000'; g.fillRect(0, 0, W, H); left = [...cells.values()]; }
    if (!left) return true;
    while (left.length) { const c = left.shift(); g.save(); g.beginPath(); g.rect(c.x, c.y, c.w, c.h); g.clip(); g.translate(c.x, c.y); g.fillStyle = g.strokeStyle = '#f00'; c.draw(g, c.k); g.restore(); if (one && left.length) { g.getImageData(0, 0, 1, 1); return false; } }
    left = null; map.needsUpdate = true; return true;
  };
  /* A letter that was drawn before its font had arrived is drawn again. */
  if (typeof document !== 'undefined') document.fonts?.ready?.then(() => { dirty = true; });
  /** The sheet has become higher since this was last asked: whoever copied a place on it has to copy it again. */
  return { map, cell, paint, grown() { const yes = grew; grew = false; return yes; } };
}

/* ---------- Discs ---------- */
let stone = null;
const grain = () => stone ??= texture(paint(48, 48, ['#ffffff', '#f3ece0', '#e4d9c8', '#d3c5b1'], (g, w, h) => {
  const rnd = dice(5);
  g.fillStyle = '#f6efe4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { g.globalAlpha = .5; g.fillStyle = i % 3 ? '#e4d9c8' : '#d3c5b1'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 4, .6 + rnd() * 2, rnd() * 3, 0, 7); g.fill(); }
}, { grain: 16 }));

/** All discs as one geometry. q: where a corner is on its own disc, and whether it is of the wall. home: the middle of the disc, and which one it is. */
function plinths(states, r, sides = 32) {
  const pos = [], q = [], home = [];
  states.forEach((s, i) => {
    const put = (a, d, y, wall) => { const x = Math.sin(a) * d, z = Math.cos(a) * d; pos.push(s.x + x, y, s.y + z); q.push(x, z, wall); home.push(s.x, s.y, Math.min(i, DISCS - 1)); };
    for (let n = 0; n < sides; n++) {
      const a = n / sides * 2 * Math.PI, b = (n + 1) / sides * 2 * Math.PI, R = r + .06;
      put(0, 0, RISE, 0); put(a, r, RISE, 0); put(b, r, RISE, 0);
      put(a, R, 0, 1); put(b, R, 0, 1); put(b, r, RISE, 1); put(a, R, 0, 1); put(b, r, RISE, 1); put(a, r, RISE, 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('home', new THREE.Float32BufferAttribute(home, 3));
  return g;
}
/** For each disc: T lift, spin, size, how far it has given · G the colour of its light and how much · H the colour between its two rings, and how much of
    the second ring is there · N where its name is on the sheet · J how much of the name is there, how far the ring of light has run (below 0: none),
    and how wide and high the name is written. box: where the middle of a name is on its disc. */
const stoneware = (r, sheet, box) => steady(new THREE.ShaderMaterial({
  uniforms: { r: { value: r }, sleep: { value: 0 }, map: { value: grain() }, sheet: { value: sheet }, box: { value: box }, tint: { value: colour(TINT.stone) }, dark: { value: colour(INK) }, T: { value: vec4s(DISCS) }, G: { value: vec4s(DISCS) }, H: { value: vec4s(DISCS) }, N: { value: vec4s(DISCS) }, J: { value: vec4s(DISCS) } },
  vertexShader: `attribute vec3 q, home; uniform vec4 T[${DISCS}], G[${DISCS}], H[${DISCS}], N[${DISCS}], J[${DISCS}]; varying vec3 p; flat varying vec4 g, h, n, j;
    void main() {
      int i = int(home.z + .5); vec4 t = T[i]; p = q; g = G[i]; h = H[i]; n = N[i]; j = J[i];
      vec3 l = vec3(q.x, position.y - t.w * step(.01, position.y), q.y) * t.z;
      float c = cos(t.y), s = sin(t.y); l.yz = vec2(l.y * c - l.z * s, l.y * s + l.z * c);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(home.x + l.x, l.y + t.x, home.y + l.z, 1.);
    }`,
  fragmentShader: `uniform float r, sleep; uniform sampler2D map, sheet; uniform vec3 tint, dark; uniform vec2 box; varying vec3 p; flat varying vec4 g, h, n, j;
    float band(float d, float a, float b, float e) { return smoothstep(a - e, a + e, d) * (1. - smoothstep(b - e, b + e, d)); }
    void main() {
      float d = length(p.xy) / r, e = fwidth(d) * .6, turn = fract(atan(p.x, -p.y) / 6.2831853 + 1.);
      vec3 c = tint * mix(vec3(1.), texture2D(map, p.xy * .42).rgb, .6) * (1. - .16 * sleep);
      c = mix(c, g.rgb, g.a * (.14 + .86 * smoothstep(.4, .9, d)));
      /* The stone lies in its collar: light on the edge that looks to the top left, shade under the one opposite. */
      float lit = dot(p.xy / (length(p.xy) + 1e-5), vec2(-.55, -.83));
      c = mix(c, lit > 0. ? vec3(1., .98, .9) : c * vec3(.62, .55, .52), band(d, .85, .93, e) * min(1., abs(lit) * 1.6) * .75);
      if (j.y >= 0.) c = mix(c, vec3(1., .97, .74), band(d, j.y - .2, j.y, e * 2.) * (1. - j.y * j.y) * .9);
      vec2 u = (p.xy - box) / j.zw + .5, v = clamp(u, 0., 1.);
      c = mix(c, dark, smoothstep(.25, .6, texture2D(sheet, vec2(mix(n.x, n.z, v.x), mix(n.y, n.w, v.y)), -.9).r) * step(abs(u.x - .5), .5) * step(abs(u.y - .5), .5) * j.x * (1. - .3 * sleep));
      float there = step(turn, h.a);
      c = mix(c, h.rgb, there * band(d, .815, .94, e));
      c = mix(c, dark, there * band(d, .765, .82, e));
      c = mix(c, dark, smoothstep(.925 - e, .925 + e, d));
      gl_FragColor = vec4(mix(c, dark, p.z), 1.);
    }`
}));

/** The places where a disc can still come up. It lies on whatever ground there is: only shade and light, and a ring in dashes, as everything that is missing. V: how much
    of it is there, how strongly it calls, and how far its ring has turned. */
function hollows(list, r) {
  const pos = [], q = [], of = [];
  list.forEach((s, i) => { for (let n = 0; n < 28; n++) for (const k of [null, n, n + 1]) { const a = (k ?? 0) / 28 * 2 * Math.PI, d = k === null ? 0 : r + .1, x = Math.sin(a) * d, z = Math.cos(a) * d; pos.push(s.x + x, 0, s.y + z); q.push(x, z); of.push(i); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('of', new THREE.Float32BufferAttribute(of, 1));
  return g;
}
const hollow = (r, n) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { r: { value: r }, dark: { value: colour('#4b2a22') }, light: { value: colour('#fff0cf') }, hot: { value: colour(TINT.hot) }, V: { value: vec4s(n) } },
  vertexShader: `attribute vec2 q; attribute float of; uniform vec4 V[${n}]; varying vec2 p; varying vec4 v; void main() { p = q; v = V[int(of + .5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float r; uniform vec3 dark, light, hot; varying vec2 p; varying vec4 v;
    void main() {
      float d = length(p) / r, e = fwidth(d), lit = dot(p / (length(p) + 1e-5), vec2(-.55, -.83)), in_ = 1. - smoothstep(1. - e, 1. + e, d);
      if (v.x < .01) discard;
      /* The wall towards the light is in its own shade, and the one opposite catches it. */
      vec4 c = vec4(dark, .17 * in_);
      float wall = smoothstep(.72, 1., d) * in_;
      c.a += wall * max(0., lit) * .42;
      c = mix(c, vec4(light, .6), wall * max(0., -lit) * .55);
      float rim = smoothstep(.955 - e, .955 + e, d) * (1. - smoothstep(1.02 - e, 1.02 + e, d)); c = mix(c, vec4(dark, .62), rim);
      float a = atan(p.x, -p.y) / 6.2831853 * 13. + v.z, w = fwidth(a), f = fract(a), dash = smoothstep(0., .08, f) * (1. - smoothstep(.55, .63, f)), ring = smoothstep(.7 - e, .7 + e, d) * (1. - smoothstep(.79 - e, .79 + e, d)) * dash;
      c = mix(c, vec4(hot, .34), v.y * in_ * (1. - rim) * .8);
      c = mix(c, mix(vec4(dark, .55), vec4(hot, 1.), v.y), ring);
      c = mix(c, vec4(hot, 1.), rim * v.y * v.y * .8);
      gl_FragColor = vec4(c.rgb, c.a * v.x);
    }`
});

/* ---------- Whatever carries a letter: a box, with its picture on top ---------- */
function crate() {
  const pos = [], nor = [], uv = [], face = (n, ...c) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...c[i].slice(0, 3)); nor.push(...n); uv.push(c[i][3] ?? 0, c[i][4] ?? 0); } };
  face([0, 1, 0], [-.5, 1, -.5, 0, 0], [-.5, 1, .5, 0, 1], [.5, 1, .5, 1, 1], [.5, 1, -.5, 1, 0]);
  face([0, 0, 1], [-.5, 0, .5], [.5, 0, .5], [.5, 1, .5], [-.5, 1, .5]); face([0, 0, -1], [.5, 0, -.5], [-.5, 0, -.5], [-.5, 1, -.5], [.5, 1, -.5]);
  face([1, 0, 0], [.5, 0, .5], [.5, 0, -.5], [.5, 1, -.5], [.5, 1, .5]); face([-1, 0, 0], [-.5, 0, -.5], [-.5, 0, .5], [-.5, 1, .5], [-.5, 1, -.5]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/** `most` of these boxes in one shape. Without a graphics card every one of an InstancedMesh costs as much as a thing of its own, and there are up to thirty on a floor.
    → { g, put(i, matrix, cell, coat), done(count) }: a box that has not changed since the last picture is not written again. cell, coat: four numbers */
function boxes(most) {
  const one = crate(), P = one.attributes.position.array, V = P.length / 3, g = new THREE.BufferGeometry(), was = new Float32Array(most * 24).fill(NaN), now = new Float32Array(24), often = (a, n) => { const out = new Float32Array(most * V * n); for (let i = 0; i < most; i++) out.set(a, i * V * n); return new THREE.BufferAttribute(out, n); }, own = n => new THREE.BufferAttribute(new Float32Array(most * V * n), n).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', own(3)); g.setAttribute('normal', often(one.attributes.normal.array, 3)); g.setAttribute('uv', often(one.attributes.uv.array, 2)); g.setAttribute('cell', own(4)); g.setAttribute('coat', own(4));
  const { position, cell, coat } = g.attributes; let lo = most, hi = -1;
  return {
    g,
    put(i, m, a, b) {
      now.set(m.elements); now.set(a, 16); now.set(b, 20); let same = true; for (let k = 0; k < 24; k++) if (was[i * 24 + k] !== now[k]) { same = false; break; } if (same) return;
      was.set(now, i * 24); lo = Math.min(lo, i); hi = Math.max(hi, i);
      for (let v = 0, o = i * V; v < V; v++, o++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; for (let k = 0; k < 3; k++) position.array[o * 3 + k] = now[k] * x + now[k + 4] * y + now[k + 8] * z + now[k + 12]; cell.array.set(a, o * 4); coat.array.set(b, o * 4); }
    },
    done(count) { g.setDrawRange(0, count * V); if (hi >= 0) for (const a of [position, cell, coat]) { a.addUpdateRange(lo * V * a.itemSize, (hi - lo + 1) * V * a.itemSize); a.needsUpdate = true; } lo = most; hi = -1; }
  };
}
/** coat: its colour, and how strong the ink on it is. Below 0 there is no box, only the marks, and −1 − k says how strong they are. */
const enamel = sheet => steady(new THREE.ShaderMaterial({
  side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { sheet: { value: sheet }, sleep: { value: 0 }, dark: { value: colour(INK) }, hot: { value: colour(TINT.hot) }, ground: { value: colour('#d9b48c') } },
  vertexShader: `attribute vec4 cell, coat; varying vec2 at; flat varying vec4 where, paint; varying vec3 n;
    void main() { at = uv; where = cell; paint = coat; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D sheet; uniform float sleep; uniform vec3 dark, hot, ground; varying vec2 at; flat varying vec4 where, paint; varying vec3 n;
    void main() {
      float top = step(.5, n.y);
      vec3 c = paint.rgb * (.72 + .28 * max(0., n.y) + .08 * n.z) * (1. - .14 * sleep);
      vec4 m = texture2D(sheet, vec2(mix(where.x, where.z, at.x), mix(where.y, where.w, at.y)), -.9) * step(where.x + 1e-5, where.z);
      vec2 px = min(at, 1. - at) / (fwidth(at) + 1e-6); float line = min(px.x, px.y);
      if (paint.a < 0.) {
        float k = -1. - paint.a;
        if (top < .5 || max(m.r, m.g) < .45) discard;
        c = m.r > m.g ? mix(ground * .78, dark, k) : mix(ground * 1.06, hot, k);
      } else {
        c = mix(c, vec3(1.), top * step(line, 1.) * .5 * step(.5, paint.a));   /* the edge of the enamel catches the light */
        c = mix(c, dark, top * smoothstep(.25, .6, m.r) * paint.a);
      }
      gl_FragColor = vec4(c, 1.);
    }`
}));

/** A soft light: on the ground under the lantern, and in front of a lamp that burns. */
const halo = tint => steady(new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tint: { value: colour(tint) }, much: { value: 0 } },
  vertexShader: 'varying vec2 p; void main() { p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform vec3 tint; uniform float much; varying vec2 p; void main() { float k = max(0., 1. - length(p)); gl_FragColor = vec4(tint * k * k * much, 1.); }'
}));
const shade = ([, ny, nz]) => { const k = .74 + .26 * Math.max(0, ny) + .08 * nz; return [k, k * .98, k * 1.02]; };
/** Parts [shape, colour] as one thing with a black outline. */
function thing(parts, line = .025) { const b = batch(shade), m = flat(); for (const [s, tint, o] of parts) b.add(s, m, { tint, line: true, ...o }); return sampleBatch(b.build({ line })); }

export function createLook(game, plan) { return steps(buildLook(game, plan)); }
export function* buildLook(game, plan) {
  const sign = plan.sign ?? (l => l), spoken = plan.words ?? (t => t), down = plan.down ?? new Set();
  const { r, s, size } = plan, group = new THREE.Group(), near = new THREE.Group(), P = size.plate, atlas = createAtlas(), small = Math.max(s, .62);
  /* Local x and z are x and y of the page. */
  group.position.y = plan.y; group.rotation.y = plan.face - Math.PI; group.name = 'floor'; group.add(near);
  const lay = (g, m, x = 0, y = 0, z = 0, order = 0, into = group) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = order; into.add(o); return o; };
  /* Shapes that change, and discs that the shader lifts, are asked whether the whole floor is in the picture. */
  const all = new THREE.Sphere(new THREE.Vector3(plan.box.x, 1, plan.box.y), Math.hypot(plan.box.w, plan.box.h) / 2 + 4), whole = g => { g.boundingSphere = all; return g; };
  const glow = (v, tint, much, dt, speed = 10) => { if (tint) { const c = rgb(tint); v.set(c.r, c.g, c.b, v.w); } v.w = ease(v.w, much, dt, speed); };
  const me = { awake: true };
  let sleep = 0;

  /* ---------- Discs, their names, the > ---------- */
  const discs = new Map(), M = stoneware(r, atlas.map, new THREE.Vector2(0, r * .2)), U = M.uniforms, stones = plan.states.length ? lay(whole(plinths(plan.states, r)), M) : null;
  plan.states.forEach((q, n) => {
    const i = Math.min(n, DISCS - 1), d = { id: q.id, on: true, k: 1, twice: false, ring: 0, glow: null, much: 0, gold: TINT.brass, named: true, words: q.name, trod: false, was: false, wave: -1, give: { h: 0, v: 0 }, lift: 0, spin: 0, hide: false, cell: NONE, up: !down.has(q.id), rise: { h: down.has(q.id) ? DEEP : 0, v: 0 } };
    /* q_0 is read from as far as a whole word: what is short is written large. */
    const tag = plan.label(q.id);
    d.paint = () => {
      const all = String(d.words ?? ''), brief = short(all), words = tag && !brief ? '' : all, w = d.w = r * (brief ? .9 : 1.46), h = d.h = r * (brief ? .74 : .5);
      d.cell = words.trim() ? atlas.cell(`name ${words}`, w, h, (g, k) => scribe(g, k, words, w / 2, h / 2, r * (brief ? .62 : .42), w * .96, brief ? 0 : .04)) : NONE;
      d.tag = tag ? brief ? q.name : spoken(all) : null;
    };
    d.raise = () => { if (!d.up) Object.assign(d, { up: true, wave: 0, rise: { h: -RISE, v: 1.9 } }); };
    d.sink = () => { d.up = false; };
    d.sign = { show() {}, remove() {} }; d.tagged = 0; d.at = tag && { x: tag.x, y: tag.y }; d.to = tag;
    d.paint();
    d.update = dt => {
      d.k = ease(d.k, d.on ? 1 : 0, dt, 9);
      if (d.trod && !d.was) d.wave = 0;
      d.was = d.trod; if (d.wave >= 0 && (d.wave += dt * 2.4) > 1.2) d.wave = -1;
      d.ring = d.twice ? Math.min(1, d.ring + dt * 1.8) : Math.max(0, d.ring - dt * 3);
      if (down.has(q.id)) spring(d.rise, d.up ? 0 : DEEP, dt, 210, d.up ? 13 : 26);
      const gone = !d.up && d.rise.h < DEEP + .01, still = d.up && Math.abs(d.rise.h) < .03;
      U.T.value[i].set(d.lift + d.rise.h, d.spin, d.hide || gone ? 0 : d.k, Math.max(0, spring(d.give, d.trod ? 1 : 0, dt)) * .03);
      glow(U.G.value[i], d.glow, d.glow ? d.much : 0, dt);
      const c = rgb(d.gold); U.H.value[i].set(c.r, c.g, c.b, d.ring); U.N.value[i].copy(d.cell); U.J.value[i].set(d.on && d.named && d.k > .9 ? 1 : 0, d.wave, d.w, d.h);
      /* Its name, on a plate of its own in an iron frame that reaches under the collar of the disc. */
      d.tagged = ease(d.tagged, tag && d.tag && d.on && d.named && !d.hide && !d.lift && still ? 1 : 0, dt, 12);
      if (d.tagged > .02) {
        const k = d.tagged; d.at.x = ease(d.at.x, d.to.x, dt, 9); d.at.y = ease(d.at.y, d.to.y, dt, 9);
        X.makeScale((tag.w + .14) * k, BED, tag.h + .14).setPosition(d.at.x, 0, d.at.y); cap(X, iron, null, 0);
        X.makeScale(tag.w * k, TAG, tag.h).setPosition(d.at.x, 0, d.at.y); cap(X, cream, null, 1, atlas.cell(`tag ${d.tag}`, tag.w, tag.h, (g, n) => scribe(g, n, d.tag, tag.w / 2, tag.h / 2, tag.h * (plan.rows === 2 ? .49 : .96), tag.w * .95, .06)));
      }
    };
    d.now = () => { d.rise.h = d.up ? 0 : DEEP; d.rise.v = 0; d.k = d.on ? 1 : 0; d.ring = d.twice ? 1 : 0; d.give.h = d.give.v = 0; d.wave = -1; d.tagged = tag && d.tag && d.on && d.named && d.up ? 1 : 0; if (tag) Object.assign(d.at, { x: d.to.x, y: d.to.y }); };
    discs.set(q.id, d);
  });

  /* ---------- The places where a disc is not up yet ---------- */
  const pits = plan.states.filter(q => down.has(q.id)), H = pits.length ? hollow(r, pits.length) : null, basin = H && lay(hollows(pits, r), H, 0, .018, 0, 0);
  const dents = new Map(pits.map((q, i) => {
    const d = { id: q.id, on: true, much: 0, k: 1, glow: 0, turn: i * .37 };
    d.update = dt => { d.k = ease(d.k, d.on ? 1 : 0, dt, 9); d.glow = ease(d.glow, d.much, dt, 9); d.turn += dt * d.glow * 1.1; H.uniforms.V.value[i].set(d.k, d.glow, d.turn, 0); };
    d.now = () => { d.k = d.on ? 1 : 0; d.glow = d.much; };
    return [q.id, d];
  }));

  yield;
  /* ---------- Arrows: all of them one thing to draw ---------- */
  const rails = new Map(), gone = new Set(), free = Array.from({ length: MOST - 2 }, (_, i) => MOST - 3 - i), B = brass(size.rail / 2, size.head.long), tracks = lay(whole(new THREE.BufferGeometry()), B, 0, 0, 0, 1);
  /* The brass and its rim are flat on the floor. From a hill many of their triangles lie
     between two rows of dots. Every one left is drawn twice, once from each side. */
  samples(tracks);
  const shape = (w, upto) => strip(w.pts, size.rail, { long: size.head.long, wide: size.head.wide * (w.loop ? .82 : 1), upto });
  let stale = true;
  const [arms, past] = [0, 1].map(dim => {
    const o = { on: false, id: null, k: 0, glow: null, much: 0, slot: MOST - 1 - dim, length: 0, layers: null, drawn: null };
    o.update = dt => {
      o.k = ease(o.k, o.on && o.id ? 1 : 0, dt, 10);
      if (o.id && o.drawn !== o.id) { o.drawn = o.id; o.layers = strip(plan.mark(o.id).pts, .24 * Math.max(s, .6), { edge: .065 }); stale = true; }
      B.uniforms.A.value[o.slot].set(o.k, dim, 0, 0); glow(B.uniforms.B.value[o.slot], o.glow, o.glow ? o.much : 0, dt); B.uniforms.C.value[o.slot].x = -99;
    };
    o.now = () => { o.k = o.on && o.id ? 1 : 0; };
    return o;
  });
  function rail(w) {
    const o = { ...w, on: true, grown: w.length, dim: 0, glow: null, much: 0, run: 1, flow: 0, light: null, shine: -9, alpha: 0, dimmed: 0, flowing: 0, slot: free.pop() ?? 0, layers: shape(w) };
    o.redraw = () => { o.layers = shape(o, o.grown); stale = true; };
    o.update = dt => {
      if (o.grown < o.length) { o.grown = Math.min(o.length, o.grown + dt * o.length / .32); o.redraw(); }
      o.alpha = ease(o.alpha, o.on ? 1 : 0, dt, o.on ? 14 : 9); o.dimmed = ease(o.dimmed, o.dim, dt, 8); o.flowing = ease(o.flowing, o.flow, dt, 10);
      B.uniforms.A.value[o.slot].set(o.alpha, o.dimmed, o.flowing, 0); glow(B.uniforms.B.value[o.slot], o.glow, o.glow ? o.much : 0, dt);
      if (o.shine > -9 && (o.shine += dt * o.length / .8) > o.length + 2) o.shine = -9;
      B.uniforms.C.value[o.slot].x = o.light ?? (o.shine > -9 ? o.shine : -99);
      if (o.leaving && o.alpha < .01) { gone.delete(o); free.push(o.slot); stale = true; }
    };
    o.now = () => { o.grown = o.length; o.redraw(); o.alpha = o.on ? 1 : 0; o.dimmed = o.dim; };
    stale = true;
    return o;
  }
  /** What lies there from now on. New ones grow from their tail, and their plates fall into their frames. whole: the key of one that lies there at once, because it has just been carried there. */
  function set(list, now, whole = null) {
    const keep = new Set(list.map(w => w.key));
    for (const [k, o] of rails) if (!keep.has(k)) { rails.delete(k); o.on = false; o.leaving = true; gone.add(o); if (now || mover.on && k === mover.from) o.alpha = 0; }
    for (const w of list) {
      if (rails.has(w.key)) { rails.get(w.key).letters = w.letters; continue; }
      const o = rail(w);
      rails.set(w.key, o);
      if (w.key === whole) o.alpha = 1; else if (!now) { o.grown = .05; o.redraw(); }
    }
    room(list);   /* a name gives way to an arrow that comes in where it stands */
    const laid = new Set();
    for (const w of list) w.letters.forEach((l, i) => { const k = `${w.from} ${l}`, p = plate(w.from, l); laid.add(k); if (!p.lies && !now && w.key !== whole) p.drop = { h: .5, v: 0 }; p.lies = true; p.more = i < w.letters.length - 1; p.loop = !!w.loop; p.to = w.plates[l]; if (now || p.k < .05) { p.x = p.to.x; p.z = p.to.y; } if (now || w.key === whole) p.now(); });
    for (const [k, p] of plates) if (!laid.has(k)) { p.lies = false; if (now) p.now(); }
  }

  yield;
  /* ---------- Plates, sockets and the «?»: boxes, all of them one thing to draw ---------- */
  const box = boxes(CAPS), E = enamel(atlas.map), caps = new THREE.Mesh(whole(box.g), E), X = new THREE.Matrix4(), Y = new THREE.Matrix4(), cream = rgb(TINT.cream), iron = rgb('#241a1c'), CELL = [0, 0, 0, 0], COAT = [0, 0, 0, 0];
  near.add(caps);
  let count = 0;
  /** One box more in this frame. tint multiplies its colour. */
  function cap(m, c, tint, ink, cell = NONE) {
    if (count >= CAPS) return;
    const t = tint ? rgb(tint) : null; CELL[0] = cell.x; CELL[1] = cell.y; CELL[2] = cell.z; CELL[3] = cell.w; COAT[0] = c.r * (t?.r ?? 1); COAT[1] = c.g * (t?.g ?? 1); COAT[2] = c.b * (t?.b ?? 1); COAT[3] = ink;
    box.put(count++, m, CELL, COAT);
  }
  const letters = (key, text, w, h, size, gap = 0) => atlas.cell(key, w, h, (g, k) => scribe(g, k, text, w / 2, h / 2, size, w * (gap ? .94 : .86), gap));

  /* A word is as wide as it has to be to be read from where the whole machine is seen: on a loop there is room for it, between two discs less. */
  const plates = new Map(), wordy = (word, loop) => [Math.min(loop ? 3.3 : 2.3, Math.max(1.5, .4 + .37 * [...String(word)].length)) * small, .86 * small];
  function plate(from, letter) {
    const key = `${from} ${letter}`;
    if (plates.has(key)) return plates.get(key);
    const g = new THREE.Group(), body = new THREE.Object3D(), o = { from, letter, lies: false, more: false, on: true, side: 'letter', shown: 'letter', word: letter, k: 0, x: 0, z: 0, to: { x: 0, y: 0 }, down: false, sunk: 0, press: { h: 0, v: 0 }, drop: null, glow: null, dim: 0, faded: 0, flip: 1, shake: 0, g, inked: true, bare: false };
    near.add(g); g.add(body);
    /* Whoever writes on a plate himself takes the letter away: signs.letter.remove(), and puts his own writing on g. */
    o.signs = { letter: { show(yes) { o.inked = yes; }, tint() {}, remove() { o.bare = true; } } };
    const dims = side => side === 'word' ? wordy(o.word, o.loop) : [P, P];
    const face = side => {
      for (const k in o.signs) o.signs[k].show(k === side);
      const [w, h] = dims(side === 'none' ? o.shown === 'none' ? 'letter' : o.shown : side); body.scale.set(w / P, 1, h / P);
    };
    face('letter');
    o.update = dt => {
      const there = o.lies && o.on && o.side !== 'none';
      o.k = ease(o.k, there ? 1 : 0, dt, 12); g.visible = o.k > .02;
      if (o.side !== o.shown && o.side !== 'none') { if (o.shown === 'none' || o.k < .1) { o.shown = o.side; face(o.side); } else { if (o.flip === 1) o.flip = 0; } }
      if (o.side === 'none' && o.k < .02) o.shown = 'none';
      if (o.flip < 1) { const was = o.flip; o.flip = Math.min(1, o.flip + dt * 2.4); if (was < .5 && o.flip >= .5) { o.shown = o.side; face(o.side); } }
      o.x = ease(o.x, o.to.x, dt, 10); o.z = ease(o.z, o.to.y, dt, 10); o.shake = Math.max(0, o.shake - dt * 1.7); o.faded = ease(o.faded, o.dim, dt, 8);
      /* A foot on it: down by SINK and up again, never as low as its frame. One that does not count rattles and stays up. */
      o.sunk = Math.max(-.4, Math.min(1.25, spring(o.press, o.down ? 1 : 0, dt)));
      if (o.drop && (spring(o.drop, 0, dt, 300, 15), Math.abs(o.drop.h) + Math.abs(o.drop.v) < .004)) o.drop = null;
      const half = o.flip < .5 ? o.flip : o.flip - 1, rattle = o.shake * Math.abs(Math.sin(o.shake * 21));   /* it stands on its edge in the middle of the turn, and then it is the other side */
      g.rotation.set(-half * Math.PI, Math.sin(o.shake * 34) * .1 * o.shake, 0);
      g.position.set(o.x, -SINK * o.sunk + rattle * .05 + Math.max(0, o.drop?.h ?? 0) + Math.abs(Math.sin(half * Math.PI)) * .5 * P, o.z); g.scale.setScalar(Math.max(.02, o.k));
      const tint = o.glow ?? (o.faded > .5 ? '#c9a882' : '#ffffff');
      if (o.tint !== tint) { o.tint = tint; for (const k in o.signs) o.signs[k].tint?.(tint); }
      if (!g.visible) return;
      const w = P * body.scale.x, h = P * body.scale.z, word = o.shown === 'word', own = o.signs[o.shown] && o.signs[o.shown] !== o.signs.letter;
      const cell = o.bare || own || !o.inked && !word || o.flip < 1 && Math.abs(half) > .2 ? NONE : word ? letters(`word ${o.word} ${w.toFixed(2)}`, o.word, w, h, h * .94, .05) : letters(`letter ${sign(letter)}${o.more ? ',' : ''}`, o.more ? `${sign(letter)},` : sign(letter), w, h, h * .98);
      /* The frame stays where it is, in the arrow. Only the plate moves in it. */
      const no = o.shake > .2 ? .1 : 0; X.makeScale((w + RIM * 2 + no) * o.k, BED, (h + RIM * 2 + no) * o.k).setPosition(o.x, 0, o.z); cap(X, no ? rgb(TINT.bad) : iron, null, 0);   /* it does not count: the frame is red and wider, and the plate rattles */
      g.updateMatrix(); X.multiplyMatrices(g.matrix, Y.makeScale(w, PLATE, h)); cap(X, cream, tint, 1, cell);
    };
    o.now = () => { o.k = o.lies && o.on && o.side !== 'none' ? 1 : 0; o.x = o.to.x; o.z = o.to.y; o.flip = 1; o.drop = null; o.press.h = o.press.v = 0; if (o.side !== o.shown) { o.shown = o.side; face(o.side); } };
    plates.set(key, o);
    return o;
  }

  /* ---------- Sockets: where an arrow is missing. Its tile with the letter lies at the rim, and is gone when the arrow lies somewhere ---------- */
  const sockets = new Map(), S = size.socket, bronze = rgb('#d79a26'), pad = rgb('#ffffff');
  function socket(from, letter) {
    const key = `${from} ${letter}`, at = plan.socket(from, letter);
    if (sockets.has(key) || !at) return sockets.get(key) ?? null;
    const o = { from, letter, at, on: true, empty: true, to: null, wired: false, glow: null, dim: 0, lit: .3, k: 1, fade: null, n: sockets.size };
    /* The dashes and the «?», as stub() of the drawing has them. */
    const [[ax, ay], [bx, by]] = at.pts, q = size.ask, x0 = Math.min(ax, bx, at.ask.x - q) - .1, x1 = Math.max(ax, bx, at.ask.x + q) + .1, y0 = Math.min(ay, by, at.ask.y - q) - .1, y1 = Math.max(ay, by, at.ask.y + q) + .1;
    const ask = () => atlas.cell(`ask ${key}`, x1 - x0, y1 - y0, (g, k) => {
      g.lineCap = 'round'; g.lineWidth = .15 * Math.max(s, .6) * k; g.setLineDash([.09 * k, .27 * k]); g.beginPath(); g.moveTo((ax - x0) * k, (ay - y0) * k); g.lineTo((bx - x0) * k, (by - y0) * k); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.arc((at.ask.x - x0) * k, (at.ask.y - y0) * k, (q - .04) * k, 0, 7); g.fillStyle = '#0f0'; g.fill(); g.lineWidth = .07 * k; g.stroke();
      g.fillStyle = '#f00'; scribe(g, k, '?', at.ask.x - x0, at.ask.y - y0, q * 1.65);
    });
    o.update = dt => {
      o.k = ease(o.k, o.on && !o.to ? 1 : 0, dt, 12);
      const lit = o.on && o.empty ? o.lit : 0, k = o.k;
      o.fade = ease(o.fade ?? lit, lit, dt, 12);
      if (o.k > .02) {
        X.makeScale((S + .12) * k, BED, (S + .12) * k).setPosition(at.x, 0, at.y); cap(X, iron, null, 0);
        X.makeScale(S * k, TILE * k, S * k).setPosition(at.x, 0, at.y); cap(X, bronze, o.glow ?? (o.dim > .5 ? '#c9a882' : null), 1, letters(`socket ${sign(letter)}`, sign(letter), S, S, S * .98));
      }
      if (o.fade > .02) { X.makeScale(x1 - x0, .004, y1 - y0).setPosition((x0 + x1) / 2, .018, (y0 + y1) / 2); cap(X, pad, null, -1 - Math.min(1, o.fade), ask()); }
    };
    o.now = () => { o.k = o.on && !o.to ? 1 : 0; o.fade = o.on && o.empty ? o.lit : 0; };
    sockets.set(key, o);
    return o;
  }

  /* ---------- The end that is held: from its socket to the pigeon ---------- */
  const reel = { on: false, pts: null, m: brass(size.rail / 2, size.head.long), was: '', ghost: false, k: 0 };
  reel.mesh = lay(whole(new THREE.BufferGeometry()), reel.m, 0, RISE + .02, 0, 3);
  /** pts on the page. ghost: it is not laid yet, but this is how it would lie. */
  reel.set = (pts, ghost = false) => {
    reel.on = !!pts;
    if (!pts) return;
    const now = pts.map(p => p.map(v => v.toFixed(2))).join() + ghost;
    reel.ghost = ghost;
    if (now === reel.was) return;
    reel.was = now; reel.mesh.geometry.dispose(); reel.mesh.geometry = whole(woven([{ layers: strip(pts, size.rail, { long: size.head.long, wide: size.head.wide }), slot: 0, length: 1 }]));
  };
  reel.update = (dt, time) => {
    reel.k = ease(reel.k, reel.on ? 1 : 0, dt, 16); reel.mesh.visible = reel.k > .02;
    const c = rgb('#fff3a0'); reel.m.uniforms.A.value[0].set(reel.k, 0, reel.ghost ? 0 : 1, 0); reel.m.uniforms.B.value[0].set(c.r, c.g, c.b, reel.ghost ? .5 + .4 * Math.sin(time * 7) : 0); reel.m.uniforms.C.value[0].x = -99;
  };

  /* ---------- An arrow on its way: one that is turned round, a loop that goes over to the next disc ---------- */
  const mover = { m: brass(size.rail / 2, size.head.long), k: 1, on: false }, middle = w => { const [a, b] = [w.pts[0], w.pts.at(-1)]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, turn: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  mover.mesh = lay(new THREE.BufferGeometry(), mover.m, 0, 0, 0, 3); mover.mesh.visible = false;
  /** Names give way to these arrows, before they lie there. */
  const room = list => { for (const [id, b] of plan.tags(list)) discs.get(id).to = b; };
  /** From where w lay to where v lies, both of plan.rails, with its plates: it is lifted, turned as far as it takes, and set down. done: it lies there. */
  function move(w, v, { secs = .8, high = .55, done } = {}) {
    if (mover.on) mover.done?.();
    mover.from = w.key;
    const a = middle(w), b = middle(v), wide = size.head.wide * (w.loop ? .82 : 1);
    mover.mesh.geometry.dispose(); mover.mesh.geometry = woven([{ layers: strip(w.pts.map(([x, y]) => [x - a.x, y - a.y]), size.rail, { long: size.head.long, wide }), slot: 0, length: w.length }]);
    let turn = b.turn - a.turn; if (Math.abs(turn) < 1e-6) turn = 0; else if (turn < 0) turn += 2 * Math.PI;
    Object.assign(mover, { on: true, k: 0, secs, high, done, a, b, turn, plates: Object.entries(w.plates).map(([l, c]) => ({ l, x: c.x - a.x, y: c.y - a.y })) });
    const c = rgb('#fff3a0'), u = mover.m.uniforms; u.A.value[0].set(1, 0, 1, 0); u.B.value[0].set(c.r, c.g, c.b, .55); u.C.value[0].x = -99;
  }
  mover.update = dt => {
    if (!mover.on) return;
    const k = mover.k = Math.min(1, mover.k + dt / mover.secs), e = k * k * (3 - 2 * k), { a, b, turn } = mover, x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e, up = RISE + .02 + mover.high * Math.sin(e * Math.PI), cos = Math.cos(turn * e), sin = Math.sin(turn * e);
    mover.mesh.visible = true; mover.mesh.position.set(x, up, y); mover.mesh.rotation.y = -turn * e;
    for (const p of mover.plates) { X.makeScale(P, PLATE, P).setPosition(x + p.x * cos - p.y * sin, up + .02, y + p.x * sin + p.y * cos); cap(X, cream, TINT.hot, 1, letters(`letter ${sign(p.l)}`, sign(p.l), P, P, P * .98)); }
    if (k >= 1) { mover.on = false; mover.mesh.visible = false; const f = mover.done; mover.done = null; f?.(); }
  };

  yield;
  /* ---------- The lantern ---------- */
  const lantern = { on: false, x: 0, z: 0, k: 0, moving: false, turn: 0, g: new THREE.Group() }, L = Math.max(.62, s) * (plan.near ? 1.35 : 1);   /* from far above it has to be larger */
  lantern.g.name = 'rolling lantern';   /* It moves aside when a player approaches (floor.js). */
  lantern.g.add(thing([
    [loft([[.0, .1], [.07, .27], [.16, .29], [.2, .2]], 10), '#8f5a1c'],
    [loft([[.2, .19], [.36, .24], [.58, .24], [.7, .17]], 10), '#ffe45e', { lit: false }],
    [loft([[.7, .24], [.76, .25], [.88, .12], [.93, .05]], 10), '#8f5a1c'],
    ...[0, 1, 2, 3].map(i => { const a = (i + .5) * Math.PI / 2, x = Math.sin(a) * .25, z = Math.cos(a) * .25; return [block(x - .02, x + .02, .16, .74, z - .02, z + .02, { size: 0, skip: 'yY' }), '#5d3a12', { line: false }]; }),
    [pipe([[-.14, .86, 0, .022], [-.12, 1.06, 0, .022], [.12, 1.06, 0, .022], [.14, .86, 0, .022]], 4, [0, 0, 1, 1]), '#5d3a12']
  ], .028));
  lantern.pool = () => lay(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), halo('#ffb52e'), 0, 0, 0, 3); lantern.size = L;
  const pool = lantern.pool(); group.add(lantern.g);
  lantern.update = (dt, time) => {
    lantern.k = ease(lantern.k, lantern.on ? 1 : 0, dt, 12); lantern.g.visible = pool.visible = lantern.k > .02;
    const p = plan.world(lantern.x, lantern.z), up = plan.disc(p.x, p.z) ? RISE : .03;
    lantern.y = ease(lantern.y ?? up, up, dt, 18); if (lantern.moving) lantern.turn += dt * 7;
    lantern.g.position.set(lantern.x, lantern.y + (lantern.moving ? Math.abs(Math.sin(time * 14)) * .05 : 0), lantern.z); lantern.g.rotation.set(0, lantern.turn, lantern.moving ? Math.sin(time * 14) * .1 : lantern.no ? Math.sin(time * 34) * .22 * lantern.no : 0);
    lantern.no = Math.max(0, (lantern.no ?? 0) - dt * 1.6);
    lantern.g.scale.setScalar(L * lantern.k); pool.position.set(lantern.x, lantern.y + .03, lantern.z); pool.scale.setScalar(2.6 * L); pool.material.uniforms.much.value = lantern.k * (.5 + .06 * Math.sin(time * 9));
  };

  yield;
  /* ---------- The post: ΝΑΙ and ΟΧΙ, the board, the ribbons ---------- */
  const post = { on: true, light: null, was: undefined, tags: [], board: null, text: null, ribbons: [] };
  const stand = plan.post, pillar = new THREE.Group(), PINS = { size: .72, wide: 2.14, x: (stand?.wide ? 2.55 : 1.8) * (stand?.left ? -1 : 1) };   /* PINS: the board of post.hang(). x: its middle, right beside the lamps. SLIP: from one word to the next under a lamp */
  if (stand) {
    /* wide: its two lamps side by side and the question over both. Half as high, so all of it is in a picture that comes near. */
    const side = !!stand.wide, H = stand.tall, W = lampWidth(stand), T = side ? .7 : .62, B = side ? 2 * W + .1 : W, lamp = i => H - .4 - (side ? 0 : i * (T + .08)), beside = i => side ? (i - .5) * (W + .1) : 0, ROWS = stand.rows ?? 0, low = lamp(1) - T / 2 - .08 - ROWS * SLIP, over = lamp(0) + T / 2 + .08;
    pillar.position.set(stand.x, 0, stand.y); pillar.rotation.y = stand.face - group.rotation.y; group.add(pillar);
    /* asks: its question on a board over the lamps, a line for each row. tilt: from the lamps up it leans back, for whoever reads it from above. */
    const asks = stand.asks?.split('\n') ?? null, head = new THREE.Group(), ROW = side ? .6 : .46, AW = asks && Math.max(B + .16, .3 + .178 * Math.max(...asks.map(l => l.length))), AH = asks && asks.length * ROW + .12;
    head.position.y = low; head.rotation.x = -(stand.tilt ?? 0); pillar.add(head);
    /* Meet the back of the tilted board. A fixed slope let the ends poke through the lowest slips. */
    const sin = Math.sin(stand.tilt ?? 0), cos = Math.cos(stand.tilt ?? 0), rise = low - .05 + .4 * cos - .08 * sin, run = .56 - .4 * sin - .08 * cos;
    pillar.add(thing([[loft([[0, .2], [.1, .2], [.14, .09], [stand.tilt ? low + .1 : H, .08]], 8), '#5b3f63'], ...stand.tilt ? [[block(-B / 2 + .03, B / 2 - .03, 0, .09, -.62, .3, { size: 0 }), '#5b3f63'], ...[.15 - B / 2, B / 2 - .15].map(x => [placed(block(-.05, .05, 0, Math.hypot(rise, run), -.05, .05, { size: 0 }), pose(x, .05, -.56, 0, 1, Math.atan2(run, rise))), '#4a3352'])] : []]));   /* one that leans back has a broad foot and two stays behind it */
    yield;
    head.add(thing([...asks ? [[block(-AW / 2, AW / 2, over - low, over - low + AH, -.14, .12, { size: 0 }), '#5b3f63']] : [[loft([[H - low - .02, .16], [H - low + .1, .2], [H - low + .22, .02]], 8), TINT.brass]],
      [block(-B / 2 - .08, B / 2 + .08, 0, over - low, -.14, .12, { size: 0 }), '#5b3f63']
    ]));
    /* A post that asks has large letters, and is read from above: fewer dots per metre are as many per letter. */
    yield;
    const paper = o => game.writing({ on: pillar, face: 0, fine: stand.asks ? 96 : FINE, ink: INK, ...o }), high = o => paper({ ...o, on: head, at: { ...o.at, y: o.at.y - low } });
    const question = asks && high({ at: { x: 0, y: over + AH / 2 - .02, z: .12 }, w: AW - .14, h: AH - .1, lift: .02, ground: '#fff0c8', same: stand.asks, draw: p => asks.forEach((l, i) => p.text(l, (AW - .14) / 2, .03 + ROW * (i + .5), { size: side ? .6 : .47, wide: AW - .24 })) });
    for (const [i, yes, words, off, on, dull] of [[0, 'yes', 'ΝΑΙ', '#24402f', '#8dff9a', '#6f9c7c'], [1, 'no', 'ΟΧΙ', '#4b2230', '#ff7a5c', '#a8707a']]) {
      const w = o => high({ at: { x: beside(i), y: lamp(i), z: .12 }, w: W, h: T, lift: .02, ...o }), draw = ink => ({ same: `${words} ${ink}`, draw: p => p.text(words, W / 2, T / 2, { size: T * .98, ink }) });
      const aura = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.3, T * 3.4), halo(on));
      aura.position.set(beside(i), lamp(i) - low, .17); aura.renderOrder = 4; head.add(aura);
      post.tags.push({ yes, off: w({ ground: off, ...draw(dull) }), on: w({ ground: on, ...draw(INK) }), aura });
    }
    post.sign = text => {
      if (text === post.text) return;
      post.text = text; if (post.board) { post.board.w.remove(); post.board.g.removeFromParent(); post.board = null; }
      if (ROWS && question) question.mesh.matrix.elements[13] = over - low + AH / 2 + (text ? 1 : 0);
      if (!text) return;
      /* With slips, the board goes on the same slope, between question and lamps, leaving room below for every slip. */
      if (ROWS && asks) {
        const w = AW - .14, h = 1, y = over - low + AH + h / 2, g = thing([[block(-AW / 2, AW / 2, y - h / 2, y + h / 2 + .07, -.14, .12, { size: 0 }), '#5b3f63']]);
        head.add(g); post.board = { g, w: high({ at: { x: 0, y: over + h / 2, z: .12 }, lift: .02, w, h, ground: '#214640', draw: p => text.split('\n').forEach((l, i) => p.text(l, w / 2, .25 + i * .5, { size: .43, wide: w - .12, ink: i ? '#fffde4' : '#ffda73' })) }) };
        return;
      }
      const lines = String(text).split('\n'), row = .3, most = Math.max(...lines.map(l => l.length)), w = Math.min(4, Math.max(1.6, most * .128 + .4)), h = lines.length * row + .3, y = Math.max(h / 2 + .12, lamp(1) - T / 2 - .2 - h / 2), g = thing([[block(-w / 2 - .06, w / 2 + .06, y - h / 2 - .06, y + h / 2 + .06, -.05, .1, { size: 0 }), '#8a5a2c']]);
      pillar.add(g); post.board = { g, w: paper({ at: { x: 0, y, z: .1 }, w, h, ground: '#fff0c8', draw: p => lines.forEach((l, i) => p.text(l, w / 2, .15 + row * (i + .5), { size: .29, wide: w - .2 })) }) };
    };
    /** Strips of paper, pinned to a board of their own beside the lamps, as high as those: the newest on top, and as many as one can read from the discs. */
    /** Under the lamp that answered it, one after the other as words on a line, and on the next line when this one is full: only where the board goes down so far (rows). */
    const slips = { yes: [], no: [] }, BETWEEN = .1, under = (word, side) => {
      const l = slips[side], last = l.at(-1), w = Math.min(W - .04, .22 + .36 * Math.max(1, [...word].length)), fits = !last || last.to + BETWEEN + w <= W, row = last ? last.row + (fits ? 0 : 1) : 0, from = last && fits ? last.to + BETWEEN : 0;
      if (row >= ROWS || l.some(o => o.word === word)) return;
      const arm = new THREE.Group(), t = paper({ on: arm, fine: 72, at: { x: 0, y: 0, z: 0 }, w, h: SLIP - .07, ground: '#fffbe8', draw: p => p.text(word || 'ε', w / 2, (SLIP - .07) / 2, { size: .84, wide: w - .1, weight: 900 }) });
      arm.position.set(beside(side === 'yes' ? 0 : 1) - W / 2 + from + w / 2, (ROWS - row - .5) * SLIP + .05, .135); arm.rotation.z = [-.025, .02, -.015][l.length % 3]; head.add(arm); l.push({ word, t, arm, row, to: from + w });
    };
    let lit = null, bad = null;
    post.colour = (word, red) => {
      if (red) bad = word; else lit = word;
      for (const o of [...slips.yes, ...slips.no]) {
        o.t.tint(o.word === bad ? '#ff5147' : o.word === lit ? '#ffd929' : '#ffffff');
        o.arm.scale.setScalar(o.word === lit || o.word === bad ? 1.08 : 1);
      }
    };
    post.hang = (word, side = null) => {
      if (word === null) { for (const o of [...post.ribbons.splice(0), ...slips.yes.splice(0), ...slips.no.splice(0)]) { o.t.remove(); o.arm.removeFromParent(); } return; }
      if (side) return under(word, side);
      if (post.ribbons.some(o => o.word === word)) return;
      const { size, wide, x } = PINS, w = Math.min(wide - .1, .6 + .39 * [...word].length), t = paper({ fine: 76, at: { x: 0, y: 0, z: 0 }, w, h: size, ground: '#fffbe8', draw: p => p.text(word || 'ε', w / 2, size / 2, { size: .94, wide: w - .12, weight: 900 }) }), arm = new THREE.Group();
      if (!post.pins) head.add(post.pins = thing([[block(x - wide / 2, x + wide / 2, Math.min(0, over - low - 3 * (size + .035) - .1), over - low, -.12, .08, { size: 0 }), '#8a5a2c']]));
      t.mesh.removeFromParent(); arm.add(t.mesh); arm.add(thing([[block(-w / 2, w / 2, -size / 2, size / 2, -.02, 0, { size: 0, skip: 'Z' }), '#fffbe8']], .015)); head.add(arm);
      post.ribbons.unshift({ word, t, arm });
      for (const o of post.ribbons.splice(3)) { o.t.remove(); o.arm.removeFromParent(); }
      post.ribbons.forEach((o, i) => { o.arm.position.set(x, over - low - .08 - size / 2 - i * (size + .035), .11); o.arm.rotation.z = [-.03, .025, -.02][i]; });
    };
  } else { post.sign = post.hang = () => {}; }
  post.update = (dt, time) => {
    pillar.visible = post.on; fades(pillar, 2.3, 3.7);   /* whoever turns round on the floor has it right before his lens, with whatever was hung on it since */
    for (const t of post.tags) { const lit = post.light === t.yes; if (post.was !== post.light) { t.on.show(lit); t.off.show(!lit); } t.aura.visible = lit; t.aura.material.uniforms.much.value = lit ? .5 + .1 * Math.sin(time * 5) : 0; }
    post.was = post.light;
  };

  yield;
  /* ---------- Sand over all of it ---------- */
  const heap = steady(new THREE.ShaderMaterial({
    transparent: true, uniforms: { k: { value: 0 }, tint: { value: colour(TINT.sand) }, map: { value: grain() }, ext: { value: new THREE.Vector2(plan.box.w / 2 + 1.6, plan.box.h / 2 + 1.6) } },
    vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float k; uniform vec3 tint; uniform vec2 ext; uniform sampler2D map; varying vec2 p;
      float rough(vec2 q) { return sin(q.x * 2.1 + sin(q.y * 1.7)) * .3 + sin(q.y * 3.3 + q.x * .8) * .2 + texture2D(map, q * .19).r * .9; }
      void main() {
        vec2 q = p / ext; q *= q; float edge = (1. - sqrt(sqrt(dot(q, q)))) * min(ext.x, ext.y) - .1 - .4 * rough(p * 1.1);   /* a drift, not a rug */
        float left = k * 3.4 - 1.2 + rough(p) - (p.x / ext.x * .5 + .5) * 1.2;   /* it goes from the right to the left */
        if (edge < 0. || left < 0.) discard;
        vec3 c = tint * mix(.86, 1.06, texture2D(map, p * .3).r); c *= 1. - .09 * smoothstep(.0, .5, abs(fract(p.y * .9 + sin(p.x * 1.1) * .3 + sin(p.x * .43 + p.y) * .3) - .5));
        gl_FragColor = vec4(mix(c, tint * .78, 1. - smoothstep(0., .1, min(edge, left))), 1.);
      }`
  }));
  const dune = lay(new THREE.PlaneGeometry(plan.box.w + 3.2, plan.box.h + 3.2).rotateX(-Math.PI / 2), heap, plan.box.x, .16, plan.box.y, 5);
  dune.visible = false;

  return Object.assign(me, {
    group, near, discs, dents, arms, past, rails, set, move, room, plate, plates, socket, sockets, reel, lantern, post,
    sand(k) { heap.uniforms.k.value = k; dune.visible = k > .001; },
    /** far: how far away the player is. From there nobody sees a letter, and the small things need not be drawn. */
    update(dt, time, far = 0) {
      group.visible = far < 95 * Math.max(.6, s) * detail.reach; near.visible = far < 50 * Math.max(.5, s) * detail.reach;
      if (!group.visible) return;
      clock.value = time;
      sleep = ease(sleep, me.awake ? 0 : 1, dt, 3); U.sleep.value = B.uniforms.sleep.value = E.uniforms.sleep.value = sleep;
      const pass = dt => {
        count = 0;
        for (const o of discs.values()) o.update(dt);
        for (const o of dents.values()) o.update(dt);
        arms.update(dt); past.update(dt); reel.update(dt, time); mover.update(dt); lantern.update(dt, time); post.update(dt, time);
        for (const o of rails.values()) o.update(dt);
        for (const o of [...gone]) o.update(dt);
        for (const o of plates.values()) o.update(dt);
        for (const o of sockets.values()) o.update(dt);
      };
      pass(dt);
      /* A new word has made the sheet higher: everything that was written before it lies elsewhere on it now, so it is all said again. */
      if (atlas.grown()) { pass(0); atlas.grown(); }
      if (stones) stones.visible = [...discs.values()].some(o => o.k > 0 && !o.hide);
      if (basin) basin.visible = [...dents.values()].some(o => o.k > .01);
      if (stale) {
        stale = false; tracks.geometry.dispose();
        const g = woven([...gone, ...rails.values(), ...[arms, past].filter(o => o.layers)].map(({ layers, slot, length }) => ({ layers, slot, length })));
        g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); tracks.geometry = whole(g);
      }
      tracks.visible = arms.k > .01 || past.k > .01 || gone.size > 0 || [...rails.values()].some(o => o.alpha > .01);
      box.done(count); caps.visible = count > 0;
      atlas.paint();
    },
    now() { for (const o of [...discs.values(), ...dents.values(), ...rails.values(), ...plates.values(), ...sockets.values(), arms, past]) o.now(); lantern.k = lantern.on ? 1 : 0; sleep = me.awake ? 0 : 1; }
  });
}

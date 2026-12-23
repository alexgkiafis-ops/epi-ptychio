/* How an automaton on the ground looks (floor.js): stone discs with black rings, brass strips that end in a big point, plates, sockets with a
   wire, the lantern and the post. All of it is drawn in the measures of plan.js, on the page, and the group is turned once to lie in the world.
   Rails and discs are painted by a small shader of their own, so that a line stays a clean line at any size and a colour can change at no cost.

     createLook(game, plan) → { group, disc(id) name(id, words) mark(id) rail(key) plate(from, letter) socket(from, letter) lantern post strip sand(k), …, update }
     Every piece has fields that say how it wants to be (on, dim, glow …), and update(dt, time) brings it there. floor.js only sets them. */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { INK } from '../../../engine/ink.js';
import { dice, texture } from '../../../engine/paint.js';
import { block, loft } from '../../../engine/shapes.js';
import { along } from '../../../ui/drawing.js';
import { paint, pipe, tones } from '../../../world/kit.js';
import { RISE } from './plan.js';

export const TINT = { brass: '#eaae2c', stone: '#f1deb4', cream: '#fff0c8', hot: '#ffd21f', bad: '#f0412a', good: '#3fae58', sand: '#edb98a' };
const NOTCH = .26, PLATE = .1, FINE = 120, NONE = new THREE.Vector4(0, 0, 0, 0);
const colour = c => new THREE.Color(c), ease = (now, to, dt, speed) => { const v = now + (to - now) * (1 - Math.exp(-dt * speed)); return Math.abs(v - to) < .002 ? to : v; };
const clock = { value: 0 };   /* one for every floor there is */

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

/** glow: a colour and how much of it. dim: 0 to 1, only half there. run: how strongly the small points run along it. shine: metres, where a light is. */
const strip = (tint = TINT.brass) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  uniforms: { time: clock, tint: { value: colour(tint) }, dark: { value: colour(INK) }, dull: { value: colour('#bd8f62') }, glow: { value: NONE.clone() }, dim: { value: 0 }, run: { value: 1 }, alpha: { value: 1 }, shine: { value: -9 } },
  vertexShader: 'attribute vec2 at; attribute float ink; varying vec2 p; varying float edge; void main() { p = at; edge = ink; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float time, dim, run, alpha, shine; uniform vec3 tint, dark, dull; uniform vec4 glow; varying vec2 p; varying float edge;
    void main() {
      vec3 c = mix(tint, glow.rgb, glow.a);
      float s = (p.x + abs(p.y) * .9) / .62 - time * 1.5, k = fract(s), w = fwidth(s);
      float chevron = smoothstep(0., w, k) * (1. - smoothstep(.3, .3 + w, k)) * (1. - smoothstep(.5, 1.2, w));
      c = mix(c, dark, chevron * run * .62);
      c = mix(c, vec3(1., .98, .85), exp(-pow((p.x - shine) * 1.6, 2.)));
      c = mix(mix(c, dull, dim * .85), mix(dark, dull * .6, dim * .75), edge);
      gl_FragColor = vec4(c, alpha);
    }`
});

/* ---------- Discs ---------- */
let stone = null;
const grain = () => stone ??= texture(paint(48, 48, ['#ffffff', '#f3ece0', '#e4d9c8', '#d3c5b1'], (g, w, h) => {
  const rnd = dice(5);
  g.fillStyle = '#f6efe4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { g.globalAlpha = .5; g.fillStyle = i % 3 ? '#e4d9c8' : '#d3c5b1'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1 + rnd() * 4, .6 + rnd() * 2, rnd() * 3, 0, 7); g.fill(); }
}, { grain: 16 }));

function plinth(r, sides = 32) {
  const pos = [], wall = [], put = (a, d, y, w) => { pos.push(Math.sin(a) * d, y, Math.cos(a) * d); wall.push(w); };
  for (let i = 0; i < sides; i++) {
    const a = i / sides * 2 * Math.PI, b = (i + 1) / sides * 2 * Math.PI, R = r + .05;
    put(0, 0, RISE, 0); put(a, r, RISE, 0); put(b, r, RISE, 0);
    put(a, R, 0, 1); put(b, R, 0, 1); put(b, r, RISE, 1); put(a, R, 0, 1); put(b, r, RISE, 1); put(a, r, RISE, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('wall', new THREE.Float32BufferAttribute(wall, 1));
  return g;
}
/** twice: 0 to 1, how much of the second ring is there. gold: the colour between the two rings. */
const top = r => new THREE.ShaderMaterial({
  uniforms: { r: { value: r }, map: { value: grain() }, tint: { value: colour(TINT.stone) }, dark: { value: colour(INK) }, gold: { value: colour(TINT.brass) }, glow: { value: NONE.clone() }, twice: { value: 0 } },
  vertexShader: 'attribute float wall; varying vec2 p; varying float w; void main() { p = position.xz; w = wall; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float r, twice; uniform sampler2D map; uniform vec3 tint, dark, gold; uniform vec4 glow; varying vec2 p; varying float w;
    float band(float d, float a, float b, float e) { return smoothstep(a - e, a + e, d) * (1. - smoothstep(b - e, b + e, d)); }
    void main() {
      float d = length(p) / r, e = fwidth(d) * .6, turn = fract(atan(p.x, -p.y) / 6.2831853 + 1.);
      vec3 c = tint * texture2D(map, p * .42).rgb;
      c = mix(c, glow.rgb, glow.a * (.35 + .65 * smoothstep(.1, .95, d)));
      float there = step(turn, twice);
      c = mix(c, gold, there * band(d, .815, .94, e));
      c = mix(c, dark, there * band(d, .765, .82, e));
      c = mix(c, dark, smoothstep(.93 - e, .93 + e, d));
      gl_FragColor = vec4(mix(c, dark, w), 1.);
    }`
});

/** A soft light: on the ground under the lantern, and in front of a lamp that burns. */
const halo = tint => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tint: { value: colour(tint) }, much: { value: 0 } },
  vertexShader: 'varying vec2 p; void main() { p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform vec3 tint; uniform float much; varying vec2 p; void main() { float k = max(0., 1. - length(p)); gl_FragColor = vec4(tint * k * k * much, 1.); }'
});

const shade = ([, ny, nz]) => { const k = .74 + .26 * Math.max(0, ny) + .08 * nz; return [k, k * .98, k * 1.02]; };
/** Parts [shape, colour] as one thing with a black outline. */
function thing(parts, line = .025) { const b = batch(shade), m = flat(); for (const [s, tint, o] of parts) b.add(s, m, { tint, line: true, ...o }); return b.build({ line }); }
const copy = (made, name, build) => { if (!made.has(name)) made.set(name, build()); const c = made.get(name).clone(); c.matrixAutoUpdate = true; return c; };

export function createLook(game, plan) {
  const { r, s, size } = plan, group = new THREE.Group(), near = new THREE.Group(), made = new Map(), P = size.plate;
  /* Local x and z are x and y of the page. */
  group.position.y = plan.y; group.rotation.y = plan.face - Math.PI; group.name = 'floor'; group.add(near);
  const lay = (g, m, x = 0, y = 0, z = 0, order = 0, into = group) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = order; into.add(o); return o; };
  /** Writing that lies on the ground, or on something that lies there. */
  const write = o => game.writing({ on: group, face: 'up', look: Math.PI, fine: FINE, ink: INK, ...o });
  const glow = (u, tint, much, dt, speed = 10) => { if (tint) u.value.set(...colour(tint).toArray(), u.value.w); u.value.w = ease(u.value.w, much, dt, speed); };

  /* ---------- Discs, their words, the > ---------- */
  const round = plinth(r), discs = new Map();
  for (const q of plan.states) {
    const m = top(r), mesh = lay(round, m, q.x, 0, q.y), d = { id: q.id, on: true, k: 1, twice: false, glow: null, much: 0, gold: TINT.brass, named: true, words: q.name, mesh };
    d.paint = () => { const w = r * 1.4, h = r * .42; d.sign?.remove(); d.sign = write({ at: { x: q.x, y: RISE, z: q.y + r * .2 }, w, h, draw: p => p.text(d.words, w / 2, h / 2, { size: r * .4, wide: w * .97 }) }); };
    d.paint();
    d.update = dt => {
      d.k = ease(d.k, d.on ? 1 : 0, dt, 9); mesh.visible = d.k > 0; mesh.scale.setScalar(Math.max(.001, d.k)); d.sign.show(d.on && d.named && d.k > .9);
      m.uniforms.twice.value = d.twice ? Math.min(1, m.uniforms.twice.value + dt * 1.8) : Math.max(0, m.uniforms.twice.value - dt * 3);
      m.uniforms.gold.value.set(d.gold); glow(m.uniforms.glow, d.glow, d.glow ? d.much : 0, dt);
    };
    d.now = () => { d.k = d.on ? 1 : 0; m.uniforms.twice.value = d.twice ? 1 : 0; };
    discs.set(q.id, d);
  }
  const arms = { on: false, id: null, k: 0, glow: null, much: 0, m: strip(), mesh: null };
  arms.m.uniforms.run.value = 0;
  arms.mesh = lay(new THREE.BufferGeometry(), arms.m, 0, .03, 0, 2);
  arms.update = dt => {
    arms.k = ease(arms.k, arms.on && arms.id ? 1 : 0, dt, 10); arms.mesh.visible = arms.k > .01;
    if (arms.id && arms.drawn !== arms.id) { arms.drawn = arms.id; const { pts } = plan.mark(arms.id); arms.mesh.geometry.dispose(); arms.mesh.geometry = stroke(pts, .24 * Math.max(s, .6), { edge: .06 }); }
    arms.m.uniforms.alpha.value = arms.k; glow(arms.m.uniforms.glow, arms.glow, arms.glow ? arms.much : 0, dt);
  };

  /* ---------- Arrows ---------- */
  const rails = new Map(), gone = new Set(), shape = (w, upto) => stroke(w.pts, size.rail, { long: size.head.long, wide: size.head.wide * (w.loop ? .82 : 1), upto });
  function rail(w) {
    const m = strip(), o = { ...w, on: true, grown: w.length, dim: 0, glow: null, much: 0, run: 1, m, mesh: lay(shape(w), m, 0, .025, 0, 1) };
    o.redraw = () => { o.mesh.geometry.dispose(); o.mesh.geometry = shape(o, o.grown); };
    o.update = dt => {
      if (o.grown < o.length) { o.grown = Math.min(o.length, o.grown + dt * o.length / .4); o.redraw(); }
      const u = m.uniforms;
      u.alpha.value = ease(u.alpha.value, o.on ? 1 : 0, dt, o.on ? 14 : 9); u.dim.value = ease(u.dim.value, o.dim, dt, 8); u.run.value = ease(u.run.value, o.run, dt, 8);
      glow(u.glow, o.glow, o.glow ? o.much : 0, dt);
      if (u.shine.value > -9) { u.shine.value += dt * o.length / .8; if (u.shine.value > o.length + 2) u.shine.value = -9; }
      o.mesh.visible = u.alpha.value > .01;
      if (o.leaving && !o.mesh.visible) { o.mesh.removeFromParent(); o.mesh.geometry.dispose(); m.dispose(); gone.delete(o); }
    };
    o.now = () => { o.grown = o.length; o.redraw(); m.uniforms.alpha.value = o.on ? 1 : 0; m.uniforms.dim.value = o.dim; };
    return o;
  }
  /** What lies there from now on. New ones grow from their tail. */
  function set(list, now) {
    const keep = new Set(list.map(w => w.key));
    for (const [k, o] of rails) if (!keep.has(k)) { rails.delete(k); o.on = false; o.leaving = true; gone.add(o); if (now) o.m.uniforms.alpha.value = 0; }
    for (const w of list) {
      if (rails.has(w.key)) { rails.get(w.key).letters = w.letters; continue; }
      const o = rail(w);
      rails.set(w.key, o);
      if (!now) { o.grown = .05; o.redraw(); }
    }
    const laid = new Set();
    for (const w of list) for (const l of w.letters) { const k = `${w.from} ${l}`, p = plate(w.from, l); laid.add(k); p.lies = true; p.to = w.plates[l]; if (now || p.k < .05) { p.x = p.to.x; p.z = p.to.y; } if (now) p.now(); }
    for (const [k, p] of plates) if (!laid.has(k)) { p.lies = false; if (now) p.now(); }
  }

  /* ---------- Plates ---------- */
  const plates = new Map(), body = () => copy(made, 'plate', () => thing([[block(-P / 2, P / 2, 0, PLATE, -P / 2, P / 2, { size: 0, skip: 'y' }), TINT.cream]]));
  function plate(from, letter) {
    const key = `${from} ${letter}`;
    if (plates.has(key)) return plates.get(key);
    const g = new THREE.Group(), o = { from, letter, lies: false, on: true, side: 'letter', shown: 'letter', word: letter, k: 0, x: 0, z: 0, to: { x: 0, y: 0 }, down: false, sunk: 0, glow: null, dim: 0, faded: 0, flip: 1, shake: 0, g, signs: {} };
    const box = body(), dims = side => side === 'word' ? [1.72 * Math.max(s, .62), .62 * Math.max(s, .62)] : [P, P];
    near.add(g); g.add(box);
    const face = side => {
      if (side !== 'none' && !o.signs[side]) { const [w, h] = dims(side); o.signs[side] = write({ on: g, at: { x: 0, y: PLATE, z: 0 }, w, h, ground: TINT.cream, draw: p => { p.box(.03, .03, w - .06, h - .06, { line: .06 }); p.text(side === 'word' ? o.word : letter, w / 2, h / 2, { size: h * (side === 'word' ? .78 : .98), wide: w * .84 }); } }); }
      for (const k in o.signs) o.signs[k].show(k === side);
      const [w, h] = dims(side === 'none' ? o.shown === 'none' ? 'letter' : o.shown : side); box.scale.set(w / P, 1, h / P);
    };
    face('letter');
    o.update = dt => {
      const there = o.lies && o.on && o.side !== 'none';
      o.k = ease(o.k, there ? 1 : 0, dt, 12); g.visible = o.k > .02;
      if (o.side !== o.shown && o.side !== 'none') { if (o.shown === 'none' || o.k < .1) { o.shown = o.side; face(o.side); } else { if (o.flip === 1) o.flip = 0; } }
      if (o.side === 'none' && o.k < .02) o.shown = 'none';
      if (o.flip < 1) { const was = o.flip; o.flip = Math.min(1, o.flip + dt * 2.4); if (was < .5 && o.flip >= .5) { o.shown = o.side; face(o.side); } }
      o.x = ease(o.x, o.to.x, dt, 10); o.z = ease(o.z, o.to.y, dt, 10); o.sunk = ease(o.sunk, o.down ? 1 : 0, dt, 22); o.shake = Math.max(0, o.shake - dt * 2.5); o.faded = ease(o.faded, o.dim, dt, 8);
      const half = o.flip < .5 ? o.flip : o.flip - 1;   /* it stands on its edge in the middle of the turn, and then it is the other side */
      g.rotation.x = -half * Math.PI; g.position.set(o.x + Math.sin(o.shake * 26) * .07 * o.shake, -.075 * o.sunk + Math.abs(Math.sin(half * Math.PI)) * .5 * P, o.z); g.scale.setScalar(Math.max(.02, o.k));
      const tint = o.glow ?? (o.faded > .5 ? '#c9a882' : '#ffffff');
      if (o.tint !== tint) { o.tint = tint; for (const k in o.signs) o.signs[k].tint(tint); }
    };
    o.now = () => { o.k = o.lies && o.on && o.side !== 'none' ? 1 : 0; o.x = o.to.x; o.z = o.to.y; o.flip = 1; if (o.side !== o.shown) { o.shown = o.side; face(o.side); } };
    plates.set(key, o);
    return o;
  }

  /* ---------- Sockets: where an arrow is missing ---------- */
  const sockets = new Map(), B = size.socket;
  function socket(from, letter) {
    const key = `${from} ${letter}`, at = plan.socket(from, letter);
    if (sockets.has(key) || !at) return sockets.get(key) ?? null;
    const o = { from, letter, at, on: true, empty: true, glow: null, dim: 0, lit: .3, k: 1, wire: 1, tint: '' };
    const box = copy(made, 'socket', () => thing([[block(-B / 2, B / 2, 0, .15, -B / 2, B / 2, { size: 0, skip: 'y' }), '#b97f1c']]));
    const base = new THREE.Group(); base.position.set(at.x, 0, at.y); base.add(box); near.add(base);
    const sign = write({ on: base, at: { x: 0, y: .15, z: 0 }, w: B, h: B, ground: TINT.brass, draw: p => { p.box(.03, .03, B - .06, B - .06, { line: .05 }); p.text(letter, B / 2, B / 2, { size: B * .95 }); } });
    /* The dashes and the «?», as stub() of the drawing has them. */
    const [[ax, ay], [bx, by]] = at.pts, q = size.ask, x0 = Math.min(ax, bx, at.ask.x - q) - .1, x1 = Math.max(ax, bx, at.ask.x + q) + .1, y0 = Math.min(ay, by, at.ask.y - q) - .1, y1 = Math.max(ay, by, at.ask.y + q) + .1;
    const ask = write({ on: near, at: { x: (x0 + x1) / 2, y: .02, z: (y0 + y1) / 2 }, w: x1 - x0, h: y1 - y0, fine: 100, draw: p => {
      p.line([[ax - x0, ay - y0], [bx - x0, by - y0]], { line: .15 * Math.max(s, .6), dash: [.09, .27] });
      p.ring(at.ask.x - x0, at.ask.y - y0, q - .04, { line: .07, fill: TINT.hot }); p.text('?', at.ask.x - x0, at.ask.y - y0, { size: q * 1.65 });
    } });
    /* The wire goes up to its pole. When it is pulled it falls, and lies there until the arrow is gone again. */
    const dx = at.pole.x - at.x, dz = at.pole.y - at.y, h = at.pole.h, wire = new THREE.Mesh(copy(made, `wire ${key}`, () => thing([[pipe(Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [dx * t, .15 + (h - .15) * t ** 1.4, dz * t, .024]; }), 3, [0, 0, 1, 1], { ends: [null, null] }), '#43324a']], 0)).children[0].geometry, flat());
    wire.position.set(at.x, 0, at.y); near.add(wire);
    o.update = dt => {
      o.k = ease(o.k, o.on ? 1 : 0, dt, 12); o.size = ease(o.size ?? 1, o.to ? .74 : 1, dt, 10);   /* one that has its arrow steps back */
      base.visible = o.k > .02; base.scale.setScalar(Math.max(.02, o.k * o.size));
      o.wire = ease(o.wire, o.on && o.empty ? 1 : 0, dt, 7); wire.visible = o.wire > .03; wire.scale.y = Math.max(.01, o.wire);
      const lit = o.on && o.empty ? o.lit : 0;
      o.fade = ease(o.fade ?? lit, lit, dt, 12); ask.fade(o.fade); ask.show(o.fade > .02);
      const tint = o.glow ?? (o.dim > .5 ? '#c9a882' : '#ffffff');
      if (tint !== o.tint) { o.tint = tint; sign.tint(tint); }
    };
    o.now = () => { o.k = o.on ? 1 : 0; o.wire = o.on && o.empty ? 1 : 0; o.fade = o.on && o.empty ? o.lit : 0; };
    sockets.set(key, o);
    return o;
  }

  /* ---------- The end that is held: from its socket to the pigeon ---------- */
  const reel = { on: false, pts: null, m: strip(), was: '' };
  reel.mesh = lay(new THREE.BufferGeometry(), reel.m, 0, RISE + .035, 0, 3); reel.mesh.frustumCulled = false;
  /** pts on the page. ghost: it is not laid yet, but this is how it would lie. */
  reel.set = (pts, ghost = false) => {
    reel.on = !!pts;
    if (!pts) return;
    const now = pts.map(p => p.map(v => v.toFixed(2))).join() + ghost;
    reel.ghost = ghost;
    if (now === reel.was) return;
    reel.was = now; reel.mesh.geometry.dispose(); reel.mesh.geometry = stroke(pts, size.rail, { long: size.head.long, wide: size.head.wide });
  };
  reel.update = (dt, time) => { reel.mesh.visible = reel.on; reel.m.uniforms.glow.value.set(...colour('#fff3a0').toArray(), reel.ghost ? .5 + .4 * Math.sin(time * 7) : 0); };

  /* ---------- The lantern ---------- */
  const lantern = { on: false, x: 0, z: 0, k: 0, moving: false, turn: 0, g: new THREE.Group() }, L = Math.max(.62, s);
  lantern.g.add(thing([
    [loft([[.0, .1], [.07, .27], [.16, .29], [.2, .2]], 10), '#8f5a1c'],
    [loft([[.2, .19], [.36, .24], [.58, .24], [.7, .17]], 10), '#ffe45e', { lit: false }],
    [loft([[.7, .24], [.76, .25], [.88, .12], [.93, .05]], 10), '#8f5a1c'],
    ...[0, 1, 2, 3].map(i => { const a = (i + .5) * Math.PI / 2, x = Math.sin(a) * .25, z = Math.cos(a) * .25; return [block(x - .02, x + .02, .16, .74, z - .02, z + .02, { size: 0, skip: 'yY' }), '#5d3a12', { line: false }]; }),
    [pipe([[-.14, .86, 0, .022], [-.12, 1.06, 0, .022], [.12, 1.06, 0, .022], [.14, .86, 0, .022]], 4, [0, 0, 1, 1]), '#5d3a12']
  ], .028));
  const pool = lay(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), halo('#ffb52e'), 0, 0, 0, 3);
  group.add(lantern.g);
  lantern.update = (dt, time) => {
    lantern.k = ease(lantern.k, lantern.on ? 1 : 0, dt, 12); lantern.g.visible = pool.visible = lantern.k > .02;
    const p = plan.world(lantern.x, lantern.z), up = plan.disc(p.x, p.z) ? RISE : .02;
    lantern.y = ease(lantern.y ?? up, up, dt, 18); if (lantern.moving) lantern.turn += dt * 7;
    lantern.g.position.set(lantern.x, lantern.y + (lantern.moving ? Math.abs(Math.sin(time * 14)) * .05 : 0), lantern.z); lantern.g.rotation.set(0, lantern.turn, lantern.moving ? Math.sin(time * 14) * .1 : lantern.no ? Math.sin(time * 34) * .22 * lantern.no : 0);
    lantern.no = Math.max(0, (lantern.no ?? 0) - dt * 1.6);
    lantern.g.scale.setScalar(L * lantern.k); pool.position.set(lantern.x, lantern.y + .03, lantern.z); pool.scale.setScalar(2.6 * L); pool.material.uniforms.much.value = lantern.k * (.5 + .06 * Math.sin(time * 9));
  };

  /* ---------- The post: ΝΑΙ and ΟΧΙ, the board, the ribbons ---------- */
  const post = { on: true, light: null, was: undefined, tags: [], board: null, text: null, ribbons: [] };
  const stand = plan.post, pillar = new THREE.Group();
  if (stand) {
    const H = stand.tall, W = 1.3, E = .62, lamp = i => H - .4 - i * (E + .08);
    pillar.position.set(stand.x, 0, stand.y); pillar.rotation.y = stand.face - group.rotation.y; group.add(pillar);
    pillar.add(thing([
      [loft([[0, .2], [.1, .2], [.14, .09], [H, .08]], 8), '#5b3f63'], [loft([[H - .02, .16], [H + .1, .2], [H + .22, .02]], 8), TINT.brass],
      [block(-W / 2 - .08, W / 2 + .08, lamp(1) - E / 2 - .08, lamp(0) + E / 2 + .08, -.14, .12, { size: 0 }), '#5b3f63']
    ]));
    const paper = o => game.writing({ on: pillar, face: 0, fine: FINE, ink: INK, ...o });
    for (const [i, yes, words, off, on, dull] of [[0, 'yes', 'ΝΑΙ', '#24402f', '#8dff9a', '#6f9c7c'], [1, 'no', 'ΟΧΙ', '#4b2230', '#ff7a5c', '#a8707a']]) {
      const w = o => paper({ at: { x: 0, y: lamp(i), z: .12 }, w: W, h: E, lift: .02, ...o }), draw = ink => p => p.text(words, W / 2, E / 2, { size: E * .98, ink });
      const aura = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.3, E * 3.4), halo(on));
      aura.position.set(0, lamp(i), .17); aura.renderOrder = 4; pillar.add(aura);
      post.tags.push({ yes, off: w({ ground: off, draw: draw(dull) }), on: w({ ground: on, draw: draw(INK) }), aura });
    }
    post.sign = text => {
      if (text === post.text) return;
      post.text = text; if (post.board) { post.board.w.remove(); post.board.g.removeFromParent(); post.board = null; }
      if (!text) return;
      const lines = String(text).split('\n'), row = .3, most = Math.max(...lines.map(l => l.length)), w = Math.min(4, Math.max(1.6, most * .128 + .4)), h = lines.length * row + .3, y = Math.max(h / 2 + .12, lamp(1) - E / 2 - .2 - h / 2), g = thing([[block(-w / 2 - .06, w / 2 + .06, y - h / 2 - .06, y + h / 2 + .06, -.05, .1, { size: 0 }), '#8a5a2c']]);
      pillar.add(g); post.board = { g, w: paper({ at: { x: 0, y, z: .1 }, w, h, ground: '#fff0c8', draw: p => lines.forEach((l, i) => p.text(l, w / 2, .15 + row * (i + .5), { size: .29, wide: w - .2 })) }) };
    };
    /** Strips of paper beside the lamps, the newest on top. */
    post.hang = word => {
      if (post.ribbons.some(o => o.word === word)) return;
      const size = .32, w = Math.min(1.5, .3 + .2 * [...word].length), t = paper({ at: { x: 0, y: 0, z: 0 }, w, h: size, ground: '#fffbe8', text: word }), arm = new THREE.Group();
      t.mesh.removeFromParent(); arm.add(t.mesh); arm.add(thing([[block(-w / 2, w / 2, -size / 2, size / 2, -.02, 0, { size: 0, skip: 'Z' }), '#fffbe8']], .015)); pillar.add(arm);
      post.ribbons.unshift({ word, t, arm, w });
      for (const o of post.ribbons.splice(5)) { o.t.remove(); o.arm.removeFromParent(); }
      post.ribbons.forEach((o, i) => { o.arm.position.set(W / 2 + .16 + o.w / 2, lamp(0) + .12 - i * .37, .05); o.arm.rotation.z = [-.05, .04, -.03, .05, -.04][i]; });
    };
    post.k = 0;
  } else { post.sign = post.hang = () => {}; }
  post.update = (dt, time) => {
    pillar.visible = post.on;
    for (const t of post.tags) { const lit = post.light === t.yes; if (post.was !== post.light) { t.on.show(lit); t.off.show(!lit); } t.aura.visible = lit; t.aura.material.uniforms.much.value = lit ? .5 + .1 * Math.sin(time * 5) : 0; }
    post.was = post.light;
  };

  /* ---------- Sand over all of it ---------- */
  const heap = new THREE.ShaderMaterial({
    transparent: true, uniforms: { k: { value: 0 }, tint: { value: colour(TINT.sand) }, map: { value: grain() }, ext: { value: new THREE.Vector2(plan.box.w / 2 + 1.6, plan.box.h / 2 + 1.6) } },
    vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float k; uniform vec3 tint; uniform vec2 ext; uniform sampler2D map; varying vec2 p;
      float rough(vec2 q) { return sin(q.x * 2.1 + sin(q.y * 1.7)) * .3 + sin(q.y * 3.3 + q.x * .8) * .2 + texture2D(map, q * .19).r * .9; }
      void main() {
        vec2 q = abs(p) / ext; float edge = (1. - pow(pow(q.x, 4.) + pow(q.y, 4.), .25)) * min(ext.x, ext.y) - .1 - .4 * rough(p * 1.1);   /* a drift, not a rug */
        float left = k * 3.4 - 1.2 + rough(p) - (p.x / ext.x * .5 + .5) * 1.2;   /* it goes from the right to the left */
        if (edge < 0. || left < 0.) discard;
        vec3 c = tint * mix(.86, 1.06, texture2D(map, p * .3).r); c *= 1. - .09 * smoothstep(.0, .5, abs(fract(p.y * .9 + sin(p.x * 1.1) * .3 + sin(p.x * .43 + p.y) * .3) - .5));
        gl_FragColor = vec4(mix(c, tint * .78, 1. - smoothstep(0., .1, min(edge, left))), 1.);
      }`
  });
  const dune = lay(new THREE.PlaneGeometry(plan.box.w + 3.2, plan.box.h + 3.2).rotateX(-Math.PI / 2), heap, plan.box.x, .16, plan.box.y, 5);
  dune.visible = false;

  return {
    group, near, discs, arms, rails, set, plate, plates, socket, sockets, reel, lantern, post,
    sand(k) { heap.uniforms.k.value = k; dune.visible = k > .001; },
    /** far: how far away the player is. From there nobody sees a letter, and the small things need not be drawn. */
    update(dt, time, far = 0) {
      group.visible = far < 95 * Math.max(.6, s); near.visible = far < 50 * Math.max(.5, s);
      if (!group.visible) return;
      clock.value = time;
      for (const o of discs.values()) o.update(dt);
      arms.update(dt); reel.update(dt, time); lantern.update(dt, time); post.update(dt, time);
      for (const o of rails.values()) o.update(dt);
      for (const o of [...gone]) o.update(dt);
      for (const o of plates.values()) o.update(dt);
      for (const o of sockets.values()) o.update(dt);
    },
    now() { for (const o of [...discs.values(), ...rails.values(), ...plates.values(), ...sockets.values()]) o.now(); arms.k = arms.on && arms.id ? 1 : 0; lantern.k = lantern.on ? 1 : 0; }
  };
}

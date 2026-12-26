/* Tools shared by everything that stands in the yard: colours, lettering, sheets of pictures,
   and shapes that wear a piece of a sheet. */
import { atlas, paint as fine, sheet } from '../engine/paint.js';
import { shape } from '../engine/shapes.js';
import { INK } from '../engine/ink.js';

export const TAU = Math.PI * 2;

/** paint() from the engine, with less oversampling for large pictures. Measured without a graphics card: a picture
    of 128 × 52 takes 14 ms when drawn eight times as large and 6 ms at three times, and there are a hundred
    pictures out here. Small ones are still drawn at eight times. */
export const paint = (w, h, colours, draw, o = {}) => fine(w, h, colours, draw, { over: Math.max(2, Math.min(8, Math.floor(Math.sqrt(65000 / (w * h))))), ...o });

/* ---------- Colour ---------- */

const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const hex = v => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, k = .5) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * k)); };
/** Darker (k < 1) or lighter (k > 1). Shadows lean to violet and lights to cream, like the yard's light. */
export const tone = (c, k) => k <= 1 ? mix('#221a2c', c, k) : mix(c, '#fff4d6', k - 1);
export const tones = (c, ...ks) => ks.map(k => tone(c, k));

/* ---------- Lettering ---------- */

/* Capitals that turn into boxes when they are this small. */
const DRAWN = { 'Δ': ['..#..', '..#..', '.#.#.', '.#.#.', '#...#', '#...#', '#####'], 'Ω': ['.###.', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '##.##'], 'Ψ': ['#.#.#', '#.#.#', '#.#.#', '.###.', '..#..', '..#..', '..#..'] };
const BOX = 192, pad = sheet(BOX, BOX), pg = pad.getContext('2d', { willReadFrequently: true }), glyphs = new Map();
/* One letter as a list of pixels. It is drawn twice as large and halved, on whichever half-pixel makes it sharpest,
   because the font's squares do not always start on a whole pixel. */
function glyph(ch, size, font, weight) {
  const key = `${ch}|${size}|${font}|${weight}`;
  if (glyphs.has(key)) return glyphs.get(key);
  if (size === 10 && DRAWN[ch]) {
    const dots = [];
    DRAWN[ch].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') dots.push([i, j + 2]); }));
    glyphs.set(key, { w: 5, dots });
    return glyphs.get(key);
  }
  const n = Math.min(BOX, size * 4), base = Math.round(size * .9) * 2, on = (x, y) => d[(y * n + x) * 4 + 3] > 127 ? 1 : 0;
  pg.clearRect(0, 0, n, n);
  pg.font = `${weight} ${size * 2}px ${font}`; pg.textBaseline = 'alphabetic'; pg.fillStyle = '#000';
  pg.fillText(ch, 8, base);
  const d = pg.getImageData(0, 0, n, n).data, block = (i, j, px) => on(i * 2 + px, j * 2) + on(i * 2 + px + 1, j * 2) + on(i * 2 + px, j * 2 + 1) + on(i * 2 + px + 1, j * 2 + 1);
  const torn = px => { let t = 0; for (let j = 0; j * 2 + 1 < n; j++) for (let i = 0; i * 2 + px + 1 < n; i++) { const b = block(i, j, px); if (b && b < 4) t++; } return t; };
  const px = torn(1) < torn(0) ? 1 : 0, dots = [];
  let x0 = Infinity, x1 = -Infinity;
  for (let j = 0; j * 2 + 1 < n; j++) for (let i = 0; i * 2 + px + 1 < n; i++) if (block(i, j, px) > 1) { dots.push([i, j]); x0 = Math.min(x0, i); x1 = Math.max(x1, i); }
  const g = dots.length ? { w: x1 - x0 + 1, dots: dots.map(([i, j]) => [i - x0, j]) } : { w: Math.max(2, Math.round(size * .3)), dots };
  glyphs.set(key, g);
  return g;
}

/** Letters with hard pixels in the game's own font. At size 10 a capital is 4 × 7 pixels; 20 doubles it.
    (x, y) is the top left of a capital. Returns the width written. dry: only measure. wear: 0 to 1, pixels rubbed off. */
export function write(g, text, x, y, colour = INK, { size = 10, gap = Math.max(1, Math.round(size / 10)), font = 'Handjet', weight = 500, dry = false, wear = 0 } = {}) {
  const up = Math.round(size * .9) - Math.round(size * .7);
  let w = 0;
  g.fillStyle = colour;
  for (const ch of text) {
    const l = glyph(ch, size, font, weight);
    if (!dry) for (const [i, j] of l.dots) if (!wear || ((w + i) * 7919 + j * 104729 + (w + i) * j * 31) % 97 / 97 >= wear) g.fillRect(Math.round(x) + w + i, Math.round(y) + j - up, 1, 1);
    w += l.w + gap;
  }
  return w - gap;
}
/** The same, centred on x. */
export const centred = (g, text, x, y, colour, o) => write(g, text, x - write(g, text, 0, 0, colour, { ...o, dry: true }) / 2, y, colour, o);

/* ---------- Sheets ---------- */

/** Pack named pictures into one texture: { map, at: { name: [u0, v0, u1, v1] } }. */
export function pack(pictures, width = 256) {
  const names = Object.keys(pictures), { map, at } = atlas(names.map(n => pictures[n]), width);
  return { map, at: Object.fromEntries(names.map((n, i) => [n, at[i]])), pictures };
}

/** The same sheet from a list of painters. The largest region has dozens of
    pictures. Leave a place to rest between them and keep the order of the grain. */
export function* painted(list, more) {
  const pictures = {};
  for (const [k, f] of Object.entries(list)) { pictures[k] = f(); yield; }
  return pack({ ...pictures, ...more });
}
/** Part of a rectangle, in fractions from its left and its top. */
export const part = ([u0, v0, u1, v1], x0, y0, x1, y1) => [u0 + (u1 - u0) * x0, v1 - (v1 - v0) * y1, u0 + (u1 - u0) * x1, v1 - (v1 - v0) * y0];
/** A shape wearing one rectangle of a sheet instead of a whole picture. Its own uv must stay within 0 to 1. */
export const wear = (s, [u0, v0, u1, v1]) => ({ ...s, uv: s.uv.map((v, i) => i % 2 ? v0 + (v1 - v0) * v : u0 + (u1 - u0) * v) });

/* ---------- Shapes ---------- */

export function join(...shapes) {
  const out = { pos: [], uv: [], nor: [], soft: [] };
  for (const s of shapes) for (const k in out) for (const v of s[k]) out[k].push(v);
  return out;
}

const quad = (tri, a, b, c, d, [u0, v0, u1, v1]) => { tri([...a, u0, v0], [...b, u1, v0], [...c, u1, v1]); tri([...a, u0, v0], [...c, u1, v1], [...d, u0, v1]); };

/** Flat picture on four corners: bottom left, bottom right, top right, top left as seen from the front. */
export const card = (a, b, c, d, skin, both = false) => shape(tri => {
  quad(tri, a, b, c, d, skin);
  if (both) quad(tri, b, a, d, c, [skin[2], skin[1], skin[0], skin[3]]);
}, { flat: true });

/** Box whose faces wear rectangles. skins: one rectangle for all faces, or { x, X, y, Y, z, Z, all }
    (small letter: the low side). A face with no rectangle is left out. */
export function crate(x0, x1, y0, y1, z0, z1, skins) {
  const of = n => Array.isArray(skins) ? skins : n in skins ? skins[n] : skins.all;
  return shape(tri => {
    const face = (n, a, b, c, d) => { const r = of(n); if (r) quad(tri, a, b, c, d, r); };
    face('Z', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    face('z', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    face('X', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    face('x', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    face('Y', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    face('y', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  }, { flat: true });
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

/** A tube through points [x, y, z, radius]. The picture goes once round, and along the tube it is mirrored
    at every point, so it repeats without a seam inside its rectangle. ends: rectangles for the two cut faces, or null for none. */
export function pipe(points, sides, skin, { ends = [skin, skin], smooth = true, spin = 0, every = 1, slant = null } = {}) {
  const [u0, v0, u1, v1] = skin, n = points.length;
  let a = null;
  const rings = points.map(([x, y, z, r], i) => {
    const p = points[Math.max(0, i - 1)], q = points[Math.min(n - 1, i + 1)], d = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
    a ??= Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    const k = a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    a = unit([a[0] - d[0] * k, a[1] - d[1] * k, a[2] - d[2] * k]);
    const b = cross(d, a);
    return Array.from({ length: sides + 1 }, (_, j) => {
      const t = j / sides * TAU + spin, c = Math.cos(t) * r, s = Math.sin(t) * r;
      return [x + a[0] * c + b[0] * s, y + a[1] * c + b[1] * s, z + a[2] * c + b[2] * s];
    });
  });
  /* A saw never cuts square: the last ring rises by slant[0] per metre east and slant[1] per metre south. */
  if (slant) for (const p of rings[n - 1]) p[1] += (p[0] - points[n - 1][0]) * slant[0] + (p[2] - points[n - 1][2]) * slant[1];
  return shape(tri => {
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < sides; j++) {
      const ua = u0 + (u1 - u0) * j / sides, ub = u0 + (u1 - u0) * (j + 1) / sides;
      const va = Math.floor(i / every) % 2 ? v1 : v0, vb = Math.floor((i + 1) / every) % 2 ? v1 : v0;
      const A = [...rings[i][j], ua, va], B = [...rings[i][j + 1], ub, va], C = [...rings[i + 1][j + 1], ub, vb], D = [...rings[i + 1][j], ua, vb];
      tri(A, B, C); tri(A, C, D);
    }
    [0, n - 1].forEach((i, top) => {
      const e = ends[top];
      if (!e) return;
      const mid = [(e[0] + e[2]) / 2, (e[1] + e[3]) / 2], at = j => { const t = j / sides * TAU; return [mid[0] + Math.cos(t) * (e[2] - e[0]) / 2, mid[1] + Math.sin(t) * (e[3] - e[1]) / 2]; };
      for (let j = 0; j < sides; j++) {
        const p = [...rings[i][j], ...at(j)], q = [...rings[i][j + 1], ...at(j + 1)], c = [points[i][0], points[i][1], points[i][2], ...mid];
        top ? tri(p, q, c) : tri(q, p, c);
      }
    });
  }, { flat: !smooth });
}

/** Points moved in from the edges of a convex outline by d. */
export function inset(points, d) {
  let area = 0;
  points.forEach(([x, z], i) => { const [a, b] = points[(i + 1) % points.length]; area += x * b - a * z; });
  const s = area > 0 ? 1 : -1, n = points.length;
  return points.map(([x, z], i) => {
    const [px, pz] = points[(i + n - 1) % n], [qx, qz] = points[(i + 1) % n];
    const e = unit([x - px, 0, z - pz]), f = unit([qx - x, 0, qz - z]);
    const m = [-e[2] * s - f[2] * s, e[0] * s + f[0] * s], k = d / (1 + e[0] * f[0] + e[2] * f[2]);
    return [x + m[0] * k, z + m[1] * k];
  });
}

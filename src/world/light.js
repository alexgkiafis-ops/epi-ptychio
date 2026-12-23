/* One afternoon sun from the south-south-west, worked out once and painted in.
   North and east walls are lit, south and west walls are in shade, and the south building's
   shadow covers the near half of the yard, as in the photos. */
import * as THREE from 'three';
import { sheet } from '../engine/paint.js';
import { ROOF, SOUTH, TREES, WEST, solids } from './layout.js';

/** Towards the sun. A thing of height h throws its shadow h × (.45 east, 1.05 north). */
export const SUN = [-.45, 1, 1.05];
const l = Math.hypot(...SUN), S = SUN.map(v => v / l);

/** What sunlight, open shade and the shade under a roof do to a colour. */
export const LIT = [1, .96, .85], SHADE = [.64, .6, .77], DEEP = [.5, .46, .62];

/* The two big shadows are flat sheets in the air, from the roof edges of the south and west buildings. Below zero: in shade. */
const SHEETS = [p => SOUTH - p[2] - 1.05 * (ROOF - p[1]), p => p[0] - WEST - .45 * (ROOF - p[1])];

/** Is this point in the shadow of the three-storey buildings? */
export const shaded = (x, y, z) => SOUTH - z < 1.05 * (ROOF - y) || x - WEST < .45 * (ROOF - y);

/** Below this height everything is a little darker, as if the ground kept the light off it. */
const FOOT = 1.2;

let forced = null;
/** Say that everything baked next is in shade (true) or in the sun (false). null: work it out for each corner. */
export const force = v => { forced = v; };

/** Light on a corner of something still: [r, g, b] to multiply its colour by.
    Anything that faces the sun at all is lit well: the afternoon is hazy and the walls are pale. */
export function bake([nx, ny, nz], [x, y, z]) {
  const d = nx * S[0] + ny * S[1] + nz * S[2], sun = (forced ?? shaded(x, y, z)) ? 0 : Math.min(1, Math.max(0, d) / .6) ** .6;
  const sky = .92 + .08 * ny, low = .86 + .14 * Math.min(1, Math.max(0, y) / FOOT);
  return LIT.map((v, i) => (SHADE[i] + (v - SHADE[i]) * sun) * sky * low);
}

/** Cut a shape along the edges of the two big shadows: [the part in shade, the part in the sun].
    Baked one after the other with force(), the shadow gets a sharp edge wherever it falls. */
export function split(s) {
  const out = [0, 1].map(() => ({ pos: [], uv: [], nor: [], soft: [] }));
  const cut = (poly, f) => {
    const under = [], over = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
      (fa < 0 ? under : over).push(a);
      if (fa < 0 !== fb < 0) { const t = fa / (fa - fb), m = a.map((v, k) => v + (b[k] - v) * t); under.push(m); over.push(m); }
    });
    return [under, over];
  };
  const keep = (poly, o) => {
    for (let i = 1; i + 1 < poly.length; i++) {
      const [a, b, c] = [poly[0], poly[i], poly[i + 1]];
      if (Math.hypot((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-7) continue;
      for (const p of [a, b, c]) { o.pos.push(p[0], p[1], p[2]); o.uv.push(p[3], p[4]); o.nor.push(p[5], p[6], p[7]); o.soft.push(p[8], p[9], p[10]); }
    }
  };
  for (let i = 0; i < s.pos.length; i += 9) {
    const tri = [0, 1, 2].map(k => { const a = i + k * 3, u = (i / 3 + k) * 2; return [s.pos[a], s.pos[a + 1], s.pos[a + 2], s.uv[u], s.uv[u + 1], s.nor[a], s.nor[a + 1], s.nor[a + 2], s.soft[a], s.soft[a + 1], s.soft[a + 2]]; });
    /* Also along the height where walls stop getting darker towards the ground, or a tall wall would be dim halfway up. */
    for (const piece of cut(tri, p => p[1] - FOOT)) {
      if (piece.length < 3) continue;
      const [south, rest] = cut(piece, SHEETS[0]), [west, sunny] = cut(rest, SHEETS[1]);
      keep(south, out[0]); keep(west, out[0]); keep(sunny, out[1]);
    }
  }
  return out;
}

/* ---------- The ground, seen from above ---------- */

const PX = 5; /* pixels per metre: big soft squares, like the rest of the picture */
export const GROUND = { x0: WEST - 1, x1: 41, z0: -13, z1: SOUTH + 1 };

/** Where the crown of a tree hangs: [from, to] as parts of its height, and how wide. */
const CROWN = { conifer: [.3, .95, .2], pruned: [.55, .95, .16], round: [.5, 1, .3], bushy: [.4, 1, .36], shrub: [0, 0, 0] };

/** Paints every shadow on the ground from the collision data, so it cannot disagree with the things in the yard.
    Returns { map, lightAt, spot }. The map covers GROUND, with x to the right and z downwards.
    spot.lit, spot.shade, spot.deep: a place on the map that is certainly that, for ground beyond its edges. */
export function groundLight() {
  const { x0, x1, z0, z1 } = GROUND, w = Math.round((x1 - x0) * PX), h = Math.round((z1 - z0) * PX);
  const layer = () => { const c = sheet(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.setTransform(PX, 0, 0, PX, -x0 * PX, -z0 * PX); g.fillStyle = '#fff'; return g; };
  const area = (g, pts) => { g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.closePath(); g.fill(); };
  const round = (x, z, r) => Array.from({ length: 10 }, (_, i) => [x + r * Math.cos(i * Math.PI / 5), z + r * Math.sin(i * Math.PI / 5)]);
  /* Everything between two heights, swept away from the sun. */
  const sweep = (g, pts, y0, y1) => {
    const a = pts.map(([x, z]) => [x + .45 * y0, z - 1.05 * y0]), b = pts.map(([x, z]) => [x + .45 * y1, z - 1.05 * y1]);
    area(g, a); area(g, b);
    a.forEach((p, i) => { const j = (i + 1) % a.length; area(g, [p, a[j], b[j], b[i]]); });
  };

  /* White where a shadow falls… */
  const dark = layer();
  for (const s of solids) {
    if (s.tag === 'backstop' || s.tag === 'pavement') continue;
    sweep(dark, s.edges ? s.points : round(s.x, s.z, s.r), s.y0, s.tag === 'tree' ? Math.min(s.y1, 3) : s.y1);
  }
  for (const t of TREES) { const [a, b, r] = CROWN[t.kind] ?? CROWN.shrub; if (r) sweep(dark, round(t.x, t.z, t.h * r), t.h * a, t.h * b); }
  /* …and where there is a roof overhead, or a wall right beside, so the shade is deeper. */
  const roof = layer();
  for (const s of solids) {
    if (s.tag === 'backstop' || !s.edges) continue;
    if (s.y0 > 1.5) area(roof, s.points);
    else if (s.tag === 'wall' || s.tag === 'pillar') { roof.globalAlpha = .45; area(roof, s.points.map(([x, z]) => [x + Math.sign(x - (s.x0 + s.x1) / 2) * .45, z + Math.sign(z - (s.z0 + s.z1) / 2) * .45])); roof.globalAlpha = 1; }
  }

  const c = sheet(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  const a = dark.getImageData(0, 0, w, h).data, b = roof.getImageData(0, 0, w, h).data, sun = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    let s = 1 - a[i * 4] / 255, r = b[i * 4] / 255;
    /* The first three squares are kept as samples: sun, shade, deep shade. */
    if (i < 3) { s = i ? 0 : 1; r = i === 2 ? 1 : 0; }
    sun[i] = s;
    for (let k = 0; k < 3; k++) { const low = SHADE[k] + (DEEP[k] - SHADE[k]) * r; d[i * 4 + k] = Math.round((low + (LIT[k] - low) * s) * 255); }
    d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c);
  map.name = 'light';
  map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.channel = 1;
  const lightAt = (x, z) => sun[Math.max(0, Math.min(h - 1, Math.floor((z - z0) * PX))) * w + Math.max(0, Math.min(w - 1, Math.floor((x - x0) * PX)))];
  const at = i => [(i + .5) / w, 1 - .5 / h];
  return { canvas: c, map, lightAt, spot: { lit: at(0), shade: at(1), deep: at(2) } };
}

/** Lamps for the characters only: everything still has its light painted in. */
export function lamps(scene) {
  scene.add(new THREE.AmbientLight('#fff0d0', .42 * Math.PI));
  const sun = new THREE.DirectionalLight('#ffffff', .64 * Math.PI);
  sun.position.set(...SUN);
  scene.add(sun);
}

/* How the mountain looks (docs/places/mountain.md, 4): a quarry in the last sun. Violet is the rock nobody cut and the shade of the three cliffs.
   Where the saw went the stone is cream, rose and ochre, fresh cuts are white, iron is rusty, the machines are yellow, pines are green, lamps are warm.
   Here are the colours, the light that is baked into everything still, the shadows that are drawn on the ground, and the pictures of rock and stone.
   The sky, the sun and all that is far are createCountry() of land/country.js, and the colours that other regions have too are its C.

     C                     the colours
     LONG                  a thing h metres high throws its shadow LONG × h to the east (the sun is low in the west: docs/world.md)
     shaded(x, y)          is this point in the shadow of one of the three cliffs, or of the far bank of the ravine?
     levelAt(x, z)         how high the ground is there. Without z: the land as it is at that x, without the two BENCHES
     bake(normal, position), force(true | false | null), split(shape) → [in shade, in the sun]   as src/world/light.js has them for the yard
     createShade({ area, px }) → { cast(points, y0, y1), box, round, rail, mesh(yAt, cuts), at(x, z) }   every shadow that lies on the ground, as one picture
     createLook() → { mat: { plain, rock, sawn, cut, floor, gravel, wall, slate, plank, pale, block, ties, water, thin, sheet, thinSheet }, at, T }
                           at, T: the sheet and the things of the coast (coast/look.js, coast/props.js): a lamp, a pole or a lever is the same thing here */
import * as THREE from 'three';
import { flat } from '../../../engine/batch.js';
import { dice, sheet, texture } from '../../../engine/paint.js';
import { mix, paint, tones } from '../../../world/kit.js';
import { createLook as coastLook } from '../coast/look.js';
import { createProps as coastProps } from '../coast/props.js';
import { C as FAR } from '../land/country.js';

export const C = {
  ...FAR, floor: '#f4dfd3', gravel: '#f4dfd3', dust: '#f6e8da', sawn: '#f2decd', rose: '#e8b3a2', ochre: '#dba861', fresh: '#fffaf2', seam: '#5b3f6c', mauve: '#b18cba',
  rust: '#b2603c', rustDark: '#7c4532', yellow: '#f2b530', yellowDark: '#c98a1f', slate: '#8672a6', wall: '#f6e9da', door: '#6f58a4', rope: '#d9b98a', pineDark: '#3f6e4c', pine: '#6a9a50', glass: '#3b3a5c', glow: '#ffe2a0'
};
export { mix, tones };

/* ---------- Light ---------- */
export const LONG = 1.4;
/** The far bank of the ravine and the three cliffs: where each stands (x) and how high its top is. East of each lies its shadow. GROUND: how high the land is from each x on, the
    water of the ravine (x 10 to 29) among it. */
const CLIFFS = [[10, 0], [-5, 9], [-52, 24], [-107, 46]], GROUND = [[29, 0], [10, -4], [-5, 0], [-52, 9], [-107, 23.85], [-Infinity, 46]];
/** The two benches of rock that still stand before the second cliff, [x0, x1, z0, z1, y of the top]: the second stairs go up over them. */
export const BENCHES = [[-41.2, -30.4, 8.65, 30, 14], [-52, -41.2, 8.65, 30, 19]];
export const levelAt = (x, z) => (z === undefined ? null : BENCHES.find(([a, c, e, f]) => x >= a && x < c && z >= e && z < f)?.[4]) ?? GROUND.find(([edge]) => x >= edge)[1];
export const shaded = (x, y) => CLIFFS.some(([X, Y]) => x > X - .02 && y < Y - (x - X) / LONG - .02);
/** What the sun, and the open shade under a violet sky, do to a colour. */
export const LIT = [1, .96, .87], SHADE = [.5, .52, .84];
const l = Math.hypot(LONG, 1), S = [-LONG / l, 1 / l];
let forced = null;
/** Say that everything baked next is in shade (true) or in the sun (false). null: each corner by where it is. */
export const force = v => { forced = v; };
/** West faces and tops are in the sun, south faces get its last raking light, east and north faces are in shade. Near the ground all is a little darker, and the walls of the ravine
    are darker the deeper they go, most of all the one in the shade: so from the road it is a dark cut through the pale floor. */
export function bake([nx, ny, nz = 0], [x, y]) {
  const d = nx * S[0] + ny * S[1] + .3 * Math.max(0, nz), sun = (forced ?? shaded(x, y)) ? 0 : Math.min(1, Math.max(0, d) / .56) ** .6;
  const sky = .9 + .1 * ny, low = .88 + .12 * Math.min(1, Math.max(0, y - levelAt(x)) / 1.2), open = sun ? 1 : .94 + .06 * Math.max(0, -nx);
  const deep = x > 9.99 && x < 29.01 && y < .01 && ny < .5 ? 1 - (.52 - .3 * sun) * Math.min(1, .18 - y / 5) : 1;
  return LIT.map((v, i) => (SHADE[i] + (v - SHADE[i]) * sun) * sky * low * open * deep);
}
/** Cuts a shape along the edge of the shadow of every cliff east of which it lies: [the part in shade, the part in the sun]. */
export function split(s) {
  const out = [0, 1].map(() => ({ pos: [], uv: [], nor: [], soft: [] }));
  const cut = (poly, f) => {
    const under = [], over = [];
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b); (fa < 0 ? under : over).push(a); if (fa < 0 !== fb < 0) { const t = fa / (fa - fb), m = a.map((v, k) => v + (b[k] - v) * t); under.push(m); over.push(m); } });
    return [under, over];
  };
  const keep = (poly, o) => { for (let i = 1; i + 1 < poly.length; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) { o.pos.push(p[0], p[1], p[2]); o.uv.push(p[3], p[4]); o.nor.push(p[5], p[6], p[7]); o.soft.push(p[8], p[9], p[10]); } };
  for (let i = 0; i < s.pos.length; i += 9) {
    let rest = [0, 1, 2].map(k => { const a = i + k * 3, u = (i / 3 + k) * 2; return [s.pos[a], s.pos[a + 1], s.pos[a + 2], s.uv[u], s.uv[u + 1], s.nor[a], s.nor[a + 1], s.nor[a + 2], s.soft[a], s.soft[a + 1], s.soft[a + 2]]; });
    const x0 = Math.min(rest[0][0], rest[1][0], rest[2][0]), x1 = Math.max(rest[0][0], rest[1][0], rest[2][0]);
    for (const [X, Y] of CLIFFS) {
      if (x1 < X - .02 || rest.length < 3) continue;
      if (x0 < X - .02) continue;   /* it reaches over the cliff: left whole */
      const [under, over] = cut(rest, p => p[1] - (Y - (p[0] - X) / LONG));
      if (under.length > 2) keep(under, out[0]); rest = over;
    }
    if (rest.length > 2) keep(rest, out[1]);
  }
  return out;
}

/* ---------- Shadows on the ground ---------- */
/** One picture of every shadow that lies on the ground, seen from above. cast(points, y0, y1, ground): what stands on `points` ([[x, z]…]) between two
    heights, swept to the east. It falls on every step of the land below it too, and on each of the BENCHES at its own height. mesh(yAt, cuts): the squares of ground that have a shadow in them, laid
    at the height yAt(x, z) (null: nothing lies there), cut along cuts.x and cuts.z. at(x, z): 1 in the sun … 0 in shade. */
export function createShade({ area: [x0, x1, z0, z1], px = 4 }) {
  const w = Math.ceil((x1 - x0) * px), h = Math.ceil((z1 - z0) * px), c = sheet(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.setTransform(px, 0, 0, px, -x0 * px, -z0 * px); g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = 1 / px; g.lineJoin = 'round';
  const area = pts => { g.beginPath(); pts.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.closePath(); g.fill(); g.stroke(); };
  /* the steps of the land from the west to the east: a shadow falls on the one where the thing stands, and on those below it */
  const steps = [...GROUND.map(([edge, y], i) => ({ a: Math.max(x0, edge), b: i ? GROUND[i - 1][0] : x1, e: z0, f: z1, y })).reverse().map(st => ({ ...st, holes: BENCHES.filter(h => h[0] >= st.a && h[1] <= st.b) })), ...BENCHES.map(([a, b, e, f, y]) => ({ a, b, e, f, y, holes: [] }))];
  const s = {
    cast(pts, y0, y1) {
      const from = Math.min(...pts.map(p => p[0]));
      for (const st of steps) {
        if (st.b <= from || y1 <= st.y + .02) continue;
        const lo = Math.max(0, y0 - st.y) * LONG, hi = (y1 - st.y) * LONG, a = pts.map(([x, z]) => [x + lo, z]), b = pts.map(([x, z]) => [x + hi, z]);
        g.save(); g.beginPath(); g.rect(st.a, st.e, st.b - st.a, st.f - st.e); for (const [a, b, e, f] of st.holes) g.rect(a, e, b - a, f - e); g.clip('evenodd');
        area(a); area(b); a.forEach((p, i) => { const j = (i + 1) % a.length; area([p, a[j], b[j], b[i]]); });
        g.restore();
      }
      return s;
    },
    box: (a, b, e, f, y0, y1) => s.cast([[a, e], [b, e], [b, f], [a, f]], y0, y1),
    round: (x, z, r, y0, y1) => s.cast(Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(i * Math.PI / 4), z + r * Math.sin(i * Math.PI / 4)]), y0, y1),
    /** A straight piece of a rail, a beam or a rope between two points [x, y, z]. */
    beam(p, q, t = .12) { const n = Math.max(1, Math.ceil(Math.abs(q[1] - p[1]) / 1.5)); for (let i = 0; i < n; i++) { const a = p.map((v, k) => v + (q[k] - v) * i / n), b = p.map((v, k) => v + (q[k] - v) * (i + 1) / n), y = (a[1] + b[1]) / 2, dx = (b[1] - a[1]) * LONG; s.cast([[a[0], a[2] - t / 2], [b[0] + dx * 0, b[2] - t / 2], [b[0], b[2] + t / 2], [a[0], a[2] + t / 2]], y - .06, y + .06); } return s; },
    mesh(yAt, cuts = { x: [], z: [] }, cell = 4) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      const d = g.getImageData(0, 0, w, h).data, dark = s.dark = new Uint8Array(w * h), lit = new Uint8Array(w * h);
      /* one number for each point, 1 in the sun: a quarter of what a picture in colours takes. It lies the other way round than a canvas does. */
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const on = d[(j * w + i) * 4] < 128; dark[j * w + i] = on ? 1 : 0; lit[(h - 1 - j) * w + i] = on ? 0 : 255; }
      const map = new THREE.DataTexture(lit, w, h, THREE.RedFormat); map.name = 'mountain shade'; map.magFilter = map.minFilter = THREE.NearestFilter; map.unpackAlignment = 1; map.needsUpdate = true;
      const tint = new THREE.Color().setRGB(...LIT.map((v, i) => (SHADE[i] / (SHADE[i] + (v - SHADE[i]) * .97)) ** (1 / 2.2)), THREE.SRGBColorSpace);   /* what is painted there is multiplied by it, as colours of the screen */
      const edges = (lo, hi, extra) => [...new Set([...Array.from({ length: Math.ceil((hi - lo) / cell) + 1 }, (_, i) => Math.min(hi, lo + i * cell)), ...extra.filter(v => v > lo && v < hi)])].sort((a, b) => a - b);
      const xs = edges(x0, x1, cuts.x ?? []), zs = edges(z0, z1, cuts.z ?? []), pos = [], uv = [];
      const any = (a, b, e, f) => { for (let j = Math.floor((e - z0) * px); j < Math.min(h, Math.ceil((f - z0) * px)); j++) for (let i = Math.floor((a - x0) * px); i < Math.min(w, Math.ceil((b - x0) * px)); i++) if (dark[j * w + i]) return true; return false; };
      /* strips from the north to the south: squares that follow each other at one height are one piece */
      const piece = (a, b, e, f, y) => { for (const [x, z] of [[a, f], [b, f], [b, e], [a, f], [b, e], [a, e]]) { pos.push(x, y + .03, z); uv.push((x - x0) * px / w, 1 - (z - z0) * px / h); } };
      for (let i = 0; i + 1 < xs.length; i++) {
        const a = xs[i], b = xs[i + 1]; let run = null;
        for (let j = 0; j + 1 < zs.length; j++) {
          const e = zs[j], f = zs[j + 1], y = yAt((a + b) / 2, (e + f) / 2), on = y !== null && any(a, b, e, f);
          if (run && (!on || y !== run[1])) { piece(a, b, run[0], e, run[1]); run = null; }
          if (on && !run) run = [e, y];
        }
        if (run) piece(a, b, run[0], zs.at(-1), run[1]);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      mesh.material.onBeforeCompile = p => { p.uniforms.tint = { value: tint }; p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tint;').replace('#include <map_fragment>', 'if (texture2D(map, vMapUv).r < .5) diffuseColor.rgb = tint;'); };
      mesh.material.customProgramCacheKey = () => 'mountain shade';
      mesh.name = 'mountain shade'; mesh.matrixAutoUpdate = false; mesh.renderOrder = 1;
      return mesh;
    },
    at(x, z) { const i = Math.floor((x - x0) * px), j = Math.floor((z - z0) * px); return i >= 0 && j >= 0 && i < w && j < h && s.dark?.[j * w + i] ? 0 : 1; }
  };
  return s;
}

/* ---------- Pictures ---------- */
const rnd = dice(57), pick = list => list[Math.floor(rnd() * list.length)];
const speck = (g, w, h, colours, n, long = 1) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(colours); g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1 + (rnd() < .3) * long, 1); } };
/** Rock that nobody cut: broken into large faces of rose, ochre and cream, as the weather left them, with two seams that run level (a pale one and a dark
    one) and cracks that go down. 128 px for 8 m; the seams lie at the same height on every wall. In the shade of a cliff all of it turns violet. */
function rock() {
  const T = ['#8a5f78', '#c08d86', '#d6a391', '#e3b79d', '#efcdb0', C.ochre, '#fbe9da'];
  return paint(128, 128, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 34; n++) {   /* faces: four-cornered, wider than high, each over the edge too so that the picture repeats */
      const x = rnd() * w, y = rnd() * h, a = 14 + rnd() * 26, c = 7 + rnd() * 14, k = rnd() * 6 - 3; g.fillStyle = T[1 + Math.floor(rnd() * 4)];
      for (const [dx, dy] of [[0, 0], [-w, 0], [0, -h], [-w, -h]]) { g.beginPath(); g.moveTo(x + dx, y + dy + k); g.lineTo(x + dx + a, y + dy); g.lineTo(x + dx + a - k, y + dy + c); g.lineTo(x + dx + 2, y + dy + c + k * .5); g.closePath(); g.fill(); }
    }
    g.fillStyle = T[6]; g.fillRect(0, 41, w, 3); g.fillStyle = T[4]; g.fillRect(0, 44, w, 1); g.fillStyle = T[0]; g.fillRect(0, 99, w, 2); g.fillStyle = T[1]; g.fillRect(0, 101, w, 1);
    for (let n = 0; n < 6; n++) { g.fillStyle = T[n % 2]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1 + (n % 2), 14 + rnd() * 30); }
    speck(g, w, h, [T[1], T[4], T[5]], 110, 2);
  }, { grain: 6 });
}
/** A face that the saw left: pale blocks two metres long, the grooves of the drill, ochre where iron bled, a few rose blocks and fresh white ones. */
function sawn() {
  const T = ['#b99a9c', '#d9bfae', C.sawn, '#fbeee2', C.fresh, C.rose, C.ochre];
  return paint(128, 128, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += 16, r++) {
      for (let x = (r * 23) % 32 - 32; x < w; x += 32) { const k = rnd(); g.fillStyle = k < .12 ? T[5] : k < .3 ? T[4] : k < .55 ? T[3] : k < .7 ? T[1] : T[2]; g.fillRect(x + 1, y + 1, 31, 15); g.fillStyle = T[1]; g.fillRect(x, y, 1, 16); }
      g.fillStyle = T[0]; g.fillRect(0, y, w, 1); g.fillStyle = T[3]; g.fillRect(0, y + 1, w, 1);
    }
    for (let x = 3; x < w; x += 5 + Math.floor(rnd() * 4)) { g.fillStyle = rnd() < .5 ? T[1] : T[3]; const y = Math.floor(rnd() * 8) * 16; g.fillRect(x, y + 2, 1, 13); }
    for (let n = 0; n < 9; n++) { g.fillStyle = T[6]; const x = Math.floor(rnd() * w), y = Math.floor(rnd() * 8) * 16; g.fillRect(x, y, 1 + (rnd() < .4), 10 + rnd() * 26); }
    speck(g, w, h, [T[1], T[3], T[0]], 120);
  }, { grain: 5 });
}
/** The floor of the quarry: trodden dust of cut stone, with white chips, ochre flecks and a few violet pebbles. */
function floor() {
  const T = ['#cfa9a2', '#e4c8ba', C.floor, '#fbece2', C.fresh, C.ochre, '#a488b4'];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = T[1 + Math.floor(rnd() * 3)]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 9, 2 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); }
    speck(g, w, h, [T[0], T[3], T[3], T[1]], 170); speck(g, w, h, [T[4], T[4], T[5], T[6]], 46, 2);
  }, { grain: 5 });
}
/** Cut stone laid as paving: slabs of half a metre (the picture is 2 m), each a little different, dark joints, a chipped corner here and there. */
function cut() {
  const T = ['#a98f9e', '#dcc6b8', '#ecdccb', '#f6ebde', C.fresh, '#ecc7b6', '#e6cf9f'];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[0]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += 16, r++) for (let x = r % 2 ? -8 : 0; x < w; x += 16) { const k = rnd(); g.fillStyle = k < .1 ? T[5] : k < .2 ? T[6] : k < .42 ? T[1] : k < .8 ? T[2] : T[3]; g.fillRect(x + 1, y + 1, 15, 15); g.fillStyle = T[3]; g.fillRect(x + 1, y + 1, 15, 1); if (rnd() < .3) { g.fillStyle = T[0]; g.fillRect(x + 1 + (rnd() < .5 ? 13 : 0), y + 14, 2, 2); } }
    speck(g, w, h, [T[1], T[3]], 50);
  }, { grain: 4 });
}
/** A wall that a mason built: courses of white and cream blocks, half a metre by a quarter. */
function wall() {
  const T = ['#b39aa4', '#e2cfc0', C.wall, '#fdf4e8', '#efcdbd'];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[0]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += 8, r++) for (let x = r % 2 ? -8 : 0; x < w; x += 16) { const k = rnd(); g.fillStyle = k < .08 ? T[4] : k < .3 ? T[1] : k < .75 ? T[2] : T[3]; g.fillRect(x + 1, y + 1, 15, 7); }
    for (let n = 0; n < 4; n++) { g.fillStyle = T[1]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1, 6 + rnd() * 16); }
    speck(g, w, h, [T[1], T[3]], 40);
  }, { grain: 4 });
}
/** A roof of split violet slate: rows that overlap, a pale edge on each, a rusty one now and then. */
function slate() {
  const T = ['#4f3d6a', '#6c5a8e', C.slate, '#a593bf', '#a06a58'];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += 8, r++) { for (let x = r % 2 ? -5 : 0; x < w; x += 10) { const k = rnd(); g.fillStyle = k < .06 ? T[4] : k < .4 ? T[1] : k < .8 ? T[2] : T[3]; g.fillRect(x + 1, y, 9, 7); g.fillStyle = T[0]; g.fillRect(x, y, 1, 8); } g.fillStyle = T[0]; g.fillRect(0, y + 7, w, 1); g.fillStyle = T[3]; g.fillRect(0, y, w, 1); }
  }, { grain: 4 });
}
/** One block as it came off the saw: pale, with the lines of the saw across it, half holes of the drill along an edge, a darker rim. The whole picture is one face. */
function blockFace() {
  const T = ['#cdb1a8', '#e6d2c2', '#f4e6d8', C.fresh, C.ochre];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let y = 3; y < h; y += 5 + Math.floor(rnd() * 4)) { g.fillStyle = rnd() < .5 ? T[1] : T[3]; g.fillRect(0, y, w, 1); }
    for (let i = 0; i < 6; i++) { g.fillStyle = T[1 + Math.floor(rnd() * 3)]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 12, 3 + rnd() * 6, rnd() * 3, 0, 7); g.fill(); }
    g.fillStyle = T[0]; g.fillRect(0, 0, w, 1); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); for (let x = 5; x < w; x += 9) g.fillRect(x, 1, 2, 5);
    g.fillStyle = T[4]; g.fillRect(Math.floor(rnd() * w), 6, 1, 14); speck(g, w, h, [T[1], T[3]], 30);
  }, { grain: 4 });
}
/** The bed of a rail seen from above: sleepers of dark wood across trodden dust. 2 m of track. */
function ties() {
  const T = ['#6b4a40', '#8a6250', '#dcc0ae', C.floor];
  return paint(32, 32, T, (g, w, h) => { g.fillStyle = T[3]; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = T[2]; g.fillRect(rnd() * w, rnd() * h, 4, 2); } for (const x of [3, 19]) { g.fillStyle = T[1]; g.fillRect(x, 0, 5, h); g.fillStyle = T[0]; g.fillRect(x, 0, 1, h); g.fillRect(x + 1, Math.floor(rnd() * h), 3, 1); } }, { grain: 5 });
}
/** Swept pale stone, for the floor of a machine: calm, so that what is drawn on it is the clearest thing there. */
function pale() {
  const T = tones('#f1e8f0', .9, .96, 1, 1.03);
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) { g.fillStyle = T[1 + Math.floor(rnd() * 3)]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 7, 2 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); } speck(g, w, h, [T[0], T[3]], 36); }, { grain: 4 });
}
/** The water of the ravine from above, 6 m: deep and still as the bay, with a few short strokes far apart. room.js moves it in steps. */
function water() {
  const T = ['#4b5290', '#5a609a', '#666ca6', '#959cc8'];
  return paint(64, 64, T, (g, w, h) => { g.fillStyle = T[1]; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = T[i % 2 ? 0 : 2]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 5 + Math.floor(rnd() * 11), 1); } for (let i = 0; i < 5; i++) { g.fillStyle = T[3]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 3 + Math.floor(rnd() * 4), 1); } }, { grain: 3 });
}
/** Planks that have seen weather: grey in the grain, warm where feet keep them clean. */
function plank() {
  const T = ['#5e4038', '#8a5c44', C.wood, '#c58a5c', '#a39088'];
  return paint(32, 32, T, (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = T[0]; g.fillRect(x, 0, 1, h); g.fillStyle = T[x % 16 ? 3 : 1]; g.fillRect(x + 2, 0, 2, h); if (rnd() < .6) { g.fillStyle = T[4]; g.fillRect(x + 5, Math.floor(rnd() * h), 2, 6 + rnd() * 10); } g.fillStyle = T[0]; g.fillRect(x + 1, Math.floor(rnd() * h), 7, 1); } speck(g, w, h, [T[1], T[0]], 24); }, { grain: 8 });
}

/** Thin things do not stop the camera: nearer to the lens than GONE they are not drawn, and up to WHOLE they come in squares (as on the coast). */
const GONE = 2.3, WHOLE = 3.7;
function thin(material) {
  material.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAway;').replace('#include <project_vertex>', '#include <project_vertex>\nvAway = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAway;\nfloat grid(vec2 p) { p = floor(mod(p, 4.)); vec2 a = mod(p, 2.), b = floor(p * .5); return (mod(2. * a.x + 3. * a.y, 4.) * 4. + mod(2. * b.x + 3. * b.y, 4.) + .5) / 16.; }')
      .replace('void main() {', `void main() {\nif ((vAway - ${GONE}) / ${(WHOLE - GONE).toFixed(2)} < grid(gl_FragCoord.xy)) discard;`);
  };
  material.customProgramCacheKey = () => 'mountain thin';
  return material;
}

let look = null;
export function createLook() {
  if (look) return look;
  const coast = coastLook(), rep = (c, name) => { const m = flat(texture(c)); m.name = `mountain ${name}`; return m; }, plain = flat();
  plain.name = 'mountain plain';
  const ground = rep(floor(), 'floor');
  return look = { at: coast.at, T: coastProps(coast.at),
    mat: { plain, rock: rep(rock(), 'rock'), sawn: rep(sawn(), 'sawn'), cut: rep(cut(), 'cut'), floor: ground, gravel: ground, wall: rep(wall(), 'wall'), slate: rep(slate(), 'slate'), pale: rep(pale(), 'pale'), block: rep(blockFace(), 'block'), ties: rep(ties(), 'ties'), plank: rep(plank(), 'plank'), water: rep(water(), 'water'), thin: thin(flat()), sheet: coast.mat.sheet, thinSheet: coast.mat.thinSheet } };
}

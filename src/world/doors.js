/* The doors that move. K25 has two leaves that swing inwards and a room full of light behind them.
   Every other door is a picture on the wall, so one spare door stands in for whichever is being rattled.
   Over the door of K25 hangs a glass tube that fills with light as the class gets on, and behind the desks,
   across the way east, stands an iron gate that nobody has a key for yet.
     createDoors(k)   { group, set(id, open), knock(id), bar(share), update(dt) }
     GATE_SAYS        what you find out when you lean on the gate */
import * as THREE from 'three';
import { block, loft, pose } from '../engine/shapes.js';
import { BANDS, RECESS, SUNK, skinOf } from './buildings.js';
import { DOORS, GATE, NORTH, PAVEMENT, door, facing } from './layout.js';
import { bake } from './light.js';
import { board, lump, quad, rect, site, TILE } from './mason.js';
import { C, mix } from './palette.js';
import { mirrored } from './skins.js';

const SWING = 1.47, RATTLE = .32;

export const GATE_SAYS = [
  { text: 'Καγκελόπορτα με αλυσίδα, λουκέτο, και ένα δεύτερο λουκέτο που κλειδώνει το πρώτο.' },
  { who: 'Χαρτί στην καγκελόπορτα', voice: 'paper', text: '«Ανοίγει μόλις αποφασιστεί πού βγάζει. Η Επιτροπή συνεδριάζει.»' },
  { text: 'Πίσω της ο δρόμος συνεχίζει. Το ξέρει κι αυτός. Απλώς περιμένει έγκριση.' }
];

const mesh = (s, material) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
  return new THREE.Mesh(g, material);
};

/* ---------- The tube over the door of K25 ---------- */

/** How far the class is, 0 to 1, as light in a tube with twelve marks, right under the white band. It is read from the middle
    of the yard, where the camera is 18 m away and the whole of it is 85 pixels long and 7 high: so it is one bright colour
    in a dark case, and nothing else. The first evening of a course moves it by a hundredth, which would be less than a pixel there:
    so whatever is more than nothing shows as LEAST of the tube, three pixels, and the tube is seen to have come on.
    Everything but the light itself is part of the wall. Returns { set(share, now), update(dt) }. */
const LEAST = .035;
function gauge(k, group, K, w) {
  const WIDE = 4.4, y1 = BANDS[0][0] - .02, y0 = y1 - .38, RIM = .07, a = K.x - WIDE / 2, b = K.x + WIDE / 2, inner = WIDE - RIM * 2;
  const dark = { at: w.at, light: 'none' }, D = .08;
  k.add(lump(a, b, y0, y1, 0, D), k.plain, { at: w.at, tint: C.green, line: true });
  k.add(rect(a + RIM, b - RIM, y0 + RIM, y1 - RIM, D + .002), k.plain, { ...dark, tint: '#14262a' });
  for (let i = 1; i < 12; i++) { const u = a + RIM + inner * i / 12; k.add(rect(u - .012, u + .012, y0 + RIM, y1 - RIM, D + .008), k.plain, { ...dark, tint: C.greenDark }); }
  /* The light: two strips, the upper one paler, as a tube shines. Its length is its scale. */
  const g = new THREE.BufferGeometry(), h = y1 - y0 - RIM * 2, lo = new THREE.Color('#ffc13a'), mid = new THREE.Color('#ffe27a'), hi = new THREE.Color('#fff6c4');
  const P = [], Q = [], strip = (v0, v1, c0, c1) => { for (const [x, v, c] of [[0, v0, c0], [1, v0, c0], [1, v1, c1], [0, v0, c0], [1, v1, c1], [0, v1, c1]]) { P.push(x, v, 0); Q.push(c.r, c.g, c.b); } };
  strip(0, .45, lo, mid); strip(.45, 1, mid, hi);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3));
  const light = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  light.position.set(a + RIM, y0 + RIM, NORTH + D + .005);
  light.visible = false;
  group.add(light);
  let want = 0, shown = 0;
  const show = () => { light.visible = shown > .0005; light.scale.set(inner * Math.max(LEAST, shown), h, 1); };
  return {
    /** now: without the two seconds it takes to get there. */
    set(share, now = false) { want = Math.max(0, Math.min(1, share || 0)); if (now) { shown = want; show(); } },
    update(dt) {
      if (shown === want) return;
      shown += (want - shown) * (1 - Math.exp(-dt * 2.2));
      if (Math.abs(want - shown) < .002) shown = want;
      show();
    }
  };
}

/* ---------- The gate behind the desks ---------- */

/** Iron on a low wall, two stone posts with a ball on each, two leaves chained together, and over them an arch
    with a plate that is still waiting for a name. All of it stands in the shade of the south building. */
function gate(k) {
  const { x: X, z0, z1, post, from, to, bay } = GATE, IRON = C.iron, STONE = mix(C.white, C.cream, .35), shade = { light: 'shade' };
  const FOOT = .45, RAIL = 2.02, TIP = 2.16, T = .02;
  const iron = (s, more) => k.add(s, k.plain, { tint: IRON, ...shade, ...more }), stone = (s, more) => k.add(s, k.wall, { tint: STONE, ...shade, line: true, ...more });
  /** A bar that stands at (x, z). The camera can rise over the gate and look down on it, so it has a top. */
  const bar = (x, z, y0, y1) => iron(block(x - T, x + T, y0, y1, z - T, z + T, { skip: 'y' }));
  /** A railing on a low wall from (ax, az) to (bx, bz), along x or along z. */
  const fence = (ax, az, bx, bz) => {
    const along = az === bz, len = along ? bx - ax : bz - az, n = Math.round(len / .17), at = t => along ? [ax + len * t, az] : [ax, az + len * t];
    stone(along ? block(ax, bx, 0, FOOT, az - .13, az + .13, { size: TILE }) : block(ax - .13, ax + .13, 0, FOOT, az, bz, { size: TILE }));
    for (const y of [FOOT + .16, RAIL]) iron(along ? block(ax, bx, y - .03, y + .03, az - .025, az + .025, { skip: 'xX' }) : block(ax - .025, ax + .025, y - .03, y + .03, az, bz, { skip: 'zZ' }));
    for (let i = 0; i < n; i++) bar(...at((i + .5) / n), FOOT, TIP);
  };
  fence(X, from, X, z0 - post / 2); fence(X, z1 + post / 2, X, to); fence(bay.x0, bay.z, bay.x1, bay.z);

  const P = post / 2, H = GATE.h, ball = loft([[0, .05], [.05, .15], [.17, .19], [.29, .15], [.34, .04]], 6);
  for (const z of [z0, z1]) {
    stone(block(X - P, X + P, 0, H, z - P, z + P, { size: TILE }));
    stone(block(X - P - .05, X + P + .05, H, H + .1, z - P - .05, z + P + .05, { size: TILE }));
    k.add(ball, k.plain, { at: pose(X, H + .1, z), tint: STONE, ...shade, line: true });
  }
  /* The leaves: bars that rise towards the middle, where the two meet. */
  const a = z0 + P + .04, b = z1 - P - .04, mid = (a + b) / 2, n = 18;
  for (const y of [.2, 1.08, RAIL - .12]) iron(block(X - .025, X + .025, y - .035, y + .035, a, b, { skip: 'zZ' }));
  for (let i = 0; i <= n; i++) { const t = i / n; bar(X, a + (b - a) * t, .14, RAIL + .05 + .42 * Math.sin(Math.PI * t) ** .8); }
  for (const s of [-1, 1]) iron(block(X - .035, X + .035, .14, RAIL + .5, mid + s * .035 - .03, mid + s * .035 + .03, { skip: 'y' }));
  /* What keeps them shut, and the paper that says why. */
  const west = (z0, z1, y0, y1, d) => block(X - d, X - d + .008, y0, y1, z0, z1);
  k.add(block(X - .09, X + .09, 1.02, 1.14, mid - .2, mid + .2), k.plain, { tint: '#77787c', ...shade, line: true });
  k.add(block(X - .11, X - .03, .84, 1.03, mid - .075, mid + .075), k.plain, { tint: '#d0a33c', ...shade, line: true });
  k.add(block(X - .12, X - .05, .66, .82, mid + .02, mid + .14), k.plain, { tint: '#b98a2c', ...shade, line: true });
  k.add(west(mid - .86, mid - .5, 1.24, 1.72, .045), k.plain, { tint: '#fffdf2', ...shade });
  for (const y of [1.6, 1.52, 1.44, 1.36]) k.add(west(mid - .82, mid - (y < 1.4 ? .66 : .54), y - .012, y + .012, .05), k.plain, { tint: '#8f8794', ...shade });
  /* The arch, from one ball to the other. */
  const top = H + .44, rise = .78, N = 8, at = i => [mid + (z0 - mid + .02) * Math.cos(Math.PI * i / N), top - .3 + rise * Math.sin(Math.PI * i / N)];
  for (let i = 0; i < N; i++) {
    const [za, ya] = at(i), [zb, yb] = at(i + 1), len = Math.hypot(zb - za, yb - ya);
    iron(block(-.03, .03, -.03, .03, 0, len), { at: pose(X, ya, za, 0, 1, -Math.atan2(yb - ya, zb - za)) });
  }
  k.add(block(X - .03, X + .03, top + rise - .52, top + rise - .16, mid - .62, mid + .62), k.plain, { tint: mix(C.cream, C.white, .5), ...shade, line: true });
  for (const s of [-1, 1]) iron(block(X - .02, X + .02, top + rise - .16, top + rise - .05, mid + s * .4 - .02, mid + s * .4 + .02, { skip: 'y' }));
}

/** k: the yard's kit (yard.js). Returns { group, set(id, open), knock(id), bar(share, now), update(dt) }. */
export function createDoors(k) {
  const group = new THREE.Group(), K = door('k25'), w = site('S', NORTH), u0 = K.x - K.w / 2, u1 = K.x + K.w / 2, y = PAVEMENT, h = K.h;

  /* The doorway: a metre of wall on each side, a ceiling, and the classroom beyond, brighter than the afternoon. */
  const warm = { at: w.at, tint: '#ffe6a6', light: 'none' }, uv = [0, 0, 1 / TILE, h / TILE], foot = y - SUNK;
  k.add(quad([u0, foot, 0], [u0, foot, -1], [u0, h, -1], [u0, h, 0], uv), k.wall, warm);
  k.add(quad([u1, foot, -1], [u1, foot, 0], [u1, h, 0], [u1, h, -1], uv), k.wall, warm);
  k.add(quad([u0, h, 0], [u0, h, -1], [u1, h, -1], [u1, h, 0], uv), k.wall, { ...warm, tint: '#f2cf84' });
  k.add(rect(u0 - .03, u1 + .03, y - .03, h + .03, -1, k.at.inside), k.pics, { at: w.at, light: 'none' });

  /* Two leaves, hinged on the jambs. */
  const wide = K.w / 2 - .012, tall = h - y - .02, wood = new THREE.MeshBasicMaterial({ map: k.map, fog: false }), sunny = bake([0, 0, 1], [K.x, 1.5, NORTH]);
  const leaves = [-1, 1].map(s => {
    const m = mesh(s < 0 ? board(0, wide, 0, tall, -.05, 0, k.at.leaf) : board(-wide, 0, 0, tall, -.05, 0, mirrored(k.at.leaf)), wood);
    m.position.set(s < 0 ? u0 : u1, y, NORTH - .05);
    group.add(m);
    return m;
  });

  /* Light: a soft glow on the wall round the door, and a wedge across the pavement that grows as the leaves swing.
     It is added to what is there, so it costs two see-through layers and only here. */
  const glow = new THREE.MeshBasicMaterial({ map: k.glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const z0 = NORTH + .02, reach = -8.62 - z0, x = K.x, d = NORTH + .27;
  const lamp = mesh({ pos: [x - 2.4, y, d, x + 2.4, y, d, x + 2.4, 4.5, d, x - 2.4, y, d, x + 2.4, 4.5, d, x - 2.4, 4.5, d], uv: [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1] }, glow);
  const wedge = mesh({ pos: [-K.w / 2, 0, 0, -K.w / 2 - 1.5, 0, reach, K.w / 2 + 1.5, 0, reach, -K.w / 2, 0, 0, K.w / 2 + 1.5, 0, reach, K.w / 2, 0, 0], uv: [.5, .5, .5, .86, .5, .86, .5, .5, .5, .86, .5, .5] }, glow.clone());
  wedge.position.set(x, y + .012, z0);
  lamp.renderOrder = wedge.renderOrder = 2;
  group.add(lamp, wedge);

  /* The spare door. */
  const spare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ map: k.map, fog: false }));
  spare.visible = false;
  group.add(spare);
  const locked = {};
  for (const d of DOORS) {
    if (d.open) continue;
    const [fx, fz] = facing[d.face], base = d.z === NORTH ? PAVEMENT : 0, back = RECESS - .03;
    locked[d.id] = { d, fx, fz, base, x: d.x - fx * back, z: d.z - fz * back, turn: Math.atan2(fx, fz), uv: k.at[skinOf(d)], tone: bake([fx, 0, fz], [d.x, 1.5, d.z]) };
  }
  const tube = gauge(k, group, K, w);
  gate(k);
  let shaking = null, t = 0, open = -1;

  const doors = {
    group,
    /** open: 0 shut, 1 wide open. */
    set(id, v) {
      if (id !== 'k25' || v === open) return;
      open = v;
      leaves[0].rotation.y = v * SWING; leaves[1].rotation.y = -v * SWING;
      /* Shut, the leaves are in the sun. Open, they stand in the light of the room. */
      wood.color.setRGB(sunny[0] + (1 - sunny[0]) * v, sunny[1] + (.93 - sunny[1]) * v, sunny[2] + (.74 - sunny[2]) * v);
      glow.opacity = .2 + .25 * v;
      wedge.material.opacity = .75 * v; wedge.scale.z = .25 + .75 * v; wedge.visible = v > .02;
    },
    /** Somebody tried a locked door: it jumps in its frame and settles. */
    knock(id) {
      const q = locked[id];
      if (!q) return;
      const { d, uv: [a, b, c, e] } = q, at = spare.geometry.attributes.uv;
      at.setXY(0, a, e); at.setXY(1, c, e); at.setXY(2, a, b); at.setXY(3, c, b); at.needsUpdate = true;
      spare.scale.set(d.w, d.h - q.base, 1);
      spare.rotation.set(0, q.turn, 0);
      spare.material.color.setRGB(...q.tone);
      shaking = q; t = 0; spare.visible = true;
      doors.update(0);
    },
    /** share: how far the class is, 0 to 1. */
    bar: tube.set,
    update(dt) {
      tube.update(dt);
      if (!shaking) return;
      t += dt;
      if (t >= RATTLE) { shaking = null; spare.visible = false; return; }
      const fade = 1 - t / RATTLE, out = .045 * fade * Math.abs(Math.sin(t * 62));
      spare.position.set(shaking.x + shaking.fx * out, shaking.base, shaking.z + shaking.fz * out);
      spare.rotation.z = .016 * fade * Math.sin(t * 97);
    }
  };
  doors.set('k25', 0);
  return doors;
}

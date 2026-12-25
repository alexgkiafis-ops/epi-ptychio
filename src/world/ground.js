/* What you walk on: octagonal blocks with yellow parking lines, square slabs on the pavements,
   the drain, and the mopped floor of the arcade. Shadows come from the map in light.js. */
import * as THREE from 'three';
import { block } from '../engine/shapes.js';
import { dice } from '../engine/paint.js';
import { DESKS, DRAIN, EAST, NORTH, PASSAGE, PAVEMENT, ROOF, SOUTH, STOA, STOA_PILLARS, WEST, WET_SIGNS, door } from './layout.js';
import { GROUND, SHADE } from './light.js';
import { C, far, mix } from './palette.js';
import { quad, rect, site, TILE } from './mason.js';
import { FAR_EAST } from './buildings.js';
import { part } from './skins.js';

/** Where the dry floor ends. The collision starts to slide you a little later (WET.x0). */
const MOPPED = 16.25, ARCADE_END = 40;
/** How far the ground goes on: further than the haze lets you see. */
const AWAY = 170;

/* Ground is not in the batch: it needs a second set of texture coordinates, for the map of shadows. */
function pile(light, alpha = false) {
  const pos = [], uv = [], uv1 = [], col = [], c = new THREE.Color(), G = GROUND;
  const p = {
    /** lit: 'map' looks the light up on the map; 'lit', 'shade' and 'deep' are for ground beyond it. */
    corner(x, y, z, u, v, tint, lit = 'map', a = 1) {
      pos.push(x, y, z); uv.push(u, v);
      uv1.push(...(lit === 'map' ? [(x - G.x0) / (G.x1 - G.x0), 1 - (z - G.z0) / (G.z1 - G.z0)] : light.spot[lit]));
      c.set(tint); col.push(c.r, c.g, c.b); if (alpha) col.push(a);
    },
    /** A flat rectangle. size: metres that one picture covers. */
    rect(x0, x1, z0, z1, { y = 0, tint = '#ffffff', size = 2, lit = 'map' } = {}) {
      for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) p.corner(x, y, z, x / size, -z / size, tint, lit);
    },
    mesh(material) {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', pos, 3], ['uv', uv, 2], ['uv1', uv1, 2], ['color', col, alpha ? 4 : 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, material);
      m.matrixAutoUpdate = false;
      return m;
    }
  };
  return p;
}

/** k: the yard's kit (yard.js). light: from groundLight(). Returns a group, and adds what belongs in the batch. */
export function createGround(k, light) {
  const lit = (map, fog, more) => new THREE.MeshBasicMaterial({ map, lightMap: light.map, lightMapIntensity: Math.PI, vertexColors: true, fog, ...more });
  /* away: the same two outside the yard, where there is haze. */
  const stone = pile(light), slab = pile(light), away = { stone: pile(light), slab: pile(light) }, wet = pile(light, true), group = new THREE.Group(), K = door('k25');
  const T = 1.6;

  /* The yard itself. Blocks lie under everything, and run in under the walls so that no light shows along their feet;
     slabs lie a hair above them. */
  const U = .3, UP = .004, tile = { tint: C.tile, size: T, y: UP };
  stone.rect(WEST - U, EAST + .5, NORTH - U, SOUTH + U, { tint: C.stone });
  slab.rect(WEST - U, EAST, 8.4, SOUTH + U, tile);
  slab.rect(10.8, EAST + U, -8.6, STOA.z0, tile);
  slab.rect(10.8, EAST, STOA.z0, 8.4, tile);

  /* Parking bays that nobody keeps to: rows of yellow blocks. */
  const line = { tint: C.stoneLine, y: .006 };
  for (let x = -11; x <= 7; x += 3) stone.rect(x, x + .25, -8.6, -3.5, line);
  for (let x = -11; x < 7; x += 2) stone.rect(x + .25, x + 1.25, -3.5, -3.25, line);

  /* Where engines have dripped for years, and where the blocks were once dug up and put back. */
  const r0 = dice(19), stain = mix(C.stone, '#3b3344', .3), patch = mix(C.stone, C.white, .3);
  for (const [x, z, a, b] of [[-9.4, -5.9, .7, .45], [-6.4, -6.6, .5, .6], [-.4, -5.4, .65, .4], [2.4, -6.3, .45, .55], [-3.2, -4.4, .5, .35], [5.6, -5.2, .4, .5]]) {
    const pts = Array.from({ length: 7 }, (_, i) => { const q = i / 7 * Math.PI * 2, k = .7 + r0() * .5; return [x + Math.cos(q) * a * k, z + Math.sin(q) * b * k]; });
    for (let i = 1; i + 1 < pts.length; i++) for (const [px, pz] of [pts[0], pts[i + 1], pts[i]]) stone.corner(px, .005, pz, px / 2, -pz / 2, stain);
  }
  stone.rect(-6.5, -4.25, 3.5, 5.75, { tint: patch, y: .005 }); stone.rect(4.25, 5.5, -1.75, 1, { tint: patch, y: .005 });

  /* The raised pavement along the north side, with a kerb of painted concrete. It goes on into the doorway of K25, in the light from inside. */
  const y = PAVEMENT, x0 = -12.2, z1 = -8.6, kerb = { tint: C.kerb, size: T, y }, k0 = K.x - K.w / 2, k1 = K.x + K.w / 2;
  slab.rect(x0 + .25, EAST + U, NORTH, z1 - .25, { ...tile, y });
  slab.rect(x0 + .25, k0, NORTH - U, NORTH, { ...tile, y }); slab.rect(k1, EAST + U, NORTH - U, NORTH, { ...tile, y });
  slab.rect(x0, EAST + U, z1 - .25, z1, kerb);
  slab.rect(x0, x0 + .25, NORTH - U, z1 - .25, kerb);
  const edge = mix(C.kerb, C.ochre, .5), face = ([ax, az], [bx, bz]) => { for (const [x, z, q] of [[ax, az, 0], [bx, bz, 0], [bx, bz, y], [ax, az, 0], [bx, bz, y], [ax, az, y]]) slab.corner(x, q, z, (x + z) / T, q / T, edge); };
  face([x0, z1], [EAST + U, z1]); face([x0, NORTH - U], [x0, z1]);
  /* It runs on a little way under the tiles outside, or a hairline of sky opens along the threshold. */
  slab.rect(k0 - .1, k1 + .1, NORTH - 1 - U, NORTH + .03, { tint: '#ffe9a8', size: T, y: y - .004, lit: 'lit' });

  /* Ways out. Each piece laps under its neighbour, and there is ground under the slabs too: they lie so little above
     the yard that you could look in under their edge, from the height of a shoe. */
  stone.rect(PASSAGE.x0, WEST, PASSAGE.z0 - U, PASSAGE.z1 + U, { tint: C.stone, lit: 'deep' });
  stone.rect(EAST, MOPPED, STOA.z0 - U, STOA.z1, { tint: C.stone });
  away.stone.rect(EAST, FAR_EAST, STOA.z1 - .03, SOUTH + U, { tint: C.stone });
  slab.rect(PASSAGE.x0, WEST, PASSAGE.z0 - U, PASSAGE.z1 + U, { ...tile, lit: 'deep' });
  slab.rect(EAST, MOPPED + .03, STOA.z0 - U, STOA.z1, tile);
  away.slab.rect(EAST, FAR_EAST, STOA.z1 - .03, SOUTH + U, tile);
  away.slab.rect(ARCADE_END - .03, FAR_EAST, STOA.z0 - U, STOA.z1, tile);
  /* The street in the west and the open ground far in the east, both in the sun and mostly haze. */
  away.stone.rect(-AWAY, PASSAGE.x0 + .5, -90, 90, { tint: far(C.asphalt, .15), size: 4, lit: 'lit' });
  away.slab.rect(FAR_EAST - .5, AWAY, -90, 90, { tint: far(C.tile, .3), size: 3.2, lit: 'lit' });

  /* The mopped floor: the same slabs, darker, and thin enough to see the arcade upside down underneath. */
  const r = dice(31), xs = [MOPPED], zs = [];
  for (let x = MOPPED + .55; x < 26.5; x += .95) xs.push(x);
  for (let x = 28.5; x < ARCADE_END; x += 2.3) xs.push(x);
  xs.push(ARCADE_END);
  for (let i = 0; i <= 6; i++) zs.push(STOA.z0 + (STOA.z1 - STOA.z0) * i / 6);
  const damp = mix(C.tile, C.wet, .5), P = xs.map((x, i) => zs.map((z, j) => {
    const edge = i === 0, a = edge ? 1 : i === xs.length - 1 || j === 6 ? .85 : .26 + r() * .3;
    return [edge || i > 12 ? x : x + (r() - .5) * .5 * (i === 1 ? 1.2 : .5), z, edge ? C.tile : mix(damp, C.tile, r() * .18), a];
  }));
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j < 6; j++)
    for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) { const [x, z, tint, o] = P[a][b]; wet.corner(x, .006, z, x / T, -z / T, tint, 'map', o); }

  /* The yard's own ground is painted before everything, the ground outside after the walls that hide most of it. */
  for (const [p, map, fog, order] of [[stone, k.stone, false, -2], [slab, k.slab, false, -2], [away.stone, k.stone, true, 1], [away.slab, k.slab, true, 1]]) {
    const m = p.mesh(lit(map, fog));
    m.renderOrder = order;
    group.add(m);
  }
  const film = wet.mesh(lit(k.slab, true, { transparent: true, depthWrite: false }));
  film.renderOrder = -1;
  film.name = 'film';
  /* Glints on top. They slide as you move, the way light on water follows whoever looks at it. */
  const shine = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: k.glint, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const gp = [], gu = [], gc = [], cols = [[MOPPED + .15, 0], [MOPPED + 1.1, .8], [27, .55], [ARCADE_END, 0]];
  for (let i = 0; i + 1 < cols.length; i++) for (const [a, z] of [[i, STOA.z0], [i, STOA.z1], [i + 1, STOA.z1], [i, STOA.z0], [i + 1, STOA.z1], [i + 1, STOA.z0]]) { const [x, v] = cols[a]; gp.push(x, .01, z); gu.push(x / 4.2, z / 2.1); gc.push(v, v, v); }
  for (const [name, list, n] of [['position', gp, 3], ['uv', gu, 2], ['color', gc, 3]]) shine.geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  shine.matrixAutoUpdate = false;
  group.add(film, shine);
  group.userData.wet = new THREE.Box3(new THREE.Vector3(MOPPED, 0, STOA.z0), new THREE.Vector3(ARCADE_END, .02, STOA.z1));
  /** Call when the player has moved. */
  group.userData.watch = who => { k.glint.offset.set(-who.x * .3, who.z * .12); };

  /* The drain, a metre at a time. All of it lies in the south building's shadow. */
  const { x0: d0, x1: d1, z, w } = DRAIN;
  for (let x = d0; x < d1; x++) {
    const e = Math.min(d1, x + 1);
    k.add(quad([x, .008, z + w / 2], [e, .008, z + w / 2], [e, .008, z - w / 2], [x, .008, z - w / 2], part(k.at.grate, 0, e - x)), k.pics, { light: 'shade', tint: '#f0e6ff' });
  }
  mirror(k);
  return group;
}

/* Under the mopped floor: the arcade and what stands round it, upside down, as a wet floor would show them.
   Only seen through the floor, so it is rough, and its colours are already those of shade. */
function mirror(k) {
  const { add, under: { wall, plain } } = k, tint = c => '#' + [1, 3, 5].map((i, n) => Math.round(parseInt(c.slice(i, i + 2), 16) * SHADE[n]).toString(16).padStart(2, '0')).join('');
  const none = { light: 'none' }, top = STOA.top, DOWN = -60;
  add(quad([EAST, -top, STOA.z1], [ARCADE_END, -top, STOA.z1], [ARCADE_END, -top, STOA.z0], [EAST, -top, STOA.z0], [0, 0, 10, 2.2]), wall, { tint: tint(mix(C.white, '#4a3c66', .2)), ...none });
  for (const [x, z] of STOA_PILLARS) add(block(x - .35, x + .35, -top, 0, z - .35, z + .35, { size: TILE, skip: 'yY' }), wall, { tint: mix(C.white, C.cream, .3), ...none });
  for (const d of DESKS) add(block(d.x0, d.x1, -d.h, 0, d.z0, d.z1, { skip: 'yY' }), plain, { tint: tint(mix(C.rust, C.soil, .5)), ...none });
  for (const s of WET_SIGNS ?? []) add(block(s.x - .04, s.x + .04, -.62, 0, s.z - .2, s.z + .2, { skip: 'yY' }), plain, { tint: tint(C.stripe), ...none });
  /* Walls all round, each with the sky under it. [wall, from, to, height, colour] */
  for (const [w, a, b, h, c] of [
    [site('S', STOA.z0), EAST, FAR_EAST, top, tint(C.cream)], [site('N', SOUTH), -FAR_EAST, -WEST, ROOF, tint(mix(C.cream, C.peach, .5))],
    [site('W', FAR_EAST + 30), -40, 40, 5, mix(C.haze, C.pine, .3)], [site('E', WEST), -SOUTH, -NORTH, ROOF, tint(C.cream)], [site('S', NORTH), WEST, EAST, ROOF, mix(C.cream, C.peach, .5)]
  ]) {
    add(rect(a, b, -h, 0), wall, { at: w.at, tint: c, ...none });
    add(rect(a, b, DOWN, -h), plain, { at: w.at, tint: mix(C.sky, C.haze, .5), ...none });
  }
}

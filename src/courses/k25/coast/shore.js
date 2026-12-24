/* Where the village of the coast meets the water: the wet foot of the quay and the pier, white water along them that moves in steps, pale
   shallows off the beach, rocks round the lighthouse, the slip with a caique hauled out for painting, the steps down to two small boats,
   the empty berth of the fisherman who sailed to the tower this morning (docs/world.md), and what a harbour leaves lying about: crates of
   fish that wait for the bridge, nets on their racks, coils of rope. The far sea and its gold are land/country.js. Nothing here is walked on.

     const shore = createShore({ town, b, solids, mat, T, scene, measures: { G, WEST, PIER, HEAD, TOWER, BEACH } })     b: the still picture of room.js
       shore.update(dt, time)     every frame: the foam moves a few times a second, like everything here */
import * as THREE from 'three';
import { dice, sheet, texture } from '../../../engine/paint.js';
import { circle, turned } from '../../../engine/physics.js';
import { block, loft, pose, shape } from '../../../engine/shapes.js';
import { card } from '../../../world/kit.js';

const TAU = Math.PI * 2;

export function createShore({ town, b, solids, mat, T, scene, measures }) {
  const { G, WEST, PIER, HEAD, TOWER, BEACH } = measures, { M, fine, small, skin: { at }, green } = town, hide = { cam: false }, r = dice(19);
  const bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip }), stone = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 1.6, skip });
  town.part('shore');

  /* ---------- Water that is near ---------- */
  /* Along every wall that stands in the sea: a dark wet band on the stone, the shade of the wall on the water, and white water over it.
     A line is [[x, z]…], with the sea on its left as one walks it. */
  const LINES = [
    [[WEST, 30], [WEST, PIER.z]], [[WEST, -PIER.z], [WEST, -46]], [[PIER.x1, PIER.z], [PIER.x0, PIER.z]], [[PIER.x0, -PIER.z], [PIER.x1, -PIER.z]],
    Array.from({ length: 21 }, (_, i) => { const a = .3 + i / 20 * (TAU - .6); return [HEAD.x + Math.cos(a) * HEAD.r, HEAD.z + Math.sin(a) * HEAD.r]; }),
    Array.from({ length: 11 }, (_, i) => { const a = 1.2 + i / 10 * (TAU - 2.4); return [TOWER.x + Math.cos(a) * 4, TOWER.z + Math.sin(a) * 4]; })
  ];
  const strokes = sheet(64, 16), g = strokes.getContext('2d');
  for (let i = 0; i < 30; i++) { const y = Math.floor(r() ** 1.7 * 15), w = 3 + r() * (y < 4 ? 15 : 7); g.fillStyle = y < 5 ? '#fff6ee' : r() < .5 ? '#ffe1d4' : '#ffd3a8'; g.fillRect(Math.floor(r() * 64), 15 - y, Math.round(w), 1); }
  const foamMap = texture(strokes, { mips: false }), foam = new THREE.MeshBasicMaterial({ map: foamMap, transparent: true, depthWrite: false, fog: false });
  /* Which way the sea is at each point of a line: one way for both pieces that meet there, so a band that goes round a curve is one band and not a row of slabs. */
  const seaward = line => line.map((p, i) => { const a = line[i - 1] ?? p, c = line[i + 1] ?? p, d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / d, -(c[0] - a[0]) / d]; });
  const pos = [], uv = [], dark = [], strip = (line, wide, y, list, uvs) => {
    const n = seaward(line); let u = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, az] = line[i], [cx, cz] = line[i + 1], v = u + Math.hypot(cx - ax, cz - az) / 6, [ex, ez] = [ax + n[i][0] * wide, az + n[i][1] * wide], [fx, fz] = [cx + n[i + 1][0] * wide, cz + n[i + 1][1] * wide];
      for (const [x, z, s, t] of [[ax, az, u, 0], [cx, cz, v, 0], [fx, fz, v, 1], [ax, az, u, 0], [fx, fz, v, 1], [ex, ez, u, 1]]) { list.push(x, y, z); uvs?.push(s, t); }
      u = v;
    }
  };
  for (const line of LINES) {
    strip(line, 1.9, .03, pos, uv); strip(line, 2.2, .012, dark);
    const n = seaward(line);
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, az, cx, cz] = [line[i][0] + n[i][0] * .06, line[i][1] + n[i][1] * .06, line[i + 1][0] + n[i + 1][0] * .06, line[i + 1][1] + n[i + 1][1] * .06];
      b.add(shape(tri => { tri([cx, 0, cz, 0, 0], [ax, 0, az, 1, 0], [ax, .42, az, 1, 1]); tri([cx, 0, cz, 0, 0], [ax, .42, az, 1, 1], [cx, .42, cz, 0, 1]); }, { flat: true }), M.plain, { tint: '#6d5568', lit: false });
    }
  }
  /* The shallows off the beach: the sand shows through, paler towards the shore. And white water where the rocks are. */
  const pale = [], band = (x0, x1, z0, z1, list) => { for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]]) list.push(x, .01, z); };
  band(BEACH.x0 - 5, BEACH.x1, 42.4, 46.4, pale); band(BEACH.x0 - 12, BEACH.x1, 46.4, 50, dark); band(WEST - 6.5, WEST - 1.9, 23.6, 30, pale);
  { const k = new THREE.BufferGeometry(), tone = (n, c) => Array.from({ length: n / 3 }, () => c).flat();   /* one object for both: dark under the walls, pale over the sand */
    k.setAttribute('position', new THREE.Float32BufferAttribute([...dark, ...pale], 3)); k.setAttribute('color', new THREE.Float32BufferAttribute([...tone(dark.length, [.37, .16, .32]), ...tone(pale.length, [.96, .79, .65])], 3));
    const m = new THREE.Mesh(k, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .35, depthWrite: false, fog: false })); m.name = 'shore water'; m.matrixAutoUpdate = false; m.renderOrder = -4; scene.add(m); }
  { const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); k.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(k, foam); m.name = 'shore foam'; m.matrixAutoUpdate = false; m.renderOrder = -3; scene.add(m); }

  /* ---------- Rocks: at the foot of the lighthouse, and where the beach ends ---------- */
  const rock = (x, z, size, turn) => b.add(loft([[-.4, size * 1.1, size * .8], [size * .45, size * .8, size * .6], [size * .8, size * .3, size * .22]], 5, true), M.flag, { at: pose(x, 0, z, turn), tint: ['#c9b0b4', '#b9a2b0', '#d6beb8'][Math.floor(r() * 3)] });
  for (const [x, z, s] of [[-74.6, 1.6, 1.5], [-73.4, -2.9, 1.2], [-71.2, 4.6, 1.1], [-69, -4.7, .9], [-12.6, 30.8, 1.2], [-13.4, 33.4, .8]]) rock(x, z, s, x * 2.3);
  /* The poles of the wire to the lighthouse stand beside the pier, each on a foot of stone in the water: on the pier they would stand before the lens. */
  for (const x of [-19, -31, -43]) b.add(stone(x - .45, x + .45, -.4, G - .05, -4.55, -3.65, 'y'), M.flag, { tint: '#eadfd0', line: true });

  /* ---------- The slip: a caique hauled out, half painted ---------- */
  { const z0 = 24.2, z1 = 29, x1 = WEST, x0 = WEST - 7, top = G - .03, P = (x, y, z) => [x, y, z, x / 1.6, -z / 1.6];
    b.add(shape(tri => { tri(P(x0, 0, z1), P(x1, top, z1), P(x1, top, z0)); tri(P(x0, 0, z1), P(x1, top, z0), P(x0, 0, z0)); tri(P(x0, 0, z0), P(x1, top, z0), P(x1, 0, z0)); tri(P(x0, 0, z1), P(x1, 0, z1), P(x1, top, z1)); }, { flat: true }), M.flag, { tint: '#eadfd0', line: true });
    const tilt = Math.atan2(top, x1 - x0), cx = WEST - 2.3, cz = 26.6, cy = (cx - x0) * top / (x1 - x0);
    for (const z of [25.5, 27.7]) b.add(bar(-3.4, 3.2, 0, .14, -.09, .09), M.plain, { at: pose(cx - .4, cy - .12, z, 0, 1, 0, tilt), tint: '#8a5a3a' });
    for (const p of T.boat('#fffaf0')) fine.add(p.s, M[p.m], { at: pose(cx, cy + .16, cz, 0, 1.05, .06, tilt), tint: p.tint, line: p.line });   /* with the small things: from the square on it is too far to be seen */
    for (const [dx, dz, s] of [[-.6, 1.5, 1], [1, -1.5, -1]]) b.add(bar(-.06, .06, 0, 1.5, -.06, .06, 'y'), M.plain, { at: pose(cx + dx, cy + dx * top / 7 - .1, cz + dz, 0, 1, s * .5, 0), tint: '#8a5a3a' });
    /* on the quay beside it: the winch, tins of paint, a ladder */
    b.add(loft([[0, .3], [.5, .3], [.5, .16], [.95, .16]], 6), M.plain, { at: pose(WEST + 1.4, G, 26.6), tint: '#57506a', line: true }); b.add(bar(-.5, .5, .78, .86, -.04, .04), M.plain, { at: pose(WEST + 1.4, G, 26.6, .5), tint: '#57506a' });
    for (const [x, z, tint] of [[WEST + 1, 24.9, '#3a6cc0'], [WEST + 1.35, 25.1, '#c8322a'], [WEST + .8, 25.35, '#fffaf0']]) fine.add(bar(-.13, .13, 0, .3, -.13, .13, 'y'), M.plain, { at: pose(x, G, z, x), tint });
    solids.push(circle(WEST + 1.4, 26.6, .34, G, G + 1, hide)); }

  /* ---------- The steps to the water, and two small boats that nobody took out today ---------- */
  for (let i = 0; i < 4; i++) b.add(stone(WEST - 1.1, WEST, -.4, G - .03 - .24 * (i + 1), 8.4 + i * .8, 9.2 + i * .8, 'yX'), M.flag, { tint: i % 2 ? '#eadfd0' : '#f4e9dc' });
  for (const [x, z, turn, tint] of [[WEST - 2.2, 10.9, 1.42, '#fffaf0'], [WEST - 2.4, 21.2, 1.7, '#dfe8f4']]) for (const p of T.boat(tint, false)) fine.add(p.s, M[p.m], { at: pose(x, -.14, z, turn, .9, .03), tint: p.tint, line: p.line });

  /* ---------- The berth of the fisherman: his rope, his nets, and nothing where his boat lies every other day ---------- */
  town.part('quay');
  const coil = (x, z, size = 1) => fine.add(loft([[0, .34 * size], [.14, .36 * size], [.16, .16 * size]], 6), M.plain, { at: pose(x, G, z), tint: '#d9b98a' });
  coil(WEST + 1.1, 14.6); coil(WEST + 1.5, -29.2, .8);
  /* his rope: from the bollard over the edge of the quay, and down into the water */
  fine.add(bar(WEST - .08, WEST + .5, G + .02, G + .07, 13.97, 14.03, 'y'), M.plain, { tint: '#b08a5a' }); fine.add(bar(WEST - .11, WEST - .05, 0, G + .07, 13.97, 14.03, 'y'), M.plain, { tint: '#b08a5a' });
  /** A net hung between two poles to dry: w wide along the way it is turned. */
  const rack = (x, z, turn, w = 3.4, to = b) => {
    for (const s of [-1, 1]) to.add(bar(-.05, .05, 0, 2.3, -.05, .05, 'y'), M.plain, { at: pose(x + Math.cos(turn) * s * w / 2, G, z - Math.sin(turn) * s * w / 2), tint: '#8a5a3a' });
    town.still.add(card([-w / 2, .5, 0], [w / 2, .5, 0], [w / 2, 2.3, 0], [-w / 2, 2.3, 0], at.net), M.cut, { at: pose(x, G, z, turn) });
    solids.push(turned(x, z, w, .2, turn, G, G + 2.3, hide));
  };
  rack(-6.6, 17.6, .25); rack(-5.4, 20.4, .1, 3); rack(-5, -24.6, -.2, 3.2);
  for (const [x, z, turn, size] of [[-8.2, 16.2, .8, .9], [-3.6, 18.8, 2, .7]]) for (const p of T.nets()) b.add(p.s, mat[p.m], { at: pose(x, G, z, turn, size), tint: p.tint, line: p.line });
  /* Crates of fish for the plain. They wait at the head of the pier since the bridge went up. */
  const box = (x, y, z, turn, tint = '#ffffff') => fine.add(town.crateOf(), M.pics, { at: pose(x, y, z, turn), tint });
  for (const [x, z, turn, n] of [[-14.2, -1.95, .05, 2], [-15.1, -1.9, -.1, 3], [-16, -2, .12, 1], [-14.6, 1.95, .2, 2], [-7.4, 12.4, .5, 2], [-6.5, 12.9, 1.3, 1], [-2.4, 14.2, .1, 2]]) {
    for (let i = 0; i < n; i++) box(x + (i % 2) * .05, G + i * .5, z, turn + i * .13, i % 2 ? '#fff0e0' : '#ffffff');
    solids.push(turned(x, z, .84, .6, turn, G, G + n * .5, hide));
  }
  /* Oars against a wall, a barrel, a few pots of basil where the captain's wife wants them. */
  for (const dz of [0, .22]) fine.add(bar(-.035, .035, 0, 3, -.035, .035, 'y'), M.plain, { at: pose(2.42, G, 13.1 + dz, 0, 1, 0, -.13), tint: '#b0764a' });
  small(green.jar(1), 1.9, G, 19.4, 1); small(green.basil(), 2.1, G, 14.6); small(green.tin('#2f9a98'), 2.15, G, 17.6);

  let beat = -1;
  return {
    update(dt, time) {
      const n = Math.floor(time * 3);
      if (n !== beat) { beat = n; foamMap.offset.set((n % 16) / 16, 0); foam.opacity = .62 + .2 * Math.sin(n * 1.7); }
    }
  };
}

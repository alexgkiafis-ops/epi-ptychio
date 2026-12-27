/* Where the village of the coast meets the water: the wet foot of the quay and the pier, white water along them that moves in steps, pale
   shallows off the beach, rocks round the lighthouse, the slip with a caique hauled out for painting, the steps down to two small boats,
   the empty berth of the fisherman who has sailed to the tower (docs/world.md), and what a harbour leaves lying about: crates of
   fish that wait for the bridge, nets on their racks, coils of rope. The far sea and its gold are land/country.js. Nothing here is walked on.

     beachAt(x, z)             how high the sand is there, exactly as it is drawn, or undefined where there is none: its water line goes in and out,
                               and in the west it goes round the corner of the quay. The feet and the picture have the same one
     const shore = createShore({ town, b, solids, mat, T, scene, measures: { G, WEST, PIER, HEAD, TOWER } })     b: the still picture of room.js
       shore.update(dt, time)     every frame: the foam moves a few times a second, like everything here */
import * as THREE from 'three';
import { dice, sheet, texture } from '../../../engine/paint.js';
import { circle, turned } from '../../../engine/physics.js';
import { block, loft, pose, shape } from '../../../engine/shapes.js';
import { card } from '../../../world/kit.js';

const TAU = Math.PI * 2, WEST0 = -11.5;
/* The sand, corner by corner: from the paving at z 30 down into the water. */
const BX = [-14.5, -11.5, -9, -6, -1, 4, 9, 14, 19, 24.5, 30], BZ = [30, 34, 38, 42, 46.5], TOP = .985;
const SAND = BX.map(x => BZ.map(z => { const wide = 16 + 2.1 * Math.sin(x * .27 + .6) + .9 * Math.sin(x * .55), west = x < -6 ? ((-6 - x) / 7.5) ** 2 * (x < WEST0 ? 1 : Math.min(1, (z - 30) / 4)) : 0; return TOP - 1.285 * ((z - 30) / wide + west); }));
export function beachAt(x, z) {
  if (x < BX[0] || x > 30 || z < 30 || z > 46.5) return undefined;
  let i = 0, j = 0; while (i < BX.length - 2 && x >= BX[i + 1]) i++; while (j < BZ.length - 2 && z >= BZ[j + 1]) j++;
  const u = (x - BX[i]) / (BX[i + 1] - BX[i]), v = (z - BZ[j]) / (BZ[j + 1] - BZ[j]), a = SAND[i][j], b = SAND[i + 1][j], c = SAND[i][j + 1], d = SAND[i + 1][j + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

export function createShore({ town, b, solids, mat, T, scene, measures }) {
  const { G, WEST, PIER, HEAD, TOWER } = measures, { M, fine, small, skin: { at }, green } = town, hide = { cam: false }, r = dice(19);
  const bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip }), stone = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 1.6, skip });
  town.part('shore');
  b.add(shape(tri => { const p = (i, j) => [BX[i], SAND[i][j], BZ[j], BX[i] / 3.2, -BZ[j] / 3.2]; for (let i = 0; i + 1 < BX.length; i++) for (let j = 0; j + 1 < BZ.length; j++) { tri(p(i, j), p(i, j + 1), p(i + 1, j)); tri(p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)); } }, { flat: true }), mat.sand);
  /** Where the water ends on the sand, from east to west. */
  const level = y => [30, 27, 24, 21, 18, 15, 12, 9, 6, 3, 0, -3, -6, -8.5, -10.5, -12].map(x => { let z = 30; while (z < 46 && beachAt(x, z) > y) z += .1; return [x, z]; }), EDGE = [...level(.03), [-13.4, 30.6]];
  /* and how far one wades: to the ankles */
  { const deep = [...level(-.26), [-12.9, 31], [-12.9, 29.6], [WEST, 29.6]]; deep.slice(1).forEach(([x, z], i) => { const [a, c] = deep[i], d = Math.hypot(x - a, z - c); solids.push(turned((a + x) / 2, (c + z) / 2, d + .3, .3, -Math.atan2(z - c, x - a), -2, 12, { cam: false, air: true })); }); }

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
  const pos = [], uv = [], dark = [], strip = (line, wide, y, list, uvs, from = 0) => {
    const n = seaward(line); let u = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, az] = line[i], [cx, cz] = line[i + 1], v = u + Math.hypot(cx - ax, cz - az) / 6, q = (k, x, z, w) => [x + n[k][0] * w, z + n[k][1] * w], P = q(i, ax, az, from), Q = q(i + 1, cx, cz, from), E = q(i, ax, az, wide), F = q(i + 1, cx, cz, wide);
      for (const [[x, z], s, t] of [[P, u, 0], [Q, v, 0], [F, v, 1], [P, u, 0], [F, v, 1], [E, u, 1]]) { list.push(x, y, z); uvs?.push(s, t); }
      u = v;
    }
  };
  /* the shade under two walls that meet lies there once: where it lay twice one saw its corners on the water */
  const cut = LINES.map((l, i) => i === 2 ? [[l[0][0] - 2.2, l[0][1]], [l[1][0] + 1.7, l[1][1]]] : i === 3 ? [[l[0][0] + 1.7, l[0][1]], [l[1][0] - 2.2, l[1][1]]] : i === 5 ? l.slice(2, -2) : l);
  for (const [i, line] of LINES.entries()) {
    strip(line, 1.9, .03, pos, uv); strip(cut[i], 2.2, .012, dark);
    const n = seaward(line);
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, az, cx, cz] = [line[i][0] + n[i][0] * .06, line[i][1] + n[i][1] * .06, line[i + 1][0] + n[i + 1][0] * .06, line[i + 1][1] + n[i + 1][1] * .06];
      b.add(shape(tri => { tri([cx, 0, cz, 0, 0], [ax, 0, az, 1, 0], [ax, .42, az, 1, 1]); tri([cx, 0, cz, 0, 0], [ax, .42, az, 1, 1], [cx, .42, cz, 0, 1]); }, { flat: true }), M.plain, { tint: '#6d5568', lit: false });
    }
  }
  /* The shallows off the beach: the sand shows through, in two steps along the water line. And white water where they end on the sand. */
  const pale = []; strip(EDGE, 5.4, .008, pale, null, -.5); strip(EDGE, 2.3, .012, pale, null, -.5); strip(EDGE, 1.3, .03, pos, uv, -.45);
  { const k = new THREE.BufferGeometry(), tone = (n, c) => Array.from({ length: n / 3 }, () => c).flat();   /* one object for both: dark under the walls, pale over the sand */
    k.setAttribute('position', new THREE.Float32BufferAttribute([...dark, ...pale], 3)); k.setAttribute('color', new THREE.Float32BufferAttribute([...tone(dark.length, [.37, .16, .32]), ...tone(pale.length, [.96, .79, .65])], 3));
    const m = new THREE.Mesh(k, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .35, depthWrite: false, fog: false })); m.name = 'shore water'; m.matrixAutoUpdate = false; m.renderOrder = -4; scene.add(m); }
  { const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); k.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(k, foam); m.name = 'shore foam'; m.matrixAutoUpdate = false; m.renderOrder = -3; scene.add(m); }

  /* ---------- Rocks: at the foot of the lighthouse, and where the beach ends ---------- */
  const rock = (x, z, size, turn) => b.add(loft([[-.4, size * 1.1, size * .8], [size * .45, size * .8, size * .6], [size * .8, size * .3, size * .22]], 5, true), M.flag, { at: pose(x, 0, z, turn), tint: ['#c9b0b4', '#b9a2b0', '#d6beb8'][Math.floor(r() * 3)] });
  for (const [x, z, s] of [[-74.6, 1.6, 1.5], [-73.4, -2.9, 1.2], [-71.2, 4.6, 1.1], [-69, -4.7, .9], [-12.6, 30.8, 1.2], [-13.4, 33.4, .8]]) rock(x, z, s, x * 2.3);
  solids.push(circle(-12.6, 30.8, .52, .5, .96, hide));
  /* The pole of the wire to the lighthouse stands beside the pier, on a foot of stone in the water: on the pier it would stand before the lens. */
  for (const x of [-35.5]) b.add(stone(x - .45, x + .45, -.4, G - .05, -4.55, -3.65, 'y'), M.flag, { tint: '#eadfd0', line: true });

  /* ---------- The slip: a caique hauled out, half painted ---------- */
  { const z0 = 24.2, z1 = 29, x1 = WEST, x0 = WEST - 7, top = G - .03, P = (x, y, z) => [x, y, z, x / 1.6, -z / 1.6];
    b.add(shape(tri => { tri(P(x0, 0, z1), P(x1, top, z1), P(x1, top, z0)); tri(P(x0, 0, z1), P(x1, top, z0), P(x0, 0, z0)); tri(P(x0, 0, z0), P(x1, top, z0), P(x1, 0, z0)); tri(P(x0, 0, z1), P(x1, 0, z1), P(x1, top, z1)); }, { flat: true }), M.flag, { tint: '#eadfd0', line: true });
    const tilt = Math.atan2(top, x1 - x0), cx = WEST - 2.3, cz = 26.6, cy = (cx - x0) * top / (x1 - x0);
    for (const z of [25.5, 27.7]) b.add(bar(-3.4, 3.2, 0, .14, -.09, .09), M.plain, { at: pose(cx - .4, cy - .12, z, 0, 1, 0, tilt), tint: '#8a5a3a' });
    for (const p of T.boat('#fffaf0')) fine.add(p.s, M[p.m], { at: pose(cx, cy + .16, cz, 0, 1.05, .06, tilt), tint: p.tint, line: p.line });   /* with the small things: from the square on it is too far to be seen */
    for (const [dx, dz, s] of [[-.6, 1.5, 1], [1, -1.5, -1]]) b.add(bar(-.06, .06, 0, 1.5, -.06, .06, 'y'), M.plain, { at: pose(cx + dx, cy + dx * top / 7 - .1, cz + dz, 0, 1, s * .5, 0), tint: '#8a5a3a' });
    /* on the quay beside it: the winch, tins of paint, a ladder */
    b.add(loft([[0, .3], [.5, .3], [.5, .16], [.95, .16]], 6), M.plain, { at: pose(WEST + 1.4, G, 26.6), tint: '#57506a', line: true }); b.add(bar(-.5, .5, .78, .86, -.04, .04), M.plain, { at: pose(WEST + 1.4, G, 26.6, .5), tint: '#57506a' });
    for (const [x, z, tint] of [[WEST + 1, 24.9, '#3a6cc0'], [WEST + 1.35, 25.1, '#c8322a'], [WEST + .8, 25.35, '#fffaf0']]) { fine.add(loft([[0, .15], [.3, .15]], 9), M.plain, { at: pose(x, G, z, x), tint: '#b9b4bd', line: true }); fine.add(loft([[.05, .157], [.22, .157]], 9), M.plain, { at: pose(x, G, z, x), tint }); fine.add(loft([[.3, .125], [.31, .125]], 9), M.plain, { at: pose(x, G, z, x), tint }); solids.push(circle(x, z, .15, G, G + .31, hide)); }   /* open, one sees the paint */
    solids.push(circle(WEST + 1.4, 26.6, .34, G, G + 1, hide), turned(WEST + .25, cz, 1.2, 1.9, 0, G, G + 2.2, hide)); }   /* and her stern, over the edge of the quay */

  /* ---------- The steps to the water, and two small boats that nobody took out today ---------- */
  for (let i = 0; i < 4; i++) b.add(stone(WEST - 1.1, WEST, -.4, G - .03 - .24 * (i + 1), 8.4 + i * .8, 9.2 + i * .8, 'yX'), M.flag, { tint: i % 2 ? '#eadfd0' : '#f4e9dc' });
  for (const [x, z, turn, tint] of [[WEST - 2.2, 10.9, 1.42, '#fffaf0'], [WEST - 2.4, 21.2, 1.7, '#dfe8f4']]) for (const p of T.boat(tint, false)) fine.add(p.s, M[p.m], { at: pose(x, -.14, z, turn, .9, .03), tint: p.tint, line: p.line });

  /* ---------- The berth of the fisherman: his rope, his nets, and nothing where his boat lies every other day ---------- */
  town.part('quay');
  const coil = (x, z, size = 1) => fine.add(loft([[0, .34 * size], [.14, .36 * size], [.16, .16 * size]], 6), M.plain, { at: pose(x, G, z), tint: '#d9b98a' });
  coil(WEST + 1.1, 14.6); coil(WEST + 1.5, -29.2, .8);
  /* his rope: from the bollard over the edge of the quay, and down into the water */
  fine.add(bar(WEST - .05, WEST + .5, G + .02, G + .07, 13.97, 14.03, 'y'), M.plain, { tint: '#b08a5a' }); fine.add(bar(WEST - .11, WEST - .05, 0, G + .07, 13.97, 14.03, 'y'), M.plain, { tint: '#b08a5a' });
  /** A net hung between two poles to dry: w wide along the way it is turned. */
  const rack = (x, z, turn, w = 3.4, to = b) => {
    for (const s of [-1, 1]) to.add(bar(-.05, .05, 0, 2.3, -.05, .05, 'y'), M.plain, { at: pose(x + Math.cos(turn) * s * w / 2, G, z - Math.sin(turn) * s * w / 2), tint: '#8a5a3a' });
    town.still.add(card([-w / 2, .5, 0], [w / 2, .5, 0], [w / 2, 2.3, 0], [-w / 2, 2.3, 0], at.net), M.cut, { at: pose(x, G, z, turn) });
    solids.push(turned(x, z, w, .2, turn, G, G + 2.3));   /* the lens stops before it: through a net one sees nothing */
  };
  rack(-6.6, 17.6, .25); rack(-5.4, 20.4, .1, 3); rack(-5, -24.6, -.2, 3.2);
  for (const [x, z, turn, size] of [[-8.2, 16.2, .8, .9], [-3.6, 18.8, 2, .7]]) { for (const p of T.nets()) b.add(p.s, mat[p.m], { at: pose(x, G, z, turn, size), tint: p.tint, line: p.line }); solids.push(turned(x, z, 1.7 * size, 1.2 * size, turn, G, G + .36 * size, hide)); }
  /* Crates of fish for the plain. They wait at the head of the pier since the bridge went up. */
  const box = (x, y, z, turn, tint = '#ffffff') => fine.add(town.crateOf(), M.pics, { at: pose(x, y, z, turn), tint });
  for (const [x, z, turn, n] of [[-14.2, -1.95, .05, 2], [-15.1, -1.9, -.1, 3], [-16, -2, .12, 1], [-14.6, 1.95, .2, 2], [-7.4, 12.4, .5, 2], [-6.5, 12.9, 1.3, 1], [-2.4, 14.2, .1, 2]]) {
    for (let i = 0; i < n; i++) box(x + (i % 2) * .05, G + i * .5, z, turn + i * .13, i % 2 ? '#fff0e0' : '#ffffff');
    solids.push(turned(x, z, .84, .6, turn, G, G + n * .5, hide));
  }
  /* Oars against a wall, a barrel, a few pots of basil where the captain's wife wants them. */
  for (const [z, turn] of [[14.88, .06], [15.1, -.05]]) { const at = pose(2.05, G, z, 0, 1, turn, -.14); fine.add(bar(-.035, .035, 0, 2.2, -.035, .035, 'y'), M.plain, { at, tint: '#b0764a' }); fine.add(bar(-.02, .02, 2.2, 2.95, -.09, .09), M.plain, { at, tint: '#fffaf0' }); }   /* their blades up, between the door and the window */
  solids.push(turned(2.24, 14.99, .5, .34, 0, G, G + 2.2, hide));
  small(green.jar(1), 1.9, G, 19.4, 1); solids.push(circle(1.9, 19.4, .42, G, G + 1.17, hide)); small(green.basil(), 2.1, G, 14.6); small(green.tin('#2f9a98'), 2.15, G, 17.6); solids.push(circle(2.1, 14.6, .22, G, G + .7, hide), circle(2.15, 17.6, .22, G, G + .7, hide));

  let beat = -1;
  return {
    update(dt, time) {
      const n = Math.floor(time * 3);
      if (n !== beat) { beat = n; foamMap.offset.set((n % 16) / 16, 0); foam.opacity = .62 + .2 * Math.sin(n * 1.7); }
    }
  };
}

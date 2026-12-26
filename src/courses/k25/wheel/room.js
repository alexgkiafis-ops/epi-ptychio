/* The mill valley. createRoom(game) builds a little at a time as the player comes down the fork.
   The plate uses the same face as at the station. A separate eye in wheel metres sifts the valley. The country sifts itself in country metres. */
import * as THREE from 'three';
import { batch, fades } from '../../../engine/batch.js';
import { join } from '../../../world/kit.js';
import { footbridge } from '../plain/fork.js';
import { slices } from '../../../game/next.js';
import { createEye } from '../../../engine/sieve.js';
import { shape } from '../../../engine/shapes.js';
import { createCountry } from '../land/country.js';
import { LEVEL, WATER, WAY, sections } from '../land/far/mill.js';
import { createLook, bake } from '../plain/look.js';
import { createStill } from '../plain/built.js';
import { ground, plots } from './ground.js';
import { createRide } from './ride.js';
import { time as plateTime } from '../town/paint.js';
import { plate } from '../town/plate.js';
import { garden } from './garden.js';
import { spray } from './water.js';
import { aqueduct, wheel } from './works.js';

export async function createRoom(game) {
  const scene = new THREE.Scene(), rest = slices(game.breathe);
  const far = await createCountry('k25/wheel', { scene, lit: () => game.shared?.lit ?? {} }, rest);
  await rest();
  const look = await createLook({}, { time: plateTime() }, rest), { mat } = look, b = createStill({ bake }), trees = createStill({ bake }), ride = createRide({ sound(name, p) { game.sound(name, p); if (name === 'splash') water.splash(p); } });
  /* Who comes down the first slide now: he himself, and the friends who are drawn here. */
  const list = [], me = {}, rushing = () => {
    list.length = 0; const m = game.motor, b = m?.body;
    if (ride.rushing) list.push(Object.assign(me, { x: b.x, y: b.y, z: b.z, yaw: m.yaw, speed: ride.rushing }));
    game.online?.all?.forEach(v => { if (v.on && !v.next && v.s?.doing === 'sit' && v.s.y > LEVEL - .3 && v.speed > 1.5) list.push({ x: v.s.x, y: v.s.y, z: v.s.z, yaw: v.s.yaw, speed: v.speed }); });
    return list;
  };
  const quad = (a, c, d, e, m, tint, size = 1.8, still = b) => {
    const w = Math.hypot(...a.map((v, i) => v - c[i])) / size, h = Math.hypot(...c.map((v, i) => v - d[i])) / size;
    still.add(shape(tri => { tri([...a, 0, 0], [...c, w, 0], [...d, w, h]); tri([...a, 0, 0], [...d, w, h], [...e, 0, h]); }, { flat: true }), mat[m], { tint });
  };
  const folk = {}, ctx = { scene, b, trees, mat, ride, quad, look, game, rushing, folk };   /* folk: name → who else walks here, for the wheat (game/walkers.js) */
  await rest();
  plots((a, c, d, e) => {
    /* He can wade even where all four corners are underwater. */
    const bed = Math.max(a[1], c[1], d[1], e[1]) < WATER;
    quad(a, c, d, e, bed ? 'gravel' : a[0] < -48 ? 'stubble' : 'grass', undefined, 4);
  });
  quad([-54, WATER, -68], [-54, WATER, 48], [32, WATER, 48], [32, WATER, -68], 'water', '#a8ffff', 4);
  const way = sections(WAY);
  for (let i = 1; i < way.length; i++) {
    const edge = (j, w) => { const [x, , z] = way[j].at(w); return [x, ground(x, z) + .012, z]; };
    quad(edge(i - 1, 1.45), edge(i, 1.45), edge(i, -1.45), edge(i - 1, -1.45), 'road');
  }
  const twin = batch(bake);
  for (const p of footbridge(-91.8, 20, 4.2)) twin.add(p.s, mat[p.m], p);
  const bridge = twin.build(); scene.add(bridge);
  /* Keep the posts under the rail, including their dark outlines. */
  const crossing = footbridge(-45, 34, 14, 1.22);
  for (const p of crossing) b.add(p.s, mat[p.m], { tint: p.tint, whole: 14 });
  b.add(join(...crossing.map(p => p.s)), null, { line: true });
  await rest();
  aqueduct(ctx); await rest();
  const mill = wheel(ctx); mill.spin();
  await rest();
  const { swing, ring, lightAt, stands } = await garden({ ...ctx, rest });
  { const { world } = ride, under = world.surface; world.surface = (s, x, z) => s?.surface ?? (stands(x, z) === 1 ? 'straw' : under(s, x, z)); } await rest();
  const water = spray(ctx); scene.add(await b.build(rest));
  /* The lens can be inside an apple tree while the player stands in the next row: what grows dissolves right before it, with its lines, and nothing that is built does. */
  scene.add(fades(trees.build(), 2.7, 3.9));
  const before = scene.onBeforeRender, eye = createEye();
  scene.onBeforeRender = function (r, s, camera, ...more) {
    before.call(this, r, s, camera, ...more);
    eye.whole = scene.userData.eye.whole; eye.limit(scene.userData.eye.far); b.look(eye.look(camera)); trees.look(eye); water.look(eye); mill.look(eye);
  };
  return { scene, sign: plate(mat.sheet, look.at.time), folk, lightAt, stands, twice: [bridge], world: ride.world, ride, ring, splash: water.splash, update(dt, time, who) { swing(dt, time, who); water.update(time); mill.spin(); far.tick(time); look.wind(time); } };
}

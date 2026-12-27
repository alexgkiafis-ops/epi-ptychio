/* The upper gardens, the waterman's house and the way past the poplars. Darken the grass under a
   tree on the same triangles as the bank. Flat shadows would stick out into the air on this hill. */
import { batch } from '../../../engine/batch.js';
import { box, circle } from '../../../engine/physics.js';
import { block, loft, pose, shape } from '../../../engine/shapes.js';
import { join } from '../../../world/kit.js';
import { createBuilder, whole } from '../plain/built.js';
import { createProps } from '../plain/props.js';
import { walkers } from '../../../game/walkers.js';
import { bake, createShade, createWheat } from '../plain/look.js';
import { HUT, LEVEL, POPLARS, TREES, WAY, sections } from '../land/far/mill.js';
import { ground } from './ground.js';
import { BENCH, BELL } from './people.js';

const dark = '#5c3533', yellow = '#f9b843', green = '#718637', white = '#fff4bd';
export async function garden({ b, trees, scene, ride, look: { mat, at }, quad, game, folk, rest = async () => {} }) {
  const rows = [], casts = [], T = createProps(at), { solids } = ride.world;
  const put = (parts, x, z, y = ground(x, z), yaw = 0, scale = 1) => {
    const where = pose(x, y, z, yaw, scale), size = whole(parts) * scale;
    for (const p of parts) b.add(p.s, mat[p.m], { ...p, at: where, whole: size });
  };
  /* What grows is where the lens may stand: it has pictures of its own, which dissolve right before it (room.js). */
  const bark = mat.sheet.clone(), stem = mat.plain.clone(); bark.name = 'plain bark'; stem.name = 'plain stem';
  const grow = (parts, x, z, y = ground(x, z), yaw = 0, scale = 1) => { const at = pose(x, y, z, yaw, scale), size = whole(parts) * scale; for (const p of parts) trees.add(p.s, p.m === 'sheet' ? bark : mat[p.m], { ...p, at, whole: size }); };
  const trunk = (x, z) => solids.push(circle(x, z, .24, ground(x, z) - .3, ground(x, z) + 2.4, { cam: false }));
  /* The gap is wide enough to see the stairs before reaching the footbridge. */
  for (const [i, [x, z]] of POPLARS.entries()) {
    casts.push({ crown: [x, z, 1.08], h: 10 });
    grow(T.poplar(.82 + .11 * (i % 3)), x, z);
    trunk(x, z);
  }
  /* A pointed top and bottom leave enough triangles to see the apples from the path. */
  const apple = shape(tri => {
    const rim = i => [-.21 * Math.sin(i * Math.PI * 2 / 3), .14, -.21 * Math.cos(i * Math.PI * 2 / 3), 0, 0];
    for (let i = 0; i < 3; i++) {
      tri(rim(i), rim(i + 1), [0, .32, 0, 0, 0]);
      tri(rim(i + 1), rim(i), [0, 0, 0, 0, 0]);
    }
  }, { flat: true });
  /* Both ends are buried, in the hill and inside the crown. Keep only the four sides. */
  const bole = loft([[-.24, .28], [2.4, .14]], 4, true);
  for (const k of ['pos', 'nor', 'soft', 'uv']) bole[k].length = 8 * 3 * (k === 'uv' ? 2 : 3);
  for (const [x, z] of TREES) {
    const y = ground(x, z);
    casts.push({ crown: [x, z, 2.2], h: 5.2 });
    trunk(x, z);
    trees.add(bole, stem, { tint: dark, at: pose(x, y, z) });
    const crown = loft([[1.7, .82], [2.63, 2.52], [5.4, .42]], 5, true), place = pose(x, y, z, x);
    trees.add(crown, mat.leaves, { at: place, tint: x % 2 ? '#82963f' : '#697a36' });
    trees.add(crown, mat.none, { at: place, line: true });
    /* Hang each fruit on the ridge, which narrows as it goes up. */
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * .4 + x, h = 2.56 + j % 3 * .32, r = 2.56 - (h + .14 - 2.63) * 2.1 / 2.77;
      const u = x - r * Math.sin(a), v = z - r * Math.cos(a);
      trees.add(apple, stem, { tint: j % 2 ? '#ec5324' : yellow, at: pose(u, y + h, v, a), whole: .86 });
    }
  }
  await rest();
  for (const z of [-48, 52]) for (let x = -88; x < 114; x += 8) {
    const edge = (u, w, low = false) => [u, ground(u, z) + (low ? -1.4 : 1.8 + .32 * Math.cos(u)), z + w];
    const v = z < 0 ? .9 : -.9, a = z < 0 ? x : x + 8, d = z < 0 ? x + 8 : x;
    quad(edge(a, v, true), edge(d, v, true), edge(d, v), edge(a, v), 'leaves', green, 1.8, trees);
    quad(edge(a, v), edge(d, v), edge(d, -v), edge(a, -v), 'leaves', green, 1.8, trees);
  }
  for (let z = -48; z < 52; z += 5) {
    const y = ground(114, z + 2.5);
    b.add(block(114, 115, y - 4, y + 2.45, z, z + 5, { skip: 'y', size: 2 }), mat.stone, { line: true });
  }
  await rest();
  const [hx, hz] = HUT, x0 = hx - 4.5, x1 = hx + 4.5, z0 = hz - 3.5, z1 = hz + 3.5;
  const hut = createBuilder({ mat, at }).house({ far: b, near: { add: (s, m, o) => b.add(s, m, { ...o, whole: 1.4 }) } },
    { x0, x1, z0, z1, y: 1.15, h: 5, top: 7.1, wall: 'plaster', tint: '#ffe6ad', foot: 1.16, ridge: 'x',
      f: { N: [['door', 27.1, 0, 1.7, 2.65], ['win', 30.1, 1.42, 1.32, 1.26]], W: [['win', 24, 1.56, 1.65, 1.18]] } });
  casts.push(...hut.casts);
  solids.push(box(x0, x1, z0, z1, .2, 8.25));
  put(T.barrel(), 30.8, 19.8); put(T.tub(), 29.5, 19.6); put(T.pot(), 25, 20.25);
  solids.push(circle(30.8, 19.8, .39, ground(30.8, 19.8), ground(30.8, 19.8) + .9, { cam: false }),
    circle(25, 20.25, .13, ground(25, 20.25), ground(25, 20.25) + .17, { cam: false }),
    box(29.2, 29.8, 19.31, 19.9, ground(29.5, 19.6), ground(29.5, 19.6) + .46, { cam: false }));
  solids.push(circle(6, 14, .3, .92, 1.39, { cam: false }), circle(6.7, 15, .235, .92, 1.28, { cam: false }));
  put(T.duck(), 6, 14, .92, 1.7); put(T.duck(), 6.7, 15, .92, 1.1, .78);
  await rest();
  /* A row of flowers along each bank, with reed beds at the shallows. */
  for (let i = 0; i < 245; i++) {
    const a = i * 2.4, r = 13 + 19 * ((i * .618) % 1), x = r * Math.cos(a), z = r * Math.sin(a);
    const y = ground(x, z);
    if (y < .55 || y > 1.6 || x < -17 && z > 4 && z < 35 || x > 21 && z > 16) continue;
    grow(y < 1 ? T.reeds(1.7) : i % 3 ? T.tuft(1.3) : T.poppies(2.2), x, z, y - .045, a + i * .013);
  }
  await rest();
  /* The last wheat before the stream. Its cut ends look back at the ditch. */
  const path = sections(WAY);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    const p = (j, w = 1.85, y = 1.8) => { const [x, , z] = path[j].at(s * w); return [j === 0 ? -87.6 : j === 2 ? -49 : x, y, z]; };
    const a = s > 0 ? i + 1 : i, c = 2 * i + 1 - a;
    const edge = j => [p(j)[0], 1.8, s < 0 ? -47 : 51];
    quad(p(a), p(c), edge(c), edge(a), 'field', undefined, 3.2);
    if (!i) {
      const [u, v] = s < 0 ? [edge(0), p(0)] : [p(0), edge(0)];
      quad([u[0], 1, u[2]], [v[0], 1, v[2]], v, u, 'stalk', undefined, 1.28);
    }
    quad(p(a, 1.85, 1), p(c, 1.85, 1), p(c), p(a), 'stalk', undefined, 1.28);
    for (const [w, h, y] of [[1.61, 1.05, 1], [2.26, .56, 1.6]]) {
      const [x, , z] = p(a, w), [u, , v] = p(c, w);
      rows.push([x, z, u, v, h, y]);
    }
    for (let j = 0; j < 6; j++) {
      const [x, , z] = p(a, 1.33), [u, , v] = p(c, 1.33), t = (j + .5) / 6;
      grow(j % 3 ? T.tuft() : T.poppies(), x * t + u * (1 - t), z * t + v * (1 - t), 1, j, .78);
    }
  }
  /* It gives way to whoever leaves the path, as in the plain. Where it stands: on both sides, from the ditch to where it is cut */
  const rims = [-1, 1].map(s => [0, 1, 2].map(j => { const [x, , z] = path[j].at(s * 1.85); return [j === 0 ? -87.6 : j === 2 ? -49 : x, z]; }));
  /* All round it is closed: one walks round its cut end in the meadow, and looked in under the ears, onto bare ground (the user, 26/12/2026). Ears along both ends; the long sides lie behind the hedges. */
  for (const [i, r] of rims.entries()) {
    const [w, , e] = r.map(([, z]) => z), out = i ? 51 : -47, wall = (a, c, b, d) => quad([a, 1, c], [b, 1, d], [b, 1.8, d], [a, 1.8, c], 'stalk', undefined, 1.28);
    if (i) { wall(-49, out, -49, e); wall(-87.6, w, -87.6, out); wall(-87.6, out, -49, out); } else { wall(-49, e, -49, out); wall(-87.6, out, -87.6, w); wall(-49, out, -87.6, out); }
    for (const [x, h, y] of [[-48.76, 1.05, 1], [-49.41, .56, 1.6]]) rows.push([x, e, x, out, h, y]);
    for (const [x, h, y] of [[-87.5, 1.05, 1], [-87.1, .56, 1.6]]) rows.push([x, w, x, out, h, y]);
  }
  const stands = (x, z) => {
    if (x < -87.6 || x > -48.7 || z < -47 || z > 51) return 0;
    if (x > -49) { const [, , north] = rims[0], [, , south] = rims[1]; return z < north[1] || z > south[1] ? .8 : 0; }
    for (const [i, r] of rims.entries()) { const j = x < r[1][0] ? 0 : 1, rim = r[j][1] + (r[j + 1][1] - r[j][1]) * (x - r[j][0]) / (r[j + 1][0] - r[j][0]), deep = i ? z - rim : rim - z; if (deep > -.3) return deep > 0 ? 1 : .8; }
    return 0;
  };
  await rest();
  const wheat = createWheat(rows, { mat, grows: stands, light: (x, z) => shade.at(x, z) < 1 ? 0 : 1, y: 1, lid: .8, on: { land: e => game.sound?.('swish', e), flush: e => game.sound?.('lark', e), brush: e => walk.brushed(e) } }), walk = walkers(game);
  scene.add(b.take(wheat.mesh, { reach: 88, slack: .3 }), wheat.tufts.group);
  /* A cistern full to its lip. Its overflow runs between two blue and white posts. */
  const { x, z } = BELL, y = LEVEL, frame = [];
  const beam = (s, tint) => { frame.push(s); b.add(s, mat.plain, { tint, whole: 3.32 }); };
  quad([87.6, y + .12, -10.9], [87.6, y + .12, -5], [92.2, y + .12, -5], [92.2, y + .12, -10.9], 'water', '#b9ffff');
  for (const s of [-1, 1]) {
    const v = x + s;
    beam(block(v - .12, v + .12, y, y + 3.32, z - .14, z + .14, { skip: 'y' }), dark);
    const u = 86 + s * 1.86;
    beam(block(u - .17, u + .17, y - .65, y + 1.65, -3.48, -3.1, { skip: 'y' }), '#285389');
    beam(block(u - .22, u + .22, y + 1.63, y + 1.87, -3.51, -3.06, { skip: 'y' }), white);
    solids.push(box(v - .12, v + .12, z - .14, z + .14, y, y + 3.32, { cam: false }),
      box(u - .17, u + .17, -3.48, -3.1, y - .65, y + 1.87, { cam: false }),
      circle(BENCH.x, BENCH.z + s * 1.78, .24, y, y + .35, { cam: false }));
    put(T.pot(), BENCH.x, BENCH.z + s * 1.78, y + .03, 0, 1.9);
  }
  beam(block(x - 1.42, x + 1.42, y + 3.01, y + 3.36, z - .17, z + .17), dark);
  /* The dark frame between the white posts is visible all the way from the bridge. */
  b.add(join(...frame), null, { line: true });
  put(T.bench(2.6), BENCH.x, BENCH.z, y + .02, BENCH.yaw);
  const { x: bx, z: bz } = BENCH;
  solids.push(box(bx - .25, bx + .25, bz - 1.3, bz + 1.3, y, y + .49, { cam: false, bench: true }),
    box(bx + .24, bx + .3, bz - 1.3, bz + 1.3, y + .47, y + 1.02, { cam: false, bench: true }));
  /* The pull hangs from the clapper and follows the bell when it swings. */
  solids.push(circle(x, z, .055, y + 1, y + 2, { cam: false }));
  const brass = batch(bake);
  brass.add(block(-.025, .025, -.86, -.46, -.025, .025), mat.plain, { tint: yellow, line: true });
  for (const p of T.bell()) brass.add(p.s, mat[p.m], p);
  const bell = brass.build(); bell.matrixAutoUpdate = true; bell.scale.setScalar(2.35); bell.position.set(x, y + 3.02, z); scene.add(bell);
  /* The plain's cut-paper shadows. Read the same squares on the sloping grass, the path and the pool,
     so the shadow of a tree can run down a bank without extra triangles. */
  for (const s of [-1, 1]) casts.push({ round: [s * 3, 0, 1.8], h: 8 });
  casts.push({ box: [-15, -12, 0, 3], h: 2.6 }, { box: [89, 92, -12, -11.7], h: 3 });
  await rest();
  const shade = createShade(casts, { area: [-50, 130, -50, 54], cell: 8 });
  for (const m of [mat.grass, mat.water, mat.road]) {
    m.onBeforeCompile = shader => {
      shader.uniforms.uShadow = { value: shade.mesh.material.alphaMap };
      shader.vertexShader = 'varying vec2 vBank;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBank = vec2((position.x + 50.) / 180., (54. - position.z) / 104.);');
      shader.fragmentShader = 'varying vec2 vBank; uniform sampler2D uShadow;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(vec3(1.), vec3(.66,.65,.79), texture2D(uShadow, vBank).r);');
    };
    m.customProgramCacheKey = () => 'wheel shade';
  }
  let struck = -10, time = 0;
  return { lightAt: shade.at, stands, ring() { struck = time; }, swing(dt, t, who) {
    wheat.tick(dt, t, walk.crowd(who ?? game.hero ?? { x: 1e3, y: 0, z: 1e3 }, folk), game.view?.camera); time = t; const k = t - struck;
    bell.rotation.z = Math.sin(k * 8) * Math.exp(-1.6 * k) * .89;
  } };
}

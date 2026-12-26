/* All of the carousel that goes round: the canopy, its fringe with the gold wheels, six poles and six horses. Three things to draw, turned about the middle, and
   the horses go up and down in the shader. Its light is worked out there too, from where a corner is in the world: on the west side of the round they are in the
   sun, and in the shade of the tower and of their own roof they are not (sun.js). What stands still of it is in square.js, who turns it in carousel.js.

     createFair({ mat, at }, { solids, world, clock }) → {
       group       to be added to the scene         roof    what throws its shadow on the square: for sunlight()        lit(light)   what sunlight() gave back
       step()      where it is by the clock now: the solids of the horses, and their backs, which carry whoever stands on one. Once in each frame, before anybody moves
       show()      the picture of that            angle    of horse 0      by     how far it has gone since the step before      pace     radians a second      at      the time of that step, for its keeper
       seat(i)     where one sits on horse i, now       nearest(x, z)   → i        friend(s)   a friend who rides, on the horse where he is in this picture (online/others.js) } */
import * as THREE from 'three';
import { lean } from '../../../engine/batch.js';
import { ink } from '../../../engine/ink.js';
import { circle, raft } from '../../../engine/physics.js';
import { pose } from '../../../engine/shapes.js';
import { share } from '../../../engine/share.js';
import { GRAZED, LIT, SHADE } from '../plain/look.js';
import { BOB, BODY, DECK, FAIR, HORSES, POLE, RING, SADDLE, TAU, WAVES, lift, onRing, seat, seconds, turned } from './carousel.js';
import { BLUE, GOLD, INK, MILK, OAK, RED, quad, tools } from './kit.js';
import { shine } from './sun.js';

const vec = v => `vec3(${v.map(n => n.toFixed(3)).join(', ')})`;
/* bake() of the plain's look.js for a side that turns. It is the same light, corner for corner. */
const SUN = `vec3 lies = normalize(mat3(modelMatrix) * normal); float k = clamp(.08 + .92 * max(0., -lies.x) + .34 * abs(lies.z) - .08 * max(0., lies.x) + .8 * max(0., lies.y), 0., 1.);
  vColor.rgb *= k < .5 ? mix(${vec(SHADE)}, ${vec(GRAZED)}, k * 2.) : mix(${vec(GRAZED)}, ${vec(LIT)}, k * 2. - 1.);`;
const RIDES = `if (horse > .5) transformed.y += ${BOB.toFixed(3)} * sin(${WAVES.toFixed(1)} * round_ + (horse - 1.) * 2.4);`;

export function createFair({ mat, at }, { solids = [], world = null, clock = seconds } = {}) {
  const piles = { plain: { pos: [], nor: [], uv: [], col: [], horse: [] }, ink: { pos: [], nor: [], uv: [], col: [], horse: [] }, line: { pos: [], nor: [], horse: [] } };
  let horse = 0;   /* which one is being built, from 1 on. 0: a pole, it does not go up and down. -1: the roof. SHADED: what no sun ever reaches, under it */
  const SHADED = [.56, .57, .81];
  const colour = new THREE.Color(), move = new THREE.Matrix4(), sink = { add(s, name, { at: m, tint, line }) {
    const high = !horse && s.pos.every((v, i) => i % 3 !== 1 || v * m.elements[5] + m.elements[13] > 3.3);   /* the end of a pole, under the roof */
    const turn = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), n = s.pos.length / 3, all = (list, matrix, to) => { for (let i = 0; i < n; i++) { v.fromArray(list, i * 3).applyMatrix4(matrix); to.push(v.x, v.y, v.z); } };
    const ways = (list, to) => { for (let i = 0; i < n; i++) { v.fromArray(list, i * 3).applyMatrix3(turn).normalize(); to.push(v.x, v.y, v.z); } };
    const p = piles[name]; colour.set(tint);
    all(s.pos, m, p.pos); ways(s.nor, p.nor); p.uv.push(...s.uv);
    for (let i = 0; i < n; i++) {
      const j = p.nor.length - (n - i) * 3, [x, , z] = p.pos.slice(j, j + 3), under = horse < 0 ? p.nor[j] * x + p.nor[j + 2] * z < -.01 || p.nor[j + 1] < -.2 : high;
      p.col.push(colour.r * (under ? SHADED[0] : 1), colour.g * (under ? SHADED[1] : 1), colour.b * (under ? SHADED[2] : 1)); p.horse.push(under ? -2 : horse);
    }
    if (line) { all(s.pos, m, piles.line.pos); ways(s.soft, piles.line.nor); for (let i = 0; i < n; i++) piles.line.horse.push(horse); }
  } };
  const t = tools(sink, { plain: 'plain', ink: 'ink' }, [], pose(), 0, undefined, at), p = (i, r, h) => [Math.sin(i * TAU / 16) * r, h, Math.cos(i * TAU / 16) * r];
  horse = -1;
  for (let i = 0; i < 16; i++) {
    t.put(quad(p(i, 4.5, 4.29), p(i + 1, 4.5, 4.29), p(i + 1, .32, 6.26), p(i, .32, 6.26)), i % 2 ? MILK : RED);
    t.put(quad(p(i, 4.36, 4.2), p(i, .31, 5.96), p(i + 1, .31, 5.96), p(i + 1, 4.36, 4.2)), i % 2 ? '#efc887' : '#914440');
    const f = t.turn(0, 0, 0, (i + .5) * TAU / 16);
    f.rect(0, 3.63, 4.3, 1.67, .54, .18, i % 2 ? RED : BLUE);
    f.rect(0, 4.17, 4.37, 1.69, .14, .22, GOLD);
    f.pic('wheel', 0, 3.64, 4.405, .51, .51, GOLD);
  }
  const roofed = piles.plain.pos.length;
  for (const { i, at: a, high: h } of HORSES) {
    const f = t.turn(0, 0, 0, a).turn(0, 0, RING), c = [MILK, OAK, '#476682'][i % 3];
    horse = 0; f.rect(POLE, .2, 0, .088, 3.2, .088, GOLD); f.rect(POLE, 3.4, 0, .088, 1.4, .088, GOLD);
    horse = i + 1;
    f.rect(0, h - .37, 0, 1.19, .53, .49, c, 'plain', true);
    f.rect(-.09, h, 0, .58, SADDLE, .58, i % 2 ? BLUE : RED);
    f.rect(.21, h - .33, 0, .38, .5, .6, i % 2 ? BLUE : RED);   /* its girth, wide enough for the feet of whoever sits there */
    f.beam([.42, h, 0], [.75, h + .72, 0], .37, c);
    f.rect(.91, h + .47, 0, .59, .32, .33, c, 'plain', true);
    f.rect(.78, h + .45, 0, .09, .38, .36, RED);
    f.rect(.66, h + .75, 0, .18, .24, .23, c);
    f.rect(.87, h + .64, 0, .071, .078, .36, INK);
    for (const j of [-1, 1]) for (const s of [-1, 1]) f.beam([.43 * s, h - .28, j * .16], [.73 * s, h - .79, j * .16], .14, c);
    f.beam([-.53, h, 0], [-.91, h - .54, 0], .18, '#7b3835');
  }

  const round = { value: 0 }, group = new THREE.Group(); group.name = 'carousel'; group.matrixAutoUpdate = false;
  const rides = (m, more = '') => {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => 'carousel ' + key;
    m.onBeforeCompile = function (s, r) {
      before.call(this, s, r); s.uniforms.round_ = round;
      s.vertexShader = 'attribute float horse; uniform float round_;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${RIDES}`).replace('#include <color_vertex>', `#include <color_vertex>\n${more}`);
    };
    return m;
  };
  const put = (attributes, material, order, name) => { const o = new THREE.Mesh(share(attributes), material); o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius += BOB; o.renderOrder = order; o.name = 'carousel ' + name; o.matrixAutoUpdate = false; o.userData.moves = true; group.add(o); return o; };   /* moves: the tools that look for two surfaces in one ask only what stands still */
  const looks = [rides(lean(), SUN), rides(lean(mat.ink.map, { alphaTest: .5 }), SUN)];
  for (const [i, name] of ['plain', 'ink'].entries()) { const q = piles[name]; put({ position: [q.pos, 3], normal: [q.nor, 3], uv: [q.uv, 2], color: [q.col, 3], horse: [q.horse, 1] }, looks[i], 0, name); }
  const line = ink({ line: .02, gone: 45 }); line.uniforms.round_ = round;
  line.vertexShader = 'attribute float horse; uniform float round_;\n' + line.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${RIDES}`);
  put({ position: [piles.line.pos, 3], normal: [piles.line.nor, 3], horse: [piles.line.horse, 1] }, line, .5, 'lines');

  /* The roof as it lies in the town, for the light, which is worked out once: its sixteen sides look the same however far they have gone round */
  const cloth = piles.plain.pos.slice(0, roofed), stone = new THREE.BufferGeometry(); for (let i = 0; i < cloth.length; i++) cloth[i] += FAIR[i % 3];
  stone.setAttribute('position', new THREE.Float32BufferAttribute(cloth, 3)); stone.setIndex(Array.from({ length: cloth.length / 3 }, (_, i) => i));

  /* What one bumps into: three circles for each horse, whose bounds hold for the whole round, because the grid of the physics keeps them. The lens is never caught by one. On their backs one can stand. */
  const wide = RING + 1, bounds = { x0: FAIR[0] - wide, x1: FAIR[0] + wide, z0: FAIR[2] - wide, z1: FAIR[2] + wide };
  const bodies = HORSES.flatMap(h => BODY.map(([along, r]) => Object.assign(circle(FAIR[0], FAIR[2], r, FAIR[1] + DECK, FAIR[1] + h.high + SADDLE - BOB - .02, { cam: false, surface: 'wood', carousel: true }), bounds, { along, h })));
  const backs = HORSES.map(h => Object.assign(raft(FAIR[0], 0, FAIR[2], 1, 1), { deck: circle(0, 0, .42, 0, 0), surface: 'wood', h }));
  solids.push(...bodies); if (world) (world.rafts ??= []).push(...backs);

  const told = new Map();   /* where friends said last that they ride → { i, at }: on which horse that was, and when somebody asked for it */
  const fair = { group, roof: { geometry: stone, material: looks[0] }, angle: 0, by: 0, pace: 0, at: 0,
    lit({ map, bare }) { for (const m of looks) { shine(m, map, bare); m.bare = bare; } },   /* next.js releases every picture that a material holds */
    step() {
      const now = clock(), angle = turned(now), by = Math.atan2(Math.sin(angle - fair.angle), Math.cos(angle - fair.angle)), far = Math.abs(by) > .2;
      if (now > fair.at) fair.pace = far ? 0 : by / (now - fair.at);
      fair.at = now; fair.angle = angle; fair.by = by;
      for (const [key, { at }] of told) if (Math.abs(now - at) > 1) told.delete(key);
      for (const s of bodies) { const { x, z } = onRing(angle + s.h.at, s.along); s.x = x; s.z = z; }
      for (const s of backs) { const { x, z } = onRing(angle + s.h.at); s.to(x, FAIR[1] + s.h.high + SADDLE + lift(s.h.i, angle), z); if (far) s.dx = s.dy = s.dz = 0; }   /* the game stood still for a while: nobody is flung after his horse */
    },
    show() { round.value = fair.angle; group.matrix.copy(move.makeRotationY(fair.angle)).setPosition(...FAIR); group.matrixWorldNeedsUpdate = true; },
    seat: i => seat(i, fair.angle),
    nearest(x, z) { let best = 0, min = Infinity; for (const { i, at: a } of HORSES) { const q = onRing(fair.angle + a), d = Math.hypot(q.x - x, q.z - z); if (d < min) { min = d; best = i; } } return best; },
    friend(s) {
      /* His menu is open: his game sends him without his chair then, as somebody who stands there, and he is on his horse all the same */
      const sits = s.doing === 'seat', stands = !s.doing && s.act === 'idle';
      if (!sits && !stands || Math.hypot(s.x - FAIR[0], s.z - FAIR[2]) > RING + .5) return s;
      /* Whoever says nothing new has said where his horse was then. The next ones come past that very spot, and he does not change over to them. */
      const key = [s.x, s.y, s.z].join(); let known = told.get(key);
      if (known) told.delete(key); else {
        const i = fair.nearest(s.x, s.z), q = fair.seat(i); if (Math.hypot(q.x - s.x, q.z - s.z) >= 1.45 || Math.abs(q.y - s.y) >= .6) return s;
        known = { i }; if (told.size >= 40) told.delete(told.keys().next().value);
      }
      known.at = fair.at; told.set(key, known);
      return { ...s, ...fair.seat(known.i), under: FAIR[1] + DECK, riding: true };
    }
  };
  fair.step(); fair.by = fair.pace = 0; fair.show();
  return fair;
}

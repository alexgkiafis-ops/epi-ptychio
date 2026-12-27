/* Compare each open place with the pigeon that walks in it. One flood and one pass over the picture
   serve all three questions. Report world coordinates so one can go there with game.warp(). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { enter } from './kit/place.js';
import { PLACES, OPEN } from '../src/game/places.js';
import { body, nearby, overlap, fixedFloorAt, STEP } from '../src/engine/physics.js';
import { HEIGHT } from '../src/player/motor.js';
import { outside, NORTH } from '../src/world/layout.js';

const S = .25, STRIDE = 65536, { r, h } = body(), foot = r * .8, reach = HEIGHT + STEP + 1e-6;
const neighbours = [1, -1, STRIDE, -STRIDE];
const point = (x, y, z) => [x, y, z].map(n => +n.toFixed(2)).join(', ');

/* Keep each floor in a column separately. A step may be a jump up or a fall of any height.
   Below -5 m is the pit. Stop at the travel triggers in the hall and the yard.
   The yard door opens on approach and the wet floor sends him back. */
function walk({ place: { world }, hero, game: { name } }) {
  const todo = [], cells = new Map();
  function visit(i, j, y) {
    const id = i * STRIDE + j, seen = cells.get(id);
    if (seen?.y === y) return;
    const x = i * S, z = j * S;
    if (name === 'yard' && (z <= NORTH || outside({ x, z, y }))) return;
    if (name === 'k25/hall' && (z > 11.75 || x < -11.1)) return;
    const top = fixedFloorAt(world, x, z, foot, y + HEIGHT);
    if (top > y + reach || top < -5) return;
    for (let p = seen; p; p = p.next) if (p.y === top) return;
    for (const s of nearby(world, x, z)) if (s.y1 > top + STEP + 1e-6 && s.y0 < Math.max(y, top) + h - 1e-6 && overlap(s, x, z, r)) return;
    const p = { i, j, y: top, next: seen };
    cells.set(id, p); todo.push(p);
  }
  visit(Math.round(hero.x / S), Math.round(hero.z / S), hero.y);
  for (const { i, j, y } of todo) {
    if (todo.length > 750000) assert.fail(name + ' ran out of bounds at ' + point(i * S, y, j * S));
    visit(i + 1, j, y); visit(i - 1, j, y); visit(i, j + 1, y); visit(i, j - 1, y);
  }
  assert.ok(todo.length > 100, name + ' could not leave the start');
  return cells;
}

/* The rides have moving floors or turn in the vertex shader. seats.test.js, town.test.js and
   wheel.test.js compare them at the actual time of the ride. The distant farmhands become
   actors up close. The lantern in a drawing rolls out of the way as he approaches. */
const moving = new Set(['the wheel', 'fifteen buckets', 'carousel', 'people in the fields', 'rolling lantern']);
const soft = /^(?:plain (?:field|stalk|leaves|grass|wheat|water)|tufts .*|hill bushes|town veil|shore foam|shore water|washing|grass|running water|shadows|sky)$/;
function loose(place, name, x, y, z, w, height, d) {
  /* The red flowers of pot() in plain/props.js are 8 cm wide, twice as big by the pool. */
  if (name === 'plain plain' && (place === 'k25/town' || place === 'k25/wheel')) {
    const k = place === 'k25/town' ? 1 : 1.9;
    if (Math.abs(w - .08 * k) < .0001 && d >= .079 * k && d < .121 * k && !height) return true;
    if (Math.abs(Math.hypot(w, d) - .08 * k) < .0001 && Math.abs(height - .075 * k) < .0001) return true;
  }
  if (place === 'k25/coast') return name === 'coast sheet' && w > 7 && height < .6 || name === 'town pics' && Math.abs(x + 11) < .5 && Math.abs(z - 22) < .5; // workshop awning and foliage over the bollard
  if (place === 'k25/plain' && name === 'plain plain') {
    if (z >= 59 && z < 62 && height > 1 && w < 1) return true; // three blades beside each tuft of reeds
    return Math.abs(x - 22.2) < .5 && Math.abs(z + 30.55) < .4 && y < 2; // loose paper ribbon down to the ground
  }
  return false;
}

/* A single batch can be both flowers and crates. Read the patch on the sheet for each triangle. */
function patch(o, i) {
  const { soft, straw } = o.material.userData ?? {};
  if (!soft) return;
  const { attributes: { uv }, index } = o.geometry, j = index?.getX(i) ?? i, u = uv.getX(j), v = uv.getY(j);
  const inside = ([a, b, c, d]) => (u - a) * (u - c) <= .00001 && (v - b) * (v - d) <= .00001;
  if (straw && inside(straw)) return 'straw';
  if (soft.some(inside)) return 'soft';
}

/* Index solids by two-metre squares. A drawing may be put away until one comes close (the dog,
   shop interiors and railway puzzles). It still counts as a picture for the third question. */
function pictures(world, cells) {
  const grid = new Map(), seen = new Set(), tops = new Set(), box = new THREE.Box3();
  const solids = world.solids.filter(s => !s.veil && !s.air && !s.carousel && s.tag !== 'actor' && s.y1 > s.y0);
  for (const s of solids) {
    for (let i = Math.floor((s.x0 - .12) / 2); i <= (s.x1 + .12) / 2; i++) for (let j = Math.floor((s.z0 - .12) / 2); j <= (s.z1 + .12) / 2; j++) {
      const k = i * STRIDE + j;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(s);
    }
  }
  function mark(tri, x0, x1, z0, z1, low, high) {
    for (let i = Math.floor(x0 / 2); i <= x1 / 2; i++) for (let j = Math.floor(z0 / 2); j <= z1 / 2; j++) {
      for (const s of grid.get(i * STRIDE + j) ?? []) {
        /* Do not credit a post for the pavement under it. A ceiling has only its underside. */
        const bottom = s.y0 + (s.tag === 'wall' ? -.01 : .03);
        if (tops.has(s) || high < bottom || low > s.y1 + .16 || x0 > s.x1 + .12 || x1 < s.x0 - .12 || z0 > s.z1 + .12 || z1 < s.z0 - .12) continue;
        box.min.set(s.x0 - .12, bottom, s.z0 - .12); box.max.set(s.x1 + .12, s.y1 + .16, s.z1 + .12);
        if (!box.intersectsTriangle(tri)) continue;
        seen.add(s);
        box.min.y = s.y1 - .16;
        if (box.intersectsTriangle(tri)) tops.add(s);
      }
    }
  }
  function missing() {
    const absent = [];
    for (const s of solids) {
      const { x0, x1, z0, z1, y1 } = s;
      if (!seen.has(s)) absent.push((s.tag ?? 'solid') + ' at ' + point((x0 + x1) / 2, y1, (z0 + z1) / 2));
      /* Sleeping classmates change pose. Their headroom belongs to them. */
      else if (!tops.has(s) && s.tag !== 'classmate') {
        outer: for (let i = Math.ceil(x0 / S); i <= x1 / S; i++) for (let j = Math.ceil(z0 / S); j <= z1 / S; j++) {
          for (let p = cells.get(i * STRIDE + j); p; p = p.next) if (p.y === y1) {
            absent.push('bare top at ' + point(i * S, y1, j * S)); break outer;
          }
        }
      }
    }
    return absent;
  }
  return { mark, missing };
}

/* Join adjoining samples at the same height, even across seams in the picture. One reachable edge
   is enough to get onto a missing floor. Eight quarter-metre squares make half a square metre. */
function floors(groups) {
  const gaps = [];
  for (const level of groups.values()) for (const [id, at] of level) {
    const todo = [id], faces = new Set(at.faces);
    let edge = at.edge;
    level.delete(id);
    for (const k of todo) for (const d of neighbours) {
      const other = level.get(k + d);
      if (other) { edge ||= other.edge; for (const f of other.faces) faces.add(f); level.delete(k + d); todo.push(k + d); }
    }
    /* A line of samples can also be the top of a clothesline. Never give it more area than it has. */
    if (edge && todo.length * S * S >= .5 && [...faces].reduce((area, f) => area + f.area, 0) >= .5) gaps.push(at.where);
  }
  return gaps;
}

function survey(g) {
  const { world, scene } = g.place, cells = walk(g), groups = new Map(), hits = new Set(), drawn = pictures(world, cells);
  const tri = new THREE.Triangle(), { a, b, c } = tri, p = new THREE.Vector3(), q = p.clone(), normal = p.clone();
  const probes = [[.3, .08], [.48, .14], [.85, .16], [1.4, .14]];
  function check(o, index, visible) {
    const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z);
    const low = Math.min(a.y, b.y, c.y), high = Math.max(a.y, b.y, c.y);
    tri.getNormal(normal);
    const skin = patch(o, index);
    if (normal.lengthSq() < .5 || high < -5 || skin === 'soft') return;
    drawn.mark(tri, x0, x1, z0, z1, low, high);
    if (!visible || loose(g.game.name, o.name, x0, low, z0, x1 - x0, high - low, z1 - z0)) return;
    /* Of the 13 rows of a geranium box (town/paint.js), only the lowest five are wood. */
    const flowers = o.name === 'signs' && Math.abs(x1 - x0 - 1.3) < .001 && Math.abs(high - low - .65) < .001;
    let face;
    const flat = high - low < .005 && normal.y > .99;
    for (let i = Math.ceil((x0 - .16) / S); i <= (x1 + .16) / S; i++) for (let j = Math.ceil((z0 - .16) / S); j <= (z1 + .16) / S; j++) {
      const id = i * STRIDE + j, x = i * S, z = j * S;
      for (let at = cells.get(id); at; at = at.next) {
        const { y } = at;
        /* Loose stalks brush past him. A stack can still carry him, even on a cart. */
        if (skin !== 'straw' && high > y + .22 && low < y + 1.54) for (const [up, radius] of probes) {
          if (low > y + up + radius || high < y + up - radius) continue;
          p.set(x, y + up, z); tri.closestPointToPoint(p, q);
          if (flowers && q.y > low + .25) continue;
          if (p.distanceToSquared(q) < radius * radius) hits.add(o.name + ' at ' + point(x, y, z));
        }
        /* The line of a drawing on the ground is raised a little. Only a gap beyond a walking
           step is a fall. Check for headroom below the next ceiling too. */
        if (!flat || low <= y + STEP || !tri.containsPoint(p.set(x, low, z))) continue;
        if (fixedFloorAt(world, x, z, foot, low) >= low - STEP) continue;
        if (nearby(world, x, z).some(s => s.y1 > low + STEP && s.y0 < low + h && overlap(s, x, z, r))) continue;
        let edge = y + reach >= low;
        for (const d of neighbours) for (let v = cells.get(id + d); v; v = v.next) if (v.y + reach >= low) edge = true;
        const key = Math.round(low * 100);
        if (!groups.has(key)) groups.set(key, new Map());
        const level = groups.get(key);
        if (!level.has(id)) level.set(id, { edge, faces: [], where: o.name + ' at ' + point(x, low, z) });
        level.get(id).faces.push(face ??= { area: tri.getArea() });
      }
    }
  }
  const matrix = new THREE.Matrix4(), instance = matrix.clone(), actors = new Set(g.actors.map(a => a.model.root));
  function visit(o, visible = true, puzzle = false) {
    if (o.name === 'country' || o.userData.actor || o.isSkinnedMesh || actors.has(o)) return;
    /* The tracks and circles switch off even individual meshes away from the player. */
    puzzle ||= o.name === 'floor' || o.name === 'rails';
    if (!o.visible && !puzzle && !o.isGroup) return;
    visible = visible && o.visible && !moving.has(o.name) && !soft.test(o.name);
    if (o.isMesh && o.geometry.attributes.position && [o.material].flat().some(m => m.visible && m.depthWrite && m.side !== THREE.BackSide)) {
      const { attributes: { position }, index } = o.geometry, n = index?.count ?? position.count;
      const read = (v, i) => v.fromBufferAttribute(position, index?.getX(i) ?? i).applyMatrix4(matrix);
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
        matrix.copy(o.matrixWorld);
        if (o.isInstancedMesh) { o.getMatrixAt(k, instance); matrix.multiply(instance); }
        for (let i = 0; i + 2 < n; i += 3) { read(a, i); read(b, i + 1); read(c, i + 2); check(o, i, visible); }
      }
    }
    for (const child of o.children) visit(child, visible, puzzle);
  }
  scene.updateMatrixWorld(true); visit(scene);
  return [[...hits], floors(groups), drawn.missing()];
}

for (const name of OPEN) test(name + ' against its picture', async t => {
  /* Past the bridge, with the stones unloaded, so both shores and the silo are in play. */
  const mem = name === 'k25/plain' ? (await import('../src/courses/k25/plain/play.js')).before('leave') : name === 'k25/coast' ? { bridge: true } : {};
  const g = await enter(await PLACES[name].load(), { name, course: PLACES[name].course ?? 'campus', from: 'yard', mem, met: { places: { 'k25/coast': { bridge: true } } } });
  t.after(() => g.leave());
  await g.run(.5);
  const found = survey(g);
  for (const [i, title] of ['legs, breast and head are clear', 'reachable floors hold', 'solids have a picture'].entries()) {
    await t.test(title, () => assert.equal(found[i].length, 0, found[i].slice(0, 10).join('\n')));
  }
});

/* node tools/promise.mjs [coast|plain|town|wheel]   Compare the open places that build stand-ins for each other. Coordinates and sizes in metres of the country.
   Sample the surfaces, not just the corners (a whole wall can be two triangles). Join neighbouring unmatched samples into lumps and give their most
   common tints. The far side can leave out small things. This is a list to look through: a wall, a tree or a rock may be simpler on purpose.
   Include the western shore and low stages, even beyond the end of the walk. The yard, hall and classroom don't build country meshes.
   People, vehicles in motion, effects, ground and crops are not promises about buildings. */
import { bend, STEPS } from '../src/courses/k25/town/plan.js';
import { Vector3, Box3 } from 'three';
import { pathToFileURL } from 'node:url';
import { collect, room, survey, describe } from './floats.mjs';

const step = .5, key = (x, y, z) => (x * 4096 + y) * 4096 + z;
/** A cell remembers one point and its paint. Keep slivers too, even a pole thinner than the grid. */
function sample(faces, inside) {
  const cells = new Map(), p = new Vector3();
  for (const { v, tint, name } of faces) {
    const [a, b, c = b] = v, n = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / step) || 1;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= (v.length === 2 ? 0 : n - i); j++) {
      p.copy(a).multiplyScalar(1 - (i + j) / n).addScaledVector(b, i / n).addScaledVector(c, j / n);
      if (!inside(p)) continue;
      const x = Math.round(p.x / step), y = Math.round(p.y / step), z = Math.round(p.z / step), k = key(x, y, z);
      if (!cells.has(k)) cells.set(k, { x, y, z, p: p.clone(), tint, name });
    }
  }
  return cells;
}
export function missing(faces, other, inside = () => true, gap = 1.5) {
  const left = sample(faces, inside), right = sample(other, inside), radius = Math.ceil(gap / step), offsets = [];
  for (let i = -radius; i <= radius; i++) for (let j = -radius; j <= radius; j++) for (let k = -radius; k <= radius; k++) if (Math.hypot(i, j, k) <= radius) offsets.push(key(i, j, k));
  for (const k of left.keys()) if (right.has(k) || offsets.some(d => right.has(k + d))) left.delete(k);
  const lumps = [];
  for (const [k, first] of left) {
    const queue = [first], box = new Box3(), colours = new Map();
    left.delete(k);
    for (const { x, y, z, p, tint } of queue) {
      box.expandByPoint(p); colours.set(tint, (colours.get(tint) ?? 0) + 1);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let h = -1; h <= 1; h++) {
        const q = key(x + i, y + j, z + h), next = left.get(q);
        if (next) { left.delete(q); queue.push(next); }
      }
    }
    const size = Math.max(...box.getSize(new Vector3()).toArray()), paint = [...colours.keys()].sort((a,b) => colours.get(b) - colours.get(a)).slice(0, 3);
    lumps.push({ box, size, paint, name: first.name });
  }
  return lumps.sort((a, b) => b.size - a.size);
}

/* In town the bare hill is buried under three streets. Keep things standing on
   those streets, but do not count the paving as one building the size of the town. */
function street(x, z) {
  if (z > 32) return 1 + Math.max(0, 39 - z) * 2 / 7;
  for (const [front, y] of STEPS) if (z >= front - 9 + bend(x) - .01) return y;
  return 14 + Math.min(1.3, Math.max(0, -23 - z) / 5);
}

async function main(ids) {
  survey();
  const rooms = { coast: await room('coast'), plain: await room('plain') };
  const { REGIONS } = await import('../src/courses/k25/land/country.js');
  for (const id of ids) rooms[id] ??= await room(id);
  for (const id of ids) {
    const town = id === 'town', wheel = id === 'wheel', plain = id === 'plain', own = rooms[id], away = rooms[plain ? 'coast' : 'plain'], offset = own.scene.userData.offset;
    /* The distant wheel starts with a bucket straight down. Compare the same spoke positions every time. */
    if (wheel) { own.ride.turn(0); own.update(0, 0); }
    const here = collect(own.scene, false).filter(f => !/train|boat|gull|stork|smoke|flock|siren|chains|shade|water|stalk|plain field|hill grass|people in the fields/i.test(f.name));
    const there = collect(away.scene, true).filter(f => (f.of & (1 << REGIONS.indexOf(id))) && !/train|smoke|hill|track|fields/.test(f.label));
    /* On the bridge each place has part of the next one already, outside the far batch. */
    const border = town || wheel ? [] : collect(away.scene, false).filter(f => f.v.every(p => plain ? p.z <= -53.7 : p.z >= 60));
    for (const [faces, off] of [[here, offset], [border, away.scene.userData.offset]]) for (const f of faces) f.v = f.v.map(p => p.clone().add(off));
    there.push(...border);
    const inside = ({ x, y, z }) => town
      ? x > offset.x - 73 && x < offset.x + 76 && z > offset.z - 82 && z < offset.z + 94 && y > street(x - offset.x, z - offset.z) + .25
      : wheel
      ? x > 38 && x < 240 && z > -146 && z < -46 && y > own.world.ground(x - offset.x, z - offset.z) + 1.1
      : plain
      ? x > -330 && x < 36 && z > -175 && z <= (x < -20 ? -41 : -54) && y >= 1.24
      : x > -75 && x < 96 && z > -46 && z < 47 && y > Math.max(1, own.world.ground?.(x, z) ?? 1) + .25;
    for (const [where, a, b, min] of [['only far', there, here, -1], ['only here', here, there, 2]]) {
      console.log(id, where);
      /* A telegraph wire can cross half the map. Do not let it join several buildings into one. */
      for (const count of [3, 2]) for (const { box, size, paint, name } of missing(a.filter(f => f.v.length === count), b, inside)) {
        if (size > min) console.log(describe(box), paint.join(), name);
      }
    }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.length > 2 ? process.argv.slice(2) : ['plain', 'coast', 'town', 'wheel']);

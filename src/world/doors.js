/* The doors that move. K25 has two leaves that swing inwards and a room full of light behind them.
   Every other door is a picture on the wall, so one spare door stands in for whichever is being rattled. */
import * as THREE from 'three';
import { DOORS, NORTH, PAVEMENT, door, facing } from './layout.js';
import { bake } from './light.js';
import { RECESS, SUNK, skinOf } from './buildings.js';
import { board, quad, rect, site, TILE } from './mason.js';
import { mirrored } from './skins.js';

const SWING = 1.47, RATTLE = .32;

const mesh = (s, material) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
  return new THREE.Mesh(g, material);
};

/** k: the yard's kit (yard.js). Returns { group, set(id, open), knock(id), update(dt) }. */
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
    update(dt) {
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

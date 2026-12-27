/* The path from the bridge and the two fishing households of the plain. The village sees the same shore from afar (STRAND in land/far/strand.js).
     benches(game, list)   the station benches, including the one under Lena’s paper
     seats(game)   the two approaches to each end. From either he sits in the nearest free place
     bare(x,z)     where the wheat makes room
     ground(x,z)   the bank of sand slopes into the bay, as coastLine in land/country.js draws it
     pictures()    the additions to the sheet of look.js
     createShore   builds with the room's still things and shadows. update(time, close) rocks the boats and lets the smoke rise.
     createFishers(game, room.shore)   who, spots(tell), speak(id, tell), update(he, eye, hides) for index.js. Each reply counts as soon as it begins.
   Metres of the plain. All the little pictures of the boats and the catch share one sheet. */
import { LINED } from '../../../engine/rig.js';
import * as THREE from 'three';
import { box, circle, turned } from '../../../engine/physics.js';
import { block, loft, pose, shape } from '../../../engine/shapes.js';
import { detail } from '../../../engine/pace.js';
import { pixel } from '../../../engine/ink.js';
import { person } from '../../../people/people.js';
import { card, crate, join, paint, wear } from '../../../world/kit.js';
import { hull } from '../coast/look.js';
import { createProps as boats } from '../coast/props.js';
import { crate as slats, net } from '../coast/skin.js';
import { STRAND } from '../land/far/strand.js';
import { LOOKS, PEOPLE } from './lines.js';
import { whole } from './built.js';
import { bake, createSteam } from './look.js';

const { homes, bank, wall, width, deck, start } = STRAND, half = width / 2, E = Math.PI / 2;
const WOOD = '#925739', TAR = '#543637', BLUE = '#28659a', RED = '#cf442c', GOLD = '#ffc24a', WHITE = '#fff6dc', IRON = '#393044';
const wheat = x => homes.some(({ hut: [a] }) => Math.abs(x - a) < 4.5) ? 52 : 54 + 1.18 * Math.sin(x * .38) + .58 * Math.cos(x * .83);
export const bare = (x, z) => z > 50 && (x <= wall ? z > wheat(x) : x < 38 && (z > 56.6 || x > 32 && z > 52));
export const ground = (x, z) => x < wall && z > bank ? Math.max(0, 1 - (z - bank) / 2) : 1;
const hidden = { cam: false }, canal = { barrier: 'canal', air: true, cam: false };
/** Blocks of water, with the decks cut out of them. Even a shove in mid-air ends against one. */
function water(solids, west) {
  let left = west;
  for (const { x, end } of [...homes].reverse()) {
    solids.push(box(left, x - half, bank + 2, 90, -1, 12, canal), box(x - half, x + half, end, 90, -1, 12, canal),
      box(x - half, x + half, start, end, -.5, deck, { surface: 'wood', cam: false }));
    left = x + half;
  }
  solids.push(box(left, wall, bank + 2, 90, -1, 12, canal), box(wall, wall + 1, bank, 90, -1, 12, canal));
}

/* The silvery side of a fish, as long as a man's forearm. The same fish, browned, on his plate. */
function scales(cooked) {
  const colours = cooked ? ['#422235', '#ac4424', '#e38a36', '#ffe4aa'] : ['#164558', '#368ca2', '#b6e2d9', WHITE];
  return paint(24, 10, [...colours, IRON], g => {
    for (const [i, y, h] of [[0, 0, 10], [1, 2, 7], [2, 4, 5], [3, 7, 3]]) { g.fillStyle = colours[i]; g.fillRect(0, y, 24, h); }
    for (let x = 7; x < 20; x += 4) { g.fillStyle = colours[0]; g.fillRect(x, 2, 2, cooked ? 5 : 1); g.fillStyle = colours[3]; g.fillRect(x + 1, 4, 2, 1); }
    g.fillStyle = colours[3]; g.fillRect(2, 2, 4, 5); g.fillStyle = IRON; g.fillRect(2, 3, 3, 3);
  }, { grain: 3 });
}
export function pictures() {
  const cloth = paint(32, 24, [WHITE, RED, '#ea9671', '#a42a24'], g => {
    g.fillStyle = WHITE; g.fillRect(0, 0, 32, 24);
    for (let i = 0; i < 32; i += 8) { g.fillStyle = '#ea9671'; g.fillRect(i, 0, 4, 24); g.fillRect(0, i, 32, 4); for (let j = 0; j < 24; j += 8) { g.fillStyle = RED; g.fillRect(i, j, 4, 4); } }
  });
  const planks = paint(64, 64, [TAR, WOOD, '#bd8155', '#d79e66', '#e4b782', IRON], g => {
    for (let y = 0; y < 64; y += 8) {
      g.fillStyle = TAR; g.fillRect(0, y, 64, 8); g.fillStyle = ['#d79e66', '#bd8155', '#e4b782'][y % 3]; g.fillRect(0, y + 1, 64, 7);
      g.fillStyle = '#e4b782'; g.fillRect(0, y + 1, 64, 1); g.fillStyle = WOOD; g.fillRect((y * 5) % 46, y + 5, 14, 1);
      g.fillStyle = IRON; for (const x of [6, 57]) g.fillRect(x, y + 3, 1, 2);
    }
  }, { grain: 8 });
  const halfPainted = hull(), g = halfPainted.getContext('2d');
  /* With the keel uppermost, a few strokes reach further down the planking than the rest. */
  for (let y = 0; y < 16; y++) { g.fillStyle = y % 4 ? '#bb7947' : '#80432d'; g.fillRect(15 + y % 4, y, 18, 1); }
  /* Two turns of rope round each pile, and the blue rim and the knife beside each plate. */
  const pile = paint(8, 48, [TAR, WOOD, IRON, '#c38c5c', '#ecc68b'], g => {
    g.fillStyle = TAR; g.fillRect(0, 0, 8, 48); g.fillStyle = WOOD; g.fillRect(1, 0, 2, 34); g.fillRect(5, 6, 1, 16);
    for (const y of [2, 5]) {
      g.fillStyle = '#c38c5c'; g.fillRect(0, y, 8, 2); g.fillStyle = '#ecc68b'; g.fillRect(0, y, 8, 1);
    }
    g.fillStyle = IRON; g.fillRect(0, 34, 8, 14);
  });
  const dish = paint(32, 24, [WHITE, BLUE, IRON, '#f1b527', '#9baca8'], g => {
    for (const [r, c] of [[12, IRON], [11, WHITE], [10, BLUE], [9, WHITE]]) {
      g.fillStyle = c; g.beginPath(); g.arc(16, 12, r, 0, 4 * E); g.fill();
    }
    g.fillStyle = '#f1b527'; g.fillRect(15, 4, 5, 3); g.fillRect(17, 7, 3, 1);
    g.fillStyle = IRON; g.fillRect(1, 6, 1.5, 14); g.fillStyle = '#9baca8'; g.fillRect(1, 4, 2, 8);
  }, { clear: true });
  /* The iron bars have gone black but the coals still glow. */
  const grate = paint(36, 24, [IRON, RED, GOLD, TAR], g => {
    g.fillStyle = RED; g.fillRect(0, 0, 36, 24);
    for (let j = 0; j < 80; j++) { g.fillStyle = j % 3 ? TAR : GOLD; g.fillRect(j * 13 % 34, j * 7 % 23, 3, 2); }
    g.fillStyle = IRON; for (let x = 1; x < 36; x += 4) g.fillRect(x, 0, 2, 24);
  });
  const ring = paint(24, 24, [IRON, RED, WHITE], g => {
    for (let i = 0; i < 8; i++) {
      g.strokeStyle = i % 2 ? WHITE : RED; g.lineWidth = 5; g.beginPath(); g.arc(12, 12, 9, i * E / 2, (i + 1) * E / 2 + .08); g.stroke();
    }
  }, { clear: true });
  /* The catch fills each crate right up to the rim. Only the fish that spill over it stand proud. */
  const full = paint(32, 24, [WOOD, TAR, '#164558', '#368ca2', '#b6e2d9', WHITE], g => {
    g.fillStyle = WOOD; g.fillRect(0, 0, 32, 24); g.fillStyle = TAR; g.fillRect(1, 1, 30, 22);
    for (let y = 2; y < 22; y += 5) {
      g.fillStyle = '#164558'; g.fillRect(2, y, 28, 5); g.fillStyle = '#368ca2'; g.fillRect(3, y + 1, 24, 3);
      g.fillStyle = '#b6e2d9'; g.fillRect(4, y + 2, 22, 2); g.fillStyle = WHITE; g.fillRect(7, y + 2, 7, 1);
    }
  });
  const lamp = paint(12, 16, [IRON, WOOD, GOLD, WHITE], g => {
    g.fillStyle = IRON; g.fillRect(0, 0, 12, 16);
    g.fillStyle = GOLD; g.fillRect(1, 1, 10, 14); g.fillStyle = WHITE; g.fillRect(3, 5, 6, 8); g.fillRect(5, 3, 2, 3);
    g.fillStyle = WOOD; g.fillRect(1, 12, 10, 1); g.fillRect(1, 2, 10, 1);
  });
  return { lamp: () => lamp, full: () => full, pile: () => pile, dish: () => dish, grate: () => grate, ring: () => ring, net: () => net('#53647a', '#322a42', 6), crate: slats, hull, repair: () => halfPainted, fish: () => scales(false), cooked: () => scales(true), cloth: () => cloth, planks: () => planks,
    white: () => paint(4, 4, ['#ffffff'], g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 4, 4); }) };
}

function fish(skin) {
  return wear(shape(tri => {
    const nose = [-.31, 0, 0, 0, .5], tail = [.19, 0, 0, .84, .5], top = [-.1, .105, 0, .35, 1], low = [-.1, -.1, 0, .35, 0];
    for (const s of [1, -1]) {
      const t = (a, b, c) => s > 0 ? tri(a, b, c) : tri(b, a, c), cheek = [-.13, 0, .078 * s, .32, .5];
      t(nose, cheek, top); t(top, cheek, tail); t(tail, cheek, low); t(low, cheek, nose);
      t([.125, 0, 0, .78, .5], [.31, -.09, 0, 1, .09], [.31, .095, 0, 1, 1]);
    }
  }, { flat: true }), skin);
}

export async function createShore({ rest, scene, b, mat, at, T, house, band, lay, solids, casts, west, beyond, far }) {
  const material = mat.sheet, coast = boats({ ...at, wall: at.planks }), catchOfDay = fish(at.fish), supper = fish(at.cooked);
  const PART = .9;   /* what stands here is seen as part of something about so large (seen() in built.js): crates, a table, a lantern go whole, or not at all */
  const add = (s, tint, m, line = false, reach = 0) => b.add(s, mat.plain, { tint, at: m, line, whole: PART });
  const pic = (s, m, line = false, reach = 0, tint) => b.add(s, material, { at: m, line, tint, whole: PART });
  const bar = (x0, x1, y0, y1, z0, z1, tint, line = false, skip = 'y', reach = 0) => add(block(x0, x1, y0, y1, z0, z1, { skip }), tint, null, line, reach);
  const shadow = (x, z, w, d, h) => casts.push({ box: [x - w / 2, x + w / 2, z - d / 2, z + d / 2], h });
  const small = (x, z, w, d, h, a = 0) => { solids.push(turned(x, z, w, d, a, 1, 1 + h, hidden)); shadow(x, z, w, d, h); };
  const still = (parts, m) => { const all = whole(parts); for (const p of parts) b.add(p.s, mat[p.m], { at: m, tint: p.tint, line: p.line, whole: all }); };
  const spots = [], ticking = [];
  water(solids, west);
  solids.push(box(west - 1, west, bank, 90, -1, 12, canal), turned(36.4, 52.83, 1.42, .12, -.24, 1, 2.3, hidden));
  band([[38.3, 53.8], [35.9, 53.9], [34.3, 55.1], [32.8, 57.1], [29.5, 58.2], [23, 58.55], [15, 58.2], [8, 58.6], [2, 58.25]], 1.42, 1.027, 'dust');
  /* A scalloped edge that goes a little way under the wheat. At the ditch the water runs through the gap. */
  b.add(shape(tri => {
    const v = (x, z) => [x, 1.008, z, x / 3, -z / 3];
    for (let x = wall; x > west; x -= 3) {
      const a = Math.max(west, x - 3), p = v(a, bank), q = v(x, wheat(x) - 1);
      tri(p, v(x, bank), q); tri(p, q, v(a, wheat(a) - 1));
    }
  }, { flat: true }), mat.dust, { mix: (x, z) => 1.13 + .09 * Math.cos(x * .7 + z) });
  lay(-far, beyond, 57.55, bank, 1.008, 'dust');
  /* From the high-water mark to the bay. Even beyond the ditch the plain's own wheat ends at 57.6.
     A little further out the sand is still wet, an uneven finger of it showing above the water. */
  const beach = (from, to, n) => {
    const wet = x => 61.32 + .28 * Math.sin(x * 1.26) + .17 * Math.cos(x * .58);
    for (const low of [false, true]) b.add(shape(tri => {
      const row = x => (low ? [wet(x), 62.3] : [bank, wet(x)]).map(z => [x, 1 - (z - bank) * .5, z, x / 2.4, -z / 2.4]);
      for (let j = 0; j < n; j++) {
        const [a, c] = row(from + (to - from) * j / n), [e, d] = row(from + (to - from) * (j + 1) / n);
        tri(a, c, d); tri(a, d, e);
      }
    }, { flat: true }), mat.dust, { tint: low ? '#d2ad94' : '#fff1db' });
  };
  await rest();
  beach(west, wall, 44); beach(-far, beyond, 5);
  /* The mouth stays open, including the two little cheeks at the sides of the fall. */
  for (const x of [west, beyond]) b.add(shape(tri => {
    const a = [x, 1, bank, 0, 1], c = [x, -.1, bank, 0, 0], d = [x, -.1, bank + 2.2, 1, 0];
    x === west ? tri(a, c, d) : tri(a, d, c);
  }, { flat: true }), mat.dust);
  for (const [x, z, h, tint] of STRAND.reeds) {
    const y = ground(x, z) - .08;
    still(T.reeds(h * .83), pose(x, y, z, x), 42);
    add(shape(tri => {
      for (const s of [-1, 0, 1]) {
        const a = s * .33, p = [a - .14, -.45, 0, 0, 0], q = [a + .14, -.45, 0, 1, 0], r = [a + .28 + s * .38, h * (s ? .75 : 1), 0, .5, 1];
        tri(p, q, r); tri(q, p, r);
      }
    }, { flat: true }), tint, pose(x, y, z, Math.sin(x) * .75 + .08));
  }

  /* Landing stages. The seams and the iron heads of the nails are painted in the boards. */
  for (const [i, home] of homes.entries()) {
    await rest();
    const { x, end, hut: [a, z], net: [u, v, angle], tied: [bx, bz, yaw], dry: [dx, dz, turn] } = home;
    const left = x - half, right = x + half;
    bar(left, right, deck - .22, deck - .01, start, end, WOOD, true, 'Y');
    for (let j = 0; j < 6; j++) {
      const fore = start + (end - start) * j / 6, aft = start + (end - start) * (j + 1) / 6;
      pic(card([left, deck, aft], [right, deck, aft], [right, deck, fore], [left, deck, fore], at.planks));
    }
    /* From the bridge one still sees the piles in pairs below the deck, long after the rope is gone. */
    for (const t of STRAND.posts(end)) {
      const top = t > end - 1 ? 1.54 : 1.76;
      const pair = [left, right].map(p => {
        solids.push(circle(p, t, .135, -.3, top, hidden));
        return crate(p - .14, p + .14, -.3, top, t - .14, t + .14, { all: at.pile, y: null, Y: at.white });
      });
      pic(join(...pair), null, t === bank || t > end - 1, 0, t === bz ? '#ff8e69' : '#ffeece');
      /* He lit it yesterday. */
      if (!i && t === bz) {
        const base = pose(left, top, t);
        add(block(-.2, .2, 0, .08, -.2, .2, { skip: 'y' }), IRON, base, false, 32);
        b.add(crate(-.16, .16, .08, .5, -.16, .16, { all: at.lamp, y: null, Y: null }), material, { at: base, lit: false, reach: 32 });
        add(loft([[.5, .34], [.68, .06]], 4), IRON, pose(left, top, t, E / 2), false, 32);
      }
    }
    await rest();
    house({ x0: a - 3, x1: a + 3, z0: z - 2, z1: z + 2, h: 2.7, top: 4.05, wall: 'plank', corners: false, tint: i ? '#ffe4c7' : '#fff8e9', foot: .43,
      f: { S: [['door', a, 0, 1.28, 2.1], ['win', a + 1.84, .88, 1, 1.14]], E: [['win', z, .92, 1, 1, { bare: true }]] } });
    /* Each boat has a lifebuoy at home. His hangs by the door, hers on the gable by the trestles. */
    pic(card([-.48, -.48, 0], [.48, -.48, 0], [.48, .48, 0], [-.48, .48, 0], at.ring), i ? pose(a - 3.04, 2.75, z, -E) : pose(a - 1.8, 2.56, z + 2.04), false, 40);
    /* A rack under tension, cork floats across the top. */
    await rest();
    const rack = pose(u, 1, v, angle);
    for (const l of [-2.2, 2.2]) add(block(l - .09, l + .09, 0, 2.18, -.09, .09, { skip: 'y' }), TAR, rack, true);
    pic(card([-2.2, .28, 0], [2.2, .28, 0], [2.2, 2.21, 0], [-2.2, 2.21, 0], at.net, true), rack, false, 72);
    solids.push(turned(u, v, 4.55, .18, angle, 1, 3.2)); shadow(u, v, 4.4, .64, 1.85);
    spots.push({ id: 'net-' + i, x: u, z: v, w: 4.25, d: .1, reach: 1.18, verb: 'Κοίτα', title: 'Δίχτυ', do: tell => tell(null, LOOKS.net) });
    /* The boat hauled clear of the water and the one on trestles. Both are open boats of the village. */
    const boat = coast.boat('#ffffff', false), ashore = i ? boats({ ...at, hull: at.repair, wall: at.planks }).boat(WHITE, false) : boat;
    for (const p of ashore) {
      if (i && p.m === 'plain') continue;
      const m = pose(dx, i ? 2.38 : .98, dz, turn, 1, i ? Math.PI : .08);
      if (p.m === 'sheet') pic(p.s, m, false, 0, p.tint);
      else b.add(p.s, p.m && mat[p.m], { at: m, line: p.line, tint: p.tint });   /* null: only its black edge */
    }
    small(dx, dz, 4.4, 1.52, i ? 1.38 : .76, turn);
    if (i) repairs(dx, dz, turn);
    ticking.push(moor(boat, bx, bz, yaw, i ? left : right, scene, material, at));
  }

  function repairs(x, z, angle) {
    const m = pose(x, 1, z, angle);
    for (const a of [-1.12, 1.12]) {
      const h = a < 0 ? .72 : .77;
      add(block(a - .08, a + .08, h - .13, h, -1.02, 1.02), TAR, m);
      for (const s of [-1, 1]) add(T.strut([a, .02, s * .91], [a, h - .06, s * .62], .14), WOOD, m);
    }
    const pot = pose(x + 1.3, 1, z + 1.16);
    add(loft([[0, .19], [.34, .21]], 8), BLUE, pot, true, 28);
    add(loft([[.34, .215], [.38, .215]], 8), WHITE, pot, false, 24);
    add(T.strut([-.14, .3, 0], [.23, .79, .04], .06), WOOD, pot, false, 16);
    add(T.strut([-.1, .34, 0], [.04, .51, .02], .12), '#e6bb82', pot, false, 16);
    for (const u of [-1.12, 1.12]) solids.push(turned(x + u * Math.cos(angle), z - u * Math.sin(angle), .16, 2.04, angle, 1.59, u < 0 ? 1.72 : 1.77, hidden));
    small(x + 1.3, z + 1.16, .4, .4, .4);
  }

  /* Dinner on the doorstep. A low wooden chair on each side, his pulled out towards the stage. */
  await rest();
  const [hx, hz] = homes[1].hut, table = hz + 3.94;
  const leg = (x, z, h, tint) => bar(x - .04, x + .04, 1, 1 + h, z - .04, z + .04, tint, false, 'y', 26);
  pic(crate(-.88, .88, .68, .84, -.53, .53, { all: at.cloth, y: at.planks }), pose(hx, 1, table), true);
  small(hx, table, 1.75, 1.06, .84);
  for (const s of [-1, 1]) {
    const x = hx + (s > 0 ? 1.56 : -1.09), z = table + (s > 0 ? .22 : 0), plate = pose(hx + .48 * s, 1.84, table);
    for (const d of [-.22, .22]) {
      leg(hx + .72 * s, table + d * 1.82, .71, TAR);
      leg(x - .23 * s, z + d, .39, BLUE); leg(x + .23 * s, z + d, .81, BLUE);
    }
    bar(x - .28, x + .28, 1.39, 1.48, z - .29, z + .29, '#d3a360', true, '', 36);
    bar(x + s * .23 - .05, x + s * .23 + .05, 1.81, 2.07, z - .28, z + .28, BLUE, true, '', 36);
    small(x, z, .56, .57, 1.06);
    pic(card([-.36, .014, .27], [.36, .014, .27], [.36, .014, -.27], [-.36, .014, -.27], at.dish), plate, false, 25);
    pic(supper, pose(hx + .48 * s, 1.905, table, s * 1.16, .83, -E), false, 19);
    add(loft([[0, .07], [.18, .088]], 6), WHITE, pose(hx + .32 * s, 1.84, table + s * .36), false, 18);
  }
  /* A drum cut lengthwise. */
  const fire = hx - 3.08, grill = pose(fire, 1, table);
  const drum = shape(tri => {
    const v = (s, i) => [s * .56, .82 - .42 * Math.sin(i * Math.PI / 6), .42 * Math.cos(i * Math.PI / 6), 0, 0];
    for (let j = 0; j < 6; j++) {
      const a = v(-1, j), c = v(1, j), d = v(1, j + 1), e = v(-1, j + 1);
      tri(a, e, c); tri(c, e, d);
      tri(a, [-.56, .82, 0, 0, 0], e); tri(c, d, [.56, .82, 0, 0, 0]);
    }
  }, { flat: true });
  add(drum, '#924134', grill, true); small(fire, table, 1.14, .85, .85);
  for (const x of [-.38, .38]) for (const s of [-1, 1]) leg(fire + x, table + s * .28, .63, IRON);
  pic(card([-.56, .82, .42], [.56, .82, .42], [.56, .82, -.42], [-.56, .82, -.42], at.grate), grill);
  const smoke = createSteam(6); smoke.mesh.name = 'grill smoke'; scene.add(smoke.mesh);
  smoke.mesh.geometry.boundingSphere = new THREE.Sphere(V(fire, 2.9, table), 2); smoke.mesh.frustumCulled = true;
  ticking.push((time, close) => {
    smoke.mesh.visible = close(fire, table, 75);
    if (smoke.mesh.visible) for (let i = 0; i < 6; i++) {
      const t = (time * .45 + i / 6) % 1;
      smoke.set(i, fire + 1.18 * t * t + .13 * Math.sin(i * 7 + t * 9), 1.89 + t * 1.95, table + .12 * Math.cos(i * 4 + t * 5), .12 + t * .36, t, .87);
    }
  });

  /* The first day's catch is the seat. The last fish hangs halfway over the lip of the top crate. */
  const { x, end } = homes[0], sit = { x: x + .85, y: deck, z: end - .28, yaw: .38 };
  /* He sits on the front lip, leaving his boots clear of the slats even when he turns round. */
  pic(crate(-.32, .32, 0, .43, -.26, .26, { all: at.crate, Y: at.planks, y: null }), pose(sit.x, deck, sit.z - .17), true);
  const basket = crate(-.41, .41, 0, .43, -.31, .31, { all: at.crate, Y: at.full, y: null });
  const heap = [x + .68, deck + 1.54, end - 1.83];
  for (const [k, n] of [2, 3, 1].entries()) {
    const z = end - 1.14 - k * .69, a = x + .69;
    solids.push(box(a - .41, a + .41, z - .31, z + .31, deck, deck + .43 * n + .15, hidden));
    for (let j = 0; j < n; j++) pic(basket, pose(a, deck + j * .43, z, .11 * Math.sin(j * 5 + k)), true);
    for (let j = 0; j < 5; j++) pic(catchOfDay, pose(a + (j % 2 - .5) * .14, deck + n * .43 + (j > 2 ? .18 : .065), z + (j < 3 ? j - 1 : j - 3.5) * .19, .23 * Math.sin(j + k) + (j % 2 ? Math.PI : 0), 1.09, -.66), false, 25);
  }
  pic(catchOfDay, pose(heap[0] - .2, heap[1] - .06, heap[2], .33, 1.16, -.28, .2), false, 28);

  const [nx, nz, turn] = homes[1].net, mend = { x: nx + .46, y: 1, z: nz + .66, yaw: Math.PI + turn };
  const rod = tackle(scene, material, at, catchOfDay, heap);
  rod.mesh.visible = false;
  return { sit, mend, rod, nets: spots, update(time, close) { for (const f of ticking) f(time, close); } };
}

/* She waits at the foot of the stage. There is room to turn and look round there, and she can see who he is talking to. */
const waits = homes.map(({ x }) => ({ x: x + 2.26, y: 1, z: 59, yaw: -.38 }));
export const ashore = h => h.z > 62 && waits.find(p => Math.abs(h.x - p.x) < 4);

export function createFishers(game, { sit, mend, rod, nets }) {
  const actor = (id, name, voice, at, look) => game.actor({ id, name, voice, ...at, model: person(look), give: 0 });
  const captain = actor('captain', 'Καπετάνιος', { like: 'guard', pitch: .86 }, sit, { species: 'frog', build: 'broad', top: ['uniform', '#24457c', GOLD], bottom: ['trousers', '#253454'], shoes: ['boots', '#633525'], extras: ['cap', 'moustache'], hair: '#f3e7d4', hat: '#fff3de', hat2: '#233e72' });
  const wife = actor('wife', 'Καπετάνισσα', { like: 'crow', pitch: 1.09 }, mend, { species: 'fox', top: ['apron', '#265e89', '#f8e9c2'], bottom: ['skirt', '#214d74'], shoes: ['boots', '#633525'], extras: ['scarf'], scarf: RED, scarf2: GOLD });
  captain.seat(.43); captain.pose('sit'); wife.pose('write');
  const who = { captain, wife };
  let speaking = null;
  for (const a of Object.values(who)) {
    const update = a.update;
    a.model.root.visible = false;
    let shown = true;
    a.update = (dt, time, he) => {
      if (!a.model.root.visible && !shown) return;
      shown = a.model.root.visible;
      update?.(dt, time, he);   /* one last time, to put away its shadow */
      if (shown && a === captain) rod.cast(a.model.joints.propR, time);
    };
  }
  return {
    who,
    spots: tell => [...nets.map(s => ({ ...s, do: () => s.do(tell) })), ...seats(game)],
    async speak(id, tell) {
      const a = who[id], { mem } = game, n = reply(mem, id);
      speaking = id;
      if (a === wife) wife.pose('idle');
      /* Turn sideways on the crate so that he can look round without taking the rod through his chest. */
      else a.face(sit.x - .8, sit.z + .94);
      a.look('hero');
      if ((mem[id] ?? 0) <= n) { mem[id] = n + 1; game.keep(); }
      await tell(id, PEOPLE[id][n]);
      a.look(null); speaking = null;
      const back = a === wife ? mend : sit;
      a.face(back.x + Math.sin(back.yaw), back.z + Math.cos(back.yaw));
      if (a === wife) wife.pose('write');
    },
    /** As far as everybody else is seen here (far() in index.js): from the first dune one sees who sits out there, and wants to go to him. he: where the player is. eye: the lens. hides: room.hides */
    update(he, eye = he, hides = null) {
      for (const [id, a] of Object.entries(who)) {
        const { root, line } = a.model, from = p => Math.hypot(a.x - p.x, a.z - p.z), d = Math.min(from(he), from(eye));
        root.visible = speaking === id || d < (64 + (root.visible ? 4 : 0)) * pixel.reach && !hides?.(a, a.tall + .4);
        a.distant = detail.reach > 1 && d > 64;
        line.visible = from(eye) < LINED * pixel.reach;
      }
      rod.mesh.visible = captain.model.root.visible;
    }
  };
}

const reply = (mem, id) => id === 'captain' ? +(!!mem.captain && !!mem.wife) : +(mem.captain === 2);

/* 27/12/2026. A player stood at the end of Lena's bench and had to jump onto the wood to read.
   Use the very positions and angles that drew it. Save where he came from, also for the bench under the shelter. */
export function benches(game, list) {
  const h = game.hero, title = 'Παγκάκι';
  return list.map((bench, i) => {
    const { x, y, z, yaw, length } = bench, u = Math.cos(yaw), v = Math.sin(yaw), d = Math.min(.5, (length - .6) / 2);
    const places = [-d, d].map(by => ({ x: x + u * by + .2 * v, y: y + .47, ground: y, z: z - v * by + .2 * u, yaw })), open = () => game.free ? game.free(places) : places[0];
    return { id: 'plain-bench-' + i, places, x, y, z, w: Math.max(.5, length * Math.abs(u)), d: Math.max(.5, length * Math.abs(v)), reach: 1.25, title, verb: 'Κάθισε', when: () => !!open(), do() {
      const edge = open(); if (!edge) return;
      const from = [h.x, h.z, h.yaw, h.y], lost = () => { h.freeze(false); h.act(null); };
      function rise() { game.board(null); lost(); h.place(...from); }
      h.act('seat', Infinity); h.freeze('calm');
      game.board({ reads: true, bench, lost, spot: { id: 'up', ...edge, title, verb: 'Σήκω', do: rise },
        tick() { if (game.input?.ahead || game.input?.right) { rise(); return null; } return edge; } });
    } };
  });
}

/* As on the open coach the seat is at the height of the boards. Leave him a step inland when he stands. */
export function seats(game) {
  const h = game.hero, title = 'Στην άκρη της προβλήτας';
  return homes.flatMap(({ x, end }, i) => {
    /* Three places on 2.56 m of boards. The captain and his crate have the last one on the first jetty. */
    const places = (i ? [-1, 0, 1] : [-1, 0]).map(by => ({ x: x + by, y: deck, z: end - .17, yaw: 0 }));
    return [places[0], places.at(-1)].map((at, j) => {
      const open = () => game.free ? game.free(places) : at;
      return { places, id: 'shore-' + i + '-' + j, ...at, title, verb: 'Κάθισε', reach: 1.2, when: () => !!open(), do() {
        const edge = open(); if (!edge) return;
        const walking = () => !!(game.input?.ahead || game.input?.right);
        let ready = !walking();   /* let go of the step that brought him here */
        const lost = () => { h.freeze(false); h.act(null); };
        function rise() { game.board(null); lost(); h.place(edge.x, end - .5, 0, deck); }
        h.act('seat', Infinity); h.freeze('calm');
        game.board({ spot: { id: 'up', ...edge, title, verb: 'Σήκω', do: rise }, lost, reads: true,
          tick() { if (!walking()) ready = true; else if (ready) { rise(); return null; } return edge; } });
      } };
    });
  });
}

/** A boat and its painter, or all the tackle, in one draw. Keep the colours of the resting pose. Only the positions change. */
function moving(scene, material, at) {
  const pos = [], uv = [], colours = [], v = new THREE.Vector3(), g = new THREE.BufferGeometry(), mesh = new THREE.Mesh(g, material);
  function piece(s, tint = '#ffffff', painted = false) {
    const start = pos.length / 3, c = new THREE.Color(tint);
    pos.push(...s.pos); uv.push(...(painted ? s : wear(s, at.white)).uv);
    for (let i = 0; i < s.pos.length; i += 3) {
      const [a, b, d] = bake(s.nor.slice(i, i + 3), [0, 2]);
      colours.push(a * c.r, b * c.g, d * c.b);
    }
    return m => {
      const a = g.attributes.position;
      for (let i = 0; i < s.pos.length; i += 3) { v.fromArray(s.pos, i).applyMatrix4(m); a.setXYZ(start + i / 3, v.x, v.y, v.z); }
      a.needsUpdate = true;
    };
  }
  function finish(name, x, z, r) {
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 1, z), r); mesh.name = name; scene.add(mesh); return mesh;
  }
  return { piece, finish };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function cord(piece, w, tint) {
  const set = piece(block(-w, w, 0, 1, -w, w, { skip: 'yY' }), tint), up = V(0, 1, 0), d = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), size = V();
  return (a, b) => { d.subVectors(b, a); size.set(1, d.length(), 1); set(m.compose(a, q.setFromUnitVectors(up, d.normalize()), size)); };
}
function moor(boat, x, z, yaw, post, scene, material, at) {
  const { piece, finish } = moving(scene, material, at), parts = boat.filter(p => p.m).map(p => piece(p.s, p.tint, p.m === 'sheet'));
  const line = cord(piece, .029, '#e3b57d'), pin = V(post, 1.53, z), tie = V(), side = Math.sign(post - x), mesh = finish('moored boat', x, z, 3.2);
  let frame = -1;
  return (time, close) => {
    mesh.visible = close(x, z, 115);
    /* Even across the bay a change from a tilted hull to a level one moves its whole rim. */
    const near = close(x, z, 35), step = Math.floor(time * 16);
    if (!mesh.visible || frame === step) return;
    frame = step;
    /* The painter is the last eight triangles. Beyond the shore a rope is thinner than a dot. */
    mesh.geometry.setDrawRange(0, mesh.geometry.attributes.position.count - (near ? 0 : 24));
    const t = frame / 16, m = pose(x, -.12 + .045 * Math.sin(t * 2 + x), z, yaw, 1, .06 * Math.sin(t * 1.5), .035 * Math.cos(t * 2));
    for (const put of parts) put(m);
    line(pin, tie.set(0, .59, side * .86).applyMatrix4(m));
  };
}

/* First the dip, then the pull that bows the cane. It straightens as the weight flies over his shoulder. */
export function bite(time) {
  const t = time % 10, ramp = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  return { dip: ramp(6.7, 7.1) - ramp(7.5, 7.9), bend: ramp(6.97, 7.48) - ramp(7.48, 7.89), lift: ramp(7.32, 7.86) - ramp(8.35, 9.5), fly: ramp(7.54, 8.86) };
}
function tackle(scene, material, at, fish, heap) {
  const { piece, finish } = moving(scene, material, at), pole = Array.from({ length: 6 }, (_, j) => cord(piece, .039 - .004 * j, j === 0 ? TAR : j === 5 ? RED : '#d38939'));
  const thread = cord(piece, .011, IRON), float = piece(loft([[-.14, .04], [0, .105], [.14, .07]], 6), RED), cap = piece(loft([[.14, .072], [.23, .043]], 6), WHITE), catchIt = piece(fish, WHITE, true);
  const a = V(), b = V(), bob = V(), hand = V(), mesh = finish('rod and catch', heap[0], heap[2] + 4, 6);
  let frame = -1;
  return { mesh, cast(grip, time) {
    if (frame === Math.floor(time * 20)) return;
    frame = Math.floor(time * 20);
    const { dip, bend, lift, fly } = bite(time);
    grip.getWorldPosition(hand); a.copy(hand).addScaledVector(b.set(.39, .38, .84), -.19);
    pole.forEach((draw, i) => {
      const angle = .38 + .86 * lift + bend * (.6 - i * .38), d = .66 * Math.cos(angle);
      b.set(a.x + .46 * d, a.y + .66 * Math.sin(angle), a.z + .89 * d);
      draw(a, b); a.copy(b);
    });
    bob.set(heap[0] + 2.45, .05 + .049 * Math.sin(time * 3.2) - dip * .42 + lift * 1.4, heap[2] + 6.8 - lift * 3);
    thread(a, bob);
    const m = pose(bob.x, bob.y, bob.z, 0, 1, .2 * Math.sin(time * 3)); float(m); cap(m);
    const u = 1 - fly;
    catchIt(pose(heap[0] + u * 2.45, heap[1] * fly + 13.4 * u * fly - .45 * u, heap[2] + u * 6.8, 1.12 + fly * 5, 1.26, -.62, 1.4 - fly * 7.7));
  } };
}

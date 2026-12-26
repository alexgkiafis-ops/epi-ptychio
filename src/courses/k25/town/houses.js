/* Each roof is the next street's pavement. The stepped tops under the tiles are small enough to slide down,
   and point away from the ridge. A shop is cut out of its house, with four metres clear behind the lintel. */
import { BLUE, RED, INK, MILK, flight, quad, face, paving } from './kit.js';
import { HOUSES, local, roof } from './plan.js';

export function house(root, h) {
  const { w, y, d, top, tile, eave, shop, wash } = h, t = root.street(h), a = w / 2;
  const wall = (x, z, width, deep, y0, y1) => {
    t.rect(x, y0, z, width, y1 - y0, deep, wash, 'wall', true);
    t.solid(x, y0, z, width, y1 - y0, deep, { house: h.id });
  };
  if (shop) {
    wall(0, -d / 2 - 2, w, d - 4, y, eave);
    for (const s of [-1, 1]) wall(s * (a + 1.75) / 2, -2, a - 1.75, 4, y, eave);
    wall(0, -2, 3.5, 4, y + 3.2, eave);
  } else wall(0, -d / 2, w, d, y, eave);
  if (!tile) {
    t.rect(0, top - .21, -d / 2, w + .16, .22, d + .16, '#ebcc9d', 'flag');
    if (h.stair) {
      const f = t.turn(h.stair * (a + .84), y, 1);
      flight(f, 1.64, d - 1, top - y);
      /* A real landing, long enough to finish the stride and turn onto the roof. */
      f.rect(0, 0, -d, 1.64, top - y, 2, '#d6aa7c', 'stone', false, 0, 'y');
      f.solid(0, 0, -d, 1.64, top - y, 2);
    }
  } else {
    for (const s of [-1, 1]) {
      const u = s * (a + .22), b = s > 0 ? 0 : -d;
      t.put(quad([-u, eave, b], [u, eave, b], [u, top, -d / 2], [-u, top, -d / 2], [0, 0, w / 3, 1.3]), ['#fff2e4','#dfbfbd','#ffc685','#e6bb99'][h.i % 4], 'tile');
      t.put(quad([s * a, eave, b], [s * a, eave, -d - b], [s * a, top, -d / 2], [s * a, top, -d / 2]), wash, 'wall');
    }
    for (let i = 0; i < 20; i++) {
      const v = -d * (i + .5) / 20;
      t.solid(0, eave - .02, v, w, roof(h, v) - eave + .02, d / 20, { house: h.id });
    }
    const f = t.turn(-a - .78, y, .5);
    flight(f, 1.5, d - .9, eave - y);
    f.rect(0, 0, .2 - d, 1.5, eave - y, 1.4, '#d6aa7c', 'stone', false, 0, 'y');
    f.solid(0, 0, .2 - d, 1.5, eave - y, 1.4);
  }
}

export function slide(x, z) {
  for (const h of HOUSES) if (h.tile && Math.abs(x - h.x) < h.w / 2 + .26) {
    const [, v] = local(h, x, z);
    if (v > -h.d - .26 && v < .26) return [0, v > -h.d / 2 ? 1 : -1];
  }
}

export function tower(t) {
  t.rect(0, 24.3, -28, 13.8, 29.7, 12.4, '#fff3d3', 'wall', true);
  t.solid(0, 24.3, -28, 13.8, 29.7, 12.4);
  t.rect(0, 36, -28, 15.6, 1, 14, '#9c5950', 'stone');
  t.rect(0, 54, -28, 16, 1.2, 14, '#9c5950', 'stone');
  for (const a of [-5, 5]) for (const b of [-5, 5]) t.rect(a, 55.2, -28 + b, 2, 6, 2, '#fff3d3', 'wall', true);
  t.round(0, 56, -28, [[0, 2.4], [4.8, .9]], 8, '#d6a049');
  t.turn(0, 61, -28, Math.PI / 4).round(0, 0, 0, [[0, 10.6], [10, .1]], 4, '#ad4330', true);
}

/** Three runs of boards. The first turns on the roof of the Clock house. */
export function scaffold(t) {
  const decks = [[14, 24.3], [24.3, 30.65], [30.65, 37]];
  for (const [i, [y, high]] of decks.entries()) {
    const s = i === 1 ? -1 : 1, z = i === 1 ? -16.9 : -19.65;
    flight(t.turn(-7.6 * s, y, z, -s * Math.PI / 2), 2, 15.2, high - y, { open: true, wood: true });
    t.rect(s * 8.88, high - .28, -18.3, 2.56, .28, 5.6, '#d89857', 'plank');
    t.solid(s * 8.88, high - .28, -18.3, 2.56, .28, 5.6, { surface: 'wood' });
  }
  t.rect(-1.28, 36.72, -17.4, 17.76, .28, 2.6, '#c99658', 'plank');
  t.solid(-1.28, 36.72, -17.4, 17.76, .28, 2.6, { surface: 'wood' });
  for (const x of [-10, -5, 0, 5, 10]) for (const z of [-20.85, -18.48, -15.75]) {
    t.rect(x, 14, z, .24, 23, .24, '#8a512c', 'plank'); t.solid(x, 14, z, .24, 23, .24);
  }
}

/** In these streets every family has a colour. The shutters go upstairs too, and the upstairs neighbour
    uses the same paint on the wood of the roof. Most of the ironwork is a picture, with air between the bars. */
export function dressHouse(root, h, fires) {
  const { w, y, d, top, tile, eave, shop, i, stair } = h, t = root.street(h), a = w / 2;
  const tone = (i + Math.floor(i / 7)) % 5, deep = [BLUE, RED, '#227e73', '#814637', '#42577e'][tone], levels = Math.max(1, Math.round((eave - y) / 2.93)), dh = (eave - y) / levels;
  const band = (Y, wide, color) => t.rect(0, Y, -d / 2, w + .044, wide, d + .044, color, 'plain', false, h.crown && Y > y ? 0 : 68, 'yY');
  if (!shop) band(y, .52, '#a4765b');
  band(eave - .36, .27, deep);
  if (!tile && h.row !== undefined) {
    t.rect(0, top, -.14, w, .46, .32, '#ffdc9e', 'wall', false, 76);
    t.solid(0, top, -.14, w, .46, .32, { cam: 'foot' });
    t.rect(0, top + .42, -.14, w + .08, .08, .39, deep, 'plain', false, 60, 'y');
  }
  for (const [j, [x, z, width]] of [[0, 0, w], [a, -d / 2, d], [0, -d, w], [-a, -d / 2, d]].entries()) {
    if (h.row !== undefined && j === 2) continue;
    const front = !j, end = j % 2, f = t.turn(x, y, z, j * Math.PI / 2, end ? 43 : 78);
    const n = end || stair || h.crown && j === 2 ? 2 : 3, door = h.garden && y === 3 ? j === 2 : front && !shop;
    const posts = !end && !(shop && front);
    if (posts && !stair) for (const s of [-1, 1]) f.put(face((width / 2 - .18) * s, .05, .033, .33, eave - y - .4), '#fbe4bc', 'wall');
    if (front && shop) {
      for (const s of [-1, 1]) {
        f.rect(s * 1.86, 0, .035, .22, 3.2, .22, deep, 'plain', false, 72, 'yzY');
        if (shop !== 'gear' && shop !== 'weights' && !(shop === 'oven' && s < 0)) f.pic('win' + tone + (s === 1 ? '2' : '1'), s * 3.04, .85, .045, 1.86, 1.67);
      }
      f.rect(0, 3.12, .09, 4.12, .25, .3, deep, 'plain', false, 72, 'z');
      f.put(face(0, .04, -3.985, 3.5, 3.15), '#8e5446', 'plank');
      continue;
    }
    for (let l = 0; l < levels; l++) for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) * (width - .5) / n, bottom = dh * l;
      if (door && !l && k === (n === 2 ? i % 2 : 1)) {
        f.pic('door', u, 0, .047, 1.44, 2.38, deep, 74, 'pics');
        if (!stair) {
          f.rect(u, 2.34, .1, 1.77, .16, .32, MILK, 'wall', false, 48, 'z');
          f.rect(u, 0, .12, 1.77, .14, .52, '#dfc7a6', 'stone', false, 32, 'yz');
        }
      } else {
        const balcony = front && l === 1 && k === (i % n) && !stair;
        if (balcony) {
          f.pic('tall', u, bottom, .05, 1.12, 2.18, '#fff3d4', 55, 'pics');
          f.rect(u, bottom - .15, .55, 2.32, .16, 1.15, MILK, 'wall', false, 55, 'z');
          f.solid(u, bottom - .15, .55, 2.32, .16, 1.15, { veil: true });
          f.pic('rail', u, bottom, 1.12, 2.3, .92, INK, 45, 'cut');
          for (const s of [-1, 1]) f.turn(u + s * 1.12, bottom, .56, s * Math.PI / 2).pic('rail', 0, 0, 0, 1.13, .92, INK, 40, 'cut');
          if (i % 3) f.pic('bloom', u + .32, bottom - .39, 1.16, 1.68, 1.02, '#fff', 34, 'cut');
        } else if (i % 6 === 3 && !end && k === 0 && !l) {
          for (const s of [-1, 1]) f.pic('shutter', u + s * .32, .86, .045, .65, 1.52, deep, 60, 'pics');
        } else if (!end || h.row === undefined || l > 0) f.pic('win' + tone + ((i + j + k * 3 + l) % 4 === 1 ? 1 : 0), u, bottom + (dh - 1.61) * .63, .045, 2.1, 1.61, '#fff', h.crown && front && l === levels - 1 ? 117 : undefined);
      }
    }
  }
  if (i % 4 !== 2 || shop) {
    const x = (i % 2 ? -1 : 1) * (a - .98), v = -d * (tile ? .54 : .72), base = top - (tile ? .36 : 0), high = top + 1 + .27 * (i % 4);
    t.rect(x, base, v, .54, high - base, .5, '#d58a70', 'brick', false, 80, 'y');
    t.rect(x, high, v, .74, .17, .7, '#6d4040', 'plain', false, 75, 'y');
    t.solid(x, base, v, .61, high - base + .17, .57, { cam: 'foot' });
    if (h.id === 'oven' || h.id === 'post' || i % 7 === 0) fires.push(t.xyz(x, high + .17, v));
  }
  if (tile) {
    t.rect(0, top - .08, -d / 2, w + .5, .15, .21, '#d67743', 'plain', false, 64, 'y');
    for (const s of [-1, 1]) t.rect(0, eave - .16, s > 0 ? 0 : -d, w + .44, .17, .18, INK, 'plain', false, 80, 'y');
  } else if (!stair && i % 3 === 1) t.put(paving(-2, .6, -4.5, -2.6, top + .03, 1), '#f6bc83', 'flag', false, 35);
}

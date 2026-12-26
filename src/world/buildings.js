/* The four sides of the yard, built from the measurements in layout.js.
   Three storeys on the north, west and south, with white pillars and bands and walls that alternate cream and peach
   like a chessboard. The east wing is one storey lower and stands on the arcade. */
import { block } from '../engine/shapes.js';
import { BEAM, CANOPY, DOORS, EAST, LEDGE, NORTH, PASSAGE, PAVEMENT, PILLARS, PILLAR_DEPTH, ROOF, ROOF_EAST, SOUTH, STOA, STOA_PILLARS, WEST, door } from './layout.js';
import { C, far, mix } from './palette.js';
import { board, lump, pierced, quad, rect, site, TILE } from './mason.js';
import { part } from './skins.js';

/** White bands: the deep one over the ground floor, a thin one, and the parapet. OUT: how far they stick out. */
export const BANDS = [[2.9, 3.75], [6.22, 6.55], [9.15, ROOF]], OUT = LEDGE, RECESS = .14, SUNK = .02;
const FLOORS = [0, 3.3, 6.4, ROOF], WINDOW = [null, [4.26, 5.71], [7.12, 8.57]];
/** Where the yard ends in the east: the far side of the next court. */
export const FAR_EAST = 50;

const tone = n => n % 2 ? C.peach : C.cream;
const clamp = v => Math.max(0, Math.min(1, v));
/** Under a roof the shade is deeper. */
const deep = c => mix(c, '#4a3c66', .2);
const SHADOW = OUT / 1.05, SIDE = PILLAR_DEPTH * .45 / 1.05; /* what a band and a pillar throw on a wall that faces the sun */

/* ---------- Parts ---------- */

/** A thin rail on posts along the top of a wall. */
function railing(k, w, u0, u1, y, hue = c => c) {
  const n = Math.max(1, Math.round((u1 - u0) / 2.4));
  k.add(block(u0 + .04, u1 - .04, y + .5, y + .58, -.04, .04, { skip: 'xX' }), k.plain, { at: w.at, tint: hue(C.iron, (u0 + u1) / 2), line: true });
  for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; k.add(rect(u - .045, u + .045, y, y + .5), k.plain, { at: w.at, tint: hue(C.iron, u) }); }
  k.add(rect(u0, u1, y + .22, y + .28, .012), k.plain, { at: w.at, tint: hue(C.iron, (u0 + u1) / 2) });
}

/** What every tall side has: pillars, upper floors with their windows, white bands and the railing.
    pillars: [[a, b]…] along the wall, in order. hue(colour, u): for walls that run off into the haze.
    Returns the bays between the pillars: { u0, u1 } is the wall behind, { a, b } the stretch you see, n its number. */
function rise(k, w, u0, u1, pillars, { first = 0, floors = [1, 2], from = 0, sunny = false, hue = c => c, bands = BANDS } = {}) {
  const { add, wall, pics, at } = k, M = w.at, edges = [u0, ...pillars.map(([a, b]) => (a + b) / 2), u1], bays = [];
  for (const [a, b] of pillars) add(lump(a, b, from, ROOF, 0, PILLAR_DEPTH, 'yY'), wall, { at: M, tint: hue(C.white, a) });
  for (let i = 0; i + 1 < edges.length; i++) {
    const a = i ? pillars[i - 1][1] : u0, b = i < pillars.length ? pillars[i][0] : u1, open = b - a, mid = (a + b) / 2;
    const bay = { u0: edges[i], u1: edges[i + 1], a, b, n: first + bays.length, open };
    if (open > .5) bays.push(bay);
    for (const f of floors) {
      add(rect(bay.u0, bay.u1, Math.max(from, FLOORS[f]), FLOORS[f + 1]), wall, { at: M, tint: hue(tone(bay.n + f), mid) });
      const n = open > 6.4 ? 2 : open > 3 ? 1 : 0, [y0, y1] = WINDOW[f];
      for (let j = 0; j < n; j++) {
        const c = a + open * (j + .5) / n;
        add(rect(c - 1.3, c + 1.3, y0, y1, .03, at[(bay.n * 2 + f + j) % 3 ? 'window' : 'window2']), pics, { at: M, tint: hue('#ffffff', c) });
        add(lump(c - 1.42, c + 1.42, y0 - .1, y0, 0, .1), wall, { at: M, tint: hue(C.white, c) });
      }
      if (sunny && i && open > .5) add(rect(a, a + SIDE, Math.max(from, FLOORS[f]), FLOORS[f + 1], .009), wall, { at: M, tint: hue(tone(bay.n + f), mid), light: 'shade' });
    }
    for (const [y0, y1] of bands) {
      const inset = w.face === 'E' ? OUT : 0; /* the two long walls already carry the band round the corners */
      add(lump(Math.max(bay.u0, u0 + inset), Math.min(bay.u1, u1 - inset), y0, y1, 0, OUT, 'xX'), wall, { at: M, tint: hue(C.white, mid) });
      if (sunny) add(rect(bay.u0, bay.u1, y0 - SHADOW, y0, .018), wall, { at: M, tint: hue(tone(bay.n + BANDS.findIndex(q => q[0] === y0)), mid), light: 'shade' });
    }
  }
  railing(k, w, u0, u1, ROOF, hue);
  return bays;
}

const SKIN = { double: 'door2', single: 'door1', glass: 'entrance' };
/** Name of the picture a door wears. */
export const skinOf = d => SKIN[d.kind] ?? (d.w > 1.5 ? 'gate2' : 'gate1');

/** A door set back into its wall, and its plate on the band above. Returns the hole it needs: { u0, u1, top }. */
function doorway(k, w, d, { y0 = 0, plate = [3.1, OUT], tint = '#ffffff' } = {}) {
  const { add, wall, pics, at } = k, M = w.at, c = w.u('NS'.includes(d.face) ? d.x : d.z), u0 = c - d.w / 2, u1 = c + d.w / 2, R = RECESS, h = d.h;
  /* foot: a little way into the floor. If it stopped at the surface, a hairline could open along it. */
  const uv = [0, 0, R / TILE, h / TILE], foot = y0 - SUNK;
  if (!d.open) {
    add(quad([u0, foot, 0], [u0, foot, -R], [u0, h, -R], [u0, h, 0], uv), wall, { at: M, tint: C.green });
    add(quad([u1, foot, -R], [u1, foot, 0], [u1, h, 0], [u1, h, -R], uv), wall, { at: M, tint: C.green });
    add(quad([u0, h, 0], [u0, h, -R], [u1, h, -R], [u1, h, 0], uv), wall, { at: M, tint: C.greenDark });
    add(rect(u0, u1, foot, h, -R, at[skinOf(d)]), pics, { at: M, tint });
  }
  if (plate && at['plate:' + d.id]) {
    const [y, out] = plate, pw = d.id === 'office' ? 2.36 : d.open ? 1.3 : 1.1, ph = d.open ? .56 : .46;
    add(board(c - pw / 2, c + pw / 2, y, y + ph, out, out + .05, at['plate:' + d.id]), pics, { at: M, line: true, light: d.open ? 'none' : 'auto' });
  }
  return { u0, u1, top: h, door: d };
}

/** A ribbon of small panes high on the wall, wherever there is room for it between a and b. */
function ribbon(k, w, a, b, holes, y0, y1, lit = false) {
  const stops = [...holes].sort((p, q) => p.u0 - q.u0), uv = k.at[lit ? 'stripLit' : 'strip'];
  let from = a + .3;
  for (const h of [...stops, { u0: b, u1: b }]) {
    const len = h.u0 - .3 - from, n = Math.round(len / 1.05), pw = len / n;
    for (let i = 0; len > 1.1 && i < n; i += 3) {
      const m = Math.min(3, n - i);
      k.add(rect(from + i * pw, from + (i + m) * pw, y0, y1, .02, part(uv, 0, (m * 70 / 3 + 2) / 72)), k.pics, { at: w.at, light: lit ? 'none' : 'auto' });
    }
    from = h.u1 + .3;
  }
}

/** A sheet of paper taped to the wall beside a door. */
const notice = (k, w, u, y = 1.32) => k.add(rect(u, u + .3, y, y + .42, .012), k.wall, { at: w.at, tint: '#fffdf2' });

/* ---------- The sides ---------- */

function north(k) {
  const w = site('S', NORTH), pil = PILLARS.filter(p => p.side === 'N').map(p => [p.a, p.b]), doors = DOORS.filter(d => d.face === 'S' && d.z === NORTH);
  for (const bay of rise(k, w, WEST, EAST, pil, { sunny: true })) {
    const mine = doors.filter(d => d.x > bay.a && d.x < bay.b), holes = mine.map(d => doorway(k, w, d, { y0: PAVEMENT })), lit = mine.some(d => d.open);
    k.add(pierced(bay.u0, bay.u1, 0, FLOORS[1], holes), k.wall, { at: w.at, tint: tone(bay.n) });
    k.add(rect(bay.a, bay.a + SIDE, 0, FLOORS[1], .009), k.wall, { at: w.at, tint: tone(bay.n), light: 'shade' });
    ribbon(k, w, bay.a, bay.b, holes, 1.85, 2.5, lit);
    for (const h of holes) if (!h.door.open) notice(k, w, h.u1 + .22);
  }
  /* Above the east wing the top floor runs on into the haze. */
  const hue = (c, u) => far(c, clamp((u - EAST) / 40) * .5);
  rise(k, w, EAST, FAR_EAST, [[23, 23.7], [31.6, 32.3], [40.2, 40.9]], { first: 4, floors: [2], from: ROOF_EAST - .2, sunny: true, hue, bands: BANDS.slice(1) });
}

function south(k) {
  const w = site('N', SOUTH), pil = [...PILLARS.filter(p => p.side === 'S').map(p => [p.a, p.b]), [16.6, 17.3], [25.2, 25.9], [33.8, 34.5], [42.4, 43.1]].map(p => w.span(...p)).sort((a, b) => a[0] - b[0]);
  /* More doors further east, for courses nobody has asked about yet. */
  const doors = [...DOORS.filter(d => d.face === 'N' && d.z === SOUTH), ...[[21.4, 'double'], [29.8, 'double'], [38.2, 'single'], [46.4, 'double']].map(([x, kind]) => ({ x, kind, face: 'N', w: kind === 'single' ? 1 : 1.8, h: 2.4 }))];
  const hue = (c, u) => far(c, clamp((-u - EAST) / 40) * .5);
  for (const bay of rise(k, w, -FAR_EAST, -WEST, pil, { hue })) {
    const mid = (bay.a + bay.b) / 2, mine = doors.filter(d => -d.x > bay.a && -d.x < bay.b), holes = mine.map(d => doorway(k, w, d, { tint: hue('#ffffff', mid) }));
    k.add(pierced(bay.u0, bay.u1, 0, FLOORS[1], holes), k.wall, { at: w.at, tint: hue(tone(bay.n), mid) });
    if (mid < 1) { ribbon(k, w, bay.a, bay.b, holes, 2.2, 2.75); continue; }
    /* West of the notice boards the ground floor is offices behind iron. */
    let from = bay.a + .35;
    for (const h of [...holes, { u0: bay.b, u1: bay.b }]) {
      const len = h.u0 - .35 - from, c = from + len / 2;
      if (len > 2.9) k.add(rect(c - 1.3, c + 1.3, .95, 2.4, .03, k.at.grille), k.pics, { at: w.at });
      else if (len > 1.3) k.add(rect(c - .65, c + .65, .95, 2.4, .03, part(k.at.grille, 0, .5)), k.pics, { at: w.at });
      from = h.u1 + .35;
    }
  }
}

function west(k) {
  const w = site('E', WEST), pil = PILLARS.filter(p => p.side === 'W').map(p => w.span(p.a, p.b)).sort((a, b) => a[0] - b[0]);
  const doors = DOORS.filter(d => d.face === 'E' && d.x === WEST), [p0, p1] = w.span(PASSAGE.z0, PASSAGE.z1);
  for (const bay of rise(k, w, -SOUTH, -NORTH, pil)) {
    const mine = doors.filter(d => -d.z > bay.a && -d.z < bay.b), under = p0 > bay.a && p1 < bay.b;
    const holes = mine.map(d => doorway(k, w, d, { plate: [3.1, under ? CANOPY.out : OUT] }));
    if (under) {
      /* The entrance and the passage share one deep canopy. */
      holes.push({ u0: p0, u1: p1, top: PASSAGE.top });
      k.add(lump(...w.span(CANOPY.z0, CANOPY.z1), CANOPY.y0, CANOPY.y1, OUT, CANOPY.out), k.wall, { at: w.at, tint: C.white });
    }
    k.add(pierced(bay.u0, bay.u1, 0, FLOORS[1], holes), k.wall, { at: w.at, tint: tone(bay.n) });
    let from = bay.a + .35;
    for (const h of [...holes.sort((p, q) => p.u0 - q.u0), { u0: bay.b, u1: bay.b }]) {
      const len = h.u0 - .35 - from, c = from + len / 2;
      if (!under && len > 2.9) k.add(rect(c - 1.3, c + 1.3, .95, 2.4, .03, k.at.grille), k.pics, { at: w.at });
      from = h.u1 + .35;
    }
    for (const h of holes) if (h.door && h.door.kind === 'single' && h.door.z < 1) notice(k, w, h.u1 + .2);
  }
  /* Inside the passage: plain wall on the north, the painting on the south, and a low ceiling. */
  const x0 = PASSAGE.x0, shade = deep(C.cream);
  k.add(rect(x0, WEST, 0, PASSAGE.top), k.wall, { at: site('S', PASSAGE.z0).at, tint: shade, light: 'shade' });
  const paint = { at: site('N', PASSAGE.z1).at, tint: '#bdb5d2', light: 'none' }, half = (-WEST - x0) / 2;
  k.add(rect(-WEST, half, 0, PASSAGE.top, 0, k.at.mural1), k.pics, paint); k.add(rect(half, -x0, 0, PASSAGE.top, 0, k.at.mural2), k.pics, paint);
  const lid = PASSAGE.top - .012, out = WEST + .05;
  k.add(quad([x0, lid, PASSAGE.z0], [out, lid, PASSAGE.z0], [out, lid, PASSAGE.z1], [x0, lid, PASSAGE.z1], [0, 0, 3, 1.5]), k.wall, { tint: deep(C.white), light: 'shade' });
}

function east(k) {
  const { add, wall, pics, at } = k, w = site('W', EAST), z1 = STOA.z1, top = STOA.top, d = door('k16');
  const band = [[top, 4], [5.95, ROOF_EAST]], drop = OUT / .45, shade = deep(C.cream), pale = mix(C.cream, C.white, .55);
  /* open: [a, b] along the wall, where the arcade is underneath and its ceiling is the underside of the band.
     round: how much further the bands run at u0, to meet the ones round the corner. */
  const upper = (s, u0, u1, n, light, open = [u0, u1], round = 0) => {
    add(rect(u0, u1, top, ROOF_EAST), wall, { at: s.at, tint: pale, light });
    add(lump(u0 - round, u1, band[1][0], band[1][1], 0, OUT), wall, { at: s.at, tint: C.white, light });
    add(lump(open[0] - round, open[1], band[0][0], band[0][1], 0, OUT, 'y'), wall, { at: s.at, tint: C.white, light });
    if (open[0] > u0) add(lump(u0, open[0], band[0][0], band[0][1], 0, OUT, 'y'), wall, { at: s.at, tint: C.white, light });
    for (let i = 0; i < n; i++) {
      const c = u0 + (u1 - u0) * (i + .5) / n;
      add(rect(c - 1.65, c + 1.65, 4.4, 5.65, .03, at.window3), pics, { at: s.at, light });
      add(lump(c - 1.75, c + 1.75, 4.3, 4.4, 0, .1), wall, { at: s.at, tint: C.white, light });
    }
    railing(k, s, u0, u1, ROOF_EAST);
  };

  /* The wall you see from the yard. The sun only grazes it, so what sticks out throws long shadows. */
  add(pierced(NORTH, STOA.z0, 0, top, [doorway(k, w, d, { plate: [3.3, OUT] })]), wall, { at: w.at, tint: pale });
  add(rect(-9.5, -6.35, 1.05, 2.3, .03, at.slats), pics, { at: w.at });
  add(lump(-6.2, -6.05, 0, top, 0, .1), wall, { at: w.at, tint: C.white });
  upper(w, NORTH, z1, 4, undefined, [STOA.z0, z1]);
  add(rect(NORTH, STOA.z0, top - drop, top, .009), wall, { at: w.at, tint: pale, light: 'shade' });
  add(rect(NORTH, z1, 5.95 - drop, 5.95, .009), wall, { at: w.at, tint: pale, light: 'shade' });
  notice(k, w, -9.9);

  /* The wing over the arcade, from the next court, and its far end. */
  upper(site('S', z1), EAST, 40, 5, undefined, undefined, OUT);
  upper(site('E', 40), -z1, -STOA.z0, 1, 'shade');

  /* Under it: the arcade. Ceiling with a beam at every pillar, and the wall of the offices along the north. */
  const back = site('S', STOA.z0);
  add(quad([EAST - OUT, top, STOA.z0], [40 + OUT, top, STOA.z0], [40 + OUT, top, z1 + OUT], [EAST - OUT, top, z1 + OUT], [0, 0, 10, 2.2]), wall, { tint: deep(C.white), light: 'shade' });
  /* A little way past the corner, or a hairline of sky opens where the two walls meet. */
  add(rect(EAST - .012, 40, 0, top), wall, { at: back.at, tint: shade, light: 'shade' });
  for (const [x, z] of STOA_PILLARS) {
    add(block(x - .35, x + .35, 0, top, z - .35, z + .35, { size: TILE, skip: 'yY' }), wall, { tint: C.white });
    add(block(x - .22, x + .22, top - BEAM, top, STOA.z0, z - .35, { size: TILE, skip: 'Yz' }), wall, { tint: deep(C.white), light: 'shade' });
  }
  for (const x of [18.2, 26.4, 35.2]) add(rect(x, x + 3.15, 1.15, 2.4, .03, at.slats), pics, { at: back.at, tint: '#d9d2e6', light: 'shade' });
  add(rect(22.9, 24.7, 0, 2.4, .02, at.door2), pics, { at: back.at, tint: '#d9d2e6', light: 'shade' });
  add(rect(31.4, 33.2, 0, 2.4, .02, at.door2), pics, { at: back.at, tint: '#d9d2e6', light: 'shade' });
}

/** Adds the buildings to the batch. k: { add, wall, pics, plain, at } (see yard.js). */
export function addBuildings(k) {
  north(k); south(k); west(k); east(k);
}

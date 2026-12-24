/* The measures of the cape of the tower (docs/places/tower.md, 2), without a picture: room.js builds from them and test/tower-land.test.js checks them.
   Heights: sea −46 (the cape is as high as the plateau), yard 2, first landing 7.6, landing of the office 13, top 20. Angles in degrees round the
   tower: 0 east, 90 south, 180 west.
     FLIGHTS         the three flights of the stairs: from angle a0 to a1, n steps of RISE up from y0. Between them the two landings
     stairY(deg)     how high one stands on the stairs at this angle, 20 (their foot) to 560 (where they come out at the top)
     NECK  PIER      the road from the gate, and the little harbour at the foot of the rock
     CLIFF           the stairs cut into the south side of the rock: three runs to and fro, each in its own strip of z, with a landing at every turn, then the quay
     cliffY(x, z)    how high one stands there, undefined beside them. The slope of a run is one slope for the feet, its steps are only seen */
export const YARD = 2, SEA = -46, TOP = 20, OFFICE = 13, REST = 7.6, R0 = 6, R1 = 8.5, RISE = .2;
export const NECK = { x0: 24.6, x1: 70, z: 3.6, y0: YARD, y1: 6 }, PIER = { x0: 8.6, x1: 11.4, z0: 21.2, z1: 27.4, y: -45.5 };
export const FLIGHTS = [{ a0: 20, a1: 172, y0: YARD, n: 28 }, { a0: 188, a1: 330, y0: REST, n: 27 }, { a0: 390, a1: 560, y0: OFFICE, n: 35 }];
/** z: where the four strips begin and end. x0, x1: its two ends. in, out: the landings there are so wide. */
export const CLIFF = { x0: -7.4, x1: 20.4, land: 2.2, z: [12.6, 14.7, 16.8, 18.9, 21.2], y: [YARD, -13.8, -29.7, PIER.y] };
export function cliffY(x, z) {
  const { x0, x1, land, z: Z, y } = CLIFF;
  if (x >= PIER.x0 && x <= PIER.x1 && z >= Z[3] && z <= PIER.z1) return PIER.y;
  if (x < x0 || x > x1 || z < Z[0] || z > Z[4]) return undefined;
  if (z >= Z[3]) return x <= PIER.x1 ? PIER.y : undefined;
  const run = z < Z[1] ? 0 : z < Z[2] ? 1 : 2, west = run % 2 === 0, a = west ? x1 - land : x0 + land, b = west ? x0 + land : x1 - land;
  return y[run] + (y[run + 1] - y[run]) * Math.max(0, Math.min(1, (x - a) / (b - a)));
}
/** How high the neck is at x: it climbs four metres to the gate, in forty low slabs. */
export const neckY = x => x <= NECK.x0 ? YARD : x >= NECK.x1 ? NECK.y1 : YARD + Math.min(40, Math.floor((x - NECK.x0) / (NECK.x1 - NECK.x0) * 40) + 1) / 10;
export function stairY(deg) {
  for (const f of FLIGHTS) { if (deg < f.a0) return f.y0; if (deg <= f.a1) return f.y0 + RISE * Math.min(f.n, Math.floor((deg - f.a0) / ((f.a1 - f.a0) / f.n) + 1e-9) + 1); }
  return TOP;
}

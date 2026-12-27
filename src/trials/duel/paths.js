/* The same two rows and curves on the floor and in the strip. One unit is a column.
   The light uses the full curve. The paint stops short of the centres so the tips meet the rings. */
export const column = (n, i) => (i - 1) % (n / 2) - (n / 2 - 1) / 2;
export const depth = (n, i) => i <= n / 2 ? -.3 : .3;
export function path(n, a, t, travel = false) {
  const x = column(n, a.from), z = depth(n, a.from), dx = column(n, a.to) - x, dz = depth(n, a.to) - z;
  const h = travel ? Math.sin(Math.PI * t) : 1;
  if (a.from === a.to) {
    const d = z < 0 ? 1 : -1, u = (t - .5) * 4.65;
    return [x + d * (.275 + .19 * Math.cos(u)) * h, z + .16 * Math.sin(u) * h];
  }
  const arc = Math.abs(dx) > 1, pair = z > 0 && a.from === n / 2 + 2 || z < 0 && n === 6 && a.from + a.to === 5;
  const offset = pair ? (a.c === 'b' || z < 0 && dx < 0 ? -.088 : .088) * h : 0;
  if (arc) return [x + dx * (travel ? t : .08 + .84 * t), z + Math.sign(z) * (z > 0 ? .19 + .065 * Math.abs(dx) : .45) * Math.sin(Math.PI * (travel ? t : .08 + .84 * t))];
  const u = travel ? t : dz ? .33 + .34 * t : .2 + .6 * t;
  return [x + dx * u, z + dz * u + offset];
}

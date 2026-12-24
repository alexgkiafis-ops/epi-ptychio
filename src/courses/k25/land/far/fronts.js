/* The village as the other regions see it (country.js, mesh «village»): what makes a white box a house. Blue shutters and doors on the two sides that one
   can see from elsewhere, north (the plain) and west (the bay), a parapet of shade under the roof, and the domes of the church.
     fronts(p, houses, { S, C, loft })     houses: VILLAGE of country.js, [x0, x1, z0, z1, top]. In the metres of the country. About 700 triangles */
const PANE = '#4c4a78', SHADE = '#d9c7d2';
export function fronts(p, houses, { S, C, loft }) {
  const free = (x, z, y) => !houses.some(([a, b, c, d, top]) => x > a && x < b && z > c && z < d && top > y - 1);
  houses.forEach(([x0, x1, z0, z1, top], n) => {
    if (x1 - x0 < 3) return;   /* the bell tower */
    const base = x0 > 28 && x0 < 60 ? Math.max(1, (x0 - 24) * .16) : 1, floors = Math.max(1, Math.floor((top - base + .6) / 3.1));
    for (const [from, to, spot] of [[x1, x0, (u, y, o) => [u, y, z0 - o]], [z0, z1, (u, y, o) => [x0 - o, y, u]]]) {
      const wide = Math.abs(to - from), dir = Math.sign(to - from), count = Math.max(1, Math.floor(wide / 3.3)), flat = (u, w, a, b, o, tint) => p.quad(spot(u - dir * w, a, o), spot(u + dir * w, a, o), spot(u + dir * w, b, o), spot(u - dir * w, b, o), tint);
      flat((from + to) / 2, wide / 2, top - .1, top + .4, .05, SHADE);
      for (let f = 0; f < floors; f++) for (let i = 0; i < count; i++) {
        const u = from + (i + .5) / count * (to - from), y = top - 2.7 - f * 3.1, [x, , z] = spot(u, 0, .8); if (y < base - .2 || !free(x, z, y)) continue;
        const door = f === floors - 1 && (i + n) % 3 === 1; if (door) { flat(u, .7, y - .9, y + 1.6, .08, C.blue); continue; }
        flat(u, .95, y, y + 1.6, .08, C.blue); flat(u, .42, y + .05, y + 1.55, .14, PANE);
      }
    }
  });
  p.add([S(loft([[7.6, 2.5, 2.5, 5.3, -15.7], [8.8, 2.2, 2.2, 5.3, -15.7], [9.9, 1.2, 1.2, 5.3, -15.7], [10.2, .1, .1, 5.3, -15.7]], 10), C.blue), S(loft([[13.3, 1.3, 1.3, 7, -11.9], [14.6, .7, .7, 7, -11.9], [15.2, .05, .05, 7, -11.9]], 8), C.blue)]);
}

/* The village as the other regions see it (country.js, mesh «village»): what makes a white box a house. Blue shutters and doors on the two sides that one
   can see from elsewhere, north (the plain) and west (the bay), a parapet of shade under the roof, and the domes of the church.
     fronts(p, houses, { C })     houses: VILLAGE of country.js, [x0, x1, z0, z1, top]. In the metres of the country. quay() builds the church, the trees and the two gates. */
const PANE = '#4c4a78', SHADE = '#d9c7d2';
export function fronts(p, houses, { C }) {
  const free = (x, z, y) => !houses.some(([a, b, c, d, top]) => x > a && x < b && z > c && z < d && top > y - 1);
  houses.forEach(([x0, x1, z0, z1, top], n) => {
    if (x1 === 8.1) return;   /* the church and the bell tower */
    const base = x0 > 28 && x0 < 60 ? Math.max(1, (x0 - 24) * .16) : 1, floors = Math.max(1, Math.floor((top - base + .6) / 3.1));
    for (const [from, to, spot] of [[x1, x0, (u, y, o) => [u, y, z0 - o]], [z0, z1, (u, y, o) => [x0 - o, y, u]]]) {
      const wide = Math.abs(to - from), dir = Math.sign(to - from), count = Math.max(1, Math.floor(wide / 3.3)), flat = (u, w, a, b, o, tint) => p.quad(spot(u - dir * w, a, o), spot(u + dir * w, a, o), spot(u + dir * w, b, o), spot(u - dir * w, b, o), tint);
      flat((from + to) / 2, wide / 2, top - .1, top + .4, .05, SHADE);
      for (let f = 0; f < floors; f++) for (let i = 0; i < count; i++) {
        const u = from + (i + .5) / count * (to - from), y = top - 2.7 - f * 3.1, [x, , z] = spot(u, 0, .8); if (y < base - .2 || !free(x, z, y)) continue;
        const door = f === floors - 1 && (i + n) % 3 === 1; if (door) { flat(u, .7, base, y + 1.6, .08, C.blue); continue; }
        flat(u, .95, y, y + 1.6, .08, C.blue); flat(u, .42, y + .05, y + 1.55, .14, PANE);
      }
    }
  });
}
export function quay(p, { S, C, loft, box, hoop }) {
  /* Through the top of the belfry one sees the sky, even from the far bank. */
  const block = (x0, x1, y0, y1, z0, z1, tint = C.white, skip) => S(box(x0, x1, y0, y1, z0, z1, skip), tint);
  p.add([block(2.5, 8.1, 0, 6, -18.4, -13), block(5.9, 8.1, 0, 8.46, -13, -10.8), block(5.8, 8.2, 10.9, 11.58, -13.1, -10.7, C.white, ''),
    ...[5.9, 7.6].flatMap(x => [-13, -11.3].map(z => block(x, x + .5, 8.4, 11, z, z + .5, C.white, 'yY'))),
    block(5.85, 5.91, 6.46, 8.06, -12.68, -11.12, '#fff0d6', 'XyYzZ'), block(5.8, 5.85, 7.12, 7.38, -11.95, -11.38, PANE, 'XyYzZ'),
    block(6.14, 7.86, 10.16, 10.54, -12.1, -11.7, C.wood, '')]);
  p.add([S(loft([[9.2, .55], [10.26, .2]], 5), '#e0a82e'), S(loft([[11.58, 1.12], [12.2, .92], [12.9, .05]], 6), C.blue)], 7, 0, -11.9);
  /* The vault spans the church from one end to the other. */
  p.add([block(2.5, 8.1, 6, 7.58, -17.58, -13.82)]);
  p.add([S(loft([[7.56, 1.5], [8.7, 1.12], [9.32, .08]], 6), C.blue)], 4.4, 0, -15.7);
  for (const x of [3.8, 6.4]) p.quad([x + .48, 2.4, -18.45], [x - .48, 2.4, -18.45], [x - .48, 4, -18.45], [x + .48, 4, -18.45], PANE);
  /* The toll house and its raised bar, the kiosk and the blue arch over the pier. */
  p.add([block(8.22, 10.62, 1, 3.68, -43.3, -41.3), block(8, 10.84, 3.68, 4.12, -43.5, -41.1, C.blue), ...[1, 2.3, 3.6, 4.9].map((y, i) => block(7.84, 8.22, y, y + 1.3, -42.6, -42.2, i % 2 ? '#c84435' : C.white)),
    block(-11.1, -8.9, 1, 4, -5.6, -3.4), block(-11.3, -8.7, 4, 4.66, -5.8, -3.2, C.blue), block(-12.2, -11.8, 4, 4.9, -2.6, 2.6, C.blue, ''), ...[-2.5, 2.1].map(z => block(-12.2, -11.8, 1, 4, z, z + .4, C.blue))]);
  /* At this distance a whole olive is two rings. Give each a foot as well. */
  for (const [x, z, h] of [[24, -24, 4], [30, -29, 4.6], [21, -31, 3.6], [36, -24, 4.4], [27, -36, 4], [38, -33, 4.8], [17, -38, 3.8], [34, -18.5, 4], [41, -41, 4.4], [50, -30, 4.8], [-8.5, 14, 5], [-8.8, 23, 5.5], [-9, -19.6, 5], [-8.6, -27.5, 4.5]]) {
    p.add([block(-.22, .22, 0, h * .54, -.22, .22, C.wood, 'yY'), S(hoop([[h * .5, .2, .2], [h * .57, h * .64, h * .58], [h * .84, h * .46, h * .47], [h, .1, .1]], 5), x < 0 ? '#a3ad74' : '#879460')], x, 1, z, x * 1.7);
  }
}

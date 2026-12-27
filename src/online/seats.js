/* free(places, me, all) → the nearest empty place on a bench, or null. Each place is { x, y, z, yaw } at the height of the seat.
   The bench leaves a metre between readers where it can and leaves out its permanent residents or marks their places taken. me is where the player stands.
   all is the map from others.js, absent when playing alone. */
const HALF = .85 / 2;

export function free(places, me, all) {
  let best = null, near = Infinity;
  for (const p of places) {
    if (p.taken) continue;
    const d = (p.x - me.x) ** 2 + (p.z - me.z) ** 2;
    if (d >= near || all && occupied(p, all)) continue;
    best = p; near = d;
  }
  return best;
}

/* The picture is 200 ms late and a weak computer draws only the nearest few. Take the last word even of somebody who is not drawn.
   Before 27/12/2026 a bench put everybody in the same spot. Allow half a place for a page that still puts him there. */
function occupied(p, all) {
  for (const v of all.values()) {
    const s = v.trail?.at(-1) ?? v.s;
    if (!v.next && s?.doing === 'seat' && Math.abs(p.y - s.y) < HALF && (p.x - s.x) ** 2 + (p.z - s.z) ** 2 <= HALF ** 2) return true;
  }
  return false;
}

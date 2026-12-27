/* free(places, me, all) → a place beside another player, else the nearest empty place on a bench, or null. Each place is { x, y, z, yaw } at the height of the seat.
   The bench leaves a metre between readers where it can and leaves out its permanent residents or marks their places taken. me is where the player stands.
   all is the map from others.js, absent when playing alone. */
const HALF = .85 / 2;

export function free(places, me, all) {
  /* 27/12/2026. «players gonna be hanging in the world studying». Sit beside a classmate even
     when we came up to the other end. A permanent resident does not count as a classmate. */
  const friends = all?.size ? places.filter(p => !p.taken && occupied(p, all)) : [];
  let best = null, near = Infinity, beside = false;
  for (const p of places) {
    if (p.taken) continue;
    const d = (p.x - me.x) ** 2 + (p.z - me.z) ** 2;
    if (friends.includes(p)) continue;
    const next = friends.some(f => (p.x - f.x) ** 2 + (p.z - f.z) ** 2 <= 1.2 ** 2);
    if (next === beside ? d >= near : beside) continue;
    best = p; near = d; beside = next;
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

/* The yellow ring that W A S D and the arrows move over things that can be pressed (answer.js, src/courses/k25/practice/hands.js).
     STEPS                     e.code → [dx, dy]
     nextTo(at, all, dx, dy)   the element among `all` that comes next in that direction, or null. Things that share a row or a column are not aside of each other
     into(e, box)              scrolls box so that e is in sight. Only the box: scrollIntoView would move the whole screen too */
export const STEPS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

export function nextTo(at, all, dx, dy) {
  const a = at.getBoundingClientRect(); let best = null, least = Infinity;
  for (const e of all) if (e !== at) {
    /* How far on it begins in that direction, and how far it lies to the side. */
    const b = e.getBoundingClientRect(), on = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
    const side = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), cross = dx ? Math.abs(b.top + b.height / 2 - a.top - a.height / 2) : Math.abs(b.left + b.width / 2 - a.left - a.width / 2);
    if (on < -4) continue;
    const far = on + 3 * side + .3 * cross; if (far < least) { least = far; best = e; }
  }
  return best;
}
export function into(e, box) {
  if (!e || !box) return;
  const a = box.getBoundingClientRect(), b = e.getBoundingClientRect();
  if (b.top < a.top + 4) box.scrollTop += b.top - a.top - 4; else if (b.bottom > a.bottom - 4) box.scrollTop += Math.min(b.bottom - a.bottom + 4, b.top - a.top - 4);
}

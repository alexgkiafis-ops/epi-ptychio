/* Fingers on the picture. One on the left side walks, any other turns the camera, and a short tap does what E does.
   The buttons are HTML (src/ui/ui.js) and never reach this file. */
import { STICK } from '../config.js';

const REST = .2;                   /* of STICK: a thumb lying still does not walk */
const TURN = .0068, TILT = .0046;  /* radians for each pixel, sideways and up or down */
const TAP = 250, STILL = 9;        /* a tap is shorter than this (ms) and moves less than this (pixels) */
const KNOB = 14 / 34, BESIDE = .65; /* how much of the waiting stick its knob takes (style.css), and how far beside a mark still means it: 33 degrees */

/** Moves the thumb to x, y. at: the middle of the stick. It follows a thumb that goes past the rim, so turning back answers at once.
    Returns how far the knob is pushed, and the direction to walk: full speed or nothing, like the keys, so the feet never skate. */
export function push(at, x, y) {
  const dx = x - at.x, dy = y - at.y, d = Math.hypot(dx, dy), k = d > STICK ? STICK / d : 1, on = d > STICK * REST;
  at.x = x - dx * k; at.y = y - dy * k;
  return { dx: dx * k, dy: dy * k, right: on ? dx / d : 0, ahead: on ? -dy / d : 0 };
}

/** Where the middle of the stick comes when a thumb comes down at x, y and the stick waits at s = { x, y, r }. On one of its marks he walks exactly the way
    the mark says, at once and however far beside it the thumb lies, and between two marks between them. On the knob the thumb takes hold of it, and
    anywhere else the stick comes to it: then the way counts from there. */
export function landing(s, x, y) {
  const dx = x - s?.x, dy = y - s?.y, d = Math.hypot(dx, dy), side = Math.abs(dx) > Math.abs(dy);
  if (!(d < s?.r) || d < s.r * KNOB) return { x, y };
  if ((side ? Math.abs(dy / dx) : Math.abs(dx / dy)) > BESIDE) return { x: s.x, y: s.y };
  return side ? { x: x - Math.sign(dx) * d, y } : { x, y: y - Math.sign(dy) * d };
}

/** on: { walk(right, ahead), turn(dx, dy) in radians, tap(x, y), stick(at, dx, dy), rest(), down(ms), up() }. down, up: the thumb that walks.
    rest() → { x, y, r } | null: where the stick waits, see landing().
    held: is it down?
    stick is for drawing it: at is its middle in pixels, or null when nobody holds it.
    playing(): see input.js. While the player only watches, no finger walks. */
export function createTouch(stage, on, playing) {
  let thumb = null, eye = null;
  const whose = e => [thumb, eye].find(f => f?.id === e.pointerId);
  const hold = f => { const p = push(f.at, f.x, f.y); on.walk(p.right, p.ahead); on.stick(f.at, p.dx, p.dy); };

  stage.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !playing()) return;
    const x = e.clientX, y = e.clientY, f = { id: e.pointerId, x, y, at: { x, y }, from: [x, y], since: e.timeStamp, moved: false };
    /* On a phone held upright the thumb does not reach the upper half, so up there the whole width turns the camera. */
    const left = playing() !== 'watch' && x < innerWidth * .45 && (innerWidth > innerHeight || y > innerHeight * .45);
    if (left && !thumb) { on.down?.(e.timeStamp); f.at = landing(on.rest?.(), x, y); hold(thumb = f); } else eye ??= f;
  });
  addEventListener('pointermove', e => {
    const f = whose(e);
    if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x += dx; f.y += dy;
    f.moved ||= Math.hypot(f.x - f.from[0], f.y - f.from[1]) > STILL;
    if (!playing()) return;
    if (f === thumb) hold(f); else on.turn(dx * TURN, dy * TILT);
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => {
    const f = whose(e);
    if (!f) return;
    if (f === thumb) { thumb = null; on.up?.(); on.walk(0, 0); on.stick(null, 0, 0); } else eye = null;
    if (t === 'pointerup' && !f.moved && e.timeStamp - f.since < TAP && playing()) on.tap(f.x, f.y);
  });
  /* Otherwise an iPhone answers a long press with its magnifying glass and a double tap with a zoom. */
  stage.addEventListener('touchstart', e => e.preventDefault(), { passive: false });

  /** Stop walking, even with the thumb still down. It takes hold again from where it is, as soon as it moves. */
  return { get held() { return !!thumb; }, clear() { if (thumb) { thumb.at = { x: thumb.x, y: thumb.y }; hold(thumb); } } };
}

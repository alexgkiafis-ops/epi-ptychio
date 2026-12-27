/* Which way «ahead» is while the picture changes. W goes where the picture looks. If the picture swings round because the game wants another
   one (game.frame()), a key that is being held must not suddenly mean another direction: he would turn round on the very line where the
   picture changes, walk back over it, and be caught there. So he goes on as he was going until the keys are let go or pressed otherwise.
     createHeading() → { clear() for a fresh press leaving an insert, keep(yaw, input), yaw(now, input, turned, settled) }
       keep     just before the picture changes. yaw: the way that W goes now
       yaw      every step: the way that W goes. now: where the picture looks   turned: how far the player himself has turned it in this step
                settled: nothing is being shown specially, so as soon as the picture looks that way again there is nothing left to keep */
const SAME = .5, STILL = .1;   /* radians by which a stick may wander, and how far it is pushed at all */
const off = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

export function createHeading() {
  let kept = null, way = 0;
  const pushed = i => Math.hypot(i.right, i.ahead) > STILL, side = i => Math.atan2(i.right, i.ahead);
  return {
    clear() { kept = null; },
    keep(yaw, input) { if (!pushed(input)) { kept = null; return; } kept ??= yaw; way = side(input); },
    yaw(now, input, turned = 0, settled = false) {
      if (kept === null) return now;
      kept += turned;
      if (!pushed(input) || off(side(input) - way) > SAME || settled && off(kept - now) < .15) { kept = null; return now; }
      return kept;
    }
  };
}

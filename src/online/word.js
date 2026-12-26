/* What can come from pack() in line.js. The room and the game each ask for themselves: a page from before may still be open, or the room may be the one from before. */
/** The words for what a pigeon does. Their order is what is sent: new ones only at the end. */
export const ACT = ['idle', 'run', 'jump', 'land', 'slip', 'reel', 'fly', 'drift', 'duck', 'frozen', 'thaw'];
export const DOING = [null, 'peck', 'throw', 'cheer', 'sad', 'sit', 'hurt', 'seat', 'sat', 'nap', 'doze', 'alight', 'blow'];

const near = n => Math.abs(n) <= 500000;   /* cm: five km either way, further than any of the places goes */
/* A later version may know more moves than this one: there is room for them, or the room would throw its players out, and an old page would see them stand still. unpack() takes what it does not know for standing. */
const within = (n, most) => n >= 0 && n < most;
/** Eight whole numbers, or eleven. Half a push would give the other player a speed of NaN. */
export function standing(a) {
  if (!Array.isArray(a) || a.length !== 8 && a.length !== 11 || !a.every(Number.isInteger)) return false;
  const [t, x, y, z, yaw, act, doing, flags, whom, wx, wz] = a;
  return Math.abs(t) < 1e10 && near(x) && near(y) && near(z) && Math.abs(yaw) <= 314 && within(act, 64) && within(doing, 64 * 8) && within(flags, 1024) &&
    (a.length === 8 || whom > 0 && whom <= 0xffffffff && near(wx) && near(wz));
}

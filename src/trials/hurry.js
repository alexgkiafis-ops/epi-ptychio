/* The maker is told of it when the player steps onto a square, and by then the player has overtaken him. So if nobody sees him, he sets out from beside it.
   to: where he has to be, { x, z } of the place. beside: spots around the square to begin from, the first that is out of the picture is taken. far: from how many metres on. */
import { Vector3 } from 'three';

const eye = new Vector3();
export function hurry({ view, maker, to, beside, far = 11 }) {
  const seen = o => { const v = eye.set(o.x, 1, o.z).project(view.camera); return Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.3 && v.z < 1; };
  if (Math.hypot(maker.x - to.x, maker.z - to.z) < far || seen(maker)) return false;
  const from = beside.find(o => !seen(o)); if (from) maker.place(from.x, from.z, Math.PI);
  return !!from;
}

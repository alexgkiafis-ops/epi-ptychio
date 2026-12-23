/* The goal: one plain sentence at the top left that says what to do now, and a mark over the thing to go to. The sentence is always
   there while you play. The mark stands over its point of the 3D, and when that is out of the picture it waits at the edge of the screen
   and points the way. Both are HTML: one box, and one arrow that only ever gets a new transform. Style: play.css, «The goal».

   createGoal(box, pin, { live, sound, pad }) → {
     put(text | null, at)   the sentence, written as mathematics is everywhere (maths.js). null: none.
                            at: null, { x, y, z }, or a function that gives one (it gets a spare object to fill) or null
                            → true if the words changed: then the box moves, the sound plays, and a screen reader hears it
     place(camera, width, height, time, me)   once a frame, after the camera is set. me: { x, y, z }, the feet of the player's character: an
                            arrow that would lie on it stands over its head instead, as what it shows is right there or behind it
     text                   the sentence now, or null
     mark                   'seen': the arrow stands over the point. 'edge': it points out of the picture. null: there is none
   }
   aim(view, lens, x, y, z, width, height, pad, out)   where the arrow goes: out.x, out.y in pixels, out.edge, and out.turn, the angle
                            of the way there on the screen (0 right, π/2 down). pad: { left, right, top, bottom } kept free at the edges */
import { pixels } from './keys.js';
import { figure, project } from './labels.js';
import { maths, plain } from './maths.js';

const ARROW = pixels(['..kkkkk..', '..kyyyk..', '..kyyyk..', '..kyyyk..', 'kkkyyykkk', 'kyyyyyyyk', '.kyyyyyk.', '..kyyyk..', '...kyk...', '....k....'], { k: '#1c1208', y: '#ffc42b' });
const WIDE = 18, self = { l: 0, t: 0, r: 0, b: 0 };   /* WIDE: half of the arrow, in pixels */
const BOB = 5, RATE = 5.2;   /* pixels up and down, and how fast */

const spot = { x: 0, y: 0, d: 0, front: false };
/** Where the mark of a point goes. In the picture: on the point. Out of it, or behind the camera: on the edge, on the side one has to turn to. */
export function aim(view, lens, x, y, z, width, height, pad, out = {}) {
  project(view, lens, x, y, z, spot);
  const px = (spot.x + 1) / 2 * width, py = (1 - spot.y) / 2 * height;
  out.edge = !spot.front || px < pad.left || px > width - pad.right || py < pad.top || py > height - pad.bottom;
  if (!out.edge) { out.x = px; out.y = py; out.turn = Math.PI / 2; return out; }
  /* The way there, as the camera sees it: to its right and up. Behind the camera the picture would show it mirrored. */
  let dx = view[0] * x + view[4] * y + view[8] * z + view[12], dy = -(view[1] * x + view[5] * y + view[9] * z + view[13]);
  if (spot.front) { dx = px - width / 2; dy = py - height / 2; }
  else if (Math.abs(dx) < 1e-6) { dx = 0; dy = 1; }
  else dy = Math.max(dy, 0) + Math.abs(dx) * .15;   /* straight behind is «turn round», not «look up» */
  const cx = (pad.left + width - pad.right) / 2, cy = (pad.top + height - pad.bottom) / 2, hw = (width - pad.left - pad.right) / 2, hh = (height - pad.top - pad.bottom) / 2;
  const k = Math.min(hw / (Math.abs(dx) || 1e-9), hh / (Math.abs(dy) || 1e-9));
  out.x = cx + dx * k; out.y = cy + dy * k; out.turn = Math.atan2(dy, dx);
  return out;
}

export function createGoal(box, pin, { live = null, sound = () => {}, pad = () => ({ left: 40, right: 40, top: 40, bottom: 40 }) } = {}) {
  const words = box.querySelector('p') ?? box, arrow = pin.firstChild ?? pin, to = { x: 0, y: 0, z: 0 }, out = {};
  let text = null, at = null, mark = null, shown = '';
  arrow.innerHTML = ARROW;
  const hide = () => { if (mark) { mark = null; pin.classList.add('off'); shown = ''; } };
  return {
    get text() { return text; }, get mark() { return mark; },
    put(t, where = null) {
      t = t === null || t === undefined || t === '' ? null : String(t);
      at = t === null ? null : where;
      if (!at) hide();
      if (t === text) return false;
      text = t;
      box.hidden = t === null;
      if (t === null) return true;
      words.innerHTML = maths(t);
      /* It comes in again, so that a change is noticed out of the corner of the eye. */
      box.classList.remove('new'); void box.offsetWidth; box.classList.add('new');
      if (live) live.textContent = 'Τώρα: ' + plain(t);
      sound('goal');
      return true;
    },
    place(camera, width, height, time = 0, me = null) {
      const p = !at ? null : typeof at === 'function' ? at(to) : at;
      if (!p || !Number.isFinite(p.x + p.y + p.z)) return hide();
      camera.updateMatrixWorld?.();
      aim(camera.matrixWorldInverse.elements, camera.projectionMatrix.elements, p.x, p.y, p.z, width, height, pad(), out);
      const { elements: view } = camera.matrixWorldInverse, { elements: lens } = camera.projectionMatrix;
      if (me && !out.edge && figure(view, lens, me, width, height, self) && out.x + WIDE > self.l && out.x - WIDE < self.r && out.y > self.t && out.y - 2.4 * WIDE < self.b && self.t > pad().top) out.y = self.t;
      const now = out.edge ? 'edge' : 'seen', bob = Math.round(BOB * Math.sin(time * RATE)), x = Math.round(out.x), y = Math.round(out.y) + (out.edge ? 0 : bob - BOB);
      /* Over its point the arrow hangs with its tip on it. At the edge it lies along the way, and nods that way. */
      const turn = out.edge ? Math.round((out.turn - Math.PI / 2) * 100) / 100 : 0, step = out.edge ? bob : 0;
      const next = `${x},${y},${turn},${step},${now}`;
      if (next === shown) return;
      shown = next;
      if (now !== mark) { mark = now; pin.classList.remove('off'); pin.classList.toggle('edge', out.edge); }
      pin.style.transform = `translate3d(${x}px,${y}px,0)`;
      arrow.style.transform = out.edge ? `rotate(${turn}rad) translateY(${step}px)` : 'translateY(-50%)';
    }
  };
}

/* Words over the 3D: the name of a state on its circle, a letter on an arrow, what somebody says over their head.
   They are HTML, so they are as sharp as the screen, and each is a layer of its own that only ever gets a new transform.
   A label never changes size by being stretched: it steps between five sizes of letters, so it is always drawn at the size it has.

   createLabels(layer) → {
     add({ text, at, look = 'plain', far = 14 }) → { set(text), look(look), remove() }
         at: { x, y, z } in the world, or a function that gives one, for what moves. It is asked once a frame, and gets
             a spare object it may fill and give back, so that nothing new is made each time: at: o => { o.x = …; return o; }
         look: plain, state, final, letter or speech, and beside it hot, dim, good or bad: 'letter hot'.
               look('hot') keeps the kind and changes the rest; look('final') changes the kind and clears the rest.
         far: metres from the camera beyond which it is not shown
     place(camera, width, height, wide)   once a frame. camera: the THREE camera. width, height: the size of the picture in CSS pixels.
                   wide: how many times further back the camera stands on this screen (shot.js), so that a phone held upright shows
                   the same labels, at the same size
     keep(rects)   [[left, top, right, bottom], …] in CSS pixels: no label is shown there (the buttons of a phone)
     count         how many are on the screen now
   }
   At most LIMIT are shown at once; the ones added first win. Style: play.css, «Labels». */
import { maths } from './maths.js';

export const LIMIT = 60;
const KINDS = ['plain', 'state', 'final', 'letter', 'speech'];
const NEAR = 6, SMALL = .68, STEPS = 4;   /* full size up to NEAR metres, then smaller in STEPS steps down to SMALL of it */
const EDGE = 1.25;                         /* how far outside the picture a label may be and still be kept ready, in half pictures */

/** Where a point of the world is in the picture. view: camera.matrixWorldInverse.elements, lens: camera.projectionMatrix.elements.
    Fills out with x, y from −1 to 1 (y up), d metres from the camera, and front: false when it is behind it. */
export function project(view, lens, x, y, z, out) {
  const vx = view[0] * x + view[4] * y + view[8] * z + view[12], vy = view[1] * x + view[5] * y + view[9] * z + view[13], vz = view[2] * x + view[6] * y + view[10] * z + view[14];
  const w = lens[3] * vx + lens[7] * vy + lens[11] * vz + lens[15];
  out.front = w > 1e-6;
  out.x = out.front ? (lens[0] * vx + lens[4] * vy + lens[8] * vz + lens[12]) / w : 0;
  out.y = out.front ? (lens[1] * vx + lens[5] * vy + lens[9] * vz + lens[13]) / w : 0;
  out.d = Math.hypot(vx, vy, vz);
  return out;
}

/** The size step for a distance: 0 is full size. It leaves the step it was on only when it is clearly in another. */
export function step(d, was = -1) {
  const k = Math.max(SMALL, Math.min(1, NEAR / d)), s = (1 - k) / (1 - SMALL) * STEPS;
  return was >= 0 && Math.abs(s - was) < .65 ? was : Math.round(s);
}

/** The look after asking for `given`: a kind replaces everything, anything else replaces only what stands beside the kind. */
export function looks(now, given) {
  const want = String(given ?? '').split(/\s+/).filter(Boolean), kind = want.find(w => KINDS.includes(w));
  return [kind ?? now.split(' ')[0], ...want.filter(w => !KINDS.includes(w))].join(' ');
}

export function createLabels(layer) {
  const all = [], p = { x: 0, y: 0, d: 0, front: false }, spot = { x: 0, y: 0, z: 0 };
  let zones = [], warned = false;
  const api = {
    count: 0,
    add({ text = '', at, look = 'plain', far = 14 } = {}) {
      const el = document.createElement('div'), body = el.appendChild(document.createElement('span'));
      const l = { el, at, far, look: looks('plain', look), text: null, x: NaN, y: NaN, size: -1, on: false };
      el.className = `label ${l.look} off`;
      const me = {
        set(t) { t = String(t ?? ''); if (t !== l.text) { l.text = t; body.innerHTML = maths(t); } return me; },
        look(given) { const next = looks(l.look, given); if (next !== l.look) { l.look = next; el.className = `label ${next} s${Math.max(0, l.size)}${l.on ? '' : ' off'}`; } return me; },
        remove() { const i = all.indexOf(l); if (i >= 0) all.splice(i, 1); el.remove(); }
      };
      me.set(text);
      layer.append(el); all.push(l);
      return me;
    },
    keep(rects) { zones = rects ?? []; },
    place(camera, width, height, wide = 1) {
      if (!all.length) { api.count = 0; return; }
      camera.updateMatrixWorld?.();   /* the game may have moved the camera after the last picture */
      const view = camera.matrixWorldInverse.elements, lens = camera.projectionMatrix.elements;
      let n = 0;
      for (const l of all) {
        const at = typeof l.at === 'function' ? l.at(spot) : l.at;
        let on = !!at && n < LIMIT;
        if (on) {
          project(view, lens, at.x, at.y, at.z, p);
          p.d /= wide;
          on = p.front && p.d <= l.far && Math.abs(p.x) < EDGE && Math.abs(p.y) < EDGE;
        }
        if (on) {
          const x = Math.round((p.x + 1) / 2 * width), y = Math.round((1 - p.y) / 2 * height), size = step(p.d, l.size);
          for (const z of zones) if (x > z[0] && x < z[2] && y > z[1] && y < z[3]) { on = false; break; }
          if (on) {
            if (x !== l.x || y !== l.y) { l.x = x; l.y = y; l.el.style.transform = `translate3d(${x}px,${y}px,0)`; }
            if (size !== l.size) { l.el.classList.replace('s' + l.size, 's' + size) || l.el.classList.add('s' + size); l.size = size; }
            n++;
          }
        }
        if (on !== l.on) { l.on = on; l.el.classList.toggle('off', !on); }
      }
      if (all.length > LIMIT && n === LIMIT && !warned) { warned = true; console.warn(`More than ${LIMIT} labels at once: the rest are not shown.`); }
      api.count = n;
    }
  };
  return api;
}

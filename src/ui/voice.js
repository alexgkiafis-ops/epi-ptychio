/* Who talks, and where he is. While a line of somebody stands in the talk box, a small mark shows him whenever the picture alone does
   not: over his head when he is small in it (further from the lens than SMALL) or something stands in front of him, and at the edge
   of the screen, pointing the way, when he is out of it. Then the name on the talk box says how far too: «Αργύρης ➜ 14 μ.», or
   «δίπλα σου» when the picture shows something else meanwhile and he stands beside the player. Close to
   the lens, in the picture and with nothing in front of him he needs no mark. It is seen through walls, as it marks a place and not
   a thing. One element that only ever gets a new transform. Style: play.css, «Who talks».

   createVoice(pin, tag, { pad, covered }) → {
     put(at | null)   at: { x, y, z }, the top of his head, or a function that gives it (it gets a spare object to fill) or null
     place(camera, width, height, time, me, world)   once a frame. me: { x, y, z }, the feet of the player's character, or null.
                      world: { solids } of the place, to know what stands in front of him (free() in src/engine/shot.js)
     mark             'seen', 'edge' or null, as the arrow of the goal     far   metres from the player to him
   }
   covered(l, t, r, b): does a box of the screen lie there? Then there is no mark, and the name alone says where he is.
   tag: the element in the name of the talk box: its <i> is turned to point the way and its <u> gets the metres. */
import { free } from '../engine/shot.js';
import { aim } from './goal.js';
import { pixels } from './keys.js';

const MARK = pixels(['.kkkkkkkkk.', 'kccccccccck', 'kccccccccck', 'kcckckckcck', 'kccccccccck', 'kccccccccck', '.kkkkckkkk.', '....kck....', '.....k.....'], { k: '#1c1208', c: '#fff2cf' });
const SMALL = 9.5, BOB = 3, RATE = 4.4;   /* metres from the lens beyond which a figure is too small to be found without a mark, and how it nods */
const BESIDE = 3;   /* metres from the player at which nobody has to be looked for */
const EVERY = 6;   /* frames between two looks for what stands in front of him */

export function createVoice(pin, tag, { pad, covered = () => false }) {
  const arrow = pin.firstChild, way = tag?.querySelector('i'), metres = tag?.querySelector('u'), to = { x: 0, y: 0, z: 0 }, out = {};
  let at = null, mark = null, shown = '', told = '', far = 0, last = null, hidden = false, due = 0;
  arrow.innerHTML = MARK;
  const hide = () => { if (mark) { mark = null; pin.classList.add('off'); shown = ''; } if (told) { told = ''; if (tag) tag.hidden = true; } };
  return {
    get mark() { return mark; }, get far() { return far; },
    put(where) { at = where ?? null; hidden = false; due = 0; if (!at) hide(); },
    place(camera, width, height, time = 0, me = null, world = null) {
      const p = !at ? null : typeof at === 'function' ? at(to) : at;
      if (!p || !Number.isFinite(p.x + p.y + p.z)) return hide();
      if (me) { last ??= { x: 0, z: 0 }; last.x = me.x; last.z = me.z; }
      far = last ? Math.hypot(p.x - last.x, p.z - last.z) : 0;
      const eye = camera.matrixWorld.elements, deep = Math.hypot(p.x - eye[12], p.y - eye[13], p.z - eye[14]);
      aim(camera.matrixWorldInverse.elements, camera.projectionMatrix.elements, p.x, p.y, p.z, width, height, pad(), out);
      /* His face is a little under the top of his head. Looked for every few frames: a post does not come and go faster. */
      if (!out.edge && deep <= SMALL && world?.solids && --due < 0) { due = EVERY; hidden = !free(world, eye[12], eye[13], eye[14], p.x, p.y - .45, p.z); }
      if (!out.edge && deep <= SMALL && !hidden) return hide();
      const beside = out.edge && far < BESIDE, under = !beside && (out.edge ? covered(out.x - 14, out.y - 12, out.x + 14, out.y + 12) : covered(out.x - 16, out.y - 30, out.x + 16, out.y - 4));
      if ((beside || under) && mark) { mark = null; pin.classList.add('off'); shown = ''; }
      const now = out.edge ? 'edge' : 'seen', bob = Math.round(BOB * Math.sin(time * RATE)), x = Math.round(out.x), y = Math.round(out.y) + (out.edge ? 0 : bob - BOB);
      const next = `${x},${y},${now}`;
      if (next !== shown && !beside && !under) {
        shown = next;
        if (now !== mark) { mark = now; pin.classList.remove('off'); pin.classList.toggle('edge', out.edge); }
        pin.style.transform = `translate3d(${x}px,${y}px,0)`;
      }
      /* The name says where only when the picture cannot: eight ways are enough for a small arrow, and whole metres for a number. */
      const say = beside ? 'beside' : out.edge ? `${Math.round(out.turn / (Math.PI / 4))},${Math.max(1, Math.round(far))}` : '';
      if (say === told || !tag) return;
      told = say; tag.hidden = !say;
      if (tag) tag.classList.toggle('beside', beside);
      if (beside) metres.textContent = 'δίπλα σου'; else if (say) { way.style.transform = `rotate(${Math.round(out.turn / (Math.PI / 4)) * 45}deg)`; metres.textContent = `${Math.max(1, Math.round(far))} μ.`; }
    }
  };
}

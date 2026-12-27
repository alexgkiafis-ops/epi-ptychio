/* The task: what to do now, what is wanted in the end, and why. The live text follows the card, including when it goes away. It has the top left corner while you play.

   Folded it is one plain sentence, what to do next. Open, the whole problem stands under that sentence: what the machine or the
   person needs in the end (want: at most two whole sentences, the same for as long as the task lasts), the pieces of it with the ones
   that are done ticked off (parts), and what the player gets from it (why: one sentence). It opens by itself where the thing is, so
   that nobody comes to a machine without knowing what it is for, and folds again when he walks away, so that the country is not
   covered. While somebody talks, while a question is open, and over a machine that is seen from above it is folded and never opens by
   itself: nothing lies over what he needs (room). The player opens and closes it himself as well, with its key or a finger on it, and
   his word stands until he comes to the thing again, leaves it, gets another task, or something else begins there.

   A mark stands over the thing to go to, on the thing itself. When that is out of the picture it waits at the edge of the screen and points
   the way. Where a box lies over the thing there is no mark: it would point at something else, or be seen only by half (covered). A slip is no such box: it comes and goes by itself, and he
   still has to know the way. At the edge the mark moves out of its way, and where there is no room it stands on it.
   Everything is HTML: one box, and one arrow that only ever gets a new transform. Style: play.css, «The task».

   createGoal(box, pin, { live, sound, pad, room, covered }) → {
     put(text | null, at, { want, why, parts, tag })   tag: a small line above the sentence, for an optional errand
                            the sentence, written as mathematics is everywhere (maths.js). null: none.
                            at: null, { x, y, z }, or a function that gives one (it gets a spare object to fill) or null
                            parts: ['…'] or [{ text, done }], the pieces of the task, each a few words
                            → true if the sentence changed: then the box moves, the sound plays, and a screen reader hears it
     place(camera, width, height, time, me)   once a frame, after the camera is set. me: { x, y, z }, the feet of the player's character: an
                            arrow that would lie on it stands over its head instead, as what it shows is right there or behind it
     toggle() → true if there was anything to open     open   is the whole of it shown     more   is there anything but the sentence
     text, want, why, parts   as they stand now, or null
     mark                   'seen': the arrow stands over the point. 'edge': it points out of the picture. null: there is none
   }
   room(): may it open by itself now? true, or what is in the way: false or a word. pad(): { left, right, top, bottom } kept free at the edges for
                            an arrow that points out of the picture.
   covered(l, t, r, b): does a box of the screen lie there? true, 'slip' if it is only a slip, or false
   aim(view, lens, x, y, z, width, height, pad, out, rim)   where the arrow goes: out.x, out.y in pixels, out.edge, and out.turn, the angle
                            of the way there on the screen (0 right, π/2 down). pad: { left, right, top, bottom } kept free at the edges. rim: the same for a
                            point that is in the picture (pad, if not told): as long as it is within, the arrow stands on it */
import { pixels } from './keys.js';
import { figure, project } from './labels.js';
import { maths, plain } from './maths.js';

const ARROW = pixels(['..kkkkk..', '..kyyyk..', '..kyyyk..', '..kyyyk..', 'kkkyyykkk', 'kyyyyyyyk', '.kyyyyyk.', '..kyyyk..', '...kyk...', '....k....'], { k: '#1c1208', y: '#ffc42b' });
const WIDE = 18, TALL = 44, self = { l: 0, t: 0, r: 0, b: 0 };   /* WIDE: half of the arrow, in pixels, and how high it stands over its tip */
const BOB = 5, RATE = 5.2;   /* pixels up and down, and how fast */
const NEAR = 9, AWAY = 13;   /* metres from the thing at which the task opens, and at which it folds again */

const spot = { x: 0, y: 0, d: 0, front: false };
/** Where the mark of a point goes. In the picture: on the point. Out of it, or behind the camera: on the edge, on the side one has to turn to. */
export function aim(view, lens, x, y, z, width, height, pad, out = {}, rim = pad) {
  project(view, lens, x, y, z, spot);
  const px = (spot.x + 1) / 2 * width, py = (1 - spot.y) / 2 * height;
  out.edge = !spot.front || px < rim.left || px > width - rim.right || py < rim.top || py > height - rim.bottom;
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

/** In the picture: with room for all of the arrow over its point. */
const RIM = { left: WIDE, right: WIDE, top: TALL, bottom: 6 };

export function createGoal(box, pin, { live = null, sound = () => {}, pad = () => ({ left: 40, right: 40, top: 40, bottom: 40 }), room = () => true, covered = () => false } = {}) {
  const $ = q => box.querySelector?.(q) ?? null;
  const words = $('.now p') ?? $('p') ?? box, head = $('.now'), wants = $('.want'), whys = $('.why span'), list = $('.parts'), arrow = pin.firstChild ?? pin, to = { x: 0, y: 0, z: 0 }, out = {};
  let tag = null, text = null, at = null, mark = null, shown = '', want = null, why = null, parts = null, given = null, key = '';
  let open = false, near = false, roomy = true, hand = null, from = null, last = null;   /* hand: what the player said himself. from: where he stood when a task without a place came */
  arrow.innerHTML = ARROW;
  const hide = () => { if (mark) { mark = null; pin.classList.add('off'); shown = ''; } };
  const more = () => !!(want || why || parts);
  /** Open or folded, as it should be now. */
  function fit() {
    /* Where something else has just taken its room, what he opened himself makes way too. He can open it again. */
    const now0 = room(), free = now0 === true;
    if (!free && now0 !== roomy) hand = null;
    roomy = now0;
    const now = more() && (hand ?? (near && free));
    if (now === open) return;
    open = now;
    box.classList.toggle('open', open); head?.setAttribute('aria-expanded', open);
  }
  /** Is there a box where the arrow would be drawn? At the edge of the screen it may stand a little further along it. */
  function hidden(o, width, height) {
    const at = (x, y) => o.edge ? covered(x - WIDE, y - WIDE, x + WIDE, y + WIDE) : covered(x - WIDE, y - TALL, x + WIDE, y), here = at(o.x, o.y);
    let slip = here === 'slip' ? { x: o.x, y: o.y } : null;   /* the nearest place where nothing but a slip lies: if there is no other */
    if (here && o.edge) for (let d = 24; d < 200; d += 24) for (const k of [-d, d]) { const up = Math.abs(Math.cos(o.turn)) > .7, x = up ? o.x : o.x + k, y = up ? o.y + k : o.y, on = !(x > WIDE && y > WIDE && x < width - WIDE && y < height - WIDE) || at(x, y); if (!on) { o.x = x; o.y = y; return false; } if (on === 'slip') slip ??= { x, y }; }
    if (here && slip) Object.assign(o, slip);
    return !!here && !slip;
  }
  const far = p => !last || !p ? 0 : Math.hypot(p.x - last.x, p.z - last.z);
  return {
    get text() { return text; }, get mark() { return mark; }, get want() { return want; }, get why() { return why; }, get parts() { return parts; },
    get open() { return open; }, get more() { return more(); },
    put(t, where = null, o = null) {
      t = t === null || t === undefined || t === '' ? null : String(t);
      at = t === null ? null : where;
      if (!at) hide();
      const w = t !== null && o?.want ? String(o.want) : null, y = t !== null && o?.why ? String(o.why) : null, list0 = t !== null && o?.parts?.length ? o.parts : null;
      const k = list0 === given ? key : list0 ? list0.map(p => typeof p === 'string' ? p : `${p.done ? '+' : ''}${p.text}`).join('\n') : '';
      given = list0;
      /* The live region belongs to the card, including a change of purpose
         under the same heading and the gap while someone speaks. */
      if (live && (t !== text || w !== want)) live.textContent = t ? 'Τώρα: ' + plain(t) + (w ? '. ' + plain(w) : '') : '';
      if (w !== want || y !== why || k !== key) {
        /* Another task: it is told as a new one, where the player stands, and what he did to the box before is forgotten. */
        if (w !== want) {
          const p = !at ? null : typeof at === 'function' ? at(to) : at;
          hand = null; from = last && { x: last.x, z: last.z }; near = far(p && Number.isFinite(p.x + p.z) ? p : from) < NEAR;
        }
        want = w; why = y; key = k;
        parts = list0 && list0.map(p => typeof p === 'string' ? { text: p, done: false } : { text: String(p.text), done: !!p.done });
        if (wants) { wants.hidden = !w; wants.innerHTML = w ? maths(w) : ''; }
        if (whys) { whys.parentNode.hidden = !y; whys.innerHTML = y ? maths(y) : ''; }
        if (list) { list.hidden = !parts; list.innerHTML = parts ? parts.map(p => `<li${p.done ? ' class="done"' : ''}>${maths(p.text)}</li>`).join('') : ''; }
        box.classList.toggle('more', more());
        fit();
      }
      const label = t && o?.tag || null;
      if (tag !== label) { tag = label; if (tag) words.dataset.tag = tag; else delete words.dataset.tag; }
      if (t === text) return false;
      text = t;
      box.hidden = t === null;
      if (t === null) return true;
      words.innerHTML = maths(t);
      /* It comes in again, so that a change is noticed out of the corner of the eye. */
      box.classList.remove('new'); void box.offsetWidth; box.classList.add('new');
      sound('goal');
      return true;
    },
    toggle() {
      if (!more()) return false;
      /* His word stands until what would happen by itself changes: see place(). */
      hand = !open; fit(); sound(open ? 'click' : 'back');
      return true;
    },
    place(camera, width, height, time = 0, me = null) {
      const p = !at ? null : typeof at === 'function' ? at(to) : at, there = p && Number.isFinite(p.x + p.y + p.z) ? p : null;
      if (me) { last ??= { x: 0, z: 0 }; last.x = me.x; last.z = me.z; }
      if (more()) {
        /* Near the thing, or near where the task was given when it has no place. Between the two distances it stays as it is. */
        const d = far(there ?? from), was = near;
        near = d < NEAR || near && d < AWAY;
        if (near !== was) hand = null;
        fit();
      }
      if (!there) return hide();
      camera.updateMatrixWorld?.();
      aim(camera.matrixWorldInverse.elements, camera.projectionMatrix.elements, p.x, p.y, p.z, width, height, pad(), out, RIM);
      const { elements: view } = camera.matrixWorldInverse, { elements: lens } = camera.projectionMatrix;
      if (me && !out.edge && figure(view, lens, me, width, height, self) && out.x + WIDE > self.l && out.x - WIDE < self.r && out.y > self.t && out.y - 2.4 * WIDE < self.b && self.t > RIM.top) out.y = self.t;
      if (hidden(out, width, height)) return hide();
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

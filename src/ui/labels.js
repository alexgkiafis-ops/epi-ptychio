/* Words over the 3D: what somebody says over their head, the number of a heap. They always face the player and lie over the whole picture.
   So whatever is written ON a thing, on a board, a plate or the ground, is no label: that is game.writing (src/engine/writing.js).
   They are HTML, so they are as sharp as the screen, and each is a layer of its own that only ever gets a new transform.
   A label never changes size by being stretched: it steps between five sizes of letters, so it is always drawn at the size it has.

   createLabels(layer) → {
     add({ text, at, look = 'plain', far = 14, tall, when, through, raw, who }) → { set(text), look(look), show(yes), remove(), on }      on: is it in the picture now?
         at: { x, y, z } in the world, or a function that gives one, for what moves. It is asked once a frame, and gets
             a spare object it may fill and give back, so that nothing new is made each time: at: o => { o.x = …; return o; }
             null from it hides the label. Nothing at all, or a point without numbers, is a mistake, and the console says so.
         look: plain, state, final, letter, speech or slate (chalk on a board), and beside it hot, dim, good or bad: 'letter hot'.
               'speech down' hangs under its point with the tail on top. 'speech bare' is one word without a box: «ζζζ».
               'slate two' breaks into two lines, 'slate dark' is for a filled box. 'speech wrote' is what a player has written (chat.js):
               it comes in with a small step, and a word without end is broken.
               look('hot') keeps the kind and changes the rest; look('final') changes the kind and clears the rest.
               A word that is none of these is a mistake: it styles nothing, and the console says which words there are.
         far: metres from the camera beyond which it is not shown
         tall: metres. For what is written on something in the world, like a board: its letters are that high there, so they grow
               as one comes nearer, a whole pixel at a time. Too small to be read, it is not shown
         when: () => true while it should be seen, asked once a frame. show(false) is the same by hand, until show(true)
         through: true for a label that is seen through walls, like a mark on what the player is looking for
         raw: true for a stranger's words: they stand there letter for letter, and nothing in them becomes mathematics or HTML.
              Such labels keep clear of each other: see apart()
         who: his name, on the upper edge of what he says. It is never HTML either
     place(camera, width, height, wide, world, me)   once a frame. camera: the THREE camera. width, height: the size of the picture in
                   CSS pixels. wide: how many times further back the camera stands on this screen (shot.js), so that a phone held
                   upright shows the same labels, at the same size.
                   world: { solids } of src/engine/physics.js. With it, a label with something solid between it and the camera is
                   not shown: see blocked(). What the camera goes through (cam: false) hides no label, unless the solid says
                   hides: true. Without a world every label is seen through everything.
                   me: { x, y, z }, the feet of the player's own character. What is said (speech) and what is plain makes way for it,
                   by the shortest way up or to a side: see aside()
     keep(rects)   [[left, top, right, bottom], …] in CSS pixels: no label is shown there (the buttons of a phone)
     clear(rects)  the same shape: no words that a player wrote lie on these with any part of their bubble (the closed field of the chat). They are read in its box then
     count         how many are on the screen now
   }
   At most LIMIT are shown at once; the ones added first win. Style: play.css, «Labels». */
import { maths } from './maths.js';

export const LIMIT = 60;
const KINDS = ['plain', 'state', 'final', 'letter', 'speech', 'slate'], SHADES = ['hot', 'dim', 'good', 'bad'], MORE = ['down', 'bare', 'two', 'dark', 'wrote'];
const BEHIND = .25, THIN = .02;            /* metres: what a label stands in or on does not hide it, and neither does a corner it only grazes */
const NEW = 12, AGAIN = 6;                 /* how many labels are looked for behind walls in one frame: ones that just came, and old ones in turn */
const NEAR = 6, SMALL = .68, STEPS = 4;   /* full size up to NEAR metres, then smaller in STEPS steps down to SMALL of it */
const LEAST = 9;                           /* pixels: smaller letters than this are not shown (tall) */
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
/** The words of a look that mean nothing. */
export const strange = given => String(given ?? '').split(/\s+/).filter(w => w && !KINDS.includes(w) && !SHADES.includes(w) && !MORE.includes(w));

/* A mistake of whoever wrote the place is said once, not sixty times a second. */
const said = new Set();
function warn(text) { if (said.has(text) || said.size > 40) return; said.add(text); console.warn(text); }

/** Is something solid between the eye and a point? solids: as src/engine/physics.js makes them. What the camera goes through
    (cam: false, veil) hides nothing, unless it says hides: true: a board that hangs in the air stops no camera, and still nobody
    reads through it. Neither does the solid the point itself is in or on: a label is written on its own wall.
    Makes nothing new, so it can be asked many times a frame. */
export function blocked(solids, ex, ey, ez, x, y, z) {
  const dx = x - ex, dy = y - ey, dz = z - ez, d = Math.hypot(dx, dy, dz);
  if (d < BEHIND) return false;
  const x0 = Math.min(ex, x), x1 = Math.max(ex, x), z0 = Math.min(ez, z), z1 = Math.max(ez, z), end = 1 - BEHIND / d;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.cam === false && !s.hides || s.veil || s.x0 > x1 || s.x1 < x0 || s.z0 > z1 || s.z1 < z0) continue;
    /* a to b: the part of the way, from 0 at the eye to 1 at the point, that is inside this solid. */
    let a = 0, b = 1;
    if (Math.abs(dy) < 1e-9) { if (ey < s.y0 || ey > s.y1) continue; }
    else { const p = (s.y0 - ey) / dy, q = (s.y1 - ey) / dy; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); if (a >= b) continue; }
    if (s.edges === undefined) {
      const ox = ex - s.x, oz = ez - s.z, A = dx * dx + dz * dz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - s.r * s.r;
      if (A < 1e-12) { if (C > 0) continue; } else {
        const D = B * B - A * C;
        if (D <= 0) continue;
        const r = Math.sqrt(D);
        a = Math.max(a, (-B - r) / A); b = Math.min(b, (-B + r) / A);
      }
    } else for (let k = 0; k < s.edges.length && a < b; k++) {
      const e = s.edges[k], out = (ex - e.x) * e.nx + (ez - e.z) * e.nz, slope = dx * e.nx + dz * e.nz;
      if (Math.abs(slope) < 1e-9) { if (out > 0) b = a; }
      else if (slope < 0) a = Math.max(a, -out / slope); else b = Math.min(b, -out / slope);
    }
    if (a < b && b < end && (b - a) * d > THIN) return true;
  }
  return false;
}

const TALL = 1.75, HALF = .3;   /* metres: the player's character, and half of what is seen of it from side to side */
const point = { x: 0, y: 0, d: 0, front: false };
/** Where on the screen the player's character is: fills out with { l, t, r, b } in pixels. false: it is not in front of the camera. */
export function figure(view, lens, me, width, height, out) {
  project(view, lens, me.x, me.y + TALL, me.z, point);
  if (!point.front) return false;
  const x = (point.x + 1) / 2 * width;
  out.t = (1 - point.y) / 2 * height;
  project(view, lens, me.x, me.y, me.z, point);
  if (!point.front) return false;
  out.b = (1 - point.y) / 2 * height;
  const half = Math.max(out.b - out.t, 0) / TALL * HALF;
  out.l = x - half; out.r = x + half;
  return true;
}
/** The shortest way for a box to stop covering another: fills out with x and y to move it by, 0 and 0 if it does not cover it or there is
    no room. box, me: { l, t, r, b } in pixels, y down. was: 'up', 'left' or 'right', the way it went the last time, which it leaves only
    for a clearly shorter one. Returns the way, or ''. */
export function aside(box, me, width, height, was, out) {
  out.x = out.y = 0;
  if (box.r <= me.l || box.l >= me.r || box.b <= me.t || box.t >= me.b) return '';
  const up = box.b - me.t, left = box.r - me.l, right = me.r - box.l, far = Infinity;
  const cost = { up: box.t - up < 0 ? far : up, left: box.l - left < 0 ? far : left, right: box.r + right > width ? far : right };
  let way = 'up';
  for (const k of ['left', 'right']) if (cost[k] < cost[way]) way = k;
  if (was && cost[was] < cost[way] * 1.5) way = was;
  if (cost[way] > height * .4) return '';
  if (way === 'up') out.y = -up; else out.x = way === 'left' ? -left : right;
  return way;
}

const GLIDE = .22;                         /* of the way that a bubble has to make room, in each frame */
const TAIL = 10, TAB = 10, AIR = 4, HEAD = 56;   /* pixels: from its point up to a bubble, what a name stands out over it, between two of them, and the row of signs at the top of the picture */
const lies = (a, b) => Math.abs(a.nx - b.nx) < (a.w + b.w) / 2 + AIR && a.ny > b.ny - TAIL - b.h - TAB && a.ny - TAIL - a.h - TAB < b.ny;
/** The same for one bubble: inside the picture, as long as the head it belongs to is there. */
export function inside(l, width, height) {
  if (l.px0 < 0 || l.px0 > width || l.py0 < 0 || l.py0 > height) return;
  const half = l.w / 2 + AIR, top = TAIL + l.h + TAB + AIR;
  l.nx = Math.max(half, Math.min(width - half, l.nx)); l.ny = Math.max(top, l.ny);
}
/** What players have written does not lie on each other. list: the bubbles of this frame, each { nx, ny } where its point is on the screen, { w, h }
    how big its box is, d metres from the eye, and through for his own. The nearest stays on the head it belongs to, and whoever would lie on
    it stands over it instead, or beside it where that would be up among the signs at the top. His own gives way to all of them: he knows who
    said that. width: of the picture, in pixels. Changes nx and ny, and makes nothing new. */
export function apart(list, width = Infinity) {
  list.sort((a, b) => (a.through ? 1 : 0) - (b.through ? 1 : 0) || a.d - b.d);
  for (let i = 1; i < list.length; i++) {
    const a = list[i], was = a.ny;
    for (let k = 0, moved = true; moved && k < 4; k++) {
      moved = false;
      for (let j = 0; j < i; j++) if (lies(a, list[j])) { a.ny = list[j].ny - TAIL - list[j].h - TAB - AIR; moved = true; }
    }
    if (a.ny === was) { a.side = 0; continue; }
    if (a.ny - TAIL - a.h - TAB >= HEAD) continue;
    a.ny = was;
    for (let j = 0; j < i; j++) {
      const b = list[j], far = (a.w + b.w) / 2 + AIR, fits = s => b.nx + s * far + a.w / 2 <= width - AIR && b.nx + s * far - a.w / 2 >= AIR;
      if (!lies(a, b)) continue;
      /* The side it was given it keeps for as long as it fits there: else it would leap over whenever two walk past each other. */
      let side = a.side || (a.nx < b.nx ? -1 : 1);
      if (!fits(side)) side = -side;
      a.side = side; a.nx = Math.round(b.nx + side * far);
    }
  }
  return list;
}

export function createLabels(layer) {
  const all = [], written = [], p = { x: 0, y: 0, d: 0, front: false }, spot = { x: 0, y: 0, z: 0 }, self = { l: 0, t: 0, r: 0, b: 0 }, box = { l: 0, t: 0, r: 0, b: 0 }, off = { x: 0, y: 0 };
  let zones = [], shut = [], warned = false, turn = 0;
  /* A misspelled look is a plain label that looks like a choice, so it is said. The word stays a class, as it always was. */
  const known = (now, given, text) => {
    const odd = strange(given);
    if (odd.length) warn(`There is no look ${odd.join(' ')} (label «${text}»). There are: ${KINDS.join(' ')}, and ${SHADES.join(' ')} beside one. Also speech down, speech bare, speech wrote, slate two, slate dark.`);
    return looks(now, given);
  };
  const api = {
    count: 0,
    add({ text = '', at, look = 'plain', far = 14, tall = 0, when = null, through = false, raw = false, who = '' } = {}) {
      const el = document.createElement('div'), body = el.appendChild(document.createElement('span'));
      /* seen: is the way from the camera free? null: nobody has looked yet. */
      const l = { el, body, at, far, tall, when, through, raw, nx: 0, ny: 0, px0: 0, py0: 0, ox: 0, oy: 0, side: 0, d: 0, way: '', w: 0, h: 0, away: false, seen: null, lost: false, px: 0, look: known('plain', look, text), text: null, x: NaN, y: NaN, size: -1, on: false };
      el.className = `label ${l.look} off`;
      if (who) body.setAttribute('data-who', who);
      const me = {
        get on() { return l.on; },
        set(t) { t = String(t ?? ''); if (t !== l.text) { l.text = t; l.w = 0; if (raw) body.textContent = t; else body.innerHTML = maths(t); } return me; },
        look(given) { const next = known(l.look, given, l.text); if (next !== l.look) { l.look = next; l.w = 0; el.className = `label ${next} s${Math.max(0, l.size)}${l.on ? '' : ' off'}`; } return me; },
        show(yes = true) { l.away = !yes; return me; },
        remove() { const i = all.indexOf(l); if (i >= 0) all.splice(i, 1); el.remove(); }
      };
      me.set(text);
      layer.append(el); all.push(l);
      return me;
    },
    keep(rects) { zones = rects ?? []; }, clear(rects) { shut = rects ?? []; },
    place(camera, width, height, wide = 1, world = null, me = null) {
      if (!all.length) { api.count = 0; return; }
      camera.updateMatrixWorld?.();   /* the game may have moved the camera after the last picture */
      const view = camera.matrixWorldInverse.elements, lens = camera.projectionMatrix.elements, eye = camera.matrixWorld.elements, solids = world?.solids;
      const room = !!me && figure(view, lens, me, width, height, self);
      let n = 0, fresh = NEW, again = AGAIN, last = -1;   /* last: the last one that had its turn */
      written.length = 0;
      for (let i = 0; i < all.length; i++) {
        const l = all[i], at = l.away || l.when && !l.when() ? null : typeof l.at === 'function' ? l.at(spot) : l.at;
        if (!l.lost && (at === undefined || at && !Number.isFinite(at.x + at.y + at.z))) {
          l.lost = true;
          warn(at ? `The label «${l.text}» has an at without numbers for x, y and z, so it is never shown.` : `The label «${l.text}» has no at, so it is never shown: at: { x, y, z }, or a function that returns one (null hides it).`);
        }
        let on = !!at && n < LIMIT;
        if (on) {
          project(view, lens, at.x, at.y, at.z, p);
          p.d /= wide;
          on = p.front && p.d <= l.far && Math.abs(p.x) < EDGE && Math.abs(p.y) < EDGE;
          if (on && l.tall) { const px = Math.round(l.tall * lens[5] * height / 2 / (p.d * wide)); if (px !== l.px) { l.px = px; l.el.style.fontSize = px + 'px'; } on = px >= LEAST; }
          /* Behind a wall? One that has just come into the picture is looked at before it is shown, the others in turn. */
          if (!on || !solids || l.through) l.seen = null;
          else {
            const first = l.seen === null;
            if (first ? fresh-- > 0 : i >= turn && again-- > 0) { l.seen = !blocked(solids, eye[12], eye[13], eye[14], at.x, at.y, at.z); if (!first) last = i; }
            on = l.seen === true;
          }
        }
        if (on) {
          let x = Math.round((p.x + 1) / 2 * width), y = Math.round((1 - p.y) / 2 * height);
          const size = step(p.d, l.size);
          if (room && !l.through && /^(speech|plain)/.test(l.look) && Math.abs(x - (self.l + self.r) / 2) < 400) {
            if (!l.w) { l.w = l.body.offsetWidth || 0; l.h = l.body.offsetHeight || 0; }
            const down = l.look.includes('down'), top = l.look.startsWith('plain') ? y - l.h / 2 : down ? y : y - l.h - 10;
            box.l = x - l.w / 2; box.r = x + l.w / 2; box.t = top; box.b = top + l.h;
            l.way = l.w ? aside(box, self, width, height, l.way, off) : '';
            if (l.way) { x += Math.round(off.x); y += Math.round(off.y); }
          }
          for (const z of zones) if (x > z[0] && x < z[2] && y > z[1] && y < z[3]) { on = false; break; }
          if (on && l.raw && shut.length) {   /* where the bubble will stand, as inside() has it */
            if (!l.w) { l.w = l.body.offsetWidth || 0; l.h = l.body.offsetHeight || 0; }
            const half = l.w / 2, cx = Math.max(half + AIR, Math.min(width - half - AIR, x)), cy = Math.max(TAIL + l.h + TAB + AIR, y);
            for (const z of shut) if (cx + half > z[0] && cx - half < z[2] && cy > z[1] && cy - TAIL - l.h - TAB < z[3]) { on = false; break; }
          }
          if (on) {
            if (size !== l.size) { l.el.classList.replace('s' + l.size, 's' + size) || l.el.classList.add('s' + size); l.size = size; l.w = 0; }
            /* What a player wrote is put down after all the others, where no other such bubble is: for that it is measured, once at each size. */
            if (l.raw) { if (!l.w) { l.w = l.body.offsetWidth || 0; l.h = l.body.offsetHeight || 0; } l.nx = l.px0 = x; l.ny = l.py0 = y; l.d = p.d; written.push(l); }
            else if (x !== l.x || y !== l.y) { l.x = x; l.y = y; l.el.style.transform = `translate3d(${x}px,${y}px,0)`; }
            n++;
          }
        }
        if (on !== l.on) { l.shown = false; l.on = on; l.el.classList.toggle('off', !on); }
      }
      if (written.length > 1) apart(written, width);
      for (const l of written) {
        inside(l, width, height);
        /* How far it is from its head changes a little at a time: it glides to its new place, and the head it belongs to is followed at once. */
        const k = l.shown ? GLIDE : 1; l.shown = true;
        l.ox += (l.nx - l.px0 - l.ox) * k; l.oy += (l.ny - l.py0 - l.oy) * k;
        const x = Math.round(l.px0 + l.ox), y = Math.round(l.py0 + l.oy);
        if (x !== l.x || y !== l.y) { l.x = x; l.y = y; l.el.style.transform = `translate3d(${x}px,${y}px,0)`; }
      }
      turn = again > 0 ? 0 : last + 1;
      if (all.length > LIMIT && n === LIMIT && !warned) { warned = true; console.warn(`More than ${LIMIT} labels at once: the rest are not shown.`); }
      api.count = n;
    }
  };
  return api;
}

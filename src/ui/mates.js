/* Who the others are who play in the same place or next door, and where. Whoever is near and in sight has his name over his head («useful to tell people apart», the user), as long as no words of his stand there, for
   those carry it already. For whom one does not see, or only far away, there is an arrow like the one of the task (goal.js), smaller and in the colour of his tie, over him or at the edge of the picture
   on his side, with his name and how far it is.

   createMates(layer, { pad, covered, speaks, behind, space }) → {      space(): margins of the world clear of the book, or null      speaks(id): do his words stand over his head?      pad(), covered(l, t, r, b): as goal.js has them. At the edge an arrow steps aside for the box that lies there, the chat or a button
     put(all)      once a frame, before place(): the others here and next door, each { id, name, style, s: { x, y, z } | null, low, far, on, walled } (src/online/others.js), or null: nobody is to be shown now, as in a scene
     place(camera, width, height, world)      once a frame, after the camera is set. world: { solids }, for who stands behind a wall
     count         how many arrows there are now      near   how many stand near and in sight now: those with a name, or with their words, over the head
   }
   needs(far, on, edge, blocked)     does he need an arrow, and not only his name?
   One element for each, that only ever gets a new transform; words are written only when they change. Style: mates.css */
import { cast } from '../engine/physics.js';
import { choices, swatches } from '../player/plumage.js';
import { aim } from './goal.js';
import { pixels } from './keys.js';

const SHAPE = ['..kkk..', '..kyk..', '..kyk..', 'kkkykkk', 'kyyyyyk', '.kyyyk.', '..kyk..', '...k...'];
const MOST = 5, NEAR = 14, TELLS = 15, HEAD = 1.88, INSET = 6, LOOKS = .25;   /* arrows, m within which he is seen well enough, m from which the way is told, m over his feet, px further in than the arrow of the task: beside it there is room, s between two looks for walls */
export const needs = (far, on, edge, blocked) => edge || blocked || !on || far > NEAR;
const colour = style => { const c = choices(style); return swatches(c.coat).ties[c.tie][1]; };

export function createMates(layer, { space = () => null, pad = () => ({ left: 40, right: 40, top: 40, bottom: 40 }), covered = () => false, behind = () => false, speaks = () => false } = {}) {
  /** Along the edge towards the middle, until nothing lies there. It is looked at anew only when the arrow has moved. */
  function clear(o, width, height) {
    const sx = o.x < width / 2 ? 1 : -1, sy = o.y < height / 2 ? 1 : -1, free = (x, y) => !covered(x - (sx < 0 ? 150 : 22), y - 24, x + (sx > 0 ? 150 : 22), y + 24);
    for (let i = 0; i < 16; i++) { if (free(o.x, o.y + i * 24 * sy)) { o.y += i * 24 * sy; return; } if (free(o.x + i * 24 * sx, o.y)) { o.x += i * 24 * sx; return; } }
  }
  /* 27/12/2026. A neighbour hidden by the page is still beside him. Start the arrow at
     the edge of the visible world and slide it clear of the count, chat and other names. */
  const used = [];
  function margin(o, w, width, height, area) {
    const l = area.left + w + 19, r = width - area.right - 13, t = area.top + 30, b = height - area.bottom - 17;
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const x = clamp(o.x, l, r), y = clamp(o.y, t, b);
    function free(x, y) {
      if (x < l || x > r || y < t || y > b || behind(x - w / 2, y + 14, w + 28, 36)) return false;
      if (used.some(a => Math.abs(y - a.y) < 33 && x + 13 > a.left && x - w - 13 < a.right)) return false;
      used.push({ left: x - w - 13, right: x + 13, y });
      o.x = x; o.y = y; return true;
    }
    for (let d = 0; d < Math.max(width, height); d += 34) {
      if (free(x, y + d) || free(x, y - d) || free(x + d, y) || free(x - d, y)) return;
    }
    /* A tall phone with a full chat may have just one row above it. */
    for (let d = l; d <= r; d += 24) if (free(d, t) || free(d, b)) return;
    o.x = x; o.y = y;
  }
  const pins = new Map(), out = {}, rim = {}, inner = {};
  let all = null, shown = 0, near = 0;
  function pin(v) {
    const box = document.createElement('div'), arrow = document.createElement('i'), name = document.createElement('b');
    box.className = 'mate off'; box.append(arrow, name); layer.append(box);
    const p = { box, arrow, name, style: -1, words: '', was: '', on: false, tag: false, blocked: false, looked: Math.random() * LOOKS };
    pins.set(v.id, p);
    return p;
  }
  const off = p => { if (p.on) { p.on = false; p.was = ''; p.box.classList.add('off'); } };
  return {
    get count() { return shown; }, get near() { return near; },
    put(list) { all = list; },
    place(camera, width, height, world, dt = 1 / 60) {
      for (const [id, p] of pins) if (!all?.has(id)) { p.box.remove(); pins.delete(id); }
      shown = near = 0;
      if (!all?.size) return;
      const e = camera.matrixWorld.elements, view = camera.matrixWorldInverse.elements, lens = camera.projectionMatrix.elements, free = pad();
      for (const k of ['left', 'right', 'top', 'bottom']) { rim[k] = free[k] + INSET; inner[k] = 8; }
      const area = space(), large = width >= 1750 && height >= 550;
      used.length = 0;
      if (area) for (const k in rim) { inner[k] = area[k] + 8; rim[k] = area[k] + 17; }
      for (const v of [...all.values()].sort((a, b) => a.far - b.far)) {
        const { s } = v, p = pins.get(v.id) ?? pin(v);
        if (!s || area && (v.next || v.far > 25)) { off(p); continue; }
        const y = s.y + HEAD - (v.low ?? 0);
        /* Whoever needs an arrow anyway need not ask for every foot of ground between here and there. */
        if (!v.on || !area && v.far > NEAR) p.looked = 0;
        else if ((p.looked -= dt) <= 0) {
          p.looked = LOOKS;
          const dx = s.x - e[12], dy = s.y + 1.3 - e[13], dz = s.z - e[14], d = Math.hypot(dx, dy, dz) || 1;
          p.blocked = !!v.walled || !!world && cast(world, e[12], e[13], e[14], dx / d, dy / d, dz / d, d, 0) < d - .4;
        }
        aim(view, lens, s.x, y, s.z, width, height, rim, out, inner);
        let tag = !needs(area ? 0 : v.far, v.on, out.edge, p.blocked);
        if (p.large !== large) { p.large = large; p.width = 0; }
        if (area && tag && behind(out.x, out.y, (p.width || (large ? 210 : 128)) + 12, 40)) tag = false;
        if (tag) near++;
        if (tag ? speaks(v.id) : !area && shown >= MOST) { off(p); continue; }
        if (tag !== p.tag) { p.tag = tag; p.box.classList.toggle('tag', tag); }
        if (!area && out.edge) clear(out, width, height);
        if (!tag) shown++;
        if (p.style !== v.style) { p.style = v.style; p.arrow.innerHTML = pixels(SHAPE, { k: '#1c1208', y: colour(v.style) }); p.name.style.borderColor = colour(v.style); }
        const words = `${v.name || 'Περιστέρι'}${!area && v.far > TELLS ? ` · ${Math.round(v.far / 5) * 5} μ.` : ''}`;
        if (words !== p.words) { p.name.textContent = p.words = words; p.width = 0; }
        if (area && !tag) {
          if (!out.edge) {
            out.turn = Math.atan2(out.y - height / 2, out.x - width / 2);
            out.y = out.y < height / 2 ? area.top : height - area.bottom;
            out.edge = true;
          }
          margin(out, p.width ||= p.name.offsetWidth, width, height, area);
        }
        if (!area && tag && behind(out.x, out.y, (p.width ||= p.name.offsetWidth) + 12, 42)) { off(p); continue; }
        /* At the edge the name stands on the inner side of the arrow, so that it is never cut off. */
        const turn = out.edge ? Math.round((out.turn - Math.PI / 2) * 20) / 20 : 0, side = !out.edge ? 'over' : Math.abs(Math.cos(out.turn)) > .5 ? out.x < width / 2 ? 'left' : 'right' : out.y < height / 2 ? 'top' : 'bottom', next = `${Math.round(out.x)},${Math.round(out.y)},${turn},${side}`;
        if (next !== p.was) {
          p.was = next; p.box.dataset.side = side;
          p.box.style.transform = `translate3d(${Math.round(out.x)}px,${Math.round(out.y)}px,0)`; p.arrow.style.transform = `rotate(${turn}rad)`;
        }
        if (!p.on) { p.on = true; p.box.classList.remove('off'); }
      }
    }
  };
}

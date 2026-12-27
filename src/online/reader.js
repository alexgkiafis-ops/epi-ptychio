/* Somebody else who reads, as one sees him from outside: he takes the book out, sits down, turns its pages, and gets up again. It is the film of src/book/lap.js, by its own numbers, without
   its lens and its pages: those are only for whoever reads himself, and he stays on his feet for it. On a seat he stays seated. Like everybody in the world he moves in sixteen poses a second.

     createReader(avatar) → {
       on                      is he at it?
       begin(secs, feet)       he took it out so many seconds ago. Infinity: he was sitting there already when one came. feet: there is no room to sit down (level), so he stands
       step(dt, reads, m)      every frame, after avatar.show(). reads: he has not begun to put it away. m: his motor, for how he stands afterwards. When he is on his feet again it ends by itself
       end()                   at once: his wings are his own again, and there is no book
     } */
import * as THREE from 'three';
import { POSES } from '../config.js';
import { TIMES, blank, hold, moves, tome } from '../book/lap.js';
import { blend, figure } from '../player/moves.js';

const { top: TOP, home: HOME, pace: PACE, rewind: REWIND } = TIMES, SOFT = .3, STANDS = .4, SITS = 2.84, UP = 3;   /* SITS: before this moment he is still on his feet, and has only to put it away, from UP on (lap.up) */
const smooth = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x));

/* Two pages with lines on them, the same for everybody who reads. */
let paper = null;
const pages = () => paper ??= [.5, 0].map(x => { const t = new THREE.CanvasTexture(blank()); t.repeat.x = .5; t.offset.x = x; return t; });

export function createReader(avatar) {
  const rig = avatar.model, r = { on: false };
  let kit = null, t = 0, u = null, from = null, q = null, since = 0, struck = -1, standing = false;
  r.begin = (secs = 0, feet = false) => {
    standing = feet;
    const late = secs > .5;
    if (!kit) { kit = tome(); kit.faces.forEach((f, i) => { f.map = pages()[i]; }); }
    r.on = true; t = Math.min(TOP, secs * PACE); u = null; since = 1; q = avatar.pose; from = late || !q ? null : { at: 0, q };
    rig.root.add(kit.book); kit.book.visible = false; rig.reads(kit.book);
  };
  r.end = () => {
    if (!r.on) return;
    r.on = false; kit.book.removeFromParent();
    for (const w of [rig.joints.wingL, rig.joints.wingR]) w.scale.set(1, 1, 1);
    avatar.again();
  };
  r.step = (dt, reads, m) => {
    if (!r.on) return;
    if (!reads && u === null) { u = t < SITS ? UP : 0; from = { at: u, q }; } else if (reads && u !== null) { u = null; t = 0; from = { at: 0, q }; }
    if (u === null) t += dt * PACE; else if ((u += dt * PACE) >= HOME) return r.end();
    /* Somebody has given him a pose of his legs meanwhile, or it is time for the next one. */
    if ((since += dt) < 1 / POSES && struck === avatar.strikes) return;
    since %= 1 / POSES; struck = avatar.strikes;
    /* 27/12/2026: whoever reads on a seat (he is told as «seat» or «sat» and as reading) stays as he sits: the seated moves of the film, at the height where he is */
    const seated = ['seat', 'sat'].includes(m?.doing?.name), now = moves(u === null ? t : Math.max(0, TOP - REWIND * u), u, -1, { seated, standing: standing && !seated }), gone = (u ?? t) - (from?.at ?? 0);
    q = from?.q && gone < SOFT ? blend(from.q, now.q, smooth(gone / SOFT)) : u !== null && u > HOME - STANDS ? blend(now.q, figure(m), smooth((u - HOME + STANDS) / STANDS)) : now.q;
    rig.strike(q); kit.book.visible = now.out; hold(rig, kit, now);
  };
  return r;
}

/* Γιαγιά beside him where the story has nothing for her to do: in the valley of the wheel and in the town. She comes along from the plain (game/company.js), walks beside him, says a word when she is spoken
   to, and waits where he goes and she does not («wont follow me», the user, 26/12/2026). In the plain and the village she has her own places: their index.js.

     createGranny(game, { name, scene, world, lines, decks, may, posts, talks, wanted, verb, title }) → { who, here, waits, spot, start(from, how), update(dt), alive(dt, who), say(text, range), near(r) }
       lines   one after the other, or a function giving those of the moment. verb, title   for a paper in her hands. may, posts, talks, wanted   as in game/walks.js        decks   as in game/company.js
       start   on foot out of the plain, if she was beside him there. Any other way: if the bridge of the village is down, for from then on she goes with him */
import { LINED } from '../../engine/rig.js';
import { pixel } from '../../engine/ink.js';
import { detail } from '../../engine/pace.js';
import { fades } from '../../engine/batch.js';
import { createCompany, elsewhere } from '../../game/company.js';
import { save } from '../../game/save.js';
import { createWalks } from '../../game/walks.js';
import { role } from '../../people/cast.js';
import { glide } from '../../people/steer.js';

const SEEN = 64;
export function createGranny(game, { name, scene, world, lines, decks, may, posts, talks = () => null, wanted, verb = 'Μίλα', title }) {
  const who = game.actor({ ...role('granny'), x: 0, y: -300, z: 0, give: .2 }), h = game.hero;
  let speaks = false, next = 0;
  const walks = createWalks(game, { world, may, posts, wanted, talks: () => speaks ? who : talks() }), side = createCompany(name, { game, scene, who, walks, decks });
  fades(who.model.root, 1.6, 2.4); side.away();
  const say = (text, range) => game.scene('granny', async s => { speaks = true; try { await s.say(who, text, { range }); } finally { speaks = false; } }, { free: true });
  /** Beside him, where there is room, and where she may be. */
  function beside() {
    for (const far of [1.5, 1.1, 2.2]) for (const a of [1.57, -1.57, 2.2, -2.2, Math.PI]) { const p = { x: h.x + Math.sin(h.yaw + a) * far, z: h.z + Math.cos(h.yaw + a) * far }, y = glide(world, h.x, h.z, p.x, p.z, .32, h.y, who.tall * .9); if (y === y) return { ...p, y }; }
    return h;
  }
  function show() {
    if (who.away) return;
    const e = game.view.camera.position, d = Math.hypot(who.x - e.x, who.y - e.y, who.z - e.z) / detail.reach, { root, line } = who.model;
    root.visible = d < SEEN * pixel.further; line.visible = d < LINED * pixel.further; who.distant = d > 21;
  }
  return { who, walks, say, get here() { return side.here; }, get waits() { return side.here && walks.waits(who); },
    spot: { ...who.spot({ verb, title: title ?? who.name, do() {
      const now = typeof lines === 'function' ? lines() : lines;
      if (now) return say(Array.isArray(now) ? now[next++ % now.length] : now);
    }, when: () => !who.away }), get y() { return who.y; } },
    near: r => !who.away && Math.hypot(who.x - h.x, who.y - h.y, who.z - h.z) < r,
    start(from, how) {
      speaks = false;
      if (how?.seamless) return void side.over(from);
      const plain = 'k25/plain', busy = from === plain && side.other(plain)?.here && !side.other(plain).walks.with(side.other(plain).who);   /* he has left her at her work over there */
      /* With the village bridge up she never came out of the village. From the lane one can already see the plain:
         leaving its copy of her there would show her across the ditch. Someone at work in the plain, though, stays there. */
      if (!save.course('k25').places['k25/coast']?.bridge) return elsewhere();
      if (busy) return void (side.here && side.away());
      side.take(); walks.clear();   /* he may have left from here in the middle of her step: whoever is put somewhere while she is still being carried moves her legs there for ever */
      const p = beside(); who.place(p.x, p.z, h.yaw, p.y); walks.beside(who);
    },
    update(dt) { side.update(dt); show(); }, alive(dt, he) { side.alive(dt, he); show(); }
  };
}

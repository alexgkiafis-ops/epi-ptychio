/* Who goes along with him from region to region (Γιαγιά). In each of them she is another actor, and one of them is she: the others are away, under the ground, and nobody sees it change. He steps over the
   border, and she beside him in the same frame. If she is some steps behind she finishes her own way over there, in the place he has left (it is still drawn, game/next.js), and is one with the actor here
   as soon as she is on the bridge, which stands in both places. So she never runs after somebody who is where her world ends («just seems to be walking there», the user, 26/12/2026).

     const side = createCompany(name, { game, scene, world, who, walks, decks })     name: of the place. who: her actor there. walks: of the place (game/walks.js), and there she is beside him or not
                                       decks: [{ to, x, z, w, d }]   solid in both places. The first leads her to the bridge. More can cover the road beyond it
       side.here           she is in this place now
       side.take()         from now on she is, and nowhere else. Where she stands is said afterwards        side.away()   she is not
       side.over(from)     he has come on foot out of that place. 'here': she had never left this one · 'came': she is beside him · 'comes': she is still on her way over there ·
                           null: she has not come along: she has something to do there, or is not there at all
       side.other(name)    the one of that place, if it is built
       side.calls          the one she still has to come from, or null
       side.update(dt)     every frame while he is here, instead of walks.update()        side.alive(dt, who)   in alive() of the place: she goes on while he reads, and while he is over there and she is not yet
     elsewhere()           he is where none of these actors goes. The one who was she is put away: otherwise she stood in the valley as he had left her there,
                           and whoever came back on foot, with her some steps behind him or at her work in the plain, saw that one, or none at all
     who.company.current   whose mouth moves and where her words come from, even halfway through a line
     who.away              true: this one is not she at the moment. Nobody is drawn, and the one next door is not hidden for her (game/next.js) */
import { shift } from './next.js';

const DEEP = { x: 9e3, y: -300, z: 9e3, ride: true }, FAR = 26, GONE = 60, ASLEEP = .3, sides = new Map();
let owner = null;
export function elsewhere() { owner?.away(); owner = null; for (const s of sides.values()) s.calls = null; }

export function createCompany(name, { game, scene, who, walks, decks }) {
  let out = 0, still = 0;   /* seconds she is out of the picture over there, and since the place she is in has last had a frame */
  const h = game.hero, deck = (s, to) => s.decks.find(d => d.to === to);
  const side = { name, scene, who, walks, decks, calls: null,
    get current() { return owner; }, get here() { return owner === side; }, other: name => sides.get(name),
    take() { if (owner !== side) owner?.away(); owner = side; side.calls = null; who.away = false; who.model.root.visible = true; },
    away() { walks.halt(who); who.away = true; who.aboard(DEEP); who.model.root.visible = false; if (owner === side) owner = null; },
    over(from) {
      const there = sides.get(from); if (there) there.calls = null; side.calls = null; out = still = 0;
      if (owner === side) { walks.gate(who, null); return 'here'; }
      if (!there || owner !== there || !there.walks.with(there.who)) return null;
      if (!who.away) side.away();
      side.calls = there; there.walks.gate(there.who, deck(there, name)); return pull(0) ? 'came' : 'comes';
    },
    update(dt) { if (side.calls) pull(dt); walks.update(dt); },
    awake: false,   /* it has had its frame, as the neighbour of the one he is in */
    alive(dt, he) { side.awake = true; if (side.calls) pull(dt); if (owner === side) walks.update(dt, he); }
  };
  /** She is taken over from next door: on the boards, or behind him where nobody sees it, once she has been lost. */
  function pull(dt) {
    const o = side.calls, d = shift(o.scene, scene), p = { x: o.who.x + d.x, y: o.who.y + d.y, z: o.who.z + d.z }, gap = Math.hypot(p.x - h.x, p.z - h.z);
    if (owner !== o) { side.calls = null; return false; }
    for (const on of decks) if (on.to === o.name && Math.abs(p.x - on.x) < on.w / 2 && Math.abs(p.z - on.z) < on.d / 2) {
      const step = o.walks.part(o.who); side.take(); return walks.meet(who, p, step);
    }
    /* He has gone so far that her place is not drawn any more (24 m in the coarse picture): it stands still, and she in it. He looked back for her, and she never came. */
    still = o.awake ? 0 : still + dt; o.awake = false;
    out = still > ASLEEP || gap > FAR && (gap > GONE || !walks.seen(p)) ? out + dt : 0;
    const back = out > .6 && walks.back(who); if (!back) return false;
    side.take(); who.place(back.x, back.z, h.yaw, back.y); walks.beside(who); return true;
  }
  who.company = side; sides.set(name, side);
  return side;
}
